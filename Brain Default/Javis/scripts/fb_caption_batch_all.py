"""Sua caption cac Trang Thai Thanh Thuy con lai: moi lan chay sua toi da 3 bai MOI TRANG.
Doc exports/fb-edit/cac-page-con-lai-caption-backup-2026-11-28.json (status=cho_sua), ghi lai status.
Trang nao bi Facebook gioi han tan suat thi dung trang do o lan nay, lan sau lam tiep."""
import sys, asyncio, json, importlib.util, collections
sys.path[:0]=["/app","/app/server","/app/system/plugins/meta-pages-graph"]
spec = importlib.util.spec_from_file_location("p", "/app/system/plugins/meta-pages-graph/plugin.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
N=3
F="/brains/Brain Default/exports/fb-edit/cac-page-con-lai-caption-backup-2026-11-28.json"
async def main():
    ch=json.load(open(F))
    if not any(x["status"]=="cho_sua" for x in ch): print("XONG: khong con bai nao cho sua (con lai: 0)"); return
    tok=await p._token(); pages,err=await p._pages(tok)
    if err: print("LOI lay Trang:", err); return
    pt={x["id"]:x["access_token"] for x in pages}
    by=collections.defaultdict(list)
    for x in ch:
        if x["status"]=="cho_sua": by[x["page_id"]].append(x)
    for pid,items in by.items():
        if pid not in pt: print("LOI: khong co quyen Trang", pid); continue
        for x in items[:N]:
            d=await p._post(x["id"],{"message":x["new"]},pt[pid])
            if isinstance(d,dict) and d.get("success"): x["status"]="ok"; print("OK", x["page"], x["url"])
            else:
                s=str(d); print("LOI", x["page"], x["url"], s[:140])
                if "spam" in s or "giới hạn" in s: break
                if "Failed to edit" in s: x["status"]="khong_sua_duoc"
            await asyncio.sleep(20)
        json.dump(ch,open(F,"w"),ensure_ascii=False,indent=1)
    c=collections.Counter(x["status"] for x in ch)
    print(f"Da sua: {c['ok']} | con cho sua: {c['cho_sua']} | khong sua duoc: {c['khong_sua_duoc']} | reel (sua tay): {c['reel_khong_sua_duoc_qua_api']}")
asyncio.run(main())
