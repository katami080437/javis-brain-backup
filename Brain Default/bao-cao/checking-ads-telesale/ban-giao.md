---
type: own-note
created: 2026-11-11
updated: 2026-11-11
tags: [dainam, telesale, ke-toan, google-sheets]
---

# Bàn giao: hệ thống Checking Ads Telesale + báo cáo kế toán (Dainam)

Bản bàn giao user dán vào chat 2026-11-11. Vận hành đúng theo đây, không tự đổi thiết kế khi chưa hỏi.

## 1. Mục tiêu
- Kế toán nhập tiền khách -> tiền tự chảy về bảng 2 team -> 14 file tele -> file TỔNG, gần realtime.
- Tele chỉ khai khách + trạng thái, không thấy/sửa tiền. Mỗi tele chỉ thấy file mình; quản lý xem báo cáo riêng (view-only); TỔNG không chia sẻ.
- Kế toán có báo cáo riêng: doanh số từng tele, KPI, tổng đạt, khách đến, FAIL, chuyển đổi, XN+GĐVC.

## 2. File (Drive folder "Checking Ads Telesale", id 1vCfndGidV_3k4QVDe_grgyOEgFxjR2Nm)
- KẾ TOÁN: 1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y (tài khoản ketoan1.benhviendainam@gmail.com)
- TEAM DUNG: 14lA5Xj7OOLlQ1SuZrYtbJb_EqWu_wYPz0G3-EYubvcc, tab "Tháng 11" (sheetId 216478869)
- TEAM THƠM: 1fTAp5995SrJLHLSw3MMXH7UJCj50H2dFx2cBXb41yYg, tab "Tháng 11" (sheetId 1540604715)
- TỔNG (KHÔNG chia sẻ): 1rMJzvbXJKS4t8L5Wwahn8Uc7Jt68KCMksprvJexlNRU
- Báo cáo quản lý Thơm / Dung / bản gốc: 1byVyrl7f_sEepD3BWnlOQ0pzHZjipvMRyJ2XffFHFMc / 1vMONVGC7rD2ix8NdR1tYHtqEmmRglsr_Zfssoi0RElE / 1P87khutTj6jNXEbq9007u1CXrW4tUfPCjGkQMfyL-Qs (tab Bao_cao, KPI_thang, Gia_thang, Bill_tinh_tuoi)
- 14 file tele: ID ở TỔNG!DS_tele cột C

Tab KẾ TOÁN: Mo_bang_team, Nhap_tien (kế toán NHẬP TIỀN), Nhap_doanh_thu (chỉ xem), Tong_hop (gộp 2 team), Chua_co_doanh_thu, Lich_ngay, Tien_xe, Bao_cao_KT, DS_theo_ngay, SDT_nguon (IMPORTRANGE SĐT từ TỔNG), G_dung/G_thom (ẩn).

14 tele: Dung: Hoàng Thị Thuỳ Dung, Trần Hồng Nhung, Nguyễn Thị Thanh Hải, Đỗ Khánh Linh, Bùi Thị Hải, Hoàng Thu Thương (Cô bé) -> cô bé; Nguyễn Thị Lê -> trĩ. Thơm: Đào Thị Thơm, Đoàn Thị Tâm, Hoàng Thị Hậu, Nguyễn Thị Huệ, Hoàng Thu Thương (Trĩ) -> trĩ; Hoàng Thị Ngọc Anh, Nguyễn Vân Anh -> cô bé. Team khác dịch vụ; Thu Thương có 2 file.

## 3. Luồng dữ liệu
1. Bảng team tab "Tháng 11": B Ngày hẹn, C Giờ, D Mã KH, F Tên, G Dịch vụ, I Tỉnh, J Tuổi, L Trạng thái (có KHÔNG ĐẾN), M TELE. Có dòng ngăn ngày.
2. Nhap_tien: nhập theo mã + ngày hẹn (không theo số dòng). Từ dòng 73: dropdown J "Chọn khách" (từ Chua_co_doanh_thu) -> A,B,C tự điền; nhập D Cọc, E Doanh thu, F XN+GĐVC. G tên, H kiểm tra (✓/⚠), I khoá: công thức, không sửa.
3. Nhap_doanh_thu: A:E sinh từ Tong_hop (bỏ KHÔNG ĐẾN); F:H tra tiền; K khoá; L "Đã nhập tiền?". Chỉ xem.
4. Bảng team N:P (Cọc/DT/XN) tra tiền theo mã + ngày, công thức từng dòng.
5. 14 file tele + TỔNG lấy realtime.
6. Khoá: Team|mã chuẩn hoá|ngày chuẩn hoá. Mã: UPPER, bỏ khoảng trắng, bỏ "KH", bỏ số 0 đầu. Ngày d/m không số 0 đầu.

## 4. Quy tắc đã chốt
- Không trạng thái = không đến. Khách đến = có trạng thái trừ KHÔNG ĐẾN. Đến được mà không có doanh thu.
- Tele không xoá dòng; dùng KHÔNG ĐẾN. Đã khoá xoá dòng.
- Khách đúng team; đổi lịch chỉ tính ngày thực đến.
- Cùng mã + cùng ngày không được trùng (validation cột D 2 bảng team, kiểm cả team kia qua tab ẩn `Chung`). Cùng mã khác ngày được.
- KPI theo 1 dịch vụ chính; dịch vụ còn lại = chéo/lạnh, không tính KPI.
- Doanh số = Tổng bill (DT + XN+GĐVC). TỪ 2026-11-12 KHÔNG cộng Cọc: cọc chỉ ghi để theo dõi (Bao_cao_KT D/J, DS_theo_ngay C và B24:C53, KH_chi_tiet H/J ở file cá nhân đã bỏ cọc).
- Giờ hẹn dropdown 30 phút 8h-18h. "Hải" trong bảng team = Thanh Hải.
- Chi phí QC trong bảng = chi Meta thực x 125%.
- Thưởng bill ở file tele (Nhap!L, DT_cheo_lanh!F): TỪ 2026-11-13 tra bậc Quy_tac_thuong theo TỔNG bill từng khách = bill dịch vụ + bill khám/XN (trước đây chỉ bill dịch vụ). Khách chung "+" tra theo bill đã chia 0,5.
- Không chia sẻ TỔNG; file quản lý view-only, khoá copy/tải.

## 5. Bao_cao_KT (KẾ TOÁN)
Hàng 5-18 từng tele; 19 tổng Dung, 20 tổng Thơm, 21 cả 2 team, 22 "DS chưa gán được tele".
Cột: A Tele, B Team, C KPI (số chép từ TỔNG!KPI_thang), D DS đạt, E % KPI, F SĐT nhận, G Khách đến, H FAIL, I Chuyển đổi, J DS chéo/lạnh, K XN+GĐVC. Ẩn: L mẫu tên wildcard, M dịch vụ KPI, N team lọc (`?*`, riêng Thu Thương "Dung"/"Thơm"), O tên trong TỔNG.
- Khớp tele theo TÊN. Mẫu: `*Dung*`, `*Hồng Nhung*`, `Nguyễn Thị Thanh Hải*`, `*Khánh Linh*`, `Bùi Thị Hải*`, `*Thu Thương*`, `*Thị Lê*`, `*Thị Thơm*`, `*Thị Tâm*`, `*Thị Hậu*`, `*Thị Huệ*`, `*Ngọc Anh*`, `*Vân Anh*`.
- D = SUMIFS(Tong_hop!L; A;team; G;mẫu; F;dv KPI) + SUMIFS(Tong_hop!I; ...). J = như D với dịch vụ "<>"&dv KPI.
- G = COUNTIFS(...; H;"?*"; H;"<>KHÔNG ĐẾN"). H = COUNTIFS(...; H;"KHÁCH FAIL").
- F từ TỔNG!Bao_cao A19:C34 qua SDT_nguon (Allow access 1 lần). I = G/F, chỉ khách dv KPI. Mục tiêu: trĩ 17%, cô bé 18%.
- K = SUMIFS(Tong_hop!K; A;team; G;mẫu) mọi dịch vụ.
- Hàng 22 = tổng L - DS đạt - DS chéo, phải ~0.

Tong_hop: A Team, B Ngày (số), C Giờ, D Mã, E Tên, F Dịch vụ ("Trĩ"/"Tân trang"), G TELE, H Trạng thái, I Cọc, J DT, K XN+GĐVC, L Tổng bill.

DS_theo_ngay: B3 chọn ngày (=TODAY()). Bảng 1 từng tele trong ngày. Bảng 2 hàng 24-53 theo ngày tháng: Dung, Thơm, tổng ngày, luỹ kế. Không có chuyển đổi theo ngày.

## 6. File TỔNG
- Bao_cao: (1) giá/SĐT theo dịch vụ, KPI trừ dần (SĐT, khách đến, DT, CPQC trần 35% DS); (2) từng tele; (3) toàn phòng. Đánh giá theo KPI luỹ kế đến hôm nay.
- KPI_thang (giá số trĩ 800k, cô bé 1,6tr; tổng KPI 6,171 tỷ), Gia_thang, Chi_phi_Tri/Chi_phi_Co_be, Page_tu_truc (SĐT trực page từ CRM), KH_tong, Tuoi_goc, Bieu_do_Tri/Bieu_do_Co_be, Cai_dat, DS_tele.
- Bill TB theo tỉnh: QUERY group by + SORT/FILTER, tối thiểu 2 khách/tỉnh; KH_tong!K là text -> VALUE(SUBSTITUTE(..;".";"")).

## 7. Lịch tự động
- "Tra soát bảng kế toán tele hằng ngày" 22:41: đọc Nhap_doanh_thu!L1, Nhap_tien!H3:H1002, liệt kê ⚠; chỉ sửa lỗi định dạng ngày/khoảng trắng hiển nhiên; kiểm công thức N:P 2 bảng team; liệt kê dòng trống; đếm khách quá ngày chưa trạng thái. Không xoá dòng có mã, không ghi ô công thức, không chia sẻ, không gửi email.
- Task 8h điền doanh thu tele đã tắt.

