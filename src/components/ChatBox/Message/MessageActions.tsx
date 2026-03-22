import { useState, useCallback } from "react";
import type { MessageAction } from "../ChatBox.types";
import { useTheme } from "../Theme/useTheme";

interface MessageActionsProps {
  messageId: string;
  content: string;
  actions: MessageAction[];
  onRetry?: (messageId: string) => void;
}

export function MessageActions({
  messageId,
  content,
  actions,
  onRetry,
}: MessageActionsProps) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard not available
    }
  }, [content]);

  const btnStyle: React.CSSProperties = {
    background: theme.colors.inputBackground,
    border: `1px solid ${theme.colors.border}`,
    borderRadius: "6px",
    padding: "3px 8px",
    fontSize: "11px",
    cursor: "pointer",
    color: theme.colors.textSecondary,
    whiteSpace: "nowrap",
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "4px",
        marginTop: "4px",
      }}
    >
      {actions.includes("copy") && (
        <button onClick={handleCopy} style={btnStyle} title="Copy to clipboard">
          {copied ? "Copied!" : "Copy"}
        </button>
      )}
      {actions.includes("retry") && onRetry && (
        <button
          onClick={() => onRetry(messageId)}
          style={btnStyle}
          title="Retry this message"
        >
          Retry
        </button>
      )}
    </div>
  );
}
