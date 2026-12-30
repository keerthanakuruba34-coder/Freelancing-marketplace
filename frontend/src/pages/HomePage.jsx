import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Code2,
  Palette,
  Smartphone,
  BarChart3,
  PenTool,
  Cloud,
  Megaphone,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import ProjectCard from '../components/ProjectCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/constants';

const FEATURED_CATEGORIES = [
  { name: 'Web Development', icon: Code2, desc: 'MERN, APIs & SaaS apps' },
  { name: 'UI/UX Design', icon: Palette, desc: 'Figma, systems & prototypes' },
  { name: 'Mobile App Development', icon: Smartphone, desc: 'iOS, Android & cross-platform' },
  { name: 'Data Science & AI', icon: BarChart3, desc: 'Analytics, ML & pipelines' },
  { name: 'Content Writing', icon: PenTool, desc: 'SEO, docs & copywriting' },
  { name: 'DevOps & Cloud', icon: Cloud, desc: 'AWS, Docker & CI/CD' },
  { name: 'Digital Marketing', icon: Megaphone, desc: 'Growth, ads & strategy' },
  { name: 'Cybersecurity', icon: ShieldCheck, desc: 'Audits & hardening' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [featuredProjects, setFeaturedProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/projects', { params: { status: 'Open', limit: 6, sort: 'newest' } })
      .then((res) => {
        if (active) setFeaturedProjects(res.data.data.projects || []);
      })
      .catch(() => {
        if (active) setFeaturedProjects([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/projects?search=${encodeURIComponent(q)}` : '/projects');
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <Sparkles size={14} /> Verified Freelance Talent Marketplace
            </span>
            <h1 className="hero-title">
              Where skilled freelancers meet{' '}
              <span className="hero-title-accent">meaningful projects.</span>
            </h1>
            <p className="hero-subtitle">
              Post a project in minutes, review tailored proposals from independent specialists,
              and manage hiring from first pitch to final review — all in one clean workspace.
            </p>

            <form className="hero-search" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="Search projects by title or skill (e.g. React, Figma, Node.js)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search projects"
              />
              <button type="submit" className="btn btn-primary">
                <Search size={16} /> Search
              </button>
            </form>

            <div className="hero-cta-row">
              {!isAuthenticated ? (
                <>
                  <Link to="/register?role=client" className="btn btn-primary btn-lg">
                    Hire Talent <ArrowRight size={17} />
                  </Link>
                  <Link to="/register?role=freelancer" className="btn btn-secondary btn-lg">
                    Find Freelance Work
                  </Link>
                </>
              ) : (
                <>
                  <Link to={getDashboardPath(user.role)} className="btn btn-primary btn-lg">
                    Go to Dashboard <ArrowRight size={17} />
                  </Link>
                  <Link to="/projects" className="btn btn-secondary btn-lg">
                    Explore Open Projects
                  </Link>
                </>
              )}
            </div>

            <div className="row mt-3 text-sm text-secondary" style={{ gap: 18 }}>
              <span className="row" style={{ gap: 6 }}>
                <CheckCircle2 size={16} color="#0f766e" /> Role-based dashboards
              </span>
              <span className="row" style={{ gap: 6 }}>
                <CheckCircle2 size={16} color="#0f766e" /> Transparent proposals
              </span>
              <span className="row" style={{ gap: 6 }}>
                <CheckCircle2 size={16} color="#0f766e" /> Verified reviews
              </span>
            </div>
          </div>

          {/* Right preview panel backed by live MongoDB projects */}
          <aside className="hero-panel" aria-label="Live open projects preview">
            <div className="row-between">
              <div>
                <div className="text-xs fw-700" style={{ color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Live on SkillConnect
                </div>
                <div className="card-title mt-1">Latest Open Projects</div>
              </div>
              <Link to="/projects" className="text-sm fw-600" style={{ color: 'var(--color-primary)' }}>
                View all
              </Link>
            </div>

            <div className="hero-panel-list">
              {loading ? (
                <LoadingSpinner label="Loading live projects..." />
              ) : featuredProjects.length === 0 ? (
                <p className="text-sm text-muted">
                  No open projects yet. Be the first client to post a project!
                </p>
              ) : (
                featuredProjects.slice(0, 3).map((proj) => (
                  <Link key={proj._id} to={`/projects/${proj._id}`} className="hero-mini-card">
                    <div className="row-between" style={{ alignItems: 'flex-start', gap: 10, flexWrap: 'nowrap' }}>
                      <span className="fw-700 text-sm" style={{ color: 'var(--color-text)' }}>
                        {proj.title}
                      </span>
                      <span className="fw-700 text-sm tabular" style={{ color: 'var(--color-primary)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {formatCurrency(proj.budget)}
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {proj.category} · {(proj.requiredSkills || []).slice(0, 3).join(', ')}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="home-section">
        <div className="container">
          <div className="row-between" style={{ alignItems: 'flex-end' }}>
            <div>
              <h2 className="section-heading">Explore by category</h2>
              <p className="section-lead">Browse specialized work across the skills teams hire most.</p>
            </div>
            <Link to="/projects" className="btn btn-secondary btn-sm">
              All Categories <ArrowRight size={15} />
            </Link>
          </div>

          <div className="categories-grid">
            {FEATURED_CATEGORIES.map(({ name, icon: Icon, desc }) => (
              <Link
                key={name}
                to={`/projects?category=${encodeURIComponent(name)}`}
                className="category-card"
              >
                <span className="stat-icon stat-icon-teal">
                  <Icon size={20} />
                </span>
                <div>
                  <div className="fw-700 text-sm">{name}</div>
                  <div className="text-xs text-muted mt-1">{desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="home-section home-section-alt">
        <div className="container">
          <div className="row-between mb-4" style={{ alignItems: 'flex-end' }}>
            <div>
              <h2 className="section-heading">Featured open projects</h2>
              <p className="section-lead">Fresh briefs posted directly by hiring clients.</p>
            </div>
            <Link to="/projects" className="btn btn-primary btn-sm">
              Browse All Projects <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Fetching featured projects..." />
          ) : featuredProjects.length === 0 ? (
            <div className="card text-secondary">
              No open projects available right now. Check back soon or post a project as a client.
            </div>
          ) : (
            <div className="projects-grid">
              {featuredProjects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="home-section">
        <div className="container">
          <h2 className="section-heading">How SkillConnect works</h2>
          <p className="section-lead">A straightforward workflow for both clients and freelancers.</p>

          <div className="steps-grid">
            <div className="card">
              <div className="step-number">1</div>
              <h3 className="card-title">Post or Discover Projects</h3>
              <p className="text-secondary text-sm mt-2">
                Clients publish clear project scopes with required skills, budgets, and deadlines.
                Freelancers search and filter briefs matching their expertise.
              </p>
            </div>
            <div className="card">
              <div className="step-number">2</div>
              <h3 className="card-title">Submit &amp; Review Proposals</h3>
              <p className="text-secondary text-sm mt-2">
                Freelancers pitch with tailored cover letters and budgets. Clients compare proposals
                side by side and accept the best fit with one click.
              </p>
            </div>
            <div className="card">
              <div className="step-number">3</div>
              <h3 className="card-title">Track Delivery &amp; Review</h3>
              <p className="text-secondary text-sm mt-2">
                Once accepted, projects automatically transition to Assigned. Track status through
                completion and leave verified ratings on freelancer profiles.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="home-section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2 style={{ fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
                Ready to start your next project?
              </h2>
              <p style={{ marginTop: 8, color: 'rgba(255,255,255,0.82)', maxWidth: 520 }}>
                Join clients and independent professionals already collaborating on SkillConnect.
              </p>
            </div>
            <div className="row">
              <Link to="/register?role=client" className="btn btn-primary btn-lg" style={{ background: '#14b8a6', color: '#0f172a' }}>
                Post a Project
              </Link>
              <Link
                to="/register?role=freelancer"
                className="btn btn-secondary btn-lg"
                style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}
              >
                Join as Freelancer
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
