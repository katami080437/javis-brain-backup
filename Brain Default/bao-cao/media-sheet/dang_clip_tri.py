"""Dang 1 clip Tri len page. Dung: python3 dang_clip_tri.py MA PAGE(1|2|3) file.mp4 mo_bai.txt "#Hashtag"
mo_bai.txt chi chua phan mo bai; script tu ghep khoi RFA ULTRA, dong benh vien (Tri 2, 3) va hashtag.
Tu chan dang trung, tu doc lai caption, tu ghi map-video-ad.json. Da co upl_MA.json thi khong dang lai."""
import subprocess,json,os,time,sys,requests
BASE=os.path.dirname(os.path.abspath(__file__))+"/";LOG=BASE+"dang-clip/"
T=subprocess.run("cd /app/server && python3 /home/javis/.cache/trirep/tok.py",shell=True,capture_output=True,text=True).stdout.strip().splitlines()[-1]
G="https://graph.facebook.com/v21.0/";GV="https://graph-video.facebook.com/v21.0/"
P={"1":"891648370695417","2":"1363645636830786","3":"101371959006548"}
DN="🏥 Chuyên khoa Trĩ - Bệnh viện Đại Nam"
K='''🔥 ĐIỀU TRỊ TRĨ VỚI LASER - SÓNG CAO TẦN RFA ULTRA
Đánh giá mức độ tổn thương và lựa chọn phương pháp phù hợp với từng trường hợp.
✅ Đánh giá tình trạng búi trĩ và các dấu hiệu biến chứng.
✅ Lựa chọn kỹ thuật can thiệp theo chỉ định.
✅ Ưu tiên hạn chế đau và tổn thương mô không cần thiết.
✅ Theo dõi, hướng dẫn chăm sóc sau điều trị.
⏱️ Thời gian thực hiện tham khảo khoảng 30 phút, tùy tình trạng và phương pháp.
🛡️ Chính sách bảo hành trọn đời theo điều kiện áp dụng của dịch vụ.
📩 Gửi tin nhắn để được tư vấn và đặt lịch thăm khám cùng Bác sĩ Toàn.'''
CODE,PG,FILE,MO,TAG=sys.argv[1:6]
p=P[PG];mo=open(MO,encoding="utf-8").read().strip()
assert "\u2014" not in mo,"co em dash"
msg=mo+"\n\n"+K+("" if PG=="1" else "\n"+DN)+"\n\n#BacSiToan #BenhTri #RFAUltra "+TAG
MAP=BASE+"map-video-ad.json"
if json.load(open(MAP))["videos"].get(CODE,{}).get("post_id"): sys.exit(CODE+" da co post trong map, KHONG dang lai")
C={CODE:(p,msg)}
tok={p:requests.get(G+p,params=dict(fields="access_token",access_token=T),timeout=60).json()["access_token"]}
def up(code):
    p,msg=C[code];k=tok[p];f=FILE;sf=LOG+f"upl_{code}.json"
    if os.path.exists(sf): return code,"already",open(sf).read()
    r=requests.get(G+p+"/videos",params=dict(fields="id,description,created_time",limit=15,access_token=k),timeout=60).json()
    if "data" not in r: return code,"precheck fail",r
    for v in r["data"]:
        if msg.split("\n")[0] in (v.get("description") or ""): return code,"DUP",v
    def post(files=None,**d):
        d["access_token"]=k
        return requests.post(GV+p+"/videos",data=d,files=files,timeout=300).json()
    s=post(upload_phase="start",file_size=os.path.getsize(f))
    if "upload_session_id" not in s: return code,"start fail",s
    a,b=int(s["start_offset"]),int(s["end_offset"]);tries=0
    with open(f,"rb") as h:
        while a<b:
            h.seek(a)
            try: x=post({"video_file_chunk":("c",h.read(b-a))},upload_phase="transfer",upload_session_id=s["upload_session_id"],start_offset=a)
            except requests.RequestException as e: x={"exc":type(e).__name__}
            if "start_offset" not in x:
                tries+=1
                if tries>4: return code,"transfer fail",x
                time.sleep(2);continue
            a,b=int(x["start_offset"]),int(x["end_offset"])
    e=post(upload_phase="finish",upload_session_id=s["upload_session_id"],description=msg)
    if not e.get("success"): return code,"finish fail",e,s["video_id"]
    json.dump(dict(video_id=s["video_id"],page=p),open(sf,"w"))
    for _ in range(50):
        v=requests.get(G+s["video_id"],params=dict(fields="status,permalink_url,post_id,length",access_token=k),timeout=60).json()
        if v.get("status",{}).get("video_status") in("ready","error"): break
        time.sleep(8)
    return code,"done",v

r=up(CODE);print(json.dumps(r,ensure_ascii=False))
if r[1] not in("done","already"): sys.exit("LOI, chua xac nhan dang")
v=json.load(open(LOG+f"upl_{CODE}.json"))["video_id"]
for _ in range(20):
    x=requests.get(G+v,params=dict(fields="post_id,permalink_url,published,length,status",access_token=tok[p]),timeout=60).json()
    if x.get("post_id"): break
    time.sleep(6)
if not x.get("post_id"): sys.exit("Chua co post_id: "+json.dumps(x))
pid=p+"_"+x["post_id"].split("_")[-1]
q=requests.get(G+pid,params=dict(fields="message,is_published",access_token=tok[p]),timeout=60).json()
m=json.load(open(MAP));e=m["videos"].setdefault(CODE,{"video_id":[],"post_id":[]})
for k,z in(("video_id",v),("post_id",pid)):
    if z not in e.setdefault(k,[]): e[k].append(z)
json.dump(m,open(MAP+".tmp","w"),ensure_ascii=False,indent=1);os.replace(MAP+".tmp",MAP)
print(json.dumps(dict(code=CODE,page=p,video_id=v,post_id=pid,link="https://www.facebook.com"+x["permalink_url"],caption="KHOP" if q.get("message","").strip()==msg.strip() else "LECH",published=q.get("is_published"),dai=x.get("length")),ensure_ascii=False))
