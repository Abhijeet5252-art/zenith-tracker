import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';

// Initialize Firebase SDK
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfigJson);
  } else {
    app = getApp();
  }

  auth = getAuth(app);

  // Use custom firestoreDatabaseId if configured in project metadata
  const customDbId = (firebaseConfigJson as any).firestoreDatabaseId;
  if (customDbId && customDbId !== '(default)') {
    db = getFirestore(app, customDbId);
  } else {
    db = getFirestore(app);
  }
} catch (error) {
  console.warn('Firebase initialization notice:', error);
  // Fallback app initialization
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfigJson);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
