#!/bin/bash
set -e

# Check Bun
if ! command -v bun &>/dev/null; then
  echo "❌ Bun runtime required"
  echo "   Install: curl -fsSL https://bun.sh/install | bash"
  exit 1
fi

# Check Python 3
if ! command -v python3 &>/dev/null; then
  echo "❌ Python 3 required"
  echo "   Install: https://www.python.org/downloads/"
  exit 1
fi

echo "✅ Dependencies OK"
exit 0
