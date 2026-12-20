import { useEffect, useState } from "react";
import { QrCode, UploadCloud, ExternalLink } from "lucide-react";

import { panggilApi, ambilQrTteSaya } from "../../services/api";
import "../../styles/DataMahasiswa.css";

export default function PengaturanTTE() {
  const [gambar, setGambar] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");

  const muat = async () => {
    try {
      setGambar(await ambilQrTteSaya());
    } catch (err) {
      setPesan(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muat();
  }, []);

  const simpan = async (e) => {
    e.preventDefault();
    setPesan("");
    setSukses("");

    if (!file) {
      setPesan("Pilih gambar QR TTE terlebih dahulu.");
      return;
    }

    const data = new FormData();
    data.append("qr", file);

    setMenyimpan(true);
    try {
      await panggilApi("/tte/saya", { method: "PUT", form: data });
      setFile(null);
      await muat();
      setSukses("QR TTE berhasil disimpan. QR ini akan tampil di borang mahasiswa bimbingan Anda.");
    } catch (err) {
      setPesan(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <main className="admin-content mahasiswa-page">
      <div className="mahasiswa-page-heading">
        <div>
          <h1>QR TTE Koordinator</h1>
          <p>QR tanda tangan elektronik yang dicetak pada borang pendaftaran magang.</p>
        </div>

        <span className="mahasiswa-heading-label">
          <QrCode size={18} />
          Tanda Tangan Elektronik
        </span>
      </div>

      <section className="mahasiswa-table-card" style={{ padding: 28 }}>
        <p style={{ color: "#475569", lineHeight: 1.7, marginTop: 0 }}>
          Buat QR TTE di{" "}
          <a
            href="https://tte.polibatam.ac.id"
            target="_blank"
            rel="noreferrer"
            style={{ color: "#2563eb", fontWeight: 600 }}
          >
            tte.polibatam.ac.id <ExternalLink size={13} />
          </a>
          , simpan gambarnya, lalu unggah di sini (PNG atau JPG, maksimal 2 MB).
          Saat mahasiswa mencetak borang, QR ini muncul di bagian Koordinator
          Magang dan mengarah ke halaman verifikasi TTE Polibatam.
        </p>

        <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-start" }}>
          <div
            style={{
              width: 190,
              height: 190,
              border: "1px dashed #cbd5e1",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#f8fafc",
              color: "#94a3b8",
              fontSize: 13,
              textAlign: "center",
              padding: 8,
              boxSizing: "border-box",
            }}
          >
            {loading ? (
              "Memuat..."
            ) : gambar ? (
              <img
                src={gambar}
                alt="QR TTE Anda"
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              "Belum ada QR TTE"
            )}
          </div>

          <form onSubmit={simpan} style={{ flex: 1, minWidth: 260 }}>
            <label style={{ display: "block", marginBottom: 14 }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 8 }}>
                Gambar QR TTE
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setPesan("");
                  setSukses("");
                }}
              />
            </label>

            {pesan && <p style={{ color: "#dc2626", fontSize: 13 }}>{pesan}</p>}
            {sukses && <p style={{ color: "#15803d", fontSize: 13 }}>{sukses}</p>}

            <button
              type="submit"
              disabled={menyimpan}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 18px",
                border: "none",
                borderRadius: 9,
                background: "#2563eb",
                color: "#fff",
                fontWeight: 600,
                cursor: menyimpan ? "not-allowed" : "pointer",
                opacity: menyimpan ? 0.7 : 1,
              }}
            >
              <UploadCloud size={17} />
              {menyimpan ? "Menyimpan..." : gambar ? "Ganti QR TTE" : "Simpan QR TTE"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}