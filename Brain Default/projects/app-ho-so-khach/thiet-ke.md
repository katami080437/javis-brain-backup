---
type: project
status: draft
created: 2026-12-21
updated: 2026-12-21
---

# App hồ sơ khách - bản thiết kế v1 (chờ anh duyệt)

## 1. Mục tiêu
- Giữ phần nhạy cảm (ảnh trước sau, điều trị, SĐT, tiền) trong tay chủ, không để bên thứ 3 nắm.
- FasterCRM vẫn lo lead, chia số, tổng đài. App chỉ đọc lead từ CRM.
- Nhân viên chỉ điền form, gửi xong là mất. Chỉ chủ đọc được toàn bộ.
- Javis chỉ đọc số tổng ẩn danh để làm báo cáo.

## 2. Quyết định đã chốt (21/12/2026)
| Điểm | Chốt |
|---|---|
| Kiểu nhập | Form, gửi xong là mất, nhân viên không xem lại |
| Mã khách | Dùng luôn mã lead FasterCRM (vd 46550), 1 khách = 1 lead |
| Bác sĩ | Được tra lịch sử theo mã KH, không thấy SĐT |
| SĐT | Luôn mã hoá, chỉ chủ đọc |
| Javis | Chỉ đọc số tổng, không tên, SĐT, ảnh |
| Máy chủ | VPS Hostinger thứ 2, tách hẳn máy Javis; không NAS công ty |
| Khoá của chủ | 2 khoá cứng YubiKey (1 dùng, 1 cất két) |

## 3. Vai trò và form
Chủ chốt 21/12: tele lên lịch, lễ tân điền thông tin khách, kế toán điền tiền.

| Vai | Form | Được xem gì |
|---|---|---|
| Tele | Lên lịch hẹn: mã KH, ngày giờ hẹn, dịch vụ, ghi chú | Chỉ con số của mình (vd hôm nay đặt 5 lịch) |
| Lễ tân | Khách đến + thông tin khách: mã KH, giờ đến, họ tên, năm sinh, giới tính, địa chỉ, SĐT xác nhận tại quầy | Con số của mình |
| Bác sĩ | Hồ sơ điều trị: mã KH, chẩn đoán, thủ thuật, ảnh trước sau, hẹn tái khám | Tra lịch sử 1 khách theo mã KH |
| Kế toán | Thu tiền: mã KH, số tiền, cách trả, mã giao dịch | Tổng thu trong ngày của mình |
| Chủ | Không điền | Toàn bộ: hồ sơ, ảnh, SĐT, tiền, nhật ký |

- Nhập mã KH thì form tự hiện dịch vụ, tele phụ trách lấy từ CRM, để người điền biết đúng khách, nhưng KHÔNG hiện SĐT.
- Gửi xong, màn hình hiện **mã phiếu** đúng 1 lần. Điền sai thì gửi "phiếu điều chỉnh" kèm mã phiếu đó. Chủ thấy cả phiếu gốc lẫn phiếu sửa.

## 4. Bảo mật
### Hai lớp khoá
- **Lớp chủ:** SĐT, tên đầy đủ, chi tiết thu tiền. Mã hoá ngay trên máy người điền bằng khoá công khai của chủ. Chỉ khoá bí mật của chủ mở được. Máy chủ chỉ giữ chuỗi đã khoá.
- **Lớp lâm sàng:** điều trị, ảnh trước sau. Mã hoá cho cả chủ và "khoá lâm sàng". Khoá lâm sàng được cấp cho từng bác sĩ, gắn với mật khẩu riêng của bác sĩ đó. Bác sĩ nghỉ việc thì chủ thu hồi và đổi khoá.

### Chống dò
- Mã KH là số tuần tự, nên bác sĩ bị giới hạn số lần tra mỗi ngày. Mỗi lần tra đều ghi nhật ký (ai, mã nào, lúc nào). Tra bất thường thì báo chủ qua Telegram.
- Tài khoản CRM của bác sĩ (nếu có) phải tắt quyền xem SĐT, không thì cầm mã KH tra CRM là thấy số.
- Đăng nhập có mã OTP 2 lớp cho bác sĩ và chủ.

### Phát hiện trùng
- SĐT lưu thêm một "dấu vân tay" một chiều có khoá bí mật riêng, để nối với lead CRM và phát hiện ghi trùng. Không suy ngược ra số được.
- Lệch mã (cùng dấu vân tay, khác mã) thì báo chủ, không tự gộp.

