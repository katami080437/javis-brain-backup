---
type: project
status: draft
created: 2026-12-21
---

# Báo cáo test demo app hồ sơ khách (21/12/2026)

**Kết luận:** luồng 6 bước chạy thông trên một hồ sơ (mã 46550, khách giả), nhưng chưa nên đưa nguyên logic này lên bản thật. Phiếu điều chỉnh không sửa số, bấm đôi tạo phiếu trùng, ô tiền đọc sai, ghi chú dị ứng không tới bác sĩ.

## Cách test

- Chạy **thật** mã trong `demo/` bằng Chromium headless, khung điện thoại 390x844, qua máy chủ tạm trên localhost, dữ liệu giả.
- Chưa thử: điện thoại thật, camera, Safari/iPhone, link https đã triển khai.
- Không sửa file nào trong `demo/`.
- Thư mục `app/` (mã bản thật) đã có sẵn. Báo cáo này **không test `app/`**, nên chưa biết lỗi nào dưới đây còn ở đó. Cần đối chiếu từng mục.
- Vị trí mã dạng `app.js:N` là dòng trong `demo/app.js`.

| Bước | Vai | Đã chạy thật | Chỉ rà mã hoặc chưa thử | Kết quả |
|---|---|---|---|---|
| 1 | Chủ tạo khoá | Tạo, kiểm ô nhập, sai mật khẩu, xoá làm lại | Đứt giữa chừng khi đang tạo | Đạt, có lỗi |
| 2 | Tele lên lịch | Gửi lịch, mã lạ, ngày sai, bấm đôi | - | Đạt, có lỗi |
| 3 | Lễ tân | Gửi, dữ liệu sai, bấm đôi, trùng SĐT | - | Đạt, có lỗi |
| 4 | Bác sĩ | Ghi hồ sơ, ảnh giả, tra, giới hạn tra | Chụp bằng camera: **không thử được** | Đạt, có lỗi |
| 5 | Kế toán | Thu tiền, CK, số tiền lạ, bấm đôi, điều chỉnh | - | **Lỗi** |
| 6 | Chủ xem | Mở khoá, hồ sơ, lọc, báo cáo, nhật ký | - | Đạt, có lỗi |

## Việc cần sửa hoặc chốt trước khi code bản thật

### Mức cao (sai số, mất thông tin, lộ dữ liệu)

1. **Sửa:** phiếu điều chỉnh không đổi số liệu; gõ sai mã phiếu thì phiếu biến mất; bác sĩ không có ô điều chỉnh (bước 4, 5).
2. **Sửa:** ô số tiền đọc sai ("3,5 triệu" thành 35đ, "3500000.00" thành 350 triệu) (bước 5).
3. **Sửa:** bấm đôi nút gửi tạo 2 phiếu, doanh thu nhân đôi (bước 2, 3, 5).
4. **Chốt:** ghi chú của tele và lễ tân (kể cả dị ứng thuốc) chỉ chủ đọc được (bước 3, 4).
5. **Sửa:** khách đến lần sau điền thiếu thì năm sinh, địa chỉ, CCCD cũ không còn hiện (bước 6).
6. **Chốt:** cách tính số khác quy tắc đang dùng: cọc vẫn vào doanh thu, khách đến đếm trùng, "Tân trang + Trĩ" tách nhóm riêng (bước 6).
7. **Sửa:** phiếu điều trị lưu mã KH không mã hoá, cùng dòng với dịch vụ (bước 4).
8. **Sửa:** bác sĩ không đăng xuất được, chủ không tự khoá, PIN thử sai không giới hạn (bước 1, 4, 6).
9. **Chốt:** chưa có ô khách đồng ý cho lưu dữ liệu và chụp ảnh (bước 3, 4).
10. **Chốt:** có làm bước tele lên lịch không. `thiet-ke.md` (mục Quyết định 21/12) ghi đã bỏ tài khoản tele, form lịch hẹn tắt mặc định, còn demo vẫn có.

### Mức trung bình

