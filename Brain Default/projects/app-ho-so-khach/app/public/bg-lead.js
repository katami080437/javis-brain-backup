// Tab riêng cho lead dùng link form (chủ 26/12):
//  - lead tele: báo cáo tháng của team (KPI trừ dần, từng telesale), số lấy từ máy chủ
//  - lead tư vấn: tổng hợp khách trong ngày, giải mã ngay trên máy từ danh sách form đã tải (không có SĐT)
import {chiaTien, vndT} from './tien-tele.js';
import {chiaCua, chiaTien as chiaDs} from './chia-ds.js';
const tien = n => Number(n || 0).toLocaleString('vi-VN');
const tienGon = n => n === null || n === undefined ? '-' : Math.abs(n) >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tỷ'
  : Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + ' tr' : Math.abs(n) >= 1e3 ? Math.round(n / 1e3).toLocaleString('vi-VN') + 'k' : tien(Math.round(n)) + ' đ';
const phanTram = x => x === null || x === undefined ? '-' : (x * 100).toLocaleString('vi-VN', {maximumFractionDigits: 1}) + '%';
const MAU_DG = {'Đạt': 'dg-xanh', 'Sát KPI': 'dg-vang', 'Cần theo dõi': 'dg-vang', 'Chậm tiến độ': 'dg-do', 'Thấp': 'dg-do', 'Cắt ads': 'dg-do'};
const mauP = (p, nguoc) => p === null || p === undefined ? '' : (nguoc ? p <= 1 : p >= 1) ? 'dg-xanh' : (nguoc ? p <= 1.15 : p >= 0.85) ? 'dg-vang' : 'dg-do';

function bang(h, cot, dong, chan, moDong) {
  const o = (c, d) => { const v = c[1](d); return h('td', {class: c[2] ? 'n' : ''}, v instanceof Node ? v : String(v ?? '')); };
  // moDong(d): bấm vào cả dòng (chủ 29/12: bấm khách nào cũng mở được bàn giao tele)
  const tr = d => { const coMo = moDong && moDong(d, true); return h('tr', coMo ? {style: 'cursor:pointer', title: 'Bấm để xem bàn giao của tele', onclick: e => { if (e.target.closest('a,button,summary')) return; moDong(d); }} : {}, cot.map(c => o(c, d))); };
  return h('div', {class: 'bc-tbl'}, h('table', {}, h('thead', {}, h('tr', {}, cot.map(c => h('th', {text: c[0]})))),
    h('tbody', {}, dong.map(tr), chan ? h('tr', {class: 'bc-tong'}, cot.map(c => o(c, chan))) : null)));
}
const o = (h, ten, gt, phu) => h('div', {}, h('span', {class: 'm', text: ten}), h('b', {text: gt}), phu ? h('small', {class: 'm', text: phu}) : null);

const veTvCham = (h, ds) => (ds || []).length ? h('div', {style: 'margin-top:6px'}, ...ds.map(c => c.tt !== 'xong'
    ? h('div', {class: 'm', text: c.tt === 'loi' ? 'Không chấm được ghi âm tư vấn này.' : '⏳ Đang tóm tắt ghi âm tư vấn, vài phút nữa xem lại.'})
    : h('div', {style: 'margin:4px 0'}, h('b', {text: '📝 Tóm tắt buổi tư vấn' + (c.nguoi ? ' (' + c.nguoi + ')' : '')}),
      c.tom_tat ? h('div', {text: c.tom_tat}) : null, c.nhu_cau ? h('div', {text: 'Nhu cầu, băn khoăn: ' + c.nhu_cau}) : null,
      c.ket_qua ? h('div', {text: 'Vì sao chưa chốt: ' + c.ket_qua}) : null,
      c.keo_lai?.length ? h('div', {text: 'Gợi ý gọi kéo lại: ' + c.keo_lai.join('; ')}) : null))) : null;
export function moBaoCao({el, h, api, giaiK, lay, ngayDep, gioVN, hom}) {
  if (el.dataset.mo) return;
  el.dataset.mo = '1';
  // 3 phần (chủ 27/12): bàn giao của nhân sự team (mặc định), lịch hẹn cả team, báo cáo tháng
  const $bt = h('div', {}), $lh = h('div', {hidden: true}), $bc = h('div', {hidden: true});
  const phan = [['bt', 'Bàn giao của team', $bt], ['lh', 'Lịch hẹn team', $lh], ['bc', 'Báo cáo tháng', $bc]];
  const mo = new Set(), nut = {};
  const chon = k => {
    for (const [kk, , e] of phan) { e.hidden = kk !== k; nut[kk].className = kk === k ? 'btn' : 'btn phu'; }
    if (mo.has(k)) return; mo.add(k);
    if (k === 'bt' && giaiK) banGiaoTeam({el: $bt, h, api, giaiK, lay, ngayDep, gioVN, hom});
    if (k === 'lh' && giaiK) lichTeam({el: $lh, h, api, giaiK, lay, ngayDep, gioVN, hom});
  };
  for (const [k, t] of phan) nut[k] = h('button', {type: 'button', class: 'btn phu', text: t, onclick: () => chon(k)});
  el.replaceChildren(h('div', {class: 'row phan-con'}, ...phan.map(([k]) => nut[k])), $bt, $lh, $bc);
  el = $bc;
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
  chon('bt');
}

