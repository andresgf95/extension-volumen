#!/usr/bin/env bash
set -euo pipefail

VERSION="$(node -p "require('./manifest.json').version")"
OUT="releases/volume-amplifier-v${VERSION}.zip"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

mkdir -p releases
rm -f "$OUT"

cp manifest.json index.html styles.css index.js content.js background.js "$TMP"/
cp -R icons "$TMP"/
cp -R _locales "$TMP"/
cp -R vendor "$TMP"/

(cd "$TMP" && zip -qr "$OLDPWD/$OUT" .)

echo "Empaquetado: $OUT ($(du -h "$OUT" | cut -f1))"
