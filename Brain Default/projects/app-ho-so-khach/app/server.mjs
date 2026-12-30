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
import {tenTheoMa, maHopLe} from './public/giayto.js';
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
// chủ 28/12: GỠ MÃ HOÁ. Máy chủ có cặp khoá riêng "may": mọi gói niêm phong mới (form, app, bot) đều thêm người nhận "may",
// nên máy chủ và Javis đọc được toàn bộ hồ sơ. File khoá nằm cạnh pepper, phải chép kèm khi chuyển máy.
const khoaMayFile = path.join(DATA_DIR, 'khoa-may.json');
if (!fs.existsSync(khoaMayFile)) {
  const {publicKey, privateKey} = crypto.generateKeyPairSync('rsa', {modulusLength: 3072, publicExponent: 65537});
  fs.writeFileSync(khoaMayFile, JSON.stringify({pub: publicKey.export({format: 'jwk'}), priv: privateKey.export({format: 'jwk'})}), {mode: 0o600});
}
const KHOA_RSA_MAY = JSON.parse(fs.readFileSync(khoaMayFile, 'utf8'));
C.datKhoaMay(await C.nhapCongKhai(KHOA_RSA_MAY.pub));
const PRIV_MAY = await globalThis.crypto.subtle.importKey('jwk', KHOA_RSA_MAY.priv, C.RSA, false, ['decrypt']);
// mở 1 gói niêm phong bằng khoá máy (gói mới có keys.may; gói cũ đã được chủ cấp khoá qua bảng khoa_may)
export async function moMay(env, tham) {
  const e = await envDay(env);
  if (!e?.keys?.may && tham) { const r = q1('SELECT k FROM khoa_may WHERE bang=? AND rid=? AND cot=?', tham.bang, String(tham.rid), tham.cot || 'env'); if (r) e.keys = {...e.keys, may: r.k}; }
  return C.moNiemPhong(e, 'may', PRIV_MAY);
}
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
try { db.exec('ALTER TABLE giay_to_cho ADD COLUMN chi_ma INTEGER'); } catch {} // ghi âm: chỉ ghép theo mã trong ghi chú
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
CREATE INDEX IF NOT EXISTS i_kho_dong_cho ON kho_dong(ten_chuan) WHERE vt_id IS NULL;
CREATE TABLE IF NOT EXISTS bg_link(token TEXT PRIMARY KEY, ten TEXT NOT NULL, vai TEXT NOT NULL, thu_hoi INTEGER DEFAULT 0, tao_luc INTEGER, luot INTEGER DEFAULT 0, gui_cuoi INTEGER);
CREATE TABLE IF NOT EXISTS bg_phieu(id INTEGER PRIMARY KEY, record_id INTEGER, token TEXT, nguoi TEXT, buoc TEXT NOT NULL, cha_id INTEGER, ma_tra TEXT NOT NULL, ngay TEXT NOT NULL, luc INTEGER NOT NULL, env_k TEXT);
CREATE INDEX IF NOT EXISTS i_bg_ngay ON bg_phieu(ngay);
CREATE INDEX IF NOT EXISTS i_bg_ma ON bg_phieu(ma_tra);
CREATE INDEX IF NOT EXISTS i_bg_cha ON bg_phieu(cha_id);
CREATE TABLE IF NOT EXISTS bg_hoan(id INTEGER PRIMARY KEY, token TEXT, vai TEXT, nguoi TEXT NOT NULL, ma_tra TEXT NOT NULL, ngay TEXT NOT NULL, luc INTEGER NOT NULL, env_k TEXT, trang_thai TEXT NOT NULL DEFAULT 'cho_duyet', duyet_nguoi TEXT, duyet_luc INTEGER, duyet_k TEXT, chi_nguoi TEXT, chi_luc INTEGER, chi_k TEXT);
CREATE INDEX IF NOT EXISTS i_bg_hoan_ma ON bg_hoan(ma_tra);`);
try { db.exec('ALTER TABLE bg_hoan ADD COLUMN nguoi_bao TEXT'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN muc TEXT'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN tk_loai TEXT'); } catch {}
// tên dịch vụ đã làm (gói mã hoá riêng, không có tiền) để CSKH tra cứu mà không thấy tiền
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN dv_k TEXT'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN sp_xuat_luc INTEGER'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN sp_xuat_nguoi TEXT'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN sp_thieu INTEGER DEFAULT 0'); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN sp_xuat_k TEXT'); } catch {}
try { db.exec('ALTER TABLE bg_link ADD COLUMN nguoi TEXT'); } catch {}
// Telegram Mini App: link gắn với 1 tài khoản Telegram + 1 máy (khoá link niêm phong cho máy đó, máy chủ không đọc được)
for (const c of ['tg_id TEXT', 'tg_pub TEXT', 'tg_kenv TEXT', 'tg_kid TEXT', 'tg_ten TEXT', 'tg_luc INTEGER', 'tg_may TEXT']) try { db.exec('ALTER TABLE bg_link ADD COLUMN ' + c); } catch {}
// lead dùng link form (chủ 26/12): link tele có cờ lead thêm tab Báo cáo team, link tư vấn có cờ lead thêm tab Khách hôm nay
for (const c of ['lead INTEGER DEFAULT 0', 'team TEXT', 'ctv INTEGER DEFAULT 0', 'c2c TEXT']) try { db.exec('ALTER TABLE bg_link ADD COLUMN ' + c); } catch {}
// tiền xe tele sửa sau khi gửi phiếu (chủ 28/12: tới cửa mới biết tiền xe). Mã hoá K, máy chủ không đọc số tiền
db.exec('CREATE TABLE IF NOT EXISTS bg_xe(goc_id INTEGER PRIMARY KEY, env_k TEXT NOT NULL, nguoi TEXT, luc INTEGER, so_sua INTEGER DEFAULT 0)');
db.exec('CREATE TABLE IF NOT EXISTS tg_cho(tg_id TEXT PRIMARY KEY, ten_tg TEXT, username TEXT, ten_khai TEXT, vai_khai TEXT, pub TEXT, luc INTEGER)');
try { db.exec('ALTER TABLE users ADD COLUMN bg_token TEXT'); } catch {}
// CSKH nhận khách về mình chăm: mỗi mã khách (băm) thuộc 1 tài khoản CSKH
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN sdt_goi TEXT'); } catch {} // SĐT niêm phong riêng cho CSKH (nút gọi/Zalo)
db.exec('CREATE TABLE IF NOT EXISTS cs_nhan(ma_tra TEXT PRIMARY KEY, user_id INTEGER NOT NULL, luc INTEGER NOT NULL)');
// khách cũ trong kho hồ sơ chủ đồng bộ sang cho CSKH: chỉ mã băm, gói K (mã, tên, ngày đến, tên dịch vụ), ngày đến để lọc theo ngày
db.exec('CREATE TABLE IF NOT EXISTS cs_cu(id INTEGER PRIMARY KEY, ma_tra TEXT UNIQUE NOT NULL, env_k TEXT NOT NULL, sdt_goi TEXT, cuoi TEXT, luc INTEGER NOT NULL)');
try { db.exec('ALTER TABLE cs_cu ADD COLUMN env_ten TEXT'); } catch {} // chủ 29/12: danh bạ tên nhỏ (mã hoá K) để CSKH tìm theo tên
db.exec('CREATE TABLE IF NOT EXISTS cs_cu_ngay(ma_tra TEXT NOT NULL, ngay TEXT NOT NULL, PRIMARY KEY(ma_tra, ngay))');
db.exec('CREATE INDEX IF NOT EXISTS i_cscu_ngay ON cs_cu_ngay(ngay)');
// hồ sơ CSKH cũ trên Google Sheet (trước khi có app): lưu riêng env_bang, không đè bản đồng bộ kho
try { db.exec('ALTER TABLE cs_cu ADD COLUMN env_bang TEXT'); } catch {}
db.exec('CREATE TABLE IF NOT EXISTS cs_bang_ngay(ma_tra TEXT NOT NULL, ngay TEXT NOT NULL, PRIMARY KEY(ma_tra, ngay))');
db.exec('CREATE INDEX IF NOT EXISTS i_csbang_ngay ON cs_bang_ngay(ngay)');
db.exec('CREATE TABLE IF NOT EXISTS cs_bi_danh(an_tra TEXT PRIMARY KEY, ma_tra TEXT NOT NULL)'); // băm SĐT (bằng khoá K, máy chủ không đọc được số) -> khách
// Phiếu khách ký: ảnh từng phiếu gắn vào lần khách đến (goc_id = phần tele / lễ tân gốc). Máy chủ chỉ biết phiếu số mấy đã có ảnh
db.exec('CREATE TABLE IF NOT EXISTS bg_ky(id INTEGER PRIMARY KEY, goc_id INTEGER NOT NULL, phieu_id INTEGER NOT NULL, vai TEXT, nguoi TEXT, luc INTEGER, record_id INTEGER)');
db.exec('CREATE INDEX IF NOT EXISTS bg_ky_goc ON bg_ky(goc_id)');
// Hoàn thiện hồ sơ (điều dưỡng bấm): chỉ đóng được khi đủ ảnh phiếu bắt buộc
for (const c of ['tra INTEGER DEFAULT 0', 'tra_ly_do TEXT', 'tra_nguoi TEXT', 'tra_luc INTEGER']) try { db.exec('ALTER TABLE bg_ky ADD COLUMN ' + c); } catch {}
// bản ảnh hồ sơ mã bằng khoá bàn giao (K) để lễ tân xem lại, kiểm ảnh trước khi đóng hồ sơ
db.exec('CREATE TABLE IF NOT EXISTS bg_ky_k(id INTEGER PRIMARY KEY, ky_id INTEGER NOT NULL, goc_id INTEGER NOT NULL, kid TEXT, env TEXT NOT NULL)');
// đánh dấu phiếu ký đã được máy chủ (chủ) chuyển bản ảnh sang khoá K hiện hành, kể cả khi không khớp được ảnh nào
// chủ 28/12: bản ảnh CCCD lễ tân chụp, mã bằng khoá bàn giao, chỉ link lead điều dưỡng lấy được
db.exec('CREATE TABLE IF NOT EXISTS bg_gt_k(id INTEGER PRIMARY KEY, phieu_id INTEGER NOT NULL, goc_id INTEGER, kid TEXT, env TEXT NOT NULL, luc INTEGER)');
// chủ 30/12: ghi âm tư vấn của khách KHÔNG CHỐT, mã bằng khoá bàn giao để tele của khách + lead tele nghe (không kèm chấm)
db.exec('CREATE TABLE IF NOT EXISTS bg_ga_k(id INTEGER PRIMARY KEY, phieu_id INTEGER NOT NULL, goc_id INTEGER NOT NULL, kid TEXT, env TEXT NOT NULL, luc INTEGER)');
db.exec('CREATE INDEX IF NOT EXISTS bg_ga_k_goc ON bg_ga_k(goc_id)');
db.exec('CREATE TABLE IF NOT EXISTS bg_ky_cv(ky_id INTEGER NOT NULL, kid TEXT NOT NULL, PRIMARY KEY(ky_id,kid))');
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN co_coc INTEGER DEFAULT 0'); } catch {}
db.exec('CREATE TABLE IF NOT EXISTS bg_ht(goc_id INTEGER PRIMARY KEY, ma_tra TEXT, nguoi TEXT, luc INTEGER, xong INTEGER DEFAULT 0, thu_luc INTEGER)');
try { db.exec('ALTER TABLE bg_ht ADD COLUMN bao TEXT'); } catch {} // "mã - tên" để bot nhắc hồ sơ thiếu (chỉ mã + tên, đúng mức tin nhóm)
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN vong INTEGER DEFAULT 1'); } catch {}
// stt = thứ tự bill bán của khách (chủ 27/12): tư vấn và điều dưỡng đánh số nối tiếp. vong của tư vấn vẫn là 1 (lần đầu) / 2 (chốt thêm) cho logic cũ
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN stt INTEGER'); } catch {}
// Số tiền mở riêng (chủ chốt 27/12/2026): máy nhân viên tính từ phiếu, gửi riêng phần số tiền để bot, báo cáo đọc được.
// Tên khách, SĐT, ảnh, ghi âm, ghi chú vẫn mã hoá. tien_luc NULL = phiếu cũ chưa đồng bộ.
for (const c of ['tien_tong INTEGER', 'tien_thu INTEGER', 'tien_coc INTEGER', 'tien_no INTEGER', 'tien_dv INTEGER', 'tien_xn INTEGER', 'tien_pp INTEGER', 'tien_ten TEXT', 'tien_luc INTEGER']) try { db.exec('ALTER TABLE bg_phieu ADD COLUMN ' + c); } catch {}
try { db.exec('ALTER TABLE bg_phieu ADD COLUMN khong_chot INTEGER DEFAULT 0'); } catch {} // điều dưỡng bán không chốt / hẹn lại: chỉ lưu log, không trừ kho, không tiền
for (const c of ['thieu_gt INTEGER DEFAULT 0', 'so_sua INTEGER DEFAULT 0', 'sua_luc INTEGER', 'thu_sau INTEGER DEFAULT 0', 'da_thu_luc INTEGER', 'da_thu_nguoi TEXT', 'da_thu_k TEXT', 'con_no INTEGER DEFAULT 0', 'hen_thu TEXT', 'co_bill INTEGER DEFAULT 0', 'thu_du INTEGER DEFAULT 0', 'so_am INTEGER DEFAULT 0', 'bao_k TEXT']) try { db.exec('ALTER TABLE bg_phieu ADD COLUMN ' + c); } catch {}
// Dọn số tiền đọc nhầm quá lớn (vượt giới hạn số JS) từ lần đọc chữ ảnh trước
// Kế toán đối chiếu: ảnh bill niêm phong riêng cho khoá kế toán (kt), dấu Khớp/Lệch từng phiếu
db.exec('CREATE TABLE IF NOT EXISTS kt_bill(id INTEGER PRIMARY KEY, phieu_id INTEGER NOT NULL, luc INTEGER, env TEXT NOT NULL)');
db.exec('CREATE INDEX IF NOT EXISTS i_ktbill_phieu ON kt_bill(phieu_id)');
db.exec('CREATE TABLE IF NOT EXISTS kt_dc(phieu_id INTEGER PRIMARY KEY, tt TEXT, ly_do TEXT, nguoi TEXT, luc INTEGER)');
// số hiệu tin bot gửi vào nhóm, gắn theo mã khách trong tin (chủ 27/12): xoá khách test thì bot xoá luôn tin nhóm (Telegram chỉ cho xoá trong 48 giờ)
// khách đang ở bộ phận nào (chủ 27/12): lễ tân / tư vấn / điều dưỡng tích chọn khách là ghi 'đang tiếp nhận', gửi phiếu xong thì phiếu thay thế
db.exec('CREATE TABLE IF NOT EXISTS bg_nhan(cha_id INTEGER NOT NULL, buoc TEXT NOT NULL, token TEXT NOT NULL, nguoi TEXT, luc INTEGER NOT NULL, PRIMARY KEY(cha_id,buoc,token))');
try { db.exec('ALTER TABLE bg_nhan ADD COLUMN ghi TEXT'); } catch {}
db.exec('CREATE TABLE IF NOT EXISTS bg_bao_hen(phieu_id INTEGER PRIMARY KEY, luc INTEGER NOT NULL)');
// chủ 28/12: kết quả tư vấn khách CTV (mã khác KH + số) báo nhóm "Khách hàng Legacy - Đại Nam"; k = mã hoá máy {kq, tong, ly, nguoi}
db.exec('CREATE TABLE IF NOT EXISTS bg_legacy(phieu_id INTEGER PRIMARY KEY, goc_id INTEGER NOT NULL, k TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS bg_legacy_tin(goc_id INTEGER PRIMARY KEY, chat TEXT, msg INTEGER, trang TEXT, luc INTEGER)'); // tư vấn cọc / hẹn lại đã báo nhóm bàn giao (chống báo trùng, báo bù)
try { db.exec('ALTER TABLE bg_bao_hen ADD COLUMN ly TEXT'); } catch {} // chủ 28/12: lý do khách fail vòng tư vấn (mã hoá khoá máy chủ), hiện cho tele phụ trách
// (28/12 chiều) bỏ lệnh tự đánh dấu phiếu tư vấn đã báo lúc khởi động: nó làm khách fail không bao giờ được báo bù
db.exec('CREATE TABLE IF NOT EXISTS kt_tin(phieu_id INTEGER PRIMARY KEY, chat TEXT NOT NULL, msg INTEGER NOT NULL, tra_loi INTEGER, luc INTEGER NOT NULL)');
// chia doanh số tư vấn (chủ 30/12): phiếu tư vấn chia tiền cho 1-2 tư vấn hỗ trợ, người giữ form còn phần còn lại
db.exec('CREATE TABLE IF NOT EXISTS bg_chia(phieu_id INTEGER NOT NULL, nguoi TEXT NOT NULL, tien INTEGER NOT NULL, PRIMARY KEY(phieu_id,nguoi))');
db.exec('CREATE TABLE IF NOT EXISTS bg_tin(chat TEXT NOT NULL, msg INTEGER NOT NULL, ma_tra TEXT NOT NULL, luc INTEGER NOT NULL, PRIMARY KEY(chat,msg,ma_tra))');
// chủ 28/12: lưu lịch sử MỌI tin bot gửi/sửa/xoá trên Telegram, chữ thường (không mã hoá) để tra lại và xoá đúng tin. Giữ 90 ngày.
db.exec('CREATE TABLE IF NOT EXISTS bot_log(id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, kieu TEXT NOT NULL, chat TEXT, msg INTEGER, text TEXT, ok INTEGER DEFAULT 1, loi TEXT)');
db.exec('CREATE INDEX IF NOT EXISTS bot_log_luc ON bot_log(luc)');
function ghiBotLog(kieu, tham, kq, loi) {
  try {
    const ms = [kq].flat().filter(m => m && m.message_id);
    const text = String(tham?.text || tham?.caption || (tham?.media ? [].concat(tham.media).map(x => x.caption || '[' + (x.type || 'tệp') + ']').join(' | ') : '') || '').slice(0, 8000);
    const msg = ms[0]?.message_id || tham?.message_id || null;
    db.prepare('INSERT INTO bot_log(luc,kieu,chat,msg,text,ok,loi) VALUES(?,?,?,?,?,?,?)').run(Date.now(), kieu, tham?.chat_id != null ? String(tham.chat_id) : null, msg, text, loi ? 0 : 1, loi ? String(loi).slice(0, 300) : null);
    if (Math.random() < 0.01) db.prepare('DELETE FROM bot_log WHERE luc<?').run(Date.now() - 90 * 864e5);
  } catch {}
}
db.exec('CREATE INDEX IF NOT EXISTS bg_tin_ma ON bg_tin(ma_tra)');
// chủ 27/12: tele lên lịch xa (sau ngày mai) thì bot hoãn tin bàn giao tới 20h tối hôm trước ngày hẹn. Nội dung tin mã hoá bằng khoá máy chủ, gửi xong xoá
db.exec('CREATE TABLE IF NOT EXISTS bg_hen_bao(ma_tra TEXT PRIMARY KEY, gui_luc INTEGER NOT NULL, enc TEXT NOT NULL)');
// ngày hẹn của khách (chỉ mã băm + ngày) để bot giữ tin trong nhóm tới hết ngày hẹn
db.exec('CREATE TABLE IF NOT EXISTS bg_hen_ngay(ma_tra TEXT PRIMARY KEY, ngay TEXT NOT NULL)');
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
// Phiếu công dịch vụ: điều dưỡng ghi sau ca (công người làm, đồ bán, vật tư tiêu hao)
for (const c of ["kieu TEXT DEFAULT 'thuong'", 'vai TEXT', 'nguoi TEXT']) { try { db.exec('ALTER TABLE kho_mau ADD COLUMN ' + c); } catch {} }
// Đề xuất thu chi + quỹ chi nhanh lễ tân (giống phê duyệt Lark): nhân viên gửi qua link, quản lý duyệt, chi, gửi bill lại
db.exec(`CREATE TABLE IF NOT EXISTS dx_link(token TEXT PRIMARY KEY, ten TEXT NOT NULL, phong TEXT NOT NULL, k_env TEXT NOT NULL, thu_hoi INTEGER DEFAULT 0, tao_luc INTEGER, luot INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS dx_phieu(id INTEGER PRIMARY KEY, so TEXT UNIQUE, luc INTEGER NOT NULL, ngay TEXT NOT NULL, token TEXT NOT NULL, phong TEXT NOT NULL, nguoi TEXT NOT NULL,
  loai TEXT NOT NULL, tieu_de TEXT NOT NULL, noi_dung TEXT, danh_muc TEXT, tien INTEGER NOT NULL DEFAULT 0, trang_thai TEXT NOT NULL,
  duyet_nguoi TEXT, duyet_luc INTEGER, ly_do TEXT, hang_luc INTEGER, chi_nguoi TEXT, chi_luc INTEGER, ghi_chu_chi TEXT, bu_cho TEXT, bu_id INTEGER);
CREATE TABLE IF NOT EXISTS dx_tep(id INTEGER PRIMARY KEY, phieu_id INTEGER NOT NULL, loai TEXT NOT NULL, env TEXT NOT NULL, luc INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS dx_phieu_tt ON dx_phieu(trang_thai, luc);
CREATE INDEX IF NOT EXISTS dx_tep_p ON dx_tep(phieu_id);`);
for (const c of ["nhom TEXT DEFAULT 'thu_chi'", 'doi_tuong TEXT', 'tp TEXT', "nguon TEXT DEFAULT 'dx'", 'np_tu TEXT', 'np_den TEXT', 'np_loai TEXT']) { try { db.exec('ALTER TABLE dx_phieu ADD COLUMN ' + c); } catch {} }
try { db.exec('ALTER TABLE kho_link ADD COLUMN token_duyet TEXT'); } catch {}
try { db.exec('ALTER TABLE kho_link ADD COLUMN nhom_tg TEXT'); } catch {}
try { db.exec('ALTER TABLE kho_phieu ADD COLUMN tra TEXT'); } catch {}
for (const c of ['bg_token TEXT', 'thay_cho INTEGER']) { try { db.exec('ALTER TABLE kho_phieu ADD COLUMN ' + c); } catch {} }
for (const c of ['link TEXT', 'nguoi_duyet TEXT', 'duyet_luc INTEGER']) { try { db.exec('ALTER TABLE kho_phieu ADD COLUMN ' + c); } catch {} }
for (const c of ["kieu TEXT DEFAULT 'thuong'", 'dich_vu TEXT', 'gio_vao TEXT', 'gio_ra TEXT', 'cong TEXT', 'nguoi_ban TEXT']) { try { db.exec('ALTER TABLE kho_phieu ADD COLUMN ' + c); } catch {} }
try { db.exec('ALTER TABLE kho_vt ADD COLUMN ma TEXT'); } catch {} // mã vật tư theo file kho
// Hai kho trên cùng sổ: 'tong' (kho tổng) và 'mini' (kho lễ tân cầm sẵn để giao nhanh cho khách)
try { db.exec("ALTER TABLE kho_dong ADD COLUMN kho TEXT NOT NULL DEFAULT 'tong'"); } catch {}
try { db.exec('ALTER TABLE kho_vt ADD COLUMN mini INTEGER NOT NULL DEFAULT 0'); } catch {} // có để ở kho mini lễ tân
try { db.exec('ALTER TABLE kho_vt ADD COLUMN dm_mini REAL'); } catch {} // định mức kho mini (bù về mức này)
try { db.exec('CREATE INDEX IF NOT EXISTS i_kho_dong_kho ON kho_dong(kho, vt_id)'); } catch {}
// Mục lớn để kho tìm nhanh: sản phẩm, vật tư, thuốc, văn phòng, khác
const KHO_MUC = {san_pham: 'Sản phẩm', vat_tu: 'Vật tư', thuoc: 'Thuốc', van_phong: 'Văn phòng', khac: 'Khác'};
try { db.exec('ALTER TABLE kho_vt ADD COLUMN muc TEXT'); } catch {}
try { db.exec('ALTER TABLE kho_vt ADD COLUMN vi_tri INTEGER'); } catch {} // vị trí để hàng 1-10
db.exec('CREATE TABLE IF NOT EXISTS kho_vt_anh(vt_id INTEGER PRIMARY KEY, nho TEXT NOT NULL, lon TEXT NOT NULL, luc INTEGER NOT NULL, nguoi TEXT)');
run(`UPDATE kho_vt SET muc=CASE WHEN nhom IN ('Bán','Hàng hóa/sản phẩm') THEN 'san_pham' WHEN nhom LIKE 'Thuốc%' THEN 'thuoc' WHEN nhom='Khác' THEN 'khac' ELSE 'vat_tu' END WHERE muc IS NULL`);
// Phiếu nhập kho theo hoá đơn: bắt buộc ảnh hoá đơn, bill thanh toán gắn sau cũng được. Ảnh niêm phong bằng khoá chủ.
db.exec(`CREATE TABLE IF NOT EXISTS kho_hd(id INTEGER PRIMARY KEY, so TEXT UNIQUE, luc INTEGER NOT NULL, ngay TEXT NOT NULL, ncc TEXT, so_hd TEXT, tien REAL, ghi_chu TEXT,
  nguoi TEXT, tao_boi INTEGER, hd_env TEXT NOT NULL, bill_env TEXT, bill_luc INTEGER, bill_nguoi TEXT, huy INTEGER NOT NULL DEFAULT 0, huy_ly_do TEXT)`);
const khongDauKho = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const VAI_CONG = ['Phẫu thuật viên', 'Phụ mổ chính', 'Chạy ngoài', 'HSCC', 'Khám trước mổ'];
function vtTheoTen(ten, nhom) {
  const [chinh, ...bd] = ten.split('|');
  for (const t of [chinh, ...bd]) { const r = q1('SELECT k.vt_id FROM kho_ten k JOIN kho_vt v ON v.id=k.vt_id WHERE k.ten_chuan=?', chuanTenVt(t)); if (r) return r.vt_id; }
  const r = q1('SELECT id FROM kho_vt WHERE ten=?', chinh); if (r) return r.id;
  const id = Number(run('INSERT INTO kho_vt(ten,nhom,tao_luc) VALUES(?,?,?)', chinh, nhom, now()).lastInsertRowid);
  for (const t of [chinh, ...bd]) run('INSERT OR IGNORE INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', chuanTenVt(t), id);
  return id;
}
// Mẫu "Công dịch vụ" theo tờ giấy đang dùng (chạy 1 lần). Chủ sửa món trong Kho > Mẫu phiếu.
if (!keyGet('seed_mau_cong_dv')) {
  const BAN = ['Thuốc muối|thuoc ngam', 'Kem hồng|kem hong', 'Dung dịch vệ sinh|ddvs', 'Thụt|thuoc thut', 'Băng vệ sinh|bvs', 'Tụ huyết|thuoc tu huyet'];
  const DUNG = ['Mũ con sâu', 'Áo phẫu thuật', 'Xăng không lỗ', 'Tấm trải nylon|tam trai nylong', 'Gạc phẫu thuật|gac pt', 'Găng phẫu thuật 6.5|gang 6.5', 'Găng phẫu thuật 7.0|gang 7.0|gang 7',
    'Dao 15', 'Kim lấy thuốc', 'Chỉ vicryl 02|vicryl 02|chi vicyl 02', 'Chỉ vicryl 03|vicryl 03|chi vicyl 03', 'Chỉ Caresorb 06|caresorb 06', 'Chỉ Caresorb 05|caresorb 05|chi mono 05',
    'Bơm 20ml|bom 20', 'Bơm 10ml|bom 10', 'Bơm 5ml|bom 5', 'Bơm 1ml|bom 1', 'Bơm Bbraun 1ml', 'Gạc|goi gac', 'Mỏ vịt nhựa', 'Tranexamic|trasamin|traxamin|transamin', 'Kim luồn 22G|kim luon 22g',
    'Efferalgan|efferagan', 'Que thử thai', 'Tetracyclin', 'Lidocain', 'Adrenalin', 'Voltaren', 'Bút định hình', 'Natri clorid 0,9% 500ml|natri clorid|nacl 0,9%', 'Glucose 5%',
    'Dây truyền dịch', 'Paracetamol|paracetamon', 'Solumedrol', 'Oxytocin', 'Metronidazol'];
  const ds = [...BAN.map(t => ({vt_id: vtTheoTen(t, 'Bán'), sl: null, loai: 'ban'})), ...DUNG.map(t => ({vt_id: vtTheoTen(t, 'Phòng mổ'), sl: null, loai: 'dung'}))];
  const thay = new Set(), ds2 = ds.filter(x => !thay.has(x.vt_id) && thay.add(x.vt_id));
  run("INSERT INTO kho_mau(ten,loai,ds,an,tao_luc,kieu,vai) VALUES(?,?,?,0,?,'cong_dv',?)", 'Công dịch vụ', 'dung', JSON.stringify(ds2), now(), JSON.stringify(VAI_CONG));
  keySet('seed_mau_cong_dv', '1');
}
// Thêm vai HSCC (hồi sức cấp cứu) vào mẫu công đang dùng + tên Bác sĩ Yến vào danh sách nhân sự (chạy 1 lần, 23/12)
if (!keyGet('seed_cong_hscc')) {
  for (const m of q("SELECT id, vai FROM kho_mau WHERE kieu='cong_dv'")) { const v = m.vai ? JSON.parse(m.vai) : [...VAI_CONG]; if (!v.includes('HSCC')) { v.push('HSCC'); run('UPDATE kho_mau SET vai=? WHERE id=?', JSON.stringify(v), m.id); } }
  if (keyGet('kho_nhan_su') !== null) { const ns = JSON.parse(keyGet('kho_nhan_su')); if (!ns.some(x => (x.ten || x) === 'Bác sĩ Yến')) { ns.push({ten: 'Bác sĩ Yến', nhom: 'HSCC'}); keySet('kho_nhan_su', JSON.stringify(ns)); } }
  keySet('seed_cong_hscc', '1');
}
// Danh sách HSCC + vai "Khám trước mổ" (chủ 27/12, chạy 1 lần)
if (!keyGet('seed_hscc_2712')) {
  for (const m of q("SELECT id, vai FROM kho_mau WHERE kieu='cong_dv'")) { const v = m.vai ? JSON.parse(m.vai) : [...VAI_CONG]; if (!v.includes('Khám trước mổ')) { v.push('Khám trước mổ'); run('UPDATE kho_mau SET vai=? WHERE id=?', JSON.stringify(v), m.id); } }
  if (keyGet('kho_nhan_su') !== null) { const ns = JSON.parse(keyGet('kho_nhan_su')); for (const t of ['Yến', 'Trang', 'Hưởng', 'Lâm', 'Mai', 'Thuận', 'Lan']) if (!ns.some(x => (x.ten || x) === t)) ns.push({ten: t, nhom: 'HSCC'}); keySet('kho_nhan_su', JSON.stringify(ns)); }
  keySet('seed_hscc_2712', '1');
}
// Tách "Thụt" thành Thụt nhỏ / Thụt to (25/12). Món cũ đổi tên thành Thụt nhỏ, giữ nguyên lịch sử; Thụt to tạo mới, tồn 0 tới khi kiểm kê.
if (!keyGet('tach_thut')) {
  const cu = q1("SELECT id,dvt,nhom,muc,mini FROM kho_vt WHERE ten='Thụt'");
  if (cu && !q1("SELECT 1 FROM kho_vt WHERE ten IN ('Thụt nhỏ','Thụt to')")) {
    run("UPDATE kho_vt SET ten='Thụt nhỏ' WHERE id=?", cu.id);
    run('INSERT OR IGNORE INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', chuanTenVt('Thụt nhỏ'), cu.id);
    const to = Number(run("INSERT INTO kho_vt(ten,dvt,nhom,muc,mini,tao_luc) VALUES('Thụt to',?,?,?,?,?)", cu.dvt, cu.nhom, cu.muc, cu.mini || 0, now()).lastInsertRowid);
    run('INSERT OR IGNORE INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', chuanTenVt('Thụt to'), to);
  }
  keySet('tach_thut', '1');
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
// Form bàn giao từng lưu mã giữ số 0 ("KH006789") trong khi tra cứu dùng "KH6789": gộp về dạng chuẩn (chạy 1 lần, 24/12)
function gopMaBg0() {
  const BANG = [['records', 'ma_kh_tra'], ['bg_phieu', 'ma_tra'], ['bg_hoan', 'ma_tra'], ['bg_ht', 'ma_tra'], ['cs_bi_danh', 'ma_tra'],
    ['cs_nhan', 'ma_tra'], ['cs_cu', 'ma_tra'], ['cs_cu_ngay', 'ma_tra'], ['cs_bang_ngay', 'ma_tra'], ['ten_hien', 'ma_tra']];
  const co = new Set();
  for (const [t, c] of BANG) for (const r of q(`SELECT DISTINCT ${c} m FROM ${t}`)) co.add(r.m);
  const doi = new Map();
  for (let n = 1; n < 100000; n++) {
    const so = String(n);
    for (let w = so.length + 1; w <= 8; w++) { const h = hmac('ma:KH' + so.padStart(w, '0')); if (co.has(h)) doi.set(h, hmac('ma:KH' + so)); }
  }
  if (!doi.size) return 0;
  db.exec('BEGIN');
  try {
    for (const [cu, moi] of doi) for (const [t, c] of BANG) { run(`UPDATE OR IGNORE ${t} SET ${c}=? WHERE ${c}=?`, moi, cu); run(`DELETE FROM ${t} WHERE ${c}=?`, cu); }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return doi.size;
}
if (!keyGet('gop_ma_bg_0')) { const n = gopMaBg0(); if (n) console.log('Gộp mã bàn giao có số 0:', n); keySet('gop_ma_bg_0', '1'); }
const chuanSdt = s => { let d = String(s ?? '').replace(/\D/g, ''); if (d.startsWith('84')) d = '0' + d.slice(2); return d; };
const ROLES = ['chu', 'tele', 'letan', 'bacsi', 'ketoan', 'quanly', 'kho', 'cskh', 'hcns', 'lead'];
// Lịch hẹn mặc định nằm trên sheet Javis; bật TELE_LICH_HEN=1 nếu muốn tele gửi lịch qua app
const TELE_LICH_HEN = ENV.TELE_LICH_HEN === '1';
const LOAI_THEO_ROLE = {tele: TELE_LICH_HEN ? ['lich_hen'] : [], letan: ['khach_den'], ketoan: ['thu_tien'], bacsi: ['dieu_tri'], chu: ['lich_hen', 'khach_den', 'thu_tien', 'dieu_tri']};
const CAN_TOTP = new Set(['chu', 'bacsi', 'quanly']);
// Vai trò có khoá riêng bọc bằng mật khẩu (bác sĩ: khoá lâm sàng; quản lý: khoá chủ, chỉ xem)
const CO_BOC = new Set(['bacsi', 'quanly', 'cskh', 'ketoan', 'hcns']); // cskh: bọc khoá link bàn giao K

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
  try { cbAudit(req, user_id, hanh_dong, chi_tiet); } catch {}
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
// Công tắc ngắt toàn bộ Telegram (chủ bấm 28/12): khi bật, mọi lệnh gọi tới máy chủ Bot API đều bị chặn ngay tại đây
// (báo nhóm, nhắn riêng, bot đọc nhóm, tải tệp), Mini App và phiên tra cứu từ Telegram đều bị từ chối.
const tgNgat = () => keyGet('tg_ngat') === '1';
const TG_HOST = new Set(['api.telegram.org']); try { if (ENV.TELEGRAM_API) TG_HOST.add(new URL(ENV.TELEGRAM_API).host); } catch {}
const fetchGoc = globalThis.fetch;
globalThis.fetch = (u, o) => {
  try { if (tgNgat() && TG_HOST.has(new URL(String(u?.url || u)).host)) return Promise.reject(new Error('Telegram đang bị chủ ngắt')); } catch {}
  return fetchGoc(u, o);
};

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
const MAY_DUYET = new Set(['quanly', 'cskh', 'ketoan', 'hcns']);
const cookieMay = tok => `hstb=${tok}; Path=/api/auth; HttpOnly; SameSite=Strict; Max-Age=${400 * 86400}${COOKIE_SECURE ? '; Secure' : ''}`;
function mayDaDuyet(req, uid) {
  const m = /(?:^|;\s*)hstb=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  return q1('SELECT * FROM thiet_bi WHERE token_hash=? AND user_id=?', sha(m[1]), uid);
}
const tenMay = req => { const ua = String(req.headers['user-agent'] || '');
  return (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Máy khác')
    + (/Edg\//.test(ua) ? ' Edge' : /Chrome\//.test(ua) ? ' Chrome' : /Safari\//.test(ua) ? ' Safari' : /Firefox\//.test(ua) ? ' Firefox' : ''); };
// Tài khoản ngầm của link form kho / HCNS (chủ 27/12: chuyển tài khoản kho, HCNS sang form). Thu hồi link là phiên chết theo.
try { db.exec('ALTER TABLE users ADD COLUMN form_token TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN tp_kho INTEGER DEFAULT 0'); } catch {}
const FORM_APP = ['kho', 'hcns'];
function formUser(l) {
  const ten = (l.nguoi || l.ten || '').slice(0, 60);
  let u = q1('SELECT * FROM users WHERE form_token=?', l.token);
  if (!u) {
    const id = run('INSERT INTO users(username,role,ten_hien,csalt,auth_salt,auth_hash,must_change,active,tao_luc,form_token) VALUES(?,?,?,?,?,?,0,1,?,?)',
      'form.' + l.vai + '.' + l.token.slice(0, 10).toLowerCase(), l.vai, ten, crypto.randomBytes(16).toString('hex'), crypto.randomBytes(16).toString('hex'), crypto.randomBytes(32).toString('hex'), now(), l.token).lastInsertRowid;
    u = q1('SELECT * FROM users WHERE id=?', id);
  } else if (u.role !== l.vai || u.ten_hien !== ten || !u.active) { run('UPDATE users SET role=?, ten_hien=?, active=1 WHERE id=?', l.vai, ten, u.id); u = q1('SELECT * FROM users WHERE id=?', u.id); }
  return u;
}
function docPhien(req) {
  const m = /(?:^|;\s*)hs=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const s = q1('SELECT * FROM sessions WHERE token_hash=?', sha(m[1]));
  if (!s || s.expires < now()) return null;
  if (s.tg_tra && tgNgat()) return null;
  const u = q1('SELECT * FROM users WHERE id=? AND active=1', s.user_id);
  if (!u) return null;
  if (u.form_token && !q1('SELECT 1 FROM bg_link WHERE token=? AND COALESCE(thu_hoi,0)=0 AND vai=?', u.form_token, u.role)) return null;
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
// Trưởng phòng HCNS (chủ 28/12): tài khoản HCNS có cờ tp_kho được thêm mọi quyền của Kho
const coVai = (u, ds) => ds.includes(u.role) || (u.role === 'hcns' && !!u.tp_kho && ds.includes('kho'));
function canDangNhap(req, {day_du = true, roles = null} = {}) {
  const p = docPhien(req);
  if (!p) throw new Loi(401, 'Chưa đăng nhập');
  if (day_du && trangThai(p) !== 'ok') throw new Loi(403, 'Tài khoản chưa hoàn tất: ' + trangThai(p));
  if (roles && !coVai(p.u, roles)) throw new Loi(403, 'Không có quyền');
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
  for (const [k, v] of Object.entries(e.keys)) if (!['chu', 'lamsang', 'may'].includes(k) || typeof v !== 'string') throw new Loi(400, 'Khoá nhận không hợp lệ');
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
db.exec('CREATE TABLE IF NOT EXISTS khoa_may(bang TEXT NOT NULL, rid TEXT NOT NULL, cot TEXT NOT NULL, k TEXT NOT NULL, luc INTEGER, PRIMARY KEY(bang,rid,cot))');
const BAN_KHOI = Date.now().toString(36);
const R = (method, pattern, fn) => routes.push({method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn});
// khoá công khai của máy chủ: form/app tải về để niêm phong thêm cho "may" (gỡ mã hoá, chủ 28/12)
R('GET', '/api/khoa-may', () => KHOA_RSA_MAY.pub);
// Dữ liệu cũ chỉ niêm phong cho chủ: app chủ mở khoá AES của từng gói bằng khoá chủ rồi bọc lại cho "may", gửi về bảng khoa_may.
// Không chép lại nội dung (ảnh 6GB giữ nguyên), chỉ thêm 1 khoá nhỏ cho mỗi gói.
const BANG_MAY = [['records', 'env'], ['records', 'env_phu'], ['anh', 'env'], ['giay_to_cho', 'env'], ['anh_cho', 'env'], ['ten_hien', 'env'],
  ['cham', 'ngu_canh'], ['cham', 'env'], ['cham', 'bs_env'], ['thu_chi', 'env'], ['thu_chi_anh', 'env'], ['kho_tin', 'env'], ['kho_tin_anh', 'env'],
  ['bg_link', 'tg_kenv'], ['bg_phieu', 'sdt_goi'], ['kt_bill', 'env'], ['dx_link', 'k_env'], ['ns_nv', 'env'], ['ns_giay', 'env']];
const bangMayOk = (b, c) => BANG_MAY.some(([x, y]) => x === b && y === c) && q1("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", b);
// khoá phụ (bàn giao K, kế toán, gọi, nhân sự) chủ mở rồi niêm phong lại cho khoá máy, lưu key may_bm_<ten>
const BM_MAY = {bg: () => bgKhoa()?.env, kt: () => pjs(keyGet('priv_kt_env')), goi: () => pjs(keyGet('priv_goi_env')), ns: () => pjs(keyGet('priv_ns_env'))};
R('GET', '/api/chu/khoa-may/bi-mat', ({req}) => { CHU(req); const o = {}; for (const [t, f] of Object.entries(BM_MAY)) { const e = f(); if (e?.keys?.chu && !keyGet('may_bm_' + t)) o[t] = e; } return o; });
R('POST', '/api/chu/khoa-may/bi-mat', ({req, body}) => { const p = CHU(req); let n = 0;
  for (const t of Object.keys(BM_MAY)) { const e = body?.[t]; if (!e) continue;
    if (typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.ct.length > 20000 || !e.keys?.may || Object.keys(e.keys).length !== 1) throw new Loi(400, 'Gói khoá ' + t + ' không hợp lệ');
    keySet('may_bm_' + t, JSON.stringify(e)); n++; }
  audit(req, p.u.id, 'khoa_may_bi_mat', String(n)); return {n}; });
R('GET', '/api/chu/khoa-may/bang', ({req}) => { CHU(req); return {bang: BANG_MAY.filter(([b, c]) => bangMayOk(b, c)), da: q1('SELECT COUNT(*) n FROM khoa_may').n}; });
R('GET', '/api/chu/khoa-may/can', ({req, url}) => {
  CHU(req);
  const b = url.searchParams.get('bang'), c = url.searchParams.get('cot'), sau = Math.max(0, +url.searchParams.get('sau') || 0);
  if (!bangMayOk(b, c)) throw new Loi(400, 'Bảng không hợp lệ');
  const rows = q(`SELECT rowid rid, substr("${c}", -3000) t FROM "${b}" WHERE rowid>? AND typeof("${c}")='text' ORDER BY rowid LIMIT 200`, sau);
  const da = new Set(rows.length ? q('SELECT rid FROM khoa_may WHERE bang=? AND cot=? AND CAST(rid AS INTEGER) BETWEEN ? AND ?', b, c, rows[0].rid, rows.at(-1).rid).map(r => r.rid) : []);
  const ds = [];
  for (const r of rows) {
    if (da.has(String(r.rid)) || /"may":"/.test(r.t)) continue;
    const m = /"chu":"([A-Za-z0-9+/=]{100,800})"/.exec(r.t);
    if (m) ds.push({rid: r.rid, k: m[1]});
  }
  return {ds, sau: rows.length ? rows.at(-1).rid : sau, het: rows.length < 200};
});
R('POST', '/api/chu/khoa-may', async ({req, body}) => {
  CHU(req);
  if (!bangMayOk(body.bang, body.cot) || !Array.isArray(body.ds) || body.ds.length > 500) throw new Loi(400, 'Dữ liệu không hợp lệ');
  let n = 0;
  for (const x of body.ds) {
    const k = String(x?.k || ''); if (!/^[A-Za-z0-9+/=]{100,800}$/.test(k)) continue;
    try { const raw = new Uint8Array(await globalThis.crypto.subtle.decrypt(C.RSA, PRIV_MAY, C.unb64(k))); if (raw.length !== 32) continue; raw.fill(0); } catch { continue; }
    run('INSERT OR REPLACE INTO khoa_may(bang,rid,cot,k,luc) VALUES(?,?,?,?,?)', body.bang, String(+x.rid), body.cot, k, now()); n++;
  }
  return {ok: true, n};
});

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
  if (!u || !u.active || u.form_token) { kiemMatKhau({auth_salt: '00', auth_hash: '00'.repeat(32)}, body.auth); throw saiChung(); }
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
  cbDangNhap(req, u);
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
    csalt: p.u.csalt, bg_token: p.u.role === 'cskh' ? p.u.bg_token : undefined, trang_thai: trangThai(p), tra_gioi_han: TRA_GIOI_HAN, tele_lich_hen: TELE_LICH_HEN, form: p.u.form_token ? 1 : undefined, tp_kho: p.u.role === 'hcns' && p.u.tp_kho ? 1 : undefined, tg_tra: p.s.tg_tra ? 1 : undefined};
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

// ---------- Kho ảnh ngoài Cloudflare R2 (chủ 29/12) ----------
// Ảnh hồ sơ, ảnh chờ ghép, giấy tờ nhân sự: phần ct (vẫn là bản niêm phong, R2 không đọc được) chuyển lên R2,
// CSDL chỉ giữ con trỏ {v,iv,keys,r2}. Chuyển dần nền, mỗi tệp tải lên xong phải tải lại so khớp mới đổi con trỏ.
const R2_FILE = path.join(DATA_DIR, 'r2.json');
const r2Doc = () => { try { return JSON.parse(fs.readFileSync(R2_FILE, 'utf8')); } catch { return null; } };
const r2Ghi = o => fs.writeFileSync(R2_FILE, JSON.stringify(o), {mode: 0o600});
const R2_BANG = ['anh', 'anh_cho', 'ns_giay', 'bg_ky_k'];
const r2Hm = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const r2Sha = b => crypto.createHash('sha256').update(b).digest('hex');
async function r2Goi(method, key, body, cfg = r2Doc()) {
  if (!cfg?.acc || !cfg.kid || !cfg.secret || !cfg.bucket) throw new Error('Chưa cài kho R2');
  const host = `${cfg.acc}.r2.cloudflarestorage.com`, p = '/' + encodeURIComponent(cfg.bucket) + '/' + key.split('/').map(encodeURIComponent).join('/');
  const t = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), d = t.slice(0, 8), ph = r2Sha(body || '');
  const sh = 'host;x-amz-content-sha256;x-amz-date', scope = `${d}/auto/s3/aws4_request`;
  const creq = [method, p, '', `host:${host}\nx-amz-content-sha256:${ph}\nx-amz-date:${t}\n`, sh, ph].join('\n');
  let k = r2Hm('AWS4' + cfg.secret, d); for (const x of ['auto', 's3', 'aws4_request']) k = r2Hm(k, x);
  const sig = r2Hm(k, ['AWS4-HMAC-SHA256', t, scope, r2Sha(creq)].join('\n')).toString('hex');
  const r = await fetch(`https://${host}${p}`, {method, body: body || undefined, signal: AbortSignal.timeout(180e3),
    headers: {'x-amz-date': t, 'x-amz-content-sha256': ph, authorization: `AWS4-HMAC-SHA256 Credential=${cfg.kid}/${scope}, SignedHeaders=${sh}, Signature=${sig}`}});
  if (method === 'GET' && r.status === 404) return null;
  if (!r.ok) { const m = (await r.text()).match(/<Code>([^<]+)<\/Code>/)?.[1] || ''; throw new Error(`R2 ${r.status} ${m}`.trim()); }
  return method === 'GET' ? Buffer.from(await r.arrayBuffer()) : true;
}
// bộ nhớ đệm ảnh hay xem (tối đa ~150MB)
const r2Dem = new Map(); let r2DemCo = 0;
async function envDay(s) {
  const e = typeof s === 'string' ? JSON.parse(s) : s;
  if (!e || typeof e !== 'object' || !e.r2 || typeof e.ct === 'string') return e;
  let ct = r2Dem.get(e.r2);
  if (ct == null) {
    const b = await r2Goi('GET', e.r2); if (!b) throw new Loi(404, 'Ảnh trên kho R2 không còn');
    ct = b.toString('utf8'); r2Dem.set(e.r2, ct); r2DemCo += ct.length;
    for (const [k, v] of r2Dem) { if (r2DemCo <= 150e6) break; r2Dem.delete(k); r2DemCo -= v.length; }
  } else { r2Dem.delete(e.r2); r2Dem.set(e.r2, ct); }
  const {r2, ...o} = e; return {...o, ct};
}
let r2Dang = false;
async function r2Chuyen(toiDa = 60) {
  const cfg = r2Doc(); if (!cfg?.acc || cfg.tat || r2Dang) return 0;
  r2Dang = true; let n = 0, mb = 0;
  try {
    cfg.moc ||= {};
    for (const b of R2_BANG) {
      if (!q1("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", b)) continue;
      while (n < toiDa) {
        const rows = q(`SELECT rowid rid FROM "${b}" WHERE rowid>? ORDER BY rowid LIMIT 20`, cfg.moc[b] || 0); if (!rows.length) break;
        for (const {rid} of rows) {
          const s = q1(`SELECT env FROM "${b}" WHERE rowid=?`, rid)?.env;
          let e = null; if (s && s.length > 20000) { try { e = JSON.parse(s); } catch {} }
          if (e && typeof e.ct === 'string' && !e.r2) {
            const key = `${b}/${rid}-${crypto.randomBytes(6).toString('hex')}`, buf = Buffer.from(e.ct, 'utf8');
            await r2Goi('PUT', key, buf, cfg);
            const lai = await r2Goi('GET', key, null, cfg);
            if (!lai || r2Sha(lai) !== r2Sha(buf)) throw new Error('Tải lại từ R2 không khớp, dừng chuyển: ' + key);
            const {ct, ...o} = e; o.r2 = key;
            if (run(`UPDATE "${b}" SET env=? WHERE rowid=? AND env=?`, JSON.stringify(o), rid, s).changes) { n++; mb += buf.length / 1e6; }
          }
          cfg.moc[b] = rid;
          if (n >= toiDa) break;
        }
      }
    }
    const m = r2Doc() || cfg;
    Object.assign(m, {moc: cfg.moc, da_tep: (m.da_tep || 0) + n, da_mb: Math.round(((m.da_mb || 0) + mb) * 10) / 10, cuoi: now(), loi: null}); r2Ghi(m);
  } catch (e) {
    const m = r2Doc() || cfg; Object.assign(m, {moc: cfg.moc, da_tep: (m.da_tep || 0) + n, da_mb: Math.round(((m.da_mb || 0) + mb) * 10) / 10, loi: String(e.message).slice(0, 200), loi_luc: now()}); r2Ghi(m);
    console.error('[r2]', e.message);
  } finally { r2Dang = false; }
  if (n) console.log('[r2] chuyển', n, 'tệp,', Math.round(mb), 'MB');
  return n;
}
setInterval(() => { r2Chuyen().catch(() => {}); }, 90e3).unref?.();
R('GET', '/api/chu/r2', ({req}) => {
  CHU(req); const c = r2Doc();
  const con = Object.fromEntries(R2_BANG.filter(b => q1("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", b)).map(b => [b, q1(`SELECT COUNT(*) n FROM "${b}" WHERE rowid>?`, c?.moc?.[b] || 0).n]));
  return c ? {co: true, acc: c.acc, bucket: c.bucket, kid: c.kid.slice(0, 6) + '...', luc: c.luc, tat: !!c.tat, da_tep: c.da_tep || 0, da_mb: c.da_mb || 0, cuoi: c.cuoi || null, loi: c.loi || null, loi_luc: c.loi_luc || null, con, dang: r2Dang} : {co: false, con};
});
R('POST', '/api/chu/r2', async ({req, body}) => {
  const p = CHU(req), c = r2Doc() || {};
  if (body.kid || body.secret || body.acc || body.bucket) {
    const acc = String(body.acc || c.acc || '').trim().replace(/^https?:\/\//, '').replace(/\.r2\.cloudflarestorage\.com.*$/, '').replace(/\/.*$/, '');
    const moi = {...c, acc, kid: String(body.kid || c.kid || '').trim(), secret: String(body.secret || c.secret || '').trim(), bucket: String(body.bucket || c.bucket || '').trim()};
    if (!/^[a-f0-9]{32}$/.test(moi.acc)) throw new Loi(400, 'Account ID là 32 ký tự 0-9 a-f (hoặc dán cả link S3 API của R2)');
    if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(moi.bucket)) throw new Loi(400, 'Tên bucket chỉ gồm chữ thường, số, dấu -');
    if (!/^\w{20,64}$/.test(moi.kid) || !/^\w{30,128}$/.test(moi.secret)) throw new Loi(400, 'Access Key ID hoặc Secret Access Key không đúng dạng, copy lại từ Cloudflare');
    const thu = Buffer.from('kiem-tra ' + now());
    try { await r2Goi('PUT', '_kiem-tra/ket-noi', thu, moi); const lai = await r2Goi('GET', '_kiem-tra/ket-noi', null, moi); if (!lai || !lai.equals(thu)) throw new Error('đọc lại không khớp'); }
    catch (e) { throw new Loi(400, 'Không ghi/đọc được kho R2: ' + e.message + '. Kiểm tra quyền Object Read & Write của token và tên bucket.'); }
    Object.assign(moi, {luc: now(), loi: null}); r2Ghi(moi); audit(req, p.u.id, 'r2_cai', moi.bucket);
    setTimeout(() => r2Chuyen().catch(() => {}), 2000);
    return {ok: true};
  }
  if (typeof body.tat === 'boolean' && c.acc) { c.tat = body.tat; r2Ghi(c); audit(req, p.u.id, 'r2_tat', String(body.tat)); if (!c.tat) setTimeout(() => r2Chuyen().catch(() => {}), 1000); return {ok: true}; }
  throw new Loi(400, 'Thiếu thông tin');
});

R('GET', '/api/anh/:id', async ({req, params}) => {
  const p = canDangNhap(req, {roles: ['bacsi', 'chu', 'quanly']});
  const a = q1('SELECT a.env, r.loai FROM anh a JOIN records r ON r.id=a.record_id WHERE a.id=?', String(params.id))
    || (p.u.role === 'chu' ? q1("SELECT env, 'cho' AS loai FROM anh_cho WHERE id=?", String(params.id)) : null)
    || (p.u.role !== 'bacsi' ? q1("SELECT env, 'thu_chi' AS loai FROM thu_chi_anh WHERE id=?", String(params.id)) : null)
    || (p.u.role === 'chu' ? q1("SELECT env, 'kho' AS loai FROM kho_tin_anh WHERE id=?", String(params.id)) : null);
  if (!a || (p.u.role === 'bacsi' && a.loai !== 'dieu_tri')) throw new Loi(404, 'Không có ảnh');
  return {env: await envDay(a.env)};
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
  KHO_LAM(req);
  const tu = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('tu') || '') ? url.searchParams.get('tu') : '2000-01-01';
  const den = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('den') || '') ? url.searchParams.get('den') : '2999-12-31';
  const vt = q(`SELECT v.*,
    COALESCE(SUM(CASE WHEN d.loai='nhap' THEN d.sl WHEN d.loai='dc' THEN d.sl ELSE -d.sl END),0) AS ton,
    COALESCE(SUM(CASE WHEN d.loai='nhap' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS nhap,
    COALESCE(SUM(CASE WHEN d.loai='ban' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS ban,
    COALESCE(SUM(CASE WHEN d.loai='dung' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS dung,
    COALESCE(SUM(CASE WHEN d.loai='dc' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS dc,
    COALESCE(SUM(CASE WHEN d.loai='chuyen' AND d.ngay BETWEEN ? AND ? THEN d.sl END),0) AS chuyen,
    MAX(CASE WHEN d.nguon='kiem_ke' THEN d.luc END) AS kiem_ke_luc,
    (SELECT luc FROM kho_vt_anh a WHERE a.vt_id=v.id) AS anh_v,
    (SELECT COALESCE(SUM(CASE WHEN m.loai IN ('nhap','dc','nhan') THEN m.sl ELSE -m.sl END),0) FROM kho_dong m WHERE m.vt_id=v.id AND m.huy=0 AND m.kho='mini') AS ton_mini
    FROM kho_vt v LEFT JOIN kho_dong d ON d.vt_id=v.id AND d.huy=0 AND d.kho='tong' GROUP BY v.id ORDER BY v.nhom, v.ten`, tu, den, tu, den, tu, den, tu, den, tu, den);
  const cho = q1('SELECT COUNT(DISTINCT ten_chuan) n, COUNT(*) d FROM kho_dong WHERE vt_id IS NULL AND huy=0');
  const can = q1("SELECT COUNT(*) n FROM kho_tin WHERE trang_thai='can_nhap'").n;
  return {vt, muc: KHO_MUC, chua_bill: q1('SELECT COUNT(*) n FROM kho_hd WHERE huy=0 AND bill_env IS NULL').n, cho_ghep: cho.n, cho_dong: cho.d, can_nhap: can, cho_xuat: q1("SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_xuat'").n, cho_duyet: q1("SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_duyet'").n, tu, den};
});
R('GET', '/api/kho/vt/:id', ({req, params}) => {
  KHO_LAM(req);
  const v = q1('SELECT * FROM kho_vt WHERE id=?', Number(params.id)); if (!v) throw new Loi(404, 'Không có vật tư này');
  return {vt: v, ten_khac: q('SELECT ten_chuan FROM kho_ten WHERE vt_id=?', v.id).map(x => x.ten_chuan),
    dong: q('SELECT id,khoa,luc,ngay,loai,sl,ma_kh,nguoi,ghi_chu,nguon,huy,huy_ly_do,ten_goc,kho FROM kho_dong WHERE vt_id=? AND huy!=2 ORDER BY luc DESC, id DESC LIMIT 500', v.id)};
});
// Thêm / sửa vật tư
R('POST', '/api/kho/vt', ({req, body}) => {
  const p = KHO_LAM(req);
  const ten = str(body.ten, 80)?.trim(); if (!ten) throw new Loi(400, 'Thiếu tên vật tư');
  const dvt = str(body.dvt, 20), nhom = str(body.nhom, 40), toi = Math.max(0, Number(body.toi_thieu) || 0), an = body.an ? 1 : 0;
  const muc = KHO_MUC[body.muc] ? body.muc : 'vat_tu';
  const trung = q1('SELECT id FROM kho_vt WHERE ten=?', ten);
  let id = Number(body.id) || 0;
  if (trung && trung.id !== id) throw new Loi(409, 'Đã có vật tư tên này');
  if (id) { if (!run('UPDATE kho_vt SET ten=?,dvt=?,nhom=?,toi_thieu=?,an=?,muc=? WHERE id=?', ten, dvt, nhom, toi, an, muc, id).changes) throw new Loi(404, 'Không có vật tư này'); }
  else id = Number(run('INSERT INTO kho_vt(ten,dvt,nhom,toi_thieu,an,tao_luc,muc) VALUES(?,?,?,?,?,?,?)', ten, dvt, nhom, toi, an, now(), muc).lastInsertRowid);
  const tc = chuanTenVt(ten);
  if (!q1('SELECT 1 FROM kho_ten WHERE ten_chuan=?', tc)) { run('INSERT INTO kho_ten(ten_chuan,vt_id) VALUES(?,?)', tc, id); run('UPDATE kho_dong SET vt_id=? WHERE vt_id IS NULL AND ten_chuan=?', id, tc); }
  audit(req, p.u.id, 'kho_vt', `${id} ${ten}`);
  return {id};
});
// Vị trí để hàng (1-10), chọn ngay ở bảng Tồn kho
R('POST', '/api/kho/vi-tri', ({req, body}) => {
  const p = KHO_LAM(req);
  const vt = body.vi_tri === '' || body.vi_tri == null ? null : Number(body.vi_tri);
  if (vt !== null && !(Number.isInteger(vt) && vt >= 1 && vt <= 99)) throw new Loi(400, 'Số tủ từ 1 đến 99');
  const v = q1('SELECT id,ten FROM kho_vt WHERE id=?', Number(body.id)); if (!v) throw new Loi(404, 'Không có vật tư này');
  run('UPDATE kho_vt SET vi_tri=? WHERE id=?', vt, v.id);
  audit(req, p.u.id, 'kho_vi_tri', `${v.id} ${v.ten}: ${vt ?? 'bỏ'}`);
  return {ok: true};
});
// Đặt mức tối thiểu nhiều món một lần (bảng ở tab Danh mục)
R('POST', '/api/kho/toi-thieu', ({req, body}) => {
  const p = KHO_LAM(req); let n = 0;
  db.exec('BEGIN');
  try {
    for (const d of (Array.isArray(body.ds) ? body.ds : []).slice(0, 1000)) {
      const raw = String(d.toi ?? '').trim().replace(',', '.'), toi = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(toi) || toi < 0) throw new Loi(400, 'Mức tối thiểu không hợp lệ');
      n += run('UPDATE kho_vt SET toi_thieu=? WHERE id=? AND COALESCE(toi_thieu,0)!=?', toi, Number(d.id), toi).changes;
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_toi_thieu', `${n} món`);
  setImmediate(khoKiemCanh);
  return {n};
});
// Tên lạ nhân viên gõ, chưa biết là vật tư nào
R('GET', '/api/kho/cho', ({req}) => {
  KHO_QL(req);
  return {ds: q(`SELECT ten_chuan, MAX(ten_goc) ten_goc, COUNT(*) so_lan, SUM(CASE WHEN loai='nhap' THEN sl ELSE 0 END) nhap, SUM(CASE WHEN loai!='nhap' THEN sl ELSE 0 END) xuat, MAX(luc) cuoi
    FROM kho_dong WHERE vt_id IS NULL AND huy=0 GROUP BY ten_chuan ORDER BY so_lan DESC, cuoi DESC LIMIT 300`)};
});
// Ghép tên lạ vào 1 vật tư (bot nhớ, lần sau tự hiểu), hoặc bỏ (không phải vật tư)
R('POST', '/api/kho/ghep', ({req, body}) => {
  const p = KHO_QL(req);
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
  const p = KHO_LAM(req);
  const loai = String(body.loai || ''); if (!LOAI_KHO.includes(loai)) throw new Loi(400, 'Loại phiếu không hợp lệ');
  if (loai === 'nhap' && (p.u.role === 'kho' || p.u.tp_kho)) throw new Loi(400, 'Nhập kho phải kèm hoá đơn: dùng tab Nhập kho');
  const ds = (Array.isArray(body.dong) ? body.dong : []).slice(0, 100).map(d => ({vt: Number(d.vt_id), sl: soLuong(d.sl)}));
  if (!ds.length) throw new Loi(400, 'Phiếu chưa có dòng nào');
  for (const d of ds) if (!q1('SELECT 1 FROM kho_vt WHERE id=?', d.vt)) throw new Loi(400, 'Có vật tư không tồn tại');
  const khoa = str(body.khoa, 60), tin = khoa ? q1('SELECT * FROM kho_tin WHERE khoa=?', khoa) : null;
  if (khoa && !tin) throw new Loi(404, 'Không thấy tin này');
  const luc = tin?.luc || (/^\d{4}-\d{2}-\d{2}$/.test(body.ngay || '') && body.ngay !== ngayVN() ? Date.parse(body.ngay + 'T12:00:00+07:00') : now());
  const ma = str(body.ma_kh, 20) ? chuanMa(body.ma_kh) || str(body.ma_kh, 20) : tin?.ma_kh || null;
  const ghi = str(body.ghi_chu, 20000), nguoi = tin?.nguoi || p.u.ten_hien || p.u.username;
  db.exec('BEGIN');
  try {
    for (const d of ds) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,tao_boi) VALUES(?,?,?,?,?,?,?,?,?,'tay',?)`, khoa, luc, ngayVN(luc), loai, d.vt, d.sl, ma, nguoi, ghi, p.u.id);
    if (tin) run("UPDATE kho_tin SET trang_thai='ok' WHERE khoa=?", khoa);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_phieu', `${loai} ${ds.length} dòng${khoa ? ' tin ' + khoa : ''}`);
  setImmediate(khoKiemCanh);
  return {so_dong: ds.length};
});
// ---------- nhập kho theo hoá đơn ----------
const khoTep = (ds, ten) => {
  const out = (Array.isArray(ds) ? ds : []).slice(0, 20).filter(e => e && typeof e === 'object');
  for (const e of out) if (JSON.stringify(e).length > 15e6) throw new Loi(413, ten + ' quá lớn');
  return out;
};
R('POST', '/api/kho/nhap-hd', ({req, body}) => {
  const p = KHO_LAM(req);
  const ncc = str(body.ncc, 120)?.trim(), soHd = str(body.so_hd, 60)?.trim();
  if (!ncc) throw new Loi(400, 'Ghi nhà cung cấp');
  if (!soHd) throw new Loi(400, 'Ghi số hoá đơn');
  const hd = khoTep(body.hd, 'Ảnh hoá đơn'); if (!hd.length) throw new Loi(400, 'Nhập kho phải kèm ảnh hoá đơn');
  const bill = khoTep(body.bill, 'Bill thanh toán');
  const gop = new Map();
  for (const d of (Array.isArray(body.dong) ? body.dong : []).slice(0, 300)) { const id = Number(d.vt_id), sl = soLuong(d.sl); gop.set(id, (gop.get(id) || 0) + sl); }
  if (!gop.size) throw new Loi(400, 'Chưa tích món nào');
  for (const id of gop.keys()) if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id)) throw new Loi(400, 'Có vật tư không tồn tại');
  const tien = body.tien === '' || body.tien == null ? null : Number(String(body.tien).replace(/[.,\s]/g, ''));
  if (tien !== null && (!Number.isFinite(tien) || tien < 0)) throw new Loi(400, 'Số tiền không hợp lệ');
  const luc = /^\d{4}-\d{2}-\d{2}$/.test(body.ngay || '') && body.ngay !== ngayVN() ? Date.parse(body.ngay + 'T12:00:00+07:00') : now();
  if (luc > now() + 60e3) throw new Loi(400, 'Ngày nhập không được ở tương lai');
  const ai = p.u.ten_hien || p.u.username, ghi = str(body.ghi_chu, 2000) || null;
  let id, so;
  db.exec('BEGIN');
  try {
    id = Number(run('INSERT INTO kho_hd(so,luc,ngay,ncc,so_hd,tien,ghi_chu,nguoi,tao_boi,hd_env,bill_env,bill_luc,bill_nguoi) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
      'tmp' + crypto.randomUUID(), luc, ngayVN(luc), ncc, soHd, tien, ghi, ai, p.u.id, JSON.stringify(hd), bill.length ? JSON.stringify(bill) : null, bill.length ? now() : null, bill.length ? ai : null).lastInsertRowid);
    so = 'NK' + String(id).padStart(5, '0');
    run('UPDATE kho_hd SET so=? WHERE id=?', so, id);
    for (const [vt, sl] of gop) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,nguoi,ghi_chu,nguon,tao_boi,kho) VALUES(?,?,?,'nhap',?,?,?,?,'tay',?,'tong')`, 'hd:' + id, luc, ngayVN(luc), vt, sl, ai, `${so} · ${ncc} · HĐ ${soHd}`, p.u.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_nhap_hd', `${so} ${gop.size} món, ${hd.length} ảnh HĐ${bill.length ? ', có bill' : ''}`);
  setImmediate(khoKiemCanh);
  setImmediate(() => khoBaoNhap({so, ncc, soHd, ai, ngay: ngayVN(luc), gop, bill: bill.length > 0}));
  return {id, so, so_mon: gop.size};
});
R('GET', '/api/kho/nhap-hd', ({req, url}) => {
  KHO_LAM(req);
  const n = Math.min(200, Math.max(1, Number(url.searchParams.get('n')) || 50));
  const ds = q('SELECT id,so,luc,ngay,ncc,so_hd,tien,ghi_chu,nguoi,huy,huy_ly_do,bill_luc,bill_nguoi, json_array_length(hd_env) so_hd_anh, CASE WHEN bill_env IS NULL THEN 0 ELSE json_array_length(bill_env) END so_bill FROM kho_hd ORDER BY id DESC LIMIT ?', n);
  for (const x of ds) x.dong = q("SELECT d.vt_id, v.ten, v.dvt, d.sl FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? AND d.huy=0 ORDER BY v.ten", 'hd:' + x.id);
  return {ds, chua_bill: q1('SELECT COUNT(*) n FROM kho_hd WHERE huy=0 AND bill_env IS NULL').n};
});
// Ảnh hoá đơn / bill: niêm phong bằng khoá chủ nên chỉ chủ, quản lý mở được
R('GET', '/api/kho/nhap-hd/:id/tep', ({req, params, url}) => {
  canDangNhap(req, {roles: ['chu', 'quanly']});
  const x = q1('SELECT hd_env, bill_env FROM kho_hd WHERE id=?', Number(params.id)); if (!x) throw new Loi(404, 'Không có phiếu này');
  return {ds: JSON.parse((url.searchParams.get('loai') === 'bill' ? x.bill_env : x.hd_env) || '[]')};
});
R('POST', '/api/kho/nhap-hd/:id/bill', ({req, params, body}) => {
  const p = KHO_LAM(req);
  const bill = khoTep(body.bill, 'Bill thanh toán'); if (!bill.length) throw new Loi(400, 'Chọn ảnh bill');
  const x = q1('SELECT bill_env, huy FROM kho_hd WHERE id=?', Number(params.id)); if (!x) throw new Loi(404, 'Không có phiếu này');
  if (x.huy) throw new Loi(400, 'Phiếu đã huỷ');
  const cu = JSON.parse(x.bill_env || '[]');
  if (cu.length + bill.length > 20) throw new Loi(400, 'Tối đa 20 ảnh bill');
  run('UPDATE kho_hd SET bill_env=?, bill_luc=?, bill_nguoi=? WHERE id=?', JSON.stringify([...cu, ...bill]), now(), p.u.ten_hien || p.u.username, Number(params.id));
  audit(req, p.u.id, 'kho_hd_bill', `${params.id} +${bill.length}`);
  return {ok: true, so_bill: cu.length + bill.length};
});
R('POST', '/api/kho/nhap-hd/:id/huy', ({req, params, body}) => {
  const p = KHO_LAM(req);
  const ly = str(body.ly_do, 2000)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
  const id = Number(params.id);
  if (!run('UPDATE kho_hd SET huy=1, huy_ly_do=? WHERE id=? AND huy=0', ly, id).changes) throw new Loi(404, 'Không có phiếu này');
  run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE khoa=? AND huy=0', 'Huỷ phiếu nhập: ' + ly, 'hd:' + id);
  audit(req, p.u.id, 'kho_hd_huy', `${id} ${ly}`);
  return {ok: true};
});
// Không xoá dòng: chỉ huỷ, bắt buộc ghi lý do, vẫn hiện trong lịch sử
R('POST', '/api/kho/huy', ({req, body}) => {
  const p = KHO_LAM(req);
  const ly = str(body.ly_do, 5000)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
  const id = Number(body.id);
  if (!run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE id=? AND huy=0', ly, id).changes) throw new Loi(404, 'Không có dòng này');
  audit(req, p.u.id, 'kho_huy', `${id} ${ly}`);
  return {ok: true};
});
// Kiểm kê: nhập số đếm thực tế, app ghi dòng điều chỉnh = thực tế - tồn trên sổ
const tonKho = (id, kho = 'tong') => q1("SELECT COALESCE(SUM(CASE WHEN loai IN ('nhap','dc','nhan') THEN sl ELSE -sl END),0) t FROM kho_dong WHERE vt_id=? AND huy=0 AND kho=?", id, kho).t;
// Chuyển hàng kho tổng -> kho mini lễ tân (sl âm = lễ tân trả lại kho tổng). Một phiếu = 2 dòng cùng khoá: tổng trừ, mini cộng
R('POST', '/api/kho/chuyen-mini', ({req, body}) => {
  const p = KHO_LAM(req), ds = (Array.isArray(body.dong) ? body.dong : []).slice(0, 200), luc = now(), khoa = 'cm:' + luc, ai = p.u.ten_hien || p.u.username, out = [];
  const ghi = str(body.ghi_chu, 300) || null;
  db.exec('BEGIN');
  try {
    for (const d of ds) {
      const id = Number(d.vt_id), sl = Math.round(Number(String(d.sl ?? '').replace(',', '.')) * 100) / 100;
      if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id) || !Number.isFinite(sl) || !sl) continue;
      const tra = sl < 0, n = Math.abs(sl);
      run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,nguoi,ghi_chu,nguon,tao_boi,kho) VALUES(?,?,?,?,?,?,?,?,'tay',?,'tong')`, khoa, luc, ngayVN(luc), tra ? 'nhan' : 'chuyen', id, n, ai, tra ? 'Lễ tân trả từ kho mini' + (ghi ? ' · ' + ghi : '') : 'Chuyển sang kho mini lễ tân' + (ghi ? ' · ' + ghi : ''), p.u.id);
      run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,nguoi,ghi_chu,nguon,tao_boi,kho) VALUES(?,?,?,?,?,?,?,?,'tay',?,'mini')`, khoa, luc, ngayVN(luc), tra ? 'chuyen' : 'nhan', id, n, ai, tra ? 'Trả về kho tổng' + (ghi ? ' · ' + ghi : '') : 'Nhận từ kho tổng' + (ghi ? ' · ' + ghi : ''), p.u.id);
      run('UPDATE kho_vt SET mini=1 WHERE id=?', id);
      out.push({vt_id: id, sl});
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  if (!out.length) throw new Loi(400, 'Chưa ghi số lượng món nào');
  audit(req, p.u.id, 'kho_chuyen_mini', `${out.length} món`);
  setImmediate(khoKiemCanh);
  return {ok: true, ds: out};
});
// Danh sách hàng để ở kho mini + định mức
R('POST', '/api/kho/mini', ({req, body}) => {
  const p = KHO_LAM(req), ds = (Array.isArray(body.ds) ? body.ds : []).slice(0, 300);
  for (const d of ds) {
    const id = Number(d.vt_id); if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id)) continue;
    const dm = String(d.dm ?? '').trim() === '' ? null : Number(String(d.dm).replace(',', '.'));
    run('UPDATE kho_vt SET mini=?, dm_mini=? WHERE id=?', d.mini === false ? 0 : 1, Number.isFinite(dm) && dm >= 0 ? dm : null, id);
  }
  audit(req, p.u.id, 'kho_mini', `${ds.length} món`);
  return {ok: true};
});
R('POST', '/api/kho/kiem-ke', ({req, body}) => {
  const p = KHO_LAM(req), kho = body.kho === 'mini' ? 'mini' : 'tong';
  const ds = (Array.isArray(body.dong) ? body.dong : []).slice(0, 500);
  const luc = now(), out = [];
  db.exec('BEGIN');
  try {
    for (const d of ds) {
      const id = Number(d.vt_id), thuc = Number(String(d.thuc_te ?? '').replace(',', '.'));
      if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id) || !Number.isFinite(thuc) || thuc < 0 || String(d.thuc_te ?? '').trim() === '') continue;
      const ton = tonKho(id, kho);
      const lech = Math.round((thuc - ton) * 100) / 100;
      run(`INSERT INTO kho_dong(luc,ngay,loai,vt_id,sl,nguoi,ghi_chu,nguon,tao_boi,kho) VALUES(?,?,'dc',?,?,?,?,'kiem_ke',?,?)`, luc, ngayVN(luc), id, lech, p.u.ten_hien || p.u.username, `Kiểm kê${kho === 'mini' ? ' kho mini' : ''}: sổ ${ton}, thực tế ${thuc}`, p.u.id, kho);
      out.push({vt_id: id, so: ton, thuc_te: thuc, lech});
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_kiem_ke', `${kho === 'mini' ? 'kho mini, ' : ''}${out.length} vật tư, lệch ${out.filter(x => x.lech).length}`);
  return {ds: out};
});
// ---------- phiếu đề xuất xuất kho (nhân viên tích online) ----------
// Lập phiếu: kho, lễ tân, bác sĩ, chủ. Xác nhận xuất: kho, chủ. Gửi là trừ tồn ngay; kho xuất khác số thì sửa lúc bấm Đã xuất
const LAP_PHIEU = ['chu', 'quanly', 'kho', 'letan', 'bacsi'], XUAT_PHIEU = ['chu', 'quanly', 'kho'];
const KHO_QL = req => canDangNhap(req, {roles: ['chu', 'quanly']});
// Tài khoản kho: nhập, xuất, tồn, kiểm kê, danh mục, kho mini, cảnh báo. Không xem tin nhóm (mã hoá), bảng công, link
const KHO_LAM = req => canDangNhap(req, {roles: ['chu', 'quanly', 'kho']});
// ---------- cảnh báo cần nhập kho qua bot ----------
// Kho tổng: tồn <= tối thiểu (đặt ở Danh mục). Kho mini lễ tân: tồn <= x% định mức. Mỗi món chỉ báo 1 lần, nhập bù lên trên mức thì lần sau mới báo lại.
const khoCanhCfg = () => { try { return {bat: true, nhom: '', mini_pt: 30, ...JSON.parse(keyGet('kho_canh') || '{}')}; } catch { return {bat: true, nhom: '', mini_pt: 30}; } };
const khoCanhNhom = c => c.nhom || NHOM_KHO_NHAP_GOC[0] || '';
const soKhoTxt = n => String(Math.round(n * 100) / 100).replace('.', ',');
function khoDsThieu(c = khoCanhCfg()) {
  const pt = Math.min(100, Math.max(0, Number(c.mini_pt) || 0)) / 100;
  const vt = q(`SELECT v.id,v.ten,v.dvt,v.toi_thieu,v.mini,v.dm_mini,
    (SELECT COALESCE(SUM(CASE WHEN d.loai IN ('nhap','dc','nhan') THEN d.sl ELSE -d.sl END),0) FROM kho_dong d WHERE d.vt_id=v.id AND d.huy=0 AND d.kho='tong') ton,
    (SELECT COALESCE(SUM(CASE WHEN d.loai IN ('nhap','dc','nhan') THEN d.sl ELSE -d.sl END),0) FROM kho_dong d WHERE d.vt_id=v.id AND d.huy=0 AND d.kho='mini') ton_mini
    FROM kho_vt v WHERE v.an=0 ORDER BY v.nhom, v.ten`);
  const out = [];
  for (const v of vt) {
    if (v.toi_thieu > 0 && v.ton <= v.toi_thieu) out.push({k: 't:' + v.id, kho: 'tong', ten: v.ten, dvt: v.dvt, con: v.ton, muc: v.toi_thieu});
    if (v.mini && v.dm_mini > 0 && pt && v.ton_mini <= v.dm_mini * pt) out.push({k: 'm:' + v.id, kho: 'mini', ten: v.ten, dvt: v.dvt, con: v.ton_mini, muc: v.dm_mini});
  }
  return out;
}
const khoDongTxt = x => `• ${x.ten}: còn ${soKhoTxt(x.con)}${x.dvt ? ' ' + x.dvt : ''} (${x.kho === 'mini' ? 'định mức' : 'tối thiểu'} ${soKhoTxt(x.muc)})`;
function khoTinCanh(ds) {
  const t = ds.filter(x => x.kho === 'tong'), m = ds.filter(x => x.kho === 'mini');
  return [t.length ? '⚠️ CẦN NHẬP KHO\n' + t.map(khoDongTxt).join('\n') : '', m.length ? '📦 Kho mini lễ tân cần bù hàng\n' + m.map(khoDongTxt).join('\n') : ''].filter(Boolean).join('\n\n');
}
// Báo nhóm kho mỗi phiếu nhập theo hoá đơn (không ghi tiền). Tắt chung với nút bật cảnh báo kho.
async function khoBaoNhap(x) {
  try {
    const c = khoCanhCfg(), nhom = khoCanhNhom(c);
    if (!c.bat || !nhom || !botGoi) return;
    const dong = [...x.gop].map(([id, sl]) => { const v = q1('SELECT ten,dvt FROM kho_vt WHERE id=?', id); return `• ${v?.ten || '?'}: ${soKhoTxt(sl)}${v?.dvt ? ' ' + v.dvt : ''}`; });
    const text = `📥 NHẬP KHO ${x.so} (${x.ngay})\nNCC: ${x.ncc} · HĐ ${x.soHd}\n${dong.slice(0, 60).join('\n')}${dong.length > 60 ? `\n... và ${dong.length - 60} món nữa` : ''}\nNgười nhập: ${x.ai} · Bill thanh toán: ${x.bill ? 'đã gắn' : 'chưa gắn'}`;
    await botGoi('sendMessage', {chat_id: nhom, text: text.slice(0, 4000)});
  } catch (e) { console.log('[kho] không báo được phiếu nhập', e.message); }
}
let khoCanhChay = false;
async function khoKiemCanh() {
  if (khoCanhChay) return; khoCanhChay = true;
  try {
    const c = khoCanhCfg(), ds = khoDsThieu(c);
    let da; try { da = new Set(JSON.parse(keyGet('kho_canh_da') || '[]')); } catch { da = new Set(); }
    const moi = ds.filter(x => !da.has(x.k)), conThieu = new Set(ds.map(x => x.k));
    const nhom = khoCanhNhom(c);
    if (moi.length && c.bat && nhom && botGoi) {
      try { await botGoi('sendMessage', {chat_id: nhom, text: khoTinCanh(moi)}); } catch (e) { console.log('[kho] không báo được cảnh báo', e.message); return; }
    }
    if (!c.bat) { keySet('kho_canh_da', JSON.stringify([...conThieu])); return; } // tắt: coi như đã biết, bật lại chỉ báo món mới thiếu
    if (!nhom || !botGoi) return;
    keySet('kho_canh_da', JSON.stringify([...conThieu]));
  } catch (e) { console.log('[kho] lỗi kiểm cảnh báo', e.message); }
  finally { khoCanhChay = false; }
}
setInterval(() => { khoKiemCanh(); }, 3 * 60e3).unref?.();

// ---------- Nhà cung cấp và bảo hành (chủ 26/12): trang thiết bị, vật tư, thuốc, dịch vụ sửa chữa ----------
db.exec(`CREATE TABLE IF NOT EXISTS kho_ncc(id INTEGER PRIMARY KEY, ten TEXT NOT NULL, nhom TEXT, data TEXT, trang_thai TEXT NOT NULL DEFAULT 'dang', luc INTEGER, nguoi TEXT);
CREATE TABLE IF NOT EXISTS kho_bh(id INTEGER PRIMARY KEY, ncc_id INTEGER, ten TEXT NOT NULL, het_bh TEXT, data TEXT, trang_thai TEXT NOT NULL DEFAULT 'con', luc INTEGER, nguoi TEXT);
CREATE TABLE IF NOT EXISTS kho_bh_nk(id INTEGER PRIMARY KEY, bh_id INTEGER NOT NULL, ngay TEXT, noi_dung TEXT, luc INTEGER, nguoi TEXT);
CREATE INDEX IF NOT EXISTS kho_bh_nk_bh ON kho_bh_nk(bh_id);`);
const NCC_NHOM = ['Trang thiết bị', 'Vật tư tiêu hao', 'Thuốc', 'Sản phẩm bán', 'Văn phòng phẩm', 'Sửa chữa, bảo trì', 'Khác'];
const NCC_TRUONG = ['mat_hang', 'lien_he', 'sdt', 'email', 'dia_chi', 'mst', 'stk', 'thanh_toan', 'ghi_chu'];
const BH_TRUONG = ['loai', 'serial', 'vi_tri', 'ngay_mua', 'so_hd', 'gia', 'thoi_han', 'lh_bh', 'dieu_kien', 'ghi_chu'];
const BH_TT = {con: 'Đang dùng', dang_sua: 'Đang bảo hành / sửa', thanh_ly: 'Đã thanh lý'};
const docData = (body, keys) => { const o = {}; for (const k of keys) { const v = body?.[k]; if (v != null && v !== '') o[k] = str(String(v), 1000).trim(); } return JSON.stringify(o); };
const nguoiKho = p => p.u.ten_hien || p.u.username;
R('GET', '/api/kho/ncc', ({req}) => {
  const p = KHO_LAM(req);
  const hd = q("SELECT lower(trim(ncc)) k, COUNT(*) so, COALESCE(SUM(tien),0) tien, MAX(ngay) cuoi FROM kho_hd WHERE huy IS NULL OR huy=0 GROUP BY k");
  const theo = new Map(hd.map(x => [x.k, x]));
  const ncc = q('SELECT * FROM kho_ncc ORDER BY trang_thai, nhom, ten').map(n => ({...n, data: JSON.parse(n.data || '{}'), hd: theo.get(n.ten.trim().toLowerCase()) || null}));
  const bh = q('SELECT b.*, n.ten ncc_ten, (SELECT COUNT(*) FROM kho_bh_nk k WHERE k.bh_id=b.id) so_lan FROM kho_bh b LEFT JOIN kho_ncc n ON n.id=b.ncc_id ORDER BY b.trang_thai=\'thanh_ly\', b.het_bh IS NULL, b.het_bh')
    .map(b => ({...b, data: JSON.parse(b.data || '{}')}));
  const khac = hd.filter(x => x.k && !ncc.some(n => n.ten.trim().toLowerCase() === x.k)).length;
  return {ncc, bh, nk: q('SELECT * FROM kho_bh_nk ORDER BY ngay DESC, id DESC LIMIT 2000'), nhom: NCC_NHOM, tt: BH_TT, hom_nay: ngayVN(), xoa_duoc: ['chu', 'quanly'].includes(p.u.role),
    ncc_chua_luu: q("SELECT DISTINCT trim(ncc) ten FROM kho_hd WHERE (huy IS NULL OR huy=0) AND ncc IS NOT NULL AND trim(ncc)<>''").map(x => x.ten).filter(t => !ncc.some(n => n.ten.trim().toLowerCase() === t.toLowerCase())).slice(0, 200), khac};
});
R('POST', '/api/kho/ncc', ({req, body}) => {
  const p = KHO_LAM(req), ten = str(body.ten, 150)?.trim(); if (!ten) throw new Loi(400, 'Ghi tên nhà cung cấp');
  const nhom = NCC_NHOM.includes(body.nhom) ? body.nhom : 'Khác', tt = body.trang_thai === 'ngung' ? 'ngung' : 'dang'; let id = Number(body.id) || 0;
  const trung = q1('SELECT id FROM kho_ncc WHERE lower(trim(ten))=lower(?) AND id<>?', ten, id); if (trung) throw new Loi(409, 'Đã có nhà cung cấp tên này');
  const data = docData(body, NCC_TRUONG);
  if (id) { if (!q1('SELECT 1 FROM kho_ncc WHERE id=?', id)) throw new Loi(404, 'Không có'); run('UPDATE kho_ncc SET ten=?, nhom=?, data=?, trang_thai=?, luc=?, nguoi=? WHERE id=?', ten, nhom, data, tt, now(), nguoiKho(p), id); }
  else id = Number(run('INSERT INTO kho_ncc(ten,nhom,data,trang_thai,luc,nguoi) VALUES(?,?,?,?,?,?)', ten, nhom, data, tt, now(), nguoiKho(p)).lastInsertRowid);
  audit(req, p.u.id, 'kho_ncc', `${id} ${ten}`.slice(0, 120)); return {ok: true, id};
});
R('POST', '/api/kho/bh', ({req, body}) => {
  const p = KHO_LAM(req), ten = str(body.ten, 200)?.trim(); if (!ten) throw new Loi(400, 'Ghi tên thiết bị / hàng hoá');
  const ncc_id = Number(body.ncc_id) || null; if (ncc_id && !q1('SELECT 1 FROM kho_ncc WHERE id=?', ncc_id)) throw new Loi(400, 'Nhà cung cấp không có');
  const tt = BH_TT[body.trang_thai] ? body.trang_thai : 'con', het = ngayHopLe(body.het_bh), data = docData(body, BH_TRUONG); let id = Number(body.id) || 0;
  if (id) { if (!q1('SELECT 1 FROM kho_bh WHERE id=?', id)) throw new Loi(404, 'Không có'); run('UPDATE kho_bh SET ncc_id=?, ten=?, het_bh=?, data=?, trang_thai=?, luc=?, nguoi=? WHERE id=?', ncc_id, ten, het, data, tt, now(), nguoiKho(p), id); }
  else id = Number(run('INSERT INTO kho_bh(ncc_id,ten,het_bh,data,trang_thai,luc,nguoi) VALUES(?,?,?,?,?,?,?)', ncc_id, ten, het, data, tt, now(), nguoiKho(p)).lastInsertRowid);
  audit(req, p.u.id, 'kho_bh', `${id} ${ten}`.slice(0, 120)); return {ok: true, id};
});
// Ghi 1 lần bảo hành / sửa chữa, đổi tình trạng luôn nếu chọn
R('POST', '/api/kho/bh/:id/nk', ({req, params, body}) => {
  const p = KHO_LAM(req), b = q1('SELECT id, ten FROM kho_bh WHERE id=?', +params.id); if (!b) throw new Loi(404, 'Không có');
  const nd = str(body.noi_dung, 500)?.trim(); if (!nd) throw new Loi(400, 'Ghi nội dung bảo hành / sửa chữa');
  run('INSERT INTO kho_bh_nk(bh_id,ngay,noi_dung,luc,nguoi) VALUES(?,?,?,?,?)', b.id, ngayHopLe(body.ngay) || ngayVN(), nd, now(), nguoiKho(p));
  if (BH_TT[body.trang_thai]) run('UPDATE kho_bh SET trang_thai=?, luc=?, nguoi=? WHERE id=?', body.trang_thai, now(), nguoiKho(p), b.id);
  audit(req, p.u.id, 'kho_bh_nk', String(b.id)); return {ok: true};
});
R('POST', '/api/kho/ncc/:id/xoa', ({req, params}) => {
  const p = KHO_QL(req), n = q1('SELECT ten FROM kho_ncc WHERE id=?', +params.id); if (!n) throw new Loi(404, 'Không có');
  run('UPDATE kho_bh SET ncc_id=NULL WHERE ncc_id=?', +params.id); run('DELETE FROM kho_ncc WHERE id=?', +params.id);
  audit(req, p.u.id, 'kho_ncc_xoa', n.ten.slice(0, 120)); return {ok: true};
});
R('POST', '/api/kho/bh/:id/xoa', ({req, params}) => {
  const p = KHO_QL(req), b = q1('SELECT ten FROM kho_bh WHERE id=?', +params.id); if (!b) throw new Loi(404, 'Không có');
  run('DELETE FROM kho_bh_nk WHERE bh_id=?', +params.id); run('DELETE FROM kho_bh WHERE id=?', +params.id);
  audit(req, p.u.id, 'kho_bh_xoa', b.ten.slice(0, 120)); return {ok: true};
});
// Nhắc hết bảo hành vào nhóm kho lúc 9h: còn 30, 7, 1 ngày và đúng ngày hết
function khoNhacBh(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 9 || keyGet('kho_bh_nhac_ngay') === hom)) return null;
  keySet('kho_bh_nhac_ngay', hom);
  const ds = q("SELECT b.ten, b.het_bh, n.ten ncc FROM kho_bh b LEFT JOIN kho_ncc n ON n.id=b.ncc_id WHERE b.trang_thai<>'thanh_ly' AND b.het_bh IS NOT NULL")
    .map(b => ({...b, c: Math.round((Date.parse(b.het_bh) - Date.parse(hom)) / 864e5)})).filter(b => ep ? b.c >= 0 && b.c <= 30 : [30, 7, 1, 0].includes(b.c));
  if (!ds.length) return null;
  const tin = `🛠 Sắp hết bảo hành (${ds.length}):\n${ds.slice(0, 30).map(b => `- ${b.ten}${b.ncc ? ' · ' + b.ncc : ''} · ${b.c === 0 ? 'HẾT HÔM NAY' : `còn ${b.c} ngày`}`).join('\n')}\nKiểm tra máy trước khi hết hạn để gọi NCC bảo hành. Xem ở app, tab Kho > Bảo hành thiết bị.`;
  const c = khoCanhCfg(), nhom = khoCanhNhom(c);
  if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text: tin.slice(0, 4000)}).catch(e => console.log('[kho bh]', e.message)); else baoTelegram(tin);
  return tin;
}
setInterval(() => { try { khoNhacBh(); } catch (e) { console.error('[kho bh]', e.message); } }, 600e3).unref();
R('POST', '/api/kho/bh/nhac-thu', ({req}) => { KHO_QL(req); return {tin: khoNhacBh(true)}; });
setTimeout(() => { khoKiemCanh(); }, 30e3).unref?.();
R('GET', '/api/kho/canh-bao', ({req}) => {
  KHO_LAM(req);
  const c = khoCanhCfg();
  return {...c, nhom_dung: khoCanhNhom(c), nhom_mac_dinh: NHOM_KHO_NHAP_GOC[0] || '', bot: !!botGoi, thieu: khoDsThieu(c)};
});
R('POST', '/api/kho/canh-bao', ({req, body}) => {
  const p = KHO_LAM(req);
  const nhom = String(body.nhom ?? '').trim();
  if (nhom && !/^-?\d{5,20}$/.test(nhom)) throw new Loi(400, 'Id nhóm không hợp lệ (dạng -100xxxxxxxxxx)');
  const pt = Number(body.mini_pt); if (!Number.isFinite(pt) || pt < 0 || pt > 100) throw new Loi(400, 'Phần trăm kho mini phải từ 0 đến 100');
  keySet('kho_canh', JSON.stringify({bat: !!body.bat, nhom, mini_pt: pt}));
  audit(req, p.u.id, 'kho_canh_bao', `${body.bat ? 'bật' : 'tắt'} ${nhom || 'mặc định'} mini ${pt}%`);
  setImmediate(() => khoKiemCanh());
  return {ok: true};
});
R('POST', '/api/kho/canh-bao/thu', async ({req}) => {
  KHO_LAM(req);
  const c = khoCanhCfg(), nhom = khoCanhNhom(c);
  if (!botGoi) throw new Loi(503, 'Bot Telegram chưa chạy');
  if (!nhom) throw new Loi(400, 'Chưa đặt nhóm nhận cảnh báo');
  const ds = khoDsThieu(c);
  try { await botGoi('sendMessage', {chat_id: nhom, text: '🔔 Gửi thử từ app kho\n\n' + (ds.length ? khoTinCanh(ds) : 'Hiện chưa có món nào dưới mức tối thiểu.')}); }
  catch (e) { throw new Loi(502, 'Bot không gửi được vào nhóm này: ' + e.message + '. Kiểm tra bot đã được thêm vào nhóm chưa.'); }
  return {ok: true, so: ds.length};
});
const tenNguoi = u => u.ten_hien || u.username;
const vtDs = () => q('SELECT v.id, v.ten, v.dvt, v.nhom, v.muc, a.luc AS anh_v FROM kho_vt v LEFT JOIN kho_vt_anh a ON a.vt_id=v.id WHERE v.an=0 ORDER BY v.nhom, v.ten');
// Ảnh đại diện vật tư: ảnh hàng hoá (không phải dữ liệu khách) nên lưu thường, ai lập phiếu kho cũng xem được để đỡ nhầm món
const ANH_VT_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const anhVtLuc = id => q1('SELECT luc FROM kho_vt_anh WHERE vt_id=?', id)?.luc || null;
const guiAnhVt = (res, id, lon) => {
  const a = q1('SELECT nho, lon FROM kho_vt_anh WHERE vt_id=?', Number(id)); if (!a) throw new Loi(404, 'Chưa có ảnh');
  const m = ANH_VT_RE.exec(lon ? a.lon : a.nho); if (!m) throw new Loi(404, 'Ảnh hỏng');
  res.writeHead(200, {'content-type': 'image/' + m[1], 'cache-control': 'private, max-age=2592000'});
  res.end(Buffer.from(m[2], 'base64'));
  return DA_GUI;
};
R('GET', '/api/kho/vt/:id/anh', ({req, res, url, params}) => { canDangNhap(req, {roles: LAP_PHIEU}); return guiAnhVt(res, params.id, url.searchParams.get('c') === 'lon'); });
// Form bàn giao qua link (lễ tân, điều dưỡng): xem ảnh sản phẩm/vật tư để đỡ lấy nhầm
R('GET', '/api/bg/:token/vt-anh/:id', ({req, res, url, params}) => { bgLink(params.token, req, true); return guiAnhVt(res, params.id, url.searchParams.get('c') === 'lon'); });
R('POST', '/api/kho/vt/:id/anh', ({req, body, params}) => {
  const p = KHO_LAM(req), id = Number(params.id);
  if (!q1('SELECT 1 FROM kho_vt WHERE id=?', id)) throw new Loi(404, 'Không có vật tư này');
  if (body.xoa) { db.prepare('DELETE FROM kho_vt_anh WHERE vt_id=?').run(id); return {ok: true}; }
  const nho = String(body.nho || ''), lon = String(body.lon || '');
  if (!ANH_VT_RE.test(nho) || !ANH_VT_RE.test(lon)) throw new Loi(400, 'Ảnh không hợp lệ');
  if (nho.length > 300e3 || lon.length > 3e6) throw new Loi(413, 'Ảnh quá lớn');
  const luc = now();
  db.prepare('INSERT INTO kho_vt_anh(vt_id, nho, lon, luc, nguoi) VALUES(?,?,?,?,?) ON CONFLICT(vt_id) DO UPDATE SET nho=excluded.nho, lon=excluded.lon, luc=excluded.luc, nguoi=excluded.nguoi').run(id, nho, lon, luc, p.u.ten_hien || p.u.username);
  return {ok: true, anh_v: luc};
});
R('GET', '/api/kho/mau', ({req}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const ten = new Map(q('SELECT v.id, v.ten, v.dvt, a.luc AS anh_v FROM kho_vt v LEFT JOIN kho_vt_anh a ON a.vt_id=v.id').map(v => [v.id, v]));
  const mau = q(`SELECT * FROM kho_mau ${['chu', 'quanly'].includes(p.u.role) ? '' : 'WHERE an=0'} ORDER BY an, ten`).map(m => ({...m, vai: m.vai ? JSON.parse(m.vai) : null, nguoi: m.nguoi ? JSON.parse(m.nguoi) : [],
    ds: JSON.parse(m.ds).filter(x => ten.has(x.vt_id)).map(x => ({...x, ten: ten.get(x.vt_id).ten, dvt: ten.get(x.vt_id).dvt, anh_v: ten.get(x.vt_id).anh_v}))}));
  return {mau, vt: vtDs(), xuat: coVai(p.u, XUAT_PHIEU)};
});
R('POST', '/api/kho/mau', ({req, body}) => {
  const p = KHO_QL(req);
  const ten = str(body.ten, 80)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên mẫu phiếu');
  const loai = ['ban', 'dung'].includes(body.loai) ? body.loai : 'dung';
  const ds = []; const thay = new Set();
  for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 150)) {
    const id = Number(x.vt_id); if (thay.has(id) || !q1('SELECT 1 FROM kho_vt WHERE id=?', id)) continue;
    thay.add(id); const sl = Number(String(x.sl ?? '').replace(',', '.'));
    ds.push({vt_id: id, sl: Number.isFinite(sl) && sl > 0 ? sl : null, ...(body.kieu === 'cong_dv' ? {loai: x.loai === 'ban' ? 'ban' : 'dung'} : {})});
  }
  if (!ds.length) throw new Loi(400, 'Mẫu phải có ít nhất 1 vật tư');
  const kieu = body.kieu === 'cong_dv' ? 'cong_dv' : 'thuong';
  const vai = kieu === 'cong_dv' ? JSON.stringify([...new Set((Array.isArray(body.vai) ? body.vai : VAI_CONG).map(v => str(v, 40)?.trim()).filter(Boolean))].slice(0, 12)) : null;
  const dsNguoi = kieu === 'cong_dv' ? JSON.stringify([...new Set((Array.isArray(body.nguoi) ? body.nguoi : []).map(v => str(v, 60)?.trim()).filter(Boolean))].slice(0, 150)) : null;
  let id = Number(body.id) || null;
  if (id) { if (!run('UPDATE kho_mau SET ten=?, loai=?, ds=?, an=?, kieu=?, vai=?, nguoi=? WHERE id=?', ten, loai, JSON.stringify(ds), body.an ? 1 : 0, kieu, vai, dsNguoi, id).changes) throw new Loi(404, 'Không có mẫu này'); }
  else id = Number(run('INSERT INTO kho_mau(ten,loai,ds,an,tao_luc,kieu,vai,nguoi) VALUES(?,?,?,0,?,?,?,?)', ten, loai, JSON.stringify(ds), now(), kieu, vai, dsNguoi).lastInsertRowid);
  audit(req, p.u.id, 'kho_mau', `${id} ${ten} ${ds.length} món`);
  return {id};
});
function taoPhieuKho(req, body, nguoi, uid, nguon_ghi, link = null) {
  // phiếu gửi qua link phải chờ trưởng bộ phận duyệt rồi mới trừ kho, tính công
  const mau = body.mau_id ? q1('SELECT * FROM kho_mau WHERE id=?', Number(body.mau_id)) : null;
  const loai = mau?.loai || (['ban', 'dung'].includes(body.loai) ? body.loai : 'dung');
  const cdv = mau?.kieu === 'cong_dv';
  const gop = new Map(); // khoá vt|loai
  for (const d of (Array.isArray(body.dong) ? body.dong : []).slice(0, 150)) {
    const vt = Number(d.vt_id), sl = Number(String(d.sl ?? '').replace(',', '.'));
    if (!Number.isFinite(sl) || sl <= 0) continue;
    if (sl > 100000) throw new Loi(400, 'Số lượng quá lớn');
    if (!q1('SELECT 1 FROM kho_vt WHERE id=? AND an=0', vt)) throw new Loi(400, 'Có vật tư không tồn tại');
    const lo = cdv ? (d.loai === 'ban' ? 'ban' : 'dung') : loai, k = vt + '|' + lo;
    gop.set(k, (gop.get(k) || 0) + sl);
  }
  const ma = str(body.ma_kh, 20) ? chuanMa(body.ma_kh) || str(body.ma_kh, 20) : null;
  let cong = null, dv = null, gv = null, gr = null, nb = null, ngayChon = null;
  if (cdv) {
    if (!ma) throw new Loi(400, 'Phiếu công dịch vụ phải có mã KH');
    dv = str(body.dich_vu, 600)?.trim(); if (!dv) throw new Loi(400, 'Tích dịch vụ đã làm');
    cong = (Array.isArray(body.cong) ? body.cong : []).slice(0, 12).map(c => ({vai: str(c.vai, 40)?.trim(), nguoi: str(c.nguoi, 60)?.trim()})).filter(c => c.vai && c.nguoi);
    if (!cong.length) throw new Loi(400, 'Ghi ít nhất 1 người làm (phẫu thuật viên, phụ mổ...)');
    const gio = x => /^\d{2}:\d{2}$/.test(String(x || '')) ? String(x) : null;
    gv = gio(body.gio_vao); gr = gio(body.gio_ra); nb = str(body.nguoi_ban, 60)?.trim() || null;
    kiemNguoiTheoVai(cong, nb);
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(body.ngay || ''))) {
      const lech = (Date.parse(ngayLam()) - Date.parse(body.ngay)) / 864e5;
      if (lech < 0 || lech > 7) throw new Loi(400, 'Ngày làm dịch vụ chỉ được trong 7 ngày gần đây');
      ngayChon = body.ngay;
    }
  } else if (!gop.size) throw new Loi(400, 'Chưa điền số lượng món nào');
  const ghi = str(body.ghi_chu, 20000), luc = now(), ngay = ngayChon || ngayVN(luc);
  db.exec('BEGIN');
  try {
    const dau = cdv ? 'CD' : 'PX', ngaySo = ngayVN(luc);
    const stt = q1('SELECT COUNT(*) n FROM kho_phieu WHERE so LIKE ?', `${dau}${ngaySo.slice(2).replace(/-/g, '')}-%`).n + 1;
    const so = `${dau}${ngaySo.slice(2).replace(/-/g, '')}-${String(stt).padStart(3, '0')}`;
    const id = Number(run(`INSERT INTO kho_phieu(so,luc,ngay,mau_id,mau_ten,loai,ma_kh,ghi_chu,nguoi_lap,lap_boi,trang_thai,kieu,dich_vu,gio_vao,gio_ra,cong,nguoi_ban,link) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      so, luc, ngay, mau?.id || null, mau?.ten || null, loai, ma, ghi, nguoi, uid, link ? 'cho_duyet' : cdv ? 'da_dung' : 'cho_xuat', cdv ? 'cong_dv' : 'thuong', dv, gv, gr, cong ? JSON.stringify(cong) : null, nb, link).lastInsertRowid);
    for (const [k, sl] of gop) { const [vt, lo] = k.split('|'); run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,tao_boi,huy,huy_ly_do) VALUES(?,?,?,?,?,?,?,?,?,'phieu',?,?,?)`, 'pk:' + id, luc, ngay, lo, Number(vt), sl, ma, nguoi, so, uid, link ? 2 : 0, link ? 'Chờ duyệt' : null); }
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
// Bảng công theo người: đếm số ca theo vai trong khoảng ngày (phiếu công dịch vụ chưa huỷ)
// Danh sách nhân sự chung: phiếu công chỉ cho chọn tên trong danh sách để tổng hợp công không lệch tên
// mỗi người: {ten, nhom} (nhóm: Bác sĩ, Điều dưỡng, Bán hàng...). Bản cũ lưu chuỗi tên vẫn đọc được.
function nsDay() { try { return JSON.parse(keyGet('kho_nhan_su') || '[]').map(x => typeof x === 'string' ? {ten: x, nhom: ''} : x); } catch { return []; } }
function dsNhanSu() { return nsDay().map(x => x.ten); }
// Vai nào chỉ được chọn người nhóm nào: PTV chỉ bác sĩ, phụ mổ bác sĩ hoặc điều dưỡng, chạy ngoài và người bán chỉ điều dưỡng
function nhomChoVai(vai) { const v = khongDauKho(vai).trim();
  if (v.startsWith('phau thuat vien')) return ['Bác sĩ']; if (v.startsWith('phu mo')) return ['Bác sĩ', 'Điều dưỡng'];
  if (v.startsWith('chay ngoai') || v.startsWith('nguoi ban')) return ['Điều dưỡng'];
  if (v.startsWith('kham truoc mo')) return ['Bác sĩ', 'HSCC']; return null; }
function kiemNguoiTheoVai(cong, nguoiBan) {
  const nhom = new Map(nsDay().map(x => [x.ten, x.nhom || ''])); for (const t of ddTenDd()) if (!nhom.has(t)) nhom.set(t, 'Điều dưỡng');
  for (const c of [...cong, ...(nguoiBan ? [{vai: 'Người bán', nguoi: nguoiBan}] : [])]) {
    const cho = nhomChoVai(c.vai); if (!cho || !nhom.has(c.nguoi)) continue;
    if (![...nhom.values()].some(g => cho.includes(g))) continue; // danh sách chưa có ai nhóm đó thì không chặn
    if (!cho.includes(nhom.get(c.nguoi))) throw new Loi(400, `${c.vai} chỉ chọn ${cho.join(' hoặc ').toLowerCase()}, "${c.nguoi}" không thuộc nhóm này`);
  }
}
// chưa lưu lần nào thì điền sẵn tên đã đặt ở các mẫu cũ để chủ sửa
R('GET', '/api/kho/nhan-su', ({req}) => { KHO_QL(req); return {ds: keyGet('kho_nhan_su') !== null ? nsDay() : [...new Set(q('SELECT nguoi FROM kho_mau WHERE nguoi IS NOT NULL').flatMap(r => JSON.parse(r.nguoi || '[]')))].map(ten => ({ten, nhom: ''}))}; });
R('POST', '/api/kho/nhan-su', ({req, body}) => {
  const p = KHO_QL(req);
  const thay = new Set(), ds = [];
  for (const x of (Array.isArray(body.ds) ? body.ds : [])) {
    const o = typeof x === 'string' ? {ten: x} : (x || {});
    const t = String(str(o.ten, 60) || '').trim().replace(/\s+/g, ' '); if (!t) continue;
    const nhom = String(str(o.nhom, 40) || '').trim().replace(/\s+/g, ' ');
    const k = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
    if (!thay.has(k)) { thay.add(k); ds.push({ten: t, nhom}); }
  }
  if (ds.length > 400) throw new Loi(400, 'Tối đa 400 tên');
  keySet('kho_nhan_su', JSON.stringify(ds));
  audit(req, p.u.id, 'kho_nhan_su', String(ds.length));
  return {ds};
});
R('GET', '/api/kho/cong', ({req, url}) => {
  KHO_QL(req);
  const tu = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('tu') || '') ? url.searchParams.get('tu') : ngayVN().slice(0, 8) + '01';
  const den = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('den') || '') ? url.searchParams.get('den') : ngayLam(); // sau 19h việc điều dưỡng tính sang ngày làm hôm sau
  const rows = q("SELECT id, so, ngay, ma_kh, dich_vu, cong, nguoi_ban FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai='da_dung' AND ngay BETWEEN ? AND ? ORDER BY ngay, id", tu, den);
  const bang = new Map();
  const cong1 = (nguoi, vai, r) => {
    const k = nguoi.trim().replace(/\s+/g, ' '), key = khongDauKho(k);
    if (!bang.has(key)) bang.set(key, {nguoi: k, tong: 0, vai: {}, ca: []});
    const b = bang.get(key); b.tong++; b.vai[vai] = (b.vai[vai] || 0) + 1; b.ca.push({so: r.so, ngay: r.ngay, ma_kh: r.ma_kh, dich_vu: r.dich_vu, vai});
  };
  for (const r of rows) { for (const c of JSON.parse(r.cong || '[]')) cong1(c.nguoi, c.vai, r); if (r.nguoi_ban) cong1(r.nguoi_ban, 'Người bán', r); }
  // công tái khám của điều dưỡng (form điều dưỡng): mỗi loại tái khám tích chọn = 1 ca
  for (const t of q("SELECT id, nguoi, ngay, tk_loai FROM bg_phieu WHERE buoc='dd' AND muc='tai_kham' AND tk_loai IS NOT NULL AND ngay BETWEEN ? AND ? ORDER BY ngay, id", tu, den))
    for (const v of JSON.parse(t.tk_loai)) cong1(t.nguoi, v, {so: 'TK-' + t.id, ngay: t.ngay, ma_kh: null, dich_vu: v});
  return {tu, den, so_phieu: rows.length, ds: [...bang.values()].sort((a, b) => b.tong - a.tong)};
});
// ---------- Đề xuất thu chi (giống phê duyệt Lark) + quỹ chi nhanh lễ tân ----------
// Nhân viên mở link /dx/<token>#<khoá K>. Tệp đính kèm và bill chi mã hoá bằng K trên máy (máy chủ không đọc được);
// K niêm phong cho chủ (k_env) nên quản lý/chủ mở được. Tiêu đề, số tiền, trạng thái lưu thường để lọc, báo nhóm T-C.
const DX_PHONG = {hcns: 'Phòng HCNS', kho: 'Kho', le_tan: 'Quầy lễ tân', tele: 'Telesale', dv: 'Tư vấn', dd: 'Điều dưỡng', cskh: 'CSKH', ketoan: 'Kế toán', khac: 'Bộ phận khác'};
const DX_NHOM = {thu_chi: 'Thu chi', thuong_phat: 'Thưởng phạt', cong_viec: 'Công việc', nghi_phep: 'Nghỉ phép'};
const NP_LOAI = ['Phép năm', 'Nghỉ ốm', 'Việc riêng có lương', 'Nghỉ không lương', 'Khác'];
const ngayVi = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
const npSoNgay = p => p.np_tu && p.np_den ? Math.round((Date.parse(p.np_den) - Date.parse(p.np_tu)) / 864e5) + 1 : 0;
const DX_TT = {cho_duyet: 'Chờ duyệt', tu_choi: 'Từ chối', cho_hang: 'Đã duyệt, chờ kho gửi hàng + hoá đơn', cho_chi: 'Chờ chi', da_chi: 'Đã chi', da_duyet: 'Đã duyệt', da_ghi: 'Đã ghi quỹ', huy: 'Đã huỷ'};
const DX_TEP = new Set(['kem', 'hang', 'hd', 'vat', 'chi']);
const dxGui = new Map();
const dxMuc = () => Math.max(0, Math.round(Number(keyGet('quy_lt_muc')) || 5e6));
const dxNguong = () => Math.max(0, Math.round(Number(keyGet('quy_lt_nhac')) || 1e6));
const dxVnd = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + ' đ';
function dxLink(token) {
  const l = /^[A-Za-z0-9_-]{20,64}$/.test(String(token)) ? q1('SELECT * FROM dx_link WHERE token=?', String(token)) : null;
  if (!l || l.thu_hoi) throw new Loi(404, 'Link đề xuất không tồn tại hoặc đã bị thu hồi');
  return l;
}
function dxQuy() { // số dư quỹ chi nhanh lễ tân
  const vao = q1("SELECT COALESCE(SUM(tien),0) s FROM dx_phieu WHERE phong='le_tan' AND loai='bu_quy' AND trang_thai='da_chi'").s;
  const ra = q1("SELECT COALESCE(SUM(tien),0) s FROM dx_phieu WHERE phong='le_tan' AND loai='quy_chi' AND trang_thai='da_ghi'").s;
  const chuaBu = q("SELECT id, tien FROM dx_phieu WHERE phong='le_tan' AND loai='quy_chi' AND trang_thai='da_ghi' AND bu_id IS NULL");
  const dangXin = q1("SELECT so, tien, trang_thai FROM dx_phieu WHERE phong='le_tan' AND loai='bu_quy' AND trang_thai IN ('cho_duyet','cho_chi') ORDER BY id DESC LIMIT 1");
  return {muc: dxMuc(), nhac: dxNguong(), so_du: vao - ra, chua_bu: chuaBu.reduce((a, x) => a + x.tien, 0), so_khoan_chua_bu: chuaBu.length, dang_xin: dangXin || null};
}
function dxTep(phieuId, loai, ds) {
  if (!Array.isArray(ds)) return 0;
  let n = 0;
  for (const e of ds.slice(0, 12)) {
    if (!e || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.ct.length > 30e6) continue;
    const env = {iv: e.iv.slice(0, 40), ct: e.ct}; if (typeof e.kid === 'string') env.kid = e.kid.slice(0, 20);
    run('INSERT INTO dx_tep(phieu_id,loai,env,luc) VALUES(?,?,?,?)', phieuId, loai, JSON.stringify(env), now()); n++;
  }
  return n;
}
const dxRa = p => ({...p, tt_ten: DX_TT[p.trang_thai] || p.trang_thai, phong_ten: DX_PHONG[p.phong] || p.phong, nhom: p.nhom || 'thu_chi', nhom_ten: DX_NHOM[p.nhom || 'thu_chi'],
  tep: q('SELECT id, loai, luc FROM dx_tep WHERE phieu_id=? ORDER BY id', p.id)});
// tên loại phiếu để báo
const dxLoaiTen = p => p.loai === 'bu_quy' ? 'Xin bù quỹ lễ tân' : p.loai === 'quy_chi' ? 'Chi quỹ lễ tân'
  : p.nhom === 'thuong_phat' ? `Đề xuất ${p.tp === 'phat' ? 'phạt' : 'thưởng'}${p.doi_tuong ? ' ' + p.doi_tuong : ''}` : p.nhom === 'cong_viec' ? 'Đề xuất công việc' : p.nhom === 'nghi_phep' ? 'Đơn nghỉ phép' : 'Đề xuất chi';
const dxKhung = (p, coNguoi = true) => [
  `Số phiếu: ${p.so}`,
  coNguoi ? `Người gửi: ${p.nguoi} (${DX_PHONG[p.phong] || p.phong})` : '',
  p.nhom === 'thuong_phat' && p.doi_tuong ? `Người được ${p.tp === 'phat' ? 'phạt' : 'thưởng'}: ${p.doi_tuong}` : '',
  p.nhom === 'nghi_phep' && p.np_tu ? `Nghỉ: ${ngayVi(p.np_tu)} - ${ngayVi(p.np_den)} (${npSoNgay(p)} ngày)${p.np_loai ? ', ' + p.np_loai : ''}` : '',
  `${p.nhom === 'thuong_phat' || p.nhom === 'nghi_phep' ? 'Lý do' : 'Nội dung'}: ${p.tieu_de}`,
  p.tien ? `Số tiền: ${dxVnd(p.tien)}` : ''].filter(Boolean).join('\n');
const dxDong = p => `${p.so} · ${DX_PHONG[p.phong] || p.phong} · ${p.nguoi}: ${p.tieu_de}${p.tien ? '. Số tiền: ' + dxVnd(p.tien) : ''}`;
// quản lý gắn Telegram riêng (mini app) để nhận báo đề xuất
const dxQlTg = () => { try { const a = JSON.parse(keyGet('dx_ql_tg') || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
function dxNhanRieng(tgId, text, them = {}) {
  const c = tgmDoc(); if (!c?.token || !tgId) return false;
  tgmGoi(c.token, 'sendMessage', {chat_id: tgId, text, ...them}).catch(e => console.log('[dx] không nhắn riêng được', e.message));
  return true;
}
// chủ 28/12: tin báo quản lý kèm nút mở thẳng phiếu trong app để duyệt
const dxNutDuyet = p => p?.so ? {reply_markup: {inline_keyboard: [[{text: 'Mở phiếu để duyệt', url: `${keyGet('app_origin') || 'https://hs.byetri.vn'}/?duyet=${encodeURIComponent(p.so)}`}]]}} : {};
function dxBaoQl(text, p) {
  let n = 0; for (const x of dxQlTg()) if (dxNhanRieng(x.tg_id, text, dxNutDuyet(p))) n++;
  if (!n) baoTelegram(text);
}
// nhân sự gửi phiếu qua form bàn giao đã gắn Telegram thì nhận tin riêng khi quản lý xử lý
function dxBaoNv(p, text) {
  if (p.nguon !== 'bg') return;
  const l = q1('SELECT tg_id FROM bg_link WHERE token=? AND tg_id IS NOT NULL', p.token);
  if (l) dxNhanRieng(l.tg_id, text);
}
function dxBao(p, viec) {
  // nhóm kế toán T-C chỉ nhận phiếu có tiền thuộc thu chi
  if ((p.nhom || 'thu_chi') === 'thu_chi') bgBaoKt(`${viec} ${dxLoaiTen(p)} ${dxDong(p)}.`);
}
function dxDs(token, phong) {
  return {ds: q('SELECT * FROM dx_phieu WHERE token=? AND luc>? ORDER BY id DESC LIMIT 150', token, now() - 90 * 864e5).map(dxRa), quy: phong === 'le_tan' ? dxQuy() : null, hom_nay: ngayVN(), nhom: DX_NHOM};
}
function dxTao({req, token, phong, nguon, body, nguoiCo}) {
  const ip = ipOf(req);
  const r = dxGui.get(ip); if (r && now() - r.t < 3600e3 && r.n >= 40) throw new Loi(429, 'Gửi quá nhiều, thử lại sau');
  if (!r || now() - r.t >= 3600e3) dxGui.set(ip, {n: 1, t: now()}); else r.n++;
  const nguoi = nguoiCo || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người đề xuất');
  const nhom = DX_NHOM[body.nhom] ? body.nhom : 'thu_chi';
  let loai = ['de_xuat', 'quy_chi', 'bu_quy'].includes(body.loai) ? body.loai : 'de_xuat';
  if (loai !== 'de_xuat' && (phong !== 'le_tan' || nhom !== 'thu_chi')) loai = 'de_xuat';
  let tien = Math.round(Number(body.tien) || 0);
  if (!(tien >= 0 && tien < 1e11)) throw new Loi(400, 'Số tiền không hợp lệ');
  if (nhom === 'cong_viec' || nhom === 'nghi_phep') tien = 0;
  let npTu = null, npDen = null, npLoai = null;
  if (nhom === 'nghi_phep') {
    npTu = /^\d{4}-\d{2}-\d{2}$/.test(body.np_tu || '') ? body.np_tu : null; npDen = /^\d{4}-\d{2}-\d{2}$/.test(body.np_den || '') ? body.np_den : npTu;
    if (!npTu) throw new Loi(400, 'Chọn ngày bắt đầu nghỉ');
    if (npDen < npTu) throw new Loi(400, 'Ngày kết thúc phải sau ngày bắt đầu');
    if ((Date.parse(npDen) - Date.parse(npTu)) / 864e5 > 60) throw new Loi(400, 'Đơn nghỉ tối đa 60 ngày');
    npLoai = NP_LOAI.includes(body.np_loai) ? body.np_loai : 'Khác';
  }
  let tieu = str(body.tieu_de, 200)?.trim(), buCho = null;
  const tp = nhom === 'thuong_phat' ? (body.tp === 'phat' ? 'phat' : 'thuong') : null;
  const doiTuong = nhom === 'thuong_phat' ? str(body.doi_tuong, 80)?.trim() : null;
  if (nhom === 'thuong_phat' && (!doiTuong || doiTuong.length < 2)) throw new Loi(400, 'Ghi tên người được đề xuất thưởng / phạt');
  if (loai === 'bu_quy') {
    if (q1("SELECT 1 FROM dx_phieu WHERE phong='le_tan' AND loai='bu_quy' AND trang_thai IN ('cho_duyet','cho_chi')")) throw new Loi(409, 'Đang có 1 phiếu xin bù quỹ chờ quản lý, đợi xong rồi xin tiếp');
    const qy = dxQuy(); tien = Math.max(0, qy.muc - qy.so_du);
    if (!tien) throw new Loi(400, 'Quỹ đang đủ mức, không cần bù');
    buCho = JSON.stringify(q("SELECT id FROM dx_phieu WHERE phong='le_tan' AND loai='quy_chi' AND trang_thai='da_ghi' AND bu_id IS NULL").map(x => x.id));
    tieu = tieu || (qy.so_du <= 0 && !q1("SELECT 1 FROM dx_phieu WHERE phong='le_tan' AND loai='bu_quy' AND trang_thai='da_chi'") ? `Nhập quỹ định biên ${dxVnd(qy.muc)}` : `Bù quỹ về mức ${dxVnd(qy.muc)}`);
  }
  if (!tieu) throw new Loi(400, 'Ghi nội dung đề xuất');
  if (nhom === 'thu_chi' && loai !== 'bu_quy' && !tien) throw new Loi(400, 'Ghi số tiền');
  // chủ 28/12: khoản chi quỹ lễ tân phải kèm ảnh bill / hoá đơn mới ghi được
  if (loai === 'quy_chi' && !(Array.isArray(body.tep) && body.tep.some(e => e && typeof e.iv === 'string' && typeof e.ct === 'string' && e.ct.length <= 30e6))) throw new Loi(400, 'Chụp ảnh bill / hoá đơn rồi mới ghi được khoản chi quỹ');
  const ngay = ngayVN(), dem = q1('SELECT COUNT(*) n FROM dx_phieu WHERE ngay=?', ngay).n + 1;
  const so = 'DX' + ngay.slice(2).replace(/-/g, '') + '-' + String(dem).padStart(2, '0');
  const tt = loai === 'quy_chi' ? 'da_ghi' : 'cho_duyet';
  const id = Number(run('INSERT INTO dx_phieu(so,luc,ngay,token,phong,nguoi,loai,tieu_de,noi_dung,danh_muc,tien,trang_thai,bu_cho,nhom,doi_tuong,tp,nguon,np_tu,np_den,np_loai) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    so, now(), ngay, token, phong, nguoi, loai, tieu, str(body.noi_dung, 2000)?.trim() || null, str(body.danh_muc, 80) || null, tien, tt, buCho, nhom, doiTuong || null, tp, nguon, npTu, npDen, npLoai).lastInsertRowid);
  dxTep(id, 'kem', body.tep);
  const p = q1('SELECT * FROM dx_phieu WHERE id=?', id);
  if (loai === 'quy_chi') {
    const qy = dxQuy();
    bgBaoKt(`Quỹ lễ tân: ${nguoi} chi ${dxVnd(tien)} (${p.danh_muc || 'khác'}: ${tieu}). Số dư còn ${dxVnd(qy.so_du)}.`);
    if (qy.so_du < qy.nhac && qy.so_du + tien >= qy.nhac) {
      const t = `⚠️ Quỹ chi nhanh lễ tân còn ${dxVnd(qy.so_du)}, dưới ${dxVnd(qy.nhac)}. Lễ tân bấm "Xin bù quỹ" để quản lý duyệt.`;
      bgBaoKt(t); dxBaoQl(t);
    }
  } else {
    dxBao(p, '🆕 Mới:');
    dxBaoQl(`📝 ${dxLoaiTen(p)} mới, chờ anh/chị duyệt\n${dxKhung(p)}${p.noi_dung ? '\nChi tiết: ' + p.noi_dung.slice(0, 300) : ''}`, p);
  }
  return {ok: true, so};
}
function dxChungTu(token, body) {
  const p = q1('SELECT * FROM dx_phieu WHERE id=? AND token=?', Number(body.id), token);
  if (!p) throw new Loi(404, 'Không có phiếu này');
  if (!['cho_hang', 'cho_chi'].includes(p.trang_thai)) throw new Loi(409, 'Phiếu chưa được duyệt hoặc đã chi');
  let n = 0; for (const k of ['hang', 'hd', 'vat']) n += dxTep(p.id, k, body[k]);
  if (!n) throw new Loi(400, 'Chưa đính kèm ảnh hàng / hoá đơn');
  if (p.trang_thai === 'cho_hang') run("UPDATE dx_phieu SET trang_thai='cho_chi', hang_luc=? WHERE id=?", now(), p.id);
  dxBao(p, '📦 Kho đã gửi hàng + hoá đơn, chờ quản lý check và chi:');
  dxBaoQl(`📦 Kho đã gửi hàng + hoá đơn, chờ check và chi\n${dxKhung(p)}`, p);
  return {ok: true};
}
function dxTepNv(token, id) {
  const t = q1('SELECT t.env FROM dx_tep t JOIN dx_phieu p ON p.id=t.phieu_id WHERE t.id=? AND p.token=?', Number(id), token);
  if (!t) throw new Loi(404, 'Không có tệp');
  return JSON.parse(t.env);
}
R('GET', '/api/dx/:token', ({params}) => {
  const l = dxLink(params.token);
  return {ten: l.ten, phong: l.phong, phong_ten: DX_PHONG[l.phong], ...dxDs(l.token, l.phong)};
});
R('POST', '/api/dx/:token', ({req, params, body}) => {
  const l = dxLink(params.token);
  const r = dxTao({req, token: l.token, phong: l.phong, nguon: 'dx', body: {...body, nhom: 'thu_chi'}});
  run('UPDATE dx_link SET luot=luot+1 WHERE token=?', l.token);
  return r;
});
// Đề xuất nằm trong form bàn giao của từng nhân sự (tab Đề xuất): thu chi, thưởng phạt, công việc
const DX_VAI_PHONG = {tele: 'tele', le_tan: 'le_tan', dv: 'dv', dd: 'dd', cskh: 'cskh', kho: 'kho', hcns: 'hcns', ketoan: 'ketoan'};
R('GET', '/api/bg/:token/dx', ({req, params}) => {
  const l = bgLink(params.token, req, true);
  return dxDs(l.token, DX_VAI_PHONG[l.vai] || 'khac');
});
R('POST', '/api/bg/:token/dx', ({req, params, body}) => {
  const l = bgLink(params.token, req, true);
  return dxTao({req, token: l.token, phong: DX_VAI_PHONG[l.vai] || 'khac', nguon: 'bg', body, nguoiCo: l.nguoi || null});
});
R('POST', '/api/bg/:token/dx/chung-tu', ({req, params, body}) => dxChungTu(bgLink(params.token, req, true).token, body));
R('GET', '/api/bg/:token/dx/tep/:id', ({req, params}) => dxTepNv(bgLink(params.token, req, true).token, params.id));
// Kho gửi hàng đã nhập + hoá đơn + VAT sau khi được duyệt, chuyển sang chờ chi
R('POST', '/api/dx/:token/chung-tu', ({params, body}) => dxChungTu(dxLink(params.token).token, body));
R('GET', '/api/dx/:token/tep/:id', ({params}) => dxTepNv(dxLink(params.token).token, params.id));
// ----- phía quản lý / chủ -----
R('GET', '/api/dx-ql', ({req}) => {
  XEM(req);
  const ds = q("SELECT * FROM dx_phieu WHERE trang_thai IN ('cho_duyet','cho_hang','cho_chi') OR luc>? ORDER BY CASE trang_thai WHEN 'cho_duyet' THEN 0 WHEN 'cho_chi' THEN 1 WHEN 'cho_hang' THEN 2 ELSE 3 END, id DESC LIMIT 400", now() - 45 * 864e5).map(dxRa);
  const link = q('SELECT token, ten, phong, k_env, thu_hoi, tao_luc, luot FROM dx_link ORDER BY thu_hoi, tao_luc DESC');
  return {ds, link, quy: dxQuy(), phong: DX_PHONG, nhom: DX_NHOM, bg_khoa: bgKhoa(), ql_tg: dxQlTg().map(x => ({tg_id: x.tg_id, ten: x.ten, luc: x.luc})), tg_bot: tgmDoc()?.username || ''};
});
R('GET', '/api/dx-ql/tep/:id', ({req, params}) => {
  XEM(req);
  const t = q1('SELECT t.env, l.k_env FROM dx_tep t JOIN dx_phieu p ON p.id=t.phieu_id LEFT JOIN dx_link l ON l.token=p.token WHERE t.id=?', Number(params.id));
  if (!t) throw new Loi(404, 'Không có tệp');
  return {env: JSON.parse(t.env), k_env: t.k_env ? JSON.parse(t.k_env) : null};
});
R('POST', '/api/dx-ql/link', ({req, body}) => {
  const p = XEM(req);
  const ten = str(body.ten, 60)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên link');
  const phong = DX_PHONG[body.phong] ? body.phong : 'khac';
  if (!body.k_env || typeof body.k_env !== 'object' || !body.k_env.keys) throw new Loi(400, 'Thiếu khoá link');
  const token = crypto.randomBytes(24).toString('base64url');
  run('INSERT INTO dx_link(token,ten,phong,k_env,tao_luc) VALUES(?,?,?,?,?)', token, ten, phong, JSON.stringify(body.k_env), now());
  audit(req, p.u.id, 'dx_link_tao', ten);
  return {token};
});
R('POST', '/api/dx-ql/link-thu-hoi', ({req, body}) => {
  const p = XEM(req);
  if (!run('UPDATE dx_link SET thu_hoi=1 WHERE token=?', String(body.token || '')).changes) throw new Loi(404, 'Không có link này');
  audit(req, p.u.id, 'dx_link_thu_hoi', '');
  return {ok: true};
});
R('POST', '/api/dx-ql/tg-ma', ({req}) => {
  const p = XEM(req);
  if (!tgmDoc()?.token) throw new Loi(409, 'Chủ chưa bật bot mở form qua Telegram (Cài đặt)');
  const ma = String(crypto.randomInt(100000, 1000000));
  keySet('dx_ql_ma', JSON.stringify({ma, uid: p.u.id, ten: p.u.ten_hien || p.u.username, het: now() + 15 * 60e3}));
  return {ma, bot: tgmDoc()?.username || ''};
});
R('POST', '/api/dx-ql/tg-go', ({req, body}) => {
  const p = XEM(req);
  keySet('dx_ql_tg', JSON.stringify(dxQlTg().filter(x => x.tg_id !== String(body.tg_id || ''))));
  audit(req, p.u.id, 'dx_tg_go', ''); return {ok: true};
});
R('POST', '/api/dx-ql/quy-muc', ({req, body}) => {
  const p = XEM(req);
  const m = Math.round(Number(body.muc)), n = Math.round(Number(body.nhac));
  if (!(m > 0 && m < 1e10) || !(n >= 0 && n < m)) throw new Loi(400, 'Mức quỹ / ngưỡng nhắc không hợp lệ');
  keySet('quy_lt_muc', String(m)); keySet('quy_lt_nhac', String(n));
  audit(req, p.u.id, 'dx_quy_muc', `${m}/${n}`);
  return {ok: true};
});
// Duyệt / từ chối / chi (kèm bill đã mã hoá) / huỷ khoản chi quỹ ghi sai
R('POST', '/api/dx-ql/xu-ly', ({req, body}) => {
  const ql = XEM(req), ten = ql.u.ten_hien || ql.u.username;
  const p = q1('SELECT * FROM dx_phieu WHERE id=?', Number(body.id));
  if (!p) throw new Loi(404, 'Không có phiếu này');
  const viec = String(body.viec || '');
  if (viec === 'duyet' || viec === 'duyet_chi') {
    if (p.trang_thai !== 'cho_duyet') throw new Loi(409, 'Phiếu không ở trạng thái chờ duyệt');
    const chiDuyet = (p.nhom || 'thu_chi') !== 'thu_chi';
    if (chiDuyet && viec === 'duyet_chi') throw new Loi(400, 'Phiếu này chỉ cần duyệt, không có bước chi');
    const tt = chiDuyet ? 'da_duyet' : p.phong === 'kho' && p.loai === 'de_xuat' && viec === 'duyet' ? 'cho_hang' : 'cho_chi';
    run('UPDATE dx_phieu SET trang_thai=?, duyet_nguoi=?, duyet_luc=?, ghi_chu_chi=COALESCE(?,ghi_chu_chi) WHERE id=?', tt, ten, now(), chiDuyet ? str(body.ghi_chu, 300)?.trim() || null : null, p.id);
    if (viec === 'duyet') {
      dxBao(p, `✅ ${ten} đã duyệt${tt === 'cho_hang' ? ' (kho nhập hàng rồi gửi hoá đơn lên)' : ''}:`);
      dxBaoNv(p, `✅ ${dxLoaiTen(p)} của bạn đã được ${ten} duyệt${tt === 'cho_hang' ? '. Nhập hàng xong gửi ảnh hàng + hoá đơn ở tab Đề xuất' : tt === 'cho_chi' ? ', chờ chi' : ''}\n${dxKhung(p, false)}${chiDuyet && body.ghi_chu ? '\nGhi chú của quản lý: ' + String(body.ghi_chu).slice(0, 300) : ''}`);
      if (p.nhom === 'nghi_phep') nsBaoNhom(`🌴 ${ten} đã duyệt đơn nghỉ phép\n${dxKhung(p)}`);
      audit(req, ql.u.id, 'dx_duyet', p.so); return {ok: true};
    }
    p.trang_thai = 'cho_chi';
  }
  if (viec === 'tu_choi') {
    if (!['cho_duyet', 'cho_hang', 'cho_chi'].includes(p.trang_thai)) throw new Loi(409, 'Phiếu đã xử lý xong');
    const ly = str(body.ly_do, 300)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do từ chối');
    run("UPDATE dx_phieu SET trang_thai='tu_choi', duyet_nguoi=?, duyet_luc=?, ly_do=? WHERE id=?", ten, now(), ly, p.id);
    dxBao(p, `❌ ${ten} từ chối (lý do: ${ly}):`); dxBaoNv(p, `❌ ${dxLoaiTen(p)} của bạn bị ${ten} từ chối\n${dxKhung(p, false)}\nLý do từ chối: ${ly}`); audit(req, ql.u.id, 'dx_tu_choi', p.so); return {ok: true};
  }
  if (viec === 'chi' || viec === 'duyet_chi') {
    if (!['cho_chi', 'cho_hang'].includes(p.trang_thai)) throw new Loi(409, 'Phiếu chưa duyệt hoặc đã chi');
    if ((p.nhom || 'thu_chi') !== 'thu_chi') throw new Loi(400, 'Phiếu này không có bước chi');
    const n = dxTep(p.id, 'chi', body.bill);
    if (!n) throw new Loi(400, 'Gửi ảnh bill chuyển khoản / phiếu chi để báo nhân sự');
    run("UPDATE dx_phieu SET trang_thai='da_chi', chi_nguoi=?, chi_luc=?, ghi_chu_chi=?, duyet_nguoi=COALESCE(duyet_nguoi,?), duyet_luc=COALESCE(duyet_luc,?) WHERE id=?",
      ten, now(), str(body.ghi_chu, 300)?.trim() || null, ten, now(), p.id);
    if (p.loai === 'bu_quy') for (const id of JSON.parse(p.bu_cho || '[]')) run('UPDATE dx_phieu SET bu_id=? WHERE id=? AND bu_id IS NULL', p.id, id);
    dxBao(p, `💸 ${ten} đã chi, có bill:`);
    dxBaoNv(p, `💸 ${dxLoaiTen(p)} của bạn đã được ${ten} chi\n${dxKhung(p, false)}\nXem bill ở tab Đề xuất trong form của bạn.`);
    if (p.loai === 'bu_quy') bgBaoKt(`Quỹ lễ tân sau bù: ${dxVnd(dxQuy().so_du)}.`);
    audit(req, ql.u.id, 'dx_chi', p.so); return {ok: true};
  }
  if (viec === 'huy') {
    if (p.loai !== 'quy_chi' || p.trang_thai !== 'da_ghi' || p.bu_id) throw new Loi(409, 'Chỉ huỷ được khoản chi quỹ ghi sai, chưa bù');
    const ly = str(body.ly_do, 300)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
    run("UPDATE dx_phieu SET trang_thai='huy', duyet_nguoi=?, duyet_luc=?, ly_do=? WHERE id=?", ten, now(), ly, p.id);
    audit(req, ql.u.id, 'dx_huy', p.so); return {ok: true};
  }
  throw new Loi(400, 'Việc không hợp lệ');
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
  const mau = q(`SELECT id, ten, loai, ds, kieu, vai, nguoi FROM kho_mau WHERE an=0 ${l.mau_id ? 'AND id=' + Number(l.mau_id) : ''} ORDER BY ten`).map(m => ({...m, vai: m.vai ? JSON.parse(m.vai) : null, nguoi: m.nguoi ? JSON.parse(m.nguoi) : [],
    ds: JSON.parse(m.ds).filter(x => ten.has(x.vt_id)).map(x => ({...x, ten: ten.get(x.vt_id).ten, dvt: ten.get(x.vt_id).dvt}))}));
  return mau;
}
R('GET', '/api/pk/:token', ({params}) => {
  const l = pkLink(params.token);
  const goi = new Set();
  for (const r of q("SELECT cong, nguoi_ban FROM kho_phieu WHERE kieu='cong_dv' AND luc>? ORDER BY luc DESC LIMIT 300", now() - 60 * 864e5)) {
    for (const c of JSON.parse(r.cong || '[]')) goi.add(c.nguoi); if (r.nguoi_ban) goi.add(r.nguoi_ban);
  }
  return {ten: l.ten, mau: pkMau(l), vt: vtDs().map(v => ({id: v.id, ten: v.ten, dvt: v.dvt, nhom: v.nhom})), nguoi: [...goi].slice(0, 80), nhan_su: nsDay(), dieu_duong: ddTenDd(), hom_nay: ngayVN()};
});
R('POST', '/api/pk/:token', ({req, params, body}) => {
  const l = pkLink(params.token), ip = ipOf(req);
  const r = pkGui.get(ip); if (r && now() - r.t < 3600e3 && r.n >= 30) throw new Loi(429, 'Gửi quá nhiều phiếu, thử lại sau');
  if (!r || now() - r.t >= 3600e3) pkGui.set(ip, {n: 1, t: now()}); else r.n++;
  const nguoi = str(body.nguoi_lap, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người lập phiếu');
  if (l.mau_id && Number(body.mau_id) !== l.mau_id) body.mau_id = l.mau_id;
  if (body.mau_id && !q1('SELECT 1 FROM kho_mau WHERE id=? AND an=0', Number(body.mau_id))) throw new Loi(400, 'Mẫu phiếu không còn dùng');
  { // có danh sách nhân sự thì tên ghi công, người bán phải nằm trong danh sách
    const ns = new Set(dsNhanSu());
    if (ns.size) for (const t of [...(Array.isArray(body.cong) ? body.cong.map(c => c?.nguoi) : []), body.nguoi_ban]) {
      const v = String(t || '').trim(); if (v && !ns.has(v)) throw new Loi(400, `Tên "${v.slice(0, 40)}" không có trong danh sách nhân sự, chọn lại trong ô`);
    }
  }
  const kq = taoPhieuKho(req, body, nguoi + ' (link)', null, `qua link "${l.ten}"`, l.token);
  run('UPDATE kho_link SET luot=luot+1, gui_cuoi=? WHERE token=?', now(), l.token);
  // mã tra ngẫu nhiên: máy người gửi giữ để xem phiếu mình được duyệt hay bị từ chối (số phiếu dễ đoán nên không dùng)
  const tra = crypto.randomBytes(18).toString('base64url');
  run('UPDATE kho_phieu SET tra=? WHERE so=? AND link=?', tra, kq.so, l.token);
  return {so: kq.so, mon: kq.mon, cho_duyet: true, tra};
});
// Nhân viên xem trạng thái các phiếu chính mình đã gửi (theo mã tra lưu trên máy)
R('POST', '/api/pk/:token/tt', ({params, body}) => {
  const l = pkLink(params.token);
  const ds = (Array.isArray(body.tra) ? body.tra : []).map(String).filter(x => /^[A-Za-z0-9_-]{20,40}$/.test(x)).slice(0, 30);
  if (!ds.length) return {ds: []};
  return {ds: q(`SELECT tra, so, luc, ma_kh, dich_vu, trang_thai, huy_ly_do ly_do, nguoi_duyet, duyet_luc FROM kho_phieu WHERE link=? AND tra IN (${ds.map(() => '?').join(',')}) ORDER BY luc DESC`, l.token, ...ds)};
});
// Duyệt phiếu gửi qua link: duyệt thì mới trừ kho (huy 2 -> 0), từ chối thì huỷ hẳn
function duyetPhieuKho(req, ph, ok, ly, nguoi, uid) {
  if (!ph) throw new Loi(404, 'Không có phiếu này');
  if (ph.trang_thai !== 'cho_duyet') throw new Loi(409, 'Phiếu này đã được xử lý rồi');
  if (!ok && !ly) throw new Loi(400, 'Ghi lý do từ chối');
  db.exec('BEGIN');
  try {
    if (ok) {
      run('UPDATE kho_dong SET huy=0, huy_ly_do=NULL WHERE khoa=? AND huy=2', 'pk:' + ph.id);
      run('UPDATE kho_phieu SET trang_thai=?, nguoi_duyet=?, duyet_luc=? WHERE id=?', ph.kieu === 'cong_dv' ? 'da_dung' : 'cho_xuat', nguoi, now(), ph.id);
    } else {
      run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE khoa=? AND huy=2', 'Từ chối: ' + ly, 'pk:' + ph.id);
      run("UPDATE kho_phieu SET trang_thai='tu_choi', huy_ly_do=?, nguoi_duyet=?, duyet_luc=? WHERE id=?", ly, nguoi, now(), ph.id);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, uid, ok ? 'kho_duyet' : 'kho_tu_choi', `${ph.so} ${nguoi}${ly ? ' ' + ly : ''}`);
  if (!ok) baoTuChoi(ph, ly, nguoi);
  return {ok: true};
}
// Từ chối: bot báo vào nhóm nhân viên của link (nếu chủ đã chọn nhóm). Chỉ số phiếu + mã KH, không tên khách.
function tinTuChoi(ph, ly, nguoi) {
  return `❌ Phiếu ${ph.so}${ph.ma_kh ? ' (mã ' + ph.ma_kh + ')' : ''} của ${String(ph.nguoi_lap || '').replace(/ \(link\)$/, '')} BỊ TỪ CHỐI.\nLý do: ${ly}\nNgười duyệt: ${String(nguoi).replace(/ \(link duyệt\)$/, '')}\nSửa lại rồi gửi phiếu mới qua link.`;
}
function baoTuChoi(ph, ly, nguoi) {
  const l = ph.link ? q1('SELECT nhom_tg FROM kho_link WHERE token=?', ph.link) : null;
  if (!l?.nhom_tg || !botGoi) return;
  botGoi('sendMessage', {chat_id: l.nhom_tg, text: tinTuChoi(ph, ly, nguoi)}).catch(e => console.log('[kho] không báo được từ chối', e.message));
}
// Nhóm Telegram có bot nhưng bot không đọc (vd nhóm nhân viên phòng mổ): chọn làm nơi bot báo phiếu bị từ chối
function nhomBot() {
  const m = new Map();
  for (const r of q("SELECT name, value FROM keys WHERE name LIKE 'tg_la:%'")) { try { m.set(r.name.slice(6), JSON.parse(r.value).ten || r.name.slice(6)); } catch {} }
  return [...m].map(([id, ten]) => ({id, ten}));
}
const ttPhieu = r => ({...r, cong: r.cong ? JSON.parse(r.cong) : null, dong: phieuDong.all('pk:' + r.id)});
function pdLink(token) {
  const l = /^[A-Za-z0-9_-]{20,64}$/.test(String(token)) ? q1('SELECT * FROM kho_link WHERE token_duyet=?', String(token)) : null;
  if (!l || l.thu_hoi) throw new Loi(404, 'Link duyệt không còn dùng được');
  return l;
}
R('GET', '/api/pd/:token', ({params}) => {
  const l = pdLink(params.token);
  const cot = 'id, so, luc, ngay, mau_ten, loai, ma_kh, ghi_chu, nguoi_lap, trang_thai, kieu, dich_vu, gio_vao, gio_ra, cong, nguoi_ban, nguoi_duyet, duyet_luc, huy_ly_do';
  return {ten: l.ten, cho: q(`SELECT ${cot} FROM kho_phieu WHERE link=? AND trang_thai='cho_duyet' ORDER BY luc`, l.token).map(ttPhieu),
    xong: q(`SELECT ${cot} FROM kho_phieu WHERE link=? AND trang_thai!='cho_duyet' AND duyet_luc>? ORDER BY duyet_luc DESC LIMIT 20`, l.token, now() - 3 * 864e5).map(ttPhieu)};
});
R('POST', '/api/pd/:token', ({req, params, body}) => {
  const l = pdLink(params.token);
  const nguoi = str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người duyệt');
  const ph = q1('SELECT * FROM kho_phieu WHERE id=? AND link=?', Number(body.id), l.token);
  return duyetPhieuKho(req, ph, !!body.ok, str(body.ly_do, 5000)?.trim(), nguoi + ' (link duyệt)', null);
});
R('POST', '/api/kho/de-xuat/duyet', ({req, body}) => {
  const p = KHO_QL(req);
  return duyetPhieuKho(req, q1('SELECT * FROM kho_phieu WHERE id=?', Number(body.id)), !!body.ok, str(body.ly_do, 5000)?.trim(), tenNguoi(p.u), p.u.id);
});
R('GET', '/api/kho/link', ({req}) => {
  KHO_QL(req);
  for (const l of q('SELECT token FROM kho_link WHERE token_duyet IS NULL')) run('UPDATE kho_link SET token_duyet=? WHERE token=?', crypto.randomBytes(24).toString('base64url'), l.token);
  return {ds: q('SELECT l.*, m.ten mau_ten, (SELECT COUNT(*) FROM kho_phieu p WHERE p.link=l.token AND p.trang_thai=\'cho_duyet\') cho_duyet FROM kho_link l LEFT JOIN kho_mau m ON m.id=l.mau_id ORDER BY l.thu_hoi, l.tao_luc DESC'), mau: q('SELECT id, ten FROM kho_mau WHERE an=0 ORDER BY ten'), nhom: nhomBot()};
});
R('POST', '/api/kho/link', ({req, body}) => {
  const p = KHO_QL(req);
  const ten = str(body.ten, 60)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên link (vd Phòng mổ, Lễ tân)');
  const mau = body.mau_id ? Number(body.mau_id) : null;
  if (mau && !q1('SELECT 1 FROM kho_mau WHERE id=?', mau)) throw new Loi(400, 'Không có mẫu này');
  const token = crypto.randomBytes(24).toString('base64url');
  run('INSERT INTO kho_link(token,ten,mau_id,tao_luc,token_duyet) VALUES(?,?,?,?,?)', token, ten, mau, now(), crypto.randomBytes(24).toString('base64url'));
  audit(req, p.u.id, 'kho_link_tao', ten);
  return {token};
});
R('POST', '/api/kho/link/nhom', ({req, body}) => {
  const p = KHO_QL(req);
  const nhom = String(body.nhom_tg || '').trim();
  if (nhom && !/^-?\d{5,20}$/.test(nhom)) throw new Loi(400, 'Id nhóm không hợp lệ');
  if (!run('UPDATE kho_link SET nhom_tg=? WHERE token=?', nhom || null, String(body.token || '')).changes) throw new Loi(404, 'Không có link này');
  audit(req, p.u.id, 'kho_link_nhom', nhom);
  return {ok: true};
});
R('POST', '/api/kho/link/thu-hoi', ({req, body}) => {
  const p = KHO_QL(req);
  if (!run('UPDATE kho_link SET thu_hoi=1 WHERE token=?', String(body.token || '')).changes) throw new Loi(404, 'Không có link này');
  audit(req, p.u.id, 'kho_link_thu_hoi', '');
  return {ok: true};
});
// ---------- Bàn giao qua link (tele -> tư vấn) ----------
// Nhân viên điền form qua link riêng, không cần tài khoản. Nội dung mã hoá NGAY TRÊN MÁY nhân viên:
//  - env: niêm phong cho chủ (lưu vĩnh viễn vào hồ sơ khách)
//  - env_k: mã hoá bằng khoá chung K của link (nằm sau dấu # nên không bao giờ gửi lên máy chủ), chỉ để nhân viên xem lại trong NGÀY làm việc
// Máy chủ không đọc được nội dung. Ngày làm việc: từ 19h tính sang hôm sau.
// tele, CSKH: khách bàn giao từ 19h tính cho hôm sau (ngày khách đến), KPI tele theo ngày này
const ngayTele = (luc = now()) => ngayVN(luc + 5 * 3600e3);
// chủ 27/12: mọi form (tele, lễ tân, tư vấn, điều dưỡng...) hiện ngày hôm nay tới 23h50. Phiếu vẫn ghi ngày làm việc như cũ (từ 19h sang hôm sau),
// nên từ 19h tới 23h50 danh sách gộp 2 ngày: khách hôm nay + khách tele vừa bàn giao sau 19h.
const ngayHien = (luc = now()) => ngayVN(luc + 10 * 60e3);
// chủ 27/12: mọi bộ phận khác (lễ tân, tư vấn, điều dưỡng, kế toán, kho, đề xuất...) sang ngày mới lúc 23h50, phiếu cũng ghi ngày này
const ngayLam = ngayHien;
// chủ 28/12: tele ghi tiền xe do công ty hay khách trả, để cơ sở biết có trừ tiền xe không
const TIEN_XE_O = {id: 'tien_xe', nhan: 'Tiền xe', kieu: 'chon', ds: ['Không đi xe', 'Công ty thanh toán', 'Khách thanh toán'], bat: 1};
const TIEN_XE_SO = {id: 'so_tien_xe', nhan: 'Số tiền xe (đồng)', kieu: 'so'};
const BG_MAU_GOC = {
  tele: [
    {id: 'ho_ten', nhan: 'Họ tên khách', kieu: 'text', bat: 1},
    {id: 'nam_sinh', nhan: 'Năm sinh', kieu: 'so'}, {id: 'dia_chi', nhan: 'Địa chỉ', kieu: 'text'},
    {id: 'dich_vu', nhan: 'Dịch vụ quan tâm', kieu: 'chon', ds: ['Trĩ', 'Tân trang', 'Khác'], bat: 1},
    {id: 'tinh_trang', nhan: 'Tình trạng, triệu chứng', kieu: 'dai', bat: 1},
    {id: 'ngay_hen', nhan: 'Ngày hẹn đến', kieu: 'ngay', bat: 1}, {id: 'gio_hen', nhan: 'Giờ hẹn đến', kieu: 'gio', bat: 1},
    {id: 'coc', nhan: 'Đã cọc (đồng)', kieu: 'so'}, TIEN_XE_O, TIEN_XE_SO, {id: 'nguon', nhan: 'Nguồn (page, quảng cáo...)', kieu: 'text'},
    {id: 'ghi_chu', nhan: 'Ghi chú tele', kieu: 'dai'}],
  dv: [
    {id: 'bac_si', nhan: 'Bác sĩ khám', kieu: 'nhan_su'}, {id: 'chan_doan', nhan: 'Chẩn đoán', kieu: 'dai'},
    {id: 'dich_vu_chot', nhan: 'Dịch vụ chốt', kieu: 'text', bat: 1}, {id: 'tong_tien', nhan: 'Tổng tiền dịch vụ (đồng)', kieu: 'so'},
    {id: 'da_thu', nhan: 'Đã thu (đồng)', kieu: 'so'}, {id: 'tien_coc', nhan: 'Tiền cọc (đồng)', kieu: 'so'}, {id: 'hinh_thuc', nhan: 'Hình thức thu', kieu: 'chon', ds: ['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ', 'Trả góp', 'Thu sau (về nhà thu)']},
    {id: 'con_no', nhan: 'Còn nợ (đồng)', kieu: 'so'}, {id: 'thu_no', nhan: 'Thu nợ', kieu: 'chon', ds: ['Thu trước khi làm', 'Làm xong thu', 'Về nhà thu', 'Hẹn ngày thu']}, {id: 'hen_thu', nhan: 'Hẹn ngày thu nợ', kieu: 'ngay'},
    {id: 'ket_qua', nhan: 'Kết quả', kieu: 'chon', ds: ['Chốt làm', 'Cọc', 'Không chốt', 'Hẹn lại'], bat: 1},
    {id: 'ly_do', nhan: 'Lý do không chốt / hẹn lại', kieu: 'dai'}, {id: 'ghi_chu', nhan: 'Ghi chú tư vấn', kieu: 'dai'}],
  // lễ tân: khách đến cơ sở gặp lễ tân trước (lấy thông tin, chụp CCCD, thu phí), rồi mới sang tư vấn
  le_tan: [
    {id: 'ho_ten', nhan: 'Họ tên khách (đúng như trên CCCD)', kieu: 'text', bat: 1},
    {id: 'nam_sinh', nhan: 'Năm sinh', kieu: 'so'}, {id: 'dia_chi', nhan: 'Địa chỉ', kieu: 'text'}, {id: 'cccd', nhan: 'Số CCCD', kieu: 'text'},
    {id: 'dich_vu', nhan: 'Dịch vụ quan tâm', kieu: 'chon', ds: ['Trĩ', 'Tân trang', 'Khác'], bat: 1},
    {id: 'loai_phi', nhan: 'Loại phí thu', kieu: 'chon', ds: ['Phí khám', 'Phí cọc', 'Phí đầu vào', 'Phí combo ưu đãi', 'Không thu'], bat: 1},
    {id: 'so_tien', nhan: 'Số tiền thu (đồng)', kieu: 'so'}, {id: 'hinh_thuc', nhan: 'Hình thức thu', kieu: 'chon', ds: ['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ']},
    {id: 'tu_van', nhan: 'Chuyển cho Tư vấn', kieu: 'nhan_su'}, {id: 'ghi_chu', nhan: 'Ghi chú lễ tân', kieu: 'dai'}],
};
  // điều dưỡng: form dựng sẵn trong bg-dd.js (upsale, bán sản phẩm, tái khám)
BG_MAU_GOC.dd = [];
// CSKH: chăm sóc khách sau dịch vụ, đặt lịch tái khám. Đi chung luồng với tele (lưu bước 'tele', phân biệt bằng loại link)
BG_MAU_GOC.cskh = [
  {id: 'ho_ten', nhan: 'Họ tên khách', kieu: 'text', bat: 1},
  {id: 'dich_vu', nhan: 'Dịch vụ đã làm', kieu: 'chon', ds: ['Trĩ', 'Tân trang', 'Khác'], bat: 1},
  {id: 'loai_tk', nhan: 'Hẹn tái khám', kieu: 'chon', ds: ['Tái khám cắt chỉ', 'Tái khám làm hồng', 'Tái khám triệt lông', 'Tái khám định kỳ', 'Tái khám nong hậu môn', 'Tái khám trĩ lần 1', 'Tái khám trĩ lần 2', 'Tái khám trĩ lần 3', 'Tái khám trĩ lần 4', 'Tái khám trĩ lần 5', 'Khác'], bat: 1},
  {id: 'tinh_trang', nhan: 'Tình trạng khách sau dịch vụ', kieu: 'dai', bat: 1}, {id: 'gio_hen', nhan: 'Giờ hẹn đến', kieu: 'gio', bat: 1},
  {id: 'ghi_chu', nhan: 'Ghi chú CSKH', kieu: 'dai'}];
// ceo (chủ 29/12): form CEO chỉ xem khách + báo cáo cả công ty và giao việc toàn công ty, không gửi phiếu
const BG_VAI = ['tele', 'ctv', 'le_tan', 'dv', 'dd', 'cskh', 'kho', 'hcns', 'ketoan', 'ceo'];
const BG_CHI_DX = ['kho', 'hcns'];
const laTeleVai = v => v === 'tele' || v === 'cskh'; // CSKH đặt lịch giống tele
const DD_MUC = ['upsale', 'san_pham', 'tai_kham'];
// loại tái khám để tính công điều dưỡng (máy chủ biết loại việc + tên điều dưỡng, không biết nội dung khám)
const TK_LOAI = ['Tái khám cắt chỉ', 'Tái khám làm hồng', 'Tái khám triệt lông', 'Tái khám định kỳ', 'Tái khám nong hậu môn', 'Tái khám trĩ lần 1', 'Tái khám trĩ lần 2', 'Tái khám trĩ lần 3', 'Tái khám trĩ lần 4', 'Tái khám trĩ lần 5'];
const BG_KIEU = ['text', 'dai', 'so', 'ngay', 'gio', 'chon', 'nhan_su', 'dv_chon'];
// Danh mục dịch vụ để tư vấn / điều dưỡng TÍCH CHỌN (không tự viết). Nhóm quyết định cách tính công điều dưỡng sau này.
const DV_DM_GOC = [
  {nhom: 'Cô bé - Trong', ds: ['Làm lại thành âm đạo trên', 'Làm lại thành âm đạo dưới', 'Làm lại thành âm đạo 3-5cm', 'Tạo gân', 'Siết cơ']},
  {nhom: 'Cô bé - Ngoài', ds: ['Mũ', 'TSM', 'Môi bé', 'Dải cơ', 'Chuyển vạt', 'Gốc màng trinh', 'Căng da ML']},
  {nhom: 'Cô bé - Không tính trong/ngoài', ds: ['Điểm G', 'Cấy HA ML', 'Cấy HA Mu', 'Meso ML', 'Meso nhũ hoa', 'PRP thành âm đạo trên', 'PRP thành âm đạo dưới', 'PRP cổ tử cung', 'Làm hồng', 'Đặt thuốc', 'Triệt lông']},
  {nhom: 'Cô bé - Bệnh lý', ds: ['Nang naboth', 'U bã đậu', 'Nang nước', 'Nang tuyến bartholin', 'U thành âm đạo', 'Polyp cổ tử cung', 'Polyp thành âm đạo', 'U vú', 'Áp xe bartholin', 'Áp xe tầng sinh môn', 'Viêm âm đạo', 'Viêm cổ tử cung', 'Viêm lộ tuyến', 'Sùi mào gà', 'Cấy - tháo dụng cụ tử cung', 'Cấy - tháo tránh thai']},
  {nhom: 'Cô bé - Phí dụng cụ', ds: ['Phí dụng cụ HIV', 'Phí dụng cụ VGB']},
  {nhom: 'Trĩ - Dịch vụ phẫu', ds: ['Laser trĩ vòng', 'SCT trĩ vòng', 'Laser trĩ hỗn hợp', 'SCT trĩ hỗn hợp', 'Laser theo búi trĩ', 'SCT theo búi trĩ', 'Xử lý triệt mạch', 'Tắc mạch', 'Cắt đốt búi trĩ cơ bản', 'Xử lý nứt kẽ hậu môn', 'Xử lý tạo hình hậu môn', 'Thắt cơ vòng']},
  {nhom: 'Trĩ - Bệnh lý', ds: ['Polyp hậu môn', 'Polyp trực tràng', 'U nhú']},
  {nhom: 'Trĩ - Nội khoa', ds: ['Phục hồi niêm mạc trực tràng', 'Xử lý huyết khối']},
  {nhom: 'Xét nghiệm', ds: ['Xn soi tươi', 'Xn Chlamydia', 'Xn lậu PCR', 'Xn HPV', 'Xn Thin', 'Xn tải lượng HIV', 'Xn giang mai', 'Giải phẫu bệnh']},
  {nhom: 'Bệnh lý - Giảm đau', ds: ['HIV', 'VGB', 'Giang mai', 'Sùi', 'Giảm đau']}];
function dvDm() { try { const m = JSON.parse(keyGet('dv_dm') || 'null'); if (Array.isArray(m) && m.length) return m; } catch {} return DV_DM_GOC; }
// ô "Dịch vụ chốt" của tư vấn luôn là ô tích chọn theo danh mục (kể cả mẫu chủ đã sửa trước đó)
const dvChonHoa = ds => (ds || []).map(f => f.id === 'dich_vu_chot' || /dich vu chot/.test(khongDauKho(f.nhan)) ? {...f, kieu: 'dv_chon', ds: undefined} : f);
// form tư vấn: Tổng tiền dịch vụ = Tiền dịch vụ + Tiền xét nghiệm + Phụ phí (form tự cộng); Ghi chú tư vấn nằm ngay dưới Tổng
const DV_TIEN_3 = [{id: 'tien_dv', nhan: 'Tiền dịch vụ (đồng)', kieu: 'so'}, {id: 'tien_xn', nhan: 'Tiền xét nghiệm (đồng)', kieu: 'so'}, {id: 'phu_phi', nhan: 'Phụ phí: giảm đau, bệnh truyền nhiễm, dụng cụ (đồng)', kieu: 'so'}];
function dvTien3(ds) {
  if (!Array.isArray(ds)) return ds;
  const kd = f => String(f?.nhan || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const la = (f, t) => f.id === t.id || kd(f) === kd(t);
  const laTong = f => f.id === 'tong_tien' || kd(f).includes('tong tien');
  const laGc = f => f.id === 'ghi_chu' || kd(f).includes('ghi chu tu van');
  let m = ds.filter(f => !DV_TIEN_3.some(t => la(f, t)));
  const iT = m.findIndex(laTong); if (iT < 0) return ds;
  const gc = m.find(laGc) || {id: 'ghi_chu', nhan: 'Ghi chú tư vấn', kieu: 'dai'};
  m = m.filter(f => f !== gc);
  const j = m.findIndex(laTong);
  return [...m.slice(0, j), ...DV_TIEN_3, m[j], gc, ...m.slice(j + 1)];
}
function bgMau() { let m = BG_MAU_GOC; try { const x = JSON.parse(keyGet('bg_mau') || 'null'); if (x?.tele && x?.dv) m = {le_tan: BG_MAU_GOC.le_tan, cskh: BG_MAU_GOC.cskh, ...x, dd: []}; } catch {}
  // không form nào điền SĐT (chủ bỏ 27/12): lọc cả mẫu đã lưu
  const boSdt = a => (a || []).filter(f => f.id !== 'sdt' && !/^(sdt|so dien thoai|dien thoai)$/.test(khongDauKho(f.nhan).trim()));
  m = Object.fromEntries(Object.entries(m).map(([k, a]) => [k, Array.isArray(a) ? boSdt(a) : a]));
  // tele phải ghi ngày hẹn đến (bot báo nhóm kèm ngày): mẫu đã lưu chưa có thì chèn trước ô giờ hẹn
  if (!m.tele.some(f => f.id === 'ngay_hen' || /ngay hen/.test(khongDauKho(f.nhan)))) {
    const i = m.tele.findIndex(f => f.id === 'gio_hen'), o = {id: 'ngay_hen', nhan: 'Ngày hẹn đến', kieu: 'ngay', bat: 1};
    m.tele = i >= 0 ? [...m.tele.slice(0, i), o, ...m.tele.slice(i)] : [...m.tele, o];
  }
  if (!m.tele.some(f => f.id === 'tien_xe' || /^tien xe/.test(khongDauKho(f.nhan)))) {
    const i = m.tele.findIndex(f => f.id === 'coc' || /^da coc/.test(khongDauKho(f.nhan)));
    m.tele = i >= 0 ? [...m.tele.slice(0, i + 1), TIEN_XE_O, ...m.tele.slice(i + 1)] : [...m.tele, TIEN_XE_O];
  }
  if (!m.tele.some(f => f.id === 'so_tien_xe' || /^so tien xe/.test(khongDauKho(f.nhan)))) {
    const i = m.tele.findIndex(f => f.id === 'tien_xe' || /^tien xe/.test(khongDauKho(f.nhan)));
    m.tele = [...m.tele.slice(0, i + 1), TIEN_XE_SO, ...m.tele.slice(i + 1)];
  }
  return {...m, dv: dvChonHoa(dvTien3(m.dv))}; }
function bgKhoa() { try { return JSON.parse(keyGet('bg_khoa') || 'null'); } catch { return null; } }
function bgLink(token, req, choDx = false) {
  const l = /^[A-Za-z0-9_-]{20,64}$/.test(String(token)) ? q1('SELECT * FROM bg_link WHERE token=?', String(token)) : null;
  if (!l || l.thu_hoi) throw new Loi(404, 'Link bàn giao không tồn tại hoặc đã bị thu hồi');
  // kho, HCNS: link chỉ có tab Đề xuất, không chạm dữ liệu khách
  if (BG_CHI_DX.includes(l.vai) && !choDx) throw new Loi(403, 'Link này chỉ dùng để gửi đề xuất');
  // kế toán (chủ 27/12: chuyển tài khoản kế toán sang form): chỉ đối chiếu, công nợ, đề xuất
  if (l.vai === 'ketoan' && !choDx) throw new Loi(403, 'Link kế toán chỉ dùng để đối chiếu');
  if (l.vai === 'ceo' && !choDx) throw new Loi(403, 'Link CEO chỉ dùng để xem khách, báo cáo và giao việc');
  // chủ / quản lý soát form của nhân viên: phải đăng nhập app, chỉ xem (chặn mọi lệnh gửi, sửa)
  if (req?.headers?.['x-soat'] === '1') {
    const p = docPhien(req);
    if (!p || !['chu', 'quanly'].includes(p.u.role) || trangThai(p) !== 'ok') throw new Loi(401, 'Soát form cần đăng nhập tài khoản chủ hoặc quản lý trên app');
    // CSKH (chủ 27/12): soát như người đó, thấy đúng danh sách khách CSKH đó đã nhận
    if (l.vai === 'cskh') l.uid = q1("SELECT id FROM users WHERE role='cskh' AND bg_token=?", l.token)?.id ?? null;
    const duoi = String(req.url || '').split('?')[0].split('/').slice(4).join('/');
    if (req.method !== 'GET' && !['tim', 'ky-xem', 'cs-ngay', 'crm', 'anh-ls', 'cccd'].includes(duoi)) throw new Loi(403, 'Đang soát form: chỉ xem, không gửi hay sửa được');
    l.soat = p.u.id; return l;
  }
  // CSKH: link chỉ dùng được khi đã đăng nhập đúng tài khoản CSKH gắn với link (lộ link cũng không vào được)
  // hoặc mở trong Telegram đã được duyệt gắn vào link CSKH đó (chủ cho 27/12: nhân viên không thấy địa chỉ app)
  if (l.vai === 'cskh') {
    const p = req && docPhien(req);
    if (p && p.u.role === 'cskh' && p.u.bg_token === l.token && trangThai(p) === 'ok') { l.uid = p.u.id; return l; }
    if (!l.tg_id || !req?.headers?.['x-tg']) throw new Loi(401, 'CSKH phải đăng nhập tài khoản hoặc mở form trong bot Telegram đã được duyệt');
    const t = tgKiem(req.headers['x-tg']); if (t.id !== l.tg_id) throw new Loi(401, 'Link này chỉ mở được trong Telegram của người được duyệt');
    const u = q1("SELECT id FROM users WHERE role='cskh' AND active=1 AND bg_token=?", l.token);
    if (!u) throw new Loi(401, 'Link CSKH này chưa gắn tài khoản CSKH');
    l.uid = u.id; return l;
  }
  // CEO xem toàn bộ khách + tiền: bắt buộc mở trong Telegram đã được chủ duyệt
  if (l.vai === 'ceo' && !l.tg_id) throw new Loi(401, 'Link CEO chỉ mở được trong Telegram đã được chủ duyệt. Mở bot, xin mở form bộ phận CEO rồi nhờ chủ duyệt.');
  // đã gắn Telegram: chỉ mở được trong Telegram của đúng người đó (lộ link cũng vô dụng)
  if (l.tg_id) { const t = tgKiem(req?.headers?.['x-tg']); if (t.id !== l.tg_id) throw new Loi(401, 'Link này chỉ mở được trong Telegram của người được duyệt'); }
  return l;
}
// ---------- Telegram Mini App ----------
const TGM_FILE = path.join(DATA_DIR, 'tg_mini.json');
const tgmDoc = () => { try { return JSON.parse(fs.readFileSync(TGM_FILE, 'utf8')); } catch { return null; } };
async function tgmGoi(token, method, body) {
  const r = await fetch(`${ENV.TELEGRAM_API || 'https://api.telegram.org'}/bot${token}/${method}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(15000)});
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(j.description || 'HTTP ' + r.status);
  return j.result;
}
// kiểm initData Telegram ký bằng token bot (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
function tgKiem(init) {
  if (tgNgat()) throw new Loi(403, 'Chủ đang tạm ngắt kết nối Telegram. Mở app bằng trình duyệt.');
  const c = tgmDoc();
  if (!c?.token) throw new Loi(401, 'Chưa bật mở form qua Telegram');
  const p = new URLSearchParams(String(init || '').slice(0, 8000)), hash = p.get('hash') || '';
  if (!/^[0-9a-f]{64}$/.test(hash)) throw new Loi(401, 'Mở form từ nút trong bot Telegram');
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(c.token).digest();
  if (!crypto.timingSafeEqual(crypto.createHmac('sha256', secret).update(dcs).digest(), Buffer.from(hash, 'hex'))) throw new Loi(401, 'Mở form từ nút trong bot Telegram');
  const t = +p.get('auth_date');
  if (!t || now() / 1000 - t > 86400) throw new Loi(401, 'Phiên Telegram đã cũ: đóng form rồi bấm nút Mở phiếu trong bot lại');
  let u = null; try { u = JSON.parse(p.get('user') || 'null'); } catch {}
  if (!u?.id) throw new Loi(401, 'Mở form từ nút trong bot Telegram');
  return {id: String(u.id), ten: [u.first_name, u.last_name].filter(Boolean).join(' ').slice(0, 80), username: String(u.username || '').slice(0, 40)};
}
const kiemPubTg = v => {
  let j = null; try { j = typeof v === 'string' && v.length < 3000 ? JSON.parse(v) : null; } catch {}
  if (!j || j.kty !== 'RSA' || typeof j.n !== 'string' || j.e !== 'AQAB' || j.d) throw new Loi(400, 'Khoá máy không hợp lệ');
  return JSON.stringify({kty: 'RSA', n: j.n, e: j.e, alg: 'RSA-OAEP-256', ext: true});
};
const kiemEnvTg = e => { if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || !e.keys?.tb || JSON.stringify(e).length > 6000) throw new Loi(400, 'Gói khoá không hợp lệ'); return JSON.stringify({v: 1, iv: e.iv, ct: e.ct, keys: {tb: String(e.keys.tb), ...(typeof e.keys.may === 'string' ? {may: e.keys.may} : {})}}); };
const TG_VAI = ['tele', 'ctv', 'le_tan', 'dv', 'dd', 'cskh', 'kho', 'hcns', 'ketoan', 'ceo'];
R('GET', '/api/chu/tg-mini', ({req}) => { CHU(req); const c = tgmDoc(); return {bat: !!c?.token, username: c?.username || '', bot_cu: !!ENV.TELEGRAM_BOT_TOKEN}; });
R('POST', '/api/chu/tg-mini', async ({req, res, body}) => {
  const p = CHU(req);
  if (body.tat) { try { fs.unlinkSync(TGM_FILE); } catch {} audit(req, p.u.id, 'tg_mini', 'tắt'); return {ok: true, bat: false}; }
  const token = body.bot_cu ? ENV.TELEGRAM_BOT_TOKEN : String(body.token || '').trim();
  if (!token || (!body.bot_cu && !/^\d{5,15}:[\w-]{30,60}$/.test(token))) throw new Loi(400, 'Token bot không đúng dạng (lấy ở BotFather, dạng 123456:ABC...)');
  let me; try { me = await tgmGoi(token, 'getMe'); } catch (e) { throw new Loi(400, 'Token không dùng được: ' + e.message); }
  const url = (TG_GOC_MOI() || ENV.ORIGIN || 'https://' + String(req.headers.host || '')) + '/tg';
  try { await tgmGoi(token, 'setChatMenuButton', {menu_button: {type: 'web_app', text: 'Mở phiếu', web_app: {url}}}); } catch (e) { throw new Loi(400, 'Không đặt được nút Mở phiếu: ' + e.message); }
  try { await tgmGoi(token, 'setMyDescription', {description: 'Bấm nút Mở phiếu ở góc dưới để mở form làm việc.'}); } catch {}
  fs.writeFileSync(TGM_FILE, JSON.stringify({token, username: me.username || '', luc: now()}), {mode: 0o600});
  audit(req, p.u.id, 'tg_mini', 'bật @' + (me.username || ''));
  return {ok: true, bat: true, username: me.username || ''};
});
// Chủ tra cứu hồ sơ đầy đủ trên Telegram (chủ 27/12 chọn "Đầy đủ"): khoá chủ được trình duyệt chủ niêm phong cho khoá máy
// (không xuất được) của điện thoại chủ; máy chủ chỉ cất gói niêm phong, không mở được. Phiên từ Telegram chỉ xem (GET), sống TG_TRA_GIO giờ.
try { db.exec('ALTER TABLE sessions ADD COLUMN tg_tra TEXT'); } catch {}
const TG_TRA_GIO = 2, TG_TRA_MAX = 20;
const tgTraCho = () => { const a = pjs(keyGet('tg_tra_cho')); return (Array.isArray(a) ? a : a ? [a] : []).filter(x => now() - x.luc < 30 * 60e3); };
const tgTraDs = () => { const a = pjs(keyGet('tg_tra')); return Array.isArray(a) ? a : []; };
const kiemEnvTra = e => { if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || !e.keys?.tb || Object.keys(e.keys).some(k => k !== 'tb' && k !== 'may') || JSON.stringify(e).length > 16000) throw new Loi(400, 'Gói khoá không hợp lệ'); return {v: 1, iv: e.iv, ct: e.ct, keys: {tb: e.keys.tb, ...(typeof e.keys.may === 'string' ? {may: e.keys.may} : {})}}; };
R('GET', '/api/chu/tg-tra', ({req}) => {
  CHU(req);
  const m = pjs(keyGet('tg_tra_ma'));
  return {may: tgTraDs().map(x => ({tg_id: x.tg_id, ten: x.ten, luc: x.luc})), cho: tgTraCho().map(x => ({tg_id: x.tg_id, ten: x.ten, pub: x.pub})),
    ma: m && now() < m.het ? m.ma : '', mini: tgmDoc()?.username || '', ngat: tgNgat()};
});
R('POST', '/api/chu/tg-tra/ma', ({req}) => {
  const p = CHU(req);
  const ma = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  keySet('tg_tra_ma', JSON.stringify({ma, het: now() + 10 * 60e3, uid: p.u.id}));
  return {ma};
});
R('POST', '/api/chu/tg-tra/duyet', ({req, body}) => {
  const p = CHU(req);
  const ds = tgTraCho(), cho = ds.find(x => x.tg_id === String(body.tg_id || ''));
  if (!cho) throw new Loi(404, 'Yêu cầu này không còn, lấy mã mới');
  const env = kiemEnvTra(body.env_chu);
  keySet('tg_tra', JSON.stringify([...tgTraDs().filter(x => x.tg_id !== cho.tg_id), {tg_id: cho.tg_id, ten: cho.ten, pub: cho.pub, env_chu: env, luc: now()}].slice(-TG_TRA_MAX)));
  keySet('tg_tra_cho', JSON.stringify(ds.filter(x => x !== cho)));
  run('DELETE FROM sessions WHERE tg_tra=?', cho.tg_id);
  audit(req, p.u.id, 'tg_tra_duyet', cho.ten);
  return {ok: true};
});
R('POST', '/api/chu/tg-tra/xoa', ({req, body}) => {
  const p = CHU(req), id = String(body.tg_id || '');
  if (body.cho) keySet('tg_tra_cho', JSON.stringify(tgTraCho().filter(x => x.tg_id !== id))); else keySet('tg_tra', JSON.stringify(tgTraDs().filter(x => x.tg_id !== id)));
  run('DELETE FROM sessions WHERE tg_tra=?', id);
  audit(req, p.u.id, 'tg_tra_xoa', id);
  return {ok: true};
});
R('POST', '/api/chu/tg-ngat', ({req, body}) => {
  const p = CHU(req), ngat = !!body.ngat;
  if (ngat) { keySet('tg_ngat', '1'); run('DELETE FROM sessions WHERE tg_tra IS NOT NULL'); }
  else { keySet('tg_ngat', ''); baoTelegram('Chủ đã bật lại kết nối Telegram.'); }
  audit(req, p.u.id, ngat ? 'tg_ngat' : 'tg_bat_lai', '');
  return {ngat};
});
// điện thoại chủ (phiên Telegram) lấy gói khoá niêm phong cho máy mình, tự mở bằng khoá máy
R('GET', '/api/tg/tra-khoa', ({req}) => {
  const p = canDangNhap(req, {roles: ['chu']});
  const x = p.s.tg_tra && tgTraDs().find(m => m.tg_id === p.s.tg_tra);
  if (!x) throw new Loi(403, 'Máy này chưa được duyệt tra cứu');
  return {env_chu: x.env_chu};
});
// máy nhân viên mở Mini App: đã duyệt thì trả link + khoá niêm phong cho máy; chưa thì báo cần khai
R('POST', '/api/tg/vao', ({req, res, body}) => {
  const u = tgKiem(body.init);
  const tra = tgTraDs().find(x => x.tg_id === u.id);
  if (tra) {
    const pub = body.pub ? kiemPubTg(body.pub) : '';
    if (!pub || pubN(tra.pub) !== JSON.parse(pub).n) return {trang_thai: 'chu_may_moi', ten_tg: u.ten, ...tgCuChuyen(req)};
    const chu = q1("SELECT * FROM users WHERE role='chu' AND active=1 ORDER BY id LIMIT 1");
    if (!chu) throw new Loi(409, 'Chưa có tài khoản chủ');
    const tok = crypto.randomBytes(32).toString('base64url');
    run('INSERT INTO sessions(token_hash,user_id,expires,totp_ok,tg_tra) VALUES(?,?,?,1,?)', sha(tok), chu.id, now() + TG_TRA_GIO * 3600e3, u.id);
    res.setHeader('Set-Cookie', `hs=${tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${TG_TRA_GIO * 3600}${COOKIE_SECURE ? '; Secure' : ''}`);
    return {trang_thai: 'chu'};
  }
  const l = q1('SELECT token,vai,nguoi,ten,tg_pub,tg_kenv,tg_kid,tg_may FROM bg_link WHERE tg_id=? AND thu_hoi=0', u.id);
  const cho = q1('SELECT ten_khai,vai_khai FROM tg_cho WHERE tg_id=?', u.id);
  if (l) {
    const pub = body.pub ? kiemPubTg(body.pub) : '', ds = tgMayDs(l);
    const m = pub ? ds.find(x => pubN(x.pub) === JSON.parse(pub).n) : ds[0];
    if (!m) return {trang_thai: cho ? 'cho' : 'may_moi', ten: l.nguoi || l.ten, ...(ds.length ? tgCuChuyen(req) : {})};
    if (!m.kenv || m.kid !== bgKhoa()?.kid) return {trang_thai: 'doi_khoa', ten: l.nguoi || l.ten};
    return {trang_thai: 'ok', token: l.token, k_env: JSON.parse(m.kenv), ten: l.nguoi || l.ten, vai: l.vai};
  }
  if (dxQlTg().some(x => x.tg_id === u.id)) return {trang_thai: 'ql', ten_tg: u.ten};
  return {trang_thai: cho ? 'cho' : 'can_khai', ten_tg: u.ten, ...(cho || {})};
});
// Đổi tên miền Telegram (chủ 28/12: form.1conbot.com). Khoá máy nằm theo tên miền, không chép ra được, nên máy
// ở tên miền mới tạo khoá mới rồi ghé trang cũ: trang cũ chứng minh còn khoá cũ (giải thử thách), mở khoá form và
// niêm phong lại cho khoá mới. Nhân sự không phải xin duyệt lại.
const TG_GOC_CU = () => keyGet('tg_origin_cu') || 'https://hs.byetri.vn';
const TG_GOC_MOI = () => keyGet('tg_origin') || ENV.TG_ORIGIN || '';
const hostCua = u => { try { return new URL(u).host; } catch { return ''; } };
const tgCuChuyen = req => { const cu = TG_GOC_CU(); return TG_GOC_MOI() && hostCua(cu) && String(req.headers.host || '') !== hostCua(cu) ? {cu} : {}; };
const tgThuChuyen = new Map();
R('GET', '/api/tg/goc', () => ({moi: TG_GOC_MOI()}));
R('POST', '/api/tg/chuyen/thu', ({body}) => {
  const u = tgKiem(body.init), pub = kiemPubTg(body.pub_cu), n = JSON.parse(pub).n;
  const tra = tgTraDs().find(x => x.tg_id === u.id), l = q1('SELECT tg_pub,tg_kenv,tg_kid,tg_luc,tg_may FROM bg_link WHERE tg_id=? AND thu_hoi=0', u.id);
  const ds = tra ? [tra.pub] : l ? tgMayDs(l).map(x => x.pub) : [];
  if (!ds.some(p => pubN(p) === n)) throw new Loi(403, 'Máy này chưa được duyệt ở địa chỉ cũ');
  const nonce = crypto.randomBytes(32);
  for (const [k, v] of tgThuChuyen) if (now() > v.het) tgThuChuyen.delete(k);
  tgThuChuyen.set(u.id, {nonce: nonce.toString('base64url'), n, het: now() + 5 * 60e3});
  const key = crypto.createPublicKey({key: JSON.parse(pub), format: 'jwk'});
  return {thu: crypto.publicEncrypt({key, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256'}, nonce).toString('base64url')};
});
R('POST', '/api/tg/chuyen', ({req, body}) => {
  const u = tgKiem(body.init), t = tgThuChuyen.get(u.id);
  tgThuChuyen.delete(u.id);
  if (!t || now() > t.het || typeof body.dap !== 'string' || sha(body.dap) !== sha(t.nonce)) throw new Loi(403, 'Không xác minh được máy cũ. Đóng form rồi bấm Mở phiếu lại');
  const pubMoi = kiemPubTg(body.pub_moi), nMoi = JSON.parse(pubMoi).n;
  const ve = TG_GOC_MOI() || null;
  const tra = tgTraDs().find(x => x.tg_id === u.id);
  if (tra) {
    if (pubN(tra.pub) !== t.n) throw new Loi(403, 'Máy cũ không khớp');
    const env = kiemEnvTra(body.env_chu);
    keySet('tg_tra', JSON.stringify(tgTraDs().map(x => x.tg_id === u.id ? {...x, pub: pubMoi, env_chu: env, luc: now()} : x)));
    run('DELETE FROM sessions WHERE tg_tra=?', u.id);
    audit(req, null, 'tg_chuyen_mien', `chủ tra cứu ${tra.ten || u.id}`);
    return {ok: true, ve};
  }
  const l = q1('SELECT token,nguoi,ten,tg_pub,tg_kenv,tg_kid,tg_luc,tg_may FROM bg_link WHERE tg_id=? AND thu_hoi=0', u.id);
  if (!l) throw new Loi(404, 'Telegram này chưa gắn link nào');
  const k = bgKhoa(); if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  const env = kiemEnvTg(body.k_env);
  let may = tgMayDs(l).filter(x => pubN(x.pub) !== nMoi);
  if (may.length >= TG_MAY_MAX) may = may.filter(x => pubN(x.pub) !== t.n);
  may = [...may, {pub: pubMoi, kenv: env, kid: k.kid, luc: now()}].slice(-TG_MAY_MAX);
  run('UPDATE bg_link SET tg_pub=?,tg_kenv=?,tg_kid=?,tg_luc=?,tg_may=? WHERE token=?', pubMoi, env, k.kid, now(), JSON.stringify(may), l.token);
  audit(req, null, 'tg_chuyen_mien', l.nguoi || l.ten);
  return {ok: true, ve};
});
// Một người có thể dùng nhiều máy (điện thoại + máy tính quầy): mỗi máy một khoá riêng, tối đa TG_MAY_MAX máy mỗi link.
// tg_may = [{pub, kenv, kid, luc}]; link cũ chỉ có tg_pub/tg_kenv thì coi là 1 máy.
const TG_MAY_MAX = 4;
const pubN = p => { try { return JSON.parse(p || '{}').n || ''; } catch { return ''; } };
function tgMayDs(l) {
  try { const a = JSON.parse(l.tg_may || 'null'); if (Array.isArray(a)) return a; } catch {}
  return l.tg_pub ? [{pub: l.tg_pub, kenv: l.tg_kenv, kid: l.tg_kid, luc: l.tg_luc || 0}] : [];
}
R('POST', '/api/tg/xin', ({body}) => {
  const u = tgKiem(body.init);
  const ten = str(body.ten, 60)?.trim().replace(/\s+/g, ' ');
  if (!ten || ten.length < 2) throw new Loi(400, 'Ghi họ tên của bạn');
  // quản lý gắn Telegram nhận báo đề xuất: nhập mã 6 số lấy ở tab Đề xuất trong app
  if (body.vai === 'quanly') {
    let m = null; try { m = JSON.parse(keyGet('dx_ql_ma') || 'null'); } catch {}
    if (!m || now() > m.het || String(body.ma || '').trim() !== m.ma) throw new Loi(400, 'Mã không đúng hoặc đã hết hạn. Lấy mã mới ở tab Đề xuất trong app');
    keySet('dx_ql_ma', '');
    keySet('dx_ql_tg', JSON.stringify([...dxQlTg().filter(x => x.tg_id !== u.id), {tg_id: u.id, ten: (u.ten + (u.username ? ' @' + u.username : '')).slice(0, 120), uid: m.uid, luc: now()}]));
    dxNhanRieng(u.id, 'Đã gắn: từ giờ đề xuất mới của nhân sự sẽ báo riêng cho bạn ở đây.');
    return {ok: true, ql: true};
  }
  if (body.vai === 'chu_tra') {
    let m = null; try { m = JSON.parse(keyGet('tg_tra_ma') || 'null'); } catch {}
    if (!m || now() > m.het || String(body.ma || '').trim() !== m.ma) throw new Loi(400, 'Mã không đúng hoặc đã hết hạn. Lấy mã mới trong app (tab Tra cứu, mục Tra cứu trên Telegram)');
    keySet('tg_tra_ma', '');
    keySet('tg_tra_cho', JSON.stringify([...tgTraCho().filter(x => x.tg_id !== u.id), {tg_id: u.id, ten: (u.ten + (u.username ? ' @' + u.username : '')).slice(0, 120), pub: kiemPubTg(body.pub), luc: now()}].slice(-10)));
    return {ok: true, chu_tra: true};
  }
  if (!TG_VAI.includes(body.vai)) throw new Loi(400, 'Chọn bộ phận');
  const pub = kiemPubTg(body.pub);
  if (!q1('SELECT 1 FROM tg_cho WHERE tg_id=?', u.id) && (q1('SELECT COUNT(*) n FROM tg_cho')?.n || 0) >= 200) throw new Loi(429, 'Đang có quá nhiều yêu cầu chờ duyệt');
  run('INSERT INTO tg_cho(tg_id,ten_tg,username,ten_khai,vai_khai,pub,luc) VALUES(?,?,?,?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET ten_tg=excluded.ten_tg,username=excluded.username,ten_khai=excluded.ten_khai,vai_khai=excluded.vai_khai,pub=excluded.pub,luc=excluded.luc',
    u.id, u.ten, u.username, ten, body.vai, pub, now());
  baoTelegram(`Có người xin mở form qua Telegram: ${ten} (${({tele: 'Telesale', ctv: 'CTV', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng', kho: 'Kho', hcns: 'HCNS', ketoan: 'Kế toán', ceo: 'CEO'})[body.vai]}). Vào hs.byetri.vn, tab Bàn giao, mục "Chờ duyệt Telegram" để duyệt.`);
  return {ok: true};
});
R('POST', '/api/bg-ql/tg-duyet', async ({req, body}) => {
  const p = XEM(req);
  const cho = q1('SELECT * FROM tg_cho WHERE tg_id=?', String(body.tg_id || ''));
  if (!cho) throw new Loi(404, 'Yêu cầu này không còn');
  const l = q1('SELECT token,vai,nguoi,ten,thu_hoi FROM bg_link WHERE token=?', String(body.token || ''));
  if (!l || l.thu_hoi || !TG_VAI.includes(l.vai)) throw new Loi(400, 'Chọn link của người này');
  if (l.vai === 'ceo' && p.u.role !== 'chu') throw new Loi(403, 'Chỉ tài khoản chủ duyệt được Telegram cho link CEO');
  if (l.vai === 'cskh' && !q1("SELECT 1 FROM users WHERE role='cskh' AND active=1 AND bg_token=?", l.token)) throw new Loi(400, 'Link CSKH này chưa gắn tài khoản CSKH. Chọn link "CSKH ..." của tài khoản (tạo ở mục Tài khoản)');
  const k = bgKhoa(); if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  const env = kiemEnvTg(body.k_env);
  // cùng Telegram, cùng link: thêm máy (giữ máy cũ dùng tiếp). Khác link hoặc link đang của Telegram khác: thay hẳn
  const cu = q1('SELECT tg_id,tg_pub,tg_kenv,tg_kid,tg_luc,tg_may FROM bg_link WHERE token=?', l.token);
  const n = pubN(cho.pub), giu = cu?.tg_id === cho.tg_id ? tgMayDs(cu).filter(x => pubN(x.pub) !== n) : [];
  const may = [...giu, {pub: cho.pub, kenv: env, kid: k.kid, luc: now()}].slice(-TG_MAY_MAX);
  db.exec('BEGIN');
  try {
    run('UPDATE bg_link SET tg_id=NULL,tg_pub=NULL,tg_kenv=NULL,tg_kid=NULL,tg_ten=NULL,tg_luc=NULL,tg_may=NULL WHERE tg_id=? AND token<>?', cho.tg_id, l.token);
    run('UPDATE bg_link SET tg_id=?,tg_pub=?,tg_kenv=?,tg_kid=?,tg_ten=?,tg_luc=?,tg_may=? WHERE token=?', cho.tg_id, cho.pub, env, k.kid, (cho.ten_tg + (cho.username ? ' @' + cho.username : '')).slice(0, 120), now(), JSON.stringify(may), l.token);
    run('DELETE FROM tg_cho WHERE tg_id=?', cho.tg_id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'tg_duyet', `${l.nguoi || l.ten} (${l.vai})${giu.length ? ` thêm máy, ${may.length} máy` : ''}`);
  const c = tgmDoc();
  if (c?.token) tgmGoi(c.token, 'sendMessage', {chat_id: cho.tg_id, text: `Đã duyệt. Bấm nút "Mở phiếu" ở góc dưới khung chat để mở form của ${l.nguoi || l.ten}.`}).catch(() => {});
  return {ok: true};
});
R('POST', '/api/bg-ql/tg-tu-choi', ({req, body}) => { XEM(req); run('DELETE FROM tg_cho WHERE tg_id=?', String(body.tg_id || '')); return {ok: true}; });
R('POST', '/api/bg-ql/tg-go', ({req, body}) => {
  const p = XEM(req);
  const n = run('UPDATE bg_link SET tg_id=NULL,tg_pub=NULL,tg_kenv=NULL,tg_kid=NULL,tg_ten=NULL,tg_luc=NULL,tg_may=NULL WHERE token=?', String(body.token || '')).changes;
  if (n) audit(req, p.u.id, 'tg_go', 'gỡ Telegram 1 link');
  return {ok: true};
});
// đổi khoá bàn giao: máy chủ quản lý niêm phong lại khoá mới cho các máy đã duyệt
R('POST', '/api/bg-ql/tg-niem', ({req, body}) => {
  XEM(req);
  const k = bgKhoa(); if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  if (body.kid !== k.kid) throw new Loi(409, 'Khoá vừa đổi, tải lại trang');
  let n = 0;
  // mỗi mục: {token, i (thứ tự máy, mặc định 0), k_env}
  const doi = new Map();
  for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 1200)) {
    const tk = String(x.token || ''); if (!doi.has(tk)) doi.set(tk, []); doi.get(tk).push([Math.max(0, Math.min(TG_MAY_MAX - 1, +x.i || 0)), kiemEnvTg(x.k_env)]);
  }
  for (const [tk, ds] of doi) {
    const l = q1('SELECT tg_id,tg_pub,tg_kenv,tg_kid,tg_luc,tg_may FROM bg_link WHERE token=? AND tg_id IS NOT NULL', tk); if (!l) continue;
    const may = tgMayDs(l); for (const [i, e] of ds) if (may[i]) { may[i].kenv = e; may[i].kid = k.kid; }
    const moi = may.at(-1);
    n += run('UPDATE bg_link SET tg_kenv=?,tg_kid=?,tg_may=? WHERE token=?', moi?.kenv || null, may.every(x => x.kid === k.kid) ? k.kid : l.tg_kid, JSON.stringify(may), tk).changes;
  }
  return {ok: true, n};
});
// Ảnh hồ sơ cũ (gửi trước khi có bản cho lễ tân, hoặc trước khi đổi khoá) chỉ chủ mở được:
// máy của chủ mở niêm phong rồi mã lại bằng K để lễ tân xem. Máy chủ không đọc được ảnh.
const kyCanChuyen = kid => q(`SELECT y.id,y.phieu_id,y.record_id,y.goc_id FROM bg_ky y WHERE y.record_id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM bg_ky_k k WHERE k.ky_id=y.id AND k.kid=?) AND NOT EXISTS(SELECT 1 FROM bg_ky_cv c WHERE c.ky_id=y.id AND c.kid=?) ORDER BY y.id`, kid, kid);
// Mã phiên bản giao diện: đổi mỗi lần đẩy code (giờ sửa các tệp public + server). Form tự so và tải bản mới (chủ 29/12)
let banApp = {luc: 0, v: ''};
R('GET', '/api/ban', () => {
  if (Date.now() - banApp.luc > 10e3) {
    let m = 0; try { for (const f of fs.readdirSync(PUB)) { if (!/\.(js|css|html)$/.test(f)) continue; const t = fs.statSync(path.join(PUB, f)).mtimeMs; if (t > m) m = t; } } catch {}
    banApp = {luc: Date.now(), v: Math.round(m).toString(36) + '.' + BAN_KHOI};
  }
  return {v: banApp.v};
});
R('GET', '/api/bg-ql/ky-chuyen', async ({req}) => {
  CHU(req);
  const k = bgKhoa(); if (!k) return {kid: null, con: 0, ds: []};
  const tat = kyCanChuyen(k.kid), cat = new Map(phieuKy().map(x => [x.id, x.ten]));
  const recs = [...new Set(tat.map(r => r.record_id))].slice(0, 6);
  const ds = tat.filter(r => recs.includes(r.record_id)).map(r => ({ky_id: r.id, phieu_id: r.phieu_id, ten: cat.get(r.phieu_id) || null, record_id: r.record_id}));
  const anh = Object.fromEntries(await Promise.all(recs.map(async id => [id, await Promise.all(q('SELECT env FROM anh WHERE record_id=? ORDER BY rowid', id).map(a => envDay(pjs(a.env))))])));
  return {kid: k.kid, con: tat.length, ds, anh};
});
R('POST', '/api/bg-ql/ky-chuyen', ({req, body}) => {
  CHU(req);
  const k = bgKhoa(); if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  if (body.kid !== k.kid) throw new Loi(409, 'Khoá vừa đổi, tải lại trang');
  let n = 0;
  db.exec('BEGIN');
  try {
    for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 100)) {
      const y = q1('SELECT id,goc_id FROM bg_ky WHERE id=?', Number(x.ky_id)); if (!y) continue;
      if (q1('SELECT 1 x FROM bg_ky_cv WHERE ky_id=? AND kid=?', y.id, k.kid) || q1('SELECT 1 x FROM bg_ky_k WHERE ky_id=? AND kid=?', y.id, k.kid)) continue;
      for (const t of (Array.isArray(x.anh) ? x.anh : []).slice(0, 20)) { run('INSERT INTO bg_ky_k(ky_id,goc_id,kid,env) VALUES(?,?,?,?)', y.id, y.goc_id, k.kid, kiemEnvAnhK(t, k.kid)); n++; }
      run('INSERT OR IGNORE INTO bg_ky_cv(ky_id,kid) VALUES(?,?)', y.id, k.kid);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, null, 'bg_ky_chuyen', String(n));
  return {ok: true, n, con: kyCanChuyen(k.kid).length};
});
// Cùng dạng với tra cứu: "KH006789", "kh 6789" -> KH6789 (trước đây giữ số 0 nên tra cứu không thấy)
const chuanMaBg = v => { const m = String(v || '').toUpperCase().replace(/\s+/g, '').replace(/^MÃ/, ''), d = m.match(/^KH0*(\d{1,9})$/), t = m.match(/^(?:CTV[-:.#]?)?TR[-:.#]?(\d{2,7})$/); return d ? 'KH' + d[1] : t ? 'KHTR' + t[1] : m; };
const kiemMaBg = v => { const m = chuanMaBg(v); if (!/^(KH|CTV)\d{3,8}$/.test(m) && !/^KH[A-Z]{1,3}\d{2,7}$/.test(m)) throw new Loi(400, 'Mã khách phải dạng KH12345, CTV12345 hoặc KHTR2115'); return m; };
// ảnh hồ sơ mã bằng K: như kiemEnvK nhưng cho phép gói lớn (ảnh)
function kiemEnvAnhK(e, kid) {
  if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.iv.length > 40 || e.ct.length > 20e6) throw new Loi(400, e.ct?.length > 20e6 ? 'Ảnh quá nặng (trên 15 MB), chụp lại ảnh rồi gửi' : 'Ảnh hồ sơ không hợp lệ');
  if (e.kid !== kid) throw new Loi(409, 'Link đã đổi khoá. Xin quản lý link mới rồi gửi lại.');
  return JSON.stringify({kid: e.kid, iv: e.iv, ct: e.ct});
}
function kiemEnvGaK(e, kid) {
  if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.iv.length > 40 || e.ct.length > 28e6) throw new Loi(400, e.ct?.length > 28e6 ? 'Ghi âm quá dài (trên 20 MB), gửi phiếu không kèm bản cho tele' : 'Ghi âm không hợp lệ');
  if (e.kid !== kid) throw new Loi(409, 'Link đã đổi khoá. Xin quản lý link mới rồi gửi lại.');
  return JSON.stringify({kid: e.kid, iv: e.iv, ct: e.ct});
}
// chủ 30/12 trưa: tele xem BẢN RÚT GỌN chấm ghi âm tư vấn khách không chốt (không điểm, không lỗi của tư vấn)
const tvChamRg = r => { let t = {}; try { t = JSON.parse(giaiMay(r.tom_may)); } catch {} return {tt: r.trang_thai, luc: r.luc, nguoi: t.nguoi_gui || '', tom_tat: t.tom_tat || '', nhu_cau: t.nhu_cau_khach || '', ket_qua: t.ket_qua || '', keo_lai: t.keo_lai || []}; };
const gaSo = id => { const ds = q('SELECT trang_thai,luc,tom_may FROM cham WHERE goc_id=? ORDER BY luc', id); return ds.length ? {tv_cham: ds.map(tvChamRg)} : {}; };
function kiemEnvK(e, kid) {
  if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.iv.length > 40 || e.ct.length > 200000) throw new Loi(400, 'Gói mã hoá không hợp lệ');
  if (e.kid !== kid) throw new Loi(409, 'Link đã đổi khoá. Xin quản lý link mới rồi gửi lại.');
  return JSON.stringify({kid: e.kid, iv: e.iv, ct: e.ct});
}
const gioPhutVN = t => new Intl.DateTimeFormat('vi-VN', {timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false}).format(t);
// Khách "thu sau" (về nhà thu) chưa xác nhận đã thu, 60 ngày gần nhất
function bgChoThu(kid, buoc = 'dv') {
  return q("SELECT p.id,p.nguoi,p.luc,p.ngay,p.buoc,p.muc,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,p.env_k,p.da_thu_k,p.con_no,p.hen_thu,p.co_bill,c.env_k cha_env FROM bg_phieu p LEFT JOIN bg_phieu c ON c.id=p.cha_id WHERE (?='all' OR p.buoc=?) AND p.thu_sau=1 AND p.da_thu_luc IS NULL AND p.luc>? ORDER BY COALESCE(p.hen_thu,p.ngay), p.luc", buoc, buoc, now() - 90 * 864e5)
    .map(r => { const pj = j => { try { return JSON.parse(j); } catch { return null; } }; const g = j => kid === undefined ? pj(j) : envKid(j, kid); return {...r, env_k: g(r.env_k), da_thu_k: g(r.da_thu_k), cha_env: g(r.cha_env)}; });
}
// Danh sách trong ngày cho nhân viên: tele của ngày + phần dịch vụ đã gắn (chỉ trả gói mã hoá bằng K)
const envKid = (j, kid) => { let e = null; try { e = JSON.parse(j); } catch {} return e && e.kid === kid ? e : null; };
// CSKH không được xem tiền: chỉ trả người, giờ, loại việc + gói tên dịch vụ (dv_k), bỏ hết gói có tiền
const pjs = j => { try { return JSON.parse(j); } catch { return null; } };
const goiCs = (d, kid) => d ? {id: d.id, nguoi: d.nguoi, luc: d.luc, vong: d.vong || 1, stt: d.stt || d.vong || 1, muc: d.muc || null, tk_loai: pjs(d.tk_loai) || [], dv_k: envKid(d.dv_k, kid)} : null;
const thuInfo = d => d.thu_sau ? {thu_sau: 1, da_thu_luc: d.da_thu_luc || null, da_thu_nguoi: d.da_thu_nguoi || null, con_no: d.con_no || 0, hen_thu: d.hen_thu || null, co_bill: d.co_bill || 0} : {};
function bgNgay(ngay, kid) {
  const rows = q('SELECT p.id,p.ngay,p.ma_tra,p.token,p.nguoi,p.buoc,p.muc,p.cha_id,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,l.vai link_vai,p.thu_sau,p.da_thu_luc,p.da_thu_nguoi,p.da_thu_k,p.con_no,p.hen_thu,p.co_bill,p.luc,p.env_k,p.dv_k,p.tk_loai,p.sp_xuat_luc,p.sp_xuat_nguoi,COALESCE(p.sp_thieu,0) sp_thieu,COALESCE(p.khong_chot,0) khong_chot,p.sp_xuat_k,l.ten link_ten FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token WHERE p.ngay=? ORDER BY p.luc', ngay);
  return rows.map(r => ({...r, env_k: envKid(r.env_k, kid), da_thu_k: envKid(r.da_thu_k, kid)}));
}
const bgGui = new Map();
// Phiếu của chính link này còn sửa được: gửi hôm nay hoặc hôm qua (chủ 27/12: cho bổ sung tệp tới hết ngày hôm sau), hoặc khách còn nợ / chưa có bill (90 ngày)
// chủ 28/12: phiếu kế toán đánh Lệch thì người nhập sửa được kể cả quá hạn, tới khi sửa xong
// chủ 29/12: nhân sự được sửa phiếu của mình trong 48 giờ kể từ lúc gửi (trước đây: tới hết ngày hôm sau)
const SUA_HAN = () => now() - 48 * 3600e3;
const SUA_DUOC = "(p.luc>? OR (p.thu_sau=1 AND p.da_thu_luc IS NULL AND p.luc>?) OR EXISTS(SELECT 1 FROM kt_dc x WHERE x.phieu_id=p.id AND x.tt='lech'))";
function bgCuaToi(token, ngay, kid) {
  return q(`SELECT p.id,p.buoc,p.muc,p.cha_id,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,p.ngay,p.luc,p.env_k,COALESCE(p.so_sua,0) so_sua,p.sua_luc,p.thu_sau,p.da_thu_luc,p.da_thu_nguoi,p.con_no,p.hen_thu,p.co_bill,c.env_k cha_env,
      (SELECT ly_do FROM kt_dc x WHERE x.phieu_id=p.id AND x.tt='lech') kt_lech, (SELECT 1 FROM bg_bao_hen x WHERE x.phieu_id=p.id) da_bao_hen, (SELECT nguoi FROM kt_dc x WHERE x.phieu_id=p.id AND x.tt='lech') kt_nguoi
    FROM bg_phieu p LEFT JOIN bg_phieu c ON c.id=p.cha_id WHERE p.token=? AND p.buoc IN ('tele','le_tan','dv','dd') AND ${SUA_DUOC} ORDER BY p.luc DESC LIMIT 300`, token, SUA_HAN(), now() - 90 * 864e5)
    .map(r => ({...r, env_k: envKid(r.env_k, kid), cha_env: r.cha_env ? envKid(r.cha_env, kid) : null})).filter(r => r.env_k);
}
// Lead (chủ 28/12): luôn thấy đủ hồ sơ khách hôm nay + hôm qua còn thiếu của nhân sự bộ phận mình, để đốc thúc
R('GET', '/api/bg/:token/thieu-hs', ({req, params}) => {
  const l = bgLink(params.token, req);
  if (!l.lead) throw new Loi(403, 'Chỉ lead xem được');
  const r = bgTongHopHoSo(ngayVN(), false) || {ct: []};
  const ds = r.ct.map(x => ({...x, dong: x.dong.filter(d => d.vai === l.vai)})).filter(x => x.dong.length);
  return {ngay: ngayVN(), vai: l.vai, ds};
});
// Link form kho / HCNS: vào thẳng các màn của tài khoản kho / HCNS trên app (phiên gắn với link, không mật khẩu)
R('POST', '/api/bg/:token/vao-app', ({req, res, params}) => {
  const l = bgLink(params.token, req, true);
  if (!FORM_APP.includes(l.vai)) throw new Loi(403, 'Link này không mở app được');
  if (req.headers['x-soat'] === '1') throw new Loi(403, 'Đang soát form');
  const u = formUser(l), k = bgKhoa();
  run('UPDATE users SET tp_kho=? WHERE id=?', l.vai === 'hcns' && l.lead ? 1 : 0, u.id);
  taoPhien(res, u, true);
  audit(req, u.id, 'form_vao_app', `${l.vai} · ${l.nguoi || l.ten}`);
  const e = l.vai === 'hcns' ? pjs(keyGet('priv_ns_k')) : null;
  return {ok: true, ns_k: e && k && e.kid === k.kid ? e : null};
});
R('GET', '/api/bg/:token', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai === 'ketoan') { const e = pjs(keyGet('priv_kt_k'));
    return {chi_kt: true, ten: l.ten, vai: l.vai, nguoi: l.nguoi || null, tg: !!l.tg_id, ngay: ngayLam(), kid: k.kid, kt_k: e?.kid === k.kid ? e : null, pub_chu: JSON.parse(keyGet('pub_chu') || 'null')}; }
  // CEO xem theo ngày lịch (sang ngày lúc 23h50 như lễ tân), không theo ngày làm việc tele (từ 19h đã tính hôm sau)
  if (l.vai === 'ceo') return {chi_ceo: true, ten: l.ten, vai: l.vai, nguoi: l.nguoi || null, tg: !!l.tg_id, ngay: ngayHien(), kid: k.kid};
  if (BG_CHI_DX.includes(l.vai)) return {chi_dx: true, app: FORM_APP.includes(l.vai), lead: l.vai === 'hcns' && !!l.lead, ten: l.ten, vai: l.vai, nguoi: l.nguoi || null, tg: !!l.tg_id, ngay: ngayLam(), kid: k.kid, pub_chu: JSON.parse(keyGet('pub_chu') || 'null')};
  // tele, CSKH chọn xem phiếu mình đã gửi ngày khác (chủ 27/12); các bộ phận khác chỉ ngày làm việc
  const ngayHom = ngayTele(), ngayXem = new URL(req.url || '/', 'http://x').searchParams.get('ngay') || '';
  const ngay = ['tele', 'cskh'].includes(l.vai) && /^\d{4}-\d{2}-\d{2}$/.test(ngayXem) && ngayXem <= ngayHom ? ngayXem : ngayHom;
  const hienNgay = ngay === ngayHom ? ngayHien() : ngay, tat = hienNgay !== ngay ? [...bgNgay(hienNgay, k.kid), ...bgNgay(ngay, k.kid)] : bgNgay(ngay, k.kid);
  const dvCua = v => new Map(tat.filter(x => x.buoc === 'dv' && x.cha_id && x.vong === v).map(x => [x.cha_id, x]));
  const dv = dvCua(1), dv2 = dvCua(2), lt = new Map(tat.filter(x => x.buoc === 'le_tan' && x.cha_id).map(x => [x.cha_id, x]));
  const goi = d => d ? {id: d.id, nguoi: d.nguoi, luc: d.luc, vong: d.vong, stt: d.stt, env_k: d.env_k, da_thu_k: d.da_thu_k, ...thuInfo(d)} : null;
  const goiLt = d => d ? {id: d.id, nguoi: d.nguoi, luc: d.luc, env_k: d.env_k, co_bill: d.co_bill || 0, thu_sau: d.thu_sau || 0} : null;
  const xemHet = !laTeleVai(l.vai), laCs = l.vai === 'cskh', laLt = l.vai === 'le_tan'; // lễ tân chỉ thấy phần tele + phần lễ tân, không thấy tư vấn/điều dưỡng
  // phần điều dưỡng của từng khách (upsale tính vào doanh thu tele, sản phẩm tính riêng)
  const ddCua = id => tat.filter(x => x.buoc === 'dd' && x.cha_id === id).map(d => ({...goi(d), muc: d.muc}));
  // sản phẩm điều dưỡng bán: chỉ tên + số lượng (dv_k, không có tiền), lễ tân thấy để xuất hàng
  const spCua = id => tat.filter(d => d.buoc === 'dd' && d.cha_id === id && d.muc === 'san_pham' && !d.khong_chot).map(d => ({id: d.id, nguoi: d.nguoi, luc: d.luc, dv_k: envKid(d.dv_k, k.kid), xuat_luc: d.sp_xuat_luc || null, xuat_nguoi: d.sp_xuat_nguoi || null, thieu: d.sp_thieu || 0, xuat_k: envKid(d.sp_xuat_k, k.kid)}));
  // khách còn chờ giao bù sản phẩm (những ngày trước), lễ tân thấy cho tới khi giao đủ
  const spCho = laLt ? q("SELECT d.id,d.nguoi,d.luc,d.dv_k,d.sp_xuat_luc,d.sp_xuat_nguoi,d.sp_xuat_k,c.env_k cha_env FROM bg_phieu d LEFT JOIN bg_phieu c ON c.id=d.cha_id WHERE d.buoc='dd' AND d.muc='san_pham' AND COALESCE(d.khong_chot,0)=0 AND d.sp_thieu=1 AND d.ngay<>? AND d.luc>? ORDER BY d.luc DESC LIMIT 200", ngay, now() - 120 * 864e5).map(d => ({id: d.id, nguoi: d.nguoi, luc: d.luc, dv_k: envKid(d.dv_k, k.kid), xuat_luc: d.sp_xuat_luc, xuat_nguoi: d.sp_xuat_nguoi, thieu: 1, xuat_k: envKid(d.sp_xuat_k, k.kid), cha_env: envKid(d.cha_env, k.kid)})) : [];
  // khách lễ tân nhận trực tiếp (không qua tele) cũng vào danh sách để tư vấn chọn
  const tele = tat.filter(x => (x.buoc === 'tele' && (xemHet || x.token === l.token)) || (xemHet && x.buoc === 'le_tan' && !x.cha_id))
    .map(x => laCs ? {id: x.id, nguoi: x.nguoi, luc: x.luc, env_k: x.env_k, buoc: x.buoc, cskh: 1, lt: goiCs(lt.get(x.id), k.kid), dv: goiCs(dv.get(x.id), k.kid), dv2: goiCs(dv2.get(x.id), k.kid), dd: tat.filter(d => d.buoc === 'dd' && d.cha_id === x.id).map(d => goiCs(d, k.kid))}
      : {id: x.id, ngay: x.ngay, nguoi: x.nguoi, luc: x.luc, env_k: x.env_k, buoc: x.buoc, cskh: x.link_vai === 'cskh' ? 1 : 0, ...kyCua(x.id), ...(laTeleVai(l.vai) || l.vai === 'cskh' ? gaSo(x.id) : {}), xe: x.buoc === 'tele' ? q1('SELECT env_k,nguoi,luc,so_sua FROM bg_xe WHERE goc_id=?', x.id) || null : null, hoan: hoanCua(x.ma_tra, k.kid), lt: x.buoc === 'le_tan' ? goiLt(x) : goiLt(lt.get(x.id)), dv: laLt ? null : goi(dv.get(x.id)), dv2: laLt ? null : goi(dv2.get(x.id)), dd: laLt ? [] : ddCua(x.id), sp: spCua(x.id)});
  const dvRieng = l.vai === 'dv' ? tat.filter(x => x.buoc === 'dv' && !x.cha_id).map(x => ({...kyCua(x.id), id: x.id, ngay: x.ngay, nguoi: x.nguoi, luc: x.luc, vong: x.vong, env_k: x.env_k, ...thuInfo(x)})) : [];
  const choThu = l.vai === 'dv' || l.vai === 'dd' ? bgChoThu(k.kid, l.vai) : [];
  const cuaToi = ngayHien() !== ngayHom ? [...new Map([...bgCuaToi(l.token, ngayHom, k.kid), ...bgCuaToi(l.token, ngayHien(), k.kid)].map(x => [x.id, x])).values()].sort((a, b) => b.luc - a.luc) : bgCuaToi(l.token, ngayHom, k.kid); // mọi bộ phận sửa được phiếu của mình (chủ 25/12), CSKH cũng vậy
  const ddRieng = l.vai === 'dd' ? tat.filter(x => x.buoc === 'dd' && !x.cha_id).map(x => ({...goi(x), ...kyCua(x.id), muc: x.muc})) : [];
  const khoVt = l.vai === 'dd' ? q("SELECT id,ten,dvt,nhom,(SELECT luc FROM kho_vt_anh a WHERE a.vt_id=kho_vt.id) anh_v FROM kho_vt WHERE an=0 AND nhom='Bán' ORDER BY id") : [];
  const cong = l.vai === 'dd' ? ddCongMau() : null;
  const congCuaToi = l.vai === 'dd' ? q("SELECT id,so,luc,ngay,ma_kh,dich_vu,gio_vao,gio_ra,cong,ghi_chu,thay_cho FROM kho_phieu WHERE bg_token=? AND kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND ngay IN (?,?) ORDER BY luc DESC LIMIT 100", l.token, ngay, ngayVN())
    .map(p => ({...p, cong: p.cong ? JSON.parse(p.cong) : [], dong: q("SELECT vt_id, sl FROM kho_dong WHERE khoa=? AND huy IN (0,2)", 'pk:' + p.id), so_sua: q1('WITH RECURSIVE t(id,c) AS (SELECT ?,0 UNION ALL SELECT k.thay_cho,t.c+1 FROM kho_phieu k JOIN t ON k.id=t.id WHERE k.thay_cho IS NOT NULL) SELECT MAX(c) n FROM t', p.id).n})) : [];
  const cs = laCs ? bgCsDs(l.uid, k) : {};
  const kyVai = KY_VAI.includes(l.vai);
  const khoMini = laLt ? q("SELECT v.id,v.ten,v.dvt,v.dm_mini dm,(SELECT luc FROM kho_vt_anh a WHERE a.vt_id=v.id) anh_v,(SELECT COALESCE(SUM(CASE WHEN m.loai IN ('nhap','dc','nhan') THEN m.sl ELSE -m.sl END),0) FROM kho_dong m WHERE m.vt_id=v.id AND m.huy=0 AND m.kho='mini') ton FROM kho_vt v WHERE v.mini=1 AND v.an=0 ORDER BY v.ten") : [];
  return {...cs, ngay_hien: hienNgay, sp_cho: spCho, kho_mini: khoMini, cua_toi: cuaToi, cong_cua_toi: congCuaToi, phieu_ky: kyVai ? phieuKy() : [], bo_sung: kyVai ? kyCanBoSung(l.vai === 'le_tan' ? null : l.vai, k.kid) : [], ...(l.vai === 'dv' ? {tv_ds: tvDs()} : {}), ten: l.ten, vai: l.vai, nguoi: l.nguoi || null, lead: l.lead && ['tele', 'dv', 'dd', 'le_tan'].includes(l.vai) ? 1 : 0, ctv: l.ctv && l.vai === 'tele' ? 1 : 0, td: l.c2c && l.vai === 'cskh' ? 1 : 0, team: l.lead ? l.team || null : null, tg: !!l.tg_id, ngay: ngayHien() < ngayHom ? ngayHien() : ngayHom, ngay_xem: hienNgay, tk_loai: l.vai === 'dd' ? TK_LOAI : [], kid: k.kid, mau: bgMau()[l.vai], mau_tele: bgMau().tele, dv_dm: dvDm(), nhan_su: nsDay(), pub_chu: JSON.parse(keyGet('pub_chu')), pub_goi: keyGet('pub_goi') ? JSON.parse(keyGet('pub_goi')) : null, pub_kt: keyGet('pub_kt') ? JSON.parse(keyGet('pub_kt')) : null, tele, dv_rieng: dvRieng, dd_rieng: ddRieng, kho_vt: khoVt, cong, cho_thu: choThu, hoan: laTeleVai(l.vai) ? [] : bgHoanDs(k.kid), nguoi_bao: l.vai === 'le_tan' ? q("SELECT DISTINCT COALESCE(nguoi,ten) nguoi,vai FROM bg_link WHERE thu_hoi=0 AND COALESCE(nguoi,ten) IS NOT NULL AND vai IN ('dv','tele','cskh') ORDER BY vai,nguoi") : []};
});
// Tư vấn tìm khách tele bàn giao những ngày trước (khách hẹn lại, đến muộn): theo đúng mã, 14 ngày gần nhất
R('POST', '/api/bg/:token/tim', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai === 'tele' || !k) throw new Loi(403, 'Link này không tìm được khách');
  const laCs = l.vai === 'cskh';
  const ip = ipOf(req), r = bgGui.get('tim:' + ip);
  if (r && now() - r.t < 3600e3 && r.n >= 60) throw new Loi(429, 'Tìm quá nhiều lần, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set('tim:' + ip, {n: 1, t: now()}); else r.n++;
  // CSKH tra bằng SĐT: trình duyệt băm số bằng khoá K, máy chủ chỉ thấy bản băm
  // CSKH bấm gợi ý tên: tra theo mã băm lấy từ danh bạ cs-ten
  if (laCs && HEX64.test(body.mt || '')) { const mt = body.mt;
    if (!q1("SELECT 1 FROM cs_cu WHERE ma_tra=? UNION SELECT 1 FROM bg_phieu WHERE ma_tra=? LIMIT 1", mt, mt)) return {thay: false};
    const n = q1('SELECT user_id FROM cs_nhan WHERE ma_tra=?', mt); if (n && n.user_id !== l.uid) return {thay: false};
    const r = csKhach(mt, k); return r ? {...r, cua_toi: n ? 1 : 0} : {thay: false}; }
  if (laCs && HEX64.test(body.sdt_an || '')) { const b = q1('SELECT ma_tra FROM cs_bi_danh WHERE an_tra=?', anTra(body.sdt_an)); if (!b) return {thay: false};
    const n = q1('SELECT user_id FROM cs_nhan WHERE ma_tra=?', b.ma_tra); if (n && n.user_id !== l.uid) return {thay: false};
    const r = csKhach(b.ma_tra, k); return r ? {...r, cua_toi: n ? 1 : 0} : {thay: false}; }
  const ma = kiemMaBg(body.ma);
  const x = q1("SELECT id,nguoi,luc,ngay,env_k,buoc FROM bg_phieu WHERE (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL)) AND ma_tra=? AND luc>? ORDER BY ngay=? DESC, buoc='tele' DESC, luc DESC LIMIT 1", hmac('ma:' + ma), now() - ((body.hoan && l.vai === 'le_tan') || l.vai === 'dd' || laCs ? (laCs ? 365 : 180) : 14) * 864e5, ngayHien());
  if (laCs) { const mt = hmac('ma:' + ma), n = q1('SELECT user_id FROM cs_nhan WHERE ma_tra=?', mt);
    if (n && n.user_id !== l.uid) return {thay: false};
    const r = csKhach(mt, k); return r ? {...r, cua_toi: n ? 1 : 0} : {thay: false}; }
  if (!x) return {thay: false};
  let e = null; try { e = JSON.parse(x.env_k); } catch {}
  const dvV = v => { const d = q1("SELECT id,nguoi,luc,env_k,thu_sau,da_thu_luc,da_thu_nguoi,da_thu_k,con_no,hen_thu,co_bill FROM bg_phieu WHERE buoc='dv' AND cha_id=? AND COALESCE(vong,1)=?", x.id, v); if (!d) return null; return {id: d.id, nguoi: d.nguoi, luc: d.luc, vong: v, env_k: envKid(d.env_k, k.kid), da_thu_k: envKid(d.da_thu_k, k.kid), ...thuInfo(d)}; };
  const ltR = x.buoc === 'le_tan' ? x : q1("SELECT id,nguoi,luc,ngay,env_k,co_bill FROM bg_phieu WHERE buoc='le_tan' AND cha_id=?", x.id);
  // chủ 28/12 (KH47680): khách đã qua lễ tân ngày trước, hôm nay quay lại làm thì lễ tân tiếp nhận như lượt mới
  const taiDen = ltR && ltR.ngay && ltR.ngay < ngayHien() ? ltR.ngay : null;
  if (l.vai === 'dv' && taiDen) return {thay: false, cho_lt: taiDen};
  const lt = ltR && !(l.vai === 'le_tan' && !body.hoan && taiDen) ? {id: ltR.id, nguoi: ltR.nguoi, luc: ltR.luc, env_k: envKid(ltR.env_k, k.kid), co_bill: ltR.co_bill || 0} : null;
  const dd = q("SELECT id,nguoi,luc,muc,env_k,thu_sau,da_thu_luc,da_thu_nguoi,da_thu_k,con_no,hen_thu,co_bill FROM bg_phieu WHERE buoc='dd' AND cha_id=? ORDER BY luc", x.id)
    .map(d => ({id: d.id, nguoi: d.nguoi, luc: d.luc, muc: d.muc, env_k: envKid(d.env_k, k.kid), da_thu_k: envKid(d.da_thu_k, k.kid), ...thuInfo(d)}));
  // lễ tân tra mã: chỉ phần tele + lễ tân; riêng lên phiếu hoàn tiền mới cần số tiền vòng tư vấn để tính tổng đã thu
  const anKhac = l.vai === 'le_tan' && !body.hoan;
  return {thay: true, id: x.id, buoc: x.buoc, nguoi: x.nguoi, luc: x.luc, ngay: x.ngay, env_k: e && e.kid === k.kid ? e : null, lt, ...kyCua(x.id), dv: anKhac ? null : dvV(1), dv2: anKhac ? null : dvV(2), dd: anKhac || l.vai === 'le_tan' ? [] : dd, ...(l.vai === 'le_tan' && taiDen ? {tai_den: taiDen} : {})};
});
// CSKH tra mã: thông tin tele (không có SĐT) + ai làm gì, tên dịch vụ đã làm. Không gửi gói nào có tiền
// CSKH tra mã: gộp lịch sử mọi lần khách đến trong 1 năm, chỉ tên dịch vụ + ai làm, không gói nào có tiền
function bgTimCs(x, k, maTra) {
  const goc = q("SELECT p.id,p.nguoi,p.luc,p.ngay,p.env_k,p.buoc,(SELECT l.vai FROM bg_link l WHERE l.token=p.token) vai FROM bg_phieu p WHERE (p.buoc='tele' OR (p.buoc='le_tan' AND p.cha_id IS NULL)) AND p.ma_tra=? AND p.luc>? ORDER BY p.luc", maTra, now() - 365 * 864e5);
  // phần tele gốc (người tele bàn giao lần đầu, không phải lịch CSKH) để hiện thông tin khách
  const tl = [...goc].reverse().find(g => g.buoc === 'tele' && g.vai !== 'cskh') || goc.find(g => g.buoc === 'tele');
  let e = null; try { e = tl && JSON.parse(tl.env_k); } catch {}
  const ids = goc.map(g => g.id), cs = ids.length ? q(`SELECT id,nguoi,luc,muc,COALESCE(vong,1) vong,COALESCE(stt,vong,1) stt,buoc,dv_k,tk_loai FROM bg_phieu WHERE cha_id IN (${ids.map(() => '?').join(',')}) ORDER BY luc`, ...ids) : [];
  const g = d => goiCs(d, k.kid);
  const sg = q1(`SELECT sdt_goi FROM bg_phieu WHERE sdt_goi IS NOT NULL AND (id IN (${ids.map(() => '?').join(',')}) OR cha_id IN (${ids.map(() => '?').join(',')})) ORDER BY luc DESC LIMIT 1`, ...ids, ...ids);
  return {thay: true, sdt_goi: sg ? JSON.parse(sg.sdt_goi) : null, id: x.id, buoc: tl ? 'tele' : x.buoc, nguoi: (tl || x).nguoi, luc: (tl || x).luc, ngay: (tl || x).ngay, env_k: e && e.kid === k.kid ? e : null, chi_dv: 1, so_lan: goc.length,
    lt: g(cs.filter(d => d.buoc === 'le_tan').pop()), dv: g(cs.find(d => d.buoc === 'dv' && d.vong === 1)), dv2: g(cs.find(d => d.buoc === 'dv' && d.vong === 2)),
    dd: cs.filter(d => d.buoc === 'dd').map(g), lt_ds: cs.filter(d => d.buoc === 'le_tan').map(g), dv_ds: cs.filter(d => d.buoc === 'dv').map(g)};
}
// CSKH: khách đã làm xong (có tư vấn hoặc điều dưỡng) trong 90 ngày chưa ai nhận + khách mình đã nhận
function kiemSdtGoi(v) {
  const t = JSON.stringify(v);
  if (!v || typeof v !== 'object' || t.length > 5000 || !v.keys?.goi) throw new Loi(400, 'Bản SĐT gọi không hợp lệ');
  return t;
}
const GOC_CS = "SELECT id,nguoi,luc,ngay,env_k,buoc FROM bg_phieu WHERE (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL)) AND ma_tra=? ORDER BY buoc='tele' DESC, luc DESC LIMIT 1";
// chủ 28/12: CSKH cần thấy phiếu công điều dưỡng (dịch vụ, ekip, lời dặn bác sĩ ở ghi chú). Không gửi vật tư, không có tiền
let congCsBo = {t: 0, m: null};
function congCs(mt) {
  if (!congCsBo.m || now() - congCsBo.t > 20e3) {
    const m = new Map();
    for (const r of q("SELECT so,luc,ngay,ma_kh,dich_vu,cong,ghi_chu,nguoi_lap FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND ma_kh IS NOT NULL AND ma_kh!='' AND luc>? ORDER BY luc", now() - 400 * 864e5)) {
      const c = chuanMa(r.ma_kh); if (!c) continue;
      let cong = []; try { cong = JSON.parse(r.cong || '[]'); } catch {}
      const key = hmac('ma:' + c), ds = m.get(key) || []; m.set(key, ds);
      ds.push({so: r.so, luc: r.luc, ngay: r.ngay || '', dich_vu: r.dich_vu || '', cong: (Array.isArray(cong) ? cong : []).filter(x => x && x.vai && x.nguoi).map(x => [String(x.vai), String(x.nguoi)]),
        ghi_chu: r.ghi_chu || '', nguoi_lap: String(r.nguoi_lap || '').replace(/ \(điều dưỡng\)$/, '')});
    }
    congCsBo = {t: now(), m};
  }
  return congCsBo.m.get(mt) || [];
}
function csKhach(mt, k) {
  const x = q1(GOC_CS, mt), cu = q1('SELECT id,env_k,env_bang,sdt_goi,cuoi FROM cs_cu WHERE ma_tra=?', mt);
  const cuK = cu ? envKid(cu.env_k, k.kid) : null, bangK = cu ? envKid(cu.env_bang, k.kid) : null, cuGoi = cu?.sdt_goi ? pjs(cu.sdt_goi) : null;
  if (x) { const r = bgTimCs(x, k, mt); r.cong = congCs(mt); r.cu_k = cuK; r.bang_k = bangK; if (!r.sdt_goi && cuGoi) r.sdt_goi = cuGoi; return r; }
  if (!cu) return null;
  return {thay: true, id: -cu.id, buoc: 'cu', nguoi: '', luc: Date.parse((cu.cuoi || '2000-01-01') + 'T12:00:00+07:00'), ngay: cu.cuoi, env_k: null, cu_k: cuK, bang_k: bangK, sdt_goi: cuGoi, chi_dv: 1, so_lan: 0, dd: [], lt_ds: [], dv_ds: [], cong: congCs(mt)};
}
function bgCsDs(uid, k) {
  const da = new Map(q('SELECT ma_tra,user_id FROM cs_nhan').map(r => [r.ma_tra, r.user_id]));
  const xong = q(`SELECT g.ma_tra, MAX(c.luc) luc FROM bg_phieu g JOIN bg_phieu c ON c.cha_id=g.id AND c.buoc IN ('dv','dd')
    WHERE (g.buoc='tele' OR (g.buoc='le_tan' AND g.cha_id IS NULL)) AND c.luc>? GROUP BY g.ma_tra ORDER BY luc DESC LIMIT 300`, now() - 90 * 864e5);
  const goi = (mt, luc) => { const x = csKhach(mt, k); return x ? {...x, xong_luc: luc} : null; };
  const cho = xong.filter(r => !da.has(r.ma_tra)).map(r => goi(r.ma_tra, r.luc)).filter(Boolean);
  const cuaToi = q('SELECT ma_tra,luc FROM cs_nhan WHERE user_id=? ORDER BY luc DESC LIMIT 500', uid).map(r => goi(r.ma_tra, r.luc)).filter(Boolean);
  return {cs_cho: cho, cs_cua_toi: cuaToi};
}
R('GET', '/api/bg-ql/cs-cu', ({req}) => { CHU(req); return {n: q1('SELECT COUNT(*) n FROM cs_cu').n, luc: q1('SELECT MAX(luc) luc FROM cs_cu').luc || null}; });
R('POST', '/api/bg-ql/cs-cu', ({req, body}) => {
  CHU(req); const k = bgKhoa();
  if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  const ds = Array.isArray(body.ds) ? body.ds : [];
  if (ds.length > 300) throw new Loi(400, 'Tối đa 300 khách mỗi lần');
  let n = 0;
  for (const d of ds) {
    const ma = chuanMaBg(d.ma); if (!/^[A-Z0-9_-]{2,20}$/.test(ma)) continue;
    const env = kiemEnvK(d.env_k, k.kid), ngays = [...new Set((Array.isArray(d.ngay) ? d.ngay : []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(-300);
    const mt = hmac('ma:' + ma), sg = d.sdt_goi ? kiemSdtGoi(d.sdt_goi) : null;
    run('INSERT INTO cs_cu(ma_tra,env_k,sdt_goi,cuoi,luc) VALUES(?,?,?,?,?) ON CONFLICT(ma_tra) DO UPDATE SET env_k=excluded.env_k, sdt_goi=COALESCE(excluded.sdt_goi, cs_cu.sdt_goi), cuoi=MAX(COALESCE(excluded.cuoi,\'\'), COALESCE(cs_cu.cuoi,\'\')), luc=excluded.luc',
      mt, env, sg, ngays.at(-1) || null, now());
    run('DELETE FROM cs_cu_ngay WHERE ma_tra=?', mt);
    for (const g of ngays) run('INSERT INTO cs_cu_ngay(ma_tra,ngay) VALUES(?,?)', mt, g);
    n++;
  }
  return {n};
});
// Nạp hồ sơ CSKH cũ từ Google Sheet: trình duyệt của chủ đọc file, mã hoá bằng K rồi gửi. Không có tiền.
// ma: mã KH (nếu bảng có); an: băm SĐT/ tên+ngày bằng K khi không có mã; bi_danh: băm SĐT để CSKH tra bằng số
const HEX64 = /^[a-f0-9]{64}$/;
const maTraCs = d => { const ma = chuanMaBg(d.ma || ''); if (/^[A-Z0-9_-]{2,20}$/.test(ma)) return hmac('ma:' + ma); if (HEX64.test(d.an || '')) return hmac('an:' + d.an); return null; };
const anTra = a => hmac('sdtan:' + a);
R('GET', '/api/bg-ql/cs-bang', ({req}) => { CHU(req); return {n: q1('SELECT COUNT(*) n FROM cs_cu WHERE env_bang IS NOT NULL').n, nhan: q1('SELECT COUNT(*) n FROM cs_nhan').n}; });
R('POST', '/api/bg-ql/cs-bang', ({req, body}) => {
  CHU(req); const k = bgKhoa();
  if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  const ds = Array.isArray(body.ds) ? body.ds : [];
  if (ds.length > 300) throw new Loi(400, 'Tối đa 300 khách mỗi lần');
  let n = 0, nhan = 0;
  for (const d of ds) {
    const mt = maTraCs(d); if (!mt) continue;
    const env = kiemEnvK(d.env_k, k.kid), ngays = [...new Set((Array.isArray(d.ngay) ? d.ngay : []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(-300);
    const sg = d.sdt_goi ? kiemSdtGoi(d.sdt_goi) : null, et = d.env_ten ? kiemEnvK(d.env_ten, k.kid) : null;
    run("INSERT INTO cs_cu(ma_tra,env_k,env_bang,sdt_goi,cuoi,luc,env_ten) VALUES(?,'',?,?,?,?,?) ON CONFLICT(ma_tra) DO UPDATE SET env_bang=excluded.env_bang, sdt_goi=COALESCE(cs_cu.sdt_goi, excluded.sdt_goi), cuoi=MAX(COALESCE(excluded.cuoi,''), COALESCE(cs_cu.cuoi,'')), luc=excluded.luc, env_ten=COALESCE(excluded.env_ten, cs_cu.env_ten)",
      mt, env, sg, ngays.at(-1) || null, now(), et);
    run('DELETE FROM cs_bang_ngay WHERE ma_tra=?', mt);
    for (const g of ngays) run('INSERT INTO cs_bang_ngay(ma_tra,ngay) VALUES(?,?)', mt, g);
    for (const a of (Array.isArray(d.bi_danh) ? d.bi_danh : []).slice(0, 5)) if (HEX64.test(a)) run('INSERT INTO cs_bi_danh(an_tra,ma_tra) VALUES(?,?) ON CONFLICT(an_tra) DO UPDATE SET ma_tra=excluded.ma_tra', anTra(a), mt);
    // chủ 30/12: tệp nhập lên luôn ở trạng thái CHƯA NHẬN, CSKH tự bấm nhận (không tự gán theo cột phụ trách)
    n++;
  }
  return {n, nhan};
});
// Danh bạ tên cho CSKH (chủ 29/12: tra theo tên + gợi ý): mỗi khách 1 gói nhỏ mã hoá K, trình duyệt CSKH tự mở rồi lọc.
// Không gửi khách CSKH khác đã nhận. k = mã băm để bấm gợi ý tra thẳng (không lộ mã thật).
R('POST', '/api/bg/:token/cs-ten', ({req, params}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'cskh' || !k) throw new Loi(403, 'Chỉ CSKH tra theo tên');
  const da = new Map(q('SELECT ma_tra,user_id FROM cs_nhan').map(r => [r.ma_tra, r.user_id]));
  const out = new Map();
  for (const r of q("SELECT ma_tra, env_k, ngay, MAX(luc) luc FROM bg_phieu WHERE (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL)) AND luc>? GROUP BY ma_tra", now() - 365 * 864e5)) {
    const e = envKid(r.env_k, k.kid); if (e) out.set(r.ma_tra, {k: r.ma_tra, e, n: r.ngay});
  }
  for (const r of q('SELECT ma_tra, env_ten, env_k, CASE WHEN env_ten IS NULL THEN env_bang END env_bang, cuoi FROM cs_cu')) {
    if (out.has(r.ma_tra)) continue;
    const e = envKid(r.env_ten, k.kid) || envKid(r.env_k, k.kid) || envKid(r.env_bang, k.kid); if (e) out.set(r.ma_tra, {k: r.ma_tra, e, n: r.cuoi || ''});
  }
  return {ds: [...out.values()].filter(x => { const u = da.get(x.k); return !u || u === l.uid; }).slice(0, 8000)};
});
R('POST', '/api/bg/:token/cs-ngay', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'cskh' || !k) throw new Loi(403, 'Chỉ CSKH xem theo ngày');
  const ngay = /^\d{4}-\d{2}-\d{2}$/.test(body.ngay || '') ? body.ngay : ngayLam();
  const da = new Map(q('SELECT ma_tra,user_id FROM cs_nhan').map(r => [r.ma_tra, r.user_id]));
  const mts = [...new Set([...q("SELECT ma_tra, MAX(luc) luc FROM bg_phieu WHERE buoc IN ('le_tan','dv','dd') AND ngay=? GROUP BY ma_tra ORDER BY luc DESC LIMIT 300", ngay).map(r => r.ma_tra),
    ...q('SELECT ma_tra FROM cs_cu_ngay WHERE ngay=? LIMIT 300', ngay).map(r => r.ma_tra), ...q('SELECT ma_tra FROM cs_bang_ngay WHERE ngay=? LIMIT 300', ngay).map(r => r.ma_tra)])];
  const ds = [];
  for (const mt of mts) {
    const u = da.get(mt); if (u && u !== l.uid) continue;
    const x = csKhach(mt, k); if (x) ds.push({...x, cua_toi: u ? 1 : 0});
  }
  return {ngay, ds};
});
// Tra khách trên CRM theo mã KH (mã KH = KH + ID khách CRM). Chủ 27/12: tele tra để gắn lịch sử CRM vào phiếu,
// CSKH lấy SĐT gọi khách. SĐT chỉ trả cho CSKH (khách có trong app, không phải khách CSKH khác đã nhận); tele không bao giờ nhận SĐT.
const crmNho = new Map();
const SO_DT_S = /(?:\+?84|\b0)(?:[\s.-]?\d){8,10}\b/g;
async function crmKhach(cid) {
  const c = crmNho.get(cid); if (c && now() - c.t < 10 * 60e3) return c.v;
  const d = await crmGoiCham('get_customer_detail', {customer_id: cid});
  let ghi = []; try { ghi = (await crmGoiCham('get_customer_notes', {customer_id: cid, per_page: 50})).notes || []; } catch {}
  let goi = []; try { goi = await crmGoiKhach(cid); } catch {}
  const ten = a => (a || []).map(x => x?.name).filter(Boolean).join(', ');
  const v = {id: cid, ten: str(d.name, 80), so: String(d.phone || '').replace(/[^\d+]/g, ''), dich_vu: ten(d.services), nguon: str(d.source?.name, 80), co_so: str(d.branch?.name, 60),
    phu_trach: ten(d.assigned_to), tao: str(d.created_at || d.date, 19),
    ghi_chu: ghi.slice(0, 50).map(n => ({luc: str(n.at, 16), nguoi: str(n.by, 60), nd: String(n.text || '').replace(SO_DT_S, '***').replace(/\s+/g, ' ').trim().slice(0, 600)})).filter(n => n.nd), cuoc_goi: goi};
  if (crmNho.size > 500) crmNho.clear();
  crmNho.set(cid, {t: now(), v}); return v;
}
// Lịch sử cuộc gọi tổng đài của 1 khách trên CRM (93 ngày gần nhất, tối đa 30 cuộc). Chủ 29/12: hiện ở thẻ khách của chủ và form tele/CSKH.
// Không trả SĐT, không trả file ghi âm (CRM không cấp file qua kết nối AI).
const crmGoiNho = new Map();
async function crmGoiKhach(cid) {
  const c = crmGoiNho.get(cid); if (c && now() - c.t < 10 * 60e3) return c.v;
  const den = ngayVN(), tu = congNgay(den, -92);
  const d = await crmGoiCham('search_calls', {customer_id: cid, from: tu, to: den, per_page: 30});
  const v = (d.calls || []).map(x => ({luc: str(x.at, 16), nguoi: str(x.staff?.name, 60), chieu: x.direction === 'inbound' ? 'Khách gọi đến' : 'Gọi đi',
    kq: str(x.result_label || x.result, 30), giay: +x.talk_seconds || 0, ghi_am: x.has_recording ? 1 : 0}));
  if (crmGoiNho.size > 500) crmGoiNho.clear();
  crmGoiNho.set(cid, {t: now(), v}); return v;
}
R('GET', '/api/chu/crm-goi/:ma', async ({req, params}) => {
  CHU(req);
  const m = String(params.ma || '').toUpperCase().match(/^(?:KH)?(\d{1,9})$/);
  if (!m) return {ds: [], bo_qua: 'không phải mã CRM'};
  if (!docJson(CRM_FILE)?.access) return {ds: [], loi: 'App chưa nối CRM'};
  try { return {ds: await crmGoiKhach(+m[1])}; }
  catch (e) { return {ds: [], loi: crmChoDen() ? 'CRM đang tạm chặn vì gọi nhiều, thử lại sau' : /CRM_NGAT/.test(e.message) ? 'Kết nối CRM bị ngắt, vào Cài đặt kết nối lại' : 'CRM chưa trả lời được'}; }
});
R('POST', '/api/bg/:token/crm', async ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (!['tele', 'cskh'].includes(l.vai)) throw new Loi(403, 'Chỉ tele, CSKH tra CRM');
  const ma = chuanMaBg(body.ma || ''), m = ma.match(/^KH(\d{1,9})$/);
  if (!m) throw new Loi(400, 'Mã này không phải mã CRM (KH + số), không tra được');
  const r = bgGui.get('crm:' + l.token);
  if (r && now() - r.t < 3600e3 && r.n >= 120) throw new Loi(429, 'Tra CRM quá nhiều lần, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set('crm:' + l.token, {n: 1, t: now()}); else r.n++;
  if (!docJson(CRM_FILE)?.access) throw new Loi(503, 'App chưa nối CRM, báo chủ');
  let v; try { v = await crmKhach(+m[1]); } catch (e) {
    if (/^CRM: /.test(e.message)) return {thay: false};
    if (/^CRM_NGAT|chưa kết nối CRM/.test(e.message)) throw new Loi(503, 'Kết nối CRM của app đang bị ngắt, đã báo chủ nối lại. Tạm thời cứ điền form bình thường rồi gửi.');
    const cho = crmChoDen();
    if (cho) throw new Loi(429, 'CRM đang tạm chặn vì nhiều lượt tra, thử lại sau ' + new Date(cho).toLocaleTimeString('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit'}));
    console.error('[crm] tra mã lỗi:', String(e.message).slice(0, 200));
    throw new Loi(502, 'CRM chưa trả lời được, thử lại sau ít phút');
  }
  const {so, ...ra} = v;
  // chủ 27/12: CSKH tra được SĐT mọi mã CRM; mỗi người tối đa 100 số/ngày, mỗi lần lấy số ghi nhật ký
  if (l.vai === 'cskh' && so) {
    const k = 'crmso:' + (l.uid || l.token) + ':' + ngayVN(), d = bgGui.get(k) || {n: 0, t: now(), ma: new Set()};
    if (!d.ma.has(ma)) {
      if (d.n >= 100) throw new Loi(429, 'Hôm nay đã lấy đủ 100 SĐT từ CRM, mai lấy tiếp hoặc báo chủ');
      d.n++; d.ma.add(ma); bgGui.set(k, d); audit(req, l.uid, 'cskh_crm_sdt', ma);
    }
    ra.so = so;
  }
  return {thay: true, ma, ...ra};
});
// báo bù (chủ 28/12): form tư vấn tự gửi các phiếu Cọc / Hẹn lại hôm nay, hôm qua mà bot chưa báo (máy chủ không đọc được kết quả đã mã hoá)
// chủ 28/12: báo bù không phụ thuộc tư vấn mở lại form. Máy chủ không có khoá đọc kết quả, nên form lễ tân / tư vấn
// nào đang mở cũng tự lấy phiếu tư vấn hôm nay chưa báo (gói dv_k: chỉ tên dịch vụ + kết quả), giải mã rồi gửi báo bù
R('GET', '/api/bg/:token/cho-bao', ({req, params}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (!['le_tan', 'dv'].includes(l.vai) || !k) return {ds: []};
  const ds = q("SELECT p.id,p.cha_id,p.dv_k FROM bg_phieu p WHERE p.buoc='dv' AND p.ngay=? AND p.dv_k IS NOT NULL AND NOT EXISTS (SELECT 1 FROM bg_bao_hen h WHERE h.phieu_id=p.id) ORDER BY p.id LIMIT 30", ngayHien());
  return {ds: ds.map(p => ({id: p.id, dv_k: envKid(p.dv_k, k.kid),
    goc: q("SELECT env_k FROM bg_phieu WHERE (id=? OR (cha_id=? AND buoc='le_tan')) AND env_k IS NOT NULL", p.cha_id, p.cha_id).map(r => envKid(r.env_k, k.kid)).filter(Boolean)}))};
});
R('POST', '/api/bg/:token/bao-hen', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (!['dv', 'le_tan'].includes(l.vai)) throw new Loi(403, 'Chỉ form tư vấn, lễ tân');
  const p = q1(`SELECT id,cha_id,ma_tra,nguoi,luc,ngay,COALESCE(vong,1) vong FROM bg_phieu WHERE id=? ${l.vai === 'dv' && !body.chung ? 'AND token=?' : 'AND ?=?'} AND buoc='dv' AND ngay>=?`, +body.id, ...(l.vai === 'dv' && !body.chung ? [l.token] : [1, 1]), congNgayBg(ngayHien(), -1));
  if (!p) throw new Loi(404, 'Không có phiếu này');
  const b = baoCua(body.bao), ma = kiemMaBg(b.ma), kq = tenBao(b.kq);
  if (hmac('ma:' + ma) !== p.ma_tra) throw new Loi(400, 'Mã khách không khớp phiếu');
  if (!/cọc|hẹn lại|không chốt|fail/i.test(kq) || (p.vong === 2 && !/không chốt|fail/i.test(kq))) { run('INSERT OR IGNORE INTO bg_bao_hen(phieu_id,luc) VALUES(?,?)', p.id, now()); return {ok: true, bao: false}; }
  // phiếu cọc gửi từ bản 28/12 11:43 đã được báo lúc gửi
  if (/cọc/i.test(kq) && p.luc >= 1798432980000) { run('INSERT OR IGNORE INTO bg_bao_hen(phieu_id,luc) VALUES(?,?)', p.id, now()); return {ok: true, bao: false}; }
  // khách fail (chủ 28/12): chỉ báo bù phiếu hôm nay
  if (/không chốt|fail/i.test(kq) && p.ngay !== ngayHien()) return {ok: true, bao: false};
  const bao = baoHenLai(p.id, p.cha_id, ma, b.ten, kq, p.nguoi, true, b.ly);
  if (bao) audit(req, null, 'bg_bao_hen_bu', `${p.id} · ${l.nguoi || ''}`);
  return {ok: true, bao};
});
R('POST', '/api/bg/:token/nhan', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'cskh') throw new Loi(403, 'Chỉ CSKH nhận khách');
  const x = +body.id < 0 ? q1('SELECT ma_tra FROM cs_cu WHERE id=?', -body.id) : q1('SELECT ma_tra FROM bg_phieu WHERE id=?', +body.id);
  if (!x) throw new Loi(404, 'Không có khách này');
  const n = q1('SELECT c.user_id, u.ten_hien, u.username FROM cs_nhan c LEFT JOIN users u ON u.id=c.user_id WHERE c.ma_tra=?', x.ma_tra);
  if (n && n.user_id !== l.uid) throw new Loi(409, `Khách đã do ${n.ten_hien || n.username} nhận`);
  if (!n) {
    run('INSERT INTO cs_nhan(ma_tra,user_id,luc) VALUES(?,?,?)', x.ma_tra, l.uid, now());
    // báo nhóm BMCM: chỉ mã + tên, mã do máy gửi lên phải khớp mã băm của khách
    const b = baoCua(body.bao); let ma = '';
    try { ma = kiemMaBg(b.ma); } catch {}
    const u = q1('SELECT ten_hien, username FROM users WHERE id=?', l.uid);
    // chủ 30/12: khách nhận từ bảng cũ nhập lên (chưa làm dịch vụ qua app 90 ngày gần nhất) thì không báo BMCM
    const moi = q1("SELECT 1 FROM bg_phieu g JOIN bg_phieu c ON c.cha_id=g.id AND c.buoc IN ('dv','dd') WHERE g.ma_tra=? AND c.luc>? LIMIT 1", x.ma_tra, now() - 90 * 864e5);
    if (moi && ma && hmac('ma:' + ma) === x.ma_tra) bgBaoBmcm(tinNgan('📞', ma, b.ten, `CSKH ${tenBao(l.nguoi || u?.ten_hien || u?.username || '')} đã tiếp nhận chăm sóc khách.`.replace('  ', ' ')));
  }
  return {ok: true};
});
R('POST', '/api/bg/:token', async ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  // đếm theo từng link trên mỗi IP: cả phòng khám chung 1 mạng wifi thì người này không làm nghẽn người kia
  const ip = ipOf(req) + '|' + l.token, r = bgGui.get(ip);
  if (r && now() - r.t < 3600e3 && r.n >= 60) throw new Loi(429, 'Gửi quá nhiều, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set(ip, {n: 1, t: now()}); else r.n++;
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người bàn giao');
  const ma = kiemMaBg(body.ma_kh), ma_tra = hmac('ma:' + ma), ngay = laTeleVai(l.vai) ? ngayTele() : ngayHien();
  const env = kiemEnv(body.env), env_k = kiemEnvK(body.env_k, k.kid);
  // sửa phiếu đã gửi: chỉ phiếu của chính link này, trong ngày làm việc hoặc khách còn nợ / chưa có bill (90 ngày)
  const sua = body.sua_id ? q1(`SELECT p.* FROM bg_phieu p WHERE p.id=? AND p.token=? AND (${SUA_DUOC} OR p.ngay=?)`, Number(body.sua_id), l.token, SUA_HAN(), now() - 90 * 864e5, ngayHien()) : null;
  if (body.sua_id && !sua) throw new Loi(404, 'Không sửa được phiếu này: chỉ sửa phiếu của chính mình trong 48 giờ kể từ lúc gửi, hoặc khách còn nợ chưa thu xong. Phiếu khác báo quản lý.');
  if (sua && sua.ma_tra !== ma_tra) throw new Loi(400, 'Phiếu sửa phải giữ nguyên mã khách hàng');
  const tep = Array.isArray(body.tep) ? body.tep : [], bill = !laTeleVai(l.vai) && Array.isArray(body.bill) ? body.bill : [];
  if (l.vai === 'le_tan' && body.co_tien && !bill.length && !sua?.co_bill) throw new Loi(400, 'Đã thu phí thì phải gửi ảnh bill');
  if (tep.length > 8 || bill.length > 8) throw new Loi(400, 'Tối đa 8 ảnh, ghi âm mỗi lần gửi');
  const tepEnv = [...tep, ...bill].map(kiemEnv);
  // có ghi tiền thu (hoặc thu sau) mà chưa kèm bill => chưa tính là đã thu, vào danh sách chờ bill
  const muc = l.vai === 'dd' ? (DD_MUC.includes(body.muc) ? body.muc : null) : null;
  if (l.vai === 'dd' && !muc) throw new Loi(400, 'Chọn việc: bán dịch vụ, bán sản phẩm hay tái khám');
  if (sua && sua.buoc === 'dd' && sua.muc !== muc) throw new Loi(400, 'Sửa phiếu không đổi được loại việc. Sai loại việc thì báo quản lý.');
  if (muc === 'tai_kham' && !tep.length && !sua) throw new Loi(400, 'Tái khám phải gửi ảnh tái khám');
  const tkLoai = muc === 'tai_kham' ? [...new Set((Array.isArray(body.tk_loai) ? body.tk_loai : []).map(String))] : [];
  if (muc === 'tai_kham' && (!tkLoai.length || tkLoai.some(x => !TK_LOAI.includes(x)))) throw new Loi(400, 'Tích chọn loại tái khám');
  // kết quả bán của điều dưỡng (chủ chốt 25/12): Chốt / Không chốt / Hẹn lại. Phiếu cũ không gửi kết quả coi như chốt
  const vt = oViTri(baoCua(body.bao).vt), vtCau = vt ? ` Khách đang${vt}.` : '';
  const kqBan = l.vai === 'dd' && (muc === 'upsale' || muc === 'san_pham') ? tenBao(baoCua(body.bao).kq) : '', khongChot = !!kqBan && kqBan !== 'Chốt';
  // chủ 28/12: tư vấn ghi Không chốt / Hẹn lại thì không có tiền phải thu (không hiện CHƯA THU TIỀN, không chặn điều dưỡng)
  const dvKhong = l.vai === 'dv' && /không chốt|fail|hẹn lại/i.test(tenBao(baoCua(body.bao).kq) || '');
  const coThu = (l.vai === 'dv' || (l.vai === 'dd' && muc !== 'tai_kham')) && !khongChot && !dvKhong;
  const conNo = coThu && !!body.con_no, coTien = coThu && (!!(body.co_tien || body.thu_sau) || conNo);
  // chủ 27/12: ghi đã thanh toán đủ tổng bill mà chưa có ảnh bill = THIẾU BILL, không phải chưa thu (không chặn điều dưỡng)
  const thuDu = coTien && !conNo && !!body.thu_du;
  // bán sản phẩm: trừ kho ngay khi gửi (chỉ mã vật tư + số lượng, giá tiền nằm trong gói mã hoá)
  let sp = [];
  if (muc === 'san_pham' && !khongChot) {
    sp = (Array.isArray(body.sp) ? body.sp : []).slice(0, 30).map(x => ({vt: Number(x?.vt_id), sl: Number(x?.sl)}));
    if (!sp.length) throw new Loi(400, 'Chọn ít nhất 1 sản phẩm');
    for (const x of sp) {
      if (!Number.isInteger(x.vt) || !q1('SELECT 1 FROM kho_vt WHERE id=? AND an=0', x.vt)) throw new Loi(400, 'Sản phẩm không có trong danh mục kho');
      if (!(x.sl > 0 && x.sl <= 10000)) throw new Loi(400, 'Số lượng sản phẩm không hợp lệ');
    }
  }
  const henThu = coTien && /^\d{4}-\d{2}-\d{2}$/.test(String(body.hen_thu || '')) ? String(body.hen_thu) : null;
  const xongThu = coTien && !conNo && (bill.length > 0 || !!sua?.co_bill); // có bill và không còn nợ => đã thu đủ
  let cha = null, taiDenCu = null;
  let vong = sua ? sua.vong || 1 : l.vai === 'dv' && Number(body.vong) === 2 ? 2 : 1;
  if (sua) cha = sua.cha_id ? q1('SELECT * FROM bg_phieu WHERE id=?', sua.cha_id) : null;
  else if (l.vai === 'le_tan') {
    if (body.cha_id) {
      cha = q1("SELECT * FROM bg_phieu WHERE id=? AND buoc='tele'", Number(body.cha_id));
      if (!cha) throw new Loi(404, 'Không thấy phần tele của khách này');
      if (cha.ma_tra !== ma_tra) throw new Loi(400, 'Mã khách không khớp phần tele đã chọn');
    }
    // chủ 28/12 (KH47680): khách đã qua lễ tân ngày trước, hôm nay quay lại -> lượt mới, tư vấn/điều dưỡng đã tích nhầm vào hồ sơ cũ hôm nay thì chuyển sang
    if (cha && !sua && ltNgayCu(cha.id)) { taiDenCu = cha.id; cha = null; }
    const trung = cha ? q1("SELECT nguoi,luc FROM bg_phieu WHERE buoc='le_tan' AND cha_id=?", cha.id) : q1("SELECT nguoi,luc FROM bg_phieu WHERE buoc='le_tan' AND ma_tra=? AND ngay=?", ma_tra, ngay);
    if (trung) {
      audit(req, userJavis(), 'bg_trung', `le_tan ${l.ten} · ${nguoi}`);
      throw new Loi(409, `${ma} đã được lễ tân ${trung.nguoi} tiếp nhận lúc ${gioPhutVN(trung.luc)}. Nếu sai, báo quản lý.`);
    }
  } else if (l.vai === 'dv') {
    if (body.cha_id) {
      cha = q1("SELECT * FROM bg_phieu WHERE id=? AND (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL))", Number(body.cha_id));
      if (!cha) throw new Loi(404, 'Không thấy phần tele của khách này');
      if (cha.ma_tra !== ma_tra) throw new Loi(400, 'Mã khách không khớp phần tele đã chọn');
    }
    // quy trình: tele bàn giao -> lễ tân nhận khách -> tư vấn. Khách tele chưa qua lễ tân thì tư vấn chưa được nhận.
    const teleCha = cha?.buoc === 'tele' ? cha : !cha ? q1("SELECT * FROM bg_phieu WHERE buoc='tele' AND ma_tra=? AND luc>=? ORDER BY luc DESC LIMIT 1", ma_tra, now() - 14 * 864e5) : null;
    if (cha && !sua && ltNgayCu(cha.id)) throw new Loi(400, `${ma} đã đến ngày ${ngayVi(ltNgayCu(cha.id))}, hôm nay quay lại. Chờ lễ tân tiếp nhận lượt hôm nay rồi nhận khách ở lượt mới.`);
    if (teleCha && !q1("SELECT 1 FROM bg_phieu WHERE buoc='le_tan' AND ((cha_id=? AND ngay>=?) OR (ma_tra=? AND ngay=?))", teleCha.id, congNgayBg(ngay, -1), ma_tra, ngay)
      && !q1("SELECT 1 FROM bg_phieu WHERE buoc='dv' AND cha_id=?", teleCha.id))
      throw new Loi(400, `${ma} chưa qua lễ tân. Khách tới phải được lễ tân tiếp nhận trước, tư vấn mới nhận được.`);
    // tư vấn gõ mã thay vì chọn khách trong danh sách: tự gắn vào khách tele có lễ tân nhận trong 20 giờ qua (chủ 27/12, phiếu Thanh bị tách riêng)
    if (!cha && !sua && teleCha && q1("SELECT 1 FROM bg_phieu WHERE buoc='le_tan' AND cha_id=? AND luc>?", teleCha.id, now() - 20 * 3600e3)
      && !q1("SELECT 1 FROM bg_phieu WHERE buoc='le_tan' AND cha_id IS NULL AND ma_tra=? AND ngay=?", ma_tra, ngay)) cha = teleCha;
    const trung = cha ? q1("SELECT nguoi,luc FROM bg_phieu WHERE buoc='dv' AND cha_id=? AND COALESCE(vong,1)=?", cha.id, vong)
      : q1("SELECT nguoi,luc FROM bg_phieu WHERE buoc='dv' AND ma_tra=? AND ngay=? AND COALESCE(vong,1)=?", ma_tra, ngay, vong);
    if (trung) {
      audit(req, userJavis(), 'bg_trung', `dv ${l.ten} · ${nguoi}`);
      throw new Loi(409, `${ma} đã được ${trung.nguoi} bàn giao dịch vụ vòng ${vong} lúc ${gioPhutVN(trung.luc)}. Muốn gửi thêm ghi âm hoặc ảnh: tìm khách trong danh sách, bấm "🎙️ Bổ sung ghi âm" hoặc "Sửa vòng". Nếu sai, báo quản lý.`);
    }
  } else if (l.vai === 'dd') {
    // điều dưỡng: khách đã qua lễ tân (hôm nay) hoặc khách cũ tìm theo mã (tái khám). Không chặn trùng: 1 khách có thể nhiều lần
    if (body.cha_id) {
      cha = q1("SELECT * FROM bg_phieu WHERE id=? AND (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL))", Number(body.cha_id));
      if (!cha) throw new Loi(404, 'Không thấy khách này');
      if (cha.ma_tra !== ma_tra) throw new Loi(400, 'Mã khách không khớp khách đã chọn');
      if (muc !== 'tai_kham' && cha.buoc === 'tele' && ddChuaQuaLt(cha.id))
        throw new Loi(400, LOI_DD_LT(ma));
    }
    if (!sua && muc !== 'tai_kham') chanChuaThu(ma_tra, ma, baoCua(body.bao).ten);
    // chủ 29/12 (KH47107): điều dưỡng sửa phiếu bán hôm qua xong lại gửi thêm phiếu mới y hệt => kế toán và kho trừ 2 lần.
    // Phiếu bán mới trùng đúng sản phẩm + tổng tiền với phiếu đã gửi trong 3 ngày của cùng khách thì chặn, bảo sửa phiếu cũ.
    // chủ 29/12: trong 48 giờ, chính điều dưỡng đó bán thêm sản phẩm cho cùng khách thì SỬA phiếu cũ (thêm dòng sản phẩm), không lên phiếu mới
    if (!sua && muc === 'san_pham') {
      const cu = q1("SELECT id,luc FROM bg_phieu WHERE buoc='dd' AND muc='san_pham' AND token=? AND ma_tra=? AND luc>? ORDER BY luc DESC LIMIT 1", l.token, ma_tra, SUA_HAN());
      if (cu) { audit(req, userJavis(), 'bg_trung', `dd san_pham #${cu.id} · ${nguoi}`);
        throw new Loi(409, `${ma}: bạn đã gửi phiếu bán sản phẩm lúc ${gioPhutVN(cu.luc)} ngày ${ngayVi(ngayVN(cu.luc))}. Trong 48 giờ không lên phiếu mới: tìm khách, bấm Sửa ở phiếu cũ để thêm hoặc đổi sản phẩm.`); }
    }
    if (!sua && (muc === 'san_pham' || muc === 'upsale') && soTienOk(body.tien?.tong)) {
      const tg = q1("SELECT id,nguoi,luc FROM bg_phieu WHERE buoc='dd' AND muc=? AND ma_tra=? AND luc>? AND COALESCE(khong_chot,0)=0 AND tien_tong=? AND COALESCE(tien_ten,'')=? ORDER BY luc DESC LIMIT 1",
        muc, ma_tra, now() - 3 * 864e5, soTienOk(body.tien?.tong), str(body.tien?.ten, 120)?.trim() || '');
      if (tg) { audit(req, userJavis(), 'bg_trung', `dd ${muc} #${tg.id} · ${nguoi}`);
        throw new Loi(409, `${ma} đã có phiếu ${MUC_DD[muc]} y hệt (cùng sản phẩm, cùng ${soTienOk(body.tien?.tong).toLocaleString('vi-VN')} đ) do ${tg.nguoi} gửi lúc ${gioPhutVN(tg.luc)} ngày ${ngayVi(ngayVN(tg.luc))}. Không gửi phiếu mới: muốn đổi gì thì tìm khách, bấm Sửa ở phiếu cũ. Nếu khách mua thêm lần nữa thật thì báo quản lý.`); }
    }
    const giu = !sua && cha && MUC_DD[muc] && nguoiDangMuc(cha.id, muc, l.token);
    if (giu) throw new Loi(409, `Điều dưỡng ${giu.nguoi} đang làm ${MUC_DD[muc]} cho khách ${ma}. Chọn mục khác, hoặc chờ ${giu.nguoi} gửi phiếu / bỏ tích.`);
  } else {
    const trung = q1("SELECT nguoi,luc FROM bg_phieu WHERE buoc='tele' AND ma_tra=? AND ngay=?", ma_tra, ngay);
    if (trung) {
      audit(req, userJavis(), 'bg_trung', `${l.vai} ${l.ten} · ${nguoi}`);
      throw new Loi(409, `${ma} đã được ${trung.nguoi} bàn giao (tele/CSKH) lúc ${gioPhutVN(trung.luc)}. Nếu cần bổ sung, báo quản lý.`);
    }
  }
  // điều dưỡng bán dịch vụ (chủ 27/12): vòng = thứ tự bill bán của khách (tư vấn vòng 1, vòng 2, mỗi lần điều dưỡng chốt bán thêm cộng 1)
  const ddBan = l.vai === 'dd' && muc === 'upsale';
  const soBill = () => 1 + (cha
    ? q1("SELECT (SELECT COUNT(*) FROM bg_phieu WHERE buoc='dv' AND cha_id=?) + (SELECT COUNT(*) FROM bg_phieu WHERE buoc='dd' AND muc='upsale' AND COALESCE(khong_chot,0)=0 AND cha_id=?) n", cha.id, cha.id).n
    : q1("SELECT COUNT(*) n FROM bg_phieu WHERE ma_tra=? AND ngay=? AND cha_id IS NULL AND (buoc='dv' OR (buoc='dd' AND muc='upsale' AND COALESCE(khong_chot,0)=0))", ma_tra, ngay).n);
  const stt = sua ? sua.stt || sua.vong || 1 : (ddBan || l.vai === 'dv') ? soBill() : null;
  if (ddBan && !sua) vong = stt;
  const mp = maPhieu(), luc = now();
  const tong = {loai: 'ban_giao', ngay, buoc: laTeleVai(l.vai) ? 'tele' : l.vai, ...(l.vai === 'cskh' ? {cskh: 1} : {}), nguoi_gui: nguoi, ...(l.vai === 'le_tan' && bill.length ? {co_bill: 1} : {}), ...(l.vai === 'dv' || ddBan ? {vong} : {}), ...(muc ? {muc} : {}), ...(coThu && coTien ? {thu_sau: 1, co_bill: bill.length ? 1 : 0, con_no: conNo ? 1 : 0} : {})};
  const gtK = l.vai === 'le_tan' && Array.isArray(body.gt_k) ? body.gt_k.slice(0, 8).map(e => kiemEnvAnhK(e, k.kid)) : [];
  const gaK = []; // chủ 30/12 trưa: dừng nhận bản ghi âm gửi kèm cho tele
  const gaCham = l.vai === 'dv' && /không chốt|khong chot/i.test(String(baoCua(body.bao).kq || '')) && Array.isArray(body.ga_cham) ? body.ga_cham.slice(0, 3) : [];
  if (sua) {
    const kq = bgSuaPhieu(req, {l, k, sua, tong, env, env_k, tepEnv, bill, body, nguoi, ma, coTien, conNo, henThu, xongThu, sp, mp, luc, khongChot, thuDu});
    // chủ 28/12: lễ tân bổ sung ảnh CCCD sau (khách không mang lúc đến) thì gỡ mục thiếu
    if (l.vai === 'le_tan' && body.co_gt === true && tepEnv.length) run('UPDATE bg_phieu SET thieu_gt=0 WHERE id=?', sua.id);
    for (const e of gtK) run('INSERT INTO bg_gt_k(phieu_id,goc_id,kid,env,luc) VALUES(?,?,?,?,?)', sua.id, sua.cha_id || sua.id, k.kid, e, luc);
    for (const e of gaK) run('INSERT INTO bg_ga_k(phieu_id,goc_id,kid,env,luc) VALUES(?,?,?,?,?)', sua.id, sua.cha_id || sua.id, k.kid, e, luc);
    gaChamForm(gaCham, {gocId: sua.cha_id || sua.id, phieuId: sua.id, ma, nguoi});
    ktDaSuaLech(req, sua.id, ma, baoCua(body.bao).ten, nguoi).catch(e => console.log('[bg] báo kế toán soát lại', e.message));
    if (sua.buoc === 'dv') try { const kqS = tenBao(baoCua(body.bao).kq); baoLegacy(sua.id, sua.cha_id || sua.id, ma, baoCua(body.bao).ten, {kq: kqS ? kqLegacy(kqS) : undefined, tong: Number(body.tong_bao) > 0 ? body.tong_bao : undefined, ly: str(baoCua(body.bao).ly, 300)?.trim(), nguoi}); } catch (e) { console.log('[bg] Legacy', e.message); }
    return kq;
  }
  db.exec('BEGIN');
  let id;
  try {
    const rid = Number(run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env) VALUES(?,?,?,?,?,?,?,?)', mp, 'ban_giao', luc, userJavis(), ma_tra, null, JSON.stringify(tong), env).lastInsertRowid);
    for (const a of tepEnv) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, a);
    id = Number(run('INSERT INTO bg_phieu(record_id,token,nguoi,buoc,cha_id,vong,ma_tra,ngay,luc,env_k,thu_sau,da_thu_luc,da_thu_nguoi,con_no,hen_thu,co_bill,muc,tk_loai) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', rid, l.token, nguoi, laTeleVai(l.vai) ? 'tele' : l.vai, cha ? cha.id : null, vong, ma_tra, ngay, luc, env_k, coTien ? 1 : 0, xongThu ? luc : null, xongThu ? nguoi : null, conNo ? 1 : 0, henThu, bill.length ? 1 : 0, muc, tkLoai.length ? JSON.stringify(tkLoai) : null).lastInsertRowid);
    if (thuDu) run('UPDATE bg_phieu SET thu_du=1 WHERE id=?', id);
    if (l.vai === 'le_tan' && body.khong_gt === true) run('UPDATE bg_phieu SET thieu_gt=1 WHERE id=?', id);
    for (const e of gtK) run('INSERT INTO bg_gt_k(phieu_id,goc_id,kid,env,luc) VALUES(?,?,?,?,?)', id, cha ? cha.id : id, k.kid, e, luc);
    for (const e of gaK) run('INSERT INTO bg_ga_k(phieu_id,goc_id,kid,env,luc) VALUES(?,?,?,?,?)', id, cha ? cha.id : id, k.kid, e, luc);
    if (taiDenCu) run("UPDATE OR IGNORE bg_nhan SET cha_id=? WHERE cha_id=? AND buoc IN ('dv','dd') AND luc>?", id, taiDenCu, now() - 12 * 3600e3);
    if (coTienMo(l.vai, muc)) luuTien(id, body.tien);
    if (l.vai === 'dv') luuChia(id, nguoi, body.chia, soTienOk(body.tien?.dv) || soTienOk(body.tien?.tong));
    luuBaoK(id, ma, baoCua(body.bao).ten, body.so_am);
    if (l.vai === 'dv' && body.co_coc) run('UPDATE bg_phieu SET co_coc=1 WHERE id=?', id);
    if (khongChot) run('UPDATE bg_phieu SET khong_chot=1 WHERE id=?', id);
    if (stt && !sua) run('UPDATE bg_phieu SET stt=? WHERE id=?', stt, id);
    if ((l.vai === 'dv' || l.vai === 'dd') && body.dv_k) run('UPDATE bg_phieu SET dv_k=? WHERE id=?', kiemEnvK(body.dv_k, k.kid), id);
    if (body.sdt_goi && keyGet('pub_goi')) run('UPDATE bg_phieu SET sdt_goi=? WHERE id=?', kiemSdtGoi(body.sdt_goi), id);
    if (bill.length) ktBillLuu(id, body.bill_kt, luc);
    for (const x of sp) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,kho) VALUES(?,?,?,'ban',?,?,?,?,?,'dd','mini')`, 'dd:' + id, luc, ngayVN(luc), x.vt, x.sl, ma, nguoi, 'Điều dưỡng bán');
    run('UPDATE bg_link SET luot=luot+1, gui_cuoi=? WHERE token=?', luc, l.token);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  gaChamForm(gaCham, {gocId: cha ? cha.id : id, phieuId: id, ma, nguoi});
  // điều dưỡng (chủ chốt 24/12): phiếu công = khách đã làm dịch vụ xong; bán sản phẩm = hoàn tất thủ tục, chuyển lễ tân. Bán dịch vụ / tái khám không báo.
  // kết quả bán của điều dưỡng (chủ chốt 25/12): chốt hay không đều báo nhóm BMCM, chỉ mã - tên - kết quả
  if (l.vai === 'dd' && muc === 'san_pham') bgBaoBmcm(tinNgan(khongChot ? (kqBan === 'Hẹn lại' ? '🩺' : '❌') : '✅', ma, baoCua(body.bao).ten, khongChot ? (kqBan === 'Khách về, không tư vấn' ? `Điều dưỡng ${tenBao(nguoi)} ghi khách về luôn, không tư vấn sản phẩm.` : `Điều dưỡng ${tenBao(nguoi)} đã tư vấn sản phẩm, kết quả: ${kqBan}.${vtCau}`) : `Điều dưỡng ${tenBao(nguoi)} đã bán sản phẩm, khách hoàn tất thủ tục, mời lễ tân tiếp nhận khách${vt}.`));
  if (l.vai === 'dd' && muc === 'upsale') bgBaoBmcm(tinNgan(khongChot ? (kqBan === 'Hẹn lại' ? '🩺' : '❌') : '✅', ma, baoCua(body.bao).ten, khongChot ? `Điều dưỡng ${tenBao(nguoi)} đã tư vấn thêm dịch vụ, kết quả: ${kqBan}.${vtCau}` : `Điều dưỡng ${tenBao(nguoi)} đã chốt thêm dịch vụ${stt > 1 ? ` (vòng ${stt})` : ''}.${vtCau}`));
  if (l.vai === 'dv') { const kq = tenBao(baoCua(body.bao).kq); bgBaoBmcm(tinNgan(kq === 'Chốt làm' || (vong === 2 && !kq) ? '✅' : /fail|không chốt/i.test(kq) ? '❌' : /cọc/i.test(kq) ? '🟡' : '🩺', ma, baoCua(body.bao).ten, vong === 2 ? (kq === 'Chốt làm' || !kq ? `Tư vấn ${tenBao(nguoi)} đã chốt thêm dịch vụ (vòng ${stt})${coTien && !xongThu ? (thuDu ? ', đã thanh toán đủ (⚠️ chưa gửi ảnh bill)' : ', ⚠️ CHƯA THU TIỀN, thanh toán sau') : ''}, mời điều dưỡng lưu ý.${vtCau}` : `Tư vấn ${tenBao(nguoi)} đã tư vấn thêm, kết quả: ${kq}.${vtCau}`) : (kq === 'Chốt làm' ? (coTien && !xongThu && thuDu ? `Tư vấn ${tenBao(nguoi)} đã chốt dịch vụ, khách đã thanh toán đủ (⚠️ tư vấn chưa gửi ảnh bill), mời điều dưỡng tiếp nhận khách${vt}.` : coTien && !xongThu ? `Tư vấn ${tenBao(nguoi)} đã chốt dịch vụ. ⚠️ CHƯA THU TIỀN, thanh toán sau: tư vấn thu tiền xong điều dưỡng mới tiếp nhận khách.` : `Tư vấn ${tenBao(nguoi)} đã chốt dịch vụ, mời điều dưỡng tiếp nhận khách${vt}.`) : kq ? `Tư vấn ${tenBao(nguoi)} đã tư vấn xong, kết quả: ${kq}.${vtCau}` : `Tư vấn ${tenBao(nguoi)} đã tư vấn xong, chưa ghi kết quả.${vtCau}`))); }
  // tư vấn chốt được khách (chủ chốt 25/12): báo cả nhóm bàn giao cho tele nắm, chỉ mã - tên - trạng thái
  // khách cọc (chủ 28/12): báo nhóm bàn giao, tag tele đang phụ trách khách để tele bám khách quay lại
  // chủ 28/12: khách hẹn lại cũng báo + tag tele
  if (!body.sua_id && !khongChot && !dvKhong && (conNo || body.thu_sau) && ['le_tan', 'dv', 'dd'].includes(l.vai))
    baoNoTele(cha?.id || id, ma, baoCua(body.bao).ten, `${{le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'}[l.vai]} ${tenBao(nguoi)} báo khách ${conNo ? 'CÒN NỢ' : 'CHƯA THANH TOÁN, hẹn trả sau'}${henThu ? ', hẹn thu ngày ' + henThu.split('-').reverse().slice(0, 2).join('/') : ''}.`);
  if (l.vai === 'dv' && (vong !== 2 || /không chốt|fail/i.test(tenBao(baoCua(body.bao).kq))) && !body.sua_id) baoHenLai(id, cha?.id, ma, baoCua(body.bao).ten, tenBao(baoCua(body.bao).kq), nguoi, false, baoCua(body.bao).ly);
  if (l.vai === 'dv') try { const kqL = tenBao(baoCua(body.bao).kq); baoLegacy(id, cha?.id || id, ma, baoCua(body.bao).ten, {kq: vong === 2 && !kqL ? 'chot' : kqLegacy(kqL), tong: body.tong_bao, ly: str(baoCua(body.bao).ly, 300)?.trim() || '', nguoi}); } catch (e) { console.log('[bg] Legacy', e.message); }
  if (l.vai === 'dv') { const kq = tenBao(baoCua(body.bao).kq), nhom = nhomTv(cha?.id);
    if (nhom && botGoi && (kq === 'Chốt làm' || (vong === 2 && !kq))) botGoi('sendMessage', {chat_id: nhom, text: tinNgan('✅', ma, baoCua(body.bao).ten, `Tư vấn ${tenBao(nguoi)} đã ${vong === 2 ? `chốt thêm dịch vụ (vòng ${stt})` : 'chốt dịch vụ'}.`)}).catch(e => console.log('[bg] không báo nhóm bàn giao', e.message)); }
  if (bill.length && !khongChot) { const ai = {le_tan: 'Lễ tân', dv: `Tư vấn vòng ${stt || vong}`, dd: muc === 'san_pham' ? 'Điều dưỡng (bán sản phẩm)' : ddBan && stt > 1 ? `Điều dưỡng vòng ${stt}` : 'Điều dưỡng'}[l.vai] || 'Nhân sự';
    bgBaoKt(tinNgan('💵', ma, baoCua(body.bao).ten, `${ai} ${tenBao(nguoi)} đã thu tiền (có ảnh bill), mời kế toán kiểm tiền.${tienKt(body.tien_bao)}${htKt(body.ht_bao)}${htKt(body.ht_no, 'Thu nợ')}`), id); }
  if (l.vai === 'tele') bgBaoTele({ma, nguoi, ngay, bao: body.bao});
  // khách tái khám (chủ chốt 24/12): CSKH bàn giao -> nhóm Tái Khám mời lễ tân; lễ tân đón -> nhóm Tái Khám mời điều dưỡng (không báo nhóm BÀN GIAO)
  if (l.vai === 'cskh') { const gio = tenBao(baoCua(body.bao).gio).slice(0, 10); bgBaoTaiKham(tinNgan('🔁', ma, baoCua(body.bao).ten, `CSKH ${tenBao(nguoi)} đã bàn giao khách tái khám${gio ? ', hẹn đến ' + gio : ''}, mời lễ tân đón khách.`)); }
  const ltTaiKham = l.vai === 'le_tan' && cha?.buoc === 'tele' && q1('SELECT vai FROM bg_link WHERE token=?', cha.token)?.vai === 'cskh';
  if (ltTaiKham) bgBaoTaiKham(tinNgan('🛎', ma, baoCua(body.bao).ten, `Lễ tân ${tenBao(nguoi)} đã đón khách tái khám, mời điều dưỡng tiếp nhận khách${vt}.`));
  // khách tái khám (chủ 28/12): điều dưỡng gửi phiếu xong -> nhóm Tái khám tag CSKH chăm sóc tiếp + nhắn riêng CSKH
  if (l.vai === 'dd' && !body.sua_id && cha?.id && laTaiKham(cha.id)) {
    const cs = tenBao(cha.nguoi), nhom = nhomTk(), tg = q1("SELECT tg_id FROM bg_link WHERE vai='cskh' AND token=? AND tg_id IS NOT NULL", cha.token)?.tg_id;
    const text = tinNgan('✅', ma, baoCua(body.bao).ten, `Điều dưỡng ${tenBao(nguoi)} đã xong ${(MUC_DD[muc] || 'phần điều dưỡng').toLowerCase()} cho khách tái khám, mời CSKH ${cs} chăm sóc tiếp.`);
    const o = text.lastIndexOf(cs);
    if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text, ...(tg && o >= 0 ? {entities: [{type: 'text_mention', offset: o, length: cs.length, user: {id: Number(tg)}}]} : {})}).catch(e => console.log('[bg] không báo được CSKH tái khám', e.message));
    nhacRieng('cskh', cha.nguoi, text);
  }
  if (l.vai === 'le_tan' && !ltTaiKham && !body.sua_id) { const goc = cha?.id || id; if (!q1('SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc=? AND luc>?', goc, 'dv', now() - 864e5) && !q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='dv'", goc)) tvNhac.set(goc, {ma, ten: tenBao(baoCua(body.bao).ten), ai: tenBao(nguoi), vt, tu: now(), gui: now(), msg: null}); }
  // tin "đã đón" gửi lúc tích nhận lấy tên tele nhập; lễ tân gửi phiếu có tên thật thì sửa tin đó theo tên mới cho khớp (chủ 28/12)
  if (l.vai === 'le_tan' && cha?.id) { const d = donTin.get(cha.id + ':le_tan'), tm = tenBao(baoCua(body.bao).ten);
    if (d && tm && tm !== d.ten && botGoi) { d.ten = tm; botGoi('editMessageText', {chat_id: d.chat, message_id: d.msg, text: tinNgan('🤝', d.ma, tm, `Lễ tân ${tenBao(nguoi)} đã đón được khách, đang làm thủ tục thông tin.`)}).catch(() => {}); } }
  if (l.vai === 'le_tan' && !ltTaiKham) bgBaoLeTan({ma, ten: tenBao(baoCua(body.bao).ten), nguoi, luc, tele: cha?.nguoi, tu_van: str(body.tu_van, 60)?.trim(), phi: str(body.loai_phi, 30)?.trim(), co_bill: bill.length > 0, vt});
  return {ok: true, id, ma_phieu: mp, ngay, ...(ddBan ? {vong} : {}), ...(stt ? {stt} : {})};
});
// Sửa phiếu bàn giao: bản mới thay bản cũ (bản cũ giữ trong records, gắn thay_boi), ảnh cũ chuyển sang bản mới.
// Giữ thời điểm gửi gốc để danh sách, doanh thu theo ngày không nhảy; lần sửa ghi ở sua_luc + nhật ký.
function bgSuaPhieu(req, {l, k, sua, tong, env, env_k, tepEnv, bill, body, nguoi, ma, coTien, conNo, henThu, xongThu, sp, mp, luc, khongChot, thuDu}) {
  const goc = sua.record_id ? q1('SELECT luc FROM records WHERE id=?', sua.record_id) : null;
  const t = {...tong, nguoi_gui: sua.nguoi, sua_luc: luc, sua_boi: nguoi, so_sua: (sua.so_sua || 0) + 1};
  db.exec('BEGIN');
  try {
    const rid = Number(run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env,sua_cho) VALUES(?,?,?,?,?,?,?,?,?)', mp, 'ban_giao', goc?.luc || sua.luc, userJavis(), sua.ma_tra, null, JSON.stringify(t), env, sua.record_id || null).lastInsertRowid);
    if (sua.record_id) { run('UPDATE records SET thay_boi=? WHERE id=?', rid, sua.record_id); run('UPDATE anh SET record_id=? WHERE record_id=?', rid, sua.record_id); }
    for (const a of tepEnv) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, a);
    const coThu = sua.buoc === 'dv' || (sua.buoc === 'dd' && sua.muc !== 'tai_kham');
    const coBill = sua.co_bill || bill.length ? 1 : 0;
    run(`UPDATE bg_phieu SET record_id=?, env_k=?, so_sua=COALESCE(so_sua,0)+1, sua_luc=?, co_bill=?, thu_sau=?, con_no=?, hen_thu=?,
      da_thu_luc=COALESCE(da_thu_luc,?), da_thu_nguoi=COALESCE(da_thu_nguoi,?) WHERE id=?`, rid, env_k, luc, coBill,
      coThu ? (coTien ? 1 : 0) : sua.thu_sau || 0, coThu ? (conNo ? 1 : 0) : sua.con_no || 0, coThu ? henThu : sua.hen_thu, xongThu ? luc : null, xongThu ? nguoi : null, sua.id);
    if (coThu) run('UPDATE bg_phieu SET thu_du=? WHERE id=?', thuDu ? 1 : 0, sua.id);
    luuBaoK(sua.id, ma, baoCua(body.bao).ten, body.so_am);
    if (coTienMo(sua.buoc, sua.muc)) luuTien(sua.id, body.tien);
    if (sua.buoc === 'dv') luuChia(sua.id, sua.nguoi, body.chia, soTienOk(body.tien?.dv) || soTienOk(body.tien?.tong));
    if (sua.buoc === 'dv') run('UPDATE bg_phieu SET co_coc=? WHERE id=?', body.co_coc ? 1 : 0, sua.id);
    // chủ 28/12: tư vấn sửa phiếu fail để bổ sung lý do thì tele thấy lý do mới
    if (sua.buoc === 'dv') { const bb = baoCua(body.bao), ly = String(bb.ly || '').trim().slice(0, 300); if (ly && /không chốt|fail/i.test(tenBao(bb.kq))) run('UPDATE bg_bao_hen SET ly=? WHERE phieu_id=? AND ly IS NOT NULL', maHoaMay(JSON.stringify({kq: 'fail', ly})), sua.id); }
    if (sua.buoc === 'dd' && (sua.muc === 'upsale' || sua.muc === 'san_pham')) run('UPDATE bg_phieu SET khong_chot=? WHERE id=?', khongChot ? 1 : 0, sua.id);
    if ((sua.buoc === 'dv' || sua.buoc === 'dd') && body.dv_k) run('UPDATE bg_phieu SET dv_k=? WHERE id=?', kiemEnvK(body.dv_k, k.kid), sua.id);
    if (bill.length) ktBillLuu(sua.id, body.bill_kt, sua.luc);
    if (sua.muc === 'san_pham') {
      run('DELETE FROM kho_dong WHERE khoa=?', 'dd:' + sua.id);
      for (const x of sp) run(`INSERT INTO kho_dong(khoa,luc,ngay,loai,vt_id,sl,ma_kh,nguoi,ghi_chu,nguon,kho) VALUES(?,?,?,'ban',?,?,?,?,?,'dd','mini')`, 'dd:' + sua.id, sua.luc, ngayVN(sua.luc), x.vt, x.sl, ma, sua.nguoi, 'Điều dưỡng bán (đã sửa)');
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, userJavis(), 'bg_sua', `${sua.buoc} #${sua.id} · ${l.ten} · ${nguoi}`);
  // tư vấn sửa phiếu thêm dịch vụ (upsale lúc mổ): báo điều dưỡng trong nhóm BMCM
  // mọi lần sửa trong ngày (chủ chốt 25/12): báo nhóm của bộ phận đó, ai sửa, sửa mục nào (chỉ tên mục, không ghi số tiền / SĐT)
  const mucSua = [...new Set((Array.isArray(body.sua_muc) ? body.sua_muc : []).map(x => tenBao(String(x)).replace(/\s*\((đồng|vnđ|đ)\)\s*$/i, '').slice(0, 40)).filter(Boolean))].slice(0, 12);
  const ghiMuc = mucSua.length ? ` Sửa mục: ${mucSua.join(', ')}.` : '';
  const tenKh = baoCua(body.bao).ten, vaiTen = {tele: 'Tele', cskh: 'CSKH', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'}[l.vai] || 'Nhân sự';
  // sửa mục tiền hoặc gửi bill mới: báo kế toán kiểm lại
  const mucTien = mucSua.filter(m => /ti[eề]n|thu|n[oợ]|c[oọ]c|ph[ií]|bill|t[oổ]ng/i.test(m));
  // chủ 30/12: sửa phiếu chỉ báo T-C "đã sửa" (trả lời tin gốc), không kèm số tiền để kế toán không nhập 2 lần, doanh thu giữ ngày gốc
  if (bill.length || mucTien.length) { const ng = String(sua.ngay || ngayVN(sua.luc) || ''), nd = /^\d{4}-\d{2}-\d{2}$/.test(ng) ? ng.slice(8, 10) + '/' + ng.slice(5, 7) : ng;
    bgBaoKtSua(tinNgan('✏️', ma, tenKh, `${vaiTen} ${tenBao(nguoi)} đã sửa phiếu${mucTien.length ? ', mục: ' + mucTien.join(', ') : ''}${bill.length ? ' (có ảnh bill mới)' : ''}. Số mới đã cập nhật thẳng vào phiếu cũ trên app, KHÔNG nhập thêm tiền; doanh thu vẫn tính ngày ${nd}.`), sua.id); }
  if (sua.buoc === 'dv' && baoCua(body.bao).them_dv === true) bgBaoBmcm(tinNgan('✅', ma, tenKh, `Tư vấn ${tenBao(nguoi)} đã chốt thêm dịch vụ, mời điều dưỡng lưu ý.${ghiMuc}`));
  if (sua.buoc === 'dv' && baoCua(body.bao).them_dv === true) { const nhom = nhomTv(sua.cha_id); if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text: tinNgan('✅', ma, tenKh, `Tư vấn ${tenBao(nguoi)} đã chốt thêm dịch vụ.`)}).catch(() => {}); }
  else {
    const text = tinNgan('✏️', ma, tenKh, `${vaiTen} ${tenBao(nguoi)} đã sửa phiếu bàn giao khách.${ghiMuc}`);
    if (l.vai === 'tele') { const nhom = keyGet('bg_nhom_tele'); if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[bg] không báo sửa', e.message)); }
    else if (l.vai === 'cskh') bgBaoTaiKham(text);
    else if (l.vai === 'le_tan') { const nhom = nhomLt(sua.cha_id); if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[bg] không báo sửa', e.message)); }
    else bgBaoBmcm(text);
  }
  return {ok: true, id: sua.id, ma_phieu: mp, ngay: sua.ngay, sua: 1};
}
// Tư vấn xác nhận khách "thu sau" đã trả tiền: kèm ảnh bill, gắn vào hồ sơ khách như 1 phần bàn giao
// Phiếu công mổ / dịch vụ ngay trong form điều dưỡng: dùng mẫu "Công dịch vụ" của kho.
// Có link phiếu kho dùng mẫu này thì phiếu vào hàng chờ trưởng bộ phận duyệt ở link duyệt đó (duyệt xong mới tính công, trừ vật tư).
function ddCongLinkKho(mauId) { return q1("SELECT token FROM kho_link WHERE thu_hoi=0 AND mau_id=? ORDER BY (ten='DD') DESC, tao_luc LIMIT 1", mauId)?.token || null; }
function ddTenDd() { return q("SELECT DISTINCT COALESCE(nguoi,ten) t FROM bg_link WHERE vai='dd' AND thu_hoi=0 AND COALESCE(nguoi,ten) IS NOT NULL ORDER BY t").map(r => r.t); }
function ddCongMau() {
  const m = q1("SELECT id, ds, vai FROM kho_mau WHERE kieu='cong_dv' AND an=0 ORDER BY id LIMIT 1"); if (!m) return null;
  const vt = new Map(q('SELECT id, ten, dvt FROM kho_vt WHERE an=0').map(v => [v.id, v]));
  return {id: m.id, vai: m.vai ? JSON.parse(m.vai) : VAI_CONG, dung: JSON.parse(m.ds).filter(x => x.loai !== 'ban' && vt.has(x.vt_id)).map(x => ({vt_id: x.vt_id, ten: vt.get(x.vt_id).ten, dvt: vt.get(x.vt_id).dvt, anh_v: anhVtLuc(x.vt_id)})),
    vt_khac: q("SELECT id, ten, dvt, (SELECT luc FROM kho_vt_anh a WHERE a.vt_id=kho_vt.id) anh_v FROM kho_vt WHERE an=0 AND COALESCE(nhom,'')!='Bán' ORDER BY ten"), dieu_duong: ddTenDd(), duyet: false};
}
R('POST', '/api/bg/:token/cong', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'dd') throw new Loi(403, 'Link này không lập phiếu công');
  const ip = ipOf(req), r = bgGui.get('cong:' + ip);
  if (r && now() - r.t < 3600e3 && r.n >= 40) throw new Loi(429, 'Gửi quá nhiều phiếu, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set('cong:' + ip, {n: 1, t: now()}); else r.n++;
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi tên lễ tân');
  const m = q1("SELECT id FROM kho_mau WHERE kieu='cong_dv' AND an=0 ORDER BY id LIMIT 1"); if (!m) throw new Loi(409, 'Kho chưa có mẫu Công dịch vụ');
  const ns = new Set([...dsNhanSu(), ...ddTenDd()]);
  for (const c of Array.isArray(body.cong) ? body.cong : []) { const v = String(c?.nguoi || '').trim(); if (v && ns.size && !ns.has(v)) throw new Loi(400, `Tên "${v.slice(0, 40)}" không có trong danh sách nhân sự, chọn lại`); }
  const dong = (Array.isArray(body.dong) ? body.dong : []).map(d => ({vt_id: d?.vt_id, sl: d?.sl, loai: 'dung'}));
  const link = null; // chủ bỏ bước duyệt (24/12): phiếu công điều dưỡng gửi lên là ghi nhận ngay, trừ vật tư, tính công
  // sửa phiếu công (chủ yêu cầu 25/12): chỉ phiếu của chính link này, trong ngày làm việc. Phiếu cũ huỷ (cộng lại vật tư), phiếu mới thay
  const cu = body.sua_id ? q1("SELECT * FROM kho_phieu WHERE id=? AND bg_token=? AND kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND ngay IN (?,?)", Number(body.sua_id), l.token, ngayLam(), ngayVN()) : null;
  if (body.sua_id && !cu) throw new Loi(404, 'Không sửa được phiếu công này: chỉ sửa phiếu của chính mình gửi trong ngày. Phiếu khác báo quản lý.');
  if (cu && cu.ma_kh !== (chuanMa(body.ma_kh) || str(body.ma_kh, 20))) throw new Loi(400, 'Phiếu sửa phải giữ nguyên mã khách hàng');
  if (!cu) { let mc = ''; try { mc = kiemMaBg(body.ma_kh); } catch {} if (mc) chanChuaThu(hmac('ma:' + mc), mc, baoCua(body.bao).ten); }
  const kq = taoPhieuKho(req, {mau_id: m.id, ma_kh: body.ma_kh, dich_vu: body.dich_vu, ngay: body.ngay, gio_vao: body.gio_vao, gio_ra: body.gio_ra, cong: body.cong, ghi_chu: body.ghi_chu, dong},
    nguoi + ' (điều dưỡng)', null, `qua link điều dưỡng "${l.ten}"${cu ? ' sửa ' + cu.so : ''}`, link);
  run('UPDATE kho_phieu SET bg_token=?, thay_cho=? WHERE id=?', l.token, cu?.id || null, kq.id);
  if (cu) {
    const moi = q1('SELECT * FROM kho_phieu WHERE id=?', kq.id), dongCua = id => q("SELECT vt_id, loai, sl FROM kho_dong WHERE khoa=? AND huy IN (0,2) ORDER BY vt_id, loai", 'pk:' + id).map(d => `${d.vt_id}|${d.loai}|${d.sl}`).join(',');
    const doi = [['Dịch vụ đã làm', 'dich_vu'], ['Giờ vào', 'gio_vao'], ['Giờ ra', 'gio_ra'], ['Công người làm', 'cong'], ['Ghi chú', 'ghi_chu']].filter(([, c]) => String(cu[c] ?? '') !== String(moi[c] ?? '')).map(([n]) => n);
    if (dongCua(cu.id) !== dongCua(kq.id)) doi.push('Vật tư tiêu hao');
    db.exec('BEGIN');
    try {
      run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE khoa=? AND huy IN (0,2)', `Sửa thành phiếu ${kq.so}`, 'pk:' + cu.id);
      run("UPDATE kho_phieu SET trang_thai='huy', huy_ly_do=? WHERE id=?", `Điều dưỡng ${nguoi} sửa thành phiếu ${kq.so}`, cu.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    try { bgBaoBmcm(tinNgan('✏️', kiemMaBg(body.ma_kh), baoCua(body.bao).ten, `Điều dưỡng ${tenBao(nguoi)} đã sửa phiếu công mổ / dịch vụ.${doi.length ? ' Sửa mục: ' + doi.join(', ') + '.' : ''}`)); } catch {}
    return {so: kq.so, mon: kq.mon, cho_duyet: false, sua: cu.so};
  }
  try { bgBaoBmcm(tinNgan('✂️', kiemMaBg(body.ma_kh), baoCua(body.bao).ten, `Điều dưỡng ${tenBao(nguoi)} báo khách đã làm dịch vụ xong.${oViTri(baoCua(body.bao).vt) ? ` Khách đang${oViTri(baoCua(body.bao).vt)}.` : ''}`)); } catch {}
  return {so: kq.so, mon: kq.mon, cho_duyet: !!link};
});
// Lễ tân xuất sản phẩm điều dưỡng bán: theo từng món, thiếu hàng thì giữ khách chờ giao bù và báo nhóm Tái Khám
R('POST', '/api/bg/:token/xuat-sp', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if ((l.vai !== 'le_tan' && l.vai !== 'dd') || !k) throw new Loi(403, 'Link này không xác nhận xuất sản phẩm được');
  const ip = ipOf(req) + '|' + l.token, r = bgGui.get(ip);
  if (r && now() - r.t < 3600e3 && r.n >= 60) throw new Loi(429, 'Gửi quá nhiều, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set(ip, {n: 1, t: now()}); else r.n++;
  const d = q1("SELECT id,ma_tra,sp_xuat_luc,sp_xuat_nguoi,COALESCE(sp_thieu,0) sp_thieu FROM bg_phieu WHERE id=? AND buoc='dd' AND muc='san_pham'", Number(body.id));
  if (!d) throw new Loi(404, 'Không thấy phiếu bán sản phẩm này');
  const bu = !!d.sp_xuat_luc;
  if (bu && !d.sp_thieu) throw new Loi(409, `${d.sp_xuat_nguoi} đã xuất đủ sản phẩm lúc ${gioPhutVN(d.sp_xuat_luc)}`);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người xuất sản phẩm');
  const xuat_k = kiemEnvK(body.xuat_k, k.kid), thieu = body.thieu ? 1 : 0, luc = now();
  const env = body.env ? kiemEnv(body.env) : null;
  db.exec('BEGIN');
  try {
    const n = bu ? run('UPDATE bg_phieu SET sp_thieu=?, sp_xuat_k=? WHERE id=? AND sp_thieu=1', thieu, xuat_k, d.id).changes
      : run('UPDATE bg_phieu SET sp_xuat_luc=?, sp_xuat_nguoi=?, sp_thieu=?, sp_xuat_k=? WHERE id=? AND sp_xuat_luc IS NULL', luc, nguoi, thieu, xuat_k, d.id).changes;
    if (!n) throw new Loi(409, 'Phiếu vừa được người khác cập nhật, tải lại trang');
    // lưu 1 bản cho chủ tra cứu (niêm phong khoá chủ)
    if (env) run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env) VALUES(?,?,?,?,?,?,?,?)', maPhieu(), 'ban_giao', luc, userJavis(), d.ma_tra, null, JSON.stringify({loai: 'ban_giao', ngay: ngayLam(), buoc: 'xuat_sp', nguoi_gui: nguoi, cho_phieu: d.id}), env);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  const b = baoCua(body.bao), con = String(b.con ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const vaiX = l.vai === 'dd' ? 'Điều dưỡng' : 'Lễ tân', giao = String(b.giao ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (thieu) bgBaoTaiKham(tinNgan('📦', tenBao(b.ma), b.ten, `${vaiX} ${tenBao(nguoi)} ${bu ? 'giao bù vẫn còn thiếu' : 'xuất thiếu sản phẩm'}: ${con || '(không ghi món)'}. Khách còn chờ nhận bù.`));
  else bgBaoTaiKham(tinNgan('✅', tenBao(b.ma), b.ten, `${vaiX} ${tenBao(nguoi)} đã ${bu ? 'giao bù' : 'giao'} đủ sản phẩm cho khách${giao ? ': ' + giao : ''}.`));
  return {ok: true, xuat_luc: bu ? d.sp_xuat_luc : luc, xuat_nguoi: bu ? d.sp_xuat_nguoi : nguoi, thieu};
});
R('POST', '/api/bg/:token/da-thu', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if ((l.vai !== 'dv' && l.vai !== 'dd') || !k) throw new Loi(403, 'Link này không xác nhận thu tiền được');
  // đếm theo từng link trên mỗi IP: cả phòng khám chung 1 mạng wifi thì người này không làm nghẽn người kia
  const ip = ipOf(req) + '|' + l.token, r = bgGui.get(ip);
  if (r && now() - r.t < 3600e3 && r.n >= 60) throw new Loi(429, 'Gửi quá nhiều, thử lại sau');
  if (!r || now() - r.t >= 3600e3) bgGui.set(ip, {n: 1, t: now()}); else r.n++;
  const d = q1("SELECT * FROM bg_phieu WHERE id=? AND buoc=? AND thu_sau=1", Number(body.id), l.vai);
  if (!d) throw new Loi(404, 'Không thấy khách thu sau này');
  if (d.da_thu_luc) throw new Loi(409, `Khách này đã có bill, ${d.da_thu_nguoi} xác nhận đã thu lúc ${gioPhutVN(d.da_thu_luc)} ngày ${ngayVN(d.da_thu_luc).split('-').reverse().join('/')}`);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người xác nhận');
  const env = kiemEnv(body.env), env_k = kiemEnvK(body.env_k, k.kid);
  const tep = Array.isArray(body.tep) ? body.tep : [];
  if (!tep.length) throw new Loi(400, 'Cần ảnh bill chuyển khoản hoặc phiếu thu');
  if (tep.length > 8) throw new Loi(400, 'Tối đa 8 ảnh mỗi lần gửi');
  const tepEnv = tep.map(kiemEnv), luc = now(), mp = maPhieu();
  db.exec('BEGIN');
  try {
    const rid = Number(run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env) VALUES(?,?,?,?,?,?,?,?)', mp, 'ban_giao', luc, userJavis(), d.ma_tra, null, JSON.stringify({loai: 'ban_giao', ngay: ngayLam(), buoc: 'da_thu', nguoi_gui: nguoi, cho_phieu: d.id}), env).lastInsertRowid);
    for (const a of tepEnv) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, a);
    // het_no: người xác nhận tính trên máy (máy chủ không đọc được số tiền). Chưa hết nợ thì giữ trong danh sách, lưu luỹ kế
    if (body.het_no === false && body.tien_no != null && d.tien_luc) run('UPDATE bg_phieu SET tien_no=? WHERE id=?', soTienOk(body.tien_no), d.id);
    if (body.het_no === false) run('UPDATE bg_phieu SET da_thu_k=?, co_bill=1, hen_thu=COALESCE(?,hen_thu) WHERE id=?', env_k, /^\d{4}-\d{2}-\d{2}$/.test(String(body.hen_thu || '')) ? String(body.hen_thu) : null, d.id);
    else run('UPDATE bg_phieu SET da_thu_luc=?, da_thu_nguoi=?, da_thu_k=?, co_bill=1 WHERE id=?', luc, nguoi, env_k, d.id);
    ktBillLuu(d.id, body.bill_kt, luc);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  const b = baoCua(body.bao), vaiT = l.vai === 'dd' ? 'Điều dưỡng' : 'Tư vấn', hen = body.het_no === false && /^\d{4}-\d{2}-\d{2}$/.test(String(body.hen_thu || '')) ? String(body.hen_thu).split('-').reverse().slice(0, 2).join('/') : '';
  bgBaoBmcm(tinNgan(body.het_no === false ? '🟡' : '💰', tenBao(b.ma), b.ten, (d.buoc === 'dv' && !d.co_bill ? `${vaiT} ${tenBao(nguoi)} đã thu tiền (có ảnh bill)${body.het_no === false ? `, khách còn nợ${hen ? ', hẹn thu tiếp ' + hen : ''}` : ''}. Điều dưỡng tiếp nhận khách được rồi.` : `${vaiT} ${tenBao(nguoi)} đã thu công nợ (có ảnh bill), ${body.het_no === false ? `khách vẫn còn nợ${hen ? ', hẹn thu tiếp ' + hen : ''}` : 'khách đã hết nợ'}.`)));
  { const mb = chuanMaBg(tenBao(b.ma)); if (mb && hmac('ma:' + mb) === d.ma_tra) baoNoTele(d.cha_id || d.id, mb, b.ten, body.het_no === false ? `${vaiT} ${tenBao(nguoi)} đã thu thêm, khách VẪN CÒN NỢ${hen ? ', hẹn thu tiếp ' + hen : ''}.` : `${vaiT} ${tenBao(nguoi)} đã thu XONG, khách hết nợ.`, body.het_no !== false); }
  bgBaoKt(tinNgan('💵', tenBao(b.ma), b.ten, `${vaiT} ${tenBao(nguoi)} đã thu công nợ (có ảnh bill), mời kế toán kiểm tiền.${tienKt(body.tien_bao, 'Số tiền thu nợ')}${htKt(body.ht_bao)}${body.het_no === false ? ' Khách vẫn còn nợ.' : ' Khách đã hết nợ.'}`), d.id);
  return {ok: true, ma_phieu: mp, het_no: body.het_no !== false};
});
// ---------- Hoàn tiền: lễ tân lên số tiền hoàn (không cần duyệt), tích Đã hoàn thì bắt buộc bill ----------
// Máy chủ chỉ biết trạng thái; số tiền, lý do nằm trong gói mã hoá (chủ + khoá K)
const HOAN_TT = {cho_duyet: 'chờ duyệt', cho_chi: 'chưa hoàn', tu_choi: 'từ chối', da_hoan: 'đã hoàn'};
// tele thấy cả số tiền hoàn (mã hoá bằng khoá K của link, máy chủ không đọc được)
const hoanCua = (ma_tra, kid) => { const h = q1('SELECT trang_thai,luc,env_k,chi_k FROM bg_hoan WHERE ma_tra=? ORDER BY luc DESC LIMIT 1', ma_tra); return h ? {trang_thai: h.trang_thai, luc: h.luc, env_k: envKid(h.env_k, kid), chi_k: envKid(h.chi_k, kid)} : null; };
function bgHoanDs(kid) {
  const pj = j => { try { return JSON.parse(j); } catch { return null; } };
  const ev = j => kid === undefined ? pj(j) : envKid(j, kid);
  return q("SELECT id,vai,nguoi,nguoi_bao,ngay,luc,env_k,trang_thai,duyet_nguoi,duyet_luc,duyet_k,chi_nguoi,chi_luc,chi_k FROM bg_hoan WHERE trang_thai IN ('cho_duyet','cho_chi') OR luc>? ORDER BY luc DESC LIMIT 200", now() - 30 * 864e5)
    .map(r => ({...r, env_k: ev(r.env_k), duyet_k: ev(r.duyet_k), chi_k: ev(r.chi_k)}));
}
// nhóm BMCM (tư vấn, điều dưỡng, lễ tân, CSKH): chủ chọn, chưa chọn thì tự tìm nhóm bot đang ở có tên chứa BMCM
function nhomBmcm() {
  const v = keyGet('bg_nhom_bmcm'); if (v) return v;
  return nhomBot().find(n => /bmcm/i.test(n.ten))?.id || '';
}
const tenBao = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
const htBao = (ma, ten) => tenBao(ma) + (tenBao(ten) ? ' - ' + tenBao(ten) : '');
const htTen = gocId => q1('SELECT bao FROM bg_ht WHERE goc_id=?', gocId)?.bao || '';
const baoCua = b => (b && typeof b === 'object' ? b : {});
// số tiền người gửi tự tính trên máy (chủ cho báo số tiền vào nhóm kế toán T-C, 25/12); chỉ dùng cho tin nhóm kế toán, không lưu
const tienKt = (v, nhan = 'Đã thu') => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 && n < 1e11 ? ` ${nhan}: ${n.toLocaleString('vi-VN')} đ.` : ''; };
function bgBaoBmcm(text) {
  const nhom = nhomBmcm();
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[bg] không báo được nhóm BMCM', e.message));
}
// nhóm kế toán T-C (chủ 25/12): form nào có ảnh bill thu tiền thì báo kế toán kiểm tiền. Chỉ mã - tên - ai thu, không ghi số tiền
function nhomKt() { const v = keyGet('bg_nhom_kt'); if (v) return v; return nhomBot().find(n => /^\s*t\s*-\s*c\s*$/i.test(n.ten))?.id || ''; }
// pid: phiếu kế toán sẽ soát -> lưu số hiệu tin để khi soát bot trả lời ngay vào tin đó (✅ đúng / ❌ sai)
function bgBaoKtSua(text, pid) {
  const nhom = nhomKt();
  if (!nhom || !botGoi) return;
  const t = q1('SELECT chat,msg FROM kt_tin WHERE phieu_id=?', +pid);
  if (!t) return bgBaoKt(text, pid);
  botGoi('sendMessage', {chat_id: t.chat, text, reply_parameters: {message_id: t.msg, allow_sending_without_reply: true}}).catch(e => console.log('[bg] không báo được nhóm kế toán', e.message));
}
function bgBaoKt(text, pid) {
  const nhom = nhomKt();
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text}).then(m => { if (pid && m?.message_id) run('INSERT OR REPLACE INTO kt_tin(phieu_id,chat,msg,tra_loi,luc) VALUES(?,?,?,NULL,?)', +pid, String(nhom), +m.message_id, now()); })
    .catch(e => console.log('[bg] không báo được nhóm kế toán', e.message));
}
// hình thức thu (chủ 27/12): "Tiền mặt 2.000.000 đ + Chuyển khoản 3.000.000 đ" -> " Hình thức: TM 2.000.000 đ + CK 3.000.000 đ."
const HT_KT = {'tiền mặt': 'TM', 'chuyển khoản': 'CK', 'quẹt thẻ': 'Cà thẻ', 'cà thẻ': 'Cà thẻ'};
function htKt(v, nhan = 'Hình thức') {
  const s = String(v || '').slice(0, 300), ds = [];
  for (const m of s.matchAll(/(tiền mặt|chuyển khoản|quẹt thẻ|cà thẻ)(?:\s*:?\s*([\d.]{1,15})\s*(?:đ|vnđ|vnd)?)?/gi)) {
    const so = Number(String(m[2] || '').replace(/\./g, ''));
    ds.push(HT_KT[m[1].toLowerCase()] + (so > 0 && so < 1e11 ? ' ' + so.toLocaleString('vi-VN') + ' đ' : ''));
  }
  return ds.length ? ` ${nhan}: ${ds.join(' + ')}.` : '';
}
async function ktTraLoi(pid, tt, ly, nguoi, bao) {
  const t = q1('SELECT chat,msg,tra_loi FROM kt_tin WHERE phieu_id=?', pid);
  if (!t || !botGoi) return;
  if (t.tra_loi) { try { await botGoi('deleteMessage', {chat_id: t.chat, message_id: t.tra_loi}); } catch {} run('UPDATE kt_tin SET tra_loi=NULL WHERE phieu_id=?', pid); }
  if (!tt) return;
  const p = q1('SELECT ma_tra FROM bg_phieu WHERE id=?', pid), b = baoCua(bao), ma = chuanMaBg(b.ma || '');
  const coMa = ma && p && hmac('ma:' + ma) === p.ma_tra;
  const noi = tt === 'khop' ? `Kế toán ${tenBao(nguoi)} đã soát: ĐÚNG, tiền khớp bill.` : `Kế toán ${tenBao(nguoi)} đã soát: SAI. ${ly}`;
  const text = coMa ? tinNgan(tt === 'khop' ? '✅' : '❌', ma, b.ten, noi) : `${tt === 'khop' ? '✅' : '❌'} ${noi}`;
  const m = await botGoi('sendMessage', {chat_id: t.chat, text, reply_parameters: {message_id: t.msg, allow_sending_without_reply: true}});
  if (m?.message_id) run('UPDATE kt_tin SET tra_loi=? WHERE phieu_id=?', +m.message_id, pid);
}
// chủ 28/12: kế toán đánh Lệch -> nhắn riêng người nhập phiếu, kèm nút mở thẳng form để sửa
function ktNhacLech(pid, ly, nguoi, bao) {
  try {
    const p = q1('SELECT p.token,p.ma_tra,l.tg_id FROM bg_phieu p JOIN bg_link l ON l.token=p.token WHERE p.id=?', pid), c = tgmDoc();
    if (!p?.tg_id || !c?.token) return false;
    const b = baoCua(bao), ma = chuanMaBg(b.ma || ''), coMa = ma && hmac('ma:' + ma) === p.ma_tra;
    const noi = `Kế toán ${tenBao(nguoi)} soát phiếu của bạn: SAI. ${ly}\nMở form, vào "Phiếu mình đã gửi", bấm Sửa phiếu có dấu đỏ và nhập lại cho đúng. Sửa xong kế toán sẽ soát lại.`;
    const text = coMa ? tinNgan('❌', ma, b.ten, noi) : '❌ ' + noi;
    tgmGoi(c.token, 'sendMessage', {chat_id: p.tg_id, text, reply_markup: {inline_keyboard: [[{text: 'Mở form sửa phiếu', web_app: {url: (TG_GOC_MOI() || ENV.ORIGIN || 'https://hs.byetri.vn') + '/tg'}}]]}}).catch(e => console.log('[bg] không nhắn được người nhập', e.message));
    return true;
  } catch (e) { console.log('[bg] nhắc lệch', e.message); return false; }
}
// người nhập sửa phiếu đang Lệch -> gỡ dấu Lệch (về chờ soát), thay tin SAI trong nhóm bằng tin "đã sửa, soát lại"
async function ktDaSuaLech(req, pid, ma, ten, nguoi) {
  const d = q1("SELECT ly_do,nguoi FROM kt_dc WHERE phieu_id=? AND tt='lech'", pid);
  if (!d) return;
  run('DELETE FROM kt_dc WHERE phieu_id=?', pid);
  audit(req, null, 'kt_lech_da_sua', `${pid} · ${nguoi}`);
  const noi = `${tenBao(nguoi)} đã sửa lại phiếu kế toán báo lệch, mời kế toán ${tenBao(d.nguoi)} soát lại.`;
  const t = q1('SELECT chat,msg,tra_loi FROM kt_tin WHERE phieu_id=?', pid);
  if (t && botGoi) {
    if (t.tra_loi) { try { await botGoi('deleteMessage', {chat_id: t.chat, message_id: t.tra_loi}); } catch {} }
    const m = await botGoi('sendMessage', {chat_id: t.chat, text: ma ? tinNgan('✏️', ma, ten, noi) : '✏️ ' + noi, reply_parameters: {message_id: t.msg, allow_sending_without_reply: true}}).catch(() => null);
    run('UPDATE kt_tin SET tra_loi=? WHERE phieu_id=?', m?.message_id ? +m.message_id : null, pid);
  }
  const c = tgmDoc();
  if (c?.token) for (const r of q("SELECT DISTINCT tg_id FROM bg_link WHERE vai='ketoan' AND thu_hoi=0 AND tg_id IS NOT NULL"))
    tgmGoi(c.token, 'sendMessage', {chat_id: r.tg_id, text: ma ? tinNgan('✏️', ma, ten, noi) : '✏️ ' + noi}).catch(() => {});
}
// chủ 28/12: khách nợ / hẹn thanh toán báo nhóm bàn giao, tag tele phụ trách để cùng thu nợ. Không ghi số tiền
// xong = đã thu hết nợ (29/12 Thuỷ báo): báo tele biết để thôi nhắc, không ghi "mời phối hợp nhắc khách thanh toán"
function baoNoTele(chaId, ma, ten, noi, xong) {
  const nhom = nhomTv(chaId), tl = teleCua(chaId);
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text: tinNgan('💳', ma, ten, `${noi}${tl ? ` ${tl.cskh ? 'CSKH' : 'Tele'} phụ trách: ${tl.ten}, ${xong ? 'không cần nhắc khách nữa.' : 'mời phối hợp nhắc khách thanh toán.'}` : ''}`), ...(tl?.tg_id ? {nhac: [{id: tl.tg_id, ten: tl.ten}]} : {})}).catch(e => console.log('[bg] không báo khách nợ', e.message));
}
// tư vấn báo khách CỌC / HẸN LẠI vào nhóm bàn giao, tag tele phụ trách. Mỗi phiếu chỉ báo 1 lần
function baoHenLai(pid, chaId, ma, ten, kq, nguoi, bu = false, ly = '') {
  if (!/cọc|hẹn lại|không chốt|fail/i.test(kq || '')) return false;
  const fail = /không chốt|fail/i.test(kq), lyDo = String(ly || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!run('INSERT OR IGNORE INTO bg_bao_hen(phieu_id,luc,ly) VALUES(?,?,?)', pid, now(), fail ? maHoaMay(JSON.stringify({kq: 'fail', ly: lyDo})) : null).changes) return false;
  const nhom = nhomTv(chaId), tl = teleCua(chaId), coc = /cọc/i.test(kq);
  if (!nhom || !botGoi) return false;
  // chủ 28/12: vòng 2 không chốt = khách vẫn giữ dịch vụ vòng 1, chỉ là không up thêm được (V2), không phải khách fail
  const v2 = fail && q1('SELECT COALESCE(vong,1) v FROM bg_phieu WHERE id=?', pid)?.v === 2;
  // chủ 28/12: khách fail vòng tư vấn cũng báo nhóm bàn giao, ghi rõ lý do, tag tele hỗ trợ kéo khách
  botGoi('sendMessage', {chat_id: nhom, text: tinNgan(v2 ? '🔸' : fail ? '❌' : coc ? '🟡' : '🩺', ma, ten, `${bu ? '(Báo bù) ' : ''}Tư vấn ${tenBao(nguoi)} báo ${v2 ? 'KHÔNG UP ĐƯỢC V2 (khách vẫn giữ dịch vụ đã chốt vòng 1)' : `khách ${fail ? 'KHÔNG CHỐT (fail)' : coc ? 'đã CỌC' : 'HẸN LẠI'}`}.${fail ? ` Lý do: ${lyDo || (bu ? '(chưa kèm được, xem ghi chú trong form tư vấn)' : '(tư vấn chưa ghi lý do)')}.` : ''}${tl ? ` ${tl.cskh ? 'CSKH' : 'Tele'} phụ trách: ${tl.ten}, ${v2 ? 'để nắm thông tin.' : fail ? 'nhờ hỗ trợ kéo khách quay lại.' : 'mời theo dõi hẹn khách quay lại.'}` : ''}`), ...(tl?.tg_id ? {nhac: [{id: tl.tg_id, ten: tl.ten}]} : {})}).catch(e => console.log('[bg] không báo khách cọc/hẹn lại', e.message));
  return true;
}
const nutMoBot = () => { const u = tgmDoc()?.username; return u ? {reply_markup: {inline_keyboard: [[{text: 'Mở bot để bổ sung', url: `https://t.me/${u}`}]]}} : {}; };
// nhắn riêng người phụ trách (đã gắn Telegram) kèm nút mở thẳng form của họ
const nutBoSung = () => ({inline_keyboard: [[{text: 'Mở form bổ sung', web_app: {url: (TG_GOC_MOI() || ENV.ORIGIN || 'https://hs.byetri.vn') + '/tg'}}]]});
function nhacRieng(vai, nguoi, text, daGui) {
  const c = tgmDoc(), l = c?.token && q1('SELECT tg_id FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND tg_id IS NOT NULL LIMIT 1', vai, nguoi);
  if (!l) return false;
  tgmGoi(c.token, 'sendMessage', {chat_id: l.tg_id, text, reply_markup: nutBoSung()}).then(m => { if (daGui && m?.message_id) daGui(String(l.tg_id), m.message_id); }).catch(e => console.log('[bg] không nhắn riêng được', e.message));
  return true;
}
// ---------- Giao việc (chủ 29/12): lead giao việc cho nhân sự của mình, có hạn chót, nhân sự báo tiến độ / xin gia hạn,
// bot nhắn riêng khi được giao, sắp tới hạn, quá hạn (báo cả lead), lead duyệt gia hạn. Dữ liệu chữ thường (chủ đã bỏ mã hoá).
db.exec(`CREATE TABLE IF NOT EXISTS cv_viec(id INTEGER PRIMARY KEY, giao_tok TEXT NOT NULL, giao_ten TEXT, nhan_tok TEXT NOT NULL, nhan_ten TEXT,
  tieu_de TEXT NOT NULL, mo_ta TEXT, han INTEGER NOT NULL, han_goc INTEGER, tao_luc INTEGER, tt TEXT DEFAULT 'lam', tien_do INTEGER DEFAULT 0,
  xong_luc INTEGER, gh_han INTEGER, gh_ly TEXT, gh_luc INTEGER, nhac_truoc INTEGER, bao_qua INTEGER, sua_luc INTEGER);
CREATE INDEX IF NOT EXISTS cv_nhan ON cv_viec(nhan_tok, tt); CREATE INDEX IF NOT EXISTS cv_giao ON cv_viec(giao_tok, tt);
CREATE TABLE IF NOT EXISTS cv_nk(id INTEGER PRIMARY KEY, viec_id INTEGER NOT NULL, luc INTEGER, ai TEXT, loai TEXT, tien_do INTEGER, nd TEXT);
CREATE INDEX IF NOT EXISTS cv_nk_v ON cv_nk(viec_id);
CREATE TABLE IF NOT EXISTS cv_tep(id INTEGER PRIMARY KEY, viec_id INTEGER NOT NULL, ten TEXT, mime TEXT, size INTEGER, data TEXT NOT NULL, luc INTEGER, ai TEXT);
CREATE INDEX IF NOT EXISTS cv_tep_v ON cv_tep(viec_id);`);
try { db.exec('ALTER TABLE cv_viec ADD COLUMN loai TEXT'); } catch {}
try { db.exec('ALTER TABLE cv_viec ADD COLUMN bac INTEGER DEFAULT 0'); } catch {} // bậc nhắc sau hạn (chủ 29/12) // 'nhac' = HCNS nhắc việc phụ cho nhân sự ngoài nhóm (chủ 29/12)
// tệp đính kèm (chủ 29/12): lead đính kèm khi giao, nhân sự đính kèm khi báo tiến độ; lưu chữ thường dạng data URL
function cvTepKiem(ds) {
  const ra = [];
  for (const e of [].concat(ds || []).slice(0, 10)) {
    const m = /^data:([\w.+-]+\/[\w.+-]+)?(;[^,]*)?;base64,/.exec(String(e?.data || '').slice(0, 200));
    if (!m) throw new Loi(400, 'Tệp đính kèm lỗi, chọn lại tệp');
    const data = String(e.data); if (data.length > 21e6) throw new Loi(413, `Tệp ${String(e.ten || '').slice(0, 60)} quá 15 MB`);
    ra.push({ten: String(e.ten || 'tep').replace(/[\r\n\/\\]/g, ' ').slice(0, 120), mime: (m[1] || String(e.mime || '') || 'application/octet-stream').slice(0, 80), data, size: Math.round((data.length - data.indexOf(',') - 1) * 3 / 4)});
  }
  if (ra.reduce((a, x) => a + x.data.length, 0) > 55e6) throw new Loi(413, 'Tổng tệp quá 40 MB, gửi bớt');
  return ra;
}
const cvTepLuu = (viecId, ai, ds) => { for (const x of ds) run('INSERT INTO cv_tep(viec_id,ten,mime,size,data,luc,ai) VALUES(?,?,?,?,?,?,?)', viecId, x.ten, x.mime, x.size, x.data, now(), ai); };
const CV_TT = {lam: 'Đang làm', xong: 'Hoàn thành', huy: 'Đã huỷ'};
const cvTen = l => tenBao(l.nguoi || l.ten);
// HCNS (cả TP lẫn nhân viên) được nhắc việc phụ cho MỌI nhân sự công ty, vd bổ sung giấy tờ (chủ 29/12)
const cvGiaoDuoc = l => !!l.lead || l.vai === 'hcns' || l.vai === 'ceo';
const CV_PB = {tele: 'Tele', ctv: 'CTV', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng', cskh: 'CSKH', kho: 'Kho', hcns: 'HCNS', ketoan: 'Kế toán', ceo: 'CEO'};
// phạm vi lead: lead tele giao cho tele cùng team; TP HCNS giao cho HCNS + kho + kế toán (chủ 29/12); lead bộ phận khác giao cho cùng bộ phận
function cvNhom(l) {
  if (!cvGiaoDuoc(l)) return [];
  // CEO (chủ 29/12): giao việc thật cho mọi nhân sự công ty (trừ CTV), gom theo bộ phận, lead tele ghi rõ
  if (l.vai === 'ceo') {
    const gap = new Set();
    return q('SELECT token,ten,nguoi,vai,team,lead,tg_id FROM bg_link WHERE thu_hoi=0 AND COALESCE(ctv,0)=0 AND token<>? ORDER BY tg_id IS NULL, tao_luc DESC', l.token)
      .filter(x => { const t = cvTen(x); if (!t || gap.has(t)) return false; gap.add(t); return true; })
      .map(x => ({tok: x.token, ten: cvTen(x), vai: x.vai, pb: x.lead ? 'Lead / trưởng phòng' : CV_PB[x.vai] || x.vai, cty: true, tg: !!x.tg_id})).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
  }
  if (l.vai === 'hcns') {
    const gap = new Set(), truc = l.lead ? ['hcns', 'kho', 'ketoan'] : [];
    return q('SELECT token,ten,nguoi,vai,tg_id FROM bg_link WHERE thu_hoi=0 AND COALESCE(ctv,0)=0 AND token<>? ORDER BY tg_id IS NULL, tao_luc DESC', l.token)
      .filter(x => { const t = cvTen(x); if (!t || gap.has(t)) return false; gap.add(t); return true; })
      .map(x => ({tok: x.token, ten: cvTen(x), vai: x.vai, pb: CV_PB[x.vai] || x.vai, cty: !truc.includes(x.vai), tg: !!x.tg_id})).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
  }
  // team tele lấy theo bảng KPI tháng (như tab lịch team), ghép tên link bỏ chữ "thị"
  const boThi = s => s.replace(/(^| )thi(?= |$)/g, ' ').replace(/\s+/g, ' ').trim();
  const teamKpi = l.vai === 'tele' ? (() => { try { return kpiThang(ngayVN().slice(0, 7)).tele.filter(t => khoaTeam(t.team) === khoaTeam(l.team || '')).map(t => boThi(khoaTen(t.ten))); } catch { return []; } })() : [];
  const ds = l.vai === 'tele' ? q("SELECT token,ten,nguoi,vai,team,tg_id FROM bg_link WHERE thu_hoi=0 AND vai='tele' AND COALESCE(ctv,0)=0 AND token<>?", l.token).filter(x => x.team === l.team || teamKpi.some(k => cungNguoi(k, boThi(khoaTen(x.nguoi || x.ten)))))
    : l.vai === 'hcns' ? q("SELECT token,ten,nguoi,vai,tg_id FROM bg_link WHERE thu_hoi=0 AND vai IN ('hcns','kho','ketoan') AND token<>?", l.token)
    : q('SELECT token,ten,nguoi,vai,tg_id FROM bg_link WHERE thu_hoi=0 AND vai=? AND token<>?', l.vai, l.token);
  const gap = new Set();
  return ds.filter(x => { const t = cvTen(x); if (gap.has(t)) return false; gap.add(t); return true; }).map(x => ({tok: x.token, ten: cvTen(x), vai: x.vai, tg: !!x.tg_id})).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
}
const cvGio = t => new Intl.DateTimeFormat('vi-VN', {timeZone: TZ, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'}).format(t);
const cvHan = s => { const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(String(s || '')); const t = m ? Date.parse(`${m[1]}T${m[2]}:00+07:00`) : NaN; if (!Number.isFinite(t)) throw new Loi(400, 'Hạn chót chưa đúng (chọn ngày và giờ)'); return t; };
const cvChu = (v, n, ten) => { const s = String(v ?? '').replace(/\r/g, '').trim(); if (s.length > n) throw new Loi(400, `${ten} dài quá ${n} ký tự`); return s; };
function cvNhan(tok, text) {
  const c = tgmDoc(), l = c?.token && q1('SELECT tg_id FROM bg_link WHERE token=? AND thu_hoi=0 AND tg_id IS NOT NULL', tok);
  if (!l) return false;
  tgmGoi(c.token, 'sendMessage', {chat_id: l.tg_id, text, reply_markup: nutBoSung()}).catch(e => console.log('[cv] không nhắn riêng được', e.message));
  return true;
}
const cvNk = (id, ai, loai, tien_do, nd) => run('INSERT INTO cv_nk(viec_id,luc,ai,loai,tien_do,nd) VALUES(?,?,?,?,?,?)', id, now(), ai, loai, tien_do ?? null, nd || null);
const cvXem = rows => { const nk = rows.length ? q(`SELECT viec_id,luc,ai,loai,tien_do,nd FROM cv_nk WHERE viec_id IN (${rows.map(() => '?').join(',')}) ORDER BY id DESC`, ...rows.map(r => r.id)) : [];
  const tep = rows.length ? q(`SELECT id,viec_id,ten,mime,size,luc,ai FROM cv_tep WHERE viec_id IN (${rows.map(() => '?').join(',')}) ORDER BY id`, ...rows.map(r => r.id)) : [];
  return rows.map(r => ({...r, giao_tok: undefined, nhan_tok: undefined, nk: nk.filter(n => n.viec_id === r.id).slice(0, 30), tep: tep.filter(t => t.viec_id === r.id)})); };
const cvCot = 'id,loai,bac,giao_ten,nhan_ten,nhan_tok,tieu_de,mo_ta,han,han_goc,tao_luc,tt,tien_do,xong_luc,gh_han,gh_ly,gh_luc';
R('GET', '/api/bg/:token/cv', ({req, params}) => {
  const l = bgLink(params.token, req, true), nv = cvNhom(l), cu = now() - 14 * 864e5;
  const toi = q(`SELECT ${cvCot} FROM cv_viec WHERE nhan_tok=? AND (tt='lam' OR COALESCE(xong_luc,sua_luc,tao_luc)>?) ORDER BY tt='lam' DESC, han`, l.token, cu);
  const giao = cvGiaoDuoc(l) ? q(`SELECT ${cvCot} FROM cv_viec WHERE giao_tok=? AND (tt='lam' OR COALESCE(xong_luc,sua_luc,tao_luc)>?) ORDER BY tt='lam' DESC, han`, l.token, cu) : [];
  return {lead: cvGiaoDuoc(l), hcns: l.vai === 'hcns', ceo: l.vai === 'ceo', ten: cvTen(l), nv, toi: cvXem(toi), giao: cvXem(giao), bay_gio: now()};
});
R('POST', '/api/bg/:token/cv/giao', ({req, params, body}) => {
  const l = bgLink(params.token, req, true);
  if (!cvGiaoDuoc(l)) throw new Loi(403, 'Chỉ lead hoặc HCNS giao việc được');
  const tieu = cvChu(body.tieu_de, 200, 'Tên việc'), mo = cvChu(body.mo_ta, 3000, 'Mô tả'), han = cvHan(body.han);
  if (!tieu) throw new Loi(400, 'Ghi tên việc');
  if (han < now() + 10 * 60e3) throw new Loi(400, 'Hạn chót phải sau lúc này ít nhất 10 phút');
  const nhom = new Map(cvNhom(l).map(x => [x.ten, x])), chon = [...new Set([].concat(body.nhan || []).map(String))].slice(0, l.vai === 'hcns' || l.vai === 'ceo' ? 300 : 50).map(t => nhom.get(t)).filter(Boolean);
  if (!chon.length) throw new Loi(400, 'Chọn ít nhất 1 nhân sự');
  const tep = cvTepKiem(body.tep);
  const ten = cvTen(l), ra = [];
  for (const x of chon) {
    const nhac = !!x.cty;
    const id = Number(run('INSERT INTO cv_viec(giao_tok,giao_ten,nhan_tok,nhan_ten,tieu_de,mo_ta,han,han_goc,tao_luc,sua_luc,loai) VALUES(?,?,?,?,?,?,?,?,?,?,?)', l.token, ten, x.tok, x.ten, tieu, mo || null, han, han, now(), now(), nhac ? 'nhac' : null).lastInsertRowid);
    cvNk(id, ten, 'giao', 0, tep.length ? `Kèm ${tep.length} tệp` : null); cvTepLuu(id, ten, tep);
    const da = cvNhan(x.tok, `${nhac ? `📋 HCNS (${ten}) nhắc bạn:` : `📌 ${l.vai === 'ceo' ? 'CEO ' : ''}${ten} giao việc cho bạn:`}\n${tieu}${mo ? '\n' + mo.slice(0, 600) : ''}\n⏰ Hạn chót: ${cvGio(han)}${tep.length ? `\n📎 Kèm ${tep.length} tệp, mở form để xem` : ''}\nMở form, tab Công việc để báo tiến độ hoặc xin gia hạn.`);
    ra.push({ten: x.ten, bot: da});
  }
  audit(req, null, 'cv_giao', `${ten} → ${ra.map(x => x.ten).join(', ')}: ${tieu.slice(0, 80)}`);
  return {ok: true, ra};
});
R('GET', '/api/bg/:token/cv/tep/:id', ({req, params}) => {
  const l = bgLink(params.token, req, true);
  const t = q1('SELECT t.ten,t.mime,t.data FROM cv_tep t JOIN cv_viec v ON v.id=t.viec_id WHERE t.id=? AND (v.giao_tok=? OR v.nhan_tok=?)', Number(params.id) || 0, l.token, l.token);
  if (!t) throw new Loi(404, 'Không có tệp');
  return t;
});
R('POST', '/api/bg/:token/cv/them-tep', ({req, params, body}) => {
  const l = bgLink(params.token, req, true), v = cvLay(l, body.id, 'giao'), tep = cvTepKiem(body.tep);
  if (!tep.length) throw new Loi(400, 'Chọn tệp');
  cvTepLuu(v.id, cvTen(l), tep); cvNk(v.id, cvTen(l), 'them_tep', null, `📎 Thêm ${tep.length} tệp`);
  if (v.tt === 'lam') cvNhan(v.nhan_tok, `📎 ${cvTen(l)} gửi thêm ${tep.length} tệp cho việc: ${v.tieu_de}\nMở form, tab Công việc để xem.`);
  return {ok: true};
});
function cvLay(l, id, vai) {
  const v = q1('SELECT * FROM cv_viec WHERE id=?', Number(id) || 0);
  if (!v || (vai === 'nhan' ? v.nhan_tok !== l.token : v.giao_tok !== l.token)) throw new Loi(404, 'Không thấy việc này');
  return v;
}
R('POST', '/api/bg/:token/cv/bc', ({req, params, body}) => {
  const l = bgLink(params.token, req, true), v = cvLay(l, body.id, 'nhan');
  if (v.tt !== 'lam') throw new Loi(409, 'Việc này đã ' + (v.tt === 'xong' ? 'hoàn thành' : 'huỷ'));
  const td = Math.max(0, Math.min(100, Math.round(Number(body.tien_do)))), nd = cvChu(body.nd, 1500, 'Ghi chú');
  if (!Number.isFinite(td)) throw new Loi(400, 'Tiến độ chưa đúng');
  const tep = cvTepKiem(body.tep);
  if (!nd && td === v.tien_do && !tep.length) throw new Loi(400, 'Ghi vài chữ đã làm được gì, kéo thanh tiến độ hoặc đính kèm tệp');
  const xong = td === 100;
  run('UPDATE cv_viec SET tien_do=?, tt=?, xong_luc=?, sua_luc=? WHERE id=?', td, xong ? 'xong' : 'lam', xong ? now() : null, now(), v.id);
  cvNk(v.id, cvTen(l), xong ? 'xong' : 'tien_do', td, [nd, tep.length ? `📎 Kèm ${tep.length} tệp` : ''].filter(Boolean).join('\n') || null); cvTepLuu(v.id, cvTen(l), tep);
  if (xong) cvNhan(v.giao_tok, `✅ ${v.nhan_ten} báo XONG việc: ${v.tieu_de}${now() > v.han ? ` (trễ hạn ${cvGio(v.han)})` : ''}${nd ? '\nGhi chú: ' + nd.slice(0, 500) : ''}`);
  return {ok: true};
});
R('POST', '/api/bg/:token/cv/xin-gh', ({req, params, body}) => {
  const l = bgLink(params.token, req, true), v = cvLay(l, body.id, 'nhan');
  if (v.tt !== 'lam') throw new Loi(409, 'Việc này không còn mở');
  if (v.gh_han) throw new Loi(409, 'Đang chờ lead duyệt lần xin gia hạn trước');
  const han = cvHan(body.han), ly = cvChu(body.ly, 800, 'Lý do');
  if (han <= v.han) throw new Loi(400, 'Hạn mới phải sau hạn hiện tại ' + cvGio(v.han));
  if (!ly) throw new Loi(400, 'Ghi lý do xin gia hạn');
  run('UPDATE cv_viec SET gh_han=?, gh_ly=?, gh_luc=?, sua_luc=? WHERE id=?', han, ly, now(), now(), v.id);
  cvNk(v.id, cvTen(l), 'xin_gh', v.tien_do, `Xin dời hạn ${cvGio(v.han)} → ${cvGio(han)}. Lý do: ${ly}`);
  cvNhan(v.giao_tok, `⏳ ${v.nhan_ten} xin gia hạn việc: ${v.tieu_de}\nHạn hiện tại ${cvGio(v.han)} → xin tới ${cvGio(han)}\nLý do: ${ly.slice(0, 500)}\nMở form, tab Giao việc để duyệt.`);
  return {ok: true};
});
R('POST', '/api/bg/:token/cv/duyet-gh', ({req, params, body}) => {
  const l = bgLink(params.token, req, true), v = cvLay(l, body.id, 'giao');
  if (!v.gh_han) throw new Loi(409, 'Không có yêu cầu gia hạn nào đang chờ');
  const ok = !!body.ok, ghi = cvChu(body.ghi, 500, 'Ghi chú');
  if (ok) run('UPDATE cv_viec SET han=?, gh_han=NULL, gh_ly=NULL, gh_luc=NULL, nhac_truoc=NULL, bao_qua=NULL, bac=0, sua_luc=? WHERE id=?', v.gh_han, now(), v.id);
  else run('UPDATE cv_viec SET gh_han=NULL, gh_ly=NULL, gh_luc=NULL, sua_luc=? WHERE id=?', now(), v.id);
  cvNk(v.id, cvTen(l), ok ? 'duyet_gh' : 'tu_choi_gh', v.tien_do, (ok ? `Duyệt hạn mới ${cvGio(v.gh_han)}` : `Không duyệt, giữ hạn ${cvGio(v.han)}`) + (ghi ? '. ' + ghi : ''));
  cvNhan(v.nhan_tok, `${ok ? '🟢 Lead đã DUYỆT gia hạn' : '🔴 Lead KHÔNG duyệt gia hạn'} việc: ${v.tieu_de}\nHạn chót: ${cvGio(ok ? v.gh_han : v.han)}${ghi ? '\nLead ghi: ' + ghi : ''}`);
  return {ok: true};
});
R('POST', '/api/bg/:token/cv/sua', ({req, params, body}) => {
  const l = bgLink(params.token, req, true), v = cvLay(l, body.id, 'giao'), ten = cvTen(l);
  if (body.huy) {
    if (v.tt !== 'lam') throw new Loi(409, 'Việc này không còn mở');
    run("UPDATE cv_viec SET tt='huy', gh_han=NULL, sua_luc=? WHERE id=?", now(), v.id); cvNk(v.id, ten, 'huy', v.tien_do, cvChu(body.ghi, 300, 'Ghi chú') || null);
    cvNhan(v.nhan_tok, `⚪ ${ten} đã huỷ việc: ${v.tieu_de}`); return {ok: true};
  }
  if (body.mo_lai) {
    if (v.tt === 'lam') throw new Loi(409, 'Việc này đang mở');
    const han = cvHan(body.han); if (han < now() + 10 * 60e3) throw new Loi(400, 'Hạn mới phải sau lúc này');
    run("UPDATE cv_viec SET tt='lam', tien_do=MIN(tien_do,90), xong_luc=NULL, han=?, nhac_truoc=NULL, bao_qua=NULL, bac=0, sua_luc=? WHERE id=?", han, now(), v.id);
    const ly = cvChu(body.ghi, 500, 'Ghi chú'); cvNk(v.id, ten, 'mo_lai', null, `Mở lại, hạn ${cvGio(han)}${ly ? '. ' + ly : ''}`);
    cvNhan(v.nhan_tok, `🔁 ${ten} mở lại việc: ${v.tieu_de}\n⏰ Hạn mới: ${cvGio(han)}${ly ? '\nLead ghi: ' + ly : ''}`); return {ok: true};
  }
  if (v.tt !== 'lam') throw new Loi(409, 'Việc này không còn mở');
  const tieu = body.tieu_de != null ? cvChu(body.tieu_de, 200, 'Tên việc') : v.tieu_de, mo = body.mo_ta != null ? cvChu(body.mo_ta, 3000, 'Mô tả') : v.mo_ta, han = body.han ? cvHan(body.han) : v.han;
  if (!tieu) throw new Loi(400, 'Ghi tên việc');
  run('UPDATE cv_viec SET tieu_de=?, mo_ta=?, han=?, nhac_truoc=CASE WHEN ?<>han THEN NULL ELSE nhac_truoc END, bao_qua=CASE WHEN ?<>han THEN NULL ELSE bao_qua END, bac=CASE WHEN ?<>han THEN 0 ELSE bac END, sua_luc=? WHERE id=?', tieu, mo || null, han, han, han, han, now(), v.id);
  cvNk(v.id, ten, 'sua', null, han !== v.han ? `Đổi hạn ${cvGio(v.han)} → ${cvGio(han)}` : 'Sửa nội dung việc');
  cvNhan(v.nhan_tok, `✏️ ${ten} sửa việc: ${tieu}\n⏰ Hạn chót: ${cvGio(han)}`); return {ok: true};
});
// bot nhắc: còn ≤ 3 giờ tới hạn nhắc 1 lần; quá hạn nhắc nhân sự + báo lead; quá hạn rồi thì mỗi sáng nhắc lại 1 lần. Chỉ nhắn 7h-21h.
// Quy trình nhắc (chủ 29/12): 1 lần riêng trước hạn 3 tiếng -> quá hạn 1 ngày nhắc riêng lần 1 -> quá hạn 2 ngày nhắc riêng lần 2
// -> quá hạn 3 ngày nhờ lead bộ phận (và người giao) trực tiếp hỗ trợ -> quá hạn 4 ngày phê bình trên nhóm + ghi lỗi vi phạm vào sổ nhắc việc.
// Đang chờ duyệt gia hạn thì tạm dừng; gia hạn được duyệt (hoặc đổi hạn) thì reset bậc, nhắc lại theo hạn mới. Chỉ nhắn 7h-21h.
function cvLeadCua(v) {
  const n = q1('SELECT vai, team FROM bg_link WHERE token=?', v.nhan_tok); if (!n) return [];
  const ds = q('SELECT token, nguoi, ten, team, tg_id FROM bg_link WHERE vai=? AND COALESCE(lead,0)=1 AND thu_hoi=0 AND token<>?', n.vai, v.nhan_tok);
  const cung = n.team ? ds.filter(x => x.team === n.team) : [];
  return (cung.length ? cung : ds).filter(x => cvTen(x) !== v.nhan_ten);
}
function cvNhac(t = now()) {
  const gio = new Date(t + 7 * 3600e3).getUTCHours(), ra = [];
  if (gio < 7 || gio >= 21) return ra;
  for (const v of q("SELECT * FROM cv_viec WHERE tt='lam' AND han < ?", t + 3 * 3600e3)) {
    if (v.han > t) {
      if (v.nhac_truoc) continue;
      run('UPDATE cv_viec SET nhac_truoc=? WHERE id=?', t, v.id);
      cvNhan(v.nhan_tok, `⏰ Sắp tới hạn (${cvGio(v.han)}): ${v.tieu_de}\nTiến độ đang báo: ${v.tien_do}%. Làm xong thì vào tab Công việc báo 100%, chưa kịp thì xin gia hạn.`);
      ra.push({id: v.id, bac: 0}); continue;
    }
    if (v.gh_han) continue; // đang chờ duyệt gia hạn thì không giục
    const bac = (v.bac || 0) + 1;
    if (bac > 4 || t < v.han + bac * 864e5 || (v.bao_qua && t - v.bao_qua < 12 * 3600e3)) continue;
    run('UPDATE cv_viec SET bac=?, bao_qua=? WHERE id=?', bac, t, v.id);
    const nguon = v.loai === 'nhac' ? 'HCNS nhắc' : 'việc được giao', ngay = Math.floor((t - v.han) / 864e5);
    if (bac <= 2) {
      cvNhan(v.nhan_tok, `🔴 QUÁ HẠN ${ngay} ngày (hạn ${cvGio(v.han)}), nhắc lần ${bac}: ${v.tieu_de}\nTiến độ đang báo: ${v.tien_do}%. Vào tab Công việc báo tiến độ, báo xong hoặc xin gia hạn.${bac === 2 ? '\nQuá hạn thêm 1 ngày nữa bot sẽ nhờ lead trực tiếp hỗ trợ.' : ''}`);
    } else if (bac === 3) {
      const nho = new Map(cvLeadCua(v).map(x => [x.token, x]));
      if (!nho.has(v.giao_tok)) nho.set(v.giao_tok, {token: v.giao_tok});
      for (const x of nho.values()) cvNhan(x.token, `⚠️ ${v.nhan_ten} quá hạn ${ngay} ngày (${nguon}, giao bởi ${v.giao_ten || 'lead'}), bot đã nhắc riêng 2 lần chưa xong:\n${v.tieu_de}\nHạn ${cvGio(v.han)}, tiến độ ${v.tien_do}%. Nhờ trực tiếp hỗ trợ. Thêm 1 ngày nữa chưa xong bot sẽ nhắc trên nhóm và ghi lỗi.`);
      cvNhan(v.nhan_tok, `⚠️ Việc "${v.tieu_de}" quá hạn ${ngay} ngày, bot đã nhờ lead hỗ trợ bạn. Thêm 1 ngày nữa chưa xong sẽ bị nhắc trên nhóm và ghi lỗi vi phạm.`);
    } else {
      const n = q1('SELECT vai, tg_id FROM bg_link WHERE token=?', v.nhan_tok) || {}, bp = CV_PB[n.vai] || n.vai || 'Khác';
      const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const tag = (ten, tg) => tg ? `<b><a href="tg://user?id=${esc(tg)}">${esc(ten)}</a></b>` : `<b>${esc(ten)}</b>`;
      const leads = cvLeadCua(v), nhom = (BO_PHAN_NHOM[n.vai] && keyGet(BO_PHAN_NHOM[n.vai])) || nhacNhom() || keyGet('ns_nhom');
      const text = `🔔 <b>NHẮC VIỆC QUÁ HẠN</b>\n${tag(v.nhan_ten, n.tg_id)} (${esc(bp)}) chưa hoàn thành việc ${esc(nguon)} đã quá hạn ${ngay} ngày, bot đã nhắc riêng nhiều lần:\n- ${esc(v.tieu_de)} (hạn ${esc(cvGio(v.han))}, tiến độ ${v.tien_do}%)\nĐã ghi 1 lỗi vi phạm.${leads.length ? ` Lead ${leads.map(x => tag(cvTen(x), x.tg_id)).join(', ')} nhắc giúp.` : ''}`;
      if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text, parse_mode: 'HTML'}).catch(e => console.log('[cv] không nhắc nhóm được', e.message));
      try { run('INSERT OR IGNORE INTO nhac_log(luc,ngay,bo_phan,nguoi,loai,ma,noi_dung,lan,loi,bao) VALUES(?,?,?,?,?,?,?,?,1,1)', t, ngayVN(), bp, v.nhan_ten || 'Chưa rõ', 'cv', 'cv:' + v.id, `${v.tieu_de} (quá hạn ${ngay} ngày)`.slice(0, 300), bac); } catch (e) { console.log('[cv] ghi lỗi', e.message); }
      cvNk(v.id, 'Bot', 'loi', v.tien_do, `Quá hạn ${ngay} ngày: nhắc trên nhóm, ghi 1 lỗi vi phạm`);
      cvNhan(v.giao_tok, `🔔 ${v.nhan_ten} quá hạn ${ngay} ngày việc "${v.tieu_de}": bot đã nhắc trên nhóm và ghi 1 lỗi vi phạm.`);
    }
    ra.push({id: v.id, bac});
  }
  return ra;
}
export const _cvNhac = cvNhac;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) setInterval(() => { try { cvNhac(); } catch (e) { console.error('[cv]', e.message); } }, 300e3).unref();
// Tin báo một lần do chủ yêu cầu qua Javis: root ghi /opt/hoso/data/bao-tam.json rồi gửi tín hiệu USR2.
// {{tag:vai:Tên}} thành tên bấm được (nếu đã gắn Telegram). Tệp xoá ngay sau khi đọc.
process.on('SIGUSR2', async () => {
  const f = path.join(DATA_DIR, 'bao-tam.json');
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8')); fs.unlinkSync(f);
    if (j.thu_nhac_thieu) { console.log('[bao-tam] thử nhắc thiếu', JSON.stringify((bgTongHopHoSo(ngayVN(), false)?.ct || []).flatMap(c => c.dong.flatMap(d => [].concat(d.muc).filter(m => NHAC_THIEU_MUC.test(m)).map(m => ({ma: c.ma, vai: d.vai, nguoi: d.nguoi, muc: m})))))); return; }
    if (j.duyet_nhac) { const ok = (() => { try { return JSON.parse(keyGet('bg_nhac_ok') || '{}'); } catch { return {}; } })(), den = Number(j.den) || now() + 12 * 3600e3;
      for (const k of Object.keys(ok)) if (Number(ok[k]) <= now()) delete ok[k];
      for (const k of [].concat(j.duyet_nhac)) ok[String(k)] = den; for (const k of [].concat(j.bo_duyet || [])) delete ok[String(k)];
      keySet('bg_nhac_ok', JSON.stringify(ok)); console.log('[bao-tam] duyệt nhắc', [].concat(j.duyet_nhac).length, 'dòng, tổng', Object.keys(ok).length); return; }
    if (j.xem_nhac) { const ds = nhacThieuTep(false, true) || []; fs.writeFileSync(path.join(DATA_DIR, 'xem-nhac.json'), JSON.stringify(ds)); console.log('[bao-tam] xem trước nhắc', ds.length); return; }
    if (j.thu_tong_hop) { console.log('[bao-tam] thử tổng hợp', JSON.stringify(bgTongHopHoSo(j.ngay || ngayVN(), !!j.gui))); return; }
    const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tag = t => t.replace(/\{\{tag:(\w+):([^}]+)\}\}/g, (_, v, n) => { const r = q1('SELECT tg_id FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND tg_id IS NOT NULL LIMIT 1', v, n); return r ? `<a href="tg://user?id=${esc(r.tg_id)}">${esc(n)}</a>` : esc(n); });
    for (const c of j.hoi_thu || []) { try { const x = await hoiXuLy(c, '', !j.hoi_ai); console.log('[bao-tam] hỏi:', c, '\n' + x.t); } catch (e) { console.log('[bao-tam] hỏi lỗi', c, e.message); } }
    for (const x of j.xoa || []) { if (!botGoi) break; try { await botGoi('deleteMessage', {chat_id: x.chat, message_id: x.msg}); run('DELETE FROM bg_tin WHERE chat=? AND msg=?', String(x.chat), +x.msg); console.log('[bao-tam] đã xoá tin', x.chat, x.msg); } catch (e) { console.log('[bao-tam] không xoá được', x.chat, x.msg, e.message); } }
    // chủ 28/12: báo lại tin hẹn/fail đã gửi (vd vòng 2 đổi câu thành KHÔNG UP ĐƯỢC V2): xoá đúng tin cũ, gửi lại giữ lý do
    for (const pid of j.bao_lai || []) {
      try {
        const p = q1("SELECT id,cha_id,ma_tra,nguoi FROM bg_phieu WHERE id=? AND buoc='dv'", +pid), b = p && q1('SELECT luc,ly FROM bg_bao_hen WHERE phieu_id=?', p.id);
        if (!b || !b.ly) { console.log('[bao-tam] báo lại: không có tin fail', pid); continue; }
        const ly = JSON.parse(giaiMay(b.ly)).ly || '', bk = q1('SELECT bao_k FROM bg_phieu WHERE (id=? OR cha_id=? OR id=?) AND bao_k IS NOT NULL ORDER BY id DESC LIMIT 1', p.cha_id, p.cha_id, p.id);
        if (!bk) { console.log('[bao-tam] báo lại: thiếu mã/tên', pid); continue; }
        const x = giaiMay(bk.bao_k), i = x.indexOf(' - '), ma = i > 0 ? x.slice(0, i) : x, ten = i > 0 ? x.slice(i + 3) : '';
        const cu = q1('SELECT chat,msg FROM bg_tin WHERE chat=? AND ma_tra=? AND luc BETWEEN ? AND ? ORDER BY ABS(luc-?) LIMIT 1', String(nhomTv(p.cha_id)), p.ma_tra, b.luc - 5000, b.luc + 60000, b.luc);
        if (!cu) { console.log('[bao-tam] báo lại: không tìm thấy tin cũ', pid); continue; }
        await botGoi('deleteMessage', {chat_id: cu.chat, message_id: cu.msg}).catch(e => console.log('[bao-tam] không xoá được', cu.msg, e.message));
        run('DELETE FROM bg_tin WHERE chat=? AND msg=?', cu.chat, cu.msg); run('DELETE FROM bg_bao_hen WHERE phieu_id=?', p.id);
        console.log('[bao-tam] báo lại', pid, 'xoá tin', cu.msg, 'gửi lại', baoHenLai(p.id, p.cha_id, ma, ten, 'Không chốt', p.nguoi, false, ly));
      } catch (e) { console.log('[bao-tam] báo lại lỗi', pid, e.message); }
    }
    for (const pid of j.nhac_lech || []) { const d = q1("SELECT ly_do,nguoi FROM kt_dc WHERE phieu_id=? AND tt='lech'", +pid); console.log('[bao-tam] nhắc lệch', pid, d ? ktNhacLech(+pid, d.ly_do, d.nguoi, {}) : 'không còn lệch'); }
    if (!j.text) return;
    const text = tag(j.text);
    for (const c of j.chats || []) { if (!botGoi) break; await botGoi('sendMessage', {chat_id: c, text, parse_mode: 'HTML', ...nutMoBot()}); }
    for (const r of j.rieng || []) nhacRieng(r.vai, r.nguoi, r.text);
    console.log('[bao-tam] đã gửi', (j.chats || []).length, 'nhóm,', (j.rieng || []).length, 'tin riêng');
  } catch (e) { console.log('[bao-tam] lỗi', e.message); }
});
function bgBaoNhom(text, html = false, nut = false) {
  const nhom = nhomBmcm() || keyGet('bg_nhom_lt');
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text, ...(html ? {parse_mode: 'HTML'} : {}), ...(nut ? nutMoBot() : {})}).catch(e => console.log('[bg] không báo được nhóm', e.message));
}
const ghiHoan = ({ma_tra, buoc, nguoi, env, tep = [], user = userJavis(), id}) => {
  const rid = Number(run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env) VALUES(?,?,?,?,?,?,?,?)', maPhieu(), 'ban_giao', now(), user, ma_tra, null, JSON.stringify({loai: 'ban_giao', ngay: ngayLam(), buoc, nguoi_gui: nguoi, hoan_id: id}), env).lastInsertRowid);
  for (const a of tep) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, a);
  return rid;
};
const tepBill = (tep, batBuoc) => {
  const t = Array.isArray(tep) ? tep : [];
  if (batBuoc && !t.length) throw new Loi(400, 'Cần ảnh bill chuyển khoản trả lại khách hoặc phiếu chi');
  if (t.length > 8) throw new Loi(400, 'Tối đa 8 ảnh mỗi lần gửi');
  return t.map(kiemEnv);
};
const demGui = req => { const ip = ipOf(req), r = bgGui.get(ip); if (r && now() - r.t < 3600e3 && r.n >= 60) throw new Loi(429, 'Gửi quá nhiều, thử lại sau'); if (!r || now() - r.t >= 3600e3) bgGui.set(ip, {n: 1, t: now()}); else r.n++; };
R('POST', '/api/bg/:token/hoan', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'le_tan' || !k) throw new Loi(403, 'Chỉ lễ tân viết đề xuất hoàn tiền. Tư vấn/tele nhận tin khách xin hoàn thì báo lễ tân.');
  demGui(req);
  const ma = kiemMaBg(body.ma_kh), ma_tra = hmac('ma:' + ma);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên lễ tân viết đề xuất');
  const bao = str(body.nguoi_bao, 60)?.trim(); if (!bao || bao.length < 2) throw new Loi(400, 'Chọn người nhận thông tin hoàn từ khách (tư vấn hoặc telesale)');
  if (q1("SELECT 1 FROM bg_hoan WHERE ma_tra=? AND trang_thai IN ('cho_duyet','cho_chi')", ma_tra)) throw new Loi(409, `${ma} đang có phiếu hoàn tiền chưa hoàn xong. Hoàn xong (tích Đã hoàn, gửi bill) rồi mới lên phiếu mới.`);
  const env = kiemEnv(body.env), env_k = kiemEnvK(body.env_k, k.kid), tep = tepBill(body.tep, false), luc = now();
  const daHoan = body.da_hoan === true;
  const chi = daHoan ? {env: kiemEnv(body.chi_env), env_k: kiemEnvK(body.chi_env_k, k.kid), tep: tepBill(body.bill, true)} : null;
  let id;
  db.exec('BEGIN');
  try {
    id = Number(run("INSERT INTO bg_hoan(token,vai,nguoi,nguoi_bao,ma_tra,ngay,luc,env_k,trang_thai) VALUES(?,?,?,?,?,?,?,?,'cho_chi')", l.token, l.vai, nguoi, bao, ma_tra, ngayLam(), luc, env_k).lastInsertRowid);
    ghiHoan({ma_tra, buoc: 'hoan_yc', nguoi, env, tep, id});
    if (chi) {
      run("UPDATE bg_hoan SET trang_thai='da_hoan', chi_nguoi=?, chi_luc=?, chi_k=? WHERE id=?", nguoi, luc, chi.env_k, id);
      ghiHoan({ma_tra, buoc: 'hoan_chi', nguoi, env: chi.env, tep: chi.tep, id});
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  bgBaoNhom(`↩️ Khách ${htBao(ma, baoCua(body.bao).ten)}${body.khach_cu === true ? ' (khách cũ trước app, lễ tân nhập tay)' : ''} HOÀN TIỀN. ${bao} nhận tin từ khách, lễ tân ${nguoi} lên phiếu lúc ${gioPhutVN(luc)}. ${daHoan ? 'Đã hoàn, có bill.' : 'Chưa hoàn, hoàn xong lễ tân tích Đã hoàn và gửi bill.'}`);
  return {ok: true, id, trang_thai: daHoan ? 'da_hoan' : 'cho_chi'};
});
// Chi tiền hoàn (đã duyệt): bắt buộc bill. Lễ tân/tư vấn trên link, hoặc anh/quản lý trong app
function chiHoan({id, nguoi, env, env_k, tep, user}) {
  const x = q1('SELECT * FROM bg_hoan WHERE id=?', Number(id));
  if (!x) throw new Loi(404, 'Không thấy yêu cầu hoàn tiền này');
  if (!['cho_chi', 'cho_duyet'].includes(x.trang_thai)) throw new Loi(409, `Phiếu hoàn này đã ${HOAN_TT[x.trang_thai]}`);
  db.exec('BEGIN');
  try {
    run("UPDATE bg_hoan SET trang_thai='da_hoan', chi_nguoi=?, chi_luc=?, chi_k=? WHERE id=?", nguoi, now(), env_k, x.id);
    ghiHoan({ma_tra: x.ma_tra, buoc: 'hoan_chi', nguoi, env, tep, id: x.id, ...(user ? {user} : {})});
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return x;
}
R('POST', '/api/bg/:token/hoan/chi', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'le_tan' || !k) throw new Loi(403, 'Chỉ lễ tân bấm đã hoàn trên link');
  demGui(req);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người chi');
  const tep = tepBill(body.tep, true);
  chiHoan({id: body.id, nguoi, env: kiemEnv(body.env), env_k: kiemEnvK(body.env_k, k.kid), tep});
  return {ok: true};
});
R('POST', '/api/bg-ql/hoan/chi', ({req, body}) => {
  const p = XEM(req), k = bgKhoa();
  if (!k) throw new Loi(409, 'Chưa bật khoá bàn giao');
  const tep = tepBill(body.tep, true);
  chiHoan({id: body.id, nguoi: p.u.ten_hien || p.u.username || 'Quản lý', env: kiemEnv(body.env), env_k: kiemEnvK(body.env_k, k.kid), tep, user: p.u.id});
  audit(req, p.u.id, 'bg_hoan_chi', String(body.id));
  return {ok: true};
});
// Quản lý (chủ + quản lý): link, khoá, mẫu, danh sách trong ngày
R('GET', '/api/bg-ql', ({req, url}) => {
  XEM(req);
  const ngay = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('ngay') || '') ? url.searchParams.get('ngay') : ngayLam();
  // mặc định hôm nay: từ 19h gộp cả khách tele vừa bàn giao (tính cho ngày mai)
  const ngayDs = url.searchParams.get('ngay') ? [ngay] : [...new Set([ngay, ngayTele()])];
  const k = bgKhoa();
  return {ngay, khoa: k, kt_k_kid: pjs(keyGet('priv_kt_k'))?.kid || null, co_kt: !!keyGet('pub_kt'), ns_k_kid: pjs(keyGet('priv_ns_k'))?.kid || null, co_ns: !!keyGet('pub_ns'), mau: bgMau(), dv_dm: dvDm(), nhan_su: nsDay(), nhom: nhomBot(), nhom_lt: keyGet('bg_nhom_lt') || '', nhom_tele: keyGet('bg_nhom_tele') || '', nhom_bmcm: nhomBmcm(),
    goi_y: JSON.parse(keyGet('bg_goi_y') || '{}'), link: q('SELECT token,ten,vai,nguoi,thu_hoi,tao_luc,luot,gui_cuoi,tg_id IS NOT NULL tg,tg_ten,tg_pub,tg_kenv,tg_luc,tg_may,tg_kid,COALESCE(lead,0) lead,team,COALESCE(ctv,0) ctv,c2c IS NOT NULL c2c,EXISTS(SELECT 1 FROM users u WHERE u.role=\'cskh\' AND u.active=1 AND u.bg_token=bg_link.token) tk FROM bg_link ORDER BY thu_hoi, vai DESC, tao_luc DESC').map(({tg_kenv, tg_luc, tg_may, ...l}) => { const m = tgMayDs({tg_pub: l.tg_pub, tg_kenv, tg_kid: l.tg_kid, tg_luc, tg_may}); return {...l, tg_pubs: m.map(x => x.pub), tg_cu: m.map((x, i) => x.kid === l.tg_kid && x.kid ? -1 : i).filter(i => i >= 0)}; }),
    ds: q('SELECT p.id,p.nguoi,p.buoc,p.muc,p.cha_id,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,l.vai link_vai,p.thu_sau,p.da_thu_luc,p.da_thu_nguoi,p.con_no,p.hen_thu,p.co_bill,p.luc,p.env_k,p.dv_k,p.tk_loai,l.ten link_ten FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token WHERE p.ngay IN (' + ngayDs.map(() => '?').join(',') + ') ORDER BY p.luc', ...ngayDs)
      .map(r => { let e = null; try { e = JSON.parse(r.env_k); } catch {} return {...r, env_k: e}; }),
    // phiếu công điều dưỡng (PTV, phụ mổ, chạy ngoài...) lưu ở kho_phieu: gửi kèm để tab Bàn giao hiện dưới từng khách (chủ 28/12)
    cong: q(`SELECT so,luc,ngay,ma_kh,dich_vu,gio_vao,gio_ra,cong,nguoi_ban,nguoi_lap FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND ngay IN (${ngayDs.map(() => '?').join(',')}) ORDER BY luc`, ...ngayDs)
      .map(r => { let c = []; try { c = JSON.parse(r.cong || '[]'); } catch {} return {...r, cong: c}; }),
    cho_thu: bgChoThu(undefined, 'all'), hoan: bgHoanDs(), phieu_ky: phieuKy(), bo_sung: kyCanBoSung(null),
    tg_bat: !!tgmDoc()?.token, tg_cho: q('SELECT c.tg_id,c.ten_tg,c.username,c.ten_khai,c.vai_khai,c.pub,c.luc,(SELECT token FROM bg_link b WHERE b.tg_id=c.tg_id AND b.thu_hoi=0) gan_token FROM tg_cho c ORDER BY c.luc DESC')};
});
R('POST', '/api/bg-ql/dv-dm', ({req, body}) => {
  const p = XEM(req);
  if (!Array.isArray(body.ds) || !body.ds.length || body.ds.length > 30) throw new Loi(400, 'Danh mục cần 1 đến 30 nhóm');
  const ten = new Set();
  const ds = body.ds.map(g => {
    const nhom = str(g?.nhom, 60)?.trim(); if (!nhom) throw new Loi(400, 'Nhóm thiếu tên');
    const mon = [...new Set((Array.isArray(g.ds) ? g.ds : []).map(x => str(x, 80)?.trim()).filter(Boolean))].slice(0, 80);
    if (!mon.length) throw new Loi(400, `Nhóm "${nhom}" chưa có dịch vụ nào`);
    for (const m of mon) { const k = khongDauKho(m); if (ten.has(k)) throw new Loi(400, `Dịch vụ "${m}" bị trùng giữa các nhóm`); ten.add(k); }
    return {nhom, ds: mon};
  });
  keySet('dv_dm', JSON.stringify(ds));
  audit(req, p.u.id, 'dv_dm', '');
  return {dv_dm: ds};
});
R('POST', '/api/bg-ql/khoa', ({req, body}) => {
  const p = XEM(req);
  const env = kiemEnv(body.env), kid = crypto.randomBytes(6).toString('base64url');
  keySet('bg_khoa', JSON.stringify({kid, env: JSON.parse(env), luc: now()}));
  audit(req, p.u.id, 'bg_khoa', kid);
  return {kid};
});
// Khoá gọi: cặp khoá riêng để CSKH bấm gọi/Zalo mà không hiện số. Khoá bí mật niêm phong cho chủ, chủ bọc cho từng tài khoản CSKH.
R('GET', '/api/bg-ql/goi', ({req}) => { XEM(req); const p = keyGet('pub_goi'), e = keyGet('priv_goi_env');
  return {pub: p ? JSON.parse(p) : null, priv_env: e ? JSON.parse(e) : null}; });
R('POST', '/api/bg-ql/goi', ({req, body}) => {
  const p = CHU(req);
  if (keyGet('pub_goi')) throw new Loi(409, 'Đã có khoá gọi');
  if (!body.pub?.n || !body.priv_env?.keys?.chu) throw new Loi(400, 'Thiếu khoá');
  keySet('pub_goi', JSON.stringify(body.pub)); keySet('priv_goi_env', JSON.stringify(body.priv_env));
  audit(req, p.u.id, 'tao_khoa_goi', ''); return {ok: true};
});
// ---------- Kế toán đối chiếu ----------
// Khoá kt: cặp khoá riêng, bí mật niêm phong cho chủ; tài khoản kế toán nhận bản bọc (khoá K bàn giao + khoá kt).
// Kế toán đọc phiếu bàn giao (bản K, đã bỏ SĐT) và ảnh bill (bản niêm phong cho kt). Không có khoá chủ: không xem ảnh lâm sàng, ghi âm, SĐT.
const kiemEnvKt = e => { const t = JSON.stringify(e); if (!e || typeof e !== 'object' || typeof e.iv !== 'string' || typeof e.ct !== 'string' || !e.keys?.kt || Object.keys(e.keys).some(k => k !== 'kt' && k !== 'may') || t.length > 12e6) throw new Loi(400, 'Ảnh bill cho kế toán không hợp lệ'); return t; };
function ktBillLuu(phieuId, ds, luc) {
  if (!keyGet('pub_kt') || !Array.isArray(ds)) return;
  for (const e of ds.slice(0, 8)) run('INSERT INTO kt_bill(phieu_id,luc,env) VALUES(?,?,?)', phieuId, luc, kiemEnvKt(e));
}
R('GET', '/api/bg-ql/kt', ({req}) => { XEM(req); const p = keyGet('pub_kt'), e = keyGet('priv_kt_env');
  return {pub: p ? JSON.parse(p) : null, priv_env: e ? JSON.parse(e) : null}; });
R('POST', '/api/bg-ql/kt', ({req, body}) => {
  const p = CHU(req);
  if (keyGet('pub_kt')) throw new Loi(409, 'Đã có khoá kế toán');
  if (!body.pub?.n || !body.priv_env?.keys?.chu) throw new Loi(400, 'Thiếu khoá');
  keySet('pub_kt', JSON.stringify(body.pub)); keySet('priv_kt_env', JSON.stringify(body.priv_env));
  audit(req, p.u.id, 'tao_khoa_kt', ''); return {ok: true};
});
// khoá nhân sự (HCNS) mã bằng khoá bàn giao K, chỉ trả cho link HCNS lúc vào app; máy chủ không đọc được
R('POST', '/api/bg-ql/ns-k', ({req, body}) => {
  const p = CHU(req), k = bgKhoa(), e = body.env;
  if (!k || e?.kid !== k.kid || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.ct.length > 12000) throw new Loi(400, 'Gói khoá không hợp lệ');
  keySet('priv_ns_k', JSON.stringify({kid: e.kid, iv: e.iv, ct: e.ct})); audit(req, p.u.id, 'ns_khoa_form', k.kid); return {ok: true};
});
// khoá riêng kế toán (mở ảnh bill) mã bằng khoá bàn giao K, chỉ trả cho link kế toán; máy chủ không đọc được
R('POST', '/api/bg-ql/kt-k', ({req, body}) => {
  const p = CHU(req), k = bgKhoa(), e = body.env;
  if (!k || e?.kid !== k.kid || typeof e.iv !== 'string' || typeof e.ct !== 'string' || e.ct.length > 12000) throw new Loi(400, 'Gói khoá không hợp lệ');
  keySet('priv_kt_k', JSON.stringify({kid: e.kid, iv: e.iv, ct: e.ct})); audit(req, p.u.id, 'kt_khoa_form', k.kid); return {ok: true};
});
const KT = req => canDangNhap(req, {roles: ['chu', 'quanly', 'ketoan']});
const ngayHop = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : ngayLam();
const KT_COT = `(SELECT t.env_k FROM bg_phieu t WHERE t.buoc='le_tan' AND (t.id=COALESCE(p.cha_id,p.id) OR t.cha_id=COALESCE(p.cha_id,p.id)) ORDER BY t.id DESC LIMIT 1) lt_env,` + 'p.ma_tra,p.id,p.nguoi,p.buoc,p.muc,p.cha_id,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,l.vai link_vai,p.ngay,p.thu_sau,p.da_thu_luc,p.da_thu_nguoi,p.da_thu_k,p.con_no,p.hen_thu,p.co_bill,p.luc,p.env_k,p.khong_chot,(SELECT COUNT(*) FROM kt_bill b WHERE b.phieu_id=p.id) so_bill,d.tt dc_tt,d.ly_do dc_ly_do,d.nguoi dc_nguoi,d.luc dc_luc';
// Hồ sơ gốc của phiếu cho kế toán (chủ 28/12): phiếu gửi rời (vd khách hôm qua tư vấn, nay quay lại mua sản phẩm)
// thì tìm hồ sơ gần nhất cùng mã khách trong 90 ngày, để vẫn thấy tên CCCD, tele, lễ tân, tư vấn.
function ktGoc(r) {
  const tra = r.ma_tra; delete r.ma_tra;
  let gid = r.cha_id;
  if (!gid && r.buoc !== 'tele' && !(r.buoc === 'le_tan') && tra) gid = q1("SELECT id FROM bg_phieu WHERE ma_tra=? AND cha_id IS NULL AND id<>? AND buoc IN ('tele','le_tan') AND luc<? AND luc>? ORDER BY luc DESC LIMIT 1", tra, r.id, r.luc, r.luc - 90 * 864e5)?.id;
  if (!gid) return r;
  const g = q1('SELECT id,buoc,nguoi,env_k FROM bg_phieu WHERE id=?', gid);
  if (!g) return r;
  const con = q("SELECT buoc,nguoi,env_k FROM bg_phieu WHERE cha_id=? AND luc<=? ORDER BY luc", gid, r.luc);
  const lt = g.buoc === 'le_tan' ? g : [...con].reverse().find(x => x.buoc === 'le_tan');
  Object.assign(r, {goc_buoc: g.buoc, goc_nguoi: g.nguoi, goc_env: pjs(g.env_k), goc_lt: lt?.nguoi || '', goc_tv: [...new Set(con.filter(x => x.buoc === 'dv').map(x => x.nguoi))].join(', '), goc_roi: r.cha_id ? 0 : 1});
  if (!r.lt_env && lt?.env_k) r.lt_env = pjs(lt.env_k);
  return r;
}
function ktNgay(ngayQ) {
  const ngay = ngayHop(ngayQ), k = bgKhoa();
  // lt_env: phiếu lễ tân của khách, để kế toán thấy họ tên khách theo CCCD mà so tên người chuyển khoản trên bill (chủ 28/12)
  const cot = KT_COT;
  const tu = Date.parse(ngay + 'T00:00:00+07:00') - 5 * 3600e3, den = tu + 864e5;
  const doc = r => ktGoc({...r, env_k: pjs(r.env_k), da_thu_k: pjs(r.da_thu_k), lt_env: pjs(r.lt_env)});
  return {ngay, kid: k?.kid || null,
    ds: q(`SELECT ${cot} FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token LEFT JOIN kt_dc d ON d.phieu_id=p.id WHERE p.ngay=? ORDER BY p.luc`, ngay).map(doc),
    // phiếu ngày trước, thu nợ / xác nhận đã thu trong ngày này
    thu_no: q(`SELECT ${cot} FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token LEFT JOIN kt_dc d ON d.phieu_id=p.id WHERE p.ngay<>? AND p.da_thu_luc>=? AND p.da_thu_luc<? ORDER BY p.da_thu_luc`, ngay, tu, den).map(doc),
    hoan: q("SELECT id,ma_tra,nguoi,luc,ngay,trang_thai,env_k,chi_k FROM bg_hoan WHERE ngay=? OR (chi_luc>=? AND chi_luc<?)", ngay, tu, den).map(r => ({...r, ma_tra: undefined, env_k: pjs(r.env_k), chi_k: pjs(r.chi_k)}))};
}
R('GET', '/api/kt/ngay', ({req, url}) => { KT(req); return ktNgay(url.searchParams.get('ngay')); });
// Tính lương tạm (chủ 28/12): kế toán xem toàn bộ khách đã làm trong tháng + ekip phiếu công, CHỈ tới hết 31/12/2026
const KT_LUONG_HET = Date.parse('2027-01-01T00:00:00+07:00');
function ktThang(thangQ) {
  if (now() >= KT_LUONG_HET) throw new Loi(403, 'Đã hết thời gian xem tạm để tính lương (tới hết 31/12/2026). Nhờ chủ mở lại nếu cần.');
  const thang = /^\d{4}-\d{2}$/.test(thangQ || '') ? thangQ : ngayLam().slice(0, 7), k = bgKhoa();
  const ds = q(`SELECT ${KT_COT} FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token LEFT JOIN kt_dc d ON d.phieu_id=p.id WHERE p.ngay LIKE ? ORDER BY p.luc`, thang + '-%')
    .map(r => ktGoc({...r, env_k: pjs(r.env_k), da_thu_k: pjs(r.da_thu_k), lt_env: pjs(r.lt_env)}));
  const cong = q("SELECT so,ngay,ma_kh,dich_vu,cong,nguoi_lap FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND ngay LIKE ? ORDER BY luc", thang + '-%')
    .map(r => { let c = []; try { c = JSON.parse(r.cong || '[]'); } catch {} return {so: r.so, ngay: r.ngay, ma: chuanMa(r.ma_kh || '') || '', dich_vu: r.dich_vu || '', nguoi_lap: String(r.nguoi_lap || '').replace(/ \(điều dưỡng\)$/, ''),
      cong: (Array.isArray(c) ? c : []).filter(x => x && x.vai && x.nguoi).map(x => [String(x.vai), String(x.nguoi)])}; });
  return {thang, kid: k?.kid || null, het: KT_LUONG_HET, ds, cong};
}
R('GET', '/api/kt/thang', ({req, url}) => { KT(req); return ktThang(url.searchParams.get('thang')); });
// Danh sách công nợ: phiếu tư vấn / điều dưỡng có tiền chưa xác nhận thu đủ (còn nợ hoặc chưa có bill), 1 năm gần nhất
function ktCongNo() {
  const k = bgKhoa();
  return {kid: k?.kid || null, ds: q(`SELECT p.id,p.nguoi,p.luc,p.ngay,p.buoc,p.muc,COALESCE(p.vong,1) vong,COALESCE(p.stt,p.vong,1) stt,p.env_k,p.da_thu_k,p.con_no,p.hen_thu,p.co_bill,p.thu_sau,
      c.env_k cha_env,c.nguoi cha_nguoi,c.buoc cha_buoc,(SELECT t.env_k FROM bg_phieu t WHERE t.buoc='le_tan' AND (t.id=COALESCE(p.cha_id,p.id) OR t.cha_id=COALESCE(p.cha_id,p.id)) ORDER BY t.id DESC LIMIT 1) lt_env,(SELECT COUNT(*) FROM kt_bill b WHERE b.phieu_id=p.id) so_bill
    FROM bg_phieu p LEFT JOIN bg_phieu c ON c.id=p.cha_id WHERE p.buoc IN ('dv','dd') AND p.thu_sau=1 AND p.da_thu_luc IS NULL AND p.luc>? ORDER BY COALESCE(p.hen_thu,p.ngay), p.luc`, now() - 365 * 864e5)
    .map(r => ({...r, env_k: pjs(r.env_k), da_thu_k: pjs(r.da_thu_k), cha_env: pjs(r.cha_env), lt_env: pjs(r.lt_env)}))};
}
R('GET', '/api/kt/cong-no', ({req}) => { KT(req); return ktCongNo(); });
// Đồng bộ số tiền phiếu cũ (trước khi mở riêng số tiền): máy chủ/kế toán giải mã trên máy rồi gửi riêng phần số tiền
const TIEN_THIEU = "tien_luc IS NULL AND (buoc IN ('le_tan','dv') OR (buoc='dd' AND muc IN ('upsale','san_pham')))";
function ktTienThieu() {
  const k = bgKhoa();
  return {kid: k?.kid || null, con: q1(`SELECT COUNT(*) n FROM bg_phieu WHERE ${TIEN_THIEU}`).n,
    ds: q(`SELECT id,buoc,muc,co_bill,env_k,da_thu_k FROM bg_phieu WHERE ${TIEN_THIEU} ORDER BY id DESC LIMIT 200`).map(r => ({...r, env_k: pjs(r.env_k), da_thu_k: pjs(r.da_thu_k)}))};
}
function ktTienDongBo(req, body, ai) {
  const ds = Array.isArray(body.ds) ? body.ds.slice(0, 200) : [];
  let n = 0;
  for (const x of ds) { const r = q1('SELECT id,buoc,muc FROM bg_phieu WHERE id=? AND tien_luc IS NULL', Number(x?.id)); if (r && coTienMo(r.buoc, r.muc) && luuTien(r.id, x.tien || {})) n++; }
  if (n) audit(req, null, 'kt_tien_dong_bo', `${n} phiếu · ${ai}`);
  return {ok: true, n, con: q1(`SELECT COUNT(*) n FROM bg_phieu WHERE ${TIEN_THIEU}`).n};
}
R('GET', '/api/kt/tien-thieu', ({req}) => { KT(req); return ktTienThieu(); });
R('POST', '/api/kt/tien-dong-bo', ({req, body}) => { const p = KT(req); return ktTienDongBo(req, body, p.u.ten_hien || p.u.username); });
const ktBill = id => ({ds: q('SELECT id,luc,env FROM kt_bill WHERE phieu_id=? ORDER BY id', +id).map(r => ({id: r.id, luc: r.luc, env: JSON.parse(r.env)}))});
R('GET', '/api/kt/bill/:id', ({req, params}) => { KT(req); return ktBill(params.id); });
function ktDoiChieu(req, body, uid, nguoi) {
  const tt = ['khop', 'lech'].includes(body.tt) ? body.tt : null, ly = str(body.ly_do, 300)?.trim() || null;
  if (tt === 'lech' && !ly) throw new Loi(400, 'Lệch thì ghi lý do');
  const id = +body.id; if (!q1('SELECT 1 FROM bg_phieu WHERE id=?', id)) throw new Loi(404, 'Không có phiếu này');
  if (!tt) run('DELETE FROM kt_dc WHERE phieu_id=?', id);
  else run('INSERT OR REPLACE INTO kt_dc(phieu_id,tt,ly_do,nguoi,luc) VALUES(?,?,?,?,?)', id, tt, tt === 'khop' ? null : ly, nguoi, now());
  audit(req, uid, 'kt_doi_chieu', `${id} ${tt || 'bo'}${uid ? '' : ' · form ' + nguoi}`);
  ktTraLoi(id, tt, ly, nguoi, body.bao).catch(e => console.log('[bg] không trả lời được tin kế toán', e.message));
  if (tt === 'lech') ktNhacLech(id, ly, nguoi, body.bao);
  return {ok: true, tt, ly_do: tt === 'lech' ? ly : null, nguoi, luc: now()};
}
R('POST', '/api/kt/doi-chieu', ({req, body}) => { const p = KT(req); return ktDoiChieu(req, body, p.u.id, p.u.ten_hien || p.u.username); });
// Form kế toán (link riêng, mở trong Telegram): cùng dữ liệu như tài khoản kế toán
const ktLink = (req, token) => { const l = bgLink(token, req, 'kt'); if (l.vai !== 'ketoan') throw new Loi(403, 'Link này không phải link kế toán'); return l; };
R('GET', '/api/bg/:token/kt/ngay', ({req, url, params}) => { ktLink(req, params.token); return ktNgay(url.searchParams.get('ngay')); });
R('GET', '/api/bg/:token/kt/thang', ({req, url, params}) => { ktLink(req, params.token); return ktThang(url.searchParams.get('thang')); });
R('GET', '/api/bg/:token/kt/cong-no', ({req, params}) => { ktLink(req, params.token); return ktCongNo(); });
R('GET', '/api/bg/:token/kt/tien-thieu', ({req, params}) => { ktLink(req, params.token); return ktTienThieu(); });
R('POST', '/api/bg/:token/kt/tien-dong-bo', ({req, params, body}) => { const l = ktLink(req, params.token); return ktTienDongBo(req, body, 'form ' + (l.nguoi || l.ten)); });
R('GET', '/api/bg/:token/kt/bill/:id', ({req, params}) => { ktLink(req, params.token); return ktBill(params.id); });
R('POST', '/api/bg/:token/kt/doi-chieu', ({req, body, params}) => { const l = ktLink(req, params.token); return ktDoiChieu(req, body, null, l.nguoi || l.ten); });
// Bổ sung SĐT gọi cho khách cũ: trình duyệt chủ mở env, niêm phong SĐT cho khoá gọi
R('GET', '/api/bg-ql/sdt-thieu', ({req}) => {
  XEM(req);
  return {ds: q(`SELECT b.id, r.env FROM bg_phieu b JOIN records r ON r.id=b.record_id WHERE b.sdt_goi IS NULL AND b.cha_id IS NULL AND b.buoc IN ('tele','le_tan') AND b.luc>? ORDER BY b.luc DESC LIMIT 400`, now() - 365 * 864e5)
    .map(r => ({id: r.id, env: JSON.parse(r.env)}))};
});
R('POST', '/api/bg-ql/sdt-goi', ({req, body}) => {
  XEM(req);
  if (!keyGet('pub_goi')) throw new Loi(409, 'Chưa có khoá gọi');
  let n = 0;
  for (const x of (Array.isArray(body.ds) ? body.ds : []).slice(0, 400)) n += run('UPDATE bg_phieu SET sdt_goi=? WHERE id=? AND sdt_goi IS NULL', kiemSdtGoi(x.sdt_goi), +x.id).changes;
  return {ok: true, n};
});
R('POST', '/api/bg-ql/link', ({req, body}) => {
  const p = XEM(req);
  // CTV = bộ phận riêng nhưng chỉ làm tele: lưu link tele + cờ ctv để mọi luồng tele dùng chung
  const vaiChon = BG_VAI.includes(body.vai) ? body.vai : 'tele', ctv = vaiChon === 'ctv' ? 1 : 0, vai = ctv ? 'tele' : vaiChon;
  if (vai === 'cskh') throw new Loi(400, 'CSKH dùng tài khoản riêng: tạo ở tab Người dùng, vai trò CSKH');
  if (vai === 'ceo' && p.u.role !== 'chu') throw new Loi(403, 'Chỉ tài khoản chủ tạo được link CEO');
  // ds: mỗi tên 1 link riêng, tên khoá cứng theo link (nhân viên không gõ tên được)
  if (Array.isArray(body.ds)) {
    const co = new Set(q('SELECT nguoi FROM bg_link WHERE thu_hoi=0 AND vai=? AND nguoi IS NOT NULL', vai).map(r => r.nguoi.toLowerCase()));
    const tao = [], bo = [];
    for (const x of body.ds.slice(0, 100)) {
      const ten = str(x, 60)?.trim().replace(/\s+/g, ' ');
      if (!ten || ten.length < 2) continue;
      if (co.has(ten.toLowerCase())) { bo.push(ten); continue; }
      co.add(ten.toLowerCase());
      const token = crypto.randomBytes(24).toString('base64url');
      run('INSERT INTO bg_link(token,ten,vai,tao_luc,nguoi,ctv) VALUES(?,?,?,?,?,?)', token, ten, vai, now(), ten, ctv);
      tao.push(token);
    }
    if (!tao.length && !bo.length) throw new Loi(400, 'Ghi ít nhất 1 tên, mỗi dòng 1 người');
    audit(req, p.u.id, 'bg_link_tao', `${vaiChon} · ${tao.length} link riêng`);
    return {tao: tao.length, bo, tokens: tao};
  }
  const ten = str(body.ten, 60)?.trim(); if (!ten) throw new Loi(400, 'Đặt tên link (vd Tele Team 1, Tư vấn Lan)');
  const token = crypto.randomBytes(24).toString('base64url');
  run('INSERT INTO bg_link(token,ten,vai,tao_luc,ctv) VALUES(?,?,?,?,?)', token, ten, vai, now(), ctv);
  audit(req, p.u.id, 'bg_link_tao', `${vaiChon} · ${ten}`);
  return {token};
});
R('POST', '/api/bg-ql/nhom-bmcm', ({req, body}) => {
  const p = XEM(req);
  const nhom = String(body.nhom_tg || '').trim();
  if (nhom && !/^-?\d{5,20}$/.test(nhom)) throw new Loi(400, 'Id nhóm không hợp lệ');
  keySet('bg_nhom_bmcm', nhom);
  audit(req, p.u.id, 'bg_nhom_bmcm', nhom);
  return {ok: true};
});
R('POST', '/api/bg-ql/nhom-tele', ({req, body}) => {
  const p = XEM(req);
  const nhom = String(body.nhom_tg || '').trim();
  if (nhom && !/^-?\d{5,20}$/.test(nhom)) throw new Loi(400, 'Id nhóm không hợp lệ');
  keySet('bg_nhom_tele', nhom);
  audit(req, p.u.id, 'bg_nhom_tele', nhom);
  return {ok: true};
});
// Tele gửi phiếu: bot báo nhóm BG Telesale mã KH - tên - dịch vụ - giờ đến (chủ yêu cầu 24/12). Chỉ chuyển tiếp, KHÔNG lưu bản rõ
function bgBaoTele(x) {
  const nhom = keyGet('bg_nhom_tele');
  if (!nhom || !botGoi) return;
  const bao = x.bao && typeof x.bao === 'object' ? x.bao : {}, s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const ten = s(bao.ten, 60), dv = s(bao.dv, 120), gio = s(bao.gio, 10), nh = /^\d{4}-\d{2}-\d{2}$/.test(bao.ngay || '') ? bao.ngay : x.ngay, ngay = nh ? nh.split('-').reverse().slice(0, 2).join('/') : '';
  const xe = s(bao.xe, 40), xeTin = /cong ty|khach/.test(khongDauKho(xe)) ? ` Tiền xe: ${xe}.` : '';
  const text = !x.bao ? tinNgan('📋', x.ma, '', 'Tele bàn giao (form tele bản cũ, tắt hẳn rồi mở lại)') : tinNgan('📋', x.ma, ten, `Tele ${tenBao(x.nguoi)} đã bàn giao khách, hẹn đến${gio ? ' ' + gio : ''}${ngay ? ' ngày ' + ngay : ''}, mời lễ tân đón khách.${xeTin}`);
  const mt = x.ma ? hmac('ma:' + x.ma) : '';
  if (mt && nh) run('INSERT INTO bg_hen_ngay(ma_tra,ngay) VALUES(?,?) ON CONFLICT(ma_tra) DO UPDATE SET ngay=excluded.ngay', mt, nh);
  if (mt) run('DELETE FROM bg_hen_bao WHERE ma_tra=?', mt);
  if (mt && nh && nh > congNgayBg(ngayVN(), 1)) {
    const gui = Date.parse(congNgayBg(nh, -1) + 'T20:00:00+07:00');
    run('INSERT INTO bg_hen_bao(ma_tra,gui_luc,enc) VALUES(?,?,?)', mt, gui, maHoaMay(JSON.stringify({chat: nhom, text})));
    return {hoan: gui};
  }
  botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[bg] không báo được nhóm tele', e.message));
}
const congNgayBg = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const KHOA_MAY = crypto.createHash('sha256').update('hen-bao:' + hmac('khoa-may-hen-bao')).digest();
function maHoaMay(t) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KHOA_MAY, iv); const d = Buffer.concat([c.update(t, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64'); }
function giaiMay(b) { const x = Buffer.from(b, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', KHOA_MAY, x.subarray(0, 12)); c.setAuthTag(x.subarray(12, 28)); return Buffer.concat([c.update(x.subarray(28)), c.final()]).toString('utf8'); }
// tới 20h tối hôm trước ngày hẹn: gửi tin bàn giao đã hoãn (khách bị xoá phiếu hoặc đã báo hủy thì bỏ)
async function guiHenBao() {
  if (!botGoi) return;
  for (const r of q('SELECT ma_tra,gui_luc,enc FROM bg_hen_bao WHERE gui_luc<=?', now())) {
    run('DELETE FROM bg_hen_bao WHERE ma_tra=?', r.ma_tra);
    if (!q1("SELECT 1 FROM bg_phieu WHERE ma_tra=? AND buoc='tele'", r.ma_tra)) continue;
    try { const {chat, text} = JSON.parse(giaiMay(r.enc)); await botGoi('sendMessage', {chat_id: chat, text}); }
    catch (e) { console.log('[bg] gửi tin hẹn xa lỗi', e.message); }
  }
}
setInterval(() => guiHenBao().catch(e => console.log('[bg] tin hẹn xa lỗi', e.message)), 60e3).unref?.();
R('POST', '/api/bg-ql/nhom-lt', ({req, body}) => {
  const p = XEM(req);
  const nhom = String(body.nhom_tg || '').trim();
  if (nhom && !/^-?\d{5,20}$/.test(nhom)) throw new Loi(400, 'Id nhóm không hợp lệ');
  keySet('bg_nhom_lt', nhom);
  audit(req, p.u.id, 'bg_nhom_lt', nhom);
  return {ok: true};
});
// Lễ tân gửi xong: bot báo vào nhóm đã chọn để tư vấn biết khách đã tới. Chỉ mã KH + tên nhân sự, không có tên/SĐT khách
// vị trí khách lúc gửi form (chủ 27/12): "Quầy" -> "ở quầy", "301" -> "ở phòng 301"
function oViTri(v) {
  const t = String(tenBao(v) || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!t) return '';
  if (/^\d+[a-z]?$/i.test(t)) return ' ở phòng ' + t;
  return ' ở ' + t.charAt(0).toLowerCase() + t.slice(1);
}
function tinLeTan(x) {
  return tinNgan('🛎', x.ma, x.ten, `Lễ tân ${tenBao(x.nguoi)} đã hoàn tất thủ tục đón khách, mời tư vấn tiếp nhận khách${x.vt || ''}.`);
}
const MA_TRONG_TIN = /\b(?:KH[A-Z]{0,3}\d{2,9}|CTV\d{3,8}|TR\d{2,7})\b/gi;
// mọi tin bot gửi vào nhóm đều lưu số hiệu (ma_tra '' khi tin không có mã khách)
function ghiTinBot(chat, msg, text) {
  if (!/^-/.test(String(chat))) return; // chỉ tin trong nhóm
  const ds = new Set((String(text || '').match(MA_TRONG_TIN) || []).map(chuanMaBg));
  if (!ds.size) ds.add('');
  for (const ma of ds) run('INSERT OR IGNORE INTO bg_tin(chat,msg,ma_tra,luc) VALUES(?,?,?,?)', String(chat), +msg, ma ? hmac('ma:' + ma) : '', now());
}
async function xoaCacTin(ds) {
  let xoa = 0, loi = 0;
  const theoNhom = new Map(); for (const t of ds) { if (!theoNhom.has(t.chat)) theoNhom.set(t.chat, new Set()); theoNhom.get(t.chat).add(+t.msg); }
  for (const [chat, set] of theoNhom) {
    const ids = [...set];
    for (let i = 0; i < ids.length; i += 100) {
      const lo = ids.slice(i, i + 100);
      try { await botGoi('deleteMessages', {chat_id: chat, message_ids: lo}); xoa += lo.length; }
      catch { for (const m of lo) { try { await botGoi('deleteMessage', {chat_id: chat, message_id: m}); xoa++; } catch { loi++; } } }
    }
  }
  return {xoa, loi};
}
async function xoaTinBot(ma_tra) {
  const ds = q('SELECT DISTINCT chat, msg FROM bg_tin WHERE ma_tra=? AND luc>?', ma_tra, now() - 47.5 * 3600e3);
  const kq = await xoaCacTin(ds);
  const msgs = ds.map(t => t.chat + ':' + t.msg);
  run('DELETE FROM bg_tin WHERE ma_tra=?', ma_tra);
  for (const k of msgs) { const [c, m] = k.split(':'); run('DELETE FROM bg_tin WHERE chat=? AND msg=?', c, +m); }
  return kq;
}
// Chủ 27/12: tin bot trong nhóm chỉ giữ trong ngày, qua 0h xoá hết tin của ngày hôm trước
async function donTinBotHomTruoc() {
  if (!botGoi || ENV.BOT_GIU_TIN === '1') return;
  const homNay = ngayVN(); if (keyGet('bot_don_tin') === homNay) return;
  const dau = Date.parse(homNay + 'T00:00:00+07:00');
  keySet('bot_don_tin', homNay);
  // chủ 27/12: tin bàn giao khách hẹn từ hôm nay trở đi (tele gửi tối hôm trước cho ngày mai) thì giữ lại, qua hết ngày hẹn mới xoá
  const giu = new Set(q("SELECT DISTINCT ma_tra FROM bg_phieu WHERE buoc='tele' AND ngay>=?", homNay).map(r => r.ma_tra));
  for (const r of q('SELECT ma_tra FROM bg_hen_ngay WHERE ngay>=?', homNay)) giu.add(r.ma_tra);
  run('DELETE FROM bg_hen_ngay WHERE ngay<?', congNgayBg(homNay, -3));
  const theoTin = new Map();
  for (const t of q('SELECT chat, msg, ma_tra FROM bg_tin WHERE luc<?', dau)) { const k = t.chat + ':' + t.msg; if (!theoTin.has(k)) theoTin.set(k, {chat: t.chat, msg: t.msg, giu: false}); if (t.ma_tra && giu.has(t.ma_tra)) theoTin.get(k).giu = true; }
  const ds = [...theoTin.values()].filter(t => !t.giu);
  const kq = ds.length ? await xoaCacTin(ds) : {xoa: 0, loi: 0};
  for (const t of ds) run('DELETE FROM bg_tin WHERE chat=? AND msg=?', t.chat, t.msg);
  if (ds.length || theoTin.size) console.log('[bot] dọn tin nhóm hôm trước: xoá', kq.xoa, 'lỗi', kq.loi, 'giữ (khách hẹn từ hôm nay)', theoTin.size - ds.length);
}
setInterval(() => donTinBotHomTruoc().catch(e => console.log('[bot] dọn tin lỗi', e.message)), 5 * 60e3).unref?.();
// xoá hẳn các phiếu bàn giao + dữ liệu đi kèm; mã nào không còn phiếu thì bỏ luôn khách khỏi danh sách CSKH
function xoaPhieuBg(ids, mts) {
  const dau = ids.map(() => '?').join(',');
  db.exec('BEGIN');
  try {
    if (ids.length) {
      const ky = q(`SELECT id FROM bg_ky WHERE goc_id IN (${dau}) OR phieu_id IN (${dau})`, ...ids, ...ids).map(r => r.id);
      if (ky.length) run(`DELETE FROM bg_ky_cv WHERE ky_id IN (${ky.map(() => '?').join(',')})`, ...ky);
      run(`DELETE FROM bg_ky_k WHERE goc_id IN (${dau})`, ...ids);
      run(`DELETE FROM bg_gt_k WHERE goc_id IN (${dau}) OR phieu_id IN (${dau})`, ...ids, ...ids);
      run(`DELETE FROM bg_ga_k WHERE goc_id IN (${dau}) OR phieu_id IN (${dau})`, ...ids, ...ids);
      run(`DELETE FROM bg_ky WHERE goc_id IN (${dau}) OR phieu_id IN (${dau})`, ...ids, ...ids);
      run(`DELETE FROM bg_ht WHERE goc_id IN (${dau})`, ...ids);
      run(`DELETE FROM kt_bill WHERE phieu_id IN (${dau})`, ...ids);
      run(`DELETE FROM kt_dc WHERE phieu_id IN (${dau})`, ...ids);
      run(`DELETE FROM kho_dong WHERE khoa IN (${dau})`, ...ids.map(i => 'dd:' + i));
      run(`DELETE FROM bg_phieu WHERE id IN (${dau})`, ...ids);
    }
    for (const mt of mts) if (!q1('SELECT 1 FROM bg_phieu WHERE ma_tra=?', mt)) run('DELETE FROM cs_nhan WHERE ma_tra=?', mt);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
// Chủ 27/12 "xoá toàn bộ dữ liệu có chữ test": nội dung phiếu mã hoá nên trình duyệt chủ giải mã và lọc, máy chủ chỉ trả phiếu và xoá theo id
R('GET', '/api/chu/bg-quet', ({req}) => { CHU(req); const k = bgKhoa();
  return {kid: k?.kid || null, ds: q('SELECT id, buoc, nguoi, ngay, cha_id, ma_tra, env_k FROM bg_phieu WHERE luc>? ORDER BY id', now() - 90 * 864e5).map(x => ({...x, env_k: pjs(x.env_k)}))}; });
R('POST', '/api/chu/bg-xoa-phieu', async ({req, body}) => {
  const u = CHU(req);
  if (body.xac_nhan !== 'XOA') throw new Loi(400, 'Thiếu xác nhận xoá');
  let ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(Number).filter(Number.isInteger))].slice(0, 500);
  // kèm phiếu con (lễ tân, tư vấn, điều dưỡng làm tiếp trên phiếu test)
  for (let them = ids; them.length;) { const moi = q(`SELECT id FROM bg_phieu WHERE cha_id IN (${them.map(() => '?').join(',')})`, ...them).map(r => r.id).filter(i => !ids.includes(i)); ids = ids.concat(moi); them = moi; }
  const ds = ids.length ? q(`SELECT id, ma_tra FROM bg_phieu WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) : [];
  if (!ds.length) throw new Loi(404, 'Không còn phiếu nào để xoá');
  const mts = [...new Set(ds.map(x => x.ma_tra))];
  xoaPhieuBg(ds.map(x => x.id), mts);
  let tx = 0, tl = 0;
  if (botGoi) for (const mt of mts) if (!q1('SELECT 1 FROM bg_phieu WHERE ma_tra=?', mt)) { const t = await xoaTinBot(mt); tx += t.xoa; tl += t.loi; }
  audit(req, u.id, 'bg_xoa_test', `phieu=${ds.length} ma=${mts.length} tin=${tx}`);
  return {ok: true, phieu: ds.length, ma: mts.length, tin_xoa: tx, tin_loi: tl};
});
// Chủ xoá khách test (27/12): xoá mọi phiếu bàn giao của mã + dữ liệu đi kèm + tin bot trong nhóm. Xem trước rồi mới xoá.
function phieuCuaMa(ma_tra) { return q('SELECT id, buoc, nguoi, luc FROM bg_phieu WHERE ma_tra=? ORDER BY id', ma_tra); }
R('POST', '/api/chu/bg-xoa-khach', async ({req, body}) => {
  const u = CHU(req), ma = kiemMaBg(body.ma || ''), mt = hmac('ma:' + ma), ds = phieuCuaMa(mt);
  const tin = q1('SELECT COUNT(DISTINCT chat||\':\'||msg) n FROM bg_tin WHERE ma_tra=? AND luc>?', mt, now() - 47.5 * 3600e3).n;
  if (!body.xac_nhan) return {ma, phieu: ds.length, buoc: [...new Set(ds.map(x => x.buoc))], tin};
  if (chuanMaBg(body.xac_nhan) !== ma) throw new Loi(400, 'Gõ lại đúng mã khách để xác nhận xoá');
  const ids = ds.map(x => x.id);
  xoaPhieuBg(ids, [mt]);
  const t = botGoi ? await xoaTinBot(mt) : {xoa: 0, loi: 0};
  audit(req, u.id, 'bg_xoa_khach', `${ma} phieu=${ids.length} tin=${t.xoa}`);
  return {ok: true, ma, phieu: ids.length, tin_xoa: t.xoa, tin_loi: t.loi};
});
// Tin bot báo nhóm: chỉ mã KH - tên - trạng thái (chủ chốt 24/12)
// Mỗi khách một chấm màu cố định (theo số mã) để tin bot trong nhóm dễ phân biệt
const MAU_KH = ['🔴', '🟢', '🔵', '🟡', '🟣', '🟠', '🟤', '⚫', '🟥', '🟩', '🟦', '🟨', '🟪', '🟧', '🟫', '⬛'];
function mauKh(ma) {
  const m = String(ma || '').toUpperCase().trim(); if (!m) return '';
  const so = (m.match(/\d+/g) || []).join('');
  let n = so ? Number(so.slice(-9)) : 0;
  if (!so) for (const c of m) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  n += [...m.replace(/\d+/g, '')].reduce((t, c) => t + c.charCodeAt(0), 0);
  return MAU_KH[n % MAU_KH.length];
}
// chủ 27/12: tư vấn chốt nhưng CHƯA THU TIỀN (thanh toán sau) thì điều dưỡng chưa tiếp nhận / gửi phiếu được.
// Bot báo nhóm BMCM + nhắn riêng tư vấn thu tiền (mỗi 3 phút tối đa 1 lần cho mỗi phiếu). Thu xong (xác nhận đã thu kèm bill) là mở.
const nhacThuLuc = new Map();
function phieuChuaThu(ma_tra) {
  return ma_tra ? q1("SELECT id,nguoi,token,luc FROM bg_phieu WHERE buoc='dv' AND ma_tra=? AND thu_sau=1 AND da_thu_luc IS NULL AND COALESCE(co_bill,0)=0 AND COALESCE(thu_du,0)=0 AND luc>? ORDER BY luc DESC LIMIT 1", ma_tra, now() - 2 * 864e5) : null;
}
function chanChuaThu(ma_tra, ma, ten) {
  const p = phieuChuaThu(ma_tra); if (!p) return;
  const gio = gioPhutVN(p.luc), tv = tenBao(p.nguoi);
  if (now() - (nhacThuLuc.get(p.id) || 0) > 3 * 60e3) {
    nhacThuLuc.set(p.id, now());
    const cau = `Khách CHƯA THU TIỀN (tư vấn ${tv} chốt lúc ${gio}, thanh toán sau). Tư vấn ${tv} thu tiền và xác nhận đã thu trên form, điều dưỡng mới tiếp nhận được.`;
    bgBaoBmcm(ma ? tinNgan('⚠️', ma, ten, cau) : '⚠️ ' + cau);
    const lk = q1('SELECT vai,nguoi FROM bg_link WHERE token=?', p.token);
    if (lk?.nguoi) nhacRieng(lk.vai, lk.nguoi, `⚠️ ${ma || 'Khách'}${ten ? ' - ' + tenBao(ten) : ''} chưa thu tiền. Thu tiền rồi bấm xác nhận đã thu (kèm ảnh bill) trên form để điều dưỡng làm tiếp.`);
  }
  throw new Loi(409, `${ma || 'Khách này'} chưa thu tiền: tư vấn ${p.nguoi} chốt lúc ${gio}, chọn thanh toán sau. Tư vấn thu tiền xong điều dưỡng mới tiếp nhận được. Bot đã nhắc ${p.nguoi}.`);
}
// chủ 28/12: mọi tin nhóm của 1 khách dùng chung 1 tên = tên lễ tân nhập theo CCCD (phiếu lễ tân gần nhất, 90 ngày); chưa có thì dùng tên form gửi
function tenLtCua(ma) {
  try {
    const m = chuanMaBg(ma); if (!m) return '';
    const r = q1("SELECT bao_k FROM bg_phieu WHERE ma_tra=? AND buoc='le_tan' AND bao_k IS NOT NULL AND luc>? ORDER BY id DESC LIMIT 1", hmac('ma:' + m), now() - 90 * 864e5);
    if (!r) return '';
    const x = giaiMay(r.bao_k), i = x.indexOf(' - ');
    return i >= 0 ? x.slice(i + 3).trim() : '';
  } catch { return ''; }
}
// chủ 28/12: khách CTV (mã TR / KHTR..., tức mọi mã không phải KH + số) báo kết quả tư vấn vào nhóm "Khách hàng Legacy - Đại Nam".
// Chỉ báo tổng tiền; có tổng mới thì xoá tin cũ, gửi tin tổng mới. Fail thì ghi lý do.
const laMaCtv = ma => !!ma && !/^KH\d+$/.test(String(ma));
function nhomLegacy() { const v = keyGet('bg_nhom_legacy'); if (v) return v; return nhomBot().find(n => /khách\s*hàng\s*legacy/i.test(n.ten))?.id || ''; }
function baoLegacy(pid, gocId, ma, ten, moi) {
  if (!laMaCtv(ma) || !pid || !gocId) return null;
  let cu = null; const r0 = q1('SELECT k FROM bg_legacy WHERE phieu_id=?', pid); if (r0) try { cu = JSON.parse(giaiMay(r0.k)); } catch {}
  const x = {...(cu || {}), ...Object.fromEntries(Object.entries(moi).filter(([, v]) => v !== undefined && v !== ''))};
  x.tong = Math.max(0, Math.min(1e11, Math.round(Number(x.tong) || 0)));
  run('INSERT OR REPLACE INTO bg_legacy(phieu_id,goc_id,k) VALUES(?,?,?)', pid, gocId, maHoaMay(JSON.stringify(x)));
  const ds = q('SELECT k FROM bg_legacy WHERE goc_id=? ORDER BY phieu_id', gocId).map(r => { try { return JSON.parse(giaiMay(r.k)); } catch { return null; } }).filter(Boolean);
  if (!ds.length) return null;
  const chot = ds.filter(d => d.kq === 'chot'), tong = chot.reduce((t, d) => t + (d.tong || 0), 0), cuoi = ds[ds.length - 1];
  const tv = [...new Set(ds.map(d => tenBao(d.nguoi)).filter(Boolean))].join(', ');
  let icon, tt;
  if (chot.length) { icon = '✅'; tt = `Tư vấn ${tv} CHỐT. Tổng tiền: ${tong.toLocaleString('vi-VN')} đ.`; }
  else if (cuoi.kq === 'fail') { icon = '❌'; tt = `Tư vấn ${tv} báo KHÔNG CHỐT (fail). Lý do: ${cuoi.ly || '(tư vấn chưa ghi)'}`; }
  else { icon = '🩺'; tt = `Tư vấn ${tv} báo HẸN LẠI.${cuoi.ly ? ' Ghi chú: ' + cuoi.ly : ''}`; }
  const text = tinNgan(icon, ma, ten, tt), trang = hmac('legacy:' + text);
  const nhom = nhomLegacy(), tin = q1('SELECT chat,msg,trang FROM bg_legacy_tin WHERE goc_id=?', gocId);
  if (tin?.trang === trang || !nhom || !botGoi) return false;
  if (tin?.msg) botGoi('deleteMessage', {chat_id: tin.chat, message_id: tin.msg}).catch(() => {});
  run('INSERT OR REPLACE INTO bg_legacy_tin(goc_id,chat,msg,trang,luc) VALUES(?,?,NULL,?,?)', gocId, String(nhom), trang, now());
  botGoi('sendMessage', {chat_id: nhom, text}).then(m => { if (m?.message_id) run('UPDATE bg_legacy_tin SET msg=? WHERE goc_id=? AND trang=?', +m.message_id, gocId, trang); })
    .catch(e => console.log('[bg] không báo được nhóm Legacy', e.message));
  return true;
}
const kqLegacy = kq => /không chốt|fail/i.test(kq || '') ? 'fail' : /hẹn lại/i.test(kq || '') ? 'hen' : 'chot';
function tinNgan(icon, ma, ten, tt) { ten = tenLtCua(ma) || tenBao(ten); const mau = mauKh(ma); return `${mau ? mau + ' ' : ''}${ma} - ${ten || '(chưa ghi tên)'}\n${icon} ${tt}`; }
// Tin bắt đầu bằng chấm màu khách: in đậm dòng đầu (mã - tên) bằng entities, khỏi phải escape HTML
const VAI_TEN = /(Tele|tele|Lễ tân|lễ tân|Tư vấn|tư vấn|Điều dưỡng|điều dưỡng|CSKH|Kế toán|kế toán|Bác sĩ|bác sĩ) (\p{Lu}[^\s,.()]*(?: (?!(?:đã|gọi|báo|làm|lưu|CHƯA|chưa|vừa|xuất|giao|nhận|hoàn|thu|sửa|bàn|đón|chốt|ở|và)(?:[\s,.()]|$))[^\s,.()]+)*)/gu;
// nhac: [{id, ten}] -> gắn tag (text_mention) đúng tên người đó trong tin, người được tag nhận thông báo
function ganTag(tham) {
  const ds = tham?.nhac; if (!ds) return tham;
  const {nhac, ...t} = tham; if (typeof t.text !== 'string' || t.parse_mode) return t;
  const en = [...(t.entities || [])];
  for (const n of ds) { const i = n?.id && n.ten ? t.text.lastIndexOf(n.ten) : -1; if (i >= 0 && /^\d{3,20}$/.test(String(n.id))) en.push({type: 'text_mention', offset: i, length: n.ten.length, user: {id: Number(n.id)}}); }
  return {...t, entities: en};
}
function damDongDau(tham) {
  if (tham?.nhac) { const {nhac, ...r} = tham; return ganTag({...damDongDau(r), nhac}); }
  const t = tham?.text; if (typeof t !== 'string' || tham.parse_mode || tham.entities) return tham;
  const mau = MAU_KH.find(m => t.startsWith(m + ' ')), xd = t.indexOf('\n'); if (!mau || xd < 0) return tham;
  const off = mau.length + 1, gach = t.indexOf(' - ', off), en = [];
  if (gach > off && gach < xd) { en.push({type: 'bold', offset: off, length: gach - off}); en.push({type: 'bold', offset: gach + 3, length: xd - gach - 3}, {type: 'italic', offset: gach + 3, length: xd - gach - 3}); }
  else en.push({type: 'bold', offset: off, length: xd - off});
  for (const m of t.slice(xd).matchAll(VAI_TEN)) { const o = xd + m.index + m[1].length + 1; en.push({type: 'bold', offset: o, length: m[2].length}); }
  return {...tham, entities: en};
}
// khách tái khám (gốc là phiếu CSKH, chủ 28/12): mọi tin đón / nhận / nhắc của khách này vào nhóm Tái khám, không vào nhóm Bàn giao
const nhomTk = () => keyGet('bg_nhom_tk') || (NHOM_TAI_KHAM[0] ? '-' + NHOM_TAI_KHAM[0] : '');
const laTaiKham = id => !!(id && q1("SELECT 1 x FROM bg_phieu p JOIN bg_link l ON l.token=p.token WHERE p.id=? AND l.vai='cskh'", id));
const nhomLt = id => laTaiKham(id) ? nhomTk() : keyGet('bg_nhom_lt');
const nhomTv = id => laTaiKham(id) ? nhomTk() : keyGet('bg_nhom_tele');
// tele (hoặc CSKH) đã bàn giao khách: lần theo phiếu cha tới phiếu bước tele
function teleCua(id) {
  for (let i = 0, x = id; x && i < 6; i++) {
    const p = q1('SELECT p.cha_id,p.buoc,p.nguoi,l.vai,l.tg_id FROM bg_phieu p LEFT JOIN bg_link l ON l.token=p.token WHERE p.id=?', x); if (!p) return null;
    if (p.buoc === 'tele') return {ten: tenBao(p.nguoi), tg_id: p.tg_id || null, cskh: p.vai === 'cskh'};
    x = p.cha_id;
  }
  return null;
}
function bgBaoTaiKham(text) {
  const nhom = nhomTk();
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[bg] không báo được nhóm tái khám', e.message));
}
function bgBaoLeTan(x) {
  const nhom = keyGet('bg_nhom_lt');
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text: tinLeTan(x)}).catch(e => console.log('[bg] không báo được lễ tân', e.message));
}
// tele cộng tác viên (chủ 27/12): form có tab Doanh thu của tôi, chỉ tính tiền dịch vụ tư vấn
R('POST', '/api/bg-ql/link/ctv', ({req, body}) => {
  const p = XEM(req);
  const l = q1('SELECT token,vai,ten FROM bg_link WHERE token=? AND thu_hoi=0', String(body.token || ''));
  if (!l) throw new Loi(404, 'Không có link này');
  if (l.vai !== 'tele') throw new Loi(400, 'Chỉ link Tele mới đặt là CTV được');
  const ctv = body.ctv ? 1 : 0;
  run('UPDATE bg_link SET ctv=? WHERE token=?', ctv, l.token);
  audit(req, p.u.id, 'bg_link_ctv', `${l.ten} · ${ctv ? 'bật' : 'tắt'}`);
  return {ok: true};
});
// Doanh thu của tele CTV: khách chính link này bàn giao, kèm phiếu tư vấn vòng 1, 2 (trình duyệt tự giải, chỉ cộng ô Tiền dịch vụ)
R('GET', '/api/bg/:token/ctv-dt', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai !== 'tele' || !l.ctv) throw new Loi(403, 'Link này không xem được doanh thu');
  const sp = new URL(req.url || '/', 'http://x').searchParams, ok = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const den = ok(sp.get('den')) ? sp.get('den') : ngayTele(), tu = ok(sp.get('tu')) ? sp.get('tu') : den.slice(0, 8) + '01';
  if (tu > den || (Date.parse(den) - Date.parse(tu)) > 62 * 86400e3) throw new Loi(400, 'Chọn tối đa 2 tháng');
  const goc = q("SELECT id,ngay,env_k FROM bg_phieu WHERE token=? AND buoc='tele' ORDER BY id DESC LIMIT 3000", l.token);
  const ids = goc.map(x => x.id);
  const dv = ids.length ? q(`SELECT id,cha_id,ngay,COALESCE(vong,1) vong,COALESCE(stt,vong,1) stt,env_k,thu_sau,da_thu_luc,con_no FROM bg_phieu WHERE buoc='dv' AND cha_id IN (${ids.map(() => '?').join(',')}) AND ngay BETWEEN ? AND ?`, ...ids, tu, den) : [];
  const can = new Set(dv.map(d => d.cha_id));
  return {kid: k.kid, tu, den, ds: goc.filter(x => can.has(x.id)).map(x => ({id: x.id, ngay: x.ngay, env_k: envKid(x.env_k, k.kid),
    dv: dv.filter(d => d.cha_id === x.id).map(d => ({ngay: d.ngay, vong: d.vong, env_k: envKid(d.env_k, k.kid), con_no: d.thu_sau && !d.da_thu_luc ? 1 : 0}))}))};
});
// Tab "Doanh thu của tôi" của tư vấn (chủ 27/12): phiếu tư vấn chính link này gửi trong khoảng ngày (theo giờ gửi, sang ngày lúc 0h), tối đa 31 ngày
R('GET', '/api/bg/:token/tv-dt', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai !== 'dv') throw new Loi(403, 'Chỉ form tư vấn xem được');
  const sp = new URL(req.url || '/', 'http://x').searchParams, ok = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const den = ok(sp.get('den')) ? sp.get('den') : ngayVN(), tu = ok(sp.get('tu')) ? sp.get('tu') : den;
  if (tu > den || (Date.parse(den) - Date.parse(tu)) > 31 * 86400e3) throw new Loi(400, 'Chọn tối đa 1 tháng');
  const a = Date.parse(tu + 'T00:00:00+07:00'), b = Date.parse(den + 'T00:00:00+07:00') + 864e5;
  // lead tư vấn (chủ 28/12): tab này thành doanh thu của TẤT CẢ tư vấn, có tên tư vấn từng phiếu.
  // chủ 28/12: lead gồm cả tiền lễ tân thu đầu vào + điều dưỡng bán dịch vụ, tức mọi doanh thu trừ tiền bán sản phẩm
  const lead = !!l.lead;
  const ds = q(`SELECT p.id,p.token,p.buoc,p.luc,COALESCE(p.stt,p.vong,1) stt,p.env_k,p.thu_sau,p.da_thu_luc,c.env_k cha_env,COALESCE(NULLIF(p.nguoi,''),bl.nguoi,bl.ten) tv FROM bg_phieu p LEFT JOIN bg_phieu c ON c.id=p.cha_id LEFT JOIN bg_link bl ON bl.token=p.token WHERE ${lead ? "(p.buoc IN ('dv','le_tan') OR (p.buoc='dd' AND p.muc='upsale' AND COALESCE(p.khong_chot,0)=0))" : "(p.token=? OR p.id IN (SELECT phieu_id FROM bg_chia WHERE nguoi=?)) AND p.buoc='dv'"} AND p.luc>=? AND p.luc<? ORDER BY p.luc DESC LIMIT 6000`, ...(lead ? [] : [l.token, l.nguoi || l.ten]), a, b);
  // chủ 29/12: lead xem theo tháng thì kèm doanh thu ĐỦ THÁNG theo phiếu thu kế toán (cả các ngày trước khi tư vấn dùng form), chỉ số tiền, không chi phí ads
  let kt = null;
  if (lead && tu !== den) { try { const hn = ngayVN(), d2 = den > hn ? hn : den;
    if (tu <= d2) { const ky = bcKy(tu, d2); let dv = []; try { dv = (bcThang(tu.slice(0, 7), null).dv || []).filter(x => x.dv !== 'Tổng' && x.dt).map(x => ({dv: x.dv, dt: x.dt, khach: x.khach})); } catch {}
      kt = {tu, den: d2, tong: ky.ngay.reduce((a, o) => a + o.doanh_thu, 0), khach: ky.ngay.reduce((a, o) => a + o.khach_den, 0), ngay: ky.ngay.filter(o => o.doanh_thu || o.khach_den).map(o => ({ngay: o.ngay, dt: o.doanh_thu, khach: o.khach_den})), dv}; } } catch {} }
  return {kid: k.kid, tu, den, lead, kt, ds: ds.map(d => ({id: d.id, luc: d.luc, ngay: ngayVN(d.luc), stt: d.stt, env_k: envKid(d.env_k, k.kid), cha_env: d.cha_env ? envKid(d.cha_env, k.kid) : null,
    con_no: d.thu_sau && !d.da_thu_luc ? 1 : 0, ...(lead ? {tv: d.tv || '?', buoc: d.buoc} : {}),
    // chia doanh số (chủ 30/12): danh sách người hỗ trợ + phần tiền; phiếu người khác giữ form mà mình được chia thì ho_tro = true
    ...(d.buoc === 'dv' ? {chia: chiaCuaPhieu(d.id).map(c => ({ten: c.nguoi, tien: c.tien}))} : {}), ...(!lead && d.token !== l.token ? {ho_tro: l.nguoi || l.ten} : {})})).filter(d => d.env_k)};
});
// Tab "Tháng của tôi" của tele (chủ 27/12): khách link này bàn giao trong tháng + tiền lễ tân, tư vấn vòng 1, 2 phát sinh trong tháng,
// kèm KPI tháng của tele này (doanh số, số khách). Máy chủ không đọc được số tiền (mã hoá), trình duyệt tự giải rồi chia Tiền dịch vụ / Phụ phí / Tổng.
R('GET', '/api/bg/:token/tele-thang', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai !== 'tele') throw new Loi(403, 'Chỉ form tele xem được');
  const sp = new URL(req.url || '/', 'http://x').searchParams;
  const th = /^\d{4}-\d{2}$/.test(sp.get('thang') || '') ? sp.get('thang') : ngayTele().slice(0, 7);
  const tu = th + '-01', den = th + '-31';
  const goc = q("SELECT id,ngay,luc,env_k FROM bg_phieu WHERE token=? AND buoc='tele' AND luc>? ORDER BY id DESC LIMIT 4000", l.token, Date.parse(tu) - 75 * 864e5);
  const theo = new Map();
  for (let i = 0; i < goc.length; i += 500) {
    const lo = goc.slice(i, i + 500).map(x => x.id);
    for (const c of q(`SELECT cha_id,buoc,ngay,luc,nguoi,COALESCE(vong,1) vong,COALESCE(stt,vong,1) stt,env_k,thu_sau,da_thu_luc FROM bg_phieu WHERE (buoc IN ('le_tan','dv') OR (buoc='dd' AND muc='upsale' AND COALESCE(khong_chot,0)=0)) AND cha_id IN (${lo.map(() => '?').join(',')}) ORDER BY luc`, ...lo)) {
      if (!theo.has(c.cha_id)) theo.set(c.cha_id, []); theo.get(c.cha_id).push(c);
    }
  }
  const trongThang = d => d >= tu && d <= den;
  const ds = goc.filter(x => trongThang(x.ngay) || (theo.get(x.id) || []).some(c => trongThang(c.ngay)));
  const boThi = s => s.replace(/(^| )thi(?= |$)/g, ' ').replace(/\s+/g, ' ').trim();
  const kk = boThi(khoaTen(l.nguoi || l.ten)), kp = kpiThang(th).tele.find(t => cungNguoi(boThi(khoaTen(t.ten)), kk));
  return {kid: k.kid, thang: th, kpi: kp ? {ds: kp.ds || 0, khach: kp.khach || 0, team: kp.team || ''} : null,
    ds: ds.map(x => ({id: x.id, ngay: x.ngay, env_k: envKid(x.env_k, k.kid),
      con: (theo.get(x.id) || []).map(c => ({buoc: c.buoc, ngay: c.ngay, luc: c.luc, nguoi: c.nguoi, vong: c.vong, env_k: envKid(c.env_k, k.kid), con_no: c.thu_sau && !c.da_thu_luc ? 1 : 0}))}))};
});
// Tab "Khách hôm nay" của CTV: phiếu tele của chính link 60 ngày gần đây kèm lễ tân + tư vấn; trình duyệt giải mã rồi lọc theo ngày hẹn / ngày đến
R('GET', '/api/bg/:token/ctv-kh', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai !== 'tele' || !l.ctv) throw new Loi(403, 'Link này không xem được');
  const goc = q("SELECT id,ngay,luc,env_k FROM bg_phieu WHERE token=? AND buoc='tele' AND luc>? ORDER BY id DESC LIMIT 2000", l.token, now() - 60 * 864e5);
  const ids = goc.map(x => x.id), dau = ids.map(() => '?').join(',');
  const con = ids.length ? q(`SELECT cha_id,buoc,ngay,luc,nguoi,COALESCE(vong,1) vong,COALESCE(stt,vong,1) stt,env_k,thu_sau,da_thu_luc FROM bg_phieu WHERE buoc IN ('le_tan','dv') AND cha_id IN (${dau}) ORDER BY luc`, ...ids) : [];
  return {kid: k.kid, ngay: ngayTele(), ds: goc.map(x => ({id: x.id, ngay: x.ngay, luc: x.luc, env_k: envKid(x.env_k, k.kid),
    lt: con.filter(c => c.cha_id === x.id && c.buoc === 'le_tan').map(c => ({ngay: c.ngay, luc: c.luc, nguoi: c.nguoi}))[0] || null,
    dv: con.filter(c => c.cha_id === x.id && c.buoc === 'dv').map(c => ({ngay: c.ngay, luc: c.luc, nguoi: c.nguoi, vong: c.vong, env_k: envKid(c.env_k, k.kid), con_no: c.thu_sau && !c.da_thu_luc ? 1 : 0}))}))};
});
// Lead tele (chủ 27/12): lịch hẹn của cả team để xem khung giờ dồn khách. Máy chủ không đọc được ngày/giờ hẹn (nằm trong phần mã hoá),
// nên gửi phiếu tele 60 ngày gần đây của các tele cùng team (theo KPI tháng) kèm mốc lễ tân / tư vấn; trình duyệt của lead giải mã rồi lọc.
// ----- Form CEO (chủ 29/12): danh sách khách mọi khâu theo ngày / tháng, báo cáo cả công ty -----
// phiếu vẫn mã hoá bằng khoá bàn giao K, máy CEO giải mã như form lead tư vấn (bản K không có SĐT)
function ceoLink(token, req) {
  const l = bgLink(token, req, true);
  if (l.vai !== 'ceo') throw new Loi(403, 'Chỉ form CEO xem được mục này');
  return l;
}
R('GET', '/api/bg/:token/ceo/khach', ({req, params, url}) => {
  ceoLink(params.token, req); const k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  const hom = ngayTele(), tu = url.searchParams.get('tu') || hom, den = url.searchParams.get('den') || tu;
  if (![tu, den].every(d => /^\d{4}-\d{2}-\d{2}$/.test(d)) || den < tu) throw new Loi(400, 'Khoảng ngày chưa đúng');
  if (Date.parse(den) - Date.parse(tu) > 30 * 864e5) throw new Loi(400, 'Xem tối đa 31 ngày một lần');
  // chủ 29/12: CEO chọn được cả ngày mai (khách tele đã hẹn)
  const tran = congNgay(ngayVN(), 1) > hom ? congNgay(ngayVN(), 1) : hom;
  const het = den < tran ? den : tran;
  // gom phiếu cả khoảng + 1 ngày sau (lễ tân / tư vấn của khách hẹn có thể gửi sang hôm sau)
  const tat = [];
  for (let d = tu; d <= (het < tran ? congNgay(het, 1) : het); d = congNgay(d, 1)) for (const r of bgNgay(d, k.kid)) tat.push({...r, ngay: d});
  const dvCua = v => new Map(tat.filter(x => x.buoc === 'dv' && x.cha_id && x.vong === v).map(x => [x.cha_id, x]));
  const dv = dvCua(1), dv2 = dvCua(2), lt = new Map(tat.filter(x => x.buoc === 'le_tan' && x.cha_id).map(x => [x.cha_id, x]));
  const goi = d => d ? {id: d.id, nguoi: d.nguoi, luc: d.luc, vong: d.vong, stt: d.stt, env_k: d.env_k, da_thu_k: d.da_thu_k, ...thuInfo(d)} : null;
  const goiLt = d => d ? {id: d.id, nguoi: d.nguoi, luc: d.luc, env_k: d.env_k, co_bill: d.co_bill || 0, thu_sau: d.thu_sau || 0} : null;
  const trong = x => x.ngay >= tu && x.ngay <= het;
  // chủ 29/12: ghi chú khách tái khám: CSKH hẹn tái khám, điều dưỡng ghi phiếu tái khám, hoặc khách đã đến / kế toán đã ghi tiền ở ngày trước đó
  const daThu = new Map();
  for (const r of q("SELECT ma_kh_tra,tong FROM records WHERE loai='thu_tien' AND thay_boi IS NULL")) {
    let t = {}; try { t = JSON.parse(r.tong || '{}'); } catch {}
    if (Number(t.so_tien) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.ngay || '')) { const o = daThu.get(r.ma_kh_tra); if (!o || t.ngay < o) daThu.set(r.ma_kh_tra, t.ngay); }
  }
  const tkCua = x => {
    if (x.link_vai === 'cskh') return 'CSKH hẹn tái khám';
    if (tat.some(d => d.buoc === 'dd' && d.muc === 'tai_kham' && d.cha_id === x.id)) return 'điều dưỡng ghi tái khám';
    if (!x.ma_tra) return '';
    const dt = daThu.get(x.ma_tra); if (dt && dt < x.ngay) return 'đã có doanh thu từ ' + dt.split('-').reverse().join('/');
    const cu = q1("SELECT ngay FROM bg_phieu WHERE ma_tra=? AND ngay<? AND buoc IN ('le_tan','dv') ORDER BY ngay LIMIT 1", x.ma_tra, x.ngay);
    return cu ? 'đã đến ngày ' + cu.ngay.split('-').reverse().join('/') : '';
  };
  const tele = tat.filter(x => trong(x) && (x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id))).map(x => ({id: x.id, ngay: x.ngay, nguoi: x.nguoi, luc: x.luc, env_k: x.env_k, buoc: x.buoc,
    cskh: x.link_vai === 'cskh' ? 1 : 0, tk: tkCua(x), lt: x.buoc === 'le_tan' ? goiLt(x) : goiLt(lt.get(x.id)), dv: goi(dv.get(x.id)), dv2: goi(dv2.get(x.id)),
    dd: tat.filter(d => d.buoc === 'dd' && d.cha_id === x.id).map(d => ({...goi(d), muc: d.muc}))}));
  const dvRieng = tat.filter(x => trong(x) && x.buoc === 'dv' && !x.cha_id).map(x => ({id: x.id, ngay: x.ngay, nguoi: x.nguoi, luc: x.luc, vong: x.vong, env_k: x.env_k, da_thu_k: x.da_thu_k, tk: tkCua(x), ...thuInfo(x)}));
  // chủ 29/12: CEO xem tổng doanh thu cả sản phẩm (phiếu điều dưỡng "bán sản phẩm", trừ phiếu không chốt), số tiền lấy theo cột đã đồng bộ
  const spCot = r => ({id: r.id, ngay: r.ngay, nguoi: r.nguoi, tong: r.tien_tong || 0, thu: r.tien_thu || 0, no: r.tien_no || 0, chua: r.tien_luc ? 0 : 1});
  const spCha = new Map(), goc = new Set(tele.map(x => x.id));
  for (const r of q(`SELECT id,cha_id,ngay,nguoi,tien_tong,tien_thu,tien_no,tien_luc FROM bg_phieu WHERE buoc='dd' AND muc='san_pham' AND COALESCE(khong_chot,0)=0 AND cha_id IN (SELECT value FROM json_each(?))`, JSON.stringify([...goc]))) {
    const o = spCha.get(r.cha_id) || []; o.push(spCot(r)); spCha.set(r.cha_id, o);
  }
  for (const x of tele) x.sp = spCha.get(x.id) || [];
  const spRieng = q(`SELECT id,ngay,nguoi,tien_tong,tien_thu,tien_no,tien_luc FROM bg_phieu WHERE buoc='dd' AND muc='san_pham' AND COALESCE(khong_chot,0)=0 AND (cha_id IS NULL OR cha_id NOT IN (SELECT id FROM bg_phieu WHERE buoc IN ('tele','le_tan'))) AND ngay BETWEEN ? AND ? ORDER BY luc`, tu, het).map(spCot);
  const ga = tomGhiAm([...tat.filter(x => trong(x) && (x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id) || (x.buoc === 'dv' && !x.cha_id))).map(x => x.ma_tra)]);
  const maCua = new Map(tat.map(x => [x.id, x.ma_tra]));
  for (const x of [...tele, ...dvRieng]) { const g = ga.get(maCua.get(x.id)); if (g) x.ga = g; }
  return {kid: k.kid, tu, den: het, tele, dv_rieng: dvRieng, sp_rieng: spRieng};
});
R('GET', '/api/bg/:token/ceo/bao-cao', ({req, params, url}) => {
  ceoLink(params.token, req);
  const th = url.searchParams.get('thang') || ngayVN().slice(0, 7);
  if (!thangHop(th)) throw new Loi(400, 'Tháng dạng YYYY-MM');
  return ceoBaoCao(th, url.searchParams.get('sp') === '1');
});
function ceoBaoCao(th, coSp) {
  const r = {...bcThang(th, null, coSp), co_sp: coSp};
  // chủ 29/12: doanh thu sản phẩm (điều dưỡng bán) cộng riêng, kế toán chưa ghi khoản này
  const sp = q(`SELECT ngay,nguoi,tien_tong,tien_thu,tien_no,tien_luc FROM bg_phieu WHERE buoc='dd' AND muc='san_pham' AND COALESCE(khong_chot,0)=0 AND ngay BETWEEN ? AND ?`, r.tu, r.den);
  const spNgay = {}, spDd = {};
  for (const x of sp) {
    const n = spNgay[x.ngay] ||= {tong: 0, phieu: 0}; n.tong += x.tien_tong || 0; n.phieu++;
    const d = spDd[x.nguoi || '?'] ||= {ten: x.nguoi || '?', phieu: 0, tong: 0, thu: 0, no: 0}; d.phieu++; d.tong += x.tien_tong || 0; d.thu += x.tien_thu || 0; d.no += x.tien_no || 0;
  }
  const ngayDs = bcKy(r.tu, r.den).ngay.map(n => ({...n, sp: spNgay[n.ngay]?.tong || 0}));
  return {...r, ngay_ds: ngayDs, sp: {tong: sp.reduce((a, x) => a + (x.tien_tong || 0), 0), thu: sp.reduce((a, x) => a + (x.tien_thu || 0), 0), no: sp.reduce((a, x) => a + (x.tien_no || 0), 0),
    phieu: sp.length, chua_dong_bo: sp.filter(x => !x.tien_luc).length, theo_dd: Object.values(spDd).sort((a, b) => b.tong - a.tong)}};
}
// ----- Hỏi AI của CEO (chủ 29/12: CEO hỏi tự do như chat với Javis, dùng Gemini, che SĐT; chỉ đọc) -----
// Máy chủ không đọc được phiếu bàn giao (mã hoá khoá K trên máy CEO), nên vòng gọi công cụ chạy trên máy CEO:
// trình duyệt giải mã, tra số rồi gửi kết quả lên đây; máy chủ chỉ giữ khoá Gemini, che SĐT, giới hạn lượt và ghi nhật ký.
db.exec('CREATE TABLE IF NOT EXISTS ceo_ai_nk(id INTEGER PRIMARY KEY, luc INTEGER, token TEXT, cau TEXT, cong_cu TEXT, loi TEXT)');
const CEO_AI_NGAY = 400;
// không bắt ngày giờ (2026-12-29 22:42 từng bị che nhầm)
const cheSdt = s => String(s).replace(/(?<![\d\-\/,])(?:\+?84[\s.\-]?|0)\d{2,3}[\s.\-]?\d{3}[\s.\-]?\d{3,4}(?!\d)/g, '[SĐT]');
const cheSdtSau = v => typeof v === 'string' ? cheSdt(v) : Array.isArray(v) ? v.map(cheSdtSau) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cheSdtSau(x)])) : v;
const CEO_AI_CC = [
  {name: 'khach_hang', description: 'Danh sách khách theo ngày (ngày tele hẹn / ngày khách vào): mã KH, tên, dịch vụ, tele, lễ tân, tư vấn vòng 1-2, kết quả (chốt/cọc/không chốt/hẹn lại/chưa đến), dịch vụ chốt, bill dịch vụ, sản phẩm, đã thu, còn nợ, tái khám. Kèm số tổng của cả khoảng. Có tim thì lọc theo mã KH, tên khách, tele, tư vấn, lễ tân, dịch vụ; khi lọc còn ít khách thì trả kèm chi tiết từng phiếu (tele, lễ tân, tư vấn, điều dưỡng) và điểm chấm ghi âm / chat Zalo. Khoảng tối đa 92 ngày.',
    parameters: {type: 'OBJECT', properties: {tu: {type: 'STRING', description: 'YYYY-MM-DD'}, den: {type: 'STRING', description: 'YYYY-MM-DD'}, tim: {type: 'STRING', description: 'từ khoá lọc, bỏ trống để lấy tất cả'}}, required: ['tu', 'den']}},
  {name: 'bao_cao_thang', description: 'Báo cáo cả công ty 1 tháng: KPI (doanh thu, SĐT, khách đến, chi phí ads, đầu bill, % mục tiêu, cần mỗi ngày), theo ngày (chi phí ads, mess, SĐT, giá SĐT, lịch hẹn, khách đến, doanh thu), theo dịch vụ, theo team telesale, từng telesale, sản phẩm điều dưỡng bán.',
    parameters: {type: 'OBJECT', properties: {thang: {type: 'STRING', description: 'YYYY-MM'}, tat_ca_khoan: {type: 'BOOLEAN', description: 'true = doanh thu gồm cả sản phẩm điều dưỡng bán; mặc định false = doanh thu dịch vụ theo phiếu thu kế toán'}}, required: ['thang']}},
  {name: 'tu_van', description: 'Chỉ số phòng tư vấn theo từng nhân sự trong khoảng ngày: lượt tư vấn, chốt (làm + cọc), không chốt, tỉ lệ chốt, tổng bill, đã thu, còn nợ. Tối đa 92 ngày.',
    parameters: {type: 'OBJECT', properties: {tu: {type: 'STRING'}, den: {type: 'STRING'}}, required: ['tu', 'den']}},
  {name: 'cong_viec', description: 'Việc đã giao trong toàn công ty (đang làm, quá hạn, xin gia hạn, đã xong trong 30 ngày): tiêu đề, người giao, người nhận, hạn chót, tiến độ, trạng thái.',
    parameters: {type: 'OBJECT', properties: {nguoi: {type: 'STRING', description: 'lọc theo tên người nhận hoặc người giao, bỏ trống = tất cả'}, chi_dang_lam: {type: 'BOOLEAN'}}}}];
const nhacCeoAi = () => `Bạn là trợ lý dữ liệu của CEO phòng khám (Bệnh viện Đại Nam, chuyên khoa trĩ, phụ khoa...). Trả lời tiếng Việt, xưng "em", gọi "anh/chị", ngắn gọn, kết luận trước rồi số liệu.
Hôm nay ${ngayVN()} (giờ VN ${new Date(now() + 7 * 3600e3).toISOString().slice(11, 16)}). Ngày làm việc của tele: ${ngayTele()} (sau 19h lịch tele bàn giao tính cho ngày hôm sau).
HAI LOẠI CÂU HỎI:
1. Câu hỏi chung (kiến thức y khoa, kinh doanh, marketing, quản lý nhân sự, viết tin nhắn / kịch bản / thông báo, dịch, tính toán, góp ý ý tưởng, chuyện thường ngày...): trả lời thoải mái như một trợ lý AI bình thường, dùng hiểu biết của bạn, không cần công cụ, không ghi dòng nguồn. Thông tin có thể đã cũ hoặc cần kiểm chứng (giá thị trường, luật, tin tức) thì nói rõ.
2. Câu hỏi về dữ liệu của công ty (khách, doanh thu, chi phí, SĐT, nhân sự, công việc): mọi con số, tên khách, kết quả PHẢI lấy bằng công cụ. Không đoán, không bịa. Công cụ không có thì nói rõ là không có dữ liệu. Cuối câu trả lời ghi 1 dòng nguồn: công cụ nào, khoảng ngày nào.
Câu hỏi trộn cả hai (vd "doanh thu tháng này vậy có ổn không, nên làm gì"): lấy số bằng công cụ rồi phân tích, góp ý bằng hiểu biết chung.
QUY TẮC:
- Tìm khách theo tên mà không rõ ngày: gọi khach_hang với tim, khoảng 92 ngày gần nhất; vẫn không thấy thì lùi tiếp 92 ngày trước đó (tối đa 2 lần) rồi báo không thấy.
- Có công cụ tìm Google (googleSearch) cho câu hỏi cần thông tin bên ngoài, mới nhất: tin tức, giá, luật, đối thủ, kiến thức cần kiểm chứng. Dữ liệu công ty thì KHÔNG tìm Google.
- TUYỆT ĐỐI không đưa tên khách, mã KH, SĐT, tên nhân sự hay số liệu nội bộ vào từ khoá tìm Google.
- Chỉ đọc. Không sửa, xoá, gửi gì được. Ai nhờ sửa phiếu / giao việc thì bảo vào form làm.
- Không bao giờ ghi số điện thoại.
ĐỊNH NGHĨA:
- Doanh thu dịch vụ (báo cáo) = tiền phiếu thu kế toán ghi trong app (gồm dịch vụ, phí khám, cọc). Tất cả khoản = cộng thêm sản phẩm điều dưỡng bán.
- Bill trong danh sách khách = bill tư vấn điền trên form, có thể lệch với tiền kế toán ghi.
- Chốt / không chốt theo kết quả tư vấn vòng 1. SĐT đếm theo CRM. Chi phí ads = tiền Meta x hệ số báo cáo.
- Tiền viết gọn: 38,5 triệu; 850k.
Định dạng: đoạn ngắn, gạch đầu dòng "- ", in đậm bằng **...**, không dùng bảng.`;
R('POST', '/api/bg/:token/ceo/ai', async ({req, params, body}) => {
  const l = ceoLink(params.token, req);
  if (req.headers['x-soat']) throw new Loi(403, 'Chế độ soát không hỏi AI được');
  const g = gemDoc(); if (!g?.key) throw new Loi(409, 'Chủ chưa cài khoá Gemini trong Cài đặt');
  const ds = body.contents;
  if (!Array.isArray(ds) || !ds.length || ds.length > 60) throw new Loi(400, 'Cuộc hỏi quá dài, bấm "Hỏi mới"');
  if (JSON.stringify(ds).length > 900e3) throw new Loi(400, 'Dữ liệu tra quá lớn, hỏi hẹp khoảng ngày lại');
  const n = ceoAiDem();
  // chỉ che SĐT ở phần người hỏi + kết quả công cụ; phần của model gửi lại nguyên vẹn (có chữ ký suy luận)
  const contents = ds.map(c => {
    if (!c || !Array.isArray(c.parts) || !['user', 'model'].includes(c.role)) throw new Loi(400, 'Dữ liệu hỏi không hợp lệ');
    return c.role === 'model' ? c : {role: 'user', parts: c.parts.map(p => p.text !== undefined ? {text: cheSdt(p.text)} : p.functionResponse ? {functionResponse: {...(p.functionResponse.id ? {id: String(p.functionResponse.id).slice(0, 80)} : {}), name: String(p.functionResponse.name), response: cheSdtSau(p.functionResponse.response)}} : null).filter(Boolean)};
  });
  const cuoi = contents[contents.length - 1], cau = cuoi.parts.find(p => p.text)?.text, cc = cuoi.parts.filter(p => p.functionResponse).map(p => p.functionResponse.name);
  const {content, nguon} = await ceoAiGoi(g, contents, l.token, cau, cc);
  return {content, nguon, con_luot: CEO_AI_NGAY - n - 1};
});
async function ceoAiGoi(g, contents, token, cau, cc, them = '', cong = CEO_AI_CC) {
  let j;
  try {
    j = await (await gemFetch(`/v1beta/models/${g.model}:generateContent`, {method: 'POST', cho: 120e3, headers: {'content-type': 'application/json'}, body: JSON.stringify({
      systemInstruction: {parts: [{text: nhacCeoAi() + them}]}, contents, tools: [{googleSearch: {}}, {functionDeclarations: cong}], toolConfig: {includeServerSideToolInvocations: true}, generationConfig: {temperature: 0.2}})}, g.key)).json();
  } catch (e) {
    run('INSERT INTO ceo_ai_nk(luc,token,cau,cong_cu,loi) VALUES(?,?,?,?,?)', now(), token, cau ? cheSdt(cau).slice(0, 500) : null, cc.join(',') || null, String(e.message).slice(0, 300));
    throw new Loi(502, 'AI đang lỗi: ' + e.message);
  }
  const ct = j.candidates?.[0]?.content;
  run('INSERT INTO ceo_ai_nk(luc,token,cau,cong_cu,loi) VALUES(?,?,?,?,?)', now(), token, cau ? cheSdt(cau).slice(0, 500) : null, cc.join(',') || null, ct ? null : 'trống ' + (j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || ''));
  if (!ct?.parts?.length) throw new Loi(502, 'AI không trả lời (' + (j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || 'trống') + '), hỏi lại cách khác');
  // chủ 29/12: cho AI tìm Google; trả kèm nguồn web để người hỏi tự kiểm
  const nguon = [], da = new Set();
  for (const c of j.candidates?.[0]?.groundingMetadata?.groundingChunks || []) { const u = c.web?.uri; if (u && !da.has(u) && nguon.length < 5) { da.add(u); nguon.push({ten: String(c.web.title || u).slice(0, 80), url: u}); } }
  return {content: {role: 'model', parts: ct.parts}, nguon};
}
const ceoAiDem = () => {
  const nay = ngayVN(), dem = pjs(keyGet('ceo_ai_dem')) || {}, n = dem.ngay === nay ? dem.n || 0 : 0;
  if (n >= CEO_AI_NGAY) throw new Loi(429, `Hôm nay đã dùng hết ${CEO_AI_NGAY} lượt gọi AI, mai hỏi tiếp`);
  keySet('ceo_ai_dem', JSON.stringify({ngay: nay, n: n + 1}));
  return n;
};
// việc toàn công ty cho Hỏi AI của CEO (chỉ đọc)
const ceoViec = () => ({bay_gio: now(), ds: q("SELECT id,giao_ten,nhan_ten,tieu_de,mo_ta,han,tao_luc,tt,tien_do,xong_luc,gh_han,gh_ly FROM cv_viec WHERE tt='lam' OR COALESCE(xong_luc,sua_luc,tao_luc)>? ORDER BY tt='lam' DESC, han LIMIT 800", now() - 30 * 864e5)});
R('GET', '/api/bg/:token/ceo/viec', ({req, params}) => { ceoLink(params.token, req); return ceoViec(); });
// ----- Bot Mini App trả lời CEO nhắn riêng (chủ 29/12: CEO hỏi tự do qua Telegram) -----
// Máy chủ chỉ đọc được số tổng (báo cáo, công việc); khách cụ thể nằm trong phiếu mã hoá khoá K nên bot đưa nút mở tab Hỏi AI trong form.
const CEO_BOT_CC = [CEO_AI_CC.find(c => c.name === 'bao_cao_thang'), CEO_AI_CC.find(c => c.name === 'cong_viec')];
const CEO_BOT_THEM = `
KÊNH: đang trả lời qua tin nhắn Telegram, chỉ có 2 công cụ bao_cao_thang và cong_viec. Câu hỏi chung vẫn trả lời bình thường.
Câu hỏi về khách cụ thể (tên, mã KH, kết quả từng khách, danh sách khách) hoặc chỉ số phòng tư vấn: KHÔNG có công cụ ở kênh này, trả lời 1 câu: "Phần này cần mở form: bấm nút Mở Hỏi AI bên dưới, chọn tab Hỏi AI rồi hỏi lại." Không đoán.`;
const ceoBotCc = {
  bao_cao_thang({thang, tat_ca_khoan}) {
    if (!thangHop(String(thang || ''))) throw new Error('Tháng dạng YYYY-MM');
    const r = ceoBaoCao(thang, !!tat_ca_khoan), hs = r.cai_dat?.he_so || 1;
    return {thang: r.thang, tinh_den: r.den, ngay_qua: r.ngay_qua, so_ngay: r.so_ngay, con_ngay: r.con_ngay, he_so_chi_phi: hs, cach_tinh: tat_ca_khoan ? 'tất cả khoản (dịch vụ kế toán + sản phẩm)' : 'doanh thu dịch vụ theo phiếu thu kế toán',
      kpi: r.kpi, theo_ngay: (r.ngay_ds || []).map(n => ({ngay: n.ngay, chi_phi_ads: Math.round((n.chi_phi || 0) * hs), mess: n.mess, sdt: n.sdt, lich_hen: n.lich_hen, khach_den: n.khach_den, dt_dich_vu: n.doanh_thu, dt_san_pham: n.sp || 0})),
      theo_dich_vu: r.dv, theo_team: r.teams, tung_tele: r.tele, san_pham: r.sp, loi_nguon: {crm: r.nguon_tt?.crm?.loi || undefined, meta: r.nguon_tt?.meta?.loi || undefined}};
  },
  cong_viec({nguoi, chi_dang_lam}) {
    const r = ceoViec(), k = khongDau(String(nguoi || '').trim());
    const gio = t => t ? new Date(t + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : undefined;
    const ds = r.ds.filter(v => (!k || khongDau(v.nhan_ten).includes(k) || khongDau(v.giao_ten).includes(k)) && (!chi_dang_lam || v.tt === 'lam'));
    return {bay_gio: gio(r.bay_gio), so_viec: ds.length, viec: ds.slice(0, 200).map(v => ({tieu_de: v.tieu_de, mo_ta: v.mo_ta ? String(v.mo_ta).slice(0, 200) : undefined, giao: v.giao_ten, nhan: v.nhan_ten, han: gio(v.han),
      trang_thai: v.tt === 'lam' ? (v.han < r.bay_gio ? 'QUÁ HẠN' : 'đang làm') : v.tt === 'xong' ? 'đã xong' : v.tt === 'huy' ? 'đã huỷ' : v.tt, tien_do: v.tien_do,
      xong_luc: gio(v.xong_luc), xin_gia_han_den: gio(v.gh_han), ly_do_gia_han: v.gh_ly || undefined}))};
  }
};
// Telegram HTML: thoát ký tự rồi đổi **đậm**
const tgHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^\s*[-*] /gm, '• ');
const ceoBotPhien = new Map(), ceoBotGoiY = new Map();
async function ceoBotTra(c, m) {
  const chat = m.chat.id, uid = String(m.from?.id || ''), text = String(m.text || '').trim();
  const nut = {inline_keyboard: [[{text: 'Mở Hỏi AI', web_app: {url: (TG_GOC_MOI() || ENV.ORIGIN || 'https://hs.byetri.vn') + '/tg'}}]]};
  const gui = async (t, html) => {
    for (let i = 0; i < t.length; i += 3800) {
      const doan = t.slice(i, i + 3800), cuoi = i + 3800 >= t.length;
      try { await tgmGoi(c.token, 'sendMessage', {chat_id: chat, text: html ? tgHtml(doan) : doan, ...(html ? {parse_mode: 'HTML'} : {}), ...(cuoi ? {reply_markup: nut} : {})}); }
      catch { await tgmGoi(c.token, 'sendMessage', {chat_id: chat, text: doan, ...(cuoi ? {reply_markup: nut} : {})}); }
    }
  };
  const l = uid && q1("SELECT token FROM bg_link WHERE tg_id=? AND vai='ceo' AND COALESCE(thu_hoi,0)=0", uid);
  if (!l) {
    // người khác nhắn riêng: nhắc cách mở form, tối đa 1 lần / 6 giờ
    if (now() - (ceoBotGoiY.get(uid) || 0) < 6 * 3600e3) return;
    ceoBotGoiY.set(uid, now());
    return tgmGoi(c.token, 'sendMessage', {chat_id: chat, text: 'Bot này không trả lời tin nhắn. Bấm nút "Mở phiếu" ở góc dưới để mở form làm việc.'}).catch(() => {});
  }
  if (!text) return;
  if (/^\/(start|moi|hoi_moi)\b/i.test(text)) { ceoBotPhien.delete(uid); return gui('Anh/chị cứ nhắn câu hỏi về doanh thu, chi phí ads, SĐT, team tele, công việc toàn công ty. Hỏi về khách cụ thể thì bấm nút Mở Hỏi AI bên dưới. Gõ /moi để bắt đầu cuộc hỏi mới.'); }
  const g = gemDoc(); if (!g?.key) return gui('Chủ chưa cài khoá Gemini trong Cài đặt nên chưa hỏi AI được.');
  let ph = ceoBotPhien.get(uid);
  if (!ph || now() - ph.luc > 30 * 60e3) ph = {ds: []};
  ph.luc = now();
  const ds = [...ph.ds, {role: 'user', parts: [{text: cheSdt(text.slice(0, 2000))}]}];
  tgmGoi(c.token, 'sendChatAction', {chat_id: chat, action: 'typing'}).catch(() => {});
  try {
    for (let vong = 0; vong < 6; vong++) {
      ceoAiDem();
      const cuoi = ds[ds.length - 1], cc = cuoi.parts.filter(p => p.functionResponse).map(p => p.functionResponse.name);
      const {content: ct, nguon} = await ceoAiGoi(g, ds, l.token, vong ? null : text, cc, CEO_BOT_THEM, CEO_BOT_CC);
      ds.push(ct);
      const goi = ct.parts.filter(p => p.functionCall);
      if (!goi.length) {
        const tl = ct.parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim() || 'AI không trả lời, anh/chị hỏi lại cách khác.';
        // giữ ngữ cảnh gọn: chỉ câu hỏi + câu trả lời, tối đa 8 lượt gần nhất
        ph.ds = [...ph.ds, ds[ph.ds.length], {role: 'model', parts: [{text: tl}]}].slice(-16);
        ceoBotPhien.set(uid, ph);
        return gui(tl + (nguon.length ? '\n\nNguồn web:\n' + nguon.map(x => '- ' + x.ten + ': ' + x.url).join('\n') : ''), true);
      }
      tgmGoi(c.token, 'sendChatAction', {chat_id: chat, action: 'typing'}).catch(() => {});
      ds.push({role: 'user', parts: goi.map(p => {
        const f = p.functionCall; let response;
        try { const h = ceoBotCc[f.name]; response = h ? {ket_qua: cheSdtSau(h(f.args || {}))} : {loi: 'Kênh Telegram không có công cụ này, bảo người hỏi bấm nút Mở Hỏi AI'}; } catch (e) { response = {loi: String(e.message).slice(0, 200)}; }
        return {functionResponse: {...(f.id ? {id: f.id} : {}), name: f.name, response}};
      })});
    }
    return gui('Câu hỏi cần tra quá nhiều bước, anh/chị hỏi hẹp lại giúp em.');
  } catch (e) {
    return gui('Chưa trả lời được: ' + (e instanceof Loi ? e.message : 'lỗi máy chủ'));
  }
}
let ceoBotDangChay = false;
async function ceoBotChay() {
  if (ceoBotDangChay) return; ceoBotDangChay = true;
  for (;;) {
    const c = tgmDoc();
    // bot Mini App dùng chung token bot nhóm thì bot nhóm đã đọc tin, không đọc 2 nơi
    if (!c?.token || c.token === ENV.TELEGRAM_BOT_TOKEN || tgNgat()) { await new Promise(r => setTimeout(r, 60e3)); continue; }
    try {
      const off = +(keyGet('tgm_offset') || 0);
      const ds = await (async () => {
        const r = await fetch(`${ENV.TELEGRAM_API || 'https://api.telegram.org'}/bot${c.token}/getUpdates`, {method: 'POST', headers: {'content-type': 'application/json'},
          body: JSON.stringify({offset: off, timeout: 50, allowed_updates: ['message']}), signal: AbortSignal.timeout(65e3)});
        const j = await r.json().catch(() => ({}));
        if (!j.ok) throw new Error(j.description || 'HTTP ' + r.status);
        return j.result;
      })();
      for (const u of ds) {
        keySet('tgm_offset', String(u.update_id + 1));
        const m = u.message;
        if (m?.chat?.type === 'private' && !m.from?.is_bot && now() / 1000 - (m.date || 0) < 2 * 3600) ceoBotTra(c, m).catch(e => console.error('[bot-ceo]', e.message));
      }
    } catch (e) { console.error('[bot-ceo]', String(e.message).slice(0, 150)); await new Promise(r => setTimeout(r, 15e3)); }
  }
}

function linkTeamTele(l) {
  const boThi = s => s.replace(/(^| )thi(?= |$)/g, ' ').replace(/\s+/g, ' ').trim();
  const ten = kpiThang(ngayVN().slice(0, 7)).tele.filter(t => khoaTeam(t.team) === khoaTeam(l.team)).map(t => ({ten: t.ten, k: boThi(khoaTen(t.ten))}));
  const links = q("SELECT token,ten,nguoi FROM bg_link WHERE vai='tele'").map(x => {
    const kk = boThi(khoaTen(x.nguoi || x.ten)), t = ten.find(t => cungNguoi(t.k, kk));
    return t || x.token === l.token ? {token: x.token, tele: t?.ten || x.nguoi || x.ten} : null;
  }).filter(Boolean);
  return links;
}
// chủ 30/12: tele (khách của mình) và lead tele (khách cả team) nghe ghi âm tư vấn của khách không chốt. Mỗi lần nghe ghi nhật ký
R('POST', '/api/bg/:token/ga-fail', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (!k || !laTeleVai(l.vai)) throw new Loi(403, 'Chỉ tele xem ghi âm tư vấn khách không chốt');
  const g = q1("SELECT id,token FROM bg_phieu WHERE id=? AND buoc='tele'", Number(body.goc_id));
  if (!g) throw new Loi(404, 'Không thấy khách này');
  if (g.token !== l.token && !(l.lead && l.team && linkTeamTele(l).some(x => x.token === g.token))) throw new Loi(403, 'Khách này không thuộc tele của anh/chị');
  audit(req, null, 'bg_ga_fail_xem', `${l.nguoi || l.ten}:${g.id}`);
  return {ds: q('SELECT g.luc,g.env,p.nguoi FROM bg_ga_k g LEFT JOIN bg_phieu p ON p.id=g.phieu_id WHERE g.goc_id=? AND g.kid=? ORDER BY g.luc', g.id, k.kid).map(r => ({luc: r.luc, nguoi: r.nguoi, env: pjs(r.env)}))};
});
R('GET', '/api/bg/:token/lich-team', ({req, params}) => {
  const l = bgLink(params.token, req, true), k = bgKhoa();
  if (!k) throw new Loi(409, 'Quản lý chưa bật khoá bàn giao');
  if (l.vai !== 'tele' || !l.lead || !l.team) throw new Loi(403, 'Link này không xem được lịch team');
  // so tên bỏ chữ "thị" (KPI "Trần Thị Thu Huyền" = link "Trần Thu Huyền")
  const links = linkTeamTele(l);
  if (!links.length) return {kid: k.kid, ngay: ngayTele(), team: l.team, so_tele: 0, ds: []};
  const tenCua = new Map(links.map(x => [x.token, x.tele]));
  const goc = q(`SELECT id,token,ngay,luc,env_k,ma_tra FROM bg_phieu WHERE buoc='tele' AND luc>? AND token IN (${links.map(() => '?').join(',')}) ORDER BY id DESC LIMIT 5000`, now() - 60 * 864e5, ...links.map(x => x.token));
  const ids = goc.map(x => x.id), con = new Map();
  for (let i = 0; i < ids.length; i += 500) {
    const lo = ids.slice(i, i + 500);
    for (const c of q(`SELECT cha_id,buoc,ngay,luc FROM bg_phieu WHERE buoc IN ('le_tan','dv') AND cha_id IN (${lo.map(() => '?').join(',')}) ORDER BY luc`, ...lo)) {
      const o = con.get(c.cha_id) || {}; if (!o[c.buoc]) o[c.buoc] = {ngay: c.ngay, luc: c.luc}; con.set(c.cha_id, o);
    }
  }
  // ?tien=YYYY-MM-DD (chủ 27/12): lead xem tiền khách cả team, gửi kèm phiếu lễ tân / tư vấn / điều dưỡng bán thêm (mã hoá) của khách bàn giao ngày đó
  const ngTien = new URL(req.url || '/', 'http://x').searchParams.get('tien') || '';
  const tienCon = new Map();
  if (/^\d{4}-\d{2}-\d{2}$/.test(ngTien)) {
    const lo = goc.filter(x => x.ngay === ngTien).map(x => x.id);
    for (let i = 0; i < lo.length; i += 500) {
      const ph = lo.slice(i, i + 500);
      for (const c of q(`SELECT cha_id,buoc,env_k FROM bg_phieu WHERE (buoc IN ('le_tan','dv') OR (buoc='dd' AND muc='upsale' AND COALESCE(khong_chot,0)=0)) AND cha_id IN (${ph.map(() => '?').join(',')}) ORDER BY luc`, ...ph)) {
        if (!tienCon.has(c.cha_id)) tienCon.set(c.cha_id, []); tienCon.get(c.cha_id).push({buoc: c.buoc, env_k: envKid(c.env_k, k.kid)});
      }
    }
  }
  const tomGa = tomGhiAm(goc.map(x => x.ma_tra));
  const gaN = new Map(); for (let i = 0; i < ids.length; i += 500) { const lo = ids.slice(i, i + 500); for (const r of q(`SELECT goc_id,trang_thai,luc,tom_may FROM cham WHERE goc_id IN (${lo.map(() => '?').join(',')}) ORDER BY luc`, ...lo)) { if (!gaN.has(r.goc_id)) gaN.set(r.goc_id, []); gaN.get(r.goc_id).push(tvChamRg(r)); } }
  return {kid: k.kid, ngay: ngayTele(), team: l.team, so_tele: new Set(links.map(x => x.tele)).size, ds: goc.map(x => ({id: x.id, luc: x.luc, ngay: x.ngay, tele: tenCua.get(x.token), env_k: envKid(x.env_k, k.kid), ...(tomGa.has(x.ma_tra) ? {ga: tomGa.get(x.ma_tra)} : {}),
    lt: con.get(x.id)?.le_tan || null, dv: con.get(x.id)?.dv || null, ...(gaN.get(x.id) ? {tv_cham: gaN.get(x.id)} : {}), ...(x.ngay === ngTien ? {con: tienCon.get(x.id) || []} : {})}))};
});
// chủ 28/12: lễ tân tích nhận khách, làm XONG thủ tục (gửi phiếu lễ tân) thì điều dưỡng mới được tích / gửi phiếu. Tái khám không chặn.
const ddChuaQuaLt = id => !!q1("SELECT 1 FROM bg_phieu WHERE id=? AND buoc='tele'", id) && !q1("SELECT 1 FROM bg_phieu WHERE (buoc='le_tan' OR buoc='dv') AND cha_id=?", id);
const LOI_DD_LT = ma => `${ma ? ma + ' ' : 'Khách này '}chưa xong thủ tục lễ tân. Lễ tân gửi phiếu tiếp nhận trên form xong thì điều dưỡng mới tích nhận được.`;
// Tích chọn khách = đang tiếp nhận (lễ tân đón, tư vấn đang tư vấn, điều dưỡng tiếp nhận); bỏ tích thì xoá
const NHAN_VAI = {le_tan: 'le_tan', dv: 'dv', dd: 'dd'};
R('POST', '/api/bg/:token/dang-nhan', ({req, params, body}) => {
  const l = bgLink(params.token, req), buoc = NHAN_VAI[l.vai];
  if (!buoc) throw new Loi(403, 'Bộ phận này không tiếp nhận khách');
  const id = Number(body.cha_id);
  if (!Number.isInteger(id) || !q1("SELECT 1 FROM bg_phieu WHERE id=? AND (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL))", id)) throw new Loi(404, 'Không thấy khách này');
  if (!body.bo && buoc === 'dv' && ltNgayCu(id)) throw new Loi(409, 'Khách này đã đến ngày ' + ngayVi(ltNgayCu(id)) + ', hôm nay quay lại. Chờ lễ tân tiếp nhận lượt hôm nay rồi nhận khách ở lượt mới.');
  if (body.bo) {
    run('DELETE FROM bg_nhan WHERE cha_id=? AND buoc=? AND token=?', id, buoc, l.token);
    // lễ tân tích nhầm rồi bỏ tích (chưa gửi phiếu): xoá tin "đã đón" trong nhóm, khách còn ở cửa thì nhắc lại (chủ 27/12)
    const d = donTin.get(id + ':' + buoc);
    if (d && d.token === l.token && !daXongBuoc(id, buoc)) {
      donTin.delete(id + ':' + buoc);
      if (botGoi) botGoi('deleteMessage', {chat_id: d.chat, message_id: d.msg}).catch(() => {});
      const den = buoc === 'le_tan' && q1("SELECT nguoi, luc FROM bg_nhan WHERE cha_id=? AND buoc='den'", id);
      if (den && d.ma) denNhac.set(id, {ma: d.ma, ten: d.ten, ai: tenBao(den.nguoi), tu: den.luc, gui: 0, lan: 0, msg: null});
    }
    return {ok: true};
  }
  // một khách một người nhận mỗi bước (chủ 27/12): người khác đang tích thì chặn, người đó bỏ tích hoặc gửi phiếu xong mới tích được
  if (buoc === 'dd' && !q1('SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc=? AND token=?', id, buoc, l.token)) {
    const g = q1('SELECT ma_tra FROM bg_phieu WHERE id=?', id), mb = chuanMaBg(body.bao?.ma);
    if (body.muc !== 'tai_kham' && ddChuaQuaLt(id)) throw new Loi(409, LOI_DD_LT(mb && hmac('ma:' + mb) === g?.ma_tra ? mb : ''));
    chanChuaThu(g?.ma_tra, mb && hmac('ma:' + mb) === g?.ma_tra ? mb : '', str(body.bao?.ten, 80));
  }
  // điều dưỡng (chủ 27/12): 1 khách có thể 4 điều dưỡng làm 4 mục khác nhau, khoá theo MỤC chứ không khoá cả khách
  const muc = buoc === 'dd' ? (MUC_DD[body.muc] ? body.muc : 'upsale') : null;
  const khac = buoc === 'dd' ? nguoiDangMuc(id, muc, l.token) : nguoiDangNhan(id, buoc, l.token);
  if (khac) throw new Loi(409, buoc === 'dd' ? `Điều dưỡng ${khac.nguoi} đang làm ${MUC_DD[muc]} cho khách này. Chọn mục khác, hoặc chờ ${khac.nguoi} gửi phiếu / bỏ tích.` : `${({le_tan: 'Lễ tân', dv: 'Tư vấn'})[buoc]} ${khac.nguoi} đang nhận khách này, chưa tích được.`);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim() || l.ten;
  const lan1 = !daXongBuoc(id, buoc);
  run('INSERT INTO bg_nhan(cha_id,buoc,token,nguoi,luc,ghi) VALUES(?,?,?,?,?,?) ON CONFLICT(cha_id,buoc,token) DO UPDATE SET nguoi=excluded.nguoi, luc=excluded.luc, ghi=excluded.ghi', id, buoc, l.token, nguoi, now(), muc);
  // lễ tân tích khách lần đầu: bot báo nhóm lễ tân đã đón, đang làm thủ tục (chủ 27/12)
  // tư vấn / điều dưỡng tích nhận khách lần đầu: báo nhóm bàn giao để tele và các bộ phận biết khách đang ở đâu (chủ 27/12)
  if (buoc === 'dv') { const n = tvNhac.get(id), nhom = nhomLt(id); tvNhac.delete(id); if (n?.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {}); }
  if (lan1 && buoc !== 'le_tan') {
    const goc = q1('SELECT ma_tra FROM bg_phieu WHERE id=?', id), ma = chuanMaBg(body.bao?.ma), ten = str(body.bao?.ten, 80), nhom = nhomTv(id);
    if (ma && hmac('ma:' + ma) === goc?.ma_tra && nhom && botGoi)
      botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🩺', ma, ten, buoc === 'dv' ? `Tư vấn ${tenBao(nguoi)} đã nhận khách, đang tư vấn.` : `Điều dưỡng ${tenBao(nguoi)} đã tiếp nhận khách.`)})
        .then(m => { if (m?.message_id) donTin.set(id + ':' + buoc, {chat: nhom, msg: m.message_id, token: l.token, ma, ten}); }).catch(e => console.log('[bg] không báo được nhận khách', e.message));
  }
  if (lan1 && buoc === 'le_tan') {
    const n = denNhac.get(id), goc = q1('SELECT ma_tra FROM bg_phieu WHERE id=?', id), ma = chuanMaBg(body.bao?.ma || n?.ma);
    denNhac.delete(id);
    const nhom = nhomLt(id);
    if (n?.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
    const ten = str(body.bao?.ten, 80) || n?.ten;
    if (ma && hmac('ma:' + ma) === goc?.ma_tra && nhom && botGoi)
      botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🤝', ma, ten, `Lễ tân ${tenBao(nguoi)} đã đón được khách, đang làm thủ tục thông tin.`)})
        .then(m => { if (m?.message_id) donTin.set(id + ':le_tan', {chat: nhom, msg: m.message_id, token: l.token, ma, ten}); }).catch(e => console.log('[bg] không báo được lễ tân đón', e.message));
  }
  return {ok: true};
});
// Khách đã tới cửa mà lễ tân chưa tích nhận: bot nhắc lại nhóm lễ tân mỗi phút (chủ 27/12), tối đa 3 tiếng (khách có khi đợi hơn 1 tiếng).
// Giữ trong bộ nhớ (mã + tên chỉ để soạn tin), khởi động lại máy chủ thì thôi nhắc.
const denNhac = new Map();
const denGoc = new Map(); // tin 🚪 khách tới cửa, để tele bỏ tích nhầm thì xoá
const donTin = new Map(); // tin "lễ tân đã đón" vừa gửi, để bỏ tích nhầm thì xoá
// bước này đã có người nhận (24h) hoặc đã có phiếu: tích thêm không báo lại. Tư vấn tính theo vòng hiện tại: đã có phiếu dv thì vòng sau được báo lại.
const daXongBuoc = (id, buoc) => buoc === 'le_tan' ? daDonLt(id)
  : !!(q1('SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc=? AND luc>? AND luc>COALESCE((SELECT MAX(luc) FROM bg_phieu WHERE cha_id=? AND buoc=?),0)', id, buoc, now() - 864e5, id, buoc));
const soTienOk = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e11) : 0; };
// lưu số tiền mở riêng của 1 phiếu (lễ tân, tư vấn, điều dưỡng bán dịch vụ / sản phẩm)
// tên các tư vấn (link form tư vấn đang dùng) để chọn người hỗ trợ
const tvDs = () => q("SELECT DISTINCT COALESCE(NULLIF(nguoi,''),ten) t FROM bg_link WHERE vai='dv' AND COALESCE(thu_hoi,0)=0 AND COALESCE(ctv,0)=0 ORDER BY 1").map(r => r.t).filter(Boolean);
function luuChia(id, chinh, chia, tienDv) {
  if (chia === undefined) return; // máy cũ chưa có ô chia: giữ nguyên
  if (!Array.isArray(chia)) throw new Loi(400, 'Chia doanh số sai dạng');
  const ds = chia.map(c => ({nguoi: str(c?.nguoi, 60)?.trim() || '', tien: soTienOk(c?.tien)})).filter(c => c.nguoi || c.tien);
  if (ds.length > 2) throw new Loi(400, 'Chia doanh số tối đa 2 tư vấn hỗ trợ');
  const co = new Set(tvDs());
  for (const c of ds) {
    if (!c.nguoi || !c.tien) throw new Loi(400, 'Chia doanh số: mỗi dòng cần tên tư vấn hỗ trợ và số tiền');
    if (c.nguoi === chinh) throw new Loi(400, 'Chia doanh số: không chia cho chính mình');
    if (!co.has(c.nguoi)) throw new Loi(400, `Chia doanh số: ${c.nguoi} không phải tư vấn trong danh sách`);
  }
  if (new Set(ds.map(c => c.nguoi)).size < ds.length) throw new Loi(400, 'Chia doanh số: một tư vấn bị chọn 2 lần');
  const cong = ds.reduce((a, c) => a + c.tien, 0);
  if (cong && cong > (tienDv || 0)) throw new Loi(400, `Chia doanh số ${cong.toLocaleString('vi-VN')} đ lớn hơn Tiền dịch vụ ${(tienDv || 0).toLocaleString('vi-VN')} đ`);
  run('DELETE FROM bg_chia WHERE phieu_id=?', id);
  for (const c of ds) run('INSERT INTO bg_chia(phieu_id,nguoi,tien) VALUES(?,?,?)', id, c.nguoi, c.tien);
}
// [[tên, tiền], ...] của một khoản tiền phiếu tư vấn: người giữ form đứng đầu với phần còn lại sau khi chia
const chiaCuaPhieu = id => q('SELECT nguoi, tien FROM bg_chia WHERE phieu_id=? ORDER BY rowid', id);
function chiaTienPhieu(id, chinh, tien) {
  const ra = []; let con = Math.max(0, tien || 0);
  for (const c of chiaCuaPhieu(id)) { const t = Math.min(con, c.tien); if (t > 0) { ra.push([c.nguoi, t]); con -= t; } }
  return [[chinh, con], ...ra];
}
function luuTien(id, t) {
  if (!t || typeof t !== 'object') return false;
  run('UPDATE bg_phieu SET tien_tong=?,tien_thu=?,tien_coc=?,tien_no=?,tien_dv=?,tien_xn=?,tien_pp=?,tien_ten=?,tien_luc=? WHERE id=?',
    soTienOk(t.tong), soTienOk(t.thu), soTienOk(t.coc), soTienOk(t.no), soTienOk(t.dv), soTienOk(t.xn), soTienOk(t.pp), str(t.ten, 120)?.trim() || null, now(), id);
  return true;
}
// còn phải thu của phiếu (đọc từ số tiền mở riêng), giống công thức màn đối chiếu kế toán
const tienCon = r => r.da_thu_luc ? 0 : (r.con_no || r.da_thu_k) ? r.tien_no || 0 : r.thu_sau && !r.co_bill ? r.tien_tong || 0 : Math.max(0, (r.tien_tong || 0) - (r.tien_thu || 0) - (r.tien_coc || 0));
const coTienMo = (buoc, muc) => buoc === 'le_tan' || buoc === 'dv' || (buoc === 'dd' && (muc === 'upsale' || muc === 'san_pham'));
const MUC_DD = {upsale: 'bán dịch vụ', san_pham: 'bán sản phẩm', tai_kham: 'tái khám', cong: 'phiếu công'};
// điều dưỡng khác đang giữ đúng mục này của khách (chưa gửi phiếu mục đó sau lúc tích)
const nguoiDangMuc = (id, muc, token) => q1("SELECT n.nguoi FROM bg_nhan n WHERE n.cha_id=? AND n.buoc='dd' AND n.ghi=? AND n.token<>? AND n.luc>? AND NOT EXISTS (SELECT 1 FROM bg_phieu p WHERE p.cha_id=n.cha_id AND p.buoc='dd' AND p.token=n.token AND p.muc=n.ghi AND p.luc>=n.luc) ORDER BY n.luc LIMIT 1", id, muc, token, now() - 864e5);
// lễ tân tiếp nhận khách ở ngày trước hôm nay (khách quay lại) -> trả ngày đó
const ltNgayCu = id => { const r = q1("SELECT ngay FROM bg_phieu WHERE buoc='le_tan' AND (cha_id=? OR (id=? AND cha_id IS NULL)) ORDER BY luc DESC LIMIT 1", id, id); return r && r.ngay < ngayHien() ? r.ngay : null; };
const nguoiDangNhan = (id, buoc, token) => buoc === 'le_tan' && q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='le_tan'", id) ? null
  : q1('SELECT nguoi FROM bg_nhan WHERE cha_id=? AND buoc=? AND token<>? AND luc>? AND luc>COALESCE((SELECT MAX(luc) FROM bg_phieu WHERE cha_id=? AND buoc=?),0) ORDER BY luc LIMIT 1', id, buoc, token, now() - 864e5, id, buoc);
const daDonLt = id => !!(q1("SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc='le_tan' AND luc>?", id, now() - 864e5) || q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='le_tan'", id));
// Lễ tân làm xong thủ tục, mời tư vấn: chưa tư vấn nào tích nhận thì 15 phút nhắc 1 lần (chủ 27/12), tin mới xoá tin nhắc trước, tối đa 3 tiếng
const tvNhac = new Map();
const boVe = id => !!q1("SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc='ve' AND luc>?", id, now() - 864e5);
async function nhacTuVan() {
  for (const [id, n] of tvNhac) {
    const nhom = nhomLt(id);
    const xong = q1('SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc=? AND luc>?', id, 'dv', n.tu - 60e3) || q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='dv' AND luc>?", id, n.tu - 60e3);
    if (xong || boVe(id) || now() - n.tu > 180 * 60e3 || !nhom || !botGoi) { if (n.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {}); tvNhac.delete(id); continue; }
    if (now() - n.gui < 15 * 60e3) continue;
    n.gui = now();
    const phut = Math.max(1, Math.round((now() - n.tu) / 60e3));
    const lau = phut >= 60 ? `${Math.floor(phut / 60)} tiếng${phut % 60 ? ' ' + (phut % 60) + ' phút' : ''}` : phut + ' phút';
    if (n.msg) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
    try { const m = await botGoi('sendMessage', {chat_id: nhom, text: tinNgan('⏰', n.ma, n.ten, `Lễ tân ${n.ai} làm xong thủ tục ${lau}, CHƯA có tư vấn nhận khách. Tư vấn ra đón khách${n.vt || ''} và tích nhận khách trên form.`)}); n.msg = m?.message_id || null; }
    catch (e) { console.log('[bg] không nhắc được tư vấn', e.message); }
  }
}
async function nhacDenCua() {
  for (const [id, n] of denNhac) {
    const nhom = nhomLt(id);
    if (daDonLt(id) || boVe(id) || !q1("SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc='den'", id) || now() - n.tu > 180 * 60e3 || !nhom || !botGoi) { denNhac.delete(id); continue; }
    if (now() - n.gui < 60e3) continue;
    n.gui = now(); n.lan++;
    const phut = Math.max(1, Math.round((now() - n.tu) / 60e3));
    const lau = phut >= 60 ? `${Math.floor(phut / 60)} tiếng${phut % 60 ? ' ' + (phut % 60) + ' phút' : ''}` : phut + ' phút';
    if (n.msg) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
    try { const m = await botGoi('sendMessage', {chat_id: nhom, text: tinNgan('⏰', n.ma, n.ten, `Khách đợi ở cửa ${lau}, CHƯA có lễ tân đón (${n.ai} báo). Lễ tân ra đón và tích nhận khách trên form.`)}); n.msg = m?.message_id || null; }
    catch (e) { console.log('[bg] không nhắc được khách đến cửa', e.message); }
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) setInterval(() => { nhacDenCua().catch(e => console.error('[den]', e.message)); nhacTuVan().catch(e => console.error('[tv]', e.message)); nhacXn().catch(e => console.error('[xn]', e.message)); }, 15e3).unref();
export const _nhacDenCua = nhacDenCua;
export const _nhacTuVan = nhacTuVan;
export const _nhacXn = nhacXn;
// Tư vấn tích "gọi điều dưỡng lấy mẫu xét nghiệm" + số phòng (chủ 27/12): bot báo ngay nhóm điều dưỡng (BMCM),
// chưa điều dưỡng nào tích nhận khách thì 3 phút nhắc 1 lần (tin mới xoá tin trước), tối đa 3 tiếng.
// Dừng khi điều dưỡng tích "đã lấy mẫu", tư vấn bỏ tích hoặc khách hủy. Tin chỉ có mã, tên khách, số phòng, tên nhân viên.
const xnXong = new Map(); // cha_id -> {n, bao}: tin đã lấy mẫu, để bỏ tích thì xoá và nhắc lại
const xnNhac = new Map();
// điều dưỡng tích "đã lấy mẫu" (chủ 27/12: nhiều khi lấy mẫu trước rồi mới tư vấn, nên không dựa vào tích nhận khách)
const ddNhanSau = (id, tu) => !!q1("SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc='xn_xong' AND luc>=?", id, tu);
const xnCau = n => `Điều dưỡng lấy mẫu xét nghiệm cho khách ${n.ten || n.ma} ở phòng ${n.phong}`;
function xnXoa(id) {
  const n = xnNhac.get(id); xnNhac.delete(id);
  const nhom = keyGet('bg_nhom_bmcm');
  if (n && nhom && botGoi) for (const msg of [n.goc, n.msg]) if (msg) botGoi('deleteMessage', {chat_id: nhom, message_id: msg}).catch(() => {});
}
async function nhacXn() {
  const nhom = keyGet('bg_nhom_bmcm');
  for (const [id, n] of xnNhac) {
    if (ddNhanSau(id, n.tu) || boVe(id) || !q1("SELECT 1 FROM bg_nhan WHERE cha_id=? AND buoc='xn'", id) || now() - n.tu > 180 * 60e3 || !nhom || !botGoi) {
      if (n.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
      xnNhac.delete(id); continue;
    }
    if (now() - n.gui < 3 * 60e3) continue;
    n.gui = now();
    const phut = Math.max(1, Math.round((now() - n.tu) / 60e3));
    const lau = phut >= 60 ? `${Math.floor(phut / 60)} tiếng${phut % 60 ? ' ' + (phut % 60) + ' phút' : ''}` : phut + ' phút';
    if (n.msg) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
    try { const m = await botGoi('sendMessage', {chat_id: nhom, text: tinNgan('⏰', n.ma, n.ten, `Tư vấn ${n.ai} gọi lấy mẫu xét nghiệm ${lau}, CHƯA có điều dưỡng lấy mẫu. ${xnCau(n)}. Lấy xong tích "Đã lấy mẫu" trên form.`)}); n.msg = m?.message_id || null; }
    catch (e) { console.log('[bg] không nhắc được lấy mẫu xét nghiệm', e.message); }
  }
}
R('POST', '/api/bg/:token/goi-xn', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  const x = q1("SELECT id,ma_tra FROM bg_phieu WHERE id=? AND (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL))", Number(body.cha_id));
  if (l.vai === 'dd') {
    // điều dưỡng tích / bỏ tích "đã lấy mẫu xét nghiệm"
    if (!x) throw new Loi(404, 'Không thấy khách này');
    const goi = q1("SELECT luc, nguoi FROM bg_nhan WHERE cha_id=? AND buoc='xn'", x.id);
    if (!goi) throw new Loi(409, 'Tư vấn chưa gọi lấy mẫu khách này');
    const nhom = keyGet('bg_nhom_bmcm');
    if (body.bo) {
      run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc='xn_xong'", x.id);
      // tích nhầm: xoá tin "đã lấy mẫu", bot nhắc lại như chưa lấy
      const d = xnXong.get(x.id); xnXong.delete(x.id);
      if (d) { if (d.bao && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: d.bao}).catch(() => {}); d.n.gui = now(); d.n.msg = null; xnNhac.set(x.id, d.n); }
      return {ok: true};
    }
    const nguoi = l.nguoi || str(body.nguoi, 60)?.trim() || l.ten;
    run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc='xn_xong'", x.id);
    run("INSERT INTO bg_nhan(cha_id,buoc,token,nguoi,luc) VALUES(?,'xn_xong',?,?,?)", x.id, l.token, nguoi, Math.max(now(), goi.luc));
    const n = xnNhac.get(x.id); xnNhac.delete(x.id);
    if (n?.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {});
    // báo nhóm BMCM đã lấy mẫu (chủ 27/12), trả lời ngay dưới tin gọi để tư vấn thấy
    const b = baoCua(body.bao), maB = chuanMaBg(b.ma || ''), ma = n?.ma || (maB && hmac('ma:' + maB) === x.ma_tra ? maB : '');
    const phong = n?.phong || q1("SELECT ghi FROM bg_nhan WHERE cha_id=? AND buoc='xn'", x.id)?.ghi || '';
    if (ma && nhom && botGoi) {
      const d = {n: n || {ma, ten: tenBao(b.ten), phong, ai: tenBao(goi.nguoi), tu: goi.luc, gui: now(), msg: null, goc: null}, bao: null}; xnXong.set(x.id, d);
      botGoi('sendMessage', {chat_id: nhom, text: tinNgan('✅', ma, n?.ten || b.ten, `Điều dưỡng ${tenBao(nguoi)} đã lấy mẫu xét nghiệm${phong ? ' ở phòng ' + phong : ''}${n?.ai ? `, tư vấn ${n.ai} lưu ý` : ''}.`), ...(n?.goc ? {reply_to_message_id: n.goc, allow_sending_without_reply: true} : {})})
        .then(m => { if (xnXong.get(x.id) === d) d.bao = m?.message_id || null; }).catch(e => console.log('[bg] không báo được đã lấy mẫu', e.message));
    }
    return {ok: true};
  }
  if (l.vai !== 'dv') throw new Loi(403, 'Chỉ tư vấn gọi điều dưỡng lấy mẫu');
  if (!x) throw new Loi(404, 'Không thấy khách này');
  if (body.bo) {
    run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc IN ('xn','xn_xong')", x.id); xnXong.delete(x.id);
    const n = xnNhac.get(x.id);
    // điều dưỡng chưa nhận thì xoá tin gọi trong nhóm (gọi nhầm); nhận rồi thì giữ
    if (n && !ddNhanSau(x.id, n.tu)) xnXoa(x.id); else xnNhac.delete(x.id);
    return {ok: true};
  }
  const phong = str(body.phong, 20)?.trim();
  if (!phong) throw new Loi(400, 'Điền số phòng khách đang ở trước khi gọi');
  const ma = chuanMaBg(body.bao?.ma);
  if (!ma || hmac('ma:' + ma) !== x.ma_tra) throw new Loi(400, 'Mã khách không khớp phiếu');
  if (boVe(x.id)) throw new Loi(409, 'Khách đã hủy');
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim() || l.ten;
  xnXoa(x.id);
  run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc IN ('xn','xn_xong')", x.id); xnXong.delete(x.id);
  run("INSERT INTO bg_nhan(cha_id,buoc,token,nguoi,luc,ghi) VALUES(?,'xn',?,?,?,?)", x.id, l.token, nguoi, now(), phong);
  const nhom = keyGet('bg_nhom_bmcm');
  const n = {ma, ten: tenBao(str(body.bao?.ten, 80)), phong, ai: tenBao(nguoi), tu: now(), gui: now(), msg: null, goc: null};
  if (nhom && botGoi) {
    xnNhac.set(x.id, n);
    botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🧪', ma, n.ten, `${xnCau(n)} (tư vấn ${n.ai} gọi).`)}).then(m => { if (m?.message_id && xnNhac.get(x.id) === n) n.goc = m.message_id; }).catch(e => console.log('[bg] không gọi được điều dưỡng lấy mẫu', e.message));
  }
  return {ok: true, co_nhom: !!nhom};
});
// Tele / CSKH tích "khách đã đến cửa" (chủ 27/12): bot báo ngay nhóm lễ tân ra đón. Chỉ khách của chính link, khách chưa qua lễ tân.
R('POST', '/api/bg/:token/da-den', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (!laTeleVai(l.vai)) throw new Loi(403, 'Chỉ tele, CSKH báo khách đến cửa');
  const x = q1("SELECT id,ma_tra FROM bg_phieu WHERE id=? AND token=? AND buoc='tele'", Number(body.cha_id), l.token);
  if (!x) throw new Loi(404, 'Không thấy khách này trong phiếu của bạn');
  if (body.bo) {
    // bỏ tích nhầm (chủ 27/12): xoá luôn tin 🚪 và tin ⏰ nhắc gần nhất trong nhóm lễ tân
    run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc='den'", x.id);
    const n = denNhac.get(x.id), nhom = nhomLt(x.id); denNhac.delete(x.id);
    const goc = denGoc.get(x.id); denGoc.delete(x.id);
    if (nhom && botGoi) for (const msg of [goc, n?.msg]) if (msg) botGoi('deleteMessage', {chat_id: nhom, message_id: msg}).catch(() => {});
    return {ok: true};
  }
  if (q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='le_tan'", x.id)) throw new Loi(409, 'Lễ tân đã đón khách này rồi');
  const ma = chuanMaBg(body.bao?.ma);
  if (!ma || hmac('ma:' + ma) !== x.ma_tra) throw new Loi(400, 'Mã khách không khớp phiếu');
  veHuy(x.id);
  const cu = q1("SELECT luc FROM bg_nhan WHERE cha_id=? AND buoc='den' AND luc>?", x.id, now() - 864e5);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim() || l.ten;
  run("INSERT INTO bg_nhan(cha_id,buoc,token,nguoi,luc) VALUES(?,'den',?,?,?) ON CONFLICT(cha_id,buoc,token) DO UPDATE SET nguoi=excluded.nguoi, luc=CASE WHEN bg_nhan.luc>? THEN bg_nhan.luc ELSE excluded.luc END", x.id, l.token, nguoi, now(), now() - 864e5);
  const nhom = nhomLt(x.id);
  let bao = false;
  if (!cu && nhom && botGoi) {
    bao = true;
    const n = {ma, ten: str(body.bao?.ten, 80), ai: `${l.vai === 'cskh' ? 'CSKH' : 'tele'} ${tenBao(nguoi)}`, tu: now(), lan: 0, gui: now(), msg: null};
    denNhac.set(x.id, n);
    botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🚪', ma, n.ten, `Khách đã tới cửa cơ sở (${n.ai} báo). Lễ tân ra đón khách.`)}).then(m => { if (m?.message_id) denGoc.set(x.id, m.message_id); }).catch(e => console.log('[bg] không báo được khách đến cửa', e.message));
  }
  return {ok: true, bao, da_bao: !!cu, co_nhom: !!nhom};
});
// Khách đổi ý, bỏ về (chủ 27/12): tele / CSKH báo, bot dừng mọi nhắc (lễ tân, tư vấn), xoá tin nhắc và báo nhóm lễ tân không cần đón.
// bo:1 = khách quay lại / báo nhầm: xoá tin bỏ về.
const veTin = new Map();
function veHuy(id) {
  if (!run("DELETE FROM bg_nhan WHERE cha_id=? AND buoc='ve'", id).changes) return;
  const t = veTin.get(id); veTin.delete(id);
  if (t && botGoi) botGoi('deleteMessage', {chat_id: t.chat, message_id: t.msg}).catch(() => {});
}
R('POST', '/api/bg/:token/bo-ve', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (!laTeleVai(l.vai)) throw new Loi(403, 'Chỉ tele, CSKH báo khách hủy');
  const x = q1("SELECT id,ma_tra FROM bg_phieu WHERE id=? AND token=? AND buoc='tele'", Number(body.cha_id), l.token);
  if (!x) throw new Loi(404, 'Không thấy khách này trong phiếu của bạn');
  if (body.bo) { veHuy(x.id); return {ok: true}; }
  if (q1("SELECT 1 FROM bg_phieu WHERE cha_id=? AND buoc='dv'", x.id)) throw new Loi(409, 'Khách đã được tư vấn rồi, không báo hủy được');
  const ma = chuanMaBg(body.bao?.ma);
  if (!ma || hmac('ma:' + ma) !== x.ma_tra) throw new Loi(400, 'Mã khách không khớp phiếu');
  if (boVe(x.id)) return {ok: true, da_bao: true};
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim() || l.ten, nhom = nhomLt(x.id);
  run("INSERT INTO bg_nhan(cha_id,buoc,token,nguoi,luc) VALUES(?,'ve',?,?,?) ON CONFLICT(cha_id,buoc,token) DO UPDATE SET nguoi=excluded.nguoi, luc=excluded.luc", x.id, l.token, nguoi, now());
  // dừng nhắc, xoá tin ⏰ cuối
  xnNhac.delete(x.id);
  for (const m of [denNhac, tvNhac]) { const n = m.get(x.id); m.delete(x.id); if (n?.msg && nhom && botGoi) botGoi('deleteMessage', {chat_id: nhom, message_id: n.msg}).catch(() => {}); }
  if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🚫', ma, str(body.bao?.ten, 80), `Khách hủy, không vào (${l.vai === 'cskh' ? 'CSKH' : 'tele'} ${tenBao(nguoi)} báo). Lễ tân, tư vấn không cần đón nữa.`)})
    .then(m => { if (m?.message_id) veTin.set(x.id, {chat: nhom, msg: m.message_id}); }).catch(e => console.log('[bg] không báo được khách bỏ về', e.message));
  return {ok: true, co_nhom: !!nhom};
});
// Tình trạng khách hiện tại (mọi form tự hỏi lại mỗi ~20 giây): chỉ tên nhân viên, bộ phận, giờ. Không có nội dung khách, SĐT, tiền.
function bgTinhTrang(ids, token, coLy = false) {
  const out = {};
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400), d = lo.map(() => '?').join(',');
    const ph = q(`SELECT id,cha_id,buoc,token,nguoi,luc,COALESCE(vong,1) vong,COALESCE(stt,vong,1) stt,muc,COALESCE(khong_chot,0) khong_chot FROM bg_phieu WHERE buoc IN ('le_tan','dv','dd') AND (cha_id IN (${d}) OR (buoc='le_tan' AND cha_id IS NULL AND id IN (${d})))`, ...lo, ...lo);
    const nh = q(`SELECT cha_id,buoc,token,nguoi,luc,ghi FROM bg_nhan WHERE cha_id IN (${d}) AND luc>?`, ...lo, now() - 864e5);
    for (const id of lo) {
      const ev = [];
      for (const p of ph.filter(p => p.cha_id === id || (p.buoc === 'le_tan' && !p.cha_id && p.id === id))) {
        const e = {buoc: p.buoc, nguoi: p.nguoi, luc: p.luc, xong: 1, vong: p.buoc === 'dv' ? p.vong : undefined, muc: p.buoc === 'dd' ? p.muc : undefined};
        // tele / CSKH phụ trách thấy khách fail vòng tư vấn + lý do (chủ 28/12)
        if (coLy && p.buoc === 'dv') { const b = q1('SELECT ly FROM bg_bao_hen WHERE phieu_id=? AND ly IS NOT NULL', p.id); if (b) try { const x = JSON.parse(giaiMay(b.ly)); e.fail = 1; e.ly = x.ly || ''; } catch {} }
        ev.push(e);
      }
      for (const n of nh.filter(n => n.cha_id === id))
        if (n.buoc === 'xn_xong') continue;
        else if (n.buoc === 'xn') { const dd = nh.find(k => k.cha_id === id && k.buoc === 'xn_xong' && k.luc >= n.luc); ev.push({buoc: 'xn', nguoi: n.nguoi, luc: n.luc, phong: n.ghi || '', xong: dd ? 1 : 0, dd: dd?.nguoi, toi: n.token === token ? 1 : undefined}); }
        else if (n.buoc === 'den' || n.buoc === 've') ev.push({buoc: n.buoc, nguoi: n.nguoi, luc: n.luc, xong: 1});
        else if (!ph.some(p => (p.cha_id === id || p.id === id) && p.buoc === n.buoc && (n.buoc === 'le_tan' || p.token === n.token) && (n.buoc !== 'dd' || !n.ghi || p.muc === n.ghi) && p.luc >= n.luc - (n.buoc === 'le_tan' ? 864e5 : 0))) ev.push({buoc: n.buoc, nguoi: n.nguoi, luc: n.luc, xong: 0, toi: n.token === token ? 1 : undefined, muc: n.buoc === 'dd' && n.ghi ? n.ghi : undefined});
      if (ev.length) out[id] = ev.sort((a, b) => a.luc - b.luc);
    }
  }
  return out;
}
R('GET', '/api/bg/:token/tinh-trang', ({req, params, url}) => {
  const l = bgLink(params.token, req, true);
  const hom = ngayTele(), nx = url.searchParams.get('ngay') || '', ngay = /^\d{4}-\d{2}-\d{2}$/.test(nx) && nx <= hom ? nx : hom;
  const ids = laTeleVai(l.vai)
    ? q("SELECT id FROM bg_phieu WHERE token=? AND buoc='tele' AND ngay IN (?,?)", l.token, ngay, ngay === ngayHien() ? hom : ngay).map(r => r.id)
    : NHAN_VAI[l.vai] ? q("SELECT id FROM bg_phieu WHERE ngay IN (?,?) AND (buoc='tele' OR (buoc='le_tan' AND cha_id IS NULL))", ngay, ngayHien()).map(r => r.id) : [];
  return {luc: now(), tt: bgTinhTrang(ids, l.token, laTeleVai(l.vai))};
});
R('POST', '/api/bg-ql/link/lead', ({req, body}) => {
  const p = XEM(req);
  const l = q1('SELECT token,vai,ten FROM bg_link WHERE token=? AND thu_hoi=0', String(body.token || ''));
  if (!l) throw new Loi(404, 'Không có link này');
  if (!['tele', 'dv', 'dd', 'le_tan', 'hcns'].includes(l.vai)) throw new Loi(400, 'Chỉ link Tele, Lễ tân, Tư vấn, Điều dưỡng, HCNS mới bật Lead được');
  const lead = body.lead ? 1 : 0, team = lead && l.vai === 'tele' ? (str(body.team, 30)?.trim() || null) : null;
  if (lead && l.vai === 'tele' && !team) throw new Loi(400, 'Lead tele cần ghi tên team (đúng như cột Team trong KPI tháng)');
  run('UPDATE bg_link SET lead=?, team=? WHERE token=?', lead, team, l.token);
  if (l.vai === 'hcns') run('UPDATE users SET tp_kho=? WHERE form_token=?', lead, l.token);
  audit(req, p.u.id, 'bg_link_lead', `${l.ten} · ${lead ? 'bật' : 'tắt'}${team ? ' · ' + team : ''}`);
  return {ok: true};
});
// Gọi qua tổng đài FasterCRM (chủ 27/12, chỉ CSKH): mỗi link CSKH gắn link click-to-call riêng của nhân viên đó.
// Link là bí mật (ai có đều gọi được bằng máy nhánh) nên mã hoá bằng khoá máy chủ, không trả về trình duyệt.
const C2C_HOP = u => { try { const x = new URL(u); return x.protocol === 'https:' && /^[a-z0-9-]+\.fastercrm\.com$/.test(x.hostname) && /^\/c2c\/c2c_[A-Za-z0-9_-]{8,}$/.test(x.pathname) ? x.origin + x.pathname : null; } catch { return null; } };
R('POST', '/api/bg-ql/link/c2c', ({req, body}) => {
  const p = XEM(req);
  const l = q1('SELECT token,vai,ten FROM bg_link WHERE token=? AND thu_hoi=0', String(body.token || ''));
  if (!l) throw new Loi(404, 'Không có link này');
  if (l.vai !== 'cskh') throw new Loi(400, 'Chỉ link CSKH mới gắn gọi tổng đài');
  const raw = String(body.url || '').trim(), u = raw ? C2C_HOP(raw) : null;
  if (raw && !u) throw new Loi(400, 'Link không đúng dạng https://<tên>.fastercrm.com/c2c/c2c_...');
  run('UPDATE bg_link SET c2c=? WHERE token=?', u ? maHoaMay(u) : null, l.token);
  audit(req, p.u.id, 'bg_link_c2c', `${l.ten} · ${u ? 'gắn' : 'gỡ'}`);
  return {ok: true};
});
R('POST', '/api/bg/:token/goi-td', async ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'cskh' || !l.c2c) throw new Loi(400, 'Link này chưa gắn tổng đài, dùng nút gọi di động');
  demGui(req);
  const so = String(body.so || '').replace(/[^\d]/g, '').replace(/^84/, '0');
  if (!/^0\d{9,10}$/.test(so)) throw new Loi(400, 'SĐT khách không hợp lệ');
  let u; try { u = new URL(giaiMay(l.c2c)); } catch { throw new Loi(500, 'Link tổng đài lỗi, báo chủ gắn lại'); }
  u.searchParams.set('phone', so);
  let r, t = '';
  try { r = await fetch(u, {method: 'POST', signal: AbortSignal.timeout(15000)}); t = (await r.text()).slice(0, 300); }
  catch (e) { throw new Loi(502, 'Không kết nối được tổng đài: ' + e.message); }
  console.log('[td] gọi', l.nguoi || l.ten, r.status, t.replace(/\d{8,}/g, '***').slice(0, 160));
  if (!r.ok) throw new Loi(502, `Tổng đài báo lỗi (${r.status}). Kiểm tra Zoiper đã đăng nhập máy nhánh chưa.`);
  return {ok: true};
});
R('POST', '/api/bg-ql/link/thu-hoi', ({req, body}) => {
  const p = XEM(req);
  if (!run('UPDATE bg_link SET thu_hoi=1 WHERE token=?', String(body.token || '')).changes) throw new Loi(404, 'Không có link này');
  audit(req, p.u.id, 'bg_link_thu_hoi', '');
  return {ok: true};
});
R('POST', '/api/bg-ql/mau', ({req, body}) => {
  const p = XEM(req);
  const sach = ds => {
    if (!Array.isArray(ds) || !ds.length || ds.length > 40) throw new Loi(400, 'Mẫu cần 1 đến 40 ô');
    const ids = new Set();
    return ds.map(f => {
      const nhan = str(f?.nhan, 80)?.trim(); if (!nhan) throw new Loi(400, 'Ô thiếu tên');
      let id = String(f.id || '').replace(/[^a-z0-9_]/g, '').slice(0, 30) || 'o' + ids.size;
      while (ids.has(id)) id += '_'; ids.add(id);
      const kieu = BG_KIEU.includes(f.kieu) ? f.kieu : 'text';
      const o = {id, nhan, kieu}; if (f.bat) o.bat = 1;
      if (kieu === 'chon') { o.ds = (Array.isArray(f.ds) ? f.ds : []).map(x => str(x, 60)?.trim()).filter(Boolean).slice(0, 30); if (!o.ds.length) throw new Loi(400, `Ô "${nhan}" là ô chọn nhưng chưa có lựa chọn`); }
      return o;
    });
  };
  const m = {tele: sach(body.tele), dv: sach(body.dv), le_tan: body.le_tan ? sach(body.le_tan) : bgMau().le_tan};
  keySet('bg_mau', JSON.stringify(m));
  audit(req, p.u.id, 'bg_mau', '');
  return {mau: bgMau()};
});
// 21h mỗi ngày: báo chủ số khách tele đã bàn giao mà tư vấn chưa bàn giao dịch vụ
// ---------- Phiếu khách ký + Hoàn thiện hồ sơ ----------
const KY_VAI = ['le_tan', 'dv', 'dd'], KY_TEN_VAI = {le_tan: 'lễ tân', dv: 'tư vấn', dd: 'điều dưỡng'};
// Danh mục ảnh hồ sơ bắt buộc (chủ chốt 24/12). khi: coc = có cọc, hoan = có hoàn tiền, no = còn nợ/hẹn thu.
// Lễ tân chụp được mọi phiếu và là người kiểm ảnh + đóng hồ sơ; tư vấn, điều dưỡng chụp phiếu của mình.
const PHIEU_KY_GOC = [
  {id: 1, ten: 'Phiếu thông tin KH', vai: 'dv', bat: 1}, {id: 2, ten: 'Phiếu cọc', vai: 'dv', bat: 1, khi: 'coc'},
  {id: 3, ten: 'Sổ khám bệnh', vai: 'dv', bat: 1}, {id: 4, ten: 'Hồ sơ bệnh án trước phẫu', vai: 'dd', bat: 1},
  {id: 5, ten: 'Biên bản xác nhận sử dụng dịch vụ', vai: 'dd', bat: 1}, {id: 6, ten: 'Đơn xin hoàn tiền', vai: 'le_tan', bat: 1, khi: 'hoan'},
  {id: 7, ten: 'Giấy hẹn thanh toán', vai: 'le_tan', bat: 1, khi: 'no'}, {id: 8, ten: 'Ảnh sau phẫu', vai: 'dd', bat: 1, ls: 1}];
// chủ 28/12: phiếu ảnh lâm sàng (ảnh sau phẫu, ảnh tái khám...) thì CSKH xem được cho khách mình đã nhận chăm
const laAnhLs = p => p.ls != null ? !!p.ls : /^anh\b|lam sang/.test(khongDauKho(p.ten));
const KY_KHI = ['coc', 'hoan', 'no'];
function phieuKy() { const v = keyGet('bg_phieu_ky'); if (!v) return PHIEU_KY_GOC; try { return JSON.parse(v); } catch { return []; } }
R('POST', '/api/bg-ql/phieu-ky', ({req, body}) => {
  const p = XEM(req), cu = phieuKy();
  let max = cu.reduce((a, x) => Math.max(a, x.id), 0);
  const ds = (Array.isArray(body.ds) ? body.ds : []).slice(0, 60).map(x => {
    const ten = str(x?.ten, 80)?.trim().replace(/\s+/g, ' '); if (!ten) return null;
    if (!KY_VAI.includes(x.vai)) throw new Loi(400, `Phiếu "${ten}" chưa chọn bộ phận`);
    const id = cu.some(c => c.id === Number(x.id)) ? Number(x.id) : ++max;
    const khi = KY_KHI.includes(x.khi) ? x.khi : cu.find(c => c.id === id)?.khi;
    const ls = x.ls != null ? (x.ls ? 1 : 0) : cu.find(c => c.id === id)?.ls;
    return {id, ten, vai: x.vai, bat: x.bat ? 1 : 0, ...(khi ? {khi} : {}), ...(ls != null ? {ls} : {})};
  }).filter(Boolean);
  keySet('bg_phieu_ky', JSON.stringify(ds));
  audit(req, p.u.id, 'bg_phieu_ky', String(ds.length));
  return {ds};
});
// Bộ phận đã tiếp khách ở lần đến này + người làm, để biết phiếu bắt buộc nào cần có
function kyThieu(gocId) {
  const ps = q("SELECT buoc,nguoi,co_coc,con_no,hen_thu,COALESCE(muc,'') muc FROM bg_phieu WHERE (id=? OR cha_id=?) AND buoc IN ('le_tan','dv','dd') ORDER BY luc", gocId, gocId);
  const g = q1('SELECT ma_tra,luc FROM bg_phieu WHERE id=?', gocId);
  const rows = q('SELECT phieu_id,tra,tra_ly_do FROM bg_ky WHERE goc_id=? ORDER BY luc', gocId);
  const co = new Set(rows.filter(r => !r.tra).map(r => r.phieu_id)), tra = new Map(rows.filter(r => r.tra).map(r => [r.phieu_id, r.tra_ly_do]));
  const coHoan = () => !!(g && q1('SELECT 1 x FROM bg_hoan WHERE ma_tra=? AND luc>=?', g.ma_tra, g.luc));
  const can = x => x.khi === 'coc' ? ps.some(p => p.co_coc) : x.khi === 'no' ? ps.some(p => p.con_no || p.hen_thu) : x.khi === 'hoan' ? coHoan()
    : x.vai === 'le_tan' ? ps.some(p => p.buoc === 'le_tan') : ps.some(p => p.buoc === x.vai);
  const ten = v => [...new Set(ps.filter(p => p.buoc === v).map(p => p.nguoi))];
  // chủ 28/12: kiểm theo bộ hồ sơ, mỗi phiếu chỉ 1 người chịu trách nhiệm (không nhắc trùng 2 tư vấn):
  // phiếu cọc = người thu cọc, phiếu khác của tư vấn = tư vấn vòng 1, điều dưỡng = người làm (không phải phiếu bán sản phẩm)
  const moi = x => {
    const cua = ps.filter(p => p.buoc === x.vai && p.nguoi);
    const p = x.khi === 'coc' ? cua.find(p => p.co_coc) || cua[0] : x.vai === 'dd' ? cua.find(p => p.muc !== 'san_pham') || cua[0] : cua[0];
    return p ? [p.nguoi] : ten('le_tan').slice(0, 1);
  };
  return phieuKy().filter(x => x.bat && !co.has(x.id) && can(x))
    .map(x => ({id: x.id, ten: x.ten, vai: x.vai, nguoi: moi(x), tra: tra.get(x.id) || null}));
}
const gocKy = (gocId, ma) => {
  const g = q1('SELECT id,ma_tra,cha_id FROM bg_phieu WHERE id=?', Number(gocId));
  if (!g || g.cha_id || g.ma_tra !== hmac('ma:' + ma)) throw new Loi(404, `Không thấy lần đến này của ${ma}`);
  return g;
};
const kyCua = gocId => ({ky: q('SELECT DISTINCT phieu_id FROM bg_ky WHERE goc_id=? AND tra=0', gocId).map(r => r.phieu_id), ht: q1('SELECT nguoi,luc,xong FROM bg_ht WHERE goc_id=?', gocId) || null});
const tinThieu = (ma, th) => th.map(x => `- ${x.ten}: ${KY_TEN_VAI[x.vai]} ${x.nguoi.join(', ')}`).join('\n');
R('POST', '/api/bg/:token/ky', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (!KY_VAI.includes(l.vai) || !k) throw new Loi(403, 'Link này không gửi phiếu khách ký');
  demGui(req);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi họ tên người gửi');
  const ma = kiemMaBg(body.ma_kh), g = gocKy(body.goc_id, ma), cat = new Map(phieuKy().map(x => [x.id, x]));
  const ky = (Array.isArray(body.ky) ? body.ky : []).filter(x => Array.isArray(x?.tep) && x.tep.length);
  if (!ky.length) throw new Loi(400, 'Chưa chụp ảnh phiếu nào');
  let n = 0;
  for (const x of ky) {
    const c = cat.get(Number(x.phieu_id));
    if (!c) throw new Loi(400, 'Phiếu không có trong danh mục, tải lại trang');
    if (c.vai !== l.vai && l.vai !== 'le_tan') throw new Loi(403, `Phiếu "${c.ten}" là của ${KY_TEN_VAI[c.vai]}`);
    if (!Array.isArray(x.tep_k) || x.tep_k.length !== x.tep.length) throw new Loi(400, 'Thiếu bản ảnh cho lễ tân kiểm, tải lại trang rồi gửi lại');
    n += x.tep.length;
  }
  if (n > 20) throw new Loi(400, 'Tối đa 20 ảnh phiếu mỗi lần gửi');
  // lễ tân thay ảnh cũ (vd nhận được bản đủ chữ ký): ảnh cũ đánh dấu đã thay, không báo ai chụp lại
  const thay = new Set(l.vai === 'le_tan' && Array.isArray(body.thay) ? body.thay.map(Number) : []);
  const env = kiemEnv(body.env), luc = now();
  db.exec('BEGIN');
  try {
    for (const pid of thay) if (ky.some(x => Number(x.phieu_id) === pid)) run('UPDATE bg_ky SET tra=1, tra_ly_do=?, tra_nguoi=?, tra_luc=? WHERE goc_id=? AND phieu_id=? AND tra=0', 'Đã thay bằng ảnh mới', nguoi, luc, g.id, pid);
    const rid = Number(run('INSERT INTO records(ma_phieu,loai,luc,user_id,ma_kh_tra,fp,tong,env) VALUES(?,?,?,?,?,?,?,?)', maPhieu(), 'ban_giao', luc, userJavis(), g.ma_tra, null, JSON.stringify({loai: 'ban_giao', ngay: ngayLam(), buoc: 'phieu_ky', nguoi_gui: nguoi, goc_id: g.id}), env).lastInsertRowid);
    for (const x of ky) {
      for (const t of x.tep) run('INSERT INTO anh(id,record_id,env) VALUES(?,?,?)', crypto.randomUUID(), rid, kiemEnv(t));
      const kyId = Number(run('INSERT INTO bg_ky(goc_id,phieu_id,vai,nguoi,luc,record_id) VALUES(?,?,?,?,?,?)', g.id, Number(x.phieu_id), l.vai, nguoi, luc, rid).lastInsertRowid);
      for (const t of x.tep_k) run('INSERT INTO bg_ky_k(ky_id,goc_id,kid,env) VALUES(?,?,?,?)', kyId, g.id, k.kid, kiemEnvAnhK(t, k.kid));
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  // hồ sơ đang bị chặn đóng vì thiếu phiếu: bổ sung đủ thì báo điều dưỡng bấm hoàn thiện lại
  const ht = q1('SELECT xong FROM bg_ht WHERE goc_id=?', g.id), con = kyThieu(g.id);
  if (ht && !ht.xong && !con.length) bgBaoNhom(`📋 Hồ sơ ${htTen(g.id) || ma} đã đủ ảnh phiếu khách ký (${KY_TEN_VAI[l.vai]} ${nguoi} vừa bổ sung). Lễ tân kiểm ảnh rồi bấm Hoàn thiện hồ sơ lại.`);
  return {ok: true, thieu: con};
});
R('POST', '/api/bg/:token/hoan-thien', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'le_tan') throw new Loi(403, 'Chỉ lễ tân bấm Hoàn thiện hồ sơ');
  demGui(req);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi tên lễ tân');
  const ma = kiemMaBg(body.ma_kh), g = gocKy(body.goc_id, ma), th = kyThieu(g.id), luc = now();
  const cu = q1('SELECT xong FROM bg_ht WHERE goc_id=?', g.id);
  if (cu?.xong) return {ok: true, xong: 1, da_co: 1};
  run('INSERT INTO bg_ht(goc_id,ma_tra,nguoi,luc,xong,thu_luc,bao) VALUES(?,?,?,?,?,?,?) ON CONFLICT(goc_id) DO UPDATE SET nguoi=excluded.nguoi, xong=excluded.xong, thu_luc=excluded.thu_luc, bao=COALESCE(excluded.bao, bg_ht.bao), luc=CASE WHEN excluded.xong=1 THEN excluded.luc ELSE bg_ht.luc END',
    g.id, g.ma_tra, nguoi, luc, th.length ? 0 : 1, luc, htBao(ma, baoCua(body.bao).ten));
  if (!th.length) try { bgCamOn(q1('SELECT ngay FROM bg_phieu WHERE id=?', g.id)?.ngay); } catch (e) { console.error('[bg] cảm ơn', e.message); }
  // chủ 28/12: lễ tân bấm Hoàn thiện = lúc check lại toàn bộ hồ sơ (phiếu ký, ghi âm, bill, CCCD, phiếu công, phiếu bán SP) và báo sót 1 lần
  let sot = [];
  try { sot = (bgTongHopHoSo(null, false, g.id)?.ct?.[0]?.dong || []).flatMap(d => [].concat(d.muc).filter(m => !/^bấm "Hoàn thiện/.test(m) && !th.some(x => m.startsWith('ảnh ' + x.ten))).map(m => ({vai: d.vai, nguoi: [d.nguoi], ten: m.replace(/^ảnh /, '')}))); } catch (e) { console.error('[bg] báo sót', e.message); }
  if (th.length || sot.length) {
    const tat = [...th, ...sot];
    // gom theo bộ phận + người phụ trách: mỗi dòng 1 người, kèm các phiếu còn thiếu
    // tag người thiếu: ai đã gắn link với Telegram (tg_id) thì gắn tên bấm được, chưa gắn thì ghi tên thường
    const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tag = (vai, ten) => { const r = q1('SELECT tg_id FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND tg_id IS NOT NULL LIMIT 1', vai, ten); return r ? `<a href="tg://user?id=${esc(r.tg_id)}">${esc(ten)}</a>` : esc(ten); };
    const nhomT = new Map();
    for (const x of tat) { const k = x.vai + '|' + x.nguoi.join('|'); if (!nhomT.has(k)) nhomT.set(k, {vai: x.vai, nguoi: x.nguoi, ds: []}); nhomT.get(k).ds.push(x.ten + (x.tra ? ' (bị trả lại)' : '')); }
    const dongT = [...nhomT.values()].map(g => { const v = KY_TEN_VAI[g.vai] || g.vai; return `- ${v[0].toUpperCase() + v.slice(1)}${g.nguoi.length ? ' ' + g.nguoi.map(n => tag(g.vai, n)).join(', ') : ''}: ${esc(g.ds.join(', '))}`; }).join('\n');
    const dau = th.length ? `❌ Lễ tân <b>${esc(tenBao(nguoi))}</b> CHƯA hoàn thiện được hồ sơ, còn thiếu ${tat.length} mục:` : `🔎 Lễ tân <b>${esc(tenBao(nguoi))}</b> đã hoàn thiện hồ sơ giấy. Bot check lại toàn bộ, còn sót ${tat.length} mục:`;
    bgBaoNhom(`${mauKh(ma)} <b>${esc(ma)}</b> - <b><i>${esc(tenBao(baoCua(body.bao).ten) || '(chưa ghi tên)')}</i></b>\n${dau}\n${dongT}\nMời các bộ phận trên mở link của mình (🎙️ Bổ sung tệp / Sửa phiếu / "Phiếu khách ký cần bổ sung") gửi bù.${loiNhac() ? '\n' + esc(loiNhac()) : ''}`, true, true);
    for (const g of nhomT.values()) for (const n of g.nguoi) nhacRieng(g.vai, n, `${th.length ? '❌' : '🔎'} Hồ sơ ${htBao(ma, baoCua(body.bao).ten)} còn thiếu: ${g.ds.join(', ')}. Bấm nút dưới để gửi bù.`);
    if (th.length) return {ok: false, xong: 0, thieu: th};
  }
  bgBaoBmcm(tinNgan('📁', ma, baoCua(body.bao).ten, `Lễ tân ${tenBao(nguoi)} đã hoàn thiện hồ sơ, mời CSKH tiếp nhận chăm sóc.`));
  return {ok: true, xong: 1};
});
// chủ 28/12: lead điều dưỡng (Mai Trang) xem ảnh CCCD / giấy tờ khách lễ tân chụp. Mỗi lần xem ghi nhật ký
R('POST', '/api/bg/:token/cccd', ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'dd' || !l.lead || !k) throw new Loi(403, 'Chỉ lead điều dưỡng xem ảnh CCCD');
  const ma = kiemMaBg(body.ma_kh), g = gocKy(body.goc_id, ma);
  const ds = q('SELECT g.luc,g.env,p.nguoi FROM bg_gt_k g LEFT JOIN bg_phieu p ON p.id=g.phieu_id WHERE g.goc_id=? AND g.kid=? ORDER BY g.luc', g.id, k.kid).map(r => ({luc: r.luc, nguoi: r.nguoi, env: pjs(r.env)}));
  audit(req, null, 'bg_cccd_xem', `${l.nguoi || l.ten}:${g.id}`);
  return {ds, khong_gt: !!q1("SELECT 1 x FROM bg_phieu WHERE (id=? OR cha_id=?) AND buoc='le_tan' AND COALESCE(thieu_gt,0)=1", g.id, g.id)};
});
// CSKH xem ảnh lâm sàng (các phiếu đánh dấu ảnh lâm sàng) của khách mình đã nhận chăm, mọi lần đến (chủ 28/12)
// tele sửa tiền xe của khách mình đã bàn giao (trong 3 ngày), báo nhóm lễ tân để cơ sở biết, không ghi số tiền ra nhóm
R('POST', '/api/bg/:token/xe', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'tele') throw new Loi(403, 'Chỉ tele sửa tiền xe');
  const x = q1("SELECT id,ma_tra,nguoi FROM bg_phieu WHERE id=? AND token=? AND buoc='tele' AND luc>?", Number(body.goc_id), l.token, now() - 3 * 864e5);
  if (!x) throw new Loi(404, 'Chỉ sửa tiền xe khách mình bàn giao trong 3 ngày gần đây');
  const env = String(body.env_k || ''); if (!env || env.length > 4000) throw new Loi(400, 'Thiếu dữ liệu tiền xe');
  run('INSERT INTO bg_xe(goc_id,env_k,nguoi,luc,so_sua) VALUES(?,?,?,?,1) ON CONFLICT(goc_id) DO UPDATE SET env_k=excluded.env_k,nguoi=excluded.nguoi,luc=excluded.luc,so_sua=so_sua+1', x.id, env, x.nguoi, now());
  audit(req, null, 'bg_xe_sua', String(x.id));
  const nhom = nhomLt(x.id); let ma = ''; try { ma = kiemMaBg(body.ma_kh); } catch {}
  if (nhom && botGoi && ma) botGoi('sendMessage', {chat_id: nhom, text: tinNgan('🚗', ma, tenBao(body.ten), `Tele ${tenBao(x.nguoi)} vừa cập nhật tiền xe${/cong ty|khach/.test(khongDauKho(body.ai)) ? ': ' + tenBao(body.ai) : ''}. Lễ tân, tư vấn xem số tiền trong form.`)}).catch(e => console.log('[bg] không báo tiền xe', e.message));
  return {ok: true};
});
R('POST', '/api/bg/:token/anh-ls', async ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'cskh' || !k) throw new Loi(403, 'Chỉ CSKH xem ảnh lâm sàng ở đây');
  const ma = kiemMaBg(body.ma_kh), mt = hmac('ma:' + ma);
  if (!l.uid || !q1('SELECT 1 x FROM cs_nhan WHERE ma_tra=? AND user_id=?', mt, l.uid)) throw new Loi(403, 'Chỉ xem được ảnh của khách mình đã nhận chăm');
  const cat = new Map(phieuKy().filter(laAnhLs).map(x => [x.id, x.ten]));
  if (!cat.size) return {ds: [], cho: 0};
  const ids = [...cat.keys()], dau = ids.map(() => '?').join(',');
  const ky = q(`SELECT y.id,y.phieu_id,y.nguoi,y.luc FROM bg_ky y JOIN bg_phieu g ON g.id=y.goc_id WHERE g.ma_tra=? AND y.phieu_id IN (${dau}) AND COALESCE(y.tra,0)=0 ORDER BY y.luc`, mt, ...ids);
  const ds = [];
  let cho = 0;
  for (const y of ky) { const anh = await Promise.all(q('SELECT env FROM bg_ky_k WHERE ky_id=? AND kid=? ORDER BY id', y.id, k.kid).map(a => envDay(pjs(a.env)))); if (anh.length) ds.push({ten: cat.get(y.phieu_id), nguoi: y.nguoi, luc: y.luc, anh}); else cho++; }
  audit(req, null, 'bg_anh_ls_xem', `${l.nguoi || l.ten}:${ky.length}`);
  return {ds, cho};
});
// Lễ tân xem lại toàn bộ ảnh hồ sơ của lần đến (bản mã bằng khoá bàn giao), kèm phiếu còn thiếu
R('POST', '/api/bg/:token/ky-xem', async ({req, params, body}) => {
  const l = bgLink(params.token, req), k = bgKhoa();
  if (l.vai !== 'le_tan' || !k) throw new Loi(403, 'Chỉ lễ tân xem ảnh hồ sơ');
  const ma = kiemMaBg(body.ma_kh), g = gocKy(body.goc_id, ma), cat = new Map(phieuKy().map(x => [x.id, x]));
  const ds = await Promise.all(q('SELECT id,phieu_id,vai,nguoi,luc,tra,tra_ly_do,tra_nguoi FROM bg_ky WHERE goc_id=? ORDER BY luc', g.id).map(async r => ({
    ky_id: r.id, phieu_id: r.phieu_id, ten: cat.get(r.phieu_id)?.ten || '(phiếu đã xoá khỏi danh mục)', vai: r.vai, nguoi: r.nguoi, luc: r.luc, tra: r.tra || 0, tra_ly_do: r.tra_ly_do, tra_nguoi: r.tra_nguoi,
    anh: await Promise.all(q('SELECT env FROM bg_ky_k WHERE ky_id=? AND kid=?', r.id, k.kid).map(a => envDay(pjs(a.env))))})));
  audit(req, null, 'bg_ky_xem', `${l.nguoi || l.ten}:${g.id}`);
  return {ds, thieu: kyThieu(g.id), ht: kyCua(g.id).ht};
});
// Lễ tân trả lại ảnh không đạt (mờ, thiếu chữ ký bác sĩ...): phiếu tính là thiếu, bot báo người chụp làm lại
R('POST', '/api/bg/:token/ky-tra', ({req, params, body}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'le_tan') throw new Loi(403, 'Chỉ lễ tân trả lại ảnh hồ sơ');
  demGui(req);
  const nguoi = l.nguoi || str(body.nguoi, 60)?.trim(); if (!nguoi || nguoi.length < 2) throw new Loi(400, 'Ghi tên lễ tân');
  const ly = str(body.ly_do, 200)?.trim(); if (!ly || ly.length < 3) throw new Loi(400, 'Ghi lý do trả lại (vd thiếu chữ ký bác sĩ)');
  const ma = kiemMaBg(body.ma_kh), g = gocKy(body.goc_id, ma), pid = Number(body.phieu_id), c = phieuKy().find(x => x.id === pid);
  const chup = q('SELECT DISTINCT vai,nguoi FROM bg_ky WHERE goc_id=? AND phieu_id=? AND tra=0', g.id, pid), nguoiChup = [...new Set(chup.map(r => KY_TEN_VAI[r.vai] + ' ' + r.nguoi))];
  if (!nguoiChup.length) throw new Loi(404, 'Phiếu này chưa có ảnh hoặc đã trả lại rồi');
  const luc = now();
  run('UPDATE bg_ky SET tra=1, tra_ly_do=?, tra_nguoi=?, tra_luc=? WHERE goc_id=? AND phieu_id=? AND tra=0', ly, nguoi, luc, g.id, pid);
  // mở lại hồ sơ (nếu đã đóng) để hiện ở mục bổ sung của người phụ trách
  const baoT = tenBao(baoCua(body.bao).ten) ? htBao(ma, baoCua(body.bao).ten) : null;
  run('INSERT INTO bg_ht(goc_id,ma_tra,nguoi,luc,xong,thu_luc,bao) VALUES(?,?,?,?,0,?,?) ON CONFLICT(goc_id) DO UPDATE SET xong=0, thu_luc=excluded.thu_luc, bao=COALESCE(excluded.bao, bg_ht.bao)', g.id, g.ma_tra, nguoi, luc, luc, baoT);
  bgBaoNhom(`↩️ Lễ tân ${nguoi} trả lại ảnh "${c?.ten || 'phiếu'}" của hồ sơ ${htTen(g.id) || ma}: ${ly}.\n${nguoiChup.join(', ')} chụp lại, gửi ở mục "Phiếu khách ký cần bổ sung" trên link của mình.`, false, true);
  for (const r of chup) nhacRieng(r.vai, r.nguoi, `↩️ Lễ tân ${nguoi} trả lại ảnh "${c?.ten || 'phiếu'}" của hồ sơ ${htTen(g.id) || ma}: ${ly}. Bấm nút dưới, mục "Phiếu khách ký cần bổ sung" để chụp lại.`);
  return {ok: true, thieu: kyThieu(g.id)};
});
// Hồ sơ đã bấm đóng mà còn thiếu phiếu (60 ngày), lọc theo bộ phận
function kyCanBoSung(vai, kid) {
  return q('SELECT h.goc_id,h.nguoi,h.thu_luc,h.bao,p.env_k,p.ngay FROM bg_ht h JOIN bg_phieu p ON p.id=h.goc_id WHERE h.xong=0 AND h.thu_luc>? ORDER BY h.thu_luc DESC LIMIT 200', now() - 60 * 864e5)
    .map(r => ({goc_id: r.goc_id, dd: r.nguoi, luc: r.thu_luc, ngay: r.ngay, bao: r.bao || '', env_k: kid === undefined ? pjs(r.env_k) : envKid(r.env_k, kid), thieu: kyThieu(r.goc_id).filter(x => !vai || x.vai === vai)}))
    .filter(r => r.thieu.length);
}
// chủ 27/12: mã KH + tên khách lưu kèm phiếu (mã hoá bằng khoá máy chủ) để bot tổng hợp hồ sơ thiếu lúc 22h; so_am = số ghi âm gửi trên form
function luuBaoK(id, ma, ten, soAm) {
  const n = Math.max(0, Math.min(20, Number(soAm) || 0));
  run('UPDATE bg_phieu SET bao_k=COALESCE(?, bao_k), so_am=COALESCE(so_am,0)+? WHERE id=?', ma ? maHoaMay(htBao(ma, ten)) : null, n, id);
}
// nhóm BMCM chỉ khi có điều dưỡng thiếu; tư vấn ở nhóm BÀN GIAO (kiểm thành viên 27/12)
const BO_PHAN_NHOM = {tele: 'bg_nhom_tele', cskh: 'bg_nhom_tele', le_tan: 'bg_nhom_lt', dv: 'bg_nhom_tele', dd: 'bg_nhom_bmcm'};
const TEN_VAI_TH = {tele: 'Tele', cskh: 'CSKH', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};
// Tổng hợp hồ sơ khách hôm nay + hôm qua (hạn bổ sung hết ngày hôm sau) chưa đóng: chỉ báo nhóm có bộ phận đang thiếu, tag tên.
// Đủ hết thì cảm ơn mọi người ở tất cả các nhóm. Trả về nội dung đã gửi (để test).
function bgTongHopHoSo(ngay, gui = true, chiGoc = null) {
  const homQua = congNgayBg(ngay, -1);
  // khách lễ tân đã đóng hồ sơ vẫn quét, nhưng chỉ kiểm phiếu công điều dưỡng (chủ 28/12)
  const goc = q(`SELECT g.id,g.ngay,g.ma_tra,g.luc,EXISTS (SELECT 1 FROM bg_ht h WHERE h.goc_id=g.id AND h.xong=1) xong, EXISTS (SELECT 1 FROM bg_ht h WHERE h.goc_id=g.id) bam FROM bg_phieu g WHERE g.cha_id IS NULL AND ${chiGoc ? 'g.id=?' : 'g.ngay IN (?,?,?)'} AND EXISTS (SELECT 1 FROM bg_phieu c WHERE c.cha_id=g.id AND c.buoc='le_tan') ORDER BY g.luc`, ...(chiGoc ? [chiGoc] : [homQua, ngay, congNgayBg(ngay, 1)]));
  const tongHomNay = q1("SELECT COUNT(*) n FROM bg_phieu g WHERE g.cha_id IS NULL AND g.ngay=? AND EXISTS (SELECT 1 FROM bg_phieu c WHERE c.cha_id=g.id AND c.buoc='le_tan')", ngay).n;
  const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tag = (vai, ten) => { const r = q1('SELECT tg_id FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND tg_id IS NOT NULL LIMIT 1', vai, ten); return r ? `<b><a href="tg://user?id=${esc(r.tg_id)}">${esc(ten)}</a></b>` : `<b>${esc(ten)}</b>`; };
  const khoi = [], nhomCan = new Set(), rieng = new Map(), ct = [];
  for (const g of goc) {
    const ps = q("SELECT id,buoc,nguoi,thu_sau,da_thu_luc,co_bill,con_no,hen_thu,thu_du,so_am,bao_k,luc,COALESCE(thieu_gt,0) thieu_gt FROM bg_phieu WHERE id=? OR cha_id=? ORDER BY luc", g.id, g.id);
    const thieu = new Map(); // vai|nguoi -> [mục]
    const them = (vai, nguoi, muc) => { if (!nguoi) return; const k = vai + '|' + nguoi; if (!thieu.has(k)) thieu.set(k, []); if (!thieu.get(k).includes(muc)) thieu.get(k).push(muc); };
    // chủ 28/12: khách tái khám (tele gửi từ link CSKH hoặc điều dưỡng gửi mục tái khám) không nhắc hồ sơ giấy hay ảnh trước/sau; ảnh tái khám đã bắt buộc lúc điều dưỡng gửi mục tái khám
    const gocTele = ps.find(p => p.id === g.id && p.buoc === 'tele');
    const laTk = (gocTele && q1('SELECT l.vai FROM bg_phieu p JOIN bg_link l ON l.token=p.token WHERE p.id=?', g.id)?.vai === 'cskh')
      || !!q1("SELECT 1 x FROM bg_phieu WHERE (id=? OR cha_id=?) AND buoc='dd' AND muc='tai_kham' LIMIT 1", g.id, g.id);
    if (!g.xong && !laTk) for (const x of kyThieu(g.id)) for (const n of x.nguoi) them(x.vai, n, 'ảnh ' + x.ten + (x.tra ? ' (bị trả lại)' : ''));
    // chủ 28/12: mọi mục phải gửi tệp (bill, ghi âm, CCCD) đều phải bổ sung đủ, kể cả hồ sơ lễ tân đã bấm đóng
    // chủ 28/12: khách cũ đã có hồ sơ giấy tờ trong app từ lần trước thì không nhắc CCCD nữa
    const coHsCu = laTk || !!q1("SELECT 1 x FROM records WHERE loai='giay_to' AND ma_kh_tra=? AND luc<? LIMIT 1", g.ma_tra, g.luc - 864e5);
    for (const p of ps) if (p.buoc === 'le_tan' && p.thieu_gt && !coHsCu) them('le_tan', p.nguoi, 'ảnh CCCD / giấy tờ khách (lúc đến khách không mang)');
    for (const p of ps.filter(p => p.buoc === 'dv' || p.buoc === 'dd')) {
      if (p.thu_sau && !p.da_thu_luc && !p.con_no) them(p.buoc, p.nguoi, p.thu_du ? 'ảnh bill' : p.co_bill ? 'xác nhận đã thu' : 'CHƯA THU TIỀN');
    }
    // chủ 28/12: khách đã chốt dịch vụ (tư vấn hoặc điều dưỡng bán) mà chưa có phiếu công điều dưỡng (PTV, phụ mổ, chạy ngoài)
    let bao0 = ''; for (const p of [...ps].reverse()) if (p.bao_k) { try { bao0 = giaiMay(p.bao_k); break; } catch {} }
    const ma0 = chuanMa(bao0.split(' - ')[0] || '');
    const chot = q1("SELECT 1 x FROM bg_phieu WHERE (id=? OR cha_id=?) AND (buoc='dv' OR (buoc='dd' AND muc='upsale')) AND COALESCE(khong_chot,0)=0 LIMIT 1", g.id, g.id);
    if (ma0 && chot && !q("SELECT ma_kh FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai NOT IN ('huy','tu_choi') AND luc>=?", g.luc - 864e5).some(r => chuanMa(r.ma_kh) === ma0)) {
      const dd = [...new Set(ps.filter(p => p.buoc === 'dd').map(p => p.nguoi))];
      const ai = dd.length ? dd : q("SELECT nguoi FROM bg_link WHERE vai='dd' AND COALESCE(lead,0)=1 AND thu_hoi=0 AND nguoi IS NOT NULL").map(r => r.nguoi);
      for (const n of (ai.length ? ai : ['Điều dưỡng'])) them('dd', n, 'phiếu công (PTV, phụ mổ, chạy ngoài)');
    }
    // chủ 28/12: khách đã chốt dịch vụ thì phải có phiếu bán sản phẩm (chốt, không chốt, hẹn lại hay khách về không tư vấn)
    if (chot && g.ngay >= '2026-12-28' && !q1("SELECT 1 x FROM bg_phieu WHERE (id=? OR cha_id=?) AND buoc='dd' AND muc='san_pham' LIMIT 1", g.id, g.id)) {
      const dd = [...new Set(ps.filter(p => p.buoc === 'dd').map(p => p.nguoi))];
      const ai = dd.length ? dd : q("SELECT nguoi FROM bg_link WHERE vai='dd' AND COALESCE(lead,0)=1 AND thu_hoi=0 AND nguoi IS NOT NULL").map(r => r.nguoi);
      for (const n of (ai.length ? ai : ['Điều dưỡng'])) them('dd', n, 'phiếu bán sản phẩm (bán được, không bán được hay khách về không tư vấn đều phải gửi)');
    }
    // chủ 29/12: khách CSKH hẹn tái khám đã qua lễ tân mà điều dưỡng chưa gửi phiếu tái khám (kèm ảnh) thì nhắc điều dưỡng
    if (gocTele && g.ngay >= '2026-12-29' && ps.some(p => p.buoc === 'le_tan') && q1('SELECT l.vai FROM bg_phieu p JOIN bg_link l ON l.token=p.token WHERE p.id=?', g.id)?.vai === 'cskh'
      && !q1("SELECT 1 x FROM bg_phieu WHERE (id=? OR cha_id=?) AND buoc='dd' AND muc='tai_kham' LIMIT 1", g.id, g.id)) {
      const dd = [...new Set(ps.filter(p => p.buoc === 'dd').map(p => p.nguoi))];
      const ai = dd.length ? dd : q("SELECT nguoi FROM bg_link WHERE vai='dd' AND COALESCE(lead,0)=1 AND thu_hoi=0 AND nguoi IS NOT NULL").map(r => r.nguoi);
      for (const n of (ai.length ? ai : ['Điều dưỡng'])) them('dd', n, 'phiếu tái khám (kèm ảnh tái khám) cho khách CSKH hẹn tái khám');
    }
    // chủ 28/12: mỗi vòng tư vấn phải có ghi âm riêng (vòng 2 có ghi âm không thay được vòng 1)
    const coAmTg = !!q1("SELECT 1 x FROM records WHERE loai='giay_to' AND ma_kh_tra=? AND luc>=? AND tong LIKE '%5460837896%' LIMIT 1", g.ma_tra, g.luc);
    const dvs = ps.filter(p => p.buoc === 'dv'), nhieuVong = dvs.length > 1;
    if (!coAmTg) for (const p of dvs) if (!(p.so_am > 0)) them('dv', p.nguoi, 'ghi âm tư vấn' + (nhieuVong ? ` vòng ${dvs.indexOf(p) + 1}` : ''));
    const lt = ps.find(p => p.buoc === 'le_tan');
    if (!thieu.size && lt && !g.xong && !laTk) them('le_tan', lt.nguoi, 'bấm "Hoàn thiện hồ sơ" (đã đủ giấy tờ)');
    if (!thieu.size) continue;
    let bao = ''; for (const p of [...ps].reverse()) if (p.bao_k) { try { bao = giaiMay(p.bao_k); break; } catch {} }
    const [ma, ...tenP] = bao.split(' - '), ten = tenP.join(' - ');
    const dau = bao ? `${mauKh(ma) ? mauKh(ma) + ' ' : '🟡 '}<b>${esc(ma)}</b> - <b><i>${esc(ten || '(chưa ghi tên)')}</i></b>` : `🟡 <b>Khách lễ tân ${esc(lt?.nguoi || '')} tiếp nhận ${gioPhutVN(lt?.luc || g.luc)}</b>`;
    const dong = [...thieu].map(([k, ds]) => { const [vai, n] = k.split('|'); nhomCan.add(keyGet(BO_PHAN_NHOM[vai] || 'bg_nhom_tele')); const r = rieng.get(k) || []; r.push(`- ${bao || 'Khách tiếp nhận ' + gioPhutVN(lt?.luc || g.luc)}${g.ngay !== ngay ? ' (ngày ' + ngayVi(g.ngay) + ')' : ''}: ${ds.join(', ')}`); rieng.set(k, r); return `- ${TEN_VAI_TH[vai] || vai} ${tag(vai, n)}: thiếu ${esc(ds.join(', '))}`; });
    ct.push({goc: g.id, bam: g.bam ? 1 : 0, tk: laTk ? 1 : 0, ma: ma || '', ten: ten || '', ngay: g.ngay, luc: lt?.luc || g.luc, lt: lt?.nguoi || '', dong: [...thieu].map(([k, muc]) => { const [vai, nguoi] = k.split('|'); return {vai, nguoi, muc}; })});
    khoi.push(`${dau}${g.ngay !== ngay ? ` (khách ngày ${ngayVi(g.ngay)}, hạn hết hôm nay)` : ''}\n${dong.join('\n')}`);
  }
  if (chiGoc) return {ct};
  const nhomTat = [...new Set(Object.values(BO_PHAN_NHOM).map(keyGet).filter(Boolean))];
  let text, chats;
  if (khoi.length) {
    text = `📋 <b>HỒ SƠ KHÁCH NGÀY ${ngayVi(ngay)} CÒN THIẾU</b>\nHạn bổ sung: <b>hết ngày ${ngayVi(congNgayBg(ngay, 1))}</b>, quá hạn hồ sơ bị khoá, phải báo quản lý.\n\n${khoi.join('\n\n')}\n\nMọi người bổ sung trên form (nút 🎙️ Bổ sung tệp / Sửa phiếu, mục "Phiếu khách ký cần bổ sung") để đóng hồ sơ nhé.`;
    chats = [...nhomCan].filter(Boolean);
  } else if (tongHomNay) {
    if (gui) keySet('bg_cam_on_' + ngay, '1');
    text = `🎉 <b>HỒ SƠ KHÁCH NGÀY ${ngayVi(ngay)} ĐÃ HOÀN TẤT ĐỦ</b>\nHôm nay có <b>${tongHomNay} khách</b>, tất cả hồ sơ đã đủ giấy tờ, ghi âm và bill.\nCảm ơn toàn thể anh chị em tele, lễ tân, tư vấn, điều dưỡng đã vất vả cả một ngày làm việc. Chúc mọi người buổi tối nghỉ ngơi thật tốt! 💪`;
    chats = nhomTat;
  } else return gui ? null : {text: '', chats: [], rieng: [], ct};
  if (!gui) return {text, chats, rieng: [...rieng], ct};
  if (botGoi) for (const c of chats) botGoi('sendMessage', {chat_id: c, text, parse_mode: 'HTML', ...(khoi.length ? nutMoBot() : {})}).catch(e => console.log('[bg] không gửi được tổng hợp', e.message));
  for (const [k, ds] of rieng) { const [vai, n] = k.split('|'); nhacRieng(vai, n, `📋 ${n} ơi, hồ sơ khách còn thiếu phần của bạn (hạn hết ngày ${ngayVi(congNgayBg(ngay, 1))}):\n${ds.slice(0, 20).join('\n')}\nBấm nút dưới để bổ sung.`); }
  return {text, chats};
}
// chủ 28/12: thiếu tệp đính kèm (ảnh giấy tờ ký, CCCD, bill, ghi âm) thì nhắc bù theo bậc, mỗi bậc cách 30 phút:
// lần 1 và 2 nhắn riêng người thiếu, lần 3 nhắn riêng lead bộ phận, lần 4 nhắc trên nhóm (tag người thiếu + lead).
// Thấy thiếu 15 phút mới nhắc lần 1 (cho người ta kịp gửi bù). Chỉ nhắc 7h-22h. Bổ sung xong thì dừng.
db.exec('CREATE TABLE IF NOT EXISTS bg_nhac_thieu(k TEXT PRIMARY KEY, dau INTEGER NOT NULL, lan INTEGER DEFAULT 0, cuoi INTEGER)');
const NHAC_THIEU_MUC = /^ảnh |ghi âm|CCCD|^phiếu tái khám/i;
// chủ 28/12: đã bổ sung thì SỬA lại chính tin nhắc cũ (gạch ✅ từng dòng), không nhắn thêm tin mới. Nội dung tin mã hoá máy.
db.exec('CREATE TABLE IF NOT EXISTS bg_nhac_tin(id INTEGER PRIMARY KEY, kenh TEXT NOT NULL, chat TEXT NOT NULL, msg INTEGER NOT NULL, enc TEXT NOT NULL, xong INTEGER DEFAULT 0, luc INTEGER NOT NULL)');
function luuNhacTin(kenh, chat, msg, j) { run('INSERT INTO bg_nhac_tin(kenh,chat,msg,enc,luc) VALUES(?,?,?,?,?)', kenh, String(chat), +msg, maHoaMay(JSON.stringify({...j, da: []})), now()); }
function veNhacTin(j) {
  const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), e = j.html ? esc : v => v;
  const het = j.dong.every(x => j.da.includes(x.k));
  const dong = j.dong.map(x => j.da.includes(x.k) ? '✅ ' + e(x.t.replace(/^- /, '')) + ' (đã bổ sung)' : e(x.t)).join('\n');
  return (het ? (j.html ? '✅ <b>ĐÃ BỔ SUNG ĐỦ</b>\n' : '✅ ĐÃ BỔ SUNG ĐỦ\n') : '') + j.dau + '\n' + dong + (!het && j.cuoi ? '\n' + j.cuoi : '');
}
function suaNhacTin(con, homQua) {
  run('DELETE FROM bg_nhac_tin WHERE luc<?', now() - 4 * 864e5);
  // so theo khách + mục (không theo người), đổi người phụ trách cũng không bị tính là đã bổ sung
  const mm = k => { const a = k.split('|'); return a[0] + '|' + a.slice(3).join('|'); }, conMm = new Set([...con.keys()].map(mm));
  for (const r of q('SELECT id,kenh,chat,msg,enc FROM bg_nhac_tin WHERE xong=0')) {
    let j; try { j = JSON.parse(giaiMay(r.enc)); } catch { run('UPDATE bg_nhac_tin SET xong=1 WHERE id=?', r.id); continue; }
    let doi = false;
    for (const x of j.dong) if (!j.da.includes(x.k) && !conMm.has(mm(x.k)) && (!x.ngay || x.ngay >= homQua)) { j.da.push(x.k); doi = true; }
    const het = j.dong.every(x => j.da.includes(x.k)), cu = j.dong.every(x => j.da.includes(x.k) || (x.ngay && x.ngay < homQua));
    if (doi) {
      const body = {chat_id: r.chat, message_id: r.msg, text: veNhacTin(j), ...(j.html ? {parse_mode: 'HTML'} : {}), ...(j.nut && !het ? {reply_markup: nutBoSung()} : {})};
      const c = r.kenh === 'tgm' ? tgmDoc() : null;
      const p = r.kenh === 'tgm' ? (c?.token ? tgmGoi(c.token, 'editMessageText', body) : null) : botGoi ? botGoi('editMessageText', body) : null;
      p?.catch(e => console.log('[bg] không sửa được tin nhắc', e.message));
    }
    run('UPDATE bg_nhac_tin SET enc=?, xong=? WHERE id=?', doi ? maHoaMay(JSON.stringify(j)) : r.enc, het || cu ? 1 : 0, r.id);
  }
}
// chủ 28/12: câu nhắn thêm cuối tin nhắc (bot mới chạy), key bg_nhac_loi = {text, den(ms)}
function loiNhac() { try { const j = JSON.parse(keyGet('bg_nhac_loi') || 'null'); return j && j.text && now() < Number(j.den || 0) ? String(j.text) : ''; } catch { return ''; } }
// thu=true: chỉ XEM TRƯỚC sẽ nhắc ai cái gì (Javis rà trước khi bot gửi), không gửi, không ghi gì.
function nhacThieuTep(ep = false, thu = false) {
  const gio = new Date(now() + 7 * 3600e3).getUTCHours();
  const ct = (bgTongHopHoSo(ngayVN(), false) || {ct: []}).ct || [];
  // chủ 28/12: chỉ nhắc sau khi lễ tân bấm Hoàn thiện hồ sơ (lúc đó mọi bộ phận đã gửi xong phiếu), kể cả khách tái khám. Lễ tân quên bấm thì sáng hôm sau nhắc hồ sơ ngày hôm trước.
  const homNay = ngayVN(), tatCa = new Map(), con = new Map();
  for (const c of ct) for (const d of c.dong) for (const m of [].concat(d.muc)) if (NHAC_THIEU_MUC.test(m)) {
    const k = [c.ma || 'L' + c.luc, d.vai, d.nguoi, m].join('|'), v = {...d, muc: m, ma: c.ma, ten: c.ten, ngay: c.ngay};
    tatCa.set(k, v);
    // chủ 29/12: khách tái khám không cần lễ tân bấm Hoàn thiện; phiếu tái khám nhắc điều dưỡng khi lễ tân nhận khách đã quá 2 tiếng
    if (c.bam || c.ngay < homNay || (/^phiếu tái khám/i.test(m) && now() - c.luc > 2 * 3600e3)) con.set(k, v);
  }
  // chủ 28/12: ai bổ sung/sửa thì sửa tin nhắc cũ NGAY, kể cả lúc đang tạm dừng nhắc hay ngoài giờ
  if (!thu) try { suaNhacTin(tatCa, congNgayBg(homNay, -1)); } catch (e) { console.log('[bg] sửa tin nhắc lỗi', e.message); }
  if (!ep && !thu && (gio < 7 || gio >= 22)) return null;
  if (!ep && !thu && now() < Number(keyGet('bg_nhac_tu') || 0)) return null; // chủ tạm dừng nhắc tới mốc này
  // chủ 28/12: KHÔNG tự gửi nhắc theo lịch khi chưa rà. Chỉ dòng Javis đã rà và duyệt (key bg_nhac_ok = {k: hạn ms}) mới được nhắc.
  const okN = (() => { try { return JSON.parse(keyGet('bg_nhac_ok') || '{}'); } catch { return {}; } })();
  if (thu) return [...con].map(([k, d]) => { const r = q1('SELECT lan FROM bg_nhac_thieu WHERE k=?', k); return {k, duyet: Number(okN[k] || 0) > now(), bac: (r?.lan || 0) + 1, vai: d.vai, nguoi: d.nguoi, ma: d.ma, ten: d.ten, ngay: d.ngay, muc: d.muc}; }).filter(x => x.bac <= 4);
  for (const r of q('SELECT k FROM bg_nhac_thieu')) if (!tatCa.has(r.k)) run('DELETE FROM bg_nhac_thieu WHERE k=?', r.k);
  const den = new Map(); // bậc|vai|nguoi -> [dòng]
  for (const [k, d] of con) {
    if (!(Number(okN[k] || 0) > now())) continue;
    run('INSERT OR IGNORE INTO bg_nhac_thieu(k,dau,lan,cuoi) VALUES(?,?,0,?)', k, now(), now());
    const r = q1('SELECT dau,lan,cuoi FROM bg_nhac_thieu WHERE k=?', k);
    if (r.lan >= 4 || now() - (r.lan ? r.cuoi : r.dau) < (r.lan ? 30 : 15) * 60e3) continue;
    const bac = r.lan + 1, kk = bac + '|' + d.vai + '|' + d.nguoi;
    if (!den.has(kk)) den.set(kk, []);
    den.get(kk).push({k, ngay: d.ngay, dong: `- ${d.ma ? d.ma + ' - ' + (d.ten || '(chưa ghi tên)') : 'Khách chưa có mã'}: ${d.muc}`});
  }
  const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tag = (vai, ten) => { const r = q1('SELECT tg_id FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND tg_id IS NOT NULL LIMIT 1', vai, ten); return r ? `<b><a href="tg://user?id=${esc(r.tg_id)}">${esc(ten)}</a></b>` : `<b>${esc(ten)}</b>`; };
  const leadCua = (vai, nguoi) => { const t = q1('SELECT team FROM bg_link WHERE vai=? AND nguoi=? AND thu_hoi=0 AND team IS NOT NULL LIMIT 1', vai, nguoi)?.team;
    const ds = q("SELECT DISTINCT nguoi, team FROM bg_link WHERE vai=? AND COALESCE(lead,0)=1 AND thu_hoi=0 AND nguoi IS NOT NULL AND nguoi<>?", vai, nguoi);
    return (t && ds.filter(x => x.team === t).length ? ds.filter(x => x.team === t) : ds).map(x => x.nguoi); };
  const kq = [];
  for (const [kk, ds] of den) {
    const [bac, vai, n] = [+kk.split('|')[0], kk.split('|')[1], kk.split('|').slice(2).join('|')];
    const dong = ds.map(x => x.dong).join('\n'), bp = TEN_VAI_TH[vai] || vai, leads = leadCua(vai, n);
    const dongJ = ds.map(x => ({k: x.k, t: x.dong, ngay: x.ngay}));
    const goi = (vaiG, ai, dau, cuoi) => (cuoi = [cuoi, loiNhac()].filter(Boolean).join('\n'), nhacRieng(vaiG, ai, `${dau}\n${dong}${cuoi ? '\n' + cuoi : ''}`, (chat, msg) => luuNhacTin('tgm', chat, msg, {dau, cuoi, nut: 1, dong: dongJ})));
    let gui = false;
    if (bac <= 2) gui = goi(vai, n, `📎 ${n} ơi, hồ sơ khách còn thiếu tệp của bạn (nhắc lần ${bac}):`, `Bấm nút dưới, vào 🎙️ Bổ sung tệp hoặc Sửa phiếu để gửi bù.${bac === 2 ? '\nSau 30 phút nữa chưa bổ sung, bot sẽ báo lead bộ phận.' : ''}`);
    else if (bac === 3 && leads.length) { for (const ld of leads) gui = goi(vai, ld, `⚠️ ${bp} ${n} đã được bot nhắc 2 lần nhưng chưa bổ sung tệp:`, 'Nhờ lead nhắc giúp. Sau 30 phút nữa chưa xong, bot sẽ nhắc trên nhóm.') || gui; }
    else { const nhom = keyGet(BO_PHAN_NHOM[vai] || 'bg_nhom_tele');
      if (nhom && botGoi) {
        const dau = `🔔 <b>NHẮC BỔ SUNG HỒ SƠ</b>\n${tag(vai, n)} (${esc(bp)}) đã được nhắc riêng nhiều lần nhưng chưa gửi đủ tệp:`, cuoi = [leads.length ? `Lead ${leads.map(x => tag(vai, x)).join(', ')} hỗ trợ nhắc giúp.` : '', esc(loiNhac())].filter(Boolean).join('\n');
        botGoi('sendMessage', {chat_id: nhom, text: `${dau}\n${esc(dong)}${cuoi ? '\n' + cuoi : ''}`, parse_mode: 'HTML'}).then(m => { if (m?.message_id) luuNhacTin('bot', nhom, m.message_id, {dau, cuoi, html: 1, dong: dongJ}); }).catch(e => console.log('[bg] không nhắc nhóm thiếu tệp', e.message)); gui = true; } }
    for (const x of ds) run('UPDATE bg_nhac_thieu SET lan=?, cuoi=? WHERE k=?', bac === 3 && !leads.length ? 4 : bac, now(), x.k);
    kq.push({bac: bac === 3 && !leads.length ? 4 : bac, vai, nguoi: n, so: ds.length, gui});
  }
  return kq;
}
export const _nhacThieuTep = nhacThieuTep;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) setInterval(() => { try { const r = nhacThieuTep(); if (r?.length) console.log('[bg] nhắc thiếu tệp', JSON.stringify(r)); } catch (e) { console.error('[bg] nhắc thiếu tệp', e.message); } }, 60e3).unref();
// Sau tin tổng hợp 22h, khi lễ tân hoàn thiện hồ sơ cuối cùng của ngày (kể cả sang hôm sau) thì cảm ơn 1 lần.
// Hoàn thiện sang ngày hôm sau: không chúc buổi tối.
function bgCamOn(ngay) {
  if (!ngay || keyGet('bg_cam_on_' + ngay) || (keyGet('bg_bao_ngay') || '') < ngay) return null;
  const r = q1("SELECT COUNT(*) n, SUM(NOT EXISTS (SELECT 1 FROM bg_ht h WHERE h.goc_id=g.id AND h.xong=1)) con FROM bg_phieu g WHERE g.cha_id IS NULL AND g.ngay=? AND EXISTS (SELECT 1 FROM bg_phieu c WHERE c.cha_id=g.id AND c.buoc='le_tan')", ngay);
  if (!r.n || r.con) return null;
  keySet('bg_cam_on_' + ngay, '1');
  const cungNgay = ngayVN() === ngay;
  const text = cungNgay
    ? `🎉 <b>HỒ SƠ KHÁCH NGÀY ${ngayVi(ngay)} ĐÃ HOÀN TẤT ĐỦ</b>\nHôm nay có <b>${r.n} khách</b>, tất cả hồ sơ đã đủ giấy tờ, ghi âm và bill.\nCảm ơn toàn thể anh chị em tele, lễ tân, tư vấn, điều dưỡng đã vất vả cả một ngày làm việc. Chúc mọi người buổi tối nghỉ ngơi thật tốt! 💪`
    : `🎉 <b>HỒ SƠ KHÁCH NGÀY ${ngayVi(ngay)} ĐÃ HOÀN TẤT ĐỦ</b>\nNgày ${ngayVi(ngay)} có <b>${r.n} khách</b>, các phần còn thiếu đã được bổ sung đủ, toàn bộ hồ sơ đã đóng.\nCảm ơn toàn thể anh chị em tele, lễ tân, tư vấn, điều dưỡng đã vất vả và bổ sung kịp hạn! 💪`;
  const chats = [...new Set(Object.values(BO_PHAN_NHOM).map(keyGet).filter(Boolean))];
  if (botGoi) for (const c of chats) botGoi('sendMessage', {chat_id: c, text, parse_mode: 'HTML'}).catch(e => console.log('[bg] không gửi được cảm ơn', e.message));
  return {text, chats};
}
function bgBaoCuoiNgay() {
  const gioVN = new Date(now() + 7 * 3600e3).getUTCHours();
  if (gioVN < 22) return;
  const ngay = ngayVN(); // trước 0h vẫn là ngày hiện tại (sau 19h ngayLam đã sang hôm sau, nên dùng ngày dương lịch)
  if (keyGet('bg_bao_ngay') === ngay) return;
  const kt = kyCanBoSung(null);
  // chủ 28/12: nhắc thiếu chỉ sau khi lễ tân bấm Hoàn thiện + 8h sáng hôm sau; 22h KHÔNG gửi danh sách thiếu nữa, chỉ gửi lời cảm ơn khi đủ hết
  try { const r0 = bgTongHopHoSo(ngay, false); if (r0?.text?.startsWith('🎉')) bgTongHopHoSo(ngay); } catch (e) { console.error('[bg] tổng hợp 22h', e.message); }
  const n = q1("SELECT COUNT(*) n FROM bg_phieu p WHERE ngay=? AND buoc='tele' AND NOT EXISTS (SELECT 1 FROM bg_link l WHERE l.token=p.token AND l.vai='cskh')", ngay).n;
  keySet('bg_bao_ngay', ngay);
  const ct = q1("SELECT SUM(con_no=0) bill, SUM(con_no=1) no, SUM(con_no=1 AND hen_thu<=?) qua FROM bg_phieu WHERE buoc IN ('dv','dd') AND thu_sau=1 AND da_thu_luc IS NULL AND luc>?", ngay, now() - 90 * 864e5);
  for (const r of kt) for (const x of r.thieu) for (const n of x.nguoi) nhacGhi({bo_phan: (KY_TEN_VAI[x.vai] || x.vai).replace(/^./, c => c.toUpperCase()), nguoi: n, loai: 'thieu_ky', ma: `ky:${r.goc_id}:${x.vai}`, noi_dung: `hồ sơ ${r.bao ? r.bao + ', ' : ''}ngày ${ngayVi(r.ngay)}`});
  for (const x of q("SELECT id, buoc, nguoi, ngay FROM bg_phieu WHERE buoc IN ('dv','dd') AND thu_sau=1 AND da_thu_luc IS NULL AND con_no=0 AND luc>?", now() - 90 * 864e5))
    nhacGhi({bo_phan: x.buoc === 'dv' ? 'Tư vấn' : 'Điều dưỡng', nguoi: x.nguoi, loai: 'chua_bill', ma: 'bill:' + x.id, noi_dung: `phiếu ngày ${ngayVi(x.ngay)} ghi đã thu nhưng chưa có bill`});
  if (ct.bill || ct.no) baoTelegram(`Thu tiền: ${ct.bill || 0} khách đã ghi tiền thu nhưng chưa có bill (chưa tính là đã thu), ${ct.no || 0} khách còn nợ${ct.qua ? `, trong đó ${ct.qua} khách đến/quá ngày hẹn thu` : ''}. Xem tab Bàn giao, mục Chờ thu.`);
  if (!n) return;
  const thieu = q("SELECT p.nguoi FROM bg_phieu p WHERE p.ngay=? AND p.buoc='tele' AND NOT EXISTS (SELECT 1 FROM bg_link l WHERE l.token=p.token AND l.vai='cskh') AND NOT EXISTS (SELECT 1 FROM bg_phieu d WHERE d.buoc='dv' AND d.cha_id=p.id)", ngay);
  for (const x of thieu) nhacGhi({bo_phan: 'Tư vấn', nguoi: 'Tư vấn trong ngày', loai: 'thieu_dv', ma: `dv:${ngay}:${x.nguoi}`, noi_dung: `khách của tele ${x.nguoi}`});
  if (thieu.length) baoTelegram(`Bàn giao ${ngay.split('-').reverse().slice(0, 2).join('/')}: ${n} khách tele bàn giao, ${thieu.length} khách CHƯA có phần tư vấn bàn giao dịch vụ (tele: ${[...new Set(thieu.map(x => x.nguoi))].join(', ')}). Xem chi tiết ở tab Bàn giao.`);
}
const phieuDong = db.prepare(`SELECT d.id, d.vt_id, d.loai, d.sl, CASE WHEN d.huy=2 THEN 0 ELSE d.huy END huy, d.huy_ly_do, v.ten, v.dvt FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? ORDER BY d.huy, d.id`);
R('GET', '/api/kho/de-xuat', ({req, url}) => {
  const p = canDangNhap(req, {roles: LAP_PHIEU});
  const tt = url.searchParams.get('trang_thai'), truoc = Number(url.searchParams.get('truoc')) || now() + 864e5;
  const n = Math.min(100, Math.max(1, Number(url.searchParams.get('n')) || 30));
  const dk = ['luc<?'], th = [truoc];
  if (['cho_duyet', 'cho_xuat', 'da_xuat', 'da_dung', 'tu_choi', 'huy'].includes(tt)) { dk.push('trang_thai=?'); th.push(tt); }
  if (!coVai(p.u, XUAT_PHIEU)) { dk.push('lap_boi=?'); th.push(p.u.id); }
  const rows = q(`SELECT * FROM kho_phieu WHERE ${dk.join(' AND ')} ORDER BY luc DESC LIMIT ?`, ...th, n);
  const cho = q1(`SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_xuat'${coVai(p.u, XUAT_PHIEU) ? '' : ' AND lap_boi=' + Number(p.u.id)}`).n;
  return {cho_xuat: cho, cho_duyet: q1("SELECT COUNT(*) n FROM kho_phieu WHERE trang_thai='cho_duyet'").n, ds: rows.map(ttPhieu)};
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
  if (ph.trang_thai === 'huy' || ph.trang_thai === 'tu_choi') throw new Loi(409, 'Phiếu đã huỷ rồi');
  if (!['chu', 'quanly'].includes(p.u.role) && !(ph.lap_boi === p.u.id && ph.trang_thai === 'cho_xuat')) throw new Loi(403, 'Chỉ người lập huỷ được, và chỉ khi kho chưa xuất');
  const ly = str(body.ly_do, 5000)?.trim(); if (!ly) throw new Loi(400, 'Ghi lý do huỷ');
  db.exec('BEGIN');
  try {
    run('UPDATE kho_dong SET huy=1, huy_ly_do=? WHERE khoa=? AND huy IN (0,2)', 'Huỷ phiếu: ' + ly, 'pk:' + ph.id);
    run("UPDATE kho_phieu SET trang_thai='huy', huy_ly_do=? WHERE id=?", `${ly} (${tenNguoi(p.u)})`, ph.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'kho_huy_phieu', `${ph.so} ${ly}`);
  return {ok: true};
});
// Tin trong nhóm kho (kiểu Telegram), kèm các dòng tách được. trang_thai=can_nhap: tin ảnh chưa có số
R('GET', '/api/kho/tin', ({req, url}) => {
  KHO_QL(req);
  const truoc = Number(url.searchParams.get('truoc')) || now() + 864e5, n = Math.min(100, Math.max(1, Number(url.searchParams.get('n')) || 20));
  const tt = url.searchParams.get('trang_thai');
  const rows = tt ? q('SELECT * FROM kho_tin WHERE trang_thai=? AND luc<? ORDER BY luc DESC LIMIT ?', tt, truoc, n) : q('SELECT * FROM kho_tin WHERE luc<? ORDER BY luc DESC LIMIT ?', truoc, n);
  const anh = db.prepare('SELECT id FROM kho_tin_anh WHERE khoa=?'), dong = db.prepare('SELECT d.id,d.loai,d.sl,d.ten_goc,d.vt_id,d.nguon,d.huy,d.huy_ly_do,v.ten,v.dvt FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? ORDER BY d.id');
  return {muc: rows.map(r => ({...r, env: JSON.parse(r.env), anh: anh.all(r.khoa).map(x => x.id), dong: dong.all(r.khoa)}))};
});
R('POST', '/api/kho/tin/bo', ({req, body}) => {
  const p = KHO_QL(req);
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
// ngày khách đến của từng phiếu (dùng cho danh sách khách và đồng bộ khách cũ sang CSKH)
function tinhDen(rows) {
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
    // Form bàn giao: đã tính sẵn ngày làm việc (từ 19h sang hôm sau)
    if (x.loai === 'ban_giao' && /^\d{4}-\d{2}-\d{2}$/.test(t.ngay || '')) { x.den = t.ngay; x.gioOk = x.den === ngayVN(x.luc_goc); }
  }
}
R('GET', '/api/chu/phieu', ({req, url}) => {
  const pq = XEM(req);
  const {tu, den, a, b} = khoangNgay(url);
  if (pq.u.role !== 'chu') audit(req, pq.u.id, 'xem_ds_khach', `${tu}..${den}`);
  let rows = q('SELECT r.id,r.ma_phieu,r.loai,r.luc,r.env,r.env_phu,r.sua_cho,r.thay_boi,r.fp,r.ma_kh_tra,r.tong,u.ten_hien,u.username,u.role FROM records r JOIN users u ON u.id=r.user_id WHERE r.luc BETWEEN ? AND ? ORDER BY r.luc', a, b)
    .filter(r => { const d = ngayVN(r.luc); return d >= tu && d <= den; });
  // gan=N: chỉ trả phiếu của N khách có cập nhật gần nhất (máy chủ chỉ biết mã băm, không đọc nội dung) để máy chủ nhẹ giải mã
  const gan = Math.min(500, Number(url.searchParams.get('gan')) || 0);
  if (!gan && url.searchParams.get('tinh_den')) tinhDen(rows);
  if (gan > 0) {
    // Bản sửa (kế toán đẩy lại dòng cũ) giữ thời điểm của bản gốc, để khách không nhảy lên "vừa cập nhật" mỗi lượt đẩy
    // Danh sách khách và ngày đến chỉ lấy từ tin nhóm Telegram; sheet kế toán chỉ cập nhật tiền, không đưa khách vào danh sách
    tinhDen(rows);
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
  if (url.searchParams.get('tinh_den')) for (const x of rows) { x.den_p = x.den || null; x.ghi_am = x.ghiAm ? 1 : 0; }
  for (const x of rows) { delete x.ma_kh_tra; delete x.luc_goc; delete x.den; delete x.tong; delete x.gioOk; delete x.ghiAm; delete x.tkTin; }
  const theo = new Map();
  for (const x of q(`SELECT id,record_id FROM anh WHERE record_id IN (${rows.map(r => r.id).join(',') || 0})`)) { const l = theo.get(x.record_id); l ? l.push(x.id) : theo.set(x.record_id, [x.id]); }
  return {phieu: rows.map(r => ({...r, env: JSON.parse(r.env), env_phu: r.env_phu ? JSON.parse(r.env_phu) : null, anh: theo.get(r.id) || []}))};
});
function tinhTong(tu, den, a, b) {
  // lọc theo ngày ghi trên phiếu (t.ngay); chỉ chặn dưới theo luc vì phiếu đẩy từ sheet kế toán về sau có luc muộn hơn ngày của nó
  const rows = q('SELECT luc,tong FROM records WHERE thay_boi IS NULL AND luc >= ?', a);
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
// ---------- HCNS: hồ sơ nhân sự (chủ 25/12). Thông tin riêng (CCCD, SĐT, STK, lương...) niêm phong cho chủ + khoá nhân sự, máy chủ không đọc được.
// Tên, bộ phận, ngày vào, hạn giấy tờ để rõ cho bot nhắc hạn và danh sách việc khi nghỉ.
db.exec(`CREATE TABLE IF NOT EXISTS ns_nv(id INTEGER PRIMARY KEY, ma TEXT UNIQUE, ho_ten TEXT NOT NULL, bo_phan TEXT, chuc_danh TEXT, ngay_vao TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'lam', ngay_nghi TEXT, env TEXT, viec_nghi TEXT, tao_luc INTEGER, sua_luc INTEGER, nguoi_sua TEXT);
CREATE TABLE IF NOT EXISTS ns_giay(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, loai TEXT NOT NULL, ngay_cap TEXT, het_han TEXT, co_anh INTEGER DEFAULT 0, env TEXT, luc INTEGER, nguoi TEXT);
CREATE INDEX IF NOT EXISTS ns_giay_nv ON ns_giay(nv_id);`);
const NS_BO_PHAN = ['Tele', 'Lễ tân', 'Tư vấn', 'Điều dưỡng', 'Bác sĩ', 'CSKH', 'Kế toán', 'Kho', 'Marketing', 'Quay dựng', 'HCNS', 'Quản lý', 'Khác'];
try { db.exec('ALTER TABLE ns_giay ADD COLUMN ma_tep TEXT'); } catch {}
try { db.exec('ALTER TABLE ns_giay ADD COLUMN nhan TEXT'); } catch {}
const NS_GIAY = ['Hợp đồng lao động', 'Chứng chỉ hành nghề', 'Khám sức khoẻ', 'Đào tạo liên tục (CME)', 'CCCD', 'Bằng cấp',
  'BHXH (sổ / mã số)', 'Sơ yếu lý lịch', 'Đơn xin việc', 'Ảnh 3x4', 'Xác nhận cư trú', 'Hợp đồng thử việc', 'Cam kết bảo mật',
  'Quyết định tuyển dụng', 'Đăng ký người phụ thuộc', 'Đơn xin nghỉ việc', 'Quyết định chấm dứt HĐLĐ', 'Biên bản bàn giao', 'Xác nhận đóng BHXH', 'Thẻ BHYT', 'Khác'];
// Bộ hồ sơ 1 nhân sự: [loại, 'luat' | 'nen', căn cứ / lý do, bộ phận bắt buộc theo luật (rỗng = mọi người), chỉ hiện cho bộ phận này]
const NS_YT = ['Bác sĩ', 'Điều dưỡng'];
const NS_HO_SO = [
  ['Hợp đồng lao động', 'luat', 'BLLĐ 2019 Điều 14: HĐ từ 1 tháng trở lên phải ký bằng văn bản'],
  ['CCCD', 'luat', 'Thông tin nhân thân ghi vào HĐLĐ, sổ quản lý lao động, đăng ký BHXH. Số CCCD nay cũng là mã số thuế cá nhân'],
  ['Khám sức khoẻ', 'luat', 'Luật ATVSLĐ 2015 Điều 21: khám khi tuyển dụng và định kỳ hằng năm'],
  ['BHXH (sổ / mã số)', 'luat', 'Luật BHXH: làm HĐ từ 1 tháng phải đóng BHXH bắt buộc'],
  ['Chứng chỉ hành nghề', 'luat', 'Luật KCB 2023: người hành nghề khám chữa bệnh phải có giấy phép hành nghề', NS_YT, NS_YT],
  ['Bằng cấp', 'nen', 'Văn bằng chuyên môn. Người hành nghề y bắt buộc có, đúng phạm vi hành nghề', NS_YT],
  ['Đào tạo liên tục (CME)', 'nen', 'Cập nhật kiến thức y khoa liên tục, cần khi gia hạn giấy phép hành nghề', [], NS_YT],
  ['Sơ yếu lý lịch', 'nen', 'Thông tin tuyển dụng, quá trình làm việc'],
  ['Đơn xin việc', 'nen', 'Lưu cùng hồ sơ tuyển dụng'],
  ['Ảnh 3x4', 'nen', 'Thẻ nhân viên, hồ sơ BHXH'],
  ['Xác nhận cư trú', 'nen', 'Thay sổ hộ khẩu đã bỏ, khi cần địa chỉ chính xác'],
  ['Hợp đồng thử việc', 'nen', 'Chỉ khi có thử việc (BLLĐ Điều 24-27)'],
  ['Cam kết bảo mật', 'nen', 'Nhân sự tiếp xúc hồ sơ bệnh án, dữ liệu khách'],
  ['Quyết định tuyển dụng', 'nen', 'Quyết định nhận việc, bổ nhiệm, điều chuyển'],
  ['Đăng ký người phụ thuộc', 'nen', 'Chỉ khi nhân sự xin giảm trừ gia cảnh thuế TNCN'],
];
// Giấy tờ khi nghỉ việc
const NS_HO_SO_NGHI = [
  {loai: 'Đơn xin nghỉ việc', muc: 'luat', ly: 'Nhân sự tự nghỉ: báo trước 45 ngày (HĐ không thời hạn), 30 ngày (HĐ 12-36 tháng), 3 ngày làm việc (HĐ dưới 12 tháng). BLLĐ Điều 35. Công ty cho nghỉ thì thay bằng thông báo của công ty'},
  {loai: 'Quyết định chấm dứt HĐLĐ', muc: 'luat', ly: 'Ghi ngày nghỉ, lý do, khoản thanh toán. Căn cứ để báo giảm BHXH'},
  {loai: 'Biên bản bàn giao', muc: 'nen', ly: 'Công việc, tài liệu, khách đang chăm, đồng phục, thẻ, tài sản. Hai bên ký'},
  {loai: 'Xác nhận đóng BHXH', muc: 'luat', ly: 'Trong 14 ngày làm việc phải thanh toán đủ, xác nhận thời gian đóng BHXH và trả lại giấy tờ gốc (BLLĐ Điều 48)'},
];
const nsHoSo = bp => NS_HO_SO.filter(([, , , , chi]) => !chi || chi.includes(bp))
  .map(([loai, muc, ly, bb]) => ({loai, muc: muc === 'luat' && (!bb || bb.includes(bp)) || bb?.length && bb.includes(bp) ? 'luat' : 'nen', ly}));
const NS_TT = {thu_viec: 'Thử việc', lam: 'Chính thức', nghi: 'Đã nghỉ'};
const NS_VIEC_NGHI = [
  {k: 'ban_giao', t: 'Bàn giao công việc, tài liệu, khách đang chăm'},
  {k: 'thu_do', t: 'Thu hồi đồng phục, thẻ, chìa khoá, tài sản cấp phát'},
  {k: 'khoa_tk', t: 'Khoá tài khoản app, thu hồi link bàn giao, gỡ khỏi nhóm Telegram'},
  {k: 'cham_cong', t: 'Chốt công và số ngày phép còn lại'},
  {k: 'luong', t: 'Chốt lương, thưởng phạt, tạm ứng, trợ cấp thôi việc (nếu có). Trả trong 14 ngày làm việc'},
  {k: 'bhxh', t: 'Báo giảm BHXH, chốt sổ, trả giấy tờ gốc'}];
// giấy bắt buộc theo bộ phận: ai cũng cần HĐLĐ, CCCD, khám sức khoẻ; bác sĩ, điều dưỡng cần thêm chứng chỉ hành nghề
const nsGiayCan = bp => nsHoSo(bp).filter(x => x.muc === 'luat').map(x => x.loai);
const NS_XEM = req => canDangNhap(req, {roles: ['chu', 'quanly', 'hcns']});
const NS_SUA = req => canDangNhap(req, {roles: ['chu', 'hcns']});
const ngayHopLe = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !isNaN(Date.parse(v)) ? v : null;
function kiemEnvNs(e, max = 200e3) {
  if (!e || typeof e !== 'object' || e.v !== 1 || typeof e.iv !== 'string' || typeof e.ct !== 'string' || !e.keys || typeof e.keys !== 'object') throw new Loi(400, 'Gói niêm phong không hợp lệ');
  const ks = Object.keys(e.keys);
  if (ks.length !== 2 + (typeof e.keys.may === 'string' ? 1 : 0) || typeof e.keys.chu !== 'string' || typeof e.keys.ns !== 'string') throw new Loi(400, 'Hồ sơ phải niêm phong cho chủ và khoá nhân sự');
  const t = JSON.stringify({v: 1, iv: e.iv, ct: e.ct, keys: {chu: e.keys.chu, ns: e.keys.ns, ...(e.keys.may ? {may: e.keys.may} : {})}});
  if (t.length > max) throw new Loi(413, 'Dữ liệu quá lớn');
  return t;
}
function nsBaoNhom(text) {
  const nhom = keyGet('ns_nhom');
  if (!nhom || !botGoi) return;
  botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[ns] không báo được nhóm HCNS', e.message));
}
const nsTen = nv => `${nv.ho_ten}${nv.bo_phan ? ' (' + nv.bo_phan + ')' : ''}`;
const nsCach = d => Math.round((Date.parse(d) - Date.parse(ngayVN())) / 864e5);
// Nhóm THÔNG BÁO TỔNG (chủ 28/12): thông báo toàn công ty do bot đăng; HCNS / quản lý / chủ soạn trên app, bot chuyển lên nhóm
db.exec('CREATE TABLE IF NOT EXISTS tb_tong(id INTEGER PRIMARY KEY AUTOINCREMENT, luc INTEGER NOT NULL, user_id INTEGER, nguoi TEXT, text TEXT NOT NULL, chat TEXT, msg INTEGER, ghim INTEGER DEFAULT 0)');
const TB_ROLES = ['chu', 'quanly', 'hcns'];
try { db.exec('ALTER TABLE tb_tong ADD COLUMN tep_msgs TEXT'); } catch {}
// gửi ảnh / tệp kèm thông báo (chủ 28/12): Bot API nhận tệp bằng multipart, botGoi chỉ gửi JSON nên gọi thẳng
async function tbGuiTep(chat, tep, traLoi) {
  const goc = `${ENV.TELEGRAM_API || 'https://api.telegram.org'}/bot${ENV.TELEGRAM_BOT_TOKEN}`;
  const goiTep = async (pt, f) => { const r = await fetch(`${goc}/${pt}`, {method: 'POST', body: f}); const j = await r.json(); if (!j.ok) throw new Error(pt + ': ' + (j.description || r.status)); return j.result; };
  const anh = tep.filter(t => t.anh), khac = tep.filter(t => !t.anh), ids = [];
  const fd = () => { const f = new FormData(); f.append('chat_id', String(chat)); if (traLoi) f.append('reply_parameters', JSON.stringify({message_id: traLoi, allow_sending_without_reply: true})); return f; };
  if (anh.length === 1) { const f = fd(); f.append('photo', new Blob([anh[0].buf], {type: anh[0].kieu}), anh[0].ten); ids.push((await goiTep('sendPhoto', f)).message_id); }
  else if (anh.length > 1) for (let i = 0; i < anh.length; i += 10) {
    const nhom = anh.slice(i, i + 10), f = fd();
    f.append('media', JSON.stringify(nhom.map((t, j) => ({type: 'photo', media: 'attach://a' + j}))));
    nhom.forEach((t, j) => f.append('a' + j, new Blob([t.buf], {type: t.kieu}), t.ten));
    for (const m of await goiTep('sendMediaGroup', f)) ids.push(m.message_id);
  }
  for (const t of khac) { const f = fd(); f.append('document', new Blob([t.buf], {type: t.kieu || 'application/octet-stream'}), t.ten); ids.push((await goiTep('sendDocument', f)).message_id); }
  return ids;
}
function tbDocTep(ds) {
  if (!Array.isArray(ds)) return [];
  if (ds.length > 10) throw new Loi(400, 'Tối đa 10 tệp mỗi thông báo');
  let tong = 0;
  return ds.map(t => {
    const buf = Buffer.from(String(t?.du_lieu || ''), 'base64'), kieu = str(t?.kieu, 100) || '', ten = (str(t?.ten, 120) || 'tep').replace(/[\\/\r\n]/g, '_');
    if (!buf.length) throw new Loi(400, 'Tệp rỗng: ' + ten);
    const anh = /^image\/(jpeg|png|webp)$/.test(kieu) && buf.length <= 10e6;
    if (buf.length > 20e6) throw new Loi(413, `Tệp ${ten} quá 20 MB`);
    tong += buf.length; if (tong > 40e6) throw new Loi(413, 'Tổng tệp quá 40 MB, chia làm nhiều lần gửi');
    return {buf, kieu, ten, anh};
  });
}
const nhomTbTong = () => keyGet('tb_nhom_tong') || process.env.NHOM_TB_TONG || '-1003923729441';
R('GET', '/api/thong-bao-tong', ({req}) => {
  canDangNhap(req, {roles: TB_ROLES});
  return {ds: db.prepare('SELECT id, luc, nguoi, text, msg IS NOT NULL AS da_gui, ghim, tep_msgs FROM tb_tong ORDER BY id DESC LIMIT 30').all(), bot: !!botGoi};
});
R('POST', '/api/thong-bao-tong', async ({req, body}) => {
  const p = canDangNhap(req, {roles: TB_ROLES});
  const text = String(body?.text || '').replace(/\r/g, '').trim();
  const tep = tbDocTep(body?.tep);
  if (text.length < 3) throw new Loi(400, 'Nhập nội dung thông báo');
  if (text.length > 3500) throw new Loi(400, 'Thông báo dài quá 3.500 ký tự, chia làm 2 lần gửi');
  if (!botGoi) throw new Loi(503, 'Bot chưa chạy, chưa gửi được');
  const nguoi = p.u.ten_hien || p.u.username || p.u.role, ghim = !!body?.ghim;
  const chat = nhomTbTong();
  const m = await botGoi('sendMessage', {chat_id: chat, text: `📢 THÔNG BÁO\n\n${text}\n\n- ${({chu: 'Ban giám đốc', quanly: 'Quản lý', hcns: 'Phòng HCNS'})[p.u.role] || ''} -`});
  if (!m?.message_id) throw new Loi(502, 'Telegram không nhận tin, thử lại sau');
  if (ghim) await botGoi('pinChatMessage', {chat_id: chat, message_id: m.message_id, disable_notification: false}).catch(e => console.log('[tb] không ghim được', e.message));
  let tepIds = [], loiTep = '';
  if (tep.length) try { tepIds = await tbGuiTep(chat, tep, m.message_id); } catch (e) { loiTep = e.message; console.log('[tb] gửi tệp lỗi', e.message); }
  const id = Number(run('INSERT INTO tb_tong(luc,user_id,nguoi,text,chat,msg,ghim,tep_msgs) VALUES(?,?,?,?,?,?,?,?)', now(), p.u.id, nguoi, text, String(chat), m.message_id, ghim ? 1 : 0, tepIds.length ? JSON.stringify(tepIds) : null).lastInsertRowid);
  audit(req, p.u.id, 'tb_tong_gui', `#${id}${ghim ? ' ghim' : ''}${tep.length ? ' · ' + tepIds.length + '/' + tep.length + ' tệp' : ''}`);
  return {ok: true, id, so_tep: tepIds.length, loi_tep: loiTep ? 'Đã đăng chữ nhưng tệp kèm chưa gửi được: ' + loiTep : ''};
});
R('POST', '/api/thong-bao-tong/:id/xoa', async ({req, params}) => {
  const p = canDangNhap(req, {roles: TB_ROLES});
  const r = q1('SELECT * FROM tb_tong WHERE id=?', Number(params.id));
  if (!r) throw new Loi(404, 'Không thấy thông báo');
  for (const t of r.tep_msgs ? JSON.parse(r.tep_msgs) : []) if (botGoi) await botGoi('deleteMessage', {chat_id: r.chat, message_id: t}).catch(() => {});
  if (r.msg && botGoi) await botGoi('deleteMessage', {chat_id: r.chat, message_id: r.msg}).catch(e => { throw new Loi(502, 'Không xoá được trên Telegram (tin quá 48 giờ thì Telegram không cho bot xoá): ' + e.message); });
  run('DELETE FROM tb_tong WHERE id=?', r.id);
  audit(req, p.u.id, 'tb_tong_xoa', '#' + r.id);
  return {ok: true};
});
R('GET', '/api/ns/khoa', ({req}) => { NS_XEM(req); const p = keyGet('pub_ns'), e = keyGet('priv_ns_env');
  return {pub: p ? JSON.parse(p) : null, priv_env: e ? JSON.parse(e) : null}; });
R('POST', '/api/ns/khoa', ({req, body}) => {
  const p = CHU(req);
  if (keyGet('pub_ns')) throw new Loi(409, 'Đã có khoá nhân sự');
  if (!body.pub?.n || !body.priv_env?.keys?.chu) throw new Loi(400, 'Thiếu khoá');
  keySet('pub_ns', JSON.stringify(body.pub)); keySet('priv_ns_env', JSON.stringify(body.priv_env));
  audit(req, p.u.id, 'tao_khoa_ns', ''); return {ok: true};
});
R('GET', '/api/ns', ({req}) => {
  const p = NS_XEM(req);
  const nv = q('SELECT * FROM ns_nv ORDER BY trang_thai=\'nghi\', bo_phan, ho_ten').map(x => ({...x, viec_nghi: x.viec_nghi ? JSON.parse(x.viec_nghi) : null}));
  const giay = q('SELECT id, nv_id, loai, ngay_cap, het_han, co_anh, luc, nguoi, ma_tep IS NOT NULL AS tep, nhan FROM ns_giay ORDER BY het_han IS NULL, het_han, id');
  const phep = q("SELECT id, so, luc, phong, nguoi, tieu_de, trang_thai, duyet_nguoi, ly_do, np_tu, np_den, np_loai FROM dx_phieu WHERE nhom='nghi_phep' AND luc>? ORDER BY COALESCE(np_tu, ngay) DESC LIMIT 300", now() - 400 * 864e5)
    .map(x => ({...x, so_ngay: npSoNgay(x), tt_ten: DX_TT[x.trang_thai] || x.trang_thai, phong_ten: DX_PHONG[x.phong] || x.phong}));
  return {nv, giay, phep, hen: q('SELECT nv_id, loai, han, so_lan, ly_do, nguoi, luc FROM ns_hen'),
    hen_xin: q("SELECT x.*, n.ho_ten, n.bo_phan FROM ns_hen_xin x JOIN ns_nv n ON n.id=x.nv_id WHERE x.trang_thai='cho' OR x.luc>? ORDER BY x.trang_thai<>'cho', x.id DESC LIMIT 200", now() - 30 * 864e5),
    duyet_hen: ['chu', 'quanly'].includes(p.u.role), hom_nay: ngayVN(), bo_phan: NS_BO_PHAN, loai_giay: NS_GIAY, tt: NS_TT, viec_nghi: NS_VIEC_NGHI,
    giay_can: Object.fromEntries(NS_BO_PHAN.map(b => [b, nsGiayCan(b)])), ho_so: Object.fromEntries(NS_BO_PHAN.map(b => [b, nsHoSo(b)])), ho_so_nghi: NS_HO_SO_NGHI, sua: p.u.role !== 'quanly',
    pub: keyGet('pub_ns') ? JSON.parse(keyGet('pub_ns')) : null,
    ...(p.u.role === 'chu' ? {nhom: keyGet('ns_nhom') || '', nhom_ds: nhomBot()} : {})};
});
R('POST', '/api/ns/nv', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const ho_ten = str(body.ho_ten, 80)?.trim(); if (!ho_ten || ho_ten.length < 2) throw new Loi(400, 'Ghi họ tên nhân sự');
  const bo_phan = NS_BO_PHAN.includes(body.bo_phan) ? body.bo_phan : 'Khác';
  const env = body.env ? kiemEnvNs(body.env) : null;
  let ma = str(body.ma, 20)?.trim().toUpperCase() || null;
  const id = Number(body.id) || 0;
  if (ma && q1('SELECT 1 FROM ns_nv WHERE ma=? AND id<>?', ma, id)) throw new Loi(409, 'Mã nhân sự đã có người dùng');
  const tt = body.trang_thai === 'thu_viec' ? 'thu_viec' : 'lam';
  if (id) {
    const cu = q1('SELECT * FROM ns_nv WHERE id=?', id); if (!cu) throw new Loi(404, 'Không có nhân sự này');
    run('UPDATE ns_nv SET ma=COALESCE(?,ma), ho_ten=?, bo_phan=?, chuc_danh=?, ngay_vao=?, trang_thai=CASE WHEN trang_thai=\'nghi\' THEN trang_thai ELSE ? END, env=COALESCE(?,env), sua_luc=?, nguoi_sua=? WHERE id=?',
      ma, ho_ten, bo_phan, str(body.chuc_danh, 60)?.trim() || null, ngayHopLe(body.ngay_vao), tt, env, now(), ai, id);
    audit(req, p.u.id, 'ns_sua', cu.ma || String(id)); return {ok: true, id};
  }
  if (!ma) { let n = q1('SELECT COUNT(*) n FROM ns_nv').n + 1; do ma = 'NV' + String(n++).padStart(3, '0'); while (q1('SELECT 1 FROM ns_nv WHERE ma=?', ma)); }
  const moi = Number(run('INSERT INTO ns_nv(ma,ho_ten,bo_phan,chuc_danh,ngay_vao,trang_thai,env,tao_luc,sua_luc,nguoi_sua) VALUES(?,?,?,?,?,?,?,?,?,?)',
    ma, ho_ten, bo_phan, str(body.chuc_danh, 60)?.trim() || null, ngayHopLe(body.ngay_vao), tt, env, now(), now(), ai).lastInsertRowid);
  audit(req, p.u.id, 'ns_them', ma); return {ok: true, id: moi, ma};
});
// Nhập hàng loạt từ file Excel: trình duyệt đã đọc file và niêm phong phần riêng, server chỉ ghi theo mã. Không báo Telegram từng người.
R('POST', '/api/ns/nhap', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const ds = Array.isArray(body.ds) ? body.ds : null;
  if (!ds || !ds.length || ds.length > 1000) throw new Loi(400, 'Danh sách nhập trống hoặc quá dài');
  const sach = ds.map((r, i) => {
    const ho_ten = str(r.ho_ten, 80)?.trim(), ma = str(r.ma, 20)?.trim().toUpperCase();
    if (!ho_ten || ho_ten.length < 2 || !ma) throw new Loi(400, `Dòng ${i + 1}: thiếu họ tên hoặc mã`);
    const giay = (Array.isArray(r.giay) ? r.giay : []).slice(0, 10).map(x => {
      if (!NS_GIAY.includes(x.loai)) throw new Loi(400, `Dòng ${i + 1}: loại giấy tờ lạ`);
      const cap = ngayHopLe(x.ngay_cap), het = ngayHopLe(x.het_han);
      return {loai: x.loai, cap, het: het && cap && het < cap ? null : het, env: x.env ? kiemEnvNs(x.env) : null};
    });
    return {ma, ho_ten, bo_phan: NS_BO_PHAN.includes(r.bo_phan) ? r.bo_phan : 'Khác', chuc_danh: str(r.chuc_danh, 60)?.trim() || null,
      ngay_vao: ngayHopLe(r.ngay_vao), tt: NS_TT[r.trang_thai] ? r.trang_thai : 'lam', ngay_nghi: r.trang_thai === 'nghi' ? ngayHopLe(r.ngay_nghi) : null,
      env: r.env ? kiemEnvNs(r.env) : null, giay};
  });
  if (new Set(sach.map(r => r.ma)).size !== sach.length) throw new Loi(400, 'File có mã nhân sự bị trùng');
  let moi = 0, cap_nhat = 0, giay = 0;
  db.exec('BEGIN');
  try {
    for (const r of sach) {
      const cu = q1('SELECT id FROM ns_nv WHERE ma=?', r.ma);
      let id;
      if (cu) {
        id = cu.id;
        run('UPDATE ns_nv SET ho_ten=?, bo_phan=?, chuc_danh=?, ngay_vao=COALESCE(?,ngay_vao), trang_thai=?, ngay_nghi=?, viec_nghi=CASE WHEN ?=\'nghi\' THEN COALESCE(viec_nghi,\'{}\') ELSE NULL END, env=COALESCE(?,env), sua_luc=?, nguoi_sua=? WHERE id=?',
          r.ho_ten, r.bo_phan, r.chuc_danh, r.ngay_vao, r.tt, r.ngay_nghi, r.tt, r.env, now(), ai, id);
        cap_nhat++;
      } else {
        id = Number(run('INSERT INTO ns_nv(ma,ho_ten,bo_phan,chuc_danh,ngay_vao,trang_thai,ngay_nghi,viec_nghi,env,tao_luc,sua_luc,nguoi_sua) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
          r.ma, r.ho_ten, r.bo_phan, r.chuc_danh, r.ngay_vao, r.tt, r.ngay_nghi, r.tt === 'nghi' ? '{}' : null, r.env, now(), now(), ai).lastInsertRowid);
        moi++;
      }
      for (const x of r.giay) {
        if (q1('SELECT 1 FROM ns_giay WHERE nv_id=? AND loai=? AND COALESCE(ngay_cap,\'\')=COALESCE(?,\'\')', id, x.loai, x.cap)) continue;
        run('INSERT INTO ns_giay(nv_id,loai,ngay_cap,het_han,co_anh,env,luc,nguoi) VALUES(?,?,?,?,0,?,?,?)', id, x.loai, x.cap, x.het, x.env, now(), ai);
        giay++;
      }
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'ns_nhap_excel', `${moi} mới, ${cap_nhat} cập nhật, ${giay} giấy`);
  return {ok: true, moi, cap_nhat, giay};
});
R('POST', '/api/ns/nv/:id/nghi', ({req, body, params}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT * FROM ns_nv WHERE id=?', +params.id); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if (body.lam_lai) {
    run("UPDATE ns_nv SET trang_thai='lam', ngay_nghi=NULL, viec_nghi=NULL, sua_luc=?, nguoi_sua=? WHERE id=?", now(), ai, nv.id);
    audit(req, p.u.id, 'ns_di_lam_lai', nv.ma); return {ok: true};
  }
  if (nv.trang_thai === 'nghi') throw new Loi(409, 'Nhân sự này đã ghi nghỉ');
  const ngay = ngayHopLe(body.ngay_nghi) || ngayVN(), ly = str(body.ly_do, 200)?.trim() || '';
  run("UPDATE ns_nv SET trang_thai='nghi', ngay_nghi=?, viec_nghi=?, sua_luc=?, nguoi_sua=? WHERE id=?", ngay, JSON.stringify({}), now(), ai, nv.id);
  const t = `👋 Nhân sự nghỉ việc: ${nsTen(nv)}, nghỉ từ ${ngayVi(ngay)}/${ngay.slice(0, 4)}${ly ? '. Lý do: ' + ly : ''}.\nViệc cần làm: ${NS_VIEC_NGHI.map(v => v.t).join('; ')}.\nAnh nhớ khoá tài khoản app và thu hồi link bàn giao của người này.`;
  baoTelegram(t); nsBaoNhom(t);
  audit(req, p.u.id, 'ns_nghi', nv.ma); return {ok: true};
});
R('POST', '/api/ns/nv/:id/viec-nghi', ({req, body, params}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT * FROM ns_nv WHERE id=?', +params.id); if (!nv || nv.trang_thai !== 'nghi') throw new Loi(404, 'Nhân sự này chưa ghi nghỉ');
  if (!NS_VIEC_NGHI.some(v => v.k === body.k)) throw new Loi(400, 'Việc không hợp lệ');
  const v = JSON.parse(nv.viec_nghi || '{}');
  if (body.xong) v[body.k] = {ai, luc: now()}; else delete v[body.k];
  run('UPDATE ns_nv SET viec_nghi=? WHERE id=?', JSON.stringify(v), nv.id);
  if (NS_VIEC_NGHI.every(x => v[x.k]) && body.xong) nsBaoNhom(`✅ Đã xong thủ tục nghỉ việc của ${nsTen(nv)}.`);
  return {ok: true};
});
R('POST', '/api/ns/nv/:id/xoa', ({req, params}) => {
  const p = CHU(req);
  const nv = q1('SELECT * FROM ns_nv WHERE id=?', +params.id); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  run('DELETE FROM ns_giay WHERE nv_id=?', nv.id); run('DELETE FROM ns_bh_bd WHERE nv_id=?', nv.id); run('DELETE FROM ns_bh_cd WHERE nv_id=?', nv.id); run('DELETE FROM ns_nv WHERE id=?', nv.id);
  audit(req, p.u.id, 'ns_xoa', nv.ma); return {ok: true};
});
R('POST', '/api/ns/giay', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT id FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if (!NS_GIAY.includes(body.loai)) throw new Loi(400, 'Chọn loại giấy tờ');
  const env = body.env ? kiemEnvNs(body.env, 40e6) : null, het = ngayHopLe(body.het_han), cap = ngayHopLe(body.ngay_cap);
  if (het && cap && het < cap) throw new Loi(400, 'Ngày hết hạn phải sau ngày cấp');
  const id = Number(body.id) || 0;
  if (id) {
    const g = q1('SELECT * FROM ns_giay WHERE id=? AND nv_id=?', id, nv.id); if (!g) throw new Loi(404, 'Không có giấy tờ này');
    run('UPDATE ns_giay SET loai=?, ngay_cap=?, het_han=?, env=COALESCE(?,env), co_anh=CASE WHEN ? IS NULL THEN co_anh ELSE ? END, luc=?, nguoi=? WHERE id=?',
      body.loai, cap, het, env, env, body.co_anh ? 1 : 0, now(), ai, id);
  } else run('INSERT INTO ns_giay(nv_id,loai,ngay_cap,het_han,co_anh,env,luc,nguoi) VALUES(?,?,?,?,?,?,?,?)', nv.id, body.loai, cap, het, body.co_anh ? 1 : 0, env, now(), ai);
  audit(req, p.u.id, id ? 'ns_sua_giay' : 'ns_them_giay', body.loai); return {ok: true};
});
// file giấy tờ nhập từ zip (PDF, ảnh): mỗi file 1 giấy, nhận diện trùng bằng mã băm nội dung file
R('GET', '/api/ns/ma-tep', ({req}) => { NS_SUA(req); return {ds: q('SELECT nv_id, ma_tep FROM ns_giay WHERE ma_tep IS NOT NULL')}; });
R('POST', '/api/ns/giay-tep', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT id FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if (!NS_GIAY.includes(body.loai)) throw new Loi(400, 'Chọn loại giấy tờ');
  const ma = String(body.ma_tep || ''); if (!/^[0-9a-f]{64}$/.test(ma)) throw new Loi(400, 'Thiếu mã file');
  const nhan = str(body.nhan, 120) || null, cu = q1('SELECT id FROM ns_giay WHERE nv_id=? AND ma_tep=?', nv.id, ma);
  if (cu) {  // file đã có: chỉ cập nhật loại, tên hiển thị (khỏi gửi lại file)
    run('UPDATE ns_giay SET loai=?, nhan=COALESCE(?,nhan), env=COALESCE(?,env), luc=?, nguoi=? WHERE id=?', body.loai, nhan, body.env ? kiemEnvNs(body.env, 50e6) : null, now(), ai, cu.id);
    audit(req, p.u.id, 'ns_sua_tep', body.loai); return {ok: true, trung: true};
  }
  const env = kiemEnvNs(body.env, 50e6);
  run('INSERT INTO ns_giay(nv_id,loai,ngay_cap,het_han,co_anh,env,luc,nguoi,ma_tep,nhan) VALUES(?,?,NULL,NULL,1,?,?,?,?,?)', nv.id, body.loai, env, now(), ai, ma, nhan);
  audit(req, p.u.id, 'ns_nhap_tep', body.loai); return {ok: true};
});
R('POST', '/api/ns/giay/:id/loai', ({req, params, body}) => {  // đổi loại + tên file hồ sơ, không gửi lại file
  const p = NS_SUA(req), g = q1('SELECT id FROM ns_giay WHERE id=? AND ma_tep IS NOT NULL', +params.id); if (!g) throw new Loi(404, 'Không có file này');
  if (!NS_GIAY.includes(body.loai)) throw new Loi(400, 'Chọn loại giấy tờ');
  run('UPDATE ns_giay SET loai=?, nhan=?, luc=?, nguoi=? WHERE id=?', body.loai, str(body.nhan, 120), now(), p.u.ten_hien || p.u.username, g.id);
  audit(req, p.u.id, 'ns_sua_tep', body.loai); return {ok: true};
});
R('POST', '/api/ns/giay/:id/xoa', ({req, params}) => {
  const p = NS_SUA(req);
  const g = q1('SELECT * FROM ns_giay WHERE id=?', +params.id); if (!g) throw new Loi(404, 'Không có giấy tờ này');
  run('DELETE FROM ns_giay WHERE id=?', g.id); audit(req, p.u.id, 'ns_xoa_giay', g.loai); return {ok: true};
});
R('GET', '/api/ns/giay/:id', async ({req, params}) => {
  NS_XEM(req);
  const g = q1('SELECT env FROM ns_giay WHERE id=?', +params.id); if (!g?.env) throw new Loi(404, 'Giấy tờ này chưa có ảnh / chi tiết');
  return {env: await envDay(g.env)};
});
R('POST', '/api/ns/nhom', ({req, body}) => {
  const p = CHU(req), id = String(body.id || '');
  if (id && !nhomBot().some(n => n.id === id)) throw new Loi(400, 'Nhóm này chưa có bot');
  keySet('ns_nhom', id); audit(req, p.u.id, 'ns_nhom', id); return {ok: true};
});
// Xin gia hạn giấy tờ thiếu / hết hạn (chủ 26/12): 1-7 ngày, trong hạn hẹn thì bot không nhắc; quá hẹn nhắc lại và tính lỗi HCNS
db.exec(`CREATE TABLE IF NOT EXISTS ns_hen(nv_id INTEGER NOT NULL, loai TEXT NOT NULL, han TEXT NOT NULL, so_lan INTEGER NOT NULL DEFAULT 1, ly_do TEXT, nguoi TEXT, luc INTEGER, PRIMARY KEY(nv_id, loai));`);
const NS_HEN_TU = '2026-12-26';  // giấy thiếu bắt đầu bị nhắc sau 7 ngày kể từ ngày vào (hoặc từ ngày có tính năng)
db.exec(`CREATE TABLE IF NOT EXISTS ns_hen_xin(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, loai TEXT NOT NULL, ngay INTEGER NOT NULL, ly_do TEXT, nguoi TEXT, luc INTEGER,
  trang_thai TEXT NOT NULL DEFAULT 'cho', duyet_nguoi TEXT, duyet_luc INTEGER, ly_do_tc TEXT);`);
// HCNS xin gia hạn -> bot báo nhóm HCNS + nhắn riêng quản lý -> quản lý (hoặc chủ) duyệt / từ chối trong app
R('POST', '/api/ns/hen', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT id, ho_ten, bo_phan FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  const loai = str(body.loai, 80)?.trim(); if (!loai) throw new Loi(400, 'Chọn giấy tờ');
  const ngay = Number(body.ngay); if (!Number.isInteger(ngay) || ngay < 1 || ngay > 7) throw new Loi(400, 'Gia hạn từ 1 đến 7 ngày');
  const ly = str(body.ly_do, 200)?.trim(); if (!ly || ly.length < 3) throw new Loi(400, 'Ghi lý do xin gia hạn');
  if (q1("SELECT 1 FROM ns_hen_xin WHERE nv_id=? AND loai=? AND trang_thai='cho'", nv.id, loai)) throw new Loi(409, 'Giấy này đang có đơn gia hạn chờ duyệt');
  const lan = (q1("SELECT COUNT(*) n FROM ns_hen_xin WHERE nv_id=? AND loai=? AND trang_thai='duyet'", nv.id, loai).n || 0) + 1;
  const id = run('INSERT INTO ns_hen_xin(nv_id,loai,ngay,ly_do,nguoi,luc) VALUES(?,?,?,?,?,?)', nv.id, loai, ngay, ly, ai, now()).lastInsertRowid;
  audit(req, p.u.id, 'ns_xin_gia_han', `${loai} ${ngay} ngày`);
  const t = `⏳ ${ai} xin gia hạn${lan > 1 ? ' lần ' + lan : ''} ${ngay} ngày: ${loai} của ${nsTen(nv)}.\nLý do: ${ly}`;
  nsBaoNhom(t + '\nĐang chờ quản lý duyệt.');
  dxBaoQl(t + '\nQuản lý vào app, tab Nhân sự > Hạn giấy tờ để duyệt.');
  return {ok: true, id: Number(id)};
});
R('POST', '/api/ns/hen/:id/duyet', ({req, params, body}) => {
  const p = canDangNhap(req, {roles: ['chu', 'quanly']}), ai = p.u.ten_hien || p.u.username;
  const x = q1("SELECT x.*, n.ho_ten, n.bo_phan FROM ns_hen_xin x JOIN ns_nv n ON n.id=x.nv_id WHERE x.id=?", +params.id); if (!x) throw new Loi(404, 'Không có đơn này');
  if (x.trang_thai !== 'cho') throw new Loi(409, 'Đơn này đã được xử lý');
  const dong = body.dong !== false;
  const lyTc = str(body.ly_do, 200)?.trim() || null; if (!dong && (!lyTc || lyTc.length < 3)) throw new Loi(400, 'Ghi lý do từ chối');
  run('UPDATE ns_hen_xin SET trang_thai=?, duyet_nguoi=?, duyet_luc=?, ly_do_tc=? WHERE id=?', dong ? 'duyet' : 'tu_choi', ai, now(), lyTc, x.id);
  let han = null;
  if (dong) {  // tính từ lúc xin, không cộng dồn thời gian chờ duyệt
    han = ngayVN(x.luc + x.ngay * 864e5);
    const cu = q1('SELECT so_lan FROM ns_hen WHERE nv_id=? AND loai=?', x.nv_id, x.loai);
    run('INSERT INTO ns_hen(nv_id,loai,han,so_lan,ly_do,nguoi,luc) VALUES(?,?,?,?,?,?,?) ON CONFLICT(nv_id,loai) DO UPDATE SET han=excluded.han, so_lan=excluded.so_lan, ly_do=excluded.ly_do, nguoi=excluded.nguoi, luc=excluded.luc',
      x.nv_id, x.loai, han, (cu?.so_lan || 0) + 1, x.ly_do, ai, now());
  }
  audit(req, p.u.id, dong ? 'ns_duyet_gia_han' : 'ns_tu_choi_gia_han', x.loai);
  nsBaoNhom(dong ? `✅ ${ai} duyệt gia hạn ${x.loai} của ${nsTen(x)} đến hết ${ngayVi(han)}.` : `❌ ${ai} không duyệt gia hạn ${x.loai} của ${nsTen(x)}. Lý do: ${lyTc}`);
  return {ok: true, han};
});
// Giấy bắt buộc còn thiếu của người đang làm, đã quá 7 ngày kể từ ngày vào và không trong hạn hẹn
function nsThieuQuaHan() {
  const hom = ngayVN(), hen = new Map(q('SELECT * FROM ns_hen').map(x => [x.nv_id + '|' + x.loai, x]));
  const co = new Set(q('SELECT nv_id||\'|\'||loai k FROM ns_giay').map(x => x.k)), kq = [];
  for (const n of q("SELECT id, ho_ten, bo_phan, ngay_vao FROM ns_nv WHERE trang_thai<>'nghi'")) {
    const moc = ngayVN(Date.parse((n.ngay_vao && n.ngay_vao > NS_HEN_TU ? n.ngay_vao : NS_HEN_TU) + 'T00:00:00+07:00') + 7 * 864e5);
    if (hom < moc) continue;
    for (const loai of nsGiayCan(n.bo_phan)) {
      if (co.has(n.id + '|' + loai)) continue;
      const h = hen.get(n.id + '|' + loai); if (h && h.han >= hom) continue;
      kq.push({...n, loai, hen: h || null});
    }
  }
  return kq;
}
// Mỗi sáng (sau 8h) nhắc giấy tờ sắp hết hạn: mốc 30, 15, 7, 3, 1, 0 ngày; đã quá hạn thì nhắc mỗi tuần
function nsNhacHan(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 8 || keyGet('ns_nhac_ngay') === hom)) return null;
  keySet('ns_nhac_ngay', hom);
  const ds = q("SELECT g.nv_id, g.loai, g.het_han, n.ho_ten, n.bo_phan FROM ns_giay g JOIN ns_nv n ON n.id=g.nv_id WHERE n.trang_thai<>'nghi' AND g.het_han IS NOT NULL ORDER BY g.het_han")
    .map(x => ({...x, d: nsCach(x.het_han)})).filter(x => x.d <= 30);
  // giấy cùng loại của 1 người đã có bản mới còn hạn thì bỏ bản cũ
  const conHan = new Set(q("SELECT g.nv_id||'|'||g.loai k FROM ns_giay g WHERE g.het_han IS NULL OR g.het_han>?", ngayVN(now() + 30 * 864e5)).map(x => x.k));
  const ds2 = ds.filter(x => !conHan.has(x.nv_id + '|' + x.loai));
  const henCon = new Set(q('SELECT nv_id||\'|\'||loai k FROM ns_hen WHERE han>=?', hom).map(x => x.k));
  for (const x of ds2) if (x.d < 0 && !henCon.has(x.nv_id + '|' + x.loai)) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'giay', ma: `giay:${x.nv_id}:${x.loai}`, noi_dung: `${x.loai} của ${x.ho_ten} hết hạn ${-x.d} ngày`});
  for (const x of nsThieuQuaHan()) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'giay', ma: `thieu:${x.id}:${x.loai}`, noi_dung: `Thiếu ${x.loai} của ${x.ho_ten}${x.hen ? ` (đã quá hẹn ${ngayVi(x.hen.han)})` : ''}`});
  if (!ds2.some(x => [30, 15, 7, 3, 1, 0].includes(x.d) || (x.d < 0 && -x.d % 7 === 0))) return null;
  const dong = x => `- ${nsTen(x)}: ${x.loai} ${x.d < 0 ? `ĐÃ HẾT HẠN ${-x.d} ngày` : x.d === 0 ? 'HẾT HẠN HÔM NAY' : `còn ${x.d} ngày`} (${ngayVi(x.het_han)}/${x.het_han.slice(0, 4)})`;
  const t = `📋 Giấy tờ nhân sự cần gia hạn:\n${ds2.map(dong).join('\n')}\nHCNS vào app, tab HCNS > Hạn giấy tờ để cập nhật.`;
  baoTelegram(t); nsBaoNhom(t);
  return t;
}
setInterval(() => { try { nsNhacHan(); } catch (e) { console.error('[ns]', e.message); } }, 600e3).unref();
R('POST', '/api/ns/nhac-thu', ({req}) => { CHU(req); return {tin: nsNhacHan(true)}; });

// ===== Bảo hiểm bắt buộc: biến động, sổ tháng, đối chiếu C12, chế độ =====
// Tiền lương đóng BH, số tiền, bill đều niêm phong (chủ + khoá nhân sự); máy chủ chỉ giữ cờ trạng thái để bot nhắc.
db.exec(`CREATE TABLE IF NOT EXISTS ns_bh_bd(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, loai TEXT NOT NULL, thang TEXT NOT NULL, ly_do TEXT, env TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'cho', luc INTEGER, nguoi TEXT, luc_nop INTEGER, nguoi_nop TEXT);
CREATE TABLE IF NOT EXISTS ns_bh_thang(thang TEXT PRIMARY KEY, so_nguoi INTEGER, env TEXT, env_bill TEXT, da_nop INTEGER DEFAULT 0, ngay_nop TEXT,
  c12 INTEGER DEFAULT 0, c12_lech INTEGER DEFAULT 0, luc INTEGER, nguoi TEXT);
CREATE TABLE IF NOT EXISTS ns_bh_cd(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, loai TEXT NOT NULL, tu TEXT, den TEXT, trang_thai TEXT NOT NULL DEFAULT 'ho_so',
  env TEXT, env_tep TEXT, luc INTEGER, nguoi TEXT);`);
const NS_BD = {tang: 'Báo tăng', giam: 'Báo giảm', dieu_chinh: 'Điều chỉnh lương đóng'};
const NS_CD = {om: 'Ốm đau', thai_san: 'Thai sản', duong_suc: 'Dưỡng sức sau ốm / sinh', tnld: 'Tai nạn lao động', khac: 'Khác'};
const NS_CD_TT = {ho_so: 'Đang gom giấy', da_nop: 'Đã nộp BHXH', bhxh_tra: 'BHXH đã trả tiền', da_tra: 'Đã trả nhân sự'};
const thangHopLe = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(v || '') ? v : null;
const nsNguoi = p => p.u.ten_hien || p.u.username;
R('GET', '/api/ns/bh', ({req}) => {
  NS_XEM(req);
  return {bd: q('SELECT * FROM ns_bh_bd ORDER BY trang_thai=\'da_nop\', thang DESC, id DESC LIMIT 500'),
    thang: q('SELECT thang, so_nguoi, env, da_nop, ngay_nop, c12, c12_lech, luc, nguoi, env_bill IS NOT NULL AS co_bill FROM ns_bh_thang ORDER BY thang DESC LIMIT 36'),
    cd: q('SELECT id, nv_id, loai, tu, den, trang_thai, env, env_tep IS NOT NULL AS co_tep, luc, nguoi FROM ns_bh_cd ORDER BY id DESC LIMIT 300'),
    loai_bd: NS_BD, loai_cd: NS_CD, tt_cd: NS_CD_TT, thang_nay: ngayVN().slice(0, 7)};
});
R('POST', '/api/ns/bh/bd', ({req, body}) => {
  const p = NS_SUA(req);
  const nv = q1('SELECT id FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if (!NS_BD[body.loai]) throw new Loi(400, 'Chọn loại biến động');
  const thang = thangHopLe(body.thang); if (!thang) throw new Loi(400, 'Chọn tháng');
  const env = body.env ? kiemEnvNs(body.env) : null;
  // cùng người, cùng loại, cùng tháng, chưa nộp thì gộp
  const cu = q1("SELECT id FROM ns_bh_bd WHERE nv_id=? AND loai=? AND thang=? AND trang_thai='cho'", nv.id, body.loai, thang);
  if (cu) run('UPDATE ns_bh_bd SET ly_do=?, env=COALESCE(?,env), luc=?, nguoi=? WHERE id=?', str(body.ly_do, 200), env, now(), nsNguoi(p), cu.id);
  else run('INSERT INTO ns_bh_bd(nv_id,loai,thang,ly_do,env,luc,nguoi) VALUES(?,?,?,?,?,?,?)', nv.id, body.loai, thang, str(body.ly_do, 200), env, now(), nsNguoi(p));
  audit(req, p.u.id, 'ns_bh_bd', body.loai + ' ' + thang); return {ok: true};
});
R('POST', '/api/ns/bh/bd/:id', ({req, params, body}) => {
  const p = NS_SUA(req), b = q1('SELECT * FROM ns_bh_bd WHERE id=?', +params.id); if (!b) throw new Loi(404, 'Không có biến động này');
  if (body.xoa) { if (b.trang_thai === 'da_nop' && p.u.role !== 'chu') throw new Loi(403, 'Đã nộp BHXH, chỉ chủ xoá được'); run('DELETE FROM ns_bh_bd WHERE id=?', b.id); audit(req, p.u.id, 'ns_bh_bd_xoa', String(b.id)); return {ok: true}; }
  const nop = !!body.da_nop;
  run('UPDATE ns_bh_bd SET trang_thai=?, luc_nop=?, nguoi_nop=? WHERE id=?', nop ? 'da_nop' : 'cho', nop ? now() : null, nop ? nsNguoi(p) : null, b.id);
  audit(req, p.u.id, 'ns_bh_bd_nop', b.id + ' ' + nop); return {ok: true};
});
R('POST', '/api/ns/bh/thang', ({req, body}) => {
  const p = NS_SUA(req), thang = thangHopLe(body.thang); if (!thang) throw new Loi(400, 'Chọn tháng');
  const so = Math.max(0, Math.min(5000, parseInt(body.so_nguoi) || 0)), env = kiemEnvNs(body.env, 2e6);
  const cu = q1('SELECT da_nop FROM ns_bh_thang WHERE thang=?', thang);
  if (cu?.da_nop && !body.chot_lai) throw new Loi(409, 'Tháng này đã nộp tiền, muốn chốt lại thì bấm Chốt lại');
  run(`INSERT INTO ns_bh_thang(thang,so_nguoi,env,luc,nguoi) VALUES(?,?,?,?,?) ON CONFLICT(thang) DO UPDATE SET so_nguoi=excluded.so_nguoi, env=excluded.env, luc=excluded.luc, nguoi=excluded.nguoi`,
    thang, so, env, now(), nsNguoi(p));
  audit(req, p.u.id, 'ns_bh_chot', thang); return {ok: true};
});
R('POST', '/api/ns/bh/thang/:thang/cap-nhat', ({req, params, body}) => {
  const p = NS_SUA(req), t = q1('SELECT thang FROM ns_bh_thang WHERE thang=?', params.thang); if (!t) throw new Loi(404, 'Tháng này chưa chốt sổ');
  const env = body.env ? kiemEnvNs(body.env, 2e6) : null, bill = body.env_bill ? kiemEnvNs(body.env_bill, 25e6) : null;
  run(`UPDATE ns_bh_thang SET env=COALESCE(?,env), env_bill=COALESCE(?,env_bill), da_nop=COALESCE(?,da_nop), ngay_nop=CASE WHEN ? IS NULL THEN ngay_nop ELSE ? END,
    c12=COALESCE(?,c12), c12_lech=COALESCE(?,c12_lech), luc=?, nguoi=? WHERE thang=?`,
    env, bill, body.da_nop == null ? null : body.da_nop ? 1 : 0, body.da_nop == null ? null : 1, body.da_nop ? ngayHopLe(body.ngay_nop) || ngayVN() : null,
    body.c12 == null ? null : body.c12 ? 1 : 0, body.c12_lech == null ? null : body.c12_lech ? 1 : 0, now(), nsNguoi(p), t.thang);
  audit(req, p.u.id, 'ns_bh_thang', t.thang + (body.da_nop ? ' nộp' : '') + (body.c12 ? ' c12' : '')); return {ok: true};
});
R('GET', '/api/ns/bh/thang/:thang/bill', ({req, params}) => { NS_XEM(req); const t = q1('SELECT env_bill FROM ns_bh_thang WHERE thang=?', params.thang); return {env: t?.env_bill ? JSON.parse(t.env_bill) : null}; });
R('POST', '/api/ns/bh/cd', ({req, body}) => {
  const p = NS_SUA(req);
  const nv = q1('SELECT id FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if (!NS_CD[body.loai]) throw new Loi(400, 'Chọn loại chế độ');
  if (!NS_CD_TT[body.trang_thai || 'ho_so']) throw new Loi(400, 'Trạng thái lạ');
  const tu = ngayHopLe(body.tu), den = ngayHopLe(body.den); if (tu && den && den < tu) throw new Loi(400, 'Ngày kết thúc phải sau ngày bắt đầu');
  const env = body.env ? kiemEnvNs(body.env) : null, tep = body.env_tep ? kiemEnvNs(body.env_tep, 40e6) : null;
  const id = Number(body.id) || 0;
  if (id) {
    if (!q1('SELECT id FROM ns_bh_cd WHERE id=?', id)) throw new Loi(404, 'Không có hồ sơ chế độ này');
    run('UPDATE ns_bh_cd SET nv_id=?, loai=?, tu=?, den=?, trang_thai=?, env=COALESCE(?,env), env_tep=COALESCE(?,env_tep), luc=?, nguoi=? WHERE id=?',
      nv.id, body.loai, tu, den, body.trang_thai || 'ho_so', env, tep, now(), nsNguoi(p), id);
  } else run('INSERT INTO ns_bh_cd(nv_id,loai,tu,den,trang_thai,env,env_tep,luc,nguoi) VALUES(?,?,?,?,?,?,?,?,?)', nv.id, body.loai, tu, den, body.trang_thai || 'ho_so', env, tep, now(), nsNguoi(p));
  audit(req, p.u.id, 'ns_bh_cd', body.loai); return {ok: true};
});
R('GET', '/api/ns/bh/cd/:id/tep', ({req, params}) => { NS_XEM(req); const c = q1('SELECT env_tep FROM ns_bh_cd WHERE id=?', +params.id); return {env: c?.env_tep ? JSON.parse(c.env_tep) : null}; });
R('POST', '/api/ns/bh/cd/:id/xoa', ({req, params}) => { const p = NS_SUA(req); run('DELETE FROM ns_bh_cd WHERE id=?', +params.id); audit(req, p.u.id, 'ns_bh_cd_xoa', params.id); return {ok: true}; });
// Nhắc bảo hiểm mỗi ngày 9h: biến động chưa nộp lên BHXH, từ ngày 20 nhắc tháng chưa nộp tiền / chưa chốt, đầu tháng nhắc đối chiếu C12, chế độ BHXH đã trả mà chưa trả nhân sự
function nsNhacBh(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 9 || keyGet('ns_bh_nhac_ngay') === hom)) return null;
  keySet('ns_bh_nhac_ngay', hom);
  const ngay = +hom.slice(8, 10), thang = hom.slice(0, 7);
  const d0 = new Date(hom + 'T00:00:00Z'); d0.setUTCMonth(d0.getUTCMonth() - 1); const truoc = d0.toISOString().slice(0, 7);
  const dong = [];
  const bd = q("SELECT b.loai, b.thang, n.ho_ten, n.bo_phan FROM ns_bh_bd b JOIN ns_nv n ON n.id=b.nv_id WHERE b.trang_thai='cho' ORDER BY b.thang, b.id");
  if (bd.length) dong.push(`- ${bd.length} biến động chưa báo lên BHXH:\n${bd.slice(0, 15).map(x => `   · ${NS_BD[x.loai]}: ${nsTen(x)} (tháng ${x.thang.slice(5)}/${x.thang.slice(0, 4)})`).join('\n')}${bd.length > 15 ? '\n   · ...' : ''}`);
  const t = q1('SELECT * FROM ns_bh_thang WHERE thang=?', thang);
  if (ngay >= 20 && !t) dong.push(`- Chưa chốt sổ bảo hiểm tháng ${thang.slice(5)}. Hạn nộp tiền là ngày cuối tháng.`);
  else if (ngay >= 20 && !t.da_nop) dong.push(`- Chưa nộp tiền bảo hiểm tháng ${thang.slice(5)}. Hạn là ngày cuối tháng, chậm bị tính lãi.`);
  const tt = q1('SELECT * FROM ns_bh_thang WHERE thang=?', truoc);
  if (ngay >= 5 && tt && !tt.c12) dong.push(`- Chưa đối chiếu thông báo C12 của BHXH tháng ${truoc.slice(5)}.`);
  if (tt?.c12_lech || t?.c12_lech) dong.push('- Có tháng đối chiếu C12 bị LỆCH, cần làm điều chỉnh với BHXH.');
  const cd = q("SELECT c.loai, n.ho_ten, n.bo_phan FROM ns_bh_cd c JOIN ns_nv n ON n.id=c.nv_id WHERE c.trang_thai='bhxh_tra'");
  if (cd.length) dong.push(`- BHXH đã trả tiền chế độ nhưng chưa trả nhân sự: ${cd.map(x => `${nsTen(x)} (${NS_CD[x.loai]})`).join(', ')}`);
  if (!dong.length) return null;
  // không nhắc lặp mỗi ngày nếu chỉ còn biến động chờ: nhắc thứ 2, thứ 5 và từ ngày 20
  const thu = new Date(hom + 'T00:00:00Z').getUTCDay();
  if (!ep && dong.length === 1 && bd.length && ngay < 20 && ![1, 4].includes(thu)) return null;
  if (ngay >= 20 || dong.length > (bd.length ? 1 : 0)) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'bh', ma: 'bh:' + thang, noi_dung: `${dong.length} việc bảo hiểm tháng ${thang.slice(5)}`});
  const tin = `🛡️ Việc bảo hiểm cần làm:\n${dong.join('\n')}\nHCNS vào app, tab HCNS > Bảo hiểm.`;
  baoTelegram(tin); nsBaoNhom(tin);
  return tin;
}
setInterval(() => { try { nsNhacBh(); } catch (e) { console.error('[ns bh]', e.message); } }, 600e3).unref();
R('POST', '/api/ns/bh/nhac-thu', ({req}) => { CHU(req); return {tin: nsNhacBh(true)}; });

// ===== Hành chính: công văn, tài sản thiết bị, giấy phép, hợp đồng và chi phí định kỳ, mượn con dấu / hồ sơ =====
// Thông tin chung để chữ thường (bot cần đọc hạn); file scan niêm phong như hồ sơ nhân sự (chủ + khoá nhân sự).
db.exec(`CREATE TABLE IF NOT EXISTS hc_muc(id INTEGER PRIMARY KEY, loai TEXT NOT NULL, tieu_de TEXT NOT NULL, data TEXT, han TEXT, het_han TEXT, chu_ky INTEGER DEFAULT 0,
  trang_thai TEXT NOT NULL, env_tep TEXT, tao_luc INTEGER, luc INTEGER, nguoi TEXT);
CREATE TABLE IF NOT EXISTS hc_nk(id INTEGER PRIMARY KEY, muc_id INTEGER NOT NULL, noi_dung TEXT, ngay TEXT, luc INTEGER, nguoi TEXT);
CREATE INDEX IF NOT EXISTS hc_nk_muc ON hc_nk(muc_id);`);
// trước: số ngày nhắc trước hạn; xong: trạng thái coi như đã xong (không nhắc nữa)
const HC_LOAI = {
  cv: {ten: 'Công văn', tt: {cho: 'Chờ xử lý', xong: 'Đã xử lý', luu: 'Chỉ lưu'}, xong: ['xong', 'luu'], truoc: 2, han: 'Hạn xử lý'},
  ts: {ten: 'Tài sản, thiết bị', tt: {dung: 'Đang dùng', hong: 'Hỏng / đang sửa', thanh_ly: 'Đã thanh lý'}, xong: ['thanh_ly'], truoc: 7, han: 'Bảo trì tới'},
  gp: {ten: 'Giấy phép, chứng nhận', tt: {con: 'Còn hiệu lực', dang_lam: 'Đang gia hạn', het: 'Hết / huỷ'}, xong: ['het'], truoc: 60, han: 'Hết hạn'},
  hd: {ten: 'Hợp đồng, chi phí định kỳ', tt: {con: 'Đang hiệu lực', dung: 'Đã kết thúc'}, xong: ['dung'], truoc: 5, han: 'Thanh toán tới'},
  muon: {ten: 'Mượn con dấu, hồ sơ', tt: {dang: 'Đang mượn', da_tra: 'Đã trả'}, xong: ['da_tra'], truoc: 0, han: 'Hẹn trả'}};
const HC_SUA = NS_SUA, HC_XEM = NS_XEM;
const congNgay = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
R('GET', '/api/hc', ({req}) => {
  const p = HC_XEM(req);
  return {muc: q('SELECT id, loai, tieu_de, data, han, het_han, chu_ky, trang_thai, env_tep IS NOT NULL AS co_tep, tao_luc, luc, nguoi FROM hc_muc ORDER BY id DESC LIMIT 3000')
    .map(m => ({...m, data: m.data ? JSON.parse(m.data) : {}})),
    nk: q('SELECT id, muc_id, noi_dung, ngay, luc, nguoi FROM hc_nk ORDER BY id DESC LIMIT 1000'),
    loai: Object.fromEntries(Object.entries(HC_LOAI).map(([k, v]) => [k, {ten: v.ten, tt: v.tt, xong: v.xong, truoc: v.truoc, han: v.han}])),
    hom_nay: ngayVN(), sua: ['chu', 'hcns'].includes(p.u.role)};
});
R('POST', '/api/hc', ({req, body}) => {
  const p = HC_SUA(req), L = HC_LOAI[body.loai]; if (!L) throw new Loi(400, 'Loại lạ');
  const tieu_de = str(body.tieu_de, 200)?.trim(); if (!tieu_de) throw new Loi(400, 'Nhập tên / trích yếu');
  const tt = body.trang_thai || Object.keys(L.tt)[0]; if (!L.tt[tt]) throw new Loi(400, 'Trạng thái lạ');
  const data = {};
  if (body.data && typeof body.data === 'object') for (const [k, v] of Object.entries(body.data).slice(0, 30)) if (/^\w{1,30}$/.test(k) && v != null && v !== '') data[k] = typeof v === 'number' ? v : str(String(v), 1000);
  const dataS = JSON.stringify(data); if (dataS.length > 20e3) throw new Loi(413, 'Dữ liệu quá dài');
  const han = ngayHopLe(body.han), het_han = ngayHopLe(body.het_han), chu_ky = Math.max(0, Math.min(3650, parseInt(body.chu_ky) || 0));
  const tep = body.env_tep ? kiemEnvNs(body.env_tep, 40e6) : null, id = Number(body.id) || 0;
  if (id) {
    const cu = q1('SELECT loai FROM hc_muc WHERE id=?', id); if (!cu) throw new Loi(404, 'Không có mục này'); if (cu.loai !== body.loai) throw new Loi(400, 'Không đổi loại được');
    run('UPDATE hc_muc SET tieu_de=?, data=?, han=?, het_han=?, chu_ky=?, trang_thai=?, env_tep=COALESCE(?,env_tep), luc=?, nguoi=? WHERE id=?', tieu_de, dataS, han, het_han, chu_ky, tt, tep, now(), nsNguoi(p), id);
    audit(req, p.u.id, 'hc_sua', body.loai + ' ' + id); return {ok: true, id};
  }
  const moi = Number(run('INSERT INTO hc_muc(loai,tieu_de,data,han,het_han,chu_ky,trang_thai,env_tep,tao_luc,luc,nguoi) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
    body.loai, tieu_de, dataS, han, het_han, chu_ky, tt, tep, now(), now(), nsNguoi(p)).lastInsertRowid);
  audit(req, p.u.id, 'hc_them', body.loai + ' ' + moi); return {ok: true, id: moi};
});
// Ghi xong 1 lần (bảo trì xong, đã thanh toán, đã xử lý, đã trả): ghi nhật ký; có chu kỳ thì dời hạn sang kỳ sau
R('POST', '/api/hc/:id/xong', ({req, params, body}) => {
  const p = HC_SUA(req), m = q1('SELECT * FROM hc_muc WHERE id=?', +params.id); if (!m) throw new Loi(404, 'Không có mục này');
  const L = HC_LOAI[m.loai], ngay = ngayHopLe(body.ngay) || ngayVN();
  run('INSERT INTO hc_nk(muc_id,noi_dung,ngay,luc,nguoi) VALUES(?,?,?,?,?)', m.id, str(body.ghi, 500) || 'Đã xong', ngay, now(), nsNguoi(p));
  let han = m.han, tt = m.trang_thai;
  if (m.chu_ky > 0) { han = congNgay(m.han && m.han > ngay ? m.han : ngay, m.chu_ky); while (han <= ngay) han = congNgay(han, m.chu_ky); }
  else if (m.loai === 'cv') tt = 'xong'; else if (m.loai === 'muon') tt = 'da_tra'; else han = null;
  if (m.loai === 'ts' && tt === 'hong' && body.sua_xong) tt = 'dung';
  run('UPDATE hc_muc SET han=?, trang_thai=?, luc=?, nguoi=? WHERE id=?', han, tt, now(), nsNguoi(p), m.id);
  audit(req, p.u.id, 'hc_xong', m.loai + ' ' + m.id); return {ok: true, han, trang_thai: tt, ten: L.ten};
});
R('GET', '/api/hc/:id/tep', ({req, params}) => { HC_XEM(req); const m = q1('SELECT env_tep FROM hc_muc WHERE id=?', +params.id); return {env: m?.env_tep ? JSON.parse(m.env_tep) : null}; });
R('POST', '/api/hc/:id/xoa', ({req, params}) => {
  const p = HC_SUA(req), m = q1('SELECT loai, tieu_de FROM hc_muc WHERE id=?', +params.id); if (!m) throw new Loi(404, 'Không có mục này');
  run('DELETE FROM hc_nk WHERE muc_id=?', +params.id); run('DELETE FROM hc_muc WHERE id=?', +params.id);
  audit(req, p.u.id, 'hc_xoa', m.loai + ' ' + params.id); return {ok: true};
});
// Nhắc hành chính 9h mỗi ngày: việc tới hạn / quá hạn theo từng loại
function hcViecTon(hom = ngayVN()) {
  const ds = [];
  for (const m of q('SELECT id, loai, tieu_de, han, het_han, trang_thai FROM hc_muc')) {
    const L = HC_LOAI[m.loai]; if (!L || L.xong.includes(m.trang_thai)) continue;
    for (const [d, nhan] of [[m.han, L.han], [m.het_han, 'Hết hạn']]) {
      if (!d) continue;
      const c = Math.round((Date.parse(d) - Date.parse(hom)) / 864e5);
      if (c <= Math.max(L.truoc, m.loai === 'hd' && nhan === 'Hết hạn' ? 30 : 0)) ds.push({...m, nhan, c, ten_loai: L.ten});
    }
    if (m.loai === 'ts' && m.trang_thai === 'hong') ds.push({...m, nhan: 'Đang hỏng', c: 0, ten_loai: L.ten, hong: true});
  }
  return ds.sort((a, b) => a.c - b.c);
}
function hcNhac(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 9 || keyGet('hc_nhac_ngay') === hom)) return null;
  keySet('hc_nhac_ngay', hom);
  const ds = hcViecTon(hom); if (!ds.length) return null;
  for (const x of ds) if (x.hong || x.c < 0) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'hc', ma: `hc:${x.id}:${x.nhan}`, noi_dung: `${x.ten_loai}: ${x.tieu_de}`});
  const dong = ds.slice(0, 25).map(x => `- ${x.ten_loai}: ${x.tieu_de} · ${x.hong ? 'đang hỏng, chưa sửa xong' : `${x.nhan} ${x.c < 0 ? `QUÁ ${-x.c} ngày` : x.c === 0 ? 'HÔM NAY' : `còn ${x.c} ngày`}`}`);
  const tin = `🏢 Việc hành chính cần làm (${ds.length}):\n${dong.join('\n')}${ds.length > 25 ? '\n- ...' : ''}\nHCNS vào app, tab Hành chính.`;
  baoTelegram(tin); nsBaoNhom(tin);
  return tin;
}
setInterval(() => { try { hcNhac(); } catch (e) { console.error('[hc]', e.message); } }, 600e3).unref();
R('POST', '/api/hc/nhac-thu', ({req}) => { CHU(req); return {tin: hcNhac(true)}; });

// ---------- Tuyển dụng: HCNS gửi hồ sơ ứng viên, bot nhắn link riêng cho người phỏng vấn hẹn lịch, phỏng vấn xong duyệt / loại báo ngược ----------
db.exec(`CREATE TABLE IF NOT EXISTS td_uv(id INTEGER PRIMARY KEY, vi_tri TEXT NOT NULL, bo_phan TEXT, nguon TEXT, env TEXT, pv_env TEXT, tok_hash TEXT UNIQUE,
  pv_ten TEXT, pv_tg TEXT, trang_thai TEXT NOT NULL DEFAULT 'cho_hen', ngay_pv TEXT, gio_pv TEXT, dia_diem TEXT, pv_ghi TEXT, ngay_di_lam TEXT,
  kq_luc INTEGER, gui_luc INTEGER, tao_luc INTEGER, luc INTEGER, nguoi TEXT)`);
const TD_TT = {cho_hen: 'Chờ hẹn phỏng vấn', da_hen: 'Đã hẹn phỏng vấn', duyet: 'Đạt', loai: 'Loại', huy: 'Huỷ / ứng viên rút'};
const tdMa = id => 'UV' + String(id).padStart(3, '0');
const tdVi = d => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '';
// người phỏng vấn nhận tin riêng: quản lý đã gắn Telegram, hoặc người có link bàn giao đã gắn Telegram
function tdNguoiPv() {
  const ds = dxQlTg().map(x => ({k: 'ql:' + x.tg_id, ten: x.ten, tg: x.tg_id}));
  for (const l of q("SELECT token, ten, vai, tg_id, tg_ten FROM bg_link WHERE thu_hoi=0 AND tg_id IS NOT NULL")) if (!ds.some(x => x.tg === l.tg_id)) ds.push({k: 'bg:' + l.token.slice(0, 12), ten: `${l.ten} (${l.vai})`, tg: l.tg_id});
  return ds;
}
function tdBao(uv, text) { const t = `👥 ${tdMa(uv.id)} · ${uv.vi_tri}${uv.bo_phan ? ' (' + uv.bo_phan + ')' : ''}\n${text}`; nsBaoNhom(t); baoTelegram(t); }
R('GET', '/api/td', ({req}) => {
  const p = NS_XEM(req);
  return {ds: q('SELECT id, vi_tri, bo_phan, nguon, env, pv_ten, pv_tg IS NOT NULL AS co_tg, trang_thai, ngay_pv, gio_pv, dia_diem, pv_ghi, ngay_di_lam, kq_luc, gui_luc, tao_luc, luc, nguoi FROM td_uv ORDER BY id DESC LIMIT 2000')
    .map(x => ({...x, ma: tdMa(x.id), env: x.env ? JSON.parse(x.env) : null})),
    tt: TD_TT, nguoi_pv: tdNguoiPv().map(({k, ten}) => ({k, ten})), co_bot: !!tgmDoc()?.token, hom_nay: ngayVN(), sua: NS_SUA_ROLE(p)};
});
const NS_SUA_ROLE = p => ['chu', 'hcns'].includes(p.u.role);
R('POST', '/api/td', ({req, body}) => {
  const p = NS_SUA(req);
  const vi_tri = str(body.vi_tri, 100)?.trim(); if (!vi_tri) throw new Loi(400, 'Nhập vị trí tuyển');
  const env = body.env ? kiemEnvNs(body.env, 30e6) : null;
  let pv_env = null;
  if (body.pv_env) { if (!body.pv_env.iv || !body.pv_env.ct) throw new Loi(400, 'Gói phỏng vấn lỗi'); pv_env = JSON.stringify({iv: String(body.pv_env.iv), ct: String(body.pv_env.ct)}); if (pv_env.length > 30e6) throw new Loi(413, 'File quá nặng'); }
  const id = Number(body.id) || 0;
  if (id) {
    if (!q1('SELECT 1 FROM td_uv WHERE id=?', id)) throw new Loi(404, 'Không có ứng viên này');
    const tt = body.trang_thai && TD_TT[body.trang_thai] ? body.trang_thai : null;
    run('UPDATE td_uv SET vi_tri=?, bo_phan=?, nguon=?, env=COALESCE(?,env), pv_env=COALESCE(?,pv_env), trang_thai=COALESCE(?,trang_thai), luc=?, nguoi=? WHERE id=?',
      vi_tri, str(body.bo_phan, 60), str(body.nguon, 60), env, pv_env, tt, now(), nsNguoi(p), id);
    audit(req, p.u.id, 'td_sua', tdMa(id)); return {ok: true, id};
  }
  if (!env || !pv_env) throw new Loi(400, 'Thiếu hồ sơ ứng viên');
  const moi = Number(run('INSERT INTO td_uv(vi_tri,bo_phan,nguon,env,pv_env,tao_luc,luc,nguoi) VALUES(?,?,?,?,?,?,?,?)', vi_tri, str(body.bo_phan, 60), str(body.nguon, 60), env, pv_env, now(), now(), nsNguoi(p)).lastInsertRowid);
  audit(req, p.u.id, 'td_them', tdMa(moi)); return {ok: true, id: moi, ma: tdMa(moi)};
});
// tạo (lại) link phỏng vấn và gửi cho người phỏng vấn; khoá giải mã nằm sau dấu # nên máy chủ chỉ chuyển tiếp, không lưu
R('POST', '/api/td/:id/link', ({req, params}) => {
  const p = NS_SUA(req), uv = q1('SELECT id FROM td_uv WHERE id=?', +params.id); if (!uv) throw new Loi(404, 'Không có ứng viên này');
  const tok = crypto.randomBytes(24).toString('base64url');
  run('UPDATE td_uv SET tok_hash=?, luc=? WHERE id=?', sha(tok), now(), uv.id);
  audit(req, p.u.id, 'td_link', tdMa(uv.id)); return {token: tok};
});
R('POST', '/api/td/:id/gui', ({req, params, body}) => {
  const p = NS_SUA(req), uv = q1('SELECT * FROM td_uv WHERE id=?', +params.id); if (!uv) throw new Loi(404, 'Không có ứng viên này');
  const link = String(body.link || ''); const m = /\/pv\/([A-Za-z0-9_-]+)#[A-Za-z0-9_-]+$/.exec(link);
  if (!m || sha(m[1]) !== uv.tok_hash) throw new Loi(400, 'Link không khớp, tạo link mới rồi gửi lại');
  const ng = tdNguoiPv().find(x => x.k === body.nguoi_pv);
  const pv_ten = ng?.ten || str(body.pv_ten, 80)?.trim() || null;
  let gui = false;
  if (ng) gui = dxNhanRieng(ng.tg, `👥 Nhờ anh/chị phỏng vấn ứng viên ${tdMa(uv.id)} · vị trí ${uv.vi_tri}${uv.bo_phan ? ' (' + uv.bo_phan + ')' : ''}.\nMở link để xem hồ sơ, chọn ngày giờ hẹn; phỏng vấn xong bấm Đạt hoặc Loại ngay trên link:\n${link}\nLink chỉ dành cho anh/chị, đừng chuyển cho người khác.`);
  run('UPDATE td_uv SET pv_ten=?, pv_tg=?, gui_luc=?, luc=? WHERE id=?', pv_ten, ng?.tg || null, now(), now(), uv.id);
  audit(req, p.u.id, 'td_gui', tdMa(uv.id) + ' ' + (pv_ten || ''));
  return {ok: true, gui};
});
R('POST', '/api/td/:id/xoa', ({req, params}) => {
  const p = NS_SUA(req); if (!q1('SELECT 1 FROM td_uv WHERE id=?', +params.id)) throw new Loi(404, 'Không có ứng viên này');
  run('DELETE FROM td_uv WHERE id=?', +params.id); audit(req, p.u.id, 'td_xoa', tdMa(+params.id)); return {ok: true};
});
const tdLink = tok => {
  const uv = /^[A-Za-z0-9_-]{20,80}$/.test(tok || '') && q1('SELECT * FROM td_uv WHERE tok_hash=?', sha(tok));
  if (!uv || uv.trang_thai === 'huy' || (uv.kq_luc && now() - uv.kq_luc > 14 * 864e5)) throw new Loi(404, 'Link không còn hiệu lực');
  return uv;
};
R('GET', '/api/pv/:token', ({params}) => {
  const uv = tdLink(params.token);
  return {ma: tdMa(uv.id), vi_tri: uv.vi_tri, bo_phan: uv.bo_phan, pv_env: JSON.parse(uv.pv_env), trang_thai: uv.trang_thai, tt: TD_TT, pv_ten: uv.pv_ten,
    ngay_pv: uv.ngay_pv, gio_pv: uv.gio_pv, dia_diem: uv.dia_diem, pv_ghi: uv.pv_ghi, ngay_di_lam: uv.ngay_di_lam, hom_nay: ngayVN()};
});
R('POST', '/api/pv/:token', ({req, params, body}) => {
  const uv = tdLink(params.token);
  if (['duyet', 'loai'].includes(uv.trang_thai)) throw new Loi(409, 'Đã có kết quả, muốn đổi thì báo HCNS');
  if (body.act === 'hen') {
    const ngay = ngayHopLe(body.ngay), gio = /^\d{2}:\d{2}$/.test(body.gio || '') ? body.gio : null;
    if (!ngay || !gio) throw new Loi(400, 'Chọn ngày và giờ phỏng vấn');
    if (ngay < ngayVN()) throw new Loi(400, 'Ngày phỏng vấn đã qua');
    const dia = str(body.dia_diem, 200)?.trim() || null, doi = uv.trang_thai === 'da_hen';
    run("UPDATE td_uv SET trang_thai='da_hen', ngay_pv=?, gio_pv=?, dia_diem=?, luc=? WHERE id=?", ngay, gio, dia, now(), uv.id);
    tdBao(uv, `📅 ${uv.pv_ten || 'Người phỏng vấn'} ${doi ? 'ĐỔI lịch' : 'hẹn'} phỏng vấn: ${gio} ngày ${tdVi(ngay)}/${ngay.slice(0, 4)}${dia ? ' tại ' + dia : ''}.\nTuyển dụng báo ứng viên đến đúng giờ.`);
    audit(req, null, 'pv_hen', tdMa(uv.id)); return {ok: true};
  }
  if (body.act === 'kq') {
    if (uv.trang_thai !== 'da_hen') throw new Loi(400, 'Hẹn lịch phỏng vấn trước');
    const kq = body.kq === 'duyet' ? 'duyet' : body.kq === 'loai' ? 'loai' : null; if (!kq) throw new Loi(400, 'Chọn Đạt hoặc Loại');
    const ghi = str(body.ghi, 2000)?.trim(); if (!ghi || ghi.length < 5) throw new Loi(400, 'Ghi nhận xét ngắn (ít nhất 1 câu)');
    const di = kq === 'duyet' ? ngayHopLe(body.ngay_di_lam) : null;
    run('UPDATE td_uv SET trang_thai=?, pv_ghi=?, ngay_di_lam=?, kq_luc=?, luc=? WHERE id=?', kq, ghi, di, now(), now(), uv.id);
    tdBao(uv, kq === 'duyet' ? `✅ ĐẠT phỏng vấn (${uv.pv_ten || 'người phỏng vấn'}).${di ? ' Đi làm từ ' + tdVi(di) + '/' + di.slice(0, 4) + '.' : ''}\nNhận xét: ${ghi}\nTuyển dụng báo ứng viên và làm hồ sơ nhận việc.`
      : `❌ LOẠI sau phỏng vấn (${uv.pv_ten || 'người phỏng vấn'}).\nNhận xét: ${ghi}\nTuyển dụng báo ứng viên.`);
    audit(req, null, 'pv_kq', tdMa(uv.id) + ' ' + kq); return {ok: true};
  }
  throw new Loi(400, 'Thao tác lạ');
});
// nhắc tuyển dụng 9h: gửi link 2 ngày chưa hẹn, quá ngày phỏng vấn 1 ngày chưa có kết quả
function tdViecTon(hom = ngayVN()) {
  const ds = [];
  for (const u of q("SELECT * FROM td_uv WHERE trang_thai IN ('cho_hen','da_hen')")) {
    if (u.trang_thai === 'cho_hen' && !u.gui_luc && now() - u.tao_luc > 864e5) ds.push({u, tin: 'chưa gửi link cho người phỏng vấn', ai: 'hcns'});
    else if (u.trang_thai === 'cho_hen' && u.gui_luc && now() - u.gui_luc > 2 * 864e5) ds.push({u, tin: `${u.pv_ten || 'người phỏng vấn'} chưa hẹn lịch sau ${Math.floor((now() - u.gui_luc) / 864e5)} ngày`, ai: 'pv'});
    else if (u.trang_thai === 'da_hen' && u.ngay_pv && u.ngay_pv < hom) ds.push({u, tin: `đã phỏng vấn ${tdVi(u.ngay_pv)} nhưng ${u.pv_ten || 'người phỏng vấn'} chưa bấm Đạt / Loại`, ai: 'pv'});
  }
  return ds;
}
function tdNhac(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 9 || keyGet('td_nhac_ngay') === hom)) return null;
  keySet('td_nhac_ngay', hom);
  const ds = tdViecTon(hom); if (!ds.length) return null;
  for (const x of ds) nhacGhi({bo_phan: x.ai === 'pv' ? 'Phỏng vấn' : 'HCNS', nguoi: x.ai === 'pv' ? x.u.pv_ten || 'Người phỏng vấn' : 'HCNS', loai: 'td', ma: `td:${x.u.id}:${x.u.trang_thai}`, noi_dung: `${tdMa(x.u.id)} ${x.tin}`});
  for (const x of ds) if (x.ai === 'pv' && x.u.pv_tg) dxNhanRieng(x.u.pv_tg, `⏰ Nhắc: ứng viên ${tdMa(x.u.id)} · ${x.u.vi_tri}: ${x.tin}. Mở lại link phỏng vấn đã nhận để xử lý.`);
  const tin = `👥 Tuyển dụng còn tồn (${ds.length}):\n${ds.slice(0, 25).map(x => `- ${tdMa(x.u.id)} · ${x.u.vi_tri}: ${x.tin}`).join('\n')}`;
  nsBaoNhom(tin); baoTelegram(tin); return tin;
}
setInterval(() => { try { tdNhac(); } catch (e) { console.error('[td]', e.message); } }, 600e3).unref();
R('POST', '/api/td/nhac-thu', ({req}) => { CHU(req); return {tin: tdNhac(true)}; });

// ===== Nhắc việc: sổ ghi mọi lần bot nhắc, leo thang, tổng hợp tuần/tháng =====
db.exec(`CREATE TABLE IF NOT EXISTS nhac_log(id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, ngay TEXT NOT NULL, bo_phan TEXT NOT NULL, nguoi TEXT NOT NULL,
  loai TEXT NOT NULL, ma TEXT NOT NULL, noi_dung TEXT, lan INTEGER NOT NULL DEFAULT 1, loi INTEGER NOT NULL DEFAULT 0, bao INTEGER NOT NULL DEFAULT 0,
  huy INTEGER NOT NULL DEFAULT 0, huy_ly_do TEXT, huy_nguoi TEXT, UNIQUE(ngay, loai, ma, nguoi));
CREATE INDEX IF NOT EXISTS nhac_log_ngay ON nhac_log(ngay);`);
const NHAC_LOAI = {thieu_ma: 'Gửi ảnh/tin thiếu mã KH', thieu_ky: 'Thiếu ảnh phiếu khách ký', thieu_dv: 'Tư vấn chưa bàn giao dịch vụ', chua_bill: 'Thu tiền chưa có bill',
  hc: 'Việc hành chính quá hạn', giay: 'Giấy tờ nhân sự thiếu / hết hạn', bh: 'Bảo hiểm chưa xử lý', td: 'Tuyển dụng tồn', dx: 'Đề xuất chờ duyệt quá 24h', kho: 'Phiếu kho chờ duyệt quá 24h'};
NHAC_LOAI.cong = 'Chấm công, lương chưa chốt';
NHAC_LOAI.cv = 'Việc được giao quá hạn';
// loại tính lỗi ngay từ lần đầu (đã vi phạm quy trình), còn lại tính lỗi khi bị nhắc tới ngưỡng
const NHAC_LOI_NGAY = new Set(['thieu_ma']);
const nhacCfg = () => { let c = {}; try { c = JSON.parse(keyGet('nhac_cfg') || '{}'); } catch {} return {nguong: c.nguong >= 2 && c.nguong <= 10 ? c.nguong : 3, ql: c.ql >= 2 && c.ql <= 10 ? c.ql : 2}; };
// Ghi 1 lần nhắc. Cùng việc (loai+ma+nguoi) bị nhắc nhiều ngày thì lần tăng dần; mỗi ngày chỉ ghi 1 lần.
function nhacGhi({bo_phan, nguoi, loai, ma, noi_dung}) {
  try {
    nguoi = String(nguoi || '').trim().slice(0, 60) || 'Chưa rõ'; bo_phan = String(bo_phan || '').slice(0, 40) || 'Khác'; ma = String(ma).slice(0, 80);
    const hom = ngayVN(), cfg = nhacCfg();
    if (q1('SELECT 1 FROM nhac_log WHERE ngay=? AND loai=? AND ma=? AND nguoi=?', hom, loai, ma, nguoi)) return 0;
    const lan = (q1('SELECT COUNT(*) n FROM nhac_log WHERE loai=? AND ma=? AND nguoi=? AND huy=0', loai, ma, nguoi).n || 0) + 1;
    const loi = NHAC_LOI_NGAY.has(loai) || lan >= cfg.nguong ? 1 : 0;
    run('INSERT INTO nhac_log(luc,ngay,bo_phan,nguoi,loai,ma,noi_dung,lan,loi) VALUES(?,?,?,?,?,?,?,?,?)', now(), hom, bo_phan, nguoi, loai, ma, String(noi_dung || '').slice(0, 300), lan, loi);
    return lan;
  } catch (e) { console.error('[nhac]', e.message); return 0; }
}
function nhacNhom() { const v = keyGet('nhac_nhom'); return v || ''; }
function nhacGuiNhom(text) {
  const nhom = nhacNhom();
  if (nhom && botGoi) botGoi('sendMessage', {chat_id: nhom, text}).catch(e => console.log('[nhac] không báo được nhóm chung', e.message));
  else baoTelegram(text);
}
// Leo thang: lần >= ql thì báo riêng quản lý; lần >= ngưỡng lỗi thì nêu tên trên nhóm chung. Gom 1 tin mỗi đợt.
function nhacLeoThang() {
  const cfg = nhacCfg();
  const ds = q('SELECT * FROM nhac_log WHERE bao=0 AND huy=0 AND lan>=? AND luc>? ORDER BY bo_phan, nguoi', cfg.ql, now() - 2 * 864e5);
  if (!ds.length) return null;
  run(`UPDATE nhac_log SET bao=1 WHERE id IN (${ds.map(() => '?').join(',')})`, ...ds.map(x => x.id));
  const dong = x => `- ${x.nguoi} (${x.bo_phan}): ${NHAC_LOAI[x.loai] || x.loai}${x.noi_dung ? ' · ' + x.noi_dung : ''} · nhắc lần ${x.lan}`;
  const loi = ds.filter(x => x.lan >= cfg.nguong), ql = ds.filter(x => x.lan < cfg.nguong);
  if (ql.length) dxBaoQl(`⚠️ Việc đã nhắc ${cfg.ql} lần trở lên mà chưa xong (${ql.length}):\n${ql.slice(0, 30).map(dong).join('\n')}${ql.length > 30 ? '\n- ...' : ''}\nQuản lý đôn đốc giúp, lần nhắc thứ ${cfg.nguong} sẽ tính là LỖI và báo nhóm chung.`);
  if (loi.length) nhacGuiNhom(`🔴 Ghi LỖI do nhắc ${cfg.nguong} lần chưa xử lý (${loi.length}):\n${loi.slice(0, 30).map(dong).join('\n')}${loi.length > 30 ? '\n- ...' : ''}`);
  return {ql: ql.length, loi: loi.length};
}
// Quét thêm những việc chưa có bộ nhắc riêng: đề xuất và phiếu kho chờ duyệt quá 24h
function nhacQuet(ep = false) {
  const hom = ngayVN();
  if (!ep && (new Date(now() + 7 * 3600e3).getUTCHours() < 9 || keyGet('nhac_quet_ngay') === hom)) return null;
  keySet('nhac_quet_ngay', hom);
  const dx = q("SELECT so, phong FROM dx_phieu WHERE trang_thai='cho_duyet' AND luc<?", now() - 864e5);
  for (const p of dx) nhacGhi({bo_phan: 'Quản lý', nguoi: 'Quản lý duyệt', loai: 'dx', ma: p.so, noi_dung: `${p.so} (${DX_PHONG[p.phong] || p.phong})`});
  const kho = q("SELECT id, so FROM kho_phieu WHERE trang_thai='cho_duyet' AND luc<?", now() - 864e5);
  for (const p of kho) nhacGhi({bo_phan: 'Quản lý', nguoi: 'Quản lý duyệt', loai: 'kho', ma: 'kho:' + p.id, noi_dung: p.so || 'phiếu #' + p.id});
  try { ccNhacQuet(); } catch (e) { console.error('[cc]', e.message); }
  if (dx.length || kho.length) dxBaoQl(`⏰ Còn ${dx.length ? dx.length + ' đề xuất' : ''}${dx.length && kho.length ? ' và ' : ''}${kho.length ? kho.length + ' phiếu kho' : ''} chờ duyệt quá 24 giờ. Vào app để duyệt.`);
  return dx.length + kho.length;
}
const nhacTuan = d => { const t = new Date(d + 'T00:00:00Z'); const thu = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - thu); return t.toISOString().slice(0, 10); };
const nhacCong = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function nhacThongKe(tu, den) {
  const ds = q('SELECT bo_phan, nguoi, loai, loi FROM nhac_log WHERE ngay>=? AND ngay<=? AND huy=0', tu, den);
  const gom = k => { const m = new Map(); for (const x of ds) { const key = k(x); const o = m.get(key) || {ten: key, nhac: 0, loi: 0}; o.nhac++; o.loi += x.loi; m.set(key, o); } return [...m.values()].sort((a, b) => b.loi - a.loi || b.nhac - a.nhac); };
  return {tu, den, nhac: ds.length, loi: ds.reduce((s, x) => s + x.loi, 0), nguoi: gom(x => x.nguoi + '|' + x.bo_phan).map(o => ({...o, ten: o.ten.split('|')[0], bo_phan: o.ten.split('|')[1]})),
    bo_phan: gom(x => x.bo_phan), loai: gom(x => NHAC_LOAI[x.loai] || x.loai)};
}
function nhacTinTongHop(kieu, tu, den, tuTruoc, denTruoc) {
  const a = nhacThongKe(tu, den), b = nhacThongKe(tuTruoc, denTruoc);
  const ss = (x, y) => y ? ` (${x >= y ? '+' : ''}${x - y} so với ${kieu} trước)` : '';
  const vi = d => d.split('-').reverse().slice(0, 2).join('/');
  const dong = [`📊 TỔNG HỢP NHẮC VIỆC ${kieu.toUpperCase()} ${vi(tu)} - ${vi(den)}`, `Bị nhắc: ${a.nhac} lần${ss(a.nhac, b.nhac)}`, `Lỗi: ${a.loi}${ss(a.loi, b.loi)}`];
  if (!a.nhac) return dong.concat('Không ai bị nhắc. Tốt!').join('\n');
  dong.push('', 'Theo bộ phận:', ...a.bo_phan.map(x => `- ${x.ten}: ${x.nhac} nhắc, ${x.loi} lỗi`));
  dong.push('', 'Nhiều nhất (người):', ...a.nguoi.slice(0, 10).map((x, i) => `${i + 1}. ${x.ten} (${x.bo_phan}): ${x.nhac} nhắc, ${x.loi} lỗi`));
  dong.push('', 'Lỗi hay gặp:', ...a.loai.slice(0, 5).map(x => `- ${x.ten}: ${x.nhac}`));
  return dong.join('\n');
}
function nhacBaoKy(ep) {
  const hom = ngayVN(), gio = new Date(now() + 7 * 3600e3).getUTCHours();
  if (!ep && gio < 8) return null;
  const ra = [];
  const tuanNay = nhacTuan(hom);
  if (ep === 'tuan' || (!ep && hom === tuanNay && keyGet('nhac_bao_tuan') !== tuanNay)) {
    if (!ep) keySet('nhac_bao_tuan', tuanNay);
    const tu = nhacCong(tuanNay, -7), den = nhacCong(tuanNay, -1);
    const t = nhacTinTongHop('tuần', tu, den, nhacCong(tu, -7), nhacCong(tu, -1)); nhacGuiNhom(t); ra.push(t);
  }
  const thangNay = hom.slice(0, 7);
  if (ep === 'thang' || (!ep && hom.endsWith('-01') && keyGet('nhac_bao_thang') !== thangNay)) {
    if (!ep) keySet('nhac_bao_thang', thangNay);
    const den = nhacCong(thangNay + '-01', -1), tu = den.slice(0, 7) + '-01';
    const den2 = nhacCong(tu, -1), tu2 = den2.slice(0, 7) + '-01';
    const t = nhacTinTongHop('tháng', tu, den, tu2, den2); nhacGuiNhom(t); ra.push(t);
  }
  return ra.join('\n\n') || null;
}
setInterval(() => { try { nhacQuet(); nhacLeoThang(); nhacBaoKy(); } catch (e) { console.error('[nhac]', e.message); } }, 600e3).unref();
const NHAC_XEM = req => canDangNhap(req, {roles: ['chu', 'quanly']});
R('GET', '/api/nhac', ({req, url}) => {
  const p = NHAC_XEM(req), hom = ngayVN();
  const tu = ngayHopLe(url.searchParams.get('tu')) ? url.searchParams.get('tu') : nhacTuan(hom);
  const den = ngayHopLe(url.searchParams.get('den')) ? url.searchParams.get('den') : hom;
  const tk = nhacThongKe(tu, den);
  // 8 tuần gần nhất để vẽ xu hướng
  const tuan = []; for (let i = 7; i >= 0; i--) { const a = nhacCong(nhacTuan(hom), -7 * i), b = nhacCong(a, 6); const t = nhacThongKe(a, b); tuan.push({tu: a, nhac: t.nhac, loi: t.loi}); }
  return {...tk, tuan, cfg: nhacCfg(), loai_ten: NHAC_LOAI,
    ds: q('SELECT id, luc, ngay, bo_phan, nguoi, loai, noi_dung, lan, loi, huy, huy_ly_do, huy_nguoi FROM nhac_log WHERE ngay>=? AND ngay<=? ORDER BY id DESC LIMIT 500', tu, den),
    ...(p.u.role === 'chu' ? {nhom: nhacNhom(), nhom_ds: nhomBot()} : {})};
});
R('POST', '/api/nhac/cfg', ({req, body}) => {
  const p = CHU(req), id = String(body.nhom ?? nhacNhom());
  if (id && !nhomBot().some(n => n.id === id)) throw new Loi(400, 'Nhóm này chưa có bot');
  const nguong = Math.round(+body.nguong), ql = Math.round(+body.ql);
  if (!(nguong >= 2 && nguong <= 10) || !(ql >= 2 && ql <= nguong)) throw new Loi(400, 'Ngưỡng không hợp lệ: báo quản lý từ lần 2, tính lỗi từ lần 2 đến 10 và không nhỏ hơn mốc báo quản lý');
  keySet('nhac_cfg', JSON.stringify({nguong, ql})); keySet('nhac_nhom', id);
  audit(req, p.u.id, 'nhac_cfg', `nguong ${nguong}, ql ${ql}, nhom ${id}`); return {ok: true};
});
R('POST', '/api/nhac/:id/huy', ({req, params, body}) => {
  const p = NHAC_XEM(req), x = q1('SELECT * FROM nhac_log WHERE id=?', +params.id);
  if (!x) throw new Loi(404, 'Không thấy lần nhắc này');
  const ly = str(body.ly_do, 300)?.trim(), bo = body.bo !== false;
  if (bo && (!ly || ly.length < 5)) throw new Loi(400, 'Ghi lý do miễn (ít nhất 5 ký tự)');
  run('UPDATE nhac_log SET huy=?, huy_ly_do=?, huy_nguoi=? WHERE id=?', bo ? 1 : 0, bo ? ly : null, bo ? tenNguoi(p.u) : null, x.id);
  audit(req, p.u.id, 'nhac_huy', `${x.id} ${bo ? 'miễn' : 'bỏ miễn'}: ${ly || ''}`); return {ok: true};
});
R('POST', '/api/nhac/bao-thu', ({req, body}) => { CHU(req); return {tin: nhacBaoKy(body.kieu === 'thang' ? 'thang' : 'tuan')}; });


// ---------- Chấm công, bảng lương, khen thưởng - kỷ luật (chủ 26/12) ----------
// Chấm công: HCNS tải file xuất từ máy vân tay; giờ gốc của máy giữ nguyên (goc), sửa tay phải ghi lý do và chủ xem được hết.
// Lương và số tiền thưởng/trừ: niêm phong cho chủ + khoá nhân sự (server không đọc được), quản lý không xem.
try { db.exec('ALTER TABLE ns_nv ADD COLUMN ma_cc TEXT'); } catch {}
try { db.exec('ALTER TABLE ns_nv ADD COLUMN ca TEXT'); } catch {}
db.exec(`CREATE TABLE IF NOT EXISTS ns_cc(nv_id INTEGER NOT NULL, ngay TEXT NOT NULL, thang TEXT NOT NULL, goc TEXT, vao TEXT, ra TEXT, cong_tay REAL, ghi_chu TEXT, sua INTEGER DEFAULT 0, PRIMARY KEY(nv_id, ngay));
CREATE INDEX IF NOT EXISTS ns_cc_thang ON ns_cc(thang);
CREATE TABLE IF NOT EXISTS ns_cc_sua(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, ngay TEXT NOT NULL, thang TEXT NOT NULL, cu TEXT, moi TEXT, ly_do TEXT, nguoi TEXT, luc INTEGER);
CREATE TABLE IF NOT EXISTS ns_cc_tep(id INTEGER PRIMARY KEY, thang TEXT NOT NULL, ten_tep TEXT, sha TEXT, so_dong INTEGER, so_nv INTEGER, nguoi TEXT, luc INTEGER);
CREATE TABLE IF NOT EXISTS ns_cc_chot(thang TEXT PRIMARY KEY, nguoi TEXT, luc INTEGER);
CREATE TABLE IF NOT EXISTS ns_luong(thang TEXT PRIMARY KEY, env TEXT, trang_thai TEXT NOT NULL DEFAULT 'nhap', so_nguoi INTEGER, nguoi TEXT, luc INTEGER, chot_nguoi TEXT, chot_luc INTEGER);
CREATE TABLE IF NOT EXISTS ns_kt(id INTEGER PRIMARY KEY, nv_id INTEGER NOT NULL, loai TEXT NOT NULL, ngay TEXT NOT NULL, hinh_thuc TEXT NOT NULL, thang_luong TEXT, ly_do TEXT, env TEXT,
  nguoi TEXT, luc INTEGER, huy INTEGER DEFAULT 0, huy_ly_do TEXT);
CREATE INDEX IF NOT EXISTS ns_kt_nv ON ns_kt(nv_id);`);
const KT_HINH_THUC = {khen: ['Khen ngợi', 'Thưởng tiền', 'Giấy khen'], kl: ['Nhắc nhở', 'Trừ thưởng', 'Khiển trách', 'Kéo dài thời hạn nâng lương', 'Cách chức', 'Sa thải']};
const gioHopLe = g => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(g || '')) ? String(g) : null;
function ccCfg() {
  let c = {}; try { c = JSON.parse(keyGet('ns_cc_cfg') || '{}'); } catch {}
  const ca = Array.isArray(c.ca) && c.ca.length ? c.ca : [{ten: 'Hành chính', vao: '08:00', ra: '17:30', cong: 1}];
  const so = (v, d, a, b) => typeof v === 'number' && v >= a && v <= b ? v : d;
  return {ca, an_han: so(c.an_han, 5, 0, 60), cong_chuan: so(c.cong_chuan, 26, 20, 31), tru_tre: so(c.tru_tre, 0, 0, 1e6), luong: luongCfg(c.luong)};
}
// Quy chế lương (chủ 26/12, làm đúng chữ): cơ sở 27 công, văn phòng 26 công; mọi mức tiền, mốc công sửa trong Cài đặt lương
const LUONG_MD = {cs_cong: 27, vp_cong: 26, vp_bp: ['HCNS', 'Marketing', 'Tele', 'Kế toán', 'Quay dựng', 'Quản lý'],
  them_moc: 30, them_cong: 2, them_cs: 1, them_vp: 0, tn_nv: 200000, tn_ql: 500000, an_moc1: 15, an_tien1: 250000, an_moc2: 25, an_tien2: 500000,
  ot_he: 1.5, gio_ngay: 8, bh_muc: 5350000, bh_tl: 10.5, muon5: 50000, muon10: 100000, muon15: 150000, muon_hon: 200000, phi_moc: 14, phi_tien: 150000,
  truc1: 20000, truc1_nghi: 40000, truc2: 30000, truc3: 30000, tv_thang: 2, tv_cong: 3, tv_tl: 85};
const LUONG_GIOI = {cs_cong: [20, 31], vp_cong: [20, 31], them_moc: [20, 31], them_cong: [0, 5], them_cs: [0, 1], them_vp: [0, 1], an_moc1: [0, 31], an_moc2: [0, 31],
  ot_he: [1, 4], gio_ngay: [4, 12], bh_tl: [0, 20], phi_moc: [0, 31], tv_thang: [1, 12], tv_cong: [0, 10], tv_tl: [0, 100]};
function luongCfg(c) {
  c = c && typeof c === 'object' ? c : {};
  const o = {};
  for (const [k, d] of Object.entries(LUONG_MD)) {
    if (k === 'vp_bp') { o.vp_bp = Array.isArray(c.vp_bp) ? c.vp_bp.filter(b => NS_BO_PHAN.includes(b)) : d; continue; }
    const [a, b] = LUONG_GIOI[k] || [0, 1e8], v = c[k] == null || c[k] === '' ? NaN : +c[k];
    o[k] = Number.isFinite(v) && v >= a && v <= b ? v : d;
  }
  return o;
}
const ccDaChot = t => !!q1('SELECT 1 FROM ns_cc_chot WHERE thang=?', t);
const luongDaChot = t => q1('SELECT trang_thai FROM ns_luong WHERE thang=?', t)?.trang_thai === 'chot';
R('GET', '/api/ns/cc', ({req, url}) => {
  const p = NS_XEM(req);
  const thang = thangHopLe(url.searchParams.get('thang')) || ngayVN().slice(0, 7);
  const dau = thang + '-01', cuoi = thang + '-31';
  return {thang, cfg: ccCfg(), sua_duoc: p.u.role !== 'quanly', chot: q1('SELECT * FROM ns_cc_chot WHERE thang=?', thang) || null,
    nv: q("SELECT id, ma, ho_ten, bo_phan, chuc_danh, ngay_vao, trang_thai, ngay_nghi, ma_cc, ca FROM ns_nv WHERE trang_thai<>'nghi' OR ngay_nghi>=? ORDER BY bo_phan, ho_ten", dau),
    cc: q('SELECT nv_id, ngay, goc, vao, ra, cong_tay, ghi_chu, sua FROM ns_cc WHERE thang=?', thang),
    sua: q('SELECT s.*, n.ho_ten FROM ns_cc_sua s LEFT JOIN ns_nv n ON n.id=s.nv_id WHERE s.thang=? ORDER BY s.id DESC', thang),
    tep: q('SELECT id, ten_tep, so_dong, so_nv, nguoi, luc FROM ns_cc_tep WHERE thang=? ORDER BY id DESC', thang),
    phep: q("SELECT nguoi, np_tu, np_den, np_loai FROM dx_phieu WHERE nhom='nghi_phep' AND trang_thai='da_duyet' AND np_tu<=? AND np_den>=?", cuoi, dau),
    luong_chot: luongDaChot(thang)};
});
R('POST', '/api/ns/cc/cfg', ({req, body}) => {
  const p = NS_SUA(req);
  const ca = (Array.isArray(body.ca) ? body.ca : []).slice(0, 12).map(c => ({ten: str(c.ten, 30)?.trim(), vao: gioHopLe(c.vao), ra: gioHopLe(c.ra), cong: [0.5, 1, 1.5, 2].includes(+c.cong) ? +c.cong : 1}));
  if (!ca.length || ca.some(c => !c.ten || !c.vao || !c.ra)) throw new Loi(400, 'Mỗi ca cần tên, giờ vào, giờ ra');
  if (new Set(ca.map(c => c.ten)).size !== ca.length) throw new Loi(400, 'Tên ca bị trùng');
  const an_han = +body.an_han, cong_chuan = +body.cong_chuan, tru_tre = +body.tru_tre || 0;
  if (!(an_han >= 0 && an_han <= 60) || !(cong_chuan >= 20 && cong_chuan <= 31) || !(tru_tre >= 0 && tru_tre <= 1e6)) throw new Loi(400, 'Số cài đặt không hợp lệ');
  const luong = luongCfg(body.luong ?? ccCfg().luong);
  keySet('ns_cc_cfg', JSON.stringify({ca, an_han, cong_chuan, tru_tre, luong}));
  audit(req, p.u.id, 'cc_cfg', ca.map(c => `${c.ten} ${c.vao}-${c.ra}`).join(', ').slice(0, 200));
  return {ok: true, cfg: ccCfg()};
});
// Gắn mã máy chấm công và ca cho nhân sự
R('POST', '/api/ns/cc/nv', ({req, body}) => {
  const p = NS_SUA(req);
  const nv = q1('SELECT id, ma, ma_cc FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  if ('ma_cc' in body) {
    const m = str(body.ma_cc, 20)?.trim() || null;
    if (m && q1('SELECT 1 FROM ns_nv WHERE ma_cc=? AND id<>?', m, nv.id)) throw new Loi(409, `Mã máy chấm công ${m} đã gắn cho người khác`);
    run('UPDATE ns_nv SET ma_cc=? WHERE id=?', m, nv.id);
  }
  if ('ca' in body) {
    const ten = new Set(ccCfg().ca.map(c => c.ten));
    const ca = (Array.isArray(body.ca) ? body.ca : []).filter(c => ten.has(c)).slice(0, 6);
    run('UPDATE ns_nv SET ca=? WHERE id=?', ca.length ? ca.join('|') : null, nv.id);
  }
  audit(req, p.u.id, 'cc_gan_nv', nv.ma || String(nv.id));
  return {ok: true};
});
// Nạp file máy chấm công: trình duyệt đọc file, gửi các lần chấm theo mã máy. Ngày đã sửa tay giữ nguyên phần sửa, chỉ cập nhật giờ gốc.
R('POST', '/api/ns/cc/nap', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const thang = thangHopLe(body.thang); if (!thang) throw new Loi(400, 'Chọn tháng');
  if (ccDaChot(thang)) throw new Loi(409, 'Tháng này đã chốt công, chủ mở chốt mới nạp lại được');
  const ds = Array.isArray(body.ds) ? body.ds : null;
  if (!ds || !ds.length || ds.length > 20000) throw new Loi(400, 'File không có lần chấm nào');
  const theoMa = new Map(q('SELECT id, ma_cc FROM ns_nv WHERE ma_cc IS NOT NULL').map(x => [x.ma_cc, x.id]));
  const chuaGan = new Map(), gom = new Map();
  for (const r of ds) {
    const ma = str(String(r.ma_cc ?? ''), 20)?.trim(), ngay = ngayHopLe(r.ngay);
    if (!ma || !ngay || ngay.slice(0, 7) !== thang) continue;
    const gio = (Array.isArray(r.gio) ? r.gio : []).map(gioHopLe).filter(Boolean);
    const id = theoMa.get(ma);
    if (!id) { if (!chuaGan.has(ma)) chuaGan.set(ma, str(r.ten, 60)?.trim() || ''); continue; }
    const k = id + '|' + ngay; gom.set(k, [...new Set([...(gom.get(k) || []), ...gio])].sort());
  }
  db.exec('BEGIN');
  try {
    for (const [k, gio] of gom) {
      const [id, ngay] = k.split('|'), vao = gio[0] || null, ra = gio.length > 1 ? gio[gio.length - 1] : null;
      run(`INSERT INTO ns_cc(nv_id, ngay, thang, goc, vao, ra) VALUES(?,?,?,?,?,?)
        ON CONFLICT(nv_id, ngay) DO UPDATE SET goc=excluded.goc, vao=CASE WHEN sua=1 THEN vao ELSE excluded.vao END, ra=CASE WHEN sua=1 THEN ra ELSE excluded.ra END`,
        +id, ngay, thang, gio.join(' '), vao, ra);
    }
    run('INSERT INTO ns_cc_tep(thang, ten_tep, sha, so_dong, so_nv, nguoi, luc) VALUES(?,?,?,?,?,?,?)', thang, str(body.ten_tep, 120) || '', str(body.sha, 80) || '', ds.length, new Set([...gom.keys()].map(k => k.split('|')[0])).size, ai, now());
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  audit(req, p.u.id, 'cc_nap', `${thang} ${gom.size} ngày-người`);
  return {ok: true, ngay_nguoi: gom.size, chua_gan: [...chuaGan].map(([ma_cc, ten]) => ({ma_cc, ten}))};
});
R('POST', '/api/ns/cc/sua', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const ngay = ngayHopLe(body.ngay); if (!ngay) throw new Loi(400, 'Thiếu ngày');
  const thang = ngay.slice(0, 7);
  if (ccDaChot(thang)) throw new Loi(409, 'Tháng này đã chốt công');
  const nv = q1('SELECT id, ho_ten FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Không có nhân sự này');
  const ly_do = str(body.ly_do, 200)?.trim(); if (!ly_do || ly_do.length < 5) throw new Loi(400, 'Ghi lý do sửa (ít nhất 5 ký tự)');
  const vao = body.vao ? gioHopLe(body.vao) : null, ra = body.ra ? gioHopLe(body.ra) : null;
  if ((body.vao && !vao) || (body.ra && !ra)) throw new Loi(400, 'Giờ phải dạng HH:MM');
  const cong_tay = body.cong_tay === '' || body.cong_tay == null ? null : +body.cong_tay;
  if (cong_tay != null && !(cong_tay >= 0 && cong_tay <= 2)) throw new Loi(400, 'Công từ 0 đến 2');
  const cu = q1('SELECT vao, ra, cong_tay, ghi_chu FROM ns_cc WHERE nv_id=? AND ngay=?', nv.id, ngay);
  const tom = x => x ? `${x.vao || '--'}-${x.ra || '--'}${x.cong_tay != null ? ' công ' + x.cong_tay : ''}${x.ghi_chu ? ' (' + x.ghi_chu + ')' : ''}` : 'trống';
  const ghi_chu = str(body.ghi_chu, 40)?.trim() || null;
  run(`INSERT INTO ns_cc(nv_id, ngay, thang, vao, ra, cong_tay, ghi_chu, sua) VALUES(?,?,?,?,?,?,?,1)
    ON CONFLICT(nv_id, ngay) DO UPDATE SET vao=excluded.vao, ra=excluded.ra, cong_tay=excluded.cong_tay, ghi_chu=excluded.ghi_chu, sua=1`, nv.id, ngay, thang, vao, ra, cong_tay, ghi_chu);
  run('INSERT INTO ns_cc_sua(nv_id, ngay, thang, cu, moi, ly_do, nguoi, luc) VALUES(?,?,?,?,?,?,?,?)', nv.id, ngay, thang, tom(cu), tom({vao, ra, cong_tay, ghi_chu}), ly_do, ai, now());
  audit(req, p.u.id, 'cc_sua', `${nv.ho_ten} ${ngay}`);
  return {ok: true};
});
R('POST', '/api/ns/cc/chot', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const thang = thangHopLe(body.thang); if (!thang) throw new Loi(400, 'Chọn tháng');
  if (body.mo) {
    if (p.u.role !== 'chu') throw new Loi(403, 'Chỉ chủ mở chốt được');
    if (luongDaChot(thang)) throw new Loi(409, 'Bảng lương tháng này đã chốt, mở chốt lương trước');
    run('DELETE FROM ns_cc_chot WHERE thang=?', thang); audit(req, p.u.id, 'cc_mo_chot', thang); return {ok: true};
  }
  if (ccDaChot(thang)) throw new Loi(409, 'Tháng này đã chốt rồi');
  run('INSERT INTO ns_cc_chot(thang, nguoi, luc) VALUES(?,?,?)', thang, ai, now());
  const n = q1('SELECT COUNT(*) n FROM ns_cc_sua WHERE thang=?', thang).n;
  audit(req, p.u.id, 'cc_chot', thang);
  baoTelegram(`🕘 Chấm công tháng ${thang.slice(5)}/${thang.slice(0, 4)} đã được ${ai} chốt. ${n ? n + ' lần sửa tay, anh xem lại lý do trong tab Nhân sự > Chấm công.' : 'Không có lần sửa tay nào.'}`);
  return {ok: true};
});
// Bảng lương: cả bảng niêm phong, chỉ chủ và HCNS mở được
R('GET', '/api/ns/luong', ({req, url}) => {
  NS_SUA(req);
  const thang = thangHopLe(url.searchParams.get('thang')) || ngayVN().slice(0, 7);
  const l = q1('SELECT * FROM ns_luong WHERE thang=?', thang);
  return {thang, luong: l ? {...l, env: l.env ? JSON.parse(l.env) : null} : null, cc_chot: ccDaChot(thang),
    ds_thang: q('SELECT thang, trang_thai, so_nguoi, chot_luc FROM ns_luong ORDER BY thang DESC LIMIT 24')};
});
R('POST', '/api/ns/luong', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const thang = thangHopLe(body.thang); if (!thang) throw new Loi(400, 'Chọn tháng');
  const cu = q1('SELECT trang_thai FROM ns_luong WHERE thang=?', thang);
  if (body.mo) {
    if (p.u.role !== 'chu') throw new Loi(403, 'Chỉ chủ mở chốt được');
    run("UPDATE ns_luong SET trang_thai='nhap' WHERE thang=?", thang); audit(req, p.u.id, 'luong_mo_chot', thang); return {ok: true};
  }
  if (cu?.trang_thai === 'chot') throw new Loi(409, 'Bảng lương tháng này đã chốt, chủ mở chốt mới sửa được');
  const env = kiemEnvNs(body.env, 2e6);
  const so_nguoi = Math.max(0, Math.min(2000, Number(body.so_nguoi) || 0));
  if (body.chot && !ccDaChot(thang)) throw new Loi(409, 'Chốt chấm công tháng này trước rồi mới chốt lương');
  const tt = body.chot ? 'chot' : 'nhap';
  run(`INSERT INTO ns_luong(thang, env, trang_thai, so_nguoi, nguoi, luc, chot_nguoi, chot_luc) VALUES(?,?,?,?,?,?,?,?)
    ON CONFLICT(thang) DO UPDATE SET env=excluded.env, trang_thai=excluded.trang_thai, so_nguoi=excluded.so_nguoi, nguoi=excluded.nguoi, luc=excluded.luc,
    chot_nguoi=excluded.chot_nguoi, chot_luc=excluded.chot_luc`, thang, env, tt, so_nguoi, ai, now(), body.chot ? ai : null, body.chot ? now() : null);
  audit(req, p.u.id, body.chot ? 'luong_chot' : 'luong_luu', thang);
  if (body.chot) baoTelegram(`💰 Bảng lương tháng ${thang.slice(5)}/${thang.slice(0, 4)} (${so_nguoi} người) đã được ${ai} chốt. Anh vào tab Nhân sự > Bảng lương để xem và duyệt chi.`);
  return {ok: true, trang_thai: tt};
});
// Khen thưởng - kỷ luật: loại, hình thức, ngày, lý do ngắn để rõ; số tiền và nội dung chi tiết niêm phong
R('GET', '/api/ns/kt', ({req, url}) => {
  const p = NS_XEM(req);
  const thang = thangHopLe(url.searchParams.get('thang')) || ngayVN().slice(0, 7);
  return {thang, hinh_thuc: KT_HINH_THUC, sua_duoc: p.u.role !== 'quanly',
    ds: q('SELECT k.id, k.nv_id, k.loai, k.ngay, k.hinh_thuc, k.thang_luong, k.ly_do, k.nguoi, k.luc, k.huy, k.huy_ly_do, n.ho_ten, n.bo_phan' + (p.u.role === 'quanly' ? '' : ', k.env') +
      ' FROM ns_kt k LEFT JOIN ns_nv n ON n.id=k.nv_id ORDER BY k.ngay DESC, k.id DESC LIMIT 1000'),
    nhac: q('SELECT nguoi, bo_phan, COUNT(*) nhac, SUM(loi) loi FROM nhac_log WHERE ngay>=? AND ngay<=? AND huy=0 GROUP BY nguoi, bo_phan ORDER BY SUM(loi) DESC, COUNT(*) DESC', thang + '-01', thang + '-31')};
});
R('POST', '/api/ns/kt', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.username;
  const nv = q1('SELECT id, ho_ten FROM ns_nv WHERE id=?', Number(body.nv_id)); if (!nv) throw new Loi(404, 'Chọn nhân sự');
  const loai = body.loai === 'khen' ? 'khen' : body.loai === 'kl' ? 'kl' : null; if (!loai) throw new Loi(400, 'Chọn khen thưởng hay kỷ luật');
  const hinh_thuc = KT_HINH_THUC[loai].includes(body.hinh_thuc) ? body.hinh_thuc : null; if (!hinh_thuc) throw new Loi(400, 'Chọn hình thức');
  const ngay = ngayHopLe(body.ngay) || ngayVN();
  const ly_do = str(body.ly_do, 200)?.trim(); if (!ly_do || ly_do.length < 5) throw new Loi(400, 'Ghi lý do (ít nhất 5 ký tự)');
  const thang_luong = thangHopLe(body.thang_luong);
  if (thang_luong && luongDaChot(thang_luong)) throw new Loi(409, `Bảng lương tháng ${thang_luong} đã chốt, chọn tháng khác`);
  const env = body.env ? kiemEnvNs(body.env, 50e3) : null;
  const id = Number(run('INSERT INTO ns_kt(nv_id, loai, ngay, hinh_thuc, thang_luong, ly_do, env, nguoi, luc) VALUES(?,?,?,?,?,?,?,?,?)', nv.id, loai, ngay, hinh_thuc, thang_luong, ly_do, env, ai, now()).lastInsertRowid);
  audit(req, p.u.id, loai === 'khen' ? 'kt_khen' : 'kt_ky_luat', `${nv.ho_ten}: ${hinh_thuc}`);
  baoTelegram(`${loai === 'khen' ? '🏅 Khen thưởng' : '⚠️ Kỷ luật'}: ${nv.ho_ten} - ${hinh_thuc}. Lý do: ${ly_do}. Người lập: ${ai}.`);
  return {ok: true, id};
});
R('POST', '/api/ns/kt/:id/huy', ({req, params, body}) => {
  const p = NS_SUA(req);
  const k = q1('SELECT * FROM ns_kt WHERE id=?', Number(params.id)); if (!k) throw new Loi(404, 'Không có mục này');
  if (k.thang_luong && luongDaChot(k.thang_luong)) throw new Loi(409, 'Đã vào bảng lương đã chốt, không huỷ được');
  const ly = str(body.ly_do, 200)?.trim(); if (!ly || ly.length < 5) throw new Loi(400, 'Ghi lý do huỷ (ít nhất 5 ký tự)');
  run('UPDATE ns_kt SET huy=1, huy_ly_do=? WHERE id=?', ly, k.id);
  audit(req, p.u.id, 'kt_huy', `#${k.id}: ${ly}`.slice(0, 200));
  return {ok: true};
});
function ccNhacQuet() {
  const hom = ngayVN(), d = +hom.slice(8, 10);
  if (d < 5) return;
  const t = new Date(hom.slice(0, 7) + '-01T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - 1);
  const tr = t.toISOString().slice(0, 7);
  if (!q1('SELECT 1 FROM ns_cc WHERE thang=? LIMIT 1', tr)) return;
  if (!ccDaChot(tr)) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'cong', ma: 'cc:' + tr, noi_dung: `Chấm công tháng ${tr.slice(5)}/${tr.slice(0, 4)} chưa chốt`});
  else if (d >= 8 && !luongDaChot(tr)) nhacGhi({bo_phan: 'HCNS', nguoi: 'HCNS', loai: 'cong', ma: 'luong:' + tr, noi_dung: `Bảng lương tháng ${tr.slice(5)}/${tr.slice(0, 4)} chưa chốt`});
}


// ---------- Cảnh báo truy cập bất thường (chỉ báo riêng chủ, không chứa tên/SĐT khách) ----------
db.exec(`CREATE TABLE IF NOT EXISTS canh_bao(id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, loai TEXT NOT NULL, user_id INTEGER, ten TEXT, ip TEXT, noi_dung TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS canh_bao_luc ON canh_bao(luc);`);
const CB_TEN = {xem_nhieu: 'Xem quá nhiều hồ sơ', tu_choi: 'Bị chặn quyền nhiều lần', ngoai_gio: 'Đăng nhập ngoài giờ', xuat: 'Xuất hồ sơ', may_moi: 'Đăng nhập từ IP lạ'};
function cbCfg() {
  let c = {}; try { c = JSON.parse(keyGet('cb_cfg') || '{}'); } catch {}
  const so = (v, d, a, b) => Number.isInteger(v) && v >= a && v <= b ? v : d;
  return {xem_gio: so(c.xem_gio, 60, 10, 1000), tu_choi_gio: so(c.tu_choi_gio, 10, 3, 200), dem_tu: so(c.dem_tu, 22, 0, 23), dem_den: so(c.dem_den, 6, 0, 23), ip_moi: c.ip_moi !== false};
}
const cbDem = new Map(); // `${uid}|${loai}|${giờ}` -> số lần
const cbDaBao = new Set();
setInterval(() => { const g = Math.floor(now() / 3600e3); for (const k of cbDem.keys()) if (+k.split('|')[2] < g - 1) cbDem.delete(k); for (const k of cbDaBao) if (+k.split('|')[2] < g - 1) cbDaBao.delete(k); }, 600e3).unref();
function cbBao(loai, u, ip, noi_dung, khoaGio = true) {
  const g = Math.floor(now() / 3600e3), k = `${u?.id ?? ip}|${loai}|${g}`;
  if (khoaGio) { if (cbDaBao.has(k)) return; cbDaBao.add(k); }
  const ten = u ? tenNguoi(u) : '';
  run('INSERT INTO canh_bao(luc,loai,user_id,ten,ip,noi_dung) VALUES(?,?,?,?,?,?)', now(), loai, u?.id ?? null, ten, ip || '', noi_dung);
  baoTelegram(`⚠️ ${CB_TEN[loai] || loai}: ${ten || 'không rõ'} (${u?.role || '?'}) ${noi_dung}. IP ${ip || '?'}.`);
}
function cbTang(loai, u, ip, nguong, moTa) {
  if (!u || u.role === 'chu') return;
  const g = Math.floor(now() / 3600e3), k = `${u.id}|${loai}|${g}`;
  const n = (cbDem.get(k) || 0) + 1; cbDem.set(k, n);
  if (n === nguong) cbBao(loai, u, '', moTa(n));
}
const CB_DOC = /^\/api\/(khach|tra|anh|ns\/giay|xem)\/[^/]+$/;
function cbSauRequest(req, pathname, code) {
  try {
    if (req.method === 'GET' && code === 200 && CB_DOC.test(pathname)) {
      const p = docPhien(req); if (!p) return;
      const c = cbCfg();
      cbTang('xem_nhieu', p.u, ipOf(req), c.xem_gio, n => `đã mở ${n} hồ sơ/ảnh/giấy tờ trong 1 giờ (ngưỡng ${c.xem_gio})`);
    } else if (code === 403) {
      const p = docPhien(req); if (!p) return;
      const c = cbCfg();
      cbTang('tu_choi', p.u, ipOf(req), c.tu_choi_gio, n => `bị chặn ${n} lần trong 1 giờ khi mở chỗ không thuộc quyền (vd ${pathname.replace(/\/[^/]{12,}/g, '/…').slice(0, 40)})`);
    }
  } catch (e) { console.error('[cb]', e.message); }
}
function cbDangNhap(req, u) {
  try {
    if (u.role === 'chu') return;
    const c = cbCfg(), ip = ipOf(req);
    const gio = new Date(now() + 7 * 3600e3).getUTCHours();
    const dem = c.dem_tu > c.dem_den ? (gio >= c.dem_tu || gio < c.dem_den) : (gio >= c.dem_tu && gio < c.dem_den);
    if (dem) cbBao('ngoai_gio', u, ip, `đăng nhập lúc ${String(gio).padStart(2, '0')}h (ngoài giờ ${c.dem_tu}h-${c.dem_den}h)`, false);
    if (c.ip_moi) {
      const cu = q1("SELECT 1 FROM audit WHERE user_id=? AND hanh_dong='dang_nhap' AND ip=? AND luc<? LIMIT 1", u.id, ip, now() - 1000);
      const coCu = q1("SELECT 1 FROM audit WHERE user_id=? AND hanh_dong='dang_nhap' AND luc<? LIMIT 1", u.id, now() - 1000);
      if (coCu && !cu) cbBao('may_moi', u, ip, 'đăng nhập từ địa chỉ mạng chưa từng dùng', false);
    }
  } catch (e) { console.error('[cb]', e.message); }
}
function cbAudit(req, uid, hanh_dong, chi_tiet) {
  if (hanh_dong !== 'xuat_ho_so' || !uid) return;
  const u = q1('SELECT * FROM users WHERE id=?', uid);
  if (u && u.role !== 'chu') cbBao('xuat', u, ipOf(req), 'vừa xuất file hồ sơ khách', false);
}
R('GET', '/api/chu/canh-bao', ({req}) => {
  CHU(req);
  const tu = now() - 30 * 864e5;
  return {cfg: cbCfg(), loai_ten: CB_TEN,
    ds: q('SELECT id,luc,loai,ten,ip,noi_dung FROM canh_bao ORDER BY id DESC LIMIT 200'),
    dem: q('SELECT loai, COUNT(*) n FROM canh_bao WHERE luc>? GROUP BY loai', tu)};
});
R('POST', '/api/chu/canh-bao/cfg', ({req, body}) => {
  CHU(req);
  const c = {xem_gio: +body.xem_gio, tu_choi_gio: +body.tu_choi_gio, dem_tu: +body.dem_tu, dem_den: +body.dem_den, ip_moi: body.ip_moi !== false};
  const ok = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  if (!ok(c.xem_gio, 10, 1000) || !ok(c.tu_choi_gio, 3, 200) || !ok(c.dem_tu, 0, 23) || !ok(c.dem_den, 0, 23)) throw new Loi(400, 'Ngưỡng không hợp lệ');
  keySet('cb_cfg', JSON.stringify(c));
  audit(req, null, 'sua_canh_bao', JSON.stringify(c));
  return {ok: true, cfg: cbCfg()};
});

R('GET', '/api/chu/nhat-ky', ({req}) => {
  CHU(req);
  return {log: q('SELECT a.luc,a.ip,a.hanh_dong,a.chi_tiet,u.username FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 500')};
});
R('GET', '/api/chu/users', ({req}) => {
  CHU(req);
  return {users: q('SELECT id,username,role,ten_hien,tele_crm,team,must_change,active,locked_until,(totp_secret IS NOT NULL) AS co_totp,tao_luc FROM users WHERE role<>? AND form_token IS NULL ORDER BY role,username', 'javis')};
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
    if (body.role === 'lead') run('UPDATE users SET team=? WHERE id=?', str(body.team, 30) || null, r.lastInsertRowid);
    if (CO_BOC.has(body.role)) run('INSERT INTO user_keys(user_id,boc) VALUES(?,?)', r.lastInsertRowid, JSON.stringify(body.boc));
    if (body.role === 'cskh') {
      const ten = str(body.ten_hien, 60) || username, token = crypto.randomBytes(24).toString('base64url');
      run('INSERT INTO bg_link(token,ten,vai,tao_luc,nguoi) VALUES(?,?,?,?,?)', token, 'CSKH ' + ten, 'cskh', now(), ten);
      run('UPDATE users SET bg_token=? WHERE id=?', token, r.lastInsertRowid);
    }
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
  if ('team' in body && u.role === 'lead') run('UPDATE users SET team=? WHERE id=?', str(body.team, 30) || null, u.id);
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
  if (!u || !MAY_DUYET.has(u.role)) throw new Loi(404, 'Chỉ cấp mã cho tài khoản Quản lý, CSKH, Kế toán hoặc HCNS');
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
  // Ghi âm: chỉ ghép theo mã ghi trong ghi chú, không tự đoán theo tên/SĐT/tin trả lời (chủ 26/12)
  const mas = bo.chiMa ? maTin.slice(0, 5) : timMaTin({cha: bo.cha, maTin, sdtTra, tenTra, bienTra, csTra, so_tien, ngay, coAnh: anhEnv.length > 0});
  // Tin chữ không ghép được, không SĐT, ngắn (ok, đã nhận...) thì bỏ, khỏi rác hàng chờ
  if (!mas.length && !anhEnv.length && !sdts.length && text.trim().length < 40 && !(bo.cha && q1('SELECT 1 FROM giay_to_cho WHERE khoa=?', bo.cha))) {
    run('INSERT INTO tg_da(khoa,luc) VALUES(?,?) ON CONFLICT DO NOTHING', bo.khoa, bo.luc || now()); return {bo_qua: true};
  }
  const envPhu = JSON.stringify(await C.niemPhong({chu_thich: str(text, anhEnv.length ? 1000 : 4000), nguoi_gui_tg: str(bo.nguoi_gui, 80),
    luc_tg: new Date(bo.luc).toISOString(), nguon: str(bo.nguon, 120) || 'Nhóm Telegram'}, pubs));
  const ghepBang = bo.chiMa && mas.length ? 'Theo mã trong ghi chú' : bo.cha && mas.length && q1('SELECT 1 FROM tg_ma WHERE khoa=?', bo.cha) ? 'Tự động (trả lời tin đã ghép)' : 'Tự động theo SĐT/tên';
  const envMas = await Promise.all(mas.map(m => envMaCho(m, ghepBang, pubs)));
  db.exec('BEGIN');
  try {
    if (q1('SELECT 1 FROM tg_da WHERE khoa=?', bo.khoa)) { db.exec('ROLLBACK'); return {trung: true}; }
    run('INSERT INTO tg_da(khoa,luc) VALUES(?,?)', bo.khoa, bo.luc || now()); // lúc gửi tin trong nhóm
    if (mas.length) mas.forEach((m, i) => { luuGiayTo(m, envMas[i], envPhu, ngay, anhEnv, bo.khoa, bo.luc); hocGhep(m, sdtTra, bo.khoa); });
    else {
      const cid = Number(run('INSERT INTO giay_to_cho(luc,ngay,ten_tra,so_tien,env,sdt_tra,cs_tra,khoa,cha,bien_tra,ma_tin,chi_ma) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
        bo.luc, ngay, tenTra, so_tien, envPhu, JSON.stringify(sdtTra), JSON.stringify(csTra), bo.khoa, bo.cha || null, JSON.stringify(bienTra), JSON.stringify(maTin), bo.chiMa ? 1 : null).lastInsertRowid);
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
      if (c.chi_ma) continue;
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
      if (!(/^(KH|CTV)\d{1,9}$/.test(ma) || maHopLe(ma)) || !/^\d{4}-\d{2}-\d{2}$/.test(r.ngay || '')) { bo++; continue; }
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
    if (!(/^(KH|CTV)\d{1,9}$/.test(ma) || maHopLe(ma)) || !ten) { bo++; continue; }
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
const GEM_API = ENV.GEMINI_API || 'https://generativelanguage.googleapis.com';
db.exec(`CREATE TABLE IF NOT EXISTS cham(ma_tep TEXT PRIMARY KEY, luc INTEGER NOT NULL, trang_thai TEXT NOT NULL, file_id TEXT, mime TEXT, size INTEGER,
  ngu_canh TEXT, env TEXT, loi TEXT, lan INTEGER DEFAULT 0, xong INTEGER)`);
// Dò bác sĩ được nhắc trong ghi âm đã chấm trước khi có trường bac_si (lượt riêng, không chấm lại điểm)
for (const c of ['bs_tt TEXT', 'bs_env TEXT']) { try { db.exec('ALTER TABLE cham ADD COLUMN ' + c); } catch {} }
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
// chủ 30/12 trưa: ghi âm tư vấn khách KHÔNG CHỐT gửi qua form -> chấm Gemini, tele chỉ xem bản rút gọn. Tệp lưu tạm, chấm xong xoá
try { db.exec('ALTER TABLE cham ADD COLUMN goc_id INTEGER'); } catch {}
db.exec('CREATE INDEX IF NOT EXISTS cham_goc ON cham(goc_id)');
const CHAM_TAM = path.join(DATA_DIR, 'cham-tam');
const xoaTam = fid => { if (String(fid || '').startsWith('tam:')) try { fs.unlinkSync(path.join(CHAM_TAM, String(fid).slice(4).replace(/[^\w-]/g, ''))); } catch {} };
function gaChamForm(ds, {gocId, phieuId, ma, nguoi}) {
  if (!ds?.length) return;
  (async () => {
    const g = gemDoc(); if (!g?.key || g.bat === false) return;
    fs.mkdirSync(CHAM_TAM, {recursive: true, mode: 0o700});
    for (const e of ds) {
      const m = /^data:([\w.+\/-]+)(?:;[^,]*)?;base64,(.+)$/s.exec(String(e?.src || ''));
      if (!m || !/^(audio|video)\//.test(m[1]) || m[2].length > 40e6) continue;
      const id = crypto.randomUUID(), buf = Buffer.from(m[2], 'base64');
      fs.writeFileSync(path.join(CHAM_TAM, id), buf, {mode: 0o600});
      const ctx = {ma_kh: [ma], nguon: 'Form tư vấn (khách không chốt)', nguoi_gui_tg: nguoi, luc_tg: new Date().toISOString(), ten: String(e.ten || '').slice(0, 120) || null, chu_thich: ''};
      run('INSERT INTO cham(ma_tep,luc,trang_thai,file_id,mime,size,ngu_canh,ma_kh_tra,tom_may,goc_id) VALUES(?,?,?,?,?,?,?,?,?,?)',
        'fv-' + phieuId + '-' + id.slice(0, 8), now(), 'cho', 'tam:' + id, m[1], buf.length, JSON.stringify(await C.niemPhong(ctx, await pubChu())), hmac('ma:' + chuanMa(ma)),
        maHoaMay(JSON.stringify({ma_kh: chuanMa(ma), nguoi_gui: nguoi, luc: ctx.luc_tg, nguon: ctx.nguon, fail: 1})), gocId);
    }
    chayCham();
  })().catch(e => console.log('[cham-fail]', e.message));
}
// Xếp 1 tệp ghi âm vào hàng chấm (bot gọi sau khi cất). ngu_canh niêm phong: mã KH, nguồn, người gửi
async function xepCham(tep, maTep, ctx, pubs) {
  const g = gemDoc(); if (!g?.key || g.bat === false) return;
  // chủ 29/12: gắn mã khách đầu tiên + bản tóm tắt khoá máy, để form CEO xem điểm chấm ghi âm tư vấn theo từng khách
  const ma1 = (ctx.ma_kh || []).map(chuanMa).find(m => /^KH[A-Z]{0,4}\d{1,9}$/.test(m)) || null;
  run('INSERT INTO cham(ma_tep,luc,trang_thai,file_id,mime,size,ngu_canh,ma_kh_tra,tom_may) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
    maTep, now(), 'cho', tep.id, tep.mime, tep.size || null, JSON.stringify(await C.niemPhong(ctx, pubs)), ma1 ? hmac('ma:' + ma1) : null,
    ma1 ? maHoaMay(JSON.stringify({ma_kh: ma1, nguoi_gui: ctx.nguoi_gui_tg || null, luc: ctx.luc_tg || null, nguon: ctx.nguon || null})) : null);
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
const BAC_SI_SCHEMA = {type: 'ARRAY', items: {type: 'OBJECT', properties: {ten: {type: 'STRING'}, vai_tro: {type: 'STRING', enum: ['mo', 'lam', 'tu_van', 'khac']},
  thoi_diem: {type: 'STRING'}, trich_dan: {type: 'STRING'}}, required: ['ten', 'vai_tro']}};
const CHAM_SCHEMA = {type: 'OBJECT', properties: {
  loai: {type: 'STRING', enum: ['tele', 'tu_van', 'khong_ro']},
  nhan_vien: {type: 'STRING', description: 'Tên nhân viên nếu nghe được, không thì để trống'},
  tom_tat: {type: 'STRING'}, nhu_cau_khach: {type: 'STRING'}, ket_qua: {type: 'STRING', description: 'Khách chốt/hẹn/từ chối, lý do'},
  diem: {type: 'INTEGER', description: '0-10'},
  loi: {type: 'ARRAY', items: {type: 'OBJECT', properties: {quy_dinh: {type: 'STRING'}, muc_do: {type: 'STRING', enum: ['nhe', 'nang']},
    thoi_diem: {type: 'STRING', description: 'mm:ss'}, trich_dan: {type: 'STRING'}, giai_thich: {type: 'STRING'}}, required: ['quy_dinh', 'muc_do', 'giai_thich']}},
  diem_tot: {type: 'ARRAY', items: {type: 'STRING'}}, goi_y: {type: 'ARRAY', items: {type: 'STRING'}}, keo_lai: {type: 'ARRAY', items: {type: 'STRING'}, description: 'Chỉ khi được yêu cầu: gợi ý cho telesale gọi kéo khách lại'}, bac_si: BAC_SI_SCHEMA},
  required: ['loai', 'tom_tat', 'diem', 'loi']};
const BS_SCHEMA = {type: 'OBJECT', properties: {bac_si: BAC_SI_SCHEMA}, required: ['bac_si']};
const NHAC_BS = `Liệt kê MỌI bác sĩ được nhắc tên trong ghi âm (vd "bác sĩ Văn", "bs Hùng"), mỗi lần nhắc với vai trò khác nhau là 1 mục: ten (chỉ tên gọi, vd "Văn"), vai_tro: "mo" nếu nói bác sĩ đó mổ/phẫu thuật/cắt, "lam" nếu nói bác sĩ đó làm/thực hiện thủ thuật/điều trị (không phải mổ), "tu_van" nếu tư vấn/khám, "khac" nếu chỉ nhắc tên. Kèm thoi_diem mm:ss và trich_dan nguyên văn ngắn. Không nghe rõ tên thì không ghi. Không có bác sĩ nào thì trả mảng rỗng.`;
const CHUAN_CHUNG = 'Chưa có quy định riêng. Chấm theo chuẩn chung: chào hỏi lịch sự, xưng hô đúng; khai thác đủ nhu cầu, triệu chứng, tiền sử; tư vấn đúng chuyên môn, dễ hiểu; báo giá rõ ràng, không mập mờ; KHÔNG hứa khỏi 100%, không cam kết sai sự thật, không nói xấu nơi khác; xử lý từ chối khéo; chốt hẹn hoặc bước tiếp theo rõ ràng.';
function nhacCham(g) {
  return `Bạn là người kiểm soát chất lượng của phòng khám. Nghe toàn bộ ghi âm đính kèm.
1. Xác định loại: "tele" nếu là cuộc gọi điện thoại của nhân viên telesale với khách, "tu_van" nếu là buổi tư vấn trực tiếp tại phòng khám, không rõ thì "khong_ro".
2. Áp đúng bộ quy định của loại đó. Chỉ ghi lỗi khi NGHE RÕ bằng chứng, kèm mốc thời gian mm:ss và trích ngắn nguyên văn. Không suy đoán, không bịa.
3. Tóm tắt ngắn gọn diễn biến, nhu cầu khách, kết quả. Chấm điểm 0-10 theo mức tuân thủ quy định.
4. Trường bac_si: ${NHAC_BS}
Viết tiếng Việt, ngắn gọn.

=== QUY ĐỊNH TELE ===
${(g.quy_tele || '').trim() || CHUAN_CHUNG}

=== QUY ĐỊNH TƯ VẤN ===
${(g.quy_tv || '').trim() || CHUAN_CHUNG}`;
}
// ---- Ghi âm tele từ tổng đài (chủ 29/12): webhook có id_kh + link ghi âm voicecloud -> gắn mã KH, chấm theo quy định tele ----
const TD_LINK = /^https:\/\/portal\.voicecloud\.vn\/play_audio\/[\w\/-]{8,120}$/;
const TD_CHAM_TU = '2026-12-29', TD_GIAY_MIN = 20;
try { db.exec('ALTER TABLE cham ADD COLUMN ma_kh_tra TEXT'); } catch {}
// chủ 29/12: bản tóm tắt ghi âm tele mã hoá bằng khoá máy, để lead tele + quản lý đọc trước khi khách hẹn đến
try { db.exec('ALTER TABLE cham ADD COLUMN tom_may TEXT'); } catch {}
db.exec('CREATE INDEX IF NOT EXISTS cham_ma_kh ON cham(ma_kh_tra)');
async function layTepTd(link, nhanh = false) {
  if (!TD_LINK.test(link)) throw new Error('Link ghi âm không hợp lệ');
  // Tổng đài báo xong cuộc trước khi file sẵn: play_audio mới bắt đầu tạo file tạm. Tải lại tới khi 2 lần liền cùng cỡ.
  let truoc = -1, b = null;
  for (let lan = 0; lan < 6; lan++) {
    let r = await fetch(link, {signal: AbortSignal.timeout(120e3), redirect: 'manual'});
    if (r.status >= 300 && r.status < 400) {
      const den = new URL(r.headers.get('location') || '', link);
      if (den.protocol !== 'https:' || den.hostname !== 'portal.voicecloud.vn') throw new Error('Ghi âm tổng đài chuyển hướng lạ');
      r = await fetch(den, {signal: AbortSignal.timeout(120e3), redirect: 'error'});
    }
    if (!r.ok && r.status !== 404) throw new Error('Tải ghi âm tổng đài ' + r.status);
    b = r.ok ? Buffer.from(await r.arrayBuffer()) : Buffer.alloc(0);
    if (b.length > 150e6) throw new Error('Ghi âm quá lớn');
    if (b.length >= 1000 && (nhanh || b.length === truoc)) return b;
    truoc = b.length; await new Promise(ok => setTimeout(ok, 15e3));
  }
  if (b && b.length >= 1000) return b;
  throw new Error('Ghi âm tổng đài chưa sẵn sàng');
}
// Tên nhân viên theo mã tổng đài (= mã nhân viên CRM): hỏi CRM 1 lần mỗi mã rồi nhớ
async function tenNvTd(idNv, idKh, ngay) {
  const nho = JSON.parse(keyGet('td_nv') || '{}'); if (nho[idNv]) return nho[idNv];
  try {
    const d = await crmGoiCham('search_calls', {customer_id: +idKh, from: ngay, to: ngay, per_page: 30});
    for (const x of d.calls || []) if (x.staff?.id && x.staff?.name) nho[x.staff.id] = str(x.staff.name, 60);
    keySet('td_nv', JSON.stringify(nho));
  } catch {}
  return nho[idNv] || null;
}
db.exec('CREATE TABLE IF NOT EXISTS zl_tom(k TEXT NOT NULL, ma_kh_tra TEXT NOT NULL, last INTEGER, luc INTEGER, tom_may TEXT, loi TEXT, PRIMARY KEY(k, ma_kh_tra))');
// Tóm tắt ghi âm tele (máy chủ đọc được) theo ma_tra khách, mới nhất trước
function tomGhiAm(maTras) {
  const m = new Map(), ds = [...new Set(maTras)].filter(Boolean);
  for (let i = 0; i < ds.length; i += 500) {
    const lo = ds.slice(i, i + 500);
    for (const r of q(`SELECT ma_tep,luc,trang_thai,ma_kh_tra,tom_may FROM cham WHERE tom_may IS NOT NULL AND ma_kh_tra IN (${lo.map(() => '?').join(',')}) ORDER BY luc DESC`, ...lo)) {
      let t; try { t = JSON.parse(giaiMay(r.tom_may)); } catch { continue; }
      if (!m.has(r.ma_kh_tra)) m.set(r.ma_kh_tra, []);
      const a = m.get(r.ma_kh_tra); if (a.length < 20) a.push({ma_tep: r.ma_tep, luc: r.luc, tt: r.trang_thai, ...t, loai: r.ma_tep.startsWith('td-') ? 'tele' : (t.loai === 'tele' ? 'tele_nhom' : 'tu_van')});
    }
    // chat Zalo đã tóm tắt (FasterChat, chủ 29/12)
    for (const r of q(`SELECT k,ma_kh_tra,luc,tom_may FROM zl_tom WHERE tom_may IS NOT NULL AND ma_kh_tra IN (${lo.map(() => '?').join(',')}) ORDER BY luc DESC`, ...lo)) {
      let t; try { t = JSON.parse(giaiMay(r.tom_may)); } catch { continue; }
      if (!m.has(r.ma_kh_tra)) m.set(r.ma_kh_tra, []);
      const a = m.get(r.ma_kh_tra); if (a.length < 15) a.push({ma_tep: 'zl-' + r.k, luc: r.luc, tt: 'xong', ...t, loai: 'zalo'});
    }
  }
  for (const a of m.values()) a.sort((x, y) => y.luc - x.luc);
  return m;
}
R('GET', '/api/chu/hen-ghi-am', ({req}) => {
  XEM(req);
  const u = new URL(req.url || '/', 'http://x').searchParams, hom = ngayVN();
  const tu = /^\d{4}-\d{2}-\d{2}$/.test(u.get('tu') || '') ? u.get('tu') : hom, den = /^\d{4}-\d{2}-\d{2}$/.test(u.get('den') || '') ? u.get('den') : tu;
  const hen = q('SELECT ma_tra,ngay FROM bg_hen_ngay WHERE ngay>=? AND ngay<=? ORDER BY ngay', tu, den);
  const tom = tomGhiAm(hen.map(x => x.ma_tra));
  const den_roi = new Set(q(`SELECT DISTINCT ma_tra FROM bg_phieu WHERE buoc IN ('le_tan','dv') AND ngay>=? AND ngay<=?`, tu, den).map(x => x.ma_tra));
  return {tu, den, tong: hen.length, ds: hen.filter(x => tom.has(x.ma_tra)).map(x => ({ngay: x.ngay, ma_kh: tom.get(x.ma_tra)[0].ma_kh, da_den: den_roi.has(x.ma_tra), ga: tom.get(x.ma_tra)}))};
});
// Một lần (29/12): gắn tom_may cho các cuộc tổng đài đã xếp trước bản này; cuộc đã chấm xong thì chấm lại để có tóm tắt
if (!keyGet('tom_may_bf')) try {
  const can = q("SELECT ma_tep,ma_kh_tra,trang_thai FROM cham WHERE ma_tep LIKE 'td-%' AND tom_may IS NULL AND ma_kh_tra IS NOT NULL");
  if (can.length) {
    const muon = new Set(can.map(r => r.ma_kh_tra)), ma = new Map();
    for (let n = 1; n < 300000 && ma.size < muon.size; n++) { const t = hmac('ma:KH' + n); if (muon.has(t)) ma.set(t, 'KH' + n); }
    let lai = 0;
    for (const r of can) { const m = ma.get(r.ma_kh_tra); if (!m) continue;
      run('UPDATE cham SET tom_may=? WHERE ma_tep=?', maHoaMay(JSON.stringify({ma_kh: m})), r.ma_tep);
      if (r.trang_thai === 'xong') { run("UPDATE cham SET trang_thai='cho', lan=0 WHERE ma_tep=?", r.ma_tep); lai++; } }
    console.log('[tom_may] gắn', can.length, 'cuộc, chấm lại', lai);
  }
  keySet('tom_may_bf', String(now()));
  setTimeout(() => chayCham(), 5000);
} catch (e) { console.log('[tom_may] bf lỗi', e.message); }
async function tdXepCham(b) {
  if (!b || typeof b !== 'object') return;
  const link = String(b.file_ghi_am || ''), idKh = String(b.id_kh || ''), bd = String(b.tg_bat_dau || ''), id = String(b.id_cuoc_goi || '');
  if (!TD_LINK.test(link) || !/^\d{1,9}$/.test(idKh) || !/^[\w-]{8,60}$/.test(id) || b.trang_thai_tra_loi !== 'ANSWER') return;
  if (bd.slice(0, 10) < TD_CHAM_TU || (+b.tong_tien || 0) < TD_GIAY_MIN) return;
  const g = gemDoc(); if (!g?.key || g.bat === false) return;
  const maTep = 'td-' + id; if (q1('SELECT 1 FROM cham WHERE ma_tep=?', maTep)) return;
  const nv = await tenNvTd(String(b.id_nv_goi || ''), idKh, bd.slice(0, 10));
  const ctx = {ma_kh: ['KH' + idKh], nguon: 'Tổng đài', nguoi_gui_tg: nv || ('NV ' + (b.id_nv_goi || '?')), nhan_vien: nv, luc_tg: new Date(bd.replace(' ', 'T') + '+07:00').toISOString(),
    giay: +b.tong_tien || 0, chieu: String(b.sdt_goi_ra || '').startsWith('100') ? 'Gọi đi' : 'Gọi đến', chu_thich: ''};
  run('INSERT INTO cham(ma_tep,luc,trang_thai,file_id,mime,size,ngu_canh,ma_kh_tra,tom_may) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
    maTep, Date.parse(ctx.luc_tg) || now(), 'cho', link, 'audio/wav', null, JSON.stringify(await C.niemPhong(ctx, await pubChu())), hmac('ma:KH' + idKh),
    maHoaMay(JSON.stringify({ma_kh: 'KH' + idKh, nhan_vien: nv || null, luc: ctx.luc_tg, giay: ctx.giay, chieu: ctx.chieu})));
  chayCham();
}
R('GET', '/api/chu/cham-khach/:ma', ({req, params}) => {
  XEM(req);
  const ma = chuanMa(params.ma || ''); if (!/^KH\d{1,9}$/.test(ma)) return {ds: []};
  return {ds: q('SELECT ma_tep,luc,trang_thai,env,ngu_canh,loi FROM cham WHERE ma_kh_tra=? ORDER BY luc DESC LIMIT 50', hmac('ma:' + ma))
    .map(r => ({...r, env: r.env ? JSON.parse(r.env) : null, ngu_canh: r.ngu_canh ? JSON.parse(r.ngu_canh) : null}))};
});
R('GET', '/api/chu/ghi-am-td/:ma_tep', async ({req, params, res}) => {
  XEM(req);
  const r = q1('SELECT file_id FROM cham WHERE ma_tep=?', String(params.ma_tep || ''));
  if (!r || !TD_LINK.test(r.file_id || '')) throw new Loi(404, 'Không có ghi âm này');
  const buf = await layTepTd(r.file_id, true);
  return {b64: buf.toString('base64'), mime: 'audio/wav'};
});
async function chamMot(row, g, chiBs = false) {
  const tam = String(row.file_id || '').startsWith('tam:');
  let buf = tam ? fs.readFileSync(path.join(CHAM_TAM, row.file_id.slice(4).replace(/[^\w-]/g, ''))) : TD_LINK.test(row.file_id || '') ? await layTepTd(row.file_id) : await layTepTg(row.file_id), file = null;
  const goiY = tam ? 'Đây là ghi âm buổi tư vấn trực tiếp tại phòng khám, khách KHÔNG CHỐT: loai = "tu_van", áp QUY ĐỊNH TƯ VẤN. Điền thêm keo_lai: 2-3 gợi ý ngắn để telesale gọi lại kéo khách quay lại (dựa vào băn khoăn thật của khách).\n'
    : TD_LINK.test(row.file_id || '') ? 'Đây là cuộc gọi điện thoại qua tổng đài giữa nhân viên telesale/CSKH và khách: loai = "tele", áp QUY ĐỊNH TELE.\n' : '';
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
      body: JSON.stringify({contents: [{role: 'user', parts: [{file_data: {mime_type: file.mimeType || mime, file_uri: file.uri}}, {text: chiBs ? 'Nghe toàn bộ ghi âm tiếng Việt của phòng khám. ' + NHAC_BS : goiY + nhacCham(g)}]}],
        generationConfig: {temperature: 0.2, responseMimeType: 'application/json', responseSchema: chiBs ? BS_SCHEMA : CHAM_SCHEMA}})}, g.key)).json();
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
      const row = q1("SELECT * FROM cham WHERE trang_thai='cho' AND (ma_tep NOT LIKE 'td-%' OR ma_kh_tra IN (SELECT ma_tra FROM bg_hen_ngay WHERE ngay>=?)) ORDER BY luc LIMIT 1", congNgay(ngayVN(), -1)); if (!row) break; // chủ 29/12 17:47: ghi âm tổng đài CHỈ chấm khách có hẹn; cuộc khác nằm chờ, khách đặt lịch sau thì tự chấm
      run("UPDATE cham SET trang_thai='dang', lan=lan+1 WHERE ma_tep=?", row.ma_tep);
      try {
        const kq = await chamMot(row, g);
        run("UPDATE cham SET trang_thai='xong', env=?, loi=NULL, xong=? WHERE ma_tep=?", JSON.stringify(await C.niemPhong(kq, await pubChu())), now(), row.ma_tep);
        if (row.tom_may) try { const t = JSON.parse(giaiMay(row.tom_may)); run('UPDATE cham SET tom_may=? WHERE ma_tep=?', maHoaMay(JSON.stringify({...t, nhan_vien: t.nhan_vien || kq.nhan_vien || null,
          diem: kq.diem, tom_tat: kq.tom_tat || '', nhu_cau_khach: kq.nhu_cau_khach || '', ket_qua: kq.ket_qua || '', goi_y: (kq.goi_y || []).slice(0, 3), loi_nang: (kq.loi || []).filter(x => x.muc_do === 'nang').length, so_loi: (kq.loi || []).length,
          loai: kq.loai || null, ds_loi: (kq.loi || []).slice(0, 20).map(x => ({quy_dinh: String(x.quy_dinh || '').slice(0, 200), muc_do: x.muc_do, thoi_diem: x.thoi_diem || '', giai_thich: String(x.giai_thich || '').slice(0, 400)})),
          diem_tot: (kq.diem_tot || []).slice(0, 8), ...(kq.keo_lai?.length ? {keo_lai: kq.keo_lai.slice(0, 3).map(x => String(x).slice(0, 300))} : {})})), row.ma_tep); } catch (e) { console.log('[cham] tom_may', e.message); }
        xoaTam(row.file_id);
      } catch (e) {
        const het = row.lan + 1 >= 3 || /Telegram|không lấy được|file is too big|not found|không hợp lệ|ENOENT/i.test(e.message);
        if (het) xoaTam(row.file_id);
        run('UPDATE cham SET trang_thai=?, loi=? WHERE ma_tep=?', het ? 'loi' : 'cho', String(e.message).slice(0, 300), row.ma_tep);
        console.log('[cham] lỗi', row.ma_tep, e.message);
        if (!het) await new Promise(r => setTimeout(r, 60e3));
      }
    }
  } finally { chamDang = false; }
  chayDoBs();
}
// Lượt dò bác sĩ: chạy song song 4 bản một lúc, chỉ khi hàng chấm chính đã rảnh
let doBsDang = false;
async function chayDoBs() {
  if (doBsDang || chamDang) return; doBsDang = true;
  try {
    const mot = async () => {
      for (;;) {
        const g = gemDoc(); if (!g?.key || g.bat === false || chamDang) return;
        const row = q1("SELECT * FROM cham WHERE bs_tt='cho' AND trang_thai='xong' ORDER BY luc DESC LIMIT 1"); if (!row) return;
        run("UPDATE cham SET bs_tt='dang' WHERE ma_tep=?", row.ma_tep);
        try { const kq = await chamMot(row, g, true); run("UPDATE cham SET bs_tt='xong', bs_env=? WHERE ma_tep=?", JSON.stringify(await C.niemPhong({bac_si: kq.bac_si || []}, await pubChu())), row.ma_tep); }
        catch (e) { run("UPDATE cham SET bs_tt='loi' WHERE ma_tep=?", row.ma_tep); console.log('[do-bs] lỗi', row.ma_tep, e.message); }
      }
    };
    await Promise.all([mot(), mot(), mot(), mot()]);
  } finally { doBsDang = false; }
}
R('POST', '/api/chu/cham/do-bs', ({req, body}) => {
  CHU(req);
  const tu = Number(body.tu) || 0;
  const n = run("UPDATE cham SET bs_tt='cho' WHERE trang_thai='xong' AND luc>=? AND (bs_tt IS NULL OR bs_tt='loi') AND COALESCE(file_id,'') NOT LIKE 'tam:%'", tu).changes;
  chayDoBs(); return {n};
});
R('GET', '/api/cham', ({req, url}) => {
  XEM(req);
  const ids = String(url.searchParams.get('ids') || '').split(',').filter(x => /^[\w-]{8,64}$/.test(x)).slice(0, 100);
  return {ds: ids.map(id => q1('SELECT ma_tep,luc,trang_thai,env,loi,xong FROM cham WHERE ma_tep=?', id)).filter(Boolean)
    .map(r => ({...r, env: r.env ? JSON.parse(r.env) : null}))};
});
R('GET', '/api/chu/cham', ({req}) => {
  XEM(req);
  return {ds: q('SELECT ma_tep,luc,trang_thai,env,ngu_canh,loi,xong,bs_tt,bs_env FROM cham ORDER BY luc DESC LIMIT 500')
    .map(r => ({...r, env: r.env ? JSON.parse(r.env) : null, ngu_canh: r.ngu_canh ? JSON.parse(r.ngu_canh) : null, bs_env: r.bs_env ? JSON.parse(r.bs_env) : null}))};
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
    const ma = chuanMa(x.ma_kh); if (!(/^(KH|CTV)\d{1,9}$/.test(ma) || maHopLe(ma)) || !x.env || typeof x.env !== 'object') continue;
    n += Number(run('INSERT INTO ten_hien(ma_tra,env,luc) VALUES(?,?,?) ON CONFLICT(ma_tra) DO NOTHING', hmac('ma:' + ma), JSON.stringify(x.env), Date.now()).changes);
  }
  audit(req, null, 'ten_tu_tin', `${n} tên`);
  return {n};
});
// Tên khách cho các mã (vd tab Chấm ghi âm): trả vài phiếu mới nhất của từng mã, trình duyệt tự mở khoá lấy họ tên
R('POST', '/api/chu/ten-theo-ma', ({req, body}) => {
  XEM(req);
  const ds = [...new Set((Array.isArray(body.ds) ? body.ds : []).map(chuanMa).filter(m => /^[A-Z0-9_-]{2,20}$/.test(m)))].slice(0, 100);
  return {ds: ds.map(ma => ({ma, phieu: q('SELECT env,env_phu FROM records WHERE ma_kh_tra=? AND thay_boi IS NULL ORDER BY luc DESC LIMIT 15', hmac('ma:' + ma))
    .map(r => ({env: JSON.parse(r.env), env_phu: r.env_phu ? JSON.parse(r.env_phu) : null}))}))};
});
// Ghi âm chưa có mã: lấy ghi chú gửi kèm (mục Chờ ghép cùng thời điểm tin) để hiện tên khách
R('POST', '/api/chu/cham-chu-thich', ({req, body}) => {
  CHU(req);
  const ds = [...new Set((Array.isArray(body.ds) ? body.ds : []).map(Number).filter(Number.isFinite))].slice(0, 200);
  // Còn ở Chờ ghép: trả ghi chú; đã ghép (tự động hoặc tay): trả mã KH theo tin + ghi chú trong hồ sơ
  return {ds: ds.flatMap(luc => {
    const ma = [...new Set(q('SELECT m.ma_kh FROM tg_da d JOIN tg_ma m ON m.khoa=d.khoa WHERE d.luc=?', luc).map(r => r.ma_kh))].slice(0, 5);
    const cho = q('SELECT env FROM giay_to_cho WHERE luc=? LIMIT 3', luc).map(r => r.env);
    const hs = cho.length ? [] : q("SELECT env_phu FROM records WHERE loai='giay_to' AND env_phu IS NOT NULL AND json_extract(tong,'$.luc_tin')=? LIMIT 3", luc).map(r => r.env_phu);
    const envs = [...cho, ...hs];
    return envs.length ? envs.map(e => ({luc, ma, env: JSON.parse(e)})) : ma.length ? [{luc, ma, env: null}] : [];
  })};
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
// Phiếu công (bác sĩ mổ, phụ mổ, chạy ngoài, người bán) và phiếu kho gắn mã KH: đưa vào lịch sử khách ở tra cứu của chủ
const TT_KHO_TRA = {cho_duyet: 'Chờ duyệt', tu_choi: 'Bị từ chối', cho_xuat: 'Chờ kho xuất', da_xuat: 'Đã xuất', da_dung: 'Đã ghi nhận', huy: 'Đã huỷ'};
if (!keyGet('bo_duyet_cong_dd')) {
  for (const ph of q("SELECT id FROM kho_phieu WHERE kieu='cong_dv' AND trang_thai='cho_duyet'")) {
    run('UPDATE kho_dong SET huy=0, huy_ly_do=NULL WHERE khoa=? AND huy=2', 'pk:' + ph.id);
    run("UPDATE kho_phieu SET trang_thai='da_dung', nguoi_duyet=?, duyet_luc=? WHERE id=?", 'Tự ghi nhận (bỏ duyệt)', now(), ph.id);
  }
  keySet('bo_duyet_cong_dd', '1');
}
function khoTheoKhach(maTra) {
  const out = new Map();
  for (const r of q("SELECT * FROM kho_phieu WHERE ma_kh IS NOT NULL AND ma_kh!='' ORDER BY luc DESC LIMIT 20000")) {
    const mt = hmac('ma:' + chuanMa(r.ma_kh)); if (!maTra.has(mt)) continue;
    const cdv = r.kieu === 'cong_dv', t = [];
    if (cdv) {
      t.push(['Dịch vụ', r.dich_vu || '']);
      if (r.ngay) t.push(['Ngày làm', r.ngay.split('-').reverse().join('/')]);
      if (r.gio_vao || r.gio_ra) t.push(['Giờ vào - ra', `${r.gio_vao || '?'} - ${r.gio_ra || '?'}`]);
      let cong = []; try { cong = JSON.parse(r.cong || '[]'); } catch {}
      for (const c of cong) t.push([c.vai, c.nguoi]);
      if (r.nguoi_ban) t.push(['Bán sản phẩm', r.nguoi_ban]);
    } else if (r.mau_ten) t.push(['Mẫu phiếu', r.mau_ten]);
    const mon = q("SELECT d.loai, d.sl, v.ten, v.dvt FROM kho_dong d LEFT JOIN kho_vt v ON v.id=d.vt_id WHERE d.khoa=? AND d.huy!=1", 'pk:' + r.id)
      .map(d => `${d.ten || '?'} ${String(d.sl).replace('.', ',')}${d.dvt ? ' ' + d.dvt : ''}${d.loai === 'ban' ? ' (bán)' : ''}`);
    if (mon.length) t.push(['Vật tư', mon.join(', ')]);
    t.push(['Trạng thái', (TT_KHO_TRA[r.trang_thai] || r.trang_thai) + (r.nguoi_duyet ? ` · duyệt bởi ${r.nguoi_duyet}` : '') + (r.huy_ly_do ? ` · ${r.huy_ly_do}` : '')]);
    if (r.ghi_chu) t.push(['Ghi chú', r.ghi_chu]);
    const ds = out.get(mt) || []; out.set(mt, ds);
    ds.push({id: 'kp' + r.id, ma_phieu: r.so, loai: cdv ? 'cong_dv' : 'kho', luc: r.luc, kho: {ma_kh: chuanMa(r.ma_kh), nguoi_gui: r.nguoi_lap || '', truong: t.filter(([k, v]) => k && v)}});
  }
  return out;
}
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
  const khach = [], kho = maTra.size ? khoTheoKhach(maTra) : new Map();
  for (const mt of maTra) {
    const rows = q('SELECT id,ma_phieu,loai,luc,env,env_phu FROM records WHERE ma_kh_tra=? AND thay_boi IS NULL ORDER BY luc DESC LIMIT 500', mt);
    const ph = [...phieuRa(rows), ...(kho.get(mt) || [])];
    if (ph.length) khach.push({phieu: ph});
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
  if (laCtvNhom(b.nguon)) duoi = duoi.replace('mã KH', 'mã CTV').replace('KH + số (vd KH46301)', 'CTV + số hoặc mã TR (vd CTV1234, TR2115)');
  if (!b.uid || !ten) return {text: (loai === 'chu' ? 'Tin' : 'Ảnh/tệp') + duoi.replace(/^ (ảnh\/tệp|tin)/, '')};
  return {text: ten + duoi, entities: [{type: 'text_mention', offset: 0, length: ten.length, user: {id: b.uid}}]};
}
// Có cần nhắc thiếu mã không: ảnh/tệp không nhận ra khách (mọi nhóm); nhóm bàn giao: tin có tên/SĐT khách mà không ghi mã
const khongDau = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const HO_VN = new Set('nguyen tran le pham hoang huynh phan vu vo dang bui do ho ngo duong ly lac mai dinh trinh doan lam luong ha cao chu ta tong kieu quach thai la hua giang trieu tieu phung nghiem lu van khuat dao to luu'.split(' '));
const laBanGiao = t => /ban\s*giao|\bbg\b/.test(String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase());
function nhomCtv(chat, ten = '') {
  let t = String(ten || ''); try { t += ' ' + (JSON.parse(keyGet('tg_la:' + chat) || '{}').ten || ''); } catch {}
  return /\bctv\b|legacy/i.test(t) || (!!nhomLegacy() && String(chat) === String(nhomLegacy()));
}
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
  const f = pathname === '/' ? '/index.html' : pathname === '/tg' ? '/tg.html' : /^\/xem\/[A-Za-z0-9_-]+$/.test(pathname) ? '/xem.html' : /^\/pk\/[A-Za-z0-9_-]+$/.test(pathname) ? '/pk.html' : /^\/dx\/[A-Za-z0-9_-]+$/.test(pathname) ? '/dx.html' : /^\/pd\/[A-Za-z0-9_-]+$/.test(pathname) ? '/pd.html' : /^\/pv\/[A-Za-z0-9_-]+$/.test(pathname) ? '/pv.html' : /^\/bg\/[A-Za-z0-9_-]+$/.test(pathname) ? '/bg.html' : pathname;
  let dg; try { dg = decodeURIComponent(f); } catch { res.writeHead(400, {'content-type': 'text/plain; charset=utf-8'}); return res.end('Đường dẫn lỗi'); }
  const full = path.resolve(PUB, '.' + dg);
  if (!full.startsWith(PUB + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404, {'content-type': 'text/plain; charset=utf-8'}); return res.end('Không có');
  }
  res.writeHead(200, {'content-type': MIME[path.extname(full)] || 'application/octet-stream', 'cache-control': /\.(html|js|css)$/.test(full) ? 'no-store' : 'no-cache'});
  fs.createReadStream(full).pipe(res);
}

// ---------- Báo cáo: chi phí ads lấy thẳng Meta, SĐT lấy thẳng CRM, doanh thu từ app (chủ 26/12/2026) ----------
// Chỉ kéo SỐ TỔNG: Meta (chi phí, mess theo ngày từng TK), CRM (đếm khách theo ngày/nguồn/nhân viên). Không kéo tên/SĐT khách.
// Mã Meta và token CRM chỉ lưu trên máy chủ (mode 600), không bao giờ trả về trình duyệt.
const META_FILE = path.join(DATA_DIR, 'meta.json'), CRM_FILE = path.join(DATA_DIR, 'crm.json');
const GRAPH = ENV.META_API || 'https://graph.facebook.com/v25.0';
const CRM_GOC = ENV.CRM_BASE || 'https://bvdainamv2.fastercrm.com';
const CRM_SCOPE = 'customers.read reports.read calls.read';
db.exec(`CREATE TABLE IF NOT EXISTS bc_ads(ngay TEXT NOT NULL, tk_id TEXT NOT NULL, chi_phi REAL NOT NULL DEFAULT 0, mess INTEGER NOT NULL DEFAULT 0, luc INTEGER, PRIMARY KEY(ngay, tk_id))`);
db.exec(`CREATE TABLE IF NOT EXISTS bc_crm(ngay TEXT NOT NULL, co_so INTEGER NOT NULL, nhom TEXT NOT NULL, khoa TEXT NOT NULL, nhan TEXT, so INTEGER NOT NULL, luc INTEGER,
  PRIMARY KEY(ngay, co_so, nhom, khoa))`);
const docJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ghiJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o), {mode: 0o600});
const dsNgay = (tu, den) => { const o = []; for (let d = tu; d <= den && o.length < 400; d = congNgay(d, 1)) o.push(d); return o; };
const bcDaBao = new Map(); // chống báo lỗi lặp: 1 lỗi giống nhau báo tối đa 1 lần / 6 giờ
function bcBaoLoi(nguon, msg) {
  const k = nguon + msg, t = bcDaBao.get(k);
  if (t && now() - t < 6 * 3600e3) return;
  bcDaBao.set(k, now()); baoTelegram(`Báo cáo: đồng bộ ${nguon} lỗi (${msg.slice(0, 150)}). Chủ vào Cài đặt kiểm tra.`);
}

// ----- Meta -----
async function metaGet(duong, token) {
  const u = new URL(GRAPH + duong); u.searchParams.set('access_token', token);
  const r = await fetch(u, {signal: AbortSignal.timeout(60e3)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Meta ${r.status} ${j.error?.message || ''}`.replace(/access_token=[^&\s]+/g, '').slice(0, 250));
  return j;
}
async function metaDsTk(token) {
  const ds = []; let duong = '/me/adaccounts?fields=id,name,account_status&limit=200';
  for (let i = 0; duong && i < 20; i++) {
    const j = await metaGet(duong, token);
    ds.push(...(j.data || []));
    const sau = j.paging?.next ? new URL(j.paging.next) : null;
    duong = sau && j.paging?.cursors?.after ? `/me/adaccounts?fields=id,name,account_status&limit=200&after=${encodeURIComponent(j.paging.cursors.after)}` : null;
  }
  return ds.map(t => ({id: String(t.id), ten: String(t.name || t.id).slice(0, 120), tt: t.account_status}));
}
const MESS_ACT = ['onsite_conversion.messaging_conversation_started_7d'];
// Nhiều BM: mỗi BM một mã người dùng hệ thống (m.ma), mỗi TK nhớ nó đọc bằng mã nào (tk.ma)
function metaDoc() {
  const m = docJson(META_FILE); if (!m) return null;
  if (m.token) { m.ma = [{id: 'bm1', ten: 'BM 1', token: m.token, luc: m.luc, da_bu: !!m.da_bu}]; for (const t of m.tk || []) t.ma ||= 'bm1'; delete m.token; }
  m.ma ||= []; m.tk ||= [];
  return m;
}
let metaDang = false;
const insightsDuong = (id, tu, den, sau) => `/${id}/insights?fields=spend,actions&level=account&time_increment=1&limit=100&time_range=${encodeURIComponent(JSON.stringify({since: tu, until: den}))}${sau ? '&after=' + encodeURIComponent(sau) : ''}`;
async function metaDongBo(tuEp) {
  const m = metaDoc(); if (!m?.ma.length || metaDang) return {bo_qua: true};
  metaDang = true;
  try {
    const den = ngayVN(), maMap = new Map(m.ma.map(x => [x.id, x])), loiMa = new Map();
    let n = 0;
    for (const tk of m.tk) {
      const ma = maMap.get(tk.ma); if (tk.bo || !ma || loiMa.has(ma.id)) continue;
      const tu = tuEp || (ma.da_bu ? congNgay(den, -3) : congNgay(den, -62));
      try {
        let duong = insightsDuong(tk.id, tu, den);
        for (let i = 0; duong && i < 30; i++) {
          const j = await metaGet(duong, ma.token);
          for (const r of j.data || []) {
            const mess = (r.actions || []).filter(a => MESS_ACT.includes(a.action_type)).reduce((s, a) => s + (+a.value || 0), 0);
            run('INSERT INTO bc_ads(ngay,tk_id,chi_phi,mess,luc) VALUES(?,?,?,?,?) ON CONFLICT(ngay,tk_id) DO UPDATE SET chi_phi=excluded.chi_phi, mess=excluded.mess, luc=excluded.luc',
              r.date_start, tk.id, +r.spend || 0, Math.round(mess), now());
            n++;
          }
          duong = j.paging?.cursors?.after && j.paging?.next ? insightsDuong(tk.id, tu, den, j.paging.cursors.after) : null;
        }
      } catch (e) { loiMa.set(ma.id, e.message); }
    }
    const m2 = metaDoc() || m;
    for (const x of m2.ma) { const l = loiMa.get(x.id); x.loi = l || ''; if (!l && maMap.has(x.id)) x.da_bu = true; }
    m2.dong_bo = now(); m2.loi = [...loiMa].map(([id, l]) => `${maMap.get(id)?.ten || id}: ${l}`).join('; ');
    ghiJson(META_FILE, m2);
    if (m2.loi) { bcBaoLoi('Meta', m2.loi); if (loiMa.size === m.ma.length) throw new Error(m2.loi); }
    return {ok: true, dong: n, loi: m2.loi || ''};
  } finally { metaDang = false; }
}
R('GET', '/api/chu/meta', ({req}) => {
  CHU(req); const m = metaDoc();
  if (!m?.ma.length) return {co: false, ma: [], tk: []};
  return {co: true, dong_bo: m.dong_bo || null, loi: m.loi || '', tk: m.tk,
    ma: m.ma.map(x => ({id: x.id, ten: x.ten, luc: x.luc, loi: x.loi || '', so_tk: m.tk.filter(t => t.ma === x.id).length}))};
});
R('POST', '/api/chu/meta', async ({req, body}) => {
  CHU(req);
  const m = metaDoc() || {ma: [], tk: []};
  const token = String(body.token || '').replace(/\s+/g, '');
  let moi = null;
  if (token) {
    if (!/^[A-Za-z0-9_\-|.]{40,600}$/.test(token)) throw new Loi(400, 'Mã Meta có ký tự lạ, copy lại bằng nút Sao chép trên trang Người dùng hệ thống');
    let ds; try { ds = await metaDsTk(token); } catch (e) { throw new Loi(400, 'Mã không dùng được: ' + e.message); }
    if (!ds.length) throw new Loi(400, 'Mã đọc được nhưng không thấy TK quảng cáo nào: gán TK cho người dùng hệ thống (quyền Xem hiệu quả) rồi thử lại');
    const ten = String(body.ten || '').trim().slice(0, 40);
    moi = m.ma.find(x => x.token === token);
    if (!moi) {
      if (m.ma.length >= 10) throw new Loi(400, 'Tối đa 10 BM');
      let k = 1; while (m.ma.some(x => x.id === 'bm' + k)) k++;
      moi = {id: 'bm' + k, ten: ten || 'BM ' + k, token, luc: now(), da_bu: false}; m.ma.push(moi);
    } else if (ten) moi.ten = ten;
    for (const t of ds) {
      const cu = m.tk.find(x => x.id === t.id);
      if (cu) Object.assign(cu, {ten: t.ten, tt: t.tt, ma: moi.id}); else m.tk.push({...t, bo: false, nhom: '', ma: moi.id});
    }
    moi.da_bu = false;
  }
  if (!m.ma.length) throw new Loi(400, 'Chưa có mã Meta');
  if (body.tk && typeof body.tk === 'object') for (const t of m.tk) {
    const c = body.tk[t.id]; if (!c) continue;
    if (typeof c.bo === 'boolean') t.bo = c.bo;
    if (typeof c.nhom === 'string') t.nhom = c.nhom.trim().slice(0, 40);
  }
  ghiJson(META_FILE, m); audit(req, null, 'luu_meta', moi ? 'thêm/đổi mã ' + moi.ten : 'sửa TK');
  if (moi) metaDongBo().catch(() => {});
  return {ok: true, tk: m.tk};
});
R('POST', '/api/chu/meta/dong-bo', async ({req}) => { CHU(req); try { return await metaDongBo(); } catch (e) { throw new Loi(502, e.message); } });
R('POST', '/api/chu/meta/xoa', ({req, body}) => {
  CHU(req);
  const m = metaDoc(), id = String(body.ma || '');
  if (!id || !m) { try { fs.unlinkSync(META_FILE); } catch {} audit(req, null, 'xoa_meta', 'tất cả'); return {ok: true}; }
  const x = m.ma.find(y => y.id === id); if (!x) throw new Loi(404, 'Không có BM này');
  m.ma = m.ma.filter(y => y.id !== id); m.tk = m.tk.filter(t => t.ma !== id);
  if (m.ma.length) ghiJson(META_FILE, m); else { try { fs.unlinkSync(META_FILE); } catch {} }
  audit(req, null, 'xoa_meta', x.ten); return {ok: true};
});

// ----- CRM (FasterCRM qua OAuth + MCP) -----
// Cookie phiên SameSite=Strict nên lúc CRM chuyển về callback KHÔNG có cookie: kiểm bằng state lưu trên máy chủ.
const crmCho = new Map(); // state -> {verifier, redirect, t, uid}
const b64u = b => Buffer.from(b).toString('base64url');
function crmRedirect(req) { return (ENV.ORIGIN || (COOKIE_SECURE ? 'https://' : 'http://') + String(req.headers.host || '')) + '/api/crm/callback'; }
async function crmForm(duong, tham) {
  const r = await fetch(CRM_GOC + duong, {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded', accept: 'application/json'},
    body: new URLSearchParams(tham), signal: AbortSignal.timeout(30e3)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`CRM ${r.status} ${j.error_description || j.error || ''}`.slice(0, 200));
  return j;
}
R('POST', '/api/chu/crm/ket-noi', async ({req}) => {
  const u = CHU(req);
  const cho = crmChoDen();
  if (cho) throw new Loi(429, `FasterCRM đang tạm chặn máy chủ app vì gọi nhiều. App tự ngừng gọi tới khoảng ${new Date(cho).toLocaleTimeString('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit'})}, sau giờ đó hãy bấm Kết nối lại (bấm sớm sẽ bị chặn lâu hơn).`);
  const c = docJson(CRM_FILE) || {};
  const redirect = crmRedirect(req);
  if (!c.client_id || c.redirect !== redirect || c.client_scope !== CRM_SCOPE) {
    const r = await fetch(CRM_GOC + '/oauth/register', {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(30e3),
      body: JSON.stringify({client_name: 'Ho so Dai Nam - Bao cao', redirect_uris: [redirect], grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'], token_endpoint_auth_method: 'none', scope: CRM_SCOPE})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.client_id) throw new Loi(502, `CRM không cho đăng ký ứng dụng (${r.status} ${j.error_description || j.error || ''})`.slice(0, 200));
    Object.assign(c, {client_id: j.client_id, redirect, client_scope: CRM_SCOPE}); ghiJson(CRM_FILE, c);
  }
  for (const [k, x] of crmCho) if (now() - x.t > 10 * 60e3) crmCho.delete(k);
  const state = b64u(crypto.randomBytes(24)), verifier = b64u(crypto.randomBytes(48));
  crmCho.set(state, {verifier, redirect, t: now(), uid: u.id});
  const url = new URL(CRM_GOC + '/oauth/authorize');
  for (const [k, v] of Object.entries({response_type: 'code', client_id: c.client_id, redirect_uri: redirect, scope: CRM_SCOPE, state,
    code_challenge: b64u(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', resource: CRM_GOC + '/mcp'})) url.searchParams.set(k, v);
  audit(req, u.id, 'crm_ket_noi', 'mở trang cho phép');
  return {url: url.toString()};
});
R('GET', '/api/crm/callback', async ({req, res, url}) => {
  const state = url.searchParams.get('state') || '', x = crmCho.get(state);
  // trả trang tự chuyển (meta refresh) thay vì 302: chuỗi chuyển hướng từ CRM là khác site nên cookie Strict không đi kèm
  const ve = kq => { res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'"});
    res.end(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/?crm=${kq}"><title>CRM</title><p><a href="/?crm=${kq}">Quay lại app</a></p>`); return DA_GUI; };
  if (!x || now() - x.t > 10 * 60e3) return ve('het-han');
  crmCho.delete(state);
  if (url.searchParams.get('error') || !url.searchParams.get('code')) return ve('tu-choi');
  const c = docJson(CRM_FILE) || {};
  try {
    const j = await crmForm('/oauth/token', {grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: x.redirect,
      client_id: c.client_id, code_verifier: x.verifier, resource: CRM_GOC + '/mcp'});
    Object.assign(c, {access: j.access_token, refresh: j.refresh_token || c.refresh || '', het: now() + (+j.expires_in || 3600) * 1000, scope: j.scope || CRM_SCOPE,
      luc: now(), loi: '', ngat: '', cho_den: 0, co_so: c.co_so?.length ? c.co_so : [230], da_bu: false});
    ghiJson(CRM_FILE, c);
  } catch (e) { console.error('[crm]', e.message); if (crmLa429(e)) { crmGhiChan(); return ve('bi-chan'); } return ve('loi'); }
  audit(req, x.uid, 'crm_da_ket_noi', '');
  crmDongBo().catch(() => {});
  return ve('ok');
});
// Mã gia hạn CRM chỉ dùng được 1 lần: nhiều lệnh cùng gia hạn thì lệnh sau làm FasterCRM thu hồi cả kết nối.
// Nên chỉ cho 1 lần gia hạn chạy, các lệnh khác chờ chung kết quả đó.
let crmDangGiaHan = null;
async function crmToken() {
  const c = docJson(CRM_FILE);
  if (!c?.access) throw new Error('chưa kết nối CRM');
  if (c.ngat) throw new Error('CRM_NGAT ' + c.ngat);
  if (c.het - now() > 120e3) return c.access;
  if (!c.refresh) throw new Error('CRM_NGAT phiên CRM hết hạn');
  if (!crmDangGiaHan) crmDangGiaHan = (async () => {
    const c1 = docJson(CRM_FILE) || c;
    if (c1.het - now() > 120e3) return c1.access;
    let j;
    try { j = await crmForm('/oauth/token', {grant_type: 'refresh_token', refresh_token: c1.refresh, client_id: c1.client_id, resource: CRM_GOC + '/mcp'}); }
    catch (e) {
      if (/invalid_grant|\b400\b|kết nối lại/i.test(e.message)) {
        const c2 = docJson(CRM_FILE) || c1; c2.ngat = 'FasterCRM đã ngắt kết nối của app'; c2.loi = 'FasterCRM đã ngắt kết nối của app, bấm Kết nối CRM lại (' + e.message.slice(0, 80) + ')'; ghiJson(CRM_FILE, c2);
        console.error('[crm] gia hạn thất bại, cần chủ kết nối lại:', e.message);
        bcBaoLoi('CRM', 'Kết nối CRM của app bị ngắt, chủ vào Cài đặt bấm Kết nối CRM lại. Trong lúc chờ, tele/CSKH tra CRM sẽ báo lỗi.');
        throw new Error('CRM_NGAT ' + e.message);
      }
      throw e;
    }
    Object.assign(c1, {access: j.access_token, refresh: j.refresh_token || c1.refresh, het: now() + (+j.expires_in || 3600) * 1000, ngat: ''});
    ghiJson(CRM_FILE, c1);
    return c1.access;
  })().finally(() => { crmDangGiaHan = null; });
  return crmDangGiaHan;
}
let crmPhien = null, crmId = 0;
async function crmRpc(token, phuong, tham, thongBao) {
  const r = await fetch(CRM_GOC + '/mcp', {method: 'POST', signal: AbortSignal.timeout(60e3), headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json',
    accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', ...(crmPhien ? {'mcp-session-id': crmPhien} : {})},
    body: JSON.stringify(thongBao ? {jsonrpc: '2.0', method: phuong, params: tham} : {jsonrpc: '2.0', id: ++crmId, method: phuong, params: tham})});
  if (r.headers.get('mcp-session-id')) crmPhien = r.headers.get('mcp-session-id');
  if (r.status === 404 && crmPhien) { crmPhien = null; throw Object.assign(new Error('phiên MCP hết'), {phien: true}); }
  if (r.status === 401) { const c = docJson(CRM_FILE); if (c) { c.het = 0; ghiJson(CRM_FILE, c); } throw new Error('CRM 401 (token hết hạn)'); }
  if (thongBao) return null;
  const txt = await r.text();
  if (!r.ok) throw new Error(`CRM ${r.status} ${txt.slice(0, 150)}`);
  let j = null;
  if ((r.headers.get('content-type') || '').includes('event-stream')) {
    for (const d of txt.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim())) { try { const o = JSON.parse(d); if (o.id !== undefined) j = o; } catch {} }
  } else j = JSON.parse(txt);
  if (!j) throw new Error('CRM trả rỗng');
  if (j.error) throw new Error('CRM ' + (j.error.message || 'lỗi').slice(0, 150));
  return j.result;
}
async function crmGoi(ten, args) {
  for (let lan = 0; lan < 2; lan++) {
    const token = await crmToken();
    try {
      if (!crmPhien) {
        await crmRpc(token, 'initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'hoso-baocao', version: '1'}});
        await crmRpc(token, 'notifications/initialized', {}, true);
      }
      const kq = await crmRpc(token, 'tools/call', {name: ten, arguments: args});
      const txt = (kq?.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
      if (kq?.isError) throw new Error('CRM: ' + txt.slice(0, 150));
      return kq?.structuredContent || JSON.parse(txt);
    } catch (e) { if (lan || !(e.phien || /401/.test(e.message))) throw e; crmPhien = null; }
  }
}
let crmDang = false;
// FasterCRM chặn khi gọi dồn (429): giãn nhịp mỗi lần gọi, bị chặn thì chờ rồi thử lại
// FasterCRM chặn theo IP máy chủ khi gọi nhiều (429 cả ở /oauth/token): gặp 429 thì ngừng hẳn 2 tiếng, không thử dồn (thử dồn chỉ kéo dài lệnh chặn)
const CRM_CHAN_MS = +(ENV.CRM_CHAN_MS ?? 2 * 3600e3);
const crmLa429 = e => /\b429\b|too many/i.test(String(e?.message || e));
const crmChoDen = () => { const t = +(docJson(CRM_FILE)?.cho_den || 0); return t > now() ? t : 0; };
function crmGhiChan() { const c = docJson(CRM_FILE) || {}; c.cho_den = now() + CRM_CHAN_MS; ghiJson(CRM_FILE, c); console.error('[crm] bị chặn 429, ngừng gọi tới', new Date(c.cho_den).toISOString()); }
async function crmGoiCham(ten, args) {
  if (crmChoDen()) throw new Error('CRM đang chặn máy chủ app (429), tạm ngừng gọi');
  try { const kq = await crmGoi(ten, args); await ngu(+(ENV.CRM_NHIP_MS ?? 1500)); return kq; }
  catch (e) { if (crmLa429(e)) crmGhiChan(); throw e; }
}
const CRM_PHONG_TELE = 59;
async function crmDongBo(tuEp) {
  const c = docJson(CRM_FILE); if (!c?.access || c.ngat || crmDang || crmChoDen()) return {bo_qua: true};
  crmDang = true;
  try {
    const den = ngayVN(), tu = tuEp || congNgay(den, -62), moi = congNgay(den, -3), coSo = c.co_so || [230];
    const ghi = db.prepare(`INSERT INTO bc_crm(ngay,co_so,nhom,khoa,nhan,so,luc) VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(ngay,co_so,nhom,khoa) DO UPDATE SET nhan=excluded.nhan, so=excluded.so, luc=excluded.luc`);
    // 1) SĐT trực page theo ngày: mỗi cơ sở 1 lần gọi cho cả khoảng
    const tuTong = c.da_bu && !tuEp ? moi : tu;
    for (const cs of coSo) {
      const t = await crmGoiCham('get_customer_statistics', {branch_ids: [cs], from: tuTong, to: den, group_by: 'day'});
      const theoNgay = new Map((t.rows || []).map(r => [String(r.key || r.label).slice(0, 10), +r.count || 0]));
      for (const d of dsNgay(tuTong, den)) {
        run("DELETE FROM bc_crm WHERE ngay=? AND co_so=? AND nhom IN ('tong','nguon','nv')", d, cs);
        ghi.run(d, cs, 'tong', '', '', theoNgay.get(d) || 0, now());
      }
    }
    // 2) SĐT chia cho từng tele (phòng Telesales): 1 lần gọi / ngày; ngày cũ đã có thì bỏ qua để lần sau chạy tiếp
    const daCo = new Set(q("SELECT DISTINCT ngay FROM bc_crm WHERE co_so=0 AND nhom='tele' AND ngay BETWEEN ? AND ?", tu, den).map(r => r.ngay));
    const tongNgay = new Map(q(`SELECT ngay, SUM(so) n FROM bc_crm WHERE nhom='tong' AND ngay BETWEEN ? AND ? AND co_so IN (${coSo.map(() => '?').join(',')}) GROUP BY ngay`, tu, den, ...coSo).map(r => [r.ngay, r.n]));
    for (const d of dsNgay(tu, den)) {
      if (d < moi && daCo.has(d)) continue;
      const x = tongNgay.get(d) ? await crmGoiCham('get_lead_distribution', {from: d, to: d, department_id: CRM_PHONG_TELE, branch_ids: coSo}) : {by_staff: []};
      run("DELETE FROM bc_crm WHERE ngay=? AND co_so=0 AND nhom='tele'", d);
      ghi.run(d, 0, 'tele', '', '', 0, now()); // dấu đã lấy
      for (const r of x.by_staff || []) if (r.name && r.name !== 'default' && +r.leads) ghi.run(d, 0, 'tele', String(r.user_id), String(r.name).slice(0, 80), +r.leads, now());
    }
    const c2 = docJson(CRM_FILE) || c; Object.assign(c2, {da_bu: true, dong_bo: now(), loi: ''}); ghiJson(CRM_FILE, c2);
    return {ok: true};
  } catch (e) {
    const c2 = docJson(CRM_FILE) || c; c2.loi = e.message; ghiJson(CRM_FILE, c2); bcBaoLoi('CRM', e.message);
    throw e;
  } finally { crmDang = false; }
}
// cơ sở CRM -> dịch vụ (chủ sửa được trong Cài đặt)
const CS_DV = {228: 'Khác', 229: 'Khác', 230: 'Trĩ', 231: 'Cô bé', 232: 'Trĩ'};
const CRM_CO_SO = {228: 'HCM', 229: 'Hà Nội', 230: 'Trĩ Toàn HN', 231: 'Tân Trang HN', 232: 'Trĩ Thái Thanh Thuỷ'};
R('GET', '/api/chu/crm', ({req}) => {
  CHU(req); const c = docJson(CRM_FILE);
  return {co: !!c?.access, luc: c?.luc || null, dong_bo: c?.dong_bo || null, loi: c?.loi || '', cho_den: crmChoDen() || null, co_so: c?.co_so || [230], ds_co_so: CRM_CO_SO, nhom_cs: {...CS_DV, ...(c?.nhom_cs || {})}};
});
R('POST', '/api/chu/crm', ({req, body}) => {
  CHU(req); const c = docJson(CRM_FILE) || {};
  if (Array.isArray(body.co_so)) {
    const cs = [...new Set(body.co_so.map(Number).filter(x => CRM_CO_SO[x]))];
    if (!cs.length) throw new Loi(400, 'Chọn ít nhất 1 cơ sở');
    if (String(cs) !== String(c.co_so || [])) { c.co_so = cs; c.da_bu = false; run("DELETE FROM bc_crm WHERE co_so=0 AND nhom='tele'"); }
  }
  if (body.nhom_cs && typeof body.nhom_cs === 'object') {
    c.nhom_cs = Object.fromEntries(Object.entries(body.nhom_cs).filter(([k]) => CRM_CO_SO[k]).map(([k, v]) => [k, str(v, 30) || 'Khác']));
  }
  ghiJson(CRM_FILE, c); audit(req, null, 'luu_crm', 'cơ sở ' + (c.co_so || []).join(','));
  if (c.access) crmDongBo().catch(() => {});
  return {ok: true};
});
R('POST', '/api/chu/crm/dong-bo', async ({req}) => { CHU(req); try { return await crmDongBo(); } catch (e) { throw new Loi(502, e.message); } });
R('POST', '/api/chu/crm/ngat', async ({req}) => {
  CHU(req); const c = docJson(CRM_FILE);
  if (c?.refresh) fetch(CRM_GOC + '/oauth/revoke', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({token: c.refresh, client_id: c.client_id}), signal: AbortSignal.timeout(15e3)}).catch(() => {});
  if (c) ghiJson(CRM_FILE, {client_id: c.client_id, redirect: c.redirect, co_so: c.co_so, nhom_cs: c.nhom_cs, cho_den: c.cho_den});
  crmPhien = null; audit(req, null, 'crm_ngat', ''); return {ok: true};
});

// ----- Tổng hợp báo cáo (chủ + quản lý; lead xem báo cáo tháng của team) -----
// ----- FasterChat (Zalo nhân sự, chủ 29/12): nối OAuth giống FasterCRM, CHỈ xin quyền đọc. Chưa gửi nội dung chat đi đâu (chờ chủ duyệt tóm tắt Gemini).
const FC_FILE = path.join(DATA_DIR, 'fasterchat.json');
const FC_GOC = ENV.FC_BASE || 'https://apizaloapp.salesdy.com', FC_MCP = FC_GOC + '/api/mcp';
const FC_SCOPE = 'customers:read conversations:read messages:read accounts:read';
const fcCho = new Map();
function fcRedirect(req) { return (ENV.ORIGIN || (COOKIE_SECURE ? 'https://' : 'http://') + String(req.headers.host || '')) + '/api/fc/callback'; }
async function fcForm(duong, tham) {
  const r = await fetch(FC_GOC + duong, {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded', accept: 'application/json'}, body: new URLSearchParams(tham), signal: AbortSignal.timeout(30e3)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`FasterChat ${r.status} ${j.error_description || j.error || j.message || ''}`.slice(0, 200));
  return j;
}
R('POST', '/api/chu/fc/ket-noi', async ({req}) => {
  const u = CHU(req); const c = docJson(FC_FILE) || {}; const redirect = fcRedirect(req);
  if (!c.client_id || c.redirect !== redirect || c.client_scope !== FC_SCOPE) {
    const r = await fetch(FC_GOC + '/api/mcp/oauth/register', {method: 'POST', headers: {'content-type': 'application/json'}, signal: AbortSignal.timeout(30e3),
      body: JSON.stringify({client_name: 'Ho so Dai Nam', redirect_uris: [redirect], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: FC_SCOPE})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.client_id) throw new Loi(502, `FasterChat không cho đăng ký ứng dụng (${r.status} ${j.error_description || j.error || j.message || ''})`.slice(0, 200));
    Object.assign(c, {client_id: j.client_id, redirect, client_scope: FC_SCOPE}); ghiJson(FC_FILE, c);
  }
  for (const [k, x] of fcCho) if (now() - x.t > 10 * 60e3) fcCho.delete(k);
  const state = b64u(crypto.randomBytes(24)), verifier = b64u(crypto.randomBytes(48));
  fcCho.set(state, {verifier, redirect, t: now(), uid: u.id});
  const url = new URL(FC_GOC + '/api/mcp/oauth/authorize');
  for (const [k, v] of Object.entries({response_type: 'code', client_id: c.client_id, redirect_uri: redirect, scope: FC_SCOPE, state,
    code_challenge: b64u(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', resource: FC_MCP})) url.searchParams.set(k, v);
  audit(req, u.id, 'fc_ket_noi', 'mở trang cho phép');
  return {url: url.toString()};
});
R('GET', '/api/fc/callback', async ({req, res, url}) => {
  const state = url.searchParams.get('state') || '', x = fcCho.get(state);
  const ve = kq => { res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'"});
    res.end(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/?fc=${kq}"><title>FasterChat</title><p><a href="/?fc=${kq}">Quay lại app</a></p>`); return DA_GUI; };
  if (!x || now() - x.t > 10 * 60e3) return ve('het-han');
  fcCho.delete(state);
  if (url.searchParams.get('error') || !url.searchParams.get('code')) return ve('tu-choi');
  const c = docJson(FC_FILE) || {};
  try {
    const j = await fcForm('/api/mcp/oauth/token', {grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: x.redirect, client_id: c.client_id, code_verifier: x.verifier, resource: FC_MCP});
    Object.assign(c, {access: j.access_token, refresh: j.refresh_token || c.refresh || '', het: now() + (+j.expires_in || 3600) * 1000, scope: j.scope || FC_SCOPE, luc: now(), loi: '', ngat: ''});
    ghiJson(FC_FILE, c);
  } catch (e) { console.error('[fc]', e.message); return ve('loi'); }
  audit(req, x.uid, 'fc_da_ket_noi', '');
  return ve('ok');
});
let fcDangGiaHan = null;
async function fcToken() {
  const c = docJson(FC_FILE);
  if (!c?.access) throw new Error('chưa kết nối FasterChat');
  if (c.ngat) throw new Error('FC_NGAT ' + c.ngat);
  if (c.het - now() > 120e3) return c.access;
  if (!c.refresh) throw new Error('FC_NGAT phiên FasterChat hết hạn');
  if (!fcDangGiaHan) fcDangGiaHan = (async () => {
    const c1 = docJson(FC_FILE) || c; if (c1.het - now() > 120e3) return c1.access;
    let j;
    try { j = await fcForm('/api/mcp/oauth/token', {grant_type: 'refresh_token', refresh_token: c1.refresh, client_id: c1.client_id, resource: FC_MCP}); }
    catch (e) { if (/invalid_grant|\b400\b/i.test(e.message)) { const c2 = docJson(FC_FILE) || c1; c2.ngat = 'FasterChat đã ngắt kết nối của app'; c2.loi = c2.ngat + ', bấm Kết nối FasterChat lại'; ghiJson(FC_FILE, c2); throw new Error('FC_NGAT ' + e.message); } throw e; }
    Object.assign(c1, {access: j.access_token, refresh: j.refresh_token || c1.refresh, het: now() + (+j.expires_in || 3600) * 1000, ngat: ''}); ghiJson(FC_FILE, c1);
    return c1.access;
  })().finally(() => { fcDangGiaHan = null; });
  return fcDangGiaHan;
}
let fcPhien = null, fcId = 0;
async function fcRpc(token, phuong, tham, thongBao) {
  const r = await fetch(FC_MCP, {method: 'POST', signal: AbortSignal.timeout(60e3), headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json',
    accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18', ...(fcPhien ? {'mcp-session-id': fcPhien} : {})},
    body: JSON.stringify(thongBao ? {jsonrpc: '2.0', method: phuong, params: tham} : {jsonrpc: '2.0', id: ++fcId, method: phuong, params: tham})});
  if (r.headers.get('mcp-session-id')) fcPhien = r.headers.get('mcp-session-id');
  if ((r.status === 404 || r.status === 400) && fcPhien) { fcPhien = null; throw Object.assign(new Error('phiên MCP hết'), {phien: true}); }
  if (r.status === 401) { const c = docJson(FC_FILE); if (c) { c.het = 0; ghiJson(FC_FILE, c); } throw new Error('FasterChat 401 (token hết hạn)'); }
  if (thongBao) return null;
  const txt = await r.text();
  if (!r.ok) throw new Error(`FasterChat ${r.status} ${txt.slice(0, 150)}`);
  let j = null;
  if ((r.headers.get('content-type') || '').includes('event-stream')) { for (const d of txt.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim())) { try { const o = JSON.parse(d); if (o.id !== undefined) j = o; } catch {} } }
  else j = JSON.parse(txt);
  if (!j) throw new Error('FasterChat trả rỗng');
  if (j.error) throw new Error('FasterChat ' + (j.error.message || 'lỗi').slice(0, 150));
  return j.result;
}
async function fcMcp(phuong, tham) {
  for (let lan = 0; lan < 2; lan++) {
    const token = await fcToken();
    try {
      if (!fcPhien) { await fcRpc(token, 'initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'hoso', version: '1'}}); await fcRpc(token, 'notifications/initialized', {}, true); }
      return await fcRpc(token, phuong, tham);
    } catch (e) { if (lan || !(e.phien || /401/.test(e.message))) throw e; fcPhien = null; }
  }
}
R('GET', '/api/chu/fc', async ({req}) => {
  CHU(req); const c = docJson(FC_FILE);
  const kq = {co: !!c?.access, luc: c?.luc || null, loi: c?.loi || '', scope: c?.scope || '', cong_cu: [], zl: (() => { try { return JSON.parse(keyGet('zl_tk') || 'null'); } catch { return null; } })(), zl_dang: zlDang};
  if (kq.co && !c.ngat) { try { kq.cong_cu = ((await fcMcp('tools/list', {}))?.tools || []).map(t => ({ten: t.name, mo_ta: String(t.description || '').slice(0, 200)})); } catch (e) { kq.loi = e.message.slice(0, 200); } }
  return kq;
});
R('POST', '/api/chu/fc/ngat', async ({req}) => {
  CHU(req); const c = docJson(FC_FILE);
  if (c?.refresh) fetch(FC_GOC + '/api/mcp/oauth/revoke', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({token: c.refresh, client_id: c.client_id}), signal: AbortSignal.timeout(15e3)}).catch(() => {});
  if (c) ghiJson(FC_FILE, {client_id: c.client_id, redirect: c.redirect, client_scope: c.client_scope});
  fcPhien = null; audit(req, null, 'fc_ngat', ''); return {ok: true};
});

// ----- Tóm tắt chat Zalo nhân sự (FasterChat) cho khách có hẹn. Chủ 29/12: cho gửi chat sang Gemini (đã che SĐT, không gửi ảnh),
// chỉ ghép khi SĐT KHÁCH GỬI trong chat trùng đúng SĐT khách trên CRM. Không ghép theo tên. App chỉ lưu băm SĐT, tóm tắt mã hoá khoá máy.
db.exec('CREATE TABLE IF NOT EXISTS zl_sdt(ma_tra TEXT PRIMARY KEY, sdt_h TEXT, luc INTEGER)');
db.exec('CREATE TABLE IF NOT EXISTS zl_thread(k TEXT PRIMARY KEY, acc TEXT, thread TEXT, ten_acc TEXT, last INTEGER, sdt_h TEXT, quet INTEGER)');
const ZL_SDT = /(?:\+?84|\b0)[\s.\-]?[35789](?:[\s.\-]?\d){8}\b/g;
const zlMang = x => Array.isArray(x) ? x : x?.items || [];
async function fcGoi(ten, args) {
  const r = await fcMcp('tools/call', {name: ten, arguments: args});
  if (r?.isError) throw new Error('FasterChat ' + String(r.content?.[0]?.text || 'lỗi').slice(0, 150));
  await ngu(150);
  return r?.structuredContent ?? JSON.parse(r?.content?.[0]?.text || 'null');
}
const ZL_SCHEMA = {type: 'OBJECT', properties: {tom_tat: {type: 'STRING'}, nhu_cau_khach: {type: 'STRING'}, ket_qua: {type: 'STRING'}, goi_y: {type: 'ARRAY', items: {type: 'STRING'}}}, required: ['tom_tat', 'nhu_cau_khach', 'ket_qua', 'goi_y']};
const ZL_NHAC = 'Đây là đoạn chat Zalo giữa nhân viên phòng khám (NV) và khách (Khách), số điện thoại đã che bằng ***. Tóm tắt bằng tiếng Việt cho lead tele và quản lý đọc trước khi khách đến cơ sở. '
  + 'tom_tat: 2-4 câu. nhu_cau_khach: khách bị gì, muốn gì, băn khoăn gì. ket_qua: đã hẹn ngày giờ nào, đã báo giá hay hứa gì với khách. goi_y: tối đa 3 lưu ý khi đón khách. Chỉ dựa vào nội dung chat, không suy đoán, không ghi SĐT.';
async function zlTom(acc, thread, tenAcc) {
  const g = gemDoc(); if (!g?.key || g.bat === false) throw new Error('Gemini chưa bật');
  let tin = [], truoc;
  for (let p = 0; p < 2; p++) {
    const d = await fcGoi('get_conversation_messages', {accountId: acc, threadId: thread, threadType: 'user', limit: 100, ...(truoc ? {before: truoc} : {})});
    tin.push(...zlMang(d)); truoc = d?.pagination?.nextBefore; if (!d?.pagination?.hasMore || !truoc) break;
  }
  tin = tin.filter(x => x && x.time).sort((a, b) => a.time - b.time);
  if (!tin.length) return null;
  const dong = tin.map(x => {
    const t = new Date(+x.time + 7 * 3600e3).toISOString(), ai = x.direction === 'in' ? 'Khách' : 'NV';
    const nd = x.type === 'text' || x.text ? String(x.text || '').replace(ZL_SDT, '***').replace(SO_DT_S, '***').replace(/\s+/g, ' ').trim().slice(0, 600) : `[${x.type === 'photo' || x.type === 'image' ? 'ảnh' : x.type || 'tệp'}]`;
    return `[${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 16)}] ${ai}: ${nd || '[' + (x.type || 'tệp') + ']'}`;
  });
  let txt = dong.join('\n'); if (txt.length > 24000) txt = txt.slice(-24000);
  const j = await (await gemFetch(`/v1beta/models/${g.model}:generateContent`, {method: 'POST', headers: {'content-type': 'application/json'}, cho: 180e3,
    body: JSON.stringify({contents: [{role: 'user', parts: [{text: ZL_NHAC + '\n\n' + txt}]}], generationConfig: {temperature: 0.2, responseMimeType: 'application/json', responseSchema: ZL_SCHEMA}})}, g.key)).json();
  const out = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  if (!out) throw new Error('Gemini không trả kết quả (' + (j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || '?') + ')');
  const kq = JSON.parse(out), xoa = s => String(s || '').replace(ZL_SDT, '***').replace(SO_DT_S, '***').slice(0, 1200);
  return {tom_tat: xoa(kq.tom_tat), nhu_cau_khach: xoa(kq.nhu_cau_khach), ket_qua: xoa(kq.ket_qua), goi_y: (kq.goi_y || []).slice(0, 3).map(xoa),
    nhan_vien: str(tenAcc, 60), so_tin: tin.length, tu: tin[0].time, den: tin.at(-1).time};
}
let zlDang = false;
async function zlQuet() {
  const c = docJson(FC_FILE); if (!c?.access || c.ngat || zlDang) return {bo_qua: true};
  const g = gemDoc(); if (!g?.key || g.bat === false) return {bo_qua: true, ly_do: 'Gemini chưa bật'};
  zlDang = true; const tk = {luc: now(), tai_khoan: 0, hoi_thoai: 0, doc_moi: 0, hen: 0, hen_co_sdt: 0, khop: 0, tom_moi: 0, loi: 0, bo_noi_bo: 0};
  try {
    const hom = ngayVN();
    // 1) SĐT khách có hẹn (hôm qua tới 7 ngày tới): mã KH = KH + ID khách CRM, lấy SĐT trên CRM rồi chỉ giữ băm
    const hen = q('SELECT ma_tra FROM bg_hen_ngay WHERE ngay>=? AND ngay<=?', congNgay(hom, -1), congNgay(hom, 7)).map(r => r.ma_tra);
    tk.hen = hen.length;
    const daCo = new Map(q('SELECT ma_tra,sdt_h,luc FROM zl_sdt').map(r => [r.ma_tra, r]));
    const can = hen.filter(mt => { const r = daCo.get(mt); return !r || (!r.sdt_h && now() - r.luc > 86400e3); });
    if (can.length && docJson(CRM_FILE)?.access && !crmChoDen()) {
      const muon = new Set(can), ma = new Map();
      for (let n = 1; n < 300000 && ma.size < muon.size; n++) { const t = hmac('ma:KH' + n); if (muon.has(t)) ma.set(t, n); if (n % 20000 === 0) await new Promise(r => setImmediate(r)); }
      let goi = 0;
      for (const [mt, n] of ma) {
        if (goi++ >= 25) break;
        try { const d = await crmGoiCham('get_customer_detail', {customer_id: n}); const so = chuanSdt(d?.phone);
          run('INSERT INTO zl_sdt(ma_tra,sdt_h,luc) VALUES(?,?,?) ON CONFLICT(ma_tra) DO UPDATE SET sdt_h=excluded.sdt_h, luc=excluded.luc', mt, /^0\d{9}$/.test(so) ? hmac('sdt:' + so) : null, now());
        } catch (e) { if (crmChoDen()) break; }
      }
    }
    const henSdt = new Map();
    for (const r of q(`SELECT ma_tra,sdt_h FROM zl_sdt WHERE sdt_h IS NOT NULL`)) if (hen.includes(r.ma_tra)) { if (!henSdt.has(r.sdt_h)) henSdt.set(r.sdt_h, []); henSdt.get(r.sdt_h).push(r.ma_tra); }
    tk.hen_co_sdt = [...henSdt.values()].reduce((a, x) => a + x.length, 0);
    // 2) Quét hội thoại Zalo 1-1 có tin mới trong 14 ngày, lấy SĐT KHÁCH gửi (chiều in) rồi băm
    const moc = now() - 14 * 86400e3, cu = new Map(q('SELECT k,last FROM zl_thread').map(r => [r.k, r.last]));
    const accs = zlMang(await fcGoi('list_channel_accounts', {})).filter(a => a.channel === 'ZALO' && a.active !== false);
    tk.tai_khoan = accs.length;
    for (const a of accs) {
      let truoc;
      for (let p = 0; p < 10; p++) {
        let d; try { d = await fcGoi('list_conversations', {accountId: a.accountId, threadType: 'user', limit: 100, ...(truoc ? {before: truoc} : {})}); } catch { tk.loi++; break; }
        const ds = zlMang(d).filter(x => +x.lastMessageTime >= moc);
        for (const t of ds) {
          tk.hoi_thoai++;
          const k = a.accountId + ':' + t.threadId; if (cu.get(k) === +t.lastMessageTime) continue;
          try {
            const m = zlMang(await fcGoi('get_conversation_messages', {accountId: a.accountId, threadId: t.threadId, threadType: 'user', limit: 100}));
            const so = new Set();
            for (const x of m) if (x.direction === 'in') for (const s of String(x.text || '').match(ZL_SDT) || []) { const c2 = chuanSdt(s); if (/^0\d{9}$/.test(c2)) so.add(hmac('sdt:' + c2)); }
            const cuH = JSON.parse(q1('SELECT sdt_h FROM zl_thread WHERE k=?', k)?.sdt_h || '[]');
            const tat = [...new Set([...cuH, ...so])];
            run('INSERT INTO zl_thread(k,acc,thread,ten_acc,last,sdt_h,quet) VALUES(?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET ten_acc=excluded.ten_acc, last=excluded.last, sdt_h=excluded.sdt_h, quet=excluded.quet',
              k, a.accountId, String(t.threadId), str(a.name, 60), +t.lastMessageTime, JSON.stringify(tat), now());
            tk.doc_moi++;
          } catch { tk.loi++; }
        }
        truoc = d?.pagination?.nextBefore;
        if (!d?.pagination?.hasMore || !truoc || ds.length < zlMang(d).length) break;
      }
    }
    // 3) Ghép: bỏ hội thoại có >2 SĐT khách gửi (nhóm nội bộ, tài xế...) và SĐT xuất hiện ở >=3 hội thoại (số chung)
    const ths = q('SELECT * FROM zl_thread WHERE last>=?', moc).map(r => ({...r, ds: JSON.parse(r.sdt_h || '[]')}));
    const dem = new Map(); for (const t of ths) for (const h2 of t.ds) dem.set(h2, (dem.get(h2) || 0) + 1);
    let tomLan = 0;
    for (const t of ths) {
      if (!t.ds.length) continue;
      if (t.ds.length > 2) { tk.bo_noi_bo++; continue; }
      const khach = [...new Set(t.ds.filter(h2 => dem.get(h2) < 3).flatMap(h2 => henSdt.get(h2) || []))];
      if (khach.length !== 1) continue;
      tk.khop++;
      const mt = khach[0], cu2 = q1('SELECT last,loi FROM zl_tom WHERE k=? AND ma_kh_tra=?', t.k, mt);
      if (cu2 && cu2.last === t.last) continue;
      if (tomLan++ >= 30) continue;
      try {
        const kq = await zlTom(t.acc, t.thread, t.ten_acc); if (!kq) continue;
        run('INSERT INTO zl_tom(k,ma_kh_tra,last,luc,tom_may,loi) VALUES(?,?,?,?,?,NULL) ON CONFLICT(k,ma_kh_tra) DO UPDATE SET last=excluded.last, luc=excluded.luc, tom_may=excluded.tom_may, loi=NULL',
          t.k, mt, t.last, t.last, maHoaMay(JSON.stringify(kq)));
        tk.tom_moi++;
      } catch (e) { tk.loi++; run('INSERT INTO zl_tom(k,ma_kh_tra,last,luc,loi) VALUES(?,?,NULL,?,?) ON CONFLICT(k,ma_kh_tra) DO UPDATE SET loi=excluded.loi', t.k, mt, t.last, String(e.message).slice(0, 200)); }
    }
    tk.xong = now(); keySet('zl_tk', JSON.stringify(tk)); return tk;
  } catch (e) { tk.loi_chinh = String(e.message).slice(0, 200); keySet('zl_tk', JSON.stringify(tk)); throw e; }
  finally { zlDang = false; }
}
R('POST', '/api/chu/fc/quet', async ({req}) => { CHU(req); if (zlDang) return {dang: true}; zlQuet().catch(e => console.error('[zalo]', e.message)); return {ok: true}; });
R('GET', '/api/chu/zl-khach/:ma', ({req, params}) => {
  CHU(req); const m = String(params.ma || '').toUpperCase().trim(); if (!m) return {ds: []};
  return {ds: (tomGhiAm([hmac('ma:' + (/^\d/.test(m) ? 'KH' + m : m))]).values().next().value || []).filter(x => x.loai === 'zalo')};
});
setTimeout(() => { zlQuet().catch(e => console.error('[zalo]', e.message)); setInterval(() => zlQuet().catch(e => console.error('[zalo]', e.message)), 30 * 60e3).unref(); }, 120e3).unref();

// khoá ghép tên: bỏ dấu, bỏ chữ "thị" (Hoàng Ngọc Anh = Hoàng Thị Ngọc Anh, Thúy = Thuỳ)
const khoaTen = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
  .replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w && w !== 'thi').join(' ');
// tên team: "team THƠM" = "Thơm" (chủ gõ kèm chữ team khi đặt lead)
const khoaTeam = s => khoaTen(s).replace(/^team\s+/, '');
const cungNguoi = (a, b) => a && b && (a === b || a.endsWith(' ' + b) || b.endsWith(' ' + a));
const chuanDv = s => { const k = khoaTen(s); return !k ? 'Chưa rõ' : /tri/.test(k) ? 'Trĩ' : /co be|tan trang|tham my|vung kin/.test(k) ? 'Cô bé' : String(s).slice(0, 30); };
// tách "Thơm + Long" thành 2 người, doanh thu chia đều
const tachTele = s => String(s || '').split(/\s*[+&,]\s*/).map(x => x.trim()).filter(Boolean);
function appTheoTele(tu, den) {
  const o = {}, dv = {}, tong = {dt: 0, kh: new Set()};
  for (const r of q("SELECT ma_kh_tra, tong FROM records WHERE thay_boi IS NULL AND loai IN ('thu_tien','khach_den') AND luc >= ?", Date.parse(tu) - 86400e3)) {
    const t = JSON.parse(r.tong); if (t.ngay < tu || t.ngay > den) continue;
    const ds = tachTele(t.tele), d = chuanDv(t.dich_vu), tien = t.loai === 'thu_tien' ? +t.so_tien || 0 : 0;
    const co = t.loai === 'khach_den' || tien > 0, kh = r.ma_kh_tra || ('p' + Math.random());
    const x = dv[d] ||= {dt: 0, kh: new Set()}; x.dt += tien; if (co) x.kh.add(kh);
    tong.dt += tien; if (co) tong.kh.add(kh);
    (ds.length ? ds : ['(chưa rõ tele)']).forEach((ten, i) => {
      const y = o[ten] ||= {ten, dt: 0, kh: new Set(), dv: {}};
      y.dt += tien / Math.max(ds.length, 1); y.dv[d] = (y.dv[d] || 0) + tien;
      if (co && i === 0) y.kh.add(kh);
    });
  }
  return {tele: Object.values(o), dv, tong};
}
function bcKy(tu, den) {
  const app = tinhTong(tu, den, Date.parse(tu) - 86400e3, Date.parse(den) + 2 * 86400e3);
  const m = metaDoc() || {}, c = docJson(CRM_FILE) || {};
  const tkTen = new Map((m.tk || []).map(t => [t.id, t])), coSo = c.co_so || [230];
  const ads = q('SELECT ngay,tk_id,chi_phi,mess FROM bc_ads WHERE ngay BETWEEN ? AND ?', tu, den).filter(r => tkTen.has(r.tk_id) && !tkTen.get(r.tk_id).bo);
  const crm = q(`SELECT ngay,co_so,nhom,khoa,nhan,so FROM bc_crm WHERE ngay BETWEEN ? AND ? AND co_so IN (0,${coSo.map(() => '?').join(',') || 'NULL'})`, tu, den, ...coSo);
  const ngay = new Map(dsNgay(tu, den).map(d => [d, {ngay: d, chi_phi: 0, mess: 0, sdt: 0, lich_hen: 0, khach_den: 0, doanh_thu: 0}]));
  for (const r of ads) { const o = ngay.get(r.ngay); if (o) { o.chi_phi += r.chi_phi; o.mess += r.mess; } }
  for (const r of crm) if (r.nhom === 'tong' && r.co_so) { const o = ngay.get(r.ngay); if (o) o.sdt += r.so; }
  for (const r of app.chi_tiet) { const o = ngay.get(r.ngay); if (o) { o.lich_hen += r.lich_hen; o.khach_den += r.khach_den; o.doanh_thu += r.doanh_thu; } }
  const dsN = [...ngay.values()];
  const tong = dsN.reduce((a, o) => { for (const k of ['chi_phi', 'mess', 'sdt', 'lich_hen', 'khach_den', 'doanh_thu']) a[k] += o[k]; return a; },
    {chi_phi: 0, mess: 0, sdt: 0, lich_hen: 0, khach_den: 0, doanh_thu: 0});
  const tk = {};
  for (const r of ads) { const t = tkTen.get(r.tk_id); const o = tk[r.tk_id] ||= {tk: t?.ten || r.tk_id, nhom: t?.nhom || '', chi_phi: 0, mess: 0}; o.chi_phi += r.chi_phi; o.mess += r.mess; }
  // SĐT CRM chia cho từng tele + khách, doanh thu theo app
  const tele = [];
  const tim = ten => { const k = khoaTen(ten); return tele.find(x => cungNguoi(x.k, k)); };
  for (const r of crm) if (r.nhom === 'tele' && r.khoa) { let o = tim(r.nhan); if (!o) tele.push(o = {k: khoaTen(r.nhan), ten: r.nhan, sdt: 0, khach_den: 0, doanh_thu: 0}); o.sdt += r.so; }
  for (const a of appTheoTele(tu, den).tele) { let o = tim(a.ten); if (!o) tele.push(o = {k: khoaTen(a.ten), ten: a.ten, sdt: 0, khach_den: 0, doanh_thu: 0}); o.khach_den += a.kh.size; o.doanh_thu += a.dt; }
  for (const o of tele) delete o.k;
  tele.sort((a, b) => (b.doanh_thu - a.doanh_thu) || (b.sdt - a.sdt));
  return {tong, ngay: dsN, tk: Object.values(tk).sort((a, b) => b.chi_phi - a.chi_phi), nguon: [], tele};
}
// ---------- Bot trả lời báo cáo trong nhóm (chủ 27/12/2026): gọi @bot hoặc trả lời tin bot ----------
// Chỉ số tổng: SĐT, lịch hẹn, khách đến, doanh thu theo tele/team. Không có dữ liệu khách, không chi phí ads.
// Câu tự do: gửi Gemini đúng các số tổng đó (không tên khách, SĐT), mỗi người tối đa HOI_AI_NGAY lượt/ngày.
const HOI_AI_NGAY = 30;
const kHoi = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9/ ]/g, ' ').replace(/\s+/g, ' ').trim();
if (!keyGet('seed_hoi_123')) { keySet('bot_hoi_nhom', JSON.stringify([...new Set([...(pjs(keyGet('bot_hoi_nhom')) || []), '-5238374290'])])); keySet('seed_hoi_123', '1'); }
const hoiNhom = () => (pjs(keyGet('bot_hoi_nhom')) || []).map(String);
let hoiToi = null; const hoiLuot = new Map(), hoiCuoi = new Map();
const phay = (x, d) => x.toFixed(d).replace(/\.?0+$/, '').replace('.', ',');
const trTien = n => { n = Math.round(n || 0); return n >= 1e9 ? phay(n / 1e9, 2) + ' tỉ' : n >= 1e6 ? phay(n / 1e6, 1) + 'tr' : n.toLocaleString('vi-VN'); };
const escH = s => String(s ?? '').replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const ngDep = d => d.slice(8, 10) + '/' + d.slice(5, 7);
function hoiKy(t, homNay = ngayVN()) {
  const nam = homNay.slice(0, 4), th = homNay.slice(0, 7);
  const dm = /(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?:\s*(?:-|đến|den|toi|tới)\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?)?/.exec(t);
  const ng = (d, m, y) => { const x = `${y || nam}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return !isNaN(Date.parse(x)) && x <= homNay ? x : (y ? null : !isNaN(Date.parse(x)) ? `${+nam - 1}${x.slice(4)}` : null); };
  if (dm) { const tu = ng(dm[1], dm[2], dm[3]), den = dm[4] ? ng(dm[4], dm[5], dm[6]) : tu; if (tu && den && den >= tu) return {tu, den, ten: tu === den ? 'ngày ' + ngDep(tu) : `${ngDep(tu)} - ${ngDep(den)}`}; }
  const k = kHoi(t);
  if (/hom qua/.test(k)) { const d = congNgay(homNay, -1); return {tu: d, den: d, ten: 'hôm qua ' + ngDep(d)}; }
  const thu = (new Date(homNay + 'T00:00:00Z').getUTCDay() + 6) % 7, dauTuan = congNgay(homNay, -thu);
  if (/tuan truoc/.test(k)) return {tu: congNgay(dauTuan, -7), den: congNgay(dauTuan, -1), ten: 'tuần trước'};
  if (/tuan (nay|nay)|tuan$|7 ngay/.test(k)) return /7 ngay/.test(k) ? {tu: congNgay(homNay, -6), den: homNay, ten: '7 ngày qua'} : {tu: dauTuan, den: homNay, ten: 'tuần này'};
  if (/thang truoc/.test(k)) { const dau = congNgay(th + '-01', -1).slice(0, 7); return {tu: dau + '-01', den: congNgay(th + '-01', -1), ten: 'tháng ' + dau.slice(5, 7)}; }
  const mT = /thang (\d{1,2})\b/.exec(k);
  if (mT && +mT[1] >= 1 && +mT[1] <= 12) { let y = +nam; const mm = String(+mT[1]).padStart(2, '0'); if (`${y}-${mm}` > th) y--; const dau = `${y}-${mm}-01`, cuoi = congNgay(congNgay(dau, 32).slice(0, 7) + '-01', -1); return {tu: dau, den: cuoi < homNay ? cuoi : homNay, ten: 'tháng ' + mm}; }
  if (/thang (nay|nay)|thang$|trong thang/.test(k)) return {tu: th + '-01', den: homNay, ten: 'tháng ' + th.slice(5, 7)};
  if (/hom nay|nay$/.test(k)) return {tu: homNay, den: homNay, ten: 'hôm nay'};
  return null;
}
// người được hỏi: "của tôi" (Telegram đã gắn link tele), tên tele, hoặc "team X"
function hoiAi(t, fromId, kp) {
  const k = khoaTen(t), kk = kHoi(t), dsTele = kp.tele || [];
  const mTeam = /team\s+([a-z ]{2,30}?)(?:\s+(?:hom|thang|tuan|ngay|\d)|$)/.exec(kk);
  if (mTeam) { const tk = mTeam[1].trim(), teams = [...new Set(dsTele.map(x => x.team).filter(Boolean))]; const team = teams.find(x => khoaTen(x) === tk || khoaTen(x).endsWith(' ' + tk)); if (team) return {team}; return {loi: `Không thấy team "${mTeam[1].trim()}". Các team: ${teams.join(', ') || 'chưa cài'}.`}; }
  if (/\b(cua toi|cua em|cua minh)\b/.test(kk)) {
    const l = q1("SELECT COALESCE(nguoi,ten) t FROM bg_link WHERE tg_id=? AND vai IN ('tele','cskh') AND thu_hoi=0 ORDER BY tao_luc DESC LIMIT 1", String(fromId));
    return l ? {nguoi: l.t} : {loi: 'Bot chưa biết bạn là tele nào: mở form tele của bạn, gắn Telegram ở mục thông báo rồi hỏi lại.'};
  }
  for (const x of dsTele) { const kt = khoaTen(x.ten), hai = kt.split(' ').slice(-2).join(' '); if (k.includes(kt) || (hai.includes(' ') && k.includes(hai))) return {nguoi: x.ten}; }
  return {};
}
function hoiSo(ky, ai, kp) {
  const r = bcKy(ky.tu, ky.den), dsKp = kp.tele || [];
  const kpCua = ten => dsKp.find(x => cungNguoi(khoaTen(x.ten), khoaTen(ten)));
  let tele = r.tele;
  if (ai.team) tele = tele.filter(x => kpCua(x.ten)?.team === ai.team);
  if (ai.nguoi) tele = tele.filter(x => cungNguoi(khoaTen(x.ten), khoaTen(ai.nguoi)));
  const cong = tele.reduce((a, x) => ({sdt: a.sdt + x.sdt, khach_den: a.khach_den + x.khach_den, doanh_thu: a.doanh_thu + x.doanh_thu}), {sdt: 0, khach_den: 0, doanh_thu: 0});
  const tong = ai.team || ai.nguoi ? cong : {...r.tong, khach_den: Math.max(r.tong.khach_den, cong.khach_den), doanh_thu: Math.max(r.tong.doanh_thu, cong.doanh_thu), lich_hen: r.tong.lich_hen || null};
  return {r, tele, tong, kpCua};
}
function hoiTin(ky, ai, kp) {
  const {tele, tong, kpCua} = hoiSo(ky, ai, kp), thang = ky.tu.slice(0, 7) === ky.den.slice(0, 7) && ky.tu.endsWith('-01');
  const ai_ = ai.team ? 'team ' + ai.team : ai.nguoi || 'toàn phòng';
  const cd = tong.sdt ? ` · chuyển đổi ${phay(tong.khach_den / tong.sdt * 100, 1)}%` : '';
  const dong = [`📊 <b>Báo cáo ${escH(ky.ten)}</b> (${escH(ai_)})`,
    `SĐT ${tong.sdt}${tong.lich_hen ? ` · lịch hẹn ${tong.lich_hen}` : ''} · khách đến ${tong.khach_den}${cd}`,
    `Doanh thu <b>${trTien(tong.doanh_thu)}</b>`];
  if (thang && !ai.nguoi) { const mt = ai.team ? dsKp(kp).filter(x => x.team === ai.team).reduce((a, x) => a + (x.ds || 0), 0) : kp.muc_tieu?.doanh_thu || 0; if (mt) dong.push(`KPI tháng ${trTien(mt)}: đạt ${phay(tong.doanh_thu / mt * 100, 1)}%`); }
  if (ai.nguoi && thang) { const kx = kpCua(ai.nguoi); if (kx?.ds) dong.push(`KPI ${trTien(kx.ds)}: đạt ${phay(tong.doanh_thu / kx.ds * 100, 1)}%`); }
  if (!ai.nguoi && tele.length) {
    dong.push('', '<b>Theo tele</b> (SĐT · đến · doanh thu' + (thang ? ' · % KPI' : '') + ')');
    for (const [i, x] of tele.slice(0, 25).entries()) { const kx = thang ? kpCua(x.ten) : null; dong.push(`${i + 1}. ${escH(x.ten)}: ${x.sdt} · ${x.khach_den} · ${trTien(x.doanh_thu)}${kx?.ds ? ` · ${(x.doanh_thu / kx.ds * 100).toFixed(0)}%` : ''}`); }
  }
  if (ky.den === ngayVN()) dong.push('', '<i>Số hôm nay chưa trọn ngày, CRM đồng bộ theo đợt.</i>');
  return dong.join('\n');
}
const dsKp = kp => kp.tele || [];
// Năng suất tư vấn / điều dưỡng theo phiếu bàn giao (chủ 27/12). Tiền trên phiếu mã hoá đầu cuối, máy chủ không đọc được:
// chỉ đếm khách, số bill (vòng), khách còn chưa thu. Không tên khách, không SĐT.
function tvKy(tu, den) {
  const a = Date.parse(tu + 'T00:00:00+07:00'), b = Date.parse(den + 'T00:00:00+07:00') + 864e5;
  const den_ = q("SELECT COUNT(DISTINCT COALESCE(cha_id,id)) n FROM bg_phieu WHERE buoc='le_tan' AND luc>=? AND luc<?", a, b)[0]?.n || 0;
  const tv = {}, dd = {}; let chuaDb = 0;
  // doanh thu tư vấn (giống tab doanh thu của tư vấn): Tiền dịch vụ + Tiền xét nghiệm + Phụ phí, từ số tiền mở riêng
  for (const p of q("SELECT id,nguoi,cha_id,ma_tra,COALESCE(vong,1) vong,thu_sau,da_thu_luc,da_thu_k,con_no,co_bill,tien_tong,tien_thu,tien_coc,tien_no,tien_dv,tien_xn,tien_pp,tien_luc FROM bg_phieu WHERE buoc='dv' AND luc>=? AND luc<?", a, b)) {
    const o = tv[p.nguoi] ||= {ten: p.nguoi, khach: new Set(), bill: 0, vong2: 0, chua_thu: 0, doanh_thu: 0, con_phai_thu: 0};
    o.khach.add(p.cha_id || p.ma_tra); o.bill++; if (p.vong > 1) o.vong2++;
    if (!p.tien_luc) { chuaDb++; if (p.thu_sau && !p.da_thu_luc) o.chua_thu++; continue; }
    // chia doanh số (chủ 30/12): người giữ form còn phần còn lại, tư vấn hỗ trợ cộng phần được chia
    for (const [ai, t] of chiaTienPhieu(p.id, p.nguoi, (p.tien_dv || 0) + (p.tien_xn || 0) + (p.tien_pp || 0))) {
      if (ai === p.nguoi) { o.doanh_thu += t; continue; }
      const h = tv[ai] ||= {ten: ai, khach: new Set(), bill: 0, vong2: 0, chua_thu: 0, doanh_thu: 0, con_phai_thu: 0};
      h.doanh_thu += t; h.ho_tro = (h.ho_tro || 0) + 1;
    }
    const con = tienCon(p); if (con > 0) { o.chua_thu++; o.con_phai_thu += con; }
  }
  for (const p of q("SELECT nguoi,muc,COALESCE(khong_chot,0) kc,tien_tong,tien_luc FROM bg_phieu WHERE buoc='dd' AND luc>=? AND luc<?", a, b)) {
    const o = dd[p.nguoi] ||= {ten: p.nguoi, ban_dv: 0, ban_sp: 0, khong_chot: 0, tai_kham: 0, doanh_thu: 0};
    if (p.muc === 'tai_kham') o.tai_kham++; else if (p.kc) o.khong_chot++; else if (p.muc === 'upsale' || p.muc === 'san_pham') { o[p.muc === 'upsale' ? 'ban_dv' : 'ban_sp']++; if (p.tien_luc) o.doanh_thu += p.tien_tong || 0; else chuaDb++; }
  }
  return {khach_qua_le_tan: den_, phieu_chua_dong_bo_tien: chuaDb,
    tu_van: Object.values(tv).map(o => ({...o, khach: o.khach.size})).sort((x, y) => y.doanh_thu - x.doanh_thu || y.khach - x.khach || y.bill - x.bill),
    dieu_duong: Object.values(dd).sort((x, y) => y.doanh_thu - x.doanh_thu || (y.ban_dv + y.ban_sp) - (x.ban_dv + x.ban_sp))};
}
const trieu = n => n ? (n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString('vi-VN') + 'tr' : Math.round(n / 1e3).toLocaleString('vi-VN') + 'k') : '0';
function tvTin(ky, laDd) {
  const r = tvKy(ky.tu, ky.den), dong = [`🩺 <b>${laDd ? 'Điều dưỡng' : 'Tư vấn'} ${escH(ky.ten)}</b> · khách qua lễ tân ${r.khach_qua_le_tan}`];
  if (!laDd) {
    if (!r.tu_van.length) dong.push('Chưa có phiếu tư vấn nào.');
    else { dong.push('<b>Theo tư vấn</b> (doanh thu · khách · bill · vòng 2+ · chưa thu)'); r.tu_van.forEach((x, i) => dong.push(`${i + 1}. ${escH(x.ten)}: <b>${trieu(x.doanh_thu)}</b> · ${x.khach} · ${x.bill} · ${x.vong2} · ${x.chua_thu}${x.con_phai_thu ? ' (còn ' + trieu(x.con_phai_thu) + ')' : ''}${x.ho_tro ? ` · hỗ trợ ${x.ho_tro} khách` : ''}`)); }
  } else {
    if (!r.dieu_duong.length) dong.push('Chưa có phiếu điều dưỡng nào.');
    else { dong.push('<b>Theo điều dưỡng</b> (doanh thu · bán dv · bán sp · không chốt · tái khám)'); r.dieu_duong.forEach((x, i) => dong.push(`${i + 1}. ${escH(x.ten)}: <b>${trieu(x.doanh_thu)}</b> · ${x.ban_dv} · ${x.ban_sp} · ${x.khong_chot} · ${x.tai_kham}`)); }
  }
  dong.push('', '<i>Doanh thu tư vấn = tiền dịch vụ + xét nghiệm + phụ phí. Doanh thu điều dưỡng = tổng bill bán.</i>');
  if (r.phieu_chua_dong_bo_tien) dong.push(`<i>Còn ${r.phieu_chua_dong_bo_tien} phiếu cũ chưa đồng bộ số tiền, chủ hoặc kế toán mở màn Đối chiếu doanh thu là tự đồng bộ.</i>`);
  return dong.join('\n');
}
const HOI_HD = ['🤖 <b>Hỏi bot báo cáo</b>: gọi @bot kèm câu hỏi, hoặc trả lời tin của bot.',
  '• @bot hôm nay / hôm qua / tuần này / tuần trước / tháng này / tháng trước / tháng 11',
  '• @bot 25/12 hoặc @bot 20/12-26/12',
  '• @bot team Thơm tháng này',
  '• @bot Đào Thị Thơm tháng này, hoặc @bot của tôi tháng này',
  '• Câu tự do (vd "@bot ai đang dẫn doanh thu tuần này, so với tuần trước thế nào") thì bot nhờ AI đọc số tổng để trả lời.',
  '• @bot tra khách KH12345 (hoặc SĐT, hoặc đủ họ tên): hành trình khách theo mã, bill, còn phải thu, kèm nút Mở hồ sơ.',
  'Trong nhóm bot không ghi tên, SĐT khách. Xem đủ hồ sơ bằng nút Mở hồ sơ trên máy đã được chủ duyệt.'].join('\n');
async function hoiAiTraLoi(cau, kp) {
  const g = gemDoc(); if (!g?.key || g.bat === false) return 'Bot chưa bật AI nên chỉ hiểu câu có kỳ (hôm nay, tuần này, tháng này, 25/12...). Gõ "@bot hướng dẫn" để xem cách hỏi.';
  const hn = ngayVN(), th = hn.slice(0, 7), thTruoc = congNgay(th + '-01', -1);
  const goi = (tu, den) => { const r = bcKy(tu, den), kd = r.tele.reduce((a, x) => a + x.khach_den, 0); return {tu, den, tong: {sdt: r.tong.sdt, khach_den: Math.max(r.tong.khach_den, kd), doanh_thu: r.tong.doanh_thu}, tele: r.tele}; };
  const thu = (new Date(hn + 'T00:00:00Z').getUTCDay() + 6) % 7, dauTuan = congNgay(hn, -thu);
  const du = {hom_nay: hn, ky: {hom_nay: goi(hn, hn), hom_qua: goi(congNgay(hn, -1), congNgay(hn, -1)), tuan_nay: goi(dauTuan, hn), tuan_truoc: goi(congNgay(dauTuan, -7), congNgay(dauTuan, -1)),
    thang_nay: goi(th + '-01', hn), thang_truoc: goi(thTruoc.slice(0, 7) + '-01', thTruoc)},
    tu_van_dieu_duong: {ghi_chu: 'Đếm theo phiếu bàn giao. doanh_thu (đồng) tư vấn = tiền dịch vụ + xét nghiệm + phụ phí, điều dưỡng = tổng bill bán; con_phai_thu = tiền khách còn nợ; phieu_chua_dong_bo_tien = phiếu cũ chưa có số tiền (doanh thu có thể thiếu). khach = số khách tư vấn nhận, bill = số phiếu, vong2 = bill vòng 2 trở lên (bán thêm), chua_thu = phiếu còn chưa thu tiền. Điều dưỡng: ban_dv/ban_sp = chốt bán, khong_chot = tư vấn bán không chốt.',
      hom_nay: tvKy(hn, hn), hom_qua: tvKy(congNgay(hn, -1), congNgay(hn, -1)), tuan_nay: tvKy(dauTuan, hn), thang_nay: tvKy(th + '-01', hn)},
    kpi_thang: {muc_tieu_doanh_thu: kp.muc_tieu?.doanh_thu || 0, tele: dsKp(kp).filter(x => x.ds).map(x => ({ten: x.ten, team: x.team, kpi_doanh_thu: x.ds, kpi_khach: x.khach}))}};
  const model = g.model || 'gemini-2.5-flash';
  const r = await gemFetch(`/v1beta/models/${model}:generateContent`, {method: 'POST', cho: 60e3, headers: {'content-type': 'application/json'}, body: JSON.stringify({
    systemInstruction: {parts: [{text: 'Bạn là bot báo cáo của phòng telesale phòng khám. Trả lời tiếng Việt, ngắn gọn (tối đa 12 dòng), văn bản thuần không markdown, không dùng ký tự gạch dài. Chỉ dùng số trong DỮ LIỆU, không bịa; thiếu số thì nói không có. Tiền ghi dạng 12,5tr hoặc 1,2 tỉ. Chuyển đổi = khách đến / SĐT. Số hôm nay chưa trọn ngày. Không bàn chuyện ngoài báo cáo. Phần ky.*.tele là doanh thu theo TELE (người gọi điện hẹn khách), KHÔNG phải tư vấn. Hỏi về tư vấn hoặc điều dưỡng thì chỉ dùng tu_van_dieu_duong, đánh giá theo doanh thu trước, rồi số khách, số bill, bán thêm vòng 2 và tiền còn phải thu (nếu phieu_chua_dong_bo_tien > 0 thì nói doanh thu có thể còn thiếu); khách qua lễ tân mà tư vấn chưa nhận nhiều thì nêu ra. Đánh giá tốt/yếu phải dựa số liệu, nêu tên cụ thể, lời lẽ tôn trọng.'}]},
    contents: [{role: 'user', parts: [{text: 'DỮ LIỆU:\n' + JSON.stringify(du) + '\n\nCÂU HỎI: ' + cau}]}], generationConfig: {temperature: 0.2, maxOutputTokens: 1200}})}, g.key);
  const j = await r.json(); return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').replace(/\u2014/g, '-').trim().slice(0, 3500) || 'AI không trả lời được, hỏi lại theo mẫu "@bot tháng này".';
}
// "@bot tra khách <mã KH | SĐT | họ tên>": trả hành trình theo mã (không tên, không SĐT trong nhóm) + nút "Mở hồ sơ"
// mở Mini App trên điện thoại chủ (đã duyệt), giải mã ngay trên máy. Chủ 27/12.
const TRA_KH_RE = /^\s*(?:tra(?:\s*c[uứ]u)?|t[iì]m)(?:\s+(?:th[oô]ng\s*tin|h[oồ]\s*s[oơ]))?(?:\s+(?:kh[aá]ch(?:\s*h[aà]ng)?|kh(?=\s)))?\s*[:\-]?\s*/i;
const TEN_BUOC_BOT = {tele: 'Tele bàn giao', ctv: 'CTV bàn giao', cskh: 'CSKH bàn giao', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng', ketoan: 'Kế toán'};
function traKhachMa(raw) {
  const ma = new Set();
  const sdt = chuanSdt(raw);
  if (/^[\d\s.+()-]+$/.test(raw) && sdt.length >= 9) for (const r of q('SELECT ma_kh FROM sdt_khach WHERE sdt_tra=?', hmac('sdt:' + sdt))) ma.add(chuanMaBg(r.ma_kh));
  const m = chuanMaBg(raw);
  if (/^(KH|CTV)[A-Z]{0,3}\d{2,9}$/.test(m)) ma.add(m);
  const ten = chuanTen(raw);
  if (!ma.size && ten.split(' ').length >= 2) {
    for (const r of q('SELECT DISTINCT ma_kh FROM ten_khach WHERE ten_tra=?', hmac('ten:' + ten))) ma.add(chuanMaBg(r.ma_kh));
    // khách mới qua bàn giao: "mã - tên" đã có sẵn ở mức tin nhóm
    const kt = khoaTen(raw);
    for (const r of q('SELECT bao FROM bg_ht WHERE bao IS NOT NULL AND luc>? ORDER BY luc DESC LIMIT 3000', now() - 120 * 864e5)) {
      const [mm, ...tt] = String(r.bao).split(' - '); if (tt.length && khoaTen(tt.join(' - ')) === kt) ma.add(chuanMaBg(mm));
    }
  }
  return [...ma].slice(0, 5);
}
function traKhachTin(raw) {
  const ds = traKhachMa(raw), mini = tgmDoc()?.username || '';
  if (!ds.length) return {t: `Không thấy khách khớp "${escH(raw.slice(0, 60))}". Tra bằng mã KH (KH12345), SĐT, hoặc đủ họ tên.`, html: true};
  const dong = [], nut = [];
  for (const ma of ds) {
    const mt = hmac('ma:' + ma), ph = q("SELECT buoc,nguoi,ngay,luc,muc,COALESCE(vong,1) vong,COALESCE(khong_chot,0) kc,thu_sau,da_thu_luc,da_thu_k,con_no,co_bill,tien_tong,tien_thu,tien_coc,tien_no,tien_luc FROM bg_phieu WHERE ma_tra=? ORDER BY luc LIMIT 60", mt);
    const ls = q1('SELECT COUNT(*) n FROM records WHERE ma_kh_tra=? AND thay_boi IS NULL', mt)?.n || 0;
    const ht = q1('SELECT xong FROM bg_ht WHERE ma_tra=? ORDER BY luc DESC LIMIT 1', mt);
    dong.push(`🔎 <b>${escH(ma)}</b>${ls ? ` · ${ls} mục lịch sử hồ sơ` : ''}`);
    if (!ph.length) dong.push('<i>Chưa có phiếu bàn giao trong app.</i>');
    let bill = 0, con = 0;
    for (const p of ph.slice(-15)) {
      const gio = new Intl.DateTimeFormat('vi-VN', {timeZone: TZ, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'}).format(p.luc);
      let x = `• ${gio} ${TEN_BUOC_BOT[p.buoc] || p.buoc}${p.buoc === 'dv' && p.vong > 1 ? ' vòng ' + p.vong : ''}${p.buoc === 'dd' && MUC_DD[p.muc] ? ' (' + MUC_DD[p.muc] + ')' : ''}: ${escH(p.nguoi || '')}`;
      if ((p.buoc === 'dv' || p.buoc === 'dd') && !p.kc && p.tien_luc) {
        const c = tienCon(p); bill += p.tien_tong || 0; con += c;
        x += ` · bill ${trTien(p.tien_tong)}${c > 0 ? ` · <b>còn thu ${trTien(c)}</b>` : ''}`;
      } else if (p.kc) x += ' · không chốt';
      dong.push(x);
    }
    if (bill) dong.push(`Tổng bill ${trTien(bill)}${con ? ` · còn phải thu <b>${trTien(con)}</b>` : ' · đã thu đủ'}`);
    if (ht) dong.push(ht.xong ? '📁 Hồ sơ đã đóng' : '📁 Hồ sơ còn thiếu, chưa đóng');
    dong.push('');
    if (mini) nut.push([{text: 'Mở hồ sơ ' + ma, url: `https://t.me/${mini}?startapp=${encodeURIComponent(ma)}`}]);
  }
  dong.push(mini ? '<i>Bấm "Mở hồ sơ" để xem tên, SĐT, ảnh, ghi chú (chỉ máy đã được chủ duyệt mở được).</i>' : '<i>Chưa bật Mini App nên chưa có nút mở hồ sơ.</i>');
  return {t: dong.join('\n').trim(), html: true, nut: nut.length ? {inline_keyboard: nut} : null};
}
async function hoiXuLy(cau, ai0, thu = false) {
  const k = kHoi(cau);
  if (/^(tra( cuu)?|tim)( (thong tin|ho so))? (khach( hang)?|kh) \S/.test(k) || /^tra( cuu)? (kh|ctv)\s*[a-z]{0,3}\d{3,}/.test(k)) return traKhachTin(cau.replace(TRA_KH_RE, '').trim());
  if (!k || /^(help|huong dan|hd|\?|menu|lenh)$/.test(k)) return {t: HOI_HD, html: true};
  const kp = kpiThang(ngayVN().slice(0, 7)), ky = hoiKy(cau), ai = hoiAi(cau, ai0, kp);
  if (ai.loi) return {t: escH(ai.loi), html: true};
  // câu có kỳ / người / team: trả số ngay; câu so sánh, hỏi "ai/tại sao" hoặc không rõ kỳ thì nhờ AI
  const tuDo = /\b(so sanh|so voi|tai sao|vi sao|ai dang|ai cao|ai thap|ai tot|ai kem|nao tot|nao kem|nao yeu|yeu kem|yeu|kem|gioi|hieu qua|nen|danh gia|nhan xet|xu huong|du bao|con thieu|tu van|dieu duong)\b/.test(k) || (!ky && !ai.team && !ai.nguoi);
  // hỏi về tư vấn / điều dưỡng: không trả bảng tele (chủ 27/12, bot trả nhầm bảng tele)
  const bp = /\bdieu duong\b/.test(k) ? 'dd' : /\btu van\b/.test(k) ? 'dv' : '';
  if (bp && !/\b(tai sao|vi sao|so sanh|so voi|ai|nao|tot|kem|yeu|gioi|hieu qua|danh gia|nhan xet|nen)\b/.test(k)) return {t: tvTin(ky || {tu: ngayVN(), den: ngayVN(), ten: 'hôm nay'}, bp === 'dd'), html: true};
  if (!tuDo) { const kk = ky || {tu: ngayVN(), den: ngayVN(), ten: 'hôm nay'}; return {t: hoiTin(kk, ai, kpiThang(kk.tu.slice(0, 7))), html: true}; }
  if (thu) return {t: '[sẽ hỏi AI]', html: false};
  const ngay = ngayVN(), kL = ai0 + ':' + ngay, n = hoiLuot.get(kL) || 0;
  if (n >= HOI_AI_NGAY) return {t: `Hôm nay bạn đã hỏi AI ${HOI_AI_NGAY} lượt. Vẫn hỏi số được theo mẫu "@bot tháng này".`, html: false};
  hoiLuot.set(kL, n + 1); for (const x of hoiLuot.keys()) if (!x.endsWith(ngay)) hoiLuot.delete(x);
  return {t: await hoiAiTraLoi(cau, kp), html: false, ai: true};
}
function hoiNhan(msg, goi) {
  const chat = String(msg.chat?.id || ''); if (!hoiNhom().includes(chat)) return false;
  (async () => {
    const text = msg.text || msg.caption || ''; if (!text) return;
    hoiToi ||= await goi('getMe');
    const ten = '@' + (hoiToi.username || '').toLowerCase();
    const goiBot = text.toLowerCase().includes(ten) || msg.reply_to_message?.from?.id === hoiToi.id;
    if (!goiBot) return;
    const ai0 = String(msg.from?.id || ''); const cuoi = hoiCuoi.get(ai0) || 0; if (Date.now() - cuoi < 3000) return; hoiCuoi.set(ai0, Date.now());
    const cau = text.replace(new RegExp(ten.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '').trim();
    const tra = (t, html = true, nut = null) => goi('sendMessage', {chat_id: msg.chat.id, text: t, reply_to_message_id: msg.message_id, allow_sending_without_reply: true, ...(html ? {parse_mode: 'HTML'} : {}), ...(nut ? {reply_markup: nut} : {})});
    try { const x = await hoiXuLy(cau, ai0); await tra(x.t, x.html, x.nut); console.log('[hoi]', x.ai ? 'AI' : 'số', chat, JSON.stringify(cau.slice(0, 120)), '->', String(x.t).replace(/<[^>]+>/g, '').replace(/\n/g, ' | ').slice(0, 300));
    } catch (e) { console.log('[hoi] lỗi', e.message); try { await tra('Bot lỗi khi lấy số: ' + escH(e.message).slice(0, 200)); } catch {} }
  })();
  return true;
}
R('GET', '/api/bao-cao', ({req, url}) => {
  XEM(req);
  const {tu, den} = khoangNgay(url);
  if (Date.parse(den) - Date.parse(tu) > 370 * 86400e3 || den < tu) throw new Loi(400, 'Khoảng ngày tối đa 1 năm');
  const so = Math.round((Date.parse(den) - Date.parse(tu)) / 86400e3) + 1;
  const ky = bcKy(tu, den), truoc = bcKy(congNgay(tu, -so), congNgay(tu, -1));
  return {tu, den, ...ky, truoc: {tu: congNgay(tu, -so), den: congNgay(tu, -1), tong: truoc.tong}, nguon_tt: bcNguonTt()};
});
function bcNguonTt() {
  const m = metaDoc(), c = docJson(CRM_FILE);
  return {meta: m?.ma.length ? {dong_bo: m.dong_bo || null, loi: m.loi ? 'lỗi đồng bộ' : ''} : null, crm: c?.access ? {dong_bo: c.dong_bo || null, loi: c.loi ? 'lỗi đồng bộ' : ''} : null};
}

// ----- KPI tháng (giống tab KPI_thang + Cai_dat của file TỔNG). Chủ sửa trong app -----
db.exec('CREATE TABLE IF NOT EXISTS bc_kpi(thang TEXT PRIMARY KEY, json TEXT NOT NULL, luc INTEGER, nguoi TEXT)');
try { db.exec('ALTER TABLE users ADD COLUMN team TEXT'); } catch {}
const KPI_MAC_DINH = {he_so: 1.25, cp_dat: 0.35, cp_cat: 0.5, cd_kpi: 0.18, gia: {'Trĩ': 1e6, 'Cô bé': 1.6e6},
  muc_tieu: {sdt: 1500, khach: 270, doanh_thu: 5000800000, bill: 21e6},
  tele: [['Đào Thị Thơm', 'Thơm', 670e6, 235, 42], ['Đoàn Thị Tâm', 'Thơm', 600e6, 210, 38], ['Hoàng Thị Hậu', 'Thơm', 500e6, 175, 32],
    ['Nguyễn Thị Huệ', 'Thơm', 510e6, 179, 32], ['Nguyễn Vân Anh', 'Thơm', 400e6, 140, 25], ['Hoàng Thị Ngọc Anh', 'Thơm', 450e6, 158, 28],
    ['Bùi Thị Hải', 'Thơm', 610e6, 214, 39], ['Trần Hồng Nhung', 'Thơm', 320e6, 112, 20], ['Nguyễn Thị Thanh Hải', 'Thơm', 390e6, 137, 25],
    ['Trần Thị Thu Huyền', 'Thơm', 320e6, 112, 20], ['Nguyễn Duy Long', 'Thơm', 0, 0, 0], ['Phạm Thị Thương', 'Thơm', 0, 0, 0],
    ['Hoàng Thị Thuỳ Dung', 'Thơm', 0, 0, 0], ['Mai Thuỳ Khanh', 'Thơm', 0, 0, 0], ['Lê Thị Quỳnh Chi', 'Thơm', 0, 0, 0], ['Nguyễn Thuý Hương', 'Thơm', 0, 0, 0],
    ['Nguyễn Thị Nguyệt', 'Thơm', 0, 0, 0], ['Nguyễn Thị Lê', 'Thơm', 0, 0, 0], ['Hoàng Thị Nga', 'Thơm', 0, 0, 0], ['Hoàng Thu Thương', 'Thơm', 0, 0, 0], ['Đỗ Khánh Linh', 'Thơm', 0, 0, 0]]
    .map(([ten, team, ds, sdt, khach]) => ({ten, dv: 'Trĩ', team, ds, sdt, khach}))};
const thangHop = th => /^20\d\d-(0[1-9]|1[0-2])$/.test(String(th || ''));
function kpiThang(th) {
  const r = q1('SELECT json FROM bc_kpi WHERE thang=?', th);
  if (r) return {...JSON.parse(r.json), luu: true};
  const truoc = q1('SELECT json FROM bc_kpi WHERE thang<? ORDER BY thang DESC LIMIT 1', th);
  return {...(truoc ? JSON.parse(truoc.json) : KPI_MAC_DINH), luu: false};
}
const soDuong = (v, max = 1e13) => { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > max) throw new Loi(400, 'Số không hợp lệ'); return n; };
function kiemKpi(k) {
  const o = {he_so: soDuong(k.he_so ?? 1.25, 5) || 1, cp_dat: soDuong(k.cp_dat ?? 0.35, 5), cp_cat: soDuong(k.cp_cat ?? 0.5, 5), cd_kpi: soDuong(k.cd_kpi ?? 0.18, 1),
    gia: {}, muc_tieu: {}, tele: []};
  for (const [d, v] of Object.entries(k.gia || {}).slice(0, 10)) if (str(d, 30)) o.gia[str(d, 30)] = soDuong(v);
  for (const f of ['sdt', 'khach', 'doanh_thu', 'bill']) o.muc_tieu[f] = soDuong(k.muc_tieu?.[f] || 0);
  for (const t of (Array.isArray(k.tele) ? k.tele : []).slice(0, 80)) {
    const ten = str(t.ten, 60); if (!ten) continue;
    o.tele.push({ten, dv: str(t.dv, 30) || 'Trĩ', team: str(t.team, 30) || '', ds: soDuong(t.ds || 0), sdt: soDuong(t.sdt || 0, 1e6), khach: soDuong(t.khach || 0, 1e6)});
  }
  return o;
}
R('GET', '/api/chu/bc-kpi', ({req, url}) => {
  CHU(req); const th = url.searchParams.get('thang'); if (!thangHop(th)) throw new Loi(400, 'Tháng dạng YYYY-MM');
  return {thang: th, kpi: kpiThang(th)};
});
R('POST', '/api/chu/bc-kpi', ({req, body}) => {
  CHU(req); if (!thangHop(body.thang)) throw new Loi(400, 'Tháng dạng YYYY-MM');
  const k = kiemKpi(body.kpi || {});
  run('INSERT INTO bc_kpi(thang,json,luc,nguoi) VALUES(?,?,?,?) ON CONFLICT(thang) DO UPDATE SET json=excluded.json, luc=excluded.luc, nguoi=excluded.nguoi', body.thang, JSON.stringify(k), now(), 'chu');
  audit(req, null, 'luu_kpi_bc', body.thang + ' ' + k.tele.length + ' tele');
  return {ok: true};
});

// ----- Báo cáo tháng: bố cục như tab BC của file TỔNG -----
const danhGiaDt = (ds, p) => !ds ? 'Không có KPI' : p === null ? 'Chưa có số' : p >= 1 ? 'Đạt' : 'Chậm tiến độ';
const danhGiaCd = (sdt, cd, kpi) => !sdt ? 'Chưa có số' : cd >= kpi ? 'Đạt' : cd >= kpi * 2 / 3 ? 'Sát KPI' : 'Thấp';
const danhGiaCp = (dt, tl, k) => !dt ? 'Chưa có số' : tl <= k.cp_dat ? 'Đạt' : tl <= k.cp_cat ? 'Cần theo dõi' : 'Cắt ads';
const chiaS = (a, b) => b ? a / b : null;
// chủ 29/12: cách tính "tất cả khoản" cho CEO = phiếu thu kế toán (dịch vụ, phí khám, cọc...) + sản phẩm điều dưỡng bán.
// Sản phẩm của khách tele bàn giao tính cho tele đó (dịch vụ theo KPI của tele), khách mua lẻ vào dòng riêng.
function spVaoApp(app, tu, den, k) {
  const ds = q(`SELECT tien_tong t, cha_id c FROM bg_phieu WHERE buoc='dd' AND muc='san_pham' AND COALESCE(khong_chot,0)=0 AND ngay BETWEEN ? AND ?`, tu, den);
  for (const x of ds) {
    const tien = x.t || 0; if (!tien) continue;
    let goc = x.c ? q1('SELECT id,buoc,nguoi,cha_id FROM bg_phieu WHERE id=?', x.c) : null;
    for (let i = 0; i < 3 && goc?.cha_id; i++) goc = q1('SELECT id,buoc,nguoi,cha_id FROM bg_phieu WHERE id=?', goc.cha_id);
    const ten = goc?.buoc === 'tele' && goc.nguoi ? goc.nguoi : null;
    const kp = ten ? (k.tele || []).find(t => cungNguoi(khoaTen(t.ten), khoaTen(ten))) : null;
    const d = ten ? (kp?.dv ? chuanDv(kp.dv) : 'Trĩ') : 'Sản phẩm bán lẻ';
    const o = app.dv[d] ||= {dt: 0, kh: new Set()}; o.dt += tien; app.tong.dt += tien;
    if (ten) {
      let y = app.tele.find(t => cungNguoi(khoaTen(t.ten), khoaTen(ten)));
      if (!y) app.tele.push(y = {ten, dt: 0, kh: new Set(), dv: {}});
      y.dt += tien; y.dv[d] = (y.dv[d] || 0) + tien;
    }
  }
  return app;
}
function bcThang(th, team, coSp = false) {
  const [y, mm] = th.split('-').map(Number), tu = th + '-01', cuoi = new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10), homNay = ngayVN();
  if (tu > homNay) throw new Loi(400, 'Tháng này chưa tới');
  const den = cuoi < homNay ? cuoi : homNay, soNgay = +cuoi.slice(8), qua = +den.slice(8), tiLe = qua / soNgay, conNgay = den === cuoi && cuoi < homNay ? 0 : soNgay - qua + 1;
  const k = kpiThang(th), m = metaDoc() || {}, c = docJson(CRM_FILE) || {};
  // chi phí QC theo nhóm TK (tiền báo cáo = tiền Meta x hệ số)
  const tkTen = new Map((m.tk || []).map(t => [t.id, t])), cp = {}, cpMeta = {};
  for (const r of q('SELECT tk_id, SUM(chi_phi) cp FROM bc_ads WHERE ngay BETWEEN ? AND ? GROUP BY tk_id', tu, den)) {
    const t = tkTen.get(r.tk_id); if (!t || t.bo) continue;
    const n = t.nhom || 'Chưa gán nhóm'; cp[n] = (cp[n] || 0) + r.cp * k.he_so; cpMeta[n] = (cpMeta[n] || 0) + r.cp;
  }
  // SĐT trực page theo dịch vụ (cơ sở CRM -> dịch vụ)
  const coSo = c.co_so || [230], nhomCs = {...CS_DV, ...(c.nhom_cs || {})}, sdtPage = {};
  for (const r of q(`SELECT co_so, SUM(so) n FROM bc_crm WHERE nhom='tong' AND ngay BETWEEN ? AND ? AND co_so IN (${coSo.map(() => '?').join(',')}) GROUP BY co_so`, tu, den, ...coSo))
    sdtPage[nhomCs[r.co_so] || 'Khác'] = (sdtPage[nhomCs[r.co_so] || 'Khác'] || 0) + r.n;
  const gia = {};
  for (const d of new Set([...Object.keys(cp), ...Object.keys(sdtPage)])) gia[d] = chiaS(cp[d] || 0, sdtPage[d] || 0);
  // dòng tele: KPI + SĐT CRM + doanh thu, khách app
  const tele = [];
  const tim = ten => { const kk = khoaTen(ten); return tele.find(x => cungNguoi(x.k, kk)); };
  const moi = (ten, dv = '', team = '') => { const o = {k: khoaTen(ten), ten, dv, team, sdt: 0, khach: 0, dt: 0, dt_dv: {}, kpi: null}; tele.push(o); return o; };
  for (const t of k.tele || []) (tim(t.ten) || moi(t.ten, t.dv, t.team)).kpi = t;
  for (const r of q("SELECT nhan, SUM(so) n FROM bc_crm WHERE co_so=0 AND nhom='tele' AND khoa<>'' AND ngay BETWEEN ? AND ? GROUP BY nhan", tu, den)) (tim(r.nhan) || moi(r.nhan)).sdt += r.n;
  const app = appTheoTele(tu, den); if (coSp) spVaoApp(app, tu, den, k);
  for (const a of app.tele) { const o = tim(a.ten) || moi(a.ten); o.khach += a.kh.size; o.dt += a.dt; for (const [d, v] of Object.entries(a.dv)) o.dt_dv[d] = (o.dt_dv[d] || 0) + v; }
  const dong = tele.map(o => {
    const dv = o.kpi?.dv || Object.entries(o.dt_dv).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Trĩ';
    const g = gia[dv] ?? null, cpPb = g === null ? null : o.sdt * g, cd = chiaS(o.khach, o.sdt), ds = o.kpi?.ds || 0;
    const pDt = ds ? o.dt / (ds * tiLe) : null, pSdt = o.kpi?.sdt ? o.sdt / (o.kpi.sdt * tiLe) : null, tl = cpPb === null ? null : chiaS(cpPb, o.dt);
    return {ten: o.kpi?.ten || o.ten, dv, team: o.kpi?.team || '', co_kpi: !!o.kpi, sdt: o.sdt, gia: g, cp: cpPb, khach: o.khach, cd, dt: o.dt, p_dt: pDt, p_sdt: pSdt, cp_dt: tl,
      dg_dt: danhGiaDt(ds, pDt), dg_cd: danhGiaCd(o.sdt, cd, k.cd_kpi), dg_cp: danhGiaCp(o.dt, tl ?? 0, k),
      kpi_ds: ds, kpi_sdt: o.kpi?.sdt || 0, kpi_khach: o.kpi?.khach || 0};
  }).filter(d => d.sdt || d.dt || d.khach || d.kpi_ds || d.co_kpi);
  dong.sort((a, b) => (b.dt - a.dt) || (b.sdt - a.sdt));
  const xem = team ? dong.filter(d => khoaTeam(d.team) === khoaTeam(team)) : dong;
  // KPI tháng trừ dần
  const cong = (ds, f) => ds.reduce((a, d) => a + (d[f] || 0), 0);
  const tongCp = Object.values(cp).reduce((a, b) => a + b, 0), tongSdt = Object.values(sdtPage).reduce((a, b) => a + b, 0);
  const mt = team ? {sdt: cong(xem, 'kpi_sdt'), khach: cong(xem, 'kpi_khach'), doanh_thu: cong(xem, 'kpi_ds'), bill: k.muc_tieu?.bill || 0} : k.muc_tieu || {};
  const dat = team ? {sdt: cong(xem, 'sdt'), khach: cong(xem, 'khach'), doanh_thu: cong(xem, 'dt'), cp: cong(xem, 'cp')}
    : {sdt: tongSdt, khach: app.tong.kh.size, doanh_thu: app.tong.dt, cp: tongCp};
  const dongKpi = (ten, muc, so, nguoc) => ({ten, muc, dat: so, con: muc ? muc - so : null, p: chiaS(so, muc), can_ngay: muc && conNgay && !nguoc ? Math.max(0, Math.ceil((muc - so) / conNgay)) : null,
    luy_ke: muc ? Math.round(muc * tiLe) : null, p_luy_ke: muc ? chiaS(so, muc * tiLe) : null, nguoc: !!nguoc});
  const kpi = [dongKpi('SĐT', mt.sdt || 0, dat.sdt), dongKpi('Khách đến', mt.khach || 0, dat.khach), dongKpi('Doanh thu', mt.doanh_thu || 0, dat.doanh_thu),
    dongKpi(`CP QC (trần ${Math.round(k.cp_dat * 100)}% doanh số)`, Math.round((mt.doanh_thu || 0) * k.cp_dat), dat.cp, true),
    {...dongKpi('Đầu bill TB', mt.bill || 0, Math.round(chiaS(dat.doanh_thu, dat.khach) || 0)), can_ngay: null, luy_ke: null, p_luy_ke: null}];
  // theo dịch vụ (mục 1 + mục 3)
  const dsDv = [...new Set([...Object.keys(cp), ...Object.keys(sdtPage), ...dong.map(d => d.dv), ...(coSp ? Object.keys(app.dv) : [])])].sort((a, b) => (cp[b] || 0) - (cp[a] || 0));
  const dv = dsDv.map(d => {
    const r = dong.filter(x => x.dv === d), dt = app.dv[d]?.dt || 0, kh = app.dv[d]?.kh.size || 0, sdtTele = cong(r, 'sdt');
    return {dv: d, cp: cp[d] || 0, cp_meta: cpMeta[d] || 0, sdt: sdtPage[d] || 0, gia: gia[d] ?? null, gia_kh: k.gia?.[d] || null, sdt_tele: sdtTele, chua_chia: (sdtPage[d] || 0) - sdtTele,
      khach: kh, cd: chiaS(kh, sdtPage[d] || 0), dt, cp_dt: chiaS(cp[d] || 0, dt)};
  });
  const tongDv = {dv: 'Tổng', cp: tongCp, cp_meta: Object.values(cpMeta).reduce((a, b) => a + b, 0), sdt: tongSdt, gia: chiaS(tongCp, tongSdt), gia_kh: null,
    sdt_tele: cong(dong, 'sdt'), chua_chia: tongSdt - cong(dong, 'sdt'), khach: app.tong.kh.size, cd: chiaS(app.tong.kh.size, tongSdt), dt: app.tong.dt, cp_dt: chiaS(tongCp, app.tong.dt)};
  for (const x of [...dv, tongDv]) x.dg = danhGiaCp(x.dt, x.cp_dt ?? 0, k);
  // theo team
  const teams = [...new Set(xem.map(d => d.team || '(chưa có team)'))].map(tm => {
    const r = xem.filter(d => (d.team || '(chưa có team)') === tm), sdt = cong(r, 'sdt'), kh = cong(r, 'khach'), dt = cong(r, 'dt'), cpT = cong(r, 'cp');
    return {team: tm, so_nguoi: r.length, sdt, khach: kh, cd: chiaS(kh, sdt), dt, kpi_ds: cong(r, 'kpi_ds'), p_dt: chiaS(dt, cong(r, 'kpi_ds') * tiLe), cp: cpT, cp_dt: chiaS(cpT, dt), dg: danhGiaCp(dt, chiaS(cpT, dt) ?? 0, k)};
  }).sort((a, b) => b.dt - a.dt);
  const tkChuaNhom = (m.tk || []).filter(t => !t.bo && !t.nhom).length;
  return {thang: th, tu, den, so_ngay: soNgay, ngay_qua: qua, con_ngay: conNgay, team: team || null, kpi_luu: k.luu,
    cai_dat: {he_so: k.he_so, cp_dat: k.cp_dat, cp_cat: k.cp_cat, cd_kpi: k.cd_kpi},
    kpi, tele: xem, teams, dv: team ? null : [...dv, tongDv], tk_chua_nhom: team ? 0 : tkChuaNhom, nguon_tt: bcNguonTt()};
}
const XEM_BC = req => canDangNhap(req, {roles: ['chu', 'quanly', 'lead']});
// Lead tele dùng link form: xem báo cáo tháng của team mình (không có bảng dịch vụ / chi phí từng TK)
R('GET', '/api/bg/:token/bao-cao', ({req, params, url}) => {
  const l = bgLink(params.token, req);
  if (l.vai !== 'tele' || !l.lead || !l.team) throw new Loi(403, 'Link này không xem được báo cáo');
  const th = url.searchParams.get('thang') || ngayVN().slice(0, 7);
  if (!thangHop(th)) throw new Loi(400, 'Tháng dạng YYYY-MM');
  return bcThang(th, l.team);
});
R('GET', '/api/bao-cao/thang', ({req, url}) => {
  const p = XEM_BC(req);
  const th = url.searchParams.get('thang') || ngayVN().slice(0, 7);
  if (!thangHop(th)) throw new Loi(400, 'Tháng dạng YYYY-MM');
  const team = p.u.role === 'lead' ? (q1('SELECT team FROM users WHERE id=?', p.u.id)?.team || null) : null;
  return bcThang(th, team);
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const chuKy = +(ENV.BC_CHU_KY_MS || 30 * 60e3);
  setInterval(() => { metaDongBo().catch(e => console.error('[meta]', e.message)); }, chuKy).unref();
  setInterval(() => { crmDongBo().catch(e => console.error('[crm]', e.message)); }, 2 * chuKy).unref();
  setTimeout(() => { metaDongBo().catch(() => {}); crmDongBo().catch(() => {}); }, 20e3).unref();
}

// ---- Tổng đài gửi webhook (chủ 27/12): link bí mật chủ tạo trong Cài đặt. Chưa biết định dạng nên lưu bản che SĐT để đọc cấu trúc. ----
db.exec('CREATE TABLE IF NOT EXISTS td_hook(id INTEGER PRIMARY KEY, luc INTEGER NOT NULL, ip TEXT, loai TEXT, mau TEXT)');
// che mọi dãy giống SĐT (9-12 số, có thể +84), chỉ giữ 3 số cuối
const cheSo = t => String(t).replace(/(\+?84|0)?[\s.]?\d(?:[\s.]?\d){7,11}/g, m => { const d = m.replace(/\D/g, ''); return d.length >= 9 && d.length <= 13 ? '***' + d.slice(-3) : m; });
const tdDem = {phut: 0, n: 0};
async function tdHook(req, res, url) {
  const bi = decodeURIComponent(url.pathname.slice('/api/hook/td/'.length));
  const dung = keyGet('td_hook');
  const tl = (c, t) => { res.writeHead(c, {'content-type': 'application/json; charset=utf-8'}); res.end(JSON.stringify(t)); };
  if (!dung || bi.length !== dung.length || !crypto.timingSafeEqual(Buffer.from(bi), Buffer.from(dung))) return tl(404, {loi: 'Không có API này'});
  const ph = Math.floor(Date.now() / 60e3); if (tdDem.phut !== ph) { tdDem.phut = ph; tdDem.n = 0; }
  if (++tdDem.n > 600) return tl(429, {loi: 'Gửi quá nhiều'});
  let raw = '';
  if (req.method === 'POST' || req.method === 'PUT') raw = await new Promise((ok, fail) => { let n = 0; const p = []; req.on('data', c => { n += c.length; if (n > 256e3) { req.destroy(); fail(new Error('lớn')); } else p.push(c); }); req.on('end', () => ok(Buffer.concat(p).toString('utf8'))); req.on('error', fail); }).catch(() => null);
  if (raw === null) return tl(413, {loi: 'Dữ liệu quá lớn'});
  let obj = null; try { obj = raw ? JSON.parse(raw) : null; } catch { obj = Object.fromEntries(new URLSearchParams(raw)); }
  const qs = Object.fromEntries(url.searchParams);
  const goi = {method: req.method, kieu: String(req.headers['content-type'] || '').slice(0, 80), query: Object.keys(qs).length ? qs : undefined, body: obj ?? (raw || undefined)};
  const tim = o => o && typeof o === 'object' ? (o.event || o.type || o.Event || o.call_status || o.status || o.callstatus || o.disposition || null) : null;
  const loai = String(tim(obj) || tim(qs) || '').slice(0, 40) || null;
  run('INSERT INTO td_hook(luc,ip,loai,mau) VALUES(?,?,?,?)', now(), String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 60), loai, cheSo(JSON.stringify(goi)).slice(0, 20000));
  run('DELETE FROM td_hook WHERE luc<? OR id<=(SELECT MAX(id)-500 FROM td_hook)', now() - 14 * 864e5);
  if (obj && typeof obj === 'object') tdXepCham(obj).catch(e => console.log('[td-cham]', e.message));
  return tl(200, {ok: true});
}
R('GET', '/api/chu/tong-dai', ({req}) => {
  CHU(req); const bi = keyGet('td_hook');
  const d = q1('SELECT COUNT(*) n, MAX(luc) cuoi FROM td_hook');
  return {link: bi ? `https://${req.headers.host || 'hs.byetri.vn'}/api/hook/td/${bi}` : null, nhan: d.n, cuoi: d.cuoi,
    mau: q('SELECT luc,ip,loai,mau FROM td_hook ORDER BY id DESC LIMIT 5')};
});
R('POST', '/api/chu/tong-dai', ({req}) => {
  const p = CHU(req);
  keySet('td_hook', crypto.randomBytes(24).toString('base64url'));
  audit(req, p.u.id, 'td_hook_doi', '');
  return {ok: true};
});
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
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  // Mini App: Telegram bản web nhúng trang trong khung; app chính vẫn cấm nhúng
  const choTg = /^\/(tg$|bg\/|$)/.test(String(req.url || '').split('?')[0].slice(0, 200)) && !String(req.url).startsWith('/api/');
  res.setHeader('Content-Security-Policy', choTg ? CSP.replace("frame-ancestors 'none'", "frame-ancestors 'self' https://web.telegram.org") : CSP);
  if (!choTg) res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(self), camera=(self)');
  if (COOKIE_SECURE) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  let url; try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
  if (!url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return tinh(req, res, url.pathname);
  }
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, obj) => { res.writeHead(code, {'content-type': 'application/json; charset=utf-8'}); res.end(JSON.stringify(obj)); };
  if (url.pathname.startsWith('/api/hook/td/')) return tdHook(req, res, url).catch(e => { console.error('[td]', e.message); send(500, {loi: 'Lỗi máy chủ'}); });
  try {
    const isJavis = url.pathname.startsWith('/api/javis/') || url.pathname === '/api/sheet/day';
    if (req.method === 'POST' && !isJavis && req.headers['x-hoso'] !== '1') throw new Loi(403, 'Thiếu header chống giả mạo');
    if (req.method !== 'GET' && url.pathname !== '/api/auth/logout' && !url.pathname.startsWith('/api/tg/') && /(?:^|;\s*)hs=/.test(req.headers.cookie || '') && docPhien(req)?.s.tg_tra)
      throw new Loi(403, 'Đang tra cứu từ Telegram: chỉ xem, không sửa được. Muốn sửa thì mở app trên máy chính.');
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(url.pathname);
      if (!m) continue;
      const body = req.method === 'POST' ? await docBody(req, url.pathname === '/api/chu/giay-to' ? 400e6 : url.pathname === '/api/phieu' ? 25e6 : url.pathname === '/api/chu/chia-se' ? 160e6 : url.pathname === '/api/thuchi/nhap' ? 60e6 : url.pathname === '/api/ns/nhap' ? 20e6 : url.pathname === '/api/ns/giay-tep' ? 70e6 : url.pathname === '/api/ns/giay' ? 42e6 : url.pathname.startsWith('/api/ns/bh/') ? 42e6 : url.pathname === '/api/hc' || url.pathname === '/api/td' ? 42e6 : url.pathname === '/api/thong-bao-tong' ? 60e6 : (/^\/api\/(kho\/nhap-hd(\/\d+\/bill)?|kho\/vt\/\d+\/anh|dx\/[A-Za-z0-9_-]+(\/chung-tu)?|dx-ql\/xu-ly|bg\/[A-Za-z0-9_-]+\/dx(\/chung-tu)?|bg\/[A-Za-z0-9_-]+\/cv\/(giao|bc|them-tep))$/.test(url.pathname)) ? 60e6 : (/^\/api\/bg\/[A-Za-z0-9_-]+(\/da-thu|\/ky)?$/.test(url.pathname) || url.pathname === '/api/bg-ql/ky-chuyen') ? 500e6 : (isJavis ? 5e6 : 1e6)) : {};
      const kq = await r.fn({req, res, body, url, params: m.groups || {}});
      if (kq === DA_GUI) { cbSauRequest(req, url.pathname, res.statusCode); return; }
      cbSauRequest(req, url.pathname, 200);
      return send(200, kq);
    }
    throw new Loi(404, 'Không có API này');
  } catch (e) {
    if (!(e instanceof Loi)) console.error(e);
    if (e instanceof Loi && e.code === 403) cbSauRequest(req, url.pathname, 403);
    send(e instanceof Loi ? e.code : 500, {loi: e instanceof Loi ? e.message : 'Lỗi máy chủ'});
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, HOST, () => console.log(`[hoso] chạy tại http://${HOST}:${PORT} (dữ liệu: ${DATA_DIR})`));
  setInterval(() => { try { bgBaoCuoiNgay(); } catch (e) { console.error('[bg]', e.message); } }, 600e3).unref();
  if (!ENV.KHONG_BOT_CEO) ceoBotChay();
  const NHOM = String(ENV.NHOM_ANH || '').split(',').map(x => x.trim()).filter(Boolean);
  if (ENV.TELEGRAM_BOT_TOKEN && NHOM.length) {
    const bot = chayBot({token: ENV.TELEGRAM_BOT_TOKEN, nhom: [...new Set([...NHOM, ...NHOM_THU_CHI_GOC, ...NHOM_KHO_NHAP_GOC, ...NHOM_KHO_XUAT_GOC])], chu: ENV.TELEGRAM_CHAT_ID || '', api: ENV.TELEGRAM_API || undefined,
      CHO_CHU: +(ENV.BOT_CHO_CHU_MS || 5 * 60e3), DONG_SAU: +(ENV.BOT_DONG_SAU_MS || 10 * 60e3),
      offsetGet: () => keyGet('tg_offset'), offsetSet: o => keySet('tg_offset', String(o)), bao: baoTelegram,
      // Nhóm có bot nhưng chưa nằm trong NHOM_ANH: chỉ ghi id + tên nhóm (không ghi tin) và báo chủ 1 lần
      hoi: hoiNhan,
      laNhom: (id, ten) => { const k = 'tg_la:' + id; if (keyGet(k) === null) { keySet(k, JSON.stringify({ten, luc: now()})); baoTelegram(`Bot đang ở nhóm "${ten}" (id ${id}) nhưng nhóm này CHƯA nằm trong danh sách bot đọc, tin trong nhóm đang bị bỏ qua. Nhắn Javis để thêm nhóm.`); } },
      suaTin: x => { const id = khoaTg(...x.khoa.split(':')).split(':')[0], lk = loaiNhomKho(id); return lk ? suaKho(x, lk) : NHOM_THU_CHI.includes(id) ? suaThuChi(x) : suaChuThichTg(x); },
      xuLy: async (b, layAnh) => {
        const [chat, msg] = b.khoa.split(':');
        const khoa = khoaTg(chat, msg);
        if (NHOM_THU_CHI.includes(khoa.split(':')[0])) return luuThuChi(b, khoa, layAnh);
        { const lk = loaiNhomKho(khoa.split(':')[0]); if (lk) return luuKho(b, khoa, layAnh, lk); }
        if (q1('SELECT 1 FROM tg_da WHERE khoa=?', khoa)) return;
        // Chú thích không có mã nhưng tên tệp có (vd ghi âm "Kh33737 Vy Hải Ánh 1991.m4a"): lấy tên tệp làm chú thích
        if (!tachMa(String(b.chu_thich || '')).length) {
          const tenMa = b.anh.map(t => typeof t === 'object' ? String(t?.ten || '') : '').map(n => n.replace(/\.[a-z0-9]{2,4}$/i, '').trim()).filter(n => n && tachMa(n).length);
          if (tenMa.length) b.chu_thich = [b.chu_thich, ...tenMa].filter(Boolean).join('\n');
        }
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
        const r = await catGiayTo({khoa, chu_thich: b.chu_thich, luc: b.luc, nguoi_gui: b.from, nguon: b.nguon, cha, chiMa: ghiAm.length > 0}, anh);
        if (r.ghep) await ghepLai();
        if (!r.trung && !r.bo_qua) for (const [tep, maTep] of ghiAm) {
          try { await xepCham(tep, maTep, {ma_kh: r.mas || [], nguon: b.nguon, nguoi_gui_tg: b.from, luc_tg: new Date(b.luc).toISOString(), ten: tep.ten || null, chu_thich: String(b.chu_thich || '').slice(0, 500)}, pubs); }
          catch (e) { console.log('[cham] không xếp được', e.message); }
        }
        // Nhóm: ảnh/tệp không nhận ra khách -> bot trả lời ngay dưới tin nhắc thêm mã (tin cũ quá 6 giờ thì thôi)
        // chủ 28/12: nhóm CTV / Legacy không bao giờ nhận tin nhắc của bot (chỉ báo chốt hoặc fail)
        const loaiNhac = botGoi && !nhomCtv(chat, b.nguon) ? canNhac(b, r, cha) : null;
        if (loaiNhac) {
          try {
            const m = await botGoi('sendMessage', {chat_id: chat, ...tinNhac(b, loaiNhac), reply_parameters: {message_id: +msg, allow_sending_without_reply: true}});
            run('UPDATE giay_to_cho SET nhac=? WHERE khoa=?', `${chat}:${m.message_id}`, khoa); keySet('nhac:' + khoa, `${chat}:${m.message_id}`);
            nhacGhi({bo_phan: String(b.nguon || 'Nhóm Telegram').slice(0, 40), nguoi: b.tenTag || 'Không rõ tên', loai: 'thieu_ma', ma: khoa, noi_dung: `${loaiNhac === 'chu' ? 'tin' : 'ảnh/tệp'} ở nhóm ${b.nguon || ''}`});
          } catch (e) { console.log('[bot] không nhắc được thiếu mã', e.message); }
        }
        if (b.laChu) baoTelegram((r.trung ? 'Tin này đã có trong app.' : r.bo_qua ? 'Tin ngắn, không có tên hay SĐT khách: bỏ qua.'
          : r.ghep ? `Đã lưu vào lịch sử ${r.so_khach} khách.` : 'Đã lưu, chưa nhận ra khách: vào tab Giấy tờ, mục Chờ ghép tay để gắn mã KH.')
          + (ghiAm.length && !r.trung && !r.bo_qua && gemDoc()?.key && gemDoc()?.bat !== false ? ` Đã xếp ${ghiAm.length} ghi âm vào hàng chấm, vài phút sau xem tab Chấm ghi âm.` : ''));
      }});
    botGoi = async (pt, tham) => {
      if (pt === 'sendMessage' || pt === 'editMessageText') tham = damDongDau(tham);
      let kq;
      try { kq = await bot.goi(pt, tham); } catch (e) { if (/^(send|edit|delete)/.test(pt)) ghiBotLog(pt, tham, null, e.message || e); throw e; }
      if (/^(send|edit|delete)/.test(pt)) ghiBotLog(pt, tham, kq);
      if (/^send/.test(pt)) try { for (const m of [kq].flat()) if (m?.message_id) ghiTinBot(tham.chat_id, m.message_id, tham.text || tham.caption); } catch (e) { console.log('[bot] không lưu số hiệu tin', e.message); }
      return kq;
    };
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

// ===== Hoa hồng tự động (chủ 29/12): vị trí tính lương, tham số cơ chế, chỉ số tháng tính tới hôm nay theo phiếu app + kế toán =====
db.exec('CREATE TABLE IF NOT EXISTS ns_hh(khoa TEXT PRIMARY KEY, json TEXT NOT NULL, luc INTEGER, nguoi TEXT)');
const HH_VI_TRI = ['Telesale', 'Lead Tele', 'Trưởng phòng Tele', 'Tư vấn viên', 'Lead tư vấn', 'Upsale', 'Điều dưỡng', 'Lead điều dưỡng', 'CSKH',
  'Bác sĩ full', 'Bác sĩ part', 'Trực page', 'Lễ tân', 'Kế toán', 'HCNS', 'Marketing', 'Tạp vụ', 'Khác'];
// mức theo tab "Tham số cơ chế" file lương chủ điền 29/12 (tỉ lệ ghi dạng số thập phân, 0.02 = 2%)
const HH_TS = {xn_dat: 0.01, xn_khong: 0.005, bs_ca: 30000, bs_xn: 0.15, page_sdt: 10000,
  ldd_tn_cu: 2000000, ldd_tn_moi: 3000000, ldd_sp: 0.003, ldd_moc: '2027-01',
  sp_m1: 0.8, sp_r0: 0.03, sp_m2: 1, sp_r1: 0.05, sp_r2: 0.07,
  tv_min: 0.6, tv_r0: 0.01, tv_m1: 0.81, tv_r1: 0.015, tv_m2: 0.91, tv_r2: 0.018, tv_m3: 1, tv_r3: 0.02, tv_m4: 1.25, tv_vuot: 0.025, tv_cs150: 0.025, ctv: 0.4,
  ltv_dat: 0.015, ltv_khong: 0.01, ltv_bill: 28000000, up_dat: 0.03, up_khong: 0.02,
  te_cat: 0.5, te_r0: 0.016, te_cd: 0.18, te_r1: 0.02, te_m2: 1.25, te_vuot: 0.025, te_m3: 1.5, te_r3: 0.025,
  tp_dat: 0.006, tp_khong: 0.004, lt_dat: 0.006, lt_khong: 0.003};
const hhDoc = (k, md) => { try { const r = q1('SELECT json FROM ns_hh WHERE khoa=?', k); return r ? JSON.parse(r.json) : md; } catch { return md; } };
const hhGhi = (k, v, nguoi) => run('INSERT INTO ns_hh(khoa,json,luc,nguoi) VALUES(?,?,?,?) ON CONFLICT(khoa) DO UPDATE SET json=excluded.json, luc=excluded.luc, nguoi=excluded.nguoi', k, JSON.stringify(v), now(), nguoi || null);
const hhTs = () => { const c = hhDoc('ts', {}), o = {}; for (const [k, d] of Object.entries(HH_TS)) { const v = c[k]; o[k] = typeof d === 'string' ? (thangHopLe(v) || d) : (Number.isFinite(+v) && v !== '' && v != null && +v >= 0 ? +v : d); } return o; };
// tên trên phiếu: bỏ đuôi vai trò kiểu "Hoa - Lễ Tân", "Linh Chi_ LT"
const hhGon = s => khoaTen(String(s || '').split(/\s[-–]\s|_|\(/)[0]);
const hhTien = v => Math.round(v || 0);
const hhPt = v => v == null ? '-' : (Math.round(v * 1000) / 10).toLocaleString('vi-VN') + '%';
const hhVnd = v => hhTien(v).toLocaleString('vi-VN') + 'đ';

function hhTinhThang(th, chiNv) {
  const [y, mm] = th.split('-').map(Number), tu = th + '-01', cuoi = new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10), hn = ngayVN();
  const den = cuoi < hn ? cuoi : hn, soNgay = +cuoi.slice(8), qua = tu > hn ? 0 : +den.slice(8), tienDo = qua / soNgay;
  const P = hhTs(), vt = hhDoc('vt', {}), nhap = hhDoc('th:' + th, {});
  const nvs = q("SELECT id, ho_ten, bo_phan, chuc_danh, trang_thai FROM ns_nv WHERE trang_thai<>'nghi' OR ngay_nghi>=?", tu);
  // gán tên trên phiếu -> nhân sự: tên gán tay trước, rồi khớp tên (chỉ nhận khi đúng 1 người khớp)
  const tay = new Map(); for (const n of nvs) for (const a of vt[n.id]?.ten || []) tay.set(khoaTen(a), n.id);
  const khoaNv = nvs.map(n => [n.id, khoaTen(n.ho_ten), n.trang_thai]);
  const gan = new Map(), chuaGan = new Map();
  const timNv = ten => {
    if (gan.has(ten)) return gan.get(ten);
    let id = tay.get(khoaTen(ten)) ?? null;
    if (id == null) { const g = hhGon(ten); const ds = g ? khoaNv.filter(([, k]) => cungNguoi(k, g)) : []; let dd = ds.length > 1 ? ds.filter(([, k]) => k === g) : ds; if (dd.length > 1) dd = dd.filter(x => x[2] !== 'nghi'); if (dd.length === 1) id = dd[0][0]; }
    gan.set(ten, id); return id;
  };
  // phiếu app trong tháng (tiền mở riêng)
  const ps = tu > hn ? [] : q(`SELECT id, buoc, muc, nguoi, ngay, ma_tra, cha_id, COALESCE(khong_chot,0) kc, tien_tong, tien_dv, tien_xn FROM bg_phieu WHERE ngay BETWEEN ? AND ? AND buoc IN ('dv','dd','le_tan')`, tu, den);
  const nguoiDs = new Map(); const lay = id => { if (!nguoiDs.has(id)) nguoiDs.set(id, {tv: 0, tv_xn: 0, tv_kh: new Set(), up: 0, sp: 0, dd_kh: new Set(), ngay: {}}); return nguoiDs.get(id); };
  const csTv = {ds: 0, kh: new Set()}; let spTeam = 0;
  for (const p of ps) {
    const id = timNv(p.nguoi); if (id == null && p.buoc !== 'le_tan') chuaGan.set(p.nguoi, (chuaGan.get(p.nguoi) || 0) + 1);
    if (p.buoc === 'dv') { const t = p.tien_dv || p.tien_tong || 0; csTv.ds += t; if (t) csTv.kh.add(p.ma_tra);
      // chia doanh số (chủ 30/12): mỗi tư vấn tính phần của mình
      for (const [ai, tt] of chiaTienPhieu(p.id, p.nguoi, t)) { const nid = ai === p.nguoi ? id : timNv(ai); if (nid == null) { if (ai !== p.nguoi) chuaGan.set(ai, (chuaGan.get(ai) || 0) + 1); continue; }
        const o = lay(nid); o.tv += tt; if (ai === p.nguoi) o.tv_xn += p.tien_xn || 0; if (tt) o.tv_kh.add(p.ma_tra); o.ngay[p.ngay] = (o.ngay[p.ngay] || 0) + tt; } }
    if (p.buoc === 'dd') {
      if (p.muc === 'san_pham' && !p.kc) { spTeam += p.tien_tong || 0; if (id != null) { const o = lay(id); o.sp += p.tien_tong || 0; o.ngay[p.ngay] = (o.ngay[p.ngay] || 0) + (p.tien_tong || 0); } }
      if (p.muc === 'upsale' && !p.kc && id != null) { const o = lay(id); o.up += p.tien_tong || 0; o.ngay[p.ngay] = (o.ngay[p.ngay] || 0) + (p.tien_tong || 0); }
      if (id != null && p.muc !== 'tai_kham') lay(id).dd_kh.add(p.ma_tra);
    }
  }
  // tele: doanh số dịch vụ theo kế toán + KPI + tỉ lệ chuyển đổi (báo cáo tháng)
  let bc = null; try { bc = tu > hn ? null : bcThang(th, null); } catch {}
  const teleOf = new Map(), teleKhong = [];
  for (const t of bc?.tele || []) { const id = timNv(t.ten); if (id == null) teleKhong.push(t.ten); else teleOf.set(id, t); }
  for (const t of teleKhong) chuaGan.set(t, (chuaGan.get(t) || 0) + 1);
  const sdtPage = bc ? (bc.dv || []).find(d => d.dv === 'Tổng')?.sdt || 0 : 0;
  const teamDs = tm => (bc?.tele || []).filter(t => khoaTen(t.team) === khoaTen(tm)), cong = (a, f) => a.reduce((s, x) => s + (x[f] || 0), 0);
  const ketQua = [];
  for (const n of nvs) {
    if (chiNv && n.id !== chiNv) continue;
    const v = vt[n.id] || {}, vi = HH_VI_TRI.includes(v.vi_tri) ? v.vi_tri : 'Khác', x = nhap[n.id] || {}, o = nguoiDs.get(n.id) || lay(n.id), te = teleOf.get(n.id);
    const so = k => Number.isFinite(+x[k]) && x[k] !== '' && x[k] != null ? +x[k] : null;
    const cs = [], dong = []; let hh = 0, xnTien = 0, team = 0;
    const cs1 = (ten, gt, nguon) => cs.push({ten, gt, nguon});
    const d1 = (ten, tien, cach) => { dong.push({ten, tien: hhTien(tien), cach}); return hhTien(tien); };
    let ds = 0, kpi = 0, pct = null, ngay = o.ngay;
    if (['Telesale', 'Lead Tele', 'Trưởng phòng Tele'].includes(vi)) {
      ds = so('ds_tay') ?? (te?.dt || 0); kpi = so('kpi') ?? (te?.kpi_ds || 0); pct = kpi ? ds / kpi : null; const cd = so('cd') ?? te?.cd ?? null;
      cs1('Doanh số dịch vụ (thực thu kế toán)', hhVnd(ds), so('ds_tay') != null ? 'nhập tay' : 'phiếu thu kế toán theo tên tele');
      cs1('KPI doanh số tháng', kpi ? hhVnd(kpi) : 'chưa có', so('kpi') != null ? 'nhập tay' : 'KPI báo cáo tháng');
      cs1('% đạt KPI', hhPt(pct), kpi ? `tiến độ tháng cần ${hhPt(tienDo)}` : ''); cs1('Tỉ lệ chuyển đổi', hhPt(cd), te ? `${te.khach} khách / ${te.sdt} SĐT CRM` : '');
      let tien = 0, cach;
      if (!kpi) cach = 'Chưa có KPI nên chưa tính được';
      else if (pct < P.te_cat) cach = `Đạt dưới ${hhPt(P.te_cat)} KPI: không có hoa hồng`;
      else if (pct < 1 || (cd ?? 0) < P.te_cd) { tien = ds * P.te_r0; cach = `${pct < 1 ? `Đạt ${hhPt(P.te_cat)}-99%` : `Tỉ lệ chuyển đổi dưới ${hhPt(P.te_cd)}`}: DS × ${hhPt(P.te_r0)}`; }
      else if (pct >= P.te_m3) { tien = ds * P.te_r3; cach = `Đạt từ ${hhPt(P.te_m3)}: DS × ${hhPt(P.te_r3)}`; }
      else if (pct >= P.te_m2) { tien = kpi * P.te_r1 + (ds - kpi) * P.te_vuot; cach = `Đạt từ ${hhPt(P.te_m2)}: KPI × ${hhPt(P.te_r1)} + phần vượt × ${hhPt(P.te_vuot)}`; }
      else { tien = ds * P.te_r1; cach = `Đạt 100%, chuyển đổi từ ${hhPt(P.te_cd)}: DS × ${hhPt(P.te_r1)}`; }
      hh += d1('Hoa hồng doanh số', tien, cach);
      if (vi !== 'Telesale') {
        const ds2 = vi === 'Trưởng phòng Tele' ? (bc?.tele || []) : teamDs(te?.team || v.team || '');
        const tds = so('ds_team') ?? cong(ds2, 'dt'), tkpi = so('kpi_team') ?? cong(ds2, 'kpi_ds'), dat = tkpi > 0 && tds >= tkpi;
        const r = vi === 'Lead Tele' ? (dat ? P.lt_dat : P.lt_khong) : (dat ? P.tp_dat : P.tp_khong);
        cs1(vi === 'Lead Tele' ? `DS team ${te?.team || v.team || '(chưa rõ team)'}` : 'DS cả phòng tele', `${hhVnd(tds)} / KPI ${hhVnd(tkpi)}`, tkpi ? hhPt(tds / tkpi) : '');
        team += d1('Thưởng team', tds * r, `${dat ? 'Đạt' : 'Chưa đạt'} KPI ${vi === 'Lead Tele' ? 'team' : 'phòng'}: DS × ${hhPt(r)}`);
      }
    } else if (vi === 'Tư vấn viên' || vi === 'Lead tư vấn') {
      const ctv = so('ctv') ?? 0;
      if (vi === 'Tư vấn viên') {
        ds = so('ds_tay') ?? o.tv; kpi = so('kpi') ?? 0; pct = kpi ? ds / kpi : null; const c150 = !!x.cs150;
        cs1('Doanh số tư vấn (phiếu tư vấn)', hhVnd(ds), so('ds_tay') != null ? 'nhập tay' : `${o.tv_kh.size} khách có tiền`); cs1('KPI cá nhân', kpi ? hhVnd(kpi) : 'chưa nhập', '');
        cs1('% đạt KPI', hhPt(pct), kpi ? `tiến độ tháng cần ${hhPt(tienDo)}` : ''); if (ctv) cs1('DS nguồn CTV', hhVnd(ctv), `tính ${hhPt(P.ctv)}`);
        const r = pct == null || pct < P.tv_min ? 0 : pct < P.tv_m1 ? P.tv_r0 : pct < P.tv_m2 ? P.tv_r1 : pct < P.tv_m3 ? P.tv_r2 : P.tv_r3;
        let tien, cach;
        if (c150) { tien = ds * P.tv_cs150; cach = `Cơ sở đạt trên 150%: DS × ${hhPt(P.tv_cs150)}`; }
        else if (!kpi) { tien = 0; cach = 'Chưa nhập KPI nên chưa tính được'; }
        else if (pct >= P.tv_m4) { tien = kpi * P.tv_r3 + (ds - kpi) * P.tv_vuot; cach = `Đạt từ ${hhPt(P.tv_m4)}: KPI × ${hhPt(P.tv_r3)} + phần vượt × ${hhPt(P.tv_vuot)}`; }
        else { tien = ds * r; cach = r ? `Bậc ${hhPt(pct)}: DS × ${hhPt(r)}` : `Đạt dưới ${hhPt(P.tv_min)}: không có hoa hồng`; }
        if (ctv) { const rc = c150 ? P.tv_cs150 : r; tien += ctv * P.ctv * rc; cach += ` + CTV ${hhVnd(ctv)} × ${hhPt(P.ctv)} × ${hhPt(rc)}`; }
        hh += d1('Hoa hồng tư vấn', tien, cach);
      } else {
        ds = so('ds_tay') ?? csTv.ds; kpi = so('kpi') ?? 0; pct = kpi ? ds / kpi : null; const bill = csTv.kh.size ? csTv.ds / csTv.kh.size : 0;
        const dk = x.dk != null && x.dk !== '' ? !!x.dk : bill >= P.ltv_bill, dat = pct != null && pct >= 1 && dk, r = dat ? P.ltv_dat : P.ltv_khong;
        cs1('Doanh số tư vấn cả cơ sở', hhVnd(ds), `${csTv.kh.size} khách`); cs1('KPI cơ sở', kpi ? hhVnd(kpi) : 'chưa nhập', ''); cs1('% đạt KPI', hhPt(pct), '');
        cs1('TB bill', hhVnd(bill), `${dk ? 'đạt' : 'chưa đạt'} mốc ${hhVnd(P.ltv_bill)}`);
        hh += d1('Hoa hồng Lead tư vấn', (ds + ctv * P.ctv) * r, `${dat ? 'Đạt 100% và TB bill đạt' : 'Chưa đạt đủ 2 điều kiện'}: (DS${ctv ? ' + CTV × ' + hhPt(P.ctv) : ''}) × ${hhPt(r)}`);
      }
      const xn = so('xn') ?? o.tv_xn;
      if (xn) { const r = pct != null && pct >= 1 ? P.xn_dat : P.xn_khong; xnTien += d1('Xét nghiệm + truyền nhiễm', xn * r, `${hhVnd(xn)} × ${hhPt(r)}`); }
    } else if (vi === 'Upsale') {
      ds = so('ds_tay') ?? o.up; kpi = so('kpi') ?? 0; pct = kpi ? ds / kpi : null; const dat = pct != null && pct >= 1;
      cs1('Doanh số upsale (phiếu điều dưỡng bán dịch vụ)', hhVnd(ds), ''); cs1('KPI cá nhân', kpi ? hhVnd(kpi) : 'chưa nhập', ''); cs1('% đạt KPI', hhPt(pct), '');
      hh += d1('Hoa hồng upsale', ds * (dat ? P.up_dat : P.up_khong), `${dat ? 'Đạt' : 'Dưới'} 100%: DS × ${hhPt(dat ? P.up_dat : P.up_khong)}`);
      const xn = so('xn') ?? 0; if (xn) xnTien += d1('Xét nghiệm + truyền nhiễm', xn * (dat ? P.xn_dat : P.xn_khong), `${hhVnd(xn)} × ${hhPt(dat ? P.xn_dat : P.xn_khong)}`);
    } else if (['Điều dưỡng', 'Lead điều dưỡng', 'CSKH'].includes(vi)) {
      ds = so('ds_tay') ?? o.sp; const kh = o.dd_kh.size, bill = kh ? ds / kh : 0, kb = so('kpi_sp') ?? 0;
      pct = so('pct_sp') ?? (kb ? bill / kb : null);
      cs1('Doanh số sản phẩm', hhVnd(ds), `${kh} khách đã chăm`); cs1('TB bill SP / khách', hhVnd(bill), kb ? `KPI ${hhVnd(kb)}` : 'chưa nhập KPI TB bill'); cs1('% đạt KPI SP', hhPt(pct), so('pct_sp') != null ? 'nhập tay' : '');
      const r = (pct ?? 0) >= P.sp_m2 ? P.sp_r2 : (pct ?? 0) >= P.sp_m1 ? P.sp_r1 : P.sp_r0;
      hh += d1('Hoa hồng sản phẩm', ds * r, `${pct == null ? 'Chưa có KPI, tạm tính bậc thấp nhất' : 'Bậc ' + hhPt(pct)}: DS SP × ${hhPt(r)}`);
      if (vi === 'Lead điều dưỡng') {
        const moi = th >= P.ldd_moc; d1('Trách nhiệm Lead điều dưỡng', moi ? P.ldd_tn_moi : P.ldd_tn_cu, 'Cộng vào phụ cấp (đã tính ở cột Phụ cấp nếu đã gõ tay thì xoá bớt)');
        hh += moi ? P.ldd_tn_moi : P.ldd_tn_cu;
        if (moi && P.ldd_sp) team += d1('Thưởng DS sản phẩm team', spTeam * P.ldd_sp, `${hhVnd(spTeam)} × ${hhPt(P.ldd_sp)}`);
      }
    } else if (vi === 'Bác sĩ full' || vi === 'Bác sĩ part') {
      const xn = so('xn') ?? 0, ca = so('ca') ?? 0;
      cs1('XN chỉ định (thực thu)', hhVnd(xn), 'nhập tay'); if (vi === 'Bác sĩ full') cs1('Ca khám mới', String(ca), 'nhập tay');
      xnTien += d1('Xét nghiệm chỉ định', xn * P.bs_xn, `${hhVnd(xn)} × ${hhPt(P.bs_xn)}`);
      if (vi === 'Bác sĩ full') xnTien += d1('Ca khám mới', ca * P.bs_ca, `${ca} ca × ${hhVnd(P.bs_ca)}`);
    } else if (vi === 'Trực page') {
      const sdt = so('sdt') ?? sdtPage; cs1('SĐT CRM về trong tháng', String(sdt), so('sdt') != null ? 'nhập tay' : 'đếm theo CRM');
      xnTien += d1('Tiền SĐT', sdt * P.page_sdt, `${sdt} SĐT × ${hhVnd(P.page_sdt)}`);
    } else dong.push({ten: 'Không có hoa hồng', tien: 0, cach: `Vị trí "${vi}" không có hoa hồng theo cơ chế`});
    ketQua.push({nv_id: n.id, ten: n.ho_ten, vi_tri: vi, vi_tri_gan: !!v.vi_tri, ten_phieu: v.ten || [], ds, kpi, pct, tien_do: tienDo,
      hh: hhTien(hh), xn: hhTien(xnTien), team: hhTien(team), tong: hhTien(hh + xnTien + team), chi_so: cs, dong, nhap: x, ngay: te ? null : ngay});
  }
  return {thang: th, tu, den, ngay_qua: qua, so_ngay: soNgay, tien_do: tienDo, luc: now(), ts: P, vi_tri: HH_VI_TRI,
    chua_gan: [...chuaGan.entries()].map(([ten, n]) => ({ten, n})).sort((a, b) => b.n - a.n), nv: ketQua};
}
R('GET', '/api/ns/hoa-hong', ({req, url}) => {
  NS_SUA(req); const th = thangHopLe(url.searchParams.get('thang')) || ngayVN().slice(0, 7);
  return hhTinhThang(th, +url.searchParams.get('nv') || null);
});
// doanh số từng ngày của 1 người (tele theo phiếu thu kế toán, còn lại theo phiếu app)
R('GET', '/api/ns/hoa-hong/ngay', ({req, url}) => {
  NS_SUA(req); const th = thangHopLe(url.searchParams.get('thang')) || ngayVN().slice(0, 7), id = +url.searchParams.get('nv');
  const r = hhTinhThang(th, id).nv[0]; if (!r) throw new Loi(404, 'Không thấy nhân sự');
  if (r.ngay) return {ngay: r.ngay};
  const o = {}, k = khoaTen(r.ten), tay = new Set((r.ten_phieu || []).map(khoaTen)), hn = ngayVN();
  for (let d = 1; d <= 31; d++) {
    const ng = `${th}-${String(d).padStart(2, '0')}`; if (ng > hn || ng.slice(0, 7) !== th || isNaN(Date.parse(ng))) break;
    for (const t of appTheoTele(ng, ng).tele) if (tay.has(khoaTen(t.ten)) || cungNguoi(k, hhGon(t.ten))) o[ng] = (o[ng] || 0) + t.dt;
  }
  return {ngay: o};
});
R('POST', '/api/ns/hoa-hong', ({req, body}) => {
  const p = NS_SUA(req), ai = p.u.ten_hien || p.u.role;
  if (body.ts) { const c = {}; for (const [k, d] of Object.entries(HH_TS)) { const v = body.ts[k]; if (v == null || v === '') continue; if (typeof d === 'string') { if (thangHopLe(v)) c[k] = v; } else if (Number.isFinite(+v) && +v >= 0 && +v <= 1e9) c[k] = +v; } hhGhi('ts', c, ai); }
  if (body.nv_id) {
    const id = +body.nv_id; if (!q1('SELECT 1 FROM ns_nv WHERE id=?', id)) throw new Loi(404, 'Không thấy nhân sự');
    if (body.vt) { const vt = hhDoc('vt', {}), o = vt[id] || {};
      if (body.vt.vi_tri != null) o.vi_tri = HH_VI_TRI.includes(body.vt.vi_tri) ? body.vt.vi_tri : 'Khác';
      if (Array.isArray(body.vt.ten)) o.ten = [...new Set(body.vt.ten.map(t => str(t, 60)?.trim()).filter(Boolean))].slice(0, 10);
      if (body.vt.team != null) o.team = str(body.vt.team, 30) || '';
      vt[id] = o; hhGhi('vt', vt, ai); }
    if (body.nhap && thangHopLe(body.thang)) { const k = 'th:' + body.thang, m = hhDoc(k, {}), o = {};
      for (const f of ['ds_tay', 'kpi', 'kpi_team', 'ds_team', 'ctv', 'xn', 'ca', 'sdt', 'kpi_sp', 'pct_sp', 'cd']) { const v = body.nhap[f]; if (v !== '' && v != null && Number.isFinite(+v) && +v >= 0) o[f] = +v; }
      if (body.nhap.cs150) o.cs150 = 1; if (body.nhap.dk === 0 || body.nhap.dk === 1) o.dk = body.nhap.dk;
      m[id] = o; hhGhi(k, m, ai); }
    audit(req, p.u.id, 'hoa_hong_sua', String(id));
  }
  if (body.gan && body.gan.ten && body.gan.nv_id) { const vt = hhDoc('vt', {}), id = +body.gan.nv_id; if (!q1('SELECT 1 FROM ns_nv WHERE id=?', id)) throw new Loi(404, 'Không thấy nhân sự');
    for (const o of Object.values(vt)) if (o.ten) o.ten = o.ten.filter(t => khoaTen(t) !== khoaTen(body.gan.ten));
    const o = vt[id] ||= {}; o.ten = [...new Set([...(o.ten || []), str(body.gan.ten, 60)])].slice(0, 10); hhGhi('vt', vt, ai); }
  return {ok: true};
});
