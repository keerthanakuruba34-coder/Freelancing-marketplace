/**
 * End-to-end REST API test script for SkillConnect.
 * Runs against http://localhost:5000/api using Node's built-in fetch.
 */
const BASE = process.env.API_URL || 'http://localhost:5000/api';

const results = [];

function assert(condition, label, detail = '') {
  if (!condition) {
    results.push({ label, pass: false, detail });
    throw new Error(`FAILED: ${label}${detail ? ` — ${detail}` : ''}`);
  }
  results.push({ label, pass: true, detail });
  console.log(`PASS: ${label}${detail ? ` (${detail})` : ''}`);
}

async function req(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function run() {
  // 1. Health check
  const health = await req('GET', '/health');
  assert(health.status === 200 && health.data?.status === 'ok', 'API health check');

  // 2. Invalid login credentials
  const badLogin = await req('POST', '/auth/login', {
    body: { email: 'maya@northstarlabs.io', password: 'WrongPassword!' },
  });
  assert(badLogin.status === 401, 'Invalid login returns 401', `got ${badLogin.status}`);

  // 3. Register a new client & freelancer
  const suffix = Date.now();
  const clientEmail = `testclient_${suffix}@example.com`;
  const free1Email = `testfree1_${suffix}@example.com`;
  const free2Email = `testfree2_${suffix}@example.com`;

  const regClient = await req('POST', '/auth/register', {
    body: {
      name: 'Test Client',
      email: clientEmail,
      password: 'Password@123',
      role: 'client',
      company: 'QA Corp',
    },
  });
  assert(regClient.status === 201 && regClient.data.data.token, 'Client registration returns 201 + JWT');
  const clientToken = regClient.data.data.token;

  const regDup = await req('POST', '/auth/register', {
    body: {
      name: 'Duplicate Client',
      email: clientEmail,
      password: 'Password@123',
      role: 'client',
    },
  });
  assert(regDup.status === 409, 'Duplicate email registration blocked with 409');

  const regFree1 = await req('POST', '/auth/register', {
    body: {
      name: 'Test Freelancer One',
      email: free1Email,
      password: 'Password@123',
      role: 'freelancer',
      skills: ['React', 'Node.js', 'MongoDB'],
      experience: '3 years MERN',
    },
  });
  assert(regFree1.status === 201, 'Freelancer 1 registration returns 201');
  const free1Token = regFree1.data.data.token;

  const regFree2 = await req('POST', '/auth/register', {
    body: {
      name: 'Test Freelancer Two',
      email: free2Email,
      password: 'Password@123',
      role: 'freelancer',
      skills: ['React', 'CSS3'],
    },
  });
  assert(regFree2.status === 201, 'Freelancer 2 registration returns 201');
  const free2Token = regFree2.data.data.token;

  // Attempt admin self-registration should be rejected by validator
  const adminSelfReg = await req('POST', '/auth/register', {
    body: {
      name: 'Fake Admin',
      email: `fakeadmin_${suffix}@example.com`,
      password: 'Password@123',
      role: 'admin',
    },
  });
  assert(adminSelfReg.status === 400, 'Public admin self-registration rejected with 400');

  // 4. Role-based authorization checks
  const unauthDash = await req('GET', '/users/dashboard');
  assert(unauthDash.status === 401, 'Protected route without token returns 401');

  const freeCreateProj = await req('POST', '/projects', {
    token: free1Token,
    body: {
      title: 'Unauthorized Project Creation',
      description: 'Freelancers should not be able to create client projects on SkillConnect.',
      category: 'Web Development',
      requiredSkills: ['React'],
      budget: 500,
      deadline: '2027-02-01',
    },
  });
  assert(freeCreateProj.status === 403, 'Freelancer blocked from creating project (403)');

  const freeAdminStats = await req('GET', '/admin/stats', { token: free1Token });
  assert(freeAdminStats.status === 403, 'Freelancer blocked from admin stats (403)');

  const clientAdminStats = await req('GET', '/admin/stats', { token: clientToken });
  assert(clientAdminStats.status === 403, 'Client blocked from admin stats (403)');

  // 5. Project CRUD
  const createProj = await req('POST', '/projects', {
    token: clientToken,
    body: {
      title: 'QA Test Marketplace Portal',
      description: 'Build a complete responsive testing portal using React, Express, Node.js, and MongoDB.',
      category: 'Web Development',
      requiredSkills: ['React', 'Node.js', 'MongoDB'],
      budget: 1950,
      deadline: '2027-03-15',
    },
  });
  assert(createProj.status === 201, 'Client creates project (201)');
  const projectId = createProj.data.data.project._id;

  const updateProj = await req('PUT', `/projects/${projectId}`, {
    token: clientToken,
    body: { budget: 2100, title: 'QA Test Marketplace Portal v2' },
  });
  assert(updateProj.status === 200 && updateProj.data.data.project.budget === 2100, 'Owner updates project');

  // 6. Search and filtering
  const searchRes = await req('GET', '/projects?search=Marketplace+Portal+v2&category=Web+Development&minBudget=2000&maxBudget=2200');
  assert(
    searchRes.status === 200 && searchRes.data.data.projects.some((p) => p._id === projectId),
    'Search & filter returns matching project'
  );

  const emptySearch = await req('GET', '/projects?search=xyznonexistentproject999');
  assert(emptySearch.status === 200 && emptySearch.data.data.projects.length === 0, 'Empty search returns empty array');

  // 7. Proposals & duplicate prevention
  const prop1 = await req('POST', '/proposals', {
    token: free1Token,
    body: {
      projectId,
      coverLetter: 'I have 3 years of MERN experience and can build this marketplace portal cleanly.',
      proposedBudget: 2000,
      estimatedDays: 14,
    },
  });
  assert(prop1.status === 201, 'Freelancer 1 submits proposal (201)');
  const prop1Id = prop1.data.data.proposal._id;

  const dupProp = await req('POST', '/proposals', {
    token: free1Token,
    body: {
      projectId,
      coverLetter: 'Trying to submit a duplicate proposal for the same project.',
      proposedBudget: 1800,
    },
  });
  assert(dupProp.status === 409, 'Duplicate proposal prevented with 409');

  const prop2 = await req('POST', '/proposals', {
    token: free2Token,
    body: {
      projectId,
      coverLetter: 'I specialize in responsive React frontends and clean CSS architecture.',
      proposedBudget: 1950,
      estimatedDays: 16,
    },
  });
  assert(prop2.status === 201, 'Freelancer 2 submits proposal (201)');
  const prop2Id = prop2.data.data.proposal._id;

  // 8. Accept proposal -> auto-assign project & auto-reject other pending proposals
  const acceptRes = await req('PATCH', `/proposals/${prop1Id}/status`, {
    token: clientToken,
    body: { status: 'Accepted' },
  });
  assert(
    acceptRes.status === 200 && acceptRes.data.data.project.status === 'Assigned',
    'Accepting proposal marks project as Assigned'
  );

  const free2Props = await req('GET', '/proposals/my', { token: free2Token });
  const otherProp = free2Props.data.data.proposals.find((p) => p._id === prop2Id);
  assert(otherProp && otherProp.status === 'Rejected', 'Other pending proposal auto-rejected');

  // 9. Mark project Completed & submit review
  const completeRes = await req('PATCH', `/projects/${projectId}/status`, {
    token: clientToken,
    body: { status: 'Completed' },
  });
  assert(completeRes.status === 200 && completeRes.data.data.project.status === 'Completed', 'Client marks project Completed');

  const reviewRes = await req('POST', '/reviews', {
    token: clientToken,
    body: { projectId, rating: 5, feedback: 'Outstanding MERN work, clean APIs and responsive UI!' },
  });
  assert(reviewRes.status === 201, 'Client submits review (201)');

  const dupReview = await req('POST', '/reviews', {
    token: clientToken,
    body: { projectId, rating: 4, feedback: 'Trying duplicate review' },
  });
  assert(dupReview.status === 409, 'Duplicate review blocked with 409');

  // 10. Invalid ObjectId error handling
  const badId = await req('GET', '/projects/not-a-valid-id');
  assert(badId.status === 400, 'Invalid ObjectId returns clean 400');

  // 11. Admin login & moderation check + cleanup test data
  const adminLogin = await req('POST', '/auth/login', {
    body: { email: 'admin@skillconnect.dev', password: 'Admin@123' },
  });
  assert(adminLogin.status === 200 && adminLogin.data.data.user.role === 'admin', 'Admin login succeeds');
  const adminToken = adminLogin.data.data.token;

  const adminStats = await req('GET', '/admin/stats', { token: adminToken });
  assert(adminStats.status === 200 && adminStats.data.data.stats.totalUsers >= 6, 'Admin stats returns live DB counts');

  // Delete test project via owner
  const delProj = await req('DELETE', `/projects/${projectId}`, { token: clientToken });
  assert(delProj.status === 200, 'Owner deletes project and cascades proposals/reviews');

  // Clean up test users via admin
  for (const id of [regClient.data.data.user._id, regFree1.data.data.user._id, regFree2.data.data.user._id]) {
    const delU = await req('DELETE', `/admin/users/${id}`, { token: adminToken });
    assert(delU.status === 200, `Admin cleanup test user ${id}`);
  }

  console.log(`\nALL ${results.length} API TESTS PASSED.`);
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
