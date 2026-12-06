// CH7 tests: reading and posting club announcements (success and failure cases).
// The models are replaced with fakes, so these tests never touch the real database.
process.env.JWT_SECRET = 'test-secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/models/clubModel');
jest.mock('../src/models/announcementModel');
const clubModel = require('../src/models/clubModel');
const announcementModel = require('../src/models/announcementModel');
const app = require('../src/app');

// A valid login token for user #1
const auth = { Authorization: `Bearer ${jwt.sign({ userId: 1 }, 'test-secret')}` };
const post = { body: 'First meeting is Thursday at 6 PM in the library.' };

beforeEach(() => {
  jest.clearAllMocks();
  announcementModel.createAnnouncement.mockImplementation(async (clubId, authorId, body) => ({
    id: 1, body, created_at: '2026-12-06T18:00:00Z',
  }));
});

describe('GET /api/clubs/:id/announcements', () => {
  test('anyone can read a club\'s announcements', async () => {
    announcementModel.listAnnouncements.mockResolvedValue([{ id: 1, body: post.body, author: 'Ronan' }]);
    const res = await request(app).get('/api/clubs/1/announcements');
    expect(res.status).toBe(200);
    expect(res.body.announcements[0].author).toBe('Ronan');
  });

  test('returns 400 for an id that is not a number', async () => {
    const res = await request(app).get('/api/clubs/abc/announcements');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/clubs/:id/announcements', () => {
  test('the owner can post (201)', async () => {
    clubModel.getRole.mockResolvedValue('owner');
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send(post);
    expect(res.status).toBe(201);
    expect(announcementModel.createAnnouncement).toHaveBeenCalledWith(1, 1, post.body);
  });

  test('an officer can post (201)', async () => {
    clubModel.getRole.mockResolvedValue('officer');
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send(post);
    expect(res.status).toBe(201);
  });

  test('a regular member cannot post (403)', async () => {
    clubModel.getRole.mockResolvedValue('member');
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send(post);
    expect(res.status).toBe(403);
    expect(announcementModel.createAnnouncement).not.toHaveBeenCalled();
  });

  test('someone not in the club cannot post (403)', async () => {
    clubModel.getRole.mockResolvedValue(undefined);
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send(post);
    expect(res.status).toBe(403);
  });

  test('requires a login (401)', async () => {
    const res = await request(app).post('/api/clubs/1/announcements').send(post);
    expect(res.status).toBe(401);
  });

  test('rejects an empty announcement (400)', async () => {
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send({ body: '   ' });
    expect(res.status).toBe(400);
  });

  test('rejects an announcement over 1000 characters (400)', async () => {
    const res = await request(app).post('/api/clubs/1/announcements').set(auth).send({ body: 'x'.repeat(1001) });
    expect(res.status).toBe(400);
  });
});
