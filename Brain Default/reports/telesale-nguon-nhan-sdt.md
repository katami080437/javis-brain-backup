# Telesale nhận SĐT khách từ đâu

Kiểm ngày 13/12/2026, chỉ đọc. Không sửa, thêm hay gửi dữ liệu nào ra ngoài.

## Kết luận

**Chưa xác định được tele nhận SĐT mới qua kênh nào.**

- **Chắc chắn cao:** khách nhắn SĐT vào chat fanpage, sau đó có đơn trong Pancake POS do tài khoản trực page (Trịnh Hoa) xử lý.
- **Không thấy bằng chứng:** POS hoặc Google Sheets là nơi chia số cho từng tele.
- **Suy đoán, chắc chắn thấp:** trực page báo số cho tele qua một kênh ngoài các hệ thống đọc được (có thể Zalo hoặc nói miệng).
- **Đính chính:** câu trả lời trước đó trong ngày của Javis ("tele lấy số từ đơn POS rồi tự nhập") chưa có bằng chứng.

## Ba chặng

| Chặng | Tìm được | Mức chắc |
|---|---|---|
| 1. SĐT sinh ra ở đâu | Chat fanpage, rồi thành đơn POS | Cao |
| 2. Ai chuyển cho tele | Nhiều khả năng là trực page; chưa thấy kênh và quy tắc chia | Thấp |
| 3. Tele nhận và ghi ở đâu | Liên hệ khách qua điện thoại, Zalo. Ghi bảng team khi có lịch hẹn | Nơi ghi: cao. Nơi nhận: chưa rõ |

## Bằng chứng theo nguồn

### Pancake POS

Đã xem 600 đơn mới nhất của shop Trĩ (30/11 đến 13/12) và 400 đơn của shop Cô bé (17/11 đến 13/12).

- Đơn đã xử lý đều ghi người bán là Trịnh Hoa; đơn mới phần lớn chưa gán ai.
- Không thấy đơn nào gán cho tele.
- 8 đơn Trĩ mới nhất đã xem chi tiết: không có người chăm sóc, không có tag.
- 40 đơn Trĩ đã xử lý gần nhất: ghi chú trống, không ghi tên tele.
- Chưa loại trừ được: tele có tự mở POS để xem số hay không, vì dữ liệu đã đọc không ghi lượt xem.

### Google Sheets

- **Bảng team Dung, Thơm, Nhung (tab Tháng 12):** có Ngày ra số, Nguồn, Tên KH, TELE. Không có cột SĐT.
- **Đối chiếu POS:** 3/3 khách lấy mẫu ở bảng team khớp tên và ngày với đơn POS Trĩ. Vậy các khách này đã có trên POS, nhưng chưa biết số đến tay tele bằng cách nào.
- **File tele (tab Nhap):** chỉ nhập số lượng "SĐT nhận" mỗi ngày, không nhập từng số. File mẫu đã xem (tele Nguyệt) để trống cột này từ 01/12 đến 13/12.
- **File TRỰC PAGE:** chỉ có tổng mess và tổng SĐT theo ngày, không chia theo tele.
- **File TỔNG (đoạn trích khi tìm Drive), tháng 12:** SĐT theo CRM là 518, SĐT tele nhập đã nhận là 264, lệch 254.
- **Bảng DANH SÁCH NHÂN SỰ TELESALE:** có cột SĐT Zalo, dùng đối chiếu ở mục dưới.

### Zalo

**Không đọc trực tiếp được:** Javis chưa nối Zalo (thiếu gói `javis.zalo`), hộp thư khách không có hội thoại Zalo nào.

Dấu hiệu gián tiếp từ chat fanpage (giờ Việt Nam):

| Hội thoại (đuôi mã) | Khách gửi số | Trực page gửi Zalo trợ lý | Số Zalo (đuôi) | Khớp nhân sự |
|---|---|---|---|---|
| …2193, 13/12 | 20:07 | 20:54 | …9084 | Nguyễn Thị Huệ |
| …1601, 13/12 | 19:52 | 20:34 | …9086 | Không có trong danh sách |
| …8841739, 12/12 | 21:29 | 21:49 | …8074 | Đào Thị Thơm |
| …3141964, 12/12 | 07:38 | 08:26 | …8074 | Đào Thị Thơm |
| …1245, 12/12 | 16:49 | 17:19 | …8074 | Đào Thị Thơm |

Điều này cho thấy trực page biết số Zalo nào đang phụ trách khách. Nó **chưa chứng minh** trực page chuyển SĐT qua Zalo, cũng chưa chứng minh người đứng tên số đó là người gọi (tên gửi khách là tên trợ lý).

### Chat fanpage và CRM (Pancake hội thoại)

- Trực page xin số, khách gửi, trực page thường nhắn "chú ý điện thoại" sau ít phút.
- Một ca tối 11/12: khoảng 10 phút sau đó trực page đã biết kết quả cuộc gọi. Vậy người gọi báo ngược lại cho trực page rất nhanh.
- Page TRĨ 1: chỉ thấy tài khoản quản trị và trực page, không thấy tài khoản tele hay gán hội thoại cho tele.
- Page Cô bé và TRĨ 2 mới đọc rất ít hội thoại, nên kết luận chủ yếu dựa trên Trĩ.

## Điểm đẩy SĐT đề xuất

**Một điểm duy nhất:** đúng kênh mà trực page đang dùng để báo số mới cho tele. Javis đẩy vào đó, giữ nguyên cách chia hiện tại.

**Chưa triển khai được vì còn thiếu:**

- Tên kênh hoặc nhóm đó.
- Quy tắc chọn tele cho từng số.
- Javis có gửi được vào kênh đó không (nếu là Zalo thì phải nối Zalo trước).

Không nên thêm tab mới hay gán trên POS khi chưa xác nhận, vì như vậy là tạo cách làm mới.

## Ba câu cần chủ hoặc trưởng nhóm tele xác nhận

1. Trực page báo SĐT mới cho tele bằng cách nào: nhóm Zalo (tên gì), nhắn riêng, nói trực tiếp, hay tele tự mở POS?
2. Ai quyết định số nào thuộc tele nào, theo quy tắc gì?
3. Số Zalo trợ lý đuôi …9086 là máy của ai, và mỗi số trợ lý có đúng một tele dùng không?

## Chưa kiểm được

- **Zalo của tele và các nhóm Zalo:** chưa có kết nối.
- **Một số file Drive bên ngoài** (lịch team, data, báo cáo trực page cũ): hai lượt tìm đang chờ chủ duyệt, Javis không tự xác nhận (mã `dfbdb91a`, `55d46770`). Trong đó có thể có bảng chia data.
- **Hội thoại:** chỉ đọc mẫu trong khoảng 09/12 đến 13/12.

## Việc còn lại của chủ

- Xác nhận kết luận bằng ba câu trên.
- Quyết định có cho Javis đẩy SĐT vào kênh đó không.
