# LLM Chat Box with Lexical Editor

## Technical Specification v1.0

---

## 1. Overview

A controlled, reusable React chat component powered by Meta's Lexical editor. The component renders a conversation between a user and an LLM assistant, accepts user input with rich-text markdown shortcuts, and supports arbitrary file attachments. It is presentation-focused: the parent application owns all message state, LLM integration, and file upload logic.

### Design Principles

- **Controlled-first**: The parent owns the message list and all mutations. The component is a pure function of its props.
- **Boundary-clear**: LLM streaming, file uploads, and persistence are the parent's concern. The component renders what it's given and reports user intent via callbacks.
- **Container-adaptive**: Fills its parent container with no fixed dimensions. Works in a sidebar, a full-page layout, or a modal.
- **Extractable**: Built app-first with no coupling to a specific backend, design system, or CSS framework. Structured for eventual extraction into a standalone npm package.

---

## 2. Component Architecture

### 2.1 Component Tree

```
<ChatBox>
  <MessageList>
    <Message role="user">
      <MessageContent />        // renders markdown or plain text
      <FileAttachmentList />     // thumbnails / file chips for attached files
      <MessageActions />         // copy, retry (configurable per role)
    </Message>
    <Message role="assistant">
      <MessageContent />
      <StreamingIndicator />     // shown when message is streaming
      <MessageActions />
    </Message>
  </MessageList>
  <InputArea>
    <FilePreviewBar />           // staged files before send
    <LexicalEditor />            // rich-text input with markdown shortcuts
    <SendButton />
    <AttachButton />
  </InputArea>
</ChatBox>
```

### 2.2 Module Boundaries

| Module               | Responsibility                                     | Exports        |
| -------------------- | -------------------------------------------------- | -------------- |
| `ChatBox`            | Top-level container, layout, theme provider        | Default export |
| `MessageList`        | Virtualized scrolling container, auto-scroll logic | Internal       |
| `Message`            | Single message row (role-based alignment/styling)  | Internal       |
| `MessageContent`     | Markdown rendering via `react-markdown`            | Internal       |
| `MessageActions`     | Action buttons (copy, retry) with callbacks        | Internal       |
| `InputArea`          | Lexical editor, file staging, send logic           | Internal       |
| `FilePreviewBar`     | Thumbnails/chips for staged files before sending   | Internal       |
| `StreamingIndicator` | Animated typing/loading indicator                  | Internal       |
| `ThemeProvider`      | React context for theme object                     | Named export   |

All subcomponents are internal by default. Only `ChatBox` and `ThemeProvider` are public API. This keeps the surface area small and allows internal refactoring without breaking consumers.

---

## 3. Props API

### 3.1 ChatBox Props

```typescript
interface ChatBoxProps {
  /** Ordered list of messages to render. Parent owns this array. */
  messages: Message[];

  /** Called when the user submits a message (Enter key or send button). */
  onSend: (payload: SendPayload) => void;

  /** Called when the user clicks "retry" on a message. */
  onRetry?: (messageId: string) => void;

  /**
   * Called when the user attaches files.
   * Receives raw File objects. Upload logic is the parent's concern.
   * Called during staging (before send), not on submit.
   */
  onFilesAttached?: (files: File[]) => void;

  /**
   * Called when the user removes a staged file before sending.
   */
  onFileRemoved?: (file: File) => void;

  /**
   * Whether the assistant is currently streaming a response.
   * When true, shows a streaming indicator on the last assistant message
   * and disables the send button.
   */
  isStreaming?: boolean;

  /** Placeholder text for the input editor. Default: "Send a message..." */
  placeholder?: string;

  /** Theme overrides. Deep-merged with the default theme. */
  theme?: DeepPartial<ChatBoxTheme>;

  /** Maximum number of files that can be attached per message. Default: 10 */
  maxFiles?: number;

  /** Maximum file size in bytes. Default: 10MB (10_485_760) */
  maxFileSize?: number;

  /**
   * Accepted file types as MIME types or extensions.
   * Default: undefined (all types accepted)
   * Example: ["image/*", ".pdf", ".txt"]
   */
  acceptedFileTypes?: string[];

  /** Disable the input area entirely. Useful during error states. */
  disabled?: boolean;

  /** Custom class name applied to the root container. */
  className?: string;

  /**
   * Configure which actions appear on messages, by role.
   * Default: { user: ["copy"], assistant: ["copy", "retry"] }
   */
  messageActions?: {
    user?: MessageAction[];
    assistant?: MessageAction[];
  };
}
```

