---
type: decision
created: 2026-11-12
updated: 2027-01-01
source: chat 2026-11-11 (61e4be66)
---
Bảng quản lý team media (đang ở Lark Base) sẽ chuyển sang Google Sheets (user chốt 2026-11-12). Mục tiêu: mỗi bài media có mã, tên ad Meta chứa mã đó, Javis tự điền chi phí, số mess, giá mess và WIN/FAIL theo mã vào bảng để media xem.

**Vì sao:** Javis chưa đọc được Lark, còn Sheets thì đọc/ghi được ngay; gom chung với hệ thống [[he-thong-checking-ads-telesale]].
**Áp dụng:** chờ user gửi bản xuất Lark Base và chốt ngưỡng WIN/FAIL (đề xuất: chi >= 1tr mới chấm, giá mess <= 300k là WIN, xem [[muc-tieu-chi-ngay-ads]]). Làm thử 1 mẫu, duyệt rồi mới nhân rộng.

**Thiết kế đã dựng (2026-11-12):** file Sheets id `1dZzeCbWAx3HQZENUHP5MlkZjCxpY2XLTQwteiLwRoVk`. Tab XEM NHANH (thumbnail lớn, lọc dịch vụ/định dạng/kết quả), SẢN XUẤT (1 dòng 1 video, cột ekip Biên tập/Thiết kế/Quay/Dựng/Hậu kỳ/Đạo diễn, không có diễn viên/bác sĩ), ĐỊNH DẠNG (tỷ lệ mục tiêu vs thực tế), NHÂN SỰ, META_VIDEO. Tab cũ IDEA/KỊCH BẢN/VIDEO/CHECKING VIDEO chỉ ẩn, không xoá.
Mã video = [T/C][2 chữ định dạng][STT 3 số], vd CTV158. Định dạng: TV Tư vấn, DT Độc thoại, FB Feedback, TK Tái khám, PT Footage phẫu thuật, CA Ca thực tế, KT Kiến thức - Hỏi đáp, KC Kể chuyện, AD Ads, TC TVC, XX Chưa phân loại. Tên ad Meta phải BẮT ĐẦU bằng mã; ghép theo số STT (ad cũ `^(\d+)-`, ad mới `^[TC][A-Z]{2}(\d+)`). Làm lại = STT mới + cột "Làm lại từ mã".
Thumbnail Meta (cột AC) hết hạn ~4 ngày, job làm mới hằng ngày CHƯA tạo, chờ user duyệt.

**Cập nhật 2026-11-12:** XEM NHANH chia trang (ô H1 chọn trang, số video/trang ở 'Cài đặt'!B5 = 20). Kết quả có thêm "Vi phạm CS", ưu tiên cao nhất, lấy từ cột Q "Quyết định ads" chứa chữ VPCS (media tự ghi). ĐỊNH DẠNG có cột M đếm Vi phạm CS theo định dạng.

**Cập nhật 2026-11-12 (VPCS + lọc tháng):** Javis tự quét Meta (ads DISAPPROVED hoặc WITH_ISSUES có "từ chối") rồi ghi tab VPCS_META (STT video, số ad bị từ chối, lý do, tài khoản, giờ quét). Cột AA "Kết quả" = "Vi phạm CS" nếu STT có trong VPCS_META HOẶC cột Q media ghi VPCS (Q chỉ là dự phòng, đã đề nghị bỏ). VPCS đang đè cả WIN. XEM NHANH: F1 lọc kết quả, B2 lọc tháng (theo Ngày tạo cột N, chuẩn hoá qua 'Cài đặt'!B6), H1 chọn trang, 20 video/trang. Ad tên không có mã (vd "Quảng cáo Lượt tương tác mới") không ghép được video. VPCS_META chưa có job làm mới hằng ngày, chờ user duyệt.

