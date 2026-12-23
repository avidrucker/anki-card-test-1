import { useState, useEffect, useRef, useCallback, useMemo, useReducer } from "react";
import "./App.css";
import { formatDesignName, nextCardIndex, prevCardIndex } from "./cardUtils";
import { renderCard } from "./domain/template";
import { noteToFields, typeAnswerInput } from "./domain/sampleNote";
import { designerReducer, initialState, actions, editorText, TAB } from "./designer/designerState";
import { parseDesign, DesignFormatError } from "./domain/designFormat";
import { createDesignCatalog } from "./designer/catalog";
import { designFiles, DEFAULT_DESIGN_FILE, findDesignFile } from "./designer/builtInDesigns";
import { stripActiveContent } from "./designer/activeContent";
import { readDesignFile, writeDesignFile } from "./designer/designFile";
import { loadSession, saveSession, chooseStartingDesign, migrateLegacySession } from "./designer/session";
import { fetchJson, pickTextFile, downloadTextFile, copyText, formatCode } from "./adapters/browser";
import Header from "./components/Header";
import EditorPane from "./components/EditorPane";
import PreviewPane from "./components/PreviewPane";
import AboutDialog from "./components/AboutDialog";
import ImportScriptsDialog from "./components/ImportScriptsDialog";

const SAMPLE_DATA_FILE = "dummy_card_data.json";
const catalog = createDesignCatalog(designFiles, fetchJson);

function App() {
  const [state, dispatch] = useReducer(designerReducer, initialState);
  const { design, activeTab, viewSide, cardIndex } = state;

  const [copied, setCopied] = useState(false);
  const [cardData, setCardData] = useState({});
  const [editorCollapsed, setEditorCollapsed] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const aboutButtonRef = useRef(null);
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
      dispatch(actions.designLoaded(parseDesign(data, { name: formatDesignName(filename) })));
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
    const start = chooseStartingDesign(session, findDesignFile);
    if (start.source === "session") {
      designRequest.current++;
      dispatch(actions.designLoaded(session.design, { modified: session.modified }));
    } else {
      loadCatalogDesign(start.source === "catalog" ? start.file : DEFAULT_DESIGN_FILE);
    }
  }, [loadCatalogDesign]);

  // Persist every change.
  useEffect(() => {
    saveSession(localStorage, state);
  }, [state]);

  useEffect(() => {
    fetchJson(SAMPLE_DATA_FILE)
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

  const showCard = (index) => {
    if (cardKeys.length > 0) dispatch(actions.cardSelected(index));
  };

  const copyEditorText = () => {
    copyText(editorText(state))
      .then(() => setCopied(true))
      .catch((err) => console.error("Failed to copy text: ", err));
  };

  const handleTabChange = (tab) => {
    dispatch(actions.tabSelected(tab));
    setCopied(false);
  };

  const exportDesign = () => {
    if (!design) return;
    const { filename, text } = writeDesignFile(design);
    downloadTextFile(filename, text);
  };

  const finishImport = (imported) => {
    setPendingImport(null);
    designRequest.current++;
    // An imported design is the user's own work: keep it across reloads
    // even if it shares a name with a built-in design.
    dispatch(actions.designLoaded(imported, { modified: true }));
  };

  const importDesign = async () => {
    const text = await pickTextFile();
    if (text === null) return;
    let read;
    try {
      read = readDesignFile(text);
    } catch (error) {
      console.error("Could not import design:", error);
      alert(error instanceof DesignFormatError ? error.message : "This file is not valid JSON.");
      return;
    }
    if (read.findings.length) setPendingImport(read);
    else finishImport(read.design);
  };

  const onEditorChange = useCallback((val) => {
    dispatch(actions.editorChanged(val));
    setCopied(false); // set copied icon back
  }, []);

  const selectDesign = (name) => {
    const filename = findDesignFile(name);
    if (filename) loadCatalogDesign(filename);
  };

  // Runs on editor blur. A blur caused by clicking another tab fires before the
  // tab changes, so `activeTab` here is still the tab that was being edited;
  // the result is applied to that tab only if its text has not changed since.
  const formatEditorText = async () => {
    const tab = activeTab;
    const from = design?.[tab];
    if (from === undefined) return;
    try {
      dispatch(actions.formatted(tab, from, await formatCode(from, tab === TAB.CSS ? "css" : "html")));
    } catch (err) {
      // Unfinished or invalid code is left exactly as typed.
      console.warn(`Not formatting ${tab}: ${err.message}`);
    }
  };

  return (
    <div className="App w-100 flex flex-column vh-100 pb2">
      <Header
        designName={design?.name ?? null}
        onRename={(name) => dispatch(actions.renamed(name))}
        editorCollapsed={editorCollapsed}
        onToggleEditor={() => setEditorCollapsed((c) => !c)}
        cardIndex={cardIndex}
        onPreviousCard={() => showCard(prevCardIndex(cardIndex, cardKeys.length))}
        onNextCard={() => showCard(nextCardIndex(cardIndex, cardKeys.length))}
        designFiles={designFiles}
        onSelectDesign={selectDesign}
        onImport={importDesign}
        onExport={exportDesign}
        onAbout={() => setIsAboutOpen(true)}
        aboutButtonRef={aboutButtonRef}
      />
      <div className="workspace flex flex-column-reverse flex-row-ns flex-auto-ns ph2">
        <EditorPane
          activeTab={activeTab}
          onTabChange={handleTabChange}
          editor={state.editor}
          onChange={onEditorChange}
          onBlur={formatEditorText}
          copied={copied}
          onCopy={copyEditorText}
          collapsed={editorCollapsed}
        />
        <PreviewPane
          viewSide={viewSide}
          onSideChange={(side) => dispatch(actions.sideSelected(side))}
          css={design?.cardCss ?? ""}
          html={renderedCard ? renderedCard[viewSide] : ""}
          displayKey={`${state.loadId}|${cardIndex}|${viewSide}`}
          expanded={editorCollapsed}
        />
      </div>

      {isAboutOpen && <AboutDialog onClose={() => setIsAboutOpen(false)} returnFocusTo={aboutButtonRef} />}

      {pendingImport && (
        <ImportScriptsDialog
          design={pendingImport.design}
          findings={pendingImport.findings}
          onCancel={() => setPendingImport(null)}
          onLoadWithout={() => finishImport(stripActiveContent(pendingImport.design))}
          onLoadWith={() => finishImport(pendingImport.design)}
        />
      )}
    </div>
  );
}

export default App;
