---
type: report
created: 2026-12-12
tags: [meta-ads, tri, co-be, thang-12]
---
# Phân tích Meta Ads tháng 12/2026 (01/12 đến 12/12) - Trĩ và Cô bé

Chỉ đọc và đề xuất. Không có lệnh bật, tắt hay sửa ads nào được thực hiện.

## 0. Giới hạn dữ liệu (đọc trước)

**Lần chạy lại 18:56 ngày 12/12 (sau khi nghiệm thu chấm chưa đạt):** em đã tìm lại toàn bộ công cụ của worker này. Phiên chỉ có công cụ đọc, ghi và tìm file trong vault. Không có `meta_ads_insights`, `meta_media_totals`, `pos_sdt_theo_video`, không có Google Sheets, `javis_run_tool` hay `javis_task`. Vì vậy **điều kiện "số kéo thật từ MCP đến 12/12" vẫn chưa đạt được ở lượt này**. Đây là giới hạn của phiên worker này, không phải của Javis: job bảng media lúc 07:04 sáng nay vẫn gọi được hai tool Meta và POS. Lượt này em chỉ bổ sung được Campaign ID và act_ID tra từ các bản lệnh cũ (mục 6.4). Phần còn thiếu ghi ở mục 6.5.

Worker nền này **không có công cụ MCP nào gọi được**: không có `meta_ads_insights`, `meta_media_totals`, `pos_sdt_theo_video`, và không đọc được Google Sheets (bảng media, bảng kế toán Nhap_tien). Vì vậy **báo cáo này không phải số kéo trực tiếp lúc 12/12**. Em dựng lại từ các bản chốt đã lưu trong vault:

| Nguồn | Chốt lúc | Dùng cho |
|---|---|---|
| `bao-cao/meta-ads-dainam/2026-12-12-lenh-tri-co-be.md` và `2026-12-11-lenh-tri-co-be.md` | 22:33 ngày 11/12 | Chi theo adset 8 đến 11/12, SĐT theo POS |
| `memory/conversations/2026-12-11.md` | 22:37 đến 23:15 ngày 11/12 | Chi và SĐT theo tài khoản 10 và 11/12, lũy kế 1 đến 11/12 |
| `memory/agents/phan-tich-ads-meta/runs/2026-12-12.md` và hội thoại 11/12 | 07:02 ngày 12/12, 23:15 ngày 11/12 | Số theo mã video (bảng media, đã từ `meta_media_totals` và `pos_sdt_theo_video`) |
| `memory/conversations/2026-12-12.md` | 17:43 ngày 12/12 | Doanh thu, KPI, SĐT CRM (TỔNG và bảng kế toán) |
| `bao-cao/media-sheet/map-video-ad.json` | 12/12 | Post ID theo mã video |

Hậu quả cần biết:
- **Chưa có số chi của riêng ngày 12/12.** Lũy kế ngân sách chỉ tính tới hết 11/12.
- Số theo mã video là **cộng dồn từ lúc bài chạy lần đầu**, không phải riêng tháng 12 (CKT017, CFB032, TFB001 có chi từ tháng 11).
- **Không đọc lại được Nhap_tien**. Doanh thu dưới đây là số TỔNG và bảng kế toán do hội thoại 12/12 ghi lại, không phải số tele nhập.
- Chưa quét lại theo post ID trong lượt này. Mọi đề xuất tăng và nhân vì thế **chỉ là có điều kiện**: phải quét post ID (mọi tài khoản, kể cả ad đang tắt) trước khi làm.
- Campaign ID, link bài của nhiều adset không nằm trong các bản chốt. Chỗ nào thiếu em ghi "chưa tra được", không đoán.

Quy ước: **Meta** là tiền Meta thật. **Báo cáo** là Meta x 1,25 (cách tính của bảng TỔNG). Ngân sách tháng 12 (Trĩ 1,5 tỉ, Cô bé 500tr) là tiền báo cáo.

---

## 1. Tóm tắt

