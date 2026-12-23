"""Cộng dồn số liệu Meta Ads theo mã video media. CHỈ ĐỌC (GET graph.facebook.com).

Dùng token của kết nối meta-ads-graph giống plugin meta-ads-graph. Không ghi, không tiêu tiền,
không bật/tắt/sửa gì trên Meta.
"""
from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path

GRAPH = "https://graph.facebook.com/v25.0"
CONNECTOR_ID = "meta-ads-graph"
CODE_RE = re.compile(r"^\s*([TC][A-Z]{2}\d{3})")
MESS = "onsite_conversion.messaging_conversation_started_7d"
MAP_REL = "bao-cao/media-sheet/map-video-ad.json"


def _connected_id():
    try:
        import mcp_store
        import oauth_mcp
    except Exception:
        return None
    for c in mcp_store.list_connections():
        if c.get("connector_id") == CONNECTOR_ID and oauth_mcp.status(c["id"]).get("connected"):
            return c["id"]
    return None


def _check():
    if not _connected_id():
        return "Chưa kết nối Facebook (Meta Ads). Vào trang Kết nối để đăng nhập."
    return None


async def _token():
    import oauth_mcp
    cid = _connected_id()
    if not cid:
        return None
    hdr = await oauth_mcp.auth_headers(cid)
    return (hdr.get("Authorization", "") or "").replace("Bearer ", "").strip() or None


async def _get(path, params, token):
    import httpx
    try:
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.get(f"{GRAPH}/{str(path).lstrip('/')}",
                            params={**(params or {}), "access_token": token})
        try:
            return r.json()
        except Exception:
            return {"error": {"message": f"HTTP {r.status_code}: {r.text[:200]}"}}
    except Exception as e:
        return {"error": {"message": f"{type(e).__name__}: {e}"}}


def _load_map(vault_root):
    """Trả (video_id -> mã, post_id -> mã) từ file map Javis tự ghi."""
    by_vid, by_post = {}, {}
    try:
        d = json.loads((Path(str(vault_root)) / MAP_REL).read_text(encoding="utf-8"))
        for code, v in (d.get("videos") or {}).items():
            for x in v.get("video_id") or []:
                by_vid[str(x)] = code
            for x in v.get("post_id") or []:
                by_post[str(x)] = code
    except Exception:
        pass
    return by_vid, by_post


def _ids(ad):
    cr = ad.get("creative") or {}
    vids = set()
    if cr.get("video_id"):
        vids.add(str(cr["video_id"]))
    vd = ((cr.get("object_story_spec") or {}).get("video_data") or {})
    if vd.get("video_id"):
        vids.add(str(vd["video_id"]))
    post = str(cr.get("effective_object_story_id") or "")
    return vids, post, cr.get("thumbnail_url") or ""


def _reasons(fb):
    """Lấy các câu lý do từ ad_review_feedback (dict lồng nhau, giá trị là chữ)."""
    out = []
    def walk(x):
        if isinstance(x, str):
            t = x.strip()
            if t and t not in out:
                out.append(t)
        elif isinstance(x, dict):
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    walk(fb)
    return out


async def _ads_of(act, since, until, token):
    tr = json.dumps({"since": since, "until": until})
    fields = ("name,effective_status,ad_review_feedback,"
              "creative{video_id,effective_object_story_id,thumbnail_url,"
              "object_story_spec{video_data{video_id}}},"
              "insights.time_range(" + tr + "){spend,actions}")
    out, after, err = [], None, None
    for _ in range(40):
        p = {"fields": fields, "limit": 100}
        if after:
            p["after"] = after
        d = await _get(f"{act}/ads", p, token)
        if isinstance(d, dict) and d.get("error"):
            e = d["error"]
            err = e.get("message") if isinstance(e, dict) else str(e)
            break
        out.extend(d.get("data") or [])
        after = (((d.get("paging") or {}).get("cursors") or {}).get("after"))
        if not (d.get("paging") or {}).get("next"):
            break
    return out, err


