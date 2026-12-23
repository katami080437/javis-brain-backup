# Thiết kế app telesale (bản nháp chờ duyệt)

Ngày lập: 13/12/2026. Đây là thiết kế trên giấy: chưa viết code app, chưa nối hay sửa hệ thống nào.

**Cách đọc nhãn**

- **Đã chốt**: chủ đã quyết, có file nguồn kèm theo (đường dẫn tính từ gốc vault).
- **Giả định, chờ chủ xác nhận**: đề xuất của người thiết kế, chưa được coi là quyết định.
- **Cần xác minh**: chưa kiểm được bằng dữ liệu hay tài liệu thật.

## 1. Tóm tắt

- **Vấn đề:** hơn 20 file Sheets; thêm một người là phải bấm cho phép từng file và kéo lại công thức (`memory/facts/app-telesale-current-pain-points.md`).
- **Quy mô:** khoảng 40 tài khoản, 300 khách mỗi tháng, mỗi khách khoảng 10 ảnh, tức khoảng 6 GB ảnh mỗi tháng, khoảng 70 GB mỗi năm (cùng file trên).
- **Hướng đề xuất (giả định, chờ chủ xác nhận):** app web riêng, dùng tốt trên điện thoại, chạy trên nền tảng có sẵn đăng nhập, cơ sở dữ liệu, kho ảnh riêng tư và sao lưu (ví dụ Supabase) để giảm phần backend tự viết.
  - Ghi nhớ `memory/facts/so-sánh-3-hướng-làm-app-telesale.md` ban đầu nghiêng về web Google (gần 0 tiền). Sau khi chủ nói cần gắn hồ sơ khách, ảnh trước sau và hành trình khách, đề xuất chuyển sang app riêng (`memory/conversations/2026-12-13.md`). Chủ chưa chốt.
  - Chủ lo backend tự viết bị lỗi làm phòng khám không nhập được số (`memory/facts/user-sợ-backend-lỗi-không-mua-api.md`). Vì vậy: chạy song song với Sheets, thử một team trước, giữ đường lui.
- **Nguyên tắc:** một khách một hồ sơ; mỗi người chỉ thấy đúng phần của mình; quyền được chặn ở tầng dữ liệu, không chỉ ẩn trên màn hình; không có nút xuất dữ liệu khách.

## 2. Ba câu cần chủ chốt

Cả ba câu **chưa có câu trả lời của chủ** (`memory/facts/app-telesale-chưa-chốt-3-câu-hỏi-cơ-bản.md`).

### Câu 1. Dùng CRM nào?

**Trạng thái: giả định, chờ chủ xác nhận.**

Những gì brain biết:

- Pancake hội thoại (7 fanpage) và Pancake POS (2 cửa hàng) đã nối với Javis, chỉ đọc (`memory/facts/7-fanpage-pancake-hoi-thoai.md`, `memory/facts/pancake-pos-cua-hang-va-gia-tri-don.md`).
- Chủ đã chốt SĐT tổng toàn phòng lấy từ page trên CRM, không lấy số tele tự điền (`memory/facts/sdt-va-so-tong-lay-tu-page-crm.md`). Quyết định này không nói CRM là phần mềm nào.
- Có một "CRM" đưa ra số SĐT khác với POS (71 so với 53, ngày 8/12). Javis không đọc được nó, chủ chưa trả lời nó là phần mềm gì (`memory/conversations/2026-12-08.md`).
- Bảng nhân sự có cột "Đã có TK Fasterchat" (`memory/facts/cot-zalo-bang-nhan-su-telesale.md`). Chưa rõ Fasterchat có phải CRM không.

| Phương án | Được | Mất |
|---|---|---|
| A. Pancake (hội thoại và POS) | Đã đọc được; có hội thoại, SĐT, mã ad | Chưa chắc đây là "CRM" đội đang dùng |
| B. Fasterchat | Đúng công cụ nếu tele và trực page làm việc trên đó | Chưa biết có API hay xuất file không |
| C. Phần mềm quản lý phòng khám khác | Có thể có sẵn lượt khám, bill | Chưa biết tên, chưa biết khả năng nối |
| D. Không nối: nhập tay hoặc nạp file | Làm được ngay, không phụ thuộc ai | Trực page nhập tay, dễ sót và trùng |