- **Trĩ: chạy nhanh hơn kế hoạch.** Hết 11/12 đã chi 537tr Meta = 671tr báo cáo, **44,8%** của 1,5 tỉ, trong khi thời gian mới qua 35,5% (11/31 ngày). Nhanh hơn tuyến tính khoảng 139tr báo cáo. Theo lộ trình dồn đầu tháng chủ chốt ngày 05/12 thì cũng nhỉnh hơn 17tr Meta.
- **Cô bé: chạy chậm.** Hết 11/12 chi 74,4tr Meta = 93tr báo cáo, **18,6%** của 500tr. Chậm so với tuyến tính khoảng 84tr báo cáo. Cần 16,3tr Meta/ngày từ 12/12, kế hoạch hiện chỉ khoảng 12tr/ngày, **thiếu 4,3tr/ngày**.
- **Giá SĐT vẫn cao ở cả hai mảng**: Trĩ 1,30tr Meta/SĐT, Cô bé 1,45tr Meta/SĐT (ngày 11/12, POS).
- **Chi phí QC trên doanh thu Trĩ đang vượt trần 35%** theo số TỔNG (khoảng 58%), nhưng doanh thu thu muộn nên chưa kết luận được. Cô bé khoảng 17%.
- **Video chủ lực chỉ có TFB001** (Trĩ, WIN). Cô bé gần như không còn bài sạch để nhân.

---

## 2. TRĨ

### 2.1 Theo mã video (bảng media, cộng dồn từ lúc chạy)

| Mã | Post ID | Chi Meta | Chi báo cáo (x1,25) | Mess | SĐT (POS) | Giá/SĐT Meta | Giá/SĐT báo cáo | Kết quả |
|---|---|---|---|---|---|---|---|---|
| TFB001 | 891648370695417_122146490019088670 | 48,66tr | 60,83tr | 103 | 55 | 0,885tr | 1,106tr | WIN (ngưỡng 1tr Meta) |
| TKT003 | 891648370695417_122147390697088670 | 5,26tr | 6,58tr | - | 2 | 2,63tr | 3,29tr | FAIL |
| TCA007 | chưa tra | 2,75tr | 3,44tr | - | 2 | 1,38tr | 1,72tr | FAIL |
| TCA006 | chưa tra | 2,72tr | 3,40tr | - | 1 | 2,72tr | 3,41tr | FAIL |
| TKT010 | chưa tra | 2,44tr | 3,05tr | - | 0 | - | - | FAIL |
| TDT013 | chưa tra | 1,36tr | 1,70tr | - | 0 | - | - | FAIL |
| TKT005 | chưa tra | 1,28tr | 1,60tr | - | 0 | - | - | FAIL |
| TCA009 | chưa tra | 0 | 0 | - | 0 | - | - | Vi phạm CS (bài bị từ chối), không nhân |

Nguồn: bảng media chốt 12:14 ngày 10/12 (các mã FAIL) và 07:02 ngày 12/12 (TFB001). Mess của mã nhỏ không có trong bản chốt.

**Cảnh báo lớn: phần lớn tiền Trĩ không gắn được vào video.** Bảng media chốt sáng 12/12 báo **248 ad đang tiêu, tổng 1.748,8tr (Meta, cộng dồn từ 01/11)** chưa có mã video, và **2.032 SĐT (từ 2.103 đơn, trong đó 67 đơn có tiền)** chưa ghép được video. Bảng TRĨ chưa có dòng mã cho các ad này. Nên bảng trên chỉ phủ khoảng 62tr trong 537tr chi Trĩ tháng 12. Cần gắn mã cho ad Trĩ tiêu lớn (đề xuất ở mục 6).

### 2.2 Theo nhóm quảng cáo (adset), 9 đến 11/12, tiền Meta, SĐT theo POS

Nguồn: lệnh 12/12 (chốt 22:33 ngày 11/12). Post ID chỉ có ở những dòng đã được ghi lại.

