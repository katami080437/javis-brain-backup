import {datIcon} from './fav.js';
datIcon('DX', '#b45309');
// Đề xuất thu chi qua link (không cần tài khoản). Tệp đính kèm mã hoá bằng khoá K sau dấu # (máy chủ không đọc được).
for (const fn of ['append', 'prepend', 'replaceChildren']) {
  const goc = Element.prototype[fn];
  if (goc.__loc) continue;
  const moi = function (...kids) { return goc.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  moi.__loc = true; Element.prototype[fn] = moi;
}
const $ = document.getElementById('dx');
const token = location.pathname.split('/').pop();
import * as HDN from './hd.js';
import {taoNhap, baoNhap} from './nhap.js';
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
const api = async (method, duoi = '', body) => {
  const r = await fetch('/api/dx/' + encodeURIComponent(token) + duoi, {method, headers: method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
// ---- mã hoá tệp bằng K ----
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const kRaw = (() => { try { const s = location.hash.slice(1).replace(/-/g, '+').replace(/_/g, '/'); const u = unb64(s + '='.repeat((4 - s.length % 4) % 4)); return u.length === 32 ? u : null; } catch { return null; } })();
const kKey = kRaw ? crypto.subtle.importKey('raw', kRaw, 'AES-GCM', false, ['encrypt', 'decrypt']) : null;
async function maTep(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await kKey, new TextEncoder().encode(JSON.stringify(obj)));
  return {iv: b64(iv), ct: b64(new Uint8Array(ct))};
}
async function moTep(env) {
  const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(env.iv)}, await kKey, unb64(env.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
const docTep = f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => fail(new Error('Không đọc được ' + f.name)); r.readAsDataURL(f); });
async function nen(f) {
  if (f.size > 15e6) throw new Error(`Tệp "${f.name}" nặng quá 15MB`);
  if (!f.type.startsWith('image/') || f.size < 700e3) return docTep(f);
  try {
    const bm = await createImageBitmap(f), tl = Math.min(1, 1800 / Math.max(bm.width, bm.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * tl); cv.height = Math.round(bm.height * tl);
    cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.85);
  } catch { return docTep(f); }
}
const goiTep = async files => { const ra = []; for (const f of files) ra.push(await maTep({ten: f.name, mime: f.type, data: await nen(f)})); return ra; };
const oTep = (nhan, bat) => { const i = h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf'}); return [h('label', {class: 'o'}, nhan, bat ? h('span', {class: 'bat', text: ' *'}) : ''), i]; };
const vnd = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + ' đ';
const soTien = s => Number(String(s || '').replace(/\D/g, '')) || 0;
const oTien = () => { const i = h('input', {inputmode: 'numeric', placeholder: 'Số tiền (đ)'}); i.addEventListener('input', () => { const n = soTien(i.value); i.value = n ? n.toLocaleString('vi-VN') : ''; }); return i; };
const gio = t => new Date(t).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
const LOP = {cho_duyet: 'cho', cho_hang: 'cho', cho_chi: 'cho', tu_choi: 'tu-choi', huy: 'tu-choi', da_chi: 'ok', da_ghi: 'ok'};
const TEN_TEP = {kem: 'Đính kèm', hang: 'Ảnh hàng', hd: 'Hoá đơn', vat: 'VAT', chi: 'Bill đã chi'};
const DM_QUY = ['Hoàn tiền khách', 'Trả lại tiền thừa', 'Thanh toán khi nhận hàng', 'Ship đồ', 'Đồ thắp hương rằm / mùng 1', 'Văn phòng phẩm (quản lý yêu cầu)', 'Khác'];
const KHOA_TEN = 'dx_ten:' + token;

async function xemTep(id, vung) {
  vung.replaceChildren(h('span', {class: 'm', text: 'Đang mở...'}));
  try {
    const t = await moTep(await api('GET', '/tep/' + id));
    vung.replaceChildren(t.mime?.startsWith('image/') ? h('img', {src: t.data, class: 'dx-anh'})
      : h('a', {href: t.data, download: t.ten || 'tep', text: 'Tải ' + (t.ten || 'tệp')}));
  } catch (e) { vung.replaceChildren(h('span', {class: 'bat', text: 'Không mở được tệp: ' + e.message})); }
}

function vePhieu(x, phong, mo) {
  const vung = h('div');
  const tep = x.tep.map(t => { const v = h('div'); return h('div', {}, h('button', {type: 'button', class: 'btn phu dx-nut', text: (t.loai === 'chi' ? '💸 ' : '📎 ') + (TEN_TEP[t.loai] || t.loai), onclick: () => xemTep(t.id, v)}), v); });
  let ct = null;
  if (phong === 'kho' && x.loai === 'de_xuat' && ['cho_hang', 'cho_chi'].includes(x.trang_thai)) {
    const [l1, iH] = oTep('Ảnh vật tư / sản phẩm đã nhập'), [l2, iD] = oTep('Hoá đơn'), [l3, iV] = oTep('Hoá đơn VAT');
    const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi hàng + hoá đơn lên'});
    nut.onclick = async () => {
      loi.textContent = ''; nut.disabled = true;
      try {
        const body = {id: x.id, hang: await goiTep(iH.files), hd: await goiTep(iD.files), vat: await goiTep(iV.files)};
        await api('POST', '/chung-tu', body); mo();
      } catch (e) { loi.textContent = e.message; nut.disabled = false; }
    };
    ct = h('div', {class: 'bg-v1'}, h('b', {text: x.trang_thai === 'cho_hang' ? 'Đã duyệt: nhập hàng xong gửi ảnh + hoá đơn lên' : 'Gửi bổ sung chứng từ'}), l1, iH, l2, iD, l3, iV, loi, h('p', {}, nut));
  }
  return h('div', {class: 'pg-dong'},
    h('div', {}, h('b', {text: x.so}), h('span', {class: 'm', text: ` · ${gio(x.luc)} · ${x.nguoi}`}), ' ', h('span', {class: 'pg-tt ' + (LOP[x.trang_thai] || 'cho'), text: (x.trang_thai === 'da_chi' ? '✅ ' : x.trang_thai === 'tu_choi' ? '❌ ' : '') + x.tt_ten})),
    h('div', {text: `${x.danh_muc ? x.danh_muc + ': ' : ''}${x.tieu_de} · ${vnd(x.tien)}`}),
    x.noi_dung ? h('div', {class: 'm', text: x.noi_dung}) : '',
    x.trang_thai === 'tu_choi' || x.trang_thai === 'huy' ? h('div', {class: 'loi', text: `Lý do: ${x.ly_do || '(không ghi)'}${x.duyet_nguoi ? ' · ' + x.duyet_nguoi : ''}`}) : '',
    x.duyet_nguoi && !['tu_choi', 'huy'].includes(x.trang_thai) ? h('div', {class: 'm', text: `Duyệt: ${x.duyet_nguoi} lúc ${gio(x.duyet_luc)}`}) : '',
    x.trang_thai === 'da_chi' ? h('div', {class: 'xong', text: `Đã chi lúc ${gio(x.chi_luc)} bởi ${x.chi_nguoi}${x.ghi_chu_chi ? ' · ' + x.ghi_chu_chi : ''}. Bấm "Bill đã chi" để xem.`}) : '',
    tep, ct, vung);
}

async function mo() {
  if (!kKey) { $.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Link thiếu phần khoá'}), h('p', {text: 'Mở đúng link đầy đủ quản lý gửi (có phần sau dấu #).'}))); return; }
  let d;
  try { d = await api('GET'); } catch (e) { $.replaceChildren(h('div', {class: 'the'}, h('div', {class: 'loi', text: e.message}))); return; }
  const lt = d.phong === 'le_tan';
  let loai = lt ? 'quy_chi' : 'de_xuat';
  const iTen = h('input', {type: 'text', placeholder: 'Họ tên người gửi', value: localStorage.getItem(KHOA_TEN) || ''});
  const iTieu = h('input', {type: 'text', maxlength: 200}), iTien = oTien(), iNd = h('textarea', {maxlength: 2000, placeholder: 'Chi tiết (số lượng, lý do, nơi mua...)'});
  const iDm = h('select', {}, DM_QUY.map(x => h('option', {text: x})));
  const [lTep, iTep] = oTep('Ảnh / hoá đơn / bill đính kèm');
  const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi'});
  const khoiDm = h('div', {}, h('label', {class: 'o', text: 'Khoản chi'}), iDm);
  const lTieu = h('label', {class: 'o'});
  const chonLoai = h('div', {class: 'chon'});
  let theDx = null, nhapDx = null; const vungNhapDx = h('div', {'data-bo-nhap': ''});
  const veLoai = () => {
    nhapDx?.luu();
    chonLoai.replaceChildren(...[['quy_chi', 'Ghi khoản đã chi từ quỹ'], ['de_xuat', 'Đề xuất cần duyệt']].map(([k, t]) => h('button', {type: 'button', class: k === loai ? 'on' : '', text: t, onclick: () => { loai = k; veLoai(); }})));
    khoiDm.hidden = loai !== 'quy_chi';
    lTep.replaceChildren(loai === 'quy_chi' ? 'Ảnh bill / hoá đơn' : 'Ảnh / hoá đơn / bill đính kèm', loai === 'quy_chi' ? h('span', {class: 'bat', text: ' * (bắt buộc)'}) : '');
    lTieu.replaceChildren(loai === 'quy_chi' ? 'Nội dung chi' : 'Cần đề xuất gì', h('span', {class: 'bat', text: ' *'}));
    nut.textContent = loai === 'quy_chi' ? 'Ghi khoản chi' : 'Gửi đề xuất';
  };
  veLoai();
  nut.onclick = async () => {
    loi.textContent = ''; nut.disabled = true;
    try {
      const ten = iTen.value.trim(); if (ten.length < 2) throw new Error('Ghi họ tên người gửi');
      if (!iTieu.value.trim()) throw new Error('Ghi nội dung');
      if (!soTien(iTien.value)) throw new Error('Ghi số tiền');
      if (loai === 'quy_chi' && !iTep.files.length) throw new Error('Chụp ảnh bill / hoá đơn rồi mới ghi được khoản chi quỹ');
      localStorage.setItem(KHOA_TEN, ten);
      const kq = await api('POST', '', {nguoi: ten, loai, tieu_de: iTieu.value.trim(), noi_dung: iNd.value.trim(), tien: soTien(iTien.value), danh_muc: loai === 'quy_chi' ? iDm.value : null, tep: await goiTep(iTep.files)});
      nhapDx?.xoa(); alert(`Đã gửi ${kq.so}`); mo();
    } catch (e) { loi.textContent = e.message; nut.disabled = false; }
  };
  let quy = null;
  if (lt && d.quy) {
    const q = d.quy, thap = q.so_du < q.nhac;
    const nutBu = h('button', {class: 'btn' + (thap ? '' : ' phu'), type: 'button', text: `Xin bù quỹ (${vnd(Math.max(0, q.muc - q.so_du))})`});
    const loiBu = h('div', {class: 'loi'});
    nutBu.onclick = async () => {
      loiBu.textContent = '';
      const ten = iTen.value.trim(); if (ten.length < 2) { loiBu.textContent = 'Ghi họ tên ở ô "Người gửi" bên dưới trước'; return; }
      if (!confirm(`Gửi quản lý duyệt bù ${vnd(q.muc - q.so_du)} để quỹ về ${vnd(q.muc)}?`)) return;
      nutBu.disabled = true;
      try { localStorage.setItem(KHOA_TEN, ten); const kq = await api('POST', '', {nguoi: ten, loai: 'bu_quy'}); alert(`Đã gửi ${kq.so}, chờ quản lý duyệt`); mo(); }
      catch (e) { loiBu.textContent = e.message; nutBu.disabled = false; }
    };
    quy = h('div', {class: 'the' + (thap ? ' co-tu-choi' : '')},
      h('h2', {text: 'Quỹ chi nhanh lễ tân'}),
      h('div', {class: 'so', text: vnd(q.so_du)}),
      h('div', {class: 'm', text: `Định mức ${vnd(q.muc)} · đã chi chưa bù ${vnd(q.chua_bu)} (${q.so_khoan_chua_bu} khoản)`}),
      thap ? h('div', {class: 'bat', text: `Quỹ dưới ${vnd(q.nhac)}, xin bù để không thiếu tiền chi.`}) : '',
      q.dang_xin ? h('div', {class: 'pg-tt cho', text: `Đang xin bù ${q.dang_xin.so} (${vnd(q.dang_xin.tien)}): ${q.dang_xin.trang_thai === 'cho_duyet' ? 'chờ quản lý duyệt' : 'đã duyệt, chờ chi'}`}) : h('p', {}, nutBu),
      loiBu);
  }
  const ds = d.ds;
  const cho = ds.filter(x => ['cho_duyet', 'cho_hang', 'cho_chi'].includes(x.trang_thai)), xong = ds.filter(x => !cho.includes(x));
  $.replaceChildren(
    h('div', {class: 'the dau'}, h('h1', {text: lt ? 'Quỹ & đề xuất chi lễ tân' : 'Đề xuất thu chi'}), h('div', {class: 'm', text: `${d.phong_ten} · ${d.ten}. Quản lý duyệt, chi và gửi bill lại ngay trên trang này.`})),
    quy,
    theDx = h('div', {class: 'the'}, vungNhapDx,
      h('h2', {text: lt ? 'Ghi khoản chi / đề xuất' : 'Gửi đề xuất mới'}),
      lt ? chonLoai : '',
      h('label', {class: 'o'}, 'Người gửi', h('span', {class: 'bat', text: ' *'})), iTen,
      khoiDm, lTieu, iTieu,
      h('label', {class: 'o'}, 'Số tiền', h('span', {class: 'bat', text: ' *'})), iTien,
      h('label', {class: 'o', text: 'Chi tiết'}), iNd,
      lTep, iTep,
      h('p', {class: 'm', text: 'Không ghi SĐT khách vào nội dung.'}),
      loi, h('p', {}, nut)),
    cho.length ? h('div', {class: 'the'}, h('h2', {text: `Đang chờ xử lý (${cho.length})`}), cho.map(x => vePhieu(x, d.phong, mo))) : '',
    xong.length ? h('div', {class: 'the'}, h('h2', {text: 'Đã xử lý / đã ghi (90 ngày)'}), xong.slice(0, 60).map(x => vePhieu(x, d.phong, mo))) : '');
  // bản nháp (chủ 27/12): đang ghi dở thoát ra vào lại vẫn còn
  nhapDx = taoNhap({goc: theDx, K: await kKey, ten: 'dx', bo: x => x === iTen, them: () => ({loai})});
  const nh = await nhapDx.doc();
  if (nh) {
    nhapDx.tamDung(true);
    if (lt && nh.t?.loai) { loai = nh.t.loai; veLoai(); }
    const n = nhapDx.dien(nh.v);
    nhapDx.tamDung(false);
    if (n) vungNhapDx.replaceChildren(baoNhap(h, nh.luc, () => nhapDx.xoa()));
  }
}
mo();
HDN.nutNoi(h, ['dx']);
