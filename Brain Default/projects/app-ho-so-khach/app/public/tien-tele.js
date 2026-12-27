// Tiền khách cho tele (chủ 27/12/2026): lấy từ phiếu lễ tân + tư vấn của khách tele bàn giao, chia 2 khoản để sau tính lương tele.
//  - Tiền dịch vụ = Tiền dịch vụ tư vấn (vòng 1 + 2) + tiền lễ tân thu (phí khám/cọc/đầu vào/combo) - ô "Trừ tiền cọc - khám" của tư vấn
//    (tư vấn đã trừ phần lễ tân thu khỏi bill thì không cộng 2 lần), trừ thêm ô "Trừ tiền xe" (27/12)
//  - Phụ phí = Tiền xét nghiệm + Phụ phí (giảm đau, bệnh truyền nhiễm, dụng cụ)
//  - Tổng = Tiền dịch vụ + Phụ phí
const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const so = v => Number(String(v || '').replace(/\D/g, '')) || 0;
const o = (nd, dau) => so((nd?.truong || []).find(([n]) => kd(n).startsWith(dau))?.[1]);
const oCo = (nd, t) => (nd?.truong || []).find(([n]) => kd(n).includes(t))?.[1] || '';
export const vndT = n => (Number(n) || 0).toLocaleString('vi-VN') + ' đ';

// lt: danh sách nội dung phiếu lễ tân, dv: danh sách nội dung phiếu tư vấn (đã giải mã)
// điều dưỡng bán thêm (chủ 27/12): vẫn tính cho tele, trừ sản phẩm. Phiếu chỉ có 1 ô Tổng tiền (đã trừ cọc - khám),
// nên chia theo nhóm dịch vụ tích chọn: toàn món nhóm Xét nghiệm / Giảm đau / Phí dụng cụ -> Phụ phí, có món dịch vụ -> Tiền dịch vụ.
let NHOM_PP = new Set();
export function datDanhMuc(dm) { NHOM_PP = new Set((dm || []).filter(n => /xet nghiem|giam dau|dung cu/.test(kd(n.nhom))).flatMap(n => (n.ds || []).map(kd))); }
const laPp = ten => NHOM_PP.has(kd(ten)) || /^(xn |phi dung cu)|giam dau/.test(kd(ten));
export function chiaTien(lt, dv, dd = []) {
  let kham = 0, dichVu = 0, tru = 0, xe = 0, xn = 0, pp = 0, ddDv = 0, ddPp = 0;
  for (const nd of dd.filter(Boolean)) {
    const tien = o(nd, 'tong tien'), mon = String(oCo(nd, 'dich vu ban') || '').split(/,\s*/).filter(Boolean);
    // phiếu mới (27/12) tách 3 ô như tư vấn: xét nghiệm + phụ phí vào Phụ phí, phần còn lại của Tổng vào Tiền dịch vụ
    const ppTach = o(nd, 'tien xet nghiem') + o(nd, 'phu phi');
    if (o(nd, 'tien dich vu') || ppTach) { ddPp += Math.min(ppTach, tien); ddDv += Math.max(0, tien - ppTach); }
    else if (mon.length && mon.every(laPp)) ddPp += tien; else ddDv += tien;
  }
  for (const nd of lt.filter(Boolean)) if (!/khong thu/.test(kd(oCo(nd, 'loai phi')))) kham += o(nd, 'so tien');
  for (const nd of dv.filter(Boolean)) { dichVu += o(nd, 'tien dich vu'); tru += so(oCo(nd, 'tru tien coc') || oCo(nd, 'tru coc') || oCo(nd, 'tru phi le tan')); xe += so(oCo(nd, 'tru tien xe')); xn += o(nd, 'tien xet nghiem'); pp += o(nd, 'phu phi'); }
  const tienDv = Math.max(0, dichVu + kham - tru - xe) + ddDv, phuPhi = xn + pp + ddPp;
  return {kham, dichVu, tru, xe, xn, pp, ddDv, ddPp, tienDv, phuPhi, tong: tienDv + phuPhi};
}
export const chiTiet = t => [t.dichVu ? `dịch vụ ${vndT(t.dichVu)}` : '', t.kham ? `lễ tân thu ${vndT(t.kham)}` : '', t.tru ? `tư vấn đã trừ cọc/khám ${vndT(t.tru)}` : '',
  t.xn ? `xét nghiệm ${vndT(t.xn)}` : '', t.pp ? `giảm đau, truyền nhiễm, dụng cụ ${vndT(t.pp)}` : ''].filter(Boolean).join(' · ');

// dòng tiền dưới mỗi khách trong danh sách Bàn giao của tele
export function dongTien(h, lt, dv, dd) {
  const t = chiaTien(lt, dv, dd);
  if (!t.tong) return null;
  return h('div', {class: 'bg-kq tien-tele'}, h('b', {text: `Tiền dịch vụ ${vndT(t.tienDv)} · Phụ phí ${vndT(t.phuPhi)} · Tổng ${vndT(t.tong)}`}));
}

