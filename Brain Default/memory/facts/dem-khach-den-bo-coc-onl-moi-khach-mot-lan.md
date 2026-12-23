---
type: decision
provenance: user
origin: javis-learned
created: 2026-11-12
updated: 2026-11-12
source: chat 2026-11-12 (61e4be66)
---
User đã chốt sửa cách đếm khách đến trong `Bao_cao_KT` và 14 file cá nhân (lệnh "Sửa cả 2", 12/11/2026).

- Bỏ các ca cọc online chưa đến phòng khám (ô ghi "CỌC ONL" hoặc tương đương) khỏi số khách đến.
- Một khách chỉ được đếm một lần trong tháng, dù cọc trước rồi đến chốt sau.
- Khách chéo/lạnh vẫn không tính vào số khách đến của dịch vụ chính; chỉ cộng vào cột DS chéo/lạnh.

Số liệu trước khi sửa (chưa đúng): team Dung Cô bé tháng 11 tính đến 12/11 báo 39 khách đến, chuyển đổi 20,2%. Sau khi đếm đúng: 34 khách, 17,6%, dưới mốc KPI 18%. [[conversations/2026-11-12]]

**Vì sao:** cọc online không phải khách đã đến, và đếm trùng làm tỉ lệ chuyển đổi bị thổi phồng, khiến đánh giá tele sai.
**Áp dụng:** mọi báo cáo chuyển đổi và khách đến tháng này phải đếm theo quy tắc trên. Khi làm tiếp, kiểm tra lại các ca trùng tên tele (ví dụ khách ghi "Bùi Thị Hải+ Nguyễn Thị Thanh Hải") và báo cho user trước khi đổi.

**Cập nhật 2026-11-12 (khách chung 2 tele):** dòng Tong_hop có dấu "+" ở cột TELE (vd Kh 25115 "Bùi Thị Hải+ Nguyễn Thị Thanh Hải") là khách chung: mỗi tele có tên trong dòng nhận 1/2 doanh số (bill + cọc), 1/2 XN, 0,5 khách đến, 0,5 khách FAIL. User chốt: "chia đôi doanh thu, mỗi người 0,5 khách". Đã áp ở Bao_cao_KT, DS_theo_ngay (file KẾ TOÁN) và 2 file cá nhân Bùi Thị Hải, Thanh Hải. 12 file tele còn lại chưa áp.

**Cập nhật 2026-11-12 (doanh số không cộng cọc):** user chốt doanh số/doanh thu = Tổng bill (DT + XN+GĐVC), KHÔNG cộng cọc; cọc chỉ điền để theo dõi. Đã áp ở KẾ TOÁN (Bao_cao_KT, DS_theo_ngay) và 2 file cá nhân Bùi Thị Hải, Thanh Hải. Đã rà và bỏ ở cả 14 file tele; TỔNG, báo cáo quản lý tự kéo theo; sheet team vốn không cộng cọc.
**Vì sao:** cọc chưa phải tiền dịch vụ đã thực hiện. **Áp dụng:** mọi công thức doanh số mới chỉ lấy cột L Tong_hop.
