import { Link } from "react-router-dom";
import { GraduationCap, MapPin, Globe, ExternalLink } from "lucide-react";
import "../styles/Footer.css";

const YEAR = new Date().getFullYear();

/**
 * Footer InternaSys.
 *
 * variant="app"  -> footer ringkas untuk semua halaman fitur
 *                   (dipasang di KoordinatorLayout & MahasiswaLayout).
 * variant="full" -> footer lengkap untuk halaman Home.
 */
export default function Footer({ variant = "app" }) {
  if (variant === "app") {
    return (
      <footer className="app-footer">
        <div className="app-footer-left">
          <span className="app-footer-brand">
            <GraduationCap size={16} />
            InternaSys
          </span>
          <span className="app-footer-sep" aria-hidden="true">•</span>
          <span>
            © {YEAR} Politeknik Negeri Batam. Hak cipta dilindungi.
          </span>
        </div>

        <div className="app-footer-right">
          <span>Sistem Informasi Magang Mahasiswa</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-wave" aria-hidden="true" />

      <div className="site-footer-content">
        <div className="site-footer-brand">
          <div className="site-footer-logo">
            <span className="site-footer-logo-icon">
              <GraduationCap size={22} />
            </span>
            <div>
              <strong>InternaSys</strong>
              <small>Internship Management System</small>
            </div>
          </div>

          <p>
            Sistem Informasi Pendaftaran dan Pendataan Magang
            Mahasiswa Berbasis Web untuk mahasiswa dan Koordinator
            Magang Politeknik Negeri Batam.
          </p>
        </div>

        <div className="site-footer-col">
          <h4>Navigasi</h4>
          <a href="#beranda">Beranda</a>
          <a href="#tentang">Tentang</a>
          <a href="#fitur">Fitur</a>
          <a href="#alur">Alur Penggunaan</a>
        </div>

        <div className="site-footer-col">
          <h4>Akun</h4>
          <Link to="/login">Masuk</Link>
          <Link to="/register">Daftar</Link>
        </div>

        <div className="site-footer-col site-footer-contact">
          <h4>Politeknik Negeri Batam</h4>
          <span>
            <MapPin size={15} />
            Jl. Ahmad Yani, Batam Centre, Kota Batam,
            Kepulauan Riau 29461
          </span>
        </div>
      </div>

      <div className="site-footer-bottom">
        <span>© {YEAR} InternaSys — Politeknik Negeri Batam. Hak cipta dilindungi.</span>
        <span>Sistem Informasi Magang Mahasiswa</span>
      </div>
    </footer>
  );
}