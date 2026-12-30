const mongoose = require('mongoose');
const { PROPOSAL_STATUSES } = require('../utils/constants');

const proposalSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      trim: true,
      minlength: [20, 'Cover letter must be at least 20 characters'],
      maxlength: [3000, 'Cover letter cannot exceed 3000 characters'],
    },
    proposedBudget: {
      type: Number,
      required: [true, 'Proposed budget is required'],
      min: [1, 'Proposed budget must be at least $1'],
    },
    estimatedDays: {
      type: Number,
      min: [1, 'Estimated days must be at least 1'],
      max: [365, 'Estimated days cannot exceed 365'],
      default: null,
    },
    status: {
      type: String,
      enum: PROPOSAL_STATUSES,
      default: 'Pending',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

// Prevent duplicate proposals from the same freelancer for the same project
proposalSchema.index({ projectId: 1, freelancerId: 1 }, { unique: true });
proposalSchema.index({ freelancerId: 1, createdAt: -1 });
proposalSchema.index({ projectId: 1, status: 1 });

module.exports = mongoose.model('Proposal', proposalSchema);
