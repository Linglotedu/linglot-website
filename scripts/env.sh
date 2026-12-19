# Usage: source scripts/env.sh   (puts the portable Node 24 first on PATH)
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="$REPO/.tools/node-v24.24.0-win-x64:$PATH"
