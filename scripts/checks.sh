#!/usr/bin/env bash
set -euo pipefail

npm run lint
npx tsc --noEmit -p tsconfig.app.json
npx vitest run
npm run build
