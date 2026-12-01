import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import useApiResource from '../hooks/useApiResource';
import { addRosterMember, getRosters } from '../services/api';
import '../styles/rosters.css';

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
  const load = useCallback(async (options) => getRosters(await user.getIdToken(), options), [user]);
  const { status, data, error, retry } = useApiResource(load);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function add(event) {
    event.preventDefault();
    const rosterId = new FormData(event.currentTarget).get('roster');
    setSubmitting(true);
    setFeedback(null);
    try {
      const roster = await addRosterMember(rosterId, playerId, await user.getIdToken());
      setFeedback({ message: `Added to ${roster.name} (${roster.members.length}/5).`, rosterId });
      retry();
    } catch (failure) {
      setFeedback({ message: failure.message || 'Unable to add this player.' });
    } finally {
      setSubmitting(false);
    }
  }

  return <div id="roster-picker" className="roster-picker">
    {status === 'loading' && <p role="status">Loading your rosters…</p>}
    {status === 'error' && <p role="alert">{error.message} <button className="directory-reset" type="button" onClick={retry}>Try again</button></p>}
    {status === 'success' && (data.length ? <form onSubmit={add}>
      <fieldset disabled={submitting}>
        <div className="form-field"><label htmlFor="roster-choice">Choose a roster</label>
          <select id="roster-choice" name="roster" required defaultValue={data.length === 1 ? data[0].id : ''}>
            <option value="" disabled>Select a roster</option>
            {data.map((roster) => <option key={roster.id} value={roster.id}>{roster.name} ({roster.members.length}/5)</option>)}
          </select>
        </div>
        <div className="player-form-actions"><button className="button" type="submit">{submitting ? 'Adding…' : 'Add player'}</button></div>
      </fieldset>
    </form> : <Link className="text-link" to="/my-rosters">Create your first roster</Link>)}
    {feedback && <p className={`form-feedback ${feedback.rosterId ? 'form-success' : 'form-error'}`}
      role={feedback.rosterId ? 'status' : 'alert'}>{feedback.message}{feedback.rosterId &&
        <> <Link className="text-link" to={`/my-rosters/${feedback.rosterId}`}>View roster</Link></>}</p>}
  </div>;
}
