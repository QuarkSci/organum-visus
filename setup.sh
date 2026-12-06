#!/usr/bin/env bash
# Organum Visus — one-time setup: git repo, GitHub remote, worktrees for Antigravity (AG) and Codex (CX).
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(pwd)"; PARENT="$(dirname "$ROOT")"
[ -f "$PARENT/organum-visus-sources/toxtayev/toxtayev_eye.txt" ] || { echo "!! $PARENT/organum-visus-sources topilmadi"; exit 1; }
[ -z "$(ls -A content/sources 2>/dev/null)" ] || { echo "!! content/sources bo'sh emas: himoyalangan fayllar repoga tushmasin"; exit 1; }

[ -d .git ] || git init -b master
git add -A
git commit -q -m "Loyiha yaratildi: AI.md, kontrakt, registry (95 id), To'xtayev XI bob matni va rasmlari, promptlar" || true

if ! git remote get-url origin >/dev/null 2>&1; then
  if command -v gh >/dev/null 2>&1; then
    gh repo create QuarkSci/organum-visus --public --source . --remote origin --push
  else
    echo ">> 'gh' topilmadi. GitHub'da QuarkSci/organum-visus (public) yarating, so'ng:"
    echo "   git remote add origin https://github.com/QuarkSci/organum-visus.git && git push -u origin master"
  fi
else
  git push -u origin master
fi

[ -d "$PARENT/organum-visus-ag" ] || git worktree add "$PARENT/organum-visus-ag" -b ag/AG-0
[ -d "$PARENT/organum-visus-cx" ] || git worktree add "$PARENT/organum-visus-cx" -b cx/CX-1
git worktree list
echo ">> Tayyor. Endi docs/PROMPTS.md dagi 3 ta promptni agentlarga yuboring."
