const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { wajibLogin, wajibRole } = require('../middleware/auth');
const crypto = require('crypto');
const { cekBolehMengajukan } = require('../services/aturanPengajuan');
const { buatNotifikasi, labelMahasiswa, kodePengajuan } = require('../services/notifikasi');
const router = express.Router();

// Nomor telepon: angka, spasi, tanda + - ( ), 6-20 karakter
const teleponValid = (teks) => /^[0-9+\-\s()]{6,20}$/.test(String(teks || '').trim());

// Telepon perusahaan dari Data Perusahaan (dicocokkan lewat nama) untuk borang.
// Dibuat terpisah dan aman: bila gagal, borang tetap bisa dicetak tanpa telepon.
async function petaTeleponPerusahaan() {
  const peta = new Map();
  try {
    const [rows] = await db.query('SELECT nama, telepon FROM perusahaan');
    rows.forEach((r) => {
      if (r.telepon) peta.set(String(r.nama).trim().toLowerCase(), r.telepon);
    });
  } catch (err) {
    console.error('Gagal membaca telepon perusahaan:', err.message);
  }
  return peta;
}

// ---------- Pengaturan unggah dokumen ----------
const folderUpload = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(folderUpload, { recursive: true });

const FORMAT_BOLEH = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: folderUpload,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const sah = FORMAT_BOLEH[ext] === file.mimetype;
    cb(sah ? null : new Error('Format dokumen harus PDF, JPG, atau PNG'), sah);
  },
});

// Pembungkus agar error unggah menjadi pesan JSON yang rapi
function unggahDokumen(req, res, next) {
  upload.single('dokumen')(req, res, (err) => {
    if (!err) return next();
    const pesan =
      err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran dokumen maksimal 5 MB' : err.message;
    res.status(400).json({ success: false, message: pesan });
  });
}

// Unggah bukti penerimaan (field 'bukti', opsional saat mengedit)
function unggahBukti(req, res, next) {
  upload.single('bukti')(req, res, (err) => {
    if (!err) return next();
    const pesan =
      err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran bukti maksimal 5 MB' : err.message;
    res.status(400).json({ success: false, message: pesan });
  });
}

// Kode verifikasi borang untuk QR: <id>.<tanda tangan HMAC>, tidak bisa ditebak
function tandaTangan(id) {
  return crypto
    .createHmac('sha256', process.env.JWT_SECRET || 'internasys')
    .update(`borang:${id}`)
    .digest('hex')
    .slice(0, 20);
}
const kodeVerifikasi = (id) => `${id}.${tandaTangan(id)}`;

function hapusFile(namaFile) {
  if (!namaFile) return;
  fs.unlink(path.join(folderUpload, namaFile), () => {});
}

// ---------- Bantuan ----------
const JALUR_VALID = ['Kerja Sama', 'Mandiri'];

const SELECT_PENGAJUAN = `
  SELECT pj.id, pj.jalur, pj.perusahaan, pj.alamat_perusahaan, pj.telepon_perusahaan,
         pj.tanggal_mulai, pj.tanggal_selesai, pj.dokumen_nama, pj.dokumen_path,
         pj.status, pj.catatan_revisi, pj.tanggal_pengajuan, pj.tanggal_revisi,
         pj.status_penerimaan, pj.tanggal_konfirmasi, pj.tanggal_verifikasi,
         pj.tanggal_mulai_aktual, pj.tanggal_selesai_aktual,
         pj.bukti_nama, pj.bukti_path,
         pj.mahasiswa_id, m.nama AS nama, m.identitas AS nim,
         d.program_studi, d.kelas,
         pj.koordinator_id, k.nama AS koordinator
  FROM pengajuan pj
  JOIN pengguna m ON m.id = pj.mahasiswa_id
  LEFT JOIN data_induk_mahasiswa d ON d.nim = m.identitas
  JOIN pengguna k ON k.id = pj.koordinator_id`;

const keIso = (waktu) => (waktu ? waktu.replace(' ', 'T') : null);

