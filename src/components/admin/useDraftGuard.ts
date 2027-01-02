import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";

type DraftRegistry = Map<symbol, "local" | "retained">;
export const DraftGuard = createContext<DraftRegistry | null>(null);

export function confirmDiscard(dirty: boolean) {
  return !dirty || window.confirm("Buang perubahan yang belum disimpan? Pilih Batal untuk tetap mengedit.");
}

export function useDraftRegistry(userId?: string) {
  const registry = useMemo<DraftRegistry>(() => new Map(), [userId]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!registry.size) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [registry]);

  // Retained forms survive CMS menu changes but not logout.
  return {
    registry,
    canLeave: (logout = false, pending = false) => confirmDiscard(logout ? pending || registry.size > 0 : [...registry.values()].includes("local")),
  };
}

export function useDraftWarning(dirty: boolean, retained = false) {
  const registry = useContext(DraftGuard);
  useLayoutEffect(() => {
    if (!dirty || !registry) return;
    const key = Symbol();
    registry.set(key, retained ? "retained" : "local");
    return () => { registry.delete(key); };
  }, [dirty, registry, retained]);
}

// Replace the baseline only on save, confirmed discard, or opening an entry.
export function useDraftForm<T>(initial: T) {
  const [baseline, setBaseline] = useState(initial);
  const [form, setForm] = useState(initial);
  const dirty = form !== baseline && JSON.stringify(form) !== JSON.stringify(baseline);
  useDraftWarning(dirty);
  const replace = (value: T) => {
    setBaseline(value);
    setForm(value);
  };
  return [form, setForm, replace, dirty] as const;
}
