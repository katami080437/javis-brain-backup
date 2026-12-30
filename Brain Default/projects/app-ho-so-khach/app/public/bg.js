// Form bàn giao qua link (không cần tài khoản). Nội dung mã hoá ngay trên máy:
//  - bản cho chủ: niêm phong bằng khoá công khai của chủ (nhân viên gửi xong không đọc lại được bản này)
//  - bản xem trong ngày: mã hoá bằng khoá K nằm sau dấu # của link (trình duyệt không gửi phần này lên máy chủ)
import * as C from './crypto.js';
import {khoiKy, theBoSung, khoiHoSo} from './bg-ky.js';
import {iconVai} from './fav.js';
import * as HDN from './hd.js';
import {chiaThu} from './chia-thu.js';
import {khoiChia, chiaCua} from './chia-ds.js';
import {taoNhap, baoNhap} from './nhap.js';
import {taoTinhTrang} from './tinh-trang.js';
import {dongTien, moThangTele, datDanhMuc} from './tien-tele.js';
import {tienPhieu} from './tien-phieu.js';
// ô 'Trừ tiền cọc - khám', 'Trừ tiền xe' là khoản trừ, không phải Tiền cọc / Tiền dịch vụ: chỉ khớp khi tìm đúng chữ 'tru ...' (sửa 29/12, KH15779)
// chủ 30/12: mọi ô tìm kiếm ở mọi form: vẽ lại danh sách mà ô đang gõ nằm trong đó thì giữ nguyên con trỏ, không bị văng ra
{ const _rcGoc = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function (...a) { const o = document.activeElement, cu = o && /^(INPUT|TEXTAREA)$/.test(o.tagName) && this.contains(o) ? [o, o.selectionStart, o.selectionEnd] : null;
    _rcGoc.apply(this, a); if (cu && cu[0].isConnected && document.activeElement !== cu[0]) { cu[0].focus({preventScroll: true}); try { cu[0].setSelectionRange(cu[1], cu[2]); } catch {} } }; }
const khopO = (ten, t) => ten.includes(t) && (t.startsWith('tru') || !/^\s*tru /.test(ten));
// append/replaceChildren gốc biến null thành chữ "null": lọc bỏ giá trị rỗng
for (const fn of ['append', 'prepend', 'replaceChildren']) {
  const goc = Element.prototype[fn];
  if (goc.__loc) continue;
  const moi = function (...kids) { return goc.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  moi.__loc = true; Element.prototype[fn] = moi;
}
// khung form: thanh tab (Bàn giao | Đề xuất), vùng bàn giao ($) và vùng đề xuất
const GOC = document.getElementById('bg');
const $ = document.createElement('div'), $dx = document.createElement('div'), $km = document.createElement('div'), $quy = document.createElement('div'), $ld = document.createElement('div'), $ct = document.createElement('div'), $kc = document.createElement('div'), $cs = document.createElement('div'), $th = document.createElement('div'), $cv = document.createElement('div'), thanhTab = document.createElement('div');
// Điện thoại (chủ 30/12): bảng rộng bị cắt chữ -> gắn nhãn cột vào từng ô để CSS xếp thành thẻ từng dòng
const ganNhan = () => { for (const t of document.querySelectorAll('.bc-tbl table, table.tbl-dt')) {
  const th = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
  for (const tr of t.querySelectorAll('tbody tr')) [...tr.children].forEach((td, i) => { if (td.dataset.l === undefined) td.dataset.l = td.colSpan > 1 ? '' : th[i] || ''; }); } };
let ganCho = 0; new MutationObserver(() => { if (!ganCho) ganCho = requestAnimationFrame(() => { ganCho = 0; ganNhan(); }); }).observe(document.body, {childList: true, subtree: true});
thanhTab.className = 'bg-tab'; new MutationObserver(() => thanhTab.classList.toggle('nhieu', thanhTab.children.length > 3)).observe(thanhTab, {childList: true}); thanhTab.setAttribute('role', 'tablist'); thanhTab.hidden = true; $dx.hidden = true; $km.hidden = true; $quy.hidden = true; $ld.hidden = true; $ct.hidden = true; $kc.hidden = true; $cs.hidden = true; $th.hidden = true; $cv.hidden = true;
$.append(...GOC.childNodes); GOC.replaceChildren(thanhTab, $, $dx, $km, $quy, $ld, $ct, $kc, $cs, $th, $cv);
const token = location.pathname.split('/').pop();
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
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
// mở từ Mini App Telegram: gửi kèm chữ ký Telegram để máy chủ biết đúng người được duyệt
const TG_INIT = sessionStorage.getItem('tg_init') || '';
// chủ / quản lý mở form nhân viên để soát: chỉ xem, máy chủ chặn mọi lệnh gửi
const SOAT = new URLSearchParams(location.search).has('soat');
// chủ 29/12: form luôn là BẢN MỚI NHẤT, không chờ người dùng đóng mở lại.
// Mỗi 30 giây (khi đang xem) hỏi máy chủ mã phiên bản; đổi thì tự tải lại và mở lại đúng tab, đúng chỗ đang cuộn.
// Form chỉ xem (soát, CEO) còn tự làm mới số liệu mỗi 3 phút khi không thao tác. Form đang gõ dở thì không tự tải, chỉ hiện nút.
const TU_MOI = (() => {
  let v0 = '', go = false, cham = Date.now(), chiXem = SOAT, bang = null;
  const daGo = e => { const t = e.target; if (t?.matches?.('input:not([type=search]):not([readonly]),textarea,select') && !t.closest?.('.bg-tim,[data-tim]')) go = true; };
  addEventListener('input', daGo, true); addEventListener('change', daGo, true);
  for (const k of ['pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart']) addEventListener(k, () => { cham = Date.now(); }, {capture: true, passive: true});
  const taiLai = () => {
    try { const on = document.querySelector('.bg-tab [role=tab].on'); sessionStorage.setItem('bg_tro', JSON.stringify({t: on?.dataset.t || '', y: scrollY, p: location.pathname, luc: Date.now()})); } catch {}
    location.reload();
  };
  const hoi = async () => { try { const r = await fetch('/api/ban', {cache: 'no-store'}); return r.ok ? (await r.json()).v || '' : ''; } catch { return ''; } };
  const xet = async () => {
    if (document.visibilityState !== 'visible') return;
    const v = await hoi(); if (!v) return;
    if (!v0) { v0 = v; return; }
    if (v !== v0) {
      if (!go || chiXem) return taiLai();
      if (!bang) { bang = document.createElement('button'); bang.type = 'button'; bang.className = 'btn'; bang.textContent = 'Có bản form mới. Gửi xong phiếu đang làm rồi bấm vào đây để tải lại'; bang.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;box-shadow:0 2px 10px rgba(0,0,0,.25)'; bang.onclick = taiLai; document.body.append(bang); }
      return;
    }
    if (chiXem && Date.now() - cham > 60e3 && !document.querySelector('dialog[open]')) { if ((xet.n = (xet.n || 0) + 1) % 6 === 0) taiLai(); }
  };
  xet(); setInterval(xet, 30e3); document.addEventListener('visibilitychange', xet);
  // sau khi tải lại: mở lại tab cũ và chỗ cuộn cũ
  try {
    const s = JSON.parse(sessionStorage.getItem('bg_tro') || 'null'); sessionStorage.removeItem('bg_tro');
    if (s && s.p === location.pathname && Date.now() - s.luc < 60e3) {
      let i = 0; const thu = setInterval(() => {
        const b = s.t && document.querySelector(`.bg-tab [role=tab][data-t="${CSS.escape(s.t)}"]`);
        if (b || ++i > 50) { clearInterval(thu); if (b && !b.classList.contains('on')) b.click(); setTimeout(() => scrollTo(0, s.y || 0), 1200); }
      }, 200);
    }
  } catch {}
  return {chiXem: () => { chiXem = true; }};
})();
// chủ 28/12: kho, HCNS chỉ dùng form. Tab Đề xuất được nhúng ngay trong form (khung HCNS/Kho), bỏ đầu trang và nền riêng
const NHUNG = new URLSearchParams(location.search).has('nhung') && window.parent !== window;
if (NHUNG) document.documentElement.classList.add('nhung');
if (SOAT) document.addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.textContent = 'CHẾ ĐỘ SOÁT: anh đang xem form của nhân viên, chỉ xem, không gửi hay sửa được.'; b.style.cssText = 'position:sticky;top:0;z-index:99;background:#fef3c7;color:#92400e;padding:8px 12px;font-weight:600;text-align:center;border-bottom:1px solid #f59e0b'; document.body.prepend(b); });
// Mini App mở ở địa chỉ cũ mà máy chủ cũ lỗi/đã tắt: tự sang địa chỉ mới (ở đó mở khoá lại)
const MOI_DP = 'https://form.1conbot.com';
const sangMoi = () => { if (TG_INIT && location.host !== new URL(MOI_DP).host) { location.replace(MOI_DP + '/tg#' + new URLSearchParams({tgWebAppData: TG_INIT})); return true; } return false; };
const api = async (method, duoi, body) => {
  let r;
  try { r = await fetch('/api/bg/' + encodeURIComponent(token) + (duoi || ''), {method, headers: {...(method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}), ...(TG_INIT ? {'x-tg': TG_INIT} : {}), ...(SOAT ? {'x-soat': '1'} : {})}, body: body ? JSON.stringify(body) : undefined}); }
  catch (e) { if (sangMoi()) await new Promise(() => {}); throw e; }
  if ([502, 503, 504, 410].includes(r.status) && sangMoi()) await new Promise(() => {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.loi || 'Lỗi ' + r.status); e.code = r.status; throw e; }
  return j;
};
// Ảnh sản phẩm/vật tư của kho: tải kèm header Telegram nên dùng fetch + blob; bấm ảnh nhỏ thì phóng to
const ANH_VT = new Map();
const taiAnhVt = (id, v, lon) => { const k = `${id}:${v}:${lon ? 1 : 0}`;
  if (!ANH_VT.has(k)) ANH_VT.set(k, fetch(`/api/bg/${encodeURIComponent(token)}/vt-anh/${id}?v=${v}${lon ? '&c=lon' : ''}`, {headers: TG_INIT ? {'x-tg': TG_INIT} : SOAT ? {'x-soat': '1'} : {}}).then(r => r.ok ? r.blob() : Promise.reject()).then(b => URL.createObjectURL(b)));
  return ANH_VT.get(k); };
function anhVt(v) {
  const id = v?.vt_id ?? v?.id;
  if (!v || !id || !v.anh_v) return h('span', {class: 'vt-anh trong', text: String(v?.ten || '?').trim().charAt(0).toUpperCase()});
  const img = h('img', {class: 'vt-anh', alt: '', title: 'Bấm để phóng to'});
  taiAnhVt(id, v.anh_v).then(u => { img.src = u; }, () => {});
  img.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    const lon = h('img', {alt: ''}), dong = () => lop.remove();
    const lop = h('div', {class: 'vt-lon', onclick: ev => { if (ev.target === lop) dong(); }}, lon, h('div', {class: 'ten', text: (v.ten || '') + (v.dvt ? ` (${v.dvt})` : '')}), h('button', {type: 'button', class: 'btn phu', text: 'Đóng', onclick: dong}));
    taiAnhVt(id, v.anh_v, true).then(u => { lon.src = u; }, () => { lon.replaceWith(h('div', {class: 'ten', text: 'Không tải được ảnh'})); });
    document.body.append(lop);
  });
  return img;
}
const gioVN = t => new Date(t).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', hour12: false});
const ngayDep = d => d.split('-').reverse().join('/');
const te = new TextEncoder(), td = new TextDecoder();
const unb64u = s => C.unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
let K = null, KID = '', KRAW = '';
let GOI = null;
async function napKhoa() {
  const m = location.hash.slice(1).match(/^([A-Za-z0-9_-]{4,20})\.([A-Za-z0-9_-]{40,50})(?:~([A-Za-z0-9_-]{100,8000}))?$/);
  if (!m) throw new Error('Link thiếu phần khoá ở cuối. Xin quản lý gửi lại link đầy đủ (chép nguyên cả đoạn sau dấu #).');
  KID = m[1]; KRAW = m[2]; K = await crypto.subtle.importKey('raw', unb64u(m[2]), 'AES-GCM', false, ['encrypt', 'decrypt']);
  // CSKH: khoá gọi để mở SĐT cho nút Gọi/Zalo (không hiện số trên form)
  if (m[3]) try { GOI = await C.nhapBiMat(JSON.parse(new TextDecoder().decode(unb64u(m[3])))); } catch { GOI = null; }
}
// SĐT khách chỉ chủ đọc được (bản niêm phong env). Bản K mà nhân viên các bộ phận mở được thì bỏ SĐT.
const laOSdt = n => /\bsdt\b|dien thoai|so dt|zalo/.test(khongDau(n));
const SO_DT = /(?:\+?84|\b0)(?:[\s.-]?\d){8,10}\b/g;
const anSdt = o => {
  if (!o || typeof o !== 'object') return o;
  const r = {...o}; delete r.sdt;
  if (Array.isArray(r.truong)) r.truong = r.truong.filter(([n]) => !laOSdt(n)).map(([n, v]) => [n, typeof v === 'string' ? v.replace(SO_DT, '***') : v]);
  return r;
};
async function maHoaK(obj) {
  const iv = C.ngauNhien(12);
  return {kid: KID, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K, te.encode(JSON.stringify(anSdt(obj))))))};
}
// Ảnh bill: thêm 1 bản niêm phong cho khoá kế toán (nếu chủ đã tạo), kế toán đối chiếu không cần khoá chủ
let PUB_KT = null;
const niemKt = async o => PUB_KT ? C.niemPhong(o, PUB_KT) : null;
async function giaiK(e) {
  if (!e) return null;
  try { return anSdt(JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, K, C.unb64(e.ct))))); } catch { return null; }
}
const docTep = f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => fail(new Error('Không đọc được tệp ' + f.name)); r.readAsDataURL(f); });
// Độ nét ảnh đo ngay trên máy (không gửi đi đâu, không tốn token): thu về cạnh dài 1000px, xám hoá,
// lọc Laplace rồi lấy phương sai từng ô 4x4; ảnh mờ thì mọi ô đều thấp. Lấy ô cao thứ nhì cho khỏi nhiễu.
const NGUONG_NET = 15;
async function doNet(f) {
  const bm = await createImageBitmap(f), tl = Math.min(1, 1000 / Math.max(bm.width, bm.height));
  const W = Math.max(3, Math.round(bm.width * tl)), H = Math.max(3, Math.round(bm.height * tl));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', {willReadFrequently: true}); cx.drawImage(bm, 0, 0, W, H);
  const d = cx.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  const s = new Float64Array(16), s2 = new Float64Array(16), n = new Float64Array(16);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, l = g[i - 1] + g[i + 1] + g[i - W] + g[i + W] - 4 * g[i];
    const o = Math.min(3, Math.floor((y - 1) * 4 / (H - 2))) * 4 + Math.min(3, Math.floor((x - 1) * 4 / (W - 2)));
    s[o] += l; s2[o] += l * l; n[o]++;
  }
  const v = [...s].map((a, o) => n[o] ? s2[o] / n[o] - (a / n[o]) ** 2 : 0).sort((a, b) => a - b);
  return v[14];
}
const anhMo = async f => { if (!f.type.startsWith('image/')) return false; try { return await doNet(f) < NGUONG_NET; } catch { return false; } };
const LOI_MO = f => `Ảnh "${f.name}" bị mờ, không đọc được. Chụp lại cho nét (giữ chắc tay, chạm màn hình để lấy nét) rồi chọn lại.`;
// chọn ảnh xong là kiểm luôn: ảnh mờ thì báo đỏ ngay dưới ô và bỏ chọn, bắt chụp lại
document.addEventListener('change', async e => {
  const o = e.target;
  if (!(o instanceof HTMLInputElement) || o.type !== 'file' || !o.files?.length) return;
  let bao = o.nextElementSibling?.classList?.contains('loi-mo') ? o.nextElementSibling : null;
  const mo = []; for (const f of o.files) if (await anhMo(f)) mo.push(f);
  if (!mo.length) { bao?.remove(); return; }
  if (!bao) { bao = document.createElement('div'); bao.className = 'loi-mo'; bao.style.cssText = 'color:#b91c1c;font-weight:600;margin:4px 0'; o.after(bao); }
  bao.textContent = mo.map(LOI_MO).join(' ');
  o.value = '';
}, true);
// ---------- nén video ngay trên máy nhân viên ----------
// Video điện thoại ~100MB/phút. Phát lại video vào canvas rồi ghi lại 480p ~0,6Mbps (~5MB/phút, chủ chốt 25/12).
// Phải bấm nút (trình duyệt chỉ cho phát có tiếng khi người dùng bấm). Mất thời gian bằng độ dài video.
const NEN = new WeakMap(), VIDEO_NANG = 15e6, TEP_MAX = 40e6, AM_MAX = 150e6;
const mbS = n => (n / 1e6).toFixed(n < 10e6 ? 1 : 0).replace('.', ',') + 'MB';
function nenVideo(f, tienDo, tuDong) {
  const url = URL.createObjectURL(f), v = document.createElement('video');
  v.src = url; v.playsInline = true; v.preload = 'auto';
  let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  const phat = v.play();
  return (async () => {
    try {
      // tự nén (không bấm): trình duyệt không cho phát có tiếng thì báo cần bấm nút, không nén mất tiếng
      await phat.catch(async e => { if (tuDong) { const x = new Error('can_bam'); x.canBam = 1; throw x; } v.muted = true; await v.play(); });
      if (ac) { try { await ac.resume(); } catch {} if (tuDong && ac.state !== 'running') { const x = new Error('can_bam'); x.canBam = 1; throw x; } }
      v.pause(); v.currentTime = 0;
      if (!v.videoWidth) await new Promise(ok => v.addEventListener('loadedmetadata', ok, {once: true}));
      const tl = Math.min(1, 854 / Math.max(v.videoWidth, v.videoHeight));
      const cv = document.createElement('canvas'); cv.width = Math.round(v.videoWidth * tl / 2) * 2; cv.height = Math.round(v.videoHeight * tl / 2) * 2;
      const ctx = cv.getContext('2d'), st = cv.captureStream(30);
      if (ac && !v.muted) try { const nguon = ac.createMediaElementSource(v), dich = ac.createMediaStreamDestination(); nguon.connect(dich); for (const t of dich.stream.getAudioTracks()) st.addTrack(t); } catch {}
      const mime = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(st, {...(mime ? {mimeType: mime} : {}), videoBitsPerSecond: 6e5, audioBitsPerSecond: 48e3});
      const phan = []; rec.ondataavailable = e => { if (e.data.size) phan.push(e.data); };
      const dung = new Promise(ok => { rec.onstop = ok; });
      let chay = true;
      const ve = () => { if (!chay) return; ctx.drawImage(v, 0, 0, cv.width, cv.height); tienDo?.(v.duration ? v.currentTime / v.duration : 0); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(ve) : requestAnimationFrame(ve); };
      rec.start(1000); await v.play(); ve();
      await new Promise((ok, no) => { v.onended = ok; v.onerror = () => no(new Error('Video lỗi khi đang nén')); });
      chay = false; rec.stop(); await dung;
      const loai = (rec.mimeType || mime || 'video/webm').split(';')[0], blob = new Blob(phan, {type: loai});
      if (!blob.size) throw new Error('Máy không nén được video này');
      return blob.size < f.size ? new File([blob], f.name.replace(/\.[^.]+$/, '') + (loai.includes('mp4') ? '.mp4' : '.webm'), {type: loai}) : f;
    } finally { URL.revokeObjectURL(url); try { ac?.close(); } catch {} }
  })();
}
// Chọn video nặng là TỰ NÉN ngay (chủ chốt 25/12: nhân viên không phải bấm gì). Bấm Gửi khi đang nén thì tự chờ nén xong.
// Máy không cho tự phát (một số iPhone) thì mới hiện nút "Nén video" để bấm 1 lần.
const DANG_NEN = new WeakMap();
// Android: ô chọn tệp có cả PDF/Word thì mở trình quản lý tệp, không có Thư viện ảnh/video. Ô chính chỉ nhận ảnh, video, ghi âm
// (mở được album, camera); tệp PDF/Word/Excel chọn qua nút riêng ngay dưới, gộp vào cùng ô (chủ báo 25/12).
const TEP_VB = 'application/pdf,.pdf,.doc,.docx,.xls,.xlsx';
// ghi âm iPhone (app Ghi âm -> Lưu vào Tệp) ra .m4a hoặc .qta: liệt kê đuôi để iPhone không làm mờ tệp (chủ báo 27/12)
const TEP_AM = 'audio/*,.m4a,.qta,.mp3,.wav,.aac,.amr,.caf,.ogg,.opus';
const laGhiAm = f => /\.(m4a|qta|mp3|wav|aac|amr|caf|ogg|opus)$/i.test(f.name || '');
const tachTep = o => {
  if (o.dataset.tachTep || !/application\/pdf/.test(o.accept || '')) return;
  o.dataset.tachTep = '1'; o.accept = 'image/*,video/*,' + TEP_AM;
  const phu = document.createElement('input'); phu.type = 'file'; phu.multiple = true; phu.hidden = true; phu.dataset.tachTep = '1';
  const nut = document.createElement('button'); nut.type = 'button'; nut.className = 'btn phu'; nut.style.cssText = 'margin:4px 0;font-size:13px;padding:4px 10px';
  nut.textContent = '📄 Thêm ghi âm / PDF / Word / Excel (từ Tệp)'; nut.onclick = () => phu.click();
  phu.addEventListener('change', e => {
    e.stopPropagation();
    const hop = [...phu.files].filter(f => laGhiAm(f) || /\.(pdf|docx?|xlsx?|jpe?g|png|heic|heif|webp|mp4|mov)$/i.test(f.name || '') || /^(audio|image|video)\//.test(f.type || '')), bo = [...phu.files].filter(f => !hop.includes(f));
    if (bo.length) alert('Không gửi được loại tệp này: ' + bo.map(f => f.name).join(', ') + '. Chỉ nhận ghi âm, ảnh, video, PDF, Word, Excel.');
    if (!hop.length) { phu.value = ''; return; }
    try { const dt = new DataTransfer(); for (const f of [...(o.files || []), ...hop]) dt.items.add(f); o.files = dt.files; o.dispatchEvent(new Event('change', {bubbles: true})); }
    catch { alert('Máy này không gộp được tệp, chọn tệp ở ô trên (bấm vào ô chọn tệp).'); o.accept += ',' + TEP_VB; }
    phu.value = '';
  });
  o.after(nut, phu);
};
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) (n.matches?.('input[type=file]') ? [n] : n.querySelectorAll?.('input[type=file]') || []).forEach(tachTep); })
  .observe(document.documentElement, {childList: true, subtree: true});
