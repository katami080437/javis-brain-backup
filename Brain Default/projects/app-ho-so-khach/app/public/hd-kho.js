// Hướng dẫn dùng tài khoản KHO. Một nguồn nội dung cho cả tab "Hướng dẫn" trong app và file PDF giao nhân sự.
// Ảnh chụp bằng dữ liệu giả, nằm ở /hd/kho/*.png
export const TIEU_DE = 'Hướng dẫn dùng tài khoản Kho';
export const MO_DAU = [
  'Tài khoản Kho dùng để theo dõi toàn bộ hàng trong bệnh viện: nhập hàng theo hoá đơn, xuất bán, xuất dùng, chuyển hàng sang kho mini lễ tân, xử lý phiếu đề xuất, kiểm kê, quản lý nhà cung cấp và sổ bảo hành thiết bị.',
  'Ảnh minh hoạ trong hướng dẫn này dùng dữ liệu mẫu, số liệu thật trên máy của bạn sẽ khác.',
];
export const MUC = [
  {id: 'dang-nhap', tieu: '1. Đăng nhập lần đầu', anh: ['01-dang-nhap', '02-doi-mat-khau-lan-dau'], buoc: [
    'Mở link app quản lý gửi cho bạn, gõ Tên đăng nhập và Mật khẩu tạm được cấp, bấm Đăng nhập.',
    'Lần đầu app bắt đổi mật khẩu: nhập mật khẩu mới (ít nhất 8 ký tự), nhập lại lần nữa rồi bấm "Lưu mật khẩu mới".',
    'Từ lần sau chỉ cần tên đăng nhập và mật khẩu mới.',
  ], luu: ['Không đưa mật khẩu cho người khác. Mọi thao tác trong kho đều ghi tên tài khoản của bạn.', 'Quên mật khẩu thì báo quản lý cấp lại mật khẩu tạm.']},
  {id: 'tong-quan', tieu: '2. Các mục trên màn hình', buoc: [
    'Thanh trên cùng có 5 mục lớn: Kho, Nhà cung cấp, Bảo hành, Hướng dẫn, Mật khẩu.',
    'Trong mục Kho có 8 tab nhỏ: Tồn kho, Nhập kho, Xuất kho, Kho mini lễ tân, Phiếu đề xuất, Kiểm kê, Cảnh báo hết hàng, Danh mục.',
    'Trên điện thoại, bấm nút "Tất cả" để mở đủ các mục.',
  ]},
  {id: 'ton-kho', tieu: '3. Tồn kho: xem còn bao nhiêu hàng', anh: ['03-ton-kho', '04-ton-kho-thang'], buoc: [
    'Mở Kho, tab Tồn kho. Bảng hiện mỗi món một dòng: đã nhập, xuất bán, xuất dùng, điều chỉnh, chuyển kho mini, tồn kho tổng và tồn ở kho mini lễ tân.',
    'Chọn khoảng ngày ở ô Từ, Đến rồi bấm Xem, hoặc bấm nhanh Hôm nay, Hôm qua, Tháng này. Cột Tồn kho luôn là số còn lại hiện tại.',
    'Gõ tên vào ô Tìm vật tư để lọc nhanh. Ô lọc tủ cho xem riêng từng tủ hoặc các món chưa xếp tủ.',
    'Cột Tủ: chọn Tủ 1 đến Tủ 10 để ghi món đó đang cất ở tủ nào. Chọn xong là tự lưu.',
  ], luu: ['Dòng chữ đỏ là tồn âm (xuất nhiều hơn nhập), phải kiểm tra ngay.', 'Dòng màu cam là dưới mức tối thiểu, cần đặt thêm hàng.', '4 ô số trên cùng cho biết có bao nhiêu món, bao nhiêu món sắp hết, tồn âm, cần xử lý.']},
  {id: 'lich-su', tieu: '4. Xem lịch sử và huỷ dòng nhập xuất sai', anh: ['05-lich-su-vat-tu'], buoc: [
    'Ở tab Tồn kho, bấm vào một dòng vật tư để mở lịch sử nhập, xuất của món đó.',
    'Nếu có dòng ghi sai, bấm "Huỷ" ở dòng đó và ghi lý do.',
    'Dòng đã huỷ vẫn hiện để đối chiếu nhưng không còn tính vào tồn kho. Sau đó lập lại phiếu đúng.',
  ], luu: ['Không có nút xoá phiếu. Sai ở đâu thì huỷ dòng đó kèm lý do rõ ràng.']},
  {id: 'nhap-kho', tieu: '5. Nhập kho theo hoá đơn', anh: ['06-nhap-kho'], buoc: [
    'Mở tab Nhập kho. Điền Nhà cung cấp (gõ vài chữ, app gợi ý từ danh bạ), Số hoá đơn, Ngày nhập, Tổng tiền.',
    'Tích các món có trong hoá đơn và điền số lượng từng món. Món chưa có trong danh sách thì thêm ở tab Danh mục trước.',
    'Bấm chọn Ảnh hoá đơn (bắt buộc, chọn được nhiều ảnh). Bill thanh toán có thì gắn luôn, chưa có thì gắn sau.',
    'Bấm "Lưu phiếu nhập". Phiếu hiện ở mục "Phiếu nhập gần đây": ✓ là đã có hoá đơn, ✗ là chưa có bill.',
  ], luu: ['Kho chỉ nhập hàng qua hoá đơn, không nhập phiếu tay.', 'Ảnh hoá đơn được khoá, chỉ chủ và quản lý mở xem.', 'Phiếu nào còn "Chưa có bill" thì khi có bill nhớ quay lại gắn.', 'Nhập nhầm cả phiếu thì bấm "Huỷ phiếu" ở danh sách phiếu nhập và ghi lý do, số đã nhập bị trừ khỏi tồn.']},
  {id: 'xuat-kho', tieu: '6. Xuất kho: xuất bán và xuất dùng', anh: ['07-xuat-kho'], buoc: [
    'Mở tab Xuất kho. Chọn Loại: Xuất bán (bán cho khách) hoặc Xuất dùng (dùng trong phòng khám).',
    'Xuất cho khách thì ghi Mã KH. Chọn ngày xuất.',
    'Lọc theo mục (Sản phẩm, Vật tư, Thuốc, Văn phòng, Khác) hoặc gõ tên để tìm. Tích món cần xuất và điền số lượng.',
    'Ghi chú nếu cần rồi bấm "Lưu phiếu".',
  ], luu: ['Chỉ ghi mã khách, không ghi tên hay số điện thoại khách.', 'Xuất sai thì vào Tồn kho, mở lịch sử món đó, huỷ dòng kèm lý do.']},
  {id: 'kho-mini', tieu: '7. Kho mini lễ tân', anh: ['08-kho-mini'], buoc: [
    'Kho mini là quầy hàng nhỏ ở lễ tân. Bảng cho thấy mỗi món: kho mini còn bao nhiêu, định mức nên có, kho tổng còn bao nhiêu.',
    'Đặt định mức cho từng món rồi bấm "Lưu định mức".',
    'Món thiếu so với định mức được tích sẵn số cần bù. Kiểm tra lại số lượng rồi bấm "Chuyển hàng sang kho mini". Kho tổng tự trừ, kho mini tự cộng.',
    'Lễ tân trả hàng về kho tổng thì ghi số âm ở ô số lượng chuyển.',
    'Đếm thực tế ở quầy thì điền cột Kiểm kê rồi bấm "Lưu kiểm kê kho mini".',
    'Món chưa có ở kho mini thì thêm ở phần "Thêm sản phẩm vào kho mini" phía dưới.',
  ]},
  {id: 'phieu', tieu: '8. Phiếu đề xuất: lễ tân, bác sĩ xin đồ', anh: ['09-phieu-lap', '10-phieu-cho-xuat'], buoc: [
    'Lễ tân và bác sĩ lập phiếu xin vật tư từ mẫu có sẵn. Kho cũng lập được ở tab "Lập phiếu".',
    'Mở tab "Chờ xuất" để xem các phiếu đang chờ. Số trong ngoặc là số phiếu chờ.',
    'Soạn đồ theo phiếu. Nếu đưa khác số xin thì sửa ở cột "Thực xuất".',
    'Đưa đồ xong bấm "Đã xuất đồ". Kho tự trừ đúng số thực xuất.',
    'Phiếu không làm thì bấm "Huỷ phiếu" và ghi lý do. Số đã trừ (nếu có) được cộng trả lại.',
    'Tab "Tất cả phiếu" để tra lại phiếu cũ.',
  ], luu: ['Phiếu chỉ có mã khách, không có tên hay số điện thoại khách.']},
  {id: 'kiem-ke', tieu: '9. Kiểm kê kho tổng', anh: ['11-kiem-ke'], buoc: [
    'Mở tab Kiểm kê. Đi đếm từng món thực tế trong tủ.',
    'Tích món đã đếm và điền số vào cột "Thực tế đếm". Món đã hết thì ghi 0.',
    'Bấm "Lưu kiểm kê". App tự ghi phần chênh lệch thành dòng điều chỉnh và hiện bảng Sổ, Thực tế, Lệch.',
  ], luu: ['Nên kiểm kê định kỳ (ví dụ cuối tuần hoặc cuối tháng) và khi thấy dòng tồn âm.', 'Chỉ tích món đã đếm thật, món chưa đếm để trống.']},
  {id: 'canh-bao', tieu: '10. Cảnh báo hết hàng', anh: ['12-canh-bao'], buoc: [
    'Phần trên là cài đặt nhóm Telegram nhận cảnh báo và % định mức kho mini. Bấm "Gửi thử vào nhóm" để kiểm tra bot gửi được.',
    'Danh sách "Đang dưới mức" là các món cần đặt thêm.',
    'Phần "Đặt mức tối thiểu nhanh" để sửa mức tối thiểu nhiều món một lần.',
  ]},
  {id: 'danh-muc', tieu: '11. Danh mục vật tư', anh: ['13-danh-muc'], buoc: [
    'Đây là danh sách mọi món kho quản lý.',
    'Thêm món mới ở form "Thêm vật tư": Tên, Đơn vị, Nhóm, Mục, Mức tối thiểu, rồi bấm thêm.',
    'Bấm "Sửa" ở một dòng thì form sửa hiện ở cuối trang. Món không dùng nữa thì ẩn đi, lịch sử vẫn giữ.',
  ], luu: ['Đặt tên rõ ràng, có quy cách (vd "Gạc vô trùng 10x10") để không tạo trùng món.']},
  {id: 'ncc', tieu: '12. Nhà cung cấp', anh: ['14-nha-cung-cap'], buoc: [
    'Bấm mục "Nhà cung cấp" trên thanh trên cùng.',
    'Tìm theo tên hoặc lọc theo nhóm: Trang thiết bị, Vật tư tiêu hao, Thuốc, Sản phẩm bán, Văn phòng phẩm, Sửa chữa bảo trì, Khác.',
    'Thêm nhà cung cấp: Tên (bắt buộc), mặt hàng, người liên hệ, SĐT, email, MST, địa chỉ, số tài khoản, điều khoản thanh toán, ghi chú.',
    'Mục "Tên NCC đã ghi ở hoá đơn nhưng chưa lưu": bấm vào để lưu nhanh vào danh bạ.',
    'Không hợp tác nữa thì tích "Ngừng hợp tác".',
  ], luu: ['Kho không xoá được nhà cung cấp, chỉ đánh dấu ngừng hợp tác.']},
  {id: 'bao-hanh', tieu: '13. Bảo hành thiết bị', anh: ['15-bao-hanh'], buoc: [
    'Bấm mục "Bảo hành". Bảng liệt kê từng máy: serial, vị trí, nhà cung cấp, ngày mua, ngày hết bảo hành, tình trạng.',
    'Thêm máy mới ở form "Thêm máy / hàng có bảo hành". Điền ngày mua và số tháng bảo hành thì app tự tính ngày hết.',
    'Máy hỏng, gửi sửa thì bấm "Ghi bảo hành": ghi ngày, nội dung, đổi tình trạng (Đang dùng, Đang bảo hành / sửa, Đã thanh lý).',
    'Bấm "Sửa" để cập nhật thông tin máy.',
  ], luu: ['Bot tự nhắc vào nhóm kho khi máy còn 30, 7 và 1 ngày hết bảo hành.', 'Chữ đỏ ở cột Hết bảo hành là sắp hết hạn.']},
  {id: 'mat-khau', tieu: '14. Đổi mật khẩu', anh: ['16-mat-khau'], buoc: [
    'Bấm mục "Mật khẩu", nhập mật khẩu cũ, mật khẩu mới, nhập lại rồi lưu.',
  ]},
  {id: 'hang-ngay', tieu: '15. Việc hằng ngày của kho', buoc: [
    'Đầu ngày: xem Tồn kho, xử lý dòng đỏ (tồn âm) và cam (sắp hết). Mở "Chờ xuất" xem phiếu đề xuất.',
    'Trong ngày: hàng về thì nhập ngay theo hoá đơn kèm ảnh. Xuất hàng thì lập phiếu xuất. Bù hàng cho kho mini lễ tân.',
    'Cuối ngày: kiểm tra không còn phiếu chờ xuất, gắn bill cho phiếu nhập còn thiếu.',
    'Định kỳ: kiểm kê kho tổng, cập nhật bảo hành thiết bị, đặt hàng các món dưới mức.',
  ]},
];

// Vẽ ra DOM bằng hàm h của app (không dùng HTML inline vì CSP)
export function ve(h) {
  const anh = ten => h('figure', {class: 'hd-anh'}, h('img', {src: `/hd/kho/${ten}.png`, alt: ten, loading: 'lazy'}));
  const muc = m => h('section', {class: 'card hd-muc', id: 'hd-' + m.id},
    h('h3', {text: m.tieu}),
    h('ol', {class: 'hd-buoc'}, m.buoc.map(b => h('li', {text: b}))),
    m.luu ? h('div', {class: 'hd-luu'}, h('b', {text: 'Lưu ý'}), h('ul', {}, m.luu.map(b => h('li', {text: b})))) : null,
    (m.anh || []).map(anh));
  const mucLuc = h('div', {class: 'card'}, h('h2', {text: TIEU_DE}), MO_DAU.map(p => h('p', {class: 'muted', text: p})),
    h('div', {class: 'hd-ml'}, MUC.map(m => h('button', {type: 'button', class: 'hd-ml-nut', text: m.tieu,
      onclick: () => document.getElementById('hd-' + m.id)?.scrollIntoView({behavior: 'smooth', block: 'start'})}))));
  return [mucLuc, ...MUC.map(muc)];
}
