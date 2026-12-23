"""Xoa dong/cum 'moi be', 'moi lon', 'lam hong', 'sac to', 'chem chep'... khoi MOI bai tren MOI Trang.
Moi lan chay: toi da N bai MOI TRANG. Doc caption THAT ngay luc sua, luu ban goc vao file backup.
Bai thuong sua qua post; khong duoc thi sua description cua video/reel. Bi gioi han tan suat -> dung Trang do lan nay.
Het hang doi -> quet lai toan bo cac Trang; chi bao XONG khi khong con bai nao chua cum nay."""
import sys, asyncio, json, importlib.util, collections, os, time
sys.path[:0]=["/app","/app/server","/app/system/plugins/meta-pages-graph","/brains/Brain Default/Javis/scripts"]
spec = importlib.util.spec_from_file_location("p", "/app/system/plugins/meta-pages-graph/plugin.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
from fb_clean_rules import clean, RX, nfc
F="/brains/Brain Default/exports/fb-edit/xoa-moi-be-lam-hong-2026-11-28.json"
COOL="/brains/Brain Default/exports/fb-edit/xoa-moi-be-lam-hong-nghi-den.txt"
NGHI=2*3600
ST="/brains/Brain Default/exports/fb-edit/xoa-moi-be-lam-hong-nhip.json"
# Chay DUOI nguong: tong ca tai khoan toi da BUDGET lan sua trong 60 phut, cach nhau GAP giay, lan luot tung Trang.
# Lo bi chan -> nghi 2 tieng VA tu ha BUDGET 30% (hoc nguong that). 6 tieng lien khong bi chan -> nang BUDGET +2 (tran 20).
BUDGET0=12; GAP=75; PER_RUN=4
async def scan(pages):
    q=[]
    for pg in pages:
        params={"fields":"id,message,permalink_url","limit":100}
        while True:
            d=await p._get(f"{pg['id']}/posts",params,pg["access_token"])
            if d.get("error"): print("LOI quet",pg["name"],str(d)[:150]); break
            for x in d.get("data",[]):
                if RX.search(nfc(x.get("message"))):
                    q.append({"page_id":pg["id"],"page":pg["name"],"id":x["id"],"url":x.get("permalink_url"),"old":x["message"],"new":None,"status":"cho_sua"})
            if not (d.get("paging") or {}).get("next"): break
            params={**params,"after":d["paging"]["cursors"]["after"]}
    return q
def vn(t): return time.strftime("%H:%M",time.gmtime(t+7*3600))
async def main():
    now=time.time()
    st=json.load(open(ST)) if os.path.exists(ST) else {"budget":BUDGET0,"edits":[],"last_block":0}
    st["edits"]=[t for t in st["edits"] if now-t<3600]
    if os.path.exists(COOL) and now<float(open(COOL).read().strip() or 0):
        print("[SILENT] dang nghi sau khi bi Facebook chan"); return
    if now-st.get("last_block",0)>6*3600 and now-st.get("raised",0)>6*3600 and st["budget"]<20:
        st["budget"]+=2; st["raised"]=now
    room=min(PER_RUN, st["budget"]-len(st["edits"]))
    if room<=0:
        json.dump(st,open(ST,"w")); print("[SILENT] da dung han muc gio nay"); return
    tok=await p._token(); pages,err=await p._pages(tok)
    if err: print("LOI lay Trang:", err); return
    pt={x["id"]:x["access_token"] for x in pages}
    ch=json.load(open(F)) if os.path.exists(F) else []
    if not any(x["status"]=="cho_sua" for x in ch):
        new=await scan(pages)
        for x in new:
            old=[y for y in ch if y["id"]==x["id"]]
            if old: old[0].update(status="cho_sua",old=x["old"])
            else: ch.append(x)
        json.dump(ch,open(F,"w"),ensure_ascii=False,indent=1)
        if not new: print("XONG: quet lai tat ca Trang, khong con bai nao chua cum moi be/moi lon/lam hong/sac to. Co the huy lich."); return
        print(f"Quet lai: tim thay {len(new)} bai con chua cum can xoa")
    by=collections.defaultdict(list)
    for x in ch:
        if x["status"]=="cho_sua" and x["page_id"] in pt: by[x["page_id"]].append(x)
    # lan luot tung Trang (round-robin), bat dau tu Trang sau Trang lan truoc
    order=[]; lists=[by[k] for k in sorted(by)]; rot=st.get("rot",0)%max(1,len(lists)); lists=lists[rot:]+lists[:rot]
    while any(lists):
        for l in lists:
            if l: order.append(l.pop(0))
    st["rot"]=rot+1; done=0; out=[]
    for x in order:
        if done>=room: break
        pid=x["page_id"]
        d=await p._get(x["id"],{"fields":"message,attachments{target}"},pt[pid])
        if d.get("error"):
            if "does not exist" in str(d): x["status"]="da_xoa_bai"
            else: out.append("LOI doc "+x["url"]+" "+str(d)[:100])
            continue
        msg=d.get("message") or ""
        if not RX.search(nfc(msg)): x["status"]="ok"; continue
        x["old"]=msg; new,_=clean(msg); x["new"]=new
        if not new.strip(): x["status"]="rong_sau_khi_xoa"; out.append("BO QUA (xoa xong bai rong) "+x["url"]); continue
        if done: await asyncio.sleep(GAP)
        r=await p._post(x["id"],{"message":new},pt[pid]); st["edits"].append(time.time()); done+=1
        if not (isinstance(r,dict) and r.get("success")) and "spam" not in str(r).lower():
            try:
                vid=d["attachments"]["data"][0]["target"]["id"]
                r2=await p._post(vid,{"description":new},pt[pid])
                if isinstance(r2,dict) and r2.get("success"): r=r2
            except Exception: pass
        s=str(r)
        if isinstance(r,dict) and r.get("success"):
            x["status"]="ok"; x["at"]=vn(time.time()); out.append("OK "+x["page"]+" "+x["url"])
        elif "spam" in s.lower() or "giới hạn" in s or "limit" in s.lower():
            st["budget"]=max(3,int(st["budget"]*0.7)); st["last_block"]=time.time()
            open(COOL,"w").write(str(time.time()+NGHI))
            out.append(f"Facebook van bao gioi han: nghi 2 tieng (den {vn(time.time()+NGHI)}), ha han muc xuong {st['budget']} bai/gio")
            break
        else:
            h=await p._post(x["id"],{"timeline_visibility":"hidden"},pt[pid])
            if isinstance(h,dict) and h.get("success"): x["status"]="da_an"; out.append("DA AN (khong sua duoc) "+x["page"]+" "+x["url"])
            else: x["status"]="khong_sua_duoc"; out.append("AN CUNG LOI "+x["url"]+" "+str(h)[:100])
        json.dump(ch,open(F,"w"),ensure_ascii=False,indent=1); json.dump(st,open(ST,"w"))
    json.dump(ch,open(F,"w"),ensure_ascii=False,indent=1); json.dump(st,open(ST,"w"))
    c=collections.Counter(x["status"] for x in ch)
    print("\n".join(out)); print(f"Da sua: {c['ok']} | con cho: {c['cho_sua']} | da an: {c['da_an']} | han muc: {st['budget']} bai/gio")
asyncio.run(main())
