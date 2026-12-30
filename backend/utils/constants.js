const ROLES = {
  CLIENT: 'client',
  FREELANCER: 'freelancer',
  ADMIN: 'admin',
};

const PROJECT_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Completed',
  'Cancelled',
];

const PROPOSAL_STATUSES = ['Pending', 'Accepted', 'Rejected'];

const PROJECT_CATEGORIES = [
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

module.exports = {
  ROLES,
  PROJECT_STATUSES,
  PROPOSAL_STATUSES,
  PROJECT_CATEGORIES,
};
