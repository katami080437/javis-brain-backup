---
type: report
created: 2026-12-05
source: Meta Graph API (insights theo ad 1-29/11, trạng thái ad, ad cùng post ở 7 TK) + POS shop TTT 1022122809 ghép SĐT theo ad_id + bảng media tab CÔ BÉ (cột V, AC). Lấy lúc ~23:50 5/12.
---

# Lệnh bật lại Cô bé ngày 6/12 (~20tr/ngày Meta)

Số "7 ngày" = 22-28/11 (tuần cuối trước khi tắt), "tháng" = 1-29/11. Giá = giá SĐT theo tiền Meta.

## ĐIỀU KIỆN TRƯỚC KHI BẬT
Mọi ad Cô bé đang báo WITH_ISSUES "Trang chưa được đăng" (mã 2446095). Phải đăng lại Page 3 (273889455817153), Page 4 (302962092907942), Page 5 (1383930441467016) trước, không thì bật camp cũng không chạy. Page 6 (405776069292039) không cần vì không bật bài nào của page này.

## A. BẬT LẠI, NHÓM SẠCH (post không có ad bị từ chối, video 0 VPCS) - 9,8tr
Bật camp, rồi TẮT các nhóm ghi "tắt nhóm" trong cùng camp.

1. Via 2025 2 (act_1393094349060329) | camp 120252661679860463 "Via 2025 2 - page 3 - 12/11" | adset 120252661679880463 | ad 120252661679870463 | post 273889455817153_122196323876359821 | 7 ngày 5,60tr/7 SĐT (800k), tháng 13,43tr/11 | 800.000 → 1.200.000
2. Sell Việt 1 (act_652291480750464) | camp 120253987627480418 "Sell việt 1 - page 5 - 19/11 - Bản sao" | adset 120253987627510418 | ad 120253987627520418 CKT017 | post 1383930441467016_122123612733498302 | 8,40tr/9 (933k) | 1.200.000 → 1.600.000. Tắt nhóm 120254052145870418 (6,94tr/2) và 120254052145880418 (6,94tr/3).
3. Via 2025 2 | camp 120252511630050463 "Việt ads 2 - page 4 - 1/11 - Bản sao" | adset 120252511630120463 | ad 120252511630060463 | post 302962092907942_122257831550330922 | 7,00tr/6 (1,17tr), tháng 22,30/17 | 1.000.000 → 1.300.000
4. Phil cổ 12 (act_1111274493295688) | camp 120255033093960170 "Phil cổ 12 - page 3 - 21/11 - Bản sao" | adset 120255033094040170 | ad 120255033094000170 | post 273889455817153_122225119970359821 (CFB018) | 6,69tr/7 (956k) | 1.000.000 → 1.300.000. Tắt nhóm 120255033094020170 (cùng post, 6,69tr/1) và 120255033094030170 (CTK024, post bị từ chối ở Via 2025 2).
5. Phil cổ 12 | camp 120254632273190170 "Phil cổ 12 - PAGE 3 - 30/10 - Bản sao" | adset 120254868548480170 | ad 120254868548500170 | post 273889455817153_122196323876359821 | 5,60tr/4 (1,40tr), tháng 13,92/10 | giữ 800.000. Tắt nhóm 120254868548490170 (7,00tr/3) và 120254632273270170 (10,92tr/3).
6. BM Nam 2 (act_1833785490600422) | camp 120252474086030412 "Bm nam 2 - page 5 - 2/11 - Bản sao 2" | adset 120252684198100412 | ad 120252684198110412 CFB032 (WIN) | post 1383930441467016_122125791813498302 | 2,22tr/2 (1,11tr) | 800.000 → 1.000.000
7. BM Nam 2 | cùng camp 120252474086030412 | adset 120252474086070412 | ad 120252474086040412 CTV008 | post 1383930441467016_122122456875498302 | 5,60tr/4 (1,40tr) | giữ 800.000
8. Via 2025 2 | camp 120252490449850463 "Việt ads 2 - page 4 - 1/11 - Bản sao 3" | adset 120252490449840463 | ad 120252490449860463 | post 302962092907942_122255582822330922 | 7 ngày 8,40tr/3 (2,8tr) nhưng tháng 26,88/19 (1,41tr) | 1.200.000 → 1.000.000
9. Sell Việt 1 | camp 120254052188640418 "MUA - Sell việt 1 - page 5 - 19/11 - Bản sao 2" | adset 120254052188720418 | ad 120254052188700418 CKT017 | post 1383930441467016_122123612733498302 | 4,62tr/3 (1,54tr) | giữ 800.000

