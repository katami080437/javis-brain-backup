---
type: business
provenance: user
origin: javis-learned
created: 2026-11-25
updated: 2026-11-25
---
Tên tele không do kế toán điền. Tên nằm ở cột TELE trong file "TEAM DUNG - Bảng khách & doanh thu" và file tương ứng của team Thơm. Kế toán chỉ nhập tiền theo mã KH, còn tên tele được kéo từ bảng khách sang bảng tổng. Khi tên TELE không khớp danh sách DS_tele thì doanh thu rơi vào ô "DS chưa gán được tele".

**Vì sao:** chủ đã đính chính rằng kế toán không điền tên tele, nên lỗi tên lệch phải tìm ở bảng khách của team.
**Áp dụng:** khi doanh thu lệch hoặc rơi vào mục chưa gán, đối chiếu cột TELE ở bảng khách của team trước, không hỏi kế toán.
