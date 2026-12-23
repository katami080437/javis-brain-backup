---
type: reference
provenance: user
origin: javis-learned
created: 2026-11-10
updated: 2026-11-10
---
Javis của user chạy trên VPS (2 nhân, 8 GB RAM, ~96 GB ổ, thực tế tính đến 2026-11-10). User truy cập bằng cả bản web và app Mac.

Tên miền Javis (thực tế tính đến 2026-11-10): `javis.srv2143864.hstgr.cloud`. Địa chỉ OAuth callback tương ứng: `https://javis.srv2143864.hstgr.cloud/connect/oauth/callback`.

Thực tế tính đến 2026-11-10: gửi ảnh qua app Mac load rất chậm, còn trên web thì nhanh, nên lỗi khoanh ở app Mac chứ không phải máy chủ hay mạng (chưa rõ nguyên nhân, cần xác minh).

**Áp dụng:** hướng dẫn kết nối OAuth phải theo nhánh VPS/tên miền: điền URI chuyển hướng bằng callback ở trên và Miền ứng dụng là tên miền trần (không `https://`). Khi user báo chậm khi gửi file, gợi ý dùng bản web trước.
