import { useState, useCallback, useRef } from "react";
import Anthropic from "@anthropic-ai/sdk";
import { ChatBox } from "./components/ChatBox";
import type { Message, SendPayload } from "./components/ChatBox";
import { mockStream } from "./lib/mockStream";

const STORAGE_KEY = "chatbox_anthropic_key";
const MOCK_SENTINEL = "__mock__";

const sharedFontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

function ApiKeySetup({ onKey }: { onKey: (key: string) => void }) {
  const [value, setValue] = useState("");
  const valid = value.startsWith("sk-ant-");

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
        fontFamily: sharedFontFamily,
      }}
    >
      <div style={{ textAlign: "center", maxWidth: "420px" }}>
        <h2 style={{ margin: "0 0 8px", fontSize: "20px" }}>
          LLM Chat Box Demo
        </h2>
        <p style={{ margin: "0 0 20px", color: "#6b7280", fontSize: "14px" }}>
          Enter an Anthropic API key to chat with Claude, or use mock mode to
          test with streamed Lorem Ipsum responses.
        </p>

        {/* API key row */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && valid) onKey(value);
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
            onClick={() => { if (valid) onKey(value); }}
            disabled={!valid}
            style={{
              padding: "8px 16px",
              background: valid ? "#3b82f6" : "#e5e7eb",
              color: valid ? "#fff" : "#9ca3af",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              cursor: valid ? "pointer" : "not-allowed",
              whiteSpace: "nowrap",
            }}
          >
            Connect
          </button>
        </div>

        {value && !valid && (
          <p style={{ margin: "0 0 10px", color: "#ef4444", fontSize: "12px" }}>
            Key should start with "sk-ant-"
          </p>
        )}

        {/* Divider */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            margin: "4px 0 12px",
            color: "#9ca3af",
            fontSize: "12px",
          }}
        >
          <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
          or
          <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
        </div>

        {/* Mock mode */}
        <button
          onClick={() => onKey(MOCK_SENTINEL)}
          style={{
            width: "100%",
            padding: "8px 16px",
            background: "#f3f4f6",
            color: "#374151",
            border: "1.5px solid #e5e7eb",
            borderRadius: "8px",
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          Use mock mode (Lorem Ipsum streaming)
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const stored =
    typeof sessionStorage !== "undefined"
      ? (sessionStorage.getItem(STORAGE_KEY) ?? MOCK_SENTINEL)
      : MOCK_SENTINEL;
  const [apiKey, setApiKey] = useState(stored);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const isMock = apiKey === MOCK_SENTINEL;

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
        if (isMock) {
          // --- Mock streaming ---
          for await (const chunk of mockStream()) {
            if (controller.signal.aborted) break;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + chunk, status: "sending" }
                  : m
              )
            );
          }
        } else {
          // --- Anthropic streaming ---
          const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

          const history = [...messages, userMessage]
            .filter((m) => m.content.trim())
            .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

          const stream = client.messages.stream({
            model: "claude-sonnet-4-6",
            max_tokens: 4096,
            messages: history,
          });

          for await (const chunk of stream) {
            if (controller.signal.aborted) break;
            if (
              chunk.type === "content_block_delta" &&
              chunk.delta.type === "text_delta"
            ) {
              const text = chunk.delta.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + text, status: "sending" }
                    : m
                )
              );
            }
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, status: "complete" } : m
          )
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Stream error:", err);
        const msg = err instanceof Error ? err.message : "An unknown error occurred.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `Error: ${msg}`, status: "error" }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [apiKey, isMock, isStreaming, messages]
  );

  const handleRetry = useCallback(
    (messageId: string) => {
      const idx = messages.findIndex((m) => m.id === messageId);
      if (idx < 1) return;
      const userMsg = messages[idx - 1];
      if (userMsg.role !== "user") return;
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
          <span style={{ fontWeight: 600, fontSize: "15px", fontFamily: sharedFontFamily }}>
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
            {isMock ? "mock mode" : "claude-sonnet-4-6"}
          </span>
          {isMock && (
            <span
              style={{
                marginLeft: "6px",
                fontSize: "11px",
                background: "#fef3c7",
                color: "#92400e",
                padding: "1px 6px",
                borderRadius: "4px",
                fontFamily: sharedFontFamily,
              }}
            >
              MOCK
            </span>
          )}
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
            fontFamily: sharedFontFamily,
          }}
        >
          Change mode
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        <ChatBox
          messages={messages}
          onSend={handleSend}
          onRetry={handleRetry}
          isStreaming={isStreaming}
          placeholder={isMock ? "Ask anything (mock mode)..." : "Message Claude..."}
          theme={{
            colors: { accent: isMock ? "#8b5cf6" : "#6366f1" },
            labels: { assistant: isMock ? "Mock" : "Claude" },
          }}
        />
      </div>
    </div>
  );
}