| Tài khoản (act_ID) | ID | 9-11/12 chi Meta | Báo cáo (x1,25) | SĐT | Giá/SĐT Meta | Ghi chú |
|---|---|---|---|---|---|---|
| Phil cổ 17 (act_2269393440097378) | CAMP 120252858010210306 (post 891648370695417_122137868343088670) | 7,20tr | 9,00tr | 11 | 0,65tr | Tốt nhất Trĩ. Đã đặt tăng 2,5 lên 3,0tr lúc 0h 12/12 |
| Sell Việt 1 (act_652291480750464) | adset 120254240053260418 | 2,92tr | 3,65tr | 5 | 0,58tr | Tốt. Đặt tăng 1,0 lên 1,2tr lúc 0h 12/12 |
| NHA (act_754676418612434) | adset 120252913714900551 | 3,07tr | 3,84tr | 4 | 0,77tr | Tốt. Đặt tăng 1,1 lên 1,3tr lúc 0h 12/12 |
| Đại Nam 1 (act_929548264994836) | adset 120249604163430178 | 6,73tr | 8,41tr | 4 | 1,68tr | Đắt. Đề xuất giảm 1,9 xuống 1,6tr |
| Đại Nam 1 (act_929548264994836) | adset 120249940747480178 (ad TFB001, post 891648370695417_122146490019088670) | 6,78tr | 8,48tr | 1 | 6,78tr | Lỗ rõ. Đề xuất giảm 2,4 xuống 2,0tr |
| NHA (act_754676418612434) | adset 120252877647990551 | 3,68tr | 4,60tr | 1 | 3,68tr | Giảm 1,3 xuống 1,0tr |
| Sell Việt 1 (act_652291480750464) | adset 120254240095660418 | 3,29tr | 4,11tr | 1 | 3,29tr | Giảm 1,2 xuống 1,0tr |
| Phil cổ 17 (act_2269393440097378) | adset 120253375367660306 | 2,39tr | 2,99tr | 0 | - | Giảm 0,8 xuống 0,6tr |
| Sell Việt 1 (act_652291480750464) | adset 120254362138380418 | 1,91tr | 2,39tr | 0 | - | Đề xuất TẮT (qua mốc 1tr, hôm nay 0 tin nhắn) |
| Phil cổ 12 (act_1111274493295688) | adset 120255173150500170 | 11/12: 2,56tr (8-10/12: 9,12tr / 10 SĐT) | 3,20tr (11/12) | 11/12: 0 | - | Giữ 3,0tr, chưa tăng |

### 2.3 Theo tài khoản, ngày 10 và 11/12 (tiền Meta / SĐT POS)

| Tài khoản | 11/12 Trĩ | Giá/SĐT Meta | Nhận xét |
|---|---|---|---|
| Phil cổ 17 | 10,54tr / 13 | 0,81tr | Tốt nhất |
| Sell Việt 1 | 11,22tr / 11 | 1,02tr | Sát ngưỡng WIN 1tr |
| NHA | 2,57tr / 2 | 1,29tr | Hơi cao |
| Phil cổ 12 | 5,79tr / 3 | 1,93tr | Cao |
| Đại Nam 1 | 7,21tr / 1 | 7,21tr | **Lỗ nhất** |
| BM Nam 2 | 1,30tr / 0 | - | Chi mà 0 SĐT |
| **Tổng Trĩ 11/12** | **38,99tr / 30** | **1,30tr** | ngày 10/12: 41,19tr / 32, 1,29tr |

---

## 3. CÔ BÉ

### 3.1 Theo mã video (bảng media, cộng dồn từ lúc chạy)

