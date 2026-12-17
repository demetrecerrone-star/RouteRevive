#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
while read -r sha path url; do
  [[ -n "$sha" && "$sha" != \#* ]] || continue
  if echo "$sha  $path" | sha256sum --check --status; then continue; fi
  mkdir -p "$(dirname "$path")"
  temp="$(mktemp)"
  trap 'rm -f "$temp"' EXIT
  case "$url" in
    local:*) gzip -dc "${url#local:}" > "$temp";;
    https://raw.githubusercontent.com/*|https://huggingface.co/datasets/codepawl/quaternius-glb/resolve/*) curl --fail --silent --show-error --location --retry 2 --max-time 90 "$url" -o "$temp";;
    *) echo 'Unexpected asset source' >&2; exit 1;;
  esac
  echo "$sha  $temp" | sha256sum --check --status || { echo "Asset hash mismatch: $path" >&2; exit 1; }
  mv "$temp" "$path"
  trap - EXIT
done < scripts/assets.lock
