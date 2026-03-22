import { useState, useCallback, useRef } from "react";
import { useTheme } from "../Theme/useTheme";
import { LexicalEditor } from "./LexicalEditor";
import { FilePreviewBar } from "./FilePreviewBar";
import { SendButton } from "./SendButton";
import { AttachButton } from "./AttachButton";
import { useFileStaging } from "./useFileStaging";
import type { SendPayload } from "../ChatBox.types";

interface InputAreaProps {
  onSend: (payload: SendPayload) => void;
  onFilesAttached?: (files: File[]) => void;
  onFileRemoved?: (file: File) => void;
  isStreaming: boolean;
  disabled: boolean;
  placeholder: string;
  maxFiles: number;
  maxFileSize: number;
  acceptedFileTypes?: string[];
}

export function InputArea({
  onSend,
  onFilesAttached,
  onFileRemoved,
  isStreaming,
  disabled,
  placeholder,
  maxFiles,
  maxFileSize,
  acceptedFileTypes,
}: InputAreaProps) {
  const theme = useTheme();
  const [text, setText] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [clearKey, setClearKey] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const { stagedFiles, error, addFiles, removeFile, clearStaged } =
    useFileStaging({
      maxFiles,
      maxFileSize,
      acceptedFileTypes,
      onFilesAttached,
      onFileRemoved,
    });

  const handleStateChange = useCallback((t: string, md: string) => {
    setText(t);
    setMarkdown(md);
  }, []);

  const inputDisabled = isStreaming || disabled;
  const canSend = !inputDisabled && (text.trim().length > 0 || stagedFiles.length > 0);

  const handleSubmit = useCallback(() => {
    if (!canSend) return;
    onSend({ text: text.trim(), markdown, files: stagedFiles });
    clearStaged();
    setClearKey((k) => k + 1);
  }, [canSend, onSend, text, markdown, stagedFiles, clearStaged]);

  // Drag-and-drop handling
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length) addFiles(files);
    },
    [addFiles]
  );

  // Clipboard paste for files
  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const files = Array.from(e.clipboardData.files);
      if (files.length) {
        e.preventDefault();
        addFiles(files);
      }
    },
    [addFiles]
  );

  const borderColor = isFocused
    ? theme.colors.inputBorderFocus
    : theme.colors.inputBorder;

  return (
    <div
      style={{
        borderTop: `1px solid ${theme.colors.border}`,
        background: theme.colors.background,
        position: "relative",
      }}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `${theme.colors.accent}18`,
            border: `2px dashed ${theme.colors.accent}`,
            borderRadius: theme.spacing.inputRadius,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 20,
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              color: theme.colors.accent,
              fontFamily: theme.typography.fontFamily,
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            Drop files to attach
          </span>
        </div>
      )}

      <FilePreviewBar files={stagedFiles} onRemove={removeFile} />

      {error && (
        <div
          role="alert"
          style={{
            fontSize: "12px",
            color: theme.colors.error,
            padding: "4px 16px",
            background: `${theme.colors.error}10`,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "8px",
          padding: theme.spacing.inputPadding,
        }}
        onPaste={handlePaste}
      >
        <div
          style={{
            flex: 1,
            border: `1.5px solid ${borderColor}`,
            borderRadius: theme.spacing.inputRadius,
            padding: "8px 12px",
            background: theme.colors.inputBackground,
            transition: "border-color 0.15s",
            cursor: inputDisabled ? "not-allowed" : "text",
            opacity: inputDisabled ? 0.6 : 1,
            display: "flex",
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        >
          <LexicalEditor
            placeholder={placeholder}
            disabled={inputDisabled}
            clearKey={clearKey}
            onStateChange={handleStateChange}
            onSubmit={handleSubmit}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <AttachButton
            disabled={inputDisabled}
            acceptedFileTypes={acceptedFileTypes}
            onFiles={addFiles}
          />
          <SendButton disabled={!canSend} onClick={handleSubmit} />
        </div>
      </div>
    </div>
  );
}
