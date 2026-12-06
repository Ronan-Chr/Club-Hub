// Club page for CH2, CH3 and CH7: description, member list, Join / Leave button and announcements.
import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';

function ClubPage({ clubId, user, onBack, onLogin }) {
  const [club, setClub] = useState(null);
  const [error, setError] = useState('');
  const [announcements, setAnnouncements] = useState([]);
  const [newPost, setNewPost] = useState('');

  // Load (or reload) the club and its members
  function loadClub() {
    api.get(`/clubs/${clubId}`)
      .then((response) => setClub(response.data.club))
      .catch((err) => setError(getErrorMessage(err))); // e.g. "Club not found."
  }

  // CH7: load the club's announcements (newest first)
  function loadAnnouncements() {
    api.get(`/clubs/${clubId}/announcements`)
      .then((response) => setAnnouncements(response.data.announcements))
      .catch((err) => setError(getErrorMessage(err)));
  }

  useEffect(() => {
    loadClub();
    loadAnnouncements();
  }, [clubId]);

  // CH7: post an announcement, then reload the list so it shows up right away
  async function handlePost(event) {
    event.preventDefault();
    setError('');
    try {
      await api.post(`/clubs/${clubId}/announcements`, { body: newPost });
      setNewPost('');
      loadAnnouncements();
    } catch (err) {
      setError(getErrorMessage(err)); // e.g. "Only club owners and officers can post announcements."
    }
  }

  // CH3: join or leave, then reload so the member list updates right away
  async function handleJoinOrLeave(action) {
    setError('');
    try {
      await api.post(`/clubs/${clubId}/${action}`);
      loadClub();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // Am I in this club, and with what role?
  const me = user && club ? club.members.find((member) => member.id === user.id) : null;
  const canPost = me && (me.role === 'owner' || me.role === 'officer');

  return (
    <section className="home">
      <a href="#" className="switch_link" onClick={onBack}>← Back to directory</a>

      {!club && !error && <p>Loading...</p>}

      {club && (
        <>
          <h1>{club.name}</h1>
          <p>{club.description}</p>

          {!user && <button className="button join_button" onClick={onLogin}>Log in to join</button>}
          {user && !me && <button className="button join_button" onClick={() => handleJoinOrLeave('join')}>Join club</button>}
          {me && me.role === 'owner' && <p className="success">You own this club.</p>}
          {me && me.role !== 'owner' && <button className="button join_button" onClick={() => handleJoinOrLeave('leave')}>Leave club</button>}

          <h3>Announcements</h3>
          {canPost && (
            <form className="auth_form" onSubmit={handlePost}>
              <textarea
                placeholder="Post an announcement to your members"
                rows="3"
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
              />
              <button type="submit" className="button">Post announcement</button>
            </form>
          )}
          {announcements.length === 0 && <p className="member_count">No announcements yet.</p>}
          {announcements.map((post) => (
            <article className="announcement" key={post.id}>
              <p>{post.body}</p>
              <p className="member_count">
                {post.author} · {new Date(post.created_at).toLocaleString()}
              </p>
            </article>
          ))}

          <h3>Members ({club.members.length})</h3>
          <ul className="member_list">
            {club.members.map((member) => (
              <li key={member.id}>
                {member.name}
                {member.role !== 'member' && <span className="role"> {member.role}</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  );
}

export default ClubPage;