## SỬA 00:05 6/12: chủ chốt KHÔNG bật bài/video từng bị từ chối (sợ chết TK)
- Bỏ toàn bộ nhóm B cũ (CTV007 Đại Nam 1, CDT005 x2 Phil cổ 12, CTC021 BM Nam 2): video từng bị VPCS ở bài khác. Không bật lại, để nguyên trạng thái tắt.
- Nhóm A đã kiểm thêm theo video_id ở 9 TK (Phil12, V252, SV1, BM2, HN09, ĐN1, Via26, Phil17, NHA): 0 ad bị từ chối. Video: 1435397111504152, 1478836134192481, 1092833606903988, 976888665069977, 1444605667303920, 1182633721109249, 874496639083089.
- BM Nam 2 camp 120252474086030412: bật camp xong TẮT nhóm 120252601996450412 (CTC021).

## C. NHÂN Ở SELL VIỆT 1 (act_652291480750464) cho đủ ~20tr - 9,4tr (chỉ post + video sạch)
14. Post 273889455817153_122196323876359821 (Danh tính: Page 3) | 3 nhóm x 1.200.000
15. Post 273889455817153_122225119970359821 CFB018 (Danh tính: Page 3) | 2 nhóm x 1.200.000
16. Post 302962092907942_122257831550330922 (Danh tính: Page 4) | 2 nhóm x 1.200.000
17. Post 1383930441467016_122125791813498302 CFB032 (Danh tính: Page 5) | 1 nhóm x 1.000.000

Tổng A + C: ~19,2tr ngân sách, thực chi ~17-18tr Meta.

## KHÔNG BẬT
- Post 302962092907942_122250680936330922 (Phil cổ 12 camp 120254752472810170, Hoài Nam 09 camp 120250491413480590): có ad 120250491413490590 bị từ chối ở Hoài Nam 09.
- CTV007, CDT005, CTC021 (camp 120249798671470178, 120254897685590170): video từng VPCS.
- CTK024 post 273889455817153_122225498948359821 (camp 120255017629450170 và nhóm 120255033094030170): 3 ad bị từ chối ở Via 2025 2.
- CFB027 post 273889455817153_122225740178359821 (camp 120255042169690170): bị từ chối ở Via 2026 1, 6,17tr/1.
- Via 2025 2 camp 120252699604530463 (post 122258870750330922), 120252700579000463 và 120252463034270463 (post 122253721226330922): post có ad bị từ chối.
- BM Nam 2 camp 120252668649230412 (page 6): 3,7tr/0 SĐT.
- Via 2026 1 camp 120249682338100426: TK đã bị vô hiệu hoá.

## SỬA 00:50 6/12: bỏ adset 120252490449840463 (Via 2025 2, post 302962092907942_122255582822330922)
- Meta CHƯA từ chối: không có ad_review_feedback, 8 ad cùng video 874496639083089 (Via 2025 2 + 7 ad Phil cổ 12) không ad nào DISAPPROVED.
- Lịch sử: 00:43 6/12 Ronald Giron bật lại, ad chuyển "Đang chờ xử lý" (đang duyệt lại), 00:44 bị chuyển về Không hoạt động (PAUSED) trước khi duyệt xong.
- Caption nhạy cảm ("Tiểu Eva", "Cắt môi bé thẩm mỹ", "Thu hẹp", "ngại gần gũi... vợ chồng"), cùng kiểu với CTC001 từng bị từ chối vì nội dung tình dục. Bỏ để an toàn TK.
- Bù 1,0tr: nhân thêm 1 nhóm post 273889455817153_122196323876359821 ở Sell Việt 1 (Danh tính Page 3) x 1.000.000. Tổng giữ ~19,2tr.

