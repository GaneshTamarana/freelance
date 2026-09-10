import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, Messaging } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Validate required config
const isFirebaseConfigured =
  !!firebaseConfig.apiKey &&
  !!firebaseConfig.projectId &&
  !!firebaseConfig.messagingSenderId &&
  !!firebaseConfig.appId;

// Initialize Firebase app (singleton pattern)
const app = isFirebaseConfigured
  ? getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApp()
  : null;

/**
 * Get Firebase Messaging instance.
 * Only call in browser environment with a valid Firebase config.
 */
export function getFirebaseMessaging(): Messaging | null {
  if (!isFirebaseConfigured || !app) return null;
  if (typeof window === 'undefined') return null;

  try {
    return getMessaging(app);
  } catch (error) {
    console.error('[Firebase] Failed to get messaging instance:', error);
    return null;
  }
}

export { isFirebaseConfigured };
export default app;
