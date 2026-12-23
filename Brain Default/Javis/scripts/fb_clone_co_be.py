"""Clone bai moi cua page goc Co be sang 6 page dich, lech ngay. Thay cho loop AI
clone-co-be-page-goc-lech-ngay (chu chot 12/12/2026: chuyen sang script, 0 token).

Luat giu nguyen nhu loop: moi cap (bai, page) dang 1 lan; moi page cach lan dang truoc >= 3 tieng;
toi da 3 bai/luot, moi page 1 bai/luot; chong trung theo dong tieu de dau tren page dich; xoa chu
cam bang clean(); video gan nut Gui tin nhan; loi spam/limit thi dung ca luot; chi ghi state sau
khi dang thanh cong. Buoc "viet lai nhe" goi claude CLI (Sonnet, it token); loi/khong dat kiem tra thi dang ban goc da clean().

Chay:  python fb_clone_co_be.py          (lich goi; tach tien trinh con, cho toi 100s)
       python fb_clone_co_be.py --dry    (chi tinh viec den han + chong trung, KHONG dang)
       python fb_clone_co_be.py --worker (tien trinh con lam viec that)
Scheduler chi cho script chay 120s nen viec dang de tien trinh con; neu con chay qua 100s thi bao cao
duoc gui o lan chay sau.
"""
import sys, os, json, re, time, asyncio, subprocess, importlib.util, unicodedata
from datetime import datetime, timedelta, timezone

sys.path[:0] = ["/app", "/app/server", "/app/system/plugins/meta-pages-graph"]
VAULT = "/brains/Brain Default"
D = f"{VAULT}/bao-cao/clone-co-be"
STATE = f"{D}/state.json"
LOCK = f"{D}/worker.lock"
PENDING = f"{D}/bao-cao-chua-gui.txt"
LOG = f"{D}/script-log.txt"
VN = timezone(timedelta(hours=7))
MAX_JOBS = 3
GAP_H = 3
STOP_WORDS = ("spam", "giới hạn", "limit", "temporarily blocked")
CTA = json.dumps({"type": "MESSAGE_PAGE", "value": {"app_destination": "MESSENGER"}})


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class Ctx:
    vault_root = VAULT


def now():
    return datetime.now(VN)


def parse_t(s):
    s = str(s).replace("+0000", "+00:00")
    return datetime.fromisoformat(s)


def norm_title(s):
    s = unicodedata.normalize("NFC", s or "").replace("**", "")
    s = "".join(ch for ch in s if unicodedata.category(ch)[0] in "LNZP")
    return re.sub(r"\s+", " ", s).strip().lower()


def first_line(msg):
    for ln in (msg or "").split("\n"):
        if ln.strip():
            return ln.strip()
    return ""


def save(st):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f, ensure_ascii=False, indent=1)
    os.replace(tmp, STATE)


REWRITE_PROMPT = """Viết lại NHẸ bài Facebook dưới đây cho page "{ten}": đổi vài từ, câu mở đầu hoặc thứ tự một vài ý nhỏ cho khác bản gốc.
Giữ nguyên ý, số liệu, hotline, địa chỉ, tên bác sĩ, emoji và hashtag. Không dùng ký hiệu **. Không thêm cam kết y tế, con số hay thông tin mới.
Giữ độ dài gần bản gốc. CHỈ trả về nội dung bài đã viết lại, không giải thích, không mở đầu.

BÀI GỐC:
{msg}"""


def rewrite(msg, ten, cr):
    """AI viet lai nhe (claude CLI, Sonnet). Loi/khong dat -> tra ban goc. Tra (text, ghi_chu)."""
    if not msg or len(msg) < 40:
        return msg, ""
    try:
        r = subprocess.run(["claude", "-p", "--model", "sonnet"], input=REWRITE_PROMPT.format(ten=ten, msg=msg),
                           capture_output=True, text=True, timeout=180, cwd="/tmp")
        out = (r.stdout or "").strip().replace("**", "")
    except Exception as e:
        return msg, f"viết lại lỗi ({type(e).__name__}), đăng bản gốc"
    if r.returncode != 0 or not out:
        return msg, "viết lại lỗi, đăng bản gốc"
    out, _ = cr.clean(out)
    phones = set(re.findall(r"\d[\d .]{7,}\d", msg))
    ok = (0.6 * len(msg) <= len(out) <= 1.5 * len(msg)) and not cr.RX.search(out) \
        and all(re.sub(r"\D", "", ph) in re.sub(r"\D", "", out) for ph in phones)
    return (out, "đã viết lại") if ok else (msg, "bản viết lại không đạt kiểm tra, đăng bản gốc")


def is_stop(s):
    s = str(s).lower()
    return any(w in s for w in STOP_WORDS)