11. **Sửa:** file ảnh không đọc được làm kẹt nút gửi của bác sĩ.
12. **Sửa:** giới hạn 20 lượt tra vượt được bằng 2 tab, bộ đếm trên màn hình đứng yên.
13. **Sửa:** nhận ngày hẹn quá khứ hoặc trống, SĐT "abc", năm sinh "abcd".
14. **Chốt:** bác sĩ không thấy gì để xác nhận đúng khách ngoài dịch vụ và tele, gõ lệch mã là ảnh vào nhầm hồ sơ.
15. **Sửa:** ảnh chỉ hiện ô vuông cắt 130px, không phóng to được.
16. **Sửa:** lọc không ra khi gõ không dấu, gõ SĐT khác cách viết, hoặc gõ mã phiếu.

### Mức thấp

17. **Sửa:** đổi tab hoặc đổi vai là mất nội dung đang gõ.
18. **Sửa:** giờ hiển thị thiếu năm; ngày giờ lấy theo máy người dùng.

---

## 1. Chủ tạo khoá

**Kết quả: đạt, có lỗi.** Đã chạy thật. Mật khẩu ngắn, mật khẩu không khớp, PIN dưới 4 ký tự, mật khẩu sai đều bị chặn. Chưa có khoá thì vai khác không gửi được.

**Lỗi**
- PIN gồm 4 dấu cách và mật khẩu `aaaaaaaa` được nhận. Tái hiện: nhập đúng 2 giá trị đó rồi bấm Tạo khoá. Vị trí: `app.js:293-294` chỉ kiểm độ dài.

**Trường còn thiếu**
- Bước sao lưu khoá (USB, bản in) mà `thiet-ke.md` mục 4 yêu cầu.
- Đổi mật khẩu, đổi hoặc thu hồi PIN bác sĩ.
- Tài khoản riêng từng người (demo dùng chung 1 PIN bác sĩ, nhật ký ghi "Bác sĩ (demo)").

**Chỗ không rõ**
- Mất khoá chính thì khoá dự phòng (YubiKey thứ 2) được đăng ký ở bước nào.

## 2. Tele lên lịch mã 46550

**Kết quả: đạt, có lỗi.** Đã chạy thật. CRM giả hiện đúng "Tân trang + Trĩ, tele Huệ", không hiện SĐT, dịch vụ tự điền, mã lạ bị chặn, gửi xong form không xem lại được.

**Lỗi**
- Ngày hẹn 01/01/2020 vẫn gửi được. Ngày và giờ để trống cũng gửi được. Vị trí: `app.js:167-171` chỉ kiểm mã KH.
- Bấm đôi "Gửi lịch hẹn" tạo 2 phiếu (tái hiện bằng script bấm 2 lần liền, mã 46549). Nút không khoá trong lúc gửi: `app.js:167`.

**Trường còn thiếu**
- Cơ sở khám; trạng thái lịch (đổi giờ, huỷ, không đến).

**Chỗ không rõ**
- Ô ghi "Ghi chú cho lễ tân, bác sĩ" (`app.js:164`) nhưng phiếu chỉ khoá cho chủ, lễ tân và bác sĩ không đọc được (đã kiểm dữ liệu lưu: khoá chỉ có `chu`).
- Phiếu tính cho tele theo CRM, không theo người gửi (`app.js:171`). Khách chung 2 tele thì ghi ai?
- Bước này có còn làm ở bản thật không (mục 10 ở trên).

## 3. Lễ tân điền thông tin khách

**Kết quả: đạt, có lỗi.** Đã chạy thật. Thiếu họ tên hoặc SĐT thì bị chặn. SĐT `+84 901 000 111` ở mã khác được gắn cờ "SĐT trùng với mã khác" đúng.

**Lỗi**
- SĐT `abc` và năm sinh `abcd` vẫn gửi được. SĐT không có số thì không có dấu vân tay để dò trùng. Vị trí: `app.js:193`, `app.js:69-71`.
- Gửi lại cùng mã 46550 lần nữa được nhận, bộ đếm "khách đã đón" tăng tiếp, không cảnh báo. Vị trí: `app.js:190-196`.
- Bấm đôi tạo 2 phiếu khách đến. Vị trí: `app.js:190`.
- Giới tính mặc định "Nam", quên chọn là ghi sai. Vị trí: `app.js:183`.

