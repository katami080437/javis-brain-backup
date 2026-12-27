import {datIcon} from './fav.js';
datIcon('PK', '#0f766e');
// Phiếu đề xuất xuất kho qua link (không cần đăng nhập). Chỉ gửi phiếu, không xem được tồn kho hay phiếu khác.
// append/replaceChildren gốc biến null thành chữ "null": lọc bỏ giá trị rỗng
for (const fn of ['append', 'prepend', 'replaceChildren']) {
  const goc = Element.prototype[fn];
  if (goc.__loc) continue;
  const moi = function (...kids) { return goc.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
  moi.__loc = true; Element.prototype[fn] = moi;
}
const $ = document.getElementById('pk');
const token = location.pathname.split('/').pop();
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
const nhomChoVai = vai => { const v = khongDau(vai).trim();
  if (v.startsWith('phau thuat vien')) return ['Bác sĩ']; if (v.startsWith('phu mo')) return ['Bác sĩ', 'Điều dưỡng'];
  if (v.startsWith('chay ngoai') || v.startsWith('nguoi ban')) return ['Điều dưỡng']; if (v.startsWith('kham truoc mo')) return ['Bác sĩ', 'HSCC']; return null; };
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const api = async (method, body) => {
  const r = await fetch('/api/pk/' + encodeURIComponent(token), {method, headers: method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
const TEN_LOAI = {ban: 'Xuất bán', dung: 'Xuất dùng'};
let chung = null, tieuDe = null, cong = null;
// Phiếu chính máy này đã gửi: giữ mã tra để xem được duyệt hay bị từ chối
const KHOA_GUI = 'pk_gui:' + token;
const daGui = () => { try { return JSON.parse(localStorage.getItem(KHOA_GUI) || '[]').filter(x => x.t > Date.now() - 14 * 864e5); } catch { return []; } };
const ghiGui = tra => { if (tra) localStorage.setItem(KHOA_GUI, JSON.stringify([{tra, t: Date.now()}, ...daGui()].slice(0, 30))); };
const TT = {cho_duyet: ['Chờ duyệt', 'cho'], tu_choi: ['Bị từ chối', 'tu-choi'], huy: ['Đã huỷ', 'tu-choi'], cho_xuat: ['Đã duyệt', 'ok'], da_xuat: ['Đã duyệt, kho đã xuất', 'ok'], da_dung: ['Đã duyệt', 'ok']};
async function vePhieuDaGui(vung) {
  const ds = daGui(); if (!ds.length) return;
  let kq;
  try {
    const r = await fetch('/api/pk/' + encodeURIComponent(token) + '/tt', {method: 'POST', headers: {'content-type': 'application/json', 'x-hoso': '1'}, body: JSON.stringify({tra: ds.map(x => x.tra)})});
    kq = (await r.json()).ds || [];
  } catch { return; }
  if (!kq.length) return;
  const tu = kq.filter(x => x.trang_thai === 'tu_choi').length;
  const gioVN = t => new Date(t).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
  vung.replaceChildren(h('div', {class: 'the' + (tu ? ' co-tu-choi' : '')},
    h('h2', {text: tu ? `Phiếu bạn đã gửi · ${tu} phiếu BỊ TỪ CHỐI` : 'Phiếu bạn đã gửi'}),
    kq.map(x => { const [nhan, lop] = TT[x.trang_thai] || [x.trang_thai, 'cho'];
      return h('div', {class: 'pg-dong'},
        h('div', {}, h('b', {text: x.so}), h('span', {class: 'm', text: ` · ${gioVN(x.luc)}${x.ma_kh ? ' · ' + x.ma_kh : ''}${x.dich_vu ? ' · ' + x.dich_vu : ''}`}), ' ', h('span', {class: 'pg-tt ' + lop, text: nhan})),
        x.trang_thai === 'tu_choi' ? h('div', {class: 'loi', text: `Lý do: ${x.ly_do || '(không ghi)'}${x.nguoi_duyet ? ' · người duyệt ' + String(x.nguoi_duyet).replace(/ \(link duyệt\)$/, '') : ''}. Sửa lại rồi gửi phiếu mới.`}) : null); }),
    h('p', {class: 'm', text: 'Chỉ hiện phiếu gửi từ máy này trong 14 ngày.'})));
}
const soVN = s => Number(String(s || '').trim().replace(',', '.'));

async function mo() {
  let dl;
  try { dl = await api('GET'); } catch (e) { return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Phiếu kho'}), h('div', {class: 'loi', text: e.message}))); }
  let mau = dl.mau.length === 1 ? dl.mau[0] : null;
  const o = new Map(); // vt_id -> {c, sl, v}
  const oTen = h('input', {type: 'text', autocomplete: 'name', list: 'pk-ns', placeholder: 'Họ và tên', value: localStorage.getItem('pk_ten') || ''});
  document.body.append(h('datalist', {id: 'pk-ns'}, (dl.nhan_su || []).map(n => h('option', {value: n.ten}))));
  const oMa = h('input', {type: 'text', placeholder: 'vd KH46057 (bỏ trống nếu xuất dùng chung)'});
  const oGhi = h('textarea', {placeholder: 'Ghi chú cho kho (không ghi tên, SĐT khách)'});
  const vungMau = h('div', {}), vungMon = h('div', {}), vungThem = h('div', {}), bao = h('div', {});
  const dongMon = (v, slMacDinh, tich) => {
    const c = h('input', {type: 'checkbox', checked: tich || null});
    const sl = h('input', {inputmode: 'decimal', placeholder: 'SL', value: tich ? String(slMacDinh || 1) : ''});
    c.addEventListener('change', () => { if (c.checked && !sl.value) sl.value = String(slMacDinh || 1); if (!c.checked) sl.value = ''; });
    sl.addEventListener('input', () => { c.checked = soVN(sl.value) > 0; });
    o.set(v.id, {c, sl, v});
    return h('div', {class: 'mon'}, c, h('span', {class: 'ten', text: v.ten + (v.dvt ? ` (${v.dvt})` : '')}), sl);
  };
  const veMon = () => {
    o.clear();
    if (chung) { chung.hidden = mau?.kieu === 'cong_dv'; if (!chung.hidden) chung.replaceChildren(h('label', {class: 'o'}, 'Người lập phiếu ', h('span', {class: 'bat', text: '*'})), oTen,
      h('label', {class: 'o', text: 'Mã khách hàng'}), oMa, h('label', {class: 'o', text: 'Ghi chú'}), oGhi); }
    if (tieuDe) tieuDe.textContent = mau?.kieu === 'cong_dv' ? 'Phiếu công dịch vụ' : 'Phiếu đề xuất xuất kho';
    if (mau?.kieu === 'cong_dv') return veCong(dl, mau, {oTen, oMa, oGhi, vungMon, vungThem});
    vungMon.replaceChildren(mau ? h('div', {class: 'the'}, h('h2', {text: `${mau.ten} · ${TEN_LOAI[mau.loai] || ''}`}),
      h('p', {class: 'm', text: 'Tích món cần lấy và sửa số lượng nếu khác.'}), mau.ds.map(x => dongMon({id: x.vt_id, ten: x.ten, dvt: x.dvt}, x.sl, false))) : '');
    veThem();
  };
  const veThem = () => {
    const tim = h('input', {type: 'search', placeholder: 'Gõ tên vật tư để thêm món ngoài mẫu...'}), kq = h('div', {class: 'cuon'});
    const loc = () => {
      const q = khongDau(tim.value.trim());
      kq.replaceChildren(...(q.length < 2 ? [h('p', {class: 'm', text: 'Gõ ít nhất 2 chữ.'})] : dl.vt.filter(v => !o.has(v.id) && khongDau(v.ten).includes(q)).slice(0, 30)
        .map(v => h('div', {class: 'mon'}, h('span', {class: 'ten', text: v.ten + (v.dvt ? ` (${v.dvt})` : '')}),
          h('button', {type: 'button', class: 'btn phu', text: 'Thêm', onclick: () => { them.append(dongMon(v, 1, true)); tim.value = ''; loc(); }})))));
    };
    tim.addEventListener('input', loc);
    const them = h('div', {});
    vungThem.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Món khác'}), them, tim, kq));
    loc();
  };
  if (dl.mau.length > 1) {
    const nut = dl.mau.map(m => h('button', {type: 'button', text: m.ten, onclick: () => { mau = m; nut.forEach(b => b.classList.toggle('on', b.textContent === m.ten)); veMon(); }}));
    vungMau.replaceChildren(h('div', {class: 'the'}, h('h2', {}, 'Chọn mẫu phiếu ', h('span', {class: 'bat', text: '*'})), h('div', {class: 'chon'}, nut)));
  }
  const gui = h('button', {type: 'button', class: 'btn', text: 'Gửi phiếu'});
  gui.addEventListener('click', async () => {
    if (mau?.kieu === 'cong_dv') return guiCong(dl, mau, {oTen, oMa, oGhi, bao, gui});
    bao.replaceChildren();
    const ten = oTen.value.trim();
    const dong = [...o.values()].filter(x => x.c.checked && soVN(x.sl.value) > 0).map(x => ({vt_id: x.v.id, sl: x.sl.value.trim()}));
    const thieu = !ten ? 'Ghi họ tên người lập phiếu.' : (dl.mau.length > 1 && !mau) ? 'Chọn mẫu phiếu.' : !dong.length ? 'Chưa tích món nào.' : '';
    if (thieu) return bao.replaceChildren(h('div', {class: 'loi', text: thieu}));
    gui.disabled = true; gui.textContent = 'Đang gửi...';
    try {
      const kq = await api('POST', {nguoi_lap: ten, mau_id: mau?.id || null, loai: mau?.loai || 'dung', ma_kh: oMa.value.trim(), ghi_chu: oGhi.value.trim(), dong});
      localStorage.setItem('pk_ten', ten); ghiGui(kq.tra);
      $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Đã gửi phiếu'}),
        h('div', {class: 'xong'}, h('div', {text: 'Số phiếu'}), h('div', {class: 'so', text: kq.so}), h('div', {text: `${kq.mon} món · đang chờ trưởng bộ phận duyệt`})),
        h('p', {class: 'm', text: 'Duyệt xong kho mới xuất. Đưa số phiếu cho kho khi nhận đồ. Sai thì báo người duyệt từ chối, không gửi lại phiếu trùng.'}),
        h('button', {type: 'button', class: 'btn phu', text: 'Lập phiếu khác', onclick: () => mo()})));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); gui.disabled = false; gui.textContent = 'Gửi phiếu'; }
  });
  const vungChung = h('div', {class: 'the'}, h('label', {class: 'o'}, 'Người lập phiếu ', h('span', {class: 'bat', text: '*'})), oTen,
    h('label', {class: 'o', text: 'Mã khách hàng'}), oMa, h('label', {class: 'o', text: 'Ghi chú'}), oGhi);
  const vungDaGui = h('div', {}); vePhieuDaGui(vungDaGui);
  chung = vungChung; tieuDe = h('h1', {text: dl.mau.length === 1 && dl.mau[0].kieu === 'cong_dv' ? 'Phiếu công dịch vụ' : 'Phiếu đề xuất xuất kho'});
  $.replaceChildren(...[
    h('div', {class: 'the dau'}, tieuDe, h('p', {class: 'm', text: dl.ten}), h('p', {class: 'm'}, h('span', {class: 'bat', text: '*'}), ' Bắt buộc')),
    vungDaGui, vungChung,
    vungMau, vungMon, vungThem, bao, h('div', {}, gui)].filter(x => x != null && x !== false));
  veMon();
}

// ---------- Phiếu công dịch vụ: điều dưỡng ghi sau ca ----------
function veCong(dl, mau, {oTen, oMa, oGhi, vungMon, vungThem}) {
  const ds = h('datalist', {id: 'pk-nguoi'}, (dl.nguoi || []).map(n => h('option', {value: n})));
  const oDv = h('input', {type: 'text', placeholder: 'vd Laser 3 búi trĩ độ 3 (triệt mạch)'});
  const oNgay = h('input', {type: 'date', value: dl.hom_nay, max: dl.hom_nay});
  const oVao = h('input', {type: 'time'}), oRa = h('input', {type: 'time'});
  const ddThem = (dl.dieu_duong || []).filter(t => !(dl.nhan_su || []).some(x => x.ten === t)).map(ten => ({ten, nhom: 'Điều dưỡng'}));
  const chung = dl.nhan_su?.length ? [...dl.nhan_su, ...ddThem] : null, dsTen = chung ? chung.map(x => x.ten) : (mau.nguoi || []);
  // có nhóm thì gom tên theo nhóm (Bác sĩ, Điều dưỡng...) cho dễ tìm
  const opTen = vai => { if (!chung) return dsTen.map(n => h('option', {value: n, text: n}));
    const cho = nhomChoVai(vai), loc = cho && chung.some(x => cho.includes(x.nhom)) ? chung.filter(x => cho.includes(x.nhom)) : chung;
    const g = new Map(); for (const x of loc) { const k = x.nhom || 'Khác'; if (!g.has(k)) g.set(k, []); g.get(k).push(x.ten); }
    return g.size === 1 && g.has('Khác') ? dsTen.map(n => h('option', {value: n, text: n})) : [...g].map(([k, ds]) => h('optgroup', {label: k}, ds.map(n => h('option', {value: n, text: n})))); };
  // Ô tên: có danh sách nhân sự chung thì CHỈ được chọn (tổng hợp công không lệch tên); danh sách riêng của mẫu thì có thêm "Khác"; không có thì gõ
  const oChonTen = (goiY, vai) => {
    const go = h('input', {type: 'text', list: 'pk-nguoi', placeholder: goiY});
    if (!dsTen.length) { go.lay = () => go.value.trim(); return go; }
    const s = h('select', {}, h('option', {value: '', text: '- Chọn tên -'}), opTen(vai), chung ? null : h('option', {value: '*', text: 'Khác (tự ghi)'}));
    go.hidden = true;
    s.addEventListener('change', () => { go.hidden = s.value !== '*'; if (!go.hidden) go.focus(); });
    const o = h('div', {class: 'chon-ten'}, s, go);
    o.lay = () => s.value === '*' ? go.value.trim() : s.value;
    return o;
  };
  const oBan = oChonTen('Tên người bán', 'Người bán');
  const hangCong = h('tbody', {}), dongSl = [];
  const motCong = (vai, sua) => {
    const v = sua ? h('input', {type: 'text', placeholder: 'Phân loại (vd Gây tê)'}) : null;
    const n = oChonTen('Họ tên người phụ trách', vai);
    const el = h('tr', {}, h('td', {}, v || h('b', {text: vai})), h('td', {}, n));
    el.lay = () => ({vai: v ? v.value.trim() : vai, nguoi: n.lay()});
    hangCong.append(el);
  };
  for (const v of (mau.vai || ['Phẫu thuật viên', 'Phụ mổ chính', 'Chạy ngoài'])) motCong(v);
  motCong('', true); motCong('', true);
  const dongVt = (x, loai) => {
    const sl = h('input', {inputmode: 'decimal', placeholder: '0'});
    sl.lay = () => ({vt_id: x.vt_id ?? x.id, sl: sl.value.trim(), loai});
    dongSl.push(sl);
    return h('div', {class: 'mon'}, h('span', {class: 'ten', text: x.ten + (x.dvt ? ` (${x.dvt})` : '')}), sl);
  };
  const ban = mau.ds.filter(x => x.loai === 'ban'), dung = mau.ds.filter(x => x.loai !== 'ban');
  const themBan = h('div', {}), themDung = h('div', {});
  const timThem = (dich, loai) => {
    const tim = h('input', {type: 'search', placeholder: 'Món khác: gõ tên để thêm...'}), kq = h('div', {});
    tim.addEventListener('input', () => {
      const q = khongDau(tim.value.trim());
      kq.replaceChildren(...(q.length < 2 ? [] : dl.vt.filter(v => khongDau(v.ten).includes(q)).slice(0, 8).map(v =>
        h('div', {class: 'mon'}, h('span', {class: 'ten', text: v.ten}), h('button', {type: 'button', class: 'btn phu', text: 'Thêm', onclick: () => { dich.append(dongVt(v, loai)); tim.value = ''; kq.replaceChildren(); }})))));
    });
    return [tim, kq];
  };
  cong = {oDv, oNgay, oVao, oRa, oBan, hangCong, dongSl};
  vungMon.replaceChildren(ds,
    h('div', {class: 'the'}, h('h2', {text: 'Thông tin ca'}),
      h('label', {class: 'o'}, 'Người lập phiếu (điều dưỡng) ', h('span', {class: 'bat', text: '*'})), oTen,
      h('label', {class: 'o'}, 'Mã KH ', h('span', {class: 'bat', text: '*'})), oMa,
      h('label', {class: 'o'}, 'Dịch vụ đã làm ', h('span', {class: 'bat', text: '*'})), oDv,
      h('label', {class: 'o', text: 'Ngày làm'}), oNgay,
      h('div', {class: 'hai'}, h('div', {}, h('label', {class: 'o', text: 'Giờ vào'}), oVao), h('div', {}, h('label', {class: 'o', text: 'Giờ ra'}), oRa)),
      h('p', {class: 'm', text: 'Không ghi tên, năm sinh hay SĐT khách, chỉ mã KH.'})),
    h('div', {class: 'the'}, h('h2', {}, 'Công người làm ', h('span', {class: 'bat', text: '*'})),
      h('p', {class: 'm', text: 'Ghi tên người phụ trách từng việc. Việc nào không có người thì để trống. Hai dòng cuối dành cho việc khác: ghi cả phân loại và tên.'}),
      h('table', {class: 'bang-cong'}, h('thead', {}, h('tr', {}, h('th', {text: 'Phân loại'}), h('th', {text: 'Phụ trách'}))), hangCong),
      h('button', {type: 'button', class: 'btn phu', text: '+ Thêm dòng', onclick: () => motCong('', true)})),
    h('div', {class: 'the'}, h('h2', {text: 'Sản phẩm bán'}), h('label', {class: 'o', text: 'Người bán'}), oBan, ban.map(x => dongVt(x, 'ban')), themBan, timThem(themBan, 'ban')),
    h('div', {class: 'the'}, h('h2', {text: 'Vật tư phòng mổ'}), h('p', {class: 'm', text: 'Chỉ điền số ở món có dùng, món không dùng để trống.'}), dung.map(x => dongVt(x, 'dung')), themDung, timThem(themDung, 'dung')),
    h('div', {class: 'the'}, h('label', {class: 'o', text: 'Ghi chú'}), oGhi));
  vungThem.replaceChildren();
}
async function guiCong(dl, mau, {oTen, oMa, oGhi, bao, gui}) {
  bao.replaceChildren();
  const c = cong, ten = oTen.value.trim();
  const ds = c.hangCong.children.length ? [...c.hangCong.children].map(el => el.lay()).filter(x => x.vai && x.nguoi) : [];
  const dong = c.dongSl.map(i => i.lay()).filter(x => soVN(x.sl) > 0);
  const thieuVai = [...c.hangCong.children].some(el => { const x = el.lay(); return x.nguoi && !x.vai; });
  const sai = c.dongSl.some(i => i.value.trim() && !(soVN(i.value) > 0));
  const thieu = !ten ? 'Ghi họ tên người lập phiếu.' : !oMa.value.trim() ? 'Ghi mã KH.' : !c.oDv.value.trim() ? 'Ghi dịch vụ đã làm.' : !ds.length ? 'Ghi ít nhất 1 người làm.' : thieuVai ? 'Dòng có tên người nhưng thiếu phân loại.' : sai ? 'Số lượng phải là số.' : '';
  if (thieu) { bao.replaceChildren(h('div', {class: 'loi', text: thieu})); return; }
  gui.disabled = true; gui.textContent = 'Đang gửi...';
  try {
    const kq = await api('POST', {nguoi_lap: ten, mau_id: mau.id, ma_kh: oMa.value.trim(), dich_vu: c.oDv.value.trim(), ngay: c.oNgay.value, gio_vao: c.oVao.value, gio_ra: c.oRa.value,
      cong: ds, nguoi_ban: c.oBan.lay(), ghi_chu: oGhi.value.trim(), dong});
    localStorage.setItem('pk_ten', ten); ghiGui(kq.tra);
    $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Đã gửi phiếu công'}),
      h('div', {class: 'xong'}, h('div', {text: 'Số phiếu'}), h('div', {class: 'so', text: kq.so}), h('div', {text: `${ds.length} người làm · ${kq.mon} món vật tư · chờ duyệt`})),
      h('p', {class: 'm', text: 'Phiếu đã gửi tới trưởng bộ phận. Duyệt xong mới tính công và trừ vật tư. Sai thì báo người duyệt từ chối, đừng gửi lại phiếu trùng.'}),
      h('button', {type: 'button', class: 'btn phu', text: 'Lập phiếu khác', onclick: () => mo()})));
  } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); gui.disabled = false; gui.textContent = 'Gửi phiếu'; }
}
mo();
HDN.nutNoi(h, ['pk']);
