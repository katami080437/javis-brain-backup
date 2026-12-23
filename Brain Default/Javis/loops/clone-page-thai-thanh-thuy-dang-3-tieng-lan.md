---
type: loop
name: "Clone page Thái Thanh Thủy - đăng 3 tiếng/lần"
slug: clone-page-thai-thanh-thuy-dang-3-tieng-lan
enabled: false
mode: full
goal: custom
quiet_hours: '23-6'
interval_min: 90
owner_chat: "web:1aff5f9aa5ac4cc2aa9ac80d6e0c9bb4"
updated: 2026-11-28
---

Việc: đăng lại nội dung page nguồn 302962092907942 lên 2 page đích, mỗi lần chạy đăng ĐÚNG 1 bài.

Dữ liệu (đường dẫn tuyệt đối):
- Hàng đợi: /brains/Brain Default/bao-cao/clone-page/queue.json (99 bài xếp cũ đến mới, trường posts[].n bắt đầu từ 1, posts[].message là nội dung gốc).
- Trạng thái: /brains/Brain Default/bao-cao/clone-page/state.json, dạng {"next_n": số, "last_page": id page vừa đăng}. next_n là số thứ tự bài kế tiếp cần đăng, dùng CHUNG cho cả 2 page.

QUY TẮC CỨNG: mỗi bài nguồn (mỗi n) chỉ được đăng lên ĐÚNG MỘT page, tuyệt đối không đăng cùng một bài lên cả 2 page. Hai page luôn nhận hai bài KHÁC nhau.

Mỗi lần chạy:
1. Đọc state.json. Page đích = page KHÁC với last_page (hai page là 405776069292039 và 1272039409324506). Cách này làm 2 page luân phiên, mỗi page cách nhau 3 tiếng.
2. Nếu next_n lớn hơn 99 thì báo "đã đăng xong toàn bộ" và dừng.
3. Lấy bài có n = next_n trong queue.json.
4. Viết lại NHẸ phần chữ: đổi vài từ, câu mở đầu hoặc thứ tự một vài ý nhỏ cho khác bản gốc, giữ nguyên ý, số liệu, hotline, địa chỉ, tên bác sĩ. Bỏ ký hiệu ** (Facebook không hiển thị in đậm). Không thêm cam kết y tế hay con số mới. Giữ độ dài gần bản gốc.
   BẮT BUỘC xoá chữ (chủ yêu cầu 28/11/2026, thay luật đổi chữ cũ): trước khi đăng, XOÁ hẳn mọi dòng ngắn hoặc cụm có "môi bé", "môi lớn", "môi nhỏ", "làm hồng", "sắc tố", "chem chép", "làm đầy môi", "thu gọn môi" (không phân biệt hoa thường) và hashtag tương ứng (#ThuGonMoiBe, #LamHong...). KHÔNG thay bằng từ khác. Có thể dùng hàm clean() trong Javis/scripts/fb_clean_rules.py. Kiểm lại message không còn cụm nào trong danh sách rồi mới đăng.
5. Lấy media của bài gốc: gọi fb_page_media_fetch với page_id=302962092907942 và post_id=src_id của bài. Công cụ tải tệp về vault và trả danh sách "file" (đường dẫn tương đối trong vault).
   - Nếu công cụ fb_page_media_fetch không có hoặc báo lỗi: KHÔNG đăng, không cập nhật state, báo đúng lỗi rồi dừng. Không tự đăng bản chỉ có chữ, vì bài gốc có media.
   - Nếu bài gốc không có media (media_count = 0): đăng chữ bằng fb_page_post.
6. Đăng lên page đích đã chọn, dùng message đã viết lại:
   - Có video: fb_page_video với video = đường dẫn file, message = nội dung. Facebook xử lý video vài phút rồi bài mới hiện.
   - Có đúng 1 ảnh: fb_page_photo với photo = đường dẫn file, message = nội dung.
   - Có nhiều ảnh: fb_page_album theo mô tả tham số của công cụ.
   Chỉ cập nhật state.json (next_n cộng 1 và last_page = page vừa đăng) SAU KHI công cụ đăng báo thành công. Nếu lỗi thì không cập nhật state, không thử lại trong lượt này, và báo đúng thông báo lỗi.
7. Báo ngắn: page nào, bài số mấy trên 99, loại media đã đăng, id trả về.

Lưu ý: không xoá hay sửa bài nào. Không đăng quá 1 bài mỗi lần chạy. Khi công cụ fb_page_media_fetch chưa bật thì loop chỉ báo lỗi, không đăng gì.
