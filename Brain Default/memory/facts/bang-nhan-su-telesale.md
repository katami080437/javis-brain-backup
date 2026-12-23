---
type: business
created: 2026-11-26
updated: 2026-12-12
source: chat 2026-11-26 (61e4be66)
---
Bảng "DANH SÁCH NHÂN SỰ TELESALE" (tạo 26/11/2026): ID `1pQBB6T4ByYUInWXLmLI5nJkBrhrXoCj3BzmoDXqPkT0`, tab `NHAN_SU`. Trưởng phòng điền; trạng thái "Đang làm"/"Nghỉ" và ô tick quyết định quyền sửa 2 file booking team Dung và Thơm.

Connector Drive chỉ mời được, không gỡ quyền được. Gỡ/mời tự động bằng Apps Script `bao-cao/nhan-su-tele/dong-bo-quyen.gs` do chủ file tự dán vào (chưa xác nhận đã cài tính đến 26/11/2026).

Trưởng phòng telesale là `nguyenthilananh011102@gmail.com` (chủ xác nhận 26/11/2026): chỉ được điền dữ liệu bảng nhân sự, không được sửa trường/cấu trúc. Đã khoá tab (chừa A2:H300 và J2:J300, chỉ katami080437 sửa phần còn lại) và tắt quyền chia sẻ của người sửa. Cùng email này đang đứng tên file tele Hoàng Thu Thương (chưa rõ có phải một người).

26/11/2026 10:43: chủ đã cài Apps Script, bấm Xem trước ra "Không có gì thay đổi" (ảnh chủ gửi). Chưa xác nhận đã bấm "Bật tự động 10 phút/lần".
Cùng ngày, chủ bấm "Bật tự động 10 phút/lần", màn hình báo "Đã kết thúc tập lệnh" (không báo lỗi). Chưa kiểm được bằng một lần mời/gỡ thật.
26/11/2026 10:44: đã kiểm một lần mời thật (Đỗ Khánh Linh vào bảng Dung, quyền sửa, cột Kết quả đồng bộ ghi đúng). Chiều gỡ quyền ("Nghỉ" hoặc bỏ tick) chưa được kiểm.

26/11/2026 ~10:50, chủ yêu cầu: nhân sự mới được tự tạo bảng riêng và mời vào, nghỉ thì gỡ khỏi bảng riêng. Đã làm: file mẫu `1Y9sfZYNxPOgWQ4AXcd5YmdukMuFG0tKoXW89-4opL68` ("MẪU - Bảng tele", đã xoá số liệu, chỉ chủ có quyền); thêm cột K NHAN_SU (ID bảng riêng, đã điền cho 15 người dòng 2-16); viết lại script `dong-bo-quyen.gs` (đã thử bằng giả lập, CHƯA được chủ dán vào, chưa chạy thật). Bảng mới vẫn cần chủ bấm Cho phép IMPORTRANGE (tab Gia, Nguon), thêm tên vào danh sách chọn tele bảng team, và nối tay vào TỔNG/KẾ TOÁN. Script không tự gỡ email quản lý (người sửa được file danh sách).

26/11/2026 ~11:00: thêm team Nhung nên có 3 bảng team; thêm cột L "Bảng Nhung", script `dong-bo-quyen.gs` đã cập nhật (chủ cần dán lại). Gỡ validation hợp đồng dính nhầm ở cột K.

Cột O "Bảng riêng" của NHAN_SU giữ ID file riêng của từng tele (máy tự ghi). Khi nối tele vào TỔNG (DS_tele cột C), lấy ID ở đây trước, KHÔNG kết luận tele "chưa có file" khi chưa tra cột này. Bài học 12/12/2026: Long, Khanh, Chi đã có file nhưng bị báo nhầm là chưa có.

18/12/2026: trưởng phòng này (Lan Anh = Hoàng Thu Thương) đã nghỉ việc, xem [[hoang-thu-thuong-nghi-viec]].
