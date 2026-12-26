// Tab riêng cho lead dùng link form (chủ 26/12):
//  - lead tele: báo cáo tháng của team (KPI trừ dần, từng telesale), số lấy từ máy chủ
//  - lead tư vấn: tổng hợp khách trong ngày, giải mã ngay trên máy từ danh sách form đã tải (không có SĐT)
const tien = n => Number(n || 0).toLocaleString('vi-VN');
const tienGon = n => n === null || n === undefined ? '-' : Math.abs(n) >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tỷ'
  : Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + ' tr' : Math.abs(n) >= 1e3 ? Math.round(n / 1e3).toLocaleString('vi-VN') + 'k' : tien(Math.round(n)) + ' đ';
const phanTram = x => x === null || x === undefined ? '-' : (x * 100).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '%';
const MAU_DG = {'Đạt': 'dg-xanh', 'Sát KPI': 'dg-vang', 'Cần theo dõi': 'dg-vang', 'Chậm tiến độ': 'dg-do', 'Thấp': 'dg-do', 'Cắt ads': 'dg-do'};
const mauP = (p, nguoc) => p === null || p === undefined ? '' : (nguoc ? p <= 1 : p >= 1) ? 'dg-xanh' : (nguoc ? p <= 1.15 : p >= 0.85) ? 'dg-vang' : 'dg-do';

function bang(h, cot, dong, chan) {
  const o = (c, d) => { const v = c[1](d); return h('td', {class: c[2] ? 'n' : ''}, v instanceof Node ? v : String(v ?? '')); };
  return h('div', {class: 'bc-tbl'}, h('table', {}, h('thead', {}, h('tr', {}, cot.map(c => h('th', {text: c[0]})))),
    h('tbody', {}, dong.map(d => h('tr', {}, cot.map(c => o(c, d)))), chan ? h('tr', {class: 'bc-tong'}, cot.map(c => o(c, chan))) : null)));
}
const o = (h, ten, gt, phu) => h('div', {}, h('span', {class: 'm', text: ten}), h('b', {text: gt}), phu ? h('small', {class: 'm', text: phu}) : null);

