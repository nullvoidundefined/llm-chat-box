import { useEffect, useCallback, useRef } from "react";
import {
  LexicalComposer,
  type InitialConfigType,
} from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ClearEditorPlugin } from "@lexical/react/LexicalClearEditorPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $convertToMarkdownString,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  INLINE_CODE,
  CODE,
} from "@lexical/markdown";
import {
  $getRoot,
  $createParagraphNode,
  CLEAR_EDITOR_COMMAND,
  KEY_ENTER_COMMAND,
  COMMAND_PRIORITY_HIGH,
  type EditorState,
  type LexicalEditor as LexicalEditorType,
} from "lexical";
import { CodeNode } from "@lexical/code";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListNode, ListItemNode } from "@lexical/list";
import { LinkNode } from "@lexical/link";
import { useTheme } from "../Theme/useTheme";

const TRANSFORMERS = [
  BOLD_STAR,
  BOLD_UNDERSCORE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  INLINE_CODE,
  CODE,
];

interface SubmitPluginProps {
  onSubmit: () => void;
  disabled: boolean;
}

function SubmitPlugin({ onSubmit, disabled }: SubmitPluginProps) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event: KeyboardEvent | null) => {
        if (!event || event.shiftKey || disabled) return false;
        event.preventDefault();
        onSubmit();
        return true;
      },
      COMMAND_PRIORITY_HIGH
    );
  }, [editor, onSubmit, disabled]);

  return null;
}

interface AutoFocusPluginProps {
  triggerKey: number;
}

function AutoFocusPlugin({ triggerKey }: AutoFocusPluginProps) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editor.focus();
  }, [editor, triggerKey]);
  return null;
}

interface ClearTriggerPluginProps {
  triggerKey: number;
}

function ClearTriggerPlugin({ triggerKey }: ClearTriggerPluginProps) {
  const [editor] = useLexicalComposerContext();
  const prevKey = useRef(triggerKey);

  useEffect(() => {
    if (triggerKey !== prevKey.current) {
      prevKey.current = triggerKey;
      editor.dispatchCommand(CLEAR_EDITOR_COMMAND, undefined);
      // After clearing, ensure a clean paragraph
      editor.update(() => {
        const root = $getRoot();
        if (root.getChildrenSize() === 0) {
          root.append($createParagraphNode());
        }
      });
    }
  }, [editor, triggerKey]);

  return null;
}

interface StateExtractorPluginProps {
  onChange: (text: string, markdown: string) => void;
}

function StateExtractorPlugin({ onChange }: StateExtractorPluginProps) {
  const handleChange = useCallback(
    (editorState: EditorState, _editor: LexicalEditorType) => {
      editorState.read(() => {
        const root = $getRoot();
        const text = root.getTextContent();
        const markdown = $convertToMarkdownString(TRANSFORMERS);
        onChange(text, markdown);
      });
    },
    [onChange]
  );

  return <OnChangePlugin onChange={handleChange} />;
}

interface LexicalEditorProps {
  placeholder: string;
  disabled: boolean;
  clearKey: number;
  onStateChange: (text: string, markdown: string) => void;
  onSubmit: () => void;
}

export function LexicalEditor({
  placeholder,
  disabled,
  clearKey,
  onStateChange,
  onSubmit,
}: LexicalEditorProps) {
  const theme = useTheme();

  const initialConfig: InitialConfigType = {
    namespace: "ChatBoxEditor",
    nodes: [CodeNode, HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode],
    onError: (error: Error) => {
      console.error("Lexical error:", error);
    },
  };

  const editorStyle: React.CSSProperties = {
    outline: "none",
    minHeight: "24px",
    maxHeight: "200px",
    overflowY: "auto",
    fontFamily: theme.typography.fontFamily,
    fontSize: `${theme.typography.fontSize}px`,
    lineHeight: theme.typography.lineHeight,
    color: theme.colors.text,
    caretColor: theme.colors.accent,
    wordBreak: "break-word",
  };

  const placeholderStyle: React.CSSProperties = {
    position: "absolute",
    top: 0,
    left: 0,
    color: theme.colors.textSecondary,
    pointerEvents: "none",
    fontFamily: theme.typography.fontFamily,
    fontSize: `${theme.typography.fontSize}px`,
    lineHeight: theme.typography.lineHeight,
    userSelect: "none",
  };

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div style={{ position: "relative", flex: 1 }}>
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              aria-label="Message input"
              aria-multiline="true"
              aria-disabled={disabled}
              style={editorStyle}
            />
          }
          placeholder={<div style={placeholderStyle}>{placeholder}</div>}
          ErrorBoundary={LexicalErrorBoundary}
        />
      </div>
      <HistoryPlugin />
      <ClearEditorPlugin />
      <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
      <StateExtractorPlugin onChange={onStateChange} />
      <SubmitPlugin onSubmit={onSubmit} disabled={disabled} />
      <AutoFocusPlugin triggerKey={clearKey} />
      <ClearTriggerPlugin triggerKey={clearKey} />
    </LexicalComposer>
  );
}
