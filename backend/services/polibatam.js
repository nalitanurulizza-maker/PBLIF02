const bcrypt = require('bcryptjs');
const db = require('../db');

// SIMULASI API Polibatam.
// Kalau izin API asli sudah ada, cukup ganti ISI fungsi ini dengan fetch ke API Polibatam.
// Syarat: fungsi tetap mengembalikan { nim, nama, programStudi, kelas } saat login berhasil,
// atau null saat NIM/password salah.
async function loginPolibatam(nim, password) {
  const [rows] = await db.execute(
    'SELECT nim, nama, program_studi, kelas, password_hash FROM data_induk_mahasiswa WHERE nim = ?',
    [nim]
  );
  const mhs = rows[0];
  if (!mhs || !mhs.password_hash) return null;

  const cocok = await bcrypt.compare(password, mhs.password_hash);
  if (!cocok) return null;

  return {
    nim: mhs.nim,
    nama: mhs.nama,
    programStudi: mhs.program_studi,
    kelas: mhs.kelas,
  };
}

module.exports = { loginPolibatam };