**Cập nhật 2026-11-12 15:40 (bảng chuẩn mới):** user muốn bỏ dữ liệu cũ, làm bảng chuẩn mới tách Trĩ/Cô bé. Đã tạo file MỚI `12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0` "Dainam - Media chuẩn (Trĩ / Cô bé)", tab TRĨ, CÔ BÉ (22 cột A:V giống nhau), TỶ LỆ ĐỊNH DẠNG, DANH MỤC (định dạng+mã+mục tiêu A:D, nhân sự F, giai đoạn H, ngưỡng K2 chi tối thiểu, K3 giá mess WIN). Mã = T/C + mã định dạng + STT theo số dòng (ROW-1), nên KHÔNG xoá/sắp xếp dòng, huỷ thì chọn Giai đoạn "Huỷ". Javis điền P Chi phí, Q Mess, T Số ad VPCS, U Ảnh Meta (ẩn), V Cập nhật. Kết quả: Huỷ > Vi phạm CS > Chưa chạy > Đang test > WIN/FAIL. File cũ `1dZzeCbW...` CHƯA xoá, chờ user xác nhận. Job hằng ngày chưa tạo.

**Nhân sự media (2026-11-12 15:50):** chỉ còn Linh, Hoàng, Nam, Ánh, Quỳnh Anh, Thủy (DANH MỤC!F2:F7 file media chuẩn). Hiển, Mạnh, Thái, Vinh, Diệp đã bỏ khỏi danh sách.

**Cập nhật 2026-11-12 16:00 (ghép theo THUMBNAIL):** đã chốt từ trước là ghép ad với video bằng ảnh thumbnail (mỗi video 1 ảnh thiết kế riêng), KHÔNG bắt điền tên/mã khi set ads. Mã trong tên ad chỉ là dự phòng. File mới đã chèn cột H "Link ảnh thumbnail (Drive)" ở cả TRĨ và CÔ BÉ, các cột sau dời sang phải 1 (Giai đoạn = O, Chi phí = Q, Mess = R, Giá mess = S, Kết quả = T, VPCS = U, Ảnh Meta = V ẩn, Cập nhật = W). Cột A ưu tiên ảnh H, rồi V, rồi khung video G. Video cũ không có ảnh riêng: dò khung trong video, không chắc thì để "Chưa ghép". Còn chờ user share thư mục media Drive.

**Cập nhật 2026-11-12 16:15 (phân vai):** user ở cấp quản lý + chạy ads, KHÔNG muốn đụng vào bảng, muốn tự động hết. Media điền C, E, F, G, H, I-N, O (tới Lead duyệt), P; tiêu đề màu xanh lá. Cột tự tính/Javis điền tiêu đề xanh dương, khoá cảnh báo ở cả 2 tab. User đồng ý Javis tự chuyển Giai đoạn O sang "Lên ads" khi video có ad (không đụng dòng Huỷ). Có tab HƯỚNG DẪN đứng đầu file + ghi chú trên từng tiêu đề cột.

**Cập nhật 2026-11-12 18:45:** bảng media là bảng CUỐI, media chỉ đưa video đã hoàn thành lên. Cột O đổi tên "Giai đoạn" thành "Trạng thái", chỉ còn 2 lựa chọn: "Đã lên ads" (Javis tự điền khi video có ad) và "Huỷ" (media chọn khi bỏ). Trống = chờ lên ads. Công thức chỉ dựa vào giá trị "Huỷ".

**Cập nhật 2026-11-12 18:50 (thumbnail = khung đầu):** user xác nhận mọi clip đều đặt thumbnail ở khung hình ĐẦU TIÊN. Đã thử: ffmpeg đọc thẳng link tải công khai `https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t` với `-frames:v 1`, ra khung đầu trong ~4 giây, không cần tải cả file (moov ở cuối nên tải một đoạn đầu không đọc được). Ảnh Drive thumbnail (`drive.google.com/thumbnail?sz=w800&id=`) cũng trùng khung này. Điều kiện: video để "Ai có link đều xem được". Cột H thành TUỲ CHỌN. Chưa thử so với thumbnail ad trên Meta.

**Cập nhật 2026-11-12 18:55 (chốt cách ghép):** user gắn mã video vào tên ad ĐẦU TIÊN của mỗi video. Javis đọc ad đó, lưu video_id + post_id (effective_object_story_id) vào dòng video. Các ad sau ghép theo video_id/post_id, không cần đổi tên. Lưu ý: tải lại file video từ máy tạo video_id mới, nên ad sau phải dùng "Bài viết hiện có" hoặc chọn video từ thư viện; nếu up lại thì gắn mã lần nữa. Thumbnail khung đầu chỉ là dự phòng. Chưa thử trên Meta thật. Dòng trùng link TTC001 (TRĨ) và CTC001 (CÔ BÉ) đang chờ user xác nhận xoá dòng TRĨ.
Nhân sang page khác = post mới; sang TK khác mà up lại video = video_id mới. Khi đó gắn mã vào ad đầu tiên ở page/TK mới (mỗi page/TK một lần), thumbnail là dự phòng. Cùng page, TK khác dùng "bài viết hiện có" thì vẫn giữ post_id.