// Ubah baris database menjadi bentuk yang dipakai halaman React
function bentuk(r) {
  return {
    id: r.id,
    kode: `PGJ-${String(r.id).padStart(4, '0')}`,
    mahasiswaId: r.mahasiswa_id,
    nama: r.nama,
    nim: r.nim,
    programStudi: r.program_studi,
    kelas: r.kelas,
    jalur: r.jalur,
    perusahaan: r.perusahaan,
    alamatPerusahaan: r.alamat_perusahaan,
    teleponPerusahaan: r.telepon_perusahaan || '',
    koordinatorId: r.koordinator_id,
    koordinator: r.koordinator,
    tanggalMulai: r.tanggal_mulai,
    tanggalSelesai: r.tanggal_selesai,
    namaDokumen: r.dokumen_nama,
    status: r.status,
    catatanRevisi: r.catatan_revisi || '',
    tanggalPengajuan: keIso(r.tanggal_pengajuan),
    tanggalRevisi: keIso(r.tanggal_revisi),
    statusPenerimaan: r.status_penerimaan,
    tanggalKonfirmasi: keIso(r.tanggal_konfirmasi),
    tanggalVerifikasi: keIso(r.tanggal_verifikasi),
    tanggalMulaiAktual: r.tanggal_mulai_aktual,
    tanggalSelesaiAktual: r.tanggal_selesai_aktual,
    namaBukti: r.bukti_nama,
    kodeVerifikasi: r.status === 'Terverifikasi' ? kodeVerifikasi(r.id) : null,
  };
}

async function ambilPengajuan(id) {
  const [rows] = await db.execute(`${SELECT_PENGAJUAN} WHERE pj.id = ?`, [id]);
  return rows[0] || null;
}

function tambahBulan(teksTanggal, jumlah) {
  const d = new Date(teksTanggal + 'T00:00:00');
  d.setMonth(d.getMonth() + jumlah);
  return d;
}

// Aturan durasi: kelas Pagi 8-12 bulan, kelas Malam 4-6 bulan
function periksaPeriode(kelas, tanggalMulai, tanggalSelesai) {
  const mulai = new Date(tanggalMulai + 'T00:00:00');
  const selesai = new Date(tanggalSelesai + 'T00:00:00');

  if (Number.isNaN(mulai.getTime()) || Number.isNaN(selesai.getTime())) {
    return 'Format tanggal tidak valid';
  }
  if (selesai <= mulai) {
    return 'Tanggal selesai harus setelah tanggal mulai';
  }

  const min = kelas === 'Pagi' ? 8 : 4;
  const max = kelas === 'Pagi' ? 12 : 6;

  if (selesai < tambahBulan(tanggalMulai, min) || selesai > tambahBulan(tanggalMulai, max)) {
    return `Durasi magang kelas ${kelas} harus ${min}–${max} bulan. Jika ada pengecualian berdasarkan kontrak perusahaan, diperlukan pemeriksaan Koordinator.`;
  }
  return null;
}

async function ambilKelas(penggunaId) {
  const [rows] = await db.execute(
    `SELECT d.kelas FROM pengguna p
     LEFT JOIN data_induk_mahasiswa d ON d.nim = p.identitas
     WHERE p.id = ?`,
    [penggunaId]
  );
  return rows[0]?.kelas || null;
}

async function koordinatorAda(id) {
  const [rows] = await db.execute(
    "SELECT id FROM pengguna WHERE id = ? AND role = 'koordinator'",
    [id]
  );
  return rows.length > 0;
}

const gagal = (res, kode, pesan) => res.status(kode).json({ success: false, message: pesan });

// ================= MAHASISWA =================

