# Cài bảng CSKH bảo mật (bản thử cho Phương Anh)

Làm 1 lần, khoảng 10 phút. Đăng nhập bằng tài khoản **katami080437@gmail.com** (tài khoản đang sở hữu file gốc và 3 file mới).

## 1. Dán code
1. Vào https://script.google.com, bấm **Dự án mới**. Đặt tên "CSKH bảo mật".
2. Xoá hết nội dung `Code.gs`, dán toàn bộ file `exports/cskh-bao-mat/Code.gs`.
3. Nếu muốn mail duyệt gửi về email khác, điền vào `CHU: '...'`. Để trống thì gửi về tài khoản đang cài.
4. Bấm biểu tượng đĩa để lưu.

## 2. Triển khai trang duyệt
1. Bấm **Triển khai > Tuỳ chọn triển khai mới**, loại **Ứng dụng web**.
2. Thực thi dưới dạng: **Tôi**. Người có quyền truy cập: **Bất kỳ ai có tài khoản Google**.
3. Bấm Triển khai, cấp quyền khi Google hỏi (bấm Nâng cao > Đi tới dự án nếu có cảnh báo).

## 3. Chạy lần đầu
1. Ở thanh chọn hàm, chọn **caiDat**, bấm **Chạy**.
2. Xong sẽ thấy dòng "Đã cài. Khách của PHƯƠNG ANH: ..." trong nhật ký thực thi.
3. Mở bảng CSKH kiểm tra đã có khách.

## 4. Chia sẻ
- Bảng **CSKH - Phương Anh**: chia sẻ quyền **Người chỉnh sửa** cho Phương Anh. Các cột máy điền đã khoá.
- Bảng **BẢNG MÃ DỊCH VỤ**: quyền **Người xem**.
- **NHẬT KÝ CSKH**: không chia sẻ cho ai.
- Trong phần Chia sẻ của bảng CSKH, bấm bánh răng, **tắt** "Người chỉnh sửa có thể thay đổi quyền và chia sẻ" và **tắt** "Người xem có thể tải xuống, in, sao chép".

## 5. Thử
- Tick ô XEM SĐT: số hiện đầy đủ, khoảng 30 đến 35 phút sau tự che lại.
- Ghi "15tr" vào ô KH XÁC NHẬN ĐÃ TRẢ: máy điền Khớp hoặc Lệch. Lệch thì mail về chủ và kế toán.
- Tick XIN XEM TIỀN: chủ và kế toán mỗi người nhận 1 mail có link riêng. Ai bấm Duyệt trước thì tiền hiện 30 phút.

## Ghi chú
- Máy cập nhật khách mới từ file gốc mỗi 30 phút. Muốn cập nhật ngay thì chạy hàm `dongBo`.
- Chữ dịch vụ chưa có mã sẽ hiện dấu `?` và được liệt kê ở tab CHƯA CÓ MÃ trong file nhật ký.
- Gmail thường gửi được khoảng 100 mail mỗi ngày.