## 8. Lưu ý kỹ thuật Sheets
- Locale vi_VN: `;`, cột mảng `\`. update_values hiểu "7/11" là ngày -> định dạng TEXT trước hoặc ghi công thức.
- SUMIFS/COUNTIF tiêu chí mảng trong LET/ARRAYFORMULA không tin cậy -> công thức từng dòng + copyPaste PASTE_FORMULA. QUERY having/order by với nguồn mảng lỗi -> group by + SORT/FILTER.
- `"*"` đơn lẻ không khớp, dùng `"?*"`.
- IMPORTRANGE Allow tại ô (tab không ẩn). ARRAYFORMULA bị chặn nếu dưới có dữ liệu. Validation không bắt paste/API.

## 9. Việc mở
1. Dòng 25240 (Nguyễn Hiền Lương 4, 2/11, Thơm) trống TELE. Kiểm 11/11 23:07: hàng 22 = 0, có vẻ đã được gán (cần xác nhận người gán).
2. ĐÃ CHỐT 12/11/2026: thưởng do kế toán tự tính (DS KPI và DS chéo nhân cùng %, % theo bậc % KPI đạt). Javis chỉ cần điền đúng doanh thu, không làm cột thưởng. (Riêng thưởng bill theo bậc ở file tele vẫn tự tính, từ 13/11 dùng tổng bill DV + khám/XN.)
3. Chia sẻ báo cáo quản lý khi có email; ẩn tab Nguon.
4. Tele điền cột Tuổi; user Allow Tuoi_goc ở TỔNG.
5. KPI trong Bao_cao_KT là số chép tay.
6. Kế toán kiểm lại: KH25318 (120,8M + 5M), Thơm 23982 (44,1M + 5M), Dung KH24807 (28M); khách chưa có tiền: 12857, KH8838, KH27560, 27039, 28146, KH10520, 28414, Kh 25115.
7. Chưa thử gõ mã trùng để test validation.

## 10. Cách làm việc
- Báo cáo ngắn, bố cục hẹp, không bảng nhiều cột. Tự đọc lại ô sau khi sửa.
- Không xoá dòng khi yêu cầu mơ hồ. Không chia sẻ TỔNG; user tự Allow/chia sẻ.
- Thử 1 mẫu, được duyệt mới nhân rộng.
- Ưu tiên SĐT hơn inbox; ghi tên TKQC cạnh Ad ID, page cạnh Post ID.

## [2026-11-12] Khách chung 2 tele (dấu "+" ở cột TELE)
- Quy tắc: chia đôi doanh số (Tổng bill L, không cọc), XN, khách đến 0,5, khách FAIL 0,5 cho mỗi tele có tên trong dòng.
- Bao_cao_KT D/G/H/J/K hàng 5-18: dòng thường thêm điều kiện G "<>*+*"; dòng chung khớp G "*"&mẫu tên và "*+*", chia 2. Cột G, H định dạng General để hiện 0,5.
- DS_theo_ngay C/D/E hàng 6-19: cùng cách. Đã thử ngày 10/11: mỗi người 5.250.000 và 0,5 khách, tổng ngày 204.100.000 khớp.
- File cá nhân Bùi Thị Hải + Thanh Hải: Cai_dat!B21 regex thành "(^|\+)\s*<mẫu>$"; KH_chi_tiet H:J chia 2 khi G có "+"; Nguon!O = 0,5 cho dòng chung; Nhap!C5 đếm O=1 cộng O=0,5 chia 2. Chưa kiểm được số vì Nguon đang #REF! (chưa bấm Allow).
- 12 file tele khác chưa áp (chưa có khách chung). Áp khi cần.

## [2026-11-12 23:30] Bỏ cọc khỏi doanh số toàn hệ thống
- 14 file tele: KH_chi_tiet H3 = "Bill dịch vụ" (chỉ DT), J = DT + XN. Điều kiện lọc vẫn giữ I để khách chỉ có cọc vẫn hiện (tiền 0). Nhap/Xuat/TỔNG/báo cáo quản lý kéo theo nên tự hết cọc.
- Sheet team: cột R Tổng Bill = O + P, vốn không có cọc.
- 14 file tele đã Allow hết (23:17).
- Lệch còn lại do tele gõ tay đè công thức ở Nhap (vd Thanh Hải 10-11/11 gõ KH25115, KH27292): Xuat 231.450.000 vs kế toán 232.250.000. Số chuẩn là KẾ TOÁN.

## [2026-11-12] Trả công thức tab Nhap (xoá phần tele gõ tay)
- Đã chép lại công thức (PASTE_FORMULA, lấy từ ô nguồn đã kiểm là công thức thật) cho các ô bị gõ đè/xoá trắng:
  - Thanh Hải: O8:R8, N12:R12, N14:R14, N15:P15, D15, L5.
  - Bùi Thị Hải: D11, M11, D12, N12, D14, N14, D15, N15, F16:I16, M16.
  - Vân Anh: G14. Hồng Nhung: D14, N14.
  - Ngọc Anh: L10, N10:P10, L12, D5, D10, D12:D14, D16 (D5 từng bị gõ số, chép từ D6).
  - Khánh Linh: L5 (đang dùng N(P5), sai cột).
- Kết quả: cả 14 file có công thức đầy đủ D:M hàng 5-16, G16 khớp Bao_cao_KT (tổng 1.770.600.000).
- Rủi ro còn mở: khoá vùng Nhap (protectedRangeId 1526861260) có email tele trong danh sách sửa nên KHÔNG chặn được gõ đè. Đề xuất bỏ email tele khỏi danh sách hoặc khoá riêng C:M chỉ cho quản lý. Chờ anh duyệt.
- Mã video: đặt ở đầu tên AD (không phải camp/adset), chỉ cần ở ad đầu tiên của mỗi video trên mỗi page/TKQC; Javis lưu video_id/post_id rồi ghép các ad sau theo ID.

## [2026-11-12 23:50] Siết khoá: bỏ email tele khỏi danh sách sửa
- Mẫu: file Thanh Hải. Cả 8 vùng khoá (Bao_cao_cua_toi, Nhap, DT_cheo_lanh, Gia, Cai_dat, Xuat, Quy_tac_thuong, KH_chi_tiet) giờ chỉ còn katami080437 (chủ file). Tele (writer) chỉ sửa được Nhap!B và Nhap!N:AQ từ hàng 5, DT_cheo_lanh I:AL từ hàng 5.
- 13 file còn lại: chờ anh duyệt mẫu rồi áp cùng cách (updateProtectedRange editors = [katami]).
- [23:55] Đã áp cho 13 file còn lại: mọi vùng khoá chỉ còn katami080437. Thêm khoá KH_chi_tiet (sheetId 50) cho 6 file trước đó thiếu: Bùi Thị Hải, Thu Thương Trĩ, Ngọc Anh, Lê, Khánh Linh, Thu Thương Cô bé. Giờ cả 14 file đều đủ 8 vùng khoá.
- Lưu ý: Thu Thương Trĩ và Thu Thương Cô bé dùng chung email nguyenthilananh011102.

- 2026-11-13: Thêm cột N "TIỀN XE TRỪ VÀO DỊCH VỤ" (nhập tay, có tổng ở N4) vào tab "Tiền xe" của 2 bảng team. Tab Tien_xe (KẾ TOÁN) import A5:N253, cột N = tiền xe trừ vào DV, Team dời sang cột O. Chưa trừ vào doanh số ở đâu cả.
- 2026-11-13: Chuyển cột TIỀN XE TRỪ VÀO DỊCH VỤ sang L (ngay sau TELE TT lượt về) ở tab Tiền xe 2 team + KT Tien_xe. Người thanh toán = M, Ghi chú = N, Team (KT) = O. Tổng tiền xe vẫn chỉ cộng F:K.
- 2026-11-13: Thưởng bill tính trên TỔNG bill (DV + khám/XN) ở cả 14 file tele: Nhap!L5:L1100 và DT_cheo_lanh!F5:F1100 đổi LOOKUP(N(bill dv)) thành LOOKUP(N(bill dv)+N(bill khám)); Quy_tac_thuong A1:A2 ghi rõ. Thưởng T11 thay đổi: Thơm 50k->100k, Tâm 250k->300k, Hậu 200k->250k, Hồng Nhung 600k->1.000.000; 10 file còn lại không đổi.

## [2026-11-17] Thêm tele Nguyễn Thị Nguyệt (Cô bé, Team Dung, KPI 250 triệu)
- File tele mới: 1PYYC-V88kALGi1d1CXsJuYU81v8WYklF55v6IJznX5Q (copy từ Đỗ Khánh Linh, thư mục tele). Cai_dat: B3 tên, B11 250.000.000, B12 55 SĐT, B13 10 khách, B14 0,18, B15 1.600.000, B18 `*Nguyệt*`, B19 `?*`. Không còn chữ "Khánh Linh" trong file.
- TỔNG: DS_tele hàng 18 (Cô bé, Dung, ID file). KPI_thang chèn hàng 20 (250tr, 0,18, giá 1.600.000, 55 SĐT, 10 khách), tổng Cô bé ở hàng 21 thành SUM(12:20), tổng 2 team ở hàng 23. Bao_cao P:R INDEX mở rộng từ `$4:$19` lên `$4:$20` (INDEX theo vị trí, tele thứ 15 lấy KPI_thang hàng 20). Nhap_tu_tele khối 15 (hàng 423) đã có sẵn.
- KẾ TOÁN: Bao_cao_KT chèn hàng 19 (L `*Nguyệt*`, M Tân trang, N `?*`, O tên), tổng Dung/Thơm đổi sang `$5:$19`. DS_theo_ngay chèn hàng 20, TỔNG NGÀY SUM(6:20). SDT_nguon A19:C34 đã phủ hàng 33 của Nguyệt, không phải sửa.
- Báo cáo quản lý Dung/Thơm tự lấy từ TỔNG (Bao_cao A1:U66, KPI_thang A1:H40) nên tự có Nguyệt.
- Lưu ý khi thêm tele thứ 16 trở đi: KPI_thang phải chèn thêm hàng và mở rộng tiếp P:R `$20`; SDT_nguon A19:C34 chỉ chứa 16 tele.
- Chờ: anh bấm Cho phép IMPORTRANGE (Nhap_tu_tele hàng 423 ở TỔNG, tab Nguon của file Nguyệt), email Nguyệt để chia sẻ file (writer) và khoá vùng như 14 file kia.

## Cập nhật 2026-11-17: luật WIN/FAIL của bảng media
- Tab TRĨ và CÔ BÉ (bố cục từ 2026-12-10): B Trạng thái, C Kết quả, D Mã, Q Chi phí, R Mess, T "SĐT", U "Giá SĐT", V Số ad VPCS.
- Thứ tự: Huỷ > Vi phạm CS > Chưa chạy > Đang test (chi dưới 1tr) > WIN nếu giá mess <= 300k HOẶC giá SĐT <= ngưỡng (Cô bé 1,6tr, Trĩ 800k) > còn lại FAIL.
- FAIL chỉ khi cả giá mess và giá SĐT đều đắt. Video có chi >= 1tr mà 0 mess, 0 SĐT cũng là FAIL.
- Ngưỡng ở tab DANH MỤC: K2 chi tối thiểu, K3 giá mess, K4 giá SĐT Cô bé, K5 giá SĐT Trĩ.
- Job 7:00 và 20:00 đã sửa (2026-11-17) để tự điền cột SĐT qua plugin `pos_sdt_theo_video`. Việc còn mở: chủ bật plugin này ở trang Plugins; lần chạy đầu 07:00 18/11/2026.

## [2026-11-18] Thêm tele Hoàng Thị Nga (Trĩ, Team Thơm, KPI 150 triệu)
- File tele mới: 1njSvqq3-Gxac6-RFIRGcUUlru-q2xGnHftJcjzGdNtU (copy từ file Nguyệt). Cai_dat: B3 tên, B4 Trĩ, B11 150.000.000, B12 66 SĐT, B13 11 khách, B14 0,17, B15 800.000, B18 `*Thị Nga*`, B19 `?*`. Đã chia sẻ hoangngatt91@gmail.com (writer), xác nhận bằng get_file_permissions. Vùng khoá giữ nguyên chỉ katami080437.
- TỔNG: DS_tele hàng 19 (Hoàng Thị Nga, Trĩ, ID file, Thơm). KPI_thang chèn hàng 10 vào khối Trĩ (150tr, 0,17, 800.000, 66, 11), tổng Trĩ ở hàng 11 = SUM(4:10), tổng Cô bé hàng 22, tổng 2 team hàng 24. Bao_cao P:R hàng 19-38: công thức INDEX đổi thành `IF(ROW()-18=16;7;ROW()-18+3*(ROW()-18>6))` (tele thứ 16 là Nga, lấy thẳng KPI_thang hàng 10; Cô bé dịch +3). Nhap_tu_tele khối 16 (hàng 453) đã có sẵn công thức.
- KPI sau khi thêm: 6.571.000.000 doanh số, 1.920 SĐT, 339 khách; KPI các tele cũ không đổi.
- KẾ TOÁN: Bao_cao_KT chèn hàng 20 (Team Thơm, L `*Thị Nga*`, M Trĩ, N `?*`), tổng Dung/Thơm `$5:$20`. DS_theo_ngay chèn hàng 21, TỔNG NGÀY SUM(6:21). SDT_nguon A1:C16 đã phủ Nga.
- Lưu ý khi thêm tele thứ 17 trở đi: DS_tele còn trống hàng 20-23, nhưng Bao_cao P:R đang map cố định theo vị trí (tele 16 là Nga ở KPI_thang hàng 10); SDT_nguon A1 chỉ lấy Bao_cao A19:C34 (16 tele) nên phải mở rộng. KPI_thang INDEX hiện đến `$4:$21`.
- Chờ: anh bấm Cho phép IMPORTRANGE (Nhap_tu_tele hàng 453 ở TỔNG; tab Gia và Nguon của file Nga).

## [2026-11-26] Thêm Team Nhung (leader Lê Hồng Nhung, nguyentouyen27012011@gmail.com)
Từ giờ có 3 team: Dung, Thơm, Nhung. Số hàng ở mục 5 phía trên đã cũ.
- Bảng khách "TEAM NHUNG": 1IAKgQ3HcEM3zjam2RQTfm76sVlxzL58eflbDVEZ7Eag (người sửa: leader, ketoan1, nguyenthilananh011102, phamthuy8893). Danh sách TELE mới có "Lê Hồng Nhung".
- Báo cáo quản lý (chỉ xem): 1s07USg--RuaDVc7XTsbcUV8Won-0cy65XJXWHzDUHIo (chỉ leader). Biểu đồ đang lấy Cô bé vì chưa rõ dịch vụ team.
- KẾ TOÁN: tab G_nhung; Tong_hop!A3 gộp 3 team; Nhap_tien, Nhap_doanh_thu chọn được Nhung; Mo_bang_team hàng 6 Nhung, tổng hàng 7; Bao_cao_KT hàng 23 tổng 3 team (= 21+22+25), hàng 25 tổng Team Nhung, hàng 24 chưa gán tele; DS_theo_ngay, Lich_ngay, Tien_xe đã thêm Nhung. Số tổng sau khi thêm không đổi.
- Mẫu tên của Trần Hồng Nhung đổi `*Hồng Nhung*` thành `*Trần Hồng Nhung*` (Bao_cao_KT!L6 và Cai_dat!B18 file tele) để không dính "Lê Hồng Nhung".
- TỔNG Tuoi_goc!A1: trước đó lỗi #VALUE! từ trước (cột Tuổi KH_tong trống). Đã đổi sang lấy từ KẾ TOÁN G_dung, G_thom, G_nhung (cột D và J), không cần Allow mới. Đã chạy: 12 khách có tuổi.
- Danh sách nhân sự: thêm cột L "Bảng Nhung" (tick, mở khoá L2:L300), tick sẵn hàng 8 (email trưởng phòng đang có quyền). Gỡ danh sách chọn hợp đồng bị dính nhầm ở cột K (có thể làm script không ghi được ID bảng riêng mới).
- Script bao-cao/nhan-su-tele/dong-bo-quyen.gs đã thêm Bảng Nhung (thử giả lập), CHỦ CẦN DÁN LẠI.
- Chờ: chủ bấm Cho phép IMPORTRANGE (bảng Team Nhung tab Tien/Chung; báo cáo Nhung tab Bieu_do; KẾ TOÁN tab G_nhung), xong thì ẩn lại Tien, Chung, G_nhung và kiểm.
- Chưa làm: file tele riêng, KPI, dòng DS_tele cho người của team Nhung (chưa có danh sách, dịch vụ). Lê Hồng Nhung tự đặt lịch thì doanh số rơi vào "chưa gán được tele".
- [26/11 11:30] Chủ hỏi sao báo cáo Team Nhung đã có số: đó là số toàn công ty trong mẫu. Đã ẩn trên báo cáo Nhung: Bao_cao hàng 4-7, tab Gia_thang, Bieu_do, Bill_tinh_tuoi (bỏ ẩn khi chủ muốn). Báo cáo Dung, Thơm giữ nguyên. Báo cáo Nhung và bảng Team Nhung đã được Allow; đã ẩn Tien, Chung. Còn chờ Allow KẾ TOÁN G_nhung.

## [2026-11-26] Leader chỉ xem số của team mình

Chủ yêu cầu: "các leader chỉ được xem báo cáo của team mình thôi". Đã lọc ngay ở bước nhập dữ liệu (ẩn tab không đủ).

### Đã đổi (đã đọc lại để kiểm)
- 3 báo cáo quản lý (Dung, Thơm, Nhung): `Nguon!A1` chỉ giữ dòng team mình (cột U) và dòng tổng team; `Nguon_KPI!A1` chỉ giữ người trong team; gỡ `Nguon_Gia!A1`, `Bieu_do!A1`, `Bill_tinh_tuoi!A3,A37`; ẩn tab Gia_thang, Bieu_do, Bill_tinh_tuoi; ẩn Bao_cao dòng 4-7.
- 3 bảng lịch: `Tien!A1` lọc cột team (trước là cả công ty).
- 2 file tele của leader (`1g7dUx_...` Dung, `1OJKtMVz...` Thơm): `Nguon!A1` lọc team (Dung 113 dòng, Thơm 130 dòng, khớp từng dòng; Nhap, KH_chi_tiet, DT_cheo_lanh, Xuat không đổi); `Gia!A1` bỏ cột giá/SĐT của dịch vụ kia (giữ cột D:F vì chứa mức KPI).
- Nếu sau này leader có khách nằm ở bảng team khác thì phải nới bộ lọc, vì dòng đó sẽ không còn hiện.

### Công thức gốc (để hoàn tác)
- Báo cáo, `T` = `1rMJzvbXJKS4t8L5Wwahn8Uc7Jt68KCMksprvJexlNRU`: `Nguon!A1 =IMPORTRANGE(T;"Bao_cao!A1:U66")`; `Nguon_KPI!A1 =IMPORTRANGE(T;"KPI_thang!A1:H40")`; `Nguon_Gia!A1 =IMPORTRANGE(T;"Gia_thang!A1:G40")`; `Bill_tinh_tuoi!A3 =IMPORTRANGE(T;"Bieu_do_Tri!A84:F114")`; `A37 =IMPORTRANGE(T;"Bieu_do_Co_be!A84:F114")`; `Bieu_do!A1` Dung, Nhung = `IMPORTRANGE(T;"Bieu_do_Co_be!A1:AA81")`, Thơm = `Bieu_do_Tri!A1:AA81`.
- `KPI_thang!A4` Dung: `=IFERROR(FILTER(Nguon_KPI!A4:H40;(Nguon_KPI!B4:B40="Cô bé")+(Nguon_KPI!A4:A40="Tổng team Cô bé")>0);"")`; Thơm tương tự với "Trĩ"; Nhung: `=IFERROR(FILTER(Nguon_KPI!A4:H40;ISNUMBER(MATCH(Nguon_KPI!A4:A40;FILTER(Nguon!A19:A38;Nguon!U19:U38="Nhung";Nguon!A19:A38<>"");0)));"")`.
- Gia_thang A3/A4: Dung `CHOOSECOLS(Nguon_Gia!...;1;2;3;4)`, Thơm cột 1;5;6;7, Nhung ARRAYFORMULA(Nguon_Gia!...).
- Bảng lịch `Tien!A1`: `=IMPORTRANGE("https://docs.google.com/spreadsheets/d/1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y";"Nhap_doanh_thu!A3:I1002")` (Thơm: A3:I1003).
- File tele leader: `Nguon!A1 =IMPORTRANGE("1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y";"Tong_hop!A3:L2100")` (file Dung trước đó không ẩn tab Nguon); `Gia!A1 =IMPORTRANGE("1G0vYm4bC_qlERI1prKbzkZL8JSpMIBgoE-i61cKUmD4";"Gia!A1:F31")`.

### Giới hạn và việc còn mở
- Leader là người sửa ở bảng lịch và file tele của mình, nên vẫn có thể tự viết IMPORTRANGE kéo dữ liệu chung. Báo cáo quản lý chỉ xem nên chắc hơn. Muốn chặn hẳn phải đổi cách đẩy dữ liệu (đẩy giá trị bằng script).
- "LỄ TÂN ĐẠI NAM -PKD" `1nTbtV8uM7YSgno84mh_nAaJz0JIAT5aaLKd_D2osqYE`: có tab cả 2 team, ai có link đều xem, cả 2 leader sửa được. Chưa đụng, chờ chủ quyết.
- File riêng của tele khác (và mẫu tạo file mới) nhiều khả năng vẫn nhập danh sách khách toàn công ty. Chưa đụng, chờ chủ quyết.
- File cũ của leader chưa kiểm nội dung: "2LT.TEAM DUNG", "ĐẠI NAM - BC TELESALE TEAM THƠM", "1- BẢNG LỊCH TEAM 1", "data mũi".
- KẾ TOÁN tab G_nhung đã chạy (hết #REF!) và đang ẩn.

## [2026-11-26] Script phân quyền ghi nhầm cột (đã sửa file, chờ chủ dán lại)

- Nguyên nhân: cột "Bảng Nhung" đã dời sang G, script bản cũ đọc/ghi theo vị trí cố định.
- Hậu quả đã thấy: lỗi xác thực K20; 2 file thừa/chưa ghi ID tạo lúc 11:52 (`14BCaU8zPKracg2xhsQLqqs4t1MBNuvm4KItRQMXW2yg` Hoàng Thanh Nga, TRÙNG với `1njSvqq3...`; `1bCAE2sc3BrpcPhklMQNYEvc5hNDC1y7vIW0dSgyycMs` Nguyễn Duy Long); file Thuý Hương bị tạo rồi vào thùng rác; tick Bảng Nhung bị bỏ qua.
- `mathuyen19041982@gmai.com` (gõ sai, dòng 18) đang có quyền sửa Bảng Dung. Chờ chủ gỡ tay.
- Sửa: `bao-cao/nhan-su-tele/dong-bo-quyen.gs` tìm cột theo tiêu đề, không mời email ngoài @gmail.com. Đã chạy thử với dữ liệu giả, CHƯA chạy thật trên Apps Script.

### Kiểm sau lần đồng bộ 11:57-11:58 ngày 26/11
- Bản mới ghi đúng cột. Quyền 3 bảng team đủ theo tick; 5 người team Nhung đã vào Bảng Nhung.
- Tạo và ghi ID đúng: Trần Thu Huyền, Lê Hồng Nhung, Trần Thị Thu Trang.
- Đã mời nhưng ô L trống: L17 `1lWR-aXGi_n8LTA8-_Ja_U7M6FyFxgmGNIqz_jxT56W8`, L20 `1bCAE2sc3BrpcPhklMQNYEvc5hNDC1y7vIW0dSgyycMs`, L24 `1OXntC6ao7kuVnkIh_yrE2pwFiLAMQF88LJ0p_Ntyg88`.
- Chưa có bảng riêng (giới hạn 3 người/lần): Tô Xuân Đức, Đào Thị Hồng Chinh, Phạm Thị Thương.
- Còn tồn: email `@gmai.com` vẫn sửa được Bảng Dung; file Thanh Nga trùng `14BCaU8z...` chưa vào thùng rác.
- 12:00: chủ đồng ý, đã điền ID vào L17, L20, L24 và đọc lại đúng. Không sửa ô nào khác.
- 12:02: đã kiểm. Cả 24 người "Đang làm" có Gmail đúng đều có ID bảng riêng; Đức, Chinh, Phạm Thương tạo lúc 12:01 và đã được mời. Còn tồn: `@gmai.com` vẫn sửa được Bảng Dung (dòng 18), file Thanh Nga trùng `14BCaU8z...`.

## [2026-12-01] Long và Nga (Team Thơm) lên Bao_cao_KT
- Nga: bảng team ghi "Hoàng Thanh Nga", mẫu cũ `*Thị Nga*` không khớp nên cả tháng ra 0. Đổi L21 thành `Hoàng*Nga*`. Tháng 11: DS 164.400.000, 8 khách đến, 1 FAIL.
- Long: chèn Bao_cao_KT hàng 20 (L `*Duy Long*`, M Trĩ, N `?*`, O "Nguyễn Duy Long", KPI C20 = 0 chờ chủ cho số), DS_theo_ngay hàng 21. Tổng team thành `$5:$21`, TỔNG NGÀY SUM(6:22). Tháng 11: DS 60.300.000 (có khách chung 30/11 với Thơm chia đôi).
- Hàng sau đó dịch xuống 1: tổng Dung 22, Thơm 23, cả 3 team 24, chưa gán 25 (còn 184.250.000), Nhung 26.
- Chưa làm: Long chưa có trong TỔNG (DS_tele, KPI_thang) nên SĐT nhận = 0; Nga SĐT cũng 0 (SDT_nguon chỉ 16 tele).

## [2026-12-01] Dịch vụ ghép tính KPI + 3 tele mới Team Dung (Bao_cao_KT)
- Lý do: Bùi Hải báo KH33534 (23/11, trả nợ 3tr) và KH33529 (29/11, bill 25,8tr) dịch vụ "Tân Trang+Trĩ" bị tính chéo/lạnh.
- Sửa: tiêu chí dịch vụ đổi từ khớp đúng sang CHỨA dịch vụ KPI. D, H: `"*"&$M&"*"`; J: `"<>*"&$M&"*"`; G: `ISNUMBER(SEARCH($M;F))`. Áp cho Bao_cao_KT D5:K24 (copy từ dòng 5) và DS_theo_ngay C6:E25.
- Tong_hop tháng 11 chỉ 2 dòng "Tân Trang+Trĩ" (đều Bùi Hải) nên chỉ Bùi Hải đổi số: DS 403.750.000 (100,9%), chéo/lạnh 0.
- Thêm Bao_cao_KT dòng 20-22 (Team Dung, KPI 0, M Tân trang, N `?*`): Nguyễn Thuý Hương `*Thuý Hương*` 62.850.000; Trần Thị Thu Huyền `*Thu Huyền*` 79.800.000 + chéo 40.800.000 (ca Trĩ 22/11); Phạm Thị Thương `*Phạm Thị Thương*` 800.000. DS_theo_ngay dòng 21-23. Long 23, Nga 24, Tổng Dung 25, Tổng Thơm 26, TỔNG 27, chưa gán 28 (= 0), Nhung 29.
- Chờ: KPI 3 bạn + Long; dịch vụ KPI của Thu Huyền; có đưa vào TỔNG (DS_tele/KPI_thang/SDT_nguon) không. File tele riêng của Bùi Hải (tab DT_cheo_lanh) chưa kiểm.

## [2026-12-01 21:20] Đối chiếu bảng nhân sự cho 3 tele mới Team Dung + Long
- NHAN_SU không có cột KPI. Cột "Dịch vụ" ghi Trĩ cho gần hết (kể cả Nhung, Thanh Hải, Bùi Hải vốn Tân trang) nên không dùng được.
- Bảng riêng của Thuý Hương, Thu Huyền, Phạm Thị Thương đều tên "(Cô bé)" nên giữ M = Tân trang. Long "(Trĩ)" đúng M = Trĩ. Không sửa gì Bao_cao_KT.
- Thu Huyền có 2 dòng: "Trần Thị Thu Huyền" (email gõ sai @gmai.com, không có bảng riêng) và "Trần Thu Huyền" (đúng email, có bảng riêng). Mẫu *Thu Huyền* bắt được cả 2.
- KPI 4 người vẫn = 0, chờ chủ/trưởng phòng gửi số.
- 21:22: chủ xác nhận 2 dòng Thu Huyền là 1 người. Đã xoá dòng "Trần Thị Thu Huyền" (email @gmai.com, không bảng riêng) khỏi NHAN_SU. Giữ dòng "Trần Thu Huyền" (mathuyen19041982@gmail.com, có bảng riêng). Bao_cao_KT không đổi (mẫu *Thu Huyền*).

## [2026-12-01 21:40] Thưởng bill cộng dồn theo khách (bảng riêng tele)
- Lỗi: Nhap!L tính thưởng theo từng lần đến (từng slot/ngày). Khách cọc rồi quay lại (KH34718 Đặng Hồng, Bùi Hải: 35,35tr ngày 28/11 + 15tr ngày 30/11) chỉ được 50k thay vì 100k (mốc 50tr).
- Sửa ở cả 21 file (mẫu 1Y9s... + 20 bảng riêng): thêm cột KH_chi_tiet!N "Thưởng bill (cộng dồn theo khách trong tháng)" = LOOKUP(bill cộng dồn theo mã KH chuẩn hoá, cùng tháng, chỉ dòng KPI) - LOOKUP(phần cộng dồn trước lần này). Nhap!L = SUMIFS(KH_chi_tiet!N; KH_chi_tiet!A; ngày).
- Kiểm: Bùi Hải T11 thưởng lũy kế 350k -> 400k, Đặng Hồng = 50k + 50k.
- Chưa đổi: phân loại G trong KH_chi_tiet vẫn so khớp đúng tên dịch vụ ("Tân Trang+Trĩ" vẫn ra Chéo/lạnh ở bảng riêng, khác Bao_cao_KT). Thưởng chéo/lạnh (DT_cheo_lanh) vẫn tính theo từng lần.
- Bảng riêng Thuý Hương, Thu Huyền, Phạm Thị Thương, Long, Khanh, Quỳnh Chi, Nga: KH_chi_tiet dòng 4-12 trống dù có khách trên Tong_hop, cần kiểm (có thể chưa bấm Cho phép IMPORTRANGE ở tab Nguon).
- 22:15: đã sửa KH_chi_tiet!G4 ở cả 21 file: phân loại KPI theo "chứa" dịch vụ KPI (SEARCH Cai_dat!B20), dịch vụ ghép "Tân Trang+Trĩ" tính KPI, khớp Bao_cao_KT. DT_cheo_lanh tự theo (đọc khoá cột M). Bùi Hải: KH33534 (23/11) và KH33529 (29/11) chuyển sang KPI.

## [2026-12-02 09:45] Bảng tele sang tháng 12
- Bảng riêng tự chạy theo tháng (Cai_dat!B8 = tháng hiện tại, Nhap có ngày tới 2029), không cần tab tháng 12 riêng.
- Thiếu: Giá/SĐT T12 = "-" vì Gia lấy từ file trung gian 1G0v... <- TỔNG T11 tab Xuat_cho_tele (chưa có số T12). KPI Cai_dat B11:B16 vẫn số T11, chờ chủ gửi KPI T12.
- Bùi Hải: Bao_cao_cua_toi B4, B21, B22 bị gõ đè số (6, 4, 0), đã trả công thức mẫu. 20 file còn lại đã rà, không có ô bị đè.

## [2026-12-02 10:30] Nút chuyển tháng (Mo_bang_team!B9 KẾ TOÁN)
- Một ô chọn tháng: KẾ TOÁN Mo_bang_team!B9 (Tháng 11/2026 ... Tháng 3/2027, trống = tháng hiện tại). C9/D9 = ngày đầu/cuối tháng. C9 nhận cả text lẫn số (Sheets hay tự đổi "Tháng 11/2026" thành ngày).
- KẾ TOÁN: G_dung/G_thom/G_nhung xếp chồng tab Tháng 11, 12, 1, 2, 3 (IFERROR từng tháng). Tong_hop 1:5500. Bao_cao_KT, Mo_bang_team C:E, Chua_co_doanh_thu, DS_theo_ngay A30:A60 lọc theo C9:D9. Bao_cao_KT F (SĐT) chỉ có số khi xem tháng 11 (SDT_nguon là TỔNG T11).
- Kiểm: xem tháng 11 ra đúng số gốc (DS 5.882.728.000, SĐT 1.259, khách 246, FAIL 60, Mo_bang_team 282 khách / 6.168.928.000). Đã trả B9 về trống.
- 3 bảng team: Lich_ngay A4, K4 (MAP 1 ô cho cả khung giờ) và Doi_soat A3 đọc chồng tháng 11 + 12 (+ INDIRECT Tháng 1-3). Dung tháng 12: đã kéo công thức N:U tới dòng 2065. Thơm tháng 12: công thức chỉ có tới dòng 7, đã kéo tới 999. Nhung: tạo tab Tháng 12 (nhân bản Tháng 11 trống, sheetId 216478870).
- Bảng riêng tele: Cai_dat!B7 = IMPORTRANGE(KẾ TOÁN; Mo_bang_team!C9), lỗi thì về tháng hiện tại. Bao_cao_cua_toi B35, B38, B39, B40 bỏ TODAY(), theo Cai_dat!B8. Thanh Hải kiểm đúng (T11 DS 680.100.000). 21 file còn lại do agent áp, xem kết quả bên dưới.
- Rủi ro còn: cột T bảng team cứng năm 2026 (tab Tháng 1 sẽ sai năm, sửa khi tạo tab); Nhap_doanh_thu/Nhap_tien chỉ 1002 dòng; Tien bảng team import A3:I1002; KPI Cai_dat B11:B16 bảng riêng là số cố định, không đổi theo tháng.
- Kết quả agent (21 file): ghi đủ, không bỏ file nào. 13 file theo đúng tháng 11 khi chọn. 8 file chưa Allow IMPORTRANGE ở Cai_dat!B7 nên vẫn đứng tháng hiện tại: MẪU 1Y9s, Nga, Thuý Hương, Khanh, Long, Thu Huyền, Quỳnh Chi, Phạm Thị Thương. Đã trả B9 KẾ TOÁN về trống.
- 10:07: chủ báo đã cấp quyền. Kiểm lại: 7/8 bảng riêng đã theo tháng 11 khi chọn. Riêng file MẪU 1Y9s vẫn đứng tháng hiện tại (chưa Allow, không ảnh hưởng ai, chỉ ảnh hưởng file tạo mới từ mẫu). B9 đã trả về trống.

## [2026-12-02 10:40] Ẩn tháng 11 khỏi các tab nhập doanh thu (KẾ TOÁN)
- Nhap_tien: 261 dòng tháng 11 (dòng 3-263) chuyển sang tab mới **Nhap_tien_luu** (sheetId 8002, lưu dạng giá trị, cột I = khóa ARRAYFORMULA tới dòng 3000). Nhap_tien giờ trống, cột A-C dòng 3-263 đã trả lại công thức tự điền từ cột J (CHỌN KHÁCH).
- Lưu ý: Nhap_tien A:C từ dòng ~76 là CÔNG THỨC đọc cột J, không phải giá trị. Muốn chuyển tháng phải chép cả J hoặc dán giá trị.
- Nhap_doanh_thu F:H: SUMIFS cộng cả Nhap_tien + Nhap_tien_luu. Đối chiếu trước/sau khớp tuyệt đối: cọc 51.350.000, DT 5.910.878.000, XN 258.050.000, Tong_hop L 6.168.928.000, 259 dòng có tiền.
- Nhap_doanh_thu (sheetId 5) giữ nguyên đầy đủ mọi tháng (Tong_hop, bảng team Tien, Nhap_tien G/H đọc nó) nhưng đã ẨN. Tab xem mới **Doanh_thu_thang** (sheetId 8003, index 5) lọc theo tháng ở Mo_bang_team!C9.
- Cuối mỗi tháng: chép dòng tháng cũ của Nhap_tien sang cuối Nhap_tien_luu (dán giá trị), rồi xoá A:F + J ở Nhap_tien.

## [2026-12-02 11:10] Chọn tháng ở mọi bảng (cách 2: giữ tab tháng)
- Bảng team Dung/Thơm/Nhung: thêm tab `Bao_cao_thang` (đầu tiên). B2 = dropdown tháng (trống = tháng hiện tại), D2 = ngày đầu tháng đã parse. Dòng 5 tổng: khách hẹn, có/chưa trạng thái, cọc, DT, XN, tổng thu. Từ A8 = danh sách khách theo ngày hẹn chuẩn (cột T) trong tháng. Bảo vệ dạng cảnh báo, chỉ mở B2.
- Doi_soat của 3 team giờ lọc theo tháng ở Bao_cao_thang!D2 (và <= hôm nay).
- Ẩn tab Tháng 11 ở cả 3 bảng team (chỉ ẩn, công thức vẫn đọc).
- 21 bảng tele: Bao_cao_cua_toi!B3 = dropdown tháng (mở khóa riêng ô này). Cai_dat!B7 = nếu B3 trống thì IMPORTRANGE Mo_bang_team!C9 của kế toán, không thì parse B3.
- Đã kiểm: Dung tháng 11 = 73 khách, tổng thu 1.380.748.000; Thanh Hải tháng 11 = 114 SĐT, 680,1tr.
- File Nguyễn Thuý Hương (1lWR...) trước thiếu công thức Bao_cao_cua_toi!B4, đã bổ sung; cột Nhap!B của file này vẫn trống (chưa rõ nguồn SĐT).
- Lưu ý: kế toán đang chọn Tháng 11/2026 ở Mo_bang_team!B9, nên bảng tele để trống đang hiện tháng 11.

## [2026-12-02 11:40] Mỗi bảng chỉ hiện tháng đang chọn
- Bảng team: tab "Tiền xe" chỉ giữ tháng hiện tại; tháng 11 lưu ở tab ẩn "Tiền xe T11" (Dung 7111, Thơm 7112; Nhung không có dữ liệu T11).
- KẾ TOÁN Tien_xe!A5: IMPORTRANGE cả "Tiền xe" và "Tiền xe T11" của 3 team, lọc cột A trong Mo_bang_team C9..D9, tiêu đề động. Lưu ý: tên biến LET không được giống ô (d1, t1, n1 gây #NAME?).
- KẾ TOÁN Tong_hop!A3: thêm lọc ngày hẹn trong C9..D9, tiêu đề động. DS_theo_ngay bảng 1 phải chọn ngày nằm trong tháng đang chọn.
- Ẩn Nhap_tien_luu. Tab Tien_xe thêm 500 dòng.
- Đã thử B9 = Tháng 11 và Tháng 12, cả Tien_xe/Tong_hop/Bao_cao_KT đổi đúng; trả B9 về Tháng 11 như kế toán để.
- Cuối tháng: nhân bản "Tiền xe" thành "Tiền xe Tn", ẩn, xoá dữ liệu tab hiện tại, và thêm cặp IMPORTRANGE "Tiền xe Tn" vào Tien_xe!A5 của KẾ TOÁN.

## [2026-12-02 11:25] Nhap_tien trống khi đổi tháng
- Nguyên nhân: tiền T11 đã cất sang Nhap_tien_luu (8002), Nhap_tien trống chờ T12, lúc 11:20 lại lỡ ẩn tab lưu trữ.
- Sửa: bỏ ẩn Nhap_tien_luu. Thêm khung xem Nhap_tien!N1:T (cột M-T thêm mới): gộp Nhap_tien + Nhap_tien_luu, lọc theo tháng của Mo_bang_team!C9 (đọc tháng từ "d/m" hoặc ngày số), dòng 1 có tổng khách/cọc/DT/XN. Khoá (protectedRangeId 493124079).
- Kiểm: T11 = 260 khách, cọc 51.350.000, DT 5.910.878.000, XN 258.050.000 (khớp số chốt). T12 = chưa có dòng nào. B9 trả về Tháng 11.
- [11:25] Sắp lại cột Nhap_tien: A-F nhập, G Tên KH, H Kiểm tra, I khóa (ẩn), J CHỌN KHÁCH, L-R khung xem tiền theo tháng (L3 công thức), T danh sách khách chưa có tiền. Tham chiếu tự cập nhật theo moveDimension, đã kiểm.

## [2026-12-02 14:40] Thuý Hương, Thu Huyền, Phạm Thị Thương vào TỔNG (Team Dung, Cô bé)
- TỔNG DS_tele hàng 20-22 (tên "Trần Thị Thu Huyền" để khớp Bao_cao_KT). Nhap_tu_tele khối 17-19 (hàng 483, 513, 543) có sẵn công thức nhưng đang #REF!: chủ phải mở TỔNG bấm Cho phép truy cập ở 3 ô đó thì SĐT nhận mới lên.
- Bao_cao H19:H38: KT_doanh_thu mở từ A2:A17 lên A2:A21 (KT_doanh_thu nhập Bao_cao_KT A5:K24). Nhờ vậy Nga cũng có doanh thu (164,4tr T11).
- Bao_cao P:R hàng 35-38 đổi sang tra KPI_thang theo tên (MATCH tên&"*"), không theo vị trí. Chưa có dòng KPI_thang cho 3 bạn nên P:R trống; L35:L38 hiện "Chưa có KPI".
- KẾ TOÁN: SDT_nguon A1 = Bao_cao!A19:C38; Bao_cao_KT F5:F24 tra SDT_nguon $1:$20.
- Báo cáo quản lý Dung (1vMONVGC...) đã tự hiện 3 bạn (hàng 25-27); copy định dạng hàng 26 xuống 27.
- Còn thiếu ở TỔNG: Long (Thơm), Khanh, Quỳnh Chi (Dung). DS_tele còn 1 chỗ (hàng 23); Nhap_tu_tele chỉ có 20 khối.

## [2026-12-02 15:20] Bảng cá nhân Nga không hiện gì
- Nga nhập SĐT vào file TRÙNG `14BCaU8z...` ("TELE - Hoàng Thanh Nga (Trĩ)", Nguon/Gia #REF!), không phải file hệ thống `1njSvqq3...`.
- File `1njSvqq3`: Cai_dat!B18 `*Thị Nga*` -> `Hoàng*Nga*` (bảng team ghi "Hoàng Thanh Nga"); chép Nhap!B5:B34 (SĐT T11, tổng 72) từ file trùng sang. Kết quả T11: 72 SĐT, 8 khách, 164,4tr, CĐ 11,1%; TỔNG Bao_cao hàng 34 khớp.
- Chờ: chủ Allow Gia!A1 file 1njSvqq3 (giá/SĐT); báo Nga chỉ dùng file 1njSvqq3; quyết xoá file trùng 14BCaU8z.

## [2026-12-02 15:15] Khoá file trùng của Nga (14BCaU8z)
- Drive không cho xoá (canTrash false, file do katami080437 tạo). Chủ tự xoá trong Drive.
- Đã khoá Nhap và DT_cheo_lanh (bỏ hết vùng được sửa), đổi tên thành "[FILE CŨ - KHÔNG DÙNG] ...", ghi link sang file đúng 1njSvqq3 tại Nhap!A1 và Bao_cao_cua_toi!A1.
- Còn chờ: chủ bấm Cho phép Gia!A1 trong 1njSvqq3.

## [2026-12-02 ~16:00] Mọi báo cáo tự chọn tháng, không theo kế toán
- KẾ TOÁN: tab ẩn Tong_hop_all (sheetId 8010) = Tong_hop bỏ lọc tháng, 5500 dòng. Kế toán vẫn dùng Mo_bang_team!B9 cho bảng của mình.
- TỔNG: Bao_cao!B2 dropdown tháng riêng -> Cai_dat!B3. Tab ẩn KT_tong_hop (import Tong_hop_all) + KT_mau_ten (Bao_cao_KT!A5:O24). Bao_cao H19:H38 tính DT bằng SUMIFS theo mẫu tên + team + khoảng ngày Cai_dat B4:B5. Tháng 11 khớp số cũ.
- 22 bảng tele + mẫu 1Y9s: Nguon!A1 -> Tong_hop_all!A3:L2100; Nguon!O1 khoá duy nhất theo mã|yyyymm; Cai_dat!B7 = parse Bao_cao_cua_toi!B3, trống = tháng hiện tại; ghi chú C3 sửa theo. Tháng 11 Xuat không đổi ở mọi file. Mẫu 1Y9s được thêm hàng 3 ô chọn tháng.
- Bảng team (Bao_cao_thang!B2) vốn độc lập. Báo cáo quản lý (Dung/Thơm/Nhung) vẫn theo tháng đang chọn ở TỔNG.
- Hạn chế: KPI Cai_dat B11:B16 và KPI_thang là số cố định, không đổi theo tháng; Bao_cao_KT F (SĐT) chỉ có tháng 11.

## [2026-12-02 ~16:20] Báo cáo quản lý có ô chọn tháng riêng
- TỔNG: 8 tab ẩn BC_2026_11 .. BC_2027_06 (sheetId 1775001410-417) = bản sao Bao_cao, tháng cố định ở W2/X2 (thay Cai_dat!B4/B5). Sửa cấu trúc Bao_cao thì phải tạo lại các tab này.
- TỔNG Bao_cao F43/F44 (khách đến toàn phòng) giờ COUNTIFS trên KT_tong_hop theo ngày (trước lấy KT_doanh_thu = tháng kế toán). H45 = tổng mọi DT kế toán trong tháng (trước cộng nhầm Nga do lệch dòng D21). Tháng 11: 146/119 khách, H45 6.168.928.000 (gồm 60,3tr Duy Long chưa có trong DS).
- File quản lý chung 1P87: Bao_cao!B2 dropdown; A1 và A3 IMPORTRANGE tab "BC_"&yyyy_mm. Team Dung 1vMONV / Thơm 1byVyrl / Nhung 1s07US: Bao_cao!B3 dropdown, Nguon!A1 kéo tab BC_ theo B3.
- Người xem các file này đều là reader, chưa tự chọn được tháng. Chờ chủ quyết có đổi sang editor + khoá mọi ô trừ ô chọn tháng không.

## [2026-12-02 20:25] Quản lý tự chọn tháng qua file chọn tháng riêng
- Không cho quản lý quyền sửa file báo cáo: editor của file đã được cấp IMPORTRANGE tới TỔNG có thể tự viết IMPORTRANGE kéo mọi dữ liệu TỔNG.
- Tạo 4 file nhỏ (sheet Chon_thang, B1 dropdown, khoá mọi ô trừ B1), quản lý là writer: Lan Anh 1Fnz29uc…, Dung 1Co91b5p…, Thơm 1bp_VPeB…, Nhung 1Mlx44lB…
- Ô chọn tháng ở báo cáo (1P87 B2, team B3) = IMPORTRANGE(file chọn tháng;"Chon_thang!B1"), C = HYPERLINK tới file chọn tháng. Báo cáo vẫn chỉ cho xem.
- Chờ chủ bấm "Cho phép truy cập" ở 4 ô B2/B3, chưa bấm thì báo cáo hiện #REF.

## [2026-12-02 20:30] Sửa doanh thu tháng cũ về 0
- Nguyên nhân: Tong_hop_all (KẾ TOÁN) I:L lấy tiền từ Nhap_doanh_thu, mà bảng này chỉ chứa tháng hiện tại. Kế toán chuyển sang tháng 12 thì tháng 11 về 0.
- Sửa: I3:L3 thành ARRAYFORMULA cộng thẳng Nhap_tien + Nhap_tien_luu theo key Team|mã|d/m.
- Kiểm: TỔNG Bao_cao C13 = H45 = 6.168.928.000 (T11), Cô bé 3.434.208.000, Trĩ 2.674.420.000. 6.571.000.000 ở B13 là KPI mục tiêu.
- Còn tồn: tab G_dung/G_thom/G_nhung vẫn phụ thuộc Nhap_doanh_thu.

## [2026-12-02 21:15] Chủ đã bấm Cho phép 4 file, ô chọn tháng chạy
- Test: đặt Tháng 11/2026 ở file chọn của Lan Anh và Dung -> báo cáo chính ra DT 6.168.928.000, team Dung 2.509.008.000. Đã xoá về trống (tháng hiện tại).
- Tồn: team file ghi "Doanh thu (tele nhập)", lấy từ G_* (tele nhập, chỉ tháng hiện tại), lệch với KẾ TOÁN. Team Nhung KPI = 0 (chưa có mục tiêu).

## [2026-12-03 23:45] Ghi chi phí ads tháng 12 vào TỔNG
- Chi phí chưa có job tự động; Javis ghi tay khi chủ hỏi. Cách: Graph insights level=campaign time_increment=1 cho mọi TKQC; tên camp có "TRĨ" = Trĩ, còn lại xét page của post (891648370695417, 1363645636830786 = Trĩ).
- Đã ghi TỔNG Chi_phi_Tri A33:B36 (30/11 sửa 51,64tr -> 52,37tr; 1-3/12) + G34:G36; Chi_phi_Co_be 1-3/12 = 0. File CHI PHÍ T12 (15qb6o8o) Tri/Co_be B4:B6.
- 30/11-3/12 không có camp Cô bé nào chi tiền trên 32 TKQC. 3/12 là số tạm đến 23:40.
- BC_2026_12: CP QC 194.944.331, DT 413.100.000.

## [2026-12-04 15:20] Ngọc Anh + Vân Anh chuyển dịch vụ chính sang Trĩ từ tháng 12
- TỔNG DS_tele B14:B15 = Trĩ (row 14 Ngọc Anh, 15 Vân Anh; DS_tele data starts row 4 = Bao_cao row 19, offset 15). B16 Bùi Thị Hải giữ Cô bé.
- TỔNG Bao_cao B29:B30 + BC_2026_11..BC_2027_06 B29:B30: tháng < 12/2026 -> "Cô bé", từ 12/2026 -> DS_tele (Trĩ). Bao_cao dùng Cai_dat!$B$4, BC_ dùng $W$2.
- KPI_thang: A1 tháng 12; row 17-18 Trĩ, 0.17, 800.000, 241 SĐT, 41 khách. Tổng team row 11/22 đổi sang SUMIF theo cột B. Trĩ 3.307tr, Cô bé 3.264tr, tổng 6.571tr giữ nguyên. Hạn chế: KPI_thang không theo tháng, xem tháng 11 sẽ thấy KPI tháng 12 của 2 bạn.
- KẾ TOÁN Bao_cao_KT M17:M18 = IF(Mo_bang_team!C9>=1/12/2026;"Trĩ";"Tân trang"), A17:A18 tên tự đổi (Trĩ)/(Cô bé).
- 2 file tele Cai_dat: B4 theo tháng, B12 =ROUND(B11*0,35/B15), B13 =ROUND(B12*B14), B14 0,17/0,18, B15 800k/1,6tr.
- Kiểm: T12 Ngọc Anh DS Trĩ 58,5tr, Vân Anh 44,6tr; T11 vẫn Cô bé. T11 tổng DT hiện 6.158.928.000 (trước 6.168.928.000, lệch 10tr do dữ liệu nguồn, không do lần sửa này; cần xác minh).

## [2026-12-04 15:45] KPI tháng 12/2026
- Chủ đặt: team Trĩ 5 tỉ, ads 1,5 tỉ, 1.500 SĐT (giá kế hoạch 1tr/SĐT); team Cô bé chưa có KPI. KPI cá nhân Trĩ 480tr, Cô bé 550tr.
- TỔNG KPI_thang: row 11 = mục tiêu team Trĩ, row 12 = cộng KPI cá nhân Trĩ (4.040tr), row 22-24 thêm Hương, Huyền, Phạm Thương (Cô bé), row 25 team Cô bé = tổng cá nhân (5.202tr), row 27 tổng 2 team (10.202tr). Bao_cao B11:B14 trỏ row 27.
- Tháng 11 giữ nguyên: tab ẩn KPI_2026_11 (bản lưu), BC_2026_11 trỏ KPI_2026_11 (6.571tr). BC_* E7 giá Trĩ theo $W$2 (800k trước 12/2026, 1tr từ 12/2026). Cai_dat B12 tương tự.
- 17 file tele Cai_dat B11:B15 theo tháng (B8): từ 12/2026 KPI mới, trước đó giữ cũ. Trĩ 480tr = 168 SĐT/29 khách; Cô bé 550tr = 120 SĐT/22 khách.
- Chưa đụng: Hoàng Thu Thương (Trĩ 200tr + Cô bé 252tr), 2 file của bạn giữ KPI cũ, chờ chủ quyết.
- Hạn chế: tab Bao_cao chọn tháng 11 vẫn đọc KPI_thang (tháng 12); xem tháng 11 dùng BC_2026_11.
- [15:14] Chủ: KPI team Cô bé tạm = 0. KPI_thang row 25 = 0 (giá trị tĩnh), row 26 = cộng KPI cá nhân Cô bé tham khảo (5.202tr). Tổng công ty row 27 = 5 tỉ / 1.500 SĐT / 255 khách / ads 1,5 tỉ. KPI cá nhân Cô bé 550tr giữ nguyên.
- [15:30] Sắp lại KPI_thang theo khối: row 4-12 Trĩ (Thơm, Tâm, Hậu, Huệ, Lê, Nga, Ngọc Anh, Vân Anh, Thu Thương Trĩ), 13 cộng cá nhân Trĩ, 14 TỔNG TEAM TRĨ, 15-24 Cô bé (... Thu Thương Cô bé row 24), 25 cộng cá nhân Cô bé, 26 TỔNG TEAM CÔ BÉ = 0, 27 TỔNG CÔNG TY = C14+C26. Thu Thương Trĩ giá số 1tr (cũ 800k) -> 70 SĐT/12 khách.
- Bao_cao + BC_2026_12..BC_2027_06 P19:R38 đổi sang tra theo tên (bỏ hậu tố trong ngoặc) + dịch vụ cột B, fallback chỉ theo tên; không còn phụ thuộc thứ tự dòng. B14 = KPI_thang!E27. BC_2026_11 vẫn dùng KPI_2026_11 (tra vị trí cũ, không đụng).
- [16:00] Chủ bảo xóa 2 dòng tham khảo (cộng KPI cá nhân). KPI_thang giờ: 4-12 Trĩ, 13 TỔNG TEAM TRĨ, 14-23 Cô bé, 24 TỔNG TEAM CÔ BÉ (=0), 25 TỔNG CÔNG TY. Bao_cao/BC B11:B14 tự dời sang row 25.
- [16:10] Thêm row 15 'Đầu bill trung bình (doanh thu / khách đến)' vào Bao_cao + BC_2026_11..BC_2027_06: B=B13/B12 (mục tiêu), C=C13/C12 (thực tế), D=C-B, E=C/B. T12 mục tiêu 19,6tr, thực tế 23,19tr (118%); T11 thực tế 23,24tr.
- [2026-12-05 10:25] Mục tiêu đầu bill TB = 21tr: KPI_thang C27 (sửa ở đây). BC_2026_12..BC_2027_06 B15 = KPI_thang!$C$27; Bao_cao B15 = IF(tháng>=12/2026; C27; B13/B12). BC_2026_11 giữ B13/B12.
- [10:40] Mục tiêu khách đến T12 hạ còn 238: KPI_thang H13 = ROUND(C13/C27) (5 tỉ / bill 21tr), D13 = H13/G13 (~15,9%). Tổng công ty H25 = 238.

- [10:55 05/12] Đồng bộ đầu bill TB sang 3 file BÁO CÁO TEAM (Thơm, Dung, Nhung): Nguon!A1 lấy thêm ô B15 của BC_yyyy_mm (mục tiêu 21tr), thêm dòng 14 Bao_cao (B=Nguon!B15, C=DT/khách team, D chênh, E %). BÁO CÁO QUẢN LÝ TELE tự import, đã có dòng 15 (21tr, khách 238). Còn lệch: team Dung KPI vẫn cộng KPI cá nhân Cô bé (5,13 tỉ) trong khi TỔNG team Cô bé = 0, chờ chủ quyết.
- [10:47 05/12] Chủ chọn: giữ KPI cá nhân Cô bé (550tr/người), chỉ dòng TỔNG TEAM CÔ BÉ ở KPI_thang = 0. Không sửa gì thêm.
- [11:27 05/12] TỔNG DS_tele: thêm cột F 'SĐT Zalo' (định dạng text giữ số 0 đầu) và G 'Tên Zalo', chưa có dữ liệu. Các file khác không có bảng danh sách nhân sự nên không cần sửa.
- [11:29 05/12] Chủ bảo nhầm: đã XOÁ 2 cột Zalo ở TỔNG DS_tele (về lại A:E). Thêm đúng chỗ: file DANH SÁCH NHÂN SỰ TELESALE 1pQBB6T4ByYUInWXLmLI5nJkBrhrXoCj3BzmoDXqPkT0 tab NHAN_SU, cột M 'SĐT Zalo' (text), N 'Tên Zalo', đặt CUỐI bảng để không lệch cột script đồng bộ (J kết quả, L ID file).
- [11:52 05/12] NHAN_SU: mở khoá M2:N299 (thêm vào unprotectedRanges của protection 1279052890), tiêu đề M1:N1 vẫn khoá như các cột khác.
- [11:57 05/12] NHAN_SU: chuyển 2 cột Zalo sang B (SĐT Zalo), C (Tên Zalo). Script tìm cột theo tiêu đề nên an toàn; vùng mở khoá + định dạng có điều kiện tự dịch, đã đọc lại kiểm.
- [16:05 05/12] NHAN_SU: chèn cột E 'Đã có TK Fasterchat' (ô tích) cạnh Email. Các cột sau dịch 1: Dịch vụ F, Trạng thái G, Kết quả đồng bộ M, Loại HĐ N, Bảng riêng O. Mở khoá, tô màu tự dịch, đã đọc lại.

## [12:25 06/12] Cập nhật CP QC 3-6/12 vào TỔNG + CHI PHÍ T12
- Chi_phi_Tri A36:B39 (x1,25): 67.351.722 / 60.398.939 / 52.443.181 / 21.623.829 (6/12 tạm tính ~12h20). Chi_phi_Co_be A37:B39: 0 / 0 / 12.263.836 (page 3 + page 5, lần đầu chi T12).
- CHI PHÍ T12 Tri!B6:B9, Co_be!B7:B9 ghi số Meta thật.
- BC_2026_12: CP QC lũy kế 343.257.997 (22,9% trần, 118,2% so lũy kế KPI).
- Doanh thu 695.650.000 đứng yên vì KẾ TOÁN Nhap_tien mới nhập tới ngày 4/12, chưa có 5/12, 6/12.
- Chưa có job tự ghi chi phí hằng ngày (đã đề xuất cho chủ).
- [12:23 06/12] Tạo lịch r_fd535975be: 7h mỗi sáng tự ghi chi phí Meta hôm qua (x1,25) vào TỔNG Chi_phi_Tri/Co_be + CHI PHÍ T12, báo về chat web. Mức full.

## [10:10 08/12] Bảng LỊCH KHÁCH ĐẾN (1KGiljwouV0nwJDz-bOu7dWHs6v1YlFmyDSpCADyrxV8, tab Lich_khach_den) trống tháng 12
- Nguyên nhân: A6 chỉ IMPORTRANGE tab 'Tháng 11' của Dung + Thơm, trong khi lọc theo tháng hiện tại.
- Sửa: A6 đọc tab "'Tháng "&MONTH(TODAY())&"'!A3:U1100" của Dung, Thơm và thêm Nhung (mỗi nguồn IFERROR riêng, lọc ISNUMBER ngày). J2:J3 cũng theo tháng hiện tại.
- Kiểm: tháng 12 lên 72 khách (28 chốt, 20 fail), có lịch 8/12 đến 13/12. Tab Tháng 12 của Nhung đang trống.
- Lưu ý: sang tháng 1 bảng team phải có tab tên đúng "Tháng 1" thì lịch mới lên.

## [13:40 08/12] Bảng riêng Thanh Hải (1DjWr07…) - Nhap bị gõ đè số lên công thức
- Ô bị gõ tay: N17:P17, N19:O19, N20:O20, N23, Q26:R26, N28:P28, Q36:R36 (ngày 13/11 - 2/12).
- Đã trả lại công thức INDEX/MATCH từ KH_chi_tiet. Đọc lại: số khớp số gõ tay, riêng N17 gõ KH25175 nhưng KH_chi_tiet là KH25178.
- Lịch sử Drive chỉ có 2 tài khoản sửa file: nguyenthithanhhai903 và Tổng Kho điện máy PIXEL; Drive không cho biết theo từng ô.
- Bảng Team Dung tháng 12: các dòng Thanh Hải còn nguyên công thức.

## [13:50 08/12] Sửa công thức Team Dung T12 + bảng Nhung
- Team Dung 'Tháng 12': thêm lại T:U dòng 2, 6, 7; thêm lại N, O, P, R, T, U dòng 17 (KH39634) và 25 (KH39638). Đọc lại: ngày/giờ chuẩn hiện đủ.
- Nhung (1Z3S9h…) Nhap: C4/D4 trả về tiêu đề "Khách đến" / "Doanh thu (dịch vụ + khám)"; AR5 bỏ #REF! (N(O5)+N(P5)).
- Còn lại: Team Dung D23 mã "40295" thiếu chữ KH (Thanh Hải), chưa sửa.

## [22:50 08/12] Khoá lại toàn bộ (chủ chọn "khoá hết")
- 19 file tele (DS_tele): Nhap protectedRange 1526861260 chỉ chừa B5:B1100 (trước chừa cả N:AQ nên Hải gõ đè được).
- 3 bảng team (Dung/Thơm/Nhung): Tháng 12 thêm khoá thật N:R và T:U (editor katami + ketoan1); tab Tien khoá cả tab; Tháng 11 cột tiền và Bao_cao_thang đổi từ chỉ cảnh báo sang khoá thật, bỏ tele khỏi editor (Bao_cao_thang vẫn chừa B2).
- Chưa khoá: Lich_ngay, Doi_soat, Chung, Tiền xe (chưa rõ ai nhập). Lưu ý: tạo tab tháng mới phải khoá lại N:R, T:U.

## [16:45 09/12] Cho tele chen dong o 3 bang team (Dung, Thom, Nhung) - tab Thang 12
- Bo ham tung dong o N,O,P + cot tong (R o Dung/Nhung, Q o Thom) + T,U. Thay bang 1 ham MAP/ARRAYFORMULA dat o dong tieu de (N1, O1, P1, R1|Q1, T1, U1), tu tinh ca cot, dong chen vao tu co so.
- Khoa: dong 1 cua N:R va T:U khoa cung (chu + ke toan). Tu dong 2 tro xuong la khoa CANH BAO (warningOnly) de tele chen dong duoc. Id moi: Dung 1973209177/1195268065, Thom 801093590/467576457, Nhung 1691856694/1514765271.
- Cot No (Q Dung/Nhung, R Thom) van nhap tay.
- Doi chieu truoc/sau: tien khop 100% ca 3 bang. Thom dong 42, 43, 48 truoc thieu ham ngay/gio, nay tu co.
- Thang moi: copy tab thi ham o dong 1 di theo, chi can dat lai khoa dong 1 + khoa canh bao.
- [16:55 09/12] Dinh chinh: tab Tien bang team DA lay dung nguon (Nhap_doanh_thu tu dien tu Nhap_tien). Lan doc truoc IMPORTRANGE chua tai xong nen tien hien thap. Doc lai: Dung 280,3tr, Thom 881,9tr = khop Nhap_tien (tong 1.162,2tr). Khong doi nguon.

## [10/12] LỊCH KHÁCH ĐẾN: sửa tổng khách
- B2 cũ COUNTA(C6:C) đếm cả dòng ngăn cách ngày (91 = 78 khách + 13 dòng ngày). Đổi thành SUMPRODUCT(--(LEN(D6:D)>0)).
- A6 đọc 'Tháng m'!A1:U1100 thay vì A3: bảng Dung có khách ngay dòng 2 (KH26492 Nguyen Tna 1, 02/12, chốt 30tr) nên bị sót.
- Còn hỏi chủ: 35854 Trần Thị Hồng 04/12 là dòng hoàn tiền -30tr của kế toán, vẫn đang đếm là 1 khách FAIL.

## [12/12] KPI telesale tháng 12 theo bảng chủ gửi (tổng 6,81 tỉ; ads Cô bé 500tr tiền báo cáo)
- TỔNG KPI_thang viết lại (bản cũ ở tab ẩn KPI_thang_ban_cu_12-12). Trĩ Thơm 7 x 480tr = 3,36 tỉ; Dung Trĩ 1,75 tỉ (Thương 360, Thuỳ Dung 360, Bùi Hải 350, Khanh 360, Quỳnh Chi 160, Hương 160); Cô bé 1,7 tỉ (Nhung 375, Thanh Hải 375, Nguyệt 325, Huyền 325, Thuỳ Dung 150, Bùi Hải 150).
- Trĩ: CPQC = 35% DS, giá 1tr, ads team 1,5 tỉ chia theo DS. Cô bé: 500tr chia theo DS, giá 1,6tr. Khách = SĐT x CĐ (Trĩ 18%, Cô bé 17%).
- KPI = 0 (không có trong bảng chủ): Lê, Nga, Khánh Linh (đã nghỉ), Thu Thương (cả 2 file).
- Hương, Phạm Thương chuyển Trĩ từ 12/2026: DS_tele B20/B22 = Trĩ; Bao_cao + 8 tab BC cột B35/B37 dùng công thức theo tháng (T11 vẫn Cô bé). KẾ TOÁN Bao_cao_KT M20/M22 theo tháng.
- KẾ TOÁN Bao_cao_KT cột C: công thức theo tháng Mo_bang_team!C9 (T12 số mới, T11 giữ 6,171 tỉ). Tổng T12 trong bảng KT = 5,58 tỉ vì thiếu dòng Dung Trĩ, Bùi Hải Trĩ, Khanh, Quỳnh Chi (1,23 tỉ).
- File quản lý tự lấy qua Nguon_KPI, không phải sửa. File team không có ô KPI.
- Chờ chủ: Thu Thương KPI?; Dung/Bùi Hải 2 KPI có tách file Trĩ không; Long/Khanh/Chi chưa có trong DS_tele nên chưa đếm SĐT; tổng SĐT Trĩ từng tele 1.789 > team 1.500.

## [2026-12-12] Gộp 1 file cho tele chạy cả 2 dịch vụ (Thuỳ Dung, Bùi Hải)
- File tele: Cai_dat B4 = "Cả 2" từ 12/2026, KPI gộp (Dung 510tr/154 SĐT/28 khách, Hải 500tr/151/27), B23 = ngày bắt đầu chạy 2 DV (01/12). Từ B23, khách Trĩ tính là KPI chứ không còn là chéo.
- Xuat F2:G13 (2 file): từ B23 xuất DT và số khách Trĩ (dịch vụ khác "Tân trang") vào cột "chéo" để TỔNG tách DT theo dịch vụ (H43/H44) cho đúng. Riêng hàng 14-31 vẫn là công thức cũ (từ 12/2027 trở đi), sau này cần chép tiếp.
- TỔNG: Bao_cao + BC_2026_12..BC_2027_06, hàng 25 (Dung) và 31 (Hải): P:R cộng cả 2 dòng KPI_thang (Trĩ + Cô bé); D = giá/SĐT trộn theo SĐT KPI. KPI_thang vẫn tách 2 dòng/người để tính ngân sách.
- KẾ TOÁN Bao_cao_KT: Dung C5 510tr, Hải C9 500tr, M5/M9 để trống từ 12/2026 (tính mọi dịch vụ). Thêm dòng 24 Mai Thuỳ Khanh 360tr, dòng 25 Lê Thị Quỳnh Chi 160tr (team Dung, Trĩ). Tổng 6,81 tỉ (Dung 3,45 + Thơm 3,36).
- Còn mở: Long/Khanh/Chi chưa có trong DS_tele của TỔNG; KPI Thu Thương; SĐT Trĩ cá nhân 1.789 so với 1.500 của team.

## [2026-12-12] Thêm Long, Khanh, Chi vào TỔNG (nới bảng)
- TỔNG DS_tele A23:A25 = Nguyễn Duy Long (Thơm), Mai Thuỳ Khanh (Dung), Lê Thị Quỳnh Chi (Dung); chưa có file tele (C trống) nên SĐT/khách = 0, doanh thu lấy từ KT.
- Bao_cao + BC_2026_12..BC_2027_06: dùng dòng 39-40 (không chèn dòng vì file ngoài IMPORTRANGE cố định), $..$38 -> $40, H$19:H$40. Nhap_tu_tele nới tới 662.
- KT_mau_ten!A1 import Bao_cao_KT!A5:O26, lookup $22 (sửa lỗi mất Nga sau khi KT chèn 2 dòng).
- KẾ TOÁN SDT_nguon import Bao_cao!A19:C40.
- File quản lý Dung/Thơm/Nhung: Nguon mask i<=40, FILTER Nguon 19:40. File Dung: chèn 4 dòng, tổng $17:$31 (trước thiếu Hương, Thu Huyền, Phạm Thương). KPI team Dung 3,45 tỉ.
- 17:40: 3 bạn ĐÃ CÓ file riêng (ID ở NHAN_SU cột O). Đã điền DS_tele C23 Long 1bCAE2sc..., C24 Khanh 1sj-eEWx..., C25 Chi 1OXntC6a.... Nhap_tu_tele B573/B603/B633 đang #REF! chờ chủ bấm Cho phép truy cập. File Khanh tiêu đề "TELE -  (Trĩ)" (thiếu tên), Xuat T12 toàn "-".
- 17:45: KPI phòng 6,7 tỉ tách riêng: TỔNG KPI_thang!C36, Bao_cao + BC_2026_12 B13 = KPI_thang!C36; KẾ TOÁN Bao_cao_KT dòng 34. Dòng cộng cá nhân (6,81 tỉ) giữ nguyên.
- 17:50 đối soát toàn bộ: KPI cá nhân khớp 3 nơi (TỔNG, KT, Cai_dat 20 file tele). DT TỔNG 1.689,15tr = KT DS KPI 1.611,65tr + chéo/lạnh 77,5tr (đúng quyết định doanh-thu-tong-gom-ca-cheo-lanh). Sửa KT Bao_cao_KT F5:F26: điều kiện tháng cứng 11/2026 -> so với SDT_nguon!E1 (=IMPORTRANGE TỔNG Cai_dat!B4), lookup $20->$22. KT SĐT giờ 264 = TỔNG.
- 19:35: chủ chọn giữ số tele nhập cho Khách đến ở KPI toàn công ty; đổi nhãn A12 'Khách đến (bảng kế toán)' -> 'Khách đến (tele nhập)' ở Bao_cao + 8 BC_.
