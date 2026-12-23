# Cài App hồ sơ khách lên VPS riêng

Áp dụng cho VPS Hostinger KVM 2 MỚI (không dùng chung máy Javis), Ubuntu 24.04, đặt ở Singapore hoặc Malaysia.

## 0. Chuẩn bị (chủ tự làm)
1. Bật xác thực 2 lớp cho tài khoản Hostinger.
2. Mua VPS, chọn Ubuntu 24.04, đặt mật khẩu root dài.
3. Có 1 tên miền phụ, ví dụ `hoso.tenmien.vn`, tạo bản ghi A trỏ về IP VPS.
4. Tạo 1 bot Telegram riêng cho cảnh báo (BotFather), lấy token và chat_id của chủ.

## 1. Bảo vệ máy (chạy bằng root)
```bash
apt update && apt -y upgrade
apt -y install ufw fail2ban unattended-upgrades curl debian-keyring debian-archive-keyring apt-transport-https
ufw default deny incoming && ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
dpkg-reconfigure -plow unattended-upgrades
```
Đăng nhập SSH bằng khoá, tắt đăng nhập mật khẩu: sửa `/etc/ssh/sshd_config` đặt `PasswordAuthentication no`, `PermitRootLogin prohibit-password`, rồi `systemctl restart ssh`.

## 2. Node.js 22 và Caddy
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt -y install nodejs
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt update && apt -y install caddy
node -v   # cần >= 22.5
```

## 3. Đưa app lên
```bash
useradd --system --home /opt/hoso --shell /usr/sbin/nologin hoso
mkdir -p /opt/hoso/data /opt/hoso/backup
# chép thư mục app/ vào /opt/hoso/app (scp hoặc rsync từ máy có mã nguồn)
chown -R hoso:hoso /opt/hoso && chmod 700 /opt/hoso/data /opt/hoso/backup
cp /opt/hoso/app/deploy/hoso.env.mau /etc/hoso.env && chmod 600 /etc/hoso.env
nano /etc/hoso.env   # điền JAVIS_TOKEN (openssl rand -hex 32), Telegram, RCLONE_REMOTE
cd /opt/hoso/app && sudo -u hoso npm test   # phải ra "0 lỗi"
```

## 4. Chạy dịch vụ
```bash
cp /opt/hoso/app/deploy/hoso.service /opt/hoso/app/deploy/hoso-backup.* /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now hoso hoso-backup.timer
journalctl -u hoso -n 20   # thấy dòng "Mã cài đặt: XXXXXXXXXX"
```
Sửa `deploy/Caddyfile` thay `hoso.example.com` bằng tên miền thật, chép vào `/etc/caddy/Caddyfile`, rồi `mkdir -p /var/log/caddy && systemctl reload caddy`. Caddy tự lấy chứng chỉ HTTPS.

## 5. Cài đặt lần đầu (chủ làm trên điện thoại hoặc máy riêng)
1. Mở `https://hoso.tenmien.vn`, nhập mã cài đặt trong log ở bước 4.
2. Đặt mật khẩu chủ dài (từ 12 ký tự). Chép tay **mã khôi phục** ra giấy, cất két.
3. Bật OTP bằng Google Authenticator. Nên thêm cùng khoá vào 2 điện thoại (dự phòng).
4. Tab Nhân sự: tạo tài khoản cho lễ tân và bác sĩ (mỗi người 1 tài khoản), gửi riêng mật khẩu tạm.
5. Mỗi người mở link trên điện thoại, đăng nhập, đổi mật khẩu, rồi Thêm vào màn hình chính.

## 6. Sao lưu
- Hằng đêm 02:30 tự sao lưu vào `/opt/hoso/backup` (giữ 14 bản), và đẩy lên kho thứ 2 nếu đã cấu hình `rclone config` cho user hoso và điền `RCLONE_REMOTE` (vd `b2:hoso-backup`).
- Bản sao lưu vẫn ở dạng mã hoá, không có khoá của chủ thì không đọc được.
- **Chép `/opt/hoso/data/pepper.bin` 1 lần vào USB của chủ.** File này không đưa lên mạng. Mất nó thì bác sĩ không tra được theo mã KH trên dữ liệu khôi phục (chủ vẫn đọc được hết).
- Khôi phục: dừng dịch vụ, chép bản `.db` về `/opt/hoso/data/hoso.db`, chép lại `pepper.bin`, chạy lại dịch vụ.

## 7. Javis đọc số tổng
Javis gọi `GET https://hoso.tenmien.vn/api/javis/tong?tu=YYYY-MM-DD&den=YYYY-MM-DD` với header `Authorization: Bearer <JAVIS_TOKEN>`. Kết quả chỉ có số đếm và doanh thu theo ngày, tele, dịch vụ; không có mã KH, tên, SĐT.
Javis nạp bảng tra mã KH sang tele và dịch vụ từ CRM bằng `POST /api/javis/crm` `{rows:[{ma_kh, tele, dich_vu}]}`.

## 7b. Lấy ảnh từ nhóm Telegram
1. Thêm bot (cùng bot cảnh báo) vào nhóm ảnh, cho làm admin (hoặc tắt Group Privacy trong BotFather).
2. Lấy chat id nhóm (dạng -100...), điền `NHOM_ANH` trong /etc/hoso.env, `systemctl restart hoso`.
3. Ảnh cũ: Telegram Desktop, mở nhóm, bấm ⋮ → Export chat history, tick Photos, định dạng JSON. Vào app tab Giấy tờ → Nạp lịch sử nhóm Telegram, chọn thư mục vừa xuất.
4. Chỉ bật hẹn giờ tự xoá tin trong nhóm SAU khi bước 3 xong và bot đã chạy ổn vài ngày.

## 8. Việc khẩn cấp
| Tình huống | Cách xử lý |
|---|---|
| Nhân viên nghỉ việc | Tab Nhân sự, bấm Khoá tài khoản (bị đăng xuất ngay) |
| Nhân viên quên mật khẩu | Tab Nhân sự, Cấp lại mật khẩu |
| Bác sĩ mất điện thoại OTP | Cấp lại mật khẩu, chọn xoá OTP cũ |
| Chủ quên mật khẩu | Màn đăng nhập, "Chủ quên mật khẩu", nhập mã khôi phục |
| Chủ mất điện thoại OTP | SSH vào máy: `cd /opt/hoso/app && sudo -u hoso DATA_DIR=/opt/hoso/data node scripts/go-otp.mjs chu` |
| Nghi lộ JAVIS_TOKEN | Đổi giá trị trong `/etc/hoso.env`, `systemctl restart hoso` |

## Giới hạn cần biết
- Máy chủ phục vụ luôn cả mã giao diện. Ai chiếm được VPS có thể sửa mã để lấy dữ liệu lúc nhân viên gõ. Vì vậy VPS này không cài gì khác, không cấp SSH cho AI chạy thường trực, chỉ chủ giữ khoá SSH.
- SĐT đi qua máy chủ trong tích tắc để tính dấu vân tay chống trùng, không lưu lại.
- Mã KH lưu dạng băm có khoá bí mật (pepper). Mã CRM là số chạy tuần tự nên đây chỉ là lớp phụ, lớp chính là giới hạn tra và nhật ký.
- Bản này dùng mật khẩu chủ. Mở bằng khoá cứng YubiKey là bước sau.
