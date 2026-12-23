// Gỡ OTP của 1 tài khoản (dùng khi CHỦ mất điện thoại). Chạy trên máy chủ: node scripts/go-otp.mjs <ten_dang_nhap>
// Lần đăng nhập sau người đó phải bật OTP lại. Chỉ ai vào được máy chủ (SSH) mới làm được.
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
const u = process.argv[2];
if (!u) { console.log('Cách dùng: node scripts/go-otp.mjs <ten_dang_nhap>'); process.exit(1); }
const db = new DatabaseSync(path.join(path.resolve(process.env.DATA_DIR || 'data'), 'hoso.db'));
const r = db.prepare('UPDATE users SET totp_secret=NULL, totp_pending=NULL, totp_last=-1 WHERE username=?').run(u.toLowerCase());
db.prepare('DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE username=?)').run(u.toLowerCase());
db.prepare("INSERT INTO audit(luc,hanh_dong,chi_tiet,ip) VALUES(?,?,?,'may-chu')").run(Date.now(), 'go_otp', u);
console.log(r.changes ? `Đã gỡ OTP của ${u}.` : `Không có tài khoản ${u}.`);
