---
type: draft
created: 2026-12-12
---
# Đơn kiểm duyệt YouTube API (YouTube API Services Audit)

Link nộp đơn: https://support.google.com/youtube/contact/yt_api_form
Mở bằng đúng tài khoản Google đã tạo project `javis-youtube-517506`. Form bằng tiếng Anh, dán phần chữ bên dưới vào ô tương ứng.

Chỗ có dấu [ ... ] là anh tự điền.

## 1. Loại yêu cầu
- Chọn: **"I would like to request an audit (and/or quota extension)"** hoặc mục có chữ **Audit**.
- Nếu form hỏi lý do: chọn mục gỡ khoá chế độ riêng tư cho video tải lên ("videos uploaded are locked as private").

## 2. Thông tin tổ chức
- Organization name: [Bệnh viện Đại Nam / tên đơn vị đứng tên kênh]
- Organization address: [địa chỉ]
- Organization website: https://javis.srv2143864.hstgr.cloud/s/camnangbenhtri/
- Contact name: [tên anh]
- Contact email: katami080437@gmail.com (email developer đang khai trong project)

## 3. Thông tin API client
- Google Cloud project ID: javis-youtube-517506
- Project number: 880788757759
- OAuth client ID: 880788757759-c8nce211f3k8hihulhvq3p7n4a31rd0g.apps.googleusercontent.com
- API client name: Javis YouTube
- YouTube channel: https://www.youtube.com/channel/UCIKoXB7ZgNx4QbcscwTujRw
- Privacy policy URL: https://javis.srv2143864.hstgr.cloud/s/camnangbenhtri/chinh-sach-bao-mat.html
- Is the API client public or internal?: **Internal only** (only our own staff use it, only on our own channel)
- Number of users: 1
- API services used: YouTube Data API v3
- Scopes: https://www.googleapis.com/auth/youtube
- Endpoints: videos.insert, channels.list, playlistItems.list

## 4. Mô tả cách dùng API (dán vào ô "Describe your use case")

```
Javis YouTube is a private, internal publishing tool used only by our clinic's marketing team.
It is not offered to any third party and has exactly one authorized user: the owner of our
own channel "Bác sĩ Toàn - Ngoại Tiêu Hóa" (UCIKoXB7ZgNx4QbcscwTujRw).

Our in-house media team films short educational videos (1-3 minutes, vertical) in which our
colorectal surgeon explains hemorrhoid prevention, symptoms and treatment options in
Vietnamese. Finished videos are stored in our Google Drive.

The tool does only the following:
1. The channel owner signs in once with the OAuth device flow and grants the youtube scope.
2. The tool uploads one of our own finished videos with videos.insert, with a title,
   description, tags and category written by our team, and an optional scheduled publish time.
3. It calls channels.list and playlistItems.list to confirm the connected channel and to
   avoid uploading the same video twice.

It does not read, store or analyse any data about other users or viewers, does not post
comments, does not access analytics, and does not download or redistribute any YouTube
content. The OAuth token is stored only on our private server and can be revoked at any
time from the Google account permissions page.

We request the audit so that videos uploaded through the API are no longer locked as
private, and we can publish and schedule our own educational videos without manual steps.
Expected volume: 1-3 uploads per day, well within the default quota.
```

## 5. Nếu form hỏi tài liệu, ảnh chụp, video demo
Google hay xin một **video quay màn hình** quy trình dùng app. Em chưa tự quay được, khi họ hỏi thì làm như sau:
1. Quay màn hình điện thoại cảnh mở google.com/device, nhập mã, bấm Cho phép (em sẽ tạo mã mới cho anh quay).
2. Quay khung chat Javis lúc ra lệnh đăng 1 video và nhận link youtu.be.
3. Quay trang YouTube Studio thấy video vừa đăng.
Tải video demo lên Drive, để chế độ ai có link đều xem được, rồi dán link vào form.

## 6. Sau khi nộp
- Google trả lời qua email developer, thường 2 đến 6 tuần, có thể hỏi thêm.
- Khi có tên miền camnangbenhtri.vn: đổi link trang chủ và chính sách bảo mật ở trang Branding của project.