### 3.2 Core Types

```typescript
interface Message {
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

interface FileAttachment {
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

interface SendPayload {
  /** The plain-text content extracted from the Lexical editor. */
  text: string;

  /**
   * The markdown-formatted content from the Lexical editor.
   * Includes bold, italic, inline code, and code block formatting.
   */
  markdown: string;

  /**
   * Files staged for this message. These are the raw File objects.
   * The parent should upload them and add the resulting FileAttachments
   * to the Message object it adds to the messages array.
   */
  files: File[];
}

type MessageAction = "copy" | "retry";
```

---

## 4. Lexical Editor Configuration

### 4.1 Plugin Stack

| Plugin                   | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `RichTextPlugin`         | Base rich-text editing                    |
| `MarkdownShortcutPlugin` | Live markdown transformations (see below) |
| `HistoryPlugin`          | Undo/redo support                         |
| `OnChangePlugin`         | Surfaces editor state to the InputArea    |
| `ClearEditorPlugin`      | Programmatic editor clearing after send   |
| `AutoFocusPlugin`        | Focus editor on mount and after send      |

### 4.2 Supported Markdown Shortcuts

| Shortcut                  | Result        | Lexical Transformer                |
| ------------------------- | ------------- | ---------------------------------- |
| `**text**` or `__text__`  | **Bold**      | `BOLD_STAR`, `BOLD_UNDERSCORE`     |
| `*text*` or `_text_`      | _Italic_      | `ITALIC_STAR`, `ITALIC_UNDERSCORE` |
| `` `text` ``              | `Inline code` | `INLINE_CODE`                      |
| ` ``` ` (triple backtick) | Code block    | `CODE_BLOCK` (fenced)              |

No headings, lists, or block quotes in the input editor. The input is a chat composer, not a document editor.

### 4.3 Key Bindings

| Key Combo          | Behavior                            |
| ------------------ | ----------------------------------- |
| `Enter`            | Submit the message (calls `onSend`) |
| `Shift+Enter`      | Insert a newline                    |
| `Cmd/Ctrl+B`       | Toggle bold                         |
| `Cmd/Ctrl+I`       | Toggle italic                       |
| `Cmd/Ctrl+E`       | Toggle inline code                  |
| `Cmd/Ctrl+Z`       | Undo                                |
| `Cmd/Ctrl+Shift+Z` | Redo                                |

### 4.4 Editor Behavior

- The editor auto-grows vertically to a configurable maximum height (default: 200px), then scrolls internally.
- On submit, the editor extracts both plain text and markdown, includes staged files in the `SendPayload`, clears its content, removes all staged file previews, and re-focuses.
- The editor is disabled when `isStreaming` is true or `disabled` is true.
- Empty messages (whitespace-only, no files) cannot be submitted. The send button is visually disabled.

---

## 5. File Attachment System

### 5.1 Attachment Triggers

All three attachment vectors funnel into the same staging pipeline:

1. **Attach button**: Opens a native file picker dialog. Supports `acceptedFileTypes` filtering via the `accept` attribute.
2. **Drag-and-drop**: A drop zone covers the entire `ChatBox` area. On drag-enter, a visual overlay appears. On drop, files are staged.
3. **Clipboard paste**: `Ctrl/Cmd+V` with files on the clipboard stages them. Text paste is handled normally by Lexical.

### 5.2 Staging Flow

```
User attaches files
  -> Validate (size, type, count)
  -> Call onFilesAttached(files)
  -> Show in FilePreviewBar (below editor, above send button)
  -> User can remove individual files (calls onFileRemoved)
  -> On send, files are included in SendPayload
  -> FilePreviewBar clears
