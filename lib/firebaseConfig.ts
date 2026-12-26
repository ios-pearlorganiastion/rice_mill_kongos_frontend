// Public Firebase Web config (safe to ship to the browser; never add the service account key here).
// Defaults are the STAGING project. Production builds must set the NEXT_PUBLIC_FIREBASE_* variables.
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCOfFbMiNw_MTagGuOMPZcHkQrMLXT_2NY',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'ricemill-crm-staging.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ricemill-crm-staging',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'ricemill-crm-staging.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '682495595904',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:682495595904:web:2d8e0eec81601d276add65',
};

export const vapidKey =
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  'BPvnePtQt9q-ZH-5RMRg9CAL6mJajjen2dBzcXfT8K1F9DqItEyNyy3_QrirBJhZMj44Utv9NY6Ww3yjjfvsb6o';
