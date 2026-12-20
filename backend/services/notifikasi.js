const db = require('../db');

// Gagal membuat notifikasi tidak boleh menggagalkan proses utama
async function buatNotifikasi(penggunaId, { tipe, judul, pesan, pengajuanId = null }) {
  try {
    await db.execute(
      `INSERT INTO notifikasi (pengguna_id, pengajuan_id, tipe, judul, pesan)
       VALUES (?, ?, ?, ?, ?)`,
      [penggunaId, pengajuanId, tipe, judul, String(pesan).slice(0, 500)]
    );
  } catch (err) {
    console.error('Gagal membuat notifikasi:', err.message);
  }
}

// Contoh hasil: "Ayu Lestari (3312511001)"
async function labelMahasiswa(id) {
  const [rows] = await db.execute('SELECT nama, identitas FROM pengguna WHERE id = ?', [id]);
  return rows[0] ? `${rows[0].nama} (${rows[0].identitas})` : 'Mahasiswa';
}

const kodePengajuan = (id) => `PGJ-${String(id).padStart(4, '0')}`;

module.exports = { buatNotifikasi, labelMahasiswa, kodePengajuan };