**Cập nhật 2026-11-12 19:00 (BỎ cột H):** đã xoá cột "Link ảnh thumbnail (Drive)" ở cả TRĨ và CÔ BÉ. Bố cục hiện tại: A Thumbnail (khung đầu từ G, dự phòng ảnh Meta U), B Mã, C Ngày tạo, D Tháng, E Tên, F Định dạng, G Link video (bắt buộc), H-M ekip, N Trạng thái, O Ghi chú, P Chi phí, Q Mess, R Giá mess, S Kết quả, T Số ad VPCS, U Ảnh Meta (ẩn), V Cập nhật. Tab HƯỚNG DẪN đã viết lại theo bố cục này + quy tắc gắn mã ad đầu tiên mỗi page/TK.

**Cập nhật 2026-11-12 19:00 (cột Trạng thái N):** người CHẠY ADS chọn, không phải media. Danh sách (DANH MỤC!H2:H5): Cần sửa (media phải sửa, lý do ghi ở Ghi chú cột O), Đã duyệt (chờ chạy ads), Đã lên ads (Javis tự chuyển khi có ad trên Meta), Huỷ. Trống = chờ ads duyệt. Tiêu đề N màu cam đậm. Job hằng ngày khi tạo: chỉ chuyển sang "Đã lên ads", không đè "Huỷ".

**Cập nhật 2026-11-12 23:55 (sửa thumbnail cột A):** ảnh xem trước của Drive (`drive.google.com/thumbnail?id=<video>`) KHÔNG phải khung đầu, Drive tự chọn khung giữa (lệch ở CKT002, CDT003). Đã sửa: Javis cắt khung đầu bằng ffmpeg, tải lên thư mục Drive công khai "Dainam media - Khung dau (Javis tu tao)" id `15bMDKaHnSTzvSZGAZJlGvjrfG9A9xoBJ`, ghi ID ảnh vào cột W ẩn "Ảnh khung đầu (Javis)" ở cả TRĨ và CÔ BÉ. Cột A ưu tiên W, rồi U (ảnh Meta), trống thì hiện "Chờ cắt khung đầu". Video mới thêm cần Javis cắt (chưa có job tự động).

**Cập nhật 2026-11-13 00:00 (job tối + xem ảnh lớn):** đã tạo job r_5a38f92287 chạy 22:30 mỗi ngày: cắt khung đầu cho dòng có G mà W trống, ghép ad (mã đầu tên ad, rồi video_id/post_id trong `bao-cao/media-sheet/map-video-ad.json`, rồi so thumbnail), điền P, Q, T, U, V, chuyển N sang "Đã lên ads". Sheets không cho bấm vào ô IMAGE() để phóng to, nên cột B Mã thành HYPERLINK tới ảnh khung đầu trên Drive (`drive.google.com/file/d/<W>/view`): rê chuột hiện ảnh xem trước, bấm mở ảnh lớn. CDT004 đã cắt khung (ảnh 19j6hnCmDuLhaLUHDJx_Vr4YNtucPfW1p). Tải ảnh lên Drive dùng connector Google Drive create_file (owner katami080437), chưa chắc chạy được trong job tự động.

