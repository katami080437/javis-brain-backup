// Đẩy tiền từ sheet kế toán (Nhap_tien) lên app. Chạy trên máy Javis.
// Dùng: HOSO_URL=https://hoso.vd.vn JAVIS_TOKEN=... node scripts/day-tien.mjs dong.json
// dong.json: [{ma_kh, ngay_hen: 'YYYY-MM-DD', ten, tele, dich_vu, coc, doanh_thu, xn_gdvc}]
// ten (cột Tên KH) chỉ để app ghép ảnh nhóm Telegram: app lưu HMAC của tên, không lưu tên.
// Mỗi dòng được niêm phong bằng khoá CÔNG KHAI của chủ ngay tại đây: Javis khoá được nhưng không mở lại được.
// Dòng không đổi thì app bỏ qua; dòng sửa trên sheet thì app ghi phiếu mới thay phiếu cũ.
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as C from '../public/crypto.js';

const URL_APP = (process.env.HOSO_URL || '').replace(/\/$/, ''), TOKEN = process.env.JAVIS_TOKEN || '';
if (!URL_APP || !TOKEN || !process.argv[2]) { console.error('Thiếu HOSO_URL, JAVIS_TOKEN hoặc file dòng'); process.exit(2); }
const H = {authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json'};
const soAm = v => Math.round(Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0);
const so = v => Math.max(0, soAm(v));

const dong = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const k = await fetch(URL_APP + '/api/javis/khoa', {headers: H});
if (!k.ok) { console.error('Không lấy được khoá chủ:', k.status, await k.text()); process.exit(1); }
const pub = await C.nhapCongKhai((await k.json()).pub_chu);

const rows = [];
for (const d of dong) {
  const ma = String(d.ma_kh ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!ma || !/^\d{4}-\d{2}-\d{2}$/.test(d.ngay_hen || '')) continue;
  const nd = {ma_kh: ma, ho_ten: d.ten || null, ngay_hen: d.ngay_hen, tele: d.tele || null, dich_vu: d.dich_vu || null,
    gio: d.gio || null, trang_thai: d.trang_thai || null,
    coc: soAm(d.coc), so_tien: soAm(d.doanh_thu), xn_gdvc: soAm(d.xn_gdvc), nguon: d.nguon || 'Sheet kế toán (Nhap_tien)'};
  rows.push({khoa: ma + '|' + d.ngay_hen, dau: crypto.createHash('sha256').update(JSON.stringify(nd)).digest('hex'),
    ma_kh: ma, ngay: d.ngay_hen, ten: d.ten || null, tele: nd.tele, dich_vu: nd.dich_vu, so_tien: so(d.doanh_thu), env: await C.niemPhong(nd, {chu: pub})});
}

const tong = {moi: 0, sua: 0, giu: 0, ghep_them: 0, loi: []};
for (let i = 0; i < rows.length; i += 500) {
  const r = await fetch(URL_APP + '/api/javis/thu-tien', {method: 'POST', headers: H, body: JSON.stringify({rows: rows.slice(i, i + 500)})});
  if (!r.ok) { console.error('Lỗi đẩy lô', i, r.status, await r.text()); process.exit(1); }
  const x = await r.json();
  tong.moi += x.moi; tong.sua += x.sua; tong.giu += x.giu; tong.ghep_them += x.ghep_them || 0; tong.loi.push(...x.loi.map(l => ({...l, dong: l.dong + i})));
}
console.log(JSON.stringify(tong));
