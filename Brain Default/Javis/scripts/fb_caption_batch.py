"""Sua caption 3 bai/lan tren Trang thaithanhthuy2 (323533747503067).
Doc exports/fb-edit/thaithanhthuy2-caption-backup-2026-11-27.json, lay toi da 3 bai status=bi_gioi_han_tan_suat,
sua bang Graph API, ghi lai status. In ra ket qua + so bai con lai."""
import sys, asyncio, json, importlib.util
sys.path[:0]=["/app","/app/server","/app/system/plugins/meta-pages-graph"]
spec = importlib.util.spec_from_file_location("p", "/app/system/plugins/meta-pages-graph/plugin.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
PID="323533747503067"; N=3
F="/brains/Brain Default/exports/fb-edit/thaithanhthuy2-caption-backup-2026-11-27.json"
async def main():
    ch=json.load(open(F)); todo=[x for x in ch if x["status"]=="bi_gioi_han_tan_suat"][:N]
    if not todo: print("XONG: khong con bai nao cho sua (con lai: 0)"); return
    tok=await p._token(); pages,err=await p._pages(tok)
    if err: print("LOI lay Trang:", err); return
    pt=[x for x in pages if x["id"]==PID][0]["access_token"]
    for x in todo:
        d=await p._post(x["id"],{"message":x["new"]},pt)
        if isinstance(d,dict) and d.get("success"): x["status"]="ok"; print("OK", x["url"])
        else:
            print("LOI", x["url"], str(d)[:160])
            if "spam" in str(d) or "giới hạn" in str(d): break
        await asyncio.sleep(20)
    json.dump(ch,open(F,"w"),ensure_ascii=False,indent=1)
    left=sum(x["status"]=="bi_gioi_han_tan_suat" for x in ch)
    print(f"Con lai: {left} bai cho sua; tong da sua: {sum(x['status']=='ok' for x in ch)}/90")
asyncio.run(main())
