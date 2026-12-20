import { useMemo, useState } from "react";
import {
  Users,
  Clock3,
  CheckCircle2,
  GraduationCap,
  Search,
  Download,
  FileSpreadsheet,
  Eye,
  X,
} from "lucide-react";

import { usePengajuanKoordinator } from "../../services/useKoordinator";
import { bukaBukti } from "../../services/api";
import "../../styles/RekapMagang.css";

const statusClass = {
  "Menunggu Verifikasi": "waiting",
  Terverifikasi: "verified",
  "Perlu Revisi": "revision",
};

export default function RekapMagang() {
  const { data: dataAwal, loading, error } = usePengajuanKoordinator();
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("Semua");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [selected, setSelected] = useState(null);

  const filteredData = useMemo(() => {
    return dataAwal.filter((item) => {
      const keyword = search.toLowerCase();

      const cocokPencarian =
        item.nama.toLowerCase().includes(keyword) ||
        item.nim.includes(keyword) ||
        item.perusahaan.toLowerCase().includes(keyword);

      const cocokKelas =
        filterKelas === "Semua" ||
        item.jenisKelas === filterKelas;

      const cocokStatus =
        filterStatus === "Semua" ||
        item.status === filterStatus ||
        item.penerimaan === filterStatus;

      return (
        cocokPencarian &&
        cocokKelas &&
        cocokStatus
      );
    });
  }, [dataAwal, search, filterKelas, filterStatus]);

  const totalMahasiswa = dataAwal.length;

  const menunggu = dataAwal.filter(
    (item) => item.status === "Menunggu Verifikasi"
  ).length;

  const terverifikasi = dataAwal.filter(
    (item) => item.status === "Terverifikasi"
  ).length;

  const diterima = dataAwal.filter(
    (item) => item.penerimaan === "Diterima Magang"
  ).length;

  // Ekspor data yang sedang tampil ke CSV.
  // File CSV dapat dibuka melalui Microsoft Excel.
  const eksporExcel = () => {
    const header = [
      "ID Pengajuan",
      "NIM",
      "Nama Mahasiswa",
      "Kelas",
      "Jenis Kelas",
      "Jalur Pendaftaran",
      "Perusahaan Tujuan",
      "Status Verifikasi",
      "Status Penerimaan",
    ];

    const baris = filteredData.map((item) => [
      item.id,
      item.nim,
      item.nama,
      item.kelas,
      item.jenisKelas,
      item.jalur,
      item.perusahaan,
      item.status,
      item.penerimaan,
    ]);

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Hindari interpretasi rumus saat dibuka di Excel.
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [header, ...baris]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Rekap_Magang_InternaSys.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <main className="admin-content rekap-page">
      {loading && <p style={{ padding: "0 4px" }}>Memuat data dari server...</p>}
      {error && <p style={{ padding: "0 4px", color: "#dc2626" }}>{error}</p>}
      {/* JUDUL HALAMAN */}
      <div className="rekap-heading">
        <div>
          <h1>Rekap Magang</h1>
          <p>
            Pantau dan rekap data pendaftaran,
            verifikasi, serta penerimaan magang mahasiswa.
          </p>
        </div>

        <button
          className="rekap-export-btn"
          onClick={eksporExcel}
        >
          <Download size={18} />
          Ekspor Excel (CSV)
        </button>
      </div>

      {/* KARTU STATISTIK */}
      <div className="rekap-summary">
        <div className="rekap-summary-card">
          <div className="rekap-summary-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Total Pendaftaran</span>
            <strong>{totalMahasiswa}</strong>
            <small>Data pendaftaran magang</small>
          </div>
        </div>

        <div className="rekap-summary-card">
          <div className="rekap-summary-icon orange">
            <Clock3 size={22} />
          </div>
          <div>
            <span>Menunggu Verifikasi</span>
            <strong>{menunggu}</strong>
            <small>Perlu diperiksa Koordinator</small>
          </div>
        </div>

        <div className="rekap-summary-card">
          <div className="rekap-summary-icon purple">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Terverifikasi</span>
            <strong>{terverifikasi}</strong>
            <small>Sudah disahkan Koordinator</small>
          </div>
        </div>

        <div className="rekap-summary-card">
          <div className="rekap-summary-icon green">
            <GraduationCap size={22} />
          </div>
          <div>
            <span>Diterima Magang</span>
            <strong>{diterima}</strong>
            <small>Sudah konfirmasi penerimaan</small>
          </div>
        </div>
      </div>

      {/* TABEL REKAP */}
      <section className="rekap-table-card">
        <div className="rekap-table-heading">
          <div>
            <h2>Data Rekap Magang Mahasiswa</h2>
            <p>
              Daftar status pendaftaran dan penerimaan
              magang mahasiswa Prodi Informatika.
            </p>
          </div>

          <span>{filteredData.length} Data</span>
        </div>

        <div className="rekap-filters">
          <div className="rekap-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Cari nama, NIM, atau perusahaan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filterKelas}
            onChange={(e) => setFilterKelas(e.target.value)}
            aria-label="Filter jenis kelas"
          >
            <option value="Semua">Semua Kelas</option>
            <option value="Pagi">Kelas Pagi</option>
            <option value="Malam">Kelas Malam</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter status"
          >
            <option value="Semua">Semua Status</option>
            <option value="Menunggu Verifikasi">
              Menunggu Verifikasi
            </option>
            <option value="Terverifikasi">
              Terverifikasi
            </option>
            <option value="Perlu Revisi">
              Perlu Revisi
            </option>
            <option value="Diterima Magang">
              Diterima Magang
            </option>
            <option value="Belum Dikonfirmasi">
              Belum Dikonfirmasi
            </option>
          </select>
        </div>

        <div className="rekap-table-scroll">
          <table className="rekap-table">
            <thead>
              <tr>
                <th>Mahasiswa</th>
                <th>Kelas</th>
                <th>Jalur</th>
                <th>Perusahaan Tujuan</th>
                <th>Status Verifikasi</th>
                <th>Status Penerimaan</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filteredData.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="rekap-identity">
                      <div className="rekap-avatar">
                        {item.nama.charAt(0)}
                      </div>
                      <div>
                        <strong>{item.nama}</strong>
                        <small>{item.nim}</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="rekap-class">
                      <strong>{item.kelas}</strong>
                      <small>{item.jenisKelas}</small>
                    </div>
                  </td>

                  <td>{item.jalur}</td>
                  <td>{item.perusahaan}</td>

                  <td>
                    <span
                      className={`rekap-status ${
                        statusClass[item.status] || "waiting"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`rekap-status ${
                        item.penerimaan === "Diterima Magang"
                          ? "accepted"
                          : "neutral"
                      }`}
                    >
                      {item.penerimaan}
                    </span>
                  </td>

                  <td>
                    <button
                      className="rekap-detail-btn"
                      title="Lihat Detail"
                      aria-label={`Lihat detail ${item.nama}`}
                      onClick={() => setSelected(item)}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={7} className="rekap-empty">
                    Tidak ada data rekap yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="rekap-table-footer">
          <span>
            Menampilkan {filteredData.length} dari{" "}
            {dataAwal.length} data pendaftaran
          </span>

          <span className="rekap-footer-note">
            <FileSpreadsheet size={16} />
            Data rekap InternaSys
          </span>
        </div>
      </section>

      {/* POPUP DETAIL */}
      {selected && (
        <div
          className="rekap-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="rekap-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detail rekap magang"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rekap-modal-header">
              <h2>Detail Rekap Magang</h2>
              <button
                onClick={() => setSelected(null)}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rekap-modal-profile">
              <div className="rekap-avatar large">
                {selected.nama.charAt(0)}
              </div>
              <div>
                <strong>{selected.nama}</strong>
                <span>{selected.nim}</span>
              </div>
            </div>

            <div className="rekap-detail-grid">
              {[
                ["ID Pengajuan", selected.id],
                ["NIM", selected.nim],
                ["Nama Mahasiswa", selected.nama],
                ["Kelas", selected.kelas],
                ["Jenis Kelas", selected.jenisKelas],
                ["Jalur Pendaftaran", selected.jalur],
                ["Perusahaan Tujuan", selected.perusahaan],
                ["Status Verifikasi", selected.status],
                ["Status Penerimaan", selected.penerimaan],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            {selected.namaBukti && (
              <button
                type="button"
                onClick={() =>
                  bukaBukti(selected.dbId).catch((err) => alert(err.message))
                }
                style={{
                  marginTop: 18,
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: 9,
                  border: "1px solid #bfdbfe",
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Buka Bukti Penerimaan ({selected.namaBukti})
              </button>
            )}

            <button
              className="rekap-close-btn"
              onClick={() => setSelected(null)}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </main>
  );
}