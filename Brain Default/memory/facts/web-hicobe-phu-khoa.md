---
type: business
created: 2026-12-13
updated: 2026-12-13
source: chat 2026-12-13 (45cdbf7d)
---
Chủ yêu cầu làm web hicobe.vn (thương hiệu Hi Cô Bé), nội dung chăm sóc phụ khoa, tương tự web trĩ [[web-cam-nang-benh-tri-bac-si-toan]]. Đây là tên chủ chọn trong các tên đã đề xuất ở [[ten-thuong-hieu-dich-vu-co-be]].

**Trạng thái 13/12/2026:** đã dựng (Astro, nhân bản khung web trĩ) ở `web/hicobe/`, tông hồng mận, 5 chuyên mục, 4 bài mẫu, bài tự kiểm tra khí hư, kho 58 chủ đề ở `ke-hoach/chu-de.md`. Bản xem thử: https://javis.srv2143864.hstgr.cloud/s/hicobe/ (noindex). Sửa xong chạy `npm run xem-thu`.
Còn thiếu: mua tên miền hicobe.vn (chưa xác minh còn trống), số Zalo, bác sĩ Sản phụ khoa đứng Ban chuyên môn (trang đang để chung chung, chưa có tên), bác sĩ duyệt 4 bài, ảnh minh hoạ trong bài.
**Lịch viết bài (13/12/2026 16:33):** chủ chọn bật ngay, 2 bài/ngày lúc 9h và 15h (nhắc việc r_60f8700878, chạy đầu 09:00 14/12/2026), kết quả báo về khung chat web.
- 13/12/2026: thêm chuyên mục Trẻ hoá vùng kín (tre-hoa-vung-kin) với 3 bài tân trang tiểu Eva, 15 chủ đề mới trong kho. 7 bài đã có 26 hình từ Wikimedia Commons; ảnh lâm sàng chỉ là ảnh hiển vi, soi mỏ vịt, nuôi cấy (làm mờ, bấm mới xem). Bài tân trang chỉ dùng sơ đồ, không ảnh chụp thật vùng kín, để an toàn quảng cáo Facebook.
- 13/12/2026 18:xx: chủ chê ảnh AI lộ, đã thay hero, 6 ảnh chuyên mục và 5 ảnh bìa bằng ảnh người thật Pexels (nguồn ghi ở public/images/credits.json). Lịch viết bài r_60f8700878 giờ lấy ảnh bìa từ Pexels qua scripts/tim-anh-pexels.sh, không tạo ảnh AI nữa.
- 13/12/2026 19:xx: chủ muốn khách dễ bấm chat và rõ thương hiệu. Đã đổi tên hiển thị thành 'Hi! Cô Bé', logo bong bóng chat chữ Hi!, trang chủ có khối chào kèm nút chat và 4 câu hỏi mẫu, ô mời chat giữa bài, nút chat cam nổi, thanh dưới điện thoại ưu tiên Chat hỏi kín. Mọi nút data-chat/data-ask mở khung chat (ChatWidget.astro).
- 13/12 20h: chủ chê màn đầu kêu gọi chat quá lộ, đã thay khối chat to bằng dòng giới thiệu nhẹ, nút chat màu thương hiệu, không nhún, khung mời bật sau 45 giây và không bật trong bài. Chủ chê ảnh nhiều người Tây: đã đổi hết sang người châu Á (Pexels). Kho ảnh châu Á miễn phí rất ít và lặp lại; muốn nhiều hơn thì mua ảnh stock trả phí hoặc dùng ảnh bệnh viện.
- 13/12/2026 21h40: thêm mục Tự kiểm tra (/cong-cu/: tính chu kỳ kinh và rụng trứng, ngày dự sinh, nguy cơ viêm phụ khoa, khí hư), Video (/video/, dữ liệu src/data/videos.json, đang trống) và Cộng đồng (/cong-dong/, hỏi ẩn danh mở khung chat, chỗ gắn group FB qua SITE.groupUrl trong config.ts).
- 13/12/2026 21h50: trang Hỏi đáp có 10 câu hỏi mẫu (src/content/hoi-dap), người hỏi dùng tên đã đổi kèm avatar chữ cái, người trả lời ghi "Ban chuyên môn Hi! Cô Bé", không bịa tên bác sĩ. Khi có bác sĩ thật thì đổi answeredBy.
- 13/12 22h25: menu chính = Trang chủ, Chuyên mục (xổ xuống 6 mục), Tự kiểm tra, Cộng đồng, Video, Hỏi đáp; vừa 1 hàng trên điện thoại. Chủ bỏ công cụ tính chu kỳ kinh và ngày dự sinh (file cất ở web/hicobe/_da-bo/), mục Tự kiểm tra còn khí hư + nguy cơ viêm.
- 13/12 22h35: chủ thấy menu chật, đã bỏ Hỏi đáp khỏi menu chính, gộp vào Cộng đồng (trang Cộng đồng có mục Câu hỏi được quan tâm dẫn sang /hoi-dap/; đang ở Hỏi đáp thì Cộng đồng sáng). Menu còn 5 mục.
- 13/12 23h10: chủ thấy web đơn sắc hồng, "PR quá". Đổi sang 2 tông: xanh dương đậm (#1d5fa6, navy #15365a) làm màu chính cho menu, link, dải trên, chân trang; hồng (#c2366f) chỉ cho logo Hi!, chữ "cô bé" và các nút chat; mỗi chuyên mục một màu nhãn. CSS cũ cất ở web/hicobe/_da-bo/global.before-color.css.
- 13/12 23h15: chủ chê nhiều màu. Chốt bảng màu: xanh dương (chủ đạo, kèm navy và xanh nhạt) + hồng (logo Hi!, chữ "cô bé", nút chat) + xám trung tính. Bỏ xanh ngọc, xanh lá, tím, cam; nhãn chuyên mục cùng một màu navy. Riêng thang nguy cơ trong công cụ đánh giá vẫn giữ đỏ/vàng/xanh.
- 13/12 23h25: chủ chê "Hỏi chuyên gia" nghe cùi, mọi nút và câu mời trên web đổi thành "Hỏi bác sĩ" / "bác sĩ trả lời". Bài mới cũng dùng chữ bác sĩ, không dùng chuyên gia.
- 14/12/2026 23:59: tạo Google Sheet "TiểuEva - Duyệt bài y khoa" (ID 19oD8u8K9yHvnPWC59CUbW8R7pU5NblOm6gABhpEnGnU, katami080437, chưa chia sẻ ai). Cột: A STT, B bài, C link, D chuyên mục, E ngày đăng, F tóm tắt, G câu cần soi, H bác sĩ duyệt (dropdown 5 BS), I tick Duyệt, J cần sửa gì, K ngày Javis ghi nhận. 9 bài. 15/12 00:03 đã nối vào lịch r_60f8700878 (9h, 15h): tick I + tên BS ở H thì gắn reviewedAt + reviewer, ghi chú J thì sửa bài và bỏ tick.
- 15/12/2026 00:30: chủ chọn ẨN 2 chuyên mục Kinh nguyệt và Mang thai sau sinh (chưa có bài). config.ts: ALL_CATEGORIES + hidden, CATEGORIES đã lọc; không tạo trang, 2 URL cũ 302 về /bai-viet/ (public/_redirects); thêm 404.astro (trước đó URL lạ trả 200 trang chủ). chu-de.md ghi TẠM NGƯNG 2 mục để lịch viết bỏ qua. Mở lại: bỏ hidden, xoá dòng _redirects và dòng TẠM NGƯNG.
- 15/12/2026 08:25: chủ chọn ô lớn trang chủ = bài mới nhất theo pubDate (nhãn 'Bài mới · dd/mm'), 4 ô nhỏ = bài chủ lực HOME_FEATURED.
