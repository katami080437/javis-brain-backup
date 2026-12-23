// Mã OTP 6 số theo RFC 6238 (dùng được với Google Authenticator, Microsoft Authenticator...)
import crypto from 'node:crypto';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function taoBiMat() {
  let bits = '', out = '';
  for (const x of crypto.randomBytes(20)) bits += x.toString(2).padStart(8, '0');
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function giaiB32(s) {
  let bits = '';
  for (const c of s.replace(/=+$/, '').toUpperCase()) { const v = B32.indexOf(c); if (v >= 0) bits += v.toString(2).padStart(5, '0'); }
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
export function maTaiBuoc(secret, buoc) {
  const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(buoc));
  const h = crypto.createHmac('sha1', giaiB32(secret)).update(buf).digest();
  const o = h[19] & 15;
  const n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6;
  return String(n).padStart(6, '0');
}
export const buocHienTai = (t = Date.now()) => Math.floor(t / 30000);

// Trả về bước đã khớp (để chặn dùng lại cùng 1 mã), hoặc -1
export function kiem(secret, code, buocCuoi = -1) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length !== 6 || !secret) return -1;
  const now = buocHienTai();
  for (const b of [now - 1, now, now + 1]) {
    if (b <= buocCuoi) continue;
    if (crypto.timingSafeEqual(Buffer.from(maTaiBuoc(secret, b)), Buffer.from(code))) return b;
  }
  return -1;
}
export const uri = (secret, nhan) => `otpauth://totp/${encodeURIComponent('HoSoKhach:' + nhan)}?secret=${secret}&issuer=HoSoKhach&digits=6&period=30`;
