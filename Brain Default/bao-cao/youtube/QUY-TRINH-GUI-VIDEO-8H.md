# Quy trình 8h: chuẩn bị 2 video YouTube để chủ đăng tay

**Cập nhật 12/12/2026 tối: kênh Bác sĩ Toàn CHỈ đăng TRĨ. CÔ BÉ tách sang kênh riêng (chủ chưa tạo kênh), nên KHÔNG chọn video CÔ BÉ cho tới khi có kênh mới và quy trình riêng.**
Chủ chốt 2026-12-12: mỗi sáng 8h chép 1 video TRĨ vào thư mục Drive "YouTube hằng ngày" của katami080437 (mỗi clip 1 thư mục con gồm video, THUMBNAIL.jpg, MÔ TẢ.txt; tên file video = tiêu đề), báo vào chat web. Chủ mở YouTube Studio trên Mac, chọn file từ Google Drive (Drive cho máy tính đăng nhập katami080437), dán mô tả, đăng Công khai. Chưa qua kiểm duyệt API nên KHÔNG dùng youtube_upload (video sẽ bị khoá riêng tư).

Script: `python3 -I "/brains/Brain Default/bao-cao/youtube/chuan-bi-video.py" <lệnh>`. Thư mục Drive đích: ID `1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp`.

## Bước 1, chọn video
Từ 01/01/2027 bảng media nằm trên APP HỒ SƠ (mục Media), không còn ở Google Sheet. Đọc: `python3 "/brains/Brain Default/bao-cao/media-sheet/media_app.py" ds TRĨ --ra /tmp/media_tri.json` (KHÔNG lấy tab `CÔ BÉ`). Trường: `trang_thai`, `ket_qua`, `ma`, `ngay` (ngày tạo), `dinh_dang`, `link` (link Drive), `anh_dau` (ID ảnh khung đầu). Lệnh lỗi thì báo nguyên văn, không quay lại đọc Sheet.
Mỗi tab chọn 1 video, theo thứ tự Ngày tạo cũ nhất trước, BỎ QUA dòng:
- Mã đã có trong `bao-cao/youtube/da-gui.json`.
- `trang_thai` = "Huỷ", hoặc `link` trống.
- KHÔNG loại video vì "Vi phạm CS" hay VPCS: đó là bị Meta từ chối quảng cáo, không liên quan YouTube (chủ chốt 2026-12-12).
Không còn video hợp lệ thì báo rõ tab đó đã hết, không gửi trùng.

## Bước 2, đọc nội dung và đặt tiêu đề
Chạy `khung "<link I>"` rồi xem ảnh lưới 8 khung (đọc phụ đề cháy trên hình).
Tiêu đề tiếng Việt, 50 đến 90 ký tự, nói đúng nội dung video, có từ khoá bệnh. KHÔNG ghi tên khách hàng, KHÔNG hứa khỏi 100%, không giật tít, không hashtag, không dùng ký tự # % & / : ? " * < > |.

## Bước 3, chép vào Drive (MỖI CLIP 1 THƯ MỤC CON, chủ dặn 12/12/2026)
1. Tạo thư mục con: `create_file(title="<YYYY-MM-DD> TRĨ - <tiêu đề>", parentId=1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp, contentMimeType="application/vnd.google-apps.folder")`, lấy `<id thư mục con>`.
2. Video: `copy_file(fileId=<ID từ link I>, parentId=<id thư mục con>, title="<tiêu đề>.mp4")`. Rồi `ghidrive <Mã> "<tiêu đề>" <id bản chép>`. Tên file mp4 = tiêu đề vì Studio lấy tên file làm tiêu đề.
3. Thumbnail: nếu trường `anh_dau` của video đó có ID, `copy_file(fileId=<ID anh_dau>, parentId=<id thư mục con>, title="THUMBNAIL.jpg")`. `anh_dau` trống thì bỏ qua, báo trong tin nhắn. Studio chỉ cho chọn 3 khung tự động, nên chủ dùng "Tải tệp lên" chọn file này (kênh cần xác minh SĐT).
4. Mô tả: viết theo mẫu ở Bước 5 rồi `create_file(title="MÔ TẢ.txt", parentId=<id thư mục con>, textContent=<mô tả>, contentMimeType="text/plain", disableConversionToGoogleType=true)`. Chủ mở file, Cmd+A, Cmd+C, dán vào ô mô tả.
Chép lỗi (hết dung lượng, không có quyền) thì báo rõ lỗi. Dự phòng: `tai <Mã> "<link I>" "<tiêu đề>"` để tải về máy chủ, rồi `ghi <Mã> "<tiêu đề>" "<file>"`, gửi link tải dạng `[Tải video](<youtube-hang-ngay/YYYY-MM-DD/<tên file>.mp4>)`.

## Bước 4, dọn clip ĐÃ ĐĂNG (chỉ clip đã đăng; clip CHƯA đăng giữ nguyên dù bao lâu, chủ bận thì để dồn)
1. `youtube_list(limit=50)` lấy tiêu đề các video đã lên kênh. Tool lỗi thì KHÔNG xoá gì, báo 1 dòng.
2. `search_files(query="parentId = '1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp'")` lấy các thư mục con. Thư mục nào có phần tiêu đề (sau dấu " - " đầu tiên) TRÙNG một tiêu đề trên kênh thì `trash_file(<id thư mục con>)` (cả thư mục cùng 3 file bên trong) và `daxoa <drive_id mp4>` nếu có trong `da-gui.json`. So khớp bỏ qua hoa/thường và khoảng trắng thừa. Không đụng thư mục vừa tạo hôm nay.
3. KHÔNG chạy `cu` để xoá bản chép quá 3 ngày nữa. Vẫn chạy `don` để xoá file dự phòng trên máy chủ quá 3 ngày.
4. Đếm số thư mục con chưa đăng còn lại. Nếu quá 20 thì nhắc chủ trong tin báo (dung lượng Drive). Tin báo ghi 1 dòng: đã dọn những clip nào vì đã đăng, còn bao nhiêu clip chờ đăng.

## Bước 5, báo về chat
Ngắn gọn. Mỗi video: mã, tên thư mục con trong [YouTube hằng ngày](https://drive.google.com/drive/folders/1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp), và 1 khối ```code``` mô tả riêng (để chủ bấm chép): câu 1 nêu vấn đề người xem gặp, 2 đến 3 câu tóm nội dung, câu "Video chỉ mang tính tham khảo, nên thăm khám trực tiếp với bác sĩ.", rồi 1 dòng link web (BẮT BUỘC, chủ dặn 15/12/2026): "Đọc thêm về bệnh trĩ: <link>". <link> = bài trên byetri.vn cùng chủ đề video nếu có (lấy danh sách bài từ https://byetri.vn/sitemap-0.xml, chọn bài khớp nhất, mở thử phải trả 200), không có bài khớp thì dùng https://byetri.vn. Dòng cuối 3 đến 5 hashtag viết liền không dấu. Không tên khách, không hứa khỏi 100%, không số điện thoại.
Cuối tin kèm link [YouTube Studio](https://studio.youtube.com/channel/UCIKoXB7ZgNx4QbcscwTujRw/videos/upload?d=ud) và nhắc: Chọn tệp, Google Drive > My Drive > YouTube hằng ngày, chọn file, dán mô tả, Tiếp 3 lần, Công khai, Xuất bản.
