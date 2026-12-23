// Phiếu khách ký: mỗi bộ phận chụp ảnh các phiếu khách đã ký, gắn vào lần khách đến (goc_id).
// Ảnh niêm phong cho chủ (nhân viên gửi xong không xem lại được). Máy chủ chỉ biết phiếu nào đã có ảnh.
const TEN_VAI = {le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};

// Khối ô chụp ảnh từng phiếu của bộ phận mình. daCo: id phiếu đã có ảnh ở lần đến này
export function khoiKy(x, daCo = []) {
  const {h, dl} = x;
  const ds = (dl.phieu_ky || []).filter(p => p.vai === dl.vai);
  const o = ds.map(p => ({p, el: h('input', {type: 'file', multiple: true, accept: 'image/*'})}));
  const tt = h('div', {});
  const el = ds.length ? h('div', {class: 'bg-tele'},
    h('label', {class: 'o'}, 'Ảnh phiếu khách ký'),
    h('p', {class: 'm', text: 'Chụp từng phiếu khách đã ký. Phiếu có dấu * là bắt buộc: thiếu thì điều dưỡng không đóng được hồ sơ. Chưa ký kịp thì gửi trước, chụp bổ sung sau ở mục "Phiếu khách ký cần bổ sung".'}),
    o.map(r => h('div', {}, h('label', {class: 'o'}, r.p.ten, r.p.bat ? h('span', {class: 'bat', text: ' *'}) : null, h('span', {class: 'm ky-co', 'data-id': r.p.id})), r.el)), tt) : null;
  const danhDau = co => { if (el) for (const s of el.querySelectorAll('.ky-co')) s.textContent = co.includes(Number(s.dataset.id)) ? ' (đã có ảnh)' : ''; };
  danhDau(daCo);
  return {el, danhDau, co: () => o.some(r => r.el.files.length), xoa: () => { for (const r of o) r.el.value = ''; },
    // gửi ảnh phiếu cho lần đến goc_id
    gui: async (goc_id, ma, nguoi) => {
      const ky = [], ten = [];
      for (const r of o) {
        if (!r.el.files.length) continue;
        const tep = [];
        for (const f of r.el.files) tep.push(await x.C.niemPhong({src: await x.tepThanhSrc(f), ten: 'Phiếu ký: ' + r.p.ten + ' - ' + f.name}, x.pub));
        ky.push({phieu_id: r.p.id, tep}); ten.push(r.p.ten);
      }
      if (!ky.length) return null;
      const env = await x.C.niemPhong({ma_kh: ma, nguoi_gui: nguoi, buoc: 'phieu_ky', link: dl.ten, truong: [['Phiếu khách ký', ten.join(', ')]]}, x.pub);
      const r = await x.api('POST', '/ky', {goc_id, ma_kh: ma, nguoi, env, ky});
      for (const r2 of o) r2.el.value = '';
      return r;
    }};
}

// Thẻ "Phiếu khách ký cần bổ sung": hồ sơ điều dưỡng đã bấm đóng nhưng còn thiếu phiếu của bộ phận mình
export async function theBoSung(x, layTen) {
  const {h, dl, giaiK, gioVN} = x;
  const ds = dl.bo_sung || [];
  for (const r of ds) r.nd = await giaiK(r.env_k);
  const vung = h('div', {class: 'the'});
  const ve = () => {
    const cua = ds.filter(r => r.thieu.some(t => t.vai === dl.vai));
    if (!cua.length && dl.vai !== 'dd') return vung.replaceChildren(), vung.hidden = true;
    vung.hidden = false;
    vung.replaceChildren(h('h2', {text: `Phiếu khách ký cần bổ sung (${(dl.vai === 'dd' ? ds : cua).length})`}),
      !ds.length ? h('p', {class: 'm', text: 'Không có hồ sơ nào thiếu phiếu.'}) : null,
      (dl.vai === 'dd' ? ds : cua).map(r => {
        const ma = r.nd?.ma_kh || '?', cuaToi = r.thieu.filter(t => t.vai === dl.vai);
        const k = cuaToi.length ? khoiKy({...x, dl: {...dl, phieu_ky: (dl.phieu_ky || []).filter(p => cuaToi.some(t => t.id === p.id))}}) : null;
        const bao = h('div', {}), nut = k ? h('button', {class: 'btn', type: 'button', text: 'Gửi ảnh bổ sung'}) : null;
        if (nut) nut.onclick = async () => {
          const nguoi = layTen();
          if (nguoi.length < 2) return bao.replaceChildren(h('div', {class: 'loi', text: 'Ghi họ tên trước khi gửi'}));
          if (!k.co()) return bao.replaceChildren(h('div', {class: 'loi', text: 'Chưa chọn ảnh phiếu nào'}));
          nut.disabled = true; nut.textContent = 'Đang mã hoá và gửi...';
          try {
            const kq = await k.gui(r.goc_id, ma, nguoi);
            r.thieu = kq.thieu; ve();
          } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); nut.disabled = false; nut.textContent = 'Gửi ảnh bổ sung'; }
        };
        return h('div', {class: 'ev hen'},
          h('b', {text: `${ma} · điều dưỡng ${r.dd} bấm đóng ${gioVN(r.luc)} ${r.ngay ? r.ngay.split('-').reverse().slice(0, 2).join('/') : ''}`}),
          h('div', {class: 'loi'}, 'Thiếu: ', r.thieu.map(t => `${t.ten} (${TEN_VAI[t.vai]} ${t.nguoi.join(', ')})`).join('; ')),
          k ? [k.el, bao, nut] : h('p', {class: 'm', text: 'Chờ bộ phận khác bổ sung. Đủ phiếu bot sẽ báo để bấm Hoàn thiện lại.'}));
      }));
  };
  ve();
  return vung;
}

// Nút Hoàn thiện hồ sơ (điều dưỡng): thiếu phiếu bắt buộc thì không đóng được, bot báo người phụ trách
export function nutHoanThien(x, khach, layTen, xong) {
  const {h, api} = x;
  const bao = h('div', {});
  if (khach.ht?.xong) return h('div', {class: 'xong', text: `Hồ sơ đã hoàn thiện (${khach.ht.nguoi})`});
  const nut = h('button', {class: 'btn sec', type: 'button', text: 'Hoàn thiện hồ sơ'});
  nut.onclick = async () => {
    const nguoi = layTen(), ma = khach.nd?.ma_kh;
    if (nguoi.length < 2) return bao.replaceChildren(h('div', {class: 'loi', text: 'Ghi tên điều dưỡng trước'}));
    if (!confirm(`Đóng hồ sơ ${ma}? App sẽ kiểm đủ ảnh phiếu khách ký của các bộ phận.`)) return;
    nut.disabled = true;
    try {
      const r = await api('POST', '/hoan-thien', {goc_id: khach.id, ma_kh: ma, nguoi});
      if (r.xong) { khach.ht = {xong: 1, nguoi}; bao.replaceChildren(h('div', {class: 'xong', text: `Đã hoàn thiện hồ sơ ${ma}.`})); nut.remove(); xong?.(); return; }
      bao.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `CHƯA đóng được hồ sơ ${ma}: thiếu ${r.thieu.length} ảnh phiếu khách ký`}),
        r.thieu.map(t => h('div', {text: `- ${t.ten}: ${TEN_VAI[t.vai]} ${t.nguoi.join(', ')}`})),
        h('div', {text: 'Bot đã báo người phụ trách bổ sung. Đủ phiếu bot báo lại, bấm Hoàn thiện lần nữa.'})));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nut.disabled = false; }
  };
  return h('div', {}, nut, bao);
}
