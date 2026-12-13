import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";

const mobileDeskQuery = "(width < 64rem)";
const gestureDistance = 10;

interface DeskPreview {
  anchor: HTMLElement;
  object: string;
  label: string;
}

export function useDeskObjectPreview(active: boolean) {
  const [preview, setPreview] = useState<DeskPreview | null>(null);
  const currentPreview = useRef<DeskPreview | null>(null);
  const gesture = useRef<{ id: number; x: number; y: number; anchor: Element; moved: boolean } | null>(null);

  const clear = useCallback(() => {
    currentPreview.current = null;
    setPreview(null);
  }, []);

  useEffect(() => {
    if (!active) clear();
  }, [active, clear]);

  useEffect(() => {
    if (!preview) return;

    const clearOnOutsidePress = (event: globalThis.PointerEvent) => {
      if (!(event.target instanceof Node) || !preview.anchor.contains(event.target)) clear();
    };
    const mobileLayout = window.matchMedia(mobileDeskQuery);
    document.addEventListener("pointerdown", clearOnOutsidePress, true);
    window.addEventListener("scroll", clear, { capture: true, passive: true });
    mobileLayout.addEventListener("change", clear);
    return () => {
      document.removeEventListener("pointerdown", clearOnOutsidePress, true);
      window.removeEventListener("scroll", clear, true);
      mobileLayout.removeEventListener("change", clear);
    };
  }, [preview, clear]);

  function onPointerDownCapture(event: PointerEvent<HTMLElement>) {
    const anchor = event.target instanceof Element ? event.target.closest("[data-desk-object]") : null;
    const isTouchInput = event.pointerType === "touch" || event.pointerType === "pen";
    gesture.current = anchor && isTouchInput && window.matchMedia(mobileDeskQuery).matches
      ? { id: event.pointerId, x: event.clientX, y: event.clientY, anchor, moved: false }
      : null;
  }

  function onPointerMoveCapture(event: PointerEvent<HTMLElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId || start.moved) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= gestureDistance) {
      start.moved = true;
      clear();
    }
  }

  function onPointerCancelCapture() {
    if (gesture.current) gesture.current.moved = true;
    clear();
  }

  function activate(event: MouseEvent<HTMLElement>, label: string, options?: { preview: boolean }) {
    const { currentTarget: anchor } = event;
    const start = gesture.current;
    gesture.current = null;
    if (!active) {
      event.preventDefault();
      return false;
    }
    // Keyboard and assistive-technology activation have no pointer gesture.
    if (event.detail === 0 || start?.anchor !== anchor) {
      clear();
      return true;
    }
    if (start.moved) {
      event.preventDefault();
      return false;
    }
    if (options?.preview === false || currentPreview.current?.anchor === anchor) {
      clear();
      return true;
    }

    event.preventDefault();
    const next = { anchor, label, object: anchor.dataset.deskObject ?? "" };
    currentPreview.current = next;
    setPreview(next);
    return false;
  }

  return {
    preview,
    clear,
    activate,
    sectionHandlers: { onPointerDownCapture, onPointerMoveCapture, onPointerCancelCapture },
  };
}

export type DeskObjectPreview = ReturnType<typeof useDeskObjectPreview>;
