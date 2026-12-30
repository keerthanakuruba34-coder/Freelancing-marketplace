import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  MessageSquare,
  MapPin,
  Building2,
  Edit3,
  Trash2,
  Send,
  CheckCircle2,
  Inbox,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import RatingStars from '../components/RatingStars';
import { formatCurrency, formatDate, getInitials, getApiError } from '../utils/formatters';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [myProposal, setMyProposal] = useState(null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/projects/${id}`)
      .then((res) => {
        if (!active) return;
        setProject(res.data.data.project);
        setMyProposal(res.data.data.myProposal);
        setReview(res.data.data.review);
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Project not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/projects/${project._id}`);
      toast.success('Project deleted successfully.');
      navigate(user?.role === 'admin' ? '/admin/dashboard?tab=projects' : '/client/dashboard');
    } catch (err) {
      toast.error(getApiError(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <LoadingSpinner label="Loading project details..." />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container page-section">
        <div className="alert alert-error mb-3">{error || 'Project could not be loaded.'}</div>
        <Link to="/projects" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Projects
        </Link>
      </div>
    );
  }

  const isOwner = user && project.clientId?._id === user._id;
  const isAdmin = user?.role === 'admin';
  const isFreelancer = user?.role === 'freelancer';

  return (
    <div className="container page-section">
      <Link to="/projects" className="btn btn-ghost btn-sm mb-3" style={{ paddingLeft: 0 }}>
        <ArrowLeft size={16} /> Back to Browse Projects
      </Link>

      <div className="detail-grid">
        {/* Left main description */}
        <div className="stack">
          <div className="card">
            <div className="row-between mb-2">
              <span className="project-card-category">{project.category}</span>
              <StatusBadge status={project.status} />
            </div>

            <h1 className="page-title" style={{ marginTop: 8 }}>{project.title}</h1>
            <p className="text-sm text-muted mt-1">
              Posted on {formatDate(project.createdAt)} · {project.proposalCount} proposal
              {project.proposalCount === 1 ? '' : 's'} received
            </p>

            <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1px solid var(--color-border)' }}>
              <h2 className="card-title mb-2">Project Description</h2>
              <div className="prose-block">{project.description}</div>
            </div>

            <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1px solid var(--color-border)' }}>
              <h2 className="card-title mb-2">Required Skills</h2>
              <div className="tag-list">
                {(project.requiredSkills || []).map((skill) => (
                  <span key={skill} className="tag tag-accent">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {project.assignedFreelancerId && (
            <div className="card">
              <div className="row-between">
                <div>
                  <div className="text-xs fw-700" style={{ color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                    Assigned Freelancer
                  </div>
                  <div className="row mt-2">
                    <span className="avatar avatar-md">{getInitials(project.assignedFreelancerId.name)}</span>
                    <div>
                      <div className="fw-700">{project.assignedFreelancerId.name}</div>
                      <div className="text-sm text-secondary">
                        {project.assignedFreelancerId.title || 'Independent Specialist'}
                      </div>
                    </div>
                  </div>
                </div>
                <Link to={`/freelancers/${project.assignedFreelancerId._id}`} className="btn btn-secondary btn-sm">
                  View Profile
                </Link>
              </div>
            </div>
          )}

          {review && (
            <div className="card">
              <div className="row-between mb-2">
                <h2 className="card-title">Client Review</h2>
                <RatingStars rating={review.rating} size={17} />
              </div>
              <p className="text-secondary text-sm" style={{ lineHeight: 1.6 }}>
                “{review.feedback}”
              </p>
              <div className="text-xs text-muted mt-2">
                — {review.clientId?.name}
                {review.clientId?.company ? `, ${review.clientId.company}` : ''} ·{' '}
                {formatDate(review.createdAt)}
              </div>
            </div>
          )}
        </div>

        {/* Right sticky action sidebar */}
        <aside className="stack">
          <div className="card">
            <h2 className="card-title mb-3">Project Overview</h2>
            <div className="stack-sm">
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <DollarSign size={16} /> Budget
                </span>
                <span className="fw-700 tabular" style={{ fontSize: '1.15rem' }}>
                  {formatCurrency(project.budget)}
                </span>
              </div>
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <Calendar size={16} /> Deadline
                </span>
                <span className="fw-600 text-sm">{formatDate(project.deadline)}</span>
              </div>
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <MessageSquare size={16} /> Proposals
                </span>
                <span className="fw-600 text-sm tabular">{project.proposalCount}</span>
              </div>
            </div>

            <div className="stack-sm mt-3" style={{ paddingTop: 18, borderTop: '1px solid var(--color-border)' }}>
              {isOwner && (
                <>
                  <Link to={`/client/proposals?projectId=${project._id}`} className="btn btn-primary btn-block">
                    <Inbox size={16} /> View Proposals ({project.proposalCount})
                  </Link>
                  <Link to={`/projects/${project._id}/edit`} className="btn btn-secondary btn-block">
                    <Edit3 size={16} /> Edit Project
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-block"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={16} /> Delete Project
                  </button>
                </>
              )}

              {!isOwner && isAdmin && (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-block"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={16} /> Remove Project (Admin)
                </button>
              )}

              {isFreelancer && myProposal && (
                <div className="alert alert-info" style={{ flexDirection: 'column', gap: 6 }}>
                  <div className="row" style={{ gap: 7 }}>
                    <CheckCircle2 size={17} />
                    <strong>Proposal Submitted</strong>
                  </div>
                  <div className="text-sm">
                    Bid: <strong>{formatCurrency(myProposal.proposedBudget)}</strong> · Status:{' '}
                    <StatusBadge status={myProposal.status} />
                  </div>
                  <Link to="/freelancer/proposals" className="text-sm fw-700" style={{ color: 'var(--color-info)' }}>
                    Track in My Proposals →
                  </Link>
                </div>
              )}

              {isFreelancer && !myProposal && project.status === 'Open' && (
                <Link to={`/projects/${project._id}/propose`} className="btn btn-primary btn-lg btn-block">
                  <Send size={16} /> Submit Proposal
                </Link>
              )}

              {isFreelancer && !myProposal && project.status !== 'Open' && (
                <div className="alert alert-info text-sm">
                  This project is currently <strong>{project.status}</strong> and is not accepting new proposals.
                </div>
              )}

              {!isAuthenticated && project.status === 'Open' && (
                <Link to="/login" className="btn btn-primary btn-block">
                  Log in to Submit Proposal
                </Link>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title mb-3">About the Client</h2>
            <div className="row" style={{ gap: 12 }}>
              <span className="avatar avatar-md">{getInitials(project.clientId?.name)}</span>
              <div>
                <div className="fw-700">{project.clientId?.name}</div>
                {project.clientId?.company && (
                  <div className="row text-sm text-secondary" style={{ gap: 5 }}>
                    <Building2 size={13} /> {project.clientId.company}
                  </div>
                )}
              </div>
            </div>
            {project.clientId?.location && (
              <div className="row text-sm text-muted mt-2" style={{ gap: 6 }}>
                <MapPin size={14} /> {project.clientId.location}
              </div>
            )}
            {project.clientId?.bio && (
              <p className="text-sm text-secondary mt-2" style={{ lineHeight: 1.55 }}>
                {project.clientId.bio}
              </p>
            )}
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Delete this project?"
        message="This will permanently remove the project along with all associated proposals and reviews."
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
