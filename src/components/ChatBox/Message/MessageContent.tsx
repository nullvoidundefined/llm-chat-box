import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import { useTheme } from "../Theme/useTheme";

interface MessageContentProps {
  content: string;
}

export function MessageContent({ content }: MessageContentProps) {
  const theme = useTheme();

  const components: Components = {
    code({ children, className, ...props }) {
      const isBlock = className?.startsWith("language-");
      if (isBlock) {
        return (
          <pre
            style={{
              background: theme.colors.codeBackground,
              color: theme.colors.codeText,
              fontFamily: theme.typography.codeFontFamily,
              fontSize: "13px",
              padding: "12px 16px",
              borderRadius: "8px",
              overflowX: "auto",
              margin: "8px 0",
              whiteSpace: "pre",
            }}
          >
            <code {...props} style={{ fontFamily: "inherit" }}>
              {children}
            </code>
          </pre>
        );
      }
      return (
        <code
          {...props}
          style={{
            background: theme.colors.codeBackground,
            color: theme.colors.codeText,
            fontFamily: theme.typography.codeFontFamily,
            fontSize: "0.875em",
            padding: "1px 5px",
            borderRadius: "4px",
          }}
        >
          {children}
        </code>
      );
    },
    a({ children, href, ...props }) {
      return (
        <a
          {...props}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: theme.colors.accent }}
        >
          {children}
        </a>
      );
    },
    p({ children, ...props }) {
      return (
        <p
          {...props}
          style={{
            margin: "0 0 8px 0",
            lineHeight: theme.typography.lineHeight,
          }}
        >
          {children}
        </p>
      );
    },
    strong({ children, ...props }) {
      return (
        <strong {...props} style={{ fontWeight: 600 }}>
          {children}
        </strong>
      );
    },
    em({ children, ...props }) {
      return (
        <em {...props} style={{ fontStyle: "italic" }}>
          {children}
        </em>
      );
    },
    ul({ children, ...props }) {
      return (
        <ul {...props} style={{ paddingLeft: "20px", margin: "4px 0 8px" }}>
          {children}
        </ul>
      );
    },
    ol({ children, ...props }) {
      return (
        <ol {...props} style={{ paddingLeft: "20px", margin: "4px 0 8px" }}>
          {children}
        </ol>
      );
    },
    li({ children, ...props }) {
      return (
        <li {...props} style={{ margin: "2px 0" }}>
          {children}
        </li>
      );
    },
    table({ children, ...props }) {
      return (
        <div style={{ overflowX: "auto", margin: "8px 0" }}>
          <table
            {...props}
            style={{
              borderCollapse: "collapse",
              fontSize: "13px",
              width: "100%",
            }}
          >
            {children}
          </table>
        </div>
      );
    },
    th({ children, ...props }) {
      return (
        <th
          {...props}
          style={{
            border: `1px solid ${theme.colors.border}`,
            padding: "6px 12px",
            background: theme.colors.assistantBubble,
            fontWeight: 600,
          }}
        >
          {children}
        </th>
      );
    },
    td({ children, ...props }) {
      return (
        <td
          {...props}
          style={{
            border: `1px solid ${theme.colors.border}`,
            padding: "6px 12px",
          }}
        >
          {children}
        </td>
      );
    },
  };

  return (
    <div style={{ fontSize: `${14}px`, lineHeight: 1.5 }}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
