#!/bin/bash
mkdir -p ${OUT:-/tmp/px}
# usage: search.sh key "query"
CH=/home/javis/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
q=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$2")
timeout 90 $CH --headless=new --no-sandbox --disable-gpu --virtual-time-budget=25000 --user-agent="$UA" --dump-dom "https://www.pexels.com/search/$q/?orientation=landscape" 2>/dev/null > ${OUT:-/tmp/px}/$1.html
OUT=${OUT:-/tmp/px} python3 - "$1" <<'PY'
import re,sys,html,json,os
k=sys.argv[1];s=open(os.environ.get('OUT','/tmp/px')+f'/{k}.html').read()
out=[];seen=set()
for m in re.finditer(r'<img[^>]+>',s):
    t=m.group(0)
    src=re.search(r'src="(https://images\.pexels\.com/photos/(\d+)/[^"?]+)',t)
    if not src: continue
    i=src.group(2)
    if i in seen: continue
    seen.add(i)
    alt=re.search(r'alt="([^"]*)"',t)
    out.append({'id':i,'url':src.group(1),'alt':html.unescape(alt.group(1)) if alt else ''})
json.dump(out[:16],open(os.environ.get('OUT','/tmp/px')+f'/{k}.json','w'))
print(k,len(out))
PY
