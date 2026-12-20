import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Clock3,
  CheckCircle2,
  Building2,
  ArrowRight,
  ClipboardList,
  GraduationCap,
  BriefcaseBusiness,
} from "lucide-react";
import { panggilApi, ambilSession } from "../../services/api";
import "../../styles/DashboardMahasiswa.css";

export default function DashboardMahasiswa() {
  const navigate = useNavigate();

  const session = ambilSession();
  const [daftar, setDaftar] = useState([]);
  const [aturan, setAturan] = useState(null);

  // Ambil pengajuan milik mahasiswa yang login dari API
  useEffect(() => {
    panggilApi("/pengajuan/saya")
      .then((hasil) => setDaftar(hasil.data))
      .catch(() => setDaftar([]));
  }, []);

  useEffect(() => {
    panggilApi("/pengajuan/masa-tunggu")
      .then((hasil) => setAturan(hasil.data))
      .catch(() => setAturan(null));
  }, []);

  const terbaru = daftar[0] || null;

  const pengajuan = {
    nama: session?.nama || "-",
    nim: session?.identitas || "-",
    jalur: terbaru?.jalur || "-",
    perusahaan: terbaru?.perusahaan || "-",
    status: terbaru?.status || "Belum ada pengajuan",
    penerimaan: terbaru?.statusPenerimaan || "-",
  };

  const jumlahStatus = (status) =>
    daftar.filter((item) => item.status === status).length;

  const statistik = [
    {
      judul: "Total Pengajuan",
      nilai: String(daftar.length),
      keterangan: "Pengajuan magang",
      icon: FileText,
    },
    {
      judul: "Menunggu Verifikasi",
      nilai: String(jumlahStatus("Menunggu Verifikasi")),
      keterangan: "Sedang diperiksa",
      icon: Clock3,
    },
    {
      judul: "Terverifikasi",
      nilai: String(jumlahStatus("Terverifikasi")),
      keterangan: "Pengajuan disahkan",
      icon: CheckCircle2,
    },
    {
      judul: "Status Penerimaan",
      nilai: String(
        daftar.filter((item) => item.statusPenerimaan === "Diterima").length
      ),
      keterangan: "Diterima magang",
      icon: Building2,
    },
  ];

  return (
    <div className="dm-page">
      <section className="dm-welcome">
        <div>
          <span className="dm-eyebrow">DASHBOARD MAHASISWA</span>
          <h1>Selamat Datang, {session?.nama || "Mahasiswa"}!</h1>
          <p>
            Pantau pengajuan magang, periksa status verifikasi,
            dan kelola informasi magang melalui InternaSys.
          </p>
        </div>
        <GraduationCap size={85} className="dm-welcome-icon" />
      </section>

      <section className="dm-stats">
        {statistik.map((item) => {
          const Icon = item.icon;
          return (
            <div className="dm-stat-card" key={item.judul}>
              <div className="dm-stat-icon">
                <Icon size={23} />
              </div>
              <h3>{item.judul}</h3>
              <strong>{item.nilai}</strong>
              <p>{item.keterangan}</p>
            </div>
          );
        })}
      </section>

      {aturan?.kode === "masa_tunggu" && (
        <section
          className="dm-panel"
          style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}
        >
          <div className="dm-panel-heading">
            <div>
              <h2>Masa Tunggu Pengajuan Baru</h2>
              <p>
                Borang Anda sudah terbit. Pengajuan baru dapat dibuat setelah
                {" "}{aturan.totalHariKerja} hari kerja.
              </p>
            </div>
            <strong style={{ fontSize: 28, color: "#1d4ed8" }}>
              {aturan.sisaHariKerja} hari kerja lagi
            </strong>
          </div>
          <div
            style={{
              height: 8,
              borderRadius: 8,
              background: "#dbeafe",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${
                  ((aturan.totalHariKerja - aturan.sisaHariKerja + 1) /
                    aturan.totalHariKerja) *
                  100
                }%`,
                background: "#2563eb",
              }}
            />
          </div>
        </section>
      )}

      <section className="dm-panel">
        <div className="dm-panel-heading">
          <div>
            <h2>Informasi Pengajuan Magang</h2>
            <p>Ringkasan pengajuan magang terbaru Anda.</p>
          </div>
          <button onClick={() => navigate("/mahasiswa/status")}>
            Lihat Detail <ArrowRight size={17} />
          </button>
        </div>

        <div className="dm-info-grid">
          <div>
            <span>Nama Mahasiswa</span>
            <strong>{pengajuan.nama}</strong>
          </div>
          <div>
            <span>NIM</span>
            <strong>{pengajuan.nim}</strong>
          </div>
          <div>
            <span>Jalur Magang</span>
            <strong>{pengajuan.jalur}</strong>
          </div>
          <div>
            <span>Perusahaan Tujuan</span>
            <strong>{pengajuan.perusahaan}</strong>
          </div>
          <div>
            <span>Status Pengajuan</span>
            <strong className="dm-status">
              {pengajuan.status}
            </strong>
          </div>
          <div>
            <span>Status Penerimaan</span>
            <strong>{pengajuan.penerimaan}</strong>
          </div>
        </div>
      </section>

      <section className="dm-panel">
        <div className="dm-panel-heading">
          <div>
            <h2>Akses Cepat</h2>
            <p>Pilih layanan magang yang ingin digunakan.</p>
          </div>
        </div>

        <div className="dm-actions">
          <button onClick={() => navigate("/mahasiswa/pengajuan")}>
            <FileText size={22} />
            <span>Pengajuan Magang</span>
            <ArrowRight size={17} />
          </button>

          <button onClick={() => navigate("/mahasiswa/borang")}>
            <ClipboardList size={22} />
            <span>Borang Magang</span>
            <ArrowRight size={17} />
          </button>

          <button onClick={() => navigate("/mahasiswa/konfirmasi")}>
            <BriefcaseBusiness size={22} />
            <span>Konfirmasi Penerimaan</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </section>
    </div>
  );
}