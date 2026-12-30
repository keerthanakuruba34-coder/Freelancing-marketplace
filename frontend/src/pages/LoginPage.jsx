import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPath } from '../utils/constants';
import { getApiError } from '../utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fromPath = location.state?.from?.pathname;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(fromPath || getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 className="page-title" style={{ fontSize: '1.55rem' }}>Welcome back</h1>
          <p className="page-subtitle">Log in to your SkillConnect account to continue.</p>
        </div>

        {error && (
          <div className="alert alert-error mb-3">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" />
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <div className="demo-box">
          <div className="fw-700 mb-2" style={{ color: 'var(--color-text)' }}>
            Seeded Demo Accounts (local seed script)
          </div>
          <div className="stack-sm" style={{ gap: 4 }}>
            <div><strong>Client:</strong> maya@northstarlabs.io / Password@123</div>
            <div><strong>Freelancer:</strong> arjun@devcraft.me / Password@123</div>
            <div><strong>Admin:</strong> admin@skillconnect.dev / Admin@123</div>
          </div>
        </div>

        <p className="text-sm text-secondary mt-3" style={{ textAlign: 'center' }}>
          New to SkillConnect?{' '}
          <Link to="/register" className="fw-700" style={{ color: 'var(--color-primary)' }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
