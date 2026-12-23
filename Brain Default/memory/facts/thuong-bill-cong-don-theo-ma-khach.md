---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-01
updated: 2026-12-01
---
Thưởng bill tính theo tổng bill cộng dồn của cùng một mã khách trong tháng, không tính theo từng lần khách đến [[conversations/2026-12-01]]. Ví dụ: khách cọc 35,35 triệu được 50 nghìn; khi đóng thêm 15 triệu thành 50,35 triệu thì lên mốc 100 nghìn, chủ nêu mức thưởng là 100 nghìn [[conversations/2026-12-01]]. Cách này áp dụng cho 21 bảng gồm bảng mẫu và các bảng riêng của tele (thực tế tính đến 01/12/2026) [[conversations/2026-12-01]]. Mốc thưởng cụ thể và số bảng cần xác minh, vì quy tắc cũ ghi 14 file tele [[thuong-bill-tinh-tren-tong-bill]].
**Vì sao:** bảng cũ chấm theo từng lần đến nên khách cọc rồi quay lại bị thưởng thiếu [[conversations/2026-12-01]].
**Áp dụng:** khi tính thưởng, cộng bill theo mã khách trong tháng rồi tra mốc theo tổng, phần đã thưởng trước chỉ trừ khi tính lần đến sau.
