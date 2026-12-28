---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-28
updated: 2026-12-28
---
Chủ yêu cầu bot báo lại các thông tin chưa đi, trong đó có báo lệch tiền. Khi kế toán bấm Lệch kèm lý do, người nhập phiếu phải được báo [[conversations/2026-12-28]]. Thiết kế do Javis đề xuất và chủ chưa xác nhận từng chi tiết (cần xác minh): tin riêng ghi mã khách, lý do và có nút mở form sửa; phiếu lệch hiện lên đầu mục phiếu đã gửi kèm dòng đỏ; sửa được dù quá hạn 2 ngày; sửa xong thì dấu Lệch tự gỡ và kế toán soát lại.

**Vì sao:** người nhập cần biết ngay phiếu bị báo sai để sửa.
**Áp dụng:** kiểm lại tin riêng khi kế toán báo lệch; người chưa đăng ký bot thì không nhận tin riêng.
