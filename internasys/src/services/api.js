// src/services/api.js — pembantu untuk memanggil API InternaSys
const API_URL = "http://localhost:3001/api";

export function ambilSession() {
  try {
    return JSON.parse(localStorage.getItem("internasys_session") || "null");
  } catch {
    return null;
  }
}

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

export async function bukaBukti(id) {
  const session = ambilSession();
  const response = await fetch(`${API_URL}/pengajuan/${id}/bukti`, {
    headers: { Authorization: `Bearer ${session?.token}` },
  });

  if (!response.ok) throw new Error("Bukti penerimaan tidak dapat dibuka.");

  const blob = await response.blob();
  window.open(URL.createObjectURL(blob), "_blank");
}

// Ambil gambar dari API (butuh token). Mengembalikan Blob, atau null bila 404.
async function ambilBlob(path) {
  const session = ambilSession();
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${session?.token}` },
    });
  } catch {
    throw new Error("Tidak dapat terhubung ke server.");
  }

  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Gagal mengambil gambar.");
  return response.blob();
}

// QR TTE koordinator dari sebuah pengajuan, sebagai data URL (untuk dicetak di borang)
export async function ambilQrTteBorang(idPengajuan) {
  const blob = await ambilBlob(`/tte/pengajuan/${idPengajuan}`);
  if (!blob) return "";

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Pratinjau QR TTE milik koordinator yang login (URL objek, atau "" bila belum ada)
export async function ambilQrTteSaya() {
  const blob = await ambilBlob("/tte/saya/gambar");
  return blob ? URL.createObjectURL(blob) : "";
}