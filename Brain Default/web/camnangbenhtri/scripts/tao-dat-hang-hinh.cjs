// Sinh MỘT LẦN: gắn marker ô hình vào bài + viết anh-design/DAT-HANG-HINH.md từ scripts/o-hinh-ban-dau.json
// Chạy: node scripts/tao-dat-hang-hinh.cjs [--ghi-de]
//   - Ô thay ảnh Wikimedia: thêm title vào ảnh  ![chú thích](/images/thu-vien/x.webp "O-HINH: <mã>")
//   - Ô trống: thêm dòng  <!-- O-HINH: <mã> -->  ngay sau khối chứa câu neo (không hiện trên web)
// Chạy lại an toàn: marker đã có thì bỏ qua. DAT-HANG-HINH.md đã có thì KHÔNG ghi đè (bác sĩ có thể đã sửa nhãn), trừ khi --ghi-de.
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, 'o-hinh-ban-dau.json'), 'utf8')).bai;
const baiDir = path.join(root, 'src/content/bai-viet');
const outMd = path.join(root, 'anh-design/DAT-HANG-HINH.md');
const XEM = 'https://javis.srv2143864.hstgr.cloud/s/camnangbenhtri/bai-viet/';
const UU_TIEN_TOP = [
  ['benh-tri-la-gi-H2', 'Sơ đồ trĩ nội, trĩ ngoại gốc'],
  ['benh-tri-la-gi-H3', '4 độ trĩ nội, thay bảng có ảnh chụp thật đang bị làm mờ'],
  ['bi-tri-nen-an-gi-kieng-gi-H3', 'Thang phân Bristol tiếng Việt'],
  ['benh-tri-la-gi-H1', 'Đệm hậu môn bình thường và khi bị trĩ'],
  ['tri-tac-mach-huyet-khoi-H1', 'Trĩ tắc mạch, thay ảnh chụp thật đang bị làm mờ'],
  ['cac-phuong-phap-dieu-tri-benh-tri-H1', 'Bậc thang điều trị'],
  ['bien-chung-benh-tri-de-lau-H5', 'Dấu hiệu phải đi khám ngay'],
  ['dau-hieu-benh-tri-khi-nao-can-di-kham-H2', 'Dấu hiệu nên đi khám sớm'],
  ['tri-co-bien-thanh-ung-thu-khong-H4', 'Gợi ý trĩ và dấu hiệu cần kiểm tra kỹ'],
  ['bi-tri-nen-an-gi-kieng-gi-H1', 'Nên ăn gì: chủ đề được tìm nhiều'],
];
const ghiDe = process.argv.includes('--ghi-de');

