// Màn kế toán (Đối chiếu doanh thu, Công nợ) dùng chung cho tài khoản kế toán trong app và form kế toán qua link.
// U: {h, card, loi, nutGui, truong, nhap, chuanMa, khongDauVN, gioPhut, get, post, giai, moBill, kid, doiKhoa}
// Kế toán không xuất Excel/CSV (chủ yêu cầu): chỉ xem, đối chiếu Khớp / Lệch.
import {tienPhieu} from './tien-phieu.js';
export function taoKeToan(U) {
  const {h, card, loi, nutGui, truong, nhap, chuanMa, khongDauVN, gioPhut} = U;
  function manCongNo() {
    const kq = h('div', {});
    const giai = U.giai;
    const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khongDauVN(n).includes(x))?.[1]; if (v) return String(v); } return ''; };
    const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0, vnd = n => n ? n.toLocaleString('vi-VN') : '0';
    const ngayD = d => d ? d.split('-').reverse().join('/') : '';
    const homNayVN = new Date(Date.now() + 10 * 60e3).toLocaleDateString('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'});
    const tenLoai = x => x.buoc === 'dv' ? (x.vong === 2 ? 'Vòng 2' : 'Tư vấn vòng 1') : x.muc === 'san_pham' ? 'ĐD bán sản phẩm' : 'Điều dưỡng';
    const oTim = h('input', {type: 'search', placeholder: 'Tìm mã KH, tên khách, người thu...'});
    let loc = 'all', ds = [];
    const chip = h('div', {class: 'kho-nav'});
    const ve = () => {
      const q = khongDauVN(oTim.value.trim());
      const hien = ds.filter(d => (loc === 'all' || d.tt === loc || (loc === 'qua' && d.qua)) && (!q || khongDauVN(`${d.ma} ${d.ten} ${d.nguoi} ${d.tele}`).includes(q)));
      const dem = k => ds.filter(d => k === 'all' || d.tt === k || (k === 'qua' && d.qua)).length;
      chip.replaceChildren(...[['all', 'Tất cả'], ['no', 'Còn nợ'], ['qua', 'Quá hẹn thu'], ['bill', 'Chưa có bill']].map(([k, t]) => h('button', {type: 'button', class: 'btn small ' + (k === loc ? '' : 'sec'), text: `${t} (${dem(k)})`, onclick: () => { loc = k; ve(); }})));
      const tong = hien.reduce((a, d) => a + d.no, 0);
      kq.replaceChildren(
        h('div', {class: 'tot'}, h('div', {}, h('span', {class: 'muted', text: 'Số khoản'}), h('b', {text: String(hien.length)})), h('div', {}, h('span', {class: 'muted', text: 'Tổng còn phải thu'}), h('b', {text: vnd(tong) + ' đ'}))),
        hien.length ? h('div', {class: 'bang-cuon'}, h('table', {class: 'bang-kh'},
          h('thead', {}, h('tr', {}, ['Mã KH', 'Tên khách', 'Ngày phiếu', 'Khoản', 'Người thu', 'Tele', 'Tổng tiền', 'Đã thu', 'Cọc', 'Còn phải thu', 'Hẹn thu', 'Trạng thái'].map(t => h('th', {text: t})))),
          h('tbody', {}, hien.map(d => h('tr', {}, h('td', {text: d.ma}), h('td', {text: d.ten || '-'}), h('td', {text: ngayD(d.x.ngay)}), h('td', {text: d.loai}), h('td', {text: d.nguoi}), h('td', {text: d.tele || ''}),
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
        const tong = soT(lay1(nd, 'tong tien')), daThu = soT(lay1(nd, 'da thu')), coc = soT(lay1(nd, 'tien coc'));
        const no = x.con_no ? (soT(lay1(thu || nd, 'con no')) || Math.max(0, tong - daThu - coc)) : x.co_bill ? Math.max(0, tong - daThu - coc) : tong;
        const hen = x.hen_thu || lay1(nd, 'hen ngay thu', 'hen thu');
        ds.push({x, ma: chuanMa(nd?.ma_kh || g?.ma_kh || '?'), ten: lay1(g, 'ho ten', 'ten khach') || lay1(nd, 'ho ten', 'ten khach'), loai: tenLoai(x), nguoi: x.nguoi, tele: x.cha_buoc === 'tele' ? x.cha_nguoi : '',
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
    const lay1 = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khongDauVN(n).includes(x))?.[1]; if (v) return String(v); } return ''; };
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
      for (const x of [...dl.ds, ...dl.thu_no]) { x.nd = await giai(x.env_k); x.thu = await giai(x.da_thu_k); }
      for (const x of dl.hoan) { x.nd = await giai(x.env_k); x.chi = await giai(x.chi_k); }
      const goc = new Map(dl.ds.filter(x => x.buoc === 'tele' || (x.buoc === 'le_tan' && !x.cha_id)).map(x => [x.id, x]));
      // mỗi dòng = 1 phiếu có tiền
      const dong = [];
      for (const x of dl.ds) {
        const g = x.cha_id ? goc.get(x.cha_id) : (x.buoc === 'le_tan' ? x : null);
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
        dong.push({x, loai, ma, ten, tele: g?.buoc === 'tele' ? g.nguoi : '', le_tan: '', nguoi: x.nguoi, dv: dvTen, tong, daThu, coc, ht, no, hen, nd, xn, pp, dvThuan, ctv: laKhCtv(ma)});
      }
      // điền tên lễ tân / tư vấn của khách vào từng dòng
      const theoGoc = new Map(); for (const x of dl.ds) if (x.cha_id) theoGoc.set(x.cha_id, [...(theoGoc.get(x.cha_id) || []), x]);
      for (const d of dong) { const gid = d.x.cha_id || d.x.id, con = theoGoc.get(gid) || []; d.le_tan = (con.find(y => y.buoc === 'le_tan') || (d.x.buoc === 'le_tan' ? d.x : null))?.nguoi || ''; d.tu_van = con.filter(y => y.buoc === 'dv').map(y => y.nguoi).filter((v, i, a) => a.indexOf(v) === i).join(', '); }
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
      const thuNo = dl.thu_no.map(x => ({x, ma: chuanMa(x.nd?.ma_kh || '?'), ten: lay1(x.nd, 'ho ten', 'ten khach'), ngay: x.ngay, nguoi: x.da_thu_nguoi, tien: soT(lay1(x.thu, 'so tien')), ht: lay1(x.thu, 'hinh thuc')}));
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
      const the1 = d => h('div', {class: 'ev ' + (d.x.dc_tt === 'khop' ? 'den' : d.x.dc_tt === 'lech' ? 'hen' : '')},
        h('b', {text: `${d.ma} · ${d.ten || '-'} · ${TEN_LOAI[d.loai]} · ${d.nguoi} ${gioPhut(d.x.luc)}`}),
        h('div', {class: 'muted', text: [d.tele ? 'Tele ' + d.tele : 'Không qua tele', d.le_tan ? 'Lễ tân ' + d.le_tan : '', d.tu_van ? 'Tư vấn ' + d.tu_van : ''].filter(Boolean).join(' · ')}),
        d.dv ? h('div', {}, h('span', {class: 'muted', text: 'Dịch vụ: '}), d.dv) : null,
        h('div', {text: [`Tổng ${vnd(d.tong)}`, d.daThu ? `Đã thu ${vnd(d.daThu)}` : '', d.coc ? `Cọc ${vnd(d.coc)}` : '', d.ht ? d.ht : '', d.no ? `CÒN NỢ ${vnd(d.no)}${d.hen ? ' hẹn ' + ngayD(d.hen) : ''}` : (d.x.da_thu_luc && d.x.thu_sau ? `Đã thu đủ (${d.x.da_thu_nguoi} ${gioPhut(d.x.da_thu_luc)})` : '')].filter(Boolean).join(' · ')}),
        oDc(d));
      // bảng theo khách: mỗi dòng 1 mã KH, doanh thu bóc theo từng khoản (giống bảng kế toán)
      const theoKh = new Map();
      for (const d of dong) {
        const k = d.ma; let r = theoKh.get(k);
        if (!r) theoKh.set(k, r = {ma: d.ma, ten: d.ten, tele: d.tele, le_tan: d.le_tan, tu_van: d.tu_van, phi: 0, coc: 0, dv1: 0, dv2: 0, upsale: 0, san_pham: 0, daThu: 0, no: 0, xn: 0, pp: 0, ctvTinh: 0, ctv: d.ctv, dv: [], ng: {}, ht: []});
        if (!r.ten && d.ten) r.ten = d.ten;
        if (d.loai === 'le_tan') r.phi += d.tong; else r[d.loai] += d.tong;
        r.coc += d.coc; r.daThu += d.daThu; r.no += d.no; r.xn += d.xn || 0; r.pp += d.pp || 0; if (d.ctv && d.loai !== 'upsale') r.ctvTinh += d.dvThuan || 0;
        const themNg = (k, v) => { if (v && d.nguoi && !(r.ng[k] ||= []).includes(d.nguoi)) r.ng[k].push(d.nguoi); };
        themNg(d.loai === 'le_tan' ? 'phi' : d.loai, d.tong); themNg('coc', d.coc); themNg('daThu', d.daThu); themNg('xn', d.xn); themNg('pp', d.pp);
        if (d.ht && !r.ht.includes(d.ht)) r.ht.push(d.ht);
        if (d.dv && d.loai !== 'le_tan') r.dv.push(d.dv);
      }
      const khs = [...theoKh.values()].map(r => ({...r, tong: r.phi + r.dv1 + r.dv2 + r.upsale + r.san_pham}));
      const COT_KH = [['Mã KH', r => r.ma], ['Tên khách', r => r.ten || ''], ['Tele', r => r.tele || ''],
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
        thuNo.length ? card(h('h2', {text: 'Thu nợ trong ngày (phiếu ngày trước)'}), thuNo.map(t => h('div', {class: 'ev'}, h('b', {text: `${t.ma} · ${t.ten || '-'} · phiếu ${ngayD(t.ngay)}`}), h('div', {text: `Thu ${vnd(t.tien)} đ · ${t.ht || ''} · ${t.nguoi || ''}`}), oDc({x: t.x})))) : null);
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
  return {manCongNo, manDoiChieu};
}
