import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Calendar, Star, ExternalLink } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import RatingStars from '../components/RatingStars';
import ReviewModal from '../components/ReviewModal';
import { formatCurrency, formatDate, getInitials, getApiError } from '../utils/formatters';

export default function HiredProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isClient = user?.role === 'client';

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadHired = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/projects/hired');
      setProjects(res.data.data.projects || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load hired projects.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadHired();
  }, [loadHired]);

  const handleStatusUpdate = async (projectId, status) => {
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      toast.success(`Project marked as ${status}.`);
      loadHired();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update status.'));
    }
  };

  const handleReviewSubmit = async (payload) => {
    setSubmittingReview(true);
    try {
      await api.post('/reviews', payload);
      toast.success('Review submitted! Thank you for your feedback.');
      setReviewTarget(null);
      loadHired();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <DashboardLayout title="Hired Projects">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isClient ? 'Hired Freelancers & Active Work' : 'My Hired Projects'}
          </h1>
          <p className="page-subtitle">
            {isClient
              ? 'Track assigned projects, update delivery status, and leave reviews upon completion.'
              : 'View all projects where your proposal was accepted.'}
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading hired projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={isClient ? 'No freelancers hired yet' : 'No hired projects yet'}
          description={
            isClient
              ? 'Accept a proposal from your Received Proposals page to hire a freelancer and track progress here.'
              : 'Once a client accepts one of your proposals, the project will appear here.'
          }
          action={
            <Link to={isClient ? '/client/proposals' : '/projects'} className="btn btn-primary">
              {isClient ? 'Review Proposals' : 'Browse Projects'}
            </Link>
          }
        />
      ) : (
        <div className="stack">
          {projects.map((proj) => {
            const partner = isClient ? proj.assignedFreelancerId : proj.clientId;
            return (
              <article key={proj._id} className="card">
                <div className="row-between" style={{ alignItems: 'flex-start', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="project-card-category">{proj.category}</span>
                      <StatusBadge status={proj.status} />
                    </div>
                    <h2 className="card-title mt-2" style={{ fontSize: '1.15rem' }}>
                      <Link to={`/projects/${proj._id}`}>{proj.title}</Link>
                    </h2>
                    <div className="row text-sm text-muted mt-1" style={{ gap: 16 }}>
                      <span className="row" style={{ gap: 5 }}>
                        <Calendar size={14} /> Deadline: {formatDate(proj.deadline)}
                      </span>
                      <span>
                        Agreed Budget:{' '}
                        <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                          {formatCurrency(proj.acceptedProposal?.proposedBudget || proj.budget)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {isClient && (
                    <div className="form-group" style={{ minWidth: 160 }}>
                      <label className="text-xs fw-600 text-muted" htmlFor={`status-${proj._id}`}>
                        Project Status
                      </label>
                      <select
                        id={`status-${proj._id}`}
                        className="select"
                        style={{ padding: '7px 10px', fontSize: '0.85rem' }}
                        value={proj.status}
                        onChange={(e) => handleStatusUpdate(proj._id, e.target.value)}
                      >
                        <option value="Assigned">Assigned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  )}
                </div>

                <div
                  className="row-between mt-3"
                  style={{
                    padding: '13px 16px',
                    background: 'var(--color-bg)',
                    borderRadius: 10,
                  }}
                >
                  <div className="row" style={{ gap: 11 }}>
                    <span className="avatar">{getInitials(partner?.name)}</span>
                    <div>
                      <div className="text-xs fw-700 text-muted">
                        {isClient ? 'HIRED FREELANCER' : 'CLIENT'}
                      </div>
                      <div className="fw-700 text-sm">{partner?.name}</div>
                      <div className="text-xs text-secondary">
                        {isClient ? partner?.title : partner?.company || partner?.location}
                      </div>
                    </div>
                  </div>

                  <div className="row" style={{ gap: 8 }}>
                    {isClient && partner?._id && (
                      <Link to={`/freelancers/${partner._id}`} className="btn btn-secondary btn-sm">
                        Profile <ExternalLink size={13} />
                      </Link>
                    )}
                    <Link to={`/projects/${proj._id}`} className="btn btn-secondary btn-sm">
                      Details
                    </Link>
                    {isClient && proj.status === 'Completed' && !proj.review && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setReviewTarget(proj)}
                      >
                        <Star size={14} /> Leave Review
                      </button>
                    )}
                  </div>
                </div>

                {proj.review && (
                  <div className="mt-3" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="text-xs fw-700 text-muted">REVIEW:</span>
                      <RatingStars rating={proj.review.rating} size={14} />
                    </div>
                    <p className="text-sm text-secondary mt-1">“{proj.review.feedback}”</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ReviewModal
        open={Boolean(reviewTarget)}
        project={reviewTarget}
        loading={submittingReview}
        onSubmit={handleReviewSubmit}
        onClose={() => setReviewTarget(null)}
      />
    </DashboardLayout>
  );
}
