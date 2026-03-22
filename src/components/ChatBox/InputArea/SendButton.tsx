import { useTheme } from "../Theme/useTheme";

interface SendButtonProps {
  disabled: boolean;
  onClick: () => void;
}

export function SendButton({ disabled, onClick }: SendButtonProps) {
  const theme = useTheme();

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label="Send message"
      style={{
        background: disabled ? theme.colors.border : theme.colors.accent,
        color: disabled ? theme.colors.textSecondary : "#fff",
        border: "none",
        borderRadius: "8px",
        width: "36px",
        height: "36px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: disabled ? "not-allowed" : "pointer",
        flexShrink: 0,
        transition: "background 0.15s",
        fontSize: "16px",
      }}
    >
      ↑
    </button>
  );
}
