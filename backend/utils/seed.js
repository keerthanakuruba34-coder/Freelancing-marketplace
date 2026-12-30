const User = require('../models/User');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const Review = require('../models/Review');
const { connectDB, disconnectDB } = require('../config/db');
const { ROLES } = require('./constants');

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d;
}

function pastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
}

/**
 * Populates MongoDB with realistic initial marketplace records if empty.
 * Passwords are automatically hashed via the User model pre-save hook.
 */
async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments({});
  if (existingUsers > 0 && !force) {
    console.log('[Seed] Database already contains data. Skipping seed.');
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      Review.deleteMany({}),
      Proposal.deleteMany({}),
      Project.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@skillconnect.dev';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

  const [admin, clientA, clientB, freelancerA, freelancerB, freelancerC] = await User.create([
    {
      name: 'Platform Admin',
      email: adminEmail,
      password: adminPassword,
      role: ROLES.ADMIN,
      title: 'Marketplace Administrator',
      location: 'Remote',
      bio: 'Oversees platform quality, user safety, and project moderation on SkillConnect.',
    },
    {
      name: 'Maya Patel',
      email: 'maya@northstarlabs.io',
      password: 'Password@123',
      role: ROLES.CLIENT,
      title: 'Head of Product',
      company: 'Northstar Labs',
      location: 'Bengaluru, India',
      bio: 'Building clean B2B SaaS tools for distributed product teams. Frequently hiring React, Node.js, and UX specialists.',
    },
    {
      name: 'David Chen',
      email: 'david@harborhealth.com',
      password: 'Password@123',
      role: ROLES.CLIENT,
      title: 'Operations Director',
      company: 'Harbor Health Tech',
      location: 'Austin, TX',
      bio: 'Coordinating web, mobile, and analytics projects to simplify patient scheduling and clinician workflows.',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun@devcraft.me',
      password: 'Password@123',
      role: ROLES.FREELANCER,
      title: 'Full-Stack MERN Engineer',
      location: 'Pune, India',
      hourlyRate: 45,
      skills: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'JavaScript'],
      experience: '5+ years building production SaaS dashboards, REST APIs, and responsive React web applications.',
      bio: 'I partner with startups and product teams to ship reliable full-stack applications from database design to polished responsive UIs.',
      portfolio: 'https://github.com/example-arjun',
    },
    {
      name: 'Sofia Rodriguez',
      email: 'sofia@pixelgrid.design',
      password: 'Password@123',
      role: ROLES.FREELANCER,
      title: 'Senior Product & UI/UX Designer',
      location: 'Madrid, Spain',
      hourlyRate: 55,
      skills: ['Figma', 'UI/UX Design', 'Prototyping', 'Design Systems', 'HTML5', 'CSS3'],
      experience: '6 years crafting conversion-focused SaaS interfaces, component libraries, and mobile app experiences.',
      bio: 'I turn complex workflows into intuitive, accessible interfaces backed by solid design systems.',
      portfolio: 'https://dribbble.com/example-sofia',
    },
    {
      name: 'Liam OConnor',
      email: 'liam@cloudpulse.dev',
      password: 'Password@123',
      role: ROLES.FREELANCER,
      title: 'Data Engineer & Cloud Specialist',
      location: 'Dublin, Ireland',
      hourlyRate: 60,
      skills: ['Python', 'MongoDB', 'AWS', 'Docker', 'Data Science', 'DevOps'],
      experience: '4+ years deploying scalable cloud pipelines, analytics dashboards, and CI/CD infrastructure.',
      bio: 'Focused on resilient backend architecture, automated deployments, and actionable business intelligence.',
      portfolio: 'https://github.com/example-liam',
    },
  ]);

  const projects = await Project.create([
    {
      title: 'Build a Responsive SaaS Analytics Dashboard in React',
      description:
        'We need an experienced full-stack engineer to design and build an interactive analytics dashboard for our B2B customers. The app should display user retention metrics, subscription revenue summaries, CSV export, role-based workspace settings, and connect cleanly to our Express/MongoDB REST API.\n\nDeliverables:\n- Responsive React dashboard with reusable card and table components\n- REST API integration with proper loading and error states\n- Clean documentation and deployment notes',
      category: 'Web Development',
      requiredSkills: ['React', 'Node.js', 'MongoDB', 'CSS3', 'REST APIs'],
      budget: 2400,
      deadline: futureDate(28),
      clientId: clientA._id,
      status: 'Open',
    },
    {
      title: 'Redesign Patient Appointment Booking Flow (UI/UX)',
      description:
        'Harbor Health is modernizing its patient portal booking flow for desktop and mobile. We are looking for a product designer to audit our current 6-step flow, simplify it into 3 intuitive steps, create interactive Figma prototypes, and deliver a reusable component style guide for our frontend engineers.',
      category: 'UI/UX Design',
      requiredSkills: ['Figma', 'UI/UX Design', 'Prototyping', 'Design Systems'],
      budget: 1500,
      deadline: futureDate(18),
      clientId: clientB._id,
      status: 'Open',
    },
    {
      title: 'Custom REST API & Authentication Service for Marketplace',
      description:
        'Seeking a backend developer to build a secure Express.js and MongoDB authentication/authorization microservice supporting JWT sessions, bcrypt password hashing, role-based access control, request validation, and rate limiting. Must include clean Postman test examples.',
      category: 'Web Development',
      requiredSkills: ['Node.js', 'Express', 'MongoDB', 'JWT', 'REST APIs'],
      budget: 1800,
      deadline: futureDate(21),
      clientId: clientA._id,
      status: 'Open',
    },
    {
      title: 'Cross-Platform Habit Tracking Mobile App MVP',
      description:
        'Looking for a mobile developer to build a clean MVP for a personal habit tracker with daily streaks, gentle reminders, weekly progress views, and offline persistence. Backend endpoints are already defined.',
      category: 'Mobile App Development',
      requiredSkills: ['React Native', 'JavaScript', 'REST APIs', 'UI/UX Design'],
      budget: 3200,
      deadline: futureDate(45),
      clientId: clientB._id,
      status: 'Open',
    },
    {
      title: 'Automated AWS CI/CD Pipeline & Monitoring Setup',
      description:
        'We want to containerize our Node.js backend and React frontend, automate testing and staging deployments via GitHub Actions, and configure uptime alerts and centralized log aggregation.',
      category: 'DevOps & Cloud',
      requiredSkills: ['AWS', 'Docker', 'DevOps', 'Node.js', 'GitHub Actions'],
      budget: 1200,
      deadline: futureDate(14),
      clientId: clientA._id,
      status: 'Open',
    },
    {
      title: 'Technical SEO & Content Strategy for Developer Blog',
      description:
        'Seeking a technical writer with SaaS experience to audit our existing 15 blog articles, propose a 3-month keyword roadmap, and deliver four in-depth tutorials targeting full-stack developers.',
      category: 'Content Writing',
      requiredSkills: ['Technical Writing', 'SEO', 'Content Strategy', 'JavaScript'],
      budget: 850,
      deadline: futureDate(20),
      clientId: clientA._id,
      status: 'Open',
    },
    {
      title: 'Inventory Forecasting Data Pipeline',
      description:
        'Build an automated reporting pipeline that aggregates weekly clinic supply orders from MongoDB, detects seasonal demand spikes, and outputs clean executive summaries every Monday morning.',
      category: 'Data Science & AI',
      requiredSkills: ['Python', 'MongoDB', 'Data Science', 'AWS'],
      budget: 2100,
      deadline: futureDate(16),
      clientId: clientB._id,
      assignedFreelancerId: freelancerC._id,
      status: 'In Progress',
    },
    {
      title: 'Design System & Marketing Landing Page Refresh',
      description:
        'Refresh Northstar Labs marketing homepage with a crisp visual system, responsive grid layouts, clear pricing comparison, and accessible typography tokens ready for React implementation.',
      category: 'UI/UX Design',
      requiredSkills: ['Figma', 'Design Systems', 'HTML5', 'CSS3'],
      budget: 1400,
      deadline: pastDate(5),
      clientId: clientA._id,
      assignedFreelancerId: freelancerB._id,
      status: 'Completed',
    },
  ]);

  const [pAnalytics, pBooking, pApi, , pDevops, , pForecast, pLanding] = projects;

  await Proposal.create([
    {
      projectId: pAnalytics._id,
      freelancerId: freelancerA._id,
      coverLetter:
        'Hi Maya, I have built several production React + Express/MongoDB analytics dashboards over the past 5 years. I can deliver modular KPI cards, filterable tables, CSV exports, and responsive charts with clean API integration within your 4-week timeline.',
      proposedBudget: 2300,
      estimatedDays: 22,
      status: 'Pending',
    },
    {
      projectId: pBooking._id,
      freelancerId: freelancerB._id,
      coverLetter:
        'Hello David, simplifying multi-step healthcare booking flows is right in my wheelhouse. I will run a quick UX audit, present wireframes in week 1, and deliver high-fidelity responsive Figma prototypes plus developer-ready design tokens.',
      proposedBudget: 1450,
      estimatedDays: 14,
      status: 'Pending',
    },
    {
      projectId: pApi._id,
      freelancerId: freelancerA._id,
      coverLetter:
        'I specialize in Express.js REST APIs with Mongoose schemas, bcrypt password hashing, JWT authentication, and clean role-based middleware. Happy to start immediately and share API tests.',
      proposedBudget: 1750,
      estimatedDays: 15,
      status: 'Pending',
    },
    {
      projectId: pDevops._id,
      freelancerId: freelancerC._id,
      coverLetter:
        'I can Dockerize both services, configure GitHub Actions CI/CD with automated build checks, and set up clean monitoring alerts inside AWS in under two weeks.',
      proposedBudget: 1150,
      estimatedDays: 10,
      status: 'Pending',
    },
    {
      projectId: pForecast._id,
      freelancerId: freelancerC._id,
      coverLetter:
        'Excited to help Harbor Health automate supply forecasting. I have extensive experience aggregating MongoDB collections into scheduled Python reporting jobs.',
      proposedBudget: 2050,
      estimatedDays: 18,
      status: 'Accepted',
    },
    {
      projectId: pLanding._id,
      freelancerId: freelancerB._id,
      coverLetter:
        'I would love to craft a clean, modern visual system for Northstar Labs. My focus is strong typography, responsive grids, and handoff tokens developers love using.',
      proposedBudget: 1350,
      estimatedDays: 12,
      status: 'Accepted',
    },
    {
      projectId: pLanding._id,
      freelancerId: freelancerA._id,
      coverLetter:
        'Hi Maya, I can implement the refreshed landing page and component library directly in React and CSS3.',
      proposedBudget: 1500,
      estimatedDays: 16,
      status: 'Rejected',
    },
  ]);

  await Review.create({
    projectId: pLanding._id,
    clientId: clientA._id,
    freelancerId: freelancerB._id,
    rating: 5,
    feedback:
      'Sofia delivered an exceptionally clean design system and responsive homepage ahead of schedule. Our engineering team implemented her tokens without a single hiccup.',
  });

  console.log('[Seed] Created demo users, projects, proposals, and reviews.');
  return { seeded: true };
}

if (require.main === module) {
  require('dotenv').config();
  connectDB()
    .then(() => seedDatabase({ force: process.argv.includes('--force') }))
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