| Mã | Post ID | Chi Meta | Chi báo cáo (x1,25) | Mess | SĐT (POS) | Giá/SĐT Meta | Giá/SĐT báo cáo | Kết quả |
|---|---|---|---|---|---|---|---|---|
| CKT017 | 1383930441467016_122123612733498302 | 64,14tr | 80,17tr | 68 | 36 | 1,78tr | 2,23tr | Vi phạm CS (bài bẩn), 3 ad ở Sell Việt 1 vẫn ACTIVE |
| CFB032 | 1383930441467016_122125791813498302 | 22,44tr | 28,05tr | 33 | 14 | 1,60tr | 2,00tr | Vi phạm CS (bị từ chối 21:12 ngày 10/12) |
| CKT044 | 302962092907942_122263647404330922 | 2,91tr | 3,64tr | 8 | 3 | 0,97tr | 1,21tr | WIN (mẫu rất nhỏ) |
| CDT041 | 302962092907942_122262712970330922 | 2,55tr | 3,18tr | 3 | 2 | 1,27tr | 1,59tr | WIN (mẫu rất nhỏ) |
| CDT036 | chưa tra | 0,87tr | 1,08tr | 0 | 0 | - | - | Đang test |
| CDT039 | 1383930441467016_122126772969498302 | 0,80tr | 1,00tr | 0 | 0 | - | - | Vi phạm CS |
| CDT038 | 1383930441467016_122126770539498302 | 0,29tr | 0,37tr | 0 | 0 | - | - | Vi phạm CS |
| CFB018 | 273889455817153_122225119970359821 | chưa tra | chưa tra | - | 25 | chưa tính | chưa tính | Bài bị từ chối 06/12, bẩn |
| CKT045 | 1383930441467016_122129794449498302 | chưa tiêu | - | - | - | - | - | Bị từ chối ngay khi duyệt, bẩn |

Nguồn: bảng media chốt 07:02 ngày 12/12 cho chi và mess, 23:15 ngày 11/12 cho SĐT và kết quả. Ngưỡng WIN Cô bé trong bảng là 1,6tr Meta/SĐT. CKT017 và CFB032 lên SĐT nhờ bản đã chạy nhiều tuần, nhưng cả hai là bài bẩn nên **không được nhân, không tăng, không bật lại**.

Cô bé cũng bị thiếu như Trĩ: tiền ở ad chưa gắn mã (xem 2.1) không tách riêng được cho Cô bé. Chưa tra được các mã CTC001, CAD019, CTK024 (14 SĐT ở bản chốt 09/12) và các mã nhỏ khác, nên cột chi của chúng để trống.

### 3.2 Theo tài khoản, ngày 10 và 11/12 (tiền Meta / SĐT POS)

| Tài khoản | 11/12 Cô bé | Giá/SĐT Meta | Nhận xét |
|---|---|---|---|
| Sell Việt 1 | 4,69tr / 4 | 1,17tr | Ổn, nhưng đang chạy bản CFB032 (bài bị từ chối) |
| Phil cổ 17 | 2,83tr / 3 | 0,94tr | Tốt nhất Cô bé, nhưng nhóm 120253228280090306 chạy bài từng bị từ chối nên không tăng |
| Hoài Nam 09 (act_329694599068933) | 6,61tr / 3 | 2,20tr | **Lỗ**, 2 nhóm chạy post 302962092907942_122250680936330922 đã bị từ chối ngay tại tài khoản này |
| Phil cổ 14 | 0,39tr / 0 | - | Đã bị từ chối CKT017, CDT038, CDT039, CDT040, CDT042: ngừng đưa bài |
| **Tổng Cô bé 11/12** | **14,51tr / 10** | **1,45tr** | ngày 10/12: 11,58tr / 6, 1,93tr |

---

## 4. Đối chiếu doanh thu và chuyển đổi

**Nguồn và độ tin cậy.** Không đọc lại được tab Nhap_tien của file KẾ TOÁN. Số dưới đây là số **TỔNG và Bao_cao_KT do hội thoại 12/12 17:43 ghi lại**; doanh thu trong TỔNG lấy từ kế toán (chảy từ Nhap_tien), không phải số tele nhập. SĐT lấy từ **CRM page (TỔNG, nguồn TRỰC PAGE)**, không dùng số tele nhập.

| Chỉ số tháng 12 (đến 12/12) | Trĩ | Cô bé | Cả phòng |
|---|---|---|---|
| Doanh thu theo TỔNG | 1,152 tỉ | 537,1tr | 1,689 tỉ |
| Doanh thu theo bảng kế toán | chưa tách theo dịch vụ | chưa tách | 1,612 tỉ |
| SĐT theo CRM page | 468 | 50 | 518 |
| SĐT tele tự nhập (tham khảo, thiếu) | 247 | 17 | 264 |
| Khách đến (tele nhập / kế toán) | 65 / chưa tách | 23 / chưa tách | 88 / 83 |
| Chi QC lũy kế 1-11/12, báo cáo | 671tr | 93tr | 764tr |
| **CP QC / doanh thu** (chi tới 11/12, doanh thu tới 12/12) | **khoảng 58%** (58,3% theo TỔNG, tới 62% nếu phần chéo/lạnh nằm hết ở Trĩ) | **khoảng 17%** | khoảng 45% (TỔNG) hoặc 47% (kế toán) |
| Trần KPI | 35% | 35% | 35% |
| Giá SĐT báo cáo theo CRM (chi tới 11/12 chia SĐT tới 12/12) | 1,43tr | 1,86tr | - |

