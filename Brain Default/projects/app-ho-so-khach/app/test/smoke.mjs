// Chạy thử trọn luồng trên CSDL tạm: npm test
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as C from '../public/crypto.js';
import * as totp from '../lib/totp.mjs';
import nodeCrypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'hoso-test-'));
const PORT = 18000 + Math.floor(Math.random() * 1000);
const JT = 'javis-token-thu-nghiem-0123456789abcdef';
const BASE = `http://127.0.0.1:${PORT}`;
let ok = 0, fail = 0;
const t = (ten, dk) => { if (dk) { ok++; console.log('  OK  ', ten); } else { fail++; console.log('  LOI ', ten); } };

// Telegram giả cho bot nhóm ảnh
import http from 'node:http';
const TG = {q: [], files: {}};
const tgSrv = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  const j = b ? JSON.parse(b) : {}, ok = r => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ok: true, result: r})); };
  if (req.url.endsWith('/getUpdates')) {
    for (let i = 0; i < 10 && !TG.q.some(u => u.update_id >= (j.offset || 0)); i++) await new Promise(r => setTimeout(r, 100));
    return ok(TG.q.filter(u => u.update_id >= (j.offset || 0)));
  }
  if (req.url.endsWith('/sendMessage')) { (TG.gui ||= []).push(j.text); return ok(true); }
  if (req.url.endsWith('/getFile')) return ok({file_path: 'photos/' + j.file_id + '.jpg'});
  if (req.url.includes('/file/bot')) { const id = req.url.split('/').pop().replace('.jpg', ''); return res.end(TG.files[id] || ''); }
  ok(true);
});
await new Promise(r => tgSrv.listen(0, '127.0.0.1', r));
const TG_API = 'http://127.0.0.1:' + tgSrv.address().port;
let tgUid = 1;
const tgTin = (chat, from, mid, extra) => TG.q.push({update_id: tgUid++, message: {message_id: mid, chat: {id: chat}, from: {id: from}, date: Math.floor(Date.now() / 1000), ...extra}});
const tgAnh = (chat, from, mid, caption) => { TG.files['f' + mid] = Buffer.from('FAKEJPEG-' + mid); tgTin(chat, from, mid, {photo: [{file_id: 'nho'}, {file_id: 'f' + mid}], caption}); };

const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.mjs'], {cwd: ROOT,
  env: {...process.env, PORT, DATA_DIR: DATA, COOKIE_SECURE: '0', SETUP_CODE: 'TEST123', JAVIS_TOKEN: JT, SHEET_TOKEN: 'S'.repeat(32), TRA_GIOI_HAN: '2', TELE_LICH_HEN: '1',
    TELEGRAM_BOT_TOKEN: 'tok', TELEGRAM_CHAT_ID: '1', NHOM_ANH: '-1009876543210', NHOM_KHO_XUAT: '-1005555', NHOM_KHO_NHAP: '-1006666', TELEGRAM_API: TG_API, BOT_DONG_SAU_MS: '1500'}, stdio: ['ignore', 'pipe', 'inherit']});
await new Promise(r => srv.stdout.on('data', d => { if (String(d).includes('chạy tại')) r(); }));

function phien() {
  const hu = new Map();
  const goi = async (method, url, body, extra = {}) => {
    const cookie = [...hu].map(([k, v]) => k + '=' + v).join('; ');
    const r = await fetch(BASE + url, {method, headers: {'content-type': 'application/json', 'x-hoso': '1', cookie, ...extra},
      body: body ? JSON.stringify(body) : undefined});
    for (const sc of r.headers.getSetCookie()) { const [k, v] = sc.split(';')[0].split('='); if (/Max-Age=0\b/.test(sc) || v === '') hu.delete(k); else hu.set(k, v); }
    return {code: r.status, j: await r.json().catch(() => null)};
  };
  return {get: u => goi('GET', u), post: (u, b, e) => goi('POST', u, b || {}, e), hu};
}
async function dangNhap(s, username, pw, otpSecret, buocLech = 1) {
  const {j} = await s.post('/api/auth/salt', {username});
  const d = await C.dauXuatMatKhau(pw, j.csalt);
  let r = await s.post('/api/auth/login', {username, auth: d.auth});
  if (r.j?.can_ma_cap && otpSecret?.ma) r = await s.post('/api/auth/login', {username, auth: d.auth, ma_cap: otpSecret.ma});
  else if (r.j?.can_otp) r = await s.post('/api/auth/login', {username, auth: d.auth, otp: totp.maTaiBuoc(otpSecret, totp.buocHienTai() + buocLech)});
  return {r, d};
}
async function doiMk(s, pwCu, pwMoi, me, lamsangPriv) {
  const cu = await C.dauXuatMatKhau(pwCu, me.csalt);
  const csalt = C.taoCsalt(), moi = await C.dauXuatMatKhau(pwMoi, csalt);
  const body = {auth_cu: cu.auth, csalt, auth: moi.auth};
  if (me.role === 'bacsi') {
    const k = (await s.get('/api/me/khoa')).j;
    body.boc = await C.bocKhoa(await C.moBocKhoa(k.boc, cu.wrap), moi.wrap);
  }
  return s.post('/api/me/doi-mat-khau', body);
}

