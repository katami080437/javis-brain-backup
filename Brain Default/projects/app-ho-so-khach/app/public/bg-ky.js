// tệp không phải ảnh (video, ghi âm, PDF...): phát ngay hoặc tải về
function tepKhac(o, ten) {
  const i = o.src.indexOf(','), mime = o.src.slice(5, o.src.indexOf(';')) || 'application/octet-stream', b = atob(o.src.slice(i + 1)), u = new Uint8Array(b.length);
  for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
  const url = URL.createObjectURL(new Blob([u], {type: mime})), loai = mime.startsWith('video/') ? 'video' : mime.startsWith('audio/') ? 'audio' : null;
  return h('div', {style: 'margin:4px 0'}, loai ? h(loai, {src: url, controls: true, preload: 'metadata', playsinline: true, style: 'max-width:100%;max-height:360px'}) : null,
    h('div', {}, h('a', {href: url, download: o.ten || ten || 'tep', text: (loai === 'video' ? 'Video' : loai === 'audio' ? 'Ghi âm' : 'Tệp ' + (o.ten || '')) + ' · tải về'})));
}
// Phiếu khách ký: mỗi bộ phận chụp ảnh các phiếu khách đã ký, gắn vào lần khách đến (goc_id).
// Ảnh niêm phong cho chủ + 1 bản mã bằng khoá bàn giao để LỄ TÂN kiểm lại trước khi đóng hồ sơ.
// Máy chủ chỉ biết phiếu nào đã có ảnh. Lễ tân chụp được mọi phiếu, tư vấn/điều dưỡng chụp phiếu của mình.
const TEN_VAI = {le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};

