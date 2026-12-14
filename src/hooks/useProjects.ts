import { useState, useEffect } from "react";
import { Project } from "@/src/types/project";
import { projectsApi } from "@/src/lib/api/projects";
import { toast } from "sonner";

export function useProjects() {
  const [items, setItems] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [hasError, setHasError] = useState(false);

  const fetchItems = async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const data = await projectsApi.getAll();
      setItems(data || []);
    } catch (err) {
      setHasError(true);
      toast.error("Gagal memuat daftar proyek");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  return { items, setItems, isLoading, hasError, fetchItems };
}