document.addEventListener('change', e => {
  const o = e.target;
  if (!(o instanceof HTMLInputElement) || o.type !== 'file' || o.hidden && o.dataset.tachTep) return;
  let hop = o.parentNode && [...o.parentNode.children].find(x => x.classList?.contains('nen-hop') && x._o === o);
  const ds = () => [...(o.files || [])].filter(f => f.type.startsWith('video/') && !laGhiAm(f) && f.size > VIDEO_NANG);
  if (!ds().length) { hop?.remove(); return; }
  if (!hop) { hop = document.createElement('div'); hop.className = 'nen-hop'; hop._o = o; hop.style.cssText = 'margin:6px 0;padding:8px;border:1px solid #f0c36d;background:#fff8e6;border-radius:8px'; o.after(hop); }
  const tb = document.createElement('div'); hop.replaceChildren(tb);
  const chay = (tuDong) => {
    const nang = ds().filter(f => !NEN.has(f));
    if (!nang.length) { tb.textContent = 'Đã nén xong video: ' + ds().map(f => `${mbS(f.size)} còn ${mbS(NEN.get(f).size)}`).join(', ') + '. Bấm Gửi được rồi.'; tb.style.color = '#18794e'; return Promise.resolve(); }
    let i = 0;
    const p = (async () => {
      for (; i < nang.length; i++) {
        const f = nang[i];
        tb.textContent = `Đang tự nén video ${i + 1}/${nang.length}... giữ màn hình mở, không tắt máy.`;
        const m = await nenVideo(f, x => { tb.textContent = `Đang tự nén video ${i + 1}/${nang.length}: ${Math.round(x * 100)}%. Giữ màn hình mở, không tắt máy.`; }, tuDong);
        NEN.set(f, m);
      }
      return chay();
    })();
    for (const f of nang) DANG_NEN.set(f, p);
    p.catch(er => {
      for (const f of nang) DANG_NEN.delete(f);
      if (er.canBam) {
        tb.textContent = 'Máy này cần bấm 1 lần để nén video:';
        const nut = document.createElement('button'); nut.type = 'button'; nut.className = 'btn'; nut.textContent = 'Bấm để nén video';
        nut.onclick = () => { nut.remove(); chay(false); }; hop.append(nut);
      } else { tb.textContent = `Không nén được video: ${er.message}. Quay ngắn hơn hoặc gửi video dưới ${mbS(TEP_MAX)}.`; tb.style.color = '#b42318'; }
    });
    return p;
  };
  setTimeout(() => chay(true), 0);
}, true);
// Ảnh lớn thu nhỏ còn cạnh dài 1800px cho nhẹ; ghi âm giữ nguyên. Ảnh mờ thì chặn hẳn, không cho gửi.
async function tepThanhSrc(f) {
  if (await anhMo(f)) throw new Error(LOI_MO(f));
  if (f.type.startsWith('video/') && !laGhiAm(f)) {
    if (!NEN.has(f) && DANG_NEN.has(f)) { try { await DANG_NEN.get(f); } catch {} }
    if (NEN.has(f)) f = NEN.get(f);
    else if (f.size > VIDEO_NANG) throw new Error(`Video "${f.name}" nặng ${mbS(f.size)} chưa nén được: bấm nút "Bấm để nén video" ngay dưới ô chọn tệp rồi gửi lại.`);
    if (f.size > TEP_MAX) throw new Error(`Video "${f.name}" sau nén vẫn ${mbS(f.size)}, quá ${mbS(TEP_MAX)}. Quay ngắn lại (dưới 4 phút).`);
    return docTep(f);
  }
  const tran = laGhiAm(f) || f.type.startsWith('audio/') ? AM_MAX : TEP_MAX;
  if (f.size > tran) throw new Error(`Tệp "${f.name}" nặng ${mbS(f.size)}, quá ${mbS(tran)}.`);
  if (laGhiAm(f) && !f.type.startsWith('audio/')) f = new File([f], f.name, {type: /\.qta$/i.test(f.name) ? 'audio/mp4' : 'audio/' + f.name.split('.').pop().toLowerCase().replace('m4a', 'mp4')});
  // chủ 30/12: ảnh HEIC / không ghi loại (máy Android, Zalo, Telegram) trước đây gửi nguyên ảnh gốc 6-10 MB làm máy chủ chặn
  const laAnh = f.type.startsWith('image/') || (!f.type && /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name));
  if (!laAnh || f.size < 900e3) return docTep(f);
  const ve = (nguon, w, h) => {
    for (const [canh, cl] of [[1800, 0.85], [1400, 0.75], [1100, 0.7]]) {
      const tl = Math.min(1, canh / Math.max(w, h)), cv = document.createElement('canvas');
      cv.width = Math.round(w * tl); cv.height = Math.round(h * tl);
      cv.getContext('2d').drawImage(nguon, 0, 0, cv.width, cv.height);
      const u = cv.toDataURL('image/jpeg', cl); cv.width = cv.height = 0;
      if (u.length < 3.5e6) return u;
    }
    return null;
  };
  try { const bm = await createImageBitmap(f); const u = ve(bm, bm.width, bm.height); bm.close?.(); if (u) return u; } catch {}
  // dự phòng: giải ảnh bằng thẻ <img> (một số máy createImageBitmap lỗi với ảnh lớn / HEIC)
  try {
    const url = URL.createObjectURL(f);
    try { const im = new Image(); im.src = url; await im.decode(); const u = ve(im, im.naturalWidth, im.naturalHeight); if (u) return u; }
    finally { URL.revokeObjectURL(url); }
  } catch {}
  if (f.size > 5e6) throw new Error(`Ảnh "${f.name}" nặng ${mbS(f.size)} mà máy không thu nhỏ được. Chụp lại bằng Camera (để định dạng JPG) hoặc chụp màn hình ảnh đó rồi chọn lại.`);
  return docTep(f);
}

// ô nhập theo mẫu
const laTien = f => /tien|dong|coc|da thu|gia/.test(khongDau(f.nhan));
const dongVN = v => { const so = String(v || '').replace(/\D/g, ''); return so ? Number(so).toLocaleString('vi-VN') + ' đ' : ''; };
// danh mục dịch vụ tích chọn (chủ sửa ở trang Bàn giao); giá trị = tên các món đã tích, cách nhau dấu phẩy
let DV_DM = [];
function oDvChon(f, id) {
  const tich = [], el = h('div', {id, class: 'dv-chon'});
  for (const g of DV_DM) {
    const dem = h('span', {class: 'm'}), hop = h('details', {class: 'dv-nhom'}, h('summary', {}, h('b', {text: g.nhom}), ' ', dem));
    const luoi = h('div', {class: 'dv-luoi'});
    const apDem = () => { const n = tich.filter(x => x.g === g && x.c.checked).length; dem.textContent = n ? `(đã tích ${n})` : '· bấm để mở và tích'; };
    for (const m of g.ds) { const c = h('input', {type: 'checkbox'}); c.addEventListener('change', () => { apDem(); el.dispatchEvent(new Event('change')); }); tich.push({g, m, c, apDem}); luoi.append(h('label', {class: 'dv-mon'}, c, ' ' + m)); }
    hop.append(luoi); el.append(hop); apDem();
  }
  Object.defineProperty(el, 'value', {
    get: () => tich.filter(x => x.c.checked).map(x => x.m).join(', '),
    set: v => { const co = new Set(String(v || '').split(',').map(x => khongDau(x.trim()))); for (const x of tich) x.c.checked = co.has(khongDau(x.m)); for (const x of tich) x.apDem(); for (const d of el.querySelectorAll('details')) if (d.querySelector('input:checked')) d.open = true; }});
  if (!tich.length) el.append(h('div', {class: 'loi', text: 'Chưa có danh mục dịch vụ. Báo quản lý thêm ở trang Bàn giao.'}));
  return {f, el, khoi: h('div', {}, h('label', {class: 'o'}, f.nhan, f.bat ? h('span', {class: 'bat', text: ' *'}) : null, h('span', {class: 'm', text: ' (bấm tên nhóm để mở, tích các dịch vụ; muốn viết thêm thì ghi ở ô Ghi chú)'})), el)};
}
function oTruong(f, nhanSu) {
  const id = 'f_' + f.id;
  let el;
  if (f.kieu === 'dv_chon') return oDvChon(f, id);
  if (f.kieu === 'dai') el = h('textarea', {id});
  else if (f.kieu === 'chon') el = h('select', {id}, h('option', {value: '', text: '-- chọn --'}), f.ds.map(x => h('option', {value: x, text: x})));
  else if (f.kieu === 'nhan_su') {
    // ô ghi tên nhóm nào (vd "Bác sĩ khám", "Tư vấn") thì chỉ hiện người nhóm đó
    const nhan = khongDau(f.nhan), dung = nhanSu.filter(n => n.nhom && nhan.includes(khongDau(n.nhom)));
    if (dung.length) nhanSu = dung;
    const nhom = new Map(); for (const n of nhanSu) { const g = n.nhom || 'Khác'; nhom.has(g) ? nhom.get(g).push(n.ten) : nhom.set(g, [n.ten]); }
    el = nhanSu.length ? h('select', {id}, h('option', {value: '', text: '-- chọn --'}), [...nhom].map(([g, ds]) => h('optgroup', {label: g}, ds.map(t => h('option', {value: t, text: t})))))
      : h('input', {type: 'text', id});
  }
  else if (f.kieu === 'so' && laTien(f)) {
    // ô tiền: tự chấm phân cách hàng nghìn theo kiểu Việt Nam, đuôi "đ"
    el = h('input', {id, inputmode: 'numeric', placeholder: 'vd 1.500.000', class: 'o-tien'});
    el.addEventListener('input', () => { const so = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); el.value = so ? Number(so).toLocaleString('vi-VN') : ''; });
    return {f, el, tien: true, khoi: h('div', {}, h('label', {class: 'o', for: id}, f.nhan, f.bat ? h('span', {class: 'bat', text: ' *'}) : null), h('div', {class: 'tien-o'}, el, h('span', {class: 'm', text: 'đ'})))};
  }
  else if (f.kieu === 'so') el = h('input', {id, inputmode: 'numeric'});
  else if (f.kieu === 'ngay') { el = h('input', {id, type: 'date'}); if (f.id === 'ngay_hen') el.value = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
  else if (f.kieu === 'gio') el = h('input', {id, type: 'time'});
  else if (f.id === 'sdt') el = h('input', {id, type: 'tel', inputmode: 'tel', autocomplete: 'off'});
  else el = h('input', {id, type: 'text', autocomplete: 'off'});
  return {f, el, khoi: h('div', {}, h('label', {class: 'o', for: id}, f.nhan, f.bat ? h('span', {class: 'bat', text: ' *'}) : null), el)};
}
const giaTri = o => o.tien ? dongVN(o.el.value) : String(o.el.value || '').trim();
// chủ 29/12: tư vấn chỉ xem các mục phiếu tele tới Tiền xe (bỏ Nguồn, Ghi chú, Phụ trách CRM...)
const teleXem = tr => (tr || []).filter(([n]) => /^(ho ten|ten khach|nghe nghiep|nam sinh|tuoi|dia chi|dich vu|tinh trang|trieu chung|ngay hen|gio hen|da coc|coc|tien xe|so tien xe)/.test(khongDau(n).trim()));
const veTruong = (truong, bo = []) => (truong || []).filter(([n, v]) => v && !bo.includes(n)).map(([n, v]) => h('div', {style: 'white-space:pre-line'}, h('span', {class: 'm', text: n + ': '}), v));
const lay = (nd, ...tu) => { for (const [n, v] of nd?.truong || []) if (tu.some(t => khopO(khongDau(n), t))) return v; return ''; };
// tên khách (chủ 29/12, KH46302): lễ tân đã ghi tên theo CCCD thì dùng tên đó; tên tele ghi (biệt danh kiểu "Hp hoang trĩ") chỉ kèm trong ngoặc. Chưa tới lễ tân thì dùng tên tele
const tenThat = (ndTele, ndLt, kem) => { const t = lay(ndTele, 'ho ten', 'ten khach'), c = lay(ndLt, 'ho ten'); if (!c) return t; return kem && t && khongDau(t) !== khongDau(c) ? `${c} (tele ghi: ${t})` : c; };
const KQ_O = ['ket qua', 'dich vu chot', 'tong tien', 'da thu', 'tien coc', 'hinh thuc thu', 'con no', 'thu no', 'hen ngay thu'];
const ngayNgan = s => s ? s.split('-').reverse().slice(0, 2).join('/') : '';
const trangThaiThu = d => !d?.thu_sau ? '' : d.da_thu_luc ? `ĐÃ THU ĐỦ, có bill (${d.da_thu_nguoi} ${gioVN(d.da_thu_luc)})` : d.con_no ? `CÒN NỢ${d.hen_thu ? ', hẹn thu ' + ngayNgan(d.hen_thu) : ''}${d.co_bill ? ' (phần đã thu có bill)' : ''}` : 'CHƯA THU (chưa có bill)';
const soTien = v => Number(String(v || '').replace(/\D/g, '')) || 0;
const vnd = n => n.toLocaleString('vi-VN') + ' đ';
// Tổng bill - Đã thanh toán (có bill) - Còn nợ, theo lần thu mới nhất
const soNo = d => {
  const tong = soTien(lay(d.nd, 'tong tien'));
  if (!tong) return {tong: 0, no: 0, tt: d.thu_sau && !d.co_bill ? 0 : soTien(lay(d.nd, 'tien coc'))};
  let no;
  if (d.da_thu_luc) no = 0;
  else if (d.con_no) no = d.thu && lay(d.thu, 'con no') ? soTien(lay(d.thu, 'con no')) : soTien(lay(d.nd, 'con no'));
  else if (d.thu_sau && !d.co_bill) no = tong; // ghi tiền nhưng chưa có bill = chưa tính là đã thu
  else if (d.thu_sau) no = 0;
  else no = tong - soTien(lay(d.nd, 'da thu')) - soTien(lay(d.nd, 'tien coc'));
  no = Math.max(0, Math.min(tong, no));
  return {tong, no, tt: tong - no};
};
// chủ 27/12: số tiền tư vấn CÒN PHẢI THU = tổng bill - đã thanh toán (đã thu + cọc), hoặc ô "còn nợ" của lần thu gần nhất
const conPhaiThu = d => {
  const tong = soTien(lay(d.nd, 'tong tien')); if (!tong) return {tong: 0, con: 0};
  const no = soTien(lay(d.thu, 'con no')) || soTien(lay(d.nd, 'con no'));
  return {tong, con: Math.max(0, Math.min(tong, no || tong - soTien(lay(d.nd, 'da thu')) - soTien(lay(d.nd, 'tien coc'))))};
};
const noteThu = (d, duoi) => { const {tong, con} = conPhaiThu(d);
  if (tong && !con) return h('div', {class: 'bg-chua-thu', style: 'background:#fff8e1;border-color:#f0c36d;color:#7a5600', text: `📎 THIẾU ẢNH BILL: tư vấn ${d.nguoi} chốt ${gioVN(d.luc)}, bill ${vnd(tong)}, khách đã thanh toán đủ, còn phải thu 0 đ. Tư vấn gửi bổ sung ảnh bill (Sửa phiếu) để kế toán đối chiếu.`});
  return h('div', {class: 'bg-chua-thu', text: `⚠️ ${d.co_bill ? 'CÒN NỢ' : 'CHƯA THU TIỀN'}: tư vấn ${d.nguoi} chốt ${gioVN(d.luc)}${tong ? `, bill ${vnd(tong)}, đã thanh toán ${vnd(tong - con)}, CÒN PHẢI THU ${vnd(con)}` : ', thanh toán sau (chưa ghi tổng tiền)'}.${d.co_bill ? '' : ' ' + duoi}`}); };
const tienKhach = d => { const {tong, no} = soNo(d); return tong ? `Tổng bill ${vnd(tong)} · Đã thanh toán ${vnd(tong - no)} · Còn nợ ${vnd(no)}` : ''; };
// Tổng kết khách có hoàn tiền: đã thanh toán (lễ tân + vòng 1 + vòng 2) - đã hoàn = thực thu (phần giữ lại: xét nghiệm, phí khám...)
const tongKetHoan = x => {
  const hn = x.hoan; if (!hn) return '';
  const vong = [x.dv, x.dv2, ...(x.dd || []).filter(d => d.muc === 'upsale')].filter(d => d?.nd).map(soNo), phiLt = x.lt?.co_bill && x.lt.nd ? soTien(lay(x.lt.nd, 'so tien thu')) : 0;
  const tong = vong.reduce((a, v) => a + v.tong, 0), tt = vong.reduce((a, v) => a + v.tt, 0) + phiLt, no = vong.reduce((a, v) => a + v.no, 0);
  const xin = soTien(lay(hn.nd, 'so tien hoan') || lay(hn.nd, 'xin hoan')), da = hn.trang_thai === 'da_hoan' ? soTien(lay(hn.chi, 'da hoan')) || xin : 0;
  return [tong ? `Tổng bill ${vnd(tong)}` : '', `Đã thanh toán ${vnd(tt)}${phiLt ? ` (gồm phí lễ tân ${vnd(phiLt)})` : ''}`,
    da ? `Đã hoàn ${vnd(da)}` : xin ? `Chờ hoàn ${vnd(xin)} (chưa có bill, chưa trừ)` : '', `Thực thu ${vnd(Math.max(0, tt - da))}`,
    `Còn nợ ${da ? '0 đ (khách huỷ)' : vnd(no)}`].filter(Boolean).join(' · ');
};
const ketQuaDv = d => {
  if (!d?.nd) return '';
  const tk = tienKhach(d), ds = tk ? [tk] : [];
  for (const [n, v] of d.nd.truong || []) if (v && KQ_O.some(t => khongDau(n).includes(t)) && !(tk && /tong tien|da thu|con no/.test(khongDau(n)))) ds.push(`${n.replace(/\s*\(đồng\)/i, '')}: ${v}`);
  if (d.thu_sau) ds.push(trangThaiThu(d) + (d.thu ? ` · lần thu gần nhất ${lay(d.thu, 'so tien')}` : ''));
  return ds.join(' · ');
};
// điều dưỡng: upsale tính vào doanh thu tele; sản phẩm tính riêng (không cộng vào bill tele)
const ddTom = d => {
  const ten = {upsale: 'Điều dưỡng bán dịch vụ', san_pham: 'Sản phẩm (tính riêng, không vào doanh thu tele)', tai_kham: 'Tái khám'}[d.muc] || 'Điều dưỡng';
  if (!d.nd) return `${ten} (${d.nguoi} ${gioVN(d.luc)})`;
  return `${ten} (${d.nguoi} ${gioVN(d.luc)}): ` + [d.muc === 'tai_kham' ? lay(d.nd, 'tinh trang') : lay(d.nd, 'dich vu', 'san pham'), ketQuaDv(d)].filter(Boolean).join(' · ');
};
const tomTat = nd => nd ? [nd.ma_kh, lay(nd, 'ho ten', 'ten khach'), lay(nd, 'dich vu'), lay(nd, 'gio hen') ? 'hẹn ' + lay(nd, 'gio hen') + (lay(nd, 'ngay hen') ? ' ' + lay(nd, 'ngay hen').split('-').reverse().slice(0, 2).join('/') : '') : ''].filter(Boolean).join(' · ') : '(không mở được, link cũ)';

