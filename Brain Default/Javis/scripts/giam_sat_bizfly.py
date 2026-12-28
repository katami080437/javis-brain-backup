#!/usr/bin/env python3
"""Theo doi may chu app ho so (Bizfly 123.31.39.58). Chay 5 phut/lan.
Chi bao khi trang thai DOI (loi 2 lan lien tiep, hoac hoi phuc). Binh thuong in [SILENT]."""
import json, subprocess, time, urllib.request, ssl, os

STATE = "/data/home/hoso-cai/giam-sat-bizfly.json"
R = "/data/home/hoso-cai/r.py"
GIO_SAO_LUU = 30  # qua 30 tieng khong co ban sao luu moi = loi

REMOTE = r"""
echo "K=hoso $(systemctl is-active hoso)"
echo "K=caddy $(systemctl is-active caddy)"
echo "K=tgbot $(docker inspect -f '{{.State.Running}}' tgbot 2>/dev/null)"
echo "K=disk $(df --output=pcent / | tail -1 | tr -dc 0-9)"
f=$(ls -t /opt/hoso/backup/hoso-*.db 2>/dev/null | head -1); echo "K=bk $( [ -n "$f" ] && stat -c %Y "$f" || echo 0)"
echo "K=dangday $(pgrep -f 'rclone rcat' >/dev/null && echo 1 || echo 0)"
echo "K=ngoai $(python3 -c 'import json;print(json.load(open("/root/saoluu-ngoai.json")).get("luc",0))' 2>/dev/null || echo 0)"
"""


def web(url):
    try:
        with urllib.request.urlopen(url, timeout=20, context=ssl.create_default_context()) as r:
            return r.status == 200
    except Exception:
        return False


def kiem():
    loi = {}
    for d in ("hs.byetri.vn", "form.1conbot.com"):
        if not web(f"https://{d}/"):
            loi[f"web_{d}"] = f"Web {d} không mở được"
    try:
        out = subprocess.run(["python3", R], input=REMOTE, capture_output=True, text=True, timeout=90).stdout
    except Exception:
        out = ""
    k = dict(l[2:].split(" ", 1) for l in out.splitlines() if l.startswith("K=") and " " in l)
    if not k:
        loi["ssh"] = "Không SSH vào được máy chủ Bizfly"
        return loi
    if k.get("hoso") != "active":
        loi["hoso"] = "App hồ sơ (dịch vụ hoso) đang dừng"
    if k.get("caddy") != "active":
        loi["caddy"] = "Caddy (HTTPS) đang dừng"
    if k.get("tgbot") != "true":
        loi["tgbot"] = "Máy chủ Telegram (tgbot) đang dừng, bot không nhận tin"
    try:
        if int(k.get("disk", "0")) >= 85:
            loi["disk"] = f"Ổ đĩa đã đầy {k['disk']}%"
    except ValueError:
        pass
    now = time.time()
    for key, ten in (("bk", "Sao lưu trên máy"), ("ngoai", "Sao lưu sang Hostinger")):
        try:
            t = float(k.get(key, "0"))
        except ValueError:
            t = 0
        if key == "ngoai" and k.get("dangday") == "1":
            continue  # dang day ban moi sang Hostinger
        if now - t > GIO_SAO_LUU * 3600:
            loi[key] = f"{ten} quá {GIO_SAO_LUU} tiếng chưa có bản mới"
    return loi


def main():
    try:
        st = json.load(open(STATE))
    except Exception:
        st = {"dem": {}, "da_bao": []}
    loi = kiem()
    dem = {k: st["dem"].get(k, 0) + 1 for k in loi}
    da_bao = set(st.get("da_bao", []))
    moi = [k for k, n in dem.items() if n >= 2 and k not in da_bao]
    hoi_phuc = [k for k in da_bao if k not in loi]
    da_bao = (da_bao - set(hoi_phuc)) | set(moi)
    json.dump({"dem": dem, "da_bao": sorted(da_bao), "luc": int(time.time())}, open(STATE, "w"))
    os.chmod(STATE, 0o600)
    if not moi and not hoi_phuc:
        print("[SILENT]")
        return
    dong = []
    if moi:
        dong.append("⚠️ Máy chủ app hồ sơ (Bizfly) có lỗi:")
        dong += [f"- {loi[k]}" for k in moi]
    if hoi_phuc:
        dong.append("✅ Đã hồi phục: " + ", ".join(hoi_phuc))
    print("\n".join(dong))


if __name__ == "__main__":
    main()
