import { useCallback, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { getProfile } from '../services/api';
import useApiResource from './useApiResource';

export default function useAccountProfile(user) {
  const { actions } = useAuth();
  const load = useCallback(async (options) => getProfile(await user.getIdToken(), options), [user]);
  const { data: profile, status, error, retry } = useApiResource(load);
  const [logoutError, setLogoutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setLogoutError('');
    setSigningOut(true);
    try {
      await actions.logout();
    } catch {
      setLogoutError('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }

  return { profile, status, error, retry, logoutError, signingOut, logout };
}