## BỔ SUNG 00:55 6/12: ads Cô bé SẠCH đã tắt TRƯỚC 29/11 (ngoài danh sách cũ)
Quét toàn bộ ~990 ad Cô bé ở 9 TK, loại post/video có ad bị từ chối hoặc VPCS trên bảng media, loại video 874496639083089. Còn 3 chỗ đáng bật:
1. Sell Việt 1 | CBO camp 120250676356090418 "KHTN Sell việt 1 page 4 27/6 - Bản sao" (camp + adset đang ACTIVE, NS camp 1.200.000) | adset 120250676356140418 | ad 120250676356110418 (đang PAUSED) | post 302962092907942_122232095906330922 | 1-3/11: 3,05tr / 10 SĐT (305k), tắt từ 4/11 | bật ad, giữ 1.200.000
2. Sell Việt 1 | CBO camp 120253634097360418 "KHTN Sell việt 1 page 4 31/10 - Bản sao 2" (NS camp 1.000.000) | adset 120253634097380418 | ad 120253634097370418 (PAUSED) | cùng post | 31/10-3/11: 3,52tr / 7 (503k) | bật ad, giữ 1.000.000
3. Đại Nam 1 | camp 120249467310490178 "đại nam 1 page 3 - 1/11" | adset 120249467382880178 | ad 120249467382890178 (PAUSED) | post 273889455817153_122196323876359821 | 1-9/11: 7,60tr / 7 (1,09tr) | bật ad, giữ 1.000.000
Tổng +3,2tr. Bù lại: nhân ở Sell Việt 1 bớt còn post 273889455817153_122196323876359821 x 2 nhóm, CFB018 x 2, post 302962092907942_122257831550330922 x 2, CFB032 x 1 (bỏ 2 nhóm nhân của post page 3). Tổng giữ ~19-20tr.
Lưu ý: SĐT POS chỉ có từ 31/10, số SĐT tháng 9-10 của ad (1) không đếm được.

## SỬA 01:00 6/12 - BẢN CHỐT (thay mọi phần trên)
Lỗi trước: chỉ lọc effective_status DISAPPROVED, sót ad bị từ chối hiện dạng WITH_ISSUES mã 2490468 ("Không thể bật quảng cáo bị từ chối"). Quét lại 52 ad dùng các post/video được chọn theo cả mã này.
Loại thêm:
- Post 302962092907942_122232095906330922 (video 789022183853480): ad 120250676356130418, 120250675951570418 ở Sell Việt 1 bị từ chối (2490468). Không bật ad 120250676356110418, 120253634097370418.
- Post 302962092907942_122257831550330922 (video 1092833606903988): ad 120252490377840463 ở Via 2025 2 bị từ chối (2490468). Không bật adset 120252511630120463, không nhân.