// Ajukan magang baru (form + dokumen)
router.post('/', wajibLogin, wajibRole('mahasiswa'), unggahDokumen, async (req, res) => {
  const { jalur, perusahaan, alamatPerusahaan, teleponPerusahaan, koordinatorId, tanggalMulai, tanggalSelesai } = req.body;

  try {
    if (
      !jalur || !perusahaan?.trim() || !alamatPerusahaan?.trim() || !teleponPerusahaan?.trim() ||
      !koordinatorId || !tanggalMulai || !tanggalSelesai || !req.file
    ) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Lengkapi seluruh data dan unggah dokumen persyaratan');
    }
    if (!teleponValid(teleponPerusahaan)) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Nomor telepon perusahaan tidak valid (hanya angka, +, -, spasi, dan tanda kurung)');
    }
    if (!JALUR_VALID.includes(jalur)) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Jalur magang tidak dikenali');
    }
    if (!(await koordinatorAda(koordinatorId))) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Koordinator tidak ditemukan');
    }

    // Aturan: sudah diterima / masih diproses / masa tunggu 10 hari kerja
    const aturan = await cekBolehMengajukan(req.user.id);
    if (!aturan.boleh) {
      hapusFile(req.file.filename);
      return gagal(res, 403, aturan.alasan);
    }

    const kelas = await ambilKelas(req.user.id);
    if (!kelas) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Data kelas mahasiswa tidak ditemukan');
    }

    const pesanPeriode = periksaPeriode(kelas, tanggalMulai, tanggalSelesai);
    if (pesanPeriode) {
      hapusFile(req.file.filename);
      return gagal(res, 400, pesanPeriode);
    }

    const [hasil] = await db.execute(
      `INSERT INTO pengajuan
        (mahasiswa_id, koordinator_id, jalur, perusahaan, alamat_perusahaan, telepon_perusahaan,
         tanggal_mulai, tanggal_selesai, dokumen_nama, dokumen_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, koordinatorId, jalur, perusahaan.trim(), alamatPerusahaan.trim(),
        teleponPerusahaan.trim(), tanggalMulai, tanggalSelesai, req.file.originalname, req.file.filename,
      ]
    );

    await buatNotifikasi(koordinatorId, {
      tipe: 'pengajuan_baru',
      judul: 'Pengajuan magang baru',
      pesan: `${await labelMahasiswa(req.user.id)} mengajukan magang ke ${perusahaan.trim()}.`,
      pengajuanId: hasil.insertId,
    });

    res.status(201).json({
      success: true,
      message: 'Pengajuan berhasil disimpan',
      data: { id: hasil.insertId },
    });
  } catch (err) {
    hapusFile(req.file?.filename);
    console.error(err);
    gagal(res, 500, 'Gagal menyimpan pengajuan');
  }
});

// Daftar pengajuan milik mahasiswa yang login
router.get('/saya', wajibLogin, wajibRole('mahasiswa'), async (req, res) => {
  try {
    const [rows] = await db.execute(
      `${SELECT_PENGAJUAN} WHERE pj.mahasiswa_id = ? ORDER BY pj.id DESC`,
      [req.user.id]
    );
    const telepon = await petaTeleponPerusahaan();
    res.json({
      success: true,
      data: rows.map((r) => ({
        ...bentuk(r),
        teleponPerusahaan:
          r.telepon_perusahaan ||
          telepon.get(String(r.perusahaan || '').trim().toLowerCase()) ||
          '',
      })),
    });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil data pengajuan');
  }
});

// Verifikasi keaslian borang lewat QR (publik, tanpa login, kode ditandatangani)
router.get('/verifikasi/:kode', async (req, res) => {
  try {
    const [idTeks, ttd = ''] = String(req.params.kode).split('.');
    const id = Number(idTeks);
    const benar = Number.isInteger(id) ? tandaTangan(id) : '';
    const cocok =
      benar.length > 0 &&
      ttd.length === benar.length &&
      crypto.timingSafeEqual(Buffer.from(ttd), Buffer.from(benar));

    if (!cocok) return gagal(res, 404, 'Kode verifikasi tidak valid');

    const p = await ambilPengajuan(id);
    if (!p || p.status !== 'Terverifikasi') {
      return gagal(res, 404, 'Borang tidak ditemukan atau belum disahkan');
    }

    const d = bentuk(p);
    res.json({
      success: true,
      data: {
        kode: d.kode,
        nama: d.nama,
        nim: d.nim,
        programStudi: d.programStudi,
        kelas: d.kelas,
        jalur: d.jalur,
        perusahaan: d.perusahaan,
        tanggalMulai: d.tanggalMulai,
        tanggalSelesai: d.tanggalSelesai,
        koordinator: d.koordinator,
        tanggalPengesahan: d.tanggalVerifikasi,
      },
    });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal memeriksa borang');
  }
});

// Apakah mahasiswa boleh membuat pengajuan baru? (dipakai dashboard dan halaman pengajuan)
router.get('/masa-tunggu', wajibLogin, wajibRole('mahasiswa'), async (req, res) => {
  try {
    res.json({ success: true, data: await cekBolehMengajukan(req.user.id) });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal memeriksa masa tunggu');
  }
});

// Kirim ulang pengajuan yang perlu revisi
router.put('/:id/revisi', wajibLogin, wajibRole('mahasiswa'), unggahDokumen, async (req, res) => {
  try {
    const lama = await ambilPengajuan(req.params.id);

    if (!lama || lama.mahasiswa_id !== req.user.id) {
      hapusFile(req.file?.filename);
      return gagal(res, 404, 'Pengajuan tidak ditemukan');
    }
    if (lama.status !== 'Perlu Revisi') {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Pengajuan ini tidak sedang meminta revisi');
    }

    // Kolom yang tidak dikirim memakai nilai lama
    const jalur = req.body.jalur || lama.jalur;
    const perusahaan = (req.body.perusahaan || lama.perusahaan).trim();
    const alamat = (req.body.alamatPerusahaan || lama.alamat_perusahaan).trim();
    const telepon = String(req.body.teleponPerusahaan || lama.telepon_perusahaan || '').trim();
    if (!telepon) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Nomor telepon perusahaan wajib diisi');
    }
    if (!teleponValid(telepon)) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Nomor telepon perusahaan tidak valid (hanya angka, +, -, spasi, dan tanda kurung)');
    }
    const koordinatorId = req.body.koordinatorId || lama.koordinator_id;
    const tanggalMulai = req.body.tanggalMulai || lama.tanggal_mulai;
    const tanggalSelesai = req.body.tanggalSelesai || lama.tanggal_selesai;

    if (!JALUR_VALID.includes(jalur)) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Jalur magang tidak dikenali');
    }
    if (!(await koordinatorAda(koordinatorId))) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Koordinator tidak ditemukan');
    }

    const kelas = await ambilKelas(req.user.id);
    const pesanPeriode = periksaPeriode(kelas, tanggalMulai, tanggalSelesai);
    if (pesanPeriode) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, pesanPeriode);
    }

    const dokumenNama = req.file ? req.file.originalname : lama.dokumen_nama;
    const dokumenPath = req.file ? req.file.filename : lama.dokumen_path;

    await db.execute(
      `UPDATE pengajuan
       SET jalur = ?, perusahaan = ?, alamat_perusahaan = ?, telepon_perusahaan = ?, koordinator_id = ?,
           tanggal_mulai = ?, tanggal_selesai = ?, dokumen_nama = ?, dokumen_path = ?,
           status = 'Menunggu Verifikasi', tanggal_revisi = NOW()
       WHERE id = ?`,
      [jalur, perusahaan, alamat, telepon, koordinatorId, tanggalMulai, tanggalSelesai,
       dokumenNama, dokumenPath, lama.id]
    );

    if (req.file) hapusFile(lama.dokumen_path); // buang dokumen lama

    await buatNotifikasi(koordinatorId, {
      tipe: 'revisi_dikirim',
      judul: 'Revisi pengajuan dikirim ulang',
      pesan: `${await labelMahasiswa(req.user.id)} mengirim ulang pengajuan ${kodePengajuan(lama.id)} setelah revisi.`,
      pengajuanId: lama.id,
    });

    res.json({ success: true, message: 'Revisi berhasil dikirim' });
  } catch (err) {
    hapusFile(req.file?.filename);
    console.error(err);
    gagal(res, 500, 'Gagal mengirim revisi');
  }
});

// Konfirmasi penerimaan magang (dipakai juga untuk mengedit konfirmasi)
router.put('/:id/konfirmasi', wajibLogin, wajibRole('mahasiswa'), unggahBukti, async (req, res) => {
  const { tanggalMulaiAktual, tanggalSelesaiAktual } = req.body;
  const buangUpload = () => req.file && hapusFile(req.file.filename);

  try {
    const p = await ambilPengajuan(req.params.id);

    if (!p || p.mahasiswa_id !== req.user.id) {
      buangUpload();
      return gagal(res, 404, 'Pengajuan tidak ditemukan');
    }
    if (p.status !== 'Terverifikasi') {
      buangUpload();
      return gagal(res, 400, 'Pengajuan belum diverifikasi Koordinator');
    }
    if (!tanggalMulaiAktual || !tanggalSelesaiAktual) {
      buangUpload();
      return gagal(res, 400, 'Tanggal mulai dan selesai magang wajib diisi');
    }
    if (new Date(tanggalSelesaiAktual) <= new Date(tanggalMulaiAktual)) {
      buangUpload();
      return gagal(res, 400, 'Tanggal selesai harus setelah tanggal mulai magang');
    }
    // Konfirmasi pertama wajib melampirkan bukti; saat edit boleh memakai bukti lama
    if (!req.file && !p.bukti_path) {
      return gagal(res, 400, 'Bukti penerimaan wajib diunggah');
    }

    const sudahDiterima = p.status_penerimaan === 'Diterima';
    const buktiNama = req.file ? req.file.originalname : p.bukti_nama;
    const buktiPath = req.file ? req.file.filename : p.bukti_path;

    await db.execute(
      `UPDATE pengajuan
       SET status_penerimaan = 'Diterima',
           tanggal_konfirmasi = COALESCE(tanggal_konfirmasi, NOW()),
           tanggal_mulai_aktual = ?, tanggal_selesai_aktual = ?,
           bukti_nama = ?, bukti_path = ?
       WHERE id = ?`,
      [tanggalMulaiAktual, tanggalSelesaiAktual, buktiNama, buktiPath, p.id]
    );

    // Bukti lama dihapus bila diganti
    if (req.file && p.bukti_path) hapusFile(p.bukti_path);

    await buatNotifikasi(p.koordinator_id, {
      tipe: 'konfirmasi_masuk',
      judul: sudahDiterima ? 'Konfirmasi penerimaan diperbarui' : 'Mahasiswa diterima magang',
      pesan: `${await labelMahasiswa(req.user.id)} ${
        sudahDiterima ? 'memperbarui konfirmasi' : 'mengonfirmasi diterima magang'
      } di ${p.perusahaan}.`,
      pengajuanId: p.id,
    });

    res.json({
      success: true,
      message: sudahDiterima ? 'Konfirmasi penerimaan diperbarui' : 'Konfirmasi penerimaan tersimpan',
    });
  } catch (err) {
    console.error(err);
    buangUpload();
    gagal(res, 500, 'Gagal menyimpan konfirmasi');
  }
});

// ================= KOORDINATOR =================

// Semua pengajuan
router.get('/', wajibLogin, wajibRole('koordinator'), async (req, res) => {
  try {
    // Setiap koordinator hanya melihat mahasiswa yang memilihnya
    const [rows] = await db.execute(
      `${SELECT_PENGAJUAN} WHERE pj.koordinator_id = ? ORDER BY pj.id DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: rows.map(bentuk) });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil data pengajuan');
  }
});

