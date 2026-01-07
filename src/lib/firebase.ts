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
  if (!value || value.toString().startsWith("your_actual_") || value.toString().trim() === "") {
    missingConfig.push(key);
  }
});

let app, auth, db, googleProvider;

// Only initialize Firebase if we have all required config values
if (missingConfig.length === 0) {
  try {
    // Initialize Firebase
    app = initializeApp(firebaseConfig);
    
    // Export Firebase services
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    
    console.log("Firebase initialized successfully");
  } catch (error) {
    console.error("Firebase initialization error:", error);
  }
} else {
  // Show a clear error message for missing configuration
  console.error("Missing Firebase configuration values for:", missingConfig.join(", "));
  console.error("Please check your .env file and ensure all Firebase configuration values are set.");
  console.error("Refer to README.md for setup instructions.");
  
  // Show a more user-friendly error in development
  if (import.meta.env.DEV) {
    console.error("\nTo fix this issue:");
    console.error("1. Create a Firebase project at https://console.firebase.google.com/");
    console.error("2. Copy your project's configuration values");
    console.error("3. Paste them in your .env file");
    console.error("4. Restart the development server");
  }
  
  // Export undefined services if config is missing
  auth = undefined;
  db = undefined;
  googleProvider = undefined;
}

export { auth, db, googleProvider };