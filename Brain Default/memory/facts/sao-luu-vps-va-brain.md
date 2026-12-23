---
type: decision
created: 2026-12-23
updated: 2026-12-23
source: chat 2026-12-23 (fe5caeb6)
---
Sao lưu Javis và VPS (thực tế tính đến 23/12/2026):
- Brain (phần chữ: trí nhớ, agent, skill, wiki) đồng bộ GitHub `katami080437/javis-brain-backup`, tự động 6 tiếng/lần, bật lại 23/12 (trước đó tắt từ 10/11). Media ~12GB KHÔNG lên GitHub.
- VPS Hostinger: máy Javis `srv2143864` có sao lưu tự động tuần (bản 14/12, 21/12, lưu ở Ấn Độ, khôi phục ~55 phút); 23/12 chủ báo đã mua gói sao lưu hằng ngày (161.900đ/tháng với máy Javis). Máy hồ sơ: app tự sao lưu CSDL (đã mã hoá) 02:30 hằng đêm vào /opt/hoso/backup, giữ 14 bản; đẩy Google Drive `hoso-saoluu` qua rclone khi chủ kết nối trong Cài đặt app (kiểm 23/12 18:3x: CHƯA kết nối, chưa có /opt/hoso/data/rclone.conf); NAS kéo về bằng Cloud Sync (chưa làm). Gói Hostinger cho máy hồ sơ chưa xác minh.
- Snapshot Hostinger chỉ giữ 1 ngày, và khôi phục bản sao lưu sẽ xoá snapshot.

**Vì sao:** máy hồ sơ khách là bản dữ liệu duy nhất, máy Javis giữ media + dữ liệu app không có ở nơi khác.
**Áp dụng:** khi chủ hỏi khôi phục, nhắc cứu file mới trước, khôi phục bản mới nhất, sau đó đồng bộ GitHub và kiểm bot/MCP/lịch. Còn hở: 2FA Hostinger, kết nối Drive + NAS cho máy hồ sơ.
