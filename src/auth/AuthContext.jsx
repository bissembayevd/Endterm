import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { auth, authActions, watchAuthState } from '../services/firebase';

const AuthContext = createContext(null);

// Global authentication state: the current Firebase user, a loading flag while the saved
// session is restored, and a failure flag if the auth service cannot be reached.
export function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, loading: Boolean(auth), failed: false });

  useEffect(() => {
    if (!auth) return;
    // The returned unsubscribe function is the cleanup, so the listener is removed on unmount.
    return watchAuthState(
      (user) => setSession({ user, loading: false, failed: false }),
      () => setSession({ user: null, loading: false, failed: true }),
    );
  }, []);

  // A new value object only when the session changes, so consumers do not re-render needlessly.
  const value = useMemo(() => ({ ...session, actions: authActions }), [session]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
