---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-12
updated: 2026-12-12
---
Chủ đã tạo kết nối Google Workspace bằng OAuth riêng, nhưng sau khi thử, kết nối này vẫn hỏi duyệt từng lần ghi, nên chưa dùng được cho việc nền lúc 7h, 8h [[conversations/2026-12-12]]. Chủ chọn gia hạn đăng nhập claude.ai và giữ 4 job Google chạy qua kết nối đó, thay vì chuyển sang script gọi API Google [[conversations/2026-12-12]]. Lý do Google bắt duyệt từng lần là giải thích của Javis, chưa được kiểm chứng (cần xác minh). Client Secret không lưu ở đây.

**Vì sao:** job nền không có người bấm duyệt.
**Áp dụng:** không chuyển job Google sang kết nối riêng cho đến khi xác minh được việc ghi không cần duyệt. Xem [[gia-han-dang-nhap-claude-ket-noi-google]].
