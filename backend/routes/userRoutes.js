const express = require('express');
const { body } = require('express-validator');
const {
  getFreelancers,
  getFreelancerById,
  updateProfile,
  changePassword,
  getDashboardStats,
} = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const handleValidation = require('../middleware/validate');

const router = express.Router();

router.get('/freelancers', getFreelancers);
router.get('/freelancers/:id', getFreelancerById);

router.get('/dashboard', authenticate, getDashboardStats);

router.put(
  '/profile',
  authenticate,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters.'),
    body('portfolio')
      .optional({ values: 'falsy' })
      .trim()
      .isURL({ require_protocol: true })
      .withMessage('Portfolio must be a valid URL starting with http:// or https://'),
    body('hourlyRate')
      .optional({ values: 'falsy' })
      .isFloat({ min: 0 })
      .withMessage('Hourly rate must be a non-negative number.'),
  ],
  handleValidation,
  updateProfile
);

router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long.'),
  ],
  handleValidation,
  changePassword
);

module.exports = router;
