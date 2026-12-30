const mongoose = require('mongoose');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, PROJECT_STATUSES } = require('../utils/constants');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSkills(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (typeof raw === 'string') {
    return [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

/**
 * GET /api/projects
 * Public project listing with keyword search, skill, category, budget range, and status filters.
 */
const getProjects = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    skills = '',
    minBudget = '',
    maxBudget = '',
    status = 'Open',
    sort = 'newest',
    page = 1,
    limit = 9,
  } = req.query;

  const filter = {};

  if (status && status !== 'All') {
    if (PROJECT_STATUSES.includes(status)) {
      filter.status = status;
    }
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { requiredSkills: regex },
    ];
  }

  if (skills.trim()) {
    const skillList = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (skillList.length > 0) {
      filter.requiredSkills = {
        $all: skillList.map((s) => new RegExp(escapeRegex(s), 'i')),
      };
    }
  }

  if (minBudget !== '' || maxBudget !== '') {
    filter.budget = {};
    if (minBudget !== '' && !Number.isNaN(Number(minBudget))) {
      filter.budget.$gte = Number(minBudget);
    }
    if (maxBudget !== '' && !Number.isNaN(Number(maxBudget))) {
      filter.budget.$lte = Number(maxBudget);
    }
    if (Object.keys(filter.budget).length === 0) {
      delete filter.budget;
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    budget_high: { budget: -1 },
    budget_low: { budget: 1 },
    deadline: { deadline: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const currentPage = Math.max(1, Number(page) || 1);
  const perPage = Math.min(Math.max(1, Number(limit) || 9), 50);
  const skip = (currentPage - 1) * perPage;

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('clientId', 'name company location')
      .populate('assignedFreelancerId', 'name title')
      .sort(sortOrder)
      .skip(skip)
      .limit(perPage)
      .lean(),
    Project.countDocuments(filter),
  ]);

  // Attach proposal counts for each project
  const projectIds = projects.map((p) => p._id);
  const proposalCounts = await Proposal.aggregate([
    { $match: { projectId: { $in: projectIds } } },
    { $group: { _id: '$projectId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(proposalCounts.map((c) => [c._id.toString(), c.count]));

  const items = projects.map((project) => ({
    ...project,
    proposalCount: countMap.get(project._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: {
      projects: items,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage) || 1,
      },
    },
  });
});

/**
 * GET /api/projects/mine
 * Returns projects posted by the authenticated client.
 */
const getMyProjects = asyncHandler(async (req, res) => {
  const { status = 'All' } = req.query;
  const filter = { clientId: req.user._id };
  if (status && status !== 'All' && PROJECT_STATUSES.includes(status)) {
    filter.status = status;
  }

  const projects = await Project.find(filter)
    .populate('assignedFreelancerId', 'name title skills location')
    .sort({ createdAt: -1 })
    .lean();

  const ids = projects.map((p) => p._id);
  const counts = await Proposal.aggregate([
    { $match: { projectId: { $in: ids } } },
    {
      $group: {
        _id: '$projectId',
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
      },
    },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

  const items = projects.map((p) => {
    const c = countMap.get(p._id.toString());
    return {
      ...p,
      proposalCount: c ? c.total : 0,
      pendingProposals: c ? c.pending : 0,
    };
  });

  res.status(200).json({ success: true, data: { projects: items } });
});

/**
 * GET /api/projects/hired
 * Returns hired/assigned projects for either the client or the freelancer.
 */
const getHiredProjects = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === ROLES.CLIENT
      ? { clientId: req.user._id, assignedFreelancerId: { $ne: null } }
      : { assignedFreelancerId: req.user._id };

  const projects = await Project.find(filter)
    .populate('clientId', 'name company email location')
    .populate('assignedFreelancerId', 'name title email skills location portfolio')
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const [acceptedProposals, reviews] = await Promise.all([
    Proposal.find({ projectId: { $in: projectIds }, status: 'Accepted' }).lean(),
    Review.find({ projectId: { $in: projectIds } }).lean(),
  ]);

  const proposalMap = new Map(acceptedProposals.map((p) => [p.projectId.toString(), p]));
  const reviewMap = new Map(reviews.map((r) => [r.projectId.toString(), r]));

  const items = projects.map((project) => ({
    ...project,
    acceptedProposal: proposalMap.get(project._id.toString()) || null,
    review: reviewMap.get(project._id.toString()) || null,
  }));

  res.status(200).json({ success: true, data: { projects: items } });
});

/**
 * GET /api/projects/:id
 * Returns full details for a single project.
 */
const getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(id)
    .populate('clientId', 'name company location bio createdAt')
    .populate('assignedFreelancerId', 'name title skills location')
    .lean();

  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const proposalCount = await Proposal.countDocuments({ projectId: project._id });
  const review = await Review.findOne({ projectId: project._id })
    .populate('clientId', 'name company')
    .lean();

  let myProposal = null;
  if (req.user && req.user.role === ROLES.FREELANCER) {
    myProposal = await Proposal.findOne({
      projectId: project._id,
      freelancerId: req.user._id,
    }).lean();
  }

  res.status(200).json({
    success: true,
    data: {
      project: {
        ...project,
        proposalCount,
      },
      myProposal,
      review,
    },
  });
});

/**
 * POST /api/projects
 * Creates a new project (Client only).
 */
const createProject = asyncHandler(async (req, res) => {
  const { title, description, category, requiredSkills, budget, deadline } = req.body;

  const project = await Project.create({
    title,
    description,
    category,
    requiredSkills: normalizeSkills(requiredSkills),
    budget: Number(budget),
    deadline: new Date(deadline),
    clientId: req.user._id,
    status: 'Open',
  });

  const populated = await project.populate('clientId', 'name company location');

  res.status(201).json({
    success: true,
    message: 'Project posted successfully.',
    data: { project: populated },
  });
});

/**
 * PUT /api/projects/:id
 * Updates a project (owner client only).
 */
const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.clientId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit projects that you own.');
  }

  const { title, description, category, requiredSkills, budget, deadline, status } = req.body;

  if (title !== undefined) project.title = title;
  if (description !== undefined) project.description = description;
  if (category !== undefined) project.category = category;
  if (requiredSkills !== undefined) project.requiredSkills = normalizeSkills(requiredSkills);
  if (budget !== undefined) project.budget = Number(budget);
  if (deadline !== undefined) project.deadline = new Date(deadline);
  if (status !== undefined && PROJECT_STATUSES.includes(status)) {
    project.status = status;
  }

  await project.save();

  res.status(200).json({
    success: true,
    message: 'Project updated successfully.',
    data: { project },
  });
});

/**
 * PATCH /api/projects/:id/status
 * Updates the status of a client's project.
 */
const updateProjectStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!PROJECT_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid project status.');
  }

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const isOwner = project.clientId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to update this project status.');
  }

  project.status = status;
  await project.save();

  res.status(200).json({
    success: true,
    message: `Project status updated to ${status}.`,
    data: { project },
  });
});

/**
 * DELETE /api/projects/:id
 * Deletes a project and cascades removal of its proposals and reviews (owner client or admin).
 */
const deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const isOwner = project.clientId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You can only delete projects that you own.');
  }

  await Promise.all([
    Proposal.deleteMany({ projectId: project._id }),
    Review.deleteMany({ projectId: project._id }),
    project.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Project and related proposals deleted successfully.',
  });
});

module.exports = {
  getProjects,
  getMyProjects,
  getHiredProjects,
  getProjectById,
  createProject,
  updateProject,
  updateProjectStatus,
  deleteProject,
};
