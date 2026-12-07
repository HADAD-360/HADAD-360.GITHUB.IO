// =========================================================================
// הגדרות חיבור Firebase ורשימת מנהלים מורשים לעריכת האתר
// =========================================================================

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCjtxb6v5KTDUR7d0cTFLVrZKDrCV4w_ps",
  authDomain: "hadad-360.firebaseapp.com",
  projectId: "hadad-360",
  storageBucket: "hadad-360.firebasestorage.app",
  messagingSenderId: "1052140034913",
  appId: "1:1052140034913:web:1be357ad5656de9b4cc320"
};

export function getActiveFirebaseConfig() {
  try {
    const raw = localStorage.getItem("hadad360_firebase_cfg_v1");
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && saved.apiKey && saved.projectId) return saved;
    }
  } catch (_) {}
  return DEFAULT_FIREBASE_CONFIG;
}

export const firebaseConfig = getActiveFirebaseConfig();

// חייב להיות תואם למיילים שמוגדרים ב-firestore.rules
export const ADMIN_EMAILS = [
  "meirhadad74@gmail.com",
  "meirhadad75@gmail.com",
  "avichad@gmail.com"
];

export function isFirebaseConfigured() {
  const cfg = getActiveFirebaseConfig();
  return Boolean(
    cfg &&
    cfg.apiKey &&
    !cfg.apiKey.startsWith("PASTE_") &&
    cfg.projectId &&
    !cfg.projectId.startsWith("PASTE_")
  );
}
