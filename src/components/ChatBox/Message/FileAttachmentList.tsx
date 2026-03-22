import type { FileAttachment } from "../ChatBox.types";
import { useTheme } from "../Theme/useTheme";
import { formatBytes } from "../InputArea/useFileStaging";

interface FileAttachmentListProps {
  attachments: FileAttachment[];
}

export function FileAttachmentList({ attachments }: FileAttachmentListProps) {
  const theme = useTheme();
  if (!attachments.length) return null;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "6px",
        marginTop: "8px",
      }}
    >
      {attachments.map((att) => {
        const isImage = att.type.startsWith("image/");
        return (
          <a
            key={att.id}
            href={att.url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            title={att.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(0,0,0,0.06)",
              borderRadius: "8px",
              padding: "4px 8px",
              textDecoration: "none",
              color: theme.colors.text,
              fontSize: "12px",
              maxWidth: "200px",
            }}
          >
            {isImage && att.url ? (
              <img
                src={att.url}
                alt={att.name}
                style={{
                  width: "40px",
                  height: "40px",
                  objectFit: "cover",
                  borderRadius: "4px",
                  flexShrink: 0,
                }}
              />
            ) : (
              <span style={{ fontSize: "20px", flexShrink: 0 }}>📄</span>
            )}
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ display: "block", fontWeight: 500 }}>
                {att.name}
              </span>
              <span
                style={{
                  display: "block",
                  color: theme.colors.textSecondary,
                  fontSize: "11px",
                }}
              >
                {formatBytes(att.size)}
              </span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
