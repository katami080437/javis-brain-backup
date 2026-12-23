---
type: note
created: 2026-12-21
updated: 2026-12-21
tags: [telegram, bot, admin, kho-anh]
---

# Phiếu nâng quyền @kho_tl_2612_bot làm admin ở 9 nhóm

**Trạng thái:** Javis CHƯA đổi quyền ở nhóm nào. Bot đang là thành viên thường, không tự phong admin được. Việc này cần người có quyền thêm admin trong từng nhóm thao tác trực tiếp trên Telegram.

## Các bước làm cho từng nhóm (lặp lại 9 lần)

1. Mở nhóm trên Telegram (nên dùng app điện thoại hoặc Telegram Desktop, bản Web đôi khi thiếu nút).
2. Bấm vào tên nhóm ở trên cùng để mở trang thông tin nhóm.
3. Chọn **Administrators** (Quản trị viên).
4. Bấm **Add Administrator** (Thêm quản trị viên).
5. Tìm `@kho_tl_2612_bot` và chọn.
6. Ở bảng quyền mở ra, **tắt HẾT các công tắc quyền**. Các quyền thường có:
   - Change group info - TẮT
   - Delete messages - TẮT
   - Ban users - TẮT
   - Invite users via link - TẮT
   - Pin messages - TẮT
   - Manage video chats - TẮT
   - Remain anonymous - TẮT
   - Add new admins - TẮT
7. Nếu Telegram KHÔNG cho tắt một quyền nào đó (bị khoá ở mức tối thiểu), giữ ở mức thấp nhất mà ứng dụng cho phép và ghi lại ở cột "Ghi chú" trong bảng dưới.
8. Bấm **Save / Done** (dấu tick) để lưu.
9. Gõ một tin mới trong nhóm (ví dụ: "test bot kho") để bot nhận được tin.

## Lưu ý về chat ID

Khi một nhóm Telegram thường chuyển thành **supergroup** (xảy ra tự động khi nâng quyền hoặc khi nhóm đạt mốc thành viên), **chat ID của nhóm sẽ đổi** (từ dạng `-xxxxxxxxx` sang `-100xxxxxxxxxx`). Nhóm nào bị đổi chat ID sau khi nâng quyền thì báo lại để cập nhật cấu hình bot.

## Bảng theo dõi 9 nhóm

| # | Nhóm | Đã nâng admin | Đã tắt hết quyền | Đã thử tin mới, bot nhận | Ghi chú (quyền không tắt được / chat ID mới) |
|---|------|:---:|:---:|:---:|---|
| 1 | BCCK công ty | ☐ | ☐ | ☐ | |
| 2 | Team 1 Kho Ảnh | ☐ | ☐ | ☐ | |
| 3 | Team 2 Kho Ảnh | ☐ | ☐ | ☐ | |
| 4 | Team 1 Bàn Giao Dịch Vụ | ☐ | ☐ | ☐ | |
| 5 | Team 2 Bàn Giao Dịch Vụ | ☐ | ☐ | ☐ | |
| 6 | Team 1 Bàn Giao Telesale | ☐ | ☐ | ☐ | |
| 7 | Team 2 Bàn Giao Telesale | ☐ | ☐ | ☐ | |
| 8 | ĐN Bàn giao tổ điều dưỡng | ☐ | ☐ | ☐ | |
| 9 | ĐN Báo đón khách mới | ☐ | ☐ | ☐ | |

## Cách thử bằng một tin mới

Sau khi nâng quyền xong ở một nhóm:
1. Gõ một tin bất kỳ trong nhóm (ví dụ: "ping kho bot").
2. Báo cho Javis "đã nâng nhóm X" để Javis kiểm tra log của bot xem có nhận được tin đó không.
3. Nếu bot không nhận được dù đã là admin, khả năng cao chat ID đã đổi do nhóm chuyển thành supergroup, cần lấy lại chat ID mới.

## Trạng thái hiện tại

Javis CHƯA đổi quyền ở nhóm nào trong 9 nhóm trên. Toàn bộ thao tác nâng admin cần người có quyền trên Telegram thực hiện theo phiếu này.
