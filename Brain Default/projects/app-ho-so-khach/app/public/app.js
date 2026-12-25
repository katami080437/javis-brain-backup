// Giao diện App hồ sơ khách. Mọi nội dung phiếu được niêm phong NGAY TRÊN MÁY trước khi gửi.
import * as C from './crypto.js';
import * as GT from './giayto.js';

const $app = document.getElementById('app'), $nav = document.getElementById('nav'), $ai = document.getElementById('ai');
const S = {me: null, wrap: null, pubs: null, privChu: null, privLs: null};
const TEN_ROLE = {chu: 'Chủ', tele: 'Tele', letan: 'Lễ tân', bacsi: 'Bác sĩ', ketoan: 'Kế toán', quanly: 'Quản lý', kho: 'Kho / phòng mổ', cskh: 'CSKH', javis: 'Sheet kế toán'};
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
  if (((me.role === 'chu' || me.role === 'quanly') && !S.privChu) || (me.role === 'bacsi' && !S.privLs) || (me.role === 'cskh' && !S.csK) || (me.role === 'ketoan' && !S.kt)) {
    if (!S.wrap || !(await moKhoaCaNhan(k))) return manMoKhoa();
  }
  ({chu: manChu, tele: manTele, letan: manLeTan, ketoan: manKeToan, bacsi: manBacSi, quanly: manQuanLy, cskh: () => { if (!me.bg_token) return man(card(loi('Tài khoản CSKH chưa gắn form, báo chủ tạo lại.'))); location.replace(`/bg/${me.bg_token}#${hashCs(S.csK)}`); }, kho: () => khungThe([['Kho', manKho], ['Mật khẩu', () => manDoiMatKhau(false)]])})[me.role]();
}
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
    if (S.me.role === 'quanly') {
      if (!k.boc) throw new Error('Chưa được cấp khoá');
      S.privChu = await C.moBocKhoa(k.boc, S.wrap);
    }
    if (S.me.role === 'bacsi') {
      if (!k.boc) throw new Error('Chưa được cấp khoá lâm sàng');
      S.privLs = await C.moBocKhoa(k.boc, S.wrap);
    }
    return true;
  } catch { S.privChu = S.privLs = S.csK = S.kt = null; return false; }
}
async function dangXuat() {
  try { await api('POST', '/api/auth/logout'); } catch {}
  Object.assign(S, {me: null, wrap: null, pubs: null, privChu: null, privLs: null, csK: null});
  khoiDong();
}
// Rời máy quá 15 phút thì xoá khoá trong bộ nhớ (chủ, bác sĩ phải nhập lại mật khẩu)
let lanCuoi = Date.now();
for (const ev of ['click', 'keydown', 'touchstart']) document.addEventListener(ev, () => { lanCuoi = Date.now(); }, {passive: true});
setInterval(() => {
  if ((S.privChu || S.privLs) && Date.now() - lanCuoi > 15 * 60e3) { S.privChu = S.privLs = S.wrap = null; khoiDong(); }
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
    h('p', {class: 'sub', text: 'Khoá giải mã chỉ nằm trong bộ nhớ, tải lại trang hoặc rời máy 15 phút là phải nhập lại mật khẩu.'}),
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
    if (S.me.role === 'cskh' || S.me.role === 'ketoan') {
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
const ICON_TAB = {'Tra cứu': '🔎', 'Chờ ghép': '🧩', 'Nạp dữ liệu': '📥', 'Theo ngày': '📅', 'Ngày': '📅', 'Số tổng': '📊', 'Chấm ghi âm': '🎙️', 'Bàn giao': '🤝',
  'Kho': '📦', 'Đề xuất': '📝', 'Phiếu kho': '🧾', 'Thu chi': '💰', 'Cài đặt': '⚙️', 'Dịch vụ': '💉', 'Ghi hồ sơ': '📝', 'Khách đến': '🚶', 'Lịch hẹn': '🗓️', 'Mã KH': '🏷️',
  'Mật khẩu': '🔑', 'Nhân sự': '👥', 'Nhật ký': '📜', 'Số tiền': '💵', 'Thu tiền': '💳', 'Tiền khách của tôi': '💵', 'Người dùng': '👤'};
function khungThe(tabs) {
  let hien = 0;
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
    $nav.querySelector('.on')?.scrollIntoView({inline: 'center', block: 'nearest'});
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
  khungThe([['Tiền khách của tôi', manTienTele], S.me.tele_lich_hen ? ['Lịch hẹn', manNhanVien('tele')] : null].filter(Boolean));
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
function manLeTan() { khungThe([['Khách đến', manNhanVien('letan')], ['Phiếu kho', manPhieuKho]]); }
function manKeToan() { document.body.classList.add('rong'); khungThe([['Đối chiếu', manDoiChieu], ['Công nợ', manCongNo], ['Mật khẩu', () => manDoiMatKhau(false)]]); }
// ---------- Kế toán: danh sách khách còn nợ / đã ghi tiền nhưng chưa có bill ----------
function manCongNo() {
  const kq = h('div', {}), td = new TextDecoder();
  const giai = async e => { if (!e || !S.kt || e.kid !== S.kt.kid) return null; try { return JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, S.kt.K, C.unb64(e.ct)))); } catch { return null; } };
  const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khongDauVN(n).includes(x))?.[1]; if (v) return String(v); } return ''; };
  const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
  const ngayD = d => d ? d.split('-').reverse().join('/') : '';
  const homNayVN = new Date(Date.now() + 5 * 3600e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
  const tenLoai = x => x.buoc === 'dv' ? (x.vong === 2 ? 'Vòng 2' : 'Tư vấn vòng 1') : x.muc === 'san_pham' ? 'ĐD bán sản phẩm' : 'Điều dưỡng';
  const oTim = h('input', {type: 'search', placeholder: 'Tìm mã KH, tên khách, người thu...'});
  let loc = 'all', ds = [];
  const chip = h('div', {class: 'kho-nav'});
  const ve = () => {
    const q = khongDauVN(oTim.value.trim());
    const hien = ds.filter(d => (loc === 'all' || d.tt === loc || (loc === 'qua' && d.qua)) && (!q || khongDauVN(`${d.ma} ${d.ten} ${d.nguoi} ${d.tele}`).includes(q)));
    const dem = k => ds.filter(d => k === 'all' || d.tt === k || (k === 'qua' && d.qua)).length;
    chip.replaceChildren(...[['all', 'Tất cả'], ['no', 'Còn nợ'], ['qua', 'Quá hẹn thu'], ['bill', 'Chưa có bill']].map(([k, t]) => h('button', {type: 'button', class: 'btn small ' + (k === loc ? '' : 'sec'), text: `${t} (${dem(k)})`, onclick: () => { loc = k; ve(); }})));
    const tong = hien.reduce((a, d) => a + d.no, 0);
    kq.replaceChildren(
      h('div', {class: 'tot'}, h('div', {}, h('span', {class: 'muted', text: 'Số khoản'}), h('b', {text: String(hien.length)})), h('div', {}, h('span', {class: 'muted', text: 'Tổng còn phải thu'}), h('b', {text: vnd(tong) + ' đ'}))),
      hien.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
        h('thead', {}, h('tr', {}, ['Mã KH', 'Tên khách', 'Ngày phiếu', 'Khoản', 'Người thu', 'Tele', 'Tổng tiền', 'Đã thu', 'Cọc', 'Còn phải thu', 'Hẹn thu', 'Trạng thái'].map(t => h('th', {text: t})))),
        h('tbody', {}, hien.map(d => h('tr', {}, h('td', {text: d.ma}), h('td', {text: d.ten || '-'}), h('td', {text: ngayD(d.x.ngay)}), h('td', {text: d.loai}), h('td', {text: d.nguoi}), h('td', {text: d.tele || ''}),
          h('td', {class: 'so', text: vnd(d.tong)}), h('td', {class: 'so', text: d.daThu ? vnd(d.daThu) : '-'}), h('td', {class: 'so', text: d.coc ? vnd(d.coc) : '-'}), h('td', {class: 'so err', text: vnd(d.no)}),
          h('td', {class: d.qua ? 'err' : '', text: d.hen ? ngayD(d.hen) + (d.qua ? ' (quá hẹn)' : '') : '-'}), h('td', {text: d.tt === 'no' ? 'Còn nợ' : 'Đã ghi tiền, chưa có bill'}))),
          h('tr', {style: 'font-weight:700'}, h('td', {colspan: 9, text: `Tổng (${hien.length} khoản)`}), h('td', {class: 'so err', text: vnd(tong)}), h('td', {}), h('td', {}))))) : h('p', {class: 'muted', text: 'Không có khoản nào.'}));
  };
  oTim.addEventListener('input', ve);
  const tai = async () => {
    kq.replaceChildren(h('p', {class: 'muted', text: 'Đang tải và giải mã...'}));
    const r = await api('GET', '/api/kt/cong-no');
    if (r.kid && S.kt && r.kid !== S.kt.kid) return kq.replaceChildren(loi('Chủ đã đổi khoá bàn giao. Nhờ chủ vào tab Người dùng bấm Đặt lại mật khẩu cho tài khoản này để cấp khoá mới.'));
    ds = [];
    for (const x of r.ds) {
      const nd = await giai(x.env_k), thu = await giai(x.da_thu_k), g = await giai(x.cha_env);
      const tong = soT(lay1(nd, 'tong tien')), daThu = soT(lay1(nd, 'da thu')), coc = soT(lay1(nd, 'tien coc'));
      const no = x.con_no ? (soT(lay1(thu || nd, 'con no')) || Math.max(0, tong - daThu - coc)) : x.co_bill ? Math.max(0, tong - daThu - coc) : tong;
      const hen = x.hen_thu || lay1(nd, 'hen ngay thu', 'hen thu');
      ds.push({x, ma: chuanMa(nd?.ma_kh || g?.ma_kh || '?'), ten: lay1(g, 'ho ten', 'ten khach') || lay1(nd, 'ho ten', 'ten khach'), loai: tenLoai(x), nguoi: x.nguoi, tele: x.cha_buoc === 'tele' ? x.cha_nguoi : '',
        tong, daThu, coc, no, hen, tt: x.con_no ? 'no' : 'bill', qua: !!hen && /^\d{4}-\d{2}-\d{2}$/.test(hen) && hen < homNayVN});
    }
    ve();
  };
  setTimeout(() => tai().catch(e => kq.replaceChildren(loi(e.message))), 0);
  return [card(h('h2', {text: 'Danh sách công nợ'}), h('p', {class: 'sub', text: 'Khách tư vấn hoặc điều dưỡng ghi là thu sau / còn nợ mà chưa xác nhận thu đủ (1 năm gần nhất). Thu xong có bill thì khách tự rời danh sách. Số do nhân sự nhập ở form bàn giao.'}),
    chip, oTim, kq)];
}
// ---------- Kế toán: đối chiếu doanh thu bàn giao theo ngày (không nhập, không tính tay) ----------
function manDoiChieu() {
  let ngay = new Date(Date.now() + 5 * 3600e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
  const kq = h('div', {});
  const td = new TextDecoder();
  const giai = async e => { if (!e || e.kid !== S.kt.kid) return null; try { return JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, S.kt.K, C.unb64(e.ct)))); } catch { return null; } };
  const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khongDauVN(n).includes(x))?.[1]; if (v) return String(v); } return ''; };
  const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
  const ngayD = d => d ? d.split('-').reverse().join('/') : '';
  const TEN_LOAI = {le_tan: 'Phí lễ tân', dv1: 'Tư vấn vòng 1', dv2: 'Vòng 2', upsale: 'ĐD bán dịch vụ', san_pham: 'ĐD bán sản phẩm'};
  const tai = async () => {
    kq.replaceChildren(card('Đang tải và giải mã...'));
    const dl = await api('GET', '/api/kt/ngay?ngay=' + ngay);
    if (dl.kid && dl.kid !== S.kt.kid) return kq.replaceChildren(card(loi('Chủ đã đổi khoá bàn giao. Nhờ chủ vào tab Người dùng bấm Đặt lại mật khẩu cho tài khoản này để cấp khoá mới.')));
    for (const x of [...dl.ds, ...dl.thu_no]) { x.nd = await giai(x.env_k); x.thu = await giai(x.da_thu_k); }
    for (const x of dl.hoan) { x.nd = await giai(x.env_k); x.chi = await giai(x.chi_k); }
    const goc = new Map(dl.ds.filter(x => x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id)).map(x => [x.id, x]));
    // mỗi dòng = 1 phiếu có tiền
    const dong = [];
    for (const x of dl.ds) {
      const g = x.cha_id ? goc.get(x.cha_id) : (x.buoc === 'le_tan' ? x : null);
      const loai = x.buoc === 'le_tan' ? 'le_tan' : x.buoc === 'dv' ? (x.vong === 2 ? 'dv2' : 'dv1') : x.buoc === 'dd' && (x.muc === 'upsale' || x.muc === 'san_pham') ? x.muc : null;
      if (!loai) continue;
      const nd = x.nd, ma = chuanMa(nd?.ma_kh || g?.nd?.ma_kh || '?'), ten = lay1(g?.nd, 'ho ten', 'ten khach') || lay1(nd, 'ho ten', 'ten khach');
      let tong, daThu, coc = 0, ht, no = 0, hen = '', dvTen = '', xn = 0, pp = 0;
      if (loai === 'le_tan') { tong = x.co_bill ? soT(lay1(nd, 'so tien thu')) : 0; if (!tong) continue; daThu = tong; ht = lay1(nd, 'hinh thuc'); dvTen = lay1(nd, 'loai phi') || 'Phí'; }
      else {
        xn = soT(lay1(nd, 'tien xet nghiem')); pp = soT(lay1(nd, 'phu phi')); tong = soT(lay1(nd, 'tong tien')); daThu = soT(lay1(nd, 'da thu')); coc = soT(lay1(nd, 'tien coc')); ht = lay1(nd, 'hinh thuc');
        no = x.da_thu_luc ? 0 : x.con_no ? soT(lay1(x.thu || nd, 'con no')) : x.thu_sau && !x.co_bill ? tong : Math.max(0, tong - daThu - coc);
        hen = x.da_thu_luc ? '' : x.hen_thu || lay1(nd, 'hen ngay thu', 'hen thu'); dvTen = lay1(nd, 'dich vu chot', 'dich vu ban', 'dich vu', 'san pham');
        if (!tong && !daThu && !coc) continue;
      }
      dong.push({x, loai, ma, ten, tele: g?.buoc === 'tele' ? g.nguoi : '', le_tan: '', nguoi: x.nguoi, dv: dvTen, tong, daThu, coc, ht, no, hen, nd, xn, pp});
    }
    // điền tên lễ tân / tư vấn của khách vào từng dòng
    const theoGoc = new Map(); for (const x of dl.ds) if (x.cha_id) theoGoc.set(x.cha_id, [...(theoGoc.get(x.cha_id) || []), x]);
    for (const d of dong) { const gid = d.x.cha_id || d.x.id, con = theoGoc.get(gid) || []; d.le_tan = (con.find(y => y.buoc === 'le_tan') || (d.x.buoc === 'le_tan' ? d.x : null))?.nguoi || ''; d.tu_van = con.filter(y => y.buoc === 'dv').map(y => y.nguoi).filter((v, i, a) => a.indexOf(v) === i).join(', '); }
    // tổng hợp
    const cong = (m, k, v) => { if (!k) k = '(không qua tele)'; m.set(k, (m.get(k) || 0) + v); };
    const dtTele = new Map(), dtTv = new Map(), dtDd = new Map();
    let tongDv = 0, tongNo = 0, tongPhi = 0, tongSp = 0;
    for (const d of dong) {
      if (d.loai === 'le_tan') { tongPhi += d.tong; continue; }
      if (d.loai === 'san_pham') { tongSp += d.tong; cong(dtDd, d.nguoi, d.tong); tongNo += d.no; continue; }
      tongDv += d.tong; tongNo += d.no; cong(dtTele, d.tele, d.tong);
      if (d.loai === 'upsale') cong(dtDd, d.nguoi, d.tong); else cong(dtTv, d.nguoi, d.tong);
    }
    const thuNo = dl.thu_no.map(x => ({x, ma: chuanMa(x.nd?.ma_kh || '?'), ten: lay1(x.nd, 'ho ten', 'ten khach'), ngay: x.ngay, nguoi: x.da_thu_nguoi, tien: soT(lay1(x.thu, 'so tien')), ht: lay1(x.thu, 'hinh thuc')}));
    const hoan = dl.hoan.map(x => ({x, ma: chuanMa(x.nd?.ma_kh || '?'), tt: x.trang_thai, tien: x.trang_thai === 'da_hoan' ? soT(lay1(x.chi, 'da hoan')) : soT(lay1(x.nd, 'so tien hoan', 'xin hoan'))}));
    const da = dong.filter(d => d.x.dc_tt).length, lech = dong.filter(d => d.x.dc_tt === 'lech').length;
    const bangTong = (tieuDe, m) => m.size ? h('div', {}, h('b', {text: tieuDe}), h('table', {class: 'bang-tong'}, h('tbody', {}, [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => h('tr', {}, h('td', {text: k || '(trống)'}), h('td', {class: 'so', text: vnd(v) + ' đ'})))))) : null;
    // xem bill
    const xemBill = async (d, vung) => {
      vung.replaceChildren(h('div', {class: 'muted', text: 'Đang mở bill...'}));
      const r = await api('GET', '/api/kt/bill/' + d.x.id);
      if (!r.ds.length) return vung.replaceChildren(h('div', {class: 'muted', text: 'Không có ảnh bill cho kế toán (bill gửi trước khi có tài khoản kế toán chỉ chủ xem được).'}));
      const anh = [];
      for (const b of r.ds) try { const o = await C.moNiemPhong(b.env, 'kt', S.kt.priv); if (!String(o.src || '').startsWith('data:image/')) { anh.push(veTep0(o)); continue; } anh.push(h('a', {href: o.src, target: '_blank', title: 'Bấm để xem to'}, h('img', {src: o.src, alt: o.ten || 'bill', style: 'max-width:100%;max-height:320px;display:block;border:1px solid #e2e7ee;border-radius:8px'}))); } catch { anh.push(h('div', {class: 'err', text: 'Không mở được 1 ảnh'})); }
      vung.replaceChildren(h('div', {class: 'muted', text: `Bill (${anh.length} tệp), bấm ảnh để xem to:`}), h('div', {style: 'display:flex;flex-wrap:wrap;gap:8px;margin:6px 0'}, ...anh));
    };
    const oDc = d => {
      const v = h('div', {}), bill = h('div', {});
      const ghi = async (tt, ly_do) => { const r = await api('POST', '/api/kt/doi-chieu', {id: d.x.id, tt, ly_do}); Object.assign(d.x, {dc_tt: r.tt, dc_ly_do: r.ly_do, dc_nguoi: r.nguoi, dc_luc: r.luc}); ve(); };
      const ve = () => v.replaceChildren(
        d.x.dc_tt ? h('div', {class: d.x.dc_tt === 'khop' ? 'muted' : 'err', text: `${d.x.dc_tt === 'khop' ? 'ĐÃ KHỚP' : 'LỆCH: ' + d.x.dc_ly_do} (${d.x.dc_nguoi} ${gioPhut(d.x.dc_luc)})`}) : null,
        h('div', {class: 'row'}, nutGui('Khớp', () => ghi('khop')), nutGui('Lệch', async () => { const ly = prompt('Lệch thế nào? (vd bill 4.500.000, phiếu ghi 5.000.000)', d.x.dc_ly_do || ''); if (ly) await ghi('lech', ly); }, true),
          d.x.dc_tt ? nutGui('Bỏ đánh dấu', () => ghi(''), true) : null, d.x.so_bill ? nutGui(`Xem bill (${d.x.so_bill})`, async () => { if (bill.childNodes.length) return bill.replaceChildren(); await xemBill(d, bill); }, true) : (d.x.co_bill ? null : h('span', {class: 'muted', text: ' chưa có bill'}))), bill);
      ve(); return v;
    };
    const the1 = d => h('div', {class: 'ev ' + (d.x.dc_tt === 'khop' ? 'den' : d.x.dc_tt === 'lech' ? 'hen' : '')},
      h('b', {text: `${d.ma} · ${d.ten || '-'} · ${TEN_LOAI[d.loai]} · ${d.nguoi} ${gioPhut(d.x.luc)}`}),
      h('div', {class: 'muted', text: [d.tele ? 'Tele ' + d.tele : 'Không qua tele', d.le_tan ? 'Lễ tân ' + d.le_tan : '', d.tu_van ? 'Tư vấn ' + d.tu_van : ''].filter(Boolean).join(' · ')}),
      d.dv ? h('div', {}, h('span', {class: 'muted', text: 'Dịch vụ: '}), d.dv) : null,
      h('div', {text: [`Tổng ${vnd(d.tong)}`, d.daThu ? `Đã thu ${vnd(d.daThu)}` : '', d.coc ? `Cọc ${vnd(d.coc)}` : '', d.ht ? d.ht : '', d.no ? `CÒN NỢ ${vnd(d.no)}${d.hen ? ' hẹn ' + ngayD(d.hen) : ''}` : (d.x.da_thu_luc && d.x.thu_sau ? `Đã thu đủ (${d.x.da_thu_nguoi} ${gioPhut(d.x.da_thu_luc)})` : '')].filter(Boolean).join(' · ')}),
      oDc(d));
    const xuat = () => {
      const cot = ['Ngày', 'Mã KH', 'Tên khách', 'Loại', 'Người nhập', 'Tele', 'Lễ tân', 'Tư vấn', 'Dịch vụ', 'Tổng', 'Đã thu', 'Cọc', 'Hình thức', 'Còn nợ', 'Hẹn thu', 'Đối chiếu', 'Lý do lệch'];
      const hang = dong.map(d => [ngayD(ngay), d.ma, d.ten, TEN_LOAI[d.loai], d.nguoi, d.tele, d.le_tan, d.tu_van, d.dv, d.tong, d.daThu, d.coc, d.ht, d.no, ngayD(d.hen), d.x.dc_tt === 'khop' ? 'Khớp' : d.x.dc_tt === 'lech' ? 'Lệch' : '', d.x.dc_ly_do || '']);
      for (const t of thuNo) hang.push([ngayD(ngay), t.ma, t.ten, 'Thu nợ (phiếu ' + ngayD(t.ngay) + ')', t.nguoi, '', '', '', '', '', t.tien, '', t.ht, '', '', '', '']);
      for (const x of hoan) hang.push([ngayD(ngay), x.ma, '', x.tt === 'da_hoan' ? 'Đã hoàn tiền' : 'Chờ hoàn tiền', '', '', '', '', '', '', -x.tien, '', '', '', '', '', '']);
      const esc = v => { const t = String(v ?? ''); return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
      const csv = '\ufeff' + [cot, ...hang].map(r => r.map(esc).join(',')).join('\r\n');
      const a = h('a', {href: URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'})), download: `doi-chieu-${ngay}.csv`}); document.body.append(a); a.click(); a.remove();
    };
    // bảng theo khách: mỗi dòng 1 mã KH, doanh thu bóc theo từng khoản (giống bảng kế toán)
    const theoKh = new Map();
    for (const d of dong) {
      const k = d.ma; let r = theoKh.get(k);
      if (!r) theoKh.set(k, r = {ma: d.ma, ten: d.ten, tele: d.tele, le_tan: d.le_tan, tu_van: d.tu_van, phi: 0, coc: 0, dv1: 0, dv2: 0, upsale: 0, san_pham: 0, daThu: 0, no: 0, xn: 0, pp: 0, dv: [], ng: {}, ht: []});
      if (!r.ten && d.ten) r.ten = d.ten;
      if (d.loai === 'le_tan') r.phi += d.tong; else r[d.loai] += d.tong;
      r.coc += d.coc; r.daThu += d.daThu; r.no += d.no; r.xn += d.xn || 0; r.pp += d.pp || 0;
      const themNg = (k, v) => { if (v && d.nguoi && !(r.ng[k] ||= []).includes(d.nguoi)) r.ng[k].push(d.nguoi); };
      themNg(d.loai === 'le_tan' ? 'phi' : d.loai, d.tong); themNg('coc', d.coc); themNg('daThu', d.daThu); themNg('xn', d.xn); themNg('pp', d.pp);
      if (d.ht && !r.ht.includes(d.ht)) r.ht.push(d.ht);
      if (d.dv && d.loai !== 'le_tan') r.dv.push(d.dv);
    }
    const khs = [...theoKh.values()].map(r => ({...r, tong: r.phi + r.dv1 + r.dv2 + r.upsale + r.san_pham}));
    const COT_KH = [['Mã KH', r => r.ma], ['Tên khách', r => r.ten || ''], ['Tele', r => r.tele || ''],
      ['Phí lễ tân', r => r.phi, 'phi'], ['Cọc', r => r.coc, 'coc'], ['Tư vấn vòng 1', r => r.dv1, 'dv1'], ['Vòng 2', r => r.dv2, 'dv2'], ['ĐD bán dịch vụ', r => r.upsale, 'upsale'], ['Sản phẩm', r => r.san_pham, 'san_pham'],
      ['Trong đó: xét nghiệm', r => r.xn, 'xn'], ['Trong đó: phụ phí', r => r.pp, 'pp'],
      ['Tổng doanh thu', r => r.tong, 1], ['Đã thu', r => r.daThu, 'daThu'], ['Hình thức thu', r => r.ht.join(', ')], ['Còn nợ', r => r.no, 1]];
    const sum = f => khs.reduce((a, r) => a + (Number(f(r)) || 0), 0);
    const oSo = (v, dam, no, ng) => h('td', {class: 'so' + (no && v ? ' err' : ''), style: dam ? 'font-weight:700' : ''}, v ? vnd(v) : '-', v && ng?.length ? h('div', {class: 'ai-thu', text: ng.join(', ')}) : null);
    const bangKh = khs.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
      h('thead', {}, h('tr', {}, COT_KH.map(([t]) => h('th', {text: t, class: t === 'Dịch vụ' ? 'dv' : ''})))),
      h('tbody', {}, khs.map(r => h('tr', {}, COT_KH.map(([t, f, so]) => so ? oSo(f(r), t === 'Tổng doanh thu', t === 'Còn nợ', typeof so === 'string' ? r.ng[so] : null) : h('td', {text: f(r), class: t === 'Dịch vụ' ? 'dv' : ''})))),
        h('tr', {style: 'font-weight:700'}, COT_KH.map(([t, f, so], i) => so ? oSo(sum(f), true) : h('td', {text: i === 0 ? `Tổng (${khs.length} khách)` : ''})))))) : h('p', {class: 'muted', text: 'Chưa có khách có tiền trong ngày.'});
    const xuatKh = () => {
      const esc = v => { const t = String(v ?? ''); return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
      const hang = [['Ngày', ...COT_KH.map(c => c[0])], ...khs.map(r => [ngayD(ngay), ...COT_KH.map(c => c[1](r))])];
      const a = h('a', {href: URL.createObjectURL(new Blob(['\ufeff' + hang.map(x => x.map(esc).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'})), download: `bang-khach-${ngay}.csv`}); document.body.append(a); a.click(); a.remove();
    };
    kq.replaceChildren(
      card(h('h2', {text: `Ngày ${ngayD(ngay)}: ${dong.length} khoản thu · đã đối chiếu ${da}/${dong.length}${lech ? ` · ${lech} lệch` : ''}`}),
        h('div', {text: `Doanh thu dịch vụ ${vnd(tongDv)} đ · Phí lễ tân ${vnd(tongPhi)} đ · Sản phẩm ${vnd(tongSp)} đ · Còn nợ ${vnd(tongNo)} đ`}),
        thuNo.length ? h('div', {text: `Thu nợ phiếu ngày trước: ${vnd(thuNo.reduce((a, t) => a + t.tien, 0))} đ (${thuNo.length} khoản)`}) : null,
        hoan.length ? h('div', {text: `Hoàn tiền: ${hoan.map(x => `${x.ma} ${vnd(x.tien)} đ ${x.tt === 'da_hoan' ? 'đã hoàn' : 'chờ hoàn'}`).join(' · ')}`}) : null,
        bangTong('Doanh thu theo tele', dtTele), bangTong('Doanh thu theo tư vấn', dtTv), bangTong('Điều dưỡng bán (dịch vụ + sản phẩm)', dtDd),
        h('p', {class: 'muted', text: 'Công điều dưỡng: chờ chủ chốt đủ công thức, chưa tính. Số do nhân sự nhập ở form bàn giao, kế toán không sửa được; sai thì đánh Lệch và ghi lý do.'}),
        null),
      card(h('h2', {text: 'Bảng theo khách'}), h('p', {class: 'muted', text: 'Mỗi dòng 1 mã khách, tiền bóc theo từng khoản, dưới mỗi số là người thu. Còn nợ tô đỏ.'}), bangKh),
      card(h('h2', {text: 'Từng khoản thu'}), dong.length ? dong.map(the1) : h('p', {class: 'muted', text: 'Chưa có khoản thu nào trong ngày.'})),
      thuNo.length ? card(h('h2', {text: 'Thu nợ trong ngày (phiếu ngày trước)'}), thuNo.map(t => h('div', {class: 'ev'}, h('b', {text: `${t.ma} · ${t.ten || '-'} · phiếu ${ngayD(t.ngay)}`}), h('div', {text: `Thu ${vnd(t.tien)} đ · ${t.ht || ''} · ${t.nguoi || ''}`}), oDc({x: t.x})))) : null);
  };
  const oNgay = nhap('ngay', {type: 'date', value: ngay, onchange: e => { ngay = e.target.value; tai().catch(er => kq.replaceChildren(card(loi(er.message)))); }});
  setTimeout(() => tai().catch(er => kq.replaceChildren(card(loi(er.message)))), 0);
  return [card(h('h2', {text: 'Đối chiếu doanh thu'}), h('p', {class: 'sub', text: 'Số lấy từ form bàn giao của lễ tân, tư vấn, điều dưỡng. Kế toán chỉ đối chiếu với bill và sao kê: bấm Khớp hoặc Lệch từng khoản.'}), truong('Ngày làm việc', oNgay)), kq];
}
function manBacSi() { khungThe([['Ghi hồ sơ', manNhanVien('bacsi')], ['Tra cứu', manTraCuu], ['Phiếu kho', manPhieuKho], ['Mật khẩu', () => manDoiMatKhau(false)]]); }

// ---------- hiển thị phiếu đã giải mã ----------
const NHAN = {ma_kh: 'Mã KH', ho_ten: 'Họ tên', sdt: 'SĐT', nam_sinh: 'Năm sinh', gioi_tinh: 'Giới tính', cccd: 'CCCD', dia_chi: 'Địa chỉ',
  dich_vu: 'Dịch vụ', di_ung: 'Tiền sử, dị ứng', ghi_chu: 'Ghi chú', ngay_hen: 'Ngày hẹn', gio: 'Giờ', so_tien: 'Số tiền', hinh_thuc: 'Hình thức',
  noi_dung: 'Nội dung', so_hd: 'Số HĐ', chan_doan: 'Chẩn đoán', thu_thuat: 'Thủ thuật', don_thuoc: 'Đơn thuốc', tai_kham: 'Tái khám',
  ly_do_sua: 'Lý do sửa', sua_ma_phieu: 'Sửa phiếu', chu_thich: 'Chú thích', nguoi_gui_tg: 'Người gửi', ghep: 'Ghép', coc: 'Cọc', xn_gdvc: 'XN + GĐVC', nguon: 'Nguồn', trang_thai: 'Trạng thái', tele: 'Tele'};
const TIEN_K = new Set(['so_tien', 'coc', 'xn_gdvc']);
function oPhieu(p, nd, tenKhoa, priv) {
  const dong = Array.isArray(nd.truong) ? nd.truong.map(([k, v]) => h('div', {}, h('span', {class: 'muted', text: k + ': '}), String(v))) : Object.entries(nd).filter(([k, v]) => v !== '' && v != null && NHAN[k] && k !== 'ma_kh' && !(TIEN_K.has(k) && k !== 'so_tien' && !Number(v)))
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
  khungThe([['Tra cứu', manTraKhach], ['Chấm ghi âm', manChamGhiAm], ['Thu chi', manThuChi], ['Đề xuất', manDeXuat], ['Bàn giao', manBanGiao], ['Kho', manKho], ['Mật khẩu', () => manDoiMatKhau(false)]]);
}
function manChu() {
  khungThe([['Tra cứu', manTraKhach], ['Chờ ghép', manChoGhep], ['Nạp dữ liệu', manNapDuLieu], ['Theo ngày', manHoSo], ['Số tổng', manSoTong], ['Chấm ghi âm', manChamGhiAm], ['Thu chi', manThuChi], ['Đề xuất', manDeXuat], ['Bàn giao', manBanGiao], ['Kho', manKho], ['Nhật ký', manNhatKy], ['Nhân sự', manNhanSu], ['Cài đặt', manCaiDatChu]]);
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
  const bocCho = async (role, d) => role === 'bacsi' ? bocChoBacSi(d) : role === 'quanly' ? C.bocKhoa(S.privChu, d.wrap) : role === 'cskh' ? bocChoCs(d) : role === 'ketoan' ? bocChoKt(d) : undefined;
  const f = h('form', {}, h('h2', {text: 'Thêm nhân sự'}),
    truong('Tên đăng nhập', nhap('username', {required: true, autocapitalize: 'off', placeholder: 'vd letan.quay1'}), 'Chữ thường không dấu, số, dấu chấm'),
    truong('Vai trò', chon('role', ['quanly', 'cskh', 'letan', 'ketoan', 'bacsi', 'kho'], {required: true}), 'cskh: chăm sóc khách sau dịch vụ, nhận khách về mình, xem lịch sử dịch vụ không có tiền và SĐT, đặt lịch tái khám; mỗi máy mới phải nhập mã anh cấp · ketoan: chỉ đối chiếu doanh thu bàn giao theo ngày (tên khách, mã KH, tiền, ảnh bill), tick Khớp/Lệch, xuất Excel; không thấy SĐT, ảnh lâm sàng, ghi âm; mỗi máy mới phải nhập mã anh cấp · kho: lập phiếu đề xuất xuất kho và bấm Đã xuất, không xem được hồ sơ khách · quanly: tra cứu, xem và xuất hồ sơ mọi khách (đọc được cả SĐT, ảnh, ghi âm), không ghép, không nạp, không quản nhân sự; mỗi máy mới phải nhập mã anh cấp (bấm "Cấp mã đăng nhập") · letan: khách đến · ketoan: thu tiền · bacsi: hồ sơ điều trị. Tele xem tiền trên bảng team, không cần tài khoản.'),
    truong('Tên hiển thị', nhap('ten_hien')),
    h('input', {type: 'hidden', name: 'tele_crm'}));
  f.append(nutGui('Tạo tài khoản', () => chay(f, async () => {
    const pw = matKhauTam(), csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt), role = giaTri(f, 'role'), username = giaTri(f, 'username').toLowerCase();
    if (!role) throw new Error('Chọn vai trò');
    if (role === 'quanly' && !confirm('Tài khoản Quản lý đọc được TOÀN BỘ hồ sơ khách (SĐT, ảnh, ghi âm, video) giống anh. Khoá tài khoản thì người đó mất quyền vào app. Tạo?')) return;
    await api('POST', '/api/chu/users', {username, role, ten_hien: giaTri(f, 'ten_hien'), tele_crm: giaTri(f, 'tele_crm'), csalt, auth: d.auth,
      boc: await bocCho(role, d)});
    f.reset(); hienMk(username, pw);
    ds.replaceWith(ds = await veDs());
  })));
  const veDs = async () => {
    const {users} = await api('GET', '/api/chu/users');
    const mays = new Map(await Promise.all(users.filter(u => u.role === 'quanly' || u.role === 'cskh' || u.role === 'ketoan').map(async u => [u.id, await khungMay(u)])));
    return h('div', {}, users.map(u => h('div', {class: 'kh'},
      h('h3', {text: `${u.ten_hien || u.username} · ${TEN_ROLE[u.role]}${u.active ? '' : ' · ĐÃ KHOÁ'}`}),
      h('div', {class: 'muted', text: `${u.username}${u.tele_crm ? ' · CRM: ' + u.tele_crm : ''}${u.co_totp ? ' · có OTP' : ''}${u.must_change ? ' · chưa đổi MK tạm' : ''}${u.locked_until > Date.now() ? ' · đang bị khoá tạm do sai MK' : ''}`}),
      mays.get(u.id) || null,
      u.role === 'chu' ? null : h('div', {class: 'actions'},
        (u.role === 'quanly' || u.role === 'cskh' || u.role === 'ketoan') && u.active ? nutGui('Cấp mã đăng nhập', async () => {
          try { const r = await api('POST', `/api/chu/users/${u.id}/ma-dang-nhap`, {}); hienMa(u.username, r.ma, r.het_han); window.scrollTo(0, 0); }
          catch (e) { alert(e.message); }
        }) : null,
        nutGui('Cấp lại mật khẩu', async () => {
          const xoa = u.role === 'bacsi' ? confirm('Xoá luôn OTP và Face ID cũ (khi mất điện thoại)?') : (u.role === 'quanly' || u.role === 'cskh' || u.role === 'ketoan') && confirm('Xoá luôn các máy đã duyệt (khi mất máy)? Người đó sẽ phải xin mã mới.');
          const pw = matKhauTam(), csalt = C.taoCsalt(), d = await C.dauXuatMatKhau(pw, csalt);
          try { await api('POST', `/api/chu/users/${u.id}/dat-lai`, {csalt, auth: d.auth, xoa_totp: xoa, boc: await bocCho(u.role, d)}); hienMk(u.username, pw); window.scrollTo(0, 0); }
          catch (e) { alert(e.message); }
        }, true),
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
    h('div', {class: 'tl'}, g.phieu.map(([p, nd]) => oPhieu(p, nd, 'chu', S.privChu))));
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
async function manTraKhach() {
  const tenSan = napTenHien();
  const tk = await api('GET', '/api/chu/thong-ke');
  const kq = h('div', {}), oTim = nhap('q', {placeholder: 'Mã KH, SĐT hoặc họ tên', autocomplete: 'off', enterkeyhint: 'search', class: 'big'});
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
  oTim.addEventListener('input', () => { clearTimeout(hen); hen = setTimeout(tim, 500); });
  const f = h('form', {class: 'card search'}, oTim,
    h('div', {class: 'stats'}, [['khách', tk.khach], ['mục lịch sử', tk.phieu], ['ảnh', tk.anh], ['chờ ghép', tk.cho]].map(([a, b]) => h('span', {}, h('b', {text: tien(b)}), ' ' + a))));
  f.addEventListener('submit', e => { e.preventDefault(); clearTimeout(hen); tim(); });
  setTimeout(() => oTim.focus(), 50);
  veGanDay().catch(e => kq.replaceChildren(card(loi(e.message))));
  return [f, kq];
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
const coSuaAnhVt = () => ['chu', 'quanly', 'kho'].includes(S.me?.role);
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
const TEN_VAI = {tele: 'Tele', le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng', cskh: 'CSKH', kho: 'Kho', hcns: 'HCNS'};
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
  const giai = async e => { if (!e || !K || e.kid !== dl.khoa?.kid) return null; try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(e.iv)}, K.key, C.unb64(e.ct)))); } catch { return null; } };
  const tai = async () => {
    dl = await api('GET', '/api/bg-ql' + (ngay ? '?ngay=' + ngay : '')); ngay = dl.ngay; K = null;
    if (dl.khoa) { try { const {k} = await C.moNiemPhong(dl.khoa.env, 'chu', S.privChu); K = {raw: k, key: await crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt'])}; } catch {} }
    for (const x of dl.ds) x.nd = await giai(x.env_k);
    for (const x of dl.cho_thu || []) x.nd = await giai(x.env_k);
    for (const x of dl.bo_sung || []) x.nd = await giai(x.env_k);
    for (const x of dl.hoan || []) { x.nd = await giai(x.env_k); x.duyet = await giai(x.duyet_k); x.chi = await giai(x.chi_k); }
    // đổi khoá: niêm phong lại khoá mới cho các máy Telegram đã duyệt (máy chủ không làm thay được)
    const cu = K ? dl.link.filter(l => l.tg && !l.thu_hoi && l.tg_pub && l.tg_kid !== dl.khoa.kid) : [];
    if (cu.length) try {
      const ds = []; for (const l of cu) ds.push({token: l.token, k_env: await niemTg(l.tg_pub)});
      await api('POST', '/api/bg-ql/tg-niem', {kid: dl.khoa.kid, ds}); for (const l of cu) l.tg_kid = dl.khoa.kid;
    } catch {}
    ve();
    if (K) chuyenKy();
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
  const lienKet = t => `${location.origin}/bg/${t}#${dl.khoa.kid}.${K.raw}`;
  const maHoaK = async obj => { const iv = C.ngauNhien(12); return {kid: dl.khoa.kid, iv: C.b64(iv), ct: C.b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K.key, new TextEncoder().encode(JSON.stringify(obj)))))}; };
  const tienVN = el => el.addEventListener('input', () => { const so = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); el.value = so ? Number(so).toLocaleString('vi-VN') : ''; });
  const layH = (nd, t) => (nd?.truong || []).find(([n]) => khongDauVN(n).includes(t))?.[1] || '';
  const chep = async t => { try { await navigator.clipboard.writeText(lienKet(t)); alert('Đã chép link. Gửi cho đúng người dùng (nhóm tele hoặc nhóm tư vấn). Link có khoá ở cuối, chép đủ cả đoạn.'); } catch { prompt('Chép link này:', lienKet(t)); } };
  const ve = () => {
    const theKhoa = !dl.khoa ? card(h('h2', {text: 'Bật form bàn giao'}),
      h('p', {class: 'sub', text: 'Tạo khoá chung cho các link bàn giao. Khoá nằm trong link gửi nhân viên (sau dấu #), máy chủ không giữ bản đọc được.'}),
      nutGui('Bật khoá bàn giao', taoKhoa))
      : !K ? card(loi('Không mở được khoá bàn giao bằng tài khoản này.')) : null;
    const f = h('form', {});
    f.replaceChildren(h('div', {class: 'row'},
      h('div', {}, truong('Tên link (ai dùng)', nhap('ten', {placeholder: 'vd Tele Team 1, Tư vấn Lan'}))),
      h('div', {}, truong('Loại', h('select', {name: 'vai'}, h('option', {value: 'tele', text: 'Tele bàn giao khách'}), h('option', {value: 'le_tan', text: 'Lễ tân tiếp nhận khách'}), h('option', {value: 'dv', text: 'Tư vấn bàn giao dịch vụ'}), h('option', {value: 'dd', text: 'Điều dưỡng (bán dịch vụ, sản phẩm, tái khám)'}), h('option', {value: 'kho', text: 'Kho (chỉ gửi đề xuất)'}), h('option', {value: 'hcns', text: 'Phòng HCNS (chỉ gửi đề xuất)'}))))),
      nutGui('Tạo link', () => chay(f, async () => { const r = await api('POST', '/api/bg-ql/link', {ten: giaTri(f, 'ten'), vai: f.elements.vai.value}); await tai(); if (K) chep(r.token); })));
    // mỗi người 1 link: tên khoá cứng, nhân viên không gõ sai tên
    const fr = h('form', {});
    const oDs = h('textarea', {rows: 8, placeholder: 'Mỗi dòng 1 người'});
    const oVaiR = h('select', {}, h('option', {value: 'tele', text: 'Tele bàn giao khách'}), h('option', {value: 'le_tan', text: 'Lễ tân tiếp nhận khách'}), h('option', {value: 'dv', text: 'Tư vấn bàn giao dịch vụ'}), h('option', {value: 'dd', text: 'Điều dưỡng (bán dịch vụ, sản phẩm, tái khám)'}), h('option', {value: 'kho', text: 'Kho (chỉ gửi đề xuất)'}), h('option', {value: 'hcns', text: 'Phòng HCNS (chỉ gửi đề xuất)'}));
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
      const txt = ds.map(l => `${l.nguoi} (${TEN_VAI[l.vai].toLowerCase()}): ${lienKet(l.token)}`).join('\n');
      try { await navigator.clipboard.writeText(txt); alert(`Đã chép ${ds.length} link, mỗi dòng 1 người. Gửi RIÊNG từng dòng cho đúng người (nhắn riêng, không dán vào nhóm).`); } catch { prompt('Chép:', txt); }
    };
    // nhóm bot báo khi lễ tân tiếp nhận xong
    const oNhomLt = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-lt', {nhom_tg: e.target.value}); dl.nhom_lt = e.target.value; alert(e.target.value ? 'Từ giờ lễ tân gửi xong, bot báo vào nhóm này để tư vấn biết.' : 'Đã tắt báo lễ tân.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_lt || null})));
    const oNhomTele = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-tele', {nhom_tg: e.target.value}); dl.nhom_tele = e.target.value; alert(e.target.value ? 'Từ giờ tele gửi phiếu, bot báo mã KH, tên, dịch vụ, giờ đến vào nhóm này.' : 'Đã tắt báo phiếu tele.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_tele || null})));
    const oNhomBmcm = h('select', {onchange: async e => { try { await api('POST', '/api/bg-ql/nhom-bmcm', {nhom_tg: e.target.value}); dl.nhom_bmcm = e.target.value; alert(e.target.value ? 'Từ giờ: tư vấn xong báo điều dưỡng, điều dưỡng xong báo lễ tân, lễ tân hoàn thiện hồ sơ báo CSKH, vào nhóm này.' : 'Đã tắt báo nhóm BMCM.'); } catch (er) { alert(er.message); } }},
      h('option', {value: '', text: '-- Không báo --'}), (dl.nhom || []).map(n => h('option', {value: n.id, text: n.ten, selected: n.id === dl.nhom_bmcm || null})));
    const theLink = dl.khoa && K ? card(h('h2', {text: 'Link bàn giao cho nhân viên'}),
      truong('Tele gửi phiếu, bot báo vào nhóm (mã KH, tên khách, dịch vụ, giờ đến; không có SĐT)', oNhomTele),
      truong('Lễ tân gửi xong, bot báo vào nhóm (mã KH, tên khách, lễ tân, tele, tư vấn; không có SĐT)', oNhomLt),
      truong('Nhóm BMCM: tư vấn xong báo điều dưỡng, điều dưỡng xong báo lễ tân, lễ tân hoàn thiện báo CSKH (mã KH, tên; không có SĐT)', oNhomBmcm),
      h('p', {class: 'sub', text: 'Tele mở link tele để bàn giao khách. Lễ tân mở link lễ tân khi khách tới: chọn khách tele, chụp CCCD, thu phí. Tư vấn mở link dịch vụ, chọn khách trong danh sách tele của ngày rồi điền phần dịch vụ. Nhân viên chỉ thấy danh sách trong ngày làm việc (từ 19h sang hôm sau), không thấy hồ sơ cũ.'}),
      dl.link.length ? (() => { const dongLink = l => h('div', {class: 'kho-cho kho-dong' + (l.thu_hoi ? ' kho-huy' : '')},
        h('b', {text: l.ten}), h('span', {class: 'muted', text: ` · ${TEN_VAI[l.vai]}${l.nguoi ? ' · riêng' : ' · dùng chung'}${l.tg ? ' · Telegram: ' + (l.tg_ten || 'đã gắn') : ''} · ${l.luot} lượt${l.gui_cuoi ? ' · gửi cuối ' + gio(l.gui_cuoi) : ''}${l.thu_hoi ? ' · ĐÃ THU HỒI' : ''}`}),
        l.thu_hoi || !l.nguoi ? null : h('input', {class: 'bg-link', readOnly: true, value: lienKet(l.token), onclick: e => e.target.select()}),
        l.thu_hoi ? null : h('div', {class: 'row'},
          h('button', {type: 'button', class: 'btn small', text: 'Chép link', onclick: () => chep(l.token)}),
          l.tg ? h('button', {type: 'button', class: 'btn small sec', text: 'Gỡ Telegram', onclick: async () => {
            if (!confirm(`Gỡ Telegram khỏi link "${l.ten}"? Người đó phải xin duyệt lại.`)) return;
            try { await api('POST', '/api/bg-ql/tg-go', {token: l.token}); tai(); } catch (e) { alert(e.message); } }}) : null,
          h('button', {type: 'button', class: 'btn small sec', text: 'Thu hồi', onclick: async () => {
            if (!confirm(`Thu hồi link "${l.ten}"? Người đang giữ link sẽ không gửi được nữa.`)) return;
            try { await api('POST', '/api/bg-ql/link/thu-hoi', {token: l.token}); tai(); } catch (e) { alert(e.message); } }})));
        const nhomVai = [['tele', 'Telesale'], ['cskh', 'CSKH'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng'], ['kho', 'Kho'], ['hcns', 'HCNS']];
        const conDung = dl.link.filter(l => !l.thu_hoi), daThu = dl.link.filter(l => l.thu_hoi);
        return [...nhomVai.map(([v, t]) => { const ds = conDung.filter(l => l.vai === v); if (!ds.length) return null;
          const chepNhom = async () => { const r = ds.filter(l => l.nguoi); if (!r.length) return alert('Bộ phận này chưa có link riêng.');
            const txt = r.map(l => `${l.nguoi} (${t.toLowerCase()}): ${lienKet(l.token)}`).join('\n');
            try { await navigator.clipboard.writeText(txt); alert(`Đã chép ${r.length} link ${t.toLowerCase()}. Gửi RIÊNG từng dòng cho đúng người.`); } catch { prompt('Chép:', txt); } };
          return h('details', {class: 'bg-nhom-link'}, h('summary', {text: `${t} (${ds.length} link)`}),
            ds.some(l => l.nguoi) ? h('button', {type: 'button', class: 'btn small', text: `Chép tất cả link ${t.toLowerCase()}`, onclick: chepNhom}) : null, ds.map(dongLink)); }),
          ...conDung.filter(l => !nhomVai.some(([v]) => v === l.vai)).map(dongLink),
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
    const goiYLink = c => { const ds = dl.link.filter(l => !l.thu_hoi && l.nguoi && l.vai === c.vai_khai), t = khongDauT(c.ten_khai);
      return ds.find(l => khongDauT(l.nguoi) === t) || ds.find(l => t.endsWith(khongDauT(l.nguoi)) || khongDauT(l.nguoi).endsWith(t.split(' ').pop())); };
    const dongCho = c => {
      const g = goiYLink(c), loiC = h('div', {class: 'err'});
      const MOI = '__moi__', coVai = !!TEN_VAI[c.vai_khai] && c.vai_khai !== 'cskh';
      const oL = h('select', {}, h('option', {value: '', text: '-- Gắn vào link của ai --'}),
        coVai ? h('option', {value: MOI, selected: g ? null : true, text: `+ Tạo link mới cho "${c.ten_khai}" (${TEN_VAI[c.vai_khai]})`}) : null,
        [['tele', 'Telesale'], ['le_tan', 'Lễ tân'], ['dv', 'Tư vấn'], ['dd', 'Điều dưỡng']].map(([v, t]) => h('optgroup', {label: t},
          dl.link.filter(l => !l.thu_hoi && l.nguoi && l.vai === v).map(l => h('option', {value: l.token, selected: g?.token === l.token || null, text: `${l.nguoi}${l.tg ? ' (đang gắn Telegram khác)' : ''}`})))));
      return h('div', {class: 'ev hen'},
        h('b', {text: `${c.ten_khai} · khai bộ phận ${TEN_VAI[c.vai_khai] || c.vai_khai}`}),
        h('div', {class: 'muted', text: `Telegram: ${c.ten_tg}${c.username ? ' @' + c.username : ' (không có @username)'} · xin lúc ${gio(c.luc)}`}),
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
    const MUC_DD = {upsale: 'Điều dưỡng bán dịch vụ', san_pham: 'Điều dưỡng bán sản phẩm (doanh thu riêng)', tai_kham: 'Điều dưỡng tái khám'};
    const oNgay = nhap('ngay', {type: 'date', value: ngay, onchange: e => { ngay = e.target.value; tai(); }});
    const truongDs = nd => nd ? [...nd.truong.map(([n, v]) => h('div', {}, h('span', {class: 'muted', text: n + ': '}), v)), oLichSuSua(nd)].filter(Boolean) : [h('div', {class: 'muted', text: 'Khoá cũ: mở ở Tra cứu theo mã.'})];
    const thuTxt = d => d?.thu_sau ? (d.da_thu_luc ? ` · ĐÃ THU ĐỦ có bill (${d.da_thu_nguoi} ${gioPhut(d.da_thu_luc)})` : d.con_no ? ` · CÒN NỢ${d.hen_thu ? ' hẹn thu ' + d.hen_thu.split('-').reverse().slice(0, 2).join('/') : ''}` : ' · CHƯA THU (chưa có bill)') : '';
    const lay1 = (nd, t) => (nd?.truong || []).find(([n]) => khongDauVN(n).includes(t))?.[1] || '';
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
        tongKetHoan(x.nd?.ma_kh, l, [d, d2, ...(ddCua.get(x.id) || []).filter(e => e.muc === 'upsale')].filter(Boolean))); })
        .concat(rieng.map(x => h('div', {class: 'ev den'}, h('b', {text: `${x.nd?.ma_kh || '?'} · Khách không qua tele · ${x.buoc === 'dd' ? (MUC_DD[x.muc] || 'Điều dưỡng') : x.vong === 2 ? 'Vòng 2' : 'Tư vấn'} ${x.nguoi} ${gioPhut(x.luc)}${x.buoc === 'dd' ? thuTxt(x) : ''}`}), truongDs(x.nd))))
        : h('p', {class: 'muted', text: 'Chưa có bàn giao nào.'}),
      h('p', {class: 'sub', text: 'Ảnh, ghi âm gửi kèm xem ở Tra cứu theo mã khách. 21h mỗi ngày bot báo anh nếu còn khách tele chưa có phần tư vấn.'}));
    // phiếu khách ký: danh mục + hồ sơ bị chặn đóng vì thiếu phiếu
    const TEN_BP = {le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};
    const hangKy = h('tbody', {});
    const motKy = (x = {}) => {
      const oT = h('input', {type: 'text', value: x.ten || '', placeholder: 'vd Phiếu cam kết thủ thuật'});
      const oV = h('select', {}, h('option', {value: '', text: '- Bộ phận -'}), Object.entries(TEN_BP).map(([v, t]) => h('option', {value: v, text: t, selected: x.vai === v})));
      const oB = h('input', {type: 'checkbox', checked: x.id ? !!x.bat : true});
      const tr = h('tr', {}, h('td', {}, oT), h('td', {}, oV), h('td', {}, h('label', {}, oB, ' Bắt buộc')), h('td', {}, h('button', {type: 'button', class: 'btn phu', text: 'Xoá', onclick: () => tr.remove()})));
      tr.lay = () => ({id: x.id, ten: oT.value.trim(), vai: oV.value, bat: oB.checked});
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
    noi.replaceChildren(theKhoa, theTg, theLink, theGoi, theCu, theBang, dl.khoa && K ? theHoan : null, dl.khoa && K ? theChoThu : null, dl.khoa && K ? theDs : null, theKy, theDm, theMau);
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
    return h('div', {class: 'dx-dong dx-' + mau},
      h('div', {}, h('b', {text: `${x.so}${thuChi || x.tien ? ' · ' + vnd(x.tien) : ''}`}), ' ', h('span', {class: 'tag', text: x.nhom_ten || 'Thu chi'}), ' ', h('span', {class: 'tag', text: x.tt_ten})),
      h('div', {text: `${thuChi ? LOAI[x.loai] + ' · ' : x.tp ? (x.tp === 'phat' ? 'Đề xuất phạt · ' : 'Đề xuất thưởng · ') : ''}${x.phong_ten} · ${x.nguoi} · ${gio(x.luc)}`}),
      x.doi_tuong ? h('div', {}, 'Áp dụng cho: ', h('b', {text: x.doi_tuong})) : '',
      h('div', {}, h('b', {text: (x.danh_muc ? x.danh_muc + ': ' : '') + x.tieu_de})),
      x.noi_dung ? h('div', {class: 'muted', text: x.noi_dung}) : '',
      x.duyet_nguoi ? h('div', {class: 'muted', text: `${x.trang_thai === 'tu_choi' ? 'Từ chối' : x.trang_thai === 'huy' ? 'Huỷ' : 'Duyệt'}: ${x.duyet_nguoi} · ${gio(x.duyet_luc)}${x.ly_do ? ' · Lý do: ' + x.ly_do : ''}`}) : '',
      x.chi_luc ? h('div', {class: 'muted', text: `Đã chi: ${x.chi_nguoi} · ${gio(x.chi_luc)}${x.ghi_chu_chi ? ' · ' + x.ghi_chu_chi : ''}`}) : !thuChi && x.ghi_chu_chi ? h('div', {class: 'muted', text: 'Ghi chú duyệt: ' + x.ghi_chu_chi}) : '',
      x.loai === 'bu_quy' && x.bu_cho ? h('div', {class: 'muted', text: `Bù cho ${JSON.parse(x.bu_cho).length} khoản đã chi từ quỹ`}) : '',
      tep.length ? h('div', {class: 'dx-tep'}, tep) : '', nut.length ? h('div', {class: 'dx-tep'}, nut) : '', vung);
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
  mo();
  return [card(h('h2', {text: 'Đề xuất'}), h('p', {class: 'muted', text: 'Nhân sự gửi đề xuất ở tab 📝 Đề xuất trong form của mình (thu chi, thưởng phạt, công việc). Quản lý duyệt, chi và gửi bill lại. Kho và HCNS: tạo link loại Kho / HCNS ở mục Bàn giao.'}), nav), noi];
}
function manKho() {
  document.body.classList.add('rong');
  const nav = h('div', {class: 'kho-nav'}), noi = h('div', {});
  let tab = 'ton', tom = null, dsVt = [];
  const laKho = S.me?.role === 'kho';
  const TABS = laKho ? [['ton', 'Tồn kho'], ['nhap', 'Nhập kho'], ['xuat', 'Xuất kho'], ['mini', 'Kho mini lễ tân'], ['de_xuat', 'Phiếu đề xuất'], ['kiem_ke', 'Kiểm kê'], ['canh', 'Cảnh báo hết hàng'], ['danh_muc', 'Danh mục']] : [['ton', 'Tồn kho'], ['mini', 'Kho mini lễ tân'], ['de_xuat', 'Phiếu đề xuất'], ['xu_ly', 'Cần xử lý'], ['tin', 'Tin nhóm kho'], ['nhap', 'Nhập kho (hoá đơn)'], ['phieu', 'Phiếu tay'], ['kiem_ke', 'Kiểm kê'], ['cong', 'Bảng công'], ['mau', 'Mẫu phiếu'], ['danh_muc', 'Danh mục'], ['canh', 'Cảnh báo hết hàng']];
  const veNav = () => nav.replaceChildren(...TABS.map(([k, t]) => {
    const n = !tom ? 0 : k === 'xu_ly' ? tom.cho_ghep + tom.can_nhap : k === 'de_xuat' ? tom.cho_xuat + (tom.cho_duyet || 0) : 0;
    return h('button', {type: 'button', class: 'btn small ' + (k === tab ? '' : 'sec'), text: t + (n ? ` (${n})` : ''), onclick: () => { tab = k; mo(); }});
  }));
  const taiTom = async (tu, den) => { tom = await api('GET', `/api/kho${tu ? `?tu=${tu}&den=${den}` : ''}`); dsVt = tom.vt; veNav(); return tom; };
  const mo = async () => {
    veNav(); noi.replaceChildren(h('p', {class: 'muted', text: 'Đang tải...'}));
    try { noi.replaceChildren(...[await ({ton: veTon, mini: veMini, xu_ly: veXuLy, tin: veTin, de_xuat: manPhieuKho, cong: veBangCong, mau: veMauPhieuKho, phieu: () => vePhieu(), nhap: veNhapHd, xuat: () => vePhieu({loai: 'ban', tieu: 'Xuất kho'}), canh: veCanh, kiem_ke: veKiemKe, danh_muc: veDanhMuc})[tab]()].flat()); }
    catch (e) { noi.replaceChildren(loi(e.message)); }
  };
  const chonVt = (gt = '', chiHien = true) => h('select', {}, h('option', {value: '', text: '-- chọn vật tư --'}),
    dsVt.filter(v => !chiHien || !v.an || String(v.id) === String(gt)).map(v => h('option', {value: v.id, text: v.ten + (v.dvt ? ` (${v.dvt})` : ''), selected: String(v.id) === String(gt) || null})));

  // Tồn kho
  async function veTon() {
    const f = h('form', {}, oKhoang(dauThang(), homNay()));
    const oTim = h('input', {type: 'search', placeholder: 'Tìm vật tư...'}), bangNoi = h('div', {}), the = h('div', {class: 'tot'});
    const ve = () => {
      const q = khongDauVN(oTim.value.trim());
      const ds = dsVt.filter(v => !v.an && (!q || khongDauVN(v.ten).includes(q)));
      const het = dsVt.filter(v => !v.an && v.toi_thieu > 0 && v.ton <= v.toi_thieu).length, am = dsVt.filter(v => !v.an && v.ton < 0).length;
      the.replaceChildren(...[['Vật tư', ds.length], ['Sắp hết', het], ['Tồn âm (thiếu phiếu nhập)', am], ['Cần xử lý', tom.cho_ghep + tom.can_nhap]]
        .map(([a, b]) => h('div', {}, h('span', {class: 'muted', text: a}), h('b', {text: String(b)}))));
      let nhom = null; const dong = [];
      for (const v of ds) {
        if (v.nhom !== nhom) { nhom = v.nhom; dong.push(h('tr', {class: 'kho-nhom'}, h('td', {colspan: 8}, h('div', {class: 'kho-nhom-nhan'}, h('span', {class: 'dinh', text: nhom || 'Chưa xếp nhóm'}))))); }
        const canh = v.ton < 0 ? 'am' : v.toi_thieu > 0 && v.ton <= v.toi_thieu ? 'het' : '';
        dong.push(h('tr', {class: 'kho-dong ' + canh, onclick: () => veLichSu(v.id)},
          h('td', {}, h('span', {class: 'vt-o'}, anhNhoVt(v), h('span', {}, h('b', {text: v.ten}), v.dvt ? h('span', {class: 'muted', text: ' ' + v.dvt}) : null))),
          h('td', {class: 'n', text: v.nhap ? soKho(v.nhap) : ''}), h('td', {class: 'n', text: v.ban ? soKho(v.ban) : ''}), h('td', {class: 'n', text: v.dung ? soKho(v.dung) : ''}),
          h('td', {class: 'n', text: v.dc ? (v.dc > 0 ? '+' : '') + soKho(v.dc) : ''}), h('td', {class: 'n', text: v.chuyen ? soKho(v.chuyen) : ''}), h('td', {class: 'n ton', text: soKho(v.ton)}), h('td', {class: 'n', text: v.mini || v.ton_mini ? soKho(v.ton_mini) : ''})));
      }
      bangNoi.replaceChildren(h('div', {class: 'tbl'}, h('table', {class: 'kho-bang'},
        h('thead', {}, h('tr', {}, ['Vật tư', 'Nhập', 'Xuất bán', 'Xuất dùng', 'Điều chỉnh', 'Chuyển kho mini', 'Tồn kho tổng', 'Kho mini lễ tân'].map(t => h('th', {text: t})))), h('tbody', {}, dong))));
    };
    f.append(nutGui('Xem', async () => { await taiTom(giaTri(f, 'tu'), giaTri(f, 'den')); ve(); }));
    oTim.addEventListener('input', ve);
    await taiTom(dauThang(), homNay()); ve();
    return [card(h('h2', {text: 'Tồn kho'}), h('p', {class: 'sub', text: 'Tồn hiện tại = tổng nhập - xuất bán - xuất dùng + điều chỉnh kiểm kê, tính từ đầu. Các cột Nhập/Xuất là trong khoảng ngày chọn. Bấm 1 dòng để xem từng lần nhập xuất. Đỏ: tồn âm. Cam: dưới mức tối thiểu.'}), f, the, oTim, bangNoi)];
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
  async function veNhapHd() {
    await taiTom();
    const f = h('form', {}), bt = bangTich({tieuSl: 'SL nhập'});
    const oHd = oTepAnh(), oBill = oTepAnh();
    f.append(h('h2', {text: 'Nhập kho theo hoá đơn'}), h('p', {class: 'sub', text: 'Mỗi lần hàng về: ghi hoá đơn, tích từng món và số lượng, chụp ảnh hoá đơn (bắt buộc). Bill thanh toán có thì gắn luôn, chưa có thì gắn sau ở danh sách bên dưới.'}),
      h('div', {class: 'row'}, h('div', {}, truong('Nhà cung cấp *', nhap('ncc', {required: true}))), h('div', {}, truong('Số hoá đơn *', nhap('so_hd', {required: true})))),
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
    return {r, kq, ctx};
  }));
  let chiLoi = false, loai = '';
  const noi = h('div', {});
  const ve = () => {
    const loc = dong.filter(d => (!chiLoi || d.kq?.loi?.length || d.r.trang_thai === 'loi') && (!loai || d.kq?.loai === loai));
    noi.replaceChildren(loc.length ? h('div', {class: 'cham-ds'}, loc.map(({r, kq, ctx}) => {
      const chiTiet = h('div', {class: 'hidden'});
      const tt = r.trang_thai === 'xong' ? `${kq?.diem ?? '?'}/10 · ${kq?.loi?.length ? kq.loi.length + ' lỗi' : 'không lỗi'}` : r.trang_thai === 'loi' ? 'Chấm lỗi' : 'Đang chờ chấm';
      return h('div', {class: 'cham-dong'},
        h('button', {type: 'button', class: 'cham-tom ' + (kq?.loi?.some(x => x.muc_do === 'nang') || r.trang_thai === 'loi' ? 'xau' : kq?.loi?.length ? 'vua' : ''), onclick: () => chiTiet.classList.toggle('hidden')},
          h('span', {text: nhanNgay(r.luc) + ' ' + gioPhut(r.luc)}), h('b', {text: (ctx?.ma_kh || []).join(', ') || 'Chưa ghép khách'}),
          h('span', {text: TEN_LOAI_CHAM[kq?.loai] || ''}), h('span', {text: tt}), h('span', {class: 'hint', text: ctx?.nguon || ''})),
        h('div', {}, chiTiet));
    }).map((el, i) => { const {r, kq} = loc[i], ct = el.querySelector('.hidden');
      ct.append(kq ? veKqCham(kq) : h('p', {class: 'hint', text: r.loi || 'Chưa có kết quả.'}),
        r.trang_thai !== 'cho' && r.trang_thai !== 'dang' && S.me?.role === 'chu' ? h('button', {class: 'btn sec small', type: 'button', text: 'Chấm lại', onclick: async e => { await api('POST', '/api/chu/cham/lai', {ma_tep: r.ma_tep}); e.target.replaceWith(h('span', {class: 'hint', text: 'Đã xếp chấm lại.'})); }}) : null);
      return el; })) : h('p', {class: 'sub', text: 'Chưa có bản ghi âm nào được chấm.'}));
  };
  ve();
  const chon = h('select', {onchange: e => { loai = e.target.value; ve(); }}, h('option', {value: '', text: 'Mọi loại'}), h('option', {value: 'tele', text: 'Tele'}), h('option', {value: 'tu_van', text: 'Tư vấn'}));
  return card(h('h2', {text: 'Chấm ghi âm'}), h('p', {class: 'sub', text: `${ds.length} bản gần nhất. Bấm một dòng để xem tóm tắt và lỗi.`}),
    h('div', {class: 'actions'}, h('label', {class: 'chk'}, h('input', {type: 'checkbox', onchange: e => { chiLoi = e.target.checked; ve(); }}), ' Chỉ bản có lỗi'), chon), noi);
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
function manCaiDatChu() {
  return [manDoiMatKhau(false), khungPasskey(), khungSaoLuu(), khungGemini(), khungBotRieng(), card(h('h2', {text: 'Ghi nhớ an toàn'}),
    h('ul', {}, h('li', {text: 'Mã khôi phục giấy là đường lui duy nhất khi quên mật khẩu chủ.'}),
      h('li', {text: 'Không đăng nhập tài khoản chủ trên máy dùng chung. Rời máy 15 phút khoá tự xoá khỏi bộ nhớ.'}),
      h('li', {text: 'Mất điện thoại OTP của chủ: cần vào máy chủ để gỡ (xem CAI-DAT.md).'})))];
}

khoiDong();