**Cập nhật 2026-11-12 (xem ảnh lớn):** khung xem trước khi rê chuột vào link Drive bị cắt ngang và nhỏ (user báo). Đã đổi link cột B ở TRĨ và CÔ BÉ sang ảnh trực tiếp `https://lh3.googleusercontent.com/d/<W>=s1600` (trả ảnh dọc đủ 720x1280), bấm là mở nguyên ảnh ở tab mới. Rê chuột không còn ảnh xem trước.
**Cập nhật 2026-11-12 23:59:** user không muốn mở tab mới, muốn xem ảnh ngay trong bảng. Đã tăng dòng 2-501 của TRĨ và CÔ BÉ lên 330px, cột A rộng 190px, ảnh cột A lấy cỡ w800 cho nét. Link lh3 ở cột B vẫn giữ.
**Cập nhật 2026-11-13 00:05 (xem ảnh khi rê chuột):** user thấy dòng cao chiếm chỗ, muốn rê chuột/bấm mới phóng to. Đã trả dòng về 110px, cột A 180px. Khung xem trước Drive khi rê chuột có dạng ngang và cắt ảnh dọc, nên Javis tạo thêm ảnh "xem trước" 1920x1080 (khung đầu đặt giữa nền xám đậm), lưu cột X ẩn "Ảnh xem trước (Javis)"; cột B Mã link tới drive /file/d/<X>/view. Quy trình job tối chuyển sang file `bao-cao/media-sheet/QUY-TRINH-JOB-TOI.md` vì ô text lịch bị cắt ở 2000 ký tự (bước 3 từng bị cụt).

**Cập nhật 2026-11-13 00:40 (ghép thật lần đầu):** đã ghép được 6 video Cô bé (CTC001, CKT002, CDT003-006) với 9 ad mới tạo 00:22-00:32, tên ad = đúng mã. TK: Kiều Oanh3052, Kiều Oanh3050 (page 302962092907942, mỗi TK tạo post RIÊNG nên có 2 post_id/mã), BM Nam 2 (page 1383930441467016). ID lưu ở `bao-cao/media-sheet/map-video-ad.json`. N chuyển "Đã lên ads", P/Q = 0 vì chưa có chi tiêu, Kết quả tự ra "Đang test". Job r_5a38f92287 22:30 sẽ cập nhật số.

**Cập nhật 2026-11-17 (luật WIN/FAIL mới, thêm SĐT):** user chốt "video FAIL là dính cả mess đắt VÀ SĐT đắt". Đã chèn 2 cột SĐT (S) và Giá SĐT (T) sau Giá mess ở TRĨ và CÔ BÉ; Kết quả dời sang U, Số ad VPCS sang V, Ảnh Meta W, Cập nhật X, ảnh khung đầu Y, ảnh xem trước Z. Thứ tự: Huỷ > Vi phạm CS > Chưa chạy > Đang test (chi < K2 = 1tr) > WIN nếu giá mess <= K3 (300k) HOẶC giá SĐT <= K4 (Cô bé 1,6tr) / K5 (Trĩ 800k) > còn lại FAIL. Ngưỡng ở DANH MỤC J4:K5. SĐT = đơn Pancake POS TTT có tiền thật, mỗi số tính 1 lần, ghép video qua post_id. Cột SĐT do Javis điền (nằm trong vùng bảo vệ "Javis tự điền").

**Cập nhật 2026-11-17 (job 7h/20h có bước SĐT):** quy trình mới ở `bao-cao/media-sheet/QUY-TRINH-JOB-TOI.md` (3 bước: khung đầu, `meta_media_totals`, `pos_sdt_theo_video`). Plugin `pos-sdt-theo-video` (đọc đơn POS 2 shop, bỏ đơn huỷ/xoá, mỗi số 1 lần, ghép qua post_id rồi ad_id đọc từ Meta) cài ở /data/state/plugins, đang TẮT, chủ phải bật ở trang Plugins thì job mới điền được cột S. Cột S dùng `sdt_tat_ca` (đã đối chiếu khớp số điền tay: CTC001 11, CTV007 6, CTV008 3). Google Sheets vẫn chỉ ghi được ở phiên có tool Sheets.

## Cập nhật 2026-11-17 (đêm): cột Lý do VPCS
- Thêm cột AC "Lý do VPCS" ở cả hai tab TRĨ và CÔ BÉ (header xanh như cột auto, note khi rê chuột, bảo vệ chỉ cảnh báo). Đã điền tay lần đầu cho CTC001, CDT006, CCA010 từ Meta ad_review_feedback; đã xoá ghi chú tay ở CÔ BÉ!O2.
- Plugin meta_media_totals đã sửa trả thêm `vpcs_ly_do` (bản cũ lưu ở bao-cao/media-sheet/plugin-meta-media-totals.bak-2026-11-17.py). Cần bật lại plugin trên trang Plugins mới có hiệu lực. Quy trình job đã ghi bước điền AC.
- 2026-11-17 đêm: chủ chốt job bảng media chỉ chạy 1 lần 7:00 sáng (bỏ 20:00) để đỡ token.
- 2026-11-17 đêm: meta_media_totals mặc định chỉ đọc tài khoản còn sống + có chi tiêu 3 ngày gần nhất (moi_tai_khoan=true để đọc hết). Job không ghi số nhỏ hơn số cũ vì chi phí cộng dồn. Bản cũ: plugin-meta-media-totals.bak-2026-11-17b.py. Cần tắt bật lại plugin.

