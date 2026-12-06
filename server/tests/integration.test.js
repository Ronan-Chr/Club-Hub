// CH9 integration tests: the real routes, controllers, models and a real PostgreSQL database
// working together, start to finish. Nothing is faked here.
//
// They only run when TEST_DATABASE_URL points at an empty test database (GitHub Actions starts one).
// Without it they are skipped, so `npm test` still works on a computer with no database.
// NEVER point TEST_DATABASE_URL at the real Render database: these tests wipe every table first.
const fs = require('fs');
const path = require('path');

const TEST_DB = process.env.TEST_DATABASE_URL;

// Safety check: refuse to wipe the live Render database by accident
if (TEST_DB && TEST_DB.includes('render.com')) {
  throw new Error('TEST_DATABASE_URL points at Render. Use an empty local test database instead.');
}
const describeIfDb = TEST_DB ? describe : describe.skip;

let request;
let app;
let pool;

if (TEST_DB) {
  // Point the app at the test database before it loads
  process.env.DATABASE_URL = TEST_DB;
  process.env.JWT_SECRET = 'integration-test-secret';
  request = require('supertest');
  app = require('../src/app');
  pool = require('../src/db/pool');
}

describeIfDb('Integration: full Club Hub flow against a real database', () => {
  // Saved between steps, since each test builds on the one before it
  let mayaToken;
  let jordanToken;
  let clubId;

  beforeAll(async () => {
    // Create the tables, then empty them so every run starts clean
    const schema = fs.readFileSync(path.join(__dirname, '..', 'src', 'db', 'schema.sql'), 'utf8');
    await pool.query(schema);
    await pool.query('TRUNCATE announcements, memberships, clubs, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await pool.end(); // close the connections so Jest can exit
  });

  test('health check reaches the database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });

  test('CH1: two students sign up and get login tokens', async () => {
    const maya = await request(app).post('/api/auth/signup')
      .send({ name: 'Maya Patel', email: 'maya@test.edu', password: 'password123' });
    const jordan = await request(app).post('/api/auth/signup')
      .send({ name: 'Jordan Lee', email: 'jordan@test.edu', password: 'password456' });
    expect(maya.status).toBe(201);
    expect(jordan.status).toBe(201);
    mayaToken = maya.body.token;
    jordanToken = jordan.body.token;
  });

  test('CH1: the database UNIQUE rule blocks a second account with the same email', async () => {
    const res = await request(app).post('/api/auth/signup')
      .send({ name: 'Copy', email: 'maya@test.edu', password: 'password789' });
    expect(res.status).toBe(409);
  });

  test('CH1: the password is stored as a bcrypt hash, not plain text', async () => {
    const result = await pool.query("SELECT password_hash FROM users WHERE email = 'maya@test.edu'");
    expect(result.rows[0].password_hash).not.toBe('password123');
    expect(result.rows[0].password_hash).toMatch(/^\$2[aby]\$/); // bcrypt hashes start like this
  });

  test('CH1: log in works with the right password and fails with the wrong one', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'maya@test.edu', password: 'nope12345' });
    const right = await request(app).post('/api/auth/login').send({ email: 'maya@test.edu', password: 'password123' });
    expect(wrong.status).toBe(401);
    expect(right.status).toBe(200);
    expect(right.body.user.name).toBe('Maya Patel');
  });

  test('CH4: Maya creates a club and becomes its owner', async () => {
    const res = await request(app).post('/api/clubs').set('Authorization', `Bearer ${mayaToken}`)
      .send({ name: 'Computer Science Society', description: 'Hackathons and coding nights.' });
    expect(res.status).toBe(201);
    clubId = res.body.club.id;

    const role = await pool.query('SELECT role FROM memberships WHERE club_id = $1', [clubId]);
    expect(role.rows).toEqual([{ role: 'owner' }]);
  });

  test('CH4: the database UNIQUE rule blocks a second club with the same name', async () => {
    const res = await request(app).post('/api/clubs').set('Authorization', `Bearer ${jordanToken}`)
      .send({ name: 'Computer Science Society', description: 'Copy cat.' });
    expect(res.status).toBe(409);
  });

  test('CH2: the directory lists the club with 1 member', async () => {
    const res = await request(app).get('/api/clubs');
    expect(res.status).toBe(200);
    expect(res.body.clubs).toEqual([
      expect.objectContaining({ id: clubId, name: 'Computer Science Society', member_count: 1 }),
    ]);
  });

  test('CH3: Jordan joins, and the club page lists the owner first', async () => {
    const join = await request(app).post(`/api/clubs/${clubId}/join`).set('Authorization', `Bearer ${jordanToken}`);
    expect(join.status).toBe(201);

    const page = await request(app).get(`/api/clubs/${clubId}`);
    expect(page.body.club.members.map((m) => [m.name, m.role])).toEqual([
      ['Maya Patel', 'owner'],
      ['Jordan Lee', 'member'],
    ]);

    const mine = await request(app).get('/api/me/clubs').set('Authorization', `Bearer ${jordanToken}`);
    expect(mine.body.clubIds).toEqual([clubId]);
  });

  test('CH3: the composite primary key blocks joining the same club twice', async () => {
    const res = await request(app).post(`/api/clubs/${clubId}/join`).set('Authorization', `Bearer ${jordanToken}`);
    expect(res.status).toBe(409);
  });

  test('CH3: joining a club that does not exist returns 404 (foreign key check)', async () => {
    const res = await request(app).post('/api/clubs/9999/join').set('Authorization', `Bearer ${jordanToken}`);
    expect(res.status).toBe(404);
  });

  test('CH7: a regular member cannot post, the owner can, and everyone can read it', async () => {
    const blocked = await request(app).post(`/api/clubs/${clubId}/announcements`)
      .set('Authorization', `Bearer ${jordanToken}`).send({ body: 'Free pizza!' });
    expect(blocked.status).toBe(403);

    const posted = await request(app).post(`/api/clubs/${clubId}/announcements`)
      .set('Authorization', `Bearer ${mayaToken}`).send({ body: 'First meeting Thursday at 6 PM.' });
    expect(posted.status).toBe(201);

    const list = await request(app).get(`/api/clubs/${clubId}/announcements`);
    expect(list.body.announcements).toEqual([
      expect.objectContaining({ body: 'First meeting Thursday at 6 PM.', author: 'Maya Patel' }),
    ]);
  });

  test('CH3: Jordan leaves, but the owner is not allowed to leave', async () => {
    const leave = await request(app).post(`/api/clubs/${clubId}/leave`).set('Authorization', `Bearer ${jordanToken}`);
    const ownerLeave = await request(app).post(`/api/clubs/${clubId}/leave`).set('Authorization', `Bearer ${mayaToken}`);
    expect(leave.status).toBe(200);
    expect(ownerLeave.status).toBe(400);

    const directory = await request(app).get('/api/clubs');
    expect(directory.body.clubs[0].member_count).toBe(1);
  });
});
