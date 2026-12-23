---
type: report
created: 2026-12-23
tags: [media, tri, vpcs, meta-ads]
---

# Phân tích 11 bài Trĩ bị Meta Ads từ chối

Cách làm: tải 11 video, cắt khung hình 2 giây/lần thành bảng ảnh, xem hết từng bảng, phóng to các khung nghi vấn, đọc caption đầy đủ (lấy lại bản không cắt 200 ký tự). Chưa nghe lời thoại (máy không có whisper), chỉ đọc phụ đề in trên hình. File làm việc ở `/tmp/rej/`.

Phân loại:
- **A** khoả thân / khám nhạy cảm (mông, hậu môn, bệnh nhân tư thế khám, hình giải phẫu trông như thật)
- **B** gợi dục (tay/dụng cụ/biểu tượng chỉ vào vùng kín, tư thế nằm dạng chân, mảng che mờ ở háng)
- **C** máu me / đồ hoạ (hình lâm sàng thật, bệnh phẩm, máu, dụng cụ)
- **D** sức khoẻ (chữ ngầm nói người xem đang bị bệnh, trước/sau, cam kết kết quả cực đoan, cảnh đau đớn)

Độ tin: **chắc** / **khả năng cao** / **đoán**.

Lưu ý chung: tất cả video là quay dọc 720x1280, có phụ đề in sẵn và logo "BÁC SĨ TOÀN ĐIỀU TRỊ TRĨ" (riêng TCA009 có logo "ĐẠI NAM"). Hầu hết các bài có cảnh phòng mổ với bệnh nhân **nằm tư thế sản khoa (lithotomy): hai chân gác cao, phủ khăn vàng, bác sĩ ngồi/đứng giữa hai chân**. Đây là mẫu lặp lại nhiều nhất.

**Phát hiện quan trọng:** bài `891648370695417_122138907165088670` và `1363645636830786_122094763209506051` là **cùng một file video** (md5 trùng) và cùng caption, nhưng Meta xử khác nhau: bài đầu bị gắn nhóm Nudity + mã 2490468, bài sau chỉ mã 2490468, không có nhóm.

---

## 1. 1363645636830786_122116417749506051

- Ngày: 2026-11-05, dài 3:25 (204,8 giây)
- Meta: **Sexual, gợi dục** ("posing, gestures or symbols suggesting genitals")

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-3:22 (gần như cả video) | Một **vòng tròn che mờ dạng chấm** đè lên vùng mổ giữa hai chân bệnh nhân đang gác cao (khăn vàng) | B |
| 0:00-0:14, 0:28-1:50, 1:56-2:18, 2:24-2:46, 2:58-3:22 | Tay đeo găng của bác sĩ thao tác trong/dưới vòng che mờ | B |
| 0:24-0:26 | Bác sĩ cầm bút đốt điện ngay vùng mổ | B/C |
| 0:16-0:20, 2:20-2:22, 2:30-2:56 | Bệnh nhân nằm, mặt che mờ dưới tấm khăn dựng lều | A nhẹ |
| Phụ đề nhiều lần | "m**" (máu) | C nhẹ |

- Caption: nhẹ ("30 phút", "không đau", "không nghỉ dưỡng", "bảo hành trọn đời"). Không thấy câu nói người xem đang bị bệnh.
- Nhận định: mảng che mờ đặt đúng vùng háng, có tay thò vào, máy dễ đọc thành "biểu tượng ám chỉ bộ phận sinh dục". Việc che mờ có thể làm tình hình tệ hơn chứ không đỡ hơn. Độ tin: **khả năng cao**.

## 2. 891648370695417_122140978797088670

