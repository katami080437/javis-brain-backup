---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-28
updated: 2026-12-28
---
Khách có mã TR hoặc KHTR là khách CTV. Với khách này, bot chỉ báo kết quả tư vấn vào nhóm Khách Hàng Legacy - Đại Nam: chốt thì báo tổng tiền chốt, fail thì báo lý do fail. Chỉ báo tổng tiền. Khi có tổng mới thì xoá tin cũ rồi gửi tin tổng mới. Bot không gửi tin nhắc bổ sung hồ sơ vào nhóm này; tin nhắc chỉ vào nhóm BÀN GIAO, BMCM và TÁI KHÁM. [[conversations/2026-12-28]]

**Vì sao:** nhóm Legacy chỉ cần số chốt và lý do fail, không cần nhắc việc.
**Áp dụng:** mọi tin gửi nhóm Legacy chỉ là thông báo chốt hoặc fail của khách CTV.
