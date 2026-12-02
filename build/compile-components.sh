#!/usr/bin/env bash
# Run in a fresh source checkout. Requires Node, npm, Python, Java and GNU patch/tar.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
rel="$root/tools/onlyoffice-community-release"
up="$root/tools/onlyoffice-community-lab/state/upstream"
node "$rel/fetch-sources.mjs"
for entry in web-apps:frontend sdkjs:sdkjs-full; do
  name=${entry%:*}
  dir="$up/${entry#*:}"
  mkdir "$dir"
  tar -xzf "$up/$name.tar.gz" --strip-components=1 -C "$dir"
done
node "$rel/prepare-source.mjs"
node "$rel/prepare-sdk.mjs"
export PRODUCT_VERSION=9.4.0 BUILD_NUMBER=129
cd "$up/frontend/build"
npm ci --no-audit --no-fund
./node_modules/.bin/grunt init-build-common increment-build deploy-api
./node_modules/.bin/grunt init-build-documenteditor increment-build deploy-app-main
dest="$up/frontend/deploy/web-apps/apps"
cp "$dest/api/documents/api.js" "$dest/documenteditor/main/xiaoo/host-api.js"
python3 "$up/sdkjs-full/build/build.py" --product word
