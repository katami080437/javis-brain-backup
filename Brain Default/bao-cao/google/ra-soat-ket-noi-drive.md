---
type: report
created: 2026-12-12
task: t_510de69a9762
tags: [google, drive, sheets, ket-noi]
---

# Rà soát việc đang dùng Google Drive và Google Sheets

Rà soát ngày 12/12/2026, chỉ đọc. Không đổi loop, script, lịch hay kết nối nào.

## Bối cảnh

- Token Claude `claude setup-token` đã gia hạn lúc 18:56 ngày 12/12/2026, dùng được tới khoảng 12/12/2027. Token này **không mở được** connector Google Drive và Google Sheets của claude.ai.
- Connector claude.ai (Drive: create_file, copy_file, search_files, trash_file, get_file_permissions...; Sheets: get_values, update_values, append_values...) chỉ chạy khi máy còn phiên đăng nhập đầy đủ `claude auth login`. Phiên cũ hết hạn trong khoảng 14/12 đến 17/12/2026.
- Hai đường thay thế đang có:
  - Plugin `google-sheets-sa` ("Đọc và ghi Google Sheets (service account)"): đang TẮT, chỉ có `sheets_read` và `sheets_write`, **không có tool Drive**. Cần file khoá .json của tài khoản dịch vụ và chia sẻ từng bảng cho email tài khoản dịch vụ.
  - Kết nối "Google Workspace" trên trang Kết nối của Javis (OAuth cá nhân, tài khoản Google chính của chủ, quyền đầy đủ, gồm cả Drive và Sheets): tối 12/12 chủ đang tạo OAuth client, chưa xong.
- Lưu ý (cần xác minh): tài khoản dịch vụ không có dung lượng lưu trữ trong My Drive, nên việc tạo hoặc sao chép file vào thư mục Drive của chủ bằng tài khoản dịch vụ nhiều khả năng bị từ chối. Việc GHI FILE lên Drive hợp với kết nối Google Workspace (OAuth) hơn plugin tài khoản dịch vụ.

## Phạm vi đã quét

Thư mục quét toàn bộ:

- `Javis/loops/` (3 loop)
- `Javis/scripts/` (8 script .py)
- `Javis/reminders.json` (kho lịch nhắc và cron, nơi chứa phần lớn việc định kỳ)
- `Javis/kanban.json` (hàng việc Kanban)
- `Javis/index.md` (chỉ mục plugin và năng lực)
- `agents/` (javis-core, ke-toan-kpi-thuong-telesale, phan-tich-ads-meta)
- `workflows/` (hiện không có file nào)
- `skills/` (7 skill hệ thống)

Tìm thêm trên toàn vault, mọi file .md, .py, .gs, .json có chứa: `Google Drive`, `drive.google`, `drive.usercontent`, `Google Sheets`, `docs.google.com/spreadsheets`, `claude_ai_Google`, `connector`, `claude.ai`, `DriveApp`, `SpreadsheetApp`. Kèm đọc các file quy trình mà lịch trỏ tới: `bao-cao/media-sheet/QUY-TRINH-JOB-TOI.md`, `bao-cao/youtube/QUY-TRINH-GUI-VIDEO-8H.md`, `bao-cao/youtube/chuan-bi-video.py`, `bao-cao/checking-ads-telesale/ban-giao.md`, `bao-cao/meta-ads-dainam/prompt.md`.

Các kết quả chỉ là ghi chép (memory/facts, memory/conversations, nhật ký chạy trong memory/agents, wiki/_session-handoff.md, file nháp `.tmp-adchk/`, đơn kiểm duyệt YouTube) không phải việc chạy, nên không liệt kê thành mục riêng.

## A. Việc định kỳ đang bật có dùng Google

### 1. Bảng media Đại Nam: cắt khung đầu và điền chỉ số

