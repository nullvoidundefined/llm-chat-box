import { memo } from "react";
import type { Message, MessageAction } from "../ChatBox.types";
import { useTheme } from "../Theme/useTheme";
import { MessageContent } from "./MessageContent";
import { MessageActions } from "./MessageActions";
import { FileAttachmentList } from "./FileAttachmentList";
import { StreamingIndicator } from "./StreamingIndicator";

interface MessageItemProps {
  message: Message;
  isStreaming: boolean;
  onRetry?: (messageId: string) => void;
  actions: MessageAction[];
}

function formatTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export const MessageItem = memo(function MessageItem({
  message,
  isStreaming,
  onRetry,
  actions,
}: MessageItemProps) {
  const theme = useTheme();
  const isUser = message.role === "user";
  const status = message.status ?? "complete";

  const ariaLabel = `${isUser ? theme.labels.user : theme.labels.assistant} message${
    message.timestamp ? `, ${formatTime(message.timestamp)}` : ""
  }`;

  const bubbleStyle: React.CSSProperties = {
    background: isUser ? theme.colors.userBubble : theme.colors.assistantBubble,
    color: isUser ? theme.colors.userBubbleText : theme.colors.assistantBubbleText,
    padding: theme.spacing.messagePadding,
    borderRadius: theme.spacing.bubbleRadius,
    maxWidth: "80%",
    wordBreak: "break-word",
    opacity: status === "sending" ? 0.6 : 1,
    border: status === "error" ? `2px solid ${theme.colors.error}` : "none",
  };

  return (
    <div
      role="article"
      aria-label={ariaLabel}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: isUser ? "flex-end" : "flex-start",
      }}
    >
      <div
        style={{
          fontSize: "11px",
          color: theme.colors.textSecondary,
          marginBottom: "2px",
          fontFamily: theme.typography.fontFamily,
        }}
      >
        {isUser ? theme.labels.user : theme.labels.assistant}
        {message.timestamp && (
          <span style={{ marginLeft: "6px" }}>{formatTime(message.timestamp)}</span>
        )}
      </div>

      <div style={bubbleStyle}>
        {message.content ? (
          <MessageContent content={message.content} />
        ) : isStreaming ? null : (
          <span style={{ color: theme.colors.textSecondary, fontStyle: "italic" }}>
            (empty)
          </span>
        )}
        {isStreaming && <StreamingIndicator />}
        {message.attachments && message.attachments.length > 0 && (
          <FileAttachmentList attachments={message.attachments} />
        )}
      </div>

      {status === "error" && (
        <div
          role="alert"
          style={{
            fontSize: "12px",
            color: theme.colors.error,
            marginTop: "2px",
          }}
        >
          Failed to send. Please retry.
        </div>
      )}

      {status === "complete" && (
        <MessageActions
          messageId={message.id}
          content={message.content}
          actions={actions}
          onRetry={onRetry}
        />
      )}
    </div>
  );
});
