---
type: business
created: 2026-12-12
updated: 2026-12-12
source: chat 2026-12-12 (e7f15a4c)
---
Chủ đang lên kế hoạch làm web cộng đồng chia sẻ kiến thức bệnh trĩ miễn phí (tên miền đang nghiêng về camnangbenhtri.vn, chưa mua tính đến 12/12/2026), rồi gắn bác sĩ của viện vào để chuyển đổi.
Bác sĩ đứng tên: TS.BS.CK1 Đỗ Trọng Toàn, chuyên khoa Hậu môn Trực tràng, Bệnh viện Đại Nam. Landing profile: https://bacsitoan.com.vn/ (hotline 0387457771).

**Vì sao:** web bài đăng tự động hằng ngày cần bác sĩ thật đứng tên để Google tin nội dung y khoa và để dẫn khách về đặt lịch.
**Áp dụng:** chủ chốt 12/12/2026: web phải trông thuần chia sẻ kiến thức, KHÔNG đưa bác sĩ Toàn lên nổi bật (không khung tác giả mỗi bài, không banner). Bác sĩ chỉ cài cắm nhẹ: trích lời trong một số bài, mục hỏi đáp, kênh 'hỏi chuyên gia' trung tính. Học vị và quá trình công tác cần chủ xác nhận trước khi đưa lên.

**Trạng thái 12/12/2026 11:17:** web đã dựng xong (Astro) ở `web/camnangbenhtri/`, 4 bài mẫu, kho 60 chủ đề ở `ke-hoach/chu-de.md`. Chủ chọn CHỜ MUA TÊN MIỀN rồi mới đưa lên mạng (dự kiến Cloudflare Pages). Còn thiếu: tên miền, số Zalo cho nút Hỏi chuyên gia, xác nhận học vị BS Toàn, bác sĩ duyệt 4 bài mẫu. Vòng đăng bài hằng ngày chỉ tạo sau khi web đã lên mạng.
**Cập nhật 12/12/2026 11:52:** chủ muốn duyệt bản http trước rồi mới mua tên miền. Bản xem thử: https://javis.srv2143864.hstgr.cloud/s/camnangbenhtri/ (link chia sẻ Javis, slug camnangbenhtri, file web/camnangbenhtri/preview/index.html, noindex). Sửa web xong chạy `npm run xem-thu` để cập nhật bản xem thử.

## Cập nhật 2026-12-12: đổi hướng sang nền tảng kết nối (kiểu HiSmile)
- Chủ chốt: không chỉ cài BS Toàn, mà làm nền tảng giới thiệu nhiều phòng khám trĩ, ăn phí (mẫu hismile.com.vn/doi-tac). Đại Nam là đối tác đầu tiên, ưu tiên.
- Lead đặt lịch đổ về Zalo (chủ chọn). Form sao chép nội dung + mở Zalo; mã ưu đãi đối soát tạm `CAMNANG` (chủ chưa chốt ưu đãi gì).
- Đã dựng: /tim-noi-kham/ (lọc tỉnh, phương pháp), hồ sơ phòng khám (collection phong-kham), /dang-ky-doi-tac/, nút chat "Hỏi chuyên gia" góc phải.
- Còn thiếu: số Zalo, địa chỉ + giờ làm Đại Nam, nội dung ưu đãi. Đã khuyên hỏi luật sư: tránh cắt % hoá đơn (dễ thành môi giới người bệnh), nên thu phí cố định hoặc theo lượt.

## Chốt giai đoạn (2026-12-12, sau đó)
- Giai đoạn 1: chỉ kéo truy cập, tạo niềm tin, khách chat/hỏi đáp qua Zalo, nhân viên của chủ điều hướng khám với BS Toàn. KHÔNG hiện danh bạ phòng khám.
- Giai đoạn 2: mới mở danh bạ phòng khám/bác sĩ. Code đã cất ở `web/camnangbenhtri/src/_giai-doan-2/` (có README cách bật lại).

**Cập nhật 13/12/2026 23:59 (port giống Hi! Cô Bé):** menu Trang chủ, Chuyên mục (xổ xuống), Tự kiểm tra, Cộng đồng, Video; Hỏi đáp gộp vào Cộng đồng. Màu: xanh lá #0e6b58 chủ đạo, cam #d9581a cho nút chat, xám trung tính. Chữ "chuyên gia" đổi thành "bác sĩ". Thêm công cụ Đánh giá nguy cơ bệnh trĩ, trang Cộng đồng, Video (chưa có video), 10 hỏi đáp mẫu trả lời bởi "Ban chuyên môn Cẩm Nang Bệnh Trĩ". Giữ quiz trĩ độ mấy nổi trên điện thoại, URL bài cũ giữ nguyên. Bản src cũ: web/camnangbenhtri/_da-bo/truoc-port-cobe/.
Bổ sung 14/12/2026 00:15: thêm xanh dương #1f5fae làm màu phụ cho phần kiến thức (link trong bài, nhãn chuyên mục, hộp Tóm tắt nhanh, mục lục, công cụ, khung trả lời hỏi đáp). Bản CSS trước: _da-bo/global.truoc-them-xanh-duong.css.
