import { useEffect, useMemo, useRef, useState } from "react";
import tachyonsHref from "tachyons/css/tachyons.min.css?url";
import { buildFrameDocument, MESSAGE } from "./frameDocument";
import { splitLeadingImports, localizeBundledImports } from "./cardCss";

/**
 * Renders card HTML + CSS in a sandboxed iframe, isolated from the designer.
 * @param {{ css: string, html: string }} props
 */
export default function CardPreview({ css, html }) {
  const frameRef = useRef(null);
  const [ready, setReady] = useState(false);
  const renderId = useRef(0);

  const localCopies = useMemo(
    () => ({ "unpkg.com/tachyons": new URL(tachyonsHref, document.baseURI).href }),
    []
  );

  const srcDoc = useMemo(
    () =>
      buildFrameDocument({ baseHref: document.baseURI }),
    []
  );

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === MESSAGE.READY) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    renderId.current += 1;
    // Lets tests wait for the frame to show exactly this render.
    if (frameRef.current) frameRef.current.dataset.renderId = String(renderId.current);
    const { imports, rest } = splitLeadingImports(localizeBundledImports(css, localCopies));
    frameRef.current?.contentWindow?.postMessage(
      { type: MESSAGE.RENDER, imports, css: rest, html, renderId: renderId.current },
      window.location.origin
    );
  }, [ready, css, html, localCopies]);

  return (
    <iframe
      ref={frameRef}
      title="Card preview"
      className="card-preview flex-auto w-100 bn db"
      // allow-same-origin: card fonts/images are same-origin files, and an
      // opaque-origin frame would need CORS headers to load fonts (Vite dev
      // sends none). CSS is still fully isolated; scripts are not.
      sandbox="allow-scripts allow-same-origin"
      srcDoc={srcDoc}
      data-ready={ready}
    />
  );
}
