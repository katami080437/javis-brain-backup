// Máy chủ App hồ sơ khách. Node 22, không phụ thuộc thư viện ngoài.
// Máy chủ CHỈ giữ dữ liệu đã niêm phong (mã hoá ở trình duyệt). Nó không đọc được nội dung phiếu.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {spawn, execFile} from 'node:child_process';
import * as totp from './lib/totp.mjs';
import * as PK from './lib/passkey.mjs';
import * as C from './public/crypto.js';
import {tenTheoMa} from './public/giayto.js';
import {tachTinKho, chuanTenVt} from './lib/kho.mjs';
import {tachChuThich, chuanTen, chayBot, tachSdt, cuaSoTen, PHIEN_BAN, chuanMa, tachMa, bienTen, tachTienDs} from './lib/giayto.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ENV = process.env;
const PORT = +(ENV.PORT || 8080), HOST = ENV.HOST || '127.0.0.1';
const DATA_DIR = path.resolve(ENV.DATA_DIR || path.join(ROOT, 'data'));
const COOKIE_SECURE = ENV.COOKIE_SECURE !== '0';
const TRA_GIOI_HAN = +(ENV.TRA_GIOI_HAN || 20);
const PHIEN_GIO = +(ENV.PHIEN_GIO || 12);
const TZ = 'Asia/Ho_Chi_Minh';
const PUB = path.join(ROOT, 'public');

