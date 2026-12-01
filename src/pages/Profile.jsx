import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import useAccountProfile from '../hooks/useAccountProfile';
import '../styles/account.css';
import '../styles/players.css';

export default function Profile() {
  const { user } = useAuth();
  return <AccountProfile key={user.uid} user={user} />;
}

function AccountProfile({ user }) {
  const { profile, status, error, retry, logoutError, signingOut, logout } = useAccountProfile(user);

  return <section className="account-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title="Profile" description="View your account information." />
    <div className="player-form account-panel">
      {profile && <dl className="account-details">
        <div><dt>Email</dt><dd>{profile.email}</dd></div>
        <div><dt>Account ID</dt><dd>{profile.uid}</dd></div>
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
  </section>;
}
