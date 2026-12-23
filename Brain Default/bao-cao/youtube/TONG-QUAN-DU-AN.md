---
type: project-brief
created: 2026-12-13
updated: 2026-12-13
---
# Dự án YouTube - tổng quan

Tách ra từ chat "Dự án WEB Trĩ" (e7f15a4c) ngày 13/12/2026. Từ 13/12 mọi việc YouTube làm ở chat "Youtube TRĨ" (web:e1f1f79b2c2d4025aad82448d06f77ce); lịch 8h báo về chat này. Trạng thái dưới đây ghi theo bộ nhớ ngày 12/12/2026, cần kiểm lại khi làm tiếp.

## Kênh
- Kênh "Bác sĩ Toàn - Ngoại Tiêu Hóa" (UCIKoXB7ZgNx4QbcscwTujRw): chỉ đăng TRĨ, 1 video/ngày lúc 8h.
- Kênh CÔ BÉ: chủ muốn tách kênh riêng, chưa tạo. Có kênh thì làm thư mục và lịch riêng.

## Cách đăng hiện tại
- Plugin `youtube-upload` (youtube_auth, youtube_upload, youtube_list), Google Cloud project javis-youtube-517506.
- App chưa qua kiểm duyệt YouTube API nên video đăng qua API bị khoá Riêng tư. Đơn kiểm duyệt: `bao-cao/youtube/don-kiem-duyet-youtube-api.md`, chủ chưa xác nhận đã nộp.
- Trong lúc chờ: lịch 8h (r_bf104205d7) chép video vào thư mục Drive "YouTube hằng ngày" của katami080437, mỗi clip 1 thư mục con gồm video, THUMBNAIL.jpg, MÔ TẢ.txt. Chủ đăng tay trên Mac.
- Quy trình: `bao-cao/youtube/QUY-TRINH-GUI-VIDEO-8H.md`. Sổ đã gửi: `bao-cao/youtube/da-gui.json`.

## Luật chủ đã chốt
- Nguồn video: bảng media (cột I link Drive), chỉ bỏ video trạng thái "Huỷ". Video Meta từ chối (VPCS) vẫn đăng YouTube được.
- Clip đã đăng thì xoá cả thư mục clip ở lượt 8h kế tiếp. Clip chưa đăng giữ nguyên.
- Đăng xong gửi link video cho chủ duyệt, không bảo chủ tự vào Studio.
- Video đã có thumbnail sẵn, không làm mới. Không dùng Gemini, không lồng tiếng tự động.

- Mô tả YouTube luôn gắn link byetri.vn (bài cùng chủ đề nếu có, không thì trang chủ). Chủ dặn 15/12/2026.

## Việc còn treo
- Nộp đơn kiểm duyệt YouTube API (cần tên miền thật cho trang chính sách bảo mật).
- Tạo kênh YouTube Cô Bé.
- Gói Drive: chưa cần mua (13/12/2026 chủ báo katami080437 còn trống 13GB; 1 video TRĨ/ngày chiếm tối đa ~6,5GB). Xem lại khi thêm kênh Cô bé.
