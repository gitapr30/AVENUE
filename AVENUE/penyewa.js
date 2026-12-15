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

  const availCount = rooms.filter(r => slotStatus(r,...selectedSlot()) === "available").length;
  const approvedCount = requests.filter(x => x.status === "occupied").length;

  document.getElementById("totalCount").textContent = rooms.length;
  document.getElementById("availableCount").textContent = availCount;
  document.getElementById("myTotalCount").textContent = requests.length;
  document.getElementById("myApprovedCount").textContent = approvedCount;

  const q = document.getElementById("searchBox").value.toLowerCase();
  const cat = document.getElementById("categoryFilter").value;

  const filtered = rooms.filter(r =>
    (document.getElementById("showRestricted").checked || r.status !== "restricted") &&
    (floor === "all" || r.floor === floor) &&
    (cat === "all" || r.category === cat) &&
    (`${r.id} ${r.name} ${r.note} ${r.category}`.toLowerCase().includes(q))
  );

  document.getElementById("resultCounter").textContent = `Menampilkan ${filtered.length} ruangan kandidat · status sesuai tanggal/jam`;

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
        <span class="status-badge st-${slotStatus(r,...selectedSlot())}">${statusLabel(slotStatus(r,...selectedSlot()))}</span><p>${getRequests().filter(x=>Number(x.room)===r.id && x.date===selectedSlot()[0] && ["pending","occupied"].includes(x.status)).map(x=>`${esc(x.time)}–${esc(x.end)} · ${x.status==="occupied"?esc(x.purpose):"Menunggu persetujuan"}`).join("<br>")}</p>
        <div class="card-actions">
          <button class="btn btn-sec" onclick="openDetail(${r.id})">Detail</button>
          <button class="btn" ${slotStatus(r,...selectedSlot())!=="available"?"disabled":""} onclick="chooseRoom(${r.id})">Ajukan</button>
        </div>
      </div>
    </article>
  `).join("") : '<div class="empty-state">Tidak ada ruangan tersedia yang cocok dengan pencarian Anda.</div>';

  const currentVal = document.getElementById("tenantRoom").value;
  document.getElementById("tenantRoom").innerHTML = '<option value="">-- Pilih ruangan tersedia --</option>' +
    rooms.filter(r => slotStatus(r,...selectedSlot()) === "available").map(r => `<option value="${r.id}">#${r.id} · ${esc(r.name)} (Lantai ${r.floor})</option>`).join("");
  if (currentVal) document.getElementById("tenantRoom").value = currentVal;

  document.getElementById("myRequests").innerHTML = requests.length ? requests.slice().reverse().map(x => `
    <div class="req-item">
      <div class="req-top">
        <strong>${esc(roomName(x.room))}</strong>
        <span class="status-badge st-${x.status}">${statusLabel(x.status)}</span>
      </div>
      <p>📅 ${esc(x.date)} · ⏰ ${esc(x.time)}–${esc(x.end)}<br>📝 ${esc(x.purpose)}</p>
    </div>
  `).join("") : '<p style="color:var(--muted);font-size:12px">Belum ada riwayat pengajuan peminjaman.</p>';
}

function openDetail(id) {
  const r = rooms.find(a => a.id === id);
  if (!r) return;
  document.getElementById("modalTitle").textContent = `#${r.id} — ${r.name}`;
  document.getElementById("modalBody").innerHTML = `
    <p style="margin-top:0;color:var(--muted)">Lokasi: <strong>Lantai ${r.floor}</strong> · Kategori: <strong>${esc(r.category)}</strong></p>
    <p>Kapasitas Maksimal: <strong>${r.capacity ? r.capacity + " orang" : "Belum diketahui"}</strong></p>
    <p>Fasilitas &amp; Catatan:<br><span style="color:var(--muted)">${esc(r.note || "Standar kampus ITB ASIA")}</span></p>
    <p>Status Slot: <span class="status-badge st-${slotStatus(r,...selectedSlot())}">${statusLabel(slotStatus(r,...selectedSlot()))}</span></p>
    <div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end">
      <button class="btn" onclick="closeModal();chooseRoom(${r.id})">Pilih Ruangan Ini</button>
      <button class="btn btn-sec" onclick="closeModal()">Tutup</button>
    </div>
  `;
  document.getElementById("detailModal").classList.add("open");
}

function chooseRoom(id) {
  document.getElementById("tenantRoom").value = id;
  document.getElementById("tenantFormPanel").scrollIntoView();
  showToast(`Ruangan #${id} dipilih pada formulir.`);
}

function submitRequest(e) {
  e.preventDefault();
  rooms = getRooms();
  requests = getRequests();
  const room = Number(document.getElementById("tenantRoom").value);
  const r = rooms.find(a => a.id === room);
  const [date,start,end]=selectedSlot();
  if (!r || date<localDate() || start>=end || slotStatus(r,date,start,end)!=="available") {
    showToast("⚠️ Ruangan sudah tidak tersedia. Silakan pilih ruangan lain.");
    render();
    return;
  }
  const file = document.getElementById("tenantFile").files[0];
  requests.push({
    id: Date.now(),
    name: document.getElementById("tenantName").value.trim(),
    contact: document.getElementById("tenantContact").value.trim(),
    room,
    date: document.getElementById("tenantDate").value,
    time: start, end,
    purpose: document.getElementById("tenantPurpose").value.trim(),
    file: file ? file.name : "",
    status: "pending"
  });

  saveAll(rooms, requests);
  document.getElementById("tenantForm").reset();
  document.getElementById("tenantDate").value=localDate();
  render();
  showToast("📩 Pengajuan terkirim! Menunggu validasi Admin.");
}

function getLocation() {
  const el = document.getElementById("locationResult");
  if (!navigator.geolocation) {
    el.textContent = "Browser tidak mendukung fitur GPS.";
    return;
  }
  el.textContent = "Mengambil koordinat lokasi...";
  navigator.geolocation.getCurrentPosition(
    p => { el.textContent = `📍 Lat: ${p.coords.latitude.toFixed(5)} · Lng: ${p.coords.longitude.toFixed(5)}`; },
    () => { el.textContent = "Izin lokasi ditolak oleh browser."; }
  );
}

document.getElementById("tenantDate").value=localDate();
render();
window.addEventListener("storage", render);
