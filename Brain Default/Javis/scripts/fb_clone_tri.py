"""Clone bai TRI 1 sang TRI 2 va TRI 3 theo hang doi. Thay cho loop AI clone-tri-1-tri-2-sang-tri-3
(chu chot 15/12/2026: chuyen sang script giong Co be, it token).

Luat giu nguyen nhu loop:
- Moi page dich co queue.json + state.json RIENG (bao-cao/clone-tri-2, bao-cao/clone-tri-3).
- Moi src_id chi dang 1 lan len moi page (kiem da_dang).
- Moi luot moi page: run chan 2 bai (video, anh), run le 3 bai (video, anh, video); het loai nao lay bu loai kia.
- Viet lai nhe bang claude CLI (Sonnet); loi/khong dat kiem tra thi dang ban goc da sua ten benh vien.
- Noi cong tac hien tai: "Bệnh viện Đại Nam" (thay Vien Quan Y Trung Uong / BV Quan y Trung uong). Bo **.
- Video gan nut Gui tin nhan. Chi ghi state sau khi dang thanh cong.
- Loi tai media/dang: khong tang con tro; loi 3 lan lien tiep cung 1 bai thi bo qua bai do (ghi bo_qua).
- Loi spam/limit/temporarily blocked: dung page do trong luot nay.

Chay:  python fb_clone_tri.py          (lich goi; tach tien trinh con, cho toi 100s)
       python fb_clone_tri.py --dry    (chi liet ke bai se dang, KHONG dang)
       python fb_clone_tri.py --worker (tien trinh con lam viec that)
"""
import sys, os, json, re, time, asyncio, subprocess, importlib.util
from datetime import datetime, timedelta, timezone

sys.path[:0] = ["/app", "/app/server", "/app/system/plugins/meta-pages-graph"]
VAULT = "/brains/Brain Default"
BASE = f"{VAULT}/bao-cao"
LOCK = f"{BASE}/clone-tri-worker.lock"
PENDING = f"{BASE}/clone-tri-bao-cao-chua-gui.txt"
LOG = f"{BASE}/clone-tri-script-log.txt"
VN = timezone(timedelta(hours=7))
STOP_WORDS = ("spam", "giới hạn", "limit", "temporarily blocked")
CTA = json.dumps({"type": "MESSAGE_PAGE", "value": {"app_destination": "MESSENGER"}})
MAX_FAIL = 3
PAGES = [
    {"ten": "TRĨ 2", "ten_page": "Bác sĩ Toàn - Chuyên khoa Trĩ Bệnh viện Đại Nam", "page": "1363645636830786", "dir": f"{BASE}/clone-tri-2"},
    {"ten": "TRĨ 3", "ten_page": "Chuyên Khoa Trĩ - Bệnh Viện Đại Nam", "page": "101371959006548", "dir": f"{BASE}/clone-tri-3"},
]
HOSP_RX = re.compile(r"(Viện|Bệnh\s*viện)\s+Quân\s*[yY]\s+Trung\s*[uư]ơng", re.I)


def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class Ctx:
    vault_root = VAULT


def now():
    return datetime.now(VN)


def save(path, st):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def fix_text(msg):
    msg = (msg or "").replace("**", "")
    return HOSP_RX.sub("Bệnh viện Đại Nam", msg).strip()


REWRITE_PROMPT = """Viết lại NHẸ bài Facebook dưới đây cho page "{ten}": đổi vài từ, câu mở đầu hoặc thứ tự một vài ý nhỏ cho khác bản gốc.
Giữ nguyên ý, số liệu, hotline, địa chỉ, tên bác sĩ, emoji và hashtag. Nơi công tác hiện tại của bác sĩ là "Bệnh viện Đại Nam"; giữ nguyên quá trình đào tạo, công tác cũ (Học viện Quân Y, Bệnh viện Quân Y 103, 109).
Không dùng ký hiệu **. Không thêm cam kết y tế, con số hay thông tin mới. Giữ độ dài gần bản gốc.
CHỈ trả về nội dung bài đã viết lại, không giải thích, không mở đầu.

BÀI GỐC:
{msg}"""


