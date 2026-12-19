import { useState, useEffect, useRef, useCallback, useMemo, useReducer } from "react";
import "./App.css";
import { formatDesignName, nextCardIndex, prevCardIndex } from "./cardUtils";
import { renderCard } from "./domain/template";
import { noteToFields, typeAnswerInput } from "./domain/sampleNote";
import CardPreview from "./preview/CardPreview";
import {
  designerReducer, initialState, actions, editorText, toDesign, TAB,
} from "./designer/designerState";
import Modal from "./components/Modal";
import { createDesignCatalog } from "./designer/catalog";
import { findActiveContent, stripActiveContent, summarizeFindings } from "./designer/activeContent";
import { loadSession, saveSession, chooseStartingDesign, migrateLegacySession } from "./designer/session";
import { copyIcon, checkIcon, eyeIcon, eyeSlashIcon } from "./icons";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { less } from "@codemirror/lang-less";
import { html } from "@codemirror/lang-html";
import { monokai } from "@uiw/codemirror-theme-monokai";


const BTN_STYLE = "bn mr1 f6 br3 w35 pv2 dib pointer bg-mid-gray";
const NARROW_BTN_STYLE =
  "bn f6 reverse-dim br3 ph2 pv2 ml1 dib pointer bg-mid-gray white";
const BTN_STYLE_GLASS =
  "ba b--gray bw1 br3 dib pa2 w2 h2 pointer transparent-btn";
const BTN_STYLE_TOGGLE =
  "ba b--gray f6 bw1 br3 w2 dib pa2 pointer transparent-btn";
const TAB_LABELS = { [TAB.FRONT]: "Front HTML", [TAB.BACK]: "Back HTML", [TAB.CSS]: "CSS" };
const ACTIVE_BTN_STYLE = "fw6 white";
const INACTIVE_BTN_STYLE = "near-white reverse-dim";
const CARD_STYLE = "ba b--black-50";

const availableDesigns = [
  "8 Bit Console.json",
  "Beach Night Poster.json",
  "Blackboard and Chalk.json",
  "Blueprint Theme.json",
  "Brutalist HTML.json",
  "Classic Apple.json",
  "Code Rain.json",
  "Da Vinci Sketch.json",
  "Full Photo.json",
  "Full Photo 2.json",
  "Game Menu UI.json",
  "Glowing Blue Circuits.json",
  "Index Card.json",
  "Ink on Ricepaper.json",
  "Starry Night Poster.json",
  "Stormy Night Poster.json",
  "Zenburn Theme.json",
  "You Died.json",
  "Vaporwave.json",
  "Tarot Card.json",
  "Halftone Comics.json",
  "Death Note.json",
  "Holographic Foil.json",
  "Ukiyo-e Woodblock.json",
  "Hollow Knight Lore Tablet.json",
  "Pokemon RBY.json",
  "Obon Festival.json",
  "Steampunk.json",
];

const findCatalogFile = (name) =>
  availableDesigns.find((f) => formatDesignName(f) === name) || null;

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

const catalog = createDesignCatalog(availableDesigns, fetchJson);

// Prettier (~110 KB gzipped) is only needed when an editor loses focus, so it
// is downloaded then rather than with the app.
async function formatSource(text, tab) {
  const parser = tab === TAB.CSS ? "css" : "html";
  const [{ default: prettier }, { default: plugin }] = await Promise.all([
    import("prettier/standalone"),
    parser === "css" ? import("prettier/plugins/postcss") : import("prettier/plugins/html"),
  ]);
  return prettier.format(text, {
    parser,
    plugins: [plugin],
    tabWidth: 2,
    useTabs: false,
  });
}