**Đề xuất:** làm một "cổng nhận dữ liệu" chung; bản đầu lấy từ Pancake (A) theo một chiều, kèm nạp file CSV và nhập tay (D) làm dự phòng.

**Nếu chủ chọn khác:**

| Chủ chọn | Phần phải đổi |
|---|---|
| Fasterchat hoặc phần mềm khác | Mục 7 (dữ liệu lấy về, khoá ghép, tần suất); màn M16; thêm bước kiểm API trước khi hứa tiến độ |
| Chỉ file Sheet hoặc nhập tay | Bỏ đồng bộ tự động; M4 thành màn nhập và nạp file chính; M16 chỉ còn danh sách lỗi nạp; thiếu nguồn ad nếu không ai nhập |
| Phần mềm phòng khám đã có hồ sơ, ảnh | App không nên lưu bản hồ sơ thứ hai; M5, M11, M12 phải bàn lại |

### Câu 2. Ai được xem ảnh trước sau?

**Trạng thái: giả định, chờ chủ xác nhận.**

| Phương án | Ai xem ảnh | Nhận xét |
|---|---|---|
| A. Hẹp nhất | Bác sĩ phụ trách ca (và chủ) | Ít lộ nhất; CSKH chỉ thấy đã có ảnh hay chưa |
| B. Thêm CSKH | A cộng CSKH được giao đúng khách đó | CSKH tư vấn tái khám tốt hơn; thêm người thấy ảnh vùng kín |
| C. Thêm tele | B cộng tele phụ trách khách đó | Rủi ro cao nhất: 40 tài khoản, nhiều điện thoại cá nhân |

**Đề xuất:** phương án A. CSKH và tele chỉ thấy dòng "đã có ảnh trước, ảnh sau, mốc ngày". Leader và kế toán không xem ảnh. Trường hợp cần ngoại lệ: chủ cấp quyền cho đúng một khách, có hạn giờ, có ghi nhật ký.

**Nếu chủ chọn khác:**

| Chủ chọn | Phần phải đổi |
|---|---|
| B | Bảng quyền (cột CSKH, dòng ảnh); M5, M8, M12 cho CSKH mở ảnh khách được giao; câu chữ phiếu đồng ý phải nêu CSKH được xem |
| C | Như B, thêm tele; M5 hiện ảnh cho tele phụ trách; khi chuyển khách sang tele khác phải cắt quyền cũ ngay; nên bắt buộc xác thực hai bước cho tele |
| Chủ cũng không xem | Bỏ quyền ảnh của vai chủ; cấp ngoại lệ do bác sĩ trưởng làm |

### Câu 3. Ai chụp ảnh?

**Trạng thái: giả định, chờ chủ xác nhận.**

| Phương án | Cách làm | Nhận xét |
|---|---|---|
| A. Bác sĩ hoặc điều dưỡng phụ trách | Chụp ngay trong app | Ảnh đi thẳng vào hồ sơ; người y tế chụp vùng kín là phù hợp nhất |
| B. Một kỹ thuật viên được chỉ định | Chụp trong app cho mọi ca | Ít người cầm ảnh; nghẽn khi người đó nghỉ |
| C. Chụp bằng điện thoại cá nhân rồi tải lên | Chọn từ thư viện ảnh | Không khuyến nghị: ảnh còn nằm trong máy và có thể tự đồng bộ lên đám mây cá nhân |

**Đề xuất:** phương án A, có một người dự phòng, chụp bằng máy của phòng khám, không cho chọn ảnh từ thư viện.

Giới hạn cần biết: app web không bảo đảm tuyệt đối ảnh không lưu lại trên máy (cần xác minh khi thử). Nếu cần chặn chặt thì phải làm app cài đặt.

