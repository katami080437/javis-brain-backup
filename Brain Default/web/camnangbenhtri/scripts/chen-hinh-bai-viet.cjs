// Chèn hình minh hoạ vào bài viết theo scripts/vi-tri-hinh.json.
// Mỗi hình là một đoạn riêng: ![chú thích](/images/thu-vien/<ten>.webp), đặt sau KHỐI (đoạn/danh sách) chứa câu neo.
// Chạy lại an toàn: hình đã có trong bài thì bỏ qua. Không sửa chữ của bài.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'vi-tri-hinh.json'), 'utf8'));
const NGUON = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/anh-nguon.json'), 'utf8'));
let loi = 0;
for (const [slug, ds] of Object.entries(CFG.bai)) {
  const f = path.join(ROOT, 'src/content/bai-viet', slug + '.md');
  let lines = fs.readFileSync(f, 'utf8').split('\n');
  // Bỏ qua frontmatter khi tìm neo
  let start = 0;
  if (lines[0] === '---') start = lines.indexOf('---', 1) + 1;
  const them = [];
  for (const it of ds) {
    if (!NGUON[it.anh]) { console.error('THIEU ANH', slug, it.anh); loi++; continue; }
    const src = `/images/thu-vien/${it.anh}.webp`;
    if (lines.some(l => l.includes(src))) continue;
    const i = lines.findIndex((l, k) => k >= start && l.includes(it.sau));
    if (i < 0) { console.error('KHONG THAY NEO', slug, it.sau); loi++; continue; }
    let j = i;
    while (j + 1 < lines.length && lines[j + 1].trim() !== '' && !/^#/.test(lines[j + 1])) j++;
    const cap = (it.chu_thich || CFG.chu_thich[it.anh]).replace(/[\[\]]/g, '');
    them.push({ j, thu: it.thu_tu || 1, md: `![${cap}](${src})` });
  }
  // chèn từ dưới lên để chỉ số dòng không lệch; cùng vị trí thì theo thu_tu
  them.sort((a, b) => b.j - a.j || b.thu - a.thu);
  for (const t of them) lines.splice(t.j + 1, 0, '', t.md);
  fs.writeFileSync(f, lines.join('\n'));
  const n = lines.filter(l => l.includes('](/images/thu-vien/')).length;
  console.log(slug, '+' + them.length, '=> tong', n);
}
if (loi) process.exit(1);
