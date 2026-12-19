import Modal from "./Modal";

const BUILT_WITH = [
  ["React 18", "UI framework"],
  ["Vite", "Build tool & dev server"],
  ["CodeMirror 6", "In-browser HTML/CSS editor panes"],
  ["Prettier", "On-blur code formatting"],
  ["Tachyons", "Utility CSS (used by several card themes)"],
  ["GitHub Pages", "Static hosting & deployment"],
];

const link = (href, text) => (
  <a href={href} className="link light-blue" target="_blank" rel="noreferrer">{text}</a>
);

export default function AboutDialog({ onClose, returnFocusTo }) {
  return (
    <Modal titleId="about-title" onClose={onClose} returnFocusTo={returnFocusTo}>
      <div className="flex justify-between items-center mb3">
        <h2 id="about-title" className="ma0 f4">About Card Designer</h2>
        <button className="bn pointer bg-transparent f3 white" onClick={onClose} aria-label="Close">×</button>
      </div>
      <p className="mt0 mb3">A browser-based tool for designing and previewing Anki flashcard templates.</p>
      <p className="mt0 mb2">
        <strong>Made by</strong><br />
        {link("https://github.com/avidrucker", "Avi Drucker")}
      </p>
      <p className="mt0 mb3">
        <strong>Source &amp; issues</strong><br />
        {link("https://github.com/avidrucker/anki-card-test-1", "github.com/avidrucker/anki-card-test-1")}
        <br />Found a bug or have a feature request?{" "}
        {link("https://github.com/avidrucker/anki-card-test-1/issues", "Open an issue")}
      </p>
      <strong>Built with</strong>
      <table className="w-100 mt2 f6" style={{ borderCollapse: "collapse" }}>
        <tbody>
          {BUILT_WITH.map(([tech, role]) => (
            <tr key={tech} className="bb b--white-20">
              <td className="pv1 pr3 fw6">{tech}</td>
              <td className="pv1">{role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
