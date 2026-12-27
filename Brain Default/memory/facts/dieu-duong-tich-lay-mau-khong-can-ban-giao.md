---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-27
updated: 2026-12-27
---
Chủ yêu cầu: điều dưỡng tích 'Đã lấy mẫu' được ngay, kể cả khi tư vấn chưa bàn giao, vì nhiều khách được lấy mẫu trước rồi mới tư vấn [[conversations/2026-12-27]]. Khi tư vấn tích 'gọi điều dưỡng lấy mẫu', bot báo vào nhóm BMCM và nhắc điều dưỡng 3 phút một lần theo quy tắc báo phút. Điều dưỡng tích 'Đã lấy mẫu' thì bot dừng nhắc. Ô này không gắn với việc tích nhận khách [[conversations/2026-12-27]].

**Vì sao:** lấy mẫu có thể diễn ra trước buổi tư vấn.
**Áp dụng:** không khoá ô 'Đã lấy mẫu' theo trạng thái bàn giao của tư vấn.
