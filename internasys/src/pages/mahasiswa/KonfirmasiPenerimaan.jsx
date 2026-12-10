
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
} from "lucide-react";

import "../../styles/KonfirmasiPenerimaan.css";

const STORAGE_KEY = "internasys_pengajuan";

function bacaPengajuan() {
  try {
    const data = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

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
  const [pengajuan, setPengajuan] = useState(bacaPengajuan);
  const [form, setForm] = useState(initialForm);
  const [bukti, setBukti] = useState(null);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");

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

  const selected = tersedia.find(
    (item) => item.id === form.idPengajuan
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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!selected) {
      setPesan("Pilih pengajuan yang sudah terverifikasi.");
      return;
    }

    if (
      !form.tanggalMulaiAktual ||
      !form.tanggalSelesaiAktual ||
      !bukti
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

    const dataBaru = pengajuan.map((item) => {
      if (item.id !== selected.id) return item;

      return {
        ...item,
        statusPenerimaan: "Diterima",
        tanggalKonfirmasi: new Date().toISOString(),
        tanggalMulaiAktual: form.tanggalMulaiAktual,
        tanggalSelesaiAktual: form.tanggalSelesaiAktual,
        buktiPenerimaan: bukti.name,
      };
    });

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(dataBaru)
      );

      setPengajuan(dataBaru);
      setForm(initialForm);
      setBukti(null);
      setPesan("");
      setSukses(
        "Konfirmasi penerimaan berhasil disimpan. Data sudah tersedia untuk rekap Koordinator Magang."
      );
    } catch {
      setPesan("Gagal menyimpan konfirmasi. Coba kembali.");
    }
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

          {tersedia.length === 0 ? (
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
                      {item.id} — {item.perusahaan}
                    </option>
                  ))}
                </select>
              </label>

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
              onClick={() => {
                setForm(initialForm);
                setBukti(null);
                setPesan("");
              }}
            >
              Reset
            </button>

            <button
              type="submit"
              className="konfirmasi-submit"
            >
              <CheckCircle2 size={18} />
              Simpan Konfirmasi Penerimaan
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
                </tr>
              </thead>

              <tbody>
                {riwayat.map((item) => (
                  <tr key={item.id}>
                    <td className="konfirmasi-id">
                      {item.id}
                    </td>
                    <td>{item.perusahaan}</td>
                    <td>
                      {formatTanggal(item.tanggalKonfirmasi)}
                    </td>
                    <td>{item.buktiPenerimaan || "-"}</td>
                    <td>
                      <span className="konfirmasi-badge">
                        Diterima
                      </span>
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
