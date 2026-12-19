import { useEffect, useRef } from "react";

/**
 * A modal dialog: dims the page, keeps keyboard focus inside, closes on
 * Escape or a click outside, and returns focus to `returnFocusTo` on close.
 */
export default function Modal({ titleId, onClose, returnFocusTo, children, initialFocus }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const modal = ref.current;
    const focusables = () => [...modal.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')];
    (initialFocus ? modal.querySelector(initialFocus) : focusables()[0])?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { close.current(); return; }
      if (e.key !== "Tab") return;
      const all = focusables();
      const first = all[0];
      const last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const toRestore = returnFocusTo?.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      toRestore?.focus();
    };
  }, [initialFocus, returnFocusTo]);

  return (
    <div
      className="fixed top-0 left-0 w-100 h-100 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)", zIndex: 1000 }}
      onClick={onClose}
    >
      <div
        ref={ref}
        className="bg-dark-gray white ba b--gray pa4 br3 mw6 w-90"
        style={{ maxHeight: "80vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {children}
      </div>
    </div>
  );
}
