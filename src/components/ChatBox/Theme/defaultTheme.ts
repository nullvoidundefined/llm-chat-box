import type { ChatBoxTheme } from "../ChatBox.types";

export const defaultTheme: ChatBoxTheme = {
  colors: {
    background: "#ffffff",
    text: "#111827",
    textSecondary: "#6b7280",
    userBubble: "#dbeafe",
    userBubbleText: "#1e3a5f",
    assistantBubble: "#f3f4f6",
    assistantBubbleText: "#111827",
    inputBackground: "#ffffff",
    inputBorder: "#d1d5db",
    inputBorderFocus: "#3b82f6",
    accent: "#3b82f6",
    error: "#ef4444",
    border: "#e5e7eb",
    codeBackground: "#1e293b",
    codeText: "#e2e8f0",
  },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif',
    fontSize: 14,
    codeFontFamily:
      '"JetBrains Mono", "Fira Code", "Cascadia Code", Consolas, "Courier New", monospace',
    lineHeight: 1.5,
  },
  spacing: {
    messagePadding: "12px 16px",
    messageGap: "8px",
    inputPadding: "12px 16px",
    bubbleRadius: "12px",
    inputRadius: "12px",
  },
  labels: {
    user: "You",
    assistant: "Assistant",
    placeholder: "Send a message...",
  },
};
