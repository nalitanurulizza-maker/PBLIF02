// src/services/api.js — pembantu untuk memanggil API InternaSys
const API_URL = "http://localhost:3001/api";

export function ambilSession() {
  try {
    return JSON.parse(localStorage.getItem("internasys_session") || "null");
  } catch {
    return null;
  }
}

// Panggil API dengan token login.
// - json: kirim data JSON
// - form: kirim FormData (dipakai kalau ada file)
// Mengembalikan isi balasan, atau melempar Error berisi pesan yang bisa ditampilkan.
export async function panggilApi(path, { method = "GET", json, form } = {}) {
  const session = ambilSession();
  const headers = {};
  let body;

  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  if (json) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }
  if (form) body = form;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body });
  } catch {
    throw new Error("Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.");
  }

  const data = await response.json().catch(() => ({}));

  // Token tidak ada / kedaluwarsa: kembali ke halaman login
  if (response.status === 401) {
    localStorage.removeItem("internasys_session");
    window.location.href = "/login";
    throw new Error("Sesi berakhir, silakan login ulang.");
  }

  if (!response.ok) {
    throw new Error(data.message || `Permintaan gagal (HTTP ${response.status})`);
  }

  return data;
}

// Buka dokumen pengajuan di tab baru (butuh token, jadi diambil lewat fetch dulu)
export async function bukaDokumen(id) {
  const session = ambilSession();
  const response = await fetch(`${API_URL}/pengajuan/${id}/dokumen`, {
    headers: { Authorization: `Bearer ${session?.token}` },
  });

  if (!response.ok) throw new Error("Dokumen tidak dapat dibuka.");

  const blob = await response.blob();
  window.open(URL.createObjectURL(blob), "_blank");
}