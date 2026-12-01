import { useCallback } from 'react';
import { getProfile } from '../services/api';
import useApiResource from './useApiResource';
import useLogout from './useLogout';

// Profile data from the backend (/api/me checks the Firebase token on the server) plus sign-out.
export default function useAccountProfile(user) {
  const load = useCallback(async (options) => getProfile(await user.getIdToken(), options), [user]);
  const { data: profile, status, error, retry } = useApiResource(load);
  const { logout, signingOut, logoutError } = useLogout();

  return { profile, status, error, retry, logoutError, signingOut, logout };
}