// Khối ô chụp ảnh từng phiếu của bộ phận mình. daCo: id phiếu đã có ảnh ở lần đến này
export function khoiKy(x, daCo = []) {
  const {h, dl} = x;
  const ds = (dl.phieu_ky || []).filter(p => dl.vai === 'le_tan' || p.vai === dl.vai);
  const o = ds.map(p => ({p, el: h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'})}));
  const tt = h('div', {});
  const el = ds.length ? h('div', {class: 'bg-tele'},
    h('label', {class: 'o'}, 'Ảnh hồ sơ (phiếu khách ký)'),
    h('p', {class: 'm', text: 'Chụp rõ từng phiếu, đủ chữ ký (cả chữ ký bác sĩ nếu phiếu cần). Phiếu có dấu * là bắt buộc: thiếu hoặc ảnh không đạt thì lễ tân không đóng được hồ sơ. Chưa ký kịp thì chụp bổ sung sau ở mục "Phiếu khách ký cần bổ sung".'}),
    o.map(r => h('div', {}, h('label', {class: 'o'}, r.p.ten, r.p.bat ? h('span', {class: 'bat', text: ' *'}) : null, h('span', {class: 'm ky-co', 'data-id': r.p.id})), r.el)), tt) : null;
  const danhDau = co => { if (el) for (const s of el.querySelectorAll('.ky-co')) { const c = co.includes(Number(s.dataset.id)); s.textContent = c ? '  ✓ đã có ảnh' : '  ✗ chưa có ảnh'; s.style.color = c ? '#15803d' : '#dc2626'; s.style.fontWeight = '600'; } };
  danhDau(daCo);
  return {el, danhDau, co: () => o.some(r => r.el.files.length), xoa: () => { for (const r of o) r.el.value = ''; },
    // gửi ảnh phiếu cho lần đến goc_id
    gui: async (goc_id, ma, nguoi, thay) => {
      const ky = [], ten = [];
      for (const r of o) {
        if (!r.el.files.length) continue;
        const tep = [], tep_k = [];
        for (const f of r.el.files) {
          const o = {src: await x.tepThanhSrc(f), ten: 'Phiếu ký: ' + r.p.ten + ' - ' + f.name};
          tep.push(await x.C.niemPhong(o, x.pub)); tep_k.push(await x.maHoaK(o));
        }
        ky.push({phieu_id: r.p.id, tep, tep_k}); ten.push(r.p.ten);
      }
      if (!ky.length) return null;
      const env = await x.C.niemPhong({ma_kh: ma, nguoi_gui: nguoi, buoc: 'phieu_ky', vai: dl.vai, link: dl.ten, truong: [['Phiếu khách ký', ten.join(', ')]]}, x.pub);
      const r = await x.api('POST', '/ky', {goc_id, ma_kh: ma, nguoi, env, ky, ...(thay ? {thay} : {})});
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
    if (!cua.length && dl.vai !== 'le_tan') return vung.replaceChildren(), vung.hidden = true;
    vung.hidden = false;
    vung.replaceChildren(h('h2', {text: `Phiếu khách ký cần bổ sung (${(dl.vai === 'le_tan' ? ds : cua).length})`}),
      !ds.length ? h('p', {class: 'm', text: 'Không có hồ sơ nào thiếu phiếu.'}) : null,
      (dl.vai === 'le_tan' ? ds : cua).map(r => {
        const ma = r.nd?.ma_kh || '?', cuaToi = r.thieu.filter(t => dl.vai === 'le_tan' || t.vai === dl.vai);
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
          h('b', {text: `${ma} · lễ tân ${r.dd} ${gioVN(r.luc)} ${r.ngay ? r.ngay.split('-').reverse().slice(0, 2).join('/') : ''}`}),
          h('div', {class: 'loi'}, 'Thiếu: ', r.thieu.map(t => `${t.ten} (${TEN_VAI[t.vai]} ${t.nguoi.join(', ')})${t.tra ? ' - BỊ TRẢ LẠI: ' + t.tra : ''}`).join('; ')),
          k ? [k.el, bao, nut] : h('p', {class: 'm', text: 'Chờ bộ phận khác bổ sung. Đủ phiếu bot sẽ báo lễ tân kiểm và đóng hồ sơ.'}));
      }));
  };
  ve();
  return vung;
}

// Nút Hoàn thiện hồ sơ (lễ tân): thiếu phiếu bắt buộc thì không đóng được, bot báo người phụ trách
export function nutHoanThien(x, khach, layTen, xong) {
  const {h, api} = x;
  const bao = h('div', {});
  if (khach.ht?.xong) return h('div', {class: 'xong', text: `Hồ sơ đã hoàn thiện (${khach.ht.nguoi})`});
  const nut = h('button', {class: 'btn sec', type: 'button', text: 'Hoàn thiện hồ sơ'});
  nut.onclick = async () => {
    const nguoi = layTen(), ma = khach.nd?.ma_kh;
    if (nguoi.length < 2) return bao.replaceChildren(h('div', {class: 'loi', text: 'Ghi tên lễ tân trước'}));
    if (!confirm(`Đóng hồ sơ ${ma}? Bạn đã xem kỹ từng ảnh: rõ, đủ chữ ký? App sẽ kiểm đủ ảnh hồ sơ của các bộ phận.`)) return;
    nut.disabled = true;
    try {
      const r = await api('POST', '/hoan-thien', {goc_id: khach.id, ma_kh: ma, nguoi, bao: {ten: tenKhach(khach)}});
      if (r.xong) { khach.ht = {xong: 1, nguoi}; bao.replaceChildren(h('div', {class: 'xong', text: `Đã hoàn thiện hồ sơ ${ma}.`})); nut.remove(); xong?.(); return; }
      bao.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `CHƯA đóng được hồ sơ ${ma}: thiếu ${r.thieu.length} ảnh hồ sơ`}),
        r.thieu.map(t => h('div', {text: `- ${t.ten}: ${TEN_VAI[t.vai]} ${t.nguoi.join(', ')}${t.tra ? ' (bị trả lại: ' + t.tra + ')' : ''}`})),
        h('div', {text: 'Bot đã báo người phụ trách bổ sung. Đủ phiếu bot báo lại, bấm Hoàn thiện lần nữa.'})));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nut.disabled = false; }
  };
  return h('div', {}, nut, bao);
}

