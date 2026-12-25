// CodeMirror and its language support. Loaded on demand by EditorPane
// (React.lazy), so none of it is in the app's main JavaScript file: the
// preview can render before the editor's code has downloaded.
// scripts/check-bundle-size.mjs fails the build if CodeMirror ends up in the
// main file again.
import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { less } from "@codemirror/lang-less";
import { html } from "@codemirror/lang-html";
import { monokai } from "@uiw/codemirror-theme-monokai";

/**
 * @param {{ language: "css" | "html", label: string, editor: { version: number, text: string },
 *   onChange: (text: string) => void, onBlur: () => void }} props
 */
export default function CodeEditor({ language, label, editor, onChange, onBlur }) {
  // Kept identical between renders: a new array makes CodeMirror reconfigure.
  const extensions = useMemo(
    () => [
      language === "css" ? less() : html(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": `${label} editor` }),
    ],
    [language, label]
  );

  return (
    <CodeMirror
      // Remounted only for app-driven text changes; see state.editor.
      key={editor.version}
      onBlur={onBlur}
      value={editor.text}
      height="100%"
      extensions={extensions}
      theme={monokai}
      onChange={onChange}
    />
  );
}
