// ======================================
// E-GIMAS PKS — Student Page (Full Version + Profile & Sidebar + Class Saving)
// ======================================

import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ----------------------------
// Firestore Collections
// ----------------------------
const colInstruments = collection(db, "instruments");
const colRequests = collection(db, "borrow_requests");

// ----------------------------
// DOM Elements
// ----------------------------
const itemList = document.getElementById("itemList");
const detailName = document.getElementById("itemName");
const detailBody = document.getElementById("itemDetails");
const search = document.getElementById("search");
const chips = document.getElementById("chips");
const countEl = document.getElementById("count");
const notif = document.getElementById("notif");

const modalBorrow = document.getElementById("borrowModal");
const closeBorrow = document.getElementById("closeBorrow");
const btnSubmitBorrow = document.getElementById("btnSubmitBorrow");

const b = {
  name: document.getElementById("b_name"),
  id: document.getElementById("b_id"),
  email: document.getElementById("b_email"),
  borrow: document.getElementById("b_borrow"),
  ret: document.getElementById("b_return"),
  notes: document.getElementById("b_notes"),
};

// ----------------------------
// Sidebar Navigation
// ----------------------------
const sidebarButtons = document.querySelectorAll(".sidebar button");
const instrumentsSection = document.getElementById("instrumentsSection");
const profileSection = document.getElementById("profileSection");

function showSection(section) {
  instrumentsSection.style.display = "none";
  profileSection.style.display = "none";
  section.style.display = "block";
}

sidebarButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    sidebarButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const section = btn.dataset.section;
    if (section === "instruments") showSection(instrumentsSection);
    if (section === "profile") showSection(profileSection);
  });
});

// ----------------------------
// Instruments List (Realtime)
// ----------------------------
let allData = [];
let filtered = [];
let selected = null;

onSnapshot(colInstruments, (snap) => {
  const arr = [];
  snap.forEach((s) => {
    const d = s.data();
    d._id = s.id;
    arr.push(d);
  });
  allData = arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  applyFilter();
});

search.addEventListener("input", applyFilter);
chips.addEventListener("click", (e) => {
  if (!e.target.classList.contains("chip")) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  e.target.classList.add("active");
  applyFilter();
});

function applyFilter() {
  const q = (search.value || "").toLowerCase();
  const cat = document.querySelector(".chip.active")?.dataset.cat || "all";
  filtered = allData.filter((i) => {
    const matchText =
      !q ||
      (i.name || "").toLowerCase().includes(q) ||
      (i.brand || "").toLowerCase().includes(q) ||
      (i.model || "").toLowerCase().includes(q);
    const matchCat = cat === "all" || (i.cat || "").toLowerCase() === cat;
    return matchText && matchCat;
  });
  renderList(filtered);
  countEl.textContent = `Total Models: ${filtered.length}`;
  if (filtered.length) showDetails(filtered[0]);
  else clearDetails();
}

function renderList(list) {
  itemList.innerHTML = "";
  list.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.name || "(No name)";
    li.onclick = () => showDetails(item);
    itemList.appendChild(li);
  });
}

function clearDetails() {
  selected = null;
  detailName.textContent = "Select an instrument to view details";
  detailBody.innerHTML = "";
}

function showDetails(item) {
  selected = item;
  detailName.textContent = item.name || "(No name)";
  detailBody.innerHTML = `
    <div class="detail-actions">
      <button class="btn primary" id="btnBorrow">Borrow Instrument</button>
    </div>
    <table class="table">
      <tr><td><b>Brand</b></td><td>${item.brand || "-"}</td></tr>
      <tr><td><b>Model</b></td><td>${item.model || "-"}</td></tr>
      <tr><td><b>Quantity</b></td><td>${item.qty || "-"}</td></tr>
      <tr><td><b>Category</b></td><td>${item.cat || "-"}</td></tr>
      <tr><td><b>Location</b></td><td>${item.loc || "-"}</td></tr>
      <tr><td><b>Status</b></td><td>${item.status || "Good"}</td></tr>
      <tr><td><b>Calibration Date</b></td><td>${item.calib || "-"}</td></tr>
      <tr><td><b>Notes</b></td><td>${item.notes || "-"}</td></tr>
    </table>
    ${item.image ? `<img class="detail-img" src="${item.image}" alt="${item.name}">` : ""}
  `;
  document.getElementById("btnBorrow").onclick = openBorrow;
}

