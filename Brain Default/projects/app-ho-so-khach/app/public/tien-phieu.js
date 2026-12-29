// Số tiền mở riêng (chủ chốt 27/12/2026): máy nhân viên tính từ nội dung phiếu rồi gửi riêng phần số tiền lên máy chủ
// để bot, báo cáo đọc được. Tên khách, SĐT, ảnh, ghi âm, ghi chú vẫn mã hoá. Cách tính giống màn đối chiếu kế toán (kt.js).
const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
// ô 'Trừ tiền cọc - khám', 'Trừ tiền xe' là khoản trừ, không phải Tiền cọc / Tiền dịch vụ: chỉ khớp khi tìm đúng chữ 'tru ...' (sửa 29/12, KH15779)
const khopO = (ten, t) => ten.includes(t) && (t.startsWith('tru') || !/^\s*tru /.test(ten));
const lay = (nd, ...t) => { for (const x of t) { const v = (nd?.truong || []).find(([n]) => khopO(kd(n), x))?.[1]; if (v) return String(v); } return ''; };
const so = v => Math.min(1e11, Number(String(v || '').replace(/\D/g, '')) || 0);
// buoc: le_tan | dv | dd; muc (điều dưỡng); co_bill: phiếu có ảnh bill; thu: nội dung thu nợ (nếu có)
export function tienPhieu({buoc, muc, nd, co_bill, thu}) {
  if (!nd) return null;
  if (buoc === 'le_tan') { const tong = co_bill ? so(lay(nd, 'so tien thu')) : 0; return {tong, thu: tong, coc: 0, no: 0, dv: tong, xn: 0, pp: 0, ten: (lay(nd, 'loai phi') || 'Phí').slice(0, 120)}; }
  if (buoc !== 'dv' && !(buoc === 'dd' && (muc === 'upsale' || muc === 'san_pham'))) return null;
  const dvT = (nd.truong || []).find(([n]) => kd(n).trim().startsWith('tien dich vu'))?.[1];
  return {tong: so(lay(nd, 'tong tien')), thu: so(lay(nd, 'da thu')), coc: so(lay(nd, 'tien coc')), no: so(lay(thu || nd, 'con no')),
    dv: buoc === 'dv' ? so(dvT) : 0, xn: so(lay(nd, 'tien xet nghiem')), pp: so(lay(nd, 'phu phi')),
    ten: lay(nd, 'dich vu chot', 'dich vu ban', 'dich vu', 'san pham').slice(0, 120)};
}
