const db = require('../db');
const { hariKerjaKe, sisaHariKerja, kunci } = require('./hariKerja');

const MASA_TUNGGU_HARI_KERJA = 10;

async function cekBolehMengajukan(mahasiswaId) {
  const [rows] = await db.execute(
    `SELECT id, status, status_penerimaan, tanggal_verifikasi
     FROM pengajuan WHERE mahasiswa_id = ? ORDER BY id DESC`,
    [mahasiswaId]
  );

  if (rows.some((r) => r.status_penerimaan === 'Diterima')) {
    return {
      boleh: false,
      kode: 'diterima',
      alasan: 'Anda sudah dikonfirmasi diterima magang, sehingga tidak dapat membuat pengajuan baru.',
    };
  }

  if (rows.some((r) => r.status === 'Menunggu Verifikasi' || r.status === 'Perlu Revisi')) {
    return {
      boleh: false,
      kode: 'diproses',
      alasan:
        'Anda masih memiliki pengajuan yang sedang diproses. Tunggu verifikasi Koordinator, atau perbaiki lewat menu Revisi Pengajuan bila diminta revisi.',
    };
  }

  const terverifikasi = rows
    .filter((r) => r.status === 'Terverifikasi' && r.tanggal_verifikasi)
    .sort((a, b) => String(b.tanggal_verifikasi).localeCompare(String(a.tanggal_verifikasi)))[0];

  if (terverifikasi) {
    const batas = hariKerjaKe(terverifikasi.tanggal_verifikasi, MASA_TUNGGU_HARI_KERJA);
    const hariIni = new Date();
    const hariIniTanpaJam = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate());

    if (hariIniTanpaJam <= batas) {
      const sisa = sisaHariKerja(hariIni, batas);
      const bolehLagi = new Date(batas);
      bolehLagi.setDate(bolehLagi.getDate() + 1);

      return {
        boleh: false,
        kode: 'masa_tunggu',
        alasan: `Borang pengajuan Anda sudah terbit. Pengajuan baru baru dapat dibuat setelah masa tunggu ${MASA_TUNGGU_HARI_KERJA} hari kerja berakhir (sisa ${sisa} hari kerja).`,
        sisaHariKerja: sisa,
        totalHariKerja: MASA_TUNGGU_HARI_KERJA,
        tanggalVerifikasi: String(terverifikasi.tanggal_verifikasi).slice(0, 10),
        tanggalBolehMengajukan: kunci(bolehLagi),
      };
    }
  }

  return { boleh: true, kode: 'bebas', alasan: '' };
}

module.exports = { cekBolehMengajukan, MASA_TUNGGU_HARI_KERJA };
