import { subscribeToChanges } from "../lib/api/contentEvents";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useOutletContext } from "react-router-dom";
import type { CertificateRows, Translation } from "../types";
import { localizeCollection } from "../features/certifications/collection";

interface CertStoreSnapshot {
  rows: CertificateRows | null | undefined;
  requested: boolean;
  failed: boolean;
  pending: boolean;
}

export interface CertificationStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => CertStoreSnapshot;
  activate: () => void;
  start: () => void;
  retry: () => void;
  dispose: () => void;
}

export interface CertificationOutletContext {
  store: CertificationStore;
  t: Translation;
  lang: "id" | "en";
}

/**
 * Shared reactive certificate store kept outside React Router's root state so
 * loading and updates only re-render sections that subscribe to the data.
 */
export function createCertificationStore(): CertificationStore {
  let state: CertStoreSnapshot = {
    rows: undefined,
    requested: false,
    failed: false,
    pending: false,
  };
  let activeController: AbortController | null = null;
  let unsubscribeChanges: (() => void) | null = null;
  let focusHandler: (() => void) | null = null;
  let disposed = false;
  const listeners = new Set<() => void>();

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  const setState = (patch: Partial<CertStoreSnapshot>) => {
    state = { ...state, ...patch };
    emit();
  };

  const fetchCollection = () => {
    if (disposed) return;
    activeController?.abort();
    const controller = (activeController = new AbortController());
    if (!state.pending) {
      setState({ pending: true });
    }
    import("../lib/api/certifications")
      .then(({ certificationsApi }) => {
        controller.signal.throwIfAborted();
        return certificationsApi.readCollection(controller.signal);
      })
      .then((data) => {
        if (controller.signal.aborted || disposed) return;
        setState({ rows: data, failed: false, pending: false });
      })
      .catch(() => {
        if (controller.signal.aborted || disposed) return;
        setState({ rows: state.rows ?? null, failed: true, pending: false });
      });
  };

  const retry = () => {
    if (disposed) return;
    if (!state.requested) {
      state = { ...state, requested: true };
    }
    fetchCollection();
  };

  const bindListeners = () => {
    if (!unsubscribeChanges) {
      unsubscribeChanges = subscribeToChanges("certifications", retry);
    }
    if (!focusHandler && typeof window !== "undefined") {
      focusHandler = () => {
        if (state.requested && !state.pending) retry();
      };
      window.addEventListener("focus", focusHandler);
    }
  };

  const activate = () => {
    disposed = false;
    if (state.requested) {
      bindListeners();
      if (state.rows === undefined && !activeController) {
        fetchCollection();
      }
    }
  };

  const start = () => {
    disposed = false;
    if (state.requested) {
      if (state.rows === undefined && !activeController) {
        bindListeners();
        fetchCollection();
      }
      return;
    }
    bindListeners();
    state = { ...state, requested: true, pending: true };
    emit();
    fetchCollection();
  };

  const dispose = () => {
    disposed = true;
    activeController?.abort();
    activeController = null;
    unsubscribeChanges?.();
    unsubscribeChanges = null;
    if (focusHandler && typeof window !== "undefined") {
      window.removeEventListener("focus", focusHandler);
      focusHandler = null;
    }
    if (state.pending) {
      state = { ...state, pending: false };
    }
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    activate,
    start,
    retry,
    dispose,
  };
}

export function useCertificationOutletContext(t: Translation, lang: "id" | "en"): CertificationOutletContext {
  const [store] = useState(() => createCertificationStore());
  useEffect(() => {
    store.activate();
    return () => store.dispose();
  }, [store]);
  return useMemo(() => ({ store, t, lang }), [store, t, lang]);
}

function useSubscribedCertificates(store: CertificationStore, t: Translation, lang: "id" | "en") {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const collection = useMemo<ReturnType<typeof localizeCollection>>(
    () =>
      snap.rows === undefined
        ? { items: [], categories: [] }
        : localizeCollection(snap.rows, t.certsCategories, lang),
    [snap.rows, t, lang],
  );
  return useMemo(
    () => ({
      ...collection,
      loading: snap.rows === undefined,
      fallback: snap.rows === null,
      failed: snap.failed,
      pending: snap.pending,
      retry: store.retry,
      start: store.start,
    }),
    [collection, snap.rows, snap.failed, snap.pending, store],
  );
}

// Standalone subscriber hook retained for direct callers outside PublicPortfolio.
export function usePortfolioCertifications(t: Translation, lang: "id" | "en") {
  const { store } = useCertificationOutletContext(t, lang);
  return useSubscribedCertificates(store, t, lang);
}

export type PortfolioCertificates = ReturnType<typeof useSubscribedCertificates>;

export function useCertificateCollection(near = true) {
  const { store, t, lang } = useOutletContext<CertificationOutletContext>();
  useEffect(() => {
    if (near) store.start();
  }, [near, store]);
  return useSubscribedCertificates(store, t, lang);
}
