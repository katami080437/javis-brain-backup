---
superseded_by: youtube-kenh-noi-khoa-rieng-tu
type: decision
created: 2026-12-12
updated: 2026-12-12
source: chat 2026-12-12 (e7f15a4c)
---
Chủ có kênh YouTube, muốn Javis tự đăng video, nguồn lấy từ bảng media (file `12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0`, cột I "Link video (Drive)" ở tab TRĨ/CÔ BÉ). Video đều dọc 9:16, 1-3 phút, hợp YouTube Shorts.
Đã viết plugin `youtube-upload` (tool youtube_auth, youtube_upload, youtube_list) ngày 12/12/2026, Đăng nhập kiểu device flow, Google Cloud project `javis-youtube-517506` (app đã Publish, privacy link trỏ trang chinh-sach-bao-mat của web cẩm nang, cần đổi khi có tên miền thật). Đã nối kênh "Bác sĩ Toàn - Ngoại Tiêu Hóa" (UCIKoXB7ZgNx4QbcscwTujRw) ngày 12/12/2026; token ở /data/state/plugin-data/youtube-upload/. Video thử đầu tiên: TKT012 -> https://youtu.be/2nKsciazZIk (riêng tư). Nhật ký chống trùng theo `ref` = mã media.

**Vì sao:** tận dụng kho video ads sẵn có để kéo kênh YouTube và traffic về web cẩm nang.
**Áp dụng:** chỉ bỏ video Trạng thái "Huỷ" (Vi phạm CS là Meta từ chối, vẫn đăng YouTube được). App API chưa kiểm duyệt nên video đăng qua API bị khoá Riêng tư; đang đăng tay theo lịch 8h.

**Chủ chốt 12/12/2026:** mỗi video đăng xong PHẢI gửi kèm link Studio thẳng tới trang sửa `https://studio.youtube.com/video/<id>/edit` để chủ bấm Công khai nhanh (API chưa audit nên video luôn khoá Riêng tư). Nộp đơn YouTube API Services Audit khi đã có tên miền thật.


## Lịch sử
- [2026-12-12] Bị thay thế bởi [[youtube-kenh-noi-khoa-rieng-tu]] (user đổi thông tin).

**Cập nhật 2026-12-12:** chủ chọn đăng TAY trên PC trong lúc chờ kiểm duyệt. Lịch r_bf104205d7 chạy 8h mỗi ngày: 1 TRĨ + 1 CÔ BÉ, theo `bao-cao/youtube/QUY-TRINH-GUI-VIDEO-8H.md`, tải về `youtube-hang-ngay/<ngày>/<tiêu đề>.mp4` (tự xoá sau 3 ngày), sổ đã gửi `bao-cao/youtube/da-gui.json`. KHÔNG loại video Vi phạm CS/VPCS (đó là Meta từ chối, chủ chốt 2026-12-12); chỉ bỏ video Huỷ, đã gửi. Video gốc ~200MB/file. Chủ có ý chuyển kênh sang Gmail khác (cần đăng nhập lại plugin nếu chuyển).

**Cập nhật 2026-12-12 tối:** đổi sang chép video vào thư mục Drive "YouTube hằng ngày" (ID 1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp) của katami080437, tên file = tiêu đề; chủ chọn file trong Studio từ Drive cho máy tính trên Mac (đăng nhập katami080437, KHÔNG dùng tài khoản chung mkt.benhviendainam vì nhân viên dùng chung). Clip chưa đăng giữ nguyên, không tự xoá sau 3 ngày (chủ dặn 12/12). Chủ tính mua gói 30GB cho katami (khoảng 30 video/tháng x 200MB). Chủ không cần Gemini, không bật lồng tiếng tự động.

- 12/12/2026 chủ dặn: clip nào đã đăng lên kênh thì xoá cả mp4 lẫn THUMBNAIL.jpg khỏi thư mục "YouTube hằng ngày" ngay ở lượt 8h kế tiếp (so tiêu đề với youtube_list), để chủ không chọn nhầm clip cũ. Mỗi clip kèm ảnh `<tiêu đề> - THUMBNAIL.jpg` chép từ cột Y và file `<tiêu đề> - MÔ TẢ.txt` (caption) để chủ copy dán.
- 12/12/2026: mỗi clip 1 thư mục con `<ngày> <TRĨ|CÔ BÉ> - <tiêu đề>` trong "YouTube hằng ngày" (video, THUMBNAIL.jpg, MÔ TẢ.txt). Chỉ xoá thư mục của clip đã đăng; chủ bận thì để dồn.
- 12/12/2026 chủ chốt TÁCH KÊNH: kênh Bác sĩ Toàn (UCIKoXB7ZgNx4QbcscwTujRw) chỉ đăng TRĨ, 1 video/ngày lúc 8h. CÔ BÉ sẽ sang kênh YouTube riêng (chưa tạo); khi có kênh thì làm thư mục và lịch riêng.

**Cập nhật 2026-12-31:** bảng media đã chuyển lên app hồ sơ (mục Media), job YouTube đọc bằng `media_app.py ds TRĨ`, ảnh khung đầu lấy trường `anh_dau`.