Chuyển đổi tính theo SĐT CRM:
- **Cả phòng: khoảng 16,0% (83/518, kế toán) đến 17,0% (88/518, tele nhập).** KPI là Trĩ 17%, Cô bé 18%.
- **Không tách được chuyển đổi theo dịch vụ một cách đáng tin.** 65 khách Trĩ / 468 SĐT = 13,9%, nhưng 23 khách / 50 SĐT Cô bé = 46% là vô lý vì khách đến trong tháng gồm cả SĐT nhận từ tháng 11 và CRM chưa chia theo tele. Luật chủ: chuyển đổi tháng chỉ tính SĐT nhận trong tháng. Cần số khách đến theo tháng nhận SĐT mới tính đúng.
- Chênh 77,5tr giữa TỔNG (1,689 tỉ) và kế toán (1,612 tỉ) là doanh thu chéo/lạnh, không phải lỗi.

Đọc kết quả:
- **Trĩ vượt trần 35% rất xa nhưng chưa phải kết luận lỗ**: dịch vụ này thu tiền muộn, tiền ads tháng 12 phần lớn chưa quay về doanh thu của chính SĐT đó, và doanh thu Trĩ T12 còn gồm khách từ SĐT tháng 11. Cần xem lại sau 25/12 hoặc tính theo tháng nhận SĐT.
- Cô bé thấp vì chi tiêu mới chạy 18,6% ngân sách, chưa phản ánh hiệu quả.

---

## 5. So với ngân sách tháng 12 (tiền báo cáo)

Mốc thời gian: hết 11/12 là 11/31 ngày = **35,5%**. Chưa có số 12/12.

| | Trĩ | Cô bé |
|---|---|---|
| Ngân sách tháng (báo cáo) | 1.500tr | 500tr |
| Đã chi 1-11/12 (Meta) | 537tr | 74,4tr |
| Đã chi 1-11/12 (báo cáo) | 671tr | 93tr |
| Tỉ lệ đã chi | **44,8%** | **18,6%** |
| Mức chi nếu chạy đều theo ngày | 532tr | 177tr |
| Chênh | **+139tr (nhanh)** | **-84tr (chậm)** |
| Còn lại | 829tr báo cáo | 407tr báo cáo |
| Cần mỗi ngày từ 12/12 (20 ngày) | 41,4tr báo cáo = 33,1tr Meta | 20,4tr báo cáo = **16,3tr Meta** |
| Mức chạy gần đây | 10/12: 41,2tr Meta, 11/12: 39,0tr | 10/12: 11,6tr, 11/12: 14,5tr |
| Kế hoạch sau lệnh 12/12 | khoảng 41,8tr Meta/ngày | khoảng 12tr Meta/ngày |
| Dự kiến cuối tháng | xem dưới | 314tr Meta = 393tr báo cáo (78,6%), **hụt khoảng 107tr** |

Trĩ cuối tháng: nếu giữ 41,8tr Meta/ngày cả 20 ngày thì chạm khoảng 1,716 tỉ báo cáo, **vượt 1,5 tỉ khoảng 216tr**. Nếu theo lộ trình chủ chốt (12-14/12 khoảng 41,8tr, 15-20/12 35tr, 21-25/12 31tr, 26-31/12 27tr) thì dừng ở khoảng 1,19 tỉ Meta = **1,49 tỉ báo cáo (99%)**, đúng trần. Vậy Trĩ **không cần đẩy thêm**; việc cần là **đúng hẹn giảm từ 15/12**.

