#!/usr/bin/env python3
"""Tai video Drive ve may chu Javis, dat ten file = tieu de YouTube.

Dung:
  python3 chuan-bi-video.py tai <ma> <link_drive> "<tieu de>"
  python3 chuan-bi-video.py khung <link_drive>      # anh luoi 8 khung de doc noi dung
  python3 chuan-bi-video.py don                       # xoa thu muc ngay cu hon 3 ngay
  python3 chuan-bi-video.py ghi <ma> "<tieu de>" <duong_dan_tuong_doi>   # ghi so da gui
  python3 chuan-bi-video.py ghidrive <ma> "<tieu de>" <drive_file_id>    # ghi so, ban chep Drive
  python3 chuan-bi-video.py cu                        # in drive_id ban chep cu hon 3 ngay chua xoa
  python3 chuan-bi-video.py daxoa <drive_file_id>     # danh dau da bo vao thung rac
"""
import json, os, re, shutil, subprocess, sys, datetime as dt

VAULT = "/brains/Brain Default"
GOC = os.path.join(VAULT, "youtube-hang-ngay")
SO = os.path.join(VAULT, "bao-cao/youtube/da-gui.json")
GIU_NGAY = 3


def file_id(link):
    m = re.search(r"/file/d/([\w-]+)", link) or re.search(r"[?&]id=([\w-]+)", link)
    if not m:
        sys.exit(f"LOI: khong lay duoc file ID tu link: {link}")
    return m.group(1)


def url_tai(link):
    return f"https://drive.usercontent.google.com/download?id={file_id(link)}&export=download&confirm=t"


def ten_an_toan(t):
    t = re.sub(r'[\\/:*?"<>|#%&{}$!`=@+]', "", t)
    return re.sub(r"\s+", " ", t).strip()[:95]


def hom_nay():
    return dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date()


def tai(ma, link, tieu_de):
    thu_muc = os.path.join(GOC, hom_nay().isoformat())
    os.makedirs(thu_muc, exist_ok=True)
    dich = os.path.join(thu_muc, ten_an_toan(tieu_de) + ".mp4")
    tam = dich + ".part"
    r = subprocess.run(["curl", "-sSL", "--fail", "--max-time", "600", "-o", tam, url_tai(link)])
    if r.returncode != 0:
        sys.exit(f"LOI: tai that bai ma {ma} (curl {r.returncode})")
    with open(tam, "rb") as f:
        dau = f.read(512).lower()
    if b"<html" in dau or b"<!doctype" in dau:
        os.remove(tam)
        sys.exit(f"LOI: ma {ma} file Drive chua de cong khai (nhan ve trang HTML)")
    os.replace(tam, dich)
    print(json.dumps({"ma": ma, "file": os.path.relpath(dich, VAULT),
                      "mb": round(os.path.getsize(dich) / 1048576, 1)}, ensure_ascii=False))


def khung(link):
    os.makedirs("/tmp/yt-khung", exist_ok=True)
    ra = f"/tmp/yt-khung/{file_id(link)}.jpg"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", url_tai(link), "-vf",
                    "fps=1/6,scale=360:-2,tile=4x2", "-frames:v", "1", "-q:v", "4", ra],
                   timeout=180, check=True)
    print(ra)


def don():
    if not os.path.isdir(GOC):
        return
    han = hom_nay() - dt.timedelta(days=GIU_NGAY)
    for d in os.listdir(GOC):
        try:
            if dt.date.fromisoformat(d) < han:
                shutil.rmtree(os.path.join(GOC, d))
                print("da xoa", d)
        except ValueError:
            pass


def ghi(ma, tieu_de, duong_dan):
    so = json.load(open(SO)) if os.path.exists(SO) else {}
    so[ma] = {"ngay": hom_nay().isoformat(), "tieu_de": tieu_de, "file": duong_dan}
    json.dump(so, open(SO, "w"), ensure_ascii=False, indent=1)
    print("da ghi", ma)


def _doc():
    return json.load(open(SO)) if os.path.exists(SO) else {}


def _luu(so):
    json.dump(so, open(SO, "w"), ensure_ascii=False, indent=1)


def ghidrive(ma, tieu_de, drive_id):
    so = _doc()
    so[ma] = {"ngay": hom_nay().isoformat(), "tieu_de": tieu_de, "drive_id": drive_id}
    _luu(so)
    print("da ghi", ma)


def cu():
    han = (hom_nay() - dt.timedelta(days=GIU_NGAY)).isoformat()
    for ma, v in _doc().items():
        if v.get("drive_id") and not v.get("da_xoa") and v["ngay"] < han:
            print(v["drive_id"], ma)


def daxoa(drive_id):
    so = _doc()
    for v in so.values():
        if v.get("drive_id") == drive_id:
            v["da_xoa"] = hom_nay().isoformat()
    _luu(so)
    print("ok")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["tai"] and len(a) == 4:
        tai(*a[1:])
    elif a[:1] == ["khung"] and len(a) == 2:
        khung(a[1])
    elif a[:1] == ["don"]:
        don()
    elif a[:1] == ["ghi"] and len(a) == 4:
        ghi(*a[1:])
    elif a[:1] == ["ghidrive"] and len(a) == 4:
        ghidrive(*a[1:])
    elif a[:1] == ["cu"]:
        cu()
    elif a[:1] == ["daxoa"] and len(a) == 2:
        daxoa(a[1])
    else:
        sys.exit(__doc__)
