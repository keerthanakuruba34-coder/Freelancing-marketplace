const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, PROJECT_STATUSES } = require('../utils/constants');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/admin/stats
 * Returns platform-wide statistics for the Admin dashboard.
 */
const getStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalFreelancers,
    totalClients,
    suspendedUsers,
    totalProjects,
    openProjects,
    assignedProjects,
    completedProjects,
    totalProposals,
    acceptedProposals,
    pendingProposals,
    totalReviews,
    recentUsers,
    recentProjects,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: ROLES.FREELANCER }),
    User.countDocuments({ role: ROLES.CLIENT }),
    User.countDocuments({ isActive: false }),
    Project.countDocuments({}),
    Project.countDocuments({ status: 'Open' }),
    Project.countDocuments({ status: { $in: ['Assigned', 'In Progress'] } }),
    Project.countDocuments({ status: 'Completed' }),
    Proposal.countDocuments({}),
    Proposal.countDocuments({ status: 'Accepted' }),
    Proposal.countDocuments({ status: 'Pending' }),
    Review.countDocuments({}),
    User.find({}).select('-password').sort({ createdAt: -1 }).limit(5).lean(),
    Project.find({})
      .populate('clientId', 'name company')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalFreelancers,
        totalClients,
        suspendedUsers,
        totalProjects,
        openProjects,
        assignedProjects,
        completedProjects,
        totalProposals,
        acceptedProposals,
        pendingProposals,
        totalReviews,
      },
      recentUsers,
      recentProjects,
    },
  });
});

/**
 * GET /api/admin/users
 * Lists registered users with optional search and role filtering.
 */
const getUsers = asyncHandler(async (req, res) => {
  const { search = '', role = 'All', status = 'All' } = req.query;
  const filter = {};

  if (['client', 'freelancer', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { users } });
});

/**
 * PATCH /api/admin/users/:id/status
 * Activates or suspends a user account.
 */
const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const user = await User.findById(id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot suspend your own administrator account.');
  }

  if (user.role === ROLES.ADMIN) {
    throw new ApiError(400, 'Administrator accounts cannot be suspended here.');
  }

  user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    message: user.isActive ? 'User account reactivated.' : 'User account suspended.',
    data: { user },
  });
});

/**
 * DELETE /api/admin/users/:id
 * Deletes a non-admin user account and related records.
 */
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.role === ROLES.ADMIN) {
    throw new ApiError(400, 'Administrator accounts cannot be deleted.');
  }

  const userProjects = await Project.find({ clientId: user._id }).select('_id').lean();
  const projectIds = userProjects.map((p) => p._id);

  await Promise.all([
    Proposal.deleteMany({
      $or: [{ freelancerId: user._id }, { projectId: { $in: projectIds } }],
    }),
    Review.deleteMany({
      $or: [
        { clientId: user._id },
        { freelancerId: user._id },
        { projectId: { $in: projectIds } },
      ],
    }),
    Project.deleteMany({ clientId: user._id }),
    Project.updateMany(
      { assignedFreelancerId: user._id },
      { $set: { assignedFreelancerId: null, status: 'Open' } }
    ),
    user.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'User account and associated data removed successfully.',
  });
});

/**
 * GET /api/admin/projects
 * Lists all projects on the platform for moderation.
 */
const getAllProjects = asyncHandler(async (req, res) => {
  const { search = '', status = 'All', category = 'All' } = req.query;
  const filter = {};

  if (status !== 'All' && PROJECT_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (category !== 'All') {
    filter.category = category;
  }
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const projects = await Project.find(filter)
    .populate('clientId', 'name email company')
    .populate('assignedFreelancerId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const ids = projects.map((p) => p._id);
  const counts = await Proposal.aggregate([
    { $match: { projectId: { $in: ids } } },
    { $group: { _id: '$projectId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const items = projects.map((p) => ({
    ...p,
    proposalCount: countMap.get(p._id.toString()) || 0,
  }));

  res.status(200).json({ success: true, data: { projects: items } });
});

module.exports = {
  getStats,
  getUsers,
  toggleUserStatus,
  deleteUser,
  getAllProjects,
};
