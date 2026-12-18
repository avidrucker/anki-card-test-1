// The web engines that render Anki cards, as browserslist queries.
// Re-check these when Anki, AnkiDroid or AnkiMobile change requirements.
// Checked 2026-12-17.

export const ANKI_TARGETS = [
  {
    id: "desktop",
    label: "Anki desktop 26.11",
    query: "chrome 140",
    source:
      "Anki 26.11 pins pyqt6-webengine-qt6==6.11.2 (qt/pyproject.toml); Qt WebEngine 6.11 is based on Chromium 140 " +
      "(https://wiki.qt.io/QtWebEngine/ChromiumVersions).",
  },
  {
    id: "desktop-older-qt",
    label: "Anki desktop, older Qt builds (Qt 6.8)",
    query: "chrome 122",
    source:
      "Anki's qt/pyproject.toml also pins Qt 6.8/6.9/6.10 builds; Qt WebEngine 6.8 is based on Chromium 122.",
  },
  {
    id: "ankidroid",
    label: "AnkiDroid (Android System WebView)",
    query: "chrome >= 116",
    source:
      "AnkiDroid warns below WebView 116: OLDEST_WORKING_WEBVIEW_VERSION in " +
      "AnkiDroid/src/main/java/com/ichi2/utils/WebViewUtils.kt.",
  },
  {
    id: "ankimobile",
    label: "AnkiMobile (iOS WebKit)",
    query: "ios_saf >= 15.2",
    source: "AnkiMobile requires iOS 15.2 or later (App Store listing); cards render in the system WebKit.",
  },
];
