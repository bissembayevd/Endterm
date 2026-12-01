import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useRosters } from '../hooks/useRosters';
import { rosterAddProblem } from '../services/rosters';
import { ROSTER_CAPACITY } from '../utils/rosterStats';
import '../styles/rosters.css';

// Custom business operation: assign a player (primary entity) to one of the user's rosters (secondary entity).
export default function AddToRoster({ playerId }) {
  const { user } = useAuth();
  return user && <RosterPicker key={user.uid} user={user} playerId={playerId} />;
}

function RosterPicker({ user, playerId }) {
  const [open, setOpen] = useState(false);
  return <section className="player-team-section" aria-label="Add to Roster">
    <button className="button roster-picker-toggle" type="button" aria-expanded={open} aria-controls="roster-picker"
      onClick={() => setOpen((value) => !value)}>Add to Roster</button>
    {open && <RosterPickerForm user={user} playerId={playerId} />}
  </section>;
}

function RosterPickerForm({ user, playerId }) {
  const { status, rosters, error, retry, addPlayer } = useRosters(user);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const available = rosters?.filter((roster) => !rosterAddProblem(roster, playerId)) ?? [];

  async function add(event) {
    event.preventDefault();
    const rosterId = new FormData(event.currentTarget).get('roster');
    if (!rosterId) {
      setFeedback({ message: 'Choose a roster first.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const roster = await addPlayer(rosterId, playerId);
      setFeedback({ message: `Added to ${roster.name} (${roster.members.length}/${ROSTER_CAPACITY}).`, rosterId });
    } catch (failure) {
      setFeedback({ message: failure.message || 'Unable to add this player.' });
    } finally {
      setSubmitting(false);
    }
  }

  return <div id="roster-picker" className="roster-picker">
    {status === 'loading' && <p role="status">Loading your rosters…</p>}
    {status === 'error' && <p role="alert">{error.message} <button className="directory-reset" type="button" onClick={retry}>Try again</button></p>}
    {status === 'success' && (rosters.length ? <form onSubmit={add} noValidate>
      <fieldset disabled={submitting || available.length === 0}>
        <div className="form-field"><label htmlFor="roster-choice">Choose a roster</label>
          <select id="roster-choice" name="roster" required defaultValue={available.length === 1 ? available[0].id : ''}>
            <option value="" disabled>Select a roster</option>
            {rosters.map((roster) => {
              // Rosters the player cannot join stay visible but disabled, with the reason.
              const problem = rosterAddProblem(roster, playerId);
              return <option key={roster.id} value={roster.id} disabled={Boolean(problem)}>
                {roster.name} ({roster.members.length}/{ROSTER_CAPACITY}){problem ? ` — ${problem}` : ''}
              </option>;
            })}
          </select>
        </div>
        <div className="player-form-actions"><button className="button" type="submit">{submitting ? 'Adding…' : 'Add player'}</button></div>
      </fieldset>
      {available.length === 0 && <p className="account-hint">This player is already on every roster, or your rosters are full.</p>}
    </form> : <Link className="text-link" to="/my-rosters">Create your first roster</Link>)}
    {feedback && <p className={`form-feedback ${feedback.rosterId ? 'form-success' : 'form-error'}`}
      role={feedback.rosterId ? 'status' : 'alert'}>{feedback.message}{feedback.rosterId &&
        <> <Link className="text-link" to={`/my-rosters/${feedback.rosterId}`}>View roster</Link></>}</p>}
  </div>;
}
