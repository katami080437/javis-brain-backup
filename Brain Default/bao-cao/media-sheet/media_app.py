#!/usr/bin/env python3
"""Đọc / ghi bảng media trên app hồ sơ (hs.byetri.vn). Thay cho Google Sheet bảng media từ 31/12/2026.

Cách dùng:
  python3 media_app.py ds [TRĨ|CÔ BÉ] [--ra file.json]   -> danh sách video (JSON)
  python3 media_app.py ghi file.json                       -> ghi số / trạng thái, file là [{"tab":"TRĨ","ma":"TKT059","d":{...}}]
  python3 media_app.py ghi -                               -> đọc JSON từ stdin
  python3 media_app.py map                                 -> tải map mã video -> video_id/post_id từ app về map-video-ad.json
                                                              (app tự học map khi kéo Meta; chạy lệnh này TRƯỚC pos_sdt_theo_video)

Trường Javis được ghi (d): trang_thai, ghi_chu, da_sua, can_sua, chi, mess, sdt, vpcs, anh_meta,
cap_nhat, anh_dau, anh_xt, post_id, link_bai, ly_do_vpcs. Trường khác app từ chối (403).
Ghi trùng giá trị cũ thì app bỏ qua. Mỗi thay đổi đều vào lịch sử sửa của video (người sửa: Javis).
Kết quả WIN/FAIL, giá mess, giá SĐT, tháng do app tự tính, không ghi.
"""
import json, sys, urllib.request

URL = 'https://hs.byetri.vn/api/javis/media/'
KEY = open('/data/home/hoso-cai/media-app.key').read().strip()


def goi(duong, body):
    body = dict(body, key=KEY)
    rq = urllib.request.Request(URL + duong, data=json.dumps(body).encode(), headers={'content-type': 'application/json', 'user-agent': 'javis-media'})
    try:
        with urllib.request.urlopen(rq, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f'App báo lỗi {e.code}: {e.read().decode()[:300]}')


def main(a):
    if not a or a[0] not in ('ds', 'ghi', 'map'):
        sys.exit(__doc__)
    if a[0] == 'map':
        import os
        j = goi('ds', {'tab': 'TRĨ'})
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'map-video-ad.json')
        cu = json.load(open(f)) if os.path.exists(f) else {}
        vids = cu.get('videos', {})
        for c, x in (j.get('map') or {}).items():
            o = vids.setdefault(c, {'video_id': [], 'post_id': []})
            for k in ('video_id', 'post_id'):
                for y in x.get(k, []):
                    if y not in o.setdefault(k, []): o[k].append(y)
        cu['videos'] = vids
        json.dump(cu, open(f, 'w'), ensure_ascii=False, indent=1)
        print(f'Map có {len(vids)} mã, đã lưu {f}')
        return
    if a[0] == 'ds':
        ra = None
        if '--ra' in a:
            i = a.index('--ra'); ra = a[i + 1]; a = a[:i] + a[i + 2:]
        tab = a[1] if len(a) > 1 else None
        j = goi('ds', {'tab': tab} if tab else {})
        s = json.dumps(j, ensure_ascii=False)
        if ra:
            open(ra, 'w').write(s); print(f"Đã lưu {len(j['videos'])} video vào {ra}")
        else:
            print(s)
    else:
        src = sys.stdin.read() if len(a) < 2 or a[1] == '-' else open(a[1]).read()
        rows = json.loads(src)
        tong = {'doi': 0, 'loi': []}
        for i in range(0, len(rows), 400):
            j = goi('ghi', {'rows': rows[i:i + 400]})
            for k in j.get('kq', []):
                if k.get('loi'): tong['loi'].append(k)
                else: tong['doi'] += k.get('doi', 0)
        print(json.dumps(tong, ensure_ascii=False))


if __name__ == '__main__':
    main(sys.argv[1:])
