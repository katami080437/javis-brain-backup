// Thay ảnh bìa từ designer: bỏ file vào anh-design/bia/<slug>.(jpg|jpeg|png|webp)
// Chạy: node scripts/thay-anh-design.cjs  -> gắn cover cho từng bài, chuyển file gốc sang anh-design/da-thay/
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'); const inDir = path.join(root, 'anh-design/bia'); const done = path.join(root, 'anh-design/da-thay');
const files = fs.readdirSync(inDir).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
if (!files.length) { console.log('Không có ảnh mới trong anh-design/bia'); process.exit(0); }
for (const f of files) {
  const slug = f.replace(/\.[^.]+$/, '').trim().toLowerCase();
  try {
    execFileSync('node', [path.join(__dirname, 'gan-anh-bia.cjs'), slug, path.join(inDir, f)], { stdio: 'inherit' });
    fs.renameSync(path.join(inDir, f), path.join(done, new Date().toISOString().slice(0, 10) + '-' + f));
  } catch (e) { console.log('LỖI ' + f + ': tên file phải đúng slug bài'); }
}
