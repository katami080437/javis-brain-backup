---
type: business
provenance: user
origin: javis-learned
created: 2026-12-05
updated: 2026-12-05
source: chat 2026-12-05 (61e4be66)
---
Chủ yêu cầu thêm cột SĐT Zalo và Tên Zalo cho tele. Chủ đã sửa lại rằng phải làm ở file DANH SÁCH NHÂN SỰ TELESALE (ID 1pQBB6T4ByYUInWXLmLI5nJkBrhrXoCj3BzmoDXqPkT0), không phải tab DS_tele của file TỔNG. Lúc 11:57 05/12/2026 chủ yêu cầu chuyển sang cạnh tên: giờ SĐT Zalo là cột B (định dạng chữ), Tên Zalo là cột C, các cột cũ dịch sang phải 2 (Kết quả đồng bộ = L, Loại hợp đồng = M, Bảng riêng = N). Script dong-bo-quyen.gs tìm cột theo tiêu đề nên không lệch; khoá tab và tô màu có điều kiện tự dịch theo. B2:C299 đã mở cho điền. Tên Zalo đang trống, chủ tự điền (thực tế tính đến 05/12/2026) [[conversations/2026-12-05]].

**Vì sao:** chèn cột giữa bảng có thể làm lệch cột J (kết quả đồng bộ, máy ghi) và cột L (ID file).

**Áp dụng:** khi nói về danh sách nhân sự telesale, dùng file DANH SÁCH NHÂN SỰ, không dùng DS_tele của TỔNG. Cột M và N nằm ngoài vùng trưởng phòng được điền (A2:H300 và J2:J300), nên cần xác minh ai được điền M và N [[bang-nhan-su-telesale]] [[truong-phong-chi-duoc-dien-du-lieu]].


16:05 05/12/2026: thêm cột E 'Đã có TK Fasterchat' (ô tích) cạnh Email; các cột sau dịch 1 (Trạng thái G, Kết quả đồng bộ M, Loại hợp đồng N, Bảng riêng O).
