import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Search,
  Eye,
  X,
  Building2,
  CalendarDays,
  FileText,
  Info,
} from "lucide-react";
import { panggilApi, bukaDokumen } from "../../services/api";
import "../../styles/StatusPengajuan.css";

function formatTanggal(tanggal) {
  if (!tanggal) return "-";
  const hasil = new Date(tanggal);
  return Number.isNaN(hasil.getTime())
    ? tanggal
    : hasil.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
}

function labelStatus(status) {
  if (status === "Terverifikasi" || status === "Disetujui") {
    return "Terverifikasi";
  }
  if (status === "Perlu Revisi") return "Perlu Revisi";
  return "Menunggu Verifikasi";
}

export default function StatusPengajuan() {
  const [pengajuan, setPengajuan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [selected, setSelected] = useState(null);

  // Ambil pengajuan milik mahasiswa yang login dari API
  useEffect(() => {
    panggilApi("/pengajuan/saya")
      .then((hasil) => setPengajuan(hasil.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const menunggu = pengajuan.filter(
    (item) => labelStatus(item.status) === "Menunggu Verifikasi"
  ).length;

  const terverifikasi = pengajuan.filter(
    (item) => labelStatus(item.status) === "Terverifikasi"
  ).length;

  const revisi = pengajuan.filter(
    (item) => labelStatus(item.status) === "Perlu Revisi"
  ).length;

  const filtered = pengajuan.filter((item) => {
    const keyword =
      `${item.kode || ""} ${item.perusahaan || ""} ${item.nama || ""}`
        .toLowerCase();

    const sesuaiSearch = keyword.includes(search.toLowerCase());
    const sesuaiFilter =
      filter === "Semua" || labelStatus(item.status) === filter;

    return sesuaiSearch && sesuaiFilter;
  });

  const ringkasan = [
    {
      label: "Total Pengajuan",
      jumlah: pengajuan.length,
      icon: ClipboardList,
      warna: "blue",
    },
    {
      label: "Menunggu Verifikasi",
      jumlah: menunggu,
      icon: Clock3,
      warna: "orange",
    },
    {
      label: "Terverifikasi",
      jumlah: terverifikasi,
      icon: CheckCircle2,
      warna: "green",
    },
    {
      label: "Perlu Revisi",
      jumlah: revisi,
      icon: AlertCircle,
      warna: "red",
    },
  ];

  const detail = (label, value) => (
    <div className="status-detail-row" key={label}>
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  );

  return (
    <div className="status-page">
      <div className="status-heading">
        <div>
          <h1>Status Pengajuan Magang</h1>
          <p>
            Pantau perkembangan pengajuan dan hasil pemeriksaan
            Koordinator Magang.
          </p>
        </div>
        <div className="status-heading-icon">
          <ClipboardList size={25} />
        </div>
      </div>

      <div className="status-summary">
        {ringkasan.map(({ label, jumlah, icon: Icon, warna }) => (
          <div className="status-summary-card" key={label}>
            <div className={`status-summary-icon ${warna}`}>
              <Icon size={20} />
            </div>
            <span>{label}</span>
            <strong>{jumlah}</strong>
          </div>
        ))}
      </div>

      <div className="status-info">
        <Info size={19} />
        <span>
          Status Terverifikasi berarti pengajuan telah disetujui
          Koordinator Magang, bukan berarti sudah diterima oleh perusahaan.
        </span>
      </div>

      <section className="status-table-card">
        <div className="status-table-heading">
          <div>
            <h2>Riwayat Pengajuan</h2>
            <p>Daftar pengajuan magang yang telah kamu kirim.</p>
          </div>
        </div>

        <div className="status-toolbar">
          <div className="status-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Cari ID atau perusahaan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="Menunggu Verifikasi">
              Menunggu Verifikasi
            </option>
            <option value="Terverifikasi">Terverifikasi</option>
            <option value="Perlu Revisi">Perlu Revisi</option>
          </select>
        </div>

        <div className="status-table-scroll">
          <table className="status-table">
            <thead>
              <tr>
                <th>ID Pengajuan</th>
                <th>Perusahaan</th>
                <th>Jalur</th>
                <th>Tanggal Pengajuan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="status-empty">
                    {loading
                      ? "Memuat data dari server..."
                      : error
                      ? error
                      : pengajuan.length === 0
                      ? "Belum ada pengajuan magang. Silakan isi formulir Pengajuan Magang terlebih dahulu."
                      : "Tidak ada pengajuan yang sesuai pencarian."}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="status-id">{item.kode}</td>
                    <td>
                      <div className="status-company">
                        <Building2 size={16} />
                        {item.perusahaan || "-"}
                      </div>
                    </td>
                    <td>{item.jalur || "-"}</td>
                    <td>{formatTanggal(item.tanggalPengajuan)}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          labelStatus(item.status) === "Terverifikasi"
                            ? "verified"
                            : labelStatus(item.status) === "Perlu Revisi"
                            ? "revision"
                            : "pending"
                        }`}
                      >
                        {labelStatus(item.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        className="status-detail-button"
                        onClick={() => setSelected(item)}
                        title="Lihat detail"
                      >
                        <Eye size={17} />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div
          className="status-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="status-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detail Pengajuan"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="status-modal-heading">
              <div>
                <h2>Detail Pengajuan</h2>
                <p>{selected.kode}</p>
              </div>
              <button
                className="status-close"
                onClick={() => setSelected(null)}
                aria-label="Tutup"
              >
                <X size={21} />
              </button>
            </div>

            <div className="status-modal-content">
              <h3><FileText size={18} /> Data Mahasiswa</h3>
              {detail("Nama", selected.nama)}
              {detail("NIM", selected.nim)}
              {detail("Program Studi", selected.programStudi)}
              {detail("Kelas", selected.kelas)}

              <h3><Building2 size={18} /> Informasi Magang</h3>
              {detail("Perusahaan", selected.perusahaan)}
              {detail("Alamat Perusahaan", selected.alamatPerusahaan)}
              {detail("Jalur", selected.jalur)}
              {detail("Koordinator", selected.koordinator)}

              <h3><CalendarDays size={18} /> Periode Magang</h3>
              {detail("Tanggal Mulai", formatTanggal(selected.tanggalMulai))}
              {detail("Tanggal Selesai", formatTanggal(selected.tanggalSelesai))}
              {detail("Dokumen", selected.namaDokumen)}
              <button
                type="button"
                className="status-detail-button"
                style={{ marginTop: 8 }}
                onClick={() =>
                  bukaDokumen(selected.id).catch((err) => alert(err.message))
                }
              >
                Buka dokumen
              </button>

              <h3><ClipboardList size={18} /> Status Pengajuan</h3>
              {detail("Status Verifikasi", labelStatus(selected.status))}
              {detail(
                "Tanggal Pengajuan",
                formatTanggal(selected.tanggalPengajuan)
              )}

              {selected.catatanRevisi && (
                <div className="status-revision-note">
                  <strong>Catatan Koordinator</strong>
                  <p>{selected.catatanRevisi}</p>
                </div>
              )}
            </div>

            <div className="status-modal-footer">
              <button onClick={() => setSelected(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}