const teleXemL = tr => (tr || []).filter(([n]) => /^(ho ten|ten khach|nghe nghiep|nam sinh|tuoi|dia chi|dich vu|tinh trang|trieu chung|ngay hen|gio hen|da coc|coc|tien xe|so tien xe)/.test(khongDauL(n).trim()));
const khongDauL = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
// chi tiết 1 phiếu tư vấn / điều dưỡng bán dịch vụ: dịch vụ + tiền dịch vụ, xét nghiệm, phụ phí (không có bill sản phẩm)
function chiTietTien(lay, soTien, n, d) {
  if (!d?.nd) return '';
  const so = k => soTien(lay(d.nd, k)), dv = so('tien dich vu'), xn = so('tien xet nghiem'), pp = so('phu phi'), tong = so('tong tien');
  const ten = lay(d.nd, 'dich vu chot', 'dich vu ban', 'dich vu upsale') || '';
  const tien = [dv ? 'DV ' + tienGon(dv) : '', xn ? 'XN ' + tienGon(xn) : '', pp ? 'PP ' + tienGon(pp) : ''].filter(Boolean).join(', ') || (tong ? tienGon(tong) : '');
  return ten || tien ? `${n}: ${[ten, tien].filter(Boolean).join(' · ')}` : '';
}
// Lead tư vấn: mọi khách trong ngày (tele bàn giao + khách lễ tân nhận thẳng + khách tư vấn tự nhập)
// tuy (form CEO 29/12): {tieuDe, phu, coNgay (nhiều ngày: thêm cột Ngày + bảng theo ngày), napLai}
// Ghép phiếu thành từng dòng khách (dùng chung form lead tư vấn + form CEO 29/12)
export function lapDongKhach({dl, lay, soNo, soTien, gioVN, ddTom, tuy = {}}) {
  const tenKh = nd => lay(nd, 'ho ten', 'ten khach') || '';
  const kqDv = d => d?.nd ? lay(d.nd, 'ket qua') : '';
  const chiTiet = (n, d) => chiTietTien(lay, soTien, n, d);
  // chủ 29/12: chốt / không chốt của khách hiện theo kết quả TƯ VẤN VÒNG 1. Chỉ khi chưa có phiếu vòng 1 mới lấy vòng 2.
  // Dịch vụ chốt chỉ lấy từ vòng có Chốt làm / Cọc (tư vấn điền cả dịch vụ đã tư vấn khi không chốt).
  const HANG = k => /khong chot/.test(k) ? 2 : /chot lam|^chot$/.test(k) ? 4 : /coc/.test(k) ? 3 : /hen lai/.test(k) ? 1 : 0;
  const laV2 = d => d?.vong === 2 || d?.laV2 === true;
  const tot = ds => { const c = ds.filter(d => kqDv(d)); const d = c.find(d => !laV2(d)) || c[0]; return d ? {kq: kqDv(d), d} : null; };
  const dvChot = ds => ds.filter(d => HANG(khongDauL(kqDv(d))) >= 3).map(d => lay(d.nd, 'dich vu chot')).filter(Boolean).join(' + ');
  const dong = [];
  for (const x of dl.tele) {
    const vong = [x.dv, x.dv2 && {...x.dv2, laV2: true}].filter(d => d?.nd), up = (x.dd || []).filter(d => d.muc === 'upsale' && d.nd);
    const tien = [...vong, ...up].map(soNo), kq = tot(vong)?.kq || '';
    const den = !!(x.lt || x.dv || x.dv2);
    // chủ 28/12: gom mọi tiền dịch vụ của khách (lễ tân thu đầu vào + các vòng tư vấn + điều dưỡng bán dịch vụ), trừ bill sản phẩm
    const ltNd = x.lt?.nd || (x.buoc === 'le_tan' ? x.nd : null), loaiPhi = ltNd ? lay(ltNd, 'loai phi thu') : '';
    const ltT = ltNd && !/khong thu/.test(khongDauL(loaiPhi)) ? soTien(lay(ltNd, 'so tien thu')) : 0;
    const ct = [...vong.map((d, i) => [`Vòng ${i + 1}`, d]), ...up.map(d => [`ĐD bán${d.vong > 1 ? ' vòng ' + d.vong : ''}`, d])].map(([n, d]) => chiTiet(n, d)).filter(Boolean);
    dong.push({goc: x, them: [], tk: x.tk || '', ngay: x.ngay || '', ltT, ltLoai: ltT ? loaiPhi : '', ct: ct.join(' | '),ma: x.nd?.ma_kh || '?', ten: tenKh(ltNd) || tenKh(x.nd), dv: lay(x.nd, 'dich vu'), tele: x.buoc === 'tele' ? x.nguoi : '(lễ tân nhận thẳng)',
      hen: lay(x.nd, 'gio hen', 'gio den'), den: x.lt ? gioVN(x.lt.luc) : '', lt: x.lt?.nguoi || '', v1: x.dv ? `${x.dv.nguoi} ${gioVN(x.dv.luc)}` : '', v2: x.dv2 ? `${x.dv2.nguoi} ${gioVN(x.dv2.luc)}` : '',
      kq: den ? kq || (vong.length ? 'đã tư vấn' : 'chờ tư vấn') : 'chưa đến', chot: dvChot(vong), vongDs: vong,
      bill: ltT + tien.reduce((a, v) => a + v.tong, 0), thu: ltT + tien.reduce((a, v) => a + v.tt, 0), no: tien.reduce((a, v) => a + v.no, 0),
      dd: (x.dd || []).filter(d => d.muc !== 'san_pham').map(ddTom).join(' | '), coDen: den, coTv: vong.length > 0});
  }
  // Phiếu tư vấn gửi riêng nhưng trùng mã với khách tele đã có dòng: gộp vào dòng đó, không tạo dòng thứ 2 (chủ 27/12)
  const boQua = new Set();
  for (const x of dl.dv_rieng || []) {
    const t = x.nd ? soNo(x) : {tong: 0, tt: 0, no: 0};
    const ma = String(x.nd?.ma_kh || '').toUpperCase().trim();
    const cu = ma && dong.find(d => String(d.ma).toUpperCase().trim() === ma && (!tuy.coNgay || d.ngay === (x.ngay || '')));
    if (cu) {
      const o = x.vong === 2 ? 'v2' : 'v1', nhan = `${x.nguoi} ${gioVN(x.luc)}`;
      const trung = String(cu[o]).startsWith(x.nguoi + ' ');
      if (!cu[o]) cu[o] = nhan;
      if (trung) { boQua.add(x); continue; }
      cu.them.push(x);
      cu.bill += t.tong; cu.thu += t.tt; cu.no += t.no; cu.coDen = cu.coTv = true;
      { const c = chiTiet(x.vong === 2 ? 'Vòng 2' : 'Vòng 1', x); if (c) cu.ct = [cu.ct, c].filter(Boolean).join(' | '); }
      if (!cu.tk && x.tk) cu.tk = x.tk;
      cu.vongDs = [...(cu.vongDs || []), x];
      cu.kq = tot(cu.vongDs)?.kq || 'đã tư vấn'; cu.chot = dvChot(cu.vongDs);
      continue;
    }
    dong.push({goc: null, rieng: x, them: [], tk: x.tk || '', ngay: x.ngay || '', ma: x.nd?.ma_kh || '?', ten: tenKh(x.nd), dv: lay(x.nd, 'dich vu'), tele: '(không qua tele)', hen: '', den: '', lt: '', v1: x.vong === 2 ? '' : `${x.nguoi} ${gioVN(x.luc)}`, v2: x.vong === 2 ? `${x.nguoi} ${gioVN(x.luc)}` : '',
      kq: kqDv(x) || 'đã tư vấn', chot: dvChot([x]), vongDs: [x], bill: t.tong, thu: t.tt, no: t.no, dd: '', coDen: true, coTv: true, ltT: 0, ltLoai: '', ct: chiTiet(x.vong === 2 ? 'Vòng 2' : 'Vòng 1', x) || ''});
  }
  return {dong, boQua};
}
export function khachHomNay({el, h, dl, lay, soNo, soTien, gioVN, ngayDep, ddTom, tuy = {}}) {
  const tenKh = nd => lay(nd, 'ho ten', 'ten khach') || '';
  const {dong, boQua} = lapDongKhach({dl, lay, soNo, soTien, gioVN, ddTom, tuy});
  const laChot = d => /chot lam|coc/.test(String(d.kq).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase());
  const laFail = d => /khong chot/.test(String(d.kq).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase());
  const cong = f => dong.reduce((a, d) => a + (d[f] || 0), 0);
  const den = dong.filter(d => d.coDen), chot = dong.filter(laChot), fail = dong.filter(laFail);
  const sapXep = [...dong].sort((a, b) => (tuy.coNgay ? String(a.ngay).localeCompare(String(b.ngay)) : 0) || (b.coDen - a.coDen) || String(a.den || a.hen).localeCompare(String(b.den || b.hen)));
  const tv = {};
  for (const x of [...dl.tele.flatMap(t => [t.dv, t.dv2]), ...(dl.dv_rieng || []).filter(x => !boQua.has(x))]) if (x?.nd) {
    const o = tv[x.nguoi] ||= {ten: x.nguoi, khach: 0, chot: 0, thu: 0, bill: 0};
    o.khach++; if (/chot lam|coc/i.test(String(lay(x.nd, 'ket qua')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())) o.chot++; { const t = soNo(x); o.thu += t.tt;
      // chia doanh số (chủ 30/12): bill của phiếu chia cho tư vấn hỗ trợ, người giữ form còn phần lại
      for (const [ai, b] of chiaDs(x.nguoi, chiaCua(x.nd), t.tong)) (tv[ai] ||= {ten: ai, khach: 0, chot: 0, thu: 0, bill: 0}).bill += b; }
  }
  // chủ 29/12: lead tư vấn xem TOÀN BỘ phiếu bàn giao của tele trong ngày (lịch hẹn + triệu chứng, ghi chú, tiền xe, nguồn...), bấm từng khách để mở
  const teleDs = dl.tele.filter(x => x.buoc === 'tele' && x.nd).sort((a, b) => String(lay(a.nd, 'gio hen')).localeCompare(String(lay(b.nd, 'gio hen'))));
  const theTele = teleDs.length ? h('div', {class: 'the'}, h('h2', {text: `Bàn giao của tele (${teleDs.length} khách)`}), h('p', {class: 'm', text: 'Bấm vào từng khách để xem toàn bộ thông tin tele đã bàn giao.'}),
    teleDs.map(x => h('details', {class: 'bg-kq', style: 'margin:6px 0', 'data-tele': String(x.id)},
      h('summary', {text: [lay(x.nd, 'gio hen') || '--:--', x.nd.ma_kh || '?', lay(x.lt?.nd, 'ho ten') || tenKh(x.nd) || '-', lay(x.nd, 'dich vu'), `Tele ${x.nguoi} ${gioVN(x.luc)}`, x.lt ? `đã tới lễ tân ${gioVN(x.lt.luc)}` : 'chưa tới'].filter(Boolean).join(' · ')}),
      teleXemL(x.nd.truong).map(([n, v]) => h('div', {style: 'white-space:pre-line;margin:4px 0'}, h('b', {text: n + ': '}), String(v)))))) : null;
  // chủ 29/12: bấm tên tele ở bảng Từng khách mở ngay toàn bộ phiếu bàn giao (ghi chú đầy đủ) của tele đó
  const hop = h('dialog', {style: 'max-width:640px;width:92vw;border:1px solid #ccd6e2;border-radius:12px;padding:14px'});
  const moTele = x => {
    hop.replaceChildren(
      h('h2', {style: 'margin:0 0 6px', text: `Bàn giao tele · ${x.nd.ma_kh || '?'} ${lay(x.lt?.nd, 'ho ten') || tenKh(x.nd) || ''}`}),
      h('div', {class: 'm', text: `Tele ${x.nguoi || '?'} · gửi ${gioVN(x.luc)}${x.ngay ? ' ngày ' + ngayDep(x.ngay) : ''}`}),
      ...teleXemL(x.nd.truong).filter(([, v]) => v !== '' && v != null).map(([n, v]) => h('div', {style: 'white-space:pre-line;margin:6px 0'}, h('b', {text: n + ': '}), String(v))),
      h('button', {type: 'button', class: 'btn phu', style: 'margin-top:8px', text: 'Đóng', onclick: () => hop.close()}));
    if (typeof hop.showModal === 'function') hop.showModal(); else hop.setAttribute('open', '');
  };
  hop.addEventListener('click', e => { if (e.target === hop) hop.close(); });
  const oTele = d => d.goc?.buoc === 'tele' && d.goc.nd
    ? h('a', {href: '#', style: 'color:#1b4f8a;text-decoration:underline', text: d.tele, onclick: e => { e.preventDefault(); moTele(d.goc); }}) : d.tele;
  el.replaceChildren(
    hop,
    h('div', {class: 'the dau'}, h('h1', {text: tuy.tieuDe || 'Khách hôm nay'}), h('div', {class: 'm', text: tuy.phu || `Ngày ${ngayDep(dl.ngay)} · số theo lúc mở form, bấm Tải lại để cập nhật`}),
      h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: tuy.napLai || (() => location.reload())})),
    h('div', {class: 'the'}, h('div', {class: 'tot'},
      o(h, 'Khách hẹn / nhập', tien(dong.length)), o(h, 'Khách đã đến', tien(den.length), `${tien(dong.length - den.length)} chưa đến`),
      o(h, 'Chốt (làm + cọc)', tien(chot.length), den.length ? `tỉ lệ ${phanTram(chot.length / den.length)}` : ''), o(h, 'Không chốt', tien(fail.length)),
      o(h, 'Tổng bill (trừ sản phẩm)', tienGon(cong('bill')), cong('ltT') ? `lễ tân thu ${tienGon(cong('ltT'))}` : ''), o(h, 'Đã thu', tienGon(cong('thu')), cong('no') ? `còn nợ ${tienGon(cong('no'))}` : ''))),
    tuy.coNgay && dong.length ? h('div', {class: 'the'}, h('h2', {text: 'Theo ngày'}),
      bang(h, [['Ngày', x => ngayDep(x.ngay)], ['Khách hẹn / nhập', x => tien(x.n), 1], ['Đã đến', x => tien(x.den), 1], ['Chốt', x => tien(x.chot), 1], ['Không chốt', x => tien(x.fail), 1], ['Tổng bill', x => tienGon(x.bill), 1], ['Đã thu', x => tienGon(x.thu), 1], ['Còn nợ', x => x.no ? tienGon(x.no) : '', 1]],
        Object.values(dong.reduce((a, d) => { const o = a[d.ngay] ||= {ngay: d.ngay, n: 0, den: 0, chot: 0, fail: 0, bill: 0, thu: 0, no: 0}; o.n++; o.den += d.coDen ? 1 : 0; o.chot += laChot(d) ? 1 : 0; o.fail += laFail(d) ? 1 : 0; o.bill += d.bill || 0; o.thu += d.thu || 0; o.no += d.no || 0; return a; }, {})).sort((a, b) => a.ngay.localeCompare(b.ngay)))) : null,
    Object.keys(tv).length ? h('div', {class: 'the'}, h('h2', {text: 'Theo tư vấn'}),
      bang(h, [['Tư vấn', x => x.ten], ['Lượt tư vấn', x => tien(x.khach), 1], ['Chốt', x => tien(x.chot), 1], ['Tỉ lệ chốt', x => phanTram(x.khach ? x.chot / x.khach : null), 1], ['Tổng bill', x => tienGon(x.bill), 1], ['Đã thu', x => tienGon(x.thu), 1]], Object.values(tv).sort((a, b) => b.thu - a.thu))) : null,
    h('div', {class: 'the'}, h('h2', {text: 'Từng khách'}),
      dong.length ? bang(h, [...(tuy.coNgay ? [['Ngày', d => d.ngay ? ngayDep(d.ngay) : '']] : []), ['Mã KH', d => d.ma], ['Tên khách', d => d.ten], ['Dịch vụ', d => d.dv], ['Tele (bấm xem bàn giao)', d => d.ma === 'Tổng' ? '' : oTele(d)], ['Giờ hẹn', d => d.hen], ['Lễ tân nhận', d => d.den ? `${d.den} ${d.lt}` : ''], ['Lễ tân thu', d => d.ltT ? `${d.ltLoai ? d.ltLoai + ' ' : ''}${tienGon(d.ltT)}` : '', 1],
        ['Tư vấn vòng 1', d => d.v1], ['Vòng 2', d => d.v2], ['Kết quả', d => h('span', {class: 'dg ' + (laChot(d) ? 'dg-xanh' : laFail(d) ? 'dg-do' : d.coDen ? 'dg-vang' : 'dg-xam'), text: d.kq})],
        ['Dịch vụ chốt', d => d.chot], ['Chi tiết tiền dịch vụ', d => d.ct], ['Tổng bill', d => d.bill ? tienGon(d.bill) : '', 1], ['Đã thu', d => d.thu ? tienGon(d.thu) : '', 1], ['Còn nợ', d => d.no ? tienGon(d.no) : '', 1], ['Điều dưỡng', d => d.dd]],
        sapXep, {ngay: '', ma: 'Tổng', ten: '', dv: '', tele: '', hen: '', den: '', lt: '', v1: '', v2: '', kq: `${chot.length} chốt`, chot: '', ct: '', ltT: cong('ltT'), ltLoai: '', bill: cong('bill'), thu: cong('thu'), no: cong('no'), dd: ''}, (d, chiXet) => { const g = d.goc?.buoc === 'tele' && d.goc.nd ? d.goc : null; if (!g) return false; if (!chiXet) moTele(g); return true; })
        : h('p', {class: 'm', text: tuy.coNgay ? 'Không có khách nào trong khoảng này.' : 'Hôm nay chưa có khách nào.'})), theTele);
}

