import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfigJson from '../../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Firestore over the default database of project drova-92fc8.
// Force long polling: on networks whose proxy holds the WebChannel stream open without ever
// delivering data the SDK would otherwise go offline and serve stale cache. Long polling uses
// ordinary HTTP requests that such proxies pass through.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

// Initialize Firebase Auth
export const auth = getAuth(app);
