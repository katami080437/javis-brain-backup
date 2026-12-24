---
type: decision
created: 2026-12-24
updated: 2026-12-24
source: chat 2026-12-24 (b543ed54)
---
App hồ sơ khách: ảnh mờ bị CHẶN HẲN ngay trên điện thoại nhân viên (đo độ nét Laplace trong bg.js, ngưỡng NGUONG_NET=15), không gửi ảnh cho AI, không tốn token.
**Vì sao:** nhiều ảnh bắt buộc (bill, giấy tờ) bị nhòe không đọc được; chủ chọn chặn hẳn thay vì cảnh báo.
**Áp dụng:** nếu chặn nhầm ảnh đọc được thì hạ ngưỡng; muốn đọc chữ trên bill bằng AI phải hỏi chủ trước (ảnh không ra khỏi app).
