import { useState, useCallback, useRef } from "react";
import Anthropic from "@anthropic-ai/sdk";
import { ChatBox } from "./components/ChatBox";
import type { Message, SendPayload } from "./components/ChatBox";

const API_KEY = import.meta.env.ANTHROPIC_API_KEY as string;
const sharedFontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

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
      setMessages((prev) => [
        ...prev,
        userMessage,
        { id: assistantId, role: "assistant", content: "", timestamp: new Date().toISOString(), status: "sending" },
      ]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const client = new Anthropic({ apiKey: API_KEY, dangerouslyAllowBrowser: true });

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
          if (chunk.type === "content_block_delta" && chunk.delta.type === "text_delta") {
            const text = chunk.delta.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + text, status: "sending" } : m
              )
            );
          }
        }

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, status: "complete" } : m))
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Stream error:", err);
        const msg = err instanceof Error ? err.message : "An unknown error occurred.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: `Error: ${msg}`, status: "error" } : m
          )
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, messages]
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

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f9fafb" }}>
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
        <span style={{ fontWeight: 600, fontSize: "15px", fontFamily: sharedFontFamily }}>
          LLM Chat Box Demo
        </span>
        <span style={{ marginLeft: "8px", fontSize: "12px", color: "#6b7280", fontFamily: sharedFontFamily }}>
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
