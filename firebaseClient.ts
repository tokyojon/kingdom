
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const getEnv = (key: string) => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) return process.env[key];
  if ((window as any).process?.env?.[key]) return (window as any).process.env[key];
  const nextKey = `NEXT_PUBLIC_${key}`;
  if (typeof process !== 'undefined' && process.env && process.env[nextKey]) return process.env[nextKey];
  return null;
};

const firebaseConfig = {
  apiKey: getEnv('FIREBASE_API_KEY') || 'placeholder',
  authDomain: getEnv('FIREBASE_AUTH_DOMAIN') || 'placeholder.firebaseapp.com',
  projectId: getEnv('FIREBASE_PROJECT_ID') || 'placeholder',
  storageBucket: getEnv('FIREBASE_STORAGE_BUCKET') || 'placeholder.appspot.com',
  messagingSenderId: getEnv('FIREBASE_MESSAGING_SENDER_ID') || 'placeholder',
  appId: getEnv('FIREBASE_APP_ID') || 'placeholder'
};

export const isFirebaseConfigured = 
  firebaseConfig.apiKey !== 'placeholder' && 
  firebaseConfig.projectId !== 'placeholder';

let app;
let auth: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
}

export { auth };
