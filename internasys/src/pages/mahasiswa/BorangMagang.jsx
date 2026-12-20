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

import { usePengajuanSaya } from "../../services/usePengajuanSaya";
import { ambilQrTteBorang } from "../../services/api";
import logoPolibatam from "../../assets/poltek.png";
import "../../styles/BorangMagang.css";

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

// Ubah gambar menjadi data URL supaya tetap tampil di jendela cetak
async function urlKeDataUrl(url) {
  try {
    const blob = await (await fetch(url)).blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

function sudahDisahkan(status) {
  return status === "Terverifikasi" || status === "Disetujui";
}

export default function BorangMagang() {
  const { data: pengajuan, loading, error } = usePengajuanSaya();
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

  const downloadBorang = async (item) => {
    if (!sudahDisahkan(item.status)) return;

    // QR TTE milik koordinator (dibuat di tte.polibatam.ac.id)
    let qrTte = "";
    try {
      qrTte = await ambilQrTteBorang(item.id);
    } catch {
      qrTte = "";
    }

    if (
      !qrTte &&
      !window.confirm(
        "Koordinator Magang belum mengunggah QR TTE, jadi borang akan tercetak tanpa QR. Tetap lanjutkan?"
      )
    ) {
      return;
    }

    const escapeHtml = (value) =>
      String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");

    const titik = (panjang) => ".".repeat(panjang);
    const isi = (nilai, panjang = 40) =>
      nilai ? escapeHtml(nilai) : titik(panjang);

    // Lama magang dalam bulan (dibulatkan)
    const mulai = new Date(item.tanggalMulai);
    const selesai = new Date(item.tanggalSelesai);
    const lamaBulan = Math.max(
      1,
      Math.round((selesai - mulai) / (1000 * 60 * 60 * 24 * 30.4375))
    );

    // "kerja sama/jalur mandiri*)" : yang tidak dipilih dicoret
    const mandiri = String(item.jalur || "").toLowerCase().includes("mandiri");
    const jalurHtml = mandiri
      ? '<span class="coret">kerja sama</span>/jalur mandiri'
      : 'kerja sama/<span class="coret">jalur mandiri</span>';

    const logoUrl = await urlKeDataUrl(logoPolibatam);

    const baris = (label, nilai) => `
      <tr>
        <td class="label">${label}</td>
        <td class="titik">:</td>
        <td>${nilai}</td>
      </tr>`;

    const html = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8" />
        <title>Borang Pendaftaran Magang - ${escapeHtml(item.kode)}</title>
        <style>
          @page { size: A4; margin: 18mm 22mm; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            font-family: Cambria, "Times New Roman", serif;
            font-size: 12pt;
            color: #000;
            line-height: 1.5;
          }
          .kop {
            display: flex;
            align-items: center;
            gap: 14px;
            padding-bottom: 6px;
            border-bottom: 2px solid #555;
          }
          .kop img { height: 62px; }
          .kop .nomor {
            font-family: Arial, Helvetica, sans-serif;
            font-weight: bold;
            font-size: 13pt;
          }
          .kop .tanggal {
            font-family: Arial, Helvetica, sans-serif;
            font-weight: bold;
            font-size: 13pt;
          }
          h2 {
            text-align: center;
            font-size: 12pt;
            text-decoration: underline;
            margin: 26px 0 22px;
          }
          p { margin: 0 0 10px; }
          table.data { border-collapse: collapse; margin: 0 0 16px 36px; }
          table.data td { vertical-align: top; padding: 1px 0; }
          td.label { width: 150px; }
          td.titik { width: 22px; }
          .coret { text-decoration: line-through; }
          .ttd {
            display: flex;
            justify-content: space-between;
            margin-top: 40px;
            page-break-inside: avoid;
          }
          .ttd > div { width: 46%; }
          .ttd .kanan { text-align: left; }
          .qr {
            width: 110px;
            height: 110px;
            display: block;
            margin: 8px 0 6px;
          }
          .ruang-qr { height: 124px; }
          .ruang-ttd { height: 124px; }
          .nama { font-weight: bold; }
          .catatan { margin-top: 18px; font-size: 11pt; }
        </style>
      </head>
      <body>
        <div class="kop">
          ${logoUrl ? `<img src="${logoUrl}" alt="Politeknik Negeri Batam" />` : ""}
          <div>
            <div class="nomor">No.BO.8.4.1.1-V0 &nbsp;Borang Pendaftaran Magang</div>
            <div class="tanggal">21 Juli 2020</div>
          </div>
        </div>

        <h2>PENDAFTARAN MAGANG</h2>

        <p>Saya yang bertandatangan di bawah ini :</p>
        <table class="data">
          ${baris("NIM", escapeHtml(item.nim))}
          ${baris("Nama", escapeHtml(item.nama))}
          ${baris("Program Studi", escapeHtml(item.programStudi))}
        </table>

        <p>akan mengajukan permohonan magang pada perusahaan :</p>
        <table class="data">
          ${baris("Nama Perusahaan", escapeHtml(item.perusahaan))}
          ${baris("Alamat", escapeHtml(item.alamatPerusahaan))}
          ${baris("Telepon", isi(item.teleponPerusahaan, 30))}
        </table>

        <p>
          Terhitung mulai tanggal <strong>${escapeHtml(formatTanggal(item.tanggalMulai))}</strong>
          sampai dengan tanggal <strong>${escapeHtml(formatTanggal(item.tanggalSelesai))}</strong>
          selama <strong>${lamaBulan}</strong> bulan.
        </p>

        <p>
          Kesempatan magang ini diperoleh melalui ${jalurHtml}<sup>*)</sup>
        </p>

        <div class="ttd">
          <div>
            <p>Mengetahui,<br />Koordinator Magang,</p>
            ${
              qrTte
                ? `<img class="qr" src="${qrTte}" alt="QR TTE Koordinator Magang" />`
                : '<div class="ruang-qr"></div>'
            }
            <div class="nama">${escapeHtml(item.koordinator)}</div>
          </div>

          <div class="kanan">
            <p>Batam, ${escapeHtml(formatTanggal(item.tanggalVerifikasi))}<br />Pemohon Magang,</p>
            <div class="ruang-ttd"></div>
            <div class="nama">${escapeHtml(item.nama)}</div>
          </div>
        </div>

        <p class="catatan"><sup>*)</sup>coret yang tidak perlu</p>

        <script>
          window.onload = function () {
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
      {loading && <p>Memuat data dari server...</p>}
      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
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
          Koordinator Magang. Borang dapat dicetak atau
          disimpan sebagai PDF.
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
                        {item.kode}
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
                            ? "Tersedia"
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
                                ? "Cetak atau simpan sebagai PDF"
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
                <p>{selected.kode}</p>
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
                      ? "Pengajuan Terverifikasi"
                      : "Menunggu Pengesahan"}
                  </strong>

                  <p>
                    {sudahDisahkan(selected.status)
                      ? "Borang sudah disahkan Koordinator Magang dan dapat dicetak atau disimpan sebagai PDF."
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
                  Simpan PDF
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}