```

### 5.3 Validation

Validation runs client-side before staging. Rejected files trigger a transient inline error message (not an alert/modal).

| Rule                       | Default | Configurable Via    |
| -------------------------- | ------- | ------------------- |
| Max file size              | 10 MB   | `maxFileSize`       |
| Max file count per message | 10      | `maxFiles`          |
| Accepted types             | All     | `acceptedFileTypes` |

### 5.4 File Preview Chips

Staged files render as compact chips in the `FilePreviewBar`:

- **Images**: Small thumbnail (40x40) with the filename
- **Other files**: File-type icon + filename + human-readable size
- Each chip has a dismiss/remove button

Sent message attachments render similarly within the message bubble, but without the dismiss button and with a download/open action if a `url` is provided.

---

## 6. Message Rendering

### 6.1 Layout

Messages render in a vertical stack within a scrollable container.

- **User messages**: Right-aligned with a distinct background color (theme-controlled).
- **Assistant messages**: Left-aligned with a different background color.
- Maximum message content width: 80% of the container width (prevents full-width text on large screens).
- Messages include a subtle role indicator (e.g., "You" / "Assistant") above the content bubble. This label is configurable via the theme.

### 6.2 Markdown Rendering

Assistant messages (and user messages) render their `content` string through `react-markdown`. The rendering pipeline:

```
message.content (markdown string)
  -> react-markdown
  -> Custom component overrides for:
     - code blocks (with syntax highlighting via theme colors, no runtime dependency)
     - inline code
     - links (open in new tab, rel="noopener noreferrer")
     - paragraphs, strong, em (styled via theme)
