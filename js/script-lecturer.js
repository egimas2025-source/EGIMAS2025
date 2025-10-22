// ===============================
// E-GIMAS PKS — Lecturer Dashboard
// (Profile + Classes + Manage Instruments + Student Requests + Auto Email)
// ===============================

import { auth, db, storage } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  setDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
  ref,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

// ---------- DOM ----------
const notif = document.getElementById("notif");
const dashboardSection = document.getElementById("dashboardSection");
const instrumentsSection = document.getElementById("instrumentsSection");
const profileSection = document.getElementById("profileSection");
const sidebarButtons = document.querySelectorAll(".sidebar button");

const totalInstrumentsEl = document.getElementById("totalInstruments");
const activeRequestsEl = document.getElementById("activeRequests");
const approvedRequestsEl = document.getElementById("approvedRequests");

const tblI = document.querySelector("#tblInstruments tbody");
const btnAdd = document.getElementById("btnAdd");

const modal = document.getElementById("modal");
const formTitle = document.getElementById("formTitle");
const btnSave = document.getElementById("btnSave");
const btnDelete = document.getElementById("btnDelete");
const btnClose = document.getElementById("btnClose");
const btnCancel = document.getElementById("btnCancel");
const btnSendCalib = document.getElementById("btnSendCalib");

const f = {
  name: document.getElementById("i_name"),
  brand: document.getElementById("i_brand"),
  model: document.getElementById("i_model"),
  qty: document.getElementById("i_qty"),
  cat: document.getElementById("i_cat"),
  loc: document.getElementById("i_loc"),
  status: document.getElementById("i_status"),
  calib: document.getElementById("i_calib"),
  image: document.getElementById("i_image"),
  notes: document.getElementById("i_notes"),
};
const preview = document.getElementById("preview");

// Profile
const lecturerEmailEl = document.getElementById("lecturerEmail");
const lecturerEmailProfile = document.getElementById("lecturerEmailProfile");
const lecturerClassesEl = document.getElementById("lecturerClasses");
const btnManageClasses = document.getElementById("btnManageClasses");
const kelasModal = document.getElementById("kelasModal");
const kelasList = document.getElementById("kelasList");
const saveKelas = document.getElementById("saveKelas");
const closeKelas = document.getElementById("closeKelas");

