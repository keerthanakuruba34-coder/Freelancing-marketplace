export const PROJECT_CATEGORIES = [
  'Web Development',
  'Mobile App Development',
  'UI/UX Design',
  'Data Science & AI',
  'Content Writing',
  'Digital Marketing',
  'Video & Animation',
  'DevOps & Cloud',
  'Cybersecurity',
  'Other',
];

export const PROJECT_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Completed',
  'Cancelled',
];

export const PROPOSAL_STATUSES = ['Pending', 'Accepted', 'Rejected'];

export function getDashboardPath(role) {
  if (role === 'client') return '/client/dashboard';
  if (role === 'freelancer') return '/freelancer/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/';
}
