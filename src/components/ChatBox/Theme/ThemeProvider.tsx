import { createContext, type ReactNode } from "react";
import type { ChatBoxTheme } from "../ChatBox.types";
import { defaultTheme } from "./defaultTheme";

export const ThemeContext = createContext<ChatBoxTheme>(defaultTheme);

interface ThemeProviderProps {
  theme: ChatBoxTheme;
  children: ReactNode;
}

export function ThemeProvider({ theme, children }: ThemeProviderProps) {
  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}
