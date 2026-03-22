import { ThemeProvider } from "./Theme/ThemeProvider";
import { mergeTheme } from "./Theme/mergeTheme";
import { MessageList } from "./MessageList/MessageList";
import { InputArea } from "./InputArea/InputArea";
import type { ChatBoxProps } from "./ChatBox.types";

export function ChatBox({
  messages,
  onSend,
  onRetry,
  onFilesAttached,
  onFileRemoved,
  isStreaming = false,
  placeholder,
  theme: themeProp,
  maxFiles = 10,
  maxFileSize = 10_485_760,
  acceptedFileTypes,
  disabled = false,
  className,
  messageActions,
}: ChatBoxProps) {
  const theme = mergeTheme(themeProp);
  const resolvedPlaceholder = placeholder ?? theme.labels.placeholder;

  return (
    <ThemeProvider theme={theme}>
      <div
        role="region"
        aria-label="Chat"
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: theme.colors.background,
          fontFamily: theme.typography.fontFamily,
          fontSize: `${theme.typography.fontSize}px`,
          color: theme.colors.text,
          overflow: "hidden",
        }}
      >
        <MessageList
          messages={messages}
          isStreaming={isStreaming}
          onRetry={onRetry}
          messageActions={messageActions}
        />
        <InputArea
          onSend={onSend}
          onFilesAttached={onFilesAttached}
          onFileRemoved={onFileRemoved}
          isStreaming={isStreaming}
          disabled={disabled}
          placeholder={resolvedPlaceholder}
          maxFiles={maxFiles}
          maxFileSize={maxFileSize}
          acceptedFileTypes={acceptedFileTypes}
        />
      </div>
    </ThemeProvider>
  );
}
