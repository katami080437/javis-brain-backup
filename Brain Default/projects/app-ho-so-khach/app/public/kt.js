// Màn kế toán (Đối chiếu doanh thu, Công nợ) dùng chung cho tài khoản kế toán trong app và form kế toán qua link.
// U: {h, card, loi, nutGui, truong, nhap, chuanMa, khongDauVN, gioPhut, get, post, giai, moBill, kid, doiKhoa}
// Kế toán không xuất Excel/CSV (chủ yêu cầu): chỉ xem, đối chiếu Khớp / Lệch.
import {tienPhieu} from './tien-phieu.js';
// ô 'Trừ tiền cọc - khám', 'Trừ tiền xe' là khoản trừ, không phải Tiền cọc / Tiền dịch vụ: chỉ khớp khi tìm đúng chữ 'tru ...' (sửa 29/12, KH15779)
const khopO = (ten, t) => ten.includes(t) && (t.startsWith('tru') || !/^\s*tru /.test(ten));
export function taoKeToan(U) {
  const {h, card, loi, nutGui, truong, nhap, chuanMa, khongDauVN, gioPhut} = U;
  function manCongNo() {
    const kq = h('div', {});
    const giai = U.giai;
    const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khopO(khongDauVN(n), x))?.[1]; if (v) return String(v); } return ''; };
    const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
    const ngayD = d => d ? d.split('-').reverse().join('/') : '';
    const homNayVN = new Date(Date.now() + 10 * 60e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
    const tenLoai = x => x.buoc === 'dv' ? (x.vong === 2 ? 'Vòng 2' : 'Tư vấn vòng 1') : x.muc === 'san_pham' ? 'ĐD bán sản phẩm' : 'Điều dưỡng';
    const oTim = h('input', {type: 'search', placeholder: 'Tìm mã KH, tên khách, người thu...'});
    let loc = 'all', ds = [];
    const chip = h('div', {class: 'kho-nav'});
    const ve = () => {
      const q = khongDauVN(oTim.value.trim());
      const hien = ds.filter(d => (loc === 'all' || d.tt === loc || (loc === 'qua' && d.qua)) && (!q || khongDauVN(`${d.ma} ${d.ten} ${d.cccd || ''} ${d.nguoi} ${d.tele}`).includes(q)));
      const dem = k => ds.filter(d => k === 'all' || d.tt === k || (k === 'qua' && d.qua)).length;
      chip.replaceChildren(...[['all', 'Tất cả'], ['no', 'Còn nợ'], ['qua', 'Quá hẹn thu'], ['bill', 'Chưa có bill']].map(([k, t]) => h('button', {type: 'button', class: 'btn small ' + (k === loc ? '' : 'sec'), text: `${t} (${dem(k)})`, onclick: () => { loc = k; ve(); }})));
      const tong = hien.reduce((a, d) => a + d.no, 0);
      kq.replaceChildren(
        h('div', {class: 'tot'}, h('div', {}, h('span', {class: 'muted', text: 'Số khoản'}), h('b', {text: String(hien.length)})), h('div', {}, h('span', {class: 'muted', text: 'Tổng còn phải thu'}), h('b', {text: vnd(tong) + ' đ'}))),
        hien.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
          h('thead', {}, h('tr', {}, ['Mã KH', 'Tên khách', 'Tên trên CCCD', 'Ngày phiếu', 'Khoản', 'Người thu', 'Tele', 'Tổng tiền', 'Đã thu', 'Cọc', 'Còn phải thu', 'Hẹn thu', 'Trạng thái'].map(t => h('th', {text: t})))),
          h('tbody', {}, hien.map(d => h('tr', {}, h('td', {text: d.ma}), h('td', {text: d.ten || '-'}), h('td', {text: d.cccd || '-'}), h('td', {text: ngayD(d.x.ngay)}), h('td', {text: d.loai}), h('td', {text: d.nguoi}), h('td', {text: d.tele || ''}),
            h('td', {class: 'so', text: vnd(d.tong)}), h('td', {class: 'so', text: d.daThu ? vnd(d.daThu) : '-'}), h('td', {class: 'so', text: d.coc ? vnd(d.coc) : '-'}), h('td', {class: 'so err', text: vnd(d.no)}),
            h('td', {class: d.qua ? 'err' : '', text: d.hen ? ngayD(d.hen) + (d.qua ? ' (quá hẹn)' : '') : '-'}), h('td', {text: d.tt === 'no' ? 'Còn nợ' : 'Đã ghi tiền, chưa có bill'}))),
            h('tr', {style: 'font-weight:700'}, h('td', {colspan: 9, text: `Tổng (${hien.length} khoản)`}), h('td', {class: 'so err', text: vnd(tong)}), h('td', {}), h('td', {}))))) : h('p', {class: 'muted', text: 'Không có khoản nào.'}));
    };
    oTim.addEventListener('input', ve);
    const tai = async () => {
      kq.replaceChildren(h('p', {class: 'muted', text: 'Đang tải và giải mã...'}));
      const r = await U.get('/cong-no');
      if (r.kid && r.kid !== U.kid) return kq.replaceChildren(loi('Chủ đã đổi khoá bàn giao. ' + U.doiKhoa));
      ds = [];
      for (const x of r.ds) {
        const nd = await giai(x.env_k), thu = await giai(x.da_thu_k), g = await giai(x.cha_env);
        const cccd = lay1(await giai(x.lt_env), 'ho ten');
        const tong = soT(lay1(nd, 'tong tien')), daThu = soT(lay1(nd, 'da thu')), coc = soT(lay1(nd, 'tien coc'));
        const no = x.con_no ? (soT(lay1(thu || nd, 'con no')) || Math.max(0, tong - daThu - coc)) : x.co_bill ? Math.max(0, tong - daThu - coc) : tong;
        const hen = x.hen_thu || lay1(nd, 'hen ngay thu', 'hen thu');
        ds.push({x, ma: chuanMa(nd?.ma_kh || g?.ma_kh || '?'), ten: lay1(g, 'ho ten', 'ten khach') || lay1(nd, 'ho ten', 'ten khach'), cccd, loai: tenLoai(x), nguoi: x.nguoi, tele: x.cha_buoc === 'tele' ? x.cha_nguoi : '',
          tong, daThu, coc, no, hen, tt: x.con_no ? 'no' : 'bill', qua: !!hen && /^\d{4}-\d{2}-\d{2}$/.test(hen) && hen < homNayVN});
      }
      ve();
    };
    setTimeout(() => tai().catch(e => kq.replaceChildren(loi(e.message))), 0);
    return [card(h('h2', {text: 'Danh sách công nợ'}), h('p', {class: 'sub', text: 'Khách tư vấn hoặc điều dưỡng ghi là thu sau / còn nợ mà chưa xác nhận thu đủ (1 năm gần nhất). Thu xong có bill thì khách tự rời danh sách. Số do nhân sự nhập ở form bàn giao.'}),
      chip, oTim, kq)];
  }
  // ---------- Kế toán: đối chiếu doanh thu bàn giao theo ngày (không nhập, không tính tay) ----------
  function manDoiChieu() {
    let ngay = new Date(Date.now() + 10 * 60e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
    const kq = h('div', {});
    const giai = U.giai;
    const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khopO(khongDauVN(n), x))?.[1]; if (v) return String(v); } return ''; };
    const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
    const ngayD = d => d ? d.split('-').reverse().join('/') : '';
    // khách CTV: mã CTV + số hoặc KH + chữ + số (KHTR2115)
    const laKhCtv = m => /^(CTV\d|KH[A-Z])/.test(String(m || ''));
    // đúng ô "Tiền dịch vụ (đồng)" của tư vấn, không lấy nhầm "Tổng tiền dịch vụ"
    const tienDvThuan = nd => { const v = (nd?.truong || []).find(([n]) => khongDauVN(n).trim().startsWith('tien dich vu'))?.[1]; return soT(v); };
    const TEN_LOAI = {le_tan: 'Phí lễ tân', dv1: 'Tư vấn vòng 1', dv2: 'Vòng 2', upsale: 'ĐD bán dịch vụ', san_pham: 'ĐD bán sản phẩm'};
    const tai = async () => {
      kq.replaceChildren(card('Đang tải và giải mã...'));
      const dl = await U.get('/ngay?ngay=' + ngay);
      if (dl.kid && dl.kid !== U.kid) return kq.replaceChildren(card(loi('Chủ đã đổi khoá bàn giao. ' + U.doiKhoa)));
      for (const x of [...dl.ds, ...dl.thu_no]) { x.nd = await giai(x.env_k); x.thu = await giai(x.da_thu_k); x.cccd = lay1(await giai(x.lt_env), 'ho ten'); if (x.goc_env) x.gocNd = await giai(x.goc_env); }
      for (const x of dl.hoan) { x.nd = await giai(x.env_k); x.chi = await giai(x.chi_k); }
      const goc = new Map(dl.ds.filter(x => x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id)).map(x => [x.id, x]));
      // mỗi dòng = 1 phiếu có tiền
      const dong = [];
      for (const x of dl.ds) {
        const g = (x.cha_id && goc.get(x.cha_id)) || (x.goc_buoc ? {buoc: x.goc_buoc, nguoi: x.goc_nguoi, nd: x.gocNd} : (x.buoc === 'le_tan' ? x : null));
        const loai = x.buoc === 'le_tan' ? 'le_tan' : x.buoc === 'dv' ? (x.vong === 2 ? 'dv2' : 'dv1') : x.buoc === 'dd' && (x.muc === 'upsale' || x.muc === 'san_pham') ? x.muc : null;
        if (!loai) continue;
        const nd = x.nd, ma = chuanMa(nd?.ma_kh || g?.nd?.ma_kh || '?'), ten = lay1(g?.nd, 'ho ten', 'ten khach') || lay1(nd, 'ho ten', 'ten khach');
        let tong, daThu, coc = 0, ht, no = 0, hen = '', dvTen = '', xn = 0, pp = 0, dvThuan = 0;
        if (loai === 'le_tan') { tong = x.co_bill ? soT(lay1(nd, 'so tien thu')) : 0; if (!tong) continue; daThu = tong; ht = lay1(nd, 'hinh thuc'); dvTen = lay1(nd, 'loai phi') || 'Phí'; }
        else {
          xn = soT(lay1(nd, 'tien xet nghiem')); pp = soT(lay1(nd, 'phu phi')); dvThuan = loai === 'dv1' || loai === 'dv2' ? tienDvThuan(nd) : 0; tong = soT(lay1(nd, 'tong tien')); daThu = soT(lay1(nd, 'da thu')); coc = soT(lay1(nd, 'tien coc')); ht = lay1(nd, 'hinh thuc');
          no = x.da_thu_luc ? 0 : x.con_no ? soT(lay1(x.thu || nd, 'con no')) : x.thu_sau && !x.co_bill ? tong : Math.max(0, tong - daThu - coc);
          hen = x.da_thu_luc ? '' : x.hen_thu || lay1(nd, 'hen ngay thu', 'hen thu'); dvTen = lay1(nd, 'dich vu chot', 'dich vu ban', 'dich vu', 'san pham');
          if (!tong && !daThu && !coc) continue;
        }
        dong.push({x, loai, ma, ten, cccd: x.cccd, tele: g?.buoc === 'tele' ? g.nguoi : '', le_tan: '', nguoi: x.nguoi, dv: dvTen, tong, daThu, coc, ht, no, hen, nd, xn, pp, dvThuan, ctv: laKhCtv(ma)});
      }
      // điền tên lễ tân / tư vấn của khách vào từng dòng
      const theoGoc = new Map(); for (const x of dl.ds) if (x.cha_id) theoGoc.set(x.cha_id, [...(theoGoc.get(x.cha_id) || []), x]);
      for (const d of dong) { const gid = d.x.cha_id || d.x.id, con = theoGoc.get(gid) || []; d.le_tan = (con.find(y => y.buoc === 'le_tan') || (d.x.buoc === 'le_tan' ? d.x : null))?.nguoi || d.x.goc_lt || ''; d.tu_van = con.filter(y => y.buoc === 'dv').map(y => y.nguoi).filter((v, i, a) => a.indexOf(v) === i).join(', ') || d.x.goc_tv || ''; }
      // tổng hợp
      const cong = (m, k, v) => { if (!k) k = '(không qua tele)'; m.set(k, (m.get(k) || 0) + v); };
      const dtTele = new Map(), dtTv = new Map(), dtDd = new Map(), dtCtv = new Map();
      let tongDv = 0, tongNo = 0, tongPhi = 0, tongSp = 0;
      for (const d of dong) {
        if (d.loai === 'le_tan') { tongPhi += d.tong; continue; }
        if (d.loai === 'san_pham') { tongSp += d.tong; cong(dtDd, d.nguoi, d.tong); tongNo += d.no; continue; }
        tongDv += d.tong; tongNo += d.no;
        if (d.ctv) { if (d.loai !== 'upsale') cong(dtCtv, d.tele, d.dvThuan); } else cong(dtTele, d.tele, d.tong);
        if (d.loai === 'upsale') cong(dtDd, d.nguoi, d.tong); else cong(dtTv, d.nguoi, d.tong);
      }
      const thuNo = dl.thu_no.map(x => ({x, ma: chuanMa(x.nd?.ma_kh || '?'), ten: lay1(x.nd, 'ho ten', 'ten khach'), cccd: x.cccd, ngay: x.ngay, nguoi: x.da_thu_nguoi, tien: soT(lay1(x.thu, 'so tien')), ht: lay1(x.thu, 'hinh thuc')}));
      const hoan = dl.hoan.map(x => ({x, ma: chuanMa(x.nd?.ma_kh || '?'), tt: x.trang_thai, tien: x.trang_thai === 'da_hoan' ? soT(lay1(x.chi, 'da hoan')) : soT(lay1(x.nd, 'so tien hoan', 'xin hoan'))}));
      const da = dong.filter(d => d.x.dc_tt).length, lech = dong.filter(d => d.x.dc_tt === 'lech').length;
      const bangTong = (tieuDe, m) => m.size ? h('div', {}, h('b', {text: tieuDe}), h('table', {class: 'bang-tong'}, h('tbody', {}, [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => h('tr', {}, h('td', {text: k || '(trống)'}), h('td', {class: 'so', text: vnd(v) + ' đ'})))))) : null;
      // xem bill
      const xemBill = async (d, vung) => {
        vung.replaceChildren(h('div', {class: 'muted', text: 'Đang mở bill...'}));
        const r = await U.get('/bill/' + d.x.id);
        if (!r.ds.length) return vung.replaceChildren(h('div', {class: 'muted', text: 'Không có ảnh bill cho kế toán (bill gửi trước khi có tài khoản kế toán chỉ chủ xem được).'}));
        const anh = [];
        for (const b of r.ds) try { const o = await U.moBill(b.env); if (!String(o.src || '').startsWith('data:image/')) { anh.push(h('a', {href: o.src, download: o.ten || 'bill', text: 'Tải ' + (o.ten || 'tệp')})); continue; } anh.push(h('a', {href: o.src, target: '_blank', title: 'Bấm để xem to'}, h('img', {src: o.src, alt: o.ten || 'bill', style: 'max-width:100%;max-height:320px;display:block;border:1px solid #e2e7ee;border-radius:8px'}))); } catch { anh.push(h('div', {class: 'err', text: 'Không mở được 1 ảnh'})); }
        vung.replaceChildren(h('div', {class: 'muted', text: `Bill (${anh.length} tệp), bấm ảnh để xem to:`}), h('div', {style: 'display:flex;flex-wrap:wrap;gap:8px;margin:6px 0'}, ...anh));
      };
      const oDc = d => {
        const v = h('div', {}), bill = h('div', {});
        const ghi = async (tt, ly_do) => { const r = await U.post('/doi-chieu', {id: d.x.id, tt, ly_do, bao: {ma: d.ma || '', ten: d.ten || ''}}); Object.assign(d.x, {dc_tt: r.tt, dc_ly_do: r.ly_do, dc_nguoi: r.nguoi, dc_luc: r.luc}); ve(); };
        const ve = () => v.replaceChildren(
          d.x.dc_tt ? h('div', {class: d.x.dc_tt === 'khop' ? 'muted' : 'err', text: `${d.x.dc_tt === 'khop' ? 'ĐÃ KHỚP' : 'LỆCH: ' + d.x.dc_ly_do} (${d.x.dc_nguoi} ${gioPhut(d.x.dc_luc)})`}) : null,
          h('div', {class: 'row'}, nutGui('Khớp', () => ghi('khop')), nutGui('Lệch', async () => { const ly = prompt('Lệch thế nào? (vd bill 4.500.000, phiếu ghi 5.000.000)', d.x.dc_ly_do || ''); if (ly) await ghi('lech', ly); }, true),
            d.x.dc_tt ? nutGui('Bỏ đánh dấu', () => ghi(''), true) : null, d.x.so_bill ? nutGui(`Xem bill (${d.x.so_bill})`, async () => { if (bill.childNodes.length) return bill.replaceChildren(); await xemBill(d, bill); }, true) : (d.x.co_bill ? null : h('span', {class: 'muted', text: ' chưa có bill'}))), bill);
        ve(); return v;
      };
      const oCccd = d => h('div', {}, h('span', {class: 'muted', text: 'Tên trên CCCD: '}), d.cccd ? h('b', {text: d.cccd}) : h('span', {class: 'err', text: 'chưa có (lễ tân chưa gửi phiếu)'}));
      const the1 = d => h('div', {class: 'ev ' + (d.x.dc_tt === 'khop' ? 'den' : d.x.dc_tt === 'lech' ? 'hen' : '')},
        h('b', {text: `${d.ma} · ${d.ten || '-'} · ${TEN_LOAI[d.loai]} · ${d.nguoi} ${gioPhut(d.x.luc)}`}),
        oCccd(d),
        h('div', {class: 'muted', text: [d.tele ? 'Tele ' + d.tele : 'Không qua tele', d.le_tan ? 'Lễ tân ' + d.le_tan : '', d.tu_van ? 'Tư vấn ' + d.tu_van : ''].filter(Boolean).join(' · ')}),
        d.dv ? h('div', {}, h('span', {class: 'muted', text: 'Dịch vụ: '}), d.dv) : null,
        h('div', {text: [`Tổng ${vnd(d.tong)}`, d.daThu ? `Đã thu ${vnd(d.daThu)}` : '', d.coc ? `Cọc ${vnd(d.coc)}` : '', d.ht ? d.ht : '', d.no ? `CÒN NỢ ${vnd(d.no)}${d.hen ? ' hẹn ' + ngayD(d.hen) : ''}` : (d.x.da_thu_luc && d.x.thu_sau ? `Đã thu đủ (${d.x.da_thu_nguoi} ${gioPhut(d.x.da_thu_luc)})` : '')].filter(Boolean).join(' · ')}),
        oDc(d));
      // bảng theo khách: mỗi dòng 1 mã KH, doanh thu bóc theo từng khoản (giống bảng kế toán)
      const theoKh = new Map();
      for (const d of dong) {
        const k = d.ma; let r = theoKh.get(k);
        if (!r) theoKh.set(k, r = {ma: d.ma, ten: d.ten, tele: d.tele, le_tan: d.le_tan, tu_van: d.tu_van, phi: 0, coc: 0, dv1: 0, dv2: 0, upsale: 0, san_pham: 0, daThu: 0, no: 0, xn: 0, pp: 0, ctvTinh: 0, ctv: d.ctv, dv: [], ng: {}, ht: []});
        if (!r.ten && d.ten) r.ten = d.ten; if (!r.cccd && d.cccd) r.cccd = d.cccd;
        if (d.loai === 'le_tan') r.phi += d.tong; else r[d.loai] += d.tong;
        r.coc += d.coc; r.daThu += d.daThu; r.no += d.no; r.xn += d.xn || 0; r.pp += d.pp || 0; if (d.ctv && d.loai !== 'upsale') r.ctvTinh += d.dvThuan || 0;
        const themNg = (k, v) => { if (v && d.nguoi && !(r.ng[k] ||= []).includes(d.nguoi)) r.ng[k].push(d.nguoi); };
        themNg(d.loai === 'le_tan' ? 'phi' : d.loai, d.tong); themNg('coc', d.coc); themNg('daThu', d.daThu); themNg('xn', d.xn); themNg('pp', d.pp);
        if (d.ht && !r.ht.includes(d.ht)) r.ht.push(d.ht);
        if (d.dv && d.loai !== 'le_tan') r.dv.push(d.dv);
      }
      const khs = [...theoKh.values()].map(r => ({...r, tong: r.phi + r.dv1 + r.dv2 + r.upsale + r.san_pham}));
      const COT_KH = [['Mã KH', r => r.ma], ['Tên khách', r => r.ten || ''], ['Tên trên CCCD', r => r.cccd || ''], ['Tele', r => r.tele || ''],
        ['Phí lễ tân', r => r.phi, 'phi'], ['Cọc', r => r.coc, 'coc'], ['Tư vấn vòng 1', r => r.dv1, 'dv1'], ['Vòng 2', r => r.dv2, 'dv2'], ['ĐD bán dịch vụ', r => r.upsale, 'upsale'], ['Sản phẩm', r => r.san_pham, 'san_pham'],
        ['Trong đó: xét nghiệm', r => r.xn, 'xn'], ['Trong đó: phụ phí', r => r.pp, 'pp'],
        ['Tổng doanh thu', r => r.tong, 1], ['Tính cho tele CTV', r => r.ctv ? r.ctvTinh : 0, 1], ['Đã thu', r => r.daThu, 'daThu'], ['Hình thức thu', r => r.ht.join(', ')], ['Còn nợ', r => r.no, 1]];
      const sum = f => khs.reduce((a, r) => a + (Number(f(r)) || 0), 0);
      const oSo = (v, dam, no, ng) => h('td', {class: 'so' + (no && v ? ' err' : ''), style: dam ? 'font-weight:700' : ''}, v ? vnd(v) : '-', v && ng?.length ? h('div', {class: 'ai-thu', text: ng.join(', ')}) : null);
      const bangKh = khs.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
        h('thead', {}, h('tr', {}, COT_KH.map(([t]) => h('th', {text: t, class: t === 'Dịch vụ' ? 'dv' : ''})))),
        h('tbody', {}, khs.map(r => h('tr', {}, COT_KH.map(([t, f, so]) => so ? oSo(f(r), t === 'Tổng doanh thu', t === 'Còn nợ', typeof so === 'string' ? r.ng[so] : null) : h('td', {text: f(r), class: t === 'Dịch vụ' ? 'dv' : ''})))),
          h('tr', {style: 'font-weight:700'}, COT_KH.map(([t, f, so], i) => so ? oSo(sum(f), true) : h('td', {text: i === 0 ? `Tổng (${khs.length} khách)` : ''})))))) : h('p', {class: 'muted', text: 'Chưa có khách có tiền trong ngày.'});
      kq.replaceChildren(
        card(h('h2', {text: `Ngày ${ngayD(ngay)}: ${dong.length} khoản thu · đã đối chiếu ${da}/${dong.length}${lech ? ` · ${lech} lệch` : ''}`}),
          h('div', {text: `Doanh thu dịch vụ ${vnd(tongDv)} đ · Phí lễ tân ${vnd(tongPhi)} đ · Sản phẩm ${vnd(tongSp)} đ · Còn nợ ${vnd(tongNo)} đ`}),
          thuNo.length ? h('div', {text: `Thu nợ phiếu ngày trước: ${vnd(thuNo.reduce((a, t) => a + t.tien, 0))} đ (${thuNo.length} khoản)`}) : null,
          hoan.length ? h('div', {text: `Hoàn tiền: ${hoan.map(x => `${x.ma} ${vnd(x.tien)} đ ${x.tt === 'da_hoan' ? 'đã hoàn' : 'chờ hoàn'}`).join(' · ')}`}) : null,
          bangTong('Doanh thu theo tele', dtTele), bangTong('Tele CTV: tiền được tính (chỉ tiền dịch vụ tư vấn)', dtCtv),
          dtCtv.size ? h('p', {class: 'muted', text: 'Khách CTV (mã CTV, KHTR...) chỉ tính ô Tiền dịch vụ của tư vấn vòng 1 + vòng 2. Không tính phí khám lễ tân, xét nghiệm, phụ phí (giảm đau, bệnh truyền nhiễm, dụng cụ), sản phẩm, điều dưỡng bán thêm.'}) : null, bangTong('Doanh thu theo tư vấn', dtTv), bangTong('Điều dưỡng bán (dịch vụ + sản phẩm)', dtDd),
          h('p', {class: 'muted', text: 'Công điều dưỡng: chờ chủ chốt đủ công thức, chưa tính. Số do nhân sự nhập ở form bàn giao, kế toán không sửa được; sai thì đánh Lệch và ghi lý do.'}),
          null),
        card(h('h2', {text: 'Bảng theo khách'}), h('p', {class: 'muted', text: 'Mỗi dòng 1 mã khách, tiền bóc theo từng khoản, dưới mỗi số là người thu. Còn nợ tô đỏ.'}), bangKh),
        card(h('h2', {text: 'Từng khoản thu'}), dong.length ? dong.map(the1) : h('p', {class: 'muted', text: 'Chưa có khoản thu nào trong ngày.'})),
        thuNo.length ? card(h('h2', {text: 'Thu nợ trong ngày (phiếu ngày trước)'}), thuNo.map(t => h('div', {class: 'ev'}, h('b', {text: `${t.ma} · ${t.ten || '-'}${t.cccd && t.cccd !== t.ten ? ' (CCCD: ' + t.cccd + ')' : ''} · phiếu ${ngayD(t.ngay)}`}), h('div', {text: `Thu ${vnd(t.tien)} đ · ${t.ht || ''} · ${t.nguoi || ''}`}), oDc({x: t.x})))) : null);
    };
    const oNgay = nhap('ngay', {type: 'date', value: ngay, onchange: e => { ngay = e.target.value; tai().catch(er => kq.replaceChildren(card(loi(er.message)))); }});
    setTimeout(() => tai().catch(er => kq.replaceChildren(card(loi(er.message)))), 0);
    // đồng bộ số tiền phiếu cũ (chủ 27/12): tự chạy khi mở màn này, giải mã trên máy rồi gửi riêng phần số tiền
    const oDb = h('p', {class: 'sub'});
    const dongBo = async () => {
      for (let vong = 0; vong < 50; vong++) {
        const r = await U.get('/tien-thieu');
        if (!r.con) { oDb.textContent = vong ? 'Đã đồng bộ xong số tiền phiếu cũ cho bot và báo cáo.' : ''; return; }
        if (r.kid && r.kid !== U.kid) { oDb.textContent = 'Còn ' + r.con + ' phiếu cũ chưa đồng bộ số tiền (khoá khác máy này).'; return; }
        oDb.textContent = 'Đang đồng bộ số tiền phiếu cũ, còn ' + r.con + ' phiếu...';
        const ds = [];
        for (const x of r.ds) { let nd = null, thu = null; try { nd = await giai(x.env_k); thu = x.da_thu_k ? await giai(x.da_thu_k) : null; } catch {} if (nd) ds.push({id: x.id, tien: tienPhieu({buoc: x.buoc, muc: x.muc, nd, co_bill: x.co_bill, thu}) || {}}); }
        const kqDb = await U.post('/tien-dong-bo', {ds});
        if (!kqDb.n) { oDb.textContent = 'Còn ' + kqDb.con + ' phiếu cũ chưa đồng bộ được số tiền.'; return; }
      }
    };
    setTimeout(() => dongBo().catch(er => { oDb.textContent = 'Chưa đồng bộ được số tiền phiếu cũ: ' + er.message; }), 500);
    return [oDb, card(h('h2', {text: 'Đối chiếu doanh thu'}), h('p', {class: 'sub', text: 'Số lấy từ form bàn giao của lễ tân, tư vấn, điều dưỡng. Kế toán chỉ đối chiếu với bill và sao kê: bấm Khớp hoặc Lệch từng khoản.'}), truong('Ngày làm việc', oNgay)), kq];
  }

  // Tính lương tạm (chủ 28/12, tới hết 31/12/2026): mọi khách đã làm trong tháng, ai làm khâu nào, ekip phiếu công, tổng theo người
  function manLuong() {
    let thang = new Date(Date.now() + 10 * 60e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'}).slice(0, 7);
    const kq = h('div', {}), giai = U.giai;
    const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khopO(khongDauVN(n), x))?.[1]; if (v) return String(v); } return ''; };
    const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
    const ngayD = d => d ? d.split('-').reverse().join('/') : '';
    const laKhCtv = m => /^(CTV\d|KH[A-Z])/.test(String(m || ''));
    const TEN_DD = {upsale: 'bán DV', san_pham: 'bán SP', tai_kham: 'tái khám'};
    const oThang = h('input', {type: 'month', value: thang});
    const oTim = h('input', {type: 'search', placeholder: 'Tìm tên nhân sự, mã KH, tên khách...'});
    let khach = [], nguoi = [], le = [];
    const ve = () => {
      const q = khongDauVN(oTim.value.trim());
      const kh = q ? khach.filter(k => khongDauVN(k.tim).includes(q)) : khach, ng = q ? nguoi.filter(n => khongDauVN(n.ten).includes(q)) : nguoi;
      const td = (t, so) => h('td', so ? {class: 'so', text: t} : {text: t});
      kq.replaceChildren(
        card(h('h2', {text: `Tổng theo nhân sự tháng ${thang.split('-').reverse().join('/')}`}), h('p', {class: 'sub', text: 'Đếm số khách mỗi người đã làm theo từng khâu. Doanh thu dịch vụ tính theo tổng tiền phiếu, không gồm tiền sản phẩm (cột riêng).'}),
          h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh bang-luong'},
            h('thead', {}, h('tr', {}, ...['Nhân sự', 'Tele: khách đến', 'Tele: DT dịch vụ', 'Lễ tân: khách', 'Tư vấn: khách', 'Tư vấn: DT', 'ĐD: phiếu', 'ĐD: DT bán DV', 'ĐD: tiền SP', 'Ekip phiếu công'].map(t => h('th', {text: t})))),
            h('tbody', {}, ng.map(n => h('tr', {}, td(n.ten), td(n.teleK || '', 1), td(n.teleDt ? vnd(n.teleDt) : '', 1), td(n.lt || '', 1), td(n.tvK || '', 1), td(n.tvDt ? vnd(n.tvDt) : '', 1),
              td(n.dd || '', 1), td(n.ddDt ? vnd(n.ddDt) : '', 1), td(n.sp ? vnd(n.sp) : '', 1), td(Object.entries(n.ekip).map(([v, c]) => `${v}: ${c}`).join(', ')))))))),
        card(h('h2', {text: `Từng khách (${kh.length})`}),
          h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh bang-luong'},
            h('thead', {}, h('tr', {}, ...['Ngày', 'Mã KH', 'Tên (CCCD)', 'Tele', 'Lễ tân', 'Tư vấn', 'Dịch vụ', 'Tiền DV', 'Đã thu', 'Còn nợ', 'Điều dưỡng', 'Tiền SP', 'Ekip phiếu công'].map(t => h('th', {text: t})))),
            h('tbody', {}, kh.map(k => h('tr', {}, td(ngayD(k.ngay)), td(k.ma), td(k.ten || '-'), td(k.tele + (k.ctv ? ' (CTV)' : '')), td(k.lt), td(k.tv), td(k.dv || (k.tien ? '' : 'Không chốt')),
              td(k.tien ? vnd(k.tien) : '', 1), td(k.thu ? vnd(k.thu) : '', 1), td(k.no ? vnd(k.no) : '', 1), td(k.dd), td(k.sp ? vnd(k.sp) : '', 1), td(k.ekip))))))),
        le.length ? card(h('h2', {text: 'Phiếu công chưa ghép được khách trong tháng'}), le.map(c => h('div', {class: 'ev'}, h('b', {text: `${c.so} · ${ngayD(c.ngay)} · ${c.ma || 'không ghi mã'} · ${c.dich_vu}`}), c.cong.map(([v, n]) => `${v}: ${n}`).join(', ')))) : '');
    };
    const tai = async () => {
      kq.replaceChildren(card('Đang tải và giải mã cả tháng, chờ chút...'));
      let dl; try { dl = await U.get('/thang?thang=' + thang); } catch (e) { return kq.replaceChildren(card(loi(e.message))); }
      if (dl.kid && dl.kid !== U.kid) return kq.replaceChildren(card(loi('Chủ đã đổi khoá bàn giao. ' + U.doiKhoa)));
      for (const x of dl.ds) { x.nd = await giai(x.env_k); x.thu = await giai(x.da_thu_k); }
      const nhom = new Map(); for (const x of dl.ds) { const g = x.cha_id || x.id; nhom.set(g, [...(nhom.get(g) || []), x]); }
      const congMa = new Map(); for (const c of dl.cong) if (c.ma) congMa.set(c.ma, [...(congMa.get(c.ma) || []), c]);
      const NG = new Map(), ng = t => { t = t || '(không rõ)'; if (!NG.has(t)) NG.set(t, {ten: t, teleK: 0, teleDt: 0, lt: 0, tvK: 0, tvDt: 0, dd: 0, ddDt: 0, sp: 0, ekip: {}}); return NG.get(t); };
      const dungCong = new Set(); khach = [];
      for (const [, ps] of nhom) {
        const goc = ps.find(x => !x.cha_id), lt = ps.filter(x => x.buoc === 'le_tan'), dv = ps.filter(x => x.buoc === 'dv'), dd = ps.filter(x => x.buoc === 'dd');
        if (!lt.length && !dv.length && !dd.length) continue; // chỉ hẹn tele, khách chưa đến
        const ltNd = lt.find(x => x.nd)?.nd, ma = chuanMa(goc?.nd?.ma_kh || ps.find(x => x.nd?.ma_kh)?.nd?.ma_kh || '?');
        const ten = lay1(ltNd, 'ho ten') || lay1(goc?.nd, 'ho ten', 'ten khach');
        const tele = goc?.buoc === 'tele' ? goc.nguoi : '', ctv = laKhCtv(ma);
        let tien = 0, thu = 0, no = 0, sp = 0; const dvTen = [];
        for (const x of [...dv, ...dd.filter(d => d.muc === 'upsale')]) {
          const t = soT(lay1(x.nd, 'tong tien')), c = soT(lay1(x.nd, 'da thu')) + soT(lay1(x.nd, 'tien coc'));
          tien += t; thu += x.da_thu_luc ? t : c; no += x.da_thu_luc ? 0 : x.con_no ? soT(lay1(x.thu || x.nd, 'con no')) : Math.max(0, t - c);
          const n = lay1(x.nd, 'dich vu chot', 'dich vu ban', 'dich vu'); if (n && !dvTen.includes(n)) dvTen.push(n);
          const p = ng(x.nguoi); if (x.buoc === 'dv') p.tvDt += t; else p.ddDt += t;
        }
        for (const d of dd.filter(d => d.muc === 'san_pham' && !d.khong_chot)) { const t = soT(lay1(d.nd, 'tong tien')); sp += t; ng(d.nguoi).sp += t; }
        if (tele) { const p = ng(tele); p.teleK++; if (!ctv) p.teleDt += tien; }
        const uniq = a => a.filter((v, i) => v && a.indexOf(v) === i);
        for (const n of uniq(lt.map(x => x.nguoi))) ng(n).lt++;
        for (const n of uniq(dv.map(x => x.nguoi))) ng(n).tvK++;
        for (const d of dd) ng(d.nguoi).dd++;
        const cs = congMa.get(ma) || []; cs.forEach(c => dungCong.add(c));
        for (const c of cs) for (const [v, n] of c.cong) { const p = ng(n); p.ekip[v] = (p.ekip[v] || 0) + 1; }
        const ngay = (lt[0] || dv[0] || dd[0]).ngay;
        const k = {ngay, ma, ten, tele, ctv, lt: uniq(lt.map(x => x.nguoi)).join(', '),
          tv: uniq(dv.map(x => x.nguoi + (x.vong === 2 ? ' (V2)' : ''))).join(', '), dv: dvTen.join('; '), tien, thu, no, sp,
          dd: dd.map(d => d.nguoi + (TEN_DD[d.muc] ? ` (${TEN_DD[d.muc]}${d.khong_chot ? ', không chốt' : ''})` : '')).join(', '),
          ekip: cs.map(c => `${c.so}: ` + c.cong.map(([v, n]) => `${v} ${n}`).join(', ')).join(' | ')};
        k.tim = `${k.ma} ${k.ten} ${k.tele} ${k.lt} ${k.tv} ${k.dd} ${k.ekip}`; khach.push(k);
      }
      for (const c of dl.cong) if (!dungCong.has(c)) for (const [v, n] of c.cong) { const p = ng(n); p.ekip[v] = (p.ekip[v] || 0) + 1; }
      le = dl.cong.filter(c => !dungCong.has(c));
      khach.sort((a, b) => a.ngay < b.ngay ? -1 : a.ngay > b.ngay ? 1 : 0);
      nguoi = [...NG.values()].sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
      ve();
    };
    oThang.addEventListener('change', () => { if (/^\d{4}-\d{2}$/.test(oThang.value)) { thang = oThang.value; tai(); } });
    oTim.addEventListener('input', ve);
    tai();
    return [card(h('h2', {text: 'Tính lương (xem tạm tới hết 31/12/2026)'}), h('p', {class: 'sub', text: 'Toàn bộ khách đã đến trong tháng: ai tele, lễ tân, tư vấn, điều dưỡng, ekip phiếu công và tiền. Chỉ xem, không xuất file. Sau 31/12 tab này tự khoá.'}),
      truong('Tháng', oThang), oTim), kq];
  }
  return {manCongNo, manDoiChieu, manLuong};
}
