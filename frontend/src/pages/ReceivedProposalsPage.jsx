import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, X, Inbox, ExternalLink, Clock } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import RatingStars from '../components/RatingStars';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDate, getInitials, getApiError } from '../utils/formatters';

export default function ReceivedProposalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [actionTarget, setActionTarget] = useState(null); // { proposal, decision }
  const [processing, setProcessing] = useState(false);

  const loadProposals = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (projectFilter) params.projectId = projectFilter;
      if (statusFilter !== 'All') params.status = statusFilter;

      const res = await api.get('/proposals/received', { params });
      setProposals(res.data.data.proposals || []);
      setProjects(res.data.data.projects || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load proposals.'));
    } finally {
      setLoading(false);
    }
  }, [projectFilter, statusFilter, toast]);

  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  const confirmDecision = async () => {
    if (!actionTarget) return;
    setProcessing(true);
    try {
      await api.patch(`/proposals/${actionTarget.proposal._id}/status`, {
        status: actionTarget.decision,
      });
      toast.success(
        actionTarget.decision === 'Accepted'
          ? 'Proposal accepted! Project is now marked as Assigned.'
          : 'Proposal rejected.'
      );
      setActionTarget(null);
      loadProposals();
    } catch (err) {
      toast.error(getApiError(err, 'Could not update proposal status.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout title="Received Proposals">
      <div className="page-header">
        <div>
          <h1 className="page-title">Received Proposals</h1>
          <p className="page-subtitle">
            Review pitches from freelancers. Accepting a proposal automatically assigns the project.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="row" style={{ gap: 16 }}>
          <div className="form-group" style={{ minWidth: 240, flex: 1 }}>
            <label className="form-label" htmlFor="prop-project">Filter by Project</label>
            <select
              id="prop-project"
              className="select"
              value={projectFilter}
              onChange={(e) => {
                setProjectFilter(e.target.value);
                if (e.target.value) setSearchParams({ projectId: e.target.value });
                else setSearchParams({});
              }}
            >
              <option value="">All My Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ minWidth: 180 }}>
            <label className="form-label" htmlFor="prop-status">Status</label>
            <select
              id="prop-status"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading received proposals..." />
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No proposals found"
          description="Proposals submitted by freelancers to your projects will appear here."
        />
      ) : (
        <div className="stack">
          {proposals.map((prop) => {
            const freelancer = prop.freelancerId;
            return (
              <article key={prop._id} className="card">
                <div className="row-between" style={{ alignItems: 'flex-start', gap: 16 }}>
                  <div className="row" style={{ gap: 13 }}>
                    <span className="avatar avatar-md">{getInitials(freelancer?.name)}</span>
                    <div>
                      <div className="row" style={{ gap: 8 }}>
                        <Link
                          to={`/freelancers/${freelancer?._id}`}
                          className="fw-700"
                          style={{ color: 'var(--color-text)' }}
                        >
                          {freelancer?.name}
                        </Link>
                        <StatusBadge status={prop.status} />
                      </div>
                      <div className="text-sm text-secondary">{freelancer?.title || 'Freelancer'}</div>
                      {prop.freelancerReviewCount > 0 && (
                        <div className="row text-xs text-muted mt-1" style={{ gap: 5 }}>
                          <RatingStars rating={prop.freelancerRating} size={13} />
                          <span>
                            {prop.freelancerRating} ({prop.freelancerReviewCount} review
                            {prop.freelancerReviewCount === 1 ? '' : 's'})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="fw-800 tabular" style={{ fontSize: '1.25rem' }}>
                      {formatCurrency(prop.proposedBudget)}
                    </div>
                    <div className="text-xs text-muted">
                      Project budget: {formatCurrency(prop.projectId?.budget)}
                    </div>
                    {prop.estimatedDays && (
                      <div className="row text-xs text-secondary mt-1" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <Clock size={12} /> {prop.estimatedDays} days delivery
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3" style={{ padding: '14px 16px', background: 'var(--color-bg)', borderRadius: 10 }}>
                  <div className="text-xs fw-700 text-muted mb-1">
                    FOR PROJECT:{' '}
                    <Link to={`/projects/${prop.projectId?._id}`} style={{ color: 'var(--color-primary)' }}>
                      {prop.projectId?.title}
                    </Link>
                  </div>
                  <p className="prose-block text-sm">{prop.coverLetter}</p>
                </div>

                <div className="row-between mt-3">
                  <div className="tag-list">
                    {(freelancer?.skills || []).slice(0, 5).map((s) => (
                      <span key={s} className="tag">{s}</span>
                    ))}
                  </div>

                  <div className="row" style={{ gap: 8 }}>
                    <Link to={`/freelancers/${freelancer?._id}`} className="btn btn-secondary btn-sm">
                      Profile <ExternalLink size={13} />
                    </Link>
                    {prop.status === 'Pending' && prop.projectId?.status === 'Open' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setActionTarget({ proposal: prop, decision: 'Rejected' })}
                        >
                          <X size={15} /> Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setActionTarget({ proposal: prop, decision: 'Accepted' })}
                        >
                          <Check size={15} /> Accept &amp; Hire
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-xs text-muted mt-2">Submitted on {formatDate(prop.createdAt)}</div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(actionTarget)}
        variant={actionTarget?.decision === 'Accepted' ? 'primary' : 'danger'}
        title={
          actionTarget?.decision === 'Accepted'
            ? 'Accept proposal and hire freelancer?'
            : 'Reject this proposal?'
        }
        message={
          actionTarget?.decision === 'Accepted'
            ? `Hiring ${actionTarget?.proposal?.freelancerId?.name} for ${formatCurrency(actionTarget?.proposal?.proposedBudget)} will mark the project as Assigned and automatically reject other pending proposals.`
            : `Are you sure you want to reject ${actionTarget?.proposal?.freelancerId?.name}'s proposal?`
        }
        confirmLabel={actionTarget?.decision === 'Accepted' ? 'Accept & Hire' : 'Reject Proposal'}
        loading={processing}
        onConfirm={confirmDecision}
        onCancel={() => setActionTarget(null)}
      />
    </DashboardLayout>
  );
}