def due_jobs(st, t):
    dich = {d["page"]: d for d in st["dich"]}
    jobs = []
    for q in st["queue"]:
        done = st.get("da_dang", {}).get(q["src_id"], {})
        day0 = parse_t(q["created_time"]).astimezone(VN).replace(hour=0, minute=0, second=0, microsecond=0)
        for pg, d in dich.items():
            if pg in done or pg == st["src_page"]:
                continue
            han = day0 + timedelta(days=d["lech_ngay"], hours=d["gio"])
            if t < han:
                continue
            last = st.get("lan_dang_cuoi", {}).get(pg)
            if last and t - parse_t(last) < timedelta(hours=GAP_H):
                continue
            jobs.append((han, q, pg, d.get("ten", pg)))
    jobs.sort(key=lambda x: x[0])
    out, used = [], set()
    for j in jobs:
        if j[2] in used:
            continue
        used.add(j[2])
        out.append(j)
        if len(out) >= MAX_JOBS:
            break
    return out


async def work(dry=False):
    p = load("/app/system/plugins/meta-pages-graph/plugin.py", "mpg")
    mf = load("/data/state/plugins/fb-page-media-fetch/plugin.py", "mfetch")
    cr = load(f"{VAULT}/Javis/scripts/fb_clean_rules.py", "cleanrules")
    st = json.load(open(STATE))
    rep = []
    if not st.get("src_xac_minh"):
        return "Clone Cô bé: chờ chủ xác nhận page gốc, chưa đăng gì."
    tok = await p._token()
    if not tok:
        return "Clone Cô bé LỖI: chưa kết nối Trang Facebook."
    pages, err = await p._pages(tok)
    if err:
        return f"Clone Cô bé LỖI lấy Trang: {str(err)[:200]}"
    ptok = {str(x["id"]): x.get("access_token") for x in pages}
    src = st["src_page"]
    if src not in ptok:
        return f"Clone Cô bé LỖI: không thấy page gốc {src} trong các Trang đã kết nối."

    # 1. Bai moi cua page goc
    feed = await p._get(f"{src}/feed", {"fields": "id,message,created_time", "limit": 15}, ptok[src])
    if isinstance(feed, dict) and feed.get("error"):
        return f"Clone Cô bé LỖI đọc page gốc: {str(feed['error'])[:200]}"
    cutoff = parse_t(st["cutoff"])
    have = {q["src_id"] for q in st["queue"]}
    moi = []
    for it in sorted(feed.get("data") or [], key=lambda x: x["created_time"]):
        if it["id"] in have or parse_t(it["created_time"]) < cutoff:
            continue
        q = {"src_id": it["id"], "created_time": it["created_time"], "tieu_de": first_line(it.get("message"))[:150]}
        st["queue"].append(q)
        moi.append(q)
    if moi and not dry:
        save(st)
    for q in moi:
        rep.append(f"- Bài mới vào hàng đợi: {q['tieu_de'] or q['src_id']}")

    # 2. Viec den han
    t = now()
    jobs = due_jobs(st, t)
    if dry:
        rep.append(f"[DRY] {len(jobs)} việc đến hạn lúc {t:%H:%M %d/%m}:")
    for han, q, pg, ten in jobs:
        sid = q["src_id"]
        # a. chong trung tren page dich
        tf = await p._get(f"{pg}/feed", {"fields": "id,message", "limit": 25}, ptok.get(pg, ""))
        if isinstance(tf, dict) and tf.get("error"):
            rep.append(f"- {ten}: LỖI đọc page đích, bỏ qua lượt này: {str(tf['error'])[:150]}")
            continue
        tt = norm_title(q.get("tieu_de"))
        if tt and any(norm_title(first_line(x.get("message"))) == tt for x in tf.get("data") or []):
            if dry:
                rep.append(f"  - {ten}: đã có bài trùng tiêu đề, sẽ đánh dấu da_co")
                continue
            st.setdefault("da_dang", {}).setdefault(sid, {})[pg] = "da_co"
            save(st)
            rep.append(f"- {ten}: đã có sẵn bài «{q.get('tieu_de','')[:60]}», đánh dấu da_co")
            continue
        if dry:
            rep.append(f"  - sẽ đăng «{q.get('tieu_de','')[:60]}» lên {ten} (hạn {han:%H:%M %d/%m})")
            continue
        # c. tai media
        raw = await mf._handler({"page_id": src, "post_id": sid}, Ctx())
        try:
            r = json.loads(raw)
        except Exception:
            r = {}
        if not isinstance(r, dict) or not r.get("ok"):
            rep.append(f"- {ten}: LỖI tải media bài {sid}, chưa đăng: {str(raw)[:150]}")
            continue
        media = r.get("media") or []
        bad = [m for m in media if m.get("error") or not m.get("file")]
        if bad:
            rep.append(f"- {ten}: LỖI media ({bad[0].get('error','thiếu file')}), chưa đăng")
            continue
        # b. chu: bo **, xoa cum cam
        msg = (r.get("message") or "").replace("**", "")
        msg, _removed = cr.clean(msg)
        if msg and cr.RX.search(msg):
            rep.append(f"- {ten}: chữ còn cụm bị cấm sau khi lọc, KHÔNG đăng bài {sid}")
            continue
        msg, vl = rewrite(msg, ten, cr)
        # d. dang
        vids = [m["file"] for m in media if m.get("kind") == "video"]
        photos = [m["file"] for m in media if m.get("kind") == "photo"]
        if vids:
            kind = "video"
            out = await p._publish_video({"page_id": pg, "video": vids[0], "message": msg}, Ctx())
        elif len(photos) == 1:
            kind = "ảnh"
            out = await p._publish_photo({"page_id": pg, "photo": photos[0], "message": msg}, Ctx())
        elif len(photos) > 1:
            kind = f"album {min(len(photos), 10)} ảnh"
            out = await p._publish_album({"page_id": pg, "photos": photos[:10], "message": msg}, Ctx())
        else:
            if not msg:
                rep.append(f"- {ten}: bài {sid} không có chữ lẫn media, bỏ qua")
                continue
            kind = "chữ"
            out = await p._publish({"page_id": pg, "message": msg}, Ctx())
        try:
            o = json.loads(out)
        except Exception:
            o = {}
        if not (isinstance(o, dict) and o.get("ok")):
            rep.append(f"- {ten}: LỖI đăng {kind}: {str(out)[:200]}")
            if is_stop(out):
                rep.append("Dừng cả lượt vì Facebook báo giới hạn/spam.")
                break
            continue
        if kind == "video":
            pid_ = f"video:{o.get('video_id')}"
            nut = "chưa gắn được nút"
            try:
                b = await p._post(str(o.get("video_id")), {"call_to_action": CTA}, ptok[pg])
                if isinstance(b, dict) and b.get("success"):
                    nut = "đã gắn nút Gửi tin nhắn"
            except Exception:
                pass
        else:
            pid_ = o.get("post_id") or o.get("photo_id") or "ok"
            nut = ""
        # e. ghi state ngay
        st.setdefault("da_dang", {}).setdefault(sid, {})[pg] = pid_
        st.setdefault("lan_dang_cuoi", {})[pg] = now().isoformat(timespec="seconds")
        save(st)
        rep.append(f"- Đăng «{q.get('tieu_de','')[:60]}» lên {ten}: {kind}, id {pid_}" + (f", {nut}" if nut else "") + (f", {vl}" if vl else ""))
    if not dry:
        st["run"] = int(st.get("run", 0)) + 1
        save(st)
    if not rep or (dry and len(rep) == 1 and not jobs):
        return "" if not dry else rep[0] + " không có."
    con = sum(1 for q in st["queue"] for d in st["dich"] if d["page"] not in st.get("da_dang", {}).get(q["src_id"], {}))
    return "Clone Cô bé (script):\n" + "\n".join(rep) + f"\nCòn {con} lượt đăng (bài x page) trong hàng đợi."


