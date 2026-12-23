---
type: decision
provenance: user
origin: javis-learned
created: 2026-11-29
updated: 2026-11-29
---
Khi một bài trên page không sửa được qua API, lịch sửa caption sẽ tự ẩn bài đó khỏi dòng thời gian của page, không dừng lại chờ chủ duyệt (chủ chọn phương án 'Tự ẩn luôn' ngày 2026-11-28, xem [[conversations/2026-11-29]]).

**Vì sao:** Chủ muốn xử lý dứt điểm bài lỗi và không phải duyệt từng bài.

**Áp dụng:** Kết quả từng lượt ghi dòng 'DA AN' kèm link. Nếu cả sửa lẫn ẩn đều lỗi thì ghi 'AN CUNG LOI' để chủ xử lý tay. Ẩn bài không làm dừng ad đang dùng bài đó, nên ad vẫn có thể bị từ chối nếu chữ cũ còn trong nội dung ad.
