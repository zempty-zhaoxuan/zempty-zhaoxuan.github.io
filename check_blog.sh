#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# Use the same dependency set as the Pages build, independent of the development Gemfile.
if [[ -x /opt/homebrew/opt/ruby@3.3/bin/ruby ]]; then
  export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"
fi
export BUNDLE_GEMFILE="$PWD/_design/pages/Gemfile"
export BUNDLE_PATH="${BUNDLE_PATH:-$PWD/_design/pages/vendor}"
export PAGES_REPO_NWO=zempty-zhaoxuan/zempty-zhaoxuan.github.io
export JEKYLL_ENV=production

./create_blog_post.sh --check
if ! bundle check >/dev/null 2>&1; then
  bundle install
fi
output="$(mktemp -d)"
trap 'rm -rf -- "$output"' EXIT
bundle exec jekyll build --safe --destination "$output"
bundle exec ruby _tools/check_site.rb "$output"
if [[ "${1:-}" == "--browser" ]]; then
  node _tools/test_reading.cjs "$output"
fi