- **Tên file:** `Javis/reminders.json`, mục `r_5a38f92287`; làm theo `bao-cao/media-sheet/QUY-TRINH-JOB-TOI.md`; agent `agents/phan-tich-ads-meta.md`.
- **Nhịp chạy:** 7:00 sáng mỗi ngày (cron `0 7 * * *`), quyền full. Lần gần nhất 07:02 ngày 12/12 chạy được.
- **Việc làm:** đọc bảng media (tab TRĨ, CÔ BÉ), dùng ffmpeg cắt khung đầu và ảnh xem trước của từng clip mới, điền chỉ số Meta (cột Q, R, V, W, X, AA, AB, AC qua `meta_media_totals`), số SĐT POS (cột T qua `pos_sdt_theo_video`), ghi thêm dòng vào tab VPCS.
- **Vai trò của Drive và Sheets:**
  - Sheets (connector): đọc và ghi bảng media `12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0`.
  - Drive (connector): `create_file` tải ảnh khung đầu và ảnh xem trước lên thư mục `15bMDKaHnSTzvSZGAZJlGvjrfG9A9xoBJ`, lấy ID ghi vào cột Y và Z.
  - Drive (link công khai, không qua connector): ffmpeg đọc video qua `drive.usercontent.google.com`, chỉ cần file video đang để công khai.

### 2. Ghi chi phí ads Meta mỗi sáng 7h

- **Tên file:** `Javis/reminders.json`, mục `r_fd535975be` (tạo 06/12, ghi ở `bao-cao/checking-ads-telesale/ban-giao.md`).
- **Nhịp chạy:** 7:00 sáng mỗi ngày (cron `0 7 * * *`), quyền full. Lần chạy 12/12 thành công.
- **Việc làm:** lấy chi phí Meta hôm trước, ghi vào bảng TỔNG (tab `Chi_phi_Tri`, `Chi_phi_Co_be`, cột B = Meta x 1,25, cột G công thức) và file CHI PHÍ T12 (tab `Tri`, `Co_be`); đọc `BC_2026_12!A6:H15` của TỔNG và tab `Nhap_tien` của KẾ TOÁN để đối chiếu.
- **Vai trò của Drive và Sheets:** chỉ Sheets qua connector.
  - Ghi: TỔNG `1rMJzvbXJKS4t8L5Wwahn8Uc7Jt68KCMksprvJexlNRU`, CHI PHÍ T12 `15qb6o8o-OPKKMWbFNb5rz5ty1M2CgfaJ2y2GlmRXKFE`.
  - Đọc: KẾ TOÁN `1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y`.
  - Không thao tác file Drive.

### 3. Quét lỗi hệ thống Checking Ads Telesale

- **Tên file:** `Javis/reminders.json`, mục `r_ba2cc56076`; mô tả hệ thống ở `bao-cao/checking-ads-telesale/ban-giao.md` (mục 7 còn ghi giờ cũ 22:41).
- **Nhịp chạy:** 8:00 sáng mỗi ngày (cron `0 8 * * *`), quyền suggest (chỉ đọc). Hôm nay vừa chuyển từ ban đêm sang 8h, lần chạy 8h đầu tiên là 13/12. Lần chạy trước bị lỗi vì phiên nền không có tool Sheets.
- **Việc làm:** dò lỗi công thức, tên tele, số liệu lệch giữa các bảng, báo lại cho chủ, không sửa.
- **Vai trò của Drive và Sheets:** chỉ ĐỌC Sheets qua connector:
  - TỔNG (tab `DS_tele` C4:C18 lấy ID 15 file tele).
  - KẾ TOÁN.
  - Báo cáo quản lý team Thơm `1byVyrl7f_sEepD3BWnlOQ0pzHZjipvMRyJ2XffFHFMc` và team Dung `1vMONVGC7rD2ix8NdR1tYHtqEmmRglsr_Zfssoi0RElE`.
  - Các file team và 15 file tele.
  - Không thao tác file Drive.

### 4. Chuẩn bị 1 video TRĨ cho YouTube

