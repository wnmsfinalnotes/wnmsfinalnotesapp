// Konfigurasi Firebase WNMS: FINAL NOTES (wnms-b9e84)
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAloVifOoLZeFwJjewCpaYZ-HiQg-Fm4CM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "wnms-b9e84.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "wnms-b9e84",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "wnms-b9e84.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "609845280075",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:609845280075:web:626879f05d296507547cce",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-CV85CNYTRX"
};
