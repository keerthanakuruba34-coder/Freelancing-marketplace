import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  ExternalLink,
  DollarSign,
  CheckCircle2,
  Briefcase,
  ArrowLeft,
  Edit3,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import RatingStars from '../components/RatingStars';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate, getInitials, getApiError } from '../utils/formatters';

export default function FreelancerProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/users/freelancers/${id}`)
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Freelancer profile not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container page-section">
        <LoadingSpinner label="Loading freelancer profile..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container page-section">
        <div className="alert alert-error mb-3">{error || 'Profile not found.'}</div>
        <Link to="/projects" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const { freelancer, stats, reviews } = data;
  const isSelf = user?._id === freelancer._id;

  return (
    <div className="container page-section">
      <div className="detail-grid">
        <div className="stack">
          {/* Header card */}
          <div className="card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="row" style={{ gap: 18, alignItems: 'center' }}>
                <span className="avatar avatar-lg">{getInitials(freelancer.name)}</span>
                <div>
                  <h1 className="page-title" style={{ fontSize: '1.6rem' }}>{freelancer.name}</h1>
                  <p className="text-secondary fw-600 mt-1">
                    {freelancer.title || 'Independent Freelancer'}
                  </p>
                  <div className="row text-sm text-muted mt-1" style={{ gap: 14 }}>
                    {freelancer.location && (
                      <span className="row" style={{ gap: 5 }}>
                        <MapPin size={14} /> {freelancer.location}
                      </span>
                    )}
                    {stats.reviewCount > 0 && (
                      <span className="row" style={{ gap: 5 }}>
                        <RatingStars rating={stats.averageRating} size={14} />
                        <strong style={{ color: 'var(--color-text)' }}>{stats.averageRating}</strong>
                        <span>({stats.reviewCount})</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {isSelf && (
                <Link to="/settings" className="btn btn-secondary btn-sm">
                  <Edit3 size={15} /> Edit Profile
                </Link>
              )}
            </div>

            {freelancer.bio && (
              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--color-border)' }}>
                <h2 className="card-title mb-2">About</h2>
                <p className="prose-block">{freelancer.bio}</p>
              </div>
            )}

            {freelancer.experience && (
              <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--color-border)' }}>
                <h2 className="card-title mb-2">Experience</h2>
                <p className="prose-block">{freelancer.experience}</p>
              </div>
            )}

            <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--color-border)' }}>
              <h2 className="card-title mb-2">Skills</h2>
              {(freelancer.skills || []).length > 0 ? (
                <div className="tag-list">
                  {freelancer.skills.map((skill) => (
                    <span key={skill} className="tag tag-accent">
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No skills added yet.</p>
              )}
            </div>
          </div>

          {/* Client reviews */}
          <div className="card">
            <h2 className="card-title mb-3">Client Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <EmptyState
                title="No reviews yet"
                description="Reviews will appear here once clients rate completed projects."
              />
            ) : (
              <div className="stack">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    style={{ paddingBottom: 16, borderBottom: '1px solid var(--color-border)' }}
                  >
                    <div className="row-between">
                      <div>
                        <div className="fw-700 text-sm">{rev.projectId?.title || 'Completed Project'}</div>
                        <div className="text-xs text-muted">
                          {rev.clientId?.name}
                          {rev.clientId?.company ? ` · ${rev.clientId.company}` : ''} ·{' '}
                          {formatDate(rev.createdAt)}
                        </div>
                      </div>
                      <RatingStars rating={rev.rating} size={15} />
                    </div>
                    <p className="text-secondary text-sm mt-2" style={{ lineHeight: 1.55 }}>
                      “{rev.feedback}”
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right info column */}
        <aside className="stack">
          <div className="card">
            <h2 className="card-title mb-3">Snapshot</h2>
            <div className="stack-sm">
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <DollarSign size={16} /> Hourly Rate
                </span>
                <span className="fw-700 tabular">
                  {freelancer.hourlyRate > 0 ? `${formatCurrency(freelancer.hourlyRate)}/hr` : 'Flexible'}
                </span>
              </div>
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <CheckCircle2 size={16} /> Completed
                </span>
                <span className="fw-700 tabular">{stats.completedProjects}</span>
              </div>
              <div className="row-between">
                <span className="row text-secondary text-sm" style={{ gap: 7 }}>
                  <Briefcase size={16} /> Active Projects
                </span>
                <span className="fw-700 tabular">{stats.activeProjects}</span>
              </div>
              <div className="row-between">
                <span className="text-secondary text-sm">Member Since</span>
                <span className="fw-600 text-sm">{formatDate(freelancer.createdAt)}</span>
              </div>
            </div>

            {freelancer.portfolio && (
              <a
                href={freelancer.portfolio}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-block mt-3"
              >
                Visit Portfolio <ExternalLink size={15} />
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
