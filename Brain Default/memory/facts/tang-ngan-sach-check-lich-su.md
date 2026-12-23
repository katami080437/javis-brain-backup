---
type: decision
created: 2026-11-11
updated: 2026-11-11
source: chat 2026-11-11 (1751b5ec)
---
Trước mọi lệnh tăng ngân sách Meta Ads phải check lịch sử thay đổi (`act_X/activities`, category=BUDGET) và learning_stage_info. Chỉ tăng khi lần đổi gần nhất đã cách ít nhất 72 giờ, mỗi lần tối đa 20%, mỗi tài khoản tối đa 2 lệnh tăng mỗi ngày. Lệnh tăng phải ghi lần đổi gần nhất.

**Vì sao:** user yêu cầu 2026-11-11: không được tăng dồn dập, phải đúng tiêu chuẩn Meta (FB đang bão, tăng gắt dễ reset học và bị soi).
**Áp dụng:** mục 4c trong bao-cao/meta-ads-dainam/prompt.md, chat và 2 báo cáo 7:55, 14:55. Xem [[khong-nhan-post-bi-tu-choi]], [[lenh-ads-ghi-ro-page-tk-id]].
