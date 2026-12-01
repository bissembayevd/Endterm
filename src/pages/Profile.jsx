import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import DateLabel from '../components/DateLabel';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import useAccountProfile from '../hooks/useAccountProfile';
import { useRosters } from '../hooks/useRosters';
import { ROSTER_CAPACITY, summarizeRosters } from '../utils/rosterStats';
import '../styles/account.css';
import '../styles/players.css';
import '../styles/rosters.css';

export default function Profile() {
  const { user } = useAuth();
  return <AccountProfile key={user.uid} user={user} />;
}

function AccountProfile({ user }) {
  const { profile, status, error, retry, logoutError, signingOut, logout } = useAccountProfile(user);
  const { creationTime, lastSignInTime } = user.metadata ?? {};

  return <section className="account-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title="Profile" description="Your account information and roster activity." />
    <div className="player-form account-panel">
      <h2 className="account-section-title">Account</h2>
      {profile && <dl className="account-details">
        <div><dt>Email</dt><dd>{profile.email}</dd></div>
        <div><dt>Account ID</dt><dd>{profile.uid}</dd></div>
        {creationTime && <div><dt>Member since</dt><dd><DateLabel value={creationTime} /></dd></div>}
        {lastSignInTime && <div><dt>Last sign-in</dt><dd><DateLabel value={lastSignInTime} includeTime /></dd></div>}
      </dl>}
      {status === 'error' && <RequestState error failure={error} title="Unable to load profile" message={error.message} onRetry={retry} />}
      {status === 'loading' && <p role="status">Loading your profile…</p>}
      {logoutError && <p className="form-feedback form-error" role="alert">{logoutError}</p>}
      <div className="player-form-actions">
        <Link className="button" to="/my-rosters">My Rosters</Link>
        <button className="button" type="button" onClick={logout} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Log out'}
        </button>
      </div>
    </div>
    <RosterActivity user={user} />
  </section>;
}

// Personal activity: what this user has built with their private rosters.
function RosterActivity({ user }) {
  const { status, rosters, error, retry } = useRosters(user);
  const stats = useMemo(() => (rosters ? summarizeRosters(rosters) : null), [rosters]);

  return <section className="player-form account-panel account-activity" aria-labelledby="profile-activity">
    <h2 id="profile-activity" className="account-section-title">Your activity</h2>
    {status === 'loading' && <p role="status">Loading your rosters…</p>}
    {status === 'error' && <RequestState error failure={error} title="Unable to load your rosters" message={error.message} onRetry={retry} />}
    {status === 'success' && <>
      <dl className="account-details">
        <div><dt>Rosters created</dt><dd>{stats.total}</dd></div>
        <div><dt>Players assigned</dt><dd>{stats.occupied}</dd></div>
        <div><dt>Full rosters</dt><dd>{stats.full}</dd></div>
      </dl>
      {rosters.length ? <ul className="roster-list">
        {rosters.slice(0, 5).map((roster) => <li key={roster.id}>
          <Link to={`/my-rosters/${roster.id}`}><strong>{roster.name}</strong><span>{roster.members.length}/{ROSTER_CAPACITY}</span></Link>
        </li>)}
      </ul> : <p>You haven’t created a roster yet. <Link className="text-link" to="/my-rosters">Create your first roster</Link></p>}
      {rosters.length > 5 && <Link className="text-link" to="/my-rosters">See all {rosters.length} rosters</Link>}
      <p className="account-hint"><Link className="text-link" to="/dashboard">Open your dashboard</Link></p>
    </>}
  </section>;
}
