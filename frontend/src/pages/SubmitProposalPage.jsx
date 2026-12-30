import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Calendar, DollarSign } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, getApiError } from '../utils/formatters';

export default function SubmitProposalPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [myProposal, setMyProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    coverLetter: '',
    proposedBudget: '',
    estimatedDays: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/projects/${id}`)
      .then((res) => {
        const proj = res.data.data.project;
        setProject(proj);
        setMyProposal(res.data.data.myProposal);
        setForm((prev) => ({ ...prev, proposedBudget: String(proj.budget) }));
      })
      .catch((err) => setError(getApiError(err, 'Project not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.coverLetter.trim().length < 20) {
      setError('Cover letter must be at least 20 characters.');
      return;
    }
    if (!form.proposedBudget || Number(form.proposedBudget) < 1) {
      setError('Please enter a valid proposed budget.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/proposals', {
        projectId: id,
        coverLetter: form.coverLetter.trim(),
        proposedBudget: Number(form.proposedBudget),
        estimatedDays: form.estimatedDays ? Number(form.estimatedDays) : undefined,
      });
      toast.success('Proposal submitted successfully!');
      navigate('/freelancer/proposals');
    } catch (err) {
      setError(getApiError(err, 'Failed to submit proposal.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Submit Proposal">
      <div style={{ maxWidth: 780 }}>
        <Link to={`/projects/${id}`} className="btn btn-ghost btn-sm mb-3" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} /> Back to Project Details
        </Link>

        <h1 className="page-title mb-3">Submit Proposal</h1>

        {loading ? (
          <LoadingSpinner label="Loading project..." />
        ) : !project ? (
          <div className="alert alert-error">{error || 'Project not found.'}</div>
        ) : (
          <div className="stack">
            {/* Project summary card */}
            <div className="card">
              <div className="row-between mb-2">
                <span className="project-card-category">{project.category}</span>
                <StatusBadge status={project.status} />
              </div>
              <h2 className="card-title" style={{ fontSize: '1.2rem' }}>{project.title}</h2>
              <div className="row text-sm text-secondary mt-2" style={{ gap: 18 }}>
                <span className="row" style={{ gap: 5 }}>
                  <DollarSign size={15} /> Client Budget: <strong>{formatCurrency(project.budget)}</strong>
                </span>
                <span className="row" style={{ gap: 5 }}>
                  <Calendar size={15} /> Deadline: <strong>{formatDate(project.deadline)}</strong>
                </span>
              </div>
            </div>

            {myProposal ? (
              <div className="card">
                <div className="alert alert-info">
                  <div>
                    <strong>You have already submitted a proposal for this project.</strong>
                    <div className="text-sm mt-1">
                      Proposed budget: <strong>{formatCurrency(myProposal.proposedBudget)}</strong> · Status:{' '}
                      <StatusBadge status={myProposal.status} />
                    </div>
                  </div>
                </div>
                <Link to="/freelancer/proposals" className="btn btn-primary mt-3">
                  View My Proposals
                </Link>
              </div>
            ) : project.status !== 'Open' ? (
              <div className="alert alert-error">
                This project is currently <strong>{project.status}</strong> and no longer accepting proposals.
              </div>
            ) : (
              <div className="card">
                {error && (
                  <div className="alert alert-error mb-3">
                    <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="bid-budget">Proposed Budget ($ USD)</label>
                      <input
                        id="bid-budget"
                        type="number"
                        min="1"
                        className="input"
                        value={form.proposedBudget}
                        onChange={(e) => setForm((p) => ({ ...p, proposedBudget: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="bid-days">Estimated Delivery (Days)</label>
                      <input
                        id="bid-days"
                        type="number"
                        min="1"
                        max="365"
                        className="input"
                        placeholder="e.g. 14"
                        value={form.estimatedDays}
                        onChange={(e) => setForm((p) => ({ ...p, estimatedDays: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="bid-letter">Cover Letter</label>
                    <textarea
                      id="bid-letter"
                      className="textarea"
                      rows={8}
                      placeholder="Introduce yourself, highlight relevant past experience, and outline how you will deliver this project..."
                      value={form.coverLetter}
                      onChange={(e) => setForm((p) => ({ ...p, coverLetter: e.target.value }))}
                      required
                    />
                    <span className="form-hint">Minimum 20 characters.</span>
                  </div>

                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <Link to={`/projects/${id}`} className="btn btn-secondary">
                      Cancel
                    </Link>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit Proposal'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
