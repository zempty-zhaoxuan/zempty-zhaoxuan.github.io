#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
exec ruby _tools/post.rb "$@"
