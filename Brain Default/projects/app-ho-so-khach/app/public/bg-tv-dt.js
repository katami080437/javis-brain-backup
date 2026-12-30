// Tab "Doanh thu của tôi" cho tư vấn (chủ 27/12/2026): xem lại doanh thu mình chốt theo ngày hoặc theo tháng.
// Chỉ hiện mã khách, dịch vụ chốt và tiền. Không tên khách, không SĐT. Máy chủ gửi phiếu tư vấn (mã hoá) của chính link này, máy tư vấn giải mã.
// Doanh thu = Tiền dịch vụ + Tiền xét nghiệm + Phụ phí của phiếu tư vấn (theo ngày gửi phiếu, sang ngày lúc 0h).
import {chiaCua, chiaTien} from './chia-ds.js';
const vnd = n => (Number(n) || 0).toLocaleString('vi-VN') + ' đ';
const soT = v => Number(String(v || '').replace(/\D/g, '')) || 0;

export function moDoanhThuTv({el, h, api, giaiK, lay, khongDau, ngayDep, hom}) {
  const o = (nd, dau) => soT((nd?.truong || []).find(([n]) => khongDau(n).trim().startsWith(dau))?.[1]);
  const homNay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const oKieu = h('select', {}, h('option', {value: 'ngay', text: 'Theo ngày'}), h('option', {value: 'thang', text: 'Theo tháng'}));
  const oNgay = h('input', {type: 'date', value: homNay, max: homNay});
  const oThang = h('input', {type: 'month', value: homNay.slice(0, 7), max: homNay.slice(0, 7), hidden: true});
  const kq = h('div', {}), tieuDe = h('h2', {text: 'Doanh thu của tôi'});
  const tai = async () => {
    const thang = oKieu.value === 'thang';
    oNgay.hidden = thang; oThang.hidden = !thang;
    const tu = thang ? (oThang.value || homNay.slice(0, 7)) + '-01' : oNgay.value || homNay;
    const den = thang ? (oThang.value || homNay.slice(0, 7)) + '-31' : tu;
    kq.replaceChildren(h('p', {class: 'm', text: 'Đang tải và giải mã...'}));
    try {
      const r = await api('GET', `/tv-dt?tu=${tu}&den=${den}`);
      const dong = [];
      for (const d of r.ds) {
        const nd = await giaiK(d.env_k); if (!nd) continue;
        // lead (chủ 28/12): phiếu lễ tân tính Số tiền thu đầu vào, điều dưỡng bán dịch vụ tính như tư vấn
        const lt = d.buoc === 'le_tan', loaiPhi = lt ? lay(nd, 'loai phi thu') || 'Phí lễ tân' : '';
        const dv = lt ? 0 : o(nd, 'tien dich vu'), xn = lt ? 0 : o(nd, 'tien xet nghiem'), pp = lt ? 0 : o(nd, 'phu phi'), ltT = lt && !/khong thu/.test(khongDau(loaiPhi)) ? o(nd, 'so tien thu') : 0, tong = dv + xn + pp + ltT;
        if (!tong) continue;
        let ma = nd.ma_kh;
        if (!ma && d.cha_env) ma = (await giaiK(d.cha_env))?.ma_kh;
        const goc = {bp: d.buoc || 'dv', ma: String(ma || '?').toUpperCase(), chot: lt ? loaiPhi : lay(nd, 'dich vu chot', 'dich vu ban') || '-', ngay: d.ngay, luc: d.luc, stt: d.stt, no: d.con_no};
        // chia doanh số (chủ 30/12): tiền chia lấy từ Tiền dịch vụ; người giữ form còn phần lại, người hỗ trợ được phần chia
        const chia = d.buoc === 'le_tan' || d.buoc === 'dd' ? [] : (Array.isArray(d.chia) ? d.chia : chiaCua(nd));
        const tvTen = d.tv || '', phan = chia.length ? chiaTien(tvTen, chia, dv) : [[tvTen, dv]];
        if (d.ho_tro) { const t = (phan.slice(1).find(([n]) => n === d.ho_tro) || [, 0])[1]; if (t) dong.push({...goc, tv: 'TV ' + d.ho_tro, lt: 0, dv: t, xn: 0, pp: 0, tong: t, ht: tvTen || 'tư vấn khác'}); continue; }
        const [, dvMinh] = phan[0], daChia = phan.slice(1);
        dong.push({...goc, tv: (d.buoc === 'le_tan' ? 'Lễ tân ' : d.buoc === 'dd' ? 'Điều dưỡng ' : 'TV ') + tvTen, lt: ltT, dv: dvMinh, xn, pp, tong: tong - (dv - dvMinh), chia: daChia});
        if (r.lead) for (const [n, t] of daChia) dong.push({...goc, tv: 'TV ' + n, lt: 0, dv: t, xn: 0, pp: 0, tong: t, ht: tvTen || 'tư vấn khác'});
      }
      dong.sort((a, b) => b.luc - a.luc);
      const cong = (a, k) => a.reduce((s, x) => s + x[k], 0);
      const the = ds => ds.map(d => h('div', {class: 'pg-dong'},
        h('b', {text: `${d.ma} · ${d.chot}${r.lead ? ' · ' + d.tv : ''}`}),
        h('div', {class: 'm', text: `${ngayDep(d.ngay).slice(0, 5)}${d.bp === 'le_tan' ? ' · tiền đầu vào lễ tân' : ' · vòng ' + (d.stt || 1)}${d.xn || d.pp ? ` · dịch vụ ${vnd(d.dv)}${d.xn ? ', xét nghiệm ' + vnd(d.xn) : ''}${d.pp ? ', phụ phí ' + vnd(d.pp) : ''}` : ''}`}),
        d.ht ? h('div', {class: 'm', text: `Hỗ trợ ${d.ht} (chia doanh số)`}) : d.chia?.length ? h('div', {class: 'm', text: 'Đã chia: ' + d.chia.map(([n, t]) => `${n} ${vnd(t)}`).join(', ')}) : null,
        h('div', {}, h('b', {text: vnd(d.tong)}), d.no ? h('span', {class: 'loi', text: ' · khách còn nợ'}) : null)));
      const ngays = [...new Set(dong.map(d => d.ngay))];
      const tvs = r.lead ? [...new Set(dong.map(d => d.tv))].map(t => ({t, ds: dong.filter(d => d.tv === t)})).sort((a, b) => cong(b.ds, 'tong') - cong(a.ds, 'tong')) : [];
      tieuDe.textContent = r.lead ? 'Doanh thu toàn bộ (trừ sản phẩm)' : 'Doanh thu của tôi';
      const kt = r.kt, ngD = n => n.split('-').reverse().slice(0, 2).join('/');
      const theKt = kt ? h('div', {class: 'the'}, h('h2', {text: `Doanh thu cả tháng (kế toán): ${vnd(kt.tong)}`}),
        h('div', {class: 'm', text: `Từ ${ngD(kt.tu)} đến ${ngD(kt.den)} · ${kt.khach} lượt khách đến · theo phiếu thu kế toán (dịch vụ, phí khám, cọc), gồm cả những ngày trước khi tư vấn dùng form, không tính tiền bán sản phẩm.`}),
        kt.dv.length ? h('div', {class: 'm', text: 'Theo dịch vụ: ' + kt.dv.map(x => `${x.dv} ${vnd(x.dt)}`).join(' · ')}) : null,
        h('details', {}, h('summary', {text: 'Xem theo từng ngày'}), ...kt.ngay.slice().reverse().map(o => h('div', {class: 'pg-dong'}, h('b', {text: `${ngD(o.ngay)} · ${vnd(o.dt)}`}), h('span', {class: 'm', text: ` · ${o.khach} khách`}))))) : null;
      kq.replaceChildren(theKt,
        h('div', {class: 'the'}, h('h2', {text: `${kt ? 'Theo phiếu tư vấn trên form: ' : 'Tổng doanh thu: '}${vnd(cong(dong, 'tong'))}`}),
          h('div', {class: 'm', text: `${new Set(dong.map(d => d.ma)).size} khách · ${dong.length} phiếu · ${thang ? 'tháng ' + tu.slice(5, 7) + '/' + tu.slice(0, 4) : 'ngày ' + ngayDep(tu)}`}),
          h('div', {class: 'm', text: `${r.lead ? `Lễ tân đầu vào ${vnd(cong(dong, 'lt'))} · ` : ''}Tiền dịch vụ ${vnd(cong(dong, 'dv'))} · Xét nghiệm ${vnd(cong(dong, 'xn'))} · Phụ phí ${vnd(cong(dong, 'pp'))}`})),
        tvs.length ? h('div', {class: 'the'}, h('h2', {text: 'Theo từng người'}), ...tvs.map(x => h('div', {class: 'pg-dong'},
          h('b', {text: `${x.t} · ${vnd(cong(x.ds, 'tong'))}`}),
          h('div', {class: 'm', text: `${new Set(x.ds.map(d => d.ma)).size} khách · ${x.ds.length} phiếu · ${cong(x.ds, 'lt') ? 'đầu vào ' + vnd(cong(x.ds, 'lt')) : 'dịch vụ ' + vnd(cong(x.ds, 'dv'))}${cong(x.ds, 'xn') ? ', xét nghiệm ' + vnd(cong(x.ds, 'xn')) : ''}${cong(x.ds, 'pp') ? ', phụ phí ' + vnd(cong(x.ds, 'pp')) : ''}`})))) : null,
        !dong.length ? h('p', {class: 'm', text: 'Chưa có phiếu chốt có tiền trong thời gian này.'})
          : thang ? h('div', {}, ...ngays.map(n => { const ds = dong.filter(d => d.ngay === n);
            return h('div', {class: 'the'}, h('h2', {text: `${ngayDep(n)} · ${vnd(cong(ds, 'tong'))}`}), ...the(ds)); }))
          : h('div', {class: 'the'}, ...the(dong)),
        h('p', {class: 'm', text: r.lead ? 'Doanh thu = tiền lễ tân thu đầu vào + Tiền dịch vụ, xét nghiệm, phụ phí của tất cả tư vấn và điều dưỡng bán dịch vụ. Không tính tiền bán sản phẩm. Chỉ hiện mã khách và dịch vụ.' : 'Doanh thu = Tiền dịch vụ + Tiền xét nghiệm + Phụ phí trên phiếu tư vấn bạn gửi, trừ phần đã chia cho tư vấn hỗ trợ, cộng phần bạn được chia khi hỗ trợ người khác. Chỉ hiện mã khách và dịch vụ chốt.'}));
    } catch (e) { kq.replaceChildren(h('div', {class: 'loi', text: e.message})); }
  };
  for (const x of [oKieu, oNgay, oThang]) x.addEventListener('change', tai);
  el.replaceChildren(h('div', {class: 'the'}, tieuDe,
    h('div', {class: 'row'}, oKieu, ' ', oNgay, oThang)), kq);
  tai();
}
