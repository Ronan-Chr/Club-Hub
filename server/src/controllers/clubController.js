// Club controller (the "C" in MVC) for the club stories (CH2-CH4).
const clubModel = require('../models/clubModel');
const announcementModel = require('../models/announcementModel');

const MAX_NAME = 100;
const MAX_DESCRIPTION = 500;
const MAX_ANNOUNCEMENT = 1000;

// CH7: only these roles can post announcements (the "officer role check" from the plan)
const CAN_POST = ['owner', 'officer'];

// Read a field from the request body as text (protects against numbers, objects, etc.)
function text(value) {
  return typeof value === 'string' ? value : '';
}

// Turn the :id in the URL into a club id, or null if it isn't a positive whole number
function clubIdFrom(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// POST /api/clubs  (CH4: create a club, needs a login token)
async function create(req, res) {
  const name = text(req.body.name).trim();
  const description = text(req.body.description).trim();

  if (!name || !description) {
    return res.status(400).json({ error: 'A club needs a name and a description.' });
  }
  if (name.length > MAX_NAME || description.length > MAX_DESCRIPTION) {
    return res.status(400).json({ error: `Name must be under ${MAX_NAME} characters and description under ${MAX_DESCRIPTION}.` });
  }

  try {
    const club = await clubModel.createClubWithOwner(name, description, req.userId);
    res.status(201).json({ club });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A club with that name already exists.' });
    }
    throw err;
  }
}

// GET /api/clubs  (CH2: the club directory, anyone can browse)
async function list(req, res) {
  const clubs = await clubModel.listClubs();
  res.json({ clubs });
}

// GET /api/clubs/:id  (CH2: one club's page with its members)
async function get(req, res) {
  const id = clubIdFrom(req);
  if (!id) {
    return res.status(400).json({ error: 'That is not a valid club id.' });
  }

  const club = await clubModel.getClub(id);
  if (!club) {
    return res.status(404).json({ error: 'Club not found.' });
  }
  res.json({ club });
}

// POST /api/clubs/:id/join  (CH3: join a club, needs a login token)
async function join(req, res) {
  const id = clubIdFrom(req);
  if (!id) {
    return res.status(400).json({ error: 'That is not a valid club id.' });
  }

  try {
    await clubModel.joinClub(req.userId, id);
    res.status(201).json({ message: 'You joined the club.' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'You are already in this club.' });
    }
    if (err.code === '23503') { // the club id doesn't exist
      return res.status(404).json({ error: 'Club not found.' });
    }
    throw err;
  }
}

// POST /api/clubs/:id/leave  (CH3: leave a club, needs a login token)
async function leave(req, res) {
  const id = clubIdFrom(req);
  if (!id) {
    return res.status(400).json({ error: 'That is not a valid club id.' });
  }

  const role = await clubModel.getRole(req.userId, id);
  if (!role) {
    return res.status(404).json({ error: 'You are not in this club.' });
  }
  if (role === 'owner') {
    return res.status(400).json({ error: "The owner can't leave their own club." });
  }

  await clubModel.leaveClub(req.userId, id);
  res.json({ message: 'You left the club.' });
}

// GET /api/me/clubs  (CH3: ids of the clubs I'm in, needs a login token)
async function myClubs(req, res) {
  const clubIds = await clubModel.listMyClubIds(req.userId);
  res.json({ clubIds });
}

// GET /api/clubs/:id/announcements  (CH7: anyone can read a club's announcements)
async function listAnnouncements(req, res) {
  const id = clubIdFrom(req);
  if (!id) {
    return res.status(400).json({ error: 'That is not a valid club id.' });
  }

  const announcements = await announcementModel.listAnnouncements(id);
  res.json({ announcements });
}

// POST /api/clubs/:id/announcements  (CH7: owners and officers post, needs a login token)
async function postAnnouncement(req, res) {
  const id = clubIdFrom(req);
  if (!id) {
    return res.status(400).json({ error: 'That is not a valid club id.' });
  }

  const body = text(req.body.body).trim();
  if (!body) {
    return res.status(400).json({ error: 'An announcement cannot be empty.' });
  }
  if (body.length > MAX_ANNOUNCEMENT) {
    return res.status(400).json({ error: `Announcements must be under ${MAX_ANNOUNCEMENT} characters.` });
  }

  // Check the role in the database every time, so a regular member can't post by calling the API directly
  const role = await clubModel.getRole(req.userId, id);
  if (!CAN_POST.includes(role)) {
    return res.status(403).json({ error: 'Only club owners and officers can post announcements.' });
  }

  const announcement = await announcementModel.createAnnouncement(id, req.userId, body);
  res.status(201).json({ announcement });
}

module.exports = { create, list, get, join, leave, myClubs, listAnnouncements, postAnnouncement };