// Bàn giao của nhân sự trong team (chủ 27/12): lead tele chọn ngày gửi phiếu, thấy từng khách tele trong team đã bàn giao và khách đang ở đâu.
// Dữ liệu như lịch hẹn team (phiếu tele mã hoá 60 ngày, máy lead giải mã). Không có SĐT; có tiền từng khách (chủ 27/12).
function banGiaoTeam({el, h, api, giaiK, lay, ngayDep, gioVN, hom}) {
  const oNgay = h('input', {type: 'date', value: hom, max: hom});
  // chủ 30/12: kết quả tư vấn (chốt / cọc / không chốt + lý do) để lọc khách fail
  const ketQuaTv = dv => {
    const kq = dv.map(n => ({n, k: khongDauL(lay(n, 'ket qua'))}));
    const chot = kq.find(x => /^(chot|coc)/.test(x.k)), fail = kq.filter(x => /^khong chot/.test(x.k)).pop();
    return chot ? {kq: /^coc/.test(chot.k) ? 'coc' : 'chot'} : fail ? {kq: 'fail', lyDo: lay(fail.n, 'ly do') || '', tvFail: fail.n?.nguoi_gui || ''} : {};
  };
  const oLoc = h('select', {}, [['', 'Tất cả khách'], ['fail', 'Khách không chốt (fail)'], ['chot', 'Chốt / cọc'], ['chua_tv', 'Đã tới, chưa có kết quả'], ['chua', 'Chưa tới']].map(([v, t]) => h('option', {value: v, text: t})));
  oLoc.addEventListener('change', () => ve());
  const nghe = x => async e => {
    const n = e.currentTarget, vung = n.nextElementSibling; n.disabled = true; n.textContent = 'Đang tải ghi âm...';
    try { const r = await api('POST', '/ga-fail', {goc_id: x.id}), ds = [];
      for (const g of r.ds || []) { const o = await giaiK(g.env).catch(() => null); if (o?.src) ds.push(h('div', {style: 'margin:6px 0'}, h('div', {class: 'm', text: `Tư vấn ${g.nguoi || ''} · ${gioVN(g.luc)} · ${o.ten || ''}`}), h('audio', {controls: true, preload: 'metadata', src: o.src, style: 'width:100%'}))); }
      vung.replaceChildren(...(ds.length ? ds : [h('p', {class: 'm', text: 'Chưa có ghi âm nào.'})])); n.remove();
    } catch (er) { n.disabled = false; n.textContent = '🎧 Nghe ghi âm tư vấn'; alert(er.message); }
  };
  const kq = h('div', {}, h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
  let goc = null, info = null;
  // tiền từng khách (chủ 27/12): tải theo ngày gửi, máy lead giải mã phiếu lễ tân / tư vấn / điều dưỡng bán thêm rồi chia như form tele
  const nap = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      const ngay = oNgay.value || hom;
      info = await api('GET', '/lich-team?tien=' + ngay); goc = [];
      for (const x of info.ds) {
        if (x.ngay !== ngay) continue;
        const nd = await giaiK(x.env_k); if (!nd) continue;
        const lt = [], dv = [], dd = [];
        for (const c of x.con || []) { const cn = await giaiK(c.env_k); if (cn) (c.buoc === 'le_tan' ? lt : c.buoc === 'dv' ? dv : dd).push(cn); }
        const tTele = lay(nd, 'ho ten', 'ten khach'), tCccd = lt.map(n => lay(n, 'ho ten')).find(Boolean) || ''; // chủ 29/12: tên theo CCCD trước, tên tele ghi kèm
        goc.push({ma: String(nd.ma_kh || '?').toUpperCase(), ten: tCccd ? (tTele && tTele.toLowerCase() !== tCccd.toLowerCase() ? `${tCccd} (tele ghi: ${tTele})` : tCccd) : tTele, dv: lay(nd, 'dich vu'), ngayHen: String(lay(nd, 'ngay hen') || '').trim(),
          gioHen: String(lay(nd, 'gio hen') || '').trim(), ngay: x.ngay, luc: x.luc, tele: x.tele, lt: x.lt, tv: x.dv, t: chiaTien(lt, dv, dd), id: x.id, tv_cham: x.tv_cham || null,
          ...ketQuaTv(dv)});
      }
      ve();
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  const ve = () => {
    if (!goc) return;
    const ngay = oNgay.value || hom, ds = goc.filter(x => x.ngay === ngay).sort((a, b) => a.luc - b.luc);
    if (!ds.length) return kq.replaceChildren(h('div', {class: 'the'}, h('p', {class: 'm', text: `Ngày ${ngayDep(ngay)} team ${info.team} chưa có ai gửi bàn giao (team có ${info.so_tele} tele có link form).`})));
    const tt = x => x.kq === 'fail' ? ['Không chốt', 'dg dg-do'] : x.kq === 'chot' ? ['Chốt', 'dg dg-xanh'] : x.kq === 'coc' ? ['Cọc', 'dg dg-vang'] : x.tv ? ['Đã tư vấn', 'dg dg-xanh'] : x.lt ? ['Đã tới lễ tân' + (x.lt.luc ? ' ' + gioVN(x.lt.luc) : ''), 'dg dg-xanh'] : ['Chưa tới', 'dg dg-xam'];
    const cua = t => ds.filter(x => (x.tele || '(chưa rõ)') === t), cong = (a, k) => a.reduce((s, x) => s + (x.t?.[k] || 0), 0);
    const teles = [...new Set(ds.map(x => x.tele || '(chưa rõ)'))].map(t => ({t, n: cua(t).length, den: cua(t).filter(x => x.lt || x.tv).length,
      dv: cong(cua(t), 'tienDv'), pp: cong(cua(t), 'phuPhi'), tong: cong(cua(t), 'tong')})).sort((a, b) => b.tong - a.tong || b.n - a.n);
    const tienO = n => n ? vndT(n) : '-';
    const loc = oLoc.value, hien = ds.filter(x => !loc || (loc === 'fail' ? x.kq === 'fail' : loc === 'chot' ? /chot|coc/.test(x.kq || '') : loc === 'chua_tv' ? (x.lt || x.tv) && !x.kq : !(x.lt || x.tv)));
    const fail = ds.filter(x => x.kq === 'fail');
    kq.replaceChildren(
      h('div', {class: 'the'}, h('h2', {text: `Theo telesale (${ds.length} phiếu)`}),
        bang(h, [['Telesale', x => x.t], ['Phiếu bàn giao', x => String(x.n), 1], ['Đã tới', x => String(x.den), 1],
          ['Tiền dịch vụ', x => tienO(x.dv), 1], ['Phụ phí', x => tienO(x.pp), 1], ['Tổng', x => h('b', {text: tienO(x.tong)}), 1]], teles),
        h('p', {class: 'm', text: `Cả team: Tiền dịch vụ ${vndT(cong(ds, 'tienDv'))} · Phụ phí ${vndT(cong(ds, 'phuPhi'))} · Tổng ${vndT(cong(ds, 'tong'))}`})),
      h('div', {class: 'the'}, h('h2', {text: `Từng khách (${hien.length}${loc ? '/' + ds.length : ''})`}), h('div', {class: 'row'}, h('label', {class: 'o'}, 'Lọc ', oLoc), ' ', h('span', {class: 'm', text: `${fail.length} khách không chốt`})),
        bang(h, [['Gửi lúc', x => gioVN(x.luc)], ['Telesale', x => x.tele || '-'], ['Mã KH', x => x.ma], ['Tên khách', x => x.ten || '-'], ['Dịch vụ', x => x.dv || '-'],
          ['Hẹn đến', x => [x.ngayHen, x.gioHen].filter(Boolean).join(' ') || '-'], ['Trạng thái', x => { const [t, c] = tt(x); return h('span', {class: c, text: t}); }],
          ['Lý do không chốt', x => x.kq === 'fail' ? (x.lyDo || '(tư vấn chưa ghi)') : ''],
          ['Tiền dịch vụ', x => tienO(x.t?.tienDv), 1], ['Phụ phí', x => tienO(x.t?.phuPhi), 1], ['Tổng', x => h('b', {text: tienO(x.t?.tong)}), 1]], hien),
        h('p', {class: 'm', text: 'Tiền tính như form tele: Tiền dịch vụ (tư vấn + lễ tân thu + điều dưỡng bán thêm, đã trừ cọc/khám và tiền xe) · Phụ phí (xét nghiệm, giảm đau, truyền nhiễm, dụng cụ).'})),
      fail.length && (!loc || loc === 'fail') ? h('div', {class: 'the'}, h('h2', {text: `Khách không chốt (${fail.length})`}), h('p', {class: 'm', text: 'Lý do tư vấn ghi và bản tóm tắt ghi âm buổi tư vấn (không kèm điểm chấm), để tele gọi kéo khách lại.'}),
        fail.map(x => h('div', {class: 'bg-kq', style: 'margin:8px 0'}, h('b', {text: `${x.ma} · ${x.ten || '-'} · ${x.dv || '-'} · tele ${x.tele || '-'}${x.tvFail ? ' · tư vấn ' + x.tvFail : ''}`}),
          h('div', {style: 'white-space:pre-line;margin:4px 0', text: 'Lý do: ' + (x.lyDo || '(tư vấn chưa ghi)')}),
          veTvCham(h, x.tv_cham)))) : null);
  };
  oNgay.addEventListener('change', nap);
  el.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Bàn giao của team'}),
    h('div', {class: 'row'}, h('label', {class: 'o'}, 'Ngày gửi ', oNgay), ' ', h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: nap})),
    h('p', {class: 'm', text: 'Phiếu bàn giao các tele trong team gửi trong ngày đã chọn (bàn giao từ 19h tính sang hôm sau).'})), kq);
  nap();
}

