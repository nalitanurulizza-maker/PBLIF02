const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const perusahaanRoutes = require('./routes/perusahaan');

const authRoutes = require('./routes/auth');
const pengajuanRoutes = require('./routes/pengajuan');
const koordinatorRoutes = require('./routes/koordinator');
const notifikasiRoutes = require('./routes/notifikasi');
const tteRoutes = require('./routes/tte');
const { jalankanMigrasi } = require('./services/migrasi');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API InternaSys aktif' });
});
app.use('/api/perusahaan', perusahaanRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/pengajuan', pengajuanRoutes);
app.use('/api/koordinator', koordinatorRoutes);
app.use('/api/notifikasi', notifikasiRoutes);
app.use('/api/tte', tteRoutes);

app.listen(PORT, async () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  try {
    await db.query('SELECT 1');
    console.log('Terhubung ke database MySQL');
  } catch (err) {
    console.error('Gagal terhubung ke database:', err.message);
  }

  // Migrasi dipisah supaya kalau gagal, pesannya jelas dan terlihat di terminal
  try {
    await jalankanMigrasi();
  } catch (err) {
    console.error('MIGRASI GAGAL, jalankan SQL manual (lihat migrasi.sql):', err.message);
  }
});