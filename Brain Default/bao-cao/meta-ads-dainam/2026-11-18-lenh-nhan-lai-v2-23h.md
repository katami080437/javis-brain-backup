# Lệnh nhân lại v2: CTV007 và CDT005 (lập 22:58 ngày 18/11/2026)

Thay cho file `2026-11-18-lenh-nhan-lai-23h.md` (đã hủy, chọn sai clip).

Căn cứ chọn clip: bảng media tab CÔ BÉ, cột Kết quả = **WIN** (cập nhật 18/11 07:02).
- CTV007: chi 7,86tr, 6 SĐT, 1,31tr/SĐT.
- CDT005: chi 6,57tr, 5 SĐT, 1,31tr/SĐT.

## Điều kiện đã kiểm (22:57, đọc Meta)
- Quét 12 tài khoản sống + 2 tài khoản khóa theo POST ID: **không có ad nào DISAPPROVED hay WITH_ISSUES** trên 5 post dưới đây.
- Hai ad nguồn còn ACTIVE ở tài khoản sống, đều ABO (ngân sách ở adset), campaign OUTCOME_ENGAGEMENT, tối ưu CONVERSATIONS, destination MESSENGER.
- Ad ở tài khoản khóa không copy được, nên tạo ad mới từ post ID ở tài khoản đích (giữ tương tác của post).

## Hiện trạng các post trong tài khoản sống
| Post | Đang chạy ở tài khoản sống |
|---|---|
| CTV007 Page 5 `1383930441467016_122122456323498302` | 1 ad ACTIVE ở BM Nam 2 (adset 1tr) |
| CTV007 Page 5 `1383930441467016_122122571163498302` | 1 ad PAUSED ở BM Nam 2 |
| CTV007 Page 4 `302962092907942_122260860992330922` | chưa có (chỉ ở Hoài Nam 04 đã khóa) |
| CDT005 Page 4 `302962092907942_122260683152330922` | 2 ad ACTIVE ở Phil cổ 12 (800k và 900k) |
| CDT005 Page 5 `1383930441467016_122122303731498302` | 1 ad PAUSED ở BM Nam 2 |

## Danh sách lệnh (cấp ADS, tạo mới từ post ID, ABO, đặt lịch bắt đầu 00:00 ngày 19/11)

| # | Clip | Tài khoản đích | Page | Link bài | Ngân sách adset | Destination |
|---|---|---|---|---|---|---|
| M1 | CTV007 | Phil cổ 17 (act_2269393440097378) | Page 4 Thái Thanh Thủy | https://www.facebook.com/302962092907942_122260860992330922 | 800k | MESSENGER |
| M2 | CTV007 | Sell Việt 1 (act_652291480750464) | Page 5 | https://www.facebook.com/1383930441467016_122122456323498302 | 800k | MESSENGER |
| M3 | CDT005 | Sell Việt 1 (act_652291480750464) | Page 5 | https://www.facebook.com/1383930441467016_122122303731498302 | 800k | MESSENGER |
| M4 | CDT005 | Phil cổ 17 (act_2269393440097378) | Page 4 | https://www.facebook.com/302962092907942_122260683152330922 | 500k | MESSENGER |

Tổng ngân sách mới: 2,9tr/ngày.

Chọn 2 tài khoản khác nhau cho mỗi clip để không chồng ad. Thẻ VISA *6020 đang dư nợ: Phil cổ 17 14,7tr, Sell Việt 1 14,2tr.

M4 là lệnh phụ: post CDT005 Page 4 đã có 2 ad ở Phil cổ 12, thêm 1 ad ở tài khoản khác là 3 ad trên 1 post. Nếu muốn tránh chồng thì bỏ M4.

## Đối tượng (copy từ ad nguồn)
- CTV007 (M1, M2), nguồn BM Nam 2: Nữ 29-45; Bắc Ninh, Quảng Ninh, Thanh Hóa, Vĩnh Phúc, Hà Nội, Ninh Bình, Hải Dương, Hưng Yên, Nam Định, Hải Phòng, Thái Nguyên. Location types: frequently_in, home, recent. Vị trí: facebook, instagram, audience_network, threads, chỉ mobile.
- CDT005 (M3, M4), nguồn Phil cổ 12: Nữ 28-45; Bắc Ninh, Hà Nội, Hải Dương, Hưng Yên, Bắc Giang, Nam Định, Thái Nguyên. Location types như trên. Vị trí: facebook, instagram, audience_network (không có threads), chỉ mobile.
- Tắt Advantage Audience (tuổi, giới, vị trí đều đặt thủ công). Brand safety: FACEBOOK_RELAXED, AN_RELAXED.

## Nguồn tham chiếu
| Clip | Ad nguồn | Adset nguồn | Camp nguồn | Tài khoản |
|---|---|---|---|---|
| CTV007 | 120252474086090412 | 120252474086060412 | 120252474086030412 | BM Nam 2 |
| CDT005 | 120254897732660170 | 120254897732640170 | 120254897685590170 | Phil cổ 12 |

## Việc phải kiểm trước khi tạo
1. Page của adset ở tài khoản đích: Phil cổ 17 (Page 4) và Sell Việt 1 (Page 4, Page 5) em chỉ suy ra từ post ID của ad đang chạy, chưa đọc promoted_object. Nếu báo thiếu quyền Page, đổi sang Via 2025 2 (có ad Page 4) hoặc BM Nam 2 (có Page 5 xác nhận).
2. Không dùng: Phil cổ 14 tech (hạn mức chi 1.000đ), Phil cổ 16, Viaadsvn 5, Việt 2, Đại nam 1 (không thấy thông tin thẻ), Vietadsvn 4 và Hoài Nam 05 (chưa có ad Page 4 và Page 5).
3. Số ad đang chạy hôm nay: Phil cổ 17 có 10, Sell Việt 1 có 10. Không tăng ngân sách ad cũ trong các tài khoản này cùng lúc.

## Danh sách cấm (không nhân ở đâu cả)
- CTC001 `302962092907942_122260599692330922` (bị từ chối).
- CTC020 `302962092907942_122261305886330922` (WITH_ISSUES ở Hoài Nam 04).
- "video fix 001" `1383930441467016_122123939553498302`.
- CDT006 và CCA010 (bị từ chối ở BM Nam 2, "Sức khỏe thể chất và tinh thần").
- Post `302962092907942_122260680290330922` (có ad DISAPPROVED ở BM Nam 2).
- Post Trĩ `891648370695417_122138655717088670` (DISAPPROVED từ 5/11 ở Phil cổ 17).

## Ghi chú
- Giá SĐT 1,31tr là cộng dồn trên nhiều tài khoản và nhiều post. Sau 1 ngày chạy ở tài khoản mới, nếu giá SĐT xấu hơn 1,5tr thì cắt chậm 20 đến 30%, nếu tốt mới tăng (tối đa +20%, cách 72h).
- Bốn lệnh chỉ bù khoảng 2,9tr trên 14tr cô bé bị mất. Phần thiếu cần thêm clip WIN hoặc cân lại ngân sách ad cũ đang tốt, không nhân clip FAIL.
