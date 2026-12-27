// Trang trung gian gọi điện (chủ 27/12): Telegram Mini App chặn link tel:, nên form mở trang này bằng trình duyệt ngoài
// (Safari / Chrome), trang tự mở cuộc gọi. Số nằm sau dấu # (không gửi lên máy chủ), mã hoá base64 cho khỏi lộ chữ số trên thanh địa chỉ.
const $ = document.getElementById('goi');
let so = '';
try { so = atob(decodeURIComponent(location.hash.slice(1))).replace(/[^\d+]/g, ''); } catch {}
history.replaceState(null, '', location.pathname);
if (!/^\+?\d{8,15}$/.test(so)) $.replaceChildren(Object.assign(document.createElement('h1'), {textContent: 'Gọi khách'}), Object.assign(document.createElement('p'), {className: 'm', textContent: 'Link gọi không hợp lệ. Quay lại form bấm Gọi khách lần nữa.'}));
else {
  const a = Object.assign(document.createElement('a'), {className: 'btn', href: 'tel:' + so, textContent: '📞 Bấm để gọi khách'});
  $.replaceChildren(Object.assign(document.createElement('h1'), {textContent: 'Gọi khách'}), Object.assign(document.createElement('p'), {className: 'm', textContent: 'Máy không tự hiện cuộc gọi thì bấm nút dưới. Gọi xong quay lại Telegram để ghi kết quả.'}), a);
  location.href = 'tel:' + so;
}
