---
type: business
provenance: user
origin: javis-learned
created: 2026-11-14
updated: 2026-11-14
---
Chủ hỏi "page 5 có đơn ko" và Javis đếm 1 đơn; chủ đáp "đơn là đơn ra tiền ấy". Chủ muốn đếm đơn có tiền, không đếm đơn 0 đồng.

**Vì sao:** Đơn 0 đồng không phải doanh thu, đếm vào sẽ làm sai giá SĐT và đánh giá bài.

**Áp dụng:** Đơn ra tiền = đơn có ad_id và có tiền lớn hơn 0. Cần chủ xác nhận cột tiền. Memory [[pancake-pos-cua-hang-va-gia-tri-don]] ghi tiền nằm ở shipping_fee, nhưng dữ liệu 500 đơn gần nhất cho thấy tiền nằm ở prepaid (cần xác minh, chưa thay thế memory cũ).
