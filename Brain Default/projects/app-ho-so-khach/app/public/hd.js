// Hướng dẫn sử dụng: một nguồn nội dung (hd-data.js) cho tab "Hướng dẫn" của mọi tài khoản và nút "Hướng dẫn" trên các form qua link.
// Vẽ bằng DOM (không HTML inline vì CSP). Ảnh minh hoạ (nếu có) ở /hd/<khoá>/<tên>.png, chụp bằng dữ liệu giả.
import HD from './hd-data.js';

export const TEN = {chu: 'Chủ', quanly: 'Quản lý', tele: 'Tele', letan: 'Lễ tân', bacsi: 'Bác sĩ', ketoan: 'Kế toán', hcns: 'HCNS', kho: 'Kho',
  bg: 'Form bàn giao (chung)', bg_letan: 'Form lễ tân', cskh: 'CSKH', dieuduong: 'Điều dưỡng', tuvan: 'Tư vấn', dx: 'Đề xuất thu chi', pk: 'Phiếu xin xuất kho', pd: 'Duyệt phiếu',
  pv: 'Phỏng vấn', xem: 'Xem hồ sơ', tg: 'Bot Telegram'};
export const CO = k => !!HD[k];
export const tenCua = k => TEN[k] || HD[k]?.tieu || k;
// thứ tự hiện ở thanh chọn: tài khoản trước, form sau
const THU_TU = ['chu', 'quanly', 'tele', 'letan', 'bacsi', 'ketoan', 'hcns', 'kho', 'bg_letan', 'cskh', 'dieuduong', 'tuvan', 'bg', 'dx', 'pk', 'pd', 'pv', 'xem', 'tg'];
export const TAT_CA = () => [...THU_TU.filter(k => HD[k]), ...Object.keys(HD).filter(k => !THU_TU.includes(k))];

function veMot(h, k, cuon) {
  const d = HD[k]; if (!d) return [h('div', {class: 'card'}, h('p', {text: 'Chưa có hướng dẫn cho mục này.'}))];
  const id = m => `hd-${k}-${m.id}`;
  const anh = ten => h('figure', {class: 'hd-anh'}, h('img', {src: `/hd/${d.anh_dir || k}/${ten}.png`, alt: ten, loading: 'lazy'}));
  const muc = m => h('section', {class: 'card hd-muc', id: id(m)},
    h('h3', {text: m.tieu}),
    h('ol', {class: 'hd-buoc'}, (m.buoc || []).map(b => h('li', {text: b}))),
    m.luu?.length ? h('div', {class: 'hd-luu'}, h('b', {text: 'Lưu ý'}), h('ul', {}, m.luu.map(b => h('li', {text: b})))) : null,
    (m.anh || []).map(anh));
  const dau = h('div', {class: 'card'}, h('h2', {text: d.tieu}), (d.mo_dau || []).map(p => h('p', {class: 'muted', text: p})),
    h('div', {class: 'hd-ml'}, d.muc.map(m => h('button', {type: 'button', class: 'hd-ml-nut', text: m.tieu,
      onclick: () => (cuon || document).querySelector('#' + id(m))?.scrollIntoView({behavior: 'smooth', block: 'start'})}))));
  return [dau, ...d.muc.map(muc)];
}

// ds: danh sách khoá được xem. 1 khoá thì vẽ thẳng; nhiều khoá thì có thanh chọn ở trên.
export function ve(h, ds, cuon) {
  ds = (Array.isArray(ds) ? ds : [ds]).filter(k => HD[k]);
  if (ds.length <= 1) return veMot(h, ds[0], cuon);
  const than = h('div', {});
  const thanh = h('div', {class: 'card hd-chon'}, h('b', {text: 'Xem hướng dẫn cho: '}),
    ds.map(k => h('button', {type: 'button', class: 'hd-ml-nut', 'data-k': k, text: tenCua(k), onclick: () => chon(k)})));
  const chon = k => {
    for (const b of thanh.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k);
    than.replaceChildren(...veMot(h, k, cuon));
  };
  chon(ds[0]);
  return [thanh, than];
}

// Form qua link: nút nổi "Hướng dẫn" mở bảng hướng dẫn phủ màn hình
export function nutNoi(h, ds) {
  ds = (Array.isArray(ds) ? ds : [ds]).filter(k => HD[k]);
  if (!ds.length || document.querySelector('.hd-noi')) return;
  const mo = () => {
    const than = h('div', {class: 'hd-phu-than'});
    const nen = h('div', {class: 'hd-phu', onclick: e => { if (e.target === nen) nen.remove(); }},
      h('div', {class: 'hd-phu-bang'},
        h('div', {class: 'hd-phu-dau'}, h('b', {text: '📘 Hướng dẫn'}), h('button', {type: 'button', class: 'hd-phu-dong', text: '✕ Đóng', onclick: () => nen.remove()})),
        than));
    than.append(...ve(h, ds, than));
    document.body.append(nen);
  };
  document.body.append(h('button', {type: 'button', class: 'hd-noi', title: 'Hướng dẫn sử dụng', onclick: mo}, '📘 Hướng dẫn'));
}
