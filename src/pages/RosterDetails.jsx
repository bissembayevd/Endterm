import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import RosterForm from '../components/RosterForm';
import { useRoster } from '../hooks/useRosters';
import { ROSTER_CAPACITY } from '../utils/rosterStats';
import '../styles/players.css';
import '../styles/rosters.css';

export default function RosterDetails() {
  const { rosterId } = useParams();
  // A keyed child resets local state (edit mode, feedback) when the route ID changes.
  return <RosterPage key={rosterId} rosterId={rosterId} />;
}

function RosterPage({ rosterId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, roster, error, retry, update, removePlayer, remove } = useRoster(user, rosterId);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState(false);
  // A message passed by the page that sent us here (for example "Roster created").
  const [feedback, setFeedback] = useState(location.state?.feedback ? { message: location.state.feedback } : null);
  const missing = error?.code === 'ROSTER_NOT_FOUND' || error?.code === 'INVALID_ID';

  async function save(values) {
    await update(values);
    setEditing(false);
    setFeedback({ message: 'Roster updated.' });
  }

  async function run(action, successMessage) {
    setPending(true);
    setFeedback(null);
    try {
      await action();
      if (successMessage) setFeedback({ message: successMessage });
    } catch (failure) {
      setFeedback({ message: failure.message || 'Could not update this roster.', error: true });
    } finally {
      setPending(false);
    }
  }

  const removeMember = (player) => run(() => removePlayer(player.id), `${player.nickname} removed.`);
  const deleteRoster = () => run(async () => {
    await remove();
    navigate('/my-rosters', { replace: true, state: { feedback: `Roster “${roster.name}” deleted.` } });
  });

  return <div className="rosters-page">
    <Link className="back-link" to="/my-rosters">← My Rosters</Link>
    {status === 'loading' && <p role="status">Loading roster…</p>}
    {status === 'error' && <RequestState error failure={error} title={missing ? 'Roster not found' : 'Unable to load roster'}
      message={error.message} onRetry={missing ? undefined : retry} />}
    {feedback && <p className={`form-feedback ${feedback.error ? 'form-error' : 'form-success'}`}
      role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
    {roster && <>
      <PageHeader eyebrow="MY ROSTERS" title={roster.name} description={roster.description} />
      {editing ? <RosterForm roster={roster} onSave={save} onCancel={() => setEditing(false)} /> : (
        <section className="player-form roster-panel">
          <div className="roster-heading">
            <h2>Players</h2>
            <strong aria-label={`${roster.members.length} of ${ROSTER_CAPACITY} players`}>{roster.members.length}/{ROSTER_CAPACITY}</strong>
          </div>
          {roster.members.length ? (
            <ul className="roster-list">
              {roster.members.map((player) => (
                <li key={player.id} className="roster-member">
                  <Link to={`/players/${player.id}`}><strong>{player.nickname}</strong><span>{player.role}</span></Link>
                  <button className="directory-reset" type="button" aria-label={`Remove ${player.nickname}`} disabled={pending}
                    onClick={() => removeMember(player)}>Remove</button>
                </li>
              ))}
            </ul>
          ) : <p>Add players from their <Link className="text-link" to="/players">player profiles</Link>.</p>}
          <div className="player-form-actions">
            {confirmDelete ? <>
              <button className="button" type="button" disabled={pending} onClick={deleteRoster}>Confirm deletion</button>
              <button className="directory-reset" type="button" disabled={pending} onClick={() => setConfirmDelete(false)}>Cancel</button>
            </> : <>
              <button className="button" type="button" disabled={pending} onClick={() => { setFeedback(null); setEditing(true); }}>Edit roster</button>
              <button className="directory-reset" type="button" disabled={pending} onClick={() => setConfirmDelete(true)}>Delete roster</button>
            </>}
          </div>
        </section>
      )}
    </>}
  </div>;
}
