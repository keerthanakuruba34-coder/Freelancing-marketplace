const mongoose = require('mongoose');
const { PROJECT_STATUSES, PROJECT_CATEGORIES } = require('../utils/constants');

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: PROJECT_CATEGORIES,
        message: 'Please select a valid project category',
      },
    },
    requiredSkills: {
      type: [String],
      required: [true, 'At least one required skill must be specified'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Please add at least one required skill',
      },
      set: (skills) => {
        if (!Array.isArray(skills)) return [];
        const cleaned = skills
          .map((s) => String(s).trim())
          .filter(Boolean);
        return [...new Set(cleaned)];
      },
    },
    budget: {
      type: Number,
      required: [true, 'Budget is required'],
      min: [1, 'Budget must be at least $1'],
    },
    deadline: {
      type: Date,
      required: [true, 'Deadline is required'],
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedFreelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'Open',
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

projectSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' });
projectSchema.index({ category: 1, status: 1, budget: 1 });
projectSchema.index({ clientId: 1, createdAt: -1 });
projectSchema.index({ assignedFreelancerId: 1 });

module.exports = mongoose.model('Project', projectSchema);
