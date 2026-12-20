import { useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  CalendarDays,
  UploadCloud,
  Building2,
  Info,
  AlertCircle,
  ClipboardCheck,
  FileText,
  Pencil,
} from "lucide-react";

import { panggilApi, bukaBukti } from "../../services/api";
import { usePengajuanSaya } from "../../services/usePengajuanSaya";
import "../../styles/KonfirmasiPenerimaan.css";

function formatTanggal(value) {
  if (!value) return "-";

  const tanggal = new Date(value);

  if (Number.isNaN(tanggal.getTime())) return "-";

  return tanggal.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const initialForm = {
  idPengajuan: "",
  tanggalMulaiAktual: "",
  tanggalSelesaiAktual: "",
};

export default function KonfirmasiPenerimaan() {
  const { data: pengajuan, loading, error, muat } = usePengajuanSaya();
  const [menyimpan, setMenyimpan] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [bukti, setBukti] = useState(null);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");
  const [editing, setEditing] = useState(null);

  const pengajuanTerverifikasi = pengajuan.filter(
    (item) =>
      item.status === "Terverifikasi" ||
      item.status === "Disetujui"
  );

  const sudahDikonfirmasi = (item) =>
    item.statusPenerimaan === "Diterima" &&
    Boolean(item.tanggalKonfirmasi);

  const tersedia = pengajuanTerverifikasi.filter(
    (item) => !sudahDikonfirmasi(item)
  );

  const riwayat = pengajuan.filter(sudahDikonfirmasi);

  const selected = editing
    ? pengajuan.find((item) => item.id === editing.id) || editing
    : tersedia.find(
        (item) => String(item.id) === String(form.idPengajuan)
      );

  const updateForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPesan("");
    setSukses("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selected) {
      setPesan("Pilih pengajuan yang sudah terverifikasi.");
      return;
    }

    if (
      !form.tanggalMulaiAktual ||
      !form.tanggalSelesaiAktual ||
      !(bukti || selected.namaBukti)
    ) {
      setPesan("Lengkapi data dan unggah bukti penerimaan.");
      return;
    }

    const mulai = new Date(
      form.tanggalMulaiAktual + "T00:00:00"
    );

    const selesai = new Date(
      form.tanggalSelesaiAktual + "T00:00:00"
    );

    if (selesai <= mulai) {
      setPesan(
        "Tanggal selesai harus setelah tanggal mulai magang."
      );
      return;
    }

    setMenyimpan(true);
    try {
      const data = new FormData();
      data.append("tanggalMulaiAktual", form.tanggalMulaiAktual);
      data.append("tanggalSelesaiAktual", form.tanggalSelesaiAktual);
      if (bukti) data.append("bukti", bukti);

      await panggilApi(`/pengajuan/${selected.id}/konfirmasi`, {
        method: "PUT",
        form: data,
      });

      const mengedit = Boolean(editing);
      await muat();
      setForm(initialForm);
      setBukti(null);
      setEditing(null);
      setPesan("");
      setSukses(
        mengedit
          ? "Perubahan konfirmasi penerimaan berhasil disimpan."
          : "Konfirmasi penerimaan berhasil disimpan. Data sudah tersedia untuk rekap Koordinator Magang."
      );
    } catch (err) {
      setPesan(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  const mulaiEdit = (item) => {
    setEditing(item);
    setForm({
      idPengajuan: item.id,
      tanggalMulaiAktual: String(item.tanggalMulaiAktual || "").slice(0, 10),
      tanggalSelesaiAktual: String(item.tanggalSelesaiAktual || "").slice(0, 10),
    });
    setBukti(null);
    setPesan("");
    setSukses("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const batalEdit = () => {
    setEditing(null);
    setForm(initialForm);
    setBukti(null);
    setPesan("");
  };

  const inputStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #dbe3f0",
    borderRadius: 9,
    fontSize: 14,
    outlineColor: "#2563eb",
    background: "#fff",
    boxSizing: "border-box",
  };

  return (
    <div className="konfirmasi-page">
      {loading && <p>Memuat data dari server...</p>}
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
      <div className="konfirmasi-heading">
        <div>
          <h1>Konfirmasi Penerimaan Magang</h1>
          <p>
            Laporkan penerimaan magang setelah mendapatkan
            keputusan dari perusahaan.
          </p>
        </div>

        <div className="konfirmasi-heading-icon">
          <BriefcaseBusiness size={26} />
        </div>
      </div>

      <div className="konfirmasi-info">
        <Info size={19} />
        <span>
          Konfirmasi hanya dapat dilakukan setelah pengajuan
          diverifikasi Koordinator Magang dan mahasiswa
          memperoleh bukti diterima oleh perusahaan.
        </span>
      </div>

      <div className="konfirmasi-summary">
        <div className="konfirmasi-summary-card">
          <div className="konfirmasi-summary-icon blue">
            <FileText size={21} />
          </div>
          <span>Pengajuan Terverifikasi</span>
          <strong>{pengajuanTerverifikasi.length}</strong>
        </div>

        <div className="konfirmasi-summary-card">
          <div className="konfirmasi-summary-icon orange">
            <CalendarDays size={21} />
          </div>
          <span>Belum Dikonfirmasi</span>
          <strong>{tersedia.length}</strong>
        </div>

        <div className="konfirmasi-summary-card">
          <div className="konfirmasi-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <span>Sudah Dikonfirmasi</span>
          <strong>{riwayat.length}</strong>
        </div>
      </div>

      {sukses && (
        <div className="konfirmasi-success">
          <CheckCircle2 size={19} />
          {sukses}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <section className="konfirmasi-card">
          <h2>
            <ClipboardCheck size={20} />
            Data Pengajuan Magang
          </h2>

          {!editing && tersedia.length === 0 ? (
            <div className="konfirmasi-empty">
              <Info size={36} />
              <h3>Tidak Ada Pengajuan yang Dapat Dikonfirmasi</h3>
              <p>
                Pengajuan harus terverifikasi terlebih dahulu,
                atau pengajuan yang tersedia sudah dikonfirmasi.
              </p>
            </div>
          ) : (
            <>
              {editing ? (
                <div className="konfirmasi-note">
                  Mode edit: Anda sedang mengubah konfirmasi{" "}
                  <strong>{editing.kode}</strong>. Kosongkan pilihan file
                  bukti bila tidak ingin menggantinya.
                </div>
              ) : (
              <label className="konfirmasi-field">
                <span>Pilih Pengajuan Magang</span>

                <select
                  style={inputStyle}
                  name="idPengajuan"
                  value={form.idPengajuan}
                  onChange={updateForm}
                  required
                >
                  <option value="">
                    Pilih pengajuan yang sudah terverifikasi
                  </option>

                  {tersedia.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.kode} — {item.perusahaan}
                    </option>
                  ))}
                </select>
              </label>
              )}

              {selected && (
                <div className="konfirmasi-selected">
                  <div>
                    <Building2 size={19} />
                    <strong>{selected.perusahaan}</strong>
                  </div>

                  <p>
                    <span>Nama Mahasiswa:</span>
                    <strong>{selected.nama}</strong>
                  </p>

                  <p>
                    <span>NIM:</span>
                    <strong>{selected.nim}</strong>
                  </p>

                  <p>
                    <span>Jalur Pendaftaran:</span>
                    <strong>{selected.jalur}</strong>
                  </p>

                  <p>
                    <span>Periode Pengajuan:</span>
                    <strong>
                      {formatTanggal(selected.tanggalMulai)}
                      {" – "}
                      {formatTanggal(selected.tanggalSelesai)}
                    </strong>
                  </p>

                  <div className="konfirmasi-verified">
                    <CheckCircle2 size={17} />
                    Pengajuan Terverifikasi
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {selected && (
          <>
            <section className="konfirmasi-card">
              <h2>
                <CalendarDays size={20} />
                Informasi Penerimaan Magang
              </h2>

              <div className="konfirmasi-grid">
                <label className="konfirmasi-field">
                  <span>Tanggal Mulai Magang Aktual</span>

                  <input
                    style={inputStyle}
                    type="date"
                    name="tanggalMulaiAktual"
                    value={form.tanggalMulaiAktual}
                    onChange={updateForm}
                    required
                  />
                </label>

                <label className="konfirmasi-field">
                  <span>Tanggal Selesai Magang Aktual</span>

                  <input
                    style={inputStyle}
                    type="date"
                    name="tanggalSelesaiAktual"
                    value={form.tanggalSelesaiAktual}
                    onChange={updateForm}
                    required
                  />
                </label>
              </div>

              <div className="konfirmasi-note">
                Isi periode magang sesuai surat penerimaan
                atau kontrak dari perusahaan.
              </div>
            </section>

            <section className="konfirmasi-card">
              <h2>
                <UploadCloud size={20} />
                Bukti Penerimaan Magang
              </h2>

              <label className="konfirmasi-upload">
                <UploadCloud size={32} />

                <strong>
                  {bukti
                    ? bukti.name
                    : editing
                    ? `Bukti saat ini: ${
                        editing.namaBukti || "belum ada"
                      } (klik untuk mengganti)`
                    : "Pilih dokumen bukti penerimaan"}
                </strong>

                <span>
                  Surat penerimaan atau bukti resmi perusahaan.
                  Format PDF, JPG, PNG. Maksimal 5 MB.
                </span>

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;

                    if (
                      file &&
                      ![
                        "application/pdf",
                        "image/jpeg",
                        "image/png",
                      ].includes(file.type)
                    ) {
                      setBukti(null);
                      setPesan(
                        "Format dokumen harus PDF, JPG, atau PNG."
                      );
                      e.target.value = "";
                      return;
                    }

                    if (file && file.size > 5 * 1024 * 1024) {
                      setBukti(null);
                      setPesan(
                        "Ukuran dokumen maksimal 5 MB."
                      );
                      e.target.value = "";
                      return;
                    }

                    setBukti(file);
                    setPesan("");
                  }}
                />
              </label>
            </section>
          </>
        )}

        {pesan && (
          <div className="konfirmasi-error">
            <AlertCircle size={18} />
            {pesan}
          </div>
        )}

        {selected && (
          <div className="konfirmasi-actions">
            <button
              type="button"
              className="konfirmasi-reset"
              onClick={batalEdit}
            >
              {editing ? "Batal Edit" : "Reset"}
            </button>

            <button
              type="submit"
              className="konfirmasi-submit"
              disabled={menyimpan}
            >
              <CheckCircle2 size={18} />
              {menyimpan
                ? "Menyimpan..."
                : editing
                ? "Simpan Perubahan"
                : "Simpan Konfirmasi Penerimaan"}
            </button>
          </div>
        )}
      </form>

      <section className="konfirmasi-card konfirmasi-history">
        <h2>
          <ClipboardCheck size={20} />
          Riwayat Konfirmasi Penerimaan
        </h2>

        {riwayat.length === 0 ? (
          <p className="konfirmasi-history-empty">
            Belum ada konfirmasi penerimaan magang.
          </p>
        ) : (
          <div className="konfirmasi-table-scroll">
            <table className="konfirmasi-table">
              <thead>
                <tr>
                  <th>ID Pengajuan</th>
                  <th>Perusahaan</th>
                  <th>Tanggal Konfirmasi</th>
                  <th>Bukti Penerimaan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {riwayat.map((item) => (
                  <tr key={item.id}>
                    <td className="konfirmasi-id">
                      {item.kode}
                    </td>
                    <td>{item.perusahaan}</td>
                    <td>
                      {formatTanggal(item.tanggalKonfirmasi)}
                    </td>
                    <td>
                      {item.namaBukti ? (
                        <button
                          type="button"
                          onClick={() =>
                            bukaBukti(item.id).catch((err) =>
                              setPesan(err.message)
                            )
                          }
                          style={{
                            background: "none",
                            border: "none",
                            color: "#2563eb",
                            cursor: "pointer",
                            textDecoration: "underline",
                            padding: 0,
                            font: "inherit",
                            textAlign: "left",
                          }}
                        >
                          {item.namaBukti}
                        </button>
                      ) : (
                        <span style={{ color: "#b45309" }}>
                          Belum diunggah
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="konfirmasi-badge">
                        Diterima
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => mulaiEdit(item)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "7px 12px",
                          borderRadius: 8,
                          border: "1px solid #bfdbfe",
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}