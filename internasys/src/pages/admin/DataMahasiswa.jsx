
import { useMemo, useState } from "react";
import {
  Search,
  Users,
  GraduationCap,
  Clock3,
  CheckCircle2,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import "../../styles/DataMahasiswa.css";

const dataMahasiswa = [
  {
    nim: "3312511001",
    nama: "Andi Pratama",
    kelas: "IF-3A",
    jenisKelas: "Pagi",
    jalur: "Mandiri",
    perusahaan: "PT Teknologi Batam",
    status: "Menunggu Verifikasi",
  },
  {
    nim: "3312511002",
    nama: "Siti Nurhaliza",
    kelas: "IF-3B",
    jenisKelas: "Pagi",
    jalur: "Kerja Sama",
    perusahaan: "PT Digital Indonesia",
    status: "Terverifikasi",
  },
  {
    nim: "3312511003",
    nama: "Rizky Ramadhan",
    kelas: "IF-3M",
    jenisKelas: "Malam",
    jalur: "Mandiri",
    perusahaan: "PT Solusi Informatika",
    status: "Perlu Revisi",
  },
  {
    nim: "3312511004",
    nama: "Putri Amelia",
    kelas: "IF-3A",
    jenisKelas: "Pagi",
    jalur: "Kerja Sama",
    perusahaan: "PT Teknologi Batam",
    status: "Diterima Magang",
  },
  {
    nim: "3312511005",
    nama: "Budi Santoso",
    kelas: "IF-3M",
    jenisKelas: "Malam",
    jalur: "Mandiri",
    perusahaan: "PT Cipta Digital",
    status: "Menunggu Verifikasi",
  },
  {
    nim: "3312511006",
    nama: "Nadia Safitri",
    kelas: "IF-3B",
    jenisKelas: "Pagi",
    jalur: "Mandiri",
    perusahaan: "PT Inovasi Nusantara",
    status: "Diterima Magang",
  },
];

const statusClass = {
  "Menunggu Verifikasi": "waiting",
  Terverifikasi: "verified",
  "Perlu Revisi": "revision",
  "Diterima Magang": "accepted",
};

export default function DataMahasiswa() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterKelas, setFilterKelas] = useState("Semua");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const perPage = 5;

  const filteredData = useMemo(() => {
    return dataMahasiswa.filter((item) => {
      const keyword = search.toLowerCase();

      const matchSearch =
        item.nama.toLowerCase().includes(keyword) ||
        item.nim.includes(keyword) ||
        item.perusahaan.toLowerCase().includes(keyword);

      const matchStatus =
        filterStatus === "Semua" ||
        item.status === filterStatus;

      const matchKelas =
        filterKelas === "Semua" ||
        item.jenisKelas === filterKelas;

      return matchSearch && matchStatus && matchKelas;
    });
  }, [search, filterStatus, filterKelas]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredData.length / perPage)
  );

  const visibleData = filteredData.slice(
    (page - 1) * perPage,
    page * perPage
  );

  const changeSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <main className="admin-content mahasiswa-page">
      <div className="mahasiswa-page-heading">
        <div>
          <h1>Data Mahasiswa</h1>
          <p>
            Kelola dan pantau informasi mahasiswa yang
            melakukan pendaftaran magang.
          </p>
        </div>

        <span className="mahasiswa-heading-label">
          <GraduationCap size={18} />
          Prodi Informatika
        </span>
      </div>

      <div className="mahasiswa-summary">
        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Total Mahasiswa</span>
            <strong>{dataMahasiswa.length}</strong>
            <small>Terdaftar di sistem</small>
          </div>
        </div>

        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon orange">
            <Clock3 size={22} />
          </div>
          <div>
            <span>Menunggu Verifikasi</span>
            <strong>
              {dataMahasiswa.filter(
                (item) =>
                  item.status === "Menunggu Verifikasi"
              ).length}
            </strong>
            <small>Perlu diperiksa</small>
          </div>
        </div>

        <div className="mahasiswa-summary-card">
          <div className="mahasiswa-summary-icon green">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Diterima Magang</span>
            <strong>
              {dataMahasiswa.filter(
                (item) =>
                  item.status === "Diterima Magang"
              ).length}
            </strong>
            <small>Sudah konfirmasi penerimaan</small>
          </div>
        </div>
      </div>

      <section className="mahasiswa-table-card">
        <div className="mahasiswa-table-heading">
          <div>
            <h2>Daftar Mahasiswa</h2>
            <p>
              Informasi mahasiswa dan status pengajuan magang.
            </p>
          </div>
          <span>{filteredData.length} Mahasiswa</span>
        </div>

        <div className="mahasiswa-filters">
          <div className="mahasiswa-search">
            <Search size={19} />
            <input
              type="search"
              placeholder="Cari nama, NIM, atau perusahaan..."
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
            />
          </div>

          <select
            value={filterKelas}
            onChange={(e) => {
              setFilterKelas(e.target.value);
              setPage(1);
            }}
            aria-label="Filter jenis kelas"
          >
            <option value="Semua">Semua Kelas</option>
            <option value="Pagi">Kelas Pagi</option>
            <option value="Malam">Kelas Malam</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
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
          </select>
        </div>

        <div className="mahasiswa-table-scroll">
          <table className="mahasiswa-table">
            <thead>
              <tr>
                <th>Mahasiswa</th>
                <th>NIM</th>
                <th>Kelas</th>
                <th>Jalur</th>
                <th>Status Pengajuan</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {visibleData.map((item) => (
                <tr key={item.nim}>
                  <td>
                    <div className="mahasiswa-identity">
                      <div className="mahasiswa-avatar">
                        {item.nama.charAt(0)}
                      </div>
                      <strong>{item.nama}</strong>
                    </div>
                  </td>

                  <td>{item.nim}</td>
                  <td>
                    <div className="mahasiswa-class">
                      <strong>{item.kelas}</strong>
                      <small>{item.jenisKelas}</small>
                    </div>
                  </td>
                  <td>{item.jalur}</td>
                  <td>
                    <span
                      className={`mahasiswa-status ${
                        statusClass[item.status]
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="mahasiswa-detail-btn"
                      title="Lihat detail"
                      aria-label={`Lihat detail ${item.nama}`}
                      onClick={() => setSelected(item)}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {visibleData.length === 0 && (
                <tr>
                  <td colSpan={6} className="mahasiswa-empty">
                    Tidak ada data mahasiswa yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mahasiswa-table-footer">
          <span>
            Menampilkan {visibleData.length} dari{" "}
            {filteredData.length} mahasiswa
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

      {selected && (
        <div
          className="mahasiswa-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="mahasiswa-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detail mahasiswa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mahasiswa-modal-header">
              <h2>Detail Mahasiswa</h2>
              <button
                onClick={() => setSelected(null)}
                aria-label="Tutup detail"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mahasiswa-modal-profile">
              <div className="mahasiswa-avatar large">
                {selected.nama.charAt(0)}
              </div>
              <div>
                <strong>{selected.nama}</strong>
                <span>{selected.nim}</span>
              </div>
            </div>

            <div className="mahasiswa-detail-grid">
              {[
                ["NIM", selected.nim],
                ["Nama", selected.nama],
                ["Kelas", selected.kelas],
                ["Jenis Kelas", selected.jenisKelas],
                ["Jalur Pendaftaran", selected.jalur],
                ["Perusahaan Tujuan", selected.perusahaan],
                ["Status Pengajuan", selected.status],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <button
              className="mahasiswa-close-btn"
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

