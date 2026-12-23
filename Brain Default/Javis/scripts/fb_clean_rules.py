import json, re, unicodedata, collections
P=[r"môi\s*bé",r"môi\s*lớn",r"môi\s*nhỏ",r"làm\s*hồng",r"sắc\s*tố",r"chem\s*chép",r"làm\s*đầy\s*môi",r"thu\s*gọn\s*môi"]
TAG=r"(moibe|moilon|moinho|lamhong|chemchep|sacto|lamdaymoi|thugonmoi)"
RX=re.compile("|".join(P)+r"|#\w*"+TAG,re.I)
SV=(r"(?:(?:cắt|thu\s*gọn|tạo\s*hình|làm\s*đầy|chỉnh\s*sửa|phẫu\s*thuật)\s+)?(?:môi\s*bé|môi\s*lớn|môi\s*nhỏ|chem\s*chép)(?:\s*(?:[–-]|và)\s*môi\s*lớn)?(?:\s+thẩm\s*mỹ)?"
    r"|làm\s*hồng(?:\s+(?:vùng\s*kín|cô\s*bé|tiểu\s*eva|cô\s*bé))?(?:\s*[–-]\s*cải\s*thiện\s*sắc\s*tố)?"
    r"|(?:(?:hỗ\s*trợ\s+)?cải\s*thiện\s+)?(?:tình\s*trạng\s+)?sắc\s*tố(?:\s+(?:vùng\s*kín|thâm\s*sạm|tự\s*nhiên))?")
SEP=r"(?:\s*,\s*|\s*/\s*|\s+(?:hoặc|hay|và)\s+)"
def nfc(s): return unicodedata.normalize("NFC",s or "")
def is_tag_line(ln): 
    w=ln.split(); return w and sum(t.startswith("#") for t in w)>=len(w)*0.6
def prose_fix(s):
    LA=r"(?=\s*(?:[,.;?!:)*]|$|[–-]|\s+(?:hoặc|hay|và|theo|có|không|bên|hãy|để|là|đều)\b))"
    s2=re.sub(SEP+"(?:"+SV+")"+LA,"",s,flags=re.I)
    s2=re.sub(r"((?:về|như|vụ|:|–|-|\*\*)\s+(?:các\s+dịch\s+vụ\s+)?)(?:"+SV+")"+SEP,r"\1",s2,flags=re.I)
    s2=re.sub(r"\s{2,}"," ",s2)
    return s2
def clean(msg):
    lines=nfc(msg).split("\n"); keep=[]; removed=[]
    for ln in lines:
        if not RX.search(ln): keep.append(ln); continue
        if is_tag_line(ln):
            nl=" ".join(t for t in ln.split() if not re.search(TAG,t,re.I) and not RX.search(t))
            removed.append(ln); 
            if nl.strip(): keep.append(nl)
            continue
        if len(ln)<=110: removed.append(ln); continue
        parts=re.split(r"(?<=[.!?…])\s+",ln); kp=[]
        for s in parts:
            if not RX.search(s): kp.append(s); continue
            f=prose_fix(s)
            if RX.search(f): removed.append(s)
            else: kp.append(f); removed.append("~"+s+"  =>  "+f)
        if kp: keep.append(" ".join(kp))
    t="\n".join(keep); t=re.sub(r"\n{3,}","\n\n",t).strip()
    return t, removed