- Ngày: 2026-09-25, dài 4:19 (259,3 giây)
- Meta: **Sexual, gợi dục**

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-0:08, 0:24-0:30, 0:42-0:54, 1:06-1:14, 1:26-1:32, 1:40-1:42, 1:54-1:56, 2:24-2:36, 2:50-2:54, 3:38-3:46, 3:56-4:00 | Bệnh nhân tư thế dạng chân gác cao, khăn vàng; bác sĩ ngồi giữa hai chân nhìn xuống, tay ở vùng tầng sinh môn | B |
| Xen kẽ phần còn lại | Bệnh nhân nằm, mặt dưới khăn dựng lều | A nhẹ |
| 1:12 | Phụ đề "cái vùng nhạy cảm" | B/D |
| 2:36-2:46 | Phụ đề "cái vùng hậu môn ấy", "đau nhức nó ẩm ướt", "ngứa ngáy" | D |
| Rải rác | Phụ đề "sa niêm mạc trực tràng độ 4" | D |

- Không có mảng che mờ, không lộ da vùng kín. Lỗi nằm ở tư thế + vị trí tay bác sĩ lặp lại hơn 10 lần.
- Caption rủi ro (D): "ANH EM BỊ TRĨ...", "ANH EM ĐANG SA BÚI, CHẢY MÁU, ĐAU RÁT" (nói thẳng người xem đang bị bệnh).
- Độ tin: **khả năng cao** (tư thế dạng chân + tay ở tầng sinh môn).

## 3. 891648370695417_122145458127088670

- Ngày: 2026-11-08, dài 1:28 (87,9 giây)
- Meta: **Sexual, gợi dục**

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-0:08, 0:14, 0:20-1:26 | Phỏng vấn chị N.T.Lan (50 tuổi, Quảng Ninh, mặt che mờ, mặc đồ kín). Chị cầm biển "Bs.TOÀN TRỊ KHÔNG ĐAU" gắn trên **một cây que trắng dài dựng đứng từ vùng đùi/lòng** | B (đoán) |
| 0:10-0:12 | Tư thế dạng chân, tay găng bác sĩ thò dưới khăn giữa hai chân | B |
| 0:22 | Bác sĩ đeo đèn trán cúi vào vùng chân phủ khăn | B |

- Caption: nhẹ ("MỘT CHÚT DỄ THƯƠNG..."). Không có câu D rõ.
- Nhận định: bài ít lỗi nhìn thấy nhất trong nhóm gợi dục. Hai ứng viên: (1) cảnh dạng chân 0:10-0:12 và 0:22 dù rất ngắn; (2) cây que trắng dựng đứng từ lòng người phụ nữ có thể bị máy đọc thành hình dương vật. Độ tin: **đoán**.

## 4. 891648370695417_122138907165088670

- Ngày: 2026-08-31, dài 1:35 (95,2 giây)
- Meta: **Nudity** ("visible genitals, buttocks, anus, person undergoing sensitive exam") + mã 2490468

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-0:04, 0:34-0:38 | Máy tính bảng hiện **ảnh lâm sàng thật** (xám) của búi trĩ sa ở hậu môn, thấy rõ mông; phụ đề "búi trĩ của em to như bông hoa súp lơ" | A |
| 0:06-0:16, 0:42-0:52, 1:16-1:34 | Mổ tư thế dạng chân, khăn vàng, bác sĩ giữa hai chân | A/B |
| Xen kẽ | Bệnh nhân nằm, mặt dưới khăn | A nhẹ |

- Caption rủi ro (D): "máu đỏ cả giấy", "lòi ra ngoài, phải dùng tay đẩy vào", "CÒN CỐ CHỊU ĐẾN BAO GIỜ?".
- Độ tin: **chắc** (ảnh hậu môn thật khớp đúng câu "visible buttocks, anus").

## 5. 1363645636830786_122094763209506051

- Ngày: 2026-10-03, dài 1:35
- Meta: **chỉ mã 2490468**, không có nhóm
- **Cùng file video và cùng caption với bài số 4** (md5 trùng). Thời điểm và lỗi y hệt bài 4: ảnh hậu môn thật ở 0:00-0:04 và 0:34-0:38 (A), cảnh mổ dạng chân (A/B).
- Độ tin: **chắc** là cùng nguyên nhân như bài 4. Việc Meta chỉ ghi 2490468 không có nhóm cho thấy mã 2490468 nhiều khả năng cũng là lỗi nội dung (khoả thân/nhạy cảm) nhưng ghi thiếu nhóm.

