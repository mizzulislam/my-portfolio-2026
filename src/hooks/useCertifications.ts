import { useState, useEffect, useRef } from "react";
import { certificationsApi } from "@/src/lib/api/certifications";
import type { CertificateRow, CertificateCategoryRow } from "@/src/types";
import { toast } from "sonner";

export function useCertifications() {
  const [items, setItems] = useState<CertificateRow[]>([]);
  const [categories, setCategories] = useState<CertificateCategoryRow[]>([]);
  const [supportsExpiry, setSupportsExpiry] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const previous = useRef<AbortController | null>(null);
  const fetchAllData = async () => {
    previous.current?.abort();
    const request = new AbortController();
    previous.current = request;
    setIsLoading(true);
    try {
      const data = await certificationsApi.readCollection(request.signal);
      if (request.signal.aborted) return;
      setLoadError(false);
      setSupportsExpiry(data.supportsExpiry);
      setItems(data.certificates);
      setCategories(data.categories);
    } catch {
      if (request.signal.aborted) return;
      setLoadError(true);
      toast.error("Gagal memuat data sertifikasi");
    } finally {
      if (!request.signal.aborted) setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchAllData();
    return () => previous.current?.abort();
  }, []);

  return {
    items,
    categories,
    supportsExpiry,
    loadError,
    isLoading,
    fetchAllData,
  };
}