**Trường còn thiếu**
- Khách đồng ý xử lý dữ liệu cá nhân và đồng ý chụp ảnh.
- Cơ sở khám; giờ đến sửa được khi nhập bù (hiện lấy giờ bấm gửi).
- Loại lượt đến: đến lần đầu, tái khám, hay chỉ cọc online chưa đến.

**Chỗ không rõ**
- Ghi chú của lễ tân (đã thử "dị ứng thuốc tê") bác sĩ không thấy khi tra. Nếu cần thì tách ô "dị ứng, tiền sử" khoá cho cả bác sĩ.

## 4. Bác sĩ ghi hồ sơ và chụp ảnh

**Kết quả: đạt, có lỗi. Chụp bằng camera: không thử được.** Đã chạy thật với 2 ảnh giả: ảnh được thu còn cạnh dài 1280px (1280x960 và 960x1280), mã hoá cho chủ và khoá lâm sàng, tra theo mã ra đúng hồ sơ, có ghi nhật ký.

**Lỗi**
- File ảnh không đọc được: nút đứng ở "Đang nén và mã hoá ảnh...", bị khoá, không báo gì. Tái hiện: đưa vào một file `.heic` nội dung không phải ảnh rồi bấm Gửi. Vị trí: `app.js:229-231` không bắt lỗi.
- Hồ sơ trống hoàn toàn (chỉ có mã KH) vẫn gửi được. Vị trí: `app.js:226-233`.
- Không có ô phiếu điều chỉnh, dù màn "Đã gửi" bảo ghi mã phiếu để sửa. Vị trí: `bsGhi`, `app.js:216-235`.
- Vượt giới hạn tra: mở 2 tab cùng đăng nhập bác sĩ, mỗi tab tra 19 lần. Ghi nhận 39 lượt trong ngày, không cảnh báo. Vị trí: `app.js:237, 243` chỉ đọc nhật ký một lần khi mở tab.
- Dòng "Hôm nay đã tra x/20" không tăng sau mỗi lần tra (vẫn 1/20 sau hơn 20 lượt). Vị trí: `app.js:238`.
- Đăng nhập một lần là ở luôn: đổi sang vai khác rồi quay lại không hỏi PIN, không có nút thoát. Vị trí: `app.js:203-207`.
- PIN sai 7 lần liền vẫn thử tiếp được. Vị trí: `app.js:206-209`.
- Mã KH của phiếu điều trị nằm không mã hoá (`ma_kh_tra`, `app.js:99, 233`), cùng dòng với dịch vụ; nhật ký tra cũng ghi mã rõ. Ai đọc được dữ liệu máy chủ biết mã nào điều trị gì rồi tra CRM ra người. Số tổng Javis đọc trên màn hình thì không có mã.
- Mất nội dung đang gõ khi bấm sang "Tra hồ sơ cũ" rồi quay lại. Vị trí: `app.js:212-214`.

**Trường còn thiếu**
- Tên bác sĩ thực hiện (cần tài khoản riêng), tiền sử, dị ứng, thuốc đã dùng, dặn dò.
- Xem trước và xoá từng ảnh trước khi gửi.

**Chỗ không rõ**
- Ai chụp ảnh: `thiet-ke.md` chốt bác sĩ, cần xác nhận có điều dưỡng chụp hộ không.
- `capture="environment"` đi cùng `multiple` (`app.js:221-222`): rà mã, nhiều điện thoại sẽ mở thẳng camera, mỗi lần 1 ảnh, chọn lại có thể thay ảnh cũ. Cần thử máy thật.

## 5. Kế toán thu tiền

**Kết quả: lỗi.** Đã chạy thật. Luồng đúng chạy được (3.500.000đ, chuyển khoản, mã GD); thiếu tiền hoặc thiếu mã GD khi chuyển khoản bị chặn. Sai ở cách đọc số, gửi trùng và điều chỉnh.

**Lỗi**
- Số tiền bị bỏ hết ký tự không phải số (`app.js:272`):

| Gõ | Ghi nhận |
|---|---|
| `3,5 triệu` | 35đ |
| `-500000` | 500.000đ |
| `3500000.00` | 350.000.000đ |

