// =========================================================================
// הגדרות חיבור Firebase ורשימת מנהלים מורשים לעריכת האתר
// =========================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyCjtxb6v5KTDUR7d0cTFLVrZKDrCV4w_ps",
  authDomain: "hadad-360.firebaseapp.com",
  projectId: "hadad-360",
  storageBucket: "hadad-360.firebasestorage.app",
  messagingSenderId: "1052140034913",
  appId: "1:1052140034913:web:1be357ad5656de9b4cc320",
};

// חייב להיות תואם למיילים שמוגדרים ב-firestore.rules
export const ADMIN_EMAILS = [
  "meirhadad74@gmail.com",
  "meirhadad75@gmail.com",
  "avichad@gmail.com"
];

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith("PASTE_") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith("PASTE_")
  );
}
