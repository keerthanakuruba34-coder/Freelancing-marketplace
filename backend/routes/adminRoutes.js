const express = require('express');
const {
  getStats,
  getUsers,
  toggleUserStatus,
  deleteUser,
  getAllProjects,
} = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');
const { ROLES } = require('../utils/constants');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/projects', getAllProjects);

module.exports = router;
