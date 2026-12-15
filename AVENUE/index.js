function updateSummary() {
  const rooms = getRooms();
  const counts = { available: 0, pending: 0, occupied: 0 };
  rooms.forEach(r => counts[slotStatus(r,localDate(),"00:00","23:59")] = (counts[slotStatus(r,localDate(),"00:00","23:59")] || 0) + 1);
  document.getElementById("totalCount").textContent = rooms.length;
  document.getElementById("availableCount").textContent = counts.available;
  document.getElementById("pendingCount").textContent = counts.pending;
  document.getElementById("occupiedCount").textContent = counts.occupied;
  const occPct = rooms.filter(r=>r.status!=="restricted").length ? Math.round(((counts.occupied + counts.pending) / rooms.filter(r=>r.status!=="restricted").length) * 100) : 0;
  document.getElementById("occupancyPct").textContent = occPct + "%";
  document.getElementById("occupancyBar").style.width = occPct + "%";
}
updateSummary();
window.addEventListener("storage", updateSummary);
