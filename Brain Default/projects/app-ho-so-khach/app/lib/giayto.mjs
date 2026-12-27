// Ảnh giấy tờ / chứng từ từ nhóm Telegram: tách chú thích, gom album, bot đọc nhóm.
// Ảnh chỉ nằm trong RAM rồi được niêm phong bằng khoá công khai của chủ; không ghi file thô.

// "BÙI KHẮC HÙNG team 1 - 800k khám trĩ ck" -> BUI KHAC HUNG
export function chuanTen(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D')
    .toUpperCase().replace(/[^A-Z ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Số tiền trong chú thích: 800k, 1tr2, 1.5tr, 15tr, 2 triệu, 800.000
export function tachTien(s) {
  const v = tachTien0(s);
  return Number.isSafeInteger(v) && v > 0 && v <= 5e9 ? v : null;
}
function tachTien0(s) {
  const t = String(s ?? '').toLowerCase();
  let m = t.match(/(\d+)[.,](\d+)\s*(?:tr|triệu|trieu|m)(?![a-z])/);
  if (m) return Math.round(Number(m[1] + '.' + m[2]) * 1e6);
  m = t.match(/(\d+)\s*(?:tr|triệu|trieu|m)\s*(\d{1,3})?(?!\d)/);
  if (m) return Number(m[1]) * 1e6 + (m[2] ? Number(m[2].padEnd(3, '0')) * 1e3 : 0);
  m = t.match(/(\d+)\s*(?:k|nghìn|nghin|ngàn)\b/);
  if (m) return Number(m[1]) * 1e3;
  m = t.match(/\b(\d{1,3}(?:[.,]\d{3})+)\b/);
  if (m) return Number(m[1].replace(/[.,]/g, ''));
  return null;
}

export function tachChuThich(s) {
  const raw = String(s ?? '').split('\n')[0];
  const cut = raw.search(/\bteam\b|\bt\d\b|[-–:|(]|\d/i);
  const ten = chuanTen(cut > 0 ? raw.slice(0, cut) : raw);
  return {ten: ten.split(' ').length >= 2 ? ten : '', so_tien: tachTien(s)};
}

// Mọi số tiền trên ảnh bill (5.000.000 / 5,000,000 / 500.000 VND), >= 50k, tối đa 10
export function tachTienDs(s) {
  const out = new Set();
  for (const m of String(s ?? '').matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d{3}){1,3})(?![\d]|[.,]\d)/g)) {
    const v = Number(m[1].replace(/[.,]/g, '')); if (v >= 5e4 && v <= 5e9) out.add(v); if (out.size >= 10) break;
  }
  return [...out];
}

// Các biến thể tên để dò: bảng team ghi tên Facebook kèm đuôi page ("Thu Thủy (trĩ 2)", "Anh Tào", "Hương mia 4", "Tuấn Anh (fb Chính long)").
// Trả: tên đủ, bỏ xưng hô đầu (anh/chị/chú...), bỏ đuôi page (TRĨ/TTT/DS), tên trong ngoặc. Chỉ giữ cụm >= 2 chữ.
const XUNG = new Set(['ANH', 'A', 'CHI', 'C', 'CHU', 'CO', 'BAC', 'EM', 'ONG', 'BA', 'DI', 'CAU', 'BE', 'BO', 'ME']);
const DUOI = new Set(['TRI', 'TTT', 'DS', 'FB', 'TEAM', 'KH', 'PAGE']);
export function bienTen(s, duoi = false) {
  const raw = String(s ?? '').split('\n')[0], out = new Set();
  const them = t => {
    let w = chuanTen(t).split(' ').filter(x => x && x !== 'FB');
    if (w.length >= 2) out.add(w.join(' '));
    while (w.length && DUOI.has(w[w.length - 1])) w.pop();
    if (w.length >= 2) out.add(w.join(' '));
    while (w.length > 2 && XUNG.has(w[0])) w.shift();
    if (w.length >= 2 && !XUNG.has(w[0])) out.add(w.join(' '));
    // Đuôi tên (chú thích ghi họ tên đủ, bảng team chỉ ghi 2-3 chữ cuối): chỉ dùng phía chú thích
    if (duoi) for (let n = 2; n < w.length && n <= 3; n++) out.add(w.slice(-n).join(' '));
  };
  const ngoai = raw.replace(/\([^)]*\)?/g, ' ');
  them(ngoai);
  // "Dịu sôi bánh mì 3 * Bùi Thị Dịu", "Trà Mộc 1+bạn", "Nguyễn Cảnh Chung-": mỗi đoạn là 1 biến thể
  const doan = ngoai.split(/[*+]|\s-\s|-$/).filter(x => x.trim());
  if (doan.length > 1) for (const d of doan) them(d);
  for (const m of raw.matchAll(/\(([^)]*)\)?/g)) them(m[1]);
  return [...out].slice(0, 12);
}

