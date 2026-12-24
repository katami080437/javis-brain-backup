# Xác minh: Tách hay giữ chung "Thụt nhỏ" vs "Thụt to"

> Báo cáo cho chủ quyết định. Việc do Javis chạy nền (task t_4fc4f9c9e55f), chế độ chỉ đọc dữ liệu.
> Ngày lập: 24/12/2026. Nguồn: hội thoại 24/12, seed app hồ sơ khách, Bảng mã dịch vụ, file kho VTYT T12.

## Tóm tắt nhanh

App hồ sơ khách hiện **chỉ có một món "Thụt"**, kho tổng còn **186**, kho mini lễ tân đang 0. Nhưng khi lễ tân đếm hàng tay thì lại ghi **hai dòng riêng: "Thụt nhỏ" và "Thụt to"** (cả hai đều 0). Tức ngoài thực tế có vẻ là hai loại, còn trên sổ sách chỉ là một.

**Trong toàn bộ brain không có bất kỳ số liệu nào chia 186 cái đó ra nhỏ hay to.** Vì vậy Javis không thể tự gán. Đề xuất: **tách thành 2 món để quản từ nay về sau, còn 186 cái tồn thì để kho đếm tay rồi nhập**, Javis không đoán.

## Hiện trạng

**1. Trên app (file `projects/app-ho-so-khach/app/server.mjs` dòng 208):** "Thụt" là **một** sản phẩm duy nhất, nằm nhóm "Bán" (điều dưỡng bán được), slug `thuoc_thut`. Không có biến thể nhỏ/to.

**2. Kho tổng:** còn **186** đơn vị "Thụt" (số nêu trong hội thoại 24/12, dòng 1984). Đây là số sống trong CSDL app trên hs.byetri.vn, không nằm trong repo nên Javis không đọc trực tiếp được từ phiên nền này; con số 186 lấy theo ghi nhận của chủ và Javis ngày 24/12.

**3. Kho mini lễ tân:** "Thụt" = 0 (chưa chuyển hàng sang kho mini).

**4. Lễ tân đếm tay (hội thoại 24/12, dòng 1950-1951):** liệt kê tách bạch:
- `Thụt nhỏ : 0`
- `Thụt to : 0`

Đây là tín hiệu DUY NHẤT trong brain cho thấy thực tế tồn tại hai loại. Nhưng cả hai đang là 0, nên không suy ra được số nào thuộc loại nào.

**5. File kho VTYT T12 2026 (`Xuất_nhập_kho_VTYT_T12_2026.xlsx`):** cũng chỉ có **một** dòng "Thụt", được Javis khớp tên thành "Thụt Rửa" khi nhập (hội thoại dòng 1869). File gốc không tách nhỏ/to.

**6. Bảng mã dịch vụ (`1jTHNMRZCp...`, tab BẢNG MÃ):** **không có** mục "Thụt". Bảng này chỉ chứa dịch vụ bán cho khách (Cô bé, Phụ khoa, Hậu môn, Trĩ J40...). "Thụt" là **vật tư/sản phẩm chăm sóc**, không phải dịch vụ tính tiền, nên không nằm ở đây.

## Phân tích

### Căn cứ ĐỂ TÁCH thành 2 món
- **Lễ tân đã phân biệt nhỏ/to khi đếm tay.** Nếu đây thật là hai quy cách khác nhau (khác dung tích, khác giá nhập, khác đối tượng dùng) thì gộp chung sẽ che mất loại nào đang cạn, làm sai lúc đặt mua lại và lúc đối chiếu kho mini.
- Tách giúp phiếu nhập, phiếu xuất và điều dưỡng bán sau này ghi đúng loại ngay từ đầu, không phải sửa ngược.

### Căn cứ ĐỂ GIỮ CHUNG (hoặc khoan tách)
- **Mọi sổ sách hiện có đều để một món:** app (1 sản phẩm), file Excel kho (1 dòng), kho tổng (186 gộp). Không có chỗ nào tách sẵn.
- **Không có dữ liệu để chia 186.** Không có bảng giá nhỏ/to, không có lịch sử nhập theo quy cách, không có ghi chú cách dùng. Chia ra lúc này chỉ là đoán, dễ làm lệch kho.
- **Telesale và bảng team không giúp gì:** các bảng đó theo dõi dịch vụ và doanh thu (Trĩ, Cô bé...), không theo dõi vật tư chăm sóc như Thụt, nên không có căn cứ nào cho việc tách.
- Có khả năng "nhỏ/to" chỉ là cách lễ tân nói miệng cho cùng một món, chưa chắc là hai mã hàng thật.

### Mấu chốt chưa biết
Chỉ chủ (hoặc thủ kho/lễ tân) mới trả lời được: **Thụt nhỏ và Thụt to có phải hai loại hàng khác nhau thật không (khác giá/khác quy cách), hay chỉ là một món được gọi khác nhau?** Và nếu khác, **trong 186 cái đang tồn, bao nhiêu là nhỏ, bao nhiêu là to** - cái này phải đếm tay, không suy ra được từ dữ liệu.

## Đề xuất

Javis nghiêng về phương án **tách món nhưng không tự chia tồn**. Cụ thể, mời chủ chọn một trong ba:

**A. Tách 2 món, đếm lại 186 (Javis khuyến nghị).**
Tạo hai sản phẩm "Thụt nhỏ" và "Thụt to" trong app. 186 cái đang ở kho tổng tạm để nguyên dưới một mục "Thụt (chưa phân loại)" hoặc để 0 cả hai, chờ thủ kho đếm tay rồi nhập đúng số nhỏ/to. Từ nay nhập/xuất/bán ghi theo loại. An toàn nhất vì không đoán số.

**B. Tách 2 món, dồn hết 186 vào một loại.**
Nếu chủ biết chắc 186 cái hiện tại toàn là nhỏ (hoặc toàn là to) thì báo loại, Javis gán hết 186 vào đó, loại kia để 0. Nhanh nhưng phải chủ xác nhận loại, Javis không tự quyết.

**C. Giữ nguyên một món "Thụt".**
Nếu nhỏ/to thực chất là một món, chỉ là cách gọi, thì không tách. Khi đó cần dặn lễ tân đếm chung một dòng "Thụt" cho khớp app.

### Việc còn lại của chủ (Javis không tự làm)
1. Trả lời: Thụt nhỏ và Thụt to có phải hai loại hàng khác nhau không?
2. Nếu tách: 186 cái tồn chia thế nào (chọn A hoặc B ở trên).
3. Báo lại Javis để cập nhật app và kho tổng cho khớp.

---
_File: `exports/xac-minh-thut-nho-lon.md`. Số liệu 186 và danh sách lễ tân lấy theo hội thoại 24/12/2026; cấu trúc một món "Thụt" xác nhận trong `server.mjs:208`._
