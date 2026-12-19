import { ACTIVE_BTN_STYLE, BTN_STYLE, INACTIVE_BTN_STYLE } from "./styles";

const EDGE = (i, n) => (i === 0 ? "br3--btn-l" : i === n - 1 ? "br3--btn-r" : "br3--btn-m");

/**
 * A row of tabs (the editor's Front/Back/CSS, the preview's Front/Back).
 * @param {{ label: string, className?: string, tabs: { id: string, label: string }[],
 *           selected: string, onSelect: (id: string) => void }} props
 */
export default function TabList({ label, className, tabs, selected, onSelect }) {
  return (
    <div className={className} role="tablist" aria-label={label}>
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === selected}
          onClick={() => onSelect(tab.id)}
          className={`${tab.id === selected ? ACTIVE_BTN_STYLE : INACTIVE_BTN_STYLE} ${BTN_STYLE} ${EDGE(i, tabs.length)}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
