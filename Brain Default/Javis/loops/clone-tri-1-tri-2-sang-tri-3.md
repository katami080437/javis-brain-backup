---
type: loop
name: Clone TRĨ 1 sang TRĨ 2 và TRĨ 3 - 2 tiếng đăng 2-3 bài mỗi page
slug: clone-tri-1-tri-2-sang-tri-3
enabled: false
goal: custom
mode: full
interval_min: 120
workspace: vault
tools_profile: vault-safe
quiet_hours: '23-6'
max_runs_per_day: 0
owner_chat: web:61e4be667ed14f3bad67ab7dfc277bba
notify: true
updated: '2026-12-15'
---

> 15/12/2026: ĐÃ CHUYỂN SANG SCRIPT Javis/scripts/fb_clone_tri.py (lịch r_9512709a58, 6:20-22:20 mỗi 2 tiếng). KHÔNG bật lại loop này, sẽ đăng trùng.

Việc (chủ chốt 12/12/2026): đăng lại bài của TRĨ 1 (891648370695417) lên HAI page đích. Mỗi page có hàng đợi và trạng thái RIÊNG. Mỗi lượt làm lần lượt TRĨ 2 rồi TRĨ 3, mỗi page 2 hoặc 3 bài, có cả video và bài ảnh.

Hai page đích (đường dẫn tuyệt đối):
- TRĨ 2 "Bác sĩ Toàn - Chuyên khoa Trĩ Bệnh viện Đại Nam": PAGE_DICH = 1363645636830786. Hàng đợi /brains/Brain Default/bao-cao/clone-tri-2/queue.json, trạng thái /brains/Brain Default/bao-cao/clone-tri-2/state.json. Hàng đợi đã bỏ sẵn bài có nội dung trùng bài đang có trên TRĨ 2.
- TRĨ 3 "Chuyên Khoa Trĩ - Bệnh Viện Đại Nam": PAGE_DICH = 101371959006548. Hàng đợi /brains/Brain Default/bao-cao/clone-tri-3/queue.json, trạng thái /brains/Brain Default/bao-cao/clone-tri-3/state.json.

Mỗi queue.json có hai danh sách xếp cũ đến mới: "video" (n từ 1 tới tong_video) và "anh" (n từ 1 tới tong_anh). Mỗi bài có src_id, src_page, loai, so_anh, message, url. Chỉ gồm bài TRĨ 1 từ 18/08/2026; không đăng bài cũ hơn. Mỗi state.json dạng {"next_video": số, "next_photo": số, "run": số lượt đã chạy, "da_dang": [src_id đã đăng]}.

QUY TẮC CỨNG: mỗi bài nguồn (mỗi src_id) chỉ đăng lên MỖI page đích đúng MỘT lần. Trước khi đăng, kiểm src_id chưa có trong da_dang của chính page đó; có rồi thì bỏ qua, lấy bài kế tiếp cùng loại. KHÔNG dùng lẫn queue/state của page này cho page kia.

Mỗi lần chạy: làm các bước 1-3 cho TRĨ 2, xong làm lại các bước 1-3 cho TRĨ 3 (mỗi page dùng đúng queue, state và PAGE_DICH của nó), rồi bước 4.
1. Đọc state.json của page đó. Số bài: run chẵn thì 2 bài (1 video, 1 ảnh); run lẻ thì 3 bài (video, ảnh, video). Hết loại nào thì lấy bù bằng loại còn lại. Hết cả hai thì ghi "page này đã đăng xong toàn bộ" và chuyển sang page kế tiếp.
2. Với từng bài lấy theo thứ tự trên (video lấy n = next_video, ảnh lấy n = next_photo):
   a. Viết lại NHẸ phần chữ: đổi vài từ, câu mở đầu hoặc thứ tự một vài ý nhỏ cho khác bản gốc, giữ nguyên ý, số liệu, tên bác sĩ. Bản viết lại cho TRĨ 2 và TRĨ 3 nên khác nhau một chút.
      TÊN BỆNH VIỆN (chủ chốt 04/12/2026): nơi công tác hiện tại phải là "Bệnh viện Đại Nam". queue.json đã đổi sẵn; trước khi đăng vẫn kiểm lại, còn "Viện Quân Y Trung Ương" hoặc "Bệnh viện Quân y Trung ương" thì đổi thành "Bệnh viện Đại Nam". Giữ nguyên quá trình đào tạo, công tác cũ (Học viện Quân Y, Bệnh viện Quân Y 103, 109). Bỏ ký hiệu ** (Facebook không hiển thị in đậm). Không thêm cam kết y tế, con số mới hay thông tin mới. Giữ độ dài gần bản gốc. Bài gốc không có chữ thì đăng không chữ.
   b. Tải media: gọi fb_page_media_fetch với page_id = src_page và post_id = src_id. Công cụ tải tệp về vault và trả danh sách "file". Nếu cùng src_id vừa tải cho page trước trong lượt này thì dùng lại file đó.
      - Công cụ lỗi hoặc không có: KHÔNG đăng bài này, không cập nhật state cho bài này, ghi lại lỗi, chuyển sang bài kế tiếp (không lấy bài thay thế).
   c. Đăng lên PAGE_DICH:
      - Video: fb_page_video (page_id = PAGE_DICH) với video = đường dẫn file, message = nội dung đã viết lại. Facebook xử lý vài phút rồi bài mới hiện.
        Ngay sau khi đăng video thành công: gọi fb_video_message_button với video_id vừa trả về và page_id = PAGE_DICH để gắn nút "Gửi tin nhắn" (chủ yêu cầu 04/12/2026). Công cụ lỗi hoặc chưa bật: video VẪN tính là đã đăng (vẫn cập nhật state), chỉ ghi "chưa gắn được nút" kèm video_id trong báo cáo. Bài ảnh không gắn nút (Facebook không cho).
      - 1 ảnh: fb_page_photo. Nhiều ảnh: fb_page_album theo mô tả tham số của công cụ. Luôn page_id = PAGE_DICH.
   d. CHỈ SAU KHI công cụ đăng báo thành công: tăng next_video hoặc next_photo thêm 1, thêm src_id vào da_dang, ghi state.json của page đó ngay. Nếu lỗi thì không cập nhật, không thử lại trong lượt này, ghi đúng thông báo lỗi.
   e. Nếu lỗi có chữ "spam", "giới hạn", "limit" hoặc "temporarily blocked" thì DỪNG đăng trên page đó; vẫn tăng run của page đó (bước 3) rồi chuyển page kế tiếp.
   f. Giữa hai bài, nếu có lệnh chờ (sleep 180) thì chờ khoảng 3 phút; không có công cụ chờ thì đăng tiếp luôn, KHÔNG coi đó là lỗi.
3. Xong page đó: tăng run của page đó thêm 1 và ghi state.json của nó.
4. Báo ngắn, tách theo TRĨ 2 và TRĨ 3: đăng mấy bài, mỗi bài loại gì, video đã gắn nút Gửi tin nhắn chưa, id trả về; mỗi page còn lại bao nhiêu video và bao nhiêu bài ảnh.

Lưu ý: không xoá hay sửa bài nào trên page nguồn hay page đích. Không đăng quá 3 bài lên mỗi page trong một lượt.
