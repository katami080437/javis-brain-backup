// Tự sinh từ nội dung hướng dẫn, sửa nội dung ở đây hoặc sinh lại
export default {
 "lead": {
  "tieu": "Hướng dẫn cho Lead (dùng link form)",
  "mo_dau": [
   "Lead không cần tài khoản riêng. Lead dùng chính link form bàn giao của mình, quản lý bật thêm quyền Lead cho link đó.",
   "Lead tele có thêm tab \"Báo cáo\" của team. Lead tư vấn có thêm tab \"Khách hôm nay\". Không tab nào hiện SĐT khách."
  ],
  "muc": [
   {
    "id": "bat-lead",
    "tieu": "1. Quản lý bật Lead cho link",
    "buoc": [
     "Quản lý vào mục \"Bàn giao\", kéo xuống danh sách link.",
     "Ở dòng link của người làm Lead, bấm \"Đặt làm Lead\". Chỉ link tele và link tư vấn có nút này.",
     "Link tele: app hỏi tên team, gõ ĐÚNG tên team như cột Team trong \"Sửa KPI tháng\" (ví dụ: Thơm).",
     "Muốn thôi thì bấm \"Bỏ Lead\" ở cùng dòng."
    ],
    "luu": [
     "Người dùng link chỉ cần tải lại trang (F5) là thấy tab mới, link giữ nguyên."
    ]
   },
   {
    "id": "lead-tele",
    "tieu": "2. Lead tele: tab Báo cáo",
    "buoc": [
     "Mở link form, bấm tab \"Báo cáo\". Mặc định là tháng hiện tại, đổi tháng ở ô \"Tháng\".",
     "3 ô trên cùng: doanh thu, SĐT, khách đến của team so với mục tiêu.",
     "Bảng KPI trừ dần: mục tiêu, đã đạt, còn lại, cần mỗi ngày.",
     "Bảng từng telesale trong team: SĐT nhận, khách đến, chuyển đổi, doanh thu, % KPI."
    ],
    "luu": [
     "Chỉ thấy telesale cùng team. Thiếu người thì báo Chủ thêm vào KPI tháng đúng team.",
     "Nếu có dòng báo CRM lỗi thì số SĐT tạm chưa cập nhật, các số khác vẫn đúng."
    ]
   },
   {
    "id": "lead-tuvan",
    "tieu": "3. Lead tư vấn: tab Khách hôm nay",
    "buoc": [
     "Mở link form, bấm tab \"Khách hôm nay\".",
     "Hàng số tổng: khách hẹn, đã đến, chốt (gồm cọc), không chốt, tổng bill, đã thu, còn nợ.",
     "Bảng theo từng tư vấn, và bảng từng khách: mã KH, tên, dịch vụ, tele, giờ hẹn, vòng 1, vòng 2, kết quả, bill, đã thu, còn nợ.",
     "Bấm \"Tải lại\" để cập nhật khách mới vào."
    ],
    "luu": [
     "Chỉ tính khách trong ngày hôm nay, không có SĐT."
    ]
   }
  ]
 },
 "tele": {
  "tieu": "Hướng dẫn dùng tài khoản Tele",
  "mo_dau": [
   "Tài khoản Tele dùng để xem các khoản kế toán đã thu của khách do chính bạn nhận trên CRM. Nếu được chủ bật, bạn còn gửi được phiếu lịch hẹn cho khách.",
   "Ví dụ trong hướng dẫn dùng dữ liệu giả, số liệu trên máy của bạn sẽ khác."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập lần đầu",
    "buoc": [
     "Mở link app quản lý được gửi cho bạn, gõ \"Tên đăng nhập\" và \"Mật khẩu\" tạm được cấp, bấm \"Đăng nhập\".",
     "Lần đầu app hiện màn \"Đổi mật khẩu lần đầu\": nhập \"Mật khẩu tạm\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\" rồi bấm \"Lưu mật khẩu mới\".",
     "Từ lần sau chỉ cần tên đăng nhập và mật khẩu mới.",
     "Dùng xong trên máy chung thì bấm \"Thoát\" ở góc trên."
    ],
    "luu": [
     "Không đưa mật khẩu cho người khác.",
     "Tài khoản Tele không có mục đổi mật khẩu trong app. Quên hoặc muốn đổi mật khẩu thì báo chủ cấp lại mật khẩu tạm.",
     "Nhập sai mật khẩu nhiều lần, tài khoản bị khoá tạm 15 phút."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "2. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có mục \"Tiền khách của tôi\".",
     "Nếu chủ đã bật tính năng lịch hẹn cho tele thì có thêm mục \"Lịch hẹn\".",
     "Góc trên hiện tên của bạn kèm chữ (Tele) và nút \"Thoát\"."
    ]
   },
   {
    "id": "tien-khach",
    "tieu": "3. Tiền khách của tôi",
    "buoc": [
     "Bấm mục \"Tiền khách của tôi\". App tự hiện các khoản thu từ đầu tháng đến hôm nay.",
     "Muốn xem khoảng khác thì chọn \"Từ ngày\", \"Đến ngày\" rồi bấm \"Xem\".",
     "Phía trên là \"Tổng thu\" và \"Số khách\". Bên dưới là bảng từng khoản: Ngày, Mã KH, Dịch vụ, Số tiền.",
     "Khoảng ngày chưa có khoản nào thì app báo \"Chưa có khoản thu nào trong khoảng này.\""
    ],
    "luu": [
     "Chỉ thấy khách do chính bạn nhận trên CRM, không thấy khách của tele khác.",
     "Chỉ có mã KH và số tiền, không có tên hay SĐT khách.",
     "Số tiền lấy theo khoản kế toán đã thu. Thấy thiếu khoản nào thì báo kế toán kiểm lại.",
     "App báo \"Tài khoản chưa gắn tên tele trên CRM, báo chủ\" thì báo chủ gắn tên CRM cho tài khoản."
    ]
   },
   {
    "id": "lich-hen",
    "tieu": "4. Gửi phiếu lịch hẹn (khi có mục \"Lịch hẹn\")",
    "buoc": [
     "Bấm mục \"Lịch hẹn\". Dòng trên cùng cho biết hôm nay bạn đã gửi bao nhiêu phiếu.",
     "Gõ \"Mã khách hàng (theo CRM)\", ví dụ KH10001, rồi bấm \"Tra CRM\". App hiện tên khách, dịch vụ, nguồn, người phụ trách và \"Lịch sử CRM\" (các ghi chú trên CRM) để bạn đối chiếu. Ô Họ tên đang trống thì app tự điền.",
     "Chọn \"Ngày hẹn\" (từ hôm nay trở đi) và \"Giờ\".",
     "Mã chưa có trên CRM thì chọn thêm \"Dịch vụ\" (Trĩ, Tân trang, Khác).",
     "Điền \"Ghi chú\" như nhu cầu, giá đã báo. Không cần điền SĐT khách.",
     "Lúc gửi, app tự gắn nguồn, người phụ trách và lịch sử ghi chú CRM vào phiếu của khách.",
     "Bấm \"Mã hoá và gửi\". App hiện \"Đã gửi\" kèm mã phiếu, ghi lại mã phiếu này. Bấm \"Phiếu mới\" để gửi tiếp."
    ],
    "luu": [
     "Gửi xong màn hình trống, bạn không xem lại được nội dung đã gửi.",
     "App báo mã chưa có trong bảng CRM thì kiểm lại mã trên CRM; mã đúng rồi thì vẫn gửi được (bảng CRM cập nhật mỗi sáng).",
     "Số điện thoại trong lịch sử CRM bị che ***. Mã CTV, mã KHTR không tra CRM được."
    ]
   },
   {
    "id": "sua-phieu",
    "tieu": "5. Sửa phiếu đã gửi nhầm",
    "buoc": [
     "Mở lại mục \"Lịch hẹn\", điền lại đầy đủ phiếu đúng với cùng mã khách hàng.",
     "Tích ô \"Đây là phiếu SỬA cho phiếu đã gửi\".",
     "Điền \"Mã phiếu cần sửa\" (mã hiện ra lúc gửi phiếu cũ) và \"Lý do sửa\", rồi bấm \"Mã hoá và gửi\"."
    ],
    "luu": [
     "Phiếu mới thay hẳn phiếu cũ.",
     "Chỉ sửa được phiếu của chính bạn, gửi trong hôm nay. Phiếu ngày cũ thì báo chủ sửa.",
     "Phiếu đã sửa một lần thì lần sau dùng mã phiếu mới nhất."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "6. Việc hằng ngày",
    "buoc": [
     "Đăng nhập, mở \"Tiền khách của tôi\" để xem khách của mình đã thanh toán bao nhiêu.",
     "Có mục \"Lịch hẹn\" thì gửi phiếu ngay khi chốt lịch với khách, ghi lại mã phiếu.",
     "Dùng xong bấm \"Thoát\"."
    ]
   }
  ]
 },
 "letan": {
  "tieu": "Hướng dẫn dùng tài khoản Lễ tân",
  "mo_dau": [
   "Tài khoản Lễ tân dùng để ghi thông tin khi khách tới (phiếu Khách đến) và lập phiếu xin vật tư từ kho (Phiếu kho).",
   "Ví dụ trong hướng dẫn dùng dữ liệu giả, số liệu trên máy của bạn sẽ khác."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập lần đầu",
    "buoc": [
     "Mở link app quản lý được gửi cho bạn, gõ \"Tên đăng nhập\" và \"Mật khẩu\" tạm được cấp, bấm \"Đăng nhập\".",
     "Lần đầu app hiện màn \"Đổi mật khẩu lần đầu\": nhập \"Mật khẩu tạm\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\" rồi bấm \"Lưu mật khẩu mới\".",
     "Từ lần sau chỉ cần tên đăng nhập và mật khẩu mới.",
     "Rời quầy hoặc hết ca thì bấm \"Thoát\" ở góc trên."
    ],
    "luu": [
     "Không đưa mật khẩu cho người khác. Phiếu gửi đi đều ghi tên tài khoản của bạn.",
     "Tài khoản Lễ tân không có mục đổi mật khẩu trong app. Quên hoặc muốn đổi mật khẩu thì báo chủ cấp lại mật khẩu tạm.",
     "Nhập sai mật khẩu nhiều lần, tài khoản bị khoá tạm 15 phút."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "2. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có 2 mục: \"Khách đến\" và \"Phiếu kho\".",
     "Góc trên hiện tên của bạn kèm chữ (Lễ tân) và nút \"Thoát\"."
    ]
   },
   {
    "id": "khach-den",
    "tieu": "3. Ghi phiếu Khách đến",
    "buoc": [
     "Bấm mục \"Khách đến\". Dòng trên cùng cho biết hôm nay bạn đã gửi bao nhiêu phiếu.",
     "Gõ \"Mã khách hàng (theo CRM)\", ví dụ KH10001. Mã có trên CRM thì app hiện tên tele và dịch vụ để bạn đối chiếu.",
     "Điền \"Họ tên\" và \"SĐT\" (bắt buộc), \"Năm sinh\", chọn \"Giới tính\", điền \"CCCD (nếu có)\", \"Địa chỉ\".",
     "Mã chưa có trên CRM thì chọn thêm \"Dịch vụ\" (Trĩ, Tân trang, Khác).",
     "Điền \"Tiền sử, dị ứng\" nếu khách có, và \"Ghi chú\" nếu cần.",
     "Bấm \"Mã hoá và gửi\". App hiện \"Đã gửi\" kèm mã phiếu, ghi lại mã phiếu này. Bấm \"Phiếu mới\" để ghi khách tiếp theo."
    ],
    "luu": [
     "Gửi xong màn hình trống, máy không còn giữ gì, bạn không xem lại được nội dung đã gửi.",
     "Bác sĩ chỉ thấy họ tên, năm sinh, giới tính và tiền sử, dị ứng; không thấy SĐT, địa chỉ, CCCD.",
     "Ghi kỹ ô \"Tiền sử, dị ứng\" vì bác sĩ đọc ô này trước khi làm.",
     "App báo mã chưa có trong bảng CRM thì kiểm lại mã trên CRM; mã đúng rồi thì vẫn gửi được (bảng CRM cập nhật mỗi sáng)."
    ]
   },
   {
    "id": "sua-phieu",
    "tieu": "4. Sửa phiếu Khách đến gửi nhầm",
    "buoc": [
     "Mở lại mục \"Khách đến\", điền lại đầy đủ phiếu đúng với cùng mã khách hàng.",
     "Tích ô \"Đây là phiếu SỬA cho phiếu đã gửi\".",
     "Điền \"Mã phiếu cần sửa\" (mã hiện ra lúc gửi phiếu cũ) và \"Lý do sửa\", rồi bấm \"Mã hoá và gửi\"."
    ],
    "luu": [
     "Phiếu mới thay hẳn phiếu cũ, nên phải điền đủ mọi ô chứ không chỉ ô sai.",
     "Chỉ sửa được phiếu của chính bạn, gửi trong hôm nay. Phiếu ngày cũ thì báo chủ sửa."
    ]
   },
   {
    "id": "phieu-kho",
    "tieu": "5. Phiếu kho: xin vật tư",
    "buoc": [
     "Bấm mục \"Phiếu kho\", nút \"Lập phiếu\".",
     "Chọn \"Mẫu phiếu\". Bảng hiện các món trong mẫu: Vật tư, ĐVT, Số lượng.",
     "Tích món cần lấy và điền số lượng. Tích mà chưa điền thì app điền sẵn số mặc định.",
     "Cần món không có trong mẫu thì gõ tên vào ô \"+ Tìm thêm món ngoài mẫu...\" rồi bấm vào món gợi ý.",
     "Dùng cho khách thì điền \"Mã KH (nếu dùng cho khách)\". Điền \"Ghi chú\" nếu cần.",
     "Bấm \"Gửi phiếu\". App báo số phiếu đã gửi, kho thấy ngay để xuất đồ."
    ],
    "luu": [
     "Chỉ ghi mã KH, không ghi tên hay SĐT khách vào ghi chú.",
     "Chưa có mẫu phiếu nào thì báo chủ tạo mẫu."
    ]
   },
   {
    "id": "theo-doi-phieu",
    "tieu": "6. Theo dõi và huỷ phiếu kho",
    "buoc": [
     "Bấm \"Phiếu chờ của tôi\" để xem phiếu kho chưa xuất. Số trong ngoặc là số phiếu đang chờ.",
     "Bấm \"Phiếu đã gửi\" để xem lại mọi phiếu của bạn và trạng thái: Chờ kho xuất, Đã xuất, Đã huỷ.",
     "Phiếu gửi nhầm mà kho chưa xuất thì bấm \"Huỷ phiếu\" và ghi lý do."
    ],
    "luu": [
     "Chỉ thấy phiếu do chính bạn lập.",
     "Kho đã xuất rồi thì không tự huỷ được, báo kho hoặc quản lý.",
     "Kho đưa khác số xin thì phiếu ghi dòng \"Kho đã sửa số\"."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "7. Việc hằng ngày",
    "buoc": [
     "Đầu ca đăng nhập. Mỗi khách tới thì ghi phiếu \"Khách đến\" ngay, ghi lại mã phiếu.",
     "Cần đồ thì lập \"Phiếu kho\", xem \"Phiếu chờ của tôi\" để biết kho đã xuất chưa.",
     "Hết ca bấm \"Thoát\"."
    ]
   }
  ]
 },
 "bacsi": {
  "tieu": "Hướng dẫn dùng tài khoản Bác sĩ",
  "mo_dau": [
   "Tài khoản Bác sĩ dùng để ghi hồ sơ điều trị (chẩn đoán, thủ thuật, đơn thuốc, ảnh), tra lại hồ sơ khám cũ theo mã khách và lập phiếu xin vật tư từ kho.",
   "Hồ sơ được khoá, chỉ chủ và bác sĩ đọc được. Ví dụ trong hướng dẫn dùng dữ liệu giả."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập lần đầu",
    "buoc": [
     "Mở link app quản lý được gửi cho bạn, gõ \"Tên đăng nhập\" và \"Mật khẩu\" tạm được cấp, bấm \"Đăng nhập\".",
     "App hiện màn \"Đổi mật khẩu lần đầu\": nhập \"Mật khẩu tạm\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\" rồi bấm \"Lưu mật khẩu mới\".",
     "Tiếp theo app bắt bật đăng nhập 2 lớp. Trên điện thoại có Face ID hoặc vân tay thì bấm \"Dùng Face ID / vân tay (khuyên dùng)\" và làm theo máy.",
     "Không dùng Face ID thì bấm \"Dùng mã OTP thay thế\": cài Google Authenticator hoặc Microsoft Authenticator, thêm mã bằng khoá thiết lập hiện trên màn hình, rồi nhập mã 6 số ứng dụng đang hiện và bấm \"Xác nhận\"."
    ],
    "luu": [
     "Tài khoản Bác sĩ bắt buộc có lớp 2, không bỏ qua được.",
     "Không đưa mật khẩu hay điện thoại có mã OTP cho người khác. Mọi lần tra hồ sơ đều ghi tên bạn.",
     "Nhập sai nhiều lần, tài khoản bị khoá tạm 15 phút."
    ]
   },
   {
    "id": "dang-nhap-lan-sau",
    "tieu": "2. Đăng nhập các lần sau",
    "buoc": [
     "Gõ tên đăng nhập, mật khẩu, bấm \"Đăng nhập\".",
     "Nếu đã bật Face ID thì chạm Face ID / vân tay khi máy hỏi. Lỡ bỏ qua thì bấm \"Xác nhận bằng Face ID / vân tay\".",
     "Nếu dùng mã OTP thì app hiện ô \"Mã OTP 6 số (ứng dụng xác thực)\": mở ứng dụng xác thực, gõ mã đang hiện, bấm \"Đăng nhập\".",
     "Rời máy quá 15 phút hoặc tải lại trang, app hiện màn \"Mở khoá dữ liệu\": nhập lại mật khẩu, bấm \"Mở khoá\"."
    ],
    "luu": [
     "Dùng xong trên máy chung thì bấm \"Thoát\" ở góc trên."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "3. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có 4 mục: \"Ghi hồ sơ\", \"Tra cứu\", \"Phiếu kho\", \"Mật khẩu\".",
     "Góc trên hiện tên của bạn kèm chữ (Bác sĩ) và nút \"Thoát\"."
    ]
   },
   {
    "id": "ghi-ho-so",
    "tieu": "4. Ghi hồ sơ điều trị",
    "buoc": [
     "Bấm mục \"Ghi hồ sơ\". Dòng trên cùng cho biết hôm nay bạn đã gửi bao nhiêu phiếu.",
     "Gõ \"Mã khách hàng (theo CRM)\", ví dụ KH10001. Mã có trên CRM thì app hiện tên tele và dịch vụ để bạn đối chiếu.",
     "Điền \"Chẩn đoán\" (bắt buộc), \"Thủ thuật / phương pháp\", \"Đơn thuốc\", chọn ngày \"Hẹn tái khám\" nếu có.",
     "Mã chưa có trên CRM thì chọn thêm \"Dịch vụ\" (Trĩ, Tân trang, Khác). Điền \"Ghi chú\" nếu cần.",
     "Thêm ảnh trước, sau: bấm \"Chụp ảnh\" để chụp ngay, hoặc \"Chọn ảnh có sẵn\" để lấy ảnh trong máy. Tối đa 8 ảnh.",
     "Bấm \"Mã hoá và gửi\". App hiện \"Đã gửi\" kèm mã phiếu, ghi lại mã phiếu này. Bấm \"Phiếu mới\" để ghi khách tiếp theo."
    ],
    "luu": [
     "Hồ sơ được khoá, chỉ chủ và bác sĩ (tra theo mã KH) đọc được.",
     "Gửi xong máy không còn giữ gì, ảnh cũng không lưu lại trên máy.",
     "App báo mã chưa có trong bảng CRM thì kiểm lại mã trên CRM; mã đúng rồi thì vẫn gửi được."
    ]
   },
   {
    "id": "sua-ho-so",
    "tieu": "5. Sửa hồ sơ gửi nhầm",
    "buoc": [
     "Mở lại \"Ghi hồ sơ\", điền lại đầy đủ hồ sơ đúng với cùng mã khách hàng (kèm ảnh nếu cần).",
     "Tích ô \"Đây là phiếu SỬA cho phiếu đã gửi\".",
     "Điền \"Mã phiếu cần sửa\" (mã hiện ra lúc gửi phiếu cũ) và \"Lý do sửa\", rồi bấm \"Mã hoá và gửi\"."
    ],
    "luu": [
     "Phiếu mới thay hẳn phiếu cũ, nên phải điền đủ mọi ô chứ không chỉ ô sai.",
     "Chỉ sửa được phiếu của chính bạn, gửi trong hôm nay. Phiếu ngày cũ thì báo chủ sửa."
    ]
   },
   {
    "id": "tra-cuu",
    "tieu": "6. Tra cứu hồ sơ khám cũ",
    "buoc": [
     "Bấm mục \"Tra cứu\", gõ \"Mã khách hàng\" rồi bấm \"Tra cứu\".",
     "App hiện mã khách, họ tên, năm sinh, rồi lần lượt các lần khám: thông tin lễ tân ghi lúc khách đến (họ tên, năm sinh, giới tính, tiền sử, dị ứng) và các hồ sơ điều trị.",
     "Phiếu có ảnh thì bấm nút \"Xem ... ảnh, ghi âm, video\" để mở.",
     "Mã chưa có hồ sơ thì app báo \"Mã ... chưa có hồ sơ khám nào.\""
    ],
    "luu": [
     "Chỉ tra được theo mã khách, không tra theo tên hay SĐT. Bác sĩ không thấy SĐT, địa chỉ của khách.",
     "Mỗi lần tra đều được ghi lại và báo chủ.",
     "Mỗi ngày chỉ tra được số khách giới hạn ghi trên màn hình. Tra lại mã đã tra trong ngày không tính thêm. Hết lượt thì báo chủ."
    ]
   },
   {
    "id": "phieu-kho",
    "tieu": "7. Phiếu kho: xin vật tư",
    "buoc": [
     "Bấm mục \"Phiếu kho\", nút \"Lập phiếu\".",
     "Chọn \"Mẫu phiếu\", tích món cần lấy và điền số lượng. Món ngoài mẫu thì gõ tên vào ô \"+ Tìm thêm món ngoài mẫu...\" rồi bấm món gợi ý.",
     "Dùng cho khách thì điền \"Mã KH (nếu dùng cho khách)\". Điền \"Ghi chú\" nếu cần, ví dụ ca mổ chiều, phòng 2.",
     "Bấm \"Gửi phiếu\". Kho thấy ngay để xuất đồ.",
     "Xem phiếu đang chờ ở \"Phiếu chờ của tôi\", phiếu cũ ở \"Phiếu đã gửi\". Gửi nhầm mà kho chưa xuất thì bấm \"Huỷ phiếu\" và ghi lý do."
    ],
    "luu": [
     "Chỉ ghi mã KH, không ghi tên hay SĐT khách vào ghi chú.",
     "Kho đã xuất rồi thì không tự huỷ được, báo kho hoặc quản lý."
    ]
   },
   {
    "id": "mat-khau",
    "tieu": "8. Đổi mật khẩu",
    "buoc": [
     "Bấm mục \"Mật khẩu\".",
     "Nhập \"Mật khẩu hiện tại\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\".",
     "Bấm \"Lưu mật khẩu mới\". App báo \"Đã đổi mật khẩu.\""
    ],
    "luu": [
     "Quên mật khẩu thì báo chủ cấp lại mật khẩu tạm."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "9. Việc hằng ngày",
    "buoc": [
     "Đăng nhập bằng mật khẩu và Face ID hoặc mã OTP.",
     "Trước khi làm, vào \"Tra cứu\" xem tiền sử, dị ứng và các lần khám cũ của khách.",
     "Làm xong ghi ngay \"Ghi hồ sơ\" kèm ảnh, ghi lại mã phiếu.",
     "Cần vật tư thì lập \"Phiếu kho\". Rời máy thì bấm \"Thoát\"."
    ]
   }
  ]
 },
 "ketoan": {
  "tieu": "Hướng dẫn dùng tài khoản Kế toán",
  "mo_dau": [
   "Tài khoản Kế toán dùng để đối chiếu doanh thu bàn giao hằng ngày với bill và sao kê, và theo dõi danh sách khách còn nợ hoặc đã ghi tiền nhưng chưa có bill.",
   "Số tiền do lễ tân, tư vấn, điều dưỡng nhập ở form bàn giao. Kế toán chỉ xem và đánh dấu Khớp hoặc Lệch, không sửa được số."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập lần đầu",
    "buoc": [
     "Mở link app quản lý, gõ \"Tên đăng nhập\" và \"Mật khẩu\" tạm được cấp, bấm \"Đăng nhập\".",
     "Lần đầu app bắt đổi mật khẩu: điền \"Mật khẩu tạm\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\" rồi bấm \"Lưu mật khẩu mới\".",
     "Máy chưa được duyệt sẽ hiện thêm ô \"Mã đăng nhập do chủ cấp (8 số)\". Nhắn chủ bấm \"Cấp mã đăng nhập\" cho tài khoản của bạn, nhập mã 8 số đó rồi bấm \"Đăng nhập\".",
     "Mỗi máy chỉ cần nhập mã một lần. Từ lần sau trên máy đó chỉ cần tên đăng nhập và mật khẩu."
    ],
    "luu": [
     "Mã chủ cấp chỉ dùng được 1 lần và hết hạn sau 30 phút. Hết hạn thì xin chủ cấp mã mới.",
     "Mỗi lần mở máy mới bằng mã, chủ đều nhận được thông báo.",
     "Nhập sai mật khẩu 5 lần liền thì tài khoản bị khoá 15 phút.",
     "Không đưa mật khẩu cho người khác. Mọi lần bấm Khớp, Lệch đều ghi tên tài khoản của bạn."
    ]
   },
   {
    "id": "mo-khoa",
    "tieu": "2. Mở khoá dữ liệu",
    "buoc": [
     "Khi tải lại trang, app hiện màn \"Mở khoá dữ liệu\". Gõ lại mật khẩu của bạn rồi bấm \"Mở khoá\".",
     "Báo \"Sai mật khẩu\" thì kiểm lại bàn phím (chữ hoa, tiếng Việt) rồi gõ lại.",
     "Xong việc thì bấm \"Thoát\" ở góc trên, nhất là khi dùng máy chung."
    ],
    "luu": [
     "Nội dung tiền và ảnh bill được khoá, chỉ mở được sau khi nhập đúng mật khẩu trên máy."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "3. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có 3 mục: \"Đối chiếu\", \"Công nợ\", \"Mật khẩu\".",
     "\"Đối chiếu\": xem các khoản thu trong một ngày và đánh dấu Khớp hoặc Lệch.",
     "\"Công nợ\": danh sách khách còn nợ hoặc đã ghi tiền mà chưa có bill."
    ],
    "luu": [
     "Kế toán không thấy SĐT khách, không xem được ảnh lâm sàng, ghi âm hay hồ sơ điều trị. Chỉ thấy mã KH, tên khách, số tiền và ảnh bill.",
     "Không có nút xuất file Excel trong tài khoản kế toán."
    ]
   },
   {
    "id": "doi-chieu",
    "tieu": "4. Đối chiếu: xem doanh thu một ngày",
    "buoc": [
     "Bấm \"Đối chiếu\". App tự mở ngày hôm nay.",
     "Muốn xem ngày khác thì chọn ở ô \"Ngày làm việc\". App tự tải lại.",
     "Thẻ đầu tiên cho biết số khoản thu trong ngày, đã đối chiếu bao nhiêu khoản, bao nhiêu khoản lệch.",
     "Dòng dưới ghi tổng: Doanh thu dịch vụ, Phí lễ tân, Sản phẩm, Còn nợ. Nếu có thì hiện thêm Thu nợ phiếu ngày trước và Hoàn tiền.",
     "Ba bảng nhỏ chia doanh thu: \"Doanh thu theo tele\", \"Doanh thu theo tư vấn\", \"Điều dưỡng bán (dịch vụ + sản phẩm)\"."
    ],
    "luu": [
     "Công điều dưỡng chưa tính trong màn này."
    ]
   },
   {
    "id": "bang-khach",
    "tieu": "5. Bảng theo khách",
    "buoc": [
     "Kéo xuống thẻ \"Bảng theo khách\". Mỗi dòng là 1 mã khách.",
     "Tiền được tách theo từng khoản: Phí lễ tân, Cọc, Tư vấn vòng 1, Vòng 2, ĐD bán dịch vụ, Sản phẩm, trong đó xét nghiệm, phụ phí.",
     "Các cột cuối: Tổng doanh thu, Đã thu, Hình thức thu, Còn nợ. Dưới mỗi số là tên người thu.",
     "Dòng cuối bảng là tổng của cả ngày."
    ],
    "luu": [
     "Ô \"Còn nợ\" tô đỏ là khách chưa trả đủ.",
     "Bảng rộng, trên điện thoại vuốt ngang để xem hết cột."
    ]
   },
   {
    "id": "khop-lech",
    "tieu": "6. Đánh dấu Khớp hoặc Lệch từng khoản",
    "buoc": [
     "Kéo xuống thẻ \"Từng khoản thu\". Mỗi khoản ghi mã KH, tên khách, loại (Phí lễ tân, Tư vấn vòng 1, Vòng 2, ĐD bán dịch vụ, ĐD bán sản phẩm), người nhập và giờ.",
     "Bấm \"Xem bill (số ảnh)\" để mở ảnh bill. Bấm vào ảnh để xem to. Bấm lại nút để đóng.",
     "So số trên bill và sao kê với số ghi trong khoản. Đúng thì bấm \"Khớp\".",
     "Sai thì bấm \"Lệch\", gõ rõ lệch thế nào (ví dụ: bill 4.500.000, phiếu ghi 5.000.000) rồi bấm OK.",
     "Bấm nhầm thì bấm \"Bỏ đánh dấu\" để làm lại."
    ],
    "luu": [
     "Khoản đã Khớp hiện chữ \"ĐÃ KHỚP\", khoản Lệch hiện chữ đỏ kèm lý do, đều có tên người đánh dấu và giờ.",
     "Khoản ghi \"chưa có bill\" là nhân sự chưa gửi ảnh bill. Nhắc người thu gửi bill.",
     "Bill gửi trước khi có tài khoản kế toán thì chỉ chủ xem được.",
     "Kế toán không sửa được số. Số sai thì đánh Lệch, người nhập sẽ sửa ở form bàn giao."
    ]
   },
   {
    "id": "thu-no",
    "tieu": "7. Thu nợ trong ngày",
    "buoc": [
     "Nếu trong ngày có khách trả nợ của phiếu ngày trước, app hiện thêm thẻ \"Thu nợ trong ngày (phiếu ngày trước)\".",
     "Mỗi dòng ghi mã KH, tên, ngày phiếu gốc, số tiền thu, hình thức và người thu.",
     "Đối chiếu với sao kê rồi bấm \"Khớp\" hoặc \"Lệch\" như các khoản khác."
    ]
   },
   {
    "id": "cong-no",
    "tieu": "8. Công nợ: khách còn nợ, chưa có bill",
    "buoc": [
     "Bấm \"Công nợ\". App tải danh sách khoản chưa thu đủ trong 1 năm gần nhất.",
     "Bấm các nút lọc: \"Tất cả\", \"Còn nợ\", \"Quá hẹn thu\", \"Chưa có bill\". Số trong ngoặc là số khoản.",
     "Gõ vào ô tìm để lọc theo mã KH, tên khách, người thu.",
     "Bảng có: Mã KH, Tên khách, Ngày phiếu, Khoản, Người thu, Tele, Tổng tiền, Đã thu, Cọc, Còn phải thu, Hẹn thu, Trạng thái.",
     "Dòng trên cùng ghi số khoản và \"Tổng còn phải thu\" của nhóm đang lọc."
    ],
    "luu": [
     "Hẹn thu tô đỏ kèm chữ \"(quá hẹn)\" là đã qua ngày hẹn mà chưa thu.",
     "Khi nhân sự thu xong và gửi bill, khách tự rời danh sách. Kế toán không cần xoá tay."
    ]
   },
   {
    "id": "tinh-luong",
    "tieu": "8b. Tính lương (xem tạm tới hết 31/12/2026)",
    "buoc": [
     "Bấm tab \"Tính lương\", chọn tháng. Form tải và giải mã cả tháng nên chờ vài giây.",
     "Bảng \"Tổng theo nhân sự\": mỗi người làm bao nhiêu khách ở từng khâu (tele, lễ tân, tư vấn, điều dưỡng), doanh thu dịch vụ, tiền sản phẩm và số ca theo vai trong phiếu công (phẫu thuật viên, điều dưỡng, chạy ngoài...).",
     "Bảng \"Từng khách\": ngày, mã, tên theo CCCD, ai tele, lễ tân, tư vấn, điều dưỡng, dịch vụ, tiền, còn nợ, ekip phiếu công. Khách đến mà không chốt ghi \"Không chốt\".",
     "Gõ tên nhân sự vào ô tìm để lọc ra khách người đó đã làm.",
     "Phiếu công không ghép được mã khách nằm riêng ở cuối để kế toán hỏi lại điều dưỡng.",
     "Chỉ xem, không xuất file. Từ 01/01/2027 tab tự khoá."
    ]
   },
   {
    "id": "loi-khoa",
    "tieu": "9. Khi app báo đổi khoá",
    "buoc": [
     "Nếu app báo \"Chủ đã đổi khoá bàn giao\", nhắn chủ vào tab Người dùng bấm Đặt lại mật khẩu cho tài khoản của bạn.",
     "Đăng nhập lại bằng mật khẩu tạm mới và đổi mật khẩu như lần đầu."
    ]
   },
   {
    "id": "mat-khau",
    "tieu": "10. Đổi mật khẩu",
    "buoc": [
     "Bấm \"Mật khẩu\". Điền \"Mật khẩu hiện tại\", \"Mật khẩu mới\" (ít nhất 8 ký tự), \"Nhập lại mật khẩu mới\".",
     "Bấm \"Lưu mật khẩu mới\". App báo \"Đã đổi mật khẩu.\" là xong."
    ],
    "luu": [
     "Quên mật khẩu thì nhờ chủ đặt lại mật khẩu tạm."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "11. Việc hằng ngày",
    "buoc": [
     "Cuối ngày hoặc sáng hôm sau: mở \"Đối chiếu\", chọn ngày cần làm.",
     "Mở bill từng khoản, so với sao kê, bấm \"Khớp\" hoặc \"Lệch\" có ghi lý do. Làm tới khi dòng đầu ghi đã đối chiếu đủ.",
     "Xem thêm thẻ \"Thu nợ trong ngày\" nếu có.",
     "Mở \"Công nợ\", lọc \"Quá hẹn thu\" và \"Chưa có bill\" để nhắc người thu.",
     "Xong việc bấm \"Thoát\"."
    ]
   }
  ]
 },
 "hcns": {
  "tieu": "Hướng dẫn form Phòng HCNS",
  "mo_dau": [
   "Form HCNS dùng để quản lý hồ sơ nhân sự và giấy tờ, hạn giấy tờ, nghỉ phép, nghỉ việc, tuyển dụng, bảo hiểm, chấm công, bảng lương, khen thưởng kỷ luật, và việc hành chính (công văn, tài sản, giấy phép, hợp đồng, mượn con dấu).",
   "Thông tin riêng của nhân sự (CCCD, SĐT, số tài khoản, lương, ảnh giấy tờ) được khoá, chỉ chủ và HCNS mở được. Lương chỉ chủ và HCNS xem. HCNS không xem được hồ sơ khách."
  ],
  "muc": [
   {
    "id": "mo-form",
    "tieu": "1. Mở form",
    "buoc": [
     "Cách 1 (nên dùng): mở bot Telegram công ty, bấm nút \"Mở phiếu\". Lần đầu chọn \"Phòng HCNS\", gửi xin duyệt máy, chờ chủ duyệt là xong. Từ lần sau bấm \"Mở phiếu\" là vào thẳng.",
     "Cách 2: mở link form quản lý gửi riêng cho bạn. Không chuyển link cho người khác.",
     "Form mở ra là dùng luôn, KHÔNG cần tên đăng nhập hay mật khẩu. Mọi mục nằm chung trong form, chuyển bằng các tab ở đầu trang.",
     "App hiện \"Chưa mở được khoá nhân sự\" thì nhắn chủ mở tab Bàn giao trong app một lần để cấp khoá, xong mở lại form."
    ],
    "luu": [
     "Mọi thao tác đều ghi tên bạn theo link form, nên không đưa máy hoặc link cho người khác dùng.",
     "Đóng app, tải lại trang hoặc để lâu bị thoát thì chỉ cần bấm lại \"Mở phiếu\" (hoặc mở lại link), không phải đăng nhập.",
     "Link báo lỗi hoặc bị vô hiệu thì báo quản lý gửi link mới."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "2. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng, từ trái sang: \"Đề xuất\", \"Nhân sự\", \"Hành chính\", \"Thông báo\", \"Hướng dẫn\". Trưởng phòng HCNS có thêm \"Kho\", \"Nhà cung cấp\", \"Bảo hành\" (xem hướng dẫn Kho).",
     "Thanh tab dài thì vuốt ngang để thấy hết.",
     "Trong \"Nhân sự\" có các tab: Danh sách nhân sự, Hạn giấy tờ, Nghỉ phép, Nghỉ việc, Tuyển dụng, Bảo hiểm, Chấm công, Bảng lương, Khen thưởng - Kỷ luật.",
     "Trong \"Hành chính\" có các tab: Việc cần làm, Công văn, Tài sản, thiết bị, Giấy phép, Hợp đồng, chi phí, Mượn dấu, hồ sơ.",
     "Số trong ngoặc trên tên tab là số việc đang chờ xử lý.",
     "Tab đầu tiên \"Đề xuất\": gửi đề xuất mua hàng, \"Gửi hàng + hoá đơn lên\", thu chi, thưởng phạt, công việc, nghỉ phép."
    ]
   },
   {
    "id": "danh-sach",
    "tieu": "3. Danh sách nhân sự",
    "buoc": [
     "Mở \"Nhân sự\", tab \"Danh sách nhân sự\". Bảng có: Họ tên, Bộ phận, Chức danh, Ngày vào, Trạng thái, Giấy tờ bắt buộc.",
     "Gõ vào ô tìm (tên, mã, chức danh) hoặc chọn bộ phận để lọc. Ô trạng thái chọn \"Đang làm\", \"Đã nghỉ\" hoặc \"Tất cả\".",
     "Cột Giấy tờ bắt buộc hiện \"Đủ\" hoặc \"Thiếu: ...\" kèm tên giấy còn thiếu.",
     "Bấm vào một dòng để mở hồ sơ người đó."
    ]
   },
   {
    "id": "them-nhan-su",
    "tieu": "4. Thêm hoặc sửa hồ sơ nhân sự",
    "buoc": [
     "Ở Danh sách nhân sự, bấm \"+ Thêm nhân sự\". Muốn sửa người đã có thì mở hồ sơ, bấm \"Sửa hồ sơ\".",
     "Điền \"Họ tên\", \"Bộ phận\" (bắt buộc), \"Mã nhân sự\" (để trống thì app tự sinh NV001...), \"Chức danh\", \"Ngày vào làm\", \"Tình trạng\" (Chính thức hoặc Thử việc).",
     "Phần \"Thông tin riêng\": Ngày sinh, Giới tính, Số CCCD, Số điện thoại, Email, Địa chỉ, Số tài khoản, Ngân hàng, Liên hệ khẩn cấp, Lương thoả thuận, Mã số BHXH, Lương đóng bảo hiểm, Ngày bắt đầu đóng bảo hiểm, Ghi chú.",
     "Bấm \"Thêm nhân sự\" hoặc \"Lưu thay đổi\"."
    ],
    "luu": [
     "Bộ phận quyết định giấy tờ bắt buộc: Bác sĩ, Điều dưỡng cần thêm Chứng chỉ hành nghề.",
     "Sửa ô \"Lương đóng bảo hiểm\" thì app tự tạo biến động bảo hiểm (Báo tăng hoặc Điều chỉnh) ở tab Bảo hiểm.",
     "Chỉ chủ có nút \"Xoá hẳn\" hồ sơ nhân sự."
    ]
   },
   {
    "id": "nhap-excel",
    "tieu": "5. Nhập nhân sự từ Excel",
    "buoc": [
     "Ở Danh sách nhân sự, bấm \"📥 Nhập từ Excel\".",
     "Chọn file .xlsx xuất từ Lark hoặc Excel (có cột \"MÃ NHÂN VIÊN\", \"Họ và tên\").",
     "Xem phần \"Xem trước\": số người mới, số người đã có (khớp theo mã), số hợp đồng, số người có CCCD.",
     "Ở mục \"Bộ phận trong file ứng với bộ phận nào trong app?\", chọn đúng bộ phận cho từng nhóm.",
     "Bấm \"Nhập ... nhân sự vào app\". Xong bấm \"Xem danh sách\"."
    ],
    "luu": [
     "Nhập lại file nhiều lần cũng được: người đã có thì cập nhật theo mã, giấy tờ không bị nhân đôi.",
     "App báo người mới trùng tên với hồ sơ cũ khác mã thì nhập xong vào xoá bản cũ cho khỏi trùng.",
     "Nhập xong nên xoá file Excel gốc khỏi máy dùng chung."
    ]
   },
   {
    "id": "nhap-zip",
    "tieu": "6. Nhập file giấy tờ từ zip (Lark)",
    "buoc": [
     "Làm trên máy tính. Ở Danh sách nhân sự, bấm \"📎 Nhập file giấy tờ (zip)\".",
     "Chọn \"File zip\" tải từ Lark (cột Biên bản hợp đồng). Nên chọn thêm \"File Excel HRM\" để app biết tên gốc từng file.",
     "Bấm \"Đọc zip\". App gom file theo từng người, ghi lý do khớp.",
     "Bấm \"Xem thử\" để mở file, chọn đúng \"Loại giấy\" cho từng file. Nhóm chưa khớp thì chọn người bằng tay, hoặc để \"- Bỏ qua -\".",
     "Bấm \"Tải các file đã chọn người lên\". Đợi tới khi app báo Xong."
    ],
    "luu": [
     "File hợp đồng để loại \"Khác\" cho khỏi đè ngày hết hạn HĐLĐ đang nhắc.",
     "Có file lỗi thì bấm nút tải lên lần nữa, file đã lên tự bỏ qua.",
     "File quá lớn sẽ bị bỏ qua."
    ]
   },
   {
    "id": "ho-so",
    "tieu": "7. Xem hồ sơ một nhân sự",
    "buoc": [
     "Bấm tên người trong danh sách. Trên cùng là thông tin chung và thông tin riêng.",
     "Thẻ \"🛡️ Bảo hiểm công ty đóng\": mã BHXH, ngày đóng, số công ty đóng và trừ lương.",
     "Thẻ \"✅ Bộ hồ sơ theo luật\": ✓ là đã có, ✗ là còn thiếu. \"Bắt buộc\" là thiếu thì sai luật, \"Nên có\" là giữ cho đủ hồ sơ. Bấm \"⬆ Up\" để thêm đúng loại giấy đó.",
     "Thẻ \"📄 Giấy tờ đã có\": bấm \"Xem\" hoặc \"Chi tiết\" để mở ảnh, file; \"Sửa\" để đổi; \"Xoá\" để xoá.",
     "Thẻ \"📎 File hồ sơ\" (file nhập từ Lark): bấm \"📄 Mở\" để xem, \"Tải về\" để lưu, \"Sửa\" để đổi tên và loại."
    ],
    "luu": [
     "Trình duyệt chặn cửa sổ mới thì cho phép popup rồi bấm lại."
    ]
   },
   {
    "id": "giay-to",
    "tieu": "8. Thêm hoặc sửa giấy tờ",
    "buoc": [
     "Trong hồ sơ, bấm \"+ Thêm giấy tờ\" (hoặc \"⬆ Up\" ở Bộ hồ sơ theo luật).",
     "Chọn \"Loại giấy\" (Hợp đồng lao động, CCCD, Khám sức khoẻ, Chứng chỉ hành nghề, Thẻ BHYT...).",
     "Điền \"Số hiệu\", \"Ngày cấp / ký\", \"Ngày hết hạn\" (để trống nếu không thời hạn).",
     "Ở \"Ảnh hoặc file PDF\" chọn ảnh chụp rõ hoặc file PDF, được nhiều file. Bấm ✕ để bỏ file chọn nhầm.",
     "Ghi chú nếu cần rồi bấm \"Lưu giấy tờ\"."
    ],
    "luu": [
     "Giấy có hạn thì bot nhắc trước 30, 15, 7, 3, 1 ngày.",
     "File PDF nặng quá 15MB thì nén hoặc chụp ảnh lại."
    ]
   },
   {
    "id": "han-giay-to",
    "tieu": "9. Hạn giấy tờ và xin gia hạn bổ sung",
    "buoc": [
     "Mở tab \"Hạn giấy tờ\". Giấy được chia nhóm: Đã hết hạn, Hết hạn trong 30 ngày, Hết hạn trong 31 - 90 ngày.",
     "Thẻ \"Thiếu giấy tờ bắt buộc\" liệt kê ai còn thiếu giấy gì. Bấm vào dòng để mở hồ sơ và up giấy.",
     "Chưa kịp có giấy: chọn số ngày (1 đến 7 ngày) ở cạnh tên giấy, bấm \"Xin gia hạn\", ghi lý do.",
     "Đơn hiện \"⏳ Chờ duyệt gia hạn\". Quản lý hoặc chủ duyệt thì hiện \"Hẹn đến ngày...\". Theo dõi trạng thái ở thẻ \"⏳ Đơn xin gia hạn giấy tờ\"."
    ],
    "luu": [
     "Duyệt rồi bot ngừng nhắc tới hết ngày hẹn. Quá hẹn chưa có giấy thì bot nhắc lại và tính lỗi HCNS.",
     "HCNS không tự duyệt được đơn gia hạn."
    ]
   },
   {
    "id": "nghi-phep",
    "tieu": "10. Nghỉ phép",
    "buoc": [
     "Mở tab \"Nghỉ phép\", chọn tháng.",
     "Bảng có: Người xin, Ngày nghỉ, Số ngày, Loại, Lý do, Trạng thái.",
     "Dòng \"Đã duyệt trong tháng\" cộng số ngày nghỉ đã duyệt của từng người."
    ],
    "luu": [
     "Nhân sự gửi đơn ở tab Đề xuất trong form bàn giao của mình (chọn 🌴 Nghỉ phép). Quản lý duyệt, duyệt xong bot báo nhóm HCNS. HCNS chỉ xem ở đây."
    ]
   },
   {
    "id": "ghi-nghi-viec",
    "tieu": "11. Ghi nghỉ việc",
    "buoc": [
     "Mở hồ sơ người nghỉ, bấm \"Ghi nghỉ việc\".",
     "Điền \"Nghỉ từ ngày\" và \"Lý do\".",
     "Ở bảng \"Giấy tờ khi nghỉ việc\": có sẵn file nào thì up luôn (Đơn xin nghỉ việc, Quyết định chấm dứt HĐLĐ, Biên bản bàn giao, Xác nhận đóng BHXH). Chưa có thì up sau trong hồ sơ.",
     "Bấm \"Ghi nghỉ việc\".",
     "Người nghỉ quay lại làm thì mở hồ sơ, bấm \"Đi làm lại\"."
    ],
    "luu": [
     "Trong 14 ngày làm việc kể từ ngày nghỉ phải trả đủ lương, thưởng, trợ cấp thôi việc (nếu có), xác nhận thời gian đóng BHXH, trả lại giấy tờ gốc.",
     "Người đang đóng bảo hiểm thì app tự tạo biến động \"Báo giảm\" ở tab Bảo hiểm.",
     "Bot báo nhóm HCNS danh sách việc cần làm."
    ]
   },
   {
    "id": "thu-tuc-nghi",
    "tieu": "12. Theo dõi thủ tục nghỉ việc",
    "buoc": [
     "Mở tab \"Nghỉ việc\". Mỗi người nghỉ là 1 thẻ, ghi \"Đã xong .../6 việc\".",
     "Tích từng việc khi làm xong: bàn giao công việc; thu hồi đồng phục, thẻ, tài sản; khoá tài khoản app, thu hồi link bàn giao, gỡ khỏi nhóm Telegram; chốt công và phép còn lại; chốt lương; báo giảm BHXH, trả giấy tờ gốc.",
     "Dòng \"Thiếu giấy\" cho biết giấy nghỉ việc bắt buộc còn thiếu. Bấm \"Mở hồ sơ / up giấy\" để bổ sung."
    ],
    "luu": [
     "Mỗi việc đã tích ghi tên người tích. Tích đủ 6 việc thì bot báo nhóm là đã xong thủ tục."
    ]
   },
   {
    "id": "tuyen-dung",
    "tieu": "13. Tuyển dụng: thêm ứng viên",
    "buoc": [
     "Mở tab \"Tuyển dụng\", bấm \"+ Thêm ứng viên\".",
     "Điền \"Vị trí tuyển\", \"Họ tên ứng viên\" (bắt buộc), Bộ phận, Nguồn ứng viên, Năm sinh, Giới tính, SĐT, Email, Kinh nghiệm, Lương mong muốn, Ghi chú cho người phỏng vấn.",
     "Ở \"CV / ảnh hồ sơ\" chọn ảnh hoặc PDF.",
     "Bấm \"Thêm ứng viên\". Danh sách lọc được theo \"Đang xử lý\", \"Đạt\", \"Loại\", \"Huỷ / rút\", \"Tất cả\"."
    ],
    "luu": [
     "SĐT và Email ứng viên chỉ HCNS thấy, không gửi cho người phỏng vấn."
    ]
   },
   {
    "id": "phong-van",
    "tieu": "14. Gửi link phỏng vấn",
    "buoc": [
     "Mở ứng viên, kéo xuống thẻ \"📨 Gửi link cho người phỏng vấn\".",
     "Chọn người phỏng vấn trong danh sách (bot nhắn riêng cho họ). Người chưa gắn Telegram thì chọn \"Người khác (em tự copy link gửi)\" và ghi tên.",
     "Bấm \"Tạo link và gửi\". Bot chưa gửi được thì bấm \"Copy link\" rồi gửi qua Zalo hoặc Telegram.",
     "Người phỏng vấn chọn lịch trên link (bot báo nhóm HCNS), phỏng vấn xong bấm Đạt hoặc Loại (bot báo lại).",
     "Ứng viên không đến nữa thì bấm \"Ứng viên rút / huỷ\"."
    ],
    "luu": [
     "Sửa hồ sơ ứng viên hoặc gửi lại thì link cũ hết hiệu lực, phải bấm \"Tạo link mới và gửi\".",
     "Quá hạn chưa xử lý thì bot nhắc lúc 9h mỗi ngày."
    ]
   },
   {
    "id": "bh-tong-quan",
    "tieu": "15. Bảo hiểm: Tổng quan",
    "buoc": [
     "Mở tab \"Bảo hiểm\", mục \"Tổng quan\". Dòng đầu ghi bao nhiêu người đang đóng.",
     "Bảng ghi số công ty đóng, số trừ lương nhân sự và tổng nộp cơ quan BHXH mỗi tháng.",
     "Mục \"Việc cần làm\" liệt kê việc tồn: biến động chưa báo, tháng chưa chốt sổ hoặc chưa nộp, C12 lệch, hồ sơ chế độ chưa xong, người chưa có thẻ BHYT.",
     "Thẻ \"Chưa có thông tin bảo hiểm\": bấm tên để mở hồ sơ, \"Sửa hồ sơ\", điền Mã số BHXH và Lương đóng bảo hiểm."
    ],
    "luu": [
     "Công ty đóng 21,5%, trừ lương nhân sự 10,5%, tính trên lương đóng bảo hiểm. HĐLĐ từ 1 tháng trở lên là phải đóng.",
     "Bot nhắc lúc 9h hằng ngày nếu còn việc tồn."
    ]
   },
   {
    "id": "bh-bien-dong",
    "tieu": "16. Bảo hiểm: Biến động",
    "buoc": [
     "Mở mục \"Biến động\". Thẻ \"Chưa báo lên BHXH\" liệt kê Báo tăng, Báo giảm, Điều chỉnh lương đóng.",
     "Báo xong trên phần mềm kê khai thì bấm \"✓ Đã nộp lên BHXH\". Bấm nhầm thì \"Bỏ tích\".",
     "Cần file cho phần mềm kê khai: chọn tháng ở thẻ \"⬇ Xuất danh sách cho phần mềm kê khai\", bấm \"Xuất file\" (mở bằng Excel).",
     "Cần thêm tay: ở thẻ \"Thêm biến động tay\" chọn Nhân sự, Loại, Tháng, ghi Lý do, bấm \"+ Thêm biến động\"."
    ],
    "luu": [
     "App tự tạo biến động khi sửa Lương đóng bảo hiểm trong hồ sơ và khi ghi nghỉ việc."
    ]
   },
   {
    "id": "bh-so-thang",
    "tieu": "17. Bảo hiểm: Sổ đóng tháng và nộp tiền",
    "buoc": [
     "Mở mục \"Sổ đóng tháng\", chọn tháng, bấm \"Chốt sổ tháng này\". App lưu danh sách đang đóng và số tiền tháng đó.",
     "Ở \"Các tháng đã chốt\", bấm \"Mở\" tháng cần nộp.",
     "Ở thẻ \"Nộp tiền\" chọn \"Ngày nộp tiền\", chọn ảnh bill hoặc uỷ nhiệm chi (điền sau cũng được), bấm \"✓ Đã nộp tiền\".",
     "Xem lại bill bằng nút \"🧾 Xem bill đã up\"."
    ],
    "luu": [
     "Chốt sổ trước ngày cuối tháng (hạn nộp tiền BHXH là ngày cuối tháng). Từ ngày 20 bot nhắc nếu chưa chốt hoặc chưa nộp."
    ]
   },
   {
    "id": "bh-c12",
    "tieu": "18. Bảo hiểm: Đối chiếu C12",
    "buoc": [
     "Lấy thông báo C12 của tháng trên cổng BHXH điện tử hoặc phần mềm kê khai.",
     "Mở mục \"Đối chiếu C12\". Ở dòng tháng đó nhập số tiền C12 và số người, ghi chú nếu có, bấm \"Lưu\".",
     "Cột Kết quả hiện \"Khớp\" hoặc \"Lệch\" kèm số chênh."
    ],
    "luu": [
     "Phải chốt sổ tháng trước rồi mới đối chiếu được. Lệch thì bot nhắc tới khi xử lý."
    ]
   },
   {
    "id": "bh-che-do",
    "tieu": "19. Bảo hiểm: Chế độ ốm, thai sản",
    "buoc": [
     "Mở mục \"Chế độ ốm, thai sản\", bấm \"+ Thêm hồ sơ chế độ\".",
     "Chọn Nhân sự, Chế độ (Ốm đau, Thai sản, Dưỡng sức sau ốm / sinh, Tai nạn lao động, Khác), Nghỉ từ ngày, Đến ngày.",
     "Chọn Trạng thái: Đang gom giấy, Đã nộp BHXH, BHXH đã trả tiền, Đã trả nhân sự. Up giấy tờ (giấy nghỉ hưởng BHXH, ra viện, khai sinh...).",
     "Khi BHXH trả tiền thì điền \"Số tiền BHXH trả\"; trả cho nhân sự xong thì điền \"Ngày đã trả nhân sự\" và đổi trạng thái. Bấm \"Lưu\"."
    ],
    "luu": [
     "Nộp hồ sơ BHXH trong 45 ngày kể từ ngày nhân sự đi làm lại.",
     "Bot nhắc khi BHXH đã trả mà công ty chưa trả nhân sự."
    ]
   },
   {
    "id": "bh-the",
    "tieu": "20. Bảo hiểm: Thẻ BHYT",
    "buoc": [
     "Mở mục \"Thẻ BHYT\". Thẻ đầu liệt kê người đang đóng mà chưa có thẻ.",
     "Bấm \"⬆ tên người\" để up ảnh thẻ (hoặc ảnh VssID). Ghi nơi khám chữa bệnh ban đầu ở ô Số hiệu hoặc Ghi chú, ngày hết hạn ở ô Ngày hết hạn."
    ],
    "luu": [
     "Thẻ sắp hết hạn hiện ở tab Hạn giấy tờ và bot nhắc như các giấy khác."
    ]
   },
   {
    "id": "cham-cong-nap",
    "tieu": "21. Chấm công: nạp file máy chấm công",
    "buoc": [
     "Xuất file từ phần mềm máy vân tay (Excel .xlsx hoặc .csv).",
     "Mở tab \"Chấm công\", bấm \"📥 Nạp file máy chấm công\", chọn file.",
     "App báo đọc được bao nhiêu ngày chấm, bao nhiêu mã máy. Bấm \"Nạp vào tháng ...\".",
     "Có mã máy chưa gắn với ai thì app hiện bảng: chọn đúng nhân sự cho từng mã, bấm \"Gắn\", rồi nạp lại file một lần nữa."
    ],
    "luu": [
     "Nạp lại nhiều lần không bị trùng. Ngày đã sửa tay giữ nguyên phần sửa."
    ]
   },
   {
    "id": "cham-cong-sua",
    "tieu": "22. Chấm công: xem bảng, sửa công, chốt tháng",
    "buoc": [
     "Chọn tháng. Ký hiệu trong ô: 1 = đủ công, ½ = nửa công, ? = thiếu chấm, P = phép có lương, Ô = ốm, K = không lương. Nền cam là đi trễ hoặc về sớm, viền xanh là đã sửa tay.",
     "Bấm 1 ô để xem giờ máy chấm. Cần sửa thì điền Giờ vào, Giờ ra, Công, Ghi chú, \"Lý do sửa\" (bắt buộc) rồi bấm \"Lưu sửa\".",
     "Bấm tên nhân sự để gắn \"Mã máy chấm công\" và chọn ca làm của người đó.",
     "Bấm \"⚙️ Ca làm\" để thêm, sửa ca (tên ca, giờ vào, giờ ra, số công) và số phút đi trễ được bỏ qua.",
     "Rà hết ô \"?\" rồi bấm \"🔒 Chốt công tháng\"."
    ],
    "luu": [
     "Chủ xem được mọi lần sửa trong \"Lịch sử sửa tay\". Giờ gốc của máy vẫn giữ nguyên.",
     "Chốt rồi HCNS không sửa được nữa, chỉ chủ mở lại được."
    ]
   },
   {
    "id": "bang-luong",
    "tieu": "23. Bảng lương",
    "buoc": [
     "Mở tab \"Bảng lương\", chọn tháng. App tự tính từ công, hồ sơ và khen thưởng kỷ luật.",
     "Gõ thẳng vào các ô nhập tay: Lương cơ bản (nếu hồ sơ chưa có), Phụ cấp, Giờ tăng ca, các ca trực, Thưởng tuần, Thưởng DS, Giảm trừ KPI, Thuế TNCN, Tạm ứng, Khấu trừ khác.",
     "Bấm \"Cách tính (theo quy chế chủ gửi)\" để xem từng khoản được tính thế nào.",
     "Bấm \"💾 Lưu nháp\" để lưu dở. Chốt xong chấm công thì bấm \"🔒 Chốt bảng lương\".",
     "Bấm \"Phiếu\" ở cuối dòng để xem phiếu lương từng người, bấm \"🖨 In phiếu\" để in.",
     "Bấm \"📤 Xuất file chuyển khoản (.csv)\" để lấy danh sách họ tên, số tài khoản, số tiền trả ngày 10 và ngày 15."
    ],
    "luu": [
     "Chỉ chủ và HCNS thấy tab Bảng lương. Không gửi file lương, phiếu lương cho người khác.",
     "Dòng tổng báo đỏ nếu có người chưa có lương cơ bản hoặc chưa có công.",
     "Phải chốt chấm công tháng đó trước mới chốt được bảng lương. Chốt rồi chỉ chủ mở lại được.",
     "Các mức tính lương sửa ở nút \"⚙ Cài đặt lương\" (bộ phận văn phòng, công chuẩn, thâm niên, ăn trưa, trực, đi muộn...). Chỉ sửa khi có quy chế mới."
    ]
   },
   {
    "id": "khen-ky-luat",
    "tieu": "24. Khen thưởng - Kỷ luật",
    "buoc": [
     "Mở tab \"Khen thưởng - Kỷ luật\", bấm \"+ Lập khen thưởng / kỷ luật\".",
     "Chọn Nhân sự, Loại (Kỷ luật hoặc Khen thưởng), Hình thức, Ngày.",
     "Hình thức \"Thưởng tiền\" hoặc \"Trừ thưởng\" thì ghi Số tiền và chọn \"Tính vào bảng lương tháng\". Khoản này tự vào bảng lương tháng đó.",
     "Ghi \"Lý do\" ngắn và \"Chi tiết\" (biên bản), bấm \"Lưu\".",
     "Lập sai thì bấm \"Huỷ\" ở dòng đó và ghi lý do (ít nhất 5 ký tự).",
     "Thẻ \"Bị nhắc việc tháng ...\" lấy từ tab Nhắc việc: bấm \"Lập kỷ luật\" để điền sẵn người và lý do."
    ],
    "luu": [
     "Luật cấm phạt tiền, cắt lương thay cho kỷ luật. Muốn trừ tiền thì dùng \"Trừ thưởng\" (trừ vào thưởng đã ghi trong quy chế).",
     "Kỷ luật từ Khiển trách trở lên cần họp xử lý có mặt nhân sự và lập biên bản.",
     "Phần chi tiết chỉ chủ và HCNS đọc được."
    ]
   },
   {
    "id": "hc-viec",
    "tieu": "25. Hành chính: Việc cần làm",
    "buoc": [
     "Mở \"Hành chính\", tab \"Việc cần làm\". Bảng liệt kê mọi việc tới hạn hoặc quá hạn: Loại, Việc, Hạn.",
     "Bấm vào dòng để mở và xử lý.",
     "Thẻ \"Đang theo dõi\" ghi số mục của từng loại. Bấm để sang tab đó."
    ],
    "luu": [
     "Bot nhắc lúc 9h mỗi ngày tới khi xử lý xong. Nhắc trước: giấy phép 60 ngày, hợp đồng hết hạn 30 ngày, bảo trì 7 ngày, thanh toán 5 ngày, công văn 2 ngày, mượn dấu đúng ngày hẹn trả."
    ]
   },
   {
    "id": "hc-chung",
    "tieu": "26. Hành chính: thêm, sửa, đánh dấu xong",
    "buoc": [
     "Vào tab cần dùng, bấm \"+ Thêm\". Điền các ô (ô có dấu * là bắt buộc), chọn file scan hoặc ảnh nếu có, bấm \"Thêm\".",
     "Danh sách lọc được bằng ô \"Tìm...\" và ô trạng thái (\"Đang theo dõi\", từng trạng thái, \"Tất cả\").",
     "Bấm vào một mục để xem chi tiết. Bấm \"Sửa\", \"📎 Xem file\" hoặc \"Xoá\".",
     "Làm xong một lần (xử lý công văn, bảo trì, thanh toán, trả dấu) thì chọn Ngày, ghi chú rồi bấm nút \"✓ ...\" trong chi tiết. Việc có chu kỳ thì app tự dời hạn sang kỳ sau.",
     "Mọi lần đã làm được lưu ở thẻ \"Nhật ký\"."
    ],
    "luu": [
     "Chọn file mới khi sửa sẽ thay bộ file cũ. File scan được khoá."
    ]
   },
   {
    "id": "hc-cong-van",
    "tieu": "27. Công văn",
    "buoc": [
     "Tab \"Công văn\". Chọn Chiều: \"Công văn đến\" hoặc \"Công văn đi\".",
     "Điền Trích yếu, Số hiệu, Ngày văn bản, Nơi gửi / nơi nhận, Người xử lý, Hạn xử lý.",
     "Trạng thái: Chờ xử lý, Đã xử lý, Chỉ lưu. Xử lý xong bấm \"✓ Đã xử lý\"."
    ]
   },
   {
    "id": "hc-tai-san",
    "tieu": "28. Tài sản, thiết bị",
    "buoc": [
     "Tab \"Tài sản, thiết bị\". Điền Tên tài sản, Mã tài sản, Nhóm, Vị trí đặt, Người phụ trách, Ngày mua, Giá mua, Số serial, Nhà cung cấp, Hết bảo hành.",
     "Điền \"Bảo trì lần tới\" và \"Chu kỳ bảo trì\" (hằng tuần, hằng tháng, hằng quý, 6 tháng, hằng năm).",
     "Tình trạng: Đang dùng, Hỏng / đang sửa, Đã thanh lý.",
     "Bảo trì xong bấm \"✓ Đã bảo trì\", ghi bảo trì gì, ai làm, chi phí."
    ],
    "luu": [
     "Thiết bị \"Hỏng / đang sửa\" luôn hiện ở Việc cần làm tới khi sửa xong."
    ]
   },
   {
    "id": "hc-giay-phep",
    "tieu": "29. Giấy phép",
    "buoc": [
     "Tab \"Giấy phép\". Điền Tên giấy phép / chứng nhận, Số giấy, Cơ quan cấp, Ngày cấp, Hết hạn.",
     "Ghi chú điều kiện gia hạn, hồ sơ cần chuẩn bị.",
     "Trạng thái: Còn hiệu lực, Đang gia hạn, Hết / huỷ. Gia hạn xong thì \"Sửa\" ngày hết hạn mới."
    ]
   },
   {
    "id": "hc-hop-dong",
    "tieu": "30. Hợp đồng, chi phí định kỳ",
    "buoc": [
     "Tab \"Hợp đồng, chi phí\". Điền Tên hợp đồng / khoản chi, Đối tác, Số hợp đồng, Người liên hệ, Số tiền mỗi kỳ, Ngày ký, Hết hạn hợp đồng.",
     "Điền \"Thanh toán lần tới\" và \"Kỳ thanh toán\".",
     "Thanh toán xong bấm \"✓ Đã thanh toán kỳ này\", ghi số tiền, số UNC."
    ]
   },
   {
    "id": "hc-muon-dau",
    "tieu": "31. Mượn dấu, hồ sơ",
    "buoc": [
     "Tab \"Mượn dấu, hồ sơ\", bấm \"+ Thêm\". Chọn hoặc gõ \"Mượn cái gì\" (Con dấu tròn, Dấu chức danh, Giấy phép hoạt động bản gốc, Hợp đồng gốc...).",
     "Điền Người mượn, Mục đích (đóng dấu giấy gì), Ngày mượn, Hẹn trả.",
     "Người mượn trả lại thì bấm \"✓ Đã trả\"."
    ]
   },
   {
    "id": "thong-bao",
    "tieu": "32. Thông báo toàn công ty",
    "buoc": [
     "Bấm tab \"Thông báo\", gõ nội dung vào ô lớn.",
     "Cần ảnh hoặc tệp thì bấm \"Ảnh / tệp đính kèm\" chọn tối đa 10 tệp, mỗi tệp dưới 20 MB. Ảnh hiện thành album ngay dưới tin, PDF, Word, Excel gửi dạng tệp.",
     "Tích \"Ghim lên đầu nhóm\" nếu là thông báo quan trọng.",
     "Bấm \"Gửi lên nhóm THÔNG BÁO TỔNG\", xác nhận. Bot đăng nguyên văn lên nhóm.",
     "Gửi nhầm thì xuống mục \"Đã gửi gần đây\", bấm \"Thu hồi tin\" để bot xoá khỏi nhóm.",
     "Không ghi số điện thoại, tiền hay thông tin khách hàng vào thông báo."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "33. Việc hằng ngày",
    "buoc": [
     "Đọc tin bot trong nhóm HCNS mỗi sáng.",
     "Mở \"Hạn giấy tờ\": up giấy sắp hết hạn, giấy còn thiếu; chưa kịp thì xin gia hạn.",
     "Xem \"Nghỉ việc\" và \"Tuyển dụng\" để làm tiếp việc đang dở.",
     "Mở \"Hành chính\", tab \"Việc cần làm\", xử lý các việc tới hạn.",
     "Cuối tháng: nạp file chấm công, rà ô thiếu chấm, chốt công; làm bảng lương; chốt sổ bảo hiểm và nộp tiền; đầu tháng sau đối chiếu C12."
    ]
   }
  ]
 },
 "chu": {
  "tieu": "Hướng dẫn dùng tài khoản Chủ",
  "mo_dau": [
   "Tài khoản Chủ là tài khoản cao nhất của app: đọc được toàn bộ hồ sơ khách (tên, SĐT, ảnh, ghi âm, video), ghép tin chờ, nạp dữ liệu, xem số tổng, duyệt đề xuất, quản lý link bàn giao, tạo tài khoản cho nhân sự và cài đặt app.",
   "Hồ sơ khách được khoá, chỉ mở ra ngay trên máy của Chủ (và Quản lý). Máy chủ của app không đọc được nội dung.",
   "Ví dụ trong hướng dẫn dùng dữ liệu giả (mã KH10001...)."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập và bảo vệ 2 lớp",
    "buoc": [
     "Mở link app quản lý, gõ \"Tên đăng nhập\" và \"Mật khẩu\", bấm \"Đăng nhập\".",
     "Lần đầu app bắt bật lớp bảo vệ thứ 2. Bấm \"Dùng Face ID / vân tay (khuyên dùng)\" rồi chạm Face ID hoặc vân tay, đặt tên cho máy.",
     "Máy không có Face ID thì bấm \"Dùng mã OTP thay thế\": cài Google Authenticator trên điện thoại, chọn Thêm mã, Nhập khoá thiết lập, dán dãy chữ app hiện, rồi gõ \"Nhập mã 6 số ứng dụng đang hiện\" và bấm \"Xác nhận\".",
     "Từ lần sau: gõ tên, mật khẩu, bấm \"Đăng nhập\", rồi chạm Face ID (nút \"Xác nhận bằng Face ID / vân tay\") hoặc gõ ô \"Mã OTP 6 số (ứng dụng xác thực)\"."
    ],
    "luu": [
     "Mật khẩu Chủ phải từ 12 ký tự trở lên.",
     "Sai mật khẩu hoặc mã 5 lần liền thì tài khoản bị khoá 15 phút.",
     "Không đăng nhập tài khoản Chủ trên máy dùng chung."
    ]
   },
   {
    "id": "mo-khoa",
    "tieu": "2. Mở khoá dữ liệu",
    "buoc": [
     "Khi tải lại trang, hoặc rời máy quá 15 phút, app hiện màn \"Mở khoá dữ liệu\".",
     "Gõ lại \"Mật khẩu\" rồi bấm \"Mở khoá\". Dữ liệu khách mở lại như cũ."
    ],
    "luu": [
     "Đây là cơ chế an toàn: rời máy 15 phút là app tự khoá để người khác không xem trộm được hồ sơ khách."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "3. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có các mục: Tra cứu, Chờ ghép, Nạp dữ liệu, Theo ngày, Báo cáo, Số tổng, Chấm ghi âm, Thu chi, Đề xuất, Bàn giao, Kho, Nhà cung cấp, Bảo hành, Nhân sự, Hành chính, Nhắc việc, Cảnh báo, Nhật ký, Tài khoản, Cài đặt.",
     "Trên điện thoại, bấm nút \"Tất cả\" để mở đủ các mục.",
     "Bấm \"Thoát\" ở góc trên khi dùng xong."
    ]
   },
   {
    "id": "tra-cuu",
    "tieu": "4. Tra cứu khách",
    "buoc": [
     "Mở mục \"Tra cứu\". Ô tìm ở trên cùng, bên dưới là số khách, mục lịch sử, ảnh và số tin chờ ghép.",
     "Chưa gõ gì thì app hiện \"Khách theo ngày đến gần đây\", gom theo ngày, khách mới trước, khách tái khám có nhãn \"Tái khám\". Bấm 1 dòng để mở đủ hồ sơ khách đó.",
     "Gõ mã KH (vd KH10001), SĐT hoặc họ tên vào ô \"Mã KH, SĐT hoặc họ tên\". App tự tìm sau nửa giây, hoặc bấm \"Tra cứu\". Tên gõ không dấu hoặc một phần tên cũng tìm được.",
     "Mỗi khách hiện: SĐT, năm sinh, tổng đã thu, bảng \"Doanh thu kế toán\" (ngày hẹn, dịch vụ, cọc, doanh thu, XN + GĐVC, tổng), rồi toàn bộ lịch sử từ mới tới cũ.",
     "Bấm \"Xem ... ảnh, ghi âm, video\" ở từng mục để mở tệp. Bấm ảnh để phóng to, có nút xoay, chuyển ảnh. Ghi âm đã chấm thì hiện luôn kết quả chấm bên dưới.",
     "Nếu có ô \"... tin chưa ghép có thể của khách này\": kiểm tra từng tin, đúng khách thì bấm \"Ghép vào mã ...\", không liên quan thì bấm \"Bỏ\"."
    ],
    "luu": [
     "Phiếu đã sửa có dòng \"Đã sửa ... lần\", bấm vào để xem ai sửa ô nào, từ gì sang gì.",
     "Khi xem ảnh phóng to, Chủ có nút \"Bỏ ảnh\" để bỏ hẳn ảnh không liên quan tới khách (không lấy lại được)."
    ]
   },
   {
    "id": "link-xem",
    "tieu": "5. Gửi hồ sơ cho người khác bằng link chỉ xem",
    "buoc": [
     "Trong hồ sơ 1 khách ở mục Tra cứu, bấm \"Tạo link xem (chỉ đọc)\".",
     "Điền \"Gửi cho ai\" (vd Hằng nhân sự), chọn \"Link dùng được trong\" 1 giờ, 24 giờ, 3 ngày hoặc 7 ngày.",
     "Muốn người nhận thấy SĐT thì tích \"Kèm SĐT khách\", không tích thì SĐT bị che.",
     "Bấm \"Tạo link\", rồi \"Sao chép link\" và gửi riêng cho người đó. Lộ link thì bấm \"Thu hồi link\"."
    ],
    "luu": [
     "Tên người nhận in chìm khắp trang xem, chụp màn hình là biết ai làm lộ. Trang xem chặn copy, tải, in.",
     "Ai có link đều mở được tới khi hết hạn. Danh sách link còn hạn và nút \"Thu hồi\" nằm ở mục Tài khoản, phần \"Link xem hồ sơ đang mở\".",
     "Video quá nặng chỉ xem được trong app, không đi theo link."
    ]
   },
   {
    "id": "cho-ghep",
    "tieu": "6. Chờ ghép: gắn ảnh, tin chưa nhận ra khách",
    "buoc": [
     "Mở mục \"Chờ ghép\". Mỗi ô là 1 tin ảnh hoặc tin chữ app chưa biết thuộc khách nào, kèm giờ, người gửi, nhóm gửi.",
     "Bấm \"Xem ảnh\" để xem. Nếu có dòng \"Khách của tin gần đó\", bấm đúng mã khách gợi ý để ghép nhanh.",
     "Hoặc gõ mã vào ô \"Mã KH\" rồi bấm \"Ghép vào mã này\". Tin không liên quan tới khách thì bấm \"Bỏ\" (xoá hẳn).",
     "Bấm \"Dò lại mã KH cho tất cả\" để app tự ghép lại các tin đã có thêm thông tin.",
     "Bấm \"Đọc chữ trên ảnh (bill, căn cước)\" để app đọc chữ trên ảnh chờ và tự dò khách. Mất khoảng 10-20 phút, giữ nguyên tab.",
     "Bấm \"Lọc ảnh báo cáo, KPI ghép nhầm\" để tìm ảnh báo cáo, doanh số bị ghép nhầm vào hồ sơ khách. Xem lại rồi mới bỏ."
    ],
    "luu": [
     "Ghép tay 1 tin thì app nhớ SĐT trong tin đó và tự ghép các tin trả lời nó, nên ghép 1 tin có thể kéo theo vài tin khác."
    ]
   },
   {
    "id": "nap-du-lieu",
    "tieu": "7. Nạp dữ liệu từ nhóm Telegram",
    "buoc": [
     "Cách nhanh: mở chat riêng với bot Telegram của app (tên bot ghi trong mục \"Nạp dữ liệu\"), chuyển tiếp tin từ nhóm sang. Bot báo lại đã lưu vào khách nào hoặc đang chờ ghép.",
     "Nạp cả lịch sử nhóm: trên Telegram Desktop mở nhóm, bấm ⋮, chọn Export chat history, tick Photos, Files, Voice messages, Videos, Video messages, kéo dung lượng lên tối đa, chọn định dạng Machine-readable JSON.",
     "Vào mục \"Nạp dữ liệu\", chọn thư mục vừa xuất rồi bấm \"Nạp vào app\". Giữ tab mở tới khi hiện dòng \"Xong ...\"."
    ],
    "luu": [
     "Mỗi tệp tối đa 60MB, tệp lớn hơn bị bỏ qua và ghi chú lại.",
     "Phần đã nạp lần trước tự bỏ qua, nạp lại để bù các bộ lỗi mạng cũng được."
    ]
   },
   {
    "id": "theo-ngay",
    "tieu": "8. Theo ngày: xem hồ sơ theo khoảng ngày",
    "buoc": [
     "Mở mục \"Theo ngày\", chọn \"Từ ngày\", \"Đến ngày\", bấm \"Tải và giải mã\".",
     "App hiện từng khách với mọi phiếu trong khoảng đó. Gõ vào ô \"Lọc theo mã KH, tên, SĐT...\" để lọc nhanh.",
     "Cần file Excel thì bấm \"Tải CSV (file KHÔNG mã hoá, cẩn thận)\"."
    ],
    "luu": [
     "File CSV có tên, SĐT khách ở dạng đọc được. Chỉ lưu trên máy của Chủ và xoá sau khi dùng."
    ]
   },
   {
    "id": "so-tong",
    "tieu": "9. Số tổng",
    "buoc": [
     "Mở mục \"Số tổng\", chọn \"Từ ngày\", \"Đến ngày\", bấm \"Xem\".",
     "Ô trên cùng: Lịch hẹn, Khách đến, Phiếu thu, Doanh thu, Hồ sơ điều trị của cả khoảng.",
     "Bảng dưới chia theo ngày: Tele, Dịch vụ, Hẹn, Đến, Thu, Doanh thu. Cuối có bảng \"Khách hẹn theo ngày hẹn\"."
    ],
    "luu": [
     "Phần này không có mã KH, tên, SĐT. Chỉ tài khoản Chủ có mục Số tổng."
    ]
   },
   {
    "id": "bao-cao",
    "tieu": "9b. Báo cáo tháng theo KPI",
    "buoc": [
     "Mở mục \"Báo cáo\". Mặc định hiện tháng hiện tại, muốn xem tháng khác thì chọn ở ô \"Tháng\".",
     "Hàng ô trên cùng: Doanh thu, Chi phí QC, CP / doanh thu, SĐT, Giá / SĐT, Khách đến, kèm % so mục tiêu.",
     "Bảng \"KPI tháng - trừ dần\": Mục tiêu, Đã đạt, Còn lại, Cần mỗi ngày còn lại, KPI luỹ kế hôm nay và % so luỹ kế. Ô xanh là đúng tiến độ, vàng là sát, đỏ là chậm.",
     "Mục \"Theo dịch vụ\": chi phí, SĐT trực page, giá SĐT thực tế so kế hoạch, đối chiếu SĐT page với SĐT tele nhận, khách đến, doanh thu.",
     "Mục \"Từng telesale\": SĐT nhận, chi phí phân bổ, khách đến, chuyển đổi, doanh thu, % KPI luỹ kế và 3 cột đánh giá màu (doanh thu, chuyển đổi, chi phí)."
    ],
    "luu": [
     "Chi phí QC = tiền Meta x hệ số tiền báo cáo (mặc định 1,25). SĐT lấy thẳng từ CRM, khách đến và doanh thu lấy từ phiếu thu trong app.",
     "TK quảng cáo chưa gán nhóm Trĩ / Cô bé thì chi phí nằm ở dòng \"Chưa gán nhóm\": Chủ gán ở Cài đặt, mục Meta.",
     "Chủ và Quản lý có thêm nút \"Theo ngày\" để xem khoảng ngày tuỳ chọn. Chỉ Chủ có nút \"Sửa KPI tháng\"."
    ]
   },
   {
    "id": "cham-ghi-am",
    "tieu": "10. Chấm ghi âm",
    "buoc": [
     "Mở mục \"Chấm ghi âm\". Mỗi dòng là 1 bản ghi âm: ngày giờ, tên theo ghi chú (hoặc mã KH), loại Tele / Tư vấn, điểm và số lỗi.",
     "Bấm 1 dòng để xem tóm tắt, nhu cầu khách, kết quả, bác sĩ được nhắc, danh sách lỗi (lỗi nặng tô đỏ, có thời điểm và trích lời), điểm tốt, gợi ý.",
     "Lọc: tích \"Chỉ bản có lỗi\", chọn \"Mọi loại\" / Tele / Tư vấn, chọn bác sĩ, hoặc gõ vào ô \"Tìm trong tóm tắt, ghi chú, bác sĩ...\".",
     "Bản chấm lỗi hoặc muốn chấm lại theo quy định mới thì mở dòng đó, bấm \"Chấm lại\".",
     "Nếu hiện nút \"Dò bác sĩ cho ... bản cũ\", bấm để app tìm tên bác sĩ trong các bản cũ, vài phút sau tải lại tab."
    ],
    "luu": [
     "Ghi âm gửi vào nhóm được tự chấm khi đã bật ở Cài đặt, phần \"Chấm ghi âm (Gemini)\". Quy định chấm Tele và Tư vấn cũng sửa ở đó.",
     "Tên ghi âm lấy theo ghi chú gửi kèm, chưa có ghi chú mới dùng mã KH."
    ]
   },
   {
    "id": "thu-chi",
    "tieu": "11. Thu chi: xem lịch sử nhóm Thu Chi Cổ Đông",
    "buoc": [
     "Mở mục \"Thu chi\". Màn hình giống khung chat Telegram, mở ra là tin mới nhất.",
     "Cuộn lên trên (hoặc bấm \"Tải thêm 20 tin cũ hơn\") để xem tin cũ. Chọn ngày ở ô \"Tới ngày:\" để nhảy tới ngày đó, bấm \"Tin mới nhất\" để quay lại.",
     "Gõ vào ô lọc để tìm theo chữ, người gửi hoặc số tiền trong các tin đang hiện.",
     "Nạp lịch sử cũ: trên Telegram Desktop, Export chat history, tick Photos, định dạng HTML. Chọn cả thư mục xuất ở ô \"Chọn thư mục xuất (có ảnh)\", hoặc chỉ file messages.html ở ô thứ hai (chỉ có chữ)."
    ],
    "luu": [
     "Đây chỉ là bản lưu để tra, thu chi vẫn làm trên Telegram. Chỉ Chủ và Quản lý xem được. Chỉ Chủ có phần nạp lịch sử cũ."
    ]
   },
   {
    "id": "de-xuat-duyet",
    "tieu": "12. Đề xuất: duyệt, chi và gửi bill",
    "buoc": [
     "Mở mục \"Đề xuất\", tab \"Chờ duyệt / chờ chi\". Số trong ngoặc là số phiếu đang chờ. Dòng đầu ghi tổng tiền đã duyệt chờ chi.",
     "Mỗi phiếu ghi số phiếu, số tiền, loại (Đề xuất, Chi quỹ lễ tân, Xin bù quỹ lễ tân, thưởng phạt, nghỉ phép...), bộ phận, người gửi. Bấm các nút 📎 để xem đính kèm, ảnh hàng, hoá đơn, VAT.",
     "Duyệt nhưng chưa chi: bấm \"Duyệt\" (phiếu kho nhập hàng ghi \"Duyệt (kho nhập hàng)\"). Phiếu không phải thu chi sẽ hỏi ghi chú, bỏ trống cũng được.",
     "Duyệt và chi ngay: bấm \"Duyệt + chi luôn\", chọn ảnh bill, ghi chú nếu cần (chuyển khoản / tiền mặt), bấm \"Duyệt + xác nhận đã chi\".",
     "Phiếu đã duyệt, khi chi xong: bấm \"Đã chi, gửi bill\", chọn ảnh bill, bấm \"Xác nhận đã chi\". Phiếu kho đang chờ hàng có nút \"Chi luôn (chưa có hoá đơn)\".",
     "Không đồng ý: bấm \"Từ chối\" và ghi lý do.",
     "Xem phiếu cũ ở tab \"Đã xử lý\" (45 ngày gần nhất)."
    ],
    "luu": [
     "Duyệt, từ chối hay chi xong, bot nhắn riêng lại cho nhân sự gửi (nếu link của họ đã gắn Telegram).",
     "Ảnh bill là bắt buộc khi xác nhận đã chi."
    ]
   },
   {
    "id": "de-xuat-quy",
    "tieu": "13. Đề xuất: quỹ lễ tân và nhận báo qua Telegram",
    "buoc": [
     "Tab \"Quỹ lễ tân\": xem số dư quỹ chi nhanh, số đã chi chưa bù. Sửa \"Định mức quỹ (đ)\" và \"Nhắc khi dưới (đ)\" rồi bấm \"Lưu mức quỹ\".",
     "Khoản quỹ lễ tân ghi sai thì bấm \"Huỷ khoản ghi sai\" và ghi lý do.",
     "Tab \"Telegram nhận báo\": bấm \"Lấy mã gắn Telegram\", mở bot, bấm \"Mở phiếu\", chọn \"Quản lý (nhận báo đề xuất)\", nhập mã (dùng trong 15 phút).",
     "Không muốn nhận nữa thì bấm \"Bỏ gắn\"."
    ],
    "luu": [
     "Chưa gắn ai thì báo đề xuất gửi về Telegram riêng của Chủ.",
     "Link gửi đề xuất cho Kho và HCNS tạo ở mục Bàn giao (loại Kho / Phòng HCNS)."
    ]
   },
   {
    "id": "ban-giao-link",
    "tieu": "14. Bàn giao: tạo link form cho nhân viên",
    "buoc": [
     "Mở mục \"Bàn giao\". Lần đầu bấm \"Bật khoá bàn giao\".",
     "Ở thẻ \"Link bàn giao cho nhân viên\", mở \"Tạo link riêng cho từng người (khuyên dùng)\".",
     "Chọn \"Loại\": Tele bàn giao khách, Lễ tân tiếp nhận khách, Tư vấn bàn giao dịch vụ, Điều dưỡng, Kho (chỉ gửi đề xuất), Phòng HCNS (chỉ gửi đề xuất).",
     "Ô \"Danh sách tên\" điền sẵn người đang làm, sửa lại cho đúng, mỗi dòng 1 người. Bấm \"Tạo link riêng\".",
     "Bấm \"Chép tất cả link riêng\" (hoặc \"Chép tất cả link ...\" của từng bộ phận, hoặc \"Chép link\" từng người) rồi gửi RIÊNG từng dòng cho đúng người.",
     "Muốn kiểm tra form của ai: ở dòng link người đó bấm \"Soát form\". Form mở ở chế độ chỉ xem (kể cả link đã gắn Telegram), không gửi hay sửa được gì.",
     "Muốn 1 link chung cho cả nhóm (người gửi tự gõ tên) thì mở \"Tạo 1 link dùng chung\", điền \"Tên link (ai dùng)\", chọn Loại, bấm \"Tạo link\".",
     "Người nghỉ việc hoặc lộ link: bấm \"Thu hồi\" ở link đó. Lộ nhiều thì mở \"Đổi khoá\" và bấm \"Đổi khoá ngay\", sau đó phải gửi lại link mới cho tất cả.",
     "Chọn nhóm Telegram ở 3 ô trên cùng để bot báo khi tele gửi phiếu, khi lễ tân tiếp nhận xong, và nhóm BMCM. Chọn \"-- Không báo --\" để tắt."
    ],
    "luu": [
     "Link riêng có tên điền sẵn và khoá lại, không ai gõ sai tên hay gửi hộ người khác.",
     "Nhân viên chỉ thấy danh sách trong ngày làm việc (từ 19h sang hôm sau), không thấy hồ sơ cũ. Tin bot báo nhóm không có SĐT.",
     "Không dán link riêng vào nhóm chung."
    ]
   },
   {
    "id": "ban-giao-tg",
    "tieu": "15. Bàn giao: mở form qua Telegram",
    "buoc": [
     "Bật lần đầu ở thẻ \"Mở form qua Telegram\", phần \"Cài đặt bot Mini App (chỉ chủ)\": dán mã bot rồi bấm \"Bật bằng bot này\", hoặc bấm \"Dùng bot hiện tại của app\".",
     "Gửi nhân viên link bot. Họ bấm Start, bấm \"Mở phiếu\", ghi tên và chọn bộ phận.",
     "Yêu cầu hiện ở thẻ này. App chọn sẵn link trùng tên (hoặc \"+ Tạo link mới cho ...\"), kiểm tra rồi bấm \"Duyệt\". Sai người thì bấm \"Từ chối\".",
     "Cần gỡ Telegram khỏi 1 link thì bấm \"Gỡ Telegram\" ở link đó, người đó phải xin duyệt lại."
    ],
    "luu": [
     "Link đã gắn Telegram thì chép ra ngoài cũng không mở được."
    ]
   },
   {
    "id": "ban-giao-ngay",
    "tieu": "16. Bàn giao: theo dõi trong ngày, chờ thu, hoàn tiền",
    "buoc": [
     "Thẻ \"Bàn giao ngày ...\": chọn \"Ngày làm việc\" để xem từng khách đi qua tele, lễ tân, tư vấn (vòng 1, vòng 2), điều dưỡng.",
     "Thẻ \"Chờ thu\": khách đã ghi tiền nhưng chưa có bill hoặc còn nợ, có ngày hẹn thu, ghi \"(ĐÃ ĐẾN HẠN)\" khi tới hạn. Tư vấn tự bấm Xác nhận đã thu trên link của mình.",
     "Thẻ \"Hoàn tiền\": phiếu lễ tân lên chưa hoàn. Khi đã trả tiền khách, bấm \"Đã hoàn tiền (gửi bill)\", điền \"Số tiền đã trả lại khách\", chọn \"Hình thức\", chọn \"Ảnh bill trả tiền / phiếu chi (bắt buộc)\", bấm \"Xác nhận đã hoàn\".",
     "Thẻ \"Hồ sơ chưa hoàn thiện vì thiếu phiếu\": khách lễ tân chưa đóng được vì thiếu phiếu khách ký."
    ],
    "luu": [
     "Ảnh, ghi âm gửi kèm bàn giao xem ở Tra cứu theo mã khách. 21h mỗi ngày bot báo nếu còn khách tele chưa có phần tư vấn."
    ]
   },
   {
    "id": "ban-giao-mau",
    "tieu": "17. Bàn giao: mẫu form, dịch vụ, phiếu khách ký, CSKH",
    "buoc": [
     "Thẻ \"Mẫu form\": sửa ô của form tele, lễ tân, tư vấn, mỗi dòng 1 ô, dấu * đầu dòng là ô bắt buộc. Bấm \"Lưu mẫu\".",
     "Thẻ \"Danh mục dịch vụ\": mỗi dòng 1 nhóm, dạng \"Tên nhóm: dịch vụ 1, dịch vụ 2\". Bấm \"Lưu danh mục dịch vụ\".",
     "Thẻ \"Phiếu khách ký\": bấm \"+ Thêm phiếu\", ghi tên phiếu (vd Phiếu cam kết thủ thuật), chọn bộ phận chụp, bấm \"Lưu danh mục phiếu\".",
     "Thẻ \"SĐT cho nút Gọi/Zalo của CSKH\": bấm \"Bổ sung SĐT gọi cho khách cũ\" để CSKH gọi được khách cũ mà không thấy số.",
     "Thẻ \"Khách cũ cho CSKH tra cứu\": bấm \"Đồng bộ khách cũ cho CSKH\". Thẻ \"Nạp hồ sơ CSKH cũ từ Google Sheet\": tải bảng về dạng .xlsx, chọn file, bấm \"Nạp vào cho CSKH\"."
    ],
    "luu": [
     "CSKH chỉ nhận mã, tên, ngày đến, tên dịch vụ. Không có tiền, chẩn đoán. SĐT chỉ nằm trong nút Gọi/Zalo.",
     "Đồng bộ và nạp hồ sơ cho CSKH chỉ Chủ làm được."
    ]
   },
   {
    "id": "tao-tai-khoan",
    "tieu": "18. Tài khoản: tạo tài khoản cho nhân sự",
    "buoc": [
     "Mở mục \"Tài khoản\", phần \"Thêm nhân sự\".",
     "Điền \"Tên đăng nhập\" (chữ thường không dấu, số, dấu chấm, vd letan.quay1), chọn \"Vai trò\", điền \"Tên hiển thị\".",
     "Vai trò: quanly (quản lý), cskh, letan (lễ tân), ketoan (kế toán), bacsi (bác sĩ), kho, hcns. Đọc dòng giải thích dưới ô để biết mỗi vai trò thấy gì.",
     "Bấm \"Tạo tài khoản\". App hiện tên đăng nhập và mật khẩu tạm, chỉ hiện 1 lần: chép và gửi riêng cho người đó.",
     "Người đó đăng nhập lần đầu phải đổi mật khẩu.",
     "Vai trò quanly, cskh, ketoan, hcns: lần đầu vào trên mỗi máy, người đó cần mã đăng nhập (xem mục 19)."
    ],
    "luu": [
     "Tạo Quản lý thì app hỏi xác nhận: Quản lý đọc được TOÀN BỘ hồ sơ khách giống Chủ.",
     "Tele không cần tài khoản, tele dùng link bàn giao. Nhân viên phòng mổ dùng link phiếu kho ở Kho > Mẫu phiếu.",
     "Tạo cskh, ketoan cần bật khoá bàn giao trước (mục Bàn giao)."
    ]
   },
   {
    "id": "quan-tai-khoan",
    "tieu": "19. Tài khoản: cấp mã máy mới, cấp lại mật khẩu, khoá",
    "buoc": [
     "Nhân viên báo đổi máy hoặc máy mới: tìm tên họ trong \"Danh sách\", bấm \"Cấp mã đăng nhập\". Gửi mã 8 số cho họ, họ nhập sau mật khẩu. Mã dùng 1 lần, hết hạn sau 30 phút.",
     "Dưới mỗi người có \"Máy đã duyệt\". Mất máy hoặc máy lạ thì bấm \"Xoá máy\", người đó bị đăng xuất ngay.",
     "Quên mật khẩu: bấm \"Cấp lại mật khẩu\". App hỏi có xoá luôn máy đã duyệt (hoặc OTP với bác sĩ) không, chọn có khi họ mất máy. Gửi mật khẩu tạm mới cho họ.",
     "Nghỉ việc: bấm \"Khoá tài khoản\", người đó bị đăng xuất ngay. Bấm \"Mở lại\" để cho dùng lại.",
     "Người bị khoá tạm do sai mật khẩu nhiều lần có nút \"Gỡ khoá sai MK\".",
     "Cuối trang có \"Link xem hồ sơ đang mở\": xem ai tạo, gửi cho ai, đã mở mấy lần; bấm \"Thu hồi\" khi cần."
    ],
    "luu": [
     "Dòng dưới tên ghi \"chưa đổi MK tạm\", \"có OTP\", \"ĐÃ KHOÁ\" để biết tình trạng từng tài khoản.",
     "Mỗi lần ai dùng mã Chủ cấp để mở máy mới, bot báo Chủ."
    ]
   },
   {
    "id": "kho",
    "tieu": "20. Kho, Nhà cung cấp, Bảo hành (tóm tắt)",
    "buoc": [
     "Mục \"Kho\" có các tab: Tồn kho, Kho mini lễ tân, Phiếu đề xuất, Cần xử lý, Tin nhóm kho, Nhập kho (hoá đơn), Phiếu tay, Kiểm kê, Bảng công, Mẫu phiếu, Danh mục, Cảnh báo hết hàng.",
     "Tab \"Mẫu phiếu\": tạo mẫu phiếu xuất kho hoặc phiếu công dịch vụ, rồi ở thẻ \"Link phiếu cho nhân viên\" bấm \"Tạo link\". Mỗi link có \"Chép link điền\" (gửi nhóm nhân viên) và \"Chép link duyệt\" (chỉ gửi riêng trưởng bộ phận).",
     "Tab \"Bảng công\": đếm số ca mỗi người theo vai từ phiếu công đã duyệt.",
     "Mục \"Nhà cung cấp\" và \"Bảo hành\" là danh bạ nhà cung cấp và sổ bảo hành thiết bị."
    ],
    "luu": [
     "Cách dùng chi tiết xem Hướng dẫn tài khoản Kho.",
     "Ảnh hoá đơn, bill nhập kho chỉ Chủ và Quản lý mở xem được."
    ]
   },
   {
    "id": "nhan-su",
    "tieu": "21. Nhân sự và Hành chính (tóm tắt)",
    "buoc": [
     "Mục \"Nhân sự\": Danh sách nhân sự, Hạn giấy tờ, Nghỉ phép, Nghỉ việc, Tuyển dụng, Bảo hiểm, Chấm công, Bảng lương, Khen thưởng - Kỷ luật, Cài đặt bot.",
     "Mục \"Hành chính\": Việc cần làm, Công văn, Tài sản thiết bị, Giấy phép, Hợp đồng chi phí, Mượn dấu hồ sơ."
    ],
    "luu": [
     "Cách dùng chi tiết xem Hướng dẫn HCNS.",
     "Tab \"Cài đặt bot\" trong Nhân sự chỉ Chủ có."
    ]
   },
   {
    "id": "nhac-viec",
    "tieu": "22. Nhắc việc",
    "buoc": [
     "Mở mục \"Nhắc việc\". Chọn kỳ: Tuần này, Tuần trước, Tháng này, Tháng trước, hoặc chọn từ ngày, đến ngày rồi bấm \"Xem\".",
     "Xem số lần \"Bị nhắc\" và \"Lỗi\", biểu đồ 8 tuần gần nhất.",
     "Bấm \"Theo người\", \"Theo bộ phận\", \"Theo loại lỗi\" hoặc \"Chi tiết từng lần\" để xem bảng.",
     "Lần nhắc nhầm: ở \"Chi tiết từng lần\", bấm \"Miễn\" và ghi lý do. Bấm \"Bỏ miễn\" nếu miễn nhầm.",
     "Thẻ \"Quy tắc nhắc và nhóm chung\" (chỉ Chủ): chọn nhóm nhận tổng hợp, nhắc tới lần thứ mấy thì báo riêng quản lý, tới lần thứ mấy thì tính LỖI. Bấm \"Lưu\". Có nút gửi thử tổng hợp tuần trước, tháng trước."
    ],
    "luu": [
     "Thứ 2 lúc 8h bot gửi tổng hợp tuần, ngày 1 gửi tổng hợp tháng."
    ]
   },
   {
    "id": "canh-bao",
    "tieu": "23. Cảnh báo và Nhật ký",
    "buoc": [
     "Mục \"Cảnh báo\": bot nhắn riêng Chủ khi nhân sự có dấu hiệu lạ. Bảng trên cùng đếm số lần mỗi loại trong 30 ngày.",
     "Chỉnh ngưỡng: số lần mở hồ sơ, ảnh trong 1 giờ; số lần bị chặn quyền trong 1 giờ; giờ đêm bắt đầu, kết thúc; tích \"Báo khi đăng nhập từ địa chỉ mạng chưa từng dùng\". Bấm \"Lưu ngưỡng\".",
     "Phần \"Lịch sử cảnh báo\" ghi lúc nào, loại gì, ai.",
     "Mục \"Nhật ký\": 500 sự kiện gần nhất (đăng nhập, gửi phiếu, đổi mật khẩu...), kèm tài khoản và địa chỉ mạng."
    ],
    "luu": [
     "Tin cảnh báo không chứa tên hay SĐT khách."
    ]
   },
   {
    "id": "cai-dat",
    "tieu": "24. Cài đặt",
    "buoc": [
     "Đổi mật khẩu: gõ \"Mật khẩu hiện tại\", \"Mật khẩu mới\" (ít nhất 12 ký tự), nhập lại, bấm \"Lưu mật khẩu mới\".",
     "Đăng nhập bằng Face ID / vân tay: bấm \"Thêm máy này\" trên từng máy hay dùng. Máy cũ không dùng nữa thì bấm \"Xoá\".",
     "Sao lưu dữ liệu: xem bản sao lưu mới nhất. Chưa kết nối thì bấm \"Kết nối Google Drive\" và làm theo 3 bước hiện ra (trang báo lỗi kết nối là bình thường, chép địa chỉ trang đó dán vào ô rồi bấm \"Xong\").",
     "Chấm ghi âm (Gemini): dán key, chọn Model, viết \"Quy định chấm TELE\" và \"Quy định chấm TƯ VẤN\" (mỗi dòng 1 quy định), tích \"Bật tự chấm ghi âm mới\", bấm \"Lưu\".",
     "Máy chủ bot riêng (tệp lớn): chỉ điền khi được hướng dẫn kỹ thuật, không tự sửa."
    ],
    "luu": [
     "Sửa quy định chấm chỉ áp cho các bản chấm sau.",
     "Bản sao lưu đã được khoá, Google Drive giữ cũng không đọc được."
    ]
   },
   {
    "id": "ma-khoi-phuc",
    "tieu": "25. Mã khôi phục và khi quên mật khẩu Chủ",
    "buoc": [
     "Khi cài app lần đầu, app hiện \"Mã khôi phục (chỉ hiện 1 lần)\". Chép tay ra giấy, cất két, không chụp ảnh gửi lên mạng.",
     "Quên mật khẩu Chủ: ở màn đăng nhập bấm \"Chủ quên mật khẩu (dùng mã khôi phục)\".",
     "Gõ \"Mã khôi phục\", \"Mật khẩu mới\" (ít nhất 12 ký tự), \"Nhập lại\", bấm \"Đặt lại mật khẩu chủ\". Sau đó đăng nhập bằng mật khẩu mới và OTP / Face ID như cũ.",
     "Muốn thử mã còn đúng không mà không đổi gì: gõ mã rồi bấm \"Chỉ kiểm tra mã, không đổi gì\"."
    ],
    "luu": [
     "Mã khôi phục giấy là cách DUY NHẤT mở lại dữ liệu khi quên mật khẩu Chủ. Mất cả hai thì không ai mở được hồ sơ khách.",
     "Mất điện thoại có OTP của Chủ: báo người phụ trách kỹ thuật để gỡ trên máy chủ."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "26. Việc hằng ngày",
    "buoc": [
     "Mở \"Đề xuất\" xử lý phiếu chờ duyệt, chờ chi, nhớ gửi bill khi đã chi.",
     "Mở \"Chờ ghép\" ghép các tin ảnh chưa nhận ra khách.",
     "Xem \"Số tổng\" và \"Chấm ghi âm\" (tích \"Chỉ bản có lỗi\") để nắm tình hình.",
     "Ở \"Bàn giao\", xem \"Chờ thu\", \"Hoàn tiền\" và duyệt người xin mở form qua Telegram.",
     "Nhân sự mới hoặc nghỉ việc: tạo hoặc khoá tài khoản ở \"Tài khoản\", tạo hoặc thu hồi link ở \"Bàn giao\".",
     "Thỉnh thoảng xem \"Cảnh báo\" và \"Sao lưu dữ liệu\" ở Cài đặt."
    ]
   }
  ]
 },
 "quanly": {
  "tieu": "Hướng dẫn dùng tài khoản Quản lý",
  "mo_dau": [
   "Tài khoản Quản lý dùng để tra cứu và xem hồ sơ mọi khách (đọc được cả SĐT, ảnh, ghi âm), xem chấm ghi âm, xem lịch sử nhóm Thu chi, duyệt và chi đề xuất, quản lý link bàn giao, theo dõi kho, nhân sự, hành chính và nhắc việc.",
   "Quản lý KHÔNG ghép tin chờ, KHÔNG nạp dữ liệu, KHÔNG xem Số tổng, KHÔNG tạo tài khoản và không vào Cài đặt app. Những việc này chỉ Chủ làm.",
   "Ví dụ trong hướng dẫn dùng dữ liệu giả (mã KH10001...)."
  ],
  "muc": [
   {
    "id": "dang-nhap",
    "tieu": "1. Đăng nhập lần đầu",
    "buoc": [
     "Mở link app quản lý, gõ \"Tên đăng nhập\" và \"Mật khẩu\", bấm \"Đăng nhập\".",
     "Lần đầu app bắt đổi mật khẩu: gõ \"Mật khẩu tạm\", \"Mật khẩu mới\" (ít nhất 12 ký tự), nhập lại rồi bấm \"Lưu mật khẩu mới\".",
     "Máy chưa được duyệt sẽ hiện ô \"Mã đăng nhập do chủ cấp (8 số)\". Xin Chủ bấm \"Cấp mã đăng nhập\" cho bạn, gõ mã vào ô đó rồi bấm \"Đăng nhập\".",
     "Mỗi máy chỉ cần nhập mã 1 lần. Lần sau trên máy đó chỉ cần tên và mật khẩu."
    ],
    "luu": [
     "Mã đăng nhập dùng 1 lần, hết hạn sau 30 phút. Mỗi lần mở máy mới, Chủ đều được báo.",
     "Sai mật khẩu hoặc mã 5 lần liền thì tài khoản bị khoá 15 phút.",
     "Quên mật khẩu hoặc mất máy thì báo Chủ cấp lại mật khẩu tạm và xoá máy cũ."
    ]
   },
   {
    "id": "mo-khoa",
    "tieu": "2. Mở khoá dữ liệu",
    "buoc": [
     "Khi tải lại trang, hoặc rời máy quá 15 phút, app hiện màn \"Mở khoá dữ liệu\".",
     "Gõ lại \"Mật khẩu\" rồi bấm \"Mở khoá\"."
    ],
    "luu": [
     "Quản lý đọc được toàn bộ hồ sơ khách như Chủ. Không đưa mật khẩu cho người khác, không để máy mở khi rời chỗ."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "3. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng có các mục: Tra cứu, Chấm ghi âm, Thu chi, Đề xuất, Bàn giao, Kho, Nhà cung cấp, Bảo hành, Nhân sự, Hành chính, Nhắc việc, Mật khẩu.",
     "Trên điện thoại, bấm nút \"Tất cả\" để mở đủ các mục.",
     "Bấm \"Thoát\" ở góc trên khi dùng xong."
    ]
   },
   {
    "id": "tra-cuu",
    "tieu": "4. Tra cứu khách",
    "buoc": [
     "Mở mục \"Tra cứu\". Chưa gõ gì thì app hiện \"Khách theo ngày đến gần đây\", bấm 1 dòng để mở hồ sơ khách đó.",
     "Gõ mã KH (vd KH10001), SĐT hoặc họ tên vào ô \"Mã KH, SĐT hoặc họ tên\", app tự tìm. Tên không dấu hoặc một phần tên cũng tìm được.",
     "Mỗi khách hiện SĐT, năm sinh, tổng đã thu, bảng \"Doanh thu kế toán\" và toàn bộ lịch sử.",
     "Bấm \"Xem ... ảnh, ghi âm, video\" để mở tệp. Ghi âm đã chấm hiện luôn kết quả chấm."
    ],
    "luu": [
     "Quản lý không thấy và không ghép được các tin chờ ghép. Thấy hồ sơ thiếu ảnh thì báo Chủ.",
     "Mỗi lần tra cứu đều được ghi nhật ký."
    ]
   },
   {
    "id": "bao-cao",
    "tieu": "4b. Báo cáo tháng theo KPI",
    "buoc": [
     "Mở mục \"Báo cáo\". Mặc định hiện tháng hiện tại, muốn xem tháng khác thì chọn ở ô \"Tháng\".",
     "Hàng ô trên cùng: Doanh thu, Chi phí QC, CP / doanh thu, SĐT, Giá / SĐT, Khách đến, kèm % so mục tiêu.",
     "Bảng \"KPI tháng - trừ dần\": Mục tiêu, Đã đạt, Còn lại, Cần mỗi ngày còn lại, KPI luỹ kế hôm nay và % so luỹ kế. Ô xanh là đúng tiến độ, vàng là sát, đỏ là chậm.",
     "Mục \"Theo dịch vụ\": chi phí, SĐT trực page, giá SĐT thực tế so kế hoạch, đối chiếu SĐT page với SĐT tele nhận, khách đến, doanh thu.",
     "Mục \"Từng telesale\": SĐT nhận, chi phí phân bổ, khách đến, chuyển đổi, doanh thu, % KPI luỹ kế và 3 cột đánh giá màu (doanh thu, chuyển đổi, chi phí)."
    ],
    "luu": [
     "Chi phí QC = tiền Meta x hệ số tiền báo cáo (mặc định 1,25). SĐT lấy thẳng từ CRM, khách đến và doanh thu lấy từ phiếu thu trong app.",
     "TK quảng cáo chưa gán nhóm Trĩ / Cô bé thì chi phí nằm ở dòng \"Chưa gán nhóm\": Chủ gán ở Cài đặt, mục Meta.",
     "Chủ và Quản lý có thêm nút \"Theo ngày\" để xem khoảng ngày tuỳ chọn. Chỉ Chủ có nút \"Sửa KPI tháng\"."
    ]
   },
   {
    "id": "link-xem",
    "tieu": "5. Gửi hồ sơ cho người khác bằng link chỉ xem",
    "buoc": [
     "Trong hồ sơ 1 khách, bấm \"Tạo link xem (chỉ đọc)\".",
     "Điền \"Gửi cho ai\", chọn \"Link dùng được trong\" (1 giờ đến 7 ngày). Tích \"Kèm SĐT khách\" nếu người nhận cần SĐT.",
     "Bấm \"Tạo link\", rồi \"Sao chép link\" và gửi riêng cho người đó. Gửi nhầm thì bấm ngay \"Thu hồi link\"."
    ],
    "luu": [
     "Tên người nhận in chìm trên trang xem. Ai có link đều mở được tới khi hết hạn.",
     "Danh sách mọi link đang mở chỉ Chủ xem được; cần thu hồi link cũ thì báo Chủ."
    ]
   },
   {
    "id": "cham-ghi-am",
    "tieu": "6. Xem chấm ghi âm",
    "buoc": [
     "Mở mục \"Chấm ghi âm\". Mỗi dòng là 1 bản ghi âm: ngày giờ, tên, loại Tele / Tư vấn, điểm, số lỗi.",
     "Bấm 1 dòng để xem tóm tắt, nhu cầu khách, kết quả, bác sĩ được nhắc, lỗi (lỗi nặng tô đỏ), điểm tốt, gợi ý.",
     "Lọc bằng \"Chỉ bản có lỗi\", chọn loại, chọn bác sĩ hoặc gõ vào ô tìm."
    ],
    "luu": [
     "Quản lý chỉ xem. Chấm lại, sửa quy định chấm là việc của Chủ."
    ]
   },
   {
    "id": "thu-chi",
    "tieu": "7. Thu chi: xem lịch sử nhóm Thu Chi Cổ Đông",
    "buoc": [
     "Mở mục \"Thu chi\", màn hình giống khung chat Telegram, mở ra là tin mới nhất.",
     "Cuộn lên hoặc bấm \"Tải thêm 20 tin cũ hơn\" để xem tin cũ. Chọn ngày ở ô \"Tới ngày:\" để nhảy tới ngày đó.",
     "Gõ vào ô lọc để tìm theo chữ, người gửi, số tiền."
    ],
    "luu": [
     "Chỉ để tra, thu chi vẫn làm trên Telegram. Nạp lịch sử cũ chỉ Chủ làm được."
    ]
   },
   {
    "id": "de-xuat",
    "tieu": "8. Đề xuất: duyệt, chi và gửi bill",
    "buoc": [
     "Mở mục \"Đề xuất\", tab \"Chờ duyệt / chờ chi\". Số trong ngoặc là số phiếu đang chờ.",
     "Bấm các nút 📎 để xem đính kèm, ảnh hàng, hoá đơn, VAT.",
     "Duyệt chưa chi: bấm \"Duyệt\". Duyệt và chi ngay: bấm \"Duyệt + chi luôn\", chọn ảnh bill, ghi chú, bấm \"Duyệt + xác nhận đã chi\".",
     "Phiếu đã duyệt, khi chi xong: bấm \"Đã chi, gửi bill\", chọn ảnh bill, bấm \"Xác nhận đã chi\".",
     "Không đồng ý: bấm \"Từ chối\" và ghi lý do.",
     "Tab \"Đã xử lý\": xem phiếu 45 ngày gần nhất. Tab \"Quỹ lễ tân\": xem số dư, sửa định mức, bấm \"Lưu mức quỹ\".",
     "Tab \"Telegram nhận báo\": bấm \"Lấy mã gắn Telegram\", mở bot, bấm \"Mở phiếu\", chọn \"Quản lý (nhận báo đề xuất)\", nhập mã. Từ đó có đề xuất mới bot nhắn riêng cho bạn."
    ],
    "luu": [
     "Duyệt, từ chối hay chi xong, bot nhắn lại cho nhân sự gửi (nếu link của họ đã gắn Telegram).",
     "Ảnh bill bắt buộc khi xác nhận đã chi."
    ]
   },
   {
    "id": "ban-giao-link",
    "tieu": "9. Bàn giao: tạo link form cho nhân viên",
    "buoc": [
     "Mở mục \"Bàn giao\", thẻ \"Link bàn giao cho nhân viên\", mở \"Tạo link riêng cho từng người (khuyên dùng)\".",
     "Chọn \"Loại\" (Tele, Lễ tân, Tư vấn, Điều dưỡng, Kho, Phòng HCNS), sửa ô \"Danh sách tên\" mỗi dòng 1 người, bấm \"Tạo link riêng\".",
     "Bấm \"Chép link\" từng người hoặc \"Chép tất cả link riêng\", gửi RIÊNG từng dòng cho đúng người.",
     "Người nghỉ hoặc lộ link: bấm \"Thu hồi\". Lộ nhiều thì \"Đổi khoá ngay\" rồi gửi lại link mới cho mọi người.",
     "Thẻ \"Mở form qua Telegram\": người xin mở form hiện ở đây, kiểm tra link app chọn sẵn rồi bấm \"Duyệt\" hoặc \"Từ chối\"."
    ],
    "luu": [
     "Bật bot Mini App lần đầu chỉ Chủ làm được.",
     "Không dán link riêng vào nhóm chung."
    ]
   },
   {
    "id": "ban-giao-ngay",
    "tieu": "10. Bàn giao: theo dõi trong ngày, chờ thu, hoàn tiền",
    "buoc": [
     "Chọn \"Ngày làm việc\" để xem từng khách đi qua tele, lễ tân, tư vấn, điều dưỡng.",
     "Thẻ \"Chờ thu\": khách chưa có bill hoặc còn nợ, kèm ngày hẹn thu.",
     "Thẻ \"Hoàn tiền\": khi đã trả tiền khách, bấm \"Đã hoàn tiền (gửi bill)\", điền số tiền, hình thức, chọn ảnh bill, bấm \"Xác nhận đã hoàn\".",
     "Quản lý cũng sửa được \"Mẫu form\", \"Danh mục dịch vụ\", \"Phiếu khách ký\" và chọn nhóm Telegram nhận báo."
    ],
    "luu": [
     "Đồng bộ khách cũ và nạp hồ sơ CSKH từ Google Sheet chỉ Chủ làm được."
    ]
   },
   {
    "id": "kho",
    "tieu": "11. Kho, Nhà cung cấp, Bảo hành (tóm tắt)",
    "buoc": [
     "Mục \"Kho\" có các tab giống Chủ: Tồn kho, Kho mini lễ tân, Phiếu đề xuất, Cần xử lý, Tin nhóm kho, Nhập kho (hoá đơn), Phiếu tay, Kiểm kê, Bảng công, Mẫu phiếu, Danh mục, Cảnh báo hết hàng.",
     "Tab \"Mẫu phiếu\" có thẻ tạo link phiếu cho nhân viên: \"Chép link điền\" gửi nhóm nhân viên, \"Chép link duyệt\" chỉ gửi riêng trưởng bộ phận."
    ],
    "luu": [
     "Cách dùng chi tiết xem Hướng dẫn tài khoản Kho.",
     "Quản lý mở xem được ảnh hoá đơn, bill nhập kho."
    ]
   },
   {
    "id": "nhan-su",
    "tieu": "12. Nhân sự và Hành chính (chỉ xem)",
    "buoc": [
     "Mục \"Nhân sự\": xem danh sách nhân sự, hạn giấy tờ, nghỉ phép, nghỉ việc, tuyển dụng, bảo hiểm, chấm công, khen thưởng - kỷ luật.",
     "Mục \"Hành chính\": xem việc cần làm, công văn, tài sản, giấy phép, hợp đồng, mượn dấu hồ sơ."
    ],
    "luu": [
     "Quản lý chỉ xem, không sửa hồ sơ nhân sự và không thấy Bảng lương. Việc sửa do HCNS và Chủ làm. Chi tiết xem Hướng dẫn HCNS."
    ]
   },
   {
    "id": "nhac-viec",
    "tieu": "13. Nhắc việc",
    "buoc": [
     "Mở mục \"Nhắc việc\", chọn kỳ (Tuần này, Tuần trước, Tháng này, Tháng trước) hoặc chọn ngày rồi bấm \"Xem\".",
     "Xem \"Theo người\", \"Theo bộ phận\", \"Theo loại lỗi\" hoặc \"Chi tiết từng lần\".",
     "Lần nhắc nhầm: ở \"Chi tiết từng lần\", bấm \"Miễn\" và ghi lý do."
    ],
    "luu": [
     "Quy tắc nhắc và nhóm nhận tổng hợp chỉ Chủ chỉnh."
    ]
   },
   {
    "id": "mat-khau",
    "tieu": "14. Đổi mật khẩu",
    "buoc": [
     "Mở mục \"Mật khẩu\", gõ \"Mật khẩu hiện tại\", \"Mật khẩu mới\" (ít nhất 12 ký tự), nhập lại, bấm \"Lưu mật khẩu mới\"."
    ]
   },
   {
    "id": "quyen",
    "tieu": "15. Khác nhau giữa Quản lý và Chủ",
    "buoc": [
     "Giống Chủ: tra cứu và xem hồ sơ mọi khách, tạo link chỉ xem, xem chấm ghi âm, xem Thu chi, duyệt và chi đề xuất, quản lý link bàn giao, kho.",
     "Chỉ Chủ: Chờ ghép, Nạp dữ liệu, Theo ngày, Số tổng, Cảnh báo, Nhật ký, Tài khoản, Cài đặt; chấm lại ghi âm; nạp lịch sử Thu chi; bật bot Mini App; sửa Nhân sự, Bảng lương; chỉnh quy tắc nhắc việc."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "16. Việc hằng ngày",
    "buoc": [
     "Mở \"Đề xuất\" xử lý phiếu chờ duyệt, chờ chi, gửi bill khi đã chi.",
     "Ở \"Bàn giao\", xem \"Chờ thu\", \"Hoàn tiền\", duyệt người xin mở form qua Telegram.",
     "Xem \"Chấm ghi âm\" (tích \"Chỉ bản có lỗi\") để nhắc nhân viên.",
     "Xem \"Nhắc việc\" để biết ai hay bị nhắc, miễn các lần nhắc nhầm."
    ]
   }
  ]
 },
 "bg": {
  "tieu": "Hướng dẫn form bàn giao (phần chung)",
  "mo_dau": [
   "Form bàn giao mở bằng link riêng quản lý gửi, không cần tài khoản. Mỗi bộ phận có màn hình riêng: Telesale, Lễ tân, Tư vấn, Điều dưỡng, CSKH, Kho, Phòng HCNS.",
   "Phần này nói các việc giống nhau ở mọi bộ phận. Việc riêng của từng bộ phận xem ở hướng dẫn Lễ tân, Tư vấn, Điều dưỡng, CSKH.",
   "Ví dụ trong hướng dẫn dùng dữ liệu giả (mã KH10001)."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở form",
    "buoc": [
     "Mở link quản lý gửi qua tin nhắn. Link đã có sẵn tên bạn thì ô tên tự điền và không sửa được.",
     "Trên điện thoại, bấm menu trình duyệt, chọn \"Thêm vào màn hình chính\" để lần sau mở nhanh như một app.",
     "Nếu quản lý đã bật Telegram: mở bot, bấm nút \"Mở phiếu\" ở góc dưới khung chat (xem hướng dẫn Telegram)."
    ],
    "luu": [
     "Không gửi link cho người khác. Ai có link là gửi được phiếu dưới tên bạn.",
     "Báo \"Link thiếu phần khoá ở cuối\" là link bị cắt mất đoạn cuối: xin quản lý gửi lại link đầy đủ.",
     "Báo \"Link này dùng khoá cũ\" là quản lý đã đổi khoá: xin quản lý gửi link mới."
    ]
   },
   {
    "id": "man-hinh",
    "tieu": "2. Các tab trên màn hình",
    "buoc": [
     "Tab \"Bàn giao\" là nơi gửi hồ sơ khách. Tiêu đề trên cùng ghi bộ phận của bạn và ngày làm việc.",
     "Tab \"Đề xuất\" để gửi quản lý duyệt: thu chi, thưởng phạt, công việc, nghỉ phép.",
     "Lễ tân có thêm tab \"Kho mini\" và \"Quỹ 5 triệu\". Kho và Phòng HCNS chỉ có phần Đề xuất."
    ],
    "luu": [
     "Phiếu gửi sau 19h được tính sang ngày làm việc hôm sau."
    ]
   },
   {
    "id": "dien-phieu",
    "tieu": "3. Điền phiếu bàn giao",
    "buoc": [
     "Gõ \"Mã khách hàng\", ví dụ KH10001. Gõ TR2115 thì app hiểu là KHTR2115.",
     "Điền các ô theo mẫu quản lý đặt. Ô có dấu * là bắt buộc. Ô tiền tự thêm dấu chấm hàng nghìn.",
     "Ô danh sách dịch vụ: bấm tên nhóm để mở ra, tích các dịch vụ khách làm.",
     "Bấm nút gửi ở cuối form. Còn thiếu thì app báo \"Chưa gửi được, còn N lỗi\" kèm danh sách, sửa xong bấm gửi lại."
    ],
    "luu": [
     "Danh mục dịch vụ trống thì báo quản lý thêm.",
     "Nội dung phiếu được khoá, chỉ quản lý đọc được."
    ]
   },
   {
    "id": "anh-tep",
    "tieu": "4. Gửi ảnh, video, ghi âm, tệp",
    "buoc": [
     "Bấm ô \"Ảnh, ghi âm (không bắt buộc)\" để chọn ảnh, video hoặc ghi âm. Tối đa 8 tệp mỗi lần gửi.",
     "Cần gửi PDF, Word, Excel thì bấm \"📄 Thêm tệp PDF / Word / Excel\".",
     "Ảnh bị báo mờ thì chụp lại cho nét rồi chọn lại.",
     "Video nặng app tự nén. Giữ màn hình mở tới khi gửi xong. Một số iPhone hiện nút \"Bấm để nén video\" thì bấm vào."
    ],
    "luu": [
     "Video quá 40MB không gửi được, quay ngắn lại."
    ]
   },
   {
    "id": "tele",
    "tieu": "5. Telesale bàn giao khách",
    "buoc": [
     "Mở tab \"Bàn giao\", màn hình ghi \"Bàn giao khách (tele)\".",
     "Điền \"Mã khách hàng\" và các ô theo mẫu, bấm \"Gửi bàn giao\".",
     "Danh sách \"Bạn đã bàn giao ngày ...\" bên dưới cho biết hôm nay đã gửi bao nhiêu khách. Chọn ngày ở ô ngày ngay dưới tiêu đề để xem lại khách đã bàn giao ngày trước, bấm \"Về hôm nay\" để quay lại."
    ],
    "luu": [
     "Lễ tân thấy khách bạn hẹn trong danh sách nhận khách đúng ngày hẹn."
    ]
   },
   {
    "id": "sua-phieu",
    "tieu": "6. Sửa phiếu đã gửi",
    "buoc": [
     "Kéo xuống mục \"Phiếu mình đã gửi (sửa được)\". Gõ mã KH vào ô \"Tìm phiếu theo mã KH\" nếu danh sách dài.",
     "Bấm \"Sửa\" ở phiếu cần sửa. Phiếu nạp lại lên form.",
     "Sửa các ô sai, bấm \"Gửi bản sửa\". Đổi ý thì bấm \"Huỷ sửa\"."
    ],
    "luu": [
     "Sửa được phiếu trong ngày làm việc, và phiếu khách còn nợ hoặc chưa có bill.",
     "Bản cũ vẫn được giữ, quản lý thấy ô nào đã đổi.",
     "Chưa đổi ô nào thì app không nhận bản sửa."
    ]
   },
   {
    "id": "de-xuat",
    "tieu": "7. Gửi đề xuất, đơn nghỉ phép",
    "buoc": [
     "Mở tab \"Đề xuất\", chọn nhóm: \"💰 Thu chi\", \"🏅 Thưởng phạt\", \"🛠 Công việc\" hoặc \"🌴 Nghỉ phép\".",
     "Điền \"Người gửi\", nội dung cần đề xuất. Thu chi phải điền \"Số tiền\". Thưởng phạt chọn Thưởng hoặc Phạt và \"Người được đề xuất\".",
     "Nghỉ phép: chọn \"Nghỉ từ ngày\", \"Đến hết ngày\", \"Loại nghỉ\".",
     "Thêm \"Chi tiết\" và \"Ảnh / hoá đơn / tệp đính kèm\" nếu có, bấm \"Gửi đề xuất\" (nghỉ phép là \"Gửi đơn nghỉ phép\").",
     "Theo dõi ở \"Đang chờ xử lý\" và \"Đã xử lý (90 ngày)\". Bấm 📎 để xem tệp đính kèm, \"Bill đã chi\" để xem bill quản lý gửi lại."
    ],
    "luu": [
     "Không ghi SĐT khách vào nội dung đề xuất.",
     "Dùng Telegram thì bot nhắn riêng kết quả duyệt cho bạn."
    ]
   },
   {
    "id": "kho-hcns",
    "tieu": "8. Kho, Phòng HCNS: đề xuất mua hàng",
    "buoc": [
     "Mở link, màn hình ghi \"Đề xuất Kho\" hoặc \"Đề xuất Phòng HCNS\". Gửi đề xuất như mục 7.",
     "Đề xuất đã duyệt và mua xong thì bấm \"Gửi hàng + hoá đơn lên\", chọn ảnh vật tư đã nhập, hoá đơn, hoá đơn VAT rồi gửi."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "9. Việc hằng ngày",
    "buoc": [
     "Mở form từ màn hình chính hoặc nút \"Mở phiếu\" trong Telegram.",
     "Gửi phiếu ngay khi xong việc với từng khách, không dồn cuối ngày.",
     "Cuối ngày xem \"Phiếu mình đã gửi\" để sửa phiếu sai trước khi qua ngày.",
     "Xem tab \"Đề xuất\" để biết đề xuất nào đã được duyệt."
    ]
   }
  ]
 },
 "bg_letan": {
  "tieu": "Hướng dẫn form bàn giao cho Lễ tân",
  "mo_dau": [
   "Lễ tân dùng form để tiếp nhận khách, kiểm ảnh hồ sơ, giao hàng kho mini, ghi quỹ chi nhanh và lên phiếu hoàn tiền.",
   "Ví dụ dùng dữ liệu giả (mã KH10001)."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở form",
    "buoc": [
     "Mở link lễ tân quản lý gửi. Màn hình ghi \"Lễ tân tiếp nhận khách\".",
     "Trên điện thoại hoặc máy quầy, lưu link vào màn hình chính hoặc dấu trang để mở nhanh.",
     "Dùng Telegram thì bấm \"Mở phiếu\" trong bot."
    ],
    "luu": [
     "Link riêng của lễ tân, không gửi cho người khác."
    ]
   },
   {
    "id": "tiep-nhan",
    "tieu": "2. Tiếp nhận khách",
    "buoc": [
     "Ở tab \"Bàn giao\", tích khách trong danh sách \"Khách tele, CSKH hẹn ngày ...\". Thông tin tele đã gửi tự điền vào form.",
     "Khách không có trong danh sách thì gõ \"Mã khách hàng\" rồi bấm \"Tìm\".",
     "Chụp \"Ảnh CCCD, giấy tờ khách\". Khách không mang thì tích \"Khách không mang giấy tờ\" và ghi lý do ở ô ghi chú lễ tân.",
     "Chọn \"Loại phí\" và điền số tiền.",
     "Phần thu có sẵn 3 ô song song: Tiền mặt, Chuyển khoản, Quẹt thẻ. Ghi tiền vào ô nào thì app tự tích \"Đã thu\". Khách trả bằng cách nào thì ghi số tiền ở dòng đó và chọn ảnh ngay bên cạnh (tiền mặt chụp phiếu thu hoặc tiền, chuyển khoản chụp bill). Khách trả nhiều cách thì ghi nhiều dòng. Tổng các dòng phải bằng số phí.",
     "Bấm \"Gửi tiếp nhận\". Bot báo cho tư vấn vào làm việc với khách."
    ],
    "luu": [
     "Không thấy tele bàn giao mã này trong 14 ngày vẫn gửi được như khách không qua tele.",
     "Chưa tích \"Đã thu phí\" thì khoản đó chưa tính là đã thu."
    ]
   },
   {
    "id": "kiem-ho-so",
    "tieu": "3. Kiểm và hoàn thiện hồ sơ",
    "buoc": [
     "Mở thẻ \"Kiểm và hoàn thiện hồ sơ\" của khách, bấm \"Xem và kiểm ảnh hồ sơ\".",
     "Ảnh sai hoặc mờ thì bấm \"Trả lại ảnh này\" và ghi lý do. Có ảnh đúng thì bấm \"Thay bằng ảnh mới\", chọn ảnh, bấm \"Gửi ảnh thay\".",
     "Chụp các phiếu khách ký còn thiếu, bấm \"Gửi ảnh hồ sơ\". Phiếu có dấu * là bắt buộc.",
     "Đủ ảnh thì bấm \"Hoàn thiện hồ sơ\"."
    ],
    "luu": [
     "Còn thiếu ảnh bắt buộc thì chưa đóng được hồ sơ, bot nhắc người phụ trách bổ sung."
    ]
   },
   {
    "id": "kho-mini",
    "tieu": "4. Kho mini: giao hàng cho khách",
    "buoc": [
     "Mở tab \"Kho mini\" để xem hàng đang cầm và khách chờ giao bù.",
     "Khách mua sản phẩm từ điều dưỡng: bấm \"Xuất sản phẩm\" hoặc \"Giao bù\" ở dòng khách đó.",
     "Giao xong bấm \"Xác nhận đã giao\"."
    ]
   },
   {
    "id": "quy",
    "tieu": "5. Quỹ 5 triệu: ghi chi và xin bù",
    "buoc": [
     "Mở tab \"Quỹ 5 triệu\". Thẻ \"Quỹ chi nhanh lễ tân\" hiện số dư, định mức và khoản đã chi chưa bù.",
     "Chi tiền từ quỹ: ở \"Ghi khoản đã chi từ quỹ\", chọn \"Khoản chi\", điền nội dung, số tiền, chụp bill, bấm \"Ghi khoản chi\".",
     "Quỹ vơi thì bấm \"Xin bù quỹ\". Quản lý duyệt rồi bù tiền.",
     "Xem lại các khoản ở \"Sổ quỹ (90 ngày)\"."
    ],
    "luu": [
     "Văn phòng phẩm chỉ chi khi quản lý yêu cầu.",
     "Không ghi SĐT khách vào nội dung chi."
    ]
   },
   {
    "id": "hoan-tien",
    "tieu": "6. Lên phiếu hoàn tiền",
    "buoc": [
     "Ở thẻ \"Hoàn tiền\", bấm \"+ Lên phiếu hoàn tiền\".",
     "Gõ \"Mã khách hàng\", bấm \"Tìm khách\" để hiện tên, ngày đến, tổng đã thu. Khách cũ chưa có trong app thì tích ô nhập tay và điền tên, ngày đến.",
     "Chọn người nhận thông tin hoàn từ khách, \"Loại hoàn\", điền \"Khách đã đóng\", \"Số tiền hoàn\", chọn \"Lý do\". Lý do \"Khác\" phải ghi chú.",
     "Bấm \"Gửi phiếu hoàn tiền\" để quản lý duyệt.",
     "Trả tiền xong cho khách: bấm \"Đã hoàn tiền (gửi bill)\", chọn hình thức trả, chụp bill, bấm \"Gửi đã hoàn\"."
    ],
    "luu": [
     "Trạng thái phiếu: Chưa hoàn, Bị từ chối, Đã hoàn tiền. Bộ phận khác chỉ thấy trạng thái."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "7. Việc hằng ngày",
    "buoc": [
     "Đầu ca xem danh sách khách hẹn hôm nay.",
     "Khách đến: tiếp nhận ngay, chụp giấy tờ, thu phí và gửi bill.",
     "Cuối ca: kiểm ảnh hồ sơ, bấm \"Hoàn thiện hồ sơ\" cho khách đủ ảnh, giao bù hàng còn chờ, ghi đủ các khoản chi quỹ."
    ]
   }
  ]
 },
 "tuvan": {
  "tieu": "Hướng dẫn form bàn giao cho Tư vấn",
  "mo_dau": [
   "Tư vấn dùng form để bàn giao dịch vụ khách đã chốt, ghi tiền đã thu, công nợ và thu nợ.",
   "Ví dụ dùng dữ liệu giả (mã KH10001)."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở form",
    "buoc": [
     "Mở link tư vấn quản lý gửi. Màn hình ghi \"Bàn giao dịch vụ (tư vấn)\".",
     "Lưu link vào màn hình chính điện thoại, hoặc bấm \"Mở phiếu\" trong bot Telegram."
    ],
    "luu": [
     "Link riêng của bạn, không gửi cho người khác."
    ]
   },
   {
    "id": "chon-khach",
    "tieu": "2. Chọn khách và vòng bàn giao",
    "buoc": [
     "Chọn khách lễ tân đã nhận, hoặc gõ \"Mã khách hàng\" rồi bấm \"Tìm\".",
     "Chọn \"Vòng bàn giao\": \"Vòng 1 (tư vấn lần đầu)\" hoặc \"Vòng 2\". Vòng 2 tự điền thông tin khách từ vòng 1.",
     "Khách đã có đủ 2 vòng thì bấm \"Sửa vòng 1\" hoặc \"Sửa vòng 2\"."
    ],
    "luu": [
     "Khách hiện \"Chờ lễ tân nhận, chưa chọn được\" là lễ tân chưa tiếp nhận, báo lễ tân.",
     "Khách làm thêm dịch vụ khi đang mổ: ghi ở vòng 2 hoặc sửa phiếu vòng 2."
    ]
   },
   {
    "id": "tien",
    "tieu": "3. Ghi dịch vụ và tiền",
    "buoc": [
     "Tích dịch vụ khách làm, điền tiền dịch vụ, tiền xét nghiệm, phụ phí.",
     "Tiền giảm đau, bệnh truyền nhiễm (HIV, VGB, giang mai...), phí dụng cụ ghi vào ô Phụ phí, KHÔNG gộp vào Tiền dịch vụ. Khách CTV chỉ tính ô Tiền dịch vụ cho tele CTV.",
     "Điền \"Trừ tiền cọc - khám\". Lễ tân đã thu phí thì bấm nút \"Điền ... đ\" để điền nhanh.",
     "Tổng tiền và Còn nợ tự tính, không cần gõ.",
     "Kết quả là Cọc thì phải điền tiền cọc.",
     "Đã cầm tiền thì tích \"Đã thu tiền\", rồi ghi tiền từng hình thức ở 3 dòng Tiền mặt, Chuyển khoản, Quẹt thẻ, mỗi dòng có tiền phải kèm ảnh của dòng đó. Ví dụ khách đưa 2.000.000 đ tiền mặt và chuyển 3.000.000 đ thì ghi 2 dòng, 2 ảnh. Tổng các dòng phải bằng số Đã thu."
    ],
    "luu": [
     "Không tích \"Đã thu tiền\" thì khoản đó chưa tính là đã thu, khách vào danh sách thu công nợ."
    ]
   },
   {
    "id": "no",
    "tieu": "4. Khách còn nợ",
    "buoc": [
     "Chọn \"Thu nợ\": thu trước khi làm, làm xong thu, về nhà thu, hoặc \"Hẹn ngày thu\" (phải chọn ngày).",
     "Khách trả nốt ngay trong phiếu thì tích \"Đã thu nợ\", ghi tiền nợ đã thu ở dòng Tiền mặt / Chuyển khoản / Quẹt thẻ, mỗi dòng có tiền kèm ảnh riêng.",
     "Thêm \"Ảnh khác, ghi âm tư vấn\" nếu có, bấm \"Gửi bàn giao\"."
    ]
   },
   {
    "id": "thu-cong-no",
    "tieu": "5. Thu công nợ sau đó",
    "buoc": [
     "Mở thẻ \"Thu công nợ: khách chưa có bill hoặc còn nợ\". Danh sách chung cả bộ phận.",
     "Bấm \"Thu công nợ\" ở khách vừa trả tiền. Ghi số tiền ở dòng Tiền mặt, Chuyển khoản hoặc Quẹt thẻ, mỗi dòng có tiền chọn ảnh bill hoặc phiếu thu ngay bên cạnh.",
     "Chọn \"Sau lần thu này\": đã thu đủ, hoặc vẫn còn nợ kèm ngày hẹn thu tiếp.",
     "Chụp \"Ảnh bill / phiếu thu\", bấm \"Gửi xác nhận\"."
    ],
    "luu": [
     "Đừng sửa phiếu cũ để ghi đã thu, luôn dùng nút \"Thu công nợ\".",
     "Khách còn nợ được giữ trong danh sách 90 ngày."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "6. Việc hằng ngày",
    "buoc": [
     "Bàn giao từng khách ngay khi chốt xong.",
     "Thu tiền thì gửi bill ngay.",
     "Cuối ngày mở \"Thu công nợ\" để gửi xác nhận các khoản đã thu, và \"Phiếu mình đã gửi\" để sửa phiếu sai."
    ]
   }
  ]
 },
 "dieuduong": {
  "tieu": "Hướng dẫn form bàn giao cho Điều dưỡng",
  "mo_dau": [
   "Điều dưỡng dùng form để ghi việc làm cho khách: bán dịch vụ, bán sản phẩm, tái khám, phiếu công mổ.",
   "Ví dụ dùng dữ liệu giả (mã KH10001)."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở form",
    "buoc": [
     "Mở link điều dưỡng quản lý gửi. Màn hình ghi \"Điều dưỡng\".",
     "Lưu link vào màn hình chính điện thoại, hoặc bấm \"Mở phiếu\" trong bot Telegram."
    ],
    "luu": [
     "Form không hiện SĐT khách."
    ]
   },
   {
    "id": "chon-khach",
    "tieu": "2. Chọn khách",
    "buoc": [
     "Tích khách trong danh sách \"Khách ngày ... đã qua lễ tân\".",
     "Khách ngày khác thì gõ mã KH và bấm \"Tìm\" (tìm được khách trong 6 tháng).",
     "Điền tên ở ô \"Điều dưỡng\", chọn \"Việc làm cho khách\"."
    ]
   },
   {
    "id": "ban-hang",
    "tieu": "3. Bán dịch vụ, bán sản phẩm",
    "buoc": [
     "Chọn \"Kết quả\": Chốt, Không chốt hoặc Hẹn lại. Không chốt hay hẹn lại thì ghi lý do.",
     "Bán dịch vụ: tích dịch vụ ở \"Dịch vụ bán\".",
     "Bán sản phẩm: tích sản phẩm, điền \"Số lượng\" và \"Thành tiền\" từng món. Tổng tự cộng.",
     "Điền tiền đã thu. Đã cầm tiền thì tích \"Đã thu tiền\", ghi tiền và ảnh ở từng dòng Tiền mặt, Chuyển khoản, Quẹt thẻ (tổng phải bằng Đã thu). Còn nợ thì chọn cách thu nợ."
    ],
    "luu": [
     "Dịch vụ khách làm thêm khi đang mổ KHÔNG ghi ở đây, báo tư vấn ghi.",
     "Bán sản phẩm trừ hàng kho mini ngay khi gửi."
    ]
   },
   {
    "id": "tai-kham",
    "tieu": "4. Tái khám",
    "buoc": [
     "Chọn \"Tái khám\", tích \"Loại tái khám\".",
     "Chụp \"Ảnh tái khám\", ghi \"Tình trạng khi tái khám\".",
     "Chọn ngày \"Hẹn tái khám lần sau\" nếu có."
    ],
    "luu": [
     "Loại tái khám được tính vào công điều dưỡng."
    ]
   },
   {
    "id": "phieu-cong",
    "tieu": "5. Phiếu công mổ / dịch vụ",
    "buoc": [
     "Chọn \"Phiếu công mổ / dịch vụ\". Kiểm \"Dịch vụ đã làm\", điền giờ vào, giờ ra.",
     "Ở bảng \"Công người làm\", chọn tên từng người cho từng vị trí. Thiếu dòng thì bấm \"+ Thêm dòng\".",
     "Ở \"Vật tư tiêu hao\", chỉ điền món đã dùng. Món không có sẵn thì gõ tên vào ô vật tư khác, bấm \"Thêm\"."
    ],
    "luu": [
     "Tuỳ quản lý cài: phiếu chờ trưởng bộ phận duyệt rồi mới tính công và trừ vật tư, hoặc tính ngay khi gửi."
    ]
   },
   {
    "id": "gui",
    "tieu": "6. Gửi phiếu và ảnh hồ sơ",
    "buoc": [
     "Ghi \"Ghi chú điều dưỡng\", thêm ảnh khác, ghi âm nếu có.",
     "Chụp từng phiếu khách ký ở \"Ảnh hồ sơ (phiếu khách ký)\". Phiếu có dấu * là bắt buộc.",
     "Bấm \"Gửi\".",
     "Phiếu ký còn thiếu hiện ở \"Phiếu khách ký cần bổ sung\": chụp rồi bấm \"Gửi ảnh bổ sung\"."
    ]
   },
   {
    "id": "sua-no",
    "tieu": "7. Sửa phiếu, thu công nợ",
    "buoc": [
     "Sửa phiếu ở \"Phiếu mình đã gửi (sửa được)\": bấm \"Sửa\", sửa xong bấm \"Gửi bản sửa\".",
     "Khách trả nợ sau: bấm \"Thu công nợ\", ghi tiền và ảnh ở dòng Tiền mặt / Chuyển khoản / Quẹt thẻ, bấm \"Gửi xác nhận\"."
    ],
    "luu": [
     "Phiếu công sửa được trong ngày. Bản cũ bị huỷ và vật tư được trả lại kho."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "8. Việc hằng ngày",
    "buoc": [
     "Ghi phiếu cho từng khách ngay khi làm xong.",
     "Ca mổ xong thì gửi phiếu công kèm vật tư đã dùng.",
     "Cuối ngày bổ sung ảnh phiếu khách ký còn thiếu."
    ]
   }
  ]
 },
 "cskh": {
  "tieu": "Hướng dẫn form bàn giao cho CSKH",
  "mo_dau": [
   "CSKH dùng form để nhận khách chăm sóc, gọi khách và đặt lịch tái khám. Các mục nằm thành tab trên đầu: Khách của tôi, Chờ nhận, Theo ngày, Tra cứu, Đặt lịch, Đề xuất.",
   "Ví dụ dùng dữ liệu giả (mã KH10001)."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách đăng nhập",
    "buoc": [
     "Cách 1 (điện thoại): vào bot Telegram quản lý gửi, bấm Start, bấm \"Mở phiếu\", ghi họ tên, chọn bộ phận CSKH, bấm \"Gửi xin duyệt\". Quản lý duyệt xong, mỗi lần dùng chỉ cần bấm \"Mở phiếu\".",
     "Cách 2: đăng nhập bằng tài khoản quản lý cấp. App tự chuyển sang form \"CSKH đặt lịch tái khám\".",
     "Lưu trang hs.byetri.vn vào màn hình chính điện thoại để mở nhanh.",
     "Xong việc bấm \"Đăng xuất\"."
    ],
    "luu": [
     "Tải lại trang thì phải đăng nhập lại.",
     "Không đưa mật khẩu cho người khác."
    ]
   },
   {
    "id": "nhan-khach",
    "tieu": "2. Nhận khách chăm sóc",
    "buoc": [
     "Bấm \"Khách chờ nhận\" để xem khách đã làm dịch vụ trong 90 ngày mà chưa ai nhận.",
     "Bấm \"Nhận khách\" ở khách bạn chăm sóc. Khách chuyển sang \"Khách của tôi\".",
     "Xem khách theo ngày ở nút \"Theo ngày\"."
    ],
    "luu": [
     "Khách đã có người nhận thì CSKH khác không còn thấy."
    ]
   },
   {
    "id": "goi-khach",
    "tieu": "3. Gọi khách, kết bạn Zalo",
    "buoc": [
     "Ở \"Khách của tôi\", bấm \"Hiện\" để xem thông tin khách, \"Ẩn\" để thu lại.",
     "Bấm \"📞 Gọi khách\" để gọi, \"💬 Kết bạn Zalo\" để mở Zalo.",
     "Khách chưa có số thì bấm \"📱 Lấy SĐT từ CRM\". App lấy số theo mã khách trên CRM rồi hiện số kèm nút Gọi, Zalo."
    ],
    "luu": [
     "Tab \"Tra cứu\": gõ mã KH bất kỳ. Khách chưa có hồ sơ trong app thì app hiện thông tin và lịch sử trên CRM kèm SĐT để gọi.",
     "Mỗi người lấy tối đa 100 số mỗi ngày, mỗi lần lấy số đều được ghi lại.",
     "Trang chặn sao chép, chuột phải và in."
    ]
   },
   {
    "id": "dat-lich",
    "tieu": "4. Đặt lịch tái khám",
    "buoc": [
     "Bấm \"Đặt lịch tái khám\" ở khách. Form chuyển sang tab \"Đặt lịch\" và tự điền mã khách.",
     "Điền các ô theo mẫu, bấm \"Gửi bàn giao\". Bot báo lễ tân nhận khách tái khám."
    ],
    "luu": [
     "Mã khách không có bàn giao tele trong 1 năm vẫn gửi được."
    ]
   },
   {
    "id": "tra-cuu",
    "tieu": "5. Tra cứu khách",
    "buoc": [
     "Bấm \"Tra cứu\", gõ mã KH hoặc số điện thoại, bấm \"Tra\"."
    ],
    "luu": [
     "Kết quả tra cứu không hiện tiền."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "6. Việc hằng ngày",
    "buoc": [
     "Đăng nhập, mở \"Khách chờ nhận\" để nhận khách mới.",
     "Gọi khách trong \"Khách của tôi\", đặt lịch tái khám cho khách đồng ý.",
     "Xem \"Phiếu mình đã gửi\" để sửa lịch sai. Muốn xem lịch đã đặt ngày khác: ở tab \"Đặt lịch\", chọn ngày trong ô ngày. Xong bấm \"Đăng xuất\"."
    ]
   }
  ]
 },
 "dx": {
  "tieu": "Hướng dẫn link đề xuất thu chi",
  "mo_dau": [
   "Link đề xuất thu chi để gửi khoản cần chi cho quản lý duyệt. Quản lý duyệt, chi và gửi bill lại ngay trên trang này.",
   "Lễ tân dùng link này còn có phần ghi chi quỹ (tiêu đề \"Quỹ & đề xuất chi lễ tân\")."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Mở link quản lý gửi. Màn hình ghi \"Đề xuất thu chi\".",
     "Lưu link vào màn hình chính điện thoại để mở nhanh."
    ],
    "luu": [
     "Báo \"Link thiếu phần khoá\" thì xin quản lý gửi lại link đầy đủ.",
     "Không gửi link cho người ngoài."
    ]
   },
   {
    "id": "gui",
    "tieu": "2. Gửi đề xuất chi",
    "buoc": [
     "Điền \"Người gửi\", ô \"Cần đề xuất gì\" và \"Số tiền\".",
     "Thêm \"Chi tiết\" và \"Ảnh / hoá đơn / bill đính kèm\" nếu có.",
     "Bấm \"Gửi đề xuất\". Bot báo quản lý."
    ],
    "luu": [
     "Tệp đính kèm tối đa 15MB.",
     "Không ghi SĐT khách vào nội dung."
    ]
   },
   {
    "id": "quy",
    "tieu": "3. Lễ tân: ghi chi quỹ, xin bù quỹ",
    "buoc": [
     "Chọn \"Ghi khoản đã chi từ quỹ\", chọn \"Khoản chi\", ghi \"Nội dung chi\", số tiền, chụp bill, bấm \"Ghi khoản chi\".",
     "Việc cần quản lý duyệt trước thì chọn \"Đề xuất cần duyệt\".",
     "Quỹ vơi thì bấm \"Xin bù quỹ\"."
    ]
   },
   {
    "id": "theo-doi",
    "tieu": "4. Theo dõi kết quả",
    "buoc": [
     "Xem \"Đang chờ xử lý\" và \"Đã xử lý / đã ghi (90 ngày)\".",
     "Bấm 📎 để xem tệp đính kèm, \"Bill đã chi\" để xem bill quản lý gửi lại.",
     "Kho: đề xuất mua hàng đã duyệt thì bấm \"Gửi hàng + hoá đơn lên\", gửi ảnh hàng và hoá đơn."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "5. Việc hằng ngày",
    "buoc": [
     "Gửi đề xuất trước khi chi, kèm ảnh báo giá hoặc hoá đơn.",
     "Chi xong gửi đủ bill, chứng từ."
    ]
   }
  ]
 },
 "pk": {
  "tieu": "Hướng dẫn phiếu đề xuất xuất kho",
  "mo_dau": [
   "Link này để lập phiếu xin lấy vật tư, sản phẩm ở kho, hoặc phiếu công dịch vụ. Phiếu chờ trưởng bộ phận duyệt.",
   "Trang không hiện tồn kho và phiếu của người khác."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Mở link quản lý gửi. Màn hình ghi \"Phiếu đề xuất xuất kho\" hoặc \"Phiếu công dịch vụ\".",
     "Lưu link vào màn hình chính điện thoại để mở nhanh."
    ]
   },
   {
    "id": "lap-phieu",
    "tieu": "2. Lập phiếu xuất kho",
    "buoc": [
     "Điền \"Người lập phiếu\". App nhớ tên cho lần sau.",
     "Điền \"Mã khách hàng\" nếu lấy cho khách, để trống nếu lấy dùng chung.",
     "Có nhiều mẫu thì chọn \"Chọn mẫu phiếu\". Tích món cần lấy, sửa số lượng nếu khác.",
     "Món không có trong mẫu: gõ ít nhất 2 chữ ở \"Món khác\", bấm \"Thêm\".",
     "Bấm \"Gửi phiếu\". Màn hình hiện số phiếu, đang chờ trưởng bộ phận duyệt."
    ],
    "luu": [
     "Ghi chú không ghi tên hay SĐT khách.",
     "Đọc số phiếu cho kho khi đến lấy hàng.",
     "Không gửi trùng phiếu. Cần phiếu mới thì bấm \"Lập phiếu khác\"."
    ]
   },
   {
    "id": "phieu-cong",
    "tieu": "3. Lập phiếu công dịch vụ",
    "buoc": [
     "Ở \"Thông tin ca\": điền người lập phiếu (điều dưỡng), mã KH, dịch vụ đã làm, ngày làm, giờ vào, giờ ra.",
     "Ở \"Công người làm\": chọn tên từng vị trí. Thiếu dòng thì bấm \"+ Thêm dòng\".",
     "Điền \"Sản phẩm bán\" kèm người bán, và \"Vật tư phòng mổ\" đã dùng.",
     "Bấm gửi. Màn hình báo \"Đã gửi phiếu công\"."
    ],
    "luu": [
     "Công và vật tư chỉ được tính sau khi trưởng bộ phận duyệt."
    ]
   },
   {
    "id": "theo-doi",
    "tieu": "4. Xem phiếu đã gửi",
    "buoc": [
     "Xem \"Phiếu bạn đã gửi\": trạng thái các phiếu 14 ngày gần đây gửi từ máy này.",
     "Phiếu \"Bị từ chối\" có ghi lý do. Sửa theo lý do rồi lập phiếu mới."
    ],
    "luu": [
     "Danh sách chỉ hiện phiếu gửi từ đúng máy này."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "5. Việc hằng ngày",
    "buoc": [
     "Lập phiếu trước khi lấy hàng, chờ duyệt rồi báo số phiếu cho kho.",
     "Ca mổ xong lập phiếu công ngay."
    ]
   }
  ]
 },
 "pd": {
  "tieu": "Hướng dẫn trang duyệt phiếu (trưởng bộ phận)",
  "mo_dau": [
   "Trưởng bộ phận dùng trang này để duyệt phiếu xuất kho và phiếu công nhân viên gửi."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Mở link duyệt quản lý gửi. Màn hình ghi \"Duyệt phiếu\".",
     "Lưu link vào màn hình chính điện thoại để duyệt nhanh.",
     "Điền \"Người duyệt\". App nhớ tên cho lần sau."
    ],
    "luu": [
     "Link duyệt chỉ dành cho bạn, không gửi cho nhân viên."
    ]
   },
   {
    "id": "duyet",
    "tieu": "2. Duyệt hoặc từ chối phiếu",
    "buoc": [
     "Mỗi phiếu hiện số phiếu, mã KH, người lập, giờ gửi và bảng món hoặc bảng công.",
     "Đúng thì bấm \"Duyệt\". Kho mới trừ hàng, công mới được tính.",
     "Sai thì bấm \"Từ chối\" và ghi lý do. Người lập thấy lý do ở trang của họ."
    ]
   },
   {
    "id": "xem-lai",
    "tieu": "3. Xem phiếu đã xử lý",
    "buoc": [
     "Kéo xuống \"Đã xử lý 3 ngày gần đây\".",
     "Bấm \"Tải lại\" để thấy phiếu mới."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "4. Việc hằng ngày",
    "buoc": [
     "Mở trang vài lần trong ngày, duyệt hết phiếu chờ để kho kịp xuất hàng.",
     "Hết phiếu thì màn hình báo \"Không còn phiếu nào chờ duyệt.\""
    ]
   }
  ]
 },
 "pv": {
  "tieu": "Hướng dẫn trang phỏng vấn ứng viên",
  "mo_dau": [
   "Người phỏng vấn dùng trang này để hẹn lịch và gửi kết quả phỏng vấn cho tuyển dụng."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Bấm link bot gửi qua Telegram. Mỗi ứng viên có link riêng.",
     "Màn hình ghi \"Phỏng vấn\" kèm mã ứng viên, vị trí và bộ phận."
    ],
    "luu": [
     "Báo \"Link thiếu khoá\" thì mở đúng link trong tin nhắn bot.",
     "Không chuyển link cho người ngoài."
    ]
   },
   {
    "id": "ho-so",
    "tieu": "2. Xem hồ sơ ứng viên",
    "buoc": [
     "Xem bảng: họ tên, năm sinh, giới tính, kinh nghiệm, lương mong muốn, ghi chú tuyển dụng.",
     "Bấm ảnh để phóng to, bấm 📄 để mở tệp hồ sơ."
    ]
   },
   {
    "id": "hen-lich",
    "tieu": "3. Hẹn lịch phỏng vấn",
    "buoc": [
     "Ở \"Hẹn lịch phỏng vấn\", chọn ngày, giờ, ghi địa điểm.",
     "Bấm \"Chốt lịch hẹn\". Bot báo tuyển dụng gọi ứng viên.",
     "Cần đổi thì bấm \"Đổi lịch phỏng vấn\", chọn lại rồi bấm \"Đổi lịch\"."
    ]
   },
   {
    "id": "ket-qua",
    "tieu": "4. Gửi kết quả",
    "buoc": [
     "Phỏng vấn xong, ở \"Kết quả phỏng vấn\" chọn \"✅ Đạt\" hoặc \"❌ Loại\".",
     "Đạt thì chọn \"Ngày đi làm dự kiến (nếu đạt)\". Ghi \"Nhận xét\".",
     "Bấm \"Gửi kết quả cho tuyển dụng\"."
    ],
    "luu": [
     "Gửi kết quả rồi không sửa trên link được nữa, cần đổi thì báo tuyển dụng."
    ]
   }
  ]
 },
 "xem": {
  "tieu": "Hướng dẫn xem hồ sơ qua link",
  "mo_dau": [
   "Quản lý gửi link để bạn xem một hồ sơ trong thời gian ngắn. Trang chỉ để xem, không sửa được."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Bấm link quản lý gửi. Trang ghi \"Tài liệu nội bộ, chỉ xem\", tên người nhận và giờ link hết hạn.",
     "Không cần lưu vào màn hình chính: mỗi link chỉ dùng cho một lần chia sẻ."
    ],
    "luu": [
     "Báo \"Link đã hết hạn\" thì xin quản lý gửi link mới.",
     "Báo \"Link thiếu khoá mở\" là link bị cắt, xin gửi lại đủ."
    ]
   },
   {
    "id": "xem",
    "tieu": "2. Xem hồ sơ",
    "buoc": [
     "Kéo xuống để đọc nội dung, bấm ảnh để xem lớn.",
     "Bấm phát để nghe ghi âm hoặc xem video."
    ],
    "luu": [
     "Trang chặn sao chép, chuột phải, lưu và in. Ghi âm, video không có nút tải.",
     "Màn hình mờ đi khi chuyển sang app khác.",
     "Trang in tên bạn và giờ xem lên nội dung. Mỗi lần mở đều được ghi lại.",
     "Không sao chép, chụp, chuyển tiếp."
    ]
   }
  ]
 },
 "tg": {
  "tieu": "Hướng dẫn mở form qua Telegram",
  "mo_dau": [
   "Khi quản lý bật Telegram, nhân viên mở form bàn giao ngay trong bot, không cần lưu link.",
   "Bot không có lệnh gõ tay, chỉ dùng nút \"Mở phiếu\"."
  ],
  "muc": [
   {
    "id": "cach-mo",
    "tieu": "1. Cách mở",
    "buoc": [
     "Mở bot Telegram mà quản lý gửi tên cho bạn.",
     "Bấm nút \"Mở phiếu\" ở góc dưới khung chat."
    ],
    "luu": [
     "Trang chỉ mở được từ nút \"Mở phiếu\" trong bot, không mở bằng trình duyệt."
    ]
   },
   {
    "id": "xin-duyet",
    "tieu": "2. Lần đầu: xin duyệt máy",
    "buoc": [
     "Điền \"Họ tên\" đầy đủ, chọn \"Bộ phận\": Telesale, Lễ tân, Tư vấn, Điều dưỡng, Kho hoặc Phòng HCNS.",
     "Bấm \"Gửi xin duyệt\". Chờ quản lý duyệt, bot nhắn khi xong.",
     "Đóng mục này rồi bấm \"Mở phiếu\" lại. Form của bạn mở ra luôn."
    ],
    "luu": [
     "Đổi máy hoặc cài lại Telegram thì phải gửi xin duyệt lại."
    ]
   },
   {
    "id": "quan-ly",
    "tieu": "3. Quản lý: gắn Telegram nhận báo đề xuất",
    "buoc": [
     "Lấy mã 6 số ở tab \"Đề xuất\" trong app hs.byetri.vn.",
     "Trong bot bấm \"Mở phiếu\", chọn bộ phận \"Quản lý (nhận báo đề xuất)\", ghi họ tên, nhập mã 6 số.",
     "Bấm \"Gắn nhận báo\". Từ đó đề xuất mới được bot nhắn riêng."
    ],
    "luu": [
     "Mã có hạn, hết hạn thì lấy mã mới. Duyệt đề xuất vẫn làm trên hs.byetri.vn."
    ]
   },
   {
    "id": "loi",
    "tieu": "4. Khi gặp báo lỗi",
    "buoc": [
     "Báo \"Quản lý vừa đổi khoá form\": chờ quản lý mở app một lần, rồi bấm \"Mở phiếu\" lại.",
     "Báo \"Phiên Telegram đã cũ\": đóng form, bấm \"Mở phiếu\" lại.",
     "Báo \"Máy không lưu được khoá\": cập nhật Telegram rồi thử lại."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "5. Việc hằng ngày",
    "buoc": [
     "Mở bot, bấm \"Mở phiếu\" để gửi bàn giao, đề xuất như trên link.",
     "Đọc tin bot nhắn: kết quả duyệt đề xuất, khách cần nhận, việc cần bổ sung."
    ]
   }
  ]
 },
 "kho": {
  "tieu": "Hướng dẫn form Kho",
  "mo_dau": [
   "Form Kho dùng để theo dõi toàn bộ hàng trong bệnh viện: nhập hàng theo hoá đơn, xuất bán, xuất dùng, chuyển hàng sang kho mini lễ tân, xử lý phiếu đề xuất, kiểm kê, quản lý nhà cung cấp và sổ bảo hành thiết bị.",
   "Ảnh minh hoạ trong hướng dẫn này dùng dữ liệu mẫu, số liệu thật trên máy của bạn sẽ khác."
  ],
  "muc": [
   {
    "id": "mo-form",
    "tieu": "1. Mở form",
    "buoc": [
     "Cách 1 (nên dùng): mở bot Telegram công ty, bấm nút \"Mở phiếu\". Lần đầu chọn \"Kho\", gửi xin duyệt máy, chờ chủ duyệt là xong. Từ lần sau bấm \"Mở phiếu\" là vào thẳng.",
     "Cách 2: mở link form quản lý gửi riêng cho bạn. Không chuyển link cho người khác.",
     "Form mở ra là dùng luôn, KHÔNG cần tên đăng nhập hay mật khẩu. Mọi mục nằm chung trong form, chuyển bằng các tab ở đầu trang."
    ],
    "luu": [
     "Mọi thao tác đều ghi tên bạn theo link form, nên không đưa máy hoặc link cho người khác dùng.",
     "Đóng app, tải lại trang hoặc để lâu bị thoát thì chỉ cần bấm lại \"Mở phiếu\" (hoặc mở lại link), không phải đăng nhập.",
     "Link báo lỗi hoặc bị vô hiệu thì báo quản lý gửi link mới."
    ]
   },
   {
    "id": "tong-quan",
    "tieu": "2. Các mục trên màn hình",
    "buoc": [
     "Thanh trên cùng, từ trái sang: Đề xuất, Kho, Nhà cung cấp, Bảo hành, Hướng dẫn. Vuốt ngang nếu không thấy hết.",
     "Trong mục Kho có 8 tab nhỏ: Tồn kho, Nhập kho, Xuất kho, Kho mini lễ tân, Phiếu đề xuất, Kiểm kê, Cảnh báo hết hàng, Danh mục.",
     "Trên điện thoại, bấm nút \"Tất cả\" để mở đủ các mục.",
     "Tab đầu tiên \"Đề xuất\": gửi đề xuất mua hàng, \"Gửi hàng + hoá đơn lên\", thu chi, thưởng phạt, công việc, nghỉ phép."
    ]
   },
   {
    "id": "ton-kho",
    "tieu": "3. Tồn kho: xem còn bao nhiêu hàng",
    "anh": [
     "03-ton-kho",
     "04-ton-kho-thang"
    ],
    "buoc": [
     "Mở Kho, tab Tồn kho. Bảng hiện mỗi món một dòng: đã nhập, xuất bán, xuất dùng, điều chỉnh, chuyển kho mini, tồn kho tổng và tồn ở kho mini lễ tân.",
     "Chọn khoảng ngày ở ô Từ, Đến rồi bấm Xem, hoặc bấm nhanh Hôm nay, Hôm qua, Tháng này. Cột Tồn kho luôn là số còn lại hiện tại.",
     "Gõ tên vào ô Tìm vật tư để lọc nhanh. Ô lọc tủ cho xem riêng từng tủ hoặc các món chưa xếp tủ.",
     "Cột Tủ: chọn Tủ 1 đến Tủ 10 để ghi món đó đang cất ở tủ nào. Chọn xong là tự lưu."
    ],
    "luu": [
     "Dòng chữ đỏ là tồn âm (xuất nhiều hơn nhập), phải kiểm tra ngay.",
     "Dòng màu cam là dưới mức tối thiểu, cần đặt thêm hàng.",
     "4 ô số trên cùng cho biết có bao nhiêu món, bao nhiêu món sắp hết, tồn âm, cần xử lý."
    ]
   },
   {
    "id": "lich-su",
    "tieu": "4. Xem lịch sử và huỷ dòng nhập xuất sai",
    "anh": [
     "05-lich-su-vat-tu"
    ],
    "buoc": [
     "Ở tab Tồn kho, bấm vào một dòng vật tư để mở lịch sử nhập, xuất của món đó.",
     "Nếu có dòng ghi sai, bấm \"Huỷ\" ở dòng đó và ghi lý do.",
     "Dòng đã huỷ vẫn hiện để đối chiếu nhưng không còn tính vào tồn kho. Sau đó lập lại phiếu đúng."
    ],
    "luu": [
     "Không có nút xoá phiếu. Sai ở đâu thì huỷ dòng đó kèm lý do rõ ràng."
    ]
   },
   {
    "id": "nhap-kho",
    "tieu": "5. Nhập kho theo hoá đơn",
    "anh": [
     "06-nhap-kho"
    ],
    "buoc": [
     "Mở tab Nhập kho. Điền Nhà cung cấp (gõ vài chữ, app gợi ý từ danh bạ), Số hoá đơn, Ngày nhập, Tổng tiền.",
     "Tích các món có trong hoá đơn và điền số lượng từng món. Món chưa có trong danh sách thì thêm ở tab Danh mục trước.",
     "Bấm chọn Ảnh hoá đơn (bắt buộc, chọn được nhiều ảnh). Bill thanh toán có thì gắn luôn, chưa có thì gắn sau.",
     "Bấm \"Lưu phiếu nhập\". Phiếu hiện ở mục \"Phiếu nhập gần đây\": ✓ là đã có hoá đơn, ✗ là chưa có bill."
    ],
    "luu": [
     "Kho chỉ nhập hàng qua hoá đơn, không nhập phiếu tay.",
     "Ảnh hoá đơn được khoá, chỉ chủ và quản lý mở xem.",
     "Phiếu nào còn \"Chưa có bill\" thì khi có bill nhớ quay lại gắn.",
     "Nhập nhầm cả phiếu thì bấm \"Huỷ phiếu\" ở danh sách phiếu nhập và ghi lý do, số đã nhập bị trừ khỏi tồn."
    ]
   },
   {
    "id": "xuat-kho",
    "tieu": "6. Xuất kho: xuất bán và xuất dùng",
    "anh": [
     "07-xuat-kho"
    ],
    "buoc": [
     "Mở tab Xuất kho. Chọn Loại: Xuất bán (bán cho khách) hoặc Xuất dùng (dùng trong phòng khám).",
     "Xuất cho khách thì ghi Mã KH. Chọn ngày xuất.",
     "Lọc theo mục (Sản phẩm, Vật tư, Thuốc, Văn phòng, Khác) hoặc gõ tên để tìm. Tích món cần xuất và điền số lượng.",
     "Ghi chú nếu cần rồi bấm \"Lưu phiếu\"."
    ],
    "luu": [
     "Chỉ ghi mã khách, không ghi tên hay số điện thoại khách.",
     "Xuất sai thì vào Tồn kho, mở lịch sử món đó, huỷ dòng kèm lý do."
    ]
   },
   {
    "id": "kho-mini",
    "tieu": "7. Kho mini lễ tân",
    "anh": [
     "08-kho-mini"
    ],
    "buoc": [
     "Kho mini là quầy hàng nhỏ ở lễ tân. Bảng cho thấy mỗi món: kho mini còn bao nhiêu, định mức nên có, kho tổng còn bao nhiêu.",
     "Đặt định mức cho từng món rồi bấm \"Lưu định mức\".",
     "Món thiếu so với định mức được tích sẵn số cần bù. Kiểm tra lại số lượng rồi bấm \"Chuyển hàng sang kho mini\". Kho tổng tự trừ, kho mini tự cộng.",
     "Lễ tân trả hàng về kho tổng thì ghi số âm ở ô số lượng chuyển.",
     "Đếm thực tế ở quầy thì điền cột Kiểm kê rồi bấm \"Lưu kiểm kê kho mini\".",
     "Món chưa có ở kho mini thì thêm ở phần \"Thêm sản phẩm vào kho mini\" phía dưới."
    ]
   },
   {
    "id": "phieu",
    "tieu": "8. Phiếu đề xuất: lễ tân, bác sĩ xin đồ",
    "anh": [
     "09-phieu-lap",
     "10-phieu-cho-xuat"
    ],
    "buoc": [
     "Lễ tân và bác sĩ lập phiếu xin vật tư từ mẫu có sẵn. Kho cũng lập được ở tab \"Lập phiếu\".",
     "Mở tab \"Chờ xuất\" để xem các phiếu đang chờ. Số trong ngoặc là số phiếu chờ.",
     "Soạn đồ theo phiếu. Nếu đưa khác số xin thì sửa ở cột \"Thực xuất\".",
     "Đưa đồ xong bấm \"Đã xuất đồ\". Kho tự trừ đúng số thực xuất.",
     "Phiếu không làm thì bấm \"Huỷ phiếu\" và ghi lý do. Số đã trừ (nếu có) được cộng trả lại.",
     "Tab \"Tất cả phiếu\" để tra lại phiếu cũ."
    ],
    "luu": [
     "Phiếu chỉ có mã khách, không có tên hay số điện thoại khách."
    ]
   },
   {
    "id": "kiem-ke",
    "tieu": "9. Kiểm kê kho tổng",
    "anh": [
     "11-kiem-ke"
    ],
    "buoc": [
     "Mở tab Kiểm kê. Đi đếm từng món thực tế trong tủ.",
     "Tích món đã đếm và điền số vào cột \"Thực tế đếm\". Món đã hết thì ghi 0.",
     "Bấm \"Lưu kiểm kê\". App tự ghi phần chênh lệch thành dòng điều chỉnh và hiện bảng Sổ, Thực tế, Lệch."
    ],
    "luu": [
     "Nên kiểm kê định kỳ (ví dụ cuối tuần hoặc cuối tháng) và khi thấy dòng tồn âm.",
     "Chỉ tích món đã đếm thật, món chưa đếm để trống."
    ]
   },
   {
    "id": "canh-bao",
    "tieu": "10. Cảnh báo hết hàng",
    "anh": [
     "12-canh-bao"
    ],
    "buoc": [
     "Phần trên là cài đặt nhóm Telegram nhận cảnh báo và % định mức kho mini. Bấm \"Gửi thử vào nhóm\" để kiểm tra bot gửi được.",
     "Danh sách \"Đang dưới mức\" là các món cần đặt thêm.",
     "Phần \"Đặt mức tối thiểu nhanh\" để sửa mức tối thiểu nhiều món một lần."
    ]
   },
   {
    "id": "danh-muc",
    "tieu": "11. Danh mục vật tư",
    "anh": [
     "13-danh-muc"
    ],
    "buoc": [
     "Đây là danh sách mọi món kho quản lý.",
     "Thêm món mới ở form \"Thêm vật tư\": Tên, Đơn vị, Nhóm, Mục, Mức tối thiểu, rồi bấm thêm.",
     "Bấm \"Sửa\" ở một dòng thì form sửa hiện ở cuối trang. Món không dùng nữa thì ẩn đi, lịch sử vẫn giữ."
    ],
    "luu": [
     "Đặt tên rõ ràng, có quy cách (vd \"Gạc vô trùng 10x10\") để không tạo trùng món."
    ]
   },
   {
    "id": "ncc",
    "tieu": "12. Nhà cung cấp",
    "anh": [
     "14-nha-cung-cap"
    ],
    "buoc": [
     "Bấm mục \"Nhà cung cấp\" trên thanh trên cùng.",
     "Tìm theo tên hoặc lọc theo nhóm: Trang thiết bị, Vật tư tiêu hao, Thuốc, Sản phẩm bán, Văn phòng phẩm, Sửa chữa bảo trì, Khác.",
     "Thêm nhà cung cấp: Tên (bắt buộc), mặt hàng, người liên hệ, SĐT, email, MST, địa chỉ, số tài khoản, điều khoản thanh toán, ghi chú.",
     "Mục \"Tên NCC đã ghi ở hoá đơn nhưng chưa lưu\": bấm vào để lưu nhanh vào danh bạ.",
     "Không hợp tác nữa thì tích \"Ngừng hợp tác\"."
    ],
    "luu": [
     "Kho không xoá được nhà cung cấp, chỉ đánh dấu ngừng hợp tác."
    ]
   },
   {
    "id": "bao-hanh",
    "tieu": "13. Bảo hành thiết bị",
    "anh": [
     "15-bao-hanh"
    ],
    "buoc": [
     "Bấm mục \"Bảo hành\". Bảng liệt kê từng máy: serial, vị trí, nhà cung cấp, ngày mua, ngày hết bảo hành, tình trạng.",
     "Thêm máy mới ở form \"Thêm máy / hàng có bảo hành\". Điền ngày mua và số tháng bảo hành thì app tự tính ngày hết.",
     "Máy hỏng, gửi sửa thì bấm \"Ghi bảo hành\": ghi ngày, nội dung, đổi tình trạng (Đang dùng, Đang bảo hành / sửa, Đã thanh lý).",
     "Bấm \"Sửa\" để cập nhật thông tin máy."
    ],
    "luu": [
     "Bot tự nhắc vào nhóm kho khi máy còn 30, 7 và 1 ngày hết bảo hành.",
     "Chữ đỏ ở cột Hết bảo hành là sắp hết hạn."
    ]
   },
   {
    "id": "hang-ngay",
    "tieu": "14. Việc hằng ngày của kho",
    "buoc": [
     "Đầu ngày: xem Tồn kho, xử lý dòng đỏ (tồn âm) và cam (sắp hết). Mở \"Chờ xuất\" xem phiếu đề xuất.",
     "Trong ngày: hàng về thì nhập ngay theo hoá đơn kèm ảnh. Xuất hàng thì lập phiếu xuất. Bù hàng cho kho mini lễ tân.",
     "Cuối ngày: kiểm tra không còn phiếu chờ xuất, gắn bill cho phiếu nhập còn thiếu.",
     "Định kỳ: kiểm kê kho tổng, cập nhật bảo hành thiết bị, đặt hàng các món dưới mức."
    ]
   }
  ],
  "anh_dir": "kho"
 }
}
