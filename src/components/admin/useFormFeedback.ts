import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TranslateLang } from "@/src/lib/translate";

export type FormIssue = { id: string; message: string; language?: TranslateLang };

export function focusField(id: string) {
  const field = document.getElementById(id);
  if (!field) return;
  for (let parent = field.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
    if (parent.hidden && parent.id) {
      const panel = parent;
      const toggle = document.querySelector<HTMLButtonElement>(`button[aria-expanded="false"][aria-controls="${CSS.escape(panel.id)}"]`);
      if (toggle) {
        toggle.click();
        requestAnimationFrame(() => { if (!panel.hidden) focusField(id); });
        return;
      }
    }
  }
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: "center", behavior: "instant" });
}

// An error applies only to the draft that was submitted.
export function useFormFeedback(draft: unknown, missingLanguage?: TranslateLang) {
  const [failure, setFailure] = useState<(FormIssue & { draft: unknown }) | null>(null);
  const issue = failure?.draft === draft ? failure : null;
  useEffect(() => {
    if (!issue) {
      if (failure) setFailure(null);
      return;
    }
    const frame = requestAnimationFrame(() => focusField(issue.id));
    return () => cancelAnimationFrame(frame);
  }, [issue, failure]);
  return {
    issue,
    missingLanguage,
    fail(id: string, message: string, language?: TranslateLang) {
      setFailure({ draft, id, message, language });
    },
    field(id: string) {
      return issue?.id === id ? { "aria-invalid": true, "aria-describedby": id + "-error" } as const : {};
    },
  };
}

// Remember the actual edit button, even when the list has been filtered.
export function useEditFocus(editId: string | null | undefined, fieldId: string, busy = false) {
  const origin = useRef<HTMLElement | null>(null);
  const previous = useRef(editId);
  useLayoutEffect(() => {
    if (busy || previous.current === editId) return;
    if (editId && document.activeElement instanceof HTMLElement) origin.current = document.activeElement;
    const frame = requestAnimationFrame(() => {
      previous.current = editId;
      if (editId) {
        const first = document.getElementById(fieldId) ?? document.getElementById(fieldId + "-id") ?? document.getElementById(fieldId + "-en");
        if (first) focusField(first.id);
      } else {
        if (origin.current?.isConnected && !origin.current.closest("[inert]")) {
          origin.current.focus();
        } else {
          const fallback = document.getElementById(fieldId) ?? document.getElementById(fieldId + "-id") ?? document.getElementById(fieldId + "-en");
          fallback?.focus();
        }
        origin.current = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [editId, fieldId, busy]);
}
