'use strict';
/* App hồ sơ khách - BẢN DEMO chạy hoàn toàn trong trình duyệt.
   Dữ liệu giả, lưu IndexedDB của máy đang mở. Mã hoá thật bằng WebCrypto:
   - Khoá CHỦ (RSA-OAEP 2048): mở được mọi phiếu. Bản thật nằm trên YubiKey, demo dùng mật khẩu.
   - Khoá LÂM SÀNG: chỉ mở phiếu điều trị, bác sĩ mở bằng PIN.
   - Trường "số tổng" (ngày, tele, dịch vụ, số tiền) để mở, KHÔNG kèm mã KH, cho Javis đọc. */

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const te = new TextEncoder(), td = new TextDecoder();
const DV = ['TRĨ', 'Tân trang', 'Tân trang + Trĩ', 'Mũi'];
const TELE = ['Hậu', 'Duy Long', 'Bùi Hải', 'Vân Anh', 'Huệ', 'Ngọc Anh', 'Nhung', 'Thơm', 'Thu Huyền', 'Thanh Hải'];
const GIOI_HAN_TRA = 20;

// CRM giả: bản thật đọc từ FasterCRM theo mã lead, KHÔNG trả SĐT về form.
const CRM = {};
[['46541','TRĨ','Hậu'],['46542','TRĨ','Bùi Hải'],['46543','Tân trang','Vân Anh'],['46544','TRĨ','Duy Long'],
 ['46545','TRĨ','Thu Huyền'],['46546','Mũi','Ngọc Anh'],['46547','TRĨ','Nhung'],['46548','TRĨ','Hậu'],
 ['46549','TRĨ','Thanh Hải'],['46550','Tân trang + Trĩ','Huệ']].forEach(([m, dv, tele]) => CRM[m] = {dv, tele});

