import { useState, useEffect, useCallback } from "react";
import { AboutPhoto } from "@/src/types";
import { aboutPhotosApi } from "@/src/lib/api/aboutPhotos";
import { toast } from "sonner";

export function useAboutPhotos(forEditing = false) {
  const [items, setItems] = useState<AboutPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);
  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await (forEditing ? aboutPhotosApi.getForEditing() : aboutPhotosApi.getAll());
      setLoadFailed(false);
      setItems(data || []);
    } catch (err) {
      setLoadFailed(true);
      if (!forEditing) toast.error("Gagal memuat foto About");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [forEditing]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return { items, setItems, isLoading, loadFailed, fetchItems };
}
