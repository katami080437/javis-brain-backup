# Nhật ký rà nhắc thiếu hồ sơ

## 2027-01-02 17:00

Rà 2 dòng, duyệt 2, bỏ 0.

**Duyệt (2 dòng):**
- KH33534 (NGUYỄN THỊ THUỶ) dd Trang Mai: phiếu tái khám - khách CSKH hẹn tái khám, lễ tân đã nhận >2 tiếng, điều dưỡng chưa gửi phiếu dd mục tai_kham. Server xác nhận thiếu thật. Phiếu trong hệ thống, không phải tệp - không thể tích nhầm.
- KH22472 (HOÀNG THỊ HIỀN) dd Trang Mai: phiếu tái khám - cùng lý do trên.

## 2027-01-02 11:00

Rà 1 dòng, duyệt 0, bỏ 1.

**Bỏ (1 dòng):**
- KH40251 (NGUYỄN THỊ LIÊM) dd Trang Mai: phiếu tái khám (kèm ảnh tái khám) - KHÔNG duyệt vì phiếu 299 (buoc='dd', muc='tai_kham', cha_id=291) đã tồn tại từ 10:17, có 5 ảnh đính kèm (anh record_id=4545). "Thử nhắc thiếu" trả về [] xác nhận app không còn thấy thiếu. Đây là false positive do xem-nhac.json cũ chưa được cập nhật lúc job bắt đầu chạy.

## 2027-01-01 17:00

Rà 6 dòng, duyệt 2, bỏ 4.

**Duyệt (2 dòng):**
- KH47325 dv Lượng TV-Trần: Phiếu thông tin KH, Sổ khám bệnh (2) - bg_ky trống, root 201 và 252 (2 khách kia của Lượng cùng ngày) đều có đủ pid:1,3,4,5,8 - xác nhận KHÔNG phải tích nhầm. Phiếu thông tin KH và Sổ khám bệnh là giấy tờ cơ bản (bat:1, không điều kiện khi), không phải hồ sơ thủ thuật, áp dụng cả khách fail.

**Bỏ (4 dòng):**
- KHTR2129 le_tan Linh Chi_ LT: Đơn xin hoàn tiền (1) - mã KHTR = CTV/Legacy, không nhắc theo quy tắc.
- KH48280 dd Trang Mai: Hồ sơ bệnh án trước phẫu, Biên bản xác nhận sử dụng dịch vụ, Ảnh sau phẫu (3) - dv env_k "Không chốt", dd duy nhất là san_pham phiếu (không có phiếu thủ thuật riêng). Giấy tờ dd là hồ sơ thủ thuật, không chắc bệnh nhân có làm thủ thuật - KHÔNG duyệt.

*Ghi chú: Lần 11:00 cùng ngày bỏ KH47325 nhầm vì áp logic ghi âm (so_am). Đã điều chỉnh tại lần 17:00.*

## 2027-01-01 11:00

Rà 19 dòng, duyệt 13, bỏ 6.

**Duyệt (13 dòng):**
- KH39432 dd Nguyễn Hoàng: Hồ sơ bệnh án, Biên bản, Ảnh sau phẫu (3) - tien_dv=27tr, làm phẫu thật
- KH48080 dd Trang Mai: Hồ sơ bệnh án, Biên bản, Ảnh sau phẫu (3) - tien_dv=22tr
- KH48231 dv Thanh: Phiếu thông tin KH, Sổ khám bệnh, ghi âm tư vấn (3) - chốt, so_am=0, bg_ky trống
- KH48213 le_tan Linh Chi LT: Giấy hẹn thanh toán (1) - con_no=1 (còn nợ 40tr/50tr)
- KH41445 le_tan Hoa LT: Giấy hẹn thanh toán (1) - con_no=1 (còn nợ 18.2tr)
- KH47387 le_tan Hoa LT: Đơn xin hoàn tiền (1) - bg_hoan=1
- KH47172 dv Thanh: ghi âm tư vấn vòng 1 (1) - so_am=0, vòng 2 đã có (so_am=1), coAmTg=0

**Bỏ (6 dòng):**
- KH48280 dd Trang Mai: Hồ sơ bệnh án, Biên bản, Ảnh sau phẫu (3) - tien_dv=0, chỉ phí khám, không làm phẫu
- KH47325 dv Lượng TV-Trần: Phiếu thông tin KH, Sổ khám bệnh (2) - Lượng có 3 khách cùng ngày (so_am=1 cả 3), bg_ky=[] không xác định được tích ở đâu, nguy cơ nhầm theo luật
- KHTR2129 le_tan Linh Chi LT: Đơn xin hoàn tiền (1) - nhóm CTV/Legacy, không nhắc

## 2026-12-31 17:00

Rà 1 dòng, duyệt 1, bỏ 0.

**KH32058 - Nguyễn Thị Vui (Trang le_tan, 30/12/2026)**
- Mục duyệt: ảnh Đơn xin hoàn tiền
- Kết luận: DUYỆT - bg_hoan id=4 (Linh Chi_ LT, 31/12, cho_chi) xác nhận có hoàn thật. goc_id=169 (Trang le_tan), bg_ky=0 entry, phieu_id=6 chưa nộp. coHoan() = true (bg_hoan.luc >= bg_phieu.luc). Thiếu thật.