**Kết luận:** Trĩ **nhanh** (và hợp lý vì chủ chủ định dồn đầu tháng). Cô bé **chậm rõ**, thiếu bài sạch nên không đẩy được, hụt dự kiến khoảng 107tr báo cáo nếu không có bài mới.

---

## 6. Kết luận và đề xuất

Đây là đề xuất để chủ quyết, không có lệnh nào đã thực hiện. Trước khi thực hiện lệnh tăng hoặc nhân nào phải quét lại theo post ID (mọi tài khoản, kể cả ad tắt). Vì chưa quét được trong lượt này, em không đưa bất kỳ lệnh nhân nào.

### 6.1 Top video nên tăng (có điều kiện)

| Hạng | Video / nhóm | Lý do | Điều kiện |
|---|---|---|---|
| 1 | **TFB001** (Trĩ, post 891648370695417_122146490019088670) và bài P1-A cùng page 1 891648370695417 | 55 SĐT, 0,885tr/SĐT Meta, WIN, bài sạch ở lần quét gần nhất | Bản ở Đại Nam 1 (adset 120249940747480178) lại 6,78tr / 1 SĐT, nên tăng ở tài khoản khác, không phải ở đây |
| 2 | **Phil cổ 17 CAMP 120252858010210306** (act_2269393440097378, post 891648370695417_122137868343088670) | 0,65tr/SĐT Meta, 11 SĐT trong 3 ngày | Đã đặt tăng lúc 0h 12/12. Nếu đã làm thì **chờ tới 0h 15/12** (cách ít nhất 72 giờ, tối đa +20%) |
| 3 | **Sell Việt 1 adset 120254240053260418** (act_652291480750464) và **NHA adset 120252913714900551** (act_754676418612434) | 0,58tr và 0,77tr/SĐT Meta | Cùng điều kiện 72 giờ, tối đa 2 lệnh tăng mỗi tài khoản mỗi ngày |
| Cô bé | **CKT044** và **CDT041** (post 302962092907942_122263647404330922 và 302962092907942_122262712970330922) | Hai bài WIN duy nhất của Cô bé, nhưng mới 3 và 2 SĐT | Chỉ chạy ở Hoài Nam 09, tài khoản chủ đã dặn không nhân, chủ tự quyết scale. Mẫu quá nhỏ nên chưa đề xuất tăng thêm |

### 6.2 Video nên tắt hoặc giữ nguyên, không tăng

- **Phải tắt (bài bị từ chối hoặc 0 SĐT sau 1tr):**
  - Hoài Nam 09 (act_329694599068933): adset 120250491464280590 và 120250491464270590 (post 302962092907942_122250680936330922 bị từ chối ngay tại tài khoản).
  - Phil cổ 16 3582: adset 120255283965990195 (CKT045, post 1383930441467016_122129794449498302). act_ID chưa tra được.
  - Sell Việt 1 (act_652291480750464): adset 120254362138380418 (Trĩ, 1,91tr / 0 SĐT).
  - CFB032 còn chạy: Sell Việt 1 adset 120254278395420418 (2,79tr / 1) và BM Nam 2 (act_1833785490600422) adset 120252684198100412 (2,76tr / 1), post 1383930441467016_122125791813498302 đã bị từ chối.
- **Giữ hoặc cắt, cấm tăng và nhân (bài bẩn):** CKT017 (3 ad ở Sell Việt 1 vẫn ACTIVE, 1,78tr/SĐT vượt ngưỡng 1,6tr), CFB032, CFB018, CDT038, CDT039, CDT040, CDT042, CKT045, TCA009.
- **Mã Trĩ FAIL, không đầu tư thêm:** TKT003, TCA006, TCA007, TKT010, TDT013, TKT005.
- Hoài Nam 09 adset 120250777829400590 (CDT036): trưa 12/12 tắt nếu đã chi từ 1tr mà vẫn 0 SĐT (11/12 mới 0,75 đến 0,87tr).

### 6.3 Tài khoản đang lỗ (so với ngưỡng giá SĐT trong bảng media: Trĩ 1tr, Cô bé 1,6tr Meta)