**Nếu chủ chọn khác:**

| Chủ chọn | Phần phải đổi |
|---|---|
| B | Thêm vai "người chụp": chỉ chụp và thấy tên, mã khách của ca trong ngày; M11 đổi người dùng |
| C | M11 thêm tải từ thư viện; thêm cam kết xoá ảnh và kiểm tra định kỳ; rủi ro ở mục 9 tăng rõ |
| CSKH hoặc tele chụp | Phải mở quyền ảnh cho vai đó (liên quan câu 2); phiếu đồng ý phải nêu rõ |

## 3. Vai trò

| Vai | Làm gì trong app |
|---|---|
| Chủ | Xem toàn phòng, quản tài khoản và quyền, đặt KPI, sửa bảng mã dịch vụ |
| Trưởng phòng | Điền dữ liệu nhân sự, đổi trạng thái Đang làm hoặc Nghỉ; không sửa cấu trúc, không chia sẻ (`memory/facts/truong-phong-chi-duoc-dien-du-lieu.md`) |
| Leader | Xem và đôn đốc team mình; hiện có 3 team: Dung, Thơm, Nhung (`memory/facts/team-moi-leader-le-hong-nhung.md`) |
| Tele | Thêm khách, chăm sóc, đặt lịch, xem KPI của mình |
| CSKH | Nhắc tái khám, ghi phản hồi, đối chiếu bill |
| Kế toán | Nhập tiền, duyệt yêu cầu xem SĐT và tiền của CSKH, tính thưởng KPI |
| Trực page | Nhận số, chia số cho tele |
| Lễ tân | Xem lịch khách đến, đánh dấu đã đến (giả định) |
| Bác sĩ, người chụp | Xem ca mình phụ trách, chụp ảnh, ghi tái khám (giả định) |

## 4. Hành trình một khách

| Bước | Nội dung | Ai ghi |
|---|---|---|
| 1. Nhận số | SĐT, nguồn (page, bài, video, ad), thời điểm | Đồng bộ CRM hoặc trực page |
| 2. Chăm sóc | Cuộc gọi, ghi chú, lịch hẹn, lý do chưa đến | Tele |
| 3. Đến khám | Ngày đến, bill khám, xét nghiệm, bác sĩ phụ trách | Lễ tân, kế toán |
| 4. Làm dịch vụ | Dịch vụ, bill, phiếu đồng ý, ảnh trước | Kế toán, bác sĩ |
| 5. Tái khám | Ảnh sau theo mốc, tình trạng hồi phục | Bác sĩ |
| 6. Chăm sau | Nhắc lịch, đánh giá, giới thiệu người quen | CSKH |

**Trạng thái:** mới nhận, đang chăm, đã hẹn, không đến, đến nhưng fail, đã chốt, đang điều trị, hoàn tất. Không xoá khách; chỉ đổi trạng thái. Đổi lịch thì giữ lịch sử, chỉ tính ngày đến thật (`bao-cao/checking-ads-telesale/ban-giao.md`).

## 5. Màn hình

