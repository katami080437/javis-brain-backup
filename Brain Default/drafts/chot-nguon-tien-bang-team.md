---
type: own-note
status: chờ chủ chọn
created: 2026-12-21
---

# Chốt nguồn tiền cho bảng team

**Trạng thái: chờ chủ chọn**

## Chọn 1 hay 2?

Anh đã chốt lúc 12:42 ngày 21/12: **kế toán nhập sheet KẾ TOÁN, Javis đẩy lên app** (quyết định 6, `projects/app-ho-so-khach/thiet-ke.md`). Kế toán không cần tài khoản app. Bảng team vẫn lấy tiền từ sheet qua công thức, không ai phải đổi thói quen. [N1] [N9]

Hai cách dưới đây khác nhau ở mức tự động hoá:

1. **Javis tự đẩy và đối chiếu** - kế toán nhập sheet, Javis chạy workflow hằng ngày đẩy lên app và kiểm tra.
2. **Kế toán tự đối chiếu** - kế toán nhập sheet, Javis đẩy lên app nhưng không có workflow kiểm tra tự động, kế toán so tổng bằng tay.

**Đề xuất: chọn 1**, bật sau khi app lên VPS và chạy song song khớp số 2-3 tuần.

- Lý do chọn 1: phát hiện lệch sớm, kế toán không thêm bước so tay.
- Trong lúc chờ app chạy thật: kế toán nhập sheet như cũ, chưa đẩy gì lên app.

## 1. Hiện trạng

### Chiều đã chốt (quyết định 6, 12:42 ngày 21/12) [N1]

Kế toán vẫn nhập tiền ở sheet KẾ TOÁN (tab `Nhap_tien`). Javis đọc sheet, niêm phong từng dòng bằng khoá công khai của chủ, rồi đẩy lên app (`scripts/day-tien.mjs` -> `POST /api/javis/thu-tien`). Khoá dòng = mã KH + ngày hẹn; dòng không đổi thì bỏ qua; dòng sửa thì phiếu mới thay phiếu cũ. Tele lấy từ CRM theo mã KH. Kế toán không cần tài khoản app. [N1]

Script đã code xong và test đạt 74/74. Chưa tạo lịch chạy hằng ngày vì app chưa có VPS. [N4] [N9]

### Bảng và cột tiền

Đường đi của tiền hiện nay [N2]:

`KẾ TOÁN / Nhap_tien` -> `Nhap_doanh_thu` -> tab `Tien` của bảng team -> cột tiền trên tab tháng -> file tele, TỔNG, báo cáo

| Nơi | Cột | Ý nghĩa | Ai ghi |
|---|---|---|---|
| KẾ TOÁN, `Nhap_tien` | J | Chọn khách (A, B, C tự điền) | Kế toán |
| KẾ TOÁN, `Nhap_tien` | D, E, F | Cọc, Doanh thu, XN+GĐVC | Kế toán |
| KẾ TOÁN, `Nhap_tien` | G, H, I | Tên khách, kiểm tra ✓/⚠, khoá | Công thức |
| Bảng team, tab `Tháng 12` | N, O, P | Cọc, Doanh thu, XN+GĐVC | Công thức |
| Bảng team, tab `Tháng 12` | R (Dung, Nhung), Q (Thơm) | Tổng bill | Công thức |

- 3 bảng team: Dung, Thơm, Nhung. [N2]
- **Nguồn doanh thu đang dùng:** số kế toán nhập ở `Nhap_tien` (tháng cũ lưu ở `Nhap_tien_luu`). Không dùng số tele nhập, không dùng CRM. [N2] [N5] [N6]
- **Doanh số = Doanh thu + XN+GĐVC.** Cọc không cộng. [N2]
- Vị trí cột lấy theo ghi chép trong brain, **cần xác minh** trên bảng thật (lượt chạy này không được đọc Google Sheets).

