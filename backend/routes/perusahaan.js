const express = require('express');
const db = require('../db');
const { wajibLogin, wajibRole } = require('../middleware/auth');
const router = express.Router();

// Semua route perusahaan hanya untuk koordinator yang sudah login
router.use(wajibLogin, wajibRole('koordinator'));

// READ: ambil semua perusahaan
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM perusahaan ORDER BY id');
    res.json({ success: true, message: 'Data perusahaan ditemukan', data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data' });
  }
});

// CREATE: tambah perusahaan
router.post('/', async (req, res) => {
  const { nama, bidang, alamat, telepon = null, email = null, status = 'Aktif' } = req.body;

  if (!nama || !bidang || !alamat) {
    return res.status(400).json({ success: false, message: 'Nama, bidang, dan alamat wajib diisi' });
  }

  try {
    const [result] = await db.execute(
      'INSERT INTO perusahaan (nama, bidang, alamat, telepon, email, status) VALUES (?, ?, ?, ?, ?, ?)',
      [nama, bidang, alamat, telepon, email, status]
    );
    res.status(201).json({
      success: true,
      message: 'Perusahaan berhasil ditambahkan',
      data: { id: result.insertId },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Nama perusahaan sudah ada' });
    }
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal menyimpan data' });
  }
});

// UPDATE: ubah perusahaan berdasarkan id
router.put('/:id', async (req, res) => {
  const { nama, bidang, alamat, telepon = null, email = null, status = 'Aktif' } = req.body;

  if (!nama || !bidang || !alamat) {
    return res.status(400).json({ success: false, message: 'Nama, bidang, dan alamat wajib diisi' });
  }

  try {
    const [result] = await db.execute(
      'UPDATE perusahaan SET nama=?, bidang=?, alamat=?, telepon=?, email=?, status=? WHERE id=?',
      [nama, bidang, alamat, telepon, email, status, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Perusahaan tidak ditemukan' });
    }

    res.json({ success: true, message: 'Perusahaan diperbarui' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Nama perusahaan sudah ada' });
    }
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui data' });
  }
});

// DELETE: hapus perusahaan berdasarkan id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.execute('DELETE FROM perusahaan WHERE id = ?', [req.params.id]);

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Perusahaan tidak ditemukan' });
    }

    res.json({ success: true, message: 'Perusahaan dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal menghapus data' });
  }
});
module.exports = router;