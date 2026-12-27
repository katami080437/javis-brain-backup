// Tab "Doanh thu của tôi" cho tele cộng tác viên (chủ 27/12/2026):
// chỉ cộng ô "Tiền dịch vụ" của tư vấn vòng 1 + vòng 2. Không tính phí khám, xét nghiệm,
// phụ phí (giảm đau, bệnh truyền nhiễm, dụng cụ), sản phẩm, điều dưỡng bán thêm.
const vnd = n => (Number(n) || 0).toLocaleString('vi-VN') + ' đ';
const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0;

export function moDoanhThuCtv({el, h, api, giaiK, lay, khongDau, ngayDep, hom}) {
  const tienDv = nd => soT((nd?.truong || []).find(([n]) => khongDau(n).trim().startsWith('tien dich vu'))?.[1]);
  const oTu = h('input', {type: 'date', value: hom.slice(0, 8) + '01', max: hom});
  const oDen = h('input', {type: 'date', value: hom, max: hom});
  const kq = h('div', {});
  const tai = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      const r = await api('GET', `/ctv-dt?tu=${oTu.value}&den=${oDen.value}`);
      const dong = [];
      for (const x of r.ds) {
        const nd = await giaiK(x.env_k), ma = nd?.ma_kh || '?', ten = lay(nd, 'ho ten', 'ten khach');
        for (const d of x.dv) {
          const dnd = await giaiK(d.env_k), tien = tienDv(dnd);
          if (!tien) continue;
          dong.push({ma, ten, ngay: d.ngay, vong: d.vong, tien, no: d.con_no, dvTen: lay(dnd, 'dich vu chot', 'dich vu')});
        }
      }
      dong.sort((a, b) => b.ngay.localeCompare(a.ngay));
      const tong = dong.reduce((a, d) => a + d.tien, 0), soKh = new Set(dong.map(d => d.ma)).size;
      kq.replaceChildren(
        h('div', {class: 'the'}, h('h2', {text: `Tổng: ${vnd(tong)}`}),
          h('div', {class: 'm', text: `${soKh} khách · ${dong.length} phiếu tư vấn · từ ${ngayDep(r.tu)} đến ${ngayDep(r.den)}`}),
          h('p', {class: 'm', text: 'Chỉ tính tiền dịch vụ tư vấn chốt. Không tính phí khám, xét nghiệm, phụ phí (giảm đau, bệnh truyền nhiễm, dụng cụ), sản phẩm.'})),
        dong.length ? h('div', {class: 'the'}, dong.map(d => h('div', {class: 'pg-dong'},
          h('b', {text: `${d.ma} · ${d.ten || '-'}`}),
          h('div', {class: 'm', text: `${ngayDep(d.ngay)} · ${d.vong === 2 ? 'Vòng 2' : 'Tư vấn vòng 1'}${d.dvTen ? ' · ' + d.dvTen : ''}`}),
          h('div', {}, h('b', {text: vnd(d.tien)}), d.no ? h('span', {class: 'loi', text: ' · khách còn nợ'}) : null))))
          : h('p', {class: 'm', text: 'Chưa có khách nào làm dịch vụ trong khoảng ngày này.'}));
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  oTu.addEventListener('change', tai); oDen.addEventListener('change', tai);
  el.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Doanh thu của tôi'}),
    h('div', {class: 'row'}, h('label', {class: 'o'}, 'Từ ngày ', oTu), h('label', {class: 'o'}, ' Đến ngày ', oDen))), kq);
  tai();
}