[File KẾ TOÁN](https://docs.google.com/spreadsheets/d/1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y/edit)

### App

- **App hồ sơ khách** (`projects/app-ho-so-khach/app/`). Code xong, chưa chạy thật: còn chờ VPS thứ hai và tên miền phụ. [N1]
- Tài khoản: lễ tân, bác sĩ. Kế toán không có tài khoản (quyết định 6). [N1]
- Script `day-tien.mjs` đẩy từng dòng sheet lên app dưới dạng phiếu thu đã niêm phong. Chỉ đẩy Doanh thu (ô `so_tien`) vào số tổng; **thiếu XN+GĐVC** so với doanh số, cần sửa trước khi dùng. [N4]

## 2. So sánh

| | Cách 1: Javis tự đẩy và đối chiếu | Cách 2: Kế toán tự đối chiếu |
|---|---|---|
| Kế toán mỗi ngày | Nhập `Nhap_tien` như bây giờ | Nhập `Nhap_tien` + so tổng app cuối ngày |
| Javis mỗi ngày | Chạy 08:00, đẩy lên app, đối chiếu, báo lỗi | Đẩy lên app (không kiểm tra tự động) |
| Chủ mỗi ngày | Xử lý dòng bị Javis báo lỗi (nếu có) | Xử lý khi kế toán báo lệch |
| Điều kiện | App chạy thật + sửa `day-tien.mjs` (thêm XN+GĐVC) | App chạy thật + sửa `day-tien.mjs` |
| Quyền ghi sheet | Javis đã có (phiên claude.ai trên VPS, hạn 09/01/2027) [N8] | Javis cũng cần phiên này để đẩy lên app |
| Quyền đọc app | Javis cần `JAVIS_TOKEN` và đường đọc tổng (đã có `/api/javis/tong`) | Không cần |
| Bảng team | Không đổi, vẫn lấy từ sheet qua công thức | Không đổi |
| Rủi ro lệch số | Phát hiện sớm (workflow kiểm hằng ngày) | Phát hiện muộn (kế toán so tay hoặc bỏ sót) |
| Kế toán cần tài khoản app | Không [N1] | Không [N1] |

## 3. Cách 1: Javis tự đẩy và đối chiếu (mô tả đề xuất, chưa tạo gì)

### Phải sửa trước khi bật

1. `day-tien.mjs`: thêm trường `xn_gdvc` vào số tổng ẩn danh của app (hiện chỉ đẩy `so_tien` = Doanh thu). [N4]
2. App cần VPS thứ hai và tên miền phụ. [N1]
3. Dòng bị xoá khỏi sheet: app chưa tự xoá theo (ghi trong quyết định 6). Cần quy ước: sửa số về 0 thay vì xoá dòng, hoặc bổ sung logic xoá. [N1]

### Agent

- Dùng lại agent **Kế toán KPI và thưởng telesale** (`agents/ke-toan-kpi-thuong-telesale.md`), không tạo agent trùng. [N7]
- Vai trò trong luồng này: đối chiếu, báo chỗ lệch. Không sửa công thức, cột khoá, quyền chia sẻ.

### Workflow "đẩy và đối chiếu tiền sheet - app"

**Giờ chạy:** 08:00 hàng ngày (đề xuất). Lấy dòng mới và quét lại 7 ngày để bắt dòng sửa.

**Nguồn đọc**
- KẾ TOÁN: `Nhap_tien`, `Nhap_tien_luu`.
- 3 bảng team, tab tháng hiện tại và tháng liền trước: B ngày hẹn, D mã KH, L trạng thái, M tele.
- App: `/api/javis/tong` (đã có) để đối chiếu tổng.

**Các bước**
1. Đọc `Nhap_tien` trên sheet: cột J (chọn khách), D (Cọc), E (Doanh thu), F (XN+GĐVC), H (kiểm tra).
2. Lọc dòng mới hoặc dòng có thay đổi (so hash với lần đẩy trước).
3. Chạy `day-tien.mjs` với các dòng cần đẩy.
4. Đọc lại `/api/javis/tong` trên app.
5. So tổng Cọc + Doanh thu + XN+GĐVC trên app với tổng trên sheet cho cùng khoảng ngày.
6. Kiểm cột H: liệt kê dòng có ⚠.
7. Kiểm cột N, O, P trên 3 bảng team: có hiện đúng số không.
8. Báo kết quả.

**Kiểm tra sau khi đẩy**
- Cột H là ✓ ở mọi dòng mới.
- Tổng app = tổng sheet cho cùng các dòng.
- Cột N, O, P bảng team hiện đúng số (xác nhận công thức không gãy).

**Báo lỗi** (gửi về chat web và hộp thư, ghi rõ mã KH và số tiền)
- Không đọc được sheet hoặc hết phiên đăng nhập: dừng, không đẩy.
- `day-tien.mjs` trả `loi` không rỗng: báo từng dòng lỗi.
- Sheet đã có dòng sửa nhưng app từ chối thay: không ghi đè, hỏi chủ.
- Cột H ra ⚠: báo ngay.
- Tổng app lệch tổng sheet: báo kèm chênh lệch.
- Ngày không có dòng mới: vẫn báo "0 dòng" để phân biệt với job hỏng.

**Điều kiện chạy nền:** ghi sheet đang dựa vào phiên đăng nhập claude.ai trên VPS, hạn 09/01/2027, hết hạn là job hỏng. [N8]

**Chạy thử:** 2-3 tuần sau khi app lên VPS, chạy workflow nhưng **chỉ đọc và đối chiếu**, chưa đẩy thật. Khớp liên tục thì bật đẩy. [N1]

## 4. Cách 2: kế toán tự đối chiếu (nháp hướng dẫn, chưa gửi)

Áp dụng **từ khi app chạy thật**. Kế toán nhập sheet y như bây giờ, không cần tài khoản app.

### Mỗi khi thu tiền (kế toán nhập ngay trong ngày)

**Trên sheet** (không đổi so với hiện tại)

1. Mở file KẾ TOÁN. Kiểm ô chọn tháng `Mo_bang_team!B9` đúng tháng.
2. Sang tab `Nhap_tien`, dòng trống tiếp theo, chọn khách ở **cột J**.
3. Nhập **D Cọc, E Doanh thu, F XN+GĐVC**. Không gõ vào A, B, C, G, H, I.
4. Xem cột H: ✓ là được. Có ⚠ thì kiểm lại mã và ngày hẹn.

Javis tự đẩy dữ liệu từ sheet lên app mỗi ngày. Kế toán không cần mở app.

### Cuối ngày (bước thêm so với hiện tại)

5. Nhờ chủ mở app, xem tổng thu hôm nay.
6. So với tổng Doanh thu + XN+GĐVC các khoản hôm đó trên sheet. Lệch thì dò từng khoản.

### Khi sai hoặc đặc biệt

- **Không thấy khách ở cột J:** báo tele kiểm bảng team (mã KH, ngày hẹn, trạng thái, tên tele).
- **Sửa số trong ngày:** sửa trên sheet, Javis sẽ cập nhật app lần đẩy kế tiếp.
- **Sửa số ngày cũ:** sửa trên sheet, báo chủ. Javis quét lại 7 ngày nên sẽ bắt được.
- **Hoàn tiền:** ghi trên sheet (số âm). App chưa nhập được số âm, cần bổ sung. [N4]

### Lưu ý cho chủ (không đưa vào hướng dẫn)

Cách 2 ít tốn token hơn vì không có workflow kiểm tra hằng ngày. Nhưng lệch số chỉ phát hiện khi kế toán so tay, có thể bỏ sót.

## 5. Cần xác minh

- `day-tien.mjs` hiện chỉ đẩy `so_tien` (Doanh thu), chưa đẩy XN+GĐVC vào số tổng ẩn danh. Cần kiểm code có trường riêng cho XN+GĐVC chưa. [N4]
- Mã KH trên bảng team và sheet kế toán có trùng mã lead FasterCRM mà app dùng không (app chốt dùng mã CRM, sheet đang có mã dạng KH25318, 17956). [N1] [N2]
- Vị trí các cột tiền trên bảng thật, gồm cả bảng Nhung.
- Khoản cọc thu trước ngày hẹn ghép vào lần hẹn nào.
- Ai xử lý dòng khách chung 2 tele (dấu "+"): sheet đang chia đôi, app chỉ gắn một tele theo CRM. [N2] [N4]
- Dòng bị xoá khỏi sheet: app chưa tự xoá. Cần quy ước sửa về 0 hay bổ sung logic.

## Nguồn

- [N1] `projects/app-ho-so-khach/thiet-ke.md` (mục 5, 7, quyết định 6 ngày 21/12)
- [N2] `bao-cao/checking-ads-telesale/ban-giao.md` (mục 2-5, các mục 02/12, 09/12, 10/12)
- [N3] memory Claude `app-ho-so-khach-5-vai-tro.md`
- [N4] `projects/app-ho-so-khach/app/` (`server.mjs`, `public/app.js`, `scripts/day-tien.mjs`, `deploy/CAI-DAT.md`)
- [N5] memory Claude `doanh-thu-lay-tu-bang-ke-toan.md` (MEMORY.md index)
- [N6] memory Claude `nguon-so-lieu-bao-cao-nhan-su.md` (MEMORY.md index)
- [N7] `agents/ke-toan-kpi-thuong-telesale.md`
- [N8] memory Claude `gia-han-dang-nhap-claude-ket-noi-google.md` (MEMORY.md index)
- [N9] `memory/conversations/2026-12-21.md` (12:44: "kế toán nhập sheet rồi m đẩy lên app được mà")
