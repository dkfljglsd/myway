#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null || ! command -v npx >/dev/null; then
  echo 'MY WAY 실행에 Node.js 22.12 이상과 npm이 필요합니다.' >&2
  exit 1
fi
exec node worker/start-local.mjs