## 6. 891648370695417_122138655717088670

- Ngày: 2026-08-28, dài 1:34 (93,7 giây)
- Meta: **Nudity** ("genitals, buttocks, anus, nipples or genital outline through clothing")

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:14-0:20 | Hình 3D giải phẫu trông như thật, mặt cắt mông/hậu môn; 0:20 là cận cảnh mô hồng | A |
| 0:24-0:44 | Sơ đồ giải phẫu hậu môn có chú thích | A |
| 0:50-1:08 | Lưới hình "Trĩ độ 1-4" | A |
| 1:12 | Hình 3D màu cam "(trĩ ngoại)" | A |
| 0:28-1:12 | Bác sĩ Toàn làm cử chỉ ngón tay (chụm, khoanh tròn) phía trên các hình | B (đoán) |
| 1:14-1:32 | Nền phía sau có bệnh nhân phủ khăn trên bàn mổ | A nhẹ |
| 1:14 | Phụ đề "nếu bạn đang có những dấu hiệu" | D |

- Caption rủi ro (D): tiêu đề "BẠN ĐANG BỊ LOẠI NÀO?".
- Nhận định: không có ảnh thật nhưng hình giải phẫu 3D/sơ đồ cho thấy hình dạng mông và lỗ hậu môn, đủ để máy đọc thành "buttocks, anus". Độ tin: **khả năng cao**.

## 7. 891648370695417_122139272445088670

- Ngày: 2026-09-05, dài 1:12 (72,0 giây)
- Meta: **Health (thể chất/tinh thần) + Violent/graphic** (không chi tiết)

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-1:10 (cả video) | Góc nhìn trong phòng mổ: bác sĩ đứng cạnh hai chân bệnh nhân gác cao phủ khăn vàng; **mép phải khung hình luôn có vùng mổ màu da bị làm mờ** | C/A |
| Phụ đề vàng | "XỬ LÝ 2 BÚI TRĨ, KHOẢNG 20 PHÚT", "CAM KẾT", "MỘT CÁI GẠC VÀO TRONG LÒNG HẬU MÔN", "HẸP HẬU MÔN VỀ SAU", "BỆNH NHÂN HOÀN TOÀN" | D/C |

- Caption rủi ro (D): tiêu đề "CHỈ KHOẢNG 20 PHÚT...", "SA BÚI - CHẢY MÁU - ĐAU RÁT, ĐỪNG CỨ CỐ CHỊU!".
- Nhận định: phần graphic nhiều khả năng đến từ vùng mổ (dù đã làm mờ) xuất hiện suốt video + chữ "gạc vào trong lòng hậu môn". Phần Health có cả chữ trên hình lẫn caption nói người xem đang bị. Độ tin: **khả năng cao**.

## 8. 1363645636830786_122096613543506051

- Ngày: 2026-10-06, dài 1:14 (74,2 giây)
- Meta: **Health** + mã 2490468

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:02-0:12 | Bác sĩ cầm miếng gạc có **búi trĩ vừa cắt** (làm mờ, màu hồng có chấm tối); phụ đề "đây cái búi trĩ của em", "rất là to nhá", "triệt mạch rồi" | C |
| 0:12-0:14 | Phụ đề "anh cam kết cái búi trĩ điểm 11 giờ là **100% sẽ khỏi**" | D |
| Phần còn lại | Bệnh nhân mặt che mờ nằm trên giường; phụ đề "17 năm chả chịu đi", "15 phút" | D nhẹ |

