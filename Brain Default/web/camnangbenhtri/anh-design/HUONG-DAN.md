# Hướng dẫn gửi ảnh cho web camnangbenhtri (dành cho designer)

## Ảnh bìa bài viết
- Tỉ lệ **16:9**, tối thiểu **1600 x 900 px**. JPG, PNG hoặc WebP, dưới 5MB.
- Nội dung chính đặt ở giữa khung. Thẻ bài trên trang chủ cắt nhỏ còn 720 x 405.
- **Không chèn chữ** vào ảnh. Tiêu đề bài đã hiện bằng chữ của web, chữ trong ảnh còn bị cắt khi thu nhỏ.
- Không dùng ảnh lâm sàng thật làm ảnh bìa.
- **Tên file = slug bài**, ví dụ `tri-hon-hop-la-gi.jpg`. Danh sách slug ở file `DANH-SACH-SLUG.txt` cùng thư mục.

## Gửi ảnh
Bỏ ảnh vào thư mục `web/camnangbenhtri/anh-design/bia/` trên trang Tệp tin của Javis (kéo thả được). Hoặc gửi ảnh trong chat Javis, kèm câu "ảnh bìa cho bài <slug>".

Sau đó nhắn Javis "thay ảnh design". Javis chạy `node scripts/thay-anh-design.cjs` rồi `npm run xem-thu`. File gốc được chuyển sang `anh-design/da-thay/`.

## Ảnh minh hoạ trong bài: làm theo mã ô hình
Danh sách đặt hàng nằm ở `anh-design/DAT-HANG-HINH.md`: 64 ô trên 14 bài, mỗi ô có **mã** dạng `<slug bài>-H<số>` (ví dụ `benh-tri-la-gi-H2`), mô tả cần vẽ, nhãn tiếng Việt, vị trí, kích thước. Làm 10 ô ưu tiên ở đầu file trước.

- **Tên file = mã ô**, giữ đúng chữ H viết hoa, không dấu cách: `benh-tri-la-gi-H2.png`. PNG, JPG hoặc WebP.
- Ngang **1200 px** (lớn hơn cũng được, script tự thu nhỏ). Không cao quá tỉ lệ 4:3 trừ ô ghi khác. Chữ trong hình to, đọc được trên điện thoại.
- Ô ghi "Dùng chung bản vẽ: <mã khác>" thì không cần nộp file riêng: nộp bản vẽ gốc là các ô dùng chung tự nhận theo.
- Không cần viết chú thích: chú thích lấy từ dòng "Chú thích trên web" của ô trong DAT-HANG-HINH.md.
- Hình có nhãn y khoa (ô ghi "Cần bác sĩ duyệt: Có"): bác sĩ duyệt nhãn trước khi gửi.

## Thay ảnh trong bài
1. Bỏ ảnh vào `web/camnangbenhtri/anh-design/trong-bai/` (trang Tệp tin của Javis, kéo thả được).
2. Nhắn Javis "thay ảnh trong bài". Javis chạy:
   - `node scripts/thay-anh-trong-bai.cjs --kiem-tra` (chỉ soát tên file, không sửa gì, tuỳ chọn)
   - `node scripts/thay-anh-trong-bai.cjs`
   - `npm run xem-thu`
3. Script tự thu ảnh về ngang 1200px, đặt vào đúng ô (thay ảnh Wikimedia cũ hoặc điền ô trống), dòng nguồn đổi thành "Ảnh: Ban biên tập", rồi chuyển file gốc sang `anh-design/da-thay/`.
4. File tên sai mã: script báo lỗi rõ và để nguyên file trong `trong-bai/`. Sửa tên rồi chạy lại.
5. Muốn đổi hình của một ô đã thay: nộp file mới cùng mã, chạy lại là ghi đè.
6. Xem thử bài: `https://javis.srv2143864.hstgr.cloud/s/camnangbenhtri/bai-viet/<slug>.html`. Mỗi hình có neo theo mã, thêm `#<mã>` vào cuối link để nhảy tới đúng ô.