1. **Đại Nam 1 (act_929548264994836)**: Trĩ 7,21tr / 1 SĐT ngày 11/12, hai adset 6,73tr và 6,78tr trong 3 ngày chỉ ra 5 SĐT. Lỗ nặng nhất.
2. **Hoài Nam 09 (act_329694599068933)**: Cô bé 6,61tr / 3 SĐT (2,20tr/SĐT), phần lớn nằm ở bài từng bị từ chối.
3. **Phil cổ 12 (act_1111274493295688)**: Trĩ 5,79tr / 3 SĐT (1,93tr/SĐT), riêng 11/12 adset 120255173150500170 tiêu 2,56tr mà 0 SĐT.
4. **BM Nam 2 (act_1833785490600422)**: 1,30tr / 0 SĐT.
5. **Phil cổ 14**: ngừng, bị từ chối 5 bài trong 10-11/12.

Phil cổ 17 (0,81tr Trĩ, 0,94tr Cô bé) và Sell Việt 1 (1,02tr Trĩ) đang là hai tài khoản có lãi tương đối. Em không kết luận lỗ lãi theo tiền vì không có doanh thu theo tài khoản.

Lưu ý: không thể kiểm trạng thái cảnh báo Chất lượng tài khoản qua API, chủ đã nói chỉ Đại Nam 1 và NHA còn test được (10/12).

### 6.4 Ba việc nên làm ngay