- Caption rủi ro (D): "CHẤM DỨT 17 NĂM CHỊU ĐỰNG TRĨ CHỈ TRONG 15 PHÚT", "cam kết chắc chắn 100% sẽ khỏi", "hoàn toàn không có cảm giác đau đớn".
- Nhận định: đây là bài mà **chữ (caption + phụ đề) có khả năng thật sự là nguyên nhân Health**: cam kết 100% khỏi là loại tuyên bố kết quả cực đoan Meta cấm. Mã 2490468 có thể từ cảnh bệnh phẩm. Độ tin: chữ D **chắc** là rủi ro; bệnh phẩm C **khả năng cao**.

## 9. 1363645636830786_122094765135506051

- Ngày: 2026-10-03, dài 1:20 (80,0 giây)
- Meta: **Violent/graphic** (không chi tiết)

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:02, 0:10-0:18, 0:20-0:24 | **Cận cảnh gạc có mẩu mô/máu tối màu** (bệnh phẩm), giảm màu nhưng vẫn nhận ra rõ | C |
| 0:24-1:18 | Bác sĩ vẫn cầm miếng gạc trong khung hình | C |
| 0:26-0:30 | Phụ đề "cam kết là 100% không được tái phát" | D |
| Rải rác | Phụ đề "anh nhét vào cái med hậu môn của em", "đại tiện ra m** này", "không có chảy m** đâu" | C/D |

- Caption: nhẹ.
- Độ tin: **chắc** (bệnh phẩm rõ nhất trong 11 bài, khớp đúng nhóm graphic).

## 10. 891648370695417_122147839995088670 (mã media TCA009)

- Ngày: 2026-12-04, dài 1:18 (77,9 giây)
- Meta: **Health** (không chi tiết)

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:04-0:06, 0:58 | Cận cảnh gạc có bệnh phẩm (3 búi trĩ + polyp), làm vỡ hạt, ám tím | C |
| Gần cả video | Bác sĩ cầm gạc; góc phải dưới có mảng trắng làm mờ lớn (thân bệnh nhân) | C/A |
| 0:40-0:46 | **Sticker hoa hồng** đè lên vùng mổ | B |
| Phụ đề | "bảo hành cho em những cái búi trĩ", "đi cắt xong lại tái lại", "anh sử dụng những cái kim" | D nhẹ |

- Caption: nhẹ, có câu miễn trừ và #PolypHauMon. Không thấy câu nói người xem đang bị bệnh.
- Nhận định: caption không phải nguyên nhân chính. Nhóm Health nhiều khả năng do **hình ảnh** (bệnh phẩm, vùng mổ che mờ). Độ tin: **khả năng cao**.

## 11. 1363645636830786_122099526657506051

- Ngày: 2026-10-10, dài 0:59 (59,0 giây)
- Meta: **chỉ mã 2490468**, không có nhóm

| Thời điểm | Thấy gì | Loại |
|---|---|---|
| 0:00-0:02 | **Ảnh lâm sàng thật** (xám, chấm halftone) của búi trĩ; phụ đề "Bỏ qua video này nếu như ... CẢ ĐỜI" | A |
| 0:04-0:05 | Người đàn ông ngồi nhăn mặt, tay ôm đùi (đau đớn) | D |
| 0:06 | Điện thoại hiện hình lâm sàng | A |
| 0:12-0:28, 0:36 | Mổ tư thế dạng chân, tay bác sĩ gần vùng mông phủ khăn | A/B |
| 0:38 | Bệnh nhân nằm trên bàn | A nhẹ |
| 0:40 về sau | Bác sĩ nói trước máy; phụ đề "đại tiện ra m**", "khối thịt phồng hậu môn" | D/C |

- Caption rủi ro (D): "ĐỪNG ĐỂ BỆNH TRĨ HÀNH HẠ BẠN CẢ ĐỜI", "búi trĩ xoắn vào nhau như bông súp lơ", "không gây đau đớn".
- Độ tin: **khả năng cao** (ảnh hậu môn thật ngay khung đầu, giống bài 4/5).

---

## Tổng hợp

### Mẫu hình ảnh lặp lại

