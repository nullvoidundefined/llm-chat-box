import { useTheme } from "../Theme/useTheme";

const keyframes = `
@keyframes chatbox-pulse {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}
`;

let injected = false;
function injectKeyframes() {
  if (injected || typeof document === "undefined") return;
  const style = document.createElement("style");
  style.textContent = keyframes;
  document.head.appendChild(style);
  injected = true;
}

export function StreamingIndicator() {
  injectKeyframes();
  const theme = useTheme();
  const dotStyle = (delay: string): React.CSSProperties => ({
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: theme.colors.textSecondary,
    display: "inline-block",
    animation: `chatbox-pulse 1.4s ease-in-out ${delay} infinite`,
  });

  return (
    <span
      role="status"
      aria-label="Assistant is typing"
      style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "2px 0" }}
    >
      <span style={dotStyle("0s")} />
      <span style={dotStyle("0.2s")} />
      <span style={dotStyle("0.4s")} />
    </span>
  );
}
