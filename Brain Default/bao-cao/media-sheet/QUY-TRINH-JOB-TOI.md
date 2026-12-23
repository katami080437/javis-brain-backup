# Quy trình job chỉ 7:00 sáng (đã bỏ 20:00 từ 2026-11-17) bảng media (r_5a38f92287)

Cập nhật bảng media Google Sheets id 12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0, hai tab TRĨ và CÔ BÉ (bố cục giống nhau, hàng 1 là tiêu đề, KHÔNG xoá/sắp xếp dòng). Chỉ ĐỌC Meta và POS, tuyệt đối không bật/tắt/sửa gì trên Meta hay POS.

Cột (BỐ CỤC 23/12/2026: chèn cột Q "Media đã sửa" sau Ghi chú, các cột từ Chi phí ads trở đi lùi 1 cột so với trước; ghi chú cũ nói Q Chi phí, T SĐT, AA Post ID là bố cục CŨ) (bố cục gốc từ 2026-12-10, Trạng thái và Kết quả chuyển sang cạnh Thumbnail): A Thumbnail, B Trạng thái, C Kết quả, D Mã, E Ngày tạo, F Tháng, G Tên video, H Định dạng, I Link video, J-O nhân sự, P Ghi chú, Q Media đã sửa (ô tích của media, thêm 23/12; Javis không ghi trừ khi bỏ tích clip còn lỗi), R Chi phí ads, S Mess, T Giá mess, U SĐT, V Giá SĐT, W Số ad VPCS, X Ảnh Meta (ẩn), Y Cập nhật, Z Ảnh khung đầu (Javis, ẩn), AA Ảnh xem trước (Javis, ẩn), AB Post ID (Javis), AC Link bài (Javis), AD Lý do VPCS.

TRƯỚC KHI GHI: đọc hàng 1 của từng tab, đối chiếu tên cột với danh sách trên. Lệch thì DỪNG và báo, không ghi. Ghi chú cũ nào (memory, báo cáo trước 10/12) nói N, P, Q, S là Trạng thái, Chi phí, Mess, SĐT thì đó là bố cục CŨ, bỏ qua.

Javis CHỈ ghi các cột: B (khi nêu dưới), R, S, U, W, X, Y, Z, AA, AB, AC, AD. TUYỆT ĐỐI không ghi đè cột công thức A, C, D, F, T, V (T, V, C tự tính giá mess, giá SĐT, Kết quả). Ghi gộp một dòng bằng dải R:Y thì để null ở T, V.

## BƯỚC 1, cắt khung đầu
Với mỗi dòng có H và I mà Z trống: lấy file ID từ link I (dạng /file/d/<ID>/ hoặc id=<ID>), chạy: ffmpeg -loglevel error -y -i "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t" -frames:v 1 -vf "scale=720:-2" -q:v 3 /tmp/ff/first_<ID>.jpg (timeout 90s). Xem ảnh để chắc không đen/hỏng. Tải ảnh lên Drive bằng Google Drive create_file vào thư mục 15bMDKaHnSTzvSZGAZJlGvjrfG9A9xoBJ (tên <Mã>_khungdau_<ID>.jpg, image/jpeg, disableConversionToGoogleType=true), ghi ID ảnh vào cột Z. Sau đó tạo ảnh xem trước ngang: ffmpeg -v error -y -i /tmp/ff/first_<ID>.jpg -vf "scale=-2:1080,pad=1920:1080:(ow-iw)/2:0:color=0x1f1f1f" -q:v 3 /tmp/ff/<Mã>_xemtruoc.jpg, tải lên cùng thư mục (tên <Mã>_xemtruoc.jpg), ghi ID vào cột AA. Dòng nào có Z mà AA trống cũng làm bước này. Không cắt được (video khoá quyền, lỗi) thì để trống và ghi vào báo cáo.

## BƯỚC 2, chi phí, mess, VPCS từ Meta
Gọi tool `meta_media_totals` với since=2026-11-01 (số liệu trong bảng là cộng dồn từ 1/11), until=hôm nay. Tool tự ghép ad với mã video (tên ad bắt đầu bằng mã, hoặc video_id/post_id trong file /brains/Brain Default/bao-cao/media-sheet/map-video-ad.json) và trả JSON theo mã. Gộp `map_moi_tu_ten_ad` vào mục `videos` của file map (hợp danh sách video_id/post_id, không xoá cái cũ). Tool lỗi thì báo lỗi, KHÔNG tự cộng tay, KHÔNG đoán số.

Từ kết quả theo mã: R = spend, S = mess, W = vpcs, X = ảnh thumbnail của ad tiêu nhiều nhất (top_thumb), Y = giờ cập nhật (dd/mm/yyyy HH:MM, giờ Việt Nam). Mã có ads >= 1 thì B = "Đã lên ads", trừ dòng B đang là "Huỷ" (không đụng).

