import subprocess,os
from concurrent.futures import ThreadPoolExecutor
G="/brains/Brain Default/media-tri/goc/"
F=30000/1001
W="1960:3484:40:250"; K="1240:2204:0:800"; B="1240:2204:920:1000"; H1="1240:2204:0:600"
EQ="format=yuv420p,eq=contrast=1.12:gamma=1.12:saturation=1.12,unsharp=5:5:0.4"
P=[(31.60,34.62,H1),(35.50,38.08,H1),(39.12,42.48,H1),(43.05,44.98,H1),
 (13.36,16.42,W),(17.02,18.62,K),(19.12,20.14,K),(20.42,20.86,K),(21.28,22.0,K),(22.36,23.82,K),
 (47.25,49.76,W),(50.50,53.22,W),(54.34,58.50,K),(59.18,61.08,K),(63.60,67.62,K),
 (68.58,72.02,K),(73.08,74.16,K),(78.48,79.72,W),(80.38,83.48,W),(85.48,86.3,K),
 (89.60,94.0,B),(94.0,98.3,B),(108.25,112.72,B),(112.96,116.90,B),
 (307.95,309.50,W),(309.88,313.74,W),(314.20,316.50,W)]
out=[];t=0
for i,(a,b,c) in enumerate(P):
  n=round((b-a)*F); out.append((i,a,n,c,t)); t+=n/F
TOTAL=t
def m(s):
  for i,a,n,c,o in out:
    if a-0.02<=s<=a+n/F+0.02: return o+min(max(s-a,0),n/F)
  return min((o for i,a,n,c,o in out if a>s),default=TOTAL)
def run(cmd,dst):
  if os.path.exists(dst): return
  subprocess.run(cmd+["p/tmp_"+os.path.basename(dst)],check=True); os.replace("p/tmp_"+os.path.basename(dst),dst)
ENC=["-c:v","libx264","-preset","veryfast","-crf","14"]
def rp(x):
  i,a,n,c,o=x; d=n/F
  run(["ffmpeg","-nostdin","-v","error","-y","-threads","2","-ss",f"{a:.3f}","-i",G+"C2765.MP4","-map","0:v:0","-map","0:a:0",
   "-vf",f"crop={c},scale=1080:1920:flags=lanczos,{EQ}","-frames:v",str(n),
   "-af",f"aresample=48000,atrim=end_sample={round(d*48000)},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={d-0.015:.4f}:d=0.015",
   *ENC,"-c:a","pcm_s16le"],f"p/{i:02d}.mkv")
X=[("0","C2480.MP4",1.5,2.7,"1960:3484:100:200",54.75),
   ("1","C2465.MP4",10.3,3.1,"1880:3342:140:0",64.40),
   ("2","C2464.MP4",2.0,2.6,"1960:3484:0:0",80.45),
   ("3","C2465.MP4",6.5,3.0,"1880:3342:140:0",94.3)]
def rb(x):
  k,f,s,d,c,_=x
  run(["ffmpeg","-nostdin","-v","error","-y","-threads","2","-ss",str(s),"-i",G+f,"-map","0:v:0","-t",str(d),"-an",
   "-vf",f"crop={c},scale=1080:1920:flags=lanczos,{EQ}",*ENC],f"p/b{k}.mkv")
S=[(31.60,33.58,"Ngày xưa là sợ dao kéo"),(33.62,36.20,"thứ hai là có những người bạn"),(36.20,40.00,"đã từng đi cắt trĩ rồi"),
(40.02,42.45,"thế nhưng mà đã bị tái lại"),(43.05,44.95,"và nó vẫn cứ xệ ra như trước đó"),
(13.40,15.12,"Em bị bao lâu rồi"),(15.12,16.40,"em đến anh điều trị nhỉ?"),(17.05,20.84,"Em bị từ năm 2021"),(21.28,23.8,"bây giờ cũng được 5 năm"),
(47.25,48.50,"Qua thời gian tìm hiểu"),(48.50,51.28,"thì em thấy bên bác sĩ Toàn"),(51.28,53.2,"làm về cắt trĩ"),(54.40,57.22,"laser và sóng cao tần"),(57.24,58.48,"thì là không đau"),(59.2,61.05,"Cũng tin tưởng thì hôm nay em đến đây"),
(63.6,64.45,"Đầu tiên là thăm khám"),(64.45,67.6,"sau đó là cắt trĩ bằng sóng cao tần"),
(68.6,70.0,"Trong quá trình cắt"),(70.0,74.14,"cũng không xảy ra đau đớn một chút nào"),
(78.5,81.0,"Sau ca phẫu thuật"),(81.0,82.65,"bây giờ cũng được khoảng 40 phút"),(82.65,83.48,"em đã ngồi dậy bình thường, thấy cũng"),(85.48,86.28,"chưa có vấn đề gì"),
(89.62,91.86,"Xử lý, can thiệp trĩ"),(91.86,93.98,"bằng những công nghệ hiện đại"),(94.02,96.18,"như laser, sóng cao tần"),(96.18,98.28,"can thiệp mức độ tối thiểu nhất"),
(108.25,110.06,"Nói thật là không có"),(110.06,111.2,"phương pháp nào có thể"),(111.2,112.7,"tuyệt đối không gây đau"),(112.98,114.2,"Cái kim đâm vào"),(114.2,116.88,"thì mức độ sẽ là đau rát thôi nhé"),
(308.0,310.4,"Chúc em sau khi xử lý xong"),(310.84,313.4,"thì về mọi cái đều an toàn"),(314.2,316.45,"và nhanh sớm ổn định nhé")]
def ts(x):
  c=round(x*100); return f"{c//360000}:{c//6000%60:02d}:{c//100%60:02d}.{c%100:02d}"