def rewrite(msg, ten):
    """Tra (text, ghi_chu). Loi/khong dat -> ban goc da fix_text."""
    if not msg or len(msg) < 40:
        return msg, ""
    try:
        r = subprocess.run(["claude", "-p", "--model", "sonnet"], input=REWRITE_PROMPT.format(ten=ten, msg=msg),
                           capture_output=True, text=True, timeout=180, cwd="/tmp")
        out = fix_text(r.stdout or "")
    except Exception as e:
        return msg, f"viết lại lỗi ({type(e).__name__}), đăng bản gốc"
    if r.returncode != 0 or not out:
        return msg, "viết lại lỗi, đăng bản gốc"
    phones = set(re.findall(r"\d[\d .]{7,}\d", msg))
    ok = (0.6 * len(msg) <= len(out) <= 1.5 * len(msg)) \
        and all(re.sub(r"\D", "", ph) in re.sub(r"\D", "", out) for ph in phones) \
        and ("Đại Nam" in out or "Đại Nam" not in msg) and not HOSP_RX.search(out)
    return (out, "đã viết lại") if ok else (msg, "bản viết lại không đạt kiểm tra, đăng bản gốc")


def is_stop(s):
    s = str(s).lower()
    return any(w in s for w in STOP_WORDS)


def next_item(q, st, loai, skip):
    """Bai ke tiep chua dang thuoc loai (bo qua da_dang va bai da thu trong luot). Con tro st[key]
    tu nhay qua cac bai dau hang da dang; bai loi van giu con tro de luot sau thu lai."""
    lst, key = (q["video"], "next_video") if loai == "video" else (q["anh"], "next_photo")
    done = set(st.get("da_dang", [])) | set(st.get("bo_qua", []))
    while st[key] <= len(lst) and lst[st[key] - 1]["src_id"] in done:
        st[key] += 1
    for n in range(st[key], len(lst) + 1):
        it = lst[n - 1]
        if it["src_id"] not in done and it["src_id"] not in skip:
            return it, key, n
    return None, key, None


def plan(run):
    return ["video", "anh"] if run % 2 == 0 else ["video", "anh", "video"]


