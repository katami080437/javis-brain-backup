---
type: wiki
status: active
tags: [wiki]
origin: javis-learned
created: 2026-12-06
updated: 2026-12-06
source: [[conversations/2026-12-06]]
---
Khi Meta từ chối một bài (VPCS), chủ muốn xử lý theo ba bước. Bước 1: quét mọi ad có cùng post ID ở mọi tài khoản, kể cả ad đang tắt [[quet-vpcs-theo-post-id]]. Bước 2: lập danh sách ad còn bật để chủ quyết định tắt, Javis không tự tắt [[bai-tca009-bi-tu-choi-via-2025-2-05-12]]. Bước 3: bài đã bị từ chối thì không bật lại và không nhân sang tài khoản khác [[khong-nhan-post-bi-tu-choi]]. Chủ chốt luật này sáng 06/12/2026 [[bai-page-3-273889455817153-bi-tu-choi-06-12]] [[conversations/2026-12-06]]. Mục tiêu: không để ad của bài bị chặn tiếp tục tiêu tiền (mục tiêu) [[conversations/2026-12-06]].


## Mâu thuẫn
- Quan điểm mới ([[conversations/2026-12-20]]): ## Vòng 1: Lọc (1 ngày)

Chi tối đa 1.000.000 đồng. Nếu ra **0 SĐT và 0-1 tin nhắn** → tắt. Nếu có SĐT hoặc từ 2 tin nhắn → giữ chạy tiếp vòng 2 [[conversations/2026-12-20]].

## Vòng 2: Xác nhận (2-3 ngày)

Chi thêm 2.000.000-3.000.000 đồng. Nếu vẫn **0 SĐT hoặc 0-1 SĐT** → tắt. Nếu từ 2 SĐT trở lên → chạy thêm 1.000.000 để xác nhận cuối (tối thiểu 3 SĐT thì gọi là **thắng**, được nhân sang tài khoản thứ 2) [[conversations/2026-12-20]].

## Vì sao không test đủ trong 1 ngày

Một video bình thườ
- Cần xác minh (append _open-questions).


## Mâu thuẫn
- Quan điểm mới ([[conversations/2026-12-20]]): **Chỉ kháng khi đủ cả 2 điều:**

1. **Video không có cảnh nhạy cảm.** Xem lại video và chắc chắn không có cảnh nào hở mông, hậu môn, kể cả ảnh bìa và hình vẽ minh hoạ. Nếu video Trĩ có cảnh vùng hậu môn hoặc mông (kể cả ảnh minh hoạ), rất dễ bị giữ nguyên kết quả từ chối [[conversations/2026-12-20]].

2. **Bài bị từ chối lan sang tài khoản khác**, tức là không còn gì để giữ. Chỉ khi đó mới thử kháng [[conversations/2026-12-20]].

**Nếu thua kháng:** Bỏ hẳn bài, không sửa, không lên lại.

**Thay 
- Cần xác minh (append _open-questions).


## Mâu thuẫn
- Quan điểm mới ([[conversations/2026-12-22]]): Khi phát hiện 1 bài bị Meta từ chối (DISAPPROVED): **tắt ngay bài đó, không tuy chỉnh hay lên lại**; tài khoản đó dừng test bài mới trong vòng 2 ngày để tránh bị gắn cờ [[conversations/2026-12-22]]. Quy tắc này áp dụng cho cả test bài chưa chạy lần nào lẫn nhân bài win.
- Cần xác minh (append _open-questions).
