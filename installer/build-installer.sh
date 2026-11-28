#!/bin/sh
# Builds dist/MYCASH-<version>-setup.exe from dist/MYCASH.exe (run desktop/build.sh first). Needs NSIS 3.x
# (makensis on PATH, or MAKENSIS=/path/to/makensis; set NSISDIR too for an unpacked NSIS).
set -e
cd "$(dirname "$0")"
VERSION="${VERSION:-$(cat ../VERSION)}"
MAKENSIS=${MAKENSIS:-makensis}
command -v "$MAKENSIS" >/dev/null 2>&1 || { echo "makensis not found: install NSIS 3 or set MAKENSIS" >&2; exit 1; }
test -f ../dist/MYCASH.exe || { echo "build ../dist/MYCASH.exe first" >&2; exit 1; }
"$MAKENSIS" -V2 -DVERSION="$VERSION" MYCASH.nsi
ls -l "../dist/MYCASH-$VERSION-setup.exe"
