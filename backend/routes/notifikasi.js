// routes/notifikasi.js
const express = require('express');
const db = require('../db');
const { wajibLogin } = require('../middleware/auth');
const router = express.Router();

router.use(wajibLogin);

const keIso = (waktu) => (waktu ? String(waktu).replace(' ', 'T') : null);

// 20 notifikasi terbaru + jumlah yang belum dibaca
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, pengajuan_id, tipe, judul, pesan, dibaca, dibuat_pada
       FROM notifikasi WHERE pengguna_id = ? ORDER BY id DESC LIMIT 20`,
      [req.user.id]
    );
    const [hitung] = await db.execute(
      'SELECT COUNT(*) AS n FROM notifikasi WHERE pengguna_id = ? AND dibaca = 0',
      [req.user.id]
    );

    res.json({
      success: true,
      belumDibaca: hitung[0].n,
      data: rows.map((r) => ({
        id: r.id,
        pengajuanId: r.pengajuan_id,
        tipe: r.tipe,
        judul: r.judul,
        pesan: r.pesan,
        dibaca: Boolean(r.dibaca),
        waktu: keIso(r.dibuat_pada),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal mengambil notifikasi' });
  }
});

// Tandai semua sudah dibaca
router.put('/baca-semua', async (req, res) => {
  try {
    await db.execute('UPDATE notifikasi SET dibaca = 1 WHERE pengguna_id = ?', [req.user.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui notifikasi' });
  }
});

// Tandai satu notifikasi sudah dibaca (hanya milik sendiri)
router.put('/:id/baca', async (req, res) => {
  try {
    await db.execute('UPDATE notifikasi SET dibaca = 1 WHERE id = ? AND pengguna_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui notifikasi' });
  }
});

module.exports = router;
