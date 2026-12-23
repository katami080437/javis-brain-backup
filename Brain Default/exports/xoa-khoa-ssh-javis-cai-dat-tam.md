# Xoá khoá SSH tạm `javis-cai-dat-tam`

**Trạng thái:** CHƯA XOÁ - đang chờ chủ tự làm trên hPanel. Javis không có quyền đăng nhập hPanel nên không tự xoá được.

Khoá này là khoá Javis dùng tạm để cài **app hồ sơ khách** (hs.byetri.vn) lên máy chủ app mới. Sau khi app chạy ổn thì nên xoá để giảm bề mặt tấn công.

Máy chủ app mới: **srv2295264**, IP **191.45.9.226** (hs.byetri.vn). Khoá nằm trên máy này, KHÔNG phải trên máy đang chạy Javis.

## Điều kiện trước khi xoá

Chỉ xoá khi CẢ HAI điều kiện dưới đây đã đạt:

1. **App chạy ổn** - app hồ sơ khách (hs.byetri.vn) chạy bình thường trên máy chủ app mới, không còn cần Javis vào cài lại.
2. **Dữ liệu khách thật đã nạp lên** - hồ sơ khách thật đã được nạp xong lên app hồ sơ khách này.

Nếu còn một trong hai chưa xong, giữ khoá để Javis vào sửa tiếp.

## Các bước xoá

1. Đăng nhập **hPanel**.
2. Vào **VPS** → chọn máy chủ app mới **srv2295264** (IP 191.45.9.226, hs.byetri.vn). KHÔNG chọn máy đang chạy Javis.
3. Mở mục **Khóa SSH**.
4. Bấm **Quản lý**.
5. Tìm dòng `javis-cai-dat-tam` → bấm **Xoá**.

## Kiểm tra sau khi xoá

SSH vào **đúng máy chủ app mới 191.45.9.226** (srv2295264) và kiểm tra khoá đã mất khỏi file `~/.ssh/authorized_keys`. Lưu ý: chạy lệnh này trên máy 191.45.9.226, không phải trên máy Javis - chạy nhầm trên máy Javis sẽ không ra dòng nào và dễ tưởng nhầm là đã sạch.

```bash
# chạy trên 191.45.9.226 (hs.byetri.vn)
grep 'javis-cai-dat-tam' ~/.ssh/authorized_keys
```

- Không in ra dòng nào = đã sạch, xong.
- Vẫn còn dòng chứa `javis-cai-dat-tam` = hPanel chưa đồng bộ, mở file ra xoá thủ công dòng đó:

```bash
nano ~/.ssh/authorized_keys
```

Xoá đúng dòng có `javis-cai-dat-tam` ở cuối, lưu lại.

## Sau khi xoá xong

Nhắn lại cho Javis để cập nhật bộ nhớ (chuyển trạng thái thành "đã xoá").