function App() {
  const [state, dispatch] = useReducer(designerReducer, initialState);
  const { design, activeTab, viewSide, cardIndex } = state;

  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const nameInputRef = useRef(null);
  const aboutBtnRef = useRef(null);
  const [cardData, setCardData] = useState({});
  const [editorViewCollapsed, setEditorViewCollapsed] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  // A design read from a file that has scripts, waiting for the user's choice.
  const [pendingImport, setPendingImport] = useState(null);
  // Only the latest design request may apply its result (fast switching
  // could otherwise let an older, slower fetch overwrite a newer choice).
  const designRequest = useRef(0);

  const loadCatalogDesign = useCallback(async (filename) => {
    const request = ++designRequest.current;
    try {
      const data = await catalog.load(filename);
      if (request !== designRequest.current) return;
      dispatch(actions.designLoaded(toDesign(data, formatDesignName(filename))));
    } catch (err) {
      console.error("Failed to load design:", err);
    }
  }, []);

  // Once the first design is up, fetch the other built-in designs in the
  // background so switching to one does not wait for the network.
  const hasDesign = design !== null;
  useEffect(() => {
    if (hasDesign) catalog.prefetchAll();
  }, [hasDesign]);

  // Restore the previous session (or load the default design) once on start.
  useEffect(() => {
    migrateLegacySession(localStorage);
    const session = loadSession(localStorage);
    dispatch(actions.uiRestored(session.ui));
    const start = chooseStartingDesign(session, findCatalogFile);
    if (start.source === "session") {
      designRequest.current++;
      dispatch(actions.designLoaded(session.design, { modified: session.modified }));
    } else {
      loadCatalogDesign(start.source === "catalog" ? start.file : availableDesigns[0]);
    }
  }, [loadCatalogDesign]);

  // Persist every change.
  useEffect(() => {
    saveSession(localStorage, state);
  }, [state]);

  useEffect(() => {
    fetchJson("dummy_card_data.json")
      .then(setCardData)
      .catch((error) => console.error("Failed to load card data:", error));
  }, []);

  const cardKeys = useMemo(() => Object.keys(cardData).filter((key) => key !== "default"), [cardData]);

  const renderedCard = useMemo(() => {
    const note = cardData[cardKeys[cardIndex]];
    if (!design || !note) return null;
    return renderCard(
      { front: design.frontHtml, back: design.backHtml, fields: noteToFields(note) },
      { typeAnswer: typeAnswerInput }
    );
  }, [design, cardData, cardKeys, cardIndex]);
  const previewHtml = renderedCard ? renderedCard[viewSide] : "";

  const showCard = (index) => {
    if (cardKeys.length > 0) dispatch(actions.cardSelected(index));
  };
  const handleNextCard = () => showCard(nextCardIndex(cardIndex, cardKeys.length));
  const handlePreviousCard = () => showCard(prevCardIndex(cardIndex, cardKeys.length));

  const copyToClipboard = () => {
    navigator.clipboard
      .writeText(editorText(state))
      .then(() => setCopied(true))
      .catch((err) => console.error("Failed to copy text: ", err));
  };

  useEffect(() => {
    if (editingName) nameInputRef.current?.focus();
  }, [editingName]);


  const handleTabChange = (newTab) => {
    dispatch(actions.tabSelected(newTab));
    setCopied(false);
  };

  const handleViewChange = (newView) => dispatch(actions.sideSelected(newView));

  const saveDesignToJSON = () => {
    if (!design) return;
    const { name, frontHtml, backHtml, cardCss } = design;
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify({ frontHtml, backHtml, cardCss, designName: name }));
    const downloadAnchorNode = document.createElement("a");
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", name + ".json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleFileRead = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const design = toDesign(JSON.parse(e.target.result));
        const findings = findActiveContent(design);
        if (findings.length) setPendingImport({ design, findings });
        else finishImport(design);
      } catch (error) {
        console.error("Error parsing JSON:", error);
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  };

  const finishImport = (design) => {
    setPendingImport(null);
    designRequest.current++;
    // An imported design is the user's own work: keep it across reloads
    // even if it shares a name with a built-in design.
    dispatch(actions.designLoaded(design, { modified: true }));
  };

  const loadDesignFromJSON = () => {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.onchange = handleFileRead;
    fileInput.click();
  };

  const onEditorChange = useCallback((val) => {
    dispatch(actions.editorChanged(val));
    setCopied(false); // set copied icon back
  }, []);

  const editorExtensions = useMemo(
    () => [
      activeTab === "cardCss" ? less() : html(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": `${TAB_LABELS[activeTab]} editor` }),
    ],
    [activeTab]
  );

  const handleToggleEditorView = () => setEditorViewCollapsed((c) => !c);

  const handleDesignChange = (event) => {
    const filename = findCatalogFile(event.target.value);
    if (filename) loadCatalogDesign(filename);
  };

  const startEditingName = () => {
    setNameDraft(design?.name ?? "");
    setEditingName(true);
  };

  const finishEditingName = () => {
    dispatch(actions.renamed(nameDraft));
    setEditingName(false);
  };

  // Runs on editor blur. A blur caused by clicking another tab fires before the
  // tab changes, so `activeTab` here is still the tab that was being edited;
  // the result is applied to that tab only if its text has not changed since.
  const formatCode = async () => {
    const tab = activeTab;
    const from = design?.[tab];
    if (from === undefined) return;
    try {
      dispatch(actions.formatted(tab, from, await formatSource(from, tab)));
    } catch (err) {
      // Unfinished or invalid code is left exactly as typed.
      console.warn(`Not formatting ${tab}: ${err.message}`);
    }
  };

  return (
    <div className="App w-100 flex flex-column vh-100 pb2">
      <header className="flex flex-column flex-row-ns justify-between items-center pb2">
        {/*responsive design test classes: bg-blue bg-red-m bg-purple-l*/}
        <div className="header-left-side w-100 flex flex-column items-center-ns flex-row-ns">
          <h1 className="ma0 pv2 ph2 dib w-100 tc tl-ns">
            <a
              className="link white f2"
              href="https://avidrucker.github.io/anki-card-test-1/"
            >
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
              {design?.name ?? ""}
            </h2>
          )}
        </div>
        <div className="header-right-side w-100 ph2 flex flex-column-reverse flex-row-l">
          <div className="card-navigation pr2-l dib ml-auto mr-auto mr0-ns mt2 mt1-m mt0-l mr2 flex items-center">
            <button
              title={editorViewCollapsed ? "Show Editor" : "Hide Editor"}
              className={`${BTN_STYLE_TOGGLE} relative`}
              onClick={handleToggleEditorView}
            >
              <span className="relative flex flex-column justify-center items-center">
                {editorViewCollapsed ? eyeSlashIcon : eyeIcon}
              </span>
              {/*shift-up-right*/}
            </button>
            <button
              className={`${NARROW_BTN_STYLE}`}
              title="Previous"
              onClick={handlePreviousCard}
            >
              &lt;
            </button>
            <p className="ma0 ml1 prevent-select w3 f5 tc">{`Data ${cardIndex + 1}`}</p>
            <button
              className={`${NARROW_BTN_STYLE}`}
              title="Next"
              onClick={handleNextCard}
            >
              &gt;
            </button>
          </div>

          {/* Dropdown for selecting a design */}
          <select
            className="ph2 pv2 ml-auto-m dib bg-dark-gray white"
            aria-label="Design"
            onChange={handleDesignChange}
            value={design?.name ?? ""}
          >
            <option value="">Select a Design</option>
            {availableDesigns.map((design) => (
              <option key={design} value={formatDesignName(design)}>
                {formatDesignName(design)}
              </option>
            ))}
          </select>
          {/* Import and Export Buttons*/}
          <div className="ml-auto mr-auto mr0-ns dib ml0-l pl1 mb2 mb1-m mb0-l mt2 mt1-m mt0-l flex items-center">
            <button
              title="Load Design"
              onClick={loadDesignFromJSON}
              className={NARROW_BTN_STYLE}
            >
              Import
            </button>
            <button
              title="Save Design"
              onClick={saveDesignToJSON}
              className={`${NARROW_BTN_STYLE}`}
            >
              Export
            </button>
            <button
              ref={aboutBtnRef}
              title="About Card Designer"
              aria-label="About Card Designer"
              className={`${BTN_STYLE_GLASS} ml1`}
              onClick={() => setIsAboutOpen(true)}
            >
              <span className="flex items-center justify-center h-100">ⓘ</span>
            </button>
          </div>
        </div>
      </header>
      <div
        className={`workspace flex flex-column-reverse flex-row-ns flex-auto-ns ph2`}
      >
        <div
          className={`editor w-100 w-50-ns flex flex-column w-animate pr1 overflow-x-hidden ${editorViewCollapsed && " w0-ns-strong "}`}
        >
          <div className="tabs" role="tablist" aria-label="Editor">
            <button
              role="tab"
              aria-selected={activeTab === "frontHtml"}
              onClick={() => handleTabChange("frontHtml")}
              className={
                activeTab === "frontHtml"
                  ? ACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-l"
                  : INACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-l"
              }
            >
              Front HTML
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "backHtml"}
              onClick={() => handleTabChange("backHtml")}
              className={
                activeTab === "backHtml"
                  ? ACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-m"
                  : INACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-m"
              }
            >
              Back HTML
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "cardCss"}
              onClick={() => handleTabChange("cardCss")}
              className={
                activeTab === "cardCss"
                  ? ACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-r"
                  : INACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-r"
              }
            >
              CSS
            </button>
          </div>
          <div
            className={`relative w-100 h-100 overflow-y-hidden ${CARD_STYLE}`}
          >
            <button
              onClick={copyToClipboard}
              title={copied ? "Copied!" : "Copy"}
              className={`absolute db top-0 right-0 z-999 mt3 mr3 ${BTN_STYLE_GLASS}`}
            >
              <span className="relative shift-up-right">
                {copied ? checkIcon : copyIcon}
              </span>
            </button>

            <section className="w-100 ma0 relative bg-monokai h-100 overflow-y-scroll">
              <CodeMirror
                // Remounted only for app-driven text changes; see state.editor.
                key={state.editor.version}
                onBlur={formatCode}
                value={state.editor.text}
                height="100%"
                extensions={editorExtensions}
                theme={monokai}
                onChange={onEditorChange}
              />
            </section>
          </div>
        </div>
        <div
          className={`card-display pb2 pb0-ns w-100 w-50-ns flex w-animate flex-column pl1 ${editorViewCollapsed && " w-100-ns-strong "}`}
        >
          <div className="view-tabs" role="tablist" aria-label="Preview side">
            <button
              role="tab"
              aria-selected={viewSide === "front"}
              onClick={() => handleViewChange("front")}
              className={
                viewSide === "front"
                  ? `active ${ACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-l "}`
                  : `${INACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-l"}`
              }
            >
              Front View
            </button>
            <button
              role="tab"
              aria-selected={viewSide === "back"}
              onClick={() => handleViewChange("back")}
              className={
                viewSide === "back"
                  ? `active ${ACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-r "}`
                  : `${INACTIVE_BTN_STYLE + " " + BTN_STYLE + " br3--btn-r"}`
              }
            >
              Back View
            </button>
          </div>
          <div
            className={`card-container flex-auto flex flex-column ${CARD_STYLE}`}
          >
            <CardPreview
              css={design?.cardCss ?? ""}
              html={previewHtml}
              displayKey={`${state.loadId}|${cardIndex}|${viewSide}`}
            />
          </div>
        </div>
      </div>

      {isAboutOpen && (
        <Modal titleId="about-title" onClose={() => setIsAboutOpen(false)} returnFocusTo={aboutBtnRef}>
            <div className="flex justify-between items-center mb3">
              <h2 id="about-title" className="ma0 f4">About Card Designer</h2>
              <button
                className="bn pointer bg-transparent f3 white"
                onClick={() => setIsAboutOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <p className="mt0 mb3">
              A browser-based tool for designing and previewing Anki flashcard templates.
            </p>
            <p className="mt0 mb2">
              <strong>Made by</strong><br />
              <a href="https://github.com/avidrucker" className="link light-blue" target="_blank" rel="noreferrer">
                Avi Drucker
              </a>
            </p>
            <p className="mt0 mb3">
              <strong>Source &amp; issues</strong><br />
              <a href="https://github.com/avidrucker/anki-card-test-1" className="link light-blue" target="_blank" rel="noreferrer">
                github.com/avidrucker/anki-card-test-1
              </a>
              <br />Found a bug or have a feature request?{" "}
              <a href="https://github.com/avidrucker/anki-card-test-1/issues" className="link light-blue" target="_blank" rel="noreferrer">
                Open an issue
              </a>
            </p>
            <strong>Built with</strong>
            <table className="w-100 mt2 f6" style={{ borderCollapse: "collapse" }}>
              <tbody>
                {[
                  ["React 18", "UI framework"],
                  ["Vite", "Build tool & dev server"],
                  ["CodeMirror 6", "In-browser HTML/CSS editor panes"],
                  ["Prettier", "On-blur code formatting"],
                  ["Tachyons", "Utility CSS (used by several card themes)"],
                  ["GitHub Pages", "Static hosting & deployment"],
                ].map(([tech, role]) => (
                  <tr key={tech} className="bb b--white-20">
                    <td className="pv1 pr3 fw6">{tech}</td>
                    <td className="pv1">{role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
        </Modal>
      )}

      {pendingImport && (
        <Modal titleId="import-title" onClose={() => setPendingImport(null)} initialFocus="[data-default]">
          <h2 id="import-title" className="mt0 mb3 f4">This design contains scripts</h2>
          <p className="mt0 mb2">
            <strong>{pendingImport.design.name}</strong> has code that runs in the preview, with the same
            access as the designer itself, including your saved work in this browser:
          </p>
          <ul className="mt0 mb3 f6 code" aria-label="Scripts found">
            {summarizeFindings(pendingImport.findings).map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="mt0 mb3">
            Built-in designs use scripts like these for replay buttons and fallback images. Only load
            scripts from a design you trust. Without them, those buttons and fallbacks stop working.
          </p>
          <div className="flex flex-wrap justify-end">
            <button data-default className="ph3 pv2 mr2 mb2 bg-transparent white ba b--gray br2 pointer" onClick={() => setPendingImport(null)}>
              Cancel
            </button>
            <button className="ph3 pv2 mr2 mb2 bg-transparent white ba b--gray br2 pointer" onClick={() => finishImport(stripActiveContent(pendingImport.design))}>
              Load without scripts
            </button>
            <button className="ph3 pv2 mb2 bg-light-blue near-black ba b--light-blue br2 pointer" onClick={() => finishImport(pendingImport.design)}>
              Load with scripts
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default App;
