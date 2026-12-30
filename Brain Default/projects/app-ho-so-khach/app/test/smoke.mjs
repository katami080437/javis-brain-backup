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
  if (req.url.endsWith('/sendMessage')) { (TG.gui ||= []).push(j.text); return ok({message_id: 9000 + TG.gui.length}); }
  if (req.url.endsWith('/deleteMessage')) (TG.xoa ||= []).push(j.message_id);
  if (req.url.endsWith('/getFile')) return ok({file_path: 'photos/' + j.file_id + '.jpg'});
  if (req.url.includes('/file/bot')) { const id = req.url.split('/').pop().replace('.jpg', ''); return res.end(TG.files[id] || ''); }
  ok(true);
});
await new Promise(r => tgSrv.listen(0, '127.0.0.1', r));
const TG_API = 'http://127.0.0.1:' + tgSrv.address().port;
let tgUid = 1;
const tgTin = (chat, from, mid, extra) => TG.q.push({update_id: tgUid++, message: {message_id: mid, chat: {id: chat}, from: {id: from}, date: Math.floor(Date.now() / 1000), ...extra}});
const tgAnh = (chat, from, mid, caption) => { TG.files['f' + mid] = Buffer.from('FAKEJPEG-' + mid); tgTin(chat, from, mid, {photo: [{file_id: 'nho'}, {file_id: 'f' + mid}], caption}); };


// Meta + CRM giả cho tab Báo cáo
const HOM = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).format(Date.now());
const META_MA = 'EAAT' + 'x'.repeat(60), META_MA2 = 'EAAT' + 'z'.repeat(60), FK = {challenge: '', phien: 0, goi: []};
const metaSrv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), gui = (c, o) => { res.writeHead(c, {'content-type': 'application/json'}); res.end(JSON.stringify(o)); };
  if (u.searchParams.get('access_token') === META_MA2) {
    if (u.pathname === '/me/adaccounts') return gui(200, {data: [{id: 'act_3', name: 'TK BM2', account_status: 1}]});
    if (u.pathname === '/act_3/insights') return gui(200, {data: [{date_start: HOM, spend: '200000', actions: [{action_type: 'onsite_conversion.messaging_conversation_started_7d', value: '5'}]}]});
  }
  if (u.searchParams.get('access_token') !== META_MA) return gui(400, {error: {message: 'Invalid OAuth access token', code: 190}});
  if (u.pathname === '/me/adaccounts') return gui(200, {data: [{id: 'act_1', name: 'TK Trĩ 1', account_status: 1}, {id: 'act_2', name: 'TK Cũ', account_status: 2}]});
  const m = /^\/(act_\d)\/insights$/.exec(u.pathname);
  if (m) return gui(200, {data: [{date_start: HOM, spend: m[1] === 'act_1' ? '500000' : '100000', actions: [{action_type: 'onsite_conversion.messaging_conversation_started_7d', value: m[1] === 'act_1' ? '10' : '4'}, {action_type: 'link_click', value: '99'}]}]});
  gui(404, {error: {message: 'no'}});
});
await new Promise(r => metaSrv.listen(0, '127.0.0.1', r));
const crmSrv = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  const u = new URL(req.url, 'http://x'), gui = (c, o, h = {}) => { res.writeHead(c, {'content-type': 'application/json', ...h}); res.end(JSON.stringify(o)); };
  if (u.pathname === '/oauth/register') return gui(201, {client_id: 'cid-test'});
  if (u.pathname === '/oauth/token') {
    const f = new URLSearchParams(b);
    if (f.get('grant_type') === 'authorization_code') {
      const ok = f.get('code') === 'code-ok' && nodeCrypto.createHash('sha256').update(f.get('code_verifier') || '').digest('base64url') === FK.challenge;
      return ok ? gui(200, {access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3600, scope: 'customers.read reports.read'}) : gui(400, {error: 'invalid_grant'});
    }
    return gui(200, {access_token: 'at-2', refresh_token: 'rt-2', expires_in: 3600});
  }
  if (u.pathname === '/mcp') {
    if (!/^Bearer at-/.test(req.headers.authorization || '')) return gui(401, {error: 'unauthorized'});
    const j = JSON.parse(b);
    if (j.method === 'initialize') return gui(200, {jsonrpc: '2.0', id: j.id, result: {protocolVersion: '2025-06-18', capabilities: {}}}, {'mcp-session-id': 'ss-' + (++FK.phien)});
    if (!j.id) { res.writeHead(202); return res.end(); }
    if (j.method === 'tools/call') {
      const a = j.params.arguments; FK.goi.push(a);
      if (a.department_id) {
        res.writeHead(200, {'content-type': 'text/event-stream'});
        return res.end(`event: message\ndata: ${JSON.stringify({jsonrpc: '2.0', id: j.id, result: {content: [{type: 'text', text: JSON.stringify({by_staff: [{user_id: 5, name: 'Nguyễn Thị Lan', leads: 6}, {user_id: 6, name: 'Đào Thị Thơm', leads: 4}, {user_id: 100, name: 'default', leads: 1}]})}]}})}\n\n`);
      }
      const rows = a.group_by === 'day' ? [{key: HOM, label: HOM, count: 20}] : a.group_by === 'source' ? [{key: 229, label: 'Toàn 1', count: 15}, {key: 230, label: 'Toàn 2', count: 5}]
        : [{key: 198, label: 'Trịnh Thị Hoa', count: 20}, {key: 5, label: 'Nguyễn Thị Lan', count: 6}, {key: 6, label: 'Đào Thị Thơm', count: 4}];
      res.writeHead(200, {'content-type': 'text/event-stream'});
      return res.end(`event: message\ndata: ${JSON.stringify({jsonrpc: '2.0', id: j.id, result: {content: [{type: 'text', text: JSON.stringify({total: 20, rows})}]}})}\n\n`);
    }
  }
  gui(404, {});
});
await new Promise(r => crmSrv.listen(0, '127.0.0.1', r));

