import { useState, useCallback, useRef } from "react";
import Anthropic from "@anthropic-ai/sdk";
import { ChatBox } from "./components/ChatBox";
import type { Message, SendPayload } from "./components/ChatBox";

const STORAGE_KEY = "chatbox_anthropic_key";

function ApiKeySetup({
  onKey,
}: {
  onKey: (key: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        gap: "16px",
        padding: "24px",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div style={{ textAlign: "center", maxWidth: "400px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: "20px" }}>
          LLM Chat Box Demo
        </h2>
        <p style={{ margin: "0 0 20px", color: "#6b7280", fontSize: "14px" }}>
          Enter your Anthropic API key to start chatting. The key is stored only
          in your browser's session storage and never sent anywhere except
          Anthropic's API.
        </p>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && value.startsWith("sk-ant-")) onKey(value);
            }}
            placeholder="sk-ant-api03-..."
            style={{
              flex: 1,
              padding: "8px 12px",
              border: "1.5px solid #d1d5db",
              borderRadius: "8px",
              fontSize: "14px",
              outline: "none",
            }}
          />
          <button
            onClick={() => {
              if (value.startsWith("sk-ant-")) onKey(value);
            }}
            disabled={!value.startsWith("sk-ant-")}
            style={{
              padding: "8px 16px",
              background: value.startsWith("sk-ant-") ? "#3b82f6" : "#e5e7eb",
              color: value.startsWith("sk-ant-") ? "#fff" : "#9ca3af",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              cursor: value.startsWith("sk-ant-") ? "pointer" : "not-allowed",
            }}
          >
            Start
          </button>
        </div>
        {value && !value.startsWith("sk-ant-") && (
          <p style={{ margin: "8px 0 0", color: "#ef4444", fontSize: "12px" }}>
            Key should start with "sk-ant-"
          </p>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const storedKey =
    typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem(STORAGE_KEY) ?? ""
      : "";
  const [apiKey, setApiKey] = useState(storedKey);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleApiKey = useCallback((key: string) => {
    sessionStorage.setItem(STORAGE_KEY, key);
    setApiKey(key);
  }, []);

  const handleSend = useCallback(
    async (payload: SendPayload) => {
      if (isStreaming) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: payload.markdown || payload.text,
        timestamp: new Date().toISOString(),
        status: "complete",
      };

      const assistantId = crypto.randomUUID();
      const assistantPlaceholder: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        status: "sending",
      };

      setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const client = new Anthropic({
          apiKey,
          dangerouslyAllowBrowser: true,
        });

        // Build conversation history from current messages + new user message
        const history = [...messages, userMessage]
          .filter((m) => m.content.trim())
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));

        const stream = client.messages.stream({
          model: "claude-sonnet-4-6",
          max_tokens: 4096,
          messages: history,
        });

        let accumulated = "";

        for await (const chunk of stream) {
          if (controller.signal.aborted) break;

          if (
            chunk.type === "content_block_delta" &&
            chunk.delta.type === "text_delta"
          ) {
            accumulated += chunk.delta.text;
            const snapshot = accumulated;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: snapshot, status: "sending" }
                  : m
              )
            );
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, status: "complete" } : m
          )
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Anthropic API error:", err);
        const errMsg =
          err instanceof Error ? err.message : "An unknown error occurred.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: `Error: ${errMsg}`,
                  status: "error",
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [apiKey, isStreaming, messages]
  );

  const handleRetry = useCallback(
    (messageId: string) => {
      // Find the user message before this assistant message
      const idx = messages.findIndex((m) => m.id === messageId);
      if (idx < 1) return;
      const userMsg = messages[idx - 1];
      if (userMsg.role !== "user") return;

      // Remove the failed assistant message and re-send
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      handleSend({ text: userMsg.content, markdown: userMsg.content, files: [] });
    },
    [messages, handleSend]
  );

  if (!apiKey) {
    return (
      <div style={{ height: "100vh" }}>
        <ApiKeySetup onKey={handleApiKey} />
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: "#f9fafb",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          borderBottom: "1px solid #e5e7eb",
          background: "#fff",
          flexShrink: 0,
        }}
      >
        <div>
          <span
            style={{
              fontWeight: 600,
              fontSize: "15px",
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            LLM Chat Box Demo
          </span>
          <span
            style={{
              marginLeft: "8px",
              fontSize: "12px",
              color: "#6b7280",
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            claude-sonnet-4-6
          </span>
        </div>
        <button
          onClick={() => {
            abortRef.current?.abort();
            sessionStorage.removeItem(STORAGE_KEY);
            setApiKey("");
            setMessages([]);
          }}
          style={{
            background: "none",
            border: "1px solid #e5e7eb",
            borderRadius: "6px",
            padding: "4px 12px",
            fontSize: "12px",
            cursor: "pointer",
            color: "#6b7280",
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          Change key
        </button>
      </div>

      {/* Chat */}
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
