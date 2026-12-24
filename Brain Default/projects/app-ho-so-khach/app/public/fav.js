// Icon tab trình duyệt: ô vuông màu + chữ viết tắt (thay quả địa cầu mặc định)
export function datIcon(chu, mau = '#2563eb') {
  const co = chu.length > 2 ? 34 : 44;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${mau}"/><text x="32" y="33" font-family="Arial,Helvetica,sans-serif" font-size="${co}" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${chu}</text></svg>`;
  let l = document.querySelector('link[rel="icon"]');
  if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
  l.type = 'image/svg+xml';
  l.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
}
export const VAI_TAT = {dv: ['TV', '#2563eb'], le_tan: ['LT', '#db2777'], tele: ['TL', '#16a34a'], dd: ['ĐD', '#ea580c'], cskh: ['CS', '#7c3aed']};
export function iconVai(vai, ten) {
  const [chu, mau] = VAI_TAT[vai] || ['BG', '#475569'];
  datIcon(chu, mau);
  if (ten) document.title = `${chu} · ${ten}`;
}
