const db = require('../db');

async function adaKolom(tabel, kolom) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tabel, kolom]
  );
  return rows[0].n > 0;
}

async function jalankanMigrasiDasar() {
  // Notifikasi untuk mahasiswa dan koordinator
  await db.query(`
    CREATE TABLE IF NOT EXISTS notifikasi (
      id INT AUTO_INCREMENT PRIMARY KEY,
      pengguna_id INT NOT NULL,
      pengajuan_id INT NULL,
      tipe VARCHAR(30) NOT NULL,
      judul VARCHAR(150) NOT NULL,
      pesan VARCHAR(500) NOT NULL,
      dibaca TINYINT(1) NOT NULL DEFAULT 0,
      dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_notifikasi_pengguna (pengguna_id, dibaca)
    )
  `);

  // Tanggal verifikasi = tanggal borang terbit = awal masa tunggu 10 hari kerja
  if (!(await adaKolom('pengajuan', 'tanggal_verifikasi'))) {
    await db.query('ALTER TABLE pengajuan ADD COLUMN tanggal_verifikasi DATETIME NULL');
    // Data lama yang sudah terverifikasi diberi tanggal perkiraan
    await db.query(
      `UPDATE pengajuan
       SET tanggal_verifikasi = COALESCE(tanggal_revisi, tanggal_pengajuan)
       WHERE status = 'Terverifikasi' AND tanggal_verifikasi IS NULL`
    );
    console.log('Migrasi: kolom pengajuan.tanggal_verifikasi ditambahkan');
  }
}

// (di bawah) kolom bukti penerimaan magang
async function migrasiBukti() {
  if (!(await adaKolom('pengajuan', 'bukti_nama'))) {
    await db.query('ALTER TABLE pengajuan ADD COLUMN bukti_nama VARCHAR(255) NULL');
    await db.query('ALTER TABLE pengajuan ADD COLUMN bukti_path VARCHAR(255) NULL');
    console.log('Migrasi: kolom bukti penerimaan ditambahkan');
  }
}

// Gambar QR TTE milik koordinator (dibuat di tte.polibatam.ac.id)
async function migrasiTte() {
  if (!(await adaKolom('pengguna', 'tte_qr_path'))) {
    await db.query('ALTER TABLE pengguna ADD COLUMN tte_qr_path VARCHAR(255) NULL');
    console.log('Migrasi: kolom pengguna.tte_qr_path ditambahkan');
  }
}

// Nomor telepon perusahaan (dicetak di borang)
async function migrasiTelepon() {
  if (!(await adaKolom('pengajuan', 'telepon_perusahaan'))) {
    await db.query('ALTER TABLE pengajuan ADD COLUMN telepon_perusahaan VARCHAR(30) NULL');
    console.log('Migrasi: kolom pengajuan.telepon_perusahaan ditambahkan');
  }
}

module.exports = { jalankanMigrasi: async () => {
  await jalankanMigrasiDasar();
  await migrasiBukti();
  await migrasiTte();
  await migrasiTelepon();
} };