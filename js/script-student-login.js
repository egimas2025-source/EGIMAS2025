// ===========================
// E-GIMAS PKS — Student Login
// ===========================

import { auth } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// HTML Elements
const email = document.getElementById("email");
const pass = document.getElementById("password");
const msg = document.getElementById("msg");
const btn = document.getElementById("btnLogin");

// Login Function
btn.onclick = async () => {
  const em = email.value.trim();
  const pw = pass.value.trim();

  if (!em || !pw) {
    msg.textContent = "⚠️ Please fill in all fields.";
    return;
  }

  try {
    const userCred = await signInWithEmailAndPassword(auth, em, pw);
    msg.style.color = "#9eff9e";
    msg.textContent = "✅ Login successful!";
    setTimeout(() => (window.location.href = "index.html"), 1000);
  } catch (err) {
    if (err.code === "auth/user-not-found")
      msg.textContent = "❌ Account not found.";
    else if (err.code === "auth/wrong-password")
      msg.textContent = "❌ Incorrect password.";
    else
      msg.textContent = "❌ Error: " + err.message;
  }
};
