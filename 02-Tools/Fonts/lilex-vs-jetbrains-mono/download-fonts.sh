#!/usr/bin/env bash
# Download Lilex & JetBrains Mono ttf from GitHub releases into ./fonts/.
# These files are NOT committed; run this before opening index.html or render.py.
#   ./download-fonts.sh          # skip if already downloaded
#   ./download-fonts.sh --force  # re-download
set -euo pipefail
cd "$(dirname "$0")"

LILEX_URL="https://github.com/mishamyrt/Lilex/releases/download/2.630/Lilex.zip"
JBM_URL="https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip"

if [[ "${1:-}" != "--force" && -f fonts/Lilex-Regular.ttf && -f fonts/JetBrainsMono-Regular.ttf ]]; then
  echo "fonts/ already present ($(ls fonts/*.ttf | wc -l | tr -d ' ') ttf). Use --force to re-download."
  exit 0
fi

mkdir -p fonts
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "downloading Lilex 2.630 ..."
curl -fsSL --retry 3 -o "$tmp/lilex.zip" "$LILEX_URL"
unzip -o -q "$tmp/lilex.zip" 'ttf/*.ttf' -d "$tmp/lilex"
mv "$tmp/lilex/ttf/"*.ttf fonts/

echo "downloading JetBrains Mono 2.304 ..."
curl -fsSL --retry 3 -o "$tmp/jbmono.zip" "$JBM_URL"
# JetBrainsMono-* excludes the NL (no-ligature) variant
unzip -o -q "$tmp/jbmono.zip" 'fonts/ttf/JetBrainsMono-*.ttf' -d "$tmp/jbmono"
mv "$tmp/jbmono/fonts/ttf/"*.ttf fonts/

echo "done: $(ls fonts/*.ttf | wc -l | tr -d ' ') ttf in fonts/"
