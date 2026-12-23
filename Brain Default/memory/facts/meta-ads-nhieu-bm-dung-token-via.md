---
type: decision
provenance: user
origin: javis-learned
created: 2026-11-10
updated: 2026-11-10
---
User chạy quảng cáo Meta trên nhiều Business Manager. Họ muốn Javis đọc báo cáo Ads qua via đang cầm tài nguyên. Có nhiều BM nên cách này dễ hơn System User token, vốn phải tạo riêng cho từng BM.

**Vì sao:** một via đọc được mọi tài khoản quảng cáo mà nó có quyền, qua tất cả các BM.

**Áp dụng:** Javis không nhận token dán tay cho Meta Ads. User tạo một Facebook App riêng bằng via, để app ở chế độ Phát triển, cần quyền `ads_read` và `business_management`. Javis chạy trên VPS nên phải điền URI chuyển hướng OAuth (`https://javis.srv2143864.hstgr.cloud/connect/oauth/callback`) và Miền ứng dụng (`javis.srv2143864.hstgr.cloud`). Dán App ID và App Secret vào thẻ Meta Ads trên trang Kết nối, rồi đăng nhập OAuth bằng đúng via đó. Trong từng BM, via phải được gán vào tài khoản quảng cáo; gán thêm thì Javis thấy ngay, không cần kết nối lại. Via chết thì mất báo cáo của mọi BM.

**Đính chính:** app "bao cao javis" (giao diện app mới, trường hợp sử dụng Đăng nhập bằng Facebook) KHÔNG lấy được `ads_read`. Ngõ cụt, để nguyên.

**ĐÃ KẾT NỐI (thực tế tính đến 2026-11-10):** app "JAVIS REAL" loại Kinh doanh, chế độ Phát triển, ID `1826020848735177`. Thẻ Meta Ads chấm cam nghĩa là đã lưu App ID/Secret nhưng chưa đăng nhập OAuth xong; xong thì chấm xanh. Via thấy **đúng 21 tài khoản quảng cáo (VND), không có trang thứ hai** (cursor "after" chỉ là dấu phân trang mặc định): 13 đang hoạt động, 8 bị vô hiệu hoá. Via nằm trong các BM: Công Ty TNHH Tổ hợp Y Tế Bệnh Viện Đại Nam 2, Công Ty TNHH Tổ hợp Y Tế Bệnh Viện Đại Nam, Sunlimo Việt Nam, 2 BM trùng tên Thái Thanh Thủy, và BM "ĐẠI NAM 2" (ID 717329784747226) nơi via không thấy tài khoản nào. Token khoảng 60 ngày, Javis tự gia hạn. Ảnh chụp màn hình từng lộ App Secret; nếu đã chia sẻ ảnh thì nên Đặt lại khóa.

**Fanpage (thực tế tính đến 2026-11-10):** CHƯA nối. Kết nối Meta Ads chỉ đọc quảng cáo; Fanpage nối riêng ở thẻ Facebook Messenger (cần thêm sản phẩm Messenger và quyền Trang vào app, thêm URI quay về của thẻ đó). User mới hỏi, chưa làm.
