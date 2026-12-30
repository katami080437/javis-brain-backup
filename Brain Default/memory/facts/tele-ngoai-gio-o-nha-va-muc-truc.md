---
type: decision
created: 2026-12-30
updated: 2026-12-30
source: chat 2026-12-30 (55bd9c7b)
---
Mức trực tối và luật tele làm ngoài giờ ở nhà (chủ chốt 30/12/2026):

- Ca 1 17h-19h: 20.000đ/ca; nếu ngày đó nghỉ ca ngày thì 40.000đ/ca.
- Ca 2 19h-20h30: 30.000đ/ca. Ca 3 20h30-22h: 30.000đ/ca.
- Tele đăng ký ca 1 ở nhà trên form trước 17h, bấm Bắt đầu / Kết thúc. Ngày có đi làm thì được về sớm 1 tiếng (16h30) vẫn đủ công hành chính; 2 tiếng làm chỉ tính 1 tiếng (đủ ca = 20k).
- Cả ca là 1 khung: trong lúc làm, CRM có số mới giao cho tele mà 10 phút sau không có cuộc gọi nào thì loại cả ca (0đ), bot báo nhóm Telegram "trực page". Không có số thì không kiểm được, vẫn tính.
- App hồ sơ tự quét 5 phút/lần trong ca, chỉ lưu giờ số, không lưu SĐT; tiền tự vào ô Trực ca 1 (ngày làm) hoặc Ca 1 ngày nghỉ (ngày nghỉ ca ngày), không ghi đè ô kế toán gõ tay.

**Vì sao:** chủ muốn trả công ngoài giờ cho tele trực ở nhà nhưng chặn trường hợp nhận số mà không gọi.
**Áp dụng:** đổi mức tiền hay luật thì sửa cả otNgay/otDoiChieuCrm (server), tham số L.truc*, chữ Cơ chế tính tele và form cc-tele.js.
