---
type: note
created: 2026-12-24
updated: 2026-12-24
status: cho-chu-tra-loi
---

# Xác minh: file Excel kho có tính phần lễ tân đang cầm không?

> Ghi chú để chủ xem và trả lời. Liên quan việc tách kho tổng và kho mini lễ tân trên app
> hs.byetri.vn ngày 24/12/2026. Nguồn: [[kho-tach-tong-va-mini-le-tan]],
> [[kho-mini-le-tan-danh-sach-11-san-pham]], [[kho-vtyt-t12-chuyen-sang-app]].

## Câu hỏi cần chủ trả lời

**Số tồn trong file Excel "Xuất_nhập_kho_VTYT_T12_2026" (cột Tồn cuối kỳ) có tính luôn cả số
hàng lễ tân đang cầm ở kho mini không, hay chỉ là số nằm ở kho tổng (kho chính)?**

- [ ] (A) File CHỈ là kho tổng, chưa gồm hàng lễ tân cầm.
- [ ] (B) File đã gồm CẢ hàng lễ tân đang cầm (tồn = kho tổng + lễ tân cầm).

## Giả định hiện tại của Javis (đang chạy theo cách này)

Javis đang giả định theo phương án **(A)**: file Excel chỉ là kho tổng, CHƯA gồm hàng lễ tân cầm.

Vì giả định (A), khi nhập số kho mini lễ tân vào app, Javis **không trừ bớt kho tổng** - coi
hàng kho mini là phần riêng, cộng thêm, không nằm trong con số tồn cuối kỳ của file.

## Nếu chủ chọn (B) thì phải sửa

Nếu file đã tính cả phần lễ tân cầm (phương án B), thì con số tồn trong file đã bao gồm hàng ở
kho mini. Khi đó:

- **Kho tổng đúng = tồn trong file - số đã nhập vào kho mini** (tức phải TRỪ kho tổng đúng bằng
  số kho mini, để không đếm trùng một món hai lần).
- Nói cách khác: số kho mini nhập vào được **tách ra TỪ** con số của file, không phải cộng thêm.
- Hiện Javis đang cộng thêm (không trừ), nên nếu đáp án là (B) thì kho tổng trên app đang **dư**
  đúng bằng tổng số đã đưa sang kho mini, cần chỉnh lại.

## Số kho mini đã nhập (để chủ đối chiếu khi trả lời)

| Sản phẩm | Kho mini đã nhập |
|---|---|
| Mỡ sinh cơ | 54 |
| Kem hồng | 28 |
| Gel phục hồi (Rejuvaskin) | 17 |
| Gel tái tạo (gel đỏ) | 16 |
| Ngâm trĩ bột | 16 |
| Dung dịch vệ sinh | 10 |
| Dung dịch ngâm trĩ | 8 |
| Tụ huyết / Băng vệ sinh / Thụt | 0 |

Nếu chọn (B), kho tổng của từng món ở trên sẽ bị trừ đúng bằng cột "Kho mini đã nhập".

## Ghi chú giới hạn

File Excel gốc "Xuất_nhập_kho_VTYT_T12_2026" KHÔNG còn lưu trong vault, nên Javis không mở lại
được để tự đọc và tự kết luận - chỉ con người xem file (hoặc biết cách lập file) mới trả lời chắc
chắn được A hay B. Vì vậy cần chủ xác nhận.
