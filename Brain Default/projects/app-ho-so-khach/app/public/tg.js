// Mini App Telegram: nhân viên mở form trong bot, không cần giữ link.
// Máy giữ 1 cặp khoá riêng (không xuất được, nằm trong IndexedDB). Quản lý duyệt 1 lần:
// trình duyệt quản lý niêm phong khoá link cho khoá công khai của máy này, máy chủ chỉ cất gói đã niêm phong.
import * as C from './crypto.js';
import {datIcon} from './fav.js';
datIcon('BG', '#475569');
// append/replaceChildren gốc biến null thành chữ "null": lọc bỏ giá trị rỗng
for (const fn of ['append', 'prepend', 'replaceChildren']) {
  const goc = Element.prototype[fn];
  if (goc.__loc) continue;
  const moi = function (...kids) { return goc.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  moi.__loc = true; Element.prototype[fn] = moi;
}
const $ = document.getElementById('tg');
import * as HDN from './hd.js';
const h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else (k === 'style' ? el.style.cssText = v : el.setAttribute(k, v === true ? '' : v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
};
const the = (...k) => $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Mở phiếu'}), ...k));
const init = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData') || sessionStorage.getItem('tg_init') || '';
if (init) sessionStorage.setItem('tg_init', init);
history.replaceState(null, '', location.pathname);
const post = async (u, b) => {
  const r = await fetch(u, {method: 'POST', headers: {'content-type': 'application/json', 'x-hoso': '1'}, body: JSON.stringify({init, ...b})});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
// khoá máy trong IndexedDB (khoá riêng không xuất ra được)
const moDb = () => new Promise((ok, fail) => { const r = indexedDB.open('tg_may', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
const dbLam = async (fn) => { const db = await moDb(); return new Promise((ok, fail) => { const t = db.transaction('k', 'readwrite'); const r = fn(t.objectStore('k')); t.oncomplete = () => ok(r?.result); t.onerror = () => fail(t.error); }); };
async function khoaMay() {
  let kp = await dbLam(s => s.get('kp')).catch(() => null);
  if (!kp?.privateKey) {
    kp = await crypto.subtle.generateKey({...C.RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])}, false, ['encrypt', 'decrypt']);
    await dbLam(s => s.put(kp, 'kp'));
  }
  return {priv: kp.privateKey, pub: JSON.stringify(await crypto.subtle.exportKey('jwk', kp.publicKey))};
}
const VAI = [['tele', 'Telesale'], ['ctv', 'CTV (cộng tác viên tele)'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng'], ['cskh', 'CSKH'], ['kho', 'Kho'], ['hcns', 'Phòng HCNS'], ['ketoan', 'Kế toán'], ['quanly', 'Quản lý (nhận báo đề xuất)']];
function formKhai(may, ten_tg, ghiChu) {
  const oTen = h('input', {type: 'text', autocomplete: 'name', placeholder: 'Họ tên đầy đủ', value: ten_tg || '', maxlength: 60});
  const oVai = h('select', {}, h('option', {value: '', text: '-- Chọn bộ phận --'}), VAI.map(([v, t]) => h('option', {value: v, text: t})));
  const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi xin duyệt'});
  const oMa = h('input', {type: 'text', inputmode: 'numeric', maxlength: 6, placeholder: 'Mã 6 số'});
  const khoiMa = h('div', {hidden: true}, h('label', {class: 'o', text: 'Mã gắn (lấy ở tab Đề xuất trong app quản lý)'}), oMa);
  oVai.addEventListener('change', () => { khoiMa.hidden = oVai.value !== 'quanly'; nut.textContent = oVai.value === 'quanly' ? 'Gắn nhận báo' : 'Gửi xin duyệt'; });
  nut.onclick = async () => {
    loi.textContent = '';
    if (oTen.value.trim().length < 2) return loi.textContent = 'Ghi họ tên của bạn';
    if (!oVai.value) return loi.textContent = 'Chọn bộ phận';
    if (oVai.value === 'quanly' && !/^\d{6}$/.test(oMa.value.trim())) return loi.textContent = 'Nhập mã 6 số';
    nut.disabled = true;
    try { const r = await post('/api/tg/xin', {ten: oTen.value.trim(), vai: oVai.value, pub: may.pub, ma: oMa.value.trim()}); r.ql ? daGanQl() : choDuyet(); }
    catch (e) { loi.textContent = e.message; nut.disabled = false; }
  };
  the(ghiChu ? h('p', {class: 'm', text: ghiChu}) : null,
    h('p', {class: 'm', text: 'Lần đầu dùng trên máy này: ghi tên và bộ phận để quản lý duyệt. Duyệt xong bot sẽ nhắn bạn.'}),
    h('div', {}, h('label', {class: 'o', text: 'Họ tên'}), oTen), h('div', {}, h('label', {class: 'o', text: 'Bộ phận'}), oVai), khoiMa, loi, nut);
}
const daGanQl = () => the(h('p', {class: 'm', text: 'Đã gắn Telegram này để nhận báo đề xuất. Đề xuất mới của nhân sự sẽ được bot nhắn riêng ở đây. Duyệt trong app quản lý, tab Đề xuất.'}));
const choDuyet = () => the(h('p', {class: 'm', text: 'Đã gửi. Chờ quản lý duyệt, bot sẽ nhắn khi xong. Sau đó đóng mục này và bấm "Mở phiếu" lại.'}));
async function chay() {
  if (!init) return the(h('p', {class: 'loi', text: 'Trang này chỉ mở được từ nút "Mở phiếu" trong bot Telegram.'}));
  let may;
  try { may = await khoaMay(); } catch { return the(h('p', {class: 'loi', text: 'Máy không lưu được khoá (trình duyệt chặn bộ nhớ). Cập nhật Telegram rồi thử lại.'})); }
  let r;
  try { r = await post('/api/tg/vao', {pub: may.pub}); } catch (e) { return the(h('p', {class: 'loi', text: e.message})); }
  if (r.trang_thai === 'can_khai') return formKhai(may, r.ten_tg);
  if (r.trang_thai === 'may_moi') return formKhai(may, r.ten, 'Bạn đang mở trên máy mới (hoặc Telegram đã cài lại). Gửi lại để quản lý duyệt máy này.');
  if (r.trang_thai === 'cho') return choDuyet();
  if (r.trang_thai === 'ql') return daGanQl();
  if (r.trang_thai === 'doi_khoa') return the(h('p', {class: 'm', text: 'Quản lý vừa đổi khoá form. Chờ quản lý mở app một lần là dùng lại được, rồi bấm "Mở phiếu" lại.'}));
  try {
    const {k} = await C.moNiemPhong(r.k_env, 'tb', may.priv);
    location.replace(`/bg/${r.token}#${k}`);
  } catch { formKhai(may, r.ten, 'Máy này không mở được khoá (có thể đã xoá dữ liệu Telegram). Gửi lại để quản lý duyệt.'); }
}
chay();
HDN.nutNoi(h, ['tg']);
