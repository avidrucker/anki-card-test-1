import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import purgeCSSPlugin from '@fullhuman/postcss-purgecss'
import { readdirSync } from 'node:fs'

// Watches public/*.json and triggers a full browser reload when any theme
// JSON changes (e.g. after running node scripts/generate-themes.mjs).
// Vite's default watcher covers src/ but ignores the static public/ folder.
const watchPublicJson = {
  name: 'watch-public-json',
  configureServer(server) {
    server.watcher.add('public/*.json');
    const reload = (path) => {
      if (!path.includes('/public/') || !path.endsWith('.json')) return;
      const catalog = server.moduleGraph.getModuleById(RESOLVED_CATALOG_ID);
      if (catalog) server.moduleGraph.invalidateModule(catalog); // a design was added or removed
      server.ws.send({ type: 'full-reload' });
    };
    server.watcher.on('change', reload);
    server.watcher.on('add', reload);
    server.watcher.on('unlink', reload);
  },
};

// The built-in designs are the JSON files in public/ (except the sample
// data), listed at build time as the module 'virtual:design-catalog', so
// adding a design is adding its file.
const CATALOG_ID = 'virtual:design-catalog';
const RESOLVED_CATALOG_ID = '\0' + CATALOG_ID;
export const SAMPLE_DATA_FILE = 'dummy_card_data.json';
export const listDesignFiles = (dir = 'public') =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== SAMPLE_DATA_FILE)
    .sort((a, b) => a.localeCompare(b, 'en'));
const designCatalog = {
  name: 'design-catalog',
  resolveId: (id) => (id === CATALOG_ID ? RESOLVED_CATALOG_ID : null),
  load: (id) => (id === RESOLVED_CATALOG_ID ? `export const designFiles = ${JSON.stringify(listDesignFiles())};` : null),
};

// The designer's own UI uses ~150 of Tachyons' classes. Its copy of Tachyons
// (imported in src/main.jsx) is cut down to the classes that appear in the
// source, so the app's render-blocking CSS stays small. The preview frame's
// full copy (tachyons.min.css?url, for designs that import Tachyons) is a
// separate file and is not touched.
const purgeAppTachyons = () => {
  const purge = purgeCSSPlugin({ content: ['./index.html', './src/**/*.{js,jsx}'] });
  return {
    postcssPlugin: 'purge-app-tachyons',
    async OnceExit(root, helpers) {
      if (!/node_modules[\\/]tachyons[\\/]css[\\/]tachyons\.css$/.test(root.source?.input?.file || '')) return;
      await purge.OnceExit(root, helpers);
    },
  };
};
purgeAppTachyons.postcss = true;

export default defineConfig({
  css: { postcss: { plugins: [purgeAppTachyons()] } },
  base: '/anki-card-test-1/',
  build: {
    outDir: 'build',
    assetsDir: 'assets'
  },
  publicDir: 'public',
  plugins: [react(), watchPublicJson, designCatalog],
  test: {
    environment: 'node',
    exclude: ['e2e/**', 'node_modules/**'],
  },
});