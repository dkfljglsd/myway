#!/bin/sh
# Finder may not inherit the terminal's Homebrew search path.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
cd "$(dirname "$0")" || exit 1
exec /bin/sh ./MYWAY.sh
