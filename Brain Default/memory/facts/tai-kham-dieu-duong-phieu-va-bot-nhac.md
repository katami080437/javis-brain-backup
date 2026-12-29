---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-29
updated: 2026-12-29
---
Khách tái khám có nhãn 'Tái khám' trong danh sách và có ô Tái khám ở ô tổng [[conversations/2026-12-29]].
- Khách có phiếu 'Tái khám' của điều dưỡng (kèm ảnh) hiện 'Đã tái khám' (xanh). Khách đã qua lễ tân mà chưa có phiếu hiện 'Tái khám, chờ điều dưỡng' (vàng), không còn bị xếp vào 'Chưa có kết quả' [[conversations/2026-12-29]].
- Khách tái khám được tư vấn thêm thì hiện chốt / cọc / không chốt theo phiếu tư vấn như khách thường [[conversations/2026-12-29]].
- Bot nhắc khi lễ tân đã nhận khách tái khám hơn 2 tiếng mà chưa có phiếu tái khám: nhắc điều dưỡng đã gửi phiếu khác cho khách đó, hoặc nhắc lead điều dưỡng nếu chưa ai gửi. Khi điều dưỡng gửi xong thì tin nhắc được sửa và thôi nhắc. Luật áp dụng từ khách ngày 29/12 [[conversations/2026-12-29]] (mốc 2 tiếng là Javis đề xuất, cần xác minh với chủ).

**Vì sao:** chủ hỏi vì sao khách tái khám chưa có kết quả, và yêu cầu bot nhắc khi điều dưỡng chưa gửi phiếu tái khám [[conversations/2026-12-29]].

**Áp dụng:** nhắc ở đây là nhắc PHIẾU tái khám của điều dưỡng, không phải nhắc ảnh. Quy tắc chỉ cần ảnh tái khám vẫn theo [[tai-kham-chi-can-anh-tai-kham]].
