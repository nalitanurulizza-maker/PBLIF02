
import { useState } from "react";
import {
  Search,
  Eye,
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

export default function PengajuanMagang() {
  const [search, setSearch] = useState("");
  const [selectedPengajuan, setSelectedPengajuan] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [pesan, setPesan] = useState("");

  // Data dummy pengajuan magang
  const dataAwal = [
    {
      id: "PGJ-001",
      nama: "Andi Pratama",
      nim: "3312511001",
      perusahaan: "PT Teknologi Batam",
      jalur: "Mandiri",
      status: "Menunggu",
    },
    {
      id: "PGJ-002",
      nama: "Siti Nurhaliza",
      nim: "3312511002",
      perusahaan: "PT Industri Digital",
      jalur: "Kerja Sama",
      status: "Terverifikasi",
    },
    {
      id: "PGJ-003",
      nama: "Rizky Ramadhan",
      nim: "3312511003",
      perusahaan: "PT Solusi Informatika",
      jalur: "Mandiri",
      status: "Perlu Revisi",
    },
  ];

  const [pengajuan, setPengajuan] = useState(() => {
    try {
      const saved = localStorage.getItem("internasys_pengajuan_demo_v1");
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : dataAwal;
    } catch {
      return dataAwal;
    }
  });

  const bukaDetail = (item) => {
    setSelectedPengajuan(item.id);
    setCatatan(item.catatanRevisi || "");
    setPesan("");
  };

  const simpanStatus = (status) => {
    if (!selectedPengajuan) return;
    if (status === "Perlu Revisi" && !catatan.trim()) {
      setPesan("Tuliskan alasan revisi terlebih dahulu.");
      return;
    }
    const updated = pengajuan.map((item) =>
      item.id === selectedPengajuan
        ? {
            ...item,
            status,
            catatanRevisi: status === "Perlu Revisi" ? catatan.trim() : "",
            diperbaruiPada: new Date().toISOString(),
          }
        : item
    );
    try {
      localStorage.setItem("internasys_pengajuan_demo_v1", JSON.stringify(updated));
    } catch {
      setPesan("Penyimpanan browser gagal. Status belum diubah.");
      return;
    }
    setPengajuan(updated);
    setSelectedPengajuan(null);
    setPesan("");
  };

  const detail = pengajuan.find((item) => item.id === selectedPengajuan);

  const filtered = pengajuan.filter((item) =>
    `${item.nama} ${item.nim} ${item.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const detailRow = (label, value) => (
    <div
      key={label}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 20,
        padding: "13px 0",
        borderBottom: "1px solid #f1f5f9",
      }}
    >
      <span style={{ color: "#64748b", fontSize: 14 }}>
        {label}
      </span>

      <strong
        style={{
          color: "#334155",
          fontSize: 14,
          textAlign: "right",
        }}
      >
        {value}
      </strong>
    </div>
  );

  return (
    <div
      style={{
        padding: 32,
        background: "#f5f7fb",
        minHeight: "100vh",
      }}
    >
      {/* JUDUL HALAMAN */}
      <h1 style={{ color: "#17365d", marginBottom: 8 }}>
        Pengajuan Magang
      </h1>

      <p style={{ color: "#64748b" }}>
        Kelola dan verifikasi pengajuan magang mahasiswa.
      </p>

      {/* KARTU STATISTIK */}
      <div
        style={{
          display: "flex",
          gap: 16,
          marginTop: 28,
          marginBottom: 28,
          flexWrap: "wrap",
        }}
      >
        {[
          {
            title: "Total Pengajuan",
            value: pengajuan.length,
            icon: ClipboardList,
          },
          {
            title: "Menunggu Verifikasi",
            value: pengajuan.filter(
              (item) => item.status === "Menunggu"
            ).length,
            icon: Clock3,
          },
          {
            title: "Terverifikasi",
            value: pengajuan.filter(
              (item) => item.status === "Terverifikasi"
            ).length,
            icon: CheckCircle2,
          },
          {
            title: "Perlu Revisi",
            value: pengajuan.filter(
              (item) => item.status === "Perlu Revisi"
            ).length,
            icon: AlertCircle,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              style={{
                flex: "1 1 180px",
                background: "white",
                padding: 22,
                borderRadius: 14,
                boxShadow: "0 2px 12px #00000008",
              }}
            >
              <Icon size={24} color="#2563eb" />

              <p style={{ color: "#64748b" }}>
                {item.title}
              </p>

              <h2>{item.value}</h2>
            </div>
          );
        })}
      </div>

      {/* TABEL PENGAJUAN */}
      <div
        style={{
          background: "white",
          padding: 24,
          borderRadius: 14,
          overflowX: "auto",
        }}
      >
        <h3>Daftar Pengajuan Mahasiswa</h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            margin: "20px 0",
          }}
        >
          <Search size={20} color="#64748b" />

          <input
            placeholder="Cari nama, NIM, atau status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: 12,
              border: "1px solid #ddd",
              borderRadius: 8,
              width: "100%",
              maxWidth: 350,
            }}
          />
        </div>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
          }}
        >
          <thead style={{ background: "#f1f5f9" }}>
            <tr>
              {[
                "ID",
                "Mahasiswa",
                "Perusahaan",
                "Jalur",
                "Status",
                "Aksi",
              ].map((judul) => (
                <th key={judul} style={{ padding: 14 }}>
                  {judul}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filtered.map((item) => (
              <tr
                key={item.id}
                style={{
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <td style={{ padding: 14 }}>
                  {item.id}
                </td>

                <td style={{ padding: 14 }}>
                  <strong>{item.nama}</strong>

                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 13,
                    }}
                  >
                    {item.nim}
                  </div>
                </td>

                <td style={{ padding: 14 }}>
                  {item.perusahaan}
                </td>

                <td style={{ padding: 14 }}>
                  {item.jalur}
                </td>

                <td style={{ padding: 14 }}>
                  {item.status}
                </td>

                <td style={{ padding: 14 }}>
                  <button
                    onClick={() => bukaDetail(item)}
                    title="Lihat Detail Pengajuan"
                    aria-label={`Lihat detail ${item.nama}`}
                    style={{
                      border: "none",
                      background: "#eff6ff",
                      color: "#2563eb",
                      padding: 10,
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p
            style={{
              textAlign: "center",
              padding: 20,
            }}
          >
            Tidak ada pengajuan ditemukan.
          </p>
        )}
      </div>

      {/* POPUP DETAIL PENGAJUAN */}
      {detail && (
        <div
          onClick={() => setSelectedPengajuan(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail Pengajuan Magang"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              borderRadius: 16,
              padding: 28,
              width: "100%",
              maxWidth: 580,
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow:
                "0 15px 40px rgba(0,0,0,0.15)",
            }}
          >
            {/* HEADER POPUP */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: 16,
                marginBottom: 22,
              }}
            >
              <div>
                <h2
                  style={{
                    color: "#17365d",
                    margin: 0,
                    fontSize: 20,
                  }}
                >
                  Detail Pengajuan Magang
                </h2>

                <p
                  style={{
                    color: "#94a3b8",
                    fontSize: 13,
                    margin: "7px 0 0",
                  }}
                >
                  {detail.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedPengajuan(null)}
                aria-label="Tutup popup"
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: 8,
                  padding: 9,
                  cursor: "pointer",
                  display: "flex",
                }}
              >
                <X size={20} color="#64748b" />
              </button>
            </div>

            {/* INFORMASI MAHASISWA */}
            <h3
              style={{
                color: "#2563eb",
                fontSize: 15,
                marginBottom: 10,
              }}
            >
              Informasi Mahasiswa
            </h3>

            {detailRow(
              "Nama Mahasiswa",
              detail.nama
            )}

            {detailRow(
              "NIM",
              detail.nim
            )}

            {/* INFORMASI PENDAFTARAN */}
            <h3
              style={{
                color: "#2563eb",
                fontSize: 15,
                marginTop: 28,
                marginBottom: 10,
              }}
            >
              Informasi Pendaftaran Magang
            </h3>

            {detailRow(
              "ID Pengajuan",
              detail.id
            )}

            {detailRow(
              "Perusahaan Tujuan",
              detail.perusahaan
            )}

            {detailRow(
              "Jalur Pendaftaran",
              detail.jalur
            )}

            {detailRow(
              "Status Verifikasi",
              detail.status
            )}

            {/* INFORMASI DOKUMEN */}
            <h3
              style={{
                color: "#2563eb",
                fontSize: 15,
                marginTop: 28,
                marginBottom: 10,
              }}
            >
              Dokumen Persyaratan
            </h3>

            <div
              style={{
                background: "#f8fafc",
                border: "1px dashed #cbd5e1",
                borderRadius: 10,
                padding: 18,
                color: "#64748b",
                fontSize: 13,
                lineHeight: 1.6,
              }}
            >
              Belum ada dokumen yang terhubung pada data demo ini.
              Verifikasi pengajuan asli harus dilakukan setelah dokumen
              persyaratan mahasiswa tersedia dan diperiksa.
            </div>

            {/* AKSI VERIFIKASI DEMO */}
            <h3 style={{ color: "#2563eb", fontSize: 15, marginTop: 26 }}>
              Keputusan Koordinator (Demo)
            </h3>
            <p style={{ color: "#64748b", fontSize: 13 }}>
              Perubahan status hanya tersimpan di browser ini. Belum menerbitkan
              borang atau TTE dan belum mengirim notifikasi ke mahasiswa.
            </p>
            {detail.catatanRevisi && detail.status === "Perlu Revisi" && (
              <p style={{ color: "#92400e", background: "#fffbeb", padding: 12, borderRadius: 8 }}>
                Catatan revisi: {detail.catatanRevisi}
              </p>
            )}
            <label htmlFor="catatan-revisi" style={{ display: "block", marginBottom: 8 }}>
              Catatan revisi
            </label>
            <textarea
              id="catatan-revisi"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Jelaskan data atau dokumen yang perlu diperbaiki..."
              rows={3}
              style={{ width: "100%", boxSizing: "border-box", padding: 12, border: "1px solid #cbd5e1", borderRadius: 8 }}
            />
            {pesan && <p role="alert" style={{ color: "#b91c1c" }}>{pesan}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => simpanStatus("Perlu Revisi")}
                style={{ background: "#fff7ed", color: "#9a3412", border: "1px solid #fdba74", padding: "11px 16px", borderRadius: 8, cursor: "pointer" }}
              >
                Minta Revisi
              </button>
              <button
                type="button"
                disabled={detail.status === "Terverifikasi"}
                onClick={() => simpanStatus("Terverifikasi")}
                style={{ background: detail.status === "Terverifikasi" ? "#94a3b8" : "#2563eb", color: "white", border: "none", padding: "11px 16px", borderRadius: 8, cursor: detail.status === "Terverifikasi" ? "not-allowed" : "pointer" }}
              >
                {detail.status === "Terverifikasi" ? "Sudah Terverifikasi" : "Verifikasi (Demo)"}
              </button>
            </div>

            {/* TOMBOL TUTUP */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 28,
              }}
            >
              <button
                onClick={() => setSelectedPengajuan(null)}
                style={{
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  padding: "11px 24px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
