// Remark plugin: đoạn markdown CHỈ gồm 1 ảnh trỏ vào /images/thu-vien/<ten>.webp
//   ![Chú thích tiếng Việt](/images/thu-vien/<ten>.webp)
// được đổi thành <figure> có chú thích + dòng nguồn lấy từ src/data/anh-nguon.json.
// Ảnh có "lam_sang": true (ảnh chụp bệnh nhân/nội soi/sau mổ) bị làm mờ, bấm mới hiện.
// Ô hình đặt hàng designer: title "O-HINH: <mã>" -> figure có id và data-o-hinh = mã.
//   ![Chú thích](/images/thu-vien/x.webp "O-HINH: <mã>")   (đang dùng ảnh Wikimedia)
//   ![Chú thích](/images/design/<mã>.webp "O-HINH: <mã>")  (ảnh designer, dòng nguồn "Ảnh: Ban biên tập",
//   kích thước đọc từ src/data/anh-design.json do scripts/thay-anh-trong-bai.cjs ghi)
// Ô còn trống là comment <!-- O-HINH: <mã> --> trong md, không hiện trên web.
import fs from 'node:fs';
import path from 'node:path';

const JSON_PATH = path.resolve(process.cwd(), 'src/data/anh-nguon.json');
const PREFIX = '/images/thu-vien/';
const PREFIX_DESIGN = '/images/design/';
const DESIGN_JSON = path.resolve(process.cwd(), 'src/data/anh-design.json');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function loadNguon() {
  try { return JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')); } catch { return {}; }
}
function loadDesign() {
  try { return JSON.parse(fs.readFileSync(DESIGN_JSON, 'utf8')); } catch { return {}; }
}
const maOHinh = title => { const m = /^O-HINH:\s*([a-z0-9-]+-H\d+)\s*$/.exec(title || ''); return m ? m[1] : ''; };
const attrMa = ma => (ma ? ` id="${esc(ma)}" data-o-hinh="${esc(ma)}"` : '');

export function figureDesignHtml(ten, chuThich, d, ma) {
  const size = d && d.rong && d.cao ? ` width="${d.rong}" height="${d.cao}"` : '';
  return `<figure class="hinh hinh-design"${attrMa(ma)}><div class="hinh-khung"><img src="${PREFIX_DESIGN}${esc(ten)}.webp" alt="${esc(chuThich)}"${size} loading="lazy" decoding="async" /></div><figcaption>${esc(chuThich)}<span class="hinh-nguon">Ảnh: Ban biên tập</span></figcaption></figure>`;
}

export function figureHtml(ten, chuThich, n, ma = '') {
  const src = `${PREFIX}${ten}.webp`;
  const lamSang = !!n.lam_sang;
  const lic = n.link_giay_phep ? `<a href="${esc(n.link_giay_phep)}" rel="license nofollow noopener" target="_blank">${esc(n.giay_phep)}</a>` : esc(n.giay_phep);
  const nguon = `<span class="hinh-nguon">Ảnh: ${esc(n.tac_gia)}, ${lic}, <a href="${esc(n.trang_commons)}" rel="nofollow noopener" target="_blank">${esc(n.nguon_ten || 'Wikimedia Commons')}</a></span>`;
  const size = n.rong && n.cao ? ` width="${n.rong}" height="${n.cao}"` : '';
  // vung_kin: ảnh thật vùng kín. KHÔNG có src trong HTML (Google/máy quét quảng cáo không thấy ảnh),
  // chỉ tải khi người đọc bấm. Không bao giờ dùng làm ảnh bìa/og:image.
  const vungKin = !!n.vung_kin;
  const nut = vungKin
    ? `<button type="button" class="hinh-mo" onclick="var f=this.closest('figure'),i=f.querySelector('img');i.src=i.dataset.src;f.classList.add('hien')"><b>Ảnh y khoa thật - bấm để xem</b><small>Ảnh lâm sàng vùng kín, chỉ mang tính y khoa. Cân nhắc trước khi xem</small></button>`
    : lamSang
    ? `<button type="button" class="hinh-mo" onclick="this.closest('figure').classList.add('hien')"><b>Ảnh y khoa thật - bấm để xem</b><small>Ảnh chụp lâm sàng, có thể gây khó chịu</small></button>`
    : '';
  const img = vungKin
    ? `<img data-src="${src}" alt="Ảnh y khoa minh hoạ tổn thương (ẩn, bấm để xem)"${size} decoding="async" />`
    : `<img src="${src}" alt="${esc(chuThich)}"${size} loading="lazy" decoding="async" />`;
  const cls = vungKin ? ' hinh-lam-sang hinh-vung-kin' : lamSang ? ' hinh-lam-sang' : '';
  return `<figure class="hinh${cls}"${attrMa(ma)}><div class="hinh-khung">${img}${nut}</div><figcaption>${esc(chuThich)}${nguon}</figcaption></figure>`;
}

export default function remarkHinhYKhoa() {
  return (tree, file) => {
    const nguon = loadNguon();
    const design = loadDesign();
    const walk = node => {
      if (!node.children) return;
      // ô trống <!-- O-HINH: mã --> chỉ để định vị trong md, không đưa ra HTML
      node.children = node.children.filter(ch => !(ch.type === 'html' && /^<!--\s*O-HINH:[^>]*-->\s*$/.test(ch.value.trim())));
      node.children = node.children.map(ch => {
        if (ch.type === 'paragraph') {
          const kids = ch.children.filter(k => !(k.type === 'text' && !k.value.trim()));
          if (kids.length === 1 && kids[0].type === 'image' && kids[0].url.startsWith(PREFIX)) {
            const ten = kids[0].url.slice(PREFIX.length).replace(/\.webp$/, '');
            const n = nguon[ten];
            if (!n) throw new Error(`[remark-hinh-y-khoa] Ảnh "${ten}" chưa có trong src/data/anh-nguon.json (${file.path || ''})`);
            const cap = kids[0].alt || '';
            if (!cap.trim()) throw new Error(`[remark-hinh-y-khoa] Ảnh "${ten}" thiếu chú thích (${file.path || ''})`);
            return { type: 'html', value: figureHtml(ten, cap, n, maOHinh(kids[0].title)) };
          }
          if (kids.length === 1 && kids[0].type === 'image' && kids[0].url.startsWith(PREFIX_DESIGN)) {
            const ten = kids[0].url.slice(PREFIX_DESIGN.length).replace(/\.webp$/, '');
            const cap = kids[0].alt || '';
            if (!cap.trim()) throw new Error(`[remark-hinh-y-khoa] Ảnh design "${ten}" thiếu chú thích (${file.path || ''})`);
            return { type: 'html', value: figureDesignHtml(ten, cap, design[ten], maOHinh(kids[0].title)) };
          }
        }
        walk(ch);
        return ch;
      });
    };
    walk(tree);
  };
}