def pid_alive(pid):
    try:
        os.kill(pid, 0)
        return True
    except Exception:
        return False


def worker():
    with open(LOCK, "w") as f:
        f.write(str(os.getpid()))
    try:
        try:
            txt = asyncio.run(work())
        except Exception as e:
            txt = f"Clone Cô bé LỖI script: {type(e).__name__}: {e}"
        if txt:
            with open(PENDING, "a") as f:
                f.write(txt.strip() + "\n\n")
        with open(LOG, "a") as f:
            f.write(f"[{now():%Y-%m-%d %H:%M}] {txt or 'không có việc'}\n")
    finally:
        try:
            os.remove(LOCK)
        except Exception:
            pass


def take_pending():
    if not os.path.exists(PENDING):
        return ""
    txt = open(PENDING).read().strip()
    os.remove(PENDING)
    return txt


def main():
    if "--dry" in sys.argv:
        print(asyncio.run(work(dry=True)) or "Không có việc.")
        return
    if "--worker" in sys.argv:
        worker()
        return
    if os.path.exists(LOCK):
        try:
            busy = pid_alive(int(open(LOCK).read().strip() or 0))
        except Exception:
            busy = False
        if busy:
            print(take_pending() or "[SILENT]")
            return
        os.remove(LOCK)
    proc = subprocess.Popen([sys.executable, os.path.abspath(__file__), "--worker"],
                            stdout=subprocess.DEVNULL, stderr=open(LOG, "a"),
                            start_new_session=True, cwd=VAULT)
    for _ in range(100):
        if proc.poll() is not None:
            break
        time.sleep(1)
    print(take_pending() or "[SILENT]")


if __name__ == "__main__":
    main()
