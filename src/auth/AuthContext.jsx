import { createContext, useContext, useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth,
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function initializeAuth() {
  if (!Object.values(config).every(Boolean)) return null;
  const auth = getAuth(initializeApp(config));
  const emulator = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL;
  const localHosts = ['127.0.0.1', 'localhost', '[::1]'];
  if (emulator && config.projectId.startsWith('demo-') && localHosts.includes(window.location.hostname)
    && localHosts.includes(new URL(emulator).hostname)) {
    connectAuthEmulator(auth, emulator, { disableWarnings: true });
  }
  return auth;
}

const auth = initializeAuth();
const AuthContext = createContext(null);

const actions = auth && {
  register: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  login: (email, password) => signInWithEmailAndPassword(auth, email, password),
  logout: () => signOut(auth),
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, loading: Boolean(auth), failed: false });

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth,
      (user) => setSession({ user, loading: false, failed: false }),
      () => setSession({ user: null, loading: false, failed: true }),
    );
  }, []);

  return <AuthContext.Provider value={{ ...session, actions }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