## Cập nhật 2026-12-10: đổi bố cục cột (MỚI NHẤT, thay mọi chữ cột ghi ở trên)
Chủ yêu cầu đưa Trạng thái và Kết quả sang cạnh Thumbnail cho dễ nhìn, cả hai tab TRĨ và CÔ BÉ: A Thumbnail, B Trạng thái, C Kết quả, D Mã, E Ngày tạo, F Tháng, G Tên video, H Định dạng, I Link video, J-O ekip, P Ghi chú, Q Chi phí, R Mess, S Giá mess, T SĐT, U Giá SĐT, V Số ad VPCS, W đến AC giữ nguyên. Cột công thức: A, C, D, F, S, U. Đóng băng 4 cột đầu.

**Cập nhật 2026-12-10 12:14 (ngưỡng WIN Trĩ):** chủ chốt nâng giá SĐT tối đa để WIN của Trĩ từ 800.000 lên 1.000.000đ/SĐT (tiền Meta, ô K5 tab DANH MỤC). Cô bé giữ 1.600.000 (K4), giá mess giữ 300.000 (K3).

**Cập nhật 2026-12-23 (chèn cột Q):** chủ muốn ô tích sửa xong nằm cạnh Ghi chú. Đã chèn cột Q "Media đã sửa (tích khi xong)" ở cả TRĨ và CÔ BÉ; mọi cột từ Chi phí ads lùi 1: R Chi phí, S Mess, T Giá mess, U SĐT, V Giá SĐT, W VPCS, X Ảnh Meta, Y Cập nhật, Z Khung đầu, AA Xem trước, AB Post ID, AC Link bài, AD Lý do VPCS. Ghi chú cũ nói Q/T/AA/AB là bố cục trước 23/12.

## Cập nhật 2026-12-31: CHUYỂN HẲN LÊN APP HỒ SƠ (MỚI NHẤT, thay mọi chữ cột ở trên)
Chủ chốt "t muốn chuyển nguyên bảng sang xài ở app", không đồng bộ 2 chiều. Từ 01/01/2027 bảng media (tab TRĨ, CÔ BÉ) nằm ở mục **Media** của app hồ sơ (hs.byetri.vn), bảng `media_video` + log `media_log`. Google Sheet `12HGF2JI...` chỉ còn tab VPCS dùng, tab TRĨ/CÔ BÉ đóng băng làm lưu trữ (111 video đã chuyển: Trĩ 59, Cô bé 52, kết quả khớp 100%).
- Javis đọc/ghi bằng `bao-cao/media-sheet/media_app.py` (ds / ghi), khoá ở `/data/home/hoso-cai/media-app.key`. Ghi theo tên trường, không theo cột; app tự tính giá mess, giá SĐT, WIN/FAIL.
- Dòng đỏ + ô tích Q cũ thay bằng `can_sua` + `da_sua`.
- Vai `media` trong app chỉ thấy mục Media. Media sửa: ngày, tên, định dạng, link, ekip, đã sửa, ghi chú media. Chủ/quản lý thêm trạng thái, ghi chú, cần sửa, lý do VPCS; chủ sửa danh mục và ngưỡng.
- Job 7h (r_5a38f92287), 8h30/17h30 (r_6f6a9d50e9), YouTube 8h (r_bf104205d7) đã đổi sang app.

**Cập nhật 2027-01-01:** bảng media đã chuyển hẳn vào app hồ sơ (mục Media). App tự kéo chi phí, mess, VPCS từ Meta 3 tiếng/lần và tự cắt khung đầu; Javis chỉ ghi SĐT (POS), map video-ad, ảnh Meta, post ID, lịch test. Các mô tả Sheet ở trên là lịch sử.
