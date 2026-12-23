// Kho vật tư: tách tin nhóm Nhập/Xuất kho thành các dòng (vật tư, số lượng). Không dùng AI, chỉ luật.
// Ví dụ tin xuất:
//   KH12924 NGUYỄN THỊ THÒA 1984 team 1
//   - Dịch vụ : TSM, ST
//   Xuất bán
//   1 ddvs
//   3 tan bầm
//   Xuất dùng
//   1 dao 11
//   1 gói gạc
export const khongDau = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

const DON_VI = ['goi', 'hop', 'cai', 'chai', 'lo', 'ong', 'tuyp', 'tuip', 'typ', 'vien', 'vi', 'cuon', 'soi', 'doi', 'bo', 'tep', 'tui', 'bich', 'chiec', 'mieng', 'can', 'thung', 'cap', 'liep', 'goi nho', 'hu', 'binh', 'qua', 'que', 'kg', 'g', 'ml', 'l'];
const DV_RE = new RegExp('^(' + DON_VI.sort((a, b) => b.length - a.length).join('|') + ')\\b\\s*', 'i');

// Tên vật tư dạng so khớp: bỏ dấu, bỏ đơn vị đứng đầu, gộp khoảng trắng
export function chuanTenVt(ten) {
  let s = khongDau(ten).replace(/[^a-z0-9.,%/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const m = s.match(DV_RE); if (m && s.length > m[0].length) s = s.slice(m[0].length);
  return s.trim();
}
function donViDau(ten) {
  const m = khongDau(ten).trim().match(DV_RE);
  return m && ten.trim().length > m[0].length ? ten.trim().slice(0, m[1].length) : null;
}

// Dòng là tiêu đề mục: "Xuất bán", "Xuất dùng", "Nhập", "Xuất bán: 1 ddvs"
function laMuc(s) {
  const k = khongDau(s).replace(/^[\s\-+•*]+/, '');
  const m = k.match(/^(xuat\s*ban|ban|xuat\s*dung|dung|xuat\s*su\s*dung|su\s*dung|xuat|nhap(\s*kho)?|tang|xuat\s*tang)\s*[:.\-]?\s*/);
  if (!m) return null;
  const loai = /ban|tang/.test(m[1]) ? 'ban' : /dung/.test(m[1]) ? 'dung' : /nhap/.test(m[1]) ? 'nhap' : 'dung';
  const con = s.replace(/^[\s\-+•*]+/, '').slice(m[0].length);
  // "bán hàng cho khách" không phải tiêu đề: sau tiêu đề chỉ cho phép rỗng hoặc 1 dòng hàng
  if (con && !/\d/.test(con)) return null;
  return {loai, con};
}
const NAM = /\b(19[3-9]\d|20[0-4]\d)\b/;
// Dòng thông tin khách / dịch vụ / ngày: không phải hàng
function boQua(s) {
  const k = khongDau(s);
  if (/\b(kh|ctv)\s*\d{4,}|\b0\d{9}\b|\bteam\s*\d*\b|^\s*[-•]?\s*(dv|dich vu|dịch vụ|kh|khach|ten|bs|bac si|ngay|nguoi|sdt|ghi chu|note)\b/.test(k)) return true;
  if (NAM.test(k)) return true; // năm sinh khách
  if (/^\s*[-•]?\s*\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\s*$/.test(k)) return true;
  return false;
}

// Tách 1 dòng hàng: "3 tan bầm", "gạc 5", "gạc: 5", "gạc x5", "x2 bơm 5ml", "- 1 gói gạc"
export function tachDong(s) {
  let t = String(s || '').replace(/^[\s\-+•*·>]+/, '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 80) return null;
  let sl, ten;
  let m = t.match(/^x?\s*(\d+(?:[.,]\d+)?)\s*(?:x\s+)?([^\d].*)$/i);
  if (m) { sl = m[1]; ten = m[2]; }
  else if ((m = t.match(/^(.*[^\d\s.,])\s*(?::|=|x|sl|-)?\s*x?\s*(\d+(?:[.,]\d+)?)\s*$/i))) { ten = m[1]; sl = m[2]; }
  else return null;
  ten = ten.replace(/[\s:=\-x]+$/i, '').trim();
  const so = Number(String(sl).replace(',', '.'));
  if (!Number.isFinite(so) || so <= 0 || so > 100000) return null;
  if (NAM.test(sl) && so >= 1930) return null;
  if (!/[a-zA-ZÀ-ỹ]/.test(ten) || ten.length < 2 || ten.length > 60) return null;
  return {ten, sl: so, dvt: donViDau(ten)};
}

// loaiNhom: 'nhap' | 'xuat'. Trả về {ma_kh, dong:[{loai, ten, ten_chuan, sl, dvt}]}
export function tachTinKho(text, loaiNhom) {
  const dongs = String(text || '').split(/\r?\n/);
  const ma = String(text || '').toUpperCase().match(/\b(KH|CTV)\s*(\d{4,6})\b/);
  let loai = loaiNhom === 'nhap' ? 'nhap' : 'dung';
  const out = [];
  for (const raw of dongs) {
    if (!raw.trim()) continue;
    const muc = laMuc(raw);
    let s = raw;
    if (muc) { loai = loaiNhom === 'nhap' ? 'nhap' : (muc.loai === 'nhap' ? 'dung' : muc.loai); if (!muc.con.trim()) continue; s = muc.con; }
    if (boQua(s)) continue;
    // Nhiều món trên 1 dòng: "1 ddvs, 3 tan bầm"
    for (const phan of s.split(/[,;]\s*(?=x?\d)/i)) {
      const d = tachDong(phan); if (!d) continue;
      out.push({loai, ten: d.ten, ten_chuan: chuanTenVt(d.ten), sl: d.sl, dvt: d.dvt});
    }
  }
  return {ma_kh: ma ? ma[1] + ma[2] : null, dong: out};
}
