import { useEffect, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
} from "lucide-react";

import "../../styles/DataPerusahaan.css";

const API_URL = "http://localhost:3001/api/perusahaan";

const formKosong = {
  nama: "",
  bidang: "",
  alamat: "",
  telepon: "",
  email: "",
  status: "Aktif",
};

export default function DataPerusahaan() {
  const [perusahaan, setPerusahaan] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(formKosong);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesanForm, setPesanForm] = useState("");

  // READ: ambil data perusahaan dari API
  const muatData = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`Permintaan gagal (HTTP ${response.status})`);
      }
      const json = await response.json();
      setPerusahaan(json.data);
    } catch {
      setError("Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muatData();
  }, []);

  const filtered = perusahaan.filter((item) => {
    const keyword = search.toLowerCase();

    const cocok =
      item.nama.toLowerCase().includes(keyword) ||
      item.bidang.toLowerCase().includes(keyword) ||
      item.alamat.toLowerCase().includes(keyword);

    return (
      cocok &&
      (filterStatus === "Semua" ||
        item.status === filterStatus)
    );
  });

  const bukaTambah = () => {
    setForm({ ...formKosong });
    setSelected(null);
    setPesanForm("");
    setModal("form");
  };

  const bukaEdit = (item) => {
    setForm({
      ...formKosong,
      ...item,
      telepon: item.telepon ?? "",
      email: item.email ?? "",
    });
    setSelected(item);
    setPesanForm("");
    setModal("form");
  };

  // CREATE (POST) atau UPDATE (PUT)
  const simpanData = async (e) => {
    e.preventDefault();
    setPesanForm("");
    setMenyimpan(true);

    const { nama, bidang, alamat, telepon, email, status } = form;

    try {
      const response = await fetch(
        selected ? `${API_URL}/${selected.id}` : API_URL,
        {
          method: selected ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nama, bidang, alamat, telepon, email, status }),
        }
      );
      const json = await response.json();

      if (!response.ok) {
        setPesanForm(json.message || "Gagal menyimpan data.");
        return;
      }

      setModal(null);
      await muatData();
    } catch {
      setPesanForm("Tidak dapat terhubung ke server.");
    } finally {
      setMenyimpan(false);
    }
  };

  // DELETE
  const hapusData = async (item) => {
    if (!window.confirm(`Yakin ingin menghapus ${item.nama}?`)) return;

    try {
      const response = await fetch(`${API_URL}/${item.id}`, {
        method: "DELETE",
      });
      const json = await response.json();

      if (!response.ok) {
        alert(json.message || "Gagal menghapus data.");
        return;
      }

      await muatData();
    } catch {
      alert("Tidak dapat terhubung ke server.");
    }
  };

  const lihatDetail = (item) => {
    setSelected(item);
    setModal("detail");
  };

  return (
    <main className="admin-content perusahaan-page">

      <div className="perusahaan-heading">
        <div>
          <h1>Data Perusahaan</h1>
          <p>
            Kelola informasi perusahaan dan instansi
            tujuan magang mahasiswa.
          </p>
        </div>

        <button
          className="perusahaan-add-btn"
          onClick={bukaTambah}
        >
          <Plus size={18} />
          Tambah Perusahaan
        </button>
      </div>

      <div className="perusahaan-summary">
        <div className="perusahaan-summary-card">
          <div className="perusahaan-summary-icon blue">
            <Building2 size={23} />
          </div>
          <div>
            <span>Total Perusahaan</span>
            <strong>{perusahaan.length}</strong>
            <small>Terdaftar di sistem</small>
          </div>
        </div>

        <div className="perusahaan-summary-card">
          <div className="perusahaan-summary-icon green">
            <CheckCircle2 size={23} />
          </div>
          <div>
            <span>Perusahaan Aktif</span>
            <strong>
              {perusahaan.filter(
                (item) => item.status === "Aktif"
              ).length}
            </strong>
            <small>Berstatus aktif</small>
          </div>
        </div>

        <div className="perusahaan-summary-card">
          <div className="perusahaan-summary-icon orange">
            <Building2 size={23} />
          </div>
          <div>
            <span>Perusahaan Nonaktif</span>
            <strong>
              {perusahaan.filter(
                (item) => item.status === "Nonaktif"
              ).length}
            </strong>
            <small>Berstatus nonaktif</small>
          </div>
        </div>
      </div>

      <section className="perusahaan-table-card">
        <div className="perusahaan-table-heading">
          <div>
            <h2>Daftar Perusahaan</h2>
            <p>
              Informasi perusahaan yang tercatat
              dalam sistem InternaSys.
            </p>
          </div>

          <span>{filtered.length} Perusahaan</span>
        </div>

        <div className="perusahaan-filters">
          <div className="perusahaan-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Cari nama, bidang, atau alamat..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value)
            }
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>

        {loading && (
          <p style={{ padding: "0 24px" }}>Memuat data dari server...</p>
        )}
        {error && (
          <p style={{ padding: "0 24px", color: "#dc2626" }}>{error}</p>
        )}

        <div className="perusahaan-table-scroll">
          <table className="perusahaan-table">
            <thead>
              <tr>
                <th>Perusahaan</th>
                <th>Bidang Industri</th>
                <th>Alamat</th>
                <th>Kontak</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="perusahaan-identity">
                      <div className="perusahaan-avatar">
                        <Building2 size={19} />
                      </div>
                      <strong>{item.nama}</strong>
                    </div>
                  </td>

                  <td>{item.bidang}</td>
                  <td>{item.alamat}</td>
                  <td>{item.telepon}</td>

                  <td>
                    <span
                      className={`perusahaan-status ${
                        item.status === "Aktif"
                          ? "active"
                          : "inactive"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td>
                    <div className="perusahaan-actions">
                      <button
                        title="Lihat Detail"
                        onClick={() =>
                          lihatDetail(item)
                        }
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        title="Edit Perusahaan"
                        onClick={() =>
                          bukaEdit(item)
                        }
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="delete"
                        title="Hapus Perusahaan"
                        onClick={() =>
                          hapusData(item)
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && !error && filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="perusahaan-empty"
                  >
                    Tidak ada data perusahaan
                    yang sesuai pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <div
          className="perusahaan-modal-overlay"
          onClick={() => setModal(null)}
        >
          <div
            className="perusahaan-modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              modal === "detail"
                ? "Detail perusahaan"
                : "Form perusahaan"
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="perusahaan-modal-header">
              <h2>
                {modal === "detail"
                  ? "Detail Perusahaan"
                  : selected
                  ? "Edit Perusahaan"
                  : "Tambah Perusahaan"}
              </h2>

              <button
                onClick={() => setModal(null)}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            {modal === "detail" ? (
              <div className="perusahaan-detail">
                <div className="perusahaan-detail-brand">
                  <div className="perusahaan-avatar large">
                    <Building2 size={25} />
                  </div>

                  <div>
                    <h3>{selected.nama}</h3>
                    <span>{selected.bidang}</span>
                  </div>
                </div>

                <div className="perusahaan-detail-list">
                  <div>
                    <MapPin size={18} />
                    <span>{selected.alamat}</span>
                  </div>

                  <div>
                    <Phone size={18} />
                    <span>{selected.telepon}</span>
                  </div>

                  <div>
                    <Mail size={18} />
                    <span>{selected.email}</span>
                  </div>

                  <div>
                    <CheckCircle2 size={18} />
                    <span>Status: {selected.status}</span>
                  </div>
                </div>

                <button
                  className="perusahaan-save-btn"
                  onClick={() => setModal(null)}
                >
                  Tutup
                </button>
              </div>
            ) : (
              <form
                className="perusahaan-form"
                onSubmit={simpanData}
              >
                <label>
                  Nama Perusahaan
                  <input
                    required
                    value={form.nama}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nama: e.target.value,
                      })
                    }
                    placeholder="Masukkan nama perusahaan"
                  />
                </label>

                <label>
                  Bidang Industri
                  <input
                    required
                    value={form.bidang}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        bidang: e.target.value,
                      })
                    }
                    placeholder="Contoh: Teknologi Informasi"
                  />
                </label>

                <label>
                  Alamat
                  <textarea
                    required
                    rows={3}
                    value={form.alamat}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        alamat: e.target.value,
                      })
                    }
                    placeholder="Masukkan alamat perusahaan"
                  />
                </label>

                <label>
                  Nomor Telepon
                  <input
                    required
                    value={form.telepon}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        telepon: e.target.value,
                      })
                    }
                    placeholder="Masukkan nomor telepon"
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        email: e.target.value,
                      })
                    }
                    placeholder="Masukkan email perusahaan"
                  />
                </label>

                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">
                      Nonaktif
                    </option>
                  </select>
                </label>

                {pesanForm && (
                  <p style={{ color: "#dc2626", margin: 0 }}>{pesanForm}</p>
                )}

                <div className="perusahaan-form-actions">
                  <button
                    type="button"
                    className="perusahaan-cancel-btn"
                    onClick={() => setModal(null)}
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    className="perusahaan-save-btn"
                    disabled={menyimpan}
                  >
                    {menyimpan ? "Menyimpan..." : "Simpan Data"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}