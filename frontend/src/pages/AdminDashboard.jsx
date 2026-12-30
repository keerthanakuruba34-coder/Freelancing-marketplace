import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Briefcase,
  FolderKanban,
  Send,
  ShieldBan,
  CheckCircle2,
  Trash2,
  Search,
} from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDate, getApiError } from '../utils/formatters';

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const toast = useToast();

  const [statsData, setStatsData] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [projectSearch, setProjectSearch] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState('All');

  const [confirmModal, setConfirmModal] = useState(null); // { type, item }
  const [processing, setProcessing] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, projRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users', {
          params: {
            ...(userSearch.trim() ? { search: userSearch.trim() } : {}),
            ...(userRoleFilter !== 'All' ? { role: userRoleFilter } : {}),
          },
        }),
        api.get('/admin/projects', {
          params: {
            ...(projectSearch.trim() ? { search: projectSearch.trim() } : {}),
            ...(projectStatusFilter !== 'All' ? { status: projectStatusFilter } : {}),
          },
        }),
      ]);
      setStatsData(statsRes.data.data);
      setUsers(usersRes.data.data.users || []);
      setProjects(projRes.data.data.projects || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load admin data.'));
    } finally {
      setLoading(false);
    }
  }, [userSearch, userRoleFilter, projectSearch, projectStatusFilter, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const setTab = (tab) => {
    if (tab === 'overview') setSearchParams({});
    else setSearchParams({ tab });
  };

  const handleToggleUser = async (targetUser) => {
    try {
      await api.patch(`/admin/users/${targetUser._id}/status`, {
        isActive: !targetUser.isActive,
      });
      toast.success(
        targetUser.isActive ? `${targetUser.name} suspended.` : `${targetUser.name} reactivated.`
      );
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Could not update user status.'));
    }
  };

  const handleModerateProjectStatus = async (projectId, status) => {
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      toast.success(`Project status updated to ${status}.`);
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to update project status.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmModal) return;
    setProcessing(true);
    try {
      if (confirmModal.type === 'user') {
        await api.delete(`/admin/users/${confirmModal.item._id}`);
        toast.success('User account deleted.');
      } else {
        await api.delete(`/projects/${confirmModal.item._id}`);
        toast.success('Project removed.');
      }
      setConfirmModal(null);
      loadAll();
    } catch (err) {
      toast.error(getApiError(err, 'Operation failed.'));
    } finally {
      setProcessing(false);
    }
  };

  const stats = statsData?.stats || {};

  return (
    <DashboardLayout title="Admin Console">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Console</h1>
          <p className="page-subtitle">
            Monitor platform health, manage user accounts, and moderate marketplace projects.
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          Users ({users.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setTab('projects')}
        >
          Projects ({projects.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading platform analytics..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <>
              <div className="stats-grid">
                <StatCard label="Total Users" value={stats.totalUsers ?? 0} hint={`${stats.suspendedUsers ?? 0} suspended`} icon={Users} tone="teal" />
                <StatCard label="Total Freelancers" value={stats.totalFreelancers ?? 0} icon={UserCheck} tone="blue" />
                <StatCard label="Total Clients" value={stats.totalClients ?? 0} icon={Briefcase} tone="purple" />
                <StatCard label="Total Projects" value={stats.totalProjects ?? 0} hint={`${stats.openProjects ?? 0} open · ${stats.completedProjects ?? 0} completed`} icon={FolderKanban} tone="amber" />
                <StatCard label="Total Proposals" value={stats.totalProposals ?? 0} hint={`${stats.acceptedProposals ?? 0} accepted`} icon={Send} tone="green" />
              </div>

              <div className="projects-grid-2">
                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Recent Registrations</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('users')}>
                      Manage all →
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Role</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(statsData?.recentUsers || []).map((u) => (
                          <tr key={u._id}>
                            <td>
                              <div className="fw-600 text-sm">{u.name}</div>
                              <div className="text-xs text-muted">{u.email}</div>
                            </td>
                            <td style={{ textTransform: 'capitalize' }} className="text-sm">{u.role}</td>
                            <td><StatusBadge status={u.isActive ? 'Active' : 'Suspended'} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">Recent Projects</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('projects')}>
                      Moderate all →
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Budget</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(statsData?.recentProjects || []).map((p) => (
                          <tr key={p._id}>
                            <td>
                              <Link to={`/projects/${p._id}`} className="fw-600 text-sm">
                                {p.title}
                              </Link>
                              <div className="text-xs text-muted">{p.clientId?.name}</div>
                            </td>
                            <td className="tabular fw-600 text-sm">{formatCurrency(p.budget)}</td>
                            <td><StatusBadge status={p.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'users' && (
            <div className="card">
              <div className="row mb-3" style={{ gap: 12 }}>
                <div className="input-with-icon" style={{ flex: 1, minWidth: 220 }}>
                  <Search size={15} className="input-icon" />
                  <input
                    className="input"
                    placeholder="Search users by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 170 }}
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="All">All Roles</option>
                  <option value="client">Clients</option>
                  <option value="freelancer">Freelancers</option>
                  <option value="admin">Admins</option>
                </select>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div className="fw-700 text-sm">{u.name}</div>
                          <div className="text-xs text-muted">{u.email}</div>
                        </td>
                        <td style={{ textTransform: 'capitalize' }} className="text-sm fw-600">{u.role}</td>
                        <td className="text-sm text-secondary">{formatDate(u.createdAt)}</td>
                        <td><StatusBadge status={u.isActive ? 'Active' : 'Suspended'} /></td>
                        <td>
                          {u.role === 'admin' ? (
                            <span className="text-xs text-muted">Protected</span>
                          ) : (
                            <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                              <button
                                type="button"
                                className={`btn btn-sm ${u.isActive ? 'btn-secondary' : 'btn-success-outline'}`}
                                onClick={() => handleToggleUser(u)}
                              >
                                {u.isActive ? (
                                  <>
                                    <ShieldBan size={14} /> Suspend
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 size={14} /> Activate
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                title="Delete user"
                                onClick={() => setConfirmModal({ type: 'user', item: u })}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="card">
              <div className="row mb-3" style={{ gap: 12 }}>
                <div className="input-with-icon" style={{ flex: 1, minWidth: 220 }}>
                  <Search size={15} className="input-icon" />
                  <input
                    className="input"
                    placeholder="Search projects by title..."
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ width: 170 }}
                  value={projectStatusFilter}
                  onChange={(e) => setProjectStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Client</th>
                      <th>Budget</th>
                      <th>Proposals</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link to={`/projects/${p._id}`} className="fw-700 text-sm">
                            {p.title}
                          </Link>
                          <div className="text-xs text-muted">{p.category}</div>
                        </td>
                        <td className="text-sm">
                          <div>{p.clientId?.name}</div>
                          <div className="text-xs text-muted">{p.clientId?.email}</div>
                        </td>
                        <td className="tabular fw-600 text-sm">{formatCurrency(p.budget)}</td>
                        <td className="tabular text-sm">{p.proposalCount ?? 0}</td>
                        <td>
                          <select
                            className="select"
                            style={{ width: 'auto', padding: '5px 8px', fontSize: '0.82rem' }}
                            value={p.status}
                            onChange={(e) => handleModerateProjectStatus(p._id, e.target.value)}
                          >
                            <option value="Open">Open</option>
                            <option value="Assigned">Assigned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setConfirmModal({ type: 'project', item: p })}
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmModal)}
        title={confirmModal?.type === 'user' ? 'Delete user account?' : 'Remove this project?'}
        message={
          confirmModal?.type === 'user'
            ? `Permanently delete ${confirmModal?.item?.name}'s account and associated data?`
            : `Remove "${confirmModal?.item?.title}" and all its proposals from the platform?`
        }
        confirmLabel={confirmModal?.type === 'user' ? 'Delete User' : 'Remove Project'}
        loading={processing}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmModal(null)}
      />
    </DashboardLayout>
  );
}
