// Form kế toán (chủ 27/12: chuyển tài khoản kế toán sang form, mở trong Telegram như các bộ phận khác).
// Dùng chung màn Đối chiếu / Công nợ với tài khoản kế toán (kt.js). Nội dung phiếu giải mã bằng khoá K sau dấu # của link;
// ảnh bill mở bằng khoá riêng kế toán, khoá này được chủ mã bằng K nên máy chủ không đọc được.
import * as C from './crypto.js';
import * as GT from './giayto.js';
import {taoKeToan} from './kt.js';



const khongDauVN = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const gioPhut = t => new Date(t).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Ho_Chi_Minh'});

export async function moKeToan({GOC, thanhTab, $, h, api, K, KID, dl, HDN}) {
  // CSP chỉ cho CSS từ tệp (style-src 'self'), nên nạp bằng thẻ link
  if (!document.getElementById('kt-css')) document.head.append(Object.assign(document.createElement('link'), {id: 'kt-css', rel: 'stylesheet', href: '/bg-kt.css'}));
  const card = (...kids) => h('div', {class: 'card'}, ...kids);
  const loi = msg => h('div', {class: 'err', text: msg});
  const truong = (nhan, input) => h('div', {}, h('label', {text: nhan}), input);
  const nhap = (name, attrs = {}) => h('input', {name, autocomplete: 'off', ...attrs});
  const nutGui = (text, fn, sec) => {
    const b = h('button', {class: 'btn' + (sec ? ' sec' : ''), type: 'button', text});
    b.addEventListener('click', async () => {
      const cu = b.textContent; b.disabled = true; b.textContent = 'Đang xử lý...';
      try { await fn(); } catch (e) { alert(e.message || e); } finally { if (b.isConnected) { b.disabled = false; b.textContent = cu; } }
    });
    return b;
  };
  const td = new TextDecoder();
  const moK = async e => JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, K, C.unb64(e.ct))));
  let priv = null;
  if (dl.kt_k) try { priv = await C.nhapBiMat(await moK(dl.kt_k)); } catch { priv = null; }
  const U = {h, card, loi, nutGui, truong, nhap, chuanMa: s => GT.chuanMa(s), khongDauVN, gioPhut, kid: KID,
    doiKhoa: 'Xin quản lý gửi lại link kế toán mới.',
    get: duoi => api('GET', '/kt' + duoi), post: (duoi, b) => api('POST', '/kt' + duoi, b),
    giai: async e => { if (!e || e.kid !== KID) return null; try { return await moK(e); } catch { return null; } },
    moBill: async env => { if (!priv) throw new Error('Chưa mở được ảnh bill: nhờ chủ mở tab Bàn giao trên app một lần để cấp khoá xem bill.'); return C.moNiemPhong(env, 'kt', priv); }};
  const M = taoKeToan(U);

  const goc = h('div', {class: 'kt-goc'});
  $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Kế toán'}), h('div', {class: 'm', text: dl.nguoi || dl.ten})), goc);
  $.hidden = false;
  const TAB = [['dc', 'Đối chiếu', 'Doanh thu theo ngày', () => M.manDoiChieu()], ['cn', 'Công nợ', 'Khách còn nợ, thiếu bill', () => M.manCongNo()],
    ...(Date.now() < Date.parse('2027-01-01T00:00:00+07:00') ? [['luong', 'Tính lương', 'Khách đã làm cả tháng (tạm)', () => M.manLuong()]] : []),
    ['dx', 'Đề xuất', 'Thu chi, công việc', () => { if (!dxEl) { dxEl = h('div', {}); import('./bg-dx.js').then(m => m.moDeXuat({el: dxEl, h, api, K, KID, dl})).catch(e => dxEl.replaceChildren(loi(e.message))); } return dxEl; }],
    // chủ 29/12: TP HCNS giao việc cho kế toán, kế toán báo tiến độ / xin gia hạn ở đây
    ['cv', 'Công việc', 'Việc được giao, hạn chót', () => { const el = h('div', {}); import('./bg-cv.js').then(m => m.moCongViec({el, h, api, dl: {...dl, soat: new URLSearchParams(location.search).has('soat')}})).catch(e => el.replaceChildren(loi(e.message))); return el; }],
    ['hd', 'Hướng dẫn', 'Cách dùng', () => HDN.ve(h, 'ketoan')]];
  let dxEl = null;
  const mo = t => {
    for (const b of thanhTab.children) { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    goc.replaceChildren(...[].concat(TAB.find(x => x[0] === t)[3]()));
  };
  thanhTab.replaceChildren(...TAB.map(([t, ten, phu]) => h('button', {type: 'button', role: 'tab', 'data-t': t, onclick: () => mo(t)}, h('span', {class: 'tx'}, h('b', {text: ten}), h('small', {text: phu})))));
  thanhTab.hidden = false;
  if (!priv) goc.before(h('div', {class: 'loi', text: 'Chưa có khoá xem ảnh bill cho form kế toán. Vẫn đối chiếu được số; muốn xem bill thì nhờ chủ mở tab Bàn giao trên app một lần.'}));
  mo(new URLSearchParams(location.search).has('cv') ? 'cv' : 'dc');
}
