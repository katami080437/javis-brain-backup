// Chia doanh số cho tư vấn hỗ trợ (chủ 30/12/2026): 1 khách có 2-3 tư vấn cùng chốt thì tư vấn giữ form tích "Chia doanh số",
// chọn 1-2 tư vấn hỗ trợ và ghi số tiền mỗi người được chia. Doanh thu mỗi người tính theo phần được chia,
// tư vấn giữ form chỉ còn phần còn lại (không cộng cả bill cho người giữ form nữa).
// Lưu 2 nơi: nd.chia trong phiếu mã hoá (máy giải mã tự tính) + gửi riêng {nguoi, tien} lên máy chủ (bot, hoa hồng).
export const TOI_DA_CHIA = 2;
export const chiaCua = nd => (Array.isArray(nd?.chia) ? nd.chia : []).filter(c => c && String(c.ten || '').trim() && Number(c.tien) > 0)
  .map(c => ({ten: String(c.ten).trim(), tien: Math.round(Number(c.tien))}));
// chia một khoản tiền của phiếu cho các người: [[tên, tiền], ...], người giữ form đứng đầu với phần còn lại.
// Tiền chia cộng lại vượt khoản gốc thì cắt ở khoản gốc (tổng vẫn đúng bằng khoản gốc)
export function chiaTien(chinh, chia, tien) {
  const ra = []; let con = Math.max(0, Number(tien) || 0);
  for (const c of chia || []) { const t = Math.min(con, Math.max(0, Number(c.tien) || 0)); if (t > 0) { ra.push([c.ten, t]); con -= t; } }
  return [[chinh, con], ...ra];
}

// khối giao diện trong form tư vấn, đặt ngay dưới ô Tổng tiền
export function khoiChia({h, soTien, vnd, tvDs, toi, layGoc}) {
  const tich = h('input', {type: 'checkbox', id: 'f_chia_ds'});
  const ten = () => tvDs().filter(t => t && t !== toi());
  const dong = Array.from({length: TOI_DA_CHIA}, (_, i) => {
    const chon = h('select', {id: 'f_chia_ten' + i}), tien = h('input', {id: 'f_chia_tien' + i, inputmode: 'numeric', placeholder: 'Số tiền được chia', class: 'o-tien'});
    tien.addEventListener('input', () => { const s = tien.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; ve(); });
    chon.addEventListener('change', ve);
    return {chon, tien, khoi: h('div', {class: 'hai', style: 'margin-top:6px'}, h('div', {}, chon), h('div', {class: 'tien-o'}, tien, h('span', {class: 'm', text: ' đ'})))};
  });
  const ghi = h('p', {class: 'm', style: 'font-weight:600'});
  const vung = h('div', {hidden: true}, ...dong.map(d => d.khoi), h('p', {class: 'm', text: 'Chọn tối đa 2 tư vấn hỗ trợ và ghi số tiền mỗi người được chia. Doanh thu của bạn = Tiền dịch vụ trừ phần đã chia.'}));
  const napTen = () => { for (const d of dong) { const cu = d.chon.value;
    d.chon.replaceChildren(h('option', {value: '', text: '-- chọn tư vấn hỗ trợ --'}), ...ten().map(t => h('option', {value: t, text: t})));
    if (cu && !ten().includes(cu)) d.chon.append(h('option', {value: cu, text: cu})); d.chon.value = cu; } };
  const lay = () => tich.checked ? dong.map(d => ({ten: d.chon.value, tien: soTien(d.tien.value)})).filter(c => c.ten || c.tien) : [];
  function ve() {
    const ds = lay().filter(c => c.ten && c.tien), cong = ds.reduce((a, c) => a + c.tien, 0), goc = layGoc();
    ghi.textContent = !tich.checked || !cong ? '' : `Chia cho hỗ trợ ${vnd(cong)}. Doanh thu của bạn còn ${vnd(Math.max(0, goc - cong))}${goc ? ` / ${vnd(goc)}` : ''}.`;
  }
  tich.addEventListener('change', () => { vung.hidden = !tich.checked; if (tich.checked) napTen(); ve(); });
  napTen();
  const khoi = h('div', {class: 'bg-tele'}, h('label', {class: 'o', for: 'f_chia_ds'}, tich, ' Chia doanh số cho tư vấn hỗ trợ'), vung, ghi);
  return {khoi, ve,
    // [{ten, tien}] đã lọc dòng trống
    lay: () => lay().filter(c => c.ten && c.tien),
    kiem() {
      if (!tich.checked) return [];
      const ds = lay(), loi = [];
      if (!ds.length) loi.push('Đã tích Chia doanh số: chọn tư vấn hỗ trợ và ghi số tiền được chia (không chia thì bỏ tích)');
      for (const c of ds) { if (!c.ten) loi.push('Chia doanh số: dòng có tiền nhưng chưa chọn tư vấn hỗ trợ'); if (!c.tien) loi.push(`Chia doanh số: chưa ghi số tiền chia cho ${c.ten}`); }
      const tenDs = ds.map(c => c.ten).filter(Boolean);
      if (new Set(tenDs).size < tenDs.length) loi.push('Chia doanh số: một tư vấn bị chọn 2 lần');
      const cong = ds.reduce((a, c) => a + (c.tien || 0), 0), goc = layGoc();
      if (goc && cong > goc) loi.push(`Chia doanh số: tiền chia ${vnd(cong)} lớn hơn Tiền dịch vụ ${vnd(goc)}`);
      if (!goc && cong) loi.push('Chia doanh số: chưa ghi Tiền dịch vụ nên chưa chia được');
      return loi;
    },
    dat(chia) { const ds = chia || []; tich.checked = ds.length > 0; vung.hidden = !tich.checked; napTen();
      dong.forEach((d, i) => { const c = ds[i];
        if (c && ![...d.chon.options].some(o => o.value === c.ten)) d.chon.append(h('option', {value: c.ten, text: c.ten}));
        d.chon.value = c?.ten || ''; d.tien.value = c?.tien ? Number(c.tien).toLocaleString('vi-VN') : ''; });
      ve(); },
    xoa() { this.dat([]); }};
}
