import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import SkillTagInput from '../components/SkillTagInput';
import { PROJECT_CATEGORIES } from '../utils/constants';
import { getApiError } from '../utils/formatters';

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: PROJECT_CATEGORIES[0],
    requiredSkills: [],
    budget: '',
    deadline: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 5) {
      setError('Project title must be at least 5 characters.');
      return;
    }
    if (form.description.trim().length < 20) {
      setError('Please write a detailed description (at least 20 characters).');
      return;
    }
    if (form.requiredSkills.length === 0) {
      setError('Please add at least one required skill.');
      return;
    }
    if (!form.budget || Number(form.budget) < 1) {
      setError('Please enter a valid positive budget.');
      return;
    }
    if (!form.deadline) {
      setError('Please select a deadline.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/projects', {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        budget: Number(form.budget),
      });
      toast.success('Project posted successfully!');
      navigate(`/projects/${res.data.data.project._id}`);
    } catch (err) {
      setError(getApiError(err, 'Failed to post project.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Post New Project">
      <div style={{ maxWidth: 780 }}>
        <Link to="/client/dashboard" className="btn btn-ghost btn-sm mb-3" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div className="page-header">
          <div>
            <h1 className="page-title">Post a New Project</h1>
            <p className="page-subtitle">
              Provide a clear scope, budget, and deadline to attract qualified proposals.
            </p>
          </div>
        </div>

        <div className="card">
          {error && (
            <div className="alert alert-error mb-3">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="proj-title">Project Title</label>
              <input
                id="proj-title"
                className="input"
                placeholder="e.g. Build a Responsive E-Commerce Web App using MERN"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="proj-category">Category</label>
                <select
                  id="proj-category"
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
                <label className="form-label" htmlFor="proj-budget">Budget ($ USD)</label>
                <input
                  id="proj-budget"
                  type="number"
                  min="1"
                  className="input"
                  placeholder="2000"
                  value={form.budget}
                  onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="proj-deadline">Deadline</label>
              <input
                id="proj-deadline"
                type="date"
                className="input"
                style={{ maxWidth: 260 }}
                value={form.deadline}
                onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Required Skills</label>
              <SkillTagInput
                value={form.requiredSkills}
                onChange={(requiredSkills) => setForm((p) => ({ ...p, requiredSkills }))}
                placeholder="Add skill (e.g. React, MongoDB) and press Enter"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="proj-desc">Project Description</label>
              <textarea
                id="proj-desc"
                className="textarea"
                rows={7}
                placeholder="Outline the goals, key deliverables, technical requirements, and timeline expectations..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                required
              />
            </div>

            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
              <Link to="/client/dashboard" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
