export function captureDeskView(trigger: HTMLElement) {
  const scene = trigger.closest<HTMLElement>("[data-desk-tour-scroller]");
  const section = trigger.closest("section");
  return { trigger, section, scene, left: scene?.scrollLeft ?? 0, top: window.scrollY };
}

export type DeskView = ReturnType<typeof captureDeskView>;

export function restoreDeskView(view: DeskView | null, fallback?: HTMLElement | null) {
  if (!view?.section?.isConnected) return;
  const rect = view.section.getBoundingClientRect();
  // A hidden carousel slide should not take focus or scroll the active slide.
  if (rect.right <= 0 || rect.left >= document.documentElement.clientWidth) return;
  if (view.scene?.isConnected && view.scene.scrollLeft !== view.left) {
    view.scene.scrollTo({ left: view.left, behavior: "instant" });
  }
  if (window.scrollY !== view.top) window.scrollTo({ top: view.top, behavior: "instant" });
  const target = view.trigger.getClientRects().length ? view.trigger : fallback;
  target?.focus({ preventScroll: true });
}
