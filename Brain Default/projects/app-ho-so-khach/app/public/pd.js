import {datIcon} from './fav.js';
datIcon('DP', '#b45309');
// Trang duyệt phiếu cho trưởng bộ phận (link riêng, không đăng nhập). Chỉ thấy phiếu của link mình phụ trách.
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
const api = async (method, body) => {
  const r = await fetch('/api/pd/' + encodeURIComponent(token), {method, headers: method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
const gio = t => new Date(t).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
const ngay = d => String(d || '').split('-').reverse().join('/');
const sl = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('vi-VN');
const TT = {da_dung: 'Đã duyệt', cho_xuat: 'Đã duyệt, chờ kho xuất', da_xuat: 'Đã duyệt, đã xuất', tu_choi: 'Đã từ chối', huy: 'Đã huỷ'};

function bang(ph) {
  const cdv = ph.kieu === 'cong_dv';
  const nhom = cdv ? [['ban', 'Sản phẩm bán'], ['dung', 'Vật tư phòng mổ']] : [[null, 'Vật tư']];
  return [
    cdv ? h('div', {}, h('div', {}, h('b', {text: 'Dịch vụ: '}), ph.dich_vu || ''),
      h('div', {class: 'm', text: [`Ngày làm ${ngay(ph.ngay)}`, ph.gio_vao ? `vào ${ph.gio_vao}` : '', ph.gio_ra ? `ra ${ph.gio_ra}` : ''].filter(Boolean).join(' · ')}),
      h('table', {class: 'bang-cong'}, h('thead', {}, h('tr', {}, h('th', {text: 'Phân loại'}), h('th', {text: 'Phụ trách'}))),
        h('tbody', {}, (ph.cong || []).map(c => h('tr', {}, h('td', {text: c.vai}), h('td', {text: c.nguoi}))),
          ph.nguoi_ban ? h('tr', {}, h('td', {text: 'Người bán'}), h('td', {text: ph.nguoi_ban})) : null))) : null,
    nhom.map(([lo, ten]) => {
      const ds = ph.dong.filter(d => !d.huy && (!lo || d.loai === lo));
      return ds.length ? h('div', {}, h('b', {text: ten}),
        h('table', {class: 'bang-cong'}, h('tbody', {}, ds.map(d => h('tr', {}, h('td', {text: d.ten || '?'}), h('td', {text: `${sl(d.sl)} ${d.dvt || ''}`})))))) : null;
    }),
    ph.ghi_chu ? h('p', {class: 'm', text: 'Ghi chú: ' + ph.ghi_chu}) : null,
  ];
}

async function mo() {
  let dl;
  try { dl = await api('GET'); } catch (e) { return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Duyệt phiếu'}), h('div', {class: 'loi', text: e.message}))); }
  const oTen = h('input', {type: 'text', autocomplete: 'name', placeholder: 'Họ tên người duyệt', value: localStorage.getItem('pd_ten') || ''});
  const duyet = async (ph, ok, nut, bao) => {
    const ten = oTen.value.trim();
    if (ten.length < 2) { bao.replaceChildren(h('div', {class: 'loi', text: 'Ghi họ tên người duyệt ở đầu trang.'})); oTen.focus(); return; }
    let ly = '';
    if (!ok) { ly = prompt('Lý do từ chối (nhân viên sẽ phải lập lại phiếu)?') || ''; if (!ly.trim()) return; }
    nut.disabled = true;
    try { await api('POST', {id: ph.id, ok, ly_do: ly, nguoi: ten}); localStorage.setItem('pd_ten', ten); mo(); }
    catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); nut.disabled = false; }
  };
  $.replaceChildren(
    h('div', {class: 'the dau'}, h('h1', {text: 'Duyệt phiếu'}), h('p', {class: 'm', text: dl.ten}),
      h('p', {class: 'm', text: 'Kiểm từng phiếu: đúng người làm, đúng số vật tư thì bấm Duyệt. Duyệt xong app mới trừ kho và tính công. Sai thì Từ chối, ghi lý do để nhân viên lập lại.'}),
      h('label', {class: 'o'}, 'Người duyệt ', h('span', {class: 'bat', text: '*'})), oTen),
    dl.cho.length ? dl.cho.map(ph => {
      const bao = h('div', {}), ok = h('button', {type: 'button', class: 'btn', text: 'Duyệt'}), ko = h('button', {type: 'button', class: 'btn phu', text: 'Từ chối'});
      ok.addEventListener('click', () => duyet(ph, true, ok, bao)); ko.addEventListener('click', () => duyet(ph, false, ko, bao));
      return h('div', {class: 'the'}, h('h2', {text: `${ph.kieu === 'cong_dv' ? 'Phiếu công' : 'Phiếu xuất kho'} ${ph.so}`}),
        h('p', {class: 'm', text: `Mã KH ${ph.ma_kh || '-'} · ${ph.nguoi_lap} · gửi ${gio(ph.luc)}`}), bang(ph), bao, h('div', {class: 'hai'}, h('div', {}, ok), h('div', {}, ko)));
    }) : h('div', {class: 'the'}, h('div', {class: 'xong', text: 'Không còn phiếu nào chờ duyệt.'})),
    dl.xong.length ? h('div', {class: 'the'}, h('h2', {text: 'Đã xử lý 3 ngày gần đây'}),
      dl.xong.map(ph => h('div', {class: 'mon'}, h('span', {class: 'ten', text: `${ph.so} · ${ph.ma_kh || '-'} · ${TT[ph.trang_thai] || ph.trang_thai}${ph.trang_thai === 'tu_choi' ? ': ' + (ph.huy_ly_do || '') : ''}`}), h('span', {class: 'm', text: ph.nguoi_duyet || ''})))) : null,
    h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: () => mo()}));
}
mo();
HDN.nutNoi(h, ['pd']);