| Mẫu | Số bài (trên 11) | Bài | Nhóm Meta liên quan |
|---|---|---|---|
| Tư thế mổ dạng chân gác cao, khăn vàng, bác sĩ giữa hai chân | 7 rõ (+2 gián tiếp) | 1, 2, 3, 4, 5, 7, 11; gián tiếp 6 (nền), 10 (thân bệnh nhân mờ) | Sexual, Nudity |
| Vùng háng/vùng mổ bị che mờ, chấm, sticker | 3 | 1 (vòng chấm), 7 (mờ), 10 (sticker hoa + mờ) | Sexual, Graphic, Health |
| Bệnh phẩm trên gạc | 3 | 8, 9, 10 | Graphic, Health |
| Ảnh lâm sàng thật hậu môn/búi trĩ | 3 (2 video khác nhau) | 4, 5 (cùng video), 11 | Nudity, 2490468 |
| Hình giải phẫu 3D/sơ đồ mông, hậu môn | 1 | 6 | Nudity |
| Đồ vật dựng đứng ở lòng người (que biển) | 1 (đoán) | 3 | Sexual |
| Cảnh đau đớn | 1 | 11 | (2490468) |

### Chữ (caption/phụ đề) có phải nguyên nhân Health không?

| Bài bị Health | Chữ rủi ro | Hình rủi ro | Kết luận |
|---|---|---|---|
| 7 (122139272445) | Caption "SA BÚI - CHẢY MÁU - ĐAU RÁT, ĐỪNG CỨ CỐ CHỊU!", phụ đề "CAM KẾT" | Vùng mổ suốt video | Cả hai, chữ có thể là một phần |
| 8 (122096613543) | Caption + phụ đề "cam kết 100% sẽ khỏi", "17 năm... chỉ 15 phút" | Bệnh phẩm 0:02-0:12 | **Chữ nhiều khả năng là nguyên nhân thật** |
| 10 (TCA009) | Caption nhẹ, có miễn trừ | Bệnh phẩm, vùng mổ mờ | Hình là chính, chữ không đáng kể |

Câu nói người xem đang bị bệnh ("Anh em bị trĩ", "Bạn đang bị loại nào", "đang sa búi chảy máu", "còn cố chịu đến bao giờ", "hành hạ bạn cả đời") có ở khoảng 5 bài (2, 4/5, 6, 7, 11), nhưng các bài đó phần lớn bị nhóm khác (Sexual/Nudity), nên chữ không phải lý do duy nhất. Cam kết "100% khỏi / không tái phát" trong phụ đề có ở 2 bài (8, 9).

### Điểm bất thường

- Cùng một video (bài 4 và 5) bị gắn Nudity ở page Viện Quân Y nhưng chỉ mã 2490468 ở page Đại Nam. Cách ghi nhóm của Meta không nhất quán; mã 2490468 nên coi như lỗi nội dung thật.
- Bài 3 (122145458127) bị Sexual dù gần như chỉ là phỏng vấn mặc kín. Lý do là đoán: cảnh dạng chân 0:10-0:12, 0:22 hoặc cây que biển dựng đứng ở lòng.
- Che mờ/sticker vùng háng (bài 1, 10) không giúp qua duyệt; ở bài 1 vòng chấm che mờ có tay thò vào còn có thể chính là "symbol suggesting genitals".

### Gợi ý cho media (chưa kiểm chứng, chỉ là suy ra từ phân tích)

1. Bỏ hẳn cảnh tư thế dạng chân gác cao, thay bằng cảnh bác sĩ nói chuyện/phòng mổ góc rộng không thấy chân bệnh nhân.
2. Bỏ cảnh gạc bệnh phẩm (kể cả đã làm mờ) và ảnh lâm sàng thật.
3. Không che mờ/sticker vùng háng, cắt hẳn đoạn đó.
4. Bỏ chữ "cam kết 100% khỏi / không tái phát" ở phụ đề và caption; tránh câu nói người xem đang bị bệnh.
