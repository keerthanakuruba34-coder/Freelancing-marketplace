import { Link } from 'react-router-dom';
import { Calendar, MessageSquare, ArrowUpRight } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDate, timeAgo } from '../utils/formatters';

export default function ProjectCard({ project }) {
  const skills = (project.requiredSkills || []).slice(0, 4);
  const extraCount = (project.requiredSkills || []).length - skills.length;

  return (
    <article className="card card-interactive project-card">
      <div className="project-card-top">
        <span className="project-card-category">{project.category}</span>
        <StatusBadge status={project.status} />
      </div>

      <div>
        <Link to={`/projects/${project._id}`} className="project-card-title">
          {project.title}
        </Link>
        <div className="text-xs text-muted mt-1">
          {project.clientId?.company || project.clientId?.name || 'Verified Client'} ·{' '}
          {timeAgo(project.createdAt)}
        </div>
      </div>

      <p className="project-card-desc">{project.description}</p>

      <div className="tag-list">
        {skills.map((skill) => (
          <span key={skill} className="tag">
            {skill}
          </span>
        ))}
        {extraCount > 0 && <span className="tag">+{extraCount} more</span>}
      </div>

      <div className="project-card-meta">
        <span className="project-card-budget">{formatCurrency(project.budget)}</span>
        <span className="project-meta-item">
          <Calendar size={14} /> {formatDate(project.deadline)}
        </span>
        <span className="project-meta-item">
          <MessageSquare size={14} /> {project.proposalCount ?? 0} proposal
          {(project.proposalCount ?? 0) === 1 ? '' : 's'}
        </span>
        <Link
          to={`/projects/${project._id}`}
          className="text-sm fw-600"
          style={{
            marginLeft: 'auto',
            color: 'var(--color-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
          }}
        >
          View <ArrowUpRight size={14} />
        </Link>
      </div>
    </article>
  );
}
