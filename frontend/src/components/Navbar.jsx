import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Briefcase, Menu, X, LogOut, LayoutDashboard, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/constants';
import { getInitials } from '../utils/formatters';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const dashboardPath = user ? getDashboardPath(user.role) : '/login';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <Briefcase size={18} strokeWidth={2.3} />
          </span>
          <span>SkillConnect</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Browse Projects
          </NavLink>
          {isAuthenticated && user.role === 'client' && (
            <NavLink to="/projects/new" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Post Project
            </NavLink>
          )}
          {isAuthenticated && (
            <NavLink to={dashboardPath} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Dashboard
            </NavLink>
          )}
          {isAuthenticated && user.role === 'freelancer' && (
            <NavLink
              to={`/freelancers/${user._id}`}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              My Profile
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          ) : (
            <>
              <Link to="/settings" className="user-pill" title="Profile settings">
                <span className="avatar">{getInitials(user.name)}</span>
                <span>{user.name.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
                title="Log out"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        <Link to="/projects" className="nav-link" onClick={() => setMenuOpen(false)}>
          Browse Projects
        </Link>
        {isAuthenticated ? (
          <>
            <Link to={dashboardPath} className="nav-link" onClick={() => setMenuOpen(false)}>
              <span className="row" style={{ gap: 8 }}>
                <LayoutDashboard size={16} /> Dashboard
              </span>
            </Link>
            {user.role === 'client' && (
              <Link to="/projects/new" className="nav-link" onClick={() => setMenuOpen(false)}>
                Post a Project
              </Link>
            )}
            <Link to="/settings" className="nav-link" onClick={() => setMenuOpen(false)}>
              <span className="row" style={{ gap: 8 }}>
                <Settings size={16} /> Profile Settings
              </span>
            </Link>
            <button type="button" className="btn btn-secondary btn-sm mt-1" onClick={handleLogout}>
              <LogOut size={15} /> Log out
            </button>
          </>
        ) : (
          <div className="row mt-1">
            <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMenuOpen(false)}>
              Log in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