H="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Sub,DejaVu Sans,60,&H00FFFFFF,&H0,&H00101010,&H80000000,-1,0,0,0,94,100,0,0,1,5,2,8,90,90,1330,1
Style: Hook,DejaVu Sans,66,&H0000E5FF,&H0,&H00101010,&H80000000,-1,0,0,0,94,100,0,0,1,6,2,8,80,80,265,1
Style: Name,DejaVu Sans,40,&H00FFFFFF,&H0,&H00205A1E,&H00205A1E,-1,0,0,0,96,100,0,0,3,14,0,8,80,80,1200,1
Style: Note,DejaVu Sans,30,&H00FFFFFF,&H0,&H60000000,&H60000000,0,0,0,0,100,100,0,0,3,8,0,7,60,60,250,1
Style: Foot,DejaVu Sans,32,&H00FFFFFF,&H0,&H60000000,&H60000000,0,0,0,0,100,100,0,0,3,8,0,8,60,60,1450,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
ev=[]
def e(a,b,st,x): ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},{st},,0,0,0,,{x}")
for a,b,x in S: e(m(a),m(b),"Sub",x)
e(0,m(44.98),"Hook","5 NĂM CHỊU TRĨ\\NVÌ SỢ DAO KÉO, SỢ TÁI LẠI")
a=m(89.60)+0.01; e(a,a+3.2,"Name","Bác sĩ Toàn")
a=m(307.95)+0.01
e(a,TOTAL,"Hook","ĐANG BỊ TRĨ MÀ CÒN NGẠI?\\N{\\c&HFFFFFF&}Nhắn tin để được tư vấn")
e(a,TOTAL,"Foot","Kết quả tuỳ tình trạng mỗi người")
for x in X: e(m(x[5])+0.03,m(x[5])+x[3]-0.06,"Note","Hình ảnh minh hoạ")
open("sub.ass","w").write(H+"\n".join(ev)+"\n")
typ=lambda i:"H" if i<4 else "W" if i in(4,10,11,17,18,24,25,26) else "B" if 20<=i<=23 else "K"
import os
os.makedirs("pm",exist_ok=True)
for i,a,n,*_ in out:
  t=typ(i); src=["-f","lavfi","-i","color=black:s=1080x1920:r=30000/1001"] if t=="B" else ["-loop","1","-framerate","30000/1001","-i",f"mask_{t}.png"]
  subprocess.run(["ffmpeg","-nostdin","-v","error","-y",*src,"-frames:v",str(n),"-vf","format=gray","-c:v","ffv1",f"pm/{i:02d}.mkv"],check=True)
open("listm.txt","w").write("".join(f"file pm/{i:02d}.mkv\n" for i,*_ in out))
open("list.txt","w").write("".join(f"file p/{i:02d}.mkv\n" for i,*_ in out))
cmd=["ffmpeg","-nostdin","-v","error","-y","-f","concat","-safe","0","-i","list.txt"]
fc=f"[0:v]setpts=N/(30000/1001)/TB,format=gbrp,lut3d=lutT.cube,format=yuv420p,split[a0][b0];[b0]scale=136:240:flags=area,gblur=sigma=4.5,scale=1080:1920:flags=bicubic,format=yuva420p[b9];[{len(X)+1}:v]setpts=N/(30000/1001)/TB,format=gray[mm];[b9][mm]alphamerge[c0];[a0][c0]overlay=format=yuv420,format=yuv420p[v0];";last="v0"
for j,x in enumerate(X,1):
  cmd+=["-i",f"p/b{x[0]}.mkv"]; st=m(x[5])
  fc+=f"[{j}:v]setpts=PTS-STARTPTS+{st:.4f}/TB,format=gbrp,lut3d=lutRT.cube,format=yuv420p[b{j}];[{last}][b{j}]overlay=eof_action=pass:enable='between(t,{st:.4f},{st+x[3]-0.03:.4f})'[v{j}];"; last=f"v{j}"
fc+=f"[{last}]ass=sub.ass,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,format=yuv420p[v];[0:a]asetpts=N/SR/TB,highpass=f=80,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000[a]"
cmd+=["-f","concat","-safe","0","-i","listm.txt"]
cmd+=["-filter_complex",fc,"-map","[v]","-map","[a]","-r","30000/1001","-c:v","libx264","-preset","fast","-crf","20","-maxrate","12M","-bufsize","24M","-c:a","aac","-b:a","192k","-movflags","+faststart","-t",f"{TOTAL:.3f}","nhap3.mp4"]
subprocess.run(cmd,check=True)
print("TOTAL",TOTAL,"frames",sum(x[2] for x in out)); print([round(x[4],2) for x in out])
