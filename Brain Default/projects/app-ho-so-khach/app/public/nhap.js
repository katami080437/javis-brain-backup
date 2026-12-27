// Bản nháp form (chủ 27/12): đang điền dở thoát ra, vào lại không phải điền lại từ đầu.
// Lưu trong chính máy đang dùng (localStorage), MÃ HOÁ bằng khoá của link (AES-GCM) nên máy dùng chung
// cũng không đọc được nội dung. Không lưu tệp/ảnh (trình duyệt không cho), không lưu ô SĐT.
// Gửi xong thì xoá nháp. Nháp quá 3 ngày tự bỏ.
import * as C from './crypto.js';

const HAN = 3 * 86400e3;
const te = new TextEncoder(), td = new TextDecoder();
const BO_KIEU = new Set(['file', 'button', 'submit', 'reset', 'search', 'password', 'hidden']);

// goc: khung chứa các ô; K: khoá AES của link; ten: tên form (mỗi form 1 nháp)
// them(): trạng thái thêm cần giữ (vd id khách đang tích); bo(el): ô không lưu
export function taoNhap({goc, K, ten, them = () => ({}), bo = () => false}) {
  const khoa = `nhap:${location.pathname.split('/').pop()}:${ten}`;
  let tat = false, hen = null;
  const cacO = () => {
    const ds = [...goc.querySelectorAll('input,select,textarea')].filter(el =>
      !BO_KIEU.has(el.type) && !el.closest('[data-bo-nhap]') && !/sdt|dien_thoai/i.test(el.id || '') && el.type !== 'tel' && !bo(el));
    let i = 0;
    return ds.map(el => [el.id || '#' + (i++), el]);
  };
  const doc = () => {
    const v = {};
    for (const [k, el] of cacO()) {
      if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) v[k] = true; }
      else if (el.value && !el.readOnly) v[k] = el.value;
    }
    return v;
  };
  const luuNgay = async () => {
    clearTimeout(hen); hen = null;
    if (tat || !K) return;
    const v = doc(), t = them() || {};
    if (!Object.keys(v).length && !Object.values(t).some(Boolean)) { localStorage.removeItem(khoa); return; }
    try {
      const iv = C.ngauNhien(12);
      const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K, te.encode(JSON.stringify({v, t}))));
      if (!tat) localStorage.setItem(khoa, JSON.stringify({luc: Date.now(), iv: C.b64(iv), ct: C.b64(ct)}));
    } catch {}
  };
  const luu = () => { if (tat) return; clearTimeout(hen); hen = setTimeout(luuNgay, 500); };
  goc.addEventListener('input', luu, true);
  goc.addEventListener('change', luu, true);
  const khiAn = () => { if (hen) luuNgay(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) khiAn(); });
  addEventListener('pagehide', khiAn);

  return {
    luu, luuNgay,
    // đọc nháp: {v, t, luc} hoặc null
    async doc() {
      try {
        const s = JSON.parse(localStorage.getItem(khoa) || 'null');
        if (!s) return null;
        if (Date.now() - s.luc > HAN) { localStorage.removeItem(khoa); return null; }
        const o = JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(s.iv)}, K, C.unb64(s.ct))));
        return {...o, luc: s.luc};
      } catch { localStorage.removeItem(khoa); return null; }
    },
    // điền lại các ô, bắn sự kiện để form tự tính lại (tổng tiền, ẩn hiện ô...)
    dien(v) {
      // điền lần lượt từng ô như người gõ (ô chọn loại việc điền trước thì các ô phụ mới hiện ra)
      let n = 0;
      for (const [k, el] of cacO()) {
        if (!(k in v) || el.disabled || el.readOnly) continue;
        if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) continue; el.checked = true; }
        else if (el.value === v[k]) continue; else el.value = v[k];
        n++; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true}));
      }
      return n;
    },
    // gửi xong / bấm xoá nháp
    xoa() { clearTimeout(hen); hen = null; localStorage.removeItem(khoa); },
    tamDung(b) { tat = b; if (b) { clearTimeout(hen); hen = null; } },
  };
}

// dòng báo "đã khôi phục" + nút xoá nháp
export function baoNhap(h, luc, xoa) {
  const gio = new Date(luc).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hour12: false});
  const el = h('div', {class: 'bg-nhap'},
    h('span', {text: `Đã mở lại phần đang điền dở (lưu lúc ${gio}). Ảnh, tệp đã chọn thì phải chọn lại. `}),
    h('button', {type: 'button', class: 'btn phu', text: 'Xoá, điền lại từ đầu', onclick: () => { xoa(); location.reload(); }}));
  return el;
}