## 2026-12-31 11:00

Rà 7 dòng, duyệt 7, bỏ 0.

**KH44229 - Lê Hữu (Đào Hiền dv + Trang le_tan, 30/12/2026)**
- 4 mục duyệt: ảnh Phiếu thông tin KH, ảnh Sổ khám bệnh, ghi âm tư vấn, ảnh Đơn xin hoàn tiền
- Kết luận: DUYỆT CẢ 4 - goc_id=155, bg_ky=0 entry, anh=0 cho record dv, so_am=0, coAmTg=false. Có bg_hoan ID 1 (le_tan Trang, da_hoan) nên Đơn xin hoàn tiền bắt buộc. Tất cả đều thiếu thật.

**KH8723 - SỸ THỊ OANH (Linh Chi_LT le_tan, 30/12/2026)**
- 2 mục duyệt: ảnh Đơn xin hoàn tiền, ảnh Giấy hẹn thanh toán
- Kết luận: DUYỆT CẢ 2 - goc_id=156, bg_ky có phieu_ids 1&3 nhưng không có 6 và 7. bg_hoan ID 2 (da_hoan) nên Đơn xin hoàn tiền bắt buộc; con_no=1 trên dv phieu 188 nên Giấy hẹn thanh toán bắt buộc. 3 ảnh trong bảng anh của le_tan là ảnh tiếp nhận chuẩn (cả 5 khách Linh Chi có bill đều có đúng 3 ảnh), không phải ảnh biểu mẫu.

**KH32058 - Nguyễn Thị Vui (Thanh dv, 30/12/2026)**
- 1 mục duyệt: ảnh Sổ khám bệnh
- Kết luận: DUYỆT - goc_id=166, bg_ky chỉ có phieu_id=1 (Phiếu thông tin KH), không có phieu_id=3. 1 ảnh trong bảng anh không phải biểu mẫu ký (giống pattern Đào Hiền có 2 anh riêng bên cạnh bg_ky). Thiếu thật.

## 2026-12-30 17:00

Rà 1 dòng, duyệt 1, bỏ 0.

**KH46548 - NGUYỄN THỊ THANH HUYỀN (Lượng TV- Trần - tư vấn, 29/12/2026)**
- Mục duyệt: ghi âm tư vấn vòng 1
- Kết luận: DUYỆT - đảo lại quyết định 11:00. Phiếu 146 (goc 120, KH46548) có so_am=0 và coAmTg=false. Phiếu 136 (goc 121, KH47952) là khách KHÁC của Lượng có so_am=1 riêng - 2 bệnh nhân, 2 phiếu tách biệt, không phải tích nhầm rõ ràng. KH46548 chốt 32tr, cần ghi âm. Lần 2 xuất hiện sau 24 giờ, không có recording nào nộp bổ sung.

## 2026-12-30 11:00

Rà 4 dòng, duyệt 3, bỏ 1.

**KH46302 - "Hp hoang trĩ" (Nguyễn Hoàng - điều dưỡng, 29/12/2026)**
- 3 mục duyệt: ảnh Hồ sơ bệnh án trước phẫu, ảnh Biên bản xác nhận sử dụng dịch vụ, ảnh Ảnh sau phẫu
- Kết luận: DUYỆT CẢ 3 - goc 118, không có muc tai_kham, Nguyễn Hoàng (dd) chưa có bg_ky entry nào, chỉ nộp phiếu san_pham. Thật sự thiếu ảnh phẫu thuật.

**KH46548 - NGUYỄN THỊ THANH HUYỀN (Lượng TV- Trần - tư vấn, 29/12/2026)**
- Mục bỏ: ghi âm tư vấn vòng 1
- Kết luận: KHÔNG DUYỆT - goc 120 Lượng vòng 1 so_am=0, nhưng goc 121 cùng ngày Lượng vòng 1 so_am=1. Lượng có 2 bệnh nhân, 1 ghi âm nộp vào goc 121 (Trần Hồng Nhung) - khớp pattern tích nhầm. Không nhắc theo quy tắc.

## 2026-12-29 17:00

Rà 0 dòng, duyệt 0, bỏ 0 - xem-nhac trả mảng rỗng, không có hồ sơ chờ duyệt.

## 2026-12-29 11:00

Rà 3 dòng, duyệt 3, bỏ 0.

**KH47107 - Nguyễn Văn Quân (Trang Mai - điều dưỡng, 28/12/2026)**
- 3 mục cần duyệt: ảnh Hồ sơ bệnh án trước phẫu, ảnh Biên bản xác nhận sử dụng dịch vụ, ảnh Ảnh sau phẫu
- Kết luận: DUYỆT CẢ 3 - khách thực sự làm phẫu thuật (vòng 1 Thanh chốt làm 16 triệu, đã thu đủ), có biến cố phản vệ độ 2 trong ca. Điều dưỡng Trang Mai chỉ gửi phiếu bán sản phẩm (san_pham), chưa gửi hồ sơ phẫu thuật. bg_ky gốc chỉ có phiếu 1 và 3 (dv Thanh), hồ sơ chưa đóng.
