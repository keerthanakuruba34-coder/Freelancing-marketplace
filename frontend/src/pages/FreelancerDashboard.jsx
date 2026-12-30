import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Send,
  CheckCircle2,
  XCircle,
  Briefcase,
  ArrowRight,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ProjectCard from '../components/ProjectCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency, formatDate, getApiError } from '../utils/formatters';

export default function FreelancerDashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/users/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getApiError(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, [toast]);

  const stats = data?.stats || {};

  return (
    <DashboardLayout title="Freelancer Dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="page-subtitle">
            Track your active proposals, hired engagements, and fresh project opportunities.
          </p>
        </div>
        <Link to="/projects" className="btn btn-primary">
          <Search size={16} /> Browse Open Projects
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Available Projects"
              value={stats.availableProjects ?? 0}
              icon={Search}
              tone="teal"
            />
            <StatCard
              label="Submitted Proposals"
              value={stats.submittedProposals ?? 0}
              hint={`${stats.pendingProposals ?? 0} pending review`}
              icon={Send}
              tone="blue"
            />
            <StatCard
              label="Accepted Proposals"
              value={stats.acceptedProposals ?? 0}
              icon={CheckCircle2}
              tone="green"
            />
            <StatCard
              label="Rejected Proposals"
              value={stats.rejectedProposals ?? 0}
              icon={XCircle}
              tone="rose"
            />
            <StatCard
              label="Hired Projects"
              value={stats.hiredProjects ?? 0}
              icon={Briefcase}
              tone="purple"
            />
          </div>

          {/* Recent Proposals Table */}
          <div className="card mb-4">
            <div className="card-header">
              <h2 className="card-title">Recent Proposals</h2>
              <Link to="/freelancer/proposals" className="text-sm fw-600" style={{ color: 'var(--color-primary)' }}>
                View all proposals →
              </Link>
            </div>

            {(data?.recentProposals || []).length === 0 ? (
              <p className="text-sm text-muted">
                You haven&apos;t submitted any proposals yet. Browse open projects to pitch your first one!
              </p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Client</th>
                      <th>Your Bid</th>
                      <th>Status</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentProposals.map((prop) => (
                      <tr key={prop._id}>
                        <td>
                          <Link
                            to={`/projects/${prop.projectId?._id}`}
                            className="fw-600"
                            style={{ color: 'var(--color-text)' }}
                          >
                            {prop.projectId?.title || 'Project'}
                          </Link>
                          <div className="text-xs text-muted">{prop.projectId?.category}</div>
                        </td>
                        <td className="text-sm text-secondary">
                          {prop.projectId?.clientId?.company || prop.projectId?.clientId?.name || '—'}
                        </td>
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

          {/* Recommended Open Projects */}
          <div className="row-between mb-3">
            <h2 className="card-title" style={{ fontSize: '1.15rem' }}>Latest Open Projects</h2>
            <Link to="/projects" className="btn btn-secondary btn-sm">
              See all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="projects-grid-2">
            {(data?.recommendedProjects || []).map((proj) => (
              <ProjectCard key={proj._id} project={proj} />
            ))}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
