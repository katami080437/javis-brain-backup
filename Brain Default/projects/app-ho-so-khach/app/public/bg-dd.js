// Form điều dưỡng qua link: upsale dịch vụ (tính vào doanh thu tele), bán sản phẩm (trừ kho ngay, doanh thu riêng), tái khám (ảnh)
// Nội dung, tên khách, số tiền mã hoá trên máy như form bàn giao; máy chủ chỉ biết mã vật tư + số lượng để trừ kho.
import {chiaThu} from './chia-thu.js';
import {tienPhieu} from './tien-phieu.js';
import {khoiKy, theBoSung, nutHoanThien} from './bg-ky.js';
import {taoNhap, baoNhap} from './nhap.js';
export async function moDd(c) {
  const {noteThu, $, h, anhVt, api, C, pub, niemKt, dl, giaiK, maHoaK, oTruong, giaTri, lay, soTien, vnd, ketQuaDv, trangThaiThu, tepThanhSrc, gioVN, ngayDep, ngayNgan, khongDau, veTruong, ddTom} = c;
  // chủ 28/12: phiếu kế toán đánh Lệch hiện đỏ trên đầu danh sách, sửa xong tự về chờ soát lại
  const lechDong = x => x.kt_lech ? h('div', {class: 'loi', style: 'margin-top:4px', text: `❌ Kế toán ${x.kt_nguoi || ''} báo SAI: ${x.kt_lech}. Bấm "Sửa" nhập lại cho đúng.`}) : null;
  const lechBao = ds => { const n = ds.filter(x => x.kt_lech).length; return n ? h('div', {class: 'loi', text: `Có ${n} phiếu kế toán báo sai tiền, đang ở đầu danh sách. Sửa xong kế toán sẽ soát lại.`}) : null; };
  const MUC = {upsale: 'Bán dịch vụ', san_pham: 'Bán sản phẩm', tai_kham: 'Tái khám', ...(dl.cong ? {cong: 'Phiếu công mổ / dịch vụ'} : {})};
  const loiDs = (tb, ds) => { tb.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Chưa gửi được, còn ${ds.length} lỗi:`}), ds.map(t => h('div', {text: '- ' + t})))); tb.scrollIntoView({block: 'center', behavior: 'smooth'}); };
  const ddNgan = d => [d.muc === 'upsale' && d.vong > 1 ? `Vòng ${d.vong} · Điều dưỡng bán dịch vụ` : MUC[d.muc] || 'Điều dưỡng', d.nguoi, gioVN(d.luc), lay(d.nd, 'dich vu upsale', 'dich vu ban', 'dich vu da tu van') || (d.muc === 'san_pham' ? lay(d.nd, 'san pham') : ''), lay(d.nd, 'ket qua')].filter(Boolean).join(' · ');
  // ô liên quan tiền: điều dưỡng không được thấy
  const tenKh = x => (x && (lay(x.nd, 'ho ten', 'ten khach') || (x.lt?.nd && lay(x.lt.nd, 'ho ten', 'ten khach')))) || '';
  const laTienO = n => /tien|\bthu\b|\bno\b|coc|\bgia\b|bill|thanh toan|chiet khau|giam gia|uu dai/.test(khongDau(n));
  const chuanMa = v => { const m = String(v || '').toUpperCase().replace(/\s+/g, ''), d = m.match(/^KH0*(\d{1,9})$/), t = m.match(/^(?:CTV[-:.#]?)?TR[-:.#]?(\d{2,7})$/); return d ? 'KH' + d[1] : t ? 'KHTR' + t[1] : m; };
  const oTen = h('input', {type: 'text', value: dl.nguoi || localStorage.getItem('bg_ten') || '', placeholder: 'Họ và tên'});
  if (dl.nguoi) oTen.readOnly = true;
  const oMa = h('input', {type: 'text', placeholder: 'vd KH46057, CTV12345 hoặc TR2115', autocapitalize: 'characters'});
  const bao = h('div', {}), vungKh = h('div', {}), vungDs = h('div', {}), vungCho = h('div', {});
  let cha = null, nhap = null;
  const vungNhap = h('div', {'data-bo-nhap': ''});
  const kyX = {h, dl, C, pub, tepThanhSrc, api, giaiK, gioVN, maHoaK}, ky = khoiKy(kyX);
  // khách tái khám (CSKH bàn giao) luôn hiện, kể cả khi lễ tân mới tích đón chưa gửi phiếu (chủ 28/12)
  // chủ 28/12: lead điều dưỡng đọc được toàn bộ thông tin các vòng (tele, lễ tân, tư vấn, điều dưỡng), kể cả khách fail; bỏ ô tiền, bill, SĐT
  const boO = n => laTienO(n) || /sdt|so dt|dien thoai|phone|\bzalo\b|anh bill|hinh thuc thu/.test(khongDau(n));
  const khoiVong = (t, d) => d?.nd ? h('div', {class: 'bg-v1'}, h('b', {text: t + (d.nguoi ? ' · ' + d.nguoi : '') + (d.luc ? ' · ' + gioVN(d.luc) : '')}), veTruong((d.nd.truong || []).filter(([n]) => !boO(n)))) : null;
  const chiTietLead = x => h('div', {},
    khoiVong(x.cskh ? 'CSKH bàn giao (tái khám)' : x.buoc === 'le_tan' ? 'Lễ tân tiếp nhận' : 'Tele', x),
    x.buoc !== 'le_tan' ? khoiVong('Lễ tân', x.lt) : null,
    khoiVong('Tư vấn vòng 1', x.dv), khoiVong('Tư vấn vòng ' + (x.dv2?.stt || 2), x.dv2),
    (x.dd || []).map(d => khoiVong('Điều dưỡng · ' + (MUC[d.muc] || d.muc || ''), d)),
    !x.dv && !x.cskh ? h('p', {class: 'm', text: 'Tư vấn chưa gửi phiếu bàn giao khách này.'}) : null);
  const daQuaLt = x => x.buoc === 'le_tan' || x.lt || x.dv || x.cskh;

  // ---- khách đã chọn: hiện toàn bộ tele, lễ tân, tư vấn, điều dưỡng trước đó ----
  const chonKhach = (x, imLang) => {
    queueMicrotask(() => nhap?.luu());
    // khoá theo mục (chủ 27/12): mục đang chọn mà điều dưỡng khác đang làm thì tự chuyển sang mục còn trống
    if (c.tt && !imLang && x?.id && cha?.id !== x.id && !oMuc.disabled && c.tt.mucGiu(x.id, oMuc.value)) {
      const ai = c.tt.mucGiu(x.id, oMuc.value), cu = MUC[oMuc.value], trong = Object.keys(MUC).find(v => !c.tt.mucGiu(x.id, v));
      if (trong) { oMuc.value = trong; mucCu = trong; queueMicrotask(apMuc); }
      alert(`Điều dưỡng ${ai} đang làm ${cu.toLowerCase()} cho khách này.` + (trong ? ` Đã chuyển sang mục "${MUC[trong]}", muốn mục khác thì chọn lại ở ô "Việc làm cho khách".` : ''));
    }
    if (c.tt && !imLang && cha?.id !== x?.id) c.tt.nhan(cha?.id, x?.id, x ? {ma: x.nd?.ma_kh || '', ten: lay(x.lt?.nd, 'ho ten') || lay(x.nd, 'ho ten', 'ten khach') || ''} : null, m => { if (cha === x) { chonKhach(null, true); veDs(); } alert(m); }, x ? oMuc.value : null);
    if (x) mucCu = oMuc.value; queueMicrotask(veMuc);
    cha = x; ky.danhDau(x?.ky || []); veVong();
    if (!x) { vungKh.replaceChildren(); oMa.value = ''; oMa.disabled = false; return; }
    oMa.value = x.nd?.ma_kh || ''; oMa.disabled = !!x.nd?.ma_kh;
    // điều dưỡng thấy toàn bộ phần tư vấn bàn giao trừ các ô tiền; không thấy SĐT
    const dvDong = (tieuDe, d) => { const v = d?.nd && lay(d.nd, 'dich vu chot', 'dich vu upsale', 'dich vu'); return v ? h('div', {}, h('span', {class: 'm', text: tieuDe + ': '}), v) : null; };
    vungKh.replaceChildren(h('div', {class: 'bg-tele'},
      h('b', {text: `${x.nd?.ma_kh || ''} · ${lay(x.nd, 'ho ten', 'ten khach') || lay(x.lt?.nd, 'ho ten') || ''}`}),
      dvDong('Dịch vụ đăng ký', x),
      dl.lead ? chiTietLead(x) : null,
      dl.lead ? null : [[x.dv, 'Tư vấn vòng 1'], [x.dv2, 'Vòng ' + (x.dv2?.stt || 2)]].map(([d, t]) => d?.nd ? h('div', {class: 'bg-v1'}, h('b', {text: `${t} · ${d.nguoi} · ${gioVN(d.luc)}`}),
        veTruong((d.nd.truong || []).filter(([n]) => !laTienO(n)))) : null),
      (x.dd || []).filter(d => d.muc === 'upsale').map(d => dvDong(d.vong > 1 ? `Vòng ${d.vong} · Điều dưỡng bán` : 'Điều dưỡng bán dịch vụ', d)),
      dl.lead && x.id && x.nd?.ma_kh ? xemCccd(x) : null,
      h('button', {type: 'button', class: 'btn phu', text: 'Bỏ chọn', onclick: () => { chonKhach(null); veDs(); }})));
  };
  // lead điều dưỡng xem ảnh CCCD / giấy tờ khách lễ tân chụp (chủ 28/12)
  const xemCccd = x => {
    const vung = h('div', {});
    const nut = h('button', {type: 'button', class: 'btn phu', text: 'Xem CCCD / giấy tờ khách', onclick: async () => {
      nut.disabled = true; vung.replaceChildren(h('p', {class: 'm', text: 'Đang tải...'}));
      try {
        const r = await api('POST', '/cccd', {goc_id: x.id, ma_kh: x.nd.ma_kh});
        const anh = [];
        for (const d of r.ds) { const o = await giaiK(d.env).catch(() => null); if (!o?.src) continue;
          anh.push(String(o.src).startsWith('data:image/') ? h('img', {src: o.src, alt: o.ten || 'CCCD', style: 'max-width:100%;display:block;margin:6px 0;border-radius:6px'}) : h('a', {href: o.src, download: o.ten || 'giay-to', text: '📎 ' + (o.ten || 'Tệp giấy tờ')}));
          anh.push(h('p', {class: 'm', text: `Lễ tân ${d.nguoi || ''} · ${gioVN(d.luc)}`})); }
        vung.replaceChildren(...(anh.length ? anh : [h('p', {class: 'm', text: r.khong_gt ? 'Khách không mang giấy tờ, lễ tân chưa bổ sung ảnh.' : 'Chưa có ảnh CCCD xem được trên form (ảnh gửi trước 28/12 chỉ chủ xem được).'})]));
      } catch (e) { vung.replaceChildren(h('div', {class: 'loi', text: e.message})); }
      nut.disabled = false;
    }});
    return h('div', {}, nut, vung);
  };
  const timMa = async () => {
    bao.replaceChildren();
    try {
      const r = await api('POST', '/tim', {ma: oMa.value});
      if (!r.thay) { const m = chuanMa(oMa.value); chonKhach(null); oMa.value = m; return bao.replaceChildren(h('div', {class: 'm', text: 'Không thấy khách mã này trong 6 tháng gần nhất. Vẫn gửi được (khách cũ trước khi dùng app).'})); }
      const x = {id: r.id, buoc: r.buoc, nguoi: r.nguoi, luc: r.luc, ngay: r.ngay, nd: await giaiK(r.env_k), lt: r.lt, dv: r.dv, dv2: r.dv2, dd: r.dd || [], ky: r.ky || [], ht: r.ht || null};
      for (const d of [x.lt, x.dv, x.dv2, ...x.dd]) if (d) d.nd = await giaiK(d.env_k);
      if (!x.nd) x.nd = {ma_kh: chuanMa(oMa.value), truong: []};
      chonKhach(x); veDs();
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  const nutTim = h('button', {type: 'button', class: 'btn phu', text: 'Tìm', onclick: () => timMa()});

  // ---- danh sách khách hôm nay đã qua lễ tân ----
  const oLoc = h('input', {type: 'search', placeholder: 'Tìm theo mã, tên...'});
  oLoc.addEventListener('input', () => veDs());
  // điều dưỡng chỉ chọn khách sau khi tư vấn gửi phiếu bàn giao (chủ 27/12); khách tái khám CSKH không qua tư vấn
  const choTv = x => !x.dv && !x.cskh;
  // lead xem khách tư vấn chưa bàn giao / khách fail, chỉ đọc, không tích nhận
  const xemLead = x => { if (cha) chonKhach(null); vungKh.replaceChildren(h('div', {class: 'bg-tele'},
    h('b', {text: `${x.nd?.ma_kh || ''} · ${lay(x.nd, 'ho ten', 'ten khach') || lay(x.lt?.nd, 'ho ten') || ''} (chỉ xem)`}), chiTietLead(x),
    x.id && x.nd?.ma_kh ? xemCccd(x) : null, h('button', {type: 'button', class: 'btn phu', text: 'Đóng', onclick: () => vungKh.replaceChildren()}))); vungKh.scrollIntoView?.({behavior: 'smooth'}); };
  const veDs = () => {
    const tu = khongDau(oLoc.value), qua = dl.tele.filter(daQuaLt);
    const ds = qua.filter(x => !tu || khongDau([x.nd?.ma_kh, lay(x.nd, 'ho ten', 'ten khach'), x.lt?.nd && lay(x.lt.nd, 'ho ten')].join(' ')).includes(tu)).slice().reverse();
    vungDs.replaceChildren(h('div', {class: 'the'},
      h('h2', {text: `Khách ngày ${ngayDep(dl.ngay)} đã qua lễ tân + tái khám (${qua.length})`}),
      h('p', {class: 'm', text: 'Tư vấn gửi phiếu bàn giao xong mới tích chọn được khách để bán dịch vụ, bán sản phẩm hoặc tái khám. Ô "Đã lấy mẫu" chỉ hiện khi tư vấn gọi lấy mẫu xét nghiệm. Khách ngày trước (tái khám): gõ mã ở ô Mã KH rồi bấm Tìm.'}),
      qua.length > 6 ? oLoc : null,
      ds.length ? h('div', {class: 'bg-bang'}, h('div', {class: 'bg-hang bg-dau'}, h('span'), h('span', {text: 'Mã KH'}), h('span', {text: 'Tên khách'}), h('span', {text: 'Dịch vụ'}), h('span', {text: 'Giờ đến'}))) : null,
      ds.length ? ds.map(x => h('div', {class: 'bg-kh' + (cha === x ? ' chon-roi' : ''), onclick: () => { if (cha !== x && choTv(x) && dl.lead) return xemLead(x); if (cha !== x && choTv(x)) return alert('Tư vấn chưa gửi phiếu bàn giao khách này, chưa chọn được. Tư vấn gọi lấy mẫu xét nghiệm thì tích ô "Đã lấy mẫu" bên dưới.'); const k = cha !== x && c.tt?.khoa(x.id); if (k) return alert(k + ' đang nhận khách này, chưa tích được.'); chonKhach(cha === x ? null : x); veDs(); }},
        h('div', {class: 'bg-hang'}, x.id && c.tt ? c.tt.tich(x.id, h('input', {type: 'checkbox', tabIndex: -1}), () => cha === x, cha !== x && choTv(x)) : h('input', {type: 'checkbox', checked: cha === x, disabled: cha !== x && choTv(x), tabIndex: -1}), h('b', {text: x.nd?.ma_kh || '?'}),
          h('span', {}, lay(x.nd, 'ho ten', 'ten khach') || '-', x.cskh ? [' ', h('span', {class: 'pg-tt tk', text: 'Tái khám'}), !x.lt ? h('span', {class: 'm', text: ' (lễ tân chưa gửi phiếu đón)'}) : null] : null), h('span', {text: lay(x.dv?.nd, 'dich vu chot') || lay(x.nd, 'dich vu') || '-'}), h('span', {text: x.lt ? gioVN(x.lt.luc) : gioVN(x.luc)})),
        (x.dd || []).map(d => h('div', {class: 'bg-kq', text: ddNgan(d)})), x.id && c.tt?.oXnDd ? c.tt.oXnDd(x.id, {ma: x.nd?.ma_kh || '', ten: tenKh(x) || ''}) : null, x.id && c.tt ? c.tt.o(x.id) : null,
        [x.dv, x.dv2].filter(d => d && d.thu_sau && !d.da_thu_luc && (!d.co_bill || d.con_no)).map(d => noteThu(d, 'Tư vấn thu xong mới tiếp nhận được.'))))
        : h('p', {class: 'm', text: 'Chưa có khách nào qua lễ tân hôm nay.'}),
      (dl.dd_rieng || []).length ? [h('h2', {text: 'Đã gửi cho khách ngoài danh sách'}), dl.dd_rieng.map(d => h('div', {class: 'bg-kq'}, h('div', {text: `${d.nd?.ma_kh || '?'} · ${ddNgan(d)}`}), d.id && (dl.phieu_ky || []).length ? nutHoanThien(kyX, d, () => oTen.value.trim()) : null))] : null));
  };

  // ---- chọn việc ----
  const oMuc = h('select', {}, Object.entries(MUC).map(([v, t]) => h('option', {value: v, text: t})));
  // nhãn từng mục theo khách đang chọn: 🔒 người khác đang làm (không chọn được), ✓ đã có người gửi
  const veMuc = () => {
    for (const op of oMuc.options) {
      const id = cha?.id, ai = id && c.tt ? c.tt.mucGiu(id, op.value) : '', xong = id && c.tt ? c.tt.mucXong(id, op.value) : [];
      op.textContent = MUC[op.value] + (ai ? ` (🔒 ${ai} đang làm)` : xong.length ? ` (✓ ${xong.map(e => `${e.nguoi} đã gửi ${gioVN(e.luc)}`).join(', ')})` : '');
      op.disabled = !!ai && op.value !== oMuc.value;
    }
  };
  if (c.tt) c.tt.sau(veMuc);
  let mucCu = oMuc.value;
  oMuc.addEventListener('change', () => {
    const m = oMuc.value, id = cha?.id;
    if (!id || !c.tt || oMuc.disabled) { mucCu = m; return; }
    const ai = c.tt.mucGiu(id, m);
    if (ai) { oMuc.value = mucCu; apMuc(); veMuc(); return alert(`Điều dưỡng ${ai} đang làm ${MUC[m].toLowerCase()} cho khách này, bạn không chọn được mục này.`); }
    const xong = c.tt.mucXong(id, m);
    if (xong.length && m !== 'upsale' && !confirm(`${xong.map(e => e.nguoi).join(', ')} đã gửi ${MUC[m].toLowerCase()} cho khách này lúc ${xong.map(e => gioVN(e.luc)).join(', ')}. Vẫn làm thêm phiếu ${MUC[m].toLowerCase()} nữa?`)) { oMuc.value = mucCu; apMuc(); return; }
    const truoc = mucCu; mucCu = m;
    api('POST', '/dang-nhan', {cha_id: id, muc: m}).then(() => c.tt.nap()).catch(e => { oMuc.value = truoc; mucCu = truoc; apMuc(); c.tt.nap(); alert(e.message); });
  });
  // tiền: dùng chung cho upsale và bán sản phẩm
  const oDv = oTruong({id: 'dd_dv', nhan: 'Dịch vụ bán', kieu: 'dv_chon', bat: 1}, []);
  const theVong = h('div', {class: 'bg-kq', hidden: true});
  oDv.khoi.prepend(h('div', {class: 'm', text: 'Điều dưỡng tự bán được dịch vụ (kể cả trong lúc mổ) thì ghi ở đây, giống form tư vấn, doanh số tính cho điều dưỡng. Phiếu tự đánh số vòng theo thứ tự bill của khách: đã có tư vấn vòng 1, vòng 2 thì phiếu này là vòng 3. Tư vấn vào chốt thêm thì tư vấn ghi, điều dưỡng không ghi lại để khỏi trùng tiền.'}), theVong);
  // vòng = thứ tự bill bán của khách (chủ 27/12): tư vấn vòng 1, vòng 2, rồi mỗi lần điều dưỡng chốt bán thêm cộng 1. Máy chủ đánh số chính thức khi gửi
  const laChotDd = d => d.muc === 'upsale' && !d.khong_chot && !(d.nd && /khong chot|hen lai/.test(khongDau(lay(d.nd, 'ket qua') || '')));
  function veVong() {
    try {
      const v = oMuc.value !== 'upsale' ? null : suaX ? suaX.vong || null : cha ? 1 + (cha.dv ? 1 : 0) + (cha.dv2 ? 1 : 0) + (cha.dd || []).filter(laChotDd).length : null;
      theVong.hidden = !v; theVong.textContent = v ? `Phiếu này là VÒNG ${v} của khách (bill bán thứ ${v}).` : '';
    } catch { /* gọi trước khi form dựng xong */ }
  }
  // Trừ tiền cọc - khám (chủ 25/12): tự điền, đặt trên Tổng; Tổng luôn là số SAU khi trừ
  const oTru = oTruong({id: 'dd_tru', nhan: 'Trừ tiền cọc - khám (đồng)', kieu: 'so'}, []);
  oTru.el.placeholder = 'Không trừ thì để trống';
  // Trừ tiền xe (chủ 27/12): thoả thuận với khách nên tự điền, có thể trừ hoặc không
  const oTruXe = oTruong({id: 'dd_tru_xe', nhan: 'Trừ tiền xe (đồng)', kieu: 'so'}, []);
  oTruXe.el.placeholder = 'Không trừ thì để trống';
  // bán dịch vụ (chủ 27/12): điều dưỡng bán như tư vấn, 3 ô tiền riêng, Tổng tự cộng rồi trừ cọc - khám, tiền xe
  const oTienDv = oTruong({id: 'dd_tien_dv', nhan: 'Tiền dịch vụ (đồng)', kieu: 'so'}, []);
  const oTienXn = oTruong({id: 'dd_tien_xn', nhan: 'Tiền xét nghiệm (đồng)', kieu: 'so'}, []);
  const oPhuPhi = oTruong({id: 'dd_phu_phi', nhan: 'Phụ phí: giảm đau, bệnh truyền nhiễm, dụng cụ (đồng)', kieu: 'so'}, []);
  const ba = [oTienDv, oTienXn, oPhuPhi], khoiBa = h('div', {}, ba.map(o => o.khoi));
  const oTong = oTruong({id: 'dd_tong', nhan: 'Tổng tiền (đồng)', kieu: 'so', bat: 1}, []);
  const oDaThu = oTruong({id: 'dd_da_thu', nhan: 'Đã thu (đồng)', kieu: 'so'}, []);
  const oHt = oTruong({id: 'dd_ht', nhan: 'Hình thức thu', kieu: 'chon', ds: ['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ', 'Thu sau (về nhà thu)']}, []);
  const oNo = oTruong({id: 'dd_no', nhan: 'Còn nợ (đồng)', kieu: 'so'}, []);
  const oThuNo = oTruong({id: 'dd_thu_no', nhan: 'Thu nợ', kieu: 'chon', ds: ['Thu trước khi làm', 'Làm xong thu', 'Về nhà thu', 'Hẹn ngày thu']}, []);
  const oHen = oTruong({id: 'dd_hen', nhan: 'Hẹn ngày thu nợ', kieu: 'ngay'}, []);
  const oTich = h('input', {type: 'checkbox', id: 'dd_tich'}), ctDd = chiaThu({h, soTien}, 'dd_ct'), khoiCt = h('div', {}, h('label', {class: 'o'}, 'Tiền đã thu theo từng hình thức', h('span', {class: 'bat', text: ' (ghi tiền vào ô nào là tự tính đã thu, ô đó bắt buộc ảnh)'})), ctDd.khoi);
  const khoiTich = h('div', {class: 'bg-tele'}, h('label', {class: 'o', for: 'dd_tich'}, oTich, ' Đã thu tiền'), khoiCt,
    h('p', {class: 'm', text: 'Không tích = CHƯA tính là đã thu: khách vào mục Thu công nợ, thu được thì bấm Thu công nợ và gửi bill.'}));
  // chưa thu thì vẫn chọn được "Thu sau (về nhà thu)" ở ô Hình thức thu; đã ghi tiền thì ẩn ô đó
  const apTichDd = () => { oHt.khoi.hidden = oTich.checked; };
  ctDd.layCan = () => ({so: soTien(oDaThu.el.value), nhan: 'ô Đã thu'});
  oDaThu.el.addEventListener('input', () => ctDd.ve());
  ctDd.onDoi = t => { oTich.checked = t > 0; apTichDd(); };
  oTich.addEventListener('change', () => { if (!oTich.checked) ctDd.xoa(); apTichDd(); });
  let noTay = false;
  const so = o => soTien(o.el.value);
  const apNo = () => {
    if (!noTay) { const n = so(oTong) - so(oDaThu); oNo.el.value = so(oTong) && so(oDaThu) && n > 0 ? n.toLocaleString('vi-VN') : ''; }
    const coNo = so(oNo) > 0, henSau = /hen ngay|ve nha/.test(khongDau(giaTri(oThuNo))), thuSau = /thu sau|ve nha/.test(khongDau(giaTri(oHt)));
    oThuNo.khoi.hidden = !coNo; oHen.khoi.hidden = !((coNo && henSau) || thuSau);
  };
  oNo.el.addEventListener('input', () => { noTay = !!oNo.el.value; apNo(); });
  for (const o of [oTong, oDaThu]) o.el.addEventListener('input', apNo);
  for (const o of [oThuNo, oHt]) o.el.addEventListener('change', apNo);

  // bán sản phẩm: danh sách sản phẩm bán (nhóm "Bán" trong kho), tích chọn rồi điền số lượng + đơn giá
  const dongSp = [], vungSp = h('div', {});
  const tinhTongSp = () => { let t = 0; for (const d of dongSp) { const tt = d.tich.checked ? soTien(d.gia.value) : 0; t += tt; d.tt.textContent = ''; } t = t ? Math.max(0, t - so(oTru) - so(oTruXe)) : 0; oTong.el.value = t ? t.toLocaleString('vi-VN') : ''; apNo(); };
  // dịch vụ bán: Tổng gõ tay là số đã trừ; đổi ô Trừ thì Tổng tự cộng/trừ lại theo giá gốc
  let truCu = 0;
  const tinhTongDv = () => { const g = ba.reduce((a, o) => a + so(o), 0), t = g ? Math.max(0, g - so(oTru) - so(oTruXe)) : 0; oTong.el.value = t ? t.toLocaleString('vi-VN') : ''; apNo(); };
  for (const o of ba) o.el.addEventListener('input', () => { if (oMuc.value === 'upsale') tinhTongDv(); });
  const apTru = () => {
    const tru = so(oTru) + so(oTruXe);
    if (oMuc.value === 'san_pham') tinhTongSp();
    else if (oMuc.value === 'upsale') tinhTongDv();
    else if (so(oTong)) { const g = so(oTong) + truCu, t = Math.max(0, g - tru); oTong.el.value = t ? t.toLocaleString('vi-VN') : ''; apNo(); }
    truCu = tru;
  };
  oTru.el.addEventListener('input', apTru); oTruXe.el.addEventListener('input', apTru);
  for (const v of dl.kho_vt || []) {
    const tich = h('input', {type: 'checkbox', id: 'sp_' + v.id}), sl = h('input', {inputmode: 'decimal', placeholder: 'SL', value: '1'}), gia = h('input', {inputmode: 'numeric', placeholder: 'Tổng tiền món này', class: 'o-tien'}), tt = h('span', {class: 'm'});
    gia.addEventListener('input', () => { const s = gia.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''); gia.value = s ? Number(s).toLocaleString('vi-VN') : ''; tinhTongSp(); });
    sl.addEventListener('input', tinhTongSp);
    const chiTiet = h('div', {class: 'hai', hidden: true}, h('div', {}, h('label', {class: 'o', text: `Số lượng${v.dvt ? ' (' + v.dvt + ')' : ''}`}), sl), h('div', {}, h('label', {class: 'o', text: 'Thành tiền (đồng)'}), gia));
    tich.addEventListener('change', () => { chiTiet.hidden = !tich.checked; tinhTongSp(); });
    dongSp.push({v, tich, sl, gia, tt});
    vungSp.append(h('div', {class: 'bg-tele'}, h('label', {class: 'o vt-o', for: 'sp_' + v.id}, tich, anhVt(v), v.ten), chiTiet, tt));
  }
  const khoiSp = h('div', {}, h('label', {class: 'o'}, 'Sản phẩm bán (tích sản phẩm khách mua)', h('span', {class: 'bat', text: ' *'})),
    dongSp.length ? vungSp : h('div', {class: 'loi', text: 'Kho chưa có danh mục sản phẩm bán. Báo quản lý thêm ở mục Kho (nhóm "Bán").'}),
    h('p', {class: 'm', text: 'Giá không cố định: mỗi món ghi số lượng và thành tiền của cả món đó (vd 3 tan bầm = 1.000.000), tổng tiền tự cộng. Gửi xong là trừ kho ngay theo số lượng. Doanh thu sản phẩm tính riêng, không cộng vào doanh thu tele.'}));
  // tái khám
  const oTinhTrang = oTruong({id: 'dd_tt', nhan: 'Tình trạng khi tái khám', kieu: 'dai', bat: 1}, []);
  const oHenTk = oTruong({id: 'dd_hen_tk', nhan: 'Hẹn tái khám lần sau', kieu: 'ngay'}, []);
  const oAnhTk = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'});
  const tichTk = (dl.tk_loai || []).map((t, i) => ({t, c: h('input', {type: 'checkbox', id: 'tk_' + i})}));
  const khoiTk = h('div', {}, h('label', {class: 'o'}, 'Loại tái khám (tích việc đã làm, tính công điều dưỡng)', h('span', {class: 'bat', text: ' *'})),
    h('div', {class: 'bg-tele'}, tichTk.map(x => h('label', {class: 'o', for: x.c.id}, x.c, ' ' + x.t))),
    h('label', {class: 'o'}, 'Ảnh tái khám', h('span', {class: 'bat', text: ' *'})), oAnhTk, oTinhTrang.khoi, oHenTk.khoi);
  // ---- phiếu công mổ / dịch vụ: ghi công từng vai + vật tư tiêu hao (mẫu "Công dịch vụ" của kho) ----
  const cm = dl.cong, hangCong = h('tbody', {}), dongVt = [], vungVtThem = h('div', {});
  const oDvLamO = oTruong({id: 'dd_dv_lam', nhan: 'Dịch vụ đã làm', kieu: 'dv_chon', bat: 1}, []), oDvLam = oDvLamO.el;
  const oVao = h('input', {type: 'time'}), oRa = h('input', {type: 'time'});
  const nsNhom = (() => { const g = new Map(); for (const x of dl.nhan_su || []) { const k = x.nhom || 'Khác'; if (!g.has(k)) g.set(k, []); g.get(k).push(x.ten); }
    if (cm?.dieu_duong?.length) { const co = new Set((dl.nhan_su || []).map(x => x.ten)); const dd = cm.dieu_duong.filter(t => !co.has(t)); if (dd.length) g.set('Điều dưỡng', [...(g.get('Điều dưỡng') || []), ...dd]); }
    return g; })();
  const chonNguoi = vai => {
    const rieng = nsNhom.get(vai); // vai trùng tên nhóm (vd HSCC) thì chỉ hiện người nhóm đó
    const v = khongDau(vai || '').trim(), cho = v.startsWith('phau thuat vien') ? ['Bác sĩ'] : v.startsWith('phu mo') ? ['Bác sĩ', 'Điều dưỡng'] : v.startsWith('chay ngoai') ? ['Điều dưỡng'] : v.startsWith('kham truoc mo') ? ['Bác sĩ', 'HSCC'] : null; // khám trước mổ: bác sĩ + HSCC (chủ 27/12)
    const loc = cho ? [...nsNhom].filter(([k]) => cho.includes(k)) : [];
    const nhom = rieng ? [[vai, rieng]] : loc.length ? loc : [...nsNhom];
    return h('select', {}, h('option', {value: '', text: '- Chọn tên -'}), nhom.map(([k, ds]) => h('optgroup', {label: k}, ds.map(n => h('option', {value: n, text: n})))));
  };
  const motCong = vai => {
    const v = vai ? null : h('input', {type: 'text', placeholder: 'Phân loại (vd Gây tê)'}), n = chonNguoi(vai);
    const el = h('tr', {}, h('td', {}, v || h('b', {text: vai})), h('td', {}, n));
    el.lay = () => ({vai: v ? v.value.trim() : vai, nguoi: n.value});
    el.vai = vai; el.dat = (vaiM, ng) => { if (v) v.value = vaiM || ''; if (ng && ![...n.options].some(o => o.value === ng)) n.append(h('option', {value: ng, text: ng})); n.value = ng || ''; };
    hangCong.append(el); return el;
  };
  for (const v of cm?.vai || []) motCong(v);
  if (cm) { motCong(''); }
  const themVt = x => { const sl = h('input', {inputmode: 'decimal', placeholder: '0'}); dongVt.push({vt_id: x.vt_id ?? x.id, sl});
    return h('div', {class: 'mon'}, h('span', {class: 'ten vt-o'}, anhVt(x), x.ten + (x.dvt ? ` (${x.dvt})` : '')), sl); };
  const timVt = h('input', {type: 'search', placeholder: 'Vật tư khác: gõ tên để thêm...'}), kqVt = h('div', {});
  timVt.addEventListener('input', () => { const t = khongDau(timVt.value.trim());
    kqVt.replaceChildren(...(t.length < 2 ? [] : (cm?.vt_khac || []).filter(v => khongDau(v.ten).includes(t)).slice(0, 8).map(v =>
      h('div', {class: 'mon'}, h('span', {class: 'ten vt-o'}, anhVt(v), v.ten), h('button', {type: 'button', class: 'btn phu', text: 'Thêm', onclick: () => { vungVtThem.append(themVt(v)); timVt.value = ''; kqVt.replaceChildren(); }}))))); });
  const khoiCong = cm ? h('div', {},
    oDvLamO.khoi,
    h('div', {class: 'hai'}, h('div', {}, h('label', {class: 'o', text: 'Giờ vào'}), oVao), h('div', {}, h('label', {class: 'o', text: 'Giờ ra'}), oRa)),
    h('label', {class: 'o'}, 'Công người làm', h('span', {class: 'bat', text: ' *'})),
    h('p', {class: 'm', text: 'Chọn tên người phụ trách từng việc. Việc nào không có người thì để trống. Dòng cuối dành cho việc khác.'}),
    h('table', {class: 'bang-cong'}, h('thead', {}, h('tr', {}, h('th', {text: 'Phân loại'}), h('th', {text: 'Phụ trách'}))), hangCong),
    h('button', {type: 'button', class: 'btn phu', text: '+ Thêm dòng', onclick: () => motCong('')}),
    h('label', {class: 'o', text: 'Vật tư tiêu hao'}), h('p', {class: 'm', text: 'Chỉ điền số ở món có dùng, món không dùng để trống.'}),
    cm.dung.map(themVt), vungVtThem, timVt, kqVt,
    h('p', {class: 'm', text: cm.duyet ? 'Gửi xong phiếu vào hàng chờ trưởng bộ phận duyệt. Duyệt xong mới tính công và trừ vật tư.' : 'Gửi xong là tính công và trừ vật tư ngay.'})) : h('div', {});
  const oGhiChu = oTruong({id: 'dd_gc', nhan: 'Ghi chú điều dưỡng', kieu: 'dai'}, []);
  const oTep = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'});
  const khoiTep = h('div', {}, h('label', {class: 'o'}, 'Ảnh khác, ghi âm (không bắt buộc)'), oTep);
  // kết quả bán (chủ chốt 25/12): mọi lần bán đều ghi kết quả vào log, không chốt vẫn lưu khách được tư vấn gì
  // chủ 28/12: khách nào cũng phải có phiếu bán sản phẩm, khách về luôn không tư vấn thì chọn KQ_VE
  const KQ_VE = 'Khách về, không tư vấn';
  const oKqB = oTruong({id: 'dd_kq', nhan: 'Kết quả', kieu: 'chon', ds: ['Chốt', 'Không chốt', 'Hẹn lại', KQ_VE], bat: 1}, []);
  const oLyDo = oTruong({id: 'dd_ly_do', nhan: 'Lý do không chốt / hẹn lại', kieu: 'dai'}, []);
  const laBan = m => m === 'upsale' || m === 'san_pham', chotB = () => giaTri(oKqB) === 'Chốt', veB = () => giaTri(oKqB) === KQ_VE;
  const khoiTien = h('div', {}, khoiBa, oTru.khoi, oTruXe.khoi, oTong.khoi, oDaThu.khoi, oHt.khoi, khoiTich, oNo.khoi, oThuNo.khoi, oHen.khoi);
  const apMuc = () => {
    const m = oMuc.value;
    oDv.khoi.hidden = m !== 'upsale'; khoiSp.hidden = m !== 'san_pham'; khoiTk.hidden = m !== 'tai_kham'; khoiTien.hidden = m === 'tai_kham' || m === 'cong'; khoiCong.hidden = m !== 'cong'; khoiTep.hidden = m === 'cong';
    // phiếu công: gộp dịch vụ tư vấn vòng 1, vòng 2 và dịch vụ điều dưỡng bán thêm (kể cả bán trong lúc mổ)
    if (m === 'cong' && !oDvLam.value && cha) oDvLam.value = [lay(cha.dv?.nd, 'dich vu chot') || (cha.dv ? '' : lay(cha.nd, 'dich vu')), lay(cha.dv2?.nd, 'dich vu upsale', 'dich vu chot'), ...(cha.dd || []).filter(d => d.muc === 'upsale').map(d => lay(d.nd, 'dich vu ban'))].filter(Boolean).join(', ');
    for (const o of oKqB.el.options) if (o.value === KQ_VE) o.hidden = m !== 'san_pham';
    if (m !== 'san_pham' && veB()) oKqB.el.value = '';
    if (m === 'san_pham' && veB()) khoiSp.hidden = true;
    oKqB.khoi.hidden = !laBan(m); oLyDo.khoi.hidden = !laBan(m) || !giaTri(oKqB) || chotB();
    if (laBan(m) && !chotB()) khoiTien.hidden = true;
    for (const d of dongSp) d.gia.parentElement.hidden = laBan(m) && !!giaTri(oKqB) && !chotB(); // không chốt: chỉ tích món đã tư vấn + số lượng, không ghi tiền
    oTong.el.readOnly = m === 'san_pham' || m === 'upsale'; khoiBa.hidden = m !== 'upsale';
    veVong();
    if (m === 'san_pham') tinhTongSp();
    apNo();
  };
  oMuc.addEventListener('change', apMuc); oKqB.el.addEventListener('change', apMuc);

  const nut = h('button', {class: 'btn', type: 'button', text: 'Gửi'});
  // vị trí khách lúc gửi (chủ 27/12): bot báo "khách đang ở quầy / ở phòng 301"
  const oVt = h('input', {type: 'text', maxlength: 30, placeholder: 'Số phòng (VD 301) hoặc Quầy', autocomplete: 'off'});
  const khoiVt = h('div', {class: 'vt-khach'}, h('label', {class: 'o'}, 'Vị trí khách hiện tại', h('span', {class: 'bat', text: ' *'})),
    h('div', {class: 'hai'}, h('div', {}, oVt), h('button', {class: 'btn phu', type: 'button', text: 'Quầy', onclick: () => { oVt.value = 'Quầy'; oVt.dispatchEvent(new Event('input', {bubbles: true})); }})));
  // ---- sửa phiếu đã gửi: tạo bản mới, bản cũ giữ lại; quản lý xem ô nào đổi ----
  let suaX = null;
  const vungSua = h('div', {});
  const O_SUA = [oKqB, oLyDo, oDv, ...ba, oTru, oTruXe, oTong, oDaThu, oHt, oNo, oThuNo, oHen, oTinhTrang, oHenTk, oGhiChu], LA_TIEN = new Set([...ba, oTru, oTruXe, oTong, oDaThu, oNo]);
  const batSua = async x => {
    try {
      x.nd = x.nd || await giaiK(x.env_k);
      if (!x.nd) throw new Error('Không mở được phiếu này');
      if (!MUC[x.muc] || x.muc === 'cong') throw new Error('Phiếu này không sửa ở đây');
      chonKhach(null); veDs(); suaX = x; nhap?.tamDung(true);
      oMa.value = x.nd.ma_kh || ''; oMa.disabled = true; nutTim.disabled = true;
      oMuc.value = x.muc; oMuc.disabled = true;
      const tr = x.nd.truong || [];
      oKqB.el.value = tr.find(([n]) => n === 'Kết quả')?.[1] || 'Chốt'; apMuc();
      for (const o of O_SUA) {
        if (o === oKqB) continue;
        const v = tr.find(([n]) => n === o.f.nhan || (o === oDv && /^Dịch vụ (bán|đã tư vấn)$/.test(n)))?.[1] || '';
        o.el.value = LA_TIEN.has(o) ? (String(v).replace(/\D/g, '') ? Number(String(v).replace(/\D/g, '')).toLocaleString('vi-VN') : '') : v;
      }
      truCu = so(oTru) + so(oTruXe);
      if (x.muc === 'upsale' && so(oTong) && !ba.some(o => so(o))) oTienDv.el.value = (so(oTong) + truCu).toLocaleString('vi-VN');
      if (x.muc === 'san_pham') for (const d of dongSp) { const sp = (x.nd.sp || []).find(y => y.vt_id === d.v.id);
        d.tich.checked = !!sp; d.sl.value = sp ? String(sp.sl) : '1'; d.gia.value = sp ? Number(sp.tien).toLocaleString('vi-VN') : ''; d.tich.dispatchEvent(new Event('change')); }
      if (x.muc === 'tai_kham') { const co = new Set(String(tr.find(([n]) => n === 'Loại tái khám')?.[1] || '').split(', ')); for (const y of tichTk) y.c.checked = co.has(y.t); }
      noTay = !!oNo.el.value; oTich.checked = !!x.co_bill; ctDd.datTu(lay(x.nd, 'hinh thuc thu')); apMuc(); apTichDd();
      if (x.muc === 'san_pham') { const no = oNo.el.value; tinhTongSp(); if (noTay) oNo.el.value = no; }
      apNo();
      nut.textContent = 'Gửi bản sửa';
      vungSua.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Đang SỬA phiếu ${MUC[x.muc].toLowerCase()} ${x.nd.ma_kh} gửi ${ngayDep(x.ngay)} ${gioVN(x.luc)}${x.so_sua ? ` (đã sửa ${x.so_sua} lần)` : ''}.`}),
        h('div', {text: 'Sửa xong bấm "Gửi bản sửa". Bản cũ vẫn được giữ, quản lý xem được ô nào đã đổi. Ảnh, bill đã gửi giữ nguyên, chỉ chọn thêm nếu cần.'}),
        h('button', {type: 'button', class: 'btn phu', text: 'Huỷ sửa', onclick: () => location.reload()})));
      vungSua.scrollIntoView({behavior: 'smooth', block: 'start'});
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  const theSuaDs = () => {
    const ds = (dl.cua_toi || []).filter(x => x.buoc === 'dd' && MUC[x.muc] && x.muc !== 'cong').sort((a, b) => !!b.kt_lech - !!a.kt_lech), dsCong = cm ? dl.cong_cua_toi || [] : [];
    if (!ds.length && !dsCong.length) return null;
    const hang = [], oTimS = h('input', {placeholder: 'Tìm phiếu theo mã KH', inputmode: 'text'});
    oTimS.addEventListener('input', () => { const t = chuanMa(oTimS.value); for (const r of hang) r.el.hidden = !!t && !r.ma.includes(t); });
    const the = h('div', {class: 'the'}, h('h2', {text: 'Phiếu mình đã gửi (sửa được)'}), lechBao(ds),
      h('p', {class: 'm', text: 'Sửa được phiếu của chính mình trong ngày làm việc, và phiếu khách còn nợ / chưa có bill (tới khi thu xong). Phiếu ngày cũ khác báo quản lý. Phiếu công mổ sửa được trong ngày.'}), oTimS);
    for (const p of dsCong) {
      const ma = chuanMa(p.ma_kh || '?'), el = h('div', {class: 'pg-dong'}, h('b', {text: ma}), h('span', {class: 'm', text: ` · Phiếu công ${p.so} · ${gioVN(p.luc)}${p.so_sua ? ` · đã sửa ${p.so_sua} lần` : ''} `}),
        h('button', {type: 'button', class: 'btn phu', text: 'Sửa', onclick: () => batSuaCong(p)}));
      hang.push({el, ma}); the.append(el);
    }
    (async () => {
      for (const x of ds) {
        x.nd = x.nd || await giaiK(x.env_k).catch(() => null);
        const ma = chuanMa(x.nd?.ma_kh || '?'), cu = x.ngay !== dl.ngay;
        const el = h('div', {class: 'pg-dong'}, h('b', {text: ma}), h('span', {class: 'm', text: ` · ${MUC[x.muc]}${x.muc === 'upsale' && x.vong > 1 ? ' vòng ' + x.vong : ''} · ${cu ? ngayDep(x.ngay) + ' ' : ''}${gioVN(x.luc)}${x.so_sua ? ` · đã sửa ${x.so_sua} lần` : ''}${x.thu_sau && !x.da_thu_luc ? ' · ' + trangThaiThu(x) : ''} `}),
          h('button', {type: 'button', class: 'btn phu', text: 'Sửa', onclick: () => batSua(x)}), lechDong(x));
        hang.push({el, ma}); the.append(el);
      }
    })();
    return the;
  };
  const datLai = () => {
    for (const o of [oKqB, oLyDo, oDv, ...ba, oTru, oTruXe, oTong, oDaThu, oHt, oNo, oThuNo, oHen, oTinhTrang, oHenTk, oGhiChu]) o.el.value = ''; truCu = 0;
    oTich.checked = false; oVt.value = ''; ctDd.xoa(); apTichDd(); for (const x of tichTk) x.c.checked = false; oTep.value = ''; oAnhTk.value = ''; noTay = false;
    for (const d of dongSp) { d.tich.checked = false; d.sl.value = '1'; d.gia.value = ''; d.tt.textContent = ''; d.tich.dispatchEvent(new Event('change')); }
    apMuc();
  };
  nut.onclick = async () => {
    bao.replaceChildren();
    const nguoi = oTen.value.trim(), ma = chuanMa(oMa.value), m = oMuc.value, thieu = [];
    if (nguoi.length < 2) thieu.push('Tên điều dưỡng');
    if (!/^(KH|CTV)\d{3,8}$|^KH[A-Z]{1,3}\d{2,7}$/.test(ma)) thieu.push('Mã KH (dạng KH12345, CTV12345 hoặc TR2115): tích chọn khách hoặc gõ mã rồi bấm Tìm');
    const sp = [], chot = !laBan(m) || chotB();
    if (laBan(m) && !giaTri(oKqB)) thieu.push('Kết quả (chốt, không chốt hay hẹn lại)');
    if (m === 'upsale' && !giaTri(oDv)) thieu.push(chot ? 'Dịch vụ bán' : 'Dịch vụ đã tư vấn');
    if (m === 'san_pham' && !veB()) {
      const chon = dongSp.filter(d => d.tich.checked);
      if (!chon.length) thieu.push(chot ? 'Chưa tích sản phẩm nào' : 'Chưa tích sản phẩm nào: không chốt hay hẹn lại vẫn phải tích những sản phẩm đã tư vấn cho khách');
      for (const d of chon) {
        const sl = Number(String(d.sl.value).replace(',', '.'));
        if (!(sl > 0)) thieu.push(`${d.v.ten}: số lượng`); else if (chot && !soTien(d.gia.value)) thieu.push(`${d.v.ten}: thành tiền`);
        else sp.push({vt_id: d.v.id, ten: d.v.ten, dvt: d.v.dvt || '', sl, tien: soTien(d.gia.value)});
      }
    }
    if (m === 'cong' || !chot) { /* phiếu công, bán không chốt: không có phần tiền */ } else if (m !== 'tai_kham') {
      if (!so(oTong)) thieu.push(m === 'upsale' ? 'Tiền dịch vụ / xét nghiệm / phụ phí' : 'Tổng tiền');
      if (oTich.checked) { if (!so(oDaThu)) thieu.push('Chưa ghi số ở ô Đã thu (phải bằng tổng 3 ô Tiền mặt / Chuyển khoản / Quẹt thẻ)'); thieu.push(...ctDd.kiem(so(oDaThu), !!suaX?.co_bill)); }
      if (so(oNo) > 0 && !giaTri(oThuNo)) thieu.push('Thu nợ (thu trước khi làm, làm xong thu, về nhà thu hay hẹn ngày thu)');
      if (so(oNo) > 0 && giaTri(oThuNo) === 'Hẹn ngày thu' && !giaTri(oHen)) thieu.push('Chưa chọn NGÀY HẸN TRẢ nợ');
    } else if (m === 'tai_kham') {
      if (tichTk.length && !tichTk.some(x => x.c.checked)) thieu.push('Chưa tích LOẠI TÁI KHÁM');
      if (!oAnhTk.files.length && !suaX) thieu.push('Chưa chụp ẢNH TÁI KHÁM');
      if (!giaTri(oTinhTrang)) thieu.push('Tình trạng khi tái khám');
    }
    if (!suaX && !suaCong && !oVt.value.trim()) thieu.push('Vị trí khách hiện tại (số phòng hoặc Quầy), ô ngay trên nút Gửi');
    if (m === 'cong') return guiCong(nguoi, ma, thieu);
    if (thieu.length) return loiDs(bao, thieu);
    nut.disabled = true; nut.textContent = 'Đang mã hoá và gửi...';
    try {
      localStorage.setItem('bg_ten', nguoi);
      const truong = [['Việc', MUC[m]]];
      if (laBan(m)) truong.push(['Kết quả', giaTri(oKqB)]);
      if (m === 'upsale') truong.push([chot ? 'Dịch vụ bán' : 'Dịch vụ đã tư vấn', giaTri(oDv)]);
      if (m === 'san_pham' && !veB()) truong.push([chot ? 'Sản phẩm' : 'Sản phẩm đã tư vấn', sp.map(x => `${x.ten} x${x.sl}${x.dvt ? ' ' + x.dvt : ''}${chot ? ' = ' + vnd(x.tien) : ''}`).join('; ') || '(không ghi)']);
      if (!chot && giaTri(oLyDo)) truong.push([oLyDo.f.nhan, giaTri(oLyDo)]);
      if (m !== 'tai_kham' && chot) for (const o of [...(m === 'upsale' ? ba : []), oTru, oTruXe, oTong, oDaThu, oHt, oNo, oThuNo]) if (!o.khoi.hidden && giaTri(o)) truong.push([o.f.nhan, giaTri(o)]);
      if (m !== 'tai_kham' && chot && oTich.checked && ctDd.tong()) truong.push(['Hình thức thu', ctDd.moTa()]);
      if (chot && !oHen.khoi.hidden && giaTri(oHen)) truong.push([oHen.f.nhan, giaTri(oHen)]);
      if (m === 'tai_kham') truong.push(['Loại tái khám', tichTk.filter(x => x.c.checked).map(x => x.t).join(', ')]);
      if (m === 'tai_kham') for (const o of [oTinhTrang, oHenTk]) if (giaTri(o)) truong.push([o.f.nhan, giaTri(o)]);
      if (giaTri(oGhiChu)) truong.push([oGhiChu.f.nhan, giaTri(oGhiChu)]);
      const nd = {ma_kh: ma, nguoi_gui: nguoi, buoc: 'dd', muc: m, link: dl.ten, truong, ...(sp.length ? {sp} : {})};
      if (cha) nd[cha.buoc === 'le_tan' ? 'le_tan' : 'tele'] = {nguoi: cha.nguoi, luc: cha.luc};
      let suaMuc = null;
      if (suaX) {
        const cuT = suaX.nd.truong || [], ten = [...new Set([...cuT.map(([n]) => n), ...truong.map(([n]) => n)])];
        const laV = (ds, n) => String(ds.find(([k]) => k === n)?.[1] || '');
        const doi = ten.filter(n => laV(cuT, n) !== laV(truong, n)).map(n => [n, laV(cuT, n), laV(truong, n)]);
        const themTep = oTep.files.length + (oTich.checked ? ctDd.soTep() : 0) + (m === 'tai_kham' ? oAnhTk.files.length : 0);
        if (!doi.length && !themTep && !!oTich.checked === !!suaX.co_bill) throw new Error('Chưa đổi ô nào so với bản đã gửi.');
        for (const k of ['tele', 'le_tan']) if (suaX.nd[k] && !nd[k]) nd[k] = suaX.nd[k];
        nd.lich_su_sua = [...(suaX.nd.lich_su_sua || []), {luc: Date.now(), nguoi, doi, them_tep: themTep}];
        suaMuc = [...doi.map(([n]) => n), ...(themTep ? ['gửi thêm ' + themTep + ' tệp/ảnh'] : []), ...(!!oTich.checked !== !!suaX.co_bill ? ['tích đã thu / bill'] : [])];
      }
      const tep = [], bill = [];
      if (m === 'tai_kham') for (const f of oAnhTk.files) tep.push(await C.niemPhong({src: await tepThanhSrc(f), ten: 'Ảnh tái khám - ' + f.name}, pub));
      const billKt = [];
      if (m !== 'tai_kham' && chot && oTich.checked) for (const {f, ht} of ctDd.tep()) { const o = {src: await tepThanhSrc(f), ten: 'Bill điều dưỡng - ' + ht + ' - ' + f.name}; bill.push(await C.niemPhong(o, pub)); const k = await niemKt(o); if (k) billKt.push(k); }
      for (const f of oTep.files) { tep.push(await C.niemPhong({src: await tepThanhSrc(f), ten: f.name}, pub)); }
      if (tep.length > 8 || bill.length > 8) throw new Error('Tối đa 8 ảnh mỗi loại mỗi lần gửi');
      const coNo = chot && m !== 'tai_kham' && so(oNo) > 0;
      const coTien = chot && m !== 'tai_kham' && (oTich.checked || so(oDaThu) > 0 || /thu sau|ve nha/.test(khongDau(giaTri(oHt))) || coNo || so(oTong) > 0);
      const henThu = chot && !oHen.khoi.hidden && giaTri(oHen) || null;
      const r = await api('POST', '', {nguoi, ma_kh: ma, tien_bao: chot && m !== 'tai_kham' ? so(oDaThu) : 0, ht_bao: chot && m !== 'tai_kham' && oTich.checked ? ctDd.moTa() : '', bao: {ten: tenKh(cha), vt: oVt.value.trim(), ...(laBan(m) ? {kq: giaTri(oKqB)} : {})}, cha_id: cha ? cha.id : null, ...(suaX ? {sua_id: suaX.id, sua_muc: suaMuc} : {}), muc: m, tk_loai: m === 'tai_kham' ? tichTk.filter(x => x.c.checked).map(x => x.t) : [], sp: chot ? sp.map(x => ({vt_id: x.vt_id, sl: x.sl})) : [], co_tien: coTien, con_no: coNo, hen_thu: henThu, bill, bill_kt: billKt,
        dv_k: await maHoaK(m === 'san_pham' ? {san_pham: sp.map(x => `${x.ten} x${x.sl}`).join(', '), ...(chot ? {} : {khong_chot: giaTri(oKqB)})} : m === 'upsale' ? {dich_vu: lay(nd, 'dich vu ban', 'dich vu da tu van', 'dich vu'), ...(chot ? {} : {khong_chot: giaTri(oKqB)})} : {dich_vu: (lay(nd, 'dich vu') || '')}),
        tien: tienPhieu({buoc: 'dd', muc: m, nd, co_bill: bill.length > 0 || !!suaX?.co_bill}),
        env: await C.niemPhong(nd, pub), env_k: await maHoaK({...nd, tep: (suaX?.nd?.tep || 0) + tep.length}), tep});
      if (suaX) { sessionStorage.setItem('bg_bao', `Đã gửi bản sửa phiếu ${ma} lúc ${gioVN(Date.now())}. Bản cũ vẫn được giữ.`); location.reload(); return; }
      let loiKy = ''; if (ky.co()) try { await ky.gui(cha ? cha.id : r.id, ma, nguoi); loiKy = ' Đã gửi ảnh phiếu khách ký.'; } catch (e) { loiKy = ' Ảnh phiếu khách ký CHƯA gửi được (' + e.message + '), chụp lại ở mục Phiếu khách ký cần bổ sung.'; }
        const coBill = bill.length > 0, moi = {id: r.id, nguoi, luc: Date.now(), muc: m, nd, ...(r.vong ? {vong: r.vong} : {}), thu_sau: coTien ? 1 : 0, con_no: coNo ? 1 : 0, hen_thu: henThu, co_bill: coBill ? 1 : 0, ...(coTien && coBill && !coNo ? {da_thu_luc: Date.now(), da_thu_nguoi: nguoi} : {})};
      if (coTien && (!coBill || coNo)) (dl.cho_thu ||= []).push({...moi, ngay: dl.ngay});
      if (cha && dl.tele.includes(cha)) (cha.dd ||= []).push(moi); else (dl.dd_rieng ||= []).push(moi);
      nhap?.xoa(); chonKhach(null); datLai(); veDs(); veCho();
      bao.replaceChildren(h('div', {class: 'xong', text: `Đã gửi ${MUC[m].toLowerCase()}${m === 'upsale' && r.vong ? ' vòng ' + r.vong : ''} ${ma} lúc ${gioVN(Date.now())}.${m === 'san_pham' && chot ? ' Kho mini lễ tân đã trừ số lượng.' : !chot ? ' Đã lưu kết quả ' + giaTri(oKqB).toLowerCase() + ' vào log khách.' : ''}${coTien && coNo ? ' Khách CÒN NỢ: thu nốt thì bấm Xác nhận đã thu ở mục Thu công nợ.' : coTien && !coBill ? ' Chưa có bill nên CHƯA tính là đã thu.' : ''}${loiKy}`}));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nut.disabled = false; nut.textContent = suaX ? 'Gửi bản sửa' : 'Gửi'; }
  };

  // ---- sửa phiếu công (chủ 25/12): phiếu mới thay phiếu cũ, vật tư phiếu cũ cộng lại kho ----
  let suaCong = null;
  const batSuaCong = async p => {
    if (!cm) return;
    suaCong = p; suaX = null; nhap?.tamDung(true);
    oMa.value = p.ma_kh || ''; await timMa(); oMa.value = p.ma_kh || ''; oMa.disabled = true; nutTim.disabled = true;
    oMuc.value = 'cong'; oMuc.disabled = true; apMuc();
    oDvLam.value = p.dich_vu || ''; oDvLam.dispatchEvent(new Event('change')); oVao.value = p.gio_vao || ''; oRa.value = p.gio_ra || '';
    for (const el of hangCong.children) el.dat(el.vai ? '' : '', '');
    for (const c of p.cong || []) {
      const el = [...hangCong.children].find(e => e.vai && e.vai === c.vai && !e.lay().nguoi) || [...hangCong.children].find(e => !e.vai && !e.lay().vai && !e.lay().nguoi) || motCong('');
      el.dat(c.vai, c.nguoi);
    }
    for (const d of dongVt) d.sl.value = '';
    for (const x of p.dong || []) {
      let d = dongVt.find(y => y.vt_id === x.vt_id);
      if (!d) { const v = (cm.vt_khac || []).find(y => y.id === x.vt_id); if (!v) continue; vungVtThem.append(themVt(v)); d = dongVt[dongVt.length - 1]; }
      d.sl.value = String(x.sl);
    }
    oGhiChu.el.value = p.ghi_chu || '';
    nut.textContent = 'Gửi bản sửa';
    vungSua.replaceChildren(h('div', {class: 'loi'}, h('b', {text: `Đang SỬA phiếu công ${p.so} của ${p.ma_kh} gửi ${gioVN(p.luc)}${p.so_sua ? ` (đã sửa ${p.so_sua} lần)` : ''}.`}),
      h('div', {text: 'Sửa xong bấm "Gửi bản sửa". Phiếu cũ được huỷ, vật tư phiếu cũ cộng lại kho, phiếu mới tính công và trừ vật tư. Quản lý xem được cả 2 phiếu.'}),
      h('button', {type: 'button', class: 'btn phu', text: 'Huỷ sửa', onclick: () => location.reload()})));
    vungSua.scrollIntoView({behavior: 'smooth', block: 'start'});
  };
  const guiCong = async (nguoi, ma, thieu) => {
    const ds = [...hangCong.children].map(el => el.lay());
    const dong = dongVt.map(d => ({vt_id: d.vt_id, sl: d.sl.value.trim()})).filter(d => d.sl);
    if (!oDvLam.value.trim()) thieu.push('Dịch vụ đã làm');
    if (!ds.some(x => x.vai && x.nguoi)) thieu.push('Chọn ít nhất 1 người làm (phẫu thuật viên, phụ mổ...)');
    if (ds.some(x => x.nguoi && !x.vai)) thieu.push('Dòng cuối có tên người nhưng chưa ghi phân loại');
    if (dong.some(d => !(Number(d.sl.replace(',', '.')) > 0))) thieu.push('Số lượng vật tư phải là số');
    if (thieu.length) return loiDs(bao, thieu);
    nut.disabled = true; nut.textContent = 'Đang gửi phiếu công...';
    try {
      localStorage.setItem('bg_ten', nguoi);
      const r = await api('POST', '/cong', {nguoi, ma_kh: ma, bao: {ten: tenKh(cha), vt: oVt.value.trim()}, ...(suaCong ? {sua_id: suaCong.id} : {}), dich_vu: oDvLam.value.trim(), ngay: suaCong?.ngay || (cha?.ngay && cha.ngay < dl.ngay && (Date.parse(dl.ngay) - Date.parse(cha.ngay)) <= 7 * 864e5 ? cha.ngay : dl.ngay), gio_vao: oVao.value, gio_ra: oRa.value, cong: ds.filter(x => x.vai && x.nguoi), dong, ghi_chu: giaTri(oGhiChu) || ''});
      let loiKy = ''; if (ky.co()) { if (!cha) loiKy = ' Ảnh phiếu khách ký chưa gửi: chọn khách trong danh sách hoặc bấm Tìm mã rồi gửi lại ảnh.'; else try { await ky.gui(cha.id, ma, nguoi); loiKy = ' Đã gửi ảnh phiếu khách ký.'; } catch (e) { loiKy = ' Ảnh phiếu khách ký CHƯA gửi được (' + e.message + ').'; } }
      if (suaCong) { sessionStorage.setItem('bg_bao', `Đã gửi bản sửa phiếu công ${ma}: phiếu mới ${r.so} thay phiếu ${r.sua}.`); location.reload(); return; }
      nhap?.xoa(); oVt.value = ''; oDvLam.value = ''; oVao.value = ''; oRa.value = ''; for (const el of hangCong.children) el.querySelector('select').value = ''; for (const d of dongVt) d.sl.value = ''; oGhiChu.el.value = '';
      chonKhach(null); veDs();
      bao.replaceChildren(h('div', {class: 'xong', text: `Đã gửi phiếu công ${r.so} cho ${ma}: ${ds.filter(x => x.vai && x.nguoi).length} người làm, ${r.mon} món vật tư.${r.cho_duyet ? ' Đang chờ trưởng bộ phận duyệt.' : ''}${loiKy}`}));
    } catch (e) { bao.replaceChildren(h('div', {class: 'loi', text: e.message})); }
    finally { nut.disabled = false; nut.textContent = suaCong ? 'Gửi bản sửa' : 'Gửi'; }
  };

  // ---- chờ thu: phần điều dưỡng ghi tiền nhưng chưa có bill hoặc còn nợ ----
  const formDaThu = x => {
    const oTien = oTruong({id: 'ct_' + x.id, nhan: 'Số tiền đã thu (đồng)', kieu: 'so', bat: 1}, []);
    const oH = oTruong({id: 'cth_' + x.id, nhan: 'Hình thức', kieu: 'chon', ds: ['Chuyển khoản', 'Tiền mặt', 'Quẹt thẻ'], bat: 1}, []);
    const oHet = x.con_no ? oTruong({id: 'cte_' + x.id, nhan: 'Sau lần thu này', kieu: 'chon', ds: ['Đã thu đủ, hết nợ', 'Vẫn còn nợ'], bat: 1}, []) : null;
    const oB = h('input', {type: 'file', multiple: true, accept: 'image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx'}), tb = h('div', {}), n = h('button', {type: 'button', class: 'btn', text: 'Gửi xác nhận'});
    n.onclick = async () => {
      const nguoi = oTen.value.trim(), thieu = [];
      if (nguoi.length < 2) thieu.push('Tên điều dưỡng');
      if (!giaTri(oTien)) thieu.push('Số tiền đã thu');
      if (!giaTri(oH)) thieu.push('Hình thức');
      if (oHet && !giaTri(oHet)) thieu.push('Đã thu đủ hay vẫn còn nợ');
      if (!oB.files.length) thieu.push('Chưa gửi ẢNH BILL');
      if (thieu.length) return loiDs(tb, thieu);
      n.disabled = true; n.textContent = 'Đang gửi...';
      try {
        const hetNo = !oHet || giaTri(oHet) !== 'Vẫn còn nợ', noTruoc = soTien(x.thu && lay(x.thu, 'con no') || lay(x.nd, 'con no'));
        const nd = {ma_kh: x.nd?.ma_kh || '', nguoi_gui: nguoi, buoc: 'da_thu', link: dl.ten, truong: [['Xác nhận đã thu', `${MUC[x.muc] || 'điều dưỡng'} ${ngayDep(x.ngay)} của ${x.nguoi}`], ['Số tiền', giaTri(oTien)], ['Hình thức', giaTri(oH)], ...(x.con_no ? [['Còn nợ', vnd(hetNo ? 0 : Math.max(0, noTruoc - soTien(giaTri(oTien))))]] : [])]};
        const tep = [], billKt = []; for (const f of oB.files) { const o = {src: await tepThanhSrc(f), ten: f.name}; tep.push(await C.niemPhong(o, pub)); const k = await niemKt(o); if (k) billKt.push(k); }
        await api('POST', '/da-thu', {id: x.id, nguoi, tien_no: hetNo ? 0 : Math.max(0, noTruoc - soTien(giaTri(oTien))), tien_bao: soTien(giaTri(oTien)), ht_bao: `${giaTri(oH)} ${giaTri(oTien)} đ`, bao: {ma: x.nd?.ma_kh || '', ten: tenKh(x) || lay(x.cha, 'ho ten', 'ten khach')}, het_no: hetNo, env: await C.niemPhong(nd, pub), env_k: await maHoaK(nd), tep, bill_kt: billKt});
        if (hetNo) dl.cho_thu = dl.cho_thu.filter(y => y !== x); else Object.assign(x, {thu: nd, co_bill: 1});
        veCho(); bao.replaceChildren(h('div', {class: 'xong', text: `Đã xác nhận thu ${giaTri(oTien)} của ${nd.ma_kh}.`}));
      } catch (e) { tb.replaceChildren(h('div', {class: 'loi', text: e.message})); n.disabled = false; n.textContent = 'Gửi xác nhận'; }
    };
    return h('div', {class: 'bg-tele'}, oTien.khoi, oH.khoi, oHet?.khoi, h('label', {class: 'o'}, 'Ảnh bill / phiếu thu', h('span', {class: 'bat', text: ' *'})), oB, tb, n);
  };
  const veCho = () => {
    const ds = dl.cho_thu || [];
    vungCho.replaceChildren(ds.length ? h('div', {class: 'the'}, h('h2', {text: `Thu công nợ: khách chưa có bill hoặc còn nợ (${ds.length})`}),
      ds.map(x => { const v = h('div', {}); return h('div', {class: 'bg-kh'}, h('b', {text: `${x.nd?.ma_kh || '?'} · ${MUC[x.muc] || ''} · ${x.nguoi} · ${ngayDep(x.ngay)}`}),
        h('div', {class: 'bg-kq', text: [ketQuaDv({nd: x.nd}), trangThaiThu(x)].filter(Boolean).join(' · ')}),
        h('button', {type: 'button', class: 'btn phu', text: 'Thu công nợ', onclick: e => { e.target.hidden = true; v.replaceChildren(formDaThu(x)); }}), v); })) : '');
  };

  let theForm = null;
  $.replaceChildren(...[
    h('div', {class: 'the dau'}, h('h1', {text: 'Điều dưỡng'}), h('p', {class: 'm', text: `${dl.ten} · ngày làm việc ${ngayDep(dl.ngay)}`})),
    vungDs,
    theSuaDs(),
    theForm = h('div', {class: 'the'},
      vungNhap, vungSua,
      h('label', {class: 'o'}, 'Điều dưỡng', h('span', {class: 'bat', text: ' *'})), oTen,
      vungKh,
      h('label', {class: 'o'}, 'Mã khách hàng', h('span', {class: 'bat', text: ' *'})), h('div', {class: 'hai'}, h('div', {}, oMa), nutTim),
      h('label', {class: 'o'}, 'Việc làm cho khách'), oMuc,
      oKqB.khoi, oDv.khoi, khoiSp, khoiTk, oLyDo.khoi, khoiCong, khoiTien, oGhiChu.khoi,
      khoiTep, ky.el,
      bao, khoiVt, nut),
    vungCho, await theBoSung(kyX, () => oTen.value.trim())].filter(x => x != null && x !== false));
  apMuc(); veDs(); veCho();
  const daBao = sessionStorage.getItem('bg_bao'); if (daBao) { sessionStorage.removeItem('bg_bao'); bao.replaceChildren(h('div', {class: 'xong', text: daBao})); }
  // bản nháp (chủ 27/12): thoát ra vào lại vẫn còn phần đang điền dở + khách đang chọn
  nhap = taoNhap({goc: theForm, K: c.K, ten: 'bg-dd', bo: el => el === oTen, them: () => ({cha: cha?.id || null})});
  const nh = c.K ? await nhap.doc() : null;
  if (nh) {
    nhap.tamDung(true);
    let coKh = false;
    if (nh.t?.cha) { const x = (dl.tele || []).find(t => t.id === nh.t.cha); if (x) { chonKhach(x, true); veDs(); coKh = true; } }
    const n = nhap.dien(nh.v);
    nhap.tamDung(false);
    if (n || coKh) vungNhap.replaceChildren(baoNhap(h, nh.luc, () => nhap.xoa()));
  }
}
