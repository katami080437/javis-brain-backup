---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-30
updated: 2026-12-30
---
Chủ báo app đã trừ cost nhưng không cộng phần còn lại vào doanh thu [[conversations/2026-12-30]]. Cách tính được chấp nhận: khi có bill nhập, doanh số tư vấn = tổng bill trừ cost, ô DS nhập tay bị bỏ qua. Ô nhập tay chỉ dùng khi không có bill nào. Ví dụ tháng này: 4 bill 42tr, 32tr, 8tr, 7tr, cost 6tr, DS 83tr, còn ô nhập tay 74tr bị bỏ qua (thực tế tính đến 30/12/2026) [[conversations/2026-12-30]]. Đây là chi tiết áp dụng của luật trừ cost đã chốt [[quy-tac-hoa-hong-tu-van-chua-chot]].

**Vì sao:** tránh mất phần bill còn lại khi trừ cost.
**Áp dụng:** khi kiểm doanh số tư vấn, lấy tổng bill sau trừ cost, không lấy ô nhập tay nếu đã có bill.
