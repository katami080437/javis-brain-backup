---
type: decision
created: 2026-12-23
updated: 2026-12-23
source: chat 2026-12-23 (b543ed54)
---
Mọi số tiền ở form bàn giao dịch vụ trên app hồ sơ (tổng bill, đã thanh toán, còn nợ, tiền cọc, hình thức thu, cách thu nợ, ngày hẹn trả, ảnh bill, vòng 1 và upsale vòng 2) sau này phải tổng hợp sang kế toán.

**Vì sao:** chủ muốn đối soát doanh thu và công nợ với kế toán, không dựa vào tư vấn tự báo.
**Áp dụng:** khi sửa form giữ các ô tiền ở dạng số có cấu trúc. Nội dung mã hoá nên phần tổng hợp chạy trên trình duyệt chủ/quản lý rồi xuất; khi làm thì hỏi chủ bảng kế toán cần cột nào. Quy tắc đi kèm: có thu tiền phải có bill, chưa có bill là chưa thu; hẹn ngày trả thì không bắt bill.