// Setujui atau minta revisi
router.put('/:id/verifikasi', wajibLogin, wajibRole('koordinator'), async (req, res) => {
  const { status, catatan } = req.body;

  if (!['Terverifikasi', 'Perlu Revisi'].includes(status)) {
    return gagal(res, 400, "Status harus 'Terverifikasi' atau 'Perlu Revisi'");
  }
  if (status === 'Perlu Revisi' && !catatan?.trim()) {
    return gagal(res, 400, 'Catatan revisi wajib diisi');
  }

  try {
    const p = await ambilPengajuan(req.params.id);
    if (!p || p.koordinator_id !== req.user.id) {
      return gagal(res, 404, 'Pengajuan tidak ditemukan');
    }

    if (p.status_penerimaan === 'Diterima') {
      return gagal(res, 400, 'Mahasiswa sudah dikonfirmasi diterima magang, status tidak dapat diubah');
    }
    // Sudah terverifikasi: jangan reset tanggal terbit borang
    if (p.status === 'Terverifikasi' && status === 'Terverifikasi') {
      return res.json({ success: true, message: 'Pengajuan sudah terverifikasi' });
    }

    const tanggalVerifikasi = status === 'Terverifikasi' ? 'NOW()' : 'NULL';
    await db.execute(
      `UPDATE pengajuan
       SET status = ?, catatan_revisi = ?, tanggal_verifikasi = ${tanggalVerifikasi}
       WHERE id = ?`,
      [status, status === 'Perlu Revisi' ? catatan.trim() : null, p.id]
    );

    const kode = kodePengajuan(p.id);
    if (status === 'Terverifikasi') {
      await buatNotifikasi(p.mahasiswa_id, {
        tipe: 'terverifikasi',
        judul: 'Pengajuan terverifikasi',
        pesan: `Pengajuan ${kode} ke ${p.perusahaan} sudah diverifikasi. Borang magang dapat diunduh. Pengajuan baru dapat dibuat setelah masa tunggu 10 hari kerja.`,
        pengajuanId: p.id,
      });
    } else {
      await buatNotifikasi(p.mahasiswa_id, {
        tipe: 'perlu_revisi',
        judul: 'Pengajuan perlu direvisi',
        pesan: `Pengajuan ${kode} ke ${p.perusahaan} perlu diperbaiki. Catatan: ${catatan.trim()}`,
        pengajuanId: p.id,
      });
    }

    res.json({ success: true, message: 'Status pengajuan diperbarui' });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal memperbarui status');
  }
});

