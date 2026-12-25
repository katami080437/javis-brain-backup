---
type: own-note
created: 2026-12-25
tags: [app-ho-so-khach, huong-dan]
---

# Hướng dẫn: Đề xuất và nhận báo qua bot Telegram

Bot: https://t.me/phieucongviec_bot

## A. Quản lý: gắn Telegram để nhận báo đề xuất mới (làm 1 lần)

1. Đăng nhập app hồ sơ bằng tài khoản quản lý.
2. Bấm mục **Đề xuất** > tab **Telegram nhận báo** > nút **Lấy mã gắn Telegram**. App hiện mã 6 số (dùng trong 15 phút).
3. Mở bot https://t.me/phieucongviec_bot > bấm **Start** > bấm **Mở phiếu**.
4. Chọn **Quản lý (nhận báo đề xuất)** > nhập mã 6 số > gửi.
5. Bot nhắn "đã gắn" là xong. Từ giờ có đề xuất mới, bot nhắn riêng cho quản lý.

Duyệt phiếu: vào app > **Đề xuất** > tab **Chờ duyệt / chờ chi**.
- Thu chi: Duyệt, hoặc Duyệt + chi luôn (gửi ảnh bill), hoặc Từ chối.
- Thưởng phạt, Công việc: Duyệt (ghi chú nếu cần) hoặc Từ chối.
Duyệt xong, bot tự nhắn riêng báo lại cho người gửi.

## B. Nhân sự: gửi đề xuất

1. Mở link form bàn giao của mình như mọi khi.
2. Bấm tab **Đề xuất** ở đầu form (cạnh tab Bàn giao).
3. Chọn loại:
   - **Thu chi**: ghi nội dung, số tiền, đính kèm ảnh nếu có.
   - **Thưởng phạt**: chọn Thưởng hay Phạt, ghi tên người được áp dụng, lý do, số tiền.
   - **Công việc**: ghi nội dung cần đề xuất, không cần tiền.
4. Bấm gửi. Phiếu hiện ở danh sách bên dưới với trạng thái Chờ duyệt.

Lễ tân: tab Đề xuất > Thu chi có thêm **Quỹ chi nhanh** (xem số dư, ghi khoản đã chi từ quỹ, bấm **Xin bù quỹ**).

Kho và HCNS: dùng link riêng quản lý tạo, mở ra là vào thẳng phần đề xuất.

## C. Nhân sự: gắn Telegram để nhận báo khi phiếu được duyệt (làm 1 lần)

Nhân sự:
1. Mở bot https://t.me/phieucongviec_bot > bấm **Start** > bấm **Mở phiếu**.
2. Ghi họ tên, chọn đúng bộ phận của mình > gửi.

Quản lý duyệt:
3. Vào app > mục **Bàn giao** > khung **Mở form qua Telegram** (ghi số người chờ duyệt).
4. Ở dòng người đó, chọn đúng link của họ (hoặc "+ Tạo link mới") > bấm **Duyệt**.

Từ đó nhân sự mở form ngay trong bot, và phiếu được duyệt, từ chối hay đã chi thì bot nhắn riêng báo cho người đó.

## Lưu ý
- Mã gắn nhập vào Telegram của ai thì người đó nhận báo.
- Tin bot chỉ có số phiếu, loại, nội dung, trạng thái. Không có thông tin khách.
- Không thấy tab mới thì tải lại trang (F5).
