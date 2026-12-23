"""CHI DOC. Liet ke moi ad (ke ca hen gio) dung post cua cac ma Tri trong map, va page moi tai khoan chon duoc."""
import subprocess,json,os,requests
from concurrent.futures import ThreadPoolExecutor
BASE=os.path.dirname(os.path.abspath(__file__))+"/"
T=subprocess.run("cd /app/server && python3 /home/javis/.cache/trirep/tok.py",shell=True,capture_output=True,text=True).stdout.strip().splitlines()[-1]
G="https://graph.facebook.com/v21.0/"
AC={"Via 2026 3":"1663879691884665","Via 2026 6":"2433974344014829","Via 2026 8":"3236323186572391","Via 2026 9":"2288295608398169","Via 2026 10":"2215672905694926","NHA":"754676418612434"}
PG={"891648370695417":"Trĩ 1","1363645636830786":"Trĩ 2","101371959006548":"Trĩ 3"}
vid=json.load(open(BASE+"map-video-ad.json"))["videos"]
P={p:c for c,v in vid.items() if c.startswith("T") for p in v.get("post_id",[])}
def get(u,**k):
    r=requests.get(u,params=dict(k,access_token=T) if k else None,timeout=90).json()
    if "error" in r: raise RuntimeError(r["error"].get("message"))
    return r
def one(x):
    n,a=x;o={"tai_khoan":n,"act":"act_"+a,"page":[],"ads":[]}
    try:
        o["page"]=[PG[y["id"]] for y in get(G+"act_"+a+"/promote_pages",fields="id",limit=50).get("data",[]) if y["id"] in PG]
        r=get(G+"act_"+a+"/ads",fields="name,effective_status,issues_info,creative{effective_object_story_id},adset{id,daily_budget,start_time,end_time},campaign{id,name,daily_budget},insights.date_preset(maximum){spend}",limit=100)
        while True:
            for d in r.get("data",[]):
                p=(d.get("creative")or{}).get("effective_object_story_id");s=d.get("adset",{})
                if p in P: o["ads"].append(dict(ma=P[p],post=p,ad=d["id"],adset=s.get("id"),trang_thai=d["effective_status"],bat_dau=s.get("start_time"),ket_thuc=s.get("end_time"),ngan_sach=s.get("daily_budget") or d.get("campaign",{}).get("daily_budget"),camp=d.get("campaign",{}).get("name"),loi=[i.get("error_code") for i in d.get("issues_info",[])],chi=((d.get("insights")or{}).get("data")or[{}])[0].get("spend","0")))
            nx=r.get("paging",{}).get("next")
            if not nx: break
            r=get(nx)
    except Exception as e: o["LOI"]=str(e).replace(T,"***")
    return o
with ThreadPoolExecutor(3) as ex:
    for o in ex.map(one,AC.items()):
        print("==",o["tai_khoan"],o["act"],"page chọn được:",o["page"],"LOI: "+o["LOI"] if "LOI" in o else "")
        for d in o["ads"]: print(json.dumps(d,ensure_ascii=False))
