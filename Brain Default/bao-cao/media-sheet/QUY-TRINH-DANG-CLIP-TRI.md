# Job tự đăng clip Trĩ mới, ghi lịch test

Chủ chốt 20/12/2026: "media có bài mới thì m phải tự đăng để còn lên lệnh test", "từ giờ t đăng lịch m sẽ note vào bảng media luôn". Được tự đăng page, KHÔNG cần duyệt caption. Meta Ads chỉ ĐỌC, chủ tự set camp. Chỉ làm tab TRĨ, không đụng Cô bé.

**Từ 01/01/2027 bảng media nằm trên APP HỒ SƠ (mục Media), KHÔNG còn ở Google Sheet** (chủ chốt 31/12/2026). Đọc: `python3 "/brains/Brain Default/bao-cao/media-sheet/media_app.py" ds TRĨ --ra /tmp/media_tri.json`. Ghi: `python3 media_app.py ghi <file.json>` với `[{"tab":"TRĨ","ma":"<MÃ>","d":{...}}]`. Lệnh lỗi thì DỪNG và báo nguyên văn, KHÔNG ghi sang Google Sheet. Trường: `trang_thai` (cột B cũ), `ma` (D), `dinh_dang` (H), `link` (I), `ghi_chu` (P), `da_sua` (Q, media tích khi đã sửa), `can_sua` (thay cho tô đỏ dòng), `post_id` (AB), `link_bai` (AC). Job chỉ ghi `trang_thai, ghi_chu, can_sua, da_sua (chỉ đặt false), post_id, link_bai`. Tìm video theo `ma`, thứ tự theo `stt`.

## Bước 1: ghi lịch test
Chạy `python3 "/brains/Brain Default/bao-cao/media-sheet/lich_test_tri.py"`. Với mỗi mã có ad ở đó:
- Chưa tới giờ chạy: `ghi_chu` = "Đã lên lịch test dd/mm - dd/mm, <tài khoản>, <ngân sách>/ngày". `trang_thai` giữ nguyên.
- Đã tới giờ, trạng thái ACTIVE: `ghi_chu` = "Đang test từ dd/mm, <tài khoản>, <ngân sách>/ngày"; `trang_thai` = "Đã lên ads" (trừ video "Huỷ").
- DISAPPROVED hoặc có mã lỗi khác 2446095, 1885316, 1885009: ghi "BỊ TỪ CHỐI, không bật lại" vào `ghi_chu` và báo ngay đầu báo cáo.
- Đã tắt hoặc hết hạn: `ghi_chu` = "Đã test xong dd/mm, <tài khoản>".
Chỉ sửa `ghi_chu` khi đang trống hoặc mở đầu bằng "Kế hoạch test", "Đã lên lịch test", "Đang test", "Đã test xong", "Chờ". Ghi chú khác là của người, không ghi đè, nối thêm bằng "; ". Không có ad thì giữ nguyên "Kế hoạch test".

