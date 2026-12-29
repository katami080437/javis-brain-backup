// Hỏi AI của CEO (chủ 29/12/2026): hỏi tự do về khách, doanh thu, nhân sự, công việc.
// Vòng gọi công cụ chạy trên máy CEO: phiếu được giải mã tại đây rồi mới gửi phần cần thiết (không SĐT) lên máy chủ -> Gemini.
// Chỉ đọc: AI không sửa, xoá, gửi được gì.
export function moHoiAi({el, h, api, hom, SOAT, taiKhach, dongCua, tvTinh, NHAN, lay, gioVN, ddTom}) {
  const khongDau = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  const congN = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const ngayHop = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  const cat = (v, n = 400) => { const s = String(v ?? ''); return s.length > n ? s.slice(0, n) + '…' : s; };
  const laSdt = n => /sdt|so dien thoai|dien thoai|zalo|phone/.test(khongDau(n));
  const truongObj = nd => Object.fromEntries((nd?.truong || []).filter(([n, v]) => v !== '' && v != null && !laSdt(n)).map(([n, v]) => [n, cat(v)]));

  // tải nhiều khoảng 31 ngày (máy chủ cho tối đa 31 ngày / lần)
  const taiDai = async (tu, den) => {
    if (!ngayHop(tu) || !ngayHop(den)) throw new Error('Ngày phải dạng YYYY-MM-DD');
    if (den < tu) [tu, den] = [den, tu];
    const tran = congN(hom, 1); if (den > tran) den = tran;
    if (Date.parse(den) - Date.parse(tu) > 91 * 864e5) tu = congN(den, -91);
    const ds = [];
    for (let a = tu; a <= den; a = congN(a, 31)) { const b = congN(a, 30) < den ? congN(a, 30) : den; ds.push(await taiKhach(a, b)); }
    return {tu, den, ds};
  };
  const ga1 = g => ({loai: g.loai, luc: gioVN(g.luc), nhan_vien: g.nhan_vien || g.nguoi_gui || undefined, diem: g.diem ?? undefined, so_loi: g.so_loi ?? undefined, loi_nang: g.loi_nang || undefined,
    tom_tat: g.tom_tat ? cat(g.tom_tat, 500) : undefined, ket_qua: g.ket_qua ? cat(g.ket_qua, 300) : undefined,
    loi: (g.ds_loi || []).slice(0, 8).map(l => `${l.muc_do === 'nang' ? 'Nặng' : 'Nhẹ'}: ${l.quy_dinh}${l.giai_thich ? ' - ' + cat(l.giai_thich, 200) : ''}`), goi_y: (g.goi_y || []).slice(0, 4)});
  const chiTiet = d => {
    const x = d.goc, o = {};
    if (x) {
      o[x.buoc === 'tele' ? 'tele_ban_giao' : 'le_tan_nhan_thang'] = {nguoi: x.nguoi, luc: gioVN(x.luc), ...truongObj(x.nd)};
      if (x.lt && x.buoc === 'tele') o.le_tan = {nguoi: x.lt.nguoi, luc: gioVN(x.lt.luc), ...truongObj(x.lt.nd)};
      if (x.dv) o.tu_van_vong_1 = {nguoi: x.dv.nguoi, luc: gioVN(x.dv.luc), ...truongObj(x.dv.nd)};
      if (x.dv2) o.tu_van_vong_2 = {nguoi: x.dv2.nguoi, luc: gioVN(x.dv2.luc), ...truongObj(x.dv2.nd)};
      if (x.dd?.length) o.dieu_duong = x.dd.map(z => ({phieu: ddTom({...z, nd: null}).replace(/\s*\(.*$/, ''), nguoi: z.nguoi, luc: gioVN(z.luc), ...truongObj(z.nd)}));
      if (x.sp?.length) o.san_pham = x.sp.map(s => ({ngay: s.ngay, nguoi: s.nguoi, tong: s.tong, thu: s.thu, no: s.no}));
    }
    const rieng = [d.rieng, ...d.them].filter(Boolean);
    if (rieng.length) o.phieu_tu_van_nhap = rieng.map(z => ({vong: z.vong === 2 ? 2 : 1, nguoi: z.nguoi, luc: gioVN(z.luc), ...truongObj(z.nd)}));
    const ga = [...(x?.ga || []), ...rieng.flatMap(z => z.ga || [])];
    if (ga.length) o.ghi_am_chat = ga.map(ga1);
    return o;
  };
  const dongGon = d => ({ngay: d.ngay, ma: d.ma, ten: d.ten, dich_vu: d.dv || undefined, tele: d.tele, hen: d.hen || undefined, le_tan: d.lt || undefined, den_luc: d.den || undefined,
    tu_van_1: d.v1 || undefined, tu_van_2: d.v2 || undefined, ket_qua: NHAN[d.loai]?.[0] || d.kq, kq_tu_van: d.kq || undefined, dich_vu_chot: d.chot || undefined,
    bill_dv: d.bill || 0, san_pham: d.sp || undefined, da_thu: (d.thu || 0) + (d.spThu || 0), con_no: (d.no || 0) + (d.spNo || 0) || undefined, tai_kham: d.tk || undefined,
    chi_tiet_tien: d.ct ? cat(d.ct, 300) : undefined, dieu_duong: d.dd ? cat(d.dd, 200) : undefined});
  const tong = (dong, spR = []) => {
    const dem = f => dong.filter(d => d.loai === f).length, c = f => dong.reduce((a, d) => a + (d[f] || 0), 0);
    const spRT = spR.reduce((a, x) => a + x.tong, 0);
    return {tong_khach: dong.length, da_den: dong.filter(d => d.coDen).length, chot_lam: dem('chot'), coc: dem('coc'), khong_chot: dem('fail'), hen_lai: dem('hen'), chua_co_ket_qua: dem('cho'), chua_den: dem('chua'),
      tai_kham: dong.filter(d => d.tk).length, dt_dich_vu_bill: c('bill'), dt_san_pham: c('sp') + spRT, san_pham_ban_le_khong_gan_khach: spRT || undefined,
      da_thu: c('thu') + c('spThu') + spR.reduce((a, x) => a + x.thu, 0), con_no: c('no') + c('spNo') + spR.reduce((a, x) => a + x.no, 0)};
  };
  const CC = {
    async khach_hang({tu, den, tim}) {
      const t = await taiDai(tu, den), k = khongDau(String(tim || '').trim());
      const dong = t.ds.flatMap(r => dongCua(r, k)), spR = k ? [] : t.ds.flatMap(r => r.sp_rieng || []);
      const theoDv = {};
      for (const d of dong) { const o = theoDv[d.dv || '(chưa ghi)'] ||= {khach: 0, den: 0, chot: 0, coc: 0, fail: 0, bill: 0, sp: 0}; o.khach++; if (d.coDen) o.den++; if (d.loai === 'chot') o.chot++; if (d.loai === 'coc') o.coc++; if (d.loai === 'fail') o.fail++; o.bill += d.bill || 0; o.sp += d.sp || 0; }
      const MAX = 150, it = dong.length <= 8;
      return {tu: t.tu, den: t.den, tim: tim || undefined, tong: tong(dong, spR), theo_dich_vu: theoDv,
        so_dong: dong.length, dong: dong.slice(0, MAX).map(d => it ? {...dongGon(d), chi_tiet: chiTiet(d)} : dongGon(d)),
        ghi_chu: dong.length > MAX ? `Chỉ gửi ${MAX}/${dong.length} khách đầu; số tổng vẫn tính đủ. Muốn xem khách cụ thể thì lọc bằng tim.` : !it && dong.length ? 'Lọc còn từ 8 khách trở xuống sẽ có chi tiết từng phiếu và ghi âm.' : undefined};
    },
    async bao_cao_thang({thang, tat_ca_khoan}) {
      if (!/^\d{4}-\d{2}$/.test(String(thang || ''))) throw new Error('Tháng dạng YYYY-MM');
      const r = await api('GET', '/ceo/bao-cao?thang=' + thang + (tat_ca_khoan ? '&sp=1' : ''));
      const hs = r.cai_dat?.he_so || 1;
      return {thang: r.thang, tinh_den: r.den, ngay_qua: r.ngay_qua, so_ngay: r.so_ngay, con_ngay: r.con_ngay, he_so_chi_phi: hs, cach_tinh: tat_ca_khoan ? 'tất cả khoản (dịch vụ kế toán + sản phẩm)' : 'doanh thu dịch vụ theo phiếu thu kế toán',
        kpi: r.kpi, theo_ngay: (r.ngay_ds || []).map(n => ({ngay: n.ngay, chi_phi_ads: Math.round((n.chi_phi || 0) * hs), mess: n.mess, sdt: n.sdt, lich_hen: n.lich_hen, khach_den: n.khach_den, dt_dich_vu: n.doanh_thu, dt_san_pham: n.sp || 0})),
        theo_dich_vu: r.dv, theo_team: r.teams, tung_tele: r.tele, san_pham: r.sp, loi_nguon: {crm: r.nguon_tt?.crm?.loi || undefined, meta: r.nguon_tt?.meta?.loi || undefined}};
    },
    async tu_van({tu, den}) {
      const t = await taiDai(tu, den), ds = {};
      for (const r of t.ds) for (const x of tvTinh(r).ds) { const o = ds[x.ten] ||= {ten: x.ten, luot: 0, chot: 0, fail: 0, bill: 0, thu: 0, no: 0}; for (const f of ['luot', 'chot', 'fail', 'bill', 'thu', 'no']) o[f] += x[f]; }
      return {tu: t.tu, den: t.den, ghi_chu: 'chot = chốt làm + cọc; bill theo phiếu tư vấn, không gồm sản phẩm điều dưỡng', tu_van: Object.values(ds).sort((a, b) => b.bill - a.bill)};
    },
    async cong_viec({nguoi, chi_dang_lam}) {
      const r = await api('GET', '/ceo/viec'), k = khongDau(String(nguoi || '').trim());
      const gio = t => t ? new Date(t + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : undefined;
      const ds = r.ds.filter(v => (!k || khongDau(v.nhan_ten).includes(k) || khongDau(v.giao_ten).includes(k)) && (!chi_dang_lam || v.tt === 'lam'));
      return {bay_gio: gio(r.bay_gio), so_viec: ds.length, viec: ds.slice(0, 200).map(v => ({tieu_de: v.tieu_de, mo_ta: v.mo_ta ? cat(v.mo_ta, 200) : undefined, giao: v.giao_ten, nhan: v.nhan_ten, han: gio(v.han),
        trang_thai: v.tt === 'lam' ? (v.han < r.bay_gio ? 'QUÁ HẠN' : 'đang làm') : v.tt === 'xong' ? 'đã xong' : v.tt === 'huy' ? 'đã huỷ' : v.tt, tien_do: v.tien_do,
        xong_luc: gio(v.xong_luc), xin_gia_han_den: gio(v.gh_han), ly_do_gia_han: v.gh_ly || undefined}))};
    }
  };
  const TEN_CC = {khach_hang: 'danh sách khách', bao_cao_thang: 'báo cáo tháng', tu_van: 'phòng tư vấn', cong_viec: 'công việc'};

  // ---- giao diện ----
  if (!document.getElementById('ceo-ai-css')) document.head.append(Object.assign(document.createElement('style'), {id: 'ceo-ai-css', textContent: `
.ai-ds{display:flex;flex-direction:column;gap:8px;margin:8px 0}
.ai-tin{padding:9px 12px;border-radius:12px;max-width:92%;line-height:1.45;overflow-wrap:anywhere}
.ai-tin.toi{align-self:flex-end;background:#1b4f8a;color:#fff}
.ai-tin.ai{align-self:flex-start;background:#f1f5fa;border:1px solid #dbe4ee}
.ai-tin.ai ul{margin:4px 0;padding-left:18px}.ai-tin.ai p{margin:4px 0}
.ai-tin.dang{color:#5b6b7c;font-style:italic}
.ai-goi{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.ai-goi button{font-size:13px;padding:5px 10px;border-radius:14px;border:1px solid #ccd6e2;background:#fff;cursor:pointer}
.ai-nhap{display:flex;gap:6px;position:sticky;bottom:0;background:#fff;padding:8px 0}
.ai-nhap textarea{flex:1;min-height:44px;max-height:140px;resize:vertical;font:inherit;padding:8px;border-radius:10px;border:1px solid #ccd6e2}`}));
  const $ds = h('div', {class: 'ai-ds'});
  const oNhap = h('textarea', {placeholder: SOAT ? 'Chế độ soát không hỏi AI được' : 'Hỏi gì cũng được, ví dụ: khách Nguyễn Văn A hôm qua chốt bao nhiêu?', rows: 2, disabled: !!SOAT});
  const nutGui = h('button', {type: 'button', class: 'btn', text: 'Gửi', disabled: !!SOAT});
  const $con = h('span', {class: 'm'});
  let hoi = [], dang = false;

  // markdown tối giản -> DOM (không dùng innerHTML)
  const dongMd = s => { const ra = []; const re = /\*\*([^*]+)\*\*/g; let i = 0, m; while ((m = re.exec(s))) { if (m.index > i) ra.push(s.slice(i, m.index)); ra.push(h('b', {text: m[1]})); i = re.lastIndex; } if (i < s.length) ra.push(s.slice(i)); return ra; };
  const veMd = txt => {
    const khoi = []; let ul = null;
    for (const raw of String(txt).replace(/\r/g, '').split('\n')) {
      const l = raw.trimEnd(), b = /^\s*[-*•]\s+(.*)$/.exec(l), hd = /^#{1,6}\s+(.*)$/.exec(l);
      if (b) { if (!ul) { ul = h('ul', {}); khoi.push(ul); } ul.append(h('li', {}, ...dongMd(b[1]))); continue; }
      ul = null;
      if (!l.trim()) continue;
      khoi.push(hd ? h('p', {}, h('b', {text: hd[1].replace(/\*\*/g, '')})) : h('p', {}, ...dongMd(l)));
    }
    return khoi;
  };
  const tin = (loai, ...noi) => { const x = h('div', {class: 'ai-tin ' + loai}, ...noi); $ds.append(x); x.scrollIntoView({block: 'nearest'}); return x; };
  // giữ cuộc hỏi gọn: kết quả công cụ của các câu trước thay bằng ghi chú ngắn
  const gonLai = () => {
    let cuoiHoi = -1; hoi.forEach((c, i) => { if (c.role === 'user' && c.parts.some(p => p.text !== undefined)) cuoiHoi = i; });
    hoi = hoi.map((c, i) => i < cuoiHoi && c.role === 'user' && c.parts.some(p => p.functionResponse)
      ? {role: 'user', parts: c.parts.map(p => p.functionResponse ? {functionResponse: {...p.functionResponse, response: {ghi_chu: 'kết quả của câu hỏi trước đã lược bớt, cần số thì gọi lại công cụ'}}} : p)} : c);
  };
  const gui = async (cau) => {
    cau = String(cau || '').trim(); if (!cau || dang) return;
    dang = true; nutGui.disabled = true; oNhap.value = '';
    tin('toi', cau);
    const cho = tin('ai dang', 'Đang nghĩ...');
    hoi.push({role: 'user', parts: [{text: cau}]}); gonLai();
    try {
      for (let vong = 0; vong < 8; vong++) {
        const r = await api('POST', '/ceo/ai', {contents: hoi});
        $con.textContent = `Còn ${r.con_luot} lượt hôm nay`;
        hoi.push(r.content);
        const goi = r.content.parts.filter(p => p.functionCall);
        if (!goi.length) {
          const chu = r.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('\n').trim();
          cho.className = 'ai-tin ai'; cho.replaceChildren(...(chu ? veMd(chu) : [h('p', {text: '(AI không trả lời, anh hỏi lại cách khác)'})]));
          if (r.nguon?.length) cho.append(h('p', {class: 'm'}, 'Nguồn web: ', ...r.nguon.flatMap((x, i) => [i ? ' · ' : '', /^https:\/\//.test(x.url) ? h('a', {href: x.url, target: '_blank', rel: 'noopener noreferrer', text: x.ten}) : x.ten])));
          return;
        }
        const tra = [];
        for (const p of goi) {
          const {name, args = {}} = p.functionCall;
          cho.textContent = `Đang tra ${TEN_CC[name] || name}${args.tu ? ` ${args.tu}${args.den && args.den !== args.tu ? ' đến ' + args.den : ''}` : args.thang ? ' ' + args.thang : ''}${args.tim ? ` "${args.tim}"` : ''}...`;
          let response;
          try { response = CC[name] ? await CC[name](args) : {loi: 'Không có công cụ ' + name}; } catch (e) { response = {loi: e.message}; }
          tra.push({functionResponse: {...(p.functionCall.id ? {id: p.functionCall.id} : {}), name, response}});
        }
        hoi.push({role: 'user', parts: tra});
      }
      cho.className = 'ai-tin ai'; cho.textContent = 'AI tra quá nhiều bước mà chưa ra kết quả, anh hỏi cụ thể hơn (ngày, tên khách...).';
    } catch (e) {
      cho.className = 'ai-tin ai'; cho.replaceChildren(h('div', {class: 'loi', text: e.message}));
      // bỏ phần dở dang để câu sau hỏi lại sạch
      while (hoi.length && !(hoi[hoi.length - 1].role === 'model' && !hoi[hoi.length - 1].parts.some(p => p.functionCall))) hoi.pop();
    } finally { dang = false; nutGui.disabled = !!SOAT; oNhap.focus(); }
  };
  nutGui.onclick = () => gui(oNhap.value);
  oNhap.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); gui(oNhap.value); } });
  const goiY = ['Hôm nay bao nhiêu khách, chốt bao nhiêu, doanh thu bao nhiêu?', 'Tháng này doanh thu, chi phí ads / doanh thu thế nào?', 'Tele nào tháng này kém nhất, vì sao?', 'Việc nào đang quá hạn?'];
  el.replaceChildren(
    h('div', {class: 'the dau'}, h('h1', {text: 'Hỏi AI'}),
      h('p', {class: 'm', text: 'Hỏi tự do về khách, doanh thu, tele, tư vấn, công việc. AI tự tra số trong app rồi trả lời, chỉ đọc, không sửa gì. Số điện thoại được che trước khi gửi sang AI (Gemini).'}),
      h('div', {style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap'}, h('button', {type: 'button', class: 'btn phu', text: 'Hỏi mới', onclick: () => { if (dang) return; hoi = []; $ds.replaceChildren(); }}), $con)),
    h('div', {class: 'the'},
      h('div', {class: 'ai-goi'}, ...goiY.map(g => h('button', {type: 'button', text: g, disabled: !!SOAT, onclick: () => gui(g)}))),
      $ds, h('div', {class: 'ai-nhap'}, oNhap, nutGui)));
}
