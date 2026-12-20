import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth, Auth } from 'firebase/auth';
import { initializeFirestore, getFirestore, Firestore } from 'firebase/firestore';
import { RECAPTCHA_SITE_KEY } from './recaptcha';

const firebaseConfig = {
  apiKey: import.meta.env.FIREBASE_API_KEY || '',
  authDomain: import.meta.env.FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.FIREBASE_APP_ID || '',
};

const isValidValue = (val: string, placeholder: string): boolean =>
  typeof val === 'string' && val.trim() !== '' && !val.includes(placeholder);

export const isFirebaseConfigured = (): boolean => {
  return (
    isValidValue(firebaseConfig.apiKey, 'your-firebase-api-key') &&
    isValidValue(firebaseConfig.authDomain, 'your-project-id') &&
    isValidValue(firebaseConfig.projectId, 'your-project-id') &&
    isValidValue(firebaseConfig.appId, 'your-firebase-app-id')
  );
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured()) {
  const alreadyInitialized = getApps().length > 0;
  app = alreadyInitialized ? getApp() : initializeApp(firebaseConfig);
  if (typeof window !== 'undefined' && RECAPTCHA_SITE_KEY) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // Ignore duplicate App Check initialization during HMR
    }
  }
  auth = getAuth(app);
  db = alreadyInitialized
    ? getFirestore(app)
    : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
}

export { app, auth, db };