- **Tên file:** `Javis/reminders.json`, mục `r_bf104205d7`; làm theo `bao-cao/youtube/QUY-TRINH-GUI-VIDEO-8H.md`; script phụ `bao-cao/youtube/chuan-bi-video.py`, ghi trạng thái ở `bao-cao/youtube/da-gui.json`.
- **Nhịp chạy:** 8:00 sáng mỗi ngày (cron `0 8 * * *`), quyền full. Tạo ngày 12/12, chưa chạy lần nào.
- **Việc làm:** chọn 1 video TRĨ chưa gửi trong bảng media, chuẩn bị thư mục gồm video, ảnh thumbnail và file mô tả để chủ đăng YouTube; dọn thư mục của clip đã đăng. Không tự đăng (không dùng `youtube_upload`).
- **Vai trò của Drive và Sheets:** đây là việc **phụ thuộc Drive nặng nhất**.
  - Sheets (connector): đọc tab TRĨ B2:I và cột Y của bảng media.
  - Drive (connector):
    - `create_file` tạo thư mục con trong "YouTube hằng ngày" `1mjykQ1roFXkGGQHLuzfFjTSShQkuPuyp`.
    - `copy_file` sao chép video và THUMBNAIL.jpg.
    - `create_file` tạo MÔ TẢ.txt.
    - `search_files` và `trash_file` dọn clip đã đăng.
  - Drive (link công khai): `chuan-bi-video.py` tải video bằng curl/ffmpeg qua `drive.usercontent.google.com`, không cần connector.
  - `youtube_list` dùng OAuth riêng của plugin YouTube, không liên quan connector.

## B. Việc làm theo yêu cầu (không có lịch) có dùng Google

### 5. Agent Kế toán KPI và thưởng telesale

- **Tên file:** `agents/ke-toan-kpi-thuong-telesale.md`.
- **Nhịp chạy:** không có lịch, chạy khi chủ nhờ trong chat.
- **Việc làm:** sửa và kiểm KPI, thưởng, báo cáo tổng, file team và file tele; tạo bảng và phân quyền khi có nhân sự mới.
- **Vai trò của Drive và Sheets:** Sheets đọc và ghi (TỔNG, KẾ TOÁN, file team, file tele) qua connector; Drive dùng để xem lịch sử phiên bản, quyền chia sẻ (`get_file_permissions`, chia sẻ file).

### 6. Việc Kanban một lần cần đọc bảng

- **Tên file:** `Javis/kanban.json`, ví dụ `t_7051c1785a56` (phân tích ads tháng 12, đã xong nhưng không đọc được bảng media và `Nhap_tien` trong phiên nền).
- **Nhịp chạy:** một lần, khi được giao.
- **Việc làm:** phân tích có đối chiếu bảng media và doanh thu kế toán.
- **Vai trò của Drive và Sheets:** chỉ đọc Sheets qua connector; phiên nền hiện đã không có tool Sheets.

## C. Việc có nhắc Google nhưng không dùng connector claude.ai

### 7. Apps Script chạy trong Google

- **Tên file và nhịp chạy:**
  - `bao-cao/nhan-su-tele/dong-bo-quyen.gs`: trigger `dongBo` 10 phút một lần.
  - `exports/cskh-bao-mat/Code.gs` và `exports/cskh-bao-mat/Code-moi-cho-duyet.gs`: trigger onEdit và onOpen, `dongBo` 30 phút một lần, `donDep` 5 phút một lần.
  - `bao-cao/media-sheet/apps-script-xem-anh.gs`: onOpen.
- **Việc làm:** đồng bộ quyền và tạo bảng tele riêng (DriveApp, makeCopy); duyệt CSKH xem tiền và SĐT, tự ẩn sau 30 phút; xem ảnh trong bảng media.
- **Vai trò của Drive:** dùng Drive và Sheets ngay trong Google bằng quyền của chủ, chạy bằng trigger của Google, không phụ thuộc Claude hay connector claude.ai.

### 8. Plugin YouTube

