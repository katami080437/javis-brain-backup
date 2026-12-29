// Đọc file .xlsx ngay trên máy (không thư viện ngoài, không gửi file đi đâu): trả [{ten, dong: [[ô...]]}]
const u16 = (b, i) => b[i] | (b[i + 1] << 8), u32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;

async function giaiNen(buf) {
  const b = new Uint8Array(buf), td = new TextDecoder();
  let e = b.length - 22;
  while (e >= 0 && u32(b, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File không phải .xlsx');
  const n = u16(b, e + 10);
  let p = u32(b, e + 16);
  const tep = new Map();
  for (let i = 0; i < n; i++) {
    const kieu = u16(b, p + 10), nen = u32(b, p + 20), lt = u16(b, p + 28), lx = u16(b, p + 30), lc = u16(b, p + 32), off = u32(b, p + 42);
    const ten = td.decode(b.subarray(p + 46, p + 46 + lt));
    p += 46 + lt + lx + lc;
    tep.set(ten, async () => {
      const d = off + 30 + u16(b, off + 26) + u16(b, off + 28), raw = b.subarray(d, d + nen);
      if (kieu === 0) return td.decode(raw);
      if (kieu !== 8) throw new Error('Kiểu nén không hỗ trợ');
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    });
  }
  return tep;
}
const cot = ref => { let c = 0; for (const ch of ref.replace(/\d+/g, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };

export async function docXlsx(file) {
  const tep = await giaiNen(await file.arrayBuffer()), xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const doc = async ten => tep.has(ten) ? xml(await tep.get(ten)()) : null;
  const ss = await doc('xl/sharedStrings.xml');
  const chuoi = ss ? [...ss.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = await doc('xl/workbook.xml'), rel = await doc('xl/_rels/workbook.xml.rels');
  const dich = new Map([...rel.getElementsByTagName('Relationship')].map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const kq = [];
  for (const s of wb.getElementsByTagName('sheet')) {
    let t = dich.get(s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    if (!t) continue;
    t = t.replace(/^\/?xl\//, '').replace(/^\//, '');
    const x = await doc('xl/' + t);
    if (!x) continue;
    const dong = [];
    for (const r of x.getElementsByTagName('row')) {
      const hang = [];
      for (const c of r.getElementsByTagName('c')) {
        const ty = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent;
        let gt = '';
        if (ty === 's') gt = chuoi[+v] ?? '';
        else if (ty === 'inlineStr') gt = [...c.getElementsByTagName('t')].map(z => z.textContent).join('');
        else if (v != null) gt = ty === 'str' || ty === 'b' || ty === 'e' ? v : Number(v);
        hang[cot(c.getAttribute('r'))] = gt;
      }
      dong[+r.getAttribute('r') - 1] = hang;
    }
    kq.push({ten: s.getAttribute('name'), dong: Array.from(dong, d => d || [])});
  }
  return kq;
}

// Bảng HỒ SƠ CSKH cũ: gom dòng theo khách (mã KH, không có mã thì SĐT, không có SĐT thì tên + ngày). Không lấy cột tiền.
export async function docHoSoCs(files, chuanSo, khongDau) {
  const kd = v => khongDau(v).replace(/\s+/g, ' ').trim();
  const SO = /(?:\+?84|\b0)(?:[\s.-]?\d){8,10}\b/g, TIEN = /\d[\d.,]*\s*(?:k|tr|triệu|trieu|đ|vnđ|vnd|nghìn|ngàn|nghin|ngan)(?![a-zà-ỹ])|\d{1,3}(?:[.,]\d{3}){1,}/gi;
  const tx = v => (typeof v === 'number' ? String(v) : String(v ?? '')).replace(SO, '***').replace(TIEN, '***').replace(/\s+/g, ' ').trim().slice(0, 300);
  const nhom = new Map(), soMa = new Map(), dem = {tab: [], dong: 0};
  for (const f of files) {
    const nam = +(f.name.match(/20\d\d/) || [new Date().getFullYear()])[0];
    let tabs; try { tabs = await docXlsx(f); } catch (e) { throw new Error(`${f.name}: ${e.message}`); }
    for (const t of tabs) {
      const tn = kd(t.ten);
      if (/\btk\b/.test(tn) || !(/\bkh\s*t?\s*\d/.test(tn) || /ho so kh\b/.test(tn))) continue;
      const hi = t.dong.slice(0, 8).findIndex(r => r.some(c => kd(c) === 'ten kh' || kd(c).startsWith('ten kh')));
      if (hi < 0) continue;
      const hd = t.dong[hi], sub = t.dong[hi + 1] || [];
      const coSub = sub.some(c => /^(tvv|y ta|dd|bac si|bs|ngay|noi dung|thai do)$/.test(kd(c)));
      const thang = +((tn.match(/(\d{1,2})\s*$/) || [])[1] || 0);
      const ngayOf = v => {
        if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10);
        const m = String(v ?? '').match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{2,4}))?/); if (!m) return '';
        let y = m[3] ? +m[3] : nam; if (y < 100) y += 2000;
        if (!m[3] && thang && +m[2] > thang + 1 && thang < 3) y--; // tab tháng 1-2, ghi ngày tháng 12 năm trước
        const d = new Date(Date.UTC(y, +m[2] - 1, +m[1]));
        return d.getUTCMonth() === +m[2] - 1 && y > 2015 && y < 2100 ? d.toISOString().slice(0, 10) : '';
      };
      // cột theo tên: mốc chăm sóc (24H, 3D, 7D, CẮT CHỈ, 1 THÁNG...) gom các cột không tên phía sau
      const cot = {}, nhomCot = []; let cur = null;
      const W = Math.max(hd.length, sub.length);
      for (let c = 0; c < W; c++) {
        const l = kd(hd[c]);
        if (!l) { if (cur) cur.cols.push(c); continue; }
        cur = null;
        if (l.includes('cskh')) cot.cskh = c;
        else if (l.startsWith('ngay lam')) cot.ngay = c;
        else if (l.startsWith('ma kh')) cot.ma = c;
        else if (l.startsWith('ten kh')) cot.ten = c;
        else if (l.includes('dien thoai') || l === 'sdt') cot.sdt = c;
        else if (l.includes('nam sinh')) cot.ns = c;
        else if (l.startsWith('dich vu')) cot.dv = c;
        else if (l.startsWith('san pham')) cot.sp = c;
        else if (l.startsWith('trang thai')) cot.tt = c;
        else if (l.startsWith('ghi chu')) cot.ghi = c;
        else if (l.startsWith('ekip')) { cur = {ekip: 1, cols: [c]}; nhomCot.push(cur); }
        else if (/^(\d+\s*(h|d|ngay|thang)\b|\d+d\b|cat chi|tai kham)/.test(l)) { cur = {moc: String(hd[c]).trim(), cols: [c]}; nhomCot.push(cur); }
      }
      if (cot.ten == null) continue;
      let n = 0;
      for (const r of t.dong.slice(coSub ? hi + 2 : hi + 1)) {
        const ten = tx(r[cot.ten]); if (!ten || kd(ten) === 'ten kh') continue;
        const ma = cot.ma != null ? String(r[cot.ma] ?? '').toUpperCase().replace(/\s+/g, '') : '';
        const maOk = /^[A-Z0-9_-]{2,20}$/.test(ma) && /\d/.test(ma) ? ma : '';
        const so = cot.sdt != null ? chuanSo(r[cot.sdt]) : '';
        const ngay = cot.ngay != null ? ngayOf(r[cot.ngay]) : '';
        let ekip = '', cs = [];
        for (const gc of nhomCot) {
          if (gc.ekip) { ekip = gc.cols.map(c => { const v = tx(r[c]); return v ? (coSub && sub[c] ? String(sub[c]).trim() + ': ' : '') + v : ''; }).filter(Boolean).join(', '); continue; }
          const o = {moc: gc.moc, ngay: '', ngay_goc: '', nd: '', td: ''};
          gc.cols.forEach((c, i) => {
            const sl = kd(sub[c]), v = r[c]; if (v == null || v === '') return;
            const loai = coSub && sl ? (/^n*gay$/.test(sl) ? 'ngay' : sl.includes('thai do') ? 'td' : 'nd') : ['ngay', 'nd', 'td'][i] || 'nd';
            if (loai === 'ngay') { o.ngay = ngayOf(v); if (!o.ngay) o.ngay_goc = tx(v).slice(0, 30); } else o[loai] = [o[loai], tx(v)].filter(Boolean).join('; ');
          });
          if (o.ngay || o.nd || o.td || o.ngay_goc) cs.push(o);
        }
        const dong = {ngay, dv: cot.dv != null ? tx(r[cot.dv]) : '', sp: cot.sp != null ? tx(r[cot.sp]) : '', ekip, cskh: cot.cskh != null ? tx(r[cot.cskh]).slice(0, 40) : '',
          tt: cot.tt != null ? tx(r[cot.tt]) : '', ghi: cot.ghi != null ? tx(r[cot.ghi]) : '', cs, ten, ns: cot.ns != null ? (typeof r[cot.ns] === 'number' && r[cot.ns] > 20000 ? ngayOf(r[cot.ns]).split('-').reverse().join('/') : tx(r[cot.ns])) : '', ma: maOk, so};
        // tab KH11: cột CSKH PHỤ TRÁCH ghi kết quả (FAIL, Cọc DV...), chuyển sang trạng thái
        if (/^(fail|coc|chot|huy|tai kham|da coc|da chot)\b/.test(kd(dong.cskh))) { dong.tt = [dong.cskh, dong.tt].filter(Boolean).join(' · '); dong.cskh = ''; }
        if (maOk && so) soMa.set(so, maOk);
        const kh = maOk ? 'm:' + maOk : so ? 's:' + so : 't:' + kd(ten) + '|' + ngay;
        if (!nhom.has(kh)) nhom.set(kh, []);
        nhom.get(kh).push(dong); n++;
      }
      if (n) { dem.tab.push(`${t.ten.trim()} (${n})`); dem.dong += n; }
    }
  }
  // khách bảng cũ chưa có mã nhưng SĐT trùng khách có mã: gộp về mã
  for (const [kh, ds] of [...nhom]) if (kh.startsWith('s:') && soMa.has(kh.slice(2))) { const m = 'm:' + soMa.get(kh.slice(2)); nhom.set(m, [...(nhom.get(m) || []), ...ds]); nhom.delete(kh); }
  return {nhom, dem};
}
