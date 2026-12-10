
import { useState } from "react";
import {
  FileCheck2,
  FileText,
  Download,
  Eye,
  Clock3,
  CheckCircle2,
  Info,
  X,
  Building2,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import "../../styles/BorangMagang.css";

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

function sudahDisahkan(status) {
  return status === "Terverifikasi" || status === "Disetujui";
}

export default function BorangMagang() {
  const [pengajuan] = useState(bacaPengajuan);
  const [selected, setSelected] = useState(null);

  const borangTersedia = pengajuan.filter((item) =>
    sudahDisahkan(item.status)
  );

  const menunggu = pengajuan.filter(
    (item) => !sudahDisahkan(item.status)
  );

  const detail = (label, value) => (
    <div className="borang-detail-row" key={label}>
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  );

  const downloadBorang = (item) => {
    if (!sudahDisahkan(item.status)) return;

    // Membuat dokumen cetak simulasi.
    // Browser dapat menyimpannya sebagai PDF.
    const escapeHtml = (value) =>
      String(value ?? "-")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

    const baris = (label, value) => `
      <tr>
        <td class="label">${escapeHtml(label)}</td>
        <td>:</td>
        <td>${escapeHtml(value)}</td>
      </tr>
    `;

    const html = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Borang Magang - ${escapeHtml(item.id)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #111827;
            margin: 40px;
            font-size: 13px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #111827;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }
          h1 {
            font-size: 19px;
            margin: 8px 0;
          }
          h2 {
            font-size: 14px;
            margin-top: 25px;
            border-bottom: 1px solid #ddd;
            padding-bottom: 8px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          td {
            padding: 8px 4px;
            vertical-align: top;
          }
          td.label {
            width: 185px;
          }
          .signature {
            margin-top: 45px;
            text-align: right;
          }
          .signature-box {
            display: inline-block;
            width: 240px;
            text-align: center;
          }
          .placeholder {
            border: 1px dashed #64748b;
            padding: 20px 10px;
            margin: 20px 0;
            color: #64748b;
            font-size: 11px;
          }
          .watermark {
            color: #b91c1c;
            font-weight: bold;
            text-align: center;
            padding: 12px;
            border: 1px solid #fecaca;
            background: #fef2f2;
          }
          @media print {
            @page {
              size: A4;
              margin: 18mm;
            }
            body {
              margin: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="watermark">
          SIMULASI FRONTEND — BUKAN BORANG RESMI
        </div>

        <div class="header">
          <strong>POLITEKNIK NEGERI BATAM</strong>
          <h1>BORANG PENDAFTARAN MAGANG</h1>
          <div>InternaSys — Sistem Pendaftaran dan Pendataan Magang</div>
        </div>

        <h2>Informasi Mahasiswa</h2>
        <table>
          ${baris("Nama Mahasiswa", item.nama)}
          ${baris("NIM", item.nim)}
          ${baris("Program Studi", item.programStudi)}
          ${baris("Kelas", item.kelas)}
        </table>

        <h2>Informasi Pendaftaran Magang</h2>
        <table>
          ${baris("ID Pengajuan", item.id)}
          ${baris("Jalur Pendaftaran", item.jalur)}
          ${baris("Perusahaan Tujuan", item.perusahaan)}
          ${baris("Alamat Perusahaan", item.alamatPerusahaan)}
          ${baris("Tanggal Mulai", formatTanggal(item.tanggalMulai))}
          ${baris("Tanggal Selesai", formatTanggal(item.tanggalSelesai))}
          ${baris("Status Pengajuan", item.status)}
        </table>

        <div class="signature">
          <div class="signature-box">
            <p>Koordinator Magang</p>
            <div class="placeholder">
              Tempat TTE / QR Code resmi
              <br />
              Belum terintegrasi
            </div>
            <strong>${escapeHtml(item.koordinator)}</strong>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const windowCetak = window.open(url, "_blank");

    if (!windowCetak) {
      alert(
        "Popup diblokir browser. Izinkan popup untuk mencetak borang."
      );
    }

    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  return (
    <div className="borang-page">
      <div className="borang-heading">
        <div>
          <h1>Borang Pendaftaran Magang</h1>
          <p>
            Lihat dan unduh borang pendaftaran yang telah
            diverifikasi Koordinator Magang.
          </p>
        </div>

        <div className="borang-heading-icon">
          <FileCheck2 size={26} />
        </div>
      </div>

      <div className="borang-info">
        <Info size={19} />
        <span>
          Borang tersedia setelah pengajuan disetujui
          Koordinator Magang. Versi saat ini masih
          simulasi dan belum menggunakan TTE/QR resmi.
        </span>
      </div>

      <div className="borang-summary">
        <div className="borang-summary-card">
          <div className="borang-summary-icon blue">
            <FileText size={21} />
          </div>
          <span>Total Pengajuan</span>
          <strong>{pengajuan.length}</strong>
        </div>

        <div className="borang-summary-card">
          <div className="borang-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <span>Borang Tersedia</span>
          <strong>{borangTersedia.length}</strong>
        </div>

        <div className="borang-summary-card">
          <div className="borang-summary-icon orange">
            <Clock3 size={21} />
          </div>
          <span>Belum Tersedia</span>
          <strong>{menunggu.length}</strong>
        </div>
      </div>

      <section className="borang-card">
        <h2>
          <FileText size={20} />
          Daftar Borang Magang
        </h2>

        {pengajuan.length === 0 ? (
          <div className="borang-empty">
            <FileText size={42} />
            <h3>Belum Ada Pengajuan</h3>
            <p>
              Silakan melakukan pengajuan magang terlebih dahulu.
            </p>
          </div>
        ) : (
          <div className="borang-table-scroll">
            <table className="borang-table">
              <thead>
                <tr>
                  <th>ID Pengajuan</th>
                  <th>Perusahaan</th>
                  <th>Tanggal Pengajuan</th>
                  <th>Status Borang</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {pengajuan.map((item) => {
                  const tersedia = sudahDisahkan(item.status);

                  return (
                    <tr key={item.id}>
                      <td className="borang-id">
                        {item.id}
                      </td>

                      <td>
                        <div className="borang-company">
                          <Building2 size={16} />
                          {item.perusahaan || "-"}
                        </div>
                      </td>

                      <td>
                        {formatTanggal(item.tanggalPengajuan)}
                      </td>

                      <td>
                        <span
                          className={`borang-badge ${
                            tersedia ? "available" : "waiting"
                          }`}
                        >
                          {tersedia
                            ? "Tersedia (Simulasi)"
                            : "Belum Tersedia"}
                        </span>
                      </td>

                      <td>
                        <div className="borang-actions">
                          <button
                            className="borang-view"
                            onClick={() => setSelected(item)}
                            title="Lihat informasi borang"
                          >
                            <Eye size={16} />
                            Detail
                          </button>

                          <button
                            className="borang-download"
                            disabled={!tersedia}
                            onClick={() => downloadBorang(item)}
                            title={
                              tersedia
                                ? "Cetak atau simpan sebagai PDF simulasi"
                                : "Menunggu verifikasi Koordinator"
                            }
                          >
                            <Download size={16} />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div
          className="borang-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="borang-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detail Borang Magang"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="borang-modal-heading">
              <div>
                <h2>Detail Borang Magang</h2>
                <p>{selected.id}</p>
              </div>

              <button
                className="borang-close"
                onClick={() => setSelected(null)}
                aria-label="Tutup"
              >
                <X size={21} />
              </button>
            </div>

            <div className="borang-modal-content">
              <h3>
                <FileText size={18} />
                Informasi Mahasiswa
              </h3>

              {detail("Nama", selected.nama)}
              {detail("NIM", selected.nim)}
              {detail("Program Studi", selected.programStudi)}
              {detail("Kelas", selected.kelas)}

              <h3>
                <Building2 size={18} />
                Informasi Magang
              </h3>

              {detail("Perusahaan", selected.perusahaan)}
              {detail("Jalur", selected.jalur)}
              {detail(
                "Tanggal Mulai",
                formatTanggal(selected.tanggalMulai)
              )}
              {detail(
                "Tanggal Selesai",
                formatTanggal(selected.tanggalSelesai)
              )}

              <h3>
                <CalendarDays size={18} />
                Informasi Pengajuan
              </h3>

              {detail(
                "Tanggal Pengajuan",
                formatTanggal(selected.tanggalPengajuan)
              )}

              {detail(
                "Koordinator Magang",
                selected.koordinator
              )}

              <div className="borang-verification">
                <ShieldCheck size={21} />

                <div>
                  <strong>
                    {sudahDisahkan(selected.status)
                      ? "Pengajuan Terverifikasi (Simulasi)"
                      : "Menunggu Pengesahan"}
                  </strong>

                  <p>
                    {sudahDisahkan(selected.status)
                      ? "Borang simulasi dapat dicetak atau disimpan sebagai PDF. TTE/QR resmi belum tersedia."
                      : "Borang belum dapat diunduh sampai pengajuan diverifikasi Koordinator Magang."}
                  </p>
                </div>
              </div>
            </div>

            <div className="borang-modal-footer">
              <button
                className="borang-close-button"
                onClick={() => setSelected(null)}
              >
                Tutup
              </button>

              {sudahDisahkan(selected.status) && (
                <button
                  className="borang-download-button"
                  onClick={() => downloadBorang(selected)}
                >
                  <Download size={17} />
                  Simpan PDF Simulasi
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
