---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-25
updated: 2026-12-25
---
Chủ yêu cầu: mọi form bán (tư vấn vòng 1, vòng 2, điều dưỡng bán dịch vụ, bán sản phẩm) đều có ô Kết quả bắt buộc, để biết khách đã được tư vấn gì kể cả khi không chốt. Chốt fail ở vòng 2 cũng phải báo. Điều dưỡng bắt buộc tích những sản phẩm đã tư vấn dù bán được hay không. [[conversations/2026-12-25]]

**Vì sao:** chủ muốn lưu đủ lịch sử tư vấn, không chỉ đơn đã chốt.
**Áp dụng:** khi thêm hoặc sửa form bán, giữ ô Kết quả bắt buộc; không chốt vẫn lưu log dịch vụ hoặc sản phẩm đã tư vấn.