try {
  console.log('1. Cài đặt chủ');
  const chu = phien();
  t('chưa cài thì can_setup', (await chu.get('/api/setup')).j.can_setup === true);
  const kpChu = await C.taoCapKhoa(), kpLs = await C.taoCapKhoa();
  const csalt = C.taoCsalt(), dChu = await C.dauXuatMatKhau('MatKhauChu#2026', csalt);
  const maKP = 'KP-' + C.hex(C.ngauNhien(10)), kp_salt = C.taoCsalt(), dKP = await C.dauXuatMatKhau(maKP, kp_salt);
  const pubChu = await C.xuatCongKhai(kpChu.publicKey), pubLs = await C.xuatCongKhai(kpLs.publicKey);
  const setupBody = {username: 'chu', ten_hien: 'Chủ', csalt, auth: dChu.auth, pub_chu: pubChu, pub_lamsang: pubLs,
    chu_priv_boc: await C.bocKhoa(kpChu.privateKey, dChu.wrap),
    lamsang_cho_chu: await C.niemPhongKhoaBiMat(kpLs.privateKey, {chu: kpChu.publicKey}),
    kp_salt, kp_auth: dKP.auth, chu_priv_boc_kp: await C.bocKhoa(kpChu.privateKey, dKP.wrap)};
  t('sai mã cài đặt bị chặn', (await phien().post('/api/setup', {...setupBody, code: 'SAI'})).code === 403);
  t('cài đặt đúng mã', (await chu.post('/api/setup', {...setupBody, code: 'test123'})).j?.ok);
  t('cài lần 2 bị chặn', (await phien().post('/api/setup', {...setupBody, code: 'TEST123'})).code === 409);
  t('chủ phải bật OTP trước', (await chu.get('/api/me')).j.trang_thai === 'bat_totp' && (await chu.get('/api/chu/users')).code === 403);
  const otpChu = (await chu.post('/api/me/totp/bat-dau')).j.secret;
  t('bật OTP chủ', (await chu.post('/api/me/totp/xac-nhan', {otp: totp.maTaiBuoc(otpChu, totp.buocHienTai())})).j?.ok);
  t('chủ đã đầy đủ', (await chu.get('/api/me')).j.trang_thai === 'ok');

  console.log('2. Chủ tạo nhân sự');
  const tao = async (username, role, pw, extra = {}) => {
    const cs = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, cs);
    const body = {username, role, ten_hien: username, csalt: cs, auth: d.auth, ...extra};
    if (role === 'bacsi') body.boc = await C.bocKhoa(kpLs.privateKey, d.wrap);
    return chu.post('/api/chu/users', body);
  };
  t('tạo tele', (await tao('hau', 'tele', 'tam1234', {tele_crm: 'Hậu'})).j?.ok);
  t('tạo lễ tân', (await tao('letan', 'letan', 'tam1234')).j?.ok);
  t('tạo kế toán', (await tao('ketoan', 'ketoan', 'tam1234')).j?.ok);
  t('tạo bác sĩ', (await tao('bs.an', 'bacsi', 'tam1234')).j?.ok);
  t('trùng tên bị chặn', (await tao('hau', 'tele', 'x')).code === 409);

  console.log('3. Javis nạp bảng mã KH từ CRM');
  const jv = (u, b, tok = JT) => fetch(BASE + u, {method: b ? 'POST' : 'GET', headers: {authorization: 'Bearer ' + tok, 'content-type': 'application/json'}, body: b && JSON.stringify(b)})
    .then(async r => ({code: r.status, j: await r.json()}));
  t('nạp CRM', (await jv('/api/javis/crm', {rows: [{ma_kh: '46550', tele: 'Hậu', dich_vu: 'Trĩ'}]})).j.n === 1);
  t('sai token Javis bị chặn', (await jv('/api/javis/tong', null, 'sai-token-sai-token-sai-token-123')).code === 401);

  const pubs = {chu: await C.nhapCongKhai(pubChu), lamsang: await C.nhapCongKhai(pubLs)};
  const SDT = '0912345678', TEN = 'Nguyễn Văn Thử';

  console.log('4. Tele gửi lịch hẹn');
  const tele = phien();
  await dangNhap(tele, 'hau', 'tam1234');
  t('chưa đổi MK thì chưa gửi được', (await tele.post('/api/phieu', {})).code === 403);
  t('tele đổi mật khẩu', (await doiMk(tele, 'tam1234', 'TeleHau#1', (await tele.get('/api/me')).j)).j?.ok);
  t('tra mã KH thấy CRM', (await tele.get('/api/khach/46550')).j.tele === 'Hậu');
  const lh = await tele.post('/api/phieu', {loai: 'lich_hen', ma_kh: '46550', sdt: SDT, tong: {ngay_hen: '2026-12-23'},
    env: await C.niemPhong({ma_kh: '46550', ngay_hen: '2026-12-23', gio: '09:00', ghi_chu: 'Khách hỏi giá'}, {chu: pubs.chu})});
  t('gửi lịch hẹn', !!lh.j?.ma_phieu);
  t('tele không gửi được hồ sơ điều trị', (await tele.post('/api/phieu', {loai: 'dieu_tri', ma_kh: '46550', env: {}})).code === 403);
  t('tele không tra hồ sơ được', (await tele.get('/api/tra/46550')).code === 403);
  t('thiếu header x-hoso bị chặn', (await tele.post('/api/phieu', {}, {'x-hoso': ''})).code === 403);

  console.log('5. Lễ tân gửi thông tin khách');
  const lt = phien();
  await dangNhap(lt, 'letan', 'tam1234');
  await doiMk(lt, 'tam1234', 'LeTan#1', (await lt.get('/api/me')).j);
  await dangNhap(lt, 'letan', 'LeTan#1');
  t('lễ tân đăng nhập bằng MK mới', (await lt.get('/api/me')).j.trang_thai === 'ok');
  const kd = await lt.post('/api/phieu', {loai: 'khach_den', ma_kh: '46550', sdt: SDT,
    env: await C.niemPhong({ma_kh: '46550', ho_ten: TEN, sdt: SDT, nam_sinh: 1985, dia_chi: 'Hà Nội'}, {chu: pubs.chu}),
    env_ls: await C.niemPhong({ma_kh: '46550', ho_ten: TEN, nam_sinh: 1985, gioi_tinh: 'Nam'}, pubs)});
  t('gửi khách đến', !!kd.j?.ma_phieu);

  console.log('6. Kế toán thu tiền và sửa phiếu');
  const kt = phien();
  await dangNhap(kt, 'ketoan', 'tam1234');
  await doiMk(kt, 'tam1234', 'KeToan#1', (await kt.get('/api/me')).j);
  const tt = await kt.post('/api/phieu', {loai: 'thu_tien', ma_kh: '46550', tong: {so_tien: 5000000},
    env: await C.niemPhong({ma_kh: '46550', so_tien: 5000000, hinh_thuc: 'CK'}, {chu: pubs.chu})});
  t('gửi thu tiền', !!tt.j?.ma_phieu);
  const sua = await kt.post('/api/phieu', {loai: 'thu_tien', ma_kh: '46550', sua_ma_phieu: tt.j.ma_phieu, tong: {so_tien: 6000000},
    env: await C.niemPhong({ma_kh: '46550', so_tien: 6000000, hinh_thuc: 'CK', ly_do_sua: 'gõ nhầm'}, {chu: pubs.chu})});
  t('sửa phiếu thu', !!sua.j?.ma_phieu);
  t('không sửa lại phiếu cũ lần 2', (await kt.post('/api/phieu', {loai: 'thu_tien', ma_kh: '46550', sua_ma_phieu: tt.j.ma_phieu, tong: {so_tien: 1},
    env: await C.niemPhong({}, {chu: pubs.chu})})).code === 409);
  t('đếm phiếu hôm nay', (await kt.get('/api/me/dem')).j.hom_nay === 2);
  t('kế toán không gửi ảnh được', (await kt.post('/api/phieu', {loai: 'thu_tien', ma_kh: '46550', tong: {so_tien: 1},
    env: await C.niemPhong({}, {chu: pubs.chu}), anh: [await C.niemPhong({}, {chu: pubs.chu})]})).code === 400);
  const tienTele = (await tele.get('/api/tele/tien')).j;
  t('tele thấy tiền khách của mình (đã tính phiếu sửa)', tienTele.tong === 6000000 && tienTele.rows[0]?.ma_kh === 'KH46550');
  t('tele không thấy tên, SĐT khách', !JSON.stringify(tienTele).includes(SDT) && !JSON.stringify(tienTele).includes('Thử'));
  t('lịch hẹn ngày đã qua bị chặn', (await tele.post('/api/phieu', {loai: 'lich_hen', ma_kh: '46550', tong: {ngay_hen: '2020-01-01'},
    env: await C.niemPhong({}, {chu: pubs.chu})})).code === 400);
  t('kế toán không xem được trang tiền tele', (await kt.get('/api/tele/tien')).code === 403);

  console.log('7. Bác sĩ: OTP, ghi hồ sơ, tra cứu');
  const bs = phien();
  await dangNhap(bs, 'bs.an', 'tam1234');
  t('bác sĩ đổi MK (bọc lại khoá lâm sàng)', (await doiMk(bs, 'tam1234', 'BacSi#1', (await bs.get('/api/me')).j)).j?.ok);
  t('bác sĩ phải bật OTP', (await bs.get('/api/me')).j.trang_thai === 'bat_totp');
  const otpBs = (await bs.post('/api/me/totp/bat-dau')).j.secret;
  await bs.post('/api/me/totp/xac-nhan', {otp: totp.maTaiBuoc(otpBs, totp.buocHienTai())});
  const bs2 = phien();
  const lg = await dangNhap(bs2, 'bs.an', 'BacSi#1', otpBs, 1);
  t('bác sĩ đăng nhập có OTP', lg.r.j?.ok && (await bs2.get('/api/me')).j.trang_thai === 'ok');
  t('dùng lại mã OTP cũ bị chặn', (await dangNhap(phien(), 'bs.an', 'BacSi#1', otpBs, 1)).r.code === 401);
  const anhGia = 'data:image/jpeg;base64,' + Buffer.from('anh-thu').toString('base64');
  const dt = await bs2.post('/api/phieu', {loai: 'dieu_tri', ma_kh: '46550',
    env: await C.niemPhong({ma_kh: '46550', chan_doan: 'Trĩ nội độ 2', thu_thuat: 'HCPT'}, pubs),
    anh: [await C.niemPhong({src: anhGia}, pubs)]});
  t('gửi hồ sơ điều trị kèm ảnh', !!dt.j?.ma_phieu);
  const tra = await bs2.get('/api/tra/46550');
  t('tra theo mã KH ra 2 phiếu', tra.j?.phieu?.length === 2);
  const khoaBs = await C.moBocKhoa((await bs2.get('/api/me/khoa')).j.boc, lg.d.wrap);
  const mo = await Promise.all(tra.j.phieu.map(p => C.moNiemPhong(p.env, 'lamsang', khoaBs)));
  t('bác sĩ đọc được chẩn đoán', mo.some(x => x.chan_doan === 'Trĩ nội độ 2'));
  t('bác sĩ thấy tên nhưng KHÔNG thấy SĐT', mo.some(x => x.ho_ten === TEN) && !JSON.stringify(mo).includes(SDT));
  const anh = await bs2.get('/api/anh/' + tra.j.phieu.find(p => p.anh.length).anh[0]);
  t('bác sĩ mở được ảnh', (await C.moNiemPhong(anh.j.env, 'lamsang', khoaBs)).src === anhGia);
  await bs2.get('/api/tra/46549');
  t('vượt giới hạn tra trong ngày bị chặn', (await bs2.get('/api/tra/46548')).code === 429);
  t('tra lại mã đã tra vẫn được', (await bs2.get('/api/tra/46550')).code === 200);

  console.log('8. Chủ đọc toàn bộ');
  const ds = (await chu.get('/api/chu/phieu')).j.phieu;
  const privChu = await C.moBocKhoa((await chu.get('/api/me/khoa')).j.chu_priv_boc, dChu.wrap);
  const tatCa = await Promise.all(ds.map(p => C.moNiemPhong(p.env, 'chu', privChu)));
  t('chủ mở được cả 5 phiếu', tatCa.length === 5);
  t('chủ thấy SĐT', tatCa.some(x => x.sdt === SDT));
  const ls = await C.moKhoaBiMatDaNiemPhong((await chu.get('/api/me/khoa')).j.lamsang_cho_chu, 'chu', privChu);
  t('chủ mở được khoá lâm sàng (để cấp cho bác sĩ mới)', !!ls);
  const tong = (await chu.get('/api/chu/tong')).j;
  t('số tổng: doanh thu lấy phiếu đã sửa', tong.tong.doanh_thu === 6000000 && tong.tong.thu_tien === 1);
  t('số tổng: lịch hẹn theo ngày hẹn', (await chu.get('/api/chu/tong?tu=2026-12-01&den=2027-01-31')).j.hen_theo_ngay_hen['2026-12-23'] === 1);
  t('nhật ký tra cứu có ghi', (await chu.get('/api/chu/tra-log')).j.log.length >= 4);
  t('nhân viên không vào được trang chủ', (await kt.get('/api/chu/phieu')).code === 403);

  console.log('9. Javis chỉ thấy số tổng');
  const jt = await jv('/api/javis/tong');
  const s = JSON.stringify(jt.j);
  t('Javis đọc được doanh thu tổng', jt.j.tong.doanh_thu === 6000000);
  t('Javis KHÔNG thấy mã KH / tên / SĐT', !s.includes('46550') && !s.includes(SDT) && !s.includes('Thử'));
  t('Javis thấy theo tele và dịch vụ', jt.j.chi_tiet.some(x => x.tele === 'Hậu' && x.dich_vu === 'Trĩ'));

  console.log('9b. Javis đẩy tiền từ sheet kế toán');
  const fDong = path.join(DATA, 'dong.json');
  const dayTien = async dong => {
    fs.writeFileSync(fDong, JSON.stringify(dong));
    const p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'scripts/day-tien.mjs', fDong], {cwd: ROOT,
      env: {...process.env, HOSO_URL: BASE, JAVIS_TOKEN: JT}});
    let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    await new Promise(r => p.on('close', r));
    try { return JSON.parse(out.trim().split('\n').pop()); } catch { return {out}; }
  };
  const dongKT = [{ma_kh: 'KH777', ngay_hen: '2026-12-20', tele: 'Nga', dich_vu: 'Trĩ', coc: '500.000', doanh_thu: '12.000.000', xn_gdvc: '300.000'},
    {ma_kh: '46550', ngay_hen: '2026-12-21', tele: 'Hậu', dich_vu: 'Trĩ', doanh_thu: '1.000.000'}];
  const dt1 = await dayTien(dongKT);
  t('đẩy lần đầu: 2 phiếu mới', dt1.moi === 2 && dt1.loi?.length === 0);
  const dt2 = await dayTien(dongKT);
  t('đẩy lại y nguyên: không trùng', dt2.moi === 0 && dt2.giu === 2);
  dongKT[0].doanh_thu = '15.000.000';
  const dt3 = await dayTien(dongKT);
  t('sheet sửa số: phiếu mới thay phiếu cũ', dt3.sua === 1 && dt3.giu === 1);
  const tg = (await jv('/api/javis/tong?tu=2026-12-20&den=2026-12-20')).j;
  t('số tổng theo ngày hẹn lấy số đã sửa', tg.tong.doanh_thu === 15000000 && tg.chi_tiet.some(x => x.tele === 'Nga'));
  const ds2 = (await chu.get('/api/chu/phieu')).j.phieu.filter(p => p.role === 'javis' && !p.thay_boi);
  const mo2 = await Promise.all(ds2.map(p => C.moNiemPhong(p.env, 'chu', privChu)));
  t('chủ mở được phiếu từ sheet (có cọc, XN)', mo2.some(x => x.ma_kh === 'KH777' && x.so_tien === 15000000 && x.coc === 500000 && x.xn_gdvc === 300000));
  t('tài khoản hệ thống không hiện ở Nhân sự', !(await chu.get('/api/chu/users')).j.users.some(u => u.role === 'javis'));
  t('không đăng nhập được bằng tài khoản hệ thống', (await phien().post('/api/auth/login', {username: '#javis', auth: '0'.repeat(64)})).code !== 200);
  const sh = (body, tk = 'S'.repeat(32)) => fetch(BASE + '/api/sheet/day', {method: 'POST', headers: {authorization: 'Bearer ' + tk, 'content-type': 'application/json'}, body: JSON.stringify(body)});
  const sk1 = await (await sh({loai: 'ke_toan', rows: dongKT})).json();
  t('sheet tự đẩy: dòng đã có từ Javis được giữ, không tạo trùng', sk1.giu === 2 && sk1.moi === 0 && sk1.sua === 0 && sk1.ten.ten_ma.bo === 0);
  dongKT[1].doanh_thu = '2.000.000';
  const sk2 = await (await sh({loai: 'ke_toan', rows: dongKT})).json();
  t('sheet tự đẩy: dòng sửa thay phiếu cũ', sk2.sua === 1 && sk2.giu === 1);
  const st1 = await (await sh({loai: 'team', rows: [{ma_kh: '99001', ngay: '2026-12-21', ten: 'Trần Thị Thử'}]})).json();
  const st2 = await (await sh({loai: 'team', rows: [{ma_kh: '99001', ngay: '2026-12-21', ten: 'Trần Thị Thử'}]})).json();
  t('sheet team: thêm mã KH (thêm tiền tố KH) và tên hiển thị, lần 2 không niêm phong lại', st1.ten_ma.them > 0 && st1.ho_ten.n === 1 && st2.ten_ma.them === 0 && st2.ho_ten.n === 0);
  t('sheet: token Javis không dùng được, sai token 401', (await sh({loai: 'team', rows: []}, JT)).status === 401);
  t('sheet: token sheet không đọc được gì của Javis', (await fetch(BASE + '/api/javis/tong', {headers: {authorization: 'Bearer ' + 'S'.repeat(32)}})).status === 401);
  t('sai token không đẩy được', (await fetch(BASE + '/api/javis/thu-tien', {method: 'POST', headers: {authorization: 'Bearer sai', 'content-type': 'application/json'}, body: '{"rows":[]}'})).status === 401);
  t('dòng thiếu niêm phong bị từ chối', (await (await fetch(BASE + '/api/javis/thu-tien', {method: 'POST', headers: {authorization: 'Bearer ' + JT, 'content-type': 'application/json'},
    body: JSON.stringify({rows: [{khoa: 'x', dau: 'y', ma_kh: 'KH1', ngay: '2026-12-21', so_tien: 1}]})})).json()).loi.length === 1);

  console.log('9c. Ảnh nhóm Telegram ghép vào mã KH');
  const homNay = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).format(new Date());
  await dayTien([{ma_kh: 'KH888', ngay_hen: homNay, ten: 'Bùi Khắc Hùng', tele: 'Nga', doanh_thu: '800.000'}]);
  tgAnh(-1009876543210, 7, 100); tgAnh(-1009876543210, 7, 101);
  tgTin(-1009876543210, 7, 102, {text: 'BÙI KHẮC HÙNG team 1 - 800k khám trĩ ck'});
  tgAnh(-1009876543210, 8, 110, 'Nguyễn Văn Lạ 2tr');
  tgAnh(-1001111111111, 9, 120, 'Nhóm khác không đọc');
  const doi = async (fn, ms = 8000) => { for (let i = 0; i < ms / 200; i++) { if (await fn()) return true; await new Promise(r => setTimeout(r, 200)); } return false; };
  const gtCua = async () => (await chu.get('/api/chu/phieu')).j.phieu.filter(p => p.loai === 'giay_to');
  t('bot cất album 2 ảnh + chú thích, ghép đúng mã', await doi(async () => (await gtCua()).length === 1));
  t('bộ không khớp tên vào hàng chờ', await doi(async () => (await chu.get('/api/chu/giay-to-cho')).j.cho.length === 1));
  const gt = (await gtCua())[0];
  const ndGt = {...await C.moNiemPhong(gt.env_phu, 'chu', privChu), ...await C.moNiemPhong(gt.env, 'chu', privChu)};
  t('chủ mở được: mã KH + chú thích', ndGt.ma_kh === 'KH888' && ndGt.chu_thich.includes('BÙI KHẮC HÙNG'));
  t('chủ mở được 2 ảnh', gt.anh.length === 2 && (await C.moNiemPhong((await chu.get('/api/anh/' + gt.anh[0])).j.env, 'chu', privChu)).src.startsWith('data:image/jpeg;base64,'));
  t('bác sĩ không mở được ảnh giấy tờ', (await bs2.get('/api/anh/' + gt.anh[0])).code === 404);
  const tho = ['hoso.db', 'hoso.db-wal'].map(f => { try { return fs.readFileSync(path.join(DATA, f)).toString('utf8'); } catch { return ''; } }).join('');
  t('CSDL không chứa tên trong chú thích', !tho.includes('KHẮC') && !tho.includes('BUI KHAC') && !tho.includes('Lạ'));
  t('ảnh nhóm khác bị bỏ qua', (await chu.get('/api/chu/giay-to-cho')).j.cho.length === 1 && (await gtCua()).length === 1);
  const dt4 = await dayTien([{ma_kh: 'KH999', ngay_hen: homNay, ten: 'Nguyễn Văn Lạ', doanh_thu: '2.000.000'}]);
  t('Javis nạp thêm tên: hàng chờ tự ghép', dt4.ghep_them === 1 && (await chu.get('/api/chu/giay-to-cho')).j.cho.length === 0);
  const PB = (await import('../public/giayto.js')).PHIEN_BAN;
  const nap = b => chu.post('/api/chu/giay-to', {chat: '9876543210', luc: Date.now(), anh: [], pb: PB, ...b});
  const anhNap = [await C.niemPhong({src: 'data:image/jpeg;base64,AAAA'}, {chu: pubs.chu})];
  t('tab chạy code cũ (sai phiên bản) bị chặn nạp', (await chu.post('/api/chu/giay-to', {chat: '1', khoa: '77', luc: 1, anh: []})).code === 409);
  t('nạp lịch sử: bộ bot đã cất thì bỏ qua', (await nap({khoa: '100', chu_thich: 'x', anh: anhNap})).j?.trung === true);
  t('nạp lịch sử: bộ mới không khớp vào hàng chờ', (await nap({khoa: '500', chu_thich: 'Khách Lạ Hoắc 1tr', anh: anhNap})).j?.ghep === false);
  const c1 = (await chu.get('/api/chu/giay-to-cho')).j.cho[0];
  t('chủ ghép tay vào mã KH', (await chu.post('/api/chu/giay-to-cho/' + c1.id, {ma_kh: '46550'})).j?.ok && (await chu.get('/api/chu/giay-to-cho')).j.cho.length === 0);
  t('nhân viên không nạp được giấy tờ', (await kt.post('/api/chu/giay-to', {khoa: '9', chat: '1', luc: 1, anh: anhNap})).code === 403);
  t('số tổng không đếm giấy tờ, không lỗi', (await jv('/api/javis/tong')).j?.tong?.giay_to === undefined);

  console.log('9d. Tin chữ trong nhóm vào lịch sử khách');
  const G = -1009876543210, soGt = async ma => { let n = 0; for (const p of await gtCua()) { if ((await C.moNiemPhong(p.env, 'chu', privChu)).ma_kh === ma) n++; } return n; };
  const choN = async () => (await chu.get('/api/chu/giay-to-cho')).j.cho.length;
  const n888 = await soGt('KH888');
  tgTin(G, 21, 300, {text: 'Bàn giao khách mới: anh Tư, sđt 0912 345 678, trĩ hỗn hợp độ 3, hẹn sáng mai'});
  t('tin chữ có SĐT lạ vào hàng chờ', await doi(async () => await choN() === 1));
  tgTin(G, 22, 301, {text: 'Khách đã đến, bác sĩ khám xong, chốt gói 12tr', reply_to_message: {message_id: 300}});
  tgTin(G, 21, 302, {text: 'ok'});
  tgTin(G, 25, 306, {text: 'Đã gọi xác nhận', reply_to_message: {message_id: 300}});
  await new Promise(r => setTimeout(r, 1500));
  t('tin trả lời tin chưa ghép (kể cả ngắn) vào hàng chờ, tin "ok" bị bỏ', await choN() === 3);
  const cTin = (await chu.get('/api/chu/giay-to-cho')).j.cho.find(c => c.anh.length === 0 && true);
  const ndC = await C.moNiemPhong(cTin.env, 'chu', privChu);
  const goc = (await chu.get('/api/chu/giay-to-cho')).j.cho;
  let idGoc; for (const c of goc) if ((await C.moNiemPhong(c.env, 'chu', privChu)).chu_thich.includes('0912 345 678')) idGoc = c.id;
  t('chủ đọc được nội dung tin chữ', !!ndC.chu_thich && !!idGoc);
  const gh = (await chu.post('/api/chu/giay-to-cho/' + idGoc, {ma_kh: 'KH888'})).j;
  t('ghép tay tin bàn giao kéo theo tin trả lời', gh?.ok && gh.ghep_them === 2 && await choN() === 0 && await soGt('KH888') === n888 + 3);
  tgTin(G, 23, 303, {text: 'Khách 0912.345.678 hỏi lịch tái khám'});
  t('tin sau có cùng SĐT tự vào khách', await doi(async () => await soGt('KH888') === n888 + 4));
  tgTin(G, 24, 304, {text: 'Lễ tân báo: khách Bùi Khắc Hùng đã tới quầy lúc 9h'});
  t('tin chữ nhắc tên khách (giữa câu) tự vào khách', await doi(async () => await soGt('KH888') === n888 + 5));
  tgTin(G, 24, 305, {text: 'Ừ', reply_to_message: {message_id: 304}});
  t('trả lời tin đã ghép tự theo khách', await doi(async () => await soGt('KH888') === n888 + 6));
  TG.gui = [];
  tgTin(1, 1, 50, {text: 'Khách gọi lại số 0912345678 xin dời lịch', forward_origin: {type: 'hidden_user', sender_user_name: 'Lễ tân A', date: Math.floor(Date.now() / 1000)}}); TG.q.at(-1).message.chat.type = 'private';
  t('chủ chuyển tiếp tin cho bot: tự vào khách + bot báo lại', await doi(async () => await soGt('KH888') === n888 + 7 && TG.gui.some(x => x.includes('1 khách'))));
  tgTin(777, 777, 51, {text: 'Người lạ nhắn bot 0912345678 cài cắm', forward_date: 1}); TG.q.at(-1).message.chat.type = 'private';
  await new Promise(r => setTimeout(r, 1200));
  t('người khác nhắn riêng bot bị bỏ qua', await soGt('KH888') === n888 + 7);
  const tim = async q => (await chu.get('/api/chu/tim?q=' + encodeURIComponent(q))).j;
  const moMa = async r => new Set(await Promise.all(r.khach.flatMap(k => k.phieu).map(async p => (await import('../public/giayto.js')).chuanMa((await C.moNiemPhong(p.env, 'chu', privChu)).ma_kh))));
  const rS = await moMa(await tim('0912 345 678')); t('chủ tra theo SĐT ra mọi khách có SĐT đó', rS.has('KH888') && rS.has('KH46550') && rS.size === 2);
  t('chủ tra theo họ tên ra đúng khách', [...await moMa(await tim('bùi khắc hùng'))].join() === 'KH888');
  t('chủ tra theo mã KH ra lịch sử', (await tim('kh888')).khach[0]?.phieu.length >= 7);
  t('tra không khớp: rỗng', (await tim('0999999999')).khach.length === 0);
  t('nhân viên không tra được', (await kt.get('/api/chu/tim?q=KH888')).code === 403);
  t('thống kê cho chủ', (await chu.get('/api/chu/thong-ke')).j?.khach >= 2);
  const tho2 = ['hoso.db', 'hoso.db-wal'].map(f => { try { return fs.readFileSync(path.join(DATA, f)).toString('utf8'); } catch { return ''; } }).join('');
  t('CSDL không chứa SĐT hay nội dung tin', !tho2.includes('0912345678') && !tho2.includes('345 678') && !tho2.includes('anh Tư') && !tho2.includes('dời lịch'));

  console.log('10. Khôi phục mật khẩu chủ bằng mã khôi phục');
  const kp = phien();
  t('sai mã khôi phục bị chặn', (await kp.post('/api/khoi-phuc/mo', {kp_auth: '0'.repeat(64)})).code === 403);
  const ks = (await kp.get('/api/khoi-phuc/muoi')).j.kp_salt, dk = await C.dauXuatMatKhau(maKP, ks);
  const boc = (await kp.post('/api/khoi-phuc/mo', {kp_auth: dk.auth})).j.chu_priv_boc_kp;
  const priv2 = await C.moBocKhoa(boc, dk.wrap);
  const cs2 = C.taoCsalt(), d2 = await C.dauXuatMatKhau('MatKhauMoi#2027', cs2);
  t('đặt lại MK chủ', (await kp.post('/api/khoi-phuc/dat', {kp_auth: dk.auth, csalt: cs2, auth: d2.auth, chu_priv_boc: await C.bocKhoa(priv2, d2.wrap)})).j?.ok);
  const chu2 = phien();
  t('chủ đăng nhập MK mới + OTP', (await dangNhap(chu2, 'chu', 'MatKhauMoi#2027', otpChu, 1)).r.j?.ok);
  const priv3 = await C.moBocKhoa((await chu2.get('/api/me/khoa')).j.chu_priv_boc, d2.wrap);
  t('vẫn mở được dữ liệu cũ', (await C.moNiemPhong(ds[0].env, 'chu', priv3)).ma_kh === '46550');
  t('phiên cũ của chủ bị huỷ', (await chu.get('/api/me')).code === 401);

  console.log('11. Khoá khi sai nhiều lần');
  for (let i = 0; i < 5; i++) await dangNhap(phien(), 'hau', 'sai-mk');
  t('sai 5 lần thì khoá 15 phút', (await dangNhap(phien(), 'hau', 'TeleHau#1')).r.code === 429);

  console.log('12. Nhiều nhân sự gửi cùng lúc');
  const nv = [];
  for (let i = 0; i < 6; i++) {
    const role = i % 2 ? 'ketoan' : 'letan', pw = 'tam' + i + 'xyz';
    const cs = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, cs);
    await chu2.post('/api/chu/users', {username: 'nv' + i, role, csalt: cs, auth: d.auth});
    const s = phien(); await dangNhap(s, 'nv' + i, pw); await doiMk(s, pw, 'MoiMoi#' + i, (await s.get('/api/me')).j);
    nv.push({s, role});
  }
  const truoc = (await chu2.get('/api/chu/tong')).j.tong;
  const envMau = await C.niemPhong({ma_kh: '1'}, {chu: pubs.chu});
  const bd = Date.now();
  const kq = await Promise.all(nv.flatMap(({s, role}) => Array.from({length: 25}, (_, k) => s.post('/api/phieu', role === 'ketoan'
    ? {loai: 'thu_tien', ma_kh: String(47000 + k), tong: {so_tien: 100000}, env: envMau}
    : {loai: 'khach_den', ma_kh: String(47000 + k), env: envMau}))));
  const sau = (await chu2.get('/api/chu/tong')).j.tong;
  t(`150 phiếu từ 6 người gửi cùng lúc đều thành công (${Date.now() - bd} ms)`, kq.every(r => r.code === 200 && r.j.ma_phieu));
  t('không mất phiếu nào', sau.khach_den - truoc.khach_den === 75 && sau.thu_tien - truoc.thu_tien === 75 && sau.doanh_thu - truoc.doanh_thu === 7500000);
  t('mã phiếu không trùng', new Set(kq.map(r => r.j.ma_phieu)).size === 150);

  console.log('12b. Mã KH và biến thể tên');
  {
    const GT = await import('../public/giayto.js');
    const L = await import('../lib/giayto.mjs');
    t('mã có/không KH, số 0 đầu là 1 khách', GT.chuanMa('KH 026492') === 'KH26492' && GT.chuanMa('26492') === 'KH26492' && GT.chuanMa('kh26492') === 'KH26492');
    t('mã lạ giữ nguyên', GT.chuanMa('ABC-1') === 'ABC-1');
    t('tách mã trong chú thích', JSON.stringify(GT.tachMa('Nguyen Van A kh 41099 ck 800k')) === '["KH41099"]' && GT.tachMa('mã: 39437').includes('KH39437'));
    t('không lấy số tiền làm mã', GT.tachMa('800000 ck 0912345678').length === 0);
    const b = L.bienTen('Thu Thủy Vũ Thị (trĩ 2)');
    t('bỏ đuôi page', b.includes('THU THUY VU THI') && !b.some(x => x.endsWith('TRI')));
    t('bỏ xưng hô, giữ tên trong ngoặc fb', L.bienTen('Anh Bừng (FB Đại gia chân đất trĩ)').includes('DAI GIA CHAN DAT') && L.bienTen('Chị Kim Thông').includes('KIM THONG'));
    t('tách đoạn * và +', L.bienTen('Dịu sôi bánh mì 3 * Bùi Thị Dịu').includes('BUI THI DIU') && L.bienTen('Trà Mộc 1+bạn').includes('TRA MOC'));
    t('đuôi họ tên chỉ khi bật', L.bienTen('BUI KHAC HUNG', true).includes('KHAC HUNG') && !L.bienTen('BUI KHAC HUNG').includes('KHAC HUNG'));
  }
  console.log('12a. Gom album đúng khách');
  {
    const GT = await import('../public/giayto.js');
    const T = 1_700_000_000_000;
    const tin = [
      {id: 1, from: 'a', luc: T, anh: 'p1', text: 'Khach A - ck'},
      {id: 2, from: 'a', luc: T + 500, anh: 'p2', text: ''},
      {id: 3, from: 'a', luc: T + 60e3, anh: 'p3', text: 'Khach B - ck'},
      {id: 4, from: 'a', luc: T + 60.4e3, anh: 'p4', text: ''},
      {id: 5, from: 'a', luc: T + 120e3, anh: 'p5', text: ''},
      {id: 6, from: 'a', luc: T + 125e3, anh: 'p6', text: ''},
      {id: 7, from: 'a', luc: T + 130e3, anh: null, text: 'Khach C'},
      {id: 8, from: 'a', luc: T + 140e3, anh: 'p7', text: ''},
    ];
    const bo = GT.gomBo(tin);
    t('album có chú thích giữ đủ 2 ảnh của khách A', bo[0]?.chu_thich === 'Khach A - ck' && bo[0].anh.join() === 'p1,p2');
    t('album sau không lấn ảnh của khách trước', bo[1]?.chu_thich === 'Khach B - ck' && bo[1].anh.join() === 'p3,p4');
    t('ảnh rời rồi gõ chữ sau vẫn thành 1 bộ', bo[2]?.chu_thich === 'Khach C' && bo[2].anh.join() === 'p5,p6');
    t('ảnh gửi sau chú thích chữ mở bộ mới', bo[3]?.anh.join() === 'p7' && !bo[3].chu_thich && bo.length === 4);
    t('bot: khác media_group_id thì tách dù sát giờ', GT.xepAnh({cuoi: T, nhom: 'g1', chu_thich: 'x'}, {luc: T + 200, nhom: 'g2', text: ''}) === 'moi'
      && GT.xepAnh({cuoi: T, nhom: 'g1', chu_thich: 'x'}, {luc: T + 2500, nhom: 'g1', text: ''}) === 'nhap');
  }

  console.log('12b. Ghi âm, video trong nhóm vào lịch sử');
  const idCu = new Set((await chu2.get('/api/chu/giay-to-cho')).j.cho.map(c => c.id));
  TG.files['v900'] = Buffer.from('FAKEOGG-900');
  tgTin(-1009876543210, 21, 900, {voice: {file_id: 'v900', mime_type: 'audio/ogg', file_size: 11}, caption: 'Ghi âm tư vấn khách 0912 000 111 hỏi giá điều trị'});
  tgTin(-1009876543210, 22, 901, {video: {file_id: 'to901', mime_type: 'video/mp4', file_size: 50e6}, caption: 'Video viết giấy nợ khách 0912 000 222 ký nhận'});
  let moi = [];
  await (async () => { for (let i = 0; i < 40; i++) { moi = (await chu2.get('/api/chu/giay-to-cho')).j.cho.filter(c => !idCu.has(c.id)); if (moi.length >= 2) return; await new Promise(r => setTimeout(r, 200)); } })();
  const ghiAm = moi.find(c => c.anh.length === 1);
  const tepGa = ghiAm && await C.moNiemPhong((await chu2.get('/api/anh/' + ghiAm.anh[0])).j.env, 'chu', privChu);
  t('bot cất ghi âm, mở ra đúng định dạng audio/ogg', tepGa?.src === 'data:audio/ogg;base64,' + Buffer.from('FAKEOGG-900').toString('base64'));
  const quaLon = moi.find(c => c.anh.length === 0);
  t('video quá 20MB không tải nhưng vẫn ghi chú lại', !!quaLon && (await C.moNiemPhong(quaLon.env, 'chu', privChu)).chu_thich.includes('quá lớn'));

  console.log('12c. Tài khoản Quản lý: chỉ tra cứu, xuất');
  {
    const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('tamQL1234', cs);
    const r0 = await chu2.post('/api/chu/users', {username: 'quanly1', role: 'quanly', csalt: cs, auth: d.auth});
    t('tạo quản lý thiếu khoá bị chặn', r0.code === 400);
    const rq = await chu2.post('/api/chu/users', {username: 'quanly1', role: 'quanly', ten_hien: 'QL', csalt: cs, auth: d.auth, boc: await C.bocKhoa(kpChu.privateKey, d.wrap)});
    t('tạo quản lý', rq.j?.ok);
    const ql = phien();
    const idQL = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === 'quanly1').id;
    t('chưa có mã chủ cấp thì không vào được', (await dangNhap(ql, 'quanly1', 'tamQL1234')).r.j?.can_ma_cap === true && (await ql.get('/api/me')).code === 401);
    t('chỉ cấp mã cho tài khoản quản lý', (await chu2.post(`/api/chu/users/${(await chu2.get('/api/me')).j.id}/ma-dang-nhap`)).code === 404);
    t('quản lý không tự cấp mã', (await ql.post(`/api/chu/users/${idQL}/ma-dang-nhap`)).code === 401);
    const ma1 = (await chu2.post(`/api/chu/users/${idQL}/ma-dang-nhap`)).j;
    t('chủ cấp mã 8 số', /^\d{8}$/.test(ma1.ma || ''));
    const sai = String((+ma1.ma + 1) % 1e8).padStart(8, '0');
    t('mã sai bị chặn', (await dangNhap(phien(), 'quanly1', 'tamQL1234', {ma: sai})).r.code === 401);
    t('mã đúng thì vào được', (await dangNhap(ql, 'quanly1', 'tamQL1234', {ma: ma1.ma})).r.j?.ok && ql.hu.has('hstb'));
    t('mã chỉ dùng 1 lần', (await dangNhap(phien(), 'quanly1', 'tamQL1234', {ma: ma1.ma})).r.code === 401);
    const me = (await ql.get('/api/me')).j;
    const cu = await C.dauXuatMatKhau('tamQL1234', me.csalt), cs2 = C.taoCsalt(), moi = await C.dauXuatMatKhau('QuanLy#2026xx', cs2);
    const k0 = (await ql.get('/api/me/khoa')).j;
    t('quản lý đổi MK, bọc lại khoá', (await ql.post('/api/me/doi-mat-khau', {auth_cu: cu.auth, csalt: cs2, auth: moi.auth, boc: await C.bocKhoa(await C.moBocKhoa(k0.boc, cu.wrap), moi.wrap)})).j?.ok);
    t('quản lý không bị đòi cài OTP', (await ql.get('/api/me')).j.trang_thai === 'ok');
    ql.hu.delete('hs');
    t('máy đã duyệt: lần sau chỉ cần mật khẩu', (await dangNhap(ql, 'quanly1', 'QuanLy#2026xx')).r.j?.ok && (await ql.get('/api/me')).j.trang_thai === 'ok');
    const lay = phien(); lay.hu.set('hstb', ql.hu.get('hstb'));
    t('cookie máy không dùng cho người khác', (await dangNhap(lay, 'quanly2x', 'abc')).r.code === 401);
    const k = (await ql.get('/api/me/khoa')).j;
    const priv = await C.moBocKhoa(k.boc, moi.wrap);
    t('quản lý không nhận khoá lâm sàng', !k.lamsang_cho_chu && !k.chu_priv_boc);
    const tim = (await ql.get('/api/chu/tim?q=46550')).j;
    t('quản lý tra được và giải mã', tim.khach?.length === 1 && (await C.moNiemPhong(tim.khach[0].phieu[0].env, 'chu', priv)).ma_kh != null);
    t('quản lý không thấy tin chờ ghép', Array.isArray(tim.cho) && tim.cho.length === 0);
    t('quản lý xem thống kê', (await ql.get('/api/chu/thong-ke')).code === 200);
    t('quản lý ghi nhật ký xuất', (await ql.post('/api/chu/xuat', {ma_kh: '46550'})).j?.ok);
    t('quản lý không quản nhân sự', (await ql.get('/api/chu/users')).code === 403);
    t('quản lý không xem hàng chờ', (await ql.get('/api/chu/giay-to-cho')).code === 403);
    t('quản lý không xem nhật ký', (await ql.get('/api/chu/nhat-ky')).code === 403);
    t('quản lý không xem số tổng', (await ql.get('/api/chu/tong')).code === 403);
    t('chủ thấy dòng xuất trong nhật ký', ((await chu2.get('/api/chu/nhat-ky')).j.log || []).some(x => x.hanh_dong === 'xuat_ho_so'));
    const may = (await chu2.get(`/api/chu/users/${idQL}/thiet-bi`)).j.ds;
    t('chủ thấy máy đã duyệt', may.length === 1 && !!may[0].ten);
    t('quản lý không xem danh sách máy', (await ql.get(`/api/chu/users/${idQL}/thiet-bi`)).code === 403);
    t('chủ xoá máy', (await chu2.post(`/api/chu/users/${idQL}/thiet-bi/xoa`, {id: may[0].id})).j?.ok);
    t('xoá máy thì bị đăng xuất ngay', (await ql.get('/api/chu/thong-ke')).code === 401);
    t('xoá máy thì phải xin mã mới', (await dangNhap(ql, 'quanly1', 'QuanLy#2026xx')).r.j?.can_ma_cap === true);
  }

  console.log('12d. Face ID / vân tay (passkey) thay OTP');
  {
    // Giả lập thiết bị: khoá P-256, authData + attestationObject dạng CBOR "none"
    const cb = v => {
      const hd = (mt, n) => n < 24 ? Buffer.from([mt << 5 | n]) : n < 256 ? Buffer.from([mt << 5 | 24, n]) : Buffer.from([mt << 5 | 25, n >> 8, n & 255]);
      if (typeof v === 'number') return v >= 0 ? hd(0, v) : hd(1, -1 - v);
      if (typeof v === 'string') { const b = Buffer.from(v); return Buffer.concat([hd(3, b.length), b]); }
      if (Buffer.isBuffer(v)) return Buffer.concat([hd(2, v.length), v]);
      if (v instanceof Map) return Buffer.concat([hd(5, v.size), ...[...v].flatMap(([k, x]) => [cb(k), cb(x)])]);
    };
    const u64 = b => Buffer.from(b).toString('base64url');
    const rpHash = nodeCrypto.createHash('sha256').update('127.0.0.1').digest();
    const {publicKey, privateKey} = nodeCrypto.generateKeyPairSync('ec', {namedCurve: 'P-256'});
    const jwk = publicKey.export({format: 'jwk'});
    const credId = nodeCrypto.randomBytes(16);
    const cose = cb(new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, 'base64url')], [-3, Buffer.from(jwk.y, 'base64url')]]));
    let dem = 0;
    const authData = (dk) => { const c = Buffer.alloc(4); c.writeUInt32BE(++dem); return Buffer.concat([rpHash, Buffer.from([dk ? 0x45 : 0x05]), c, ...(dk ? [Buffer.alloc(16), Buffer.from([0, 16]), credId, cose] : [])]); };
    const cd = (type, challenge, origin = BASE) => Buffer.from(JSON.stringify({type, challenge, origin}));
    const ky = (ch, {origin, khoa = privateKey} = {}) => {
      const ad = authData(false), c = cd('webauthn.get', ch, origin);
      const sig = nodeCrypto.sign('sha256', Buffer.concat([ad, nodeCrypto.createHash('sha256').update(c).digest()]), khoa);
      return {id: u64(credId), clientDataJSON: u64(c), authenticatorData: u64(ad), signature: u64(sig)};
    };
    const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('tamQL5678', cs);
    await chu2.post('/api/chu/users', {username: 'quanly2', role: 'quanly', csalt: cs, auth: d.auth, boc: await C.bocKhoa(kpChu.privateKey, d.wrap)});
    const a = phien();
    const idQ2 = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === 'quanly2').id;
    await dangNhap(a, 'quanly2', 'tamQL5678', {ma: (await chu2.post(`/api/chu/users/${idQ2}/ma-dang-nhap`)).j.ma});
    const me = (await a.get('/api/me')).j;
    const cu = await C.dauXuatMatKhau('tamQL5678', me.csalt), cs2 = C.taoCsalt(), moi = await C.dauXuatMatKhau('QuanLy2#2026x', cs2);
    const k0 = (await a.get('/api/me/khoa')).j;
    await a.post('/api/me/doi-mat-khau', {auth_cu: cu.auth, csalt: cs2, auth: moi.auth, boc: await C.bocKhoa(await C.moBocKhoa(k0.boc, cu.wrap), moi.wrap)});
    t('vào bằng mã chủ cấp là đủ lớp 2', (await a.get('/api/me')).j.trang_thai === 'ok');
    const o = (await a.post('/api/me/passkey/bat-dau')).j;
    t('sai origin khi đăng ký bị chặn', (await a.post('/api/me/passkey/xac-nhan', {clientDataJSON: u64(cd('webauthn.create', o.challenge, 'https://gia-mao.vn')), attestationObject: u64(cb(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData(true)]])))})).code === 400);
    const o2 = (await a.post('/api/me/passkey/bat-dau')).j;
    const dk = await a.post('/api/me/passkey/xac-nhan', {clientDataJSON: u64(cd('webauthn.create', o2.challenge)), attestationObject: u64(cb(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData(true)]]))), ten: 'iPhone thử'});
    t('thêm Face ID', dk.j?.ok);
    t('thêm xong là đủ lớp 2', (await a.get('/api/me')).j.trang_thai === 'ok');
    const b = phien();
    const tk = (await C.dauXuatMatKhau('QuanLy2#2026x', cs2)).auth;
    const r1 = (await b.post('/api/auth/login', {username: 'quanly2', auth: tk})).j;
    t('đăng nhập hỏi Face ID, không hỏi OTP', r1.passkey?.ids?.length === 1 && r1.can_otp === false);
    t('chữ ký khoá lạ bị chặn', (await b.post('/api/auth/login', {username: 'quanly2', auth: tk, passkey: ky(r1.passkey.challenge, {khoa: nodeCrypto.generateKeyPairSync('ec', {namedCurve: 'P-256'}).privateKey})})).code === 401);
    const r2 = (await b.post('/api/auth/login', {username: 'quanly2', auth: tk})).j;
    t('web giả mạo bị chặn', (await b.post('/api/auth/login', {username: 'quanly2', auth: tk, passkey: ky(r2.passkey.challenge, {origin: 'https://hs-byetri.vn'})})).code === 401);
    const r3 = (await b.post('/api/auth/login', {username: 'quanly2', auth: tk})).j;
    const kyDung = ky(r3.passkey.challenge);
    t('Face ID đúng thì vào được', (await b.post('/api/auth/login', {username: 'quanly2', auth: tk, passkey: kyDung})).j?.ok && (await b.get('/api/chu/thong-ke')).code === 200);
    t('dùng lại chữ ký cũ bị chặn', (await phien().post('/api/auth/login', {username: 'quanly2', auth: tk, passkey: kyDung})).code === 401);
    t('thiếu mật khẩu đúng thì Face ID vô dụng', (await phien().post('/api/auth/login', {username: 'quanly2', auth: 'sai', passkey: kyDung})).code === 401);
    t('không xoá được thiết bị lớp 2 duy nhất', (await b.post('/api/me/passkey/xoa', {id: u64(credId)})).code === 400);
    const ds = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === 'quanly2');
    await chu2.post(`/api/chu/users/${ds.id}/dat-lai`, {csalt: cs2, auth: tk, xoa_totp: true, boc: await C.bocKhoa(kpChu.privateKey, moi.wrap)});
    const c2 = phien();
    t('chủ cấp lại MK + xoá lớp 2 thì Face ID cũ mất', !(await c2.post('/api/auth/login', {username: 'quanly2', auth: tk})).j?.passkey);
  }

  console.log('12e. Link chỉ xem hồ sơ');
  {
    const iv = nodeCrypto.randomBytes(12), ct = nodeCrypto.randomBytes(5000);
    t('chưa đăng nhập không tạo được link', (await phien().post('/api/chu/chia-se', {ma_kh: '46550', han_gio: 24, iv: iv.toString('base64'), ct: ct.toString('base64')})).code === 401);
    t('thời hạn lạ bị chặn', (await chu2.post('/api/chu/chia-se', {ma_kh: '46550', han_gio: 999, iv: iv.toString('base64'), ct: ct.toString('base64')})).code === 400);
    const r = (await chu2.post('/api/chu/chia-se', {ma_kh: '46550', nguoi_nhan: 'Hằng NS', han_gio: 24, iv: iv.toString('base64'), ct: ct.toString('base64')})).j;
    t('chủ tạo link', /^[A-Za-z0-9_-]{20,}$/.test(r.id || '') && r.het_han > Date.now() + 23 * 3600e3);
    const x = await fetch(BASE + '/api/xem/' + r.id);
    const buf = Buffer.from(await x.arrayBuffer());
    t('người nhận tải được đúng bản mã, không cần đăng nhập', x.status === 200 && buf.equals(Buffer.concat([iv, ct])) && decodeURIComponent(x.headers.get('x-nguoi-nhan')) === 'Hằng NS');
    t('trang xem là trang riêng', (await (await fetch(BASE + '/xem/' + r.id)).text()).includes('/xem.js'));
    const ds = (await chu2.get('/api/chu/chia-se')).j.ds;
    t('chủ thấy link và số lần mở', ds.some(c => c.id === r.id && c.luot_xem === 1 && c.nguoi_nhan === 'Hằng NS'));
    t('id đoán bừa không mở được', (await fetch(BASE + '/api/xem/abcdefghijklmnopqrstuvwx')).status === 404);
    t('chủ thu hồi link', (await chu2.post(`/api/chu/chia-se/${r.id}/thu-hoi`)).j?.ok);
    t('thu hồi rồi thì link chết', (await fetch(BASE + '/api/xem/' + r.id)).status === 404);
    const log = (await chu2.get('/api/chu/nhat-ky')).j.log || [];
    t('nhật ký ghi tạo, mở, thu hồi', ['tao_link_xem', 'mo_link_xem', 'thu_hoi_link'].every(k => log.some(l => l.hanh_dong === k)));
  }

  console.log('12f. Kho vật tư và phiếu đề xuất');
  {
    const k0 = (await chu2.get('/api/kho')).j;
    const gac = k0.vt.find(v => v.ten === 'Gạc phẫu thuật'), ddvs = k0.vt.find(v => v.ten === 'Dung dịch vệ sinh');
    t('danh mục kho có sẵn', !!gac && !!ddvs);
    t('lễ tân không xem được tồn kho', (await lt.get('/api/kho')).code === 403);
    t('chủ nhập hàng', (await chu2.post('/api/kho/phieu', {loai: 'nhap', dong: [{vt_id: gac.id, sl: 100}, {vt_id: ddvs.id, sl: 10}]})).j?.so_dong === 2);
    const m = (await chu2.post('/api/kho/mau', {ten: 'Phòng mổ trĩ', loai: 'dung', ds: [{vt_id: gac.id, sl: 5}]})).j;
    t('chủ tạo mẫu phiếu', m?.id > 0);
    const mau = (await lt.get('/api/kho/mau')).j;
    t('lễ tân thấy mẫu, không có quyền xuất', mau.mau.length === 1 && mau.xuat === false);
    const px = (await lt.post('/api/kho/de-xuat', {mau_id: m.id, ma_kh: 'KH46550', dong: [{vt_id: gac.id, sl: 6}, {vt_id: ddvs.id, sl: 0}]})).j;
    t('lễ tân gửi phiếu, có số phiếu', /^PX\d{6}-001$/.test(px?.so || ''));
    const ton = async id => (await chu2.get('/api/kho')).j.vt.find(v => v.id === id).ton;
    t('gửi phiếu là trừ tồn', await ton(gac.id) === 94);
    t('lễ tân không bấm xuất được', (await lt.post('/api/kho/de-xuat/xuat', {id: px.id})).code === 403);
    const ds = (await chu2.get('/api/kho/de-xuat?trang_thai=cho_xuat')).j;
    t('kho thấy phiếu chờ', ds.cho_xuat === 1 && ds.ds[0].dong.length === 1 && ds.ds[0].ma_kh === 'KH46550');
    t('xuất khác số', (await chu2.post('/api/kho/de-xuat/xuat', {id: px.id, dong: [{id: ds.ds[0].dong[0].id, sl: 4}]})).j?.doi === 1);
    t('tồn theo số thực xuất', await ton(gac.id) === 96);
    t('xuất rồi không xuất lại', (await chu2.post('/api/kho/de-xuat/xuat', {id: px.id})).code === 409);
    t('lễ tân không huỷ được phiếu đã xuất', (await lt.post('/api/kho/de-xuat/huy', {id: px.id, ly_do: 'nhầm'})).code === 403);
    t('chủ huỷ phiếu, cộng lại tồn', (await chu2.post('/api/kho/de-xuat/huy', {id: px.id, ly_do: 'thử'})).j?.ok && await ton(gac.id) === 100);
    // link phiếu kiểu Google Form, không đăng nhập
    const la = phien();
    t('lễ tân không tạo được link phiếu', (await lt.post('/api/kho/link', {ten: 'x'})).code === 403);
    const lk = (await chu2.post('/api/kho/link', {ten: 'Phòng mổ', mau_id: m.id})).j;
    t('chủ tạo link phiếu', (lk?.token || '').length >= 30);
    const fm = (await la.get('/api/pk/' + lk.token)).j;
    t('người lạ mở link thấy mẫu, không thấy tồn', fm?.mau?.length === 1 && !JSON.stringify(fm).includes('"ton"'));
    t('link thiếu tên người lập bị chặn', (await la.post('/api/pk/' + lk.token, {dong: [{vt_id: gac.id, sl: 2}]})).code === 400);
    const pl = (await la.post('/api/pk/' + lk.token, {nguoi_lap: 'Hoa phòng mổ', ma_kh: 'KH46550', dong: [{vt_id: gac.id, sl: 2}]})).j;
    t('gửi phiếu qua link, trừ tồn', /^PX\d{6}-\d{3}$/.test(pl?.so || '') && await ton(gac.id) === 98);
    const dsl = (await chu2.get('/api/kho/de-xuat?trang_thai=cho_xuat')).j.ds[0];
    t('phiếu link ghi người lập và mẫu', /Hoa phòng mổ/.test(dsl.nguoi_lap) && dsl.mau_id === m.id);
    await chu2.post('/api/kho/de-xuat/huy', {id: dsl.id, ly_do: 'thử link'});
    t('link không xem được tồn kho', (await la.get('/api/kho')).code === 401 || (await la.get('/api/kho')).code === 403);
    await chu2.post('/api/kho/link/thu-hoi', {token: lk.token});
    t('thu hồi xong link chết', (await la.get('/api/pk/' + lk.token)).code === 404 && (await la.post('/api/pk/' + lk.token, {nguoi_lap: 'Hoa', dong: [{vt_id: gac.id, sl: 1}]})).code === 404);
    t('link bịa không mở được', (await la.get('/api/pk/abcdefghijklmnopqrstuvwxyz123')).code === 404);
    t('trang /pk/ trả về form', (await fetch(BASE + '/pk/' + lk.token)).status === 200);
    const tonTen = async ten => (await chu2.get('/api/kho')).j.vt.find(v => v.ten === ten).ton;
    const ddvs0 = await tonTen('Dung dịch vệ sinh');
    tgTin(-1005555, 31, 900, {text: 'KH12924 Nguyễn Thị Thử 1984 team 1\n- Dịch vụ : TSM\nXuất bán\n1 ddvs\nXuất dùng\n1 gói gạc\n2 thuốc lạ xyz'});
    t('bot đọc tin xuất kho, trừ tồn', await doi(async () => await tonTen('Dung dịch vệ sinh') === ddvs0 - 1));
    const cho = (await chu2.get('/api/kho/cho')).j.ds;
    t('tên lạ vào chờ ghép, tên khách và năm sinh không bị coi là vật tư', cho.length === 1 && /xyz/.test(cho[0].ten_goc));
    const tin = (await chu2.get('/api/kho/tin')).j.muc;
    t('tin kho lưu kín, có mã KH', tin.length === 1 && tin[0].ma_kh === 'KH12924' && !JSON.stringify(tin[0]).includes('Thử'));
    tgTin(-1006666, 31, 901, {text: 'Nhập 20 ddvs'});
    t('bot đọc tin nhập kho', await doi(async () => await tonTen('Dung dịch vệ sinh') === ddvs0 + 19));
    const kk = (await chu2.post('/api/kho/kiem-ke', {dong: [{vt_id: gac.id, thuc_te: 98}]})).j;
    t('kiểm kê ghi lệch', kk.ds[0].lech === -2 && await ton(gac.id) === 98);
  }

  console.log('13. Soi file CSDL thô');
  srv.kill(); await new Promise(r => setTimeout(r, 300));
  const raw = Buffer.concat(fs.readdirSync(DATA).filter(f => f.startsWith('hoso.db')).map(f => fs.readFileSync(path.join(DATA, f))));
  t('CSDL không chứa SĐT', !raw.includes(SDT) && !raw.includes('84912345678'));
  t('CSDL không chứa tên khách', !raw.includes(Buffer.from(TEN)) && !raw.includes(Buffer.from('Thử')));
  t('CSDL không chứa chẩn đoán', !raw.includes(Buffer.from('Trĩ nội')));
} catch (e) {
  fail++; console.error(e);
} finally {
  srv.kill(); tgSrv.close();
  fs.rmSync(DATA, {recursive: true, force: true});
  console.log(`\nKết quả: ${ok} đạt, ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
}
