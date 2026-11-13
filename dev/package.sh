#!/usr/bin/env bash
# Builds release/greens-storage-theme.zip and release/greens-storage-core.zip from the
# last commit, ready for Appearance → Themes → Add New → Upload and Plugins → Add New →
# Upload. Uses git archive, so only committed files go in: no node_modules or local
# WordPress, and no uncommitted changes.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p release
git archive --format=zip --prefix=greens-storage/ -o release/greens-storage-theme.zip HEAD:theme/greens-storage
git archive --format=zip --prefix=greens-storage-core/ -o release/greens-storage-core.zip HEAD:plugin/greens-storage-core

echo "Built from $(git rev-parse --short HEAD):"
ls -l release/*.zip