async def do_page(pg, p, mf, ptok, cache, dry):
    q = json.load(open(f"{pg['dir']}/queue.json"))
    spath = f"{pg['dir']}/state.json"
    st = json.load(open(spath))
    st.setdefault("da_dang", [])
    rep = []
    tok = ptok.get(pg["page"])
    if not tok and not dry:
        return [f"{pg['ten']}: LỖI không thấy page {pg['page']} trong các Trang đã kết nối."]
    skip = set()
    for want in plan(int(st.get("run", 0))):
        it, key, n = next_item(q, st, want, skip)
        if not it:
            it, key, n = next_item(q, st, "anh" if want == "video" else "video", skip)
        if not it:
            rep.append(f"{pg['ten']}: đã đăng xong toàn bộ hàng đợi.")
            break
        sid = it["src_id"]
        skip.add(sid)
        loai = "video" if key == "next_video" else "ảnh"
        if dry:
            rep.append(f"{pg['ten']}: sẽ đăng {loai} n={n} «{(it.get('message') or '').strip()[:60]}»")
            continue
        r = cache.get(sid)
        if r is None:
            raw = await mf._handler({"page_id": it.get("src_page", "891648370695417"), "post_id": sid}, Ctx())
            try:
                r = json.loads(raw)
            except Exception:
                r = {"ok": False, "raw": str(raw)[:150]}
            if not isinstance(r, dict):
                r = {"ok": False, "raw": str(raw)[:150]}
            cache[sid] = r
        media = r.get("media") or []
        bad = [m for m in media if m.get("error") or not m.get("file")]
        if not r.get("ok") or bad or not media:
            why = (bad[0].get("error") if bad else None) or r.get("error") or r.get("raw") or "không có media"
            rep.append(f"{pg['ten']}: LỖI tải media bài {sid}, chưa đăng: {str(why)[:150]}")
            fail(st, sid, rep, pg)
            save(spath, st)
            continue
        msg, vl = rewrite(fix_text(it.get("message") or r.get("message") or ""), pg["ten_page"])
        vids = [m["file"] for m in media if m.get("kind") == "video"]
        photos = [m["file"] for m in media if m.get("kind") == "photo"]
        if vids:
            kind = "video"
            out = await p._publish_video({"page_id": pg["page"], "video": vids[0], "message": msg}, Ctx())
        elif len(photos) == 1:
            kind = "ảnh"
            out = await p._publish_photo({"page_id": pg["page"], "photo": photos[0], "message": msg}, Ctx())
        else:
            kind = f"album {min(len(photos), 10)} ảnh"
            out = await p._publish_album({"page_id": pg["page"], "photos": photos[:10], "message": msg}, Ctx())
        try:
            o = json.loads(out)
        except Exception:
            o = {}
        if not (isinstance(o, dict) and o.get("ok")):
            rep.append(f"{pg['ten']}: LỖI đăng {kind}: {str(out)[:200]}")
            if is_stop(out):
                rep.append(f"{pg['ten']}: dừng page này trong lượt vì Facebook báo giới hạn/spam.")
                break
            fail(st, sid, rep, pg)
            save(spath, st)
            continue
        nut = ""
        if kind == "video":
            pid_ = f"video:{o.get('video_id')}"
            nut = "chưa gắn được nút"
            try:
                b = await p._post(str(o.get("video_id")), {"call_to_action": CTA}, tok)
                if isinstance(b, dict) and b.get("success"):
                    nut = "đã gắn nút Gửi tin nhắn"
            except Exception:
                pass
        else:
            pid_ = o.get("post_id") or o.get("photo_id") or "ok"
        st["da_dang"].append(sid)
        st.get("loi", {}).pop(sid, None)
        next_item(q, st, "video", set()); next_item(q, st, "anh", set())  # day con tro
        save(spath, st)
        rep.append(f"{pg['ten']}: đăng {kind}, id {pid_}" + (f", {nut}" if nut else "") + (f", {vl}" if vl else ""))
        await asyncio.sleep(20)
    if not dry:
        st["run"] = int(st.get("run", 0)) + 1
        save(spath, st)
    xong = set(st["da_dang"]) | set(st.get("bo_qua", []))
    con_v = sum(1 for x in q["video"] if x["src_id"] not in xong)
    con_a = sum(1 for x in q["anh"] if x["src_id"] not in xong)
    rep.append(f"{pg['ten']}: còn {con_v} video, {con_a} bài ảnh.")
    return rep


def fail(st, sid, rep, pg):
    loi = st.setdefault("loi", {})
    loi[sid] = loi.get(sid, 0) + 1
    if loi[sid] >= MAX_FAIL:
        st.setdefault("bo_qua", []).append(sid)
        loi.pop(sid, None)
        rep.append(f"{pg['ten']}: bài {sid} lỗi {MAX_FAIL} lần, bỏ qua bài này.")


async def work(dry=False):
    p = load("/app/system/plugins/meta-pages-graph/plugin.py", "mpg")
    mf = load("/data/state/plugins/fb-page-media-fetch/plugin.py", "mfetch")
    ptok = {}
    if not dry:
        tok = await p._token()
        if not tok:
            return "Clone Trĩ LỖI: chưa kết nối Trang Facebook."
        pages, err = await p._pages(tok)
        if err:
            return f"Clone Trĩ LỖI lấy Trang: {str(err)[:200]}"
        ptok = {str(x["id"]): x.get("access_token") for x in pages}
    cache, rep = {}, []
    for pg in PAGES:
        try:
            rep += await do_page(pg, p, mf, ptok, cache, dry)
        except Exception as e:
            rep.append(f"{pg['ten']}: LỖI script {type(e).__name__}: {e}")
    return "Clone Trĩ (script):\n" + "\n".join("- " + x for x in rep)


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
            txt = f"Clone Trĩ LỖI script: {type(e).__name__}: {e}"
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
        print(asyncio.run(work(dry=True)))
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