// Mọi cụm 2-5 chữ liền nhau trong tin (đã bỏ dấu): để dò tên khách ở bất kỳ chỗ nào trong tin chữ
export function cuaSoTen(s, toiDa = 400) {
  const out = new Set();
  for (const dong of String(s ?? '').split(/[\n,;.:()\[\]|/]+/)) {
    const w = chuanTen(dong).split(' ').filter(Boolean);
    for (let n = 2; n <= 5; n++) for (let i = 0; i + n <= w.length; i++) { out.add(w.slice(i, i + n).join(' ')); if (out.size >= toiDa) return [...out]; }
  }
  return [...out];
}

import {tachSdt, xepAnh} from '../public/giayto.js';
export {textTin, gomBo, tachSdt, PHIEN_BAN, chuanMa, tachMa} from '../public/giayto.js';

// Ảnh, ghi âm, video trong 1 tin: {id, mime, ten?, size?} hoặc null
export function tepTin(msg) {
  if (msg.photo?.length) { const p = msg.photo[msg.photo.length - 1]; return {id: p.file_id, mime: 'image/jpeg', size: p.file_size}; }
  const mac = {voice: 'audio/ogg', audio: 'audio/mpeg', video: 'video/mp4', video_note: 'video/mp4'};
  for (const [k, m] of Object.entries(mac)) if (msg[k]?.file_id) return {id: msg[k].file_id, mime: msg[k].mime_type || m, ten: msg[k].file_name, size: msg[k].file_size};
  const d = msg.document;
  if (d?.file_id && /^(image|audio|video)\//.test(d.mime_type || '')) return {id: d.file_id, mime: d.mime_type, ten: d.file_name, size: d.file_size};
  // Ghi âm gửi dạng tệp mà Telegram không gắn mime âm thanh (vd .amr, .m4a của máy ghi âm cuộc gọi): đoán theo đuôi tệp
  const DUOI = {mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', amr: 'audio/amr', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', '3gp': 'audio/3gpp', flac: 'audio/flac', wma: 'audio/x-ms-wma'};
  const duoi = String(d?.file_name || '').toLowerCase().match(/\.([a-z0-9]{2,4})$/)?.[1];
  if (d?.file_id && DUOI[duoi]) return {id: d.file_id, mime: DUOI[duoi], ten: d.file_name, size: d.file_size};
  if (d?.file_id) console.log('[bot] bỏ qua tệp không phải ảnh/ghi âm/video', d.mime_type || '?', duoi || '?');
  return null;
}

// Bot đọc nhóm (long polling). xuLy(bo, layAnh) do server cung cấp.
export function chayBot({token, nhom, chu = '', api = 'https://api.telegram.org', xuLy, suaTin, offsetGet, offsetSet, bao, laNhom, hoi, CHO_CHU = 5 * 60e3, DONG_SAU = 10 * 60e3, log = console.log}) {
  const mo = new Map(), chuCuoi = new Map(); let dung = false, loiTu = 0, daBao = false;
  // Ảnh không ghi mã KH: mượn tin chữ CÙNG người gửi đứng sát trước/sau (<= 3 phút) để ghép khách
  const coMa = t => /\d{5}|0\d{9}/.test(String(t || '').replace(/[ .]/g, ''));
  const GAN = 3 * 60e3;
  const goi = async (m, body) => {
    const r = await fetch(`${api}/bot${token}/${m}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body || {})});
    const j = await r.json(); if (!j.ok) throw new Error(m + ': ' + (j.description || r.status)); return j.result;
  };
  const layAnh = async fileId => {
    const f = await goi('getFile', {file_id: fileId});
    // Máy chủ bot riêng (--local): file_path là đường dẫn trên đĩa, đọc thẳng
    if (f.file_path?.startsWith('/')) return (await import('node:fs/promises')).readFile(f.file_path);
    const r = await fetch(`${api}/file/bot${token}/${f.file_path}`);
    if (!r.ok) throw new Error('tải ảnh ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  };
  const xong = async k => {
    const b = mo.get(k); if (!b) return; mo.delete(k); clearTimeout(b.hen);
    try { await xuLy(b, layAnh); } catch (e) { log('[bot] lỗi xử lý bộ ảnh', e.message); bao?.('Bot nhóm ảnh lỗi khi cất 1 bộ ảnh: ' + e.message); }
  };
  // Chủ chuyển tiếp riêng cho bot: đóng bộ sau 1 phút (chủ cần thấy ngay); nhóm: chờ DONG_SAU để gom ảnh
  const henDong = (k, b) => { clearTimeout(b.hen); b.hen = setTimeout(() => xong(k), b.laChu ? Math.min(60e3, DONG_SAU) : DONG_SAU); };
  const tuChu = msg => chu && msg.chat?.type === 'private' && String(msg.chat.id) === String(chu);
  const nhan = async msg => {
    if (msg.migrate_to_chat_id && nhom.includes(String(msg.chat?.id)) && !nhom.includes(String(msg.migrate_to_chat_id))) {
      nhom.push(String(msg.migrate_to_chat_id));
      bao?.(`Nhóm ${msg.chat.title || msg.chat.id} vừa đổi id thành ${msg.migrate_to_chat_id}. Bot đã tự theo, nhớ thêm id mới vào NHOM_ANH.`);
      return;
    }
    // nhóm hỏi báo cáo (@bot): xử lý riêng, không cất tin (chủ 27/12)
    if (hoi && /group/.test(msg.chat?.type || '')) { try { if (hoi(msg, goi)) return; } catch (e) { log('[bot] lỗi nhóm hỏi', e.message); return; } }
    const laChu = tuChu(msg);
    if (!laChu && !nhom.includes(String(msg.chat?.id))) { if (/group/.test(msg.chat?.type || '')) laNhom?.(String(msg.chat.id), msg.chat.title || ''); return; }
    // chủ chỉ chuyển tiếp tin, không nhắn lệnh; riêng ghi âm thì gửi thẳng cũng nhận (để chấm)
    if (laChu && !msg.forward_origin && !msg.forward_date && !/^audio\//.test(tepTin(msg)?.mime || '')) return;
    const goc = msg.forward_origin;
    const tenGui = goc ? (goc.sender_user ? [goc.sender_user.first_name, goc.sender_user.last_name].filter(Boolean).join(' ') : goc.sender_user_name || goc.sender_chat?.title || goc.chat?.title || '')
      : [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ');
    const k = msg.chat.id + ':' + (goc?.sender_user?.id ?? goc?.sender_user_name ?? msg.from?.id ?? '?');
    const luc = (goc?.date || msg.forward_date || msg.date) * 1000, text = msg.caption || msg.text || '';
    const nguon = laChu ? 'Chủ chuyển tiếp cho bot' : msg.chat.title || String(msg.chat.id);
    const cha = !laChu && msg.reply_to_message ? `${msg.chat.id}:${msg.reply_to_message.message_id}` : null;
    const anhId = tepTin(msg);
    const b = mo.get(k), khoaTin = `${msg.chat.id}:${msg.message_id}`;
    if (anhId) {
      const nhom = msg.media_group_id || null;
      if (xepAnh(b, {luc, text, nhom}, CHO_CHU) === 'nhap') { b.anh.push(anhId); b.cuoi = luc; b.nhom ||= nhom; henDong(k, b); return; }
      if (b) await xong(k);
      const c = {khoa: khoaTin, uid: msg.from?.id || null, tenTag: [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' '), from: tenGui || k, luc, cuoi: luc, anh: [anhId], chu_thich: text || '', nguon, cha, laChu, nhom};
      const tr = chuCuoi.get(k); if (!laChu && tr && luc - tr.luc <= GAN && luc >= tr.luc) c.lanCan = tr.khoa;
      mo.set(k, c); henDong(k, c);
    } else if (text && b && !b.chu_thich && luc - b.cuoi <= CHO_CHU) {
      b.chu_thich = text; await xong(k);
    } else if (text) {
      // Bộ ảnh cùng người gửi đang mở mà chưa có mã: tin chữ ngay sau là của khách đó
      if (b && !laChu && !b.cha && !coMa(b.chu_thich) && luc - b.cuoi <= GAN) b.lanCan = khoaTin;
      if (!laChu) chuCuoi.set(k, {khoa: khoaTin, luc});
      // Tin chữ đứng riêng (bàn giao, báo đón khách...): cất luôn thành 1 mục
      mo.set(k + ':t' + msg.message_id, {khoa: `${msg.chat.id}:${msg.message_id}`, from: tenGui || k, luc, cuoi: luc, anh: [], chu_thich: text, nguon, cha, laChu, uid: msg.from?.id, tenTag: [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ')});
      await xong(k + ':t' + msg.message_id);
    }
  };
  // Nhân viên sửa chú thích (thêm mã KH) sau khi gửi: bộ còn mở thì cập nhật luôn, đã cất thì báo máy chủ dò lại
  const sua = async msg => {
    if (!nhom.includes(String(msg.chat?.id))) return;
    const text = msg.caption || msg.text || ''; if (!text) return;
    const khoa = `${msg.chat.id}:${msg.message_id}`;
    for (const b of mo.values()) if (b.khoa === khoa || (b.nhom && b.nhom === msg.media_group_id)) { b.chu_thich = text; return; }
    try { await suaTin?.({khoa, text, nhomAnh: msg.media_group_id || null, luc: (msg.date) * 1000, from: [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' '), nguon: msg.chat.title || String(msg.chat.id)}); }
    catch (e) { log('[bot] lỗi khi dò lại tin sửa', e.message); }
  };
  (async () => {
    let offset = Number(offsetGet() || 0);
    while (!dung) {
      try {
        const ds = await goi('getUpdates', {offset, timeout: 50, allowed_updates: ['message', 'edited_message']});
        for (const u of ds) { offset = u.update_id + 1; if (u.message) await nhan(u.message); else if (u.edited_message) await sua(u.edited_message); }
        offsetSet(offset); loiTu = 0;
        if (daBao) { daBao = false; bao?.('Bot nhóm ảnh đã chạy lại bình thường.'); }
      } catch (e) {
        if (dung) break;
        loiTu ||= Date.now();
        if (!daBao && Date.now() - loiTu > 30 * 60e3) { daBao = true; bao?.('Bot nhóm ảnh không đọc được Telegram hơn 30 phút: ' + e.message + '. Nhóm tự xoá ảnh sau 2 ngày, cần sửa sớm.'); }
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  })();
  return {goi, dung: async () => { dung = true; for (const k of [...mo.keys()]) await xong(k); }, xongHet: async () => { for (const k of [...mo.keys()]) await xong(k); }};
}
