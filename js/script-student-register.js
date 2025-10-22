// ===============================
// E-GIMAS PKS — Student Registration (with Class)
// ===============================

import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const btn = document.getElementById("btnRegister");
const msg = document.getElementById("msg");

btn.addEventListener("click", async () => {
  const nama = document.getElementById("nama").value.trim();
  const email = document.getElementById("email").value.trim();
  const noMatrik = document.getElementById("noMatrik").value.trim();
  const kelas = document.getElementById("kelas").value.trim(); // class dropdown
  const password = document.getElementById("password").value;
  const confirm = document.getElementById("confirm").value;

  // Validate input
  if (!nama || !email || !noMatrik || !kelas || !password) {
    msg.textContent = "⚠️ Please fill in all fields, including class!";
    return;
  }

  if (password !== confirm) {
    msg.textContent = "❌ Passwords do not match!";
    return;
  }

  try {
    // Create student account
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCred.user;

    // Save student data in Firestore
    await setDoc(doc(db, "pelajar", user.uid), {
      nama,
      email,
      noMatrik,
      kelas,
      tarikhDaftar: new Date().toLocaleString("en-MY")
    });

    msg.style.color = "#9eff9e";
    msg.textContent = "✅ Account registered successfully! Redirecting to login page...";
    setTimeout(() => (window.location.href = "student-login.html"), 2000);
  } catch (err) {
    console.error(err);
    if (err.code === "auth/email-already-in-use")
      msg.textContent = "❌ This email is already in use.";
    else if (err.code === "auth/invalid-email")
      msg.textContent = "❌ Invalid email address.";
    else if (err.code === "auth/weak-password")
      msg.textContent = "❌ Weak password (minimum 6 characters).";
    else
      msg.textContent = "❌ Error: " + err.message;
  }
});
