---
type: preference
created: 2026-12-06
updated: 2026-12-06
source: chat 2026-12-06 (1751b5ec)
---
Quét VPCS (bị Meta từ chối) PHẢI quét theo POST ID, không theo tên ad, mã video hay danh sách ad đang xem.

Cách quét:
1. Lấy post ID (effective_object_story_id) của bài định bật, nhân hoặc tăng.
2. Kéo TẤT CẢ ad ở MỌI tài khoản (Phil cổ 12, Via 2025 2, Sell Việt 1, BM Nam 2, Hoài Nam 09, Đại Nam 1, Phil cổ 17, NHA, Via 2026 1...) có cùng post ID đó, gồm cả ad đang tắt.
3. Đọc issues_info và ad_review_feedback từng ad. Bẩn nếu: effective_status DISAPPROVED, HOẶC WITH_ISSUES với mã khác 2446095 (2446095 chỉ là "Trang chưa được đăng"), đặc biệt mã 2490468 "Không thể bật quảng cáo bị từ chối".
4. Chỉ cần 1 ad trên post bị từ chối là cả post bẩn: không bật lại, không nhân, không tăng.
5. Bổ sung (không thay thế): quét thêm theo video_id và cột V/AC bảng media để bắt bản đăng lại.

**Vì sao:** 6/12/2026 em lọc thiếu, đưa 2 post bị từ chối (302962092907942_122232095906330922 và 302962092907942_122257831550330922) vào lệnh bật lại Cô bé, chủ phải tự bắt. Chủ sợ chết tài khoản.
**Áp dụng:** mọi lệnh bật lại, nhân, tăng ở cả Trĩ và Cô bé. Trong lệnh ghi rõ đã quét post ID nào, bao nhiêu ad, mấy TK. Xem [[khong-nhan-post-bi-tu-choi]], [[post-cam-chi-tin-issues-info]].
