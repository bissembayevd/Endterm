import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import useApiResource from '../hooks/useApiResource';
import { createRoster, deleteRoster, getRoster, getRosters, removeRosterMember, updateRoster } from '../services/api';
import { FILL_CATEGORIES, ROSTER_CAPACITY, rosterFill } from '../utils/rosterStats';
import '../styles/players.css';
import '../styles/rosters.css';

function RosterForm({ roster, onSave, onCancel }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    if (!name) {
      setError('Enter a roster name.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({ name, description: fields.get('description').trim() || null });
    } catch (failure) {
      setError(failure.message || 'Could not save your roster.');
    } finally {
      setSaving(false);
    }
  }

  return <form className="player-form roster-panel" onSubmit={submit} aria-busy={saving}>
    <fieldset disabled={saving}>
      <legend className="form-legend">{roster ? 'Edit roster' : 'Create a roster'}</legend>
      <div className="roster-fields">
        <div className="form-field">
          <label htmlFor="roster-name">Name</label>
          <input id="roster-name" name="name" defaultValue={roster?.name} maxLength={80} required />
        </div>
        <div className="form-field">
          <label htmlFor="roster-description">Description (optional)</label>
          <textarea id="roster-description" name="description" defaultValue={roster?.description ?? ''} maxLength={500} rows={3} />
        </div>
      </div>
      {error && <p className="form-feedback form-error" role="alert">{error}</p>}
      <div className="player-form-actions">
        <button className="button" type="submit">{saving ? 'Saving…' : roster ? 'Save changes' : 'Create roster'}</button>
        {onCancel && <button className="directory-reset" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </fieldset>
  </form>;
}

export function MyRosters() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const activeFilter = FILL_CATEGORIES.find(({ value }) => value === query.get('fill'))?.value;
  const load = useCallback(async (options) => getRosters(await user.getIdToken(), options), [user]);
  const { status, data, error, retry } = useApiResource(load);
  const filtered = activeFilter ? data?.filter((roster) => rosterFill(roster) === activeFilter) : data;

  async function create(values) {
    const roster = await createRoster(values, await user.getIdToken());
    navigate(`/my-rosters/${roster.id}`);
  }

  return <div className="rosters-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title="My Rosters" description="Build your own lineups from the player directory." />
    <div className="roster-layout">
      <section aria-label="Your rosters">
        <nav className="roster-filters" aria-label="Filter rosters by fill">
          <Link to="/my-rosters" aria-current={!activeFilter || undefined}>All</Link>
          {FILL_CATEGORIES.map(({ value, label }) => <Link key={value} to={`?fill=${value}`}
            aria-current={activeFilter === value || undefined}>{label}</Link>)}
        </nav>
        {status === 'loading' && <p role="status">Loading your rosters…</p>}
        {status === 'error' && <RequestState error title="Unable to load rosters" message={error.message} onRetry={retry} />}
        {status === 'success' && (filtered.length ? <ul className="roster-list">
          {filtered.map((roster) => <li key={roster.id}>
            <Link to={`/my-rosters/${roster.id}`}><strong>{roster.name}</strong><span>{roster.members.length}/{ROSTER_CAPACITY}</span></Link>
          </li>)}
        </ul> : <p>You haven’t created a roster yet.</p>)}
      </section>
      <RosterForm onSave={create} />
    </div>
  </div>;
}

export function RosterDetails() {
  const { rosterId } = useParams();
  return <RosterPage key={rosterId} rosterId={rosterId} />;
}

function RosterPage({ rosterId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(async (options) => getRoster(rosterId, await user.getIdToken(), options), [rosterId, user]);
  const { status, data: roster, error, retry } = useApiResource(load);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function edit(values) {
    await updateRoster(rosterId, values, await user.getIdToken());
    setEditing(false);
    setFeedback({ message: 'Roster updated.' });
    retry();
  }

  async function mutate(player) {
    setPending(true);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      if (player) {
        await removeRosterMember(rosterId, player.id, token);
        setFeedback({ message: `${player.nickname} removed.` });
        retry();
      } else {
        await deleteRoster(rosterId, token);
        navigate('/my-rosters', { replace: true });
      }
    } catch (failure) {
      setFeedback({ message: failure.message || 'Could not update this roster.', error: true });
    } finally {
      setPending(false);
    }
  }

  return <div className="rosters-page">
    <Link className="back-link" to="/my-rosters">← My Rosters</Link>
    {status === 'loading' && <p role="status">Loading roster…</p>}
    {status === 'error' && <RequestState error title="Unable to load roster" message={error.message} onRetry={retry} />}
    {feedback && <p className={`form-feedback ${feedback.error ? 'form-error' : 'form-success'}`}
      role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
    {roster && <>
      <PageHeader eyebrow="MY ROSTERS" title={roster.name} description={roster.description} />
      {editing ? <RosterForm roster={roster} onSave={edit} onCancel={() => setEditing(false)} /> : <section className="player-form roster-panel">
        <div className="roster-heading"><h2>Players</h2><strong aria-label={`${roster.members.length} of ${ROSTER_CAPACITY} players`}>{roster.members.length}/{ROSTER_CAPACITY}</strong></div>
        {roster.members.length ? <ul className="roster-list">
          {roster.members.map((player) => <li key={player.id} className="roster-member">
            <Link to={`/players/${player.id}`}><strong>{player.nickname}</strong><span>{player.role}</span></Link>
            <button className="directory-reset" type="button" aria-label={`Remove ${player.nickname}`} disabled={pending} onClick={() => mutate(player)}>Remove</button>
          </li>)}
        </ul> : <p>Add players from their <Link className="text-link" to="/free-agents">player profiles</Link>.</p>}
        <div className="player-form-actions">
          {confirmDelete ? <>
            <button className="button" type="button" disabled={pending} onClick={() => mutate(null)}>Confirm deletion</button>
            <button className="directory-reset" type="button" disabled={pending} onClick={() => setConfirmDelete(false)}>Cancel</button>
          </> : <>
            <button className="button" type="button" disabled={pending} onClick={() => { setFeedback(null); setEditing(true); }}>Edit roster</button>
            <button className="directory-reset" type="button" disabled={pending} onClick={() => setConfirmDelete(true)}>Delete roster</button>
          </>}
        </div>
      </section>}
    </>}
  </div>;
}
