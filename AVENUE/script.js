function inferMeta(name) {
  const n = name.toLowerCase();
  if (/lab|studio|theater|gaming|future/.test(n)) return {category:'Lab & Studio'};
  if (/toilet|mushola|parkir|cafe|storage/.test(n)) return {category:'Fasilitas Umum'};
  if (/fo \/|baa|upt|rektor|hrd|admin|dosen|biro|feb|ftd|kemahasiswaan|lembaga|konseling|kesehatan|perpustakaan|teknisi|fasilitas|sekber|server|uob|pascasarjana/.test(n)) return {category:'Kantor & Layanan'};
  return {category:'Ruang Kelas'};
}

const rawRooms = [
  [1,1,"FO / BAU"],[2,1,"BAA"],[3,1,"Future Room"],[4,1,"Lab Komputer A"],[5,1,"Lab Komputer B"],[6,1,"Lab Komputer C"],[7,1,"Lab Komputer D"],[8,1,"R. UPT Jaringan"],[9,1,"R. Theater"],[10,1,"R. Gaming Garage"],[11,1,"R. Kesehatan Mahasiswa"],[12,1,"Lab. Reprografika"],[13,1,"Mushola"],[14,1,"Mini Cafe"],[15,1,"R. Sekber"],[16,1,"Toilet"],[17,1,"Parkir Motor"],
  [18,2,"R. UOB & MDS"],[19,2,"Lab. Komputer F"],[20,2,"Lab. Otomasi"],[21,2,"Lab. Ekonomi"],[22,2,"R. Storage"],[23,2,"R. Einstein"],[24,2,"R. Newton"],[25,2,"R. Admin S2"],[26,2,"R. Pascasarjana"],[27,2,"R. Rektor"],[28,2,"R. Wakil Rektor"],[29,2,"R. Rektorat"],[30,2,"R. Fasilitas"],[31,2,"R. HRD"],[32,2,"R. Perpustakaan"],[33,2,"Lab. Robotik"],[34,2,"Toilet"],[35,2,"R. Konseling"],
  [36,3,"R. Malaysia"],[37,3,"R. Working Pod"],[38,3,"R. Thailand"],[39,3,"R. India"],[40,3,"R. Server"],[41,3,"R. Philipine"],[42,3,"R. Indonesia"],[43,3,"Studio Asia"],[44,3,"Lab. DKV"],[45,3,"R. UPT Sistem Informasi"],[46,3,"R. Dosen"],[47,3,"R. Biro Kerjasama"],[48,3,"R. FEB"],[49,3,"R. FTD"],[50,3,"R. Kemahasiswaan"],[51,3,"R. Lembaga"],[52,3,"Toilet"],
  [53,4,"R. Wolonggong"],[54,4,"R. Deakin"],[55,4,"R. Melbourne"],[56,4,"R. Curtin"],[57,4,"R. Teknisi"],[58,4,"R. Witconsin"],[59,4,"R. Chicago"],[60,4,"R. Barkley"],[61,4,"R. Harvard 2"],[62,4,"R. Harvard 1"]
];

const initialRooms = rawRooms.map(x => {
  const meta = inferMeta(x[2]);
  return { id: x[0], floor: x[1], name: x[2], category: meta.category, capacity: null, note: "Kapasitas dan fasilitas belum diverifikasi.", status: [3,4,5,6,7,9,10,12,19,20,21,23,24,33,36,37,38,39,41,42,43,44,53,54,55,56,58,59,60,61,62].includes(x[0]) ? "available" : "restricted" };
});

function getRooms() {
  return JSON.parse(localStorage.getItem("avenue_rooms_v2") || "null") || JSON.parse(JSON.stringify(initialRooms));
}
function getRequests() {
  return JSON.parse(localStorage.getItem("avenue_requests_v2") || "[]");
}
function saveAll(rooms, requests) {
  localStorage.setItem("avenue_rooms_v2", JSON.stringify(rooms));
  localStorage.setItem("avenue_requests_v2", JSON.stringify(requests));
}


function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function overlap(x,room,date,start,end){return Number(x.room)===Number(room)&&x.date===date&&x.time<end&&start<x.end&&['pending','occupied'].includes(x.status);}
function slotStatus(r,date,start,end){if(r.status==='restricted')return 'restricted';const matches=getRequests().filter(x=>overlap(x,r.id,date,start,end));return matches.some(x=>x.status==='occupied')?'occupied':matches.length?'pending':'available';}
function selectedSlot(){return [document.getElementById('tenantDate')?.value||localDate(),document.getElementById('tenantTime')?.value||'00:00',document.getElementById('tenantEnd')?.value||'23:59'];}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}

function initTheme() {
  const saved = localStorage.getItem("as_theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  const btn = document.getElementById("themeBtn");
  if (btn) btn.textContent = saved === "dark" ? "☀️ Light" : "🌙 Dark";
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  localStorage.setItem("as_theme", next);
  const btn = document.getElementById("themeBtn");
  if (btn) btn.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
}

function statusLabel(s) {
  return ({available:"Tersedia",pending:"Menunggu",occupied:"Dipesan",restricted:"Tidak dapat dipesan",rejected:"Ditolak",completed:"Selesai"})[s] || s;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}

function closeModal() {
  const m = document.getElementById("detailModal");
  if (m) m.classList.remove("open");
}

function resetDemoData() {
  if (!confirm("Reset semua data ruangan & peminjaman ke kondisi awal?")) return;
  localStorage.removeItem("avenue_rooms_v2");
  localStorage.removeItem("avenue_requests_v2");
  if (typeof reloadState === "function") reloadState();
  showToast("🔄 Data demo berhasil di-reset.");
}

initTheme();
