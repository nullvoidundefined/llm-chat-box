import { useState, useCallback, useRef } from "react";
import Anthropic, { APIError } from "@anthropic-ai/sdk";
import type { Message, SendPayload } from "../components/ChatBox";

const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string;

const OVERLOADED_MAX_ATTEMPTS = 4;
const OVERLOADED_BASE_DELAY_MS = 1500;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const id = window.setTimeout(resolve, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function isOverloadedError(err: unknown): boolean {
  if (!(err instanceof APIError)) return false;
  const nested = (err.error as { error?: { type?: string } } | undefined)?.error;
  return nested?.type === "overloaded_error";
}

function formatAnthropicUserError(err: unknown): string {
  if (err instanceof APIError) {
    const body = err.error as { error?: { type?: string; message?: string } } | undefined;
    const inner = body?.error;
    if (inner?.type === "overloaded_error") {
      return "Anthropic's servers are busy right now. We retried a few times; wait a bit and try again, or use Retry on the message.";
    }
    if (inner?.message) return inner.message;
    if (inner?.type) return inner.type.replace(/_/g, " ");
  }
  if (err instanceof Error) return err.message;
  return "An unknown error occurred.";
}

export function useAnthropicChat() {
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
        {
          id: assistantId,
          role: "assistant",
          content: "",
          timestamp: new Date().toISOString(),
          status: "sending",
        },
      ]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const client = new Anthropic({
          apiKey: ANTHROPIC_API_KEY,
          dangerouslyAllowBrowser: true,
        });

        const history = [...messages, userMessage]
          .filter((m) => m.content.trim())
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));

        let streamError: unknown | undefined;

        attemptLoop: for (let attempt = 0; attempt < OVERLOADED_MAX_ATTEMPTS; attempt++) {
          if (controller.signal.aborted) return;

          if (attempt > 0) {
            try {
              await sleep(
                OVERLOADED_BASE_DELAY_MS * 2 ** (attempt - 1),
                controller.signal,
              );
            } catch {
              return;
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: "", status: "sending" }
                  : m,
              ),
            );
          }

          try {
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
                      : m,
                  ),
                );
              }
            }

            if (controller.signal.aborted) return;

            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, status: "complete" } : m,
              ),
            );
            break attemptLoop;
          } catch (e) {
            if (controller.signal.aborted) return;
            streamError = e;
            if (
              isOverloadedError(e) &&
              attempt < OVERLOADED_MAX_ATTEMPTS - 1
            ) {
              continue attemptLoop;
            }
            break attemptLoop;
          }
        }

        if (streamError) {
          console.error("Stream error:", streamError);
          const msg = formatAnthropicUserError(streamError);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Error: ${msg}`, status: "error" }
                : m,
            ),
          );
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, messages],
  );

  const handleRetry = useCallback(
    (messageId: string) => {
      const idx = messages.findIndex((m) => m.id === messageId);
      if (idx < 1) return;
      const userMsg = messages[idx - 1];
      if (userMsg.role !== "user") return;
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      handleSend({
        text: userMsg.content,
        markdown: userMsg.content,
        files: [],
      });
    },
    [messages, handleSend],
  );

  return { messages, isStreaming, handleSend, handleRetry };
}