- **Tên file:** plugin `youtube-upload` (ghi ở `Javis/index.md`), đang bật.
- **Nhịp chạy:** không lịch riêng, được việc số 4 hoặc chat gọi.
- **Việc làm:** `youtube_auth`, `youtube_list`, `youtube_upload` (đăng từ link Drive).
- **Vai trò của Drive:** chỉ nhận link video Drive; xác thực bằng OAuth riêng của plugin, không qua connector claude.ai.

## D. Việc không dùng Google

### 9. Clone Cô bé sang 6 page (script)

- **Tên file:** `Javis/reminders.json`, mục `r_af7e202dd8`, chạy `Javis/scripts/fb_clone_co_be.py`.
- **Nhịp chạy:** phút 5 mỗi giờ từ 6h đến 22h (cron `5 6-22 * * *`).
- **Việc làm:** lấy bài mới của page gốc Cô bé, viết lại nhẹ bằng `claude -p --model sonnet`, đăng lệch ngày sang 6 page.
- **Vai trò của Drive:** không có. Chỉ dùng tool Facebook và token Claude (đã gia hạn).

### 10. Ba loop trong `Javis/loops/`

- **Tên file và nhịp chạy:**
  - `clone-co-be-page-goc-lech-ngay.md`: 60 phút, đang tắt (đã thay bằng script ở mục 9).
  - `clone-page-thai-thanh-thuy-dang-3-tieng-lan.md`: 90 phút, đang tắt.
  - `clone-tri-1-tri-2-sang-tri-3.md`: 120 phút, đang tắt.
- **Việc làm:** clone bài giữa các page Facebook.
- **Vai trò của Drive:** không có. Chỉ dùng tool Facebook và `fb_page_media_fetch`.

### 11. Các script còn lại trong `Javis/scripts/`

- **Tên file:** `fb_caption_batch.py`, `fb_caption_batch_all.py`, `fb_delete_old_thaithanhthuy2.py`, `fb_clean_rules.py`, `fb_xoa_moi_be_lam_hong.py`, `fb_build_queue_tri2.py`, `fb_build_queue_tri3.py`.
- **Nhịp chạy:** các lịch gắn với chúng (`r_5fc20fa59f`, `r_8336d9da50`, `r_ec7281a5e5`, `r_543c9306bb`) đã huỷ; `r_5d2e504d20` (`fb_xoa_moi_be_lam_hong.py`) đang tạm dừng; số còn lại chạy tay.
- **Việc làm:** sửa caption, xoá bài, dọn rule, dựng hàng đợi clone trên Facebook.
- **Vai trò của Drive:** không có.

### 12. Lịch khác trong `Javis/reminders.json`

- `r_6ea386d067`, `r_589659aa8b` (báo cáo Meta Ads Đại Nam 7:55 và 14:55): đã huỷ; prompt `bao-cao/meta-ads-dainam/prompt.md` ghi rõ "KHÔNG dùng Google Sheet" từ 11/11/2026, chỉ đọc Meta và POS.
- `r_a0cda14c11`: việc một lần, đã xong.
- `r_3d3801ad9d`: thử quyền Sheets một lần (đọc `Tri!A26:B26`), đã xong.
- Vai trò của Drive: không còn.

### 13. Skill và workflow

- `workflows/`: không có file.
- `skills/`: chỉ `javis-builder/SKILL.md` nhắc tuỳ chọn `ambient_mcp` (cho loop thấy connector claude.ai, mặc định tắt, không loop nào đang bật). Các skill khác nhắc Google Fonts hoặc Colab, không liên quan.
- Vai trò của Drive: không có.

## Tóm tắt

### Cần chuyển trước 14/12/2026

