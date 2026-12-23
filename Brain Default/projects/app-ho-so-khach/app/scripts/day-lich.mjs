// Đẩy định kỳ (12h, 21h): danh sách mã KH + tên (bảng 3 team) và tiền kế toán (Tong_hop) lên app.
// Dùng: node scripts/day-lich.mjs /tmp/x.json   (file tự bị xoá sau khi chạy)
// x.json: {ten_ma: [{ma_kh, ngay:'YYYY-MM-DD', ten}], tien: [{ma_kh, ngay_hen, gio, ten, dich_vu, tele, trang_thai, coc, doanh_thu, xn_gdvc}]}
// Chỉ in số đếm, không in tên hay SĐT.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {spawnSync} from 'node:child_process';
const f = process.argv[2];
const URL_APP = 'https://hs.byetri.vn';
const TOKEN = fs.readFileSync('/data/home/hoso-cai/javis_token', 'utf8').trim();
const xoa = p => { try { fs.writeFileSync(p, Buffer.alloc(fs.statSync(p).size)); fs.unlinkSync(p); } catch {} };
let d;
try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } finally { xoa(f); }
const kq = {};
const tm = (d.ten_ma || []).filter(r => r && r.ma_kh && r.ten && /^\d{4}-\d{2}-\d{2}$/.test(r.ngay || ''));
if (tm.length) {
  const r = await fetch(URL_APP + '/api/javis/ten-ma', {method: 'POST', headers: {authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json'}, body: JSON.stringify({rows: tm.slice(0, 5000)})});
  kq.ten_ma = {dong: tm.length, http: r.status, kq: r.ok ? await r.json() : (await r.text()).slice(0, 200)};
  // Tên hiển thị trên app (niêm phong bằng khoá chủ trên máy chủ): mỗi mã lấy tên mới nhất
  const ht = [...new Map(tm.map(x => [String(x.ma_kh).trim().toUpperCase().replace(/\s+/g, ''), {ma_kh: x.ma_kh, ten: x.ten}])).values()];
  const h = await fetch(URL_APP + '/api/javis/ho-ten', {method: 'POST', headers: {authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json'}, body: JSON.stringify({rows: ht.slice(0, 5000)})});
  kq.ho_ten = {http: h.status, kq: h.ok ? await h.json() : (await h.text()).slice(0, 200)};
}
if ((d.tien || []).length) {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hs-')), 'd.json');
  fs.writeFileSync(tmp, JSON.stringify(d.tien), {mode: 0o600});
  const p = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(import.meta.dirname, 'day-tien.mjs'), tmp],
    {env: {...process.env, HOSO_URL: URL_APP, JAVIS_TOKEN: TOKEN}, encoding: 'utf8'});
  xoa(tmp); fs.rmdirSync(path.dirname(tmp));
  let t; try { t = JSON.parse(p.stdout.trim().split('\n').pop()); t.loi = t.loi.length; } catch { t = {loi_chay: (p.stderr || p.stdout).slice(0, 300)}; }
  kq.tien = {dong: d.tien.length, ...t};
}
console.log(JSON.stringify(kq));
