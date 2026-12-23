# Chốt hướng làm app telesale

Lập ngày 13/12/2026, từ ghi chú cùng ngày. Chưa làm gì, chờ bạn chốt.

## Đọc nhanh

- **Khuyến nghị: (b) làm app riêng ngay**, nhưng vẫn cho 1 team dùng thử trước khi cả phòng chuyển.
- **Lý do chính:** app có ảnh trước sau vùng kín và hành trình khách. Web app Google không khoá được từng ảnh tốt như app riêng.
- **Đổi lại:** tốn tiền máy chủ hằng tháng và phải bảo trì.

## Bối cảnh

- Hiện có hơn 20 file tele riêng. Thêm người là phải bấm cho phép từng file và nới công thức.
- 40 tài khoản nhân viên.
- Ảnh (**ước tính**): khoảng 300 khách/tháng x 10 ảnh = 6GB/tháng, khoảng 70GB/năm.

## (a) Web app Google + báo Zalo/Telegram + thử trước 1 team

Đăng nhập bằng tài khoản Google, dữ liệu vẫn nằm trên Sheets.

**Chi phí**
- Web app: khoảng 0 đồng (**ước tính**).
- Báo qua Zalo/Telegram: gần như 0 đồng (**ước tính**).
- Phí dung lượng Google khi ảnh dồn lên: **chưa có số**.

**Thời gian**
- Làm nhanh hơn app riêng, nhưng số tuần code: **chưa có số**.
- Thử 1 team: khoảng 1 tháng (**ước tính**, mượn từ lộ trình app riêng).
- Đến lúc cả phòng dùng: **chưa có số**.

**Rủi ro**
- **Ảnh vùng kín (cao):** để trên Drive, chỉ cần một người chia sẻ nhầm là lộ. Khó khoá từng ảnh và biết ai đã mở.
- Chậm khi dữ liệu lớn, giao diện đơn giản.
- Hành trình nhiều bước của khách làm trên Sheets rất cồng kềnh.
- Sau này chuyển sang app riêng: ghi chú nói dữ liệu chuyển được, công sức **chưa có số**.

**Điểm mạnh:** gần như không phải bảo trì, sửa tay được trên Sheets.

## (b) Làm app riêng ngay

Web có cơ sở dữ liệu thật, khoá quyền từng ảnh, ghi lại ai đã mở. Cũng báo qua Zalo/Telegram.

**Chi phí** (đều là **ước tính**)
- Nền tảng có sẵn (Supabase Pro): khoảng 650 nghìn/tháng, tức khoảng 7,8 triệu/năm.
- Hoặc VPS tự dựng: khoảng 200-300 nghìn/tháng, tức khoảng 2,4-3,6 triệu/năm. Javis phải tự cài và canh bảo mật.
- Nếu sau này muốn app cài từ kho: Apple khoảng 2,5 triệu/năm, Google khoảng 650 nghìn một lần.
- Phí tăng thêm khi ảnh dồn nhiều năm: **chưa có số**.
- Javis viết code, không cần mua API riêng. Công bạn duyệt và nhân viên đối chiếu: **chưa có số**.

**Thời gian** (đều là **ước tính**)
- Thiết kế: 2-3 ngày.
- Hồ sơ khách + hành trình: 1,5-2 tuần.
- Ảnh trước sau: khoảng 1 tuần.
- KPI + thưởng: 1,5-2 tuần.
- Tổng code: 4-6 tuần. Tính cả chạy thử: 2-3 tháng.
- Mốc mục tiêu: 01/01/2027 team Thơm dùng thử, tháng 2-3/2027 cả phòng chuyển.
- Chuyển dữ liệu cũ từ 20 file: cộng khoảng 1 tuần.
- Mốc 01/01 khá sát: thiết kế và phần 1 đã mất khoảng 2-2,5 tuần, còn 19 ngày. Cần bạn chốt và duyệt nhanh.

**Rủi ro**
- **Ảnh vùng kín (thấp hơn, không bằng 0):** vẫn lộ được nếu phân quyền sai, lộ mật khẩu, hoặc người được xem tự chụp lại màn hình.
- **Lỗi backend** (điều bạn lo): tele có thể không nhập được số. Giảm bằng cách dùng đăng nhập và phân quyền có sẵn của Supabase, có bản thử riêng, chạy song song Sheets 1 tháng.
- Máy chủ hỏng là cả phòng dừng. Phải có sao lưu.
- Đổi KPI hay thưởng phải sửa code, không tự sửa ô được. Bạn nhắn thì Javis mới sửa.

## Vì sao chọn (b)

- Ảnh và thông tin sức khoẻ là phần hậu quả nặng nhất nếu lộ.
- Hồ sơ khách, ảnh, KPI nằm một chỗ, không phải làm hai lần.
- Thông báo không phải điểm khác nhau: cả hai đều báo qua Zalo/Telegram. Thông báo của app dạng web hay trễ hoặc mất, nhất là trên iPhone.

**Lưu ý:** ghi chú so sánh còn ghi "bắt đầu bằng Google". Đó là đề xuất **trước khi** bạn thêm hồ sơ khách và ảnh trước sau. Sau đó đề xuất đã đổi sang app riêng.

## Nên đổi sang (a) khi

- Đợt đầu chỉ cần tele nhập số và xem KPI, **không đưa ảnh vào app**.
- Hoặc CRM đang dùng đã giữ hồ sơ và ảnh, có phân quyền tốt.
- Hoặc bạn không muốn trả phí hằng tháng và chịu việc bảo trì.

## 3 câu còn mở

**1. Phòng khám dùng CRM nào?**
- CRM có cổng kết nối: nối vào, (b) làm nhanh hơn.
- Không có: phải nhập tay hoặc tải file, chậm hơn.
- CRM đã giữ cả hồ sơ lẫn ảnh: nghiêng về (a).

**2. Ai được xem ảnh trước sau?** (bác sĩ, CSKH, hay cả tele phụ trách)
- Cần khoá theo người và lưu ai đã mở: chọn (b).
- Không ai xem qua app: (a) dùng được.

**3. Ai chụp ảnh, bằng gì?**
- Bác sĩ chụp điện thoại và tải thẳng vào app: chọn (b).
- Ảnh vẫn giữ ở nơi khác: (a) dùng được.

## Dù chọn gì

- Chưa đưa ảnh khách thật vào khi chưa chốt ai được xem và chưa có đồng ý của khách.
- Không gửi ảnh hay thông tin bệnh qua tin báo Zalo/Telegram, chỉ gửi lời nhắc kèm link.
- **Cần kiểm lại luật:** ghi chú dẫn Nghị định 13/2023. Theo hiểu biết chung của Javis (không có trong ghi chú, chưa tra lại), Luật Bảo vệ dữ liệu cá nhân đã có hiệu lực từ 01/01/2026. Nên hỏi người làm pháp lý.

## Câu chốt

**Bạn chọn a hay b?** (trả lời "a" hoặc "b")

- **a**: web app Google, thử 1 team trước.
- **b**: app riêng ngay, thử 1 team rồi mới cả phòng (khuyến nghị).

Trả lời kèm 3 câu trên nếu đã có.
