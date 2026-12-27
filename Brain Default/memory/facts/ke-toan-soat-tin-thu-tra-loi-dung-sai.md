---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-27
updated: 2026-12-27
---
Bot báo nhóm kế toán khi có thu tiền phải kèm hình thức thanh toán (tiền mặt, chuyển khoản...) [[conversations/2026-12-27]]. Khi kế toán soát xong, bấm Khớp thì bot trả lời đúng tin đó là ĐÚNG, bấm Lệch thì trả lời là SAI kèm lý do kế toán ghi; bấm soát lại thì bot xoá câu trả lời cũ [[conversations/2026-12-27]]. Chỉ áp dụng cho tin gửi từ 27/12/2026 trở đi, tin cũ không có số hiệu để trả lời (thực tế tính đến 27/12/2026) [[conversations/2026-12-27]].

**Vì sao:** chủ muốn kế toán thấy ngay tin nào đã soát, không phải tìm trong nhóm.
**Áp dụng:** khi sửa bot báo thu tiền, giữ dòng hình thức thu và số hiệu tin để trả lời được.