| Mã | Màn hình | Người dùng | Dữ liệu hiển thị | Thao tác chính |
|---|---|---|---|---|
| M1 | Đăng nhập | Mọi vai | Tài khoản, vai, team | Đăng nhập, xác thực hai bước, đổi mật khẩu, đăng xuất từ xa |
| M2 | Việc hôm nay | Tele, CSKH, leader | Khách cần gọi, lịch hẹn hôm nay, số mới chưa chăm, quá hạn | Mở hồ sơ, đánh dấu đã gọi, hẹn lại |
| M3 | Danh sách khách | Mọi vai trừ người chỉ chụp | Mã, tên, dịch vụ, trạng thái, tele, ngày hẹn; SĐT che theo quyền | Tìm, lọc, mở hồ sơ |
| M4 | Nhận số và chia số | Trực page, leader (xem team), chủ | Số mới, nguồn ad, giờ nhận, tele được chia, cảnh báo trùng | Thêm khách, chia hoặc chuyển số, gộp trùng |
| M5 | Hồ sơ và hành trình khách | Theo quyền từng khối | Thông tin, dòng thời gian 6 bước, ghi chú, lịch, trạng thái ảnh; khối tiền và khối ảnh tách riêng | Thêm ghi chú, đổi trạng thái, đặt lịch |
| M6 | Lịch khách đến | Lễ tân, tele, leader, chủ | Theo ngày và giờ (khung 30 phút, 8h đến 18h), mã, tên, dịch vụ, tele | Đặt, dời, đánh dấu đã đến hoặc không đến |
| M7 | Nhập tiền | Kế toán | Khách đến theo ngày, mã khách, bill khám, XN và GĐVC, dịch vụ, cọc, tiền xe | Nhập, sửa có lưu lịch sử |
| M8 | Tái khám và chăm sau | CSKH, bác sĩ | Khách đến mốc tái khám, tên gọi dịch vụ dạng mã, trạng thái ảnh | Gọi nhắc, ghi phản hồi, ghi giới thiệu |
| M9 | Yêu cầu và duyệt xem | CSKH (xin), kế toán (duyệt), chủ (xem lịch sử, duyệt khi cần) | Ai xin, khách nào, xin SĐT hay tiền, lúc nào, kết quả | Xin, duyệt, từ chối; hiện 30 phút rồi tự che |
| M10 | Đối chiếu bill | CSKH, kế toán, chủ | CSKH nhập số khách xác nhận đã trả, không thấy số gốc; app trả Khớp hoặc Lệch | Nhập một lần; lệch thì báo kế toán và chủ |
| M11 | Chụp ảnh và phiếu đồng ý | Bác sĩ, người chụp | Ca trong ngày, trạng thái đồng ý, mốc ảnh | Ghi đồng ý, chụp trước hoặc sau; không có đồng ý thì không mở máy ảnh |
| M12 | Xem ảnh | Chỉ người được quyền (câu 2) | Ảnh theo mốc, có chữ mờ tên người xem và giờ | Xem, so sánh trước sau; không tải, không chia sẻ |
| M13 | KPI và thưởng của tôi | Tele | Số nhận, đến, tỉ lệ, doanh số, thưởng bill, thưởng KPI đã chốt | Chọn tháng, xem khách tạo ra số |
| M14 | Team | Leader, chủ | Số của từng tele trong team, khách quá hạn chăm | Chọn tháng, chuyển khách trong team |
| M15 | Toàn phòng và đặt KPI | Chủ | Doanh thu, KPI, SĐT page, tỉ lệ đến, đầu bill, chi phí ads | Chọn tháng, đặt KPI theo tháng |
| M16 | Đồng bộ và lỗi ghép | Trực page, chủ | Lần đồng bộ gần nhất, số bản ghi, khách trùng, tiền chưa ghép được | Ghép tay, bỏ qua có lý do, chạy lại |
| M17 | Nhân sự và quyền | Chủ, trưởng phòng | Tên, vai, team, dịch vụ chính, trạng thái | Thêm người (tự có chỗ làm việc), đổi Nghỉ (cắt quyền ngay) |
| M18 | Danh mục dịch vụ và mã | Chủ sửa, CSKH tra | Mã, tên dịch vụ | Thêm, sửa, tra cứu (dán cả chuỗi mã) |
| M19 | Nhật ký truy cập | Chủ | Ai xem SĐT, tiền, ảnh, hồ sơ nào, lúc nào | Lọc, xem; không ai sửa hay xoá |

## 6. Phân quyền

Ký hiệu: **Xem**, **Sửa** (gồm thêm), **Không**. Không vai nào được xoá hẳn khách, tiền hay nhật ký.

Chỉ những điểm liệt kê ở "Phần đã chốt và nguồn" (dưới bảng) là chủ đã quyết hoặc đang áp dụng. Các ô còn lại là đề xuất chờ chủ duyệt. Dấu (*) đánh dấu chỗ brain chưa có cơ sở nào: **giả định, chờ chủ xác nhận**.

