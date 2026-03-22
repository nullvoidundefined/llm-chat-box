export interface Message {
  /** Unique identifier. Used for retry callbacks and React keys. */
  id: string;

  /** Message role. */
  role: "user" | "assistant";

  /** Message content as a markdown string. */
  content: string;

  /** Attached files (already uploaded/resolved by the parent). */
  attachments?: FileAttachment[];

  /** ISO 8601 timestamp. Optional; used for display if provided. */
  timestamp?: string;

  /**
   * Message status. Affects rendering:
   * - "sending": dimmed, no actions
   * - "error": error styling, retry available
   * - "complete": default rendering
   * Default: "complete"
   */
  status?: "sending" | "error" | "complete";
}

export interface FileAttachment {
  /** Unique identifier for the attachment. */
  id: string;

  /** Display name. */
  name: string;

  /** MIME type. Used to determine preview behavior. */
  type: string;

  /** File size in bytes. */
  size: number;

  /**
   * URL for preview/download. For images, used as the thumbnail src.
   * Parent is responsible for providing this (e.g., a blob URL or CDN URL).
   */
  url?: string;
}

export interface SendPayload {
  /** The plain-text content extracted from the Lexical editor. */
  text: string;

  /**
   * The markdown-formatted content from the Lexical editor.
   * Includes bold, italic, inline code, and code block formatting.
   */
  markdown: string;

  /**
   * Files staged for this message. These are the raw File objects.
   */
  files: File[];
}

export type MessageAction = "copy" | "retry";

export interface ChatBoxTheme {
  colors: {
    background: string;
    text: string;
    textSecondary: string;
    userBubble: string;
    userBubbleText: string;
    assistantBubble: string;
    assistantBubbleText: string;
    inputBackground: string;
    inputBorder: string;
    inputBorderFocus: string;
    accent: string;
    error: string;
    border: string;
    codeBackground: string;
    codeText: string;
  };
  typography: {
    fontFamily: string;
    fontSize: number;
    codeFontFamily: string;
    lineHeight: number;
  };
  spacing: {
    messagePadding: string;
    messageGap: string;
    inputPadding: string;
    bubbleRadius: string;
    inputRadius: string;
  };
  labels: {
    user: string;
    assistant: string;
    placeholder: string;
  };
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export interface ChatBoxProps {
  messages: Message[];
  onSend: (payload: SendPayload) => void;
  onRetry?: (messageId: string) => void;
  onFilesAttached?: (files: File[]) => void;
  onFileRemoved?: (file: File) => void;
  isStreaming?: boolean;
  placeholder?: string;
  theme?: DeepPartial<ChatBoxTheme>;
  maxFiles?: number;
  maxFileSize?: number;
  acceptedFileTypes?: string[];
  disabled?: boolean;
  className?: string;
  messageActions?: {
    user?: MessageAction[];
    assistant?: MessageAction[];
  };
}
