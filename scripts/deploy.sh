#!/usr/bin/env bash
# Deploy the web app to Vercel as static files plus results.json.
# Only data/results.json ships (P-numbers, no user IDs). The raw export, data/private.json
# and the Sensor Bio key stay on this machine, so the hosted live pull explains itself instead.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/.deploy/lab-rat"  # the folder name is the Vercel project name
[ -f "$root/data/results.json" ] || { echo "data/results.json missing: run make prep" >&2; exit 1; }
(cd "$root/web" && npm run build)
mkdir -p "$out"
find "$out" -mindepth 1 -maxdepth 1 ! -name .vercel -exec rm -rf {} +  # keep the project link
mkdir -p "$out/api/live/refresh"
cp -R "$root/web/dist/." "$out/"
cp "$root/data/results.json" "$out/results.json"
cp "$root/config/vercel/vercel.json" "$out/vercel.json"
cp "$root/config/vercel/live-refresh.js" "$out/api/live/refresh/[label].js"
cd "$out" && vercel deploy --prod --yes --scope "${VERCEL_SCOPE:-doomtsus-projects}"
