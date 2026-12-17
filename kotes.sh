#!/bin/sh
# KOTES trên macOS/Linux: ./kotes.sh [--tunnel] [--dev] [--port 3000] [--no-pull] [--rebuild]
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Cần Node.js 22+: https://nodejs.org"; exit 1; }
exec node scripts/local/kotes.mjs "$@"
