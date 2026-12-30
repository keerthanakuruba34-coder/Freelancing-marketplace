export default function StatusBadge({ status }) {
  const normalized = String(status || '').trim();
  const map = {
    Open: 'badge-info',
    Pending: 'badge-warning',
    Assigned: 'badge-purple',
    'In Progress': 'badge-warning',
    Accepted: 'badge-success',
    Completed: 'badge-success',
    Active: 'badge-success',
    Rejected: 'badge-danger',
    Cancelled: 'badge-neutral',
    Suspended: 'badge-danger',
  };

  const cls = map[normalized] || 'badge-neutral';
  return <span className={`badge ${cls}`}>{normalized || 'Unknown'}</span>;
}