export function moBaoCao({el, h, api}) {
  if (el.dataset.mo) return;
  el.dataset.mo = '1';
  const kq = h('div', {}, h('p', {class: 'm', text: 'Đang tính...'}));
  const thang = h('input', {type: 'month', value: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7)});
  const dg = t => h('span', {class: 'dg ' + (MAU_DG[t] || 'dg-xam'), text: t});
  const xem = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tính...'}));
    let r;
    try { r = await api('GET', '/bao-cao?thang=' + thang.value); } catch (e) { return kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    const k = Object.fromEntries(r.kpi.map(x => [x.ten.split(' (')[0], x])), dt = k['Doanh thu'], sdt = k['SĐT'], kh = k['Khách đến'];
    const soDem = x => x.ten.startsWith('SĐT') || x.ten.startsWith('Khách');
    const gt = (x, v) => v === null || v === undefined ? '' : soDem(x) ? tien(v) : tienGon(v);
    kq.replaceChildren(
      h('div', {class: 'the'},
        h('p', {class: 'm', text: `Tháng ${r.thang.slice(5)}/${r.thang.slice(0, 4)}, số tính đến ${r.den.split('-').reverse().join('/')} (${r.ngay_qua}/${r.so_ngay} ngày${r.con_ngay ? `, còn ${r.con_ngay} ngày tính cả hôm nay` : ''}) · Team ${r.team}`}),
        r.nguon_tt?.crm?.loi ? h('div', {class: 'loi', text: 'Số SĐT từ CRM đang chưa cập nhật được, số SĐT có thể thiếu vài ngày gần nhất.'}) : null,
        h('div', {class: 'tot'},
          o(h, 'Doanh thu', tienGon(dt.dat), dt.muc ? `${phanTram(dt.p)} mục tiêu · luỹ kế ${phanTram(dt.p_luy_ke)}` : ''),
          o(h, 'SĐT nhận', tien(sdt.dat), sdt.muc ? `${phanTram(sdt.p)} mục tiêu` : ''),
          o(h, 'Khách đến', tien(kh.dat), `chuyển đổi ${phanTram(sdt.dat ? kh.dat / sdt.dat : null)}`))),
      h('div', {class: 'the'}, h('h2', {text: 'KPI team - trừ dần'}),
        bang(h, [['Chỉ tiêu', x => x.ten], ['Mục tiêu', x => x.muc ? gt(x, x.muc) : '-', 1], ['Đã đạt', x => gt(x, x.dat), 1], ['Còn lại', x => x.con === null ? '-' : gt(x, x.con), 1],
          ['% hoàn thành', x => h('span', {class: 'dg ' + mauP(x.p_luy_ke ?? x.p, x.nguoc), text: phanTram(x.p)}), 1],
          ['Cần mỗi ngày còn lại', x => gt(x, x.can_ngay), 1], ['KPI luỹ kế hôm nay', x => gt(x, x.luy_ke), 1],
          ['% so luỹ kế', x => x.p_luy_ke === null ? '' : h('span', {class: 'dg ' + mauP(x.p_luy_ke, x.nguoc), text: phanTram(x.p_luy_ke)}), 1]], r.kpi),
        h('p', {class: 'm', text: '"KPI luỹ kế hôm nay" = mục tiêu tháng x số ngày đã qua / số ngày trong tháng. % so luỹ kế từ 100% trở lên là đúng tiến độ (riêng chi phí thì dưới 100% mới tốt).'})),
      h('div', {class: 'the'}, h('h2', {text: 'Từng telesale'}),
        r.tele.length ? bang(h, [['Telesale', x => x.ten], ['Dịch vụ', x => x.dv], ['SĐT nhận', x => tien(x.sdt), 1], ['Khách đến', x => tien(x.khach), 1], ['Chuyển đổi', x => phanTram(x.cd), 1],
          ['Doanh thu', x => tienGon(x.dt), 1], ['KPI doanh số', x => x.kpi_ds ? tienGon(x.kpi_ds) : '-', 1],
          ['% KPI DT luỹ kế', x => x.p_dt === null ? '-' : h('span', {class: 'dg ' + mauP(x.p_dt), text: phanTram(x.p_dt)}), 1], ['CP phân bổ', x => tienGon(x.cp), 1], ['CP / DT', x => phanTram(x.cp_dt), 1],
          ['Đánh giá DT', x => dg(x.dg_dt)], ['Đánh giá chuyển đổi', x => dg(x.dg_cd)], ['Đánh giá CP', x => dg(x.dg_cp)]], r.tele)
          : h('p', {class: 'm', text: 'Chưa có telesale nào thuộc team này trong KPI tháng. Báo chủ kiểm tra tên team ở mục Sửa KPI tháng.'}),
        h('p', {class: 'm', text: 'SĐT nhận theo CRM. Khách đến và doanh thu theo phiếu thu trong app (mỗi khách tính 1 lần). CP phân bổ = SĐT nhận x giá SĐT thực tế của dịch vụ.'})));
  };
  thang.addEventListener('change', xem);
  el.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Báo cáo team'}), h('label', {class: 'm', text: 'Tháng '}, thang)), kq);
  xem();
}