- Không có bước xác nhận số tiền trước khi gửi.
- Bấm đôi tạo 2 phiếu thu, doanh thu nhân đôi (mã 46544, 1.000.000đ x 2). Vị trí: `app.js:271`.
- Điều chỉnh "số tiền đúng là 350.000" cho phiếu 3.500.000đ: tổng ngày, hồ sơ chủ và báo cáo giữ nguyên. Điều chỉnh chỉ là chữ (`app.js:144, 327, 360`).
- Điều chỉnh với mã phiếu không tồn tại (`ZZZZZZ`) vẫn báo "Đã gửi", chủ không thấy ở đâu. Vị trí: `app.js:141-144, 327`.

**Trường còn thiếu**
- Loại khoản thu (cọc, trả nốt, trả góp, hoàn tiền): hiện chỉ gợi ý trong ghi chú.
- Tổng bill, còn nợ, ngày thu thực (khi nhập bù), số hoá đơn hoặc phiếu thu.
- Tiền xe, chéo/lạnh, khách chung 2 tele (bảng kế toán đang theo dõi).
- Mã giao dịch cho quẹt thẻ.

**Chỗ không rõ**
- `thiet-ke.md` chốt nhân viên chỉ sửa phiếu trong ngày, ngày cũ chủ sửa. Demo cho sửa mọi phiếu, chủ lại không có chỗ sửa. Cần chốt: điều chỉnh thay số tự động hay chờ chủ duyệt.

## 6. Chủ mở khoá xem toàn bộ

**Kết quả: đạt, có lỗi.** Đã chạy thật. Sai mật khẩu bị chặn; hồ sơ 46550 hiện đủ 4 phiếu, 2 ảnh, SĐT, đã thu 3.500.000đ; báo cáo sau luồng chính đúng 1 lịch, 1 đến, 1 điều trị, 3.500.000đ; tải lại trang phải nhập mật khẩu lại; tên chứa mã HTML không chạy; không tràn ngang ở 390px.

**Lỗi**
- Lọc "nguyen van" không ra "Nguyễn Văn Thử"; `0901000111` không ra SĐT lưu `0901 000 111`; gõ mã phiếu không ra. Vị trí: `app.js:337`.
- Gửi phiếu khách đến lần 2 không kèm năm sinh, địa chỉ, CCCD thì đầu hồ sơ mất 3 mục này (chỉ lấy phiếu mới nhất). Vị trí: `app.js:336`.
- Ảnh cắt vuông, không bấm xem lớn được. Vị trí: `app.js:255`, `style.css` mục `.imgs img`.
- Mở khoá xong, đổi vai rồi quay lại "Chủ" vẫn mở, không tự khoá. Chỉ khoá khi bấm "Khoá lại" hoặc tải lại trang. Vị trí: `app.js:305, 392`.
- Báo cáo đếm mỗi phiếu khách đến là 1 khách (`app.js:368`), trái quy tắc "mỗi khách một lần trong tháng" chốt 12/11.
- Mọi phiếu thu đều vào doanh thu (`app.js:368`), trái quy tắc "cọc không cộng doanh số" chốt 12/11.
- "Tân trang + Trĩ" thành một nhóm riêng (`app.js:374`), trong khi chủ xác nhận 25/11 tính là Tân trang.

**Trường còn thiếu**
- Chọn khoảng ngày hoặc tháng, xuất file, đối chiếu công nợ.
- Sửa hoặc huỷ phiếu từ phía chủ, đánh dấu phiếu đã xử lý điều chỉnh.

**Chỗ không rõ**
- Bảng "Theo ngày" tính lịch hẹn theo ngày đặt, không theo ngày hẹn (`app.js:374`). Chủ muốn xem theo ngày nào?
- Một khách dùng 2 dịch vụ: doanh thu lấy dịch vụ kế toán chọn, khách đến lấy dịch vụ CRM, hai cột có thể lệch nhóm.

## Phần chủ tự làm

1. Bấm thử trên điện thoại thật, nhất là chụp ảnh bằng camera (cả iPhone nếu bác sĩ dùng), chụp nhiều ảnh liên tiếp, ảnh dọc.
2. Chốt các mục ghi **Chốt** (4, 6, 9, 10, 14) và các "Chỗ không rõ".
