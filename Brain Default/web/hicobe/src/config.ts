// Cấu hình chung. Sửa ở đây là cả web đổi theo.
export const SITE = {
  name: 'TiểuEva.vn',
  tagline: 'Kiến thức chăm sóc phụ khoa dễ hiểu, có nguồn, miễn phí cho chị em',
  url: 'https://tieueva.vn',
  // Kênh "Hỏi bác sĩ miễn phí": để trống thì nút tự ẩn
  zaloUrl: 'https://zalo.me/4042863376276004721',
  hotline: '',
  // Bác sĩ phụ khoa tham vấn: để trống tới khi có bác sĩ thật đồng ý. Trống thì không bài nào hiện "Tham vấn y khoa".
  doctor: { name: 'Nguyễn Thị Huệ', title: 'BSCKI', cchn: '000900/HNO-CCHN', workplace: '', photo: '/images/bs-nguyen-thi-hue.webp' },
  // Ban chuyên môn. Bài chỉ hiện tên bác sĩ khi bác sĩ đó đọc duyệt THẬT (reviewedAt + reviewer).
  doctors: {
    hue: { name: 'Nguyễn Thị Huệ', title: 'BSCKI', photo: '/images/bs-nguyen-thi-hue.webp' },
    van: { name: 'Phạm Trần Văn', title: 'BS', photo: '/images/bs-pham-tran-van.webp' },
    hang: { name: 'Phan Thị Thanh Hằng', title: 'BS', photo: '/images/bs-phan-thi-thanh-hang.webp' },
    ngoc: { name: 'Đặng Thị Hồng Ngọc', title: 'BS', photo: '/images/bs-dang-thi-hong-ngoc.webp' },
    vananh: { name: 'Đào Vân Anh', title: 'BS', photo: '/images/bs-dao-van-anh.webp' },
  },
  offerCode: 'TIEUEVA',   // mã ưu đãi bạn đọc đọc tại quầy, dùng để đối soát
  offerText: 'Ưu đãi riêng cho bạn đọc TiểuEva.vn khi đặt lịch qua web',
  email: '',
  // Group Facebook cộng đồng (để trống thì trang Cộng đồng hiện "sắp mở")
  groupUrl: '',
  // Kênh YouTube của TiểuEva.vn (để trống thì ẩn nút Đăng ký kênh)
  youtubeUrl: '',
};

export const ALL_CATEGORIES = [
  { slug: 'hieu-ve-co-the', name: 'Hiểu về cơ thể', short: 'Cơ thể nàng', desc: 'Vùng kín hoạt động thế nào, khí hư, độ pH, những điều bình thường.' },
  { slug: 'viem-nhiem-phu-khoa', name: 'Viêm nhiễm phụ khoa', short: 'Viêm nhiễm', desc: 'Nấm, viêm do vi khuẩn, trùng roi, viêm cổ tử cung: dấu hiệu và hướng xử lý.' },
  { slug: 'kinh-nguyet-noi-tiet', name: 'Kinh nguyệt và nội tiết', short: 'Kinh nguyệt', desc: 'Chu kỳ, đau bụng kinh, kinh không đều, tiền mãn kinh.', hidden: true },
  { slug: 've-sinh-cham-soc', name: 'Vệ sinh và chăm sóc', short: 'Chăm sóc', desc: 'Vệ sinh vùng kín, đồ lót, băng vệ sinh, thói quen hằng ngày.' },
  { slug: 'tre-hoa-vung-kin', name: 'Trẻ hoá vùng kín', short: 'Tân trang', desc: 'Tân trang tiểu Eva: phương pháp, ai nên làm, lợi ích và rủi ro cần biết.' },
  { slug: 'mang-thai-sau-sinh', name: 'Mang thai và sau sinh', short: 'Mẹ bầu', desc: 'Thay đổi vùng kín khi mang thai, sau sinh và lúc cho con bú.', hidden: true },
] as const;

// Chuyên mục ẩn (chủ chọn 15/12/2026): chưa có bài, không hiện menu, không tạo trang. Bỏ hidden để mở lại.
export const CATEGORIES = ALL_CATEGORIES.filter(c => !('hidden' in c && c.hidden));

export const catName = (s: string) => ALL_CATEGORIES.find(c => c.slug === s)?.name ?? s;
export const catImg = (s: string) => `/images/cat-${s}`;
export const readMin = (body = '') => Math.max(3, Math.round(body.split(/\s+/).length / 220));

// ===== Thứ tự tay cho "Cụm nổi bật" và "Đọc nhiều" =====
// Chưa có số liệu lượt xem thật, nên "Đọc nhiều" dùng thứ tự tay: bài nền tảng trước.
// Dùng slug bài (tên file trong src/content/bai-viet, bỏ .md). Slug không tồn tại sẽ bị bỏ qua.
export const POPULAR_ORDER = [
  'khi-hu-the-nao-la-binh-thuong',
  'cau-tao-vung-kin-am-ho-am-dao-co-tu-cung',
  'nam-am-dao-dau-hieu-va-cach-xu-ly',
  'ngua-vung-kin-do-dau',
  'viem-am-dao-do-vi-khuan',
  'do-ph-am-dao-la-gi',
  'loi-khuan-am-dao-lactobacillus',
  've-sinh-vung-kin-dung-cach',
  'tan-trang-tieu-eva-la-gi',
];

// Cụm nổi bật trang chủ: bài đầu = bài lớn, 4 bài sau = lưới nhỏ.
export const HOME_FEATURED = [
  'khi-hu-the-nao-la-binh-thuong',
  'nam-am-dao-dau-hieu-va-cach-xu-ly',
  'viem-am-dao-do-vi-khuan',
  've-sinh-vung-kin-dung-cach',
  'tan-trang-tieu-eva-la-gi',
];