/* ---------- IndexedDB ---------- */
let dbp;
function db() {
  if (!dbp) dbp = new Promise((ok, no) => {
    const r = indexedDB.open('hoso-demo', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('records', {keyPath: 'id'}); d.createObjectStore('meta'); d.createObjectStore('log', {autoIncrement: true}); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => ok(out && 'result' in out ? out.result : out); t.onerror = () => no(t.error); });
}
const put = (store, v, k) => tx(store, 'readwrite', s => s.put(v, k));
const getm = k => tx('meta', 'readonly', s => s.get(k));
const all = store => tx(store, 'readonly', s => s.getAll());

/* ---------- Mã hoá ---------- */
const subtle = window.crypto && crypto.subtle;
const RSA = {name: 'RSA-OAEP', hash: 'SHA-256'};
async function taoCapKhoa() { return subtle.generateKey({...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])}, true, ['encrypt', 'decrypt']); }
async function khoaTuMatKhau(mk, salt) {
  const base = await subtle.importKey('raw', te.encode(mk), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function khoaBiMat(priv, mk) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const jwk = te.encode(JSON.stringify(await subtle.exportKey('jwk', priv)));
  return {salt, iv, ct: new Uint8Array(await subtle.encrypt({name: 'AES-GCM', iv}, await khoaTuMatKhau(mk, salt), jwk))};
}
async function moKhoaBiMat(boc, mk) {
  const raw = await subtle.decrypt({name: 'AES-GCM', iv: boc.iv}, await khoaTuMatKhau(mk, boc.salt), boc.ct);
  return subtle.importKey('jwk', JSON.parse(td.decode(raw)), RSA, false, ['decrypt']);
}
async function niemPhong(obj, pubs) { // pubs: {ten: CryptoKey}
  const k = await subtle.generateKey({name: 'AES-GCM', length: 256}, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle.encrypt({name: 'AES-GCM', iv}, k, te.encode(JSON.stringify(obj))));
  const raw = await subtle.exportKey('raw', k), keys = {};
  for (const [ten, pub] of Object.entries(pubs)) keys[ten] = new Uint8Array(await subtle.encrypt(RSA, pub, raw));
  return {iv, ct, keys};
}
async function moNiemPhong(env, ten, priv) {
  const raw = await subtle.decrypt(RSA, priv, env.keys[ten]);
  const k = await subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return JSON.parse(td.decode(await subtle.decrypt({name: 'AES-GCM', iv: env.iv}, k, env.ct)));
}
async function dauVanTay(sdt) { // HMAC một chiều, khoá "pepper" chỉ máy chủ giữ
  const so = String(sdt).replace(/\D/g, '').replace(/^84/, '0');
  if (!so) return '';
  const k = await subtle.importKey('raw', (await getm('pepper')), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return [...new Uint8Array(await subtle.sign('HMAC', k, te.encode(so)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function khoaCongKhai() {
  const m = await getm('pub');
  if (!m) return null;
  return {chu: await subtle.importKey('jwk', m.chu, RSA, false, ['encrypt']), lamsang: await subtle.importKey('jwk', m.lamsang, RSA, false, ['encrypt'])};
}
const maPhieu = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(6))].map(b => a[b % a.length]).join(''); };
const homNay = () => new Date().toLocaleDateString('sv-SE');
const gioVN = d => new Date(d).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
const tien = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';

async function anhNen(file) { // nén ngay trên máy trước khi mã hoá
  const img = await createImageBitmap(file);
  const s = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

/* ---------- Lưu phiếu ---------- */
async function guiPhieu(loai, bimat, tong, opts = {}) {
  const pubs = await khoaCongKhai();
  const dich = {chu: pubs.chu};
  if (opts.lamsang) dich.lamsang = pubs.lamsang;
  const ma = maPhieu();
  await put('records', {id: crypto.randomUUID(), ma_phieu: ma, loai, luc: Date.now(), vai: opts.vai, tong, ma_kh_tra: opts.ma_kh_tra || null, fp: opts.fp || null, env: await niemPhong(bimat, dich)});
  return ma;
}

/* ---------- Giao diện chung ---------- */
let vai = 'tele';
const state = {chuKhoa: null, bsKhoa: null, chuTab: 'kh'};
document.querySelectorAll('#roles button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#roles button').forEach(x => x.classList.toggle('on', x === b));
  vai = b.dataset.role; ve();
});

function oMaKH(id = 'makh') {
  return `<label>Mã khách hàng (mã lead CRM)</label><input id="${id}" inputmode="numeric" placeholder="vd 46550" autocomplete="off"><div id="${id}-info"></div>`;
}
function ganMaKH(id = 'makh', onOk) {
  const inp = $('#' + id), box = $('#' + id + '-info');
  inp.oninput = () => {
    const c = CRM[inp.value.trim()];
    if (!inp.value.trim()) { box.innerHTML = ''; return; }
    box.innerHTML = c ? `<div class="crm">Trên CRM: dịch vụ <b>${esc(c.dv)}</b>, tele <b>${esc(c.tele)}</b>. Không hiện SĐT.</div>`
                      : `<div class="crm bad">Không thấy mã này trên CRM. Demo có sẵn mã 46541 đến 46550.</div>`;
    if (c && onOk) onOk(c);
  };
}
async function demHomNay(loaiList) {
  const rs = (await all('records')).filter(r => loaiList.includes(r.loai) && new Date(r.luc).toLocaleDateString('sv-SE') === homNay());
  return rs;
}
function manHinhXong(ma, them = '') {
  $('#view').innerHTML = `<div class="card ok"><h2>Đã gửi</h2><p class="sub">Phiếu đã được mã hoá. Bạn sẽ không xem lại được nội dung.</p>
    <div>Mã phiếu (chỉ hiện 1 lần, ghi lại nếu cần sửa):</div><div class="code">${esc(ma)}</div>${them}
    <button class="btn" id="tiep">Gửi phiếu khác</button></div>`;
  $('#tiep').onclick = ve;
}
function phieuDieuChinh() {
  return `<div class="card"><h2>Phiếu điều chỉnh</h2><p class="sub">Điền sai thì gửi phiếu này kèm mã phiếu cũ. Chỉ chủ đọc được.</p>
    <label>Mã phiếu cần sửa</label><input id="dc-ma" placeholder="vd K7Q2MZ" style="text-transform:uppercase">
    <label>Sửa lại thế nào</label><textarea id="dc-nd" placeholder="vd số tiền đúng là 3.500.000"></textarea>
    <button class="btn sec" id="dc-gui">Gửi điều chỉnh</button></div>`;
}
function ganDieuChinh() {
  $('#dc-gui').onclick = async () => {
    const ma = $('#dc-ma').value.trim().toUpperCase(), nd = $('#dc-nd').value.trim();
    if (!ma || !nd) return alert('Nhập mã phiếu và nội dung sửa.');
    manHinhXong(await guiPhieu('dieu_chinh', {ma_phieu_goc: ma, noi_dung: nd, vai}, null, {vai}));
  };
}

async function ve() {
  const v = $('#view');
  if (!subtle) { v.innerHTML = `<div class="card warn">Trình duyệt chưa cho dùng mã hoá (cần mở qua https). Hãy mở link https.</div>`; return; }
  if (vai === 'chu') return veChu();
  if (!(await getm('pub'))) { v.innerHTML = `<div class="card"><h2>Chưa có khoá</h2><p class="sub">Chủ cần khởi tạo khoá trước (bấm tab <b>Chủ</b>). Khi chưa có khoá, không ai gửi được phiếu.</p></div>`; return; }
  ({tele: veTele, letan: veLeTan, bacsi: veBacSi, ketoan: veKeToan})[vai]();
}

/* ---------- Tele: lên lịch ---------- */
async function veTele() {
  const n = (await demHomNay(['lich_hen'])).length;
  $('#view').innerHTML = `<div class="count">Hôm nay đã đặt <b>${n}</b> lịch hẹn (demo đếm chung, bản thật đếm riêng từng tele).</div>
  <div class="card"><h2>Lên lịch hẹn</h2><p class="sub">Tele đặt lịch cho khách đã nhận trên CRM.</p>
    ${oMaKH()}
    <div class="row"><div><label>Ngày hẹn</label><input type="date" id="ngay" value="${homNay()}"></div><div><label>Giờ</label><input type="time" id="gio" value="09:00"></div></div>
    <label>Dịch vụ</label><select id="dv">${DV.map(d => `<option>${d}</option>`).join('')}</select>
    <label>Ghi chú cho lễ tân, bác sĩ</label><textarea id="gc" placeholder="vd khách đi cùng vợ, ngại chờ lâu"></textarea>
    <button class="btn" id="gui">Gửi lịch hẹn</button></div>${phieuDieuChinh()}`;
  ganMaKH('makh', c => $('#dv').value = c.dv); ganDieuChinh();
  $('#gui').onclick = async () => {
    const m = $('#makh').value.trim(), c = CRM[m];
    if (!c) return alert('Mã khách không có trên CRM.');
    const bimat = {ma_kh: m, ngay: $('#ngay').value, gio: $('#gio').value, dich_vu: $('#dv').value, ghi_chu: $('#gc').value};
    manHinhXong(await guiPhieu('lich_hen', bimat, {ngay_dat: homNay(), ngay_hen: bimat.ngay, tele: c.tele, dich_vu: bimat.dich_vu}, {vai: 'tele'}));
  };
}

/* ---------- Lễ tân: thông tin khách, khách đến ---------- */
async function veLeTan() {
  const n = (await demHomNay(['khach_den'])).length;
  $('#view').innerHTML = `<div class="count">Hôm nay đã đón <b>${n}</b> khách.</div>
  <div class="card"><h2>Khách đến, thông tin khách</h2><p class="sub">Điền khi khách tới quầy. Phiếu này tính là khách đến.</p>
    ${oMaKH()}
    <label>Họ tên</label><input id="ten" autocomplete="off">
    <div class="row"><div><label>Năm sinh</label><input id="ns" inputmode="numeric" placeholder="1985"></div>
      <div><label>Giới tính</label><select id="gt"><option>Nam</option><option>Nữ</option></select></div></div>
    <label>SĐT (hỏi lại khách tại quầy)</label><input id="sdt" inputmode="tel" autocomplete="off">
    <label>Địa chỉ</label><input id="dc" autocomplete="off">
    <label>CCCD (nếu khách đồng ý cung cấp)</label><input id="cccd" inputmode="numeric" autocomplete="off">
    <label>Ghi chú</label><textarea id="gc"></textarea>
    <button class="btn" id="gui">Gửi thông tin khách</button></div>${phieuDieuChinh()}`;
  ganMaKH(); ganDieuChinh();
  $('#gui').onclick = async () => {
    const m = $('#makh').value.trim(), c = CRM[m];
    if (!c) return alert('Mã khách không có trên CRM.');
    if (!$('#ten').value.trim() || !$('#sdt').value.trim()) return alert('Cần họ tên và SĐT.');
    const fp = await dauVanTay($('#sdt').value);
    const bimat = {ma_kh: m, ho_ten: $('#ten').value, nam_sinh: $('#ns').value, gioi_tinh: $('#gt').value, sdt: $('#sdt').value, dia_chi: $('#dc').value, cccd: $('#cccd').value, ghi_chu: $('#gc').value, gio_den: new Date().toISOString()};
    manHinhXong(await guiPhieu('khach_den', bimat, {ngay: homNay(), tele: c.tele, dich_vu: c.dv}, {vai: 'letan', fp}));
  };
}

/* ---------- Bác sĩ: ghi hồ sơ, tra theo mã KH ---------- */
async function veBacSi(tab = 'ghi') {
  const v = $('#view');
  if (!state.bsKhoa) {
    v.innerHTML = `<div class="card"><h2>Bác sĩ đăng nhập</h2><p class="sub">Bản thật: tài khoản riêng từng bác sĩ + mã OTP. Demo: nhập PIN bác sĩ chủ đã đặt.</p>
      <label>PIN bác sĩ</label><input id="pin" type="password" inputmode="numeric"><button class="btn" id="mo">Vào</button></div>`;
    $('#mo').onclick = async () => {
      try { state.bsKhoa = await moKhoaBiMat(await getm('lamsang_priv'), $('#pin').value); veBacSi(); }
      catch { alert('Sai PIN.'); }
    };
    return;
  }
  v.innerHTML = `<div class="tabs"><button data-t="ghi" class="${tab === 'ghi' ? 'on' : ''}">Ghi hồ sơ điều trị</button><button data-t="tra" class="${tab === 'tra' ? 'on' : ''}">Tra hồ sơ cũ</button></div><div id="bs"></div>`;
  v.querySelectorAll('.tabs button').forEach(b => b.onclick = () => veBacSi(b.dataset.t));
  return tab === 'ghi' ? bsGhi() : bsTra();
}
function bsGhi() {
  $('#bs').innerHTML = `<div class="card"><h2>Hồ sơ điều trị</h2><p class="sub">Không hiện SĐT, tên đầy đủ. Ảnh được nén và mã hoá ngay trên máy.</p>
    ${oMaKH()}
    <label>Chẩn đoán</label><textarea id="cd"></textarea>
    <label>Thủ thuật đã làm</label><textarea id="tt"></textarea>
    <label>Ảnh trước</label><input type="file" id="a1" accept="image/*" capture="environment" multiple>
    <label>Ảnh sau</label><input type="file" id="a2" accept="image/*" capture="environment" multiple>
    <label>Hẹn tái khám</label><input type="date" id="tk">
    <button class="btn" id="gui">Gửi hồ sơ</button></div>`;
  ganMaKH();
  $('#gui').onclick = async () => {
    const m = $('#makh').value.trim(), c = CRM[m];
    if (!c) return alert('Mã khách không có trên CRM.');
    $('#gui').disabled = true; $('#gui').textContent = 'Đang nén và mã hoá ảnh...';
    const anh = [];
    for (const [id, nhan] of [['a1', 'Trước'], ['a2', 'Sau']]) for (const f of $('#' + id).files) anh.push({nhan, src: await anhNen(f)});
    const bimat = {ma_kh: m, chan_doan: $('#cd').value, thu_thuat: $('#tt').value, tai_kham: $('#tk').value, anh, ngay: homNay()};
    manHinhXong(await guiPhieu('dieu_tri', bimat, {ngay: homNay(), tele: c.tele, dich_vu: c.dv}, {vai: 'bacsi', lamsang: true, ma_kh_tra: m}));
  };
}
async function bsTra() {
  const lg = (await all('log')).filter(l => l.ngay === homNay());
  $('#bs').innerHTML = `<div class="card"><h2>Tra hồ sơ theo mã KH</h2><p class="sub">Mỗi lần tra đều ghi nhật ký gửi chủ. Hôm nay đã tra ${lg.length}/${GIOI_HAN_TRA} lần.</p>
    <input id="q" inputmode="numeric" placeholder="Mã khách hàng"><button class="btn" id="tra">Tra</button><div id="kq"></div></div>`;
  $('#tra').onclick = async () => {
    const m = $('#q').value.trim();
    if (!m) return;
    if (lg.length >= GIOI_HAN_TRA) return alert('Đã hết lượt tra hôm nay. Liên hệ chủ.');
    const rs = (await all('records')).filter(r => r.loai === 'dieu_tri' && r.ma_kh_tra === m).sort((a, b) => a.luc - b.luc);
    await put('log', {ngay: homNay(), luc: Date.now(), ai: 'Bác sĩ (demo)', ma_kh: m, so_phieu: rs.length});
    lg.push(1);
    let h = rs.length ? '' : '<p class="muted">Chưa có hồ sơ điều trị nào cho mã này.</p>';
    for (const r of rs) {
      const d = await moNiemPhong(r.env, 'lamsang', state.bsKhoa);
      h += `<div class="ev dt"><b>${gioVN(r.luc)} - phiếu ${esc(r.ma_phieu)}</b>Chẩn đoán: ${esc(d.chan_doan)}<br>Thủ thuật: ${esc(d.thu_thuat)}${d.tai_kham ? `<br>Tái khám: ${esc(d.tai_kham)}` : ''}${anhHtml(d.anh)}</div>`;
    }
    $('#kq').innerHTML = h;
  };
}
const anhHtml = anh => anh && anh.length ? `<div class="imgs">${anh.map(a => `<figure><img src="${a.src}" alt="${esc(a.nhan)}">${esc(a.nhan)}</figure>`).join('')}</div>` : '';

/* ---------- Kế toán: thu tiền ---------- */
async function veKeToan() {
  const rs = await demHomNay(['thu_tien']);
  const tong = rs.reduce((s, r) => s + Number(r.tong.so_tien || 0), 0);
  $('#view').innerHTML = `<div class="count">Hôm nay đã thu <b>${rs.length}</b> phiếu, tổng <b>${tien(tong)}</b>.</div>
  <div class="card"><h2>Thu tiền</h2><p class="sub">Mỗi khoản thu một phiếu.</p>
    ${oMaKH()}
    <label>Số tiền (đồng)</label><input id="st" inputmode="numeric" placeholder="3500000">
    <label>Cách trả</label><select id="ct"><option value="CASH">Tiền mặt</option><option value="BANK">Chuyển khoản</option><option value="CARD">Quẹt thẻ</option><option value="OTHER">Khác</option></select>
    <label>Mã giao dịch (bắt buộc khi chuyển khoản)</label><input id="mgd" autocomplete="off">
    <label>Dịch vụ</label><select id="dv">${DV.map(d => `<option>${d}</option>`).join('')}</select>
    <label>Ghi chú</label><textarea id="gc" placeholder="vd đặt cọc, trả nốt, trả góp kỳ 1"></textarea>
    <button class="btn" id="gui">Gửi phiếu thu</button></div>${phieuDieuChinh()}`;
  ganMaKH('makh', c => $('#dv').value = c.dv); ganDieuChinh();
  $('#gui').onclick = async () => {
    const m = $('#makh').value.trim(), c = CRM[m], so = Number($('#st').value.replace(/\D/g, ''));
    if (!c) return alert('Mã khách không có trên CRM.');
    if (!so) return alert('Nhập số tiền.');
    if ($('#ct').value === 'BANK' && !$('#mgd').value.trim()) return alert('Chuyển khoản cần mã giao dịch.');
    const bimat = {ma_kh: m, so_tien: so, cach_tra: $('#ct').selectedOptions[0].text, ma_gd: $('#mgd').value, dich_vu: $('#dv').value, ghi_chu: $('#gc').value};
    manHinhXong(await guiPhieu('thu_tien', bimat, {ngay: homNay(), tele: c.tele, dich_vu: bimat.dich_vu, so_tien: so}, {vai: 'ketoan'}), `<p>Số tiền: <b>${tien(so)}</b></p>`);
  };
}

/* ---------- Chủ ---------- */
async function veChu() {
  const v = $('#view');
  if (!(await getm('pub'))) {
    v.innerHTML = `<div class="card"><h2>Khởi tạo khoá</h2><p class="sub">Làm 1 lần. Bản thật: khoá của anh nằm trên YubiKey. Demo dùng mật khẩu.</p>
      <label>Mật khẩu của chủ (tối thiểu 8 ký tự)</label><input id="mk1" type="password">
      <label>Nhập lại</label><input id="mk2" type="password">
      <label>PIN cho bác sĩ (dùng để tra hồ sơ điều trị)</label><input id="pin" type="password" inputmode="numeric">
      <div class="warn">Quên mật khẩu là mất toàn bộ dữ liệu. Không ai khôi phục được, kể cả Javis.</div>
      <button class="btn" id="tao">Tạo khoá</button></div>`;
    $('#tao').onclick = async () => {
      const mk = $('#mk1').value;
      if (mk.length < 8 || mk !== $('#mk2').value) return alert('Mật khẩu chưa khớp hoặc quá ngắn.');
      if ($('#pin').value.length < 4) return alert('PIN bác sĩ tối thiểu 4 số.');
      $('#tao').disabled = true; $('#tao').textContent = 'Đang tạo khoá...';
      const chu = await taoCapKhoa(), ls = await taoCapKhoa();
      await put('meta', await khoaBiMat(chu.privateKey, mk), 'chu_priv');
      await put('meta', await khoaBiMat(ls.privateKey, $('#pin').value), 'lamsang_priv');
      await put('meta', crypto.getRandomValues(new Uint8Array(32)), 'pepper');
      await put('meta', {chu: await subtle.exportKey('jwk', chu.publicKey), lamsang: await subtle.exportKey('jwk', ls.publicKey)}, 'pub');
      alert('Đã tạo khoá. Giờ các vai khác gửi phiếu được.'); veChu();
    };
    return;
  }
  if (!state.chuKhoa) {
    v.innerHTML = `<div class="card"><h2>Mở khoá</h2><p class="sub">Bản thật: cắm hoặc chạm YubiKey.</p><label>Mật khẩu của chủ</label><input id="mk" type="password"><button class="btn" id="mo">Mở</button></div>`;
    $('#mo').onclick = async () => {
      try { state.chuKhoa = await moKhoaBiMat(await getm('chu_priv'), $('#mk').value); veChu(); }
      catch { alert('Sai mật khẩu.'); }
    };
    return;
  }
  const t = state.chuTab;
  v.innerHTML = `<div class="tabs">${[['kh', 'Hồ sơ khách'], ['bc', 'Báo cáo số tổng'], ['nk', 'Nhật ký tra cứu'], ['cd', 'Cài đặt']].map(([k, n]) => `<button data-t="${k}" class="${t === k ? 'on' : ''}">${n}</button>`).join('')}</div><div id="chu"></div>`;
  v.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { state.chuTab = b.dataset.t; veChu(); });
  ({kh: chuHoSo, bc: chuBaoCao, nk: chuNhatKy, cd: chuCaiDat})[t]();
}

async function chuHoSo() {
  const box = $('#chu');
  box.innerHTML = `<div class="card"><input id="loc" placeholder="Lọc theo mã KH, tên, SĐT"><div id="ds" style="margin-top:12px"><p class="muted">Đang giải mã...</p></div></div>`;
  const rs = (await all('records')).sort((a, b) => a.luc - b.luc);
  const giai = [];
  for (const r of rs) giai.push({...r, d: await moNiemPhong(r.env, 'chu', state.chuKhoa)});
  const theoMa = {}, dieuChinh = {}, fpMa = {};
  for (const r of giai) {
    if (r.loai === 'dieu_chinh') { (dieuChinh[r.d.ma_phieu_goc] ||= []).push(r); continue; }
    (theoMa[r.d.ma_kh] ||= []).push(r);
    if (r.fp) (fpMa[r.fp] ||= new Set()).add(r.d.ma_kh);
  }
  const ve = q => {
    q = (q || '').toLowerCase();
    const keys = Object.keys(theoMa).sort((a, b) => Math.max(...theoMa[b].map(r => r.luc)) - Math.max(...theoMa[a].map(r => r.luc)));
    let h = '';
    for (const m of keys) {
      const ev = theoMa[m], info = [...ev].reverse().find(r => r.loai === 'khach_den')?.d;
      const hay = [m, info?.ho_ten, info?.sdt].join(' ').toLowerCase();
      if (q && !hay.includes(q)) continue;
      const trung = info && [...ev].some(r => r.fp && fpMa[r.fp].size > 1);
      const tongTien = ev.filter(r => r.loai === 'thu_tien').reduce((s, r) => s + r.d.so_tien, 0);
      h += `<div class="kh"><h3>${esc(info?.ho_ten || 'Chưa có thông tin')} · mã ${esc(m)}${trung ? '<span class="flag">SĐT trùng với mã khác</span>' : ''}</h3>
        <div class="muted">${info ? `SĐT ${esc(info.sdt)} · ${esc(info.gioi_tinh)} ${esc(info.nam_sinh)} · ${esc(info.dia_chi)}${info.cccd ? ' · CCCD ' + esc(info.cccd) : ''}` : 'Lễ tân chưa điền'} · CRM: ${esc(CRM[m]?.dv || '')}, tele ${esc(CRM[m]?.tele || '')} · Đã thu <b>${tien(tongTien)}</b></div>
        ${ev.map(r => suKien(r, dieuChinh[r.ma_phieu])).join('')}</div>`;
    }
    $('#ds').innerHTML = h || '<p class="muted">Chưa có phiếu nào. Thử gửi phiếu ở các tab Tele, Lễ tân, Bác sĩ, Kế toán.</p>';
  };
  ve(); $('#loc').oninput = e => ve(e.target.value);
}
function suKien(r, dcs) {
  const d = r.d, dc = (dcs || []).map(x => `<div class="ev dc"><b>Điều chỉnh ${gioVN(x.luc)}</b>${esc(x.d.noi_dung)}</div>`).join('');
  const dau = `<b>${gioVN(r.luc)} · phiếu ${esc(r.ma_phieu)}</b>`;
  if (r.loai === 'lich_hen') return `<div class="ev">${dau}Tele lên lịch: ${esc(d.ngay)} ${esc(d.gio)}, ${esc(d.dich_vu)}${d.ghi_chu ? ' · ' + esc(d.ghi_chu) : ''}</div>${dc}`;
  if (r.loai === 'khach_den') return `<div class="ev den">${dau}Khách đến, lễ tân ghi thông tin${d.ghi_chu ? ' · ' + esc(d.ghi_chu) : ''}</div>${dc}`;
  if (r.loai === 'dieu_tri') return `<div class="ev dt">${dau}Điều trị: ${esc(d.chan_doan)} · ${esc(d.thu_thuat)}${d.tai_kham ? ' · tái khám ' + esc(d.tai_kham) : ''}${anhHtml(d.anh)}</div>${dc}`;
  if (r.loai === 'thu_tien') return `<div class="ev tien">${dau}Thu ${tien(d.so_tien)} · ${esc(d.cach_tra)}${d.ma_gd ? ' · GD ' + esc(d.ma_gd) : ''} · ${esc(d.dich_vu)}${d.ghi_chu ? ' · ' + esc(d.ghi_chu) : ''}</div>${dc}`;
  return '';
}

async function chuBaoCao() {
  const rs = (await all('records')).filter(r => r.tong);
  // ĐÚNG phần Javis được đọc: không mã KH, không tên, không SĐT, không ảnh.
  const javis = rs.map(r => ({loai: r.loai, ...r.tong}));
  const nhom = (keyFn) => {
    const o = {};
    for (const r of javis) {
      const k = keyFn(r); if (!k) continue;
      const x = o[k] ||= {lich: 0, den: 0, dt: 0, tien: 0};
      if (r.loai === 'lich_hen') x.lich++; if (r.loai === 'khach_den') x.den++; if (r.loai === 'dieu_tri') x.dt++; if (r.loai === 'thu_tien') x.tien += r.so_tien;
    }
    return o;
  };
  const bang = (tieuDe, o) => `<div class="card"><h2>${tieuDe}</h2><table><tr><th></th><th class="n">Lịch hẹn</th><th class="n">Khách đến</th><th class="n">Điều trị</th><th class="n">Doanh thu</th></tr>
    ${Object.entries(o).sort().map(([k, x]) => `<tr><td>${esc(k)}</td><td class="n">${x.lich}</td><td class="n">${x.den}</td><td class="n">${x.dt}</td><td class="n">${tien(x.tien)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có số</td></tr>'}</table></div>`;
  $('#chu').innerHTML = bang('Theo ngày', nhom(r => r.loai === 'lich_hen' ? r.ngay_dat : r.ngay)) + bang('Theo tele', nhom(r => r.tele)) + bang('Theo dịch vụ', nhom(r => r.dich_vu)) +
    `<div class="card"><h2>Phần Javis được đọc</h2><p class="sub">Đúng những gì Javis thấy để làm báo cáo. Không có mã KH, tên, SĐT hay ảnh.</p><pre>${esc(JSON.stringify(javis.slice(-8), null, 1))}</pre></div>`;
}

async function chuNhatKy() {
  const lg = (await all('log')).sort((a, b) => b.luc - a.luc);
  $('#chu').innerHTML = `<div class="card"><h2>Nhật ký tra cứu</h2><p class="sub">Mỗi lần bác sĩ tra hồ sơ. Bản thật: tra quá ${GIOI_HAN_TRA} lần/ngày hoặc tra dồn dập thì báo anh qua Telegram.</p>
    <table><tr><th>Lúc</th><th>Ai</th><th>Mã KH</th><th class="n">Số phiếu</th></tr>${lg.map(l => `<tr><td>${gioVN(l.luc)}</td><td>${esc(l.ai)}</td><td>${esc(l.ma_kh)}</td><td class="n">${l.so_phieu}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Chưa có lượt tra</td></tr>'}</table></div>`;
}

function chuCaiDat() {
  $('#chu').innerHTML = `<div class="card"><h2>Cài đặt demo</h2><p class="sub">Xoá sạch dữ liệu giả và khoá trên máy này để thử lại từ đầu.</p>
    <button class="btn sec" id="xoa">Xoá toàn bộ dữ liệu demo</button>
    <button class="btn sec" id="khoa">Khoá lại (đăng xuất chủ)</button></div>`;
  $('#xoa').onclick = async () => {
    if (!confirm('Xoá hết dữ liệu demo trên máy này?')) return;
    (await db()).close(); dbp = null; indexedDB.deleteDatabase('hoso-demo'); state.chuKhoa = state.bsKhoa = null; setTimeout(ve, 300);
  };
  $('#khoa').onclick = () => { state.chuKhoa = null; ve(); };
}

ve();
