#!/usr/bin/env sh
# Start a new app from the starter: the shell, the kernel and the kit's base,
# confirm and icons, ready to serve from <dest>/web.
# Usage: ./new-app.sh <dest> "<App Name>"
set -e
DEST="$1"
NAME="$2"
[ -n "$DEST" ] && [ -n "$NAME" ] || { echo "usage: $0 <dest> \"<App Name>\""; exit 1; }
[ -e "$DEST/web" ] && { echo "$DEST/web exists; the starter only makes new apps"; exit 1; }
SRC="$(dirname "$0")"
KEY="$(printf '%s' "$NAME" | tr 'A-Z' 'a-z' | tr -cs 'a-z0-9' '-' | sed 's/^-//; s/-$//')"
mkdir -p "$DEST/web"
cp -R "$SRC"/starter/. "$DEST/web/"
# The name goes into markup and JS strings; keep it to letters, digits and spaces.
printf '%s' "$NAME" | grep -q '^[A-Za-z0-9 ]*$' || { echo "use letters, digits and spaces in the name"; exit 1; }
# -i.bak, not -i: BSD sed (macOS) reads a bare -i's next word as the suffix.
find "$DEST/web" -type f \( -name '*.js' -o -name '*.html' -o -name '*.webmanifest' \) \
  -exec sed -i.bak "s/__APP_NAME__/$NAME/g; s/__APP_KEY__/$KEY/g" {} +
find "$DEST/web" -type f -name '*.bak' -exec rm {} +
"$SRC"/vendor.sh "$DEST/web/auril" >/dev/null
"$SRC"/kit.sh "$DEST/web/kit" base confirm icons >/dev/null
# Coding agents read AGENTS.md at the repo root; point them at the contract.
if [ -e "$DEST/AGENTS.md" ]; then
  echo "kept the existing $DEST/AGENTS.md; point it at web/auril/FRAMEWORK.md yourself"
else
  cat > "$DEST/AGENTS.md" <<'EOF'
# AGENTS.md

This app's frontend uses auril.js, vendored in `web/auril/`.

- Read `web/auril/FRAMEWORK.md` before you change anything in `web/`. It is the whole contract.
- Read `web/kit/UI.md` before you change markup or styles. It names the tokens, classes and recipes.
- Do not edit `web/auril/` or `web/kit/` in place. They are vendored copies: fix them in auril.js, then vendor again.
- Add no build step. The files in `web/` are the files the browser runs.
EOF
fi
echo "new app $NAME -> $DEST/web; serve that folder, and give it the server contract in web/kit/UI.md"
