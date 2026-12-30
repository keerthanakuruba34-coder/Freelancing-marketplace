import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SkillTagInput from '../components/SkillTagInput';
import { getDashboardPath } from '../utils/constants';
import { getApiError } from '../utils/formatters';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'client' ? 'client' : 'freelancer';

  const navigate = useNavigate();
  const { register } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    role: initialRole,
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    title: '',
    company: '',
    location: '',
    experience: '',
    portfolio: '',
    hourlyRate: '',
    skills: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        title: form.title.trim(),
        company: form.company.trim(),
        location: form.location.trim(),
        experience: form.experience.trim(),
        portfolio: form.portfolio.trim(),
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : 0,
        skills: form.skills,
      });
      toast.success(`Welcome to SkillConnect, ${user.name}!`);
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 className="page-title" style={{ fontSize: '1.55rem' }}>Create your SkillConnect account</h1>
          <p className="page-subtitle">Join as a client to hire talent or as a freelancer to win projects.</p>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">I want to join as</label>
            <div className="role-toggle">
              <button
                type="button"
                className={`role-option ${form.role === 'freelancer' ? 'selected' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, role: 'freelancer' }))}
              >
                <div className="row" style={{ gap: 8 }}>
                  <UserCheck size={18} color="#0f766e" />
                  <span className="fw-700 text-sm">Freelancer</span>
                </div>
                <div className="text-xs text-muted mt-1">Browse &amp; pitch projects</div>
              </button>

              <button
                type="button"
                className={`role-option ${form.role === 'client' ? 'selected' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, role: 'client' }))}
              >
                <div className="row" style={{ gap: 8 }}>
                  <Briefcase size={18} color="#0f766e" />
                  <span className="fw-700 text-sm">Client</span>
                </div>
                <div className="text-xs text-muted mt-1">Post projects &amp; hire</div>
              </button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="name">Full Name</label>
              <input
                id="name"
                name="name"
                className="input"
                placeholder="Jane Doe"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                placeholder="jane@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                className="input"
                placeholder="At least 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                className="input"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="title">
                {form.role === 'client' ? 'Your Role / Title' : 'Professional Headline'}
              </label>
              <input
                id="title"
                name="title"
                className="input"
                placeholder={form.role === 'client' ? 'Product Manager' : 'Full-Stack MERN Developer'}
                value={form.title}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                className="input"
                placeholder="Bengaluru, India"
                value={form.location}
                onChange={handleChange}
              />
            </div>
          </div>

          {form.role === 'client' ? (
            <div className="form-group">
              <label className="form-label" htmlFor="company">Company / Organization (optional)</label>
              <input
                id="company"
                name="company"
                className="input"
                placeholder="Northstar Labs"
                value={form.company}
                onChange={handleChange}
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">Key Skills</label>
                <SkillTagInput
                  value={form.skills}
                  onChange={(skills) => setForm((prev) => ({ ...prev, skills }))}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="hourlyRate">Hourly Rate ($ USD)</label>
                  <input
                    id="hourlyRate"
                    name="hourlyRate"
                    type="number"
                    min="0"
                    className="input"
                    placeholder="45"
                    value={form.hourlyRate}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="portfolio">Portfolio URL (optional)</label>
                  <input
                    id="portfolio"
                    name="portfolio"
                    type="url"
                    className="input"
                    placeholder="https://github.com/yourhandle"
                    value={form.portfolio}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="experience">Experience Summary</label>
                <textarea
                  id="experience"
                  name="experience"
                  className="textarea"
                  rows={2}
                  placeholder="Briefly summarize your experience and notable projects..."
                  value={form.experience}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Creating account...' : `Create ${form.role === 'client' ? 'Client' : 'Freelancer'} Account`}
          </button>
        </form>

        <p className="text-sm text-secondary mt-3" style={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" className="fw-700" style={{ color: 'var(--color-primary)' }}>
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
