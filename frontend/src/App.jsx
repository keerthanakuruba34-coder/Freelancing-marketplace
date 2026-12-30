import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ProjectListingPage from './pages/ProjectListingPage';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import FreelancerProfilePage from './pages/FreelancerProfilePage';
import ClientDashboard from './pages/ClientDashboard';
import FreelancerDashboard from './pages/FreelancerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CreateProjectPage from './pages/CreateProjectPage';
import EditProjectPage from './pages/EditProjectPage';
import SubmitProposalPage from './pages/SubmitProposalPage';
import MyProposalsPage from './pages/MyProposalsPage';
import ReceivedProposalsPage from './pages/ReceivedProposalsPage';
import HiredProjectsPage from './pages/HiredProjectsPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import NotFoundPage from './pages/NotFoundPage';

const DASHBOARD_PREFIXES = [
  '/client/',
  '/freelancer/',
  '/admin/',
  '/projects/new',
  '/hired',
  '/settings',
];

export default function App() {
  const { pathname } = useLocation();
  const isDashboardView =
    DASHBOARD_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    pathname.endsWith('/edit') ||
    pathname.endsWith('/propose');

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/projects" element={<ProjectListingPage />} />
          <Route path="/projects/:id" element={<ProjectDetailsPage />} />
          <Route path="/freelancers/:id" element={<FreelancerProfilePage />} />

          {/* Client Routes */}
          <Route
            path="/client/dashboard"
            element={
              <ProtectedRoute allowedRoles={['client']}>
                <ClientDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute allowedRoles={['client']}>
                <CreateProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['client']}>
                <EditProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/proposals"
            element={
              <ProtectedRoute allowedRoles={['client']}>
                <ReceivedProposalsPage />
              </ProtectedRoute>
            }
          />

          {/* Freelancer Routes */}
          <Route
            path="/freelancer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['freelancer']}>
                <FreelancerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/propose"
            element={
              <ProtectedRoute allowedRoles={['freelancer']}>
                <SubmitProposalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/freelancer/proposals"
            element={
              <ProtectedRoute allowedRoles={['freelancer']}>
                <MyProposalsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Protected Routes */}
          <Route
            path="/hired"
            element={
              <ProtectedRoute allowedRoles={['client', 'freelancer']}>
                <HiredProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute allowedRoles={['client', 'freelancer', 'admin']}>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isDashboardView && <Footer />}
    </div>
  );
}
