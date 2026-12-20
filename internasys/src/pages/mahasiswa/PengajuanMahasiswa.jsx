import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { panggilApi } from "../../services/api";
import {
  FilePlus2,
  Building2,
  CalendarDays,
  UploadCloud,
  UserRound,
  CheckCircle2,
  Info,
} from "lucide-react";

import "../../styles/PengajuanMahasiswa.css";

const initialForm = {
  nama: "",
  nim: "",
  programStudi: "",
  kelas: "",
  jalur: "",
  perusahaan: "",
  alamatPerusahaan: "",
  teleponPerusahaan: "",
  koordinator: "",
  tanggalMulai: "",
  tanggalSelesai: "",
};

export default function PengajuanMahasiswa() {
  const navigate = useNavigate();

  // Data mahasiswa diambil dari session hasil login (data induk kampus)
  const session = JSON.parse(
    localStorage.getItem("internasys_session") || "null"
  );

  const dataMahasiswa = {
    nama: session?.nama || "",
    nim: session?.identitas || "",
    programStudi: session?.programStudi || "",
    kelas: session?.kelas || "",
  };

  const [form, setForm] = useState({ ...initialForm, ...dataMahasiswa });
  const [dokumen, setDokumen] = useState(null);
  const [pesan, setPesan] = useState("");
  const [daftarKoordinator, setDaftarKoordinator] = useState([]);
  const [mengirim, setMengirim] = useState(false);
  const [aturan, setAturan] = useState(null);

  // Pilihan koordinator diambil dari akun koordinator di database
  useEffect(() => {
    panggilApi("/koordinator")
      .then((hasil) => setDaftarKoordinator(hasil.data))
      .catch((err) => setPesan(err.message));
  }, []);

  // Cek apakah boleh membuat pengajuan baru (masa tunggu 10 hari kerja, dll.)
  useEffect(() => {
    panggilApi("/pengajuan/masa-tunggu")
      .then((hasil) => setAturan(hasil.data))
      .catch(() => setAturan(null));
  }, []);

  const terkunci = aturan ? !aturan.boleh : false;

  const updateForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPesan("");
  };

  // Durasi magang ditampilkan langsung di bagian Periode Magang
  const durasiMin = form.kelas === "Pagi" ? 8 : 4;
  const durasiMax = form.kelas === "Pagi" ? 12 : 6;

  const formatTanggal = (tgl) =>
    tgl.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  let durasi = null;
  let rentangSelesai = null;

  if (form.kelas && form.tanggalMulai) {
    if (!/^[0-9+\-\s()]{6,20}$/.test(form.teleponPerusahaan.trim())) {
      setPesan("Nomor telepon perusahaan tidak valid. Gunakan angka saja, misalnya 0778 123456.");
      return;
    }

    const mulai = new Date(form.tanggalMulai + "T00:00:00");

    const paling_cepat = new Date(mulai);
    paling_cepat.setMonth(paling_cepat.getMonth() + durasiMin);

    const paling_lambat = new Date(mulai);
    paling_lambat.setMonth(paling_lambat.getMonth() + durasiMax);

    rentangSelesai = {
      dari: formatTanggal(paling_cepat),
      sampai: formatTanggal(paling_lambat),
    };

    if (form.tanggalSelesai) {
      const selesai = new Date(form.tanggalSelesai + "T00:00:00");

      if (selesai <= mulai) {
        durasi = { error: "Tanggal selesai harus setelah tanggal mulai." };
      } else {
        let bulan =
          (selesai.getFullYear() - mulai.getFullYear()) * 12 +
          (selesai.getMonth() - mulai.getMonth());

        const batas = new Date(mulai);
        batas.setMonth(batas.getMonth() + bulan);
        if (batas > selesai) bulan -= 1;

        const awalSisa = new Date(mulai);
        awalSisa.setMonth(awalSisa.getMonth() + bulan);
        const hari = Math.round((selesai - awalSisa) / 86400000);

        durasi = {
          bulan,
          hari,
          sesuai: selesai >= paling_cepat && selesai <= paling_lambat,
        };
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (terkunci) {
      setPesan(aturan.alasan);
      return;
    }

    if (Object.values(form).some((value) => !value) || !dokumen) {
      setPesan(
        "Lengkapi seluruh data dan unggah dokumen persyaratan."
      );
      return;
    }

    const mulai = new Date(form.tanggalMulai + "T00:00:00");
    const selesai = new Date(form.tanggalSelesai + "T00:00:00");

    if (selesai <= mulai) {
      setPesan("Tanggal selesai harus setelah tanggal mulai.");
      return;
    }

    // Validasi durasi berdasarkan kelas
    const batasMin = form.kelas === "Pagi" ? 8 : 4;
    const batasMax = form.kelas === "Pagi" ? 12 : 6;

    const minimalSelesai = new Date(mulai);
    minimalSelesai.setMonth(minimalSelesai.getMonth() + batasMin);

    const maksimalSelesai = new Date(mulai);
    maksimalSelesai.setMonth(maksimalSelesai.getMonth() + batasMax);

    if (selesai < minimalSelesai || selesai > maksimalSelesai) {
      setPesan(
        `Durasi magang kelas ${form.kelas} harus ${batasMin}–${batasMax} bulan. Jika ada pengecualian berdasarkan kontrak perusahaan, diperlukan pemeriksaan Koordinator.`
      );
      return;
    }

    // Kirim ke API (form + file dokumen)
    const data = new FormData();
    data.append("jalur", form.jalur);
    data.append("perusahaan", form.perusahaan);
    data.append("alamatPerusahaan", form.alamatPerusahaan);
    data.append("teleponPerusahaan", form.teleponPerusahaan);
    data.append("koordinatorId", form.koordinator);
    data.append("tanggalMulai", form.tanggalMulai);
    data.append("tanggalSelesai", form.tanggalSelesai);
    data.append("dokumen", dokumen);

    setMengirim(true);
    setPesan("");

    try {
      await panggilApi("/pengajuan", { method: "POST", form: data });

      alert(
        "Pengajuan berhasil disimpan! Status: Menunggu Verifikasi."
      );

      navigate("/mahasiswa/status");
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMengirim(false);
    }
  };

  const terkunciStyle = {
    background: "#f1f5f9",
    color: "#475569",
    cursor: "not-allowed",
  };

  const inputStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #dbe3f0",
    borderRadius: 9,
    fontSize: 14,
    outlineColor: "#2563eb",
    background: "#ffffff",
    boxSizing: "border-box",
  };

  const field = (label, name, placeholder, type = "text", readOnly = false) => (
    <label className="pengajuan-field" key={name}>
      <span>{label}</span>
      <input
        style={readOnly ? { ...inputStyle, ...terkunciStyle } : inputStyle}
        type={type}
        name={name}
        value={form[name]}
        onChange={updateForm}
        placeholder={placeholder}
        readOnly={readOnly}
        required
      />
    </label>
  );

  return (
    <div className="pengajuan-page">
      <div className="pengajuan-heading">
        <div>
          <h1>Pengajuan Magang</h1>
          <p>
            Lengkapi formulir pendaftaran dan dokumen persyaratan
            untuk mengajukan magang.
          </p>
        </div>

        <div className="pengajuan-heading-icon">
          <FilePlus2 size={26} />
        </div>
      </div>

      <div className="pengajuan-info">
        <Info size={19} />
        <span>
          Pastikan seluruh data benar sebelum dikirim.
          Pengajuan akan diperiksa oleh Koordinator Magang
          yang dipilih.
        </span>
      </div>

      {terkunci && (
        <div
          role="alert"
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            color: "#92400e",
            borderRadius: 12,
            padding: "16px 18px",
            marginBottom: 20,
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          <strong>Pengajuan baru belum dapat dibuat.</strong>
          <br />
          {aturan.alasan}
          {aturan.tanggalBolehMengajukan && (
            <>
              <br />
              Anda dapat mengajukan kembali mulai{" "}
              <strong>
                {new Date(
                  aturan.tanggalBolehMengajukan + "T00:00:00"
                ).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </strong>
              .
            </>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* DATA MAHASISWA */}
        <section className="pengajuan-card">
          <h2>
            <UserRound size={20} />
            Data Mahasiswa
          </h2>

          <div className="pengajuan-grid">
            {field(
              "Nama Lengkap",
              "nama",
              "Masukkan nama lengkap",
              "text",
              Boolean(session?.nama)
            )}

            {field(
              "NIM",
              "nim",
              "Masukkan NIM",
              "text",
              Boolean(session?.identitas)
            )}

            {field(
              "Program Studi",
              "programStudi",
              "Contoh: Teknik Informatika",
              "text",
              Boolean(session?.programStudi)
            )}

            <label className="pengajuan-field">
              <span>Kelas</span>

              <select
                style={
                  session?.kelas
                    ? { ...inputStyle, ...terkunciStyle }
                    : inputStyle
                }
                name="kelas"
                value={form.kelas}
                onChange={updateForm}
                disabled={Boolean(session?.kelas)}
                required
              >
                <option value="">Pilih kelas</option>
                <option value="Pagi">Pagi</option>
                <option value="Malam">Malam</option>
              </select>
            </label>
          </div>

          {session?.kelas && (
            <small style={{ display: "block", marginTop: 10, color: "#64748b" }}>
              Data mahasiswa terisi otomatis dari data induk kampus
              dan tidak dapat diubah.
            </small>
          )}
        </section>

        {/* INFORMASI MAGANG */}
        <section className="pengajuan-card">
          <h2>
            <Building2 size={20} />
            Informasi Magang
          </h2>

          <div className="pengajuan-field">
            <span>Jalur Pendaftaran</span>

            <div className="pengajuan-jalur">
              {["Kerja Sama", "Mandiri"].map((jalur) => (
                <label
                  key={jalur}
                  className={`pengajuan-jalur-option ${
                    form.jalur === jalur ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="jalur"
                    value={jalur}
                    checked={form.jalur === jalur}
                    onChange={updateForm}
                    required
                  />

                  <strong>{jalur}</strong>
                </label>
              ))}
            </div>
          </div>

          <div className="pengajuan-grid">
            {field(
              "Nama Perusahaan",
              "perusahaan",
              "Masukkan nama perusahaan"
            )}

            {field(
              "Alamat Perusahaan",
              "alamatPerusahaan",
              "Masukkan alamat perusahaan"
            )}

            {field(
              "Telepon Perusahaan",
              "teleponPerusahaan",
              "Contoh: 0778 123456"
            )}

            <label className="pengajuan-field">
              <span>Koordinator Magang</span>

              <select
                style={inputStyle}
                name="koordinator"
                value={form.koordinator}
                onChange={updateForm}
                required
              >
                <option value="">
                  Pilih Koordinator Magang
                </option>

                {daftarKoordinator.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* PERIODE MAGANG */}
        <section className="pengajuan-card">
          <h2>
            <CalendarDays size={20} />
            Periode Magang
          </h2>

          <div className="pengajuan-grid">
            {field(
              "Tanggal Mulai",
              "tanggalMulai",
              "",
              "date"
            )}

            {field(
              "Tanggal Selesai",
              "tanggalSelesai",
              "",
              "date"
            )}
          </div>

          <div
            style={{
              marginTop: 16,
              padding: "14px 16px",
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
            }}
          >
            <small style={{ color: "#64748b" }}>Durasi Magang</small>

            {durasi && !durasi.error ? (
              <>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: durasi.sesuai ? "#15803d" : "#dc2626",
                  }}
                >
                  {durasi.bulan} bulan
                  {durasi.hari > 0 ? ` ${durasi.hari} hari` : ""}
                </div>
                <small
                  style={{ color: durasi.sesuai ? "#15803d" : "#dc2626" }}
                >
                  {durasi.sesuai
                    ? `Sesuai ketentuan kelas ${form.kelas} (${durasiMin}–${durasiMax} bulan)`
                    : `Di luar ketentuan kelas ${form.kelas} (${durasiMin}–${durasiMax} bulan)`}
                </small>
              </>
            ) : durasi?.error ? (
              <div style={{ color: "#dc2626", fontWeight: 600 }}>
                {durasi.error}
              </div>
            ) : (
              <div style={{ color: "#475569" }}>
                Pilih tanggal mulai dan tanggal selesai untuk melihat
                durasi magang.
              </div>
            )}

            {rentangSelesai && (
              <div style={{ marginTop: 6 }}>
                <small style={{ color: "#64748b" }}>
                  Tanggal selesai yang sesuai: {rentangSelesai.dari} –{" "}
                  {rentangSelesai.sampai}
                </small>
              </div>
            )}
          </div>

          <div className="pengajuan-period-info">
            <strong>Ketentuan durasi magang:</strong>
            {form.kelas && (
              <div>
                <strong>
                  Kelas Anda ({form.kelas}):{" "}
                  {form.kelas === "Pagi" ? "8–12" : "4–6"} bulan
                </strong>
              </div>
            )}
            <div>Kelas Pagi: 8–12 bulan</div>
            <div>Kelas Malam: 4–6 bulan</div>
            <div>
              Pengecualian berdasarkan kontrak perusahaan
              memerlukan pemeriksaan Koordinator Magang.
            </div>
          </div>
        </section>

        {/* DOKUMEN PERSYARATAN */}
        <section className="pengajuan-card">
          <h2>
            <UploadCloud size={20} />
            Dokumen Persyaratan
          </h2>

          <label className="pengajuan-upload">
            <UploadCloud size={32} />

            <strong>
              {dokumen
                ? dokumen.name
                : "Pilih dokumen persyaratan"}
            </strong>

            <span>
              Format PDF, JPG, atau PNG. Maksimal 5 MB.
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
                  setDokumen(null);
                  setPesan(
                    "Format dokumen harus PDF, JPG, atau PNG."
                  );
                  e.target.value = "";
                  return;
                }

                if (file && file.size > 5 * 1024 * 1024) {
                  setDokumen(null);
                  setPesan(
                    "Ukuran dokumen maksimal 5 MB."
                  );
                  e.target.value = "";
                  return;
                }

                setDokumen(file);
                setPesan("");
              }}
            />
          </label>
        </section>

        {/* PESAN ERROR */}
        {pesan && (
          <div className="pengajuan-error">
            {pesan}
          </div>
        )}

        {/* TOMBOL AKSI */}
        <div className="pengajuan-actions">
          <button
            type="button"
            className="pengajuan-reset"
            onClick={() => {
              setForm({ ...initialForm, ...dataMahasiswa });
              setDokumen(null);
              setPesan("");
            }}
          >
            Reset Formulir
          </button>

          <button
            type="submit"
            className="pengajuan-submit"
            disabled={mengirim || terkunci}
          >
            <CheckCircle2 size={18} />
            {mengirim ? "Mengirim..." : "Kirim Pengajuan"}
          </button>
        </div>
      </form>
    </div>
  );
}