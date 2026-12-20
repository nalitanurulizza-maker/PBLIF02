import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, GraduationCap } from "lucide-react";
import { panggilApi } from "../services/api";

function tanggal(teks) {
  if (!teks) return "-";
  const d = new Date(teks);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function VerifikasiBorang() {
  const [params] = useSearchParams();
  const kode = params.get("k");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(kode));

  useEffect(() => {
    if (!kode) return;
    panggilApi(`/pengajuan/verifikasi/${encodeURIComponent(kode)}`)
      .then((json) => setData(json.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [kode]);

  const baris = (label, nilai) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 16,
        padding: "11px 0",
        borderBottom: "1px solid #edf2f7",
        fontSize: 14,
      }}
    >
      <span style={{ color: "#64748b" }}>{label}</span>
      <strong style={{ color: "#0f172a", textAlign: "right" }}>{nilai}</strong>
    </div>
  );

  const sah = Boolean(data);
  const warna = sah ? "#15803d" : "#b91c1c";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: "40px 16px",
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          background: "#fff",
          borderRadius: 16,
          padding: 28,
          boxShadow: "0 12px 35px rgba(15, 23, 42, 0.08)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: "#0b2a5b",
            marginBottom: 22,
          }}
        >
          <GraduationCap size={26} />
          <strong style={{ fontSize: 18 }}>InternaSys</strong>
          <span style={{ color: "#94a3b8", fontSize: 12 }}>
            Politeknik Negeri Batam
          </span>
        </div>

        {loading && <p>Memeriksa borang...</p>}

        {!loading && (!kode || error) && (
          <div style={{ textAlign: "center", color: warna }}>
            <XCircle size={54} />
            <h2 style={{ margin: "12px 0 6px" }}>Borang Tidak Valid</h2>
            <p style={{ color: "#64748b", fontSize: 14 }}>
              {!kode
                ? "Kode verifikasi tidak ditemukan pada tautan ini."
                : error}
            </p>
          </div>
        )}

        {sah && (
          <>
            <div style={{ textAlign: "center", color: warna, marginBottom: 12 }}>
              <CheckCircle2 size={54} />
              <h2 style={{ margin: "12px 0 6px" }}>Borang Sah</h2>
              <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
                Borang ini disahkan Koordinator Magang melalui InternaSys.
              </p>
            </div>

            {baris("No. Pengajuan", data.kode)}
            {baris("Nama", data.nama)}
            {baris("NIM", data.nim)}
            {baris("Program Studi", data.programStudi || "-")}
            {baris("Perusahaan", data.perusahaan || "-")}
            {baris("Jalur", data.jalur)}
            {baris(
              "Periode Magang",
              `${tanggal(data.tanggalMulai)} – ${tanggal(data.tanggalSelesai)}`
            )}
            {baris("Koordinator", data.koordinator || "-")}
            {baris("Tanggal Pengesahan", tanggal(data.tanggalPengesahan))}
          </>
        )}
      </div>
    </div>
  );
}