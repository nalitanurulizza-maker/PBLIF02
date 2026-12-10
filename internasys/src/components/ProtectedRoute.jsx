import { Navigate, Outlet } from "react-router-dom";


export default function ProtectedRoute({ allowedRole }) {
  const session = JSON.parse(
    localStorage.getItem("internasys_session") || "null"
  );

  // Jika belum login, arahkan ke Login
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  // Jika peran tidak sesuai, arahkan ke dashboard sendiri
  if (session.role !== allowedRole) {
    const tujuan =
      session.role === "koordinator"
        ? "/koordinator/dashboard"
        : "/mahasiswa/dashboard";

    return <Navigate to={tujuan} replace />;
  }

  return <Outlet />;
}