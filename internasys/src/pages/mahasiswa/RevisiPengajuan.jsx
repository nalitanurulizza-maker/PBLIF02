import { useState } from "react";
import {
  FilePenLine,
  AlertCircle,
  CheckCircle2,
  UploadCloud,
  Building2,
  CalendarDays,
  ClipboardList,
  RefreshCw,
  Info,
} from "lucide-react";

import { panggilApi } from "../../services/api";
import { usePengajuanSaya } from "../../services/usePengajuanSaya";
import "../../styles/RevisiPengajuan.css";

export default function RevisiPengajuan() {
  const { data: pengajuan, loading, error, muat } = usePengajuanSaya();
  const [menyimpan, setMenyimpan] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(null);
  const [dokumenBaru, setDokumenBaru] = useState(null);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");

  const perluRevisi = pengajuan.filter(
    (item) => item.status === "Perlu Revisi"
  );

  const selected = perluRevisi.find(
    (item) => item.id === selectedId
  );

  const pilihPengajuan = (id) => {
    const data = perluRevisi.find(
      (item) => item.id === id
    );

    setSelectedId(id);
    setForm(data ? { ...data } : null);
    setDokumenBaru(null);
    setPesan("");
    setSukses("");
  };

  const updateForm = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPesan("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form || !selected) return;

    if (
      !form.perusahaan ||
      !form.alamatPerusahaan ||
      !form.teleponPerusahaan ||
      !form.tanggalMulai ||
      !form.tanggalSelesai
    ) {
      setPesan("Lengkapi seluruh data pengajuan.");
      return;
    }

    const mulai = new Date(
      form.tanggalMulai + "T00:00:00"
    );

    const selesai = new Date(
      form.tanggalSelesai + "T00:00:00"
    );

    if (selesai <= mulai) {
      setPesan(
        "Tanggal selesai harus setelah tanggal mulai."
      );
      return;
    }

    const minimalBulan = form.kelas === "Pagi" ? 8 : 4;
    const maksimalBulan = form.kelas === "Pagi" ? 12 : 6;

    const batasMin = new Date(mulai);
    batasMin.setMonth(
      batasMin.getMonth() + minimalBulan
    );

    const batasMax = new Date(mulai);
    batasMax.setMonth(
      batasMax.getMonth() + maksimalBulan
    );

    if (selesai < batasMin || selesai > batasMax) {
      setPesan(
        `Durasi kelas ${form.kelas} harus ${minimalBulan}–${maksimalBulan} bulan.`
      );
      return;
    }

    const data = new FormData();
    data.append("jalur", form.jalur);
    data.append("perusahaan", form.perusahaan);
    data.append("alamatPerusahaan", form.alamatPerusahaan);
    data.append("teleponPerusahaan", form.teleponPerusahaan);
    data.append("koordinatorId", form.koordinatorId);
    data.append("tanggalMulai", form.tanggalMulai);
    data.append("tanggalSelesai", form.tanggalSelesai);
    if (dokumenBaru) data.append("dokumen", dokumenBaru);

    setMenyimpan(true);
    try {
      await panggilApi(`/pengajuan/${selected.id}/revisi`, {
        method: "PUT",
        form: data,
      });

      await muat();
      setSelectedId("");
      setForm(null);
      setDokumenBaru(null);
      setPesan("");

      setSukses(
        "Revisi berhasil dikirim ulang. Status pengajuan kembali menjadi Menunggu Verifikasi."
      );
    } catch (err) {
      setPesan(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #dbe3f0",
    borderRadius: 9,
    fontSize: 14,
    outlineColor: "#2563eb",
    boxSizing: "border-box",
    background: "#fff",
  };

  const field = (label, name, type = "text") => (
    <label className="revisi-field" key={name}>
      <span>{label}</span>
      <input
        style={inputStyle}
        type={type}
        name={name}
        value={form?.[name] || ""}
        onChange={updateForm}
        required
      />
    </label>
  );

  return (
    <div className="revisi-page">
      {loading && <p>Memuat data dari server...</p>}
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
      <div className="revisi-heading">
        <div>
          <h1>Revisi Pengajuan Magang</h1>
          <p>
            Perbaiki data dan dokumen berdasarkan
            catatan Koordinator Magang.
          </p>
        </div>

        <div className="revisi-heading-icon">
          <FilePenLine size={26} />
        </div>
      </div>

      <div className="revisi-info">
        <Info size={19} />
        <span>
          Hanya pengajuan dengan status
          <strong> Perlu Revisi </strong>
          yang dapat diperbaiki dan dikirim ulang.
        </span>
      </div>

      {sukses && (
        <div className="revisi-success">
          <CheckCircle2 size={19} />
          {sukses}
        </div>
      )}

      <section className="revisi-card">
        <h2>
          <ClipboardList size={20} />
          Daftar Pengajuan Perlu Revisi
        </h2>

        {perluRevisi.length === 0 ? (
          <div className="revisi-empty">
            <CheckCircle2 size={42} />
            <h3>Tidak Ada Pengajuan yang Perlu Direvisi</h3>
            <p>
              Saat ini belum ada pengajuan yang
              dikembalikan oleh Koordinator Magang
              untuk diperbaiki.
            </p>
          </div>
        ) : (
          <div className="revisi-list">
            {perluRevisi.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`revisi-list-item ${
                  selectedId === item.id ? "active" : ""
                }`}
                onClick={() => pilihPengajuan(item.id)}
              >
                <div>
                  <strong>
                    {item.perusahaan || "Perusahaan belum diisi"}
                  </strong>
                  <small>{item.kode}</small>
                </div>

                <span className="revisi-badge">
                  Perlu Revisi
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && form && (
        <form onSubmit={handleSubmit}>
          <section className="revisi-card">
            <h2>
              <AlertCircle size={20} />
              Catatan Koordinator Magang
            </h2>

            <div className="revisi-catatan">
              <strong>Alasan Pengajuan Perlu Direvisi</strong>
              <p>
                {selected.catatanRevisi ||
                  "Koordinator belum memberikan catatan revisi."}
              </p>
            </div>
          </section>

          <section className="revisi-card">
            <h2>
              <Building2 size={20} />
              Perbaikan Data Pengajuan
            </h2>

            <div className="revisi-grid">
              {field("Nama Perusahaan", "perusahaan")}

              {field(
                "Alamat Perusahaan",
                "alamatPerusahaan"
              )}

              {field(
                "Telepon Perusahaan",
                "teleponPerusahaan"
              )}
            </div>

            <div className="revisi-grid">
              <label className="revisi-field">
                <span>Jalur Pendaftaran</span>

                <select
                  style={inputStyle}
                  name="jalur"
                  value={form.jalur || ""}
                  onChange={updateForm}
                  required
                >
                  <option value="Kerja Sama">
                    Kerja Sama
                  </option>
                  <option value="Mandiri">
                    Mandiri
                  </option>
                </select>
              </label>

              <label className="revisi-field">
                <span>Kelas</span>

                <select
                  style={{
                    ...inputStyle,
                    background: "#f1f5f9",
                    color: "#475569",
                    cursor: "not-allowed",
                  }}
                  name="kelas"
                  value={form.kelas || ""}
                  disabled
                >
                  <option value="Pagi">Pagi</option>
                  <option value="Malam">Malam</option>
                </select>
                <small style={{ color: "#64748b", fontSize: 12 }}>
                  Kelas mengikuti data akademik dan tidak dapat diubah.
                </small>
              </label>
            </div>
          </section>

          <section className="revisi-card">
            <h2>
              <CalendarDays size={20} />
              Perbaikan Periode Magang
            </h2>

            <div className="revisi-grid">
              {field(
                "Tanggal Mulai",
                "tanggalMulai",
                "date"
              )}

              {field(
                "Tanggal Selesai",
                "tanggalSelesai",
                "date"
              )}
            </div>

            <div className="revisi-period-info">
              Kelas Pagi: 8–12 bulan.
              Kelas Malam: 4–6 bulan.
              Pengecualian berdasarkan kontrak perusahaan
              diperiksa oleh Koordinator Magang.
            </div>
          </section>

          <section className="revisi-card">
            <h2>
              <UploadCloud size={20} />
              Dokumen Persyaratan
            </h2>

            <p className="revisi-current-file">
              Dokumen sebelumnya:
              <strong>
                {" "}
                {selected.namaDokumen || "Tidak tersedia"}
              </strong>
            </p>

            <label className="revisi-upload">
              <UploadCloud size={30} />

              <strong>
                {dokumenBaru
                  ? dokumenBaru.name
                  : "Pilih dokumen pengganti (opsional)"}
              </strong>

              <span>
                PDF, JPG, atau PNG. Maksimal 5 MB.
              </span>

              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const file =
                    e.target.files?.[0] || null;

                  if (
                    file &&
                    ![
                      "application/pdf",
                      "image/jpeg",
                      "image/png",
                    ].includes(file.type)
                  ) {
                    setPesan(
                      "Format dokumen harus PDF, JPG, atau PNG."
                    );
                    setDokumenBaru(null);
                    e.target.value = "";
                    return;
                  }

                  if (
                    file &&
                    file.size > 5 * 1024 * 1024
                  ) {
                    setPesan(
                      "Ukuran dokumen maksimal 5 MB."
                    );
                    setDokumenBaru(null);
                    e.target.value = "";
                    return;
                  }

                  setDokumenBaru(file);
                  setPesan("");
                }}
              />
            </label>
          </section>

          {pesan && (
            <div className="revisi-error">
              <AlertCircle size={18} />
              {pesan}
            </div>
          )}

          <div className="revisi-actions">
            <button
              type="button"
              className="revisi-cancel"
              onClick={() => pilihPengajuan("")}
            >
              Batal
            </button>

            <button
              type="submit"
              className="revisi-submit"
              disabled={menyimpan}
            >
              <RefreshCw size={18} />
              Kirim Ulang Pengajuan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}