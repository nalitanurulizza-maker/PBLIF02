import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { panggilApi } from "../services/api";
import "../styles/NotifikasiBell.css";

// Halaman tujuan saat notifikasi diklik
const TUJUAN = {
  pengajuan_baru: "/koordinator/pengajuan",
  revisi_dikirim: "/koordinator/pengajuan",
  konfirmasi_masuk: "/koordinator/rekap",
  perlu_revisi: "/mahasiswa/revisi",
  terverifikasi: "/mahasiswa/borang",
};

function waktuRelatif(iso) {
  if (!iso) return "";
  const selisih = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (selisih < 60) return "Baru saja";
  if (selisih < 3600) return `${Math.floor(selisih / 60)} menit lalu`;
  if (selisih < 86400) return `${Math.floor(selisih / 3600)} jam lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotifikasiBell({ className = "", ukuran = 20 }) {
  const navigate = useNavigate();
  const [terbuka, setTerbuka] = useState(false);
  const [daftar, setDaftar] = useState([]);
  const [belumDibaca, setBelumDibaca] = useState(0);
  const kotak = useRef(null);

  const muat = useCallback(async () => {
    try {
      const json = await panggilApi("/notifikasi");
      setDaftar(json.data);
      setBelumDibaca(json.belumDibaca);
    } catch {
      // gagal sementara (server mati / koneksi putus): abaikan, coba lagi nanti
    }
  }, []);

  // Cek notifikasi baru tiap 30 detik
  useEffect(() => {
    muat();
    const timer = setInterval(muat, 30000);
    return () => clearInterval(timer);
  }, [muat]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    if (!terbuka) return;
    const tutup = (e) => {
      if (kotak.current && !kotak.current.contains(e.target)) setTerbuka(false);
    };
    document.addEventListener("mousedown", tutup);
    return () => document.removeEventListener("mousedown", tutup);
  }, [terbuka]);

  const toggle = () => {
    if (!terbuka) muat();
    setTerbuka(!terbuka);
  };

  const bukaNotifikasi = async (item) => {
    setTerbuka(false);
    if (!item.dibaca) {
      setDaftar((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, dibaca: true } : n))
      );
      setBelumDibaca((n) => Math.max(0, n - 1));
      panggilApi(`/notifikasi/${item.id}/baca`, { method: "PUT" }).catch(() => {});
    }
    if (TUJUAN[item.tipe]) navigate(TUJUAN[item.tipe]);
  };

  const bacaSemua = async () => {
    setDaftar((prev) => prev.map((n) => ({ ...n, dibaca: true })));
    setBelumDibaca(0);
    panggilApi("/notifikasi/baca-semua", { method: "PUT" }).catch(() => {});
  };

  return (
    <div className="notif-wrap" ref={kotak}>
      <button
        type="button"
        className={`notif-button ${className}`}
        aria-label={
          belumDibaca > 0
            ? `Notifikasi, ${belumDibaca} belum dibaca`
            : "Notifikasi"
        }
        aria-expanded={terbuka}
        onClick={toggle}
      >
        <Bell size={ukuran} />
        {belumDibaca > 0 && (
          <span className="notif-badge">
            {belumDibaca > 9 ? "9+" : belumDibaca}
          </span>
        )}
      </button>

      {terbuka && (
        <div className="notif-panel" role="dialog" aria-label="Daftar notifikasi">
          <div className="notif-panel-header">
            <strong>Notifikasi</strong>
            {belumDibaca > 0 && (
              <button type="button" onClick={bacaSemua}>
                <CheckCheck size={15} />
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="notif-list">
            {daftar.length === 0 && (
              <p className="notif-empty">Belum ada notifikasi.</p>
            )}

            {daftar.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`notif-item ${item.dibaca ? "" : "unread"}`}
                onClick={() => bukaNotifikasi(item)}
              >
                <span className="notif-item-title">{item.judul}</span>
                <span className="notif-item-text">{item.pesan}</span>
                <small>{waktuRelatif(item.waktu)}</small>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}