// Tab "Khách hôm nay" cho tele CTV (chủ 27/12/2026): khách hẹn ngày đã chọn hoặc tới viện ngày đó,
// trạng thái đến, kết quả tư vấn, dịch vụ chốt, tiền dịch vụ được tính.
export function khachHomNayCtv({el, h, api, giaiK, lay, ngayDep, gioVN, hom}) {
  const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const tienDv = nd => soT((nd?.truong || []).find(([n]) => khongDau(n).trim().startsWith('tien dich vu'))?.[1]);
  const chuanNgay = v => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(v || '').trim().slice(0, 10); };
  const oNgay = h('input', {type: 'date', value: hom, max: hom});
  const kq = h('div', {});
  let goc = null;
  const nap = async () => {
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      const r = await api('GET', '/ctv-kh');
      goc = [];
      for (const x of r.ds) {
        const nd = await giaiK(x.env_k);
        const dv = []; for (const d of x.dv) dv.push({...d, nd: await giaiK(d.env_k)});
        goc.push({...x, nd, dv});
      }
      ve();
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  const ve = () => {
    const ngay = oNgay.value || hom;
    const ds = goc.filter(x => chuanNgay(lay(x.nd, 'ngay hen')) === ngay || x.lt?.ngay === ngay || x.dv.some(d => d.ngay === ngay)).map(x => {
      const dvN = x.dv.filter(d => d.ngay === ngay), cuoi = dvN[dvN.length - 1];
      const ketQua = cuoi ? (lay(cuoi.nd, 'ket qua') || 'đã tư vấn') : x.lt?.ngay === ngay ? 'đã đến, chờ tư vấn' : 'chưa đến';
      return {ma: x.nd?.ma_kh || '?', ten: lay(x.nd, 'ho ten', 'ten khach'), dichVu: lay(x.nd, 'dich vu'), gioHen: lay(x.nd, 'gio hen'),
        den: x.lt?.ngay === ngay ? gioVN(x.lt.luc) : '', ketQua, coDen: !!(x.lt?.ngay === ngay || dvN.length),
        chot: dvN.map(d => lay(d.nd, 'dich vu chot')).filter(Boolean).join(', '), tien: dvN.reduce((a, d) => a + tienDv(d.nd), 0), no: dvN.some(d => d.con_no)};
    }).sort((a, b) => (b.coDen - a.coDen) || String(a.gioHen).localeCompare(String(b.gioHen)));
    const den = ds.filter(d => d.coDen).length, chot = ds.filter(d => /chot lam|coc/.test(khongDau(d.ketQua))).length, tong = ds.reduce((a, d) => a + d.tien, 0);
    const mau = d => /khong chot/.test(khongDau(d.ketQua)) ? 'cho' : d.coDen ? 'ok' : 'cho';
    kq.replaceChildren(
      h('div', {class: 'the'}, h('h2', {text: `${ds.length} khách · ${den} đã đến · ${chot} chốt`}),
        h('div', {class: 'm', text: `Tiền dịch vụ được tính ngày ${ngayDep(ngay)}: ${vnd(tong)}`})),
      ds.length ? h('div', {class: 'the'}, ds.map(d => h('div', {class: 'pg-dong'},
        h('b', {text: `${d.ma} · ${d.ten || '-'}`}),
        h('div', {class: 'm', text: `${d.dichVu || '-'}${d.gioHen ? ' · hẹn ' + d.gioHen : ''}${d.den ? ' · đến ' + d.den : ''}`}),
        h('div', {}, h('span', {class: 'pg-tt ' + mau(d), text: d.ketQua}), d.chot ? h('span', {class: 'm', text: ' · chốt: ' + d.chot}) : null,
          d.tien ? h('b', {text: ' · ' + vnd(d.tien)}) : null, d.no ? h('span', {class: 'loi', text: ' · khách còn nợ'}) : null))))
        : h('p', {class: 'm', text: 'Không có khách nào hẹn hoặc đến ngày này.'}));
  };
  oNgay.addEventListener('change', () => goc && ve());
  el.replaceChildren(h('div', {class: 'the'}, h('h2', {text: 'Khách hôm nay'}),
    h('div', {class: 'row'}, h('label', {class: 'o'}, 'Ngày ', oNgay), h('button', {type: 'button', class: 'btn phu', text: 'Tải lại', onclick: nap})),
    h('p', {class: 'm', text: 'Khách bạn đã bàn giao có ngày hẹn hoặc tới viện đúng ngày này (60 ngày gần nhất).'})), kq);
  nap();
}
