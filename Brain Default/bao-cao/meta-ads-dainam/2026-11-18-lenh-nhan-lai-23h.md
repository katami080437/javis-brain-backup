# Lệnh nhân lại sang tài khoản sống (lập 22:55 ngày 18/11/2026)

> **HỦY, KHÔNG LÀM THEO N1 đến N7 (22:55 ngày 18/11).** Bảng media (tab CÔ BÉ, cột Kết quả) ghi CTV008 = FAIL (3 SĐT, 2,49tr/SĐT), CKT014 = FAIL (0 SĐT), CKT017 và CFB018 = Đang test (0 SĐT). Lệnh này chọn theo đơn Meta 1 ngày ở Hoài Nam 03 và 04, không đối chiếu SĐT trong bảng media. Clip WIN theo bảng là CDT005 (5 SĐT, 1,31tr/SĐT) và CTV007 (6 SĐT, 1,31tr/SĐT). Lệnh nhân lại phải làm lại theo hai clip này.

Lý do: Hoài Nam 03 (act_1231737714021675) và Hoài Nam 04 (act_682929672887648) bị khóa (DISABLED, ADS_INTEGRITY_POLICY). Hôm nay hai tài khoản chi 14,3tr, ra 9 đơn Meta ghi nhận. Cô bé mất khoảng 14tr/ngày so với mục tiêu 35-40tr.

Nguồn dữ liệu: Meta Graph API đọc lúc 22:45 đến 22:55 ngày 18/11. "Đơn" là đơn Meta ghi nhận, chưa đối chiếu POS từng ad. Mẫu chỉ 1 ngày.

## Điều kiện đã kiểm
- Cả 6 post dưới đây KHÔNG có ad nào DISAPPROVED hay WITH_ISSUES ở bất kỳ tài khoản nào (đã quét 10 tài khoản sống + 2 tài khoản khóa).
- Không tài khoản sống nào đang chạy 6 post này (mỗi post chỉ có 1 ad ở tài khoản đã khóa), nên không chồng ad.
- Cả 6 ad nguồn đều là ABO (ngân sách ở adset, 800k/ngày), campaign OUTCOME_ENGAGEMENT, adset tối ưu CONVERSATIONS, tính phí IMPRESSIONS.
- Ad ở tài khoản khóa không copy được. Tạo ad mới từ post ID ở tài khoản đích, giữ nguyên tương tác của post.

## Danh sách lệnh (tất cả cấp ADS, tạo mới, ABO, trạng thái ban đầu: đặt lịch bắt đầu 00:00 ngày 19/11)

| # | Clip | Tài khoản đích | Page | Post (link) | Ngân sách adset mới | Destination | Đối tượng |
|---|---|---|---|---|---|---|---|
| N1 | CTV008 | Phil cổ 17 (act_2269393440097378) | Page 4 Thái Thanh Thủy 302962092907942 | https://www.facebook.com/302962092907942_122260860344330922 | 800k | MESSENGER | Nữ 30-45, tỉnh như nguồn (không có Hà Nội) |
| N2 | CTV008 | Phil cổ 12 (act_1111274493295688) | Page 4 | cùng post N1 | 800k | MESSENGER | như N1 |
| N3 | CKT014 bản a | Phil cổ 12 (act_1111274493295688) | Page 3 273889455817153 | https://www.facebook.com/273889455817153_122225073080359821 | 500k | MESSAGING_INSTAGRAM_DIRECT_MESSENGER | Nữ 29-47 |
| N4 | CKT014 bản b | Phil cổ 12 (act_1111274493295688) | Page 3 | https://www.facebook.com/273889455817153_122225069300359821 | 500k | MESSAGING_INSTAGRAM_DIRECT_MESSENGER | Nữ 29-47 |
| N5 | CKT014 Page 5 | BM Nam 2 (act_1833785490600422) | Page 5 1383930441467016 | https://www.facebook.com/1383930441467016_122123341143498302 | 500k | MESSENGER | Nữ 30-46 |
| N6 | CKT017 (thử) | BM Nam 2 (act_1833785490600422) | Page 5 | https://www.facebook.com/1383930441467016_122123612733498302 | 300k | MESSENGER | Nữ 30-46 |
| N7 | CFB018 (thử) | Phil cổ 12 (act_1111274493295688) | Page 3 | https://www.facebook.com/273889455817153_122225119970359821 | 300k | MESSAGING_INSTAGRAM_DIRECT_MESSENGER | Nữ 29-47 |