BẬT LẠI (8,5tr):
1. Via 2025 2 | camp 120252661679860463 | adset 120252661679880463 | post 273889455817153_122196323876359821 | 800.000 → 1.200.000
2. Sell Việt 1 | camp 120253987627480418 | adset 120253987627510418 CKT017 | 1.200.000 → 1.600.000 (tắt nhóm 120254052145870418, 120254052145880418)
3. Sell Việt 1 | camp 120254052188640418 | adset 120254052188720418 CKT017 | giữ 800.000
4. Phil cổ 12 | camp 120255033093960170 | adset 120255033094040170 CFB018 | 1.000.000 → 1.300.000 (tắt nhóm 120255033094020170, 120255033094030170)
5. Phil cổ 12 | camp 120254632273190170 | adset 120254868548480170 | post 273889455817153_122196323876359821 | giữ 800.000 (tắt nhóm 120254868548490170, 120254632273270170)
6. BM Nam 2 | camp 120252474086030412 | adset 120252684198100412 CFB032 | 800.000 → 1.000.000 (tắt nhóm 120252601996450412 CTC021)
7. BM Nam 2 | cùng camp | adset 120252474086070412 CTV008 | giữ 800.000
8. Đại Nam 1 | camp 120249467310490178 | adset 120249467382880178 | ad 120249467382890178 (bật ad) | post 273889455817153_122196323876359821 | giữ 1.000.000

NHÂN Ở SELL VIỆT 1 (11,2tr):
- Post 273889455817153_122196323876359821 (Page 3) x 3 nhóm x 1.200.000
- Post 273889455817153_122225119970359821 CFB018 (Page 3) x 3 nhóm x 1.200.000
- Post 1383930441467016_122125791813498302 CFB032 (Page 5) x 2 nhóm x 1.000.000
- Post 1383930441467016_122122456875498302 CTV008 (Page 5) x 2 nhóm x 1.000.000

Tổng ~19,7tr.

## SỬA 14:20 6/12 - TẮT vì post dính VPCS
Quét theo post ID lúc 14:20:
- Post Page 3 273889455817153_122196323876359821: ad P12 120254632273230170 bị từ chối sáng 6/12 (Sức khoẻ thể chất và tinh thần).
- Post Page 5 1383930441467016_122122456875498302 (CTV008): ad SV1 120254278395400418 bị từ chối sáng 6/12.
- Post Page 3 273889455817153_122225498948359821: bẩn từ 22/11 (3 ad V252 bị từ chối) nhưng P12 adset 120255033094030170 vẫn chạy.

TẮT:
1. P12 act_1111274493295688 camp 120254632273190170 "Phil cổ 12 - PAGE 3 - 30/10 - Bản sao" (cả camp: adset 120254632273270170, 120254868548490170, 120254868548480170)
2. P12 camp 120255297275180170 "Phil cổ 12 - page 3 - 21/11 - Bản sao 2" (cả camp, 3 nhóm nhân)
3. V252 act_1393094349060329 camp 120252661679860463 "Via 2025 2 - page 3 - 12/11" adset 120252661679880463
4. ĐN1 act_929548264994836 camp 120249467310490178 "đại nam 1 page 3 - 1/11" adset 120249467382880178
5. P12 camp 120255033093960170 adset 120255033094030170 (post _122225498948359821), giữ 2 nhóm CFB018 còn lại
6. SV1 act_652291480750464 camp 120254278395390418 adset 120254278395470418 và 120254278395440418 (CTV008), giữ 2 nhóm CFB032
7. BM2 act_1833785490600422 camp 120252474086030412 adset 120252474086070412 (CTV008), giữ adset 120252684198100412 CFB032
Cắt khoảng 13tr ngân sách/ngày.

## SỬA 19:20 6/12 - CFB018 bị từ chối
Ad P12 120255297294620170 (post Page 3 273889455817153_122225119970359821, CFB018) bị từ chối 19:12 6/12. Lệnh 14:20 đã được làm.
TẮT:
1. P12 act_1111274493295688 camp 120255297294600170 "Phil cổ 12 - page 3 - 21/11 - Bản sao 3" (cả camp, 3 nhóm x 1.200.000)
2. P12 camp 120255033093960170 "Phil cổ 12 - page 3 - 21/11 - Bản sao" (cả camp: adset 120255033094040170 1.300.000, 120255033094020170 1.000.000)
Cắt 5,9tr. Cô bé còn CFB032 (3tr) + CKT017 (2,4tr) = 5,4tr/ngày.
