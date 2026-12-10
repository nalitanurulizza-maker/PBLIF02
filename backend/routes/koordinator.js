const express = require('express');
const db = require('../db');
const { wajibLogin } = require('../middleware/auth');
const router = express.Router();

// Daftar koordinator untuk pilihan di form pengajuan
router.get('/', wajibLogin, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, nama FROM pengguna WHERE role = 'koordinator' ORDER BY nama"
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data koordinator' });
  }
});

module.exports = router;