// ===============================
// E-GIMAS PKS — Sistem Penuh (v2)
// ===============================

const firebaseConfig = {
  apiKey: "AIzaSyBSujpzggKzdilL5aoanZ2NbULsas6UXBA",
  authDomain: "egimas-web.firebaseapp.com",
  projectId: "egimas-web",
  storageBucket: "egimas-web.appspot.com",
  messagingSenderId: "920548434695",
  appId: "1:920548434695:web:b4c389961e63b5bb3d5ba2",
  measurementId: "G-WNNVY3S3H7"
};

// DOM
const itemList = document.getElementById('itemList');
const detailName = document.getElementById('itemName');
const detailBody = document.getElementById('itemDetails');
const searchInput = document.getElementById('search');
const notif = document.getElementById('notif');
const countEl = document.getElementById('count');
const btnAdd = document.getElementById('btnAdd');
const btnExport = document.getElementById('btnExport');
const btnClearAll = document.getElementById('btnClearAll');
const chips = document.getElementById('chips');

const modal = document.getElementById('modal');
const formTitle = document.getElementById('formTitle');
const btnClose = document.getElementById('btnClose');
const btnSave = document.getElementById('btnSave');
const btnDelete = document.getElementById('btnDelete');
const f = {
  name: document.getElementById('i_name'),
  brand: document.getElementById('i_brand'),
  model: document.getElementById('i_model'),
  qty: document.getElementById('i_qty'),
  cat: document.getElementById('i_cat'),
  year: document.getElementById('i_year'),
  loc: document.getElementById('i_loc'),
  status: document.getElementById('i_status'),
  calib: document.getElementById('i_calib'),
  image: document.getElementById('i_image'),
  notes: document.getElementById('i_notes'),
};

let store = null, allData = [], filtered = [], selectedId = null, editingId = null;

new QRCode(document.getElementById('mainQR'), { text: location.href, width: 80, height: 80, colorDark:'#000', colorLight:'#fff' });

(async function init(){
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.6.0/firebase-app.js');
    const { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, onSnapshot, doc } =
      await import('https://www.gstatic.com/firebasejs/10.6.0/firebase-firestore.js');

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const colRef = collection(db,'instruments');

    store = {
      async list(){ const snaps=await getDocs(colRef); const arr=[]; snaps.forEach(s=>{const d=s.data(); d._id=s.id; arr.push(d);}); return arr; },
      async add(obj){ await addDoc(colRef, obj); },
      async update(id,obj){ await updateDoc(doc(db,'instruments',id), obj); },
      async remove(id){ await deleteDoc(doc(db,'instruments',id)); },
      async clearAll(){ const snaps=await getDocs(colRef); const tasks=[]; snaps.forEach(s=>tasks.push(deleteDoc(doc(db,'instruments',s.id)))); await Promise.all(tasks); },
      onSnapshot(cb){ onSnapshot(colRef, snap=>{ const arr=[]; snap.forEach(s=>{ const d=s.data(); d._id=s.id; arr.push(d); }); cb(arr); }); }
    };

    console.info('[E-GIMAS] Firestore aktif');
    boot();
  } catch(e){
    console.error('Firebase gagal, guna LocalStorage', e);
  }
})();

function boot(){
  store.onSnapshot(list=>{
    allData=list||[];
    if(!allData.length) ensureSample();
    applyFilter();
  });

  searchInput.addEventListener('input', applyFilter);
  chips.addEventListener('click', e=>{
    if(!e.target.classList.contains('chip')) return;
    document.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
    e.target.classList.add('active');
    applyFilter();
  });

  btnAdd.onclick=()=>openModal();
  btnClose.onclick=()=>closeModal();
  btnSave.onclick=()=>saveItem();
  btnDelete.onclick=()=>deleteCurrent();
  btnExport.onclick=()=>exportJSON();
  btnClearAll.onclick=async()=>{ if(confirm('Padam semua rekod?')) await store.clearAll(); };
}

function applyFilter(){
  const q=searchInput.value.toLowerCase();
  const activeCat=document.querySelector('.chip.active')?.dataset.cat||'all';
  filtered=(allData||[]).filter(i=>{
    const t=!q||(i.name||'').toLowerCase().includes(q)||(i.brand||'').toLowerCase().includes(q);
    const c=activeCat==='all'||(i.cat||'').toLowerCase()===activeCat;
    return t&&c;
  }).sort((a,b)=>(a.name||'').localeCompare(b.name||''));
  renderList(filtered);
  countEl.textContent=`Jumlah Model: ${filtered.length}`;
  if(filtered.length) showDetails(filtered[0]); else clearDetails();
}

function renderList(list){
  itemList.innerHTML='';
  list.forEach(item=>{
    const li=document.createElement('li');
    li.textContent=item.name||'(Tiada nama)';
    li.onclick=()=>showDetails(item);
    itemList.appendChild(li);
  });
}

function showDetails(item){
  selectedId=item._id;
  detailName.textContent=item.name;
  detailBody.innerHTML=`
  <table>
    <tr><td><b>Jenama</b></td><td>${item.brand||''}</td></tr>
    <tr><td><b>Model</b></td><td>${item.model||''}</td></tr>
    <tr><td><b>Kuantiti</b></td><td>${item.qty||''}</td></tr>
    <tr><td><b>Kategori</b></td><td>${item.cat||''}</td></tr>
    <tr><td><b>Tahun Beli</b></td><td>${item.year||''}</td></tr>
    <tr><td><b>Lokasi</b></td><td>${item.loc||''}</td></tr>
    <tr><td><b>Status</b></td><td>${item.status||''}</td></tr>
    <tr><td><b>Tarikh Kalibrasi</b></td><td>${item.calib||''}</td></tr>
    <tr><td><b>Catatan</b></td><td>${item.notes||''}</td></tr>
  </table>
  ${item.image?`<img class="detail-img" src="${item.image}">`:''}
  `;
}

function clearDetails(){ detailName.textContent='Pilih alat untuk lihat butiran'; detailBody.innerHTML=''; }

function openModal(item=null){
  editingId=item?._id||null;
  formTitle.textContent=editingId?'Sunting Alat':'Tambah Alat';
  btnDelete.style.display=editingId?'inline-block':'none';
  for(const k in f){ f[k].value=item?.[k]||''; }
  modal.classList.add('show');
}
function closeModal(){ modal.classList.remove('show'); }

async function saveItem(){
  const entry={};
  for(const k in f){ entry[k]=f[k].value; }
  entry.qty=Number(entry.qty)||0;
  if(!entry.name){alert('Isi nama alat!');return;}
  if(editingId) await store.update(editingId,entry); else await store.add(entry);
  closeModal();
}

async function deleteCurrent(){ if(editingId&&confirm('Padam alat ini?')){await store.remove(editingId); closeModal();} }

function exportJSON(){
  const blob=new Blob([JSON.stringify(allData,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='egimas_data.json'; a.click();
}

async function ensureSample(){
  if((await store.list()).length) return;
  const sample={name:'GPS Geodetik',brand:'Trimble',model:'R10',qty:3,cat:'gps',year:'2019',loc:'Bengkel Ukur',status:'Baik',calib:'2025-11-10',notes:'Digunakan untuk latihan GNSS ketepatan tinggi'};
  await store.add(sample);
}
