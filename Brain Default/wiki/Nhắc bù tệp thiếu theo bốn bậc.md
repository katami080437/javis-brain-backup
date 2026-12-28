---
type: wiki
status: active
tags: [wiki]
origin: javis-learned
created: 2026-12-28
updated: 2026-12-28
source: [[conversations/2026-12-28]]
---
Khi khách thiếu tệp đính kèm (ảnh giấy tờ ký, CCCD, bill, ghi âm), bot nhắc bù theo bốn bậc, mỗi bậc cách nhau 30 phút. Chủ chốt quy trình này ngày 28/12/2026. [[conversations/2026-12-28]]

Bậc 1 và bậc 2: nhắn riêng người thiếu, kèm danh sách khách và tệp còn thiếu. Bậc 2 báo thêm rằng nếu 30 phút nữa vẫn chưa bổ sung thì sẽ báo lead. [[conversations/2026-12-28]]

Bậc 3: nhắn riêng lead bộ phận, nhờ lead nhắc người thiếu sau hai lần nhắc chưa được bổ sung. [[conversations/2026-12-28]]

Bậc 4: đăng lên nhóm của bộ phận, tag người thiếu và lead, liệt kê từng khách. [[conversations/2026-12-28]]

Hạn bổ sung tệp của phiếu là hết ngày hôm sau. [[bo-sung-file-phieu-den-het-ngay-hom-sau]]

Triển khai (cần xác minh, chủ chưa nêu): bot chờ 15 phút sau khi thiếu rồi mới nhắc lần đầu, chỉ nhắc trong khung 7h-22h, và bỏ bậc 3 với bộ phận chưa có lead. [[conversations/2026-12-28]]

Mẫu này áp dụng được cho mọi quy trình thu nhận tệp từ nhân viên: giới hạn số lần nhắc riêng, rồi chuyển người phụ trách, cuối cùng mới nhắc công khai trên nhóm.
