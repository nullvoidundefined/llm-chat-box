import { useRef } from "react";
import { useTheme } from "../Theme/useTheme";

interface AttachButtonProps {
  disabled: boolean;
  acceptedFileTypes?: string[];
  onFiles: (files: File[]) => void;
}

export function AttachButton({
  disabled,
  acceptedFileTypes,
  onFiles,
}: AttachButtonProps) {
  const theme = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  const accept = acceptedFileTypes?.join(",") ?? undefined;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        style={{ display: "none" }}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-label="Attach files"
        title="Attach files"
        style={{
          background: "none",
          border: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          color: disabled ? theme.colors.border : theme.colors.textSecondary,
          fontSize: "18px",
          padding: "4px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          borderRadius: "6px",
        }}
      >
        📎
      </button>
    </>
  );
}