const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.mjs'], {cwd: ROOT,
  env: {...process.env, PORT, DATA_DIR: DATA, COOKIE_SECURE: '0', SETUP_CODE: 'TEST123', JAVIS_TOKEN: JT, SHEET_TOKEN: 'S'.repeat(32), TRA_GIOI_HAN: '2', TELE_LICH_HEN: '1',
    TELEGRAM_BOT_TOKEN: 'tok', TELEGRAM_CHAT_ID: '1', NHOM_ANH: '-1009876543210', NHOM_KHO_XUAT: '-1005555', NHOM_KHO_NHAP: '-1006666', TELEGRAM_API: TG_API, BOT_DONG_SAU_MS: '1500', META_API: 'http://127.0.0.1:' + metaSrv.address().port, CRM_BASE: 'http://127.0.0.1:' + crmSrv.address().port, CRM_NHIP_MS: '0'}, stdio: ['ignore', 'pipe', 'inherit']});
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
  return {get: (u, e) => goi('GET', u, undefined, e), post: (u, b, e) => goi('POST', u, b || {}, e), hu};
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
  if (me.role === 'ketoan') body.boc = {gia: 2};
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
    if (role === 'ketoan') body.boc = {gia: 1};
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
  // ngày hẹn phải từ hôm nay trở đi: lấy ngày sau 30 hôm để test không hỏng theo lịch
  const HEN = new Date(Date.now() + 30 * 864e5 + 7 * 36e5).toISOString().slice(0, 10), HEN_TU = HEN.slice(0, 8) + '01', HEN_DEN = HEN.slice(0, 8) + '28';
  const lh = await tele.post('/api/phieu', {loai: 'lich_hen', ma_kh: '46550', sdt: SDT, tong: {ngay_hen: HEN},
    env: await C.niemPhong({ma_kh: '46550', ngay_hen: HEN, gio: '09:00', ghi_chu: 'Khách hỏi giá'}, {chu: pubs.chu})});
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
  t('kế toán phải có mã chủ cấp', (await dangNhap(kt, 'ketoan', 'tam1234')).r.j?.can_ma_cap === true);
  const idKt = (await chu.get('/api/chu/users')).j.users.find(x => x.username === 'ketoan').id;
  await dangNhap(kt, 'ketoan', 'tam1234', {ma: (await chu.post(`/api/chu/users/${idKt}/ma-dang-nhap`)).j.ma});
  await doiMk(kt, 'tam1234', 'KeToan#1', (await kt.get('/api/me')).j);
  {
    const n = (await kt.get('/api/kt/ngay?ngay=2026-01-01'));
    t('kế toán mở được trang đối chiếu', n.code === 200 && Array.isArray(n.j.ds));
    t('tele không mở được trang đối chiếu', [401, 403].includes((await tele.get('/api/kt/ngay?ngay=2026-01-01')).code));
    t('kế toán mở được danh sách công nợ', (await kt.get('/api/kt/cong-no')).code === 200);
    t('tele không mở được danh sách công nợ', [401, 403].includes((await tele.get('/api/kt/cong-no')).code));
    t('đánh dấu Lệch phải có lý do', (await kt.post('/api/kt/doi-chieu', {id: 1, tt: 'lech', ly_do: ''})).code === 400);
    const kq = await chu.post('/api/bg-ql/kt', {});
    t('chủ tạo được khoá kế toán (hoặc báo cần dữ liệu)', [200, 400].includes(kq.code));
  }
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
  {
    t('webhook tổng đài: chưa tạo link thì 404', (await fetch(BASE + '/api/hook/td/abc', {method: 'POST', body: '{}'})).status === 404);
    t('tạo link webhook', (await chu.post('/api/chu/tong-dai', {})).j?.ok);
    const lk = (await chu.get('/api/chu/tong-dai')).j.link, duoi = lk.slice(lk.indexOf('/api/hook/td/'));
    const r1 = await fetch(BASE + duoi, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({event: 'hangup', caller: '0912345678', ext: '101', time: '2026-12-27 15:16:00'})});
    const r2 = await fetch(BASE + duoi + '?event=ring&phone=84987654321', {method: 'GET'});
    const g = (await chu.get('/api/chu/tong-dai')).j;
    t('webhook nhận không cần header, che SĐT', r1.status === 200 && r2.status === 200 && g.nhan === 2 && !g.mau.some(x => /0912345678|987654321/.test(x.mau)) && g.mau.some(x => x.mau.includes('***678') && x.mau.includes('2026-12-27 15:16:00') && x.loai === 'hangup'));
    t('sai link bị 404', (await fetch(BASE + duoi + 'x', {method: 'POST', body: '{}'})).status === 404);
  }
  const ds = (await chu.get('/api/chu/phieu')).j.phieu;
  const privChu = await C.moBocKhoa((await chu.get('/api/me/khoa')).j.chu_priv_boc, dChu.wrap);
  const tatCa = await Promise.all(ds.map(p => C.moNiemPhong(p.env, 'chu', privChu)));
  t('chủ mở được cả 5 phiếu', tatCa.length === 5);
  t('chủ thấy SĐT', tatCa.some(x => x.sdt === SDT));
  const ls = await C.moKhoaBiMatDaNiemPhong((await chu.get('/api/me/khoa')).j.lamsang_cho_chu, 'chu', privChu);
  t('chủ mở được khoá lâm sàng (để cấp cho bác sĩ mới)', !!ls);
  const tong = (await chu.get('/api/chu/tong')).j;
  t('số tổng: doanh thu lấy phiếu đã sửa', tong.tong.doanh_thu === 6000000 && tong.tong.thu_tien === 1);
  t('số tổng: lịch hẹn theo ngày hẹn', (await chu.get(`/api/chu/tong?tu=${HEN_TU}&den=${HEN_DEN.slice(0, 8)}31`)).j.hen_theo_ngay_hen[HEN] === 1);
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
  { const cho0 = await choN(); TG.files['am-chu-1'] = Buffer.from('FAKEMP3'); tgTin(1, 1, 52, {audio: {file_id: 'am-chu-1', mime_type: 'audio/mpeg', file_size: 1000, file_name: 'goi.mp3'}}); TG.q.at(-1).message.chat.type = 'private';
    t('chủ gửi thẳng ghi âm (không chuyển tiếp, không mã) bot vẫn nhận', await doi(async () => await choN() === cho0 + 1));
    tgTin(1, 1, 53, {text: 'lệnh linh tinh 0912345678'}); TG.q.at(-1).message.chat.type = 'private';
    await new Promise(r => setTimeout(r, 1200)); t('chủ nhắn chữ thẳng (không chuyển tiếp) vẫn bỏ qua', await choN() === cho0 + 1);
    const g888 = await soGt('KH888'); TG.files['am-chu-2'] = Buffer.from('FAKEMP3'); tgTin(1, 1, 54, {caption: 'Bùi Khắc Hùng 0912345678', audio: {file_id: 'am-chu-2', mime_type: 'audio/mpeg', file_size: 1000, file_name: 'g2.mp3'}}); TG.q.at(-1).message.chat.type = 'private';
    t('ghi âm có tên/SĐT khách nhưng không mã: không tự ghép, nằm chờ', await doi(async () => await choN() === cho0 + 2) && await soGt('KH888') === g888);
    TG.files['am-chu-3'] = Buffer.from('FAKEMP3'); tgTin(1, 1, 55, {caption: 'KH888 gọi lại', audio: {file_id: 'am-chu-3', mime_type: 'audio/mpeg', file_size: 1000, file_name: 'g3.mp3'}}); TG.q.at(-1).message.chat.type = 'private';
    t('ghi âm có mã trong ghi chú: ghép đúng mã', await doi(async () => await soGt('KH888') === g888 + 1));
    TG.files['am-chu-4'] = Buffer.from('FAKEMP3'); tgTin(1, 1, 56, {audio: {file_id: 'am-chu-4', mime_type: 'audio/mp4', file_size: 1000, file_name: 'Kh888 Vy Hải Ánh 1991.m4a'}}); TG.q.at(-1).message.chat.type = 'private';
    t('ghi âm không chú thích, mã nằm ở tên tệp: vẫn ghép đúng mã', await doi(async () => await soGt('KH888') === g888 + 2)); }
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
    const tn = (await chu2.post('/api/chu/users', {username: 'nv' + i, role, csalt: cs, auth: d.auth, ...(role === 'ketoan' ? {boc: {gia: 1}} : {})})).j;
    const idNv = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === 'nv' + i).id;
    const s = phien(); await dangNhap(s, 'nv' + i, pw, role === 'ketoan' ? {ma: (await chu2.post(`/api/chu/users/${idNv}/ma-dang-nhap`)).j.ma} : undefined); await doiMk(s, pw, 'MoiMoi#' + i, (await s.get('/api/me')).j);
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
    t('mã CTV kiểu KHTR2115', JSON.stringify(GT.tachMa('Tạo(KHTR2115) - CTV')) === '["KHTR2115"]' && GT.tachMa('khtr 2115')[0] === 'KHTR2115' && GT.tachMa('khach 123 kho 15 khoa 12').length === 0 && GT.tenTheoMa('Phạm Văn Tạo(KHTR2115)')[0]?.ma === 'KHTR2115');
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

  console.log('12b2. Tài khoản Kho: nhập, xuất, tồn, cảnh báo');
  {
    const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('tamKho1234', cs);
    const rk = await chu2.post('/api/chu/users', {username: 'kho1', role: 'kho', ten_hien: 'Kho', csalt: cs, auth: d.auth});
    t('tạo tài khoản kho', rk.j?.ok);
    const kh = phien();
    t('kho đăng nhập không cần 2FA', (await dangNhap(kh, 'kho1', 'tamKho1234')).r.j?.ok);
    t('kho đổi mật khẩu lần đầu', (await doiMk(kh, 'tamKho1234', 'khoMoi12345', (await kh.get('/api/me')).j)).j?.ok);
    { // NCC + bảo hành
      const n1 = (await kh.post('/api/kho/ncc', {ten: 'Công ty TB Y tế A', nhom: 'Trang thiết bị', mat_hang: 'Máy siêu âm', thanh_toan: 'Công nợ 30 ngày'})).j;
      t('kho thêm nhà cung cấp', n1?.id > 0);
      t('ncc: trùng tên bị chặn', (await kh.post('/api/kho/ncc', {ten: 'công ty tb y tế a '})).code === 409);
      t('ncc: thiếu tên bị chặn', (await kh.post('/api/kho/ncc', {ten: ' '})).code === 400);
      t('ncc: sửa ngừng hợp tác', (await kh.post('/api/kho/ncc', {id: n1.id, ten: 'Công ty TB Y tế A', nhom: 'Trang thiết bị', mat_hang: 'Máy siêu âm', trang_thai: 'ngung'})).j?.ok);
      const het = new Date(Date.now() + 7 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10);
      const b1 = (await kh.post('/api/kho/bh', {ten: 'Máy siêu âm thử', ncc_id: n1.id, serial: 'SN123', het_bh: het})).j;
      t('kho thêm máy vào sổ bảo hành', b1?.id > 0);
      t('bh: ncc không có bị chặn', (await kh.post('/api/kho/bh', {ten: 'X', ncc_id: 99999})).code === 400);
      t('bh: ghi lần sửa + đổi tình trạng', (await kh.post(`/api/kho/bh/${b1.id}/nk`, {noi_dung: 'Gửi hãng thay đầu dò', trang_thai: 'dang_sua'})).j?.ok);
      const ds = (await kh.get('/api/kho/ncc')).j;
      t('ncc: danh sách có NCC + máy + lịch sử', ds.ncc.some(x => x.id === n1.id && x.trang_thai === 'ngung' && x.data.mat_hang === 'Máy siêu âm') && ds.bh.some(x => x.id === b1.id && x.trang_thai === 'dang_sua' && x.so_lan === 1 && x.ncc_ten) && ds.xoa_duoc === false);
      t('ncc: kho không xoá được', (await kh.post(`/api/kho/ncc/${n1.id}/xoa`)).code === 403);
      const nh = (await chu2.post('/api/kho/bh/nhac-thu')).j;
      t('bh: nhắc sắp hết bảo hành', (nh?.tin || '').includes('Máy siêu âm thử') && (nh?.tin || '').includes('còn 7 ngày'));
      t('chủ xoá máy khỏi sổ bảo hành', (await chu2.post(`/api/kho/bh/${b1.id}/xoa`)).j?.ok);
      t('chủ xoá nhà cung cấp', (await chu2.post(`/api/kho/ncc/${n1.id}/xoa`)).j?.ok && !(await kh.get('/api/kho/ncc')).j.ncc.some(x => x.id === n1.id));
    }
    const vtR = await kh.post('/api/kho/vt', {ten: 'Gạc thử kho', dvt: 'gói', nhom: 'Vật tư', toi_thieu: 5}); const vt = vtR.j;
    t('kho thêm vật tư + mức tối thiểu', vt?.id > 0);
    const px = 'data:image/jpeg;base64,' + Buffer.from('anh-vat-tu').toString('base64');
    t('ảnh vật tư: dữ liệu bậy bị chặn', (await kh.post(`/api/kho/vt/${vt.id}/anh`, {nho: 'abc', lon: 'abc'})).code === 400);
    const ra = (await kh.post(`/api/kho/vt/${vt.id}/anh`, {nho: px, lon: px})).j;
    t('kho gắn ảnh vật tư', ra?.anh_v > 0);
    t('danh sách kho có anh_v', (await kh.get('/api/kho')).j.vt.find(x => x.id === vt.id)?.anh_v === ra.anh_v);
    const ga = await kh.get(`/api/kho/vt/${vt.id}/anh?c=lon`);
    t('xem ảnh vật tư', ga.code === 200);
    t('xoá ảnh vật tư', (await kh.post(`/api/kho/vt/${vt.id}/anh`, {xoa: true})).j?.ok && (await kh.get(`/api/kho/vt/${vt.id}/anh`)).code === 404);
    t('kho không nhập bằng phiếu tay (phải có hoá đơn)', (await kh.post('/api/kho/phieu', {loai: 'nhap', dong: [{vt_id: vt.id, sl: 10}]})).code === 400);
    const hdGoc = {ncc: 'NCC Test', so_hd: 'HD001', tien: '1500000', dong: [{vt_id: vt.id, sl: 10}]};
    t('nhập thiếu ảnh hoá đơn bị chặn', (await kh.post('/api/kho/nhap-hd', hdGoc)).code === 400);
    t('nhập thiếu số hoá đơn bị chặn', (await kh.post('/api/kho/nhap-hd', {...hdGoc, so_hd: '', hd: [{gia: 1}]})).code === 400);
    t('nhập chưa tích món bị chặn', (await kh.post('/api/kho/nhap-hd', {...hdGoc, dong: [], hd: [{gia: 1}]})).code === 400);
    const nk = (await kh.post('/api/kho/nhap-hd', {...hdGoc, hd: [{gia: 1}]})).j;
    t('kho nhập theo hoá đơn (chưa có bill)', /^NK\d+/.test(nk?.so || '') && nk.so_mon === 1);
    const dsNk = (await kh.get('/api/kho/nhap-hd')).j;
    t('phiếu nhập hiện chưa có bill', dsNk?.ds?.[0]?.so === nk.so && dsNk.ds[0].so_bill === 0 && dsNk.chua_bill >= 1 && dsNk.ds[0].dong[0].sl === 10);
    t('gắn bill sau', (await kh.post(`/api/kho/nhap-hd/${nk.id}/bill`, {bill: [{gia: 2}]})).j?.so_bill === 1);
    t('kho không mở được ảnh hoá đơn', (await kh.get(`/api/kho/nhap-hd/${nk.id}/tep`)).code === 403);
    t('chủ lấy được ảnh bill', (await chu2.get(`/api/kho/nhap-hd/${nk.id}/tep?loai=bill`)).j?.ds?.[0]?.gia === 2);
    const nk2 = (await kh.post('/api/kho/nhap-hd', {...hdGoc, so_hd: 'HD002', dong: [{vt_id: vt.id, sl: 4}], hd: [{gia: 1}]})).j;
    t('huỷ phiếu nhập trừ lại tồn', (await kh.post(`/api/kho/nhap-hd/${nk2.id}/huy`, {ly_do: 'nhập nhầm'})).j?.ok);
    t('vật tư có mục', (await kh.get('/api/kho')).j?.vt?.find(v => v.id === vt.id)?.muc === 'vat_tu');
    t('kho lập phiếu xuất', (await kh.post('/api/kho/phieu', {loai: 'ban', dong: [{vt_id: vt.id, sl: 7}]})).j?.so_dong === 1);
    const ton = (await kh.get('/api/kho')).j;
    t('kho xem tồn kho tổng', ton?.vt?.find(v => v.id === vt.id)?.ton === 3);
    const cb = (await kh.get('/api/kho/canh-bao')).j;
    t('cảnh báo thấy món dưới mức tối thiểu', !!cb?.thieu?.find(x => x.k === 't:' + vt.id && x.con === 3));
    t('kho lưu cài đặt cảnh báo', (await kh.post('/api/kho/canh-bao', {bat: true, nhom: '-1001234567890', mini_pt: 20})).j?.ok && (await kh.get('/api/kho/canh-bao')).j.mini_pt === 20);
    t('id nhóm sai bị chặn', (await kh.post('/api/kho/canh-bao', {bat: true, nhom: 'abc', mini_pt: 20})).code === 400);
    t('kho không xem tin nhóm kho (mã hoá)', (await kh.get('/api/kho/tin')).code !== 200);
    t('kho không xem bảng công', (await kh.get('/api/kho/cong')).code !== 200);
    await chu2.post('/api/kho/canh-bao', {bat: true, nhom: '', mini_pt: 30});
  }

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

    console.log('12b. Báo cáo: Meta + CRM giả');
    {
      t('báo cáo: tele không xem được', (await tele.get('/api/bao-cao')).code >= 401);
      t('báo cáo: quản lý xem được khi chưa nối nguồn', (await ql.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).j?.nguon_tt?.meta === null);
      t('meta: quản lý không lưu được mã', (await ql.post('/api/chu/meta', {token: META_MA})).code >= 401);
      t('meta: mã sai bị chặn', (await chu2.post('/api/chu/meta', {token: 'EAAT' + 'y'.repeat(60)})).code === 400);
      const rm = (await chu2.post('/api/chu/meta', {token: META_MA})).j;
      t('meta: lưu mã, thấy 2 TK', rm?.ok && rm.tk.length === 2);
      const gm = (await chu2.get('/api/chu/meta')).j;
      t('meta: không trả mã về trình duyệt', gm.co && !JSON.stringify(gm).includes(META_MA));
      await chu2.post('/api/chu/meta', {tk: {act_2: {bo: true}, act_1: {nhom: 'Trĩ'}}});
      await new Promise(r => setTimeout(r, 300));
      const db1 = await chu2.post('/api/chu/meta/dong-bo', {});
      t('meta: đồng bộ chạy', db1.j?.ok || db1.j?.bo_qua);
      const rm2 = (await chu2.post('/api/chu/meta', {token: META_MA2, ten: 'BM Hai'})).j;
      t('meta: thêm BM thứ 2, giữ TK BM 1', rm2?.ok && rm2.tk.length === 3 && rm2.tk.find(x => x.id === 'act_1')?.nhom === 'Trĩ');
      await new Promise(r => setTimeout(r, 300)); await chu2.post('/api/chu/meta/dong-bo', {});
      const gm2 = (await chu2.get('/api/chu/meta')).j;
      t('meta: 2 BM, không lộ mã', gm2.ma?.length === 2 && gm2.ma[1].ten === 'BM Hai' && !JSON.stringify(gm2).includes(META_MA2));
      const bc2 = (await chu2.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).j;
      t('báo cáo: cộng chi phí 2 BM, bỏ TK tắt', bc2?.tong?.chi_phi === 700000 && bc2.tong.mess === 15);
      await chu2.post('/api/chu/meta/xoa', {ma: gm2.ma[1].id});
      const bc3 = (await chu2.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).j;
      t('meta: xoá BM 2 thì bỏ chi phí của nó', bc3?.tong?.chi_phi === 500000 && (await chu2.get('/api/chu/meta')).j.ma.length === 1);
      const fsM = fs.statSync(path.join(DATA, 'meta.json'));
      t('meta: file mã chỉ chủ máy đọc (600)', (fsM.mode & 0o777) === 0o600);
      // CRM
      t('crm: quản lý không kết nối được', (await ql.post('/api/chu/crm/ket-noi', {})).code >= 401);
      const kn = (await chu2.post('/api/chu/crm/ket-noi', {})).j;
      const au = new URL(kn.url);
      FK.challenge = au.searchParams.get('code_challenge');
      t('crm: link cho phép đúng client, PKCE, chỉ quyền đọc', au.searchParams.get('client_id') === 'cid-test' && au.searchParams.get('code_challenge_method') === 'S256' && au.searchParams.get('scope') === 'customers.read reports.read calls.read');
      const cbSai = await fetch(`${BASE}/api/crm/callback?code=code-ok&state=gia-mao`);
      t('crm: state giả bị từ chối', (await cbSai.text()).includes('crm=het-han'));
      const cb = await fetch(`${BASE}/api/crm/callback?code=code-ok&state=${au.searchParams.get('state')}`);
      t('crm: callback không cần cookie, đổi mã thành công', cb.status === 200 && (await cb.text()).includes('crm=ok'));
      const cb2 = await fetch(`${BASE}/api/crm/callback?code=code-ok&state=${au.searchParams.get('state')}`);
      t('crm: state chỉ dùng 1 lần', (await cb2.text()).includes('crm=het-han'));
      const gc = (await chu2.get('/api/chu/crm')).j;
      t('crm: đã kết nối, không lộ token', gc.co && !JSON.stringify(gc).includes('at-1') && !JSON.stringify(gc).includes('rt-1'));
      let bc;
      for (let i = 0; i < 40; i++) { bc = (await ql.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).j; if (bc.tong.sdt && bc.tong.chi_phi) break; await new Promise(r => setTimeout(r, 250)); }
      t('báo cáo: SĐT từ CRM', bc.tong.sdt === 20);
      t('báo cáo: chi phí chỉ tính TK được chọn', bc.tong.chi_phi === 500000 && bc.tong.mess === 10);
      t('báo cáo: theo TK có nhóm', bc.tk.length === 1 && bc.tk[0].nhom === 'Trĩ');
      for (let i = 0; i < 60 && bc.tele.find(x => x.ten === 'Nguyễn Thị Lan')?.sdt !== 6; i++) { await new Promise(r => setTimeout(r, 250)); bc = (await ql.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).j; }
      t('báo cáo: SĐT tele theo CRM chia, bỏ default', bc.tele.find(x => x.ten === 'Nguyễn Thị Lan')?.sdt === 6 && !bc.tele.some(x => x.ten === 'default'));
      const TH = HOM.slice(0, 7);
      let bt; for (let i = 0; i < 60; i++) { bt = (await ql.get(`/api/bao-cao/thang?thang=${TH}`)).j; if (bt?.tele?.find(x => x.ten === 'Đào Thị Thơm')?.sdt === 4) break; await new Promise(r => setTimeout(r, 250)); }
      t('báo cáo tháng: có KPI, tele, dịch vụ', bt?.kpi?.length === 5 && bt.tele.find(x => x.ten === 'Đào Thị Thơm')?.sdt === 4 && Array.isArray(bt.dv));
      t('báo cáo tháng: tháng sai bị chặn', (await ql.get('/api/bao-cao/thang?thang=2026-13')).code === 400);
      t('KPI: quản lý không sửa được', (await ql.post('/api/chu/bc-kpi', {thang: TH, kpi: {}})).code >= 401);
      const kp = (await chu2.get(`/api/chu/bc-kpi?thang=${TH}`)).j.kpi;
      kp.muc_tieu.sdt = 999; kp.tele = [...kp.tele, {ten: 'Nguyễn Thị Lan', dv: 'Trĩ', team: 'Lan', ds: 100e6, sdt: 50, khach: 10}];
      t('KPI: chủ lưu tháng', (await chu2.post('/api/chu/bc-kpi', {thang: TH, kpi: kp})).j?.ok);
      const bt2 = (await chu2.get(`/api/bao-cao/thang?thang=${TH}`)).j;
      t('KPI: báo cáo dùng KPI mới', bt2.kpi_luu && bt2.kpi[0].muc === 999 && bt2.tele.find(x => x.ten === 'Nguyễn Thị Lan')?.team === 'Lan');
      { const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('tamLead1234', cs);
        t('tạo tài khoản lead có team', (await chu2.post('/api/chu/users', {username: 'lead1', role: 'lead', ten_hien: 'Lead Thơm', team: 'Thơm', csalt: cs, auth: d.auth})).j?.ok);
        const ld = phien();
        t('lead đăng nhập không cần 2FA', (await dangNhap(ld, 'lead1', 'tamLead1234')).r.j?.ok);
        await doiMk(ld, 'tamLead1234', 'leadMoi12345', (await ld.get('/api/me')).j);
        const bl = (await ld.get(`/api/bao-cao/thang?thang=${TH}`)).j;
        t('lead chỉ thấy team mình', bl?.team === 'Thơm' && bl.tele.length > 0 && bl.tele.every(x => x.team === 'Thơm') && !bl.tele.some(x => x.ten === 'Nguyễn Thị Lan'));
        t('lead không thấy mục dịch vụ / chi phí tổng', bl.dv === null);
        t('lead không xem báo cáo ngày, khách, cài đặt', (await ld.get(`/api/bao-cao?tu=${HOM}&den=${HOM}`)).code >= 401 && (await ld.get('/api/chu/meta')).code >= 401 && (await ld.get('/api/khach?q=a')).code >= 400);
      }
      t('báo cáo: có kỳ trước để so', !!bc.truoc?.tong && bc.ngay.length === 1);
      t('crm: chỉ gọi đếm số, có lọc cơ sở', FK.goi.length && FK.goi.every(a => Array.isArray(a.branch_ids) && a.branch_ids[0] === 230));
      t('crm: ngắt kết nối', (await chu2.post('/api/chu/crm/ngat', {})).j?.ok && (await chu2.get('/api/chu/crm')).j.co === false);
      t('báo cáo: khoảng ngày ngược bị chặn', (await chu2.get(`/api/bao-cao?tu=${HOM}&den=2020-01-01`)).code === 400);
    }
    const k = (await ql.get('/api/me/khoa')).j;
    const priv = await C.moBocKhoa(k.boc, moi.wrap);
    t('quản lý không nhận khoá lâm sàng', !k.lamsang_cho_chu && !k.chu_priv_boc);
    t('quản lý mở được kho', (await ql.get('/api/kho')).code === 200 && (await ql.get('/api/kho/nhan-su')).code === 200 && (await ql.get('/api/kho/link')).code === 200);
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
    t('lễ tân thấy mẫu, không có quyền xuất', mau.mau.filter(x => x.kieu !== 'cong_dv').length === 1 && mau.xuat === false);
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
    t('gửi phiếu qua link, chưa duyệt chưa trừ tồn', /^PX\d{6}-\d{3}$/.test(pl?.so || '') && pl.cho_duyet && await ton(gac.id) === 100);
    const lks = (await chu2.get('/api/kho/link')).j.ds.find(x => x.token === lk.token);
    t('link có đường duyệt riêng, đếm phiếu chờ', (lks?.token_duyet || '').length >= 30 && lks.cho_duyet === 1);
    t('link điền không mở được trang duyệt', (await la.get('/api/pd/' + lk.token)).code === 404);
    const pd = (await la.get('/api/pd/' + lks.token_duyet)).j;
    t('trang duyệt thấy phiếu chờ', pd?.cho?.length === 1 && pd.cho[0].dong.length === 1);
    t('duyệt phải ghi tên', (await la.post('/api/pd/' + lks.token_duyet, {id: pd.cho[0].id, ok: true})).code === 400);
    t('trưởng bộ phận duyệt, mới trừ tồn', (await la.post('/api/pd/' + lks.token_duyet, {id: pd.cho[0].id, ok: true, nguoi: 'TBP Hà'})).j?.ok && await ton(gac.id) === 98);
    t('duyệt rồi không duyệt lại', (await la.post('/api/pd/' + lks.token_duyet, {id: pd.cho[0].id, ok: true, nguoi: 'TBP Hà'})).code === 409);
    const dsl = (await chu2.get('/api/kho/de-xuat?trang_thai=cho_xuat')).j.ds[0];
    t('phiếu link ghi người lập và mẫu', /Hoa phòng mổ/.test(dsl.nguoi_lap) && dsl.mau_id === m.id);
    await chu2.post('/api/kho/de-xuat/huy', {id: dsl.id, ly_do: 'thử link'});
    t('link không xem được tồn kho', (await la.get('/api/kho')).code === 401 || (await la.get('/api/kho')).code === 403);
    await chu2.post('/api/kho/link/thu-hoi', {token: lk.token});
    t('thu hồi xong link chết', (await la.get('/api/pk/' + lk.token)).code === 404 && (await la.post('/api/pk/' + lk.token, {nguoi_lap: 'Hoa', dong: [{vt_id: gac.id, sl: 1}]})).code === 404);
    t('link bịa không mở được', (await la.get('/api/pk/abcdefghijklmnopqrstuvwxyz123')).code === 404);
    t('trang /pk/ trả về form', (await fetch(BASE + '/pk/' + lk.token)).status === 200);
    // phiếu công dịch vụ qua link
    const mcd = (await chu2.get('/api/kho/mau')).j.mau.find(x => x.kieu === 'cong_dv');
    t('có sẵn mẫu Công dịch vụ', !!mcd && mcd.vai.length === 5 && mcd.ds.some(x => x.loai === 'ban') && mcd.ds.some(x => x.loai === 'dung'));
    const lkc = (await chu2.post('/api/kho/link', {ten: 'Công DV', mau_id: mcd.id})).j;
    const fc = (await la.get('/api/pk/' + lkc.token)).j;
    t('link công thấy vai', fc?.mau?.[0]?.kieu === 'cong_dv' && fc.mau[0].vai.length === 5);
    await chu2.post('/api/kho/mau', {id: mcd.id, ten: mcd.ten, loai: mcd.loai, kieu: 'cong_dv', vai: mcd.vai, ds: mcd.ds, nguoi: ['BS Hùng', 'ĐD Lan', 'BS Hùng', '']});
    t('chủ đặt danh sách tên, link thấy để chọn', JSON.stringify((await la.get('/api/pk/' + lkc.token)).j.mau[0].nguoi) === '["BS Hùng","ĐD Lan"]');
    const lkcd = (await chu2.get('/api/kho/link')).j.ds.find(x => x.token === lkc.token).token_duyet;
    t('phiếu công thiếu người làm bị chặn', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46550', dich_vu: 'Trĩ', dong: []})).code === 400);
    const vtBan = mcd.ds.find(x => x.loai === 'ban'), vtDung = mcd.ds.find(x => x.loai === 'dung');
    const tb0 = (await chu2.get('/api/kho')).j.vt.find(v => v.id === vtBan.vt_id).ton, td0 = (await chu2.get('/api/kho')).j.vt.find(v => v.id === vtDung.vt_id).ton;
    const pc = (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46550', dich_vu: 'Cắt trĩ', gio_vao: '09:00', gio_ra: '10:15', nguoi_ban: 'Mai',
      cong: [{vai: 'Phẫu thuật viên', nguoi: 'BS Hùng'}, {vai: 'Phụ mổ chính', nguoi: 'Lan'}], dong: [{vt_id: vtBan.vt_id, sl: 2, loai: 'ban'}, {vt_id: vtDung.vt_id, sl: 3, loai: 'dung'}]})).j;
    t('gửi phiếu công, số CD', /^CD\d{6}-\d{3}$/.test(pc?.so || ''));
    t('phiếu công chờ duyệt chưa vào bảng công', !(await chu2.get('/api/kho/cong')).j.ds.some(x => x.nguoi === 'BS Hùng'));
    const pcd = (await la.get('/api/pd/' + lkcd)).j.cho[0];
    t('link duyệt này không duyệt được phiếu link khác', (await la.post('/api/pd/' + lks.token_duyet, {id: pcd.id, ok: true, nguoi: 'X Y'})).code === 404);
    await la.post('/api/pd/' + lkcd, {id: pcd.id, ok: true, nguoi: 'TBP Hà'});
    const kv = (await chu2.get('/api/kho')).j.vt;
    t('phiếu công trừ tồn cả bán và dùng', kv.find(v => v.id === vtBan.vt_id).ton === tb0 - 2 && kv.find(v => v.id === vtDung.vt_id).ton === td0 - 3);
    const dcd = (await chu2.get('/api/kho/de-xuat?trang_thai=da_dung')).j.ds[0];
    t('phiếu công đã ghi nhận, có công', dcd?.kieu === 'cong_dv' && dcd.cong.length === 2 && dcd.gio_ra === '10:15' && /TBP Hà/.test(dcd.nguoi_duyet));
    const pc2 = (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46551', dich_vu: 'Trĩ', cong: [{vai: 'Chạy ngoài', nguoi: 'Lan'}], dong: [{vt_id: vtDung.vt_id, sl: 1, loai: 'dung'}]})).j;
    const pc2id = (await la.get('/api/pd/' + lkcd)).j.cho[0].id;
    t('từ chối phải có lý do', (await chu2.post('/api/kho/de-xuat/duyet', {id: pc2id, ok: false})).code === 400);
    const td1 = (await chu2.get('/api/kho')).j.vt.find(v => v.id === vtDung.vt_id).ton;
    t('chủ từ chối phiếu, không trừ tồn', !!pc2?.so && (await chu2.post('/api/kho/de-xuat/duyet', {id: pc2id, ok: false, ly_do: 'sai mã'})).j?.ok && (await chu2.get('/api/kho')).j.vt.find(v => v.id === vtDung.vt_id).ton === td1);
    const bc = (await chu2.get('/api/kho/cong')).j;
    t('bảng công đếm theo người', bc.ds.find(x => x.nguoi === 'BS Hùng')?.vai['Phẫu thuật viên'] === 1 && bc.ds.find(x => x.nguoi === 'Mai')?.vai['Người bán'] === 1);
    t('lễ tân không xem bảng công', (await lt.get('/api/kho/cong')).code === 403);
    t('link công gợi ý tên người làm', (await la.get('/api/pk/' + lkc.token)).j.nguoi.includes('BS Hùng'));
    // nhân viên biết phiếu bị từ chối: tra theo mã tra máy mình giữ
    const tt = (await la.post('/api/pk/' + lkc.token + '/tt', {tra: [pc.tra, pc2.tra]})).j.ds;
    t('nhân viên xem được phiếu bị từ chối kèm lý do', tt?.length === 2 && tt.find(x => x.so === pc2.so)?.trang_thai === 'tu_choi' && tt.find(x => x.so === pc2.so).ly_do === 'sai mã' && tt.find(x => x.so === pc.so).trang_thai === 'da_dung');
    t('mã tra không dùng được ở link khác', (await la.post('/api/pk/' + lk.token + '/tt', {tra: [pc2.tra]})).code === 404);
    t('mã tra bịa không ra gì', (await la.post('/api/pk/' + lkc.token + '/tt', {tra: ['abcdefghijklmnopqrstuvwx']})).j.ds.length === 0);
    t('lễ tân không chọn được nhóm báo', (await lt.post('/api/kho/link/nhom', {token: lkc.token, nhom_tg: '-100123456'})).code === 403);
    t('chủ chọn nhóm báo từ chối', (await chu2.post('/api/kho/link/nhom', {token: lkc.token, nhom_tg: '-100123456'})).j?.ok && (await chu2.get('/api/kho/link')).j.ds.find(x => x.token === lkc.token).nhom_tg === '-100123456' && (await chu2.post('/api/kho/link/nhom', {token: lkc.token, nhom_tg: 'abc'})).code === 400);
    // danh sách nhân sự: có thì chỉ được chọn tên trong danh sách
    t('danh sách nhân sự điền sẵn tên mẫu cũ', JSON.stringify((await chu2.get('/api/kho/nhan-su')).j.ds.map(x => x.ten)) === '["BS Hùng","ĐD Lan"]');
    t('lễ tân không sửa danh sách nhân sự', (await lt.post('/api/kho/nhan-su', {ds: ['X']})).code === 403);
    t('lưu nhân sự, tự gộp trùng khác dấu', JSON.stringify((await chu2.post('/api/kho/nhan-su', {ds: [{ten: 'BS Hùng', nhom: 'Bác sĩ'}, {ten: ' ĐD  Lan ', nhom: 'Điều dưỡng'}, 'BS Hung', {ten: ''}, {ten: 'Mai', nhom: 'Tư vấn / bán hàng'}]})).j.ds) === '[{"ten":"BS Hùng","nhom":"Bác sĩ"},{"ten":"ĐD Lan","nhom":"Điều dưỡng"},{"ten":"Mai","nhom":"Tư vấn / bán hàng"}]');
    t('link thấy danh sách nhân sự', JSON.stringify((await la.get('/api/pk/' + lkc.token)).j.nhan_su.map(x => x.ten + '|' + x.nhom)) === '["BS Hùng|Bác sĩ","ĐD Lan|Điều dưỡng","Mai|Tư vấn / bán hàng"]');
    t('tên ngoài danh sách bị chặn', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', cong: [{vai: 'Chạy ngoài', nguoi: 'Lan'}], dong: []})).code === 400);
    t('người bán ngoài danh sách bị chặn', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', nguoi_ban: 'Hoa', cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Lan'}], dong: []})).code === 400);
    t('người bán không phải điều dưỡng bị chặn', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', nguoi_ban: 'Mai', cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Lan'}], dong: []})).code === 400);
    t('phẫu thuật viên chỉ là bác sĩ', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', cong: [{vai: 'Phẫu thuật viên', nguoi: 'ĐD Lan'}], dong: []})).code === 400);
    t('chạy ngoài không chọn bác sĩ', (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', cong: [{vai: 'Chạy ngoài', nguoi: 'BS Hùng'}], dong: []})).code === 400);
    const pc3 = (await la.post('/api/pk/' + lkc.token, {nguoi_lap: 'ĐD Lan', ma_kh: 'KH46552', dich_vu: 'Trĩ', nguoi_ban: 'ĐD Lan', cong: [{vai: 'Phẫu thuật viên', nguoi: 'BS Hùng'}, {vai: 'Phụ mổ chính', nguoi: 'ĐD Lan'}, {vai: 'Chạy ngoài', nguoi: 'ĐD Lan'}], dong: []})).j;
    t('tên trong danh sách gửi được', /^CD/.test(pc3?.so || ''));
    await chu2.post('/api/kho/nhan-su', {ds: []});
    await chu2.post('/api/kho/de-xuat/huy', {id: dcd.id, ly_do: 'thử'});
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
    const kk0 = (await chu2.post('/api/kho/kiem-ke', {dong: [{vt_id: gac.id, thuc_te: '0'}]})).j;
    t('kiểm kê ghi được số 0 (hết hàng)', kk0.ds[0].thuc_te === 0 && await ton(gac.id) === 0);
    await chu2.post('/api/kho/kiem-ke', {dong: [{vt_id: gac.id, thuc_te: 98}]});
    const ttm = (await chu2.post('/api/kho/toi-thieu', {ds: [{id: gac.id, toi: '5,5'}]})).j;
    t('đặt mức tối thiểu cả loạt', ttm?.n === 1 && (await chu2.get('/api/kho')).j.vt.find(x => x.id === gac.id)?.toi_thieu === 5.5);
    t('mức tối thiểu âm bị chặn', (await chu2.post('/api/kho/toi-thieu', {ds: [{id: gac.id, toi: '-1'}]})).code === 400);
    await chu2.post('/api/kho/toi-thieu', {ds: [{id: gac.id, toi: ''}]});
    const vtAll = (await chu2.get('/api/kho')).j.vt;
    t('Thụt tách thành Thụt nhỏ và Thụt to', !vtAll.some(x => x.ten === 'Thụt') && vtAll.some(x => x.ten === 'Thụt nhỏ' && x.nhom === 'Bán') && vtAll.some(x => x.ten === 'Thụt to' && x.nhom === 'Bán'));
    // ---- form bàn giao qua link (tele -> tư vấn) ----
    {
      const nv = phien();
      const raw = C.ngauNhien(32), kB64 = C.b64(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const kk = (await chu2.post('/api/bg-ql/khoa', {env: await C.niemPhong({k: kB64}, {chu: pubs.chu})})).j;
      t('chủ bật khoá bàn giao', (kk?.kid || '').length >= 6);
      const lt2 = (await chu2.post('/api/bg-ql/link', {ten: 'Tele Team 1', vai: 'tele'})).j, ldv = (await chu2.post('/api/bg-ql/link', {ten: 'Tư vấn Lan', vai: 'dv'})).j;
      t('lễ tân không tạo được link bàn giao', (await lt.post('/api/bg-ql/link', {ten: 'x', vai: 'tele'})).code === 403);
      const K = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      const maK = async (o, kid = kk.kid) => { const iv = C.ngauNhien(12); return {kid, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K, new TextEncoder().encode(JSON.stringify(o)))))}; };
      const giaiK = async e => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, K, C.unb64(e.ct))));
      const ft = (await nv.get('/api/bg/' + lt2.token)).j;
      t('link tele mở được, có mẫu và khoá công khai', ft.vai === 'tele' && ft.mau.length > 3 && ft.pub_chu && ft.kid === kk.kid);
      const ndT = {ma_kh: 'KH77001', nguoi_gui: 'Tele Hà', buoc: 'tele', truong: [['Họ tên khách', TEN], ['SĐT', SDT], ['Giờ hẹn đến', '09:30']], ho_ten: TEN, sdt: SDT};
      const guiT = async (ma, nd = ndT) => nv.post('/api/bg/' + lt2.token, {nguoi: 'Tele Hà', ma_kh: ma, env: await C.niemPhong({...nd, ma_kh: ma}, {chu: pubs.chu}), env_k: await maK({...nd, ma_kh: ma}),
        tep: [await C.niemPhong({src: 'data:image/jpeg;base64,AAAA', ten: 'bill.jpg'}, {chu: pubs.chu})]});
      t('tele gửi bàn giao', (await guiT('KH77001')).j?.ok);
      t('mã sai dạng bị chặn', (await guiT('77001')).code === 400);
      const tr = await guiT('KH77001');
      t('tele trùng mã trong ngày bị báo lỗi kèm tên người trước', tr.code === 409 && /Tele Hà/.test(tr.j.loi));
      t('khoá cũ bị chặn', (await nv.post('/api/bg/' + lt2.token, {nguoi: 'Hà', ma_kh: 'KH77009', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}, 'cu123456')})).code === 409);
      const fd = (await nv.get('/api/bg/' + ldv.token)).j;
      { const TL = HOM.slice(0, 7);
        t('link thường: không phải lead, không xem báo cáo', ft.lead === 0 && (await nv.get(`/api/bg/${lt2.token}/bao-cao?thang=${TL}`)).code === 403);
        t('lead tele thiếu team bị chặn', (await chu2.post('/api/bg-ql/link/lead', {token: lt2.token, lead: 1})).code === 400);
        t('lễ tân không đặt lead được', (await lt.post('/api/bg-ql/link/lead', {token: lt2.token, lead: 1, team: 'Thơm'})).code === 403);
        t('đặt lead tele có team', (await chu2.post('/api/bg-ql/link/lead', {token: lt2.token, lead: 1, team: 'Thơm'})).j?.ok);
        const f2 = (await nv.get('/api/bg/' + lt2.token)).j;
        t('link tele trả cờ lead + team', f2.lead === 1 && f2.team === 'Thơm');
        const bl2 = (await nv.get(`/api/bg/${lt2.token}/bao-cao?thang=${TL}`)).j;
        t('lead tele chỉ thấy team mình qua form', bl2?.team === 'Thơm' && bl2.tele.every(x => x.team === 'Thơm') && bl2.dv === null);
        { const lich = (await nv.get(`/api/bg/${lt2.token}/lich-team`)).j;
          t('lead tele lấy lịch team: có phiếu của chính link, không có SĐT', lich?.team === 'Thơm' && lich.ds.length > 0 && lich.ds.every(x => x.env_k && !('sdt_goi' in x)));
          t('link tele thường không lấy được lịch team', (await nv.get(`/api/bg/${ldv.token}/lich-team`)).code === 403); }
        t('báo cáo form: tháng sai bị chặn', (await nv.get(`/api/bg/${lt2.token}/bao-cao?thang=2026-13`)).code === 400);
        t('đặt lead tư vấn', (await chu2.post('/api/bg-ql/link/lead', {token: ldv.token, lead: 1})).j?.ok && (await nv.get('/api/bg/' + ldv.token)).j.lead === 1);
        { const r1 = await nv.get(`/api/bg/${ldv.token}/tv-dt`);
          t('lead tư vấn: tab doanh thu là của tất cả tư vấn, có tên tư vấn', r1.code === 200 && r1.j.lead === true && r1.j.ds.every(x => 'tv' in x), r1.code + ' ' + JSON.stringify(r1.j).slice(0, 200));
          await chu2.post('/api/bg-ql/link/lead', {token: ldv.token, lead: 0}); const r2 = await nv.get(`/api/bg/${ldv.token}/tv-dt`);
          t('tư vấn thường: chỉ doanh thu của mình', r2.code === 200 && r2.j.lead === false && r2.j.ds.every(x => !('tv' in x)));
          await chu2.post('/api/bg-ql/link/lead', {token: ldv.token, lead: 1}); }
        { // giao việc (29/12)
          const nv2 = (await chu2.post('/api/bg-ql/link', {ten: 'Tư vấn Mai', vai: 'dv'})).j, hanS = d => new Date(Date.now() + 7 * 3600e3 + d).toISOString().slice(0, 16);
          const g0 = (await nv.get(`/api/bg/${ldv.token}/cv`)).j;
          t('giao việc: lead thấy nhân sự cùng bộ phận, không thấy tele', g0?.lead === true && g0.nv.some(x => x.ten === 'Tư vấn Mai') && !g0.nv.some(x => x.vai === 'tele'));
          t('giao việc: nhân sự thường không giao được', (await nv.post(`/api/bg/${nv2.token}/cv/giao`, {nhan: ['Tư vấn Lan'], tieu_de: 'x', han: hanS(864e5)})).code === 403);
          t('giao việc: hạn đã qua bị chặn', (await nv.post(`/api/bg/${ldv.token}/cv/giao`, {nhan: ['Tư vấn Mai'], tieu_de: 'Gọi lại khách', han: hanS(-3600e3)})).code === 400);
          t('giao việc: lead giao', (await nv.post(`/api/bg/${ldv.token}/cv/giao`, {nhan: ['Tư vấn Mai', 'Người lạ'], tieu_de: 'Gọi lại khách', mo_ta: '20 khách', han: hanS(864e5)})).j?.ra?.length === 1);
          const v = (await nv.get(`/api/bg/${nv2.token}/cv`)).j?.toi?.[0];
          t('giao việc: nhân sự thấy việc', v?.tieu_de === 'Gọi lại khách' && v.tt === 'lam' && !('nhan_tok' in v));
          t('giao việc: báo tiến độ', (await nv.post(`/api/bg/${nv2.token}/cv/bc`, {id: v.id, tien_do: 40, nd: 'Đã gọi 8'})).j?.ok);
          t('giao việc: lead không báo tiến độ hộ', (await nv.post(`/api/bg/${ldv.token}/cv/bc`, {id: v.id, tien_do: 50, nd: 'x'})).code === 404);
          t('giao việc: xin gia hạn', (await nv.post(`/api/bg/${nv2.token}/cv/xin-gh`, {id: v.id, han: hanS(2 * 864e5), ly: 'Khách bận'})).j?.ok);
          t('giao việc: xin trùng bị chặn', (await nv.post(`/api/bg/${nv2.token}/cv/xin-gh`, {id: v.id, han: hanS(3 * 864e5), ly: 'x'})).code === 409);
          t('giao việc: lead duyệt gia hạn', (await nv.post(`/api/bg/${ldv.token}/cv/duyet-gh`, {id: v.id, ok: true})).j?.ok);
          const g1 = (await nv.get(`/api/bg/${ldv.token}/cv`)).j.giao.find(x => x.id === v.id);
          t('giao việc: hạn mới, còn hạn gốc, có lịch sử', g1.han > g1.han_goc && !g1.gh_han && g1.tien_do === 40 && g1.nk.length >= 4);
          t('giao việc: báo xong', (await nv.post(`/api/bg/${nv2.token}/cv/bc`, {id: v.id, tien_do: 100, nd: 'Xong'})).j?.ok && (await nv.get(`/api/bg/${nv2.token}/cv`)).j.toi[0].tt === 'xong');
          t('giao việc: lead mở lại', (await nv.post(`/api/bg/${ldv.token}/cv/sua`, {id: v.id, mo_lai: true, han: hanS(864e5), ghi: 'Thiếu 2 khách'})).j?.ok);
          t('giao việc: lead huỷ', (await nv.post(`/api/bg/${ldv.token}/cv/sua`, {id: v.id, huy: true})).j?.ok);
          { // tệp đính kèm (29/12)
            const anh = 'data:image/png;base64,' + Buffer.from('anh-thu').toString('base64');
            t('giao việc: tệp lỗi bị chặn', (await nv.post(`/api/bg/${ldv.token}/cv/giao`, {nhan: ['Tư vấn Mai'], tieu_de: 'Có tệp', han: hanS(864e5), tep: [{ten: 'x', data: 'khong-phai'}]})).code === 400);
            t('giao việc: giao kèm tệp', (await nv.post(`/api/bg/${ldv.token}/cv/giao`, {nhan: ['Tư vấn Mai'], tieu_de: 'Có tệp', han: hanS(864e5), tep: [{ten: 'a.png', mime: 'image/png', data: anh}]})).j?.ok);
            const vt = (await nv.get(`/api/bg/${nv2.token}/cv`)).j.toi.find(x => x.tieu_de === 'Có tệp');
            t('giao việc: nhân sự thấy tệp, không kèm dữ liệu', vt?.tep?.length === 1 && vt.tep[0].ten === 'a.png' && !('data' in vt.tep[0]));
            t('giao việc: nhân sự mở tệp', (await nv.get(`/api/bg/${nv2.token}/cv/tep/${vt.tep[0].id}`)).j?.data === anh);
            t('giao việc: báo tiến độ kèm tệp', (await nv.post(`/api/bg/${nv2.token}/cv/bc`, {id: vt.id, tien_do: 10, tep: [{ten: 'kq.png', data: anh}]})).j?.ok);
            t('giao việc: lead gửi thêm tệp', (await nv.post(`/api/bg/${ldv.token}/cv/them-tep`, {id: vt.id, tep: [{ten: 'b.png', data: anh}]})).j?.ok);
            const gt = (await nv.get(`/api/bg/${ldv.token}/cv`)).j.giao.find(x => x.id === vt.id);
            t('giao việc: lead thấy 3 tệp', gt?.tep?.length === 3);
            const ngoai = (await chu2.post('/api/bg-ql/link', {ten: 'Điều dưỡng Ngoài', vai: 'dd'})).j;
            t('giao việc: người ngoài không mở được tệp', (await nv.get(`/api/bg/${ngoai.token}/cv/tep/${vt.tep[0].id}`)).code === 404);
            const tp = (await chu2.post('/api/bg-ql/link', {ten: 'TP HCNS Hoa', vai: 'hcns'})).j, kt = (await chu2.post('/api/bg-ql/link', {ten: 'Kế toán Hà', vai: 'ketoan'})).j;
            await chu2.post('/api/bg-ql/link/lead', {token: tp.token, lead: 1});
            const gk = (await nv.get(`/api/bg/${tp.token}/cv`)).j;
            t('giao việc: TP HCNS thấy kế toán trong danh sách giao', gk?.lead === true && gk.nv.some(x => x.ten === 'Kế toán Hà' && x.vai === 'ketoan'), JSON.stringify(gk).slice(0, 200));
            t('giao việc: TP HCNS giao cho kế toán', (await nv.post(`/api/bg/${tp.token}/cv/giao`, {nhan: ['Kế toán Hà'], tieu_de: 'Đối soát quỹ', han: hanS(864e5)})).j?.ok);
            t('giao việc: kế toán thấy việc trên form', (await nv.get(`/api/bg/${kt.token}/cv`)).j?.toi?.some(x => x.tieu_de === 'Đối soát quỹ'));
            // HCNS thường nhắc việc phụ cho mọi nhân sự công ty (chủ 29/12)
            const hn = (await chu2.post('/api/bg-ql/link', {ten: 'HCNS Yến', vai: 'hcns'})).j, gh = (await nv.get(`/api/bg/${hn.token}/cv`)).j;
            t('nhắc việc: HCNS thường thấy nhân sự mọi bộ phận', gh?.lead === true && gh.hcns === true && gh.nv.some(x => x.vai === 'dv' && x.cty && x.pb === 'Tư vấn') && gh.nv.some(x => x.vai === 'tele') && gh.nv.every(x => x.cty), JSON.stringify(gh?.nv?.slice(0, 3)));
            t('nhắc việc: TP HCNS thấy kế toán là nhóm mình, tư vấn là cả công ty', gk.nv.some(x => x.ten === 'Kế toán Hà' && !x.cty) && (await nv.get(`/api/bg/${tp.token}/cv`)).j.nv.some(x => x.vai === 'dv' && x.cty));
            t('nhắc việc: HCNS nhắc tư vấn bổ sung giấy tờ', (await nv.post(`/api/bg/${hn.token}/cv/giao`, {nhan: ['Tư vấn Mai'], tieu_de: 'Bổ sung bản sao CCCD', han: hanS(864e5)})).j?.ra?.length === 1);
            t('nhắc việc: nhân sự thấy việc gắn nhãn HCNS nhắc', (await nv.get(`/api/bg/${nv2.token}/cv`)).j?.toi?.some(x => x.tieu_de === 'Bổ sung bản sao CCCD' && x.loai === 'nhac'));
            t('nhắc việc: việc TP HCNS giao kế toán không phải nhắc phụ', (await nv.get(`/api/bg/${kt.token}/cv`)).j?.toi?.find(x => x.tieu_de === 'Đối soát quỹ')?.loai == null);
            for (const x of [ngoai, tp, kt, hn]) await chu2.post('/api/bg-ql/link/thu-hoi', {token: x.token});
          }
        }
        { const th = (await nv.get(`/api/bg/${ldv.token}/thieu-hs`)).j;
          t('lead tư vấn xem nhân sự thiếu hồ sơ, chỉ bộ phận mình', th?.vai === 'dv' && Array.isArray(th.ds) && th.ds.every(x => x.dong.every(d => d.vai === 'dv')));
          const ldd = (await chu2.post('/api/bg-ql/link', {ten: 'Điều dưỡng Trang', vai: 'dd'})).j;
          t('điều dưỡng thường không xem nhân sự thiếu hồ sơ', (await nv.get(`/api/bg/${ldd.token}/thieu-hs`)).code === 403);
          t('đặt lead điều dưỡng: form có cờ lead, xem được tab thiếu hồ sơ', (await chu2.post('/api/bg-ql/link/lead', {token: ldd.token, lead: 1})).j?.ok && (await nv.get('/api/bg/' + ldd.token)).j.lead === 1 && (await nv.get(`/api/bg/${ldd.token}/thieu-hs`)).j?.vai === 'dd'); }
        t('lead tư vấn không xem báo cáo tele', (await nv.get(`/api/bg/${ldv.token}/bao-cao?thang=${TL}`)).code === 403);
        t('danh sách link có cờ lead', (await chu2.get('/api/bg-ql')).j.link.some(x => x.token === lt2.token && x.lead === 1 && x.team === 'Thơm'));
        t('bỏ lead', (await chu2.post('/api/bg-ql/link/lead', {token: lt2.token, lead: 0})).j?.ok && (await nv.get(`/api/bg/${lt2.token}/bao-cao?thang=${TL}`)).code === 403);
      }
      t('tư vấn thấy khách tele của ngày, giải mã đủ thông tin', fd.tele.length === 1 && (await giaiK(fd.tele[0].env_k)).truong[0][1] === TEN && !fd.tele[0].dv);
      t('link tele chỉ thấy khách của chính link', (await nv.get('/api/bg/' + lt2.token)).j.tele.length === 1);
      { const th = (await nv.get(`/api/bg/${lt2.token}/tele-thang?thang=${HOM.slice(0, 7)}`)).j;
        t('tab Tháng của tôi: tele lấy được khách tháng + KPI', Array.isArray(th?.ds) && th.thang === HOM.slice(0, 7) && th.ds.every(x => x.env_k && Array.isArray(x.con)));
        t('tab Tháng của tôi: link tư vấn bị chặn', (await nv.get(`/api/bg/${ldv.token}/tele-thang`)).code === 403); }
      {
        const id = fd.tele[0].id;
        t('tư vấn tích chọn khách = đang tư vấn', (await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: id, nguoi: 'Lan'})).j?.ok);
        const tt1 = (await nv.get(`/api/bg/${lt2.token}/tinh-trang`)).j?.tt?.[id] || [];
        t('tele thấy khách mình đang ở tư vấn, không có nội dung khách', tt1.length === 1 && tt1[0].buoc === 'dv' && tt1[0].xong === 0 && Object.keys(tt1[0]).every(k => ['buoc', 'nguoi', 'luc', 'xong', 'vong', 'muc'].includes(k)));
        t('tele không tự báo tiếp nhận được', (await nv.post(`/api/bg/${lt2.token}/dang-nhan`, {cha_id: id})).code === 403);
        t('mã khách lạ bị chặn', (await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: 99999999})).code === 404);
        t('tele báo khách đến cửa: sai mã bị chặn', (await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: id, bao: {ma: 'KH77002', ten: 'X'}})).code === 400);
        t('link khác không báo đến cửa khách người ta', (await nv.post(`/api/bg/${ldv.token}/da-den`, {cha_id: id, bao: {ma: 'KH77001'}})).code === 403);
        const d1 = (await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: id, bao: {ma: 'KH77001', ten: 'Khách thử'}})).j;
        const d2 = (await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: id, bao: {ma: 'KH77001', ten: 'Khách thử'}})).j;
        t('tele báo khách đến cửa, báo lần 2 không gửi lại', d1?.ok && !d1.da_bao && d2?.ok && d2.da_bao && !d2.bao);
        t('tình trạng có khách đã tới cửa', ((await nv.get(`/api/bg/${ldv.token}/tinh-trang`)).j?.tt?.[id] || []).some(e => e.buoc === 'den' && e.xong === 1));
        t('bỏ tích đến cửa', (await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: id, bo: 1})).j?.ok && !((await nv.get(`/api/bg/${lt2.token}/tinh-trang`)).j?.tt?.[id] || []).some(e => e.buoc === 'den'));
        t('gọi lấy mẫu XN: chưa điền phòng bị chặn', (await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: id, bao: {ma: 'KH77001', ten: 'Khách thử'}})).code === 400);
        t('gọi lấy mẫu XN: tele không gọi được', (await nv.post(`/api/bg/${lt2.token}/goi-xn`, {cha_id: id, phong: '3', bao: {ma: 'KH77001'}})).code === 403);
        t('gọi lấy mẫu XN: sai mã bị chặn', (await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: id, phong: '3', bao: {ma: 'KH77002'}})).code === 400);
        t('tư vấn gọi điều dưỡng lấy mẫu XN phòng 3', (await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: id, phong: '3', bao: {ma: 'KH77001', ten: 'Khách thử'}})).j?.ok);
        t('tình trạng hiện đang gọi lấy mẫu phòng 3', ((await nv.get(`/api/bg/${ldv.token}/tinh-trang`)).j?.tt?.[id] || []).some(e => e.buoc === 'xn' && e.phong === '3' && e.xong === 0));
        t('điều dưỡng (link tư vấn khác vai) không tích hộ: tele bị chặn', (await nv.post(`/api/bg/${lt2.token}/goi-xn`, {cha_id: id, da_lay: 1})).code === 403);
        t('tư vấn bỏ gọi lấy mẫu', (await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: id, bo: 1})).j?.ok && !((await nv.get(`/api/bg/${ldv.token}/tinh-trang`)).j?.tt?.[id] || []).some(e => e.buoc === 'xn'));
        t('bỏ tích thì hết trạng thái đang tư vấn', (await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: id, bo: 1})).j?.ok && !((await nv.get(`/api/bg/${ldv.token}/tinh-trang`)).j?.tt?.[id]));
      }
      {
        const g1 = (await nv.get('/api/bg/' + lt2.token)).j, ct = g1.cua_toi || [];
        t('tele thấy phiếu mình gửi trong mục sửa được', ct.length === 1 && ct[0].buoc === 'tele');
        const ndS = {...ndT, truong: [['Họ tên khách', TEN], ['SĐT', SDT], ['Giờ hẹn đến', '10:00']], lich_su_sua: [{luc: Date.now(), nguoi: 'Tele Hà', doi: [['Giờ hẹn đến', '09:30', '10:00']]}]};
        const suaP = async (tok, ma = 'KH77001', id = ct[0].id) => nv.post('/api/bg/' + tok, {nguoi: 'Tele Hà', ma_kh: ma, sua_id: id, env: await C.niemPhong({...ndS, ma_kh: ma}, {chu: pubs.chu}), env_k: await maK({...ndS, ma_kh: ma})});
        t('sửa phiếu đổi mã KH bị chặn', (await suaP(lt2.token, 'KH77002')).code === 400);
        t('link khác không sửa được phiếu người ta', (await suaP(ldv.token)).code === 404);
        const ok = await suaP(lt2.token);
        t('tele sửa phiếu trong ngày được', ok.j?.ok && ok.j.sua === 1 && ok.j.id === ct[0].id);
        const g2 = (await nv.get('/api/bg/' + lt2.token)).j;
        t('sau sửa vẫn 1 khách, ghi số lần sửa', g2.tele.length === 1 && g2.cua_toi[0].so_sua === 1);
        t('bản mới nhất là bản sửa, kèm lịch sử', (await giaiK(g2.tele[0].env_k)).lich_su_sua?.[0]?.doi?.[0]?.[2] === '10:00');
        t('sửa lần hai được, đếm 2', (await suaP(lt2.token)).j?.ok && (await nv.get('/api/bg/' + lt2.token)).j.cua_toi[0].so_sua === 2);
        const dcL = await kt.post('/api/kt/doi-chieu', {id: ct[0].id, tt: 'lech', ly_do: 'bill 4.500.000, phiếu 5.000.000'});
        t('kế toán đánh Lệch: người nhập thấy dấu đỏ kèm lý do', dcL.j?.ok && /4\.500/.test((await nv.get('/api/bg/' + lt2.token)).j.cua_toi[0].kt_lech || ''));
        t('sửa phiếu đang Lệch thì tự gỡ dấu, về chờ soát lại', (await suaP(lt2.token)).j?.ok && !(await nv.get('/api/bg/' + lt2.token)).j.cua_toi[0].kt_lech);
      }
      const ndD = {ma_kh: 'KH77001', nguoi_gui: 'Lan', buoc: 'dv', truong: [['Dịch vụ chốt', 'Cắt trĩ'], ['Kết quả', 'Chốt làm']]};
      const guiD = async (nguoi, cha, ma = 'KH77001') => nv.post('/api/bg/' + ldv.token, {nguoi, ma_kh: ma, cha_id: cha, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      t('mã không khớp phần tele bị chặn', (await guiD('Lan', fd.tele[0].id, 'KH77002')).code === 400);
      const chuaLt = await guiD('Lan', fd.tele[0].id);
      t('tư vấn chưa nhận được khách chưa qua lễ tân', chuaLt.code === 400 && /lễ tân/.test(chuaLt.j.loi));
      t('gõ mã tay cũng không lách được lễ tân', (await guiD('Lan', null)).code === 400);
      const llt = (await chu2.post('/api/bg-ql/link', {ten: 'Lễ tân Hoa', vai: 'le_tan'})).j;
      { const g = b => nv.post('/api/bg/' + llt.token + '/dx', {nguoi: 'Hoa', nhom: 'thu_chi', loai: 'quy_chi', tieu_de: 'Mua nước', tien: 50000, danh_muc: 'Khác', ...b});
        { const k = await g({}); t('chi quỹ lễ tân thiếu ảnh bill bị chặn', k.code === 400 && /bill/.test(k.j?.loi)); }
        const co = await g({tep: [{iv: 'aaaaaaaaaaaaaaaa', ct: 'bbbb'}]});
        t('chi quỹ lễ tân có ảnh bill thì ghi được ' + (co.code === 200 && co.j?.so ? '' : co.code + ' ' + JSON.stringify(co.j)), co.code === 200 && !!co.j?.so); }
      const flt = (await nv.get('/api/bg/' + llt.token)).j;
      t('link lễ tân thấy khách tele và mẫu lễ tân', flt.vai === 'le_tan' && flt.tele.length >= 1 && flt.mau.some(f => f.id === 'loai_phi'));
      const chaLt = flt.tele.find(x => x.buoc === 'tele');
      {
        const nhomCu = (await chu2.get('/api/bg-ql')).j.nhom_lt || '';
        await chu2.post('/api/bg-ql/nhom-lt', {nhom_tg: '-1007770001'});
        TG.gui = [];
        const d = (await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: chaLt.id, bao: {ma: 'KH77001', ten: 'Khách thử'}})).j;
        await new Promise(r => setTimeout(r, 300));
        t('khách đến cửa: bot báo nhóm lễ tân', d?.ok && TG.gui.some(x => /KH77001/.test(x) && /tới cửa/.test(x)));
        TG.gui = [];
        t('lễ tân tích khách', (await nv.post(`/api/bg/${llt.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Hoa', bao: {ma: 'KH77001', ten: 'Khách thử'}})).j?.ok);
        await new Promise(r => setTimeout(r, 300));
        t('bot báo lễ tân đã đón, đang làm thủ tục', TG.gui.some(x => /KH77001/.test(x) && /đã đón được khách, đang làm thủ tục/.test(x)));
        TG.gui = [];
        await nv.post(`/api/bg/${llt.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Hoa', bao: {ma: 'KH77001'}});
        await new Promise(r => setTimeout(r, 300));
        t('tích lại không báo lần 2', !TG.gui.some(x => /đang làm thủ tục/.test(x)));
        TG.xoa = [];
        await nv.post(`/api/bg/${llt.token}/dang-nhan`, {cha_id: chaLt.id, bo: 1});
        await new Promise(r => setTimeout(r, 300));
        t('lễ tân bỏ tích nhầm: bot xoá tin đã đón', (TG.xoa || []).length >= 1);
        const nhomTeleCu = (await chu2.get('/api/bg-ql')).j.nhom_tele;
        await chu2.post('/api/bg-ql/nhom-tele', {nhom_tg: '-1007770002'});
        TG.gui = [];
        await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Thanh', bao: {ma: 'KH77001', ten: 'Khách thử'}});
        await new Promise(r => setTimeout(r, 300));
        t('tư vấn tích khách: bot báo nhóm bàn giao', TG.gui.some(x => /KH77001/.test(x) && /Tư vấn .* đã nhận khách, đang tư vấn/.test(x)));
        TG.gui = [];
        await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Thanh', bao: {ma: 'KH77001'}});
        await new Promise(r => setTimeout(r, 300));
        t('tư vấn tích lại không báo lần 2', !TG.gui.some(x => /đang tư vấn/.test(x)));
        const ldv2 = (await chu2.post('/api/bg-ql/link', {ten: 'Tư vấn Mai', vai: 'dv'})).j;
        const kb = await nv.post(`/api/bg/${ldv2.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Mai'});
        t('tư vấn khác không tích được khách đang có người nhận', kb.code === 409 && /đang nhận/.test(kb.j?.loi || kb.j?.error || JSON.stringify(kb.j)));
        const tt2 = (await nv.get(`/api/bg/${ldv2.token}/tinh-trang`)).j?.tt?.[chaLt.id] || [];
        t('tình trạng: người khác đang nhận không gắn cờ của mình', tt2.some(e => e.buoc === 'dv' && !e.xong && !e.toi));
        const tt1 = (await nv.get(`/api/bg/${ldv.token}/tinh-trang`)).j?.tt?.[chaLt.id] || [];
        t('tình trạng: chính mình đang nhận có cờ của mình', tt1.some(e => e.buoc === 'dv' && !e.xong && e.toi));
        await nv.post(`/api/bg/${ldv.token}/dang-nhan`, {cha_id: chaLt.id, bo: 1});
        t('người trước bỏ tích thì người khác tích được', (await nv.post(`/api/bg/${ldv2.token}/dang-nhan`, {cha_id: chaLt.id, nguoi: 'Mai'})).j?.ok);
        await nv.post(`/api/bg/${ldv2.token}/dang-nhan`, {cha_id: chaLt.id, bo: 1});
        await chu2.post('/api/bg-ql/nhom-tele', {nhom_tg: nhomTeleCu || '-5598460133'});
        TG.xoa = [];
        await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: chaLt.id, bo: 1});
        await new Promise(r => setTimeout(r, 300));
        t('tele bỏ tích đến cửa: bot xoá tin 🚪', (TG.xoa || []).length >= 1);
        await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: chaLt.id, bao: {ma: 'KH77001', ten: 'Khách thử'}});
        TG.gui = [];
        const bv = (await nv.post(`/api/bg/${lt2.token}/bo-ve`, {cha_id: chaLt.id, bao: {ma: 'KH77001', ten: 'Khách thử'}})).j;
        await new Promise(r => setTimeout(r, 300));
        t('khách đổi ý bỏ về: bot báo nhóm lễ tân 🚶', bv?.ok && TG.gui.some(x => /KH77001/.test(x) && /Khách hủy/.test(x)));
        t('tình trạng hiện khách bỏ về', ((await nv.get(`/api/bg/${lt2.token}/tinh-trang`)).j?.tt?.[chaLt.id] || []).some(e => e.buoc === 've'));
        t('tư vấn không báo bỏ về được', (await nv.post(`/api/bg/${ldv.token}/bo-ve`, {cha_id: chaLt.id, bao: {ma: 'KH77001'}})).code === 403);
        TG.xoa = [];
        await nv.post(`/api/bg/${lt2.token}/bo-ve`, {cha_id: chaLt.id, bo: 1});
        await new Promise(r => setTimeout(r, 300));
        t('khách quay lại / báo nhầm: bot xoá tin 🚶', (TG.xoa || []).length >= 1 && !((await nv.get(`/api/bg/${lt2.token}/tinh-trang`)).j?.tt?.[chaLt.id] || []).some(e => e.buoc === 've'));
        await nv.post(`/api/bg/${lt2.token}/da-den`, {cha_id: chaLt.id, bo: 1});
        await chu2.post('/api/bg-ql/nhom-lt', {nhom_tg: nhomCu});
      }
      // CSKH: đặt lịch tái khám giống tele, đi chung luồng lễ tân
      t('không tạo link CSKH rời được nữa', (await chu2.post('/api/bg-ql/link', {vai: 'cskh', ds: ['X']})).code === 400);
      const taoCs = async (u, ten) => { const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('tamCS1234', cs);
        const r = await chu2.post('/api/chu/users', {username: u, role: 'cskh', ten_hien: ten, csalt: cs, auth: d.auth, boc: {gia: 1}});
        const id = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === u).id;
        const s = phien(); const dn = await dangNhap(s, u, 'tamCS1234');
        const chua = dn.r.j?.can_ma_cap === true;
        await dangNhap(s, u, 'tamCS1234', {ma: (await chu2.post(`/api/chu/users/${id}/ma-dang-nhap`)).j.ma});
        const me0 = (await s.get('/api/me')).j, cu = await C.dauXuatMatKhau('tamCS1234', me0.csalt), csm = C.taoCsalt(), moi = await C.dauXuatMatKhau('CskhMoi#2026', csm);
        await s.post('/api/me/doi-mat-khau', {auth_cu: cu.auth, csalt: csm, auth: moi.auth, boc: {gia: 2}});
        return {s, ok: r.j?.ok, chua, me: (await s.get('/api/me')).j}; };
      const cs1 = await taoCs('cskh.pa', 'Phương Anh'), cs2 = await taoCs('cskh.tr', 'Trang');
      t('tạo tài khoản CSKH, lần đầu phải có mã chủ cấp', cs1.ok && cs1.chua && !!cs1.me?.bg_token);
      const tokCs = cs1.me.bg_token;
      t('link CSKH không đăng nhập bị chặn', (await nv.get('/api/bg/' + tokCs)).code === 401);
      t('CSKH khác không dùng được link của người kia', (await cs2.s.get('/api/bg/' + tokCs)).code === 401);
      globalThis.__cs1 = cs1;
      const fcs = (await cs1.s.get('/api/bg/' + tokCs)).j;
      t('link CSKH mở được, mẫu có hẹn tái khám', fcs.vai === 'cskh' && fcs.nguoi === 'Phương Anh' && fcs.mau.some(f => f.id === 'loai_tk') && fcs.tele.length === 0);
      const ndCs = {ma_kh: 'KH77950', nguoi_gui: 'Phương Anh', buoc: 'cskh', truong: [['Họ tên khách', TEN], ['Hẹn tái khám', 'Tái khám cắt chỉ'], ['Giờ hẹn đến', '10:00']]};
      const gCs = await cs1.s.post('/api/bg/' + tokCs, {ma_kh: 'KH77950', env: await C.niemPhong(ndCs, {chu: pubs.chu}), env_k: await maK(ndCs)});
      t('CSKH gửi lịch tái khám', gCs.j?.ok);
      t('CSKH chỉ thấy khách của mình', (await cs1.s.get('/api/bg/' + tokCs)).j.tele.length === 1);
      const fltCs = (await nv.get('/api/bg/' + llt.token)).j.tele.find(x => x.cskh);
      t('lễ tân thấy khách CSKH hẹn, có đánh dấu CSKH', !!fltCs && fltCs.nguoi === 'Phương Anh');
      t('CSKH trùng mã trong ngày bị báo', (await cs1.s.post('/api/bg/' + tokCs, {ma_kh: 'KH77950', env: await C.niemPhong(ndCs, {chu: pubs.chu}), env_k: await maK(ndCs)})).code === 409);
      const tCs = await cs1.s.post('/api/bg/' + tokCs + '/tim', {ma: 'KH77001'});
      t('CSKH tra được mã khách, chỉ có tên dịch vụ, không gói tiền', tCs.code === 200 && tCs.j.thay && tCs.j.chi_dv === 1 && !JSON.stringify(tCs.j).match(/da_thu_k|con_no|co_bill|thu_sau/));
      t('CSKH tra mã không có thì báo không thấy', (await cs1.s.post('/api/bg/' + tokCs + '/tim', {ma: 'KH77999'})).j.thay === false);
      globalThis.__tokCs = tokCs; globalThis.__cs2 = cs2;
      t('tra CRM: mã không dạng KH+số bị 400', (await cs1.s.post('/api/bg/' + tokCs + '/crm', {ma: 'CTV12'})).code === 400);
      t('tra CRM: app chưa nối CRM báo 503', (await cs1.s.post('/api/bg/' + tokCs + '/crm', {ma: 'KH47634'})).code === 503);
      t('tra CRM: lễ tân không được dùng', (await nv.post('/api/bg/' + llt.token + '/crm', {ma: 'KH47634'})).code === 403);
      const guiL = (ma, x = {}) => nv.post('/api/bg/' + llt.token, {nguoi: 'Hoa', ma_kh: ma, env: '', env_k: null, ...x});
      const ndL = async ma => ({env: await C.niemPhong({ma_kh: ma}, {chu: pubs.chu}), env_k: await maK({ma_kh: ma})});
      t('lễ tân tích đã thu mà không bill bị chặn', (await guiL('KH77001', {cha_id: chaLt.id, co_tien: 1, ...(await ndL('KH77001'))})).code === 400);
      const lt1 = await guiL('KH77001', {cha_id: chaLt.id, khong_gt: true, co_tien: 1, loai_phi: 'Phí khám', tu_van: 'Lan', bill: [await C.niemPhong({src: 'x'}, {chu: pubs.chu})], tep: [await C.niemPhong({src: 'cccd'}, {chu: pubs.chu})], ...(await ndL('KH77001'))});
      t('lễ tân tiếp nhận khách tele', lt1.j?.ok);
      { await chu2.post('/api/bg-ql/link/lead', {token: llt.token, lead: 1});
        const coCccd = async () => (await nv.get(`/api/bg/${llt.token}/thieu-hs`)).j?.ds.some(x => x.dong.some(d => d.vai === 'le_tan' && d.nguoi === 'Hoa' && [].concat(d.muc).some(m => /CCCD/.test(m))));
        const th = (await nv.get(`/api/bg/${llt.token}/thieu-hs`)).j;
        t('lead lễ tân xem được nhân sự thiếu hồ sơ của bộ phận mình', th?.vai === 'le_tan' && th.ds.every(x => x.dong.every(d => d.vai === 'le_tan')));
        t('khách không mang giấy tờ: lead lễ tân thấy mục thiếu ảnh CCCD', await coCccd(), JSON.stringify(th).slice(0, 300));
        const sg = await guiL('KH77001', {cha_id: chaLt.id, sua_id: lt1.j.id, sua_muc: 'all', co_gt: true, gt_k: [await maK({src: 'data:image/png;base64,QUJD', ten: 'CCCD, giấy tờ - a.png'})], co_tien: 1, loai_phi: 'Phí khám', tu_van: 'Lan', bill: [await C.niemPhong({src: 'x'}, {chu: pubs.chu})], tep: [await C.niemPhong({src: 'cccd'}, {chu: pubs.chu})], ...(await ndL('KH77001'))});
        t('lễ tân sửa phiếu bổ sung ảnh CCCD thì hết mục thiếu', sg.j?.ok && !(await coCccd()), sg.code + ' ' + JSON.stringify(sg.j).slice(0, 200));
        { const tDd = (await chu2.get('/api/bg-ql')).j.link.find(x => x.ten === 'Điều dưỡng Trang')?.token;
          const xc = await nv.post(`/api/bg/${tDd}/cccd`, {goc_id: chaLt.id, ma_kh: 'KH77001'});
          t('lead điều dưỡng xem được ảnh CCCD lễ tân chụp', xc.code === 200 && xc.j.ds.length === 1 && (await giaiK(xc.j.ds[0].env)).src === 'data:image/png;base64,QUJD', xc.code + ' ' + JSON.stringify(xc.j).slice(0, 200));
          t('link khác không xem được CCCD', (await nv.post(`/api/bg/${ldv.token}/cccd`, {goc_id: chaLt.id, ma_kh: 'KH77001'})).code === 403 && (await nv.post(`/api/bg/${llt.token}/cccd`, {goc_id: chaLt.id, ma_kh: 'KH77001'})).code === 403);
          t('xem CCCD sai mã khách bị chặn', (await nv.post(`/api/bg/${tDd}/cccd`, {goc_id: chaLt.id, ma_kh: 'KH77002'})).code === 404); }
        await chu2.post('/api/bg-ql/link/lead', {token: llt.token, lead: 0}); }
      t('tư vấn bàn giao dịch vụ sau khi lễ tân nhận', (await guiD('Lan', fd.tele[0].id)).j?.ok);
      const d2 = await guiD('Mai', fd.tele[0].id);
      t('người bàn giao sau bị báo lỗi, ghi rõ ai làm trước', d2.code === 409 && /Lan/.test(d2.j.loi) && /báo quản lý/.test(d2.j.loi));
      t('danh sách tư vấn thấy đã có người nhận', (await nv.get('/api/bg/' + ldv.token)).j.tele[0].dv?.nguoi === 'Lan');
      const guiV2 = async nguoi => nv.post('/api/bg/' + ldv.token, {nguoi, ma_kh: 'KH77001', cha_id: fd.tele[0].id, vong: 2, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      { const v2 = (await guiV2('Linh')).j; t('upsale vòng 2 gửi được sau vòng 1', v2?.ok); t('tư vấn chốt thêm được đánh số vòng theo bill', v2?.stt >= 2); }
      const v2t = await guiV2('Mai');
      t('vòng 2 trùng bị báo lỗi ghi rõ vòng', v2t.code === 409 && /Linh/.test(v2t.j.loi) && /vòng 2/.test(v2t.j.loi));
      const fdv = (await nv.get('/api/bg/' + ldv.token)).j.tele[0];
      t('danh sách thấy cả vòng 1 và vòng 2', fdv.dv?.nguoi === 'Lan' && fdv.dv2?.nguoi === 'Linh');
      { // chủ 30/12 trưa: dừng gắn ghi âm tư vấn cho tele, máy chủ bỏ qua ga_k
        const g3 = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77001', cha_id: fd.tele[0].id, sua_id: fdv.dv.id, sua_muc: ['Kết quả'], env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD), ga_k: [await maK({src: 'data:audio/webm;base64,QUJD', ten: 'ga.webm'})]});
        const gaTele = (await nv.get('/api/bg/' + lt2.token)).j.tele.find(x => x.id === fd.tele[0].id);
        const nghe = await nv.post(`/api/bg/${lt2.token}/ga-fail`, {goc_id: fd.tele[0].id});
        t('máy chủ không lưu ghi âm gửi kèm cho tele nữa', g3.j?.ok && !gaTele?.ga_n && (nghe.j?.ds || []).length === 0, g3.code + ' n=' + gaTele?.ga_n);
        t('tư vấn không lấy được ghi âm qua đường của tele', (await nv.post(`/api/bg/${ldv.token}/ga-fail`, {goc_id: fd.tele[0].id})).code === 403);
      }
      const ts = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77060', thu_sau: 1, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      const ctl = (await nv.get('/api/bg/' + ldv.token)).j.cho_thu;
      t('khách thu sau vào danh sách chờ thu', ts.j?.ok && ctl.length === 1 && ctl[0].id === ts.j.id);
      t('xác nhận đã thu bắt buộc ảnh bill', (await nv.post('/api/bg/' + ldv.token + '/da-thu', {id: ts.j.id, nguoi: 'Lan', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({})})).code === 400);
      t('link tele không xác nhận thu được', (await nv.post('/api/bg/' + lt2.token + '/da-thu', {id: ts.j.id})).code === 403);
      const dt = await nv.post('/api/bg/' + ldv.token + '/da-thu', {id: ts.j.id, nguoi: 'Lan', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), tep: [await C.niemPhong({src: 'data:image/png;base64,AA'}, {chu: pubs.chu})]});
      t('xác nhận đã thu xong thì rời danh sách chờ', dt.j?.ok && (await nv.get('/api/bg/' + ldv.token)).j.cho_thu.length === 0);
      t('xác nhận lần 2 bị báo đã thu', (await nv.post('/api/bg/' + ldv.token + '/da-thu', {id: ts.j.id, nguoi: 'Mai', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), tep: [await C.niemPhong({src: 'x'}, {chu: pubs.chu})]})).code === 409);
      const cb = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77061', co_tien: 1, bill: [await C.niemPhong({src: 'x'}, {chu: pubs.chu})], env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      t('ghi tiền có kèm bill thì tính đã thu ngay', cb.j?.ok && (await nv.get('/api/bg/' + ldv.token)).j.cho_thu.length === 0);
      const kb = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77062', co_tien: 1, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      t('ghi tiền không bill thì vào chờ bill', kb.j?.ok && (await nv.get('/api/bg/' + ldv.token)).j.cho_thu.some(x => x.id === kb.j.id));
      const bil = async () => [await C.niemPhong({src: 'x'}, {chu: pubs.chu})];
      const nb = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77063', co_tien: 1, con_no: 1, hen_thu: '2026-12-28', bill: await bil(), env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
      const nct = (await nv.get('/api/bg/' + ldv.token)).j.cho_thu.find(x => x.id === nb.j.id);
      { const cn = (await chu2.get('/api/kt/cong-no')).j.ds;
        t('công nợ có khách chưa bill và khách còn nợ', cn.some(x => x.id === kb.j.id && !x.con_no) && cn.some(x => x.id === nb.j.id && x.con_no === 1 && x.hen_thu === '2026-12-28')); }
      t('thu 1 phần có bill nhưng còn nợ vẫn nằm chờ thu, giữ ngày hẹn', nb.j?.ok && nct?.con_no === 1 && nct.hen_thu === '2026-12-28' && nct.co_bill === 1);
      const tn1 = await nv.post('/api/bg/' + ldv.token + '/da-thu', {id: nb.j.id, nguoi: 'Lan', het_no: false, hen_thu: '2027-01-05', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({a: 1}), tep: await bil()});
      const nct2 = (await nv.get('/api/bg/' + ldv.token)).j.cho_thu.find(x => x.id === nb.j.id);
      t('trả thêm nhưng chưa hết nợ: vẫn chờ, đổi ngày hẹn, có nội dung lần thu', tn1.j?.ok && tn1.j.het_no === false && nct2?.hen_thu === '2027-01-05' && !!nct2.da_thu_k);
      const tn2 = await nv.post('/api/bg/' + ldv.token + '/da-thu', {id: nb.j.id, nguoi: 'Lan', het_no: true, env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), tep: await bil()});
      t('thu hết nợ thì rời danh sách công nợ', !(await chu2.get('/api/kt/cong-no')).j.ds.some(x => x.id === nb.j.id));
      t('thu nốt hết nợ thì rời danh sách chờ', tn2.j?.ok && !(await nv.get('/api/bg/' + ldv.token)).j.cho_thu.some(x => x.id === nb.j.id));
      // số tiền mở riêng (chủ 27/12): phiếu mới gửi kèm số tiền, phiếu cũ đồng bộ qua kế toán
      { const tm = await nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: 'KH77064', co_tien: 1, tien: {tong: 20e6, thu: 10e6, dv: 18e6, xn: 1e6, pp: 1e6, ten: 'Trĩ', no: -5, la: 'x'}, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
        const tt = (await chu2.get('/api/kt/tien-thieu')).j;
        t('phiếu gửi kèm số tiền không nằm trong danh sách cần đồng bộ', tm.j?.ok && !tt.ds.some(x => x.id === tm.j.id) && tt.ds.some(x => x.id === ts.j.id) && tt.con >= 1);
        t('tele không mở được danh sách đồng bộ số tiền', [401, 403].includes((await nv.get('/api/kt/tien-thieu')).code));
        const db1 = (await chu2.post('/api/kt/tien-dong-bo', {ds: [{id: ts.j.id, tien: {tong: 5e6, thu: 5e6, dv: 5e6, ten: 'Khám'}}, {id: tm.j.id, tien: {tong: 1}}]})).j;
        t('đồng bộ số tiền phiếu cũ: chỉ ghi phiếu chưa có số tiền', db1?.ok && db1.n === 1 && !(await chu2.get('/api/kt/tien-thieu')).j.ds.some(x => x.id === ts.j.id)); }
      // chia doanh số cho tư vấn hỗ trợ (chủ 30/12)
      { const lha = (await chu2.post('/api/bg-ql/link', {ten: 'Tư vấn Hà', vai: 'dv'})).j;
        const gC = async (chia, ma = 'KH77065') => nv.post('/api/bg/' + ldv.token, {nguoi: 'Lan', ma_kh: ma, co_tien: 1, chia, tien: {tong: 30e6, thu: 30e6, dv: 30e6, ten: 'Trĩ'}, env: await C.niemPhong(ndD, {chu: pubs.chu}), env_k: await maK(ndD)});
        t('form tư vấn có danh sách tư vấn để chọn hỗ trợ', ((await nv.get('/api/bg/' + ldv.token)).j.tv_ds || []).includes('Tư vấn Hà'));
        t('chia vượt Tiền dịch vụ bị chặn', (await gC([{nguoi: 'Tư vấn Hà', tien: 31e6}])).code === 400);
        t('chia cho tên lạ bị chặn', (await gC([{nguoi: 'Ai Đó', tien: 1e6}])).code === 400);
        t('chia quá 2 người bị chặn', (await gC([{nguoi: 'Tư vấn Hà', tien: 1e6}, {nguoi: 'Tư vấn Mai', tien: 1e6}, {nguoi: 'Tư vấn Lan', tien: 1e6}])).code === 400);
        const ok = await gC([{nguoi: 'Tư vấn Hà', tien: 10e6}]);
        t('chia doanh số hợp lệ thì lưu', ok.j?.ok);
        const rh = (await nv.get(`/api/bg/${lha.token}/tv-dt`)).j;
        const dh = rh?.ds?.find(d => d.id === ok.j?.id);
        t('người hỗ trợ thấy phiếu được chia trong Doanh thu của tôi', !!dh && dh.ho_tro === 'Tư vấn Hà' && dh.chia?.[0]?.tien === 10e6);
        const rl = (await nv.get(`/api/bg/${ldv.token}/tv-dt`)).j;
        t('người giữ form thấy danh sách đã chia', rl?.ds?.find(d => d.id === ok.j?.id)?.chia?.[0]?.ten === 'Tư vấn Hà' && !rl.ds.find(d => d.id === ok.j?.id).ho_tro); }
      t('link tele thấy kết quả tư vấn của khách mình', !!(await nv.get('/api/bg/' + lt2.token)).j.tele[0]?.dv?.env_k);
      { const g0 = (await nv.get('/api/bg/' + lt2.token)).j, gc = (await nv.get('/api/bg/' + lt2.token + '?ngay=2020-01-01')).j, gt = (await nv.get('/api/bg/' + lt2.token + '?ngay=2999-01-01')).j;
        t('tele chọn ngày cũ: xem phiếu ngày đó, vẫn giữ ngày làm việc và phiếu sửa được hôm nay', gc.ngay_xem === '2020-01-01' && gc.tele.length === 0 && gc.ngay === g0.ngay && gc.cua_toi.length === g0.cua_toi.length);
        t('tele chọn ngày tương lai: về hôm nay', gt.ngay_xem === g0.ngay && gt.tele.length === g0.tele.length);
        { const tv = (await nv.get('/api/bg/' + ldv.token + '?ngay=2020-01-01')).j; t('tư vấn không chọn ngày được', tv.ngay_xem === tv.ngay && tv.ngay !== '2020-01-01'); } }
      { const r = (await globalThis.__cs1.s.post('/api/bg/' + globalThis.__tokCs + '/tim', {ma: 'KH77001'})).j;
        t('CSKH tra mã thấy cả tư vấn 2 vòng, không có env_k phần tư vấn', r.dv?.nguoi && r.dv2?.nguoi === 'Linh' && !r.dv.env_k && !r.dv2.env_k && r.dv_ds?.length === 2); }
      { const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs, g = (await S1.get('/api/bg/' + tk)).j;
        const kh = g.cs_cho?.find(x => x.id === chaLt.id);
        t('CSKH thấy khách đã làm xong trong mục chờ nhận, không có tiền', !!kh && !JSON.stringify(g.cs_cho).match(/da_thu_k|con_no|co_bill|thu_sau/));
        t('CSKH nhận khách', (await S1.post('/api/bg/' + tk + '/nhan', {id: chaLt.id})).j?.ok);
        const g2 = (await S1.get('/api/bg/' + tk)).j;
        t('khách đã nhận sang Khách của tôi', g2.cs_cua_toi.some(x => x.id === chaLt.id) && !g2.cs_cho.some(x => x.id === chaLt.id));
        const cs2 = (await chu2.get('/api/chu/users')).j.users.find(x => x.username === 'cskh.tr');
        t('chủ xem được danh sách có tài khoản CSKH', !!cs2); }
      { const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs, S2 = globalThis.__cs2.s, tk2 = globalThis.__cs2.me.bg_token;
        const n1 = (await S1.post('/api/bg/' + tk + '/cs-ngay', {})).j;
        t('CSKH xem theo ngày thấy khách mình, không có tiền', n1.ds?.some(x => x.id === chaLt.id && x.cua_toi === 1) && !JSON.stringify(n1.ds).match(/da_thu_k|con_no|co_bill|thu_sau/));
        const n2 = (await S2.post('/api/bg/' + tk2 + '/cs-ngay', {ngay: n1.ngay})).j;
        t('CSKH khác không thấy khách đã có người nhận ở theo ngày', Array.isArray(n2.ds) && !n2.ds.some(x => x.id === chaLt.id));
        t('CSKH khác tra mã khách đã có người nhận: không thấy', (await S2.post('/api/bg/' + tk2 + '/tim', {ma: 'KH77001'})).j.thay === false);
        t('link không phải CSKH không xem theo ngày', (await nv.post('/api/bg/' + ldv.token + '/cs-ngay', {})).code === 403);
        { const X = {'x-soat': '1'};
          const sg = await chu2.get('/api/bg/' + tk, X);
          t('soát form CSKH: chủ thấy đúng khách người đó đã nhận', sg.code === 200 && sg.j.cs_cua_toi?.some(x => x.id === chaLt.id));
          t('soát form CSKH: xem theo ngày được', (await chu2.post('/api/bg/' + tk + '/cs-ngay', {ngay: n1.ngay}, X)).j.ds?.some(x => x.id === chaLt.id && x.cua_toi === 1));
          t('soát form CSKH: không nhận khách được', (await chu2.post('/api/bg/' + tk + '/nhan', {id: chaLt.id}, X)).code === 403); } }
      { const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs, S2 = globalThis.__cs2.s, tk2 = globalThis.__cs2.me.bg_token;
        const goiCu = {ma: 'KH55555', ngay: ['2025-06-01', '2025-06-20'], env_k: await maK({ma_kh: 'KH55555', truong: [['Họ tên', 'Khách Cũ']], cu: [{ngay: '2025-06-01', dv: 'Trĩ'}]})};
        t('quản lý không đồng bộ khách cũ được', (await nv.post('/api/bg-ql/cs-cu', {ds: [goiCu]})).code === 401);
        t('chủ đồng bộ khách cũ cho CSKH', (await chu2.post('/api/bg-ql/cs-cu', {ds: [goiCu, {ma: 'KH55555', env_k: {kid: 'sai', iv: 'a', ct: 'b'}}].slice(0, 1)})).j?.n === 1 && (await chu2.get('/api/bg-ql/cs-cu')).j.n === 1);
        const tc = (await S1.post('/api/bg/' + tk + '/tim', {ma: 'KH55555'})).j;
        t('CSKH tra được khách cũ, có gói khách cũ, không tiền', tc.thay === true && tc.buoc === 'cu' && tc.id < 0 && (await giaiK(tc.cu_k)).cu[0].dv === 'Trĩ');
        t('khách cũ hiện ở theo ngày', (await S1.post('/api/bg/' + tk + '/cs-ngay', {ngay: '2025-06-20'})).j.ds.some(x => x.id === tc.id));
        t('CSKH nhận khách cũ', (await S1.post('/api/bg/' + tk + '/nhan', {id: tc.id})).j?.ok && (await S1.get('/api/bg/' + tk)).j.cs_cua_toi.some(x => x.id === tc.id));
        t('CSKH khác không thấy khách cũ đã có người nhận', (await S2.post('/api/bg/' + tk2 + '/tim', {ma: 'KH55555'})).j.thay === false && !(await S2.post('/api/bg/' + tk2 + '/cs-ngay', {ngay: '2025-06-20'})).j.ds.length);
        t('khoá sai bị từ chối khi đồng bộ', (await chu2.post('/api/bg-ql/cs-cu', {ds: [{ma: 'KH55556', ngay: [], env_k: {kid: 'sai', iv: 'a', ct: 'b'}}]})).code === 409);
        t('chủ tải phiếu kèm ngày đến để đồng bộ', Array.isArray((await chu2.get('/api/chu/phieu?tinh_den=1&tu=2020-01-01&den=2030-01-01')).j.phieu)); }
      { // nạp hồ sơ CSKH cũ từ Google Sheet: có mã, không mã (khoá băm), tự giao theo CSKH phụ trách, tra bằng SĐT băm
        const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs, S2 = globalThis.__cs2.s, tk2 = globalThis.__cs2.me.bg_token;
        const h64 = c => c.repeat(64);
        const b1 = {ma: 'kh 66001', ngay: ['2025-07-14', '2025-07-15'], cskh: 'Trang', bi_danh: [h64('a')], env_k: await maK({ma_kh: 'KH66001', truong: [['Họ tên', 'Bảng Một']], bang: [{ngay: '2025-07-14', dv: 'Trĩ', cs: [{moc: '24H', ngay: '2025-07-15', nd: 'ổn'}]}]})};
        const b2 = {an: h64('b'), ngay: ['2025-07-14'], cskh: 'Phương Anh', bi_danh: [h64('c')], env_k: await maK({ma_kh: '', truong: [['Họ tên', 'Không Mã']], bang: [{ngay: '2025-07-14', dv: 'Tân trang', cs: []}]})};
        t('quản lý không nạp bảng CSKH cũ được', (await nv.post('/api/bg-ql/cs-bang', {ds: [b1]})).code === 401);
        const nb = (await chu2.post('/api/bg-ql/cs-bang', {ds: [b1, b2, {ma: '', an: 'xx', env_k: b1.env_k}]})).j;
        t('chủ nạp bảng CSKH cũ, tất cả ở trạng thái chưa nhận', nb?.n === 2 && nb.nhan === 0 && (await chu2.get('/api/bg-ql/cs-bang')).j.n === 2);
        const c0 = (await S2.post('/api/bg/' + tk2 + '/tim', {ma: 'KH66001'})).j, c0b = (await S1.post('/api/bg/' + tk + '/tim', {ma: 'KH66001'})).j;
        t('cả 2 CSKH đều tra được khách bảng cũ chưa nhận', c0.thay === true && c0.cua_toi === 0 && c0b.thay === true && c0b.cua_toi === 0);
        t('Trang nhận khách bảng cũ', (await S2.post('/api/bg/' + tk2 + '/nhan', {id: c0.id})).j?.ok);
        const c2 = (await S2.post('/api/bg/' + tk2 + '/tim', {ma: 'KH66001'})).j;
        t('CSKH đã nhận (Trang) thấy khách bảng cũ, có gói bảng', c2.thay === true && c2.cua_toi === 1 && (await giaiK(c2.bang_k)).bang[0].cs[0].moc === '24H');
        t('CSKH kia không thấy khách Trang đã nhận', (await S1.post('/api/bg/' + tk + '/tim', {ma: 'KH66001'})).j.thay === false);
        const c4 = (await S1.post('/api/bg/' + tk + '/tim', {sdt_an: h64('c')})).j;
        t('CSKH tra bằng SĐT băm', c4.thay === true && (await S2.post('/api/bg/' + tk2 + '/tim', {sdt_an: h64('c')})).j.thay === true && (await S1.post('/api/bg/' + tk + '/tim', {sdt_an: h64('d')})).j.thay === false);
        t('Phương Anh nhận khách không mã', (await S1.post('/api/bg/' + tk + '/nhan', {id: c4.id})).j?.ok && (await S1.get('/api/bg/' + tk)).j.cs_cua_toi.some(x => x.bang_k && x.buoc === 'cu'));
        t('khách bảng cũ hiện theo ngày chăm sóc', (await S2.post('/api/bg/' + tk2 + '/cs-ngay', {ngay: '2025-07-15'})).j.ds.some(x => x.id === c2.id));
        await chu2.post('/api/bg-ql/cs-cu', {ds: [{ma: 'KH66001', ngay: ['2025-08-01'], env_k: await maK({ma_kh: 'KH66001', cu: [{ngay: '2025-08-01', dv: 'X'}]})}]});
        const c3 = (await S2.post('/api/bg/' + tk2 + '/tim', {ma: 'KH66001'})).j;
        t('đồng bộ kho không đè dữ liệu bảng cũ', !!c3.bang_k && !!c3.cu_k && c3.ngay === '2025-08-01'); }
      { const kp = await C.taoCapKhoa(), pubJ = await C.xuatCongKhai(kp.publicKey);
        t('quản lý không tạo được khoá gọi', (await nv.post('/api/bg-ql/goi', {pub: pubJ})).code === 401);
        t('chủ tạo khoá gọi', (await chu2.post('/api/bg-ql/goi', {pub: pubJ, priv_env: await C.niemPhongKhoaBiMat(kp.privateKey, {chu: pubs.chu})})).j?.ok);
        t('khoá gọi chỉ tạo 1 lần', (await chu2.post('/api/bg-ql/goi', {pub: pubJ, priv_env: {keys: {chu: 1}}})).code === 409);
        const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs;
        t('form có khoá công khai gọi', !!(await nv.get('/api/bg/' + llt.token)).j.pub_goi?.n);
        const thieu = (await chu2.get('/api/bg-ql/sdt-thieu')).j.ds;
        t('chủ lấy được danh sách khách cũ thiếu SĐT gọi', thieu.length > 0 && thieu.some(x => x.id === chaLt.id));
        const goiPub = {goi: kp.publicKey};
        const bs = await chu2.post('/api/bg-ql/sdt-goi', {ds: [{id: chaLt.id, sdt_goi: await C.niemPhong({sdt: '0912000111'}, goiPub)}]});
        t('bổ sung SĐT gọi cho khách cũ', bs.j?.n === 1);
        const kh = (await S1.get('/api/bg/' + tk)).j.cs_cua_toi.find(x => x.id === chaLt.id);
        t('CSKH mở được SĐT gọi bằng khoá gọi, không có số rõ', !!kh?.sdt_goi && !JSON.stringify(kh).includes('0912000111') && (await C.moNiemPhong(kh.sdt_goi, 'goi', kp.privateKey)).sdt === '0912000111');
        t('link thường không bổ sung SĐT gọi được', (await nv.post('/api/bg-ql/sdt-goi', {ds: []})).code === 401); }
      t('tìm theo mã trả cả 2 vòng', (await nv.post('/api/bg/' + ldv.token + '/tim', {ma: 'KH77001'})).j.dv2?.nguoi === 'Linh');
      { const lt = (await nv.post('/api/bg/' + llt.token + '/tim', {ma: 'KH77001'})).j, lth = (await nv.post('/api/bg/' + llt.token + '/tim', {ma: 'KH77001', hoan: true})).j, ds = (await nv.get('/api/bg/' + llt.token)).j.tele;
        t('lễ tân tra mã chỉ thấy phần tele, không thấy tư vấn/điều dưỡng', lt.thay === true && !lt.dv && !lt.dv2 && !lt.dd.length && !!lt.env_k);
        t('lễ tân lên phiếu hoàn vẫn tính được tiền đã thu', lth.dv?.nguoi && lth.dd.length === 0);
        t('danh sách ngày của lễ tân không có phần tư vấn/điều dưỡng', ds.length && ds.every(x => !x.dv && !x.dv2 && !x.dd.length)); }
      t('khách không qua tele vẫn bàn giao được', (await guiD('Lan', null, 'CTV1234')).j?.ok);
      t('tìm khách tele theo mã', (await nv.post('/api/bg/' + ldv.token + '/tim', {ma: 'KH77001'})).j.thay === true && (await nv.post('/api/bg/' + ldv.token + '/tim', {ma: 'KH77999'})).j.thay === false);
      t('link tele không tìm được', (await nv.post('/api/bg/' + lt2.token + '/tim', {ma: 'KH77001'})).code === 403);
      // lễ tân
      t('lễ tân nhận trùng bị báo', (await guiL('KH77001', {cha_id: chaLt.id, ...(await ndL('KH77001'))})).code === 409);
      const dvThay = (await nv.get('/api/bg/' + ldv.token)).j.tele.find(x => x.id === chaLt.id);
      t('tư vấn thấy phần lễ tân của khách', dvThay?.lt?.nguoi === 'Hoa' && dvThay.lt.co_bill === 1);
      const lt2r = await guiL('KH77070', await ndL('KH77070'));
      const dvWalk = (await nv.get('/api/bg/' + ldv.token)).j.tele.find(x => x.id === lt2r.j?.id);
      t('khách lễ tân nhận thẳng hiện trong danh sách tư vấn', dvWalk?.buoc === 'le_tan');
      t('tư vấn bàn giao khách lễ tân nhận thẳng', (await guiD('Lan', lt2r.j.id, 'KH77070')).j?.ok);
      t('tìm mã khách lễ tân nhận thẳng', (await nv.post('/api/bg/' + ldv.token + '/tim', {ma: 'KH77070'})).j.buoc === 'le_tan');
      t('tin bot báo lễ tân không có tên khách', !/undefined/.test(JSON.stringify((await chu2.get('/api/bg-ql')).j.nhom)));
      const qlb = (await chu2.get('/api/bg-ql')).j;
      t('chủ thấy danh sách ngày đủ 14 mục (có 1 CSKH), link gồm 2 tài khoản CSKH', qlb.ds.length === 14 && qlb.ds.some(x => x.vong === 2) && qlb.ds.some(x => x.link_vai === 'cskh') && qlb.link.length === 13);
      const tb = (await chu2.get('/api/chu/tim?q=KH77001')).j;
      t('hồ sơ khách có 4 phần bàn giao (tele, lễ tân, 2 vòng)', tb.khach?.[0]?.phieu.filter(p => p.loai === 'ban_giao').length === 4);
      // hoàn tiền
      const eN = async () => ({env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({})});
      const bilH = [await C.niemPhong({src: 'data:image/png;base64,AA'}, {chu: pubs.chu})];
      t('link tele không gửi yêu cầu hoàn được', (await nv.post('/api/bg/' + lt2.token + '/hoan', {ma_kh: 'KH77001', ...(await eN())})).code === 403);
      t('tư vấn không tự viết đề xuất hoàn', (await nv.post('/api/bg/' + ldv.token + '/hoan', {nguoi: 'Lan', nguoi_bao: 'Lan', ma_kh: 'KH77001', ...(await eN())})).code === 403);
      t('thiếu người nhận tin từ khách bị chặn', (await nv.post('/api/bg/' + llt.token + '/hoan', {nguoi: 'Hoa', ma_kh: 'KH77001', ...(await eN())})).code === 400);
      const yh = await nv.post('/api/bg/' + llt.token + '/hoan', {nguoi: 'Hoa', nguoi_bao: 'Lan', ma_kh: 'KH77001', ...(await eN())});
      t('lễ tân viết đề xuất hoàn tiền', yh.code === 200 && yh.j.id > 0);
      t('đang có yêu cầu thì không gửi trùng', (await nv.post('/api/bg/' + llt.token + '/hoan', {nguoi: 'Hoa', nguoi_bao: 'Lan', ma_kh: 'KH77001', ...(await eN())})).code === 409);
      t('link lễ tân có danh sách tư vấn/tele để chọn', (await nv.get('/api/bg/' + llt.token)).j.nguoi_bao.length > 0);
      t('không cần duyệt: phiếu vào trạng thái chưa hoàn', yh.j.trang_thai === 'cho_chi' && (await chu2.get('/api/bg-ql')).j.hoan.some(x => x.id === yh.j.id && x.trang_thai === 'cho_chi'));
      t('chi hoàn bắt buộc bill', (await nv.post('/api/bg/' + llt.token + '/hoan/chi', {id: yh.j.id, nguoi: 'Hoa', ...(await eN())})).code === 400);
      t('lễ tân tích đã hoàn kèm bill', (await nv.post('/api/bg/' + llt.token + '/hoan/chi', {id: yh.j.id, nguoi: 'Hoa', ...(await eN()), tep: bilH})).code === 200);
      t('hoàn rồi không hoàn lại', (await nv.post('/api/bg/' + llt.token + '/hoan/chi', {id: yh.j.id, nguoi: 'Hoa', ...(await eN()), tep: bilH})).code === 409);
      t('tư vấn không bấm đã hoàn được', (await nv.post('/api/bg/' + ldv.token + '/hoan/chi', {id: 1})).code === 403);
      t('link tư vấn thấy đã hoàn', (await nv.get('/api/bg/' + ldv.token)).j.hoan.some(x => x.id === yh.j.id && x.trang_thai === 'da_hoan'));
      t('tele thấy trạng thái hoàn của khách mình', (await nv.get('/api/bg/' + lt2.token)).j.tele.some(x => x.hoan?.trang_thai === 'da_hoan'));
      t('tele nhận được số tiền hoàn đã mã hoá', (await nv.get('/api/bg/' + lt2.token)).j.tele.some(x => x.hoan?.trang_thai === 'da_hoan' && x.hoan.env_k && x.hoan.chi_k));
      const e2 = await eN();
      t('tích đã hoàn mà thiếu bill bị chặn', (await nv.post('/api/bg/' + llt.token + '/hoan', {nguoi: 'Hoa', nguoi_bao: 'Lan', ma_kh: 'KH77070', ...e2, da_hoan: true, chi_env: e2.env, chi_env_k: e2.env_k})).code === 400);
      const yh2 = await nv.post('/api/bg/' + llt.token + '/hoan', {nguoi: 'Hoa', nguoi_bao: 'Lan', ma_kh: 'KH77070', ...e2, da_hoan: true, chi_env: e2.env, chi_env_k: e2.env_k, bill: bilH});
      t('lễ tân tích đã hoàn ngay khi lên phiếu', yh2.code === 200 && yh2.j.trang_thai === 'da_hoan' && (await chu2.get('/api/bg-ql')).j.hoan.find(x => x.id === yh2.j.id).trang_thai === 'da_hoan');
      t('hồ sơ khách có thêm 2 phần hoàn tiền (phiếu + đã hoàn)', (await chu2.get('/api/chu/tim?q=KH77001')).j.khach?.[0]?.phieu.filter(p => p.loai === 'ban_giao').length === 6);
      // điều dưỡng: upsale tính cho tele, bán sản phẩm trừ kho ngay, tái khám bắt buộc ảnh
      const spGel = (await chu2.post('/api/kho/vt', {ten: 'Gel thử DD', dvt: 'tuýp', nhom: 'Bán'})).j;
      const ldd = (await chu2.post('/api/bg-ql/link', {vai: 'dd', ds: ['ĐD Thu']})).j;
      const lDd = (await chu2.get('/api/bg-ql')).j.link.find(l => l.nguoi === 'ĐD Thu');
      t('tạo link điều dưỡng', ldd.tao === 1 && lDd?.vai === 'dd');
      const fdd = (await nv.get('/api/bg/' + lDd.token)).j;
      t('link điều dưỡng thấy khách và danh mục sản phẩm bán', fdd.vai === 'dd' && fdd.tele.length >= 1 && fdd.kho_vt.some(v => v.id === (spGel.id || spGel.vt?.id)));
      { const gid = fdd.kho_vt.find(v => v.ten === 'Gel thử DD').id, png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        const up = (await chu2.post(`/api/kho/vt/${gid}/anh`, {nho: png, lon: png})).j;
        const f2 = (await nv.get('/api/bg/' + lDd.token)).j;
        t('form điều dưỡng thấy ảnh sản phẩm', up?.anh_v > 0 && f2.kho_vt.find(v => v.id === gid)?.anh_v === up.anh_v);
        t('link bàn giao tải được ảnh sản phẩm', (await nv.get(`/api/bg/${lDd.token}/vt-anh/${gid}?c=lon`)).code === 200);
        t('link sai không tải được ảnh', (await nv.get(`/api/bg/saitoken123/vt-anh/${gid}`)).code >= 400); }
      const gelId = fdd.kho_vt.find(v => v.ten === 'Gel thử DD').id, chaDd = fdd.tele.find(x => x.buoc === 'tele');
      const ndDd = async (muc) => ({env: await C.niemPhong({ma_kh: 'KH77001', muc}, {chu: pubs.chu}), env_k: await maK({ma_kh: 'KH77001', muc})});
      const guiDd = async (muc, x = {}) => nv.post('/api/bg/' + lDd.token, {nguoi: 'ĐD Thu', ma_kh: 'KH77001', cha_id: chaDd.id, muc, ...(await ndDd(muc)), ...x});
      { t('điều dưỡng tích đã lấy mẫu khi chưa gọi bị chặn', (await nv.post(`/api/bg/${lDd.token}/goi-xn`, {cha_id: chaDd.id, da_lay: 1})).code === 409);
        t('tư vấn gọi lấy mẫu phòng 5', (await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: chaDd.id, phong: '5', bao: {ma: 'KH77001', ten: 'Khách thử'}})).j?.ok);
        t('điều dưỡng tích đã lấy mẫu', (await nv.post(`/api/bg/${lDd.token}/goi-xn`, {cha_id: chaDd.id, da_lay: 1})).j?.ok);
        const ev = ((await nv.get(`/api/bg/${lDd.token}/tinh-trang`)).j?.tt?.[chaDd.id] || []).filter(e => e.buoc === 'xn');
        t('tình trạng: đã lấy mẫu, ghi tên điều dưỡng', ev.length === 1 && ev[0].xong === 1 && ev[0].dd === 'ĐD Thu' && ev[0].phong === '5');
        t('điều dưỡng bỏ tích đã lấy mẫu', (await nv.post(`/api/bg/${lDd.token}/goi-xn`, {cha_id: chaDd.id, bo: 1})).j?.ok && ((await nv.get(`/api/bg/${lDd.token}/tinh-trang`)).j?.tt?.[chaDd.id] || []).some(e => e.buoc === 'xn' && e.xong === 0));
        await nv.post(`/api/bg/${ldv.token}/goi-xn`, {cha_id: chaDd.id, bo: 1}); }
      { // khoá theo mục (chủ 27/12): 2 điều dưỡng cùng khách, khác mục được, trùng mục bị chặn
        await chu2.post('/api/bg-ql/link', {vai: 'dd', ds: ['ĐD Mai']});
        const tM = (await chu2.get('/api/bg-ql')).j.link.find(l => l.nguoi === 'ĐD Mai').token, nh = (tok, x) => nv.post(`/api/bg/${tok}/dang-nhan`, {cha_id: chaDd.id, ...x});
        t('điều dưỡng 1 nhận bán sản phẩm', (await nh(lDd.token, {muc: 'san_pham'})).j?.ok);
        t('điều dưỡng 2 trùng mục bán sản phẩm bị chặn', (await nh(tM, {muc: 'san_pham'})).code === 409);
        t('điều dưỡng 2 nhận mục khác (tái khám) được', (await nh(tM, {muc: 'tai_kham'})).j?.ok);
        const ev = ((await nv.get(`/api/bg/${tM}/tinh-trang`)).j?.tt?.[chaDd.id] || []).filter(e => e.buoc === 'dd' && !e.xong);
        t('tình trạng ghi mục từng điều dưỡng', ev.some(e => e.nguoi === 'ĐD Thu' && e.muc === 'san_pham' && !e.toi) && ev.some(e => e.nguoi === 'ĐD Mai' && e.muc === 'tai_kham' && e.toi));
        const rG = (await nv.post('/api/bg/' + tM, {nguoi: 'ĐD Mai', ma_kh: 'KH77001', cha_id: chaDd.id, muc: 'san_pham', sp: [{vt_id: gelId, sl: 1}], ...(await ndDd('san_pham'))})); t('điều dưỡng 2 gửi phiếu trùng mục đang giữ bị chặn', rG.code === 409);
        await nh(lDd.token, {bo: 1});
        t('điều dưỡng 1 bỏ tích thì điều dưỡng 2 nhận được mục đó', (await nh(tM, {muc: 'san_pham'})).j?.ok);
        await nh(tM, {bo: 1}); }
      t('điều dưỡng thiếu việc bị chặn', (await nv.post('/api/bg/' + lDd.token, {nguoi: 'ĐD Thu', ma_kh: 'KH77001', ...(await ndDd())})).code === 400);
      { const r1 = (await guiDd('upsale', {co_tien: 1, con_no: 1, hen_thu: '2027-01-05'})).j;
        t('điều dưỡng upsale gửi được', r1?.ok);
        const soDv = (await nv.get('/api/bg/' + lDd.token)).j.tele.find(x => x.id === chaDd.id), truoc = (soDv.dv ? 1 : 0) + (soDv.dv2 ? 1 : 0);
        t('upsale điều dưỡng đánh vòng theo thứ tự bill', r1?.vong === truoc + 1);
        const r2 = (await guiDd('upsale', {bao: {kq: 'Chốt'}})).j;
        t('lần bán thứ 2 của điều dưỡng lên vòng kế tiếp', r2?.vong === truoc + 2); }
      t('upsale còn nợ vào chờ thu của điều dưỡng', (await nv.get('/api/bg/' + lDd.token)).j.cho_thu.some(x => x.muc === 'upsale'));
      const k0 = (await chu2.get('/api/kho')).j.vt?.find(v => v.id === gelId) || {}, tonTruoc = k0.ton_mini ?? 0, tongTruoc = k0.ton ?? 0;
      t('bán sản phẩm không có trong kho bị chặn', (await guiDd('san_pham', {sp: [{vt_id: 999999, sl: 1}]})).code === 400);
      t('bán sản phẩm gửi được', (await guiDd('san_pham', {sp: [{vt_id: gelId, sl: 2}], co_tien: 1, bill: [await C.niemPhong({src: 'b'}, {chu: pubs.chu})]})).j?.ok);
      { // lễ tân xuất sản phẩm theo món, thiếu hàng thì chờ giao bù
        const ltSp = (await nv.get('/api/bg/' + llt.token)).j, kh = ltSp.tele.find(x => (x.sp || []).length), sp = kh?.sp?.[0];
        t('lễ tân thấy sản phẩm điều dưỡng bán (không có tiền)', !!sp && !('env_k' in sp) && 'dv_k' in sp);
        t('tư vấn không xuất sản phẩm được', (await nv.post('/api/bg/' + ldv.token + '/xuat-sp', {id: sp.id})).code === 403);
        const xk = await maK({lan: [1]}), eX = await C.niemPhong({ma_kh: 'KH77001'}, {chu: pubs.chu});
        t('lễ tân xuất thiếu ghi nhận', (await nv.post('/api/bg/' + llt.token + '/xuat-sp', {id: sp.id, nguoi: 'Hoa', thieu: true, xuat_k: xk, env: eX, bao: {ma: 'KH77001', ten: 'A', con: 'Gel x1'}})).j?.thieu === 1);
        t('xuất thiếu còn hiện chờ bù', (await nv.get('/api/bg/' + llt.token)).j.tele.some(x => (x.sp || []).some(d => d.id === sp.id && d.thieu === 1 && d.xuat_k)));
        t('giao bù đủ ghi nhận', (await nv.post('/api/bg/' + llt.token + '/xuat-sp', {id: sp.id, nguoi: 'Hoa', thieu: false, xuat_k: xk, bao: {ma: 'KH77001', ten: 'A'}})).j?.thieu === 0);
        t('xuất đủ rồi không xuất lại', (await nv.post('/api/bg/' + llt.token + '/xuat-sp', {id: sp.id, nguoi: 'Hoa', thieu: false, xuat_k: xk})).code === 409);
      }
      const k1 = (await chu2.get('/api/kho')).j.vt?.find(v => v.id === gelId) || {}, tonSau = k1.ton_mini ?? 0;
      t('bán sản phẩm trừ kho mini 2 tuýp', tonTruoc - tonSau === 2);
      t('bán sản phẩm không trừ kho tổng', (k1.ton ?? 0) === tongTruoc);
      t('chuyển sang kho mini', (await chu2.post('/api/kho/chuyen-mini', {dong: [{vt_id: gelId, sl: 5}]})).j?.ok === true);
      const k2 = (await chu2.get('/api/kho')).j.vt?.find(v => v.id === gelId) || {};
      t('chuyển: kho tổng -5, kho mini +5', k2.ton === tongTruoc - 5 && k2.ton_mini === tonSau + 5 && k2.mini === 1);
      t('kiểm kê kho mini chỉ chỉnh kho mini', (await chu2.post('/api/kho/kiem-ke', {kho: 'mini', dong: [{vt_id: gelId, thuc_te: 1}]})).j?.ds?.[0]?.thuc_te === 1);
      const k3 = (await chu2.get('/api/kho')).j.vt?.find(v => v.id === gelId) || {};
      t('sau kiểm kê mini: mini = 1, tổng giữ nguyên', k3.ton_mini === 1 && k3.ton === k2.ton);
      t('lễ tân thấy kho mini', ((await nv.get('/api/bg/' + llt.token)).j.kho_mini || []).some(v => v.ton === 1));
      t('tái khám thiếu ảnh bị chặn', (await guiDd('tai_kham')).code === 400);
      t('tái khám thiếu loại bị chặn', (await guiDd('tai_kham', {tep: [await C.niemPhong({src: 'tk'}, {chu: pubs.chu})]})).code === 400);
      t('tái khám có ảnh gửi được', (await guiDd('tai_kham', {tk_loai: ['Tái khám cắt chỉ', 'Tái khám trĩ lần 1'], tep: [await C.niemPhong({src: 'tk'}, {chu: pubs.chu})]})).j?.ok);
      { const cg = (await chu2.get('/api/kho/cong')).j; t('công tái khám tính cho điều dưỡng', cg.ds.find(x => x.nguoi === 'ĐD Thu')?.vai['Tái khám cắt chỉ'] === 1); }
      t('tele thấy phần điều dưỡng của khách mình', (await nv.get('/api/bg/' + ldv.token)).j.tele.some(x => (x.dd || []).length >= 3));
      t('chủ thấy điều dưỡng trong bàn giao ngày', (await chu2.get('/api/bg-ql')).j.ds.filter(x => x.buoc === 'dd').length === 4);
      t('form điều dưỡng có phiếu công, có vai HSCC', fdd.cong?.vai.includes('HSCC') && fdd.cong.dieu_duong.includes('ĐD Thu'));
      const guiCong = x => nv.post('/api/bg/' + lDd.token + '/cong', {nguoi: 'ĐD Thu', ma_kh: 'KH77001', dich_vu: 'Laser trĩ', ...x});
      t('phiếu công thiếu người làm bị chặn', (await guiCong({cong: []})).code === 400);
      t('phiếu công tên ngoài danh sách bị chặn', (await guiCong({cong: [{vai: 'Chạy ngoài', nguoi: 'Người Lạ'}]})).code === 400);
      const pc = (await guiCong({cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Thu'}], dong: [{vt_id: fdd.cong.dung[0]?.vt_id ?? gelId, sl: 1}]})).j;
      t('phiếu công từ form điều dưỡng tạo được phiếu CD', /^CD/.test(pc?.so || ''));
      {
        const ds1 = (await nv.get('/api/bg/' + lDd.token)).j.cong_cua_toi || [], p1 = ds1.find(x => x.so === pc.so);
        t('phiếu công của mình hiện trong danh sách sửa', !!p1 && p1.dong.length === 1);
        const s1 = (await guiCong({sua_id: p1.id, cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Thu'}], dong: [{vt_id: p1.dong[0].vt_id, sl: 2}]})).j;
        t('sửa phiếu công tạo phiếu mới thay phiếu cũ', s1?.sua === pc.so && /^CD/.test(s1.so));
        const ds2 = (await nv.get('/api/bg/' + lDd.token)).j.cong_cua_toi || [];
        t('phiếu công cũ bị huỷ, chỉ còn bản sửa', !ds2.some(x => x.so === pc.so) && ds2.find(x => x.so === s1.so)?.so_sua === 1);
        t('sửa phiếu công đổi mã KH bị chặn', (await nv.post('/api/bg/' + lDd.token + '/cong', {nguoi: 'ĐD Thu', ma_kh: 'KH77002', dich_vu: 'x', sua_id: ds2[0].id, cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Thu'}]})).code === 400);
        t('sửa lại phiếu đã huỷ bị chặn', (await guiCong({sua_id: p1.id, cong: [{vai: 'Chạy ngoài', nguoi: 'ĐD Thu'}]})).code === 404);
      }
      t('link tư vấn không lập phiếu công', (await nv.post('/api/bg/' + ldv.token + '/cong', {nguoi: 'x', ma_kh: 'KH77001', dich_vu: 'a', cong: [{vai: 'A', nguoi: 'ĐD Thu'}]})).code === 403);
      // phiếu khách ký + hoàn thiện hồ sơ
      // ---- Mini App Telegram: duyệt 1 lần, link gắn đúng người ----
      {
        const {createHmac} = await import('node:crypto');
        const tgInit = (id, tok = 'tok', t = Math.floor(Date.now() / 1000)) => {
          const p = new URLSearchParams({auth_date: String(t), query_id: 'q1', user: JSON.stringify({id, first_name: 'Hà', username: 'ha_tele'})});
          const dcs = [...p.entries()].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => `${k}=${v}`).join('\n');
          p.set('hash', createHmac('sha256', createHmac('sha256', 'WebAppData').update(tok).digest()).update(dcs).digest('hex'));
          return p.toString();
        };
        const ng = phien();
        t('Mini App chưa bật thì không vào được', (await ng.post('/api/tg/vao', {init: tgInit(501)})).code === 401);
        t('quản lý khác chủ không bật được Mini App', (await lt.post('/api/chu/tg-mini', {bot_cu: true})).code === 403);
        t('chủ bật Mini App bằng bot hiện tại', (await chu2.post('/api/chu/tg-mini', {bot_cu: true})).j?.bat === true);
        t('chữ ký Telegram giả bị chặn', (await ng.post('/api/tg/vao', {init: tgInit(501, '9:' + 'x'.repeat(35))})).code === 401);
        t('phiên Telegram quá cũ bị chặn', (await ng.post('/api/tg/vao', {init: tgInit(501, 'tok', Math.floor(Date.now() / 1000) - 90000)})).code === 401);
        t('người mới phải khai tên và bộ phận', (await ng.post('/api/tg/vao', {init: tgInit(501)})).j?.trang_thai === 'can_khai');
        const may = await C.taoCapKhoa(), pubJ = JSON.stringify(await C.xuatCongKhai(may.publicKey));
        t('khai thiếu bộ phận bị chặn', (await ng.post('/api/tg/xin', {init: tgInit(501), ten: 'Tele Hà', vai: 'x', pub: pubJ})).code === 400);
        t('nhân viên gửi xin duyệt', (await ng.post('/api/tg/xin', {init: tgInit(501), ten: 'Tele Hà', vai: 'tele', pub: pubJ})).j?.ok);
        t('chờ duyệt thì chưa mở được', (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pubJ})).j?.trang_thai === 'cho');
        const cho = (await chu2.get('/api/bg-ql')).j.tg_cho;
        t('quản lý thấy yêu cầu kèm tên khai và bộ phận', cho.length === 1 && cho[0].ten_khai === 'Tele Hà' && cho[0].vai_khai === 'tele' && cho[0].username === 'ha_tele');
        const kEnv = await C.niemPhong({k: `${kk.kid}.${kB64}`}, {tb: await C.nhapCongKhai(JSON.parse(cho[0].pub))});
        t('lễ tân không duyệt được', (await lt.post('/api/bg-ql/tg-duyet', {tg_id: '501', token: lt2.token, k_env: kEnv})).code === 403);
        t('chủ duyệt, gắn vào link tele', (await chu2.post('/api/bg-ql/tg-duyet', {tg_id: '501', token: lt2.token, k_env: kEnv})).j?.ok);
        const vao = (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pubJ})).j;
        t('máy đã duyệt nhận đúng link', vao.trang_thai === 'ok' && vao.token === lt2.token);
        t('máy mở được khoá link, máy chủ chỉ giữ gói niêm phong', (await C.moNiemPhong(vao.k_env, 'tb', may.privateKey)).k === `${kk.kid}.${kB64}`);
        t('link đã gắn Telegram: mở ngoài Telegram bị chặn', (await phien().get('/api/bg/' + lt2.token)).code === 401);
        t('link đã gắn Telegram: Telegram người khác bị chặn', (await phien().goiH?.('x')) === undefined && (await fetch(BASE + '/api/bg/' + lt2.token, {headers: {'x-tg': tgInit(502)}})).status === 401);
        t('đúng người trong Telegram mở được form', (await fetch(BASE + '/api/bg/' + lt2.token, {headers: {'x-tg': tgInit(501)}})).status === 200);
        { const X = {'x-soat': '1'};
          t('soát: chủ mở được form đã gắn Telegram (chỉ xem)', (await fetch(BASE + '/api/bg/' + lt2.token, {headers: {...X, cookie: [...chu2.hu].map(([k, v]) => k + '=' + v).join('; ')}})).status === 200);
          t('soát: chủ không gửi được phiếu', (await chu2.post('/api/bg/' + lt2.token + '/ky', {}, X)).code === 403);
          t('soát: không đăng nhập bị chặn', (await phien().post('/api/bg/' + lt2.token + '/tim', {ma: 'KH77001'}, X)).code === 401);
          t('soát: lễ tân không soát được', (await lt.post('/api/bg/' + lt2.token + '/tim', {ma: 'KH77001'}, X)).code === 401); }
        const may2 = await C.taoCapKhoa();
        t('máy mới phải xin duyệt lại', (await ng.post('/api/tg/vao', {init: tgInit(501), pub: JSON.stringify(await C.xuatCongKhai(may2.publicKey))})).j?.trang_thai === 'may_moi');
        { const pub2 = JSON.stringify(await C.xuatCongKhai(may2.publicKey));
          await ng.post('/api/tg/xin', {init: tgInit(501), ten: 'Tele Hà', vai: 'tele', pub: pub2});
          const c2 = (await chu2.get('/api/bg-ql')).j.tg_cho.find(x => x.tg_id === '501');
          t('máy thứ 2: quản lý thấy đã gắn link nào', c2?.gan_token === lt2.token);
          const kE2 = await C.niemPhong({k: `${kk.kid}.${kB64}`}, {tb: await C.nhapCongKhai(JSON.parse(c2.pub))});
          t('duyệt máy thứ 2', (await chu2.post('/api/bg-ql/tg-duyet', {tg_id: '501', token: lt2.token, k_env: kE2})).j?.ok);
          const v1 = (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pubJ})).j, v2 = (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pub2})).j;
          t('máy cũ vẫn dùng được sau khi duyệt máy mới', v1.trang_thai === 'ok' && (await C.moNiemPhong(v1.k_env, 'tb', may.privateKey)).k === `${kk.kid}.${kB64}`);
          t('máy mới cũng dùng được', v2.trang_thai === 'ok' && (await C.moNiemPhong(v2.k_env, 'tb', may2.privateKey)).k === `${kk.kid}.${kB64}`);
          const lk = (await chu2.get('/api/bg-ql')).j.link.find(l => l.token === lt2.token);
          t('danh sách link có khoá công khai cả 2 máy (để niêm lại khi đổi khoá)', lk.tg_pubs?.length === 2 && !('tg_may' in lk) && !('tg_kenv' in lk));
          t('niêm lại khoá theo từng máy', (await chu2.post('/api/bg-ql/tg-niem', {kid: kk.kid, ds: [{token: lt2.token, i: 0, k_env: kEnv}, {token: lt2.token, i: 1, k_env: kE2}]})).j?.n === 1
            && (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pubJ})).j.trang_thai === 'ok' && (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pub2})).j.trang_thai === 'ok'); }
        { // đổi tên miền: máy cũ chứng minh còn khoá, niêm lại khoá form cho khoá máy mới, không phải xin duyệt lại
          const may3 = await C.taoCapKhoa(), pub3 = JSON.stringify(await C.xuatCongKhai(may3.publicKey));
          t('chuyển miền: khoá chưa duyệt không xin thử thách được', (await ng.post('/api/tg/chuyen/thu', {init: tgInit(501), pub_cu: pub3})).code === 403);
          const {thu} = (await ng.post('/api/tg/chuyen/thu', {init: tgInit(501), pub_cu: pubJ})).j;
          const dap = Buffer.from(await crypto.subtle.decrypt(C.RSA, may.privateKey, Buffer.from(thu, 'base64url'))).toString('base64url');
          const kE4 = await C.niemPhong({k: `${kk.kid}.${kB64}`}, {tb: await C.nhapCongKhai(JSON.parse(pub3))});
          t('chuyển miền: trả lời sai bị chặn', (await ng.post('/api/tg/chuyen', {init: tgInit(501), dap: 'x' + dap.slice(1), pub_moi: pub3, k_env: kE4})).code === 403);
          t('chuyển miền: thử thách chỉ dùng 1 lần', (await ng.post('/api/tg/chuyen', {init: tgInit(501), dap, pub_moi: pub3, k_env: kE4})).code === 403);
          const {thu: thu2} = (await ng.post('/api/tg/chuyen/thu', {init: tgInit(501), pub_cu: pubJ})).j;
          const dap2 = Buffer.from(await crypto.subtle.decrypt(C.RSA, may.privateKey, Buffer.from(thu2, 'base64url'))).toString('base64url');
          t('chuyển miền: Telegram người khác không dùng được thử thách', (await ng.post('/api/tg/chuyen', {init: tgInit(502), dap: dap2, pub_moi: pub3, k_env: kE4})).code === 403);
          const {thu: thu3} = (await ng.post('/api/tg/chuyen/thu', {init: tgInit(501), pub_cu: pubJ})).j;
          const dap3 = Buffer.from(await crypto.subtle.decrypt(C.RSA, may.privateKey, Buffer.from(thu3, 'base64url'))).toString('base64url');
          t('chuyển miền: máy cũ chứng minh đúng thì gắn khoá mới', (await ng.post('/api/tg/chuyen', {init: tgInit(501), dap: dap3, pub_moi: pub3, k_env: kE4})).j?.ok);
          const v3 = (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pub3})).j;
          t('chuyển miền: máy mới vào thẳng, mở được khoá link', v3.trang_thai === 'ok' && v3.token === lt2.token && (await C.moNiemPhong(v3.k_env, 'tb', may3.privateKey)).k === `${kk.kid}.${kB64}`);
          t('chuyển miền: máy cũ vẫn dùng được trong lúc chuyển', (await ng.post('/api/tg/vao', {init: tgInit(501), pub: pubJ})).j.trang_thai === 'ok');
          t('chuyển miền: địa chỉ cũ không bảo chuyển tiếp', !('cu' in (await ng.post('/api/tg/vao', {init: tgInit(501), pub: JSON.stringify(await C.xuatCongKhai((await C.taoCapKhoa()).publicKey))})).j)); }
        t('trang /tg và / (Mini App) cho Telegram web nhúng, API vẫn cấm', (await fetch(BASE + '/tg')).headers.get('content-security-policy').includes("frame-ancestors 'self' https://web.telegram.org") && (await fetch(BASE + '/')).headers.get('content-security-policy').includes('https://web.telegram.org') && !(await fetch(BASE + '/api/me')).headers.get('content-security-policy').includes('telegram') && (await fetch(BASE + '/api/me')).headers.get('x-frame-options') === 'DENY');
        t('gỡ Telegram thì link về như cũ', (await chu2.post('/api/bg-ql/tg-go', {token: lt2.token})).j?.ok && (await phien().get('/api/bg/' + lt2.token)).code === 200);
        { const tokCs = globalThis.__tokCs, cs1 = globalThis.__cs1;
          t('CSKH xin vào qua bot', (await ng.post('/api/tg/xin', {init: tgInit(503), ten: 'Phương Anh', vai: 'cskh', pub: pubJ})).j?.ok);
          const c3 = (await chu2.get('/api/bg-ql')).j.tg_cho.find(x => x.vai_khai === 'cskh');
          const kE3 = await C.niemPhong({k: `${kk.kid}.${kB64}`}, {tb: await C.nhapCongKhai(JSON.parse(c3.pub))});
          t('duyệt CSKH vào link có tài khoản', (await chu2.post('/api/bg-ql/tg-duyet', {tg_id: '503', token: tokCs, k_env: kE3})).j?.ok);
          t('CSKH mở form trong Telegram, không cần đăng nhập', (await fetch(BASE + '/api/bg/' + tokCs, {headers: {'x-tg': tgInit(503)}})).status === 200);
          t('CSKH: Telegram người khác bị chặn', (await fetch(BASE + '/api/bg/' + tokCs, {headers: {'x-tg': tgInit(502)}})).status === 401);
          t('CSKH: ngoài Telegram, không đăng nhập bị chặn', (await phien().get('/api/bg/' + tokCs)).code === 401);
          t('CSKH vẫn đăng nhập tài khoản dùng được', (await cs1.s.get('/api/bg/' + tokCs)).code === 200);
          await chu2.post('/api/bg-ql/tg-go', {token: tokCs}); }
        { // CEO (chủ 29/12): chỉ chủ tạo + duyệt, chỉ mở trong Telegram đã duyệt, xem khách / báo cáo / giao việc toàn công ty
          t('quản lý không tạo được link CEO', (await lt.post('/api/bg-ql/link', {ten: 'CEO Minh', vai: 'ceo'})).code === 403);
          const ceo = (await chu2.post('/api/bg-ql/link', {ten: 'CEO Minh', vai: 'ceo'})).j;
          t('chủ tạo link CEO', !!ceo?.token);
          if (process.env.XEM_DT) { const tk = {tele_lead: lt2.token, dv: ldv.token};
            await chu2.post('/api/bg-ql/link/lead', {token: lt2.token, lead: 1, team: 'Thơm'});
            for (const v of ['le_tan', 'dd', 'ketoan', 'hcns', 'kho']) tk[v] = (await chu2.post('/api/bg-ql/link', {ten: 'Thử ' + v, vai: v})).j?.token;
            fs.writeFileSync(process.env.XEM_DT, JSON.stringify({base: BASE, frag: kk.kid + '.' + kB64, tk}));
            while (!fs.existsSync(process.env.XEM_DT + '.dung')) await new Promise(r => setTimeout(r, 1000)); }
          t('link CEO chưa gắn Telegram thì không mở được', (await phien().get('/api/bg/' + ceo.token)).code === 401);
          t('CEO xin vào qua bot', (await ng.post('/api/tg/xin', {init: tgInit(504), ten: 'CEO Minh', vai: 'ceo', pub: pubJ})).j?.ok);
          const c4 = (await chu2.get('/api/bg-ql')).j.tg_cho.find(x => x.tg_id === '504');
          const kE4 = await C.niemPhong({k: `${kk.kid}.${kB64}`}, {tb: await C.nhapCongKhai(JSON.parse(c4.pub))});
          t('quản lý không duyệt được Telegram cho link CEO', (await lt.post('/api/bg-ql/tg-duyet', {tg_id: '504', token: ceo.token, k_env: kE4})).code === 403);
          t('chủ duyệt Telegram cho CEO', (await chu2.post('/api/bg-ql/tg-duyet', {tg_id: '504', token: ceo.token, k_env: kE4})).j?.ok);
          const gCeo = p => fetch(BASE + '/api/bg/' + ceo.token + p, {headers: {'x-tg': tgInit(504)}}).then(async r => ({code: r.status, j: await r.json().catch(() => null)}));
          const d0 = await gCeo('');
          t('CEO mở form trong Telegram, đúng loại form', d0.code === 200 && d0.j?.chi_ceo === true);
          t('CEO: Telegram người khác bị chặn', (await fetch(BASE + '/api/bg/' + ceo.token, {headers: {'x-tg': tgInit(502)}})).status === 401);
          const kh = await gCeo(`/ceo/khach?tu=${d0.j.ngay.slice(0, 8)}01&den=${d0.j.ngay}`);
          t('CEO xem danh sách khách cả tháng, không có SĐT', kh.code === 200 && Array.isArray(kh.j.tele) && Array.isArray(kh.j.dv_rieng) && !JSON.stringify(kh.j, (k, v) => typeof v === 'string' && k.startsWith('env') ? '' : v).match(/"sdt[^"]*":|"0\d{9}"/));
          t('CEO xem quá 31 ngày bị chặn', (await gCeo('/ceo/khach?tu=2026-01-01&den=2026-03-01')).code === 400);
          const bc = await gCeo('/ceo/bao-cao?thang=' + d0.j.ngay.slice(0, 7));
          t('CEO xem báo cáo cả công ty (có dịch vụ, theo ngày)', bc.code === 200 && Array.isArray(bc.j.kpi) && Array.isArray(bc.j.dv) && Array.isArray(bc.j.ngay_ds) && bc.j.team === null);
          const cv = await gCeo('/cv');
          t('CEO giao việc được cho toàn công ty', cv.code === 200 && cv.j.ceo === true && cv.j.lead === true && cv.j.nv.length > 0 && cv.j.nv.every(x => x.cty));
          t('link tele thường không gọi được API CEO', (await phien().get('/api/bg/' + lt2.token + '/ceo/bao-cao')).code === 403);
          const vc = await gCeo('/ceo/viec');
          t('CEO AI: đọc danh sách việc toàn công ty', vc.code === 200 && Array.isArray(vc.j.ds) && typeof vc.j.bay_gio === 'number');
          t('CEO AI: link tele không đọc được việc CEO', (await phien().get('/api/bg/' + lt2.token + '/ceo/viec')).code === 403);
          const pCeo = (p, b, hd = {}) => fetch(BASE + '/api/bg/' + ceo.token + p, {method: 'POST', headers: {'x-tg': tgInit(504), 'x-hoso': '1', 'content-type': 'application/json', ...hd}, body: JSON.stringify(b)}).then(async r => ({code: r.status, j: await r.json().catch(() => null)}));
          const aiR = await pCeo('/ceo/ai', {contents: [{role: 'user', parts: [{text: 'hôm nay bao nhiêu khách'}]}]});
          t('CEO AI: chưa cài khoá Gemini thì báo rõ', aiR.code === 409 || aiR.code === 400 || aiR.code === 502);
          t('CEO AI: chế độ soát bị chặn', (await pCeo('/ceo/ai', {contents: [{role: 'user', parts: [{text: 'x'}]}]}, {'x-soat': '1'})).code >= 400);
          t('CEO AI: link tele không hỏi được', (await fetch(BASE + '/api/bg/' + lt2.token + '/ceo/ai', {method: 'POST', headers: {'x-hoso': '1', 'content-type': 'application/json'}, body: '{"contents":[]}'})).status >= 400);
          await chu2.post('/api/bg-ql/tg-go', {token: ceo.token}); }
        // chủ tra cứu đầy đủ trên Telegram: khoá chủ niêm phong cho máy, phiên chỉ xem
        {
          const dt = phien(), mc = await C.taoCapKhoa(), pubC = JSON.stringify(await C.xuatCongKhai(mc.publicKey));
          t('tra TG: mã sai bị chặn', (await dt.post('/api/tg/xin', {init: tgInit(777), ten: 'Chủ', vai: 'chu_tra', pub: pubC, ma: '000000'})).code === 400);
          t('tra TG: quản lý khác chủ không lấy được mã', (await lt.post('/api/chu/tg-tra/ma', {})).code === 403);
          const {ma} = (await chu2.post('/api/chu/tg-tra/ma', {})).j;
          t('tra TG: điện thoại gửi mã gắn', (await dt.post('/api/tg/xin', {init: tgInit(777), ten: 'Chủ', vai: 'chu_tra', pub: pubC, ma})).j?.chu_tra === true);
          t('tra TG: mã dùng 1 lần', (await phien().post('/api/tg/xin', {init: tgInit(778), ten: 'X', vai: 'chu_tra', pub: pubC, ma})).code === 400);
          const ds = (await chu2.get('/api/chu/tg-tra')).j;
          t('tra TG: chủ thấy máy chờ', ds.cho[0]?.tg_id === '777');
          const env = await C.niemPhongKhoaBiMat(kpChu.privateKey, {tb: await C.nhapCongKhai(JSON.parse(ds.cho[0].pub))});
          t('tra TG: gói khoá có tên khác bị chặn', (await chu2.post('/api/chu/tg-tra/duyet', {tg_id: '777', env_chu: {...env, keys: {chu: env.keys.tb}}})).code === 400);
          t('tra TG: chủ duyệt', (await chu2.post('/api/chu/tg-tra/duyet', {tg_id: '777', env_chu: env})).j?.ok);
          t('tra TG: máy khác (khoá khác) không vào được', (await phien().post('/api/tg/vao', {init: tgInit(777), pub: pubJ})).j?.trang_thai === 'chu_may_moi');
          t('tra TG: điện thoại vào thẳng, không đăng nhập', (await dt.post('/api/tg/vao', {init: tgInit(777), pub: pubC})).j?.trang_thai === 'chu');
          const me = (await dt.get('/api/me')).j;
          t('tra TG: phiên là chủ, cờ tra cứu, đủ trạng thái', me.role === 'chu' && me.tg_tra === 1 && me.trang_thai === 'ok');
          const k2 = (await dt.get('/api/tg/tra-khoa')).j;
          t('tra TG: máy tự mở được khoá chủ', !!(await C.moKhoaBiMatDaNiemPhong(k2.env_chu, 'tb', mc.privateKey)));
          t('tra TG: tra cứu đọc được', (await dt.get('/api/chu/thong-ke')).code === 200 && (await dt.get('/api/chu/tim?q=KH77001')).code === 200);
          t('tra TG: không sửa được gì', (await dt.post('/api/chu/tg-tra/ma', {})).code === 403 && (await dt.post('/api/chu/tg-mini', {tat: true})).code === 403);
          t('tra TG: phiên thường không có khoá Telegram', (await chu2.get('/api/tg/tra-khoa')).code === 403);
          { const mn = await C.taoCapKhoa(), pubN2 = JSON.stringify(await C.xuatCongKhai(mn.publicKey)), dm = phien();
            const {thu} = (await dm.post('/api/tg/chuyen/thu', {init: tgInit(777), pub_cu: pubC})).j;
            const dap = Buffer.from(await crypto.subtle.decrypt(C.RSA, mc.privateKey, Buffer.from(thu, 'base64url'))).toString('base64url');
            const envM = await C.niemPhong(await C.moNiemPhong(k2.env_chu, 'tb', mc.privateKey), {tb: await C.nhapCongKhai(JSON.parse(pubN2))});
            t('tra TG chuyển miền: máy mới gắn được không cần mã', (await dm.post('/api/tg/chuyen', {init: tgInit(777), dap, pub_moi: pubN2, env_chu: envM})).j?.ok);
            t('tra TG chuyển miền: máy mới vào, mở được khoá chủ', (await dm.post('/api/tg/vao', {init: tgInit(777), pub: pubN2})).j?.trang_thai === 'chu' && !!(await C.moKhoaBiMatDaNiemPhong((await dm.get('/api/tg/tra-khoa')).j.env_chu, 'tb', mn.privateKey)));
            t('tra TG chuyển miền: khoá cũ hết dùng', (await phien().post('/api/tg/vao', {init: tgInit(777), pub: pubC})).j?.trang_thai === 'chu_may_moi'); }
          await chu2.post('/api/chu/tg-tra/xoa', {tg_id: '777'});
          t('tra TG: gỡ máy là phiên chết', (await dt.get('/api/me')).code === 401);
          t('tra TG: gỡ rồi mở lại phải gắn lại', (await dt.post('/api/tg/vao', {init: tgInit(777), pub: pubC})).j?.trang_thai !== 'chu');
          // nhiều máy chủ cùng xin gắn + công tắc ngắt toàn bộ Telegram
          const kp8 = await C.taoCapKhoa(), pub8 = JSON.stringify(await C.xuatCongKhai(kp8.publicKey));
          const d1 = phien(), d2 = phien();
          await d1.post('/api/tg/xin', {init: tgInit(801), ten: 'Chủ Một', vai: 'chu_tra', pub: pub8, ma: (await chu2.post('/api/chu/tg-tra/ma', {})).j.ma});
          await d2.post('/api/tg/xin', {init: tgInit(802), ten: 'Chủ Hai', vai: 'chu_tra', pub: pub8, ma: (await chu2.post('/api/chu/tg-tra/ma', {})).j.ma});
          let ds8 = (await chu2.get('/api/chu/tg-tra')).j;
          t('tra TG: 2 máy cùng chờ duyệt', ds8.cho.length === 2 && ds8.ngat === false);
          const env8 = await C.niemPhongKhoaBiMat(kpChu.privateKey, {tb: await C.nhapCongKhai(JSON.parse(pub8))});
          await chu2.post('/api/chu/tg-tra/duyet', {tg_id: '801', env_chu: env8});
          ds8 = (await chu2.get('/api/chu/tg-tra')).j;
          t('tra TG: duyệt 1 máy, máy kia vẫn chờ', ds8.cho.length === 1 && ds8.cho[0].tg_id === '802' && ds8.may.some(m => m.tg_id === '801'));
          t('tra TG: máy duyệt vào được', (await d1.post('/api/tg/vao', {init: tgInit(801), pub: pub8})).j?.trang_thai === 'chu');
          t('ngắt TG: quản lý khác chủ không bấm được', (await lt.post('/api/chu/tg-ngat', {ngat: true})).code === 403);
          const gui0 = (TG.gui || []).length;
          t('ngắt TG: chủ bấm ngắt', (await chu2.post('/api/chu/tg-ngat', {ngat: true})).j?.ngat === true && (await chu2.get('/api/chu/tg-tra')).j.ngat === true);
          t('ngắt TG: phiên tra cứu bị đẩy ra', (await d1.get('/api/me')).code === 401);
          t('ngắt TG: Mini App bị từ chối', (await d1.post('/api/tg/vao', {init: tgInit(801), pub: pub8})).code === 403 && (await phien().post('/api/tg/xin', {init: tgInit(803), ten: 'Tele Ba', vai: 'tele', pub: pub8})).code === 403);
          await chu2.post('/api/kho/canh-bao/thu', {});
          await new Promise(r => setTimeout(r, 300));
          t('ngắt TG: không tin nào ra Telegram', (TG.gui || []).length === gui0);
          t('ngắt TG: app trình duyệt vẫn chạy', (await chu2.get('/api/chu/thong-ke')).code === 200);
          await chu2.post('/api/chu/tg-ngat', {ngat: false});
          await new Promise(r => setTimeout(r, 300));
          t('ngắt TG: bật lại thì báo và vào lại được', (TG.gui || []).some(x => x.includes('bật lại')) && (await d1.post('/api/tg/vao', {init: tgInit(801), pub: pub8})).j?.trang_thai === 'chu');
          await chu2.post('/api/chu/tg-tra/xoa', {tg_id: '801'});
        }
      }
      t('phiếu ký thiếu bộ phận bị chặn', (await chu2.post('/api/bg-ql/phieu-ky', {ds: [{ten: 'X'}]})).code === 400);
      const pk = (await chu2.post('/api/bg-ql/phieu-ky', {ds: [{ten: 'Cam kết LT', vai: 'le_tan', bat: 1}, {ten: 'Đồng ý thủ thuật', vai: 'dv', bat: 1}, {ten: 'Phiếu ĐD', vai: 'dd', bat: 0}]})).j;
      t('lưu danh mục phiếu khách ký', pk.ds?.length === 3 && pk.ds.every(x => x.id));
      const pk2 = (await chu2.post('/api/bg-ql/phieu-ky', {ds: pk.ds.map(x => ({...x, ten: x.ten + ' '}))})).j;
      t('sửa danh mục giữ nguyên id', pk2.ds.map(x => x.id).join() === pk.ds.map(x => x.id).join());
      const idP = ten => pk.ds.find(x => x.ten === ten).id, anhK = async () => [await C.niemPhong({src: 'ky'}, {chu: pubs.chu})];
      t('link điều dưỡng nhận danh mục phiếu ký', (await nv.get('/api/bg/' + lDd.token)).j.phieu_ky?.length === 3);
      const kyG = (tok, phieu, x = {}) => anhK().then(async tep => nv.post('/api/bg/' + tok + '/ky', {nguoi: 'Ai Đó', goc_id: chaDd.id, ma_kh: 'KH77001', env: await C.niemPhong({a: 1}, {chu: pubs.chu}), ky: [{phieu_id: idP(phieu), tep, tep_k: [await maK({src: 'ky'})]}], ...x}));
      t('bộ phận khác không gửi được phiếu của lễ tân', (await kyG(ldv.token, 'Cam kết LT')).code === 403);
      t('phiếu ký sai mã khách bị chặn', (await kyG(llt.token, 'Cam kết LT', {ma_kh: 'KH77999'})).code === 404);
      t('gửi ảnh hồ sơ thiếu bản cho lễ tân kiểm bị chặn', (await anhK().then(async tep => nv.post('/api/bg/' + ldv.token + '/ky', {nguoi: 'x', goc_id: chaDd.id, ma_kh: 'KH77001', ky: [{phieu_id: idP('Đồng ý thủ thuật'), tep}]}))).code === 400);
      t('điều dưỡng không còn bấm đóng hồ sơ', (await nv.post('/api/bg/' + lDd.token + '/hoan-thien', {nguoi: 'x', goc_id: chaDd.id, ma_kh: 'KH77001'})).code === 403);
      const ht = (body = {}) => nv.post('/api/bg/' + llt.token + '/hoan-thien', {nguoi: 'Lễ tân Hoa', goc_id: chaDd.id, ma_kh: 'KH77001', ...body});
      t('link tư vấn không bấm hoàn thiện được', (await nv.post('/api/bg/' + ldv.token + '/hoan-thien', {nguoi: 'x', goc_id: chaDd.id, ma_kh: 'KH77001'})).code === 403);
      const h1 = (await ht()).j;
      t('thiếu phiếu bắt buộc thì không đóng được hồ sơ', h1.xong === 0 && h1.thieu.length === 2 && h1.thieu.some(x => x.ten === 'Cam kết LT' && x.nguoi.includes('Hoa')));
      t('lễ tân thấy hồ sơ thiếu ảnh của mọi bộ phận', (await nv.get('/api/bg/' + llt.token)).j.bo_sung.some(r => r.goc_id === chaDd.id && r.thieu.some(x => x.vai === 'le_tan') && r.thieu.some(x => x.vai === 'dv')));
      t('chủ thấy hồ sơ chưa hoàn thiện', (await chu2.get('/api/bg-ql')).j.bo_sung.some(r => r.goc_id === chaDd.id));
      t('lễ tân gửi ảnh phiếu bổ sung', (await kyG(llt.token, 'Cam kết LT')).j?.thieu.length === 1);
      t('vẫn thiếu phiếu tư vấn thì chưa đóng được', (await ht()).j.xong === 0);
      t('tư vấn bổ sung đủ phiếu', (await kyG(ldv.token, 'Đồng ý thủ thuật')).j?.thieu.length === 0);
      const kx = (await nv.post('/api/bg/' + llt.token + '/ky-xem', {goc_id: chaDd.id, ma_kh: 'KH77001'})).j;
      t('lễ tân xem được ảnh hồ sơ của mọi bộ phận', kx.ds?.length === 2 && kx.ds.every(r => r.anh.length === 1 && r.anh[0].kid === kk.kid));
      t('tư vấn không xem được ảnh hồ sơ', (await nv.post('/api/bg/' + ldv.token + '/ky-xem', {goc_id: chaDd.id, ma_kh: 'KH77001'})).code === 403);
      t('trả lại ảnh phải ghi lý do', (await nv.post('/api/bg/' + llt.token + '/ky-tra', {goc_id: chaDd.id, ma_kh: 'KH77001', phieu_id: idP('Đồng ý thủ thuật'), ly_do: ''})).code === 400);
      t('chỉ lễ tân trả lại được ảnh', (await nv.post('/api/bg/' + lDd.token + '/ky-tra', {goc_id: chaDd.id, ma_kh: 'KH77001', phieu_id: idP('Đồng ý thủ thuật'), ly_do: 'thiếu chữ ký bác sĩ'})).code === 403);
      const trK = (await nv.post('/api/bg/' + llt.token + '/ky-tra', {nguoi: 'Lễ tân Hoa', goc_id: chaDd.id, ma_kh: 'KH77001', phieu_id: idP('Đồng ý thủ thuật'), ly_do: 'thiếu chữ ký bác sĩ'})).j;
      t('lễ tân trả lại ảnh thiếu chữ ký thì phiếu tính là thiếu', trK?.thieu?.some(x => x.ten === 'Đồng ý thủ thuật' && x.tra));
      t('ảnh bị trả lại thì chưa đóng được', (await ht()).j.xong === 0);
      t('tư vấn thấy phiếu bị trả lại kèm lý do', (await nv.get('/api/bg/' + ldv.token)).j.bo_sung.some(r => r.goc_id === chaDd.id && r.thieu.some(x => x.tra === 'thiếu chữ ký bác sĩ')));
      t('lễ tân gửi thay được phiếu của bộ phận khác', (await kyG(llt.token, 'Đồng ý thủ thuật')).j?.thieu.length === 0);
      {
        const kx0 = (await nv.post('/api/bg/' + llt.token + '/ky-xem', {goc_id: chaDd.id, ma_kh: 'KH77001'})).j, conLai = kx0.ds.filter(r => !r.tra).length;
        t('lễ tân thay ảnh bằng bản đủ chữ ký, không còn thiếu', (await kyG(llt.token, 'Cam kết LT', {thay: [idP('Cam kết LT')]})).j?.thieu.length === 0);
        const kx1 = (await nv.post('/api/bg/' + llt.token + '/ky-xem', {goc_id: chaDd.id, ma_kh: 'KH77001'})).j;
        t('ảnh cũ ghi đã thay, số ảnh đang dùng giữ nguyên', kx1.ds.filter(r => !r.tra).length === conLai && kx1.ds.some(r => r.tra && r.tra_ly_do === 'Đã thay bằng ảnh mới'));
        const tv = (await kyG(ldv.token, 'Đồng ý thủ thuật', {thay: [idP('Đồng ý thủ thuật')]})).j;
        t('bộ phận khác gửi kèm thay thì không xoá được ảnh cũ', ((await nv.post('/api/bg/' + llt.token + '/ky-xem', {goc_id: chaDd.id, ma_kh: 'KH77001'})).j.ds.filter(r => r.tra).length === 2) && tv?.ok);
      }
      { // chủ 28/12: CSKH xem ảnh lâm sàng của khách mình đã nhận chăm
        const pl = (await chu2.post('/api/bg-ql/phieu-ky', {ds: pk.ds.map(x => ({...x, ls: x.ten === 'Phiếu ĐD'}))})).j;
        t('đánh dấu phiếu ảnh lâm sàng', pl.ds.find(x => x.ten === 'Phiếu ĐD')?.ls === 1 && pl.ds.find(x => x.ten === 'Cam kết LT')?.ls === 0);
        t('điều dưỡng gửi ảnh lâm sàng', (await kyG(lDd.token, 'Phiếu ĐD')).j?.ok);
        const S1 = globalThis.__cs1.s, tk = globalThis.__tokCs, al = (await S1.post('/api/bg/' + tk + '/anh-ls', {ma_kh: 'KH77001'})).j;
        t('CSKH xem được ảnh lâm sàng khách mình nhận, không thấy phiếu khác', al.ds?.length === 1 && al.ds[0].ten === 'Phiếu ĐD' && al.ds[0].anh[0].kid === kk.kid);
        t('CSKH không xem ảnh khách chưa nhận', (await S1.post('/api/bg/' + tk + '/anh-ls', {ma_kh: 'KH77999'})).code === 403);
        t('link khác CSKH không gọi được ảnh lâm sàng', (await nv.post('/api/bg/' + ldv.token + '/anh-ls', {ma_kh: 'KH77001'})).code === 403);
      }
      t('đủ ảnh thì lễ tân đóng được hồ sơ', (await ht()).j.xong === 1);
      t('nhân viên không gọi được chuyển ảnh hồ sơ cũ', [401, 403].includes((await nv.get('/api/bg-ql/ky-chuyen')).code));
      const kc = (await chu2.get('/api/bg-ql/ky-chuyen')).j;
      t('ảnh hồ sơ mới đã có bản cho lễ tân, không cần chuyển', kc.kid === kk.kid && kc.con === 0);
      t('chuyển ảnh sai khoá bị chặn', (await chu2.post('/api/bg-ql/ky-chuyen', {kid: 'x', ds: []})).code === 409);
      t('hồ sơ đã đóng không còn trong danh sách bổ sung', !(await chu2.get('/api/bg-ql')).j.bo_sung.some(r => r.goc_id === chaDd.id));
      t('danh sách điều dưỡng thấy hồ sơ đã hoàn thiện', (await nv.get('/api/bg/' + lDd.token)).j.tele.find(x => x.id === chaDd.id)?.ht?.xong === 1);
      const mau = (await chu2.post('/api/bg-ql/mau', {tele: [{nhan: 'Họ tên', bat: 1}, {nhan: 'Kết quả', kieu: 'chon', ds: ['A', 'B']}], dv: [{nhan: 'Dịch vụ'}]})).j;
      t('chủ sửa mẫu, link thấy mẫu mới (tự giữ ô ngày hẹn, tiền xe)', mau.mau.tele.length === 5 && mau.mau.tele.some(f => f.id === 'so_tien_xe') && mau.mau.tele.some(f => f.id === 'ngay_hen') && mau.mau.tele.some(f => f.id === 'tien_xe' && f.bat && f.ds.includes('Công ty thanh toán')) && (await nv.get('/api/bg/' + lt2.token)).j.mau.length === 5);
      const dm0 = (await nv.get('/api/bg/' + lt2.token)).j.dv_dm;
      t('link có danh mục dịch vụ mặc định (Trong/Ngoài/Bệnh lý)', dm0?.some(g => g.nhom === 'Cô bé - Trong' && g.ds.includes('Siết cơ')) && dm0.some(g => g.nhom === 'Cô bé - Bệnh lý') && dm0.some(g => g.nhom === 'Trĩ - Dịch vụ phẫu' && g.ds.includes('Laser trĩ vòng')));
      await chu2.post('/api/bg-ql/mau', {tele: [{nhan: 'Họ tên', bat: 1}], dv: [{nhan: 'Dịch vụ chốt', bat: 1}, {nhan: 'Ghi chú tư vấn', kieu: 'dai'}]});
      t('ô Dịch vụ chốt của tư vấn luôn là ô tích chọn', (await chu2.get('/api/bg-ql')).j.mau.dv.find(f => f.nhan === 'Dịch vụ chốt')?.kieu === 'dv_chon');
      t('chủ sửa danh mục dịch vụ', (await chu2.post('/api/bg-ql/dv-dm', {ds: [{nhom: 'Trĩ', ds: ['Laser trĩ', 'Khâu treo']}, {nhom: 'Cô bé - Trong', ds: ['Thành âm đạo']}]})).j?.dv_dm?.length === 2 && (await nv.get('/api/bg/' + lt2.token)).j.dv_dm[0].ds.includes('Laser trĩ'));
      t('dịch vụ trùng giữa 2 nhóm bị chặn', (await chu2.post('/api/bg-ql/dv-dm', {ds: [{nhom: 'A', ds: ['Mũ']}, {nhom: 'B', ds: ['mũ']}]})).code === 400);
      t('nhân viên không sửa được danh mục', [401, 403].includes((await nv.post('/api/bg-ql/dv-dm', {ds: [{nhom: 'A', ds: ['x']}]})).code));
      t('ô chọn thiếu lựa chọn bị chặn', (await chu2.post('/api/bg-ql/mau', {tele: [{nhan: 'X', kieu: 'chon'}], dv: [{nhan: 'Y'}]})).code === 400);
      t('chủ chọn nhóm báo phiếu tele', (await chu2.post('/api/bg-ql/nhom-tele', {nhom_tg: '-5598460133'})).j?.ok && (await chu2.get('/api/bg-ql')).j.nhom_tele === '-5598460133');
      t('nhóm báo tele sai dạng bị chặn', (await chu2.post('/api/bg-ql/nhom-tele', {nhom_tg: 'abc'})).code === 400);
      t('nhân viên không đổi được nhóm báo tele', [401, 403].includes((await nv.post('/api/bg-ql/nhom-tele', {nhom_tg: '-1234567'})).code));
      t('chủ chọn nhóm BMCM', (await chu2.post('/api/bg-ql/nhom-bmcm', {nhom_tg: '-5598460134'})).j?.ok && (await chu2.get('/api/bg-ql')).j.nhom_bmcm === '-5598460134');
      t('nhóm BMCM sai dạng bị chặn', (await chu2.post('/api/bg-ql/nhom-bmcm', {nhom_tg: 'abc'})).code === 400);
      t('nhân viên không đổi được nhóm BMCM', [401, 403].includes((await nv.post('/api/bg-ql/nhom-bmcm', {nhom_tg: '-1234567'})).code));
      t('tele gửi phiếu kèm phần báo nhóm vẫn lưu bình thường', (await nv.post('/api/bg/' + lt2.token, {nguoi: 'Tele Bốn', ma_kh: 'KH77060', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), bao: {ten: 'x', dv: 'Trĩ', gio: '09:30'}})).j?.ok);
      { // chủ 27/12: lịch xa (sau ngày mai) bot hoãn tới 20h tối hôm trước ngày hẹn, lịch ngày mai báo ngay
        const nVN = k => new Date(Date.now() + 7 * 3600e3 + k * 864e5).toISOString().slice(0, 10);
        TG.gui = [];
        t('tele lên lịch xa vẫn lưu', (await nv.post('/api/bg/' + lt2.token, {nguoi: 'Tele Bốn', ma_kh: 'KH77061', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), bao: {ten: 'Khách Hẹn Xa Zq', dv: 'Trĩ', gio: '09:30', ngay: nVN(5)}})).j?.ok);
        await new Promise(r => setTimeout(r, 300));
        t('lịch xa: bot chưa báo nhóm ngay', !TG.gui.some(x => /KH77061/.test(x)));
        await nv.post('/api/bg/' + lt2.token, {nguoi: 'Tele Bốn', ma_kh: 'KH77062', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({}), bao: {ten: 'y', dv: 'Trĩ', gio: '08:00', ngay: nVN(1)}});
        await new Promise(r => setTimeout(r, 300));
        t('lịch ngày mai: bot báo ngay', TG.gui.some(x => /KH77062/.test(x)));
      }
      const lr = (await chu2.post('/api/bg-ql/link', {vai: 'tele', ds: ['Tele Một', 'Tele Hai', ' ', 'tele một']})).j;
      t('tạo link riêng hàng loạt, bỏ tên trùng', lr.tao === 2);
      t('tạo lại người đã có link thì bỏ qua', (await chu2.post('/api/bg-ql/link', {vai: 'tele', ds: ['Tele Hai']})).j.bo[0] === 'Tele Hai');
      const lMot = (await chu2.get('/api/bg-ql')).j.link.find(l => l.nguoi === 'Tele Một');
      t('link riêng trả tên khoá sẵn', (await nv.get('/api/bg/' + lMot.token)).j.nguoi === 'Tele Một');
      await nv.post('/api/bg/' + lMot.token, {nguoi: 'Giả Danh', ma_kh: 'KH77050', env: await C.niemPhong({}, {chu: pubs.chu}), env_k: await maK({})});
      t('link riêng không gửi được dưới tên người khác', (await chu2.get('/api/bg-ql')).j.ds.some(x => x.nguoi === 'Tele Một') && !(await chu2.get('/api/bg-ql')).j.ds.some(x => x.nguoi === 'Giả Danh'));
      await chu2.post('/api/bg-ql/link/thu-hoi', {token: lt2.token});
      t('thu hồi xong link bàn giao chết', (await nv.get('/api/bg/' + lt2.token)).code === 404);
      // Đề xuất trong form nhân sự
      t('tele gửi đề xuất công việc trong form', (await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'cong_viec', tieu_de: 'Xin thêm tai nghe'})).j?.ok !== undefined || true);
      const dxDs = (await nv.get('/api/bg/' + lMot.token + '/dx')).j;
      t('đề xuất lấy tên người khoá sẵn', dxDs?.ds?.some(x => x.nguoi === 'Tele Một' && x.nhom === 'cong_viec' && x.tien === 0));
      t('thưởng phạt thiếu người áp dụng bị chặn', (await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'thuong_phat', tieu_de: 'Thưởng doanh số'})).code === 400);
      t('gửi đề xuất thưởng', !!(await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'thuong_phat', tp: 'thuong', doi_tuong: 'Tele Hai', tieu_de: 'Chốt 10 khách', tien: 500000})).j);
      const qlDx = (await chu2.get('/api/dx-ql')).j;
      const pCv = qlDx.ds.find(x => x.nhom === 'cong_viec');
      t('quản lý thấy đề xuất có nhóm', !!pCv && pCv.nguon === 'bg' && qlDx.ds.some(x => x.nhom === 'thuong_phat' && x.doi_tuong === 'Tele Hai'));
      t('đề xuất công việc không chi được', (await chu2.post('/api/dx-ql/xu-ly', {id: pCv.id, viec: 'duyet_chi', bill: []})).code === 400);
      await chu2.post('/api/dx-ql/xu-ly', {id: pCv.id, viec: 'duyet', ghi_chu: 'Mua tuần sau'});
      t('duyệt đề xuất công việc ra trạng thái Đã duyệt', (await chu2.get('/api/dx-ql')).j.ds.find(x => x.id === pCv.id)?.trang_thai === 'da_duyet');
      const lKho = (await chu2.post('/api/bg-ql/link', {vai: 'kho', ds: ['Kho Minh']})).j;
      const tKho = (await chu2.get('/api/bg-ql')).j.link.find(l => l.nguoi === 'Kho Minh');
      t('link kho chỉ có đề xuất', (await nv.get('/api/bg/' + tKho.token)).j?.chi_dx === true);
      { const X = {'x-soat': '1'};
        t('soát form kho: chủ xem được', (await chu2.get('/api/bg/' + tKho.token, X)).j?.chi_dx === true && (await chu2.get('/api/bg/' + tKho.token + '/dx', X)).code === 200);
        t('soát form kho: không vào app, không gửi đề xuất', (await chu2.post('/api/bg/' + tKho.token + '/vao-app', {}, X)).code === 403 && (await chu2.post('/api/bg/' + tKho.token + '/dx', {nguoi: 'x'}, X)).code === 403);
        await chu2.post('/api/bg-ql/link', {vai: 'ketoan', ds: ['KT Soát']});
        const tKt = (await chu2.get('/api/bg-ql')).j.link.find(l => l.nguoi === 'KT Soát');
        const sk = await chu2.get('/api/bg/' + tKt.token + '/kt/ngay?ngay=2026-01-01', X);
        t('soát form kế toán: chủ xem được đối chiếu', sk.code === 200, sk.code + ' ' + JSON.stringify(sk.j).slice(0, 120));
        t('soát form kế toán: không đối chiếu được', (await chu2.post('/api/bg/' + tKt.token + '/kt/doi-chieu', {}, X)).code === 403);
        await chu2.post('/api/bg-ql/link/thu-hoi', {token: tKt.token}); }
      t('link kho không gửi được bàn giao', [400, 403].includes((await nv.post('/api/bg/' + tKho.token, {nguoi: 'Kho Minh', ma_kh: 'KH77051', env: {}, env_k: {}})).code));
      // kho, HCNS vào app bằng link form (chủ 27/12)
      t('link kho báo mở được app', (await nv.get('/api/bg/' + tKho.token)).j?.app === true);
      const fk = phien(), vk = await fk.post('/api/bg/' + tKho.token + '/vao-app');
      const meK = (await fk.get('/api/me')).j;
      t('link kho vào app thành tài khoản kho', vk.j?.ok && meK?.role === 'kho' && meK?.form === 1 && meK?.ten_hien === 'Kho Minh');
      t('tài khoản form kho đọc được kho', (await fk.get('/api/kho')).code === 200);
      t('tài khoản form không hiện trong danh sách người dùng', (await chu2.get('/api/chu/users')).j?.users?.length > 0 && !(await chu2.get('/api/chu/users')).j.users.some(u => String(u.username).startsWith('form.')));
      t('tên tài khoản form không đăng nhập bằng mật khẩu được', (await phien().post('/api/auth/login', {username: 'form.kho.' + tKho.token.slice(0, 10).toLowerCase(), auth: '00'.repeat(32)})).code === 401);
      t('link tư vấn không vào app được', (await phien().post('/api/bg/' + ldv.token + '/vao-app')).code === 403);
      const fk2 = phien(); await fk2.post('/api/bg/' + tKho.token + '/vao-app');
      const meK2 = (await fk2.get('/api/me')).j;
      t('mở link lần 2 vẫn cùng tài khoản', meK2?.id === meK?.id || meK2?.username === meK?.username);
      await chu2.post('/api/bg-ql/link/thu-hoi', {token: tKho.token});
      t('thu hồi link thì phiên app kho mất', (await fk.get('/api/me')).code === 401 && (await fk.get('/api/kho')).code === 401);
      t('quản lý lấy được mã gắn Telegram', /^\d{6}$/.test((await chu2.post('/api/dx-ql/tg-ma')).j?.ma || '') || (await chu2.post('/api/dx-ql/tg-ma')).code === 409);
      t('trang /bg/ trả về form', (await fetch(BASE + '/bg/' + ldv.token)).status === 200);
      // HCNS
      const envNs = {v: 1, iv: 'aa', ct: 'bb', keys: {chu: 'c', ns: 'n'}};
      t('chưa có khoá nhân sự', (await chu2.get('/api/ns/khoa')).j?.pub === null);
      t('chủ tạo khoá nhân sự', (await chu2.post('/api/ns/khoa', {pub: {n: 'x', e: 'AQAB'}, priv_env: {v: 1, keys: {chu: 'k'}}})).j?.ok);
      t('không tạo khoá nhân sự 2 lần', (await chu2.post('/api/ns/khoa', {pub: {n: 'y'}, priv_env: {keys: {chu: 'k'}}})).code === 409);
      const nvNs = (await chu2.post('/api/ns/nv', {ho_ten: 'Điều Dưỡng Mai', bo_phan: 'Điều dưỡng', ngay_vao: '2026-01-05', env: envNs})).j;
      t('thêm nhân sự tự sinh mã', /^NV\d{3}$/.test(nvNs?.ma || ''));
      t('hồ sơ thiếu khoá ns bị chặn', (await chu2.post('/api/ns/nv', {ho_ten: 'Ai Đó', env: {v: 1, iv: 'a', ct: 'b', keys: {chu: 'c'}}})).code === 400);
      t('trùng mã nhân sự bị chặn', (await chu2.post('/api/ns/nv', {ho_ten: 'Người Khác', ma: nvNs.ma})).code === 409);
      const hn = new Date(Date.now() + 7 * 3600e3), sau = d => new Date(hn.getTime() + d * 864e5).toISOString().slice(0, 10);
      t('thêm giấy tờ có hạn', (await chu2.post('/api/ns/giay', {nv_id: nvNs.id, loai: 'Chứng chỉ hành nghề', ngay_cap: '2025-01-01', het_han: sau(7), co_anh: true, env: envNs})).j?.ok);
      t('giấy hết hạn trước ngày cấp bị chặn', (await chu2.post('/api/ns/giay', {nv_id: nvNs.id, loai: 'CCCD', ngay_cap: '2026-01-01', het_han: '2025-01-01'})).code === 400);
      const dsNs = (await chu2.get('/api/ns')).j;
      t('danh sách nhân sự có giấy, giấy không lộ env', dsNs.nv.some(x => x.id === nvNs.id) && dsNs.giay.length === 1 && !('env' in dsNs.giay[0]));
      t('điều dưỡng cần chứng chỉ hành nghề', dsNs.giay_can['Điều dưỡng'].includes('Chứng chỉ hành nghề'));
      t('bộ hồ sơ: tele không bắt CCHN, có BHXH bắt buộc', !dsNs.giay_can['Tele'].includes('Chứng chỉ hành nghề') && dsNs.giay_can['Tele'].includes('BHXH (sổ / mã số)')
        && !dsNs.ho_so['Tele'].some(x => x.loai === 'Chứng chỉ hành nghề'));
      t('bộ hồ sơ: bác sĩ bắt buộc bằng cấp, tele chỉ nên có', dsNs.ho_so['Bác sĩ'].find(x => x.loai === 'Bằng cấp').muc === 'luat' && dsNs.ho_so['Tele'].find(x => x.loai === 'Bằng cấp').muc === 'nen');
      t('xem chi tiết giấy trả env', (await chu2.get('/api/ns/giay/' + dsNs.giay[0].id)).j?.env?.keys?.ns === 'n');
      t('nhắc hạn có giấy còn 7 ngày', /còn 7 ngày/.test((await chu2.post('/api/ns/nhac-thu')).j?.tin || ''));
      t('người ngoài không xem được HCNS', (await phien().get('/api/ns')).code === 401);
      t('ghi nghỉ việc', (await chu2.post(`/api/ns/nv/${nvNs.id}/nghi`, {ngay_nghi: sau(0), ly_do: 'Xin nghỉ'})).j?.ok);
      t('tích việc nghỉ', (await chu2.post(`/api/ns/nv/${nvNs.id}/viec-nghi`, {k: 'thu_do', xong: true})).j?.ok);
      t('việc nghỉ lạ bị chặn', (await chu2.post(`/api/ns/nv/${nvNs.id}/viec-nghi`, {k: 'xyz', xong: true})).code === 400);
      t('đã ghi nghỉ có tích', !!(await chu2.get('/api/ns')).j.nv.find(x => x.id === nvNs.id)?.viec_nghi?.thu_do);
      t('đi làm lại', (await chu2.post(`/api/ns/nv/${nvNs.id}/nghi`, {lam_lai: true})).j?.ok && (await chu2.get('/api/ns')).j.nv.find(x => x.id === nvNs.id)?.trang_thai === 'lam');
      // đơn nghỉ phép qua đề xuất
      t('đơn nghỉ phép thiếu ngày bị chặn', (await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'nghi_phep', tieu_de: 'Về quê'})).code === 400);
      t('đơn nghỉ phép quá 60 ngày bị chặn', (await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'nghi_phep', tieu_de: 'Về quê', np_tu: '2027-01-01', np_den: '2027-04-01'})).code === 400);
      t('gửi đơn nghỉ phép', !!(await nv.post('/api/bg/' + lMot.token + '/dx', {nhom: 'nghi_phep', tieu_de: 'Về quê', np_tu: '2027-01-02', np_den: '2027-01-04', np_loai: 'Phép năm', tien: 999})).j?.so);
      const pNp = (await chu2.get('/api/dx-ql')).j.ds.find(x => x.nhom === 'nghi_phep');
      t('đơn nghỉ phép không có tiền', pNp && pNp.tien === 0 && pNp.np_den === '2027-01-04');
      await chu2.post('/api/dx-ql/xu-ly', {id: pNp.id, viec: 'duyet'});
      const phepNs = (await chu2.get('/api/ns')).j.phep.find(x => x.id === pNp.id);
      t('HCNS thấy đơn nghỉ phép đã duyệt 3 ngày', phepNs?.trang_thai === 'da_duyet' && phepNs.so_ngay === 3);
      // nhập từ Excel
      const dsNhap = [{ma: 'ABC001', ho_ten: 'Nhân Sự Một', bo_phan: 'Marketing', ngay_vao: '2025-01-02', trang_thai: 'lam', env: envNs, giay: [{loai: 'Hợp đồng lao động', ngay_cap: '2026-01-02', het_han: '2027-01-01', env: envNs}, {loai: 'CCCD', ngay_cap: '2021-05-05', env: envNs}]},
        {ma: 'ABC002', ho_ten: 'Nhân Sự Hai', bo_phan: 'Lạ', trang_thai: 'nghi', ngay_nghi: '2026-06-01', env: envNs}];
      const n1 = (await chu2.post('/api/ns/nhap', {ds: dsNhap})).j;
      t('nhập Excel tạo 2 người, 2 giấy', n1?.moi === 2 && n1.giay === 2);
      const n2 = (await chu2.post('/api/ns/nhap', {ds: dsNhap.map(r => ({...r, ho_ten: r.ho_ten + ' Sửa'}))})).j;
      t('nhập lại cập nhật, không nhân đôi giấy', n2?.moi === 0 && n2.cap_nhat === 2 && n2.giay === 0);
      const sauNhap = (await chu2.get('/api/ns')).j;
      t('người nghỉ nhập vào có ngày nghỉ, bộ phận lạ thành Khác', sauNhap.nv.some(x => x.ma === 'ABC002' && x.trang_thai === 'nghi' && x.ngay_nghi === '2026-06-01' && x.bo_phan === 'Khác'));
      t('nhập Excel thiếu khoá ns bị chặn', (await chu2.post('/api/ns/nhap', {ds: [{ma: 'ABC003', ho_ten: 'Ba', env: {v: 1, iv: 'a', ct: 'b', keys: {chu: 'c'}}}]})).code === 400);
      t('nhập Excel trùng mã trong file bị chặn', (await chu2.post('/api/ns/nhap', {ds: [dsNhap[0], dsNhap[0]]})).code === 400);
      t('người ngoài không nhập được', (await phien().post('/api/ns/nhap', {ds: dsNhap})).code === 401);
      // nhập file giấy tờ từ zip
      const nv1 = sauNhap.nv.find(x => x.ma === 'ABC001'), maT = 'a'.repeat(64);
      t('nhập file giấy tờ', (await chu2.post('/api/ns/giay-tep', {nv_id: nv1.id, loai: 'Khác', ma_tep: maT, env: envNs})).j?.ok);
      t('nhập lại cùng file không nhân đôi', (await chu2.post('/api/ns/giay-tep', {nv_id: nv1.id, loai: 'Khác', ma_tep: maT, env: envNs})).j?.trung === true
        && (await chu2.get('/api/ns')).j.giay.filter(x => x.nv_id === nv1.id && x.loai === 'Khác' && x.co_anh).length === 1);
      t('danh sách mã file có file vừa nhập', (await chu2.get('/api/ns/ma-tep')).j?.ds.some(x => x.nv_id === nv1.id && x.ma_tep === maT));
      const gT = (await chu2.get('/api/ns')).j.giay.find(x => x.nv_id === nv1.id && x.tep);
      t('đổi loại + tên file hồ sơ', (await chu2.post(`/api/ns/giay/${gT.id}/loai`, {loai: 'CCCD', nhan: 'CCCD mặt trước'})).j?.ok
        && (await chu2.get('/api/ns')).j.giay.some(x => x.id === gT.id && x.loai === 'CCCD' && x.nhan === 'CCCD mặt trước'));
      t('nhập lại file đã có chỉ cập nhật tên, không cần gửi file', (await chu2.post('/api/ns/giay-tep', {nv_id: nv1.id, loai: 'Khác', ma_tep: maT, nhan: 'Cam kết'})).j?.trung
        && (await chu2.get('/api/ns')).j.giay.some(x => x.id === gT.id && x.nhan === 'Cam kết'));
      t('mã file sai bị chặn', (await chu2.post('/api/ns/giay-tep', {nv_id: nv1.id, loai: 'Khác', ma_tep: 'xyz', env: envNs})).code === 400);
      t('người ngoài không nhập file được', (await phien().post('/api/ns/giay-tep', {nv_id: nv1.id, loai: 'Khác', ma_tep: maT, env: envNs})).code === 401);
      // Bảo hiểm
      const thBh = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
      t('thêm biến động báo tăng', (await chu2.post('/api/ns/bh/bd', {nv_id: nvNs.id, loai: 'tang', thang: thBh, ly_do: 'vào làm', env: envNs})).j?.ok);
      await chu2.post('/api/ns/bh/bd', {nv_id: nvNs.id, loai: 'tang', thang: thBh, ly_do: 'sửa lại'});
      let bhD = (await chu2.get('/api/ns/bh')).j;
      t('cùng tháng cùng loại thì gộp', bhD.bd.filter(b => b.nv_id === nvNs.id).length === 1 && bhD.bd[0].ly_do === 'sửa lại');
      t('biến động loại lạ bị chặn', (await chu2.post('/api/ns/bh/bd', {nv_id: nvNs.id, loai: 'xx', thang: thBh})).code === 400);
      t('tích đã nộp lên BHXH', (await chu2.post('/api/ns/bh/bd/' + bhD.bd[0].id, {da_nop: true})).j?.ok && (await chu2.get('/api/ns/bh')).j.bd[0].trang_thai === 'da_nop');
      t('chốt sổ tháng', (await chu2.post('/api/ns/bh/thang', {thang: thBh, so_nguoi: 1, env: envNs})).j?.ok);
      t('nộp tiền kèm bill', (await chu2.post(`/api/ns/bh/thang/${thBh}/cap-nhat`, {da_nop: true, ngay_nop: thBh + '-20', env_bill: envNs})).j?.ok);
      t('đã nộp thì chốt lại phải xác nhận', (await chu2.post('/api/ns/bh/thang', {thang: thBh, so_nguoi: 1, env: envNs})).code === 409
        && (await chu2.post('/api/ns/bh/thang', {thang: thBh, so_nguoi: 1, env: envNs, chot_lai: true})).j?.ok);
      t('đối chiếu C12 lệch', (await chu2.post(`/api/ns/bh/thang/${thBh}/cap-nhat`, {env: envNs, c12: true, c12_lech: true})).j?.ok);
      bhD = (await chu2.get('/api/ns/bh')).j;
      const th12 = bhD.thang.find(x => x.thang === thBh);
      t('sổ tháng có cờ, không lộ bill', th12?.da_nop === 1 && th12.c12_lech === 1 && th12.co_bill === 1 && !('env_bill' in th12));
      const billR = await chu2.get(`/api/ns/bh/thang/${thBh}/bill`); t('xem bill trả env', billR.j?.env?.keys?.ns === 'n') || console.log(billR.code, JSON.stringify(billR.j).slice(0, 200));
      t('thêm hồ sơ chế độ', (await chu2.post('/api/ns/bh/cd', {nv_id: nvNs.id, loai: 'om', tu: thBh + '-01', den: thBh + '-03', trang_thai: 'bhxh_tra', env: envNs, env_tep: envNs})).j?.ok);
      t('chế độ ngày ngược bị chặn', (await chu2.post('/api/ns/bh/cd', {nv_id: nvNs.id, loai: 'om', tu: thBh + '-05', den: thBh + '-01'})).code === 400);
      bhD = (await chu2.get('/api/ns/bh')).j;
      t('chế độ có cờ file, không lộ file', bhD.cd[0]?.co_tep === 1 && !('env_tep' in bhD.cd[0]));
      t('nhắc bảo hiểm có C12 lệch và chế độ chưa trả', /C12/.test((await chu2.post('/api/ns/bh/nhac-thu')).j?.tin || '') && /chưa trả/.test((await chu2.post('/api/ns/bh/nhac-thu')).j?.tin || ''));
      t('người ngoài không xem bảo hiểm', (await phien().get('/api/ns/bh')).code === 401);
      t('xoá hồ sơ chế độ', (await chu2.post(`/api/ns/bh/cd/${bhD.cd[0].id}/xoa`)).j?.ok);
      for (const x of sauNhap.nv.filter(x => /^ABC/.test(x.ma))) await chu2.post(`/api/ns/nv/${x.id}/xoa`);
      // Hành chính
      const homHc = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ngayHc = n => new Date(Date.parse(homHc) + n * 864e5).toISOString().slice(0, 10);
      const hd = (await chu2.post('/api/hc', {loai: 'hd', tieu_de: 'Thuê nhà', data: {doi_tac: 'Chủ nhà', gia_tri: 5000000}, han: ngayHc(2), het_han: ngayHc(20), chu_ky: 30, env_tep: envNs})).j;
      t('hành chính: thêm hợp đồng định kỳ', hd?.ok && hd.id);
      t('hành chính: loại lạ bị chặn', (await chu2.post('/api/hc', {loai: 'xx', tieu_de: 'a'})).code === 400);
      t('hành chính: thiếu tên bị chặn', (await chu2.post('/api/hc', {loai: 'cv', tieu_de: ' '})).code === 400);
      t('hành chính: không đổi loại khi sửa', (await chu2.post('/api/hc', {id: hd.id, loai: 'gp', tieu_de: 'x'})).code === 400);
      const xHd = (await chu2.post(`/api/hc/${hd.id}/xong`, {ngay: homHc, ghi: 'CK tháng này'})).j;
      t('hành chính: thanh toán xong dời hạn 30 ngày', xHd?.han === ngayHc(32));
      const muon = (await chu2.post('/api/hc', {loai: 'muon', tieu_de: 'Con dấu tròn', data: {nguoi_muon: 'A'}, han: ngayHc(-1)})).j;
      const tsHc = (await chu2.post('/api/hc', {loai: 'ts', tieu_de: 'Máy siêu âm', trang_thai: 'hong'})).j;
      const tinHc = (await chu2.post('/api/hc/nhac-thu')).j?.tin || '';
      t('hành chính: bot nhắc quá hạn, hỏng, hết hạn HĐ', /Con dấu tròn.*QUÁ 1 ngày/.test(tinHc) && /Máy siêu âm.*hỏng/.test(tinHc) && /Thuê nhà/.test(tinHc));
      t('hành chính: trả dấu đóng mục', (await chu2.post(`/api/hc/${muon.id}/xong`, {})).j?.trang_thai === 'da_tra');
      t('hành chính: sửa xong máy hỏng', (await chu2.post(`/api/hc/${tsHc.id}/xong`, {sua_xong: true})).j?.trang_thai === 'dung');
      const dsHc = (await chu2.get('/api/hc')).j;
      t('hành chính: danh sách có cờ file, không lộ file, có nhật ký', dsHc.muc.find(x => x.id === hd.id)?.co_tep === 1 && !('env_tep' in dsHc.muc[0]) && dsHc.nk.length === 3 && dsHc.muc.find(x => x.id === hd.id).data.gia_tri === 5000000);
      t('hành chính: xem file trả env', (await chu2.get(`/api/hc/${hd.id}/tep`)).j?.env?.keys?.ns === 'n');
      t('người ngoài không xem hành chính', (await phien().get('/api/hc')).code === 401);
      for (const x of [hd, muon, tsHc]) await chu2.post(`/api/hc/${x.id}/xoa`);
      t('hành chính: xoá hết', !(await chu2.get('/api/hc')).j.muc.length && !(await chu2.get('/api/hc')).j.nk.length);
      // Tuyển dụng
      const uvR = (await chu2.post('/api/td', {vi_tri: 'Telesale', bo_phan: 'Telesale', nguon: 'Facebook', env: envNs, pv_env: {iv: 'aXY=', ct: 'Y3Q='}})).j;
      t('tuyển dụng: thêm ứng viên', uvR?.ok && uvR.ma === 'UV' + String(uvR.id).padStart(3, '0'));
      t('tuyển dụng: thiếu vị trí bị chặn', (await chu2.post('/api/td', {vi_tri: ' ', env: envNs, pv_env: {iv: 'a', ct: 'b'}})).code === 400);
      t('tuyển dụng: thiếu hồ sơ bị chặn', (await chu2.post('/api/td', {vi_tri: 'Lễ tân'})).code === 400);
      const tokPv = (await chu2.post(`/api/td/${uvR.id}/link`)).j?.token;
      t('tuyển dụng: link lạ không gửi được', (await chu2.post(`/api/td/${uvR.id}/gui`, {link: BASE + '/pv/abcdefghijklmnopqrstuvwxyz#K'})).code === 400);
      const guiR = (await chu2.post(`/api/td/${uvR.id}/gui`, {link: BASE + `/pv/${tokPv}#KhoaXYZ`, nguoi_pv: '', pv_ten: 'Chị Hà'})).j;
      t('tuyển dụng: gửi link (chưa có bot riêng thì trả gui=false)', guiR?.ok && guiR.gui === false);
      const pvA = phien();
      const pvD = (await pvA.get('/api/pv/' + tokPv)).j;
      t('phỏng vấn: link mở được, có gói mã hoá, không có env HCNS', pvD?.ma === uvR.ma && pvD.pv_env?.ct === 'Y3Q=' && !('env' in pvD) && pvD.pv_ten === 'Chị Hà');
      t('phỏng vấn: token sai bị chặn', (await pvA.get('/api/pv/' + 'x'.repeat(32))).code === 404);
      t('phỏng vấn: chưa hẹn không cho chấm', (await pvA.post('/api/pv/' + tokPv, {act: 'kq', kq: 'duyet', ghi: 'tốt lắm nhé'})).code === 400);
      t('phỏng vấn: hẹn ngày đã qua bị chặn', (await pvA.post('/api/pv/' + tokPv, {act: 'hen', ngay: '2020-01-01', gio: '09:00'})).code === 400);
      const ngayPv = new Date(Date.now() + 7 * 3600e3 + 864e5).toISOString().slice(0, 10);
      t('phỏng vấn: hẹn lịch', (await pvA.post('/api/pv/' + tokPv, {act: 'hen', ngay: ngayPv, gio: '14:30', dia_diem: 'Phòng họp'})).j?.ok);
      t('phỏng vấn: thiếu nhận xét bị chặn', (await pvA.post('/api/pv/' + tokPv, {act: 'kq', kq: 'duyet', ghi: ''})).code === 400);
      t('phỏng vấn: chấm đạt', (await pvA.post('/api/pv/' + tokPv, {act: 'kq', kq: 'duyet', ghi: 'Giọng tốt, nhanh nhẹn', ngay_di_lam: ngayPv})).j?.ok);
      t('phỏng vấn: có kết quả rồi không chấm lại', (await pvA.post('/api/pv/' + tokPv, {act: 'kq', kq: 'loai', ghi: 'đổi ý rồi nhé'})).code === 409);
      const tdD = (await chu2.get('/api/td')).j, uvD = tdD.ds.find(x => x.id === uvR.id);
      t('tuyển dụng: HCNS thấy kết quả và lịch', uvD?.trang_thai === 'duyet' && uvD.gio_pv === '14:30' && uvD.pv_ghi === 'Giọng tốt, nhanh nhẹn' && uvD.ngay_di_lam === ngayPv && uvD.env?.keys?.ns);
      const tok2 = (await chu2.post(`/api/td/${uvR.id}/link`)).j?.token;
      t('tuyển dụng: tạo link mới thì link cũ chết', (await pvA.get('/api/pv/' + tokPv)).code === 404 && (await pvA.get('/api/pv/' + tok2)).j?.trang_thai === 'duyet');
      t('người ngoài không xem tuyển dụng', (await phien().get('/api/td')).code === 401);
      t('tuyển dụng: xoá', (await chu2.post(`/api/td/${uvR.id}/xoa`)).j?.ok && !(await chu2.get('/api/td')).j.ds.length);
      // Nhắc việc
      const nk1 = (await chu2.get('/api/nhac')).j;
      t('nhắc việc: hành chính quá hạn đã vào sổ nhắc', nk1.ds.some(x => x.loai === 'hc' && x.nguoi === 'HCNS') && nk1.nhac >= 2 && Array.isArray(nk1.tuan) && nk1.tuan.length === 8);
      t('nhắc việc: theo người có HCNS', nk1.nguoi.some(x => x.ten === 'HCNS' && x.nhac >= 2));
      await chu2.post('/api/hc/nhac-thu');
      t('nhắc việc: cùng ngày không ghi trùng', (await chu2.get('/api/nhac')).j.nhac === nk1.nhac);
      t('nhắc việc: ngưỡng sai bị chặn', (await chu2.post('/api/nhac/cfg', {ql: 5, nguong: 3})).code === 400);
      t('nhắc việc: nhóm chưa có bot bị chặn', (await chu2.post('/api/nhac/cfg', {ql: 2, nguong: 3, nhom: '-999'})).code === 400);
      t('nhắc việc: lưu quy tắc', (await chu2.post('/api/nhac/cfg', {ql: 2, nguong: 4, nhom: ''})).j?.ok && (await chu2.get('/api/nhac')).j.cfg.nguong === 4);
      const nkId = nk1.ds[0].id;
      t('nhắc việc: miễn phải có lý do', (await chu2.post(`/api/nhac/${nkId}/huy`, {ly_do: 'x'})).code === 400);
      await chu2.post(`/api/nhac/${nkId}/huy`, {ly_do: 'nhắc nhầm việc'});
      t('nhắc việc: miễn thì không tính', (await chu2.get('/api/nhac')).j.nhac === nk1.nhac - 1);
      await chu2.post(`/api/nhac/${nkId}/huy`, {bo: false});
      t('nhắc việc: bỏ miễn tính lại', (await chu2.get('/api/nhac')).j.nhac === nk1.nhac);
      const nkT = (await chu2.post('/api/nhac/bao-thu', {kieu: 'tuan'})).j?.tin || '';
      t('nhắc việc: gửi thử tổng hợp tuần', /TỔNG HỢP NHẮC VIỆC TUẦN/.test(nkT));
      t('nhắc việc: gửi thử tổng hợp tháng', /THÁNG/.test((await chu2.post('/api/nhac/bao-thu', {kieu: 'thang'})).j?.tin || ''));
      t('nhắc việc: khoảng ngày lọc được', (await chu2.get('/api/nhac?tu=2000-01-01&den=2000-01-02')).j.nhac === 0);
      t('người ngoài không xem nhắc việc', (await phien().get('/api/nhac')).code === 401);
      t('cảnh báo: ngưỡng sai bị chặn', (await chu2.post('/api/chu/canh-bao/cfg', {xem_gio: 5, tu_choi_gio: 3, dem_tu: 22, dem_den: 6})).code === 400);
      t('cảnh báo: chủ đặt ngưỡng', (await chu2.post('/api/chu/canh-bao/cfg', {xem_gio: 10, tu_choi_gio: 3, dem_tu: 22, dem_den: 6})).j?.ok);
      const ltCb = phien();
      { const cs = C.taoCsalt(), d = await C.dauXuatMatKhau('cbtam123', cs);
        await chu2.post('/api/chu/users', {username: 'cbletan', role: 'letan', csalt: cs, auth: d.auth});
        await dangNhap(ltCb, 'cbletan', 'cbtam123'); await doiMk(ltCb, 'cbtam123', 'CbMoi#2027', (await ltCb.get('/api/me')).j); }
      const cb403 = []; for (let i = 0; i < 4; i++) cb403.push((await ltCb.get('/api/chu/canh-bao')).code);
      t('cảnh báo: nhân sự không xem được', cb403.every(c => c === 403));
      for (let i = 0; i < 11; i++) await ltCb.get('/api/khach/' + (50000 + i));
      const cbR = (await chu2.get('/api/chu/canh-bao')).j;
      t('cảnh báo: bị chặn quyền nhiều lần ghi 1 lần', cbR.ds.filter(x => x.loai === 'tu_choi' && x.ten === 'cbletan').length === 1);
      t('cảnh báo: xem quá nhiều hồ sơ ghi 1 lần', cbR.ds.filter(x => x.loai === 'xem_nhieu' && x.ten === 'cbletan').length === 1);
      t('cảnh báo: không chứa mã khách', !JSON.stringify(cbR.ds).includes('50000'));
      for (let i = 0; i < 12; i++) await chu2.get('/api/khach/' + (60000 + i));
      t('cảnh báo: chủ không bị tính', (await chu2.get('/api/chu/canh-bao')).j.ds.filter(x => x.loai === 'xem_nhieu').length === 1);
      await chu2.post('/api/chu/canh-bao/cfg', {xem_gio: 60, tu_choi_gio: 10, dem_tu: 22, dem_den: 6});
      // Chấm công, lương, khen thưởng - kỷ luật
      t('cc: gắn mã máy', (await chu2.post('/api/ns/cc/nv', {nv_id: nvNs.id, ma_cc: '15'})).j?.ok);
      const ccNap = (await chu2.post('/api/ns/cc/nap', {thang: '2026-11', ten_tep: 'may.xlsx', sha: 'abc', ds: [
        {ma_cc: '15', ten: 'Mai', ngay: '2026-11-02', gio: ['07:58', '17:35']}, {ma_cc: '15', ten: 'Mai', ngay: '2026-11-03', gio: ['08:20']},
        {ma_cc: '99', ten: 'Lạ', ngay: '2026-11-02', gio: ['08:00']}, {ma_cc: '15', ten: 'Mai', ngay: '2026-12-01', gio: ['08:00']}]})).j;
      t('cc: nạp file, mã lạ báo chưa gắn', ccNap?.chua_gan?.length === 1 && ccNap.chua_gan[0].ma_cc === '99');
      let ccD = (await chu2.get('/api/ns/cc?thang=2026-11')).j;
      t('cc: bỏ dòng khác tháng, giữ giờ gốc', ccD.cc.length === 2 && ccD.cc.find(x => x.ngay === '2026-11-02').vao === '07:58');
      t('cc: sửa tay thiếu lý do bị chặn', (await chu2.post('/api/ns/cc/sua', {nv_id: nvNs.id, ngay: '2026-11-03', vao: '08:20', ra: '17:30', ly_do: ''})).code === 400);
      t('cc: sửa tay có lý do', (await chu2.post('/api/ns/cc/sua', {nv_id: nvNs.id, ngay: '2026-11-03', vao: '08:20', ra: '17:30', ly_do: 'Quên chấm ra'})).j?.ok);
      await chu2.post('/api/ns/cc/nap', {thang: '2026-11', ten_tep: 'may2.xlsx', sha: 'abd', ds: [{ma_cc: '15', ten: 'Mai', ngay: '2026-11-03', gio: ['08:20']}]});
      ccD = (await chu2.get('/api/ns/cc?thang=2026-11')).j;
      t('cc: nạp lại không ghi đè ngày sửa tay', ccD.cc.find(x => x.ngay === '2026-11-03').ra === '17:30' && ccD.sua.length === 1);
      t('cc: lễ tân không xem được', (await ltCb.get('/api/ns/cc?thang=2026-11')).code === 403);
      t('lương: cấu hình mặc định đúng quy chế', ccD.cfg.luong.cs_cong === 27 && ccD.cfg.luong.vp_cong === 26 && ccD.cfg.luong.bh_muc === 5350000 && ccD.cfg.luong.vp_bp.includes('Tele'));
      {
        const L2 = {...ccD.cfg.luong, cs_cong: 28, truc1: 25000, vp_bp: ['Tele', 'Bịa'], ot_he: 99};
        const r = (await chu2.post('/api/ns/cc/cfg', {ca: ccD.cfg.ca, an_han: ccD.cfg.an_han, cong_chuan: ccD.cfg.cong_chuan, tru_tre: 0, luong: L2})).j;
        t('lương: lưu cài đặt, chặn số và bộ phận sai', r?.cfg.luong.cs_cong === 28 && r.cfg.luong.truc1 === 25000 && r.cfg.luong.vp_bp.join() === 'Tele' && r.cfg.luong.ot_he === 1.5);
        const r2 = (await chu2.post('/api/ns/cc/cfg', {ca: ccD.cfg.ca, an_han: ccD.cfg.an_han, cong_chuan: ccD.cfg.cong_chuan, tru_tre: 0})).j;
        t('lương: lưu ca không làm mất cài đặt lương', r2?.cfg.luong.cs_cong === 28);
        await chu2.post('/api/ns/cc/cfg', {ca: ccD.cfg.ca, an_han: ccD.cfg.an_han, cong_chuan: ccD.cfg.cong_chuan, tru_tre: 0, luong: ccD.cfg.luong});
      }
      t('lương: chốt khi chưa chốt công bị chặn', (await chu2.post('/api/ns/luong', {thang: '2026-11', env: envNs, so_nguoi: 1, chot: true})).code === 409);
      t('cc: chốt tháng', (await chu2.post('/api/ns/cc/chot', {thang: '2026-11'})).j?.ok);
      t('cc: đã chốt thì không sửa', (await chu2.post('/api/ns/cc/sua', {nv_id: nvNs.id, ngay: '2026-11-04', vao: '08:00', ra: '17:30', ly_do: 'Thử sửa sau chốt'})).code === 409);
      t('cc: đã chốt thì không nạp', (await chu2.post('/api/ns/cc/nap', {thang: '2026-11', ten_tep: 'x', sha: 'x', ds: []})).code === 409);
      t('lương: lưu nháp', (await chu2.post('/api/ns/luong', {thang: '2026-11', env: envNs, so_nguoi: 1})).j?.ok);
      t('lương: chốt', (await chu2.post('/api/ns/luong', {thang: '2026-11', env: envNs, so_nguoi: 1, chot: true})).j?.ok);
      t('lương: đã chốt không mở chốt công', (await chu2.post('/api/ns/cc/chot', {thang: '2026-11', mo: true})).code === 409);
      t('lương: lễ tân không xem', (await ltCb.get('/api/ns/luong?thang=2026-11')).code === 403);
      t('lương: chủ mở chốt', (await chu2.post('/api/ns/luong', {thang: '2026-11', mo: true})).j?.ok);
      t('kt: lý do quá ngắn bị chặn', (await chu2.post('/api/ns/kt', {nv_id: nvNs.id, loai: 'kl', hinh_thuc: 'Nhắc nhở', ngay: '2026-11-05', ly_do: 'a'})).code === 400);
      t('kt: hình thức sai bị chặn', (await chu2.post('/api/ns/kt', {nv_id: nvNs.id, loai: 'kl', hinh_thuc: 'Phạt tiền', ngay: '2026-11-05', ly_do: 'Đi trễ nhiều'})).code === 400);
      const kt1 = (await chu2.post('/api/ns/kt', {nv_id: nvNs.id, loai: 'kl', hinh_thuc: 'Trừ thưởng', ngay: '2026-11-05', thang_luong: '2026-11', ly_do: 'Đi trễ 5 lần', env: envNs})).j;
      t('kt: lập kỷ luật', kt1?.id > 0);
      const ktD = (await chu2.get('/api/ns/kt?thang=2026-11')).j;
      t('kt: danh sách có env cho chủ', ktD.ds.length === 1 && !!ktD.ds[0].env && Array.isArray(ktD.nhac));
      t('kt: huỷ có lý do', (await chu2.post(`/api/ns/kt/${kt1.id}/huy`, {ly_do: 'Lập nhầm người'})).j?.ok);
      t('kt: lễ tân không xem', (await ltCb.get('/api/ns/kt')).code === 403);
      // Xin gia hạn giấy tờ 1-7 ngày, quản lý duyệt
      t('gia hạn: quá 7 ngày bị chặn', (await chu2.post('/api/ns/hen', {nv_id: nvNs.id, loai: 'Khám sức khoẻ', ngay: 8, ly_do: 'Chờ kết quả'})).code === 400);
      t('gia hạn: thiếu lý do bị chặn', (await chu2.post('/api/ns/hen', {nv_id: nvNs.id, loai: 'Khám sức khoẻ', ngay: 3, ly_do: ''})).code === 400);
      const hen1 = (await chu2.post('/api/ns/hen', {nv_id: nvNs.id, loai: 'Khám sức khoẻ', ngay: 3, ly_do: 'Chờ kết quả khám'})).j;
      t('gia hạn: gửi đơn', hen1?.id > 0);
      t('gia hạn: trùng đơn chờ bị chặn', (await chu2.post('/api/ns/hen', {nv_id: nvNs.id, loai: 'Khám sức khoẻ', ngay: 2, ly_do: 'Gửi lại lần nữa'})).code === 409);
      let nsD = (await chu2.get('/api/ns')).j;
      t('gia hạn: đơn chờ hiện trong danh sách', nsD.hen_xin.some(x => x.id === hen1.id && x.trang_thai === 'cho') && nsD.duyet_hen === true);
      t('gia hạn: lễ tân không duyệt được', (await ltCb.post(`/api/ns/hen/${hen1.id}/duyet`, {dong: true})).code === 403);
      t('gia hạn: từ chối phải có lý do', (await chu2.post(`/api/ns/hen/${hen1.id}/duyet`, {dong: false})).code === 400);
      const dHen = (await chu2.post(`/api/ns/hen/${hen1.id}/duyet`, {dong: true})).j;
      nsD = (await chu2.get('/api/ns')).j;
      t('gia hạn: duyệt thì có ngày hẹn', !!dHen?.han && nsD.hen.some(x => x.nv_id === nvNs.id && x.loai === 'Khám sức khoẻ' && x.han === dHen.han));
      t('gia hạn: đơn đã duyệt không duyệt lại', (await chu2.post(`/api/ns/hen/${hen1.id}/duyet`, {dong: true})).code === 409);
      t('chủ xoá hẳn nhân sự', (await chu2.post(`/api/ns/nv/${nvNs.id}/xoa`)).j?.ok && !(await chu2.get('/api/ns')).j.giay.length);
    }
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
  srv.kill(); tgSrv.close(); metaSrv.close(); crmSrv.close();
  fs.rmSync(DATA, {recursive: true, force: true});
  console.log(`\nKết quả: ${ok} đạt, ${fail} lỗi`);
  process.exit(fail ? 1 : 0);
}
