# Timetable Generator App

## Firebase Setup Instructions

Before running this application, you need to set up a Firebase project and configure the environment variables.

### 1. Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and follow the setup wizard
3. Once your project is created, click "Continue"

### 2. Configure Firebase Authentication

1. In the Firebase Console, go to "Authentication" > "Sign-in method"
2. Enable the following sign-in providers:
   - Email/Password
   - Google

### 3. Configure Firestore Database

1. In the Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Start in "Test mode" (for development only)
4. Choose a location and click "Enable"

### 4. Get Firebase Configuration

1. In the Firebase Console, click the gear icon next to "Project Overview" and select "Project settings"
2. Under "General" tab, scroll down to "Your apps"
3. Click the web icon (</>) to create a new web app
4. Register your app (give it a name like "Timetable Generator")
5. Copy the Firebase configuration values from the `firebaseConfig` object

### 5. Set Environment Variables

Create a `.env` file in the root of your project with the following variables:

```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Replace the placeholder values with your actual Firebase configuration values.

### 6. Install Dependencies and Run

```bash
npm install
npm run dev
```

## Available Scripts

- `npm run dev` - Starts the development server
- `npm run build` - Builds the app for production
- `npm run preview` - Previews the production build locally