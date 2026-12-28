---
type: decision
provenance: user
origin: javis-learned
created: 2026-12-28
updated: 2026-12-28
source: chat 2026-12-28 (b543ed54)
---
Bot chỉ check và nhắc thiếu hồ sơ sau khi lễ tân bấm Hoàn thiện hồ sơ. Trước lúc bấm, bot không nhắc ai. Lần nhắc tự động là 8h sáng hôm sau (chủ đổi từ 7h sang 8h), và chỉ nhắc hồ sơ của ngày hôm trước. Lễ tân quên bấm thì sáng hôm sau bot vẫn nhắc hồ sơ đó. Thang nhắc theo [[Nhắc bù tệp thiếu theo bốn bậc]]. [[conversations/2026-12-28]]

**Vì sao:** chủ chốt, không nêu lý do thêm. [[conversations/2026-12-28]]
**Áp dụng:** không nhắc khách chưa bấm Hoàn thiện; 8h sáng hôm sau mới nhắc hồ sơ của ngày hôm trước; hồ sơ cũ hơn không nhắc lại.
