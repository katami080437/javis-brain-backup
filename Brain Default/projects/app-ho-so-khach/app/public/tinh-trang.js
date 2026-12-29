// Khách đang ở bộ phận nào (chủ 27/12/2026): dòng trạng thái dưới từng khách trong mọi form,
// tự hỏi lại máy chủ mỗi 10 giây khi đang mở trang. Lễ tân / tư vấn / điều dưỡng tích chọn khách là báo "đang tiếp nhận".
const TEN = {le_tan: 'Lễ tân', dv: 'Tư vấn', dd: 'Điều dưỡng'};
const MUC = {upsale: 'bán dịch vụ', san_pham: 'bán sản phẩm', tai_kham: 'tái khám', cong: 'phiếu công'};

export function taoTinhTrang({h, api, gioVN, ngay = () => '', buoc = ''}) {
  let tt = {}, hen = null;
  const nghe = new Set(); // hàm gọi lại sau mỗi lần nạp tình trạng
  const o = new Map(); // id -> phần tử đang hiện trên màn hình
  const den = new Map(); // id -> ô tích khách đã đến cửa
  const xn = new Map(); // id -> ô tích gọi điều dưỡng lấy mẫu xét nghiệm (form tư vấn)
  const tich = new Map(); // id -> ô tích chọn khách trong danh sách (hiện cả người khác đang nhận, tự cập nhật)
  const dang = id => (tt[id] || []).filter(e => e.buoc === buoc && !e.xong);
  const chu = e => {
    const g = gioVN(e.luc), ai = `${TEN[e.buoc] || e.buoc} ${e.nguoi || ''}`.trim();
    if (e.buoc === 'den') return `Khách đã tới cửa ${g} (${e.nguoi || 'tele'} báo)`;
    if (e.buoc === 've') return `Khách hủy, không vào ${g} (${e.nguoi || 'tele'} báo)`;
    if (e.buoc === 'xn') return e.xong ? `Điều dưỡng ${e.dd || ''} đã lấy mẫu xét nghiệm (phòng ${e.phong})` : `Tư vấn ${e.nguoi || ''} gọi điều dưỡng lấy mẫu xét nghiệm ở phòng ${e.phong} (${g})`;
    if (e.buoc === 'le_tan') return e.xong ? `${ai} đã đón ${g}` : `${ai} đang đón (${g})`;
    if (e.buoc === 'dv' && e.fail && e.vong === 2) return `${ai} báo KHÔNG UP ĐƯỢC V2 ${g} (khách vẫn giữ dịch vụ vòng 1). Lý do: ${e.ly || 'tư vấn chưa ghi'}`;
    if (e.buoc === 'dv' && e.fail) return `${ai} báo KHÁCH KHÔNG CHỐT (fail) ${g}. Lý do: ${e.ly || 'tư vấn chưa ghi'}`;
    if (e.buoc === 'dv') return e.xong ? `${ai} tư vấn xong${e.vong === 2 ? ' vòng 2' : ''} ${g}` : `${ai} đang tư vấn (từ ${g})`;
    return e.xong ? `${ai} xong ${MUC[e.muc] || 'phiếu'} ${g}` : e.muc ? `${ai} đang làm ${MUC[e.muc]} (từ ${g})` : `${ai} đã tiếp nhận ${g}`;
  };
  const ve = (id, el) => {
    const ev = tt[id] || [];
    if (!ev.length) return el.replaceChildren(h('span', {class: 'tt-cuoi cho', text: 'Hiện tại: chưa tới viện'}));
    const cuoi = ev[ev.length - 1];
    el.replaceChildren(
      h('span', {class: 'tt-cuoi ' + (cuoi.buoc === 've' || (cuoi.fail && cuoi.vong !== 2) ? 've' : cuoi.xong ? 'ok' : 'dang'), text: 'Hiện tại: ' + chu(cuoi)}),
      ev.length > 1 ? h('span', {class: 'm', text: ' · ' + ev.slice(0, -1).map(chu).join(' → ')}) : null);
    // chủ 29/12: khách huỷ hoặc tư vấn báo fail thì thẻ khách đỏ
    const the = el.closest?.('.bg-kh'); if (the) the.classList.toggle('kh-huy', cuoi.buoc === 've' || (cuoi.buoc === 'dv' && !!cuoi.fail && cuoi.vong !== 2));
  };
  const nap = async () => {
    try { const r = await api('GET', '/tinh-trang' + (ngay() ? '?ngay=' + encodeURIComponent(ngay()) : '')); tt = r.tt || {}; } catch { return; }
    for (const [id, el] of o) if (el.isConnected) ve(id, el); else o.delete(id);
    for (const [id, f] of den) if (f.el.isConnected) f.ve(); else den.delete(id);
    for (const [id, f] of tich) if (f.hop.isConnected) f.ve(); else tich.delete(id);
    for (const [id, f] of xn) if (f.el.isConnected) f.ve(); else xn.delete(id);
    for (const f of nghe) try { f(); } catch {}
  };
  const lap = () => {
    clearTimeout(hen);
    hen = setTimeout(async () => { if (document.visibilityState === 'visible') await nap(); lap(); }, 10e3);
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nap(); });
  nap(); lap();
  return {
    // phần tử trạng thái cho 1 khách (gắn vào dòng danh sách)
    o(id) { const el = h('div', {class: 'tt-kh'}); o.set(id, el); ve(id, el); setTimeout(() => el.isConnected && ve(id, el), 0); return el; },
    // tele, CSKH: ô "Khách đã đến cửa", tích là bot báo nhóm lễ tân ra đón (chủ 27/12)
    oDen(id, bao) {
      const ev = () => tt[id] || [], co = () => ev().some(e => e.buoc === 'den'), daDon = () => ev().some(e => !['den', 've'].includes(e.buoc));
      const daVe = () => ev().some(e => e.buoc === 've'), daTv = () => ev().some(e => e.buoc === 'dv');
      const hop = h('input', {type: 'checkbox'}), chu = h('span', {}), tb = h('span', {class: 'm'});
      // khách đổi ý bỏ về (chủ 27/12): dừng nhắc lễ tân / tư vấn, bot báo nhóm lễ tân không cần đón
      const nutVe = h('button', {type: 'button', class: 'btn phu tt-ve-nut'});
      const el = h('div', {class: 'tt-den-khoi', onclick: e => e.stopPropagation()}, h('label', {class: 'tt-den'}, hop, chu, tb), nutVe);
      const ve = () => {
        hop.checked = co(); hop.disabled = daDon() || daVe();
        chu.textContent = daVe() ? ' Khách đã hủy' : daDon() ? ' Lễ tân đã đón khách' : co() ? ' Khách đã đến cửa, đã báo lễ tân' : ' Khách đã đến cửa (bot báo lễ tân ra đón)';
        nutVe.hidden = daTv();
        nutVe.textContent = daVe() ? 'Khách quay lại / báo nhầm' : 'Khách hủy';
        nutVe.classList.toggle('huy', !daVe());
      };
      hop.addEventListener('change', async () => {
        const bat = hop.checked;
        if (!bat && !confirm('Bỏ tích khách đã đến cửa?')) { hop.checked = true; return; }
        hop.disabled = true; tb.textContent = ' đang gửi...';
        try { const r = await api('POST', '/da-den', {cha_id: id, ...(bat ? {bao} : {bo: 1})}); tb.textContent = bat && r.co_nhom === false ? ' (chưa cài nhóm lễ tân, bot chưa báo được)' : ''; }
        catch (e) { tb.textContent = ' ' + e.message; hop.checked = !bat; }
        await nap(); ve();
      });
      nutVe.addEventListener('click', async () => {
        const bo = daVe();
        if (!confirm(bo ? 'Khách quay lại hoặc báo nhầm? Bot sẽ xoá tin khách hủy.' : 'Báo KHÁCH HỦY, lễ tân không đón được? Bot dừng nhắc và báo nhóm lễ tân không cần đón.')) return;
        nutVe.disabled = true; tb.textContent = ' đang gửi...';
        try { await api('POST', '/bo-ve', {cha_id: id, ...(bo ? {bo: 1} : {bao})}); tb.textContent = ''; }
        catch (e) { tb.textContent = ' ' + e.message; }
        nutVe.disabled = false; await nap(); ve();
      });
      den.set(id, {el, ve}); ve(); return el;
    },
    // tư vấn: ô "Gọi điều dưỡng lấy mẫu xét nghiệm" + số phòng (chủ 27/12). Tích là bot báo nhóm điều dưỡng, 3 phút nhắc lại tới khi điều dưỡng tích "Đã lấy mẫu"
    oXn(id, bao) {
      const goi = () => [...(tt[id] || [])].reverse().find(e => e.buoc === 'xn');
      const hop = h('input', {type: 'checkbox'}), chu = h('span', {}), tb = h('span', {class: 'm'});
      const phong = h('input', {type: 'text', class: 'tt-phong', placeholder: 'Số phòng', maxlength: '20', inputmode: 'text', autocomplete: 'off'});
      const el = h('div', {class: 'tt-den-khoi', onclick: e => e.stopPropagation()}, h('label', {class: 'tt-den'}, hop, chu), phong, tb);
      const ve = () => {
        const g = goi(), dang = g && !g.xong;
        hop.checked = !!dang;
        if (dang && document.activeElement !== phong) phong.value = g.phong || '';
        phong.disabled = !!dang;
        chu.textContent = dang ? ' Đã gọi điều dưỡng lấy mẫu xét nghiệm (bot nhắc 3 phút/lần)' : g?.xong ? ` Điều dưỡng ${g.dd || ''} đã lấy mẫu. Tích lại nếu cần gọi lần nữa` : ' Gọi điều dưỡng lấy mẫu xét nghiệm';
      };
      hop.addEventListener('change', async () => {
        const bat = hop.checked;
        if (bat && !phong.value.trim()) { hop.checked = false; tb.textContent = ' Điền số phòng khách đang ở trước'; phong.focus(); return; }
        if (!bat && !confirm('Bỏ gọi điều dưỡng lấy mẫu? Bot dừng nhắc.')) { hop.checked = true; return; }
        hop.disabled = true; tb.textContent = ' đang gửi...';
        try { const r = await api('POST', '/goi-xn', {cha_id: id, ...(bat ? {bao, phong: phong.value.trim()} : {bo: 1})}); tb.textContent = bat && r.co_nhom === false ? ' (chưa cài nhóm điều dưỡng, bot chưa báo được)' : ''; }
        catch (e) { tb.textContent = ' ' + e.message; hop.checked = !bat; }
        hop.disabled = false; await nap(); ve();
      });
      xn.set(id, {el, ve}); ve(); return el;
    },
    // điều dưỡng: khách tư vấn gọi lấy mẫu thì hiện ô "Đã lấy mẫu xét nghiệm (phòng B)", tích là bot dừng nhắc (chủ 27/12)
    oXnDd(id, bao) {
      const goi = () => [...(tt[id] || [])].reverse().find(e => e.buoc === 'xn');
      const hop = h('input', {type: 'checkbox'}), chu = h('span', {}), tb = h('span', {class: 'm'});
      const el = h('div', {class: 'tt-den-khoi', onclick: e => e.stopPropagation()}, h('label', {class: 'tt-den'}, hop, chu), tb);
      const ve = () => {
        const g = goi(); el.hidden = !g; if (!g) return;
        hop.checked = !!g.xong;
        chu.textContent = g.xong ? ` Đã lấy mẫu xét nghiệm (${g.dd || ''}, phòng ${g.phong})` : ` 🧪 Tư vấn ${g.nguoi || ''} gọi lấy mẫu ở phòng ${g.phong}: tích khi đã lấy mẫu`;
      };
      hop.addEventListener('change', async () => {
        const bat = hop.checked;
        if (!bat && !confirm('Bỏ tích đã lấy mẫu?')) { hop.checked = true; return; }
        hop.disabled = true; tb.textContent = ' đang gửi...';
        try { await api('POST', '/goi-xn', {cha_id: id, ...(bat ? {da_lay: 1, bao: bao || {}} : {bo: 1})}); tb.textContent = ''; }
        catch (e) { tb.textContent = ' ' + e.message; hop.checked = !bat; }
        hop.disabled = false; await nap(); ve();
      });
      xn.set(id, {el, ve}); ve(); return el;
    },
    // người khác cùng bộ phận đang nhận khách này (tên), không thì ''
    // điều dưỡng khoá theo mục (chủ 27/12), không khoá cả khách
    khoa(id) { if (buoc === 'dd') return ''; const e = dang(id).find(e => !e.toi); return e ? `${TEN[buoc] || ''} ${e.nguoi || ''}`.trim() : ''; },
    // điều dưỡng khác đang giữ mục này của khách: tên, không thì ''
    mucGiu(id, muc) { const e = dang(id).find(e => !e.toi && e.muc === muc); return e ? e.nguoi || 'khác' : ''; },
    // mục đã có điều dưỡng gửi phiếu: [{nguoi, luc}]
    mucXong(id, muc) { return (tt[id] || []).filter(e => e.buoc === 'dd' && e.xong && e.muc === muc); },
    // điều dưỡng khác đang làm mục nào cho khách này
    mucKhac(id) { return dang(id).filter(e => !e.toi && e.muc).map(e => `${e.nguoi} đang ${MUC[e.muc]}`); },
    sau(f) { nghe.add(f); return () => nghe.delete(f); },
    // ô tích trong danh sách: tích khi mình chọn hoặc máy chủ ghi đang có người nhận (chế độ soát thấy được), người khác nhận thì khoá
    tich(id, hop, cuaMinh, khoaSan) {
            // người khác đã nhận: KHÔNG hiện dấu tích (iPhone ô mờ trông như tích được, chủ 27/12), làm mờ cả dòng + 🔒 tên người nhận
      const ve = () => {
        const k = this.khoa(id), dong = hop.closest('.bg-kh');
        hop.checked = cuaMinh() || dang(id).some(e => e.toi); hop.disabled = !!khoaSan || !!k; hop.title = k ? k + ' đang nhận' : '';
        hop.hidden = !!k; khoa.hidden = !k; khoa.textContent = k ? '🔒' : ''; khoa.title = hop.title;
        if (dong) dong.classList.toggle('bg-khoa', !!k);
        const ma = dong?.querySelector('.tt-khoa-ten'); if (ma) ma.remove();
        if (k && dong) dong.querySelector('.bg-hang')?.after(h('div', {class: 'tt-khoa-ten', text: '🔒 ' + k + ' đang nhận khách này, bạn không chọn được'}));
        const mk = buoc === 'dd' ? this.mucKhac(id) : [];
        if (mk.length && dong) dong.querySelector('.bg-hang')?.after(h('div', {class: 'tt-khoa-ten', text: '🔒 Điều dưỡng ' + mk.join(' · ') + ' (mục này bạn không chọn được)'}));
      };
      const khoa = h('span', {class: 'tt-khoa', hidden: true});
      tich.set(id, {hop, ve}); queueMicrotask(ve); ve(); return h('span', {class: 'tt-o-tich'}, hop, khoa);
    },
    // tích chọn / bỏ chọn khách: báo máy chủ rồi cập nhật ngay. loi(thông báo) khi bị chặn (người khác đang nhận)
    nhan(truoc, sau, bao, loi, muc) {
      const gui = (id, bo) => id ? api('POST', '/dang-nhan', {cha_id: id, ...(muc ? {muc} : {}), ...(bo ? {bo: 1} : bao ? {bao} : {})}).catch(e => { if (!bo && loi) loi(e.message); }) : null;
      // chủ 28/12 (KH21759): lễ tân đón nhiều khách cùng lúc, chọn khách khác KHÔNG tự bỏ tích khách trước (chỉ bỏ khi bấm bỏ tích)
      Promise.all([truoc && truoc !== sau && !(buoc === 'le_tan' && sau) ? gui(truoc, 1) : null, sau ? gui(sau) : null]).then(nap);
    },
    nap,
  };
}
