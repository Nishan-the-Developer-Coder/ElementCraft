/**
 * ElementCraft Firebase Configuration
 * -----------------------------------
 * Replace the placeholder strings below with your Firebase Web App credentials
 * from the Firebase Console (Project Settings -> General -> Your apps).
 *
 * Until real credentials are entered, ElementCraft automatically operates in
 * Guest / Offline Mode using browser localStorage so every feature works right away.
 */
export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};

/**
 * Returns true only when valid Firebase credentials have been provided.
 */
export function isFirebaseConfigured() {
  return (
    typeof firebaseConfig.apiKey === "string" &&
    firebaseConfig.apiKey.length > 10 &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    typeof firebaseConfig.projectId === "string" &&
    !firebaseConfig.projectId.startsWith("YOUR_")
  );
}