fs.mkdirSync(DATA_DIR, {recursive: true, mode: 0o700});
const pepperFile = path.join(DATA_DIR, 'pepper.bin');
if (!fs.existsSync(pepperFile)) fs.writeFileSync(pepperFile, crypto.randomBytes(32), {mode: 0o600});
const PEPPER = fs.readFileSync(pepperFile);
const db = new DatabaseSync(path.join(DATA_DIR, 'hoso.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, role TEXT NOT NULL,
  ten_hien TEXT, tele_crm TEXT, csalt TEXT NOT NULL, auth_salt TEXT NOT NULL, auth_hash TEXT NOT NULL,
  totp_secret TEXT, totp_pending TEXT, totp_last INTEGER DEFAULT -1, must_change INTEGER DEFAULT 1,
  active INTEGER DEFAULT 1, fail_count INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0, tao_luc INTEGER);
CREATE TABLE IF NOT EXISTS keys(name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS user_keys(user_id INTEGER PRIMARY KEY REFERENCES users(id), boc TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL, totp_ok INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY, ma_phieu TEXT UNIQUE NOT NULL, loai TEXT NOT NULL, luc INTEGER NOT NULL,
  user_id INTEGER NOT NULL, ma_kh_tra TEXT NOT NULL, fp TEXT, tong TEXT NOT NULL, env TEXT NOT NULL, env_ls TEXT,
  sua_cho INTEGER, thay_boi INTEGER);
CREATE INDEX IF NOT EXISTS i_rec_ma ON records(ma_kh_tra);
CREATE INDEX IF NOT EXISTS i_rec_luc ON records(luc);
CREATE TABLE IF NOT EXISTS anh(id TEXT PRIMARY KEY, record_id INTEGER NOT NULL REFERENCES records(id), env TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS i_anh_rec ON anh(record_id);
CREATE TABLE IF NOT EXISTS khach_crm(ma_kh TEXT PRIMARY KEY, tele TEXT, dich_vu TEXT, cap_nhat INTEGER);
-- Tele được xem tiền khách của mình: chỉ mã KH + số tiền, KHÔNG tên, SĐT. Javis không đọc bảng này.
CREATE TABLE IF NOT EXISTS tien_tele(record_id INTEGER PRIMARY KEY REFERENCES records(id), tele TEXT NOT NULL, ma_kh TEXT NOT NULL, so_tien INTEGER NOT NULL, ngay TEXT NOT NULL, dich_vu TEXT);
CREATE INDEX IF NOT EXISTS i_tien_tele ON tien_tele(tele, ngay);
CREATE TABLE IF NOT EXISTS chia_se(id TEXT PRIMARY KEY, tao_boi INTEGER, ma_kh TEXT, nguoi_nhan TEXT, het_han INTEGER, tao_luc INTEGER, luot_xem INTEGER DEFAULT 0, xem_cuoi INTEGER, thu_hoi INTEGER DEFAULT 0, kich_thuoc INTEGER);
CREATE TABLE IF NOT EXISTS thiet_bi(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, token_hash TEXT UNIQUE NOT NULL, ten TEXT, tao_luc INTEGER, dung_luc INTEGER);
CREATE TABLE IF NOT EXISTS ma_cap(user_id INTEGER PRIMARY KEY, ma_hash TEXT NOT NULL, het_han INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS passkeys(id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, jwk TEXT NOT NULL, alg INTEGER NOT NULL, sign_count INTEGER DEFAULT 0, ten TEXT, tao_luc INTEGER, dung_luc INTEGER);
CREATE TABLE IF NOT EXISTS ten_hien(ma_tra TEXT PRIMARY KEY, env TEXT NOT NULL, luc INTEGER);
CREATE TABLE IF NOT EXISTS ten_khach(khoa_tra TEXT PRIMARY KEY, ten_tra TEXT NOT NULL, ma_kh TEXT NOT NULL, ngay TEXT, so_tien INTEGER);
CREATE INDEX IF NOT EXISTS i_ten_khach ON ten_khach(ten_tra);
CREATE TABLE IF NOT EXISTS giay_to_cho(id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, ngay TEXT NOT NULL, ten_tra TEXT, so_tien INTEGER, env TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS anh_cho(id TEXT PRIMARY KEY, cho_id INTEGER NOT NULL, env TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS i_anh_cho ON anh_cho(cho_id);
CREATE TABLE IF NOT EXISTS tg_da(khoa TEXT PRIMARY KEY, luc INTEGER);
CREATE TABLE IF NOT EXISTS kt_dong(khoa_tra TEXT PRIMARY KEY, record_id INTEGER NOT NULL, dau TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tra_log(id INTEGER PRIMARY KEY, luc INTEGER, user_id INTEGER, ma_kh TEXT, so_phieu INTEGER, vuot INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, luc INTEGER, user_id INTEGER, ip TEXT, hanh_dong TEXT, chi_tiet TEXT);`);
try { db.exec('ALTER TABLE records ADD COLUMN env_phu TEXT'); } catch {}
for (const c of ['sdt_tra TEXT', 'cs_tra TEXT', 'khoa TEXT', 'cha TEXT', 'bien_tra TEXT', 'ma_tin TEXT', 'tien_ds TEXT', 'nhac TEXT']) { try { db.exec('ALTER TABLE giay_to_cho ADD COLUMN ' + c); } catch {} }
// ocr=1: ảnh của mục đã được đọc chữ (lượt 21/12 đã đọc hết các mục có tien_ds), lần sau khỏi đọc lại
try { db.exec('ALTER TABLE giay_to_cho ADD COLUMN ocr INTEGER'); db.exec('UPDATE giay_to_cho SET ocr=1 WHERE tien_ds IS NOT NULL AND EXISTS(SELECT 1 FROM anh_cho WHERE cho_id=giay_to_cho.id)'); } catch {}
db.exec(`CREATE TABLE IF NOT EXISTS sdt_khach(sdt_tra TEXT PRIMARY KEY, ma_kh TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tg_ma(khoa TEXT NOT NULL, ma_kh TEXT NOT NULL, PRIMARY KEY(khoa, ma_kh));
CREATE TABLE IF NOT EXISTS thu_chi(khoa TEXT PRIMARY KEY, luc INTEGER NOT NULL, ngay TEXT NOT NULL, trang_thai TEXT NOT NULL, env TEXT NOT NULL, sua_luc INTEGER, sua_boi INTEGER);
CREATE INDEX IF NOT EXISTS i_thu_chi_ngay ON thu_chi(ngay);
CREATE INDEX IF NOT EXISTS i_thu_chi_luc ON thu_chi(luc);
CREATE TABLE IF NOT EXISTS thu_chi_anh(id TEXT PRIMARY KEY, khoa TEXT NOT NULL, env TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS i_thu_chi_anh ON thu_chi_anh(khoa);`);
// Kho vật tư (chỉ chủ). Số lượng, tên vật tư để dạng rõ cho máy chủ tính tồn; chữ gốc và ảnh phiếu vẫn niêm phong.
db.exec(`CREATE TABLE IF NOT EXISTS kho_vt(id INTEGER PRIMARY KEY, ten TEXT UNIQUE NOT NULL, dvt TEXT, nhom TEXT, toi_thieu REAL DEFAULT 0, an INTEGER DEFAULT 0, tao_luc INTEGER);
CREATE TABLE IF NOT EXISTS kho_ten(ten_chuan TEXT PRIMARY KEY, vt_id INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kho_tin(khoa TEXT PRIMARY KEY, luc INTEGER NOT NULL, ngay TEXT NOT NULL, loai_nhom TEXT NOT NULL, nhom_ten TEXT, nguoi TEXT, ma_kh TEXT, trang_thai TEXT NOT NULL, env TEXT NOT NULL, sua_luc INTEGER);
CREATE INDEX IF NOT EXISTS i_kho_tin_luc ON kho_tin(luc);
CREATE TABLE IF NOT EXISTS kho_tin_anh(id TEXT PRIMARY KEY, khoa TEXT NOT NULL, env TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS i_kho_tin_anh ON kho_tin_anh(khoa);
CREATE TABLE IF NOT EXISTS kho_dong(id INTEGER PRIMARY KEY, khoa TEXT, luc INTEGER NOT NULL, ngay TEXT NOT NULL, loai TEXT NOT NULL, vt_id INTEGER, ten_goc TEXT, ten_chuan TEXT,
  sl REAL NOT NULL, ma_kh TEXT, nguoi TEXT, ghi_chu TEXT, nguon TEXT NOT NULL, huy INTEGER DEFAULT 0, huy_ly_do TEXT, tao_boi INTEGER);
CREATE INDEX IF NOT EXISTS i_kho_dong_vt ON kho_dong(vt_id);
CREATE INDEX IF NOT EXISTS i_kho_dong_khoa ON kho_dong(khoa);
CREATE TABLE IF NOT EXISTS kho_mau(id INTEGER PRIMARY KEY, ten TEXT NOT NULL, loai TEXT NOT NULL, ds TEXT NOT NULL, an INTEGER DEFAULT 0, tao_luc INTEGER);
CREATE TABLE IF NOT EXISTS kho_phieu(id INTEGER PRIMARY KEY, so TEXT UNIQUE, luc INTEGER NOT NULL, ngay TEXT NOT NULL, mau_id INTEGER, mau_ten TEXT, loai TEXT NOT NULL, ma_kh TEXT, ghi_chu TEXT,
  nguoi_lap TEXT, lap_boi INTEGER, trang_thai TEXT NOT NULL, xuat_luc INTEGER, nguoi_xuat TEXT, huy_ly_do TEXT);
CREATE INDEX IF NOT EXISTS i_kho_phieu_luc ON kho_phieu(luc);
CREATE TABLE IF NOT EXISTS kho_link(token TEXT PRIMARY KEY, ten TEXT NOT NULL, mau_id INTEGER, thu_hoi INTEGER DEFAULT 0, tao_luc INTEGER, luot INTEGER DEFAULT 0, gui_cuoi INTEGER);
CREATE INDEX IF NOT EXISTS i_kho_dong_cho ON kho_dong(ten_chuan) WHERE vt_id IS NULL;`);
// Dọn số tiền đọc nhầm quá lớn (vượt giới hạn số JS) từ lần đọc chữ ảnh trước
db.exec('UPDATE giay_to_cho SET so_tien=NULL WHERE so_tien>5000000000 OR so_tien<0');

const q = (sql, ...p) => db.prepare(sql).all(...p);
const q1 = (sql, ...p) => db.prepare(sql).get(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);
const now = () => Date.now();
// Nhóm Ghi âm: ghi âm cuộc gọi/tư vấn của khách cũ, không làm khách nhảy lên ngày gửi ghi âm
const NHOM_GHI_AM = (process.env.NHOM_GHI_AM || '5460837896').split(',').map(x => x.trim().replace(/^-(100)?/, '')).filter(x => /^\d+$/.test(x));
// Nhóm thu chi cổ đông: sổ quỹ riêng, không phải hồ sơ khách
const NHOM_THU_CHI_GOC = (process.env.NHOM_THU_CHI || '-1003041450186').split(',').map(x => x.trim()).filter(x => /^-?\d+$/.test(x));
const NHOM_THU_CHI = NHOM_THU_CHI_GOC.map(x => x.replace(/^-(100)?/, ''));
// Nhóm Tái Khám: tin gắn vào hồ sơ theo mã KH như nhóm bàn giao, khách có tin ở đây trong ngày được ghi chú Tái khám
const NHOM_TAI_KHAM = (process.env.NHOM_TAI_KHAM || '5494879342').split(',').map(x => x.trim().replace(/^-(100)?/, '')).filter(x => /^\d+$/.test(x));
// Nhóm kho: Nhập Kho 2026 / Xuất Kho (id gốc, có dấu -)
const NHOM_KHO_NHAP_GOC = (process.env.NHOM_KHO_NHAP || '-5133261682').split(',').map(x => x.trim()).filter(x => /^-?\d+$/.test(x));
const NHOM_KHO_XUAT_GOC = (process.env.NHOM_KHO_XUAT || '-5309274950,-5347782214').split(',').map(x => x.trim()).filter(x => /^-?\d+$/.test(x));
const boTien = x => x.replace(/^-(100)?/, '');
const NHOM_KHO_NHAP = NHOM_KHO_NHAP_GOC.map(boTien), NHOM_KHO_XUAT = NHOM_KHO_XUAT_GOC.map(boTien);
const loaiNhomKho = id => NHOM_KHO_NHAP.includes(id) ? 'nhap' : NHOM_KHO_XUAT.includes(id) ? 'xuat' : null;
const NHOM_TELE_BG = (process.env.NHOM_TELE_BG || '5113245762,5375561178,5468032498,5598460133').split(',').map(x => x.trim().replace(/^-(100)?/, '')).filter(x => /^\d+$/.test(x));
let botGoi = null; // gọi Bot API (gán khi bot chạy)
const hmac = s => crypto.createHmac('sha256', PEPPER).update(String(s)).digest('hex');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const ngayVN = (t = now()) => new Intl.DateTimeFormat('en-CA', {timeZone: TZ}).format(t);
const keyGet = n => q1('SELECT value FROM keys WHERE name=?', n)?.value ?? null;
const keySet = (n, v) => run('INSERT INTO keys(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value', n, v);
// Danh mục ban đầu theo tờ "Vật tư phòng mổ" + đồ bán hay gặp. Chủ sửa tên, đơn vị, mức tối thiểu trong app.
if (!q1('SELECT 1 FROM kho_vt LIMIT 1')) {
  const MAU = [['Phòng mổ', ['Áo phẫu thuật', 'Xăng không lỗ', 'Tấm trải nylon', 'Gạc phẫu thuật|gac pt', 'Găng phẫu thuật 6.5|gang 6.5|gang pt 6.5', 'Găng phẫu thuật 7.0|gang 7.0|gang 7|gang pt 7.0',
    'Dao 11', 'Dao 15', 'Kim lấy thuốc', 'Chỉ vicryl 02|vicryl 02', 'Chỉ vicryl 03|vicryl 03', 'Chỉ Caresorb 05|caresorb 05|chi mono 05', 'Chỉ Caresorb 06|caresorb 06',
    'Bơm 20ml|bom 20', 'Bơm 10ml|bom 10', 'Bơm 5ml|bom 5', 'Bơm 1ml|bom 1', 'Bơm Bbraun 1ml', 'Gạc|goi gac', 'Kim luồn 22G|kim luon 22g|kim luon', 'Lidocain', 'Adrenalin', 'Voltaren',
    'Natri clorid 0,9% 500ml|nacl 0,9%|natri clorid', 'Glucose 5%', 'Dây truyền dịch', 'Paracetamol', 'Efferalgan|efferagan', 'Tranexamic|traxamin|transamin', 'Solumedrol', 'Oxytocin', 'Tetracyclin', 'Que thử thai']],
    ['Bán', ['Dung dịch vệ sinh|ddvs', 'Thuốc tan bầm|tan bam', 'Băng vệ sinh|bvs', 'Kem hồng|kem hong']]];
  for (const [nhom, ds] of MAU) for (const x of ds) {
    const [ten, ...bd] = x.split('|');
    const id = run('INSERT INTO kho_vt(ten,nhom,tao_luc) VALUES(?,?,?)', ten, nhom, now()).lastInsertRowid;
    for (const t of [ten, ...bd]) run('INSERT OR IGNORE INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', chuanTenVt(t), id);
  }
}
// Gộp mã cũ về dạng chuẩn (KH + số): "26492" và "KH26492" từng là 2 khách. Chạy mỗi lần khởi động, không có gì thì thôi.
function gopMaCu() {
  const cu = new Set();
  for (const t of ['ten_khach', 'tien_tele', 'sdt_khach', 'tg_ma', 'khach_crm']) for (const r of q(`SELECT DISTINCT ma_kh FROM ${t}`)) if (chuanMa(r.ma_kh) !== r.ma_kh) cu.add(r.ma_kh);
  if (!cu.size) return 0;
  db.exec('BEGIN');
  try {
    for (const m of cu) {
      const n = chuanMa(m);
      run('UPDATE records SET ma_kh_tra=? WHERE ma_kh_tra=?', hmac('ma:' + n), hmac('ma:' + m));
      run('UPDATE ten_khach SET ma_kh=? WHERE ma_kh=?', n, m);
      run('UPDATE tien_tele SET ma_kh=? WHERE ma_kh=?', n, m);
      run('UPDATE sdt_khach SET ma_kh=? WHERE ma_kh=?', n, m);
      run('UPDATE OR IGNORE tg_ma SET ma_kh=? WHERE ma_kh=?', n, m); run('DELETE FROM tg_ma WHERE ma_kh=?', m);
      run('UPDATE OR IGNORE khach_crm SET ma_kh=? WHERE ma_kh=?', n, m); run('DELETE FROM khach_crm WHERE ma_kh=?', m);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return cu.size;
}
{ const n = gopMaCu(); if (n) console.log('Gộp mã KH về dạng chuẩn:', n); }
const chuanSdt = s => { let d = String(s ?? '').replace(/\D/g, ''); if (d.startsWith('84')) d = '0' + d.slice(2); return d; };
const ROLES = ['chu', 'tele', 'letan', 'bacsi', 'ketoan', 'quanly', 'kho'];
// Lịch hẹn mặc định nằm trên sheet Javis; bật TELE_LICH_HEN=1 nếu muốn tele gửi lịch qua app
const TELE_LICH_HEN = ENV.TELE_LICH_HEN === '1';
const LOAI_THEO_ROLE = {tele: TELE_LICH_HEN ? ['lich_hen'] : [], letan: ['khach_den'], ketoan: ['thu_tien'], bacsi: ['dieu_tri'], chu: ['lich_hen', 'khach_den', 'thu_tien', 'dieu_tri']};
const CAN_TOTP = new Set(['chu', 'bacsi', 'quanly']);
// Vai trò có khoá riêng bọc bằng mật khẩu (bác sĩ: khoá lâm sàng; quản lý: khoá chủ, chỉ xem)
const CO_BOC = new Set(['bacsi', 'quanly']);

function scryptHash(auth, salt) {
  return crypto.scryptSync(String(auth), Buffer.from(salt, 'hex'), 32, {N: 16384, r: 8, p: 1}).toString('hex');
}
function datMatKhau(auth) {
  if (!/^[0-9a-f]{64}$/.test(String(auth))) throw new Loi(400, 'auth không hợp lệ');
  const salt = crypto.randomBytes(16).toString('hex');
  return {auth_salt: salt, auth_hash: scryptHash(auth, salt)};
}
function kiemMatKhau(u, auth) {
  if (!/^[0-9a-f]{64}$/.test(String(auth))) return false;
  return crypto.timingSafeEqual(Buffer.from(scryptHash(auth, u.auth_salt), 'hex'), Buffer.from(u.auth_hash, 'hex'));
}

// Mã cài đặt lần đầu: in ra màn hình máy chủ, chỉ ai vào được máy chủ mới thấy
let SETUP_CODE = ENV.SETUP_CODE || null;
function canSetup() { return !q1("SELECT 1 FROM users WHERE role='chu'"); }
if (canSetup() && !SETUP_CODE) SETUP_CODE = crypto.randomBytes(5).toString('hex').toUpperCase();
if (canSetup()) console.log(`[hoso] Chưa có tài khoản chủ. Mã cài đặt: ${SETUP_CODE}`);

class Loi extends Error { constructor(code, msg) { super(msg); this.code = code; } }

function audit(req, user_id, hanh_dong, chi_tiet = '') {
  run('INSERT INTO audit(luc,user_id,ip,hanh_dong,chi_tiet) VALUES(?,?,?,?,?)', now(), user_id ?? null, ipOf(req), hanh_dong, String(chi_tiet).slice(0, 300));
}
function ipOf(req) {
  // Sau Caddy: tin X-Forwarded-For chỉ khi kết nối đến từ chính máy (Caddy chạy cùng máy)
  const ra = req.socket.remoteAddress || '';
  if ((ra === '127.0.0.1' || ra === '::1' || ra === '::ffff:127.0.0.1') && req.headers['x-forwarded-for'])
    return String(req.headers['x-forwarded-for']).split(',').pop().trim();
  return ra;
}
async function baoTelegram(text) {
  if (!ENV.TELEGRAM_BOT_TOKEN || !ENV.TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`${ENV.TELEGRAM_API || "https://api.telegram.org"}/bot${ENV.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: {'content-type': 'application/json'},
      body: JSON.stringify({chat_id: ENV.TELEGRAM_CHAT_ID, text: '[Hồ sơ khách] ' + text})});
  } catch (e) { console.error('telegram', e.message); }
}

// Chặn dò mật khẩu theo IP (bộ nhớ trong)
const ipFails = new Map();
function ipBiChan(ip) { const r = ipFails.get(ip); return r && r.n >= 20 && now() - r.t < 15 * 60e3; }
function ipThem(ip) { const r = ipFails.get(ip); if (!r || now() - r.t > 15 * 60e3) ipFails.set(ip, {n: 1, t: now()}); else r.n++; }

// ---------- phiên ----------
function taoPhien(res, u, totp_ok, them = []) {
  const tok = crypto.randomBytes(32).toString('base64url');
  run('INSERT INTO sessions(token_hash,user_id,expires,totp_ok) VALUES(?,?,?,?)', sha(tok), u.id, now() + PHIEN_GIO * 3600e3, totp_ok ? 1 : 0);
  res.setHeader('Set-Cookie', [`hs=${tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${PHIEN_GIO * 3600}${COOKIE_SECURE ? '; Secure' : ''}`, ...them]);
}
// Máy đã được chủ duyệt (quản lý): cookie riêng sống 400 ngày, chủ xoá máy là phải xin mã mới
const MAY_DUYET = new Set(['quanly']);
const cookieMay = tok => `hstb=${tok}; Path=/api/auth; HttpOnly; SameSite=Strict; Max-Age=${400 * 86400}${COOKIE_SECURE ? '; Secure' : ''}`;
function mayDaDuyet(req, uid) {
  const m = /(?:^|;\s*)hstb=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  return q1('SELECT * FROM thiet_bi WHERE token_hash=? AND user_id=?', sha(m[1]), uid);
}
const tenMay = req => { const ua = String(req.headers['user-agent'] || '');
  return (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Máy khác')
    + (/Edg\//.test(ua) ? ' Edge' : /Chrome\//.test(ua) ? ' Chrome' : /Safari\//.test(ua) ? ' Safari' : /Firefox\//.test(ua) ? ' Firefox' : ''); };
function docPhien(req) {
  const m = /(?:^|;\s*)hs=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const s = q1('SELECT * FROM sessions WHERE token_hash=?', sha(m[1]));
  if (!s || s.expires < now()) return null;
  const u = q1('SELECT * FROM users WHERE id=? AND active=1', s.user_id);
  if (!u) return null;
  return {s, u, th: sha(m[1])};
}
const xoaPhienCuaUser = id => run('DELETE FROM sessions WHERE user_id=?', id);
setInterval(() => run('DELETE FROM sessions WHERE expires<?', now()), 3600e3).unref();

// ---------- passkey (Face ID / vân tay) thay mã OTP ----------
const coPasskey = uid => !!q1('SELECT 1 FROM passkeys WHERE user_id=?', uid);
const thuThach = new Map(); // khoá -> {c, t}
const datThuThach = k => { const c = PK.b64u(crypto.randomBytes(32)); thuThach.set(k, {c, t: now()}); return c; };
const layThuThach = k => { const x = thuThach.get(k); thuThach.delete(k); return x && now() - x.t < 5 * 60e3 ? x.c : null; };
setInterval(() => { for (const [k, x] of thuThach) if (now() - x.t > 5 * 60e3) thuThach.delete(k); }, 60e3).unref();
function rpCua(req) {
  const host = String(req.headers.host || '').toLowerCase();
  return {rpId: ENV.RP_ID || host.replace(/:\d+$/, ''), origin: ENV.ORIGIN || (COOKIE_SECURE ? 'https://' : 'http://') + host};
}
const dsPasskey = uid => q('SELECT id,alg FROM passkeys WHERE user_id=?', uid);

// Trạng thái tài khoản: cần đổi mật khẩu / cần bật OTP / đầy đủ
function trangThai(p) {
  if (p.u.must_change) return 'doi_mat_khau';
  if (CAN_TOTP.has(p.u.role) && !MAY_DUYET.has(p.u.role) && !p.u.totp_secret && !coPasskey(p.u.id)) return 'bat_totp';
  if (CAN_TOTP.has(p.u.role) && !p.s.totp_ok) return 'can_otp';
  return 'ok';
}
function canDangNhap(req, {day_du = true, roles = null} = {}) {
  const p = docPhien(req);
  if (!p) throw new Loi(401, 'Chưa đăng nhập');
  if (day_du && trangThai(p) !== 'ok') throw new Loi(403, 'Tài khoản chưa hoàn tất: ' + trangThai(p));
  if (roles && !roles.includes(p.u.role)) throw new Loi(403, 'Không có quyền');
  return p;
}
function canJavis(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!ENV.JAVIS_TOKEN || ENV.JAVIS_TOKEN.length < 24 || !t) throw new Loi(401, 'Sai token');
  const a = Buffer.from(sha(t)), b = Buffer.from(sha(ENV.JAVIS_TOKEN));
  if (!crypto.timingSafeEqual(a, b)) throw new Loi(401, 'Sai token');
}

// ---------- kiểm dữ liệu ----------
function kiemEnv(e) {
  if (!e || typeof e !== 'object' || e.v !== 1 || typeof e.iv !== 'string' || typeof e.ct !== 'string' || !e.keys || typeof e.keys !== 'object')
    throw new Loi(400, 'Gói niêm phong không hợp lệ');
  for (const [k, v] of Object.entries(e.keys)) if (!['chu', 'lamsang'].includes(k) || typeof v !== 'string') throw new Loi(400, 'Khoá nhận không hợp lệ');
  if (!e.keys.chu) throw new Loi(400, 'Phiếu phải niêm phong cho chủ');
  return JSON.stringify({v: 1, iv: e.iv, ct: e.ct, keys: e.keys});
}
const str = (v, max = 200) => v == null || v === '' ? null : String(v).slice(0, max);
function soTien(v) {
  const n = Math.round(Number(String(v ?? '').replace(/[^\d-]/g, '')));
  if (!Number.isFinite(n) || n < 0 || n > 1e10) throw new Loi(400, 'Số tiền không hợp lệ');
  return n;
}
function maPhieu() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const b = crypto.randomBytes(7); let s = '';
    for (const x of b) s += A[x % A.length];
    if (!q1('SELECT 1 FROM records WHERE ma_phieu=?', s)) return s;
  }
}

// ---------- tuyến ----------
const routes = [];
const R = (method, pattern, fn) => routes.push({method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn});

R('GET', '/api/setup', () => ({can_setup: canSetup()}));
R('POST', '/api/setup', ({req, body, res}) => {
  if (!canSetup()) throw new Loi(409, 'Đã cài đặt');
  if (!SETUP_CODE || !crypto.timingSafeEqual(Buffer.from(sha(String(body.code || '').trim().toUpperCase())), Buffer.from(sha(SETUP_CODE)))) {
    audit(req, null, 'setup_sai_ma'); throw new Loi(403, 'Sai mã cài đặt');
  }
  const username = String(body.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Loi(400, 'Tên đăng nhập 3-32 ký tự a-z 0-9 . _ -');
  for (const k of ['pub_chu', 'pub_lamsang', 'chu_priv_boc', 'lamsang_cho_chu', 'kp_salt', 'kp_auth', 'chu_priv_boc_kp'])
    if (!body[k]) throw new Loi(400, 'Thiếu ' + k);
  kiemEnv(body.lamsang_cho_chu);
  const mk = datMatKhau(body.auth), kp = datMatKhau(body.kp_auth);
  db.exec('BEGIN');
  try {
    const r = run(`INSERT INTO users(username,role,ten_hien,csalt,auth_salt,auth_hash,must_change,tao_luc) VALUES(?,?,?,?,?,?,0,?)`,
      username, 'chu', str(body.ten_hien, 60) || 'Chủ', String(body.csalt), mk.auth_salt, mk.auth_hash, now());
    keySet('pub_chu', JSON.stringify(body.pub_chu));
    keySet('pub_lamsang', JSON.stringify(body.pub_lamsang));
    keySet('chu_priv_boc', JSON.stringify(body.chu_priv_boc));
    keySet('lamsang_cho_chu', JSON.stringify(body.lamsang_cho_chu));
    keySet('kp_salt', String(body.kp_salt));
    keySet('kp_hash', JSON.stringify(kp));
    keySet('chu_priv_boc_kp', JSON.stringify(body.chu_priv_boc_kp));
    db.exec('COMMIT');
    SETUP_CODE = null;
    audit(req, Number(r.lastInsertRowid), 'setup');
    taoPhien(res, q1('SELECT * FROM users WHERE id=?', r.lastInsertRowid), false);
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return {ok: true};
});

// Muối phía trình duyệt. Tên không tồn tại vẫn trả muối giả cố định để không dò được tên.
R('POST', '/api/auth/salt', ({body}) => {
  const u = q1('SELECT csalt FROM users WHERE username=?', String(body.username || '').trim().toLowerCase());
  return {csalt: u ? u.csalt : crypto.createHmac('sha256', PEPPER).update('salt:' + body.username).digest().subarray(0, 16).toString('base64')};
});

R('POST', '/api/auth/login', ({req, res, body}) => {
  const ip = ipOf(req);
  if (ipBiChan(ip)) throw new Loi(429, 'Thử sai quá nhiều, chờ 15 phút');
  const u = q1('SELECT * FROM users WHERE username=?', String(body.username || '').trim().toLowerCase());
  const saiChung = () => { ipThem(ip); return new Loi(401, 'Sai tên đăng nhập, mật khẩu hoặc mã OTP'); };
  if (!u || !u.active) { kiemMatKhau({auth_salt: '00', auth_hash: '00'.repeat(32)}, body.auth); throw saiChung(); }
  if (u.locked_until > now()) throw new Loi(429, 'Tài khoản tạm khoá do thử sai nhiều, chờ 15 phút');
  const tangSai = () => {
    const n = u.fail_count + 1;
    run('UPDATE users SET fail_count=?, locked_until=? WHERE id=?', n >= 5 ? 0 : n, n >= 5 ? now() + 15 * 60e3 : 0, u.id);
    audit(req, u.id, 'dang_nhap_sai', n >= 5 ? 'khoa 15 phut' : '');
    if (n >= 5) baoTelegram(`Tài khoản ${u.username} bị khoá 15 phút do nhập sai 5 lần (IP ${ip}).`);
  };
  if (!kiemMatKhau(u, body.auth)) { tangSai(); throw saiChung(); }
  let totp_ok = false, them = [];
  const pks = CAN_TOTP.has(u.role) ? dsPasskey(u.id) : [];
  const may = MAY_DUYET.has(u.role) ? mayDaDuyet(req, u.id) : null;
  if (may) { totp_ok = true; run('UPDATE thiet_bi SET dung_luc=? WHERE id=?', now(), may.id); }
  else if (MAY_DUYET.has(u.role) && body.ma_cap) {
    const mc = q1('SELECT * FROM ma_cap WHERE user_id=?', u.id);
    const dung = mc && mc.het_han > now() && crypto.timingSafeEqual(Buffer.from(mc.ma_hash), Buffer.from(sha('mc:' + String(body.ma_cap).replace(/\D/g, ''))));
    if (!dung) { tangSai(); throw saiChung(); }
    run('DELETE FROM ma_cap WHERE user_id=?', u.id);
    const tok = crypto.randomBytes(32).toString('base64url');
    run('INSERT INTO thiet_bi(user_id,token_hash,ten,tao_luc,dung_luc) VALUES(?,?,?,?,?)', u.id, sha(tok), tenMay(req), now(), now());
    them = [cookieMay(tok)];
    audit(req, u.id, 'duyet_may', tenMay(req));
    baoTelegram(`Tài khoản ${u.username} vừa dùng mã chủ cấp để mở máy mới (${tenMay(req)}).`);
    totp_ok = true;
  }
  else if (MAY_DUYET.has(u.role) && !body.otp && !body.passkey)
    return {can_ma_cap: true, can_otp: !!u.totp_secret, passkey: pks.length ? {challenge: datThuThach('dn:' + u.id), rpId: rpCua(req).rpId, ids: pks.map(x => x.id)} : null};
  else if (CAN_TOTP.has(u.role) && (u.totp_secret || pks.length)) {
    if (body.passkey && pks.length) {
      const pk = q1('SELECT * FROM passkeys WHERE id=? AND user_id=?', String(body.passkey.id || ''), u.id);
      const c = layThuThach('dn:' + u.id);
      if (!pk || !c) { tangSai(); throw saiChung(); }
      let sc;
      try { sc = PK.kiemDangNhap(body.passkey, {challenge: c, ...rpCua(req), jwk: JSON.parse(pk.jwk), signCount: pk.sign_count}); }
      catch (e) { tangSai(); audit(req, u.id, 'passkey_sai', e.message.slice(0, 60)); throw saiChung(); }
      run('UPDATE passkeys SET sign_count=?, dung_luc=? WHERE id=?', sc, now(), pk.id);
      totp_ok = true;
    } else {
      if (!body.otp) return {can_otp: !!u.totp_secret, passkey: pks.length ? {challenge: datThuThach('dn:' + u.id), rpId: rpCua(req).rpId, ids: pks.map(x => x.id)} : null};
      if (!u.totp_secret) { tangSai(); throw saiChung(); }
      const b = totp.kiem(u.totp_secret, body.otp, u.totp_last);
      if (b < 0) { tangSai(); throw saiChung(); }
      run('UPDATE users SET totp_last=? WHERE id=?', b, u.id);
      totp_ok = true;
    }
  }
  run('UPDATE users SET fail_count=0, locked_until=0 WHERE id=?', u.id);
  if (MAY_DUYET.has(u.role) && !totp_ok) { tangSai(); throw saiChung(); }
  taoPhien(res, u, totp_ok, them);
  audit(req, u.id, 'dang_nhap');
  return {ok: true};
});

R('POST', '/api/auth/logout', ({req, res}) => {
  const p = docPhien(req);
  if (p) run('DELETE FROM sessions WHERE token_hash=?', p.th);
  res.setHeader('Set-Cookie', `hs=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${COOKIE_SECURE ? '; Secure' : ''}`);
  return {ok: true};
});

R('GET', '/api/me', ({req}) => {
  const p = canDangNhap(req, {day_du: false});
  return {id: p.u.id, username: p.u.username, role: p.u.role, ten_hien: p.u.ten_hien, tele_crm: p.u.tele_crm,
    csalt: p.u.csalt, trang_thai: trangThai(p), tra_gioi_han: TRA_GIOI_HAN, tele_lich_hen: TELE_LICH_HEN};
});

R('POST', '/api/me/doi-mat-khau', ({req, body}) => {
  const p = canDangNhap(req, {day_du: false});
  if (!kiemMatKhau(p.u, body.auth_cu)) { audit(req, p.u.id, 'doi_mk_sai'); throw new Loi(403, 'Mật khẩu cũ không đúng'); }
  if (!body.csalt) throw new Loi(400, 'Thiếu csalt');
  const mk = datMatKhau(body.auth);
  db.exec('BEGIN');
  try {
    run('UPDATE users SET csalt=?, auth_salt=?, auth_hash=?, must_change=0 WHERE id=?', String(body.csalt), mk.auth_salt, mk.auth_hash, p.u.id);
    if (p.u.role === 'chu') { if (!body.chu_priv_boc) throw new Loi(400, 'Thiếu khoá bọc lại'); keySet('chu_priv_boc', JSON.stringify(body.chu_priv_boc)); }
    if (CO_BOC.has(p.u.role)) { if (!body.boc) throw new Loi(400, 'Thiếu khoá bọc lại'); run('INSERT OR REPLACE INTO user_keys(user_id,boc) VALUES(?,?)', p.u.id, JSON.stringify(body.boc)); }
    run('DELETE FROM sessions WHERE user_id=? AND token_hash<>?', p.u.id, p.th);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'doi_mat_khau');
  return {ok: true};
});

R('POST', '/api/me/totp/bat-dau', ({req}) => {
  const p = canDangNhap(req, {day_du: false});
  if (p.u.must_change) throw new Loi(403, 'Đổi mật khẩu trước');
  if (p.u.totp_secret) throw new Loi(409, 'Đã bật OTP. Nhờ chủ đặt lại nếu mất điện thoại.');
  const sec = totp.taoBiMat();
  run('UPDATE users SET totp_pending=? WHERE id=?', sec, p.u.id);
  return {secret: sec, uri: totp.uri(sec, p.u.username)};
});
R('POST', '/api/me/totp/xac-nhan', ({req, body}) => {
  const p = canDangNhap(req, {day_du: false});
  if (!p.u.totp_pending) throw new Loi(400, 'Chưa bắt đầu');
  const b = totp.kiem(p.u.totp_pending, body.otp);
  if (b < 0) throw new Loi(400, 'Mã OTP chưa đúng, thử lại');
  run('UPDATE users SET totp_secret=totp_pending, totp_pending=NULL, totp_last=? WHERE id=?', b, p.u.id);
  run('UPDATE sessions SET totp_ok=1 WHERE token_hash=?', p.th);
  audit(req, p.u.id, 'bat_totp');
  return {ok: true};
});

// Thêm Face ID / vân tay: lúc đang bật lớp 2 lần đầu hoặc khi đã đăng nhập đủ
const choThemPasskey = req => {
  const p = canDangNhap(req, {day_du: false});
  if (!CAN_TOTP.has(p.u.role)) throw new Loi(403, 'Vai trò này không cần xác thực 2 lớp');
  const tt = trangThai(p);
  if (tt !== 'ok' && tt !== 'bat_totp') throw new Loi(403, 'Đổi mật khẩu trước');
  return p;
};
R('POST', '/api/me/passkey/bat-dau', ({req}) => {
  const p = choThemPasskey(req);
  const {rpId} = rpCua(req);
  return {challenge: datThuThach('dk:' + p.th), rpId, user: {id: PK.b64u(Buffer.from('u' + p.u.id)), name: p.u.username, displayName: p.u.ten_hien || p.u.username},
    exclude: dsPasskey(p.u.id).map(x => x.id)};
});
R('POST', '/api/me/passkey/xac-nhan', ({req, body}) => {
  const p = choThemPasskey(req);
  const c = layThuThach('dk:' + p.th);
  if (!c) throw new Loi(400, 'Hết thời gian, bấm lại');
  let k;
  try { k = PK.kiemDangKy(body, {challenge: c, ...rpCua(req)}); } catch (e) { throw new Loi(400, 'Không thêm được: ' + e.message); }
  if (q1('SELECT 1 FROM passkeys WHERE id=?', k.id)) throw new Loi(409, 'Thiết bị này đã thêm rồi');
  if (dsPasskey(p.u.id).length >= 10) throw new Loi(400, 'Tối đa 10 thiết bị');
  run('INSERT INTO passkeys(id,user_id,jwk,alg,sign_count,ten,tao_luc) VALUES(?,?,?,?,?,?,?)', k.id, p.u.id, JSON.stringify(k.jwk), k.alg, k.signCount, str(body.ten, 40) || 'Thiết bị', now());
  run('UPDATE sessions SET totp_ok=1 WHERE token_hash=?', p.th);
  audit(req, p.u.id, 'them_passkey', str(body.ten, 40) || '');
  return {ok: true};
});
R('GET', '/api/me/passkey', ({req}) => {
  const p = canDangNhap(req);
  return {ds: q('SELECT id,ten,tao_luc,dung_luc FROM passkeys WHERE user_id=? ORDER BY tao_luc', p.u.id), co_otp: !!p.u.totp_secret};
});
R('POST', '/api/me/passkey/xoa', ({req, body}) => {
  const p = canDangNhap(req);
  const pk = q1('SELECT id FROM passkeys WHERE id=? AND user_id=?', String(body.id || ''), p.u.id);
  if (!pk) throw new Loi(404, 'Không có thiết bị này');
  if (!p.u.totp_secret && dsPasskey(p.u.id).length <= 1) throw new Loi(400, 'Đây là cách đăng nhập 2 lớp duy nhất, thêm thiết bị khác hoặc OTP trước khi xoá');
  run('DELETE FROM passkeys WHERE id=?', pk.id);
  audit(req, p.u.id, 'xoa_passkey');
  return {ok: true};
});

// Khoá công khai cho mọi người (để niêm phong), khoá bọc riêng cho chủ / bác sĩ
R('GET', '/api/me/khoa', ({req}) => {
  const p = docPhien(req);
  if (!p) throw new Loi(401, 'Chưa đăng nhập');
  const out = {pub_chu: JSON.parse(keyGet('pub_chu')), pub_lamsang: JSON.parse(keyGet('pub_lamsang'))};
  // Khoá bí mật (đã bọc) cho chủ cần mở được ngay cả khi đang đổi mật khẩu / bật OTP để bọc lại
  if (p.u.role === 'chu') { out.chu_priv_boc = JSON.parse(keyGet('chu_priv_boc')); if (trangThai(p) === 'ok') out.lamsang_cho_chu = JSON.parse(keyGet('lamsang_cho_chu')); }
  if (CO_BOC.has(p.u.role)) { const k = q1('SELECT boc FROM user_keys WHERE user_id=?', p.u.id); out.boc = k ? JSON.parse(k.boc) : null; }
  return out;
});

R('GET', '/api/me/dem', ({req}) => {
  const p = canDangNhap(req);
  const homNay = q('SELECT luc FROM records WHERE user_id=? AND luc>?', p.u.id, now() - 36 * 3600e3).filter(r => ngayVN(r.luc) === ngayVN()).length;
  return {hom_nay: homNay};
});

// Nhân viên nhập mã KH: chỉ xác nhận mã có trong CRM (tele + dịch vụ), không trả lịch sử
R('GET', '/api/khach/:ma', ({req, params}) => {
  canDangNhap(req);
  const ma = chuanMa(params.ma);
  const k = q1('SELECT ma_kh,tele,dich_vu FROM khach_crm WHERE ma_kh=?', ma);
  return k ? {co: true, ...k} : {co: false, ma_kh: ma};
});

R('POST', '/api/phieu', ({req, body}) => {
  const p = canDangNhap(req);
  const loai = String(body.loai || '');
  if (!LOAI_THEO_ROLE[p.u.role]?.includes(loai)) throw new Loi(403, 'Vai trò này không gửi được loại phiếu ' + loai);
  const ma = chuanMa(body.ma_kh);
  if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) throw new Loi(400, 'Mã khách hàng không hợp lệ');
  const env = kiemEnv(body.env);
  if (loai === 'dieu_tri' && !body.env.keys.lamsang) throw new Loi(400, 'Hồ sơ điều trị phải niêm phong cả cho bác sĩ');
  // Phần nhỏ cho bác sĩ xem (họ tên, năm sinh, giới tính) do lễ tân gửi kèm, KHÔNG có SĐT
  const env_ls = loai === 'khach_den' && body.env_ls ? kiemEnv(body.env_ls) : null;
  if (env_ls && !body.env_ls.keys.lamsang) throw new Loi(400, 'Phần cho bác sĩ phải niêm phong cho lâm sàng');
  const anhs = Array.isArray(body.anh) ? body.anh : [];
  if (anhs.length && loai !== 'dieu_tri') throw new Loi(400, 'Chỉ hồ sơ điều trị (bác sĩ) mới gửi ảnh');
  if (anhs.length > 8) throw new Loi(400, 'Tối đa 8 ảnh mỗi phiếu');
  const sdt = chuanSdt(body.sdt);
  const fp = sdt.length >= 9 ? hmac('sdt:' + sdt) : null;

  let sua = null;
  if (body.sua_ma_phieu) {
    sua = q1('SELECT * FROM records WHERE ma_phieu=?', chuanMa(body.sua_ma_phieu));
    if (!sua || sua.loai !== loai || (sua.user_id !== p.u.id && p.u.role !== 'chu')) throw new Loi(404, 'Không tìm thấy mã phiếu cần sửa (chỉ sửa được phiếu của chính mình, cùng loại)');
    if (sua.thay_boi) throw new Loi(409, 'Phiếu này đã được sửa rồi, dùng mã phiếu mới nhất');
    if (p.u.role !== 'chu' && ngayVN(sua.luc) !== ngayVN()) throw new Loi(403, 'Chỉ sửa được phiếu gửi trong hôm nay. Phiếu ngày cũ báo chủ sửa.');
    if (sua.ma_kh_tra !== hmac('ma:' + ma)) throw new Loi(400, 'Phiếu sửa phải cùng mã khách hàng');
  }

  // Số tổng (KHÔNG có mã KH, tên, SĐT): Javis chỉ đọc được phần này
  const crm = q1('SELECT tele,dich_vu FROM khach_crm WHERE ma_kh=?', ma);
  const t = body.tong || {};
  const tong = {loai, ngay: ngayVN(), tele: crm?.tele || (p.u.role === 'tele' ? p.u.tele_crm : null) || null,
    dich_vu: crm?.dich_vu || str(t.dich_vu, 40), nguoi_gui: p.u.role};
  if (loai === 'lich_hen') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.ngay_hen || '') || t.ngay_hen < ngayVN()) throw new Loi(400, 'Ngày hẹn phải từ hôm nay trở đi');
    tong.ngay_hen = t.ngay_hen;
  }
  if (loai === 'thu_tien') tong.so_tien = soTien(t.so_tien);

  const mp = maPhieu();
  db.exec('BEGIN');
  try {
    const r = run(`INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env,env_ls,sua_cho) VALUES(?,?,?,?,?,?,?,?,?,?)`,
      mp, loai, now(), p.u.id, hmac('ma:' + ma), fp, JSON.stringify(tong), env, env_ls, sua ? sua.id : null);
    const id = Number(r.lastInsertRowid);
    for (const a of anhs) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), id, kiemEnv(a));
    if (sua) run('UPDATE records SET thay_boi=? WHERE id=?', id, sua.id);
    if (loai === 'thu_tien' && tong.tele) run('INSERT INTO tien_tele(record_id,tele,ma_kh,so_tien,ngay,dich_vu) VALUES(?,?,?,?,?,?)', id, tong.tele, ma, tong.so_tien, tong.ngay, tong.dich_vu);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, sua ? 'sua_phieu' : 'gui_phieu', loai + (anhs.length ? ` +${anhs.length} anh` : ''));
  return {ma_phieu: mp};
});

// Bác sĩ tra theo mã KH: giới hạn mỗi ngày, ghi nhật ký, báo chủ khi chạm trần
R('GET', '/api/tra/:ma', ({req, params}) => {
  const p = canDangNhap(req, {roles: ['bacsi', 'chu']});
  const ma = chuanMa(params.ma);
  if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) throw new Loi(400, 'Mã khách hàng không hợp lệ');
  if (p.u.role === 'bacsi') {
    const daTra = q('SELECT luc, ma_kh FROM tra_log WHERE user_id=? AND luc>? AND vuot=0', p.u.id, now() - 36 * 3600e3)
      .filter(r => ngayVN(r.luc) === ngayVN());
    const maDaTra = new Set(daTra.map(r => r.ma_kh));
    if (!maDaTra.has(ma) && maDaTra.size >= TRA_GIOI_HAN) {
      run('INSERT INTO tra_log(luc,user_id,ma_kh,so_phieu,vuot) VALUES(?,?,?,0,1)', now(), p.u.id, ma);
      baoTelegram(`Bác sĩ ${p.u.ten_hien || p.u.username} đã tra đủ ${TRA_GIOI_HAN} mã khách hôm nay và vừa bị chặn khi tra thêm.`);
      throw new Loi(429, `Đã tra đủ ${TRA_GIOI_HAN} khách hôm nay. Cần thêm thì báo chủ.`);
    }
  }
  const rows = q(`SELECT id,loai,luc,env,env_ls,thay_boi FROM records WHERE ma_kh_tra=? AND thay_boi IS NULL
    AND (loai='dieu_tri' OR (loai='khach_den' AND env_ls IS NOT NULL)) ORDER BY luc`, hmac('ma:' + ma));
  run('INSERT INTO tra_log(luc,user_id,ma_kh,so_phieu) VALUES(?,?,?,?)', now(), p.u.id, ma, rows.length);
  const out = rows.map(r => ({id: r.id, loai: r.loai, luc: r.luc, env: JSON.parse(r.loai === 'dieu_tri' ? r.env : r.env_ls),
    anh: q('SELECT id FROM anh WHERE record_id=?', r.id).map(a => a.id)}));
  return {ma_kh: ma, phieu: out};
});

R('GET', '/api/anh/:id', ({req, params}) => {
  const p = canDangNhap(req, {roles: ['bacsi', 'chu', 'quanly']});
  const a = q1('SELECT a.env, r.loai FROM anh a JOIN records r ON r.id=a.record_id WHERE a.id=?', String(params.id))
    || (p.u.role === 'chu' ? q1("SELECT env, 'cho' AS loai FROM anh_cho WHERE id=?", String(params.id)) : null)
    || (p.u.role !== 'bacsi' ? q1("SELECT env, 'thu_chi' AS loai FROM thu_chi_anh WHERE id=?", String(params.id)) : null)
    || (p.u.role === 'chu' ? q1("SELECT env, 'kho' AS loai FROM kho_tin_anh WHERE id=?", String(params.id)) : null);
  if (!a || (p.u.role === 'bacsi' && a.loai !== 'dieu_tri')) throw new Loi(404, 'Không có ảnh');
  return {env: JSON.parse(a.env)};
});

// ---------- sổ thu chi (chủ + quản lý; máy chủ chỉ giữ bản niêm phong) ----------
R('GET', '/api/thuchi', ({req, url}) => {
  canDangNhap(req, {roles: ['chu', 'quanly']});
  const tu = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('tu') || '') ? url.searchParams.get('tu') : '2000-01-01';
  const den = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('den') || '') ? url.searchParams.get('den') : '2999-12-31';
  // truoc=<ms>: lấy n tin mới nhất trước mốc đó (xem kiểu Telegram, cuộn lên tải thêm)
  const truoc = Number(url.searchParams.get('truoc')) || 0, n = Math.min(200, Math.max(1, Number(url.searchParams.get('n')) || 20));
  const rows = truoc
    ? db.prepare('SELECT khoa, luc, ngay, trang_thai, env, sua_luc FROM thu_chi WHERE luc < ? ORDER BY luc DESC LIMIT ?').all(truoc, n)
    : db.prepare('SELECT khoa, luc, ngay, trang_thai, env, sua_luc FROM thu_chi WHERE ngay BETWEEN ? AND ? ORDER BY luc DESC').all(tu, den);
  const anh = new Map(), layAnh = db.prepare('SELECT id, khoa FROM thu_chi_anh WHERE khoa=?');
  for (const r of rows) for (const a of layAnh.all(r.khoa)) (anh.get(a.khoa) || anh.set(a.khoa, []).get(a.khoa)).push(a.id);
  return {muc: rows.map(r => ({...r, env: JSON.parse(r.env), anh: anh.get(r.khoa) || []}))};
});
// Nạp lịch sử nhóm từ bản xuất Telegram Desktop: trình duyệt của chủ đọc file, niêm phong rồi mới gửi lên
R('POST', '/api/thuchi/nhap', ({req, body}) => {
  const p = canDangNhap(req, {roles: ['chu']});
  const ds = Array.isArray(body.ds) ? body.ds.slice(0, 200) : [];
  let moi = 0, themAnh = 0;
  db.exec('BEGIN');
  try {
    for (const x of ds) {
      const k = 'nhap:' + String(x.id || '').replace(/[^\w-]/g, '').slice(0, 40), luc = Number(x.luc);
      if (k === 'nhap:' || !Number.isFinite(luc) || !x.env) continue;
      const anh = (Array.isArray(x.anh) ? x.anh : []).slice(0, 10);
      if (!run('INSERT OR IGNORE INTO thu_chi(khoa,luc,ngay,trang_thai,env) VALUES(?,?,?,?,?)', k, luc, ngayVN(luc), 'ok', JSON.stringify(x.env)).changes) {
        // Tin đã nạp chỉ có chữ: lần nạp sau có ảnh thì gắn ảnh vào
        if (!anh.length || q1('SELECT 1 FROM thu_chi_anh WHERE khoa=?', k)) continue;
        run('UPDATE thu_chi SET env=? WHERE khoa=?', JSON.stringify(x.env), k); themAnh++;
      } else moi++;
      for (const a of anh) run('INSERT INTO thu_chi_anh(id,khoa,env) VALUES(?,?,?)', crypto.randomUUID(), k, JSON.stringify(a));
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'nap_thu_chi', `${moi}/${ds.length} +anh ${themAnh}`);
  return {moi, them_anh: themAnh};
});

// Tin nhóm thu chi: đọc số tiền lúc tin đi qua rồi niêm phong ngay, máy chủ không giữ bản rõ
async function luuThuChi(b, khoa, layAnh) {
  if (q1('SELECT 1 FROM thu_chi WHERE khoa=?', khoa)) return;
  const pubs = await pubChu(), anh = [];
  for (const t of b.anh) {
    const tep = typeof t === 'string' ? {id: t, mime: 'image/jpeg'} : t;
    if (tep.size > +(ENV.TEP_MAX || 20e6)) continue;
    try { const buf = await layAnh(tep.id); anh.push(JSON.stringify(await C.niemPhong({src: `data:${tep.mime};base64,` + buf.toString('base64'), ten: tep.ten || null}, pubs))); buf.fill(0); }
    catch (e) { console.log('[thu chi] không tải được tệp', e.message); }
  }
  if (!anh.length && !String(b.chu_thich || '').trim()) return;
  const env = await C.niemPhong({chu_thich: String(b.chu_thich || '').slice(0, 4000), nguoi_gui: b.from || null}, pubs);
  db.exec('BEGIN');
  try {
    run('INSERT OR IGNORE INTO thu_chi(khoa,luc,ngay,trang_thai,env) VALUES(?,?,?,?,?)', khoa, b.luc, ngayVN(b.luc), 'ok', JSON.stringify(env));
    for (const a of anh) run('INSERT INTO thu_chi_anh(id,khoa,env) VALUES(?,?,?)', crypto.randomUUID(), khoa, a);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  console.log('[thu chi] lưu 1 tin,', anh.length, 'ảnh');
}
// Sửa tin trong nhóm thu chi: cập nhật chữ trong kho lịch sử
async function suaThuChi({khoa: k0, text, from, luc}) {
  const [chat, so] = k0.split(':'), k = khoaTg(chat, so);
  const env = JSON.stringify(await C.niemPhong({chu_thich: String(text || '').slice(0, 4000), nguoi_gui: from || null, da_sua: true}, await pubChu()));
  if (q1('SELECT 1 FROM thu_chi WHERE khoa=?', k)) run('UPDATE thu_chi SET env=?, sua_luc=? WHERE khoa=?', env, now(), k);
  else if (String(text || '').trim()) run('INSERT OR IGNORE INTO thu_chi(khoa,luc,ngay,trang_thai,env) VALUES(?,?,?,?,?)', k, luc || now(), ngayVN(luc || now()), 'ok', env);
}

// ---------- kho vật tư (chỉ chủ) ----------
const vtCuaTen = tc => q1('SELECT vt_id FROM kho_ten WHERE ten_chuan=?', tc)?.vt_id ?? null;
// Ghi các dòng tách được từ 1 tin; tin sửa thì xoá dòng cũ của tin (chưa huỷ tay) rồi ghi lại
function ghiDongTin(khoa, luc, nguoi, text, loaiNhom) {
  const t = tachTinKho(text, loaiNhom);
  run("DELETE FROM kho_dong WHERE khoa=? AND nguon='tg'", khoa);
  for (const d of t.dong) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,ten_goc,ten_chuan,sl,ma_kh,nguoi,nguon) VALUES(?,?,?,?,?,?,?,?,?,?,'tg')`,
    khoa, luc, ngayVN(luc), d.loai, vtCuaTen(d.ten_chuan), d.ten.slice(0, 60), d.ten_chuan, d.sl, t.ma_kh, nguoi);
  return t;
}
const trangThaiTin = (soDong, soAnh, coTay) => soDong || coTay ? 'ok' : soAnh ? 'can_nhap' : 'khac';
async function luuKho(b, khoa, layAnh, loaiNhom) {
  if (q1('SELECT 1 FROM kho_tin WHERE khoa=?', khoa)) return;
  const pubs = await pubChu(), anh = [];
  for (const t of b.anh) {
    const tep = typeof t === 'string' ? {id: t, mime: 'image/jpeg'} : t;
    if (tep.size > +(ENV.TEP_MAX || 20e6)) continue;
    try { const buf = await layAnh(tep.id); anh.push(JSON.stringify(await C.niemPhong({src: `data:${tep.mime};base64,` + buf.toString('base64'), ten: tep.ten || null}, pubs))); buf.fill(0); }
    catch (e) { console.log('[kho] không tải được tệp', e.message); }
  }
  const text = String(b.chu_thich || '');
  if (!anh.length && !text.trim()) return;
  const env = await C.niemPhong({chu_thich: text.slice(0, 4000), nguoi_gui: b.from || null}, pubs);
  db.exec('BEGIN');
  try {
    const t = ghiDongTin(khoa, b.luc, b.from || null, text, loaiNhom);
    run('INSERT INTO kho_tin(khoa,luc,ngay,loai_nhom,nhom_ten,nguoi,ma_kh,trang_thai,env) VALUES(?,?,?,?,?,?,?,?,?)', khoa, b.luc, ngayVN(b.luc), loaiNhom,
      String(b.nguon || '').slice(0, 80), b.from || null, t.ma_kh, trangThaiTin(t.dong.length, anh.length, false), JSON.stringify(env));
    for (const a of anh) run('INSERT INTO kho_tin_anh(id,khoa,env) VALUES(?,?,?)', crypto.randomUUID(), khoa, a);
    db.exec('COMMIT');
    console.log('[kho] lưu 1 tin', loaiNhom, t.dong.length, 'dòng,', anh.length, 'ảnh');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
async function suaKho({khoa: k0, text, from, luc}, loaiNhom) {
  const [chat, so] = k0.split(':'), k = khoaTg(chat, so);
  const cu = q1('SELECT * FROM kho_tin WHERE khoa=?', k);
  const env = JSON.stringify(await C.niemPhong({chu_thich: String(text || '').slice(0, 4000), nguoi_gui: from || cu?.nguoi || null, da_sua: true}, await pubChu()));
  db.exec('BEGIN');
  try {
    const t = ghiDongTin(k, cu?.luc || luc || now(), cu?.nguoi || from || null, text, loaiNhom);
    const soAnh = q1('SELECT COUNT(*) n FROM kho_tin_anh WHERE khoa=?', k).n, coTay = !!q1("SELECT 1 FROM kho_dong WHERE khoa=? AND nguon='tay'", k);
    if (cu) { if (cu.trang_thai !== 'bo') run('UPDATE kho_tin SET env=?, sua_luc=?, ma_kh=?, trang_thai=? WHERE khoa=?', env, now(), t.ma_kh, trangThaiTin(t.dong.length, soAnh, coTay), k); else run('UPDATE kho_tin SET env=?, sua_luc=? WHERE khoa=?', env, now(), k); }
    else if (String(text || '').trim()) run('INSERT INTO kho_tin(khoa,luc,ngay,loai_nhom,nguoi,ma_kh,trang_thai,env) VALUES(?,?,?,?,?,?,?,?)', k, luc || now(), ngayVN(luc || now()), loaiNhom, from || null, t.ma_kh, trangThaiTin(t.dong.length, 0, false), env);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
const soLuong = v => { const n = Number(String(v ?? '').replace(',', '.')); if (!Number.isFinite(n) || n <= 0 || n > 1e6) throw new Loi(400, 'Số lượng không hợp lệ'); return Math.round(n * 100) / 100; };
const LOAI_KHO = ['nhap', 'ban', 'dung'];
// Tồn kho: tồn = nhập - xuất bán - xuất dùng + điều chỉnh (kiểm kê). Cột nhập/xuất tính trong khoảng ngày chọn.
R('GET', '/api/kho', ({req, url}) => {
  CHU(req);
  const tu = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('tu') || '') ? url.searchParams.get('tu') : '2000-01-01';
  const den = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('den') || '') ? url.searchParams.get('den') : '2999-12-31';
  const vt = q(`SELECT v.*,
    COALESCE(SUM(CASE WHEN d.loai='nhap' THEN d.sl WHEN d.loai='dc' THEN d.sl ELSE -d.sl END),0) AS ton,
    COALESCE(SUM(CASE WHEN d.loai='nhap' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS nhap,
    COALESCE(SUM(CASE WHEN d.loai='ban' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS ban,
    COALESCE(SUM(CASE WHEN d.loai='dung' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS dung,
    COALESCE(SUM(CASE WHEN d.loai='dc' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS dc,
    MAX(CASE WHEN d.nguon='kiem_ke' THEN d.luc END) AS kiem_ke_luc
    FROM kho_vt v LEFT JOIN kho_dong d ON d.vt_id=v.id AND d.huy=0 GROUP BY v.id ORDER BY v.nhom, v.ten`, tu, den, tu, den, tu, den, tu, den);
  const cho = q1('SELECT COUNT(DISTINCT ten_chuan) n, COUNT(*) d FROM kho_dong WHERE vt_id IS NULL AND huy=0');
  const can = q1("SELECT COUNT(*) n FROM kho_tin WHERE trang_thai='can_nhap'").n;
  return {vt, cho_ghep: cho.n, cho_dong: cho.d, can_nhap: can, cho_xuat: q1("SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_xuat'").n, tu, den};
});
R('GET', '/api/kho/vt/:id', ({req, params}) => {
  CHU(req);
  const v = q1('SELECT * FROM kho_vt WHERE id=?', Number(params.id)); if (!v) throw new Loi(404, 'Không có vật tư này');
  return {vt: v, ten_khac: q('SELECT ten_chuan FROM kho_ten WHERE vt_id=?', v.id).map(x => x.ten_chuan),
    dong: q('SELECT id,khoa,luc,ngay,loai,sl,ma_kh,nguoi,ghi_chu,nguon,huy,huy_ly_do,ten_goc FROM kho_dong WHERE vt_id=? ORDER BY luc DESC, id DESC LIMIT 500', v.id)};
});
// Thêm / sửa vật tư
R('POST', '/api/kho/vt', ({req, body}) => {
  const p = CHU(req);
  const ten = str(body.ten, 80)?.trim(); if (!ten) throw new Loi(400, 'Thiếu tên vật tư');
  const dvt = str(body.dvt, 20), nhom = str(body.nhom, 40), toi = Math.max(0, Number(body.toi_thieu) || 0), an = body.an ? 1 : 0;
  const trung = q1('SELECT id FROM kho_vt WHERE ten=?', ten);
  let id = Number(body.id) || 0;
  if (trung && trung.id !== id) throw new Loi(409, 'Đã có vật tư tên này');
  if (id) { if (!run('UPDATE kho_vt SET ten=?,dvt=?,nhom=?,toi_thieu=?,an=? WHERE id=?', ten, dvt, nhom, toi, an, id).changes) throw new Loi(404, 'Không có vật tư này'); }
  else id = Number(run('INSERT INTO kho_vt(ten,dvt,nhom,toi_thieu,an,tao_luc) VALUES(?,?,?,?,?,?)', ten, dvt, nhom, toi, an, now()).lastInsertRowid);
  const tc = chuanTenVt(ten);
  if (!q1('SELECT 1 FROM kho_ten WHERE ten_chuan=?', tc)) { run('INSERT INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', tc, id); run('UPDATE kho_dong SET vt_id=? WHERE vt_id IS NULL AND ten_chuan=?', id, tc); }
  audit(req, p.u.id, 'kho_vt', `${id} ${ten}`);
  return {id};
});
// Tên lạ nhân viên gõ, chưa biết là vật tư nào
R('GET', '/api/kho/cho', ({req}) => {
  CHU(req);
  return {ds: q(`SELECT ten_chuan, MAX(ten_goc) ten_goc, COUNT(*) so_lan, SUM(CASE WHEN loai='nhap' THEN sl ELSE 0 END) nhap, SUM(CASE WHEN loai!='nhap' THEN sl ELSE 0 END) xuat, MAX(luc) cuoi
    FROM kho_dong WHERE vt_id IS NULL AND huy=0 GROUP BY ten_chuan ORDER BY so_lan DESC, cuoi DESC LIMIT 300`)};
});
// Ghép tên lạ vào 1 vật tư (bot nhớ, lần sau tự hiểu), hoặc bỏ (không phải vật tư)
R('POST', '/api/kho/ghep', ({req, body}) => {
  const p = CHU(req);
  const tc = str(body.ten_chuan, 80); if (!tc) throw new Loi(400, 'Thiếu tên');
  if (body.bo) {
    const n = run("UPDATE kho_dong SET huy=1, huy_ly_do='Không phải vật tư' WHERE vt_id IS NULL AND huy=0 AND ten_chuan=?", tc).changes;
    audit(req, p.u.id, 'kho_bo_ten', `${tc} ${n}`); return {so_dong: n};
  }
  const id = Number(body.vt_id); if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id)) throw new Loi(404, 'Không có vật tư này');
  run('INSERT INTO kho_ten(ten_chuan,vt_id) VALUES(?,?) ON CONFLICT(ten_chuan) DO UPDATE SET vt_id=excluded.vt_id', tc, id);
  const n = run('UPDATE kho_dong SET vt_id=? WHERE vt_id IS NULL AND ten_chuan=?', id, tc).changes;
  audit(req, p.u.id, 'kho_ghep', `${tc} -> ${id} (${n})`);
  return {so_dong: n};
});
// Lập phiếu tay (nhập / xuất bán / xuất dùng). khoa: phiếu cho 1 tin ảnh trong nhóm
R('POST', '/api/kho/phieu', ({req, body}) => {
  const p = CHU(req);
  const loai = String(body.loai || ''); if (!LOAI_KHO.includes(loai)) throw new Loi(400, 'Loại phiếu không hợp lệ');
  const ds = (Array.isArray(body.dong) ? body.dong : []).slice(0, 100).map(d => ({vt: Number(d.vt_id), sl: soLuong(d.sl)}));
  if (!ds.length) throw new Loi(400, 'Phiếu chưa có dòng nào');
  for (const d of ds) if (!q1('SELECT 1 FROM kho_vt WHERE id=?', d.vt)) throw new Loi(400, 'Có vật tư không tồn tại');
  const khoa = str(body.khoa, 60), tin = khoa ? q1('SELECT * FROM kho_tin WHERE khoa=?', khoa) : null;
  if (khoa && !tin) throw new Loi(404, 'Không thấy tin này');
  const luc = tin?.luc || (/^\d{4}-\d{2}-\d{2}$/.test(body.ngay || '') && body.ngay !== ngayVN() ? Date.parse(body.ngay + 'T12:00:00+07:00') : now());
  const ma = str(body.ma_kh, 20) ? chuanMa(body.ma_kh) || str(body.ma_kh, 20) : tin?.ma_kh || null;
  const ghi = str(body.ghi_chu, 300), nguoi = tin?.nguoi || p.u.ten_hien || p.u.username;
  db.exec('BEGIN');
  try {
    for (const d of ds) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,tao_boi) VALUES(?,?,?,?,?,?,?,?,?,'tay',?)`, khoa, luc, ngayVN(luc), loai, d.vt, d.sl, ma, nguoi, ghi, p.u.id);
    if (tin) run("UPDATE kho_tin SET trang_thai='ok' WHERE khoa=?", khoa);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_phieu', `${loai} ${ds.length} dòng${khoa ? ' tin ' + khoa : ''}`);
  return {so_dong: ds.length};
});
// Không xoá dòng: chỉ huỷ, bắt buộc ghi lý do, vẫn hiện trong lịch sử
R('POST', '/api/kho/huy', ({req, body}) => {
  const p = CHU(req);
  const ly = str(body.ly_do, 200)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
  const id = Number(body.id);
  if (!run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE id=? AND huy=0', ly, id).changes) throw new Loi(404, 'Không có dòng này');
  audit(req, p.u.id, 'kho_huy', `${id} ${ly}`);
  return {ok: true};
});
// Kiểm kê: nhập số đếm thực tế, app ghi dòng điều chỉnh = thực tế - tồn trên sổ
R('POST', '/api/kho/kiem-ke', ({req, body}) => {
  const p = CHU(req);
  const ds = (Array.isArray(body.dong) ? body.dong : []).slice(0, 500);
  const luc = now(), out = [];
  db.exec('BEGIN');
  try {
    for (const d of ds) {
      const id = Number(d.vt_id), thuc = Number(String(d.thuc_te ?? '').replace(',', '.'));
      if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id) || !Number.isFinite(thuc) || thuc < 0 || String(d.thuc_te ?? '').trim() === '') continue;
      const ton = q1("SELECT COALESCE(SUM(CASE WHEN loai IN ('nhap','dc') THEN sl ELSE -sl END),0) t FROM kho_dong WHERE vt_id=? AND huy=0", id).t;
      const lech = Math.round((thuc - ton) * 100) / 100;
      run(`INSERT INTO kho_dong(luc,ngay,loai,vt_id,sl,nguoi,ghi_chu,nguon,tao_boi) VALUES(?,?,'dc',?,?,?,?,'kiem_ke',?)`, luc, ngayVN(luc), id, lech, p.u.ten_hien || p.u.username, `Kiểm kê: sổ ${ton}, thực tế ${thuc}`, p.u.id);
      out.push({vt_id: id, so: ton, thuc_te: thuc, lech});
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_kiem_ke', `${out.length} vật tư, lệch ${out.filter(x => x.lech).length}`);
  return {ds: out};
});
// ---------- phiếu đề xuất xuất kho (nhân viên tích online) ----------
// Lập phiếu: kho, lễ tân, bác sĩ, chủ. Xác nhận xuất: kho, chủ. Gửi là trừ tồn ngay; kho xuất khác số thì sửa lúc bấm Đã xuất
const LAP_PHIEU = ['chu', 'kho', 'letan', 'bacsi'], XUAT_PHIEU = ['chu', 'kho'];
const tenNguoi = u => u.ten_hien || u.username;
const vtDs = () => q('SELECT id, ten, dvt, nhom FROM kho_vt WHERE an=0 ORDER BY nhom, ten');
R('GET', '/api/kho/mau', ({req}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const ten = new Map(q('SELECT id, ten, dvt FROM kho_vt').map(v => [v.id, v]));
  const mau = q(`SELECT * FROM kho_mau ${p.u.role === 'chu' ? '' : 'WHERE an=0'} ORDER BY an, ten`).map(m => ({...m,
    ds: JSON.parse(m.ds).filter(x => ten.has(x.vt_id)).map(x => ({...x, ten: ten.get(x.vt_id).ten, dvt: ten.get(x.vt_id).dvt}))}));
  return {mau, vt: vtDs(), xuat: XUAT_PHIEU.includes(p.u.role)};
});
R('POST', '/api/kho/mau', ({req, body}) => {
  const p = CHU(req);
  const ten = str(body.ten, 80)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên mẫu phiếu');
  const loai = ['ban', 'dung'].includes(body.loai) ? body.loai : 'dung';
  const ds = []; const thay = new Set();
  for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 150)) {
    const id = Number(x.vt_id); if (thay.has(id) || !q1('SELECT 1 FROM kho_vt WHERE id=?', id)) continue;
    thay.add(id); const sl = Number(String(x.sl ?? '').replace(',', '.')); ds.push({vt_id: id, sl: Number.isFinite(sl) && sl > 0 ? sl : null});
  }
  if (!ds.length) throw new Loi(400, 'Mẫu phải có ít nhất 1 vật tư');
  let id = Number(body.id) || null;
  if (id) { if (!run('UPDATE kho_mau SET ten=?, loai=?, ds=?, an=? WHERE id=?', ten, loai, JSON.stringify(ds), body.an ? 1 : 0, id).changes) throw new Loi(404, 'Không có mẫu này'); }
  else id = Number(run('INSERT INTO kho_mau(ten,loai,ds,an,tao_luc) VALUES(?,?,?,0,?)', ten, loai, JSON.stringify(ds), now()).lastInsertRowid);
  audit(req, p.u.id, 'kho_mau', `${id} ${ten} ${ds.length} món`);
  return {id};
});
function taoPhieuKho(req, body, nguoi, uid, nguon_ghi) {
  const mau = body.mau_id ? q1('SELECT * FROM kho_mau WHERE id=?', Number(body.mau_id)) : null;
  const loai = mau?.loai || (['ban', 'dung'].includes(body.loai) ? body.loai : 'dung');
  const gop = new Map();
  for (const d of (Array.isArray(body.dong) ? body.dong : []).slice(0, 150)) {
    const vt = Number(d.vt_id), sl = Number(String(d.sl ?? '').replace(',', '.'));
    if (!Number.isFinite(sl) || sl <= 0) continue;
    if (sl > 100000) throw new Loi(400, 'Số lượng quá lớn');
    if (!q1('SELECT 1 FROM kho_vt WHERE id=? AND an=0', vt)) throw new Loi(400, 'Có vật tư không tồn tại');
    gop.set(vt, (gop.get(vt) || 0) + sl);
  }
  if (!gop.size) throw new Loi(400, 'Chưa điền số lượng món nào');
  const ma = str(body.ma_kh, 20) ? chuanMa(body.ma_kh) || str(body.ma_kh, 20) : null;
  const ghi = str(body.ghi_chu, 300), luc = now(), ngay = ngayVN(luc);
  db.exec('BEGIN');
  try {
    const stt = q1('SELECT COUNT(*) n FROM kho_phieu WHERE ngay=?', ngay).n + 1;
    const so = `PX${ngay.slice(2).replace(/-/g, '')}-${String(stt).padStart(3, '0')}`;
    const id = Number(run(`INSERT INTO kho_phieu(so,luc,ngay,mau_id,mau_ten,loai,ma_kh,ghi_chu,nguoi_lap,lap_boi,trang_thai) VALUES(?,?,?,?,?,?,?,?,?,?,'cho_xuat')`,
      so, luc, ngay, mau?.id || null, mau?.ten || null, loai, ma, ghi, nguoi, uid).lastInsertRowid);
    for (const [vt, sl] of gop) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,tao_boi) VALUES(?,?,?,?,?,?,?,?,?,'phieu',?)`, 'pk:' + id, luc, ngay, loai, vt, sl, ma, nguoi, so, uid);
    db.exec('COMMIT');
    audit(req, uid, 'kho_de_xuat', `${so} ${gop.size} món${nguon_ghi ? ' ' + nguon_ghi : ''}`);
    return {id, so, mon: gop.size};
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
R('POST', '/api/kho/de-xuat', ({req, body}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const {id, so} = taoPhieuKho(req, body, tenNguoi(p.u), p.u.id);
  return {id, so};
});
// ---------- link phiếu kho kiểu Google Form: nhân viên mở link là điền, không cần tài khoản ----------
// Link chỉ lập được phiếu (không xem tồn, không xem phiếu người khác). Chủ thu hồi bất cứ lúc nào.
const pkGui = new Map(); // giới hạn gửi theo IP: 30 phiếu / giờ
function pkLink(token) {
  const l = /^[A-Za-z0-9_-]{20,64}$/.test(String(token)) ? q1('SELECT * FROM kho_link WHERE token=?', String(token)) : null;
  if (!l || l.thu_hoi) throw new Loi(404, 'Link phiếu không tồn tại hoặc đã bị thu hồi');
  return l;
}
function pkMau(l) {
  const ten = new Map(q('SELECT id, ten, dvt FROM kho_vt WHERE an=0').map(v => [v.id, v]));
  const mau = q(`SELECT id, ten, loai, ds FROM kho_mau WHERE an=0 ${l.mau_id ? 'AND id=' + Number(l.mau_id) : ''} ORDER BY ten`).map(m => ({...m,
    ds: JSON.parse(m.ds).filter(x => ten.has(x.vt_id)).map(x => ({...x, ten: ten.get(x.vt_id).ten, dvt: ten.get(x.vt_id).dvt}))}));
  return mau;
}
R('GET', '/api/pk/:token', ({params}) => {
  const l = pkLink(params.token);
  return {ten: l.ten, mau: pkMau(l), vt: vtDs().map(v => ({id: v.id, ten: v.ten, dvt: v.dvt, nhom: v.nhom}))};
});
R('POST', '/api/pk/:token', ({req, params, body}) => {
  const l = pkLink(params.token), ip = ipOf(req);
  const r = pkGui.get(ip); if (r && now() - r.t < 3600e3 && r.n >= 30) throw new Loi(429, 'Gửi quá nhiều phiếu, thử lại sau');
  if (!r || now() - r.t >= 3600e3) pkGui.set(ip, {n: 1, t: now()}); else r.n++;
  const nguoi = str(body.nguoi_lap, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người lập phiếu');
  if (l.mau_id && Number(body.mau_id) !== l.mau_id) body.mau_id = l.mau_id;
  if (body.mau_id && !q1('SELECT 1 FROM kho_mau WHERE id=? AND an=0', Number(body.mau_id))) throw new Loi(400, 'Mẫu phiếu không còn dùng');
  const kq = taoPhieuKho(req, body, nguoi + ' (link)', null, `qua link "${l.ten}"`);
  run('UPDATE kho_link SET luot=luot+1, gui_cuoi=? WHERE token=?', now(), l.token);
  return {so: kq.so, mon: kq.mon};
});
R('GET', '/api/kho/link', ({req}) => {
  CHU(req);
  return {ds: q('SELECT l.*, m.ten mau_ten FROM kho_link l LEFT JOIN kho_mau m ON m.id=l.mau_id ORDER BY l.thu_hoi, l.tao_luc DESC'), mau: q('SELECT id, ten FROM kho_mau WHERE an=0 ORDER BY ten')};
});
R('POST', '/api/kho/link', ({req, body}) => {
  const p = CHU(req);
  const ten = str(body.ten, 60)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên link (vd Phòng mổ, Lễ tân)');
  const mau = body.mau_id ? Number(body.mau_id) : null;
  if (mau && !q1('SELECT 1 FROM kho_mau WHERE id=?', mau)) throw new Loi(400, 'Không có mẫu này');
  const token = crypto.randomBytes(24).toString('base64url');
  run('INSERT INTO kho_link(token,ten,mau_id,tao_luc) VALUES(?,?,?,?)', token, ten, mau, now());
  audit(req, p.u.id, 'kho_link_tao', ten);
  return {token};
});
R('POST', '/api/kho/link/thu-hoi', ({req, body}) => {
  const p = CHU(req);
  if (!run('UPDATE kho_link SET thu_hoi=1 WHERE token=?', String(body.token || '')).changes) throw new Loi(404, 'Không có link này');
  audit(req, p.u.id, 'kho_link_thu_hoi', '');
  return {ok: true};
});
const phieuDong = db.prepare(`SELECT d.id, d.vt_id, d.sl, d.huy, d.huy_ly_do, v.ten, v.dvt FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? ORDER BY d.huy, d.id`);
R('GET', '/api/kho/de-xuat', ({req, url}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const tt = url.searchParams.get('trang_thai'), truoc = Number(url.searchParams.get('truoc')) || now() + 864e5;
  const n = Math.min(100, Math.max(1, Number(url.searchParams.get('n')) || 30));
  const dk = ['luc<?'], th = [truoc];
  if (['cho_xuat', 'da_xuat', 'huy'].includes(tt)) { dk.push('trang_thai=?'); th.push(tt); }
  if (!XUAT_PHIEU.includes(p.u.role)) { dk.push('lap_boi=?'); th.push(p.u.id); }
  const rows = q(`SELECT * FROM kho_phieu WHERE ${dk.join(' AND ')} ORDER BY luc DESC LIMIT ?`, ...th, n);
  const cho = q1(`SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_xuat'${XUAT_PHIEU.includes(p.u.role) ? '' : ' AND lap_boi=' + Number(p.u.id)}`).n;
  return {cho_xuat: cho, ds: rows.map(r => ({...r, dong: phieuDong.all('pk:' + r.id)}))};
});
// Kho bấm Đã xuất. Món nào xuất khác số đề xuất: huỷ dòng cũ (ghi lý do) và ghi dòng mới đúng số thực xuất
R('POST', '/api/kho/de-xuat/xuat', ({req, body}) => {
  const p = canDangNhap(req, {roles: XUAT_PHIEU});
  const ph = q1('SELECT * FROM kho_phieu WHERE id=?', Number(body.id)); if (!ph) throw new Loi(404, 'Không có phiếu này');
  if (ph.trang_thai !== 'cho_xuat') throw new Loi(409, 'Phiếu này đã ' + (ph.trang_thai === 'huy' ? 'huỷ' : 'xuất') + ' rồi');
  const sua = new Map((Array.isArray(body.dong) ? body.dong : []).map(d => [Number(d.id), Number(String(d.sl ?? '').replace(',', '.'))]));
  const luc = now(), nguoi = tenNguoi(p.u); let doi = 0;
  db.exec('BEGIN');
  try {
    for (const d of q("SELECT * FROM kho_dong WHERE khoa=? AND huy=0", 'pk:' + ph.id)) {
      if (!sua.has(d.id)) continue;
      const sl = sua.get(d.id);
      if (!Number.isFinite(sl) || sl < 0 || sl > 100000) throw new Loi(400, 'Số lượng không hợp lệ');
      if (sl === d.sl) continue;
      run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE id=?', `Kho xuất ${sl} thay vì ${d.sl}`, d.id); doi++;
      if (sl > 0) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,tao_boi) VALUES(?,?,?,?,?,?,?,?,?,'phieu',?)`, d.khoa, d.luc, d.ngay, d.loai, d.vt_id, sl, d.ma_kh, d.nguoi, `${ph.so} (kho sửa số)`, p.u.id);
    }
    run("UPDATE kho_phieu SET trang_thai='da_xuat', xuat_luc=?, nguoi_xuat=? WHERE id=?", luc, nguoi, ph.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_xuat', `${ph.so} sửa ${doi} món`);
  return {ok: true, doi};
});
// Huỷ cả phiếu: chủ huỷ bất cứ lúc nào; người lập tự huỷ khi kho chưa xuất. Tồn được cộng lại
R('POST', '/api/kho/de-xuat/huy', ({req, body}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const ph = q1('SELECT * FROM kho_phieu WHERE id=?', Number(body.id)); if (!ph) throw new Loi(404, 'Không có phiếu này');
  if (ph.trang_thai === 'huy') throw new Loi(409, 'Phiếu đã huỷ rồi');
  if (p.u.role !== 'chu' && !(ph.lap_boi === p.u.id && ph.trang_thai === 'cho_xuat')) throw new Loi(403, 'Chỉ người lập huỷ được, và chỉ khi kho chưa xuất');
  const ly = str(body.ly_do, 200)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
  db.exec('BEGIN');
  try {
    run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE khoa=? AND huy=0', 'Huỷ phiếu: ' + ly, 'pk:' + ph.id);
    run("UPDATE kho_phieu SET trang_thai='huy', huy_ly_do=? WHERE id=?", `${ly} (${tenNguoi(p.u)})`, ph.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_huy_phieu', `${ph.so} ${ly}`);
  return {ok: true};
});
// Tin trong nhóm kho (kiểu Telegram), kèm các dòng tách được. trang_thai=can_nhap: tin ảnh chưa có số
R('GET', '/api/kho/tin', ({req, url}) => {
  CHU(req);
  const truoc = Number(url.searchParams.get('truoc')) || now() + 864e5, n = Math.min(100, Math.max(1, Number(url.searchParams.get('n')) || 20));
  const tt = url.searchParams.get('trang_thai');
  const rows = tt ? q('SELECT * FROM kho_tin WHERE trang_thai=? AND luc<? ORDER BY luc DESC LIMIT ?', tt, truoc, n) : q('SELECT * FROM kho_tin WHERE luc<? ORDER BY luc DESC LIMIT ?', truoc, n);
  const anh = db.prepare('SELECT id FROM kho_tin_anh WHERE khoa=?'), dong = db.prepare('SELECT d.id,d.loai,d.sl,d.ten_goc,d.vt_id,d.nguon,d.huy,d.huy_ly_do,v.ten,v.dvt FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? ORDER BY d.id');
  return {muc: rows.map(r => ({...r, env: JSON.parse(r.env), anh: anh.all(r.khoa).map(x => x.id), dong: dong.all(r.khoa)}))};
});
R('POST', '/api/kho/tin/bo', ({req, body}) => {
  const p = CHU(req);
  const k = str(body.khoa, 60);
  if (!run(body.lai ? "UPDATE kho_tin SET trang_thai='can_nhap' WHERE khoa=?" : "UPDATE kho_tin SET trang_thai='bo' WHERE khoa=?", k).changes) throw new Loi(404, 'Không thấy tin này');
  audit(req, p.u.id, 'kho_tin_bo', k); return {ok: true};
});

// ---------- chủ ----------
// Tele xem tiền khách của mình (theo tên tele trên CRM). Chủ xem được của mọi tele qua ?tele=
R('GET', '/api/tele/tien', ({req, url}) => {
  const p = canDangNhap(req, {roles: ['tele', 'chu']});
  const tele = p.u.role === 'chu' ? url.searchParams.get('tele') : p.u.tele_crm;
  if (!tele) throw new Loi(400, 'Tài khoản chưa gắn tên tele trên CRM, báo chủ');
  const {tu, den} = khoangNgay(url);
  const rows = q(`SELECT t.ngay,t.ma_kh,t.so_tien,t.dich_vu FROM tien_tele t JOIN records r ON r.id=t.record_id
    WHERE t.tele=? AND t.ngay BETWEEN ? AND ? AND r.thay_boi IS NULL ORDER BY t.ngay DESC, t.record_id DESC`, tele, tu, den);
  return {tele, tu, den, tong: rows.reduce((a, r) => a + r.so_tien, 0), so_khach: new Set(rows.map(r => r.ma_kh)).size, rows};
});

const CHU = req => canDangNhap(req, {roles: ['chu']});
// Quản lý: chỉ tra cứu, xem, xuất hồ sơ; không ghép, không nạp, không quản nhân sự
const XEM = req => canDangNhap(req, {roles: ['chu', 'quanly']});
function khoangNgay(url) {
  const tu = url.searchParams.get('tu') || ngayVN(now() - 30 * 86400e3), den = url.searchParams.get('den') || ngayVN();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tu) || !/^\d{4}-\d{2}-\d{2}$/.test(den)) throw new Loi(400, 'Ngày dạng YYYY-MM-DD');
  // biên rộng 1 ngày mỗi phía rồi lọc lại theo ngày VN
  return {tu, den, a: Date.parse(tu) - 86400e3, b: Date.parse(den) + 2 * 86400e3};
}
R('GET', '/api/chu/phieu', ({req, url}) => {
  const pq = XEM(req);
  const {tu, den, a, b} = khoangNgay(url);
  if (pq.u.role !== 'chu') audit(req, pq.u.id, 'xem_ds_khach', `${tu}..${den}`);
  let rows = q('SELECT r.id,r.ma_phieu,r.loai,r.luc,r.env,r.env_phu,r.sua_cho,r.thay_boi,r.fp,r.ma_kh_tra,r.tong,u.ten_hien,u.username,u.role FROM records r JOIN users u ON u.id=r.user_id WHERE r.luc BETWEEN ? AND ? ORDER BY r.luc', a, b)
    .filter(r => { const d = ngayVN(r.luc); return d >= tu && d <= den; });
  // gan=N: chỉ trả phiếu của N khách có cập nhật gần nhất (máy chủ chỉ biết mã băm, không đọc nội dung) để máy chủ nhẹ giải mã
  const gan = Math.min(500, Number(url.searchParams.get('gan')) || 0);
  if (gan > 0) {
    // Bản sửa (kế toán đẩy lại dòng cũ) giữ thời điểm của bản gốc, để khách không nhảy lên "vừa cập nhật" mỗi lượt đẩy
    // Danh sách khách và ngày đến chỉ lấy từ tin nhóm Telegram; sheet kế toán chỉ cập nhật tiền, không đưa khách vào danh sách
    const lucGoc = new Map(q('SELECT id,luc,sua_cho FROM records WHERE sua_cho IS NOT NULL OR id IN (SELECT sua_cho FROM records WHERE sua_cho IS NOT NULL)').map(x => [x.id, x]));
    const goc = x => { let c = x, i = 0; while (c.sua_cho && lucGoc.has(c.sua_cho) && i++ < 50) c = lucGoc.get(c.sua_cho); return c.luc; };
    for (const x of rows) {
      x.luc_goc = goc(x);
      let t = {}; try { t = JSON.parse(x.tong || '{}'); } catch {}
      // Tin nhóm ghép muộn (vd tin 18/12 hôm nay mới ghép được) vẫn tính theo ngày gửi tin, không theo lúc ghép
      x.den = /^\d{4}-\d{2}-\d{2}$/.test(t.ngay || '') && (x.loai === 'thu_tien' || t.ngay < ngayVN(x.luc_goc)) ? t.ngay : ngayVN(x.luc_goc);
      x.gioOk = x.den === ngayVN(x.luc_goc);
      x.ghiAm = !!(t.nhom && NHOM_GHI_AM.includes(t.nhom));
      x.tkTin = !!(t.nhom && NHOM_TAI_KHAM.includes(t.nhom));
      // Tele bàn giao từ 19h: tính cho ngày hôm sau (ngày khách đến)
      if (x.loai === 'giay_to' && t.nhom && NHOM_TELE_BG.includes(t.nhom) && t.luc_tin && new Date(t.luc_tin + 7 * 3600e3).getUTCHours() >= 19) {
        x.den = ngayVN(Date.parse(ngayVN(t.luc_tin) + 'T12:00:00+07:00') + 864e5); x.gioOk = false; }
    }
    const kh = new Map();
    // Ghi âm không tính là khách phát sinh (vẫn nằm trong lịch sử khách, tra mã là thấy)
    for (const x of rows) if (!x.thay_boi && x.loai !== 'thu_tien' && !x.ghiAm) {
      const k = kh.get(x.ma_kh_tra) || {den: '', gio: null, luc: 0};
      if (x.den > k.den) { k.den = x.den; k.gio = null; }
      if (x.den === k.den && x.gioOk && x.luc_goc > (k.gio || 0)) k.gio = x.luc_goc;
      k.luc = Math.max(k.luc, x.luc_goc); kh.set(x.ma_kh_tra, k);
    }
    // Tái khám (từ 22/12): kế toán đã ghi doanh thu (không tính cọc) cho khách ở một ngày trước ngày phát sinh đang hiện
    const daThu = new Map();
    for (const r of q("SELECT ma_kh_tra,tong FROM records WHERE loai='thu_tien' AND thay_boi IS NULL")) {
      let t = {}; try { t = JSON.parse(r.tong || '{}'); } catch {}
      if (Number(t.so_tien) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.ngay || '')) { const o = daThu.get(r.ma_kh_tra); if (!o || t.ngay < o) daThu.set(r.ma_kh_tra, t.ngay); }
    }
    for (const [k, v] of kh) { const d = daThu.get(k); if (v.den >= '2026-12-22' && d && d < v.den) v.taiKham = true; }
    for (const x of rows) if (x.tkTin && !x.thay_boi) { const v = kh.get(x.ma_kh_tra); if (v && v.den === x.den) v.taiKham = true; }
    const thuTu = (m, n) => (m.den < n.den ? 1 : m.den > n.den ? -1 : (n.gio || n.luc) - (m.gio || m.luc));
    const chon = new Set([...kh].sort((m, n) => thuTu(m[1], n[1])).slice(0, gan).map(e => e[0]));
    rows = rows.filter(x => !x.thay_boi && chon.has(x.ma_kh_tra));
    // tom=1: mỗi khách trả 1 phiếu đại diện (ưu tiên khoản thu kế toán vì có họ tên) kèm số mục (n) và ngày đến
    if (url.searchParams.get('tom') === '1') {
      const dem = new Map(), dd = new Map(), uu = x => (x.loai === 'thu_tien' ? 0 : 1e15) + x.luc_goc;
      for (const x of rows) { dem.set(x.ma_kh_tra, (dem.get(x.ma_kh_tra) || 0) + 1); if (!dd.has(x.ma_kh_tra) || uu(dd.get(x.ma_kh_tra)) <= uu(x)) dd.set(x.ma_kh_tra, x); }
      rows = [...dd.values()].map(x => { const k = kh.get(x.ma_kh_tra); return {...x, luc: k.gio || k.luc, ngay_den: k.den, gio_den: k.gio, n: dem.get(x.ma_kh_tra), tai_kham: !!k.taiKham}; })
        .sort((m, n) => thuTu(kh.get(m.ma_kh_tra), kh.get(n.ma_kh_tra)));
    }
  }
  for (const x of rows) { delete x.ma_kh_tra; delete x.luc_goc; delete x.den; delete x.tong; delete x.gioOk; delete x.ghiAm; delete x.tkTin; }
  const theo = new Map();
  for (const x of q(`SELECT id,record_id FROM anh WHERE record_id IN (${rows.map(r => r.id).join(',') || 0})`)) { const l = theo.get(x.record_id); l ? l.push(x.id) : theo.set(x.record_id, [x.id]); }
  return {phieu: rows.map(r => ({...r, env: JSON.parse(r.env), env_phu: r.env_phu ? JSON.parse(r.env_phu) : null, anh: theo.get(r.id) || []}))};
});
function tinhTong(tu, den, a, b) {
  const rows = q('SELECT luc,tong FROM records WHERE thay_boi IS NULL AND luc BETWEEN ? AND ?', a, b);
  const theo = {}, tong = {lich_hen: 0, khach_den: 0, thu_tien: 0, dieu_tri: 0, doanh_thu: 0};
  for (const r of rows) {
    const t = JSON.parse(r.tong);
    if (t.ngay < tu || t.ngay > den || !(t.loai in tong)) continue;
    tong[t.loai]++;
    if (t.loai === 'thu_tien') tong.doanh_thu += t.so_tien || 0;
    const k = [t.ngay, t.tele || '(chưa rõ)', t.dich_vu || '(chưa rõ)'].join('|');
    const o = theo[k] ||= {ngay: t.ngay, tele: t.tele || '(chưa rõ)', dich_vu: t.dich_vu || '(chưa rõ)', lich_hen: 0, khach_den: 0, thu_tien: 0, dieu_tri: 0, doanh_thu: 0};
    o[t.loai]++;
    if (t.loai === 'thu_tien') o.doanh_thu += t.so_tien || 0;
  }
  // Lịch hẹn theo NGÀY HẸN (để biết hôm nào bao nhiêu khách hẹn đến)
  const hen = {};
  for (const r of q("SELECT tong FROM records WHERE thay_boi IS NULL AND loai='lich_hen'")) {
    const t = JSON.parse(r.tong);
    if (t.ngay_hen && t.ngay_hen >= tu && t.ngay_hen <= den) hen[t.ngay_hen] = (hen[t.ngay_hen] || 0) + 1;
  }
  return {tu, den, tong, chi_tiet: Object.values(theo).sort((x, y) => x.ngay.localeCompare(y.ngay)), hen_theo_ngay_hen: hen};
}
R('GET', '/api/chu/tong', ({req, url}) => { CHU(req); const k = khoangNgay(url); return tinhTong(k.tu, k.den, k.a, k.b); });
R('GET', '/api/chu/tra-log', ({req}) => {
  CHU(req);
  return {log: q('SELECT t.luc,t.ma_kh,t.so_phieu,t.vuot,u.ten_hien,u.username FROM tra_log t JOIN users u ON u.id=t.user_id ORDER BY t.id DESC LIMIT 500')};
});
R('GET', '/api/chu/nhat-ky', ({req}) => {
  CHU(req);
  return {log: q('SELECT a.luc,a.ip,a.hanh_dong,a.chi_tiet,u.username FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 500')};
});
R('GET', '/api/chu/users', ({req}) => {
  CHU(req);
  return {users: q('SELECT id,username,role,ten_hien,tele_crm,must_change,active,locked_until,(totp_secret IS NOT NULL) AS co_totp,tao_luc FROM users WHERE role<>? ORDER BY role,username', 'javis')};
});
R('POST', '/api/chu/users', ({req, body}) => {
  const p = CHU(req);
  const username = String(body.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Loi(400, 'Tên đăng nhập 3-32 ký tự a-z 0-9 . _ -');
  if (!ROLES.includes(body.role) || body.role === 'chu') throw new Loi(400, 'Vai trò không hợp lệ');
  if (q1('SELECT 1 FROM users WHERE username=?', username)) throw new Loi(409, 'Tên đăng nhập đã có');
  if (CO_BOC.has(body.role) && !body.boc) throw new Loi(400, 'Thiếu khoá bọc sẵn cho vai trò này');
  const mk = datMatKhau(body.auth);
  db.exec('BEGIN');
  try {
    const r = run('INSERT INTO users(username,role,ten_hien,tele_crm,csalt,auth_salt,auth_hash,must_change,tao_luc) VALUES(?,?,?,?,?,?,?,1,?)',
      username, body.role, str(body.ten_hien, 60), str(body.tele_crm, 60), String(body.csalt), mk.auth_salt, mk.auth_hash, now());
    if (CO_BOC.has(body.role)) run('INSERT INTO user_keys(user_id,boc) VALUES(?,?)', r.lastInsertRowid, JSON.stringify(body.boc));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'tao_user', username + ' ' + body.role);
  return {ok: true};
});
R('POST', '/api/chu/users/:id', ({req, body, params}) => {
  const p = CHU(req);
  const u = q1('SELECT * FROM users WHERE id=?', +params.id);
  if (!u || u.role === 'chu' || u.role === 'javis') throw new Loi(404, 'Không có nhân sự này');
  if ('ten_hien' in body) run('UPDATE users SET ten_hien=? WHERE id=?', str(body.ten_hien, 60), u.id);
  if ('tele_crm' in body) run('UPDATE users SET tele_crm=? WHERE id=?', str(body.tele_crm, 60), u.id);
  if ('active' in body) { run('UPDATE users SET active=? WHERE id=?', body.active ? 1 : 0, u.id); if (!body.active) xoaPhienCuaUser(u.id); }
  if (body.mo_khoa) run('UPDATE users SET fail_count=0, locked_until=0 WHERE id=?', u.id);
  audit(req, p.u.id, 'sua_user', u.username + ' ' + Object.keys(body).join(','));
  return {ok: true};
});
R('POST', '/api/chu/users/:id/dat-lai', ({req, body, params}) => {
  const p = CHU(req);
  const u = q1('SELECT * FROM users WHERE id=?', +params.id);
  if (!u || u.role === 'chu' || u.role === 'javis') throw new Loi(404, 'Không có nhân sự này');
  if (CO_BOC.has(u.role) && !body.boc) throw new Loi(400, 'Thiếu khoá bọc lại');
  const mk = datMatKhau(body.auth);
  run('UPDATE users SET csalt=?, auth_salt=?, auth_hash=?, must_change=1, fail_count=0, locked_until=0, totp_secret=CASE WHEN ? THEN NULL ELSE totp_secret END, totp_pending=NULL WHERE id=?',
    String(body.csalt), mk.auth_salt, mk.auth_hash, body.xoa_totp ? 1 : 0, u.id);
  if (body.xoa_totp) { run('DELETE FROM passkeys WHERE user_id=?', u.id); run('DELETE FROM thiet_bi WHERE user_id=?', u.id); }
  if (CO_BOC.has(u.role)) run('INSERT OR REPLACE INTO user_keys(user_id,boc) VALUES(?,?)', u.id, JSON.stringify(body.boc));
  xoaPhienCuaUser(u.id);
  audit(req, p.u.id, 'dat_lai_mk', u.username + (body.xoa_totp ? ' +xoa otp' : ''));
  return {ok: true};
});

// Chủ cấp mã đăng nhập 1 lần cho quản lý (mở 1 máy mới, hạn 30 phút) và quản các máy đã duyệt
R('POST', '/api/chu/users/:id/ma-dang-nhap', ({req, params}) => {
  const p = CHU(req);
  const u = q1('SELECT * FROM users WHERE id=?', +params.id);
  if (!u || !MAY_DUYET.has(u.role)) throw new Loi(404, 'Chỉ cấp mã cho tài khoản Quản lý');
  const ma = String(crypto.randomInt(0, 1e8)).padStart(8, '0'), het = now() + 30 * 60e3;
  run('INSERT OR REPLACE INTO ma_cap(user_id,ma_hash,het_han) VALUES(?,?,?)', u.id, sha('mc:' + ma), het);
  audit(req, p.u.id, 'cap_ma_dang_nhap', u.username);
  return {ma, het_han: het};
});
R('GET', '/api/chu/users/:id/thiet-bi', ({req, params}) => {
  CHU(req);
  return {ds: q('SELECT id,ten,tao_luc,dung_luc FROM thiet_bi WHERE user_id=? ORDER BY tao_luc', +params.id)};
});
R('POST', '/api/chu/users/:id/thiet-bi/xoa', ({req, params, body}) => {
  const p = CHU(req);
  const n = run('DELETE FROM thiet_bi WHERE user_id=? AND id=?', +params.id, +body.id).changes;
  if (!n) throw new Loi(404, 'Không có máy này');
  xoaPhienCuaUser(+params.id);
  audit(req, p.u.id, 'xoa_may', String(params.id));
  return {ok: true};
});

// ---------- khôi phục mật khẩu chủ bằng mã khôi phục ----------
const kpFails = {n: 0, t: 0};
function kiemKp(req, kp_auth) {
  if (kpFails.n >= 5 && now() - kpFails.t < 60 * 60e3) throw new Loi(429, 'Sai mã khôi phục nhiều lần, chờ 1 giờ');
  const h = JSON.parse(keyGet('kp_hash') || 'null');
  if (!h || !kiemMatKhau(h, kp_auth)) {
    kpFails.n = now() - kpFails.t > 60 * 60e3 ? 1 : kpFails.n + 1; kpFails.t = now();
    audit(req, null, 'khoi_phuc_sai'); baoTelegram('Có người nhập sai mã khôi phục tài khoản chủ.');
    throw new Loi(403, 'Mã khôi phục không đúng');
  }
}
R('GET', '/api/khoi-phuc/muoi', () => ({kp_salt: keyGet('kp_salt')}));
R('POST', '/api/khoi-phuc/mo', ({req, body}) => { kiemKp(req, body.kp_auth); return {chu_priv_boc_kp: JSON.parse(keyGet('chu_priv_boc_kp'))}; });
R('POST', '/api/khoi-phuc/dat', ({req, body}) => {
  kiemKp(req, body.kp_auth);
  const chu = q1("SELECT * FROM users WHERE role='chu'");
  const mk = datMatKhau(body.auth);
  run('UPDATE users SET csalt=?, auth_salt=?, auth_hash=?, fail_count=0, locked_until=0 WHERE id=?', String(body.csalt), mk.auth_salt, mk.auth_hash, chu.id);
  keySet('chu_priv_boc', JSON.stringify(body.chu_priv_boc));
  xoaPhienCuaUser(chu.id);
  audit(req, chu.id, 'khoi_phuc_mk');
  baoTelegram('Mật khẩu tài khoản chủ vừa được đặt lại bằng mã khôi phục.');
  return {ok: true};
});

// ---------- Javis: chỉ số tổng ẩn danh + nạp bảng tra mã KH -> tele/dịch vụ ----------
R('GET', '/api/javis/tong', ({req, url}) => { canJavis(req); const k = khoangNgay(url); return tinhTong(k.tu, k.den, k.a, k.b); });
R('POST', '/api/javis/crm', ({req, body}) => {
  canJavis(req);
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 5000) : [];
  const st = db.prepare('INSERT INTO khach_crm(ma_kh,tele,dich_vu,cap_nhat) VALUES(?,?,?,?) ON CONFLICT(ma_kh) DO UPDATE SET tele=excluded.tele, dich_vu=excluded.dich_vu, cap_nhat=excluded.cap_nhat');
  let n = 0;
  db.exec('BEGIN');
  for (const r of rows) { const ma = chuanMa(r.ma_kh); if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) continue; st.run(ma, str(r.tele, 60), str(r.dich_vu, 40), now()); n++; }
  db.exec('COMMIT');
  audit(req, null, 'javis_crm', n + ' dong');
  return {ok: true, n};
});

// ---------- Javis: đẩy tiền từ sheet kế toán (đã niêm phong cho chủ ngay trên máy Javis) ----------
// Javis có khoá CÔNG KHAI của chủ nên khoá được, nhưng KHÔNG mở lại được phiếu nào.
function userJavis() {
  let u = q1("SELECT id FROM users WHERE role='javis'");
  if (!u) {
    const rnd = crypto.randomBytes(16).toString('hex');
    run(`INSERT INTO users(username,role,ten_hien,csalt,auth_salt,auth_hash,must_change,active,tao_luc) VALUES('#javis','javis','Tự động (Javis)',?,?,?,0,0,?)`, rnd, rnd, rnd, now());
    u = q1("SELECT id FROM users WHERE role='javis'");
  }
  return u.id;
}
R('GET', '/api/javis/khoa', ({req}) => {
  canJavis(req);
  const k = keyGet('pub_chu');
  if (!k) throw new Loi(409, 'App chưa cài đặt khoá chủ');
  return {pub_chu: JSON.parse(k)};
});
R('POST', '/api/javis/thu-tien', async ({req, body}) => { canJavis(req); return napThuTien(req, body.rows, 'javis_thu_tien'); });
async function napThuTien(req, rowsIn, tenAudit) {
  const rows = Array.isArray(rowsIn) ? rowsIn : [];
  if (rows.length > 2000) throw new Loi(400, 'Tối đa 2000 dòng mỗi lần');
  const uid = userJavis();
  const kq = {moi: 0, sua: 0, giu: 0, loi: []};
  db.exec('BEGIN');
  try {
    rows.forEach((r, i) => {
      try {
        const ma = chuanMa(r.ma_kh);
        if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) throw new Loi(400, 'mã KH sai');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(r.ngay || '')) throw new Loi(400, 'ngày sai');
        if (typeof r.khoa !== 'string' || !r.khoa || typeof r.dau !== 'string' || !r.dau) throw new Loi(400, 'thiếu khoá dòng');
        const env = kiemEnv(r.env);
        const khoa = hmac('kt:' + r.khoa), dau = hmac('dau:' + r.dau);
        const cu = q1('SELECT * FROM kt_dong WHERE khoa_tra=?', khoa);
        if (cu && cu.dau === dau) {
          if (r.ten && chuanTen(r.ten).length >= 3) run('INSERT INTO ten_khach(khoa_tra,ten_tra,ma_kh,ngay,so_tien) VALUES(?,?,?,?,?) ON CONFLICT(khoa_tra) DO UPDATE SET ten_tra=excluded.ten_tra', khoa, hmac('ten:' + chuanTen(r.ten)), ma, r.ngay, soTien(r.so_tien));
          kq.giu++; return;
        }
        const crm = q1('SELECT tele,dich_vu FROM khach_crm WHERE ma_kh=?', ma);
        const tong = {loai: 'thu_tien', ngay: r.ngay, tele: str(r.tele, 60) || crm?.tele || null,
          dich_vu: str(r.dich_vu, 40) || crm?.dich_vu || null, nguoi_gui: 'sheet_ke_toan', so_tien: soTien(r.so_tien)};
        const id = Number(run(`INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env,sua_cho) VALUES(?,?,?,?,?,?,?,?,?)`,
          maPhieu(), 'thu_tien', now(), uid, hmac('ma:' + ma), null, JSON.stringify(tong), env, cu ? cu.record_id : null).lastInsertRowid);
        if (cu) run('UPDATE records SET thay_boi=? WHERE id=?', id, cu.record_id);
        if (tong.tele) run('INSERT INTO tien_tele(record_id,tele,ma_kh,so_tien,ngay,dich_vu) VALUES(?,?,?,?,?,?)', id, tong.tele, ma, tong.so_tien, tong.ngay, tong.dich_vu);
        if (r.ten && chuanTen(r.ten).length >= 3) run('INSERT INTO ten_khach(khoa_tra,ten_tra,ma_kh,ngay,so_tien) VALUES(?,?,?,?,?) ON CONFLICT(khoa_tra) DO UPDATE SET ten_tra=excluded.ten_tra, ma_kh=excluded.ma_kh, ngay=excluded.ngay, so_tien=excluded.so_tien',
          khoa, hmac('ten:' + chuanTen(r.ten)), ma, r.ngay, tong.so_tien);
        run('INSERT INTO kt_dong(khoa_tra,record_id,dau) VALUES(?,?,?) ON CONFLICT(khoa_tra) DO UPDATE SET record_id=excluded.record_id, dau=excluded.dau', khoa, id, dau);
        cu ? kq.sua++ : kq.moi++;
      } catch (e) { if (!(e instanceof Loi)) throw e; kq.loi.push({dong: i, loi: e.message}); }
    });
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  kq.ghep_them = kq.moi || kq.sua ? await ghepLai() : 0;
  audit(req, null, tenAudit, `moi ${kq.moi}, sua ${kq.sua}, giu ${kq.giu}, loi ${kq.loi.length}, ghep anh ${kq.ghep_them}`);
  return kq;
}

// ---------- Ảnh giấy tờ / chứng từ (nhóm Telegram) ----------
// Chú thích chỉ đọc thoáng qua để ghép mã KH rồi niêm phong cho chủ; CSDL chỉ giữ HMAC của tên.
const khoaTg = (chat, msg) => String(chat).replace(/^-100/, '').replace(/^-/, '') + ':' + msg;
const ngayCach = (a, b) => Math.abs((Date.parse(a) - Date.parse(b)) / 864e5);
function timMa(tenTra, soTien, ngay, hanToiDa = 7) {
  if (!tenTra) return null;
  const ds = q('SELECT ma_kh,ngay,so_tien FROM ten_khach WHERE ten_tra=?', tenTra);
  // Một tên khớp vẫn phải gần ngày (<= 7 ngày) hoặc đúng số tiền; trùng tên nhiều khách thì lọc chặt hơn (<= 3 ngày)
  const ma = new Set(ds.map(r => r.ma_kh));
  const han = ma.size === 1 ? hanToiDa : Math.min(3, hanToiDa);
  const loc = new Set(ds.filter(r => (soTien && r.so_tien === soTien) || (r.ngay && ngayCach(r.ngay, ngay) <= han)).map(r => r.ma_kh));
  return loc.size === 1 ? [...loc][0] : null;
}
async function pubChu() { const k = keyGet('pub_chu'); if (!k) throw new Loi(409, 'App chưa cài đặt khoá chủ'); return {chu: await C.nhapCongKhai(JSON.parse(k))}; }
// Dò khách cho 1 tin: trả lời tin đã ghép > SĐT đã biết > tên đầu chú thích > tên ở bất kỳ đâu trong tin. Tối đa 5 khách.
function timMaTin({cha, maTin = [], sdtTra = [], tenTra, bienTra = [], csTra = [], so_tien, ngay, coAnh = false, tienDs = []}) {
  if (cha) { const r = q('SELECT ma_kh FROM tg_ma WHERE khoa=?', cha); if (r.length) return r.map(x => x.ma_kh).slice(0, 5); }
  if (maTin.length) return maTin.slice(0, 5);
  const set = new Set();
  for (const s of sdtTra) { const r = q1('SELECT ma_kh FROM sdt_khach WHERE sdt_tra=?', s); if (r) set.add(r.ma_kh); }
  if (set.size) return [...set].slice(0, 5);
  const m = timMa(tenTra, so_tien, ngay); if (m) return [m];
  // Biến thể tên (bỏ xưng hô/đuôi page, đuôi họ tên): chặt hơn, lệch <= 3 ngày và chỉ 1 khách duy nhất
  const bien = new Set(); for (const w of bienTra) { const m3 = timMa(w, so_tien, ngay, 3); if (m3) bien.add(m3); }
  if (bien.size === 1) return [...bien];
  for (const w of csTra) { const m2 = timMa(w, so_tien, ngay, coAnh ? 3 : 7); if (m2) set.add(m2); }
  if (coAnh && set.size === 1) return [...set];
  // Ảnh bill chuyển khoản: số tiền trên bill khớp đúng 1 khoản thu của 1 khách, lệch <= 1 ngày
  if (coAnh && tienDs.length) {
    const tien = new Set();
    for (const t of tienDs.slice(0, 10)) for (const r of q('SELECT ma_kh,ngay FROM tien_tele WHERE so_tien=?', t)) if (ngayCach(r.ngay, ngay) <= 1) tien.add(r.ma_kh);
    if (tien.size === 1) return [...tien];
  }
  if (coAnh) return [];
  return [...set].slice(0, 5);
}
// Ghép xong thì nhớ: SĐT trong tin thuộc khách này, tin này thuộc khách này (để tin trả lời sau tự theo)
function hocGhep(ma, sdtTra, khoa) {
  for (const s of sdtTra || []) run('INSERT INTO sdt_khach(sdt_tra,ma_kh) VALUES(?,?) ON CONFLICT(sdt_tra) DO NOTHING', s, ma);
  if (khoa) run('INSERT INTO tg_ma(khoa,ma_kh) VALUES(?,?) ON CONFLICT DO NOTHING', khoa, ma);
}
function luuGiayTo(ma, envMa, envPhu, ngay, anhs, khoa = null, lucTin = null) {
  const id = Number(run(`INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env,env_phu) VALUES(?,?,?,?,?,?,?,?,?)`,
    maPhieu(), 'giay_to', now(), userJavis(), hmac('ma:' + ma), null, JSON.stringify({loai: 'giay_to', ngay, nguoi_gui: 'tu_dong', nhom: String(khoa || '').split(':')[0] || null, luc_tin: lucTin || null}), envMa, envPhu).lastInsertRowid);
  for (const a of anhs) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), id, a);
  return id;
}
const envMaCho = async (ma, ghep, pubs) => JSON.stringify(await C.niemPhong({ma_kh: ma, ghep}, pubs));
// bo: {khoa, chu_thich, luc(ms), nguoi_gui, nguon, cha}; anhEnv: mảng chuỗi JSON đã niêm phong
// Gợi ý dò khách từ chữ trong tin (chữ không lưu, chỉ lưu HMAC tên và mã KH)
// Số tiền đọc nhầm (chữ dính số, OCR) có thể vượt giới hạn số của SQLite/JS: bỏ
const tienHopLe = v => Number.isSafeInteger(v) && v > 0 && v <= 5e9 ? v : null;
function goiYTin(text, ten, coAnh) {
  // Ảnh cũng dò tên ở mọi chỗ trong chú thích (dòng đầu thường là giờ/bác sĩ/dịch vụ); ảnh chỉ nhận khi ra đúng 1 khách
  const csTra = cuaSoTen(text).map(w => hmac('ten:' + w));
  const bienTra = [...new Set(ten ? bienTen(ten, true).filter(v => v !== ten) : [])].map(v => hmac('ten:' + v));
  return {csTra, bienTra, maTin: tachMa(text)};
}
async function catGiayTo(bo, anhEnv) {
  if (q1('SELECT 1 FROM tg_da WHERE khoa=?', bo.khoa)) return {trung: true};
  const text = String(bo.chu_thich || '');
  if (!anhEnv.length && !text.trim()) throw new Loi(400, 'Không có ảnh hay nội dung');
  const pubs = await pubChu();
  const {ten, so_tien: st} = tachChuThich(text), so_tien = tienHopLe(st);
  const ngay = ngayVN(bo.luc), tenTra = ten ? hmac('ten:' + ten) : null;
  const sdts = tachSdt(text), sdtTra = sdts.map(x => hmac('sdt:' + x));
  const {csTra, bienTra, maTin} = goiYTin(text, ten, anhEnv.length > 0);
  const mas = timMaTin({cha: bo.cha, maTin, sdtTra, tenTra, bienTra, csTra, so_tien, ngay, coAnh: anhEnv.length > 0});
  // Tin chữ không ghép được, không SĐT, ngắn (ok, đã nhận...) thì bỏ, khỏi rác hàng chờ
  if (!mas.length && !anhEnv.length && !sdts.length && text.trim().length < 40 && !(bo.cha && q1('SELECT 1 FROM giay_to_cho WHERE khoa=?', bo.cha))) {
    run('INSERT INTO tg_da(khoa,luc) VALUES(?,?) ON CONFLICT DO NOTHING', bo.khoa, bo.luc || now()); return {bo_qua: true};
  }
  const envPhu = JSON.stringify(await C.niemPhong({chu_thich: str(text, anhEnv.length ? 1000 : 4000), nguoi_gui_tg: str(bo.nguoi_gui, 80),
    luc_tg: new Date(bo.luc).toISOString(), nguon: str(bo.nguon, 120) || 'Nhóm Telegram'}, pubs));
  const ghepBang = bo.cha && mas.length && q1('SELECT 1 FROM tg_ma WHERE khoa=?', bo.cha) ? 'Tự động (trả lời tin đã ghép)' : 'Tự động theo SĐT/tên';
  const envMas = await Promise.all(mas.map(m => envMaCho(m, ghepBang, pubs)));
  db.exec('BEGIN');
  try {
    if (q1('SELECT 1 FROM tg_da WHERE khoa=?', bo.khoa)) { db.exec('ROLLBACK'); return {trung: true}; }
    run('INSERT INTO tg_da(khoa,luc) VALUES(?,?)', bo.khoa, bo.luc || now()); // lúc gửi tin trong nhóm
    if (mas.length) mas.forEach((m, i) => { luuGiayTo(m, envMas[i], envPhu, ngay, anhEnv, bo.khoa, bo.luc); hocGhep(m, sdtTra, bo.khoa); });
    else {
      const cid = Number(run('INSERT INTO giay_to_cho(luc,ngay,ten_tra,so_tien,env,sdt_tra,cs_tra,khoa,cha,bien_tra,ma_tin) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        bo.luc, ngay, tenTra, so_tien, envPhu, JSON.stringify(sdtTra), JSON.stringify(csTra), bo.khoa, bo.cha || null, JSON.stringify(bienTra), JSON.stringify(maTin)).lastInsertRowid);
      for (const a of anhEnv) run('INSERT INTO anh_cho(id,cho_id,env) VALUES(?,?,?)', crypto.randomUUID(), cid, a);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  await luuTenTin(text, pubs);
  return {ghep: mas.length > 0, so_khach: mas.length, mas};
}
function chuyenCho(c, ma, envMa) {
  const rid = luuGiayTo(ma, envMa, c.env, c.ngay, [], c.khoa, c.luc);
  for (const a of q('SELECT id,env FROM anh_cho WHERE cho_id=?', c.id)) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', a.id, rid, a.env);
  run('DELETE FROM anh_cho WHERE cho_id=?', c.id); run('DELETE FROM giay_to_cho WHERE id=?', c.id);
  hocGhep(ma, JSON.parse(c.sdt_tra || '[]'), c.khoa);
  // Đã vào hồ sơ: xoá tin bot nhắc thiếu mã cho gọn nhóm
  if (c.nhac && botGoi) { const [ch, m] = c.nhac.split(':'); botGoi('deleteMessage', {chat_id: ch, message_id: +m}).catch(() => {}); }
}
// Tên ghi cạnh mã trong tin nhóm -> tên hiển thị (chỉ khi mã đó chưa có tên; niêm phong khoá chủ, không giữ chữ)
async function luuTenTin(text, pubs) {
  for (const {ma, ten} of tenTheoMa(text)) {
    const k = hmac('ma:' + ma); if (q1('SELECT 1 FROM ten_hien WHERE ma_tra=?', k)) continue;
    run('INSERT INTO ten_hien(ma_tra,env,luc) VALUES(?,?,?) ON CONFLICT(ma_tra) DO NOTHING', k, JSON.stringify(await C.niemPhong({ma_kh: ma, ho_ten: ten}, pubs)), Date.now());
  }
}
// Thử ghép lại hàng chờ (khi có thêm tên/SĐT từ sheet, hoặc chủ vừa ghép tay 1 tin mà tin khác trả lời vào)
async function ghepLai(ids = null) {
  if (!keyGet('pub_chu')) return 0;
  const pubs = await pubChu(); let n = 0, doi = true;
  while (doi) {
    doi = false;
    // ids: chỉ thử lại các mục vừa dò (nhanh hơn quét cả nghìn mục mỗi lô)
    const ds = ids ? ids.map(i => q1('SELECT * FROM giay_to_cho WHERE id=?', i)).filter(Boolean) : q('SELECT * FROM giay_to_cho');
    for (const c of ds) {
      const mas = timMaTin({cha: c.cha, maTin: JSON.parse(c.ma_tin || '[]'), sdtTra: JSON.parse(c.sdt_tra || '[]'), tenTra: c.ten_tra,
        bienTra: JSON.parse(c.bien_tra || '[]'), csTra: JSON.parse(c.cs_tra || '[]'), tienDs: JSON.parse(c.tien_ds || '[]'), so_tien: c.so_tien, ngay: c.ngay, coAnh: !!q1('SELECT 1 FROM anh_cho WHERE cho_id=?', c.id)});
      if (!mas.length) continue;
      const envs = await Promise.all(mas.map(m => envMaCho(m, 'Tự động (ghép lại)', pubs)));
      db.exec('BEGIN');
      try {
        if (!q1('SELECT 1 FROM giay_to_cho WHERE id=?', c.id)) { db.exec('ROLLBACK'); continue; }
        mas.forEach((m, i) => { if (i) { const rid = luuGiayTo(m, envs[i], c.env, c.ngay, [], c.khoa, c.luc); for (const a of q('SELECT env FROM anh_cho WHERE cho_id=?', c.id)) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, a.env); hocGhep(m, JSON.parse(c.sdt_tra || '[]'), c.khoa); } });
        chuyenCho(c, mas[0], envs[0]);
        db.exec('COMMIT'); n++; doi = true;
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    }
  }
  return n;
}
// Javis đẩy tên + mã KH từ bảng khách các team (chỉ để ghép ảnh): lưu HMAC các biến thể tên, không tạo phiếu
R('POST', '/api/javis/ten-ma', async ({req, body}) => { canJavis(req); return napTenMa(req, body.rows, 'javis_ten_ma'); });
async function napTenMa(req, rowsIn, tenAudit) {
  const rows = Array.isArray(rowsIn) ? rowsIn : [];
  if (rows.length > 5000) throw new Loi(400, 'Tối đa 5000 dòng mỗi lần');
  let them = 0, bo = 0;
  db.exec('BEGIN');
  try {
    for (const r of rows) {
      const ma = chuanMa(r.ma_kh);
      if (!/^(KH|CTV)\d{1,9}$/.test(ma) || !/^\d{4}-\d{2}-\d{2}$/.test(r.ngay || '')) { bo++; continue; }
      for (const v of bienTen(r.ten)) them += Number(run('INSERT INTO ten_khach(khoa_tra,ten_tra,ma_kh,ngay,so_tien) VALUES(?,?,?,?,NULL) ON CONFLICT(khoa_tra) DO NOTHING',
        hmac(`tm:${ma}|${r.ngay}|${v}`), hmac('ten:' + v), ma, r.ngay).changes);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  const ghep_them = them ? await ghepLai() : 0;
  audit(req, null, tenAudit, `${rows.length} dòng, them ${them}, bo ${bo}, ghep anh ${ghep_them}`);
  return {dong: rows.length, them, bo, ghep_them};
}
// Tên hiển thị theo mã KH (từ bảng team/CRM): niêm phong bằng khoá chủ, máy chủ không giữ chữ
R('POST', '/api/javis/ho-ten', async ({req, body}) => { canJavis(req); return napHoTen(req, body.rows, 'javis_ho_ten'); });
async function napHoTen(req, rowsIn, tenAudit) {
  const rows = Array.isArray(rowsIn) ? rowsIn : [];
  if (rows.length > 5000) throw new Loi(400, 'Tối đa 5000 dòng mỗi lần');
  const pubs = await pubChu(); let n = 0, bo = 0;
  for (const r of rows) {
    const ma = chuanMa(r.ma_kh), ten = String(r.ten || '').trim().slice(0, 120);
    if (!/^(KH|CTV)\d{1,9}$/.test(ma) || !ten) { bo++; continue; }
    const env = JSON.stringify(await C.niemPhong({ma_kh: ma, ho_ten: ten}, pubs));
    run('INSERT INTO ten_hien(ma_tra,env,luc) VALUES(?,?,?) ON CONFLICT(ma_tra) DO UPDATE SET env=excluded.env, luc=excluded.luc', hmac('ma:' + ma), env, Date.now());
    n++;
  }
  audit(req, null, tenAudit, `${n} tên, bỏ ${bo}`);
  return {n, bo};
}
// Bảng Google Sheets (Apps Script) tự đẩy mỗi 5 phút. Khoá SHEET_TOKEN riêng: chỉ GỬI vào được, không đọc được gì.
// team: [{ma_kh, ngay, ten}] -> tên dò ảnh + tên hiển thị; ke_toan: [{ma_kh, ngay_hen, gio, ten, dich_vu, tele, trang_thai, coc, doanh_thu, xn_gdvc}]
// Máy chủ niêm phong ngay bằng khoá công khai của chủ (giống tên hiển thị), không giữ chữ.
function canSheet(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!ENV.SHEET_TOKEN || ENV.SHEET_TOKEN.length < 24 || !t) throw new Loi(401, 'Sai token');
  if (!crypto.timingSafeEqual(Buffer.from(sha(t)), Buffer.from(sha(ENV.SHEET_TOKEN)))) throw new Loi(401, 'Sai token');
}
const soAmS = v => Math.round(Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0);
R('POST', '/api/sheet/day', async ({req, body}) => {
  canSheet(req);
  const rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, 3000);
  // Tên + mã: dò ảnh theo tên (mọi biến thể) và tên hiển thị; chỉ niêm phong lại tên hiển thị khi tên đổi
  const napTen = async ds => {
    const tm = ds.map(x => ({ma_kh: /^\d+$/.test(String(x.ma_kh || '').trim()) ? 'KH' + String(x.ma_kh).trim() : x.ma_kh, ngay: x.ngay, ten: str(x.ten, 120)}))
      .filter(x => x.ma_kh && x.ten && /^\d{4}-\d{2}-\d{2}$/.test(x.ngay || ''));
    const a = await napTenMa(req, tm, 'sheet_ten_ma');
    const ht = [...new Map(tm.map(x => [chuanMa(x.ma_kh), x])).values()].filter(x => keyGet('tht:' + hmac('ma:' + chuanMa(x.ma_kh))) !== hmac('ht:' + x.ten));
    const b = await napHoTen(req, ht, 'sheet_ho_ten');
    for (const x of ht) keySet('tht:' + hmac('ma:' + chuanMa(x.ma_kh)), hmac('ht:' + x.ten));
    return {ten_ma: a, ho_ten: b};
  };
  if (body.loai === 'team') return napTen(rows);
  if (body.loai === 'ke_toan') {
    const pubs = await pubChu(), ds = [];
    for (const d of rows) {
      const ma = String(d.ma_kh ?? '').trim().toUpperCase().replace(/\s+/g, '');
      if (!ma || !/^\d{4}-\d{2}-\d{2}$/.test(d.ngay_hen || '')) continue;
      // Cùng thứ tự trường với scripts/day-tien.mjs để dòng không đổi được nhận là "giữ"
      const nd = {ma_kh: ma, ho_ten: d.ten || null, ngay_hen: d.ngay_hen, tele: d.tele || null, dich_vu: d.dich_vu || null,
        gio: d.gio || null, trang_thai: d.trang_thai || null,
        coc: soAmS(d.coc), so_tien: soAmS(d.doanh_thu), xn_gdvc: soAmS(d.xn_gdvc), nguon: 'Sheet kế toán (Nhap_tien)'};
      ds.push({khoa: ma + '|' + d.ngay_hen, dau: sha(JSON.stringify(nd)), ma_kh: ma, ngay: d.ngay_hen, ten: d.ten || null, tele: nd.tele, dich_vu: nd.dich_vu,
        so_tien: Math.max(0, soAmS(d.doanh_thu)), env: await C.niemPhong(nd, pubs)});
    }
    const tien = await napThuTien(req, ds, 'sheet_thu_tien');
    return {...tien, ten: await napTen(rows.map(d => ({ma_kh: d.ma_kh, ngay: d.ngay_hen, ten: d.ten})))};
  }
  throw new Loi(400, 'loai phải là team hoặc ke_toan');
});
// ---------- Link chỉ xem: trình duyệt mã hoá nội dung bằng khoá ngẫu nhiên, khoá nằm sau dấu # của link
// (không bao giờ gửi lên máy chủ). Máy chủ chỉ giữ bản mã, hạn dùng, lượt xem; chủ thu hồi được.
const CS_DIR = path.join(DATA_DIR, 'chia-se');
fs.mkdirSync(CS_DIR, {recursive: true, mode: 0o700});
const csFile = id => path.join(CS_DIR, id.replace(/[^A-Za-z0-9_-]/g, '') + '.bin');
function donLinkHetHan() {
  for (const r of q('SELECT id FROM chia_se WHERE (het_han<? OR thu_hoi=1) AND kich_thuoc>0', now())) {
    try { fs.rmSync(csFile(r.id), {force: true}); } catch {}
    run('UPDATE chia_se SET kich_thuoc=0 WHERE id=?', r.id);
  }
}
setInterval(donLinkHetHan, 600e3).unref();
const HAN_LINK = {1: 3600e3, 24: 86400e3, 72: 3 * 86400e3, 168: 7 * 86400e3};
R('POST', '/api/chu/chia-se', ({req, body}) => {
  const p = XEM(req);
  const han = HAN_LINK[+body.han_gio];
  if (!han) throw new Loi(400, 'Chọn thời hạn link');
  if (typeof body.ct !== 'string' || typeof body.iv !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(body.iv)) throw new Loi(400, 'Thiếu nội dung');
  const buf = Buffer.from(body.ct, 'base64');
  if (!buf.length) throw new Loi(400, 'Thiếu nội dung');
  donLinkHetHan();
  const id = crypto.randomBytes(18).toString('base64url');
  fs.writeFileSync(csFile(id), Buffer.concat([Buffer.from(body.iv, 'base64'), buf]), {mode: 0o600});
  const ma = chuanMa(body.ma_kh), nhan = String(body.nguoi_nhan || '').trim().slice(0, 60);
  run('INSERT INTO chia_se(id,tao_boi,ma_kh,nguoi_nhan,het_han,tao_luc,kich_thuoc) VALUES(?,?,?,?,?,?,?)', id, p.u.id, ma, nhan, now() + han, now(), buf.length);
  audit(req, p.u.id, 'tao_link_xem', `${ma}${body.sdt ? ' kem SDT' : ''} cho ${nhan || '?'} ${body.han_gio}h`);
  return {id, het_han: now() + han};
});
R('GET', '/api/chu/chia-se', ({req}) => {
  CHU(req);
  return {ds: q(`SELECT c.id,c.ma_kh,c.nguoi_nhan,c.het_han,c.tao_luc,c.luot_xem,c.xem_cuoi,c.thu_hoi,u.username AS tao_boi
    FROM chia_se c LEFT JOIN users u ON u.id=c.tao_boi WHERE c.het_han>? AND c.thu_hoi=0 ORDER BY c.tao_luc DESC`, now())};
});
R('POST', '/api/chu/chia-se/:id/thu-hoi', ({req, params}) => {
  const p = XEM(req);
  const c = q1('SELECT * FROM chia_se WHERE id=?', String(params.id));
  if (!c || (p.u.role !== 'chu' && c.tao_boi !== p.u.id)) throw new Loi(404, 'Không có link này');
  run('UPDATE chia_se SET thu_hoi=1 WHERE id=?', c.id);
  donLinkHetHan();
  audit(req, p.u.id, 'thu_hoi_link', c.ma_kh);
  return {ok: true};
});
const DA_GUI = Symbol('da_gui');
R('GET', '/api/xem/:id', ({req, res, params}) => {
  const c = q1('SELECT * FROM chia_se WHERE id=?', String(params.id));
  if (!c || c.thu_hoi || c.het_han < now() || !fs.existsSync(csFile(c.id))) throw new Loi(404, 'Link đã hết hạn, bị thu hồi hoặc không tồn tại');
  run('UPDATE chia_se SET luot_xem=luot_xem+1, xem_cuoi=? WHERE id=?', now(), c.id);
  audit(req, null, 'mo_link_xem', `${c.ma_kh} (${c.nguoi_nhan || '?'}) lần ${c.luot_xem + 1}`);
  if (!c.luot_xem) baoTelegram(`Link xem hồ sơ mã ${c.ma_kh} gửi ${c.nguoi_nhan || '?'} vừa được mở lần đầu.`);
  res.writeHead(200, {'content-type': 'application/octet-stream', 'x-het-han': String(c.het_han), 'x-nguoi-nhan': encodeURIComponent(c.nguoi_nhan || '')});
  fs.createReadStream(csFile(c.id)).pipe(res);
  return DA_GUI;
});

// Ghi nhật ký mỗi lần xuất file hồ sơ (ai xuất, mã nào, có kèm SĐT không)
R('POST', '/api/chu/xuat', ({req, body}) => {
  const p = XEM(req);
  audit(req, p.u.id, 'xuat_ho_so', `${chuanMa(body.ma_kh)}${body.sdt ? ' kem SDT' : ''}`.slice(0, 60));
  return {ok: true};
});
// Mã đã biết (từ tin nhóm) mà chưa có tên: trả chú thích niêm phong để trình duyệt chủ tự đọc tên cạnh mã
R('GET', '/api/chu/thieu-ten', ({req}) => {
  XEM(req); const out = [];
  for (const {ma_kh} of q('SELECT DISTINCT ma_kh FROM tg_ma')) {
    const k = hmac('ma:' + ma_kh); if (q1('SELECT 1 FROM ten_hien WHERE ma_tra=?', k)) continue;
    const ds = q('SELECT env_phu FROM records WHERE ma_kh_tra=? AND env_phu IS NOT NULL AND thay_boi IS NULL ORDER BY luc DESC LIMIT 4', k).map(x => JSON.parse(x.env_phu));
    if (ds.length) out.push({ma_kh, ds});
    if (out.length >= 400) break;
  }
  return {ds: out};
});
// api_id/api_hash cho máy chủ bot Telegram riêng: chỉ chủ ghi, không bao giờ trả lại nội dung
const TG_API_FILE = path.join(DATA_DIR, 'tg_api.env');
R('GET', '/api/chu/tg-api', ({req}) => { CHU(req); try { return {co: true, luc: fs.statSync(TG_API_FILE).mtimeMs}; } catch { return {co: false}; } });
R('POST', '/api/chu/tg-api', ({req, body}) => {
  CHU(req);
  const id = String(body.api_id || '').trim(), hash = String(body.api_hash || '').trim();
  if (!/^\d{4,12}$/.test(id)) throw new Loi(400, 'api_id phải là dãy số');
  if (!/^[0-9a-f]{32}$/i.test(hash)) throw new Loi(400, 'api_hash phải gồm 32 ký tự chữ số 0-9, a-f');
  fs.writeFileSync(TG_API_FILE, `TELEGRAM_API_ID=${id}\nTELEGRAM_API_HASH=${hash}\n`, {mode: 0o600});
  audit(req, null, 'luu_tg_api', 'đã lưu');
  return {ok: true};
});
// ---------- Chấm ghi âm bằng Gemini (chủ cho phép gửi GHI ÂM sang Gemini, 22/12/2026) ----------
// Chỉ gửi tệp ghi âm, không gửi chú thích/tên/SĐT. Kết quả niêm phong khoá chủ ngay khi nhận về.
const GEM_FILE = path.join(DATA_DIR, 'gemini.json');
const GEM_API = 'https://generativelanguage.googleapis.com';
db.exec(`CREATE TABLE IF NOT EXISTS cham(ma_tep TEXT PRIMARY KEY, luc INTEGER NOT NULL, trang_thai TEXT NOT NULL, file_id TEXT, mime TEXT, size INTEGER,
  ngu_canh TEXT, env TEXT, loi TEXT, lan INTEGER DEFAULT 0, xong INTEGER)`);
db.exec("UPDATE cham SET trang_thai='cho' WHERE trang_thai='dang'");
const gemDoc = () => { try { return JSON.parse(fs.readFileSync(GEM_FILE, 'utf8')); } catch { return null; } };
const gemGhi = o => fs.writeFileSync(GEM_FILE, JSON.stringify(o), {mode: 0o600});
async function gemFetch(url, opt = {}, key) {
  const r = await fetch(url.startsWith('http') ? url : GEM_API + url, {...opt, headers: {'x-goog-api-key': key, ...(opt.headers || {})}, signal: AbortSignal.timeout(opt.cho || 600e3)});
  if (!r.ok) { let m = ''; try { m = (await r.json()).error?.message || ''; } catch {} throw new Error(`Gemini ${r.status} ${m}`.slice(0, 300)); }
  return r;
}
async function gemChonModel(key) {
  const j = await (await gemFetch('/v1beta/models?pageSize=1000', {}, key)).json();
  const ds = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  const so = n => Number((/gemini-(\d+(?:\.\d+)?)/.exec(n) || [])[1] || 0);
  const on = ds.filter(n => /^gemini-\d+(\.\d+)?-flash$/.test(n)).sort((a, b) => so(b) - so(a));
  const khac = ds.filter(n => /^gemini-.*flash/.test(n) && !/lite|image|tts|live|audio|exp|preview|thinking/.test(n)).sort((a, b) => so(b) - so(a));
  return {model: on[0] || khac[0] || 'gemini-2.5-flash', ds: ds.filter(n => /^gemini-/.test(n) && !/image|tts|live|embedding/.test(n))};
}
R('GET', '/api/chu/gemini', ({req}) => {
  CHU(req); const g = gemDoc();
  const dem = Object.fromEntries(q('SELECT trang_thai, COUNT(*) n FROM cham GROUP BY trang_thai').map(r => [r.trang_thai, r.n]));
  return g ? {co: !!g.key, luc: g.luc, model: g.model, ds_model: g.ds_model || [], quy_tele: g.quy_tele || '', quy_tv: g.quy_tv || '', bat: g.bat !== false, dem} : {co: false, dem};
});
R('POST', '/api/chu/gemini', async ({req, body}) => {
  CHU(req);
  const g = gemDoc() || {};
  const key = String(body.key || '').replace(/\s+/g, '');
  if (key) {
    if (!/^[\w.\-:]{20,300}$/.test(key)) throw new Loi(400, 'Key Gemini có ký tự lạ, copy lại bằng nút copy trên AI Studio');
    let m; try { m = await gemChonModel(key); } catch (e) { throw new Loi(400, 'Key không dùng được: ' + e.message); }
    Object.assign(g, {key, model: m.model, ds_model: m.ds, luc: now()});
  }
  if (body.model && (g.ds_model || []).includes(String(body.model))) g.model = String(body.model);
  if (typeof body.quy_tele === 'string') g.quy_tele = body.quy_tele.slice(0, 80000);
  if (typeof body.quy_tv === 'string') g.quy_tv = body.quy_tv.slice(0, 80000);
  if (typeof body.bat === 'boolean') g.bat = body.bat;
  if (!g.key) throw new Loi(400, 'Chưa có key Gemini');
  gemGhi(g); audit(req, null, 'luu_gemini', key ? 'đổi key' : 'sửa quy định');
  return {ok: true, model: g.model};
});
// Xếp 1 tệp ghi âm vào hàng chấm (bot gọi sau khi cất). ngu_canh niêm phong: mã KH, nguồn, người gửi
async function xepCham(tep, maTep, ctx, pubs) {
  const g = gemDoc(); if (!g?.key || g.bat === false) return;
  run('INSERT INTO cham(ma_tep,luc,trang_thai,file_id,mime,size,ngu_canh) VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
    maTep, now(), 'cho', tep.id, tep.mime, tep.size || null, JSON.stringify(await C.niemPhong(ctx, pubs)));
  chayCham();
}
async function layTepTg(fileId) {
  const api = ENV.TELEGRAM_API || 'https://api.telegram.org';
  const j = await (await fetch(`${api}/bot${ENV.TELEGRAM_BOT_TOKEN}/getFile`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({file_id: fileId})})).json();
  if (!j.ok) throw new Error('Telegram: ' + (j.description || 'không lấy được tệp'));
  if (j.result.file_path?.startsWith('/')) return fs.promises.readFile(j.result.file_path);
  const r = await fetch(`${api}/file/bot${ENV.TELEGRAM_BOT_TOKEN}/${j.result.file_path}`);
  if (!r.ok) throw new Error('Tải tệp ' + r.status); return Buffer.from(await r.arrayBuffer());
}
const MIME_GEM = {'audio/x-m4a': 'audio/mp4', 'audio/m4a': 'audio/mp4', 'audio/x-wav': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'audio/mpeg3': 'audio/mpeg', 'audio/x-mp3': 'audio/mpeg', 'audio/opus': 'audio/ogg'};
const CHAM_SCHEMA = {type: 'OBJECT', properties: {
  loai: {type: 'STRING', enum: ['tele', 'tu_van', 'khong_ro']},
  nhan_vien: {type: 'STRING', description: 'Tên nhân viên nếu nghe được, không thì để trống'},
  tom_tat: {type: 'STRING'}, nhu_cau_khach: {type: 'STRING'}, ket_qua: {type: 'STRING', description: 'Khách chốt/hẹn/từ chối, lý do'},
  diem: {type: 'INTEGER', description: '0-10'},
  loi: {type: 'ARRAY', items: {type: 'OBJECT', properties: {quy_dinh: {type: 'STRING'}, muc_do: {type: 'STRING', enum: ['nhe', 'nang']},
    thoi_diem: {type: 'STRING', description: 'mm:ss'}, trich_dan: {type: 'STRING'}, giai_thich: {type: 'STRING'}}, required: ['quy_dinh', 'muc_do', 'giai_thich']}},
  diem_tot: {type: 'ARRAY', items: {type: 'STRING'}}, goi_y: {type: 'ARRAY', items: {type: 'STRING'}}},
  required: ['loai', 'tom_tat', 'diem', 'loi']};
const CHUAN_CHUNG = 'Chưa có quy định riêng. Chấm theo chuẩn chung: chào hỏi lịch sự, xưng hô đúng; khai thác đủ nhu cầu, triệu chứng, tiền sử; tư vấn đúng chuyên môn, dễ hiểu; báo giá rõ ràng, không mập mờ; KHÔNG hứa khỏi 100%, không cam kết sai sự thật, không nói xấu nơi khác; xử lý từ chối khéo; chốt hẹn hoặc bước tiếp theo rõ ràng.';
function nhacCham(g) {
  return `Bạn là người kiểm soát chất lượng của phòng khám. Nghe toàn bộ ghi âm đính kèm.
1. Xác định loại: "tele" nếu là cuộc gọi điện thoại của nhân viên telesale với khách, "tu_van" nếu là buổi tư vấn trực tiếp tại phòng khám, không rõ thì "khong_ro".
2. Áp đúng bộ quy định của loại đó. Chỉ ghi lỗi khi NGHE RÕ bằng chứng, kèm mốc thời gian mm:ss và trích ngắn nguyên văn. Không suy đoán, không bịa.
3. Tóm tắt ngắn gọn diễn biến, nhu cầu khách, kết quả. Chấm điểm 0-10 theo mức tuân thủ quy định.
Viết tiếng Việt, ngắn gọn.

=== QUY ĐỊNH TELE ===
${(g.quy_tele || '').trim() || CHUAN_CHUNG}

=== QUY ĐỊNH TƯ VẤN ===
${(g.quy_tv || '').trim() || CHUAN_CHUNG}`;
}
async function chamMot(row, g) {
  let buf = await layTepTg(row.file_id), file = null;
  const mime = MIME_GEM[row.mime] || row.mime || 'audio/ogg';
  try {
    const bd = await gemFetch('/upload/v1beta/files', {method: 'POST', headers: {'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(buf.length), 'X-Goog-Upload-Header-Content-Type': mime, 'content-type': 'application/json'},
      body: JSON.stringify({file: {display_name: 'ghi-am'}})}, g.key);
    const up = bd.headers.get('x-goog-upload-url'); if (!up) throw new Error('Gemini không trả link tải lên');
    file = (await (await gemFetch(up, {method: 'POST', headers: {'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize'}, body: buf}, g.key)).json()).file;
    buf.fill(0); buf = null;
    for (let i = 0; file.state === 'PROCESSING' && i < 120; i++) { await new Promise(r => setTimeout(r, 5000)); file = await (await gemFetch('/v1beta/' + file.name, {}, g.key)).json(); }
    if (file.state !== 'ACTIVE') throw new Error('Gemini không xử lý được tệp (' + file.state + ')');
    const j = await (await gemFetch(`/v1beta/models/${g.model}:generateContent`, {method: 'POST', headers: {'content-type': 'application/json'}, cho: 900e3,
      body: JSON.stringify({contents: [{role: 'user', parts: [{file_data: {mime_type: file.mimeType || mime, file_uri: file.uri}}, {text: nhacCham(g)}]}],
        generationConfig: {temperature: 0.2, responseMimeType: 'application/json', responseSchema: CHAM_SCHEMA}})}, g.key)).json();
    const txt = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!txt) throw new Error('Gemini không trả kết quả (' + (j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || '?') + ')');
    const kq = JSON.parse(txt);
    const tk = j.usageMetadata || {};
    return {...kq, model: g.model, luc_cham: now(), token: {vao: tk.promptTokenCount || 0, ra: tk.candidatesTokenCount || 0}};
  } finally {
    if (buf) buf.fill(0);
    if (file?.name) gemFetch('/v1beta/' + file.name, {method: 'DELETE'}, g.key).catch(() => {});
  }
}
let chamDang = false;
async function chayCham() {
  if (chamDang) return; chamDang = true;
  try {
    for (;;) {
      const g = gemDoc(); if (!g?.key || g.bat === false) break;
      const row = q1("SELECT * FROM cham WHERE trang_thai='cho' ORDER BY luc LIMIT 1"); if (!row) break;
      run("UPDATE cham SET trang_thai='dang', lan=lan+1 WHERE ma_tep=?", row.ma_tep);
      try {
        const kq = await chamMot(row, g);
        run("UPDATE cham SET trang_thai='xong', env=?, loi=NULL, xong=? WHERE ma_tep=?", JSON.stringify(await C.niemPhong(kq, await pubChu())), now(), row.ma_tep);
      } catch (e) {
        const het = row.lan + 1 >= 3 || /Telegram|không lấy được|file is too big|not found/i.test(e.message);
        run('UPDATE cham SET trang_thai=?, loi=? WHERE ma_tep=?', het ? 'loi' : 'cho', String(e.message).slice(0, 300), row.ma_tep);
        console.log('[cham] lỗi', row.ma_tep, e.message);
        if (!het) await new Promise(r => setTimeout(r, 60e3));
      }
    }
  } finally { chamDang = false; }
}
R('GET', '/api/cham', ({req, url}) => {
  XEM(req);
  const ids = String(url.searchParams.get('ids') || '').split(',').filter(x => /^[\w-]{8,64}$/.test(x)).slice(0, 100);
  return {ds: ids.map(id => q1('SELECT ma_tep,luc,trang_thai,env,loi,xong FROM cham WHERE ma_tep=?', id)).filter(Boolean)
    .map(r => ({...r, env: r.env ? JSON.parse(r.env) : null}))};
});
R('GET', '/api/chu/cham', ({req}) => {
  XEM(req);
  return {ds: q('SELECT ma_tep,luc,trang_thai,env,ngu_canh,loi,xong FROM cham ORDER BY luc DESC LIMIT 500')
    .map(r => ({...r, env: r.env ? JSON.parse(r.env) : null, ngu_canh: r.ngu_canh ? JSON.parse(r.ngu_canh) : null}))};
});
R('POST', '/api/chu/cham/lai', ({req, body}) => {
  CHU(req);
  const n = run("UPDATE cham SET trang_thai='cho', lan=0, loi=NULL WHERE ma_tep=? AND trang_thai IN ('loi','xong')", String(body.ma_tep || '')).changes;
  if (!n) throw new Loi(404, 'Không có bản này hoặc đang chấm'); chayCham(); return {ok: true};
});
setTimeout(chayCham, 15e3).unref?.();
R('POST', '/api/chu/ten-hien', ({req, body}) => {
  XEM(req); let n = 0;
  for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 500)) {
    const ma = chuanMa(x.ma_kh); if (!/^(KH|CTV)\d{1,9}$/.test(ma) || !x.env || typeof x.env !== 'object') continue;
    n += Number(run('INSERT INTO ten_hien(ma_tra,env,luc) VALUES(?,?,?) ON CONFLICT(ma_tra) DO NOTHING', hmac('ma:' + ma), JSON.stringify(x.env), Date.now()).changes);
  }
  audit(req, null, 'ten_tu_tin', `${n} tên`);
  return {n};
});
R('GET', '/api/chu/ten-hien', ({req}) => { XEM(req); return {ds: q('SELECT env FROM ten_hien').map(r => JSON.parse(r.env))}; });
// Chủ dò lại hàng chờ: trình duyệt mở chú thích rồi gửi lại để máy chủ tính lại HMAC tên/mã (không lưu chữ)
R('POST', '/api/chu/giay-to-cho-do-lai', async ({req, body}) => {
  const p = CHU(req);
  const ds = Array.isArray(body.ds) ? body.ds.slice(0, 1000) : [];
  for (const x of ds) {
    const c = q1('SELECT id FROM giay_to_cho WHERE id=?', +x.id); if (!c) continue;
    const text = String(x.chu_thich || '').slice(0, 8000), coAnh = !!q1('SELECT 1 FROM anh_cho WHERE cho_id=?', c.id);
    const {ten, so_tien: st} = tachChuThich(text), so_tien = tienHopLe(st);
    const {csTra, bienTra, maTin} = goiYTin(text, ten, coAnh);
    const sdtTra = tachSdt(text).map(s => hmac('sdt:' + s)), tienDs = coAnh ? tachTienDs(text) : [];
    run('UPDATE giay_to_cho SET ten_tra=?, so_tien=?, sdt_tra=?, cs_tra=?, bien_tra=?, ma_tin=?, tien_ds=? WHERE id=?',
      ten ? hmac('ten:' + ten) : null, so_tien, JSON.stringify(sdtTra), JSON.stringify(csTra), JSON.stringify(bienTra), JSON.stringify(maTin), JSON.stringify(tienDs), c.id);
    if (body.ocr === true && coAnh) run('UPDATE giay_to_cho SET ocr=1 WHERE id=?', c.id);
  }
  const ghep = await ghepLai(ds.map(x => +x.id).filter(Number.isInteger));
  audit(req, p.u.id, 'do_lai_cho', `${ds.length} tin, ghép ${ghep}`);
  return {ghep, con: q1('SELECT COUNT(*) n FROM giay_to_cho').n};
});
// Trước khi nạp: trình duyệt hỏi bộ nào đã có để khỏi gửi lại ảnh
R('POST', '/api/chu/giay-to-da', ({req, body}) => {
  CHU(req);
  const ds = Array.isArray(body.khoa) ? body.khoa.slice(0, 20000) : [];
  return {da: ds.filter(k => q1('SELECT 1 FROM tg_da WHERE khoa=?', khoaTg(body.chat || '0', String(k))))};
});
// Chủ nạp lịch sử nhóm (bản xuất Telegram Desktop): trình duyệt niêm phong ảnh, gửi kèm chú thích
R('POST', '/api/chu/giay-to', async ({req, body}) => {
  CHU(req);
  if (body.pb !== PHIEN_BAN) throw new Loi(409, 'App vừa được cập nhật. Tải lại trang (F5 hoặc kéo xuống để tải lại) rồi nạp lại.');
  if (typeof body.khoa !== 'string' || !body.khoa || !Number.isFinite(+body.luc)) throw new Loi(400, 'Thiếu khoá tin hoặc thời gian');
  const anhs = (Array.isArray(body.anh) ? body.anh : []).slice(0, 20).map(kiemEnv);
  const r = await catGiayTo({khoa: khoaTg(body.chat || '0', body.khoa), chu_thich: String(body.chu_thich || '').slice(0, 8000), luc: +body.luc, nguoi_gui: body.nguoi_gui,
    nguon: body.nguon, cha: body.cha != null && body.cha !== '' ? khoaTg(body.chat || '0', body.cha) : null}, anhs);
  if (r.ghep) r.ghep_them = await ghepLai();
  return r;
});
// ---------- Tra cứu của chủ: theo mã KH, SĐT hoặc họ tên đầy đủ (so bằng HMAC, máy chủ không giữ tên/SĐT) ----------
const phieuRa = rows => rows.map(r => ({id: r.id, ma_phieu: r.ma_phieu, loai: r.loai, luc: r.luc, env: JSON.parse(r.env), env_phu: r.env_phu ? JSON.parse(r.env_phu) : null,
  anh: q('SELECT id FROM anh WHERE record_id=?', r.id).map(a => a.id)}));
const choRa = rows => rows.map(c => ({id: c.id, luc: c.luc, ngay: c.ngay, so_tien: c.so_tien, env: JSON.parse(c.env), anh: q('SELECT id FROM anh_cho WHERE cho_id=?', c.id).map(a => a.id)}));
R('GET', '/api/chu/tim', ({req, url}) => {
  const p = XEM(req);
  const raw = String(url.searchParams.get('q') || '').trim().slice(0, 100);
  if (raw.length < 2) throw new Loi(400, 'Nhập mã KH, SĐT hoặc họ tên');
  const maTra = new Set(), cho = new Set();
  const sdt = chuanSdt(raw);
  if (/^[\d\s.+()-]+$/.test(raw) && sdt.length >= 9) {
    const t = hmac('sdt:' + sdt);
    for (const r of q('SELECT ma_kh FROM sdt_khach WHERE sdt_tra=?', t)) maTra.add(hmac('ma:' + r.ma_kh));
    for (const r of q('SELECT DISTINCT ma_kh_tra FROM records WHERE fp=?', t)) maTra.add(r.ma_kh_tra);
    for (const c of q('SELECT id FROM giay_to_cho WHERE sdt_tra LIKE ?', '%' + t + '%')) cho.add(c.id);
  }
  const ma = chuanMa(raw);
  if (/^[A-Z0-9_-]{2,20}$/.test(ma)) maTra.add(hmac('ma:' + ma));
  const ten = chuanTen(raw);
  if (ten.split(' ').length >= 2) {
    const t = hmac('ten:' + ten);
    for (const r of q('SELECT DISTINCT ma_kh FROM ten_khach WHERE ten_tra=?', t)) maTra.add(hmac('ma:' + r.ma_kh));
    for (const c of q('SELECT id FROM giay_to_cho WHERE ten_tra=? OR cs_tra LIKE ?', t, '%' + t + '%')) cho.add(c.id);
  }
  const khach = [];
  for (const mt of maTra) {
    const rows = q('SELECT id,ma_phieu,loai,luc,env,env_phu FROM records WHERE ma_kh_tra=? AND thay_boi IS NULL ORDER BY luc DESC LIMIT 500', mt);
    if (rows.length) khach.push({phieu: phieuRa(rows)});
  }
  audit(req, p.u.id, 'chu_tra_cuu', `${khach.length} khách, ${cho.size} tin chờ`);
  if (p.u.role !== 'chu') cho.clear();
  return {khach, cho: choRa([...cho].slice(0, 50).map(id => q1('SELECT * FROM giay_to_cho WHERE id=?', id)))};
});
R('GET', '/api/chu/thong-ke', ({req}) => {
  XEM(req);
  return {khach: q1('SELECT COUNT(DISTINCT ma_kh_tra) n FROM records WHERE thay_boi IS NULL').n, phieu: q1('SELECT COUNT(*) n FROM records WHERE thay_boi IS NULL').n,
    anh: q1('SELECT COUNT(*) n FROM anh').n, cho: q1('SELECT COUNT(*) n FROM giay_to_cho').n};
});
// Gợi ý ghép tay: khách của các tin đã ghép nằm sát trước/sau trong cùng nhóm (theo số thứ tự tin), gần nhất trước, tối đa 4
function goiYLanCan(khoa) {
  const m = /^(.+):(\d+)$/.exec(khoa || ''); if (!m) return [];
  const [, chat, so] = m, out = new Map();
  for (let k = 1; k <= 12 && out.size < 4; k++) for (const [n, huong] of [[+so - k, 'trước'], [+so + k, 'sau']])
    for (const r of q('SELECT ma_kh FROM tg_ma WHERE khoa=?', chat + ':' + n)) if (!out.has(r.ma_kh)) out.set(r.ma_kh, {ma_kh: r.ma_kh, cach: k, huong});
  return [...out.values()].slice(0, 4);
}
// Nhân viên sửa chú thích tin đã cất mà còn nằm Chờ ghép tay (thường là thêm mã KH): dò lại khách theo chữ mới.
// Album: chú thích nằm ở 1 ảnh bất kỳ trong bộ, mục chờ mang id tin đầu bộ -> tìm mục có ảnh trong 9 tin liền trước.
const NHAC_ANH = ' ảnh/tệp này chưa có mã KH nên chưa vào hồ sơ khách. Sửa chú thích thêm KH + số (vd KH46301).';
const NHAC_CHU = ' tin này có thông tin khách nhưng chưa có mã KH. Sửa tin thêm KH + số (vd KH46301).';
const laCtvNhom = t => /\bctv\b/i.test(String(t || ''));
// Tag đúng người gửi (text_mention theo id, không cần @username) để máy họ có thông báo
function tinNhac(b, loai) {
  const ten = String(b.tenTag || '').trim().slice(0, 40);
  let duoi = loai === 'chu' ? NHAC_CHU : NHAC_ANH;
  if (laCtvNhom(b.nguon)) duoi = duoi.replace('mã KH', 'mã CTV').replace('KH + số (vd KH46301)', 'CTV + số (vd CTV1234)');
  if (!b.uid || !ten) return {text: (loai === 'chu' ? 'Tin' : 'Ảnh/tệp') + duoi.replace(/^ (ảnh\/tệp|tin)/, '')};
  return {text: ten + duoi, entities: [{type: 'text_mention', offset: 0, length: ten.length, user: {id: b.uid}}]};
}
// Có cần nhắc thiếu mã không: ảnh/tệp không nhận ra khách (mọi nhóm); nhóm bàn giao: tin có tên/SĐT khách mà không ghi mã
const khongDau = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const HO_VN = new Set('nguyen tran le pham hoang huynh phan vu vo dang bui do ho ngo duong ly lac mai dinh trinh doan lam luong ha cao chu ta tong kieu quach thai la hua giang trieu tieu phung nghiem lu van khuat dao to luu'.split(' '));
const laBanGiao = t => /ban\s*giao|\bbg\b/.test(String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase());
function canNhac(b, r, cha) {
  if (b.laChu || r.trung || r.bo_qua || Date.now() - b.luc > 6 * 3600e3) return null;
  const text = String(b.chu_thich || '');
  if (tachMa(text).length || (cha && q1('SELECT 1 FROM tg_ma WHERE khoa=?', cha))) return null;
  // Server không xem được nội dung ảnh, nên chỉ dựa vào chữ đi kèm: ảnh KPI, chụp màn hình trao đổi... không nhắc
  const kd = khongDau(text);
  if (/\b(kpi|bao cao|doanh so|chi tieu|cham cong|lich truc|lich lam|xep ca|thong bao|trao doi|tin nhan|zalo|messenger|man hinh)\b/.test(kd)) return null;
  const coTen = /(^|\n)\s*(t[eê]n|h[oọ]\s*t[eê]n)\s*(kh|kh[aá]ch)?\s*[:\-]/i.test(text);
  // Dòng bắt đầu bằng họ người Việt, 2-5 chữ (vd "Nguyễn Thị Thảo", "Trần văn tuấn 1979") = có tên khách
  const coHoTen = khongDau(text).split('\n').some(d => { const w = d.trim().split(/\s+/).filter(x => !/^\d+$/.test(x)); return w.length >= 2 && w.length <= 5 && HO_VN.has(w[0]); });
  const coKhach = r.ghep || coTen || coHoTen || tachSdt(text).length > 0;
  const giayToKhach = /\b(cccd|cmnd|can cuoc|bill|chuyen khoan|ck|lam sang|giay no|phieu|hoa don|khach|kh)\b/.test(kd);
  // Ghi âm (nhóm Ghi âm hay nhóm nào cũng vậy) luôn là của khách: không có mã thì nhắc
  const coGhiAm = b.anh.some(t => /^audio\//.test(typeof t === 'string' ? '' : t.mime || ''));
  if (b.anh.length) return coKhach || giayToKhach || coGhiAm ? 'anh' : null;
  if (laBanGiao(b.nguon) && coKhach) return 'chu';
  return null;
}
async function suaChuThichTg({khoa: k0, text, luc, from, nguon}) {
  const [chat, so] = k0.split(':'), kc = khoaTg(chat, so).split(':')[0];
  let c = q1('SELECT * FROM giay_to_cho WHERE khoa=?', kc + ':' + so);
  for (let i = 1; !c && i <= 9; i++) {
    const x = q1('SELECT * FROM giay_to_cho WHERE khoa=?', kc + ':' + (+so - i));
    if (x && q1('SELECT COUNT(*) n FROM anh_cho WHERE cho_id=?', x.id).n > i) c = x;
  }
  const kNhac = 'nhac:' + (c ? c.khoa : kc + ':' + so);
  if (tachMa(text).length && keyGet(kNhac)) { const [ch, m] = keyGet(kNhac).split(':'); botGoi?.('deleteMessage', {chat_id: ch, message_id: +m}).catch(() => {}); run('DELETE FROM keys WHERE name=?', kNhac); }
  if (!c) return;
  text = String(text).slice(0, 8000);
  const pubs = await pubChu();
  const {ten, so_tien: st} = tachChuThich(text), tenTra = ten ? hmac('ten:' + ten) : null;
  const {csTra, bienTra, maTin} = goiYTin(text, ten, true);
  const env = JSON.stringify(await C.niemPhong({chu_thich: str(text, 1000), nguoi_gui_tg: str(from, 80), luc_tg: new Date(c.luc || luc).toISOString(), nguon: str(nguon, 120) || 'Nhóm Telegram'}, pubs));
  run('UPDATE giay_to_cho SET env=?, ten_tra=?, so_tien=?, sdt_tra=?, cs_tra=?, bien_tra=?, ma_tin=? WHERE id=?',
    env, tenTra, tienHopLe(st), JSON.stringify(tachSdt(text).map(x => hmac('sdt:' + x))), JSON.stringify(csTra), JSON.stringify(bienTra), JSON.stringify(maTin), c.id);
  await luuTenTin(text, pubs);
  const n = await ghepLai([c.id]);
  console.log('[bot] tin sửa chú thích: dò lại 1 mục chờ,', n ? 'đã ghép' : 'chưa ghép');
}
// Một lần: ảnh chờ ghép tay (không có mã) mà tin sát trước/sau trong nhóm đã ghép đúng 1 khách -> mượn tin đó
async function ghepLanCanCu() {
  if (keyGet('lan_can_v1') || !keyGet('pub_chu')) return;
  const ids = [];
  for (const c of q("SELECT id,khoa,ma_tin FROM giay_to_cho WHERE cha IS NULL AND EXISTS(SELECT 1 FROM anh_cho WHERE cho_id=giay_to_cho.id) AND luc>?", Date.parse('2026-12-15'))) {
    if (JSON.parse(c.ma_tin || '[]').length) continue;
    const m = /^(.+):(\d+)$/.exec(c.khoa || ''); if (!m) continue;
    const ke = [+m[2] - 1, +m[2] + 1].map(n => m[1] + ':' + n).filter(k => q1('SELECT 1 FROM tg_ma WHERE khoa=?', k));
    const mas = new Set(ke.flatMap(k => q('SELECT ma_kh FROM tg_ma WHERE khoa=?', k).map(r => r.ma_kh)));
    if (mas.size !== 1) continue;
    run('UPDATE giay_to_cho SET cha=? WHERE id=?', ke[0], c.id); ids.push(c.id);
  }
  const n = ids.length ? await ghepLai(ids) : 0;
  keySet('lan_can_v1', String(Date.now()));
  console.log('[hoso] ghép ảnh theo tin sát cạnh:', ids.length, 'mục, ghép được', n);
}
setTimeout(() => ghepLanCanCu().catch(e => console.log('[hoso] ghepLanCanCu', e.message)), 20e3).unref?.();
// Ảnh trong các mục Javis tự ghép (để chủ lọc ảnh bảng báo cáo, KPI bị ghép nhầm vào hồ sơ khách)
R('GET', '/api/chu/anh-tu-dong', ({req}) => {
  CHU(req);
  const rows = q(`SELECT a.id, a.record_id FROM anh a JOIN records r ON r.id=a.record_id
    WHERE r.loai='giay_to' AND json_extract(r.tong,'$.nguoi_gui')='tu_dong' AND r.thay_boi IS NULL ORDER BY r.luc DESC`);
  return {anh: rows.map(r => r.id)};
});
// Chủ bỏ ảnh không liên quan tới khách: xoá ảnh; mục tự ghép (hoặc mục chờ) không còn ảnh nào thì bỏ luôn mục đó
// ---------- Sao lưu lên Google Drive của chủ (rclone, quyền drive.file: chỉ thấy file nó tự tạo) ----------
// Bản sao lưu là CSDL đã mã hoá sẵn, Drive không đọc được nội dung. NAS kéo về từ Drive bằng Cloud Sync.
const RCLONE_CONF = path.join(DATA_DIR, 'rclone.conf'), SAOLUU_TT = path.join(DATA_DIR, 'saoluu.json');
let rcAuth = null;
const rcChay = (args, ms = 60000) => new Promise((ok, no) => execFile('rclone', ['--config', RCLONE_CONF, ...args], {timeout: ms, env: {...process.env, HOME: DATA_DIR}}, (e, so, se) => e ? no(new Error(String(se || e.message).trim().split('\n').pop().slice(0, 200))) : ok(so)));
const ngu = ms => new Promise(r => setTimeout(r, ms));
R('GET', '/api/chu/saoluu', ({req}) => {
  CHU(req); let tt = {}; try { tt = JSON.parse(fs.readFileSync(SAOLUU_TT, 'utf8')); } catch {}
  return {...tt, drive: fs.existsSync(RCLONE_CONF)};
});
R('POST', '/api/chu/saoluu/drive-bat-dau', async ({req}) => {
  CHU(req);
  if (rcAuth) try { rcAuth.proc.kill(); } catch {}
  const proc = spawn('rclone', ['authorize', 'drive', 'eyJzY29wZSI6ImRyaXZlLmZpbGUifQ', '--auth-no-open-browser'], {stdio: ['ignore', 'pipe', 'pipe'], cwd: DATA_DIR, env: {...process.env, HOME: DATA_DIR}});
  const a = rcAuth = {proc, out: ''};
  proc.stdout.on('data', d => { a.out += d; }); proc.stderr.on('data', d => { a.out += d; });
  proc.on('error', () => {});
  setTimeout(() => { try { proc.kill(); } catch {} if (rcAuth === a) rcAuth = null; }, 15 * 60e3).unref();
  let link;
  for (let i = 0; i < 50 && !link; i++) { await ngu(200); link = (a.out.match(/http:\/\/127\.0\.0\.1:53682\/auth\?state=[\w-]+/) || [])[0]; }
  if (!link) throw new Loi(500, 'Không khởi động được bước cấp quyền Drive');
  const g = (await fetch(link, {redirect: 'manual'})).headers.get('location') || '';
  if (!g.startsWith('https://accounts.google.com/')) throw new Loi(500, 'Không lấy được link đăng nhập Google');
  return {link: g};
});
R('POST', '/api/chu/saoluu/drive-xong', async ({req, body}) => {
  const p = CHU(req), a = rcAuth;
  if (!a) throw new Loi(400, 'Bước cấp quyền đã hết hạn, bấm "Kết nối Google Drive" làm lại');
  let u; try { u = new URL(String(body.url || '').trim()); } catch { u = null; }
  if (!u || !['127.0.0.1', 'localhost'].includes(u.hostname) || u.port !== '53682' || !u.searchParams.get('code')) throw new Loi(400, 'Cần dán nguyên địa chỉ trên thanh trình duyệt, dạng http://127.0.0.1:53682/?state=...&code=...');
  await fetch('http://127.0.0.1:53682' + u.pathname + u.search).catch(() => {});
  let tok;
  for (let i = 0; i < 50 && !tok; i++) { tok = (a.out.match(/--->\s*(\{[^\n]*\})\s*<---/) || [])[1]; if (!tok) await ngu(200); }
  try { a.proc.kill(); } catch {} rcAuth = null;
  if (!tok) throw new Loi(400, 'Google chưa trả quyền (địa chỉ cũ hoặc đã dùng), bấm "Kết nối Google Drive" làm lại');
  fs.writeFileSync(RCLONE_CONF, `[gdrive]\ntype = drive\nscope = drive.file\ntoken = ${tok}\n`, {mode: 0o600});
  try { await rcChay(['mkdir', 'gdrive:hoso-saoluu/ngay']); await rcChay(['mkdir', 'gdrive:hoso-saoluu/tuan']); }
  catch (e) { fs.rmSync(RCLONE_CONF, {force: true}); throw new Loi(400, 'Kết nối Drive lỗi: ' + e.message); }
  audit(req, p.u.id, 'ket_noi_drive_saoluu');
  // Đẩy ngay 1 bản đầu, không chờ tới đêm
  spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(ROOT, 'scripts', 'sao-luu.mjs')], {cwd: ROOT, env: process.env, detached: true, stdio: 'ignore'}).unref();
  return {ok: true};
});
R('POST', '/api/chu/saoluu/drive-ngat', ({req}) => { const p = CHU(req); fs.rmSync(RCLONE_CONF, {force: true}); audit(req, p.u.id, 'ngat_drive_saoluu'); return {ok: true}; });
R('POST', '/api/chu/bo-anh', ({req, body}) => {
  const p = CHU(req);
  const ids = Array.isArray(body.anh) ? body.anh.slice(0, 2000).map(String) : [];
  let anh = 0, muc = 0;
  db.exec('BEGIN');
  try {
    for (const id of ids) {
      const a = q1('SELECT record_id FROM anh WHERE id=?', id);
      if (a) {
        run('DELETE FROM anh WHERE id=?', id); anh++;
        const r = q1("SELECT id FROM records WHERE id=? AND loai='giay_to' AND json_extract(tong,'$.nguoi_gui')='tu_dong'", a.record_id);
        if (r && !q1('SELECT 1 FROM anh WHERE record_id=?', r.id)) { run('DELETE FROM records WHERE id=?', r.id); muc++; }
        continue;
      }
      const c = q1('SELECT cho_id FROM anh_cho WHERE id=?', id);
      if (c) {
        run('DELETE FROM anh_cho WHERE id=?', id); anh++;
        if (!q1('SELECT 1 FROM anh_cho WHERE cho_id=?', c.cho_id)) { run('DELETE FROM giay_to_cho WHERE id=?', c.cho_id); muc++; }
      }
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'bo_anh', `${anh} ảnh, ${muc} mục`);
  return {anh, muc};
});
R('GET', '/api/chu/giay-to-cho', ({req, url}) => {
  CHU(req);
  // tat_ca=1: mọi mục (cho Dò lại / đọc chữ ảnh), anh=1: chỉ mục có ảnh; mặc định 500 mục mới nhất kèm gợi ý
  const tatCa = url.searchParams.get('tat_ca') === '1', chiAnh = url.searchParams.get('anh') === '1';
  const rows = q(`SELECT id,luc,ngay,so_tien,env,khoa,ocr FROM giay_to_cho ${chiAnh ? 'WHERE EXISTS(SELECT 1 FROM anh_cho WHERE cho_id=giay_to_cho.id)' : ''} ORDER BY luc DESC ${tatCa ? '' : 'LIMIT 500'}`);
  return {cho: rows.map(({khoa, ocr, ...c}) => ({...c, da_doc: !!ocr, env: JSON.parse(c.env), anh: q('SELECT id FROM anh_cho WHERE cho_id=?', c.id).map(a => a.id), goi_y: tatCa ? [] : goiYLanCan(khoa)}))};
});
R('POST', '/api/chu/giay-to-cho/:id', async ({req, params, body}) => {
  const p = CHU(req);
  const c = q1('SELECT * FROM giay_to_cho WHERE id=?', +params.id);
  if (!c) throw new Loi(404, 'Không còn bộ ảnh này');
  if (body.bo) {
    run('DELETE FROM anh_cho WHERE cho_id=?', c.id); run('DELETE FROM giay_to_cho WHERE id=?', c.id);
    audit(req, p.u.id, 'bo_giay_to', String(c.id)); return {ok: true};
  }
  const ma = chuanMa(body.ma_kh);
  if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) throw new Loi(400, 'Mã khách hàng không hợp lệ');
  const envMa = JSON.stringify(await C.niemPhong({ma_kh: ma, ghep: 'Chủ ghép tay'}, await pubChu()));
  db.exec('BEGIN');
  try { chuyenCho(c, ma, envMa); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
  const ghep_them = await ghepLai();
  audit(req, p.u.id, 'ghep_giay_to', String(c.id) + (ghep_them ? `, kéo theo ${ghep_them}` : ''));
  return {ok: true, ghep_them};
});

// ---------- tĩnh ----------
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json'};
function tinh(req, res, pathname) {
  const f = pathname === '/' ? '/index.html' : /^\/xem\/[A-Za-z0-9_-]+$/.test(pathname) ? '/xem.html' : /^\/pk\/[A-Za-z0-9_-]+$/.test(pathname) ? '/pk.html' : pathname;
  const full = path.resolve(PUB, '.' + decodeURIComponent(f));
  if (!full.startsWith(PUB + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}); return res.end('Không có');
  }
  res.writeHead(200, {'content-type': MIME[path.extname(full)] || 'application/octet-stream', 'cache-control': 'no-cache'});
  fs.createReadStream(full).pipe(res);
}

const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; manifest-src 'self'";
function docBody(req, max) {
  return new Promise((ok, fail) => {
    let n = 0; const parts = [];
    req.on('data', c => { n += c.length; if (n > max) { fail(new Loi(413, 'Dữ liệu quá lớn')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { ok(n ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {}); } catch { fail(new Loi(400, 'JSON hỏng')); } });
    req.on('error', fail);
  });
}

export const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(self)');
  if (COOKIE_SECURE) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  const url = new URL(req.url, 'http://x');
  if (!url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return tinh(req, res, url.pathname);
  }
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, obj) => { res.writeHead(code, {'content-type': 'application/json; charset=utf-8'}); res.end(JSON.stringify(obj)); };
  try {
    const isJavis = url.pathname.startsWith('/api/javis/') || url.pathname === '/api/sheet/day';
    if (req.method === 'POST' && !isJavis && req.headers['x-hoso'] !== '1') throw new Loi(403, 'Thiếu header chống giả mạo');
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(url.pathname);
      if (!m) continue;
      const body = req.method === 'POST' ? await docBody(req, url.pathname === '/api/chu/giay-to' ? 400e6 : url.pathname === '/api/phieu' ? 25e6 : url.pathname === '/api/chu/chia-se' ? 160e6 : url.pathname === '/api/thuchi/nhap' ? 60e6 : (isJavis ? 5e6 : 1e6)) : {};
      const kq = await r.fn({req, res, body, url, params: m.groups || {}});
      if (kq === DA_GUI) return;
      return send(200, kq);
    }
    throw new Loi(404, 'Không có API này');
  } catch (e) {
    if (!(e instanceof Loi)) console.error(e);
    send(e instanceof Loi ? e.code : 500, {loi: e instanceof Loi ? e.message : 'Lỗi máy chủ'});
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, HOST, () => console.log(`[hoso] chạy tại http://${HOST}:${PORT} (dữ liệu: ${DATA_DIR})`));
  const NHOM = String(ENV.NHOM_ANH || '').split(',').map(x => x.trim()).filter(Boolean);
  if (ENV.TELEGRAM_BOT_TOKEN && NHOM.length) {
    const bot = chayBot({token: ENV.TELEGRAM_BOT_TOKEN, nhom: [...new Set([...NHOM, ...NHOM_THU_CHI_GOC, ...NHOM_KHO_NHAP_GOC, ...NHOM_KHO_XUAT_GOC])], chu: ENV.TELEGRAM_CHAT_ID || '', api: ENV.TELEGRAM_API || undefined,
      CHO_CHU: +(ENV.BOT_CHO_CHU_MS || 5 * 60e3), DONG_SAU: +(ENV.BOT_DONG_SAU_MS || 10 * 60e3),
      offsetGet: () => keyGet('tg_offset'), offsetSet: o => keySet('tg_offset', String(o)), bao: baoTelegram,
      // Nhóm có bot nhưng chưa nằm trong NHOM_ANH: chỉ ghi id + tên nhóm (không ghi tin) và báo chủ 1 lần
      laNhom: (id, ten) => { const k = 'tg_la:' + id; if (keyGet(k) === null) { keySet(k, JSON.stringify({ten, luc: now()})); baoTelegram(`Bot đang ở nhóm "${ten}" (id ${id}) nhưng nhóm này CHƯA nằm trong danh sách bot đọc, tin trong nhóm đang bị bỏ qua. Nhắn Javis để thêm nhóm.`); } },
      suaTin: x => { const id = khoaTg(...x.khoa.split(':')).split(':')[0], lk = loaiNhomKho(id); return lk ? suaKho(x, lk) : NHOM_THU_CHI.includes(id) ? suaThuChi(x) : suaChuThichTg(x); },
      xuLy: async (b, layAnh) => {
        const [chat, msg] = b.khoa.split(':');
        const khoa = khoaTg(chat, msg);
        if (NHOM_THU_CHI.includes(khoa.split(':')[0])) return luuThuChi(b, khoa, layAnh);
        { const lk = loaiNhomKho(khoa.split(':')[0]); if (lk) return luuKho(b, khoa, layAnh, lk); }
        if (q1('SELECT 1 FROM tg_da WHERE khoa=?', khoa)) return;
        const pubs = await pubChu(), anh = [], ghiAm = [];
        const boLo = [];
        for (const t of b.anh) {
          const tep = typeof t === 'string' ? {id: t, mime: 'image/jpeg'} : t;
          // Bot API chỉ tải được tệp <= 20MB: tệp lớn hơn ghi chú lại để chủ biết mà forward/nạp bản xuất
          if (tep.size > +(ENV.TEP_MAX || 20e6)) { boLo.push(`${tep.ten || tep.mime} ${Math.round(tep.size / 1e6)}MB`); continue; }
          // Ghi âm: gắn mã tệp để kết quả chấm Gemini tìm về đúng bản ghi
          const maTep = /^audio\//.test(tep.mime || '') ? crypto.randomUUID() : null;
          try { const buf = await layAnh(tep.id); anh.push(JSON.stringify(await C.niemPhong({src: `data:${tep.mime};base64,` + buf.toString('base64'), ten: tep.ten || null, ...(maTep ? {ma_tep: maTep} : {})}, pubs))); buf.fill(0); if (maTep) ghiAm.push([tep, maTep]); }
          catch (e) { boLo.push(`${tep.ten || tep.mime} (${e.message})`); }
        }
        if (boLo.length) b.chu_thich = [b.chu_thich, `[Bot chưa tải được ${boLo.length} tệp quá lớn: ${boLo.join(', ')}. Cần nạp bằng bản xuất Telegram Desktop.]`].filter(Boolean).join('\n');
        const cha = b.cha ? khoaTg(...b.cha.split(':')) : null;
        const r = await catGiayTo({khoa, chu_thich: b.chu_thich, luc: b.luc, nguoi_gui: b.from, nguon: b.nguon, cha}, anh);
        if (r.ghep) await ghepLai();
        if (!r.trung && !r.bo_qua) for (const [tep, maTep] of ghiAm) {
          try { await xepCham(tep, maTep, {ma_kh: r.mas || [], nguon: b.nguon, nguoi_gui_tg: b.from, luc_tg: new Date(b.luc).toISOString(), ten: tep.ten || null}, pubs); }
          catch (e) { console.log('[cham] không xếp được', e.message); }
        }
        // Nhóm: ảnh/tệp không nhận ra khách -> bot trả lời ngay dưới tin nhắc thêm mã (tin cũ quá 6 giờ thì thôi)
        const loaiNhac = botGoi ? canNhac(b, r, cha) : null;
        if (loaiNhac) {
          try {
            const m = await botGoi('sendMessage', {chat_id: chat, ...tinNhac(b, loaiNhac), reply_parameters: {message_id: +msg, allow_sending_without_reply: true}});
            run('UPDATE giay_to_cho SET nhac=? WHERE khoa=?', `${chat}:${m.message_id}`, khoa); keySet('nhac:' + khoa, `${chat}:${m.message_id}`);
          } catch (e) { console.log('[bot] không nhắc được thiếu mã', e.message); }
        }
        if (b.laChu) baoTelegram(r.trung ? 'Tin này đã có trong app.' : r.bo_qua ? 'Tin ngắn, không có tên hay SĐT khách: bỏ qua.'
          : r.ghep ? `Đã lưu vào lịch sử ${r.so_khach} khách.` : 'Đã lưu, chưa nhận ra khách: vào tab Giấy tờ, mục Chờ ghép tay để gắn mã KH.');
      }});
    botGoi = bot.goi;
    console.log('[hoso] bot nhóm ảnh đang đọc', NHOM.length, 'nhóm');
    // Khởi động lại (cập nhật app): cất hết các bộ ảnh đang gom dở rồi mới tắt, để không mất ảnh
    let tat = false;
    for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => {
      if (tat) return; tat = true;
      const hen = setTimeout(() => process.exit(0), 80e3);
      try { await bot.dung(); } catch (e) { console.log('[hoso] lỗi cất bộ ảnh khi tắt', e.message); }
      clearTimeout(hen); process.exit(0);
    });
  }
}
