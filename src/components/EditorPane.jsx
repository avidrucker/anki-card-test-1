import { Component, lazy, Suspense } from "react";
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

// The editor's code is a separate file, requested when this pane first
// renders. Until it arrives the pane shows its frame and an empty panel of
// the same size, so nothing on the page moves.
const CodeEditor = lazy(() => import("./CodeEditor"));

/**
 * Catches a failed load of the editor's file (offline, or the file replaced
 * by a deploy) so that only this panel fails, not the whole app, and offers
 * to try again.
 *
 * Retry reloads the page rather than importing the file again. After a
 * deploy the old file is gone and only a fresh page knows the new file's
 * name; and browsers differ in whether they request a failed module again
 * (Playwright's Chromium in CI didn't). The session is saved on every change
 * (src/designer/session.js), so a reload loses nothing.
 */
class EditorLoadBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  retry = () => window.location.reload();

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="pa3 near-white">
        <p className="mt0">The editor couldn&apos;t load. Check your connection, then try again.</p>
        <button type="button" onClick={this.retry} className={BTN_STYLE_GLASS}>
          Retry
        </button>
      </div>
    );
  }
}

/**
 * The code editor with its tabs and copy button.
 * @param {{
 *   activeTab: string, onTabChange: (tab: string) => void,
 *   editor: { version: number, text: string }, onChange: (text: string) => void, onBlur: () => void,
 *   copied: boolean, onCopy: () => void, collapsed: boolean,
 * }} props
 */
export default function EditorPane({ activeTab, onTabChange, editor, onChange, onBlur, copied, onCopy, collapsed }) {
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
          <EditorLoadBoundary>
            <Suspense fallback={<div className="h-100" role="status" aria-label="Loading editor" aria-busy="true" />}>
              <CodeEditor
                language={activeTab === TAB.CSS ? "css" : "html"}
                label={LABELS[activeTab]}
                editor={editor}
                onChange={onChange}
                onBlur={onBlur}
              />
            </Suspense>
          </EditorLoadBoundary>
        </section>
      </div>
    </div>
  );
}
