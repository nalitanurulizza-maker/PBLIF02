const bcrypt = require('bcryptjs');
const db = require('./db');

const PASSWORD_MAHASISWA = 'mahasiswa123';

const koordinator = [
  { nama: 'Ummul Fitri Afifah, S.Kom., M.MSI.', identitas: '198001012005011001', password: 'koordinator123' },
  { nama: 'Maria Evita Sari, S.Pd., M.Hum.', identitas: '198502022010012002', password: 'koordinator123' },
];

(async () => {
  try {
    // 1. Password simulasi untuk semua mahasiswa di data induk
    const hashMhs = await bcrypt.hash(PASSWORD_MAHASISWA, 10);
    await db.execute('UPDATE data_induk_mahasiswa SET password_hash = ?', [hashMhs]);
    console.log('Password simulasi mahasiswa siap');

    // 2. Akun koordinator
    for (const k of koordinator) {
      const hash = await bcrypt.hash(k.password, 10);
      await db.execute(
        `INSERT INTO pengguna (nama, identitas, password_hash, role)
         VALUES (?, ?, ?, 'koordinator')
         ON DUPLICATE KEY UPDATE nama = VALUES(nama), password_hash = VALUES(password_hash)`,
        [k.nama, k.identitas, hash]
      );
      console.log('Akun koordinator siap:', k.identitas);
    }
  } catch (err) {
    console.error('Seed gagal:', err.message);
  }
  process.exit(0);
})();