| Quyền | Chủ | Leader | Tele | CSKH | Kế toán | Trưởng phòng | Trực page | Lễ tân (*) | Bác sĩ (*) |
|---|---|---|---|---|---|---|---|---|---|
| Phạm vi khách | Tất cả | Team mình | Khách của mình | Khách được giao | Khách có giao dịch | Không | Số mới và chia số | Lịch hẹn | Ca phụ trách |
| Hồ sơ, chăm sóc | Sửa | Xem (sửa phần chuyển khách *) | Sửa | Sửa phần chăm sau | Xem | Không | Sửa lúc nhận số (*) | Xem lịch | Sửa phần khám |
| Xem SĐT | Xem | Xem, team mình (*) | Xem, khách mình | Che; xin duyệt, hiện 30 phút | Che (*) | SĐT nhân sự | Xem số mới (*) | Che (*) | Không (*) |
| Xem tiền khách | Xem | Xem, team mình | Xem, khách mình (*) | Không; xin duyệt, hiện 30 phút | Xem | Không | Không (*) | Không (*) | Không (*) |
| Sửa tiền | Sửa (*) | Không (*) | Không | Không | Sửa | Không | Không | Không | Không |
| Xem ảnh trước sau (*) | Xem | Không | Không | Không | Không | Không | Không | Không | Xem, ca mình |
| Chụp, thêm ảnh (*) | Không | Không | Không | Không | Không | Không | Không | Không | Sửa |
| KPI, thưởng | Sửa KPI, xem hết | Xem team | Xem của mình | Không (*) | Sửa thưởng KPI | Không | Không (*) | Không | Không |
| Quản tài khoản | Sửa | Không | Không | Không | Không | Điền dữ liệu nhân sự | Không | Không | Không |
| Nhật ký truy cập | Xem | Không | Không | Không | Không | Không | Không | Không | Không |

**Phần đã chốt và nguồn**

- Leader chỉ xem số và khách của team mình, chặn ở tầng dữ liệu (`memory/facts/leader-chi-xem-so-team-minh.md`).
- Tele được thêm và sửa phần của mình, không được xoá dòng, không gõ vào phần tính tự động (`memory/facts/tele-them-sua-khong-xoa-dong-team.md`, `memory/facts/tele-chen-dong-khoa-cot-cong-thuc-thang-12.md`).
- Tele không sửa tiền; mỗi tele chỉ thấy phần của mình (`bao-cao/checking-ads-telesale/ban-giao.md`).
- CSKH không tự thấy SĐT và tiền; duyệt xong hiện 30 phút (`memory/facts/cskh-xem-tien-qua-duyet-30-phut.md`).
- Người duyệt: chỉ kế toán; chủ không cần duyệt (`memory/conversations/2026-12-02.md` lúc 12:08; ghi nhớ `cskh-cot-duyet-rieng-tung-nguoi.md` là bản trước đó, đã cũ). App để chủ vẫn duyệt được khi cần.
- Chỉ chủ sửa bảng mã dịch vụ, CSKH chỉ tra (`memory/facts/bang-ma-dich-vu-quyen-va-khoa.md`).

**Chỗ cần chủ để ý**

- Tài liệu bàn giao ghi tele "không thấy, không sửa tiền", nhưng file tele hiện nay có phần doanh số và thưởng bill. Đề xuất: tele **xem** bill và thưởng của khách mình, không sửa.
- Việc xem tên dịch vụ có phải xin duyệt như tiền hay không: chủ chưa chốt. Đề xuất: CSKH thấy mã dịch vụ, tra tên trong M18.
- Ai được sửa danh sách tele chưa chốt, và danh sách từng bị sửa tự ý (`memory/facts/danh-sach-tele-cot-tele-bi-sua-tu-y.md`). Đề xuất: trong app, danh sách tele lấy từ tài khoản ở M17, không gõ tay.

## 7. Nối CRM

Toàn bộ mục này dựa trên giả định ở câu 1.

### 7.1. Dữ liệu lấy về

