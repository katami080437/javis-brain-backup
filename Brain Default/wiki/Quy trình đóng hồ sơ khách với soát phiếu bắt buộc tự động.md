---
type: wiki
status: active
tags: [wiki]
origin: javis-learned
created: 2026-12-23
updated: 2026-12-23
source: [[conversations/2026-12-23]]
---
Hồ sơ khách được đóng qua chuỗi: (1) lễ tân/tư vấn/điều dưỡng chụp ảnh phiếu khách ký (mã hoá); (2) điều dưỡng bấm Hoàn thiện hồ sơ; (3) app tự kiểm ảnh phiếu bắt buộc của các bộ phận khách đã qua; (4) nếu đủ → hồ sơ đóng; (5) nếu thiếu → hồ sơ không đóng, bot báo ngay vào nhóm lễ tân (ghi mã KH, tên phiếu thiếu, tên nhân viên), nhân viên thấy dòng đỏ 'Phiếu khách ký cần bổ sung'; (6) bổ sung phiếu rồi điều dưỡng bấm Hoàn thiện lại. Bot nhắc 21h mỗi ngày hồ sơ còn thiếu. [[conversations/2026-12-23]]


## Mâu thuẫn
- Quan điểm mới ([[conversations/2026-12-24]]): Quy trình đóng hồ sơ khách mới, thay bước điều dưỡng đóng hồ sơ trong [[Quy trình đóng hồ sơ khách với soát phiếu bắt buộc tự động]]:
1. Tư vấn, điều dưỡng và lễ tân gửi ảnh theo danh mục 7 ảnh; ảnh bắt buộc chỉ tính khi khách có qua bộ phận đó [[conversations/2026-12-24]].
2. Lễ tân xem toàn bộ ảnh và danh sách ảnh còn thiếu, trả lại ảnh không đạt kèm lý do, bot báo đúng người chụp lại [[conversations/2026-12-24]].
3. Đủ ảnh thì lễ tân bấm Hoàn thiện hồ sơ; nút này đã bỏ khỏi form điều dưỡng [[
- Cần xác minh (append _open-questions).


## Mâu thuẫn
- Quan điểm mới ([[conversations/2026-12-27]]): Gom việc thiếu hồ sơ thành một tin mỗi ngày, gửi đúng nhóm có người thiếu. Chủ duyệt tin tổng hợp 22h và bỏ tin 21h [[conversations/2026-12-27]]. Tin chỉ vào nhóm của bộ phận đang thiếu: điều dưỡng thiếu thì vào BMCM, tư vấn hoặc lễ tân thiếu thì vào BÀN GIAO; chủ nói 'khi nào có cả điều dưỡng thì nhắn vào nhóm đó, không phải nhóm nào cũng nhắn' [[conversations/2026-12-27]]. Khi hồ sơ đủ hết thì gửi tin cảm ơn, mỗi ngày một lần; hoàn thiện đúng trong ngày thì có câu chúc buổi tối, sang ngày hôm 
- Cần xác minh (append _open-questions).
