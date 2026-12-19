#!/bin/sh
# Run the screenshot goldens in Playwright's Docker image, the environment CI
# uses, so local results match CI. Extra arguments go to `playwright test`,
# e.g. `pnpm goldens --update-snapshots` or `-g "Index Card"`.
# node_modules lives in a Docker volume so the host's install is untouched.
set -e
VERSION=$(node -p "require('@playwright/test/package.json').version")
exec docker run --rm --ipc=host --init \
  -v "$PWD":/work -w /work \
  -v anki-card-goldens-node-modules:/work/node_modules \
  -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  "mcr.microsoft.com/playwright:v$VERSION-noble" \
  sh -c "corepack enable pnpm && pnpm install --frozen-lockfile --config.confirmModulesPurge=false && pnpm test:fonts && pnpm exec playwright test --project=goldens $*"
