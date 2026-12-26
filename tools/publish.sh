#!/bin/bash
# 確認して公開する。使い方：
#   tools/publish.sh "変えた内容"                全部の画面を確認してから公開
#   tools/publish.sh "変えた内容" 画面の名前…    その画面だけ確認して公開（小さな変更）
#   tools/publish.sh "変えた内容" --none         確認しないで公開（説明書だけの変更）
#   --dry  公開の手前で止める
set -euo pipefail; cd "$(dirname "$0")/.."
msg="${1:?変えた内容を書いてください}"; shift; dry=0; a=(); for x in "$@"; do [ "$x" = --dry ] && dry=1 || a+=("$x"); done
git fetch -q origin main
[ "$(git rev-list --count HEAD..origin/main)" = 0 ] || { echo "GitHubのほうが新しい。先に git pull --rebase をする"; exit 1; }
ch=$( (git diff --name-only HEAD; git ls-files -o --exclude-standard) | grep -E '^[^/]+\.(js|css)$' || true)
for f in $ch; do case $f in *.js) [ -f "$f" ] && node --check "$f";; esac; done
[ "${a[0]:-}" = --none ] || python3 tools/check.py "${a[@]}"
m=$(git diff --name-only HEAD -- game.js index.html); [ -z "$m" ] || echo "経験値・メダルに関わるファイルを変えた：" $m "→ ふえすぎ・へりすぎがないか確かめ、影響を先生に報告する"
m=$(git diff --name-only HEAD -- gas); [ -z "$m" ] || echo "受け取り口を変えた → 先生がApps Scriptに貼り直してデプロイする。報告に書く"
[ $dry = 0 ] || { echo "ここまで（公開していない）"; exit 0; }
# 変えたファイルだけ版番号を付けかえ、前のファイルが使われないようにする
v=$(TZ=Asia/Tokyo date +%m%d%H%M); for f in $ch; do sed -i -E "s#(src|href)=\"${f//./\\.}(\?v=[0-9]+)?\"#\1=\"$f?v=$v\"#g" index.html; done
git add -A; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "$msg"; git push -q origin HEAD:main
echo "公開した：$(git log -1 --format='%h %s')"; echo "ページに出るまで数分、長いと10分ほどかかる。待たずに報告してよい"
