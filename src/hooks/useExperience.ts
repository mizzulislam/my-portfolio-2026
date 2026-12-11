import { useState, useEffect, useCallback } from "react";
import { Experience } from "@/src/types";
import { experienceApi } from "@/src/lib/api/experience";
import { toast } from "sonner";

export function useExperience(type: Experience["type"]) {
  const [items, setItems] = useState<Experience[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await experienceApi.getAll(undefined, type);
      setItems(data);
    } catch (err) {
      toast.error("Gagal memuat data pengalaman");
    } finally {
      setIsLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return { items, isLoading, fetchItems };
}