## Bước 2: clip mới
Clip mới = có mã và `link`, `post_id` trống, `trang_thai` không phải "Huỷ" hay "Cần sửa", mã không có post trong map-video-ad.json. Video đang `can_sua: true` ("CẦN SỬA") CŨNG LÀ CLIP MỚI, đăng và lên lịch test bình thường (chủ chốt 27/12: ghi chú VPCS chỉ để THAM KHẢO, vẫn test tất cả). Ưu tiên `stt` nhỏ trước. Tối đa 3 clip một lượt, còn lại để lượt sau và nói rõ. Không có clip mới thì bỏ qua Bước 2, 3.
CHECKLIST VPCS (chủ duyệt 23/12, dựa trên lý do Meta thật đã từ chối bài Trĩ: nhiều nhất là Tình dục/khỏa thân, rồi Sức khỏe, rồi Phản cảm). CHỈ SOÁT HÌNH, KHÔNG bắt sửa lời nói: câu nhắc ung thư, HIV, chảy máu, "khủng khiếp"... đều GIỮ NGUYÊN, không tính là lỗi.
  A. Khỏa thân, khám nhạy cảm (Meta bắt nhiều nhất): TƯ THẾ SẢN KHOA (bệnh nhân nằm ngửa gác 2 chân cao, phủ khăn, BS ngồi giữa 2 chân, tay ở vùng tầng sinh môn: lỗi số 1, gặp ở 9/11 bài bị từ chối, xem VPCS-TRI-PHAN-TICH-11-BAI.md); làm mờ, chấm tròn, sticker che vùng kín KHÔNG cứu được, còn bị coi là gợi dục, phải cắt hoặc crop bỏ hẳn cảnh; ảnh lâm sàng thật hậu môn/búi trĩ ở mấy giây đầu; thấy mông, hậu môn, vùng kín, đùi/chân bệnh nhân nằm tư thế khám, cảnh đang thăm khám/thao tác ở vùng hậu môn, ảnh giải phẫu hậu môn vẽ như thật màu thịt, mô hình hậu môn.
  B. Gợi dục (3/5 bài dính lỗi tình dục là loại này): tay, ngón tay, que, mũi tên, vòng khoanh, icon chỉ vào vùng kín/hậu môn; tư thế nằm sấp, chổng mông, cúi gập; mô hình hoặc hình hoạt hình vùng kín; icon trái đào, quả cà, giọt nước... trong phụ đề; cử chỉ nhét, đẩy, ấn ở vùng hậu môn.
  C. Phản cảm: hình lâm sàng thật (búi trĩ, vết mổ), bệnh phẩm, gạc dính máu, máu, phân, màn hình nội soi, que/dụng cụ đưa vào cơ thể, icon giọt máu.
  D. Sức khỏe: ảnh trước/sau, hình người đau đớn nhăn nhó cận cảnh, hình hoạt hình mô tả triệu chứng mất kiểm soát (són phân, xì hơi).
  Lỗi chỉ nằm trong lời nói/phụ đề chữ (không có hình) thì KHÔNG ghi lỗi.
CHỦ CHỐT 27/12: ghi chú VPCS chỉ là THAM KHẢO, KHÔNG chặn đăng, KHÔNG chặn lịch test. Clip dễ VPCS vẫn đăng và test như clip thường; vẫn KHÔNG tự cắt, và vẫn ghi chú cho media tham khảo (chủ chốt 23/12: chỉ nhắc HIV của bệnh nhân thì KHÔNG tính là lỗi, không bắt cắt) (chủ chốt 23/12, không chờ chủ duyệt): ghi `ghi_chu` thật chi tiết theo mẫu "CẦN SỬA - DỄ VPCS. Lỗi 1: 0:13-0:20 <đang có HÌNH gì> -> <sửa thế nào: cắt / làm mờ / crop / thay hình 2D / bỏ icon>. Lỗi 2: ... SỬA XONG: up bản mới lên Drive, bấm Sửa trên app dán link mới, rồi tích ô Media đã sửa." và đặt `can_sua: true`, `da_sua: false` (app tự hiện khung đỏ Cần sửa cho media). Báo chủ trong phần báo cáo.
Clip media đã sửa: video `can_sua: true` và `da_sua: true`, hoặc `ghi_chu` bắt đầu bằng "ĐÃ SỬA", thì tải lại `link`, so md5 với bản cũ (trùng = media chưa thay file, ghi lại `ghi_chu` "CẦN SỬA - link video vẫn là bản cũ" và đặt `da_sua: false`), xem + nghe lại như bước 2-3. Sạch thì đăng như clip mới, đặt `can_sua: false` và ghi lịch test. Còn lỗi thì ghi lại `ghi_chu` chỉ những lỗi còn sót (mốc giây cụ thể), giữ `can_sua: true` và đặt `da_sua: false` để media sửa tiếp. Đăng xong thì đặt `can_sua: false`, `da_sua: false`.

Từng clip:
1. Tải về `/brains/Brain Default/media-tri/<MÃ>.mp4`: `curl -sL --fail -o <file> "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t"`, kiểm bằng ffprobe. Drive chặn quyền thì báo link cho chủ mở, không bịa nội dung.
2. XEM clip: trích mỗi 2 giây một khung thành contact sheet, đọc ảnh bằng mắt. `ffmpeg -v error -y -i <file> -vf "fps=1/2,scale=216:-2,tile=9x3" /tmp/<MÃ>_%d.jpg`.
3. NGHE clip: tách wav 16k mono rồi dùng `/home/javis/.cache/trirep/asrenv/bin/python` với faster_whisper `large-v3-turbo`, cpu, int8, language vi.
4. Có hình lâm sàng THẬT (vết mổ, búi trĩ, máu, vùng hậu môn thật) hoặc cần cắt: KHÔNG tự cắt hay làm mờ, VẪN ĐĂNG và lên lịch test (chủ chốt 27/12). Ghi lỗi vào `ghi_chu` theo mẫu CẦN SỬA để media tham khảo. Hình 2D mô phỏng, hình minh hoạ, da đã mờ thì đăng bình thường.
   CHỐNG TRÙNG, làm TRƯỚC khi đăng (21/12: TKT032 trùng file TKT031 mà vẫn bị đăng): chạy `md5sum` file vừa tải với các file trong media-tri, và so độ dài với video đã đăng trên cả 3 page. Trùng thì KHÔNG đăng, ghi `ghi_chu` = "Chờ chủ duyệt: trùng file với <mã hoặc link>", báo chủ.
