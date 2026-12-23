"""Xoa bai truoc 12/2025 tren Trang thaithanhthuy2 (323533747503067), chay lien tuc den khi het
hoac bi Facebook gioi han; lan sau chay tiep. Danh sach + trang thai: exports/fb-edit/thaithanhthuy2-bai-truoc-12-2025-sao-luu.json"""
import sys, asyncio, json, importlib.util, collections
sys.path[:0]=["/app","/app/server","/app/system/plugins/meta-pages-graph"]
spec = importlib.util.spec_from_file_location("p", "/app/system/plugins/meta-pages-graph/plugin.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
PID="323533747503067"
F="/brains/Brain Default/exports/fb-edit/thaithanhthuy2-bai-truoc-12-2025-sao-luu.json"
async def main():
    d=json.load(open(F)); todo=[x for x in d if x["del_status"]=="cho_xoa"]
    if not todo: print("XONG: da xoa het (con lai: 0)"); return
    tok=await p._token(); pages,err=await p._pages(tok)
    if err: print("LOI lay Trang:",err); return
    pt=[x for x in pages if x["id"]==PID][0]["access_token"]
    n=0; stop=""
    for i,x in enumerate(todo):
        r=await p._delete(x["id"],pt); s=str(r)
        if isinstance(r,dict) and r.get("success"): x["del_status"]="da_xoa"; n+=1
        elif "does not exist" in s: x["del_status"]="khong_con_ton_tai"
        else:
            stop=s[:200]
            if "spam" in s or "giới hạn" in s or "limit" in s.lower(): break
            x["del_status"]="loi"; x["del_error"]=stop
        if i%10==0: json.dump(d,open(F,"w"),ensure_ascii=False,indent=1)
        await asyncio.sleep(2)
    json.dump(d,open(F,"w"),ensure_ascii=False,indent=1)
    c=collections.Counter(x["del_status"] for x in d)
    print(f"Lan nay xoa: {n} | tong da xoa: {c['da_xoa']}/{len(d)} | con cho xoa: {c['cho_xoa']} | loi: {c['loi']} | khong con: {c['khong_con_ton_tai']}")
    if stop: print("Dung vi:",stop)
asyncio.run(main())
