"""Lap hang doi clone cho TRI 3 tu TRI 1 + TRI 2 (moi bai chi lay 1 lan)."""
import sys, asyncio, json, importlib.util
sys.path[:0]=["/app","/app/server","/app/system/plugins/meta-pages-graph"]
spec = importlib.util.spec_from_file_location("p", "/app/system/plugins/meta-pages-graph/plugin.py")
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
SRC={"891648370695417":"TRI 1","1363645636830786":"TRI 2"}
OUT="/brains/Brain Default/bao-cao/clone-tri-3/queue_raw.json"
async def main():
    tok=await p._token(); pages,err=await p._pages(tok)
    if err: print("LOI", err); return
    res=[]
    for pid,name in SRC.items():
        pt=[x for x in pages if x["id"]==pid][0]["access_token"]
        path=f"{pid}/posts"; params={"fields":"id,message,created_time,permalink_url,status_type,attachments{media_type,type,subattachments.limit(30){media_type,type}}","limit":100}
        n=0
        while path:
            d=await p._get(path,params,pt)
            if not isinstance(d,dict) or "data" not in d: print("LOI",name,str(d)[:300]); break
            for x in d["data"]:
                att=(x.get("attachments") or {}).get("data") or []
                kinds=[]
                for a in att:
                    subs=(a.get("subattachments") or {}).get("data")
                    if subs: kinds+= [s.get("media_type") for s in subs]
                    else: kinds.append(a.get("media_type") or a.get("type"))
                res.append({"src_page":pid,"src_name":name,"src_id":x["id"],"src_time":x.get("created_time"),
                    "status_type":x.get("status_type"),"kinds":kinds,"message":x.get("message",""),"url":x.get("permalink_url")}); n+=1
            nxt=(d.get("paging") or {}).get("next")
            if nxt: path=nxt.split("facebook.com/",1)[1].split("/",1)[1].split("?")[0]; params={"fields":params["fields"],"limit":100,"after":d["paging"]["cursors"]["after"]}
            else: path=None
        print(name,n,"bai")
    json.dump(res,open(OUT,"w"),ensure_ascii=False,indent=1)
asyncio.run(main())
