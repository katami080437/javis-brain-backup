"""Canh C2765 len NAS cua chu roi tai ve media-tri/goc. Thoat 0 = da co file du, 2 = het gio, 3 = loi."""
import json, os, re, subprocess, sys, time
W = os.path.dirname(os.path.abspath(__file__)); D = os.path.dirname(W)
H = "https://dainam.synology.me:5001"
LINK = H + "/d/s/1BBRWecCQLALLLB0j9jFZquVoXIgcr4L/L-2xVPM4HbzWDPMjxHuhdz4WFhdAwKIh-RLDAL16yvw0"
PIN = open(W + "/pin").read().strip(); CK = W + "/c.txt"
DU = 4228101325; HAN = time.time() + float(sys.argv[1]) * 3600

def curl(*a, **k):
    return subprocess.run(["curl", "-sS", "-k", "--pinnedpubkey", PIN, "-b", CK, "-c", CK, *a], capture_output=True, text=True, **k)

def token():
    curl("-m", "40", "-o", "/dev/null", LINK)
    for l in open(CK):
        p = l.rstrip("\n").split("\t")
        if len(p) > 6 and p[5].startswith("drive-sharing-"): return p[6]
    raise RuntimeError("khong lay duoc token, link co the da tat")

def api(tk, **q):
    q = {"api": "SYNO.SynologyDrive.Files", "version": "2", "sharing_token": json.dumps(tk), **q}
    return [x for k, v in q.items() for x in ("--data-urlencode", f"{k}={v}")]

def tim():
    tk = token()
    r = curl("-m", "40", H + "/webapi/entry.cgi", *api(tk, method="list", path='"id:990705997456646153"', offset="0", limit="200", sort_by='"name"', sort_direction='"asc"'))
    j = json.loads(r.stdout)
    if not j.get("success"): raise RuntimeError(str(j)[:200])
    return tk, [i for i in j["data"]["items"] if re.search(r"c2765", i["name"], re.I) and i["type"] == "file"]

truoc = None; loi = 0
while time.time() < HAN:
    try:
        tk, fs = tim(); loi = 0
        if fs:
            f = max(fs, key=lambda i: i["size"]); s = f["size"]
            if s > 20_000_000 and (s == DU or s == truoc):   # du ban goc, hoac ban nhe da dung tang
                ten = "C2765" + os.path.splitext(f["name"])[1]; dich = f"{D}/{ten}"
                if os.path.exists(dich): print("DA CO", dich); sys.exit(0)
                tam = f"{D}/.nas-C2765.part"
                r = curl("-G", "--speed-limit", "10000", "--speed-time", "120", "-o", tam, "-w", "%{http_code}", H + "/webapi/entry.cgi",
                         *api(tk, method="download", files=json.dumps(["id:" + f["file_id"]]), force_download="true"))
                co = os.path.getsize(tam) if os.path.exists(tam) else 0
                ok = co == s and subprocess.run(["ffprobe", "-v", "error", tam]).returncode == 0
                if ok: os.rename(tam, dich); print("XONG", dich, co); sys.exit(0)
                print("tai hong", co, s, r.stdout, r.stderr[:200], flush=True)
            truoc = s
    except Exception as e:
        loi += 1; print("loi", loi, repr(e)[:250], flush=True)
        if loi >= 20: sys.exit(3)
    time.sleep(60)
print("HET GIO, NAS chua co C2765 du"); sys.exit(2)