// Table for student requests under lecturer profile
let tblClassRequests;
(function createClassRequestTable() {
  tblClassRequests = document.createElement("table");
  tblClassRequests.id = "tblClassRequests";
  tblClassRequests.innerHTML = `
    <thead>
      <tr>
        <th>Student Name</th>
        <th>Class</th>
        <th>Instrument</th>
        <th>Borrow Date</th>
        <th>Return Date</th>
        <th>Status</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  profileSection.appendChild(tblClassRequests);
})();

// ---------- VARIABLES ----------
let uploadedFile = null;
let editingId = null;
let currentUserEmail = "";
let myClasses = [];
let lastInstrumentSnapshot = null;

// ---------- HELPER ----------
function toast(msg, ms = 2500) {
  notif.textContent = msg;
  notif.style.display = "block";
  setTimeout(() => (notif.style.display = "none"), ms);
}

function showSection(section) {
  [dashboardSection, instrumentsSection, profileSection].forEach(
    (el) => (el.style.display = "none")
  );
  section.style.display = "block";
}

// ---------- SIDEBAR ----------
sidebarButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const section = btn.dataset.section;
    sidebarButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    if (section === "dashboard") showSection(dashboardSection);
    if (section === "instruments") showSection(instrumentsSection);
    if (section === "profile") showSection(profileSection);
  });
});

// ---------- LOGIN ----------
onAuthStateChanged(auth, async (user) => {
  if (!user) return (location.href = "login.html");
  currentUserEmail = user.email;
  lecturerEmailEl.textContent = user.email;
  lecturerEmailProfile.textContent = user.email;
  await loadMyClasses();
  buildProfileView();
  wireRealtime();
});

// ---------- LOGOUT ----------
document.getElementById("btnLogout")?.addEventListener("click", async () => {
  await signOut(auth);
  toast("👋 Logged out successfully!");
  setTimeout(() => (location.href = "login.html"), 700);
});

// ===============================
// 1️⃣ MANAGE INSTRUMENTS
// ===============================
f.image.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!["image/png", "image/jpeg"].includes(file.type)) {
    toast("⚠️ Please select PNG or JPG format only");
    f.image.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    preview.src = ev.target.result;
    preview.style.display = "block";
  };
  reader.readAsDataURL(file);
  uploadedFile = file;
});

function openModal(item = null) {
  editingId = item?._id || null;
  formTitle.textContent = editingId ? "Edit Instrument" : "Add Instrument";
  btnDelete.style.display = editingId ? "inline-block" : "none";
  btnSendCalib.style.display = editingId ? "inline-block" : "none";
  for (const k in f) if (k !== "image") f[k].value = item?.[k] || "";
  preview.src = item?.image || "";
  preview.style.display = item?.image ? "block" : "none";
  modal.classList.add("show");
}
function closeModal() {
  modal.classList.remove("show");
  for (const k in f) f[k].value = "";
  preview.style.display = "none";
  uploadedFile = null;
  editingId = null;
}

btnAdd.onclick = () => openModal();
btnClose.onclick = closeModal;
btnCancel.onclick = closeModal;

btnSave.onclick = async () => {
  const entry = {};
  for (const k in f) if (k !== "image") entry[k] = f[k].value.trim();
  entry.qty = parseInt(entry.qty || 0, 10);
  if (!entry.name) return toast("⚠️ Please fill in the instrument name");

  try {
    let imageUrl = "";
    if (uploadedFile) {
      const imageRef = ref(storage, `instruments/${Date.now()}_${uploadedFile.name}`);
      await uploadBytes(imageRef, uploadedFile);
      imageUrl = await getDownloadURL(imageRef);
    }
    if (editingId) {
      await updateDoc(doc(db, "instruments", editingId), {
        ...entry,
        ...(imageUrl && { image: imageUrl }),
        updatedAt: serverTimestamp(),
      });
      toast("✅ Instrument updated successfully");
    } else {
      await addDoc(collection(db, "instruments"), {
        ...entry,
        image: imageUrl,
        createdBy: currentUserEmail,
        createdAt: serverTimestamp(),
      });
      toast("✅ Instrument added successfully");
    }
    closeModal();
  } catch (err) {
    console.error(err);
    toast("❌ Error saving data");
  }
};

btnDelete.onclick = async () => {
  if (!editingId) return;
  if (!confirm("Delete this instrument?")) return;
  await deleteDoc(doc(db, "instruments", editingId));
  toast("🗑️ Instrument deleted");
  closeModal();
};

// 📨 SEND CALIBRATION EMAIL
btnSendCalib.addEventListener("click", () => {
  const name = f.name.value.trim();
  const model = f.model.value.trim();
  const calib = f.calib.value;
  if (!name || !calib) return toast("⚠️ Please complete the name & calibration date!");

  const lecturerEmail = currentUserEmail;
  sendCalibrationEmail({ name, model, calib }, lecturerEmail);
});

function sendCalibrationEmail(item, lecturerEmail) {
  const data = {
    lecturer_email: lecturerEmail,
    alat_name: item.name,
    alat_model: item.model,
    calibration_date: item.calib,
  };

  console.log("📨 Sending calibration email:", data);

  emailjs
    .send("service_1zmk3iz", "template_9t6lfpg", data, "BajKM63CALNuFMykU")
    .then((res) => {
      console.log("✅ Calibration email sent:", res);
      toast(`📩 Calibration email for ${item.name} sent to ${lecturerEmail}`);
    })
    .catch((err) => {
      console.error("❌ Failed to send calibration email:", err);
      toast("⚠️ Error sending calibration email!");
    });
}
// ===============================
// 2️⃣ PROFILE & CLASSES
// ===============================
function kelasOptions() {
  const opts = [];
  for (let i = 1; i <= 5; i++) opts.push(`DGU${i}A`, `DGU${i}B`);
  return opts;
}

async function loadMyClasses() {
  if (!currentUserEmail) return;
  const ref = doc(db, "pensyarah", currentUserEmail);
  const snap = await getDoc(ref);
  myClasses = snap.exists() ? snap.data().classes || [] : [];
}

function buildProfileView() {
  lecturerClassesEl.innerHTML = myClasses.length
    ? myClasses.map((x) => `<li>${x}</li>`).join("")
    : "<li>No classes assigned</li>";
}

// Manage classes
btnManageClasses.addEventListener("click", () => {
  kelasList.innerHTML = "";
  kelasOptions().forEach((kls) => {
    const wrap = document.createElement("label");
    wrap.style.display = "flex";
    wrap.style.alignItems = "center";
    wrap.style.gap = "8px";
    wrap.innerHTML = `
      <input type="checkbox" value="${kls}" ${myClasses.includes(kls) ? "checked" : ""}>
      <span>${kls}</span>`;
    kelasList.appendChild(wrap);
  });
  kelasModal.classList.add("show");
});
closeKelas.onclick = () => kelasModal.classList.remove("show");
saveKelas.onclick = async () => {
  const checked = [...kelasList.querySelectorAll("input:checked")].map((x) => x.value);
  await setDoc(doc(db, "pensyarah", currentUserEmail), { classes: checked }, { merge: true });
  myClasses = checked;
  buildProfileView();
  kelasModal.classList.remove("show");
  toast("✅ Classes saved successfully");
};

// ===============================
// 3️⃣ REALTIME LISTENERS
// ===============================
function wireRealtime() {
  // Instruments
  onSnapshot(collection(db, "instruments"), (snapshot) => {
    totalInstrumentsEl.textContent = snapshot.size;
    const grouped = {};
    snapshot.forEach((s) => {
      const d = s.data();
      d._id = s.id;
      const cat = d.cat || "others";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(d);
    });
    lastInstrumentSnapshot = grouped;
    renderInstruments(grouped);
  });

  // Student requests under lecturer classes
  onSnapshot(collection(db, "borrow_requests"), (snapshot) => {
    const tbody = tblClassRequests.querySelector("tbody");
    tbody.innerHTML = "";
    const rows = [];
    snapshot.forEach((s) => {
      const d = s.data();
      if (!myClasses.includes(d.studentClass)) return;
      const color =
        d.status === "Approved"
          ? "#28a745"
          : d.status === "Returned"
          ? "#1e90ff"
          : d.status === "Rejected"
          ? "#dc3545"
          : "#999";
      const actions =
        d.status === "Pending"
          ? `<button class="btn success" data-approve="${s.id}">Approve</button>
             <button class="btn danger" data-reject="${s.id}">Reject</button>`
          : d.status === "Returned"
          ? `<button class="btn primary" data-return="${s.id}">Confirm Return</button>`
          : `<i>${d.status}</i>`;
      rows.push(`
        <tr>
          <td>${d.studentName || "-"}</td>
          <td>${d.studentClass || "-"}</td>
          <td>${d.instrumentName || "-"}</td>
          <td>${d.borrowDate || "-"}</td>
          <td>${d.returnDate || "-"}</td>
          <td style="color:${color};font-weight:700">${d.status}</td>
          <td>${actions}</td>
        </tr>
      `);
    });
    tbody.innerHTML =
      rows.join("") || `<tr><td colspan="7">No student requests in your classes.</td></tr>`;
  });
}

// ===============================
// 4️⃣ REQUEST ACTIONS (Email to Student)
// ===============================
tblClassRequests.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.dataset.approve || btn.dataset.reject || btn.dataset.return;
  if (!id) return;

  const snap = await getDoc(doc(db, "borrow_requests", id));
  if (!snap.exists()) return toast("❌ Request not found");
  const req = snap.data();

  // APPROVE / REJECT
  if (btn.dataset.approve || btn.dataset.reject) {
    const isApprove = !!btn.dataset.approve;
    const newStatus = isApprove ? "Approved" : "Rejected";
    await updateDoc(doc(db, "borrow_requests", id), {
      status: newStatus,
      approvedBy: currentUserEmail,
      decidedAt: serverTimestamp(),
    });
    toast(`✅ Request ${newStatus}`);
    sendDecisionEmail(req, newStatus);
  }

  // CONFIRM RETURN
  if (btn.dataset.return) {
    if (!confirm("Confirm receiving returned instrument?")) return;
    await updateDoc(doc(db, "borrow_requests", id), {
      status: "Completed",
      returnedAt: serverTimestamp(),
    });
    toast("📦 Return confirmed");
  }
});

// 🔹 SEND EMAIL TO STUDENT
function sendDecisionEmail(req, status) {
  const data = {
    to_email: req.studentEmail,
    to_name: req.studentName,
    item_name: req.instrumentName,
    borrow_date: req.borrowDate,
    return_date: req.returnDate,
    decision_status: status,
  };

  console.log("📧 Sending decision email:", data);

  emailjs
    .send("service_1zmk3iz", "template_l2io7ti", data, "BajKM63CALNuFMykU")
    .then(() => toast(`📩 ${status} email sent to ${req.studentEmail}`))
    .catch((err) => {
      console.error("❌ Failed to send student email:", err);
      toast("⚠️ Error sending student email!");
    });
}

// ===============================
// 5️⃣ RENDER INSTRUMENTS
// ===============================
function renderInstruments(grouped) {
  tblI.innerHTML = "";
  Object.keys(grouped).forEach((cat) => {
    const header = document.createElement("tr");
    header.innerHTML = `<td colspan="8" style="background:rgba(0,0,0,.5);color:#bde0ff;font-weight:bold;">📦 ${cat.toUpperCase()}</td>`;
    tblI.appendChild(header);

    grouped[cat].forEach((d) => {
      const img = d.image
        ? `<img src="${d.image}" style="width:50px;height:50px;object-fit:cover;border-radius:6px;">`
        : "-";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${img}</td>
        <td>${d.name || "-"}</td>
        <td>${d.brand || "-"}</td>
        <td>${d.model || "-"}</td>
        <td>${d.qty ?? 0}</td>
        <td>${d.cat || "-"}</td>
        <td>${d.status || "-"}</td>
        <td style="text-align:right">
          <button class="btn success" data-edit="${d._id}">Edit</button>
          <button class="btn danger" data-delete="${d._id}">Delete</button>
        </td>`;
      tblI.appendChild(tr);
    });
  });
}

