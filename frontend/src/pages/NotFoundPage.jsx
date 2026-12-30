import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container page-section" style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div className="empty-state-icon" style={{ width: 64, height: 64, marginBottom: 18 }}>
        <Compass size={32} />
      </div>
      <h1 className="page-title" style={{ fontSize: '2.2rem' }}>404 — Page Not Found</h1>
      <p className="page-subtitle" style={{ maxWidth: 420, margin: '10px auto 24px' }}>
        The page you are looking for doesn&apos;t exist or may have been moved.
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to="/" className="btn btn-primary">Return Home</Link>
        <Link to="/projects" className="btn btn-secondary">Browse Projects</Link>
      </div>
    </div>
  );
}
