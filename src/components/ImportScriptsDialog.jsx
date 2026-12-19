import Modal from "./Modal";
import { summarizeFindings } from "../designer/activeContent";

const SECONDARY = "ph3 pv2 mr2 mb2 bg-transparent white ba b--gray br2 pointer";

/**
 * Asks how to load an imported design that contains scripts.
 * @param {{ design: { name: string }, findings: string[], onCancel: () => void,
 *           onLoadWithout: () => void, onLoadWith: () => void }} props
 */
export default function ImportScriptsDialog({ design, findings, onCancel, onLoadWithout, onLoadWith }) {
  return (
    <Modal titleId="import-title" onClose={onCancel} initialFocus="[data-default]">
      <h2 id="import-title" className="mt0 mb3 f4">This design contains scripts</h2>
      <p className="mt0 mb2">
        <strong>{design.name}</strong> has code that runs in the preview, with the same
        access as the designer itself, including your saved work in this browser:
      </p>
      <ul className="mt0 mb3 f6 code" aria-label="Scripts found">
        {summarizeFindings(findings).map((f) => <li key={f}>{f}</li>)}
      </ul>
      <p className="mt0 mb3">
        Built-in designs use scripts like these for replay buttons and fallback images. Only load
        scripts from a design you trust. Without them, those buttons and fallbacks stop working.
      </p>
      <div className="flex flex-wrap justify-end">
        <button data-default className={SECONDARY} onClick={onCancel}>Cancel</button>
        <button className={SECONDARY} onClick={onLoadWithout}>Load without scripts</button>
        <button className="ph3 pv2 mb2 bg-light-blue near-black ba b--light-blue br2 pointer" onClick={onLoadWith}>
          Load with scripts
        </button>
      </div>
    </Modal>
  );
}
