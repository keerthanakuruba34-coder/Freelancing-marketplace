import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Activity,
  Inbox,
  UserCheck,
  PlusCircle,
  Edit3,
  Trash2,
  Eye,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { PROJECT_STATUSES } from '../utils/constants';
import { formatCurrency, formatDate, getApiError } from '../utils/formatters';

export default function ClientDashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [recentProposals, setRecentProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, projRes] = await Promise.all([
        api.get('/users/dashboard'),
        api.get('/projects/mine'),
      ]);
      setStats(dashRes.data.data.stats);
      setRecentProposals(dashRes.data.data.recentProposals || []);
      setProjects(projRes.data.data.projects || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load client dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (projectId, status) => {
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      toast.success(`Project status updated to ${status}.`);
      loadData();
    } catch (err) {
      toast.error(getApiError(err, 'Could not update project status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      toast.success('Project deleted successfully.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout title="Client Dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">
            Manage your posted projects, review proposals, and track hired freelancers.
          </p>
        </div>
        <Link to="/projects/new" className="btn btn-primary">
          <PlusCircle size={17} /> Post New Project
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Projects Posted"
              value={stats?.totalProjects ?? 0}
              icon={FolderKanban}
              tone="teal"
            />
            <StatCard
              label="Active Projects"
              value={stats?.activeProjects ?? 0}
              hint="Open, Assigned & In Progress"
              icon={Activity}
              tone="blue"
            />
            <StatCard
              label="Received Proposals"
              value={stats?.receivedProposals ?? 0}
              icon={Inbox}
              tone="amber"
            />
            <StatCard
              label="Hired Freelancers"
              value={stats?.hiredFreelancers ?? 0}
              hint={`${stats?.completedProjects ?? 0} completed`}
              icon={UserCheck}
              tone="green"
            />
          </div>

          {/* My Posted Projects Table */}
          <div className="card mb-4">
            <div className="card-header">
              <h2 className="card-title">My Posted Projects</h2>
              <Link to="/hired" className="text-sm fw-600" style={{ color: 'var(--color-primary)' }}>
                View Hired Projects →
              </Link>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects posted yet"
                description="Create your first project brief to start receiving tailored proposals from freelancers."
                action={
                  <Link to="/projects/new" className="btn btn-primary">
                    <PlusCircle size={16} /> Post Your First Project
                  </Link>
                }
              />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Project Title</th>
                      <th>Budget</th>
                      <th>Deadline</th>
                      <th>Proposals</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link to={`/projects/${p._id}`} className="fw-700" style={{ color: 'var(--color-text)' }}>
                            {p.title}
                          </Link>
                          <div className="text-xs text-muted mt-1">
                            {p.category}
                            {p.assignedFreelancerId && ` · Hired: ${p.assignedFreelancerId.name}`}
                          </div>
                        </td>
                        <td className="tabular fw-600">{formatCurrency(p.budget)}</td>
                        <td className="text-sm text-secondary">{formatDate(p.deadline)}</td>
                        <td>
                          <Link
                            to={`/client/proposals?projectId=${p._id}`}
                            className="fw-600 text-sm"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            {p.proposalCount ?? 0} received
                            {p.pendingProposals > 0 && ` (${p.pendingProposals} new)`}
                          </Link>
                        </td>
                        <td>
                          <select
                            className="select"
                            style={{ width: 'auto', padding: '5px 9px', fontSize: '0.82rem' }}
                            value={p.status}
                            onChange={(e) => handleStatusChange(p._id, e.target.value)}
                            aria-label={`Change status for ${p.title}`}
                          >
                            {PROJECT_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                            <Link
                              to={`/projects/${p._id}`}
                              className="btn btn-ghost btn-sm"
                              title="View project"
                            >
                              <Eye size={15} />
                            </Link>
                            <Link
                              to={`/projects/${p._id}/edit`}
                              className="btn btn-ghost btn-sm"
                              title="Edit project"
                            >
                              <Edit3 size={15} />
                            </Link>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--color-danger)' }}
                              title="Delete project"
                              onClick={() => setDeleteTarget(p)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Proposals */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Proposals</h2>
              <Link to="/client/proposals" className="text-sm fw-600" style={{ color: 'var(--color-primary)' }}>
                Manage all →
              </Link>
            </div>

            {recentProposals.length === 0 ? (
              <p className="text-sm text-muted">No proposals received yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Freelancer</th>
                      <th>Project</th>
                      <th>Proposed Budget</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentProposals.map((prop) => (
                      <tr key={prop._id}>
                        <td>
                          <Link
                            to={`/freelancers/${prop.freelancerId?._id}`}
                            className="fw-600"
                            style={{ color: 'var(--color-primary)' }}
                          >
                            {prop.freelancerId?.name}
                          </Link>
                          <div className="text-xs text-muted">{prop.freelancerId?.title}</div>
                        </td>
                        <td className="text-sm">{prop.projectId?.title}</td>
                        <td className="fw-600 tabular">{formatCurrency(prop.proposedBudget)}</td>
                        <td><StatusBadge status={prop.status} /></td>
                        <td className="text-sm text-muted">{formatDate(prop.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All received proposals for this project will also be removed.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
