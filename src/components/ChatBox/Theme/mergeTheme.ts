import type { ChatBoxTheme, DeepPartial } from "../ChatBox.types";
import { defaultTheme } from "./defaultTheme";

export function mergeTheme(override?: DeepPartial<ChatBoxTheme>): ChatBoxTheme {
  if (!override) return defaultTheme;
  return {
    colors: { ...defaultTheme.colors, ...override.colors },
    typography: { ...defaultTheme.typography, ...override.typography },
    spacing: { ...defaultTheme.spacing, ...override.spacing },
    labels: { ...defaultTheme.labels, ...override.labels },
  };
}