const loi = [];
const viTri = {}; // ma -> {sau, tieuDe}
for (const [slug, os] of Object.entries(spec)) {
  const f = path.join(baiDir, slug + '.md');
  let lines = fs.readFileSync(f, 'utf8').split('\n');
  const title = (lines.find(l => /^title:/.test(l)) || '').replace(/^title:\s*/, '').replace(/^["']|["']$/g, '');
  spec[slug].tieu_de = title;
  for (const o of os) {
    if (!o.ma.startsWith(slug + '-H')) loi.push(`${o.ma}: mã không bắt đầu bằng slug bài`);
    const daCo = lines.findIndex(l => l.includes(`O-HINH: ${o.ma}"`) || l.includes(`<!-- O-HINH: ${o.ma} -->`));
    if (daCo >= 0) continue;
    if (o.kieu === 'thay') {
      const re = new RegExp(`^!\\[([^\\]]*)\\]\\(/images/thu-vien/${o.anh}\\.webp\\)\\s*$`);
      const i = lines.findIndex(l => re.test(l));
      if (i < 0) { loi.push(`${o.ma}: không thấy ảnh ${o.anh} (chưa gắn mã) trong ${slug}.md`); continue; }
      lines[i] = lines[i].replace(/\)\s*$/, ` "O-HINH: ${o.ma}")`);
    } else {
      const i = lines.findIndex(l => l.includes(o.sau));
      if (i < 0) { loi.push(`${o.ma}: không thấy câu neo "${o.sau}" trong ${slug}.md`); continue; }
      let j = i;
      if (!/^#/.test(lines[i])) while (j + 1 < lines.length && lines[j + 1].trim() !== '') j++;
      lines.splice(j + 1, 0, '', `<!-- O-HINH: ${o.ma} -->`);
    }
  }
  // gom dòng trống thừa
  const txt = lines.join('\n').replace(/\n{3,}/g, '\n\n');
  fs.writeFileSync(f, txt);
  lines = txt.split('\n');
  // kiểm thứ tự + lấy câu "nằm sau"
  let truoc = -1;
  for (const o of os) {
    const i = lines.findIndex(l => l.includes(`O-HINH: ${o.ma}"`) || l.includes(`<!-- O-HINH: ${o.ma} -->`));
    if (i < 0) { loi.push(`${o.ma}: thiếu marker sau khi gắn`); continue; }
    if (i <= truoc) loi.push(`${o.ma}: thứ tự H không khớp vị trí trong bài`);
    truoc = i;
    let k = i - 1;
    while (k >= 0 && (!lines[k].trim() || /^!\[|^<!--/.test(lines[k].trim()))) k--;
    let cau = lines[k].trim().replace(/\*\*/g, '');
    if (cau.length > 140) cau = cau.slice(0, 137).replace(/\s+\S*$/, '') + '...';
    let tieuDe = '';
    for (let h = i; h >= 0; h--) if (/^#{2,3} /.test(lines[h])) { tieuDe = lines[h].replace(/^#+\s*/, ''); break; }
    viTri[o.ma] = { sau: cau, tieuDe };
  }
}
if (loi.length) { console.error('LỖI:\n- ' + loi.join('\n- ')); process.exit(1); }

if (fs.existsSync(outMd) && !ghiDe) { console.log('Đã gắn marker. DAT-HANG-HINH.md đã có, không ghi đè (thêm --ghi-de nếu muốn sinh lại).'); process.exit(0); }

const tatCa = Object.values(spec).flat();
const tim = ma => tatCa.find(o => o.ma === ma);
const soDung = ma => 1 + tatCa.filter(o => o.dung_chung === ma).length;
const tong = tatCa.length, chung = tatCa.filter(o => o.dung_chung).length;
const L = [];
L.push('# Đặt hàng hình trong bài - Cẩm nang bệnh trĩ', '');
L.push('> Mỗi ô hình có một **mã**. Designer đặt **tên file = mã ô** (ví dụ `benh-tri-la-gi-H2.png`), bỏ vào `anh-design/trong-bai/`, rồi chạy `node scripts/thay-anh-trong-bai.cjs` và `npm run xem-thu`. Hình tự vào đúng chỗ. Xem thêm `anh-design/HUONG-DAN.md`.', '');
L.push('**Quy cách chung:** ngang 1200px (tối thiểu 1200, lớn hơn script tự thu nhỏ), PNG hoặc JPG. Không cao quá tỉ lệ 4:3 trừ khi ghi khác (web giới hạn chiều cao hình). Chữ trong hình đủ to để đọc trên điện thoại (hình thu còn khoảng 360px ngang): tiêu đề từ 48px, nhãn từ 28-32px. Màu và font theo thương hiệu Bệnh viện Đại Nam, nền sáng. Không dùng ảnh chụp bệnh nhân thật, không vẽ chi tiết gây sợ.', '');
L.push('**Nhãn y khoa: CẦN BÁC SĨ DUYỆT.** Mọi ô ghi "Cần bác sĩ duyệt: Có" phải được bác sĩ đọc lại nhãn trước khi đưa designer (hoặc duyệt bản vẽ trước khi chạy script). Bác sĩ sửa nhãn trực tiếp trong file này. Nội dung nhãn đã bám theo bài viết và nguồn NHS, NIDDK, MedlinePlus mà bài trích.', '');
L.push(`**Tổng:** ${tong} ô hình trên 14 bài. ${chung} ô dùng chung bản vẽ của ô khác, nên designer chỉ cần vẽ **${tong - chung} hình**.`, '');
L.push('Link xem thử dạng `.../bai-viet/<slug>.html` (dạng `/bai-viet/<slug>/` của bản xem thử trả 404).', '');
L.push('## Tổng số ô theo bài', '');
L.push('| Bài | Số ô | Cần vẽ mới | Đang có ảnh Wikimedia | Ô trống |', '|---|---|---|---|---|');
for (const [slug, os] of Object.entries(spec)) {
  L.push(`| [${spec[slug].tieu_de}](${XEM}${slug}.html) | ${os.length} | ${os.filter(o => !o.dung_chung).length} | ${os.filter(o => o.kieu === 'thay').length} | ${os.filter(o => o.kieu === 'trong').length} |`);
}
L.push(`| **Tổng** | **${tong}** | **${tong - chung}** | **${tatCa.filter(o => o.kieu === 'thay').length}** | **${tatCa.filter(o => o.kieu === 'trong').length}** |`, '');
L.push('## 10 ô nên làm trước', '');
UU_TIEN_TOP.forEach(([ma, ly], i) => {
  const o = tim(ma); const n = soDung(ma);
  L.push(`${i + 1}. \`${ma}\` - ${o.loai}. ${ly}.${n > 1 ? ` Một bản vẽ phủ ${n} ô.` : ''}`);
});
L.push('', '## Chi tiết từng ô', '');
for (const [slug, os] of Object.entries(spec)) {
  L.push(`## ${spec[slug].tieu_de}`, '', `Slug: \`${slug}\` - Xem thử: ${XEM}${slug}.html`, '');
  for (const o of os) {
    const v = viTri[o.ma];
    L.push(`### ${o.ma}`, '');
    L.push(`- **Loại:** ${o.loai}`);
    L.push(`- **Ưu tiên:** ${o.uu_tien}`);
    L.push(`- **Tình trạng:** ${o.kieu === 'thay' ? `Đang dùng ảnh Wikimedia (\`${o.anh}\`), cần vẽ lại bản tiếng Việt` : 'Trống, chưa có hình'}`);
    L.push(`- **Vị trí:** mục "${v.tieuDe}", ngay sau đoạn: "${v.sau}"`);
    L.push(`- **Kích thước:** ngang 1200px, tỉ lệ gợi ý ${o.ti_le}`);
    if (o.dung_chung) {
      L.push(`- **Dùng chung bản vẽ:** ${o.dung_chung}`);
      L.push(`- **Cần vẽ:** ${o.mo_ta} Không cần nộp file riêng; nếu muốn bản riêng cho ô này thì nộp file \`${o.ma}.png\`.`);
    } else {
      L.push(`- **Cần vẽ:** ${o.mo_ta}`);
      if (o.nhan.length) { L.push('- **Nhãn tiếng Việt (ghi đúng chính tả):**'); for (const n of o.nhan) L.push(`  - ${n}`); }
      const n = soDung(o.ma); if (n > 1) L.push(`- **Bản vẽ này dùng cho ${n} ô:** ${[o.ma, ...tatCa.filter(x => x.dung_chung === o.ma).map(x => x.ma)].join(', ')}`);
    }
    L.push(`- **Cần bác sĩ duyệt:** ${o.y_khoa ? 'Có' : 'Không'}`);
    L.push(`- **Chú thích trên web:** ${o.chu_thich}`);
    L.push(`- **Tên file nộp:** \`${o.dung_chung ? o.dung_chung : o.ma}.png\``, '');
  }
}
fs.writeFileSync(outMd, L.join('\n'));
console.log(`Đã gắn ${tong} marker và viết ${path.relative(root, outMd)} (${tong - chung} hình cần vẽ).`);
