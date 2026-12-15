const ADMIN_PIN = "1234";

function checkSession() {
  if (sessionStorage.getItem("as_admin_auth") === "true") {
    document.getElementById("pinGate").classList.add("unlocked");
  }
}

function unlockAdmin(e) {
  e.preventDefault();
  const val = document.getElementById("pinInput").value.trim();
  if (val === ADMIN_PIN) {
    sessionStorage.setItem("as_admin_auth", "true");
    document.getElementById("pinGate").classList.add("unlocked");
    showToast("🔓 Selamat datang di Dashboard Admin.");
  } else {
    showToast("❌ PIN salah! Gunakan PIN demo: 1234");
  }
}

function lockAdmin() {
  sessionStorage.removeItem("as_admin_auth");
  document.getElementById("pinInput").value = "";
  document.getElementById("pinGate").classList.remove("unlocked");
}

let rooms = getRooms();
let requests = getRequests();
let floor = "all";

function reloadState() {
  rooms = getRooms();
  requests = getRequests();
  render();
}

function setFloor(f, el) {
  floor = f;
  document.querySelectorAll("#floorTabs .chip").forEach(b => b.classList.remove("active"));
  el.classList.add("active");
  render();
}

function roomName(id) {
  const r = rooms.find(a => a.id === Number(id));
  return r ? `#${r.id} ${r.name}` : "Ruangan dihapus";
}

function render() {
  rooms = getRooms();
  requests = getRequests();

  const counts = { available: 0, pending: 0, occupied: 0 };
  rooms.forEach(r => counts[slotStatus(r,localDate(),"00:00","23:59")] = (counts[slotStatus(r,localDate(),"00:00","23:59")] || 0) + 1);

  document.getElementById("totalCount").textContent = rooms.length;
  document.getElementById("availableCount").textContent = counts.available;
  document.getElementById("pendingCount").textContent = counts.pending;
  document.getElementById("occupiedCount").textContent = counts.occupied;
  document.getElementById("notifCount").textContent = counts.pending;

  const occPct = rooms.filter(r=>r.status!=="restricted").length ? Math.round(((counts.occupied + counts.pending) / rooms.filter(r=>r.status!=="restricted").length) * 100) : 0;
  document.getElementById("occupancyPct").textContent = occPct + "%";
  document.getElementById("occupancyBar").style.width = occPct + "%";

  const q = document.getElementById("searchBox").value.toLowerCase();
  const cat = document.getElementById("categoryFilter").value;
  const sf = document.getElementById("statusFilter").value;

  const filtered = rooms.filter(r =>
    (floor === "all" || r.floor === floor) &&
    (cat === "all" || r.category === cat) &&
    (`${r.id} ${r.name} ${r.note} ${r.category}`.toLowerCase().includes(q)) &&
    (sf === "all" || slotStatus(r,localDate(),"00:00","23:59") === sf)
  );

  document.getElementById("resultCounter").textContent = `Menampilkan ${filtered.length} ruangan`;

  document.getElementById("roomGrid").innerHTML = filtered.length ? filtered.map(r => `
    <article class="room-card">
      <div>
        <div class="room-meta">
          <span>#${r.id} · LANTAI ${r.floor}</span>
          <span class="cat-tag">${esc(r.category)}</span>
        </div>
        <h4>${esc(r.name)}</h4>
        <p class="room-desc">${esc(r.note || "Belum diverifikasi")}</p>
        <div class="room-specs">
          <span>👥 Kapasitas: ${r.capacity ? r.capacity + " orang" : "Belum diketahui"}</span>
        </div>
      </div>
      <div>
        <span class="status-badge st-${slotStatus(r,localDate(),"00:00","23:59")}">${statusLabel(slotStatus(r,localDate(),"00:00","23:59"))}</span>
        <div class="card-actions">
          <button class="btn btn-sec" onclick="openDetail(${r.id})">Detail</button>
          <button class="btn btn-sec" onclick="editRoom(${r.id})">Edit</button>
          <button class="btn btn-danger" onclick="deleteRoom(${r.id})">Hapus</button>
        </div>
      </div>
    </article>
  `).join("") : '<div class="empty-state">Tidak ada ruangan yang cocok dengan filter.</div>';

  document.getElementById("reqBadge").textContent = `${requests.length} Permintaan`;
  document.getElementById("requestList").innerHTML = requests.length ? requests.slice().reverse().map(x => `
    <div class="req-item">
      <div class="req-top">
        <strong>${esc(x.name)} — ${esc(roomName(x.room))}</strong>
        <span class="status-badge st-${x.status}">${statusLabel(x.status)}</span>
      </div>
      <p>📅 ${esc(x.date)} · ⏰ ${esc(x.time)}–${esc(x.end)} · 📞 ${esc(x.contact)}<br>📝 ${esc(x.purpose)}${x.file ? `<br>📎 Berkas: ${esc(x.file)}` : ""}</p>
      ${x.status === "pending" ? `
        <div style="display:flex;gap:8px">
          <button class="btn" onclick="decide(${x.id},'occupied')">✓ Setujui</button>
          <button class="btn btn-danger" onclick="decide(${x.id},'rejected')">✕ Tolak</button>
        </div>` : x.status === "occupied" ? `
        <button class="btn btn-sec" onclick="decide(${x.id},'completed')">Selesaikan / Kosongkan Ruangan</button>
      ` : ""}
    </div>
  `).join("") : '<div class="empty-state">Belum ada permintaan peminjaman ruangan yang masuk.</div>';
}

