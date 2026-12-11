import { createContext, useContext } from "react";
import type { TranslateLang } from "@/src/lib/translate";

export const AdminEditorLanguage = createContext<{
  language: TranslateLang;
  setLanguage: (language: TranslateLang) => void;
} | undefined>(undefined);

export function useAdminEditorLanguage() {
  return useContext(AdminEditorLanguage);
}
