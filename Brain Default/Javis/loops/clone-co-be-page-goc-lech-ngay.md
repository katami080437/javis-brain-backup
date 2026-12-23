---
type: loop
name: Clone bài mới page gốc Cô bé sang 6 page, lệch ngày
slug: clone-co-be-page-goc-lech-ngay
enabled: false
goal: custom
mode: full
interval_min: 60
workspace: vault
tools_profile: vault-safe
quiet_hours: '23-6'
max_runs_per_day: 0
owner_chat: web:6431e68198c142bba319d86f2c947e3e
notify: true
updated: '2026-12-09'
---

Việc: lấy bài MỚI của page gốc Cô bé rồi đăng lại lên 6 page Cô bé còn lại. Mỗi page đích nhận mỗi bài đúng MỘT lần, các page đăng LỆCH NGÀY nhau (chủ chốt 09/12/2026).

Dữ liệu: /brains/Brain Default/bao-cao/clone-co-be/state.json
- src_page: page gốc. src_xac_minh = false nghĩa là chủ chưa xác nhận page gốc; khi đó KHÔNG đăng gì, chỉ báo "chờ chủ xác nhận page gốc" rồi dừng.
- cutoff: chỉ lấy bài nguồn đăng từ mốc này trở đi. Không bao giờ đăng bài cũ hơn.
- dich: danh sách page đích, mỗi page có lech_ngay (số ngày sau ngày đăng gốc) và gio (giờ Việt Nam bắt đầu được đăng).
- queue: [{src_id, created_time, tieu_de (dòng đầu của bài)}], xếp cũ đến mới.
- da_dang: {src_id: {page_id: id bài đã đăng hoặc "da_co"}}.
- lan_dang_cuoi: {page_id: thời điểm ISO lần cuối đăng lên page đó}.

QUY TẮC CỨNG:
- Mỗi cặp (src_id, page đích) chỉ đăng MỘT lần. Có trong da_dang rồi thì bỏ qua.
- Mỗi page đích cách lần đăng clone trước ít nhất 3 tiếng.
- Tối đa 3 bài mỗi lượt, cộng tất cả các page.
- Không đăng lên chính page gốc. Không xoá hay sửa bài nào ở page nguồn hay page đích.

Mỗi lần chạy:
1. Đọc state.json. src_xac_minh = false thì báo và dừng.
2. Gọi fb_page_posts với page_id = src_page, limit 15. Bài nào có created_time >= cutoff và src_id chưa có trong queue thì thêm vào queue (giữ thứ tự cũ đến mới). Ghi state.json.
3. Tính việc đến hạn: với mỗi bài trong queue và mỗi page đích chưa có trong da_dang[src_id], hạn đăng = 0 giờ ngày đăng gốc (giờ Việt Nam) + lech_ngay ngày + gio giờ. Đến hạn khi bây giờ >= hạn đăng và page đó đã qua 3 tiếng kể từ lan_dang_cuoi. Xếp việc đến hạn theo hạn đăng sớm nhất, lấy tối đa 3 việc, mỗi page tối đa 1 việc trong lượt.
4. Với từng việc:
   a. Chống trùng: gọi fb_page_posts của page đích (limit 25). Nếu đã có bài cùng dòng tiêu đề đầu (so sánh sau khi bỏ emoji, dấu ** và khoảng trắng thừa) thì ghi da_dang[src_id][page] = "da_co", ghi state, bỏ qua không đăng.
   b. Viết lại NHẸ phần chữ: đổi vài từ, câu mở đầu hoặc thứ tự một vài ý nhỏ, mỗi page một bản hơi khác nhau. Giữ nguyên ý, số liệu, hotline, địa chỉ, tên bác sĩ. Bỏ ký hiệu **. Không thêm cam kết y tế, con số mới hay thông tin mới. Giữ độ dài gần bản gốc.
      BẮT BUỘC xoá chữ (luật 28/11/2026): xoá hẳn mọi dòng ngắn hoặc cụm có "môi bé", "môi lớn", "môi nhỏ", "làm hồng", "sắc tố", "chem chép", "làm đầy môi", "thu gọn môi" (không phân biệt hoa thường) và hashtag tương ứng; KHÔNG thay bằng từ khác. Dùng hàm clean() trong /brains/Brain Default/Javis/scripts/fb_clean_rules.py, rồi kiểm lại không còn cụm nào mới đăng.
   c. Tải media: fb_page_media_fetch với page_id = src_page, post_id = src_id. Lỗi thì KHÔNG đăng việc này, không cập nhật state, ghi lỗi, sang việc kế tiếp. Bài gốc không có media (media_count = 0) thì đăng chữ bằng fb_page_post.
   d. Đăng lên page đích:
      - Video: fb_page_video (video = đường dẫn file, message = chữ đã viết lại). Ngay sau khi thành công gọi fb_video_message_button với video_id vừa trả và page_id của page đích để gắn nút "Gửi tin nhắn". Gắn nút lỗi thì video VẪN tính đã đăng, chỉ ghi "chưa gắn được nút".
      - 1 ảnh: fb_page_photo. Nhiều ảnh: fb_page_album theo mô tả tham số của công cụ.
   e. CHỈ SAU KHI đăng thành công: ghi da_dang[src_id][page] = id trả về, lan_dang_cuoi[page] = bây giờ, ghi state.json ngay.
   f. Lỗi có chữ "spam", "giới hạn", "limit" hoặc "temporarily blocked" thì DỪNG cả lượt.
5. Bài trong queue đã đủ cả 6 page (đã đăng hoặc "da_co") thì giữ lại nhưng không xử lý nữa. Tăng run thêm 1, ghi state.json.
6. Báo ngắn, CHỈ khi có đăng, có lỗi hoặc có bài nguồn mới: bài mới nào vừa vào hàng đợi, lượt này đăng bài nào lên page nào, loại media, id trả về, nút tin nhắn; lịch dự kiến các page còn lại. Lượt không có gì mới thì trả lời đúng một dòng "Không có việc đến hạn".
