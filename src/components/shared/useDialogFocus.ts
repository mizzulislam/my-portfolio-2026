import { useRef } from "react";

// Controlled dialogs can be opened by several buttons without a single DialogTrigger.
export function useDialogFocus() {
  const origin = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus() {
      const current = document.activeElement;
      origin.current = current instanceof HTMLElement && current !== document.body ? current : null;
    },
    onCloseAutoFocus(event: Event) {
      const button = origin.current;
      origin.current = null;
      if (!button?.isConnected || button.closest("[inert], [hidden]") || button.matches(":disabled")) return;
      event.preventDefault();
      button.focus();
    },
  };
}
