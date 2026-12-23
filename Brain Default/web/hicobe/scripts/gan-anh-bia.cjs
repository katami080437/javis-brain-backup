// Gắn ảnh bìa cho 1 bài: node scripts/gan-anh-bia.cjs <slug> <đường dẫn ảnh gốc>
// Tạo public/images/<slug>.webp (1280x720) + <slug>-sm.webp (720x405), thêm cover vào frontmatter.
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const [slug, src] = process.argv.slice(2);
if (!slug || !src) { console.error('Cần slug và ảnh'); process.exit(1); }
const root = path.join(__dirname, '..'); const md = path.join(root, 'src/content/bai-viet', slug + '.md');
if (!fs.existsSync(md)) { console.error('Không có bài ' + slug); process.exit(1); }
(async () => {
  await sharp(src).resize(1280, 720, { fit: 'cover' }).webp({ quality: 80 }).toFile(path.join(root, 'public/images', slug + '.webp'));
  await sharp(src).resize(720, 405, { fit: 'cover' }).webp({ quality: 75 }).toFile(path.join(root, 'public/images', slug + '-sm.webp'));
  let t = fs.readFileSync(md, 'utf8');
  if (/^cover:/m.test(t)) t = t.replace(/^cover:.*$/m, `cover: "${slug}"`);
  else t = t.replace(/^pubDate:/m, `cover: "${slug}"\npubDate:`);
  fs.writeFileSync(md, t); console.log('ok ' + slug);
})();
