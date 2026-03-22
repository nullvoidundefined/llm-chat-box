import { useTheme } from "../Theme/useTheme";
import { formatBytes } from "./useFileStaging";

interface FilePreviewBarProps {
  files: File[];
  onRemove: (file: File) => void;
}

export function FilePreviewBar({ files, onRemove }: FilePreviewBarProps) {
  const theme = useTheme();
  if (!files.length) return null;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        padding: "8px 12px 4px",
        borderBottom: `1px solid ${theme.colors.border}`,
      }}
    >
      {files.map((file, i) => {
        const isImage = file.type.startsWith("image/");
        const previewUrl = isImage ? URL.createObjectURL(file) : null;

        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: theme.colors.assistantBubble,
              borderRadius: "8px",
              padding: "4px 8px",
              fontSize: "12px",
              maxWidth: "180px",
              color: theme.colors.text,
            }}
          >
            {isImage && previewUrl ? (
              <img
                src={previewUrl}
                alt={file.name}
                style={{
                  width: "32px",
                  height: "32px",
                  objectFit: "cover",
                  borderRadius: "4px",
                  flexShrink: 0,
                }}
              />
            ) : (
              <span style={{ fontSize: "18px", flexShrink: 0 }}>📄</span>
            )}
            <span
              style={{
                overflow: "hidden",
                flex: 1,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontWeight: 500,
                }}
              >
                {file.name}
              </span>
              <span
                style={{
                  display: "block",
                  color: theme.colors.textSecondary,
                  fontSize: "11px",
                }}
              >
                {formatBytes(file.size)}
              </span>
            </span>
            <button
              onClick={() => onRemove(file)}
              aria-label={`Remove ${file.name}`}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: theme.colors.textSecondary,
                padding: "0 2px",
                fontSize: "14px",
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
