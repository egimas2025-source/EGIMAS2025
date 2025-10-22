// ===========================
// E-GIMAS PKS — Lecturer Registration
// ===========================

import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const btn = document.getElementById("btnRegister");
const msg = document.getElementById("msg");

btn.addEventListener("click", async () => {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirm = document.getElementById("confirm").value;

  if (!name || !email || !password) {
    msg.textContent = "⚠️ Please fill in all fields!";
    return;
  }

  if (password !== confirm) {
    msg.textContent = "❌ Passwords do not match!";
    return;
  }

  try {
    // Create account in Firebase Authentication
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCred.user;

    // Save lecturer data in Firestore
    await setDoc(doc(db, "pensyarah", user.uid), {
      nama: name,
      email: email,
      tarikhDaftar: new Date().toLocaleString("en-MY")
    });

    msg.style.color = "#90ee90";
    msg.textContent = "✅ Lecturer account successfully registered!";
    setTimeout(() => (window.location.href = "login.html"), 2000);

  } catch (err) {
    console.error("Firebase Error:", err);
    if (err.code === "auth/email-already-in-use")
      msg.textContent = "❌ This email is already in use.";
    else if (err.code === "auth/invalid-email")
      msg.textContent = "❌ Invalid email address.";
    else if (err.code === "auth/weak-password")
      msg.textContent = "❌ Weak password (min 6 characters).";
    else
      msg.textContent = "❌ Error: " + err.message;
  }
});
