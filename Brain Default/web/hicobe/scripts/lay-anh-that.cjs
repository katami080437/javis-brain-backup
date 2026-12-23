// Tải 1 ảnh đã chọn từ kết quả tim-anh-that.cjs, đổi sang webp vào public/images/thu-vien/<ten>.webp
// và ghi nguồn/giấy phép vào src/data/anh-nguon.json (web tự hiện dòng "Ảnh: tác giả, giấy phép, nguồn").
// Chạy: node scripts/lay-anh-that.cjs <key> <số> <tên-file> [--lam-sang]
//   --lam-sang : ảnh chụp bệnh thật (web làm mờ, bấm mới hiện).
//   --vung-kin : ảnh thật vùng kín (che hẳn, HTML không có src, chỉ tải khi người đọc bấm). Chỉ dùng ở bài nhận biết bệnh, tối đa 2 ảnh/bài.
// Sau đó chèn vào bài thành 1 đoạn riêng: ![Chú thích tiếng Việt](/images/thu-vien/<tên-file>.webp)
// Dùng làm ẢNH BÌA: node scripts/gan-anh-bia.cjs <slug> /tmp/anh/<tên-file>.jpg (file gốc script để lại).
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const [key, so, ten] = process.argv.slice(2); const vungKin = process.argv.includes('--vung-kin'); const lamSang = vungKin || process.argv.includes('--lam-sang');
if (!key || so === undefined || !/^[a-z0-9-]+$/.test(ten || '')) { console.error('Cần <key> <số> <tên-file a-z0-9->'); process.exit(1); }
const ROOT = path.resolve(__dirname, '..'); const JSONP = path.join(ROOT, 'src/data/anh-nguon.json');
const x = JSON.parse(fs.readFileSync(`/tmp/anh/${key}.json`, 'utf8')).find(v => String(v.stt) === String(so));
if (!x) { console.error('Không có ảnh số ' + so); process.exit(1); }
const nguon = JSON.parse(fs.readFileSync(JSONP, 'utf8'));
if (nguon[ten]) { console.error('Tên ' + ten + ' đã có, đặt tên khác'); process.exit(1); }
const dup = Object.entries(nguon).find(([, v]) => v.trang_commons === x.trang);
if (dup) { console.error('Ảnh này đã dùng với tên ' + dup[0] + ', dùng lại tên đó'); process.exit(1); }
(async () => {
  const r = await fetch(x.anh, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; site-image-fetcher/1.0)' } });
  if (!r.ok) { console.error('Tải lỗi ' + r.status); process.exit(1); }
  const buf = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(`/tmp/anh/${ten}.jpg`, buf);
  const out = path.join(ROOT, 'public/images/thu-vien', ten + '.webp'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const info = await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  nguon[ten] = { title: x.title, tac_gia: x.tac_gia, giay_phep: x.giay_phep, link_giay_phep: x.link_giay_phep, trang_commons: x.trang,
    nguon_ten: x.nguon, lam_sang: lamSang, ...(vungKin ? { vung_kin: true } : {}), rong: info.width, cao: info.height };
  fs.writeFileSync(JSONP, JSON.stringify(nguon, null, 2) + '\n');
  console.log(`ok ${ten} (${info.width}x${info.height}) ${x.nguon} ${x.giay_phep}. Gốc: /tmp/anh/${ten}.jpg`);
  console.log(`Chèn: ![Chú thích](/images/thu-vien/${ten}.webp)`);
})();
