import { useState } from 'react';
import RatingStars from './RatingStars';

export default function ReviewModal({ open, project, loading = false, onSubmit, onClose }) {
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  if (!open || !project) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (feedback.trim().length < 5) {
      setError('Please write at least 5 characters of feedback.');
      return;
    }
    setError('');
    onSubmit({ projectId: project._id, rating, feedback: feedback.trim() });
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 className="card-title">Leave a Review</h3>
        <p className="text-secondary text-sm mt-1">
          Share your experience working with{' '}
          <strong>{project.assignedFreelancerId?.name || 'the freelancer'}</strong> on{' '}
          <em>{project.title}</em>.
        </p>

        <form onSubmit={handleSubmit} className="form-grid mt-3">
          <div className="form-group">
            <label className="form-label">Rating</label>
            <div className="row">
              <RatingStars rating={rating} size={24} interactive onChange={setRating} />
              <span className="text-sm fw-600 text-secondary">{rating} / 5</span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="review-feedback">
              Feedback
            </label>
            <textarea
              id="review-feedback"
              className="textarea"
              rows={4}
              placeholder="Describe the quality of work, communication, and timeliness..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
            {error && <span className="form-error">{error}</span>}
          </div>

          <div className="modal-actions" style={{ marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
