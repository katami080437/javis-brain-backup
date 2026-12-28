// Mã hoá dùng chung cho trình duyệt (và bài test Node). Chỉ dùng WebCrypto có sẵn.
// Nguyên tắc: mật khẩu KHÔNG bao giờ rời máy người dùng. Từ mật khẩu sinh ra 2 khoá:
//   auth: gửi lên máy chủ để đăng nhập (máy chủ băm thêm 1 lần nữa bằng scrypt)
//   wrap: chỉ ở trong máy, dùng để mở khoá bí mật (của chủ, hoặc khoá lâm sàng của bác sĩ)
const subtle = globalThis.crypto.subtle;
const te = new TextEncoder(), td = new TextDecoder();
export const RSA = {name: 'RSA-OAEP', hash: 'SHA-256'};
export const VONG_PBKDF2 = 600000;

export function b64(u8) {
  const a = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  let s = '';
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
  return btoa(s);
}
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const hex = u8 => [...new Uint8Array(u8)].map(b => b.toString(16).padStart(2, '0')).join('');
export const ngauNhien = n => globalThis.crypto.getRandomValues(new Uint8Array(n));
export const taoCsalt = () => b64(ngauNhien(16));

export async function dauXuatMatKhau(pw, csalt) {
  const base = await subtle.importKey('raw', te.encode(String(pw).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await subtle.deriveBits({name: 'PBKDF2', salt: unb64(csalt), iterations: VONG_PBKDF2, hash: 'SHA-256'}, base, 512));
  const wrap = await subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {auth: hex(bits.slice(0, 32)), wrap};
}

export function taoCapKhoa() {
  return subtle.generateKey({...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1])}, true, ['encrypt', 'decrypt']);
}
export const xuatCongKhai = pub => subtle.exportKey('jwk', pub);
export const nhapCongKhai = jwk => subtle.importKey('jwk', jwk, RSA, false, ['encrypt']);
export const nhapBiMat = jwk => subtle.importKey('jwk', jwk, RSA, true, ['decrypt']);

// Bọc khoá bí mật bằng khoá wrap (AES-GCM)
export async function bocKhoa(priv, wrap) {
  const iv = ngauNhien(12);
  const jwk = te.encode(JSON.stringify(await subtle.exportKey('jwk', priv)));
  return {iv: b64(iv), ct: b64(await subtle.encrypt({name: 'AES-GCM', iv}, wrap, jwk))};
}
export async function moBocKhoa(boc, wrap) {
  const raw = await subtle.decrypt({name: 'AES-GCM', iv: unb64(boc.iv)}, wrap, unb64(boc.ct));
  return nhapBiMat(JSON.parse(td.decode(raw)));
}

// chủ 28/12: gỡ mã hoá. Mọi gói niêm phong tự thêm người nhận "may" (khoá công khai máy chủ) để máy chủ đọc được.
let PUB_MAY = null, layMay = null;
export function datKhoaMay(pub) { PUB_MAY = pub; }
async function khoaMay() {
  if (PUB_MAY) return PUB_MAY;
  if (typeof location === 'undefined' || typeof fetch !== 'function') return null;
  if (!layMay) layMay = (async () => {
    try { const r = await fetch('/api/khoa-may', {cache: 'no-store', credentials: 'same-origin'}); if (!r.ok) return null; return await nhapCongKhai(await r.json()); } catch { return null; }
  })();
  const k = await layMay; if (k) PUB_MAY = k; else layMay = null;
  return k;
}
// Niêm phong 1 đối tượng cho nhiều người nhận (khoá AES ngẫu nhiên, bọc bằng RSA của từng người)
export async function niemPhong(obj, pubs) {
  if (!pubs.may) { const m = await khoaMay(); if (m) pubs = {...pubs, may: m}; }
  const k = await subtle.generateKey({name: 'AES-GCM', length: 256}, true, ['encrypt', 'decrypt']);
  const iv = ngauNhien(12);
  const ct = await subtle.encrypt({name: 'AES-GCM', iv}, k, te.encode(JSON.stringify(obj)));
  const raw = await subtle.exportKey('raw', k), keys = {};
  for (const [ten, pub] of Object.entries(pubs)) keys[ten] = b64(await subtle.encrypt(RSA, pub, raw));
  return {v: 1, iv: b64(iv), ct: b64(ct), keys};
}
export async function moNiemPhong(env, ten, priv) {
  if (!env.keys[ten]) throw new Error('Phiếu này không niêm phong cho ' + ten);
  const raw = await subtle.decrypt(RSA, priv, unb64(env.keys[ten]));
  const k = await subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return JSON.parse(td.decode(await subtle.decrypt({name: 'AES-GCM', iv: unb64(env.iv)}, k, unb64(env.ct))));
}

// Khoá lâm sàng niêm phong cho chủ, để chủ cấp lại cho bác sĩ mới
export async function niemPhongKhoaBiMat(priv, pubs) {
  return niemPhong({jwk: await subtle.exportKey('jwk', priv)}, pubs);
}
export async function moKhoaBiMatDaNiemPhong(env, ten, priv) {
  return nhapBiMat((await moNiemPhong(env, ten, priv)).jwk);
}

// Băm SĐT bằng khoá link K (chuỗi base64url): máy chủ chỉ thấy bản băm, không dò ngược được số nếu không có K
export const chuanSo = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('84') && d.length >= 11) d = '0' + d.slice(2); if (d.length === 9) d = '0' + d; return d.length >= 10 && d.length <= 11 ? d : ''; };
export async function bamK(kraw, loai, v) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(kraw + '|' + loai + '|' + v)));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
