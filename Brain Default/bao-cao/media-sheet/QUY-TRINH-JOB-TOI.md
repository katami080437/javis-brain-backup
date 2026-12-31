# Quy trình job 7:00 sáng bảng media (r_5a38f92287)

**TỪ 01/01/2027 BẢNG MEDIA NẰM TRÊN APP HỒ SƠ (mục Media, hs.byetri.vn), KHÔNG CÒN Ở GOOGLE SHEET.** Chủ chốt 31/12/2026: "chuyển nguyên bảng sang xài ở app". Google Sheet 12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0 chỉ còn là bản cũ, KHÔNG đọc, KHÔNG ghi hai tab TRĨ và CÔ BÉ nữa (riêng tab VPCS vẫn ở Sheet, xem cuối file). Chỉ ĐỌC Meta và POS, tuyệt đối không bật/tắt/sửa gì trên Meta hay POS.

Đọc và ghi bằng: `python3 "/brains/Brain Default/bao-cao/media-sheet/media_app.py" ds [TRĨ|CÔ BÉ] --ra /tmp/media.json` (danh sách video, mỗi video có `tab, ma, ket_qua, trang_thai, link, chi, mess, sdt, vpcs, anh_dau, anh_xt, post_id, link_bai, ly_do_vpcs, ghi_chu, can_sua, da_sua...`) và `python3 media_app.py ghi <file.json>` với file dạng `[{"tab":"TRĨ","ma":"TKT059","d":{"chi":1234567,"mess":40}}]`. Tìm video theo `tab` + `ma`, không theo số dòng. Số ghi dạng số nguyên (không dấu chấm). Lệnh lỗi (mạng, sai khoá, 403) thì DỪNG và báo nguyên văn, không quay sang ghi Google Sheet.

Javis CHỈ được ghi các trường: `trang_thai, ghi_chu, da_sua, can_sua, chi, mess, sdt, vpcs, anh_meta, cap_nhat, anh_dau, anh_xt, post_id, link_bai, ly_do_vpcs`. Mã, ngày, tên, định dạng, link, ê kíp do media nhập trên app. Kết quả WIN/FAIL, giá mess, giá SĐT, tháng do app tự tính, KHÔNG ghi. Mỗi lần ghi app tự lưu lịch sử (người sửa = Javis); ghi trùng giá trị cũ thì app bỏ qua.

Bảng đổi tên cột cũ sang trường app: B Trạng thái = `trang_thai`, I Link = `link`, P Ghi chú = `ghi_chu`, Q Media đã sửa = `da_sua`, dòng tô đỏ CẦN SỬA = `can_sua: true`, R Chi phí = `chi`, S Mess = `mess`, U SĐT = `sdt`, W Số ad VPCS = `vpcs`, X Ảnh Meta = `anh_meta`, Y Cập nhật = `cap_nhat`, Z Ảnh khung đầu = `anh_dau`, AA Ảnh xem trước = `anh_xt`, AB Post ID = `post_id`, AC Link bài = `link_bai`, AD Lý do VPCS = `ly_do_vpcs`.

## BƯỚC 1, cắt khung đầu
Với mỗi video có `dinh_dang` và `link` mà `anh_dau` trống: lấy file ID từ `link` (dạng /file/d/<ID>/ hoặc id=<ID>), chạy: ffmpeg -loglevel error -y -i "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t" -frames:v 1 -vf "scale=720:-2" -q:v 3 /tmp/ff/first_<ID>.jpg (timeout 90s). Xem ảnh để chắc không đen/hỏng. Tải ảnh lên Drive bằng Google Drive create_file vào thư mục 15bMDKaHnSTzvSZGAZJlGvjrfG9A9xoBJ (tên <Mã>_khungdau_<ID>.jpg, image/jpeg, disableConversionToGoogleType=true), ghi ID ảnh vào `anh_dau`. Sau đó tạo ảnh xem trước ngang: ffmpeg -v error -y -i /tmp/ff/first_<ID>.jpg -vf "scale=-2:1080,pad=1920:1080:(ow-iw)/2:0:color=0x1f1f1f" -q:v 3 /tmp/ff/<Mã>_xemtruoc.jpg, tải lên cùng thư mục (tên <Mã>_xemtruoc.jpg), ghi ID vào `anh_xt`. Video nào có `anh_dau` mà `anh_xt` trống cũng làm bước này. Không cắt được (video khoá quyền, lỗi) thì để trống và ghi vào báo cáo.