```

`react-markdown` is configured with `remarkGfm` for tables and strikethrough support.

**Security**: `react-markdown` does not use `dangerouslySetInnerHTML`. It parses to an AST and renders React elements. No sanitization library is required, but raw HTML in markdown is disabled (`allowedElements` or `rehype-raw` is NOT included).

### 6.3 Streaming Indicator

When `isStreaming` is `true`:

- A pulsing dot animation appears after the last assistant message's current content.
- If the last assistant message's `content` is empty (response hasn't started), the indicator renders as a standalone "thinking" state.
- The indicator is purely visual and CSS-driven (no JS timers). Uses a `@keyframes` animation.

### 6.4 Message Actions

Actions render on hover (desktop) or on tap (mobile) as a small floating toolbar at the top-right corner of the message bubble.

| Action    | Behavior                                                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Copy**  | Copies the message's markdown `content` to the clipboard. Shows a brief "Copied!" tooltip.                                                       |
| **Retry** | Calls `onRetry(messageId)`. Only available on assistant messages by default. The parent decides what "retry" means (re-send, re-generate, etc.). |

Actions are configurable per role via the `messageActions` prop.

---

## 7. Scrolling Behavior

### 7.1 Auto-scroll

The message list uses a "sticky scroll" strategy:

1. If the user is scrolled to the bottom (within a 50px threshold), new messages and streaming content updates automatically scroll the container to the bottom.
2. If the user has scrolled up (reading history), auto-scroll is suspended. New messages do NOT yank the scroll position.
3. When auto-scroll is suspended, a "scroll to bottom" floating button appears at the bottom of the message list. Clicking it scrolls to the bottom and re-enables auto-scroll.

### 7.2 Smooth Scrolling

- Auto-scroll uses `scrollTo({ behavior: 'smooth' })` for content updates.
- Initial load and "scroll to bottom" button use instant scroll (no animation) to avoid a slow crawl through long histories.
- Streaming content updates use `requestAnimationFrame`-batched scrolls to avoid excessive reflows.

### 7.3 Performance

- **Rendering**: Messages are rendered as a flat list. For v1, no virtualization. The component should perform well for conversations up to ~500 messages based on standard React list rendering.
- **Future virtualization hook**: The `MessageList` component is structured so that a virtualization layer (e.g., `react-window` or `@tanstack/virtual`) can be dropped in later without changing the public API. The key constraint: message heights are dynamic (variable-length content, attachments), so any future virtualizer must support dynamic measurement.
- **Streaming re-renders**: When `isStreaming` is true and the last message's content updates frequently (token-by-token), only the last `Message` component should re-render. Other messages are memoized via `React.memo` with an identity check on their `Message` object.

---

## 8. Theming

### 8.1 Theme Object Shape

```typescript
interface ChatBoxTheme {
  colors: {
    /** Root background. */
    background: string;
    /** Default text color. */
    text: string;
    /** Muted/secondary text. */
    textSecondary: string;
    /** User message bubble background. */
    userBubble: string;
    /** User message bubble text. */
    userBubbleText: string;
    /** Assistant message bubble background. */
    assistantBubble: string;
    /** Assistant message bubble text. */
    assistantBubbleText: string;
    /** Input area background. */
    inputBackground: string;
    /** Input area border. */
    inputBorder: string;
    /** Input area border when focused. */
    inputBorderFocus: string;
    /** Primary accent (send button, links, scroll-to-bottom). */
    accent: string;
    /** Error state color. */
    error: string;
    /** Divider/separator lines. */
    border: string;
    /** Code block background. */
    codeBackground: string;
    /** Code block text. */
    codeText: string;
  };
  typography: {
    /** Base font family. */
    fontFamily: string;
    /** Base font size in px. */
    fontSize: number;
    /** Code/monospace font family. */
    codeFontFamily: string;
    /** Message content line height. */
    lineHeight: number;
  };
  spacing: {
    /** Padding inside message bubbles. */
    messagePadding: string;
    /** Vertical gap between messages. */
    messageGap: string;
    /** Padding around the input area. */
    inputPadding: string;
    /** Border radius for message bubbles. */
    bubbleRadius: string;
    /** Border radius for the input area. */
    inputRadius: string;
  };
  labels: {
    /** Label shown above user messages. Default: "You" */
    user: string;
    /** Label shown above assistant messages. Default: "Assistant" */
    assistant: string;
    /** Input placeholder. Overridden by the placeholder prop. */
    placeholder: string;
  };
}
```

### 8.2 Theme Behavior

- The `theme` prop is deep-merged with a sensible default theme (light, neutral palette).
- The merged theme is provided via React context (`ThemeProvider`). All subcomponents consume it via a `useTheme()` hook.
- Theme values are applied as inline styles or via a `style` object on a root-level wrapper that sets CSS custom properties. This avoids any dependency on a CSS-in-JS runtime.

### 8.3 Default Theme

The default theme targets a clean, light-mode appearance:

- White background, near-black text
- Light gray assistant bubbles, soft blue user bubbles
- System font stack for body, monospace stack for code
- 14px base font size, 1.5 line height
- 8px message gap, 12px bubble padding, 12px border radius

A dark-mode preset is NOT included in v1 but the theme structure supports it trivially.

---

## 9. Accessibility

### 9.1 ARIA Structure

- The root `ChatBox` has `role="region"` and `aria-label="Chat"`.
- The `MessageList` has `role="log"` and `aria-live="polite"` so screen readers announce new messages without interrupting.
- Each `Message` has `role="article"` with `aria-label` indicating the role and timestamp (e.g., "Assistant message, 2:30 PM").
- The `StreamingIndicator` has `aria-label="Assistant is typing"` and `role="status"`.

### 9.2 Keyboard Navigation

- `Tab` moves focus through: message list, input editor, attach button, send button.
- Within the message list, `Arrow Up/Down` navigates between messages.
- Message actions are keyboard-accessible via `Tab` when a message is focused.
- `Escape` while in the editor blurs it and returns focus to the message list.

### 9.3 Screen Reader Considerations

- New messages are announced via the `aria-live` region. Streaming updates are debounced (announced when streaming completes, not per-token).
- File attachment events are announced: "File attached: report.pdf" / "File removed: report.pdf".
- Validation errors are announced via `role="alert"`.

---

## 10. Dependency Summary

| Package              | Purpose                             | Required   |
| -------------------- | ----------------------------------- | ---------- |
| `react`, `react-dom` | Peer dependency                     | Yes (peer) |
| `lexical`            | Editor core                         | Yes        |
| `@lexical/react`     | React bindings for Lexical          | Yes        |
| `@lexical/markdown`  | Markdown shortcut transformers      | Yes        |
| `@lexical/rich-text` | Rich text support                   | Yes        |
| `@lexical/code`      | Code block node support             | Yes        |
| `@lexical/history`   | Undo/redo                           | Yes        |
| `react-markdown`     | Markdown rendering for messages     | Yes        |
| `remark-gfm`         | GFM support (tables, strikethrough) | Yes        |

No CSS framework, animation library, or state management library is required. Total added dependency weight (excluding React) should be under 80KB gzipped.

---

## 11. File Structure

```
src/
  components/
    ChatBox/
      ChatBox.tsx              # Root component, layout, context wiring
      ChatBox.types.ts         # All public TypeScript interfaces
      index.ts                 # Public exports (ChatBox, ThemeProvider, types)

      MessageList/
        MessageList.tsx        # Scrollable container, auto-scroll logic
        useAutoScroll.ts       # Scroll position tracking hook

      Message/
        Message.tsx            # Single message row
        MessageContent.tsx     # react-markdown rendering
        MessageActions.tsx     # Copy/retry action toolbar
        FileAttachmentList.tsx # Attachment chips within a sent message
        StreamingIndicator.tsx # Pulsing dots animation

      InputArea/
        InputArea.tsx          # Composer container
        LexicalEditor.tsx      # Lexical setup, plugins, key bindings
        FilePreviewBar.tsx     # Staged file chips before send
        SendButton.tsx         # Submit button
        AttachButton.tsx       # File picker trigger
        useFileStaging.ts      # File validation, staging state

      Theme/
        ThemeProvider.tsx       # React context provider
        defaultTheme.ts        # Default theme values
        mergeTheme.ts          # Deep merge utility
        useTheme.ts            # Consumer hook
