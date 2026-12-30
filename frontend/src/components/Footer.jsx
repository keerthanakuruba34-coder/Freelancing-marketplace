import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand">
              <span className="brand-mark">
                <Briefcase size={17} strokeWidth={2.3} />
              </span>
              <span>SkillConnect</span>
            </Link>
            <p className="text-secondary text-sm mt-2" style={{ maxWidth: 300 }}>
              A modern freelancing marketplace connecting ambitious clients with verified independent
              professionals across engineering, design, and digital services.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Marketplace</h4>
            <div className="footer-links">
              <Link to="/projects">Browse Projects</Link>
              <Link to="/projects?category=Web+Development">Web Development</Link>
              <Link to="/projects?category=UI%2FUX+Design">UI/UX Design</Link>
              <Link to="/projects?category=Data+Science+%26+AI">Data Science &amp; AI</Link>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">For Clients</h4>
            <div className="footer-links">
              <Link to="/register?role=client">Hire Freelancers</Link>
              <Link to="/projects/new">Post a Project</Link>
              <Link to="/client/dashboard">Client Dashboard</Link>
              <Link to="/client/proposals">Review Proposals</Link>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">For Freelancers</h4>
            <div className="footer-links">
              <Link to="/register?role=freelancer">Create Profile</Link>
              <Link to="/freelancer/dashboard">Freelancer Dashboard</Link>
              <Link to="/freelancer/proposals">My Proposals</Link>
              <Link to="/hired">Hired Projects</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SkillConnect. Built with the MERN Stack.</span>
          <span>MongoDB · Express.js · React · Node.js</span>
        </div>
      </div>
    </footer>
  );
}
