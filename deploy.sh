#!/bin/bash
# ExpatBase deploy: SEO build + Cloudflare Pages
# Uploads ONLY the public website. Work files (Claude outputs, SQL, notes, tools)
# are copied out of the way first, so they never end up on expatbase.sk.
set -e
cd "$(dirname "$0")"
node scripts/build-seo.mjs

rm -rf .deploy
mkdir .deploy
rsync -a \
  --exclude='.deploy' --exclude='.git' --exclude='.wrangler' --exclude='node_modules' \
  --exclude='.agents' --exclude='.claude' --exclude='Claude outputs' \
  --exclude='functions' --exclude='scripts' --exclude='deploy.sh' \
  --exclude='.fuse_hidden*' --exclude='.DS_Store' --exclude='.gitignore' --exclude='.gitattributes' \
  --exclude='.assetsignore' --exclude='skills-lock.json' \
  --exclude='*.md' --exclude='*.sql' --exclude='*.bak' --exclude='*.zip' --exclude='*.csv' --exclude='*.py' \
  ./ .deploy/

# Pages Functions are still taken from ./functions (run from the project root)
npx wrangler pages deploy .deploy --project-name=expatease-final "$@"
