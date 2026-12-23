---
type: decision
created: 2026-11-11
updated: 2026-11-11
source: chat 2026-11-11 (1751b5ec)
---
Quy tắc đọc số Meta Ads cho báo cáo Đại Nam, rút từ lỗi ngày 2026-11-11: Javis báo 3 tài khoản Kiều Oanh "chưa tiêu" vì nhìn trường `amount_spent` của tài khoản, trong khi thực tế đang tiêu. User phải sửa.

1. Chi tiêu luôn lấy từ insights (`act_X/insights`, date_preset today/yesterday), KHÔNG dùng `amount_spent`.
2. Kết luận "không chạy" chỉ khi insights hôm nay = 0 hoặc rỗng VÀ account_status khác 1. Không suy từ một trường đơn lẻ.
3. Lọc adset ACTIVE dùng `filtering=[{"field":"effective_status","operator":"IN","value":["ACTIVE"]}]`; tham số `effective_status` riêng bị bỏ qua. Nhiều chiến dịch cũ (tháng 6-9) vẫn bật mà không tiêu.
4. Ngân sách đang chạy = adset có spend > 0 hôm nay (insights level=adset), lấy daily_budget của adset, hoặc của chiến dịch nếu CBO (tính 1 lần/chiến dịch).
5. Đối chiếu chéo: tổng spend theo adset phải khớp spend tài khoản; lệch thì nói rõ, không làm tròn cho đẹp.
6. Gọi tool lỗi hoặc thiếu tài khoản nào thì ghi rõ "chưa lấy được", không đoán.

**Vì sao:** báo sai trạng thái tài khoản làm user mất tin vào báo cáo.
**Áp dụng:** mọi báo cáo Meta Ads (chat và 2 lịch 7:55, 14:55). Xem [[meta-ads-nhieu-bm-dung-token-via]].
