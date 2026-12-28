// Sao lưu CSDL (đã mã hoá sẵn) ra thư mục backup, giữ 14 bản, rồi đẩy lên kho thứ 2 bằng rclone nếu có.
// Chạy hằng đêm bằng systemd timer. KHÔNG sao lưu pepper.bin lên mạng (cất riêng 1 lần vào USB của chủ).
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const DATA = path.resolve(process.env.DATA_DIR || 'data');
const OUT = path.resolve(process.env.BACKUP_DIR || path.join(DATA, '..', 'backup'));
fs.mkdirSync(OUT, {recursive: true, mode: 0o700});
const ten = path.join(OUT, `hoso-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.db`);
const db = new DatabaseSync(path.join(DATA, 'hoso.db'));
db.exec(`VACUUM INTO '${ten.replace(/'/g, "''")}'`);
db.close();
fs.chmodSync(ten, 0o600);
const GIU = Math.max(1, +process.env.BACKUP_GIU || 14);
const ds = fs.readdirSync(OUT).filter(f => /^hoso-.*\.db$/.test(f)).sort();
for (const f of ds.slice(0, -GIU)) fs.unlinkSync(path.join(OUT, f));
console.log('Đã sao lưu', ten);
// Trạng thái để trang Cài đặt hiện
const TT = path.join(DATA, 'saoluu.json');
const ghi = o => { let t = {}; try { t = JSON.parse(fs.readFileSync(TT, 'utf8')); } catch {} fs.writeFileSync(TT, JSON.stringify({...t, ...o}), {mode: 0o600}); };
ghi({vps_luc: Date.now(), vps_tep: path.basename(ten), vps_mb: Math.round(fs.statSync(ten).size / 1e6), vps_so_ban: Math.min(ds.length, GIU)});
// Đẩy lên Google Drive của chủ (nếu đã kết nối trong Cài đặt): giữ 14 bản ngày + 8 bản tuần
const CONF = path.join(DATA, 'rclone.conf');
if (fs.existsSync(CONF)) {
  const rc = (...a) => execFileSync('rclone', ['--config', CONF, '--drive-use-trash=false', ...a], {stdio: 'inherit', timeout: 4 * 3600e3, env: {...process.env, HOME: DATA}});
  try {
    ghi({drive_dang: Date.now()});
    rc('copy', ten, 'gdrive:hoso-saoluu/ngay');
    const chuNhat = new Date(Date.now() + 7 * 3600e3).getUTCDay() === 0;
    let tuanTrong = false; try { tuanTrong = !execFileSync('rclone', ['--config', CONF, 'lsf', 'gdrive:hoso-saoluu/tuan'], {env: {...process.env, HOME: DATA}}).toString().trim(); } catch {}
    if (chuNhat || tuanTrong) rc('copy', ten, 'gdrive:hoso-saoluu/tuan');
    rc('delete', 'gdrive:hoso-saoluu/ngay', '--min-age', '14d');
    rc('delete', 'gdrive:hoso-saoluu/tuan', '--min-age', '57d');
    ghi({drive_luc: Date.now(), drive_tep: path.basename(ten), drive_loi: null, drive_dang: null});
    console.log('Đã đẩy lên Google Drive');
  } catch (e) { ghi({drive_loi: String(e.message).slice(0, 200), drive_loi_luc: Date.now(), drive_dang: null}); process.exitCode = 1; }
}
if (process.env.RCLONE_REMOTE) {
  execFileSync('rclone', ['copy', ten, process.env.RCLONE_REMOTE], {stdio: 'inherit'});
  console.log('Đã đẩy lên', process.env.RCLONE_REMOTE);
}
