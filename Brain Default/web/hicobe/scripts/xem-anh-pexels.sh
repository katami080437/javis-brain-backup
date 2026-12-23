#!/bin/bash
k=$1
OUT=${OUT:-/tmp/px} python3 - "$k" <<'PY'
import json,sys,os
k=sys.argv[1];d=json.load(open(os.environ.get('OUT','/tmp/px')+f'/{k}.json'))[:12]
h='<html><body style="margin:0;display:grid;grid-template-columns:repeat(4,360px);gap:4px;font:bold 28px sans-serif">'
for i,x in enumerate(d):
  h+=f'<div style="position:relative"><img src="{x["url"]}?auto=compress&w=360&h=240&fit=crop"><b style="position:absolute;left:8px;top:4px;background:#c00;color:#fff;padding:0 6px">{i}</b></div>'
open(os.environ.get('OUT','/tmp/px')+f'/{k}-sheet.html','w').write(h)
PY
/home/javis/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome --headless --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=15000 --window-size=1452,736 --screenshot=${OUT:-/tmp/px}/$k.png file://${OUT:-/tmp/px}/$k-sheet.html 2>/dev/null
