# Ảnh bìa Freepik cho Hi Cô Bé

Freepik nay đổi tên thành Magnific. Script: `scripts/anh-freepik.cjs`.
**Chưa chạy lần nào với key thật**, mới thử bằng dữ liệu giả.

## Trước khi trả tiền
Tài liệu API (đọc ngày 13/12/2026, [pricing](https://docs.magnific.com/pricing)) ghi:
- Gói Premium, Premium+, Pro: tải ảnh kho qua API **không trừ credit**, tối đa **100 lượt tải/ngày**.
- Tạo ảnh AI qua API thì trừ credit (web này không dùng).

Vẫn nên xem lại trên trang mua gói là có mục API key, vì giá và quyền có thể đổi.

## Đặt key (chọn 1 cách)
1. Trên VPS (kín hơn): tạo file `~/.config/javis/freepik.env` có dòng `FREEPIK_API_KEY=key-của-bạn`.
2. Trong trang Files của Javis: đổi tên `Javis/freepik.env.mau` thành `Javis/freepik.env`, dán key sau dấu `=`.

Cũng nhận biến môi trường `FREEPIK_API_KEY`. Đừng dán key vào khung chat (nội dung chat được lưu lại), đừng đặt trong thư mục `web/`.

## Chạy thử với key thật
Trong thư mục `web/hicobe`:

```bash
node scripts/anh-freepik.cjs tim "doctor consulting woman"   # xem /tmp/fp-hicobe/luoi.png
node scripts/anh-freepik.cjs lay <slug-bai> <id>             # gắn làm bìa bài đó
```

Lệnh `lay` **ghi đè ảnh bìa** của bài, nên thử với bài chưa ưng bìa. Sau đó `npm run xem-thu`.

## Gọi trong lịch 9h và 15h
Lịch là nhắc việc `r_60f8700878`. Mình **chưa sửa lịch**. Khi đã có key và chạy thử ổn, nhắn Javis: "Sửa bước 4 lịch Hi Cô Bé theo file hướng dẫn Freepik". Nội dung bước 4 mới:

> 4. Ảnh bìa: trong thư mục web chạy `node scripts/anh-freepik.cjs tim "<bối cảnh phòng khám, tiếng Anh, ví dụ doctor consulting woman>"`. Nếu dòng cuối là `KET_QUA: OK`, mở /tmp/fp-hicobe/luoi.png xem bằng mắt, chỉ chọn ảnh chụp thật, người Việt/châu Á, kín đáo, không có vẻ AI, rồi chạy `node scripts/anh-freepik.cjs lay <slug> <id>`. Không ảnh nào đạt, hoặc kết quả khác OK: KHÔNG dừng bài, lấy ảnh Pexels như sau: (giữ nguyên nội dung bước 4 cũ). Vẫn KHÔNG dùng ảnh AI. Ghi trong báo cáo ảnh bìa lấy từ đâu.

Thiếu key hay lỗi mạng, script đều thoát mã 0 và in `KET_QUA: CHUA_CO_KEY` hoặc `LOI`, bài vẫn viết tiếp.
Lịch web trĩ (cũng 9h, 15h) không đụng tới.

## Script lọc thế nào
- Chỉ ảnh chụp ngang, lọc người Đông Nam Á rồi Đông Á, ưu tiên tiêu đề có "Vietnam".
- Loại ảnh AI: bộ lọc của Freepik, chữ trong tiêu đề/đường dẫn, cờ `is_ai_generated` (không có cờ cũng loại), nhãn AI trong file.
- Loại từ khoá và ảnh có chữ liên quan vùng kín, khoả thân, đồ lót.

**Giới hạn:** script đọc chữ, không nhìn được ảnh. Phải xem lưới ảnh trước khi chọn.

## Lưu ý bản quyền
[Điều khoản giấy phép](https://www.magnific.com/legal/terms-of-use) cấm dùng ảnh người theo cách làm họ bị nhìn xấu đi hoặc khó chịu, và ảnh ghi "editorial" không được dùng cho kinh doanh. Với bài về bệnh, nên chọn cảnh bác sĩ tư vấn, tránh chân dung khiến người xem nghĩ người mẫu mắc bệnh.

## Chưa kiểm chứng (chỉ đọc tài liệu, chưa gọi thật)
| Mục | Đang dùng | Nếu sai sẽ thấy |
|---|---|---|
| Máy chủ, header key | `api.magnific.com`, `x-magnific-api-key` | HTTP 401/403/404 |
| Tìm ảnh | `GET /v1/resources` với `term`, `limit`, `order` | HTTP 400 |
| Bộ lọc | `filters[ai-generated][excluded]`, `filters[content_type][photo]`, `filters[orientation][landscape]`, `filters[people][ethnicity]` = `southeast-asian`, `east-asian` | HTTP 400, hoặc bị bỏ qua và ra ảnh sai |
| Độ đúng của lọc châu Á, từ "vietnamese" | chưa biết | ảnh người không đúng |
| Ảnh xem trước | `image.source.url`, `image.type` | ảnh bị bỏ vì không xem trước được |
| Cờ AI ở trang chi tiết | `is_ai_generated`, `has_prompt` | mọi ảnh bị loại "không xác nhận" |
| Tải ảnh | `.../download?image_size=large`, trả `data.url` | "không trả link tải" |
| Máy chủ file ảnh | chỉ nhận `freepik.com`, `magnific.com`, `cdnpk.net` | "máy chủ lạ" |
| Tìm và xem chi tiết có tính phí không | chưa thấy ghi rõ | xem mục dùng API trong tài khoản |
| Điều khoản riêng cho API | trang chặn (403), chưa đọc được | tự mở [api-services](https://www.magnific.com/legal/api-services) |

## Kiểm lại script
`node scripts/test-anh-freepik.cjs` (không cần key, không gọi mạng, không sửa web).
