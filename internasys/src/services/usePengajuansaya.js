import { useCallback, useEffect, useState } from "react";
import { panggilApi } from "./api";

export function usePengajuanSaya() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const json = await panggilApi("/pengajuan/saya");
      setData(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  return { data, loading, error, muat };
}