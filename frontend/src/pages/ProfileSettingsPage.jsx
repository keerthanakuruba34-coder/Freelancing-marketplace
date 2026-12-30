import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Save, KeyRound, ExternalLink, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DashboardLayout from '../components/DashboardLayout';
import SkillTagInput from '../components/SkillTagInput';
import { getApiError } from '../utils/formatters';

export default function ProfileSettingsPage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: '',
    title: '',
    company: '',
    location: '',
    bio: '',
    experience: '',
    portfolio: '',
    hourlyRate: '',
    skills: [],
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      title: user.title || '',
      company: user.company || '',
      location: user.location || '',
      bio: user.bio || '',
      experience: user.experience || '',
      portfolio: user.portfolio || '',
      hourlyRate: user.hourlyRate ? String(user.hourlyRate) : '',
      skills: user.skills || [],
    });
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      const res = await api.put('/users/profile', {
        ...profile,
        hourlyRate: profile.hourlyRate ? Number(profile.hourlyRate) : 0,
      });
      updateUserState(res.data.data.user);
      toast.success('Profile settings saved.');
    } catch (err) {
      setProfileError(getApiError(err, 'Failed to save profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (passwords.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/users/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      setPasswordError(getApiError(err, 'Failed to update password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout title="Profile Settings">
      <div style={{ maxWidth: 820 }}>
        <div className="page-header">
          <div>
            <h1 className="page-title">Profile Settings</h1>
            <p className="page-subtitle">
              Keep your profile details, skills, and account security up to date.
            </p>
          </div>
          {user?.role === 'freelancer' && (
            <Link to={`/freelancers/${user._id}`} className="btn btn-secondary btn-sm">
              View Public Profile <ExternalLink size={14} />
            </Link>
          )}
        </div>

        {/* Profile Form */}
        <div className="card mb-4">
          <h2 className="card-title mb-3">General Information</h2>

          {profileError && (
            <div className="alert alert-error mb-3">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleProfileSave} className="form-grid">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="set-name">Full Name</label>
                <input
                  id="set-name"
                  className="input"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-email">Email (read-only)</label>
                <input
                  id="set-email"
                  className="input"
                  value={user?.email || ''}
                  disabled
                  style={{ background: 'var(--color-surface-muted)' }}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="set-title">Headline / Role</label>
                <input
                  id="set-title"
                  className="input"
                  placeholder="e.g. Full-Stack MERN Engineer"
                  value={profile.title}
                  onChange={(e) => setProfile((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="set-location">Location</label>
                <input
                  id="set-location"
                  className="input"
                  placeholder="City, Country"
                  value={profile.location}
                  onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))}
                />
              </div>
            </div>

            {user?.role === 'client' && (
              <div className="form-group">
                <label className="form-label" htmlFor="set-company">Company / Organization</label>
                <input
                  id="set-company"
                  className="input"
                  value={profile.company}
                  onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
                />
              </div>
            )}

            {user?.role === 'freelancer' && (
              <>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  <SkillTagInput
                    value={profile.skills}
                    onChange={(skills) => setProfile((p) => ({ ...p, skills }))}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="set-rate">Hourly Rate ($ USD)</label>
                    <input
                      id="set-rate"
                      type="number"
                      min="0"
                      className="input"
                      value={profile.hourlyRate}
                      onChange={(e) => setProfile((p) => ({ ...p, hourlyRate: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="set-portfolio">Portfolio URL</label>
                    <input
                      id="set-portfolio"
                      type="url"
                      className="input"
                      placeholder="https://yourportfolio.com"
                      value={profile.portfolio}
                      onChange={(e) => setProfile((p) => ({ ...p, portfolio: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="set-exp">Experience Summary</label>
                  <textarea
                    id="set-exp"
                    className="textarea"
                    rows={3}
                    value={profile.experience}
                    onChange={(e) => setProfile((p) => ({ ...p, experience: e.target.value }))}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="set-bio">Bio</label>
              <textarea
                id="set-bio"
                className="textarea"
                rows={4}
                placeholder="Tell clients or freelancers a bit about yourself..."
                value={profile.bio}
                onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* Password Change */}
        <div className="card">
          <div className="row mb-3" style={{ gap: 8 }}>
            <KeyRound size={18} color="#0f766e" />
            <h2 className="card-title">Change Password</h2>
          </div>

          {passwordError && (
            <div className="alert alert-error mb-3">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSave} className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="pw-current">Current Password</label>
              <input
                id="pw-current"
                type="password"
                className="input"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="pw-new">New Password</label>
                <input
                  id="pw-new"
                  type="password"
                  className="input"
                  placeholder="Minimum 6 characters"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="pw-confirm">Confirm New Password</label>
                <input
                  id="pw-confirm"
                  type="password"
                  className="input"
                  value={passwords.confirmNewPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmNewPassword: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
