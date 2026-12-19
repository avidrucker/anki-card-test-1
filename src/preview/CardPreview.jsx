import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import tachyonsHref from "tachyons/css/tachyons.min.css?url";
import { buildFrameDocument, MESSAGE } from "./frameDocument";
import { splitLeadingImports, localizeBundledImports } from "./cardCss";

/** Longest a new design waits off-screen for its fonts and images. */
export const SETTLE_TIMEOUT_MS = 2000;

const VISIBLE_TITLE = "Card preview";
const STAGING_TITLE = "Card preview (loading)";

/**
 * Renders card HTML + CSS in a sandboxed iframe, isolated from the designer.
 *
 * Two frames are kept, one on top of the other. Edits to the card on screen
 * render straight into the visible frame. A different card (another design,
 * card or side: `displayKey` changes) renders into the hidden frame first,
 * which becomes visible once its stylesheets, fonts and images have loaded,
 * or after SETTLE_TIMEOUT_MS. So the preview never shows a card in a
 * fallback font or with images popping in, and the old card stays up
 * meanwhile instead of a blank frame.
 *
 * @param {{ css: string, html: string, displayKey: string }} props
 */
export default function CardPreview({ css, html, displayKey }) {
  const frameRefs = [useRef(null), useRef(null)];
  const [ready, setReady] = useState([false, false]);
  const [visible, setVisible] = useState(0);
  const visibleRef = useRef(0);
  const shownKey = useRef(null);
  /** @type {React.MutableRefObject<null | { index: number, key: string, renderId: number, timer: number }>} */
  const pending = useRef(null);
  const renderId = useRef(0);

  const localCopies = useMemo(
    () => ({ "unpkg.com/tachyons": new URL(tachyonsHref, document.baseURI).href }),
    []
  );
  const srcDoc = useMemo(() => buildFrameDocument({ baseHref: document.baseURI }), []);

  const show = useCallback((expectedRenderId) => {
    const p = pending.current;
    if (!p || p.renderId !== expectedRenderId) return;
    clearTimeout(p.timer);
    pending.current = null;
    shownKey.current = p.key;
    visibleRef.current = p.index;
    setVisible(p.index);
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      const index = frameRefs.findIndex((r) => event.source === r.current?.contentWindow);
      if (index < 0) return;
      if (event.data?.type === MESSAGE.READY) setReady((r) => r.map((v, i) => v || i === index));
      if (event.data?.type === MESSAGE.SETTLED) show(event.data.renderId);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // frameRefs holds stable refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  useEffect(() => () => clearTimeout(pending.current?.timer), []);

  useEffect(() => {
    if (!ready[0] || !ready[1]) return;
    const id = ++renderId.current;
    const sameCard = displayKey === shownKey.current && !pending.current;
    const index = sameCard ? visibleRef.current
      : pending.current ? pending.current.index
      : 1 - visibleRef.current;
    if (!sameCard) {
      clearTimeout(pending.current?.timer);
      pending.current = { index, key: displayKey, renderId: id, timer: setTimeout(() => show(id), SETTLE_TIMEOUT_MS) };
    }
    // Lets tests wait until the visible frame shows exactly this render: the
    // visible frame is marked with the latest id even while it is staged.
    frameRefs[visibleRef.current].current.dataset.renderId = String(id);
    frameRefs[index].current.dataset.renderId = String(id);
    const { imports, rest } = splitLeadingImports(localizeBundledImports(css, localCopies));
    frameRefs[index].current.contentWindow?.postMessage(
      { type: MESSAGE.RENDER, imports, css: rest, html, renderId: id, reportSettled: !sameCard },
      window.location.origin
    );
    // frameRefs holds stable refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, css, html, displayKey, localCopies, show]);

  return (
    <div className="card-preview-stack relative flex-auto flex flex-column">
      {frameRefs.map((ref, i) => (
        <iframe
          key={i}
          ref={ref}
          title={i === visible ? VISIBLE_TITLE : STAGING_TITLE}
          aria-hidden={i === visible ? undefined : true}
          tabIndex={i === visible ? undefined : -1}
          className="card-preview flex-auto w-100 bn db"
          style={i === visible ? undefined : { position: "absolute", inset: 0, height: "100%", visibility: "hidden", pointerEvents: "none" }}
          // allow-same-origin: card fonts/images are same-origin files, and an
          // opaque-origin frame would need CORS headers to load fonts (Vite dev
          // sends none). CSS is still fully isolated; scripts are not.
          sandbox="allow-scripts allow-same-origin"
          srcDoc={srcDoc}
          data-ready={ready[i]}
        />
      ))}
    </div>
  );
}
