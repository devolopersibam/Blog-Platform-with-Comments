import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  disableNetwork,
  enableNetwork,
} from 'firebase/firestore';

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
  auth = getAuth(app);
  db = alreadyInitialized
    ? getFirestore(app)
    : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });

  // Pause Firestore's WebChannel network retries while offline to prevent console error loops
  if (db && typeof window !== 'undefined') {
    const firestoreDb = db;
    let isNetworkPaused = false;

    const pauseFirestoreNetwork = () => {
      if (isNetworkPaused) return;
      isNetworkPaused = true;
      void disableNetwork(firestoreDb).catch(() => {});
    };

    const resumeFirestoreNetwork = () => {
      if (!isNetworkPaused) return;
      isNetworkPaused = false;
      void enableNetwork(firestoreDb).catch(() => {});
    };

    if (!window.navigator.onLine) {
      pauseFirestoreNetwork();
    }

    window.addEventListener('offline', pauseFirestoreNetwork);
    window.addEventListener('online', resumeFirestoreNetwork);
  }
}

export { app, auth, db };