// tab "Tháng của tôi": chọn tháng, list khách bàn giao + tiền 2 khoản + tổng, so với KPI tháng (chủ 27/12)
export function moThangTele({el, h, api, giaiK, lay, ngayDep, hom, dm}) {
  datDanhMuc(dm);
  const kdx = s => kd(s);
  const oTh = h('input', {type: 'month', value: hom.slice(0, 7), max: hom.slice(0, 7)});
  const kq = h('div', {});
  const pt = (a, b) => b ? ` (${Math.round(a * 100 / b)}%)` : '';
  const tai = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      const r = await api('GET', `/tele-thang?thang=${oTh.value || hom.slice(0, 7)}`);
      const tu = r.thang + '-01', den = r.thang + '-31', trong = d => d >= tu && d <= den;
      const dong = [];
      for (const x of r.ds) {
        const nd = await giaiK(x.env_k), lt = [], dv = [], ltT = [], dvT = [], ddT = [];
        for (const c of x.con) { const cn = await giaiK(c.env_k); if (c.buoc === 'dd') { if (trong(c.ngay)) ddT.push(cn); continue; } (c.buoc === 'le_tan' ? lt : dv).push(cn); if (trong(c.ngay)) (c.buoc === 'le_tan' ? ltT : dvT).push(cn); }
        const t = chiaTien(ltT, dvT, ddT), kqTv = dv.map(d => lay(d, 'ket qua')).filter(Boolean).pop() || '';
        const tt = dv.length ? (kqTv || 'đã tư vấn') : lt.length ? 'đã đến, chưa tư vấn' : 'chưa đến';
        dong.push({ma: nd?.ma_kh || '?', ten: lay(nd, 'ho ten', 'ten khach'), dichVu: lay(nd, 'dich vu'), ngay: x.ngay, den: lt.length > 0 || dv.length > 0,
          bgThang: trong(x.ngay), chot: dv.map(d => lay(d, 'dich vu chot')).filter(Boolean).join(', '), tt, t, no: x.con.some(c => c.con_no)});
      }
      dong.sort((a, b) => b.ngay.localeCompare(a.ngay));
      const cong = k => dong.reduce((a, d) => a + d.t[k], 0), bg = dong.filter(d => d.bgThang).length, den2 = dong.filter(d => d.bgThang && d.den).length;
      const chot = dong.filter(d => d.t.dichVu > 0).length, tong = cong('tong'), kp = r.kpi;
      const mau = d => /khong chot/.test(kdx(d.tt)) ? 'cho' : d.den ? 'ok' : 'cho';
      kq.replaceChildren(
        h('div', {class: 'the'}, h('h2', {text: `Tháng ${r.thang.slice(5)}/${r.thang.slice(0, 4)}: ${vndT(tong)}${kp?.ds ? ' / KPI ' + vndT(kp.ds) + pt(tong, kp.ds) : ''}`}),
          h('div', {}, h('b', {text: `Tiền dịch vụ ${vndT(cong('tienDv'))}`}), h('span', {text: ` · Phụ phí ${vndT(cong('phuPhi'))} · Tổng ${vndT(tong)}`})),
          h('div', {class: 'm', text: `Bàn giao ${bg} khách · đã đến ${den2}${kp?.khach ? ' / KPI ' + kp.khach + ' khách' + pt(den2, kp.khach) : ''} · ${chot} khách có tiền dịch vụ`}),
          !kp ? h('p', {class: 'm', text: 'Chưa thấy KPI tháng này của bạn (quản lý chưa nhập, hoặc tên trong KPI khác tên link).'}) : null,),
        dong.length ? h('div', {class: 'the'}, dong.map(d => h('div', {class: 'pg-dong'},
          h('b', {text: `${d.ma} · ${d.ten || '-'}`}),
          h('div', {class: 'm', text: `Bàn giao ${ngayDep(d.ngay)}${d.dichVu ? ' · ' + d.dichVu : ''}${d.chot ? ' · chốt: ' + d.chot : ''}`}),
          h('div', {}, h('span', {class: 'pg-tt ' + mau(d), text: d.tt}),
            d.t.tong ? [h('span', {text: ` · Dịch vụ ${vndT(d.t.tienDv)} · Phụ phí ${vndT(d.t.phuPhi)} · `}), h('b', {text: `Tổng ${vndT(d.t.tong)}`})] : null,
            d.no ? h('span', {class: 'loi', text: ' · khách còn nợ'}) : null))))
          : h('p', {class: 'm', text: 'Tháng này chưa có khách nào.'}));
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  oTh.addEventListener('change', tai);
  el.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Tháng của tôi'}),
    h('div', {class: 'row'}, h('label', {class: 'o'}, 'Tháng ', oTh), h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: tai})),
    h('p', {class: 'm', text: 'Danh sách khách bạn bàn giao, kết quả và tiền lễ tân, tư vấn ghi về, so với KPI tháng.'})), kq);
  tai();
}
