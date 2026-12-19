import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import purgeCSSPlugin from '@fullhuman/postcss-purgecss'

// Watches public/*.json and triggers a full browser reload when any theme
// JSON changes (e.g. after running node scripts/generate-themes.mjs).
// Vite's default watcher covers src/ but ignores the static public/ folder.
const watchPublicJson = {
  name: 'watch-public-json',
  configureServer(server) {
    server.watcher.add('public/*.json');
    server.watcher.on('change', (path) => {
      if (path.includes('/public/') && path.endsWith('.json')) {
        server.ws.send({ type: 'full-reload' });
      }
    });
  },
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
  plugins: [react(), watchPublicJson],
  test: {
    environment: 'node',
    exclude: ['e2e/**', 'node_modules/**'],
  },
});