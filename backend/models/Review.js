const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    feedback: {
      type: String,
      required: [true, 'Review feedback is required'],
      trim: true,
      minlength: [5, 'Feedback must be at least 5 characters'],
      maxlength: [1000, 'Feedback cannot exceed 1000 characters'],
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

reviewSchema.index({ projectId: 1, clientId: 1 }, { unique: true });
reviewSchema.index({ freelancerId: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
