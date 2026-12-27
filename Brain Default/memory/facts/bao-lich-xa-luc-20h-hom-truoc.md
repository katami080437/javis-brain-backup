---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-27
updated: 2026-12-27
---
Chủ nêu 27/12/2026: tele có thể lên lịch xa ngày. Ví dụ lên lịch hẹn 2/1 thì bot báo lúc 20h tối 1/1; nếu tele lên lịch từ trước 20h của ngày hôm trước thì bot báo lịch xa đó vào 20h. [[conversations/2026-12-27]]

Lịch hẹn hôm nay hoặc ngày mai vẫn báo ngay. [[conversations/2026-12-27]]

Javis làm: tele sửa phiếu sang ngày hẹn khác thì hẹn lại theo ngày mới; phiếu bị xoá trước giờ báo thì bỏ, không báo. Chủ chưa xác nhận các chi tiết này (cần xác minh). Chưa có lần báo 20h nào chạy thật trên máy chủ (cần xác minh). [[conversations/2026-12-27]]

**Vì sao:** tele hay lên lịch từ trước nhiều ngày, báo ngay sẽ làm nhóm đầy tin trước ngày khách đến.
**Áp dụng:** chỉ áp dụng cho phiếu gửi từ 27/12 trở đi; phiếu lịch xa gửi trước đó đã được báo ngay.
