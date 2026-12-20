import { useMemo, useState } from "react";
import {
  Search,
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  FileText,
  X,
} from "lucide-react";

import { panggilApi, bukaDokumen } from "../../services/api";
import {
  usePengajuanKoordinator,
  formatTanggal,
} from "../../services/useKoordinator";
import "../../styles/DataMahasiswa.css";
import "../../styles/PengajuanMagang.css";

const statusClass = {
  "Menunggu Verifikasi": "waiting",
  Terverifikasi: "verified",
  "Perlu Revisi": "revision",
};

export default function PengajuanMagang() {
  const { data: pengajuan, loading, error, muat } = usePengajuanKoordinator();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [pesan, setPesan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);

  const perPage = 8;

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase();

    return pengajuan.filter((item) => {
      const cocokCari =
        item.nama.toLowerCase().includes(keyword) ||
        item.nim.includes(keyword) ||
        item.id.toLowerCase().includes(keyword) ||
        (item.perusahaan || "").toLowerCase().includes(keyword) ||
        item.status.toLowerCase().includes(keyword);

      const cocokStatus =
        filterStatus === "Semua" || item.status === filterStatus;

      return cocokCari && cocokStatus;
    });
  }, [pengajuan, search, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));
  const visibleData = filteredData.slice((page - 1) * perPage, page * perPage);

  const detail = pengajuan.find((item) => item.id === selectedId) || null;

  const hitung = (status) =>
    pengajuan.filter((item) => item.status === status).length;

  const bukaDetail = (item) => {
    setSelectedId(item.id);
    setCatatan(item.catatanRevisi || "");
    setPesan("");
  };

  const tutupDetail = () => {
    setSelectedId(null);
    setPesan("");
  };

  const simpanStatus = async (status) => {
    if (!detail || menyimpan) return;

    if (status === "Perlu Revisi" && !catatan.trim()) {
      setPesan("Tuliskan alasan revisi terlebih dahulu.");
      return;
    }

    setMenyimpan(true);
    setPesan("");
    try {
      await panggilApi(`/pengajuan/${detail.dbId}/verifikasi`, {
        method: "PUT",
        json: { status, catatan: catatan.trim() },
      });
      await muat();
      tutupDetail();
    } catch (err) {
      setPesan(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <main className="admin-content mahasiswa-page">
      <div className="mahasiswa-page-heading">
        <div>
          <h1>Pengajuan Magang</h1>
          <p>Kelola dan verifikasi pengajuan magang mahasiswa.</p>
        </div>

        <span className="mahasiswa-heading-label">
          <ClipboardList size={18} />
          Verifikasi Pengajuan
        </span>
      </div>

      {loading && <p>Memuat data dari server...</p>}
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}

      <div className="mahasiswa-summary pengajuan-summary">
        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon blue">
            <ClipboardList size={22} />
          </div>
          <div>
            <span>Total Pengajuan</span>
            <strong>{pengajuan.length}</strong>
            <small>Seluruh pengajuan masuk</small>
          </div>
        </div>

        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon orange">
            <Clock3 size={22} />
          </div>
          <div>
            <span>Menunggu Verifikasi</span>
            <strong>{hitung("Menunggu Verifikasi")}</strong>
            <small>Perlu diperiksa</small>
          </div>
        </div>

        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon green">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Terverifikasi</span>
            <strong>{hitung("Terverifikasi")}</strong>
            <small>Sudah disahkan</small>
          </div>
        </div>

        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon red">
            <AlertCircle size={22} />
          </div>
          <div>
            <span>Perlu Revisi</span>
            <strong>{hitung("Perlu Revisi")}</strong>
            <small>Menunggu perbaikan</small>
          </div>
        </div>
      </div>

      <section className="mahasiswa-table-card">
        <div className="mahasiswa-table-heading">
          <div>
            <h2>Daftar Pengajuan Mahasiswa</h2>
            <p>Periksa data dan dokumen, lalu verifikasi atau minta revisi.</p>
          </div>
          <span>{filteredData.length} Pengajuan</span>
        </div>

        <div className="mahasiswa-filters">
          <div className="mahasiswa-search">
            <Search size={19} />
            <input
              type="search"
              placeholder="Cari nama, NIM, atau perusahaan..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter status"
          >
            <option value="Semua">Semua Status</option>
            <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
            <option value="Terverifikasi">Terverifikasi</option>
            <option value="Perlu Revisi">Perlu Revisi</option>
          </select>
        </div>

        <div className="mahasiswa-table-scroll">
          <table className="mahasiswa-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Mahasiswa</th>
                <th>Perusahaan</th>
                <th>Jalur</th>
                <th>Tanggal</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {visibleData.map((item) => (
                <tr key={item.dbId}>
                  <td>{item.id}</td>
                  <td>
                    <div className="mahasiswa-identity">
                      <div className="mahasiswa-avatar">
                        {item.nama.charAt(0)}
                      </div>
                      <div className="mahasiswa-class">
                        <strong>{item.nama}</strong>
                        <small>{item.nim}</small>
                      </div>
                    </div>
                  </td>
                  <td>{item.perusahaan || "-"}</td>
                  <td>{item.jalur}</td>
                  <td>{item.tanggal}</td>
                  <td>
                    <span
                      className={`mahasiswa-status ${
                        statusClass[item.status] || ""
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="mahasiswa-detail-btn"
                      title="Periksa pengajuan"
                      aria-label={`Periksa pengajuan ${item.id}`}
                      onClick={() => bukaDetail(item)}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {visibleData.length === 0 && (
                <tr>
                  <td colSpan={7} className="mahasiswa-empty">
                    Tidak ada pengajuan yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mahasiswa-table-footer">
          <span>
            Menampilkan {visibleData.length} dari {filteredData.length}{" "}
            pengajuan
          </span>

          <div className="mahasiswa-pagination">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={18} />
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {detail && (
        <div className="mahasiswa-modal-overlay" onClick={tutupDetail}>
          <div
            className="mahasiswa-modal pengajuan-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detail pengajuan"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mahasiswa-modal-header">
              <h2>Detail Pengajuan</h2>
              <button onClick={tutupDetail} aria-label="Tutup detail">
                <X size={20} />
              </button>
            </div>

            <div className="mahasiswa-modal-profile">
              <div className="mahasiswa-avatar large">
                {detail.nama.charAt(0)}
              </div>
              <div>
                <strong>{detail.nama}</strong>
                <span>{detail.nim}</span>
              </div>
            </div>

            <div className="mahasiswa-detail-grid">
              {[
                ["ID Pengajuan", detail.id],
                ["Status", detail.status],
                ["Program Studi", detail.programStudi || "-"],
                ["Kelas", detail.jenisKelas],
                ["Jalur Pendaftaran", detail.jalur],
                ["Perusahaan Tujuan", detail.perusahaan || "-"],
                ["Alamat Perusahaan", detail.alamatPerusahaan || "-"],
                ["Telepon Perusahaan", detail.teleponPerusahaan || "-"],
                [
                  "Periode Magang",
                  `${formatTanggal(detail.tanggalMulai)} – ${formatTanggal(
                    detail.tanggalSelesai
                  )}`,
                ],
                ["Koordinator", detail.koordinator || "-"],
                ["Tanggal Pengajuan", detail.tanggal],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="pengajuan-dokumen">
              <div>
                <FileText size={18} />
                <span>{detail.namaDokumen || "Dokumen persyaratan"}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  bukaDokumen(detail.dbId).catch((err) => setPesan(err.message))
                }
              >
                Buka Dokumen
              </button>
            </div>

            <label className="pengajuan-catatan">
              <span>Catatan revisi untuk mahasiswa</span>
              <textarea
                rows={3}
                placeholder="Wajib diisi jika meminta revisi..."
                value={catatan}
                onChange={(e) => {
                  setCatatan(e.target.value);
                  setPesan("");
                }}
              />
            </label>

            {pesan && <p className="pengajuan-pesan">{pesan}</p>}

            <div className="pengajuan-aksi">
              <button
                type="button"
                className="pengajuan-btn revisi"
                disabled={menyimpan}
                onClick={() => simpanStatus("Perlu Revisi")}
              >
                Minta Revisi
              </button>
              <button
                type="button"
                className="pengajuan-btn verifikasi"
                disabled={detail.status === "Terverifikasi" || menyimpan}
                onClick={() => simpanStatus("Terverifikasi")}
              >
                {detail.status === "Terverifikasi"
                  ? "Sudah Terverifikasi"
                  : menyimpan
                  ? "Menyimpan..."
                  : "Verifikasi"}
              </button>
            </div>

            <button className="mahasiswa-close-btn" onClick={tutupDetail}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </main>
  );
}