**Lý do VPCS (cột AD, thêm 2026-11-17):** `meta_media_totals` trả thêm `vpcs_ly_do` (danh sách lý do Meta từ chối, đã loại trùng) cho mỗi mã. Với mỗi mã có `vpcs` >= 1 và `vpcs_ly_do` không rỗng, ghi vào AD các lý do cách nhau bằng "; ". Mã `vpcs` = 0 thì để AD trống. Plugin đã rút gọn lý do thành tên nhóm (vd "Hoạt động tình dục và ảnh khỏa thân người lớn"); khi Meta chỉ trả câu chung chung thì lý do là "Vi phạm Tiêu chuẩn quảng cáo (Meta không nêu nhóm cụ thể)" và KHÔNG được ghi đè lên lý do cụ thể đang có trong AD. Không ghi đè nếu mã đang có `vpcs` >= 1 mà `vpcs_ly_do` rỗng (giữ giá trị cũ). Nếu `vpcs_ly_do` không có trong kết quả (plugin bản cũ chưa bật lại) thì báo rõ trong báo cáo, KHÔNG tự đoán lý do.

**Chỉ đọc tài khoản còn sống và đang chạy (chủ chốt 2026-11-17):** `meta_media_totals` mặc định bỏ tài khoản không hoạt động hoặc không chi tiêu 3 ngày gần nhất (liệt kê ở `tai_khoan_bo_qua`). Vì chi phí và mess là cộng dồn từ ngày 1 của tháng, KHÔNG ghi đè R, S, W bằng số NHỎ HƠN số đang có trong bảng (tài khoản nghỉ không còn được cộng vào); chỉ ghi khi số mới lớn hơn hoặc bằng, còn nhỏ hơn thì giữ số cũ. Cuối tháng hoặc khi chủ yêu cầu số chuẩn thì gọi với `moi_tai_khoan: true`.

Cũng ở bước này, ghi **Post ID và link bài** (chủ chốt 2026-11-17): với mỗi mã, lấy MỌI post_id trong file map (gồm cả post mới mà `map_moi_tu_ten_ad` vừa gộp), ghi vào AB mỗi dòng một post theo dạng `Page 4: <page_id>_<post_id>` và vào AC mỗi dòng một link `https://www.facebook.com/<page_id>_<post_id>`, cùng thứ tự. Tên page: 302962092907942 = Page 4, 1383930441467016 = Page 5, 273889455817153 = Page 3, 323533747503067 = Page 1, 319401211267105 = Page 2, 891648370695417 và 1363645636830786 = hai page Trĩ. Chỉ thêm post mới, không xoá post cũ. Ad chạy mà không ghép được mã (tên ad mặc định) thì ghi post_id của nó vào báo cáo để chủ gắn mã, KHÔNG tự đoán gán vào mã nào.

## BƯỚC 3, SĐT từ đơn POS
Làm SAU bước 2 (để file map đã có post_id mới). Gọi tool `pos_sdt_theo_video` với since=2026-11-01, until=hôm nay. Tool đọc đơn Pancake POS của 2 shop (TTT và Trĩ), bỏ đơn huỷ/xoá, mỗi số điện thoại tính 1 lần theo mã, ghép đơn với mã qua post_id rồi ad_id. Điền cột U = `sdt_tat_ca` của từng mã. Mã không có trong kết quả mà đã chạy ads (R có số) thì U = 0. Tool chưa bật hoặc lỗi thì để nguyên cột U, ghi rõ lỗi trong báo cáo, không đoán.

## BÁO CÁO gửi về chat
Số video đã cắt khung đầu và tạo ảnh xem trước, số mã được cập nhật số, tổng SĐT đã điền, SĐT chưa ghép được video (`chua_ghep_duoc.so_sdt`), danh sách ad đang tiêu tiền mà chưa ghép được video (act_ID, Ad ID, tên ad, chi tiêu), mọi bước lỗi ghi rõ là lỗi, không đoán số.

## Ghi chú
- Kết quả WIN/FAIL tính bằng công thức cột C (WIN nếu giá mess <= 300k HOẶC giá SĐT <= ngưỡng; FAIL chỉ khi cả hai đắt). Ngưỡng ở tab DANH MỤC J2:K5. Job không sửa công thức.
- Đối chiếu 2026-11-17: plugin `pos_sdt_theo_video` cho CTC001 = 11, CTV007 = 6, CTV008 = 3, khớp số đã điền tay.
- Google Sheets chỉ gọi được khi phiên có tool Sheets. Phiên chạy nền không có thì báo lỗi rõ ràng, không bỏ qua im lặng.

- **Kiểm tra bài bị từ chối khi nhân (chủ chốt 2026-11-17): so theo POST ID** (cột AB của bảng). Lấy `effective_object_story_id` của mọi ad DISAPPROVED/WITH_ISSUES rồi đối chiếu với post_id trong bảng; trùng thì bài đó bị cấm nhân. Nêu rõ trong báo cáo là so theo post ID.

- **Tab VPCS (chủ chốt 2026-11-17):** mỗi lần chạy, quét ad DISAPPROVED của các tài khoản đang chạy (filter effective_status, lấy ad_review_feedback và creative{effective_object_story_id}), thêm các ad MỚI vào cuối tab VPCS (cột A-L: ngày tạo, tài khoản, ad ID, tên ad, campaign, post ID, link bài, mã media, nhóm lý do, chi tiết lý do, nhân được không, cập nhật). Chỉ thêm, không xoá dòng cũ. Mã media ghép theo post ID trong file map; không ghép được thì ghi "(chưa gắn mã)". WITH_ISSUES không có lý do thì không ghi vào tab. Ad "Phân biệt đối xử" là yêu cầu xác nhận tuân thủ, ghi rõ không phải lỗi nội dung.
