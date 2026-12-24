---
type: report
created: 2026-12-24
updated: 2026-12-24
tags: [report, ads, test-vung, tri, via-2026-3]
---

# Test vùng TKT033 trên Via 2026 3 (24-25/12/2026)

> Tài khoản: Via 2026 3 (act_1663879691884665)
> Chiến dịch: Via 2026 3 - TRĨ 1 - 24/12 - TEST VÙNG (ID 120254212663930270), ABO, 3 adset x 700.000đ/ngày
> Bài test: TKT033, post 891648370695417_122137868343088670, video 1026246100213363 (dùng chung cho cả 3 adset, chỉ khác địa lý)
> Giờ viết báo cáo: 23:42 ngày 24/12/2026

## 1. Tình trạng dữ liệu

- Ngày 24/12/2026: ĐỦ số, Meta đã kết sổ ngày (báo cáo viết lúc 23:42).
- Ngày 25/12/2026: CHƯA CÓ SỐ (ngày chưa xảy ra). Mục này sẽ trống cho tới khi chạy lại tool sau 25/12. Khuyến nghị cuối báo cáo là tạm thời, dựa trên 1 ngày chạy; chủ nên để chạy đủ đêm 25/12 rồi quyết.
- Chi phí trong báo cáo là tiền Meta thật (API insights). Khi đối chiếu với bảng "CHI PHÍ ADS TỔNG" cần nhân 1,25.

## 2. Số 24/12/2026 (ngày đầu test)

Nguồn: Meta Ads Insights cấp adset, breakdown theo adset_id. SĐT lấy từ Pancake POS theo mã video (pos_sdt_theo_video, khoảng 24-25/12 ra TKT033 = 2 SĐT). Vì cả 3 adset dùng CHUNG một post, SĐT được quy về adset theo attribution Meta (onsite_conversion.lead = 2 trên "17 tỉnh xa"); hai nguồn khớp nhau.

| Vùng (adset) | Chi (Meta thật) | Reach | Click link | Mess started (7d) | SĐT (Meta attr + POS) | Giá/mess | Giá/SĐT |
|---|---|---|---|---|---|---|---|
| Hà Nội (120254212673540270) | 786.788đ | 4.882 | 25 | 0 | 0 | - | - |
| 7 tỉnh gần (120254212663950270) | 801.159đ | 4.851 | 25 | 1 | 0 | 801.159đ | - |
| 17 tỉnh xa (120254212673550270) | 847.194đ | 3.274 | 50 | 6 | 2 | 141.199đ | 423.597đ |
| **TỔNG** | **2.435.141đ** | 13.007 | 100 | **7** | **2** | 347.877đ | 1.217.571đ |

Ghi chú:
- Hà Nội và 7 tỉnh gần chạm trần 700k ngân sách (chi 786-801k do Meta khoanh chi vượt nhẹ, đúng trong hạn 25% của Meta cho ABO).
- 17 tỉnh xa chi 847k (vượt cao hơn), reach thấp hơn (3.274) nhưng clicks và actions nhiều hơn hẳn: Meta đang đẩy hiển thị cho đối tượng dễ chuyển đổi hơn.
- "onsite_conversion.lead" chỉ hiện ở "17 tỉnh xa" (2 lead) và trùng đúng 2 SĐT POS trong khoảng 24-25/12 cho mã TKT033 -> đủ căn cứ gán cả 2 SĐT về vùng xa.

## 3. Số 25/12/2026

CHƯA CÓ SỐ. Sẽ cập nhật sau 23h00 ngày 25/12/2026 bằng cách gọi lại:
- meta_ads_get `120254212663930270/insights` level=adset, time_range `2026-12-25..2026-12-25`.
- pos_sdt_theo_video since=2026-12-25 until=2026-12-25.

## 4. So sánh chi phí và hiệu quả (24/12)

Chi tiền đều nhau (~786-847k), chênh dưới 8%, nên so KPI gần như so trực tiếp:

