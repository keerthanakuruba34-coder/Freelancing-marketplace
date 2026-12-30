const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  getMyProjects,
  getHiredProjects,
  getProjectById,
  createProject,
  updateProject,
  updateProjectStatus,
  deleteProject,
} = require('../controllers/projectController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');
const handleValidation = require('../middleware/validate');
const { PROJECT_CATEGORIES, PROJECT_STATUSES, ROLES } = require('../utils/constants');

const router = express.Router();

// Public listing
router.get('/', getProjects);

// Protected collection routes (declared before /:id)
router.get('/mine', authenticate, authorize(ROLES.CLIENT), getMyProjects);
router.get('/hired', authenticate, authorize(ROLES.CLIENT, ROLES.FREELANCER), getHiredProjects);

// Single project details (optionalAuth attaches user's proposal state if freelancer logged in)
router.get('/:id', optionalAuth, getProjectById);

router.post(
  '/',
  authenticate,
  authorize(ROLES.CLIENT),
  [
    body('title')
      .trim()
      .isLength({ min: 5, max: 120 })
      .withMessage('Project title must be between 5 and 120 characters.'),
    body('description')
      .trim()
      .isLength({ min: 20, max: 5000 })
      .withMessage('Description must be at least 20 characters.'),
    body('category')
      .isIn(PROJECT_CATEGORIES)
      .withMessage('Please select a valid category.'),
    body('requiredSkills')
      .custom((val) => {
        if (Array.isArray(val) && val.filter(Boolean).length > 0) return true;
        if (typeof val === 'string' && val.split(',').map((s) => s.trim()).filter(Boolean).length > 0) {
          return true;
        }
        return false;
      })
      .withMessage('Please specify at least one required skill.'),
    body('budget')
      .isFloat({ min: 1 })
      .withMessage('Budget must be a positive number.'),
    body('deadline')
      .isISO8601()
      .withMessage('Please provide a valid deadline date.'),
  ],
  handleValidation,
  createProject
);

router.put(
  '/:id',
  authenticate,
  authorize(ROLES.CLIENT),
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 5, max: 120 })
      .withMessage('Project title must be between 5 and 120 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ min: 20, max: 5000 })
      .withMessage('Description must be at least 20 characters.'),
    body('category')
      .optional()
      .isIn(PROJECT_CATEGORIES)
      .withMessage('Please select a valid category.'),
    body('budget')
      .optional()
      .isFloat({ min: 1 })
      .withMessage('Budget must be a positive number.'),
    body('deadline')
      .optional()
      .isISO8601()
      .withMessage('Please provide a valid deadline date.'),
    body('status')
      .optional()
      .isIn(PROJECT_STATUSES)
      .withMessage('Invalid project status.'),
  ],
  handleValidation,
  updateProject
);

router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.CLIENT, ROLES.ADMIN),
  [
    body('status')
      .isIn(PROJECT_STATUSES)
      .withMessage('Invalid project status.'),
  ],
  handleValidation,
  updateProjectStatus
);

router.delete('/:id', authenticate, authorize(ROLES.CLIENT, ROLES.ADMIN), deleteProject);

module.exports = router;
