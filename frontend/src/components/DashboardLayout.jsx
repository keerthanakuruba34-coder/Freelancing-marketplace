import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderPlus,
  Inbox,
  Briefcase,
  Search,
  Send,
  User,
  Settings,
  Shield,
  Users,
  FolderKanban,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

function getNavItems(user) {
  if (!user) return [];

  if (user.role === 'client') {
    return [
      { to: '/client/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/projects/new', label: 'Post Project', icon: FolderPlus },
      { to: '/client/proposals', label: 'Received Proposals', icon: Inbox },
      { to: '/hired', label: 'Hired Projects', icon: Briefcase },
      { to: '/projects', label: 'Browse Marketplace', icon: Search },
      { to: '/settings', label: 'Profile Settings', icon: Settings },
    ];
  }

  if (user.role === 'freelancer') {
    return [
      { to: '/freelancer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/projects', label: 'Browse Projects', icon: Search },
      { to: '/freelancer/proposals', label: 'My Proposals', icon: Send },
      { to: '/hired', label: 'Hired Projects', icon: Briefcase },
      { to: `/freelancers/${user._id}`, label: 'Public Profile', icon: User },
      { to: '/settings', label: 'Profile Settings', icon: Settings },
    ];
  }

  return [
    { to: '/admin/dashboard', label: 'Overview', icon: Shield },
    { to: '/admin/dashboard?tab=users', label: 'Manage Users', icon: Users },
    { to: '/admin/dashboard?tab=projects', label: 'Manage Projects', icon: FolderKanban },
    { to: '/projects', label: 'Live Marketplace', icon: Search },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ];
}

export default function DashboardLayout({ children, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = getNavItems(user);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div>
      <div className="sidebar-mobile-bar">
        <span className="fw-700 text-sm">{title || 'Dashboard'}</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setDrawerOpen((prev) => !prev)}
        >
          {drawerOpen ? <X size={16} /> : <Menu size={16} />} Menu
        </button>
      </div>

      <div className="dashboard-layout">
        <div
          className={`sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
          onClick={() => setDrawerOpen(false)}
        />

        <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
          <div>
            <div className="sidebar-profile">
              <span className="avatar">{getInitials(user?.name)}</span>
              <div style={{ minWidth: 0 }}>
                <div className="sidebar-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.name}
                </div>
                <div className="sidebar-role">{user?.role}</div>
              </div>
            </div>

            <nav className="sidebar-nav" aria-label="Dashboard navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={!item.to.includes('?')}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive && !item.to.includes('?') ? 'active' : ''}`
                    }
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 12, marginTop: 16 }}>
            <button type="button" className="sidebar-link" onClick={handleLogout}>
              <LogOut size={17} />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        <div className="dashboard-main">{children}</div>
      </div>
    </div>
  );
}
