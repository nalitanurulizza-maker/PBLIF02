const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { loginPolibatam } = require('../services/polibatam');
const router = express.Router();

// Token berlaku 8 jam
function buatToken(id, role) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

// LOGIN (mahasiswa lewat simulasi API Polibatam, koordinator lewat akun InternaSys)
router.post('/login', async (req, res) => {
  const { identitas, password } = req.body;

  if (!identitas || !password) {
    return res.status(400).json({ success: false, message: 'NIM/NIP dan password wajib diisi' });
  }

  const id = identitas.trim();

  try {
    // 1. Coba sebagai mahasiswa (data dari API Polibatam / simulasinya)
    const mhs = await loginPolibatam(id, password);

    if (mhs) {
      // Simpan/perbarui akun lokal supaya tabel lain (misalnya pengajuan) bisa merujuk ke id pengguna
      await db.execute(
        `INSERT INTO pengguna (nama, identitas, role)
         VALUES (?, ?, 'mahasiswa')
         ON DUPLICATE KEY UPDATE nama = VALUES(nama)`,
        [mhs.nama, mhs.nim]
      );
      const [rows] = await db.execute('SELECT id FROM pengguna WHERE identitas = ?', [mhs.nim]);

      return res.json({
        success: true,
        message: 'Login berhasil',
        token: buatToken(rows[0].id, 'mahasiswa'),
        data: {
          id: rows[0].id,
          nama: mhs.nama,
          identitas: mhs.nim,
          role: 'mahasiswa',
          programStudi: mhs.programStudi,
          kelas: mhs.kelas,
        },
      });
    }

    // 2. Coba sebagai koordinator (akun lokal InternaSys)
    const [rows] = await db.execute(
      `SELECT id, nama, identitas, password_hash
       FROM pengguna
       WHERE identitas = ? AND role = 'koordinator'`,
      [id]
    );
    const k = rows[0];

    if (k && k.password_hash && (await bcrypt.compare(password, k.password_hash))) {
      return res.json({
        success: true,
        message: 'Login berhasil',
        token: buatToken(k.id, 'koordinator'),
        data: {
          id: k.id,
          nama: k.nama,
          identitas: k.identitas,
          role: 'koordinator',
          programStudi: null,
          kelas: null,
        },
      });
    }

    res.status(401).json({ success: false, message: 'NIM/NIP atau password tidak sesuai' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Gagal login' });
  }
});

module.exports = router;