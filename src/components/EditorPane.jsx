import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { less } from "@codemirror/lang-less";
import { html } from "@codemirror/lang-html";
import { monokai } from "@uiw/codemirror-theme-monokai";
import { TAB } from "../designer/designerState";
import { checkIcon, copyIcon } from "../icons";
import TabList from "./TabList";
import { BTN_STYLE_GLASS, CARD_STYLE } from "./styles";

const EDITOR_TABS = [
  { id: TAB.FRONT, label: "Front HTML" },
  { id: TAB.BACK, label: "Back HTML" },
  { id: TAB.CSS, label: "CSS" },
];
const LABELS = Object.fromEntries(EDITOR_TABS.map((t) => [t.id, t.label]));

/**
 * The code editor with its tabs and copy button.
 * @param {{
 *   activeTab: string, onTabChange: (tab: string) => void,
 *   editor: { version: number, text: string }, onChange: (text: string) => void, onBlur: () => void,
 *   copied: boolean, onCopy: () => void, collapsed: boolean,
 * }} props
 */
export default function EditorPane({ activeTab, onTabChange, editor, onChange, onBlur, copied, onCopy, collapsed }) {
  // Kept identical between renders: a new array makes CodeMirror reconfigure.
  const extensions = useMemo(
    () => [
      activeTab === TAB.CSS ? less() : html(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": `${LABELS[activeTab]} editor` }),
    ],
    [activeTab]
  );

  return (
    <div className={`editor w-100 w-50-ns flex flex-column w-animate pr1 overflow-x-hidden${collapsed ? " w0-ns-strong" : ""}`}>
      <TabList className="tabs" label="Editor" tabs={EDITOR_TABS} selected={activeTab} onSelect={onTabChange} />
      <div className={`relative w-100 h-100 overflow-y-hidden ${CARD_STYLE}`}>
        <button
          onClick={onCopy}
          title={copied ? "Copied!" : "Copy"}
          className={`absolute db top-0 right-0 z-999 mt3 mr3 ${BTN_STYLE_GLASS}`}
        >
          <span className="relative shift-up-right">{copied ? checkIcon : copyIcon}</span>
        </button>
        <section className="w-100 ma0 relative bg-monokai h-100 overflow-y-scroll">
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
        </section>
      </div>
    </div>
  );
}
