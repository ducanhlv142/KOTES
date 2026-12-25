import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { api, isOffline } from "./api";

/** Tải dữ liệu mỗi khi màn hình được mở lại. stale: đang xem bản lưu vì không tới được máy chủ. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await api<T>(path));
      setStale(isOffline());
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  return { data, error, stale, loading, reload: load };
}