| Dữ liệu | Dùng để | Ghi chú |
|---|---|---|
| Mã hội thoại, mã khách bên CRM | Khoá ghép, mở lại hội thoại | |
| SĐT phát hiện trong hội thoại hoặc đơn | Tạo khách mới, đếm SĐT | |
| Page, mã ad, mã bài | Nguồn khách, ghép chi phí ads | Không phải hội thoại nào cũng có mã ad |
| Thời điểm nhận | Đếm theo ngày và tháng | POS trả giờ UTC, phải đổi sang giờ Việt Nam |
| Thẻ hội thoại, người được gán | Gợi ý trạng thái | Hiện người được gán là trực page, không phải tele |

Không lấy: nội dung chat, ảnh khách gửi trong inbox (giả định; cần thì mở hội thoại bên CRM). Không lấy tiền từ POS: tiền trong app do kế toán nhập, đúng luồng đang dùng (`bao-cao/checking-ads-telesale/ban-giao.md`).

### 7.2. Chiều đồng bộ

- Bản đầu: **một chiều, CRM sang app**. App không ghi ngược, nên không làm hỏng dữ liệu đang chạy.
- Tần suất đề xuất: 5 đến 15 phút một lần, cộng nút chạy tay (cần xác minh giới hạn gọi API).
- Mỗi bản ghi nhận một lần: chạy lại không tạo trùng. Trường đã được người sửa trong app thì đồng bộ không ghi đè.
- CRM lỗi thì app vẫn dùng được: nhập tay, sau đó ghép.
- Việc chia số cho tele được ghi **trong app** (M4). CRM và POS hiện không cho biết số nào của tele nào (`memory/conversations/2026-12-10.md`).

### 7.3. Khoá ghép khách

1. Mỗi khách có **mã nội bộ** của app, không đổi. Mọi lịch, tiền, ảnh gắn vào mã này.
2. Ghép bản ghi CRM: theo mã khách hoặc mã hội thoại bên CRM; chưa có thì theo SĐT đã chuẩn hoá.
3. Ghép tiền và dữ liệu cũ: theo Mã KH đã chuẩn hoá (viết hoa, bỏ khoảng trắng, bỏ chữ "KH", bỏ số 0 ở đầu), cộng team và ngày như cách đang dùng (`bao-cao/checking-ads-telesale/ban-giao.md`).
4. **Không bao giờ ghép chỉ theo tên.**
5. Vào hàng chờ ghép tay (M16): một SĐT nhiều người (người nhà dùng chung), một Mã KH hai SĐT, hai tele cùng nhận một khách, không có SĐT.

### 7.4. Phần chưa xác minh được về CRM

- CRM đội đang dùng tên gì; "CRM" trong số liệu 8/12 có phải Pancake không.
- Fasterchat là gì, có API hay xuất file không.
- Có API cho phần mềm khác hay không, giới hạn gọi, chi phí gói có API.
- Vì sao CRM báo 71 số còn POS 53 trong cùng ngày.
- CRM có hồ sơ khám, lịch hẹn hay ảnh sẵn không.
- SĐT lấy qua API có đầy đủ không; tỉ lệ hội thoại có mã ad.
- Tiền trên đơn POS nằm ở trường nào (từng chốt ở phí vận chuyển, số liệu gần đây cho thấy khác). Không ảnh hưởng nếu tiền do kế toán nhập.

## 8. Quy tắc tính mang sang app

