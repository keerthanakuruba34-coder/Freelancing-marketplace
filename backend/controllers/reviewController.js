const mongoose = require('mongoose');
const Review = require('../models/Review');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * POST /api/reviews
 * Submits a client review for the freelancer hired on a completed project.
 */
const createReview = asyncHandler(async (req, res) => {
  const { projectId, rating, feedback } = req.body;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.clientId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the project owner can leave a review.');
  }

  if (!project.assignedFreelancerId) {
    throw new ApiError(400, 'No freelancer is assigned to this project.');
  }

  if (project.status !== 'Completed') {
    throw new ApiError(400, 'Please mark the project as Completed before leaving a review.');
  }

  const existing = await Review.findOne({
    projectId: project._id,
    clientId: req.user._id,
  });

  if (existing) {
    throw new ApiError(409, 'You have already reviewed this project.');
  }

  const review = await Review.create({
    projectId: project._id,
    clientId: req.user._id,
    freelancerId: project.assignedFreelancerId,
    rating: Number(rating),
    feedback,
  });

  const populated = await review.populate([
    { path: 'clientId', select: 'name company' },
    { path: 'projectId', select: 'title category' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    data: { review: populated },
  });
});

/**
 * GET /api/reviews/freelancer/:freelancerId
 * Lists reviews received by a freelancer.
 */
const getFreelancerReviews = asyncHandler(async (req, res) => {
  const { freelancerId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(freelancerId)) {
    throw new ApiError(400, 'Invalid freelancer ID.');
  }

  const reviews = await Review.find({ freelancerId })
    .populate('clientId', 'name company')
    .populate('projectId', 'title category')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { reviews } });
});

module.exports = { createReview, getFreelancerReviews };
