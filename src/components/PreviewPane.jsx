import CardPreview from "../preview/CardPreview";
import { SIDE } from "../designer/designerState";
import TabList from "./TabList";
import { CARD_STYLE } from "./styles";

const SIDE_TABS = [
  { id: SIDE.FRONT, label: "Front View" },
  { id: SIDE.BACK, label: "Back View" },
];

/**
 * The card preview with its Front/Back tabs.
 * @param {{ viewSide: string, onSideChange: (side: string) => void, css: string, html: string,
 *           displayKey: string, expanded: boolean }} props
 */
export default function PreviewPane({ viewSide, onSideChange, css, html, displayKey, expanded }) {
  return (
    <div className={`card-display pb2 pb0-ns w-100 w-50-ns flex w-animate flex-column pl1${expanded ? " w-100-ns-strong" : ""}`}>
      <TabList className="view-tabs" label="Preview side" tabs={SIDE_TABS} selected={viewSide} onSelect={onSideChange} />
      <div className={`card-container flex-auto flex flex-column ${CARD_STYLE}`}>
        <CardPreview css={css} html={html} displayKey={displayKey} />
      </div>
    </div>
  );
}
