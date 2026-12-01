import { useCallback, useState } from 'react';
import { useAuth } from '../auth/AuthContext';

// Sign-out with pending and error state, shared by the navbar and the profile page.
export default function useLogout() {
  const { actions } = useAuth();
  const [logoutError, setLogoutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const logout = useCallback(async () => {
    setLogoutError('');
    setSigningOut(true);
    try {
      await actions.logout();
      // On success the component is replaced (protected pages redirect), so no state reset is needed.
    } catch {
      setLogoutError('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }, [actions]);

  return { logout, signingOut, logoutError };
}
