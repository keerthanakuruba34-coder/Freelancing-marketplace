import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2, Search, Clock } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDate, getApiError } from '../utils/formatters';

export default function MyProposalsPage() {
  const toast = useToast();
  const [proposals, setProposals] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadProposals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/proposals/my', {
        params: statusFilter !== 'All' ? { status: statusFilter } : {},
      });
      setProposals(res.data.data.proposals || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load your proposals.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.delete(`/proposals/${withdrawTarget._id}`);
      toast.success('Proposal withdrawn.');
      setWithdrawTarget(null);
      loadProposals();
    } catch (err) {
      toast.error(getApiError(err, 'Could not withdraw proposal.'));
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <DashboardLayout title="My Proposals">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Proposals</h1>
          <p className="page-subtitle">Track the status of every project pitch you have submitted.</p>
        </div>
        <Link to="/projects" className="btn btn-primary">
          <Search size={16} /> Find More Projects
        </Link>
      </div>

      <div className="tabs">
        {['All', 'Pending', 'Accepted', 'Rejected'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your proposals..." />
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={Send}
          title={statusFilter === 'All' ? 'No proposals submitted yet' : `No ${statusFilter.toLowerCase()} proposals`}
          description="Browse open projects that match your skills and submit a tailored cover letter."
          action={
            <Link to="/projects" className="btn btn-primary">
              Browse Projects
            </Link>
          }
        />
      ) : (
        <div className="stack">
          {proposals.map((prop) => (
            <article key={prop._id} className="card">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="row" style={{ gap: 8 }}>
                    <Link
                      to={`/projects/${prop.projectId?._id}`}
                      className="card-title"
                      style={{ color: 'var(--color-text)' }}
                    >
                      {prop.projectId?.title || 'Project'}
                    </Link>
                    <StatusBadge status={prop.status} />
                  </div>
                  <div className="text-sm text-muted mt-1">
                    {prop.projectId?.category} · Client:{' '}
                    {prop.projectId?.clientId?.company || prop.projectId?.clientId?.name || '—'} ·
                    Submitted {formatDate(prop.createdAt)}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div className="fw-800 tabular" style={{ fontSize: '1.2rem' }}>
                    {formatCurrency(prop.proposedBudget)}
                  </div>
                  <div className="text-xs text-muted">
                    Client budget: {formatCurrency(prop.projectId?.budget)}
                  </div>
                  {prop.estimatedDays && (
                    <div className="row text-xs text-secondary mt-1" style={{ justifyContent: 'flex-end', gap: 4 }}>
                      <Clock size={12} /> {prop.estimatedDays} days
                    </div>
                  )}
                </div>
              </div>

              <p className="prose-block text-sm mt-3" style={{ padding: '12px 14px', background: 'var(--color-bg)', borderRadius: 10 }}>
                {prop.coverLetter}
              </p>

              <div className="row-between mt-3">
                <div className="text-xs text-muted">
                  Project Status: <StatusBadge status={prop.projectId?.status || 'Open'} />
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <Link to={`/projects/${prop.projectId?._id}`} className="btn btn-secondary btn-sm">
                    View Project
                  </Link>
                  {prop.status === 'Pending' && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => setWithdrawTarget(prop)}
                    >
                      <Trash2 size={14} /> Withdraw
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="Withdraw this proposal?"
        message="This will remove your proposal for this project. You can submit a new one while the project remains Open."
        confirmLabel="Withdraw Proposal"
        loading={withdrawing}
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </DashboardLayout>
  );
}