// ================= DOKUMEN (pemilik atau koordinator) =================
router.get('/:id/dokumen', wajibLogin, async (req, res) => {
  try {
    const p = await ambilPengajuan(req.params.id);

    if (
      !p ||
      (req.user.role === 'mahasiswa' && p.mahasiswa_id !== req.user.id) ||
      (req.user.role === 'koordinator' && p.koordinator_id !== req.user.id)
    ) {
      return gagal(res, 404, 'Dokumen tidak ditemukan');
    }

    const lokasi = path.join(folderUpload, p.dokumen_path);
    if (!fs.existsSync(lokasi)) return gagal(res, 404, 'File dokumen tidak ada di server');

    res.download(lokasi, p.dokumen_nama);
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil dokumen');
  }
});

// Unduh bukti penerimaan (pemilik pengajuan atau koordinator)
router.get('/:id/bukti', wajibLogin, async (req, res) => {
  try {
    const p = await ambilPengajuan(req.params.id);

    if (
      !p ||
      (req.user.role === 'mahasiswa' && p.mahasiswa_id !== req.user.id) ||
      (req.user.role === 'koordinator' && p.koordinator_id !== req.user.id)
    ) {
      return gagal(res, 404, 'Bukti tidak ditemukan');
    }
    if (!p.bukti_path) return gagal(res, 404, 'Bukti penerimaan belum diunggah');

    const lokasi = path.join(folderUpload, p.bukti_path);
    if (!fs.existsSync(lokasi)) return gagal(res, 404, 'File bukti tidak ada di server');

    res.download(lokasi, p.bukti_nama);
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil bukti');
  }
});

module.exports = router;