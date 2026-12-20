import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// HALAMAN UMUM
import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import VerifikasiBorang from "./pages/VerifikasiBorang";

// PROTECTED ROUTE
import ProtectedRoute from "./components/ProtectedRoute";

// LAYOUT
import KoordinatorLayout from "./layouts/KoordinatorLayout";
import MahasiswaLayout from "./layouts/MahasiswaLayout";

// HALAMAN KOORDINATOR
import DashboardAdmin from "./pages/admin/DashboardAdmin";
import PengajuanMagang from "./pages/admin/PengajuanMagang";
import DataMahasiswa from "./pages/admin/DataMahasiswa";
import DataPerusahaan from "./pages/admin/DataPerusahaan";
import RekapMagang from "./pages/admin/RekapMagang";
import PengaturanTTE from "./pages/admin/PengaturanTTE";

// HALAMAN MAHASISWA
import DashboardMahasiswa from "./pages/mahasiswa/DashboardMahasiswa";
import PilihJalur from "./pages/mahasiswa/PilihJalur";
import PengajuanMahasiswa from "./pages/mahasiswa/PengajuanMahasiswa";
import StatusPengajuan from "./pages/mahasiswa/StatusPengajuan";
import RevisiPengajuan from "./pages/mahasiswa/RevisiPengajuan";
import BorangMagang from "./pages/mahasiswa/BorangMagang";
import KonfirmasiPenerimaan from "./pages/mahasiswa/KonfirmasiPenerimaan";

// CSS
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* HALAMAN UMUM */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verifikasi" element={<VerifikasiBorang />} />
        
        {/* HALAMAN KOORDINATOR MAGANG */}
        <Route
          element={
            <ProtectedRoute allowedRole="koordinator" />
          }
        >
          <Route
            path="/koordinator"
            element={<KoordinatorLayout />}
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />
            <Route
              path="dashboard"
              element={<DashboardAdmin />}
            />
            <Route
              path="tte"
              element={<PengaturanTTE />}
            />
            <Route
              path="pengajuan"
              element={<PengajuanMagang />}
            />
            <Route
              path="mahasiswa"
              element={<DataMahasiswa />}
            />
            <Route
              path="perusahaan"
              element={<DataPerusahaan />}
            />
            <Route
              path="rekap"
              element={<RekapMagang />}
            />
          </Route>
        </Route>

        {/* HALAMAN MAHASISWA */}
        <Route
          element={
            <ProtectedRoute allowedRole="mahasiswa" />
          }
        >
          <Route
            path="/mahasiswa"
            element={<MahasiswaLayout />}
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />
            <Route
              path="dashboard"
              element={<DashboardMahasiswa />}
            />
            <Route
              path="pilih-jalur"
              element={<PilihJalur />}
            />
            <Route
              path="pengajuan"
              element={<PengajuanMahasiswa />}
            />
            <Route
              path="status"
              element={<StatusPengajuan />}
            />
            <Route
              path="revisi"
              element={<RevisiPengajuan />}
            />
            <Route
              path="borang"
              element={<BorangMagang />}
            />
            <Route
              path="konfirmasi"
              element={<KonfirmasiPenerimaan />}
            />
          </Route>
        </Route>

        {/* HALAMAN TIDAK DITEMUKAN */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;