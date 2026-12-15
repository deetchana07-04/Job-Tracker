process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-at-least-32-bytes';
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const valid = { company: 'Acme', role: 'Frontend Dev', status: 'Applied' };

async function createAccount(email = 'test@example.com') {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'securePass123', careerStage: 'Experienced' });
  expect(response.status).toBe(201);
  return response.headers['set-cookie'][0].split(';')[0];
}

describe('Jobs API', () => {
  test('requires authentication and scopes jobs to the signed-in user', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'First User', email: 'first@example.com', password: 'securePass123', careerStage: 'Student' });
    const second = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Second User', email: 'second@example.com', password: 'securePass123', careerStage: 'Fresher' });
    const firstCookie = first.headers['set-cookie'][0].split(';')[0];
    const secondCookie = second.headers['set-cookie'][0].split(';')[0];
    const unauthorized = await request(app).get('/api/jobs');
    expect(unauthorized.status).toBe(401);

    const created = await request(app)
      .post('/api/jobs')
      .set('Cookie', firstCookie)
      .send({ ...valid, owner: second.body.user.id });
    expect(created.body.owner).toBe(first.body.user.id);
    const otherUsersJobs = await request(app).get('/api/jobs').set('Cookie', secondCookie);
    expect(otherUsersJobs.body).toHaveLength(0);
    const otherUsersUpdate = await request(app)
      .put(`/api/jobs/${created.body._id}`)
      .set('Cookie', secondCookie)
      .send({ status: 'Offer' });
    expect(otherUsersUpdate.status).toBe(404);
    const otherUsersDelete = await request(app)
      .delete(`/api/jobs/${created.body._id}`)
      .set('Cookie', secondCookie);
    expect(otherUsersDelete.status).toBe(404);
  });

  test('registers, logs in, and rejects duplicate accounts', async () => {
    const email = 'account@example.com';
    const account = {
      name: 'Account Owner',
      email,
      password: 'securePass123',
      careerStage: 'Experienced',
      profile: { yearsExperience: '5', skills: 'Node.js, React', targetRole: 'Software Engineer' },
    };
    const registered = await request(app)
      .post('/api/auth/register')
      .send(account);
    expect(registered.status).toBe(201);
    expect(registered.body.user.email).toBe(email);
    expect(registered.body.user).toMatchObject({
      careerStage: 'Experienced',
      profile: { yearsExperience: 5, skills: 'Node.js, React', targetRole: 'Software Engineer' },
    });
    expect(registered.body.user.passwordHash).toBeUndefined();

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send(account);
    expect(duplicate.status).toBe(409);

    const currentUser = await request(app)
      .get('/api/auth/me')
      .set('Cookie', registered.headers['set-cookie'][0].split(';')[0]);
    expect(currentUser.body.user.careerStage).toBe('Experienced');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'securePass123' });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie']).toBeDefined();
    const invalidLogin = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'incorrectPass' });
    expect(invalidLogin.status).toBe(401);
  });

  test('rejects an unsupported career stage and out-of-range profile values', async () => {
    const invalidStage = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'invalid-stage@example.com', password: 'securePass123', careerStage: 'Intern' });
    expect(invalidStage.status).toBe(400);

    const invalidYear = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'invalid-year@example.com',
        password: 'securePass123',
        careerStage: 'Student',
        profile: { graduationYear: 1900 },
      });
    expect(invalidYear.status).toBe(400);
  });

  test('creates a job', async () => {
    const cookie = await createAccount();
    const res = await request(app).post('/api/jobs').set('Cookie', cookie).send(valid);
    expect(res.status).toBe(201);
    expect(res.body.company).toBe('Acme');
  });

  test('rejects missing required fields', async () => {
    const cookie = await createAccount();
    const res = await request(app).post('/api/jobs').set('Cookie', cookie).send({ company: 'X' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Role is required/);
  });

  test('rejects invalid status and bad link', async () => {
    const cookie = await createAccount();
    const res = await request(app).post('/api/jobs').set('Cookie', cookie).send({ ...valid, status: 'Nope', link: 'ftp://x' });
    expect(res.status).toBe(400);
  });

  test('lists, filters and searches', async () => {
    const cookie = await createAccount();
    await request(app).post('/api/jobs').set('Cookie', cookie).send(valid);
    await request(app).post('/api/jobs').set('Cookie', cookie).send({ company: 'Globex', role: 'Backend Dev', status: 'Interview' });
    const all = await request(app).get('/api/jobs').set('Cookie', cookie);
    expect(all.body).toHaveLength(2);
    const filtered = await request(app).get('/api/jobs?status=Interview').set('Cookie', cookie);
    expect(filtered.body).toHaveLength(1);
    const search = await request(app).get('/api/jobs?q=acme').set('Cookie', cookie);
    expect(search.body[0].company).toBe('Acme');
  });

  test('updates a job', async () => {
    const cookie = await createAccount();
    const { body } = await request(app).post('/api/jobs').set('Cookie', cookie).send(valid);
    const res = await request(app).put(`/api/jobs/${body._id}`).set('Cookie', cookie).send({ status: 'Offer' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Offer');
  });

  test('returns 404 for unknown id and 400 for malformed id', async () => {
    const cookie = await createAccount();
    const missing = await request(app).delete(`/api/jobs/${new mongoose.Types.ObjectId()}`).set('Cookie', cookie);
    expect(missing.status).toBe(404);
    const bad = await request(app).delete('/api/jobs/123').set('Cookie', cookie);
    expect(bad.status).toBe(400);
  });

  test('deletes a job and reports stats', async () => {
    const cookie = await createAccount();
    const { body } = await request(app).post('/api/jobs').set('Cookie', cookie).send(valid);
    await request(app).post('/api/jobs').set('Cookie', cookie).send({ ...valid, status: 'Offer' });
    const stats = await request(app).get('/api/jobs/stats').set('Cookie', cookie);
    expect(stats.body).toMatchObject({ Applied: 1, Offer: 1, Total: 2 });
    const del = await request(app).delete(`/api/jobs/${body._id}`).set('Cookie', cookie);
    expect(del.status).toBe(200);
  });

  test('restricts listing management to admins and supports matching, saving, and applying', async () => {
    const userCookie = await createAccount('seeker@example.com');
    const adminCookie = await createAccount('admin@example.com');
    await User.updateOne({ email: 'admin@example.com' }, { role: 'admin' });
    const listingData = {
      title: 'Junior Developer',
      company: 'Acme',
      location: 'Remote',
      salaryMin: 50000,
      salaryMax: 70000,
      experienceLevel: 'Fresher',
      jobType: 'Full-time',
      workMode: 'Remote',
      category: 'Engineering',
      requiredSkills: ['React', 'Node.js'],
      eligibility: { qualification: 'Computer Science', minCgpa: 7 },
      description: 'Build web applications.',
      applicationUrl: 'https://jobs.example.com/apply',
    };

    const forbiddenCreate = await request(app)
      .post('/api/listings')
      .set('Cookie', userCookie)
      .send(listingData);
    expect(forbiddenCreate.status).toBe(403);

    const created = await request(app)
      .post('/api/listings')
      .set('Cookie', adminCookie)
      .send(listingData);
    expect(created.status).toBe(201);
    const updatedListing = await request(app)
      .put(`/api/listings/${created.body._id}`)
      .set('Cookie', adminCookie)
      .send({ description: 'Build accessible web applications.' });
    expect(updatedListing.status).toBe(200);
    expect(updatedListing.body.description).toBe('Build accessible web applications.');

    const profile = await request(app)
      .put('/api/profile')
      .set('Cookie', userCookie)
      .send({ profile: { skills: 'React', degree: 'Computer Science', cgpa: 8 } });
    expect(profile.status).toBe(200);

    const search = await request(app)
      .get('/api/listings?q=junior&skills=React')
      .set('Cookie', userCookie);
    expect(search.status).toBe(200);
    expect(search.body[0]).toMatchObject({
      match: { percentage: 50, missingSkills: ['Node.js'] },
      eligibilityCheck: { eligible: true, unmet: [] },
    });

    const saved = await request(app)
      .post('/api/saved-jobs')
      .set('Cookie', userCookie)
      .send({ listingId: created.body._id });
    expect(saved.status).toBe(201);
    const savedList = await request(app).get('/api/saved-jobs').set('Cookie', userCookie);
    expect(savedList.body).toHaveLength(1);

    const applied = await request(app)
      .post(`/api/saved-jobs/${created.body._id}/apply`)
      .set('Cookie', userCookie);
    expect(applied.status).toBe(201);
    expect(applied.body).toMatchObject({
      company: 'Acme',
      role: 'Junior Developer',
      status: 'Applied',
      timeline: [{ status: 'Applied', note: 'Applied from job listing' }],
    });
    expect((await request(app).get('/api/saved-jobs').set('Cookie', userCookie)).body).toHaveLength(0);
    expect((await request(app).get('/api/dashboard').set('Cookie', userCookie)).body.counts.totalApplications).toBe(1);
    expect((await request(app).get('/api/dashboard/analytics').set('Cookie', userCookie)).body.totalApplications).toBe(1);

    await request(app).post('/api/saved-jobs').set('Cookie', userCookie).send({ listingId: created.body._id });
    const removed = await request(app).delete(`/api/saved-jobs/${created.body._id}`).set('Cookie', userCookie);
    expect(removed.status).toBe(200);
    const deactivated = await request(app)
      .delete(`/api/listings/${created.body._id}`)
      .set('Cookie', adminCookie);
    expect(deactivated.status).toBe(200);
    const adminListings = await request(app).get('/api/listings/admin').set('Cookie', adminCookie);
    expect(adminListings.body.items[0].active).toBe(false);
  });

  test('updates profile and notification preferences, and changes password securely', async () => {
    const cookie = await createAccount('profile@example.com');
    const updated = await request(app)
      .put('/api/profile')
      .set('Cookie', cookie)
      .send({
        name: 'Updated User',
        profile: { phone: '555-0100', profilePictureUrl: 'javascript:alert(1)', skills: 'TypeScript' },
      });
    expect(updated.status).toBe(400);

    const validProfile = await request(app)
      .put('/api/profile')
      .set('Cookie', cookie)
      .send({
        name: 'Updated User',
        profile: { phone: '555-0100', profilePictureUrl: 'https://images.example.com/avatar.png', skills: 'TypeScript' },
      });
    expect(validProfile.status).toBe(200);
    expect(validProfile.body.profile.skills).toBe('TypeScript');

    const preferences = await request(app)
      .put('/api/profile/notifications')
      .set('Cookie', cookie)
      .send({ inApp: false, email: true });
    expect(preferences.body.notificationPreferences).toEqual({ inApp: false, email: true });

    const passwordUpdate = await request(app)
      .put('/api/profile/password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'securePass123', newPassword: 'anotherSecure456' });
    expect(passwordUpdate.status).toBe(200);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'profile@example.com', password: 'anotherSecure456' });
    expect(login.status).toBe(200);
  });

  test('scopes interviews and saved preparation questions to their owner', async () => {
    const ownerCookie = await createAccount('interview-owner@example.com');
    const otherCookie = await createAccount('interview-other@example.com');
    const created = await request(app)
      .post('/api/interviews')
      .set('Cookie', ownerCookie)
      .send({
        company: 'Acme',
        role: 'Developer',
        round: 'Technical',
        scheduledAt: new Date().toISOString(),
        reminderAt: new Date().toISOString(),
        performanceScore: 78,
      });
    expect(created.status).toBe(201);

    const hidden = await request(app).get('/api/interviews').set('Cookie', otherCookie);
    expect(hidden.body).toHaveLength(0);
    const analytics = await request(app).get('/api/dashboard/analytics').set('Cookie', ownerCookie);
    expect(analytics.body.interviewPerformance.averageScore).toBe(78);
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    expect(analytics.body.interviewPerformance.monthly.find((item) => item.key === monthKey).averageScore).toBe(78);
    const forbiddenUpdate = await request(app)
      .put(`/api/interviews/${created.body._id}`)
      .set('Cookie', otherCookie)
      .send({ outcome: 'Passed' });
    expect(forbiddenUpdate.status).toBe(404);

    const question = await request(app)
      .post('/api/prep/saved')
      .set('Cookie', ownerCookie)
      .send({ questionId: 'technical-1' });
    expect(question.status).toBe(201);
    expect((await request(app).get('/api/prep/saved').set('Cookie', ownerCookie)).body).toHaveLength(1);
    expect((await request(app).get('/api/prep/saved').set('Cookie', otherCookie)).body).toHaveLength(0);
  });

  test('stores PDF resumes privately and allows only the owner to download or delete them', async () => {
    const ownerCookie = await createAccount('resume-owner@example.com');
    const otherCookie = await createAccount('resume-other@example.com');
    const uploaded = await request(app)
      .post('/api/resumes')
      .set('Cookie', ownerCookie)
      .attach('resume', Buffer.from('%PDF-1.4\nResume test'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.isPreferred).toBe(true);

    const otherList = await request(app).get('/api/resumes').set('Cookie', otherCookie);
    expect(otherList.body).toHaveLength(0);
    const otherDownload = await request(app)
      .get(`/api/resumes/${uploaded.body.id}/download`)
      .set('Cookie', otherCookie);
    expect(otherDownload.status).toBe(404);

    const download = await request(app)
      .get(`/api/resumes/${uploaded.body.id}/download`)
      .set('Cookie', ownerCookie);
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toContain('application/pdf');

    const deleted = await request(app)
      .delete(`/api/resumes/${uploaded.body.id}`)
      .set('Cookie', ownerCookie);
    expect(deleted.status).toBe(200);
    expect((await request(app).get('/api/resumes').set('Cookie', ownerCookie)).body).toHaveLength(0);
  });
});