async function mo() {
  let dl;
  try {
    dl = await api('GET');
    iconVai(dl.vai, dl.nguoi || dl.ten);
    HDN.nutNoi(h, [{le_tan: 'bg_letan', dv: 'tuvan', dd: 'dieuduong', cskh: 'cskh', kho: 'kho', hcns: 'hcns'}[dl.vai], 'bg'].filter(Boolean));
    DV_DM = dl.dv_dm || [];
    // CSKH: khoá lấy từ tài khoản; tải lại trang thì quay về đăng nhập để mở khoá lại
    if (dl.vai === 'cskh' && !location.hash) return location.replace('/');
    // Mini App: tải lại trang mất khoá sau # thì quay về /tg để mở khoá lại
    if (TG_INIT && !location.hash) return location.replace('/tg');
    await napKhoa();
    if (dl.vai === 'cskh' || TG_INIT) history.replaceState(null, '', location.pathname);
  } catch (e) {
    if (e.code === 401 && TG_INIT && sangMoi()) return;
    if (e.code === 401 && TG_INIT) return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Bàn giao khách'}), h('div', {class: 'loi', text: e.message})));
    if (e.code === 401 && !SOAT && !NHUNG) return location.replace('/'); return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Bàn giao khách'}), h('div', {class: 'loi', text: e.message}))); }
  if (dl.kid !== KID) return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Bàn giao khách'}), h('div', {class: 'loi', text: 'Link này dùng khoá cũ (quản lý đã đổi khoá). Xin quản lý gửi link mới.'})));
  // kế toán: form đối chiếu, công nợ (chủ 27/12 chuyển tài khoản kế toán sang form)
  if (dl.chi_kt) return (await import('./bg-kt.js')).moKeToan({GOC, thanhTab, $, h, api, K, KID, dl, HDN});
  if (dl.chi_ceo) TU_MOI.chiXem();
  if (dl.chi_ceo) return (await import('./bg-ceo.js?v=1230c')).moCeo({GOC, thanhTab, $, h, api, giaiK, lay, soNo, soTien, gioVN, ngayDep, ddTom, dl, SOAT});
  // tab Đề xuất (thu chi, thưởng phạt, công việc). Kho, HCNS chỉ có tab này.
  let dxMo = false, quyMo = false;
  let veTh = () => {}, veKm = () => {}, veLd = () => {}, veCt = () => {}, veKc = () => {}, moTabCs = () => {};
  const moTabDx = async t => {
    if (t === true) t = 'dx'; else if (!t) t = 'bg';
    const coDx = t === 'dx';
    $.hidden = t !== 'bg'; $dx.hidden = !coDx; $km.hidden = t !== 'km'; $quy.hidden = t !== 'quy'; $ld.hidden = t !== 'ld'; $ct.hidden = t !== 'ct'; $kc.hidden = t !== 'kc'; $th.hidden = t !== 'th'; $cv.hidden = t !== 'cv'; $cs.hidden = !t.startsWith('cs_');
    if (t.startsWith('cs_')) moTabCs(t.slice(3));
    if (t === 'ld') veLd();
    if (t === 'ct') veCt();
    if (t === 'kc') veKc();
    if (t === 'th') veTh();
    // chủ 29/12: tab Công việc (lead giao việc, nhân sự báo tiến độ / xin gia hạn), mở lại là tải mới
    if (t === 'cv') { try { await (await import('./bg-cv.js')).moCongViec({el: $cv, h, api, dl: {...dl, soat: SOAT}}); } catch (e) { $cv.replaceChildren(h('div', {class: 'loi', text: e.message})); } }
    for (const b of thanhTab.children) { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    if (t === 'km') veKm();
    if (coDx && !dxMo) { dxMo = true; try { await (await import('./bg-dx.js')).moDeXuat({el: $dx, h, api, K, KID, dl}); } catch (e) { dxMo = false; $dx.replaceChildren(h('div', {class: 'loi', text: e.message})); } }
    if (t === 'quy' && !quyMo) { quyMo = true; try { await (await import('./bg-dx.js')).moDeXuat({el: $quy, h, api, K, KID, dl, che: 'quy'}); } catch (e) { quyMo = false; $quy.replaceChildren(h('div', {class: 'loi', text: e.message})); } }
  };
  if (dl.chi_dx) {
    $.replaceChildren(); $.hidden = true;
    // kho, HCNS: tài khoản chuyển sang form (chủ 27/12), link mở thẳng app của bộ phận; ?dx=1 thì ở lại tab Đề xuất
    const vaoApp = async () => {
      const r = await api('POST', '/vao-app');
      if (r.ns_k) {
        const jwk = new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(r.ns_k.iv)}, K, C.unb64(r.ns_k.ct)));
        sessionStorage.setItem('form_ns', jwk);
      } else sessionStorage.removeItem('form_ns');
      sessionStorage.setItem('form_url', location.pathname + '#' + KID + '.' + KRAW);
      location.replace('/');
    };
    const nutApp = null && dl.app && !SOAT ? h('button', {type: 'button', class: 'nut', text: 'Mở app ' + (dl.lead ? 'HCNS + Kho' : {kho: 'Kho', hcns: 'HCNS'}[dl.vai] || ''), onclick: async e => { e.target.disabled = true; try { await vaoApp(); } catch (x) { e.target.disabled = false; alert(x.message); } }}) : null;
    if (!NHUNG) GOC.prepend(h('div', {class: 'the dau'}, h('h1', {text: dl.lead ? 'Trưởng phòng HCNS' : 'Đề xuất ' + ({kho: 'Kho', hcns: 'Phòng HCNS'}[dl.vai] || '')}), h('div', {class: 'm', text: dl.nguoi || dl.ten}), nutApp,
      dl.app && SOAT ? h('p', {class: 'm', style: 'margin-top:8px', text: `Chế độ soát chỉ xem được phần đề xuất. Nhân viên mở link này trên Telegram sẽ thấy cả các tab ${dl.lead ? 'Nhân sự, Hành chính, Kho, Nhà cung cấp, Bảo hành, Thông báo' : dl.vai === 'kho' ? 'Kho, Nhà cung cấp, Bảo hành' : 'Nhân sự, Hành chính, Thông báo'} ngay trong form này.`}) : null));
    if (new URLSearchParams(location.search).has('cv')) return moTabDx('cv');
    if (dl.app && !SOAT && !new URLSearchParams(location.search).has('dx')) { try { return await vaoApp(); } catch (x) { console.warn('vào app', x); } }
    return moTabDx(true);
  }
  const ICON = {
    bg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5h6v2.5H9zM8.5 12l2.2 2.2 4.8-4.7"/></svg>',
    dx: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
    quy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16.5 14.5h1.5"/></svg>',
    km: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></svg>',
    ld: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    cs_toi: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    cs_cho: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1.2-3.4 3.6-5 6.5-5s5.3 1.6 6.5 5M18 8v6M15 11h6"/></svg>',
    cs_ngay: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    kc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="2.5"/><path d="M8 3v3M16 3v3M8 11h8M8 15h5"/></svg>',
    th: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>',
    ct: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    cv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/></svg>',
    cs_tra: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>'};
  const nutTab = (t, ten, phu, on) => {
    const ic = h('span', {class: 'ic'}); ic.innerHTML = ICON[t];
    return h('button', {type: 'button', role: 'tab', class: on ? 'on' : '', 'data-t': t, onclick: () => moTabDx(t)}, ic, h('span', {class: 'tx'}, h('b', {text: ten}), h('small', {text: phu})));
  };
  const nutCv = () => nutTab('cv', dl.lead ? 'Giao việc' : 'Công việc', dl.lead ? 'Hạn chót, tiến độ team' : 'Việc lead giao, hạn chót', false);
  // CSKH: mọi chức năng chăm sóc thành tab trên đầu form (chủ 27/12)
  if (dl.vai === 'cskh') { thanhTab.classList.add('nhieu'); thanhTab.replaceChildren(nutTab('cs_toi', 'Khách của tôi', 'Đã nhận chăm', true), nutTab('cs_cho', 'Chờ nhận', 'Khách mới làm xong', false), nutTab('cs_ngay', 'Theo ngày', 'Khách đến theo ngày', false), nutTab('cs_tra', 'Tra cứu', 'Mã, SĐT, tên, ngày', false), nutTab('bg', 'Đặt lịch', 'Tái khám', false), nutCv(), nutTab('dx', 'Đề xuất', 'Gửi quản lý duyệt', false)); }
  else thanhTab.replaceChildren(...[nutTab('bg', 'Bàn giao', 'Hồ sơ khách', true), dl.vai === 'le_tan' ? nutTab('km', 'Kho mini', 'Hàng đang cầm, giao bù', false) : null, dl.vai === 'le_tan' ? nutTab('quy', 'Quỹ 5 triệu', 'Ghi chi, xin bù quỹ', false) : null, dl.lead && dl.vai === 'tele' ? nutTab('ld', 'Team ' + (dl.team || '').replace(/^team\s+/i, ''), 'Bàn giao, lịch hẹn, báo cáo', false) : null, dl.ctv && dl.vai === 'tele' ? nutTab('kc', 'Khách hôm nay', 'Hẹn, đến, kết quả', false) : null, dl.ctv && dl.vai === 'tele' ? nutTab('ct', 'Doanh thu của tôi', 'Tiền dịch vụ', false) : null, !dl.ctv && dl.vai === 'tele' ? nutTab('ct', 'Tháng của tôi', 'Khách, doanh thu, KPI', false) : null, dl.lead && dl.vai === 'dv' ? nutTab('ld', 'Khách hôm nay', 'Tổng hợp trong ngày', false) : null, dl.vai === 'dv' ? nutTab('ct', dl.lead ? 'Doanh thu tư vấn' : 'Doanh thu của tôi', 'Theo ngày, theo tháng', false) : null, dl.lead ? nutTab('th', 'Nhân sự thiếu hồ sơ', 'Đốc thúc bổ sung', false) : null, nutCv(), nutTab('dx', 'Đề xuất', 'Gửi quản lý duyệt', false)].filter(Boolean));
  thanhTab.hidden = false;
  PUB_KT = dl.pub_kt ? {kt: await C.nhapCongKhai(dl.pub_kt)} : null;
  const pub = {chu: await C.nhapCongKhai(dl.pub_chu)}, pubGoi = dl.pub_goi ? {goi: await C.nhapCongKhai(dl.pub_goi)} : null;
  const laDv = dl.vai === 'dv', laLt = dl.vai === 'le_tan', laCs = dl.vai === 'cskh', chonDuoc = laDv || laLt;
  // báo bù (chủ 28/12): phiếu Cọc / Hẹn lại hôm nay, hôm qua bot chưa báo nhóm bàn giao thì form tự gửi (máy chủ không đọc được kết quả)
  if (laDv) (async () => {
    for (const x of dl.cua_toi || []) {
      if (x.buoc !== 'dv' || x.da_bao_hen || (x.vong || 1) === 2) continue;
      try {
        const nd = await giaiK(x.env_k), kq = lay(nd, 'ket qua') || '';
        if (!/coc|hen lai|khong chot|fail/.test(khongDau(kq)) || !nd?.ma_kh) continue;
        const cha = x.cha_env ? await giaiK(x.cha_env).catch(() => null) : null;
        await api('POST', '/bao-hen', {id: x.id, bao: {ma: nd.ma_kh, ten: lay(nd, 'ho ten', 'ten khach') || lay(cha, 'ho ten', 'ten khach') || '', kq, ly: lay(nd, 'ly do') || ''}});
        x.da_bao_hen = 1;
      } catch (e) { console.warn('báo bù hẹn lại', e.message); }
    }
  })();
  // chủ 28/12: báo bù khách fail / hẹn lại / cọc mà bot chưa báo, form lễ tân hoặc tư vấn nào đang mở cũng làm (1 phút/lần)
  if (laDv || laLt) {
    const baoChung = async () => {
      if (document.visibilityState !== 'visible') return;
      let r; try { r = await api('GET', '/cho-bao'); } catch { return; }
      for (const x of r.ds || []) {
        try {
          const dv = await giaiK(x.dv_k), kq = dv?.ket_qua || '';
          if (!dv) continue;
          const goc = (await Promise.all((x.goc || []).map(e => giaiK(e)))).filter(Boolean);
          const ma = goc.map(g => g.ma_kh).find(Boolean) || '', ten = goc.map(g => lay(g, 'ho ten', 'ten khach')).find(Boolean) || '';
          if (!ma) continue;
          await api('POST', '/bao-hen', {id: x.id, chung: 1, bao: {ma, ten, kq, ly: dv.ly_do || ''}});
        } catch (e) { console.warn('báo bù chung', e.message); }
      }
    };
    setTimeout(baoChung, 5e3); setInterval(baoChung, 60e3);
  }
  // khách đang ở bộ phận nào: hiện dưới từng khách, tự cập nhật ~20 giây (chủ 27/12)
  const tt = ['tele', 'cskh', 'le_tan', 'dv', 'dd'].includes(dl.vai) ? taoTinhTrang({h, api, gioVN, buoc: {le_tan: 'le_tan', dv: 'dv', dd: 'dd'}[dl.vai] || '', ngay: () => ['tele', 'cskh'].includes(dl.vai) ? (dl.ngay_xem || '') : ''}) : null;
  // giải mã danh sách trong ngày
  const moDv = async d => { if (d) { d.nd = await giaiK(d.env_k); d.thu = await giaiK(d.da_thu_k); } };
  const moDsTele = async ds => {
    for (const x of ds) { if (x.hoan) { x.hoan.nd = await giaiK(x.hoan.env_k); x.hoan.chi = await giaiK(x.hoan.chi_k); } x.nd = await giaiK(x.env_k); await moDv(x.dv); await moDv(x.dv2); for (const d of x.dd || []) await moDv(d); if (x.lt) x.lt.nd = x.buoc === 'le_tan' ? x.nd : await giaiK(x.lt.env_k); }
    for (const x of ds) for (const d of x.sp || []) { d.ten = await giaiK(d.dv_k); d.xuat = await giaiK(d.xuat_k); }
    for (const x of ds) if (x.xe?.env_k) x.xeNd = await giaiK(x.xe.env_k);
    if (dl.vai === 'cskh') for (const x of ds) for (const d of [x.lt, x.dv, x.dv2, ...(x.dd || [])]) if (d) d.ten_dv = await giaiK(d.dv_k);
  };
  datDanhMuc(dl.dv_dm);
  await moDsTele(dl.tele);
  for (const d of dl.sp_cho || []) { d.ten = await giaiK(d.dv_k); d.xuat = await giaiK(d.xuat_k); d.nd = await giaiK(d.cha_env); }
  for (const x of dl.cho_thu || []) { x.nd = await giaiK(x.env_k); x.thu = await giaiK(x.da_thu_k); x.cha = await giaiK(x.cha_env); }
  for (const x of dl.dv_rieng) x.nd = await giaiK(x.env_k);
  // lead: tele xem báo cáo tháng của team, tư vấn xem tổng hợp khách trong ngày (chủ 26/12)
  if (dl.lead && dl.vai === 'tele') veLd = () => import('./bg-lead.js?v=1230g').then(m => m.moBaoCao({el: $ld, h, api, giaiK, lay, ngayDep, gioVN, hom: dl.ngay})).catch(e => $ld.replaceChildren(h('div', {class: 'loi', text: e.message})));
  if (dl.ctv && dl.vai === 'tele') veKc = () => import('./bg-ctv.js').then(m => m.khachHomNayCtv({el: $kc, h, api, giaiK, lay, ngayDep, gioVN, hom: dl.ngay})).catch(e => $kc.replaceChildren(h('div', {class: 'loi', text: e.message})));
  if (dl.ctv && dl.vai === 'tele') { let ctMo = false; veCt = () => { if (ctMo) return; ctMo = true; import('./bg-ctv.js').then(m => m.moDoanhThuCtv({el: $ct, h, api, giaiK, lay, khongDau, ngayDep, hom: dl.ngay})).catch(e => { ctMo = false; $ct.replaceChildren(h('div', {class: 'loi', text: e.message})); }); }; }
  if (!dl.ctv && dl.vai === 'tele') { let ctMo = false; veCt = () => { if (ctMo) return; ctMo = true; try { moThangTele({el: $ct, h, api, giaiK, lay, ngayDep, hom: dl.ngay, dm: dl.dv_dm}); } catch (e) { ctMo = false; $ct.replaceChildren(h('div', {class: 'loi', text: e.message})); } }; }
  if (dl.vai === 'dv') { let ctMo = false; veCt = () => { if (ctMo) return; ctMo = true; import('./bg-tv-dt.js').then(m => m.moDoanhThuTv({el: $ct, h, api, giaiK, lay, khongDau, ngayDep, hom: dl.ngay})).catch(e => { ctMo = false; $ct.replaceChildren(h('div', {class: 'loi', text: e.message})); }); }; }
  // lead tư vấn: chỉ khách của NGÀY LỊCH hôm nay; sau 19h tele đã bàn giao lịch ngày mai (ngày làm việc tele) thì không tính vào (chủ 29/12)
  const dlHomNay = () => { const n = dl.ngay_hien; if (!n) return dl; const dung = x => !x.ngay || x.ngay === n; return {...dl, tele: (dl.tele || []).filter(dung), dv_rieng: (dl.dv_rieng || []).filter(dung)}; };
  if (dl.lead && dl.vai === 'dv') veLd = () => import('./bg-lead.js?v=1230g').then(m => m.khachHomNay({el: $ld, h, dl: dlHomNay(), lay, soNo, soTien, gioVN, ngayDep, ddTom})).catch(e => $ld.replaceChildren(h('div', {class: 'loi', text: e.message})));
  // lead: ai trong bộ phận còn thiếu mục bàn giao (hôm nay + hôm qua còn hạn), để đốc thúc (chủ 28/12)
  if (dl.lead) veTh = async () => {
    $th.replaceChildren(h('div', {class: 'the'}, h('p', {class: 'm', text: 'Đang tải...'})));
    try {
      const r = await api('GET', '/thieu-hs');
      const nut = h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: () => veTh()});
      if (!r.ds.length) return $th.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Nhân sự thiếu hồ sơ'}), h('p', {text: 'Bộ phận không ai thiếu mục bàn giao nào.'}), nut));
      const theoNg = new Map();
      for (const x of r.ds) for (const d of x.dong) { if (!theoNg.has(d.nguoi)) theoNg.set(d.nguoi, []); theoNg.get(d.nguoi).push({x, muc: d.muc}); }
      $th.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Nhân sự thiếu hồ sơ'}),
        h('p', {class: 'm', text: `${theoNg.size} người còn thiếu, ${r.ds.length} khách chưa đóng hồ sơ. Hồ sơ hôm qua chỉ sửa được đến hết hôm nay.`}),
        ...[...theoNg].map(([ng, ds]) => h('div', {class: 'bg-tele'}, h('b', {text: `${ng} · ${ds.length} khách`}),
          ...ds.map(({x, muc}) => h('div', {}, h('span', {class: 'm', text: `${x.ma || 'Chưa có mã'}${x.ten ? ' - ' + x.ten : ''}${x.ngay < r.ngay ? ' (hôm qua, hết hạn tối nay)' : ''}: `}), [].concat(muc).join(', '))))),
        nut));
    } catch (e) { $th.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  for (const x of dl.hoan || []) { x.nd = await giaiK(x.env_k); x.duyet = await giaiK(x.duyet_k); x.chi = await giaiK(x.chi_k); }
  // điều dưỡng: form riêng (upsale, bán sản phẩm, tái khám)
  if (dl.vai === 'dd') {
    for (const x of dl.dd_rieng || []) await moDv(x);
    return (await import('./bg-dd.js')).moDd({noteThu, $, h, K, anhVt, api, C, pub, niemKt, dl, giaiK, maHoaK, oTruong, giaTri, lay, soTien, vnd, soNo, ketQuaDv, trangThaiThu, tepThanhSrc, gioVN, ngayDep, ngayNgan, khongDau, veTruong, ddTom, tt});
  }

  const oTen = h('input', {type: 'text', list: 'bg-ns', autocomplete: 'name', placeholder: 'Họ và tên', value: localStorage.getItem('bg_ten') || ''});
  if (dl.nguoi) { oTen.value = dl.nguoi; oTen.readOnly = true; oTen.title = 'Link riêng của bạn, tên đã điền sẵn'; }
  document.getElementById('bg-ns')?.remove();
  document.body.append(h('datalist', {id: 'bg-ns'}, dl.nhan_su.map(n => h('option', {value: n.ten}))));
  const oMa = h('input', {type: 'text', placeholder: 'vd KH46057, CTV12345 hoặc TR2115', autocapitalize: 'characters'});
  // tele tra khách trên CRM theo mã KH (chủ 27/12): hiện thông tin + lịch sử chăm sóc, gửi phiếu thì gắn kèm. Không có SĐT.
  let crmTra = null; const vungCrm = h('div', {});
  const theCrm = x => h('div', {class: 'bg-v1'},
    h('b', {text: `CRM: ${x.ma} · ${x.ten || ''}`}),
    veTruong([['Dịch vụ', x.dich_vu], ['Nguồn', x.nguon], ['Cơ sở', x.co_so], ['Phụ trách', x.phu_trach], ['Tạo lúc', x.tao]]),
    x.ghi_chu?.length ? h('details', {open: true}, h('summary', {text: `Lịch sử CRM (${x.ghi_chu.length} ghi chú)`}), x.ghi_chu.map(n => h('div', {class: 'm'}, `${n.luc} · ${n.nguoi}: `, h('span', {style: 'color:inherit', text: n.nd})))) : h('div', {class: 'm', text: 'CRM chưa có ghi chú cho khách này.'}),
    x.cuoc_goi?.length ? h('details', {}, h('summary', {text: `Cuộc gọi tổng đài (${x.cuoc_goi.length} cuộc, 3 tháng gần nhất)`}), x.cuoc_goi.map(n => h('div', {class: 'm', text: `${n.luc} · ${n.nguoi || '?'} · ${n.chieu} · ${n.kq}${n.giay ? ' · ' + (n.giay >= 60 ? Math.floor(n.giay / 60) + ' phút ' + n.giay % 60 + 's' : n.giay + 's') : ''}`}))) : h('div', {class: 'm', text: 'CRM chưa có cuộc gọi nào với khách này.'}));
  const veCrm = (x, loi) => vungCrm.replaceChildren(loi ? h('div', {class: 'loi', text: loi}) : !x ? '' : theCrm(x));
  const traCrm = async (im = false) => {
    const ma = oMa.value.toUpperCase().replace(/\s+/g, '').replace(/^KH0*(\d)/, 'KH$1');
    if (!/^KH\d{1,9}$/.test(ma)) { crmTra = null; if (!im) veCrm(null, 'Mã CRM có dạng KH + số (vd KH46057). Mã CTV không tra CRM được.'); return null; }
    if (crmTra?.ma === ma) return crmTra;
    if (!im) vungCrm.replaceChildren(h('div', {class: 'm', text: 'Đang tra CRM...'}));
    try {
      const r = await api('POST', '/crm', {ma});
      if (!r.thay) { crmTra = null; if (!im) veCrm(null, `Không thấy ${ma} trên CRM. Kiểm tra lại mã.`); return null; }
      crmTra = r; veCrm(r);
      const oHt = cacO?.find(o => o.f.id === 'ho_ten'); if (oHt && !oHt.el.value && r.ten) oHt.el.value = r.ten;
      return r;
    } catch (e) { crmTra = null; if (!im) veCrm(null, e.message); return null; }
  };
  const nutCrm = dl.vai === 'tele' ? h('button', {type: 'button', class: 'btn phu', text: 'Tra CRM', onclick: () => traCrm()}) : null;
  if (nutCrm) oMa.addEventListener('change', () => traCrm());
  const oTep = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'});
  let ghiAm = null; // tạo sau khi có oMa (chỉ form tư vấn)
  // ô tích "Đã thu tiền" ngay dưới Hình thức thu: tích thì bắt buộc gửi ảnh bill, không tích = chưa thu
  const oDaThuTich = h('input', {type: 'checkbox', id: 'f_da_thu_tich'});
  const sao = () => h('span', {class: 'bat', text: ' (ghi tiền vào ô nào là tự tính đã thu, ô đó bắt buộc ảnh)'});
  // thu chia theo hình thức: mỗi dòng (tiền mặt / chuyển khoản / quẹt thẻ) có số tiền + ảnh riêng (chủ 27/12)
  const ctThu = chiaThu({h, soTien}, 'ct_thu'), ctNo = chiaThu({h, soTien}, 'ct_no');
  const khoiBill = h('div', {}, h('label', {class: 'o'}, laLt ? 'Tiền phí đã thu theo từng hình thức' : 'Tiền đã thu theo từng hình thức', sao()), ctThu.khoi);
  // ô tích thứ 2 dưới phần Thu nợ: khách trả nốt nợ ngay (vd thu trước khi làm, làm xong thu)
  const oThuNoTich = h('input', {type: 'checkbox', id: 'f_thu_no_tich'});
  const khoiThuNo = h('div', {class: 'bg-tele', hidden: true}, h('label', {class: 'o', for: 'f_thu_no_tich'}, oThuNoTich, ' Đã thu nợ (khách đã trả nốt phần nợ)'),
    h('div', {id: 'ct_no_khoi'}, h('label', {class: 'o'}, 'Tiền nợ đã thu theo từng hình thức', sao()), ctNo.khoi),
    h('p', {class: 'm', text: 'Không tích = khách vẫn còn nợ, nằm trong mục Thu công nợ.'}));
  const khoiThu = h('div', {class: 'bg-tele'}, h('label', {class: 'o', for: 'f_da_thu_tich'}, oDaThuTich, laLt ? ' Đã thu phí' : ' Đã thu tiền'), khoiBill,
    h('p', {class: 'm', text: laLt ? 'Không tích = CHƯA thu phí.' : 'Không tích = CHƯA tính là đã thu: khách vào mục Thu công nợ, khi thu được thì bấm Thu công nợ và gửi bill.'}));
  // lễ tân: chụp CCCD, giấy tờ (bắt buộc, trừ khi khách không mang)
  const oCccd = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'}), oKhongGt = h('input', {type: 'checkbox', id: 'f_khong_gt'});
  const khoiCccd = h('div', {class: 'bg-tele'}, h('label', {class: 'o'}, 'Ảnh CCCD, giấy tờ khách', h('span', {class: 'bat', text: ' *'})), oCccd,
    h('label', {class: 'o', for: 'f_khong_gt'}, oKhongGt, ' Khách không mang giấy tờ (ghi lý do ở Ghi chú lễ tân)'));
  // ô mã KH đã có cố định ở trên, bỏ dòng trùng nếu mẫu có ghi thêm
  dl.mau = dl.mau.filter(f => !/^(ma (khach hang|kh|khach)|ma)$/.test(khongDau(f.nhan || '').trim()));
  const cacO = dl.mau.map(f => oTruong(f, dl.nhan_su));
  // link riêng tư vấn: ô Tư vấn tự chọn sẵn tên chủ link
  if (dl.nguoi && !laLt) for (const o of cacO) if (o.f.kieu === 'nhan_su' && khongDau(o.f.nhan).includes(laDv ? 'tu van' : 'tele') && [...(o.el.options || [])].some(x => x.value === dl.nguoi)) o.el.value = dl.nguoi;
  const bao = h('div', {}), vungTele = h('div', {}), vungDs = h('div', {}), vungHoSo = h('div', {});
  const oVong = h('select', {}, h('option', {value: '1', text: 'Vòng 1 (tư vấn lần đầu)'}), h('option', {value: '2', text: 'Chốt thêm (vòng kế tiếp)'}));
  // số vòng hiển thị = thứ tự bill bán của khách, đánh nối tiếp giữa tư vấn và điều dưỡng (chủ 27/12); máy chủ chốt số khi gửi
  const theSoVong = h('div', {class: 'bg-kq', hidden: true});
  const ddChot = d => d.muc === 'upsale' && !(d.nd && /khong chot|hen lai/.test(khongDau(lay(d.nd, 'ket qua') || '')));
  const soVongToi = () => suaX ? suaX.stt || suaX.vong || 1 : 1 + (cha?.dv ? 1 : 0) + (cha?.dv2 ? 1 : 0) + (cha?.dd || []).filter(ddChot).length;
  const veSoVong = () => { if (!laDv) return; const v = soVongToi(); theSoVong.hidden = false; theSoVong.textContent = `Phiếu này là VÒNG ${v} của khách (bill bán thứ ${v}, đánh số chung với điều dưỡng).`; };
  // vòng 2 chỉ điền dịch vụ + tiền; thông tin khác vòng 1 đã điền (hiện ở phần trên để xem)
  // có ghi tiền đã thu / tiền cọc, hoặc chọn thu sau => cần bill mới tính là đã thu
  const coTien = () => laLt ? oDaThuTich.checked : laDv && (oDaThuTich.checked || (coNo() && oThuNoTich.checked) || cacO.some(o => !o.khoi.hidden && ((o.tien && !/tong tien/.test(khongDau(o.f.nhan)) && giaTri(o)) || (/hinh thuc thu/.test(khongDau(o.f.nhan)) && /thu sau|ve nha/.test(khongDau(giaTri(o)))))));
  const timO = t => cacO.find(o => khongDau(o.f.nhan).includes(t));
  const soCua = o => o ? Number(String(o.el.value || '').replace(/\D/g, '')) || 0 : 0;
  // 3 ô tiền mặt / chuyển khoản / quẹt thẻ phải cộng đúng bằng ô trên: lễ tân = Số tiền phí, tư vấn = Đã thu (chỉ ghi cọc thì = Tiền cọc)
  ctThu.layCan = () => { if (laLt) return {so: soCua(timO('so tien')), nhan: 'Số tiền phí'};
    const dt = soCua(oDaThu); if (dt) return {so: dt, nhan: 'ô Đã thu'};
    return {so: soCua(cacO.find(o => o.tien && /tien coc/.test(khongDau(o.f.nhan)))), nhan: 'ô Tiền cọc'}; };
  ctNo.layCan = () => ({so: soCua(oNo), nhan: 'ô Còn nợ'});
  for (const o of cacO) if (o.tien) o.el.addEventListener('input', () => { ctThu.ve(); ctNo.ve(); });
  const oTong = timO('tong tien'), oDaThu = timO('da thu'), oNo = timO('con no'), oThuNo = timO('thu no'), oHenThu = timO('hen ngay thu');
  // Tổng tiền dịch vụ = Tiền dịch vụ + Tiền xét nghiệm + Phụ phí (tự cộng, không gõ tay)
  const oTp = [timO('tien dich vu'), timO('tien xet nghiem'), timO('phu phi')].filter(Boolean);
  // ô "Trừ tiền cọc - khám" ngay TRÊN Tổng (chủ 25/12): tư vấn tự điền số, Tổng = 3 ô tiền - số trừ. Lễ tân có thu thì gợi ý số đó
  const oTruLt = h('input', {type: 'text', id: 'f_tru_lt', inputmode: 'numeric', placeholder: 'Không trừ thì để trống'}), ghiTruLt = h('p', {class: 'm'}), nutDienLt = h('button', {type: 'button', class: 'btn phu', hidden: true});
  const khoiTruLt = h('div', {hidden: !laDv || !oTong || !oTp.length}, h('label', {class: 'o', for: 'f_tru_lt', text: 'Trừ tiền cọc - khám (đồng)'}), h('div', {class: 'tien-o'}, oTruLt, h('span', {class: 'm', text: ' đ'})), ghiTruLt, nutDienLt);
  const khLt = () => cha || (suaX && (dl.tele || []).find(t => t.nd?.ma_kh && t.nd.ma_kh === suaX.nd?.ma_kh)) || null;
  const phiLtCha = () => { const k = khLt(); return k?.lt?.co_bill && k.lt.nd ? soTien(lay(k.lt.nd, 'so tien thu')) : 0; };
  const truLtVongKhac = () => { const k = khLt(), v = oVong.value === '2' ? k?.dv : k?.dv2; return v?.nd ? soTien(lay(v.nd, 'tru coc kham', 'tru phi le tan')) : 0; };
  const soTruLt = () => soTien(oTruLt.value);
  // ô "Trừ tiền xe" (chủ 27/12): tư vấn thoả thuận với khách nên tự điền, không trừ thì để trống. Tổng = 3 ô tiền - cọc/khám - tiền xe
  const oTruXe = h('input', {type: 'text', id: 'f_tru_xe', inputmode: 'numeric', placeholder: 'Không trừ thì để trống'});
  const goiYXe = h('p', {class: 'm', style: 'font-weight:600'});
  const khoiTruXe = h('div', {hidden: !laDv || !oTong || !oTp.length}, h('label', {class: 'o', for: 'f_tru_xe', text: 'Trừ tiền xe (đồng)'}), h('div', {class: 'tien-o'}, oTruXe, h('span', {class: 'm', text: ' đ'})), h('p', {class: 'm', text: 'Tiền xe thoả thuận với khách. Không trừ thì để trống.'}), goiYXe);
  const soTruXe = () => soTien(oTruXe.value);
  const apTruLt = () => {
    khoiTruLt.hidden = !laDv || !oTong || !oTp.length; khoiTruXe.hidden = khoiTruLt.hidden;
    const phi = phiLtCha(), khac = truLtVongKhac(), k = khLt(), loai = k?.lt?.nd ? lay(k.lt.nd, 'loai phi') : '';
    ghiTruLt.textContent = [phi ? `Lễ tân đã thu${loai ? ' (' + loai + ')' : ''}: ${vnd(phi)}.` : '',
      khac ? `Vòng ${oVong.value === '2' ? 1 : 2} đã trừ ${vnd(khac)} rồi, cẩn thận trừ 2 lần.` : '',
      soTruLt() || soTruXe() ? `Tổng tiền dịch vụ ở dưới ĐÃ TRỪ ${vnd(soTruLt() + soTruXe())}${soTruXe() ? ` (gồm tiền xe ${vnd(soTruXe())})` : ''}.` : ''].filter(Boolean).join(' ');
    nutDienLt.hidden = !phi || soTruLt() === phi; nutDienLt.textContent = `Điền ${vnd(phi)}`;
  };
  const apTong = () => { if (!oTong || !oTp.length) return; apTruLt(); const c = oTp.reduce((a, o) => a + soCua(o), 0), t = c ? Math.max(0, c - soTruLt() - soTruXe()) : 0; oTong.el.value = t ? t.toLocaleString('vi-VN') : ''; oTong.el.dispatchEvent(new Event('input')); };
  oTruLt.addEventListener('input', () => { const n = soTien(oTruLt.value); oTruLt.value = n ? n.toLocaleString('vi-VN') : ''; apTong(); });
  oTruXe.addEventListener('input', () => { const n = soTien(oTruXe.value); oTruXe.value = n ? n.toLocaleString('vi-VN') : ''; apTong(); });
  nutDienLt.onclick = () => { const n = phiLtCha(); oTruLt.value = n ? n.toLocaleString('vi-VN') : ''; apTong(); };
  // chia doanh số cho tư vấn hỗ trợ (chủ 30/12), ngay dưới ô Tổng tiền
  const chiaDs = laDv && oTong ? khoiChia({h, soTien, vnd, tvDs: () => dl.tv_ds || [], toi: () => dl.nguoi || oTen.value.trim(), layGoc: () => soCua(timO('tien dich vu')) || soCua(oTong)}) : null;
  if (chiaDs) for (const o of oTp) o.el.addEventListener('input', chiaDs.ve);
  if (oTong && oTp.length) { oTong.el.readOnly = true; oTong.el.placeholder = 'Tự cộng 3 ô trên, trừ tiền cọc - khám'; oTong.el.style.background = '#f3f6fa'; for (const o of oTp) o.el.addEventListener('input', apTong); }
  let noTay = false; // người điền tự sửa ô Còn nợ thì không tự tính đè
  const coNo = () => soCua(oNo) > 0;
  const oHtThu = timO('hinh thuc thu');
  const thuSauHet = () => /thu sau|ve nha/.test(khongDau(giaTri(oHtThu || {el: {}})));
  const conNo = () => coNo() && !oThuNoTich.checked;
  // tích "Đã thu" thì hiện các dòng thu, ẩn ô chọn 1 hình thức (hình thức lấy theo các dòng đã ghi)
  // 3 ô tiền mặt / chuyển khoản / quẹt thẻ luôn hiện; ghi tiền là tự tích, bỏ tích thì xoá các ô
  const apTich = () => { if (oHtThu) oHtThu.khoi.hidden = oDaThuTich.checked; };
  ctThu.onDoi = t => { oDaThuTich.checked = t > 0; apTich(); }; ctNo.onDoi = t => { oThuNoTich.checked = t > 0; };
  oDaThuTich.addEventListener('change', () => { if (!oDaThuTich.checked) ctThu.xoa(); apTich(); });
  oThuNoTich.addEventListener('change', () => { if (!oThuNoTich.checked) ctNo.xoa(); });
  const apNo = () => {
    if (oNo && !noTay && oTong && oDaThu) { const no = soCua(oTong) - soCua(oDaThu); oNo.el.value = soCua(oTong) && soCua(oDaThu) && no > 0 ? no.toLocaleString('vi-VN') : ''; }
    if (oThuNo) oThuNo.khoi.hidden = !coNo();
    // hẹn ngày trả / về nhà thu = chưa cầm tiền: không có ô tích thu nợ, không bắt bill, có ô chọn ngày hẹn trả
    const cachNo = giaTri(oThuNo || {el: {}}), henSau = /hen ngay|ve nha/.test(khongDau(cachNo));
    khoiThuNo.hidden = !coNo() || henSau;
    if (henSau) oThuNoTich.checked = false;
    if (oHenThu) oHenThu.khoi.hidden = !((coNo() && henSau) || thuSauHet());
  };
  if (oNo) oNo.el.addEventListener('input', () => { noTay = !!oNo.el.value; apNo(); });
  for (const o of [oTong, oDaThu, oThuNo, oHtThu]) o?.el.addEventListener(o === oThuNo || o === oHtThu ? 'change' : 'input', apNo);
  const laV2 = () => laDv && oVong.value === '2';
  // vòng 2 đủ ô và chức năng như vòng 1 (chủ chốt 25/12): thu nợ, hẹn thu, bill, ghi chú...
  // ô thông tin khách (bác sĩ, chẩn đoán, nghề nghiệp...) điền sẵn theo vòng 1 nếu còn trống; tiền, dịch vụ, kết quả, ghi chú để trống tự điền
  const apVong = () => {
    for (const o of cacO) o.khoi.hidden = false;
    const v1 = laV2() && !suaX && cha?.dv?.nd?.truong;
    if (v1) for (const o of cacO) {
      if (o.tien || o.el.value || /dich vu|ket qua|ly do|ghi chu|hinh thuc thu|thu no|hen ngay thu|da thu|con no|coc/.test(khongDau(o.f.nhan))) continue;
      const v = v1.find(([n]) => n === o.f.nhan)?.[1]; if (v) o.el.value = v;
    }
    apTong(); apNo(); apTich(); try { veSoVong(); } catch { /* form chưa dựng xong */ }
  };
  oVong.addEventListener('change', apVong);
  // Tư vấn chỉ xem thông tin chốt của chính mình; lead tư vấn xem hết
  const xemCt = d => !laDv || dl.lead || !dl.nguoi || d?.nguoi === dl.nguoi;
  // chủ 27/12: tư vấn chốt mà chưa thu tiền (thanh toán sau, chưa có bill) thì ghi chú ngay trên danh sách khách, kèm số tiền cần thu và tư vấn nào chốt
  const chuaThu = x => [x.dv, x.dv2].filter(d => d && d.thu_sau && !d.da_thu_luc && (!d.co_bill || d.con_no)).map(d => noteThu(d, 'Thu xong điều dưỡng mới tiếp nhận được.'));
  const dvTom = (d, v) => d ? `Vòng ${v}: ${d.nguoi} ${gioVN(d.luc)}` : '';
  // chủ 30/12: tele thấy khách KHÔNG CHỐT kèm lý do tư vấn ghi. Chủ 30/12 trưa: bỏ nghe ghi âm (tele không nghe, mỗi file ~9MB)
const veTvCham = (h, ds) => (ds || []).length ? h('div', {style: 'margin-top:6px'}, ...ds.map(c => c.tt !== 'xong'
    ? h('div', {class: 'm', text: c.tt === 'loi' ? 'Không chấm được ghi âm tư vấn này.' : '⏳ Đang tóm tắt ghi âm tư vấn, vài phút nữa xem lại.'})
    : h('div', {style: 'margin:4px 0'}, h('b', {text: '📝 Tóm tắt buổi tư vấn' + (c.nguoi ? ' (' + c.nguoi + ')' : '')}),
      c.tom_tat ? h('div', {text: c.tom_tat}) : null, c.nhu_cau ? h('div', {text: 'Nhu cầu, băn khoăn: ' + c.nhu_cau}) : null,
      c.ket_qua ? h('div', {text: 'Vì sao chưa chốt: ' + c.ket_qua}) : null,
      c.keo_lai?.length ? h('div', {text: 'Gợi ý gọi kéo lại: ' + c.keo_lai.join('; ')}) : null))) : null;
  const theFail = x => {
    const f = [x.dv2, x.dv].find(d => d?.nd && /^khong chot/.test(khongDau(lay(d.nd, 'ket qua') || '')));
    if (!f && !x.tv_cham) return null;
    const vung = h('div');
    const nghe = async e => {
      e.stopPropagation(); const n = e.currentTarget; n.disabled = true; n.textContent = 'Đang tải ghi âm...';
      try { const r = await api('POST', '/ga-fail', {goc_id: x.id}); const ds = [];
        for (const g of r.ds || []) { const o = await giaiK(g.env).catch(() => null); if (o?.src) ds.push(h('div', {style: 'margin:6px 0'}, h('div', {class: 'm', text: `Tư vấn ${g.nguoi || ''} · ${gioVN(g.luc)} · ${o.ten || ''}`}), h('audio', {controls: true, preload: 'metadata', src: o.src, style: 'width:100%'}))); }
        vung.replaceChildren(...(ds.length ? ds : [h('p', {class: 'm', text: 'Chưa có ghi âm nào.'})])); n.remove();
      } catch (er) { n.disabled = false; n.textContent = '🎧 Nghe ghi âm tư vấn'; alert(er.message); }
    };
    return h('div', {class: 'loi', style: 'margin-top:6px', onclick: e => e.stopPropagation()},
      h('b', {text: `❌ Không chốt${f ? ' (tư vấn ' + f.nguoi + ')' : ''}`}),
      f ? h('div', {style: 'white-space:pre-line', text: 'Lý do: ' + (lay(f.nd, 'ly do') || '(tư vấn chưa ghi)')}) : null,
      veTvCham(h, x.tv_cham), vung);
  };
  let cha = null; // khách tele đã chọn (tư vấn)
  let nhap = null; // bản nháp đang điền dở (nhap.js)
  let theForm = null;
  const vungNhap = h('div', {'data-bo-nhap': ''});
  const kyX = {h, dl, C, pub, tepThanhSrc, api, giaiK, gioVN, maHoaK}, ky = laDv ? khoiKy(kyX) : {el: null, co: () => false, danhDau() {}, xoa() {}};
  // CSKH: chỉ xem tên dịch vụ, ai làm, lúc nào. Không hiện ô tiền nào (máy chủ cũng không gửi gói có tiền)
  const laOTien = n => /tien|chia doanh|coc|thu phi|phu phi|da thu|con no|thanh toan|bill|gia\b/.test(khongDau(n));
  const MUC_CS = {upsale: 'Điều dưỡng bán dịch vụ', san_pham: 'Điều dưỡng bán sản phẩm', tai_kham: 'Tái khám'};
  const dongCs = (ten, d) => d ? h('div', {class: 'bg-kq', style: 'white-space:pre-line', text: `${ten} · ${d.chi_ngay ? (d.ngay_chu || (isNaN(d.luc) ? '-' : new Date(d.luc).toLocaleDateString('vi-VN'))) : d.nguoi + ' · ' + gioVN(d.luc)}${d.ten_dv && (d.ten_dv.dich_vu || d.ten_dv.san_pham) ? ' · ' + [d.ten_dv.dich_vu, d.ten_dv.san_pham].filter(Boolean).join(', ') : ''}${d.tk_loai?.length ? ' · ' + d.tk_loai.join(', ') : ''}${d.ghi ? ' · ' + d.ghi : ''}`}) : null;
  const moCs = async (r, ma) => {
    const x = {id: r.id, buoc: r.buoc, nguoi: r.nguoi, luc: r.luc, ngay: r.ngay, xong_luc: r.xong_luc, nd: await giaiK(r.env_k), dd: r.dd || []};
    x.ls = [...(r.lt_ds || []).map(d => ['Lễ tân tiếp nhận', d]), ...(r.dv_ds || []).map(d => [d.vong === 2 ? 'Vòng ' + (d.stt || 2) : 'Tư vấn vòng 1', d]), ...x.dd.map(d => [d.muc === 'upsale' && d.vong > 1 ? 'Vòng ' + d.vong + ' · Điều dưỡng bán' : MUC_CS[d.muc] || 'Điều dưỡng', d])];
    for (const [, d] of x.ls) d.ten_dv = await giaiK(d.dv_k);
    // phiếu công điều dưỡng: ngày làm, dịch vụ, ekip và ghi chú (lời dặn bác sĩ)
    for (const c of r.cong || []) x.ls.push([`Phiếu công ${c.so}${c.nguoi_lap ? ' (' + c.nguoi_lap + ')' : ''}`, {chi_ngay: 1, luc: c.ngay ? Date.parse(c.ngay + 'T12:00:00+07:00') : c.luc,
      ten_dv: c.dich_vu ? {dich_vu: c.dich_vu} : null, ghi: (c.cong || []).map(([v, n]) => `${v}: ${n}`).join(', ') + (c.ghi_chu ? '\nGhi chú: ' + c.ghi_chu : '')}]);
    // khách cũ (kho hồ sơ trước khi có form): ngày đến + tên dịch vụ
    const cu = await giaiK(r.cu_k);
    if (cu) { for (const c of cu.cu || []) x.ls.push(['Hồ sơ cũ', {chi_ngay: 1, luc: Date.parse(c.ngay + 'T12:00:00+07:00'), ten_dv: c.dv ? {dich_vu: c.dv} : null}]); if (!x.nd) x.nd = cu; }
    // hồ sơ CSKH cũ trên Google Sheet: ngày làm DV, dịch vụ, sản phẩm, ekip, các lần gọi chăm sóc
    const bang = await giaiK(r.bang_k);
    if (bang) {
      const lucN = g => Date.parse(g + 'T12:00:00+07:00');
      for (const b of bang.bang || []) {
        x.ls.push(['Hồ sơ CSKH cũ', {chi_ngay: 1, luc: lucN(b.ngay), ten_dv: {dich_vu: b.dv, san_pham: b.sp}, ghi: [b.ekip, b.cskh ? 'CSKH ' + b.cskh : '', b.tt, b.ghi].filter(Boolean).join(' · ')}]);
        for (const c of b.cs || []) x.ls.push([`Chăm sóc ${c.moc}`, {chi_ngay: 1, luc: c.ngay ? lucN(c.ngay) : lucN(b.ngay) + 1, ngay_chu: c.ngay ? '' : c.ngay_goc || '', ghi: [c.nd, c.td ? 'Thái độ: ' + c.td : ''].filter(Boolean).join(' · ')}]);
      }
      if (!x.nd || !(x.nd.truong || []).length) x.nd = {...bang, ma_kh: x.nd?.ma_kh || bang.ma_kh};
    }
    if (!x.nd) x.nd = {ma_kh: ma || '', truong: []};
    if (GOI && r.sdt_goi) try { x.so = (await C.moNiemPhong(r.sdt_goi, 'goi', GOI)).sdt; } catch {}
    // tư vấn ghi Fail và không có điều dưỡng: khách chưa làm dịch vụ, không đưa vào CSKH
    x.fail = !x.dd.length && x.ls.some(([, d]) => /fail/i.test(d.ten_dv?.ket_qua || '')) && !x.ls.some(([, d]) => /chot|chốt|coc|cọc/i.test(d.ten_dv?.ket_qua || ''));
    return x;
  };
  const lichSuCs = x => x.ls ? x.ls.sort((a, b) => (a[1].luc || 0) - (b[1].luc || 0)).map(([t, d]) => dongCs(t, d)) : [x.lt ? dongCs('Lễ tân tiếp nhận', x.lt) : null, dongCs('Tư vấn vòng 1', x.dv), dongCs('Vòng ' + (x.dv2?.stt || 2), x.dv2), ...(x.dd || []).map(d => dongCs(d.muc === 'upsale' && d.vong > 1 ? 'Vòng ' + d.vong + ' · Điều dưỡng bán' : MUC_CS[d.muc] || 'Điều dưỡng', d))];

  // sửa phiếu đã gửi (trong ngày, hoặc khách còn nợ): điền lại form từ bản cũ, gửi bản mới thay bản cũ
  let suaX = null;
  const vungSua = h('div', {});
  // nút sửa ngay trong khung khách: chỉ phiếu của chính mình còn trong hạn sửa (có trong "Phiếu mình đã gửi")
  const nutSuaVong = (d, v) => { const p = laDv && d && (dl.cua_toi || []).find(c => c.id === d.id); return p ? h('button', {type: 'button', class: 'btn phu', style: 'margin-top:6px', text: `Sửa vòng ${v}`, onclick: () => batSua(p)}) : null; };
  // bổ sung ghi âm cho phiếu đã gửi: chọn tệp xong tự mở bản sửa, đính tệp và gửi luôn (chủ yêu cầu 27/12)
  const nutAmVong = (d, v) => { const p = laDv && d && (dl.cua_toi || []).find(c => c.id === d.id); return p ? nutAm(p, `🎙️ Bổ sung ghi âm vòng ${v}`) : null; };
  const nutAm = (p, nhan) => {
    const chon = h('input', {type: 'file', multiple: true, accept: TEP_AM + ',' + TEP_VB}); chon.hidden = true; chon.dataset.tachTep = '1';
    chon.addEventListener('change', async e => {
      e.stopPropagation();
      const tep = [...chon.files]; chon.value = ''; if (!tep.length) return;
      await batSua(p); if (suaX !== p) return;
      try { const dt = new DataTransfer(); for (const f of tep) dt.items.add(f); oTep.files = dt.files; oTep.dispatchEvent(new Event('change', {bubbles: true})); }
      catch { alert('Máy này không tự đính được tệp: chọn lại ghi âm ở ô "Ảnh khác, ghi âm tư vấn" rồi bấm "Gửi bản sửa".'); return; }
      nut.scrollIntoView({behavior: 'smooth', block: 'center'}); setTimeout(() => nut.click(), 300);
    });
    return h('span', {}, h('button', {type: 'button', class: 'btn phu', style: 'margin:6px 0 0 6px', text: nhan, onclick: () => chon.click()}), chon);
  };
  const batSua = async x => {
    try {
      x.nd = x.nd || await giaiK(x.env_k);
      if (!x.nd) throw new Error('Không mở được phiếu này');
      chonKhach(null); suaX = x; nhap?.tamDung(true);
      oMa.value = x.nd.ma_kh || ''; oMa.disabled = true;
      if (laDv) { oVong.value = String(x.vong || 1); oVong.disabled = true; }
      for (const o of cacO) {
        const v = (x.nd.truong || []).find(([n]) => n === o.f.nhan)?.[1] || '';
        o.el.value = o.tien ? (String(v).replace(/\D/g, '') ? Number(String(v).replace(/\D/g, '')).toLocaleString('vi-VN') : '') : v;
      }
      { const n = soTien(lay(x.nd, 'tru coc kham', 'tru phi le tan')); oTruLt.value = n ? n.toLocaleString('vi-VN') : ''; }
      { const n = soTien(lay(x.nd, 'tru tien xe')); oTruXe.value = n ? n.toLocaleString('vi-VN') : ''; }
      chiaDs?.dat(chiaCua(x.nd));
      noTay = !!(oNo && oNo.el.value);
      oDaThuTich.checked = !!x.co_bill; oThuNoTich.checked = false; ctThu.datTu(lay(x.nd, 'hinh thuc thu')); apTich();
      if (laDv) apVong(); else apNo();
      nut.textContent = 'Gửi bản sửa';
      vungSua.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Đang SỬA phiếu ${x.nd.ma_kh} gửi ${ngayDep(x.ngay)} ${gioVN(x.luc)}${x.so_sua ? ` (đã sửa ${x.so_sua} lần)` : ''}.`}),
        h('div', {text: 'Sửa xong bấm "Gửi bản sửa". Bản cũ vẫn được giữ, quản lý xem được ô nào đã đổi. Ảnh, bill đã gửi giữ nguyên, chỉ chọn thêm nếu cần.'}),
        h('button', {type: 'button', class: 'btn phu', text: 'Huỷ sửa', onclick: () => location.reload()})));
      vungSua.scrollIntoView({behavior: 'smooth', block: 'start'});
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  // chủ 28/12: phiếu kế toán đánh Lệch hiện đỏ trên đầu danh sách, sửa xong tự về chờ soát lại
  const lechDong = x => x.kt_lech ? h('div', {class: 'loi', style: 'margin-top:4px', text: `❌ Kế toán ${x.kt_nguoi || ''} báo SAI: ${x.kt_lech}. Bấm "Sửa" nhập lại cho đúng.`}) : null;
  const lechBao = ds => { const n = ds.filter(x => x.kt_lech).length; return n ? h('div', {class: 'loi', text: `Có ${n} phiếu kế toán báo sai tiền, đang ở đầu danh sách. Sửa xong kế toán sẽ soát lại.`}) : null; };
  const TEN_BUOC = {tele: 'Bàn giao tele', le_tan: 'Tiếp nhận', dv: 'Tư vấn', dd: 'Điều dưỡng'};
  const theSuaDs = () => {
    const ds = [...(dl.cua_toi || [])].sort((a, b) => !!b.kt_lech - !!a.kt_lech), hang = [], oTim = h('input', {placeholder: 'Tìm phiếu theo mã KH', inputmode: 'text'});
    oTim.addEventListener('input', () => { const t = oTim.value.toUpperCase().replace(/\s+/g, ''); for (const r of hang) r.el.hidden = !!t && !r.ma.includes(t); });
    const the = h('div', {class: 'the'}, h('h2', {text: 'Phiếu mình đã gửi (sửa được)'}), lechBao(ds),
      h('p', {class: 'm', text: 'Sửa, bổ sung ghi âm/ảnh được phiếu của chính mình trong 48 giờ kể từ lúc gửi, và phiếu khách còn nợ / chưa có bill (tới khi thu xong). Phiếu ngày cũ khác báo quản lý.'}), oTim);
    (async () => {
      for (const x of ds) {
        x.nd = x.nd || await giaiK(x.env_k).catch(() => null);
        const ma = (x.nd?.ma_kh || '?').toUpperCase(), cu = x.ngay !== dl.ngay;
        const el = h('div', {class: 'pg-dong'}, h('b', {text: ma}), h('span', {class: 'm', text: ` · ${laCs && x.buoc === 'tele' ? 'Đặt lịch tái khám' : TEN_BUOC[x.buoc] || x.buoc}${x.buoc === 'dv' ? ' vòng ' + (x.stt || x.vong || 1) : ''} · ${cu ? ngayDep(x.ngay) + ' ' : ''}${gioVN(x.luc)}${x.so_sua ? ` · đã sửa ${x.so_sua} lần` : ''}${x.thu_sau && !x.da_thu_luc ? ' · ' + trangThaiThu(x) : ''} `}),
          h('button', {type: 'button', class: 'btn phu', text: 'Sửa', onclick: () => batSua(x)}), nutAm(x, '🎙️ Bổ sung tệp'), lechDong(x));
        hang.push({el, ma}); the.append(el);
      }
    })();
    return the;
  };
  // tiền xe (chủ 28/12): tele chọn ai trả + số tiền, gửi rồi vẫn sửa được (tới cửa mới biết tiền xe)
  const xeAi = x => x.xeNd ? x.xeNd.ai || '' : lay(x.nd, 'tien xe') || '';
  const xeTien = x => x.xeNd ? Number(x.xeNd.tien) || 0 : soTien(lay(x.nd, 'so tien xe'));
  const xeChu = x => { const ai = xeAi(x), t = xeTien(x); if (!/cong ty|khach/.test(khongDau(ai)) && !t) return ''; return `Xe: ${ai || 'chưa chọn ai trả'}${t ? ' · ' + vnd(t) : ''}`; };
  const suaXe = (x, nut) => {
    const sel = h('select', {}, ['Không đi xe', 'Công ty thanh toán', 'Khách thanh toán'].map(v => h('option', {value: v, text: v, selected: v === xeAi(x)})));
    const so = h('input', {inputmode: 'numeric', placeholder: 'Số tiền xe (đồng)', value: xeTien(x) ? xeTien(x).toLocaleString('vi-VN') : ''});
    so.addEventListener('input', () => { const n = so.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); so.value = n ? Number(n).toLocaleString('vi-VN') : ''; });
    const luu = h('button', {type: 'button', class: 'btn', text: 'Lưu tiền xe', onclick: async () => {
      luu.disabled = true;
      try {
        const ai = sel.value, tien = ai === 'Không đi xe' ? 0 : soTien(so.value);
        await api('POST', '/xe', {goc_id: x.id, env_k: await maHoaK({ai, tien}), ai, ma_kh: x.nd?.ma_kh || '', ten: lay(x.nd, 'ho ten', 'ten khach') || ''});
        x.xeNd = {ai, tien}; x.xe = {...(x.xe || {}), luc: Date.now(), so_sua: (x.xe?.so_sua || 0) + 1}; veDs();
      } catch (e) { alert(e.message); luu.disabled = false; }
    }});
    nut.replaceWith(h('div', {class: 'hai', onclick: e => e.stopPropagation()}, sel, so, luu));
  };
  const theXe = x => {
    const chu = xeChu(x), sua = dl.vai === 'tele' && x.id && Date.now() - x.luc < 3 * 864e5;
    if (!chu && !sua) return null;
    const nut = sua ? h('button', {type: 'button', class: 'btn phu', text: chu ? 'Sửa tiền xe' : 'Ghi tiền xe', onclick: e => { e.stopPropagation(); suaXe(x, nut); }}) : null;
    return h('div', {class: 'm'}, chu ? h('span', {class: 'pg-tt ' + (/cong ty/.test(khongDau(xeAi(x))) ? 'cho' : 'ok'), text: chu + (x.xe?.luc ? ` (tele sửa ${gioVN(x.xe.luc)})` : '')}) : null, ' ', nut);
  };
  const chonKhach = (x, imLang) => {
    queueMicrotask(() => nhap?.luu());
    // imLang: khôi phục bản nháp, không phải người dùng tích, không báo nhóm (chủ 27/12: bot báo nhầm lễ tân đã đón)
    if (chonDuoc && tt && !imLang && cha?.id !== x?.id) tt.nhan(cha?.id, x?.id, x ? {ma: x.nd?.ma_kh || '', ten: lay(x.lt?.nd, 'ho ten') || lay(x.nd, 'ho ten', 'ten khach') || ''} : null, m => { if (cha === x) { chonKhach(null, true); veDs(); } alert(m); });
    oTruLt.value = ''; oTruXe.value = ''; chiaDs?.xoa();
    ky.danhDau(x?.ky || []);
    if (laDv) goiYXe.textContent = x?.buoc === 'tele' && xeChu(x) ? `Tele ghi: ${xeChu(x)}.` : '';
    cha = x;
    vungHoSo.replaceChildren(laLt && x?.id ? khoiHoSo(kyX, x, () => oTen.value.trim()) : '');
    if (!x) { vungTele.replaceChildren(); oMa.value = ''; oMa.disabled = false; oVong.value = '1'; apVong(); return; }
    oVong.value = x.dv && !x.dv2 ? '2' : '1'; apVong();
    oMa.value = x.nd?.ma_kh || ''; oMa.disabled = !!x.nd?.ma_kh;
    // lễ tân: điền sẵn thông tin tele đã ghi, lễ tân chỉ kiểm lại với khách
    if (laLt && x.nd) for (const o of cacO) { const v = ({ho_ten: lay(x.nd, 'ho ten', 'ten khach'), sdt: lay(x.nd, 'sdt'), nam_sinh: lay(x.nd, 'nam sinh'), dia_chi: lay(x.nd, 'dia chi'), dich_vu: lay(x.nd, 'dich vu')})[o.f.id]; if (v && !o.el.value && (o.el.tagName !== 'SELECT' || [...o.el.options].some(z => z.value === v))) o.el.value = v; }
    const laKhachLt = x.buoc === 'le_tan';
    if (laCs) {
      if (x.nd) for (const o of cacO) { const v = ({ho_ten: lay(x.nd, 'ho ten', 'ten khach'), dich_vu: lay(x.nd, 'dich vu')})[o.f.id]; if (v && !o.el.value && (o.el.tagName !== 'SELECT' || [...o.el.options].some(q => q.value === v))) o.el.value = v; }
      const ls = lichSuCs(x).filter(Boolean);
      vungTele.replaceChildren(h('div', {class: 'bg-tele'},
        h('b', {text: `Khách ${x.nd?.ma_kh || ''} · ${laKhachLt ? 'lễ tân nhận thẳng' : (x.cskh ? 'CSKH ' : 'tele ') + x.nguoi} · ngày ${ngayDep(x.ngay || dl.ngay)}`}),
        x.nd ? veTruong(x.nd.truong.filter(([n]) => !laOTien(n))) : null,
        ls.length ? ls : h('div', {class: 'm', text: 'Chưa có phần lễ tân, tư vấn, điều dưỡng.'}),
        h('p', {class: 'm', text: 'Phiếu cũ (trước 23/12) chưa có tên dịch vụ trong phần tra cứu, chỉ hiện ai làm và lúc nào.'}),
        h('button', {type: 'button', class: 'btn phu', text: 'Bỏ chọn', onclick: () => { chonKhach(null); veDs(); }})));
      return vungTele.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
    vungTele.replaceChildren(h('div', {class: 'bg-tele'},
      h('b', {text: `${laKhachLt ? 'Lễ tân tiếp nhận (khách không qua tele)' : x.cskh ? 'Phần CSKH đặt lịch tái khám' : 'Phần tele bàn giao'} · ${x.nguoi} · ${gioVN(x.luc)}${x.ngay && x.ngay !== dl.ngay ? ' ngày ' + ngayDep(x.ngay) : ''}`}),
      x.nd ? veTruong([['Mã KH', x.nd.ma_kh], ...(laDv && x.buoc === 'tele' ? teleXem(x.nd.truong) : x.nd.truong)]) : h('div', {class: 'm', text: 'Không mở được nội dung (link khoá cũ). Vẫn gửi được.'}),
      x.lt && !laKhachLt ? h('div', {class: 'bg-v1'}, h('b', {text: `Lễ tân tiếp nhận · ${x.lt.nguoi} · ${gioVN(x.lt.luc)}`}), x.lt.nd ? veTruong(x.lt.nd.truong) : null) : null,
      laLt && x.lt ? h('div', {class: 'loi', text: `Khách này đã được lễ tân ${x.lt.nguoi} tiếp nhận lúc ${gioVN(x.lt.luc)}. Gửi nữa sẽ bị báo lỗi.`}) : null,
      x.dv ? h('div', {class: 'bg-v1'}, h('b', {text: `Vòng 1 · ${x.dv.nguoi} · ${gioVN(x.dv.luc)}`}), x.dv.nd ? veTruong(x.dv.nd.truong) : null, nutSuaVong(x.dv, 1), nutAmVong(x.dv, 1)) : null,
      x.dv2 ? h('div', {class: 'bg-v1'}, h('b', {text: `Vòng 2 · ${x.dv2.nguoi} · ${gioVN(x.dv2.luc)}`}), x.dv2.nd ? veTruong(x.dv2.nd.truong) : null, nutSuaVong(x.dv2, 2), nutAmVong(x.dv2, 2)) : null,
      !laDv ? null : x.dv && x.dv2 ? h('div', {class: 'loi', text: 'Khách này đã đủ vòng 1 và vòng 2. Cần sửa thì bấm nút "Sửa vòng 1" / "Sửa vòng 2" ở trên, không gửi phiếu mới.'})
        : x.dv ? h('div', {class: 'm', text: 'Đã có vòng 1. Phần dưới đã chọn sẵn "Vòng 2".'}) : null,
      h('button', {type: 'button', class: 'btn phu', text: 'Bỏ chọn', onclick: () => { chonKhach(null); veDs(); }})));
    vungTele.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  // ---- danh sách trong ngày ----
  const oTim = h('input', {type: 'search', placeholder: 'Tìm theo mã, tên, tele...'});
  // khách tele chưa qua lễ tân (và chưa có vòng 1 cũ) thì tư vấn chỉ xem, chưa chọn được
  const choLt = x => x.buoc !== 'le_tan' && !x.lt && !x.dv;
  // tele, CSKH chọn ngày xem lại phiếu mình đã gửi (chủ 27/12)
  const chonNgay = ['tele', 'cskh'].includes(dl.vai);
  const oNgayDs = h('input', {type: 'date', value: dl.ngay_xem || dl.ngay, max: dl.ngay, title: 'Chọn ngày để xem phiếu đã gửi'});
  const napNgayDs = async () => {
    const v = oNgayDs.value || dl.ngay;
    try { const r = await api('GET', '?ngay=' + encodeURIComponent(v)); await moDsTele(r.tele || []); dl.tele = r.tele || []; dl.ngay_xem = r.ngay_xem || v; tt?.nap(); }
    catch (e) { alert(e.message); }
    veDs();
  };
  oNgayDs.addEventListener('change', napNgayDs);
  // chủ 29/12: màu thẻ khách theo kết quả: chốt xanh lá, cọc vàng, fail đỏ, chưa xong xám (khách huỷ / báo fail do tinh-trang.js tô đỏ)
  const kqLop = x => {
    if (x.hoan?.trang_thai === 'da_hoan') return ' kh-fail';
    const k = [x.dv, x.dv2].map(d => khongDau(lay(d?.nd, 'ket qua') || ''));
    if (k.some(v => v.startsWith('chot'))) return ' kh-chot';
    if (k.some(v => v.startsWith('coc'))) return ' kh-coc';
    if (k.some(v => v.startsWith('khong chot'))) return ' kh-fail';
    return '';
  };
  // chủ 29/12: lead/tư vấn bấm thẻ khách chưa qua lễ tân thì xổ ra đủ phiếu tele bàn giao
  const moRong = new Set();
  const veDs = () => {
    const tu = khongDau(oTim.value);
    const ds = dl.tele.filter(x => !tu || khongDau(tomTat(x.nd) + ' ' + x.nguoi).includes(tu)).slice().reverse();
    const chua = dl.tele.filter(x => (laLt ? !x.lt : !x.dv) && !(laDv && x.ngay && x.ngay !== (dl.ngay_hien || dl.ngay))).length;
    vungDs.replaceChildren(h('div', {class: 'the'},
      h('h2', {text: laLt ? `Khách tele, CSKH hẹn ngày ${ngayDep(dl.ngay)} (${dl.tele.length} khách, ${chua} chưa tới lễ tân)` : laDv ? (() => { const nh = dl.ngay_hien || dl.ngay, mai = dl.tele.filter(x => x.ngay && x.ngay !== nh); return `Khách ngày ${ngayDep(nh)} (${dl.tele.length - mai.length} khách, ${chua} chưa có tư vấn)` + (mai.length ? ` · ${mai.length} khách tele đã hẹn sang ${ngayDep(mai[0].ngay)}` : ''); })() : `Bạn đã ${laCs ? 'đặt lịch' : 'bàn giao'} ngày ${ngayDep(dl.ngay_xem || dl.ngay)} (${dl.tele.length})`}),
      chonNgay ? h('div', {class: 'hai'}, oNgayDs, (dl.ngay_xem || dl.ngay) !== dl.ngay ? h('button', {type: 'button', class: 'btn phu', text: 'Về hôm nay', onclick: () => { oNgayDs.value = dl.ngay; napNgayDs(); }}) : null) : null,
      laLt ? h('p', {class: 'm', text: 'Khách tới: tích chọn khách trong danh sách, thông tin tele đã ghi sẽ điền sẵn, kiểm lại với khách rồi chụp CCCD, thu phí. Khách không có trong danh sách: gõ mã ở ô Mã KH rồi bấm Tìm, không thấy thì điền mới.'})
        : laDv ? h('p', {class: 'm', text: 'Khách tele bàn giao hiện sẵn để xem lịch. Khách tới và được lễ tân tiếp nhận xong mới tích chọn được, khi đó hiện toàn bộ phần tele và lễ tân, rồi điền phần dịch vụ bên dưới. Khách bàn giao từ ngày trước: gõ mã ở ô Mã KH bên dưới rồi bấm Tìm.'}) : null,
      dl.tele.length > 6 ? oTim : null,
      ds.length ? h('div', {class: 'bg-bang'}, h('div', {class: 'bg-hang bg-dau'}, h('span', {text: ''}), h('span', {text: 'Mã KH'}), h('span', {text: 'Tên khách'}), h('span', {text: 'Dịch vụ'}), h('span', {text: 'Giờ đến'}))) : null,
      ds.length ? ds.map(x => h('div', {class: 'bg-kh' + kqLop(x) + (laDv && x.dv && cha !== x ? ' da-nhan' : '') + (cha === x ? ' chon-roi' : '') + (laDv && choLt(x) ? ' bg-khoa' : ''), onclick: laDv && choLt(x) ? () => { const k = x.id || x; if (moRong.has(k)) moRong.delete(k); else moRong.add(k); veDs(); } : chonDuoc ? () => { const k = cha !== x && tt?.khoa(x.id); if (k) return alert(k + ' đang nhận khách này, chưa tích được.'); if (cha === x) chonKhach(null); else chonKhach(x); veDs(); } : null},
        h('div', {class: 'bg-hang'}, laDv && x.dv && cha !== x ? h('span', {class: 'bg-tick', title: 'Tư vấn đã nhận khách', text: '✓'}) : chonDuoc ? (x.id && tt ? tt.tich(x.id, h('input', {type: 'checkbox', tabIndex: -1}), () => cha === x, laDv && choLt(x)) : h('input', {type: 'checkbox', checked: cha === x, disabled: laDv && choLt(x), tabIndex: -1})) : h('span'),
          h('b', {text: x.nd?.ma_kh || '?'}), h('span', {}, tenThat(x.nd, x.lt?.nd, 1) || '-', laDv && x.ngay && x.ngay !== (dl.ngay_hien || dl.ngay) ? [' ', h('span', {class: 'pg-tt cho', text: 'Hẹn ' + ngayDep(x.ngay)})] : null, x.cskh ? [' ', h('span', {class: 'pg-tt tk', text: 'Tái khám'})] : null), h('span', {text: lay(x.nd, 'dich vu') || '-'}), h('span', {text: lay(x.nd, 'gio hen', 'gio den') || (x.buoc === 'le_tan' ? 'tới ' + gioVN(x.luc) : '-')})),
        h('div', {class: 'm'}, x.buoc === 'le_tan' ? `Không qua tele · ` : `${x.cskh ? 'CSKH (tái khám)' : 'Tele'} ${x.nguoi} · ${gioVN(x.luc)} · `,
          x.buoc === 'tele' && (laLt || laDv || dl.vai === 'tele') ? theXe(x) : null,
          chonDuoc ? [x.lt ? h('span', {class: 'pg-tt ok', text: `Lễ tân ${x.lt.nguoi} ${gioVN(x.lt.luc)}${x.lt.co_bill ? ' · đã thu phí' : ''}`}) : h('span', {class: 'pg-tt cho', text: 'Chưa tới lễ tân'}), ' '] : null,
          laLt || laCs ? null : x.dv ? h('span', {class: 'pg-tt ok', text: laDv ? `✓ Tư vấn ${x.dv.nguoi} đã nhận khách ${gioVN(x.dv.luc)}` : dvTom(x.dv, 1)}) : laDv && choLt(x) ? h('span', {class: 'pg-tt cho', text: moRong.has(x.id || x) ? 'Chờ lễ tân nhận · bấm để thu gọn' : 'Chờ lễ tân nhận · bấm xem bàn giao tele'}) : h('span', {class: 'pg-tt cho', text: 'Chưa có tư vấn'}),
          !laLt && !laCs && x.dv2 ? [' ', h('span', {class: 'pg-tt ok', text: laDv ? `✓ Vòng 2: ${x.dv2.nguoi} đã nhận ${gioVN(x.dv2.luc)}` : dvTom(x.dv2, 2)})] : null,
          x.hoan ? [' ', h('span', {class: 'pg-tt ' + (x.hoan.trang_thai === 'tu_choi' ? 'ok' : 'cho'), text: 'Hoàn tiền: ' + ({cho_duyet: 'chưa hoàn', cho_chi: 'chưa hoàn', tu_choi: 'bị từ chối, giữ khách', da_hoan: 'ĐÃ HOÀN, khách huỷ'})[x.hoan.trang_thai]})] : null),
        laDv && choLt(x) && moRong.has(x.id || x) ? h('div', {class: 'bg-tele'}, h('b', {text: `Phần tele bàn giao · ${x.nguoi} · ${gioVN(x.luc)}${x.ngay && x.ngay !== dl.ngay ? ' · hẹn ngày ' + ngayDep(x.ngay) : ''}`}), x.nd ? veTruong([['Mã KH', x.nd.ma_kh], ...teleXem(x.nd.truong)]) : h('div', {class: 'm', text: 'Không mở được nội dung phiếu.'})) : null,
        x.id && tt && ['tele', 'cskh'].includes(dl.vai) && x.buoc === 'tele' && (dl.ngay_xem || dl.ngay) === dl.ngay ? tt.oDen(x.id, {ma: x.nd?.ma_kh || '', ten: tenThat(x.nd, x.lt?.nd) || ''}) : null,
        x.id && tt && laDv && !choLt(x) && (dl.ngay_xem || dl.ngay) === dl.ngay ? tt.oXn(x.id, {ma: x.nd?.ma_kh || '', ten: tenThat(x.nd, x.lt?.nd) || ''}) : null,
        x.id && tt ? tt.o(x.id) : null,
        laDv ? chuaThu(x) : null,
        laCs ? lichSuCs(x) : null,
        laLt ? (x.sp || []).map(d => theSp(d, x.nd)) : null,
        !laLt && !laCs && dl.vai !== 'tele' && x.dv ? h('div', {class: 'bg-kq', text: `Vòng 1 (${x.dv.nguoi}): ${xemCt(x.dv) ? ketQuaDv(x.dv) || 'đã bàn giao' : 'đã bàn giao (thông tin chốt chỉ người chốt và lead xem)'}`}) : null,
        !laLt && !laCs && dl.vai !== 'tele' && x.dv2 ? h('div', {class: 'bg-kq', text: `Vòng ${x.dv2.stt || 2} (${x.dv2.nguoi}): ${xemCt(x.dv2) ? ketQuaDv(x.dv2) || 'đã bàn giao' : 'đã bàn giao (thông tin chốt chỉ người chốt và lead xem)'}`}) : null,
        dl.vai === 'tele' ? dongTien(h, [x.lt?.nd], [x.dv?.nd, x.dv2?.nd], (x.dd || []).filter(d => d.muc === 'upsale').map(d => d.nd)) : null,
        ['tele', 'cskh'].includes(dl.vai) && x.buoc === 'tele' ? theFail(x) : null,
        laLt || laCs || dl.vai === 'tele' ? null : (x.dd || []).filter(d => d.muc !== 'tai_kham' && xemCt(d)).map(d => h('div', {class: 'bg-kq', text: ddTom(d)})),
        x.hoan ? h('div', {class: x.hoan.trang_thai === 'da_hoan' ? 'loi' : 'bg-kq', text: 'Sau hoàn tiền: ' + tongKetHoan(x)}) : null))
        : h('p', {class: 'm', text: 'Chưa có khách nào.'}),
      laDv && dl.dv_rieng.length ? [h('h2', {text: 'Khách không qua tele đã bàn giao'}), dl.dv_rieng.map(x => h('div', {class: 'pg-dong'}, h('b', {text: x.nd?.ma_kh || '?'}), h('span', {class: 'm', text: ` · ${x.vong === 2 ? 'vòng ' + (x.stt || 2) + ' · ' : ''}${x.nguoi} · ${gioVN(x.luc)}`})))] : null,
      h('p', {class: 'm', text: dl.vai === 'tele' || dl.vai === 'cskh' ? 'Danh sách giữ ngày hôm nay tới 23h50. Khách bàn giao từ 19h vẫn hiện ở đây, nhưng được tính cho ngày hôm sau (ngày khách đến).' : 'Danh sách giữ khách hôm nay tới 23h50 mới sang ngày mới. Khách tele bàn giao sau 19h cũng hiện luôn (ghi ngày hôm sau).'})),
      laDv && dl.cho_thu?.length ? theChoThu() : null,
);
    if (laLt && !$km.hidden) veKm();
  };
  // sản phẩm điều dưỡng bán (chỉ tên + số lượng): lễ tân xuất theo từng món, thiếu hàng thì giữ lại chờ giao bù
  const spMon = d => String(d.ten?.san_pham || '').split(/,\s*/).filter(Boolean).map(t => { const m = /^(.*?)\s*x(\d+)$/.exec(t); return m ? {ten: m[1], sl: +m[2]} : {ten: t, sl: 1}; });
  const spCon = d => { const lan = d.xuat?.lan || [], mon = spMon(d); return mon.map(m => ({ten: m.ten, sl: m.sl - lan.reduce((t, l) => t + ((l.giao || []).find(g => g.ten === m.ten)?.sl || 0), 0)})).filter(m => m.sl > 0); };
  const spChu = ds => ds.map(m => `${m.ten} x${m.sl}`).join(', ');
  const choGiao = ten => { const k = khongDau(ten).trim(), xem = new Set(); let n = 0;
    for (const d of [...(dl.sp_cho || []), ...(dl.tele || []).flatMap(x => x.sp || [])]) { if (!d || xem.has(d.id)) continue; xem.add(d.id);
      for (const m of (d.xuat_luc ? spCon(d) : spMon(d))) if (khongDau(m.ten).trim() === k) n += m.sl; }
    return n; };
  const timMini = ten => { const ds = dl.kho_mini || [], k = khongDau(ten).trim(); return ds.find(x => x.ten === ten) || ds.find(x => khongDau(x.ten).trim() === k) || null; };
  function theSp(d, nd) {
    const ten = d.ten?.san_pham || 'Sản phẩm (không đọc được tên)', lan = d.xuat?.lan || [];
    const o = h('div', {class: 'bg-kq', onclick: e => e.stopPropagation()}, `🛍 Điều dưỡng ${d.nguoi} bán: ${ten} · `);
    for (const l of lan) o.append(h('div', {class: 'm', text: `${l.bu ? 'Giao bù' : 'Xuất'} ${gioVN(l.luc)} ${new Date(l.luc).toLocaleDateString('vi-VN')} · ${l.nguoi}: ${spChu(l.giao) || 'chưa giao món nào'}`}));
    const con = d.xuat_luc ? spCon(d) : spMon(d);
    if (d.xuat_luc && !con.length) { o.append(h('span', {class: 'pg-tt ok', text: 'Đã xuất đủ sản phẩm'})); return o; }
    if (d.xuat_luc) o.append(h('span', {class: 'pg-tt cho', text: 'Còn thiếu: ' + spChu(con)}), ' ');
    const nut = h('button', {type: 'button', text: d.xuat_luc ? 'Giao bù' : 'Xuất sản phẩm'});
    nut.onclick = () => {
      const o2 = con.map(m => { const km = timMini(m.ten), ton = km ? Math.max(0, (Number(km.ton) || 0) + choGiao(km.ten)) : m.sl; return {m, i: h('input', {type: 'number', min: 0, max: m.sl, value: Math.min(m.sl, ton), style: 'width:4em'})}; });
      const xn = h('button', {type: 'button', text: 'Xác nhận đã giao'});
      const khung = h('div', {class: 'bg-kq'}, h('div', {class: 'm', text: 'Số đã giao cho khách (thiếu hàng thì sửa số xuống):'}), o2.map(r => { const km = timMini(r.m.ten), ton = km ? (Number(km.ton) || 0) + choGiao(km.ten) : null; return h('div', {class: 'vt-o'}, anhVt(km || {ten: r.m.ten}), r.m.ten + ' (cần ' + r.m.sl + '): ', r.i, ' ', ton === null ? h('span', {class: 'm', text: 'không có trong kho mini'}) : h('span', {style: 'font-weight:600;color:' + (ton < r.m.sl ? '#c0392b' : '#1e8449'), text: 'Kho mini còn ' + ton + (km.dvt ? ' ' + km.dvt : '') + (ton < r.m.sl ? ' (không đủ)' : '')})); }), xn);
      nut.replaceWith(khung);
      xn.onclick = async () => {
        const nguoi = oTen.value.trim();
        if (nguoi.length < 2) { alert('Ghi họ tên của bạn ở ô trên trước khi xác nhận'); return; }
        const giao = o2.map(r => ({ten: r.m.ten, sl: Math.max(0, Math.min(r.m.sl, Math.floor(+r.i.value || 0)))})).filter(g => g.sl > 0);
        const conLai = o2.map(r => ({ten: r.m.ten, sl: r.m.sl - (giao.find(g => g.ten === r.m.ten)?.sl || 0)})).filter(m => m.sl > 0);
        if (!giao.length && !confirm('Chưa giao món nào, vẫn ghi nhận là thiếu hàng?')) return;
        const luc = Date.now(), moi = {lan: [...lan, {luc, nguoi, bu: !!d.xuat_luc, giao}]}, ma = nd?.ma_kh || '';
        xn.disabled = true;
        try {
          const r = await api('POST', '/xuat-sp', {id: d.id, nguoi, thieu: conLai.length > 0, xuat_k: await maHoaK(moi),
            env: await C.niemPhong({ma_kh: ma, 'San pham ban': ten, 'Lan xuat': d.xuat_luc ? 'Giao bù' : 'Xuất lần đầu', 'Da giao': spChu(giao) || 'Không', 'Con thieu': spChu(conLai) || 'Không'}, pub),
            bao: {ma, ten: lay(nd, 'ho ten', 'ten khach'), con: spChu(conLai), giao: spChu(giao)}});
          d.xuat_luc = r.xuat_luc; d.xuat_nguoi = r.xuat_nguoi; d.thieu = r.thieu; d.xuat = moi; o.replaceWith(theSp(d, nd));
        } catch (e) { xn.disabled = false; alert(e.message); }
      };
    };
    o.append(nut); return o;
  }
  const theSpCho = () => {
    const homNay = new Set(dl.tele.flatMap(x => (x.sp || []).map(d => d.id)));
    const ds = (dl.sp_cho || []).filter(d => !homNay.has(d.id) && spCon(d).length);
    return ds.length ? [h('h2', {text: `Khách chờ giao bù sản phẩm (${ds.length})`}), ds.map(d => h('div', {class: 'pg-dong'}, h('b', {text: d.nd?.ma_kh || '?'}), ' ', lay(d.nd, 'ho ten', 'ten khach') || '', theSp(d, d.nd)))] : null;
  };
  // kho mini lễ tân cầm: chỉ tên + số lượng (không có tiền)
  const theKhoMini = () => { const ds = dl.kho_mini || []; if (!ds.length) return null;
    const so = n => (Math.round(n * 100) / 100).toLocaleString('vi-VN');
    return [h('h2', {text: 'Kho mini lễ tân đang cầm'}), h('p', {class: 'm', text: 'Số trên sổ: kho chuyển sang cộng vào, điều dưỡng bán thì trừ. Đếm thấy lệch thì báo kho để kiểm kê.'}),
      ds.map(v => { const cg = choGiao(v.ten), ke = (Number(v.ton) || 0) + cg; return h('div', {class: (ke <= 0 ? 'loi' : 'bg-kq') + ' vt-o'}, anhVt(v), h('span', {text: `${v.ten}: còn ${so(ke)}${v.dvt ? ' ' + v.dvt : ''}${cg ? ` (trong đó ${so(cg)} đã bán, chờ giao khách)` : ''}${v.dm != null && ke < v.dm ? ` · định mức ${so(v.dm)}, cần bù ${so(v.dm - ke)}` : ''}`})); })];
  };
  // tab Kho mini (lễ tân): hàng đang cầm + khách chờ giao bù, bày đủ trên 1 trang
  veKm = () => {
    const cho = theSpCho(), km = theKhoMini();
    $km.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Kho mini lễ tân'}), h('div', {class: 'm', text: 'Hàng lễ tân đang cầm và khách đã mua nhưng còn thiếu hàng chưa giao.'})),
      h('div', {class: 'the'}, km || [h('h2', {text: 'Kho mini lễ tân đang cầm'}), h('p', {class: 'm', text: 'Chưa có hàng nào trong kho mini. Kho chuyển hàng sang thì hiện ở đây.'})]),
      h('div', {class: 'the'}, cho || [h('h2', {text: 'Khách chờ giao bù sản phẩm'}), h('p', {class: 'm', text: 'Không có khách nào đang chờ giao bù.'})]));
  };
  // ---- CSKH: khách chờ nhận + khách của tôi ----
  const csCho = [], csCuaToi = [];
  const vungCs = h('div', {});
  let csTab = 'toi', csMo = null, csNgayDs = [], csTraDs = [], csBao = '', csCrm = null;
  const oTimCs = h('input', {type: 'search', placeholder: 'Lọc theo mã, tên, dịch vụ'});
  const oNgayCs = h('input', {type: 'date', value: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)});
  const oMaCs = h('input', {type: 'search', placeholder: 'Mã khách, SĐT hoặc tên khách', autocomplete: 'off', enterkeyhint: 'search'});
  // chủ 29/12: tra theo tên + gợi ý khi gõ + tra theo ngày ngay trong tab Tra cứu
  const oGoiYCs = h('div', {class: 'goiy'}), oNgayTra = h('input', {type: 'date'});
  let csTen = null;
  const napTenCs = () => csTen || (csTen = (async () => {
    const r = await api('POST', '/cs-ten', {}), out = [];
    for (const d of r.ds || []) { let nd = null; try { nd = await giaiK(d.e); } catch {} if (!nd) continue;
      const ma = nd.ma_kh || '', ten = lay(nd, 'ho ten', 'ten khach'); if (!ma && !ten) continue;
      out.push({k: d.k, ma, ten, ngay: d.n || '', tim: khongDau(ma + ' ' + ten)}); }
    return out.sort((a, b) => (b.ngay || '').localeCompare(a.ngay || ''));
  })().catch(e => { csTen = null; throw e; }));
  const khopTen = (ds, q) => { const qd = khongDau(q).replace(/\s+/g, ' ').trim(), so = qd.replace(/\D/g, '');
    return ds.filter(x => x.tim.includes(qd) || (so.length >= 3 && x.ma.replace(/\D/g, '').includes(so) && /^[a-z]{0,3}\s*\d+$/.test(qd))); };
  const dongGoiY = x => h('button', {type: 'button', class: 'goiy-dong', onclick: () => traK(x)},
    h('b', {text: x.ma || '(chưa có mã)'}), ' · ' + (x.ten || '-') + (x.ngay ? ' · ' + ngayDep(x.ngay) : ''));
  let goiHen;
  const goiYCs = () => { clearTimeout(goiHen); const q = oMaCs.value.trim();
    if (khongDau(q).length < 2 || /^[\d\s.+-]{9,}$/.test(q)) return oGoiYCs.replaceChildren();
    goiHen = setTimeout(async () => { try { const ds = khopTen(await napTenCs(), q).slice(0, 8); if (oMaCs.value.trim() === q) oGoiYCs.replaceChildren(...ds.map(dongGoiY)); } catch {} }, 200); };
  oMaCs.addEventListener('input', goiYCs);
  oMaCs.addEventListener('focus', () => { napTenCs().catch(() => {}); });
  const traK = async x => {
    oGoiYCs.replaceChildren(); oMaCs.value = x.ma || x.ten || '';
    csBao = 'Đang tìm...'; csTraDs = []; csMo = null; csCrm = null; veCs();
    try { const r = await api('POST', '/tim', {mt: x.k}); if (r.thay) { const y = await moCs(r, x.ma); csTraDs = [y]; csMo = y.id; csBao = ''; } else csBao = 'Khách này đã có CSKH khác nhận hoặc không còn hồ sơ.'; }
    catch (e) { csBao = e.message; }
    veCs();
  };
  const traNgayCs = async () => {
    if (!oNgayTra.value) return;
    oMaCs.value = ''; oGoiYCs.replaceChildren(); csBao = 'Đang tải...'; csTraDs = []; csMo = null; csCrm = null; veCs();
    try { const r = await api('POST', '/cs-ngay', {ngay: oNgayTra.value}); for (const d of r.ds || []) csTraDs.push(await moCs(d)); csBao = `${csTraDs.length} khách ngày ${ngayDep(oNgayTra.value)}.`; }
    catch (e) { csBao = e.message; }
    veCs();
  };
  oNgayTra.addEventListener('change', traNgayCs);
  const dvCs = x => [...new Set(x.ls.flatMap(([, d]) => [d.ten_dv?.dich_vu, d.ten_dv?.san_pham]).filter(Boolean))].join(', ') || lay(x.nd, 'dich vu') || '(phiếu cũ, chưa có tên dịch vụ)';
  const laCuaToi = x => csCuaToi.some(y => y.id === x.id);
  const ngayCs = x => { const t = x.xong_luc || Math.max(0, ...x.ls.filter(([n]) => !n.startsWith('Chăm sóc ')).map(([, d]) => d.luc || 0)) || x.luc; /* không lấy ngày hẹn chăm sóc (có thể ở tương lai) */ return t ? new Date(t).toLocaleDateString('vi-VN') : '-'; };
  // SĐT khách chỉ hiện ở form CSKH (chủ 27/12), kèm nút Gọi / Zalo
  // chủ 27/12: không hiện số đầy đủ trên màn hình (chống chép số), chỉ che giữa + nút Gọi / Zalo
  // Telegram Mini App chặn link tel: (bấm Gọi không có gì, chủ 27/12): nhờ Telegram mở link bằng trình duyệt ngoài, trang /goi.html tự gọi
  const soSach = s => String(s || '').replace(/[^\d+]/g, '');
  const tgMoLink = url => {
    if (!TG_INIT) return false;
    try {
      if (window.TelegramWebviewProxy?.postEvent) { window.TelegramWebviewProxy.postEvent('web_app_open_link', JSON.stringify({url})); return true; }
      if (window.external && 'notify' in window.external) { window.external.notify(JSON.stringify({eventType: 'web_app_open_link', eventData: {url}})); return true; }
      if (window.parent !== window) { window.parent.postMessage(JSON.stringify({eventType: 'web_app_open_link', eventData: {url}}), 'https://web.telegram.org'); return true; }
    } catch {}
    return false;
  };
  const cheSo = s => { const d = String(s).replace(/\D/g, ''); return d.length >= 7 ? d.slice(0, 3) + '****' + d.slice(-3) : '****'; };
  const nutLienHe = x => x.so ? h('div', {}, h('p', {}, '📱 SĐT khách: ', h('b', {text: cheSo(x.so)}), h('span', {class: 'm', text: ' (bấm nút để gọi hoặc kết bạn Zalo)'})), h('div', {class: 'hai'},
    dl.td ? h('button', {type: 'button', class: 'btn', text: '📞 Gọi qua tổng đài', onclick: async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Đang gọi...';
      try { await api('POST', '/goi-td', {so: soSach(x.so), ma: x.nd?.ma_kh || ''}); b.textContent = '📞 Máy nhánh đang đổ chuông, nhấc máy để nối khách'; setTimeout(() => { b.disabled = false; b.textContent = '📞 Gọi qua tổng đài'; }, 8000); }
      catch (err) { b.disabled = false; b.textContent = '📞 Gọi qua tổng đài'; alert(err.message); } }}) :
    h('a', {class: 'btn', href: 'tel:' + soSach(x.so), text: '📞 Gọi khách', onclick: e => { if (tgMoLink(location.origin + '/goi.html#' + encodeURIComponent(btoa(soSach(x.so))))) e.preventDefault(); }}),
    h('a', {class: 'btn phu', href: 'https://zalo.me/' + soSach(x.so).replace(/^\+?84/, '0'), target: '_blank', rel: 'noopener noreferrer', text: '💬 Kết bạn Zalo', onclick: e => { if (tgMoLink(e.currentTarget.href)) e.preventDefault(); }})))
    : /^KH\d{1,9}$/.test(x.nd?.ma_kh || '') ? h('div', {}, h('button', {type: 'button', class: 'btn', text: '📱 Lấy SĐT từ CRM', onclick: async e => {
        e.target.disabled = true; e.target.textContent = 'Đang lấy...';
        try { const r = await api('POST', '/crm', {ma: x.nd.ma_kh}); if (r.so) { x.so = r.so; veCs(); return; } e.target.replaceWith(h('p', {class: 'm', text: r.thay ? 'CRM không có SĐT cho khách này.' : 'Không thấy mã này trên CRM.'})); }
        catch (err) { e.target.disabled = false; e.target.textContent = '📱 Lấy SĐT từ CRM'; alert(err.message); } }}))
    : h('p', {class: 'm', text: 'Chưa có SĐT gọi cho khách này (mã không phải mã CRM, báo chủ bổ sung).'});
  const napNgayCs = async () => {
    csBao = 'Đang tải...'; csNgayDs = []; veCs();
    try { const r = await api('POST', '/cs-ngay', {ngay: oNgayCs.value}); csNgayDs = []; for (const d of r.ds || []) csNgayDs.push(await moCs(d)); csBao = ''; }
    catch (e) { csBao = e.message; }
    veCs();
  };
  const traCs = async () => {
    const m = oMaCs.value.toUpperCase().trim(); if (!m) return;
    // gõ tên (có chữ ngoài dạng mã): hiện mọi khách khớp tên để chọn
    if (!/^[\d\s.+-]{9,}$/.test(m) && !/^[A-Z]{0,6}[_-]?\d+$/.test(m.replace(/\s+/g, ''))) {
      csBao = 'Đang tìm theo tên...'; csTraDs = []; csMo = null; csCrm = null; veCs();
      try { const ds = khopTen(await napTenCs(), m).slice(0, 30); oGoiYCs.replaceChildren(...ds.map(dongGoiY)); csBao = ds.length ? `${ds.length} khách khớp tên, bấm để mở.` : `Không thấy khách nào tên "${oMaCs.value.trim()}".`; }
      catch (e) { csBao = e.message; }
      return veCs();
    }
    oGoiYCs.replaceChildren();
    csBao = 'Đang tìm...'; csTraDs = []; csMo = null; veCs();
    // gõ SĐT: băm bằng khoá link rồi tra (số không gửi đi), không phải SĐT thì tra theo mã
    const so = /^[\d\s.+-]{9,}$/.test(m) ? C.chuanSo(m) : '';
    csCrm = null;
    const mc = m.replace(/\s+/g, '').replace(/^KH0*(\d)/, 'KH$1');
    try {
      const r = await api('POST', '/tim', so ? {sdt_an: await C.bamK(KRAW, 'sdt', so)} : {ma: m});
      if (r.thay) { const x = await moCs(r, m); csTraDs = [x]; csMo = x.id; csBao = ''; }
      else if (/^KH\d{1,9}$/.test(mc)) {
        // chưa có hồ sơ trong app thì tra thẳng CRM (chủ 27/12: CSKH tra được mọi mã)
        const c = await api('POST', '/crm', {ma: mc});
        if (c.thay) { csCrm = c; csBao = 'Khách chưa có hồ sơ trong app, đây là thông tin trên CRM.'; } else csBao = `Không thấy khách ${m} trong app và trên CRM.`;
      } else csBao = `Không thấy khách ${m}.`;
    }
    catch (e) { csBao = e.message; }
    veCs();
  };
  oNgayCs.addEventListener('change', napNgayCs);
  oMaCs.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); traCs(); } });
  const TAB_CS = {toi: 'Khách của tôi', cho: 'Khách chờ nhận', ngay: 'Theo ngày', tra: 'Tra cứu'};
  const MO_TA_CS0 = {toi: 'Khách bạn đã nhận chăm. Bấm Đặt lịch tái khám ở khách để sang tab Đặt lịch, mã khách tự điền.', cho: 'Khách đã làm dịch vụ 90 ngày gần nhất, chưa CSKH nào nhận. Bấm Nhận khách để đưa về danh sách của bạn, người kia sẽ không thấy khách này nữa.',
    ngay: 'Khách đến cơ sở trong ngày đã chọn (lễ tân, tư vấn hoặc điều dưỡng có phiếu). Không hiện khách CSKH khác đã nhận.', tra: 'Gõ mã khách, SĐT hoặc tên (không dấu cũng được), app gợi ý khách khớp để bấm. Hoặc chọn ngày để xem khách đến ngày đó. Xem được lịch sử dịch vụ và chăm sóc, không có tiền.'};
  const MO_TA_CS = MO_TA_CS0;
  // ảnh lâm sàng (ảnh sau phẫu, tái khám...) của khách mình đã nhận chăm, chỉ xem (chủ 28/12)
  const xemAnhLs = x => { const vung = h('div', {});
    const n = h('button', {type: 'button', class: 'btn phu', text: 'Xem ảnh lâm sàng', onclick: async () => {
      if (vung.childNodes.length) { vung.replaceChildren(); n.textContent = 'Xem ảnh lâm sàng'; return; }
      n.disabled = true; n.textContent = 'Đang mở ảnh...';
      try {
        const r = await api('POST', '/anh-ls', {ma_kh: x.nd.ma_kh || ''}), ds = [];
        for (const p of r.ds || []) { const anh = []; for (const e of p.anh) { try { const o = await giaiK(e); if (o?.src) anh.push(o.src); } catch {} }
          ds.push(h('div', {class: 'bg-v1'}, h('b', {text: `${p.ten} · ${p.nguoi || ''} · ${ngayDep(new Date(p.luc + 7 * 3600e3).toISOString().slice(0, 10))}`}),
            anh.length ? h('div', {class: 'thumbs'}, anh.map(src => h('img', {src, alt: '', draggable: false, style: 'max-width:100%;cursor:zoom-in', onclick: e => e.target.style.maxWidth = e.target.style.maxWidth === 'none' ? '100%' : 'none'}))) : h('p', {class: 'm', text: 'Không mở được ảnh (khoá cũ).'}))); }
        vung.replaceChildren(...(ds.length ? ds : [h('p', {class: 'm', text: 'Khách này chưa có ảnh lâm sàng nào.'})]), r.cho ? h('p', {class: 'm', text: `Còn ${r.cho} phiếu ảnh cũ chỉ chủ mở được, chờ máy chủ chuyển khoá.`}) : '');
        n.textContent = 'Ẩn ảnh lâm sàng';
      } catch (e) { alert(e.message); n.textContent = 'Xem ảnh lâm sàng'; }
      n.disabled = false;
    }}); return h('div', {}, n, vung); };
  // chủ 30/12: vẽ lại list thì ô đang gõ bị gỡ ra gắn lại -> mất con trỏ. Giữ lại focus + vị trí con trỏ.
  const giuOTim = fn => () => { const o = document.activeElement, cu = o && o.tagName === 'INPUT' ? [o, o.selectionStart, o.selectionEnd] : null; fn();
    if (cu && cu[0].isConnected && document.activeElement !== cu[0]) { cu[0].focus({preventScroll: true}); try { cu[0].setSelectionRange(cu[1], cu[2]); } catch {} } };
  const veCs = giuOTim(() => {
    const tu = khongDau(oTimCs.value), goc = {toi: csCuaToi, cho: csCho, ngay: csNgayDs, tra: csTraDs}[csTab];
    const ds = csTab === 'tra' ? goc : goc.filter(x => !tu || khongDau([x.nd.ma_kh, lay(x.nd, 'ho ten', 'ten khach'), dvCs(x)].join(' ')).includes(tu));
    const dem = {toi: csCuaToi.length, cho: csCho.length};
    // số khách hiện ngay trên tab
    for (const [k, n] of Object.entries(dem)) { const b = thanhTab.querySelector(`[data-t="cs_${k}"] b`); if (b) b.textContent = `${{toi: 'Khách của tôi', cho: 'Chờ nhận'}[k]} (${n})`; }
    vungCs.replaceChildren(h('div', {class: 'the'},
      h('h2', {text: TAB_CS[csTab]}),
      h('p', {class: 'm', text: MO_TA_CS[csTab]}),
      csTab === 'ngay' ? oNgayCs : null,
      csTab === 'tra' ? [h('div', {class: 'hai'}, oMaCs, h('button', {type: 'button', class: 'btn', text: 'Tra', onclick: traCs})), oGoiYCs,
        h('label', {class: 'm', style: 'display:flex;gap:8px;align-items:center;margin:8px 0'}, '📅 Hoặc chọn ngày đến:', oNgayTra)] : oTimCs,
      csBao ? h('p', {class: 'm', text: csBao}) : null,
      csTab === 'tra' && csCrm ? [theCrm(csCrm), csCrm.so ? nutLienHe({so: csCrm.so}) : h('p', {class: 'm', text: 'CRM không có SĐT cho khách này.'})] : null,
      ds.length ? ds.slice(0, 200).map(x => { const cua = laCuaToi(x); return h('div', {class: 'bg-kh'},
        // chỉ 1 khách mở tại 1 thời điểm: mở khách này thì khách đang mở tự đóng
        h('div', {class: 'hai'}, h('b', {text: ([x.nd.ma_kh || '(chưa có mã)', lay(x.nd, 'ho ten', 'ten khach')].filter(Boolean).join(' · ')) + (csTab !== 'toi' && cua ? ' · của tôi' : '')}),
          h('button', {type: 'button', class: 'btn phu', text: csMo === x.id ? 'Ẩn' : 'Hiện', onclick: () => { csMo = csMo === x.id ? null : x.id; veCs(); }})),
        csMo !== x.id ? null : [h('div', {text: lay(x.nd, 'ho ten', 'ten khach') || '-'}),
        h('div', {class: 'm', text: `${dvCs(x)} · làm ngày ${ngayCs(x)}`}),
        cua ? [lichSuCs(x), nutLienHe(x), xemAnhLs(x), h('button', {type: 'button', class: 'btn phu', text: 'Đặt lịch tái khám', onclick: () => { oMa.value = x.nd.ma_kh || ''; csMo = null; veCs(); chonKhach(x); moTabDx('bg'); scrollTo(0, 0); }})]
          : [lichSuCs(x), csTab === 'tra' ? nutLienHe(x) : null, h('button', {type: 'button', class: 'btn', text: 'Nhận khách', onclick: async e => {
            e.target.disabled = true;
            try { await api('POST', '/nhan', {id: x.id, bao: {ma: x.nd.ma_kh || '', ten: lay(x.nd, 'ho ten', 'ten khach')}}); const i = csCho.findIndex(y => y.id === x.id); if (i >= 0) csCho.splice(i, 1); csCuaToi.unshift(x); }
            catch (er) { alert(er.message); if (/đã do/.test(er.message)) { for (const l of [csCho, csNgayDs, csTraDs]) { const i = l.findIndex(y => y.id === x.id); if (i >= 0) l.splice(i, 1); } } }
            veCs();
          }})]]); }) : csBao ? null : h('p', {class: 'm', text: {toi: 'Chưa nhận khách nào. Sang mục Khách chờ nhận để nhận.', cho: 'Không có khách nào đang chờ.', ngay: 'Ngày này chưa có khách.', tra: ''}[csTab]}),
      h('p', {class: 'm'}, h('a', {href: '#', text: 'Đăng xuất', onclick: async e => { e.preventDefault(); await fetch('/api/auth/logout', {method: 'POST', headers: {'x-hoso': '1'}}).catch(() => {}); location.replace('/'); }}))));
  });
  oTimCs.addEventListener('input', veCs);
  moTabCs = k => { if (csTab !== k) { csTab = k; csMo = null; csBao = ''; } if (k === 'ngay' && !csNgayDs.length && !csBao) napNgayCs(); else veCs(); };
  if (laCs) $cs.append(vungCs);
  if (laCs) {
    // CSKH: chặn chép, kéo, in, chuột phải (không chặn được chụp màn hình)
    document.body.classList.add('cam-chep');
    const chan = e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); };
    for (const ev of ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(ev, chan);
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && /^[cspxu]$/i.test(e.key) && !e.target.closest?.('input,textarea')) e.preventDefault(); });
    for (const r of dl.cs_cho || []) { const x = await moCs(r); if (!x.fail) csCho.push(x); }
    for (const r of dl.cs_cua_toi || []) csCuaToi.push(await moCs(r));
  }
  // ---- khách thu sau (về nhà thu) chưa xác nhận ----
  const theChoThu = () => { const hang = [], oTimNo = h('input', {placeholder: 'Tìm khách còn nợ theo mã KH (vd 12345)', inputmode: 'text'});
    const trong = h('p', {class: 'm', text: 'Không có khách chờ thu nào khớp mã này.', hidden: true});
    oTimNo.addEventListener('input', () => { const t = oTimNo.value.replace(/\s/g, '').toUpperCase(); let n = 0; for (const [ma, el] of hang) { el.hidden = !!t && !ma.includes(t); if (!el.hidden) n++; } trong.hidden = n > 0; });
    return h('div', {class: 'the'},
    h('h2', {text: `Thu công nợ: khách chưa có bill hoặc còn nợ (${dl.cho_thu.length})`}),
    h('p', {class: 'm', text: 'Khách chưa có bill hoặc còn nợ, của mọi người cùng bộ phận (giữ 90 ngày). Ai thu được tiền thì người đó bấm Thu công nợ, ghi số tiền và gửi ảnh bill, bot sẽ báo nhóm BMCM. Đừng sửa phiếu cũ để ghi đã thu.'}),
    dl.cho_thu.length ? oTimNo : null, trong,
    dl.cho_thu.map(x => {
      const vung = h('div', {});
      const el = h('div', {class: 'bg-kh'},
        h('b', {text: `${x.nd?.ma_kh || '?'} · ${x.vong === 2 ? 'vòng ' + (x.stt || 2) + ' · ' : ''}${x.nguoi} · ${ngayDep(x.ngay)}`}),
        h('div', {class: 'bg-kq', text: [ketQuaDv({nd: x.nd}) || '(không mở được nội dung, link khoá cũ)', trangThaiThu(x), x.thu ? 'lần thu gần nhất ' + lay(x.thu, 'so tien') : ''].filter(Boolean).join(' · ')}),
        h('button', {type: 'button', class: 'btn phu', text: 'Thu công nợ', onclick: e => { e.target.hidden = true; vung.replaceChildren(formDaThu(x)); }}), vung);
      hang.push([String(x.nd?.ma_kh || '').toUpperCase(), el]); return el;
    })); };
  const formDaThu = x => {
    const ct = chiaThu({h, soTien}, 'cn_' + x.id), tb = h('div', {});
    // khách còn nợ: lần thu này đã hết nợ chưa; chưa hết thì hẹn ngày thu tiếp
    const oHet = x.con_no ? oTruong({id: 'het_' + x.id, nhan: 'Sau lần thu này', kieu: 'chon', ds: ['Đã thu đủ, hết nợ', 'Vẫn còn nợ'], bat: 1}, []) : null;
    const oHen2 = x.con_no ? oTruong({id: 'hen2_' + x.id, nhan: 'Hẹn ngày thu tiếp (nếu có)', kieu: 'ngay'}, []) : null;
    if (oHen2) { oHen2.khoi.hidden = true; oHet.el.addEventListener('change', () => { oHen2.khoi.hidden = oHet.el.value !== 'Vẫn còn nợ'; }); }
    const n = h('button', {type: 'button', class: 'btn', text: 'Gửi xác nhận'});
    n.onclick = async () => {
      tb.replaceChildren();
      const nguoi = oTen.value.trim(), tien = ct.tong() ? vnd(ct.tong()) : '', ht = ct.moTa();
      if (oHet && !oHet.el.value) return tb.replaceChildren(h('div', {class: 'loi', text: 'Chọn: đã thu đủ hết nợ, hay vẫn còn nợ'}));
      const hetNo = !oHet || oHet.el.value !== 'Vẫn còn nợ';
      const noTruoc = soTien(x.thu && lay(x.thu, 'con no') || lay(x.nd, 'con no')), noSau = hetNo ? 0 : Math.max(0, noTruoc - soTien(tien));
      const loi = [...(nguoi.length < 2 ? ['Chưa ghi tên người xác nhận (ô trên cùng)'] : []), ...ct.kiem(0, false)];
      if (loi.length) return tb.replaceChildren(h('div', {class: 'loi'}, loi.map(t => h('div', {text: '- ' + t}))));
      n.disabled = true; n.textContent = 'Đang mã hoá và gửi...';
      try {
        const nd = {ma_kh: x.nd?.ma_kh || '', nguoi_gui: nguoi, buoc: 'da_thu', link: dl.ten, truong: [['Xác nhận đã thu', `bàn giao ${ngayDep(x.ngay)} của ${x.nguoi}`], ['Số tiền', tien], ['Hình thức', ht], ...(x.con_no ? [['Còn nợ', vnd(noSau)]] : []), ...(oHet ? [['Tình trạng nợ', hetNo ? 'Đã thu đủ, hết nợ' : 'Vẫn còn nợ' + (giaTri(oHen2) ? ', hẹn ' + ngayNgan(giaTri(oHen2)) : '')]] : [])]};
        const tep = [], billKt = []; for (const {f, ht: h1} of ct.tep()) { const o = {src: await tepThanhSrc(f), ten: h1 + ' - ' + f.name}; tep.push(await C.niemPhong(o, pub)); const k = await niemKt(o); if (k) billKt.push(k); }
        if (tep.length > 8) throw new Error('Tối đa 8 ảnh');
        await api('POST', '/da-thu', {id: x.id, nguoi, tien_bao: soTien(tien), ht_bao: ht, bao: {ma: x.nd?.ma_kh || '', ten: lay(x.nd, 'ho ten', 'ten khach') || lay(x.cha, 'ho ten', 'ten khach')}, het_no: hetNo, hen_thu: hetNo ? null : giaTri(oHen2) || null, tien_no: hetNo ? 0 : noSau, env: await C.niemPhong(nd, pub), env_k: await maHoaK(nd), tep, bill_kt: billKt});
        const capNhat = hetNo ? {da_thu_luc: Date.now(), da_thu_nguoi: nguoi, thu: nd, co_bill: 1} : {thu: nd, co_bill: 1, ...(giaTri(oHen2) ? {hen_thu: giaTri(oHen2)} : {})};
        if (hetNo) dl.cho_thu = dl.cho_thu.filter(y => y !== x); else Object.assign(x, capNhat);
        for (const t of dl.tele) for (const d of [t.dv, t.dv2]) if (d?.id === x.id) Object.assign(d, capNhat);
        veDs(); bao.replaceChildren(h('div', {class: 'xong', text: `Đã xác nhận thu ${tien} của ${nd.ma_kh}.${hetNo ? '' : ' Khách vẫn còn nợ, vẫn nằm trong mục Thu công nợ.'}`}));
      } catch (e) { tb.replaceChildren(h('div', {class: 'loi', text: e.message})); n.disabled = false; n.textContent = 'Gửi xác nhận'; }
    };
    return h('div', {class: 'bg-tele'}, h('label', {class: 'o'}, 'Tiền đã thu theo từng hình thức', h('span', {class: 'bat', text: ' *'})), ct.khoi, oHet?.khoi, oHen2?.khoi, tb, n);
  };
  // ---- hoàn tiền: lễ tân lên phiếu (không cần duyệt), tích Đã hoàn thì bắt buộc bill ----
  const vungHoan = h('div', {});
  const TT_HOAN = {cho_duyet: ['cho', 'Chưa hoàn'], cho_chi: ['cho', 'Chưa hoàn'], tu_choi: ['loi', 'Bị từ chối'], da_hoan: ['ok', 'Đã hoàn tiền']};
  const formChiHoan = x => {
    const oTien = oTruong({id: 'hc_' + x.id, nhan: 'Số tiền đã trả lại khách', kieu: 'so', bat: 1}, []);
    const oHt = oTruong({id: 'hht_' + x.id, nhan: 'Hình thức trả', kieu: 'chon', ds: ['Chuyển khoản', 'Tiền mặt'], bat: 1}, []);
    const oBill = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'}), tb = h('div', {}), n = h('button', {type: 'button', class: 'btn', text: 'Gửi đã hoàn'});
    const sd = soTien(lay(x.nd, 'so tien hoan') || lay(x.nd, 'xin hoan')); if (sd) oTien.el.value = sd.toLocaleString('vi-VN');
    n.onclick = async () => {
      const nguoi = oTen.value.trim(), tien = giaTri(oTien), ht = giaTri(oHt), thieu = [];
      if (nguoi.length < 2) thieu.push('Tên người chi (ô trên cùng)');
      if (!tien) thieu.push('Số tiền đã trả lại khách');
      if (!ht) thieu.push('Hình thức trả');
      if (!oBill.files.length) thieu.push('Chưa gửi ẢNH BILL chuyển khoản trả khách hoặc phiếu chi có chữ ký khách');
      if (thieu.length) return tb.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Chưa gửi được, còn ${thieu.length} lỗi:`}), thieu.map(t => h('div', {text: '- ' + t}))));
      n.disabled = true; n.textContent = 'Đang mã hoá và gửi...';
      try {
        const nd = {ma_kh: x.nd?.ma_kh || '', nguoi_gui: nguoi, buoc: 'hoan_chi', link: dl.ten, truong: [['Đã hoàn tiền', tien], ['Hình thức', ht]]};
        const tep = []; for (const f of oBill.files) tep.push(await C.niemPhong({src: await tepThanhSrc(f), ten: 'Bill hoàn tiền - ' + f.name}, pub));
        await api('POST', '/hoan/chi', {id: x.id, nguoi, env: await C.niemPhong(nd, pub), env_k: await maHoaK(nd), tep});
        Object.assign(x, {trang_thai: 'da_hoan', chi_nguoi: nguoi, chi_luc: Date.now(), chi: nd}); veHoan();
      } catch (e) { tb.replaceChildren(h('div', {class: 'loi', text: e.message})); n.disabled = false; n.textContent = 'Gửi đã hoàn'; }
    };
    return h('div', {class: 'bg-tele'}, oTien.khoi, oHt.khoi, h('label', {class: 'o'}, 'Ảnh bill trả tiền / phiếu chi', h('span', {class: 'bat', text: ' *'})), oBill, tb, n);
  };
  const formYcHoan = () => {
    const oMaH = h('input', {type: 'text', placeholder: 'vd KH46057', autocapitalize: 'characters'});
    const oBao = h('select', {}, h('option', {value: '', text: '-- chọn tư vấn / telesale --'}),
      [['dv', 'Tư vấn'], ['tele', 'Telesale'], ['cskh', 'CSKH']].map(([v, t]) => h('optgroup', {label: t}, (dl.nguoi_bao || []).filter(n => n.vai === v).map(n => h('option', {value: n.nguoi, text: n.nguoi})))));
    const cac = [
      oTruong({id: 'h_loai', nhan: 'Loại hoàn', kieu: 'chon', ds: ['Hoàn tiền cọc', 'Hoàn phí khám / phí đầu vào', 'Hoàn tiền dịch vụ chưa làm', 'Hoàn một phần'], bat: 1}, []),
      oTruong({id: 'h_da_dong', nhan: 'Khách đã đóng', kieu: 'so', bat: 1}, []),
      oTruong({id: 'h_tien', nhan: 'Số tiền hoàn', kieu: 'so', bat: 1}, []),
      oTruong({id: 'h_ly_do', nhan: 'Lý do', kieu: 'chon', ds: ['Đổi ý trước khi làm / trước mổ', 'Cọc xong về nhà suy nghĩ lại', 'Sợ đau, sợ biến chứng', 'Chê giá, tài chính', 'Không đủ điều kiện làm (bác sĩ chỉ định)', 'Khác'], bat: 1}, []),
      oTruong({id: 'h_ghi_chu', nhan: 'Ghi chú (khách nói gì, đã giữ khách thế nào)', kieu: 'dai'}, []),
      oTruong({id: 'h_giu', nhan: 'Khoản giữ lại gồm (xét nghiệm, phí khám...)', kieu: 'dai'}, [])];
    // tìm đúng khách theo mã: hiện tên, ngày đến, tổng tiền đã thu để lễ tân hoàn đúng người
    let timDung = '';
    const oKh = h('div', {}), nutTimH = h('button', {type: 'button', class: 'btn phu', text: 'Tìm khách'});
    const timH = async () => {
      const ma = oMaH.value.toUpperCase().replace(/\s+/g, '').replace(/^(?:CTV[-:.#]?)?TR[-:.#]?(\d{2,7})$/, 'KHTR$1'); timDung = '';
      if (!/^(KH|CTV)\d{3,8}$|^KH[A-Z]{1,3}\d{2,7}$/.test(ma)) return oKh.replaceChildren(h('div', {class: 'loi', text: 'Gõ đúng mã dạng KH12345, CTV12345 hoặc TR2115 rồi bấm Tìm khách'}));
      oKh.replaceChildren(h('div', {class: 'm', text: 'Đang tìm...'}));
      try {
        const r = await api('POST', '/tim', {ma, hoan: true});
        if (!r.thay) return oKh.replaceChildren(h('div', {class: 'loi', text: `Không tìm thấy khách ${ma} trong bàn giao 6 tháng gần nhất. Kiểm lại mã, sai mã là hoàn nhầm người. Khách cũ trước khi dùng app thì tích ô Khách cũ bên dưới để nhập tay.`}));
        const nd = await giaiK(r.env_k), lt = r.lt, dv = r.dv, dv2 = r.dv2;
        if (lt) lt.nd = await giaiK(lt.env_k); if (dv) dv.nd = await giaiK(dv.env_k); if (dv2) dv2.nd = await giaiK(dv2.env_k);
        const ten = tenThat(nd, lt?.nd, 1) || '(chưa có tên)';
        const vong = [dv, dv2].filter(d => d?.nd).map(soNo), phiLt = lt?.co_bill && lt.nd ? soTien(lay(lt.nd, 'so tien thu')) : 0;
        const tt = vong.reduce((a, v) => a + v.tt, 0) + phiLt, tong = vong.reduce((a, v) => a + v.tong, 0);
        const ngayDen = lt ? `${new Date(lt.luc).toLocaleDateString('vi-VN')} ${gioVN(lt.luc)}` : `chưa qua lễ tân (tele hẹn ${ngayDep(r.ngay)})`;
        timDung = ma;
        oKh.replaceChildren(h('div', {class: 'bg-kq'},
          h('div', {}, h('b', {text: `${ma} · ${ten}`})),
          h('div', {text: `Ngày đến: ${ngayDen}`}),
          h('div', {}, 'Tổng tiền đã thu: ', h('b', {text: vnd(tt)}), phiLt ? ` (phí lễ tân ${vnd(phiLt)}${tt - phiLt ? `, tư vấn thu ${vnd(tt - phiLt)}` : ''})` : '', tong ? ` · Tổng bill ${vnd(tong)}` : '')));
        if (tt && !giaTri(cac[1])) { cac[1].el.value = tt.toLocaleString('vi-VN'); apGiu(); }
        oKh.dataset.ten = ten; oKh.dataset.den = ngayDen; oKh.dataset.tt = String(tt);
      } catch (e) { oKh.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    };
    const oCu = h('input', {type: 'checkbox', id: 'h_cu'}), oTenCu = h('input', {type: 'text', placeholder: 'Họ tên khách'}), oNgayCu = h('input', {type: 'date'});
    const khoiCu = h('div', {class: 'bg-tele', hidden: true},
      h('label', {class: 'o'}, 'Tên khách', h('span', {class: 'bat', text: ' *'})), oTenCu,
      h('label', {class: 'o'}, 'Ngày khách đến / ngày cọc', h('span', {class: 'bat', text: ' *'})), oNgayCu,
      h('p', {class: 'm', text: 'Khách cũ không có trên app: ghi tổng tiền khách đã đóng ở ô "Khách đã đóng" bên dưới, theo bill/phiếu thu giấy.'}));
    oCu.addEventListener('change', () => { khoiCu.hidden = !oCu.checked; nutTimH.hidden = oCu.checked; if (oCu.checked) { timDung = ''; oKh.replaceChildren(); } });
    const dongCu = h('label', {class: 'o', for: 'h_cu'}, oCu, ' Khách cũ trước khi dùng app (không tìm thấy mã), nhập tay');
    nutTimH.onclick = timH; oMaH.addEventListener('change', () => { if (!oCu.checked) timH(); }); oMaH.addEventListener('input', () => { if (timDung && oMaH.value.toUpperCase().replace(/\s+/g, '') !== timDung) { timDung = ''; oKh.replaceChildren(); } });
    const oGiu = h('div', {class: 'bg-kq'});
    const apGiu = () => { const dd = soTien(giaTri(cac[1])), x = soTien(giaTri(cac[2])); oGiu.textContent = dd && x ? (x > dd ? 'Số tiền hoàn đang lớn hơn số khách đã đóng' : `Giữ lại ${vnd(dd - x)} (thực thu của khách sau khi hoàn)`) : ''; };
    cac[1].el.addEventListener('input', apGiu); cac[2].el.addEventListener('input', apGiu); cac[2].khoi.append(oGiu);
    const oTepH = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'}), tb = h('div', {}), n = h('button', {type: 'button', class: 'btn', text: 'Gửi phiếu hoàn tiền'});
    // ô tích Đã hoàn giống lúc thu tiền: tích thì bắt buộc hình thức trả + ảnh bill
    const oDaHoan = h('input', {type: 'checkbox', id: 'h_da_hoan'});
    const oHtH = oTruong({id: 'h_ht', nhan: 'Hình thức trả', kieu: 'chon', ds: ['Chuyển khoản', 'Tiền mặt'], bat: 1}, []);
    const oBillH = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'});
    const khoiHoan = h('div', {class: 'bg-tele'}, h('label', {class: 'o', for: 'h_da_hoan'}, oDaHoan, ' Đã hoàn tiền cho khách (tích khi đã trả tiền, phải gửi bill)'),
      oHtH.khoi, h('label', {class: 'o'}, 'Ảnh bill trả tiền / phiếu chi có chữ ký khách', h('span', {class: 'bat', text: ' (bắt buộc khi tích Đã hoàn)'})), oBillH);
    n.onclick = async () => {
      const nguoi = oTen.value.trim(), ma = oMaH.value.toUpperCase().replace(/\s+/g, '').replace(/^(?:CTV[-:.#]?)?TR[-:.#]?(\d{2,7})$/, 'KHTR$1'), thieu = [];
      if (nguoi.length < 2) thieu.push('Tên người gửi (ô trên cùng)');
      if (!/^(KH|CTV)\d{3,8}$|^KH[A-Z]{1,3}\d{2,7}$/.test(ma)) thieu.push('Mã KH (dạng KH12345, CTV12345 hoặc TR2115)');
      else if (oCu.checked) { if (oTenCu.value.trim().length < 2) thieu.push('Tên khách (khách cũ nhập tay)'); if (!oNgayCu.value) thieu.push('Ngày khách đến / ngày cọc (khách cũ nhập tay)'); }
      else if (timDung !== ma) thieu.push(`Chưa tìm thấy khách ${ma}: bấm Tìm khách, thấy đúng tên và ngày đến mới gửi được`);
      if (!oBao.value) thieu.push('Người nhận thông tin hoàn từ khách (tư vấn hoặc telesale)');
      for (const o of cac) if (o.f.bat && !giaTri(o)) thieu.push(o.f.nhan);
      const daDong = soTien(giaTri(cac[1])), xin = soTien(giaTri(cac[2]));
      if (xin && daDong && xin > daDong) thieu.push('Số tiền hoàn lớn hơn số khách đã đóng');
      if (oDaHoan.checked && !giaTri(oHtH)) thieu.push('Hình thức trả (đã tích Đã hoàn)');
      if (oDaHoan.checked && !oBillH.files.length) thieu.push('Chưa gửi ẢNH BILL HOÀN TIỀN: đã tích "Đã hoàn tiền" thì phải chọn ảnh bill hoặc phiếu chi. Chưa trả tiền thì bỏ tích.');
      if (giaTri(cac[3]) === 'Khác' && !giaTri(cac[4])) thieu.push('Lý do Khác: ghi rõ ở Ghi chú');
      if (thieu.length) return tb.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Chưa gửi được, còn ${thieu.length} lỗi:`}), thieu.map(t => h('div', {text: '- ' + t}))));
      n.disabled = true; n.textContent = 'Đang mã hoá và gửi...';
      try {
        const nd = {ma_kh: ma, nguoi_gui: nguoi, buoc: 'hoan_yc', link: dl.ten, truong: [...(oCu.checked ? [['Khách cũ', 'Trước khi dùng app, lễ tân nhập tay'], ['Tên khách', oTenCu.value.trim()], ['Ngày đến', ngayDep(oNgayCu.value)]] : [['Tên khách', oKh.dataset.ten || ''], ['Ngày đến', oKh.dataset.den || ''], ['Tổng tiền đã thu (app)', vnd(Number(oKh.dataset.tt || 0))]]), ['Người nhận tin từ khách', oBao.value], ['Lễ tân viết đề xuất', nguoi], ...cac.map(o => [o.f.nhan, giaTri(o)]).filter(([, v]) => v), ...(daDong && xin ? [['Giữ lại', vnd(daDong - xin)]] : [])]};
        const tep = []; for (const f of oTepH.files) { tep.push(await C.niemPhong({src: await tepThanhSrc(f), ten: 'Hoàn tiền - ' + f.name}, pub)); }
        const daHoan = oDaHoan.checked, chi = daHoan ? {ma_kh: ma, nguoi_gui: nguoi, buoc: 'hoan_chi', link: dl.ten, truong: [['Đã hoàn tiền', giaTri(cac[2])], ['Hình thức', giaTri(oHtH)]]} : null;
        const bill = []; if (daHoan) for (const f of oBillH.files) bill.push(await C.niemPhong({src: await tepThanhSrc(f), ten: 'Bill hoàn tiền - ' + f.name}, pub));
        const r = await api('POST', '/hoan', {nguoi, nguoi_bao: oBao.value, ma_kh: ma, khach_cu: oCu.checked, bao: {ten: oCu.checked ? oTenCu.value.trim() : oKh.dataset.ten || ''}, env: await C.niemPhong(nd, pub), env_k: await maHoaK(nd), tep,
          ...(daHoan ? {da_hoan: true, chi_env: await C.niemPhong(chi, pub), chi_env_k: await maHoaK(chi), bill} : {})});
        (dl.hoan ||= []).unshift({id: r.id, vai: dl.vai, nguoi, nguoi_bao: oBao.value, luc: Date.now(), trang_thai: r.trang_thai || 'cho_chi', nd, ...(daHoan ? {chi, chi_nguoi: nguoi, chi_luc: Date.now()} : {})}); veHoan();
      } catch (e) { tb.replaceChildren(h('div', {class: 'loi', text: e.message})); n.disabled = false; n.textContent = 'Gửi phiếu hoàn tiền'; }
    };
    return h('div', {class: 'bg-tele'}, h('label', {class: 'o'}, 'Mã khách hàng', h('span', {class: 'bat', text: ' *'})), h('div', {class: 'tien-o'}, oMaH, nutTimH), oKh, dongCu, khoiCu,
      h('label', {class: 'o'}, 'Người nhận thông tin hoàn từ khách', h('span', {class: 'bat', text: ' *'})), oBao, cac.map(o => o.khoi),
      h('label', {class: 'o'}, 'Ảnh, ghi âm khách xin hoàn (không bắt buộc)'), oTepH, khoiHoan, tb, n);
  };
  const veHoan = () => {
    const ds = dl.hoan || [], vung = h('div', {});
    vungHoan.replaceChildren(h('div', {class: 'the'}, h('h2', {text: `Hoàn tiền${ds.some(x => x.trang_thai === 'cho_chi' || x.trang_thai === 'cho_duyet') ? ` (${ds.filter(x => x.trang_thai === 'cho_chi' || x.trang_thai === 'cho_duyet').length} chưa hoàn)` : ''}`}),
      h('p', {class: 'm', text: laLt ? 'Tư vấn hoặc telesale báo khách đòi hoàn trong nhóm, lễ tân lên phiếu ở đây với số tiền hoàn. Đã trả tiền thì tích Đã hoàn và gửi bill ngay. Chưa trả thì gửi phiếu trước, trả xong bấm Đã hoàn tiền và gửi bill. Chưa có bill là chưa hoàn.' : 'Khách đòi hoàn tiền: báo trong nhóm, lễ tân lên phiếu. Ở đây chỉ xem trạng thái.'}),
      laLt ? h('button', {type: 'button', class: 'btn phu', text: '+ Lên phiếu hoàn tiền', onclick: e => { e.target.hidden = true; vung.replaceChildren(formYcHoan()); }}) : null, vung,
      ds.map(x => { const [lop, chu] = TT_HOAN[x.trang_thai] || ['cho', x.trang_thai], vc = h('div', {});
        return h('div', {class: 'bg-kh'}, h('b', {text: `${x.nd?.ma_kh || '?'} · ${x.nguoi_bao ? x.nguoi_bao + ' nhận tin, ' : ''}lễ tân ${x.nguoi} · ${gioVN(x.luc)}${x.ngay && x.ngay !== dl.ngay ? ' ngày ' + ngayDep(x.ngay) : ''}`}), ' ', h('span', {class: 'pg-tt ' + lop, text: chu}),
          x.nd ? h('div', {class: 'm', text: [lay(x.nd, 'loai hoan'), (lay(x.nd, 'so tien hoan') || lay(x.nd, 'xin hoan')) && 'hoàn ' + (lay(x.nd, 'so tien hoan') || lay(x.nd, 'xin hoan')), lay(x.nd, 'ly do')].filter(Boolean).join(' · ')}) : null,
          x.duyet ? h('div', {class: x.trang_thai === 'tu_choi' ? 'loi' : 'bg-kq', text: `${x.trang_thai === 'tu_choi' ? 'Từ chối' : 'Duyệt'} (${x.duyet_nguoi || x.duyet.nguoi_gui}): ${x.duyet.truong.map(([a, b]) => a + ' ' + b).join(' · ')}`}) : null,
          x.chi ? h('div', {class: 'bg-kq', text: `Đã hoàn ${lay(x.chi, 'da hoan')} (${lay(x.chi, 'hinh thuc')}) · ${x.chi_nguoi} ${gioVN(x.chi_luc)} · có bill`}) : null,
          laLt && (x.trang_thai === 'cho_chi' || x.trang_thai === 'cho_duyet') ? [h('button', {type: 'button', class: 'btn phu', text: 'Đã hoàn tiền (gửi bill)', onclick: e => { e.target.hidden = true; vc.replaceChildren(formChiHoan(x)); }}), vc] : null); })));
  };
  veHoan();
  oTim.addEventListener('input', veDs);

  const nutTim = chonDuoc || laCs ? h('button', {type: 'button', class: 'btn phu', text: 'Tìm', onclick: async () => {
    bao.replaceChildren();
    try {
      const r = await api('POST', '/tim', {ma: oMa.value});
      if (r.cho_lt) { chonKhach(null); return bao.replaceChildren(h('div', {class: 'loi', text: `${oMa.value.toUpperCase().trim()} đã đến ngày ${r.cho_lt.split('-').reverse().join('/')}, hôm nay quay lại. Chờ lễ tân tiếp nhận lượt hôm nay rồi nhận khách ở lượt mới.`})); }
      if (!r.thay) { const m = oMa.value.toUpperCase().trim(); chonKhach(null); oMa.value = m; return bao.replaceChildren(h('div', {class: 'm', text: laCs ? 'Không thấy mã này trong 1 năm gần nhất. Vẫn gửi được, điền tay thông tin khách.' : 'Không thấy tele bàn giao mã này trong 14 ngày. Vẫn gửi được như khách không qua tele.'})); }
      if (laCs) { const x = await moCs(r, oMa.value.toUpperCase().trim());
        if (r.so_lan > 1) bao.replaceChildren(h('div', {class: 'm', text: `Khách đã có ${r.so_lan} lần bàn giao trong 1 năm, gộp lịch sử bên dưới.`}));
        return chonKhach(x); }
      const x = {id: r.id, buoc: r.buoc, nguoi: r.nguoi, luc: r.luc, ngay: r.ngay, nd: await giaiK(r.env_k), lt: r.lt, dv: r.dv, dv2: r.dv2, ky: r.ky || [], ht: r.ht || null};
      if (x.dv) x.dv.nd = await giaiK(x.dv.env_k); if (x.dv2) x.dv2.nd = await giaiK(x.dv2.env_k); if (x.lt) x.lt.nd = await giaiK(x.lt.env_k);
      if (!x.nd) x.nd = {ma_kh: oMa.value.toUpperCase().trim(), truong: []};
      if (laDv && choLt(x)) { chonKhach(null); return bao.replaceChildren(h('div', {class: 'loi', text: `${x.nd.ma_kh} chưa qua lễ tân. Khách tới phải được lễ tân tiếp nhận trước, tư vấn mới nhận được.`})); }
      chonKhach(x);
      if (r.tai_den) bao.replaceChildren(h('div', {class: 'm', text: `Khách đã đến ngày ${r.tai_den.split('-').reverse().join('/')}, hôm nay quay lại. Gửi tiếp nhận bình thường, app tự tạo lượt mới cho hôm nay.`}));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  }}) : null;

  const tenNut = laLt ? 'Gửi tiếp nhận' : 'Gửi bàn giao', nut = h('button', {class: 'btn', type: 'button', text: tenNut});
  // vị trí khách lúc gửi (chủ 27/12): bot báo "đón khách ở quầy / ở phòng 301"
  const coVt = laLt || laDv, oVt = h('input', {type: 'text', maxlength: 30, placeholder: 'Số phòng (VD 301) hoặc Quầy', autocomplete: 'off'});
  const khoiVt = coVt ? h('div', {class: 'vt-khach'}, h('label', {class: 'o'}, 'Vị trí khách hiện tại', h('span', {class: 'bat', text: ' *'})),
    h('div', {class: 'hai'}, h('div', {}, oVt), h('button', {class: 'btn phu', type: 'button', text: 'Quầy', onclick: () => { oVt.value = 'Quầy'; oVt.dispatchEvent(new Event('input', {bubbles: true})); }}))) : null;
  nut.onclick = async () => {
    bao.replaceChildren();
    const nguoi = oTen.value.trim(), ma = oMa.value.toUpperCase().replace(/\s+/g, '').replace(/^(?:CTV[-:.#]?)?TR[-:.#]?(\d{2,7})$/, 'KHTR$1');
    const thieu = [];
    if (nguoi.length < 2) thieu.push('Người bàn giao');
    if (!/^(KH|CTV)\d{3,8}$|^KH[A-Z]{1,3}\d{2,7}$/.test(ma)) thieu.push('Mã KH (dạng KH12345, CTV12345 hoặc TR2115)');
    for (const o of cacO) if (o.f.bat && !o.khoi.hidden && !giaTri(o)) thieu.push(o.f.nhan);
    const vong = laDv && oVong.value === '2' ? 2 : 1;
    const oKq = cacO.find(o => khongDau(o.f.nhan).includes('ket qua')), oCoc = cacO.find(o => o.tien && khongDau(o.f.nhan).includes('coc') && !khongDau(o.f.nhan).includes('da coc'));
    if (oKq && !oKq.khoi.hidden && giaTri(oKq) === 'Cọc' && oCoc && !giaTri(oCoc)) thieu.push(oCoc.f.nhan + ' (kết quả là Cọc)');
    // chủ 28/12: khách không chốt / hẹn lại phải ghi lý do để tele nắm và kéo khách
    const oLy = cacO.find(o => khongDau(o.f.nhan).includes('ly do'));
    if (laDv && oKq && !oKq.khoi.hidden && /không chốt|hẹn lại/i.test(giaTri(oKq) || '') && oLy && !oLy.khoi.hidden && !String(giaTri(oLy) || '').trim()) thieu.push(`${oLy.f.nhan} (kết quả là ${giaTri(oKq)}, tele cần biết lý do để kéo khách)`);
    if (laLt) {
      const phi = giaTri(timO('loai phi') || {el: {}}), oSoTien = timO('so tien');
      if (phi && phi !== 'Không thu' && oSoTien && !giaTri(oSoTien)) thieu.push(`Chưa ghi SỐ TIỀN ${phi.toUpperCase()}`);
      if (oDaThuTich.checked) thieu.push(...ctThu.kiem(oSoTien ? soCua(oSoTien) : 0, !!suaX?.co_bill, 'phí'));
      if (!suaX && !oCccd.files.length && !oKhongGt.checked) thieu.push('Chưa chụp ẢNH CCCD / GIẤY TỜ. Khách không mang thì tích ô "Khách không mang giấy tờ".');
      if (cha?.lt && !suaX) thieu.push(`Khách này đã được lễ tân ${cha.lt.nguoi} tiếp nhận rồi`);
    }
    // 29/12 KH46302 (khách Không chốt chỉ thu tiền xe như KH47783 thì Tổng = 0 là đúng, không chặn): tư vấn ghi Đã thu 38tr, Kết quả Chốt làm nhưng bỏ trống Tiền dịch vụ => Tổng = 0, bill không lên báo cáo tele
    if (laDv && oTong && !oTong.khoi.hidden && !soCua(oTong)) {
      const kq = khongDau(giaTri(oKq || {el: {}}) || '');
      if (soCua(oDaThu) && !/khong chot|hen lai/.test(kq)) thieu.push(`Đã thu ${vnd(soCua(oDaThu))} nhưng TỔNG TIỀN DỊCH VỤ đang trống: ghi số ở ô Tiền dịch vụ (Tổng tự cộng)`);
      else if (/chot lam/.test(kq)) thieu.push('Kết quả Chốt làm nhưng TỔNG TIỀN DỊCH VỤ đang trống: ghi số ở ô Tiền dịch vụ');
    }
    if (laDv && oDaThuTich.checked) { const dt = soCua(oDaThu), cc = soCua(cacO.find(o => o.tien && /tien coc/.test(khongDau(o.f.nhan)))); const t = ctThu.tong();
      if (t && !dt && !cc) thieu.push('Chưa ghi số ở ô Đã thu (phải bằng tổng 3 ô Tiền mặt / Chuyển khoản / Quẹt thẻ)');
      thieu.push(...ctThu.kiem(0, !!suaX?.co_bill)); }
    if (laDv && coNo() && oThuNoTich.checked) thieu.push(...ctNo.kiem(soCua(oNo), false, 'tiền nợ'));
    if (laDv && coNo()) {
      if (oThuNo && !giaTri(oThuNo)) thieu.push('Thu nợ (về nhà thu hay hẹn ngày thu)');
      if (oHenThu && giaTri(oThuNo) === 'Hẹn ngày thu' && !giaTri(oHenThu)) thieu.push('Chưa chọn NGÀY HẸN TRẢ nợ');
    }
    if (chiaDs) thieu.push(...chiaDs.kiem());
    if (ghiAm?.dangGhi()) thieu.push('Đang ghi âm: bấm Dừng ghi âm trước rồi mới gửi');
    if (coVt && !suaX && !oVt.value.trim()) thieu.push('Vị trí khách hiện tại (số phòng hoặc Quầy), ô ngay trên nút gửi');
    if (thieu.length) { bao.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Chưa gửi được, còn ${thieu.length} lỗi:`}), thieu.map(x => h('div', {text: '- ' + x})))); bao.scrollIntoView({block: 'center', behavior: 'smooth'}); return; }
    const daCo = cha && (vong === 2 ? cha.dv2 : cha.dv);
    if (laDv && daCo && !suaX && !confirm(`Vòng ${vong} của khách này đã được ${daCo.nguoi} bàn giao. Vẫn gửi?`)) return;
    if (laDv && vong === 2 && cha && !cha.dv && !suaX && !confirm('Khách này chưa có vòng 1. Vẫn gửi là vòng 2?')) return;
    nut.disabled = true; nut.textContent = 'Đang mã hoá và gửi...';
    try {
      localStorage.setItem('bg_ten', nguoi);
      const truong = cacO.filter(o => !o.khoi.hidden).map(o => [o.f.nhan, giaTri(o)]).filter(([, v]) => v);
      // tên khách giữ sẵn trong phiếu (tư vấn không có ô họ tên): sửa phiếu sau này bot vẫn báo được tên
      const tenTheoMa = () => { for (const t of dl.tele || []) if (t.nd?.ma_kh === ma) return tenThat(t.nd, t.lt?.nd); return ''; };
      const chaSua = suaX?.cha_env ? await giaiK(suaX.cha_env).catch(() => null) : null;
      const tenKhGoc = tenThat(cha?.nd, cha?.lt?.nd) || suaX?.nd?.ten_kh || lay(suaX?.nd, 'ho ten', 'ten khach') || lay(chaSua, 'ho ten', 'ten khach') || tenTheoMa();
      const nd = {ma_kh: ma, nguoi_gui: nguoi, buoc: dl.vai, link: dl.ten, truong, ...(laDv ? {vong} : {}), ...(tenKhGoc ? {ten_kh: tenKhGoc} : {})};
      if (laDv) truong.unshift(['Vòng', 'Vòng ' + soVongToi()]);
      // vài ô quen thuộc để hồ sơ khách hiện đúng tên, SĐT
      for (const o of cacO) if (['ho_ten', 'sdt', 'nam_sinh', 'dia_chi', 'dich_vu'].includes(o.f.id) && giaTri(o)) nd[o.f.id] = giaTri(o);
      // tele: gắn thông tin + lịch sử CRM vào phiếu (sửa phiếu thì giữ bản CRM đã gắn lần đầu)
      if (dl.vai === 'tele') {
        const cuCrm = (suaX?.nd?.truong || []).filter(([n]) => /CRM$/.test(n));
        if (suaX) truong.push(...cuCrm);
        else { const x = await traCrm(true); if (x) { nd.crm_id = x.id;
          truong.push(...[['Nguồn CRM', x.nguon], ['Phụ trách CRM', x.phu_trach], ['Lịch sử CRM', (x.ghi_chu || []).map(n => `${n.luc} · ${n.nguoi}: ${n.nd}`).join('\n')]].filter(([, v]) => v)); } }
      }
      if (chonDuoc && cha) nd[cha.buoc === 'le_tan' ? 'le_tan' : 'tele'] = {nguoi: cha.nguoi, luc: cha.luc};
      if (laLt && oKhongGt.checked) truong.push(['Giấy tờ', 'Khách không mang giấy tờ']);
      if (oDaThuTich.checked && ctThu.tong()) { const n = oHtThu?.f.nhan || 'Hình thức thu', i = truong.findIndex(([m]) => m === n); if (i >= 0) truong[i][1] = ctThu.moTa(); else truong.push([n, ctThu.moTa()]); }
      if (laDv && coNo() && oThuNoTich.checked && ctNo.tong()) truong.push(['Hình thức thu nợ', ctNo.moTa()]);
      if (laDv && !khoiTruLt.hidden && soTruLt()) { const i = truong.findIndex(([n]) => n === oTong?.f.nhan); truong.splice(i < 0 ? truong.length : i, 0, ['Trừ tiền cọc - khám', vnd(soTruLt())]); }
      const chia = chiaDs ? chiaDs.lay() : [];
      if (chia.length) { nd.chia = chia; const i = truong.findIndex(([n]) => n === oTong?.f.nhan); truong.splice(i < 0 ? truong.length : i + 1, 0, ['Chia doanh số', chia.map(c => `${c.ten} ${vnd(c.tien)}`).join('; ')]); }
      if (laDv && !khoiTruXe.hidden && soTruXe()) { const i = truong.findIndex(([n]) => n === oTong?.f.nhan); truong.splice(i < 0 ? truong.length : i, 0, ['Trừ tiền xe', vnd(soTruXe())]); }
      let themDv = false, suaMuc = null;
      if (suaX) {
        const cuT = suaX.nd.truong || [], ten = [...new Set([...cuT.map(([n]) => n), ...truong.map(([n]) => n)])];
        const laV = (ds, n) => String(ds.find(([m]) => m === n)?.[1] || '');
        const doi = ten.filter(n => laV(cuT, n) !== laV(truong, n)).map(n => [n, laV(cuT, n), laV(truong, n)]);
        const themTep = oTep.files.length + (ghiAm ? ghiAm.tep().length : 0) + (oDaThuTich.checked ? ctThu.soTep() : 0) + (oThuNoTich.checked ? ctNo.soTep() : 0) + (laLt ? oCccd.files.length : 0);
        if (!doi.length && !themTep && !!oDaThuTich.checked === !!suaX.co_bill) throw new Error('Chưa đổi ô nào so với bản đã gửi.');
        for (const k of ['tele', 'le_tan']) if (suaX.nd[k] && !nd[k]) nd[k] = suaX.nd[k];
        nd.lich_su_sua = [...(suaX.nd.lich_su_sua || []), {luc: Date.now(), nguoi, doi, them_tep: themTep}];
        suaMuc = [...doi.map(([n]) => n), ...(themTep ? ['gửi thêm ' + themTep + ' tệp/ảnh'] : []), ...(!!oDaThuTich.checked !== !!suaX.co_bill ? ['tích đã thu / bill'] : [])];
        themDv = laDv && doi.some(([n, cu, moi]) => /dich vu chot/.test(khongDau(n)) && moi && moi !== cu); // chỉ khi đổi ô Dịch vụ chốt, sửa tiền / ghi chú không tính là chốt thêm
      }
      const tep = [], bill = [], billKt = [];
      const themBill = async o => { bill.push(await C.niemPhong(o, pub)); const k = await niemKt(o); if (k) billKt.push(k); };
      if (oDaThuTich.checked) for (const {f, ht} of ctThu.tep()) await themBill({src: await tepThanhSrc(f), ten: (laLt ? 'Bill thu phí - ' : 'Bill thu tiền - ') + ht + ' - ' + f.name});
      const gtK = []; // bản mã bằng khoá bàn giao để lead điều dưỡng xem CCCD (chủ 28/12)
      if (laLt) for (const f of oCccd.files) { const o = {src: await tepThanhSrc(f), ten: 'CCCD, giấy tờ - ' + f.name}; tep.push(await C.niemPhong(o, pub)); gtK.push(await maHoaK(o)); }
      if (coNo() && oThuNoTich.checked) for (const {f, ht} of ctNo.tep()) await themBill({src: await tepThanhSrc(f), ten: 'Bill thu nợ - ' + ht + ' - ' + f.name});
      if (bill.length > 8) throw new Error('Tối đa 8 ảnh bill');
      for (const f of [...(ghiAm ? ghiAm.tep() : []), ...oTep.files]) {
        tep.push(await C.niemPhong({src: await tepThanhSrc(f), ten: f.name}, pub));
      }
      if (tep.length > 8) throw new Error('Tối đa 8 tệp mỗi lần gửi');
      // chủ 30/12: khách KHÔNG CHỐT: gửi thêm bản ghi âm tư vấn mã bằng khoá bàn giao để tele của khách + lead tele nghe, biết vì sao fail mà kéo lại
      const gaK = [];
      // chủ 30/12 trưa: không gửi bản ghi âm cho tele nữa; ghi âm khách KHÔNG CHỐT gửi máy chủ chấm, tele chỉ đọc bản rút gọn
      const gaCham = [];
      if (laDv && oKq && !oKq.khoi.hidden && /^khong chot/.test(khongDau(giaTri(oKq) || '')))
        for (const f of [...(ghiAm ? ghiAm.tep() : []), ...[...oTep.files].filter(f => /^audio\//.test(f.type) || /\.(m4a|mp3|aac|wav|ogg|oga|opus|webm|amr|3gp)$/i.test(f.name))].slice(0, 3))
          gaCham.push({src: await tepThanhSrc(f), ten: f.name});
      const soGoi = String(nd.sdt || lay(nd, 'sdt', 'dien thoai') || '').replace(/[^\d+]/g, '');
      const r = await api('POST', '', {nguoi, ma_kh: ma, ht_bao: oDaThuTich.checked ? ctThu.moTa() : '', ht_no: coNo() && oThuNoTich.checked ? ctNo.moTa() : '', ...(pubGoi && soGoi.length >= 9 ? {sdt_goi: await C.niemPhong({sdt: soGoi}, pubGoi)} : {}), cha_id: chonDuoc && cha ? cha.id : null, ...(suaX ? {sua_id: suaX.id, sua_muc: suaMuc} : {}), ...(laLt && !suaX && oKhongGt.checked && !oCccd.files.length ? {khong_gt: true} : {}), ...(laLt && suaX && oCccd.files.length ? {co_gt: true} : {}), ...(gtK.length ? {gt_k: gtK} : {}), ...(gaCham.length ? {ga_cham: gaCham} : {}), ...(laLt ? {tu_van: giaTri(timO('tu van') || {el: {}}), loai_phi: giaTri(timO('loai phi') || {el: {}})} : {}), vong, tien_bao: laLt ? soTien(lay(nd, 'so tien thu')) : laDv ? soTien(lay(nd, 'da thu')) + soTien(lay(nd, 'tien coc')) : 0, so_am: [...(ghiAm ? ghiAm.tep() : []), ...oTep.files].filter(f => laGhiAm(f) || /^audio\//.test(f.type || '')).length, tong_bao: laDv ? soTien(lay(nd, 'tong tien')) : 0, co_tien: coTien(), con_no: conNo(), thu_du: (() => { const t = soTien(lay(nd, 'tong tien')); return t > 0 && !conNo() && !thuSauHet() && soTien(lay(nd, 'da thu')) + soTien(lay(nd, 'tien coc')) >= t; })(), co_coc: laDv && ((oKq && !oKq.khoi.hidden && giaTri(oKq) === 'Cọc') || (oCoc && !oCoc.khoi.hidden && /[1-9]/.test(String(giaTri(oCoc) || '')))), hen_thu: oHenThu && !oHenThu.khoi.hidden && giaTri(oHenThu) || null, bill, bill_kt: billKt, ...(dl.vai === 'tele' || dl.vai === 'cskh' ? {bao: {ten: lay(nd, 'ho ten', 'ten khach'), dv: lay(nd, 'dich vu'), gio: lay(nd, 'gio hen', 'gio den'), ngay: lay(nd, 'ngay hen', 'ngay den'), xe: lay(nd, 'tien xe')}} : laLt || laDv ? {bao: {ten: lay(nd, 'ho ten', 'ten khach') || tenKhGoc, ...(coVt ? {vt: oVt.value.trim()} : {}), ...(laDv ? {them_dv: themDv, dv: lay(nd, 'dich vu chot'), kq: lay(nd, 'ket qua'), ly: lay(nd, 'ly do')} : {})}} : {}), ...(laDv && (lay(nd, 'dich vu chot') || lay(nd, 'ket qua')) ? {dv_k: await maHoaK({dich_vu: lay(nd, 'dich vu chot'), ket_qua: lay(nd, 'ket qua'), ly_do: lay(nd, 'ly do')})} : {}), ...(laDv ? {chia: (chiaDs ? chiaDs.lay() : []).map(c => ({nguoi: c.ten, tien: c.tien}))} : {}), tien: laLt || laDv ? tienPhieu({buoc: laLt ? 'le_tan' : 'dv', nd, co_bill: bill.length > 0 || !!suaX?.co_bill}) : null, env: await C.niemPhong(nd, pub), env_k: await maHoaK({...nd, tep: (suaX?.nd?.tep || 0) + tep.length}), tep});
      if (suaX) { sessionStorage.setItem('bg_bao', `Đã gửi bản sửa phiếu ${ma} lúc ${gioVN(Date.now())}. Bản cũ vẫn được giữ.`); location.reload(); return; }
      // ảnh phiếu khách ký: gắn vào lần đến (phần tele/lễ tân gốc, khách mới thì chính phiếu vừa gửi)
      let loiKy = '';
      if (ky.co()) try { await ky.gui(cha ? cha.id : r.id, ma, nguoi); } catch (e) { loiKy = ` ẢNH PHIẾU KHÁCH KÝ CHƯA GỬI ĐƯỢC (${e.message}), chụp lại ở mục "Phiếu khách ký cần bổ sung".`; }
      const no = conNo(), thuSau = coTien() || no, coBill = bill.length > 0, henThu = oHenThu && !oHenThu.khoi.hidden && giaTri(oHenThu) || null;
      if (laLt) {
        const lt = {id: r.id, nguoi, luc: Date.now(), nd, co_bill: coBill ? 1 : 0};
        if (cha && dl.tele.includes(cha)) cha.lt = lt; else if (!cha) dl.tele.push({...lt, buoc: 'le_tan', lt});
        nhap?.xoa();
        for (const o of cacO) o.el.value = '';
        oTep.value = ''; ctThu.xoa(); ctNo.xoa(); oCccd.value = ''; oVt.value = ''; oKhongGt.checked = false; oDaThuTich.checked = false; apTich(); chonKhach(null); veDs();
        bao.replaceChildren(h('div', {class: 'xong', text: `Đã gửi tiếp nhận ${ma} lúc ${gioVN(Date.now())}. Bot đã báo tư vấn.${coBill ? '' : ' Chưa có bill phí.'}${loiKy}`}));
        return;
      }
      const moi = {id: r.id, nguoi, luc: Date.now(), nd, vong, ...(r.stt ? {stt: r.stt} : {}), thu_sau: thuSau ? 1 : 0, con_no: no ? 1 : 0, hen_thu: henThu, co_bill: coBill ? 1 : 0, ...(thuSau && coBill && !no ? {da_thu_luc: Date.now(), da_thu_nguoi: nguoi} : {})};
      if (thuSau && (!coBill || no)) (dl.cho_thu ||= []).push({...moi, ngay: dl.ngay});
      if (laDv) { if (cha && dl.tele.includes(cha)) cha[vong === 2 ? 'dv2' : 'dv'] = moi; else if (!cha) dl.dv_rieng.push(moi); }
      else if ((dl.ngay_xem || dl.ngay) === dl.ngay) dl.tele.push(moi); else { oNgayDs.value = dl.ngay; napNgayDs(); }
      nhap?.xoa();
      for (const o of cacO) o.el.value = '';
      noTay = false; oVt.value = ''; oTep.value = ''; ghiAm?.xoa(); ctThu.xoa(); ctNo.xoa(); oDaThuTich.checked = false; oThuNoTich.checked = false; apTich(); chonKhach(null); veDs();
      bao.replaceChildren(h('div', {class: 'xong', text: `Đã gửi bàn giao ${ma}${laDv ? ' vòng ' + (r.stt || vong) : ''} lúc ${gioVN(Date.now())}.${no ? ' Khách CÒN NỢ: khi thu nốt, bấm Thu công nợ ở mục "Thu công nợ" và gửi bill.' : thuSau && !coBill ? ' Chưa có bill nên CHƯA tính là đã thu: khi có bill, bấm Thu công nợ ở mục "Thu công nợ".' : ''}${loiKy}`}));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nut.disabled = false; nut.textContent = suaX ? 'Gửi bản sửa' : tenNut; }
  };

  $.replaceChildren(...[
    h('div', {class: 'the dau'}, h('h1', {text: laLt ? 'Lễ tân tiếp nhận khách' : laDv ? 'Bàn giao dịch vụ (tư vấn)' : laCs ? 'CSKH đặt lịch tái khám' : 'Bàn giao khách (tele)'}),
      h('p', {class: 'm', text: `${dl.ten} · ngày làm việc ${ngayDep(dl.ngay)}`})),
    chonDuoc ? vungDs : null,
    theForm = h('div', {class: 'the'},
      vungNhap, vungSua,
      h('label', {class: 'o'}, laLt ? 'Lễ tân' : 'Người bàn giao', h('span', {class: 'bat', text: ' *'})), oTen,
      vungTele,
      h('label', {class: 'o'}, 'Mã khách hàng', h('span', {class: 'bat', text: ' *'})),
      chonDuoc || laCs ? h('div', {class: 'hai'}, h('div', {}, oMa), nutTim) : nutCrm ? [h('div', {class: 'hai'}, h('div', {}, oMa), nutCrm), vungCrm] : oMa,
      laCs ? h('p', {class: 'm', text: 'Gõ mã khách rồi bấm Tìm để xem khách đã làm dịch vụ gì, ai làm (không hiện tiền).'}) : null,
      laDv ? [h('label', {class: 'o'}, 'Vòng bàn giao'), oVong, theSoVong, h('p', {class: 'm', text: 'Vòng 1 và các vòng sau điền giống nhau (vòng 2 tự điền sẵn thông tin khách theo vòng 1, chỉ cần ghi dịch vụ, tiền, thu nợ, ghi chú). Tư vấn chốt thêm trong lúc mổ thì tư vấn ghi (điều dưỡng tự bán thì điều dưỡng ghi ở form của họ): chưa có vòng 2 thì gửi vòng 2, đã có vòng 2 thì bấm Sửa phiếu vòng 2 ở mục Phiếu mình đã gửi để thêm dịch vụ và tiền; thông tin khách, bác sĩ, chẩn đoán... của vòng 1 hiện ở phần trên để xem.'})] : null,
      h('div', {class: 'o-luoi'}, cacO.map(o => laDv && o === oTong ? [khoiTruLt, khoiTruXe, o.khoi, chiaDs?.khoi] : (laDv || laLt) && /hinh thuc thu/.test(khongDau(o.f.nhan)) ? [o.khoi, khoiThu, laLt ? khoiCccd : null] : laDv && o === (oHenThu || oThuNo) ? [o.khoi, khoiThuNo] : o.khoi)),
      (laDv || laLt) && !cacO.some(o => /hinh thuc thu/.test(khongDau(o.f.nhan))) ? [khoiThu, laLt ? khoiCccd : null] : null,
      ky.el,
      h('label', {class: 'o'}, laDv ? 'Ảnh khác, ghi âm tư vấn (không bắt buộc)' : 'Ảnh, ghi âm (không bắt buộc)'), oTep,
      h('p', {class: 'm bg-tep', text: 'Gửi được ảnh, video, ghi âm, tệp PDF/Word/Excel. Tối đa 8 tệp. Video nặng app tự nén, giữ màn hình mở tới khi gửi xong.'}),
      laDv ? h('p', {class: 'm', text: 'Gửi ghi âm: trong app Ghi âm của iPhone mở bản ghi, bấm ••• chọn "Lưu vào Tệp" rồi Lưu. Sau đó bấm nút "📄 Thêm ghi âm... (từ Tệp)" ở trên và chọn bản ghi.'}) : null,
      bao, khoiVt, nut),
    laLt ? vungHoSo : null,
    chonDuoc ? null : vungDs,
    chonDuoc ? vungHoan : null,
    dl.cua_toi?.length ? theSuaDs() : null,
    chonDuoc ? await theBoSung(kyX, () => oTen.value.trim()) : null].filter(x => x != null && x !== false));
  veDs(); if (laCs) moTabDx('cs_toi');
  const daBao = sessionStorage.getItem('bg_bao'); if (daBao) { sessionStorage.removeItem('bg_bao'); bao.replaceChildren(h('div', {class: 'xong', text: daBao})); }
  // bản nháp (chủ 27/12): thoát ra vào lại vẫn còn phần đang điền dở + khách đang tích
  nhap = taoNhap({goc: theForm, K, ten: 'bg-' + dl.vai, bo: el => el === oTen, them: () => ({cha: chonDuoc && cha?.id || null, ma_cs: laCs && cha ? oMa.value : ''})});
  const nh = await nhap.doc();
  if (nh) {
    nhap.tamDung(true);
    let coKh = false;
    if (chonDuoc && nh.t?.cha) { const x = (dl.tele || []).find(t => t.id === nh.t.cha); if (x) { chonKhach(x, true); veDs(); coKh = true; } }
    if (laCs && nh.t?.ma_cs && nutTim) { oMa.value = nh.t.ma_cs; nutTim.click(); coKh = true; }
    const n = nhap.dien(nh.v);
    nhap.tamDung(false);
    if (n || coKh) vungNhap.replaceChildren(baoNhap(h, nh.luc, () => nhap.xoa()));
  }
}
mo();