// ----------------------------
// Borrowing Instruments
// ----------------------------
function openBorrow() {
  if (!selected) return toast("⚠️ Please select an instrument first.");
  modalBorrow.classList.add("show");
}

closeBorrow.onclick = () => modalBorrow.classList.remove("show");

btnSubmitBorrow.onclick = async () => {
  if (!selected) return;

  // 1️⃣ Get logged-in student info
  const q = query(collection(db, "pelajar"), where("email", "==", auth.currentUser.email));
  const snap = await getDocs(q);
  const studentClass = !snap.empty ? snap.docs[0].data().kelas || "-" : "-";

  // 2️⃣ Borrow request data
  const data = {
    studentName: b.name.value.trim(),
    studentID: b.id.value.trim(),
    studentEmail: b.email.value.trim(),
    studentClass: studentClass,
    instrumentId: selected._id,
    instrumentName: selected.name || "",
    borrowDate: b.borrow.value || "",
    returnDate: b.ret.value || "",
    notes: b.notes.value || "",
    status: "Pending",
    approvedBy: "",
    createdAt: new Date().toISOString(),
  };

  // 3️⃣ Basic validation
  if (!data.studentName || !data.studentID || !data.studentEmail) {
    return toast("⚠️ Please fill in all required information!");
  }

  // 4️⃣ Save to Firestore
  await addDoc(collection(db, "borrow_requests"), data);
  modalBorrow.classList.remove("show");
  toast("✅ Request submitted. Please wait for lecturer approval.");
};

// ----------------------------
// Student Profile & Borrowings
// ----------------------------
const profileDiv = document.getElementById("profileInfo");
const borrowTable = document.getElementById("tblBorrow");
const msg = document.getElementById("msg");
const btnLogout = document.getElementById("btnLogout");

onAuthStateChanged(auth, async (user) => {
  if (!user) return (location.href = "student-login.html");

  const q = query(collection(db, "pelajar"), where("email", "==", user.email));
  const querySnap = await getDocs(q);

  let studentClass = "-";
  if (!querySnap.empty) {
    const d = querySnap.docs[0].data();
    studentClass = d.kelas || "-";
    profileDiv.innerHTML = `
      <p><b>Name:</b> ${d.nama}</p>
      <p><b>Matric No.:</b> ${d.noMatrik}</p>
      <p><b>Class:</b> ${studentClass}</p>
      <p><b>Email:</b> ${d.email}</p>
    `;
  }

  const q2 = query(collection(db, "borrow_requests"), where("studentEmail", "==", user.email));
  const querySnap2 = await getDocs(q2);
  let html = "";
  querySnap2.forEach((docSnap) => {
    const d = docSnap.data();
    const id = docSnap.id;
    const color =
      d.status === "Approved" ? "#28a745" :
      d.status === "Returned" ? "#1e90ff" :
      d.status === "Rejected" ? "#dc3545" : "#999";

    html += `
      <tr>
        <td>${d.instrumentName}</td>
        <td>${d.borrowDate}</td>
        <td>${d.returnDate}</td>
        <td style="color:${color};font-weight:bold">${d.status}</td>
        <td>${d.status === "Approved" ? `<button class="btn success" data-id="${id}">Confirm Return</button>` : "-"}</td>
      </tr>`;
  });
  borrowTable.innerHTML = html || "<tr><td colspan='5'>No borrowing records.</td></tr>";
});

// ----------------------------
// Confirm Return
// ----------------------------
borrowTable?.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-id]");
  if (!btn) return;
  const id = btn.dataset.id;

  if (!confirm("Confirm this instrument has been returned?")) return;
  await updateDoc(doc(db, "borrow_requests", id), {
    status: "Returned",
    returnConfirmAt: new Date().toISOString()
  });

  msg.textContent = "✅ Confirmed. Status updated.";
  setTimeout(() => (msg.textContent = ""), 2000);
  btn.disabled = true;
  btn.textContent = "Confirmed";
});

// ----------------------------
// Logout
// ----------------------------
btnLogout.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "student-login.html";
});

// ----------------------------
// Toast
// ----------------------------
function toast(msg, ms = 2500) {
  notif.textContent = msg;
  notif.style.display = "block";
  setTimeout(() => (notif.style.display = "none"), ms);
}
