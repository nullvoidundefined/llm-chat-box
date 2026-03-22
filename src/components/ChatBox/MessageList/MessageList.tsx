import { useState, useCallback } from "react";
import type { Message, MessageAction } from "../ChatBox.types";
import { useTheme } from "../Theme/useTheme";
import { useAutoScroll } from "./useAutoScroll";
import { MessageItem } from "../Message/Message";

interface MessageListProps {
  messages: Message[];
  isStreaming: boolean;
  onRetry?: (messageId: string) => void;
  messageActions?: {
    user?: MessageAction[];
    assistant?: MessageAction[];
  };
}

export function MessageList({
  messages,
  isStreaming,
  onRetry,
  messageActions,
}: MessageListProps) {
  const theme = useTheme();
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const { containerRef, handleScroll, isUserScrolledUp, scrollToBottom } =
    useAutoScroll([messages.length, messages[messages.length - 1]?.content]);

  const onScroll = useCallback(() => {
    handleScroll();
    setShowScrollBtn(isUserScrolledUp.current);
  }, [handleScroll, isUserScrolledUp]);

  const defaultActions = {
    user: (messageActions?.user ?? ["copy"]) as MessageAction[],
    assistant: (messageActions?.assistant ?? ["copy", "retry"]) as MessageAction[],
  };

  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
      <div
        ref={containerRef}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        style={{
          height: "100%",
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: theme.spacing.messageGap,
        }}
      >
        {messages.map((message, index) => {
          const isLast = index === messages.length - 1;
          const actions =
            message.role === "user"
              ? defaultActions.user
              : defaultActions.assistant;
          return (
            <MessageItem
              key={message.id}
              message={message}
              isStreaming={isLast && isStreaming}
              onRetry={onRetry}
              actions={actions}
            />
          );
        })}
      </div>

      {showScrollBtn && (
        <button
          onClick={() => {
            scrollToBottom(false);
            setShowScrollBtn(false);
          }}
          aria-label="Scroll to bottom"
          style={{
            position: "absolute",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            background: theme.colors.accent,
            color: "#fff",
            border: "none",
            borderRadius: "20px",
            padding: "6px 16px",
            fontSize: "12px",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            zIndex: 10,
          }}
        >
          ↓ Scroll to bottom
        </button>
      )}
    </div>
  );
}
