const mongoose = require('mongoose');
const Proposal = require('../models/Proposal');
const Project = require('../models/Project');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');

/**
 * POST /api/proposals
 * Submits a proposal for an open project (Freelancer only).
 */
const createProposal = asyncHandler(async (req, res) => {
  const { projectId, coverLetter, proposedBudget, estimatedDays } = req.body;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.status !== 'Open') {
    throw new ApiError(400, 'This project is no longer accepting proposals.');
  }

  const duplicate = await Proposal.findOne({
    projectId: project._id,
    freelancerId: req.user._id,
  });

  if (duplicate) {
    throw new ApiError(409, 'You have already submitted a proposal for this project.');
  }

  const proposal = await Proposal.create({
    projectId: project._id,
    freelancerId: req.user._id,
    coverLetter,
    proposedBudget: Number(proposedBudget),
    estimatedDays: estimatedDays ? Number(estimatedDays) : null,
    status: 'Pending',
  });

  const populated = await proposal.populate([
    { path: 'projectId', select: 'title category budget deadline status' },
    { path: 'freelancerId', select: 'name title skills' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Proposal submitted successfully.',
    data: { proposal: populated },
  });
});

/**
 * GET /api/proposals/my
 * Lists proposals submitted by the authenticated freelancer.
 */
const getMyProposals = asyncHandler(async (req, res) => {
  const { status = 'All' } = req.query;
  const filter = { freelancerId: req.user._id };
  if (['Pending', 'Accepted', 'Rejected'].includes(status)) {
    filter.status = status;
  }

  const proposals = await Proposal.find(filter)
    .populate({
      path: 'projectId',
      select: 'title category budget deadline status clientId',
      populate: { path: 'clientId', select: 'name company location' },
    })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { proposals } });
});

/**
 * GET /api/proposals/received
 * Lists all proposals received across the authenticated client's projects.
 */
const getReceivedProposals = asyncHandler(async (req, res) => {
  const { projectId = '', status = 'All' } = req.query;
  const clientProjects = await Project.find({ clientId: req.user._id }).select('_id title status').lean();
  const projectIds = clientProjects.map((p) => p._id);

  if (projectIds.length === 0) {
    return res.status(200).json({
      success: true,
      data: { proposals: [], projects: [] },
    });
  }

  const filter = { projectId: { $in: projectIds } };
  if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
    const ownsProject = projectIds.some((id) => id.toString() === projectId);
    if (!ownsProject) {
      throw new ApiError(403, 'You do not have access to proposals for that project.');
    }
    filter.projectId = projectId;
  }

  if (['Pending', 'Accepted', 'Rejected'].includes(status)) {
    filter.status = status;
  }

  const proposals = await Proposal.find(filter)
    .populate('projectId', 'title category budget deadline status')
    .populate('freelancerId', 'name title skills experience portfolio location hourlyRate')
    .sort({ createdAt: -1 })
    .lean();

  // Attach freelancer average ratings
  const freelancerIds = proposals
    .map((p) => p.freelancerId?._id)
    .filter(Boolean);

  const ratingAgg = await Review.aggregate([
    { $match: { freelancerId: { $in: freelancerIds } } },
    {
      $group: {
        _id: '$freelancerId',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);
  const ratingMap = new Map(ratingAgg.map((r) => [r._id.toString(), r]));

  const enriched = proposals.map((p) => {
    const r = p.freelancerId ? ratingMap.get(p.freelancerId._id.toString()) : null;
    return {
      ...p,
      freelancerRating: r ? Number(r.averageRating.toFixed(1)) : 0,
      freelancerReviewCount: r ? r.reviewCount : 0,
    };
  });

  res.status(200).json({
    success: true,
    data: { proposals: enriched, projects: clientProjects },
  });
});

/**
 * GET /api/proposals/project/:projectId
 * Lists proposals for a specific project (owner client or admin).
 */
const getProjectProposals = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const isOwner = project.clientId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view proposals for this project.');
  }

  const proposals = await Proposal.find({ projectId })
    .populate('freelancerId', 'name title skills experience portfolio location hourlyRate')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { proposals } });
});

/**
 * PATCH /api/proposals/:id/status
 * Accepts or rejects a proposal (owner client only).
 * Accepting a proposal automatically marks the project as Assigned
 * and rejects all other pending proposals for that project.
 */
const updateProposalStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid proposal ID.');
  }

  if (!['Accepted', 'Rejected'].includes(status)) {
    throw new ApiError(400, 'Proposal status must be either Accepted or Rejected.');
  }

  const proposal = await Proposal.findById(id);
  if (!proposal) {
    throw new ApiError(404, 'Proposal not found.');
  }

  const project = await Project.findById(proposal.projectId);
  if (!project) {
    throw new ApiError(404, 'Associated project not found.');
  }

  if (project.clientId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the project owner can accept or reject proposals.');
  }

  if (proposal.status !== 'Pending') {
    throw new ApiError(400, `This proposal has already been ${proposal.status.toLowerCase()}.`);
  }

  if (status === 'Accepted') {
    if (project.status !== 'Open') {
      throw new ApiError(400, 'This project has already been assigned or closed.');
    }

    proposal.status = 'Accepted';
    await proposal.save();

    // Auto-reject all other pending proposals for this project
    await Proposal.updateMany(
      {
        projectId: project._id,
        _id: { $ne: proposal._id },
        status: 'Pending',
      },
      { $set: { status: 'Rejected' } }
    );

    // Mark project as Assigned with the hired freelancer
    project.status = 'Assigned';
    project.assignedFreelancerId = proposal.freelancerId;
    await project.save();

    return res.status(200).json({
      success: true,
      message: 'Proposal accepted! Project has been marked as Assigned.',
      data: { proposal, project },
    });
  }

  proposal.status = 'Rejected';
  await proposal.save();

  return res.status(200).json({
    success: true,
    message: 'Proposal rejected.',
    data: { proposal },
  });
});

/**
 * DELETE /api/proposals/:id
 * Allows a freelancer to withdraw their own pending proposal.
 */
const deleteProposal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const proposal = await Proposal.findById(id);
  if (!proposal) {
    throw new ApiError(404, 'Proposal not found.');
  }

  if (proposal.freelancerId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only withdraw your own proposals.');
  }

  if (proposal.status !== 'Pending') {
    throw new ApiError(400, 'Only pending proposals can be withdrawn.');
  }

  await proposal.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Proposal withdrawn successfully.',
  });
});

module.exports = {
  createProposal,
  getMyProposals,
  getReceivedProposals,
  getProjectProposals,
  updateProposalStatus,
  deleteProposal,
};
