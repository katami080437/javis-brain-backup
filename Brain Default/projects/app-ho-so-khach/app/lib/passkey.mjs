// Passkey (Face ID / vân tay) theo WebAuthn, tự viết không cần thư viện ngoài.
// Chỉ nhận attestation "none": app không cần biết hãng thiết bị, chỉ cần khoá công khai.
import crypto from 'node:crypto';

export const b64u = b => Buffer.from(b).toString('base64url');
export const unb64u = s => Buffer.from(String(s || ''), 'base64url');
const sha256 = b => crypto.createHash('sha256').update(b).digest();

// CBOR tối thiểu (đủ cho attestationObject và khoá COSE)
export function cborDecode(buf) {
  let i = 0;
  const len = ai => {
    if (ai < 24) return ai;
    if (ai === 24) return buf[i++];
    if (ai === 25) { const v = buf.readUInt16BE(i); i += 2; return v; }
    if (ai === 26) { const v = buf.readUInt32BE(i); i += 4; return v; }
    if (ai === 27) { const v = Number(buf.readBigUInt64BE(i)); i += 8; return v; }
    throw new Error('CBOR độ dài không hỗ trợ');
  };
  const doc = () => {
    if (i >= buf.length) throw new Error('CBOR cụt');
    const b = buf[i++], mt = b >> 5, ai = b & 31;
    switch (mt) {
      case 0: return len(ai);
      case 1: return -1 - len(ai);
      case 2: { const n = len(ai); const v = buf.subarray(i, i + n); i += n; if (v.length !== n) throw new Error('CBOR cụt'); return v; }
      case 3: { const n = len(ai); const v = buf.subarray(i, i + n).toString('utf8'); i += n; return v; }
      case 4: { const n = len(ai), a = []; for (let k = 0; k < n; k++) a.push(doc()); return a; }
      case 5: { const n = len(ai), m = new Map(); for (let k = 0; k < n; k++) { const key = doc(); m.set(key, doc()); } return m; }
      case 7: if (ai === 20) return false; if (ai === 21) return true; if (ai === 22) return null; break;
    }
    throw new Error('CBOR kiểu không hỗ trợ');
  };
  const v = doc();
  return {v, het: i};
}

export function docAuthData(ad) {
  if (ad.length < 37) throw new Error('authData ngắn');
  const out = {rpIdHash: ad.subarray(0, 32), flags: ad[32], signCount: ad.readUInt32BE(33)};
  if (out.flags & 0x40) {
    let i = 37 + 16;
    const n = ad.readUInt16BE(i); i += 2;
    out.credId = ad.subarray(i, i + n); i += n;
    const {v} = cborDecode(ad.subarray(i));
    out.cose = v;
  }
  return out;
}

// Khoá COSE -> JWK (ES256 hoặc RS256)
export function coseSangJwk(m) {
  if (!(m instanceof Map)) throw new Error('Khoá COSE hỏng');
  const kty = m.get(1), alg = m.get(3);
  if (kty === 2 && alg === -7 && m.get(-1) === 1) return {alg, jwk: {kty: 'EC', crv: 'P-256', x: b64u(m.get(-2)), y: b64u(m.get(-3))}};
  if (kty === 3 && alg === -257) return {alg, jwk: {kty: 'RSA', n: b64u(m.get(-1)), e: b64u(m.get(-2))}};
  throw new Error('Thiết bị dùng thuật toán khoá chưa hỗ trợ');
}

function kiemClient(cdRaw, loai, challenge, origin) {
  const cd = JSON.parse(cdRaw.toString('utf8'));
  if (cd.type !== loai) throw new Error('Sai loại xác thực');
  if (cd.challenge !== challenge) throw new Error('Thử thách không khớp hoặc hết hạn');
  if (cd.origin !== origin) throw new Error('Sai địa chỉ trang');
  return cd;
}

// Đăng ký: trả {id, alg, jwk, signCount}
export function kiemDangKy({clientDataJSON, attestationObject}, {challenge, origin, rpId}) {
  kiemClient(unb64u(clientDataJSON), 'webauthn.create', challenge, origin);
  const {v: att} = cborDecode(unb64u(attestationObject));
  if (!(att instanceof Map) || !Buffer.isBuffer(att.get('authData'))) throw new Error('attestationObject hỏng');
  const ad = docAuthData(att.get('authData'));
  if (!ad.rpIdHash.equals(sha256(rpId))) throw new Error('Sai tên miền');
  if (!(ad.flags & 0x01) || !(ad.flags & 0x04)) throw new Error('Thiết bị chưa xác minh Face ID / vân tay');
  if (!ad.credId || !ad.cose) throw new Error('Thiếu khoá trong phản hồi');
  const {alg, jwk} = coseSangJwk(ad.cose);
  return {id: b64u(ad.credId), alg, jwk, signCount: ad.signCount};
}

// Đăng nhập: kiểm chữ ký, trả signCount mới
export function kiemDangNhap({clientDataJSON, authenticatorData, signature}, {challenge, origin, rpId, jwk, signCount}) {
  const cd = unb64u(clientDataJSON);
  kiemClient(cd, 'webauthn.get', challenge, origin);
  const adRaw = unb64u(authenticatorData), ad = docAuthData(adRaw);
  if (!ad.rpIdHash.equals(sha256(rpId))) throw new Error('Sai tên miền');
  if (!(ad.flags & 0x01) || !(ad.flags & 0x04)) throw new Error('Thiết bị chưa xác minh Face ID / vân tay');
  const ok = crypto.verify('sha256', Buffer.concat([adRaw, sha256(cd)]), {key: jwk, format: 'jwk'}, unb64u(signature));
  if (!ok) throw new Error('Chữ ký không đúng');
  if (signCount && ad.signCount && ad.signCount <= signCount) throw new Error('Thiết bị có dấu hiệu bị sao chép');
  return ad.signCount;
}
