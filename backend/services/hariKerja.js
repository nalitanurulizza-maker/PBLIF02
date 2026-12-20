const LIBUR_TETAP = [
  '01-01', // Tahun Baru Masehi
  '05-01', // Hari Buruh
  '06-01', // Hari Lahir Pancasila
  '08-17', // Kemerdekaan RI
  '12-25', // Natal
];


const LIBUR_LAIN = [
  '2027-01-05', // Isra Mikraj
  '2027-03-08', // Nyepi
  '2027-03-10', // Idulfitri
  '2027-03-11', // Idulfitri
  '2027-03-26', // Jumat Agung
];

function kunci(d) {
  const bulan = String(d.getMonth() + 1).padStart(2, '0');
  const hari = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${bulan}-${hari}`;
}

// 'YYYY-MM-DD' atau 'YYYY-MM-DD HH:MM:SS' -> Date jam 00:00 waktu lokal
function awalHari(teks) {
  const [tahun, bulan, hari] = String(teks).slice(0, 10).split('-').map(Number);
  return new Date(tahun, bulan - 1, hari);
}

function hariKerja(d) {
  const hariKe = d.getDay();
  if (hariKe === 0 || hariKe === 6) return false;
  const k = kunci(d);
  return !(LIBUR_TETAP.includes(k.slice(5)) || LIBUR_LAIN.includes(k));
}

// Tanggal hari kerja ke-N, dihitung mulai dari tanggal awal (tanggal awal dihitung bila hari kerja)
function hariKerjaKe(tanggalAwal, jumlah) {
  const d = awalHari(tanggalAwal);
  let hitung = 0;
  while (true) {
    if (hariKerja(d)) {
      hitung += 1;
      if (hitung === jumlah) return d;
    }
    d.setDate(d.getDate() + 1);
  }
}

// Jumlah hari kerja dari hari ini sampai tanggal batas (keduanya dihitung)
function sisaHariKerja(hariIni, batas) {
  const d = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate());
  let sisa = 0;
  while (d <= batas) {
    if (hariKerja(d)) sisa += 1;
    d.setDate(d.getDate() + 1);
  }
  return sisa;
}

module.exports = { hariKerjaKe, sisaHariKerja, kunci, awalHari };
