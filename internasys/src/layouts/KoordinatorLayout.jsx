
import { useState } from "react";
import {
  Outlet,
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Building2,
  FileBarChart,
  Bell,
  ChevronDown,
  Menu,
  X,
  LogOut,
  GraduationCap,
  CalendarDays,
} from "lucide-react";

import Footer from "../components/Footer";
import "../styles/DashboardAdmin.css";

export default function KoordinatorLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const menuItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/koordinator/dashboard",
    },
    {
      name: "Pengajuan Magang",
      icon: ClipboardList,
      path: "/koordinator/pengajuan",
    },
    {
      name: "Data Mahasiswa",
      icon: Users,
      path: "/koordinator/mahasiswa",
    },
    {
      name: "Data Perusahaan",
      icon: Building2,
      path: "/koordinator/perusahaan",
    },
    {
      name: "Rekap Magang",
      icon: FileBarChart,
      path: "/koordinator/rekap",
    },
  ];

  const activeMenu =
    menuItems.find(
      (item) => item.path === location.pathname
    )?.name || "Koordinator Magang";

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}
      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "show" : ""
        }`}
      >
        <div className="admin-sidebar-brand">
          <div className="admin-brand-icon">
            <GraduationCap size={25} />
          </div>

          <div>
            <h2>InternaSys</h2>
            <span>Internship Management</span>
          </div>

          <button
            className="admin-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-sidebar-label">
          MENU UTAMA
        </div>

        <nav className="admin-sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end
                className={({ isActive }) =>
                  `admin-menu-item ${
                    isActive ? "active" : ""
                  }`
                }
                onClick={() =>
                  setSidebarOpen(false)
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-profile">
            <div className="admin-profile-avatar">
              KM
            </div>

            <div>
              <strong>Koordinator Magang</strong>
              <span>Koordinator</span>
            </div>
          </div>

          <Link
            to="/login"
            className="admin-logout"
            onClick={() => {
              localStorage.removeItem(
                "internasys_session"
              );
            }}
          >
            <LogOut size={18} />
            <span>Keluar</span>
          </Link>
        </div>
      </aside>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() =>
            setSidebarOpen(false)
          }
        />
      )}

      {/* MAIN CONTENT */}
      <div className="admin-main">

        {/* HEADER */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-toggle"
              onClick={() =>
                setSidebarOpen(true)
              }
              aria-label="Buka menu"
            >
              <Menu size={23} />
            </button>

            <div>
              <span className="admin-breadcrumb">
                InternaSys / Koordinator
              </span>

              <h2>{activeMenu}</h2>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-date">
              <CalendarDays size={17} />
              <span>10 Oktober 2026</span>
            </div>

            <button
              className="admin-notification"
              aria-label="Notifikasi"
              onClick={() =>
                alert(
                  "Halaman notifikasi belum diimplementasikan."
                )
              }
            >
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>

            <div className="admin-topbar-profile">
              <div className="admin-profile-avatar">
                KM
              </div>

              <div>
                <strong>Koordinator Magang</strong>
                <span>Koordinator</span>
              </div>

              <ChevronDown size={16} />
            </div>
          </div>
        </header>

              {/* HALAMAN SESUAI ROUTE */}
        <Outlet />

        {/* FOOTER */}
        <Footer variant="app" />

      </div>
    </div>
  );
}