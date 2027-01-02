import { useState, useEffect, useCallback } from "react";
import { Experience } from "@/src/types";
import { experienceApi } from "@/src/lib/api/experience";

export function useExperience(type: Experience["type"]) {
  const [items, setItems] = useState<Experience[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [loadFailed, setLoadFailed] = useState(false);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await experienceApi.getAll(type);
      setLoadFailed(false);
      setItems(data);
    } catch {
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return { items, isLoading, loadFailed, fetchItems };
}