- **17 tỉnh xa** hơn hẳn: 6/7 mess và 2/2 SĐT đến từ đây. Giá mess 141k RẤT rẻ so với ngưỡng Trĩ ~300k, giá SĐT 424k cũng chấp nhận được cho ngày đầu. Click cao gấp đôi 2 adset còn lại (50 vs 25) -> bài TKT033 phù hợp với tệp tỉnh xa.
- **7 tỉnh gần**: chi gần bằng, mess chỉ 1, SĐT 0. Có khả năng bùng mess ngày 25/12 nhưng hiện chưa có dấu hiệu.
- **Hà Nội**: 25 click, 0 mess, 0 SĐT. Reach cao nhất nhưng không chuyển hoá. Hợp với luật đã biết của Trĩ: tệp Hà Nội mắc, cạnh tranh nặng, giá inbox cao.

## 5. Khuyến nghị (tạm thời, dựa trên 1 ngày)

Tất cả là ĐỀ XUẤT; chủ quyết định sau khi có số 25/12.

### 5.1. Để 3 adset chạy trọn 25/12
Chi phí dự kiến tối đa ~2,5tr thêm cho 25/12, không đáng kể so với trần Trĩ tháng 12 (1,4-1,5 tỉ Meta). Chạy trọn ngày 25/12 rồi mới chốt sẽ tránh quyết định dựa trên 1 ngày (quá sớm với adset "nguội" như Hà Nội).

### 5.2. Sau 25/12 - kịch bản theo kết quả 2 ngày

- Nếu "17 tỉnh xa" tiếp tục dẫn (>=5 mess, >=1 SĐT): GIỮ, cân nhắc tăng 20% ngân sách lên 840k/ngày, nhưng CHỈ sau 72 giờ kể từ lần đặt gần nhất (adset set 23/12 lúc 14:36 -> hợp lệ tăng từ 26/12 14:36). Mỗi tài khoản chỉ 2 lệnh tăng/ngày, nên nhớ xếp lượt.
- Nếu "7 tỉnh gần" đến 25/12 vẫn <=1 mess và 0 SĐT: TẮT ADSET 120254212663950270.
- Nếu "Hà Nội" đến 25/12 vẫn 0 mess, 0 SĐT: TẮT ADSET 120254212673540270.

Lệnh mẫu để chủ thao tác (CHƯA thực hiện, chờ số 25/12):

- TẮT ADSET: Page TRĨ 1 (891648370695417), TK Via 2026 3 (act_1663879691884665), Camp 120254212663930270 (TEST VÙNG), Adset ... , bài TKT033 post 891648370695417_122137868343088670.
- TĂNG NGÂN SÁCH ADSET: cùng page/TK/camp, adset 120254212673550270 "17 tỉnh xa", từ 700.000đ -> 840.000đ/ngày, +20%.

### 5.3. Rủi ro cần theo dõi
- Via 2026 3 đã bị Meta chú ý trong tháng này (xem bộ nhớ via-2026-1-bi-vo-hieu-hoa-03-12 cùng loạt). Nếu xuất hiện ad bị từ chối ở TKT033 trên bất kỳ tài khoản nào -> dừng mọi lệnh scale, giữ hoặc cắt theo luật bài bẩn.
- Reach "17 tỉnh xa" chỉ 3.274 dù chi cao hơn: tệp hẹp hơn 2 vùng kia. Nếu tăng ngân sách phải canh frequency không vượt 2 trong 2-3 ngày.

## 6. Kiểm chứng số liệu

- Tổng chi 3 adset 24/12 = 2.435.141đ (786.788 + 801.159 + 847.194). Khớp với chi cấp camp.
- SĐT POS cho TKT033 khoảng 24-25/12 = 2 (sdt_tat_ca), trùng đúng 2 "onsite_conversion.lead" Meta ghi trên adset "17 tỉnh xa" -> gán vùng hợp lệ.
- Chưa có lệnh nào thực hiện trong Meta; mọi dòng ở mục 5 chỉ là đề xuất.

## 7. Phần còn thiếu

- Số 25/12 (chưa xảy ra). Chạy lại báo cáo sau 23h ngày 25/12.
- Doanh thu: 2 SĐT 24/12 là POS "sdt_tat_ca" chưa có đơn tiền thật (sdt_co_tien = 0). Khi có bill thật, cập nhật giá SĐT có tiền và CP QC/doanh thu theo luật đang áp dụng (chi phí Meta x1,25 trên doanh thu kế toán).