// Lịch hẹn của cả team lead tele (chủ 27/12): lọc theo ngày, xem khung giờ dồn khách.
// Máy chủ gửi phiếu tele (mã hoá) của các tele cùng team 60 ngày gần đây, máy lead giải mã rồi lọc theo ngày hẹn. Không có SĐT, không có tiền.
function lichTeam({el, h, api, giaiK, lay, ngayDep, gioVN, hom}) {
  const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const chuanNgay = v => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(v || '').trim().slice(0, 10); };
  const cong = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const gioSo = g => { const m = /^\s*(\d{1,2})/.exec(String(g || '')); const x = m ? +m[1] : NaN; return x >= 0 && x < 24 ? x : null; };
  const nhanGio = x => x === null ? 'Chưa ghi giờ' : `${x}h - ${x + 1}h`;
  const oTu = h('input', {type: 'date', value: hom}), oDen = h('input', {type: 'date', value: hom});
  const kq = h('div', {}, h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
  let goc = null, info = null;
  const datKhoang = (a, b) => { oTu.value = a; oDen.value = b; ve(); };
  const nap = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      info = await api('GET', '/lich-team');
      const thay = new Set(); goc = [];
      for (const x of info.ds) {
        const nd = await giaiK(x.env_k); if (!nd) continue;
        const ma = String(nd.ma_kh || '').toUpperCase();
        if (ma && thay.has(ma)) continue; // khách hẹn lại nhiều lần: lấy phiếu mới nhất
        if (ma) thay.add(ma);
        goc.push({ma: ma || '?', ten: lay(nd, 'ho ten', 'ten khach'), dv: lay(nd, 'dich vu'), ngayHen: chuanNgay(lay(nd, 'ngay hen')), gioHen: String(lay(nd, 'gio hen') || '').trim(),
          tele: x.tele, lt: x.lt, tv: x.dv, ga: x.ga || []});
      }
      ve();
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  const ve = () => {
    if (!goc) return;
    let tu = oTu.value || hom, den = oDen.value || tu;
    if (den < tu) [tu, den] = [den, tu];
    const soNgay = Math.round((Date.parse(den) - Date.parse(tu)) / 864e5) + 1;
    if (soNgay > 31) return kq.replaceChildren(h('div', {class: 'loi', text: 'Chọn tối đa 31 ngày.'}));
    const ngays = Array.from({length: soNgay}, (_, i) => cong(tu, i));
    const ds = goc.filter(x => x.ngayHen >= tu && x.ngayHen <= den).map(x => ({...x, gio: gioSo(x.gioHen), den: !!(x.lt || x.tv)}))
      .sort((a, b) => a.ngayHen.localeCompare(b.ngayHen) || (a.gio ?? 99) - (b.gio ?? 99) || a.gioHen.localeCompare(b.gioHen));
    if (!ds.length) return kq.replaceChildren(h('div', {class: 'the'}, h('p', {class: 'm', text: `Team ${info.team} không có khách hẹn từ ${ngayDep(tu)} đến ${ngayDep(den)}.`})));
    const daDen = ds.filter(x => x.den).length;
    // bảng khung giờ: hàng = giờ, cột = ngày (nếu chọn tối đa 7 ngày), luôn có cột Tổng
    const gios = [...new Set(ds.map(x => x.gio))].sort((a, b) => (a ?? 99) - (b ?? 99));
    const theoNgay = soNgay <= 7 && soNgay > 1;
    const dem = (g, d) => ds.filter(x => x.gio === g && (!d || x.ngayHen === d)).length;
    const max = Math.max(...gios.map(g => theoNgay ? Math.max(...ngays.map(d => dem(g, d))) : dem(g)));
    const mau = n => !n ? '' : n >= Math.max(2, max * 0.75) ? 'dg dg-do' : n >= Math.max(2, max * 0.5) ? 'dg dg-vang' : '';
    const oSo = n => mau(n) ? h('span', {class: mau(n), text: String(n)}) : (n ? String(n) : '');
    const cotGio = [['Khung giờ', g => nhanGio(g)], ...(theoNgay ? ngays.map(d => [ngayDep(d).slice(0, 5), g => oSo(dem(g, d)), 1]) : []),
      ['Tổng hẹn', g => theoNgay ? String(dem(g)) : oSo(dem(g)), 1], ['Đã đến', g => String(ds.filter(x => x.gio === g && x.den).length), 1]];
    const nong = gios.filter(g => g !== null).map(g => [g, dem(g)]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(x => x[1] > 0);
    // theo tele
    const teles = [...new Set(ds.map(x => x.tele || '(chưa rõ)'))].map(t => ({t, n: ds.filter(x => (x.tele || '(chưa rõ)') === t).length, den: ds.filter(x => (x.tele || '(chưa rõ)') === t && x.den).length}))
      .sort((a, b) => b.n - a.n);
    const trangThai = x => x.tv ? 'Đã tư vấn' : x.lt ? 'Đã đến' + (x.lt.luc ? ' ' + gioVN(x.lt.luc) : '') : x.ngayHen < hom ? 'Không đến' : 'Chưa đến';
    const mauTt = x => x.den ? 'dg dg-xanh' : x.ngayHen < hom ? 'dg dg-do' : 'dg dg-xam';
    kq.replaceChildren(
      h('div', {class: 'the'},
        h('div', {class: 'tot'},
          o(h, 'Khách hẹn', String(ds.length), `${ngayDep(tu)}${den !== tu ? ' - ' + ngayDep(den) : ''}`),
          o(h, 'Đã đến', String(daDen), ds.length ? phanTram(daDen / ds.length) : ''),
          o(h, 'Giờ đông nhất', nong.length ? nhanGio(nong[0][0]) : '-', nong.length ? `${nong[0][1]} khách` : '')),
        nong.length > 1 ? h('p', {class: 'm', text: 'Dồn khách nhiều: ' + nong.map(([g, n]) => `${nhanGio(g)} (${n} khách)`).join(', ')}) : null),
      ...(() => { const co = ds.filter(x => x.ga.length && !x.den); const tg = s => s >= 60 ? `${Math.floor(s / 60)}p${s % 60}s` : `${s}s`;
        return co.length ? [h('div', {class: 'the'}, h('h2', {text: `📌 Tóm tắt ghi âm, chat khách sắp đến (${co.length})`}),
          h('p', {class: 'm', text: 'Gemini tóm tắt các cuộc gọi tổng đài từ 20 giây và chat Zalo của khách có hẹn, chưa đến. Đọc trước để đón khách.'}),
          ...co.map(x => h('details', {style: 'margin:6px 0'}, h('summary', {}, h('b', {text: `${ngayDep(x.ngayHen).slice(0, 5)} ${x.gioHen || ''} · ${x.ma} ${x.ten || ''}`}), h('span', {class: 'm', text: ` · ${x.tele || ''} · ${x.ga.length} cuộc`})),
            ...x.ga.map(g => h('div', {style: 'margin:6px 0 10px 8px'},
              h('div', {class: 'm', text: [gioVN(g.luc), g.nhan_vien, g.chieu, g.giay ? tg(g.giay) : '', g.loai === 'zalo' ? `💬 Chat Zalo · ${g.so_tin} tin` : g.tom_tat === undefined ? 'đang chấm' : `${g.diem ?? '?'}/10${g.loi_nang ? ', ' + g.loi_nang + ' lỗi nặng' : ''}`].filter(Boolean).join(' · ')}),
              g.tom_tat ? h('div', {text: 'Tóm tắt: ' + g.tom_tat}) : null,
              g.nhu_cau_khach ? h('div', {text: 'Nhu cầu: ' + g.nhu_cau_khach}) : null,
              g.ket_qua ? h('div', {text: 'Kết quả: ' + g.ket_qua}) : null,
              g.goi_y?.length ? h('div', {class: 'm', text: 'Lưu ý: ' + g.goi_y.join('; ')}) : null)))))] : []; })(),
      h('div', {class: 'the'}, h('h2', {text: 'Khách hẹn theo khung giờ'}), bang(h, cotGio, gios),
        h('p', {class: 'm', text: 'Ô đỏ là khung giờ dồn khách nhiều nhất, ô vàng là khá đông. Giờ lấy theo ô "Giờ hẹn đến" tele điền.'})),
      h('div', {class: 'the'}, h('h2', {text: 'Theo telesale'}),
        bang(h, [['Telesale', x => x.t], ['Khách hẹn', x => String(x.n), 1], ['Đã đến', x => String(x.den), 1]], teles)),
      h('div', {class: 'the'}, h('h2', {text: 'Danh sách khách hẹn'}),
        bang(h, [['Ngày', x => ngayDep(x.ngayHen).slice(0, 5)], ['Giờ', x => x.gioHen || '-'], ['Mã KH', x => x.ma], ['Tên khách', x => x.ten || '-'],
          ['Telesale', x => x.tele || '-'], ['Dịch vụ', x => x.dv || '-'], ['Trạng thái', x => h('span', {class: mauTt(x), text: trangThai(x)})]], ds)));
  };
  oTu.addEventListener('change', ve); oDen.addEventListener('change', ve);
  const nut = (t, f) => h('button', {type: 'button', class: 'btn phu', text: t, onclick: f});
  el.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'Lịch hẹn team'}),
    h('div', {class: 'row'}, h('label', {class: 'o'}, 'Từ ngày ', oTu), h('label', {class: 'o'}, ' Đến ngày ', oDen)),
    h('div', {class: 'row'}, nut('Hôm nay', () => datKhoang(hom, hom)), ' ', nut('Ngày mai', () => datKhoang(cong(hom, 1), cong(hom, 1))), ' ',
      nut('7 ngày tới', () => datKhoang(hom, cong(hom, 6))), ' ', nut('Tải lại', nap)),
    h('p', {class: 'm', text: 'Khách các tele trong team đã bàn giao có ngày hẹn trong khoảng đã chọn (phiếu 60 ngày gần nhất, khách hẹn lại tính theo phiếu mới nhất).'})), kq);
  nap();
}

export {bang, tien, tienGon, phanTram, o as oSo, MAU_DG, mauP};