5. Chọn page: xem danh sách "page chọn được" ở Bước 1. Trĩ 3 chỉ dùng khi có ít nhất một tài khoản chọn được page đó. Trong các page dùng được, chọn page đang có ít bài chờ test nhất.
6. Viết phần mở bài (dài như các file mẫu trong dang-clip/): dòng đầu viết hoa gây chú ý, rồi kể chuyện theo ĐÚNG lời thoại trong clip, không thêm tình tiết. Giữ cam kết, bảo hành trọn đời nếu clip có nói. Không ghi "cảm nhận/kết quả tùy từng người". Không em dash. Trĩ 1 không nhắc Bệnh viện Đại Nam. Lưu vào `dang-clip/<MÃ>.txt`. Khối RFA ULTRA, dòng bệnh viện và hashtag do script tự ghép, đừng viết lại.
7. Đăng: `python3 "/brains/Brain Default/bao-cao/media-sheet/dang_clip_tri.py" <MÃ> <1|2|3> <file mp4> <file txt> "#HashtagRiêng"` (timeout 600 giây). Chỉ coi là xong khi in ra post_id, caption KHOP, published true. Lỗi thì báo nguyên văn, KHÔNG chạy kiểu khác để đăng lại.
8. Gắn nút nhắn tin bằng tool `fb_video_message_button` (video_id, page_id).
9. Ghi `post_id` = "Page Trĩ: <post_id>" (Trĩ 1), "Page TRĨ 2: ..." hoặc "Page TRĨ 3: ..."; `link_bai` = https://www.facebook.com/<post_id>; chạy lại `ds TRĨ` để chắc đã lưu.

## Bước 3: lệnh test cho clip vừa đăng
Video `can_sua` vừa đăng: `ghi_chu` = "Kế hoạch test ... | VPCS tham khảo: <ghi chú cũ>" (giữ nguyên ghi chú cũ phía sau), đặt `can_sua: false`, `da_sua: false`.
Xếp vào chỗ trống kế tiếp sau lịch đang có trong `ghi_chu` các video. Luật (chủ chốt 22-23/12): 800.000/ngày, chạy 2 ngày (00:00 ngày đầu đến 00:00 ngày thứ ba), Via 2026 3 và NHA mỗi tài khoản tối đa 2 bài test cùng lúc. Via 2026 6 và Via 2026 9 bị Meta vô hiệu hoá 24/12 (chính sách toàn vẹn quảng cáo), không dùng. Hoài Nam 09 (TK thuê, chủ cho làm TK test 23/12) tối đa 3 bài. Via 2026 8 bị Meta vô hiệu hoá 23/12, không dùng. Via 2026 10 đang mồi, chưa test cho tới khi chủ cho. Tài khoản phải chọn được page đó. Tài khoản vừa có bài bị từ chối thì nghỉ 3 ngày. Không dùng Đại Nam 1, Phil cổ 12, 17, BM Nam 2. Lệnh gửi chủ phải đủ: ngày lên camp, tài khoản, tên camp (ABO), tên nhóm quảng cáo + ngân sách, ad, target vị trí (tỉnh, loại vị trí) + tuổi 28-50, link bài (full post ID) + link clip Drive. Ghi P = "Kế hoạch test dd-dd/mm, <tài khoản>, 800k/ngày".

## Báo cáo
Tiếng Việt, xưng em gọi anh, ngắn, không em dash. Có clip mới thì đưa bảng: mã, page, tài khoản, bắt đầu, kết thúc, post ID, link bài. Có bài bị từ chối hoặc clip chờ duyệt thì nêu đầu tiên. Không có gì mới thì một câu.