function openDetail(id) {
  const r = rooms.find(a => a.id === id);
  if (!r) return;
  document.getElementById("modalTitle").textContent = `#${r.id} — ${r.name}`;
  document.getElementById("modalBody").innerHTML = `
    <p style="margin-top:0;color:var(--muted)">Lokasi: <strong>Lantai ${r.floor}</strong> · Kategori: <strong>${esc(r.category)}</strong></p>
    <p>Kapasitas Maksimal: <strong>${r.capacity ? r.capacity + " orang" : "Belum diketahui"}</strong></p>
    <p>Fasilitas &amp; Catatan:<br><span style="color:var(--muted)">${esc(r.note || "Standar kampus ITB ASIA")}</span></p>
    <p>Status Saat Ini: <span class="status-badge st-${slotStatus(r,localDate(),"00:00","23:59")}">${statusLabel(slotStatus(r,localDate(),"00:00","23:59"))}</span></p>
    <div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end">
      <button class="btn btn-sec" onclick="closeModal();editRoom(${r.id})">Edit Ruangan</button>
      <button class="btn btn-sec" onclick="closeModal()">Tutup</button>
    </div>
  `;
  document.getElementById("detailModal").classList.add("open");
}

function saveRoom(e) {
  e.preventDefault();
  rooms = getRooms();
  requests = getRequests();
  const id = Number(document.getElementById("roomNumber").value);
  const old = Number(document.getElementById("editId").value);
  const name = document.getElementById("roomName").value.trim();
  const floorVal = Number(document.getElementById("roomFloor").value);
  const category = document.getElementById("roomCategory").value;
  const capacity = Number(document.getElementById("roomCapacity").value) || null;
  const note = document.getElementById("roomNote").value.trim();

  if (rooms.some(r => r.id === id && r.id !== old) || (old && old !== id)) {
    showToast("⚠️ Nomor ruangan sudah terdaftar!");
    return;
  }
  if (old) {
    const r = rooms.find(a => a.id === old);
    if (r) {
      Object.assign(r, { id, name, floor: floorVal, category, capacity, note });
      showToast("✅ Data ruangan berhasil diperbarui.");
    }
  } else {
    rooms.push({ id, floor: floorVal, name, category, capacity, note, status: "available" });
    rooms.sort((a, b) => a.id - b.id);
    showToast("✅ Ruangan baru berhasil ditambahkan.");
  }
  saveAll(rooms, requests);
  resetRoomForm();
  render();
}

function editRoom(id) {
  const r = rooms.find(a => a.id === id);
  if (!r) return;
  document.getElementById("formModeTitle").textContent = `Edit Ruangan #${r.id}`;
  document.getElementById("editId").value = id;
  document.getElementById("roomNumber").value = r.id;
  document.getElementById("roomFloor").value = r.floor;
  document.getElementById("roomCategory").value = r.category || "Ruang Kelas";
  document.getElementById("roomCapacity").value = r.capacity || "Belum diketahui";
  document.getElementById("roomName").value = r.name;
  document.getElementById("roomNote").value = r.note || "";
  document.getElementById("roomFormPanel").scrollIntoView();
}

function resetRoomForm() {
  document.getElementById("formModeTitle").textContent = "Tambah / Edit Ruangan";
  document.getElementById("roomForm").reset();
  document.getElementById("editId").value = "";
}

function deleteRoom(id) {
  if(getRequests().some(x=>Number(x.room)===id)){showToast("Ruangan memiliki riwayat pengajuan");return;}
  if (!confirm(`Hapus ruangan #${id} dari daftar?`)) return;
  rooms = getRooms().filter(r => r.id !== id);
  saveAll(rooms, getRequests());
  render();
  showToast("🗑️ Ruangan telah dihapus.");
}

function decide(id, result) {
  rooms = getRooms();
  requests = getRequests();
  const x = requests.find(a => a.id === id);
  if (!x) return;
  if(result==="occupied" && (!rooms.some(r=>r.id===Number(x.room)&&r.status!=="restricted") || x.status!=="pending" || requests.some(y=>y.id!==x.id && y.status==="occupied" && overlap(y,x.room,x.date,x.time,x.end)))) {showToast("Jadwal bentrok atau status tidak valid");return;}
  if(result==="rejected" && x.status!=="pending" || result==="completed" && x.status!=="occupied")return;
  x.status = result;
  saveAll(rooms, requests);
  render();
  showToast(result === "occupied" ? "✅ Peminjaman disetujui." : "ℹ️ Status ruangan dikembalikan ke Tersedia.");
}

function exportCSV() {
  const header = "No,Lantai,Nama Ruangan,Kategori,Kapasitas,Status,Fasilitas\n";
  const rows = getRooms().map(r => `${r.id},${r.floor},"${r.name}","${r.category}",${r.capacity || "Belum diketahui"},${statusLabel(r.status)},"${(r.note || '').replace(/"/g, '""')}"`).join("\n");
  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Laporan_Ruangan_AVENUE.csv";
  a.click();
  URL.revokeObjectURL(url);
  showToast("📥 File CSV berhasil diunduh.");
}

checkSession();
render();
window.addEventListener("storage", render);
