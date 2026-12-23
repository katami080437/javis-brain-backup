---
type: wiki
status: active
tags: [wiki]
origin: javis-learned
created: 2026-12-21
updated: 2026-12-21
source: [[conversations/2026-12-21]]
---
Để bảo vệ hồ sơ bệnh nhân (dữ liệu nhạy cảm), mã hoá diễn ra **trên điện thoại/máy người điền** (trước khi gửi lên máy chủ), chứ không phải trên máy chủ. Lợi: máy chủ chỉ giữ dữ liệu đã mã hoá; ngay cả khi bị lấy trộm, bị hack, hoặc bị lộ từ nhân viên máy chủ cũng không ai đọc được. Chỉ có **khoá bí mật của chủ** (lưu trên USB bảo mật như YubiKey) mới mở được. Phương pháp này chống được: (1) lộ từ nhân viên app, (2) lộ từ bên thứ 3, (3) lộ từ hacker, (4) lộ từ việc lấy trộm máy chủ. Độ an toàn không phụ thuộc vào vị trí máy chủ (NAS/VPS/đâu cũng được). [[conversations/2026-12-21]]
