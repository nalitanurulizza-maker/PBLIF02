const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { wajibLogin, wajibRole } = require('../middleware/auth');
const router = express.Router();

const folderTte = path.join(__dirname, '..', 'uploads', 'tte');
fs.mkdirSync(folderTte, { recursive: true });

const FORMAT_BOLEH = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

const upload = multer({
  storage: multer.diskStorage({
    destination: folderTte,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `koordinator-${req.user.id}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const sah = FORMAT_BOLEH[ext] === file.mimetype;
    cb(sah ? null : new Error('Gambar QR harus berformat PNG atau JPG'), sah);
  },
});

function unggahQr(req, res, next) {
  upload.single('qr')(req, res, (err) => {
    if (!err) return next();
    const pesan = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran gambar maksimal 2 MB' : err.message;
    res.status(400).json({ success: false, message: pesan });
  });
}

const gagal = (res, kode, pesan) => res.status(kode).json({ success: false, message: pesan });

function lokasiFile(namaFile) {
  const lokasi = path.join(folderTte, path.basename(namaFile));
  return fs.existsSync(lokasi) ? lokasi : null;
}

// Cek apakah koordinator yang login sudah punya QR
router.get('/saya', wajibLogin, wajibRole('koordinator'), async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT tte_qr_path FROM pengguna WHERE id = ?', [req.user.id]);
    const ada = Boolean(rows[0]?.tte_qr_path && lokasiFile(rows[0].tte_qr_path));
    res.json({ success: true, data: { ada } });
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal memeriksa QR TTE');
  }
});

// Gambar QR milik koordinator yang login (untuk pratinjau)
router.get('/saya/gambar', wajibLogin, wajibRole('koordinator'), async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT tte_qr_path FROM pengguna WHERE id = ?', [req.user.id]);
    const lokasi = rows[0]?.tte_qr_path && lokasiFile(rows[0].tte_qr_path);
    if (!lokasi) return gagal(res, 404, 'QR TTE belum diunggah');
    res.sendFile(lokasi);
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil QR TTE');
  }
});

// Unggah / ganti QR TTE
router.put('/saya', wajibLogin, wajibRole('koordinator'), unggahQr, async (req, res) => {
  try {
    if (!req.file) return gagal(res, 400, 'Pilih gambar QR terlebih dahulu');

    const [rows] = await db.execute('SELECT tte_qr_path FROM pengguna WHERE id = ?', [req.user.id]);
    const lama = rows[0]?.tte_qr_path;

    await db.execute('UPDATE pengguna SET tte_qr_path = ? WHERE id = ?', [req.file.filename, req.user.id]);

    if (lama) {
      const lokasiLama = lokasiFile(lama);
      if (lokasiLama) fs.unlinkSync(lokasiLama);
    }

    res.json({ success: true, message: 'QR TTE berhasil disimpan' });
  } catch (err) {
    console.error(err);
    if (req.file) fs.unlink(req.file.path, () => {});
    gagal(res, 500, 'Gagal menyimpan QR TTE');
  }
});

// QR TTE koordinator dari sebuah pengajuan (dipakai untuk mencetak borang)
router.get('/pengajuan/:id', wajibLogin, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT pj.mahasiswa_id, pj.koordinator_id, k.tte_qr_path
       FROM pengajuan pj JOIN pengguna k ON k.id = pj.koordinator_id
       WHERE pj.id = ?`,
      [req.params.id]
    );
    const p = rows[0];

    const berhak =
      p &&
      ((req.user.role === 'mahasiswa' && p.mahasiswa_id === req.user.id) ||
        (req.user.role === 'koordinator' && p.koordinator_id === req.user.id));
    if (!berhak) return gagal(res, 404, 'Pengajuan tidak ditemukan');

    const lokasi = p.tte_qr_path && lokasiFile(p.tte_qr_path);
    if (!lokasi) return gagal(res, 404, 'Koordinator belum mengunggah QR TTE');

    res.sendFile(lokasi);
  } catch (err) {
    console.error(err);
    gagal(res, 500, 'Gagal mengambil QR TTE');
  }
});

module.exports = router;