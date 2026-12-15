process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-at-least-32-bytes';
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const Job = require('../src/models/Job');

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

async function createAccount(email, careerStage = 'Fresher', profile = {}) {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: email.split('@')[0], email, password: 'securePass123', careerStage, profile });
  expect(response.status).toBe(201);
  return {
    cookie: response.headers['set-cookie'][0].split(';')[0],
    user: response.body.user,
  };
}

async function createAdmin(email = 'admin@example.com') {
  const account = await createAccount(email, 'Experienced');
  await User.updateOne({ _id: account.user.id }, { role: 'admin' });
  return account;
}

const listing = (overrides = {}) => ({
  title: 'Platform Engineer',
  company: 'Northstar',
  location: 'Remote',
  salaryMin: 70000,
  salaryMax: 95000,
  experienceLevel: 'Experienced',
  jobType: 'Full-time',
  workMode: 'Remote',
  category: 'Software Development',
  requiredSkills: ['Node.js', 'MongoDB'],
  eligibility: { qualification: 'Computer Science', minCgpa: 7 },
  description: 'Build platform services.',
  applicationUrl: 'https://jobs.example.com/platform',
  ...overrides,
});

describe('Admin platform APIs', () => {
  test('uses a separate admin sign-in and rejects job seekers on that endpoint', async () => {
    const admin = await createAdmin();
    const regular = await createAccount('admin-login-user@example.com');

    const rejected = await request(app).post('/api/auth/admin/login')
      .send({ email: 'admin-login-user@example.com', password: 'securePass123' });
    expect(rejected.status).toBe(401);
    expect(rejected.body.message).toBe('Invalid admin email or password');

    const regularLogin = await request(app).post('/api/auth/login')
      .send({ email: 'admin-login-user@example.com', password: 'securePass123' });
    expect(regularLogin.status).toBe(200);
    expect(regularLogin.body.user.role).toBe('user');

    const adminLogin = await request(app).post('/api/auth/admin/login')
      .send({ email: 'admin@example.com', password: 'securePass123' });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
    expect(admin.cookie).toBeDefined();
    expect(regular.cookie).toBeDefined();
  });

  test('creates only the first admin publicly and requires a separate sign-in', async () => {
    const accounts = [
      { name: 'Primary Admin', email: 'primary-admin@example.com', password: 'securePass123' },
      { name: 'Second Admin', email: 'second-admin@example.com', password: 'securePass123' },
    ];
    expect((await request(app).get('/api/auth/admin/signup-availability')).body.available).toBe(true);
    const results = await Promise.all(accounts.map((account) => request(app)
      .post('/api/auth/admin/register')
      .send({ ...account, role: 'user' })));

    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect((await request(app).get('/api/auth/admin/signup-availability')).body.available).toBe(false);
    const winnerIndex = results.findIndex((result) => result.status === 201);
    expect(results[winnerIndex].headers['set-cookie']).toBeUndefined();
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);

    const created = await User.findOne({ role: 'admin' }).select('+passwordHash');
    expect(created.passwordHash).not.toBe(accounts[winnerIndex].password);
    const login = await request(app).post('/api/auth/admin/login').send({
      email: accounts[winnerIndex].email,
      password: accounts[winnerIndex].password,
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('admin');

    const laterSignup = await request(app).post('/api/auth/admin/register')
      .send({ name: 'Another Admin', email: 'another-admin@example.com', password: 'securePass123' });
    expect(laterSignup.status).toBe(409);
  });

  test('protects admin routes, prevents public admin registration, and redirects by verified role data', async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'regular@example.com',
        password: 'securePass123',
        careerStage: 'Student',
        role: 'admin',
      });
    expect(registered.status).toBe(201);
    expect(registered.body.user.role).toBe('user');

    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    const userCookie = registered.headers['set-cookie'][0].split(';')[0];
    expect((await request(app).get('/api/admin/dashboard').set('Cookie', userCookie)).status).toBe(403);
    for (const endpoint of ['/api/admin/users', '/api/admin/applications', '/api/admin/analytics', '/api/admin/companies', '/api/admin/categories', '/api/admin/settings']) {
      expect((await request(app).get(endpoint).set('Cookie', userCookie)).status).toBe(403);
    }

    const admin = await createAdmin();
    const dashboard = await request(app).get('/api/admin/dashboard').set('Cookie', admin.cookie);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.counts).toMatchObject({ totalUsers: 1, students: 1, freshers: 0, experienced: 0 });
  });

  test('provides live dashboard, user, application, and analytics data without exposing private application fields', async () => {
    const student = await createAccount('student@example.com', 'Student', {
      school: 'North College',
      degree: 'Computer Science',
    });
    await request(app).put('/api/profile').set('Cookie', student.cookie)
      .send({ profile: { cgpa: 8.2, skills: 'JavaScript, React' } });
    await createAccount('fresher@example.com', 'Fresher');
    await createAccount('experienced@example.com', 'Experienced');
    const admin = await createAdmin();
    const listingDoc = await request(app).post('/api/listings').set('Cookie', admin.cookie).send(listing());
    expect(listingDoc.status).toBe(201);
    const expiredListing = await request(app).post('/api/listings').set('Cookie', admin.cookie)
      .send(listing({ title: 'Closed Engineer', expired: true }));
    expect(expiredListing.status).toBe(201);
    const visibleListings = await request(app).get('/api/listings').set('Cookie', student.cookie);
    expect(visibleListings.body).toHaveLength(1);
    expect((await request(app).post('/api/saved-jobs').set('Cookie', student.cookie).send({ listingId: expiredListing.body._id })).status).toBe(404);

    const firstApplication = await request(app).post('/api/jobs').set('Cookie', student.cookie).send({
      company: 'Northstar',
      role: 'Platform Engineer',
      status: 'Shortlisted',
      notes: 'Private candidate note',
      link: 'https://private.example.com/application',
    });
    expect(firstApplication.status).toBe(201);
    await request(app).post('/api/jobs').set('Cookie', student.cookie).send({
      company: 'Northstar',
      role: 'Platform Engineer',
      status: 'Rejected',
    });

    const dashboard = await request(app).get('/api/admin/dashboard').set('Cookie', admin.cookie);
    expect(dashboard.body.counts).toMatchObject({
      totalUsers: 3,
      students: 1,
      freshers: 1,
      experienced: 1,
      totalListings: 2,
      activeJobs: 1,
      expiredJobs: 1,
      totalApplications: 2,
    });
    expect((await request(app).get('/api/listings/admin?state=active').set('Cookie', admin.cookie)).body.items).toHaveLength(1);
    expect((await request(app).get('/api/listings/admin?state=expired').set('Cookie', admin.cookie)).body.items).toHaveLength(1);
    expect((await request(app).get('/api/listings/admin?jobType=invalid').set('Cookie', admin.cookie)).status).toBe(400);
    expect(dashboard.body.recentUsers[0].email).toBeUndefined();
    expect(dashboard.body.monthlyApplications).toHaveLength(12);
    expect(dashboard.body.activities.length).toBeGreaterThan(0);

    const users = await request(app).get('/api/admin/users?careerStage=Student').set('Cookie', admin.cookie);
    expect(users.body.items).toHaveLength(1);
    expect(users.body.items[0]).toMatchObject({ name: 'student', applicationCount: 2 });
    const details = await request(app).get(`/api/admin/users/${student.user.id}`).set('Cookie', admin.cookie);
    expect(details.body).toMatchObject({
      education: { school: 'North College', degree: 'Computer Science', cgpa: 8.2 },
      skills: 'JavaScript, React',
      totalApplications: 2,
    });
    expect(JSON.stringify(details.body)).not.toContain('storageName');
    expect(JSON.stringify(details.body)).not.toContain('Private candidate note');

    const applications = await request(app).get('/api/admin/applications?status=Shortlisted').set('Cookie', admin.cookie);
    expect(applications.body.total).toBe(1);
    expect(applications.body.items[0]).toMatchObject({ company: 'Northstar', role: 'Platform Engineer', status: 'Shortlisted' });
    expect(applications.body.items[0].owner).toBeUndefined();
    expect(applications.body.items[0].link).toBeUndefined();
    expect(applications.body.items[0].notes).toBeUndefined();
    expect((await request(app).put(`/api/admin/applications/${firstApplication.body._id}`).set('Cookie', admin.cookie).send({ status: 'Selected' })).status).toBe(404);
    expect((await Job.findById(firstApplication.body._id)).status).toBe('Shortlisted');

    const analytics = await request(app).get('/api/admin/analytics').set('Cookie', admin.cookie);
    expect(analytics.body).toMatchObject({ totalUsers: 3, totalJobs: 2, totalApplications: 2 });
    expect(analytics.body.applicationStatusDistribution).toEqual(expect.arrayContaining([
      { status: 'Shortlisted', count: 1 },
      { status: 'Rejected', count: 1 },
    ]));
    expect(analytics.body.mostAppliedJobs[0]).toMatchObject({ company: 'Northstar', role: 'Platform Engineer', applications: 2 });
  });

  test('supports company and category CRUD and retains links to associated jobs', async () => {
    const admin = await createAdmin();
    const user = await createAccount('candidate@example.com');
    expect((await request(app).post('/api/admin/companies').set('Cookie', user.cookie).send({ name: 'Denied Company' })).status).toBe(403);

    const company = await request(app)
      .post('/api/admin/companies')
      .set('Cookie', admin.cookie)
      .send({ name: 'Northstar', website: 'https://northstar.example', industry: 'Technology', location: 'Remote' });
    expect(company.status).toBe(201);
    expect((await request(app).post('/api/admin/companies').set('Cookie', admin.cookie).send({ name: 'NORTHSTAR' })).status).toBe(409);

    const category = await request(app)
      .post('/api/admin/categories')
      .set('Cookie', admin.cookie)
      .send({ name: 'Software Development', description: 'Engineering roles' });
    expect(category.status).toBe(201);

    const createdListing = await request(app)
      .post('/api/listings')
      .set('Cookie', admin.cookie)
      .send(listing({ companyId: company.body._id, categoryId: category.body._id }));
    expect(createdListing.status).toBe(201);
    expect(createdListing.body.company).toBe('Northstar');
    expect(createdListing.body.category).toBe('Software Development');

    const companies = await request(app).get('/api/admin/companies').set('Cookie', admin.cookie);
    expect(companies.body[0].jobs).toHaveLength(1);
    const categories = await request(app).get('/api/admin/categories').set('Cookie', admin.cookie);
    expect(categories.body[0].jobCount).toBe(1);
    expect(categories.body[0].jobs[0].title).toBe('Platform Engineer');

    await request(app).put(`/api/admin/companies/${company.body._id}`).set('Cookie', admin.cookie).send({ name: 'Northstar Labs' });
    await request(app).put(`/api/admin/categories/${category.body._id}`).set('Cookie', admin.cookie).send({ name: 'Cloud Engineering' });
    const updatedListing = await request(app).get('/api/listings/admin').set('Cookie', admin.cookie);
    expect(updatedListing.body.items[0]).toMatchObject({ company: 'Northstar Labs', category: 'Cloud Engineering' });
    expect((await request(app).delete(`/api/admin/companies/${company.body._id}`).set('Cookie', admin.cookie)).status).toBe(409);
    expect((await request(app).delete(`/api/admin/categories/${category.body._id}`).set('Cookie', admin.cookie)).status).toBe(409);

    const application = await request(app).post(`/api/listings/${createdListing.body._id}/apply`).set('Cookie', user.cookie);
    expect(application.status).toBe(201);
    const removed = await request(app).delete(`/api/listings/${createdListing.body._id}/permanent`).set('Cookie', admin.cookie);
    expect(removed.status).toBe(200);
    const retainedApplication = await Job.findOne({ owner: user.user.id });
    expect(retainedApplication).toMatchObject({ role: 'Platform Engineer', company: 'Northstar Labs', sourceListing: null });
    expect((await request(app).delete(`/api/admin/companies/${company.body._id}`).set('Cookie', admin.cookie)).status).toBe(200);
    expect((await request(app).delete(`/api/admin/categories/${category.body._id}`).set('Cookie', admin.cookie)).status).toBe(200);
  });

  test('deactivates sessions, deletes only job-seeker accounts, and secures admin settings', async () => {
    const user = await createAccount('managed@example.com');
    const admin = await createAdmin();
    const application = await request(app).post('/api/jobs').set('Cookie', user.cookie).send({
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
    });
    expect(application.status).toBe(201);

    const deactivated = await request(app)
      .patch(`/api/admin/users/${user.user.id}/status`)
      .set('Cookie', admin.cookie)
      .send({ active: false });
    expect(deactivated.body.active).toBe(false);
    expect((await request(app).get('/api/jobs').set('Cookie', user.cookie)).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ email: 'managed@example.com', password: 'securePass123' })).status).toBe(403);

    await request(app).patch(`/api/admin/users/${user.user.id}/status`).set('Cookie', admin.cookie).send({ active: true });
    expect((await request(app).get('/api/jobs').set('Cookie', user.cookie)).status).toBe(200);

    const settings = await request(app).put('/api/admin/settings').set('Cookie', admin.cookie).send({
      name: 'Admin Updated',
      email: 'admin-new@example.com',
      notificationPreferences: { inApp: false, email: true },
    });
    expect(settings.status).toBe(400);
    const updatedSettings = await request(app).put('/api/admin/settings').set('Cookie', admin.cookie).send({
      name: 'Admin Updated',
      email: 'admin-new@example.com',
      currentPassword: 'securePass123',
      notificationPreferences: { inApp: false, email: true },
    });
    expect(updatedSettings.status).toBe(200);
    expect(updatedSettings.body).toMatchObject({ email: 'admin-new@example.com', notificationPreferences: { inApp: false, email: true } });
    const changedPassword = await request(app).put('/api/admin/settings/password').set('Cookie', admin.cookie).send({
      currentPassword: 'securePass123',
      newPassword: 'adminPass456secure',
    });
    expect(changedPassword.status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({
      email: 'admin-new@example.com',
      password: 'adminPass456secure',
    })).body.user.role).toBe('admin');

    const deleted = await request(app).delete(`/api/admin/users/${user.user.id}`).set('Cookie', admin.cookie);
    expect(deleted.status).toBe(200);
    expect((await request(app).get('/api/admin/users').set('Cookie', admin.cookie)).body.items).toHaveLength(0);
    expect((await request(app).get('/api/admin/dashboard').set('Cookie', admin.cookie)).body.counts.totalApplications).toBe(0);
  });
});
