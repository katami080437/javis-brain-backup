---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-27
updated: 2026-12-27
---
Chủ quyết 27/12/2026: qua 0h bot không xoá tin bàn giao của khách hẹn ngày mai, vì đó là bàn giao của ngày mai (ví dụ KH47695 Kiên Lê hẹn 08:00 ngày 28/12). [[conversations/2026-12-27]]

Tin của khách hẹn hôm nay hoặc không gắn khách nào vẫn xoá qua 0h. Một tin nhắc nhiều khách mà có khách hẹn từ hôm nay trở đi thì giữ cả tin. [[conversations/2026-12-27]]

Đây là ngoại lệ của quy tắc bot dọn tin ngày cũ qua 0h trong [[bot-nhom-tin-tu-xoa-theo-phieu-va-0h]]. [[conversations/2026-12-27]]

**Vì sao:** chủ nêu bàn giao là của ngày mai, lễ tân sáng mai cần thấy.
**Áp dụng:** khi dọn tin lúc 0h, kiểm ngày hẹn của từng khách trong tin trước khi xoá.
