// Dùng chung cho trình duyệt (nạp bản xuất Telegram Desktop) và server.
// Text của tin Telegram (bản xuất JSON có thể là mảng đoạn)
export const textTin = t => Array.isArray(t) ? t.map(x => typeof x === 'string' ? x : x.text || '').join('') : String(t || '');

// Gom ảnh theo người gửi thành từng bộ (1 bộ = 1 khách):
// - Ảnh CÓ chú thích luôn mở bộ mới (Telegram gắn chú thích vào ảnh đầu album), các ảnh cùng album theo sau nhập vào bộ đó.
//   Cùng album: cùng media_group_id (bot) hoặc cùng người gửi cách <= ALBUM ms (bản xuất không có media_group_id).
// - Ảnh không chú thích: nhập vào bộ đang mở nếu bộ đó chưa có chú thích (chờ dòng chữ gửi sau, trong CHO_CHU ms).
// - Tin chữ ngay sau bộ chưa có chú thích (trong CHO_CHU) là chú thích của bộ đó; còn lại thành 1 mục riêng.
// tin: [{id, from, luc(ms), anh?: any, text, cha?, nhom?}] theo thứ tự thời gian
// Đổi mỗi khi cách gom bộ đổi: server từ chối bản nạp từ tab trình duyệt còn chạy code cũ
export const PHIEN_BAN = 'gom-2026-12-22b';
// Mã KH: "KH 026492", "kh26492", "26492" là cùng 1 khách -> KH26492 (bảng Dung ghi có KH, bảng Thơm không)
export function chuanMa(s) {
  const m = String(s ?? '').trim().toUpperCase().replace(/\s+/g, '');
  const c = m.match(/^CTV[-:.#]?(\d{1,9})$/); if (c) return 'CTV' + c[1]; // khách cộng tác viên: giữ nguyên số
  const k = m.match(/^KH([A-Z]{1,3})[-:.#]?(\d{2,7})$/); if (k && !BO_CHU.has(k[1])) return 'KH' + k[1] + k[2]; // CTV đặt mã kiểu KHTR2115: giữ nguyên
  const d = m.match(/^(?:KH|K)?0*(\d{1,9})$/); if (d) return 'KH' + d[1];
  const t = m.match(/^(?:CTV[-:.#]?)?([A-Z]{1,3})[-:.#]?(\d{2,7})$/); // CTV đặt mã kiểu TR2115 / CTV-TR2115 = KHTR2115
  return t && !BO_CHU.has(t[1]) && !/^(KH|CTV|K)$/.test(t[1]) && (t[1] === 'TR' || m.startsWith('CTV')) ? 'KH' + t[1] + t[2] : m;
}
// Mã KH ghi trong chú thích/tin: "KH12345", "kh 12345", "mã 12345", "mã kh: 12345"
// Chữ sau KH không phải mã CTV (khach, kham, kho...)
const BO_CHU = new Set(['A', 'AC', 'ACH', 'AM', 'AN', 'ANG', 'O', 'OA', 'ONG', 'I', 'U', 'UC']);
export const maHopLe = m => /^KH[1-9]\d{2,4}$/.test(m) || /^CTV\d{1,9}$/.test(m) || (/^KH([A-Z]{1,3})\d{2,7}$/.test(m) && !BO_CHU.has(m.match(/^KH([A-Z]+)/)[1]));
// "CTV- TR2115", "CTV TR2115", "TR2115" (CTV bỏ chữ KH) -> "KHTR2115" cho mọi bước nhận mã phía sau
export const doiMaCtvChu = s => String(s ?? '')
  .replace(/(^|[^A-Za-z0-9])[Cc]\s?[Tt]\s?[Vv]\s?[-:.#]?\s?(?![Kk]\s?[Hh])([A-Z]{1,3}|[Tt][Rr])\s?[-:.#]?\s?(\d{2,7})(?!\d)/g, (a, b, c, d) => BO_CHU.has(c.toUpperCase()) ? a : `${b}KH${c.toUpperCase()}${d}`)
  .replace(/(^|[^A-Za-z0-9])TR[-:.#]?(\d{4,6})(?![\d.,])/g, '$1KHTR$2'); // TR liền số 4-6 chữ số; "3 TR 500" (triệu) không phải mã
export function tachMa(s) {
  const t = doiMaCtvChu(s), out = new Set();
  for (const m of t.matchAll(/(?:^|[^A-Za-z0-9])K\s?H\s?[-:.#]?\s?(\d{2,7})(?!\d)/gi)) out.add(chuanMa(m[1]));
  for (const m of t.matchAll(/(?:^|[^A-Za-z0-9])[Kk]\s?[Hh]([A-Za-z]{1,3})\s?[-:.#]?\s?(\d{2,7})(?!\d)/g)) out.add(chuanMa('KH' + m[1].toUpperCase() + m[2]));
  for (const m of t.matchAll(/(?:^|[^A-Za-z0-9])C\s?T\s?V\s?[-:.#]?\s?(\d{1,7})(?!\d)/gi)) out.add('CTV' + m[1]);
  for (const m of t.matchAll(/(?:^|[^A-Za-z0-9])m[aãà]\s*(?:kh|khách|khach)?\s*[:.#]?\s*(\d{3,7})(?!\d)/gi)) out.add(chuanMa(m[1]));
  // Mã KH thật có 3-5 chữ số (KH147 ... KH46585); KH0, KH31 (tuổi, phút), KH446600 (số tiền) là đọc nhầm
  return [...out].filter(maHopLe).slice(0, 5);
}
// Tên khách ghi cạnh mã trong tin: "Trần Văn Quý (KH46585)", "LÝ VĂN HOÀNG KH39819 ...", "KH46585 - Nguyễn Văn A"
const BO_TEN = new Set(['team', 'ctv', 'mã', 'ma', 'kh', 'khách', 'khach', 'hàng', 'hang', 'tên', 'ten', 'bn', 'báo', 'bao', 'cáo', 'cao', 'dt', 'cọc', 'coc', 'ck',
  'đã', 'da', 'chuyển', 'khoản', 'tiền', 'tien', 'bill', 'ảnh', 'anh_', 'căn', 'cước', 'cccd', 'sđt', 'sdt', 'ngày', 'giờ', 'lịch', 'hẹn', 'dịch', 'vụ', 'khám', 'trĩ', 'tri', 'ok', 'nhận', 'bác', 'sĩ', 'bs']);
function tenHop(w) {
  w = w.filter(Boolean);
  if (w.length < 2 || w.length > 5 || w.some(x => BO_TEN.has(x.toLowerCase()) || x.length > 8)) return '';
  const t = w.join(' ');
  return t === t.toUpperCase() ? t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : t;
}
export function tenTheoMa(s) {
  const out = new Map();
  for (const dong of doiMaCtvChu(s).split('\n')) {
    for (const m of dong.matchAll(/(?:^|[^A-Za-z0-9])(K\s?H(?:[A-Za-z]{1,3})?|C\s?T\s?V)\s?[-:.#]?\s?(\d{1,7})(?!\d)/gi)) {
      const laCtv = /^c/i.test(m[1]), dau = m[1].replace(/\s+/g, '').toUpperCase(); if (!laCtv && m[2].length < 2) continue;
      const ma = laCtv ? 'CTV' + m[2] : dau.length > 2 ? chuanMa(dau + m[2]) : chuanMa(m[2]); if (out.has(ma) || !maHopLe(ma)) continue;
      const truoc = dong.slice(0, m.index + m[0].search(/[kc]/i)).replace(/[\s(\[{:\-–|,.]+$/, '');
      const wt = (truoc.match(/(?:\p{L}+\s+){0,6}\p{L}+$/u) || [''])[0].split(/\s+/);
      // bỏ chữ thường dẫn đầu kiểu "khách", lấy tối đa 5 chữ cuối
      let ten = tenHop(wt.slice(-5)) || tenHop(wt.slice(-4)) || tenHop(wt.slice(-3)) || tenHop(wt.slice(-2));
      if (!ten) {
        const sau = dong.slice(m.index + m[0].length).replace(/^[\s)\]}:\-–|,.]+/, '');
        const ws = (sau.match(/^\p{L}+(?:\s+\p{L}+){0,4}/u) || [''])[0].split(/\s+/);
        for (let n = ws.length; n >= 2 && !ten; n--) ten = tenHop(ws.slice(0, n));
      }
      if (ten) out.set(ma, ten);
    }
  }
  // Mã và tên nằm khác dòng ("Họ Tên: Chú Nghệ" rồi dòng sau "CTV00000"): tin chỉ có 1 mã thì lấy tên theo nhãn
  const mas = tachMa(s);
  if (mas.length === 1 && !out.has(mas[0])) {
    const nh = String(s ?? '').match(/(?:^|\n)\s*(?:h[oọ]\s*(?:v[aà]\s*)?)?t[eê]n\s*(?:kh|kh[aá]ch)?\s*[:\-]\s*([^\n]{2,60})/i);
    const ten = nh && tenHop(nh[1].replace(/[,.(\[].*$/, '').replace(/\d+/g, '').trim().split(/\s+/).slice(0, 5));
    if (ten) out.set(mas[0], ten);
  }
  return [...out].map(([ma, ten]) => ({ma, ten}));
}
export const ALBUM = 3000;
export function cungAlbum(b, m, album = ALBUM) {
  if (b.nhom && m.nhom) return b.nhom === m.nhom;
  return m.luc - b.cuoi <= album;
}
// Quyết định cho 1 ảnh mới m với bộ đang mở b: 'nhap' (vào bộ b) hoặc 'moi' (đóng b, mở bộ mới)
export function xepAnh(b, m, CHO_CHU = 5 * 60e3, album = ALBUM) {
  if (!b) return 'moi';
  if (m.text) return 'moi';
  if (cungAlbum(b, m, album) && (!b.nhom || !m.nhom || b.nhom === m.nhom)) return 'nhap';
  if (!b.chu_thich && m.luc - b.cuoi <= CHO_CHU) return 'nhap';
  return 'moi';
}
export function gomBo(tin, CHO_CHU = 5 * 60e3, album = ALBUM) {
  const bo = [], mo = new Map();
  const dong = k => { const b = mo.get(k); if (b) { bo.push(b); mo.delete(k); } };
  for (const m of tin) {
    const k = m.from;
    const b = mo.get(k);
    if (m.anh) {
      if (xepAnh(b, m, CHO_CHU, album) === 'nhap') { b.anh.push(m.anh); b.cuoi = m.luc; b.nhom ||= m.nhom; continue; }
      dong(k);
      mo.set(k, {khoa: m.id, from: k, luc: m.luc, cuoi: m.luc, anh: [m.anh], chu_thich: m.text || '', cha: m.cha ?? null, nhom: m.nhom || null});
    } else if (m.text && b && !b.chu_thich && m.luc - b.cuoi <= CHO_CHU) {
      b.chu_thich = m.text; dong(k);
    } else if (m.text) {
      bo.push({khoa: m.id, from: k, luc: m.luc, cuoi: m.luc, anh: [], chu_thich: m.text, cha: m.cha ?? null});
    }
  }
  for (const k of [...mo.keys()]) dong(k);
  return bo;
}


// SĐT Việt Nam trong tin: 0912 345 678, 0912.345.678, +84912345678 -> 0912345678
export function tachSdt(s) {
  const out = new Set();
  for (const m of String(s ?? '').matchAll(/(?<!\d)(?:\+?84|0)(?:[\s.-]?\d){9}(?!\d)/g)) {
    let d = m[0].replace(/\D/g, ''); if (d.startsWith('84')) d = '0' + d.slice(2);
    if (/^0[235789]\d{8}$/.test(d)) out.add(d);
  }
  return [...out];
}