async def _totals(args, ctx):
    token = await _token()
    if not token:
        return "ERROR: " + (_check() or "chưa kết nối")
    args = args or {}
    since = str(args.get("since") or "2026-11-01").strip()
    until = str(args.get("until") or "").strip()
    if not until:
        import datetime
        until = datetime.date.today().isoformat()
    want = args.get("account_ids")
    if isinstance(want, str):
        want = [x.strip() for x in want.split(",") if x.strip()]
    d = await _get("me/adaccounts", {"fields": "account_id,name,amount_spent", "limit": 100}, token)
    if isinstance(d, dict) and d.get("error"):
        return "ERROR: Facebook API: " + str(d["error"].get("message"))
    accts = [a for a in (d.get("data") or []) if str(a.get("amount_spent") or "0") != "0"]
    if want:
        w = {x.replace("act_", "") for x in want}
        accts = [a for a in accts if a.get("account_id") in w]
    by_vid, by_post = _load_map(getattr(ctx, "vault_root", ""))
    sem = asyncio.Semaphore(4)

    async def one(a):
        async with sem:
            ads, err = await _ads_of("act_" + a["account_id"], since, until, token)
            return a, ads, err

    results = await asyncio.gather(*[one(a) for a in accts])
    tot, unmatched, errors, new_map = {}, [], [], {}
    n_ads = 0
    for a, ads, err in results:
        if err:
            errors.append({"act": a["account_id"], "name": a.get("name"), "error": err})
        for ad in ads:
            n_ads += 1
            ins = ((ad.get("insights") or {}).get("data") or [])
            spend = sum(float(i.get("spend") or 0) for i in ins)
            mess = 0
            for i in ins:
                for ac in i.get("actions") or []:
                    if ac.get("action_type") == MESS:
                        mess += int(float(ac.get("value") or 0))
            vids, post, thumb = _ids(ad)
            name = ad.get("name") or ""
            m = CODE_RE.match(name)
            code, how = None, None
            if m:
                code, how = m.group(1), "ten"
            else:
                for v in vids:
                    if v in by_vid:
                        code, how = by_vid[v], "video_id"
                        break
                if not code and post in by_post:
                    code, how = by_post[post], "post_id"
            dis = (ad.get("effective_status") in ("DISAPPROVED", "WITH_ISSUES")
                   and bool(ad.get("ad_review_feedback")))
            if not code:
                if spend > 0:
                    unmatched.append({"act": a["account_id"], "ad_id": ad.get("id"), "name": name[:60],
                                      "spend": int(spend), "video_id": sorted(vids)[:1], "post_id": post})
                continue
            if how == "ten":
                e = new_map.setdefault(code, {"video_id": set(), "post_id": set()})
                e["video_id"].update(vids)
                if post:
                    e["post_id"].add(post)
            t = tot.setdefault(code, {"spend": 0, "mess": 0, "ads": 0, "ads_co_chi_tieu": 0,
                                      "vpcs": 0, "vpcs_ly_do": [], "top_spend": -1, "top_thumb": ""})
            t["spend"] += int(spend)
            t["mess"] += mess
            t["ads"] += 1
            if spend > 0:
                t["ads_co_chi_tieu"] += 1
            if dis:
                t["vpcs"] += 1
                for r in _reasons(ad.get("ad_review_feedback")):
                    if r not in t["vpcs_ly_do"]:
                        t["vpcs_ly_do"].append(r)
            if spend > t["top_spend"] and thumb:
                t["top_spend"], t["top_thumb"] = spend, thumb
    for t in tot.values():
        t.pop("top_spend", None)
    unmatched.sort(key=lambda x: -x["spend"])
    return json.dumps({
        "khoang": [since, until], "so_tai_khoan_quet": len(accts), "so_ad_doc": n_ads,
        "theo_ma": dict(sorted(tot.items())),
        "ad_chua_ghep_co_chi_tieu": {"so_luong": len(unmatched), "tong_chi_tieu": sum(u["spend"] for u in unmatched),
                                     "top": unmatched[:25]},
        "map_moi_tu_ten_ad": {k: {"video_id": sorted(v["video_id"]), "post_id": sorted(v["post_id"])}
                              for k, v in new_map.items()},
        "loi_tai_khoan": errors,
    }, ensure_ascii=False)


def register(ctx):
    ctx.register_tool(
        name="meta_media_totals", min_mode="readonly", check_fn=_check, handler=_totals,
        description=("Cộng dồn chi phí, mess, số ad bị từ chối của mọi ad Meta theo MÃ video media "
                     "(CTC001, CKT002...). Ghép bằng tên ad hoặc video_id/post_id trong map-video-ad.json. "
                     "Chỉ đọc. Tham số: since, until (YYYY-MM-DD), account_ids (tùy chọn)."),
        schema={"type": "object", "properties": {
            "since": {"type": "string", "description": "Từ ngày YYYY-MM-DD (mặc định 2026-11-01)"},
            "until": {"type": "string", "description": "Đến ngày YYYY-MM-DD (mặc định hôm nay)"},
            "account_ids": {"type": "array", "items": {"type": "string"},
                            "description": "Giới hạn tài khoản act_<id> (bỏ trống = mọi tài khoản đã tiêu tiền)"}}},
    )
