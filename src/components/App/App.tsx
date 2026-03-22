import { ChatBox } from "../ChatBox";
import { useAnthropicChat } from "../../hooks/useAnthropicChat";

const sharedFontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export default function App() {
  const { messages, isStreaming, handleSend, handleRetry } = useAnthropicChat();

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: "#f9fafb",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "12px 20px",
          borderBottom: "1px solid #e5e7eb",
          background: "#fff",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontWeight: 600,
            fontSize: "15px",
            fontFamily: sharedFontFamily,
          }}
        >
          LLM Chat Box Demo
        </span>
        <span
          style={{
            marginLeft: "8px",
            fontSize: "12px",
            color: "#6b7280",
            fontFamily: sharedFontFamily,
          }}
        >
          claude-sonnet-4-6
        </span>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        <ChatBox
          messages={messages}
          onSend={handleSend}
          onRetry={handleRetry}
          isStreaming={isStreaming}
          placeholder="Message Claude..."
          theme={{
            colors: { accent: "#6366f1" },
            labels: { assistant: "Claude" },
          }}
        />
      </div>
    </div>
  );
}
