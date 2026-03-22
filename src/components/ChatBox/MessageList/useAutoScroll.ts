import { useRef, useCallback, useEffect } from "react";

const SCROLL_THRESHOLD = 50;

export function useAutoScroll(deps: unknown[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUp = useRef(false);
  const rafRef = useRef<number | null>(null);

  const isNearBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight <= SCROLL_THRESHOLD;
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    isUserScrolledUp.current = false;
  }, []);

  const handleScroll = useCallback(() => {
    isUserScrolledUp.current = !isNearBottom();
  }, [isNearBottom]);

  // Auto-scroll when deps change (new messages / streaming updates)
  useEffect(() => {
    if (isUserScrolledUp.current) return;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      scrollToBottom(true);
      rafRef.current = null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    containerRef,
    handleScroll,
    isUserScrolledUp,
    scrollToBottom,
  };
}