## BƯỚC 2, chi phí, mess, VPCS: APP TỰ KÉO, JAVIS KHÔNG GHI (từ 2026-12-31)
Từ 31/12/2026 app hồ sơ tự kéo Meta theo từng video bằng mã Meta đã gắn trong app (cả BM 1 và BM 2, mọi tài khoản có chi từ 1/11), 3 tiếng/lần, người sửa ghi là "Meta (app)". App tự: ghép ad với mã (tên ad bắt đầu bằng mã, rồi video_id, rồi post_id), tự học map mới, ghi `chi`, `mess` (không bao giờ ghi số nhỏ hơn), `vpcs` (chỉ tăng, video từng VPCS giữ nguyên), `ly_do_vpcs` (cộng dồn, câu chung chung không đè lý do cụ thể), `cap_nhat`, và `trang_thai` = "Đã lên ads" khi có ad.
Javis KHÔNG ghi `chi`, `mess`, `vpcs`, `ly_do_vpcs`, `cap_nhat`, `trang_thai` nữa. Việc của Javis ở bước này:
1. Chạy `python3 "/brains/Brain Default/bao-cao/media-sheet/media_app.py" map` để tải map video-ad từ app về file map-video-ad.json (cho bước 3 dùng).
2. Gọi `meta_media_totals` (since=2026-11-01, until=hôm nay) CHỈ để lấy `anh_meta` (top_thumb) và danh sách ad đang tiêu tiền chưa ghép được video cho báo cáo. Không lấy số chi/mess/vpcs từ tool này ghi vào app.
3. Đọc `media_app.py ds` xem số `cap_nhat` mới nhất; nếu cũ hơn 6 tiếng thì báo trong báo cáo "app chưa kéo được Meta", không tự ghi thay.

## BƯỚC 3, SĐT từ đơn POS
Làm SAU bước 2 (để file map đã có post_id mới). Gọi tool `pos_sdt_theo_video` với since=2026-11-01, until=hôm nay. Tool đọc đơn Pancake POS của 2 shop (TTT và Trĩ), bỏ đơn huỷ/xoá, mỗi số điện thoại tính 1 lần theo mã, ghép đơn với mã qua post_id rồi ad_id. Ghi `sdt` = `sdt_tat_ca` của từng mã. Mã không có trong kết quả mà đã chạy ads (`chi` có số) thì `sdt` = 0. Tool chưa bật hoặc lỗi thì để nguyên `sdt`, ghi rõ lỗi trong báo cáo, không đoán.

## BÁO CÁO gửi về chat
Số video đã cắt khung đầu và tạo ảnh xem trước, số mã được cập nhật số, tổng SĐT đã điền, SĐT chưa ghép được video (`chua_ghep_duoc.so_sdt`), danh sách ad đang tiêu tiền mà chưa ghép được video (act_ID, Ad ID, tên ad, chi tiêu), mọi bước lỗi ghi rõ là lỗi, không đoán số.

## Ghi chú
- Kết quả WIN/FAIL do app tự tính: VPCS > 0 là "Vi phạm CS"; chưa có chi phí là "Chưa chạy"; chi dưới ngưỡng tối thiểu là "Đang test"; còn lại WIN khi giá SĐT <= ngưỡng (Trĩ 1.000.000, Cô bé 1.600.000), không thì FAIL. Ngưỡng chủ sửa ở mục Media > Danh mục trên app. Job không tự tính.
- Đối chiếu 2026-11-17: plugin `pos_sdt_theo_video` cho CTC001 = 11, CTV007 = 6, CTV008 = 3, khớp số đã điền tay.
- Bảng chính nằm trên app nên không cần tool Google Sheets cho hai tab TRĨ, CÔ BÉ. Tab VPCS vẫn cần tool Sheets; phiên không có thì báo lỗi rõ ràng, không bỏ qua im lặng.

- **Kiểm tra bài bị từ chối khi nhân (chủ chốt 2026-11-17): so theo POST ID** (trường `post_id` trên app). Lấy `effective_object_story_id` của mọi ad DISAPPROVED/WITH_ISSUES rồi đối chiếu với post_id trong bảng; trùng thì bài đó bị cấm nhân. Nêu rõ trong báo cáo là so theo post ID.

- **Tab VPCS (chủ chốt 2026-11-17, VẪN Ở GOOGLE SHEET 12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0 tab VPCS):** mỗi lần chạy, quét ad DISAPPROVED của các tài khoản đang chạy (filter effective_status, lấy ad_review_feedback và creative{effective_object_story_id}), thêm các ad MỚI vào cuối tab VPCS (cột A-L: ngày tạo, tài khoản, ad ID, tên ad, campaign, post ID, link bài, mã media, nhóm lý do, chi tiết lý do, nhân được không, cập nhật). Chỉ thêm, không xoá dòng cũ. Mã media ghép theo post ID trong file map; không ghép được thì ghi "(chưa gắn mã)". WITH_ISSUES không có lý do thì không ghi vào tab. Ad "Phân biệt đối xử" là yêu cầu xác nhận tuân thủ, ghi rõ không phải lỗi nội dung.