// ===============================
// 5️⃣.1 — EDIT / DELETE EVENTS
// ===============================
tblI.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const id = btn.dataset.edit || btn.dataset.delete;
  if (!id) return;

  // Edit
  if (btn.dataset.edit) {
    try {
      const snap = await getDoc(doc(db, "instruments", id));
      if (!snap.exists()) return toast("❌ Instrument data not found!");
      const data = snap.data();
      openModal({ ...data, _id: id });
    } catch (err) {
      console.error("❌ Error opening edit modal:", err);
      toast("⚠️ Failed to load instrument data!");
    }
  }

  // Delete
  if (btn.dataset.delete) {
    if (!confirm("Delete this instrument?")) return;
    try {
      await deleteDoc(doc(db, "instruments", id));
      toast("🗑️ Instrument deleted!");
    } catch (err) {
      console.error("❌ Error deleting instrument:", err);
      toast("⚠️ Failed to delete instrument data!");
    }
  }
});

// ===============================
// 6️⃣ DASHBOARD COUNTS
// ===============================
onSnapshot(collection(db, "instruments"), (snap) => {
  totalInstrumentsEl.textContent = snap.size || 0;
});
onSnapshot(collection(db, "borrow_requests"), (snap) => {
  let active = 0, approved = 0;
  snap.forEach((s) => {
    const d = s.data();
    if (d.status === "Pending") active++;
    if (d.status === "Approved") approved++;
  });
  activeRequestsEl.textContent = active;
  approvedRequestsEl.textContent = approved;
});

window.sendCalibrationEmail = sendCalibrationEmail;
// ===============================
// 7️⃣ FILTER MENGIKUT KATEGORI
// ===============================
const categoryFilter = document.getElementById("categoryFilter");
if (categoryFilter) {
  categoryFilter.addEventListener("change", () => {
    const selected = categoryFilter.value;
    if (selected === "all") {
      renderInstruments(lastInstrumentSnapshot);
      return;
    }

    // tapis ikut kategori
    const filtered = {};
    if (lastInstrumentSnapshot[selected]) {
      filtered[selected] = lastInstrumentSnapshot[selected];
    }

    renderInstruments(filtered);
  });
}
