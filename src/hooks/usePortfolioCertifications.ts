import { subscribeToChanges } from "../lib/api/contentEvents";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { CertificateRows, Translation } from "../types";
import { localizeCollection } from "../features/certifications/collection";

// Owned by the common public route. Section 8 and the archive share one request.
export function usePortfolioCertifications(t: Translation, lang: "id" | "en") {
  const [rows, setRows] = useState<CertificateRows | null>();
  const [requested, request] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const start = useCallback(() => request(true), []);
  const retry = useCallback(() => setRefresh(n => n + 1), []);

  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    setPending(true);
    import("../lib/api/certifications").then(({ certificationsApi }) => {
      controller.signal.throwIfAborted();
      return certificationsApi.readCollection(controller.signal);
    }).then(data => {
      if (controller.signal.aborted) return;
      setRows(data);
      setFailed(false);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setRows(previous => previous ?? null);
      setFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setPending(false);
    });
    return () => controller.abort();
  }, [requested, refresh]);

  useEffect(() => {
    if (!requested) return;
    const unsubscribe = subscribeToChanges("certifications", retry);
    const onFocus = () => { if (!pending) retry(); };
    window.addEventListener("focus", onFocus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
  }, [requested, pending, retry]);

  const collection = useMemo<ReturnType<typeof localizeCollection>>(() => rows === undefined ? { items: [], categories: [] }
    : localizeCollection(rows, t.certsCategories, lang), [rows, t, lang]);
  return { ...collection, loading: rows === undefined, fallback: rows === null, failed, pending, retry, start };
}

export type PortfolioCertificates = ReturnType<typeof usePortfolioCertifications>;

export function useCertificateCollection(near = true) {
  const data = useOutletContext<PortfolioCertificates>();
  useEffect(() => { if (near) data.start(); }, [near, data.start]);
  return data;
}
