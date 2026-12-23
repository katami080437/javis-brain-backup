// Phiếu đề xuất xuất kho qua link (không cần đăng nhập). Chỉ gửi phiếu, không xem được tồn kho hay phiếu khác.
const $ = document.getElementById('pk');
const token = location.pathname.split('/').pop();
const h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
};
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const api = async (method, body) => {
  const r = await fetch('/api/pk/' + encodeURIComponent(token), {method, headers: method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
const TEN_LOAI = {ban: 'Xuất bán', dung: 'Xuất dùng'};
const soVN = s => Number(String(s || '').trim().replace(',', '.'));

async function mo() {
  let dl;
  try { dl = await api('GET'); } catch (e) { return $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Phiếu kho'}), h('div', {class: 'loi', text: e.message}))); }
  let mau = dl.mau.length === 1 ? dl.mau[0] : null;
  const o = new Map(); // vt_id -> {c, sl, v}
  const oTen = h('input', {type: 'text', autocomplete: 'name', placeholder: 'Họ và tên', value: localStorage.getItem('pk_ten') || ''});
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
    bao.replaceChildren();
    const ten = oTen.value.trim();
    const dong = [...o.values()].filter(x => x.c.checked && soVN(x.sl.value) > 0).map(x => ({vt_id: x.v.id, sl: x.sl.value.trim()}));
    const thieu = !ten ? 'Ghi họ tên người lập phiếu.' : (dl.mau.length > 1 && !mau) ? 'Chọn mẫu phiếu.' : !dong.length ? 'Chưa tích món nào.' : '';
    if (thieu) return bao.replaceChildren(h('div', {class: 'loi', text: thieu}));
    gui.disabled = true; gui.textContent = 'Đang gửi...';
    try {
      const kq = await api('POST', {nguoi_lap: ten, mau_id: mau?.id || null, loai: mau?.loai || 'dung', ma_kh: oMa.value.trim(), ghi_chu: oGhi.value.trim(), dong});
      localStorage.setItem('pk_ten', ten);
      $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Đã gửi phiếu'}),
        h('div', {class: 'xong'}, h('div', {text: 'Số phiếu'}), h('div', {class: 'so', text: kq.so}), h('div', {text: `${kq.mon} món · kho sẽ xuất theo phiếu này`})),
        h('p', {class: 'm', text: 'Đưa số phiếu cho kho khi nhận đồ. Sai thì báo kho huỷ, không gửi lại phiếu trùng.'}),
        h('button', {type: 'button', class: 'btn phu', text: 'Lập phiếu khác', onclick: () => mo()})));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); gui.disabled = false; gui.textContent = 'Gửi phiếu'; }
  });
  $.replaceChildren(
    h('div', {class: 'the dau'}, h('h1', {text: 'Phiếu đề xuất xuất kho'}), h('p', {class: 'm', text: dl.ten}), h('p', {class: 'm'}, h('span', {class: 'bat', text: '*'}), ' Bắt buộc')),
    h('div', {class: 'the'}, h('label', {class: 'o'}, 'Người lập phiếu ', h('span', {class: 'bat', text: '*'})), oTen,
      h('label', {class: 'o', text: 'Mã khách hàng'}), oMa, h('label', {class: 'o', text: 'Ghi chú'}), oGhi),
    vungMau, vungMon, vungThem, bao, h('div', {}, gui));
  veMon();
}
mo();
