const express = require('express');
const { body } = require('express-validator');
const {
  createProposal,
  getMyProposals,
  getReceivedProposals,
  getProjectProposals,
  updateProposalStatus,
  deleteProposal,
} = require('../controllers/proposalController');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/roleCheck');
const handleValidation = require('../middleware/validate');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize(ROLES.FREELANCER),
  [
    body('projectId').notEmpty().withMessage('Project ID is required.'),
    body('coverLetter')
      .trim()
      .isLength({ min: 20, max: 3000 })
      .withMessage('Cover letter must be between 20 and 3000 characters.'),
    body('proposedBudget')
      .isFloat({ min: 1 })
      .withMessage('Proposed budget must be a positive number.'),
    body('estimatedDays')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 365 })
      .withMessage('Estimated days must be between 1 and 365.'),
  ],
  handleValidation,
  createProposal
);

router.get('/my', authenticate, authorize(ROLES.FREELANCER), getMyProposals);
router.get('/received', authenticate, authorize(ROLES.CLIENT), getReceivedProposals);
router.get(
  '/project/:projectId',
  authenticate,
  authorize(ROLES.CLIENT, ROLES.ADMIN),
  getProjectProposals
);

router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.CLIENT),
  [
    body('status')
      .isIn(['Accepted', 'Rejected'])
      .withMessage('Status must be Accepted or Rejected.'),
  ],
  handleValidation,
  updateProposalStatus
);

router.delete('/:id', authenticate, authorize(ROLES.FREELANCER), deleteProposal);

module.exports = router;
