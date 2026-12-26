import {datIcon} from './fav.js';
datIcon('PV', '#1d4ed8');
// Trang phỏng vấn ứng viên (link riêng gửi qua Telegram). Hồ sơ giải mã bằng khoá sau dấu #, máy chủ không đọc được.
const $ = document.getElementById('pk');
const token = location.pathname.split('/').pop();
const khoa = location.hash.slice(1);
import * as HDN from './hd.js';
const h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else (k === 'style' ? el.style.cssText = v : el.setAttribute(k, v === true ? '' : v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
};
const api = async (method, body) => {
  const r = await fetch('/api/pv/' + encodeURIComponent(token), {method, headers: method === 'POST' ? {'content-type': 'application/json', 'x-hoso': '1'} : {}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.loi || 'Lỗi ' + r.status);
  return j;
};
const ngay = d => String(d || '').split('-').reverse().join('/');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function moGoi(env) {
  const k = await crypto.subtle.importKey('raw', unb64(khoa), 'AES-GCM', false, ['decrypt']);
  const raw = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(env.iv)}, k, unb64(env.ct));
  return JSON.parse(new TextDecoder().decode(raw));
}
const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const loi = t => h('p', {class: 'loi', text: t});
function xemAnh(src) {
  const nen = h('div', {style: 'position:fixed;inset:0;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;z-index:99;padding:8px', onclick: () => nen.remove()},
    h('img', {src, style: 'max-width:100%;max-height:100%;object-fit:contain'}));
  document.body.append(nen);
}
const blob = t => { const s = atob(t.du_lieu), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], {type: t.kieu}); };

async function ve() {
  let d, g;
  try { d = await api('GET'); } catch (e) { $.replaceChildren(h('div', {class: 'the'}, loi(e.message))); return; }
  try { if (!khoa) throw 0; g = await moGoi(d.pv_env); } catch { $.replaceChildren(h('div', {class: 'the'}, loi('Link thiếu khoá hoặc bị cắt mất phần sau dấu #. Mở đúng link trong tin nhắn bot.'))); return; }
  const tt = d.trang_thai, xong = tt === 'duyet' || tt === 'loai';
  const hoSo = h('div', {class: 'the'},
    h('div', {class: 'dau'}, h('h1', {text: `Phỏng vấn ${d.ma}`}), h('p', {class: 'm', text: `${d.vi_tri}${d.bo_phan ? ' · ' + d.bo_phan : ''}`})),
    h('table', {class: 'bang-cong'}, h('tbody', {}, ...[['Họ tên', g.ho_ten], ['Năm sinh', g.nam_sinh], ['Giới tính', g.gioi_tinh], ['Kinh nghiệm', g.kinh_nghiem], ['Lương mong muốn', g.luong], ['Ghi chú tuyển dụng', g.ghi]]
      .filter(x => x[1]).map(([a, b]) => h('tr', {}, h('td', {text: a}), h('td', {text: b}))))),
    (g.anh || []).length ? h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px'}, g.anh.map(s => h('img', {src: s, style: 'width:96px;height:120px;object-fit:cover;border-radius:6px;cursor:zoom-in', onclick: () => xemAnh(s)}))) : null,
    (g.tep || []).map(t => h('button', {type: 'button', class: 'btn phu', text: '📄 ' + t.ten, onclick: () => window.open(URL.createObjectURL(blob(t)), '_blank')})));
  const tthai = h('div', {class: 'the'}, h('h2', {text: d.tt[tt]}),
    d.ngay_pv ? h('p', {}, h('b', {text: `Lịch: ${d.gio_pv} ngày ${ngay(d.ngay_pv)}`}), d.dia_diem ? ` tại ${d.dia_diem}` : '') : h('p', {class: 'm', text: 'Chưa hẹn lịch. Chọn ngày giờ bên dưới, bot báo tuyển dụng gọi ứng viên.'}),
    xong ? h('p', {}, h('b', {text: tt === 'duyet' ? '✅ Đạt' : '❌ Loại'}), d.ngay_di_lam ? ` · đi làm từ ${ngay(d.ngay_di_lam)}` : '', h('br'), d.pv_ghi || '') : null);
  const khoi = [hoSo, tthai];
  if (!xong) {
    const oN = h('input', {type: 'date', value: d.ngay_pv || '', min: homNay()}), oG = h('input', {type: 'time', value: d.gio_pv || ''}), oD = h('input', {type: 'text', value: d.dia_diem || '', placeholder: 'Phòng họp tầng 2...'});
    const bL = h('div', {}), nut = h('button', {type: 'button', class: 'btn', text: tt === 'da_hen' ? 'Đổi lịch' : 'Chốt lịch hẹn'});
    nut.onclick = async () => { bL.replaceChildren(); nut.disabled = true; try { await api('POST', {act: 'hen', ngay: oN.value, gio: oG.value, dia_diem: oD.value}); await ve(); } catch (e) { bL.append(loi(e.message)); nut.disabled = false; } };
    khoi.push(h('div', {class: 'the'}, h('h2', {text: tt === 'da_hen' ? 'Đổi lịch phỏng vấn' : 'Hẹn lịch phỏng vấn'}),
      h('div', {class: 'hai'}, h('label', {class: 'o'}, 'Ngày', oN), h('label', {class: 'o'}, 'Giờ', oG)), h('label', {class: 'o'}, 'Địa điểm (không bắt buộc)', oD), bL, nut));
  }
  if (tt === 'da_hen') {
    let kq = '';
    const oGhi = h('textarea', {rows: 3, placeholder: 'Nhận xét: chuyên môn, thái độ, lý do đạt / loại...'}), oDi = h('input', {type: 'date', min: homNay()}), bL = h('div', {});
    const vDi = h('label', {class: 'o', style: 'display:none'}, 'Ngày đi làm dự kiến (nếu đạt)', oDi);
    const bD = h('button', {type: 'button', text: '✅ Đạt'}), bX = h('button', {type: 'button', text: '❌ Loại'});
    const chonKq = k => { kq = k; bD.className = k === 'duyet' ? 'on' : ''; bX.className = k === 'loai' ? 'on' : ''; vDi.style.display = k === 'duyet' ? '' : 'none'; };
    bD.onclick = () => chonKq('duyet'); bX.onclick = () => chonKq('loai');
    const nut = h('button', {type: 'button', class: 'btn', text: 'Gửi kết quả cho tuyển dụng'});
    nut.onclick = async () => {
      bL.replaceChildren(); if (!kq) return bL.append(loi('Chọn Đạt hoặc Loại'));
      if (!confirm(`Gửi kết quả ${kq === 'duyet' ? 'ĐẠT' : 'LOẠI'}? Gửi rồi không sửa được trên link.`)) return;
      nut.disabled = true; try { await api('POST', {act: 'kq', kq, ghi: oGhi.value, ngay_di_lam: oDi.value}); await ve(); } catch (e) { bL.append(loi(e.message)); nut.disabled = false; }
    };
    khoi.push(h('div', {class: 'the'}, h('h2', {text: 'Kết quả phỏng vấn'}), h('div', {class: 'chon'}, bD, bX), vDi, h('label', {class: 'o'}, 'Nhận xét *', oGhi), bL, nut));
  }
  $.replaceChildren(...khoi);
}
ve();
HDN.nutNoi(h, ['pv']);
