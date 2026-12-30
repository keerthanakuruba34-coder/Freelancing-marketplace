const express = require('express');
const { body } = require('express-validator');
const { createReview, getFreelancerReviews } = require('../controllers/reviewController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');
const handleValidation = require('../middleware/validate');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get('/freelancer/:freelancerId', getFreelancerReviews);

router.post(
  '/',
  authenticate,
  authorize(ROLES.CLIENT),
  [
    body('projectId').notEmpty().withMessage('Project ID is required.'),
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be an integer between 1 and 5.'),
    body('feedback')
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage('Feedback must be between 5 and 1000 characters.'),
  ],
  handleValidation,
  createReview
);

module.exports = router;
