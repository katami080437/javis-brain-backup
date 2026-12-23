// Thay hình trong bài bằng ảnh designer, theo MÃ Ô HÌNH (xem anh-design/DAT-HANG-HINH.md).
// 1. Designer đặt tên file = mã ô, ví dụ benh-tri-la-gi-H2.png, bỏ vào anh-design/trong-bai/
// 2. Chạy: node scripts/thay-anh-trong-bai.cjs            (thêm --kiem-tra để chỉ soát tên file, không sửa gì)
// 3. Chạy: npm run xem-thu
// Script làm gì với mỗi file:
//   - thu ngang tối đa 1200px -> public/images/design/<mã>.webp, ghi kích thước vào src/data/anh-design.json
//   - trong bài: thay ảnh Wikimedia hoặc marker trống <!-- O-HINH: <mã> --> bằng
//       ![chú thích](/images/design/<mã>.webp "O-HINH: <mã>")   -> web hiện "Ảnh: Ban biên tập", bỏ dòng nguồn Wikimedia
//     chú thích lấy từ dòng "Chú thích trên web" của ô trong DAT-HANG-HINH.md, không có thì giữ chú thích cũ
//   - ô nào ghi "Dùng chung bản vẽ: <mã này>" cũng được thay luôn (trừ khi ô đó đã có ảnh riêng)
//   - bỏ mục tương ứng trong scripts/vi-tri-hinh.json để chen-hinh-bai-viet.cjs không chèn lại ảnh Wikimedia
//   - chuyển file gốc sang anh-design/da-thay/<ngày>-<tên file>
// File tên không khớp mã ô nào: báo lỗi, không động vào. Chạy lại với ảnh mới cùng mã sẽ ghi đè bản cũ.
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const IN_DIR = path.join(ROOT, 'anh-design/trong-bai');
const DONE_DIR = path.join(ROOT, 'anh-design/da-thay');
const OUT_DIR = path.join(ROOT, 'public/images/design');
const DAT_HANG = path.join(ROOT, 'anh-design/DAT-HANG-HINH.md');
const DESIGN_JSON = path.join(ROOT, 'src/data/anh-design.json');
const VI_TRI = path.join(__dirname, 'vi-tri-hinh.json');
const BAI_DIR = path.join(ROOT, 'src/content/bai-viet');
const MAX_W = 1200;
const chiKiem = process.argv.includes('--kiem-tra');

// --- đọc danh sách ô từ DAT-HANG-HINH.md ---
const oHinh = {}; // ma -> {slug, chuThich, dungChung}
{
  let cur = null;
  for (const line of fs.readFileSync(DAT_HANG, 'utf8').split('\n')) {
    const h = /^###\s+([a-z0-9-]+-H\d+)\s*$/.exec(line);
    if (h) { cur = oHinh[h[1]] = { slug: h[1].replace(/-H\d+$/, ''), chuThich: '', dungChung: '' }; continue; }
    if (/^##?\s/.test(line)) { cur = null; continue; }
    if (!cur) continue;
    let m = /^-\s+\*\*Chú thích trên web:\*\*\s*(.+?)\s*$/.exec(line); if (m) cur.chuThich = m[1];
    m = /^-\s+\*\*Dùng chung bản vẽ:\*\*\s*`?([a-z0-9-]+-H\d+)`?/.exec(line); if (m) cur.dungChung = m[1];
  }
}
const maList = Object.keys(oHinh);
if (!maList.length) { console.error('LỖI: không đọc được ô hình nào trong anh-design/DAT-HANG-HINH.md'); process.exit(1); }

// --- soát file đầu vào ---
const files = fs.existsSync(IN_DIR) ? fs.readdirSync(IN_DIR).filter(f => !f.startsWith('.') && fs.statSync(path.join(IN_DIR, f)).isFile()) : [];
if (!files.length) { console.log('Không có ảnh mới trong anh-design/trong-bai/'); process.exit(0); }
const loi = []; const hopLe = {}; // ma -> file
for (const f of files) {
  const ext = path.extname(f).toLowerCase();
  const ma = path.basename(f, path.extname(f)).trim();
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) { loi.push(`${f}: định dạng ${ext || '(không đuôi)'} không nhận, chỉ nhận .png .jpg .jpeg .webp`); continue; }
  if (!oHinh[ma]) {
    const slug = ma.replace(/-H\d+$/i, '').toLowerCase();
    const cung = maList.filter(m => oHinh[m].slug === slug);
    let goiY = 'Tên file phải đúng mã ô trong DAT-HANG-HINH.md, dạng <slug>-H<số>, ví dụ benh-tri-la-gi-H2.png (chữ H viết hoa, không dấu cách).';
    if (cung.length) goiY += ` Các mã của bài này: ${cung.join(', ')}.`;
    loi.push(`${f}: không khớp mã ô hình nào. ${goiY}`); continue;
  }
  if (hopLe[ma]) { loi.push(`${f}: trùng mã với ${hopLe[ma]}, chỉ để lại một file cho mỗi mã`); continue; }
  hopLe[ma] = f;
}
for (const ma of Object.keys(hopLe)) {
  if (oHinh[ma].dungChung && !hopLe[oHinh[ma].dungChung]) console.log(`LƯU Ý ${hopLe[ma]}: ô này vốn dùng chung bản vẽ ${oHinh[ma].dungChung}; ảnh riêng sẽ được dùng cho riêng ô ${ma}.`);
}
if (loi.length) console.error('LỖI TÊN FILE (các file này bị bỏ qua, vẫn nằm trong anh-design/trong-bai/):\n- ' + loi.join('\n- '));
if (chiKiem) { console.log(`Kiểm tra xong: ${Object.keys(hopLe).length} file hợp lệ, ${loi.length} lỗi. Chưa sửa gì.`); process.exit(loi.length ? 1 : 0); }
if (!Object.keys(hopLe).length) process.exit(1);

