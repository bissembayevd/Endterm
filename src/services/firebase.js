// Firebase Authentication setup. UI code uses it only through AuthContext.
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth,
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';

// Public web-app configuration from .env (VITE_FIREBASE_*). It is not a secret, but it is
// kept out of the code so each environment (local, GitHub Pages) can use its own project.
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

/** Firebase Auth instance, or null when the VITE_FIREBASE_* variables are missing. */
export const auth = initializeAuth();

/** Account operations, or null when authentication is not configured. */
export const authActions = auth && {
  register: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  login: (email, password) => signInWithEmailAndPassword(auth, email, password),
  logout: () => signOut(auth),
};

/** Subscribes to sign-in / sign-out. Returns the unsubscribe function. */
export function watchAuthState(onUser, onError) {
  return onAuthStateChanged(auth, onUser, onError);
}