```

---

## 12. Future Considerations (Out of Scope for v1)

These are explicitly deferred but the architecture should not preclude them:

- **Message virtualization**: Swap `MessageList` internals with `@tanstack/virtual` for 1000+ message histories.
- **Dark mode preset**: Ship a `darkTheme` export alongside the default.
- **Edit sent messages**: Add an "edit" action that re-populates the Lexical editor.
- **Delete messages**: Add a "delete" action with confirmation.
- **Slash commands**: Extend Lexical with a custom slash-command plugin.
- **@-mentions**: Extend Lexical with a mention/typeahead plugin.
- **Syntax highlighting in code blocks**: Add `rehype-highlight` or Prism integration for rendered code.
- **Message grouping**: Collapse consecutive same-role messages visually.
- **Read receipts / status indicators**: Per-message delivery status beyond "sending" and "error".
- **Image lightbox**: Click-to-expand for image attachments.
- **Standalone npm extraction**: Move to its own repo with a build pipeline (Vite library mode or tsup), peer dependency declarations, and a README with usage examples.

---

## 13. Usage Example

```tsx
import { ChatBox } from "./components/ChatBox";
import type { Message, SendPayload } from "./components/ChatBox/ChatBox.types";

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSend = async (payload: SendPayload) => {
    // Add user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: payload.markdown,
      attachments: [], // parent uploads files and resolves these
    };
    setMessages((prev) => [...prev, userMessage]);

    // Add placeholder assistant message
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setIsStreaming(true);

    // Stream from your LLM
    for await (const chunk of callYourLLM(payload.markdown)) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: m.content + chunk } : m,
        ),
      );
    }

    setIsStreaming(false);
  };

  const handleRetry = (messageId: string) => {
    // Re-generate the assistant message
  };

  return (
    <div style={{ height: "100vh" }}>
      <ChatBox
        messages={messages}
        onSend={handleSend}
        onRetry={handleRetry}
        isStreaming={isStreaming}
        theme={{
          colors: { accent: "#6366f1" },
          labels: { assistant: "AI" },
        }}
      />
    </div>
  );
}
```
