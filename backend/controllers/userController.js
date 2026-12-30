const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/users/freelancers
 * Public directory of active freelancers with rating summary.
 */
const getFreelancers = asyncHandler(async (req, res) => {
  const { search = '', skill = '', limit = 20 } = req.query;
  const query = { role: ROLES.FREELANCER, isActive: true };

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ name: regex }, { title: regex }, { skills: regex }];
  }
  if (skill.trim()) {
    query.skills = { $regex: new RegExp(escapeRegex(skill.trim()), 'i') };
  }

  const freelancers = await User.find(query)
    .select('-password -email')
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 20, 50))
    .lean();

  const ids = freelancers.map((f) => f._id);
  const ratingStats = await Review.aggregate([
    { $match: { freelancerId: { $in: ids } } },
    {
      $group: {
        _id: '$freelancerId',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const completedStats = await Project.aggregate([
    { $match: { assignedFreelancerId: { $in: ids }, status: 'Completed' } },
    { $group: { _id: '$assignedFreelancerId', completedCount: { $sum: 1 } } },
  ]);

  const ratingMap = new Map(ratingStats.map((r) => [r._id.toString(), r]));
  const completedMap = new Map(completedStats.map((c) => [c._id.toString(), c.completedCount]));

  const data = freelancers.map((f) => {
    const r = ratingMap.get(f._id.toString());
    return {
      ...f,
      averageRating: r ? Number(r.averageRating.toFixed(1)) : 0,
      reviewCount: r ? r.reviewCount : 0,
      completedProjects: completedMap.get(f._id.toString()) || 0,
    };
  });

  res.status(200).json({ success: true, data });
});

/**
 * GET /api/users/freelancers/:id
 * Public freelancer profile page data including stats and client reviews.
 */
const getFreelancerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid freelancer ID.');
  }

  const freelancer = await User.findOne({ _id: id, role: ROLES.FREELANCER })
    .select('-password -email')
    .lean();

  if (!freelancer) {
    throw new ApiError(404, 'Freelancer profile not found.');
  }

  const [reviews, completedProjects, activeProjects, ratingAgg] = await Promise.all([
    Review.find({ freelancerId: freelancer._id })
      .populate('clientId', 'name company')
      .populate('projectId', 'title category')
      .sort({ createdAt: -1 })
      .lean(),
    Project.countDocuments({ assignedFreelancerId: freelancer._id, status: 'Completed' }),
    Project.countDocuments({
      assignedFreelancerId: freelancer._id,
      status: { $in: ['Assigned', 'In Progress'] },
    }),
    Review.aggregate([
      { $match: { freelancerId: freelancer._id } },
      {
        $group: {
          _id: '$freelancerId',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const stats = {
    averageRating: ratingAgg[0] ? Number(ratingAgg[0].averageRating.toFixed(1)) : 0,
    reviewCount: ratingAgg[0] ? ratingAgg[0].reviewCount : 0,
    completedProjects,
    activeProjects,
  };

  res.status(200).json({
    success: true,
    data: { freelancer, stats, reviews },
  });
});

/**
 * PUT /api/users/profile
 * Updates the currently authenticated user's profile settings.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'title',
    'company',
    'location',
    'bio',
    'experience',
    'portfolio',
    'hourlyRate',
    'skills',
  ];

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (field === 'skills') {
        const raw = req.body.skills;
        user.skills = Array.isArray(raw)
          ? raw
          : typeof raw === 'string'
            ? raw.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
      } else if (field === 'hourlyRate') {
        user.hourlyRate = Math.max(0, Number(req.body.hourlyRate) || 0);
      } else {
        user[field] = String(req.body[field]).trim();
      }
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toJSON() },
  });
});

/**
 * PUT /api/users/password
 * Changes the authenticated user's password.
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

/**
 * GET /api/users/dashboard
 * Returns role-specific KPI counts and recent records for Client or Freelancer dashboards.
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  if (req.user.role === ROLES.CLIENT) {
    const clientProjects = await Project.find({ clientId: userId }).select('_id status assignedFreelancerId').lean();
    const projectIds = clientProjects.map((p) => p._id);

    const [receivedProposals, recentProjects, recentProposals] = await Promise.all([
      Proposal.countDocuments({ projectId: { $in: projectIds } }),
      Project.find({ clientId: userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('assignedFreelancerId', 'name title')
        .lean(),
      Proposal.find({ projectId: { $in: projectIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('freelancerId', 'name title skills')
        .populate('projectId', 'title budget status')
        .lean(),
    ]);

    const activeProjects = clientProjects.filter((p) =>
      ['Open', 'Assigned', 'In Progress'].includes(p.status)
    ).length;
    const completedProjects = clientProjects.filter((p) => p.status === 'Completed').length;
    const hiredFreelancers = clientProjects.filter((p) => p.assignedFreelancerId).length;

    return res.status(200).json({
      success: true,
      data: {
        role: ROLES.CLIENT,
        stats: {
          totalProjects: clientProjects.length,
          activeProjects,
          receivedProposals,
          hiredFreelancers,
          completedProjects,
        },
        recentProjects,
        recentProposals,
      },
    });
  }

  if (req.user.role === ROLES.FREELANCER) {
    const [
      availableProjects,
      submittedProposals,
      acceptedProposals,
      rejectedProposals,
      pendingProposals,
      hiredProjects,
      recentProposals,
      recommendedProjects,
    ] = await Promise.all([
      Project.countDocuments({ status: 'Open' }),
      Proposal.countDocuments({ freelancerId: userId }),
      Proposal.countDocuments({ freelancerId: userId, status: 'Accepted' }),
      Proposal.countDocuments({ freelancerId: userId, status: 'Rejected' }),
      Proposal.countDocuments({ freelancerId: userId, status: 'Pending' }),
      Project.countDocuments({ assignedFreelancerId: userId }),
      Proposal.find({ freelancerId: userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate({
          path: 'projectId',
          select: 'title category budget deadline status clientId',
          populate: { path: 'clientId', select: 'name company' },
        })
        .lean(),
      Project.find({ status: 'Open' })
        .sort({ createdAt: -1 })
        .limit(4)
        .populate('clientId', 'name company location')
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        role: ROLES.FREELANCER,
        stats: {
          availableProjects,
          submittedProposals,
          acceptedProposals,
          rejectedProposals,
          pendingProposals,
          hiredProjects,
        },
        recentProposals,
        recommendedProjects,
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: { role: req.user.role, stats: {} },
  });
});

module.exports = {
  getFreelancers,
  getFreelancerById,
  updateProfile,
  changePassword,
  getDashboardStats,
};
