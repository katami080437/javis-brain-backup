---
superseded_by: ghi-am-cham-loi-gemini-da-co-key
type: decision
created: 2026-12-22
updated: 2026-12-22
source: chat 2026-12-22 (b543ed54)
---
App hồ sơ khách sẽ tự nghe ghi âm của tele và của tư vấn, chép lời, tóm tắt và chấm lỗi theo rule. Dùng Gemini API với key trả phí của chủ; app gọi thẳng sang Google, không qua Javis.

**Vì sao:** chủ cho phép gửi ghi âm ra AI ngoài (22/12/2026). API Claude không nhận audio.

**Áp dụng:** đang chờ chủ gửi 3 thứ: key Gemini (nhập trong app, không dán vào chat), bộ rule tách riêng tele và tư vấn, 2 ghi âm mẫu của 1 khách. Ngoại lệ này chỉ áp dụng cho ghi âm; ảnh và tin nhắn khách vẫn không gửi ra ngoài.


## Lịch sử
- [2026-12-22] Bị thay thế bởi [[ghi-am-cham-loi-gemini-da-co-key]] (user đổi thông tin).
