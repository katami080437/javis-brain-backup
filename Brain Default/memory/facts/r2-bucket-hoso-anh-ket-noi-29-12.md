---
type: reference
provenance: user
origin: javis-learned
created: 2026-12-29
updated: 2026-12-29
---
- Bucket **hoso-anh** trên Cloudflare R2, loại Standard, không bật public access, tạo ngày 29/12/2026. Lựa chọn R2 thay vì Drive xem [[chon-r2-cho-anh-ho-so-khong-drive]].
- Khoá API token chỉ có quyền Object Read & Write trên bucket này. Chủ báo đã làm xong bước khoá và nhắn "xong R2"; khoá nằm trong app ở Cài đặt, không lưu trong chat.
- Thực tế tính đến 29/12/2026: app báo kết nối thành công và đang tự chuyển ảnh, ghi âm, giấy tờ lên R2 (tiến độ thay đổi theo từng đợt, không lưu số cụ thể ở đây).
- Chưa làm: chạy VACUUM để thu nhỏ hoso.db (khoảng 6,6 GB). Chủ chưa đồng ý, vì lệnh làm app tạm dừng vài phút.
