# LLM Chat Box

A controlled, reusable React chat component powered by Meta's Lexical editor, demoed with Anthropic's Claude API.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

> If you get an `EPERM` error about root-owned npm cache files, run:
> ```bash
> sudo chown -R $(whoami) ~/.npm
> ```
> Then re-run `npm install`.

### 2. Start the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Enter your Anthropic API key

When the app loads, you'll be prompted for an Anthropic API key. It is stored only in `sessionStorage` (cleared when you close the tab) and sent exclusively to Anthropic's API — it never touches any other server.

Get a key at [console.anthropic.com](https://console.anthropic.com).

---

## Project Structure

```
src/
  components/
    ChatBox/
      ChatBox.tsx              # Root component — layout + context wiring
      ChatBox.types.ts         # All public TypeScript interfaces
      index.ts                 # Public exports

      MessageList/
        MessageList.tsx        # Scrollable container with auto-scroll logic
        useAutoScroll.ts       # Scroll position tracking hook

      Message/
        Message.tsx            # Single message row (memoized)
        MessageContent.tsx     # react-markdown rendering
        MessageActions.tsx     # Copy / retry toolbar
        FileAttachmentList.tsx # Attachment chips inside a sent message
        StreamingIndicator.tsx # Pulsing dots animation

      InputArea/
        InputArea.tsx          # Composer container + drag-and-drop
        LexicalEditor.tsx      # Lexical editor, plugins, key bindings
        FilePreviewBar.tsx     # Staged file chips (before send)
        SendButton.tsx
        AttachButton.tsx
        useFileStaging.ts      # File validation + staging state

      Theme/
        ThemeProvider.tsx      # React context provider
        defaultTheme.ts        # Default light theme values
        mergeTheme.ts          # Deep merge utility
        useTheme.ts            # Consumer hook

  App.tsx                      # Demo app with Anthropic integration
  main.tsx
```

---

## ChatBox Component API

### Basic usage

```tsx
import { ChatBox } from "./components/ChatBox";
import type { Message, SendPayload } from "./components/ChatBox";

function MyApp() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSend = async (payload: SendPayload) => {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: payload.markdown,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);

    // Add assistant placeholder
    const assistantId = crypto.randomUUID();
    setMessages(prev => [...prev, { id: assistantId, role: "assistant", content: "" }]);
    setIsStreaming(true);

    // Stream from your LLM
    for await (const chunk of yourLLM(payload.markdown)) {
      setMessages(prev =>
        prev.map(m => m.id === assistantId ? { ...m, content: m.content + chunk } : m)
      );
    }
    setIsStreaming(false);
  };

  return (
    <div style={{ height: "100vh" }}>
      <ChatBox
        messages={messages}
        onSend={handleSend}
        isStreaming={isStreaming}
      />
    </div>
  );
}
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `messages` | `Message[]` | required | Ordered list of messages to render. Parent owns this array. |
| `onSend` | `(payload: SendPayload) => void` | required | Called when the user submits (Enter or send button). |
| `onRetry` | `(messageId: string) => void` | — | Called when user clicks retry on a message. |
| `onFilesAttached` | `(files: File[]) => void` | — | Called when files are staged (before send). |
| `onFileRemoved` | `(file: File) => void` | — | Called when a staged file is removed. |
| `isStreaming` | `boolean` | `false` | Shows streaming indicator; disables input. |
| `placeholder` | `string` | `"Send a message..."` | Input placeholder text. |
| `theme` | `DeepPartial<ChatBoxTheme>` | — | Theme overrides, deep-merged with the default. |
| `maxFiles` | `number` | `10` | Max files per message. |
| `maxFileSize` | `number` | `10485760` | Max file size in bytes (default 10 MB). |
| `acceptedFileTypes` | `string[]` | all | MIME types or extensions, e.g. `["image/*", ".pdf"]`. |
| `disabled` | `boolean` | `false` | Disables the input area entirely. |
| `className` | `string` | — | Extra class on the root container. |
| `messageActions` | `{ user?: MessageAction[]; assistant?: MessageAction[] }` | — | Configure which actions appear per role. |

### Message type

```ts
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;           // markdown string
  attachments?: FileAttachment[];
  timestamp?: string;        // ISO 8601
  status?: "sending" | "error" | "complete";  // default: "complete"
}
```

### SendPayload type

```ts
interface SendPayload {
  text: string;      // plain text extracted from the editor
  markdown: string;  // markdown-formatted content (bold, italic, code, etc.)
  files: File[];     // staged raw File objects
}
```

### Theming

```tsx
<ChatBox
  theme={{
    colors: {
      accent: "#6366f1",
      userBubble: "#ede9fe",
      userBubbleText: "#3b0764",
    },
    labels: {
      assistant: "AI",
      user: "Me",
    },
    spacing: {
      bubbleRadius: "16px",
    },
  }}
  messages={messages}
  onSend={handleSend}
/>
```

All theme keys are optional — any values you provide are merged with the defaults.

---

## Editor Features

- **Rich text**: `**bold**`, `*italic*`, `` `inline code` ``, ` ``` ` code blocks
- **Key bindings**:
  - `Enter` → send message
  - `Shift+Enter` → newline
  - `Cmd/Ctrl+B` → bold, `Cmd/Ctrl+I` → italic, `Cmd/Ctrl+E` → inline code
  - `Cmd/Ctrl+Z` / `Cmd/Ctrl+Shift+Z` → undo / redo
- **File attachment**: attach button, drag-and-drop onto the chat area, or paste from clipboard
- **Auto-grow**: editor expands up to 200px then scrolls internally

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build (outputs to `dist/`) |
| `npm run preview` | Preview the production build locally |

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `lexical` + `@lexical/*` | Rich-text editor engine |
| `react-markdown` + `remark-gfm` | Markdown rendering in message bubbles |
| `@anthropic-ai/sdk` | Anthropic Claude API client (demo app only) |
