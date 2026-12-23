---
type: decision
provenance: user
origin: javis-learned
created: 2026-11-28
updated: 2026-11-28
source: chat 2026-11-28 (d1e23b4a)
---
Từ 23:36 ngày 28/11/2026 chủ yêu cầu XOÁ hẳn các dòng hoặc cụm "môi bé", "môi lớn", "làm hồng" và câu cùng nghĩa trên mọi bài, mọi page, thay cho luật đổi chữ cũ ('môi bé' thành 'chem chép', 'làm hồng' thành 'cải thiện sắc tố') ([[conversations/2026-11-28]]).

- Danh sách cụm xoá: môi bé, môi lớn, môi nhỏ, làm hồng, sắc tố, chem chép, làm đầy môi, thu gọn môi, và hashtag tương ứng.
- Luật xoá nằm trong Javis/scripts/fb_clean_rules.py; lịch r_5d2e504d20 chạy fb_xoa_moi_be_lam_hong.py mỗi 15 phút; Facebook giới hạn tần suất theo cả tài khoản (khoảng 45 lượt sửa trong 30 phút thì bị chặn ở mọi page cùng lúc).

**Vì sao:** chủ muốn bỏ hẳn nội dung nhạy cảm, không chỉ thay từ.
**Áp dụng:** vòng clone và mọi lần sửa caption đều xoá, không thay từ.