- Doanh thu không tính cọc (`memory/facts/bo-coc-khoi-doanh-so.md`); doanh thu toàn phòng gồm cả chéo, lạnh và khoản chưa gán (`memory/facts/doanh-thu-tong-gom-ca-cheo-lanh.md`).
- Khách đến: mỗi khách một lần trong tháng, cọc online mà chưa đến thì không đếm (`memory/facts/dem-khach-den-bo-coc-onl-moi-khach-mot-lan.md`); KPI toàn công ty lấy số khách đến tele nhập (`memory/facts/khach-den-kpi-toan-cong-ty-lay-so-tele-nhap.md`).
- Tỉ lệ chuyển đổi toàn phòng: khách đến chia SĐT của page từ CRM (`memory/facts/sdt-va-so-tong-lay-tu-page-crm.md`), chỉ tính SĐT nhận trong tháng (`memory/facts/chuyen-doi-chi-tinh-sdt-trong-thang.md`). Theo từng tele thì dùng số chia trong app.
- Khách chung hai tele: chia đôi doanh thu, XN, khách đến và fail (`bao-cao/checking-ads-telesale/ban-giao.md`).
- Thưởng bill theo tổng bill cộng dồn của từng mã khách trong tháng (`memory/facts/thuong-bill-cong-don-theo-ma-khach.md`); thưởng KPI kế toán tính tay.
- Chi phí ads trong báo cáo bằng số Meta nhân 1,25 (`memory/facts/chi-phi-qc-bang-tong-nhan-1-25.md`).
- KPI, bậc thưởng lưu theo từng tháng; mọi báo cáo có ô chọn tháng riêng (`memory/facts/bao-cao-chon-thang-rieng-khong-theo-ke-toan.md`).

Khi chạy song song, số của app phải khớp Sheets theo các quy tắc này trước khi bỏ Sheets.

## 9. Bảo vệ ảnh và dữ liệu khách nhạy cảm

Theo ghi nhớ `memory/facts/app-telesale-dữ-liệu-nhạy-cảm-và-luật-13-2023.md`: ảnh trước sau Trĩ và Cô bé là ảnh vùng kín kèm dữ liệu sức khoẻ, thuộc diện Nghị định 13/2023; phải có đồng ý của khách và bảo vệ tương xứng; khoá từng ảnh theo người và ghi ai đã mở. Các biện pháp dưới đây là đề xuất thiết kế.

**Đồng ý của khách**

- Phiếu riêng cho việc chụp và lưu ảnh, không gộp vào phiếu dịch vụ: mục đích, ai được xem, lưu bao lâu, cách rút lại.
- Không có đồng ý thì app không cho chụp. Khách từ chối vẫn được làm dịch vụ bình thường.
- Khách rút đồng ý: khoá ảnh ngay, xử lý xoá theo quy trình.
- Không dùng ảnh cho quảng cáo, đào tạo hay gửi ra ngoài nếu không có đồng ý riêng.

**Lưu và xem ảnh**

- Kho riêng tư, không có link công khai; mỗi lần xem cấp link ngắn hạn, quyền kiểm ở máy chủ cho từng ảnh.
- Mã hoá khi truyền và khi lưu; tên tệp không chứa tên hay SĐT khách.
- Chữ mờ tên người xem và giờ; không nút tải, chia sẻ, in. App không chặn được việc chụp lại màn hình, cần cam kết bằng văn bản.
- Ghi nhật ký cả lượt xem; cảnh báo chủ khi một tài khoản mở nhiều hồ sơ bất thường.
- Không đặt ảnh trên Sheets hay Drive, không gửi ảnh qua Zalo hay Telegram.

**SĐT, tiền, tên dịch vụ**

- Che SĐT theo mặc định; dịch vụ hiện dạng mã cho CSKH.
- Không xuất Excel, không tải danh sách khách.

**Tài khoản và vận hành**

- Mỗi người một tài khoản, không dùng chung; xác thực hai bước cho chủ, kế toán, bác sĩ.
- Chuyển trạng thái Nghỉ là mất quyền và đăng xuất ngay trong ngày; ký cam kết bảo mật.
- Sao lưu hằng ngày có mã hoá, thử phục hồi định kỳ (kiểm riêng việc sao lưu có gồm kho ảnh không, cần xác minh).
- Bản thử dùng dữ liệu giả.
- Hồ sơ CSKH cũ có dữ liệu nhạy cảm (`memory/facts/ho-so-cskh-2025-du-lieu-nhay-cam.md`): tách quyền file gốc trước khi chuyển vào app.

