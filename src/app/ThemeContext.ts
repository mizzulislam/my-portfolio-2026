import { createContext, useContext, type Dispatch, type SetStateAction } from "react";

export const ThemeContext = createContext<{
  isDark: boolean;
  setIsDark: Dispatch<SetStateAction<boolean>>;
} | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeContext is missing");
  return theme;
}
