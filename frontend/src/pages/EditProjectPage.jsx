import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import SkillTagInput from '../components/SkillTagInput';
import LoadingSpinner from '../components/LoadingSpinner';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../utils/constants';
import { toDateInputValue, getApiError } from '../utils/formatters';

export default function EditProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/projects/${id}`)
      .then((res) => {
        const p = res.data.data.project;
        if (p.clientId?._id !== user._id) {
          setError('You are not authorized to edit this project.');
          return;
        }
        setForm({
          title: p.title,
          description: p.description,
          category: p.category,
          requiredSkills: p.requiredSkills || [],
          budget: String(p.budget),
          deadline: toDateInputValue(p.deadline),
          status: p.status,
        });
      })
      .catch((err) => setError(getApiError(err, 'Project not found.')))
      .finally(() => setLoading(false));
  }, [id, user._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.requiredSkills.length === 0) {
      setError('Please include at least one required skill.');
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/projects/${id}`, {
        ...form,
        budget: Number(form.budget),
      });
      toast.success('Project updated successfully.');
      navigate(`/projects/${id}`);
    } catch (err) {
      setError(getApiError(err, 'Failed to update project.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Edit Project">
      <div style={{ maxWidth: 780 }}>
        <Link to="/client/dashboard" className="btn btn-ghost btn-sm mb-3" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <h1 className="page-title mb-3">Edit Project</h1>

        {loading ? (
          <LoadingSpinner label="Loading project..." />
        ) : !form ? (
          <div className="alert alert-error">{error || 'Project unavailable.'}</div>
        ) : (
          <div className="card">
            {error && (
              <div className="alert alert-error mb-3">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="edit-title">Project Title</label>
                <input
                  id="edit-title"
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-category">Category</label>
                  <select
                    id="edit-category"
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-status">Status</label>
                  <select
                    id="edit-status"
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-budget">Budget ($ USD)</label>
                  <input
                    id="edit-budget"
                    type="number"
                    min="1"
                    className="input"
                    value={form.budget}
                    onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-deadline">Deadline</label>
                  <input
                    id="edit-deadline"
                    type="date"
                    className="input"
                    value={form.deadline}
                    onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Required Skills</label>
                <SkillTagInput
                  value={form.requiredSkills}
                  onChange={(requiredSkills) => setForm((p) => ({ ...p, requiredSkills }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-desc">Description</label>
                <textarea
                  id="edit-desc"
                  className="textarea"
                  rows={7}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  required
                />
              </div>

              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Link to={`/projects/${id}`} className="btn btn-secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