1. **Tắt 6 adset đang chạy trên bài bị từ chối hoặc đã quá mốc mà 0 SĐT.**
   - **TẮT ADSET** Hoài Nam 09 (act_329694599068933): `120250491464280590` (camp `120250491413480590` "Hoài Nam 09 - page 4 - 21/11", ad `120250491464300590`) và `120250491464270590` (Campaign ID chưa tra được). Post 302962092907942_122250680936330922, page 302962092907942, link https://www.facebook.com/302962092907942_122250680936330922.
   - **TẮT ADSET** Sell Việt 1 (act_652291480750464): `120254278395420418` (camp `120254278395390418`, CFB032, post 1383930441467016_122125791813498302, page 1383930441467016, link https://www.facebook.com/1383930441467016_122125791813498302).
   - **TẮT ADSET** Sell Việt 1 (act_652291480750464): `120254362138380418` (Trĩ, 1,91tr / 0 SĐT). Campaign ID, Ad ID và post: chưa tra được, chủ mở theo adset ID.
   - **TẮT ADSET** BM Nam 2 (act_1833785490600422): `120252684198100412` (camp `120252474086030412` "Bm nam 2 - page 5 - 2/11 - Bản sao 2", ad `120252684198110412` CFB032, cùng post và link như trên).
   - **TẮT ADSET** Phil cổ 16 3582 (act_1016763086883037): `120255283965990195` (CKT045, post 1383930441467016_122129794449498302, link https://www.facebook.com/1383930441467016_122129794449498302). Campaign ID: chưa tra được.
   - Đang là số từ bản chốt 22:33 ngày 11/12: kiểm xem chủ đã tắt chưa (nhiều lệnh tối 11/12 chưa chắc đã làm).

2. **Giảm tiền lãng phí ở Trĩ, giữ nhịp ngân sách.**
   - **ADSET** Đại Nam 1 (act_929548264994836): `120249940747480178` (camp `120249940747440178`, ad TFB001 `120249940747490178`, post 891648370695417_122146490019088670) từ 2.400.000 xuống 2.000.000; `120249604163430178` (camp `120249604163420178`, ad `120249604163440178`, post 891648370695417_122145141189088670) từ 1.900.000 xuống 1.600.000.
   - **ADSET** NHA (act_754676418612434): `120252877647990551` (camp `120252877647980551`, ad `120252877647970551`, post 891648370695417_122145141189088670) từ 1.300.000 xuống 1.000.000.
   - **ADSET** Sell Việt 1 (act_652291480750464): `120254240095660418` (camp `120254240095670418`, ad `120254240095680418`, post 1363645636830786_122118369333506051) từ 1.200.000 xuống 1.000.000.
   - **ADSET** Phil cổ 17 (act_2269393440097378): `120253375367660306` (camp `120253035025790306`, ad `120253375367670306`, post 891648370695417_122145141189088670) từ 800.000 xuống 600.000.
   - Link bài: https://www.facebook.com/ + post ID ở trên. Page 891648370695417 (TRĨ 1) và 1363645636830786.
   - Đây là lệnh giảm, không vướng quy tắc 72 giờ. Nhớ **đúng hẹn giảm theo lộ trình từ 15/12** (35tr Meta/ngày) để Trĩ không vượt 1,5 tỉ.

3. **Bù thiếu 4,3tr/ngày của Cô bé bằng bài sạch, từng bài một.**
   - Lên 1 bài test ở NHA (act_754676418612434), camp ABO mới, 500.000/ngày, post `273889455817153_122195240672359821` (page 273889455817153). Quét lại post ID trước khi lên. Bài 2 (`302962092907942_122260454012330922`) và bài 3 (`273889455817153_122224983986359821`) chỉ lên sau khi bài 1 được duyệt, mỗi bài một lần.
   - Nếu bài bị từ chối thì dừng test Cô bé ở NHA, vì tài khoản này còn gánh Trĩ.
   - Bên nội dung cần quay thêm clip kiểu bác sĩ giải đáp: không hình vùng kín, không hình trước sau, không lời cam kết.
   - Nếu không có thêm bài sạch, Cô bé hụt khoảng 107tr báo cáo.

### 6.5 Việc cần cho lần phân tích sau (để số thật hơn)

- Chạy lại báo cáo này ở môi trường có MCP Meta, POS và Sheets để có số 12/12, Campaign ID, post ID của từng adset, và tách doanh thu theo dịch vụ từ Nhap_tien. Đã thử lại hai lần ở worker nền quyền `mcp-read`, cả hai lần phiên đều không có tool MCP. Cách chắc chạy được: giao việc cho trợ lý "Chuyên viên phân tích Ads Meta" ngay trong khung chat (phiên chat có MCP), hoặc giao việc nền giống job bảng media 07:04 (job đó gọi được `meta_media_totals` và `pos_sdt_theo_video`). Còn thiếu cụ thể: chi riêng 12/12, Campaign ID của adset `120250491464270590`, `120254362138380418`, `120255283965990195`, chi theo video cho 248 ad Trĩ chưa gắn mã, doanh thu Nhap_tien tách Trĩ và Cô bé.
- Gắn mã media cho các ad Trĩ tiêu lớn đang ở danh sách chưa ghép (248 ad, 1.748,8tr cộng dồn), nếu không không biết video Trĩ nào đang kéo tiền.

---

## 7. Kiểm tra số liệu

- Báo cáo = Meta x 1,25: 537 x 1,25 = 671,25; 74,4 x 1,25 = 93. Khớp bản chốt 11/12.
- Tỉ lệ thời gian: 11/31 = 35,5% (hết 11/12). Mức chi đều theo ngày: 1.500 x 11/31 = 532tr; 500 x 11/31 = 177tr.
- Mức cần mỗi ngày: (1.500 - 671,25)/20 = 41,4tr báo cáo = 33,1tr Meta; (500 - 93)/20 = 20,4tr báo cáo = 16,3tr Meta. Khớp bản chốt 11/12.
- Tổng chi 11/12 theo tài khoản: Trĩ 10,54 + 11,22 + 7,21 + 5,79 + 2,57 + 1,30 = 38,63tr, so với 38,99tr trong bản chốt (lệch 0,36tr, chưa rõ nguồn, có thể do tài khoản nhỏ hoặc làm tròn). Cô bé 2,83 + 4,69 + 6,61 + 0,39 = 14,52tr, khớp 14,51tr.
- SĐT 11/12 Trĩ theo tài khoản: 13 + 11 + 1 + 3 + 2 + 0 = 30, khớp.
- Chưa đối chiếu được: chi lũy kế theo tài khoản với tổng 537tr và 74,4tr (không có bản chốt theo tài khoản của tháng).
- Không đọc được: `meta_ads_insights`, `meta_media_totals`, `pos_sdt_theo_video`, bảng media, Nhap_tien, CRM page.
