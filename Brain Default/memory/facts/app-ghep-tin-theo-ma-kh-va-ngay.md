---
type: business
provenance: assistant
origin: javis-learned
created: 2026-12-21
updated: 2026-12-21
source: chat 2026-12-21 (b543ed54)
---
App hồ sơ khách có quy trình tự động để gán tin Telegram vào đúng hồ sơ khách. Nó dùng ba yếu tố: **(1) tên khách ghi trong tin**, **(2) mã KH** lấy từ bảng danh sách khách (file team hoặc bảng kế toán), **(3) ngày gửi tin**. Nếu ba yếu tố khớp được, app tự gán tin vào hồ sơ khách đó. Nếu thiếu bảng danh sách khách cho tháng đó (ví dụ tháng 06/2025-10/2026 user chưa có bảng team), app không thể khớp mã KH nên tin sẽ chờ ở mục "Chờ ghép". Lúc đó user có thể cập nhật bảng danh sách khách cũ để app nạp lại bảng rồi tự ghép hàng loạt, hoặc gõ tay mã KH từng tin (app gom sẵn theo tên nên nhanh). [[conversations/2026-12-21]]
