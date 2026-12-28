---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-28
updated: 2026-12-28
---
Chủ chốt 28/12/2026: ai thiếu tệp (ghi âm, ảnh giấy tờ ký, CCCD, bill) thì bot nhắc bù. Nhắc riêng người thiếu 2 lần, cách nhau 30 phút. Nếu vẫn chưa bổ sung thì báo lead bộ phận. Lần nhắc thứ 4 đăng lên nhóm của bộ phận và tag người thiếu. [[conversations/2026-12-28]]

Chủ nói ghi âm và các mục file đính kèm gần như phải đủ. [[conversations/2026-12-28]] Hạn bổ sung tệp của phiếu là hết ngày hôm sau. [[bo-sung-file-phieu-den-het-ngay-hom-sau]]

Triển khai hiện tại (cần xác minh, chủ chưa nêu): bot chờ 15 phút sau khi thiếu rồi mới nhắc lần đầu, chỉ nhắc trong khung 7h-22h, và bỏ bậc báo lead với bộ phận chưa có lead (lễ tân, CSKH). Phiếu công và phiếu bán sản phẩm không thuộc các bậc này. [[conversations/2026-12-28]]

**Vì sao:** chủ muốn nhân viên bổ sung đủ tệp, không để sót.
**Áp dụng:** khi trả lời về nhắc bù tệp, mô tả đúng 4 bậc, không hứa nhắc ngoài khung giờ.
