// Announcement model (the "M" in MVC) for CH7. All the SQL for announcements lives here.
const pool = require('../db/pool');

// Save a new announcement and return it with the author's name
async function createAnnouncement(clubId, authorId, body) {
  const result = await pool.query(
    `INSERT INTO announcements (club_id, author_id, body)
     VALUES ($1, $2, $3)
     RETURNING id, body, created_at`,
    [clubId, authorId, body]
  );
  return result.rows[0];
}

// A club's announcements, newest first, with who posted each one
async function listAnnouncements(clubId) {
  const result = await pool.query(
    `SELECT a.id, a.body, a.created_at, u.name AS author
     FROM announcements a
     JOIN users u ON u.id = a.author_id
     WHERE a.club_id = $1
     ORDER BY a.created_at DESC, a.id DESC`,
    [clubId]
  );
  return result.rows;
}

module.exports = { createAnnouncement, listAnnouncements };
