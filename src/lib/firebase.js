import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const useEmulators = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_USE_EMULATORS !== 'false';
const liveConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const isLiveConfigured = Object.values(liveConfig).every(Boolean);

// ローカル起動は demo プロジェクトのみ。明示的な設定がない限り実Firebaseへ接続しない。
const firebaseConfig = useEmulators
  ? {
      apiKey: 'demo-key',
      authDomain: 'demo-beyond-login.firebaseapp.com',
      projectId: 'demo-beyond-login',
      appId: 'demo-beyond-login-app',
    }
  : liveConfig;

export const isFirebaseConfigured = useEmulators || isLiveConfigured;
export const auth = isFirebaseConfigured ? getAuth(initializeApp(firebaseConfig)) : null;
export const db = isFirebaseConfigured ? getFirestore(auth.app) : null;

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
