---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-09
updated: 2026-12-09
source: chat 2026-12-09 (6431e681)
---
Chủ lấy page profile.php?id=61559927669515 làm page gốc Cô bé: team content chỉ đăng bài mới lên page này, Javis đăng lại lên các page Cô bé còn lại. Mỗi page đều nhận mỗi bài một lần, lệch ngày nhau (chủ chọn lệch ngày hơn lệch giờ), chỉ đăng bài mới [[conversations/2026-12-09]].

Chủ xác nhận 09/12/2026 16:50: page gốc là 302962092907942 (Thái Thanh Thủy). Loop đã bật. Loop `clone-co-be-page-goc-lech-ngay` state ở bao-cao/clone-co-be/state.json, lịch: +1 ngày (273889455817153 9h, 1383930441467016 15h), +2 ngày (323533747503067 9h, 319401211267105 15h), +3 ngày (405776069292039 9h, 1272039409324506 15h).

**Vì sao:** chủ muốn một nguồn duy nhất, các page không đăng cùng lúc cùng bài.
**Áp dụng:** khi chủ xác nhận page gốc thì sửa src_page, đặt src_xac_minh = true và bật loop. Liên quan: [[clone-moi-bai-dang-mot-page-khong-trung]], [[co-be-7-page-da-huy-dang-29-11]].

## Cập nhật 2026-12-12 18:55
- Chuyển từ loop AI sang script `Javis/scripts/fb_clone_co_be.py`, lịch r_af7e202dd8 (5 6-22 * * *). Bước viết lại nhẹ gọi claude CLI Sonnet; lỗi thì đăng bản gốc đã clean(). Loop AI cũ đã tắt.
- Clone Thái Thanh Thủy (cùng page nguồn 302962092907942) và clone TRĨ 3 đã hết hàng đợi, loop đã tắt. Việc clone Cô bé 6 page thay hẳn clone Thái Thanh Thủy.
