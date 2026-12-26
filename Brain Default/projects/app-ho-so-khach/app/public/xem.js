// Trang xem hồ sơ qua link: tải bản mã, giải mã bằng khoá sau dấu # (không gửi lên máy chủ), hiển thị chỉ đọc.
// Chặn chọn chữ, copy, chuột phải, kéo thả, lưu, in; ảnh vẽ lên canvas, ghi âm/video không có nút tải; dấu chìm tên người nhận.
const $ = document.getElementById('xem');
import * as HDN from './hd.js';
const h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else (k === 'style' ? el.style.cssText = v : el.setAttribute(k, v === true ? '' : v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
};
const gio = t => new Date(t).toLocaleString('vi-VN', {hour12: false});
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const chan = e => { e.preventDefault(); return false; };
for (const ev of ['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart', 'beforeprint']) document.addEventListener(ev, chan);
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'c', 'a', 'u', 'x'].includes(k)) chan(e);
  if (k === 'printscreen') { document.body.classList.add('an'); setTimeout(() => document.body.classList.remove('an'), 1500); }
});
// Rời tab (chuyển app chụp màn hình, mở công cụ khác) thì làm mờ nội dung
document.addEventListener('visibilitychange', () => document.body.classList.toggle('an', document.hidden));
window.addEventListener('blur', () => document.body.classList.add('an'));
window.addEventListener('focus', () => document.body.classList.remove('an'));

const loi = msg => $.replaceChildren(h('div', {class: 'loi', text: msg}));
const veAnh = src => new Promise(ok => {
  const img = new Image();
  img.onload = () => {
    const c = h('canvas', {width: img.naturalWidth, height: img.naturalHeight});
    c.getContext('2d').drawImage(img, 0, 0); ok(c);
  };
  img.onerror = () => ok(h('p', {class: 'm', text: '(Ảnh không mở được)'}));
  img.src = src;
});
const blobUrl = src => {
  const i = src.indexOf(','), mime = /^data:([^;,]+)/.exec(src)?.[1] || '', b = atob(src.slice(i + 1)), u = new Uint8Array(b.length);
  for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
  return URL.createObjectURL(new Blob([u], {type: mime}));
};
const media = (loai, src) => {
  const el = h(loai, {controls: true, preload: 'metadata', playsinline: true, controlslist: 'nodownload noplaybackrate noremoteplayback', disablepictureinpicture: true, disableremoteplayback: true});
  el.src = blobUrl(src); return el;
};

(async () => {
  try {
    const id = location.pathname.split('/').pop(), khoaS = location.hash.slice(1);
    if (!khoaS) return loi('Link thiếu khoá mở. Xin người gửi gửi lại nguyên link.');
    history.replaceState(null, '', location.pathname + location.hash);
    const r = await fetch('/api/xem/' + encodeURIComponent(id), {cache: 'no-store', referrerPolicy: 'no-referrer'});
    if (!r.ok) { const j = await r.json().catch(() => ({})); return loi(j.loi || 'Link không mở được.'); }
    const het = +r.headers.get('x-het-han'), nhan = decodeURIComponent(r.headers.get('x-nguoi-nhan') || '');
    const buf = new Uint8Array(await r.arrayBuffer());
    let data;
    try {
      const k = await crypto.subtle.importKey('raw', unb64u(khoaS), 'AES-GCM', false, ['decrypt']);
      data = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: buf.subarray(0, 12)}, k, buf.subarray(12))));
    } catch { return loi('Khoá trong link không đúng. Xin người gửi gửi lại nguyên link.'); }
    const dau = `Chỉ xem · ${nhan || 'người nhận'} · ${gio(Date.now())}`;
    document.body.append(h('div', {class: 'dau-chim', 'aria-hidden': 'true'}, Array.from({length: 160}, () => h('span', {text: dau}))));
    document.title = data.tieu_de + ' (chỉ xem)';
    const muc = await Promise.all(data.muc.map(async m => h('section', {},
      h('b', {text: m.tieu_de}),
      m.dong.map(([nh, gt, nd]) => h('div', {class: nd ? 'nd' : ''}, h('span', {text: nh + ': '}), gt)),
      await Promise.all(m.tep.map(t => t.loai === 'anh' ? veAnh(t.src) : t.loai === 'audio' || t.loai === 'video' ? media(t.loai, t.src) : h('p', {class: 'm', text: t.text}))))));
    $.replaceChildren(
      h('h1', {text: data.tieu_de}),
      h('div', {class: 'bao', text: `Tài liệu nội bộ, chỉ xem. Gửi cho ${nhan || '?'}, link hết hạn lúc ${gio(het)}. Mọi lần mở đều được ghi lại.`}),
      h('p', {text: data.dau}), ...muc,
      h('p', {class: 'ft', text: `Tạo bởi ${data.nguoi_tao} lúc ${gio(data.luc)}. Không sao chép, chụp, chuyển tiếp.`}));
    setTimeout(() => loi('Link đã hết hạn.'), Math.max(0, Math.min(het - Date.now(), 2 ** 31 - 1)));
  } catch (e) { loi('Không mở được hồ sơ: ' + e.message); }
})();
HDN.nutNoi(h, ['xem']);
