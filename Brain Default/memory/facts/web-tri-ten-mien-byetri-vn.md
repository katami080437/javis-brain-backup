---
superseded_by: web-tri-byetri-vn-chua-tro-ns-cloudflare
type: business
created: 2026-12-14
updated: 2026-12-14
source: chat 2026-12-14 (ảnh trang quản trị Mắt Bão)
---
Web cẩm nang bệnh trĩ (`web/camnangbenhtri`) đã có tên miền **byetri.vn**, chủ mua ở Mắt Bão (thực tế tính đến 14/12/2026; nameserver đang là ns1/ns2.matbao.vn, chưa có bản ghi A). Chưa thấy byetri.com.

14/12/2026: đã đổi thương hiệu web sang "ByeTrĩ - Cẩm nang bệnh trĩ" (SITE.name, site URL https://byetri.vn, robots, logo). Bản sao lưu trước khi đổi ở /tmp/rebrand (tạm).

**Áp dụng:** máy chủ Javis (187.77.150.220) chạy trong container sau reverse proxy Traefik của host, Javis không tự thêm được tên miền mới vào proxy. Hướng đã đề xuất: Cloudflare Pages (đổi nameserver Mắt Bão sang Cloudflare), deploy thư mục `dist` (bản `dist` không có noindex; bản xem thử /s/camnangbenhtri vẫn noindex).


## Lịch sử
- [2026-12-14] Bị thay thế bởi [[web-tri-byetri-vn-chua-tro-ns-cloudflare]] (user đổi thông tin).

14/12/2026 11:08: byetri.vn đã thêm vào tài khoản Cloudflare của chủ (cùng tài khoản đang có bacsitoan.com.vn), gói Free. Nameserver Cloudflare cấp: `indie.ns.cloudflare.com`, `yichun.ns.cloudflare.com`. Chủ cần thay ns1/ns2.matbao.vn ở Mắt Bão (chưa xác nhận đã đổi).

- 14/12/2026: token `javis-byetri` (hết hạn 14/12/2027, KHÔNG khoá IP vì MCP Cloudflare không nhận token lọc IP) đã dán vào card Cloudflare (Dán key), whoami OK. Kết nối đang mức Chỉ đọc. Deploy cần cài gói store `javis.cloudflare-deploy` (Wrangler) + nâng kết nối Cloudflare lên Toàn quyền.
