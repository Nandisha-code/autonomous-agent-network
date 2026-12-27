import { useEffect, useState } from "react";
import api from "../lib/axios";

export function useApiData<T>(path: string | null, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!path) {
      setLoading(false);
      return () => {
        active = false;
      };
    }
    setLoading(true);
    setError(null);
    api
      .get(path)
      .then((response) => {
        if (active) setData(response.data.data as T);
      })
      .catch((requestError) => {
        if (active)
          setError(
            requestError.response?.data?.message ||
              `Request failed (${requestError.response?.status || "network error"})`,
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path]);
  return { data, loading, error };
}

export function useApiLoader<T>(loader: (() => Promise<T>) | null, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(Boolean(loader));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!loader) {
      setLoading(false);
      return () => {
        active = false;
      };
    }
    setLoading(true);
    loader()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((requestError) => {
        if (active)
          setError(
            requestError.response?.data?.message ||
              `Request failed (${requestError.response?.status || "network error"})`,
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loader]);
  return { data, loading, error };
}