### Khoá của chủ
- Khoá bí mật nằm trên máy chủ dùng, có mật khẩu.
- Sao lưu ra 2 chỗ: USB cất két và bản in giấy. **Mất khoá là mất dữ liệu, không ai khôi phục được.**

## 5. Số tổng cho Javis
Để Javis tự làm báo cáo mà máy chủ không cần mở khoá, mỗi phiếu lưu kèm vài trường KHÔNG mã hoá và KHÔNG có mã KH: ngày, tele, dịch vụ, loại phiếu, số tiền.
- Từ đó app tính: lịch hẹn, khách đến, doanh thu theo tele, theo dịch vụ, theo ngày.
- Không có mã KH, tên hay SĐT, nên không lần ra được khách nào.
- Javis đọc qua một đường riêng chỉ trả số tổng, rồi điền vào TỔNG, BC_*, file team, file tele như hiện nay.

## 6. Kỹ thuật
- Node.js (giống web anh đang dùng), SQLite, form chạy trên điện thoại (PWA), mã hoá bằng WebCrypto có sẵn trong trình duyệt.
- Đặt trên 1 VPS Hostinger riêng (chốt 21/12), không chung máy Javis: ai nắm máy chủ là nắm code form, AI trên máy Javis có quyền chạy lệnh nên phải tách.
- Tài khoản Hostinger bật xác thực 2 lớp. Javis chỉ có SSH trong giai đoạn dựng; chạy thật xong thì gỡ khoá SSH của Javis, mỗi lần cập nhật chủ cấp lại tạm.
- Dữ liệu nằm ở nước ngoài: làm hồ sơ đánh giá chuyển dữ liệu cá nhân ra nước ngoài theo luật DLCN (hỏi luật sư).
- Sao lưu dữ liệu đã khoá mỗi đêm sang chỗ thứ 2.

## 7. Lộ trình
1. **Tuần 1:** form tele, lễ tân, kế toán; trang chủ đọc; số tổng cho Javis.
2. **Tuần 2:** form bác sĩ, ảnh trước sau, tra theo mã KH, nhật ký, giới hạn tra.
3. **2-3 tuần sau:** chạy song song với bảng kế toán và bảng team. Javis đối chiếu hằng ngày, khớp thì bỏ sheet.

## 8. Cần anh chốt thêm
1. Tele, CSKH có cần thấy số tiền của khách mình để gọi lại kiểm tra không.
2. Đồng ý để số tiền, ngày, tele, dịch vụ lưu không mã hoá (không kèm mã KH) cho phần số tổng ở mục 5.
3. Ai chụp và tải ảnh trước sau: bác sĩ hay lễ tân/điều dưỡng.

## Quyết định 21/12/2026 (chủ chốt)
1. Tele được xem tiền khách của mình: chỉ mã KH, ngày, dịch vụ, số tiền; không có tên, SĐT.
2. Mỗi nhân sự có tài khoản riêng. Phiếu được ghi giờ theo máy chủ nên không gửi lùi ngày được. Nhân viên chỉ sửa được phiếu gửi trong hôm nay, phiếu ngày cũ thì chủ sửa. Đã thử 6 người gửi cùng lúc 150 phiếu: đủ hết, không trùng.
3. Bác sĩ chụp ảnh và gửi. Chỉ hồ sơ điều trị được kèm ảnh.
4. CRM chỉ dùng để tele ghi chú. Lịch hẹn vẫn nằm trên sheet Javis tạo, nên form lịch hẹn trong app tắt mặc định (`TELE_LICH_HEN=0`).
5. (12:35) Bỏ tài khoản tele: tele xem tiền trên bảng team ở sheet. App chỉ cấp tài khoản cho lễ tân, kế toán, bác sĩ. Server vẫn giữ vai trò tele để bật lại khi cần.
6. (12:42) Kế toán vẫn nhập tiền ở sheet KẾ TOÁN (tab Nhap_tien: Team, Mã KH, Ngày hẹn d/m, Cọc, Doanh thu, XN+GĐVC). Javis đọc sheet, niêm phong từng dòng bằng khoá công khai của chủ rồi đẩy lên app (`scripts/day-tien.mjs` -> `POST /api/javis/thu-tien`). Khoá dòng = mã KH + ngày hẹn; dòng không đổi thì bỏ qua, dòng sửa thì phiếu mới thay phiếu cũ. Tele lấy từ bảng mã KH CRM. Kế toán không cần tài khoản app. Chưa xử lý: dòng bị xoá khỏi sheet. Job hằng ngày chỉ tạo khi VPS chạy.