// Lễ tân: khối Hồ sơ của khách đã chọn. Xem từng ảnh hồ sơ, trả lại ảnh không đạt (mờ, thiếu chữ ký bác sĩ...),
// chụp bổ sung phiếu bất kỳ, rồi bấm Hoàn thiện hồ sơ (chỉ đóng được khi đủ ảnh bắt buộc).
export function khoiHoSo(x, khach, layTen) {
  const {h, api, giaiK, gioVN} = x;
  const ma = khach.nd?.ma_kh;
  const vung = h('div', {}), bao = h('div', {});
  const k = khoiKy(x, khach.ky || []);
  const nutGui = k.el ? h('button', {type: 'button', class: 'btn phu', text: 'Gửi ảnh hồ sơ'}) : null;
  const nutXem = h('button', {type: 'button', class: 'btn phu', text: 'Xem và kiểm ảnh hồ sơ'});
  const xem = async () => {
    if (!ma) return vung.replaceChildren(h('div', {class: 'loi', text: 'Khách chưa có mã KH, không kiểm được hồ sơ.'}));
    vung.replaceChildren(h('p', {class: 'm', text: 'Đang tải ảnh...'}));
    try {
      const r = await api('POST', '/ky-xem', {goc_id: khach.id, ma_kh: ma});
      khach.ky = [...new Set(r.ds.filter(d => !d.tra).map(d => d.phieu_id))]; k.danhDau(khach.ky);
      const the = [];
      for (const d of r.ds) {
        const anh = [];
        for (const e of d.anh) { const o = await giaiK(e); if (o?.src && !String(o.src).startsWith('data:image/')) anh.push(tepKhac(o, d.ten)); else if (o?.src) anh.push(h('a', {href: '#', onclick: ev => { ev.preventDefault(); const w = open(); if (w) { w.document.title = d.ten; const im = w.document.createElement('img'); im.src = o.src; im.style.maxWidth = '100%'; w.document.body.append(im); } }}, h('img', {src: o.src, alt: d.ten, class: 'ky-anh'}))); }
        const nutTra = d.tra ? null : h('button', {type: 'button', class: 'btn phu', text: 'Trả lại ảnh này'});
        if (nutTra) nutTra.onclick = async () => {
          const ly = prompt(`Lý do trả lại "${d.ten}" (vd: thiếu chữ ký bác sĩ, ảnh mờ, chụp thiếu trang):`);
          if (!ly || ly.trim().length < 3) return;
          nutTra.disabled = true;
          try { await api('POST', '/ky-tra', {goc_id: khach.id, ma_kh: ma, phieu_id: d.phieu_id, ly_do: ly.trim(), nguoi: layTen(), bao: {ten: tenKhach(khach)}}); await xem(); }
          catch (e) { alert(e.message); nutTra.disabled = false; }
        };
        // lễ tân tự có bản đúng (vd khách đã ký đủ, bác sĩ đã ký): chụp và thay luôn, không cần trả lại cho người khác
        const vThay = h('div', {});
        const nutThay = d.tra ? null : h('button', {type: 'button', class: 'btn phu', text: 'Thay bằng ảnh mới', onclick: () => {
          nutThay.hidden = true;
          const kt = khoiKy({...x, dl: {...x.dl, phieu_ky: (x.dl.phieu_ky || []).filter(p => p.id === d.phieu_id)}}), tb = h('div', {});
          const g = h('button', {type: 'button', class: 'btn', text: 'Gửi ảnh thay'});
          g.onclick = async () => {
            const nguoi = layTen();
            if (nguoi.length < 2) return tb.replaceChildren(h('div', {class: 'loi', text: 'Ghi tên lễ tân trước'}));
            if (!kt.co()) return tb.replaceChildren(h('div', {class: 'loi', text: 'Chưa chọn ảnh mới'}));
            g.disabled = true; g.textContent = 'Đang mã hoá và gửi...';
            try { await kt.gui(khach.id, ma, nguoi, [d.phieu_id]); await xem(); }
            catch (e) { tb.replaceChildren(h('div', {class: 'loi', text: e.message})); g.disabled = false; g.textContent = 'Gửi ảnh thay'; }
          };
          vThay.replaceChildren(h('div', {class: 'bg-tele'}, h('p', {class: 'm', text: `Chụp bản mới của "${d.ten}" (đủ chữ ký, rõ nét). Gửi xong ảnh cũ được thay, không báo ai chụp lại.`}), kt.el, tb, g));
        }});
        the.push(h('div', {class: 'ev' + (d.tra ? '' : ' hen')},
          h('b', {text: `${d.ten} · ${TEN_VAI[d.vai] || ''} ${d.nguoi} · ${gioVN(d.luc)}`}),
          d.tra ? h('div', {class: d.tra_ly_do === 'Đã thay bằng ảnh mới' ? 'm' : 'loi', text: d.tra_ly_do === 'Đã thay bằng ảnh mới' ? `Đã thay bằng ảnh mới (lễ tân ${d.tra_nguoi})` : `Đã trả lại (${d.tra_nguoi}): ${d.tra_ly_do}`}) : null,
          anh.length ? anh : h('p', {class: 'm', text: 'Ảnh gửi trước khi có chức năng kiểm, lễ tân không xem được. Thấy cần thì trả lại để chụp lại.'}),
          d.tra ? null : h('div', {class: 'hai'}, nutThay, nutTra), vThay));
      }
      vung.replaceChildren(
        r.thieu.length ? h('div', {class: 'loi'}, h('b', {text: `Còn thiếu ${r.thieu.length} ảnh:`}), r.thieu.map(t => h('div', {text: `- ${t.ten}: ${TEN_VAI[t.vai]} ${t.nguoi.join(', ')}${t.tra ? ' (bị trả lại: ' + t.tra + ')' : ''}`})))
          : h('div', {class: 'xong', text: 'Đã đủ ảnh hồ sơ bắt buộc. Kiểm kỹ từng ảnh rồi bấm Hoàn thiện hồ sơ.'}),
        the.length ? the : h('p', {class: 'm', text: 'Chưa có ảnh hồ sơ nào.'}));
    } catch (e) { vung.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  nutXem.onclick = xem;
  if (nutGui) nutGui.onclick = async () => {
    const nguoi = layTen();
    if (nguoi.length < 2) return bao.replaceChildren(h('div', {class: 'loi', text: 'Ghi họ tên trước khi gửi'}));
    if (!k.co()) return bao.replaceChildren(h('div', {class: 'loi', text: 'Chưa chọn ảnh phiếu nào'}));
    nutGui.disabled = true; nutGui.textContent = 'Đang mã hoá và gửi...';
    try { await k.gui(khach.id, ma, nguoi); bao.replaceChildren(h('div', {class: 'xong', text: 'Đã gửi ảnh hồ sơ.'})); await xem(); }
    catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nutGui.disabled = false; nutGui.textContent = 'Gửi ảnh hồ sơ'; }
  };
  return h('div', {class: 'the'}, h('h2', {text: `Kiểm và hoàn thiện hồ sơ ${ma || ''}`}),
    h('p', {class: 'm', text: 'Bấm xem từng ảnh. Ảnh mờ, thiếu chữ ký: có sẵn bản đúng thì bấm "Thay bằng ảnh mới"; không có thì "Trả lại ảnh này" để bộ phận đó chụp lại. Đủ ảnh mới bấm Hoàn thiện hồ sơ.'}),
    nutXem, vung, k.el, nutGui, bao, nutHoanThien(x, khach, layTen));
}
// tên khách cho tin bot báo nhóm (lấy từ phần tele hoặc lễ tân đã giải mã trên máy)
function tenKhach(x) {
  for (const nd of [x?.nd, x?.lt?.nd]) for (const [n, v] of nd?.truong || []) { const k = String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); if ((k.includes('ho ten') || k.includes('ten khach')) && v) return String(v); }
  return '';
}
