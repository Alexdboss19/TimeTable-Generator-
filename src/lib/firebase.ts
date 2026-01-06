// src/lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Validate that all required Firebase config values are present
const missingConfig: string[] = [];
Object.entries(firebaseConfig).forEach(([key, value]) => {
  if (!value || value === `your_actual_${key}_here`) {
    missingConfig.push(key);
  }
});

if (missingConfig.length > 0) {
  console.error("Missing Firebase configuration values for:", missingConfig.join(", "));
  console.error("Please check your .env file and ensure all Firebase configuration values are set.");
  console.error("Refer to README.md for setup instructions.");
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();