// Lead tư vấn: mọi khách trong ngày (tele bàn giao + khách lễ tân nhận thẳng + khách tư vấn tự nhập)
export function khachHomNay({el, h, dl, lay, soNo, soTien, gioVN, ngayDep, ddTom}) {
  const tenKh = nd => lay(nd, 'ho ten', 'ten khach') || '';
  const kqDv = d => d?.nd ? lay(d.nd, 'ket qua') : '';
  const dong = [];
  for (const x of dl.tele) {
    const vong = [x.dv, x.dv2].filter(d => d?.nd), up = (x.dd || []).filter(d => d.muc === 'upsale' && d.nd);
    const tien = [...vong, ...up].map(soNo), kq = kqDv(x.dv2) || kqDv(x.dv);
    const den = !!(x.lt || x.dv || x.dv2);
    dong.push({ma: x.nd?.ma_kh || '?', ten: tenKh(x.nd), dv: lay(x.nd, 'dich vu'), tele: x.buoc === 'tele' ? x.nguoi : '(lễ tân nhận thẳng)',
      hen: lay(x.nd, 'gio hen', 'gio den'), den: x.lt ? gioVN(x.lt.luc) : '', lt: x.lt?.nguoi || '', v1: x.dv ? `${x.dv.nguoi} ${gioVN(x.dv.luc)}` : '', v2: x.dv2 ? `${x.dv2.nguoi} ${gioVN(x.dv2.luc)}` : '',
      kq: den ? kq || (vong.length ? 'đã tư vấn' : 'chờ tư vấn') : 'chưa đến', chot: lay(x.dv2?.nd, 'dich vu chot') || lay(x.dv?.nd, 'dich vu chot'),
      bill: tien.reduce((a, v) => a + v.tong, 0), thu: tien.reduce((a, v) => a + v.tt, 0), no: tien.reduce((a, v) => a + v.no, 0),
      dd: (x.dd || []).map(ddTom).join(' | '), coDen: den, coTv: vong.length > 0});
  }
  for (const x of dl.dv_rieng || []) {
    const t = x.nd ? soNo(x) : {tong: 0, tt: 0, no: 0};
    dong.push({ma: x.nd?.ma_kh || '?', ten: tenKh(x.nd), dv: lay(x.nd, 'dich vu'), tele: '(không qua tele)', hen: '', den: '', lt: '', v1: x.vong === 2 ? '' : `${x.nguoi} ${gioVN(x.luc)}`, v2: x.vong === 2 ? `${x.nguoi} ${gioVN(x.luc)}` : '',
      kq: kqDv(x) || 'đã tư vấn', chot: lay(x.nd, 'dich vu chot'), bill: t.tong, thu: t.tt, no: t.no, dd: '', coDen: true, coTv: true});
  }
  const laChot = d => /chot lam|coc/.test(String(d.kq).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase());
  const laFail = d => /khong chot/.test(String(d.kq).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase());
  const cong = f => dong.reduce((a, d) => a + (d[f] || 0), 0);
  const den = dong.filter(d => d.coDen), chot = dong.filter(laChot), fail = dong.filter(laFail);
  const sapXep = [...dong].sort((a, b) => (b.coDen - a.coDen) || String(a.den || a.hen).localeCompare(String(b.den || b.hen)));
  const tv = {};
  for (const x of [...dl.tele.flatMap(t => [t.dv, t.dv2]), ...(dl.dv_rieng || [])]) if (x?.nd) {
    const o = tv[x.nguoi] ||= {ten: x.nguoi, khach: 0, chot: 0, thu: 0};
    o.khach++; if (/chot lam|coc/i.test(String(lay(x.nd, 'ket qua')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())) o.chot++; o.thu += soNo(x).tt;
  }
  el.replaceChildren(
    h('div', {class: 'the dau'}, h('h1', {text: 'Khách hôm nay'}), h('div', {class: 'm', text: `Ngày ${ngayDep(dl.ngay)} · số theo lúc mở form, bấm Tải lại để cập nhật`}),
      h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: () => location.reload()})),
    h('div', {class: 'the'}, h('div', {class: 'tot'},
      o(h, 'Khách hẹn / nhập', tien(dong.length)), o(h, 'Khách đã đến', tien(den.length), `${tien(dong.length - den.length)} chưa đến`),
      o(h, 'Chốt (làm + cọc)', tien(chot.length), den.length ? `tỉ lệ ${phanTram(chot.length / den.length)}` : ''), o(h, 'Không chốt', tien(fail.length)),
      o(h, 'Tổng bill', tienGon(cong('bill'))), o(h, 'Đã thu', tienGon(cong('thu')), cong('no') ? `còn nợ ${tienGon(cong('no'))}` : ''))),
    Object.keys(tv).length ? h('div', {class: 'the'}, h('h2', {text: 'Theo tư vấn'}),
      bang(h, [['Tư vấn', x => x.ten], ['Lượt tư vấn', x => tien(x.khach), 1], ['Chốt', x => tien(x.chot), 1], ['Đã thu', x => tienGon(x.thu), 1]], Object.values(tv).sort((a, b) => b.thu - a.thu))) : null,
    h('div', {class: 'the'}, h('h2', {text: 'Từng khách'}),
      dong.length ? bang(h, [['Mã KH', d => d.ma], ['Tên khách', d => d.ten], ['Dịch vụ', d => d.dv], ['Tele', d => d.tele], ['Giờ hẹn', d => d.hen], ['Lễ tân nhận', d => d.den ? `${d.den} ${d.lt}` : ''],
        ['Tư vấn vòng 1', d => d.v1], ['Vòng 2', d => d.v2], ['Kết quả', d => h('span', {class: 'dg ' + (laChot(d) ? 'dg-xanh' : laFail(d) ? 'dg-do' : d.coDen ? 'dg-vang' : 'dg-xam'), text: d.kq})],
        ['Dịch vụ chốt', d => d.chot], ['Tổng bill', d => d.bill ? tienGon(d.bill) : '', 1], ['Đã thu', d => d.thu ? tienGon(d.thu) : '', 1], ['Còn nợ', d => d.no ? tienGon(d.no) : '', 1], ['Điều dưỡng', d => d.dd]],
        sapXep, {ma: 'Tổng', ten: '', dv: '', tele: '', hen: '', den: '', lt: '', v1: '', v2: '', kq: `${chot.length} chốt`, chot: '', bill: cong('bill'), thu: cong('thu'), no: cong('no'), dd: ''})
        : h('p', {class: 'm', text: 'Hôm nay chưa có khách nào.'})));
}
