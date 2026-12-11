#!/usr/bin/env bash
# Fails if any file under src/ except channels/telegram.ts imports grammy
set -e

FILES=$(grep -rl 'from "grammy"' src/ 2>/dev/null | grep -v 'channels/telegram.ts' || true)

if [ -n "$FILES" ]; then
  echo "❌ grammy imported outside channels/telegram.ts:"
  echo "$FILES"
  exit 1
fi

echo "✅ Adapter boundary intact"