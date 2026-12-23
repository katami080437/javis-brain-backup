---
type: business
created: 2026-11-11
updated: 2026-11-11
source: chat 2026-11-10 (1751b5ec)
---
Thực tế tính đến 2026-11-11: đã nối Pancake hội thoại cho 7 Fanpage (kết nối TRĨ 1, TRĨ 2, Page 1-5, mức Chỉ đọc) và Pancake POS 2 cửa hàng (mức Chỉ đọc):
- Kết nối POS `tri` = "CỬA HÀNG BÁC TOÀN" (shop_id 1022124972): Trang 891648370695417 (Điều trị Trĩ bác sĩ Toàn - Viện Quân Y TW, kết nối chat TRĨ 1) và 1363645636830786 (Bác sĩ Toàn - an tâm bệnh Trĩ, TRĨ 2).
- Kết nối POS `ttt` = "Cửa hàng Thái Thanh thủy" (shop_id 1022122809): 5 Trang Thái Thanh Thủy (Page 1 = 323533747503067, Page 2 = 319401211267105, Page 3 = 273889455817153, Page 4 = 302962092907942, Page 5 = 1383930441467016).
Đơn POS có sẵn `ad_id`, `page_id`, `conversation_id`. Hội thoại Pancake có `ad_ids` và `recent_phone_numbers`.

**Quyết định 2026-11-11:** user ghi giá trị đơn vào ô **phí vận chuyển** (`shipping_fee`) trên POS. Lý do: đơn dịch vụ (khám/điều trị), đơn tạo lúc xin được SĐT, tiền phát sinh rất lâu sau đó và bill không cố định, nên nhập 1 con số vào phí ship cho nhanh. `prepaid` KHÔNG phải giá trị đơn. `total_price` luôn 0.
Thực tế lúc quyết định: tổng `shipping_fee` shop TTT = 9.999.999 (khả năng 1 đơn nhập thử, `cod` cũng 9.999.999 vì Pancake cộng phí ship vào COD), shop Bác Toàn = 5.000, tức gần như chưa có dữ liệu.

**Vì sao:** ghép Meta Ads (chi phí theo ad) + Pancake (SĐT theo ad) + POS (`shipping_fee` theo `ad_id`) để ra ads nào ra số, ra tiền.
**Áp dụng:** doanh thu = tổng `shipping_fee` theo `ad_id`. Gắn doanh thu về ngày TẠO đơn (`inserted_at`, = ngày ra SĐT) để so với chi phí ad cùng kỳ; số của kỳ gần đây sẽ còn tăng khi tiền về muộn. Bỏ qua đơn `shipping_fee` = 9.999.999 nếu là nhập thử. Thời gian API POS là UTC.
