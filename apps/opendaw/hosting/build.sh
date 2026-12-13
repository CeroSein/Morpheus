#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
rustup target add wasm32-unknown-unknown
rustup toolchain install "${DEVICE_TOOLCHAIN:-nightly}" --profile minimal --component rust-src
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=6144}"
CI=false ./node_modules/.bin/turbo run build --filter=@opendaw/app-studio --env-mode=loose --concurrency=2
python3 hosting/package.py
