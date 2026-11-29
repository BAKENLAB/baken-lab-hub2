#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
node -v
test "$(node -v)" = v22.16.0
p=implementation/reborn2-pilot
q=research/reborn2-independent-tests
for name in probe-test12-eye-rules probe-test13-extra probe-test14-primary probe-test15-pairs; do
 node --permission --allow-fs-read="$root" "$q/$name.mjs" "$root"
done
for name in probe-test16-global probe-test17-dependencies probe-test18-shared probe-test20-dependency-contract; do
 cp "$q/$name.mjs" "$p/$name.mjs"
 node --permission --allow-fs-read="$root" "$p/$name.mjs"
 rm "$p/$name.mjs"
done
node --permission --allow-fs-read="$root" "$q/probe-test13-eye15-followup.mjs" "$root"
node --permission --allow-fs-read="$root" "$p/codex34-native-load.mjs"