**Cần người am hiểu pháp lý xác minh trước khi lưu ảnh thật**

- Văn bản đang hiệu lực về dữ liệu cá nhân (có thể đã có luật mới sau Nghị định 13/2023).
- Hồ sơ đánh giá tác động, thủ tục phải nộp.
- Máy chủ đặt ở nước ngoài (như Supabase) có phải làm thủ tục chuyển dữ liệu ra nước ngoài không.
- Thời hạn lưu ảnh và hồ sơ; quy định riêng về hồ sơ y tế.

## 10. Thông báo

- Thông báo trên web ổn ở Android, kém ổn định ở iPhone (`memory/facts/app-notification-web-kém-app-cài-tốt.md`).
- Đề xuất (giả định): app web, thông báo qua Zalo hoặc Telegram; app cài từ kho ứng dụng tính sau.
- Tin nhắn chỉ ghi loại việc và link, ví dụ "Bạn có 1 yêu cầu chờ duyệt". Không ghi tên, SĐT, tiền, dịch vụ, ảnh.

## 11. Chi phí và lộ trình

**Chi phí máy chủ (ước tính cũ, cần kiểm lại giá và dung lượng)**

- Supabase gói Pro: khoảng 650 nghìn mỗi tháng. VPS tự dựng: khoảng 200 đến 300 nghìn mỗi tháng, phải tự lo bảo mật và sao lưu (`memory/facts/cost-máy-chủ-app-telesale-40-tài-khoản.md`).
- Ảnh tăng khoảng 70 GB mỗi năm nên phí lưu trữ sẽ tăng dần; chưa tính.

**Lộ trình (mục tiêu, không phải cam kết)** (`memory/facts/timeline-dev-app-telesale-4-6-tuần-code-2-3-tháng-tổng.md`)

| Giai đoạn | Nội dung | Thời lượng |
|---|---|---|
| 0 | Chủ trả lời 3 câu, duyệt thiết kế | 2 đến 3 ngày |
| 1 | Hồ sơ khách, hành trình, lịch, phân quyền | 1,5 đến 2 tuần |
| 2 | Ảnh trước sau, phiếu đồng ý, nhật ký | khoảng 1 tuần |
| 3 | KPI và thưởng | 1,5 đến 2 tuần |
| Thử | Team Thơm chạy song song với Sheets | 1 tháng |

Mốc mục tiêu: team Thơm bắt đầu 01/01/2027, cả phòng tháng 2 đến 3/2027. Mốc 01/01 sát; nếu 3 câu hoặc quyền CRM chậm thì mốc lùi theo.

**Đề xuất an toàn:** giai đoạn 2 (ảnh thật) chỉ bật sau khi phần pháp lý ở mục 9 đã kiểm và phân quyền đã thử bằng dữ liệu giả.

**Điều kiện trước khi cho cả phòng dùng:** thử từng vai không xem được phần ngoài quyền; số app khớp Sheets trọn một tháng; phục hồi được từ bản sao lưu; có cách quay lại Sheets.

## 12. Việc chờ chủ

**Ba câu cần xác nhận** (trả lời "theo đề xuất" là đủ)

1. CRM: nối Pancake trước, có nạp file và nhập tay dự phòng. Nếu đội dùng phần mềm khác, cho biết tên.
2. Ảnh: chỉ bác sĩ phụ trách và chủ được xem.
3. Chụp: bác sĩ hoặc điều dưỡng phụ trách chụp ngay trong app, bằng máy của phòng khám.

**Câu nên chốt khi duyệt**

- Bản đầu chỉ cho tele, hay có luôn màn leader, kế toán, CSKH?
- Chuyển dữ liệu cũ từ các file, hay bắt đầu mới từ 01/2027?
- Lễ tân và bác sĩ có được cấp tài khoản không?
- Các ô có dấu (*) trong bảng quyền.

**Khi bắt đầu nối thật:** cấp tài khoản hoặc quyền API của CRM (chỉ đọc là đủ cho bản đầu). Không gửi mật khẩu hay khoá qua chat.
