// ===========================
// Firebase Bootstrap - E-GIMAS PKS
// ===========================

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBSujpzggKzdiLl5aoanZ2NbULsas6UXBA",
  authDomain: "egimas-web.firebaseapp.com",
  projectId: "egimas-web",
  storageBucket: "egimas-web.appspot.com",
  messagingSenderId: "920548434695",
  appId: "1:920548434695:web:b4c380961e63b5bb3d5ba2",
  measurementId: "G-WNNVY3S3H7"
};

// 🔹 Elak duplicate initialization
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// 🔹 Sediakan servis untuk fail lain
export const auth = getAuth(app);
export const db   = getFirestore(app);
export const storage = getStorage(app);
