---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-26
updated: 2026-12-26
---
Từ 26/12/2026, chủ yêu cầu tên của mọi ghi âm lấy theo ghi chú gửi kèm khi gửi bot, và bot thôi tự ghép ghi âm vào khách. Bot chỉ ghép ghi âm khi ghi chú có mã KH (ví dụ "KH888 gọi lại"). Ghi chú chỉ có tên hoặc SĐT khách mà không có mã thì không được ghép, ghi âm nằm ở mục Chờ ghép để chủ ghép tay. Tab Chấm ghi âm hiện dòng đầu ghi chú (tối đa 60 ký tự, đã bỏ số điện thoại). Chỉ tài khoản chủ xem được ghi chú này. Ghi âm cũ đã tự ghép trước đó vẫn nằm trong hồ sơ khách, chưa gỡ; chủ báo bản nào ghép nhầm thì gỡ về Chờ ghép. [[conversations/2026-12-26]]

**Vì sao:** chủ không muốn bot đoán nhầm khách từ tên hay số trong ghi chú.

**Áp dụng:** khi xử lý ghi âm gửi bot, chỉ ghép theo mã KH trong ghi chú; không ghép theo tên, SĐT hay thời gian gửi. Ảnh và tin chữ vẫn tự ghép theo quy tắc cũ, quy tắc này chỉ áp cho ghi âm. Liên quan: [[anh-khong-ma-cho-ghep-tay]], [[ghi-am-khong-dua-khach-len-danh-sach-theo-ngay]].
