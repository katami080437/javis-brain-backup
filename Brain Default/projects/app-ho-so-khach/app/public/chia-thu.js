// Thu tiền chia theo hình thức (chủ 27/12): mỗi dòng Tiền mặt / Chuyển khoản / Quẹt thẻ có số tiền và ảnh riêng
// (tiền mặt chụp phiếu thu, chuyển khoản chụp bill). Dòng nào có tiền thì bắt buộc ảnh của dòng đó.
export const HT_THU = ['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ'];
const ANH = {'Tiền mặt': 'Ảnh phiếu thu / tiền mặt', 'Chuyển khoản': 'Ảnh bill chuyển khoản', 'Quẹt thẻ': 'Ảnh bill quẹt thẻ'};
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function chiaThu({h, soTien}, id) {
  const fmt = n => n ? n.toLocaleString('vi-VN') : '';
  const tongEl = h('div', {class: 'm'});
  const dong = HT_THU.map((ht, i) => {
    const tien = h('input', {inputmode: 'numeric', placeholder: 'Số tiền ' + ht.toLowerCase(), class: 'o-tien', id: `${id}_t${i}`});
    const anh = h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf,.pdf', id: `${id}_a${i}`});
    tien.addEventListener('input', () => { const s = tien.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; veTong(); });
    return {ht, tien, anh, khoi: h('div', {class: 'bg-tele', style: 'margin:0'}, h('label', {class: 'o', for: tien.id}, h('b', {text: ht})), tien,
      h('label', {class: 'o', for: anh.id, text: ANH[ht]}), anh)};
  });
  const so = d => soTien(d.tien.value);
  const tong = () => dong.reduce((t, d) => t + so(d), 0);
  // ra.layCan() -> {so, nhan}: số ở ô trên (Đã thu / Số tiền phí / Còn nợ) mà 3 ô phải cộng ra đúng bằng
  const veTong = () => {
    const t = tong(), c = ra.layCan?.() || {}, lech = t && c.so && t !== c.so;
    tongEl.style.color = lech ? '#c62828' : ''; tongEl.style.fontWeight = lech ? '700' : '';
    tongEl.textContent = !t ? 'Ghi số tiền vào ô khách đã trả. Trả cả tiền mặt và chuyển khoản thì ghi cả 2 ô, mỗi ô 1 ảnh.'
      : lech ? `Cộng 3 ô là ${fmt(t)} đ, CHƯA KHỚP ${c.nhan} ${fmt(c.so)} đ (${t < c.so ? 'thiếu' : 'thừa'} ${fmt(Math.abs(c.so - t))} đ). Sửa lại cho khớp mới gửi được.`
      : `Tổng đã thu: ${fmt(t)} đ${c.so ? ' - khớp ' + c.nhan + ' ✓' : ''}`;
    if (ra.onDoi) ra.onDoi(t);
  };
  const ra = {
    // 3 ô nằm song song (máy rộng), điện thoại tự xuống dòng
    khoi: h('div', {}, h('div', {style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px'}, dong.map(d => d.khoi)), tongEl),
    tong, ve: () => veTong(),
    // "Tiền mặt 2.000.000 đ + Chuyển khoản 3.000.000 đ"
    moTa: () => dong.filter(so).map(d => `${d.ht} ${fmt(so(d))} đ`).join(' + '),
    soTep: () => dong.reduce((t, d) => t + (so(d) ? d.anh.files.length : 0), 0),
    tep: () => dong.flatMap(d => so(d) ? [...d.anh.files].map(f => ({f, ht: d.ht})) : []),
    // can: số phải khớp (0 = không kiểm); coAnhCu: sửa phiếu đã có bill thì không bắt chụp lại
    kiem: (can, coAnhCu, ten = 'tiền') => {
      const loi = [], t = tong(), c = ra.layCan?.() || {};
      if (!can && c.so) can = c.so;
      if (!t) loi.push(`Chưa ghi số ${ten} đã thu ở dòng Tiền mặt / Chuyển khoản / Quẹt thẻ`);
      for (const d of dong) {
        if (so(d) && !d.anh.files.length && !coAnhCu) loi.push(`Dòng ${d.ht} có ${fmt(so(d))} đ nhưng chưa có ảnh`);
        if (!so(d) && d.anh.files.length) loi.push(`Dòng ${d.ht} có ảnh nhưng chưa ghi số tiền`);
      }
      if (t && can && t !== can) loi.push(`Cộng 3 ô thu là ${fmt(t)} đ, không khớp ${c.nhan || 'số'} ${fmt(can)} đ đã ghi ở trên. Sửa lại cho khớp.`);
      return loi;
    },
    // sửa phiếu: đọc lại "Tiền mặt 2.000.000 đ + Chuyển khoản 3.000.000 đ" (phiếu cũ chỉ có tên hình thức thì để trống)
    datTu: s => { for (const d of dong) { const m = khongDau(s).match(new RegExp(khongDau(d.ht) + '\\s+([\\d.]+)')); d.tien.value = m ? fmt(soTien(m[1])) : ''; } veTong(); },
    xoa: () => { for (const d of dong) { d.tien.value = ''; d.anh.value = ''; } veTong(); },
  };
  veTong();
  return ra;
}
