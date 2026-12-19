import { useEffect, useRef, useState } from "react";
import { formatDesignName } from "../cardUtils";
import { eyeIcon, eyeSlashIcon } from "../icons";
import { BTN_STYLE_GLASS, BTN_STYLE_TOGGLE, NARROW_BTN_STYLE } from "./styles";

/**
 * Title, design name, card navigation, design picker, Import/Export, About.
 * @param {{
 *   designName: string | null, onRename: (name: string) => void,
 *   editorCollapsed: boolean, onToggleEditor: () => void,
 *   cardIndex: number, onPreviousCard: () => void, onNextCard: () => void,
 *   designFiles: string[], onSelectDesign: (name: string) => void,
 *   onImport: () => void, onExport: () => void,
 *   onAbout: () => void, aboutButtonRef: React.RefObject<HTMLButtonElement>,
 * }} props
 */
export default function Header({
  designName, onRename, editorCollapsed, onToggleEditor, cardIndex, onPreviousCard, onNextCard,
  designFiles, onSelectDesign, onImport, onExport, onAbout, aboutButtonRef,
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const nameInputRef = useRef(null);

  useEffect(() => {
    if (editingName) nameInputRef.current?.focus();
  }, [editingName]);

  const startEditingName = () => {
    setNameDraft(designName ?? "");
    setEditingName(true);
  };
  const finishEditingName = () => {
    onRename(nameDraft);
    setEditingName(false);
  };

  return (
    <header className="flex flex-column flex-row-ns justify-between items-center pb2">
      <div className="header-left-side w-100 flex flex-column items-center-ns flex-row-ns">
        <h1 className="ma0 pv2 ph2 dib w-100 tc tl-ns">
          <a className="link white f2" href="https://avidrucker.github.io/anki-card-test-1/">
            Card Designer
          </a>
        </h1>
        {editingName ? (
          <input
            ref={nameInputRef}
            type="text"
            className="white bg-dark-gray pv1 ph2 ma0 f3 w-100 tc tl-ns"
            placeholder="Design name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={finishEditingName}
            onKeyDown={(e) => {
              if (e.key === "Enter") finishEditingName();
            }}
          />
        ) : (
          <h2
            title="Click here to name your design"
            className="ma0 pv1 ph2 dib pointer f3 ba w-100 tc tl-ns b--white bg-dark-gray"
            onClick={startEditingName}
          >
            {designName ?? ""}
          </h2>
        )}
      </div>
      <div className="header-right-side w-100 ph2 flex flex-column-reverse flex-row-l">
        <div className="card-navigation pr2-l dib ml-auto mr-auto mr0-ns mt2 mt1-m mt0-l mr2 flex items-center">
          <button
            title={editorCollapsed ? "Show Editor" : "Hide Editor"}
            className={`${BTN_STYLE_TOGGLE} relative`}
            onClick={onToggleEditor}
          >
            <span className="relative flex flex-column justify-center items-center">
              {editorCollapsed ? eyeSlashIcon : eyeIcon}
            </span>
          </button>
          <button className={NARROW_BTN_STYLE} title="Previous" onClick={onPreviousCard}>
            &lt;
          </button>
          <p className="ma0 ml1 prevent-select w3 f5 tc">{`Data ${cardIndex + 1}`}</p>
          <button className={NARROW_BTN_STYLE} title="Next" onClick={onNextCard}>
            &gt;
          </button>
        </div>

        <select
          className="ph2 pv2 ml-auto-m dib bg-dark-gray white"
          aria-label="Design"
          onChange={(e) => onSelectDesign(e.target.value)}
          value={designName ?? ""}
        >
          <option value="">Select a Design</option>
          {designFiles.map((file) => (
            <option key={file} value={formatDesignName(file)}>
              {formatDesignName(file)}
            </option>
          ))}
        </select>
        <div className="ml-auto mr-auto mr0-ns dib ml0-l pl1 mb2 mb1-m mb0-l mt2 mt1-m mt0-l flex items-center">
          <button title="Load Design" onClick={onImport} className={NARROW_BTN_STYLE}>
            Import
          </button>
          <button title="Save Design" onClick={onExport} className={NARROW_BTN_STYLE}>
            Export
          </button>
          <button
            ref={aboutButtonRef}
            title="About Card Designer"
            aria-label="About Card Designer"
            className={`${BTN_STYLE_GLASS} ml1`}
            onClick={onAbout}
          >
            <span className="flex items-center justify-center h-100">ⓘ</span>
          </button>
        </div>
      </div>
    </header>
  );
}
