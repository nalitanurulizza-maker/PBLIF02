const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { wajibLogin, wajibRole } = require('../middleware/auth');
const router = express.Router();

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

function hapusFile(namaFile) {
  if (!namaFile) return;
  fs.unlink(path.join(folderUpload, namaFile), () => {});
}

// ---------- Bantuan ----------
const JALUR_VALID = ['Kerja Sama', 'Mandiri'];

const SELECT_PENGAJUAN = `
  SELECT pj.id, pj.jalur, pj.perusahaan, pj.alamat_perusahaan,
         pj.tanggal_mulai, pj.tanggal_selesai, pj.dokumen_nama, pj.dokumen_path,
         pj.status, pj.catatan_revisi, pj.tanggal_pengajuan, pj.tanggal_revisi,
         pj.status_penerimaan, pj.tanggal_konfirmasi,
         pj.tanggal_mulai_aktual, pj.tanggal_selesai_aktual,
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
    tanggalMulaiAktual: r.tanggal_mulai_aktual,
    tanggalSelesaiAktual: r.tanggal_selesai_aktual,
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
  const { jalur, perusahaan, alamatPerusahaan, koordinatorId, tanggalMulai, tanggalSelesai } = req.body;

  try {
    if (
      !jalur || !perusahaan?.trim() || !alamatPerusahaan?.trim() ||
      !koordinatorId || !tanggalMulai || !tanggalSelesai || !req.file
    ) {
      hapusFile(req.file?.filename);
      return gagal(res, 400, 'Lengkapi seluruh data dan unggah dokumen persyaratan');
    }
    if (!JALUR_VALID.includes(jalur)) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Jalur magang tidak dikenali');
    }
    if (!(await koordinatorAda(koordinatorId))) {
      hapusFile(req.file.filename);
      return gagal(res, 400, 'Koordinator tidak ditemukan');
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
        (mahasiswa_id, koordinator_id, jalur, perusahaan, alamat_perusahaan,
         tanggal_mulai, tanggal_selesai, dokumen_nama, dokumen_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, koordinatorId, jalur, perusahaan.trim(), alamatPerusahaan.trim(),
        tanggalMulai, tanggalSelesai, req.file.originalname, req.file.filename,
      ]
    );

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
    res.json({ success: true, data: rows.map(bentuk) });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil data pengajuan');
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
       SET jalur = ?, perusahaan = ?, alamat_perusahaan = ?, koordinator_id = ?,
           tanggal_mulai = ?, tanggal_selesai = ?, dokumen_nama = ?, dokumen_path = ?,
           status = 'Menunggu Verifikasi', tanggal_revisi = NOW()
       WHERE id = ?`,
      [jalur, perusahaan, alamat, koordinatorId, tanggalMulai, tanggalSelesai,
       dokumenNama, dokumenPath, lama.id]
    );

    if (req.file) hapusFile(lama.dokumen_path); // buang dokumen lama

    res.json({ success: true, message: 'Revisi berhasil dikirim' });
  } catch (err) {
    hapusFile(req.file?.filename);
    console.error(err);
    gagal(res, 500, 'Gagal mengirim revisi');
  }
});

// Konfirmasi penerimaan magang
router.put('/:id/konfirmasi', wajibLogin, wajibRole('mahasiswa'), async (req, res) => {
  const { tanggalMulaiAktual, tanggalSelesaiAktual } = req.body;

  try {
    const p = await ambilPengajuan(req.params.id);

    if (!p || p.mahasiswa_id !== req.user.id) {
      return gagal(res, 404, 'Pengajuan tidak ditemukan');
    }
    if (p.status !== 'Terverifikasi') {
      return gagal(res, 400, 'Pengajuan belum diverifikasi Koordinator');
    }
    if (p.status_penerimaan === 'Diterima') {
      return gagal(res, 400, 'Penerimaan sudah dikonfirmasi');
    }
    if (!tanggalMulaiAktual || !tanggalSelesaiAktual) {
      return gagal(res, 400, 'Tanggal mulai dan selesai magang wajib diisi');
    }
    if (new Date(tanggalSelesaiAktual) <= new Date(tanggalMulaiAktual)) {
      return gagal(res, 400, 'Tanggal selesai harus setelah tanggal mulai magang');
    }

    await db.execute(
      `UPDATE pengajuan
       SET status_penerimaan = 'Diterima', tanggal_konfirmasi = NOW(),
           tanggal_mulai_aktual = ?, tanggal_selesai_aktual = ?
       WHERE id = ?`,
      [tanggalMulaiAktual, tanggalSelesaiAktual, p.id]
    );

    res.json({ success: true, message: 'Konfirmasi penerimaan tersimpan' });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal menyimpan konfirmasi');
  }
});

// ================= KOORDINATOR =================

// Semua pengajuan
router.get('/', wajibLogin, wajibRole('koordinator'), async (req, res) => {
  try {
    const [rows] = await db.query(`${SELECT_PENGAJUAN} ORDER BY pj.id DESC`);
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
    const [hasil] = await db.execute(
      'UPDATE pengajuan SET status = ?, catatan_revisi = ? WHERE id = ?',
      [status, status === 'Perlu Revisi' ? catatan.trim() : null, req.params.id]
    );
    if (!hasil.affectedRows) return gagal(res, 404, 'Pengajuan tidak ditemukan');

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

    if (!p || (req.user.role === 'mahasiswa' && p.mahasiswa_id !== req.user.id)) {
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

module.exports = router;