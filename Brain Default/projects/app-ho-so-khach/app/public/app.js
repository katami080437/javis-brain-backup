// Giao diện App hồ sơ khách. Mọi nội dung phiếu được niêm phong NGAY TRÊN MÁY trước khi gửi.
import * as C from './crypto.js';
import * as GT from './giayto.js';
import * as HD from './hd.js';
import {taoKeToan} from './kt.js';
// ô 'Trừ tiền cọc - khám', 'Trừ tiền xe' là khoản trừ, không phải Tiền cọc / Tiền dịch vụ: chỉ khớp khi tìm đúng chữ 'tru ...' (sửa 29/12, KH15779)
const khopO = (ten, t) => ten.includes(t) && (t.startsWith('tru') || !/^\s*tru /.test(ten));

const $app = document.getElementById('app'), $nav = document.getElementById('nav'), $ai = document.getElementById('ai');
const S = {me: null, wrap: null, pubs: null, privChu: null, privLs: null};
const TEN_ROLE = {chu: 'Chủ', tele: 'Tele', letan: 'Lễ tân', bacsi: 'Bác sĩ', ketoan: 'Kế toán', quanly: 'Quản lý', kho: 'Kho / phòng mổ', cskh: 'CSKH', hcns: 'HCNS', lead: 'Lead (xem báo cáo)', javis: 'Sheet kế toán'};
const MAY_DUYET_R = ['quanly', 'cskh', 'ketoan', 'hcns'];
const ngayNgan = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
const TEN_LOAI = {lich_hen: 'Lịch hẹn', khach_den: 'Khách đến', thu_tien: 'Thu tiền', dieu_tri: 'Điều trị', giay_to: 'Từ nhóm Telegram', ban_giao: 'Bàn giao', cong_dv: 'Phiếu công', kho: 'Phiếu kho'};
const LOP_LOAI = {lich_hen: 'hen', khach_den: 'den', thu_tien: 'tien', dieu_tri: 'dt', giay_to: 'gt', ban_giao: 'den', cong_dv: 'dt', kho: 'gt'};
const DICH_VU = ['Trĩ', 'Tân trang', 'Khác'];

// ---------- tiện ích ----------
// append/replaceChildren gốc biến null thành chữ "null": lọc bỏ giá trị rỗng
for (const fn of ['append', 'prepend', 'replaceChildren']) {
  const goc = Element.prototype[fn];
  Element.prototype[fn] = function (...kids) { return goc.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
}
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else (k === 'style' ? el.style.cssText = v : el.setAttribute(k, v === true ? '' : v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const man = (...kids) => { $app.replaceChildren(...kids); window.scrollTo(0, 0); };
const card = (...kids) => h('div', {class: 'card'}, ...kids);
const loi = msg => h('div', {class: 'err', text: msg});
const tien = n => (Number(n) || 0).toLocaleString('vi-VN');
const gio = t => new Date(t).toLocaleString('vi-VN', {hour12: false});
const NGAY_VN = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
const THU = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
// Nhãn ngày đặt lên đầu: "Hôm nay · 22/12", "Hôm qua · 21/12", "Thứ 7 · 19/12"
function nhanNgay(t) {
  const k = NGAY_VN.format(new Date(t)), [y, m, d] = k.split('-');
  const cach = Math.round((Date.parse(NGAY_VN.format(new Date())) - Date.parse(k)) / 864e5);
  const ten = cach === 0 ? 'Hôm nay' : cach === 1 ? 'Hôm qua' : THU[new Date(+y, m - 1, +d).getDay()];
  return `${ten} · ${d}/${m}${y !== NGAY_VN.format(new Date()).slice(0, 4) ? '/' + y : ''}`;
}
const gioPhut = t => new Date(t).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Ho_Chi_Minh'});
const homNay = () => new Date().toLocaleDateString('en-CA');
const dauThang = () => homNay().slice(0, 8) + '01';
const chuanMa = s => GT.chuanMa(s);

class LoiApi extends Error { constructor(code, msg) { super(msg); this.code = code; } }
async function api(method, url, body) {
  const r = await fetch(url, {method, credentials: 'same-origin',
    headers: {'content-type': 'application/json', 'x-hoso': '1'}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && url !== '/api/me' && !url.startsWith('/api/auth/') && !url.startsWith('/api/khoi-phuc')) { S.me = null; setTimeout(khoiDong, 0); }
  if (!r.ok) throw new LoiApi(r.status, j.loi || 'Lỗi ' + r.status);
  return j;
}

function truong(label, input, hint) {
  return h('div', {}, h('label', {text: label}), input, hint && h('div', {class: 'hint', text: hint}));
}
function nhap(name, attrs = {}) { return h('input', {name, autocomplete: 'off', ...attrs}); }
function chon(name, opts, attrs = {}) {
  return h('select', {name, ...attrs}, h('option', {value: '', text: '-- chọn --'}), opts.map(o => h('option', {value: o, text: o})));
}
function oTien(name) {
  const el = nhap(name, {inputmode: 'numeric', placeholder: 'vd 5.000.000', required: true});
  el.addEventListener('input', () => { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('vi-VN') : ''; });
  return el;
}
const giaTri = (form, name) => (form.elements[name]?.value ?? '').trim();
function nutGui(text, fn, sec) {
  const b = h('button', {class: 'btn' + (sec ? ' sec' : ''), type: 'button', text});
  b.addEventListener('click', async () => {
    const old = b.textContent; b.disabled = true; b.textContent = 'Đang xử lý...';
    try { await fn(); } catch (e) { alert(e.message || e); } finally { if (b.isConnected) { b.disabled = false; b.textContent = old; } }
  });
  return b;
}
function hopLoi(form) { let e = form.querySelector('.err'); if (!e) { e = loi(''); form.append(e); } return e; }
async function chay(form, fn) {
  form.querySelector('.err')?.remove();
  try { await fn(); } catch (e) { hopLoi(form).textContent = e.message || String(e); console.error(e); }
}
const matKhauTam = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...C.ngauNhien(10)].map(x => A[x % A.length]).join(''); };
const chuanKP = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function taoMaKP() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const s = [...C.ngauNhien(25)].map(x => A[x % A.length]).join(''); return s.match(/.{5}/g).join('-'); }

// CSKH: khoá link bàn giao (chuỗi "kid.K") bọc bằng khoá mật khẩu
async function bocChuoi(str, wrap) { const iv = C.ngauNhien(12); return {iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, wrap, new TextEncoder().encode(str))))}; }
// khoá CSKH: chuỗi cũ "kid.K" hoặc JSON {k, goi}; đưa sang form qua # (khoá gọi mã base64url)
function hashCs(s) {
  if (!s.startsWith('{')) return s;
  const o = JSON.parse(s);
  return o.k + (o.goi ? '~' + btoa(unescape(encodeURIComponent(JSON.stringify(o.goi)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
}
async function moChuoi(boc, wrap) { return new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(boc.iv)}, wrap, C.unb64(boc.ct))); }
// ---------- khởi động ----------
async function khoiDong() {
  $nav.replaceChildren(); $ai.replaceChildren();
  try {
    const st = await api('GET', '/api/setup');
    if (st.can_setup) return manCaiDat();
    S.me = await api('GET', '/api/me');
  } catch (e) { if (e.code === 401) return manDangNhap(); return man(card(loi('Không kết nối được máy chủ: ' + e.message))); }
  const me = S.me;
  $ai.replaceChildren(h('span', {text: `${me.ten_hien || me.username} (${TEN_ROLE[me.role]})`}),
    h('button', {type: 'button', text: 'Thoát', onclick: dangXuat}));
  if (me.trang_thai === 'doi_mat_khau') return manDoiMatKhau(true);
  if (me.trang_thai === 'bat_totp') return manBatOtp();
  if (me.trang_thai === 'can_otp') { await api('POST', '/api/auth/logout'); return manDangNhap(); }
  S.pubs = null;
  const k = await api('GET', '/api/me/khoa');
  S.pubs = {chu: await C.nhapCongKhai(k.pub_chu), lamsang: await C.nhapCongKhai(k.pub_lamsang)};
  // Chủ mở từ Telegram (nút Mở hồ sơ của bot): khoá chủ niêm phong cho khoá máy (không xuất được) trong IndexedDB tg_may, mở ngay trên máy
  if (me.tg_tra) {
    if (!S.privChu) try {
      const kp = await new Promise((ok, fail) => { const r = indexedDB.open('tg_may', 1); r.onupgradeneeded = () => r.result.createObjectStore('k');
        r.onsuccess = () => { const g = r.result.transaction('k').objectStore('k').get('kp'); g.onsuccess = () => ok(g.result); g.onerror = () => fail(g.error); }; r.onerror = () => fail(r.error); });
      const {env_chu} = await api('GET', '/api/tg/tra-khoa');
      S.privChu = await C.moKhoaBiMatDaNiemPhong(env_chu, 'tb', kp.privateKey);
      if (k.lamsang_cho_chu) S.privLs = await C.moKhoaBiMatDaNiemPhong(k.lamsang_cho_chu, 'chu', S.privChu);
    } catch { S.privChu = S.privLs = null; return man(card(h('h2', {text: 'Máy này không mở được khoá'}), h('p', {text: 'Lấy mã mới trong app chủ (tab Tra cứu, mục Tra cứu trên Telegram) rồi gắn lại máy này qua bot.'}))); }
    const ma = sessionStorage.getItem('tra_ma') || ''; sessionStorage.removeItem('tra_ma');
    $ai.replaceChildren(h('span', {text: 'Tra cứu (chỉ xem)'}));
    return khungThe([['Tra cứu', () => manTraKhach(ma)]]);
  }
  // kho, HCNS vào qua link form (chủ 27/12): không có mật khẩu, khoá nhân sự lấy từ link (giữ trong tab này)
  if (me.form) {
    if (me.role === 'hcns' && !S.ns) {
      const j = sessionStorage.getItem('form_ns');
      if (j) try { S.ns = await C.nhapBiMat(JSON.parse(j)); } catch {}
      if (!S.ns) return man(card(h('h2', {text: 'Chưa mở được khoá nhân sự'}), h('p', {text: 'Chủ cần mở tab Bàn giao một lần để cấp khoá cho link HCNS. Xong thì mở lại link form.'})));
    }
  } else if (((me.role === 'chu' || me.role === 'quanly') && !S.privChu) || (me.role === 'bacsi' && !S.privLs) || (me.role === 'cskh' && !S.csK) || (me.role === 'ketoan' && !S.kt) || (me.role === 'hcns' && !S.ns)) {
    if (!S.wrap || !(await moKhoaCaNhan(k))) return manMoKhoa();
  }
  // nút ngắt Telegram chỉ hiện khi chủ đã mở khoá dữ liệu bằng mật khẩu (khoá lại sau 15 phút là ẩn)
  if (me.role === 'chu' && S.privChu) $ai.prepend(nutNgatTg());
  ({chu: manChu, hcns: () => khungThe([['Nhân sự', manNs], ['Hành chính', manHc], ...(me.tp_kho ? [['Kho', () => manKho()], ['Nhà cung cấp', () => manKho('ncc')], ['Bảo hành', () => manKho('bh_tb')]] : []), ['Thông báo', manThongBao], ['Hướng dẫn', () => HD.ve(h, me.tp_kho ? ['hcns', 'kho'] : 'hcns')], ...(S.me?.form ? [['Công việc', khungCv]] : []), tabCuoi()]), tele: manTele, letan: manLeTan, ketoan: manKeToan, bacsi: manBacSi, quanly: manQuanLy, cskh: () => { if (!me.bg_token) return man(card(loi('Tài khoản CSKH chưa gắn form, báo chủ tạo lại.'))); location.replace(`/bg/${me.bg_token}#${hashCs(S.csK)}`); }, lead: () => khungThe([['Báo cáo', manBaoCao], ['Hướng dẫn', () => HD.ve(h, 'lead')], ['Mật khẩu', () => manDoiMatKhau(false)]]), kho: () => khungThe([['Kho', () => manKho()], ['Nhà cung cấp', () => manKho('ncc')], ['Bảo hành', () => manKho('bh_tb')], ['Hướng dẫn', () => HD.ve(h, 'kho')], ...(S.me?.form ? [['Công việc', khungCv]] : []), tabCuoi()])})[me.role]();
}
// tài khoản form không có mật khẩu: tab cuối là quay lại Đề xuất trên form
// chủ 28/12: kho, HCNS chỉ thấy FORM. Tab Đề xuất nhúng ngay trong trang, không chuyển trang
const khungDx = () => {
  const u = sessionStorage.getItem('form_url');
  if (!u) return card(h('p', {text: 'Mở lại form từ bot Telegram để gửi đề xuất.'}));
  const f = h('iframe', {src: u.replace('#', '?dx=1&nhung=1#'), title: 'Đề xuất', style: 'width:100%;border:0;display:block;min-height:70vh;background:transparent'});
  const co = () => { try { const d = f.contentDocument; if (d?.documentElement) f.style.height = Math.max(400, d.documentElement.scrollHeight) + 'px'; } catch {} };
  f.addEventListener('load', () => { co(); try { new ResizeObserver(co).observe(f.contentDocument.body); } catch { setInterval(co, 1000); } });
  return f;
};
// chủ 28/12: soát form kho/HCNS hiện đủ các tab như nhân sự thấy (Đề xuất chỉ xem; các tab khác mở bằng quyền chủ)
function soatFormApp(l, hash) {
  const tp = l.vai === 'hcns' && !!l.lead, tieu = tp ? 'Trưởng phòng HCNS' : l.vai === 'hcns' ? 'Phòng HCNS' : 'Kho';
  const dx = () => { const f = h('iframe', {src: `/bg/${l.token}?soat=1&nhung=1#${hash}`, title: 'Đề xuất', style: 'width:100%;border:0;display:block;min-height:70vh;background:transparent'});
    const co = () => { try { const d = f.contentDocument; if (d?.documentElement) f.style.height = Math.max(400, d.documentElement.scrollHeight) + 'px'; } catch {} };
    f.addEventListener('load', () => { co(); try { new ResizeObserver(co).observe(f.contentDocument.body); } catch { setInterval(co, 1000); } }); return f; };
  const bao = nd => () => { const x = nd(); const dau = card(h('p', {class: 'err', style: 'background:#fff8e1;color:#8a5a00;border-color:#f0d58a', text: `Đang soát form "${l.ten}" (${tieu}): đúng các tab nhân sự này thấy. Tab Đề xuất chỉ xem; các tab khác đang mở bằng quyền của anh nên vẫn sửa được, cẩn thận khi bấm.`}),
    h('button', {type: 'button', class: 'btn small sec', text: '← Thoát soát', onclick: () => (S.me?.role === 'quanly' ? manQuanLy : manChu)()})); return x instanceof Promise ? x.then(y => [dau, ...[y].flat()]) : [dau, ...[x].flat()]; };
  const tabs = [['Đề xuất', dx], ['Công việc', () => khungNhung(`/bg/${l.token}?soat=1&nhung=1&cv=1#${hash}`, 'Công việc')], ...(l.vai === 'hcns' ? [['Nhân sự', manNs], ['Hành chính', manHc]] : []), ...(tp || l.vai === 'kho' ? [['Kho', () => manKho()], ['Nhà cung cấp', () => manKho('ncc')], ['Bảo hành', () => manKho('bh_tb')]] : []),
    ...(l.vai === 'hcns' ? [['Thông báo', manThongBao]] : []), ['Hướng dẫn', () => HD.ve(h, tp ? ['hcns', 'kho'] : l.vai)]];
  khungThe(tabs.map(([t, f]) => [t, bao(f)]));
}
// chủ 29/12: tab Công việc (giao việc / việc được giao) của form, nhúng như tab Đề xuất
const khungNhung = (u, ten) => {
  const f = h('iframe', {src: u, title: ten, style: 'width:100%;border:0;display:block;min-height:70vh;background:transparent'});
  const co = () => { try { const d = f.contentDocument; if (d?.documentElement) f.style.height = Math.max(400, d.documentElement.scrollHeight) + 'px'; } catch {} };
  f.addEventListener('load', () => { co(); try { new ResizeObserver(co).observe(f.contentDocument.body); } catch { setInterval(co, 1000); } });
  return f;
};
const khungCv = () => { const u = sessionStorage.getItem('form_url'); return u ? khungNhung(u.replace('#', '?cv=1&nhung=1#'), 'Công việc') : card(h('p', {text: 'Mở lại form từ bot Telegram để xem công việc.'})); };
const tabCuoi = () => S.me?.form ? ['Đề xuất', khungDx] : ['Mật khẩu', () => manDoiMatKhau(false)];
async function moKhoaCaNhan(k) {
  try {
    if (S.me.role === 'chu') {
      S.privChu = await C.moBocKhoa(k.chu_priv_boc, S.wrap);
      if (k.lamsang_cho_chu) S.privLs = await C.moKhoaBiMatDaNiemPhong(k.lamsang_cho_chu, 'chu', S.privChu);
    }
    if (S.me.role === 'cskh') {
      if (!k.boc) throw new Error('Chưa được cấp khoá');
      S.csK = await moChuoi(k.boc, S.wrap);
    }
    if (S.me.role === 'ketoan') {
      if (!k.boc) throw new Error('Chưa được cấp khoá');
      const o = JSON.parse(await moChuoi(k.boc, S.wrap)), [kid, raw] = o.k.split('.');
      S.kt = {kid, K: await crypto.subtle.importKey('raw', unb64u(raw), 'AES-GCM', false, ['decrypt']), priv: await C.nhapBiMat(o.kt)};
    }
    if (S.me.role === 'hcns') {
      if (!k.boc) throw new Error('Chưa được cấp khoá');
      S.ns = await C.nhapBiMat(JSON.parse(await moChuoi(k.boc, S.wrap)).ns);
    }
    if (S.me.role === 'quanly') {
      if (!k.boc) throw new Error('Chưa được cấp khoá');
      S.privChu = await C.moBocKhoa(k.boc, S.wrap);
    }
    if (S.me.role === 'bacsi') {
      if (!k.boc) throw new Error('Chưa được cấp khoá lâm sàng');
      S.privLs = await C.moBocKhoa(k.boc, S.wrap);
    }
    return true;
  } catch { S.privChu = S.privLs = S.csK = S.kt = S.ns = null; return false; }
}
async function dangXuat() {
  try { await api('POST', '/api/auth/logout'); } catch {}
  Object.assign(S, {me: null, wrap: null, pubs: null, privChu: null, privLs: null, csK: null, kt: null, ns: null});
  khoiDong();
}
// Rời máy quá 2 tiếng thì xoá khoá trong bộ nhớ (chủ, bác sĩ phải nhập lại mật khẩu)
let lanCuoi = Date.now();
for (const ev of ['click', 'keydown', 'touchstart']) document.addEventListener(ev, () => { lanCuoi = Date.now(); }, {passive: true});
setInterval(() => {
  if ((S.privChu || S.privLs || S.ns) && Date.now() - lanCuoi > 120 * 60e3) { S.privChu = S.privLs = S.ns = S.wrap = null; khoiDong(); }
}, 30e3);

// ---------- cài đặt lần đầu ----------
function manCaiDat() {
  const f = h('form', {},
    h('h2', {text: 'Cài đặt lần đầu'}),
    h('p', {class: 'sub', text: 'Tạo tài khoản CHỦ. Chỉ tài khoản này đọc được toàn bộ hồ sơ. Mã cài đặt in trên màn hình máy chủ khi chạy lần đầu.'}),
    truong('Mã cài đặt', nhap('code', {required: true})),
    truong('Tên đăng nhập', nhap('username', {required: true, autocapitalize: 'off', value: 'chu'})),
    truong('Tên hiển thị', nhap('ten', {value: 'Chủ'})),
    truong('Mật khẩu chủ', nhap('pw', {type: 'password', required: true, autocomplete: 'new-password'}), 'Ít nhất 12 ký tự. Mất mật khẩu thì chỉ còn mã khôi phục mới mở lại được dữ liệu.'),
    truong('Nhập lại mật khẩu', nhap('pw2', {type: 'password', required: true, autocomplete: 'new-password'})));
  f.append(nutGui('Tạo khoá và tài khoản chủ', () => chay(f, async () => {
    const pw = f.elements.pw.value;
    if (pw.length < 12) throw new Error('Mật khẩu chủ cần ít nhất 12 ký tự');
    if (pw !== f.elements.pw2.value) throw new Error('Hai lần nhập mật khẩu không khớp');
    const kpChu = await C.taoCapKhoa(), kpLs = await C.taoCapKhoa();
    const csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt);
    const maKP = taoMaKP(), kp_salt = C.taoCsalt(), dKP = await C.dauXuatMatKhau(chuanKP(maKP), kp_salt);
    await api('POST', '/api/setup', {code: giaTri(f, 'code'), username: giaTri(f, 'username'), ten_hien: giaTri(f, 'ten'),
      csalt, auth: d.auth, pub_chu: await C.xuatCongKhai(kpChu.publicKey), pub_lamsang: await C.xuatCongKhai(kpLs.publicKey),
      chu_priv_boc: await C.bocKhoa(kpChu.privateKey, d.wrap),
      lamsang_cho_chu: await C.niemPhongKhoaBiMat(kpLs.privateKey, {chu: kpChu.publicKey}),
      kp_salt, kp_auth: dKP.auth, chu_priv_boc_kp: await C.bocKhoa(kpChu.privateKey, dKP.wrap)});
    S.wrap = d.wrap;
    manMaKhoiPhuc(maKP);
  })));
  man(card(f));
}
function manMaKhoiPhuc(maKP) {
  const cb = h('input', {type: 'checkbox'}), tiep = h('button', {class: 'btn', type: 'button', text: 'Tiếp tục', disabled: true, onclick: khoiDong});
  cb.addEventListener('change', () => { tiep.disabled = !cb.checked; });
  man(card(h('h2', {text: 'Mã khôi phục (chỉ hiện 1 lần)'}),
    h('p', {class: 'sub', text: 'Chép tay mã này ra giấy, cất nơi an toàn (két, không chụp ảnh lên mạng). Quên mật khẩu chủ thì đây là cách DUY NHẤT để mở lại dữ liệu.'}),
    h('div', {class: 'code-sm', text: maKP}),
    h('label', {class: 'check'}, cb, 'Tôi đã chép mã khôi phục ra giấy'), tiep));
}

// ---------- Face ID / vân tay (passkey) ----------
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const coPasskey = () => !!window.PublicKeyCredential && !!navigator.credentials;
const tenThietBi = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android'
  : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows' : 'Thiết bị';
async function themPasskey() {
  if (!coPasskey()) throw new Error('Trình duyệt này không hỗ trợ Face ID / vân tay. Dùng Safari hoặc Chrome bản mới.');
  const o = await api('POST', '/api/me/passkey/bat-dau');
  let cred;
  try {
    cred = await navigator.credentials.create({publicKey: {challenge: unb64u(o.challenge), rp: {id: o.rpId, name: 'Hồ sơ khách'},
      user: {id: unb64u(o.user.id), name: o.user.name, displayName: o.user.displayName},
      pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}],
      authenticatorSelection: {userVerification: 'required', residentKey: 'preferred'}, attestation: 'none', timeout: 120000,
      excludeCredentials: o.exclude.map(id => ({type: 'public-key', id: unb64u(id)}))}});
  } catch (e) { throw new Error(e.name === 'InvalidStateError' ? 'Thiết bị này đã thêm rồi' : 'Đã huỷ hoặc thiết bị không cho phép'); }
  const ten = prompt('Đặt tên thiết bị này (để sau này nhận ra)', tenThietBi()) || tenThietBi();
  await api('POST', '/api/me/passkey/xac-nhan', {clientDataJSON: b64u(cred.response.clientDataJSON), attestationObject: b64u(cred.response.attestationObject), ten});
}
async function kyPasskey(pk) {
  const cred = await navigator.credentials.get({publicKey: {challenge: unb64u(pk.challenge), rpId: pk.rpId, userVerification: 'required', timeout: 120000,
    allowCredentials: pk.ids.map(id => ({type: 'public-key', id: unb64u(id)}))}});
  return {id: b64u(cred.rawId), clientDataJSON: b64u(cred.response.clientDataJSON), authenticatorData: b64u(cred.response.authenticatorData), signature: b64u(cred.response.signature)};
}
// Thẻ quản lý Face ID trong phần Mật khẩu / Cài đặt
function khungPasskey() {
  const ds = h('div', {});
  const ve = async () => {
    const r = await api('GET', '/api/me/passkey');
    ds.replaceChildren(r.ds.length ? null : h('p', {class: 'sub', text: 'Chưa thêm thiết bị nào.'}),
      ...r.ds.map(x => h('div', {class: 'row'}, h('span', {text: `${x.ten || 'Thiết bị'} · thêm ${gio(x.tao_luc)}${x.dung_luc ? ' · dùng ' + gio(x.dung_luc) : ''}`}),
        nutGui('Xoá', async () => { if (!confirm('Xoá thiết bị này?')) return; await api('POST', '/api/me/passkey/xoa', {id: x.id}); await ve(); }, true))));
  };
  ve().catch(e => ds.replaceChildren(loi(e.message)));
  return card(h('h2', {text: 'Đăng nhập bằng Face ID / vân tay'}),
    h('p', {class: 'sub', text: 'Thêm máy này để lần sau đăng nhập chỉ cần mật khẩu rồi chạm Face ID / vân tay, không phải gõ mã OTP.'}),
    ds, coPasskey() ? nutGui('Thêm máy này', async () => { await themPasskey(); await ve(); alert('Đã thêm. Lần sau đăng nhập trên máy này dùng Face ID / vân tay.'); })
      : h('p', {class: 'muted', text: 'Trình duyệt này không hỗ trợ.'}));
}

// ---------- đăng nhập ----------
function manDangNhap() {
  let canOtp = false, canMa = false, daDX = null, pkCho = null;
  const oOtp = truong('Mã OTP 6 số (ứng dụng xác thực)', nhap('otp', {inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code'}));
  oOtp.classList.add('hidden');
  const oMa = truong('Mã đăng nhập do chủ cấp (8 số)', nhap('ma_cap', {inputmode: 'numeric', maxlength: 9, autocomplete: 'off'}),
    'Máy này chưa được duyệt. Xin chủ bấm "Cấp mã đăng nhập" rồi nhập mã ở đây. Chỉ cần làm một lần cho mỗi máy.');
  oMa.classList.add('hidden');
  const f = h('form', {},
    h('h2', {text: 'Đăng nhập'}),
    truong('Tên đăng nhập', nhap('username', {required: true, autocapitalize: 'off', autocomplete: 'username'})),
    truong('Mật khẩu', nhap('pw', {type: 'password', required: true, autocomplete: 'current-password'})), oMa, oOtp);
  const go = () => chay(f, async () => {
    const username = giaTri(f, 'username').toLowerCase(), pw = f.elements.pw.value;
    if (!daDX || daDX.key !== username + '\n' + pw) {
      const {csalt} = await api('POST', '/api/auth/salt', {username});
      daDX = {key: username + '\n' + pw, ...(await C.dauXuatMatKhau(pw, csalt))};
    }
    const otp = canOtp ? giaTri(f, 'otp') : '';
    const ma_cap = canMa ? giaTri(f, 'ma_cap').replace(/\D/g, '') : '';
    const r = await api('POST', '/api/auth/login', {username, auth: daDX.auth, otp: otp || undefined, ma_cap: ma_cap || undefined});
    if (r.can_ma_cap) { canMa = true; oMa.classList.remove('hidden'); f.elements.ma_cap.focus(); }
    if (r.can_otp || r.passkey || r.can_ma_cap) {
      pkCho = r.passkey;
      if (r.can_otp) { canOtp = true; oOtp.classList.remove('hidden'); }
      if (pkCho && coPasskey()) { nutPk.classList.remove('hidden'); try { await dangNhapPk(); return; } catch {} }
      if (r.can_otp && !r.can_ma_cap) f.elements.otp.focus();
      return;
    }
    S.wrap = daDX.wrap; S.privChu = S.privLs = S.csK = null;
    khoiDong();
  });
  const dangNhapPk = async () => {
    const username = giaTri(f, 'username').toLowerCase();
    if (!pkCho) { const r = await api('POST', '/api/auth/login', {username, auth: daDX.auth}); pkCho = r.passkey; if (!pkCho) throw new Error('Tài khoản chưa có Face ID'); }
    let passkey;
    try { passkey = await kyPasskey(pkCho); } catch { pkCho = null; throw new Error('Chưa xác nhận Face ID / vân tay. Bấm nút Face ID để thử lại.'); }
    pkCho = null;
    await api('POST', '/api/auth/login', {username, auth: daDX.auth, passkey});
    S.wrap = daDX.wrap; S.privChu = S.privLs = S.csK = null;
    khoiDong();
  };
  const nutPk = nutGui('Xác nhận bằng Face ID / vân tay', () => chay(f, dangNhapPk));
  nutPk.classList.add('hidden');
  f.addEventListener('submit', e => { e.preventDefault(); go(); });
  f.append(nutPk, h('button', {class: 'btn', type: 'submit', text: 'Đăng nhập'}),
    h('button', {class: 'btn sec', type: 'button', text: 'Chủ quên mật khẩu (dùng mã khôi phục)', onclick: manKhoiPhuc}));
  man(card(f));
}
function manKhoiPhuc() {
  const f = h('form', {}, h('h2', {text: 'Khôi phục tài khoản chủ'}),
    truong('Mã khôi phục', nhap('kp', {required: true, autocapitalize: 'characters'})),
    truong('Mật khẩu mới', nhap('pw', {type: 'password', autocomplete: 'new-password'}), 'Ít nhất 12 ký tự'),
    truong('Nhập lại', nhap('pw2', {type: 'password', autocomplete: 'new-password'})));
  f.append(nutGui('Đặt lại mật khẩu chủ', () => chay(f, async () => {
    const pw = f.elements.pw.value;
    if (pw.length < 12) throw new Error('Mật khẩu chủ cần ít nhất 12 ký tự');
    if (pw !== f.elements.pw2.value) throw new Error('Hai lần nhập mật khẩu không khớp');
    const {kp_salt} = await api('GET', '/api/khoi-phuc/muoi');
    const dk = await C.dauXuatMatKhau(chuanKP(giaTri(f, 'kp')), kp_salt);
    const {chu_priv_boc_kp} = await api('POST', '/api/khoi-phuc/mo', {kp_auth: dk.auth});
    const priv = await C.moBocKhoa(chu_priv_boc_kp, dk.wrap);
    const csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt);
    await api('POST', '/api/khoi-phuc/dat', {kp_auth: dk.auth, csalt, auth: d.auth, chu_priv_boc: await C.bocKhoa(priv, d.wrap)});
    man(card(h('h2', {text: 'Đã đặt lại mật khẩu chủ'}), h('p', {class: 'sub', text: 'Đăng nhập lại bằng mật khẩu mới và mã OTP như cũ.'}),
      h('button', {class: 'btn', type: 'button', text: 'Đăng nhập', onclick: manDangNhap})));
  })), nutGui('Chỉ kiểm tra mã, không đổi gì', () => chay(f, async () => {
    const {kp_salt} = await api('GET', '/api/khoi-phuc/muoi');
    const dk = await C.dauXuatMatKhau(chuanKP(giaTri(f, 'kp')), kp_salt);
    const {chu_priv_boc_kp} = await api('POST', '/api/khoi-phuc/mo', {kp_auth: dk.auth});
    await C.moBocKhoa(chu_priv_boc_kp, dk.wrap);
    man(card(h('h2', {text: 'Mã khôi phục ĐÚNG'}), h('p', {class: 'sub', text: 'Mã này mở được khoá dữ liệu. Mật khẩu và OTP giữ nguyên, không có gì bị đổi.'}),
      h('button', {class: 'btn', type: 'button', text: 'Về màn đăng nhập', onclick: manDangNhap})));
  }), true), nutGui('Quay lại', async () => manDangNhap(), true));
  man(card(f));
}
function manMoKhoa() {
  const f = h('form', {}, h('h2', {text: 'Mở khoá dữ liệu'}),
    h('p', {class: 'sub', text: 'Khoá giải mã chỉ nằm trong bộ nhớ, tải lại trang hoặc rời máy 2 tiếng là phải nhập lại mật khẩu.'}),
    truong('Mật khẩu', nhap('pw', {type: 'password', autocomplete: 'current-password'})));
  const go = () => chay(f, async () => {
    const d = await C.dauXuatMatKhau(f.elements.pw.value, S.me.csalt);
    S.wrap = d.wrap;
    if (!(await moKhoaCaNhan(await api('GET', '/api/me/khoa')))) { S.wrap = null; throw new Error('Sai mật khẩu'); }
    khoiDong();
  });
  f.addEventListener('submit', e => { e.preventDefault(); go(); });
  f.append(h('button', {class: 'btn', type: 'submit', text: 'Mở khoá'}));
  man(card(f));
}

// ---------- đổi mật khẩu, bật OTP ----------
function manDoiMatKhau(batBuoc) {
  const f = h('form', {}, h('h2', {text: batBuoc ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu'}),
    batBuoc && h('p', {class: 'sub', text: 'Mật khẩu tạm do chủ cấp phải đổi trước khi dùng.'}),
    truong(batBuoc ? 'Mật khẩu tạm' : 'Mật khẩu hiện tại', nhap('cu', {type: 'password', autocomplete: 'current-password'})),
    truong('Mật khẩu mới', nhap('pw', {type: 'password', autocomplete: 'new-password'}), ['chu', 'quanly'].includes(S.me.role) ? 'Ít nhất 12 ký tự' : 'Ít nhất 8 ký tự'),
    truong('Nhập lại mật khẩu mới', nhap('pw2', {type: 'password', autocomplete: 'new-password'})));
  f.append(nutGui('Lưu mật khẩu mới', () => chay(f, async () => {
    const pw = f.elements.pw.value, min = ['chu', 'quanly'].includes(S.me.role) ? 12 : 8;
    if (pw.length < min) throw new Error(`Mật khẩu mới cần ít nhất ${min} ký tự`);
    if (pw !== f.elements.pw2.value) throw new Error('Hai lần nhập không khớp');
    const cu = await C.dauXuatMatKhau(f.elements.cu.value, S.me.csalt);
    const csalt = C.taoCsalt(), moi = await C.dauXuatMatKhau(pw, csalt);
    const body = {auth_cu: cu.auth, csalt, auth: moi.auth};
    if (['cskh', 'ketoan', 'hcns'].includes(S.me.role)) {
      const k = await api('GET', '/api/me/khoa');
      try { body.boc = await bocChuoi(await moChuoi(k.boc, cu.wrap), moi.wrap); } catch { throw new Error('Mật khẩu hiện tại không đúng'); }
    } else if (['chu', 'bacsi', 'quanly'].includes(S.me.role)) {
      const k = await api('GET', '/api/me/khoa');
      let priv;
      try { priv = await C.moBocKhoa(S.me.role === 'chu' ? k.chu_priv_boc : k.boc, cu.wrap); } catch { throw new Error('Mật khẩu hiện tại không đúng'); }
      body[S.me.role === 'chu' ? 'chu_priv_boc' : 'boc'] = await C.bocKhoa(priv, moi.wrap);
    }
    await api('POST', '/api/me/doi-mat-khau', body);
    S.wrap = moi.wrap;
    if (batBuoc) { S.privChu = S.privLs = S.csK = null; return khoiDong(); }
    f.replaceChildren(h('div', {class: 'ok-box', text: 'Đã đổi mật khẩu.'}));
  })));
  return batBuoc ? man(card(f)) : card(f);
}
async function manBatOtp() {
  const pkThe = coPasskey() ? card(h('h2', {text: 'Bật đăng nhập 2 lớp'}),
    h('p', {class: 'sub', text: 'Cách dễ nhất: dùng Face ID / vân tay của máy này. Lần sau đăng nhập chỉ cần mật khẩu rồi chạm Face ID.'}),
    nutGui('Dùng Face ID / vân tay (khuyên dùng)', async () => { await themPasskey(); khoiDong(); })) : null;
  if (pkThe) { man(pkThe, card(h('p', {class: 'sub', text: 'Hoặc dùng ứng dụng mã OTP (Google Authenticator):'}),
    nutGui('Dùng mã OTP thay thế', () => manBatOtpMa(), true))); return; }
  return manBatOtpMa();
}
async function manBatOtpMa() {
  const r = await api('POST', '/api/me/totp/bat-dau');
  const f = h('form', {}, h('h2', {text: 'Bật xác thực 2 lớp (OTP)'}),
    h('p', {class: 'sub', text: 'Tài khoản chủ, quản lý và bác sĩ bắt buộc có lớp 2. Cài Google Authenticator hoặc Microsoft Authenticator trên điện thoại, chọn Thêm mã, Nhập khoá thiết lập, đặt tên HoSoKhach rồi dán khoá dưới đây (loại: theo thời gian).'}),
    h('div', {class: 'code-sm', text: r.secret.match(/.{1,4}/g).join(' ')}),
    h('a', {href: r.uri, text: 'Hoặc bấm vào đây nếu đang mở trên chính điện thoại có ứng dụng xác thực'}),
    truong('Nhập mã 6 số ứng dụng đang hiện', nhap('otp', {inputmode: 'numeric', maxlength: 6, autocomplete: 'one-time-code'})));
  f.append(nutGui('Xác nhận', () => chay(f, async () => {
    await api('POST', '/api/me/totp/xac-nhan', {otp: giaTri(f, 'otp')});
    khoiDong();
  })));
  man(card(f));
}

// ---------- khung có thẻ ----------
const ICON_TAB = {'Khách hẹn': '📌', 'Thông báo': '📢', 'Tra cứu': '🔎', 'Chờ ghép': '🧩', 'Nạp dữ liệu': '📥', 'Theo ngày': '📅', 'Ngày': '📅', 'Số tổng': '📊', 'Chấm ghi âm': '🎙️', 'Bàn giao': '🤝',
  'Kho': '📦', 'Đề xuất': '📝', 'Công việc': '📋', 'Phiếu kho': '🧾', 'Thu chi': '💰', 'Cài đặt': '⚙️', 'Báo cáo': '📊', 'Dịch vụ': '💉', 'Ghi hồ sơ': '📝', 'Khách đến': '🚶', 'Lịch hẹn': '🗓️', 'Mã KH': '🏷️',
  'Mật khẩu': '🔑', 'Nhà cung cấp': '🚚', 'Bảo hành': '🛠️', 'Hướng dẫn': '📘', 'Nhân sự': '👥', 'HCNS': '🗂️', 'Hành chính': '🏢', 'Tài khoản': '🔐', 'Nhắc việc': '⏰', 'Cảnh báo': '🚨', 'Nhật ký': '📜', 'Số tiền': '💵', 'Thu tiền': '💳', 'Tiền khách của tôi': '💵', 'Người dùng': '👤'};
function khungThe(tabs) {
  if (S.me?.form) { const i = tabs.findIndex(t => t[0] === 'Đề xuất'); if (i > 0) tabs = [tabs[i], ...tabs.slice(0, i), ...tabs.slice(i + 1)];
    const tieu = S.me.tp_kho ? 'Trưởng phòng HCNS' : S.me.role === 'hcns' ? 'Phòng HCNS' : 'Kho'; document.title = tieu;
    const h1 = document.querySelector('header h1'); if (h1) h1.textContent = tieu; $ai.replaceChildren(h('span', {text: S.me.ten_hien || ''})); }
  let hien = sessionStorage.getItem('dx_mo') && ['chu', 'quanly'].includes(S.me?.role) ? Math.max(0, tabs.findIndex(t => t[0] === 'Đề xuất')) : 0;
  const chon = i => { hien = i; document.querySelector('.menu-phu')?.remove(); if (S.me?.role !== 'ketoan') document.body.classList.remove('rong'); ve(); scrollTo(0, 0); };
  const o = (t, i) => h('button', {type: 'button', class: i === hien ? 'on' : '', onclick: () => chon(i)},
    h('span', {class: 'ic', text: ICON_TAB[t[0]] || '•'}), h('span', {class: 'nh', text: t[0]}));
  const moTatCa = () => {
    const nen = h('div', {class: 'menu-phu', onclick: e => { if (e.target === nen) nen.remove(); }},
      h('div', {class: 'menu-bang'}, h('div', {class: 'menu-dau'}, h('b', {text: 'Tất cả mục'}), h('button', {type: 'button', class: 'menu-dong', text: '✕', onclick: () => nen.remove()})),
        h('div', {class: 'menu-luoi'}, tabs.map(o))));
    document.body.append(nen);
  };
  const ve = () => {
    $nav.replaceChildren(...tabs.map(o), tabs.length > 4 ? h('button', {type: 'button', class: 'tat-ca', onclick: moTatCa}, h('span', {class: 'ic', text: '☰'}), h('span', {class: 'nh', text: 'Tất cả'})) : '');
    if (hien === 0) $nav.scrollLeft = 0; else $nav.querySelector('.on')?.scrollIntoView({inline: 'center', block: 'nearest'});
    const nd = tabs[hien][1]();
    if (nd instanceof Promise) { man(card('Đang tải...')); nd.then(x => x && man(...[x].flat())).catch(e => man(card(loi(e.message)))); }
    else man(...[nd].flat());
  };
  ve();
}

// ---------- form gửi phiếu (dùng chung) ----------
function oMaKH(f) {
  const el = nhap('ma_kh', {required: true, inputmode: 'numeric', placeholder: 'vd 46550', autocapitalize: 'characters'});
  const box = h('div', {class: 'crm hidden'});
  let hen;
  el.addEventListener('input', () => {
    clearTimeout(hen); box.classList.add('hidden'); f._crm = null;
    const ma = chuanMa(el.value);
    if (ma.length < 3) return;
    hen = setTimeout(async () => {
      try {
        const r = await api('GET', '/api/khach/' + encodeURIComponent(ma));
        if (chuanMa(el.value) !== ma) return;
        f._crm = r.co ? r : null;
        box.className = 'crm' + (r.co ? '' : ' bad');
        box.textContent = r.co ? `Mã ${r.ma_kh}: tele ${r.tele || '?'}, dịch vụ ${r.dich_vu || '?'}` :
          `Mã ${ma} chưa có trong bảng CRM (Javis cập nhật mỗi sáng). Kiểm lại mã trên CRM; đúng rồi thì vẫn gửi được.`;
        f.querySelector('[data-dv]')?.classList.toggle('hidden', !!r.co);
      } catch {}
    }, 400);
  });
  return h('div', {}, truong('Mã khách hàng (theo CRM)', el), box);
}
function oSua() {
  const cb = h('input', {type: 'checkbox', name: 'co_sua'});
  const vung = h('div', {class: 'hidden'},
    truong('Mã phiếu cần sửa', nhap('sua_ma_phieu', {autocapitalize: 'characters'}), 'Mã hiện ra lúc gửi phiếu cũ. Phiếu mới thay hẳn phiếu cũ. Chỉ sửa được phiếu gửi trong hôm nay, ngày cũ thì báo chủ.'),
    truong('Lý do sửa', nhap('ly_do_sua')));
  cb.addEventListener('change', () => vung.classList.toggle('hidden', !cb.checked));
  return h('div', {}, h('label', {class: 'check'}, cb, 'Đây là phiếu SỬA cho phiếu đã gửi'), vung);
}
async function demHomNay() {
  try { return h('div', {class: 'count', text: `Hôm nay bạn đã gửi ${(await api('GET', '/api/me/dem')).hom_nay} phiếu.`}); } catch { return null; }
}
// cfg: {loai, tieuDe, moTa, truong(f) => [...], du_lieu(f) => {noi_dung, tong, sdt, ls?}, anh?}
async function formPhieu(cfg) {
  const f = h('form', {});
  f._anh = [];
  const thumbs = h('div', {class: 'thumbs'});
  const oAnh = cfg.anh && h('input', {type: 'file', accept: 'image/*', multiple: true, class: 'hidden'});
  const oChup = cfg.anh && h('input', {type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden'});
  const nhanAnh = async inp => {
    for (const file of inp.files) {
      if (f._anh.length >= 8) break;
      try { const src = await nenAnh(file); f._anh.push(src); thumbs.append(h('img', {src, alt: ''})); } catch (e) { hopLoi(f).textContent = 'Không đọc được ảnh: ' + e.message; }
    }
    inp.value = '';
  };
  if (oAnh) { oAnh.addEventListener('change', () => nhanAnh(oAnh)); oChup.addEventListener('change', () => nhanAnh(oChup)); }
  f.append(h('h2', {text: cfg.tieuDe}), h('p', {class: 'sub', text: cfg.moTa}), oMaKH(f), ...cfg.truong(f),
    oAnh ? h('div', {}, h('label', {text: 'Ảnh trước / sau (tối đa 8, nén trên máy rồi mới gửi)'}), h('div', {class: 'actions'},
      h('button', {class: 'btn sec small', type: 'button', text: 'Chụp ảnh', onclick: () => oChup.click()}),
      h('button', {class: 'btn sec small', type: 'button', text: 'Chọn ảnh có sẵn', onclick: () => oAnh.click()}), oAnh, oChup)) : null,
    thumbs, oSua());
  f.append(nutGui('Mã hoá và gửi', () => chay(f, async () => {
    const ma_kh = chuanMa(giaTri(f, 'ma_kh'));
    if (!/^[A-Z0-9_-]{2,20}$/.test(ma_kh)) throw new Error('Mã khách hàng chưa đúng');
    for (const el of f.querySelectorAll('[required]')) if (!el.value.trim() && !el.closest('.hidden')) throw new Error('Còn thiếu: ' + (el.closest('div')?.querySelector('label')?.textContent || el.name));
    const d = cfg.du_lieu(f);
    const sua = f.elements.co_sua.checked ? chuanMa(giaTri(f, 'sua_ma_phieu')) : null;
    if (f.elements.co_sua.checked && !sua) throw new Error('Nhập mã phiếu cần sửa');
    const nd = {ma_kh, ...d.noi_dung, gui_luc: new Date().toISOString(), nguoi_gui: S.me.ten_hien || S.me.username};
    if (sua) { nd.sua_ma_phieu = sua; nd.ly_do_sua = giaTri(f, 'ly_do_sua'); }
    const nhan = cfg.loai === 'dieu_tri' ? S.pubs : {chu: S.pubs.chu};
    const body = {loai: cfg.loai, ma_kh, sdt: d.sdt || undefined, tong: d.tong || {}, sua_ma_phieu: sua || undefined,
      env: await C.niemPhong(nd, nhan), anh: await Promise.all(f._anh.map(src => C.niemPhong({src}, nhan)))};
    if (d.ls) body.env_ls = await C.niemPhong({ma_kh, ...d.ls}, S.pubs);
    const r = await api('POST', '/api/phieu', body);
    f._anh = []; f.reset();
    man(card(h('div', {class: 'ok'}, h('h2', {text: 'Đã gửi'}),
      h('p', {class: 'sub', text: 'Nội dung đã được mã hoá, máy này không còn giữ gì. Ghi lại mã phiếu nếu sau này cần sửa:'}),
      h('div', {class: 'code', text: r.ma_phieu}),
      h('button', {class: 'btn', type: 'button', text: 'Phiếu mới', onclick: async () => man(await demHomNay() || '', ...[await formPhieu(cfg)])}))));
  })));
  return card(f);
}
async function nenAnh(file) {
  const bmp = await createImageBitmap(file);
  const tl = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * tl); cv.height = Math.round(bmp.height * tl);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close?.();
  return cv.toDataURL('image/jpeg', 0.8);
}
const dvChon = f => h('div', {'data-dv': ''}, truong('Dịch vụ (khi mã chưa có trong CRM)', chon('dich_vu', DICH_VU)));
const dvGiaTri = f => f._crm?.dich_vu || giaTri(f, 'dich_vu') || null;

// ---------- vai trò ----------
const PHIEU = {
  tele: {loai: 'lich_hen', tieuDe: 'Lịch hẹn', moTa: 'Tele lên lịch cho khách. Gửi xong màn hình trống, không xem lại được.',
    truong: f => [h('div', {class: 'row'}, h('div', {}, truong('Ngày hẹn', nhap('ngay_hen', {type: 'date', required: true, min: homNay()}))),
      h('div', {}, truong('Giờ', nhap('gio', {type: 'time'})))), dvChon(f),
      truong('SĐT khách (không bắt buộc, được mã hoá)', nhap('sdt', {type: 'tel', inputmode: 'tel'})),
      truong('Ghi chú (nhu cầu, giá đã báo...)', h('textarea', {name: 'ghi_chu'}))],
    du_lieu: f => ({sdt: giaTri(f, 'sdt'), tong: {ngay_hen: giaTri(f, 'ngay_hen'), dich_vu: dvGiaTri(f)},
      noi_dung: {ngay_hen: giaTri(f, 'ngay_hen'), gio: giaTri(f, 'gio'), dich_vu: dvGiaTri(f), sdt: giaTri(f, 'sdt'), ghi_chu: giaTri(f, 'ghi_chu')}})},
  letan: {loai: 'khach_den', tieuDe: 'Khách đến', moTa: 'Lễ tân điền thông tin khi khách tới. Bác sĩ chỉ thấy họ tên, năm sinh, giới tính, dị ứng; không thấy SĐT, địa chỉ.',
    truong: f => [truong('Họ tên', nhap('ho_ten', {required: true})),
      h('div', {class: 'row'}, h('div', {}, truong('SĐT', nhap('sdt', {type: 'tel', inputmode: 'tel', required: true}))),
        h('div', {}, truong('Năm sinh', nhap('nam_sinh', {inputmode: 'numeric', maxlength: 4})))),
      h('div', {class: 'row'}, h('div', {}, truong('Giới tính', chon('gioi_tinh', ['Nam', 'Nữ', 'Khác']))),
        h('div', {}, truong('CCCD (nếu có)', nhap('cccd', {inputmode: 'numeric'})))),
      truong('Địa chỉ', nhap('dia_chi')), dvChon(f),
      truong('Tiền sử, dị ứng (bác sĩ xem được)', h('textarea', {name: 'di_ung'})),
      truong('Ghi chú', h('textarea', {name: 'ghi_chu'}))],
    du_lieu: f => {
      const g = n => giaTri(f, n);
      return {sdt: g('sdt'), tong: {dich_vu: dvGiaTri(f)},
        noi_dung: {ho_ten: g('ho_ten'), sdt: g('sdt'), nam_sinh: g('nam_sinh'), gioi_tinh: g('gioi_tinh'), cccd: g('cccd'), dia_chi: g('dia_chi'), dich_vu: dvGiaTri(f), di_ung: g('di_ung'), ghi_chu: g('ghi_chu')},
        ls: {ho_ten: g('ho_ten'), nam_sinh: g('nam_sinh'), gioi_tinh: g('gioi_tinh'), di_ung: g('di_ung')}};
    }},
  ketoan: {loai: 'thu_tien', tieuDe: 'Thu tiền', moTa: 'Kế toán ghi khoản thu. Số tiền vào báo cáo tổng (không kèm mã khách), chi tiết được mã hoá.',
    truong: f => [truong('Số tiền (đồng)', oTien('so_tien')),
      truong('Hình thức', chon('hinh_thuc', ['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ', 'Trả góp'], {required: true})), dvChon(f),
      truong('Nội dung thu (thủ thuật, gói...)', nhap('noi_dung')), truong('Số hoá đơn / chứng từ', nhap('so_hd')),
      truong('Ghi chú', h('textarea', {name: 'ghi_chu'}))],
    du_lieu: f => {
      const so = Number(giaTri(f, 'so_tien').replace(/\D/g, ''));
      if (!so) throw new Error('Nhập số tiền');
      return {tong: {so_tien: so, dich_vu: dvGiaTri(f)},
        noi_dung: {so_tien: so, hinh_thuc: giaTri(f, 'hinh_thuc'), dich_vu: dvGiaTri(f), noi_dung: giaTri(f, 'noi_dung'), so_hd: giaTri(f, 'so_hd'), ghi_chu: giaTri(f, 'ghi_chu')}};
    }},
  bacsi: {loai: 'dieu_tri', tieuDe: 'Hồ sơ điều trị', moTa: 'Bác sĩ ghi khám, thủ thuật, ảnh. Chỉ chủ và bác sĩ (tra theo mã KH) đọc được.', anh: true,
    truong: f => [truong('Chẩn đoán', h('textarea', {name: 'chan_doan', required: true})),
      truong('Thủ thuật / phương pháp', h('textarea', {name: 'thu_thuat'})),
      truong('Đơn thuốc', h('textarea', {name: 'don_thuoc'})),
      truong('Hẹn tái khám', nhap('tai_kham', {type: 'date'})), dvChon(f),
      truong('Ghi chú', h('textarea', {name: 'ghi_chu'}))],
    du_lieu: f => {
      const g = n => giaTri(f, n);
      return {tong: {dich_vu: dvGiaTri(f)}, noi_dung: {chan_doan: g('chan_doan'), thu_thuat: g('thu_thuat'), don_thuoc: g('don_thuoc'), tai_kham: g('tai_kham'), dich_vu: dvGiaTri(f), ghi_chu: g('ghi_chu')}};
    }},
};
const manNhanVien = role => async () => [await demHomNay() || '', await formPhieu(PHIEU[role])];
function manTele() {
  khungThe([['Tiền khách của tôi', manTienTele], S.me.tele_lich_hen ? ['Lịch hẹn', manNhanVien('tele')] : null, ['Hướng dẫn', () => HD.ve(h, 'tele')]].filter(Boolean));
}
function manTienTele() {
  const kq = h('div', {});
  const f = h('form', {}, h('h2', {text: 'Tiền khách của tôi'}),
    h('p', {class: 'sub', text: `Các khoản kế toán đã thu của khách do ${S.me.tele_crm || 'bạn'} nhận trên CRM. Chỉ có mã KH và số tiền.`}), oKhoang());
  const xem = () => chay(f, async () => {
    const r = await api('GET', `/api/tele/tien?tu=${giaTri(f, 'tu')}&den=${giaTri(f, 'den')}`);
    kq.replaceChildren(h('div', {class: 'tot'}, h('div', {}, h('span', {class: 'muted', text: 'Tổng thu'}), h('b', {text: tien(r.tong) + ' đ'})),
      h('div', {}, h('span', {class: 'muted', text: 'Số khách'}), h('b', {text: String(r.so_khach)}))),
      r.rows.length ? bang([['Ngày', d => d.ngay], ['Mã KH', d => d.ma_kh], ['Dịch vụ', d => d.dich_vu || ''], ['Số tiền', d => d.so_tien]], r.rows)
        : h('p', {class: 'sub', text: 'Chưa có khoản thu nào trong khoảng này.'}));
  });
  f.append(nutGui('Xem', xem));
  setTimeout(xem, 0);
  return [card(f), card(kq)];
}
function manLeTan() { khungThe([['Khách đến', manNhanVien('letan')], ['Phiếu kho', manPhieuKho], ['Hướng dẫn', () => HD.ve(h, ['letan', 'bg_letan', 'dx'])]]); }
function manKeToan() { document.body.classList.add('rong'); khungThe([['Đối chiếu', manDoiChieu], ['Công nợ', manCongNo], ...(Date.now() < Date.parse('2027-01-01T00:00:00+07:00') ? [['Tính lương', () => taoKeToan(KT_U()).manLuong()]] : []), ['Hướng dẫn', () => HD.ve(h, 'ketoan')], ['Mật khẩu', () => manDoiMatKhau(false)]]); }
// ---------- Kế toán: danh sách khách còn nợ / đã ghi tiền nhưng chưa có bill ----------
const KT_U = () => ({h, card, loi, nutGui, truong, nhap, chuanMa, khongDauVN, gioPhut, kid: S.kt?.kid,
  doiKhoa: 'Nhờ chủ vào tab Người dùng bấm Đặt lại mật khẩu cho tài khoản này để cấp khoá mới.',
  get: duoi => api('GET', '/api/kt' + duoi), post: (duoi, b) => api('POST', '/api/kt' + duoi, b),
  giai: async e => { if (!e || !S.kt || e.kid !== S.kt.kid) return null; try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, S.kt.K, C.unb64(e.ct)))); } catch { return null; } },
  moBill: env => C.moNiemPhong(env, 'kt', S.kt.priv)});
const manCongNo = () => taoKeToan(KT_U()).manCongNo();
const manDoiChieu = () => taoKeToan(KT_U()).manDoiChieu();
function manBacSi() { khungThe([['Ghi hồ sơ', manNhanVien('bacsi')], ['Tra cứu', manTraCuu], ['Phiếu kho', manPhieuKho], ['Hướng dẫn', () => HD.ve(h, 'bacsi')], ['Mật khẩu', () => manDoiMatKhau(false)]]); }

// ---------- hiển thị phiếu đã giải mã ----------
const NHAN = {ma_kh: 'Mã KH', ho_ten: 'Họ tên', sdt: 'SĐT', nam_sinh: 'Năm sinh', gioi_tinh: 'Giới tính', cccd: 'CCCD', dia_chi: 'Địa chỉ',
  dich_vu: 'Dịch vụ', di_ung: 'Tiền sử, dị ứng', ghi_chu: 'Ghi chú', ngay_hen: 'Ngày hẹn', gio: 'Giờ', so_tien: 'Số tiền', hinh_thuc: 'Hình thức',
  noi_dung: 'Nội dung', so_hd: 'Số HĐ', chan_doan: 'Chẩn đoán', thu_thuat: 'Thủ thuật', don_thuoc: 'Đơn thuốc', tai_kham: 'Tái khám',
  ly_do_sua: 'Lý do sửa', sua_ma_phieu: 'Sửa phiếu', chu_thich: 'Chú thích', nguoi_gui_tg: 'Người gửi', ghep: 'Ghép', coc: 'Cọc', xn_gdvc: 'XN + GĐVC', nguon: 'Nguồn', trang_thai: 'Trạng thái', tele: 'Tele'};
const TIEN_K = new Set(['so_tien', 'coc', 'xn_gdvc']);
function oPhieu(p, nd, tenKhoa, priv) {
  const dong = Array.isArray(nd.truong) ? nd.truong.map(([k, v]) => h('div', {style: 'white-space:pre-line'}, h('span', {class: 'muted', text: k + ': '}), String(v))) : Object.entries(nd).filter(([k, v]) => v !== '' && v != null && NHAN[k] && k !== 'ma_kh' && !(TIEN_K.has(k) && k !== 'so_tien' && !Number(v)))
    .map(([k, v]) => h('div', {class: k === 'chu_thich' ? 'nd' : ''}, h('span', {class: 'muted', text: NHAN[k] + ': '}), TIEN_K.has(k) ? tien(v) + ' đ' : String(v)));
  const anh = h('div', {class: 'imgs'});
  const nutAnh = p.anh?.length ? h('button', {class: 'btn sec small', type: 'button', text: `Xem ${p.anh.length} ảnh, ghi âm, video`, onclick: async ev => {
    ev.target.remove();
    await moAnh(p.anh, anh, tenKhoa, priv);
  }}) : null;
  return h('div', {class: `ev ${LOP_LOAI[p.loai] || ''}${p.thay_boi ? ' sua' : ''}`},
    h('b', {text: `${nhanNgay(lucSK(p, nd))} ${gioPhut(lucSK(p, nd))} · ${TEN_LOAI[p.loai] || p.loai}${p.loai === 'ban_giao' ? ` · ${({dv: 'Tư vấn', le_tan: 'Lễ tân', dd: 'Điều dưỡng', da_thu: 'Xác nhận thu', xuat_sp: 'Xuất sản phẩm', hoan_yc: 'Phiếu hoàn tiền', hoan_chi: 'Đã hoàn tiền'})[nd.buoc] || (nd.buoc === 'phieu_ky' ? 'Ảnh phiếu khách ký' + (TEN_VAI[nd.vai] ? ' · ' + TEN_VAI[nd.vai] : '') : 'Tele')} ${nd.nguoi_gui || ''}` : p.ten_hien || p.username ? ' · ' + (p.ten_hien || p.username) : nd.nguoi_gui ? ' · ' + nd.nguoi_gui : ''}${p.ma_phieu ? ' · ' + p.ma_phieu : ''}`}),
    dong, oLichSuSua(nd), nutAnh, anh);
}
// phiếu bàn giao đã sửa: phần trên là bản cuối, bấm mở xem từng lần sửa đổi ô nào từ gì sang gì
function oLichSuSua(nd) {
  const ls = Array.isArray(nd?.lich_su_sua) ? nd.lich_su_sua : [];
  if (!ls.length) return null;
  const cuoi = ls[ls.length - 1];
  return h('details', {class: 'ls-sua'}, h('summary', {}, h('b', {text: `Đã sửa ${ls.length} lần`}), ` · lần cuối ${nhanNgay(cuoi.luc)} ${gioPhut(cuoi.luc)} bởi ${cuoi.nguoi || '?'} (bấm xem lịch sử sửa)`),
    ls.map((x, i) => h('div', {class: 'ls-lan'}, h('div', {class: 'muted', text: `Lần ${i + 1} · ${nhanNgay(x.luc)} ${gioPhut(x.luc)} · ${x.nguoi || '?'}`}),
      (x.doi || []).map(([n, cu, moi]) => h('div', {}, h('span', {class: 'muted', text: n + ': '}), h('s', {text: cu || '(trống)'}), ' → ', h('b', {text: moi || '(xoá trống)'}))),
      x.them_tep ? h('div', {class: 'muted', text: `Gửi thêm ${x.them_tep} ảnh / bill`}) : null)));
}

function manTraCuu() {
  const kq = h('div', {});
  const f = h('form', {}, h('h2', {text: 'Tra hồ sơ theo mã khách'}),
    h('p', {class: 'sub', text: `Mỗi lần tra được ghi lại và báo chủ. Tối đa ${S.me.tra_gioi_han} khách mỗi ngày. Không tra được theo tên hay SĐT.`}),
    truong('Mã khách hàng', nhap('ma', {inputmode: 'numeric', required: true})));
  const go = () => chay(f, async () => {
    kq.replaceChildren();
    const r = await api('GET', '/api/tra/' + encodeURIComponent(chuanMa(giaTri(f, 'ma'))));
    if (!r.phieu.length) return kq.append(card(h('p', {class: 'sub', text: `Mã ${r.ma_kh} chưa có hồ sơ khám nào.`})));
    const ds = await Promise.all(r.phieu.map(async p => [p, await C.moNiemPhong(p.env, 'lamsang', S.privLs)]));
    const ten = ds.find(([, nd]) => nd.ho_ten)?.[1];
    kq.append(card(h('div', {class: 'kh'}, h('h3', {text: `Mã ${r.ma_kh}${ten ? ' · ' + ten.ho_ten : ''}${ten?.nam_sinh ? ' · ' + ten.nam_sinh : ''}`}),
      ds.map(([p, nd]) => oPhieu(p, nd, 'lamsang', S.privLs)))));
  });
  f.addEventListener('submit', e => { e.preventDefault(); go(); });
  f.append(h('button', {class: 'btn', type: 'submit', text: 'Tra cứu'}));
  return [card(f), kq];
}

// ---------- CHỦ ----------
function manQuanLy() {
  khungThe([['Tra cứu', manTraKhach], ['Khách hẹn', manHenGhiAm], ['Báo cáo', manBaoCao], ['Chấm ghi âm', manChamGhiAm], ['Thu chi', manThuChi], ['Đề xuất', manDeXuat], ['Bàn giao', manBanGiao], ['Kho', () => manKho()], ['Nhà cung cấp', () => manKho('ncc')], ['Bảo hành', () => manKho('bh_tb')], ['Nhân sự', manNs], ['Hành chính', manHc], ['Thông báo', manThongBao], ['Nhắc việc', manNhac], ['Hướng dẫn', () => HD.ve(h, HD.TAT_CA())], ['Mật khẩu', () => manDoiMatKhau(false)]]);
}
function manChu() {
  khungThe([['Tra cứu', manTraKhach], ['Khách hẹn', manHenGhiAm], ['Chờ ghép', manChoGhep], ['Nạp dữ liệu', manNapDuLieu], ['Theo ngày', manHoSo], ['Báo cáo', manBaoCao], ['Số tổng', manSoTong], ['Chấm ghi âm', manChamGhiAm], ['Thu chi', manThuChi], ['Đề xuất', manDeXuat], ['Bàn giao', manBanGiao], ['Kho', () => manKho()], ['Nhà cung cấp', () => manKho('ncc')], ['Bảo hành', () => manKho('bh_tb')], ['Nhân sự', manNs], ['Hành chính', manHc], ['Thông báo', manThongBao], ['Nhắc việc', manNhac], ['Cảnh báo', manCanhBao], ['Nhật ký', manNhatKy], ['Tài khoản', manNhanSu], ['Cài đặt', manCaiDatChu], ['Hướng dẫn', () => HD.ve(h, HD.TAT_CA())]]);
}
function oKhoang(tu = dauThang(), den = homNay()) {
  return h('div', {class: 'row'}, h('div', {}, truong('Từ ngày', nhap('tu', {type: 'date', value: tu}))), h('div', {}, truong('Đến ngày', nhap('den', {type: 'date', value: den}))));
}
function manHoSo() {
  const kq = h('div', {}), tim = nhap('tim', {placeholder: 'Lọc theo mã KH, tên, SĐT...', class: 'hidden'});
  let nhom = [], duLieu = [];
  const ve = () => {
    const q = tim.value.trim().toLowerCase();
    kq.replaceChildren(...nhom.filter(g => !q || g.timKiem.includes(q)).slice(0, 300).map(g =>
      h('div', {class: 'kh'}, h('h3', {text: `Mã ${g.ma}${g.ten ? ' · ' + g.ten : ''}${g.sdt ? ' · ' + g.sdt : ''}${g.tien ? ' · thu ' + tien(g.tien) + ' đ' : ''}`}),
        g.phieu.map(([p, nd]) => oPhieu(p, nd, 'chu', S.privChu)))));
  };
  tim.addEventListener('input', ve);
  const f = h('form', {}, h('h2', {text: 'Hồ sơ khách'}), h('p', {class: 'sub', text: 'Giải mã ngay trên máy này bằng khoá của chủ. Máy chủ không đọc được.'}), oKhoang());
  const csv = h('button', {class: 'btn sec hidden', type: 'button', text: 'Tải CSV (file KHÔNG mã hoá, cẩn thận)', onclick: () => taiCSV(duLieu, f)});
  f.append(nutGui('Tải và giải mã', () => chay(f, async () => {
    await napTenHien();
    const r = await api('GET', `/api/chu/phieu?tu=${giaTri(f, 'tu')}&den=${giaTri(f, 'den')}`);
    duLieu = await Promise.all(r.phieu.map(async p => { try { const nd = await C.moNiemPhong(p.env, 'chu', S.privChu); return [p, p.env_phu ? {...await C.moNiemPhong(p.env_phu, 'chu', S.privChu), ...nd} : nd]; } catch { return [p, {ma_kh: '?', ghi_chu: 'Không giải mã được'}]; } }));
    const m = new Map();
    for (const [p, nd] of duLieu) {
      const ma = chuanMa(nd.ma_kh), g = m.get(ma) || {ma, phieu: [], tien: 0, cuoi: 0};
      g.phieu.push([p, nd]); g.cuoi = Math.max(g.cuoi, p.luc);
      if (nd.ho_ten) g.ten = nd.ho_ten;
      if (nd.sdt) g.sdt = nd.sdt;
      if (p.loai === 'thu_tien' && !p.thay_boi) g.tien += Number(nd.so_tien) || 0;
      m.set(ma, g);
    }
    for (const g of m.values()) g.ten ||= TEN_HIEN.get(chuanMa(g.ma));
    nhom = [...m.values()].sort((a, b) => b.cuoi - a.cuoi);
    for (const g of nhom) g.timKiem = [g.ma, g.ten, g.sdt].join(' ').toLowerCase();
    tim.classList.remove('hidden'); the2.classList.remove('cho-kq'); csv.classList.toggle('hidden', !duLieu.length);
    ve();
    if (!nhom.length) kq.append(h('p', {class: 'sub', text: 'Không có phiếu nào trong khoảng này.'}));
    else kq.prepend(h('p', {class: 'muted', text: `${duLieu.length} phiếu, ${nhom.length} khách.`}));
  })), csv);
  const the2 = card(tim, kq); the2.classList.add('cho-kq'); return [card(f), the2];
}
function taiCSV(duLieu, f) {
  if (!confirm('File CSV chứa SĐT, tên khách ở dạng đọc được. Chỉ lưu trên máy của chủ và xoá sau khi dùng. Tiếp tục?')) return;
  const cot = ['ma_phieu', 'loai', 'luc', 'nguoi_gui', ...Object.keys(NHAN).filter(k => !['sua_ma_phieu'].includes(k)), 'thay_the_boi_phieu_khac'];
  const esc = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const dong = duLieu.map(([p, nd]) => cot.map(c => c === 'ma_phieu' ? p.ma_phieu : c === 'loai' ? TEN_LOAI[p.loai] : c === 'luc' ? gio(p.luc)
    : c === 'nguoi_gui' ? (p.ten_hien || p.username) : c === 'thay_the_boi_phieu_khac' ? (p.thay_boi ? 'có' : '') : nd[c]).map(esc).join(','));
  const blob = new Blob(['\ufeff' + [cot.map(c => NHAN[c] || c).join(','), ...dong].join('\n')], {type: 'text/csv'});
  const a = h('a', {href: URL.createObjectURL(blob), download: `ho-so-khach_${giaTri(f, 'tu')}_${giaTri(f, 'den')}.csv`});
  document.body.append(a); a.click(); a.remove();
}
function bang(cot, dong) {
  return h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, cot.map(c => h('th', {text: c[0]})))),
    h('tbody', {}, dong.map(d => h('tr', {}, cot.map(c => { const v = c[1](d); return h('td', {class: typeof v === 'number' ? 'n' : '', text: typeof v === 'number' ? tien(v) : v ?? ''}); }))))));
}
function manSoTong() {
  const kq = h('div', {});
  const f = h('form', {}, h('h2', {text: 'Số tổng'}), h('p', {class: 'sub', text: 'Phần này không có mã KH, tên, SĐT. Javis cũng chỉ đọc được đúng phần này.'}), oKhoang());
  f.append(nutGui('Xem', () => chay(f, async () => {
    const r = await api('GET', `/api/chu/tong?tu=${giaTri(f, 'tu')}&den=${giaTri(f, 'den')}`);
    const t = r.tong;
    kq.replaceChildren(h('div', {class: 'tot'}, [['Lịch hẹn', t.lich_hen], ['Khách đến', t.khach_den], ['Phiếu thu', t.thu_tien], ['Doanh thu', tien(t.doanh_thu) + ' đ'], ['Hồ sơ điều trị', t.dieu_tri]]
      .map(([a, b]) => h('div', {}, h('span', {class: 'muted', text: a}), h('b', {text: String(b)})))),
    bang([['Ngày', d => d.ngay], ['Tele', d => d.tele], ['Dịch vụ', d => d.dich_vu], ['Hẹn', d => d.lich_hen], ['Đến', d => d.khach_den], ['Thu', d => d.thu_tien], ['Doanh thu', d => d.doanh_thu]], r.chi_tiet),
    Object.keys(r.hen_theo_ngay_hen).length ? h('div', {}, h('h3', {text: 'Khách hẹn theo ngày hẹn'}),
      bang([['Ngày hẹn', d => d[0]], ['Số khách', d => d[1]]], Object.entries(r.hen_theo_ngay_hen).sort())) : null);
  })));
  return [card(f), card(kq)];
}
async function manNhanSu() {
  const capMoi = h('div', {});
  const hienMk = (username, pw) => capMoi.replaceChildren(h('div', {class: 'ok-box'},
    h('div', {text: `Gửi riêng cho ${username} (chỉ hiện 1 lần). Lần đầu đăng nhập phải đổi mật khẩu.`}), h('div', {class: 'code-sm', text: `${username} / ${pw}`})));
  const hienMa = (username, ma, het) => capMoi.replaceChildren(h('div', {class: 'ok-box'},
    h('div', {text: `Mã đăng nhập cho ${username}, dùng 1 lần, hết hạn lúc ${new Date(het).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})}. Người đó nhập mã này sau mật khẩu; máy đó được nhớ tới khi anh xoá.`}),
    h('div', {class: 'code-sm', text: ma.replace(/(\d{4})(\d{4})/, '$1 $2')})));
  const khungMay = async u => {
    const {ds: may} = await api('GET', `/api/chu/users/${u.id}/thiet-bi`);
    const ngay = t => t ? new Date(t).toLocaleString('vi-VN', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '';
    return h('div', {class: 'muted'}, may.length ? h('div', {text: 'Máy đã duyệt:'}) : h('div', {text: 'Chưa có máy nào được duyệt.'}),
      may.map(m => h('div', {class: 'actions'}, h('span', {text: `${m.ten || 'Máy'} · duyệt ${ngay(m.tao_luc)} · dùng gần nhất ${ngay(m.dung_luc)}`}),
        nutGui('Xoá máy', async () => {
          if (!confirm(`Xoá máy "${m.ten}" của ${u.username}? Người đó bị đăng xuất ngay và phải xin mã mới.`)) return;
          await api('POST', `/api/chu/users/${u.id}/thiet-bi/xoa`, {id: m.id}); ds.replaceWith(ds = await veDs());
        }, true))));
  };
  const bocChoBacSi = async d => {
    if (!S.privLs) throw new Error('Chưa mở được khoá lâm sàng, đăng nhập lại');
    return C.bocKhoa(S.privLs, d.wrap);
  };
  const bocChoCs = async d => {
    const dl = await api('GET', '/api/bg-ql');
    if (!dl.khoa) throw new Error('Chưa bật khoá bàn giao (tab Bàn giao)');
    const {k} = await C.moNiemPhong(dl.khoa.env, 'chu', S.privChu);
    let g = await api('GET', '/api/bg-ql/goi');
    if (!g.pub) { // lần đầu: tạo khoá gọi (SĐT cho nút Gọi/Zalo của CSKH), khoá bí mật niêm phong cho chủ
      const kp = await C.taoCapKhoa();
      await api('POST', '/api/bg-ql/goi', {pub: await C.xuatCongKhai(kp.publicKey), priv_env: await C.niemPhongKhoaBiMat(kp.privateKey, {chu: S.pubs.chu})});
      g = await api('GET', '/api/bg-ql/goi');
    }
    const priv = await C.moKhoaBiMatDaNiemPhong(g.priv_env, 'chu', S.privChu);
    return bocChuoi(JSON.stringify({k: `${dl.khoa.kid}.${k}`, goi: await crypto.subtle.exportKey('jwk', priv)}), d.wrap);
  };
  const bocChoKt = async d => {
    const dl = await api('GET', '/api/bg-ql');
    if (!dl.khoa) throw new Error('Chưa bật khoá bàn giao (tab Bàn giao)');
    const {k} = await C.moNiemPhong(dl.khoa.env, 'chu', S.privChu);
    let g = await api('GET', '/api/bg-ql/kt');
    if (!g.pub) { // lần đầu: tạo khoá kế toán (xem ảnh bill), khoá bí mật niêm phong cho chủ
      const kp = await C.taoCapKhoa();
      await api('POST', '/api/bg-ql/kt', {pub: await C.xuatCongKhai(kp.publicKey), priv_env: await C.niemPhongKhoaBiMat(kp.privateKey, {chu: S.pubs.chu})});
      g = await api('GET', '/api/bg-ql/kt');
    }
    const priv = await C.moKhoaBiMatDaNiemPhong(g.priv_env, 'chu', S.privChu);
    return bocChuoi(JSON.stringify({k: `${dl.khoa.kid}.${k}`, kt: await crypto.subtle.exportKey('jwk', priv)}), d.wrap);
  };
  const bocChoHcns = async d => {
    const g = await khoaNs();
    const priv = await C.moKhoaBiMatDaNiemPhong(g.priv_env, 'chu', S.privChu);
    return bocChuoi(JSON.stringify({ns: await crypto.subtle.exportKey('jwk', priv)}), d.wrap);
  };
  const bocCho = async (role, d) => role === 'bacsi' ? bocChoBacSi(d) : role === 'quanly' ? C.bocKhoa(S.privChu, d.wrap) : role === 'cskh' ? bocChoCs(d) : role === 'ketoan' ? bocChoKt(d) : role === 'hcns' ? bocChoHcns(d) : undefined;
  const f = h('form', {}, h('h2', {text: 'Thêm nhân sự'}),
    truong('Tên đăng nhập', nhap('username', {required: true, autocapitalize: 'off', placeholder: 'vd letan.quay1'}), 'Chữ thường không dấu, số, dấu chấm'),
    truong('Vai trò', chon('role', ['quanly', 'cskh', 'letan', 'ketoan', 'bacsi', 'kho', 'hcns'], {required: true}), 'hcns: hồ sơ nhân sự (mã hoá), giấy tờ và hạn, nghỉ phép, thủ tục nghỉ việc; không xem hồ sơ khách; máy mới phải nhập mã anh cấp · cskh: chăm sóc khách sau dịch vụ, nhận khách về mình, xem lịch sử dịch vụ không có tiền và SĐT, đặt lịch tái khám; mỗi máy mới phải nhập mã anh cấp · ketoan: chỉ đối chiếu doanh thu bàn giao theo ngày (tên khách, mã KH, tiền, ảnh bill), tick Khớp/Lệch, xuất Excel; không thấy SĐT, ảnh lâm sàng, ghi âm; mỗi máy mới phải nhập mã anh cấp · kho: lập phiếu đề xuất xuất kho và bấm Đã xuất, không xem được hồ sơ khách · quanly: tra cứu, xem và xuất hồ sơ mọi khách (đọc được cả SĐT, ảnh, ghi âm), không ghép, không nạp, không quản nhân sự; mỗi máy mới phải nhập mã anh cấp (bấm "Cấp mã đăng nhập") · letan: khách đến · ketoan: thu tiền · bacsi: hồ sơ điều trị. Tele xem tiền trên bảng team, không cần tài khoản.'),
    truong('Tên hiển thị', nhap('ten_hien')),
    h('input', {type: 'hidden', name: 'tele_crm'}));
  f.append(nutGui('Tạo tài khoản', () => chay(f, async () => {
    const pw = matKhauTam(), csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt), role = giaTri(f, 'role'), username = giaTri(f, 'username').toLowerCase();
    if (!role) throw new Error('Chọn vai trò');
    if (role === 'quanly' && !confirm('Tài khoản Quản lý đọc được TOÀN BỘ hồ sơ khách (SĐT, ảnh, ghi âm, video) giống anh. Khoá tài khoản thì người đó mất quyền vào app. Tạo?')) return;
    await api('POST', '/api/chu/users', {username, role, ten_hien: giaTri(f, 'ten_hien'), tele_crm: giaTri(f, 'tele_crm'), team: giaTri(f, 'team'), csalt, auth: d.auth,
      boc: await bocCho(role, d)});
    f.reset(); hienMk(username, pw);
    ds.replaceWith(ds = await veDs());
  })));
  const veDs = async () => {
    const {users} = await api('GET', '/api/chu/users');
    const mays = new Map(await Promise.all(users.filter(u => MAY_DUYET_R.includes(u.role)).map(async u => [u.id, await khungMay(u)])));
    return h('div', {}, users.map(u => h('div', {class: 'kh'},
      h('h3', {text: `${u.ten_hien || u.username} · ${TEN_ROLE[u.role]}${u.active ? '' : ' · ĐÃ KHOÁ'}`}),
      h('div', {class: 'muted', text: `${u.username}${u.role === 'lead' ? ' · team: ' + (u.team || 'cả phòng') : ''}${u.tele_crm ? ' · CRM: ' + u.tele_crm : ''}${u.co_totp ? ' · có OTP' : ''}${u.must_change ? ' · chưa đổi MK tạm' : ''}${u.locked_until > Date.now() ? ' · đang bị khoá tạm do sai MK' : ''}`}),
      mays.get(u.id) || null,
      u.role === 'chu' ? null : h('div', {class: 'actions'},
        MAY_DUYET_R.includes(u.role) && u.active ? nutGui('Cấp mã đăng nhập', async () => {
          try { const r = await api('POST', `/api/chu/users/${u.id}/ma-dang-nhap`, {}); hienMa(u.username, r.ma, r.het_han); window.scrollTo(0, 0); }
          catch (e) { alert(e.message); }
        }) : null,
        nutGui('Cấp lại mật khẩu', async () => {
          const xoa = u.role === 'bacsi' ? confirm('Xoá luôn OTP và Face ID cũ (khi mất điện thoại)?') : MAY_DUYET_R.includes(u.role) && confirm('Xoá luôn các máy đã duyệt (khi mất máy)? Người đó sẽ phải xin mã mới.');
          const pw = matKhauTam(), csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt);
          try { await api('POST', `/api/chu/users/${u.id}/dat-lai`, {csalt, auth: d.auth, xoa_totp: xoa, boc: await bocCho(u.role, d)}); hienMk(u.username, pw); window.scrollTo(0, 0); }
          catch (e) { alert(e.message); }
        }, true),
        u.role === 'lead' ? nutGui('Đổi team', async () => {
          const t = prompt('Team của lead này (để trống = xem cả phòng)', u.team || ''); if (t === null) return;
          await api('POST', `/api/chu/users/${u.id}`, {team: t}); ds.replaceWith(ds = await veDs());
        }, true) : null,
        nutGui(u.active ? 'Khoá tài khoản' : 'Mở lại', async () => {
          if (u.active && !confirm(`Khoá ${u.username}? Người này bị đăng xuất ngay.`)) return;
          await api('POST', `/api/chu/users/${u.id}`, {active: !u.active}); ds.replaceWith(ds = await veDs());
        }, true),
        u.locked_until > Date.now() ? nutGui('Gỡ khoá sai MK', async () => { await api('POST', `/api/chu/users/${u.id}`, {mo_khoa: true}); ds.replaceWith(ds = await veDs()); }, true) : null))));
  };
  let ds = await veDs();
  return [card(capMoi, f), card(h('h2', {text: 'Danh sách'}), ds), await khungLinkDangMo()];
}
// ---------- Giấy tờ, chứng từ từ nhóm Telegram (chỉ chủ) ----------
// Ảnh hiện thẳng; ghi âm, video mở bằng trình phát (blob trong RAM, không ghi ra máy) kèm nút tải về
// Xem ảnh phóng to: bấm ảnh mở toàn màn hình, bấm lần nữa (hoặc nút +) để xem cỡ thật và kéo xem,
// mũi tên / vuốt sang ảnh khác cùng hồ sơ, nút xoay cho ảnh CCCD chụp ngang, Esc hoặc nút X để đóng.
function xemAnh(img) {
  const ds = [...(img.closest('.imgs') || img.parentElement).querySelectorAll('img.phongto')];
  let i = Math.max(0, ds.indexOf(img)), to = false, xoay = 0, x0 = null;
  const anh = h('img', {alt: ''}), khung = h('div', {class: 'lb-khung'}, anh), dem = h('span', {class: 'lb-dem'});
  const ve = () => {
    anh.src = ds[i].src; dem.textContent = ds.length > 1 ? `${i + 1}/${ds.length}` : '';
    anh.style.transform = xoay ? `rotate(${xoay}deg)` : '';
    khung.classList.toggle('to', to); nutTo.textContent = to ? '−' : '+';
  };
  const di = d => { if (ds.length > 1) { i = (i + d + ds.length) % ds.length; to = false; xoay = 0; ve(); } };
  const dong = () => { lop.remove(); document.removeEventListener('keydown', phim); document.body.style.overflow = ''; };
  const phim = e => { if (e.key === 'Escape') dong(); else if (e.key === 'ArrowLeft') di(-1); else if (e.key === 'ArrowRight') di(1); };
  const nutTo = h('button', {type: 'button', title: 'Phóng to / thu nhỏ', onclick: () => { to = !to; ve(); }});
  const lop = h('div', {class: 'lb', role: 'dialog'},
    khung,
    h('div', {class: 'lb-thanh'},
      ds.length > 1 ? h('button', {type: 'button', text: '‹', title: 'Ảnh trước', onclick: () => di(-1)}) : null,
      dem, nutTo,
      h('button', {type: 'button', text: '⟳', title: 'Xoay ảnh', onclick: () => { xoay = (xoay + 90) % 360; ve(); }}),
      ds.length > 1 ? h('button', {type: 'button', text: '›', title: 'Ảnh sau', onclick: () => di(1)}) : null,
      S.me?.role === 'chu' && ds.some(x => x.dataset.anhId) ? h('button', {type: 'button', text: 'Bỏ ảnh', title: 'Bỏ ảnh không liên quan tới khách', onclick: async () => {
        const x = ds[i]; if (!x.dataset.anhId) return;
        if (!confirm('Bỏ hẳn ảnh này khỏi app? (ảnh không liên quan tới khách, không lấy lại được)')) return;
        try { await api('POST', '/api/chu/bo-anh', {anh: [x.dataset.anhId]}); } catch (e) { alert(e.message); return; }
        (x.closest('figure') || x).remove(); ds.splice(i, 1);
        if (!ds.length) dong(); else { i = Math.min(i, ds.length - 1); ve(); }
      }}) : null,
      h('button', {type: 'button', text: '✕', title: 'Đóng', onclick: dong})));
  anh.addEventListener('click', () => { to = !to; ve(); });
  khung.addEventListener('click', e => { if (e.target === khung) dong(); });
  khung.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && !to ? e.touches[0].clientX : null; }, {passive: true});
  khung.addEventListener('touchend', e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 60) di(d < 0 ? 1 : -1); x0 = null; });
  document.addEventListener('keydown', phim); document.body.style.overflow = 'hidden';
  document.body.append(lop); ve();
}
const mimeCua = src => (/^data:([^;,]+)/.exec(src || '') || [])[1] || '';
function veTep(nd) {
  const el = veTep0(nd);
  if (nd.ma_tep && mimeCua(nd.src).startsWith('audio/')) { const box = h('div', {class: 'cham-box', text: 'Đang tải kết quả chấm...'}); el.append(box); veCham(box, nd.ma_tep); }
  return el;
}
function veTep0({src, ten}) {
  const mime = mimeCua(src);
  if (mime.startsWith('image/')) return h('figure', {}, h('img', {src, alt: '', class: 'phongto', title: 'Bấm để phóng to', onclick: e => xemAnh(e.currentTarget)}));
  const i = src.indexOf(','), b = atob(src.slice(i + 1)), u = new Uint8Array(b.length);
  for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
  const url = URL.createObjectURL(new Blob([u], {type: mime}));
  const loai = mime.startsWith('audio/') ? 'audio' : mime.startsWith('video/') ? 'video' : null;
  const duoi = ({'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'video/quicktime': 'mov'})[mime] || mime.split('/')[1] || 'bin';
  return h('figure', {class: 'tep'}, loai ? h(loai, {src: url, controls: true, preload: 'metadata', playsinline: true}) : null,
    h('a', {href: url, download: ten || `${loai === 'audio' ? 'ghi-am' : loai || 'tep'}.${duoi}`, text: (loai === 'audio' ? 'Ghi âm' : loai === 'video' ? 'Video' : 'Tệp') + ' · tải về'}));
}
// Tải cùng lúc mọi ảnh của hồ sơ (server ở xa, tải lần lượt thì mỗi ảnh mất thêm 1 vòng mạng), giữ đúng thứ tự
async function moAnh(ids, noi, tenKhoa = 'chu', priv = S.privChu) {
  const cho = ids.map(() => noi.appendChild(h('span', {class: 'muted', text: 'Đang tải...'})));
  await Promise.all(ids.map(async (id, i) => {
    try {
      const r = await api('GET', '/api/anh/' + id), el = veTep(await C.moNiemPhong(r.env, tenKhoa, priv));
      const img = el.querySelector?.('img'); if (img) img.dataset.anhId = id;
      cho[i].replaceWith(el);
    }
    catch (e) { cho[i].replaceWith(h('span', {class: 'muted', text: 'Tệp lỗi: ' + e.message})); }
  }));
}
// Mở niêm phong 1 phiếu (env + env_phu) bằng khoá chủ
async function moPhieuChu(p) {
  if (p.kho) return [p, {...p.kho}];
  try { const nd = await C.moNiemPhong(p.env, 'chu', S.privChu); return [p, p.env_phu ? {...await C.moNiemPhong(p.env_phu, 'chu', S.privChu), ...nd} : nd]; }
  catch { return [p, {ma_kh: '?', ghi_chu: 'Không giải mã được'}]; }
}
// Gom phiếu theo mã KH: tên, SĐT, năm sinh, tổng thu, lần cuối
// Thời điểm thật của 1 mục: giờ tin Telegram, hoặc ngày hẹn của khoản thu kế toán (không phải lúc đẩy lên app)
function lucSK(p, nd) {
  if (nd.luc_tg) return Date.parse(nd.luc_tg);
  if (p.loai === 'thu_tien' && /^\d{4}-\d{2}-\d{2}$/.test(nd.ngay_hen || '')) {
    const m = String(nd.gio || '').match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/i);
    const t = Date.parse(`${nd.ngay_hen}T${m ? String(Math.min(23, +m[1])).padStart(2, '0') + ':' + String(Math.min(59, +(m[2] || 0))).padStart(2, '0') : '08:00'}:00+07:00`);
    if (!Number.isNaN(t)) return t;
  }
  return p.luc;
}
function gomKhach(ds) {
  const m = new Map();
  for (const [p, nd] of ds) {
    const ma = chuanMa(nd.ma_kh), g = m.get(ma) || {ma, phieu: [], tien: 0, cuoi: 0};
    g.phieu.push([p, nd]); g.cuoi = Math.max(g.cuoi, p.luc);
    if (nd.ho_ten && !g.ten) g.ten = nd.ho_ten;
    if (nd.sdt && !g.sdt) g.sdt = nd.sdt;
    if (!g.sdt && nd.chu_thich) { const x = GT.tachSdt(nd.chu_thich)[0]; if (x) g.sdtTin = x; }
    if (nd.nam_sinh && !g.nam_sinh) g.nam_sinh = nd.nam_sinh;
    if (p.loai === 'thu_tien' && !p.thay_boi) g.tien += Number(nd.so_tien) || 0;
    m.set(ma, g);
  }
  for (const g of m.values()) { g.ten ||= TEN_HIEN.get(chuanMa(g.ma)); g.sdt ||= g.sdtTin; g.phieu.sort((a, b) => lucSK(...b) - lucSK(...a)); g.timKiem = [g.ma, g.ten, g.sdt, ...g.phieu.map(([, nd]) => nd.chu_thich || '')].join(' ').toLowerCase(); }
  return [...m.values()].sort((a, b) => b.cuoi - a.cuoi);
}
// Khung tiền kế toán của 1 khách: mỗi lần thu 1 dòng (ngày hẹn, dịch vụ, cọc, doanh thu, XN + GĐVC, tổng) + dòng cộng
function oTienKeToan(g) {
  const ds = g.phieu.filter(([p]) => p.loai === 'thu_tien' && !p.thay_boi).map(([p, nd]) => {
    const coc = Number(nd.coc) || 0, dt = Number(nd.so_tien) || 0, xn = Number(nd.xn_gdvc) || 0;
    return {ngay: nd.ngay_hen || new Date(p.luc).toLocaleDateString('vi-VN'), dv: nd.dich_vu || '', tt: nd.trang_thai || '', coc, dt, xn, tong: coc + dt + xn};
  }).sort((a, b) => String(b.ngay).localeCompare(String(a.ngay)));
  const khung = h('div', {class: 'kt-tien'}, h('div', {class: 'kt-dau', text: 'Doanh thu kế toán'}));
  if (!ds.length) { khung.append(h('p', {class: 'muted', text: 'Kế toán chưa ghi khoản thu nào cho khách này.'})); return khung; }
  const c = ds.reduce((s, d) => ({coc: s.coc + d.coc, dt: s.dt + d.dt, xn: s.xn + d.xn, tong: s.tong + d.tong}), {coc: 0, dt: 0, xn: 0, tong: 0});
  const so = v => v ? tien(v) : '';
  khung.append(h('div', {class: 'tbl'}, h('table', {},
    h('thead', {}, h('tr', {}, ['Ngày hẹn', 'Dịch vụ', 'Cọc', 'Doanh thu', 'XN + GĐVC', 'Tổng'].map(t => h('th', {text: t})))),
    h('tbody', {}, ds.map(d => h('tr', {}, h('td', {text: d.ngay}), h('td', {text: d.dv + (d.tt ? ' · ' + d.tt : '')}),
      [d.coc, d.dt, d.xn, d.tong].map(v => h('td', {class: 'n', text: so(v)}))))),
    ds.length > 1 ? h('tfoot', {}, h('tr', {}, h('td', {text: 'Cộng'}), h('td', {}), [c.coc, c.dt, c.xn, c.tong].map(v => h('td', {class: 'n', text: so(v)})))) : null)));
  return khung;
}
function theKhach(g) {
  const dem = {}; for (const [p] of g.phieu) dem[p.loai] = (dem[p.loai] || 0) + 1;
  return h('div', {class: 'kh'},
    h('h3', {text: `Mã ${g.ma}${g.ten ? ' · ' + g.ten : ''}`}),
    h('div', {class: 'chips'}, g.sdt ? h('span', {text: 'SĐT ' + g.sdt}) : null, g.nam_sinh ? h('span', {text: 'Sinh ' + g.nam_sinh}) : null,
      g.tien ? h('span', {text: 'Đã thu ' + tien(g.tien) + ' đ'}) : null,
      Object.entries(dem).map(([l, n]) => h('span', {text: `${n} ${(TEN_LOAI[l] || l).toLowerCase()}`}))),
    oTienKeToan(g),
    ...(lk => [h('div', {class: 'actions'}, lk.nut), lk.f, lk.kq])(khungLinkXem(g)),
    khungGoiCrm(g.ma),
    khungGhiAmTele(g.ma), khungZaloKhach(g.ma),
    h('div', {class: 'tl'}, g.phieu.map(([p, nd]) => oPhieu(p, nd, 'chu', S.privChu))));
}
// Lịch sử cuộc gọi tổng đài lấy từ CRM (chủ 29/12), tải khi mở thẻ khách
function khungGoiCrm(ma) {
  if (!/^(KH)?\d{1,9}$/i.test(String(ma || ''))) return null;
  const o = h('details', {class: 'ev'}, h('summary', {text: 'Cuộc gọi trên CRM (đang tải...)'}));
  const tg = s => s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60}s` : `${s}s`;
  api('GET', '/api/chu/crm-goi/' + encodeURIComponent(ma)).then(r => {
    const ds = r.ds || [];
    o.replaceChildren(h('summary', {text: r.loi ? 'Cuộc gọi trên CRM: ' + r.loi : `Cuộc gọi trên CRM (${ds.length} cuộc, 3 tháng gần nhất)`}),
      ...ds.map(x => h('div', {class: 'muted', text: `${x.luc} · ${x.nguoi || '?'} · ${x.chieu} · ${x.kq}${x.giay ? ' · ' + tg(x.giay) : ''}${x.ghi_am ? ' · có ghi âm' : ''}`})),
      !r.loi && !ds.length ? h('div', {class: 'muted', text: 'Chưa có cuộc gọi nào với khách này.'}) : '');
  }).catch(() => o.replaceChildren(h('summary', {text: 'Cuộc gọi trên CRM: không tải được'})));
  return o;
}
// Ghi âm tele từ tổng đài gắn theo mã KH, kèm kết quả chấm theo quy định tele
// chủ 29/12: khách có lịch hẹn đến cơ sở, gim tóm tắt ghi âm tele để quản lý đọc trước
function manHenGhiAm() {
  const cong = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const hom = homNay(), kq = h('div', {});
  const tg = s => s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60}s` : `${s}s`;
  const nd = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const nap = async (tu, den) => {
    kq.replaceChildren(h('p', {class: 'hint', text: 'Đang tải...'}));
    try {
      const r = await api('GET', `/api/chu/hen-ghi-am?tu=${tu}&den=${den}`);
      kq.replaceChildren(h('p', {class: 'sub', text: `${r.tong} khách hẹn từ ${nd(r.tu)}${r.den !== r.tu ? ' đến ' + nd(r.den) : ''}, ${r.ds.length} khách có ghi âm tele hoặc chat Zalo.`}),
        ...(r.ds.length ? r.ds.map(k => card(h('h3', {text: `${k.ma_kh} · hẹn ${nd(k.ngay)}${k.da_den ? ' · đã đến' : ''}`}),
          ...k.ga.map(x => h('div', {class: 'ev'},
            h('p', {}, h('b', {text: `${nhanNgay(x.luc)} ${gioPhut(x.luc)} · ${x.nhan_vien || '?'}`}), ' ', h('span', {class: 'muted', text: [x.chieu, x.giay ? tg(x.giay) : '', x.loai === 'zalo' ? `💬 Chat Zalo · ${x.so_tin} tin` : x.tom_tat === undefined ? 'đang chấm' : `${x.diem ?? '?'}/10${x.loi_nang ? ' · ' + x.loi_nang + ' lỗi nặng' : ''}`].filter(Boolean).join(' · ')})),
            x.tom_tat ? h('p', {text: 'Tóm tắt: ' + x.tom_tat}) : null,
            x.nhu_cau_khach ? h('p', {text: 'Nhu cầu khách: ' + x.nhu_cau_khach}) : null,
            x.ket_qua ? h('p', {text: 'Kết quả: ' + x.ket_qua}) : null,
            x.goi_y?.length ? h('p', {class: 'muted', text: 'Lưu ý khi đón: ' + x.goi_y.join('; ')}) : null))))
          : [card(h('p', {class: 'hint', text: 'Chưa có khách hẹn nào có ghi âm tele hoặc chat Zalo trong khoảng này.'}))]));
    } catch (e) { kq.replaceChildren(loi(e.message)); }
  };
  const nut = (t, a, b) => h('button', {type: 'button', class: 'btn sec small', text: t, onclick: () => nap(a, b)});
  setTimeout(() => nap(hom, hom), 0);
  return [card(h('h2', {text: 'Khách hẹn: tóm tắt ghi âm tele'}), h('p', {class: 'sub', text: 'Khách tele đã bàn giao có ngày hẹn đến cơ sở. Mỗi cuộc gọi tổng đài từ 20 giây được Gemini tóm tắt và gim ở đây để đọc trước khi khách đến.'}),
    h('div', {class: 'row'}, nut('Hôm nay', hom, hom), ' ', nut('Ngày mai', cong(hom, 1), cong(hom, 1)), ' ', nut('7 ngày tới', hom, cong(hom, 6)))), kq];
}
function khungZaloKhach(ma) {
  if (!ma) return null;
  const o = h('details', {class: 'ev'}, h('summary', {text: 'Chat Zalo (đang tải...)'}));
  api('GET', '/api/chu/zl-khach/' + encodeURIComponent(ma)).then(r => {
    const ds = r.ds || [];
    o.replaceChildren(h('summary', {text: `Chat Zalo nhân sự (${ds.length} hội thoại đã tóm tắt)`}),
      ...(ds.length ? ds.map(x => h('div', {class: 'ev'}, h('p', {}, h('b', {text: `${nhanNgay(x.luc)} ${gioPhut(x.luc)} · ${x.nhan_vien || '?'}`}), ' ', h('span', {class: 'muted', text: `${x.so_tin} tin`})),
        x.tom_tat ? h('p', {text: 'Tóm tắt: ' + x.tom_tat}) : null, x.nhu_cau_khach ? h('p', {text: 'Nhu cầu khách: ' + x.nhu_cau_khach}) : null,
        x.ket_qua ? h('p', {text: 'Kết quả: ' + x.ket_qua}) : null, x.goi_y?.length ? h('p', {class: 'muted', text: 'Lưu ý: ' + x.goi_y.join('; ')}) : null))
      : [h('div', {class: 'muted', text: 'Chưa có chat Zalo nào ghép được. App chỉ tóm tắt chat của khách có hẹn, ghép khi SĐT khách gửi trong chat trùng SĐT trên CRM.'})]));
  }).catch(() => o.replaceChildren(h('summary', {text: 'Chat Zalo: không tải được'})));
  return o;
}
function khungGhiAmTele(ma) {
  if (!/^(KH)?\d{1,9}$/i.test(String(ma || ''))) return null;
  const o = h('details', {class: 'ev'}, h('summary', {text: 'Ghi âm tele (đang tải...)'}));
  const tg = s => s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60}s` : `${s}s`;
  api('GET', '/api/chu/cham-khach/' + encodeURIComponent(/^\d/.test(ma) ? 'KH' + ma : ma)).then(async r => {
    const ds = r.ds || [];
    const dong = await Promise.all(ds.map(async x => {
      let ctx = {}, kq = null;
      try { ctx = x.ngu_canh ? await C.moNiemPhong(x.ngu_canh, 'chu', S.privChu) : {}; } catch {}
      try { kq = x.trang_thai === 'xong' && x.env ? await C.moNiemPhong(x.env, 'chu', S.privChu) : null; } catch {}
      const ct = h('div', {class: 'hidden'});
      const nghe = x.ma_tep.startsWith('td-') ? h('button', {class: 'btn sec small', type: 'button', text: 'Nghe ghi âm', onclick: async e => {
        e.target.disabled = true; e.target.textContent = 'Đang tải...';
        try { const a = await api('GET', '/api/chu/ghi-am-td/' + encodeURIComponent(x.ma_tep));
          const bin = Uint8Array.from(atob(a.b64), c => c.charCodeAt(0));
          e.target.replaceWith(h('audio', {controls: true, src: URL.createObjectURL(new Blob([bin], {type: a.mime}))}));
        } catch (er) { e.target.disabled = false; e.target.textContent = 'Nghe lại (lỗi: ' + er.message + ')'; } }}) : null;
      ct.append(nghe || '', kq ? veKqCham(kq) : h('p', {class: 'hint', text: x.trang_thai === 'loi' ? 'Chấm lỗi: ' + (x.loi || '') : 'Đang chờ Gemini chấm, xem lại sau ít phút.'}));
      const tt = kq ? `${kq.diem ?? '?'}/10 · ${kq.loi?.length ? kq.loi.length + ' lỗi' : 'không lỗi'}` : x.trang_thai === 'loi' ? 'chấm lỗi' : 'chờ chấm';
      return h('div', {},
        h('button', {type: 'button', class: 'cham-tom ' + (kq?.loi?.some(l => l.muc_do === 'nang') ? 'xau' : kq?.loi?.length ? 'vua' : ''), onclick: () => ct.classList.toggle('hidden')},
          h('span', {text: nhanNgay(x.luc) + ' ' + gioPhut(x.luc)}), h('b', {text: ctx.nhan_vien || kq?.nhan_vien || ctx.nguoi_gui_tg || '?'}),
          h('span', {text: [ctx.chieu, ctx.giay ? tg(ctx.giay) : ''].filter(Boolean).join(' · ')}), h('span', {text: tt})), ct);
    }));
    o.replaceChildren(h('summary', {text: `Ghi âm tele (${ds.length} cuộc đã gắn, chấm theo quy định tele)`}),
      ...(dong.length ? dong : [h('div', {class: 'muted', text: 'Chưa có ghi âm tele nào của khách này (gắn tự động từ 29/12, cuộc nói chuyện từ 20 giây).'})]));
  }).catch(() => o.replaceChildren(h('summary', {text: 'Ghi âm tele: không tải được'})));
  return o;
}
// Link chỉ xem cho 1 hồ sơ: gói nội dung, mã hoá AES-GCM bằng khoá ngẫu nhiên, gửi bản mã lên máy chủ.
// Khoá chỉ nằm sau dấu # của link nên máy chủ không đọc được. Trang xem chặn chọn chữ, copy, tải, in; có dấu chìm.
async function goiHoSo(g, kemSdt) {
  const che = t => kemSdt ? String(t) : String(t).replace(/(\+?84|0)(\d[\d .-]{7,12}\d)/g, m => m.replace(/\d(?=[\d .-]{3,}$)/g, '*'));
  let tep = 0, boQua = 0, tong = 0;
  const muc = [];
  for (const [p, nd] of g.phieu) {
    const dong = Object.entries(nd).filter(([k, v]) => v !== '' && v != null && NHAN[k] && k !== 'ma_kh' && !(k === 'sdt' && !kemSdt) && !(TIEN_K.has(k) && k !== 'so_tien' && !Number(v)))
      .map(([k, v]) => [NHAN[k], TIEN_K.has(k) ? tien(v) + ' đ' : che(v), k === 'chu_thich' ? 1 : 0]);
    const teps = await Promise.all((p.anh || []).map(async id => {
      try {
        const {src, ten} = await C.moNiemPhong((await api('GET', '/api/anh/' + id)).env, 'chu', S.privChu);
        const mime = mimeCua(src), loai = mime.startsWith('image/') ? 'anh' : mime.startsWith('audio/') ? 'audio' : mime.startsWith('video/') ? 'video' : null;
        if (loai && src.length < (loai === 'video' ? 40e6 : 20e6)) { tep++; return {loai, src}; }
        boQua++; return {loai: 'ghichu', text: `(${loai === 'video' ? 'Video' : 'Tệp'} lớn, chỉ xem trong app${ten ? ': ' + ten : ''})`};
      } catch { boQua++; return {loai: 'ghichu', text: '(Tệp không mở được)'}; }
    }));
    for (const t of teps) tong += (t.src || '').length;
    muc.push({tieu_de: `${TEN_LOAI[p.loai] || p.loai} · ${gio(lucSK(p, nd))}${p.ma_phieu ? ' · ' + p.ma_phieu : ''}`, dong, tep: teps});
  }
  if (tong > 110e6) throw new Error('Hồ sơ này quá nặng (nhiều video). Bỏ bớt video hoặc xem trực tiếp trong app.');
  return {data: {tieu_de: `Hồ sơ mã ${g.ma}${g.ten ? ' · ' + g.ten : ''}`,
    dau: [kemSdt && g.sdt ? 'SĐT ' + g.sdt : '', g.nam_sinh ? 'Sinh ' + g.nam_sinh : '', g.tien ? 'Đã thu ' + tien(g.tien) + ' đ' : '', g.phieu.length + ' mục'].filter(Boolean).join(' · '),
    muc, nguoi_tao: S.me.ten_hien || S.me.username, luc: Date.now()}, tep, boQua};
}
function khungLinkXem(g) {
  const kq = h('div', {});
  const f = h('form', {class: 'ev hidden'},
    h('b', {text: 'Tạo link chỉ xem'}),
    truong('Gửi cho ai', nhap('nguoi_nhan', {required: true, placeholder: 'vd Hằng nhân sự'}), 'Tên này in chìm khắp trang xem, chụp màn hình là biết ai làm lộ.'),
    truong('Link dùng được trong', h('select', {name: 'han_gio'}, [['1', '1 giờ'], ['24', '24 giờ'], ['72', '3 ngày'], ['168', '7 ngày']].map(([v, t]) => h('option', {value: v, text: t, selected: v === '24' || null})))),
    g.sdt ? h('label', {class: 'chk'}, h('input', {type: 'checkbox', name: 'sdt'}), ' Kèm SĐT khách (bỏ chọn thì che SĐT)') : null);
  f.append(nutGui('Tạo link', () => chay(f, async () => {
    const nguoi_nhan = giaTri(f, 'nguoi_nhan'); if (!nguoi_nhan) throw new Error('Nhập người nhận');
    const kemSdt = !!f.elements.sdt?.checked, han_gio = f.elements.han_gio.value;
    const {data, tep, boQua} = await goiHoSo(g, kemSdt);
    const khoa = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await crypto.subtle.importKey('raw', khoa, 'AES-GCM', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, new TextEncoder().encode(JSON.stringify(data))));
    const r = await api('POST', '/api/chu/chia-se', {ma_kh: g.ma, nguoi_nhan, han_gio, sdt: kemSdt, iv: C.b64(iv), ct: C.b64(ct)});
    const link = `${location.origin}/xem/${r.id}#${b64u(khoa)}`;
    f.classList.add('hidden');
    const nutCopy = nutGui('Sao chép link', async () => { await navigator.clipboard.writeText(link); nutCopy.textContent = 'Đã chép'; });
    kq.replaceChildren(h('div', {class: 'ok-box'},
      h('div', {text: `Link cho ${nguoi_nhan}, hết hạn ${gio(r.het_han)}${boQua ? ` · ${boQua} tệp lớn chỉ xem trong app` : ''}. Gửi riêng, ai có link đều mở được tới khi hết hạn.`}),
      h('div', {class: 'code-sm', text: link}),
      h('div', {class: 'actions'}, nutCopy,
        nutGui('Thu hồi link', async () => { if (!confirm('Thu hồi? Link mở ra sẽ báo hết hạn.')) return; await api('POST', `/api/chu/chia-se/${r.id}/thu-hoi`); kq.replaceChildren(h('div', {class: 'muted', text: 'Đã thu hồi link.'})); }, true))));
  })));
  return {nut: nutGui('Tạo link xem (chỉ đọc)', () => f.classList.toggle('hidden'), true), f, kq};
}
// Chủ xem và thu hồi các link đang còn hạn
async function khungLinkDangMo() {
  const noi = h('div', {});
  const ve = async () => {
    const {ds} = await api('GET', '/api/chu/chia-se');
    noi.replaceChildren(...(ds.length ? ds.map(c => h('div', {class: 'kh'},
      h('h3', {text: `Mã ${c.ma_kh} · gửi ${c.nguoi_nhan || '?'}`}),
      h('div', {class: 'muted', text: `Tạo bởi ${c.tao_boi || '?'} lúc ${gio(c.tao_luc)} · hết hạn ${gio(c.het_han)} · ${c.luot_xem ? `đã mở ${c.luot_xem} lần, gần nhất ${gio(c.xem_cuoi)}` : 'chưa ai mở'}`}),
      h('div', {class: 'actions'}, nutGui('Thu hồi', async () => { await api('POST', `/api/chu/chia-se/${c.id}/thu-hoi`); await ve(); }, true)))) : [h('p', {class: 'muted', text: 'Không có link nào đang mở.'})]));
  };
  await ve();
  return card(h('h2', {text: 'Link xem hồ sơ đang mở'}), noi);
}
function dongKhach(g, mo) {
  return h('button', {type: 'button', class: 'dong-kh', onclick: mo},
    h('span', {class: 'muted', text: g.tom ? (g.gio ? gioPhut(g.gio) : '') : gioPhut(g.cuoi)}),
    h('b', {}, `Mã ${g.ma}${g.ten ? ' · ' + g.ten : ''}`, g.taiKham ? h('span', {class: 'nhan-tk', text: 'Tái khám'}) : null),
    h('span', {class: 'muted', text: `${g.n ?? g.phieu.length} mục`}));
}
// Danh sách tin chờ ghép; maGoiY: đang xem 1 khách thì có nút ghép thẳng vào khách đó
async function dsCho(ds, xong, maGoiY) {
  const items = await Promise.all(ds.map(async c => {
    try { return [c, await C.moNiemPhong(c.env, 'chu', S.privChu)]; } catch { return [c, {chu_thich: '(không giải mã được)'}]; }
  }));
  return items.map(([c, nd]) => {
    const anh = h('div', {class: 'imgs'});
    const ghep = async ma => {
      ma = chuanMa(ma); if (!ma) throw new Error('Nhập mã KH');
      const r = await api('POST', '/api/chu/giay-to-cho/' + c.id, {ma_kh: ma});
      if (r.ghep_them) alert(`Đã ghép, kéo theo ${r.ghep_them} tin khác cùng khách (trả lời tin này hoặc cùng SĐT).`);
      await xong();
    };
    const f = h('form', {class: 'ev'},
      h('b', {text: `${gio(nd.luc_tg ? Date.parse(nd.luc_tg) : c.luc)} · ${c.anh.length ? c.anh.length + ' ảnh' : 'tin chữ'}${nd.nguoi_gui_tg ? ' · ' + nd.nguoi_gui_tg : ''}${nd.nguon ? ' · ' + nd.nguon : ''}`}),
      h('div', {class: 'nd', text: nd.chu_thich || '(không có chú thích)'}),
      c.anh.length ? h('button', {class: 'btn sec small', type: 'button', text: 'Xem ảnh', onclick: ev => { ev.target.remove(); moAnh(c.anh, anh); }}) : null, anh,
      maGoiY || !c.goi_y?.length ? null : h('div', {class: 'actions'}, h('span', {class: 'sub', text: 'Khách của tin gần đó:'}),
        ...c.goi_y.map(g => nutGui(`${g.ma_kh}${TEN_HIEN.get(chuanMa(g.ma_kh)) ? ' · ' + TEN_HIEN.get(chuanMa(g.ma_kh)) : ''} (${g.huong} ${g.cach} tin)`, async () => { if (confirm(`Ghép mục này vào ${g.ma_kh}?`)) await ghep(g.ma_kh); }, true))),
      maGoiY ? null : truong('Mã KH', nhap('ma_kh', {inputmode: 'numeric'})));
    f.append(h('div', {class: 'actions'},
      nutGui(maGoiY ? `Ghép vào mã ${maGoiY}` : 'Ghép vào mã này', () => ghep(maGoiY || giaTri(f, 'ma_kh'))),
      nutGui('Bỏ', async () => { if (!confirm('Xoá hẳn mục này khỏi app?')) return; await api('POST', '/api/chu/giay-to-cho/' + c.id, {bo: true}); await xong(); }, true)));
    return f;
  });
}
const tuNgay = n => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).format(new Date(Date.now() - n * 864e5));
// Tên hiển thị theo mã KH (niêm phong), nạp 1 lần mỗi phiên
let TEN_HIEN = new Map(), daNapTen = false;
async function napTenHien() {
  if (daNapTen) return; daNapTen = true;
  try { const {ds} = await api('GET', '/api/chu/ten-hien'); await Promise.all(ds.map(async e => { try { const x = await C.moNiemPhong(typeof e === 'string' ? JSON.parse(e) : e, 'chu', S.privChu); if (x.ma_kh && x.ho_ten) TEN_HIEN.set(chuanMa(x.ma_kh), x.ho_ten); } catch {} }));
  } catch { daNapTen = false; return; }
  boSungTen().catch(() => {});
}
// Mã KH từ tin nhóm chưa có tên: đọc tên ghi cạnh mã trong chú thích (ngay trên máy này), niêm phong lại bằng khoá chủ rồi lưu
let daBoSung = false;
async function boSungTen() {
  if (daBoSung || !S.pubs?.chu) return; daBoSung = true;
  const {ds} = await api('GET', '/api/chu/thieu-ten'); const gui = [];
  for (const {ma_kh, ds: envs} of ds) {
    let ten = '';
    for (const e of envs) { try { const x = await C.moNiemPhong(e, 'chu', S.privChu); ten = GT.tenTheoMa(x.chu_thich).find(t => t.ma === chuanMa(ma_kh))?.ten || ''; } catch {} if (ten) break; }
    if (!ten) continue;
    TEN_HIEN.set(chuanMa(ma_kh), ten);
    gui.push({ma_kh, env: await C.niemPhong({ma_kh, ho_ten: ten}, {chu: S.pubs.chu})});
  }
  if (gui.length) { await api('POST', '/api/chu/ten-hien', {ds: gui}); GAN_DAY = null; }
}
let GAN_DAY = null;
// Bỏ dấu để tìm một phần tên không phân biệt dấu
const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
async function manTraKhach(dat = '') {
  const tenSan = napTenHien();
  const tk = await api('GET', '/api/chu/thong-ke');
  const kq = h('div', {}), oTim = nhap('q', {placeholder: 'Mã KH, SĐT hoặc họ tên', autocomplete: 'off', enterkeyhint: 'search', class: 'big'});
  // chủ 29/12: tra theo ngày đến + gợi ý khi gõ (mã hoặc tên, không dấu cũng được)
  const oNgay = h('input', {type: 'date', style: 'max-width:180px'}), oGoiY = h('div', {class: 'goiy'});
  const goiY = () => {
    const q = oTim.value.trim(), qd = boDau(q), qm = q.toUpperCase().replace(/\s+/g, '');
    if (qd.length < 2 || /^[\d\s.+-]{9,}$/.test(q)) return oGoiY.replaceChildren();
    const ds = [...TEN_HIEN].filter(([ma, t]) => ma.includes(qm) || boDau(t).includes(qd)).slice(0, 8);
    oGoiY.replaceChildren(...ds.map(([ma, t]) => h('button', {type: 'button', class: 'goiy-dong', onclick: () => { oTim.value = ma; oGoiY.replaceChildren(); clearTimeout(hen); tim(); }},
      h('b', {text: ma}), ' · ' + t)));
  };
  const layNgay = async d => {
    const r = await api('GET', `/api/chu/phieu?tu=${d}&den=${d}&gan=300&tom=1`);
    const ds = await Promise.all(r.phieu.map(async p => { try { return [p, await C.moNiemPhong(p.env, 'chu', S.privChu)]; } catch { return null; } }));
    await tenSan;
    return ds.filter(x => x && x[1].ma_kh).map(([p, nd]) => ({ma: chuanMa(nd.ma_kh), ten: TEN_HIEN.get(chuanMa(nd.ma_kh)), cuoi: p.luc, n: p.n, tom: true,
      ngay: p.ngay_den ? Date.parse(p.ngay_den + 'T12:00:00+07:00') : p.luc, gio: p.ngay_den ? p.gio_den : p.luc, taiKham: !!p.tai_kham}));
  };
  // 80 khách có cập nhật gần nhất (60 ngày): chỉ giải mã phiếu của họ; giữ trong bộ nhớ (không lưu ổ đĩa) 3 phút, khoá lại là mất
  const layGanDay = () => {
    if (GAN_DAY && GAN_DAY.k === S.privChu && Date.now() - GAN_DAY.luc < 3 * 60e3) return GAN_DAY.p;
    const g = {k: S.privChu, luc: Date.now(), p: (async () => {
      // Chỉ mở khoá phiếu mới nhất của mỗi khách để lấy mã; bấm vào khách mới tải và mở cả hồ sơ
      const r = await api('GET', `/api/chu/phieu?tu=${tuNgay(60)}&den=${homNay()}&gan=80&tom=1`);
      const ds = await Promise.all(r.phieu.map(async p => { try { return [p, await C.moNiemPhong(p.env, 'chu', S.privChu)]; } catch { return null; } }));
      await tenSan;
      return ds.filter(x => x && x[1].ma_kh).map(([p, nd]) => ({ma: chuanMa(nd.ma_kh), ten: TEN_HIEN.get(chuanMa(nd.ma_kh)), cuoi: p.luc, n: p.n, tom: true,
        ngay: p.ngay_den ? Date.parse(p.ngay_den + 'T12:00:00+07:00') : p.luc, gio: p.ngay_den ? p.gio_den : p.luc, taiKham: !!p.tai_kham,
        timKiem: [nd.ma_kh, TEN_HIEN.get(chuanMa(nd.ma_kh)) || ''].join(' ').toLowerCase()}));
    })()};
    g.p.catch(() => { if (GAN_DAY === g) GAN_DAY = null; });
    return (GAN_DAY = g).p;
  };
  const veGanDay = async () => {
    if (oNgay.value) return veTheoNgay(oNgay.value);
    if (!tk.phieu) return kq.replaceChildren(card(h('h2', {text: 'App chưa có dữ liệu'}),
      h('p', {class: 'sub', text: 'Dữ liệu khách vào app theo các đường sau, mọi thứ được khoá ngay, chỉ anh mở được:'}),
      h('ol', {class: 'sub'}, h('li', {text: 'Chuyển tiếp tin trong nhóm Telegram cho bot @kho_tl_2612_bot (chat riêng).'}),
        h('li', {text: 'Bot tự đọc các nhóm khi được làm admin.'}),
        h('li', {text: 'Thẻ Nạp dữ liệu: nạp lịch sử nhóm xuất từ Telegram Desktop.'}),
        h('li', {text: 'Sheet kế toán (tiền) và bảng khách (khi nối xong).'}))));
    kq.replaceChildren(card('Đang giải mã khách gần đây...'));
    const ds = await layGanDay();
    const vung = h('div', {});
    kq.replaceChildren(card(h('h2', {text: 'Khách theo ngày đến gần đây'}), ds.length ? null : h('p', {class: 'sub', text: 'Chưa có.'}),
      (() => {
        // Mỗi ngày: khách mới trước, khách tái khám xuống cuối; tiêu đề ngày ghi số khách mới / tái khám
        const nhom = new Map();
        for (const g of ds.slice(0, 80)) { const n = nhanNgay(g.ngay ?? g.cuoi); (nhom.get(n) || nhom.set(n, []).get(n)).push(g); }
        return [...nhom].flatMap(([n, l]) => {
          const moi = l.filter(g => !g.taiKham), tk = l.filter(g => g.taiKham);
          const dem = `${moi.length} khách mới${tk.length ? ` · ${tk.length} tái khám` : ''}`;
          return [h('h3', {class: 'ngay-nhom', text: `${n} · ${dem}`}), ...[...moi, ...tk].map(g => dongKhach(g, () => moKhach(g.ma, vung)))];
        });
      })()), vung);
  };
  const veTheoNgay = async d => {
    kq.replaceChildren(card('Đang mở khách ngày ' + d.split('-').reverse().join('/') + '...'));
    const ds = await layNgay(d), vung = h('div', {});
    const moi = ds.filter(g => !g.taiKham), tk = ds.filter(g => g.taiKham);
    kq.replaceChildren(card(h('h2', {text: `Khách có phát sinh ngày ${d.split('-').reverse().join('/')} · ${moi.length} khách mới${tk.length ? ` · ${tk.length} tái khám` : ''}`}),
      ds.length ? null : h('p', {class: 'sub', text: 'Ngày này chưa có khách nào.'}),
      h('p', {class: 'sub'}, h('a', {href: '#', text: '← Bỏ chọn ngày, về khách gần đây', onclick: e => { e.preventDefault(); oNgay.value = ''; veGanDay(); }})),
      [...moi, ...tk].map(g => dongKhach(g, () => moKhach(g.ma, vung)))), vung);
  };
  // Bấm 1 khách trong danh sách: tải và mở khoá đủ hồ sơ của khách đó
  const moKhach = (ma, vung) => chay(vung, async () => {
    vung.replaceChildren(card('Đang mở hồ sơ ' + ma + '...')); vung.scrollIntoView({behavior: 'smooth'});
    const r = await api('GET', '/api/chu/tim?q=' + encodeURIComponent(ma));
    const g = gomKhach(await Promise.all(r.khach.flatMap(k => k.phieu).map(moPhieuChu))).find(x => chuanMa(x.ma) === chuanMa(ma));
    vung.replaceChildren(g ? theKhach(g) : card(h('p', {class: 'sub', text: 'Không mở được hồ sơ ' + ma})));
  });
  const tim = async () => {
    await tenSan;
    const q = oTim.value.trim();
    if (!q) return veGanDay();
    kq.replaceChildren(card('Đang tìm...'));
    const ql = q.toLowerCase();
    const r = q.length >= 2 ? await api('GET', '/api/chu/tim?q=' + encodeURIComponent(q)) : {khach: [], cho: []};
    // Tìm một phần tên (không dấu cũng được) trong danh bạ tên đã mở khoá, lấy tối đa 10 khách
    const qd = boDau(q), maTen = qd.length >= 2 ? [...TEN_HIEN].filter(([, t]) => boDau(t).includes(qd)).slice(0, 10).map(([ma]) => ma) : [];
    const them = await Promise.all(maTen.map(ma => api('GET', '/api/chu/tim?q=' + encodeURIComponent(ma)).then(x => x.khach, () => [])));
    const daCo = new Set(), phieu = [...r.khach, ...them.flat()].flatMap(k => k.phieu).filter(p => !daCo.has(p.id) && daCo.add(p.id));
    const tuMay = gomKhach(await Promise.all(phieu.map(moPhieuChu)));
    const m = new Map(tuMay.map(g => [g.ma, g]));
    const gd = GAN_DAY && GAN_DAY.k === S.privChu ? await GAN_DAY.p.catch(() => []) : [];
    const conLai = gd.filter(g => !m.has(g.ma) && g.timKiem.includes(ql)).slice(0, 10).map(g => g.ma);
    if (conLai.length) for (const g of gomKhach(await Promise.all((await Promise.all(conLai.map(ma => api('GET', '/api/chu/tim?q=' + encodeURIComponent(ma)).then(x => x.khach, () => []))))
      .flat().flatMap(k => k.phieu).filter(p => !daCo.has(p.id) && daCo.add(p.id)).map(moPhieuChu)))) if (!m.has(g.ma)) m.set(g.ma, g);
    const ds = [...m.values()];
    const veLai = () => tim();
    const choEl = r.cho.length ? card(h('h2', {text: `${r.cho.length} tin chưa ghép có thể của khách này`}),
      h('p', {class: 'sub', text: 'Khớp SĐT hoặc tên nhưng app chưa chắc chắn. Kiểm tra rồi bấm ghép.'}), await dsCho(r.cho, veLai, ds.length === 1 ? ds[0].ma : null)) : null;
    if (!ds.length) return kq.replaceChildren(card(h('p', {class: 'sub', text: `Không thấy khách nào khớp "${q}". Tên phải đủ họ tên (vd Nguyễn Văn An); tìm một phần tên dò trong danh bạ tên khách.`})), choEl);
    kq.replaceChildren(ds.length > 1 ? h('p', {class: 'muted', text: `${ds.length} khách khớp.`}) : null, ds.slice(0, 20).map(theKhach), choEl);
  };
  let hen;
  oTim.addEventListener('input', () => { goiY(); clearTimeout(hen); hen = setTimeout(tim, 500); });
  oNgay.addEventListener('change', () => { oTim.value = ''; oGoiY.replaceChildren(); (oNgay.value ? veTheoNgay(oNgay.value) : veGanDay()).catch(e => kq.replaceChildren(card(loi(e.message)))); });
  const f = h('form', {class: 'card search'}, oTim, oGoiY,
    h('label', {class: 'sub', style: 'display:flex;gap:8px;align-items:center;margin-top:8px'}, '📅 Hoặc xem theo ngày:', oNgay),
    h('div', {class: 'stats'}, [['khách', tk.khach], ['mục lịch sử', tk.phieu], ['ảnh', tk.anh], ['chờ ghép', tk.cho]].map(([a, b]) => h('span', {}, h('b', {text: tien(b)}), ' ' + a))));
  f.addEventListener('submit', e => { e.preventDefault(); clearTimeout(hen); oGoiY.replaceChildren(); tim(); });
  if (typeof dat === 'string' && dat) { oTim.value = dat; tim().catch(e => kq.replaceChildren(card(loi(e.message)))); }
  else { setTimeout(() => oTim.focus(), 50); veGanDay().catch(e => kq.replaceChildren(card(loi(e.message)))); }
  return [f, kq, S.me?.role === 'chu' && !S.me.tg_tra ? theTgTra() : null];
}
// Gắn điện thoại chủ để tra cứu đầy đủ trong Telegram (nút Mở hồ sơ của bot nhóm). Khoá chủ được niêm phong ngay tại đây
// cho khoá máy của điện thoại đó; máy chủ chỉ cất gói niêm phong.
// hộp hỏi lại vẽ trong app (hộp confirm của trình duyệt in tên miền lên đầu)
function hoiTrongApp(text, nutOk, nguy) {
  return new Promise(xong => {
    const d = h('dialog', {class: 'hoi-app'});
    const dong = v => { d.close(); d.remove(); xong(v); };
    d.append(h('p', {text}), h('div', {class: 'row'},
      h('button', {type: 'button', class: 'btn small sec', text: 'Huỷ', onclick: () => dong(false)}),
      h('button', {type: 'button', class: 'btn small' + (nguy ? ' danger' : ''), text: nutOk, onclick: () => dong(true)})));
    d.addEventListener('cancel', e => { e.preventDefault(); dong(false); });
    document.body.append(d); d.showModal();
  });
}
// Công tắc ngắt toàn bộ Telegram: 1 nút trên thanh đầu trang (mọi màn hình của chủ), bấm lại là bật lại
function nutNgatTg() {
  const nut = h('button', {type: 'button', class: 'tg-cong', text: 'Telegram ...'});
  let ngat = false;
  const ve = () => { nut.textContent = ngat ? '⛔ Telegram ĐÃ NGẮT' : '🟢 Telegram'; nut.classList.toggle('ngat', ngat); nut.title = ngat ? 'Bấm để bật lại Telegram' : 'Bấm để ngắt toàn bộ Telegram'; };
  nut.onclick = async () => {
    const hoi = ngat
      ? 'BẬT LẠI kết nối Telegram?\n\nBot đọc và báo tin trở lại, nhân viên mở form từ Telegram được.'
      : 'NGẮT TOÀN BỘ Telegram?\n\n- Bot im ở mọi nhóm\n- Dừng mọi tin báo bàn giao, nhắc việc, báo kho\n- Form và tra cứu mở từ Telegram bị khoá, máy đang mở bị đẩy ra\n\nApp trên trình duyệt vẫn chạy. Bấm lại nút này để bật lại.';
    if (!await hoiTrongApp(hoi, ngat ? 'Bật lại' : 'Ngắt ngay', !ngat)) return;
    nut.disabled = true;
    try { ngat = (await api('POST', '/api/chu/tg-ngat', {ngat: !ngat})).ngat; ve(); } catch (e) { alert(e.message); } finally { nut.disabled = false; }
  };
  api('GET', '/api/chu/tg-tra').then(r => { ngat = !!r.ngat; ve(); }).catch(() => nut.remove());
  return nut;
}
function theTgTra() {
  const vung = h('div', {});
  const ve = async () => {
    const r = await api('GET', '/api/chu/tg-tra');
    const xoa = (tg_id, cho) => chay(vung, async () => { if (!cho && !confirm('Gỡ máy này? Máy đó sẽ không mở hồ sơ từ Telegram được nữa.')) return; await api('POST', '/api/chu/tg-tra/xoa', {tg_id, cho: cho ? 1 : 0}); await ve(); });
    const duyet = c => chay(vung, async () => {
      if (!S.privChu) throw new Error('Mở khoá app trước');
      const pub = await C.nhapCongKhai(JSON.parse(c.pub));
      await api('POST', '/api/chu/tg-tra/duyet', {tg_id: c.tg_id, env_chu: await C.niemPhongKhoaBiMat(S.privChu, {tb: pub})});
      await ve();
    });
    const layMa = () => chay(vung, async () => { await api('POST', '/api/chu/tg-tra/ma'); await ve(); });
    vung.replaceChildren(
      h('p', {class: 'sub', text: 'Gắn điện thoại của anh một lần: trong nhóm, gõ "@bot tra khách KH12345" (hoặc SĐT, họ tên), bấm Mở hồ sơ là xem đủ hồ sơ ngay trong Telegram, không đăng nhập. Chỉ xem, không sửa được. Ai cầm được điện thoại đang mở Telegram của anh cũng xem được, nên khoá màn hình điện thoại.'}),
      r.mini ? null : h('p', {class: 'loi', text: 'Chưa bật Mini App (Cài đặt, mục Telegram Mini App).'}),
      r.may.length ? h('ul', {}, r.may.map(m => h('li', {}, `${m.ten} · gắn ${new Date(m.luc).toLocaleDateString('vi-VN')} `, h('button', {type: 'button', class: 'nho', text: 'Gỡ', onclick: () => xoa(m.tg_id)})))) : h('p', {class: 'muted', text: 'Chưa gắn máy nào.'}),
      ...r.cho.map(c => h('div', {class: 'card'}, h('p', {}, 'Máy đang xin gắn: ', h('b', {text: c.ten})),
        h('button', {type: 'button', class: 'btn', text: 'Duyệt máy này', onclick: () => duyet(c)}), ' ', h('button', {type: 'button', class: 'nho', text: 'Từ chối', onclick: () => xoa(c.tg_id, true)}))),
      r.ma ? h('p', {}, 'Mã gắn: ', h('b', {class: 'big', text: r.ma}), ` (10 phút). Trên điện thoại: mở bot @${r.mini || '...'}, bấm Mở phiếu, chọn "Chủ (tra cứu hồ sơ)", nhập mã. Xong quay lại đây bấm Tải lại.`) : null,
      h('div', {}, h('button', {type: 'button', class: 'btn', text: r.ma ? 'Lấy mã khác' : 'Lấy mã gắn máy', onclick: layMa}), ' ', h('button', {type: 'button', class: 'nho', text: 'Tải lại', onclick: () => chay(vung, ve)})));
  };
  ve().catch(e => vung.replaceChildren(loi(e.message)));
  return card(h('h2', {text: 'Tra cứu trên Telegram'}), h('p', {class: 'sub', text: 'Nút ngắt toàn bộ Telegram nằm ở góc trên, cạnh tên anh (nút 🟢 Telegram).'}), vung);
}
async function manChoGhep() {
  await napTenHien();
  const cho = h('div', {});
  const veCho = async () => {
    const {cho: ds} = await api('GET', '/api/chu/giay-to-cho');
    cho.replaceChildren(ds.length ? await dsCho(ds, veCho) : h('p', {class: 'sub', text: 'Không có tin nào chờ ghép.'}));
  };
  await veCho();
  // Dò lại: mở chú thích ngay trên máy chủ (chủ), gửi lên để app tính lại mã KH/biến thể tên rồi tự ghép
  const doLai = nutGui('Dò lại mã KH cho tất cả', async () => {
    const {cho: ds} = await api('GET', '/api/chu/giay-to-cho?tat_ca=1');
    const out = [];
    for (const c of ds) { try { const nd = await C.moNiemPhong(c.env, 'chu', S.privChu); out.push({id: c.id, chu_thich: nd.chu_thich || ''}); } catch {} }
    let ghep = 0, con = 0;
    for (let i = 0; i < out.length; i += 500) { const r = await api('POST', '/api/chu/giay-to-cho-do-lai', {ds: out.slice(i, i + 500)}); ghep += r.ghep; con = r.con; }
    alert(`Đã ghép thêm ${ghep} mục. Còn ${con} mục chờ ghép tay.`);
    await veCho();
  });
  const ttOcr = h('p', {class: 'sub'});
  const docAnh = nutGui('Đọc chữ trên ảnh (bill, căn cước)', async () => {
    if (!confirm('Máy này sẽ mở khoá và đọc chữ từng ảnh đang chờ (chữ không lưu lại, chỉ dùng để dò khách). Mất khoảng 10-20 phút, giữ tab mở. Bắt đầu?')) return;
    const r = await docChuAnh(ttOcr);
    alert(`Đã đọc ${r.doc} bộ ảnh${r.bo ? ` (bỏ qua ${r.bo} bộ đã đọc lần trước)` : ''}, ghép thêm ${r.ghep} mục.${r.loi ? ` ${r.loi} bộ lỗi mạng, bấm lại để đọc bù.` : ''} Còn ${r.con} mục chờ ghép tay.`);
    await veCho();
  }, true);
  const kqLoc = h('div');
  const locBc = nutGui('Lọc ảnh báo cáo, KPI ghép nhầm', async () => {
    if (!confirm('Máy này sẽ đọc chữ các ảnh Javis đã tự ghép vào hồ sơ khách và tìm ảnh bảng báo cáo, KPI, doanh số. Mất khoảng 10-15 phút, giữ tab mở. Anh xem lại rồi mới bỏ. Bắt đầu?')) return;
    await locAnhBaoCao(ttOcr, kqLoc);
  }, true);
  return card(h('h2', {text: 'Chờ ghép tay'}), h('div', {class: 'actions'}, doLai, docAnh, locBc), ttOcr, kqLoc,
    h('p', {class: 'sub', text: 'Ảnh và tin chữ chưa nhận ra khách. Ghép tay 1 tin thì app nhớ SĐT trong tin đó và tự ghép các tin trả lời nó. Có thêm tên/SĐT từ sheet thì app tự thử ghép lại.'}), cho);
}
// Đọc chữ trên ảnh ngay trong trình duyệt (Tesseract, tự host ở /ocr): ảnh không rời máy, chỉ gửi chữ lên để máy chủ tính HMAC dò khách rồi bỏ
let OCR = null;
const napScript = src => new Promise((ok, loi) => { const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = () => loi(new Error('Không tải được ' + src)); document.head.append(t); });
async function moOcr() {
  if (OCR) return OCR;
  if (!window.Tesseract) await napScript('/ocr/tesseract.min.js');
  OCR = await window.Tesseract.createWorker(['vie', 'eng'], 1, {workerPath: '/ocr/worker.min.js', corePath: '/ocr/', langPath: '/ocr', workerBlobURL: false, gzip: true});
  return OCR;
}
// Ảnh chụp bảng báo cáo nội bộ (KPI, doanh số team...) không phải giấy tờ của khách
const KHONG_DAU = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const TU_BAO_CAO = ['kpi', 'doanh so', 'dat duoc', 'tong luot', 'trung binh bill', 'bao cao', 'chi tieu', 'luot khach', 'doanh thu', 'ty le chot', 'tong ket'];
const laBaoCao = t => { const k = KHONG_DAU(t); return TU_BAO_CAO.filter(w => k.includes(w)).length >= 2; };
async function locAnhBaoCao(tt, noi) {
  tt.textContent = 'Đang tải bộ đọc chữ...';
  let w = await moOcr(), n = 0;
  const {anh: ids} = await api('GET', '/api/chu/anh-tu-dong');
  const thay = [];
  for (const id of ids) {
    try {
      const nd = await C.moNiemPhong((await api('GET', '/api/anh/' + id)).env, 'chu', S.privChu);
      if (String(nd.src || '').startsWith('data:image/')) {
        if (++n % 40 === 0) { await w.terminate().catch(() => {}); OCR = null; w = await moOcr(); }
        if (laBaoCao((await w.recognize(nd.src)).data.text)) thay.push({id, src: nd.src});
      }
    } catch {}
    tt.textContent = `Đã xem ${n}/${ids.length} ảnh, thấy ${thay.length} ảnh giống bảng báo cáo...`;
  }
  tt.textContent = '';
  if (!thay.length) { noi.replaceChildren(h('p', {class: 'sub', text: `Đã xem ${n} ảnh, không thấy ảnh bảng báo cáo nào.`})); return; }
  const hop = thay.map(x => h('input', {type: 'checkbox', checked: true}));
  const nut = nutGui(`Bỏ các ảnh đã chọn`, async () => {
    const chon = thay.filter((x, i) => hop[i].checked).map(x => x.id);
    if (!chon.length || !confirm(`Bỏ hẳn ${chon.length} ảnh khỏi app? Không lấy lại được.`)) return;
    const r = await api('POST', '/api/chu/bo-anh', {anh: chon});
    noi.replaceChildren(h('p', {class: 'sub', text: `Đã bỏ ${r.anh} ảnh (${r.muc} mục chỉ có ảnh đó cũng bỏ luôn).`}));
  });
  noi.replaceChildren(h('p', {class: 'sub', text: `Thấy ${thay.length} ảnh giống bảng báo cáo, KPI. Bỏ tick ảnh nào vẫn cần giữ, rồi bấm bỏ.`}),
    h('div', {class: 'imgs'}, thay.map((x, i) => h('figure', {}, h('img', {src: x.src, alt: '', class: 'phongto', onclick: e => xemAnh(e.currentTarget)}), h('label', {}, hop[i], ' Bỏ')))),
    nut);
}
async function docChuAnh(tt) {
  tt.textContent = 'Đang tải bộ đọc chữ (khoảng 12MB, lần đầu hơi lâu)...';
  let w = await moOcr(), soAnh = 0;
  // Nhớ các bộ đã đọc xong (chỉ lưu số id trên máy này) để trang bị tải lại thì đọc tiếp, không đọc lại từ đầu
  const KHOA_DA = 'ocr_da_doc';
  const daDoc = new Set(JSON.parse(localStorage.getItem(KHOA_DA) || '[]'));
  const {cho: tatCa} = await api('GET', '/api/chu/giay-to-cho?tat_ca=1&anh=1');
  const ds = tatCa.filter(c => !c.da_doc && !daDoc.has(c.id));
  if (!ds.length) { tt.textContent = ''; return {doc: 0, ghep: 0, con: (await api('GET', '/api/chu/thong-ke')).cho ?? '?', loi: 0, bo: tatCa.length}; }
  let doc = 0, ghep = 0, con = 0, lo = [];
  let loi = 0;
  const hong = [];
  // Mạng chập chờn: thử lại 3 lần, vẫn hỏng thì để dành gửi lại ở cuối
  const guiLo = async (x) => {
    for (let lan = 0; lan < 3; lan++) {
      try {
        const r = await api('POST', '/api/chu/giay-to-cho-do-lai', {ds: x, ocr: true}); ghep += r.ghep; con = r.con;
        for (const y of x) daDoc.add(y.id);
        localStorage.setItem(KHOA_DA, JSON.stringify([...daDoc]));
        return true;
      }
      catch (e) { if (e.code === 401) throw e; await new Promise(ok => setTimeout(ok, 3000 * (lan + 1))); }
    }
    return false;
  };
  const gui = async () => {
    if (!lo.length) return;
    const x = lo; lo = [];
    if (!(await guiLo(x))) { hong.push(x); loi += x.length; }
  };
  for (const c of ds) {
    let chu = '';
    try { chu = (await C.moNiemPhong(c.env, 'chu', S.privChu)).chu_thich || ''; } catch {}
    const doan = [];
    for (const id of c.anh.slice(0, 4)) {
      try {
        const nd = await C.moNiemPhong((await api('GET', '/api/anh/' + id)).env, 'chu', S.privChu);
        if (!String(nd.src || '').startsWith('data:image/')) continue;
        // Bộ đọc chữ phình bộ nhớ dần: cứ 40 ảnh mở lại một lần để trình duyệt không tự tải lại trang
        if (++soAnh % 40 === 0) { await w.terminate().catch(() => {}); OCR = null; w = await moOcr(); }
        const chu = (await w.recognize(nd.src)).data.text || '';
        if (!laBaoCao(chu)) doan.push(chu);
      } catch {}
    }
    // Bỏ số căn cước 12 chữ số trước khi gửi
    const ocr = doan.join('\n').replace(/(?<!\d)\d{12}(?!\d)/g, ' ');
    lo.push({id: c.id, chu_thich: [chu, ocr].filter(Boolean).join('\n')});
    doc++; tt.textContent = `Đã đọc ${doc}/${ds.length} bộ ảnh, ghép thêm ${ghep}${loi ? `, ${loi} bộ lỗi` : ''}...`;
    if (lo.length >= 25) await gui();
  }
  await gui();
  for (const x of hong.splice(0)) { tt.textContent = 'Gửi lại các bộ lỗi...'; if (await guiLo(x)) loi -= x.length; }
  tt.textContent = '';
  return {doc, ghep, con, loi, bo: tatCa.length - ds.length};
}
const TEP_TOI_DA = 60e6;
const docDataUrl = (file, mime) => new Promise((ok, loi) => {
  const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^;,]*/, 'data:' + mime)); r.onerror = () => loi(r.error); r.readAsDataURL(file);
});
function manNapDuLieu() {
  const fi = h('input', {type: 'file', multiple: true});
  fi.webkitdirectory = true;
  const tt = h('p', {class: 'sub'});
  const fN = h('form', {}, h('h2', {text: 'Nạp lịch sử nhóm Telegram'}),
    h('p', {class: 'sub', text: 'Trên Telegram Desktop: mở nhóm, bấm ⋮ → Export chat history, tick Photos, Files, Voice messages, Videos, Video messages, kéo giới hạn dung lượng lên tối đa, chọn định dạng Machine-readable JSON. Sau đó chọn thư mục vừa xuất ở đây. Ảnh, ghi âm, video được mã hoá ngay trên máy này rồi mới gửi (mỗi tệp tối đa 60MB); bộ đã nạp sẽ tự bỏ qua.'}),
    fi, tt);
  fN.append(nutGui('Nạp vào app', async () => {
    const files = [...fi.files];
    const rj = files.find(f => f.name === 'result.json');
    if (!rj) throw new Error('Không thấy file result.json trong thư mục đã chọn');
    const goc = (rj.webkitRelativePath || 'result.json').slice(0, -'result.json'.length);
    const theoDuong = new Map(files.map(f => [(f.webkitRelativePath || f.name).slice(goc.length), f]));
    const j = JSON.parse(await rj.text());
    const tenGui = {}, mimeTep = {}, MEDIA = {voice_message: 'audio/ogg', audio_file: 'audio/mpeg', video_file: 'video/mp4', video_message: 'video/mp4'};
    const tin = (j.messages || []).filter(m => m.type === 'message').map(m => {
      const from = m.from_id || m.from || '?'; tenGui[from] = m.from || from;
      let tep = null;
      if (m.photo) { tep = m.photo; mimeTep[tep] = 'image/jpeg'; }
      else if (m.file && (/^(image|audio|video)\//.test(m.mime_type || '') || MEDIA[m.media_type])) { tep = m.file; mimeTep[tep] = m.mime_type || MEDIA[m.media_type]; }
      return {id: m.id, from, luc: Number(m.date_unixtime) * 1000 || Date.parse(m.date), anh: tep && theoDuong.has(tep) ? tep : null, text: GT.textTin(m.text), cha: m.reply_to_message_id ?? null};
    });
    const bo = GT.gomBo(tin);
    bo.sort((a, b) => a.luc - b.luc);
    let ghep = 0, choN = 0, trung = 0, boQua = 0, xong = 0, loiN = 0, ke = 0;
    // Gửi lại khi mạng chập chờn hoặc app đang khởi động lại (5xx); lỗi 4xx (sai dữ liệu, tab cũ) thì dừng ngay
    const guiLai = async body => {
      for (let lan = 0; ; lan++) {
        try { return await api('POST', '/api/chu/giay-to', body); }
        catch (e) { if ((e.code && e.code < 500) || lan >= 5) throw e; await new Promise(r => setTimeout(r, 2000 * (lan + 1))); }
      }
    };
    const mot = async b => {
      const anh = [], boLo = [];
      for (const p of b.anh) {
        const file = theoDuong.get(p), mime = mimeTep[p] || file.type;
        if (mime.startsWith('image/')) { anh.push(await C.niemPhong({src: await nenAnh(file)}, {chu: S.pubs.chu})); continue; }
        if (file.size > TEP_TOI_DA) { boLo.push(`${file.name} ${Math.round(file.size / 1e6)}MB`); continue; }
        anh.push(await C.niemPhong({src: await docDataUrl(file, mime), ten: file.name}, {chu: S.pubs.chu}));
      }
      const chuThich = [b.chu_thich, boLo.length ? `[Bỏ ${boLo.length} tệp quá ${TEP_TOI_DA / 1e6}MB: ${boLo.join(', ')}]` : ''].filter(Boolean).join('\n');
      const r = await guiLai({chat: String(j.id || '0'), khoa: String(b.khoa), luc: b.luc, chu_thich: chuThich, nguoi_gui: tenGui[b.from], anh,
        nguon: j.name || 'Nhóm Telegram', pb: GT.PHIEN_BAN, cha: b.cha != null ? String(b.cha) : ''});
      r.trung ? trung++ : r.bo_qua ? boQua++ : r.ghep ? ghep++ : choN++;
    };
    // 3 bộ chạy song song: bộ này đang gửi thì bộ sau đã nén + niêm phong xong
    const tho = async () => {
      while (ke < bo.length) {
        const b = bo[ke++];
        try { await mot(b); } catch (e) { if (e.code && e.code < 500) throw e; loiN++; }
        tt.textContent = `Đã có ${trung}, đang nạp ${++xong}/${bo.length} bộ còn lại...${loiN ? ` (${loiN} bộ lỗi mạng, nạp lại sau sẽ tự bù)` : ''}`;
      }
    };
    tt.textContent = 'Đang kiểm tra bộ nào đã có...';
    const {da} = await api('POST', '/api/chu/giay-to-da', {chat: String(j.id || '0'), khoa: bo.map(b => String(b.khoa))});
    const daCo = new Set(da); trung = daCo.size;
    const tong = bo.length; bo.splice(0, bo.length, ...bo.filter(b => !daCo.has(String(b.khoa))));
    tt.textContent = `${trung}/${tong} bộ đã có, nạp ${bo.length} bộ còn lại...`;
    await Promise.all([tho(), tho(), tho()]);
    tt.textContent = `Xong ${bo.length} mục: ${ghep} ghép tự động, ${choN} chờ ghép tay, ${trung} đã có từ trước, ${boQua} tin ngắn bỏ qua${loiN ? `, ${loiN} bộ lỗi mạng (bấm nạp lại để bù)` : ''}.`;
  }));
  return [card(fN), card(h('h2', {text: 'Chuyển tiếp từng tin'}), h('p', {class: 'sub', text: 'Mở chat riêng với bot @kho_tl_2612_bot, chuyển tiếp tin từ nhóm sang. Bot báo lại đã lưu vào khách nào hoặc đang chờ ghép.'}))];
}
async function manTraLog() {
  const {log} = await api('GET', '/api/chu/tra-log');
  return card(h('h2', {text: 'Nhật ký bác sĩ tra cứu'}), h('p', {class: 'sub', text: 'Mỗi lần tra theo mã KH. Dòng "bị chặn" là lúc vượt giới hạn trong ngày.'}),
    bang([['Lúc', d => gio(d.luc)], ['Người tra', d => d.ten_hien || d.username], ['Mã KH', d => d.ma_kh], ['Số phiếu', d => d.so_phieu], ['', d => d.vuot ? 'bị chặn' : '']], log));
}
async function manNhatKy() {
  const {log} = await api('GET', '/api/chu/nhat-ky');
  return card(h('h2', {text: 'Nhật ký hệ thống'}), h('p', {class: 'sub', text: '500 sự kiện gần nhất: đăng nhập, gửi phiếu, đổi mật khẩu...'}),
    bang([['Lúc', d => gio(d.luc)], ['Tài khoản', d => d.username || '-'], ['Việc', d => d.hanh_dong], ['Chi tiết', d => d.chi_tiet], ['IP', d => d.ip]], log));
}
async function manCanhBao() {
  const r = await api('GET', '/api/chu/canh-bao'), c = r.cfg;
  const dem = Object.fromEntries(r.dem.map(x => [x.loai, x.n]));
  const o = {xem_gio: nhap({type: 'number', value: c.xem_gio, min: 10, max: 1000}), tu_choi_gio: nhap({type: 'number', value: c.tu_choi_gio, min: 3, max: 200}),
    dem_tu: nhap({type: 'number', value: c.dem_tu, min: 0, max: 23}), dem_den: nhap({type: 'number', value: c.dem_den, min: 0, max: 23})};
  const ipMoi = h('input', {type: 'checkbox'}); ipMoi.checked = c.ip_moi;
  const tb = h('div', {class: 'muted'});
  return h('div', {},
    card(h('h2', {text: 'Cảnh báo truy cập bất thường'}),
      h('p', {class: 'sub', text: 'Bot nhắn riêng anh khi nhân sự (trừ chủ) có dấu hiệu lạ. Tin không chứa tên hay SĐT khách.'}),
      h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'}, h('tbody', {}, Object.entries(r.loai_ten).map(([k, t]) => h('tr', {}, h('td', {text: t}), h('td', {class: 'so', text: String(dem[k] || 0) + ' lần / 30 ngày'})))))),
      h('h3', {text: 'Ngưỡng'}),
      truong('Mở hồ sơ, ảnh, giấy tờ quá bao nhiêu lần trong 1 giờ', o.xem_gio),
      truong('Bị chặn quyền quá bao nhiêu lần trong 1 giờ', o.tu_choi_gio),
      truong('Giờ đêm bắt đầu (0-23)', o.dem_tu), truong('Giờ đêm kết thúc (0-23)', o.dem_den),
      h('label', {}, ipMoi, ' Báo khi đăng nhập từ địa chỉ mạng chưa từng dùng'),
      h('div', {}, h('button', {class: 'btn', type: 'button', text: 'Lưu ngưỡng', onclick: async () => {
        try { await api('POST', '/api/chu/canh-bao/cfg', {xem_gio: +o.xem_gio.value, tu_choi_gio: +o.tu_choi_gio.value, dem_tu: +o.dem_tu.value, dem_den: +o.dem_den.value, ip_moi: ipMoi.checked}); tb.textContent = 'Đã lưu.'; }
        catch (e) { tb.textContent = e.message; } }}), tb)),
    card(h('h2', {text: 'Lịch sử cảnh báo'}), r.ds.length ? bang([['Lúc', d => gio(d.luc)], ['Loại', d => r.loai_ten[d.loai] || d.loai], ['Nhân sự', d => d.ten || '-'], ['Chi tiết', d => d.noi_dung], ['IP', d => d.ip || '']], r.ds) : h('p', {class: 'muted', text: 'Chưa có cảnh báo nào.'})));
}
// ---------- Chấm ghi âm (Gemini) ----------
const TEN_LOAI_CHAM = {tele: 'Tele', tu_van: 'Tư vấn', khong_ro: 'Không rõ loại'};
function veKqCham(kq) {
  const loi = kq.loi || [], nang = loi.filter(x => x.muc_do === 'nang').length;
  const ds = (tieuDe, arr, cls) => arr?.length ? h('div', {class: 'cham-muc'}, h('b', {text: tieuDe}), h('ul', {class: cls}, arr.map(x => h('li', {}, x)))) : null;
  return h('div', {class: 'cham-kq'},
    h('div', {class: 'cham-dau ' + (nang ? 'xau' : loi.length ? 'vua' : 'tot')},
      h('b', {text: `Chấm: ${kq.diem ?? '?'}/10`}), ` · ${loi.length ? loi.length + ' lỗi' + (nang ? ` (${nang} nặng)` : '') : 'không lỗi'} · ${TEN_LOAI_CHAM[kq.loai] || ''}${kq.nhan_vien ? ' · ' + kq.nhan_vien : ''}`),
    h('p', {}, h('b', {text: 'Tóm tắt: '}), kq.tom_tat || ''),
    kq.nhu_cau_khach ? h('p', {}, h('b', {text: 'Nhu cầu khách: '}), kq.nhu_cau_khach) : null,
    kq.ket_qua ? h('p', {}, h('b', {text: 'Kết quả: '}), kq.ket_qua) : null,
    kq.bac_si?.length ? h('div', {class: 'cham-muc'}, h('b', {text: 'Bác sĩ được nhắc'}), h('ul', {}, kq.bac_si.map(b => h('li', {},
      h('b', {text: (b.thoi_diem ? `[${b.thoi_diem}] ` : '') + `BS ${b.ten} · ${({mo: 'mổ', lam: 'làm', tu_van: 'tư vấn', khac: 'nhắc tên'})[b.vai_tro] || ''}`}),
      b.trich_dan ? h('div', {class: 'hint', text: '"' + b.trich_dan + '"'}) : null)))) : null,
    loi.length ? h('div', {class: 'cham-muc'}, h('b', {text: 'Lỗi'}), h('ul', {class: 'cham-loi'}, loi.map(x => h('li', {class: x.muc_do === 'nang' ? 'nang' : ''},
      h('b', {text: (x.thoi_diem ? `[${x.thoi_diem}] ` : '') + (x.quy_dinh || '')}), x.giai_thich ? ': ' + x.giai_thich : '',
      x.trich_dan ? h('div', {class: 'hint', text: '"' + x.trich_dan + '"'}) : null)))) : null,
    ds('Điểm tốt', kq.diem_tot), ds('Gợi ý', kq.goi_y),
    h('div', {class: 'hint', text: `Chấm bằng ${kq.model || 'Gemini'} lúc ${kq.luc_cham ? gio(kq.luc_cham) : '?'}`}));
}
async function veCham(box, maTep) {
  try {
    const r = (await api('GET', '/api/cham?ids=' + encodeURIComponent(maTep))).ds[0];
    if (!r) { box.replaceChildren(h('span', {class: 'hint', text: 'Bản ghi âm này chưa được chấm (lúc nhận chưa bật chấm Gemini).'})); return; }
    if (r.trang_thai === 'xong' && r.env) { box.replaceChildren(veKqCham(await C.moNiemPhong(r.env, 'chu', S.privChu))); return; }
    box.replaceChildren(h('span', {class: 'hint', text: r.trang_thai === 'loi' ? 'Chấm lỗi: ' + (r.loi || '') : 'Đang chờ Gemini chấm, xem lại sau ít phút.'}),
      r.trang_thai === 'loi' && S.me?.role === 'chu' ? h('button', {class: 'btn sec small', type: 'button', text: 'Chấm lại', onclick: async () => { await api('POST', '/api/chu/cham/lai', {ma_tep: maTep}); veCham(box, maTep); }}) : null);
  } catch (e) { box.replaceChildren(h('span', {class: 'hint', text: 'Không tải được kết quả chấm: ' + e.message})); }
}
// ---------- lịch sử nhóm Thu Chi Cổ Đông (chỉ lưu và tra, thu chi vẫn làm trên Telegram) ----------
function manThuChi() {
  // Giống khung chat Telegram: mở ra 20 tin mới nhất, cuộn lên hoặc bấm nút để tải thêm tin cũ
  const SO_TIN = 20;
  const oTim = h('input', {type: 'search', placeholder: 'Lọc trong các tin đang hiện (chữ, người gửi, số tiền)...'});
  const khung = h('div', {class: 'tg-khung'}), dem = h('span', {class: 'muted'});
  const mau = ['#e17076', '#7bc862', '#65aadd', '#a695e7', '#ee7aae', '#6ec9cb', '#faa774', '#3c8fd6'];
  const mauCua = t => mau[[...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % mau.length];
  const gio = t => new Date(t).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'});
  const toMau = (el, k, v) => { el.style[k] = v; return el; }; // CSP chặn style viết trong thẻ, đặt qua JS
  // Ảnh chỉ tải khi cuộn tới, đỡ lag
  const quan = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; quan.unobserve(e.target);
    moAnh(e.target._anh, e.target).then(() => e.target.querySelectorAll('img').forEach(im => delete im.dataset.anhId));
  }), {root: khung, rootMargin: '300px'});
  let muc = [], luot = 0, hetCu = false;
  const luoiCua = new Map(); // khung ảnh đã dựng theo tin: vẽ lại (tải thêm, lọc) không phải tải và giải mã ảnh lại
  const giaiMa = r => Promise.all(r.muc.map(async m => {
    let nd; try { nd = await C.moNiemPhong(m.env, 'chu', S.privChu); } catch { nd = {chu_thich: 'Không giải mã được'}; }
    const chu = String(nd.chu_thich || '');
    return {...m, nd, tim: [chu, chu.replace(/[.,\s]/g, ''), nd.nguoi_gui].filter(Boolean).join(' ').toLowerCase()};
  }));
  const nutCu = h('button', {type: 'button', class: 'tg-them', text: `Tải thêm ${SO_TIN} tin cũ hơn`, onclick: () => taiCu()});
  const veDs = (giuCuon) => {
    const q = oTim.value.trim().toLowerCase();
    const x = muc.filter(m => !q || m.tim.includes(q));
    dem.textContent = `Đang hiện ${x.length} tin${q ? ' khớp' : ''} · ${x.reduce((a, m) => a + m.anh.length, 0)} ảnh`;
    const cao = khung.scrollHeight - khung.scrollTop;
    const con = [];
    if (!q) con.push(hetCu ? h('p', {class: 'tg-trong', text: 'Đã tới tin đầu tiên.'}) : nutCu);
    if (!x.length) con.push(h('p', {class: 'tg-trong', text: q ? 'Không có tin khớp.' : 'Chưa có tin nào được lưu.'}));
    let truoc = null, ngayTruoc = null;
    for (const m of x) {
      if (m.ngay !== ngayTruoc) { con.push(h('div', {class: 'tg-ngay'}, h('span', {text: m.ngay.split('-').reverse().join('/')}))); ngayTruoc = m.ngay; truoc = null; }
      const ten = m.nd.nguoi_gui || '?', lienTiep = truoc === ten; truoc = ten;
      let luoi = null;
      if (m.anh.length) { luoi = luoiCua.get(m.khoa); if (!luoi) { luoi = h('div', {class: 'tg-anh' + (m.anh.length === 1 ? ' mot' : '')}); luoi._anh = m.anh; quan.observe(luoi); luoiCua.set(m.khoa, luoi); } }
      con.push(h('div', {class: 'tg-tin' + (lienTiep ? ' lien' : '')},
        lienTiep ? h('div', {class: 'tg-av an'}) : toMau(h('div', {class: 'tg-av', text: ten.trim().slice(0, 1).toUpperCase()}), 'background', mauCua(ten)),
        h('div', {class: 'tg-bong'},
          lienTiep ? null : toMau(h('div', {class: 'tg-ten', text: ten}), 'color', mauCua(ten)),
          luoi,
          m.nd.chu_thich ? h('div', {class: 'tg-chu', text: m.nd.chu_thich}) : null,
          !m.anh.length && !m.nd.chu_thich ? h('div', {class: 'tg-chu muted', text: m.nd.tu_ban_xuat ? 'Tin ảnh, ảnh chưa nạp' : 'Tin không có chữ'}) : null,
          h('div', {class: 'tg-gio', text: (m.nd.da_sua ? 'đã sửa ' : '') + gio(m.luc)}))));
    }
    khung.replaceChildren(...con);
    khung.scrollTop = giuCuon ? khung.scrollHeight - cao : khung.scrollHeight; // như Telegram: mở ra ở tin mới nhất
  };
  const dangTai = () => { khung.replaceChildren(h('p', {class: 'tg-trong', text: 'Đang tải...'})); dem.textContent = ''; };
  const baoLoi = (n, e) => { if (n === luot) khung.replaceChildren(h('p', {class: 'tg-trong', text: 'Lỗi: ' + e.message})); };
  const taiMoi = async () => {
    const n = ++luot; hetCu = false; dangTai();
    try {
      const ds = await giaiMa(await api('GET', `/api/thuchi?truoc=${Date.now() + 864e5}&n=${SO_TIN}`));
      if (n !== luot) return; hetCu = ds.length < SO_TIN; muc = ds.sort((a, b) => a.luc - b.luc); veDs();
    } catch (e) { baoLoi(n, e); }
  };
  const taiCu = async () => {
    if (!muc.length) return;
    const n = luot; nutCu.disabled = true; nutCu.textContent = 'Đang tải...';
    try {
      const ds = await giaiMa(await api('GET', `/api/thuchi?truoc=${muc[0].luc}&n=${SO_TIN}`));
      if (n !== luot) return; hetCu = ds.length < SO_TIN; muc = [...ds.sort((a, b) => a.luc - b.luc), ...muc]; veDs(true);
    } catch (e) { alert(e.message); }
    nutCu.disabled = false; nutCu.textContent = `Tải thêm ${SO_TIN} tin cũ hơn`;
  };
  // Nhảy tới 1 ngày: hiện cả ngày đó, cuộn lên vẫn tải tiếp tin cũ hơn
  const oNgay = h('input', {type: 'date', max: new Date().toLocaleDateString('en-CA')});
  const taiNgay = async () => {
    const d = oNgay.value; if (!d) return taiMoi();
    const n = ++luot; hetCu = false; dangTai();
    try {
      let ds = await giaiMa(await api('GET', `/api/thuchi?tu=${d}&den=${d}`));
      if (!ds.length) ds = await giaiMa(await api('GET', `/api/thuchi?truoc=${Date.parse(d + 'T23:59:59+07:00')}&n=${SO_TIN}`));
      if (n !== luot) return; muc = ds.sort((a, b) => a.luc - b.luc); veDs();
      const dau = [...khung.querySelectorAll('.tg-ngay')].find(x => x.textContent === d.split('-').reverse().join('/'));
      khung.scrollTop = dau ? dau.offsetTop - khung.offsetTop - 4 : 60;
    } catch (e) { baoLoi(n, e); }
  };
  oNgay.addEventListener('change', taiNgay);
  const thanh = h('div', {class: 'tg-thanh'}, h('span', {text: 'Tới ngày:'}), oNgay,
    h('button', {type: 'button', class: 'btn sec small', text: 'Tin mới nhất', onclick: () => { oNgay.value = ''; taiMoi(); }}));
  let henTim = 0; oTim.addEventListener('input', () => { clearTimeout(henTim); henTim = setTimeout(() => veDs(), 250); });
  // Cuộn lên sát đầu khung là tự tải tiếp tin cũ, giống Telegram
  khung.addEventListener('scroll', () => { if (khung.scrollTop < 40 && !hetCu && !nutCu.disabled && muc.length && !oTim.value.trim() && nutCu.isConnected) taiCu(); });
  taiMoi();
  return [card(h('h2', {text: 'Nhóm Thu Chi Cổ Đông'}), h('p', {class: 'sub', text: `Bản lưu lịch sử nhóm, chỉ chủ và quản lý xem được. Mở ra là tin mới nhất, cuộn lên trên (hoặc bấm "Tải thêm") để xem tiếp tin cũ hơn. Chọn ngày để nhảy tới ngày đó.`}), thanh, oTim, dem, khung),
    S.me.role === 'chu' ? card(oNapThuChi()) : null].filter(Boolean);
}
// ---------- ảnh đại diện vật tư: ảnh nhỏ đầu dòng, bấm phóng to; kho/chủ/quản lý thêm, đổi, xoá ----------
const coSuaAnhVt = () => ['chu', 'quanly', 'kho'].includes(S.me?.role) || !!S.me?.tp_kho;
async function thuNhoAnh(file, max, cl) {
  const bmp = await createImageBitmap(file), tl = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * tl); cv.height = Math.round(bmp.height * tl);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
  return cv.toDataURL('image/jpeg', cl);
}
const doiAnhVtTrenTrang = v => { const id = v.vt_id ?? v.id; for (const e of document.querySelectorAll(`[data-vt-anh="${id}"]`)) e.replaceWith(anhNhoVt(v, e.classList.contains('to'))); };
function chonAnhVt(v) {
  const i = h('input', {type: 'file', accept: 'image/*', class: 'an-file'});
  i.addEventListener('change', async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    try {
      const r = await api('POST', `/api/kho/vt/${v.vt_id ?? v.id}/anh`, {nho: await thuNhoAnh(f, 240, 0.8), lon: await thuNhoAnh(f, 1200, 0.85)});
      v.anh_v = r.anh_v; doiAnhVtTrenTrang(v);
    } catch (e) { alert(e.message); }
  });
  document.body.append(i); i.click();
}
function xemAnhVt(v) {
  const id = v.vt_id ?? v.id, dong = () => { lop.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') dong(); };
  const lop = h('div', {class: 'vt-lon', onclick: e => { if (e.target === lop) dong(); }},
    h('img', {src: `/api/kho/vt/${id}/anh?c=lon&v=${v.anh_v}`, alt: v.ten || ''}),
    h('div', {class: 'ten', text: (v.ten || '') + (v.dvt ? ` (${v.dvt})` : '')}),
    h('div', {class: 'kho-nav'},
      coSuaAnhVt() ? h('button', {type: 'button', class: 'btn small', text: 'Đổi ảnh', onclick: () => { dong(); chonAnhVt(v); }}) : null,
      coSuaAnhVt() ? h('button', {type: 'button', class: 'btn sec small', text: 'Xoá ảnh', onclick: async () => {
        if (!confirm('Xoá ảnh của ' + (v.ten || 'món này') + '?')) return;
        try { await api('POST', `/api/kho/vt/${id}/anh`, {xoa: true}); v.anh_v = null; doiAnhVtTrenTrang(v); dong(); } catch (e) { alert(e.message); } }}) : null,
      h('button', {type: 'button', class: 'btn sec small', text: 'Đóng', onclick: dong})));
  document.addEventListener('keydown', esc); document.body.append(lop);
}
function anhNhoVt(v, to = false) {
  const id = v.vt_id ?? v.id, sua = coSuaAnhVt();
  const el = v.anh_v ? h('img', {class: 'vt-anh' + (to ? ' to' : ''), src: `/api/kho/vt/${id}/anh?c=nho&v=${v.anh_v}`, alt: '', loading: 'lazy', title: 'Bấm để phóng to', 'data-vt-anh': id})
    : h('span', {class: 'vt-anh trong' + (to ? ' to' : '') + (sua ? ' them' : ''), text: sua ? '+' : (v.ten || '?').trim().charAt(0).toUpperCase(), title: sua ? 'Thêm ảnh cho món này' : '', 'data-vt-anh': id});
  el.addEventListener('click', e => { if (!v.anh_v && !sua) return; e.preventDefault(); e.stopPropagation(); v.anh_v ? xemAnhVt(v) : chonAnhVt(v); });
  return el;
}
// ---------- phiếu đề xuất xuất kho: nhân viên tích online, kho bấm Đã xuất ----------
const TT_PHIEU = {cho_duyet: 'Chờ duyệt', tu_choi: 'Bị từ chối', cho_xuat: 'Chờ kho xuất', da_xuat: 'Đã xuất', da_dung: 'Đã ghi nhận', huy: 'Đã huỷ'};
function manPhieuKho() {
  const nav = h('div', {class: 'kho-nav'}), noi = h('div', {});
  let tab = 'lap', dl = null;
  const ve = async () => {
    dl = await api('GET', '/api/kho/mau');
    const tt0 = await api('GET', '/api/kho/de-xuat?trang_thai=cho_xuat&n=1'), cho = tt0.cho_xuat, choD = tt0.cho_duyet;
    nav.replaceChildren(...[['lap', 'Lập phiếu'], S.me.role === 'chu' ? ['duyet', 'Chờ duyệt' + (choD ? ` (${choD})` : '')] : null, ['cho', (dl.xuat ? 'Chờ xuất' : 'Phiếu chờ của tôi') + (cho ? ` (${cho})` : '')], ['ds', dl.xuat ? 'Tất cả phiếu' : 'Phiếu đã gửi']].filter(Boolean)
      .map(([k, t]) => h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t, onclick: () => { tab = k; ve(); }})));
    noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'}));
    try { noi.replaceChildren(...[tab === 'lap' ? veLapPhieuKho(dl, () => { tab = 'cho'; ve(); }) : await veDsPhieuKho(dl, tab === 'cho' ? 'cho_xuat' : tab === 'duyet' ? 'cho_duyet' : '', ve)].flat()); }
    catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  ve();
  return [card(h('h2', {text: 'Phiếu xuất kho'}), h('p', {class: 'sub', text: 'Chọn mẫu phiếu, tích món cần lấy và điền số lượng, bấm Gửi. Phiếu gửi xong là trừ vào kho và kho thấy ngay để xuất đồ. Không ghi tên hay SĐT khách vào ghi chú, chỉ ghi mã KH.'}), nav), noi];
}
function veLapPhieuKho(dl, xong) {
  const mau = dl.mau.filter(m => !m.an && m.kieu !== 'cong_dv');
  if (!mau.length) return card(h('p', {class: 'muted', text: 'Chưa có mẫu phiếu nào. Chủ tạo mẫu ở Kho > Mẫu phiếu. Phiếu công dịch vụ gửi qua link.'}));
  const oMau = h('select', {}, mau.map(m => h('option', {value: m.id, text: `${m.ten} (${TEN_LOAI_KHO[m.loai]})`})));
  const f = h('form', {}), than = h('tbody', {}), oThem = h('input', {type: 'search', placeholder: '+ Tìm thêm món ngoài mẫu...'}), goiY = h('div', {class: 'kho-nav'});
  const them = h('div', {}, oThem, goiY);
  const dong = (vt, tich = false) => {
    const o = h('input', {inputmode: 'decimal', placeholder: vt.sl ? String(vt.sl) : 'SL', value: tich ? '1' : ''}), c = h('input', {type: 'checkbox', checked: tich ? true : null});
    c.addEventListener('change', () => { if (c.checked && !o.value) o.value = vt.sl || 1; if (!c.checked) o.value = ''; });
    o.addEventListener('input', () => { c.checked = !!o.value.trim(); });
    const tr = h('tr', {}, h('td', {}, h('label', {class: 'chk'}, c, anhNhoVt(vt), vt.ten)), h('td', {text: vt.dvt || ''}), h('td', {class: 'kho-o'}, o));
    tr.lay = () => ({vt_id: vt.vt_id ?? vt.id, sl: o.value.trim()});
    return tr;
  };
  const veMau = () => { const m = mau.find(x => String(x.id) === oMau.value); than.replaceChildren(...m.ds.map(dong)); };
  oThem.addEventListener('input', () => {
    const q = khongDauVN(oThem.value.trim()); if (!q) return goiY.replaceChildren();
    const co = new Set([...than.children].map(tr => String(tr.lay().vt_id)));
    goiY.replaceChildren(...dl.vt.filter(v => !co.has(String(v.id)) && khongDauVN(v.ten).includes(q)).slice(0, 8).map(v => h('button', {type: 'button', class: 'btn sec small', text: '+ ' + v.ten + (v.dvt ? ` (${v.dvt})` : ''), onclick: () => { than.append(dong(v, true)); oThem.value = ''; goiY.replaceChildren(); }})));
  });
  oMau.addEventListener('change', veMau); veMau();
  f.append(truong('Mẫu phiếu', oMau), h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Vật tư', 'ĐVT', 'Số lượng'].map(t => h('th', {text: t})))), than)), them,
    h('div', {class: 'row'}, h('div', {}, truong('Mã KH (nếu dùng cho khách)', nhap('ma_kh', {placeholder: 'KH12345'}))), h('div', {}, truong('Ghi chú', nhap('ghi_chu', {placeholder: 'vd ca mổ chiều, phòng 2'})))),
    nutGui('Gửi phiếu', () => chay(f, async () => {
      const ds = [...than.children].map(tr => tr.lay()).filter(x => x.sl);
      if (!ds.length) throw new Error('Chưa tích món nào');
      if (ds.some(x => !(Number(x.sl.replace(',', '.')) > 0))) throw new Error('Số lượng phải là số lớn hơn 0');
      const r = await api('POST', '/api/kho/de-xuat', {mau_id: +oMau.value, ma_kh: giaTri(f, 'ma_kh'), ghi_chu: giaTri(f, 'ghi_chu'), dong: ds});
      alert(`Đã gửi phiếu ${r.so}. Kho sẽ xuất theo phiếu này.`); xong();
    })));
  return card(f);
}
async function veDsPhieuKho(dl, tt, veLai) {
  const khung = h('div', {}); let cuoi = null;
  const nut = h('button', {type: 'button', class: 'btn sec', text: 'Tải thêm phiếu cũ hơn', onclick: () => tai()});
  const tai = async () => {
    const r = await api('GET', `/api/kho/de-xuat?n=30${tt ? '&trang_thai=' + tt : ''}${cuoi ? '&truoc=' + cuoi : ''}`);
    for (const ph of r.ds) khung.append(veMotPhieu(ph, dl, veLai));
    if (r.ds.length) cuoi = r.ds.at(-1).luc;
    nut.hidden = r.ds.length < 30;
    if (!khung.children.length) khung.append(card(h('p', {class: 'muted', text: tt ? 'Không có phiếu nào đang chờ.' : 'Chưa có phiếu nào.'})));
  };
  await tai();
  return [khung, nut];
}
function veMotPhieu(ph, dl, veLai) {
  const o = new Map(), song = ph.dong.filter(d => !d.huy);
  const choXuat = ph.trang_thai === 'cho_xuat' && dl.xuat, cdv = ph.kieu === 'cong_dv';
  const bangP = h('table', {class: 'phieu-bang'}, h('thead', {}, h('tr', {}, ['STT', 'Vật tư', cdv ? 'Loại' : null, 'ĐVT', 'SL', choXuat ? 'Thực xuất' : null].filter(Boolean).map(t => h('th', {text: t})))),
    h('tbody', {}, (cdv ? [...song].sort((a, b) => (a.loai === 'ban' ? 0 : 1) - (b.loai === 'ban' ? 0 : 1)) : song).map((d, i) => { const i2 = choXuat ? h('input', {inputmode: 'decimal', value: d.sl}) : null; if (i2) o.set(d.id, i2);
      return h('tr', {}, h('td', {text: String(i + 1)}), h('td', {text: d.ten || '?'}), cdv ? h('td', {text: d.loai === 'ban' ? 'Bán' : 'Dùng'}) : null, h('td', {text: d.dvt || ''}), h('td', {class: 'n', text: soKho(d.sl)}), i2 ? h('td', {class: 'kho-o'}, i2) : null); })));
  const daSua = ph.dong.filter(d => d.huy && !['huy', 'tu_choi'].includes(ph.trang_thai));
  return h('div', {class: 'card phieu ' + ph.trang_thai},
    h('div', {class: 'phieu-dau'}, h('b', {text: cdv ? 'PHIẾU CÔNG DỊCH VỤ' : 'PHIẾU ĐỀ XUẤT XUẤT KHO'}), h('span', {class: 'phieu-tt', text: TT_PHIEU[ph.trang_thai]})),
    h('div', {class: 'phieu-tt2', text: `Số ${ph.so} · gửi ${gio(ph.luc)}`}),
    cdv ? h('div', {}, h('div', {text: [`Ngày làm: ${ph.ngay.split('-').reverse().join('/')}`, ph.gio_vao ? `vào ${ph.gio_vao}` : '', ph.gio_ra ? `ra ${ph.gio_ra}` : ''].filter(Boolean).join(' · ')}),
      h('div', {}, h('b', {text: 'Dịch vụ: '}), ph.dich_vu || ''),
      h('div', {class: 'tbl'}, h('table', {class: 'phieu-bang'}, h('thead', {}, h('tr', {}, h('th', {text: 'Phân loại'}), h('th', {text: 'Người làm'}))),
        h('tbody', {}, (ph.cong || []).map(c => h('tr', {}, h('td', {text: c.vai}), h('td', {text: c.nguoi}))),
          ph.nguoi_ban ? h('tr', {}, h('td', {text: 'Người bán'}), h('td', {text: ph.nguoi_ban})) : null)))) : null,
    h('div', {class: 'muted', text: [`Người lập: ${ph.nguoi_lap}`, ph.mau_ten ? 'Mẫu: ' + ph.mau_ten : '', TEN_LOAI_KHO[ph.loai], ph.ma_kh ? 'Mã KH: ' + ph.ma_kh : ''].filter(Boolean).join(' · ')}),
    ph.ghi_chu ? h('div', {text: 'Ghi chú: ' + ph.ghi_chu}) : null,
    h('div', {class: 'tbl'}, bangP),
    daSua.length ? h('div', {class: 'muted', text: 'Kho đã sửa số: ' + daSua.map(d => `${d.ten} ${d.huy_ly_do.replace(/^Kho xuất /, '')}`).join('; ')}) : null,
    ph.trang_thai === 'da_xuat' ? h('div', {class: 'ok-box', text: `Đã xuất lúc ${gio(ph.xuat_luc)} · ${ph.nguoi_xuat}`}) : null,
    ph.trang_thai === 'huy' ? h('div', {class: 'err', text: 'Đã huỷ: ' + (ph.huy_ly_do || '')}) : null,
    ph.trang_thai === 'tu_choi' ? h('div', {class: 'err', text: `Bị từ chối: ${ph.huy_ly_do || ''} · ${ph.nguoi_duyet || ''}`}) : null,
    ph.trang_thai === 'cho_duyet' ? h('div', {class: 'muted', text: 'Phiếu gửi qua link, chưa trừ kho, chưa tính công. Trưởng bộ phận duyệt qua link duyệt, hoặc chủ duyệt ở đây.'}) : null,
    ph.nguoi_duyet && ph.trang_thai !== 'tu_choi' ? h('div', {class: 'muted', text: `Duyệt: ${ph.nguoi_duyet} lúc ${gio(ph.duyet_luc)}`}) : null,
    h('div', {class: 'row'},
      ph.trang_thai === 'cho_duyet' && ['chu', 'quanly'].includes(S.me.role) ? h('div', {}, nutGui('Duyệt', async () => { await api('POST', '/api/kho/de-xuat/duyet', {id: ph.id, ok: true}); veLai(); })) : null,
      ph.trang_thai === 'cho_duyet' && ['chu', 'quanly'].includes(S.me.role) ? h('div', {}, nutGui('Từ chối', async () => {
        const ly = prompt('Lý do từ chối?'); if (!ly) return;
        await api('POST', '/api/kho/de-xuat/duyet', {id: ph.id, ok: false, ly_do: ly}); veLai(); }, true)) : null,
      choXuat ? h('div', {}, nutGui('Đã xuất đồ', async () => {
        await api('POST', '/api/kho/de-xuat/xuat', {id: ph.id, dong: [...o].map(([id, i]) => ({id, sl: i.value.trim() || '0'}))}); veLai(); })) : null,
      (ph.trang_thai === 'cho_xuat' || (['chu', 'quanly'].includes(S.me.role) && !['huy', 'tu_choi', 'cho_duyet'].includes(ph.trang_thai))) ? h('div', {}, nutGui('Huỷ phiếu', async () => {
        const ly = prompt('Lý do huỷ phiếu? Số đã trừ sẽ được cộng lại vào kho.'); if (!ly) return;
        await api('POST', '/api/kho/de-xuat/huy', {id: ph.id, ly_do: ly}); veLai(); }, true)) : null));
}
// Chủ: tạo và sửa mẫu phiếu
async function veMauPhieuKho() {
  const dl = await api('GET', '/api/kho/mau');
  const f = h('form', {});
  const sua = m => {
    const chon = new Map((m?.ds || []).map(x => [x.vt_id, x.sl])), loaiCu = new Map((m?.ds || []).map(x => [x.vt_id, x.loai]));
    const oTim = h('input', {type: 'search', placeholder: 'Tìm vật tư...'}), than = h('tbody', {}), o = new Map();
    for (const v of dl.vt) {
      const c = h('input', {type: 'checkbox', checked: chon.has(v.id) || null}), sl = h('input', {inputmode: 'decimal', placeholder: 'mặc định', value: chon.get(v.id) || ''});
      const lo = h('select', {class: 'cdv-o'}, h('option', {value: 'dung', text: 'Dùng'}), h('option', {value: 'ban', text: 'Bán', selected: (loaiCu.get(v.id) || (v.nhom === 'Bán' ? 'ban' : '')) === 'ban' || null}));
      o.set(v.id, {c, sl, v, lo, tr: h('tr', {}, h('td', {}, h('label', {class: 'chk'}, c, v.ten + (v.dvt ? ` (${v.dvt})` : ''))), h('td', {class: 'muted', text: v.nhom || ''}), h('td', {}, lo), h('td', {class: 'kho-o'}, sl))});
    }
    const loc = () => { const q = khongDauVN(oTim.value.trim()); than.replaceChildren(...[...o.values()].filter(x => !q || khongDauVN(x.v.ten).includes(q) || x.c.checked).sort((a, b) => b.c.checked - a.c.checked).map(x => x.tr)); };
    oTim.addEventListener('input', loc); loc();
    const oKieu = h('select', {name: 'kieu'}, h('option', {value: 'thuong', text: 'Phiếu đề xuất xuất kho'}), h('option', {value: 'cong_dv', text: 'Phiếu công dịch vụ (ghi công + vật tư sau ca)', selected: m?.kieu === 'cong_dv' || null}));
    const oVai = h('input', {value: (m?.vai || ['Phẫu thuật viên', 'Phụ mổ chính', 'Chạy ngoài']).join(', ')}), khungVai = truong('Các vai ghi công (cách nhau dấu phẩy)', oVai);
    const oDsTen = h('textarea', {rows: 6, placeholder: 'Mỗi dòng 1 tên, vd:\nBS Hùng\nĐD Lan', value: (m?.nguoi || []).join('\n')});
    const khungTen = h('div', {}, h('p', {class: 'sub', text: 'Tên người làm lấy từ Danh sách nhân sự ở tab Bảng công (chung cho mọi mẫu).'}));
    const doiKieu = () => { const cd = oKieu.value === 'cong_dv'; khungVai.hidden = !cd; khungTen.hidden = !cd; for (const x of o.values()) x.lo.hidden = !cd; };
    oKieu.addEventListener('change', doiKieu);
    f.replaceChildren(h('h3', {text: m ? 'Sửa mẫu: ' + m.ten : 'Tạo mẫu phiếu mới'}), truong('Kiểu phiếu', oKieu), khungVai, khungTen,
      h('div', {class: 'row'}, h('div', {}, truong('Tên mẫu', nhap('ten', {value: m?.ten || '', placeholder: 'vd Vật tư phòng mổ trĩ'}))),
        h('div', {}, truong('Loại', h('select', {name: 'loai'}, ['dung', 'ban'].map(k => h('option', {value: k, text: TEN_LOAI_KHO[k], selected: k === (m?.loai || 'dung') || null})))))),
      h('p', {class: 'sub', text: 'Tích các món có trong phiếu. Ô bên phải là số mặc định khi nhân viên tích (bỏ trống thì là 1). Món đã tích luôn nằm trên cùng. Phiếu công dịch vụ: chọn món là Bán (sản phẩm bán) hay Dùng (vật tư phòng mổ).'}),
      oTim, h('div', {class: 'tbl kho-cuon'}, h('table', {}, h('tbody', {}, than))),
      m ? h('label', {class: 'chk'}, h('input', {type: 'checkbox', name: 'an', checked: m.an ? true : null}), 'Ẩn mẫu này (nhân viên không thấy nữa)') : null,
      nutGui('Lưu mẫu', () => chay(f, async () => {
        const ds = [...o].filter(([, x]) => x.c.checked).map(([id, x]) => ({vt_id: id, sl: x.sl.value.trim(), loai: x.lo.value}));
        await api('POST', '/api/kho/mau', {id: m?.id, ten: giaTri(f, 'ten'), loai: f.elements.loai.value, ds, an: f.elements.an?.checked, kieu: oKieu.value, vai: oVai.value.split(',').map(x => x.trim()).filter(Boolean), nguoi: oDsTen.value.split('\n').map(x => x.trim()).filter(Boolean)});
        alert('Đã lưu mẫu.'); const moi = await veMauPhieuKho(); f.closest('.kho-mau')?.replaceWith(...moi);
      })), m ? h('button', {type: 'button', class: 'btn sec small', text: 'Huỷ sửa', onclick: () => sua(null)}) : null);
    doiKieu();
    if (m) f.scrollIntoView({behavior: 'smooth'});
  };
  sua(null);
  return [h('div', {class: 'kho-mau'}, card(h('h2', {text: `Mẫu phiếu (${dl.mau.length})`}), h('p', {class: 'sub', text: 'Nhân viên (tài khoản Kho, Lễ tân, Bác sĩ) mở tab Phiếu kho, chọn mẫu, tích món và gửi. Bấm 1 mẫu để sửa.'}),
    dl.mau.length ? dl.mau.map(m => h('div', {class: 'kho-cho kho-dong' + (m.an ? ' kho-huy' : ''), onclick: () => sua(m)}, h('b', {text: m.ten}), h('span', {class: 'muted', text: ` · ${m.kieu === 'cong_dv' ? 'Công dịch vụ' : TEN_LOAI_KHO[m.loai]} · ${m.ds.length} món: ${m.ds.slice(0, 8).map(x => x.ten).join(', ')}${m.ds.length > 8 ? '...' : ''}`}))) : h('p', {class: 'muted', text: 'Chưa có mẫu nào.'})), await veLinkPhieu(), card(f))];
}
// Chủ: bảng công theo người từ phiếu công dịch vụ
async function veBangCong() {
  const noi = h('div', {});
  const tai = async (tu, den) => {
    const r = await api('GET', `/api/kho/cong${tu ? `?tu=${tu}&den=${den}` : ''}`);
    const vai = [...new Set(r.ds.flatMap(x => Object.keys(x.vai)))];
    noi.replaceChildren(h('p', {class: 'sub', text: `${r.so_phieu} phiếu công từ ${r.tu.split('-').reverse().join('/')} đến ${r.den.split('-').reverse().join('/')}. Bấm tên để xem từng ca.`}),
      r.ds.length ? h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Người', ...vai, 'Tổng'].map(t => h('th', {text: t})))),
        h('tbody', {}, r.ds.flatMap(x => {
          const ct = h('tr', {hidden: true}, h('td', {colspan: vai.length + 2}, x.ca.map(c => h('div', {class: 'muted', text: `${c.ngay.split('-').reverse().join('/')} · ${c.so} · ${c.ma_kh || ''} · ${c.dich_vu || ''} · ${c.vai}`}))));
          return [h('tr', {class: 'kho-dong', onclick: () => { ct.hidden = !ct.hidden; }}, h('td', {}, h('b', {text: x.nguoi})), ...vai.map(v => h('td', {class: 'n', text: String(x.vai[v] || '')})), h('td', {class: 'n'}, h('b', {text: String(x.tong)}))), ct];
        })))) : h('p', {class: 'muted', text: 'Chưa có phiếu công nào trong khoảng này.'}));
  };
  const tu = h('input', {type: 'date', value: dauThang()}), den = h('input', {type: 'date', value: homNay()});
  const f = h('div', {class: 'row'}, h('div', {}, truong('Từ ngày', tu)), h('div', {}, truong('Đến ngày', den)), h('div', {}, nutGui('Xem', () => tai(tu.value, den.value))));
  await tai(tu.value, den.value);
  return [card(h('h2', {text: 'Bảng công dịch vụ'}), h('p', {class: 'sub', text: 'Đếm số ca mỗi người theo vai (phẫu thuật viên, phụ mổ, chạy ngoài, người bán) từ phiếu công điều dưỡng gửi, chỉ tính phiếu đã duyệt. Danh sách nhân sự để chọn tên nằm ở tab Danh mục.'}), f, noi)];
}
// Chủ: danh sách nhân sự (bác sĩ, điều dưỡng...) để phiếu công chỉ cho chọn tên, không gõ tay
const NHOM_NS = ['Bác sĩ', 'Điều dưỡng', 'Kỹ thuật viên', 'Tư vấn / bán hàng', 'Lễ tân', 'Khác'];
async function veNhanSu() {
  const r = await api('GET', '/api/kho/nhan-su');
  const than = h('tbody', {}), dem = h('span', {class: 'muted'});
  const nhomCo = [...new Set([...NHOM_NS, ...r.ds.map(x => x.nhom).filter(Boolean)])];
  const dl = h('datalist', {id: 'ns-nhom'}, nhomCo.map(n => h('option', {value: n})));
  const demLai = () => { dem.textContent = `${[...than.children].filter(tr => tr.lay().ten).length} người`; };
  const dong = (x = {ten: '', nhom: ''}) => {
    const t = h('input', {value: x.ten, placeholder: 'Họ tên, vd BS Nguyễn Văn Hùng'}), n = h('input', {value: x.nhom, list: 'ns-nhom', placeholder: 'Bác sĩ, Điều dưỡng...'});
    const tr = h('tr', {}, h('td', {}, t), h('td', {}, n), h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Xoá', onclick: () => { tr.remove(); demLai(); }})));
    tr.lay = () => ({ten: t.value.trim(), nhom: n.value.trim()}); t.addEventListener('input', demLai);
    than.append(tr); return t;
  };
  const xep = ds => ds.slice().sort((a, b) => (NHOM_NS.indexOf(a.nhom) + 1 || 99) - (NHOM_NS.indexOf(b.nhom) + 1 || 99) || a.nhom.localeCompare(b.nhom, 'vi') || a.ten.localeCompare(b.ten, 'vi'));
  const veDs = ds => { than.replaceChildren(); xep(ds).forEach(x => dong(x)); if (!ds.length) dong(); demLai(); };
  veDs(r.ds);
  const f = h('form', {}, dl, h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Họ tên', 'Nhóm', ''].map(t => h('th', {text: t})))), than)),
    h('div', {class: 'row'}, h('button', {type: 'button', class: 'btn sec small', text: '+ Thêm người', onclick: () => { dong().focus(); demLai(); }}), dem),
    nutGui('Lưu danh sách nhân sự', () => chay(f, async () => {
      const kq = await api('POST', '/api/kho/nhan-su', {ds: [...than.children].map(tr => tr.lay()).filter(x => x.ten)});
      veDs(kq.ds); alert(`Đã lưu ${kq.ds.length} người. Phiếu công từ giờ chỉ cho chọn tên trong danh sách này.`);
    })));
  return card(h('h2', {text: 'Danh sách nhân sự'}), h('p', {class: 'sub', text: 'Bác sĩ, phẫu thuật viên, điều dưỡng, người bán... Có danh sách thì ở phiếu công, ô Phụ trách và Người bán chỉ cho chọn tên trong đây (gom theo nhóm), nhân viên không gõ tay được nên bảng công không lệch tên. Người nghỉ thì Xoá rồi Lưu, công cũ vẫn giữ.'}), f);
}
// Chủ: link phiếu kiểu Google Form gửi nhân viên, mở là điền, không cần tài khoản
async function veLinkPhieu() {
  const dl = await api('GET', '/api/kho/link');
  const f = h('form', {}), vung = h('div', {});
  const veLai = async () => vung.closest('.card')?.replaceWith(await veLinkPhieu());
  const lienKet = (t, d) => location.origin + (d ? '/pd/' : '/pk/') + t;
  const chep = async (t, d) => { try { await navigator.clipboard.writeText(lienKet(t, d)); alert(d ? 'Đã chép link DUYỆT. Chỉ gửi riêng cho trưởng bộ phận, không dán vào nhóm.' : 'Đã chép link. Dán vào nhóm Telegram cho nhân viên.'); } catch { prompt('Chép link này:', lienKet(t, d)); } };
  f.replaceChildren(h('div', {class: 'row'},
    h('div', {}, truong('Tên link (ai dùng)', nhap('ten', {placeholder: 'vd Phòng mổ, Lễ tân'}))),
    h('div', {}, truong('Mẫu phiếu', h('select', {name: 'mau'}, h('option', {value: '', text: 'Cho chọn mọi mẫu'}), dl.mau.map(m => h('option', {value: m.id, text: m.ten})))))),
    nutGui('Tạo link', () => chay(f, async () => {
      const r = await api('POST', '/api/kho/link', {ten: giaTri(f, 'ten'), mau_id: f.elements.mau.value || null});
      await chep(r.token); veLai();
    })));
  vung.replaceChildren(...(dl.ds.length ? dl.ds.map(l => h('div', {class: 'kho-cho kho-dong' + (l.thu_hoi ? ' kho-huy' : '')},
    h('b', {text: l.ten}), h('span', {class: 'muted', text: ` · ${l.mau_ten || 'mọi mẫu'} · ${l.luot} phiếu${l.gui_cuoi ? ' · gửi cuối ' + gio(l.gui_cuoi) : ''}${l.cho_duyet ? ` · ${l.cho_duyet} chờ duyệt` : ''}${l.thu_hoi ? ' · ĐÃ THU HỒI' : ''}`}),
    l.thu_hoi ? null : h('div', {class: 'row'},
      h('button', {type: 'button', class: 'btn small', text: 'Chép link điền', onclick: () => chep(l.token)}),
      h('button', {type: 'button', class: 'btn small', text: 'Chép link duyệt', onclick: () => chep(l.token_duyet, true)}),
      h('select', {class: 'small', title: 'Phiếu bị từ chối thì bot báo vào nhóm này', onchange: async e => {
        try { await api('POST', '/api/kho/link/nhom', {token: l.token, nhom_tg: e.target.value}); alert(e.target.value ? 'Từ giờ phiếu bị từ chối, bot báo vào nhóm này.' : 'Đã tắt báo từ chối qua Telegram.'); } catch (er) { alert(er.message); } }},
        h('option', {value: '', text: 'Báo từ chối: không gửi nhóm'}),
        [...dl.nhom, ...(l.nhom_tg && !dl.nhom.some(n => n.id === l.nhom_tg) ? [{id: l.nhom_tg, ten: 'nhóm ' + l.nhom_tg}] : [])].map(n => h('option', {value: n.id, text: 'Báo từ chối vào: ' + n.ten, selected: n.id === l.nhom_tg || null}))),
      h('button', {type: 'button', class: 'btn small sec', text: 'Thu hồi', onclick: async () => {
        if (!confirm(`Thu hồi link "${l.ten}"? Ai đang giữ link sẽ không gửi phiếu được nữa.`)) return;
        try { await api('POST', '/api/kho/link/thu-hoi', {token: l.token}); veLai(); } catch (e) { alert(e.message); } }})))) : [h('p', {class: 'muted', text: 'Chưa có link nào.'})]));
  return card(h('h2', {text: 'Link phiếu cho nhân viên (kiểu Google Form)'}),
    h('p', {class: 'sub', text: 'Nhân viên mở link là điền phiếu, không cần tài khoản, không thấy tồn kho hay phiếu khác. Phiếu gửi xong ở trạng thái Chờ duyệt: trưởng bộ phận mở link duyệt để duyệt hoặc từ chối, duyệt xong mới trừ kho và tính công. Mỗi link có 2 đường: link điền (gửi nhóm nhân viên) và link duyệt (chỉ gửi riêng trưởng bộ phận). Link lộ ra ngoài thì bấm Thu hồi rồi tạo link mới, cả 2 đường cùng chết. Phiếu bị từ chối: nhân viên mở lại link sẽ thấy ngay lý do ở đầu trang; muốn bot báo luôn vào Telegram thì thêm bot vào nhóm nhân viên, nhắn 1 tin bất kỳ trong nhóm, rồi chọn nhóm ở ô Báo từ chối.'}),
    vung, f);
}
// ---------- Bàn giao qua link (tele -> tư vấn) ----------
const KIEU_BG = {text: '', dai: 'dài', so: 'số', ngay: 'ngày', gio: 'giờ', nhan_su: 'nhân sự', dv_chon: 'chọn dịch vụ'};
const mauThanhChu = ds => ds.map(f => `${f.bat ? '*' : ''}${f.nhan}${KIEU_BG[f.kieu] ? ` [${KIEU_BG[f.kieu]}]` : ''}${f.kieu === 'chon' ? ': ' + f.ds.join(' / ') : ''}`).join('\n');
function chuThanhMau(txt, cu) {
  const cuTheoTen = new Map(cu.map(f => [f.nhan, f.id]));
  return txt.split('\n').map(x => x.trim()).filter(Boolean).map((x, i) => {
    const bat = x.startsWith('*'); if (bat) x = x.slice(1).trim();
    let ds = null; const hai = x.indexOf(':'); if (hai > 0) { ds = x.slice(hai + 1).split('/').map(s => s.trim()).filter(Boolean); x = x.slice(0, hai).trim(); }
    let kieu = ds ? 'chon' : 'text';
    const m = x.match(/\[([^\]]+)\]\s*$/);
    if (m) { const k = Object.entries(KIEU_BG).find(([, v]) => v && v === m[1].trim().toLowerCase()); if (k && !ds) kieu = k[0]; x = x.slice(0, m.index).trim(); }
    const id = cuTheoTen.get(x) || khongDauVN(x).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'o' + i;
    return {id, nhan: x, kieu, ...(bat ? {bat: 1} : {}), ...(ds ? {ds} : {})};
  });
}
const TEN_VAI = {tele: 'Tele', ctv: 'CTV', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng', cskh: 'CSKH', kho: 'Kho', hcns: 'HCNS', ketoan: 'Kế toán', ceo: 'CEO'};
// chủ bật Mini App: dán token bot riêng (khuyên dùng bot tên trung tính) hoặc dùng bot hiện tại
function theTgCaiDat() {
  const kq = h('div', {}), oTok = h('input', {type: 'password', placeholder: 'Token bot từ BotFather (dạng 123456:ABC...)', autocomplete: 'off'});
  const ve = async () => {
    try {
      const c = await api('GET', '/api/chu/tg-mini');
      kq.replaceChildren(c.bat ? h('p', {class: 'sub', text: `Đang bật trên bot @${c.username}. Gửi nhân viên link https://t.me/${c.username}, họ bấm Start rồi bấm nút "Mở phiếu".`}) : h('p', {class: 'muted', text: 'Chưa bật.'}),
        h('div', {}, oTok), h('div', {class: 'row'},
          h('button', {type: 'button', class: 'btn small', text: 'Bật bằng bot này', onclick: () => luu({token: oTok.value})}),
          c.bot_cu ? h('button', {type: 'button', class: 'btn small sec', text: 'Dùng bot hiện tại của app', onclick: () => luu({bot_cu: true})}) : null,
          c.bat ? h('button', {type: 'button', class: 'btn small sec', text: 'Tắt', onclick: () => confirm('Tắt? Nhân viên sẽ không mở được form từ Telegram.') && luu({tat: true})}) : null));
    } catch (e) { kq.replaceChildren(loi(e.message)); }
  };
  const luu = async b => { try { await api('POST', '/api/chu/tg-mini', b); oTok.value = ''; await ve(); } catch (e) { alert(e.message); } };
  ve();
  return h('details', {open: true}, h('summary', {text: 'Cài đặt bot Mini App (chỉ chủ)'}), kq);
}
async function manBanGiao() {
  let ngay = '', dl = null, K = null;
  const noi = h('div', {});
  let GOC_BG = location.origin;
  const GOC_P = fetch('/api/tg/goc').then(x => x.json()).then(j => { if (j.moi) GOC_BG = j.moi; }).catch(() => {});
  const giai = async e => { if (!e || !K || e.kid !== dl.khoa?.kid) return null; try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, K.key, C.unb64(e.ct)))); } catch { return null; } };
  const tai = async () => {
    dl = await api('GET', '/api/bg-ql' + (ngay ? '?ngay=' + ngay : '')); ngay = dl.ngay; K = null;
    if (dl.khoa) { try { const {k} = await C.moNiemPhong(dl.khoa.env, 'chu', S.privChu); K = {raw: k, key: await crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt'])}; } catch {} }
    // form kế toán: khoá riêng kế toán (mở ảnh bill) mã bằng khoá bàn giao, máy chủ chỉ đưa cho link kế toán
    if (K && S.me.role === 'chu' && dl.co_kt && dl.kt_k_kid !== dl.khoa.kid) try {
      const g = await api('GET', '/api/bg-ql/kt'), priv = await C.moKhoaBiMatDaNiemPhong(g.priv_env, 'chu', S.privChu);
      const iv = C.ngauNhien(12), jwk = await crypto.subtle.exportKey('jwk', priv);
      await api('POST', '/api/bg-ql/kt-k', {env: {kid: dl.khoa.kid, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K.key, new TextEncoder().encode(JSON.stringify(jwk)))))}});
      dl.kt_k_kid = dl.khoa.kid;
    } catch (e) { console.warn('khoá form kế toán', e); }
    // form HCNS: khoá nhân sự mã bằng khoá bàn giao, máy chủ chỉ đưa cho link HCNS
    if (K && S.me.role === 'chu' && dl.co_ns && dl.ns_k_kid !== dl.khoa.kid) try {
      const g = await khoaNs(), priv = await C.moKhoaBiMatDaNiemPhong(g.priv_env, 'chu', S.privChu);
      const iv = C.ngauNhien(12), jwk = await crypto.subtle.exportKey('jwk', priv);
      await api('POST', '/api/bg-ql/ns-k', {env: {kid: dl.khoa.kid, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K.key, new TextEncoder().encode(JSON.stringify(jwk)))))}});
      dl.ns_k_kid = dl.khoa.kid;
    } catch (e) { console.warn('khoá form HCNS', e); }
    for (const x of dl.ds) x.nd = await giai(x.env_k);
    for (const x of dl.cho_thu || []) x.nd = await giai(x.env_k);
    for (const x of dl.bo_sung || []) x.nd = await giai(x.env_k);
    for (const x of dl.hoan || []) { x.nd = await giai(x.env_k); x.duyet = await giai(x.duyet_k); x.chi = await giai(x.chi_k); }
    // đổi khoá: niêm phong lại khoá mới cho các máy Telegram đã duyệt (máy chủ không làm thay được)
    const cu = K ? dl.link.filter(l => l.tg && !l.thu_hoi && (l.tg_pubs || [l.tg_pub]).length && (l.tg_kid !== dl.khoa.kid || l.tg_cu?.length)) : [];
    if (cu.length) try {
      const ds = []; for (const l of cu) { const pubs = l.tg_pubs || [l.tg_pub]; for (let i = 0; i < pubs.length; i++) if (pubs[i]) ds.push({token: l.token, i, k_env: await niemTg(pubs[i])}); }
      await api('POST', '/api/bg-ql/tg-niem', {kid: dl.khoa.kid, ds}); for (const l of cu) l.tg_kid = dl.khoa.kid;
    } catch {}
    await GOC_P; ve();
    if (K) chuyenKy();
  };
  // Chủ 27/12: quét toàn bộ phiếu 90 ngày, giải mã trong trình duyệt của chủ, tìm chữ "test" để xoá. Tên khách / mã / người gửi có "test" thì chọn sẵn;
  // "test" chỉ nằm ở ô khác (vd sản phẩm Test HIV) thì để chủ tự tích.
  const quetTest = () => {
    const vung = h('div', {});
    const nut = h('button', {type: 'button', class: 'btn small sec', text: 'Tìm mọi phiếu có chữ "test"', onclick: async () => {
      nut.disabled = true; vung.replaceChildren(h('p', {class: 'muted', text: 'Đang tải và giải mã...'}));
      try {
        const r = await api('GET', '/api/chu/bg-quet'), co = s => khongDauVN(s || '').includes('test'), ra = [];
        const tenB = {tele: 'Tele', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};
        for (const x of r.ds) {
          const nd = await giai(x.env_k), tr = nd?.truong || [];
          const ten = (tr.find(([n]) => /ho ten|ten khach/.test(khongDauVN(n))) || [])[1] || '';
          const chac = co(ten) || co(nd?.ma_kh) || co(x.nguoi), nghi = !chac && co(JSON.stringify(nd || {}));
          if (chac || nghi) ra.push({x, nd, ten, chac, o: null});
        }
        if (!ra.length) return vung.replaceChildren(h('p', {class: 'muted', text: `Đã quét ${r.ds.length} phiếu trong 90 ngày, không có phiếu nào có chữ "test".`}));
        for (const d of ra) d.o = h('input', {type: 'checkbox', checked: d.chac || null});
        const xoa = nutGui('Xoá các phiếu đã tích', async () => {
          const ids = ra.filter(d => d.o.checked).map(d => d.x.id);
          if (!ids.length) return alert('Chưa tích phiếu nào');
          if (prompt(`Xoá hẳn ${ids.length} phiếu (kèm phiếu làm tiếp của lễ tân, tư vấn, điều dưỡng và tin bot trong nhóm). Không lấy lại được.\nGõ XOA để xác nhận:`)?.trim().toUpperCase() !== 'XOA') return;
          const k = await api('POST', '/api/chu/bg-xoa-phieu', {ids, xac_nhan: 'XOA'});
          alert(`Đã xoá ${k.phieu} phiếu của ${k.ma} mã khách, ${k.tin_xoa} tin bot.${k.tin_loi ? ` ${k.tin_loi} tin quá 48 giờ Telegram không cho xoá.` : ''}`);
          await tai();
        });
        vung.replaceChildren(h('p', {class: 'muted', text: `Quét ${r.ds.length} phiếu, ${ra.length} phiếu có chữ "test". Đã tích sẵn phiếu có "test" ở tên khách, mã khách hoặc người gửi; phiếu chỉ có "test" ở ô khác (vd sản phẩm Test HIV) thì xem rồi tự tích.`}),
          ra.map(d => h('label', {class: 'ev' + (d.chac ? ' hen' : '')}, d.o, ` ${chuanMa(d.nd?.ma_kh || '?')} · ${d.ten || '(không ghi tên)'} · ${tenB[d.x.buoc] || d.x.buoc} · ${d.x.nguoi || ''} · ${d.x.ngay.split('-').reverse().join('/')}${d.chac ? '' : ' · test ở ô khác'}`)), xoa);
      } catch (e) { vung.replaceChildren(loi(e.message)); } finally { nut.disabled = false; }
    }});
    return h('div', {}, nut, vung);
  };
  const niemTg = async pub => C.niemPhong({k: `${dl.khoa.kid}.${K.raw}`}, {tb: await C.nhapCongKhai(JSON.parse(pub))});
  const taoKhoa = async () => {
    const raw = C.ngauNhien(32);
    await api('POST', '/api/bg-ql/khoa', {env: await C.niemPhong({k: b64u(raw)}, {chu: S.pubs.chu})});
    await tai();
  };
  // ảnh hồ sơ cũ chỉ chủ mở được: máy chủ nhờ máy của chủ mã lại bằng khoá bàn giao để lễ tân kiểm
  let dangChuyen = false;
  const chuyenKy = async () => {
    if (dangChuyen || !S.privChu) return; dangChuyen = true;
    try {
      for (let vong = 0; vong < 200; vong++) {
        const r = await api('GET', '/api/bg-ql/ky-chuyen');
        if (!r.ds?.length || r.kid !== dl.khoa?.kid) break;
        const ds = [];
        for (const [rid, envs] of Object.entries(r.anh)) {
          const hang = r.ds.filter(x => String(x.record_id) === rid), chia = new Map(hang.map(x => [x.ky_id, []])), le = [];
          for (const e of envs) {
            let o; try { o = await C.moNiemPhong(e, 'chu', S.privChu); } catch { continue; }
            if (!o?.src) continue;
            const t = hang.length === 1 ? hang[0] : hang.find(x => x.ten && String(o.ten || '').startsWith('Phiếu ký: ' + x.ten + ' - '));
            if (t) chia.get(t.ky_id).push(o); else le.push(o);
          }
          const trong = hang.filter(x => !chia.get(x.ky_id).length);
          if (le.length && trong.length === 1) chia.get(trong[0].ky_id).push(...le);
          for (const x of hang) { const anh = []; for (const o of chia.get(x.ky_id)) anh.push(await maHoaK(o)); ds.push({ky_id: x.ky_id, anh}); }
        }
        const kq = await api('POST', '/api/bg-ql/ky-chuyen', {kid: r.kid, ds});
        if (!kq.con) break;
      }
    } catch (e) { console.warn('chuyển ảnh hồ sơ', e); } finally { dangChuyen = false; }
  };
  // link form nhân sự hiện theo địa chỉ mới (form.1conbot.com); CSKH mở khoá từ tài khoản nên giữ địa chỉ app
  const lienKet = (t, vai) => `${vai === 'cskh' ? location.origin : GOC_BG}/bg/${t}#${dl.khoa.kid}.${K.raw}`;
  const maHoaK = async obj => { const iv = C.ngauNhien(12); return {kid: dl.khoa.kid, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K.key, new TextEncoder().encode(JSON.stringify(obj)))))}; };
  const tienVN = el => el.addEventListener('input', () => { const so = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); el.value = so ? Number(so).toLocaleString('vi-VN') : ''; });
  const layH = (nd, t) => (nd?.truong || []).find(([n]) => khopO(khongDauVN(n), t))?.[1] || '';
  const chep = async (t, vai) => { try { await navigator.clipboard.writeText(lienKet(t, vai)); alert('Đã chép link. Gửi cho đúng người dùng (nhóm tele hoặc nhóm tư vấn). Link có khoá ở cuối, chép đủ cả đoạn.'); } catch { prompt('Chép link này:', lienKet(t)); } };
  const ve = () => {
    const theKhoa = !dl.khoa ? card(h('h2', {text: 'Bật form bàn giao'}),
      h('p', {class: 'sub', text: 'Tạo khoá chung cho các link bàn giao. Khoá nằm trong link gửi nhân viên (sau dấu #), máy chủ không giữ bản đọc được.'}),
      nutGui('Bật khoá bàn giao', taoKhoa))
      : !K ? card(loi('Không mở được khoá bàn giao bằng tài khoản này.')) : null;
    const f = h('form', {});
    f.replaceChildren(h('div', {class: 'row'},
      h('div', {}, truong('Tên link (ai dùng)', nhap('ten', {placeholder: 'vd Tele Team 1, Tư vấn Lan'}))),
      h('div', {}, truong('Loại', h('select', {name: 'vai'}, h('option', {value: 'tele', text: 'Tele bàn giao khách'}), h('option', {value: 'ctv', text: 'CTV (tele cộng tác viên)'}), h('option', {value: 'le_tan', text: 'Lễ tân tiếp nhận khách'}), h('option', {value: 'dv', text: 'Tư vấn bàn giao dịch vụ'}), h('option', {value: 'dd', text: 'Điều dưỡng (bán dịch vụ, sản phẩm, tái khám)'}), h('option', {value: 'kho', text: 'Kho (chỉ gửi đề xuất)'}), h('option', {value: 'hcns', text: 'Phòng HCNS (chỉ gửi đề xuất)'}), h('option', {value: 'ketoan', text: 'Kế toán (đối chiếu, công nợ)'}), S.me?.role === 'chu' ? h('option', {value: 'ceo', text: 'CEO (xem khách, báo cáo, giao việc toàn công ty)'}) : null)))),
      nutGui('Tạo link', () => chay(f, async () => { const r = await api('POST', '/api/bg-ql/link', {ten: giaTri(f, 'ten'), vai: f.elements.vai.value}); await tai(); if (K) chep(r.token, f.elements.vai.value); })));
    // mỗi người 1 link: tên khoá cứng, nhân viên không gõ sai tên
    const fr = h('form', {});
    const oDs = h('textarea', {rows: 8, placeholder: 'Mỗi dòng 1 người'});
    const oVaiR = h('select', {}, h('option', {value: 'tele', text: 'Tele bàn giao khách'}), h('option', {value: 'ctv', text: 'CTV (tele cộng tác viên)'}), h('option', {value: 'le_tan', text: 'Lễ tân tiếp nhận khách'}), h('option', {value: 'dv', text: 'Tư vấn bàn giao dịch vụ'}), h('option', {value: 'dd', text: 'Điều dưỡng (bán dịch vụ, sản phẩm, tái khám)'}), h('option', {value: 'kho', text: 'Kho (chỉ gửi đề xuất)'}), h('option', {value: 'hcns', text: 'Phòng HCNS (chỉ gửi đề xuất)'}), h('option', {value: 'ketoan', text: 'Kế toán (đối chiếu, công nợ)'}), S.me?.role === 'chu' ? h('option', {value: 'ceo', text: 'CEO (xem khách, báo cáo, giao việc toàn công ty)'}) : null);
    const goiY = () => { oDs.value = (dl.goi_y?.[oVaiR.value] || []).join('\n'); };
    oVaiR.onchange = goiY; goiY();
    fr.replaceChildren(h('p', {class: 'sub', text: 'Mỗi người 1 link riêng, tên điền sẵn và khoá lại nên không ai gõ sai tên hay gửi hộ tên người khác. Người đã có link riêng sẽ được bỏ qua.'}),
      truong('Loại', oVaiR), truong('Danh sách tên (đã điền sẵn từ bảng nhân sự tele, người Đang làm)', oDs),
      nutGui('Tạo link riêng', () => chay(fr, async () => {
        const r = await api('POST', '/api/bg-ql/link', {vai: oVaiR.value, ds: oDs.value.split('\n')});
        await tai(); alert(`Đã tạo ${r.tao} link riêng.${r.bo.length ? ' Bỏ qua vì đã có: ' + r.bo.join(', ') : ''} Bấm "Chép tất cả link riêng" để gửi.`); })));
    const chepHet = async () => {
      const ds = dl.link.filter(l => !l.thu_hoi && l.nguoi && l.vai !== 'cskh');
      if (!ds.length) return alert('Chưa có link riêng nào.');
      const txt = ds.map(l => `${l.nguoi} (${TEN_VAI[l.vai].toLowerCase()}): ${lienKet(l.token, l.vai)}`).join('\n');
      try { await navigator.clipboard.writeText(txt); alert(`Đã chép ${ds.length} link, mỗi dòng 1 người. Gửi RIÊNG từng dòng cho đúng người (nhắn riêng, không dán vào nhóm).`); } catch { prompt('Chép:', txt); }
    };
    // nhóm bot báo khi lễ tân tiếp nhận xong
    const oNhomLt = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-lt', {nhom_tg: e.target.value}); dl.nhom_lt = e.target.value; alert(e.target.value ? 'Từ giờ lễ tân gửi xong, bot báo vào nhóm này để tư vấn biết.' : 'Đã tắt báo lễ tân.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_lt || null})));
    const oNhomTele = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-tele', {nhom_tg: e.target.value}); dl.nhom_tele = e.target.value; alert(e.target.value ? 'Từ giờ tele gửi phiếu, bot báo mã KH, tên, dịch vụ, giờ đến vào nhóm này.' : 'Đã tắt báo phiếu tele.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_tele || null})));
    const oNhomBmcm = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-bmcm', {nhom_tg: e.target.value}); dl.nhom_bmcm = e.target.value; alert(e.target.value ? 'Từ giờ: tư vấn xong báo điều dưỡng, điều dưỡng xong báo lễ tân, lễ tân hoàn thiện hồ sơ báo CSKH, vào nhóm này.' : 'Đã tắt báo nhóm BMCM.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_bmcm || null})));
    // Chủ 27/12: thẻ riêng ở đầu tab cho dễ thấy
    const theDon = dl.khoa && K && S.me.role === 'chu' ? card(h('h2', {text: 'Dọn dữ liệu test'}),
      h('p', {class: 'sub', text: 'Xoá hẳn phiếu bàn giao nhân sự gửi thử, kèm phiếu làm tiếp, bill và tin bot trong nhóm. Không lấy lại được.'}),
      h('b', {text: 'Cách 1: quét mọi phiếu có chữ "test"'}), quetTest(),
      h('b', {text: 'Cách 2: xoá theo mã khách'}),
      (() => { const oMa = h('input', {placeholder: 'Mã khách test, vd KH47640'}); return h('div', {class: 'row'}, oMa,
        h('button', {type: 'button', class: 'btn small sec', text: 'Xoá khách test', onclick: async () => {
          try {
            const ma = oMa.value.trim(); if (!ma) return alert('Nhập mã khách cần xoá');
            const x = await api('POST', '/api/chu/bg-xoa-khach', {ma});
            if (!x.phieu && !x.tin) return alert(`Mã ${x.ma} không có phiếu bàn giao hay tin bot nào để xoá.`);
            const go = prompt(`Mã ${x.ma}: ${x.phieu} phiếu bàn giao, ${x.tin} tin bot trong nhóm (tin quá 48 giờ Telegram không cho xoá).\nXoá hẳn, không lấy lại được. Gõ lại mã ${x.ma} để xác nhận:`);
            if (go === null) return;
            const r = await api('POST', '/api/chu/bg-xoa-khach', {ma, xac_nhan: go.trim().toUpperCase()});
            alert(`Đã xoá ${r.phieu} phiếu và ${r.tin_xoa} tin bot của ${r.ma}.${r.tin_loi ? ` ${r.tin_loi} tin không xoá được (quá 48 giờ hoặc đã xoá).` : ''}`); oMa.value = '';
          } catch (e) { alert(e.message); } }})); })()) : null;
    const theLink = dl.khoa && K ? card(h('h2', {text: 'Link bàn giao cho nhân viên'}),
      truong('Tele gửi phiếu, bot báo vào nhóm (mã KH, tên khách, dịch vụ, giờ đến; không có SĐT)', oNhomTele),
      truong('Lễ tân gửi xong, bot báo vào nhóm (mã KH, tên khách, lễ tân, tele, tư vấn; không có SĐT)', oNhomLt),
      truong('Nhóm BMCM: tư vấn xong báo điều dưỡng, điều dưỡng xong báo lễ tân, lễ tân hoàn thiện báo CSKH (mã KH, tên; không có SĐT)', oNhomBmcm),
      h('p', {class: 'sub', text: 'Tin bot trong các nhóm chỉ giữ trong ngày: qua 0h bot tự xoá hết tin của ngày hôm trước.'}),
      h('p', {class: 'sub', text: 'Tele mở link tele để bàn giao khách. Lễ tân mở link lễ tân khi khách tới: chọn khách tele, chụp CCCD, thu phí. Tư vấn mở link dịch vụ, chọn khách trong danh sách tele của ngày rồi điền phần dịch vụ. Nhân viên chỉ thấy danh sách trong ngày làm việc (từ 19h sang hôm sau), không thấy hồ sơ cũ.'}),
      dl.link.length ? (() => { const dongLink = l => h('div', {class: 'kho-cho kho-dong' + (l.thu_hoi ? ' kho-huy' : '')},
        h('b', {text: l.ten}), l.lead ? [' ', h('span', {class: 'dg dg-xanh', text: l.vai === 'tele' ? 'Lead · team ' + (l.team || '?') : l.vai === 'hcns' ? 'Trưởng phòng (HCNS + Kho)' : 'Lead ' + (TEN_VAI[l.vai] || '').toLowerCase()})] : null, l.ctv ? [' ', h('span', {class: 'dg dg-xanh', text: 'Tele CTV'})] : null, l.c2c ? [' ', h('span', {class: 'dg dg-xanh', text: '📞 Tổng đài'})] : null, h('span', {class: 'muted', text: ` · ${TEN_VAI[l.vai]}${l.nguoi ? ' · riêng' : ' · dùng chung'}${l.tg ? ' · Telegram: ' + (l.tg_ten || 'đã gắn') : ''} · ${l.luot} lượt${l.gui_cuoi ? ' · gửi cuối ' + gio(l.gui_cuoi) : ''}${l.thu_hoi ? ' · ĐÃ THU HỒI' : ''}`}),
        l.thu_hoi || !l.nguoi ? null : h('input', {class: 'bg-link', readOnly: true, value: lienKet(l.token, l.vai), onclick: e => e.target.select()}),
        l.thu_hoi ? null : h('div', {class: 'row'},
          h('button', {type: 'button', class: 'btn small', text: 'Chép link', onclick: () => chep(l.token, l.vai)}),
          h('button', {type: 'button', class: 'btn small sec', text: 'Soát form', title: 'Mở form của người này để kiểm tra (chỉ xem)', onclick: () => ['kho', 'hcns'].includes(l.vai) ? soatFormApp(l, `${dl.khoa.kid}.${K.raw}`) : window.open(`/bg/${l.token}?soat=1#${dl.khoa.kid}.${K.raw}`, '_blank')}),
          l.tg ? h('button', {type: 'button', class: 'btn small sec', text: 'Gỡ Telegram', onclick: async () => {
            if (!confirm(`Gỡ Telegram khỏi link "${l.ten}"? Người đó phải xin duyệt lại.`)) return;
            try { await api('POST', '/api/bg-ql/tg-go', {token: l.token}); tai(); } catch (e) { alert(e.message); } }}) : null,
          ['tele', 'dv', 'dd', 'le_tan', 'hcns'].includes(l.vai) ? h('button', {type: 'button', class: 'btn small sec', text: l.vai === 'hcns' ? (l.lead ? 'Bỏ Trưởng phòng' : 'Đặt làm Trưởng phòng (HCNS + Kho)') : l.lead ? 'Bỏ Lead' : 'Đặt làm Lead', onclick: async () => {
            let team = null;
            if (!l.lead && l.vai === 'tele') { team = prompt(`Lead team nào? Ghi đúng tên team như cột Team trong KPI tháng (vd Thơm). Link "${l.ten}" sẽ có thêm tab Báo cáo của team này.`, l.team || ''); if (team === null) return; }
            else if (!l.lead && l.vai === 'hcns') { if (!confirm(`Đặt "${l.ten}" làm Trưởng phòng HCNS? Bấm "Mở app HCNS" trên form sẽ có thêm tab Kho, Nhà cung cấp, Bảo hành với đủ quyền của Kho (nhập, xuất, duyệt phiếu, kiểm kê).`)) return; }
            else if (!l.lead && !confirm(`Đặt "${l.ten}" làm Lead ${TEN_VAI[l.vai] || ''}? Link này sẽ có thêm tab "Nhân sự thiếu hồ sơ"${l.vai === 'dv' ? ' và tab "Khách hôm nay"' : ''}${l.vai === 'dd' ? ' và xem được thông tin chốt của mọi điều dưỡng' : ''}.`)) return;
            try { await api('POST', '/api/bg-ql/link/lead', {token: l.token, lead: !l.lead, team}); tai(); } catch (e) { alert(e.message); } }}) : null,
          l.vai === 'tele' ? h('button', {type: 'button', class: 'btn small sec', text: l.ctv ? 'Chuyển về Telesale' : 'Chuyển sang CTV', title: 'Tele cộng tác viên: form có thêm tab Doanh thu của tôi, chỉ tính tiền dịch vụ tư vấn', onclick: async () => {
            if (!l.ctv && !confirm(`Đặt "${l.ten}" là tele CTV? Form sẽ có thêm tab "Doanh thu của tôi", chỉ cộng ô Tiền dịch vụ của tư vấn (không tính phí khám, xét nghiệm, phụ phí, sản phẩm).`)) return;
            try { await api('POST', '/api/bg-ql/link/ctv', {token: l.token, ctv: !l.ctv}); tai(); } catch (e) { alert(e.message); } }}) : null,
          l.vai === 'cskh' ? h('button', {type: 'button', class: 'btn small sec', text: l.c2c ? 'Đổi/gỡ tổng đài' : 'Gắn tổng đài', title: 'Dán link click-to-call FasterCRM của nhân viên này (trang nhân viên, mục Tổng đài). Để trống để gỡ.', onclick: async () => {
            const url = prompt(`Dán link click-to-call FasterCRM của "${l.ten}" (dạng https://...fastercrm.com/c2c/c2c_...). Để trống rồi OK để gỡ.`, ''); if (url === null) return;
            try { await api('POST', '/api/bg-ql/link/c2c', {token: l.token, url}); tai(); } catch (e) { alert(e.message); } }}) : null,
          h('button', {type: 'button', class: 'btn small sec', text: 'Thu hồi', onclick: async () => {
            if (!confirm(`Thu hồi link "${l.ten}"? Người đang giữ link sẽ không gửi được nữa.`)) return;
            try { await api('POST', '/api/bg-ql/link/thu-hoi', {token: l.token}); tai(); } catch (e) { alert(e.message); } }})));
        const vaiN = l => l.vai === 'tele' && l.ctv ? 'ctv' : l.vai;
        const nhomVai = [['tele', 'Telesale'], ['ctv', 'CTV'], ['cskh', 'CSKH'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng'], ['kho', 'Kho'], ['hcns', 'HCNS']];
        const conDung = dl.link.filter(l => !l.thu_hoi), daThu = dl.link.filter(l => l.thu_hoi);
        return [...nhomVai.map(([v, t]) => { const ds = conDung.filter(l => vaiN(l) === v); if (!ds.length) return null;
          const chepNhom = async () => { const r = ds.filter(l => l.nguoi); if (!r.length) return alert('Bộ phận này chưa có link riêng.');
            const txt = r.map(l => `${l.nguoi} (${t.toLowerCase()}): ${lienKet(l.token, l.vai)}`).join('\n');
            try { await navigator.clipboard.writeText(txt); alert(`Đã chép ${r.length} link ${t.toLowerCase()}. Gửi RIÊNG từng dòng cho đúng người.`); } catch { prompt('Chép:', txt); } };
          return h('details', {class: 'bg-nhom-link'}, h('summary', {text: `${t} (${ds.length} link)`}),
            ds.some(l => l.nguoi) ? h('button', {type: 'button', class: 'btn small', text: `Chép tất cả link ${t.toLowerCase()}`, onclick: chepNhom}) : null, ds.map(dongLink)); }),
          ...conDung.filter(l => !nhomVai.some(([v]) => v === vaiN(l))).map(dongLink),
          daThu.length ? h('details', {}, h('summary', {text: `Đã thu hồi (${daThu.length})`}), daThu.map(dongLink)) : null]; })()
        : h('p', {class: 'muted', text: 'Chưa có link nào.'}),
      dl.link.some(l => !l.thu_hoi && l.nguoi) ? h('button', {type: 'button', class: 'btn small', text: 'Chép tất cả link riêng', onclick: chepHet}) : null,
      h('details', {open: !dl.link.some(l => l.nguoi)}, h('summary', {text: 'Tạo link riêng cho từng người (khuyên dùng)'}), fr),
      h('details', {}, h('summary', {text: 'Tạo 1 link dùng chung (người gửi tự gõ tên)'}), f),
      h('details', {}, h('summary', {text: 'Đổi khoá (khi lộ link hoặc nhân viên nghỉ)'}),
        h('p', {class: 'sub', text: 'Đổi khoá thì MỌI link cũ không mở được danh sách nữa, phải chép link mới gửi lại cho tất cả. Hồ sơ đã gửi vẫn nằm nguyên trong Tra cứu.'}),
        nutGui('Đổi khoá ngay', async () => { if (confirm('Đổi khoá bàn giao? Phải gửi lại link mới cho mọi nhân viên.')) await taoKhoa(); }, true))) : null;
    // Mini App Telegram: nhân viên mở form trong bot; quản lý duyệt mỗi người 1 lần
    const khongDauT = x => khongDauVN(x || '').trim();
    const vaiN = l => l.vai === 'tele' && l.ctv ? 'ctv' : l.vai;
    const goiYLink = c => { const ds = dl.link.filter(l => !l.thu_hoi && l.nguoi && vaiN(l) === c.vai_khai), t = khongDauT(c.ten_khai);
      return ds.find(l => khongDauT(l.nguoi) === t) || ds.find(l => t.endsWith(khongDauT(l.nguoi)) || khongDauT(l.nguoi).endsWith(t.split(' ').pop())); };
    const dongCho = c => {
      const lGan = c.gan_token && dl.link.find(l => l.token === c.gan_token && !l.thu_hoi), g = lGan || goiYLink(c), loiC = h('div', {class: 'err'});
      const MOI = '__moi__', coVai = !!TEN_VAI[c.vai_khai] && c.vai_khai !== 'cskh';
      const oL = h('select', {}, h('option', {value: '', text: '-- Gắn vào link của ai --'}),
        coVai ? h('option', {value: MOI, selected: g ? null : true, text: `+ Tạo link mới cho "${c.ten_khai}" (${TEN_VAI[c.vai_khai]})`}) : null,
        [['tele', 'Telesale'], ['ctv', 'CTV'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng'], ['cskh', 'CSKH'], ['ketoan', 'Kế toán'], ['kho', 'Kho'], ['hcns', 'HCNS'], ['ceo', 'CEO']].map(([v, t]) => h('optgroup', {label: t},
          dl.link.filter(l => !l.thu_hoi && l.nguoi && vaiN(l) === v && (v !== 'cskh' || l.tk)).map(l => h('option', {value: l.token, selected: g?.token === l.token || null, text: `${l.nguoi}${l.tg ? ' (đang gắn Telegram khác)' : ''}`})))));
      return h('div', {class: 'ev hen'},
        h('b', {text: `${c.ten_khai} · khai bộ phận ${TEN_VAI[c.vai_khai] || c.vai_khai}`}),
        h('div', {class: 'muted', text: `Telegram: ${c.ten_tg}${c.username ? ' @' + c.username : ' (không có @username)'} · xin lúc ${gio(c.luc)}`}),
        lGan ? h('div', {class: 'muted', text: `Telegram này đã gắn link ${lGan.nguoi || lGan.ten}, đây là máy khác của cùng người (vd máy tính quầy). Duyệt là dùng được trên cả máy cũ lẫn máy này, không phải duyệt lại nữa.`}) : null,
        g ? null : h('div', {class: 'muted', text: coVai ? 'Chưa có link riêng trùng tên: bấm Duyệt là app tự tạo link mới đúng tên và bộ phận này, người đó vào luôn danh sách nhân sự. Nếu thực ra là người cũ khai sai tên, chọn tay link của họ.' : 'Không thấy link riêng trùng tên: chọn tay.'}),
        oL, loiC, h('div', {class: 'row'},
          h('button', {type: 'button', class: 'btn small', text: 'Duyệt', onclick: async () => {
            loiC.textContent = ''; if (!oL.value) return loiC.textContent = 'Chọn link của người này';
            try {
              let token = oL.value;
              if (token === MOI) {
                const r = await api('POST', '/api/bg-ql/link', {vai: c.vai_khai, ds: [c.ten_khai]});
                token = r.tokens?.[0];
                if (!token) throw new Error(`Đã có link tên "${c.ten_khai}" ở bộ phận này: chọn link đó trong danh sách`);
              }
              await api('POST', '/api/bg-ql/tg-duyet', {tg_id: c.tg_id, token, k_env: await niemTg(c.pub)}); await tai();
            } catch (e) { loiC.textContent = e.message; } }}),
          h('button', {type: 'button', class: 'btn small sec', text: 'Từ chối', onclick: async () => {
            if (!confirm('Từ chối yêu cầu này?')) return; await api('POST', '/api/bg-ql/tg-tu-choi', {tg_id: c.tg_id}); await tai(); }})));
    };
    const theTg = dl.khoa && K ? card(h('h2', {text: `Mở form qua Telegram${dl.tg_cho?.length ? ` · ${dl.tg_cho.length} người chờ duyệt` : ''}`}),
      h('p', {class: 'sub', text: 'Nhân viên mở bot, bấm nút "Mở phiếu" là vào đúng form của mình, không cần giữ link. Lần đầu họ ghi tên và chọn bộ phận, anh chỉ cần bấm Duyệt (app đã chọn sẵn link trùng tên). Link đã gắn Telegram thì chép ra ngoài cũng không mở được.'}),
      !dl.tg_bat ? h('p', {class: 'err', text: S.me.role === 'chu' ? 'Chưa bật. Bật ở mục Cài đặt bên dưới.' : 'Chưa bật. Chủ bật ở mục này.'}) : null,
      (dl.tg_cho || []).map(dongCho),
      S.me.role === 'chu' ? theTgCaiDat() : null) : null;
    // danh sách trong ngày: ghép tele + tư vấn
    const dv = new Map(dl.ds.filter(x => x.buoc === 'dv' && x.cha_id && (x.vong || 1) === 1).map(x => [x.cha_id, x]));
    const dv2 = new Map(dl.ds.filter(x => x.buoc === 'dv' && x.cha_id && x.vong === 2).map(x => [x.cha_id, x]));
    const lt = new Map(dl.ds.filter(x => x.buoc === 'le_tan' && x.cha_id).map(x => [x.cha_id, x]));
    const tele = dl.ds.filter(x => x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id)), rieng = dl.ds.filter(x => (x.buoc === 'dv' || x.buoc === 'dd') && !x.cha_id);
    const ddCua = new Map(); for (const x of dl.ds) if (x.buoc === 'dd' && x.cha_id) ddCua.set(x.cha_id, [...(ddCua.get(x.cha_id) || []), x]);
    const congMa = new Map(); for (const c of dl.cong || []) { const m = chuanMa(c.ma_kh); congMa.set(m, [...(congMa.get(m) || []), c]); }
    const congDs = ma => (congMa.get(chuanMa(ma || '')) || []).map(c => [h('div', {class: 'muted', text: `--- Phiếu công ${c.so} · ${String(c.nguoi_lap || '').replace(/ \(điều dưỡng\)$/, '')} ${gioPhut(c.luc)} ---`}),
      [['Dịch vụ đã làm', c.dich_vu], ['Giờ vào - ra', c.gio_vao || c.gio_ra ? `${c.gio_vao || '?'} - ${c.gio_ra || '?'}` : ''], ...c.cong.map(x => [x.vai, x.nguoi]), ['Bán sản phẩm', c.nguoi_ban]]
        .filter(([, v]) => v).map(([n, v]) => h('div', {}, h('span', {class: 'muted', text: n + ': '}), v))]);
    const MUC_DD = {upsale: 'Điều dưỡng bán dịch vụ', san_pham: 'Điều dưỡng bán sản phẩm (doanh thu riêng)', tai_kham: 'Điều dưỡng tái khám'};
    const oNgay = nhap('ngay', {type: 'date', value: ngay, onchange: e => { ngay = e.target.value; tai(); }});
    const truongDs = nd => nd ? [...nd.truong.map(([n, v]) => h('div', {style: 'white-space:pre-line'}, h('span', {class: 'muted', text: n + ': '}), v)), oLichSuSua(nd)].filter(Boolean) : [h('div', {class: 'muted', text: 'Khoá cũ: mở ở Tra cứu theo mã.'})];
    const thuTxt = d => d?.thu_sau ? (d.da_thu_luc ? ` · ĐÃ THU ĐỦ có bill (${d.da_thu_nguoi} ${gioPhut(d.da_thu_luc)})` : d.con_no ? ` · CÒN NỢ${d.hen_thu ? ' hẹn thu ' + d.hen_thu.split('-').reverse().slice(0, 2).join('/') : ''}` : ' · CHƯA THU (chưa có bill)') : '';
    const lay1 = (nd, t) => (nd?.truong || []).find(([n]) => khopO(khongDauVN(n), t))?.[1] || '';
    const theChoThu = dl.cho_thu?.length ? card(h('h2', {text: `Chờ thu: ${dl.cho_thu.length} khách chưa có bill hoặc còn nợ`}),
      h('p', {class: 'sub', text: 'Tư vấn hoặc điều dưỡng đã ghi tiền thu nhưng chưa gửi bill, hoặc khách mới thu một phần và còn nợ. Khi thu được, tư vấn bấm Xác nhận đã thu trên link của mình, kèm số tiền và ảnh bill.'}),
      dl.cho_thu.map(x => h('div', {class: 'ev hen'}, h('b', {text: `${x.nd?.ma_kh || '?'} · ${x.buoc === 'dd' ? 'điều dưỡng · ' : x.vong === 2 ? 'vòng 2 · ' : ''}${x.nguoi} · ${x.ngay.split('-').reverse().join('/')}`}),
        h('div', {class: 'muted', text: [...['tong tien', 'da thu', 'tien coc', 'con no'].map(t => lay1(x.nd, t) ? `${({'tong tien': 'Tổng', 'da thu': 'Đã thu', 'tien coc': 'Cọc', 'con no': 'Còn nợ'})[t]}: ${lay1(x.nd, t)}` : ''), x.con_no ? (x.hen_thu ? 'hẹn thu ' + x.hen_thu.split('-').reverse().join('/') + (x.hen_thu <= homNay() ? ' (ĐÃ ĐẾN HẠN)' : '') : (lay1(x.nd, 'thu no') || 'còn nợ')) : 'chưa có bill'].filter(Boolean).join(' · ')})))) : null;
    // hoàn tiền: lễ tân lên phiếu, không cần duyệt; chưa hoàn thì chờ tích Đã hoàn kèm bill
    const TT_H = {cho_duyet: 'CHƯA HOÀN', cho_chi: 'CHƯA HOÀN', tu_choi: 'TỪ CHỐI', da_hoan: 'ĐÃ HOÀN'};
    const hoanDs = dl.hoan || [], hoanCho = hoanDs.filter(x => x.trang_thai === 'cho_duyet' || x.trang_thai === 'cho_chi');
    const dongHoan = x => {
      const vung = h('div', {}), ma = x.nd?.ma_kh || '?';
      const formChi = () => {
        const tH = (layH(x.nd, 'so tien hoan') || layH(x.nd, 'xin hoan')).replace(/\D/g, ''); const oTien = h('input', {inputmode: 'numeric', value: tH ? Number(tH).toLocaleString('vi-VN') : ''}); tienVN(oTien);
        const oHt = h('select', {}, ['Chuyển khoản', 'Tiền mặt'].map(t => h('option', {value: t, text: t})));
        const oBill = h('input', {type: 'file', multiple: true, accept: 'image/*'});
        const fc = h('form', {}, truong('Số tiền đã trả lại khách', oTien), truong('Hình thức', oHt), truong('Ảnh bill trả tiền / phiếu chi (bắt buộc)', oBill),
          nutGui('Xác nhận đã hoàn', () => chay(fc, async () => {
            const tien = oTien.value.replace(/\D/g, '');
            if (!Number(tien)) throw new Error('Ghi số tiền đã trả lại khách');
            if (!oBill.files.length) throw new Error('Chưa chọn ảnh bill trả tiền hoặc phiếu chi. Không có bill thì chưa tính là đã hoàn.');
            const nd = {ma_kh: ma, nguoi_gui: S.me?.ten_hien || S.me?.username || 'Quản lý', buoc: 'hoan_chi', truong: [['Đã hoàn tiền', Number(tien).toLocaleString('vi-VN') + ' đ'], ['Hình thức', oHt.value]]};
            const tep = []; for (const f of oBill.files) tep.push(await C.niemPhong({src: await nenAnh(f), ten: 'Bill hoàn tiền - ' + f.name}, {chu: S.pubs.chu}));
            await api('POST', '/api/bg-ql/hoan/chi', {id: x.id, env: await C.niemPhong(nd, {chu: S.pubs.chu}), env_k: await maHoaK(nd), tep});
            await tai(); })));
        vung.replaceChildren(fc);
      };
      return h('div', {class: 'ev ' + (x.trang_thai === 'da_hoan' ? 'den' : 'hen')},
        h('b', {text: `${ma} · ${TT_H[x.trang_thai] || x.trang_thai} · ${x.nguoi_bao ? x.nguoi_bao + ' nhận tin · ' : ''}Lễ tân ${x.nguoi} lên phiếu ${gioPhut(x.luc)} ${x.ngay.split('-').reverse().slice(0, 2).join('/')}`}),
        x.nd ? truongDs(x.nd) : h('div', {class: 'muted', text: 'Khoá cũ: mở ở Tra cứu theo mã.'}),
        x.duyet ? h('div', {class: 'muted', text: `${x.trang_thai === 'tu_choi' ? 'Từ chối' : 'Duyệt'} bởi ${x.duyet_nguoi} ${gioPhut(x.duyet_luc)}: ${x.duyet.truong.map(([a, b]) => a + ' ' + b).join(' · ')}`}) : null,
        x.chi ? h('div', {class: 'muted', text: `Đã hoàn ${layH(x.chi, 'da hoan')} (${layH(x.chi, 'hinh thuc')}) · ${x.chi_nguoi} ${gioPhut(x.chi_luc)} · có bill, ảnh xem ở Tra cứu`}) : null,
        x.trang_thai === 'cho_chi' || x.trang_thai === 'cho_duyet' ? h('button', {type: 'button', class: 'btn small', text: 'Đã hoàn tiền (gửi bill)', onclick: formChi}) : null, vung);
    };
    const theHoan = hoanDs.length ? card(h('h2', {text: `Hoàn tiền: ${hoanCho.length} phiếu chưa hoàn`}),
      h('p', {class: 'sub', text: 'Tư vấn hoặc telesale báo khách đòi hoàn trong nhóm, lễ tân lên phiếu với số tiền hoàn. Không cần duyệt. Trả tiền xong lễ tân tích Đã hoàn và gửi bill; chưa có bill là chưa hoàn. Anh hoặc quản lý cũng bấm Đã hoàn ở đây được.'}),
      hoanCho.map(dongHoan), hoanDs.length > hoanCho.length ? h('details', {}, h('summary', {text: `Đã xử lý 30 ngày gần nhất (${hoanDs.length - hoanCho.length})`}), hoanDs.filter(x => !hoanCho.includes(x)).map(dongHoan)) : null) : null;
    // khách có hoàn tiền: đã thanh toán (lễ tân + 2 vòng) - đã hoàn = thực thu
    const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vndT = n => n.toLocaleString('vi-VN') + ' đ';
    const ttVong = d => { if (!d?.nd) return {tong: 0, tt: 0, no: 0}; const tong = soT(lay1(d.nd, 'tong tien'));
      if (!tong) return {tong: 0, no: 0, tt: d.thu_sau && !d.co_bill ? 0 : soT(lay1(d.nd, 'da thu')) + soT(lay1(d.nd, 'tien coc'))};
      const no = d.da_thu_luc ? 0 : d.con_no ? soT(lay1(d.nd, 'con no')) : d.thu_sau ? (d.co_bill ? 0 : tong) : Math.max(0, tong - soT(lay1(d.nd, 'da thu')) - soT(lay1(d.nd, 'tien coc')));
      return {tong, no: Math.min(tong, no), tt: tong - Math.min(tong, no)}; };
    const tongKetHoan = (ma, l, ds) => {
      const hn = (dl.hoan || []).find(x => x.nd?.ma_kh === ma); if (!hn) return null;
      const vg = ds.map(ttVong), phi = l?.co_bill ? soT(lay1(l.nd, 'so tien thu')) : 0;
      const tong = vg.reduce((a, v) => a + v.tong, 0), tt = vg.reduce((a, v) => a + v.tt, 0) + phi, no = vg.reduce((a, v) => a + v.no, 0);
      const xin = soT(layH(hn.nd, 'so tien hoan') || layH(hn.nd, 'xin hoan')), da = hn.trang_thai === 'da_hoan' ? soT(layH(hn.chi, 'da hoan')) || xin : 0;
      return h('div', {class: 'muted', text: 'Sau hoàn tiền: ' + [tong ? `Tổng bill ${vndT(tong)}` : '', `Đã thanh toán ${vndT(tt)}${phi ? ` (gồm phí lễ tân ${vndT(phi)})` : ''}`,
        da ? `Đã hoàn ${vndT(da)}` : xin ? `Chờ hoàn ${vndT(xin)} (chưa có bill, chưa trừ)` : '', `Thực thu ${vndT(Math.max(0, tt - da))}`, `Còn nợ ${da ? '0 đ (khách huỷ)' : vndT(no)}`].filter(Boolean).join(' · ')}); };
    const theDs = card(h('h2', {text: `Bàn giao ngày ${ngay.split('-').reverse().join('/')}: ${tele.length} khách tele, ${tele.filter(x => !dv.has(x.id)).length} chưa có tư vấn`}),
      truong('Ngày làm việc', oNgay),
      tele.length || rieng.length ? [...tele].reverse().map(x => { const d = dv.get(x.id), d2 = dv2.get(x.id), l = x.buoc === 'le_tan' ? x : lt.get(x.id); return h('div', {class: 'ev ' + (d || d2 ? 'den' : 'hen')},
        h('b', {text: `${x.nd?.ma_kh || '?'} · ${x.buoc === 'le_tan' ? 'Không qua tele' : `${x.link_vai === 'cskh' ? 'CSKH tái khám' : 'Tele'} ${x.nguoi} ${gioPhut(x.luc)}`} · ${l ? `Lễ tân ${l.nguoi} ${gioPhut(l.luc)}${l.co_bill ? ' (đã thu phí, có bill)' : ''}` : 'chưa tới lễ tân'}${d ? ` · Vòng 1 ${d.nguoi} ${gioPhut(d.luc)}${thuTxt(d)}` : d2 ? '' : ' · CHƯA CÓ TƯ VẤN'}${d2 ? ` · Vòng 2 ${d2.nguoi} ${gioPhut(d2.luc)}${thuTxt(d2)}` : ''}`}),
        x.buoc === 'le_tan' ? null : truongDs(x.nd), l ? [h('div', {class: 'muted', text: '--- Lễ tân ---'}), truongDs(l.nd)] : null, d ? [h('div', {class: 'muted', text: '--- Dịch vụ vòng 1 ---'}), truongDs(d.nd)] : null,
        d2 ? [h('div', {class: 'muted', text: '--- Vòng 2 ---'}), truongDs(d2.nd)] : null,
        (ddCua.get(x.id) || []).map(e => [h('div', {class: 'muted', text: `--- ${MUC_DD[e.muc] || 'Điều dưỡng'} · ${e.nguoi} ${gioPhut(e.luc)}${thuTxt(e)} ---`}), truongDs(e.nd)]),
        congDs(x.nd?.ma_kh),
        tongKetHoan(x.nd?.ma_kh, l, [d, d2, ...(ddCua.get(x.id) || []).filter(e => e.muc === 'upsale')].filter(Boolean))); })
        .concat(rieng.map(x => h('div', {class: 'ev den'}, h('b', {text: `${x.nd?.ma_kh || '?'} · Khách không qua tele · ${x.buoc === 'dd' ? (MUC_DD[x.muc] || 'Điều dưỡng') : x.vong === 2 ? 'Vòng 2' : 'Tư vấn'} ${x.nguoi} ${gioPhut(x.luc)}${x.buoc === 'dd' ? thuTxt(x) : ''}`}), truongDs(x.nd), congDs(x.nd?.ma_kh))))
        : h('p', {class: 'muted', text: 'Chưa có bàn giao nào.'}),
      h('p', {class: 'sub', text: 'Ảnh, ghi âm gửi kèm xem ở Tra cứu theo mã khách. 21h mỗi ngày bot báo anh nếu còn khách tele chưa có phần tư vấn.'}));
    // phiếu khách ký: danh mục + hồ sơ bị chặn đóng vì thiếu phiếu
    const TEN_BP = {le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};
    const hangKy = h('tbody', {});
    const motKy = (x = {}) => {
      const oT = h('input', {type: 'text', value: x.ten || '', placeholder: 'vd Phiếu cam kết thủ thuật'});
      const oV = h('select', {}, h('option', {value: '', text: '- Bộ phận -'}), Object.entries(TEN_BP).map(([v, t]) => h('option', {value: v, text: t, selected: x.vai === v})));
      const oB = h('input', {type: 'checkbox', checked: x.id ? !!x.bat : true});
      const oL = h('input', {type: 'checkbox', checked: x.ls != null ? !!x.ls : /^anh\b|lam sang/.test(String(x.ten || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase())});
      const tr = h('tr', {}, h('td', {}, oT), h('td', {}, oV), h('td', {}, h('label', {}, oB, ' Bắt buộc'), h('br'), h('label', {title: 'CSKH xem được ảnh này cho khách mình đã nhận chăm'}, oL, ' Ảnh lâm sàng (CSKH xem)')), h('td', {}, h('button', {type: 'button', class: 'btn phu', text: 'Xoá', onclick: () => tr.remove()})));
      tr.lay = () => ({id: x.id, ten: oT.value.trim(), vai: oV.value, bat: oB.checked, ls: oL.checked});
      hangKy.append(tr);
    };
    (dl.phieu_ky || []).forEach(motKy); if (!(dl.phieu_ky || []).length) motKy();
    const fKy = h('form', {}, h('table', {class: 'bang'}, h('thead', {}, h('tr', {}, h('th', {text: 'Tên phiếu khách ký'}), h('th', {text: 'Bộ phận chụp'}), h('th', {text: ''}), h('th', {text: ''}))), hangKy),
      h('button', {type: 'button', class: 'btn phu', text: '+ Thêm phiếu', onclick: () => motKy()}),
      nutGui('Lưu danh mục phiếu', () => chay(fKy, async () => { await api('POST', '/api/bg-ql/phieu-ky', {ds: [...hangKy.children].map(tr => tr.lay()).filter(x => x.ten)}); await tai(); alert('Đã lưu. Nhân viên mở lại link là thấy ô chụp phiếu mới.'); })));
    const theKy = card(h('h2', {text: 'Phiếu khách ký (hồ sơ bắt buộc)'}),
      h('p', {class: 'sub', text: 'Mỗi bộ phận thấy ô chụp các phiếu của mình trên link. Lễ tân xem lại từng ảnh, trả lại ảnh không đạt (mờ, thiếu chữ ký bác sĩ) và là người cuối bấm Hoàn thiện hồ sơ: còn thiếu ảnh phiếu bắt buộc thì KHÔNG đóng được, bot báo ngay vào nhóm lễ tân tên người phải bổ sung. Phiếu bắt buộc chỉ tính khi khách có qua bộ phận đó.'}),
      fKy,
      (dl.bo_sung || []).length ? [h('h3', {text: `Hồ sơ chưa hoàn thiện vì thiếu phiếu (${dl.bo_sung.length})`}),
        dl.bo_sung.map(r => h('div', {class: 'ev hen'}, h('b', {text: `${r.nd?.ma_kh || '?'} · lễ tân ${r.dd} bấm đóng ${gioPhut(r.luc)} ${r.ngay ? r.ngay.split('-').reverse().slice(0, 2).join('/') : ''}`}),
          h('div', {class: 'muted', text: 'Thiếu: ' + r.thieu.map(t => `${t.ten} (${TEN_BP[t.vai]} ${t.nguoi.join(', ')})`).join('; ')})))] : h('p', {class: 'muted', text: 'Không có hồ sơ nào bị chặn đóng vì thiếu phiếu.'}));
    // mẫu
    const tTele = h('textarea', {rows: 12, text: mauThanhChu(dl.mau.tele)}), tDv = h('textarea', {rows: 12, text: mauThanhChu(dl.mau.dv)}), tLt = h('textarea', {rows: 12, text: mauThanhChu(dl.mau.le_tan || [])});
    const fm = h('form', {}, h('div', {class: 'row'}, h('div', {}, truong('Ô của form tele (mỗi dòng 1 ô)', tTele)), h('div', {}, truong('Ô của form lễ tân', tLt)), h('div', {}, truong('Ô của form tư vấn', tDv))),
      nutGui('Lưu mẫu', () => chay(fm, async () => { await api('POST', '/api/bg-ql/mau', {tele: chuThanhMau(tTele.value, dl.mau.tele), le_tan: chuThanhMau(tLt.value, dl.mau.le_tan || []), dv: chuThanhMau(tDv.value, dl.mau.dv)}); await tai(); alert('Đã lưu mẫu. Nhân viên mở lại link là thấy ô mới.'); })));
    // danh mục dịch vụ tư vấn / điều dưỡng tích chọn
    const tDm = h('textarea', {rows: 14, text: (dl.dv_dm || []).map(g => `${g.nhom}: ${g.ds.join(', ')}`).join('\n')});
    const fDm = h('form', {}, truong('Mỗi dòng 1 nhóm, dạng "Tên nhóm: dịch vụ 1, dịch vụ 2, ..."', tDm),
      nutGui('Lưu danh mục dịch vụ', () => chay(fDm, async () => {
        const ds = tDm.value.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf(':'); if (i < 1) throw new Error(`Dòng "${x}" thiếu dấu ":" sau tên nhóm`); return {nhom: x.slice(0, i).trim(), ds: x.slice(i + 1).split(',').map(t => t.trim()).filter(Boolean)}; });
        await api('POST', '/api/bg-ql/dv-dm', {ds}); await tai(); alert('Đã lưu. Tư vấn, điều dưỡng mở lại link là thấy danh mục mới.'); })));
    const theDm = card(h('h2', {text: 'Danh mục dịch vụ (tư vấn, điều dưỡng tích chọn)'}),
      h('p', {class: 'sub', text: 'Ô Dịch vụ chốt của tư vấn, Dịch vụ bán và Dịch vụ đã làm của điều dưỡng chỉ cho tích theo danh mục này, không tự viết. Muốn ghi thêm thì nhân viên viết ở ô Ghi chú. Nhóm (Trong, Ngoài...) dùng để tính công điều dưỡng.'}), fDm);
    const theMau = card(h('h2', {text: 'Mẫu form'}),
      h('p', {class: 'sub', text: 'Mã KH và người bàn giao luôn có sẵn. Mỗi dòng 1 ô. Dấu * đầu dòng = bắt buộc. Thêm [số], [ngày], [giờ], [dài] hoặc [nhân sự] ở cuối để đổi kiểu ô. Ô chọn: "Kết quả: Chốt làm / Không chốt / Hẹn lại". [nhân sự] lấy danh sách ở Kho > Danh mục.'}), fm);
    // CSKH: bổ sung SĐT gọi (nút Gọi/Zalo) cho khách cũ, trình duyệt chủ tự mở và niêm phong lại
    const theGoi = dl.khoa && K ? card(h('h2', {text: 'SĐT cho nút Gọi/Zalo của CSKH'}),
      h('p', {class: 'sub', text: 'CSKH bấm Gọi hoặc Kết bạn Zalo mà không thấy số trên form. Phiếu mới tự có. Phiếu cũ (1 năm gần nhất) bấm nút dưới để bổ sung. Khoá gọi được tạo khi anh tạo tài khoản CSKH đầu tiên.'}),
      nutGui('Bổ sung SĐT gọi cho khách cũ', async () => {
        const g = await api('GET', '/api/bg-ql/goi');
        if (!g.pub) throw new Error('Chưa có khoá gọi: tạo tài khoản CSKH trước (tab Người dùng)');
        const pg = {goi: await C.nhapCongKhai(g.pub)}, ds = [];
        let tong = 0;
        for (;;) {
          const {ds: thieu} = await api('GET', '/api/bg-ql/sdt-thieu');
          if (!thieu.length) break;
          const lo = [];
          for (const x of thieu) {
            let so = '';
            try { const nd = await C.moNiemPhong(x.env, 'chu', S.privChu); so = String(nd.sdt || layH(nd, 'sdt') || layH(nd, 'dien thoai') || '').replace(/[^\d+]/g, ''); } catch {}
            // không có số vẫn ghi dấu rỗng để không quét lại mãi
            lo.push({id: x.id, sdt_goi: await C.niemPhong({sdt: so.length >= 9 ? so : ''}, pg)});
          }
          tong += (await api('POST', '/api/bg-ql/sdt-goi', {ds: lo})).n;
          if (thieu.length < 400) break;
        }
        alert(`Đã bổ sung ${tong} khách.`);
      })) : null;
    const daDongBo = h('p', {class: 'sub', text: ''});
    const theCu = dl.khoa && K ? card(h('h2', {text: 'Khách cũ cho CSKH tra cứu'}),
      h('p', {class: 'sub', text: 'Đưa khách trong kho hồ sơ (Theo ngày) sang mục Tra cứu và Theo ngày của CSKH. Chỉ gửi mã, tên, ngày đến, tên dịch vụ (mã hoá bằng khoá bàn giao). Không gửi tiền, ghi chú, chẩn đoán. SĐT chỉ nằm trong nút Gọi/Zalo. Bấm lại bất cứ lúc nào để cập nhật.'}),
      daDongBo,
      nutGui('Đồng bộ khách cũ cho CSKH', async () => {
        await napTenHien();
        const r = await api('GET', `/api/chu/phieu?tinh_den=1&tu=2020-01-01&den=${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)}`);
        const g = await api('GET', '/api/bg-ql/goi'), pg = g.pub ? {goi: await C.nhapCongKhai(g.pub)} : null;
        const ngayOf = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
        const m = new Map();
        for (const p of r.phieu) {
          if (p.loai === 'lich_hen' || p.thay_boi) continue;
          let nd; try { nd = await C.moNiemPhong(p.env, 'chu', S.privChu); if (p.env_phu) nd = {...await C.moNiemPhong(p.env_phu, 'chu', S.privChu), ...nd}; } catch { continue; }
          const ma = chuanMa(nd.ma_kh || ''); if (!ma) continue;
          const x = m.get(ma) || {ma, ten: '', so: '', dv: new Set(), ngay: new Map()};
          x.ten ||= nd.ho_ten || layH(nd, 'ho ten') || '';
          const so = String(nd.sdt || layH(nd, 'sdt') || '').replace(/[^\d+]/g, ''); if (so.length >= 9) x.so = so;
          const dv = nd.dich_vu || layH(nd, 'dich vu') || '';
          if (dv) x.dv.add(String(dv).slice(0, 80));
          // ngày đến: tin nhóm, khách đến, điều trị, bàn giao (sheet thu tiền chỉ lấy tên dịch vụ, không lấy ngày)
          if (p.loai !== 'thu_tien' && !p.ghi_am) { const d = p.den_p || ngayOf(p.luc); if (!x.ngay.has(d)) x.ngay.set(d, new Set()); if (dv) x.ngay.get(d).add(String(dv).slice(0, 80)); }
          m.set(ma, x);
        }
        const ds = [...m.values()].filter(x => x.ngay.size);
        let tong = 0;
        for (let i = 0; i < ds.length; i += 200) {
          const lo = [];
          for (const x of ds.slice(i, i + 200)) {
            const ten = x.ten || TEN_HIEN.get(x.ma) || '';
            const cu = [...x.ngay].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([ngay, d]) => ({ngay, dv: [...d].join(', ')}));
            lo.push({ma: x.ma, ngay: cu.map(c => c.ngay), env_k: await maHoaK({ma_kh: x.ma, truong: [['Họ tên', ten], ['Dịch vụ', [...x.dv].join(', ')]], cu}),
              sdt_goi: pg && x.so ? await C.niemPhong({sdt: x.so}, pg) : null});
          }
          tong += (await api('POST', '/api/bg-ql/cs-cu', {ds: lo})).n;
          daDongBo.textContent = `Đang gửi... ${tong}/${ds.length}`;
        }
        daDongBo.textContent = `Đã đồng bộ ${tong} khách cũ.`;
        alert(`Đã đồng bộ ${tong} khách cũ sang cho CSKH.`);
      })) : null;
    // Nạp hồ sơ CSKH cũ từ Google Sheet (.xlsx tải về máy): đọc và mã hoá ngay trên trình duyệt này, không gửi file đi đâu
    const baoBang = h('p', {class: 'sub', text: ''}), oBang = h('input', {type: 'file', accept: '.xlsx', multiple: true});
    const theBang = dl.khoa && K ? card(h('h2', {text: 'Nạp hồ sơ CSKH cũ từ Google Sheet'}),
      h('p', {class: 'sub', text: 'Mở từng bảng HỒ SƠ CSKH trên Google Sheet, bấm Tệp > Tải xuống > Microsoft Excel (.xlsx), rồi chọn cả 2 file ở đây. App lấy các tab HỒ SƠ KH theo tháng: mã, tên, năm sinh, ngày làm DV, dịch vụ, sản phẩm, ekip, các lần gọi chăm sóc và ghi chú. KHÔNG lấy Tổng bill, nơi ở, nghề nghiệp; số tiền trong ghi chú bị che. SĐT chỉ nằm trong nút Gọi/Zalo và để CSKH tra bằng số. Khách tự về đúng CSKH ghi ở cột CSKH PHỤ TRÁCH. Nạp lại bao nhiêu lần cũng được, lần sau thay lần trước.'}),
      oBang, baoBang,
      nutGui('Nạp vào cho CSKH', async () => {
        if (!oBang.files.length) return alert('Chọn file .xlsx trước');
        const {docHoSoCs} = await import('./xlsx.js');
        const g = await api('GET', '/api/bg-ql/goi'), pg = g.pub ? {goi: await C.nhapCongKhai(g.pub)} : null;
        const {nhom, dem} = await docHoSoCs(oBang.files, C.chuanSo, khongDauVN);
        if (!dem.dong) return alert('Không thấy tab HỒ SƠ KH nào có cột TÊN KH. Kiểm tra lại file .xlsx.');
        if (!confirm(`Đọc được ${dem.dong} dòng, ${nhom.size} khách từ ${dem.tab.length} tab:\n${dem.tab.join(', ')}\n\nGửi lên cho CSKH?`)) return;
        const ds = [...nhom.entries()];
        let tong = 0, nhan = 0;
        for (let i = 0; i < ds.length; i += 200) {
          const lo = [];
          for (const [kh, dongs] of ds.slice(i, i + 200)) {
            dongs.sort((a, b) => (a.ngay || '') < (b.ngay || '') ? -1 : 1);
            const cuoi = dongs.at(-1), ma = dongs.find(d => d.ma)?.ma || '', so = [...dongs].reverse().find(d => d.so)?.so || '';
            const ten = [...dongs].reverse().find(d => d.ten)?.ten || '', ns = dongs.find(d => d.ns)?.ns || '';
            const dvs = [...new Set(dongs.map(d => d.dv).filter(Boolean))].join(', ');
            const bang = dongs.map(({ten: _t, ns: _n, ma: _m, so: _s, ...d}) => d);
            const ngays = [...new Set(dongs.flatMap(d => [d.ngay, ...d.cs.map(c => c.ngay)]).filter(Boolean))];
            lo.push({ma, an: ma ? null : await C.bamK(K.raw, 'khach', kh), ngay: ngays, cskh: [...dongs].reverse().find(d => d.cskh)?.cskh || '',
              env_k: await maHoaK({ma_kh: ma, truong: [['Họ tên', ten], ['Năm sinh', ns], ['Dịch vụ', dvs]], bang}),
              env_ten: await maHoaK({ma_kh: ma, truong: [['Họ tên', ten]]}),
              sdt_goi: pg && so ? await C.niemPhong({sdt: so}, pg) : null, bi_danh: so ? [await C.bamK(K.raw, 'sdt', so)] : []});
          }
          const r = await api('POST', '/api/bg-ql/cs-bang', {ds: lo}); tong += r.n; nhan += r.nhan;
          baoBang.textContent = `Đang gửi... ${tong}/${ds.length}`;
        }
        oBang.value = '';
        baoBang.textContent = `Đã nạp ${tong} khách (${dem.dong} dòng). Tự giao cho CSKH phụ trách: ${nhan} khách.`;
        alert(baoBang.textContent);
      })) : null;
    if (theBang) api('GET', '/api/bg-ql/cs-bang').then(r => { baoBang.textContent = r.n ? `Đã có ${r.n} khách từ bảng cũ.` : 'Chưa nạp lần nào.'; }).catch(() => {});
    if (theCu) api('GET', '/api/bg-ql/cs-cu').then(r => { daDongBo.textContent = r.n ? `Đã có ${r.n} khách cũ, lần cuối ${new Date(r.luc).toLocaleString('vi-VN')}.` : 'Chưa đồng bộ lần nào.'; }).catch(() => {});
    noi.replaceChildren(theKhoa, theDon, theTg, theLink, theGoi, theCu, theBang, dl.khoa && K ? theHoan : null, dl.khoa && K ? theChoThu : null, dl.khoa && K ? theDs : null, theKy, theDm, theMau);
  };
  await tai();
  return noi;
}
// ---------- kho vật tư (chỉ chủ) ----------
const TEN_LOAI_KHO = {nhap: 'Nhập', ban: 'Xuất bán', dung: 'Xuất dùng', dc: 'Điều chỉnh', chuyen: 'Chuyển đi', nhan: 'Nhận về'};
const soKho = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('vi-VN');
// Đề xuất thu chi (giống phê duyệt Lark): quản lý/chủ duyệt, chi, gửi bill lại; quỹ chi nhanh lễ tân
function manDeXuat() {
  const noi = h('div', {}), nav = h('div', {class: 'kho-nav'});
  let tab = 'cho', d = null;
  const kCache = new Map();
  const b64u = u8 => { let s = ''; for (const c of u8) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const canKhoa = () => { if (!S.privChu) throw new Error('Đăng nhập lại để mở khoá'); };
  async function khoaLink(k_env) {
    const kh = JSON.stringify(k_env); if (kCache.has(kh)) return kCache.get(kh);
    canKhoa();
    const {k} = await C.moNiemPhong(k_env, 'chu', S.privChu);
    const v = {raw: k, key: await crypto.subtle.importKey('raw', unb(k.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - k.length % 4) % 4)), 'AES-GCM', false, ['encrypt', 'decrypt'])};
    kCache.set(kh, v); return v;
  }
  const docTep = f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => fail(new Error('Không đọc được ' + f.name)); r.readAsDataURL(f); });
  async function nen(f) {
    if (f.size > 15e6) throw new Error(`Tệp "${f.name}" nặng quá 15MB`);
    if (!f.type.startsWith('image/') || f.size < 700e3) return docTep(f);
    try {
      const bm = await createImageBitmap(f), tl = Math.min(1, 1800 / Math.max(bm.width, bm.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * tl); cv.height = Math.round(bm.height * tl);
      cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.85);
    } catch { return docTep(f); }
  }
  const vnd = n => tien(n) + ' đ';
  const TEN_TEP = {kem: 'Đính kèm', hang: 'Ảnh hàng', hd: 'Hoá đơn', vat: 'VAT', chi: 'Bill đã chi'};
  const LOAI = {de_xuat: 'Đề xuất', quy_chi: 'Chi quỹ lễ tân', bu_quy: 'Xin bù quỹ lễ tân'};
  const linkDay = async l => `${location.origin}/dx/${l.token}#${(await khoaLink(JSON.parse(l.k_env))).raw}`;
  async function xemTep(t, x, vung) {
    vung.replaceChildren(h('span', {class: 'muted', text: 'Đang mở...'}));
    try {
      const r = await api('GET', '/api/dx-ql/tep/' + t.id);
      const kenv = r.env.kid ? d.bg_khoa?.env : r.k_env;
      if (!kenv) throw new Error('thiếu khoá mở tệp');
      const {key} = await khoaLink(kenv);
      const f = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb(r.env.iv)}, key, unb(r.env.ct))));
      vung.replaceChildren(f.mime?.startsWith('image/') ? h('img', {src: f.data, class: 'dx-anh'}) : h('a', {href: f.data, download: f.ten || 'tep', text: 'Tải ' + (f.ten || 'tệp')}));
    } catch (e) { vung.replaceChildren(loi('Không mở được: ' + e.message)); }
  }
  function phieu(x) {
    const vung = h('div');
    const kLink = d.link.find(l => l.token === x.token);
    const tep = x.tep.map(t => h('button', {type: 'button', class: 'btn small sec', text: (t.loai === 'chi' ? '💸 ' : '📎 ') + (TEN_TEP[t.loai] || t.loai), onclick: () => xemTep(t, x, vung)}));
    const nut = [];
    const lyDo = async (viec, hoi) => { const ly = prompt(hoi); if (!ly?.trim()) return; await api('POST', '/api/dx-ql/xu-ly', {id: x.id, viec, ly_do: ly.trim()}); await mo(); };
    const chi = viec => async () => {
      const i = h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf'});
      const gc = h('input', {placeholder: 'Ghi chú (tuỳ chọn): chuyển khoản / tiền mặt...'});
      const e = loi('');
      const hop = h('div', {class: 'dx-chi'}, h('b', {text: 'Gửi bill đã chi để báo nhân sự'}), i, gc, e,
        nutGui(viec === 'duyet_chi' ? 'Duyệt + xác nhận đã chi' : 'Xác nhận đã chi', async () => {
          e.textContent = '';
          if (!i.files.length) { e.textContent = 'Chọn ảnh bill'; return; }
          const laBg = x.nguon === 'bg';
          if (laBg && !d.bg_khoa) throw new Error('Chưa có khoá bàn giao');
          if (!laBg && !kLink) throw new Error('Link đề xuất cũ đã mất khoá');
          const {key} = await khoaLink(laBg ? d.bg_khoa.env : JSON.parse(kLink.k_env)), bill = [];
          for (const f of i.files) {
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify({ten: f.name, mime: f.type, data: await nen(f)})));
            bill.push({...(laBg ? {kid: d.bg_khoa.kid} : {}), iv: b64(iv), ct: b64(new Uint8Array(ct))});
          }
          await api('POST', '/api/dx-ql/xu-ly', {id: x.id, viec, bill, ghi_chu: gc.value.trim()}); await mo();
        }));
      vung.replaceChildren(hop);
    };
    const thuChi = (x.nhom || 'thu_chi') === 'thu_chi';
    if (x.trang_thai === 'cho_duyet' && !thuChi) {
      nut.push(nutGui('Duyệt', async () => { const gc = prompt('Ghi chú khi duyệt (có thể bỏ trống)'); if (gc === null) return; await api('POST', '/api/dx-ql/xu-ly', {id: x.id, viec: 'duyet', ghi_chu: gc.trim()}); await mo(); }));
    } else if (x.trang_thai === 'cho_duyet') {
      nut.push(nutGui(x.phong === 'kho' && x.loai === 'de_xuat' ? 'Duyệt (kho nhập hàng)' : 'Duyệt', async () => { await api('POST', '/api/dx-ql/xu-ly', {id: x.id, viec: 'duyet'}); await mo(); }));
      nut.push(nutGui('Duyệt + chi luôn', chi('duyet_chi'), true));
    }
    if (['cho_chi', 'cho_hang'].includes(x.trang_thai)) nut.push(nutGui(x.trang_thai === 'cho_hang' ? 'Chi luôn (chưa có hoá đơn)' : 'Đã chi, gửi bill', chi('chi'), x.trang_thai === 'cho_hang'));
    if (['cho_duyet', 'cho_hang', 'cho_chi'].includes(x.trang_thai)) nut.push(nutGui('Từ chối', () => lyDo('tu_choi', 'Lý do từ chối?'), true));
    if (x.loai === 'quy_chi' && x.trang_thai === 'da_ghi' && !x.bu_id) nut.push(nutGui('Huỷ khoản ghi sai', () => lyDo('huy', 'Lý do huỷ khoản chi này?'), true));
    const mau = {cho_duyet: 'cho', cho_hang: 'cho', cho_chi: 'cho', tu_choi: 'fail', huy: 'fail'}[x.trang_thai] || 'ok';
    const el = h('div', {class: 'dx-dong dx-' + mau},
      h('div', {}, h('b', {text: `${x.so}${thuChi || x.tien ? ' · ' + vnd(x.tien) : ''}`}), ' ', h('span', {class: 'tag', text: x.nhom_ten || 'Thu chi'}), ' ', h('span', {class: 'tag', text: x.tt_ten})),
      h('div', {text: `${thuChi ? LOAI[x.loai] + ' · ' : x.tp ? (x.tp === 'phat' ? 'Đề xuất phạt · ' : 'Đề xuất thưởng · ') : ''}${x.phong_ten} · ${x.nguoi} · ${gio(x.luc)}`}),
      x.doi_tuong ? h('div', {}, 'Áp dụng cho: ', h('b', {text: x.doi_tuong})) : '',
      x.np_tu ? h('div', {}, 'Nghỉ: ', h('b', {text: `${ngayNgan(x.np_tu)} - ${ngayNgan(x.np_den)} (${Math.round((Date.parse(x.np_den) - Date.parse(x.np_tu)) / 864e5) + 1} ngày)`}), x.np_loai ? ' · ' + x.np_loai : '') : '',
      h('div', {}, h('b', {text: (x.danh_muc ? x.danh_muc + ': ' : '') + x.tieu_de})),
      x.noi_dung ? h('div', {class: 'muted', text: x.noi_dung}) : '',
      x.duyet_nguoi ? h('div', {class: 'muted', text: `${x.trang_thai === 'tu_choi' ? 'Từ chối' : x.trang_thai === 'huy' ? 'Huỷ' : 'Duyệt'}: ${x.duyet_nguoi} · ${gio(x.duyet_luc)}${x.ly_do ? ' · Lý do: ' + x.ly_do : ''}`}) : '',
      x.chi_luc ? h('div', {class: 'muted', text: `Đã chi: ${x.chi_nguoi} · ${gio(x.chi_luc)}${x.ghi_chu_chi ? ' · ' + x.ghi_chu_chi : ''}`}) : !thuChi && x.ghi_chu_chi ? h('div', {class: 'muted', text: 'Ghi chú duyệt: ' + x.ghi_chu_chi}) : '',
      x.loai === 'bu_quy' && x.bu_cho ? h('div', {class: 'muted', text: `Bù cho ${JSON.parse(x.bu_cho).length} khoản đã chi từ quỹ`}) : '',
      tep.length ? h('div', {class: 'dx-tep'}, tep) : '', nut.length ? h('div', {class: 'dx-tep'}, nut) : '', vung);
    el.dataset.so = x.so; return el;
  }
  function veQuy() {
    const q = d.quy;
    const iM = h('input', {inputmode: 'numeric', value: q.muc}), iN = h('input', {inputmode: 'numeric', value: q.nhac});
    const ds = d.ds.filter(x => x.phong === 'le_tan');
    return [card(h('h2', {text: 'Quỹ chi nhanh lễ tân'}), h('div', {class: 'dx-so', text: vnd(q.so_du)}),
      h('p', {class: 'muted', text: `Định mức ${vnd(q.muc)} · đã chi chưa bù ${vnd(q.chua_bu)} (${q.so_khoan_chua_bu} khoản)${q.dang_xin ? ` · đang xin bù ${q.dang_xin.so}` : ''}`}),
      h('div', {class: 'row'}, truong('Định mức quỹ (đ)', iM), truong('Nhắc khi dưới (đ)', iN)),
      nutGui('Lưu mức quỹ', async () => { await api('POST', '/api/dx-ql/quy-muc', {muc: Number(iM.value.replace(/\D/g, '')), nhac: Number(iN.value.replace(/\D/g, ''))}); await mo(); }, true)),
      card(h('h2', {text: 'Sổ quỹ lễ tân (45 ngày)'}), ds.length ? ds.map(phieu) : h('p', {class: 'muted', text: 'Chưa có khoản nào.'}))];
  }
  async function veLink() {
    const iTen = nhap('ten', {placeholder: 'Tên link (vd Lễ tân, Kho, HCNS)'});
    const iP = h('select', {}, Object.entries(d.phong).map(([k, t]) => h('option', {value: k, text: t})));
    const ds = [];
    for (const l of d.link) {
      ds.push(h('div', {class: 'dx-dong' + (l.thu_hoi ? ' dx-fail' : '')}, h('b', {text: `${l.ten} · ${d.phong[l.phong] || l.phong}`}),
        h('div', {class: 'muted', text: `${l.luot} lượt gửi · tạo ${gio(l.tao_luc)}${l.thu_hoi ? ' · ĐÃ THU HỒI' : ''}`}),
        l.thu_hoi ? '' : h('div', {class: 'dx-tep'},
          nutGui('Sao chép link', async () => { await navigator.clipboard.writeText(await linkDay(l)); alert('Đã chép link. Gửi riêng cho bộ phận, link có khoá mở tệp.'); }),
          nutGui('Thu hồi', async () => { if (!confirm('Thu hồi link này? Người đang giữ link sẽ không gửi được nữa.')) return; await api('POST', '/api/dx-ql/link-thu-hoi', {token: l.token}); await mo(); }, true))));
    }
    return [card(h('h2', {text: 'Tạo link đề xuất cho bộ phận'}),
      h('p', {class: 'muted', text: 'Mỗi bộ phận 1 link. Link Quầy lễ tân có thêm quỹ chi nhanh. Link Kho có bước gửi hàng + hoá đơn + VAT sau khi duyệt.'}),
      truong('Tên link', iTen), truong('Bộ phận', iP),
      nutGui('Tạo link', async () => {
        if (!iTen.value.trim()) throw new Error('Đặt tên link');
        canKhoa();
        const raw = b64u(crypto.getRandomValues(new Uint8Array(32)));
        const k_env = await C.niemPhong({k: raw}, {chu: S.pubs.chu});
        const {token} = await api('POST', '/api/dx-ql/link', {ten: iTen.value.trim(), phong: iP.value, k_env});
        await navigator.clipboard.writeText(`${location.origin}/dx/${token}#${raw}`).catch(() => {});
        alert('Đã tạo và chép link.'); await mo();
      })), card(h('h2', {text: 'Các link'}), ds.length ? ds : h('p', {class: 'muted', text: 'Chưa có link.'}))];
  }
  function veTg() {
    const vung = h('div');
    const ds = (d.ql_tg || []).map(x => h('div', {class: 'dx-dong'}, h('b', {text: x.ten}), h('div', {class: 'muted', text: 'Gắn lúc ' + gio(x.luc)}),
      h('div', {class: 'dx-tep'}, nutGui('Bỏ gắn', async () => { if (!confirm('Bỏ gắn Telegram này? Sẽ không nhận báo đề xuất nữa.')) return; await api('POST', '/api/dx-ql/tg-go', {tg_id: x.tg_id}); await mo(); }, true))));
    return [card(h('h2', {text: 'Nhận báo đề xuất qua Telegram riêng'}),
      h('p', {class: 'muted', text: 'Có đề xuất mới, bot nhắn riêng cho quản lý đã gắn. Duyệt, từ chối hay chi xong, bot nhắn riêng lại cho nhân sự gửi (nếu link của họ đã gắn Telegram).'}),
      nutGui('Lấy mã gắn Telegram', async () => {
        const r = await api('POST', '/api/dx-ql/tg-ma');
        const bot = r.bot || d.tg_bot;
        vung.replaceChildren(h('div', {class: 'dx-chi'}, h('div', {}, 'Mã: ', h('b', {class: 'dx-so', text: r.ma}), h('span', {class: 'muted', text: ' (dùng trong 15 phút)'})),
          h('ol', {}, h('li', {}, 'Mở bot ', bot ? h('a', {href: 'https://t.me/' + bot, target: '_blank', rel: 'noopener', text: '@' + bot}) : 'Telegram của phòng khám'),
            h('li', {text: 'Bấm nút Mở phiếu'}), h('li', {text: 'Chọn "Quản lý (nhận báo đề xuất)"'}), h('li', {text: 'Nhập mã trên rồi gửi'}))));
      }), vung),
      card(h('h2', {text: 'Telegram đã gắn'}), ds.length ? ds : h('p', {class: 'muted', text: 'Chưa gắn ai. Chưa gắn thì báo đề xuất gửi về Telegram riêng của chủ.'}))];
  }
  const TABS = [['cho', 'Chờ duyệt / chờ chi'], ['xong', 'Đã xử lý'], ['quy', 'Quỹ lễ tân'], ['tg', 'Telegram nhận báo']];
  const veNav = () => nav.replaceChildren(...TABS.map(([k, t]) => {
    const n = k === 'cho' && d ? d.ds.filter(x => ['cho_duyet', 'cho_chi', 'cho_hang'].includes(x.trang_thai)).length : 0;
    return h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { tab = k; ve(); }});
  }));
  const ve = async () => {
    veNav();
    try {
      if (tab === 'cho') {
        const ds = d.ds.filter(x => ['cho_duyet', 'cho_chi', 'cho_hang'].includes(x.trang_thai));
        const tong = ds.filter(x => x.trang_thai !== 'cho_duyet').reduce((a, x) => a + x.tien, 0);
        noi.replaceChildren(card(h('h2', {text: `Cần xử lý (${ds.length})`}), h('p', {class: 'muted', text: `Đã duyệt chờ chi: ${vnd(tong)}`}), ds.length ? ds.map(phieu) : h('p', {class: 'muted', text: 'Không có phiếu nào chờ.'})));
      } else if (tab === 'xong') {
        const ds = d.ds.filter(x => !['cho_duyet', 'cho_chi', 'cho_hang'].includes(x.trang_thai) && x.loai !== 'quy_chi');
        noi.replaceChildren(card(h('h2', {text: 'Đã xử lý (45 ngày)'}), ds.length ? ds.map(phieu) : h('p', {class: 'muted', text: 'Chưa có.'})));
      } else if (tab === 'quy') noi.replaceChildren(...veQuy());
      else noi.replaceChildren(...veTg());
    } catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  const mo = async () => { noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'})); try { d = await api('GET', '/api/dx-ql'); } catch (e) { noi.replaceChildren(loi(e.message)); return; } await ve(); };
  const moDau = async () => {
    await mo();
    const so = sessionStorage.getItem('dx_mo'); if (!so || !d) return;
    sessionStorage.removeItem('dx_mo');
    const x = d.ds.find(y => y.so === so);
    if (!x) return alert(`Không thấy phiếu ${so} (có thể đã quá 45 ngày).`);
    tab = ['cho_duyet', 'cho_chi', 'cho_hang'].includes(x.trang_thai) ? 'cho' : x.loai === 'quy_chi' ? 'quy' : 'xong';
    await ve();
    const el = noi.querySelector(`[data-so="${so}"]`);
    if (el) { el.scrollIntoView({block: 'center'}); el.style.outline = '3px solid #f59e0b'; setTimeout(() => { el.style.outline = ''; }, 6000); }
    if (tab !== 'cho') alert(`Phiếu ${so} đã được xử lý rồi (${x.tt_ten}).`);
  };
  moDau();
  return [card(h('h2', {text: 'Đề xuất'}), h('p', {class: 'muted', text: 'Nhân sự gửi đề xuất ở tab 📝 Đề xuất trong form của mình (thu chi, thưởng phạt, công việc). Quản lý duyệt, chi và gửi bill lại. Kho và HCNS: tạo link loại Kho / HCNS ở mục Bàn giao.'}), nav), noi];
}
function manKho(chiTab) {
  document.body.classList.add('rong');
  const nav = h('div', {class: 'kho-nav'}), noi = h('div', {});
  let tab = chiTab || 'ton', tom = null, dsVt = [];
  const laKho = S.me?.role === 'kho' || !!S.me?.tp_kho;
  const TABS = laKho ? [['ton', 'Tồn kho'], ['nhap', 'Nhập kho'], ['xuat', 'Xuất kho'], ['mini', 'Kho mini lễ tân'], ['de_xuat', 'Phiếu đề xuất'], ['kiem_ke', 'Kiểm kê'], ['canh', 'Cảnh báo hết hàng'], ['danh_muc', 'Danh mục']] : [['ton', 'Tồn kho'], ['mini', 'Kho mini lễ tân'], ['de_xuat', 'Phiếu đề xuất'], ['xu_ly', 'Cần xử lý'], ['tin', 'Tin nhóm kho'], ['nhap', 'Nhập kho (hoá đơn)'], ['phieu', 'Phiếu tay'], ['kiem_ke', 'Kiểm kê'], ['cong', 'Bảng công'], ['mau', 'Mẫu phiếu'], ['danh_muc', 'Danh mục'], ['canh', 'Cảnh báo hết hàng']];
  const veNav = () => nav.replaceChildren(...TABS.map(([k, t]) => {
    const n = !tom ? 0 : k === 'xu_ly' ? tom.cho_ghep + tom.can_nhap : k === 'de_xuat' ? tom.cho_xuat + (tom.cho_duyet || 0) : 0;
    return h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { tab = k; mo(); }});
  }));
  const taiTom = async (tu, den) => { tom = await api('GET', `/api/kho${tu ? `?tu=${tu}&den=${den}` : ''}`); dsVt = tom.vt; veNav(); return tom; };
  const mo = async () => {
    veNav(); noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'}));
    try { noi.replaceChildren(...[await ({ton: veTon, mini: veMini, xu_ly: veXuLy, tin: veTin, de_xuat: manPhieuKho, cong: veBangCong, mau: veMauPhieuKho, phieu: () => vePhieu(), nhap: veNhapHd, xuat: () => vePhieu({loai: 'ban', tieu: 'Xuất kho'}), canh: veCanh, kiem_ke: veKiemKe, danh_muc: veDanhMuc, ncc: () => veNcc('ncc'), bh_tb: () => veNcc('bh')})[tab]()].flat()); }
    catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  const chonVt = (gt = '', chiHien = true) => h('select', {}, h('option', {value: '', text: '-- chọn vật tư --'}),
    dsVt.filter(v => !chiHien || !v.an || String(v.id) === String(gt)).map(v => h('option', {value: v.id, text: v.ten + (v.dvt ? ` (${v.dvt})` : ''), selected: String(v.id) === String(gt) || null})));

  // Tồn kho
  async function veTon() {
    const f = h('form', {}, oKhoang(homNay(), homNay()));
    // Số tủ không cố định 10 (chủ 29/12): danh sách tủ = 1..max(10, tủ lớn nhất đang dùng), kho thêm tủ mới bằng mục "+ Tủ khác"
    const soTu = () => Math.max(10, ...dsVt.map(v => Number(v.vi_tri) || 0));
    const oViTri = h('select', {});
    const veLocTu = () => { const gt = oViTri.value; oViTri.replaceChildren(h('option', {value: '', text: 'Mọi tủ'}), h('option', {value: '0', text: 'Chưa xếp tủ'}), ...Array.from({length: soTu()}, (_, i) => h('option', {value: String(i + 1), text: 'Tủ ' + (i + 1)}))); oViTri.value = gt; };
    veLocTu();
    const oTim = h('input', {type: 'search', placeholder: 'Tìm vật tư...'}), bangNoi = h('div', {}), the = h('div', {class: 'tot'}), nhanKh = h('p', {class: 'kho-khoang'});
    let khTu = homNay(), khDen = homNay();
    const xemKh = async (tu, den) => { f.elements.tu.value = tu; f.elements.den.value = den; khTu = tu; khDen = den; await taiTom(tu, den); ve(); };
    const ve = () => {
      const q = khongDauVN(oTim.value.trim());
      const ds = dsVt.filter(v => !v.an && (!q || khongDauVN(v.ten).includes(q)) && (oViTri.value === '' || String(v.vi_tri || 0) === oViTri.value));
      const chonViTri = v => {
        const n = soTu(), o = h('select', {class: 'kho-vitri', title: 'Đồ này để ở tủ nào', onclick: e => e.stopPropagation()}, h('option', {value: '', text: '-'}), Array.from({length: n}, (_, i) => h('option', {value: String(i + 1), text: String(i + 1), selected: v.vi_tri === i + 1 || null})), h('option', {value: 'moi', text: '+ Tủ khác'}));
        o.addEventListener('change', async () => {
          const cu = v.vi_tri; let gt = o.value;
          if (gt === 'moi') {
            const s = prompt(`Nhập số tủ cho "${v.ten}" (1 đến 99). Hiện đang có tủ 1 đến ${n}.`, String(n + 1));
            const so = Number(String(s ?? '').trim());
            if (!s || !Number.isInteger(so) || so < 1 || so > 99) { if (s) alert('Số tủ phải là số nguyên từ 1 đến 99'); o.value = cu ? String(cu) : ''; return; }
            gt = String(so);
          }
          o.disabled = true;
          try { await api('POST', '/api/kho/vi-tri', {id: v.id, vi_tri: gt}); v.vi_tri = gt ? Number(gt) : null; if (o.value === 'moi' || Number(gt) > n) { veLocTu(); ve(); return; } }
          catch (e) { alert(e.message); o.value = cu ? String(cu) : ''; }
          o.disabled = false;
        });
        return o;
      };
      const het = dsVt.filter(v => !v.an && v.toi_thieu > 0 && v.ton <= v.toi_thieu).length, am = dsVt.filter(v => !v.an && v.ton < 0).length;
      the.replaceChildren(...[['Vật tư', ds.length], ['Sắp hết', het], ['Tồn âm (thiếu phiếu nhập)', am], ['Cần xử lý', tom.cho_ghep + tom.can_nhap]]
        .map(([a, b]) => h('div', {}, h('span', {class: 'muted', text: a}), h('b', {text: String(b)}))));
      let nhom = null; const dong = [];
      for (const v of ds) {
        if (v.nhom !== nhom) { nhom = v.nhom; dong.push(h('tr', {class: 'kho-nhom'}, h('td', {colspan: 9}, h('div', {class: 'kho-nhom-nhan'}, h('span', {class: 'dinh', text: nhom || 'Chưa xếp nhóm'}))))); }
        const canh = v.ton < 0 ? 'am' : v.toi_thieu > 0 && v.ton <= v.toi_thieu ? 'het' : '';
        dong.push(h('tr', {class: 'kho-dong ' + canh, onclick: () => veLichSu(v.id)},
          h('td', {}, h('span', {class: 'vt-o'}, anhNhoVt(v), h('span', {}, h('b', {text: v.ten}), v.dvt ? h('span', {class: 'muted', text: ' ' + v.dvt}) : null))),
          h('td', {class: 'c'}, chonViTri(v)),
          h('td', {class: 'n', text: v.nhap ? soKho(v.nhap) : ''}), h('td', {class: 'n', text: v.ban ? soKho(v.ban) : ''}), h('td', {class: 'n', text: v.dung ? soKho(v.dung) : ''}),
          h('td', {class: 'n', text: v.dc ? (v.dc > 0 ? '+' : '') + soKho(v.dc) : ''}), h('td', {class: 'n', text: v.chuyen ? soKho(v.chuyen) : ''}), h('td', {class: 'n ton', text: soKho(v.ton)}), h('td', {class: 'n', text: v.mini || v.ton_mini ? soKho(v.ton_mini) : ''})));
      }
      nhanKh.textContent = `Cột Nhập, Xuất, Điều chỉnh, Chuyển: ${khTu === khDen ? (khTu === homNay() ? 'chỉ HÔM NAY ' : 'ngày ') + nsNgay(khTu) : `từ ${nsNgay(khTu)} đến ${nsNgay(khDen)}`}. Cột Tồn là tồn hiện tại.`;
      bangNoi.replaceChildren(h('div', {class: 'tbl'}, h('table', {class: 'kho-bang'},
        h('thead', {}, h('tr', {}, ['Vật tư', 'Tủ', 'Nhập', 'Xuất bán', 'Xuất dùng', 'Điều chỉnh', 'Chuyển kho mini', 'Tồn kho tổng', 'Kho mini lễ tân'].map(t => h('th', {text: t})))), h('tbody', {}, dong))));
    };
    const homQua = new Date(Date.parse(homNay()) - 864e5).toISOString().slice(0, 10);
    f.append(h('div', {class: 'kho-nav'},
      nutGui('Xem', () => xemKh(giaTri(f, 'tu'), giaTri(f, 'den'))),
      nutGui('Hôm nay', () => xemKh(homNay(), homNay()), true),
      nutGui('Hôm qua', () => xemKh(homQua, homQua), true),
      nutGui('Tháng này', () => xemKh(dauThang(), homNay()), true)));
    oTim.addEventListener('input', ve); oViTri.addEventListener('change', ve);
    await taiTom(homNay(), homNay()); ve();
    return [card(h('h2', {text: 'Tồn kho'}), h('p', {class: 'sub', text: 'Tồn hiện tại = tổng nhập - xuất bán - xuất dùng + điều chỉnh kiểm kê, tính từ đầu. Các cột Nhập/Xuất là trong khoảng ngày chọn. Bấm 1 dòng để xem từng lần nhập xuất. Đỏ: tồn âm. Cam: dưới mức tối thiểu. Mặc định xem hôm nay; bấm Tháng này để xem cả tháng. Cột Tủ: chọn đồ đang để ở tủ nào (1-10), chọn là lưu ngay.'}), f, the, h('div', {class: 'row'}, h('div', {}, oTim), h('div', {}, oViTri)), nhanKh, bangNoi)];
  }
  async function veLichSu(id) {
    const r = await api('GET', '/api/kho/vt/' + id);
    const ds = r.dong.map(d => h('tr', {class: d.huy ? 'kho-huy' : ''},
      h('td', {text: gio(d.luc)}), h('td', {text: (d.kho === 'mini' ? 'Kho mini: ' : '') + (TEN_LOAI_KHO[d.loai] || d.loai)}), h('td', {class: 'n', text: (d.loai === 'nhap' || d.loai === 'nhan' || (d.loai === 'dc' && d.sl > 0) ? '+' : d.loai === 'dc' ? '' : '-') + soKho(d.sl)}),
      h('td', {text: d.ma_kh || ''}), h('td', {text: d.nguoi || ''}),
      h('td', {text: [d.nguon === 'tg' ? 'Tin nhóm' : d.nguon === 'kiem_ke' ? 'Kiểm kê' : 'Phiếu tay', d.ghi_chu, d.huy ? 'ĐÃ HUỶ: ' + d.huy_ly_do : ''].filter(Boolean).join(' · ')}),
      h('td', {}, d.huy ? null : h('button', {type: 'button', class: 'btn sec small', text: 'Huỷ', onclick: async () => {
        const ly = prompt('Lý do huỷ dòng này? (dòng vẫn hiện trong lịch sử, chỉ không tính vào tồn)'); if (!ly) return;
        try { await api('POST', '/api/kho/huy', {id: d.id, ly_do: ly}); veLichSu(id); } catch (e) { alert(e.message); }
      }}))));
    noi.replaceChildren(card(h('button', {type: 'button', class: 'btn sec small', text: '← Về tồn kho', onclick: () => mo()}),
      h('h2', {class: 'vt-o'}, anhNhoVt(dsVt.find(x => x.id === r.vt.id) || r.vt, true), h('span', {text: r.vt.ten})), h('p', {class: 'sub', text: `Đơn vị: ${r.vt.dvt || '-'} · Nhóm: ${r.vt.nhom || '-'} · Tối thiểu: ${soKho(r.vt.toi_thieu)} · Tên nhân viên hay gõ: ${r.ten_khac.join(', ')}`}),
      h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Lúc', 'Loại', 'SL', 'Mã KH', 'Người', 'Nguồn', ''].map(t => h('th', {text: t})))), h('tbody', {}, ds))),
      !ds.length ? h('p', {class: 'muted', text: 'Chưa có lần nhập xuất nào.'}) : null));
  }

  // Cần xử lý: tên lạ + tin ảnh chưa có số
  async function veXuLy() {
    if (!dsVt.length) await taiTom();
    const [cho, tin] = await Promise.all([api('GET', '/api/kho/cho'), api('GET', '/api/kho/tin?trang_thai=can_nhap&n=30')]);
    const the1 = card(h('h2', {text: `Tên chưa nhận ra (${cho.ds.length})`}),
      h('p', {class: 'sub', text: 'Nhân viên gõ tên mà bot chưa biết là vật tư nào. Ghép 1 lần, các tin sau bot tự hiểu. Chưa ghép thì số đó chưa tính vào tồn.'}),
      cho.ds.length ? cho.ds.map(x => {
        const sel = chonVt(), oTen = h('input', {value: x.ten_goc});
        return h('div', {class: 'kho-cho'}, h('div', {}, h('b', {text: x.ten_goc}), h('span', {class: 'muted', text: ` · ${x.so_lan} lần${x.nhap ? ' · nhập ' + soKho(x.nhap) : ''}${x.xuat ? ' · xuất ' + soKho(x.xuat) : ''}`})),
          h('div', {class: 'row'}, h('div', {}, sel), h('div', {}, nutGui('Ghép vào vật tư này', async () => { if (!sel.value) throw new Error('Chọn vật tư'); await api('POST', '/api/kho/ghep', {ten_chuan: x.ten_chuan, vt_id: +sel.value}); mo(); }))),
          h('div', {class: 'row'}, h('div', {}, oTen), h('div', {}, nutGui('Tạo vật tư mới tên này', async () => {
            const r = await api('POST', '/api/kho/vt', {ten: oTen.value}); await api('POST', '/api/kho/ghep', {ten_chuan: x.ten_chuan, vt_id: r.id}); await taiTom(); mo(); }, true))),
          nutGui('Không phải vật tư (bỏ)', async () => { if (confirm('Bỏ tên này? Các dòng sẽ bị huỷ, không tính vào kho.')) { await api('POST', '/api/kho/ghep', {ten_chuan: x.ten_chuan, bo: true}); mo(); } }, true));
      }) : h('p', {class: 'muted', text: 'Không có tên lạ.'}));
    const the2 = card(h('h2', {text: `Tin ảnh chưa có số (${tom.can_nhap})`}),
      h('p', {class: 'sub', text: 'Tin chỉ có ảnh phiếu, không gõ số lượng. Xem ảnh rồi điền số vào phiếu bên dưới, hoặc bấm "Không phải phiếu kho".'}),
      tin.muc.length ? await Promise.all(tin.muc.map(async m => {
        let nd; try { nd = await C.moNiemPhong(m.env, 'chu', S.privChu); } catch { nd = {chu_thich: 'Không giải mã được'}; }
        const luoi = h('div', {class: 'imgs'}); moAnh(m.anh, luoi);
        return h('div', {class: 'kho-tin'}, h('b', {text: `${m.nhom_ten || ''} · ${m.nguoi || ''} · ${gio(m.luc)}`}), nd.chu_thich ? h('div', {class: 'tg-chu', text: nd.chu_thich}) : null, luoi,
          vePhieu({khoa: m.khoa, loai: m.loai_nhom === 'nhap' ? 'nhap' : 'dung', ma_kh: m.ma_kh, gon: true}),
          nutGui('Không phải phiếu kho', async () => { await api('POST', '/api/kho/tin/bo', {khoa: m.khoa}); await taiTom(); mo(); }, true));
      })) : h('p', {class: 'muted', text: 'Không có tin nào chờ.'}));
    return [the1, the2];
  }

  // Lập phiếu tay. khoa: phiếu cho 1 tin ảnh
  function vePhieu(mac = {}) {
    const f = h('form', {class: mac.gon ? 'kho-phieu gon' : 'kho-phieu'});
    const oLoai = h('select', {name: 'loai'}, (mac.chiLoai ? ['nhap'] : mac.loai === 'ban' ? ['ban', 'dung'] : ['nhap', 'ban', 'dung']).map(k => h('option', {value: k, text: TEN_LOAI_KHO[k], selected: k === (mac.loai || 'nhap') || null})));
    const bt = bangTich({tieuSl: 'Số lượng', nhanTon: 'Tồn kho tổng', gon: mac.gon});
    f.append(mac.gon ? null : h('h2', {text: mac.tieu || 'Lập phiếu'}), mac.gon ? null : h('p', {class: 'sub', text: mac.loai === 'ban' ? 'Tích từng món xuất ra và điền số lượng. Xuất bán cho khách thì ghi mã KH. Phiếu không xoá được, sai thì huỷ dòng có ghi lý do ở Tồn kho.' : 'Dùng khi nhập hàng về, hoặc xuất mà nhân viên không báo trong nhóm. Tích món và điền số lượng. Phiếu không xoá được, sai thì huỷ dòng có ghi lý do.'}),
      h('div', {class: 'row'}, h('div', {}, truong('Loại', oLoai)), h('div', {}, truong('Mã KH (nếu xuất cho khách)', nhap('ma_kh', {value: mac.ma_kh || ''})))),
      mac.khoa ? null : truong('Ngày', nhap('ngay', {type: 'date', value: homNay(), max: homNay()})),
      bt.node,
      mac.gon ? null : truong('Ghi chú (nhà cung cấp, số hoá đơn...)', nhap('ghi_chu')),
      nutGui('Lưu phiếu', () => chay(f, async () => {
        const ds = bt.lay();
        await api('POST', '/api/kho/phieu', {loai: oLoai.value, ma_kh: giaTri(f, 'ma_kh'), ngay: giaTri(f, 'ngay'), ghi_chu: giaTri(f, 'ghi_chu'), khoa: mac.khoa || null, dong: ds});
        await taiTom();
        if (mac.khoa) mo(); else { alert('Đã lưu phiếu ' + ds.length + ' món.'); tab = 'ton'; mo(); }
      })));
    return mac.gon ? f : card(f);
  }

  // Tin nhóm kho kiểu Telegram, kèm các dòng bot tách được
  async function veTin() {
    const khung = h('div', {class: 'tg-khung'});
    let muc = [], het = false;
    const nut = h('button', {type: 'button', class: 'tg-them', text: 'Tải thêm tin cũ hơn', onclick: () => tai(true)});
    const tai = async cu => {
      const r = await api('GET', `/api/kho/tin?n=20${cu && muc.length ? '&truoc=' + muc[0].luc : ''}`);
      const ds = await Promise.all(r.muc.map(async m => { try { m.nd = await C.moNiemPhong(m.env, 'chu', S.privChu); } catch { m.nd = {chu_thich: 'Không giải mã được'}; } return m; }));
      het = ds.length < 20; muc = [...ds.reverse(), ...(cu ? muc : [])];
      const cao = khung.scrollHeight - khung.scrollTop, con = [het ? h('p', {class: 'tg-trong', text: muc.length ? 'Đã tới tin đầu tiên.' : 'Chưa có tin nào. Bot chỉ đọc tin gửi sau lúc được thêm vào nhóm.'}) : nut];
      let ngay = null;
      for (const m of muc) {
        if (m.ngay !== ngay) { ngay = m.ngay; con.push(h('div', {class: 'tg-ngay'}, h('span', {text: ngay.split('-').reverse().join('/')}))); }
        let luoi = null; if (m.anh.length) { luoi = h('div', {class: 'tg-anh' + (m.anh.length === 1 ? ' mot' : '')}); moAnh(m.anh, luoi); }
        const nhan = {ok: '', can_nhap: 'Chưa có số', khac: 'Không có hàng', bo: 'Không phải phiếu'}[m.trang_thai];
        con.push(h('div', {class: 'tg-tin'}, h('div', {class: 'tg-bong'},
          h('div', {class: 'tg-ten', text: `${m.nguoi || '?'} · ${m.nhom_ten || (m.loai_nhom === 'nhap' ? 'Nhập kho' : 'Xuất kho')}`}), luoi,
          m.nd.chu_thich ? h('div', {class: 'tg-chu', text: m.nd.chu_thich}) : null,
          m.dong.length ? h('div', {class: 'kho-tach'}, m.dong.map(d => h('div', {class: d.huy ? 'kho-huy' : d.vt_id ? '' : 'kho-la'},
            `${TEN_LOAI_KHO[d.loai]}: ${soKho(d.sl)} ${d.ten || d.ten_goc}${d.vt_id ? '' : ' (chưa nhận ra)'}${d.huy ? ' (huỷ: ' + d.huy_ly_do + ')' : ''}${d.nguon === 'tay' ? ' (điền tay)' : ''}`))) : null,
          h('div', {class: 'tg-gio', text: [nhan, m.ma_kh, m.sua_luc ? 'đã sửa' : '', gioPhut(m.luc)].filter(Boolean).join(' · ')}))));
      }
      khung.replaceChildren(...con);
      khung.scrollTop = cu ? khung.scrollHeight - cao : khung.scrollHeight;
    };
    await tai(false);
    return [card(h('h2', {text: 'Tin nhóm kho'}), h('p', {class: 'sub', text: 'Bản lưu các tin trong nhóm Nhập kho / Xuất kho. Dưới mỗi tin là các dòng bot đã tách ra để tính tồn. Nhân viên sửa tin trên Telegram thì app tính lại theo bản sửa.'}), khung)];
  }

  // Kiểm kê
  // Kho mini lễ tân: định mức, chuyển hàng từ kho tổng, kiểm kê riêng
  async function veMini() {
    await taiTom();
    const ds = dsVt.filter(v => !v.an && v.mini), o = new Map(), than = h('tbody', {}), kq = h('div', {});
    for (const v of ds) {
      const can = v.dm_mini != null ? Math.max(0, v.dm_mini - v.ton_mini) : 0;
      const x = {dm: h('input', {inputmode: 'decimal', value: v.dm_mini ?? '', placeholder: 'chưa đặt'}), sl: h('input', {inputmode: 'decimal', class: 'kho-sl', value: can || '', placeholder: 'SL', disabled: can ? null : true}), cb: h('input', {type: 'checkbox', checked: can ? true : null}), kk: h('input', {inputmode: 'decimal', placeholder: 'đếm được'})};
      x.cb.addEventListener('change', () => { x.sl.disabled = !x.cb.checked; if (x.cb.checked) x.sl.focus(); else x.sl.value = ''; });
      o.set(v.id, x);
    }
    than.replaceChildren(...ds.map(v => { const x = o.get(v.id); return h('tr', {class: v.ton_mini < 0 ? 'kho-dong am' : 'kho-dong'},
      h('td', {}, h('span', {class: 'vt-o'}, anhNhoVt(v), h('span', {}, h('b', {text: v.ten}), v.dvt ? h('span', {class: 'muted', text: ' ' + v.dvt}) : null))), h('td', {class: 'n ton', text: soKho(v.ton_mini)}),
      h('td', {class: 'kho-o'}, x.dm), h('td', {class: 'n', text: soKho(v.ton)}), h('td', {class: 'kho-o'}, h('label', {class: 'chk'}, x.cb, x.sl)), h('td', {class: 'kho-o'}, x.kk)); }));
    const chon = chonVt(), oGhi = h('input', {placeholder: 'Ghi chú (không bắt buộc)'});
    return [card(h('h2', {text: 'Kho mini lễ tân'}),
      h('p', {class: 'sub', text: 'Hàng lễ tân cầm sẵn để giao nhanh cho khách. Điều dưỡng bán sản phẩm thì trừ kho mini. Kho tổng chỉ bị trừ khi chuyển hàng sang kho mini (phiếu chuyển, không tính là xuất bán). Món thiếu so với định mức được tích sẵn kèm số cần bù; tích thêm hoặc bỏ tích tuỳ ý. Ghi số âm nếu lễ tân trả hàng về kho tổng.'}),
      h('div', {class: 'tbl'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ['Sản phẩm', 'Kho mini còn', 'Định mức', 'Kho tổng còn', 'Tích chuyển + SL', 'Kiểm kê (đếm thực tế)'].map(t => h('th', {text: t})))), than)),
      !ds.length ? h('p', {class: 'muted', text: 'Chưa có sản phẩm nào ở kho mini.'}) : null, oGhi,
      h('div', {class: 'row'},
        nutGui('Lưu định mức', async () => { await api('POST', '/api/kho/mini', {ds: [...o].map(([id, x]) => ({vt_id: id, dm: x.dm.value.trim()}))}); kq.replaceChildren(h('div', {class: 'ok-box', text: 'Đã lưu định mức.'})); }, true),
        nutGui('Chuyển hàng sang kho mini', async () => {
          const tich = [...o].filter(([, x]) => x.cb.checked);
          if (!tich.length) throw new Error('Chưa tích món nào để chuyển');
          const bo = tich.find(([, x]) => !+x.sl.value.replace(',', '.'));
          if (bo) throw new Error('Ghi số lượng chuyển cho ' + ds.find(v => v.id === bo[0]).ten);
          const dong = tich.map(([id, x]) => ({vt_id: id, sl: x.sl.value.trim()}));
          if (!confirm(`Chuyển ${dong.length} món từ kho tổng sang kho mini?`)) return;
          await api('POST', '/api/kho/chuyen-mini', {dong, ghi_chu: oGhi.value.trim()}); mo(); }),
        nutGui('Lưu kiểm kê kho mini', async () => {
          const dong = [...o].filter(([, x]) => x.kk.value.trim()).map(([id, x]) => ({vt_id: id, thuc_te: x.kk.value.trim()}));
          if (!dong.length) throw new Error('Chưa điền số đếm món nào');
          if (!confirm(`Ghi kiểm kê kho mini ${dong.length} món?`)) return;
          const r = await api('POST', '/api/kho/kiem-ke', {dong, kho: 'mini'}); const lech = r.ds.filter(x => x.lech).length;
          await taiTom(); noi.replaceChildren(...[await veMini()].flat()); alert(`Đã ghi ${r.ds.length} món, ${lech} món lệch.`); }, true)),
      kq,
      h('h3', {text: 'Thêm sản phẩm vào kho mini'}), h('div', {class: 'row', style: 'align-items:center'}, h('div', {}, chon), h('div', {}, nutGui('Thêm', async () => {
        if (!chon.value) throw new Error('Chọn sản phẩm'); await api('POST', '/api/kho/mini', {ds: [{vt_id: +chon.value, dm: ''}]}); mo(); }, true))))];
  }
  async function veKiemKe() {
    await taiTom();
    const bt = bangTich({tieuSl: 'Thực tế đếm', nhanTon: 'Tồn trên sổ', cho0: true});
    const kq = h('div', {});
    const c = card(h('h2', {text: 'Kiểm kê kho tổng'}), h('p', {class: 'sub', text: 'Kho mini lễ tân kiểm kê ở tab Kho mini. Tích món đã đếm, điền số đếm được (hết hàng thì ghi 0). App ghi 1 dòng điều chỉnh bằng phần lệch, giữ lại trong lịch sử để biết lệch lúc nào, bao nhiêu.'}),
      bt.node,
      nutGui('Lưu kiểm kê', async () => {
        const dong = bt.lay().map(x => ({vt_id: x.vt_id, thuc_te: String(x.sl)}));
        if (!confirm(`Ghi kiểm kê ${dong.length} món?`)) return;
        const r = await api('POST', '/api/kho/kiem-ke', {dong}); const ten = new Map(dsVt.map(v => [v.id, v.ten]));
        const lech = r.ds.filter(x => x.lech);
        await taiTom(); const moi = await veKiemKe();
        kq.replaceChildren(h('div', {class: 'ok-box', text: `Đã ghi ${r.ds.length} món, ${lech.length} món lệch.`}),
          lech.length ? bang([['Vật tư', x => ten.get(x.vt_id)], ['Sổ', x => soKho(x.so)], ['Thực tế', x => soKho(x.thuc_te)], ['Lệch', x => (x.lech > 0 ? '+' : '') + soKho(x.lech)]], lech) : null);
        moi[0].querySelector('h2').after(kq); c.replaceWith(moi[0]);
      }), kq);
    return [c];
  }
  const MUC_KHO = [['', 'Tất cả'], ['san_pham', 'Sản phẩm'], ['vat_tu', 'Vật tư'], ['thuoc', 'Thuốc'], ['van_phong', 'Văn phòng'], ['khac', 'Khác']];
  const bangTich = ({tieuSl = 'SL', nhanTon = 'Đang tồn', layTon = v => v.ton, gon = false, cho0 = false} = {}) => {
    const chon = new Map(); let muc = '';
    const oTim = h('input', {type: 'search', placeholder: 'Tìm tên vật tư...'}), chip = h('div', {class: 'kho-nav'}), than = h('tbody', {}), dem = h('p', {class: 'muted'});
    const veDem = () => { dem.textContent = chon.size ? `Đã tích ${chon.size} món.` : 'Chưa tích món nào.'; };
    const veChip = () => chip.replaceChildren(...MUC_KHO.map(([k, t]) => h('button', {type: 'button', class: 'btn small ' + (k === muc ? '' : 'sec'), text: t + (k ? ` (${dsVt.filter(v => !v.an && v.muc === k).length})` : ''), onclick: () => { muc = k; veChip(); loc(); }})));
    const loc = () => {
      const q = khongDauVN(oTim.value.trim());
      const ds = dsVt.filter(v => !v.an && (!muc || v.muc === muc) && (!q || khongDauVN(v.ten + ' ' + (v.nhom || '')).includes(q)));
      let nhom = null; const dong = [];
      for (const v of ds) {
        if (v.nhom !== nhom) { nhom = v.nhom; dong.push(h('tr', {class: 'kho-nhom'}, h('td', {colspan: 3}, h('div', {class: 'kho-nhom-nhan'}, h('span', {class: 'dinh', text: nhom || 'Chưa xếp nhóm'}))))); }
        const cb = h('input', {type: 'checkbox', checked: chon.has(v.id) ? true : null});
        const sl = h('input', {inputmode: 'decimal', placeholder: 'SL', class: 'kho-sl', value: chon.get(v.id) || '', disabled: chon.has(v.id) ? null : true});
        const tr = h('tr', {class: 'kho-dong' + (chon.has(v.id) ? ' kho-chon' : '')},
          h('td', {}, h('label', {class: 'chk'}, cb, anhNhoVt(v), h('span', {}, h('b', {text: v.ten}), v.dvt ? h('span', {class: 'muted', text: ' ' + v.dvt}) : null))),
          h('td', {class: 'n muted', text: soKho(layTon(v))}), h('td', {}, sl));
        cb.addEventListener('change', () => { if (cb.checked) { chon.set(v.id, sl.value); sl.disabled = false; sl.focus(); } else { chon.delete(v.id); sl.value = ''; sl.disabled = true; } tr.classList.toggle('kho-chon', cb.checked); veDem(); });
        sl.addEventListener('input', () => chon.set(v.id, sl.value.trim()));
        dong.push(tr);
      }
      than.replaceChildren(...(dong.length ? dong : [h('tr', {}, h('td', {colspan: 3, class: 'muted', text: 'Không có món nào khớp. Món mới thì thêm ở tab Danh mục.'}))]));
    };
    oTim.addEventListener('input', loc);
    veChip(); loc(); veDem();
    const node = h('div', {class: gon ? 'kho-tich gon' : 'kho-tich'}, chip, oTim,
      h('div', {class: 'tbl'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ['Vật tư', nhanTon, tieuSl].map(t => h('th', {text: t})))), than)), dem);
    const lay = () => {
      if (!chon.size) throw new Error('Chưa tích món nào');
      const ten = new Map(dsVt.map(v => [v.id, v.ten]));
      return [...chon].map(([vt_id, sl]) => { const n = Number(String(sl).replace(',', '.')); if (String(sl).trim() === '' || !(cho0 ? n >= 0 : n > 0)) throw new Error('Ghi số lượng cho ' + ten.get(vt_id)); return {vt_id, sl: n}; });
    };
    return {node, lay, chon};
  };
  const nemTep = async files => {
    const out = [];
    for (const f of files) {
      if (f.type.startsWith('image/')) out.push(await C.niemPhong({src: await nenAnh(f), ten: f.name}, {chu: S.pubs.chu}));
      else { if (f.size > 12e6) throw new Error(`${f.name} quá 12MB, chụp ảnh thay vì gửi tệp`); out.push(await C.niemPhong({src: await docDataUrl(f, f.type || 'application/pdf'), ten: f.name}, {chu: S.pubs.chu})); }
    }
    return out;
  };
  const oTepAnh = () => h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf'});
  // Nhà cung cấp + bảo hành thiết bị (chủ 26/12)
  async function veNcc(nccTab) {
    const r = await api('GET', '/api/kho/ncc'), hom = Date.parse(r.hom_nay);
    const conNgay = d => d ? Math.round((Date.parse(d) - hom) / 864e5) : null;
    const tienD = v => Number(v || 0).toLocaleString('vi-VN') + 'đ';
    const sapHet = r.bh.filter(b => b.trang_thai !== 'thanh_ly' && b.het_bh && conNgay(b.het_bh) >= 0 && conNgay(b.het_bh) <= 30).length;
    const dangSua = r.bh.filter(b => b.trang_thai === 'dang_sua').length;
    const dau = nccTab === 'ncc' ? card(h('h2', {text: `Nhà cung cấp (${r.ncc.length})`}),
      h('p', {class: 'sub', text: 'Danh bạ nhà cung cấp: trang thiết bị, vật tư, thuốc, sửa chữa... Số hoá đơn và tổng tiền đã nhập lấy tự động từ phần Nhập kho.'}))
      : card(h('h2', {text: `Bảo hành thiết bị (${r.bh.length})`}),
      h('p', {class: 'sub', text: 'Sổ bảo hành từng máy. Bot nhắc vào nhóm kho khi máy còn 30, 7, 1 ngày hết bảo hành.'}),
      sapHet || dangSua ? h('p', {class: 'tag-thieu', text: [sapHet ? `${sapHet} máy sắp hết bảo hành (30 ngày)` : '', dangSua ? `${dangSua} máy đang gửi bảo hành / sửa` : ''].filter(Boolean).join(' · ')}) : null);
    return [dau, ...(nccTab === 'ncc' ? veDsNcc() : veDsBh())];

    function veDsNcc() {
      const oTim = h('input', {type: 'search', placeholder: 'Tìm tên, mặt hàng, liên hệ...'}), oNhom = h('select', {}, h('option', {value: '', text: 'Tất cả nhóm'}), r.nhom.map(n => h('option', {value: n, text: n})));
      const bangNoi = h('div', {}), formNoi = h('div', {});
      const ve = () => {
        const tq = khongDauVN(oTim.value.trim()), nh = oNhom.value;
        const ds = r.ncc.filter(n => (!nh || n.nhom === nh) && (!tq || khongDauVN([n.ten, n.data.mat_hang, n.data.lien_he, n.data.sdt, n.data.ghi_chu].join(' ')).includes(tq)));
        bangNoi.replaceChildren(ds.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'},
          h('thead', {}, h('tr', {}, ['Nhà cung cấp', 'Nhóm', 'Mặt hàng cung cấp', 'Liên hệ', 'Thanh toán, công nợ', 'Đã nhập', ''].map(t => h('th', {text: t})))),
          h('tbody', {}, ds.map(n => h('tr', {class: n.trang_thai === 'ngung' ? 'muted' : ''},
            h('td', {}, h('b', {text: n.ten}), n.trang_thai === 'ngung' ? h('div', {class: 'tag-thieu', text: 'Ngừng hợp tác'}) : null),
            h('td', {text: n.nhom || ''}),
            h('td', {text: n.data.mat_hang || ''}),
            h('td', {text: [n.data.lien_he, n.data.sdt, n.data.email].filter(Boolean).join(' · ')}),
            h('td', {text: n.data.thanh_toan || ''}),
            h('td', {text: n.hd ? `${n.hd.so} HĐ · ${tienD(n.hd.tien)} · lần cuối ${n.hd.cuoi}` : '-'}),
            h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Sửa', onclick: () => { formNoi.replaceChildren(formNcc(n)); formNoi.scrollIntoView({behavior: 'smooth'}); }}))))))) : h('p', {class: 'muted', text: r.ncc.length ? 'Không có NCC khớp.' : 'Chưa có nhà cung cấp nào. Thêm ở form bên dưới.'}));
      };
      oTim.oninput = ve; oNhom.onchange = ve; ve(); formNoi.replaceChildren(formNcc());
      const goiY = r.ncc_chua_luu.length ? card(h('h3', {text: `Tên NCC đã ghi ở hoá đơn nhập nhưng chưa lưu (${r.ncc_chua_luu.length})`}), h('p', {class: 'sub', text: 'Bấm tên để lưu nhanh vào danh bạ.'}),
        h('div', {class: 'kho-nav'}, r.ncc_chua_luu.map(t => h('button', {type: 'button', class: 'btn sec small', text: '+ ' + t, onclick: () => { formNoi.replaceChildren(formNcc({ten: t, data: {}})); formNoi.scrollIntoView({behavior: 'smooth'}); }})))) : null;
      return [card(h('div', {class: 'row'}, h('div', {}, oTim), h('div', {}, oNhom)), bangNoi), goiY, formNoi];
    }
    function formNcc(n = {data: {}}) {
      const f = h('form', {}), d = n.data || {};
      const oNhom = chon('nhom', r.nhom); oNhom.value = n.nhom || '';
      f.append(h('h2', {text: n.id ? `Sửa: ${n.ten}` : 'Thêm nhà cung cấp'}),
        h('div', {class: 'row'}, h('div', {}, truong('Tên nhà cung cấp *', nhap('ten', {value: n.ten || ''}))), h('div', {}, truong('Nhóm', oNhom))),
        truong('Mặt hàng cung cấp', nhap('mat_hang', {value: d.mat_hang || '', placeholder: 'vd máy siêu âm, găng tay, chỉ khâu...'})),
        h('div', {class: 'row'}, h('div', {}, truong('Người liên hệ', nhap('lien_he', {value: d.lien_he || ''}))), h('div', {}, truong('Số điện thoại', nhap('sdt', {value: d.sdt || '', inputmode: 'tel'})))),
        h('div', {class: 'row'}, h('div', {}, truong('Email', nhap('email', {value: d.email || '', type: 'email'}))), h('div', {}, truong('Mã số thuế', nhap('mst', {value: d.mst || ''})))),
        truong('Địa chỉ', nhap('dia_chi', {value: d.dia_chi || ''})),
        h('div', {class: 'row'}, h('div', {}, truong('Số tài khoản, ngân hàng', nhap('stk', {value: d.stk || ''}))), h('div', {}, truong('Điều khoản thanh toán, công nợ', nhap('thanh_toan', {value: d.thanh_toan || '', placeholder: 'vd công nợ 30 ngày'})))),
        truong('Ghi chú', nhap('ghi_chu', {value: d.ghi_chu || ''})),
        n.id ? h('label', {}, h('input', {type: 'checkbox', name: 'ngung', checked: n.trang_thai === 'ngung' || null}), ' Ngừng hợp tác') : null,
        h('div', {class: 'kho-nav'},
          nutGui(n.id ? 'Lưu thay đổi' : 'Thêm nhà cung cấp', () => chay(f, async () => {
            const body = {id: n.id, ...Object.fromEntries(['ten', 'nhom', 'mat_hang', 'lien_he', 'sdt', 'email', 'mst', 'dia_chi', 'stk', 'thanh_toan', 'ghi_chu'].map(k => [k, giaTri(f, k)]))};
            if (!body.ten) throw new Error('Ghi tên nhà cung cấp');
            body.trang_thai = f.elements.ngung?.checked ? 'ngung' : 'dang';
            await api('POST', '/api/kho/ncc', body); mo();
          })),
          n.id && r.xoa_duoc ? nutGui('Xoá', async () => { if (!confirm(`Xoá nhà cung cấp ${n.ten}? Sổ bảo hành của NCC này vẫn giữ.`)) return; await api('POST', `/api/kho/ncc/${n.id}/xoa`); mo(); }, true) : null,
          n.id || n.ten ? h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => mo()}) : null));
      return card(f);
    }

    function veDsBh() {
      const oTim = h('input', {type: 'search', placeholder: 'Tìm máy, serial, vị trí, NCC...'});
      const oLoc = h('select', {}, [['', 'Tất cả'], ['sap', 'Sắp hết BH (30 ngày)'], ['het', 'Đã hết BH'], ['dang_sua', 'Đang bảo hành / sửa'], ['thanh_ly', 'Đã thanh lý']].map(([v, t]) => h('option', {value: v, text: t})));
      const bangNoi = h('div', {}), formNoi = h('div', {});
      const nkTheo = id => r.nk.filter(k => k.bh_id === id);
      const oHan = b => {
        if (!b.het_bh) return h('span', {class: 'muted', text: 'Chưa ghi'});
        const c = conNgay(b.het_bh);
        return h('span', {class: c < 0 ? 'muted' : c <= 30 ? 'tag-thieu' : 'tag-ok', text: `${nsNgay(b.het_bh)} · ${c < 0 ? 'đã hết' : c === 0 ? 'hết hôm nay' : `còn ${c} ngày`}`});
      };
      const ve = () => {
        const tq = khongDauVN(oTim.value.trim()), l = oLoc.value;
        const ds = r.bh.filter(b => {
          const c = conNgay(b.het_bh);
          if (l === 'sap' && !(b.trang_thai !== 'thanh_ly' && c != null && c >= 0 && c <= 30)) return false;
          if (l === 'het' && !(c != null && c < 0)) return false;
          if ((l === 'dang_sua' || l === 'thanh_ly') && b.trang_thai !== l) return false;
          if (!l && b.trang_thai === 'thanh_ly') return false;
          return !tq || khongDauVN([b.ten, b.ncc_ten, b.data.serial, b.data.vi_tri, b.data.loai].join(' ')).includes(tq);
        });
        bangNoi.replaceChildren(ds.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'},
          h('thead', {}, h('tr', {}, ['Thiết bị / hàng', 'Serial', 'Vị trí', 'Nhà cung cấp', 'Ngày mua', 'Hết bảo hành', 'Tình trạng', 'Lần sửa', ''].map(t => h('th', {text: t})))),
          h('tbody', {}, ds.map(b => h('tr', {},
            h('td', {}, h('b', {text: b.ten}), b.data.loai ? h('div', {class: 'muted', text: b.data.loai}) : null),
            h('td', {text: b.data.serial || ''}), h('td', {text: b.data.vi_tri || ''}),
            h('td', {text: [b.ncc_ten, b.data.lh_bh].filter(Boolean).join(' · ')}),
            h('td', {text: b.data.ngay_mua ? nsNgay(b.data.ngay_mua) : ''}),
            h('td', {}, oHan(b)),
            h('td', {class: b.trang_thai === 'dang_sua' ? 'tag-thieu' : '', text: r.tt[b.trang_thai] || b.trang_thai}),
            h('td', {text: b.so_lan ? String(b.so_lan) : ''}),
            h('td', {}, h('div', {class: 'kho-nav'},
              h('button', {type: 'button', class: 'btn sec small', text: 'Ghi bảo hành', onclick: () => { formNoi.replaceChildren(formNk(b)); formNoi.scrollIntoView({behavior: 'smooth'}); }}),
              h('button', {type: 'button', class: 'btn sec small', text: 'Sửa', onclick: () => { formNoi.replaceChildren(formBh(b)); formNoi.scrollIntoView({behavior: 'smooth'}); }})))))))) : h('p', {class: 'muted', text: r.bh.length ? 'Không có máy khớp.' : 'Chưa có máy nào trong sổ bảo hành. Thêm ở form bên dưới.'}));
      };
      oTim.oninput = ve; oLoc.onchange = ve; ve(); formNoi.replaceChildren(formBh());
      return [card(h('div', {class: 'row'}, h('div', {}, oTim), h('div', {}, oLoc)), bangNoi), formNoi];
      function formNk(b) {
        const f = h('form', {}), oTt = h('select', {name: 'trang_thai'}, h('option', {value: '', text: '-- giữ nguyên tình trạng --'}), Object.entries(r.tt).map(([k, t]) => h('option', {value: k, text: t})));
        const ls = nkTheo(b.id);
        f.append(h('h2', {text: `Lịch sử bảo hành, sửa chữa: ${b.ten}`}),
          ls.length ? h('ul', {}, ls.map(k => h('li', {text: `${nsNgay(k.ngay)}: ${k.noi_dung} (${k.nguoi || ''})`}))) : h('p', {class: 'muted', text: 'Chưa có lần nào.'}),
          h('div', {class: 'row'}, h('div', {}, truong('Ngày', nhap('ngay', {type: 'date', value: homNay(), max: homNay()}))), h('div', {}, truong('Đổi tình trạng', oTt))),
          truong('Nội dung *', nhap('noi_dung', {placeholder: 'vd gửi hãng thay bo mạch, kỹ thuật đến bảo trì định kỳ...'})),
          h('div', {class: 'kho-nav'}, nutGui('Lưu lần bảo hành', () => chay(f, async () => {
            if (!giaTri(f, 'noi_dung')) throw new Error('Ghi nội dung');
            await api('POST', `/api/kho/bh/${b.id}/nk`, {ngay: giaTri(f, 'ngay'), noi_dung: giaTri(f, 'noi_dung'), trang_thai: giaTri(f, 'trang_thai')}); mo();
          })), h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => mo()})));
        return card(f);
      }
    }
    function formBh(b = {data: {}}) {
      const f = h('form', {}), d = b.data || {};
      const oNcc = h('select', {name: 'ncc_id'}, h('option', {value: '', text: '-- chọn nhà cung cấp --'}), r.ncc.map(n => h('option', {value: n.id, text: n.ten, selected: n.id === b.ncc_id || null})));
      const oTt = h('select', {name: 'trang_thai'}, Object.entries(r.tt).map(([k, t]) => h('option', {value: k, text: t, selected: k === (b.trang_thai || 'con') || null})));
      const oMua = nhap('ngay_mua', {type: 'date', value: d.ngay_mua || ''}), oThang = nhap('thoi_han', {inputmode: 'numeric', value: d.thoi_han || '', placeholder: 'vd 12'}), oHet = nhap('het_bh', {type: 'date', value: b.het_bh || ''});
      const tinhHet = () => { const m = parseInt(oThang.value, 10); if (!oMua.value || !(m > 0)) return; const x = new Date(oMua.value + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + m); oHet.value = x.toISOString().slice(0, 10); };
      oMua.onchange = tinhHet; oThang.oninput = tinhHet;
      f.append(h('h2', {text: b.id ? `Sửa: ${b.ten}` : 'Thêm máy / hàng có bảo hành'}),
        h('div', {class: 'row'}, h('div', {}, truong('Tên thiết bị / hàng *', nhap('ten', {value: b.ten || '', placeholder: 'vd Máy siêu âm Doppler'}))), h('div', {}, truong('Loại, model', nhap('loai', {value: d.loai || ''})))),
        h('div', {class: 'row'}, h('div', {}, truong('Số serial', nhap('serial', {value: d.serial || ''}))), h('div', {}, truong('Vị trí đặt', nhap('vi_tri', {value: d.vi_tri || '', placeholder: 'vd Phòng thủ thuật 2'})))),
        h('div', {class: 'row'}, h('div', {}, truong('Nhà cung cấp', oNcc, r.ncc.length ? null : 'Chưa có NCC, thêm ở tab Nhà cung cấp trước.')), h('div', {}, truong('Số hoá đơn / hợp đồng', nhap('so_hd', {value: d.so_hd || ''})))),
        h('div', {class: 'row'}, h('div', {}, truong('Ngày mua / bàn giao', oMua)), h('div', {}, truong('Bảo hành (tháng)', oThang, 'Điền ngày mua + số tháng thì tự ra ngày hết.'))),
        h('div', {class: 'row'}, h('div', {}, truong('Ngày hết bảo hành', oHet)), h('div', {}, truong('Tình trạng', oTt))),
        h('div', {class: 'row'}, h('div', {}, truong('Liên hệ bảo hành (hotline, kỹ thuật)', nhap('lh_bh', {value: d.lh_bh || ''}))), h('div', {}, truong('Giá mua', nhap('gia', {value: d.gia || '', inputmode: 'numeric'})))),
        truong('Điều kiện bảo hành', nhap('dieu_kien', {value: d.dieu_kien || '', placeholder: 'vd không bảo hành rơi vỡ, bảo trì 6 tháng/lần'})),
        truong('Ghi chú', nhap('ghi_chu', {value: d.ghi_chu || ''})),
        h('div', {class: 'kho-nav'},
          nutGui(b.id ? 'Lưu thay đổi' : 'Thêm vào sổ bảo hành', () => chay(f, async () => {
            const body = {id: b.id, ...Object.fromEntries(['ten', 'ncc_id', 'het_bh', 'trang_thai', 'loai', 'serial', 'vi_tri', 'ngay_mua', 'so_hd', 'gia', 'thoi_han', 'lh_bh', 'dieu_kien', 'ghi_chu'].map(k => [k, giaTri(f, k)]))};
            if (!body.ten) throw new Error('Ghi tên thiết bị');
            await api('POST', '/api/kho/bh', body); mo();
          })),
          b.id && r.xoa_duoc ? nutGui('Xoá', async () => { if (!confirm(`Xoá ${b.ten} khỏi sổ bảo hành?`)) return; await api('POST', `/api/kho/bh/${b.id}/xoa`); mo(); }, true) : null,
          b.id ? h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => mo()}) : null));
      const oGia = f.elements.gia; oGia.addEventListener('input', () => { const x = oGia.value.replace(/\D/g, ''); oGia.value = x ? Number(x).toLocaleString('vi-VN') : ''; });
      return card(f);
    }
  }
  async function veNhapHd() {
    await taiTom();
    const f = h('form', {}), bt = bangTich({tieuSl: 'SL nhập'});
    const oHd = oTepAnh(), oBill = oTepAnh();
    f.append(h('h2', {text: 'Nhập kho theo hoá đơn'}), h('p', {class: 'sub', text: 'Mỗi lần hàng về: ghi hoá đơn, tích từng món và số lượng, chụp ảnh hoá đơn (bắt buộc). Bill thanh toán có thì gắn luôn, chưa có thì gắn sau ở danh sách bên dưới.'}),
      h('div', {class: 'row'}, h('div', {}, truong('Nhà cung cấp *', nhap('ncc', {required: true, list: 'ds-ncc-kho'}), 'Gõ vài chữ để chọn NCC đã lưu ở tab Nhà cung cấp.')), h('div', {}, truong('Số hoá đơn *', nhap('so_hd', {required: true})))),
      h('div', {class: 'row'}, h('div', {}, truong('Ngày nhập', nhap('ngay', {type: 'date', value: homNay(), max: homNay()}))), h('div', {}, truong('Tổng tiền hoá đơn', oTien('tien')))),
      h('h3', {text: 'Tích hàng nhập'}), bt.node,
      truong('Ảnh hoá đơn * (chụp rõ, được chọn nhiều ảnh)', oHd),
      truong('Bill thanh toán (không bắt buộc, gắn sau cũng được)', oBill),
      truong('Ghi chú', nhap('ghi_chu')),
      nutGui('Lưu phiếu nhập', () => chay(f, async () => {
        const ncc = giaTri(f, 'ncc'), soHd = giaTri(f, 'so_hd');
        if (!ncc) throw new Error('Ghi nhà cung cấp'); if (!soHd) throw new Error('Ghi số hoá đơn');
        const dong = bt.lay();
        if (!oHd.files.length) throw new Error('Phải chụp hoặc chọn ảnh hoá đơn');
        const hd = await nemTep(oHd.files), bill = await nemTep(oBill.files);
        const r = await api('POST', '/api/kho/nhap-hd', {ncc, so_hd: soHd, ngay: giaTri(f, 'ngay'), tien: giaTri(f, 'tien').replace(/\D/g, ''), ghi_chu: giaTri(f, 'ghi_chu'), dong, hd, bill});
        alert(`Đã lưu phiếu ${r.so}: ${r.so_mon} món.`); mo();
      })));
    f.querySelector('[name=tien]').required = false;
    api('GET', '/api/kho/ncc').then(r => f.append(h('datalist', {id: 'ds-ncc-kho'}, r.ncc.filter(n => n.trang_thai !== 'ngung').map(n => h('option', {value: n.ten}))))).catch(() => {});
    return [card(f), await veDsNhapHd()];
  }
  async function veDsNhapHd() {
    const r = await api('GET', '/api/kho/nhap-hd?n=50'), laChu = !!S.privChu;
    const moTep = async (x, loai, noi) => {
      noi.replaceChildren(h('p', {class: 'muted', text: 'Đang mở...'}));
      const {ds} = await api('GET', `/api/kho/nhap-hd/${x.id}/tep?loai=${loai}`);
      noi.replaceChildren(...await Promise.all(ds.map(async e => { try { return veTep0(await C.moNiemPhong(e, 'chu', S.privChu)); } catch { return loi('Không mở được tệp'); } })));
    };
    const the = r.ds.map(x => {
      const noi = h('div', {class: 'kho-tep'}), oB = oTepAnh();
      return h('div', {class: 'kho-hd' + (x.huy ? ' kho-huy' : '')},
        h('div', {}, h('b', {text: `${x.so} · ${x.ngay}`}), h('span', {class: 'muted', text: ` · ${x.ncc} · HĐ ${x.so_hd}${x.tien ? ' · ' + Number(x.tien).toLocaleString('vi-VN') + 'đ' : ''} · ${x.nguoi || ''}`})),
        h('div', {class: 'sub', text: x.dong.map(d => `${d.ten || '?'} ${soKho(d.sl)}${d.dvt ? ' ' + d.dvt : ''}`).join(', ') + (x.ghi_chu ? ' · ' + x.ghi_chu : '')}),
        x.huy ? h('div', {class: 'err', text: 'ĐÃ HUỶ: ' + (x.huy_ly_do || '')}) : null,
        h('div', {class: 'kho-nav'},
          h('span', {class: 'tag-ok', text: `✓ Hoá đơn (${x.so_hd_anh})`}),
          x.so_bill ? h('span', {class: 'tag-ok', text: `✓ Bill (${x.so_bill})`}) : h('span', {class: 'tag-thieu', text: '✗ Chưa có bill'}),
          laChu ? h('button', {type: 'button', class: 'btn sec small', text: 'Xem hoá đơn', onclick: () => moTep(x, 'hd', noi).catch(e => alert(e.message))}) : null,
          laChu && x.so_bill ? h('button', {type: 'button', class: 'btn sec small', text: 'Xem bill', onclick: () => moTep(x, 'bill', noi).catch(e => alert(e.message))}) : null,
          x.huy ? null : h('label', {class: 'btn sec small'}, x.so_bill ? '+ Thêm bill' : '+ Gắn bill', oB),
          x.huy ? null : h('button', {type: 'button', class: 'btn sec small', text: 'Huỷ phiếu', onclick: async () => {
            const ly = prompt(`Huỷ phiếu ${x.so}? Số lượng đã nhập sẽ bị trừ khỏi tồn. Ghi lý do:`); if (!ly) return;
            try { await api('POST', `/api/kho/nhap-hd/${x.id}/huy`, {ly_do: ly}); mo(); } catch (e) { alert(e.message); }
          }})), noi,
        (oB.classList.add('an-file'), oB.addEventListener('change', async () => {
          if (!oB.files.length) return;
          try { await api('POST', `/api/kho/nhap-hd/${x.id}/bill`, {bill: await nemTep(oB.files)}); alert('Đã gắn bill cho ' + x.so); mo(); } catch (e) { alert(e.message); }
        }), null));
    });
    return card(h('h2', {text: `Phiếu nhập gần đây${r.chua_bill ? ` · ${r.chua_bill} phiếu chưa có bill` : ''}`}),
      laChu ? null : h('p', {class: 'sub', text: 'Ảnh hoá đơn và bill được khoá, chỉ chủ và quản lý mở xem được.'}),
      the.length ? the : h('p', {class: 'muted', text: 'Chưa có phiếu nhập nào.'}));
  }

  async function veCanh() {
    const r = await api('GET', '/api/kho/canh-bao');
    const oBat = h('input', {type: 'checkbox', checked: r.bat ? true : null});
    const oNhom = h('input', {inputmode: 'numeric', value: r.nhom || '', placeholder: r.nhom_mac_dinh ? `Để trống = nhóm Nhập kho (${r.nhom_mac_dinh})` : 'Id nhóm Telegram'});
    const oPt = h('input', {inputmode: 'numeric', value: String(r.mini_pt ?? 30)});
    const kq = h('div', {});
    const f = h('form', {}, h('h2', {text: 'Cảnh báo cần nhập kho'}),
      h('p', {class: 'sub', text: 'Bot tự kiểm vài phút một lần và ngay khi có phiếu nhập/xuất. Món nào xuống dưới mức thì bot nhắn vào nhóm 1 lần; nhập bù lên trên mức thì lần sau thiếu mới báo lại.'}),
      h('label', {class: 'chk'}, oBat, 'Bật bot báo khi hàng sắp hết'),
      truong('Nhóm Telegram nhận cảnh báo (bot phải có trong nhóm)', oNhom),
      truong('Kho mini lễ tân: báo khi còn dưới bao nhiêu % định mức (0 = không báo)', oPt),
      nutGui('Lưu cài đặt', () => chay(f, async () => { await api('POST', '/api/kho/canh-bao', {bat: oBat.checked, nhom: oNhom.value.trim(), mini_pt: oPt.value.trim() || '0'}); kq.replaceChildren(h('div', {class: 'ok-box', text: 'Đã lưu.'})); })),
      h('button', {type: 'button', class: 'btn sec small', text: 'Gửi thử vào nhóm', onclick: async () => {
        try { const x = await api('POST', '/api/kho/canh-bao/thu'); kq.replaceChildren(h('div', {class: 'ok-box', text: `Đã gửi thử (${x.so} món đang thiếu).`})); } catch (e) { kq.replaceChildren(loi(e.message)); }
      }}), kq);
    const ds = r.thieu || [];
    const bang = ds.length ? h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Vật tư', 'Kho', 'Còn', 'Mức'].map(t => h('th', {text: t})))),
      h('tbody', {}, ds.map(x => h('tr', {class: 'kho-dong het'}, h('td', {text: x.ten + (x.dvt ? ' (' + x.dvt + ')' : '')}), h('td', {text: x.kho === 'mini' ? 'Kho mini' : 'Kho tổng'}), h('td', {class: 'n', text: soKho(x.con)}), h('td', {class: 'n', text: soKho(x.muc)})))))) : h('p', {class: 'muted', text: 'Chưa có món nào dưới mức.'});
    return [card(f), card(h('h2', {text: `Đang dưới mức (${ds.length})`}), h('p', {class: 'sub', text: 'Mức tối thiểu kho tổng đặt ở tab Danh mục, định mức kho mini đặt ở tab Kho mini lễ tân.'}), bang)];
  }

  // Bảng đặt mức tối thiểu cả loạt: tồn xuống bằng hoặc dưới mức này thì bot báo cần nhập
  function veToiThieu() {
    const ds = dsVt.filter(v => !v.an), o = new Map(), than = h('tbody', {}), oTim = h('input', {type: 'search', placeholder: 'Tìm vật tư...'}), kq = h('div', {});
    for (const v of ds) o.set(v.id, h('input', {inputmode: 'decimal', class: 'kho-sl', value: v.toi_thieu ? String(v.toi_thieu).replace('.', ',') : '', placeholder: '0'}));
    const loc = () => {
      const q = khongDauVN(oTim.value.trim()); let nhom = null; const dong = [];
      for (const v of ds.filter(v => !q || khongDauVN(v.ten + ' ' + (v.nhom || '')).includes(q))) {
        if (v.nhom !== nhom) { nhom = v.nhom; dong.push(h('tr', {class: 'kho-nhom'}, h('td', {colspan: 3}, h('div', {class: 'kho-nhom-nhan'}, h('span', {class: 'dinh', text: nhom || 'Chưa xếp nhóm'}))))); }
        dong.push(h('tr', {class: 'kho-dong'}, h('td', {}, h('span', {class: 'vt-o'}, anhNhoVt(v), h('span', {text: v.ten + (v.dvt ? ` (${v.dvt})` : '')}))), h('td', {class: 'n muted', text: soKho(v.ton)}), h('td', {}, o.get(v.id))));
      }
      than.replaceChildren(...dong);
    };
    oTim.addEventListener('input', loc); loc();
    const c = card(h('h2', {text: 'Đặt mức tối thiểu nhanh'}), h('p', {class: 'sub', text: 'Điền mức cho nhiều món rồi bấm Lưu một lần. Tồn kho tổng xuống bằng hoặc dưới mức này thì bot nhắn nhóm kho cần nhập. Để trống hoặc 0 là không báo.'}),
      oTim, h('div', {class: 'tbl'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ['Vật tư', 'Đang tồn', 'Mức tối thiểu'].map(t => h('th', {text: t})))), than)),
      nutGui('Lưu mức tối thiểu', async () => {
        const r = await api('POST', '/api/kho/toi-thieu', {ds: [...o].map(([id, i]) => ({id, toi: i.value.trim()}))});
        await taiTom(); kq.replaceChildren(h('div', {class: 'ok-box', text: `Đã lưu ${r.n} món thay đổi.`}));
      }), kq);
    return c;
  }
  async function veDanhMuc() {
    await taiTom();
    const f = h('form', {});
    const sua = v => {
      f.replaceChildren(h('h3', {text: v ? 'Sửa vật tư' : 'Thêm vật tư (chỉ hàng hoá, KHÔNG thêm người ở đây)'}), h('p', {class: 'sub', text: 'Bác sĩ, điều dưỡng, phẫu thuật viên... thêm ở bảng Danh sách nhân sự trên đầu trang.'}),
        truong('Tên', nhap('ten', {value: v?.ten || ''})),
        h('div', {class: 'row'}, h('div', {}, truong('Đơn vị', nhap('dvt', {value: v?.dvt || '', placeholder: 'cái, hộp, chai...'}))), h('div', {}, truong('Nhóm', nhap('nhom', {value: v?.nhom || '', placeholder: 'Phòng mổ, Bán...'})))),
        truong('Mục', h('select', {name: 'muc'}, MUC_KHO.slice(1).map(([k, t]) => h('option', {value: k, text: t, selected: (v?.muc || 'vat_tu') === k || null})))),
        truong('Mức tối thiểu (dưới mức này báo sắp hết)', nhap('toi', {inputmode: 'decimal', value: v?.toi_thieu || ''})),
        v ? h('div', {class: 'vt-o'}, anhNhoVt(v, true), h('span', {class: 'muted', text: v.anh_v ? 'Bấm ảnh để phóng to, đổi hoặc xoá ảnh.' : 'Bấm dấu + để thêm ảnh cho món này.'})) : null,
        v ? h('label', {class: 'chk'}, h('input', {type: 'checkbox', name: 'an', checked: v.an ? true : null}), 'Ẩn (không dùng nữa)') : null,
        nutGui('Lưu', () => chay(f, async () => {
          await api('POST', '/api/kho/vt', {id: v?.id, ten: giaTri(f, 'ten'), dvt: giaTri(f, 'dvt'), nhom: giaTri(f, 'nhom'), toi_thieu: giaTri(f, 'toi').replace(',', '.'), an: f.elements.an?.checked, muc: giaTri(f, 'muc')});
          mo();
        })), v ? h('button', {type: 'button', class: 'btn sec small', text: 'Huỷ sửa', onclick: () => sua(null)}) : null);
      if (v) f.scrollIntoView({behavior: 'smooth'});
    };
    sua(null);
    const oTim = h('input', {type: 'search', placeholder: 'Tìm vật tư...'}), than = h('tbody', {});
    const loc = () => { const k = khongDauVN(oTim.value.trim()); than.replaceChildren(...dsVt.filter(v => !k || khongDauVN(v.ten + ' ' + (v.nhom || '')).includes(k)).map(v => h('tr', {class: 'kho-dong' + (v.an ? ' kho-huy' : ''), onclick: () => sua(v)},
      h('td', {}, h('span', {class: 'vt-o'}, anhNhoVt(v), h('span', {text: v.ten}))), h('td', {text: v.dvt || ''}), h('td', {text: v.nhom || ''}), h('td', {class: 'n', text: v.toi_thieu ? soKho(v.toi_thieu) : ''}), h('td', {}, v.an ? h('span', {class: 'muted', text: 'Ẩn '}) : null, h('button', {type: 'button', class: 'btn small', text: 'Sửa'}))))); };
    oTim.addEventListener('input', loc); loc();
    return [laKho ? null : await veNhanSu(), card(h('h2', {text: `Danh mục vật tư (${dsVt.length})`}), h('p', {class: 'sub', text: 'Bấm Sửa ở dòng cần sửa: form sửa hiện ở cuối trang (tên, đơn vị, nhóm, mức tối thiểu, ẩn món không dùng). Món mới thì điền form Thêm vật tư ở cuối trang.'}), oTim,
      h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Vật tư', 'Đơn vị', 'Nhóm', 'Tối thiểu', ''].map(t => h('th', {text: t})))), than))), veToiThieu(), card(f)];
  }

  mo();
  if (chiTab) return [noi];
  return [card(h('h2', {text: 'Kho vật tư'}), laKho ? h('p', {class: 'sub', text: 'Nhập kho khi hàng về, Xuất kho khi lấy hàng ra (bán cho khách hoặc dùng), xem tồn ở Tồn kho. Hàng dưới mức tối thiểu sẽ được bot báo vào nhóm.'}) : h('p', {class: 'sub', text: 'Chỉ tài khoản chủ thấy mục này. Bot đọc nhóm Nhập kho và Xuất kho, tự tách vật tư và số lượng; ảnh phiếu viết tay thì điền số ở mục Cần xử lý.'}), nav), noi];
}
const khongDauVN = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
// Nạp bản xuất Telegram Desktop (chọn cả thư mục xuất để lấy kèm ảnh). Đọc và niêm phong trên máy này rồi mới gửi.
function oNapThuChi() {
  const tt = h('p', {class: 'muted'});
  const oThuMuc = h('input', {type: 'file', webkitdirectory: true, multiple: true});
  const oFile = h('input', {type: 'file', accept: '.html', multiple: true});
  const nap = async files => {
    files = [...files];
    const html = files.filter(x => /messages\d*\.html$/i.test(x.name)).sort((a, b) => (parseInt(a.name.replace(/\D/g, '')) || 1) - (parseInt(b.name.replace(/\D/g, '')) || 1));
    if (!html.length) throw new Error('Không thấy file messages.html trong mục đã chọn.');
    const theoDuong = new Map(files.map(x => [(x.webkitRelativePath || x.name).split('/').slice(-2).join('/'), x]));
    const tin = [];
    for (const fh of html) {
      const doc = new DOMParser().parseFromString(await fh.text(), 'text/html');
      let nguoi = null;
      for (const el of doc.querySelectorAll('.message.default')) {
        const ten = el.querySelector(':scope > .body > .from_name');
        if (ten) nguoi = ten.textContent.trim();
        const tg = el.querySelector('.date.details')?.getAttribute('title') || '';
        const m = tg.match(/(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2}):(\d{2})(?: UTC([+-]\d{2}):(\d{2}))?/);
        if (!m) continue;
        const luc = Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:${m[6]}${m[7] ? m[7] + ':' + m[8] : '+07:00'}`);
        const oText = el.querySelector(':scope > .body > .text'); oText?.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
        const text = (oText?.textContent || '').split('\n').map(x => x.trim()).join('\n').trim();
        const anh = [...el.querySelectorAll('a.photo_wrap, a.media_photo, a.media_file, a.video_file_wrap')].map(a => a.getAttribute('href')).filter(Boolean);
        if (!text && !anh.length) continue;
        tin.push({id: el.id.replace(/^message-?/, ''), luc, text, nguoi, anh});
      }
    }
    const coAnh = tin.reduce((a, x) => a + x.anh.filter(p => theoDuong.has(p.split('/').slice(-2).join('/'))).length, 0);
    if (!confirm(`Thấy ${tin.length} tin, ${coAnh} ảnh có trong mục đã chọn${coAnh ? '' : ' (không có ảnh: chọn cả thư mục xuất để lấy ảnh)'}. Nạp vào lịch sử? Tin đã nạp rồi sẽ tự bỏ qua.`)) return;
    let moi = 0, xong = 0, themAnh = 0;
    for (let i = 0; i < tin.length; i += 15) {
      const lo = await Promise.all(tin.slice(i, i + 15).map(async x => {
        const anh = [];
        for (const p of x.anh) {
          const fa = theoDuong.get(p.split('/').slice(-2).join('/'));
          if (!fa) continue;
          try { anh.push(await C.niemPhong({src: /^image\//.test(fa.type) ? await nenAnh(fa) : await docDataUrl(fa, fa.type || 'application/octet-stream'), ten: fa.name}, {chu: S.pubs.chu})); } catch {}
        }
        return {id: x.id, luc: x.luc, env: await C.niemPhong({chu_thich: x.text, nguoi_gui: x.nguoi, tu_ban_xuat: true, so_anh_goc: x.anh.length}, {chu: S.pubs.chu}), anh};
      }));
      const r = await api('POST', '/api/thuchi/nhap', {ds: lo}); moi += r.moi; themAnh += r.them_anh || 0; xong += lo.length;
      tt.textContent = `Đã nạp ${xong}/${tin.length} tin (${moi} tin mới, ${themAnh} tin được gắn thêm ảnh)...`;
    }
    tt.textContent = `Xong: ${moi} tin mới, ${themAnh} tin cũ được gắn thêm ảnh.`;
  };
  const chay1 = inp => inp.addEventListener('change', async () => { try { await nap(inp.files); } catch (e) { tt.textContent = e.message; } inp.value = ''; });
  chay1(oThuMuc); chay1(oFile);
  return h('div', {}, h('h3', {text: 'Nạp lịch sử cũ từ Telegram Desktop'}),
    h('p', {class: 'sub', text: 'Trên Telegram Desktop: vào nhóm, bấm ba chấm, chọn Export chat history, tick Photos, định dạng HTML. Xong chọn cả thư mục vừa xuất ở ô đầu (lấy được ảnh). Chỉ có file messages.html thì chọn ở ô thứ hai (chỉ có chữ).'}),
    truong('Chọn thư mục xuất (có ảnh)', oThuMuc), truong('Hoặc chỉ chọn file messages*.html', oFile), tt);
}

async function manChamGhiAm() {
  const {ds} = await api('GET', '/api/chu/cham');
  const dong = await Promise.all(ds.map(async r => {
    let kq = null, ctx = null;
    try { if (r.env) kq = await C.moNiemPhong(r.env, 'chu', S.privChu); } catch {}
    try { if (r.ngu_canh) ctx = await C.moNiemPhong(r.ngu_canh, 'chu', S.privChu); } catch {}
    let bs = kq?.bac_si || null;
    try { if (!bs && r.bs_env) bs = (await C.moNiemPhong(r.bs_env, 'chu', S.privChu)).bac_si || []; } catch {}
    return {r, kq, ctx, bs};
  }));
  // Ghi âm chưa có mã: hiện tên/ghi chú anh viết kèm khi gửi bot (bản mới lưu sẵn, bản cũ lấy từ mục Chờ ghép)
  const ghiChuDau = t => String(t || '').split('\n').map(x => x.replace(/\+?\d[\d .-]{7,}\d/g, '').replace(/\s+/g, ' ').trim()).find(x => x && !/^\[Bot/.test(x))?.slice(0, 60) || '';
  const canTen = dong.filter(d => d.ctx && (!(d.ctx.ma_kh || []).length || !d.ctx.chu_thich));
  if (S.me?.role === 'chu' && canTen.some(d => d.ctx.luc_tg)) try {
    const {ds: ct} = await api('POST', '/api/chu/cham-chu-thich', {ds: canTen.filter(d => d.ctx.luc_tg).map(d => Date.parse(d.ctx.luc_tg))});
    const theoLuc = new Map(), maLuc = new Map();
    for (const x of ct) { if (x.ma?.length) maLuc.set(x.luc, x.ma); try { const nd = x.env && await C.moNiemPhong(x.env, 'chu', S.privChu); if (nd?.chu_thich && !theoLuc.has(x.luc)) theoLuc.set(x.luc, nd.chu_thich); } catch {} }
    for (const d of canTen) { const l = Date.parse(d.ctx.luc_tg); d.ctx.chu_thich ||= theoLuc.get(l) || ''; if (maLuc.get(l) && !(d.ctx.ma_kh || []).length) d.ctx.ma_kh = maLuc.get(l); }
  } catch {}
  // Gắn tên khách cạnh mã: lấy từ danh bạ tên, thiếu thì mở phiếu mới nhất của mã đó
  await napTenHien();
  const thieu = [...new Set(dong.flatMap(d => (d.ctx?.ma_kh || []).map(chuanMa)))].filter(m => m && !TEN_HIEN.get(m));
  if (thieu.length) try {
    const {ds: kh} = await api('POST', '/api/chu/ten-theo-ma', {ds: thieu}); const gui = [];
    for (const {ma, phieu} of kh) {
      let ten = '';
      for (const p of phieu) { try { const nd = {...(p.env_phu ? await C.moNiemPhong(p.env_phu, 'chu', S.privChu) : {}), ...await C.moNiemPhong(p.env, 'chu', S.privChu)};
        ten = nd.ho_ten || (nd.truong || []).find(([n]) => khongDauVN(n).includes('ho ten'))?.[1] || GT.tenTheoMa(nd.chu_thich || '').find(t => t.ma === ma)?.ten || ''; } catch {} if (ten) break; }
      if (!ten) continue;
      TEN_HIEN.set(ma, ten); gui.push({ma_kh: ma, env: await C.niemPhong({ma_kh: ma, ho_ten: ten}, {chu: S.pubs.chu})});
    }
    if (gui.length && S.pubs?.chu) api('POST', '/api/chu/ten-hien', {ds: gui}).catch(() => {});
  } catch {}
  // Tên ghi âm lấy theo ghi chú anh gửi kèm; không có ghi chú mới dùng mã KH
  const tenDong = ctx => ghiChuDau(ctx?.chu_thich) || ((ctx?.ma_kh || []).length ? maTen(ctx.ma_kh) : 'Chưa ghép khách');
  const maTen = ds => (ds || []).map(m => { const t = TEN_HIEN.get(chuanMa(m)); return t ? `${m} · ${t}` : m; }).join(', ');
  let chiLoi = false, loai = '', bsChon = '', tuKhoa = '';
  const VAI_BS = {mo: 'mổ', lam: 'làm', tu_van: 'tư vấn', khac: 'nhắc tên'};
  const tenBs = t => khongDauVN(String(t || '').replace(/^(bác sĩ|bác sỹ|bs\.?|bsi)\s*/i, '').trim());
  const nhanBs = b => `BS ${String(b.ten || '').replace(/^(bác sĩ|bác sỹ|bs\.?|bsi)\s*/i, '').trim()} ${VAI_BS[b.vai_tro] || ''}`;
  const bsCua = d => [...new Set((d?.bs || []).filter(b => b.vai_tro === 'mo' || b.vai_tro === 'lam').map(nhanBs))].join(', ');
  const chuDong = d => khongDauVN([tenDong(d.ctx), d.kq?.tom_tat, d.kq?.nhu_cau_khach, d.kq?.ket_qua, d.ctx?.chu_thich, ...(d.bs || []).map(b => nhanBs(b) + ' ' + (b.trich_dan || ''))].join(' '));
  const noi = h('div', {});
  const ve = () => {
    const loc = dong.filter(d => (!chiLoi || d.kq?.loi?.length || d.r.trang_thai === 'loi') && (!loai || d.kq?.loai === loai)
      && (!bsChon || (d.bs || []).some(b => tenBs(b.ten) + '|' + b.vai_tro === bsChon)) && (!tuKhoa || chuDong(d).includes(tuKhoa)));
    noi.replaceChildren(loc.length ? h('div', {class: 'cham-ds'}, loc.map(({r, kq, ctx}) => {
      const chiTiet = h('div', {class: 'hidden'});
      const tt = r.trang_thai === 'xong' ? `${kq?.diem ?? '?'}/10 · ${kq?.loi?.length ? kq.loi.length + ' lỗi' : 'không lỗi'}` : r.trang_thai === 'loi' ? 'Chấm lỗi' : 'Đang chờ chấm';
      return h('div', {class: 'cham-dong'},
        h('button', {type: 'button', class: 'cham-tom ' + (kq?.loi?.some(x => x.muc_do === 'nang') || r.trang_thai === 'loi' ? 'xau' : kq?.loi?.length ? 'vua' : ''), onclick: () => chiTiet.classList.toggle('hidden')},
          h('span', {text: nhanNgay(r.luc) + ' ' + gioPhut(r.luc)}), h('b', {text: tenDong(ctx)}),
          h('span', {text: TEN_LOAI_CHAM[kq?.loai] || ''}), h('span', {text: tt}),
          bsCua(loc.find(x => x.r === r)) ? h('span', {class: 'cham-bs', text: bsCua(loc.find(x => x.r === r))}) : null, h('span', {class: 'hint', text: ctx?.nguon || ''})),
        h('div', {}, chiTiet));
    }).map((el, i) => { const {r, kq} = loc[i], ct = el.querySelector('.hidden');
      ct.append(kq ? veKqCham({...kq, bac_si: loc[i].bs || kq.bac_si}) : h('p', {class: 'hint', text: r.loi || 'Chưa có kết quả.'}),
        r.trang_thai !== 'cho' && r.trang_thai !== 'dang' && S.me?.role === 'chu' ? h('button', {class: 'btn sec small', type: 'button', text: 'Chấm lại', onclick: async e => { await api('POST', '/api/chu/cham/lai', {ma_tep: r.ma_tep}); e.target.replaceWith(h('span', {class: 'hint', text: 'Đã xếp chấm lại.'})); }}) : null);
      return el; })) : h('p', {class: 'sub', text: 'Chưa có bản ghi âm nào được chấm.'}));
  };
  ve();
  const dsBs = new Map();
  for (const d of dong) for (const b of d.bs || []) if (b.vai_tro !== 'khac' && tenBs(b.ten)) { const k = tenBs(b.ten) + '|' + b.vai_tro; dsBs.set(k, {nhan: nhanBs(b), n: (dsBs.get(k)?.n || 0) + 1}); }
  const chonBs = h('select', {onchange: e => { bsChon = e.target.value; ve(); }}, h('option', {value: '', text: 'Mọi bác sĩ'}),
    [...dsBs].sort((a, b) => a[1].nhan.localeCompare(b[1].nhan, 'vi')).map(([k, v]) => h('option', {value: k, text: `${v.nhan} (${v.n})`})));
  const oTim = h('input', {type: 'search', placeholder: 'Tìm trong tóm tắt, ghi chú, bác sĩ...', oninput: e => { tuKhoa = khongDauVN(e.target.value.trim()); ve(); }});
  const chuaDo = dong.filter(d => d.r.trang_thai === 'xong' && !d.bs).length, dangDo = dong.filter(d => d.r.bs_tt === 'cho' || d.r.bs_tt === 'dang').length;
  const nutDo = S.me?.role === 'chu' && (chuaDo || dangDo) ? (dangDo ? h('span', {class: 'hint', text: `Đang dò bác sĩ ${dangDo} bản, vài phút sau tải lại tab.`})
    : h('button', {class: 'btn sec small', type: 'button', text: `Dò bác sĩ cho ${chuaDo} bản cũ`, onclick: async e => { const r = await api('POST', '/api/chu/cham/do-bs', {tu: 0}); e.target.replaceWith(h('span', {class: 'hint', text: `Đã xếp ${r.n} bản, vài phút sau tải lại tab.`})); }})) : null;
  const chon = h('select', {onchange: e => { loai = e.target.value; ve(); }}, h('option', {value: '', text: 'Mọi loại'}), h('option', {value: 'tele', text: 'Tele'}), h('option', {value: 'tu_van', text: 'Tư vấn'}));
  return card(h('h2', {text: 'Chấm ghi âm'}), h('p', {class: 'sub', text: `${ds.length} bản gần nhất. Bấm một dòng để xem tóm tắt và lỗi.`}),
    h('div', {class: 'actions'}, h('label', {class: 'chk'}, h('input', {type: 'checkbox', onchange: e => { chiLoi = e.target.checked; ve(); }}), ' Chỉ bản có lỗi'), chon, chonBs, oTim, nutDo), noi);
}
function khungGemini() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'});
  const oKey = nhap('gemini_key', {type: 'password', placeholder: 'Dán key Gemini (AIza...) - để trống nếu không đổi'});
  const chonModel = h('select', {});
  const oTele = h('textarea', {rows: 8, placeholder: 'Mỗi dòng một quy định cho TELE, vd:\n- Chào hỏi, giới thiệu tên và bệnh viện\n- Phải hỏi triệu chứng, thời gian bị, tiền sử\n- Không hứa khỏi 100%'});
  const oTv = h('textarea', {rows: 8, placeholder: 'Mỗi dòng một quy định cho TƯ VẤN, vd:\n- Giải thích tình trạng bệnh dễ hiểu\n- Báo giá đúng bảng giá, nói rõ chi phí phát sinh\n- Nhắc chính sách bảo hành'});
  const oBat = h('input', {type: 'checkbox'});
  const ve = () => api('GET', '/api/chu/gemini').then(r => {
    const d = r.dem || {};
    tt.textContent = (r.co ? `Đã có key (lưu ${gio(r.luc)}), model ${r.model}. ` : 'Chưa có key, chưa chấm. ') + `Đã chấm ${d.xong || 0}, đang chờ ${(d.cho || 0) + (d.dang || 0)}, lỗi ${d.loi || 0}.`;
    oTele.value = r.quy_tele || ''; oTv.value = r.quy_tv || ''; oBat.checked = r.co ? r.bat : true;
    chonModel.replaceChildren(...(r.ds_model || []).map(m => h('option', {value: m, text: m, selected: m === r.model})));
    chonModel.classList.toggle('hidden', !(r.ds_model || []).length);
  }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'Chấm ghi âm (Gemini)'}),
    h('p', {class: 'sub', text: 'Ghi âm gửi vào nhóm được Gemini nghe, tóm tắt và chấm lỗi theo quy định dưới đây. Chỉ gửi tệp ghi âm, không gửi tên hay SĐT. Key chỉ lưu trên máy chủ app, không hiện lại.'}),
    truong('Key Gemini', oKey), truong('Model', chonModel, 'Flash: rẻ, đủ tốt. Pro: kỹ hơn, đắt hơn khoảng 4 lần.'),
    truong('Quy định chấm TELE', oTele), truong('Quy định chấm TƯ VẤN', oTv, 'Để trống thì chấm theo chuẩn chung. Sửa quy định chỉ áp cho bản chấm sau.'),
    h('label', {class: 'chk'}, oBat, ' Bật tự chấm ghi âm mới'),
    h('div', {class: 'actions'}, nutGui('Lưu', async () => {
      const r = await api('POST', '/api/chu/gemini', {key: oKey.value.trim() || undefined, model: chonModel.value || undefined, quy_tele: oTele.value, quy_tv: oTv.value, bat: oBat.checked});
      oKey.value = ''; await ve(); alert('Đã lưu. Model đang dùng: ' + r.model);
    })), tt);
}
// Tổng đài (chủ 27/12): link webhook bí mật đưa cho bên tổng đài; xem vài tin mẫu đã nhận (SĐT đã che)
function khungTongDai() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'}), oLink = h('input', {placeholder: 'Chưa tạo link'}), mau = h('div', {});
  oLink.readOnly = true;
  const ve = () => api('GET', '/api/chu/tong-dai').then(r => {
    oLink.value = r.link || '';
    tt.textContent = !r.link ? 'Chưa tạo link.' : r.nhan ? `Đã nhận ${r.nhan} tin từ tổng đài, tin gần nhất ${gio(r.cuoi)}.` : 'Đã có link, chưa nhận tin nào từ tổng đài.';
    mau.replaceChildren(...(r.mau || []).map(x => h('details', {}, h('summary', {text: `${gio(x.luc)} · ${x.loai || 'không rõ loại'} · IP ${x.ip || '?'}`}), h('pre', {class: 'sub', style: 'white-space:pre-wrap;word-break:break-all', text: (() => { try { return JSON.stringify(JSON.parse(x.mau), null, 2); } catch { return x.mau; } })()}))));
  }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'Tổng đài: link webhook'}),
    h('p', {class: 'sub', text: 'Copy link dưới đây gửi riêng cho bên tổng đài để họ gửi sự kiện cuộc gọi (gọi đến, gọi đi, kết thúc, ghi âm) về app. Link là bí mật, ai có link đều gửi tin vào được: chỉ gửi cho đầu mối kỹ thuật bên tổng đài, không dán vào nhóm. SĐT trong tin mẫu đã được che.'}),
    truong('Link webhook', oLink),
    h('div', {class: 'actions'},
      h('button', {type: 'button', class: 'btn', text: 'Copy link', onclick: async () => { if (!oLink.value) return alert('Bấm Tạo link trước'); try { await navigator.clipboard.writeText(oLink.value); alert('Đã copy link'); } catch { oLink.select(); } }}),
      nutGui('Tạo link mới', async () => { if (oLink.value && !confirm('Tạo link mới thì link cũ ngừng nhận ngay. Phải gửi lại link mới cho tổng đài. Tiếp tục?')) return; await api('POST', '/api/chu/tong-dai', {}); await ve(); }),
      h('button', {type: 'button', class: 'btn sec', text: 'Tải lại', onclick: ve})),
    tt, mau);
}
// Máy chủ bot Telegram riêng (nhận tệp đến 2GB): chủ nhập api_id/api_hash lấy ở my.telegram.org, chỉ lưu trên máy chủ app
function khungBotRieng() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'});
  const oId = nhap('api_id', {inputmode: 'numeric', placeholder: 'api_id (dãy số)'}), oHash = nhap('api_hash', {placeholder: 'api_hash (32 ký tự)', type: 'password'});
  const ve = () => api('GET', '/api/chu/tg-api').then(r => { tt.textContent = r.co ? `Đã lưu api_id/api_hash lúc ${gio(r.luc)}. Nhập lại để thay.` : 'Chưa lưu.'; }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'Máy chủ bot riêng (tệp lớn)'}),
    h('p', {class: 'sub', text: 'Lấy ở my.telegram.org > API development tools. Hai thông số chỉ lưu trên máy chủ app, không hiện lại sau khi lưu.'}),
    oId, oHash, h('div', {class: 'actions'}, nutGui('Lưu', async () => {
      await api('POST', '/api/chu/tg-api', {api_id: oId.value.trim(), api_hash: oHash.value.trim()});
      oId.value = ''; oHash.value = ''; await ve(); alert('Đã lưu. Báo Javis để bật máy chủ bot riêng.');
    })), tt);
}
// Sao lưu: hằng đêm trên VPS + tự đẩy lên Google Drive của chủ; NAS kéo về từ Drive bằng Cloud Sync
function khungSaoLuu() {
  const tt = h('div', {class: 'sub', text: 'Đang kiểm tra...'}), buoc = h('div', {});
  const lucVN = t => t ? new Date(t).toLocaleString('vi-VN', {hour12: false}) : 'chưa có';
  const ve = () => api('GET', '/api/chu/saoluu').then(r => {
    tt.replaceChildren(
      h('p', {text: `Trên VPS: bản mới nhất ${lucVN(r.vps_luc)}${r.vps_mb ? ` (${r.vps_mb} MB)` : ''}, giữ 14 bản, chạy 02:30 mỗi đêm.`}),
      h('p', {text: r.drive ? (r.drive_dang ? `Google Drive: đang đẩy bản sao lưu lên (bắt đầu ${lucVN(r.drive_dang)}), mất khoảng 5-20 phút.` : `Google Drive: đã kết nối. Bản mới nhất trên Drive: ${lucVN(r.drive_luc)}.`) : 'Google Drive: CHƯA kết nối.'}),
      r.drive && r.drive_loi ? h('p', {class: 'err', text: `Lần đẩy lỗi ${lucVN(r.drive_loi_luc)}: ${r.drive_loi}`}) : null);
    buoc.replaceChildren(r.drive
      ? h('button', {type: 'button', class: 'btn sec small', text: 'Ngắt Google Drive', onclick: async () => { if (confirm('Ngắt thì đêm nay không đẩy lên Drive nữa. Ngắt?')) { await api('POST', '/api/chu/saoluu/drive-ngat'); ve(); } }})
      : h('button', {type: 'button', class: 'btn small', text: 'Kết nối Google Drive', onclick: batDau}));
  }, e => { tt.textContent = e.message; });
  const batDau = async () => {
    buoc.replaceChildren(h('p', {class: 'muted', text: 'Đang tạo link...'}));
    let r; try { r = await api('POST', '/api/chu/saoluu/drive-bat-dau'); } catch (e) { buoc.replaceChildren(loi(e.message)); return; }
    const oUrl = nhap('drive_url', {placeholder: 'Dán địa chỉ http://127.0.0.1:53682/?state=...&code=...'});
    buoc.replaceChildren(
      h('ol', {}, h('li', {}, 'Bấm ', h('a', {href: r.link, target: '_blank', rel: 'noopener', text: 'mở trang đăng nhập Google'}), ', chọn tài khoản Google muốn cất sao lưu, bấm Cho phép.'),
        h('li', {text: 'Trang sau đó sẽ báo "Không thể kết nối / This site can\'t be reached". Đó là BÌNH THƯỜNG.'}),
        h('li', {text: 'Copy nguyên địa chỉ trên thanh trình duyệt của trang lỗi đó (bắt đầu bằng http://127.0.0.1:53682/), dán vào ô dưới, bấm Xong. Làm trong 15 phút.'})),
      oUrl, h('div', {class: 'actions'}, nutGui('Xong', async () => {
        await api('POST', '/api/chu/saoluu/drive-xong', {url: oUrl.value});
        alert('Đã kết nối Google Drive. App đang đẩy bản sao lưu đầu tiên lên thư mục "hoso-saoluu", từ nay tự đẩy mỗi đêm.');
        ve();
      })));
  };
  ve();
  return card(h('h2', {text: 'Sao lưu dữ liệu'}),
    h('p', {class: 'sub', text: 'Bản sao lưu là dữ liệu đã mã hoá, Google Drive hay NAS giữ cũng không đọc được. Chỉ mật khẩu chủ hoặc mã khôi phục mới mở được, nên luôn giữ mã khôi phục giấy.'}),
    tt, buoc);
}
// chủ 28/12: gỡ mã hoá dữ liệu cũ. Mở khoá từng gói bằng khoá chủ, bọc lại cho máy chủ ("may"). Nội dung không tải về, chỉ gửi khoá nhỏ.
function khungKhoaMay() {
  const tt = h('p', {text: ''});
  const nut = h('button', {text: 'Gỡ mã hoá dữ liệu cũ', onclick: async () => {
    nut.disabled = true;
    let tong = 0, bo = 0;
    try {
      if (!S.privChu) throw new Error('Khoá chủ đang đóng, đăng nhập lại rồi bấm');
      const pubMay = await C.nhapCongKhai(await api('GET', '/api/khoa-may'));
      const {bang} = await api('GET', '/api/chu/khoa-may/bang');
      for (const [b, c] of bang) {
        let sau = 0;
        for (;;) {
          const r = await api('GET', `/api/chu/khoa-may/can?bang=${encodeURIComponent(b)}&cot=${encodeURIComponent(c)}&sau=${sau}`);
          const ds = [];
          for (const x of r.ds) {
            try { const raw = await crypto.subtle.decrypt(C.RSA, S.privChu, C.unb64(x.k)); ds.push({rid: x.rid, k: C.b64(await crypto.subtle.encrypt(C.RSA, pubMay, raw))}); } catch { bo++; }
          }
          if (ds.length) tong += (await api('POST', '/api/chu/khoa-may', {bang: b, cot: c, ds})).n || 0;
          tt.textContent = `Đang gỡ (${b})... đã xong ${tong} gói${bo ? `, ${bo} gói không mở được` : ''}. Giữ nguyên trang này.`;
          if (r.het) break;
          sau = r.sau;
        }
      }
      const bm = await api('GET', '/api/chu/khoa-may/bi-mat'), gui = {};
      for (const [t, e] of Object.entries(bm)) {
        try { const o = await C.moNiemPhong(e, 'chu', S.privChu); gui[t] = await C.niemPhong(o, {may: pubMay}); } catch { bo++; }
      }
      if (Object.keys(gui).length) tong += (await api('POST', '/api/chu/khoa-may/bi-mat', gui)).n || 0;
      tt.textContent = `Xong: đã gỡ ${tong} gói dữ liệu cũ${bo ? `, ${bo} gói không mở được bằng khoá chủ` : ''}. Máy chủ giờ đọc được toàn bộ hồ sơ.`;
    } catch (e) { tt.textContent = 'Lỗi: ' + e.message + (tong ? ` (đã xong ${tong} gói, bấm lại để làm tiếp)` : ''); }
    finally { nut.disabled = false; }
  }});
  return card(h('h2', {text: 'Gỡ mã hoá dữ liệu cũ'}),
    h('p', {text: 'Hồ sơ mới máy chủ đã tự đọc được. Hồ sơ cũ chỉ khoá chủ mở được: bấm nút dưới 1 lần, giữ trang mở đến khi báo Xong. Bấm lại nhiều lần không sao, gói đã gỡ sẽ bỏ qua.'}),
    nut, tt);
}
function manCaiDatChu() {
  return [khungKhoaMay(), manDoiMatKhau(false), khungPasskey(), khungSaoLuu(), khungMeta(), khungCrm(), khungFc(), khungGemini(), khungTongDai(), khungBotRieng(), card(h('h2', {text: 'Ghi nhớ an toàn'}),
    h('ul', {}, h('li', {text: 'Mã khôi phục giấy là đường lui duy nhất khi quên mật khẩu chủ.'}),
      h('li', {text: 'Không đăng nhập tài khoản chủ trên máy dùng chung. Rời máy 2 tiếng khoá tự xoá khỏi bộ nhớ.'}),
      h('li', {text: 'Mất điện thoại OTP của chủ: cần vào máy chủ để gỡ (xem CAI-DAT.md).'})))];
}

// link "Mở phiếu để duyệt" từ bot: ?duyet=DX...; nhớ qua bước đăng nhập rồi mở thẳng phiếu ở tab Đề xuất
{ const so = new URLSearchParams(location.search).get('duyet');
  if (so && /^DX\d{6}-\d{1,4}$/.test(so)) { sessionStorage.setItem('dx_mo', so); history.replaceState(null, '', location.pathname); } }
khoiDong();

// ---------- HCNS: hồ sơ nhân sự, giấy tờ và hạn, nghỉ phép, thủ tục nghỉ việc (chủ 25/12) ----------
// thông tin riêng niêm phong cho chủ + khoá nhân sự; tên, bộ phận, hạn giấy để rõ cho bot nhắc
async function khoaNs() {
  let g = await api('GET', '/api/ns/khoa');
  if (!g.pub && S.me?.role === 'chu') {
    const kp = await C.taoCapKhoa();
    await api('POST', '/api/ns/khoa', {pub: await C.xuatCongKhai(kp.publicKey), priv_env: await C.niemPhongKhoaBiMat(kp.privateKey, {chu: S.pubs.chu})});
    g = await api('GET', '/api/ns/khoa');
  }
  if (!g.pub) throw new Error('Chủ chưa bật khoá nhân sự: chủ mở tab Nhân sự một lần là xong');
  return g;
}
const NS_RIENG = [['ngay_sinh', 'Ngày sinh', 'date'], ['gioi_tinh', 'Giới tính'], ['cccd', 'Số CCCD'], ['sdt', 'Số điện thoại', 'tel'], ['email', 'Email', 'email'],
  ['dia_chi', 'Địa chỉ'], ['stk', 'Số tài khoản'], ['ngan_hang', 'Ngân hàng'], ['lien_he_kc', 'Liên hệ khẩn cấp (tên, SĐT)'], ['luong', 'Lương thoả thuận'],
  ['ma_bhxh', 'Mã số BHXH'], ['luong_bh', 'Lương đóng bảo hiểm (đ/tháng)', 'number'], ['ngay_bh', 'Ngày bắt đầu đóng bảo hiểm', 'date'], ['ghi_chu', 'Ghi chú']];
// Tỉ lệ đóng BHXH + BHYT + BHTN bắt buộc (% lương đóng BH): công ty 17,5 + 3 + 1, người lao động 8 + 1,5 + 1
const NS_BH = {cty: [['BHXH', 17.5], ['BHYT', 3], ['BHTN', 1]], nld: [['BHXH', 8], ['BHYT', 1.5], ['BHTN', 1]]};
const nsTienBh = (luong, ben) => Math.round((+luong || 0) * NS_BH[ben].reduce((a, [, p]) => a + p, 0) / 100);
const nsVnd = n => (+n || 0).toLocaleString('vi-VN') + 'đ';
async function nsMo(env) {
  if (!env) return {};
  const e = typeof env === 'string' ? JSON.parse(env) : env;
  return S.me.role === 'hcns' ? C.moNiemPhong(e, 'ns', S.ns) : C.moNiemPhong(e, 'chu', S.privChu);
}
async function nsNiem(obj, pub) { return C.niemPhong(obj, {chu: S.pubs.chu, ns: await C.nhapCongKhai(pub)}); }
const nsCach = (d, hom) => Math.round((Date.parse(d) - Date.parse(hom)) / 864e5);
const nsNgay = d => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '';
function nsHan(d, hom) {
  if (!d) return h('span', {class: 'muted', text: 'Không thời hạn'});
  const c = nsCach(d, hom);
  return h('span', {class: c < 0 || c <= 30 ? 'tag-thieu' : 'tag-ok', text: `${nsNgay(d)} · ${c < 0 ? `quá hạn ${-c} ngày` : c === 0 ? 'hết hạn hôm nay' : `còn ${c} ngày`}`});
}
function nsXemAnh(srcs, ten) {
  let i = 0;
  const dong = () => { lop.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') dong(); };
  const img = h('img', {src: srcs[0], alt: ten}), nhan = h('div', {class: 'ten', text: ten + (srcs.length > 1 ? ` (1/${srcs.length})` : '')});
  const sang = d => { i = (i + d + srcs.length) % srcs.length; img.src = srcs[i]; nhan.textContent = `${ten} (${i + 1}/${srcs.length})`; };
  const lop = h('div', {class: 'vt-lon', onclick: e => { if (e.target === lop) dong(); }}, img, nhan,
    h('div', {class: 'kho-nav'}, srcs.length > 1 ? h('button', {type: 'button', class: 'btn sec small', text: '‹ Trước', onclick: () => sang(-1)}) : null,
      srcs.length > 1 ? h('button', {type: 'button', class: 'btn sec small', text: 'Sau ›', onclick: () => sang(1)}) : null,
      h('button', {type: 'button', class: 'btn sec small', text: 'Đóng', onclick: dong})));
  document.addEventListener('keydown', esc); document.body.append(lop);
}
// ----- Đọc file Excel .xlsx ngay trên trình duyệt (không gửi file lên server) -----
async function docXlsx(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer), td = new TextDecoder();
  let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File không phải Excel .xlsx (nếu là .xls cũ, mở bằng Excel rồi lưu lại dạng .xlsx)');
  const tep = {}; let o = dv.getUint32(e + 16, true);
  for (let k = 0, n = dv.getUint16(e + 10, true); k < n; k++) {
    const nl = dv.getUint16(o + 28, true);
    tep[td.decode(buf.subarray(o + 46, o + 46 + nl))] = {pp: dv.getUint16(o + 10, true), csz: dv.getUint32(o + 20, true), lo: dv.getUint32(o + 42, true)};
    o += 46 + nl + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true);
  }
  const doc = async ten => {
    const t = tep[ten]; if (!t) return null;
    const bd = t.lo + 30 + dv.getUint16(t.lo + 26, true) + dv.getUint16(t.lo + 28, true), d = buf.subarray(bd, bd + t.csz);
    if (t.pp === 0) return td.decode(d);
    if (t.pp !== 8) throw new Error('File Excel nén kiểu lạ, lưu lại bằng Excel rồi thử lại');
    return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const chu = n => [...n.getElementsByTagName('t')].filter(t => t.parentNode.nodeName !== 'rPh').map(t => t.textContent).join('');
  const ss = await doc('xl/sharedStrings.xml');
  const chung = ss ? [...xml(ss).getElementsByTagName('si')].map(chu) : [];
  const bang = [];
  for (const ten of Object.keys(tep).filter(t => /^xl\/worksheets\/sheet\d+\.xml$/.test(t))) {
    bang.push([...xml(await doc(ten)).getElementsByTagName('row')].map(r => {
      const d = {};
      for (const c of r.getElementsByTagName('c')) {
        const cot = (c.getAttribute('r') || '').replace(/\d+/g, ''), kieu = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? '';
        d[cot] = (kieu === 'inlineStr' ? chu(c) : kieu === 's' ? chung[+v] ?? '' : v).trim();
      }
      return d;
    }));
  }
  return bang;
}
const boDauNs = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
// ngày trong Excel: số serial, dd/mm/yyyy, yyyy/mm/dd, yyyy-mm (tháng) -> YYYY-MM-DD
function ngayExcel(v) {
  v = String(v || '').trim(); if (!v) return null;
  let m;
  if (/^\d{4,5}(\.\d+)?$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5).toISOString().slice(0, 10);
  if ((m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if ((m = v.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if ((m = v.match(/^(\d{4})[/.-](\d{1,2})$/))) return `${m[1]}-${m[2].padStart(2, '0')}-01`;
  return null;
}
// hạn HĐLĐ tính từ loại hợp đồng khi file không ghi ngày kết thúc
function hanHd(bd, loai) {
  if (!bd) return null;
  const l = boDauNs(loai); if (!l || /khong (xac dinh )?thoi han/.test(l)) return null;
  const nam = +(l.match(/(\d+)\s*nam/)?.[1] || 0), thang = +(l.match(/(\d+)\s*thang/)?.[1] || 0);
  if (!nam && !thang) return null;
  const d = new Date(bd + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + nam * 12 + thang); d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
// đọc file HRM xuất từ Lark / Excel: tìm bảng có cột "Mã nhân viên", ghép theo tên cột
async function nsDocHrm(file) {
  const bang = await docXlsx(file);
  const timBang = (...ten) => {
    for (const b of bang) for (let i = 0; i < Math.min(b.length, 10); i++) {
      const cot = {}; for (const [k, v] of Object.entries(b[i])) cot[boDauNs(v)] = k;
      if (ten.every(t => cot[t])) return {cot, dong: b.slice(i + 1)};
    }
    return null;
  };
  const nv = timBang('ma nhan vien', 'ho va ten');
  if (!nv) throw new Error('Không thấy bảng có cột "MÃ NHÂN VIÊN" và "Họ và tên" trong file');
  const hd = timBang('ma hdld', 'ma_nhan_vien');
  const lay = (b, r, ...ten) => { for (const t of ten) { const k = b.cot[t]; if (k && r[k]) return r[k]; } return ''; };
  const hdTheoMa = {};
  // tên file đính kèm cột "Biên bản hợp đồng" và mã HĐLĐ -> mã nhân viên, để xếp file trong zip
  const tepTheoTen = {}, maHd = {}, tepTheoHd = {};
  for (const r of hd?.dong || []) {
    const ma = lay(hd, r, 'ma_nhan_vien').toUpperCase(); if (!ma) continue;
    hdTheoMa[ma] = r;
    const so = lay(hd, r, 'ma hdld').toUpperCase(); if (so) maHd[so] = ma;
    const dsTep = (lay(hd, r, 'bien ban hop dong').match(/[^,]+?\.[a-z0-9]{2,5}(?=\s*(,|$))/gi) || []).map(t => t.trim());
    if (so) tepTheoHd[so] = dsTep;
    for (const t of dsTep) (tepTheoTen[nsTenTep(t)] ||= new Set()).add(ma);
  }
  const ra = [], bo = [];
  for (const r of nv.dong) {
    const L = (...t) => lay(nv, r, ...t), ma = L('ma nhan vien').toUpperCase(), ten = L('ho va ten');
    if (!ma && !ten) continue;
    if (!ma || !ten) { bo.push(ma || ten); continue; }
    const h2 = hdTheoMa[ma], H = (...t) => h2 ? lay(hd, h2, ...t) : '';
    const tt = boDauNs(L('trang thai')), loaiHd = L('loai hdld da ky') || H('phan loai hop dong');
    const bdHd = ngayExcel(L('thoi gian bat dau hdld')) || ngayExcel(H('thoi gian bat dau'));
    const ktHd = ngayExcel(L('thoi gian ket thuc hdld')) || ngayExcel(H('thoi gian ket thuc'));
    const daKy = boDauNs(L('tinh trang hdld')) === 'da ky' || !!L('hop dong lao dong gan day nhat');
    const nghi = /nghi han|da nghi/.test(tt);
    const cccd = L('so cmnd', 'so cccd'), capCccd = ngayExcel(L('ngay cap cccd')), noiCap = L('noi cap');
    const nguoiThan = [L('ho ten nguoi than') + (L('moi quan he') ? ` (${L('moi quan he')})` : ''), L('so dien thoai lien he'), L('dia chi nguoi than')].filter(x => x.trim()).join(' - ');
    const ghi = [L('trinh do') && 'Trình độ: ' + L('trinh do'), cccd && (capCccd || noiCap) && `CCCD cấp ${capCccd ? nsNgay(capCccd) : ''}${noiCap ? ' tại ' + noiCap : ''}`,
      L('email cong ty') && 'Email công ty: ' + L('email cong ty'), L('hinh thuc lam viec') && 'Hình thức: ' + L('hinh thuc lam viec'),
      /thai san/.test(tt) && 'Đang nghỉ thai sản', L('ly do nghi viec') && 'Lý do nghỉ: ' + L('ly do nghi viec'), L('ghi chu')].filter(Boolean).join('\n');
    const giay = [];
    if (daKy && bdHd) giay.push({loai: 'Hợp đồng lao động', ngay_cap: bdHd, het_han: ktHd || hanHd(bdHd, loaiHd), tinh: !ktHd && !!hanHd(bdHd, loaiHd),
      nd: {so_hieu: L('hop dong lao dong gan day nhat'), ghi_chu: [loaiHd, !ktHd && hanHd(bdHd, loaiHd) ? 'Ngày hết hạn tự tính theo loại HĐ (file không ghi), kiểm lại' : ''].filter(Boolean).join('. ')}});
    if (cccd) giay.push({loai: 'CCCD', ngay_cap: capCccd, het_han: null, nd: {so_hieu: cccd, ghi_chu: noiCap ? 'Nơi cấp: ' + noiCap : ''}});
    ra.push({ma, ho_ten: ten, bp_file: L('bo phan') || '(trống)', vi_tri: L('vi tri'),
      trang_thai: nghi ? 'nghi' : /thu viec/.test(boDauNs(loaiHd)) ? 'thu_viec' : 'lam',
      ngay_nghi: nghi ? ngayExcel(L('thoi gian nghi viec')) || ngayExcel(L('thang nghi viec')) : null,
      ngay_vao: ngayExcel(L('ngay bat dau lam viec gan day nhat')) || ngayExcel(L('ngay bat dau lam viec')) || ngayExcel(L('thoi gian bat dau thu viec')),
      rieng: Object.fromEntries(Object.entries({ngay_sinh: ngayExcel(L('ngay sinh')) || ngayExcel(H('ngay sinh')), gioi_tinh: L('gioi tinh'), cccd, sdt: L('so dien thoai'),
        email: L('email ca nhan') || L('email cong ty'), dia_chi: L('dia chi hien tai') || H('dia chi thuong chu', 'dia chi thuong tru'), lien_he_kc: nguoiThan, ghi_chu: ghi}).filter(([, v]) => v)),
      giay});
  }
  return {ds: ra, bo, tepTheoTen, maHd, tepTheoHd};
}
const nsTenTep = t => boDauNs(String(t).split('/').pop()).replace(/\s*\(\d+\)(?=\.[a-z0-9]+$)/, '');
// đọc zip lớn từng khúc (File.slice), không nạp cả file vào bộ nhớ
async function docZip(file) {
  const doc = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), td = new TextDecoder();
  const duoi = Math.max(0, file.size - 66000), dv = await doc(duoi, file.size);
  let e = dv.byteLength - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File không phải .zip, hoặc tải chưa xong');
  let n = dv.getUint16(e + 10, true), cdLen = dv.getUint32(e + 12, true), cdO = dv.getUint32(e + 16, true);
  if ((n === 0xffff || cdO === 0xffffffff) && e >= 20 && dv.getUint32(e - 20, true) === 0x07064b50) {
    const e64 = await doc(Number(dv.getBigUint64(e - 12, true)), Number(dv.getBigUint64(e - 12, true)) + 56);
    n = Number(e64.getBigUint64(32, true)); cdLen = Number(e64.getBigUint64(40, true)); cdO = Number(e64.getBigUint64(48, true));
  }
  const cd = await doc(cdO, cdO + cdLen), buf = new Uint8Array(cd.buffer), ds = [];
  for (let k = 0, o = 0; k < n && o + 46 <= cd.byteLength; k++) {
    const nl = cd.getUint16(o + 28, true), xl = cd.getUint16(o + 30, true);
    const t = {ten: td.decode(buf.subarray(o + 46, o + 46 + nl)), pp: cd.getUint16(o + 10, true), csz: cd.getUint32(o + 20, true), usz: cd.getUint32(o + 24, true), lo: cd.getUint32(o + 42, true)};
    for (let x = o + 46 + nl, het = x + xl; x + 4 <= het;) {
      const id = cd.getUint16(x, true), sz = cd.getUint16(x + 2, true);
      if (id === 1) { let y = x + 4; for (const f of ['usz', 'csz', 'lo']) if (t[f] === 0xffffffff) { t[f] = Number(cd.getBigUint64(y, true)); y += 8; } }
      x += 4 + sz;
    }
    o += 46 + nl + xl + cd.getUint16(o + 32, true);
    if (!t.ten.endsWith('/') && !/(^|\/)(__MACOSX|\.)/.test(t.ten)) ds.push(t);
  }
  const lay = async t => {
    const h0 = await doc(t.lo, t.lo + 30), bd = t.lo + 30 + h0.getUint16(26, true) + h0.getUint16(28, true), d = file.slice(bd, bd + t.csz);
    if (t.pp === 0) return d;
    if (t.pp !== 8) throw new Error('File nén kiểu lạ: ' + t.ten);
    return new Response(d.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
  };
  return {ds, lay};
}
const nsKieuTep = ten => ({pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic'})[ten.split('.').pop().toLowerCase()] || 'application/octet-stream';
function nsLoaiTep(ten) {
  const b = nsTenTep(ten);
  return /cccd|can cuoc|cmnd/.test(b) ? 'CCCD' : /chung chi hanh nghe|cchn/.test(b) ? 'Chứng chỉ hành nghề' : /suc khoe|ksk/.test(b) ? 'Khám sức khoẻ'
    : /bang (tot nghiep|cap|dai hoc|cao dang|trung cap)|tot nghiep|chung chi/.test(b) ? 'Bằng cấp' : /bhxh|bao hiem xa hoi/.test(b) ? 'BHXH (sổ / mã số)'
    : /so yeu|ly lich/.test(b) ? 'Sơ yếu lý lịch' : /don xin viec|don ung tuyen/.test(b) ? 'Đơn xin việc' : /thu viec/.test(b) ? 'Hợp đồng thử việc'
    : /bao mat/.test(b) ? 'Cam kết bảo mật' : /cu tru|ho khau/.test(b) ? 'Xác nhận cư trú' : /phu thuoc/.test(b) ? 'Đăng ký người phụ thuộc'
    : /quyet dinh/.test(b) ? 'Quyết định tuyển dụng' : /hop dong lao dong|hdld/.test(b) ? 'Hợp đồng lao động' : /anh (the|3x4|chan dung)/.test(b) ? 'Ảnh 3x4' : 'Khác';
}
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function nsBlobTep(t) { const s = atob(t.du_lieu), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], {type: t.kieu}); }
// gợi ý bộ phận trong app từ bộ phận / vị trí ghi trong file
function nsGoiYBp(bpFile, ds) {
  const b = boDauNs(bpFile);
  const thu = [['marketing', 'Marketing'], ['bod', 'Quản lý'], ['ke toan', 'Kế toán'], ['ketoan', 'Kế toán'], ['tele', 'Tele'], ['le tan', 'Lễ tân'], ['cskh', 'CSKH'], ['kho', 'Kho'],
    ['bac si', 'Bác sĩ'], ['dieu duong', 'Điều dưỡng'], ['tu van', 'Tư vấn'], ['hcns', 'HCNS'], ['nhan su', 'HCNS'], ['quay', 'Quay dựng'], ['dung', 'Quay dựng']];
  const k = thu.find(([t]) => b.includes(t));
  return k && ds.includes(k[1]) ? k[1] : 'Khác';
}
function manNs() {
  document.body.classList.add('rong');
  const nav = h('div', {class: 'kho-nav'}), noi = h('div', {});
  let tab = 'ds', dl = null, g = null;
  const sua = () => dl?.sua;
  const TABS = () => [['ds', 'Danh sách nhân sự'], ['han', 'Hạn giấy tờ'], ['phep', 'Nghỉ phép'], ['nghi', 'Nghỉ việc'], ['td', 'Tuyển dụng'], ['bh', 'Bảo hiểm'], ['cc', 'Chấm công'], dl?.sua ? ['luong', 'Bảng lương'] : null, ['kt', 'Khen thưởng - Kỷ luật'], S.me.role === 'chu' ? ['cai', 'Cài đặt bot'] : null].filter(Boolean);
  const demHan = () => {
    if (!dl) return 0;
    const lam = new Set(dl.nv.filter(n => n.trang_thai !== 'nghi').map(n => n.id));
    return dl.giay.filter(x => lam.has(x.nv_id) && x.het_han && nsCach(x.het_han, dl.hom_nay) <= 30).length + (dl.duyet_hen ? (dl.hen_xin || []).filter(x => x.trang_thai === 'cho').length : 0);
  };
  const veNav = () => nav.replaceChildren(...TABS().map(([k, t]) => {
    const n = k === 'han' ? demHan() : k === 'phep' ? (dl?.phep || []).filter(p => p.trang_thai === 'cho_duyet').length : k === 'nghi' ? (dl?.nv || []).filter(x => x.trang_thai === 'nghi' && dl.viec_nghi.some(v => !x.viec_nghi?.[v.k])).length : 0;
    return h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { tab = k; mo(false); }});
  }));
  const mo = async (tai = true) => {
    veNav();
    if (tai || !dl) noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'}));
    try {
      if (!g) g = await khoaNs();
      if (tai || !dl) { dl = await api('GET', '/api/ns'); veNav(); }
      noi.replaceChildren(...[await ({ds: veDs, han: veHan, phep: vePhep, nghi: veNghi, bh: veBh, cai: veCai, nhap: veNhap, nhaptep: veNhapTep, td: () => nsVeTd(noi, g, dl.bo_phan, nsDocFile), cc: () => nsVeCc(noi), luong: () => nsVeLuong(noi, g), kt: () => nsVeKt(noi, g)})[tab]()].flat());
    } catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  const tenNv = id => dl.nv.find(n => n.id === id)?.ho_ten || '?';

  // ----- Danh sách -----
  function veDs() {
    const oTim = h('input', {type: 'search', placeholder: 'Tìm tên, mã, chức danh...'});
    const oBp = h('select', {}, h('option', {value: '', text: 'Mọi bộ phận'}), dl.bo_phan.map(b => h('option', {value: b, text: b})));
    const oTt = h('select', {}, h('option', {value: 'dang', text: 'Đang làm'}), h('option', {value: 'nghi', text: 'Đã nghỉ'}), h('option', {value: '', text: 'Tất cả'}));
    const than = h('tbody', {}), dem = h('p', {class: 'muted'});
    const thieu = nv => { const co = new Set(dl.giay.filter(x => x.nv_id === nv.id).map(x => x.loai)); return (dl.giay_can[nv.bo_phan] || []).filter(l => !co.has(l)); };
    const loc = () => {
      const t = oTim.value.trim().toLowerCase(), bp = oBp.value, tt = oTt.value;
      const ds = dl.nv.filter(n => (!bp || n.bo_phan === bp) && (tt === '' || (tt === 'nghi' ? n.trang_thai === 'nghi' : n.trang_thai !== 'nghi'))
        && (!t || [n.ho_ten, n.ma, n.chuc_danh].some(v => (v || '').toLowerCase().includes(t))));
      dem.textContent = `${ds.length} nhân sự`;
      than.replaceChildren(...ds.map(n => {
        const th = n.trang_thai === 'nghi' ? [] : thieu(n);
        return h('tr', {class: 'kho-dong', onclick: () => veChiTiet(n)},
          h('td', {}, h('b', {text: n.ho_ten}), h('div', {class: 'muted', text: n.ma || ''})),
          h('td', {text: n.bo_phan || ''}), h('td', {text: n.chuc_danh || ''}), h('td', {text: nsNgay(n.ngay_vao)}),
          h('td', {}, h('span', {class: n.trang_thai === 'nghi' ? 'muted' : n.trang_thai === 'thu_viec' ? 'tag-thieu' : 'tag-ok', text: dl.tt[n.trang_thai] + (n.ngay_nghi ? ' ' + nsNgay(n.ngay_nghi) : '')})),
          h('td', {}, th.length ? h('span', {class: 'tag-thieu', text: 'Thiếu: ' + th.join(', ')}) : n.trang_thai === 'nghi' ? '' : h('span', {class: 'tag-ok', text: 'Đủ'})));
      }));
      if (!ds.length) than.append(h('tr', {}, h('td', {colspan: 6, class: 'muted', text: dl.nv.length ? 'Không có ai khớp bộ lọc' : 'Chưa có nhân sự nào. Bấm "+ Thêm nhân sự".'})));
    };
    [oTim, oBp, oTt].forEach(o => o.addEventListener(o === oTim ? 'input' : 'change', loc));
    loc();
    return card(h('div', {class: 'kho-nav'}, sua() ? h('button', {type: 'button', class: 'btn small', text: '+ Thêm nhân sự', onclick: () => veSua(null)}) : null, sua() ? h('button', {type: 'button', class: 'btn sec small', text: '📥 Nhập từ Excel', onclick: () => { tab = 'nhap'; mo(false); }}) : null, sua() ? h('button', {type: 'button', class: 'btn sec small', text: '📎 Nhập file giấy tờ (zip)', onclick: () => { tab = 'nhaptep'; mo(false); }}) : null, oTim, oBp, oTt), dem,
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Họ tên', 'Bộ phận', 'Chức danh', 'Ngày vào', 'Trạng thái', 'Giấy tờ bắt buộc'].map(t => h('th', {text: t})))), than)));
  }

  // ----- Nhập từ Excel -----
  function veNhap() {
    const oTep = h('input', {type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const vung = h('div', {});
    oTep.addEventListener('change', async () => {
      const fl = oTep.files[0]; if (!fl) return;
      vung.replaceChildren(h('p', {class: 'muted', text: 'Đang đọc file trên máy anh...'}));
      let kq;
      try { kq = await nsDocHrm(fl); } catch (e) { vung.replaceChildren(loi(e.message)); return; }
      if (!kq.ds.length) { vung.replaceChildren(loi('File không có dòng nhân sự nào')); return; }
      const coMa = new Map(dl.nv.filter(n => n.ma).map(n => [n.ma, n]));
      const tenCu = new Map(dl.nv.map(n => [boDauNs(n.ho_ten), n]));
      const moi = kq.ds.filter(r => !coMa.has(r.ma)), cu = kq.ds.length - moi.length;
      const trungTen = moi.filter(r => tenCu.has(boDauNs(r.ho_ten)));
      const nhomBp = [...new Set(kq.ds.map(r => r.bp_file))];
      const chonBp = Object.fromEntries(nhomBp.map(b => { const s = h('select', {}, dl.bo_phan.map(x => h('option', {value: x, text: x}))); s.value = nsGoiYBp(b, dl.bo_phan); return [b, s]; }));
      const dem = t => kq.ds.filter(t).length;
      const hd = kq.ds.flatMap(r => r.giay.filter(x => x.loai === 'Hợp đồng lao động'));
      const tt = h('p', {class: 'muted'});
      const nut = nutGui(`Nhập ${kq.ds.length} nhân sự vào app`, async () => {
        nut.disabled = true;
        try {
          const ds = [];
          for (const [i, r] of kq.ds.entries()) {
            tt.textContent = `Đang mã hoá ${i + 1}/${kq.ds.length}...`;
            const c = coMa.get(r.ma);
            let rieng = r.rieng;
            if (c?.env) { try { rieng = {...await nsMo(c.env), ...r.rieng}; } catch { /* không mở được bản cũ thì ghi bản mới */ } }
            ds.push({ma: r.ma, ho_ten: r.ho_ten, bo_phan: chonBp[r.bp_file].value, chuc_danh: [r.vi_tri, r.bp_file !== '(trống)' ? r.bp_file : ''].filter(Boolean).join(' · '),
              ngay_vao: r.ngay_vao, trang_thai: r.trang_thai, ngay_nghi: r.ngay_nghi, env: await nsNiem(rieng, g.pub),
              giay: await Promise.all(r.giay.map(async x => ({loai: x.loai, ngay_cap: x.ngay_cap, het_han: x.het_han, env: await nsNiem(x.nd, g.pub)})))});
          }
          tt.textContent = 'Đang gửi lên...';
          const kqn = await api('POST', '/api/ns/nhap', {ds});
          oTep.value = '';
          vung.replaceChildren(card(h('p', {}, h('b', {text: `✅ Xong: ${kqn.moi} người mới, ${kqn.cap_nhat} người cập nhật, ${kqn.giay} giấy tờ.`})),
            h('p', {class: 'muted', text: 'Bot sẽ nhắc hạn hợp đồng từ sáng mai. Anh xoá file Excel gốc khỏi máy dùng chung nếu không cần nữa.'}),
            h('button', {type: 'button', class: 'btn small', text: 'Xem danh sách', onclick: () => { tab = 'ds'; mo(); }})));
        } catch (e) { tt.textContent = ''; vung.prepend(loi(e.message)); nut.disabled = false; }
      });
      vung.replaceChildren(card(
        h('h3', {text: 'Xem trước'}),
        h('ul', {},
          h('li', {text: `${kq.ds.length} nhân sự trong file: ${moi.length} người mới, ${cu} người đã có (khớp theo mã, sẽ cập nhật, giữ thông tin riêng đã nhập tay)`}),
          h('li', {text: `${dem(r => r.trang_thai === 'nghi')} người đã nghỉ, ${dem(r => r.trang_thai === 'thu_viec')} thử việc`}),
          h('li', {text: `${hd.length} hợp đồng lao động, ${hd.filter(x => x.tinh).length} cái tự tính ngày hết hạn theo loại HĐ vì file không ghi ngày kết thúc, ${hd.filter(x => !x.het_han).length} không thời hạn`}),
          h('li', {text: `${dem(r => r.giay.some(x => x.loai === 'CCCD'))} người có số CCCD`}),
          kq.bo.length ? h('li', {class: 'tag-thieu', text: `Bỏ qua ${kq.bo.length} dòng thiếu mã hoặc họ tên`}) : null,
          trungTen.length ? h('li', {class: 'tag-thieu', text: `${trungTen.length} người mới trùng tên với hồ sơ đã có trong app nhưng khác mã: nhập xong anh xoá bản cũ đi để khỏi trùng (${trungTen.map(r => r.ho_ten).join(', ')})`}) : null),
        h('h3', {text: 'Bộ phận trong file ứng với bộ phận nào trong app?'}),
        h('p', {class: 'muted', text: 'Bộ phận quyết định giấy tờ bắt buộc (bác sĩ, điều dưỡng cần thêm chứng chỉ hành nghề). Nhập xong vẫn sửa được từng người.'}),
        ...nhomBp.map(b => truong(`${b} (${dem(r => r.bp_file === b)} người)`, chonBp[b])),
        h('p', {class: 'muted', text: '🔒 File chỉ được đọc trên máy anh. Ngày sinh, CCCD, SĐT, email, địa chỉ, người thân được mã hoá trước khi gửi lên.'}),
        h('div', {class: 'kho-nav'}, nut), tt));
    });
    return card(h('h3', {text: '📥 Nhập nhân sự từ Excel'}),
      h('p', {class: 'muted', text: 'Chọn file .xlsx xuất từ Lark / Excel (bảng có cột "MÃ NHÂN VIÊN", "Họ và tên"). Nhập lại file mới nhiều lần cũng được: ai đã có thì cập nhật theo mã, giấy tờ không bị nhân đôi.'}),
      truong('File Excel', oTep), vung,
      h('button', {type: 'button', class: 'btn sec small', text: '‹ Về danh sách', onclick: () => { tab = 'ds'; mo(false); }}));
  }

  // ----- Nhập file giấy tờ từ zip (tải từ Lark) -----
  function veNhapTep() {
    const oZip = h('input', {type: 'file', accept: '.zip,application/zip'}), oXl = h('input', {type: 'file', accept: '.xlsx'});
    const vung = h('div', {}), MAX = 35e6;
    const doc = async () => {
      const z = oZip.files[0]; if (!z) { vung.replaceChildren(loi('Chọn file zip trước')); return; }
      vung.replaceChildren(h('p', {class: 'muted', text: 'Đang đọc mục lục file zip trên máy anh...'}));
      let zip, hrm = {tepTheoTen: {}, maHd: {}, tepTheoHd: {}};
      try { zip = await docZip(z); if (oXl.files[0]) hrm = await nsDocHrm(oXl.files[0]); } catch (e) { vung.replaceChildren(loi(e.message)); return; }
      const theoMa = new Map(dl.nv.filter(n => n.ma).map(n => [n.ma.toUpperCase(), n]));
      const demTen = new Map(); for (const n of dl.nv) { const k = boDauNs(n.ho_ten); demTen.set(k, (demTen.get(k) || 0) + 1); }
      const theoTen = new Map(dl.nv.filter(n => demTen.get(boDauNs(n.ho_ten)) === 1).map(n => [boDauNs(n.ho_ten), n]));
      // mã HĐLĐ -> người: lấy từ Excel (nếu chọn) và từ số hiệu HĐLĐ đã nhập trong app (giải mã trên máy)
      const khoaHd = t => { const m = boDauNs(t).match(/hd\s*ld\s*[-_ ]?\s*0*(\d+)/); return m ? 'hdld' + m[1] : null; };
      const theoHd = new Map();
      for (const [so, ma] of Object.entries(hrm.maHd)) { const k = khoaHd(so); if (k && theoMa.has(ma)) theoHd.set(k, theoMa.get(ma)); }
      const hdApp = dl.giay.filter(x => x.loai === 'Hợp đồng lao động');
      for (const [i, x] of hdApp.entries()) {
        vung.replaceChildren(h('p', {class: 'muted', text: `Đang đọc mã hợp đồng trong app ${i + 1}/${hdApp.length}...`}));
        try { const k = khoaHd((await nsMo((await api('GET', `/api/ns/giay/${x.id}`)).env)).so_hieu || ''); const n = dl.nv.find(v => v.id === x.nv_id); if (k && n && !theoHd.has(k)) theoHd.set(k, n); } catch { /* bỏ qua giấy không mở được */ }
      }
      const timNv = ten => {
        const k = khoaHd(ten);
        if (k && theoHd.has(k)) return [theoHd.get(k), 'mã hợp đồng ' + k.replace('hdld', 'HĐLĐ-')];
        const doan = ten.split('/');
        for (const d of doan.slice(0, -1).reverse()) {
          const D = d.trim().toUpperCase();
          if (theoMa.has(D)) return [theoMa.get(D), 'mã NV ở tên thư mục'];
          if (hrm.maHd[D] && theoMa.has(hrm.maHd[D])) return [theoMa.get(hrm.maHd[D]), 'mã HĐLĐ ở tên thư mục'];
        }
        const ds = hrm.tepTheoTen[nsTenTep(ten)];
        if (ds?.size === 1) { const n = theoMa.get([...ds][0]); if (n) return [n, 'tên file khớp cột Biên bản hợp đồng']; }
        for (const d of doan.map(x => boDauNs(x.replace(/\.[a-z0-9]+$/i, '')))) {
          const hit = [...theoTen.keys()].filter(k => d === k || d.endsWith(' ' + k) || d.endsWith('-' + k) || d.startsWith(k + ' '));
          if (hit.length === 1) return [theoTen.get(hit[0]), 'tên người ở tên file/thư mục'];
        }
        return [null, ds?.size > 1 ? 'tên file trùng ở nhiều người' : k ? `chưa có ai mang mã ${k.replace('hdld', 'HĐLĐ-')} trong app` : 'chưa khớp'];
      };
      const dongs = zip.ds.map(t => { const [nv, vi] = timNv(t.ten); return {t, nv, vi, loai: nsLoaiTep(t.ten)}; });
      const nvSx = [...dl.nv].sort((a, b) => a.ho_ten.localeCompare(b.ho_ten, 'vi'));
      const than = h('tbody', {});
      // gom theo hợp đồng / người: mỗi nhóm 1 ô chọn người, file xếp gọn bên dưới
      const nhom = new Map();
      for (const d of dongs) { const k = khoaHd(d.t.ten) || (d.nv ? 'nv' + d.nv.id : 'tep:' + d.t.ten); if (!nhom.has(k)) nhom.set(k, []); nhom.get(k).push(d); }
      const soTep = t => { const m = t.match(/\((\d+)\)\.[^.]+$/); return m ? +m[1] : 0; };
      const dsNhom = [...nhom.values()].map(ds => ds.sort((a, b) => soTep(a.t.ten) - soTep(b.t.ten) || a.t.ten.localeCompare(b.t.ten)))
        .sort((a, b) => !a[0].nv - !b[0].nv || (a[0].nv?.ho_ten || a[0].t.ten).localeCompare(b[0].nv?.ho_ten || b[0].t.ten, 'vi'));
      const gocHd = {}; for (const [so, ds] of Object.entries(hrm.tepTheoHd)) { const k = khoaHd(so); if (k) gocHd[k] = ds; }
      const coExcel = Object.keys(gocHd).length > 0;
      for (const ds of dsNhom) {
        const goc = gocHd[khoaHd(ds[0].t.ten)], lech = goc && goc.length !== ds.length;
        for (const d of ds) {
          const g0 = goc?.[soTep(d.t.ten)];
          if (g0) { d.goc = g0; d.loai = nsLoaiTep(g0); d.nhan = g0.replace(/\.[a-z0-9]+$/i, '').replace(/\s+-\s+[^-]+$/, '').trim().slice(0, 120); }
        }
        const d0 = ds[0], oNv = h('select', {}, h('option', {value: '', text: '- Bỏ qua -'}), nvSx.map(n => h('option', {value: n.id, text: `${n.ho_ten}${n.ma ? ' · ' + n.ma : ''}`})));
        oNv.value = d0.nv ? String(d0.nv.id) : '';
        than.append(h('tr', {class: 'ns-nhom'}, h('td', {colspan: 2}, h('b', {text: `${ds.length} file`}), h('div', {class: d0.nv ? 'muted' : 'tag-thieu', text: d0.vi}), lech ? h('div', {class: 'tag-thieu', text: `Excel ghi ${goc.length} file, zip có ${ds.length}: bấm Xem thử kiểm lại loại giấy`}) : null),
          h('td', {colspan: 3}, oNv)));
        for (const [j, d] of ds.entries()) {
          d.oNv = oNv;
          d.oLoai = h('select', {}, dl.loai_giay.map(l => h('option', {value: l, text: l}))); d.oLoai.value = d.loai;
          d.tt = h('span', {class: 'muted', text: d.t.usz > MAX ? 'Quá lớn, bỏ qua' : ''});
          than.append(h('tr', {}, h('td', {}, h('div', {}, h('span', {class: 'muted', text: `${j + 1}. `}), d.goc || d.t.ten.split('/').pop()), d.goc ? h('div', {class: 'muted', text: 'file zip: ' + d.t.ten.split('/').pop()}) : null),
            h('td', {text: (d.t.usz / 1e6).toFixed(1) + ' MB'}), h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Xem thử', onclick: async e => {
              const b = e.target, w = window.open('', '_blank'); b.disabled = true;
              try { const u = URL.createObjectURL(new Blob([await zip.lay(d.t)], {type: nsKieuTep(d.t.ten)})); if (w) w.location.href = u; else alert('Trình duyệt chặn cửa sổ mới, cho phép popup rồi bấm lại'); } catch (x) { w?.close(); alert(x.message); }
              b.disabled = false;
            }})), h('td', {}, d.oLoai), h('td', {}, d.tt)));
        }
      }
      const khop = dongs.filter(d => d.nv).length, soNguoi = new Set(dongs.filter(d => d.nv).map(d => d.nv.id)).size, tt = h('p', {class: 'muted'});
      const nut = nutGui('Tải các file đã chọn người lên', async () => {
        nut.disabled = true;
        const co = new Set((await api('GET', '/api/ns/ma-tep')).ds.map(x => x.nv_id + '|' + x.ma_tep));
        let len = 0, trung = 0, bo = 0, loiN = 0;
        const chon = dongs.filter(d => d.oNv.value && d.t.usz <= MAX);
        for (const [i, d] of chon.entries()) {
          tt.textContent = `Đang xử lý ${i + 1}/${chon.length}: ${d.t.ten.split('/').pop()}`;
          try {
            const u8 = new Uint8Array(await (await zip.lay(d.t)).arrayBuffer());
            if (u8.length > MAX) { d.tt.textContent = 'Quá lớn, bỏ qua'; bo++; continue; }
            const ma = [...new Uint8Array(await crypto.subtle.digest('SHA-256', u8))].map(x => x.toString(16).padStart(2, '0')).join('');
            if (co.has(d.oNv.value + '|' + ma)) { await api('POST', '/api/ns/giay-tep', {nv_id: +d.oNv.value, loai: d.oLoai.value, ma_tep: ma, nhan: d.nhan}); d.tt.textContent = 'Đã có, cập nhật tên + loại'; trung++; continue; }
            const ten = d.goc || d.t.ten.split('/').pop();
            const env = await nsNiem({so_hieu: '', ghi_chu: 'File nhập từ zip: ' + ten, tep: [{ten, kieu: nsKieuTep(ten), du_lieu: b64(u8)}]}, g.pub);
            const r = await api('POST', '/api/ns/giay-tep', {nv_id: +d.oNv.value, loai: d.oLoai.value, ma_tep: ma, nhan: d.nhan, env});
            co.add(d.oNv.value + '|' + ma); d.tt.textContent = r.trung ? 'Đã có, bỏ qua' : '✅ Xong'; r.trung ? trung++ : len++;
          } catch (e) { d.tt.textContent = '❌ ' + e.message; d.tt.className = 'tag-thieu'; loiN++; }
        }
        tt.replaceChildren(h('b', {text: `Xong: tải lên ${len} file, ${trung} file đã có (đã cập nhật tên, loại), ${bo} file quá lớn, ${loiN} file lỗi.`}),
          loiN ? h('div', {text: 'Bấm nút lại lần nữa để thử lại file lỗi, file đã lên rồi sẽ tự bỏ qua.'}) : null);
        nut.disabled = false; dl = await api('GET', '/api/ns'); veNav();
      });
      vung.replaceChildren(card(
        coExcel ? null : h('p', {class: 'tag-thieu', text: 'Chưa chọn file Excel HRM nên chưa biết tên gốc từng file (lương thưởng, CCCD, bằng cấp...). Chọn thêm Excel rồi bấm Đọc zip lại để app tự đặt tên và loại giấy.'}),
        h('p', {}, h('b', {text: `${dongs.length} file trong zip: ${khop} file tự khớp được ${soNguoi} người, ${dongs.length - khop} file chưa khớp.`})),
        h('p', {class: 'muted', text: 'Mỗi người có nhiều file (lương thưởng, bảo mật, CCCD, bằng cấp...) nên Lark đặt tên HĐLĐ-xxx(1), (2)... App đã gom theo từng người. Bấm "Xem thử" để mở file trước khi tải lên và chọn đúng loại giấy. File chưa khớp thì chọn người bằng tay, hoặc để "Bỏ qua". File hợp đồng để loại "Khác" cho khỏi đè ngày hết hạn HĐLĐ đang nhắc.'}),
        h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['File', 'Cỡ', '', 'Loại giấy', ''].map(t => h('th', {text: t})))), than)),
        h('p', {class: 'muted', text: '🔒 File được mã hoá trên máy anh rồi mới gửi lên. Tải lại zip này lần nữa cũng không bị nhân đôi.'}),
        h('div', {class: 'kho-nav'}, nut), tt));
    };
    return card(h('h3', {text: '📎 Nhập file giấy tờ từ zip'}),
      h('p', {class: 'muted', text: 'Làm trên máy tính. Chọn file zip tải từ Lark (cột Biên bản hợp đồng). App tự ghép file HĐLĐ-xxx với người có mã hợp đồng đó. Zip vài trăm MB vẫn được, app đọc từng file một.'}),
      truong('File zip *', oZip), truong('File Excel HRM (nên chọn)', oXl),
      h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn small', text: 'Đọc zip', onclick: doc}),
        h('button', {type: 'button', class: 'btn sec small', text: '‹ Về danh sách', onclick: () => { tab = 'ds'; mo(false); }})), vung);
  }

  // ----- Thêm / sửa nhân sự -----
  async function veSua(nv) {
    const r = nv ? await nsMo(nv.env).catch(() => ({})) : {};
    const f = h('form', {});
    const oBp = chon('bo_phan', dl.bo_phan, {required: true}); if (nv?.bo_phan) oBp.value = nv.bo_phan;
    const oTt = h('select', {name: 'trang_thai'}, h('option', {value: 'lam', text: 'Chính thức'}), h('option', {value: 'thu_viec', text: 'Thử việc'})); if (nv?.trang_thai === 'thu_viec') oTt.value = 'thu_viec';
    f.append(
      truong('Họ tên *', nhap('ho_ten', {required: true, value: nv?.ho_ten || ''})),
      truong('Mã nhân sự', nhap('ma', {value: nv?.ma || '', placeholder: 'Để trống tự sinh NV001...'})),
      truong('Bộ phận *', oBp), truong('Chức danh', nhap('chuc_danh', {value: nv?.chuc_danh || ''})),
      truong('Ngày vào làm', nhap('ngay_vao', {type: 'date', value: nv?.ngay_vao || ''})), truong('Tình trạng', oTt),
      h('h3', {text: '🔒 Thông tin riêng (mã hoá, chỉ chủ, quản lý, HCNS mở được)'}),
      ...NS_RIENG.map(([k, t, ty]) => truong(t, k === 'ghi_chu' ? h('textarea', {name: k, rows: 3, text: r[k] || ''}) : nhap(k, {type: ty || 'text', value: r[k] || ''}))),
      h('div', {class: 'kho-nav'},
        nutGui(nv ? 'Lưu thay đổi' : 'Thêm nhân sự', () => chay(f, async () => {
          if (!f.reportValidity()) return;
          const rieng = Object.fromEntries(NS_RIENG.map(([k]) => [k, giaTri(f, k)]).filter(([, v]) => v));
          const kq = await api('POST', '/api/ns/nv', {id: nv?.id, ho_ten: giaTri(f, 'ho_ten'), ma: giaTri(f, 'ma'), bo_phan: giaTri(f, 'bo_phan'), chuc_danh: giaTri(f, 'chuc_danh'),
            ngay_vao: giaTri(f, 'ngay_vao'), trang_thai: giaTri(f, 'trang_thai'), env: await nsNiem(rieng, g.pub)});
          if (+(r.luong_bh || 0) !== +(rieng.luong_bh || 0)) await nsBdTuSinh(nv?.id || kq.id, r.luong_bh, rieng.luong_bh, homNay().slice(0, 7), nv ? 'Sửa lương đóng BH trong hồ sơ' : 'Thêm nhân sự mới');
          dl = await api('GET', '/api/ns'); veNav();
          const moi = dl.nv.find(x => x.id === (nv?.id || kq.id)); moi ? veChiTiet(moi) : mo(false);
        })),
        h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => nv ? veChiTiet(nv) : mo(false)})));
    noi.replaceChildren(card(nv ? nutLai(nv) : h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ Danh sách', onclick: () => mo(false)})), h('h2', {text: nv ? 'Sửa hồ sơ ' + nv.ho_ten : 'Thêm nhân sự'}), f));
  }

  // ----- Chi tiết -----
  async function veChiTiet(nv) {
    noi.replaceChildren(h('p', {class: 'muted', text: 'Đang mở hồ sơ...'}));
    let r = {}, loiMo = '';
    try { r = await nsMo(nv.env); } catch (e) { loiMo = 'Không mở được thông tin riêng: ' + e.message; }
    const giay = dl.giay.filter(x => x.nv_id === nv.id);
    const co = new Set(giay.map(x => x.loai)), thieu = nv.trang_thai === 'nghi' ? [] : (dl.giay_can[nv.bo_phan] || []).filter(l => !co.has(l));
    const dongTT = (t, v) => v ? h('tr', {}, h('td', {class: 'muted', text: t}), h('td', {text: v})) : null;
    const nho = b => { b.classList.add('small'); return b; };
    const veLai = async () => { dl = await api('GET', '/api/ns'); veNav(); veChiTiet(dl.nv.find(n => n.id === nv.id)); };
    const nutXoa = x => sua() ? nho(nutGui('Xoá', async () => { if (!confirm(`Xoá ${x.nhan || x.loai} của ${nv.ho_ten}?`)) return; await api('POST', `/api/ns/giay/${x.id}/xoa`); await veLai(); }, true)) : null;
    const nutSua = x => sua() ? h('button', {type: 'button', class: 'btn sec small', text: 'Sửa', onclick: () => veGiay(nv, x)}) : null;
    const giayThuong = giay.filter(x => !x.tep), giayTep = giay.filter(x => x.tep).sort((a, b) => a.id - b.id);
    const bangGiay = h('tbody', {}, ...giayThuong.flatMap(x => { const ct = h('tr', {hidden: true}); return [h('tr', {},
      h('td', {}, h('b', {text: x.loai})), h('td', {text: nsNgay(x.ngay_cap)}), h('td', {}, nsHan(x.het_han, dl.hom_nay)),
      h('td', {}, h('div', {class: 'kho-nav ns-nut'},
        nho(nutGui(x.co_anh ? 'Xem' : 'Chi tiết', async () => {
          if (!ct.hidden) { ct.hidden = true; return; }
          const d = await nsMo((await api('GET', `/api/ns/giay/${x.id}`)).env);
          ct.replaceChildren(h('td', {colspan: 4}, h('div', {class: 'muted', text: [d.so_hieu && 'Số: ' + d.so_hieu, d.ghi_chu].filter(Boolean).join(' · ') || 'Chưa ghi số hiệu, ghi chú'}),
            d.anh?.length ? h('div', {class: 'kho-nav'}, ...d.anh.map(src => h('img', {src, class: 'vt-anh to', alt: '', onclick: () => nsXemAnh(d.anh, `${x.loai} - ${nv.ho_ten}${d.so_hieu ? ' - số ' + d.so_hieu : ''}`)}))) : d.tep?.length ? null : h('div', {class: 'muted', text: 'Chưa có ảnh. Bấm Sửa để chụp, tải ảnh lên.'}),
            d.tep?.length ? h('div', {class: 'kho-nav'}, ...d.tep.map(t => h('button', {type: 'button', class: 'btn sec small', text: '📄 ' + t.ten,
              onclick: () => { const w = window.open(URL.createObjectURL(nsBlobTep(t)), '_blank'); if (!w) alert('Trình duyệt chặn cửa sổ mới, cho phép popup rồi bấm lại'); }}))) : null));
          ct.hidden = false;
        }, true)), nutSua(x), nutXoa(x)))), ct]; }));
    if (!giayThuong.length) bangGiay.append(h('tr', {}, h('td', {colspan: 4, class: 'muted', text: 'Chưa có giấy tờ nào'})));
    // file hồ sơ nhập từ zip: mỗi file 1 dòng, bấm Mở là xem luôn
    const moTep = async (x, taiVe) => {
      const w = taiVe ? null : window.open('', '_blank');
      try {
        const t = (await nsMo((await api('GET', `/api/ns/giay/${x.id}`)).env)).tep?.[0]; if (!t) throw new Error('Giấy này không có file');
        const u = URL.createObjectURL(nsBlobTep(t));
        if (taiVe) { const a = h('a', {href: u, download: t.ten}); document.body.append(a); a.click(); a.remove(); } else if (w) w.location.href = u; else alert('Trình duyệt chặn cửa sổ mới, cho phép popup rồi bấm lại');
      } catch (e) { w?.close(); throw e; }
    };
    const bangTep = h('tbody', {}, ...giayTep.map((x, i) => h('tr', {},
      h('td', {}, h('span', {class: 'muted', text: `${i + 1}. `}), h('b', {text: x.nhan || 'File ' + (i + 1)})), h('td', {}, h('span', {class: x.loai === 'Khác' ? 'muted' : 'tag-ok', text: x.loai})),
      h('td', {}, h('div', {class: 'kho-nav ns-nut'}, nho(nutGui('📄 Mở', () => moTep(x), false)), nho(nutGui('Tải về', () => moTep(x, true), true)), nutSua(x), nutXoa(x))))));
    noi.replaceChildren(card(
      h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ Danh sách', onclick: () => { tab = 'ds'; mo(false); }}),
        sua() ? h('button', {type: 'button', class: 'btn small', text: 'Sửa hồ sơ', onclick: () => veSua(nv)}) : null,
        sua() && nv.trang_thai !== 'nghi' ? h('button', {type: 'button', class: 'btn sec small', text: 'Ghi nghỉ việc', onclick: () => veGhiNghi(nv)}) : null,
        sua() && nv.trang_thai === 'nghi' ? nutGui('Đi làm lại', async () => { if (!confirm(nv.ho_ten + ' đi làm lại?')) return; await api('POST', `/api/ns/nv/${nv.id}/nghi`, {lam_lai: true}); dl = await api('GET', '/api/ns'); veNav(); veChiTiet(dl.nv.find(n => n.id === nv.id)); }, true) : null,
        S.me.role === 'chu' ? nutGui('Xoá hẳn', async () => { if (!confirm(`Xoá hẳn hồ sơ ${nv.ho_ten} và toàn bộ giấy tờ? Không khôi phục được.`)) return; await api('POST', `/api/ns/nv/${nv.id}/xoa`); tab = 'ds'; mo(); }, true) : null),
      h('h2', {text: nv.ho_ten}),
      h('p', {class: 'muted', text: [nv.ma, nv.bo_phan, nv.chuc_danh, dl.tt[nv.trang_thai] + (nv.ngay_nghi ? ' từ ' + nsNgay(nv.ngay_nghi) : ''), nv.ngay_vao ? 'vào ' + nsNgay(nv.ngay_vao) : ''].filter(Boolean).join(' · ')}),
      loiMo ? loi(loiMo) : h('table', {class: 'kho-bang'}, h('tbody', {}, ...NS_RIENG.filter(([k]) => !/^(ma_bhxh|luong_bh|ngay_bh)$/.test(k)).map(([k, t]) => dongTT(t, k === 'ngay_sinh' ? nsNgay(r[k]) : r[k])).filter(Boolean),
        NS_RIENG.some(([k]) => r[k]) ? null : h('tr', {}, h('td', {class: 'muted', text: 'Chưa nhập thông tin riêng'}))))),
      loiMo ? null : nsCardBh(r, nv),
      nsBoHoSo(nv, giay),
      card(h('h3', {text: '📄 Giấy tờ đã có'}), thieu.length ? h('p', {class: 'tag-thieu', text: 'Còn thiếu theo luật: ' + thieu.join(', ')}) : null,
        sua() ? h('button', {type: 'button', class: 'btn small', text: '+ Thêm giấy tờ', onclick: () => veGiay(nv, null)}) : null,
        h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Loại', 'Ngày cấp', 'Hết hạn', ''].map(t => h('th', {text: t})))), bangGiay))),
      giayTep.length ? card(h('h3', {text: `📎 File hồ sơ (${giayTep.length})`}), h('p', {class: 'muted', text: 'File nhập từ Lark. Bấm Mở để xem, Sửa để đổi loại giấy.'}),
        h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['File', 'Loại', ''].map(t => h('th', {text: t})))), bangTep))) : null);
  }

  async function nsDocFile(files, anh, tep) {
    for (const fl of files) {
      if (/pdf$/i.test(fl.type) || /\.pdf$/i.test(fl.name)) {
        if (fl.size > 15e6) { alert(fl.name + ' nặng quá 15MB, nén hoặc chụp ảnh lại'); continue; }
        tep.push({ten: fl.name, kieu: 'application/pdf', du_lieu: b64(new Uint8Array(await fl.arrayBuffer()))});
      } else anh.push(await nenAnh(fl));
    }
  }
  const nutLai = (nv, t = '‹ Quay lại hồ sơ') => h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: t, onclick: () => veChiTiet(dl.nv.find(n => n.id === nv.id) || nv)}));

  function nsCardBh(r, nv) {
    const L = +r.luong_bh || 0, dong = (ben, t) => h('tr', {}, h('td', {class: 'muted', text: t + ' (' + NS_BH[ben].map(([n, p]) => `${n} ${String(p).replace('.', ',')}%`).join(' + ') + ')'}),
      h('td', {}, h('b', {text: nsVnd(nsTienBh(L, ben))})));
    return card(h('h3', {text: '🛡️ Bảo hiểm công ty đóng'}),
      L ? h('table', {class: 'kho-bang'}, h('tbody', {},
        h('tr', {}, h('td', {class: 'muted', text: 'Mã số BHXH'}), h('td', {text: r.ma_bhxh || 'Chưa nhập'})),
        h('tr', {}, h('td', {class: 'muted', text: 'Đóng từ'}), h('td', {text: r.ngay_bh ? nsNgay(r.ngay_bh) : 'Chưa nhập'})),
        h('tr', {}, h('td', {class: 'muted', text: 'Lương đóng bảo hiểm'}), h('td', {text: nsVnd(L) + '/tháng'})),
        dong('cty', 'Công ty đóng'), dong('nld', 'Trừ lương nhân sự'),
        h('tr', {}, h('td', {class: 'muted', text: 'Tổng nộp cơ quan BHXH'}), h('td', {}, h('b', {text: nsVnd(nsTienBh(L, 'cty') + nsTienBh(L, 'nld')) + '/tháng'})))))
        : h('p', {class: 'muted', text: nv.trang_thai === 'nghi' ? 'Không có thông tin bảo hiểm.' : 'Chưa đóng bảo hiểm hoặc chưa nhập. Bấm "Sửa hồ sơ", điền Mã số BHXH và Lương đóng bảo hiểm.'}));
  }

  // ----- Tab Bảo hiểm: tổng quan, biến động, sổ tháng + C12, chế độ, thẻ BHYT -----
  let bhMuc = 'tong';
  const lucVi = l => l ? new Date(+l).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric'}) : '';
  async function veBh() {
    const lam = dl.nv.filter(n => n.trang_thai !== 'nghi');
    let ds = [], khongMo = false;
    try { ds = await Promise.all(lam.map(async n => ({n, r: await nsMo(n.env)}))); } catch { khongMo = true; ds = lam.map(n => ({n, r: {}})); }
    const bh = await api('GET', '/api/ns/bh');
    const co = ds.filter(x => +x.r.luong_bh > 0), chua = ds.filter(x => !(+x.r.luong_bh > 0));
    const tong = (ben, l = co) => l.reduce((a, x) => a + nsTienBh(x.r.luong_bh ?? x.luong, ben), 0);
    const moNv = n => () => veChiTiet(n);
    const nvId = id => dl.nv.find(n => n.id === id);
    const bang = (cot, dong) => h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...cot.map(t => h('th', {text: t})))), h('tbody', {}, ...dong)));
    const lai = () => mo(false);
    const thangNay = bh.thang_nay, thangVi = t => t ? `${t.slice(5, 7)}/${t.slice(0, 4)}` : '';
    const choBd = bh.bd.filter(b => b.trang_thai === 'cho');
    const soNam = bh.thang.find(t => t.thang === thangNay);
    const coThe = new Set(dl.giay.filter(x => x.loai === 'Thẻ BHYT').map(x => x.nv_id));
    const thieuThe = co.filter(x => !coThe.has(x.n.id));
    const cdCho = bh.cd.filter(c => c.trang_thai !== 'da_tra');
    const MUC = [['tong', 'Tổng quan'], ['bd', 'Biến động', choBd.length], ['so', 'Sổ đóng tháng', soNam?.da_nop ? 0 : 1], ['c12', 'Đối chiếu C12', bh.thang.filter(t => t.c12_lech).length],
      ['cd', 'Chế độ ốm, thai sản', cdCho.length], ['the', 'Thẻ BHYT', thieuThe.length]];
    const menu = h('div', {class: 'kho-nav'}, ...MUC.map(([k, t, n]) => h('button', {type: 'button', class: 'btn small ' + (k === bhMuc ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { bhMuc = k; lai(); }})));
    const canhBao = khongMo ? card(h('p', {class: 'tag-thieu', text: 'Tài khoản này không mở được lương đóng bảo hiểm (chỉ chủ và HCNS mở được). Số tiền sẽ không hiện.'})) : null;
    const nho = b => { b.classList.add('small'); return b; };

    // (1) Tổng quan
    const veTong = () => [card(h('h3', {text: `🛡️ Bảo hiểm bắt buộc: ${co.length}/${lam.length} người đang đóng`}),
      h('p', {class: 'muted', text: 'Công ty đóng 21,5% (BHXH 17,5 + BHYT 3 + BHTN 1), trừ lương nhân sự 10,5% (8 + 1,5 + 1), tính trên lương đóng bảo hiểm. HĐLĐ từ 1 tháng trở lên là phải đóng.'}),
      h('table', {class: 'kho-bang'}, h('tbody', {},
        h('tr', {}, h('td', {class: 'muted', text: 'Công ty đóng mỗi tháng'}), h('td', {}, h('b', {text: nsVnd(tong('cty'))}))),
        h('tr', {}, h('td', {class: 'muted', text: 'Trừ lương nhân sự mỗi tháng'}), h('td', {text: nsVnd(tong('nld'))})),
        h('tr', {}, h('td', {class: 'muted', text: 'Tổng nộp cơ quan BHXH'}), h('td', {}, h('b', {text: nsVnd(tong('cty') + tong('nld'))}))))),
      h('h3', {text: 'Việc cần làm'}),
      h('ul', {}, ...[
        choBd.length ? `${choBd.length} biến động chưa báo lên BHXH (tab Biến động)` : null,
        !soNam ? `Chưa chốt sổ tháng ${thangVi(thangNay)}` : !soNam.da_nop ? `Tháng ${thangVi(thangNay)} chưa tích đã nộp tiền` : null,
        bh.thang.filter(t => t.c12_lech).length ? 'Có tháng C12 bị lệch, xem tab Đối chiếu C12' : null,
        cdCho.length ? `${cdCho.length} hồ sơ chế độ chưa xong` : null,
        thieuThe.length ? `${thieuThe.length} người đang đóng chưa up thẻ BHYT` : null].filter(Boolean).map(t => h('li', {text: t})).concat(
        h('li', {class: 'muted', text: 'Bot nhắc anh và nhóm HCNS lúc 9h hằng ngày nếu còn việc tồn.'})))),
      co.length ? card(h('h3', {text: 'Đang đóng'}), bang(['Nhân sự', 'Mã BHXH', 'Lương đóng BH', 'Công ty đóng', 'Trừ lương', ''], co.map(({n, r}) => h('tr', {},
        h('td', {}, h('b', {text: n.ho_ten}), h('div', {class: 'muted', text: n.bo_phan || ''})), h('td', {text: r.ma_bhxh || '-'}),
        h('td', {text: nsVnd(r.luong_bh)}), h('td', {text: nsVnd(nsTienBh(r.luong_bh, 'cty'))}), h('td', {text: nsVnd(nsTienBh(r.luong_bh, 'nld'))}),
        h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Mở', onclick: moNv(n)})))))) : null,
      chua.length && !khongMo ? card(h('h3', {text: `Chưa có thông tin bảo hiểm (${chua.length})`}), h('p', {class: 'muted', text: 'Ai đang đóng thì mở hồ sơ, "Sửa hồ sơ", điền Mã số BHXH + Lương đóng bảo hiểm. Thử việc, cộng tác viên thì không bắt buộc.'}),
        h('div', {class: 'kho-nav'}, ...chua.map(({n}) => h('button', {type: 'button', class: 'btn sec small', text: n.ho_ten, onclick: moNv(n)})))) : null];

    // (2) Biến động tăng / giảm / điều chỉnh
    const veBd = () => {
      const f = h('form', {});
      const oNv = h('select', {name: 'nv_id', required: true}, h('option', {value: '', text: 'Chọn nhân sự'}), ...dl.nv.map(n => h('option', {value: n.id, text: n.ho_ten + (n.trang_thai === 'nghi' ? ' (đã nghỉ)' : '')})));
      const oLoai = h('select', {name: 'loai'}, ...Object.entries(bh.loai_bd).map(([k, t]) => h('option', {value: k, text: t})));
      f.append(truong('Nhân sự *', oNv), truong('Loại', oLoai), truong('Tháng *', nhap('thang', {type: 'month', value: thangNay, required: true})), truong('Lý do', nhap('ly_do', {placeholder: 'vd: vào làm chính thức, nghỉ việc, tăng lương...'})),
        nutGui('+ Thêm biến động', () => chay(f, async () => { if (!f.reportValidity()) return;
          await api('POST', '/api/ns/bh/bd', {nv_id: +giaTri(f, 'nv_id'), loai: giaTri(f, 'loai'), thang: giaTri(f, 'thang'), ly_do: giaTri(f, 'ly_do')}); lai(); })));
      const oThang = h('input', {type: 'month', value: thangNay});
      const luong = async b => { try { const d = b.env ? await nsMo(b.env) : {}; return d; } catch { return {}; } };
      const dongBd = (b, nop) => { const n = nvId(b.nv_id); return h('tr', {},
        h('td', {}, h('b', {text: n?.ho_ten || '?'}), h('div', {class: 'muted', text: n?.ma || ''})), h('td', {}, h('span', {class: b.loai === 'giam' ? 'tag-thieu' : 'tag-ok', text: bh.loai_bd[b.loai]})),
        h('td', {text: thangVi(b.thang)}), h('td', {text: b.ly_do || ''}), h('td', {class: 'muted', text: nop ? `Nộp ${lucVi(b.luc_nop)} · ${b.nguoi_nop || ''}` : `${b.nguoi || ''}`}),
        h('td', {}, sua() ? h('div', {class: 'kho-nav ns-nut'}, nop ? nho(nutGui('Bỏ tích', async () => { await api('POST', `/api/ns/bh/bd/${b.id}`, {da_nop: false}); lai(); }, true))
          : nho(nutGui('✓ Đã nộp lên BHXH', async () => { await api('POST', `/api/ns/bh/bd/${b.id}`, {da_nop: true}); lai(); })),
          !nop || S.me.role === 'chu' ? nho(nutGui('Xoá', async () => { if (!confirm('Xoá biến động này?')) return; await api('POST', `/api/ns/bh/bd/${b.id}`, {xoa: true}); lai(); }, true)) : null) : null)); };
      const xuat = async () => {
        const m = oThang.value, l = bh.bd.filter(b => b.thang === m);
        if (!l.length) return alert('Tháng này không có biến động');
        const esc = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
        const hang = [['STT', 'Mã NV', 'Họ tên', 'Mã số BHXH', 'Loại', 'Tháng', 'Lương đóng cũ', 'Lương đóng mới', 'Lý do', 'Trạng thái']];
        let i = 0;
        for (const b of l) {
          const n = nvId(b.nv_id), d = await luong(b), r = ds.find(x => x.n.id === b.nv_id)?.r || {};
          hang.push([++i, n?.ma || '', n?.ho_ten || '', r.ma_bhxh || '', bh.loai_bd[b.loai], thangVi(b.thang), d.luong_cu || '', d.luong_moi || (b.loai === 'giam' ? '' : r.luong_bh || ''), b.ly_do || '', b.trang_thai === 'da_nop' ? 'Đã nộp' : 'Chưa nộp']);
        }
        const a = h('a', {href: URL.createObjectURL(new Blob(['\ufeff' + hang.map(x => x.map(esc).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'})), download: `bien-dong-bh-${m}.csv`});
        document.body.append(a); a.click(); a.remove();
      };
      const nop = bh.bd.filter(b => b.trang_thai === 'da_nop');
      return [
        card(h('h3', {text: `Chưa báo lên BHXH (${choBd.length})`}), h('p', {class: 'muted', text: 'App tự sinh biến động khi anh sửa Lương đóng BH trong hồ sơ (trống thành có = Báo tăng, đổi số = Điều chỉnh) và khi ghi nghỉ việc (Báo giảm). Báo xong trên phần mềm kê khai thì bấm "Đã nộp lên BHXH".'}),
          choBd.length ? bang(['Nhân sự', 'Loại', 'Tháng', 'Lý do', 'Người tạo', ''], choBd.map(b => dongBd(b, false))) : h('p', {class: 'tag-ok', text: 'Không còn biến động nào chưa báo'})),
        card(h('h3', {text: '⬇ Xuất danh sách cho phần mềm kê khai'}), h('p', {class: 'muted', text: 'File CSV mở bằng Excel, có mã số BHXH, lương đóng cũ và mới. Dùng để nhập vào phần mềm kê khai (VNPT, Viettel, BHXH điện tử).'}),
          h('div', {class: 'kho-nav'}, oThang, nutGui('Xuất file', xuat))),
        sua() ? card(h('h3', {text: 'Thêm biến động tay'}), f) : null,
        nop.length ? card(h('h3', {text: `Đã nộp (${nop.length})`}), bang(['Nhân sự', 'Loại', 'Tháng', 'Lý do', 'Nộp', ''], nop.slice(0, 100).map(b => dongBd(b, true)))) : null];
    };

    // (3) Sổ đóng theo tháng
    const veSo = async () => {
      const oThang = h('input', {type: 'month', value: thangNay});
      const chot = () => chay(oThang.closest('.card') || document.body, async () => {
        const m = oThang.value; if (!m) return;
        if (khongMo) throw new Error('Tài khoản này không mở được lương, nhờ HCNS hoặc chủ chốt sổ');
        const cu = bh.thang.find(t => t.thang === m);
        if (cu && !confirm(`Tháng ${thangVi(m)} đã chốt${cu.da_nop ? ' và đã nộp tiền' : ''}. Chốt lại theo danh sách hiện tại?`)) return;
        const ds2 = co.map(({n, r}) => ({nv_id: n.id, ten: n.ho_ten, ma: n.ma || '', ma_bhxh: r.ma_bhxh || '', luong: +r.luong_bh}));
        const goi = {ds: ds2, cty: tong('cty'), nld: tong('nld')};
        if (cu?.env) { try { const c = await nsMo(cu.env); if (c.c12_tien) Object.assign(goi, {c12_tien: c.c12_tien, c12_nguoi: c.c12_nguoi, c12_ghi: c.c12_ghi}); } catch {} }
        await api('POST', '/api/ns/bh/thang', {thang: m, so_nguoi: ds2.length, env: await nsNiem(goi, g.pub), chot_lai: !!cu});
        lai();
      });
      const the = await Promise.all(bh.thang.map(async t => ({t, d: await nsMo(t.env).catch(() => ({}))})));
      return [
        sua() ? card(h('h3', {text: '📒 Chốt sổ đóng bảo hiểm'}), h('p', {class: 'muted', text: 'Chốt sổ = chụp lại danh sách đang đóng và số tiền tháng đó. Làm trước ngày cuối tháng (hạn nộp tiền BHXH là ngày cuối tháng). Từ ngày 20 bot nhắc nếu chưa chốt hoặc chưa nộp.'}),
          h('div', {class: 'kho-nav'}, oThang, h('button', {type: 'button', class: 'btn small', text: 'Chốt sổ tháng này', onclick: chot}))) : null,
        card(h('h3', {text: 'Các tháng đã chốt'}), the.length ? bang(['Tháng', 'Số người', 'Tổng phải nộp', 'Nộp tiền', 'C12', ''], the.map(({t, d}) => h('tr', {},
          h('td', {}, h('b', {text: thangVi(t.thang)})), h('td', {text: String(t.so_nguoi)}), h('td', {text: d.cty != null ? nsVnd(d.cty + d.nld) : '-'}),
          h('td', {}, h('span', {class: t.da_nop ? 'tag-ok' : 'tag-thieu', text: t.da_nop ? `Đã nộp ${nsNgay(t.ngay_nop)}${t.co_bill ? ' · có bill' : ''}` : 'Chưa nộp'})),
          h('td', {}, h('span', {class: !t.c12 ? 'muted' : t.c12_lech ? 'tag-thieu' : 'tag-ok', text: !t.c12 ? 'Chưa đối chiếu' : t.c12_lech ? 'Lệch' : 'Khớp'})),
          h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Mở', onclick: () => veThang(t, d)}))))) : h('p', {class: 'muted', text: 'Chưa chốt tháng nào'}))];
    };
    const veThang = (t, d) => {
      const f = h('form', {}), anh = [], tep = [], tt = h('div', {class: 'muted'});
      const oBill = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true});
      oBill.addEventListener('change', async () => { tt.textContent = 'Đang đọc...'; await nsDocFile(oBill.files, anh, tep); oBill.value = ''; tt.textContent = `Đã chọn ${anh.length + tep.length} file`; tt.className = 'tag-ok'; });
      const xemBill = async () => { const e = (await api('GET', `/api/ns/bh/thang/${t.thang}/bill`)).env; if (!e) return alert('Chưa có bill');
        const b = await nsMo(e); if (b.anh?.length) nsXemAnh(b.anh, 'Bill nộp BHXH tháng ' + thangVi(t.thang)); for (const x of b.tep || []) window.open(URL.createObjectURL(nsBlobTep(x)), '_blank'); };
      f.append(truong('Ngày nộp tiền', nhap('ngay_nop', {type: 'date', value: t.ngay_nop || homNay()})), truong('Ảnh bill / uỷ nhiệm chi (điền sau cũng được)', h('div', {}, oBill, tt)),
        h('div', {class: 'kho-nav'}, nutGui(t.da_nop ? 'Lưu' : '✓ Đã nộp tiền', () => chay(f, async () => {
          await api('POST', `/api/ns/bh/thang/${t.thang}/cap-nhat`, {da_nop: true, ngay_nop: giaTri(f, 'ngay_nop'), env_bill: anh.length || tep.length ? await nsNiem({anh, ...(tep.length ? {tep} : {})}, g.pub) : undefined}); bhMuc = 'so'; lai(); })),
          t.da_nop ? nutGui('Bỏ tích đã nộp', async () => { await api('POST', `/api/ns/bh/thang/${t.thang}/cap-nhat`, {da_nop: false}); bhMuc = 'so'; lai(); }, true) : null));
      noi.replaceChildren(card(h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ Sổ tháng', onclick: () => { bhMuc = 'so'; lai(); }})),
        h('h2', {text: 'Sổ bảo hiểm tháng ' + thangVi(t.thang)}),
        h('p', {class: 'muted', text: `Chốt lúc ${lucVi(t.luc)} · ${t.nguoi || ''}`}),
        d.ds ? bang(['Nhân sự', 'Mã BHXH', 'Lương đóng', 'Công ty', 'Trừ lương'], d.ds.map(x => h('tr', {}, h('td', {}, h('b', {text: x.ten})), h('td', {text: x.ma_bhxh || '-'}),
          h('td', {text: nsVnd(x.luong)}), h('td', {text: nsVnd(nsTienBh(x.luong, 'cty'))}), h('td', {text: nsVnd(nsTienBh(x.luong, 'nld'))})))) : h('p', {class: 'muted', text: 'Không mở được danh sách'}),
        d.cty != null ? h('p', {}, h('b', {text: `Tổng phải nộp: ${nsVnd(d.cty + d.nld)} (công ty ${nsVnd(d.cty)}, trừ lương ${nsVnd(d.nld)})`})) : null,
        t.co_bill ? h('button', {type: 'button', class: 'btn sec small', text: '🧾 Xem bill đã up', onclick: xemBill}) : null),
        sua() ? card(h('h3', {text: 'Nộp tiền'}), f) : null);
    };

    // (4) Đối chiếu C12
    const veC12 = async () => {
      const the = await Promise.all(bh.thang.map(async t => ({t, d: await nsMo(t.env).catch(() => ({}))})));
      return [card(h('h3', {text: '🔎 Đối chiếu C12 với cơ quan BHXH'}),
        h('p', {class: 'muted', text: 'Đầu mỗi tháng cơ quan BHXH gửi thông báo C12 (số người và số tiền phải đóng). Lấy trên cổng BHXH điện tử hoặc phần mềm kê khai, nhập 2 con số vào đây. App so với sổ đã chốt, lệch thì báo đỏ và bot nhắc tới khi xử lý.'}),
        the.length ? bang(['Tháng', 'Sổ của mình', 'C12 của BHXH', 'Kết quả', ''], the.map(({t, d}) => {
          const tien = h('input', {type: 'number', min: 0, placeholder: 'Số tiền C12', value: d.c12_tien || ''}), nguoi = h('input', {type: 'number', min: 0, placeholder: 'Số người', value: d.c12_nguoi || ''});
          const ghi = h('input', {placeholder: 'Ghi chú (lý do lệch...)', value: d.c12_ghi || ''});
          const tongSo = d.cty != null ? d.cty + d.nld : null;
          return h('tr', {}, h('td', {}, h('b', {text: thangVi(t.thang)})),
            h('td', {text: tongSo != null ? `${t.so_nguoi} người · ${nsVnd(tongSo)}` : '-'}),
            h('td', {}, sua() ? h('div', {}, tien, nguoi, ghi) : h('span', {text: d.c12_tien ? `${d.c12_nguoi} người · ${nsVnd(d.c12_tien)}` : '-'})),
            h('td', {}, h('span', {class: !t.c12 ? 'muted' : t.c12_lech ? 'tag-thieu' : 'tag-ok', text: !t.c12 ? 'Chưa đối chiếu' : t.c12_lech ? `Lệch ${nsVnd(Math.abs((d.c12_tien || 0) - (tongSo || 0)))}${+d.c12_nguoi !== t.so_nguoi ? `, ${d.c12_nguoi} vs ${t.so_nguoi} người` : ''}` : 'Khớp'})),
            h('td', {}, sua() && tongSo != null ? nho(nutGui('Lưu', async () => {
              if (!tien.value || !nguoi.value) return alert('Nhập số tiền và số người theo C12');
              const lech = Math.abs(+tien.value - tongSo) > 1000 || +nguoi.value !== t.so_nguoi;
              await api('POST', `/api/ns/bh/thang/${t.thang}/cap-nhat`, {env: await nsNiem({...d, c12_tien: +tien.value, c12_nguoi: +nguoi.value, c12_ghi: ghi.value.trim()}, g.pub), c12: true, c12_lech: lech});
              bhMuc = 'c12'; lai();
            })) : null));
        })) : h('p', {class: 'muted', text: 'Chưa có tháng nào chốt sổ. Chốt sổ trước ở tab Sổ đóng tháng.'}))];
    };

    // (5) Chế độ ốm đau, thai sản, tai nạn
    const veCd = async () => {
      const the = await Promise.all(bh.cd.map(async c => ({c, d: await nsMo(c.env).catch(() => ({}))})));
      const dong = ({c, d}) => { const n = nvId(c.nv_id); return h('tr', {class: 'kho-dong', onclick: () => veFormCd(c, d)},
        h('td', {}, h('b', {text: n?.ho_ten || '?'}), h('div', {class: 'muted', text: n?.bo_phan || ''})), h('td', {text: bh.loai_cd[c.loai]}),
        h('td', {text: [nsNgay(c.tu), nsNgay(c.den)].filter(Boolean).join(' - ')}), h('td', {text: d.tien_bhxh ? nsVnd(d.tien_bhxh) : '-'}),
        h('td', {}, h('span', {class: c.trang_thai === 'da_tra' ? 'tag-ok' : c.trang_thai === 'bhxh_tra' ? 'tag-thieu' : 'muted', text: bh.tt_cd[c.trang_thai] + (c.co_tep ? ' · 📎' : '')}))); };
      const dang = the.filter(x => x.c.trang_thai !== 'da_tra'), xong = the.filter(x => x.c.trang_thai === 'da_tra');
      return [card(h('h3', {text: '🤒 Chế độ BHXH: ốm đau, thai sản, tai nạn lao động'}),
        h('p', {class: 'muted', text: 'Quy trình: gom giấy (giấy nghỉ hưởng BHXH, giấy ra viện, giấy khai sinh...) → nộp BHXH trong 45 ngày kể từ ngày đi làm lại → BHXH trả tiền về tài khoản công ty → công ty trả cho nhân sự. Bot nhắc khi BHXH đã trả mà chưa trả nhân sự.'}),
        sua() ? h('button', {type: 'button', class: 'btn small', text: '+ Thêm hồ sơ chế độ', onclick: () => veFormCd(null, {})}) : null,
        dang.length ? bang(['Nhân sự', 'Chế độ', 'Thời gian', 'BHXH trả', 'Trạng thái'], dang.map(dong)) : h('p', {class: 'muted', text: 'Không có hồ sơ đang xử lý'})),
        xong.length ? card(h('h3', {text: `Đã xong (${xong.length})`}), bang(['Nhân sự', 'Chế độ', 'Thời gian', 'BHXH trả', 'Trạng thái'], xong.map(dong))) : null];
    };
    const veFormCd = (c, d) => {
      const f = h('form', {}), anh = [], tep = [], tt = h('div', {class: 'muted'});
      const oNv = h('select', {name: 'nv_id', required: true}, h('option', {value: '', text: 'Chọn nhân sự'}), ...dl.nv.map(n => h('option', {value: n.id, text: n.ho_ten}))); if (c) oNv.value = c.nv_id;
      const oLoai = h('select', {name: 'loai'}, ...Object.entries(bh.loai_cd).map(([k, t]) => h('option', {value: k, text: t}))); if (c) oLoai.value = c.loai;
      const oTt = h('select', {name: 'trang_thai'}, ...Object.entries(bh.tt_cd).map(([k, t]) => h('option', {value: k, text: t}))); if (c) oTt.value = c.trang_thai;
      const oTep = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true});
      oTep.addEventListener('change', async () => { tt.textContent = 'Đang đọc...'; await nsDocFile(oTep.files, anh, tep); oTep.value = ''; tt.textContent = `Đã chọn ${anh.length + tep.length} file (lưu sẽ thay bộ cũ)`; tt.className = 'tag-ok'; });
      const xemTep = async () => { const e = (await api('GET', `/api/ns/bh/cd/${c.id}/tep`)).env; if (!e) return; const b = await nsMo(e);
        if (b.anh?.length) nsXemAnh(b.anh, bh.loai_cd[c.loai]); for (const x of b.tep || []) window.open(URL.createObjectURL(nsBlobTep(x)), '_blank'); };
      f.append(truong('Nhân sự *', oNv), truong('Chế độ', oLoai), truong('Nghỉ từ ngày', nhap('tu', {type: 'date', value: c?.tu || ''})), truong('Đến ngày', nhap('den', {type: 'date', value: c?.den || ''})),
        truong('Trạng thái', oTt), truong('Số tiền BHXH trả', nhap('tien_bhxh', {type: 'number', min: 0, value: d.tien_bhxh || ''})),
        truong('Ngày đã trả nhân sự', nhap('ngay_tra', {type: 'date', value: d.ngay_tra || ''})), truong('Ghi chú', h('textarea', {name: 'ghi_chu', rows: 2, text: d.ghi_chu || ''})),
        truong('Giấy tờ (giấy nghỉ hưởng BHXH, ra viện, khai sinh...)', h('div', {}, oTep, tt, c?.co_tep ? h('button', {type: 'button', class: 'btn sec small', text: '📎 Xem giấy đã up', onclick: xemTep}) : null)),
        sua() ? h('div', {class: 'kho-nav'}, nutGui('Lưu', () => chay(f, async () => { if (!f.reportValidity()) return;
          const nd = {tien_bhxh: +giaTri(f, 'tien_bhxh') || 0, ngay_tra: giaTri(f, 'ngay_tra'), ghi_chu: giaTri(f, 'ghi_chu')};
          await api('POST', '/api/ns/bh/cd', {id: c?.id, nv_id: +giaTri(f, 'nv_id'), loai: giaTri(f, 'loai'), tu: giaTri(f, 'tu'), den: giaTri(f, 'den'), trang_thai: giaTri(f, 'trang_thai'),
            env: await nsNiem(nd, g.pub), env_tep: anh.length || tep.length ? await nsNiem({anh, ...(tep.length ? {tep} : {})}, g.pub) : undefined});
          bhMuc = 'cd'; lai(); })),
          c ? nutGui('Xoá', async () => { if (!confirm('Xoá hồ sơ chế độ này?')) return; await api('POST', `/api/ns/bh/cd/${c.id}/xoa`); bhMuc = 'cd'; lai(); }, true) : null) : null);
      noi.replaceChildren(card(h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ Chế độ', onclick: () => { bhMuc = 'cd'; lai(); }})),
        h('h2', {text: c ? 'Hồ sơ chế độ' : 'Thêm hồ sơ chế độ'}), f));
    };

    // (6) Thẻ BHYT
    const veThe = () => {
      const the = dl.giay.filter(x => x.loai === 'Thẻ BHYT');
      return [card(h('h3', {text: '💳 Thẻ BHYT'}), h('p', {class: 'muted', text: 'Up ảnh thẻ (hoặc ảnh VssID) vào hồ sơ, ghi nơi khám chữa bệnh ban đầu ở ô Số hiệu / Ghi chú, ngày hết hạn ở ô Hết hạn. Thẻ sắp hết hạn sẽ hiện ở tab Hạn giấy tờ và bot nhắc như các giấy khác.'}),
        thieuThe.length ? h('div', {}, h('p', {class: 'tag-thieu', text: `Đang đóng mà chưa có thẻ (${thieuThe.length}):`}),
          h('div', {class: 'kho-nav'}, ...thieuThe.map(({n}) => h('button', {type: 'button', class: 'btn sec small', text: (sua() ? '⬆ ' : '') + n.ho_ten, onclick: () => sua() ? veGiay(n, null, 'Thẻ BHYT') : veChiTiet(n)})))) : h('p', {class: 'tag-ok', text: 'Ai đang đóng cũng đã có thẻ'})),
        the.length ? card(h('h3', {text: `Đã có thẻ (${the.length})`}), bang(['Nhân sự', 'Hết hạn', ''], the.map(x => { const n = nvId(x.nv_id); return h('tr', {},
          h('td', {}, h('b', {text: n?.ho_ten || '?'})), h('td', {}, nsHan(x.het_han, dl.hom_nay)), h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Mở hồ sơ', onclick: () => veChiTiet(n)}))); }))) : null];
    };

    const than = await ({tong: veTong, bd: veBd, so: veSo, c12: veC12, cd: veCd, the: veThe})[bhMuc]();
    return [card(menu), canhBao, ...[than].flat()];
  }

  // Tự sinh biến động bảo hiểm khi lương đóng BH đổi hoặc nghỉ việc
  async function nsBdTuSinh(nvId, cu, moi, thang, lyDo) {
    cu = +cu || 0; moi = +moi || 0;
    const loai = !cu && moi ? 'tang' : cu && !moi ? 'giam' : cu !== moi ? 'dieu_chinh' : '';
    if (!loai) return;
    try { await api('POST', '/api/ns/bh/bd', {nv_id: nvId, loai, thang, ly_do: lyDo, env: await nsNiem({luong_cu: cu || '', luong_moi: moi || ''}, g.pub)}); }
    catch (e) { alert('Đã lưu hồ sơ nhưng chưa ghi được biến động bảo hiểm: ' + e.message); }
  }

  // ----- Xin gia hạn giấy thiếu / hết hạn: chọn 1-7 ngày, quản lý duyệt -----
  function nutHen(nv, loai) {
    const xin = (dl.hen_xin || []).find(x => x.nv_id === nv.id && x.loai === loai && x.trang_thai === 'cho');
    const hen = (dl.hen || []).find(x => x.nv_id === nv.id && x.loai === loai);
    const o = h('span', {class: 'kho-nav hen-o', onclick: e => e.stopPropagation()});
    if (xin) { o.append(h('span', {class: 'tag-thieu', text: `⏳ Chờ duyệt gia hạn ${xin.ngay} ngày`})); return o; }
    if (hen) o.append(h('span', {class: hen.han >= dl.hom_nay ? 'tag-ok' : 'tag-thieu', text: hen.han >= dl.hom_nay ? `Hẹn đến ${nsNgay(hen.han)}${hen.so_lan > 1 ? ' (lần ' + hen.so_lan + ')' : ''}` : `Quá hẹn ${nsNgay(hen.han)}`}));
    if (!sua()) return o;
    const s = h('select', {class: 'hen-chon'}, ...[1, 2, 3, 4, 5, 6, 7].map(n => h('option', {value: n, text: n + ' ngày'}))); s.value = '3';
    o.append(s, h('button', {type: 'button', class: 'btn sec small', text: 'Xin gia hạn', onclick: async () => {
      const ly = prompt(`Lý do xin gia hạn ${s.value} ngày cho ${loai} của ${nv.ho_ten}:`); if (ly == null) return;
      try { await api('POST', '/api/ns/hen', {nv_id: nv.id, loai, ngay: +s.value, ly_do: ly}); dl = await api('GET', '/api/ns'); mo(false); alert('Đã gửi, bot báo nhóm HCNS và quản lý để duyệt.'); }
      catch (e) { alert(e.message); }
    }}));
    return o;
  }
  // thẻ đơn gia hạn: quản lý/chủ duyệt, HCNS xem trạng thái
  function theHen() {
    const ds = dl.hen_xin || []; if (!ds.length) return null;
    const cho = ds.filter(x => x.trang_thai === 'cho');
    const xuLy = async (x, dong) => {
      let ly = null; if (!dong) { ly = prompt('Lý do không duyệt:'); if (ly == null) return; }
      try { await api('POST', `/api/ns/hen/${x.id}/duyet`, {dong, ly_do: ly}); dl = await api('GET', '/api/ns'); veNav(); mo(false); } catch (e) { alert(e.message); }
    };
    const TT = {cho: ['tag-thieu', 'Chờ duyệt'], duyet: ['tag-ok', 'Đã duyệt'], tu_choi: ['muted', 'Không duyệt']};
    return card(h('h3', {text: `⏳ Đơn xin gia hạn giấy tờ${cho.length ? ` (${cho.length} chờ duyệt)` : ''}`}),
      h('p', {class: 'muted', text: dl.duyet_hen ? 'HCNS xin thêm 1-7 ngày cho giấy còn thiếu / hết hạn. Duyệt thì bot ngừng nhắc tới hết ngày hẹn; quá hẹn chưa có giấy thì nhắc lại và tính lỗi HCNS.' : 'Đơn gia hạn chờ quản lý duyệt. Duyệt rồi bot ngừng nhắc tới hết ngày hẹn.'}),
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Ngày xin', 'Nhân sự', 'Giấy tờ', 'Xin thêm', 'Lý do', 'Người xin', 'Trạng thái', ''].map(t => h('th', {text: t})))),
        h('tbody', {}, ...ds.map(x => h('tr', {},
          h('td', {text: gio(x.luc)}), h('td', {}, h('b', {text: x.ho_ten}), h('div', {class: 'muted', text: x.bo_phan || ''})), h('td', {text: x.loai}),
          h('td', {class: 'so', text: x.ngay + ' ngày'}), h('td', {text: x.ly_do || ''}), h('td', {text: x.nguoi || ''}),
          h('td', {}, h('span', {class: TT[x.trang_thai][0], text: TT[x.trang_thai][1]}), x.duyet_nguoi ? h('div', {class: 'muted', text: x.duyet_nguoi + (x.ly_do_tc ? ': ' + x.ly_do_tc : '')}) : null),
          h('td', {}, dl.duyet_hen && x.trang_thai === 'cho' ? h('div', {class: 'kho-nav'},
            h('button', {type: 'button', class: 'btn small', text: 'Duyệt', onclick: () => xuLy(x, true)}),
            h('button', {type: 'button', class: 'btn sec small', text: 'Không', onclick: () => xuLy(x, false)})) : null)))))));
  }

  // ----- Bộ hồ sơ theo luật: tích đã có / còn thiếu, bấm Up là mở form đúng loại -----
  function nsBoHoSo(nv, giay) {
    const nghi = nv.trang_thai === 'nghi', ds = (nghi ? dl.ho_so_nghi : dl.ho_so?.[nv.bo_phan]) || []; if (!ds.length) return null;
    const dem = l => giay.filter(x => x.loai === l).length;
    const luat = ds.filter(x => x.muc === 'luat'), du = luat.filter(x => dem(x.loai)).length;
    const dong = x => { const n = dem(x.loai); return h('tr', {},
      h('td', {}, h('span', {class: n ? 'tag-ok' : x.muc === 'luat' ? 'tag-thieu' : 'muted', text: n ? '✓' : x.muc === 'luat' ? '✗' : '○'})),
      h('td', {}, h('b', {text: x.loai}), h('div', {class: 'muted', text: x.ly})),
      h('td', {}, h('span', {class: x.muc === 'luat' ? 'tag-thieu' : 'muted', text: x.muc === 'luat' ? 'Bắt buộc' : 'Nên có'})),
      h('td', {}, n ? h('span', {class: 'muted', text: n > 1 ? n + ' bản' : 'Đã có'}) : h('div', {class: 'kho-nav'}, sua() ? h('button', {type: 'button', class: 'btn small', text: '⬆ Up', onclick: () => veGiay(nv, null, x.loai)}) : null, !nghi && x.muc === 'luat' ? nutHen(nv, x.loai) : null))); };
    return card(h('h3', {text: `✅ ${nghi ? 'Giấy tờ nghỉ việc' : 'Bộ hồ sơ theo luật'} (${du}/${luat.length} bắt buộc)`}),
      h('p', {class: 'muted', text: 'Bắt buộc: thiếu là sai luật lao động / hành nghề. Nên có: giữ cho đủ hồ sơ. File Lark đã đổi đúng loại cũng được tính là có.'}),
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['', 'Giấy tờ', 'Mức', ''].map(t => h('th', {text: t})))),
        h('tbody', {}, ...ds.filter(x => x.muc === 'luat').map(dong), ...ds.filter(x => x.muc !== 'luat').map(dong)))));
  }

  // ----- Thêm / sửa giấy tờ -----
  async function veGiay(nv, x, loaiSan) {
    if (x?.tep) {  // file hồ sơ: chỉ đổi tên hiển thị + loại
      const f = h('form', {}), oLoai = chon('loai', dl.loai_giay, {required: true}); oLoai.value = x.loai;
      f.append(truong('Tên file', nhap('nhan', {value: x.nhan || '', placeholder: 'vd: Cơ chế lương thưởng, Cam kết bảo mật...'})), truong('Loại giấy', oLoai),
        h('div', {class: 'kho-nav'}, nutGui('Lưu', () => chay(f, async () => {
          await api('POST', `/api/ns/giay/${x.id}/loai`, {loai: giaTri(f, 'loai'), nhan: giaTri(f, 'nhan')});
          dl = await api('GET', '/api/ns'); veNav(); veChiTiet(dl.nv.find(n => n.id === nv.id));
        })), h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => veChiTiet(nv)})));
      noi.replaceChildren(card(nutLai(nv), h('h2', {text: 'Sửa file hồ sơ - ' + nv.ho_ten}), f)); return;
    }
    const cu = x?.co_anh || x ? await (async () => { try { return await nsMo((await api('GET', `/api/ns/giay/${x.id}`)).env); } catch { return {}; } })() : {};
    const f = h('form', {}), oLoai = chon('loai', dl.loai_giay, {required: true}); if (x) oLoai.value = x.loai; else if (loaiSan) oLoai.value = loaiSan;
    const oAnh = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true}), xem = h('div', {class: 'kho-nav'});
    let anh = [...(cu.anh || [])], tep = [...(cu.tep || [])];
    const veAnh = () => xem.replaceChildren(...anh.map((src, i) => h('span', {}, h('img', {src, class: 'vt-anh to', alt: '', onclick: () => nsXemAnh(anh, 'Ảnh giấy tờ')}),
      h('button', {type: 'button', class: 'btn sec small', text: '✕', onclick: () => { anh.splice(i, 1); veAnh(); }}))),
      ...tep.map((t, i) => h('span', {class: 'tag-ok'}, '📄 ' + t.ten + ' ', h('button', {type: 'button', class: 'btn sec small', text: '✕', onclick: () => { tep.splice(i, 1); veAnh(); }}))));
    oAnh.addEventListener('change', async () => { await nsDocFile(oAnh.files, anh, tep); oAnh.value = ''; veAnh(); });
    veAnh();
    f.append(truong('Loại giấy *', oLoai), truong('Số hiệu', nhap('so_hieu', {value: cu.so_hieu || ''})),
      truong('Ngày cấp / ký', nhap('ngay_cap', {type: 'date', value: x?.ngay_cap || ''})),
      truong('Ngày hết hạn', nhap('het_han', {type: 'date', value: x?.het_han || ''}), 'Để trống nếu không thời hạn. Có hạn thì bot nhắc trước 30, 15, 7, 3, 1 ngày.'),
      truong('Ảnh hoặc file PDF (chụp rõ, được nhiều file)', oAnh), xem,
      truong('Ghi chú', h('textarea', {name: 'ghi_chu', rows: 2, text: cu.ghi_chu || ''})),
      h('div', {class: 'kho-nav'},
        nutGui('Lưu giấy tờ', () => chay(f, async () => {
          if (!f.reportValidity()) return;
          const nd = {so_hieu: giaTri(f, 'so_hieu'), ghi_chu: giaTri(f, 'ghi_chu'), anh, ...(tep.length ? {tep} : {})};
          await api('POST', '/api/ns/giay', {id: x?.id, nv_id: nv.id, loai: giaTri(f, 'loai'), ngay_cap: giaTri(f, 'ngay_cap'), het_han: giaTri(f, 'het_han'), co_anh: anh.length > 0 || tep.length > 0, env: await nsNiem(nd, g.pub)});
          dl = await api('GET', '/api/ns'); veNav(); veChiTiet(dl.nv.find(n => n.id === nv.id));
        })),
        h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => veChiTiet(nv)})));
    noi.replaceChildren(card(nutLai(nv), h('h2', {text: (x ? 'Sửa ' : 'Thêm giấy tờ cho ') + (x ? x.loai + ' - ' : '') + nv.ho_ten}), f));
    if (loaiSan) oAnh.focus();
  }

  // ----- Ghi nghỉ việc -----
  function veGhiNghi(nv) {
    const f = h('form', {}), da = new Set(dl.giay.filter(x => x.nv_id === nv.id).map(x => x.loai));
    const up = (dl.ho_so_nghi || []).map(x => {
      const o = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true}), tt = h('div', {class: 'muted'}), r = {x, o, anh: [], tep: []};
      o.addEventListener('change', async () => { tt.textContent = 'Đang đọc file...'; await nsDocFile(o.files, r.anh, r.tep); o.value = '';
        tt.textContent = `Đã chọn ${r.anh.length + r.tep.length} file`; tt.className = 'tag-ok'; });
      r.dong = h('tr', {},
        h('td', {}, h('b', {text: x.loai}), h('div', {class: 'muted', text: x.ly})),
        h('td', {}, h('span', {class: x.muc === 'luat' ? 'tag-thieu' : 'muted', text: x.muc === 'luat' ? 'Bắt buộc' : 'Nên có'})),
        h('td', {}, da.has(x.loai) ? h('span', {class: 'tag-ok', text: '✓ Đã có'}) : h('div', {}, o, tt)));
      return r;
    });
    f.append(truong('Nghỉ từ ngày *', nhap('ngay_nghi', {type: 'date', value: homNay(), required: true})),
      truong('Lý do', nhap('ly_do', {placeholder: 'vd: xin nghỉ, hết hợp đồng, công ty cho nghỉ...'})),
      h('h3', {text: '📄 Giấy tờ khi nghỉ việc (theo Bộ luật Lao động)'}),
      h('p', {class: 'muted', text: 'Có sẵn thì up luôn ở đây (ảnh chụp hoặc PDF). Chưa có thì cứ ghi nghỉ, up sau trong hồ sơ người này.'}),
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Giấy tờ', 'Mức', 'Up file'].map(t => h('th', {text: t})))),
        h('tbody', {}, ...up.map(r => r.dong)))),
      h('p', {class: 'tag-thieu', text: '⏰ Trong 14 ngày làm việc kể từ ngày nghỉ: trả đủ lương, thưởng, trợ cấp thôi việc (nếu có), xác nhận thời gian đóng BHXH, trả lại giấy tờ gốc.'}),
      h('p', {class: 'muted', text: 'Bot sẽ báo anh và nhóm HCNS danh sách việc cần làm. Tài khoản app và link bàn giao của người này khoá ở tab Nhân sự / Bàn giao.'}),
      h('div', {class: 'kho-nav'}, nutGui('Ghi nghỉ việc', () => chay(f, async () => {
        if (!f.reportValidity()) return;
        await api('POST', `/api/ns/nv/${nv.id}/nghi`, {ngay_nghi: giaTri(f, 'ngay_nghi'), ly_do: giaTri(f, 'ly_do')});
        const rr = await nsMo(nv.env).catch(() => ({}));
        if (+rr.luong_bh > 0) await nsBdTuSinh(nv.id, rr.luong_bh, 0, giaTri(f, 'ngay_nghi').slice(0, 7), 'Nghỉ việc' + (giaTri(f, 'ly_do') ? ': ' + giaTri(f, 'ly_do') : ''));
        for (const r of up.filter(r => r.anh.length || r.tep.length)) {
          const nd = {so_hieu: '', ghi_chu: '', anh: r.anh, ...(r.tep.length ? {tep: r.tep} : {})};
          await api('POST', '/api/ns/giay', {nv_id: nv.id, loai: r.x.loai, ngay_cap: giaTri(f, 'ngay_nghi'), het_han: '', co_anh: true, env: await nsNiem(nd, g.pub)});
        }
        tab = 'nghi'; mo();
      })), h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => veChiTiet(nv)})));
    noi.replaceChildren(card(nutLai(nv), h('h2', {text: 'Ghi nghỉ việc: ' + nv.ho_ten}), f));
  }

  // ----- Hạn giấy tờ -----
  function veHan() {
    const lam = dl.nv.filter(n => n.trang_thai !== 'nghi'), idLam = new Set(lam.map(n => n.id));
    // giấy mới nhất mỗi người mỗi loại
    const moi = new Map();
    for (const x of dl.giay.filter(x => idLam.has(x.nv_id))) { const k = x.nv_id + '|' + x.loai, o = moi.get(k); if (!o || !x.het_han || (o.het_han && x.het_han > o.het_han)) moi.set(k, x); }
    const ds = [...moi.values()].filter(x => x.het_han).map(x => ({...x, c: nsCach(x.het_han, dl.hom_nay)})).sort((a, b) => a.c - b.c);
    const nhomH = [['Đã hết hạn', ds.filter(x => x.c < 0)], ['Hết hạn trong 30 ngày', ds.filter(x => x.c >= 0 && x.c <= 30)], ['Hết hạn trong 31 - 90 ngày', ds.filter(x => x.c > 30 && x.c <= 90)]];
    const thieu = lam.map(n => { const co = new Set(dl.giay.filter(x => x.nv_id === n.id).map(x => x.loai)); return {n, t: (dl.giay_can[n.bo_phan] || []).filter(l => !co.has(l))}; }).filter(x => x.t.length);
    const bang = (cot, dong) => h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...cot.map(t => h('th', {text: t})))), h('tbody', {}, ...dong)));
    const moNv = id => () => veChiTiet(dl.nv.find(n => n.id === id));
    return [
      ...[theHen()].filter(Boolean),
      ...nhomH.map(([t, l]) => card(h('h3', {text: `${t} (${l.length})`}), l.length ? bang(['Nhân sự', 'Bộ phận', 'Giấy tờ', 'Hết hạn'], l.map(x => {
        const n = dl.nv.find(v => v.id === x.nv_id);
        return h('tr', {class: 'kho-dong', onclick: moNv(x.nv_id)}, h('td', {}, h('b', {text: n.ho_ten})), h('td', {text: n.bo_phan || ''}), h('td', {text: x.loai}), h('td', {}, nsHan(x.het_han, dl.hom_nay), x.c < 0 ? nutHen(n, x.loai) : null));
      })) : h('p', {class: 'muted', text: 'Không có'}))),
      card(h('h3', {text: `Thiếu giấy tờ bắt buộc (${thieu.length} người)`}), h('p', {class: 'muted', text: 'Ai cũng cần HĐLĐ, CCCD, Khám sức khoẻ; Bác sĩ và Điều dưỡng cần thêm Chứng chỉ hành nghề.'}),
        thieu.length ? bang(['Nhân sự', 'Bộ phận', 'Còn thiếu'], thieu.map(({n, t}) => h('tr', {class: 'kho-dong', onclick: moNv(n.id)}, h('td', {}, h('b', {text: n.ho_ten})), h('td', {text: n.bo_phan || ''}), h('td', {}, ...t.map(l => h('div', {class: 'kho-nav'}, h('span', {class: 'tag-thieu', text: l}), nutHen(n, l))))))) : h('p', {class: 'tag-ok', text: 'Mọi người đủ giấy tờ bắt buộc'}))];
  }

  // ----- Nghỉ phép -----
  function vePhep() {
    const oThang = h('input', {type: 'month', value: homNay().slice(0, 7)}), than = h('tbody', {}), tong = h('div', {});
    const loc = () => {
      const m = oThang.value, ds = dl.phep.filter(p => !m || (p.np_tu || '').slice(0, 7) === m || (p.np_den || '').slice(0, 7) === m);
      than.replaceChildren(...ds.map(p => h('tr', {}, h('td', {}, h('b', {text: p.nguoi || ''}), h('div', {class: 'muted', text: p.phong_ten || ''})),
        h('td', {text: p.np_tu ? `${ngayNgan(p.np_tu)} - ${ngayNgan(p.np_den)}` : ''}), h('td', {text: p.so_ngay ? String(p.so_ngay) : ''}), h('td', {text: p.np_loai || ''}),
        h('td', {text: p.tieu_de || ''}), h('td', {}, h('span', {class: p.trang_thai === 'da_duyet' ? 'tag-ok' : p.trang_thai === 'cho_duyet' ? 'muted' : 'tag-thieu', text: p.tt_ten + (p.duyet_nguoi ? ' · ' + p.duyet_nguoi : '')})))));
      if (!ds.length) than.append(h('tr', {}, h('td', {colspan: 6, class: 'muted', text: 'Không có đơn nghỉ phép trong tháng này'})));
      const theo = {};
      for (const p of ds.filter(p => p.trang_thai === 'da_duyet')) theo[p.nguoi] = (theo[p.nguoi] || 0) + (p.so_ngay || 0);
      const k = Object.entries(theo).sort((a, b) => b[1] - a[1]);
      tong.replaceChildren(k.length ? h('p', {}, h('b', {text: 'Đã duyệt trong tháng: '}), k.map(([n, s]) => `${n} ${s} ngày`).join(' · ')) : '');
    };
    oThang.addEventListener('change', loc); loc();
    return card(h('p', {class: 'muted', text: 'Nhân sự gửi đơn ở tab Đề xuất trong form bàn giao của mình (chọn 🌴 Nghỉ phép). Quản lý duyệt ở mục Đề xuất; duyệt xong bot báo nhóm HCNS.'}),
      h('div', {class: 'kho-nav'}, h('label', {text: 'Tháng '}), oThang), tong,
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Người xin', 'Ngày nghỉ', 'Số ngày', 'Loại', 'Lý do', 'Trạng thái'].map(t => h('th', {text: t})))), than)));
  }

  // ----- Nghỉ việc -----
  function veNghi() {
    const ds = dl.nv.filter(n => n.trang_thai === 'nghi').sort((a, b) => (b.ngay_nghi || '').localeCompare(a.ngay_nghi || ''));
    if (!ds.length) return card(h('p', {class: 'muted', text: 'Chưa có ai nghỉ việc. Muốn ghi nghỉ: mở hồ sơ nhân sự, bấm "Ghi nghỉ việc".'}));
    return ds.map(n => {
      const v = n.viec_nghi || {}, xong = dl.viec_nghi.filter(x => v[x.k]).length;
      return card(h('h3', {text: `${n.ho_ten} (${n.bo_phan || ''}) · nghỉ từ ${nsNgay(n.ngay_nghi)}`}),
        h('p', {class: xong === dl.viec_nghi.length ? 'tag-ok' : 'tag-thieu', text: `Đã xong ${xong}/${dl.viec_nghi.length} việc`}),
        (() => { const co = new Set(dl.giay.filter(x => x.nv_id === n.id).map(x => x.loai)), bb = (dl.ho_so_nghi || []).filter(x => x.muc === 'luat'), thieuG = bb.filter(x => !co.has(x.loai));
          return h('div', {class: 'kho-nav'}, h('span', {class: thieuG.length ? 'tag-thieu' : 'tag-ok', text: thieuG.length ? 'Thiếu giấy: ' + thieuG.map(x => x.loai).join(', ') : '✓ Đủ giấy tờ bắt buộc'}),
            h('button', {type: 'button', class: 'btn sec small', text: 'Mở hồ sơ / up giấy', onclick: () => veChiTiet(n)})); })(),
        ...dl.viec_nghi.map(x => {
          const o = h('input', {type: 'checkbox', checked: v[x.k] ? true : null, disabled: sua() ? null : true});
          o.addEventListener('change', async () => {
            try { await api('POST', `/api/ns/nv/${n.id}/viec-nghi`, {k: x.k, xong: o.checked}); dl = await api('GET', '/api/ns'); veNav(); mo(false); }
            catch (e) { alert(e.message); o.checked = !o.checked; }
          });
          return h('label', {class: 'dong-tich'}, o, ' ', x.t, v[x.k] ? h('span', {class: 'muted', text: ` (${v[x.k].ai})`}) : '');
        }));
    });
  }

  // ----- Cài đặt bot (chủ) -----
  function veCai() {
    const o = h('select', {}, h('option', {value: '', text: '-- không báo nhóm --'}), (dl.nhom_ds || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom || null})));
    return card(h('h3', {text: 'Nhóm Telegram nhận tin HCNS'}),
      h('p', {class: 'muted', text: 'Bot báo nhóm này: giấy tờ sắp hết hạn (mỗi sáng sau 8h, theo mốc 30/15/7/3/1 ngày), đơn nghỉ phép đã duyệt, nhân sự nghỉ việc. Anh vẫn nhận tin riêng. Nhóm chưa có trong danh sách thì thêm bot vào nhóm và nhắn 1 tin trong nhóm.'}),
      o, h('div', {class: 'kho-nav'},
        nutGui('Lưu', async () => { await api('POST', '/api/ns/nhom', {id: o.value}); dl.nhom = o.value; alert('Đã lưu'); }),
        nutGui('Gửi thử nhắc hạn ngay', async () => { const r = await api('POST', '/api/ns/nhac-thu'); alert(r.tin ? 'Đã gửi:\n\n' + r.tin : 'Hôm nay không có giấy tờ nào chạm mốc nhắc.'); }, true)));
  }

  mo();
  return [card(h('h2', {text: 'Nhân sự'}), h('p', {class: 'sub', text: 'Hồ sơ nhân sự, giấy tờ và hạn, nghỉ phép, thủ tục nghỉ việc. Thông tin riêng (CCCD, SĐT, STK, lương, ảnh giấy tờ) được mã hoá, máy chủ không đọc được.'}), nav), noi];
}

// ---------- Hành chính: công văn, tài sản, giấy phép, hợp đồng / chi phí định kỳ, mượn con dấu ----------
const HC_NHOM_TS = ['Thiết bị y tế', 'Máy tính, máy in', 'Điện, điều hoà', 'Camera, mạng', 'Nội thất', 'Xe', 'Khác'];
const HC_CHU_KY = [[0, 'Không lặp'], [7, 'Hằng tuần'], [30, 'Hằng tháng'], [90, 'Hằng quý'], [180, '6 tháng'], [365, 'Hằng năm']];
// [khoá, nhãn, kiểu, tuỳ chọn]; tieu_de / han / het_han / chu_ky / trang_thai là cột riêng, còn lại vào data
const HC_TRUONG = {
  cv: [['chieu', 'Chiều', 'chon', [['den', 'Công văn đến'], ['di', 'Công văn đi']]], ['tieu_de', 'Trích yếu *'], ['so', 'Số hiệu'], ['ngay', 'Ngày văn bản', 'date'],
    ['noi', 'Nơi gửi / nơi nhận'], ['nguoi_xu_ly', 'Người xử lý'], ['han', 'Hạn xử lý', 'date'], ['trang_thai', 'Trạng thái', 'tt'], ['ghi_chu', 'Ghi chú', 'dai']],
  ts: [['tieu_de', 'Tên tài sản, thiết bị *'], ['ma', 'Mã tài sản'], ['nhom', 'Nhóm', 'chon', HC_NHOM_TS.map(x => [x, x])], ['vi_tri', 'Vị trí đặt (phòng)'], ['nguoi_giu', 'Người phụ trách'],
    ['ngay_mua', 'Ngày mua', 'date'], ['gia', 'Giá mua (đ)', 'number'], ['serial', 'Số serial / model'], ['ncc', 'Nhà cung cấp, số bảo hành'], ['het_han', 'Hết bảo hành', 'date'],
    ['han', 'Bảo trì lần tới', 'date'], ['chu_ky', 'Chu kỳ bảo trì', 'ck'], ['trang_thai', 'Tình trạng', 'tt'], ['ghi_chu', 'Ghi chú', 'dai']],
  gp: [['tieu_de', 'Tên giấy phép / chứng nhận *'], ['so', 'Số giấy'], ['co_quan', 'Cơ quan cấp'], ['ngay_cap', 'Ngày cấp', 'date'], ['han', 'Hết hạn', 'date'],
    ['trang_thai', 'Trạng thái', 'tt'], ['ghi_chu', 'Ghi chú (điều kiện gia hạn, hồ sơ cần chuẩn bị...)', 'dai']],
  hd: [['tieu_de', 'Tên hợp đồng / khoản chi *'], ['doi_tac', 'Đối tác'], ['so', 'Số hợp đồng'], ['lien_he', 'Người liên hệ'], ['gia_tri', 'Số tiền mỗi kỳ (đ)', 'number'],
    ['ngay_ky', 'Ngày ký', 'date'], ['het_han', 'Hết hạn hợp đồng', 'date'], ['han', 'Thanh toán lần tới', 'date'], ['chu_ky', 'Kỳ thanh toán', 'ck'], ['trang_thai', 'Trạng thái', 'tt'], ['ghi_chu', 'Ghi chú', 'dai']],
  muon: [['tieu_de', 'Mượn cái gì *', 'goi', ['Con dấu tròn', 'Dấu chức danh', 'Dấu tên', 'Giấy phép hoạt động bản gốc', 'Hồ sơ pháp lý', 'Hợp đồng gốc']], ['nguoi_muon', 'Người mượn'],
    ['muc_dich', 'Mục đích (đóng dấu giấy gì)'], ['ngay_muon', 'Ngày mượn', 'date'], ['han', 'Hẹn trả', 'date'], ['trang_thai', 'Trạng thái', 'tt'], ['ghi_chu', 'Ghi chú', 'dai']]};
const HC_NUT_XONG = {cv: 'Đã xử lý', ts: 'Đã bảo trì', gp: null, hd: 'Đã thanh toán kỳ này', muon: 'Đã trả'};
const HC_COT = {
  cv: [['Trích yếu', m => [m.tieu_de, [m.data.chieu === 'di' ? 'Đi' : 'Đến', m.data.so, m.data.noi].filter(Boolean).join(' · ')]], ['Ngày', m => nsNgay(m.data.ngay)], ['Người xử lý', m => m.data.nguoi_xu_ly || '']],
  ts: [['Tài sản', m => [m.tieu_de, [m.data.ma, m.data.nhom].filter(Boolean).join(' · ')]], ['Vị trí', m => m.data.vi_tri || ''], ['Phụ trách', m => m.data.nguoi_giu || '']],
  gp: [['Giấy phép', m => [m.tieu_de, [m.data.so, m.data.co_quan].filter(Boolean).join(' · ')]]],
  hd: [['Hợp đồng / khoản chi', m => [m.tieu_de, m.data.doi_tac || '']], ['Mỗi kỳ', m => m.data.gia_tri ? nsVnd(m.data.gia_tri) : '']],
  muon: [['Vật mượn', m => [m.tieu_de, m.data.muc_dich || '']], ['Người mượn', m => m.data.nguoi_muon || ''], ['Ngày mượn', m => nsNgay(m.data.ngay_muon)]]};

// Thông báo tổng (chủ 28/12): HCNS / quản lý / chủ soạn ở đây, bot đăng lên nhóm THÔNG BÁO TỔNG
function manThongBao() {
  const o = h('textarea', {rows: 8, maxlength: 3500, placeholder: 'Nội dung thông báo gửi toàn công ty...'});
  const ghim = h('input', {type: 'checkbox'}), kq = h('div', {}), ds = h('div', {});
  const oTep = h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,video/*'});
  const doc64 = f => new Promise((ok, loiF) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => loiF(new Error('Không đọc được tệp ' + f.name)); r.readAsDataURL(f); });
  const tg = x => new Date(x).toLocaleString('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
  const nap = () => api('GET', '/api/thong-bao-tong').then(r => ds.replaceChildren(...(r.ds.length ? r.ds.map(x => h('div', {class: 'card'},
    h('div', {class: 'hint', text: `${tg(x.luc)} · ${x.nguoi}${x.ghim ? ' · đã ghim' : ''}${x.tep_msgs ? ' · ' + JSON.parse(x.tep_msgs).length + ' tệp kèm' : ''}`}), h('div', {style: 'white-space:pre-wrap;margin:6px 0', text: x.text}),
    h('button', {type: 'button', class: 'btn sec', text: 'Thu hồi tin', onclick: async e => { if (!confirm('Xoá thông báo này khỏi nhóm?')) return; e.target.disabled = true;
      try { await api('POST', `/api/thong-bao-tong/${x.id}/xoa`); nap(); } catch (z) { e.target.disabled = false; alert(z.message); } }}))) : [h('p', {class: 'hint', text: 'Chưa gửi thông báo nào.'})]))).catch(e => ds.replaceChildren(loi(e.message)));
  const gui = h('button', {type: 'button', class: 'btn', text: 'Gửi lên nhóm THÔNG BÁO TỔNG', onclick: async () => {
    if (o.value.trim().length < 3) return kq.replaceChildren(loi('Nhập nội dung thông báo'));
    if (!confirm('Bot sẽ đăng thông báo này lên nhóm THÔNG BÁO TỔNG. Gửi?')) return;
    gui.disabled = true; kq.replaceChildren();
    try {
      const fs = [...oTep.files];
      if (fs.length > 10) throw new Error('Tối đa 10 tệp mỗi thông báo');
      if (fs.some(f => f.size > 20e6)) throw new Error('Mỗi tệp tối đa 20 MB');
      const tep = []; for (const f of fs) tep.push({ten: f.name, kieu: f.type, du_lieu: await doc64(f)});
      const r = await api('POST', '/api/thong-bao-tong', {text: o.value, ghim: ghim.checked, tep});
      o.value = ''; ghim.checked = false; oTep.value = '';
      kq.replaceChildren(r.loi_tep ? loi(r.loi_tep) : h('div', {class: 'hint', text: `✅ Bot đã đăng lên nhóm${r.so_tep ? ' kèm ' + r.so_tep + ' tệp' : ''}.`})); nap();
    }
    catch (e) { kq.replaceChildren(loi(e.message)); } finally { gui.disabled = false; }
  }});
  nap();
  return [card(h('h2', {text: 'Gửi thông báo toàn công ty'}), h('p', {class: 'hint', text: 'Bot đăng nguyên văn lên nhóm THÔNG BÁO TỔNG. Không ghi số điện thoại, tiền hay thông tin khách vào đây.'}),
    o, truong('Ảnh / tệp đính kèm (không bắt buộc, tối đa 10 tệp)', oTep, 'Ảnh gửi dạng album ngay dưới thông báo; PDF, Word, Excel gửi dạng tệp.'),
    h('label', {style: 'display:flex;gap:8px;align-items:center;margin:8px 0'}, ghim, 'Ghim lên đầu nhóm'), gui, kq),
    card(h('h2', {text: 'Đã gửi gần đây'}), ds)];
}
function manHc() {
  document.body.classList.add('rong');
  const nav = h('div', {class: 'kho-nav'}), noi = h('div', {});
  let tab = 'tong', dl = null, g = null, loaiTt = {};
  const sua = () => dl?.sua;
  const TABS = [['tong', 'Việc cần làm'], ['cv', 'Công văn'], ['ts', 'Tài sản, thiết bị'], ['gp', 'Giấy phép'], ['hd', 'Hợp đồng, chi phí'], ['muon', 'Mượn dấu, hồ sơ']];
  const conMo = m => !dl.loai[m.loai].xong.includes(m.trang_thai);
  const ton = () => {
    const ds = [];
    for (const m of dl.muc.filter(conMo)) {
      const L = dl.loai[m.loai];
      for (const [d, nhan, truoc] of [[m.han, L.han, L.truoc], [m.het_han, m.loai === 'ts' ? 'Hết bảo hành' : 'Hết hạn hợp đồng', m.loai === 'hd' ? 30 : L.truoc]]) {
        if (!d) continue; const c = nsCach(d, dl.hom_nay); if (c <= truoc) ds.push({m, nhan, c, d});
      }
      if (m.loai === 'ts' && m.trang_thai === 'hong') ds.push({m, nhan: 'Đang hỏng', c: 0, hong: true});
    }
    return ds.sort((a, b) => a.c - b.c);
  };
  const veNav = () => nav.replaceChildren(...TABS.map(([k, t]) => {
    const n = !dl ? 0 : k === 'tong' ? ton().length : ton().filter(x => x.m.loai === k).length;
    return h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { tab = k; mo(false); }});
  }));
  const mo = async (tai = true) => {
    veNav();
    if (tai || !dl) noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'}));
    try {
      if (tai || !dl) { dl = await api('GET', '/api/hc'); veNav(); }
      noi.replaceChildren(...[tab === 'tong' ? veTong() : veDs(tab)].flat());
    } catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  const hanTag = (d, c, hong) => hong ? h('span', {class: 'tag-thieu', text: 'Đang hỏng'}) : h('span', {class: c < 0 || c <= 7 ? 'tag-thieu' : c <= 30 ? 'muted' : 'tag-ok',
    text: `${nsNgay(d)} · ${c < 0 ? `quá ${-c} ngày` : c === 0 ? 'hôm nay' : `còn ${c} ngày`}`});
  const bang = (cot, dong) => h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...cot.map(t => h('th', {text: t})))), h('tbody', {}, ...dong)));

  function veTong() {
    const ds = ton();
    const dem = Object.fromEntries(Object.keys(dl.loai).map(k => [k, dl.muc.filter(m => m.loai === k && conMo(m)).length]));
    return [card(h('h3', {text: ds.length ? `⏰ ${ds.length} việc tới hạn hoặc quá hạn` : '✅ Không có việc hành chính nào tới hạn'}),
      h('p', {class: 'muted', text: 'Bot nhắc anh và nhóm HCNS lúc 9h mỗi ngày tới khi xử lý xong. Nhắc trước: giấy phép 60 ngày, hợp đồng hết hạn 30 ngày, bảo trì 7 ngày, thanh toán 5 ngày, công văn 2 ngày, mượn dấu đúng ngày hẹn trả.'}),
      ds.length ? bang(['Loại', 'Việc', 'Hạn'], ds.map(x => h('tr', {class: 'kho-dong', onclick: () => veChiTiet(x.m)},
        h('td', {text: dl.loai[x.m.loai].ten}), h('td', {}, h('b', {text: x.m.tieu_de}), h('div', {class: 'muted', text: x.nhan})), h('td', {}, hanTag(x.d, x.c, x.hong))))) : null),
      card(h('h3', {text: 'Đang theo dõi'}), h('div', {class: 'kho-nav'}, ...TABS.slice(1).map(([k, t]) => h('button', {type: 'button', class: 'btn sec small', text: `${t}: ${dem[k]}`, onclick: () => { tab = k; mo(false); }}))))];
  }

  function veDs(loai) {
    const L = dl.loai[loai];
    const oTim = h('input', {type: 'search', placeholder: 'Tìm...'});
    const oTt = h('select', {}, h('option', {value: 'mo', text: 'Đang theo dõi'}), ...Object.entries(L.tt).map(([k, t]) => h('option', {value: k, text: t})), h('option', {value: '', text: 'Tất cả'}));
    if (loaiTt[loai] != null) oTt.value = loaiTt[loai];
    const than = h('tbody', {}), dem = h('p', {class: 'muted'});
    const cot = HC_COT[loai];
    const loc = () => {
      loaiTt[loai] = oTt.value;
      const t = oTim.value.trim().toLowerCase();
      const ds = dl.muc.filter(m => m.loai === loai && (oTt.value === '' || (oTt.value === 'mo' ? conMo(m) : m.trang_thai === oTt.value))
        && (!t || [m.tieu_de, ...Object.values(m.data)].some(v => String(v).toLowerCase().includes(t))))
        .sort((a, b) => (a.han || '9999') < (b.han || '9999') ? -1 : 1);
      dem.textContent = `${ds.length} mục`;
      than.replaceChildren(...ds.map(m => h('tr', {class: 'kho-dong', onclick: () => veChiTiet(m)},
        ...cot.map(([, f], i) => { const v = f(m); return Array.isArray(v) ? h('td', {}, h('b', {text: v[0]}), v[1] ? h('div', {class: 'muted', text: v[1]}) : null) : h('td', {text: v}); }),
        h('td', {}, m.han ? hanTag(m.han, nsCach(m.han, dl.hom_nay), false) : h('span', {class: 'muted', text: '-'})),
        h('td', {}, h('span', {class: conMo(m) ? (m.trang_thai === 'hong' ? 'tag-thieu' : 'tag-ok') : 'muted', text: L.tt[m.trang_thai] + (m.co_tep ? ' · 📎' : '')})))));
      if (!ds.length) than.append(h('tr', {}, h('td', {colspan: cot.length + 2, class: 'muted', text: 'Chưa có mục nào'})));
    };
    oTim.addEventListener('input', loc); oTt.addEventListener('change', loc); loc();
    return card(h('div', {class: 'kho-nav'}, sua() ? h('button', {type: 'button', class: 'btn small', text: '+ Thêm', onclick: () => veSua(loai, null)}) : null, oTim, oTt), dem,
      bang([...cot.map(([t]) => t), L.han, 'Trạng thái'], [than]));
  }

  const docFile = async (files, anh, tep) => {
    for (const fl of files) {
      if (/pdf$/i.test(fl.type) || /\.pdf$/i.test(fl.name)) {
        if (fl.size > 15e6) { alert(fl.name + ' nặng quá 15MB'); continue; }
        tep.push({ten: fl.name, kieu: 'application/pdf', du_lieu: b64(new Uint8Array(await fl.arrayBuffer()))});
      } else anh.push(await nenAnh(fl));
    }
  };
  const xemTep = async m => {
    const e = (await api('GET', `/api/hc/${m.id}/tep`)).env; if (!e) return alert('Chưa có file');
    const b = await nsMo(e); if (b.anh?.length) nsXemAnh(b.anh, m.tieu_de);
    for (const x of b.tep || []) { const w = window.open(URL.createObjectURL(nsBlobTep(x)), '_blank'); if (!w) alert('Trình duyệt chặn cửa sổ mới, cho phép popup rồi bấm lại'); }
  };
  const quay = loai => h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ ' + TABS.find(t => t[0] === loai)[1], onclick: () => { tab = loai; mo(false); }}));

  function veChiTiet(m) {
    const L = dl.loai[m.loai], nk = dl.nk.filter(x => x.muc_id === m.id);
    const dong = HC_TRUONG[m.loai].map(([k, t, ty, op]) => {
      const v = k === 'trang_thai' ? L.tt[m.trang_thai] : k === 'chu_ky' ? (m.chu_ky ? (HC_CHU_KY.find(x => x[0] === m.chu_ky)?.[1] || `${m.chu_ky} ngày`) : '')
        : k === 'han' || k === 'het_han' ? (m[k] ? nsNgay(m[k]) + ` (${(c => c < 0 ? `quá ${-c} ngày` : `còn ${c} ngày`)(nsCach(m[k], dl.hom_nay))})` : '')
        : k === 'tieu_de' ? '' : ty === 'date' ? nsNgay(m.data[k]) : ty === 'number' ? (m.data[k] ? nsVnd(m.data[k]) : '') : ty === 'chon' ? (op.find(x => x[0] === m.data[k])?.[1] || m.data[k] || '') : m.data[k] || '';
      return v ? h('tr', {}, h('td', {class: 'muted', text: t.replace(' *', '')}), h('td', {text: v})) : null;
    }).filter(Boolean);
    const fX = h('div', {});
    if (sua() && HC_NUT_XONG[m.loai] && conMo(m)) {
      const oNgay = nhap('ngay', {type: 'date', value: homNay()}), oGhi = nhap('ghi', {placeholder: m.loai === 'ts' ? 'Bảo trì gì, ai làm, chi phí...' : m.loai === 'hd' ? 'Số tiền, số UNC...' : 'Ghi chú'});
      const f = h('form', {}, truong('Ngày', oNgay), truong('Ghi chú', oGhi));
      fX.append(card(h('h3', {text: HC_NUT_XONG[m.loai]}), m.chu_ky ? h('p', {class: 'muted', text: `Bấm xong app tự dời hạn sang kỳ sau (${HC_CHU_KY.find(x => x[0] === m.chu_ky)?.[1] || m.chu_ky + ' ngày'}).`}) : null, f,
        nutGui('✓ ' + HC_NUT_XONG[m.loai], () => chay(f, async () => {
          await api('POST', `/api/hc/${m.id}/xong`, {ngay: oNgay.value, ghi: oGhi.value.trim() || HC_NUT_XONG[m.loai], sua_xong: m.trang_thai === 'hong'});
          dl = await api('GET', '/api/hc'); veNav(); veChiTiet(dl.muc.find(x => x.id === m.id));
        }))));
    }
    noi.replaceChildren(card(quay(m.loai),
      h('div', {class: 'kho-nav'}, sua() ? h('button', {type: 'button', class: 'btn small', text: 'Sửa', onclick: () => veSua(m.loai, m)}) : null,
        m.co_tep ? h('button', {type: 'button', class: 'btn sec small', text: '📎 Xem file', onclick: () => xemTep(m).catch(e => alert(e.message))}) : null,
        sua() ? nutGui('Xoá', async () => { if (!confirm(`Xoá "${m.tieu_de}"?`)) return; await api('POST', `/api/hc/${m.id}/xoa`); tab = m.loai; mo(); }, true) : null),
      h('h2', {text: m.tieu_de}), h('p', {class: 'muted', text: `${L.ten} · cập nhật ${m.nguoi || ''}`}),
      h('table', {class: 'kho-bang'}, h('tbody', {}, ...dong))), fX,
      card(h('h3', {text: `Nhật ký (${nk.length})`}), nk.length ? bang(['Ngày', 'Nội dung', 'Người ghi'], nk.map(x => h('tr', {}, h('td', {text: nsNgay(x.ngay)}), h('td', {text: x.noi_dung || ''}), h('td', {class: 'muted', text: x.nguoi || ''}))))
        : h('p', {class: 'muted', text: 'Chưa có lần nào'})));
  }

  async function veSua(loai, m) {
    if (!g) g = await khoaNs();
    const L = dl.loai[loai], f = h('form', {}), anh = [], tep = [], tt = h('div', {class: 'muted'});
    const oTep = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true});
    oTep.addEventListener('change', async () => { tt.textContent = 'Đang đọc file...'; await docFile(oTep.files, anh, tep); oTep.value = ''; tt.textContent = `Đã chọn ${anh.length + tep.length} file${m?.co_tep ? ' (lưu sẽ thay bộ file cũ)' : ''}`; tt.className = 'tag-ok'; });
    const lay = k => k === 'tieu_de' || k === 'han' || k === 'het_han' ? m?.[k] : k === 'chu_ky' ? m?.chu_ky : k === 'trang_thai' ? m?.trang_thai : m?.data?.[k];
    for (const [k, t, ty, op] of HC_TRUONG[loai]) {
      const v = lay(k) ?? '';
      let o;
      if (ty === 'tt') { o = h('select', {name: k}, ...Object.entries(L.tt).map(([a, b]) => h('option', {value: a, text: b}))); if (v) o.value = v; }
      else if (ty === 'ck') { o = h('select', {name: k}, ...HC_CHU_KY.map(([a, b]) => h('option', {value: a, text: b}))); o.value = String(v || 0); }
      else if (ty === 'chon') { o = h('select', {name: k}, ...op.map(([a, b]) => h('option', {value: a, text: b}))); if (v) o.value = v; }
      else if (ty === 'dai') o = h('textarea', {name: k, rows: 2, text: v});
      else if (ty === 'goi') { const id = 'hc-goi-' + k; o = h('div', {}, nhap(k, {value: v, list: id, required: true}), h('datalist', {id}, ...op.map(x => h('option', {value: x})))); }
      else o = nhap(k, {type: ty || 'text', value: v, ...(t.endsWith('*') ? {required: true} : {}), ...(ty === 'number' ? {min: 0} : {})});
      f.append(truong(t, o));
    }
    f.append(truong('File scan / ảnh (công văn, hợp đồng, giấy phép, hoá đơn...)', h('div', {}, oTep, tt)),
      h('div', {class: 'kho-nav'}, nutGui(m ? 'Lưu' : 'Thêm', () => chay(f, async () => {
        if (!f.reportValidity()) return;
        const data = {};
        for (const [k, , ty] of HC_TRUONG[loai]) if (!['tieu_de', 'han', 'het_han', 'chu_ky', 'trang_thai'].includes(k)) { const v = giaTri(f, k); if (v) data[k] = ty === 'number' ? +v : v; }
        const kq = await api('POST', '/api/hc', {id: m?.id, loai, tieu_de: giaTri(f, 'tieu_de'), han: giaTri(f, 'han') || '', het_han: giaTri(f, 'het_han') || '',
          chu_ky: +(giaTri(f, 'chu_ky') || 0), trang_thai: giaTri(f, 'trang_thai'), data,
          env_tep: anh.length || tep.length ? await nsNiem({anh, ...(tep.length ? {tep} : {})}, g.pub) : undefined});
        dl = await api('GET', '/api/hc'); veNav(); veChiTiet(dl.muc.find(x => x.id === kq.id));
      })), h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => m ? veChiTiet(m) : (tab = loai, mo(false))})));
    noi.replaceChildren(card(quay(loai), h('h2', {text: (m ? 'Sửa: ' : 'Thêm ') + (m?.tieu_de || L.ten.toLowerCase())}), f));
  }

  mo();
  return [card(h('h2', {text: 'Hành chính'}), h('p', {class: 'sub', text: 'Công văn đến đi, tài sản và lịch bảo trì, giấy phép, hợp đồng và chi phí định kỳ, sổ mượn con dấu. Tới hạn là bot nhắc. File scan được mã hoá.'}), nav), noi];
}

// ---------- Tuyển dụng (trong tab Nhân sự) ----------
const TD_NGUON = ['Facebook', 'TopCV', 'Vieclam24h', 'Người quen giới thiệu', 'Nộp trực tiếp', 'Khác'];
const tdB64u = u8 => C.b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// gói hồ sơ cho người phỏng vấn: AES khoá ngẫu nhiên, khoá chỉ nằm trong link sau dấu #
async function tdGoiPv(hs) {
  const K = C.ngauNhien(32), iv = C.ngauNhien(12);
  const k = await crypto.subtle.importKey('raw', K, 'AES-GCM', false, ['encrypt']);
  const {sdt, email, ...goi} = hs;
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, new TextEncoder().encode(JSON.stringify(goi))));
  return {pv_env: {iv: C.b64(iv), ct: C.b64(ct)}, K: tdB64u(K)};
}
async function nsVeTd(noi, g, boPhan, nsDocFile) {
  let dl = await api('GET', '/api/td'), loc = 'dang';
  const hs = new Map();
  await Promise.all(dl.ds.map(async u => { try { hs.set(u.id, await nsMo(u.env)); } catch { hs.set(u.id, {}); } }));
  const tagTt = u => h('span', {class: u.trang_thai === 'duyet' ? 'tag-ok' : u.trang_thai === 'loai' || u.trang_thai === 'huy' ? 'muted' : 'tag-thieu', text: dl.tt[u.trang_thai]});
  const lich = u => u.ngay_pv ? `${u.gio_pv} ${nsNgay(u.ngay_pv)}` : '';
  const taiLai = async () => { dl = await api('GET', '/api/td'); await Promise.all(dl.ds.map(async u => { if (!hs.has(u.id)) hs.set(u.id, await nsMo(u.env).catch(() => ({}))); })); };

  function veDs() {
    const oTim = h('input', {type: 'search', placeholder: 'Tìm tên, mã, vị trí...'});
    const oTt = h('select', {}, ...[['dang', 'Đang xử lý'], ['duyet', 'Đạt'], ['loai', 'Loại'], ['huy', 'Huỷ / rút'], ['', 'Tất cả']].map(([a, b]) => h('option', {value: a, text: b})));
    oTt.value = loc;
    const than = h('tbody', {}), dem = h('p', {class: 'muted'});
    const ve = () => {
      loc = oTt.value; const t = oTim.value.trim().toLowerCase();
      const ds = dl.ds.filter(u => (loc === '' || (loc === 'dang' ? ['cho_hen', 'da_hen'].includes(u.trang_thai) : u.trang_thai === loc))
        && (!t || [u.ma, u.vi_tri, u.bo_phan, hs.get(u.id)?.ho_ten].some(v => (v || '').toLowerCase().includes(t))));
      dem.textContent = `${ds.length} ứng viên`;
      than.replaceChildren(...ds.map(u => h('tr', {class: 'kho-dong', onclick: () => veChiTiet(u)},
        h('td', {}, h('b', {text: hs.get(u.id)?.ho_ten || '?'}), h('div', {class: 'muted', text: u.ma})),
        h('td', {}, u.vi_tri, u.bo_phan ? h('div', {class: 'muted', text: u.bo_phan}) : null),
        h('td', {text: u.pv_ten || (u.gui_luc ? '' : 'Chưa gửi')}), h('td', {text: lich(u)}), h('td', {}, tagTt(u)))));
      if (!ds.length) than.append(h('tr', {}, h('td', {colspan: 5, class: 'muted', text: 'Chưa có ứng viên'})));
    };
    oTim.addEventListener('input', ve); oTt.addEventListener('change', ve); ve();
    noi.replaceChildren(card(h('div', {class: 'kho-nav'}, dl.sua ? h('button', {type: 'button', class: 'btn small', text: '+ Thêm ứng viên', onclick: () => veSua(null)}) : null, oTim, oTt),
      h('p', {class: 'muted', text: 'Quy trình: thêm ứng viên → gửi link cho người phỏng vấn → người phỏng vấn chọn lịch trên link (bot báo nhóm HCNS) → phỏng vấn xong bấm Đạt hoặc Loại (bot báo lại). Quá hạn chưa xử lý bot nhắc 9h mỗi ngày.'}),
      dem, h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Ứng viên', 'Vị trí', 'Người phỏng vấn', 'Lịch phỏng vấn', 'Trạng thái'].map(t => h('th', {text: t})))), than))));
  }

  function veChiTiet(u) {
    const x = hs.get(u.id) || {};
    const dong = [['Mã', u.ma], ['Vị trí', u.vi_tri + (u.bo_phan ? ' · ' + u.bo_phan : '')], ['Nguồn', u.nguon], ['Năm sinh', x.nam_sinh], ['Giới tính', x.gioi_tinh], ['SĐT', x.sdt], ['Email', x.email],
      ['Kinh nghiệm', x.kinh_nghiem], ['Lương mong muốn', x.luong], ['Ghi chú', x.ghi], ['Người phỏng vấn', u.pv_ten], ['Lịch phỏng vấn', lich(u) + (u.dia_diem ? ' tại ' + u.dia_diem : '')],
      ['Nhận xét phỏng vấn', u.pv_ghi], ['Ngày đi làm', nsNgay(u.ngay_di_lam)]].filter(r => r[1]);
    const vGui = h('div', {});
    noi.replaceChildren(card(h('div', {class: 'kho-nav'}, h('button', {type: 'button', class: 'btn sec small', text: '‹ Danh sách ứng viên', onclick: veDs}),
        dl.sua ? h('button', {type: 'button', class: 'btn small', text: 'Sửa', onclick: () => veSua(u)}) : null,
        (x.anh || []).length || (x.tep || []).length ? h('button', {type: 'button', class: 'btn sec small', text: '📎 Xem CV', onclick: () => { if (x.anh?.length) nsXemAnh(x.anh, x.ho_ten); for (const t of x.tep || []) window.open(URL.createObjectURL(nsBlobTep(t)), '_blank'); }}) : null,
        dl.sua && ['cho_hen', 'da_hen'].includes(u.trang_thai) ? nutGui('Ứng viên rút / huỷ', async () => { if (!confirm('Đánh dấu ứng viên rút? Link phỏng vấn sẽ hết hiệu lực.')) return; await api('POST', '/api/td', {id: u.id, vi_tri: u.vi_tri, bo_phan: u.bo_phan, nguon: u.nguon, trang_thai: 'huy'}); await taiLai(); veChiTiet(dl.ds.find(y => y.id === u.id)); }, true) : null,
        S.me.role === 'chu' ? nutGui('Xoá', async () => { if (!confirm('Xoá hẳn ứng viên này?')) return; await api('POST', `/api/td/${u.id}/xoa`); await taiLai(); veDs(); }, true) : null),
      h('h2', {text: x.ho_ten || u.ma}), tagTt(u),
      h('table', {class: 'kho-bang'}, h('tbody', {}, ...dong.map(([a, b]) => h('tr', {}, h('td', {class: 'muted', text: a}), h('td', {text: b})))))),
      dl.sua && ['cho_hen', 'da_hen'].includes(u.trang_thai) ? vGui : null);
    if (dl.sua) veGui(u, vGui);
  }

  function veGui(u, vung) {
    const oNg = h('select', {}, ...dl.nguoi_pv.map(n => h('option', {value: n.k, text: n.ten})), h('option', {value: '', text: 'Người khác (em tự copy link gửi)'}));
    const oTen = nhap('pv_ten', {placeholder: 'Tên người phỏng vấn'}), vTen = truong('Tên người phỏng vấn', oTen);
    const doi = () => { vTen.style.display = oNg.value ? 'none' : ''; }; oNg.addEventListener('change', doi); doi();
    const kq = h('div', {});
    vung.replaceChildren(card(h('h3', {text: u.gui_luc ? '🔁 Gửi lại link phỏng vấn' : '📨 Gửi link cho người phỏng vấn'}),
      h('p', {class: 'muted', text: dl.nguoi_pv.length ? 'Bot nhắn riêng cho người được chọn (người đã gắn Telegram với app). Gửi lại thì link cũ hết hiệu lực.' : 'Chưa có ai gắn Telegram để bot nhắn riêng: chọn "Người khác" rồi copy link gửi Zalo / Telegram cho họ.'}),
      truong('Người phỏng vấn', oNg), vTen, kq,
      nutGui(u.gui_luc ? 'Tạo link mới và gửi' : 'Tạo link và gửi', async () => {
        if (!oNg.value && !oTen.value.trim()) throw new Error('Ghi tên người phỏng vấn');
        const x = hs.get(u.id) || await nsMo(u.env);
        const {pv_env, K} = await tdGoiPv(x);
        await api('POST', '/api/td', {id: u.id, vi_tri: u.vi_tri, bo_phan: u.bo_phan, nguon: u.nguon, pv_env});
        const {token} = await api('POST', `/api/td/${u.id}/link`);
        const link = `${location.origin}/pv/${token}#${K}`;
        const r = await api('POST', `/api/td/${u.id}/gui`, {link, nguoi_pv: oNg.value, pv_ten: oTen.value.trim()});
        const oLink = h('input', {type: 'text', value: link, readonly: true});
        kq.replaceChildren(h('p', {class: r.gui ? 'tag-ok' : 'tag-thieu', text: r.gui ? '✓ Bot đã nhắn riêng link cho người phỏng vấn.' : 'Bot chưa gửi được: copy link dưới đây gửi cho người phỏng vấn.'}), oLink,
          h('button', {type: 'button', class: 'btn sec small', text: 'Copy link', onclick: async () => { try { await navigator.clipboard.writeText(link); } catch { oLink.select(); document.execCommand('copy'); } }}));
        await taiLai();
      })));
  }

  async function veSua(u) {
    const x = u ? (hs.get(u.id) || {}) : {}, anh = [...(x.anh || [])], tep = [...(x.tep || [])];
    const f = h('form', {});
    const oBp = h('select', {name: 'bo_phan'}, h('option', {value: '', text: '-- chọn --'}), ...boPhan.map(b => h('option', {value: b, text: b}))); if (u?.bo_phan) oBp.value = u.bo_phan;
    const oNguon = chon('nguon', TD_NGUON); if (u?.nguon) oNguon.value = u.nguon;
    const oGt = chon('gioi_tinh', ['Nam', 'Nữ']); if (x.gioi_tinh) oGt.value = x.gioi_tinh;
    const tt = h('div', {class: 'muted', text: anh.length + tep.length ? `Đang có ${anh.length + tep.length} file` : ''});
    const oTep = h('input', {type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: true});
    oTep.addEventListener('change', async () => { tt.textContent = 'Đang đọc file...'; await nsDocFile(oTep.files, anh, tep); oTep.value = ''; tt.textContent = `Đang có ${anh.length + tep.length} file`; });
    f.append(truong('Vị trí tuyển *', nhap('vi_tri', {value: u?.vi_tri || '', required: true, placeholder: 'Telesale, Điều dưỡng, Lễ tân...'})), truong('Bộ phận', oBp), truong('Nguồn ứng viên', oNguon),
      truong('Họ tên ứng viên *', nhap('ho_ten', {value: x.ho_ten || '', required: true})), truong('Năm sinh', nhap('nam_sinh', {value: x.nam_sinh || '', inputmode: 'numeric'})), truong('Giới tính', oGt),
      truong('SĐT (chỉ HCNS thấy, không gửi người phỏng vấn)', nhap('sdt', {value: x.sdt || '', inputmode: 'tel'})), truong('Email', nhap('email', {value: x.email || ''})),
      truong('Kinh nghiệm', h('textarea', {name: 'kinh_nghiem', rows: 2, text: x.kinh_nghiem || ''})), truong('Lương mong muốn', nhap('luong', {value: x.luong || ''})),
      truong('Ghi chú cho người phỏng vấn', h('textarea', {name: 'ghi', rows: 2, text: x.ghi || ''})),
      truong('CV / ảnh hồ sơ (ảnh hoặc PDF)', h('div', {}, oTep, tt, anh.length + tep.length ? h('button', {type: 'button', class: 'btn sec small', text: 'Bỏ hết file', onclick: () => { anh.length = 0; tep.length = 0; tt.textContent = 'Đã bỏ file'; }}) : null)),
      h('div', {class: 'kho-nav'}, nutGui(u ? 'Lưu' : 'Thêm ứng viên', () => chay(f, async () => {
        if (!f.reportValidity()) return;
        const goi = {ho_ten: giaTri(f, 'ho_ten'), nam_sinh: giaTri(f, 'nam_sinh'), gioi_tinh: giaTri(f, 'gioi_tinh'), sdt: giaTri(f, 'sdt'), email: giaTri(f, 'email'),
          kinh_nghiem: giaTri(f, 'kinh_nghiem'), luong: giaTri(f, 'luong'), ghi: giaTri(f, 'ghi'), anh, ...(tep.length ? {tep} : {})};
        const {pv_env} = await tdGoiPv(goi);
        const r = await api('POST', '/api/td', {id: u?.id, vi_tri: giaTri(f, 'vi_tri'), bo_phan: giaTri(f, 'bo_phan'), nguon: giaTri(f, 'nguon'), env: await nsNiem(goi, g.pub), pv_env});
        hs.set(r.id, goi); await taiLai();
        const moi = dl.ds.find(y => y.id === r.id); veChiTiet(moi);
        if (u?.gui_luc) alert('Đã lưu. Hồ sơ đổi nên link phỏng vấn cũ không mở được nữa: bấm "Tạo link mới và gửi" bên dưới.');
      })), h('button', {type: 'button', class: 'btn sec', text: 'Huỷ', onclick: () => u ? veChiTiet(u) : veDs()})));
    noi.replaceChildren(card(h('h2', {text: u ? 'Sửa ứng viên ' + u.ma : 'Thêm ứng viên'}), f));
  }
  veDs();
  return [...noi.childNodes];
}

// ---------- Nhắc việc: thống kê bị nhắc / lỗi theo người, bộ phận ----------
async function manNhac() {
  const noi = h('div', {});
  const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const cong = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const dauTuan = d => cong(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const vi = d => d.split('-').reverse().slice(0, 2).join('/');
  const KY = {tuan: 'Tuần này', tuan_truoc: 'Tuần trước', thang: 'Tháng này', thang_truoc: 'Tháng trước'};
  const khoang = k => {
    const hom = homNay();
    if (k === 'tuan') return [dauTuan(hom), hom];
    if (k === 'tuan_truoc') return [cong(dauTuan(hom), -7), cong(dauTuan(hom), -1)];
    if (k === 'thang') return [hom.slice(0, 8) + '01', hom];
    const den = cong(hom.slice(0, 8) + '01', -1); return [den.slice(0, 8) + '01', den];
  };
  let ky = 'tuan', [tu, den] = khoang(ky), dl, xem = 'nguoi';
  const tai = async () => { dl = await api('GET', `/api/nhac?tu=${tu}&den=${den}`); ve(); };
  const bang = (cot, dong) => h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
    h('thead', {}, h('tr', {}, cot.map(t => h('th', {text: t})))), h('tbody', {}, dong)));
  const vach = (n, max, cls) => { const d = h('div', {class: 'nhac-vach ' + cls}); d.style.cssText = `width:${max ? Math.max(2, n / max * 100) : 0}%`; return d; };
  function ve() {
    const nutKy = h('div', {class: 'kho-nav'}, Object.entries(KY).map(([k, t]) => h('button', {type: 'button', class: 'btn' + (k === ky ? '' : ' sec'), text: t,
      onclick: () => { ky = k; [tu, den] = khoang(k); tai().catch(e => alert(e.message)); }})));
    const oTu = h('input', {type: 'date', value: tu}), oDen = h('input', {type: 'date', value: den});
    const tuChon = h('div', {class: 'kho-nav'}, oTu, oDen, nutGui('Xem', async () => { if (!oTu.value || !oDen.value || oTu.value > oDen.value) throw new Error('Chọn từ ngày, đến ngày cho đúng'); ky = ''; tu = oTu.value; den = oDen.value; await tai(); }, true));
    const tong = h('div', {class: 'kho-nav'},
      h('div', {class: 'card'}, h('div', {class: 'muted', text: 'Bị nhắc'}), h('b', {text: String(dl.nhac)})),
      h('div', {class: 'card'}, h('div', {class: 'muted', text: 'Lỗi'}), h('b', {class: dl.loi ? 'err' : '', text: String(dl.loi)})));
    const maxT = Math.max(1, ...dl.tuan.map(x => x.nhac));
    const xuHuong = card(h('h3', {text: '8 tuần gần nhất'}), ...dl.tuan.map(x => h('div', {class: 'nhac-tuan'},
      h('span', {class: 'muted', text: vi(x.tu)}), h('div', {class: 'nhac-cot'}, vach(x.nhac, maxT, 'nhac'), vach(x.loi, maxT, 'loi')), h('span', {text: `${x.nhac} nhắc · ${x.loi} lỗi`}))));
    const TAB = {nguoi: 'Theo người', bo_phan: 'Theo bộ phận', loai: 'Theo loại lỗi', ds: 'Chi tiết từng lần'};
    const nutXem = h('div', {class: 'kho-nav'}, Object.entries(TAB).map(([k, t]) => h('button', {type: 'button', class: 'btn' + (k === xem ? '' : ' sec'), text: t, onclick: () => { xem = k; ve(); }})));
    let than;
    if (xem === 'nguoi') than = dl.nguoi.length ? bang(['#', 'Người', 'Bộ phận', 'Bị nhắc', 'Lỗi'], dl.nguoi.map((x, i) => h('tr', {}, h('td', {text: String(i + 1)}), h('td', {text: x.ten}), h('td', {text: x.bo_phan}), h('td', {class: 'so', text: String(x.nhac)}), h('td', {class: 'so' + (x.loi ? ' err' : ''), text: String(x.loi)})))) : h('p', {class: 'muted', text: 'Không ai bị nhắc trong kỳ này.'});
    else if (xem === 'bo_phan' || xem === 'loai') than = dl[xem].length ? bang([xem === 'loai' ? 'Loại' : 'Bộ phận', 'Bị nhắc', 'Lỗi'], dl[xem].map(x => h('tr', {}, h('td', {text: x.ten}), h('td', {class: 'so', text: String(x.nhac)}), h('td', {class: 'so' + (x.loi ? ' err' : ''), text: String(x.loi)})))) : h('p', {class: 'muted', text: 'Chưa có.'});
    else than = dl.ds.length ? bang(['Ngày', 'Người', 'Bộ phận', 'Việc', 'Lần', 'Lỗi', ''], dl.ds.map(x => h('tr', {class: x.huy ? 'muted' : ''},
      h('td', {text: vi(x.ngay)}), h('td', {text: x.nguoi}), h('td', {text: x.bo_phan}), h('td', {text: (dl.loai_ten[x.loai] || x.loai) + (x.noi_dung ? ': ' + x.noi_dung : '') + (x.huy ? ` (đã miễn: ${x.huy_ly_do}, ${x.huy_nguoi})` : '')}),
      h('td', {class: 'so', text: String(x.lan)}), h('td', {class: x.loi && !x.huy ? 'err' : '', text: x.huy ? 'miễn' : x.loi ? 'Lỗi' : ''}),
      h('td', {}, h('button', {type: 'button', class: 'btn sec', text: x.huy ? 'Bỏ miễn' : 'Miễn', onclick: async () => {
        try {
          if (x.huy) await api('POST', `/api/nhac/${x.id}/huy`, {bo: false});
          else { const ly = prompt('Lý do miễn lần nhắc này (vd: nhắc nhầm, đã xin phép):'); if (ly === null) return; await api('POST', `/api/nhac/${x.id}/huy`, {ly_do: ly}); }
          await tai();
        } catch (e) { alert(e.message); }
      }}))))) : h('p', {class: 'muted', text: 'Chưa có lần nhắc nào trong kỳ này.'});
    const kids = [card(h('h3', {text: `Kỳ: ${vi(tu)} - ${vi(den)}`}), nutKy, tuChon, tong), xuHuong, card(nutXem, than)];
    if (dl.nhom_ds) {
      const oNhom = h('select', {}, h('option', {value: '', text: '-- gửi riêng cho anh --'}), dl.nhom_ds.map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom || null})));
      const so = (v, mn, mx) => h('input', {type: 'number', min: mn, max: mx, value: v});
      const oQl = so(dl.cfg.ql, 2, 10), oNg = so(dl.cfg.nguong, 2, 10);
      kids.push(card(h('h3', {text: 'Quy tắc nhắc và nhóm chung'}),
        truong('Nhóm chung nhận tổng hợp và danh sách lỗi', oNhom, 'Nhóm chưa có trong danh sách thì thêm bot vào nhóm và nhắn 1 tin trong nhóm.'),
        truong('Nhắc tới lần thứ mấy thì báo riêng quản lý', oQl),
        truong('Nhắc tới lần thứ mấy thì tính là LỖI và nêu tên lên nhóm chung', oNg, 'Gửi ảnh/tin thiếu mã KH tính lỗi ngay lần đầu.'),
        h('div', {class: 'kho-nav'},
          nutGui('Lưu', async () => { await api('POST', '/api/nhac/cfg', {nhom: oNhom.value, ql: +oQl.value, nguong: +oNg.value}); await tai(); alert('Đã lưu'); }),
          nutGui('Gửi thử tổng hợp tuần trước', async () => { const r = await api('POST', '/api/nhac/bao-thu', {kieu: 'tuan'}); alert('Đã gửi:\n\n' + (r.tin || '')); }, true),
          nutGui('Gửi thử tổng hợp tháng trước', async () => { const r = await api('POST', '/api/nhac/bao-thu', {kieu: 'thang'}); alert('Đã gửi:\n\n' + (r.tin || '')); }, true))));
    }
    noi.replaceChildren(...kids);
  }
  await tai();
  return [card(h('h2', {text: 'Nhắc việc'}), h('p', {class: 'sub', text: 'Mỗi lần bot nhắc ai việc gì đều được ghi lại. Cùng một việc bị nhắc lại nhiều ngày: tới mốc thì báo riêng quản lý, tới ngưỡng lỗi thì ghi LỖI và nêu tên lên nhóm chung. Thứ 2 lúc 8h bot gửi tổng hợp tuần, ngày 1 gửi tổng hợp tháng. Lần nhắc nhầm thì bấm Miễn và ghi lý do.'})), noi];
}

// ---------- Chấm công, bảng lương, khen thưởng - kỷ luật (chủ 26/12) ----------
const ccPhut = g => g ? +g.slice(0, 2) * 60 + +g.slice(3, 5) : null;
const ccSoNgay = t => new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
const ccThangNay = () => homNay().slice(0, 7);
const CC_PHEP_LUONG = ['Phép năm', 'Việc riêng có lương'];
// Tính công từng ngày. Ca: lấy ca của người đó có giờ vào gần lần chấm đầu nhất.
function ccTinh(d) {
  const cfg = d.cfg, kq = new Map(), soNgay = ccSoNgay(d.thang);
  const theoNv = new Map(); for (const r of d.cc) { if (!theoNv.has(r.nv_id)) theoNv.set(r.nv_id, new Map()); theoNv.get(r.nv_id).set(r.ngay, r); }
  for (const nv of d.nv) {
    const caNv = (nv.ca ? nv.ca.split('|') : []).map(t => cfg.ca.find(c => c.ten === t)).filter(Boolean);
    const dsCa = caNv.length ? caNv : [cfg.ca[0]];
    const phep = new Map();
    for (const p of d.phep) if (boDauNs(p.nguoi) && (boDauNs(p.nguoi) === boDauNs(nv.ho_ten) || boDauNs(nv.ho_ten).endsWith(' ' + boDauNs(p.nguoi)))) {
      for (let i = 1; i <= soNgay; i++) { const ng = `${d.thang}-${String(i).padStart(2, '0')}`; if (ng >= p.np_tu && ng <= p.np_den) phep.set(ng, p.np_loai); }
    }
    const ngay = {}; const t = {cong: 0, phep: 0, tre_lan: 0, tre_phut: 0, som_lan: 0, thieu: 0, sua: 0};
    for (let i = 1; i <= soNgay; i++) {
      const ng = `${d.thang}-${String(i).padStart(2, '0')}`, r = theoNv.get(nv.id)?.get(ng), o = {r, phep: phep.get(ng) || null};
      if (r?.vao) {
        const ca = dsCa.reduce((a, c) => Math.abs(ccPhut(c.vao) - ccPhut(r.vao)) < Math.abs(ccPhut(a.vao) - ccPhut(r.vao)) ? c : a, dsCa[0]);
        o.ca = ca.ten;
        const tre = ccPhut(r.vao) - ccPhut(ca.vao), som = r.ra ? ccPhut(ca.ra) - ccPhut(r.ra) : 0;
        if (tre > cfg.an_han) { o.tre = tre; t.tre_lan++; t.tre_phut += tre; }
        if (som > cfg.an_han) { o.som = som; t.som_lan++; }
        o.cong = r.ra && ccPhut(r.ra) > ccPhut(r.vao) ? ca.cong : 0;
        if (!r.ra) { o.thieu = true; t.thieu++; }
      }
      if (r?.cong_tay != null) o.cong = r.cong_tay;
      if (r?.sua) t.sua++;
      if (o.cong) t.cong += o.cong;
      else if (o.phep && CC_PHEP_LUONG.includes(o.phep)) t.phep++;
      ngay[ng] = o;
    }
    t.cong = Math.round(t.cong * 100) / 100;
    kq.set(nv.id, {ngay, t});
  }
  return kq;
}
// Đọc file xuất từ máy chấm công (Excel .xlsx hoặc .csv): kiểu từng lần chấm, kiểu cột Vào/Ra, hoặc kiểu bảng ngày 1..31
const ccCot = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
function ccGio(v) {
  v = String(v ?? '').trim(); if (!v) return [];
  if (/^\d+(\.\d+)?$/.test(v)) { const f = +v % 1; if (!f && +v >= 1) return []; const m = Math.round(f * 1440) % 1440; return [`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`]; }
  return [...v.matchAll(/(?:^|[^\d])(\d{1,2}):(\d{2})/g)].filter(m => +m[1] < 24 && +m[2] < 60).map(m => `${m[1].padStart(2, '0')}:${m[2]}`);
}
async function ccDocFile(file, thang) {
  let rows;
  if (/\.(csv|txt)$/i.test(file.name)) {
    const t = (await file.text()).replace(/^\uFEFF/, ''), l1 = t.split(/\r?\n/)[0];
    const sep = [',', ';', '\t'].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
    rows = t.split(/\r?\n/).map(l => l.split(sep).map(x => x.replace(/^"|"$/g, '').trim()));
  } else {
    if (/\.xls$/i.test(file.name)) throw new Error('File .xls đời cũ: mở bằng Excel, chọn Lưu thành .xlsx rồi nạp lại');
    const bang = (await docXlsx(file)).sort((a, b) => b.length - a.length)[0] || [];
    rows = bang.map(d => { const a = []; for (const [k, v] of Object.entries(d)) a[ccCot(k)] = v; return Array.from(a, x => x ?? ''); });
  }
  const la = (s, re) => re.test(boDauNs(s).replace(/[.:]/g, '').trim());
  let hd = -1, c = {};
  for (let i = 0; i < Math.min(rows.length, 25) && hd < 0; i++) {
    const r = rows[i], k = {vr: [], ngayCot: []};
    r.forEach((v, j) => {
      if (la(v, /^(ma|ma nv|ma nhan vien|ma n ?v|ma cham cong|ma so|ma may|ma the|id|user ?id|ac-?no|no|enroll ?no|so the|ma cc)$/)) k.ma ??= j;
      else if (la(v, /^(ho ten|ho va ten|ten|ten nhan vien|name|full ?name|nhan vien)$/)) k.ten ??= j;
      else if (la(v, /^(ngay|ngay cham|ngay cham cong|date)$/)) k.ngay ??= j;
      else if (la(v, /^(gio|gio cham|thoi gian|thoi gian cham|time|check ?time|datetime|date ?time|ngay gio)$/)) k.gio ??= j;
      else if (la(v, /^((gio )?(vao|ra)( ?\d)?|(check ?)?(in|out)( ?\d)?)$/)) k.vr.push(j);
      else if (/^\d{1,2}$/.test(String(v).trim()) && +v >= 1 && +v <= 31) k.ngayCot.push([j, +v]);
    });
    if ((k.ma != null || k.ten != null) && (k.ngay != null || k.gio != null || k.vr.length || k.ngayCot.length >= 20)) { hd = i; c = k; }
  }
  if (hd < 0) throw new Error('Không nhận ra cột trong file. File cần có cột Mã (hoặc Tên) và cột Ngày/Giờ hoặc Vào/Ra. Gửi file mẫu cho Javis để chỉnh.');
  const ds = [], thangGap = new Map();
  for (const r of rows.slice(hd + 1)) {
    const ma = String(r[c.ma ?? c.ten] ?? '').trim(), ten = String(r[c.ten] ?? '').trim();
    if (!ma) continue;
    if (c.ngayCot.length >= 20 && c.ngay == null && c.gio == null) {
      for (const [j, d] of c.ngayCot) { const g = ccGio(r[j]); if (g.length) ds.push({ma_cc: ma, ten, ngay: `${thang}-${String(d).padStart(2, '0')}`, gio: g}); }
      continue;
    }
    const vG = c.gio != null ? String(r[c.gio] ?? '') : '';
    const ngay = (c.ngay != null ? ngayExcel(r[c.ngay]) : null) || (vG ? ngayExcel(vG) : null);
    if (!ngay) continue;
    const g = [...ccGio(vG.replace(/^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/, '')), ...c.vr.flatMap(j => ccGio(r[j]))];
    if (/^\d+\.\d+$/.test(vG) && +vG > 1) g.push(...ccGio(vG));
    if (!g.length) continue;
    ds.push({ma_cc: ma, ten, ngay, gio: [...new Set(g)]});
    thangGap.set(ngay.slice(0, 7), (thangGap.get(ngay.slice(0, 7)) || 0) + 1);
  }
  const thangFile = [...thangGap].sort((a, b) => b[1] - a[1])[0]?.[0] || thang;
  const gom = new Map();
  for (const x of ds) { const k = x.ma_cc + '|' + x.ngay, o = gom.get(k); if (o) o.gio = [...new Set([...o.gio, ...x.gio])].sort(); else gom.set(k, {...x, gio: [...x.gio].sort()}); }
  return {ds: [...gom.values()], thang: thangFile};
}

async function nsVeCc(noi) {
  let thang = ccThangNay(), d, tinh, chonO = null;
  const khung = h('div', {});
  const tai = async () => { d = await api('GET', '/api/ns/cc?thang=' + thang); tinh = ccTinh(d); };
  await tai();
  const oThang = h('input', {type: 'month', value: thang, onchange: async () => { thang = oThang.value || ccThangNay(); chonO = null; await tai(); ve(); }});
  const ve = () => {
    const soNgay = ccSoNgay(thang), sua = d.sua_duoc && !d.chot, laChu = S.me.role === 'chu';
    const dsNgay = Array.from({length: soNgay}, (_, i) => `${thang}-${String(i + 1).padStart(2, '0')}`);
    const thu = ng => new Date(ng + 'T00:00:00').getDay();
    const o = (nv, ng) => {
      const x = tinh.get(nv.id).ngay[ng];
      let text = '', cls = thu(ng) === 0 ? 'cc-cn' : '';
      if (x.cong) text = x.cong === 1 ? '1' : x.cong === 0.5 ? '½' : String(x.cong);
      else if (x.thieu) { text = '?'; cls += ' cc-thieu'; }
      else if (x.phep) { text = x.phep === 'Nghỉ ốm' ? 'Ô' : CC_PHEP_LUONG.includes(x.phep) ? 'P' : 'K'; cls += ' cc-p'; }
      if (x.tre || x.som) cls += ' cc-tre';
      if (x.r?.sua) cls += ' cc-sua';
      if (chonO && chonO.nv === nv.id && chonO.ng === ng) cls += ' cc-chon';
      return h('td', {class: cls, title: `${nv.ho_ten} ${nsNgay(ng)}${x.r?.goc ? ' · máy: ' + x.r.goc : ''}${x.tre ? ' · trễ ' + x.tre + 'p' : ''}${x.som ? ' · về sớm ' + x.som + 'p' : ''}${x.r?.ghi_chu ? ' · ' + x.r.ghi_chu : ''}`,
        text, onclick: () => { chonO = {nv: nv.id, ng}; ve(); }});
    };
    const bangCc = h('table', {class: 'kho-bang cc-bang'},
      h('thead', {}, h('tr', {}, h('th', {class: 'cc-ten', text: 'Nhân sự'}), ...dsNgay.map(ng => h('th', {class: thu(ng) === 0 ? 'cc-cn' : '', text: ng.slice(8)})),
        ...['Công', 'Phép', 'Trễ', 'Thiếu chấm', 'Sửa tay'].map(t => h('th', {text: t})))),
      h('tbody', {}, d.nv.map(nv => { const t = tinh.get(nv.id).t; return h('tr', {},
        h('td', {class: 'cc-ten', onclick: sua ? () => veNv(nv) : null}, h('b', {text: nv.ho_ten}), h('div', {class: 'muted', text: `${nv.bo_phan || ''}${nv.ma_cc ? ' · máy ' + nv.ma_cc : ' · chưa gắn mã máy'}`})),
        ...dsNgay.map(ng => o(nv, ng)),
        h('td', {class: 'so', text: String(t.cong)}), h('td', {class: 'so', text: String(t.phep)}),
        h('td', {class: 'so', text: t.tre_lan ? `${t.tre_lan} lần, ${t.tre_phut}p` : ''}), h('td', {class: 'so', text: t.thieu || ''}), h('td', {class: 'so', text: t.sua || ''})); })));
    const chiTiet = h('div', {});
    if (chonO) {
      const nv = d.nv.find(n => n.id === chonO.nv), x = tinh.get(nv.id).ngay[chonO.ng], r = x.r || {};
      const oVao = h('input', {type: 'time', value: r.vao || ''}), oRa = h('input', {type: 'time', value: r.ra || ''});
      const oCong = h('select', {}, ...[['', 'Tự tính theo giờ'], ['1', '1 công'], ['0.5', 'Nửa công'], ['0', '0 công'], ['1.5', '1,5 công'], ['2', '2 công']].map(([v, t]) => h('option', {value: v, text: t})));
      oCong.value = r.cong_tay == null ? '' : String(r.cong_tay);
      const oGc = h('input', {value: r.ghi_chu || '', placeholder: 'vd Công tác, Quên chấm, Đổi ca'}), oLy = h('input', {placeholder: 'Lý do sửa (bắt buộc)'});
      chiTiet.append(card(h('h3', {text: `${nv.ho_ten} · ${THU[thu(chonO.ng)]} ${nsNgay(chonO.ng)}`}),
        h('p', {}, `Máy chấm: ${r.goc || 'không có lần chấm nào'}`, x.ca ? ` · ca ${x.ca}` : '', x.tre ? ` · trễ ${x.tre} phút` : '', x.som ? ` · về sớm ${x.som} phút` : '', x.phep ? ` · ${x.phep} (đơn đã duyệt)` : ''),
        r.sua ? h('p', {class: 'muted', text: 'Ngày này đã sửa tay, xem lý do ở Lịch sử sửa bên dưới.'}) : null,
        sua ? h('div', {}, h('div', {class: 'kho-nav'}, truong('Giờ vào', oVao), truong('Giờ ra', oRa), truong('Công', oCong), truong('Ghi chú', oGc)), truong('Lý do sửa', oLy, 'Chủ xem được mọi lần sửa, giờ gốc của máy vẫn giữ nguyên.'),
          h('div', {class: 'kho-nav'}, nutGui('Lưu sửa', async () => {
            await api('POST', '/api/ns/cc/sua', {nv_id: nv.id, ngay: chonO.ng, vao: oVao.value, ra: oRa.value, cong_tay: oCong.value, ghi_chu: oGc.value, ly_do: oLy.value});
            await tai(); ve(); }), h('button', {type: 'button', class: 'btn sec', text: 'Đóng', onclick: () => { chonO = null; ve(); }})))
          : h('p', {class: 'muted', text: d.chot ? 'Tháng đã chốt, không sửa được.' : 'Chỉ HCNS và chủ sửa được.'})));
    }
    const tong = [...tinh.values()].reduce((a, {t}) => ({thieu: a.thieu + t.thieu, tre: a.tre + t.tre_lan, sua: a.sua + t.sua}), {thieu: 0, tre: 0, sua: 0});
    khung.replaceChildren(
      card(h('div', {class: 'kho-nav'}, oThang,
          d.chot ? h('span', {class: 'tag-ok', text: `Đã chốt bởi ${d.chot.nguoi} lúc ${gio(d.chot.luc)}`}) : h('span', {class: 'tag-thieu', text: 'Chưa chốt'}),
          sua ? h('button', {type: 'button', class: 'btn small', text: '📥 Nạp file máy chấm công', onclick: () => veNap()}) : null,
          d.sua_duoc && !d.chot ? h('button', {type: 'button', class: 'btn small sec', text: '⚙️ Ca làm', onclick: () => veCa()}) : null,
          d.sua_duoc && !d.chot ? nutGui('🔒 Chốt công tháng', async () => {
            if (tong.thieu && !confirm(`Còn ${tong.thieu} ngày thiếu chấm (ô dấu ?). Vẫn chốt?`)) return;
            if (!confirm('Chốt rồi thì HCNS không sửa được nữa, chỉ chủ mở lại được. Chốt?')) return;
            await api('POST', '/api/ns/cc/chot', {thang}); await tai(); ve(); }, true) : null,
          laChu && d.chot ? nutGui('Mở chốt', async () => { await api('POST', '/api/ns/cc/chot', {thang, mo: true}); await tai(); ve(); }, true) : null),
        h('p', {class: 'muted', text: `${d.nv.length} người · ${tong.thieu} ô thiếu chấm · ${tong.tre} lần đi trễ · ${tong.sua} ngày sửa tay. Bấm 1 ô để xem giờ máy chấm và sửa. Ô: 1 = đủ công, ½ = nửa công, ? = thiếu chấm, P = phép có lương, Ô = ốm, K = không lương; nền cam = trễ/về sớm, viền xanh = đã sửa tay.`}),
        h('div', {class: 'bang-cuon'}, bangCc)),
      chiTiet,
      d.sua.length ? card(h('h3', {text: `Lịch sử sửa tay (${d.sua.length})`}), bang([['Lúc', x => gio(x.luc)], ['Người sửa', x => x.nguoi], ['Nhân sự', x => x.ho_ten || '?'], ['Ngày', x => nsNgay(x.ngay)], ['Trước', x => x.cu], ['Sau', x => x.moi], ['Lý do', x => x.ly_do]], d.sua)) : null,
      d.tep.length ? card(h('h3', {text: 'File đã nạp'}), bang([['Lúc', x => gio(x.luc)], ['File', x => x.ten_tep], ['Dòng', x => String(x.so_dong)], ['Số người', x => String(x.so_nv)], ['Người nạp', x => x.nguoi]], d.tep)) : null);
  };
  const veNap = () => {
    const oTep = h('input', {type: 'file', accept: '.xlsx,.csv,.txt'}), kq = h('div', {});
    khung.prepend(card(h('h3', {text: 'Nạp file từ máy chấm công'}),
      h('p', {class: 'muted', text: 'Xuất file từ phần mềm máy vân tay (Excel .xlsx hoặc .csv) rồi chọn ở đây. File đọc ngay trên máy anh, chỉ gửi lên giờ chấm theo mã máy. Nạp lại nhiều lần không bị trùng; ngày đã sửa tay giữ nguyên phần sửa.'}),
      oTep, kq));
    oTep.onchange = async () => {
      kq.replaceChildren(h('p', {class: 'muted', text: 'Đang đọc file...'}));
      try {
        const f = oTep.files[0], r = await ccDocFile(f, thang);
        if (!r.ds.length) throw new Error('File không có lần chấm nào đọc được');
        const theoThang = r.ds.filter(x => x.ngay.slice(0, 7) === r.thang);
        const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
        kq.replaceChildren(h('p', {text: `Đọc được ${theoThang.length} ngày chấm của ${new Set(theoThang.map(x => x.ma_cc)).size} mã máy, tháng ${r.thang.slice(5)}/${r.thang.slice(0, 4)}.`}),
          nutGui('Nạp vào tháng ' + r.thang.slice(5) + '/' + r.thang.slice(0, 4), async () => {
            const k = await api('POST', '/api/ns/cc/nap', {thang: r.thang, ten_tep: f.name, sha, ds: theoThang});
            thang = r.thang; oThang.value = thang; await tai(); ve();
            if (k.chua_gan.length) veGan(k.chua_gan);
          }));
      } catch (e) { kq.replaceChildren(loi(e.message)); }
    };
  };
  // mã máy chưa gắn với nhân sự nào: chọn người, lưu, rồi nạp lại file
  const veGan = async ds => {
    const all = (await api('GET', '/api/ns')).nv.filter(n => n.trang_thai !== 'nghi');
    const goiY = ten => all.find(n => boDauNs(n.ho_ten) === boDauNs(ten))?.id || '';
    khung.prepend(card(h('h3', {text: `${ds.length} mã máy chưa gắn với nhân sự`}), h('p', {class: 'muted', text: 'Chọn đúng người cho từng mã, lưu xong nạp lại file một lần nữa để vào công.'}),
      h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('tbody', {}, ds.map(x => {
        const s = h('select', {}, h('option', {value: '', text: '-- chọn nhân sự --'}), all.filter(n => !n.ma_cc).map(n => h('option', {value: n.id, text: `${n.ho_ten} (${n.bo_phan || ''})`})));
        s.value = goiY(x.ten);
        return h('tr', {}, h('td', {text: 'Mã máy ' + x.ma_cc}), h('td', {text: x.ten}), h('td', {}, s),
          h('td', {}, nutGui('Gắn', async () => { if (!s.value) throw new Error('Chọn nhân sự'); await api('POST', '/api/ns/cc/nv', {nv_id: +s.value, ma_cc: x.ma_cc}); s.disabled = true; }, true)));
      }))))));
  };
  const veNv = nv => {
    const oMa = h('input', {value: nv.ma_cc || '', placeholder: 'Mã trên máy vân tay'});
    const co = new Set(nv.ca ? nv.ca.split('|') : []);
    const hop = d.cfg.ca.map(c => { const x = h('input', {type: 'checkbox'}); x.checked = co.has(c.ten); return [c.ten, x, h('label', {}, x, ` ${c.ten} (${c.vao}-${c.ra})`)]; });
    khung.prepend(card(h('h3', {text: nv.ho_ten}), truong('Mã máy chấm công', oMa), h('p', {}, 'Ca làm (để trống = ca đầu tiên):'), ...hop.map(x => x[2]),
      h('div', {class: 'kho-nav'}, nutGui('Lưu', async () => { await api('POST', '/api/ns/cc/nv', {nv_id: nv.id, ma_cc: oMa.value, ca: hop.filter(x => x[1].checked).map(x => x[0])}); await tai(); ve(); }))));
  };
  const veCa = () => {
    const ds = d.cfg.ca.map(c => ({...c}));
    const vung = h('div', {});
    const oAn = h('input', {type: 'number', value: d.cfg.an_han, min: 0, max: 60}), oChuan = h('input', {type: 'number', value: d.cfg.cong_chuan, min: 20, max: 31}),
      oTru = h('input', {type: 'number', value: d.cfg.tru_tre, min: 0, step: 10000});
    const veDs = () => vung.replaceChildren(...ds.map((c, i) => h('div', {class: 'kho-nav'},
      h('input', {value: c.ten, placeholder: 'Tên ca', oninput: e => c.ten = e.target.value}), h('input', {type: 'time', value: c.vao, oninput: e => c.vao = e.target.value}),
      h('input', {type: 'time', value: c.ra, oninput: e => c.ra = e.target.value}),
      (() => { const s = h('select', {onchange: e => c.cong = +e.target.value}, ...[[1, '1 công'], [0.5, 'Nửa công'], [1.5, '1,5 công'], [2, '2 công']].map(([v, t]) => h('option', {value: v, text: t}))); s.value = String(c.cong); return s; })(),
      ds.length > 1 ? h('button', {type: 'button', class: 'btn sec small', text: 'Xoá', onclick: () => { ds.splice(i, 1); veDs(); }}) : null)));
    veDs();
    khung.prepend(card(h('h3', {text: 'Ca làm và quy định công'}), vung,
      h('button', {type: 'button', class: 'btn sec small', text: '+ Thêm ca', onclick: () => { ds.push({ten: 'Ca ' + (ds.length + 1), vao: '13:00', ra: '21:00', cong: 1}); veDs(); }}),
      truong('Đi trễ dưới bao nhiêu phút thì bỏ qua', oAn), h('p', {class: 'hint', text: 'Công chuẩn, mức trừ đi muộn và các khoản lương sửa ở tab Lương, nút Cài đặt lương.'}),
      nutGui('Lưu ca', async () => { await api('POST', '/api/ns/cc/cfg', {ca: ds, an_han: +oAn.value, cong_chuan: +oChuan.value, tru_tre: +oTru.value}); await tai(); ve(); })));
  };
  ve();
  return khung;
}

// Số tiền ghi tự do trong hồ sơ ("8.500.000", "8,5tr") -> số
function ccTien(s) {
  s = String(s ?? '').toLowerCase().trim(); if (!s) return 0;
  const m = s.match(/([\d.,]+)\s*(tr|triệu|trieu|m\b)?/); if (!m) return 0;
  if (m[2]) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6) || 0;
  return +m[1].replace(/[.,]/g, '') || 0;
}
// Quy chế lương chủ gửi 26/12 (làm đúng chữ). Mọi mức tiền lấy từ cc.cfg.luong (sửa ở "Cài đặt lương").
const LUONG_NHAP = [['lcb', 'Lương cơ bản (LC)'], ['phu_cap', 'Phụ cấp (trách nhiệm, chuyên môn, chức vụ, hỗ trợ)'], ['gio_ot', 'Giờ tăng ca'],
  ['truc1', 'Trực ca 1 (17-19h)'], ['truc1n', 'Trực ca 1 ngày nghỉ'], ['truc2', 'Trực ca 2 (19-20h30)'], ['truc3', 'Trực ca 3 (20h30-22h)'],
  ['th_tuan', 'Thưởng tuần'], ['th_ds', 'Thưởng doanh số'], ['kpi', 'Giảm trừ KPI'], ['thue', 'Thuế TNCN'], ['tam_ung', 'Tạm ứng'], ['khac', 'Khấu trừ khác']];
const LUONG_SO = new Set(['gio_ot', 'truc1', 'truc1n', 'truc2', 'truc3']);
const luongQl = nv => ['Bác sĩ', 'Quản lý'].includes(nv.bo_phan) || /trưởng|quản lý|quan ly|giám đốc|bác sĩ|bac si/i.test(nv.chuc_danh || '');
const luongCongThang = (ngay, so) => { const [y, m, d] = ngay.split('-').map(Number); const x = new Date(y, m - 1 + so, d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// Tính 1 dòng lương: các khoản tự động + khoản nhập tay
function luongTinh(r, L) {
  const n = k => +r[k] || 0;
  r.chuan = r.nhom === 'vp' ? L.vp_cong : L.cs_cong;
  r.cong_them = (r.nhom === 'vp' ? L.them_vp : L.them_cs) && r.cong >= L.them_moc ? L.them_cong : 0;
  r.luong_cong = Math.round(n('lcb') / r.chuan * (r.cong + r.cong_them));
  r.an_trua = r.cong >= L.an_moc2 ? L.an_tien2 : r.cong >= L.an_moc1 ? L.an_tien1 : 0;
  r.ngoai_gio = Math.round(n('lcb') / r.chuan / L.gio_ngay * L.ot_he * n('gio_ot'));
  r.truc_tien = r.nhom === 'vp' ? n('truc1') * L.truc1 + n('truc1n') * L.truc1_nghi + n('truc2') * L.truc2 + n('truc3') * L.truc3 : 0;
  r.phi_tc = r.cong > L.phi_moc ? L.phi_tien : 0;
  // Chưa có công thì chưa tính thâm niên; nghỉ từ 14 ngày làm việc trở lên trong tháng thì không đóng BHXH (Luật BHXH)
  if (r.bh_goc == null) r.bh_goc = r.bh || 0; if (r.tn_goc == null) r.tn_goc = r.tham_nien || 0;
  r.bh = r.cong >= 14 ? r.bh_goc : 0; r.tham_nien = r.cong > 0 ? r.tn_goc : 0;
  r.hoan_tv = r.hoan_tv_co ? Math.round(L.tv_cong * n('lcb') * L.tv_tl / 100 / r.chuan) : 0;
  r.thuc_linh = r.luong_cong + n('phu_cap') + r.tham_nien + r.an_trua + r.ngoai_gio + r.truc_tien + n('th_tuan') + n('th_ds') + r.khen + r.hoan_tv
    - n('kpi') - r.tru_kl - r.bh - r.muon_tien - r.phi_tc - n('thue') - n('tam_ung') - n('khac');
  r.dot10 = r.thuc_linh - n('th_ds') - n('th_tuan'); r.dot15 = n('th_ds') + n('th_tuan');
  return r;
}
async function nsVeLuong(noi, g) {
  let thang = ccThangNay();
  const khung = h('div', {});
  const oThang = h('input', {type: 'month', value: thang, onchange: () => { thang = oThang.value || ccThangNay(); mo(); }});
  const mo = async () => {
    khung.replaceChildren(h('p', {class: 'muted', text: 'Đang tính lương...'}));
    try {
      const [cc, l, kt, ns] = await Promise.all([api('GET', '/api/ns/cc?thang=' + thang), api('GET', '/api/ns/luong?thang=' + thang), api('GET', '/api/ns/kt?thang=' + thang), api('GET', '/api/ns')]);
      const tinh = ccTinh(cc), hs = new Map();
      await Promise.all(ns.nv.map(async n => hs.set(n.id, await nsMo(n.env).catch(() => ({})))));
      const luu = l.luong?.env ? await nsMo(l.luong.env).catch(() => null) : null;
      const daChot = l.luong?.trang_thai === 'chot';
      const L = daChot && luu?.L ? luu.L : cc.cfg.luong;
      const ktTien = new Map();
      await Promise.all(kt.ds.filter(k => !k.huy && k.thang_luong === thang && k.env).map(async k => {
        const x = await nsMo(k.env).catch(() => ({})); const o = ktTien.get(k.nv_id) || {khen: 0, tru: 0};
        if (k.loai === 'khen') o.khen += +x.so_tien || 0; else o.tru += +x.so_tien || 0; ktTien.set(k.nv_id, o);
      }));
      const cuoi = `${thang}-${String(ccSoNgay(thang)).padStart(2, '0')}`;
      const mucMuon = p => p <= 5 ? L.muon5 : p <= 10 ? L.muon10 : p <= 15 ? L.muon15 : L.muon_hon;
      const dong = daChot && luu?.L ? luu.dong.map(r => ({...r})) : cc.nv.map(nv => {
        const h0 = hs.get(nv.id) || {}, tt = tinh.get(nv.id), t = tt.t, cu = luu?.dong?.find(x => x.nv_id === nv.id) || {}, k = ktTien.get(nv.id) || {khen: 0, tru: 0};
        const tre = Object.values(tt.ngay).filter(o => o.tre).map(o => o.tre);
        const tv = nv.ngay_vao ? luongCongThang(nv.ngay_vao, L.tv_thang) : '';
        const r = {nv_id: nv.id, ten: nv.ho_ten, bo_phan: nv.bo_phan, chuc_danh: nv.chuc_danh || '', stk: h0.stk || '', ngan_hang: h0.ngan_hang || '',
          nhom: L.vp_bp.includes(nv.bo_phan) ? 'vp' : 'cs', chinh_thuc: nv.trang_thai !== 'thu_viec', ghi_chu: cu.ghi_chu || '',
          cong: Math.round((t.cong + t.phep) * 100) / 100, phep: t.phep,
          tn_goc: nv.ngay_vao && luongCongThang(nv.ngay_vao, 12) < cuoi ? (luongQl(nv) ? L.tn_ql : L.tn_nv) : 0,
          hoan_tv_co: !!tv && tv.slice(0, 7) === thang && nv.trang_thai !== 'nghi',
          khen: k.khen, tru_kl: k.tru, muon_lan: tre.length, muon_tien: tre.reduce((a, p) => a + mucMuon(p), 0)};
        r.bh_goc = r.chinh_thuc ? Math.round((+h0.luong_bh || L.bh_muc) * L.bh_tl / 100) : 0;
        for (const [key] of LUONG_NHAP) r[key] = cu[key] ?? (key === 'lcb' ? ccTien(h0.luong) : 0);
        return r;
      });
      dong.forEach(r => luongTinh(r, L));
      const than = h('tbody', {}), tongO = h('p', {});
      const veTong = () => { const s = dong.reduce((a, r) => a + r.thuc_linh, 0), s10 = dong.reduce((a, r) => a + r.dot10, 0);
        const thieuLc = dong.filter(r => !r.lcb).length, khongCong = dong.filter(r => !r.cong).length;
        tongO.replaceChildren(h('b', {text: `Tổng thực lĩnh: ${nsVnd(s)}`}), ` · trả ngày 10: ${nsVnd(s10)} · trả ngày 15: ${nsVnd(s - s10)} · ${dong.length} người`,
          thieuLc || khongCong ? h('div', {class: 'err', text: [thieuLc ? `${thieuLc} người chưa có lương cơ bản (ghi ở hồ sơ hoặc gõ thẳng vào bảng)` : '', khongCong ? `${khongCong} người chưa có công tháng này (chưa nạp file máy chấm công)` : ''].filter(Boolean).join(' · ')}) : null); };
      const am = v => v ? '-' + tien(v) : '';
      const veDong = () => than.replaceChildren(...dong.map(r => {
        const o = {}; const cap = () => { luongTinh(r, L); for (const [k, td] of Object.entries(o)) td.textContent = k.startsWith('-') ? am(r[k.slice(1)]) : (r[k] ? tien(r[k]) : ''); veTong(); };
        const tuDong = (k, cls) => (o[k] = h('td', {class: 'so' + (cls ? ' ' + cls : ''), text: k.startsWith('-') ? am(r[k.slice(1)]) : (r[k] ? tien(r[k]) : '')}));
        const oN = (k, hep) => {
          if (daChot || (k.startsWith('truc') && r.nhom !== 'vp')) return h('td', {class: 'so', text: r[k] ? (LUONG_SO.has(k) ? String(r[k]) : tien(r[k])) : ''});
          return h('td', {}, h('input', {class: 'luong-o' + (hep ? ' hep' : ''), inputmode: LUONG_SO.has(k) ? 'decimal' : 'numeric', value: r[k] ? (LUONG_SO.has(k) ? String(r[k]) : tien(r[k])) : '', oninput: e => {
            if (LUONG_SO.has(k)) { const v = Math.max(0, +e.target.value.replace(',', '.') || 0); r[k] = Math.min(v, 999); }
            else { const v = +e.target.value.replace(/\D/g, '') || 0; r[k] = v; e.target.value = v ? tien(v) : ''; }
            cap(); }}));
        };
        const tl = (o.thuc_linh = h('td', {class: 'so', text: tien(r.thuc_linh)})); tl.style.fontWeight = '700';
        if (!r.lcb) tl.title = 'Chưa có lương cơ bản';
        return h('tr', {}, h('td', {class: 'cc-ten'}, h('b', {text: r.ten}), h('div', {class: 'muted', text: `${r.bo_phan || ''} · ${r.nhom === 'vp' ? 'VP' : 'Cơ sở'} ${r.chuan} công${r.chinh_thuc ? '' : ' · thử việc'}`})),
          oN('lcb'), h('td', {class: 'so', text: `${r.cong}${r.cong_them ? ' +' + r.cong_them : ''}`}), tuDong('luong_cong'),
          oN('phu_cap'), tuDong('tham_nien'), tuDong('an_trua'), oN('gio_ot', 1), tuDong('ngoai_gio'),
          oN('truc1', 1), oN('truc1n', 1), oN('truc2', 1), oN('truc3', 1), tuDong('truc_tien'),
          oN('th_tuan'), oN('th_ds'), tuDong('khen'), tuDong('hoan_tv'),
          oN('kpi'), tuDong('-tru_kl'), tuDong('-bh'), h('td', {class: 'so', text: r.muon_tien ? `-${tien(r.muon_tien)} (${r.muon_lan})` : ''}), tuDong('-phi_tc'),
          oN('thue'), oN('tam_ung'), oN('khac'), tl, tuDong('dot10'), tuDong('dot15'),
          h('td', {}, h('button', {type: 'button', class: 'btn sec small', text: 'Phiếu', onclick: () => luongPhieu(r, thang)})));
      }));
      veDong(); veTong();
      const goi = () => ({dong: dong.map(r => ({...r})), L, luc: Date.now()});
      const luuLai = async chot => {
        const env = await nsNiem(goi(), g.pub);
        await api('POST', '/api/ns/luong', {thang, env, so_nguoi: dong.length, chot});
      };
      const xuat = () => {
        const cot = ['Họ tên', 'Bộ phận', 'Số TK', 'Ngân hàng', 'Thực lĩnh', 'Trả ngày 10', 'Trả ngày 15'];
        const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const csv = '\uFEFF' + [cot, ...dong.map(r => [r.ten, r.bo_phan, r.stk, r.ngan_hang, r.thuc_linh, r.dot10, r.dot15])].map(x => x.map(q).join(',')).join('\r\n');
        const a = h('a', {href: URL.createObjectURL(new Blob([csv], {type: 'text/csv'})), download: `bang-luong-${thang}.csv`}); document.body.append(a); a.click(); a.remove();
      };
      const tieuDe = ['Nhân sự', 'Lương cơ bản', 'Công', 'Lương theo công', 'Phụ cấp', 'Thâm niên', 'Ăn trưa', 'Giờ tăng ca', 'Ngoài giờ',
        'Trực C1', 'C1 ngày nghỉ', 'Trực C2', 'Trực C3', 'Tiền trực tối', 'Thưởng tuần', 'Thưởng DS', 'Khen thưởng', 'Hoàn 3 công TV',
        'Giảm trừ KPI', 'Trừ kỷ luật', 'BHXH', 'Đi muộn (lần)', 'Phí tổ chức', 'Thuế TNCN', 'Tạm ứng', 'Khấu trừ khác', 'Thực lĩnh', 'Trả ngày 10', 'Trả ngày 15', ''];
      khung.replaceChildren(card(
        h('div', {class: 'kho-nav'}, oThang, daChot ? h('span', {class: 'tag-ok', text: `Đã chốt bởi ${l.luong.chot_nguoi} lúc ${gio(l.luong.chot_luc)}`}) : h('span', {class: 'tag-thieu', text: l.luong ? 'Bản nháp' : 'Chưa lưu'}),
          cc.chot ? null : h('span', {class: 'tag-thieu', text: 'Chấm công tháng này chưa chốt'}),
          daChot ? null : h('button', {type: 'button', class: 'btn sec small', text: '⚙ Cài đặt lương', onclick: () => luongCaiDat(khung, cc.cfg, mo)})),
        tongO,
        h('details', {}, h('summary', {text: 'Cách tính (theo quy chế chủ gửi)'}), h('ul', {class: 'muted'},
          h('li', {text: `Cơ sở (bác sĩ, tư vấn, điều dưỡng, lễ tân, CSKH, tạp vụ): ${L.cs_cong} công. Văn phòng (${L.vp_bp.join(', ')}): ${L.vp_cong} công.`}),
          h('li', {text: `Lương theo công = LC / công chuẩn × công thực tế (công máy + phép có lương). Cơ sở làm đủ ${L.them_moc} công trở lên được cộng ${L.them_cong} công.`}),
          h('li', {text: `Thâm niên trên 1 năm: nhân viên ${tien(L.tn_nv)}, quản lý / bác sĩ ${tien(L.tn_ql)}. Ăn trưa: từ ${L.an_moc1} công ${tien(L.an_tien1)}, từ ${L.an_moc2} công ${tien(L.an_tien2)}.`}),
          h('li', {text: `Ngoài giờ = LC / công chuẩn / ${L.gio_ngay}h × ${L.ot_he} × giờ tăng ca. Trực tối (văn phòng): ca 1 ${tien(L.truc1)} (ngày nghỉ ${tien(L.truc1_nghi)}), ca 2 ${tien(L.truc2)}, ca 3 ${tien(L.truc3)}.`}),
          h('li', {text: `BHXH chỉ trừ nhân sự chính thức: lương đóng BH trong hồ sơ (trống thì ${tien(L.bh_muc)}) × ${L.bh_tl}%. Đi muộn theo phút mỗi lần: đến 5 phút ${tien(L.muon5)}, đến 10 ${tien(L.muon10)}, đến 15 ${tien(L.muon15)}, quá 15 ${tien(L.muon_hon)}.`}),
          h('li', {text: `Phí tổ chức ${tien(L.phi_tien)} khi trên ${L.phi_moc} công. Làm đủ ${L.tv_thang} tháng: hoàn ${L.tv_cong} công thử việc × ${L.tv_tl}% LC / công chuẩn, tự cộng đúng tháng tròn ${L.tv_thang} tháng.`}),
          h('li', {text: 'Thưởng tuần, thưởng doanh số, giảm trừ KPI, thuế TNCN (chị Oanh tính), tạm ứng nhập tay. Khen thưởng, trừ kỷ luật lấy từ tab Khen thưởng - Kỷ luật. Trả ngày 10 = thực lĩnh trừ thưởng tuần và thưởng DS; ngày 15 trả phần thưởng.'}),
          h('li', {text: 'Lưu ý luật: Điều 127 Bộ luật Lao động cấm phạt tiền thay kỷ luật. Khoản đi muộn, giảm trừ KPI nên ghi trong quy chế là trừ vào thưởng chuyên cần / thưởng KPI.'}))),
        h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang luong-bang'}, h('thead', {}, h('tr', {}, ...tieuDe.map(t => h('th', {text: t})))), than)),
        h('div', {class: 'kho-nav'},
          daChot ? null : nutGui('💾 Lưu nháp', async () => { await luuLai(false); alert('Đã lưu nháp'); mo(); }),
          daChot ? null : nutGui('🔒 Chốt bảng lương', async () => { if (!cc.chot) throw new Error('Chốt chấm công tháng này trước'); if (!confirm('Chốt rồi chỉ chủ mở lại được. Chốt bảng lương?')) return; await luuLai(true); mo(); }, true),
          daChot && S.me.role === 'chu' ? nutGui('Mở chốt', async () => { await api('POST', '/api/ns/luong', {thang, mo: true}); mo(); }, true) : null,
          h('button', {type: 'button', class: 'btn sec', text: '📤 Xuất file chuyển khoản (.csv)', onclick: xuat}))));
    } catch (e) { khung.replaceChildren(loi(e.message)); }
  };
  await mo();
  return khung;
}
// Phiếu lương từng người: hiện trong trang, bấm In (chỉ in phiếu)
function luongPhieu(r, thang) {
  const d = (t, v, am) => v ? h('tr', {}, h('td', {text: t}), h('td', {class: 'so', text: (am ? '-' : '') + tien(v)})) : null;
  const phieu = h('div', {class: 'phieu-luong'}, h('h3', {text: `PHIẾU LƯƠNG THÁNG ${thang.slice(5)}/${thang.slice(0, 4)}`}),
    h('p', {}, h('b', {text: r.ten}), ` · ${r.bo_phan || ''}${r.chuc_danh ? ' · ' + r.chuc_danh : ''}`),
    h('p', {text: `Công thực tế: ${r.cong}${r.cong_them ? ` (+${r.cong_them} công thưởng)` : ''} / chuẩn ${r.chuan}`}),
    h('table', {class: 'kho-bang'}, h('tbody', {},
      d('Lương cơ bản', r.lcb), d('Lương theo công', r.luong_cong), d('Phụ cấp', r.phu_cap), d('Phụ cấp thâm niên', r.tham_nien), d('Ăn trưa', r.an_trua),
      d(`Ngoài giờ (${r.gio_ot || 0} giờ)`, r.ngoai_gio), d('Trực tối', r.truc_tien), d('Thưởng tuần', r.th_tuan), d('Thưởng doanh số', r.th_ds), d('Khen thưởng', r.khen),
      d('Hoàn công thử việc', r.hoan_tv), d('Giảm trừ KPI', r.kpi, 1), d('Trừ kỷ luật', r.tru_kl, 1), d('BHXH', r.bh, 1), d(`Đi muộn (${r.muon_lan} lần)`, r.muon_tien, 1),
      d('Phí tổ chức', r.phi_tc, 1), d('Thuế TNCN', r.thue, 1), d('Tạm ứng', r.tam_ung, 1), d('Khấu trừ khác', r.khac, 1),
      h('tr', {}, h('td', {}, h('b', {text: 'THỰC LĨNH'})), h('td', {class: 'so'}, h('b', {text: tien(r.thuc_linh)}))),
      d('Nhận ngày 10', r.dot10), d('Nhận ngày 15', r.dot15))));
  const nen = h('div', {class: 'phieu-nen'});
  const dong = () => { nen.remove(); document.body.classList.remove('dang-in'); };
  nen.append(h('div', {class: 'phieu-hop'}, phieu, h('div', {class: 'kho-nav'},
    h('button', {type: 'button', class: 'btn', text: '🖨 In phiếu', onclick: () => { document.body.classList.add('dang-in'); window.print(); document.body.classList.remove('dang-in'); }}),
    h('button', {type: 'button', class: 'btn sec', text: 'Đóng', onclick: dong}))));
  nen.addEventListener('click', e => { if (e.target === nen) dong(); });
  document.body.append(nen);
}
function luongCaiDat(khung, cfg, xong) {
  const L = {...cfg.luong, vp_bp: [...cfg.luong.vp_bp]};
  // Ô số kèm đơn vị: tiền ghi 200.000 đ, còn lại ghi công / % / giờ / tháng
  const DV = {cs_cong: 'công', vp_cong: 'công', them_moc: 'công', them_cong: 'công', an_moc1: 'công', an_moc2: 'công', phi_moc: 'công', tv_cong: 'công',
    ot_he: 'lần', gio_ngay: 'giờ', bh_tl: '%', tv_tl: '%', tv_thang: 'tháng'};
  const o = (k, t) => {
    const dv = DV[k] || 'đ', laTien = dv === 'đ';
    const x = laTien ? h('input', {inputmode: 'numeric', value: L[k] === '' ? '' : tien(L[k]), oninput: e => { const v = e.target.value.replace(/\D/g, ''); L[k] = v === '' ? '' : +v; e.target.value = v === '' ? '' : tien(+v); }})
      : h('input', {type: 'number', step: 'any', value: L[k], oninput: e => { L[k] = e.target.value === '' ? '' : +e.target.value; }});
    return truong(t, h('div', {class: 'o-dv'}, x, h('span', {text: dv})));
  };
  const bo = ['Tele', 'Lễ tân', 'Tư vấn', 'Điều dưỡng', 'Bác sĩ', 'CSKH', 'Kế toán', 'Kho', 'Marketing', 'Quay dựng', 'HCNS', 'Quản lý', 'Khác'];
  const hopBp = bo.map(b => { const x = h('input', {type: 'checkbox', onchange: () => { L.vp_bp = bo.filter((_, i) => hopBp[i][0].checked); }}); x.checked = L.vp_bp.includes(b); return [x, h('label', {}, x, ' ' + b + '  ')]; });
  const bat = (k, t) => { const x = h('input', {type: 'checkbox', onchange: () => { L[k] = x.checked ? 1 : 0; }}); x.checked = !!L[k]; return h('label', {}, x, ' ' + t); };
  khung.prepend(card(h('h3', {text: 'Cài đặt lương'}),
    h('p', {class: 'muted', text: 'Bộ phận văn phòng (bỏ tích là cơ sở):'}), h('div', {}, ...hopBp.map(x => x[1])),
    h('div', {class: 'kho-nav'}, o('cs_cong', 'Công chuẩn cơ sở'), o('vp_cong', 'Công chuẩn văn phòng')),
    h('div', {class: 'kho-nav'}, o('them_moc', 'Làm đủ từ'), o('them_cong', 'thì cộng thêm'), bat('them_cs', 'Áp cho cơ sở'), bat('them_vp', 'Áp cho văn phòng')),
    h('div', {class: 'kho-nav'}, o('tn_nv', 'Thâm niên nhân viên (mỗi tháng)'), o('tn_ql', 'Thâm niên quản lý / bác sĩ (mỗi tháng)')),
    h('div', {class: 'kho-nav'}, o('an_moc1', 'Ăn trưa: làm từ'), o('an_tien1', 'được (mỗi tháng)'), o('an_moc2', 'làm từ'), o('an_tien2', 'được (mỗi tháng)')),
    h('div', {class: 'kho-nav'}, o('ot_he', 'Hệ số tăng ca'), o('gio_ngay', 'Giờ / ngày công')),
    h('div', {class: 'kho-nav'}, o('truc1', 'Trực ca 1 (mỗi ca)'), o('truc1_nghi', 'Ca 1 ngày nghỉ (mỗi ca)'), o('truc2', 'Trực ca 2 (mỗi ca)'), o('truc3', 'Trực ca 3 (mỗi ca)')),
    h('div', {class: 'kho-nav'}, o('bh_muc', 'Lương đóng BH mặc định'), o('bh_tl', 'Tỉ lệ BH người lao động')),
    h('div', {class: 'kho-nav'}, o('muon5', 'Muộn đến 5 phút (mỗi lần)'), o('muon10', 'đến 10 phút (mỗi lần)'), o('muon15', 'đến 15 phút (mỗi lần)'), o('muon_hon', 'quá 15 phút (mỗi lần)')),
    h('div', {class: 'kho-nav'}, o('phi_moc', 'Phí tổ chức khi làm trên'), o('phi_tien', 'Phí tổ chức (mỗi tháng)')),
    h('div', {class: 'kho-nav'}, o('tv_thang', 'Làm đủ'), o('tv_cong', 'thì hoàn công thử việc'), o('tv_tl', 'Lương thử việc (so với LC)')),
    nutGui('Lưu cài đặt lương', async () => { await api('POST', '/api/ns/cc/cfg', {ca: cfg.ca, an_han: cfg.an_han, cong_chuan: cfg.cong_chuan, tru_tre: cfg.tru_tre, luong: L}); await xong(); })));
}

async function nsVeKt(noi, g) {
  let thang = ccThangNay(), d, loc = 'thang';
  const khung = h('div', {});
  const tien0 = new Map();
  const tai = async () => {
    d = await api('GET', '/api/ns/kt?thang=' + thang);
    await Promise.all(d.ds.filter(k => k.env && !tien0.has(k.id)).map(async k => tien0.set(k.id, await nsMo(k.env).catch(() => ({})))));
  };
  const nvDs = (await api('GET', '/api/ns')).nv;
  const oThang = h('input', {type: 'month', value: thang, onchange: async () => { thang = oThang.value || ccThangNay(); await tai(); ve(); }});
  const veForm = (mau = {}) => {
    const oNv = h('select', {}, h('option', {value: '', text: '-- chọn nhân sự --'}), nvDs.filter(n => n.trang_thai !== 'nghi').map(n => h('option', {value: n.id, text: `${n.ho_ten} (${n.bo_phan || ''})`})));
    oNv.value = mau.nv_id || '';
    const oLoai = h('select', {}, h('option', {value: 'kl', text: 'Kỷ luật'}), h('option', {value: 'khen', text: 'Khen thưởng'})); oLoai.value = mau.loai || 'kl';
    const oHt = h('select', {}), oTien = oTienNs(), oNgay = h('input', {type: 'date', value: homNay()}), oTl = h('input', {type: 'month', value: thang});
    const oLy = h('input', {value: mau.ly_do || '', placeholder: 'Lý do ngắn, vd Đi trễ 5 lần trong tháng'}), oCt = h('textarea', {rows: 3, placeholder: 'Nội dung chi tiết, biên bản (chỉ chủ và HCNS đọc được)'});
    const oTienDong = h('div', {}, truong('Số tiền (đồng)', oTien));
    const doiLoai = () => { oHt.replaceChildren(...d.hinh_thuc[oLoai.value].map(t => h('option', {value: t, text: t}))); oHt.value = mau.hinh_thuc || d.hinh_thuc[oLoai.value][0]; doiHt(); };
    const doiHt = () => { oTienDong.style.display = ['Thưởng tiền', 'Trừ thưởng'].includes(oHt.value) ? '' : 'none'; };
    oLoai.onchange = () => { mau = {}; doiLoai(); }; oHt.onchange = doiHt; doiLoai();
    khung.prepend(card(h('h3', {text: 'Lập khen thưởng / kỷ luật'}),
      h('div', {class: 'kho-nav'}, truong('Nhân sự', oNv), truong('Loại', oLoai), truong('Hình thức', oHt), truong('Ngày', oNgay)),
      oTienDong, truong('Tính vào bảng lương tháng', oTl, 'Khoản tiền sẽ tự vào bảng lương tháng này.'), truong('Lý do', oLy), truong('Chi tiết', oCt),
      h('p', {class: 'hint', text: 'Lưu ý luật: Bộ luật Lao động 2019 (Điều 127) cấm phạt tiền, cắt lương thay cho kỷ luật. Muốn trừ tiền thì dùng "Trừ thưởng", tức trừ vào khoản thưởng đã ghi trong quy chế. Kỷ luật từ Khiển trách trở lên cần họp xử lý có mặt nhân sự và lập biên bản.'}),
      nutGui('Lưu', async () => {
        const so_tien = ['Thưởng tiền', 'Trừ thưởng'].includes(oHt.value) ? +oTien.value.replace(/\D/g, '') || 0 : 0;
        if (['Thưởng tiền', 'Trừ thưởng'].includes(oHt.value) && !so_tien) throw new Error('Ghi số tiền');
        const env = await nsNiem({so_tien, chi_tiet: oCt.value.trim()}, g.pub);
        await api('POST', '/api/ns/kt', {nv_id: +oNv.value, loai: oLoai.value, hinh_thuc: oHt.value, ngay: oNgay.value, thang_luong: so_tien ? oTl.value : null, ly_do: oLy.value, env});
        await tai(); ve();
      })));
  };
  const ve = () => {
    const ds = d.ds.filter(k => loc === 'tat' || (k.ngay || '').slice(0, 7) === thang || k.thang_luong === thang);
    const demNv = new Map(); for (const k of d.ds) if (!k.huy && k.loai === 'kl') demNv.set(k.nv_id, (demNv.get(k.nv_id) || 0) + 1);
    const oLoc = h('select', {onchange: e => { loc = e.target.value; ve(); }}, h('option', {value: 'thang', text: 'Trong tháng'}), h('option', {value: 'tat', text: 'Tất cả'})); oLoc.value = loc;
    const timNv = ten => { const b = boDauNs(ten); return nvDs.find(n => n.trang_thai !== 'nghi' && (boDauNs(n.ho_ten) === b || boDauNs(n.ho_ten).endsWith(' ' + b))); };
    khung.replaceChildren(
      card(h('div', {class: 'kho-nav'}, oThang, oLoc, d.sua_duoc ? h('button', {type: 'button', class: 'btn small', text: '+ Lập khen thưởng / kỷ luật', onclick: () => veForm()}) : null),
        ds.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Ngày', 'Nhân sự', 'Loại', 'Hình thức', 'Số tiền', 'Lý do', 'Kỷ luật đã có', 'Người lập', ''].map(t => h('th', {text: t})))),
          h('tbody', {}, ds.map(k => { const x = tien0.get(k.id) || {}; return h('tr', {class: k.huy ? 'muted' : ''},
            h('td', {text: nsNgay(k.ngay)}), h('td', {}, h('b', {text: k.ho_ten || '?'}), h('div', {class: 'muted', text: k.bo_phan || ''})),
            h('td', {}, h('span', {class: k.loai === 'khen' ? 'tag-ok' : 'tag-thieu', text: k.loai === 'khen' ? 'Khen thưởng' : 'Kỷ luật'})), h('td', {text: k.hinh_thuc}),
            h('td', {class: 'so', text: x.so_tien ? (k.loai === 'kl' ? '-' : '') + tien(x.so_tien) + (k.thang_luong ? ` (lương ${k.thang_luong.slice(5)}/${k.thang_luong.slice(0, 4)})` : '') : ''}),
            h('td', {}, k.ly_do, x.chi_tiet ? h('div', {class: 'muted', text: x.chi_tiet}) : null, k.huy ? h('div', {class: 'err', text: 'Đã huỷ: ' + (k.huy_ly_do || '')}) : null),
            h('td', {class: 'so', text: k.loai === 'kl' ? String(demNv.get(k.nv_id) || 0) + ' lần' : ''}), h('td', {text: k.nguoi}),
            h('td', {}, d.sua_duoc && !k.huy ? h('button', {type: 'button', class: 'btn sec small', text: 'Huỷ', onclick: async () => {
              const ly = prompt('Lý do huỷ (ít nhất 5 ký tự):'); if (!ly) return;
              try { await api('POST', `/api/ns/kt/${k.id}/huy`, {ly_do: ly}); await tai(); ve(); } catch (e) { alert(e.message); } }}) : null)); }))))
          : h('p', {class: 'muted', text: 'Chưa có khen thưởng, kỷ luật nào trong khoảng này.'})),
      card(h('h3', {text: `Bị nhắc việc tháng ${thang.slice(5)}/${thang.slice(0, 4)}`}), h('p', {class: 'muted', text: 'Lấy từ tab Nhắc việc. Bấm "Lập kỷ luật" để điền sẵn người và lý do.'}),
        d.nhac.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'kho-bang'}, h('thead', {}, h('tr', {}, ...['Người', 'Bộ phận', 'Số lần nhắc', 'Số lỗi', ''].map(t => h('th', {text: t})))),
          h('tbody', {}, d.nhac.map(x => h('tr', {}, h('td', {text: x.nguoi}), h('td', {text: x.bo_phan}), h('td', {class: 'so', text: String(x.nhac)}), h('td', {class: 'so', text: String(x.loi || 0)}),
            h('td', {}, d.sua_duoc && x.loi ? h('button', {type: 'button', class: 'btn sec small', text: 'Lập kỷ luật', onclick: () => {
              const nv = timNv(x.nguoi); veForm({nv_id: nv?.id, loai: 'kl', hinh_thuc: 'Nhắc nhở', ly_do: `Bị nhắc ${x.nhac} lần, ${x.loi} lỗi trong tháng ${thang.slice(5)}/${thang.slice(0, 4)}`}); window.scrollTo(0, 0); }}) : null))))))
          : h('p', {class: 'muted', text: 'Tháng này chưa ai bị nhắc.'})));
  };
  await tai(); ve();
  return khung;
}
function oTienNs() {
  const el = h('input', {inputmode: 'numeric', placeholder: 'vd 500.000'});
  el.addEventListener('input', () => { const v = el.value.replace(/\D/g, ''); el.value = v ? Number(v).toLocaleString('vi-VN') : ''; });
  return el;
}

// ---------- Báo cáo: chi phí ads (Meta) + SĐT (CRM) + doanh thu (app). Chủ và quản lý xem (26/12/2026) ----------
const tr = n => (n / 1e6).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + ' tr';
const chia = (a, b) => b ? a / b : null;
function soSanh(nay, truoc, nguoc) {
  if (truoc === null || truoc === undefined || nay === null) return '';
  if (!truoc) return nay ? 'kỳ trước 0' : '';
  const p = Math.round((nay - truoc) / truoc * 100);
  return `${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p)}% so kỳ trước` + (nguoc ? (p > 0 ? ' (xấu)' : p < 0 ? ' (tốt)' : '') : '');
}
function manBaoCaoNgay() {
  const kq = h('div', {});
  const f = h('form', {}, h('h3', {text: 'Theo khoảng ngày'}),
    h('p', {class: 'sub', text: 'Chi phí ads lấy thẳng từ Meta, SĐT lấy thẳng từ CRM (khách phát sinh), lịch hẹn, khách đến và doanh thu lấy từ app. Chỉ có số tổng, không có tên hay SĐT khách.'}), oKhoang());
  const xem = () => chay(f, async () => {
    const r = await api('GET', `/api/bao-cao?tu=${giaTri(f, 'tu')}&den=${giaTri(f, 'den')}`);
    const t = r.tong, p = r.truoc.tong;
    const giaSdt = chia(t.chi_phi, t.sdt), giaSdtTruoc = chia(p.chi_phi, p.sdt);
    const tlCp = chia(t.chi_phi, t.doanh_thu), tlCpTruoc = chia(p.chi_phi, p.doanh_thu);
    const o = (ten, gt, ss) => h('div', {}, h('span', {class: 'muted', text: ten}), h('b', {text: gt}), ss ? h('small', {class: 'muted', text: ss}) : null);
    const thieu = [!r.nguon_tt.meta && 'chưa nhập mã Meta (chủ vào Cài đặt)', !r.nguon_tt.crm && 'chưa kết nối CRM (chủ vào Cài đặt)',
      r.nguon_tt.meta?.loi && 'Meta đang lỗi đồng bộ', r.nguon_tt.crm?.loi && 'CRM đang lỗi đồng bộ'].filter(Boolean);
    const cap = [r.nguon_tt.meta?.dong_bo && `Meta cập nhật ${gio(r.nguon_tt.meta.dong_bo)}`, r.nguon_tt.crm?.dong_bo && `CRM cập nhật ${gio(r.nguon_tt.crm.dong_bo)}`].filter(Boolean);
    kq.replaceChildren(
      thieu.length ? h('div', {class: 'tag-thieu', text: 'Thiếu số: ' + thieu.join('; ')}) : null,
      h('p', {class: 'sub', text: `Kỳ ${nsNgay(r.tu)} - ${nsNgay(r.den)}, so với ${nsNgay(r.truoc.tu)} - ${nsNgay(r.truoc.den)}. ${cap.join(' · ')}`}),
      h('div', {class: 'tot'},
        o('Chi phí ads', tr(t.chi_phi), soSanh(t.chi_phi, p.chi_phi)),
        o('SĐT (CRM)', tien(t.sdt), soSanh(t.sdt, p.sdt)),
        o('Giá 1 SĐT', giaSdt === null ? '-' : tien(Math.round(giaSdt)) + ' đ', soSanh(giaSdt, giaSdtTruoc, true)),
        o('Doanh thu', tr(t.doanh_thu), soSanh(t.doanh_thu, p.doanh_thu)),
        o('CP ads / doanh thu', tlCp === null ? '-' : Math.round(tlCp * 100) + '%', soSanh(tlCp, tlCpTruoc, true))),
      h('div', {class: 'tot'},
        o('Mess (Meta)', tien(t.mess), soSanh(t.mess, p.mess)),
        o('Lịch hẹn', tien(t.lich_hen), soSanh(t.lich_hen, p.lich_hen)),
        o('Khách đến', tien(t.khach_den), soSanh(t.khach_den, p.khach_den)),
        o('Khách đến / SĐT', t.sdt ? Math.round(t.khach_den / t.sdt * 100) + '%' : '-', '')),
      h('h3', {text: 'Theo ngày'}),
      bang([['Ngày', d => nsNgay(d.ngay)], ['Chi phí ads', d => d.chi_phi ? Math.round(d.chi_phi) : ''], ['Mess', d => d.mess || ''], ['SĐT', d => d.sdt || ''],
        ['Giá SĐT', d => d.sdt && d.chi_phi ? Math.round(d.chi_phi / d.sdt) : ''], ['Hẹn', d => d.lich_hen || ''], ['Đến', d => d.khach_den || ''],
        ['Doanh thu', d => d.doanh_thu || ''], ['CP/DT', d => d.doanh_thu && d.chi_phi ? Math.round(d.chi_phi / d.doanh_thu * 100) + '%' : '']], [...r.ngay].reverse()),
      r.tele.length ? h('div', {}, h('h3', {text: 'Theo tele'}),
        h('p', {class: 'sub', text: 'SĐT = số lượt CRM chia cho tele. Khách đến và doanh thu theo phiếu thu trong app.'}),
        bang([['Nhân viên', d => d.ten], ['SĐT nhận', d => d.sdt], ['Khách đến', d => d.khach_den], ['Đến/SĐT', d => d.sdt ? Math.round(d.khach_den / d.sdt * 100) + '%' : ''],
          ['Doanh thu', d => d.doanh_thu]], r.tele)) : null,
      r.tk.length ? h('div', {}, h('h3', {text: 'Theo TK quảng cáo'}),
        bang([['TK', d => d.tk], ['Nhóm', d => d.nhom], ['Chi phí', d => Math.round(d.chi_phi)], ['Mess', d => d.mess], ['Giá mess', d => d.mess ? Math.round(d.chi_phi / d.mess) : '']], r.tk)) : null,
      null);
  });
  f.append(nutGui('Xem', xem));
  setTimeout(xem, 0);
  return [card(f), card(kq)];
}
// Tiền dễ đọc: 1,45 tỷ / 352,3 tr / 850k
const tienGon = n => n === null || n === undefined ? '-' : Math.abs(n) >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tỷ'
  : Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + ' tr' : Math.abs(n) >= 1e3 ? Math.round(n / 1e3).toLocaleString('vi-VN') + 'k' : tien(Math.round(n));
const phanTram = x => x === null || x === undefined ? '-' : (x * 100).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '%';
const MAU_DG = {'Đạt': 'dg-xanh', 'Sát KPI': 'dg-vang', 'Cần theo dõi': 'dg-vang', 'Chậm tiến độ': 'dg-do', 'Thấp': 'dg-do', 'Cắt ads': 'dg-do'};
const dg = t => h('span', {class: 'dg ' + (MAU_DG[t] || 'dg-xam'), text: t});
const mauP = (p, nguoc) => p === null || p === undefined ? '' : (nguoc ? p <= 1 : p >= 1) ? 'dg-xanh' : (nguoc ? p <= 1.15 : p >= 0.85) ? 'dg-vang' : 'dg-do';
// bảng có ô màu: cột [tên, hàm trả về chuỗi | Node, căn phải?]
function bangBc(cot, dong, chan) {
  const o = (c, d) => { const v = c[1](d); return h('td', {class: c[2] ? 'n' : ''}, v instanceof Node ? v : String(v ?? '')); };
  return h('div', {class: 'tbl bc-tbl'}, h('table', {}, h('thead', {}, h('tr', {}, cot.map(c => h('th', {text: c[0]})))),
    h('tbody', {}, dong.map(d => h('tr', {}, cot.map(c => o(c, d)))), chan ? h('tr', {class: 'bc-tong'}, cot.map(c => o(c, chan))) : null)));
}
function manBaoCao() {
  document.body.classList.add('rong');
  if (S.me.role === 'lead') return manBaoCaoThang();
  let che = 'thang';
  const vung = h('div', {}), nut = h('div', {class: 'actions'});
  const ve = async () => {
    nut.replaceChildren(...[['thang', 'Theo tháng (KPI)'], ['ngay', 'Theo ngày'], ...(S.me.role === 'chu' ? [['kpi', 'Sửa KPI tháng']] : [])].map(([k, t]) =>
      h('button', {type: 'button', class: 'btn small' + (che === k ? '' : ' sec'), text: t, onclick: () => { che = k; ve(); }})));
    const x = che === 'thang' ? manBaoCaoThang() : che === 'ngay' ? manBaoCaoNgay() : await manSuaKpi();
    vung.replaceChildren(...[x].flat());
  };
  ve();
  return [card(h('h2', {text: 'Báo cáo'}), nut), vung];
}
function manBaoCaoThang() {
  const kq = h('div', {}, h('p', {class: 'sub', text: 'Đang tính...'}));
  const thang = h('input', {type: 'month', value: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)});
  const xem = async () => {
    try { veBcThang(kq, await api('GET', '/api/bao-cao/thang?thang=' + thang.value)); }
    catch (e) { kq.replaceChildren(loi(e.message)); }
  };
  thang.addEventListener('change', xem);
  setTimeout(xem, 0);
  return [card(h('h2', {text: S.me.role === 'lead' ? 'Báo cáo team' : 'Báo cáo tháng'}), truong('Tháng', thang)), kq];
}
function veBcThang(kq, r) {
  const nt = r.nguon_tt, thieu = [!nt.meta && 'chưa nối Meta', !nt.crm && 'chưa nối CRM', nt.meta?.loi && 'Meta đang lỗi đồng bộ', nt.crm?.loi && 'CRM đang lỗi đồng bộ',
    r.tk_chua_nhom && `${r.tk_chua_nhom} TK ads chưa gán nhóm Trĩ / Cô bé (chủ vào Cài đặt, mục Meta) nên chi phí của chúng nằm ở dòng "Chưa gán nhóm"`,
    S.me.role === 'chu' && !r.kpi_luu && 'KPI tháng này chưa lưu, đang dùng KPI tháng gần nhất (bấm Sửa KPI tháng để chốt)'].filter(Boolean);
  const cap = [nt.meta?.dong_bo && `Meta ${gio(nt.meta.dong_bo)}`, nt.crm?.dong_bo && `CRM ${gio(nt.crm.dong_bo)}`].filter(Boolean).join(' · ');
  const k = Object.fromEntries(r.kpi.map(x => [x.ten.split(' (')[0], x]));
  const o = (ten, gt, phu, lop) => h('div', {class: lop || ''}, h('span', {class: 'muted', text: ten}), h('b', {text: gt}), phu ? h('small', {class: 'muted', text: phu}) : null);
  const dt = k['Doanh thu'], cp = k['CP QC'], sdt = k['SĐT'], kh = k['Khách đến'];
  const tongDv = r.dv?.find(x => x.dv === 'Tổng');
  const tom = h('div', {class: 'tot'},
    o('Doanh thu', tienGon(dt.dat), dt.muc ? `${phanTram(dt.p)} mục tiêu · luỹ kế ${phanTram(dt.p_luy_ke)}` : ''),
    o('Chi phí QC', tienGon(cp.dat), cp.muc ? `trần ${tienGon(cp.muc)}` : ''),
    o('CP / doanh thu', phanTram(dt.dat ? cp.dat / dt.dat : null), `đạt ≤ ${phanTram(r.cai_dat.cp_dat)}`),
    o('SĐT', tien(sdt.dat), sdt.muc ? `${phanTram(sdt.p)} mục tiêu` : ''),
    tongDv ? o('Giá / SĐT', tienGon(tongDv.gia), '') : null,
    o('Khách đến', tien(kh.dat), kh.muc ? `${phanTram(kh.p)} mục tiêu · chuyển đổi ${phanTram(sdt.dat ? kh.dat / sdt.dat : null)}` : ''));
  const bangKpi = bangBc([['Chỉ tiêu', x => x.ten], ['Mục tiêu', x => x.muc ? tienGon(x.muc).replace(/^(\d+)$/, '$1') : '-', 1], ['Đã đạt', x => x.ten.startsWith('SĐT') || x.ten.startsWith('Khách') ? tien(x.dat) : tienGon(x.dat), 1],
    ['Còn lại', x => x.con === null ? '-' : x.ten.startsWith('SĐT') || x.ten.startsWith('Khách') ? tien(x.con) : tienGon(x.con), 1],
    ['% hoàn thành', x => h('span', {class: 'dg ' + mauP(x.p_luy_ke ?? x.p, x.nguoc), text: phanTram(x.p)}), 1],
    ['Cần mỗi ngày còn lại', x => x.can_ngay === null ? '' : x.ten.startsWith('SĐT') || x.ten.startsWith('Khách') ? tien(x.can_ngay) : tienGon(x.can_ngay), 1],
    ['KPI luỹ kế hôm nay', x => x.luy_ke === null ? '' : x.ten.startsWith('SĐT') || x.ten.startsWith('Khách') ? tien(x.luy_ke) : tienGon(x.luy_ke), 1],
    ['% so luỹ kế', x => x.p_luy_ke === null ? '' : h('span', {class: 'dg ' + mauP(x.p_luy_ke, x.nguoc), text: phanTram(x.p_luy_ke)}), 1]], r.kpi);
  const tele = r.tele;
  const bangTele = bangBc([['Telesale', x => x.ten + (x.co_kpi ? '' : ' (ngoài DS KPI)')], ['Team', x => x.team], ['Dịch vụ', x => x.dv], ['SĐT nhận', x => tien(x.sdt), 1],
    ['CP QC phân bổ', x => tienGon(x.cp), 1], ['Khách đến', x => tien(x.khach), 1], ['Chuyển đổi', x => phanTram(x.cd), 1], ['Doanh thu', x => tienGon(x.dt), 1],
    ['KPI doanh số', x => x.kpi_ds ? tienGon(x.kpi_ds) : '-', 1], ['% KPI DT luỹ kế', x => x.p_dt === null ? '-' : h('span', {class: 'dg ' + mauP(x.p_dt), text: phanTram(x.p_dt)}), 1],
    ['% KPI SĐT luỹ kế', x => x.p_sdt === null ? '-' : phanTram(x.p_sdt), 1], ['CP / DT', x => phanTram(x.cp_dt), 1],
    ['Đánh giá DT', x => dg(x.dg_dt)], ['Đánh giá chuyển đổi', x => dg(x.dg_cd)], ['Đánh giá CP', x => dg(x.dg_cp)]], tele);
  const bangTeam = bangBc([['Team', x => x.team], ['Số người', x => x.so_nguoi, 1], ['SĐT', x => tien(x.sdt), 1], ['Khách đến', x => tien(x.khach), 1], ['Chuyển đổi', x => phanTram(x.cd), 1],
    ['Doanh thu', x => tienGon(x.dt), 1], ['KPI doanh số', x => tienGon(x.kpi_ds), 1], ['% KPI luỹ kế', x => h('span', {class: 'dg ' + mauP(x.p_dt), text: phanTram(x.p_dt)}), 1],
    ['CP phân bổ', x => tienGon(x.cp), 1], ['CP / DT', x => phanTram(x.cp_dt), 1], ['Đánh giá CP', x => dg(x.dg)]], r.teams);
  kq.replaceChildren(
    card(h('p', {class: 'sub', text: `Tháng ${r.thang.slice(5)}/${r.thang.slice(0, 4)}, số tính đến ${nsNgay(r.den)} (${r.ngay_qua}/${r.so_ngay} ngày${r.con_ngay ? `, còn ${r.con_ngay} ngày tính cả hôm nay` : ''})${r.team ? ' · Team ' + r.team : ''}. ${cap ? 'Cập nhật: ' + cap : ''}`}),
      thieu.length ? h('div', {class: 'tag-thieu', text: 'Lưu ý: ' + thieu.join('; ')}) : null, tom),
    card(h('h3', {text: r.team ? 'KPI team - trừ dần' : 'KPI tháng - trừ dần'}), bangKpi,
      h('p', {class: 'sub', text: '"KPI luỹ kế hôm nay" = mục tiêu tháng x số ngày đã qua / số ngày trong tháng. % so luỹ kế từ 100% trở lên là đúng tiến độ (riêng chi phí thì dưới 100% mới tốt).'})),
    r.dv ? card(h('h3', {text: '1. Theo dịch vụ: giá SĐT thực tế'}),
      bangBc([['Dịch vụ', x => x.dv], ['Chi phí QC', x => tienGon(x.cp), 1], ['SĐT trực page', x => tien(x.sdt), 1], ['Giá/SĐT thực tế', x => tienGon(x.gia), 1],
        ['Giá/SĐT kế hoạch', x => x.gia_kh ? tienGon(x.gia_kh) : '', 1], ['SĐT tele nhận', x => tien(x.sdt_tele), 1],
        ['Đối chiếu page - tele', x => x.chua_chia > 0 ? `${tien(x.chua_chia)} SĐT chưa chia` : x.chua_chia < 0 ? `tele nhận thừa ${tien(-x.chua_chia)} (chia lại / chia trùng)` : 'Khớp'],
        ['Khách đến', x => tien(x.khach), 1], ['Doanh thu', x => tienGon(x.dt), 1], ['CP / DT', x => phanTram(x.cp_dt), 1], ['Đánh giá', x => dg(x.dg)]], r.dv.filter(x => x.dv !== 'Tổng'), r.dv.find(x => x.dv === 'Tổng')),
      h('p', {class: 'sub', text: `Chi phí QC = tiền Meta x ${String(r.cai_dat.he_so).replace('.', ',')} (tiền báo cáo). SĐT trực page lấy từ CRM theo cơ sở; SĐT tele nhận là số lượt CRM chia cho phòng Telesales.`})) : null,
    r.teams.length > 1 ? card(h('h3', {text: '2. Theo team'}), bangTeam) : null,
    card(h('h3', {text: (r.dv ? '3' : '2') + '. Từng telesale'}), bangTele,
      h('p', {class: 'sub', text: `SĐT nhận theo CRM. Khách đến và doanh thu theo app (khách có phiếu thu, mỗi khách tính 1 lần; phiếu ghi 2 tele thì chia đôi doanh thu). CP phân bổ = SĐT nhận x giá SĐT thực tế của dịch vụ. Chuyển đổi đạt khi từ ${phanTram(r.cai_dat.cd_kpi)}; CP/DT đạt khi ≤ ${phanTram(r.cai_dat.cp_dat)}, trên ${phanTram(r.cai_dat.cp_cat)} là cắt ads.`})));
}
async function manSuaKpi() {
  const thang = h('input', {type: 'month', value: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)});
  const vung = h('div', {});
  const so = (v, ph) => { const el = h('input', {inputmode: 'numeric', value: v ? Number(v).toLocaleString('vi-VN') : '', placeholder: ph || '0'}); el.addEventListener('input', () => { const d = el.value.replace(/\D/g, ''); el.value = d ? Number(d).toLocaleString('vi-VN') : ''; }); return el; };
  const docSo = el => Number(String(el.value).replace(/\D/g, '')) || 0;
  const pt = v => h('input', {inputmode: 'decimal', value: String(Math.round(v * 1000) / 10).replace('.', ',')});
  const docPt = el => (parseFloat(String(el.value).replace(',', '.')) || 0) / 100;
  const tai = async () => {
    const {kpi: k} = await api('GET', '/api/chu/bc-kpi?thang=' + thang.value);
    const g = {he: h('input', {inputmode: 'decimal', value: String(k.he_so).replace('.', ',')}), cpDat: pt(k.cp_dat), cpCat: pt(k.cp_cat), cd: pt(k.cd_kpi),
      giaTri: so(k.gia?.['Trĩ']), giaCb: so(k.gia?.['Cô bé']), sdt: so(k.muc_tieu?.sdt), khach: so(k.muc_tieu?.khach), dt: so(k.muc_tieu?.doanh_thu), bill: so(k.muc_tieu?.bill)};
    const dong = [];
    const ds = h('div', {});
    const themDong = t => {
      const x = {ten: h('input', {value: t.ten || '', placeholder: 'Họ tên đúng như CRM'}), dv: h('select', {}, ['Trĩ', 'Cô bé', 'Khác'].map(v => h('option', {value: v, text: v, selected: v === (t.dv || 'Trĩ')}))),
        team: h('input', {value: t.team || '', placeholder: 'vd Thơm'}), ds: so(t.ds), sdt: so(t.sdt), khach: so(t.khach)};
      const el = h('tr', {}, ...[x.ten, x.dv, x.team, x.ds, x.sdt, x.khach].map(i => h('td', {}, i)),
        h('td', {}, h('button', {type: 'button', class: 'btn small sec', text: 'Xoá', onclick: () => { el.remove(); dong.splice(dong.indexOf(x), 1); }})));
      dong.push(x); ds.querySelector('tbody').append(el);
    };
    ds.append(h('div', {class: 'tbl'}, h('table', {}, h('thead', {}, h('tr', {}, ['Họ tên', 'Dịch vụ', 'Team', 'KPI doanh số', 'KPI SĐT', 'KPI khách', ''].map(t => h('th', {text: t})))), h('tbody', {}))));
    for (const t of k.tele || []) themDong(t);
    vung.replaceChildren(
      k.luu ? null : h('p', {class: 'tag-thieu', text: 'Tháng này chưa lưu KPI: đang hiện KPI tháng gần nhất. Sửa rồi bấm Lưu để chốt cho tháng này.'}),
      h('h3', {text: 'Mục tiêu cả phòng'}),
      h('div', {class: 'row'}, h('div', {}, truong('Doanh thu', g.dt)), h('div', {}, truong('SĐT', g.sdt))),
      h('div', {class: 'row'}, h('div', {}, truong('Khách đến', g.khach)), h('div', {}, truong('Đầu bill TB', g.bill))),
      h('h3', {text: 'Cài đặt tính'}),
      h('div', {class: 'row'}, h('div', {}, truong('Hệ số tiền báo cáo', g.he, 'Tiền Meta x hệ số, vd 1,25')), h('div', {}, truong('Chuyển đổi KPI (%)', g.cd))),
      h('div', {class: 'row'}, h('div', {}, truong('CP/DT đạt khi ≤ (%)', g.cpDat)), h('div', {}, truong('Cắt ads khi CP/DT > (%)', g.cpCat))),
      h('div', {class: 'row'}, h('div', {}, truong('Giá SĐT kế hoạch Trĩ', g.giaTri)), h('div', {}, truong('Giá SĐT kế hoạch Cô bé', g.giaCb))),
      h('h3', {text: 'KPI từng telesale'}), h('p', {class: 'sub', text: 'Lead chỉ xem được người cùng tên team với tài khoản lead. Tele có KPI 0 vẫn hiện số thực tế.'}), ds,
      h('button', {type: 'button', class: 'btn small sec', text: '+ Thêm telesale', onclick: () => themDong({})}),
      nutGui('Lưu KPI tháng ' + thang.value.slice(5) + '/' + thang.value.slice(0, 4), async () => {
        await api('POST', '/api/chu/bc-kpi', {thang: thang.value, kpi: {he_so: parseFloat(g.he.value.replace(',', '.')) || 1, cp_dat: docPt(g.cpDat), cp_cat: docPt(g.cpCat), cd_kpi: docPt(g.cd),
          gia: {'Trĩ': docSo(g.giaTri), 'Cô bé': docSo(g.giaCb)}, muc_tieu: {sdt: docSo(g.sdt), khach: docSo(g.khach), doanh_thu: docSo(g.dt), bill: docSo(g.bill)},
          tele: dong.map(x => ({ten: x.ten.value.trim(), dv: x.dv.value, team: x.team.value.trim(), ds: docSo(x.ds), sdt: docSo(x.sdt), khach: docSo(x.khach)})).filter(x => x.ten)}});
        alert('Đã lưu KPI tháng ' + thang.value); await tai();
      }));
  };
  thang.addEventListener('change', () => tai().catch(e => vung.replaceChildren(loi(e.message))));
  await tai();
  return [card(h('h2', {text: 'Sửa KPI tháng'}), truong('Tháng', thang), vung)];
}
function khungMeta() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'}), dsBm = h('div', {}), dsTk = h('div', {});
  const oMa = nhap('meta_token', {type: 'password', placeholder: 'Dán mã người dùng hệ thống của BM (chỉ ads_read)'});
  const oTen = nhap('meta_ten', {placeholder: 'Tên BM (vd BM Trĩ 2), để trống tự đặt'});
  const ve = () => api('GET', '/api/chu/meta').then(r => {
    const tenBm = new Map((r.ma || []).map(x => [x.id, x.ten]));
    tt.textContent = r.co ? `${r.dong_bo ? 'Đồng bộ gần nhất ' + gio(r.dong_bo) + '.' : 'Đang đồng bộ lần đầu (lấy bù 2 tháng).'}${r.loi ? ' Lỗi: ' + r.loi : ''}` : 'Chưa có mã Meta.';
    dsBm.replaceChildren(...(r.ma || []).map(x => h('div', {class: 'row'},
      h('span', {text: `${x.ten}: ${x.so_tk} TK, lưu ${gio(x.luc)}${x.loi ? ' (lỗi: ' + x.loi + ')' : ''}`}),
      nutGui('Xoá BM', async () => { if (!confirm(`Xoá ${x.ten}? Các TK của BM này sẽ không tính vào báo cáo nữa.`)) return; await api('POST', '/api/chu/meta/xoa', {ma: x.id}); await ve(); }, true))));
    const tk = r.tk || [];
    dsTk.replaceChildren(...(tk.length ? [h('p', {class: 'sub', text: 'Bỏ tích TK không muốn tính vào báo cáo. Ô Nhóm ghi tuỳ ý (vd Trĩ, Cô bé) để xem chi phí theo nhóm.'})] : []),
      ...tk.map(t => h('div', {class: 'row', 'data-id': t.id}, h('label', {class: 'chk'}, h('input', {type: 'checkbox', checked: !t.bo, name: 'tinh'}),
        ` ${t.ten}${(r.ma || []).length > 1 ? ' [' + (tenBm.get(t.ma) || '') + ']' : ''}${t.tt !== 1 ? ' (TK không hoạt động)' : ''}`),
        h('input', {name: 'nhom', value: t.nhom || '', placeholder: 'Nhóm', autocomplete: 'off'}))));
  }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'Chi phí quảng cáo (Meta)'}),
    h('p', {class: 'sub', text: 'Mỗi BM một mã, tạo ở Meta Business > Người dùng hệ thống, chỉ quyền ads_read, không hết hạn. Có nhiều BM thì dán từng mã một rồi bấm Lưu. Mã chỉ lưu trên máy chủ app, không hiện lại sau khi lưu. Tự đồng bộ 30 phút một lần.'}),
    dsBm, truong('Thêm mã BM', oMa), truong('Tên BM', oTen), dsTk,
    h('div', {class: 'actions'}, nutGui('Lưu', async () => {
      const cauHinh = {};
      for (const d of dsTk.querySelectorAll('[data-id]')) cauHinh[d.dataset.id] = {bo: !d.querySelector('[name=tinh]').checked, nhom: d.querySelector('[name=nhom]').value};
      await api('POST', '/api/chu/meta', {token: oMa.value.trim() || undefined, ten: oTen.value.trim() || undefined, tk: cauHinh});
      oMa.value = ''; oTen.value = ''; await ve(); alert('Đã lưu.');
    }), nutGui('Đồng bộ ngay', async () => { await api('POST', '/api/chu/meta/dong-bo', {}); await ve(); }, true)), tt);
}
function khungCrm() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'}), cs = h('div', {});
  const bao = CRM_BAO[sessionStorage.getItem('crm_kq')]; sessionStorage.removeItem('crm_kq');
  const ve = () => api('GET', '/api/chu/crm').then(r => {
    tt.textContent = (bao ? bao + ' ' : '') + (r.co ? `Đã kết nối (${gio(r.luc)}). ${r.dong_bo ? 'Đồng bộ gần nhất ' + gio(r.dong_bo) + '.' : 'Đang đồng bộ lần đầu.'}${r.loi ? ' Lỗi: ' + r.loi : ''}` : 'Chưa kết nối CRM.') + (r.cho_den ? ` FasterCRM đang tạm chặn máy chủ app, app ngừng gọi tới ${gio(r.cho_den)}; sau giờ đó mới bấm Kết nối lại.` : '');
    cs.replaceChildren(h('p', {class: 'sub', text: 'Cơ sở tính SĐT:'}), ...Object.entries(r.ds_co_so).map(([id, ten]) =>
      h('div', {class: 'row'}, h('label', {class: 'chk'}, h('input', {type: 'checkbox', value: id, checked: r.co_so.includes(+id)}), ' ' + ten),
        h('select', {'data-cs': id}, ['Trĩ', 'Cô bé', 'Khác'].map(v => h('option', {value: v, text: 'Dịch vụ: ' + v, selected: v === (r.nhom_cs?.[id] || 'Khác')}))))));
  }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'SĐT từ CRM (FasterCRM)'}),
    h('p', {class: 'sub', text: 'Bấm Kết nối CRM, trang FasterCRM mở ra, đăng nhập tài khoản quản trị rồi bấm Cho phép. App chỉ xin quyền ĐỌC số liệu (customers.read, reports.read) và chỉ lấy số đếm, không lấy tên hay SĐT khách. Tự đồng bộ mỗi giờ.'}),
    cs, h('div', {class: 'actions'},
      nutGui('Kết nối CRM', async () => { const r = await api('POST', '/api/chu/crm/ket-noi', {}); location.href = r.url; }),
      nutGui('Lưu cơ sở', async () => { await api('POST', '/api/chu/crm', {co_so: [...cs.querySelectorAll('input:checked')].map(x => +x.value), nhom_cs: Object.fromEntries([...cs.querySelectorAll('select[data-cs]')].map(x => [x.dataset.cs, x.value]))}); await ve(); alert('Đã lưu.'); }, true),
      nutGui('Đồng bộ ngay', async () => { await api('POST', '/api/chu/crm/dong-bo', {}); await ve(); }, true),
      nutGui('Ngắt kết nối', async () => { if (!confirm('Ngắt kết nối CRM? Số đã lấy vẫn giữ.')) return; await api('POST', '/api/chu/crm/ngat', {}); await ve(); alert('Đã ngắt kết nối CRM. Số đã lấy vẫn giữ trong báo cáo.'); }, true)), tt);
}
function khungFc() {
  const tt = h('p', {class: 'sub', text: 'Đang kiểm tra...'}), cc = h('div', {}), zt = h('p', {class: 'sub', text: ''});
  const bao = FC_BAO[sessionStorage.getItem('fc_kq')]; sessionStorage.removeItem('fc_kq');
  const ve = () => api('GET', '/api/chu/fc').then(r => {
    tt.textContent = (bao ? bao + ' ' : '') + (r.co ? `Đã kết nối (${gio(r.luc)}).${r.loi ? ' Lỗi: ' + r.loi : ''}` : 'Chưa kết nối FasterChat.');
    const z = r.zl; zt.textContent = r.zl_dang ? 'Đang quét chat Zalo...' : z ? `Lần quét gần nhất ${gio(z.luc)}: ${z.tai_khoan} tài khoản Zalo, ${z.hoi_thoai} hội thoại 14 ngày (đọc mới ${z.doc_moi}), ${z.hen} khách hẹn (${z.hen_co_sdt} có SĐT CRM), ghép được ${z.khop} hội thoại, tóm tắt mới ${z.tom_moi}${z.bo_noi_bo ? `, bỏ ${z.bo_noi_bo} hội thoại nhiều SĐT (nội bộ)` : ''}${z.loi ? `, ${z.loi} lỗi` : ''}${z.loi_chinh ? '. Lỗi: ' + z.loi_chinh : ''}.` : 'Chưa quét lần nào.';
    cc.replaceChildren(...(r.cong_cu.length ? [h('details', {}, h('summary', {text: `FasterChat cho app dùng ${r.cong_cu.length} công cụ đọc`}), h('ul', {}, r.cong_cu.map(t => h('li', {}, h('b', {text: t.ten}), ' ' + t.mo_ta))))] : []));
  }, e => { tt.textContent = e.message; });
  ve();
  return card(h('h2', {text: 'Chat Zalo nhân sự (FasterChat)'}),
    h('p', {class: 'sub', text: 'Bấm Kết nối FasterChat, trang FasterChat mở ra, đăng nhập tài khoản quản trị rồi bấm Cho phép. App chỉ xin quyền ĐỌC. Mỗi 30 phút app quét chat Zalo 1-1 của 14 ngày gần nhất, ghép với khách có hẹn khi SĐT khách gửi trong chat trùng đúng SĐT trên CRM, rồi gửi nội dung chat (đã che SĐT, không gửi ảnh) sang Gemini tóm tắt. Tóm tắt hiện ở tab Khách hẹn, thẻ khách và Lịch hẹn team của lead tele.'}),
    h('div', {class: 'actions'},
      nutGui('Kết nối FasterChat', async () => { const r = await api('POST', '/api/chu/fc/ket-noi', {}); location.href = r.url; }),
      nutGui('Quét chat ngay', async () => { await api('POST', '/api/chu/fc/quet', {}); zt.textContent = 'Đang quét chat Zalo, vài phút sau bấm lại để xem số.'; }, true),
      nutGui('Ngắt kết nối', async () => { if (!confirm('Ngắt kết nối FasterChat?')) return; await api('POST', '/api/chu/fc/ngat', {}); await ve(); }, true)), tt, zt, cc);
}
const FC_BAO = {ok: 'Đã kết nối FasterChat.', 'tu-choi': 'Chưa kết nối: trên FasterChat chưa bấm Cho phép.', 'het-han': 'Lượt kết nối đã quá 10 phút, bấm Kết nối FasterChat lại.', loi: 'FasterChat không đổi được mã, bấm Kết nối FasterChat lại.'};
{ const k = new URLSearchParams(location.search).get('fc');
  if (k && FC_BAO[k]) { sessionStorage.setItem('fc_kq', k); history.replaceState(null, '', location.pathname); setTimeout(() => alert(FC_BAO[k]), 800); } }
const CRM_BAO = {ok: 'Đã kết nối CRM. Đang lấy số 2 tháng gần nhất, vài phút sau xem tab Báo cáo.', 'tu-choi': 'Chưa kết nối: trên CRM chưa bấm Cho phép.',
  'het-han': 'Lượt kết nối đã quá 10 phút, bấm Kết nối CRM lại.', loi: 'CRM không đổi được mã, bấm Kết nối CRM lại.',
  'bi-chan': 'FasterCRM đang tạm chặn máy chủ app vì gọi nhiều. App tự ngừng gọi 2 tiếng, sau đó anh bấm Kết nối CRM lại một lần (bấm liên tục sẽ bị chặn lâu hơn).'};
{ const k = new URLSearchParams(location.search).get('crm');
  if (k && CRM_BAO[k]) { sessionStorage.setItem('crm_kq', k); history.replaceState(null, '', location.pathname); setTimeout(() => alert(CRM_BAO[k]), 800); } }
