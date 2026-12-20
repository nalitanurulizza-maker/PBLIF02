import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  FilePenLine,
  FileCheck2,
  BriefcaseBusiness,
  Menu,
  LogOut,
  GraduationCap,
  X,
} from "lucide-react";

import Footer from "../components/Footer";
import NotifikasiBell from "../components/NotifikasiBell";
import "../styles/MahasiswaLayout.css";

const menus = [
  { label: "Dashboard", path: "/mahasiswa/dashboard", icon: LayoutDashboard },
  { label: "Pengajuan Magang", path: "/mahasiswa/pengajuan", icon: FilePlus2 },
  { label: "Status Pengajuan", path: "/mahasiswa/status", icon: ClipboardList },
  { label: "Revisi Pengajuan", path: "/mahasiswa/revisi", icon: FilePenLine },
  { label: "Borang Magang", path: "/mahasiswa/borang", icon: FileCheck2 },
  { label: "Konfirmasi Penerimaan", path: "/mahasiswa/konfirmasi", icon: BriefcaseBusiness },
];

export default function MahasiswaLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

    const logout = () => {
    localStorage.removeItem("internasys_session");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  return (
    <div className="mhs-layout">
      {sidebarOpen && (
        <div
          className="mhs-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`mhs-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="mhs-brand">
          <GraduationCap size={32} />
          <div>
            <h2>InternaSys</h2>
            <span>Internship Management</span>
          </div>
          <button
            className="mhs-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="mhs-menu-label">MENU MAHASISWA</p>

        <nav className="mhs-nav">
          {menus.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `mhs-nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mhs-sidebar-footer">
          <div className="mhs-user">
            <div className="mhs-avatar">MH</div>
            <div>
              <strong>Mahasiswa</strong>
              <small>InternaSys</small>
            </div>
          </div>

          <button className="mhs-logout" onClick={logout}>
            <LogOut size={19} />
            Keluar
          </button>
        </div>
      </aside>

      <div className="mhs-main">
        <header className="mhs-header">
          <div className="mhs-header-left">
            <button
              className="mhs-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu"
            >
              <Menu size={23} />
            </button>
            <div>
              <small>InternaSys / Mahasiswa</small>
              <h3>Portal Mahasiswa</h3>
            </div>
          </div>

          <div className="mhs-header-right">
            <NotifikasiBell ukuran={21} />
            <div className="mhs-avatar">MH</div>
          </div>
        </header>

                <main className="mhs-content">
          <Outlet />
        </main>

        <Footer variant="app" />
      </div>
    </div>
  );
}