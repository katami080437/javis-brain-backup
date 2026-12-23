---
type: research
status: done
created: 2026-12-21
updated: 2026-12-21
project: app-ho-so-khach
---

# Mua 2 khoá YubiKey cho app hồ sơ khách

Số liệu đọc ngày 21/12/2026. Chưa đặt hàng, chưa sửa app.

## 1. Kết luận

**Mua 2 chiếc YubiKey 5C NFC** (USB-C), nếu điện thoại và laptop đang dùng đều có cổng USB-C. Mẫu "5 NFC" là cổng USB-A, không cắm thẳng được vào điện thoại.

Ba điều cần biết trước khi trả tiền:

- **Trên điện thoại Android phải cắm USB, đừng trông vào chạm NFC.** Chạm NFC đăng nhập được, nhưng lấy khoá giải mã (PRF) qua NFC thì [tài liệu Yubico](https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html) ghi là không hỗ trợ (số liệu giữa 2025).
- **iPhone, iPad và Safari chưa nên dùng để mở dữ liệu.** Safari 26.4 có hỗ trợ nhưng [lỗi WebKit 311099](https://bugs.webkit.org/show_bug.cgi?id=311099) làm ra sai khoá.
- **Đường chắc nhất là laptop Windows 11 hoặc Mac, dùng Chrome/Edge, cắm USB.**

App hiện mở bằng mật khẩu chủ, chưa hỗ trợ khoá cứng (`projects/app-ho-so-khach/app/deploy/CAI-DAT.md`). Mua về chưa dùng được với app ngay.

## 2. So sánh 5 NFC và 5C NFC

| | YubiKey 5 NFC | YubiKey 5C NFC |
|---|---|---|
| Cổng | USB-A | USB-C |
| NFC | Có | Có |
| Firmware (trang bán của Yubico) | 5.8 | 5.8 |
| Giá niêm yết Yubico | 58 USD | 58 USD |
| Điện thoại Android USB-C | Cần đầu chuyển | **Cắm thẳng** |
| iPhone 15 trở lên, iPad USB-C | Cần đầu chuyển | **Cắm thẳng** (xem lỗi Safari ở mục 5) |
| iPhone 14 trở xuống (Lightning) | Chỉ NFC | Chỉ NFC |
| Laptop có USB-C | Cần đầu chuyển | **Cắm thẳng** |
| Laptop chỉ có USB-A | **Cắm thẳng** | Cần đầu chuyển |

Trang Yubico: [5C NFC](https://www.yubico.com/product/yubikey-5c-nfc/) và [5 NFC](https://www.yubico.com/product/yubikey-5-nfc/).

**Đừng mua nhầm:**

- "YubiKey 5C" (không có chữ NFC).
- Dòng Bio: đang dính thêm [lỗi WebKit 314934](https://bugs.webkit.org/show_bug.cgi?id=314934).
- Dòng FIPS: đắt hơn, app này không cần.

## 3. Nơi mua và giá

**Trang chính hãng Yubico không giao về Việt Nam.** [Trang mua và giao hàng của Yubico](https://www.yubico.com/support/shipping-and-buying-information/) liệt kê Vietnam trong danh sách không giao được, nên phải mua qua đại lý hoặc người bán trong nước.

| Người bán | 5C NFC, 1 chiếc | 5C NFC, 2 chiếc | 5 NFC, 2 chiếc | Ghi chú |
|---|---|---|---|---|
| [HPT Tech Store](https://hpttechstore.com/products/khoa-bao-mat-yubico-yubikey-5c-nfc) | 2.380.320đ | **4.760.640đ** | [4.760.640đ](https://hpttechstore.com/products/khoa-bao-mat-yubico-yubikey-5-nfc) | TP.HCM, giá gồm VAT, bảo hành 12 tháng, trang ghi còn hàng |
| [DigiBit](https://digibit.vn/yubikey-5c-nfc/) (Công ty Gu Công Nghệ) | 1.990.000đ | **3.980.000đ** | [3.160.000đ](https://digibit.vn/yubikey-5-nfc/) | Hà Nội và TP.HCM, giá gồm VAT, bảo hành 12 tháng, tồn kho chưa xác minh |
| [Yubico](https://www.yubico.com/sg/store/) (chỉ để tham chiếu) | 58 USD | 116 USD | 116 USD | Không giao về Việt Nam |
| [Fado, mua hộ Amazon Mỹ](https://fado.vn/us/amazon/yubico-yubikey-5c-nfc-two-factor-authentication-2fa-security-key-connect-via-usb-c-or-nfc-fido-certified-protect-your-online-accounts-B08DHL1YDL.html) | chưa xác minh | chưa xác minh | chưa xác minh | Trang chặn đọc tự động; kết quả tìm kiếm cho thấy khoảng 2 đến 2,1 triệu/chiếc, có thể đã cũ |

[Gu Công Nghệ](https://gucongnghe.com/san-pham/yubico-yubikey-5c-nfc/) cùng công ty với DigiBit (cùng giá, cùng địa chỉ), không tính là nơi thứ ba.

Liên hệ:

- DigiBit, 15 ngõ 113 Hoàng Cầu, Hà Nội, +84 985 600 466.
- HPT, info@hpt.vn, 028 38 266 206 (các trang HPT ghi nhiều số khác nhau).

### Ai là đại lý uỷ quyền

**Chưa xác minh được từ phía Yubico.** Hai bên tự nhận và lời tự nhận chỏi nhau:

- HPT [tự nhận](https://hpt.vn/giai-phap/detail/giai-phap-xac-thuc-khong-mat-khau-yubikey/9387) là đối tác phân phối **duy nhất** tại Việt Nam.
- DigiBit [tự nhận](https://digibit.vn/yubico/) là Gold Partner và đại lý uỷ quyền.

Cách kiểm trước khi chuyển tiền: mở [trang đối tác Yubico](https://www.yubico.com/support/partners/), chọn Vietnam trong ô tìm đối tác. Không thấy thì hỏi [DT Asia](https://dtasiagroup.com/yubico/), bên tự giới thiệu là nhà phân phối khu vực ASEAN (enquiry@dtasiagroup.com, +65 6266 2877).

**Gợi ý:** bên nào hiện trong trang đối tác Yubico thì mua bên đó. Nếu cả hai đều có, DigiBit rẻ hơn khoảng 780.000đ cho 2 chiếc. Nhớ lấy hoá đơn và hỏi điều kiện đổi trả.

## 4. Kiểm hàng chính hãng

1. Mở [yubico.com/genuine](https://www.yubico.com/genuine/) bằng Chrome, Firefox hoặc Opera.
2. Bấm **Verify Device**, cắm khoá, chạm vào khoá khi được hỏi, cho phép trang đọc hãng và mẫu.
3. Hiện **Verification Complete** là đúng hàng Yubico. Làm cho cả 2 chiếc.

Nguồn các bước: [bài hỗ trợ của Yubico](https://support.yubico.com/hc/en-us/articles/360013723419-How-to-Confirm-Your-Yubico-Device-is-Genuine) (đọc qua trích đoạn tìm kiếm, trang gốc không tải được bằng công cụ).

Kiểm thêm:

- Khoá firmware 5.7 trở lên xuất xưởng với **NFC tắt**, chỉ bật sau khi cắm vào nguồn USB khoảng 3 giây ([tài liệu Yubico](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-firmware-5.7.html)). NFC chạy được ngay khi chưa cắm lần nào là dấu hiệu khoá đã từng được cắm (suy luận, nên hỏi người bán).
- Khoá mới phải **chưa có PIN và chưa có passkey nào**. Xem bằng app Yubico Authenticator. Có sẵn thì trả lại.
- Không mua hàng cũ, hàng "like new".

Phép kiểm này xác nhận thiết bị do Yubico làm, không chứng minh khoá chưa qua tay ai.

## 5. Tương thích WebAuthn PRF / hmac-secret

PRF là cách trình duyệt xin khoá cứng sinh ra một chuỗi bí mật cố định để giải mã dữ liệu. Bên trong khoá là tính năng `hmac-secret`, có trên [YubiKey 5 Series](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html). Khoá làm được, điểm nghẽn là hệ điều hành và trình duyệt.

| Thiết bị, trình duyệt | USB | NFC | Mức chắc chắn |
|---|---|---|---|
| Windows 11, Chrome/Edge/Firefox | Được | Chưa xác minh (laptop thường không có đầu đọc NFC) | Theo Yubico |
| Windows 10 | Không | Không | Theo [Corbado](https://www.corbado.com/blog/passkeys-prf-webauthn) |
| macOS, Chrome | Được | Không áp dụng | Theo Yubico |
| macOS, Safari 26.4+ | Lỗi 311099 | Không áp dụng | Tránh |
| Android, Chrome | Được | **Không** | Theo Yubico (giữa 2025), cần thử máy thật |
| iPhone/iPad 26.4+ (mọi trình duyệt) | Có hỗ trợ, dính lỗi 311099 | Có hỗ trợ, dính lỗi 311099 | Tránh, chưa thấy ai xác nhận chạy đúng |
| iPhone/iPad dưới 26.4 | Không | Không | Theo Yubico và Corbado |
| Linux | Chưa xác minh | Chưa xác minh | |

Chi tiết phần chưa chắc:

- **Android NFC:** tháng 7/2026 Google Play Services [thêm đăng nhập bằng khoá CTAP2 qua NFC](https://www.yubico.com/blog/google-play-services-adds-support-for-nfc-enabled-fido2-security-keys-how-yubico-makes-android-passkey-authentication-seamless/), bài này không nhắc đến PRF. Chưa thấy nguồn nào xác nhận PRF qua NFC đã chạy trên Chrome.
- **Safari:** lỗi 311099 trả ra chuỗi còn bị mã hoá, khác với kết quả của Chrome, nên dữ liệu khoá trên Safari không mở được trên Chrome và ngược lại. Bản vá có trong Safari Technology Preview 241 (bản thử). Lỗi vẫn để trạng thái NEW, chưa xác minh được bản Safari chính thức nào đã có vá. Khi vá, chuỗi Safari trả ra sẽ đổi.
- **Tài liệu Yubico** viết iOS không hỗ trợ là trước khi có [Safari 26.4](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/).

**Yêu cầu khi làm tính năng trong app sau này:**

- Đặt `userVerification: "required"` (bắt nhập PIN). Theo [chuẩn WebAuthn](https://www.w3.org/TR/webauthn-3/#prf-extension), PRF dùng bí mật của nhánh đã xác minh người dùng.
- Khoá cứng gắn với tên miền. **Chốt tên miền app trước rồi mới đăng ký**, đổi tên miền là phải đăng ký lại.
- Chặn đăng ký và mở khoá trên Safari cho đến khi thử đúng.
- Thử bắt buộc: đăng ký trên laptop, mở lại trên điện thoại, kết quả giải mã phải giống nhau.

## 6. Đăng ký khoá chính và khoá dự phòng

Hai khoá **không sao chép được cho nhau**, mỗi khoá sinh bí mật riêng. App cần bọc khoá bí mật của chủ thành 2 bản, mỗi bản mở được bằng 1 YubiKey. Đây là phần app **chưa có**.

### Chuẩn bị (mỗi khoá)

1. Kiểm chính hãng (mục 4), cắm nguồn USB để bật NFC.
2. Dán nhãn A (dùng hằng ngày) và B (dự phòng), ghi số serial.
3. Đặt PIN FIDO2 bằng Yubico Authenticator, từ 6 ký tự. Sai 3 lần liền phải rút ra cắm lại, [sai 8 lần liền thì khoá chết](https://docs.yubico.com/hardware/yubikey/yk-tech-manual/yk5-apps-fido.html), chỉ còn cách xoá trắng và mất hết đăng ký.

### Đăng ký vào app (khi app đã hỗ trợ)

1. Trên laptop, Chrome hoặc Edge, đăng nhập chủ bằng mật khẩu hiện tại.
2. Thêm khoá A: nhập PIN, chạm khoá. App lấy chuỗi PRF và bọc một bản khoá bí mật.
3. Thêm khoá B ngay trong cùng buổi, làm y như vậy.
4. Đăng xuất. Mở thử bằng A, rồi mở thử bằng B.
5. Cắm từng khoá vào điện thoại Android, mở thử lại.
6. Giữ bản khôi phục ngoại tuyến (USB trong két và bản in giấy, như `thiet-ke.md`). Chỉ bỏ cách mở bằng mật khẩu hằng ngày sau khi cả A, B và bản khôi phục đều đã thử được.
7. Cất B ở nơi khác hẳn chỗ để A. PIN không dán chung với khoá.
8. 3 tháng một lần, lấy B ra mở thử rồi cất lại.

### Mất 1 khoá

1. Dùng khoá còn lại mở app.
2. Xoá khoá đã mất khỏi app (cả đăng ký lẫn bản bọc), đăng xuất mọi phiên.
3. Mua khoá mới, đăng ký như trên, thử mở.
4. Nghi bị lấy cắp **và lộ PIN**: tạo cặp khoá chủ mới và niêm phong lại dữ liệu. Chỉ xoá đăng ký là chưa đủ nếu kẻ lấy đã có bản sao dữ liệu.
5. Tìm lại được khoá cũ: gỡ khỏi app trước, rồi mới reset để dùng lại.

Khoá mất không [vô hiệu hoá từ xa được](https://support.yubico.com/hc/en-us/articles/360013647620-Losing-your-YubiKey), và Yubico [khuyên đăng ký sẵn khoá dự phòng](https://www.yubico.com/blog/your-top-yubikey-questions-answered/) (hai nguồn này đọc qua trích đoạn tìm kiếm).

**Mất cả 2 khoá:** chỉ còn bản khôi phục ngoại tuyến. Mất nốt bản đó là mất dữ liệu.

## 7. Việc cần làm trước khi đặt

- [ ] Xem điện thoại: Android hay iPhone, cổng USB-C hay Lightning. **Nếu dùng iPhone thì tính sẵn là chỉ mở dữ liệu trên laptop.**
- [ ] Xem laptop: có cổng USB-C không, Windows 10 hay 11. Windows 10 không dùng được cách này.
- [ ] Chốt mẫu (mặc định 5C NFC).
- [ ] Kiểm trang đối tác Yubico rồi đặt 2 chiếc.
- [ ] Muốn thử trước khi app hỗ trợ: dùng một trang thử PRF của bên thứ ba như [passkeyprf.com](https://www.passkeyprf.com/), chỉ thử, không đưa dữ liệu thật vào. Xong xoá passkey thử khỏi khoá.