| Việc | Lịch | Cần gì | Hướng chuyển |
|---|---|---|---|
| Ghi chi phí ads Meta (`r_fd535975be`) | 7h hằng ngày | Ghi Sheets | Hợp nhất với tài khoản dịch vụ: chia sẻ TỔNG và CHI PHÍ T12 quyền Chỉnh sửa, KẾ TOÁN quyền Xem; bật plugin `google-sheets-sa`. |
| Quét lỗi Checking Ads Telesale (`r_ba2cc56076`) | 8h hằng ngày | Đọc Sheets | Hợp với tài khoản dịch vụ quyền Xem trên TỔNG, KẾ TOÁN, 2 báo cáo quản lý, file team và 15 file tele. Hiện đã lỗi do phiên nền không có Sheets. |
| Bảng media Đại Nam (`r_5a38f92287`) | 7h hằng ngày | Đọc và ghi Sheets, tải ảnh lên Drive | Phần Sheets chuyển được sang tài khoản dịch vụ (bảng media quyền Chỉnh sửa). Phần tải ảnh lên thư mục Drive (cột Y, Z) plugin tài khoản dịch vụ không làm được (không có tool Drive, có thể không có dung lượng, cần xác minh): cần kết nối Google Workspace OAuth, hoặc tạm bỏ bước ảnh và chỉ giữ phần điền chỉ số. |
| Chuẩn bị video YouTube (`r_bf104205d7`) | 8h hằng ngày | Đọc Sheets, tạo, sao chép, tìm và xoá file Drive | Plugin tài khoản dịch vụ không làm được phần Drive. Cần kết nối Google Workspace OAuth bằng tài khoản Google chính. Nếu chưa xong trước 14/12 thì việc này sẽ hỏng phần Drive. |

Việc không có lịch nhưng cũng mất quyền sau 14 đến 17/12 nếu chưa có kết nối mới: agent Kế toán KPI và thưởng telesale khi làm trong chat, và các việc Kanban một lần cần đọc bảng. Không gấp theo hạn, nhưng nên dùng cùng kết nối mới.

### Để nguyên được

- Apps Script (`dong-bo-quyen.gs`, `Code.gs`, `Code-moi-cho-duyet.gs`, `apps-script-xem-anh.gs`): chạy trong Google, không phụ thuộc Claude.
- Plugin YouTube: OAuth riêng.
- Script clone Cô bé (`r_af7e202dd8`, `fb_clone_co_be.py`): chỉ Facebook và token Claude đã gia hạn.
- Ba loop trong `Javis/loops/` và mọi script khác trong `Javis/scripts/`: chỉ Facebook, không dùng Google.
- Các lịch đã huỷ, đã xong hoặc tạm dừng; prompt báo cáo Meta Ads Đại Nam (đã bỏ Sheets).
- Skill và workflow.
- Tải video qua link công khai `drive.usercontent.google.com` (trong job media và script YouTube): không qua connector, chỉ cần giữ video ở chế độ ai có link đều xem được.

### Danh sách bảng cần chia sẻ cho tài khoản dịch vụ (nếu chọn đường này)

- Quyền Chỉnh sửa:
  - TỔNG `1rMJzvbXJKS4t8L5Wwahn8Uc7Jt68KCMksprvJexlNRU`.
  - CHI PHÍ T12 `15qb6o8o-OPKKMWbFNb5rz5ty1M2CgfaJ2y2GlmRXKFE`.
  - Bảng media `12HGF2JI8rkqDdIsw4EONgXRePjMBCbh5iz5u1Pfhag0`.
- Quyền Xem:
  - KẾ TOÁN `1tmRBbVZbaEoWQeJbJQs0JQB9nT-m66WRIP9UXPHpa3Y`.
  - Báo cáo quản lý team Thơm `1byVyrl7f_sEepD3BWnlOQ0pzHZjipvMRyJ2XffFHFMc`.
  - Báo cáo quản lý team Dung `1vMONVGC7rD2ix8NdR1tYHtqEmmRglsr_Zfssoi0RElE`.
  - Các file team và 15 file tele (ID trong TỔNG, tab `DS_tele` C4:C18).
- Cách nhanh hơn: chia sẻ cả thư mục Checking Ads Telesale `1vCfndGidV_3k4QVDe_grgyOEgFxjR2Nm` cho tài khoản dịch vụ, nếu các file trên nằm trong đó (cần xác minh vị trí từng file).

Việc chọn đường chuyển, cấp quyền chia sẻ và đổi lịch sang công cụ mới là phần của chủ; bản rà soát này không đổi gì.