// --- xử lý ---
const sharp = require('sharp');
const esc = s => s.replace(/[\[\]]/g, '').replace(/"/g, '\'');
const markerRe = ma => new RegExp(`^(?:!\\[([^\\]]*)\\]\\((\\S+?)\\s+"O-HINH: ${ma}"\\)|<!--\\s*O-HINH:\\s*${ma}\\s*-->)\\s*$`);
const ngay = new Date().toISOString().slice(0, 10);

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true }); fs.mkdirSync(DONE_DIR, { recursive: true });
  const design = fs.existsSync(DESIGN_JSON) ? JSON.parse(fs.readFileSync(DESIGN_JSON, 'utf8')) : {};
  const viTri = JSON.parse(fs.readFileSync(VI_TRI, 'utf8'));
  const baiCache = {}; const doc = slug => (baiCache[slug] ??= fs.readFileSync(path.join(BAI_DIR, slug + '.md'), 'utf8').split('\n'));
  let soO = 0; let viTriDoi = false; let coLoi = loi.length > 0;
  for (const [ma, f] of Object.entries(hopLe)) {
    try {
      const out = path.join(OUT_DIR, ma + '.webp');
      const info = await sharp(path.join(IN_DIR, f)).rotate()
        .resize({ width: MAX_W, withoutEnlargement: true }).webp({ quality: 86 }).toFile(out + '.tmp');
      fs.renameSync(out + '.tmp', out);
      design[ma] = { rong: info.width, cao: info.height, file_goc: f, cap_nhat: ngay };
      if (info.width < MAX_W) console.log(`LƯU Ý ${f}: ngang ${info.width}px, nhỏ hơn 1200px, nên xin designer bản lớn hơn.`);
      if (info.height > info.width * 1.05) console.log(`LƯU Ý ${f}: hình dọc (${info.width}x${info.height}), trên web bị giới hạn cao 640px nên chữ sẽ nhỏ.`);
      // ô đích: chính nó + các ô dùng chung bản vẽ này (chưa có ảnh riêng)
      const dich = [ma, ...maList.filter(m => oHinh[m].dungChung === ma && !hopLe[m]
        && !doc(oHinh[m].slug).some(l => l.includes(`/images/design/${m}.webp`)))];
      for (const t of dich) {
        const lines = doc(oHinh[t].slug);
        const i = lines.findIndex(l => markerRe(t).test(l.trim()));
        if (i < 0) { console.error(`LỖI ${t}: không thấy marker O-HINH của ô này trong ${oHinh[t].slug}.md`); coLoi = true; continue; }
        const m = markerRe(t).exec(lines[i].trim());
        const cap = esc(oHinh[t].chuThich || m[1] || '');
        if (!cap.trim()) { console.error(`LỖI ${t}: thiếu "Chú thích trên web" trong DAT-HANG-HINH.md`); coLoi = true; continue; }
        const cu = m[2] || '';
        lines[i] = `![${cap}](/images/design/${ma}.webp "O-HINH: ${t}")`;
        const anhCu = /^\/images\/thu-vien\/(.+)\.webp$/.exec(cu);
        if (anhCu && viTri.bai[oHinh[t].slug]) {
          const k = viTri.bai[oHinh[t].slug].findIndex(it => it.anh === anhCu[1]);
          if (k >= 0) { viTri.bai[oHinh[t].slug].splice(k, 1); viTriDoi = true; }
        }
        soO++;
        console.log(`OK ${t} (${oHinh[t].slug}.md): ${cu ? (anhCu ? 'thay ảnh Wikimedia ' + anhCu[1] : 'cập nhật ảnh design') : 'điền ô trống'}${t !== ma ? ', dùng chung bản vẽ ' + ma : ''}`);
      }
      let dst = path.join(DONE_DIR, `${ngay}-${f}`);
      if (fs.existsSync(dst)) dst = path.join(DONE_DIR, `${ngay}-${Date.now()}-${f}`);
      fs.renameSync(path.join(IN_DIR, f), dst);
    } catch (e) { console.error(`LỖI ${f}: ${e.message}`); coLoi = true; }
  }
  for (const [slug, lines] of Object.entries(baiCache)) fs.writeFileSync(path.join(BAI_DIR, slug + '.md'), lines.join('\n'));
  fs.writeFileSync(DESIGN_JSON, JSON.stringify(design, null, 1) + '\n');
  if (viTriDoi) fs.writeFileSync(VI_TRI, JSON.stringify(viTri, null, 1) + '\n');
  // Astro giữ bản render cũ của bài nếu chữ trong .md không đổi (thay lại cùng mã) -> xoá cache để build lấy kích thước mới
  const cache = path.join(ROOT, 'node_modules/.astro/data-store.json');
  if (soO && fs.existsSync(cache)) fs.unlinkSync(cache);
  console.log(`Xong: đã thay ${soO} ô. Chạy tiếp: npm run xem-thu`);
  process.exit(coLoi ? 1 : 0);
})();
