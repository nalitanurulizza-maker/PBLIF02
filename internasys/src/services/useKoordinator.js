import { useCallback, useEffect, useState } from "react";
import { panggilApi } from "./api";

const BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export function formatTanggal(teks) {
  if (!teks) return "-";
  const d = new Date(teks);
  if (Number.isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function keBentukTabel(p) {
  return {
    ...p,
    dbId: p.id,
    id: p.kode,
    kelas: p.programStudi || "-",
    jenisKelas: p.kelas || "-",
    penerimaan:
      p.statusPenerimaan === "Diterima" ? "Diterima Magang" : "Belum Dikonfirmasi",
    tanggal: formatTanggal(p.tanggalPengajuan),
  };
}

// Satu baris per mahasiswa (pengajuan terbaru). Data dari API sudah urut id terbaru dulu.
export function terbaruPerMahasiswa(daftar) {
  const sudah = new Set();
  return daftar.filter((item) => {
    if (sudah.has(item.nim)) return false;
    sudah.add(item.nim);
    return true;
  });
}

export function usePengajuanKoordinator() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const json = await panggilApi("/pengajuan");
      setData(json.data.map(keBentukTabel));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  return { data, loading, error, muat };
}