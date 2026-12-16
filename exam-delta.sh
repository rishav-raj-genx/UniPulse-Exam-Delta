#!/bin/sh
set -eu
DELTA_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$DELTA_ROOT"
command -v node >/dev/null 2>&1 || { echo 'Install Node 24.19.0 and pnpm 11.24.0 first.' >&2; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo 'Install pnpm 11.24.0 first.' >&2; exit 1; }
[ "$(node --version)" = 'v24.19.0' ] || { echo 'Node 24.19.0 is required.' >&2; exit 1; }
[ "$(pnpm --version)" = '11.24.0' ] || { echo 'pnpm 11.24.0 is required.' >&2; exit 1; }
pnpm --dir web install --frozen-lockfile
pnpm --dir web delta:build
echo 'Exam Delta: http://127.0.0.1:4175/ (local only; Ctrl-C to stop)'
exec pnpm --dir web delta:preview
