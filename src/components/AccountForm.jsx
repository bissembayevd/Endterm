import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from './PageHeader';
import '../styles/account.css';
import '../styles/players.css';

const passwordHint = 'Use at least 8 characters, including a number and a special character.';
const errorMessages = {
  'auth/email-already-in-use': 'An account already uses this email. Try logging in.',
  'auth/invalid-credential': 'The email or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/user-not-found': 'The email or password is incorrect.',
  'auth/wrong-password': 'The email or password is incorrect.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/weak-password': passwordHint,
  'auth/password-does-not-meet-requirements': 'The password does not meet the account security requirements.',
  'auth/network-request-failed': 'Could not reach the account service. Check your connection and try again.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/operation-not-allowed': 'Email and password sign-in is unavailable.',
};

export default function AccountForm({ signUp = false }) {
  const { user, loading, failed, actions } = useAuth();
  const location = useLocation();
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const title = signUp ? 'Sign Up' : 'Login';

  async function submit(event) {
    event.preventDefault();
    const { email, password, confirmation } = event.currentTarget.elements;
    const problems = {};
    setError('');
    if (!email.validity.valid) problems.email = 'Enter a valid email address.';
    if (!password.value) problems.password = 'Enter your password.';
    else if (signUp && (password.value.length < 8 || !/\d/.test(password.value) || !/[^\p{L}\p{N}\s]/u.test(password.value))) {
      problems.password = passwordHint;
    }
    if (signUp && (!confirmation.value || confirmation.value !== password.value)) {
      problems.confirmation = 'Enter the same password again.';
    }
    setErrors(problems);
    if (Object.keys(problems).length) return;

    setSubmitting(true);
    try {
      await (signUp ? actions.register : actions.login)(email.value.trim(), password.value);
    } catch (failure) {
      setError(errorMessages[failure.code] || 'Could not complete your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // After sign-in, go back to the protected page that sent the user here (or to the profile).
  if (user) return <Navigate to={location.state?.from ?? '/profile'} replace />;
  const unavailable = !actions || failed;
  const fields = [
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
    { name: 'password', label: 'Password', type: 'password', autoComplete: signUp ? 'new-password' : 'current-password' },
  ];
  if (signUp) fields.push({ name: 'confirmation', label: 'Confirm password', type: 'password', autoComplete: 'new-password' });

  return <section className="account-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title={title}
      description={signUp ? 'Create an account to access your profile.' : 'Sign in to access your profile.'} />
    <form className="player-form account-panel" onSubmit={submit} noValidate aria-busy={loading || submitting}>
      {unavailable && <p className="form-feedback form-error" role="alert">The account service is unavailable.</p>}
      {error && <p className="form-feedback form-error" role="alert">{error}</p>}
      <fieldset disabled={loading || submitting || unavailable}>
        <div className="account-fields">
          {fields.map(({ name, label, ...props }) => {
            const hint = signUp && name === 'password' ? 'account-password-hint' : undefined;
            const errorId = errors[name] ? `account-${name}-error` : undefined;
            return <div className="form-field" key={name}>
              <label htmlFor={`account-${name}`}>{label}</label>
              <input {...props} id={`account-${name}`} name={name} required
                aria-invalid={Boolean(errors[name])} aria-describedby={[hint, errorId].filter(Boolean).join(' ') || undefined} />
              {hint && <p className="account-hint" id={hint}>{passwordHint}</p>}
              {errors[name] && <p className="field-error" id={errorId} role="alert">{errors[name]}</p>}
            </div>;
          })}
        </div>
        <div className="player-form-actions">
          <button className="button" type="submit">
            {submitting ? (signUp ? 'Creating account…' : 'Signing in…') : title}
          </button>
        </div>
      </fieldset>
      {loading && <p className="account-hint" role="status">Restoring your session…</p>}
      <p className="account-switch">
        {signUp ? 'Already have an account? ' : 'New to CS2 Arena? '}
        <Link to={signUp ? '/login' : '/sign-up'} state={location.state}>{signUp ? 'Login' : 'Sign Up'}</Link>
      </p>
    </form>
  </section>;
}
