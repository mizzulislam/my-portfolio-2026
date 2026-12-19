import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { Editor } from "@tiptap/react";

interface StudioRichTextState {
  activeEditor: Editor | null;
  focusedBlockId: string | null;
  revision: number;
  registerEditor: (blockId: string, editor: Editor | null) => void;
  setFocusedBlock: (blockId: string | null) => void;
  getEditorForBlock: (blockId?: string | null) => Editor | null;
  notifyUpdate: () => void;
}

const RichTextContext = createContext<StudioRichTextState>({
  activeEditor: null,
  focusedBlockId: null,
  revision: 0,
  registerEditor: () => {},
  setFocusedBlock: () => {},
  getEditorForBlock: () => null,
  notifyUpdate: () => {},
});

export function StudioRichTextProvider({ children }: { children: ReactNode }) {
  const editorsRef = useRef<Map<string, Editor>>(new Map());
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const registerEditor = useCallback((blockId: string, editor: Editor | null) => {
    const prev = editorsRef.current.get(blockId) ?? null;
    if (prev === editor) return;
    if (editor) {
      editorsRef.current.set(blockId, editor);
    } else {
      editorsRef.current.delete(blockId);
    }
    setRevision((r) => r + 1);
  }, []);

  const setFocusedBlock = useCallback((blockId: string | null) => {
    setFocusedBlockId(blockId);
    setRevision((r) => r + 1);
  }, []);

  const getEditorForBlock = useCallback(
    (blockId?: string | null) => {
      if (blockId) return editorsRef.current.get(blockId) ?? null;
      if (focusedBlockId) return editorsRef.current.get(focusedBlockId) ?? null;
      return null;
    },
    [focusedBlockId],
  );

  const notifyUpdate = useCallback(() => {
    setRevision((r) => r + 1);
  }, []);

  const activeEditor = focusedBlockId ? editorsRef.current.get(focusedBlockId) ?? null : null;

  const value = useMemo<StudioRichTextState>(
    () => ({
      activeEditor,
      focusedBlockId,
      revision,
      registerEditor,
      setFocusedBlock,
      getEditorForBlock,
      notifyUpdate,
    }),
    [activeEditor, focusedBlockId, revision, registerEditor, setFocusedBlock, getEditorForBlock, notifyUpdate],
  );

  return <RichTextContext.Provider value={value}>{children}</RichTextContext.Provider>;
}

export function useStudioRichText() {
  return useContext(RichTextContext);
}
