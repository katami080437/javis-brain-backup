// Form CEO (chủ 29/12/2026): 3 tab
//  - Khách hàng: mọi khách theo ngày / tháng, đủ các khâu tele -> lễ tân -> tư vấn -> điều dưỡng, tiền từng khách (không SĐT)
//  - Báo cáo: doanh thu, chi phí ads / doanh thu, KPI, theo ngày, dịch vụ, team, từng telesale, từng tư vấn
//  - Giao việc: giao việc cho toàn bộ công ty (dùng chung bg-cv.js)
// Phiếu giải mã trên máy CEO bằng khoá K của link như form lead tư vấn.
import {chiaCua, chiaTien as chiaDs} from './chia-ds.js';
import {lapDongKhach, bang, tien, tienGon, phanTram, oSo, MAU_DG, mauP} from './bg-lead.js';

export async function moCeo({GOC, thanhTab, $, h, api, giaiK, lay, soNo, soTien, gioVN, ngayDep, ddTom, dl, SOAT}) {
  const hom = dl.ngay;
  const congN = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const cuoiThang = th => { const [y, m] = th.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
  const loi = m => h('div', {class: 'loi', text: m});
  const khongDau = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

  // tải + giải mã khách của 1 khoảng ngày (nhớ lại để 2 tab dùng chung)
  const nho = new Map();
  const moDv = async d => { if (d) { d.nd = await giaiK(d.env_k); d.thu = await giaiK(d.da_thu_k); } };
  const taiKhach = async (tu, den) => {
    const k = tu + '_' + den;
    if (!nho.has(k)) nho.set(k, (async () => {
      const r = await api('GET', `/ceo/khach?tu=${tu}&den=${den}`);
      for (const x of r.tele) { x.nd = await giaiK(x.env_k); await moDv(x.dv); await moDv(x.dv2); for (const d of x.dd || []) await moDv(d); if (x.lt) x.lt.nd = x.buoc === 'le_tan' ? x.nd : await giaiK(x.lt.env_k); }
      for (const x of r.dv_rieng) { x.nd = await giaiK(x.env_k); x.thu = await giaiK(x.da_thu_k); }
      return r;
    })().catch(e => { nho.delete(k); throw e; }));
    return nho.get(k);
  };

  if (!document.getElementById('ceo-css')) document.head.append(Object.assign(document.createElement('link'), {id: 'ceo-css', rel: 'stylesheet', href: '/bg-ceo.css?v=1230b'}));
  // ---------- Tab Khách hàng ----------
  const $kh = h('div', {}), $bc = h('div', {hidden: true}), $cv = h('div', {hidden: true});
  const mai = congN(hom, 1); // chủ 29/12: chọn nhanh ngày mai
  const oTu = h('input', {type: 'date', value: hom, max: mai}), oDen = h('input', {type: 'date', value: hom, max: mai});
  const oThang = h('input', {type: 'month', value: hom.slice(0, 7), max: hom.slice(0, 7)});
  const oTim = h('input', {type: 'search', placeholder: 'Tìm mã KH, tên khách, tele, tư vấn...', style: 'width:100%;margin-top:6px'});
  const kqKh = h('div', {});
  let dsKh = null;
  // chủ 29/12: tab khách dễ xem: ô tổng (khách, chốt, cọc, fail), doanh thu theo dịch vụ, rồi list khách bấm ra chi tiết
  // chủ 29/12: khách tái khám không qua tư vấn thì không có chốt / không chốt: có phiếu điều dưỡng tái khám là xong, chưa có thì chờ điều dưỡng
  const tkXong = d => (d.goc?.dd || []).some(x => x.muc === 'tai_kham');
  const loai = d => { const k = khongDau(d.kq); if (d.tk && !/chot|coc|hen lai/.test(k)) return tkXong(d) ? 'tkx' : (d.coDen ? 'tkc' : 'chua'); return /khong chot/.test(k) ? 'fail' : /coc/.test(k) ? 'coc' : /chot/.test(k) ? 'chot' : /hen lai/.test(k) ? 'hen' : !d.coDen ? 'chua' : 'cho'; };
  const NHAN = {tkx: ['Đã tái khám', 'dg-xanh'], tkc: ['Tái khám, chờ điều dưỡng', 'dg-vang'], chot: ['Chốt làm', 'dg-xanh'], coc: ['Cọc', 'dg-xanh'], fail: ['Không chốt', 'dg-do'], hen: ['Hẹn lại', 'dg-vang'], cho: ['Đã đến, chưa có kết quả', 'dg-vang'], chua: ['Chưa đến', 'dg-xam']};
  const oTong = (ten, so, phu) => h('div', {class: 'ceo-o'},
    h('span', {class: 'm', text: ten}), h('b', {text: so}), phu ? h('small', {class: 'm', text: phu}) : null);
  const truong = nd => (nd?.truong || []).filter(([, v]) => v !== '' && v != null).map(([n, v]) => h('div', {style: 'white-space:pre-line;margin:2px 0'}, h('b', {text: n + ': '}), String(v)));
  // chủ 29/12: hành trình khách dài -> mỗi khâu là 1 đầu mục, bấm vào mới mở ra
  const muc = (tieu, phu, ...noi) => h('details', {class: 'ceo-muc'}, h('summary', {}, h('b', {text: tieu}), phu ? h('span', {class: 'm', text: ' · ' + phu}) : null), h('div', {}, ...noi));
  const khoi = (tieu, phu, nd) => muc(tieu, phu, ...(nd ? truong(nd) : [h('div', {class: 'm', text: '(chưa giải mã được phiếu này)'})]));
  const tg = s => s >= 60 ? `${Math.floor(s / 60)}p${s % 60}s` : `${s}s`;
  const MD = {nang: ['Nặng', 'dg-do'], nhe: ['Nhẹ', 'dg-vang']};
  const motGa = g => {
    const zl = g.loai === 'zalo', xong = g.tom_tat !== undefined;
    const dau = [gioVN(g.luc), g.nhan_vien || g.nguoi_gui, g.chieu, g.giay ? tg(g.giay) : '', zl ? `${g.so_tin || '?'} tin` : !xong ? (g.tt === 'loi' ? 'chấm lỗi' : 'đang chờ chấm') : (g.so_loi ? `${g.so_loi} lỗi${g.loi_nang ? ` (${g.loi_nang} nặng)` : ''}` : 'không lỗi')].filter(Boolean).join(' · ');
    return h('details', {class: 'ceo-ga'}, h('summary', {}, !zl && xong ? h('span', {class: 'dg ' + ((g.diem ?? 0) >= 8 ? 'dg-xanh' : (g.diem ?? 0) >= 5 ? 'dg-vang' : 'dg-do'), text: `${g.diem ?? '?'}/10`}) : null, h('span', {text: ' ' + dau})),
      h('div', {},
        g.tom_tat ? h('div', {}, h('b', {text: 'Tóm tắt: '}), g.tom_tat) : null,
        g.nhu_cau_khach ? h('div', {}, h('b', {text: 'Nhu cầu khách: '}), g.nhu_cau_khach) : null,
        g.ket_qua ? h('div', {}, h('b', {text: 'Kết quả: '}), g.ket_qua) : null,
        g.ds_loi?.length ? h('div', {style: 'margin-top:4px'}, h('b', {text: 'Lỗi theo quy định:'}), ...g.ds_loi.map(l => h('div', {class: 'ceo-loi'},
          h('span', {class: 'dg ' + (MD[l.muc_do]?.[1] || 'dg-xam'), text: MD[l.muc_do]?.[0] || l.muc_do}), h('b', {text: ` ${l.quy_dinh}`}), l.thoi_diem ? h('span', {class: 'm', text: ` (${l.thoi_diem})`}) : null,
          l.giai_thich ? h('div', {class: 'm', text: l.giai_thich}) : null)))
          : xong && g.so_loi ? h('div', {class: 'm', text: `${g.so_loi} lỗi (${g.loi_nang || 0} nặng). Bản chấm cũ chưa lưu chi tiết từng lỗi.`}) : null,
        g.diem_tot?.length ? h('div', {}, h('b', {text: 'Làm tốt: '}), g.diem_tot.join('; ')) : null,
        g.goi_y?.length ? h('div', {}, h('b', {text: zl ? 'Lưu ý: ' : 'Gợi ý: '}), g.goi_y.join('; ')) : null,
        !xong && !zl ? h('div', {class: 'm', text: 'Chưa có kết quả chấm.'}) : null));
  };
  const nhomGa = (ten, ds) => ds.length ? muc(`${ten} (${ds.length})`, ds.filter(g => g.diem != null && g.loai !== 'zalo').length ? `điểm TB ${(ds.filter(g => g.diem != null).reduce((a, g) => a + g.diem, 0) / ds.filter(g => g.diem != null).length).toFixed(1)}/10` : '', ...ds.map(motGa)) : null;
  const chiTiet = d => {
    const x = d.goc, ds = [];
    if (x) {
      ds.push(khoi(x.buoc === 'tele' ? 'Tele bàn giao' : 'Lễ tân nhận thẳng (không qua tele)', `${x.nguoi} ${gioVN(x.luc)}`, x.nd));
      if (x.lt && x.buoc === 'tele') ds.push(khoi('Lễ tân tiếp nhận', `${x.lt.nguoi} ${gioVN(x.lt.luc)}`, x.lt.nd));
      if (x.dv) ds.push(khoi('Tư vấn vòng 1', `${x.dv.nguoi} ${gioVN(x.dv.luc)}${lay(x.dv.nd, 'ket qua') ? ' · ' + lay(x.dv.nd, 'ket qua') : ''}`, x.dv.nd));
      if (x.dv2) ds.push(khoi('Tư vấn vòng 2', `${x.dv2.nguoi} ${gioVN(x.dv2.luc)}${lay(x.dv2.nd, 'ket qua') ? ' · ' + lay(x.dv2.nd, 'ket qua') : ''}`, x.dv2.nd));
      for (const z of x.dd || []) ds.push(khoi(ddTom({...z, nd: null}).replace(/\s*\(.*$/, ''), `${z.nguoi} ${gioVN(z.luc)}`, z.nd));
    }
    for (const z of [d.rieng, ...d.them].filter(Boolean)) ds.push(khoi(`Tư vấn vòng ${z.vong === 2 ? 2 : 1} (phiếu tư vấn nhập)`, `${z.nguoi} ${gioVN(z.luc)}`, z.nd));
    const ga = [...new Map([...(x?.ga || []), ...[d.rieng, ...d.them].filter(Boolean).flatMap(z => z.ga || [])].map(g => [g.ma_tep, g])).values()].sort((a, b) => a.luc - b.luc);
    return h('div', {style: 'padding:4px 2px 8px'},
      h('div', {class: 'tot', style: 'margin:6px 0'}, oSo(h, 'Bill dịch vụ', tienGon(d.bill)), d.sp ? oSo(h, 'Sản phẩm', tienGon(d.sp), `${d.spN} phiếu điều dưỡng bán`) : null,
        oSo(h, 'Đã thu', tienGon(d.thu + d.spThu)), oSo(h, 'Còn nợ', d.no + d.spNo ? tienGon(d.no + d.spNo) : '0'),
        d.ltT ? oSo(h, 'Lễ tân thu', tienGon(d.ltT), d.ltLoai) : null),
      d.tk ? h('div', {}, h('b', {text: 'Tái khám: '}), d.tk) : null,
      d.chot ? h('div', {}, h('b', {text: 'Dịch vụ chốt: '}), d.chot) : null,
      d.ct ? h('div', {}, h('b', {text: 'Chi tiết tiền: '}), d.ct) : null,
      ds.length ? h('div', {class: 'ceo-nhom', text: 'Hành trình khách'}) : null, ...ds,
      ga.length ? h('div', {class: 'ceo-nhom', text: 'Ghi âm, chat và chấm điểm'}) : null,
      nhomGa('Ghi âm tele', ga.filter(g => g.loai === 'tele' || g.loai === 'tele_nhom')),
      nhomGa('Ghi âm tư vấn', ga.filter(g => g.loai === 'tu_van')),
      nhomGa('Chat Zalo', ga.filter(g => g.loai === 'zalo')),
      !ga.length ? h('div', {class: 'm', style: 'margin-top:6px', text: 'Chưa có ghi âm hay chat Zalo gắn với khách này.'}) : null);
  };
  // chủ 30/12: tóm tắt hành trình hiện ngay trên list khách, không cần bấm mở
  const cat = (v, n) => { v = String(v || '').replace(/\s+/g, ' ').trim(); return v.length > n ? v.slice(0, n - 1) + '…' : v; };
  const hanhTrinh = d => {
    const x = d.goc, b = [];
    const kqV = z => z?.nd ? cat(lay(z.nd, 'ket qua'), 40) : '';
    if (x) {
      b.push(`${x.buoc === 'tele' ? 'Tele ' + x.nguoi : 'Lễ tân nhận thẳng ' + x.nguoi}${d.hen ? ' · hẹn ' + d.hen : ''}`);
      if (x.lt && x.buoc === 'tele') b.push(`Đến ${gioVN(x.lt.luc)} (LT ${x.lt.nguoi})`); else if (!d.coDen) b.push('Chưa đến');
      if (x.dv) b.push(`TV1 ${x.dv.nguoi}${kqV(x.dv) ? ': ' + kqV(x.dv) : ''}`);
      if (x.dv2) b.push(`TV2 ${x.dv2.nguoi}${kqV(x.dv2) ? ': ' + kqV(x.dv2) : ''}`);
      for (const z of x.dd || []) b.push(`${{upsale: 'ĐD bán dv', san_pham: 'ĐD bán SP', tai_kham: 'Tái khám'}[z.muc] || 'ĐD'} ${z.nguoi}${z.nd ? ': ' + cat(lay(z.nd, 'dich vu', 'san pham', 'tinh trang'), 30) : ''}`);
    }
    for (const z of [d.rieng, ...d.them].filter(Boolean)) b.push(`TV${z.vong === 2 ? 2 : 1} ${z.nguoi}${kqV(z) ? ': ' + kqV(z) : ''}`);
    const ga = [...(x?.ga || []), ...[d.rieng, ...d.them].filter(Boolean).flatMap(z => z.ga || [])];
    const cham = ga.filter(g => g.diem != null && g.loai !== 'zalo'), zl = ga.filter(g => g.loai === 'zalo').length;
    const nd = [...(x ? [x.dv2, x.dv] : []), d.rieng, ...d.them].find(z => z?.nd)?.nd;
    const lyDo = d.loai === 'fail' && nd ? cat(lay(nd, 'ly do', 'ly do khong chot', 'ghi chu'), 90) : '';
    const tom = ga.filter(g => g.tom_tat && g.loai !== 'zalo').sort((p, q) => q.luc - p.luc)[0];
    return h('div', {class: 'ceo-ht'},
      h('div', {class: 'ceo-ht-buoc', text: b.join(' → ')}),
      ga.length ? h('div', {class: 'm', text: [cham.length ? `🎧 ${cham.length} ghi âm đã chấm, TB ${(cham.reduce((a, g) => a + g.diem, 0) / cham.length).toFixed(1)}/10` : ga.length - zl ? `🎧 ${ga.length - zl} ghi âm` : '', zl ? `💬 ${zl} chat Zalo` : ''].filter(Boolean).join(' · ')}) : null,
      lyDo ? h('div', {class: 'ceo-ht-do', text: 'Lý do: ' + lyDo}) : null,
      tom ? h('div', {class: 'ceo-ht-tom', text: '📝 ' + cat(tom.tom_tat, 220)}) : null);
  };
  // dòng khách của 1 lần tải (dùng chung tab Khách hàng và Hỏi AI)
  const dongCua = (r, k = '') => {
    const {dong: tat} = lapDongKhach({dl: {ngay: r.tu, tele: r.tele, dv_rieng: r.dv_rieng}, lay, soNo, soTien, gioVN, ddTom, tuy: {coNgay: r.tu !== r.den}});
    const dong = k ? tat.filter(d => [d.ma, d.ten, d.tele, d.v1, d.v2, d.lt, d.dv, d.chot].some(v => khongDau(v).includes(k))) : tat;
    for (const d of dong) { d.loai = loai(d); const sp = d.goc?.sp || []; d.sp = sp.reduce((a, x) => a + x.tong, 0); d.spThu = sp.reduce((a, x) => a + x.thu, 0); d.spNo = sp.reduce((a, x) => a + x.no, 0); d.spN = sp.length; }
    return dong;
  };
  const veKh = () => {
    if (!dsKh) return;
    const r = dsKh, nhieu = r.tu !== r.den;
    const k = khongDau(oTim.value.trim());
    const dong = dongCua(r, k);
    const spR = k ? [] : r.sp_rieng || [], spRT = spR.reduce((a, x) => a + x.tong, 0);
    const dem = f => dong.filter(d => d.loai === f).length, cong = (ds, f) => ds.reduce((a, d) => a + (d[f] || 0), 0);
    const den = dong.filter(d => d.coDen).length, chot = dem('chot'), coc = dem('coc'), fail = dem('fail');
    // theo dịch vụ
    const theoDv = Object.values(dong.reduce((a, d) => { const t = d.dv || '(chưa ghi)', o = a[t] ||= {dv: t, n: 0, den: 0, chot: 0, coc: 0, fail: 0, bill: 0, sp: 0, thu: 0, no: 0};
      o.n++; if (d.coDen) o.den++; if (d.loai === 'chot') o.chot++; if (d.loai === 'coc') o.coc++; if (d.loai === 'fail') o.fail++; o.bill += d.bill || 0; o.sp += d.sp; o.thu += (d.thu || 0) + d.spThu; o.no += (d.no || 0) + d.spNo; return a; }, {})).sort((a, b) => b.bill + b.sp - a.bill - a.sp);
    if (spR.length) theoDv.push({dv: 'Sản phẩm bán lẻ (không gắn khách bàn giao)', n: 0, den: 0, chot: 0, coc: 0, fail: 0, bill: 0, sp: spRT, thu: spR.reduce((a, x) => a + x.thu, 0), no: spR.reduce((a, x) => a + x.no, 0)});
    const tongDv = theoDv.reduce((a, o) => { for (const f of ['n', 'den', 'chot', 'coc', 'fail', 'bill', 'sp', 'thu', 'no']) a[f] += o[f]; return a; }, {dv: 'Tổng', n: 0, den: 0, chot: 0, coc: 0, fail: 0, bill: 0, sp: 0, thu: 0, no: 0});
    const hien = [...dong].sort((a, b) => String(a.ngay).localeCompare(String(b.ngay)) || (b.coDen - a.coDen) || String(a.den || a.hen).localeCompare(String(b.den || b.hen)));
    kqKh.replaceChildren(
      h('div', {class: 'the'},
        h('div', {class: 'm', style: 'margin-bottom:6px', text: `${nhieu ? `Từ ${ngayDep(r.tu)} đến ${ngayDep(r.den)}` : `Ngày ${ngayDep(r.tu)}`}${k ? ` · tìm "${oTim.value.trim()}"` : ''}`}),
        h('div', {class: 'ceo-tong'},
          oTong('Tổng khách', tien(dong.length), `${tien(den)} đã đến`), oTong('Chốt làm', tien(chot), den ? phanTram(chot / den) + ' khách đến' : ''),
          oTong('Cọc', tien(coc), den ? phanTram(coc / den) + ' khách đến' : ''), oTong('Không chốt', tien(fail), den ? phanTram(fail / den) + ' khách đến' : ''),
          dem('hen') ? oTong('Hẹn lại', tien(dem('hen'))) : null, oTong('Tái khám', tien(dong.filter(d => d.tk).length), `${tien(dong.length - dong.filter(d => d.tk).length)} khách mới`), oTong('Chưa có kết quả', tien(dem('cho')), 'đã đến, tư vấn chưa gửi'), oTong('Chưa đến', tien(dem('chua'))),
          oTong('Tổng doanh thu', tienGon(tongDv.bill + tongDv.sp), `đã thu ${tienGon(tongDv.thu)}`), oTong('Doanh thu dịch vụ', tienGon(tongDv.bill)),
          oTong('Doanh thu sản phẩm', tienGon(tongDv.sp), `${tien(cong(dong, 'spN') + spR.length)} phiếu bán sản phẩm`), oTong('Còn nợ', tienGon(tongDv.no)))),
      theoDv.length ? h('div', {class: 'the'}, h('h2', {text: 'Doanh thu theo dịch vụ'}),
        bang(h, [['Dịch vụ', x => x.dv], ['Khách', x => tien(x.n), 1], ['Đến', x => tien(x.den), 1], ['Chốt', x => tien(x.chot), 1], ['Cọc', x => tien(x.coc), 1], ['Fail', x => tien(x.fail), 1],
          ['DT dịch vụ', x => tienGon(x.bill), 1], ['DT sản phẩm', x => x.sp ? tienGon(x.sp) : '', 1], ['Tổng DT', x => tienGon(x.bill + x.sp), 1], ['Đã thu', x => tienGon(x.thu), 1], ['Còn nợ', x => x.no ? tienGon(x.no) : '', 1]], theoDv, tongDv),
        h('p', {class: 'm', text: 'Doanh thu sản phẩm lấy theo phiếu "bán sản phẩm" của điều dưỡng (trừ phiếu không chốt).'})) : null,
      h('div', {class: 'the'}, h('h2', {text: `Danh sách khách (${hien.length})`}), h('p', {class: 'm', style: 'margin:0 0 6px', text: 'Bấm vào khách để xem chi tiết.'}),
        hien.length ? hien.map(d => h('details', {class: 'ceo-kh'},
          h('summary', {},
            h('span', {class: 'ceo-ma', text: `${nhieu ? ngayDep(d.ngay).slice(0, 5) + ' · ' : ''}${d.ma}`}),
            h('span', {class: 'ceo-ten'}, h('b', {text: d.ten || '-'}), d.tk ? h('span', {class: 'ceo-tk', text: 'Tái khám'}) : null, h('small', {class: 'm', text: ` ${d.dv || ''}${d.tele ? ' · ' + d.tele : ''}`})),
            h('span', {class: 'dg ' + NHAN[d.loai][1], text: NHAN[d.loai][0]}),
            h('span', {class: 'ceo-tien', text: d.bill + d.sp ? tienGon(d.bill + d.sp) : ''}),
            hanhTrinh(d)),
          chiTiet(d)))
          : h('p', {class: 'm', text: 'Không có khách nào.'})));
  };
  const napKh = async () => {
    let tu = oTu.value || hom, den = oDen.value || tu;
    if (den < tu) [tu, den] = [den, tu];
    if (Date.parse(den) - Date.parse(tu) > 30 * 864e5) return kqKh.replaceChildren(loi('Xem tối đa 31 ngày một lần. Chọn theo tháng hoặc thu hẹp khoảng ngày.'));
    kqKh.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try { dsKh = await taiKhach(tu, den); } catch (e) { return kqKh.replaceChildren(loi(e.message)); }
    veKh();
  };
  const datKhoang = (tu, den) => { oTu.value = tu; oDen.value = den > mai ? mai : den; napKh(); };
  oThang.onchange = () => { if (oThang.value) datKhoang(oThang.value + '-01', cuoiThang(oThang.value)); };
  oTu.onchange = oDen.onchange = napKh;
  let hen = 0; oTim.oninput = () => { clearTimeout(hen); hen = setTimeout(veKh, 250); };
  const nut = (t, fn) => h('button', {type: 'button', class: 'btn phu', style: 'padding:4px 10px;font-size:13px', text: t, onclick: fn});
  const thTruoc = () => { const d = congN(hom.slice(0, 7) + '-01', -1); return [d.slice(0, 7) + '-01', d]; };
  $kh.append(h('div', {class: 'the'},
    h('div', {class: 'row', style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:end'},
      h('label', {class: 'o'}, 'Từ ngày ', oTu), h('label', {class: 'o'}, 'Đến ngày ', oDen), h('label', {class: 'o'}, 'Hoặc cả tháng ', oThang)),
    h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px'},
      nut('Hôm nay', () => datKhoang(hom, hom)), nut('Ngày mai', () => datKhoang(mai, mai)), nut('Hôm qua', () => datKhoang(congN(hom, -1), congN(hom, -1))), nut('7 ngày', () => datKhoang(congN(hom, -6), hom)),
      nut('Tháng này', () => datKhoang(hom.slice(0, 7) + '-01', hom)), nut('Tháng trước', () => datKhoang(...thTruoc())), nut('↻ Tải lại', () => { nho.clear(); napKh(); })),
    oTim), kqKh);

  // ---------- Tab Báo cáo ----------
  const oThBc = h('input', {type: 'month', value: hom.slice(0, 7), max: hom.slice(0, 7)});
  const kqBc = h('div', {});
  let cheDo = 'dv'; // 'dv' = doanh thu dịch vụ theo kế toán, 'tat' = tất cả khoản (+ sản phẩm)
  const dg = t => t ? h('span', {class: 'dg ' + (MAU_DG[t] || 'dg-xam'), text: t}) : '';
  const tyLe = (a, b) => b ? a / b : null;
  const napBc = async () => {
    kqBc.replaceChildren(h('p', {class: 'm', text: 'Đang tính...'}));
    let r;
    try { r = await api('GET', '/ceo/bao-cao?thang=' + oThBc.value + (cheDo === 'tat' ? '&sp=1' : '')); } catch (e) { return kqBc.replaceChildren(loi(e.message)); }
    const k = Object.fromEntries(r.kpi.map(x => [x.ten.split(' (')[0], x])), dt = k['Doanh thu'], sdt = k['SĐT'], kh = k['Khách đến'], cp = k['CP QC'], bill = k['Đầu bill TB'];
    const hs = r.cai_dat?.he_so || 1;
    const soDem = x => x.ten.startsWith('SĐT') || x.ten.startsWith('Khách');
    const gt = (x, v) => v === null || v === undefined ? '' : soDem(x) ? tien(v) : tienGon(v);
    const ngay = r.ngay_ds.map(n => ({...n, cp: n.chi_phi * hs}));
    const tat = !!r.co_sp, spT = r.sp?.tong || 0, dtDv = tat ? dt.dat - spT : dt.dat, dtTat = dtDv + spT;
    const dtN = x => x.doanh_thu + (tat ? x.sp || 0 : 0);
    kqBc.replaceChildren(
      h('div', {class: 'the'},
        tat ? h('p', {class: 'ceo-canh', text: 'Đang tính theo TẤT CẢ KHOẢN: doanh thu = phiếu thu kế toán (dịch vụ, phí khám, cọc...) + sản phẩm điều dưỡng bán. KPI, CP / DT, đầu bill, từng team và từng tele đều tính trên tổng này.'}) : null,
        h('p', {class: 'm', text: `Tháng ${r.thang.slice(5)}/${r.thang.slice(0, 4)}, số tính đến ${ngayDep(r.den)} (${r.ngay_qua}/${r.so_ngay} ngày${r.con_ngay ? `, còn ${r.con_ngay} ngày` : ''}). Chi phí ads = tiền Meta x hệ số ${hs}.`}),
        r.nguon_tt?.crm?.loi ? loi('Số SĐT từ CRM đang chưa cập nhật được, có thể thiếu vài ngày gần nhất.') : null,
        r.nguon_tt?.meta?.loi ? loi('Chi phí ads từ Meta đang chưa cập nhật được, có thể thiếu vài ngày gần nhất.') : null,
        h('div', {class: 'tot'},
          oSo(h, 'Tổng doanh thu', tienGon(dtTat), tat && dt.muc ? `tất cả khoản · ${phanTram(dt.p)} mục tiêu · luỹ kế ${phanTram(dt.p_luy_ke)}` : 'dịch vụ + sản phẩm'),
          oSo(h, 'Doanh thu dịch vụ', tienGon(dtDv), !tat && dt.muc ? `${phanTram(dt.p)} mục tiêu · luỹ kế ${phanTram(dt.p_luy_ke)}` : 'theo phiếu thu kế toán'),
          oSo(h, 'Doanh thu sản phẩm', tienGon(r.sp?.tong || 0), `${tien(r.sp?.phieu || 0)} phiếu điều dưỡng bán`),
          oSo(h, 'Chi phí ads', tienGon(cp.dat), `CP / DT dịch vụ ${phanTram(tyLe(cp.dat, dtDv))} · CP / tổng DT ${phanTram(tyLe(cp.dat, dtTat))}`),
          oSo(h, 'SĐT nhận', tien(sdt.dat), `giá SĐT ${tienGon(tyLe(cp.dat, sdt.dat))}`),
          oSo(h, 'Khách đến', tien(kh.dat), `chuyển đổi ${phanTram(tyLe(kh.dat, sdt.dat))}`),
          oSo(h, 'Đầu bill TB', tienGon(bill?.dat), bill?.muc ? `mục tiêu ${tienGon(bill.muc)}` : ''))),
      h('div', {class: 'the'}, h('h2', {text: 'KPI công ty - trừ dần'}),
        bang(h, [['Chỉ tiêu', x => x.ten], ['Mục tiêu', x => x.muc ? gt(x, x.muc) : '-', 1], ['Đã đạt', x => gt(x, x.dat), 1], ['Còn lại', x => x.con === null ? '-' : gt(x, x.con), 1],
          ['% hoàn thành', x => h('span', {class: 'dg ' + mauP(x.p_luy_ke ?? x.p, x.nguoc), text: phanTram(x.p)}), 1], ['Cần mỗi ngày còn lại', x => gt(x, x.can_ngay), 1],
          ['% so luỹ kế', x => x.p_luy_ke === null ? '' : h('span', {class: 'dg ' + mauP(x.p_luy_ke, x.nguoc), text: phanTram(x.p_luy_ke)}), 1]], r.kpi)),
      h('div', {class: 'the'}, h('h2', {text: 'Theo ngày'}),
        bang(h, [['Ngày', x => ngayDep(x.ngay)], ['Chi phí ads', x => tienGon(x.cp), 1], ['Mess', x => tien(x.mess), 1], ['SĐT', x => tien(x.sdt), 1], ['Giá SĐT', x => x.sdt ? tienGon(x.cp / x.sdt) : '-', 1],
          ['Lịch hẹn', x => tien(x.lich_hen), 1], ['Khách đến', x => tien(x.khach_den), 1], ['DT dịch vụ', x => tienGon(x.doanh_thu), 1], ['DT sản phẩm', x => x.sp ? tienGon(x.sp) : '', 1], ['Tổng DT', x => tienGon(x.doanh_thu + (x.sp || 0)), 1],
          ['CP / DT', x => dtN(x) ? h('span', {class: 'dg ' + mauP(x.cp / dtN(x) / (r.cai_dat?.cp_dat || 0.3), true), text: phanTram(x.cp / dtN(x))}) : '-', 1]],
          [...ngay].reverse(), ngay.reduce((a, x) => { for (const f of ['cp', 'mess', 'sdt', 'lich_hen', 'khach_den', 'doanh_thu', 'sp']) a[f] += x[f] || 0; return a; }, {ngay: 'Tổng', cp: 0, mess: 0, sdt: 0, lich_hen: 0, khach_den: 0, doanh_thu: 0, sp: 0})),
        h('p', {class: 'm', text: 'Doanh thu dịch vụ và khách đến theo phiếu thu trong app, doanh thu sản phẩm theo phiếu bán sản phẩm của điều dưỡng, SĐT theo CRM, chi phí theo tài khoản Meta. ' + (tat ? 'CP / DT tính trên tổng tất cả khoản.' : 'CP / DT tính trên doanh thu dịch vụ.')})),
      r.sp?.theo_dd?.length ? h('div', {class: 'the'}, h('h2', {text: 'Sản phẩm - điều dưỡng bán'}),
        bang(h, [['Điều dưỡng', x => x.ten], ['Số phiếu', x => tien(x.phieu), 1], ['Doanh thu', x => tienGon(x.tong), 1], ['Đã thu', x => tienGon(x.thu), 1], ['Còn nợ', x => x.no ? tienGon(x.no) : '', 1]],
          r.sp.theo_dd, {ten: 'Tổng', phieu: r.sp.phieu, tong: r.sp.tong, thu: r.sp.thu, no: r.sp.no}),
        r.sp.chua_dong_bo ? loi(`${r.sp.chua_dong_bo} phiếu bán sản phẩm chưa đồng bộ số tiền, chưa tính vào tổng.`) : null) : null,
      r.dv ? h('div', {class: 'the'}, h('h2', {text: 'Theo dịch vụ'}),
        bang(h, [['Dịch vụ', x => x.dv], ['Chi phí ads', x => tienGon(x.cp), 1], ['SĐT', x => tien(x.sdt), 1], ['Giá SĐT', x => tienGon(x.gia), 1], ['Khách đến', x => tien(x.khach), 1],
          ['Chuyển đổi', x => phanTram(x.cd), 1], ['Doanh thu', x => tienGon(x.dt), 1], ['CP / DT', x => phanTram(x.cp_dt), 1], ['Đánh giá', x => dg(x.dg)]], r.dv)) : null,
      r.teams?.length ? h('div', {class: 'the'}, h('h2', {text: 'Phòng telesale - theo team'}),
        bang(h, [['Team', x => x.team], ['Số người', x => tien(x.so_nguoi), 1], ['SĐT', x => tien(x.sdt), 1], ['Khách đến', x => tien(x.khach), 1], ['Chuyển đổi', x => phanTram(x.cd), 1],
          ['Doanh thu', x => tienGon(x.dt), 1], ['KPI DS', x => x.kpi_ds ? tienGon(x.kpi_ds) : '-', 1], ['% KPI luỹ kế', x => x.p_dt === null ? '-' : h('span', {class: 'dg ' + mauP(x.p_dt), text: phanTram(x.p_dt)}), 1],
          ['CP / DT', x => phanTram(x.cp_dt), 1], ['Đánh giá', x => dg(x.dg)]], r.teams)) : null,
      h('div', {class: 'the'}, h('h2', {text: 'Từng telesale'}),
        bang(h, [['Telesale', x => x.ten], ['Team', x => x.team], ['Dịch vụ', x => x.dv], ['SĐT nhận', x => tien(x.sdt), 1], ['Khách đến', x => tien(x.khach), 1], ['Chuyển đổi', x => phanTram(x.cd), 1],
          ['Doanh thu', x => tienGon(x.dt), 1], ['KPI DS', x => x.kpi_ds ? tienGon(x.kpi_ds) : '-', 1], ['% KPI luỹ kế', x => x.p_dt === null ? '-' : h('span', {class: 'dg ' + mauP(x.p_dt), text: phanTram(x.p_dt)}), 1],
          ['CP phân bổ', x => tienGon(x.cp), 1], ['CP / DT', x => phanTram(x.cp_dt), 1], ['Đánh giá DT', x => dg(x.dg_dt)], ['Đánh giá chuyển đổi', x => dg(x.dg_cd)], ['Đánh giá CP', x => dg(x.dg_cp)]], r.tele),
        h('p', {class: 'm', text: 'SĐT nhận theo CRM; khách đến và doanh thu theo phiếu thu trong app (mỗi khách tính 1 lần)' + (tat ? ', cộng sản phẩm điều dưỡng bán cho khách tele đó bàn giao' : '') + '; CP phân bổ = SĐT nhận x giá SĐT của dịch vụ.'})),
      $tv);
    veTv(r.tu, r.den);
  };
  // phòng tư vấn: tính trên phiếu tư vấn trong tháng (giải mã trên máy)
  const $tv = h('div', {class: 'the'});
  const laChot = kq => /chot lam|coc/.test(khongDau(kq)), laFail = kq => /khong chot/.test(khongDau(kq));
  const tvTinh = r => {
    // phiếu tư vấn gửi riêng trùng khách tele cùng ngày, cùng người, cùng vòng = gửi lại, không đếm 2 lần (như form lead tư vấn)
    const khoa = (ngay, ma, vong, ai) => [ngay, String(ma || '').toUpperCase().trim(), vong, ai].join('|');
    const daCo = new Set(r.tele.flatMap(t => [[t.dv, 1], [t.dv2, 2]].filter(([d]) => d?.nd).map(([d, v]) => khoa(t.ngay, t.nd?.ma_kh, v, d.nguoi))));
    const tv = {};
    for (const x of [...r.tele.flatMap(t => [t.dv, t.dv2]), ...r.dv_rieng.filter(x => !daCo.has(khoa(x.ngay, x.nd?.ma_kh, x.vong === 2 ? 2 : 1, x.nguoi)))]) if (x?.nd) {
      const o = tv[x.nguoi] ||= {ten: x.nguoi, luot: 0, chot: 0, fail: 0, bill: 0, thu: 0, no: 0};
      const kq = lay(x.nd, 'ket qua'), t = soNo(x);
      o.luot++; if (laChot(kq)) o.chot++; else if (laFail(kq)) o.fail++;
      o.thu += t.tt; o.no += t.no;
      // chia doanh số (chủ 30/12): bill chia cho tư vấn hỗ trợ theo số tiền đã ghi, người giữ form còn phần lại
      for (const [ai, b] of chiaDs(x.nguoi, chiaCua(x.nd), t.tong)) (tv[ai] ||= {ten: ai, luot: 0, chot: 0, fail: 0, bill: 0, thu: 0, no: 0}).bill += b;
    }
    const ds = Object.values(tv).sort((a, b) => b.bill - a.bill);
    const tong = ds.reduce((a, x) => { for (const f of ['luot', 'chot', 'fail', 'bill', 'thu', 'no']) a[f] += x[f]; return a; }, {ten: 'Tổng', luot: 0, chot: 0, fail: 0, bill: 0, thu: 0, no: 0});
    return {ds, tong};
  };
  const veTv = async (tu, den) => {
    $tv.replaceChildren(h('h2', {text: 'Phòng tư vấn - từng nhân sự'}), h('p', {class: 'm', text: 'Đang tải và giải mã phiếu tư vấn...'}));
    let r; try { r = await taiKhach(tu, den); } catch (e) { return $tv.replaceChildren(h('h2', {text: 'Phòng tư vấn - từng nhân sự'}), loi(e.message)); }
    const {ds, tong} = tvTinh(r);
    $tv.replaceChildren(h('h2', {text: 'Phòng tư vấn - từng nhân sự'}),
      ds.length ? bang(h, [['Tư vấn', x => x.ten], ['Lượt tư vấn', x => tien(x.luot), 1], ['Chốt (làm + cọc)', x => tien(x.chot), 1], ['Không chốt', x => tien(x.fail), 1],
        ['Tỉ lệ chốt', x => phanTram(tyLe(x.chot, x.luot)), 1], ['Tổng bill', x => tienGon(x.bill), 1], ['Bill TB / lượt chốt', x => x.chot ? tienGon(x.bill / x.chot) : '-', 1],
        ['Đã thu', x => tienGon(x.thu), 1], ['Còn nợ', x => x.no ? tienGon(x.no) : '', 1]], ds, tong) : h('p', {class: 'm', text: 'Chưa có phiếu tư vấn trong tháng này.'}),
      h('p', {class: 'm', text: `Tính trên phiếu tư vấn (vòng 1, vòng 2) của khách gửi từ ${ngayDep(r.tu)} đến ${ngayDep(r.den)}. Tổng bill không gồm bill sản phẩm điều dưỡng.`}));
  };
  oThBc.onchange = napBc;
  const nutCd = [['dv', 'Doanh thu dịch vụ'], ['tat', 'Tất cả khoản (+ sản phẩm)']].map(([v, ten]) => {
    const b = h('button', {type: 'button', class: 'btn phu ceo-cd' + (v === cheDo ? ' chon' : ''), text: ten});
    b.onclick = () => { cheDo = v; nutCd.forEach((x, i) => x.classList.toggle('chon', i === (v === 'dv' ? 0 : 1))); napBc(); };
    return b;
  });
  $bc.append(h('div', {class: 'the dau'}, h('h1', {text: 'Báo cáo công ty'}), h('label', {class: 'm', text: 'Tháng '}, oThBc),
    h('div', {class: 'm'}, 'Cách tính doanh thu: ', ...nutCd)), kqBc);

  // ---------- Khung + tab ----------
  const $ai = h('div', {hidden: true});
  $.replaceChildren(h('div', {class: 'the dau'}, h('h1', {text: 'CEO'}), h('div', {class: 'm', text: dl.nguoi || dl.ten})), $kh, $bc, $cv, $ai);
  $.hidden = false;
  const daMo = new Set();
  const TAB = [['kh', 'Khách hàng', 'Theo ngày, theo tháng', $kh, napKh], ['bc', 'Báo cáo', 'Doanh thu, ads, nhân sự', $bc, napBc],
    ['cv', 'Giao việc', 'Toàn công ty, hạn chót', $cv, () => import('./bg-cv.js').then(m => m.moCongViec({el: $cv, h, api, dl: {...dl, soat: SOAT}})).catch(e => $cv.replaceChildren(loi(e.message)))],
    // chủ 29/12: CEO hỏi tự do bằng AI (Gemini), máy CEO tự tra + giải mã, gửi kết quả đã che SĐT
    ['ai', 'Hỏi AI', 'Hỏi tự do về khách, số liệu', $ai, () => import('./bg-ceo-ai.js').then(m => m.moHoiAi({el: $ai, h, api, hom, SOAT, taiKhach, dongCua, tvTinh, NHAN, lay, gioVN, ddTom})).catch(e => $ai.replaceChildren(loi(e.message)))]];
  const mo = t => {
    for (const [k, , , el] of TAB) el.hidden = k !== t;
    for (const b of thanhTab.children) { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    const x = TAB.find(y => y[0] === t);
    if (t === 'cv' || !daMo.has(t)) { daMo.add(t); x[4](); }
  };
  thanhTab.replaceChildren(...TAB.map(([t, ten, phu]) => h('button', {type: 'button', role: 'tab', 'data-t': t, onclick: () => mo(t)}, h('span', {class: 'tx'}, h('b', {text: ten}), h('small', {text: phu})))));
  thanhTab.hidden = false;
  mo(new URLSearchParams(location.search).has('cv') ? 'cv' : 'kh');
}
