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
// mở từ nút "Mở hồ sơ" của bot nhóm: t.me/<bot>?startapp=<mã KH>
const startP = (new URLSearchParams(location.hash.slice(1)).get('tgWebAppStartParam') || new URLSearchParams(init).get('start_param') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
// đổi tên miền: trang cũ nhận khoá máy mới (chuyen) để niêm phong lại; trang mới nhận kc=1 khi máy chưa từng dùng địa chỉ cũ
const HS = new URLSearchParams(location.hash.slice(1)), CHUYEN = HS.get('chuyen') || '', KHONG_CU = HS.get('kc') === '1';
history.replaceState(null, '', location.pathname);
const post = async (u, b) => {
  const r = await fetch(u, {method: 'POST', headers: {'content-type': 'application/json', 'x-hoso': '1'}, body: JSON.stringify({init, ...b})});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.loi || 'Lỗi ' + r.status); e.code = r.status; throw e; }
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
const VAI = [['tele', 'Telesale'], ['ctv', 'CTV (cộng tác viên tele)'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng'], ['cskh', 'CSKH'], ['kho', 'Kho'], ['hcns', 'Phòng HCNS'], ['ketoan', 'Kế toán'], ['ceo', 'CEO'], ['chu_tra', 'Chủ (tra cứu hồ sơ)'], ['quanly', 'Quản lý (nhận báo đề xuất)']];
function formKhai(may, ten_tg, ghiChu, vai0 = '') {
  const oTen = h('input', {type: 'text', autocomplete: 'name', placeholder: 'Họ tên đầy đủ', value: ten_tg || '', maxlength: 60});
  const oVai = h('select', {}, h('option', {value: '', text: '-- Chọn bộ phận --'}), VAI.map(([v, t]) => h('option', {value: v, text: t})));
  const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi xin duyệt'});
  const oMa = h('input', {type: 'text', inputmode: 'numeric', maxlength: 6, placeholder: 'Mã 6 số'});
  const nhanMa = h('label', {class: 'o', text: 'Mã gắn (lấy ở tab Đề xuất trong app quản lý)'});
  const khoiMa = h('div', {hidden: true}, nhanMa, oMa);
  const coMa = () => ['quanly', 'chu_tra'].includes(oVai.value);
  const doiVai = () => { khoiMa.hidden = !coMa(); nhanMa.textContent = oVai.value === 'chu_tra' ? 'Mã gắn (lấy trong app chủ: tab Tra cứu, mục Tra cứu trên Telegram)' : 'Mã gắn (lấy ở tab Đề xuất trong app quản lý)'; nut.textContent = oVai.value === 'quanly' ? 'Gắn nhận báo' : oVai.value === 'chu_tra' ? 'Gắn máy này' : 'Gửi xin duyệt'; };
  oVai.addEventListener('change', doiVai);
  if (vai0) { oVai.value = vai0; setTimeout(doiVai); }
  nut.onclick = async () => {
    loi.textContent = '';
    if (oTen.value.trim().length < 2) return loi.textContent = 'Ghi họ tên của bạn';
    if (!oVai.value) return loi.textContent = 'Chọn bộ phận';
    if (coMa() && !/^\d{6}$/.test(oMa.value.trim())) return loi.textContent = 'Nhập mã 6 số';
    nut.disabled = true;
    try { const r = await post('/api/tg/xin', {ten: oTen.value.trim(), vai: oVai.value, pub: may.pub, ma: oMa.value.trim()}); r.ql ? daGanQl() : r.chu_tra ? choChu() : choDuyet(); }
    catch (e) { loi.textContent = e.message; nut.disabled = false; }
  };
  the(ghiChu ? h('p', {class: 'm', text: ghiChu}) : null,
    h('p', {class: 'm', text: 'Lần đầu dùng trên máy này: ghi tên và bộ phận để quản lý duyệt. Duyệt xong bot sẽ nhắn bạn.'}),
    h('div', {}, h('label', {class: 'o', text: 'Họ tên'}), oTen), h('div', {}, h('label', {class: 'o', text: 'Bộ phận'}), oVai), khoiMa, loi, nut);
}
const daGanQl = () => the(h('p', {class: 'm', text: 'Đã gắn Telegram này để nhận báo đề xuất. Đề xuất mới của nhân sự sẽ được bot nhắn riêng ở đây. Duyệt trong app quản lý, tab Đề xuất.'}));
const choChu = () => the(h('p', {class: 'm', text: 'Đã gửi. Mở app chủ (đã mở khoá), tab Tra cứu, mục "Tra cứu trên Telegram", bấm Duyệt máy này. Xong đóng mục này và bấm lại nút Mở hồ sơ / Mở phiếu.'}));
const choDuyet = () => the(h('p', {class: 'm', text: 'Đã gửi. Chờ quản lý duyệt, bot sẽ nhắn khi xong. Sau đó đóng mục này và bấm "Mở phiếu" lại.'}));
const veMoi = (goc, them = {}) => location.replace(goc + '/tg#' + new URLSearchParams({tgWebAppData: init, ...(startP ? {tgWebAppStartParam: startP} : {}), ...them}));
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// chạy ở địa chỉ cũ: chứng minh máy còn khoá cũ, niêm phong lại khoá form cho khoá máy mới rồi quay về địa chỉ mới
// không chuyển được: quay về địa chỉ mới, khai xin duyệt như máy mới
// địa chỉ mới dự phòng: máy chủ địa chỉ cũ lỗi/đã tắt thì vẫn biết đường sang địa chỉ mới
const MOI_DP = 'https://form.1conbot.com';
const layMoi = () => fetch('/api/tg/goc').then(x => x.ok ? x.json() : {moi: MOI_DP}).then(j => ({moi: j.moi || ''})).catch(() => ({moi: MOI_DP}));
const oCu = () => location.host !== new URL(MOI_DP).host;
const veVeKhai = async () => { const {moi} = await layMoi(); if (moi) veMoi(moi, {kc: '1'}); else the(h('p', {class: 'loi', text: 'Đóng form rồi bấm "Mở phiếu" lại.'})); };
async function chuyenMay() {
  the(h('p', {class: 'm', text: 'Đang chuyển sang địa chỉ mới, chờ vài giây...'}));
  let kp = await dbLam(s => s.get('kp')).catch(() => null);
  if (!kp?.privateKey) return veVeKhai();
  const pubCu = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.publicKey));
  const {thu} = await post('/api/tg/chuyen/thu', {pub_cu: pubCu});
  const dap = b64u(new Uint8Array(await crypto.subtle.decrypt(C.RSA, kp.privateKey, unb64u(thu))));
  const pubMoi = await crypto.subtle.importKey('jwk', JSON.parse(CHUYEN), C.RSA, true, ['encrypt']);
  const r = await post('/api/tg/vao', {pub: pubCu});
  const goi = {dap, pub_moi: CHUYEN};
  if (r.trang_thai === 'chu') {
    const k = await fetch('/api/tg/tra-khoa').then(x => x.json());
    if (!k.env_chu) throw new Error(k.loi || 'Không lấy được khoá tra cứu');
    goi.env_chu = await C.niemPhong(await C.moNiemPhong(k.env_chu, 'tb', kp.privateKey), {tb: pubMoi});
  } else if (r.trang_thai === 'ok') goi.k_env = await C.niemPhong(await C.moNiemPhong(r.k_env, 'tb', kp.privateKey), {tb: pubMoi});
  else throw new Error('Máy cũ chưa mở được form (' + r.trang_thai + '). Đóng lại rồi bấm "Mở phiếu".');
  const x = await post('/api/tg/chuyen', goi);
  veMoi(x.ve || location.origin);
}
async function chay() {
  if (!init) return the(h('p', {class: 'loi', text: 'Trang này chỉ mở được từ nút "Mở phiếu" trong bot Telegram.'}));
  // nút cũ (tin bot cũ, link BotFather cũ) mở địa chỉ cũ: đưa thẳng sang địa chỉ mới, ở đó tự chuyển máy nếu cần
  if (!CHUYEN) { const {moi} = await layMoi(); try { if (moi && new URL(moi).host !== location.host) return veMoi(moi, KHONG_CU ? {kc: '1'} : {}); } catch {} }
  if (CHUYEN) return chuyenMay().catch(e => the(h('p', {class: 'loi', text: 'Chưa chuyển được: ' + e.message}), h('button', {class: 'btn', type: 'button', text: 'Gửi xin duyệt máy này', onclick: veVeKhai})));
  let may;
  try { may = await khoaMay(); } catch { return the(h('p', {class: 'loi', text: 'Máy không lưu được khoá (trình duyệt chặn bộ nhớ). Cập nhật Telegram rồi thử lại.'})); }
  let r;
  try { r = await post('/api/tg/vao', {pub: may.pub}); } catch (e) { if (oCu() && (!e.code || e.code >= 500)) return veMoi(MOI_DP, {kc: '1'}); return the(h('p', {class: 'loi', text: e.message})); }
  if (r.cu && !KHONG_CU && ['may_moi', 'chu_may_moi'].includes(r.trang_thai)) return veMoi(r.cu, {chuyen: may.pub});
  if (r.trang_thai === 'chu') { sessionStorage.setItem('tra_ma', startP); return location.replace('/'); }
  if (r.trang_thai === 'chu_may_moi') return formKhai(may, r.ten_tg, 'Máy này chưa được gắn tra cứu (máy mới hoặc Telegram cài lại). Lấy mã mới trong app chủ rồi gắn lại.', 'chu_tra');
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