Tổng ngân sách mới: 3,7tr/ngày (chỉ bù được khoảng 1/4 phần mất).

Tỉnh thành chung cho nguồn Hoài Nam 03 (N3 đến N7): Quảng Ninh, Vĩnh Phúc, Hà Nội, Hải Dương, Hưng Yên, Nam Định, Hải Phòng. Nguồn CTV008 (N1, N2): Bắc Ninh, Quảng Ninh, Vĩnh Phúc, Hải Dương, Hưng Yên, Bắc Giang, Nam Định, Hải Phòng, Thái Nguyên. Vị trí hiển thị: giữ như nguồn (facebook, instagram, audience_network, threads). Location types: frequently_in, home, recent.

## Nguồn tham chiếu (ở tài khoản đã khóa)

| # | Ad nguồn | Adset nguồn | Camp nguồn | Tài khoản nguồn | Số liệu hôm nay |
|---|---|---|---|---|---|
| N1, N2 | 120250616508720559 | 120250616508730559 | 120250616242160559 | Hoài Nam 04 | chi 0,88tr, 2 đơn |
| N3 | 120247016038580187 | 120247016038590187 | 120247016038570187 | Hoài Nam 03 | chi 0,93tr, 1 đơn |
| N4 | 120247016146320187 | 120247016146310187 | 120247016038570187 | Hoài Nam 03 | chi 0,99tr, 1 đơn |
| N5 | 120247016009930187 | 120247016009920187 | 120247015983320187 | Hoài Nam 03 | chi 0,91tr, 1 đơn |
| N6 | 120247015983310187 | 120247015983300187 | 120247015983320187 | Hoài Nam 03 | chi 0,87tr, 1 đơn |
| N7 | 120247024260350187 | 120247024260340187 | 120247016038570187 | Hoài Nam 03 | chi 0,90tr, 1 đơn |

## Việc phải kiểm trước khi tạo (em chưa kiểm được)
1. Tài khoản đích có quyền dùng Page 3, Page 4, Page 5 hay chưa (em chưa đọc promoted_object của adset). Phil cổ 12 đã có ad Page 3 và Page 4. BM Nam 2 đã có ad Page 5. Nếu thiếu quyền, đổi sang tài khoản khác đang chạy cùng Page.
2. Phil cổ 12 đang dư nợ 47,1tr (thẻ VISA *6020). Cân nhắc nếu sắp chạm ngưỡng thanh toán thì chuyển N2, N3, N4, N7 sang Phil cổ 17 hoặc Sell Việt 1.
3. Không dùng: Phil cổ 14 tech (hạn mức chi chỉ 1.000đ), Phil cổ 16, Viaadsvn 5, Việt 2 (không thấy thông tin thẻ), cho đến khi kiểm thẻ.
4. Via 2025 2 không dùng cho lệnh này vì đã có ad bị từ chối cùng clip CTC001.

## Danh sách cấm (không nhân, không chạy lại ở bất kỳ tài khoản nào)
- CTC001: post 302962092907942_122260599692330922 (bị từ chối: hoạt động tình dục và ảnh khỏa thân người lớn) và các ad cùng clip.
- CTC020: post 302962092907942_122261305886330922 (WITH_ISSUES ở Hoài Nam 04).
- "video fix 001": post 1383930441467016_122123939553498302 (WITH_ISSUES ở Hoài Nam 03).
- Post 891648370695417_122138655717088670 (có ad DISAPPROVED từ 5/11 ở Phil cổ 17).

## Ghi chú
- Mẫu mới 1 ngày. Sau 1 ngày chạy ở tài khoản mới nếu chi/đơn xấu hơn 1,5tr thì cắt lại, nếu tốt mới tăng (tối đa +20%, cách 72h).
- Hoãn khoảng 3,9tr lệnh cắt cô bé ở báo cáo 22h10, chỉ cắt ad thật sự tệ.
- Việc kháng nghị Hoài Nam 03 và 04 do người dùng làm trong Business Support Home.
