// Cấu hình chung. Sửa ở đây là cả web đổi theo.
export const SITE = {
  name: 'ByeTrĩ',
  tagline: 'Cẩm nang bệnh trĩ dễ hiểu, có nguồn, miễn phí',
  url: 'https://byetri.vn',
  // Kênh "Hỏi bác sĩ miễn phí": để trống thì nút tự ẩn
  // Group Facebook cộng đồng (để trống thì trang Cộng đồng hiện "sắp mở")
  groupUrl: '',
  // Kênh YouTube (để trống thì ẩn nút Đăng ký kênh)
  youtubeUrl: 'https://www.youtube.com/@bacsitoantri?sub_confirmation=1',
  zaloUrl: 'https://zalo.me/4042863376276004721',          // vd 'https://zalo.me/0xxxxxxxxx'
  hotline: '',
  // Bác sĩ tham vấn: để trống name thì web KHÔNG hiện ô duyệt dù bài có reviewedAt
  doctor: { name: 'Đỗ Trọng Toàn', title: 'ThS.BS', cchn: '070009/CCHN-BQP', workplace: '', photo: '/images/bs-do-trong-toan.webp' },
  // Bác sĩ thứ 2 trong Ban chuyên môn (thêm 14/12/2026). Chưa có ảnh chân dung thì để trống, trang hiện chữ cái đầu.
  doctor2: { name: 'Quách Kim Dũng', title: 'ThS.BSCKII', cchn: '040149/CCHN-BQP', workplace: '', photo: '/images/bs-quach-kim-dung-v2.webp' },
  offerCode: 'CAMNANG',   // mã ưu đãi bạn đọc đọc tại quầy, dùng để đối soát
  offerText: 'Ưu đãi riêng cho bạn đọc ByeTrĩ khi đặt lịch qua web',          // vd '0387457771'
  email: '',
};

export const CATEGORIES = [
  { slug: 'hieu-ve-benh-tri', name: 'Hiểu về bệnh trĩ', short: 'Hiểu về trĩ', desc: 'Bệnh trĩ là gì, vì sao bị, các loại và các độ.' },
  { slug: 'trieu-chung-chan-doan', name: 'Triệu chứng và chẩn đoán', short: 'Triệu chứng', desc: 'Dấu hiệu nhận biết, khi nào cần đi khám, phân biệt với bệnh khác.' },
  { slug: 'dieu-tri', name: 'Điều trị', short: 'Điều trị', desc: 'Từ chăm sóc tại nhà đến thủ thuật, phẫu thuật.' },
  { slug: 'an-uong-sinh-hoat', name: 'Ăn uống và sinh hoạt', short: 'Ăn uống', desc: 'Chất xơ, nước, thói quen đi vệ sinh, vận động.' },
  { slug: 'phu-nu-mang-thai', name: 'Mang thai và sau sinh', short: 'Mẹ bầu', desc: 'Trĩ khi mang thai, sau sinh và lúc cho con bú.' },
] as const;

export const catName = (s: string) => CATEGORIES.find(c => c.slug === s)?.name ?? s;
export const catImg = (s: string) => `/images/cat-${s}`;
export const readMin = (body = '') => Math.max(3, Math.round(body.split(/\s+/).length / 220));

// ===== Thứ tự tay cho "Cụm nổi bật" và "Đọc nhiều" =====
// CHƯA CÓ số liệu lượt xem thật (web chưa gắn analytics), nên "Đọc nhiều" dùng thứ tự tay dưới đây:
// bài nền tảng trước. Khi có số liệu, sắp lại danh sách này theo lượt xem (hoặc thay bằng dữ liệu analytics).
// Dùng slug bài (tên file trong src/content/bai-viet, bỏ .md). Slug không tồn tại sẽ bị bỏ qua.
export const POPULAR_ORDER = [
  'benh-tri-la-gi',
  'dau-hieu-benh-tri-khi-nao-can-di-kham',
  'cac-phuong-phap-dieu-tri-benh-tri',
  'bi-tri-nen-an-gi-kieng-gi',
  'nguyen-nhan-benh-tri-10-thoi-quen-hang-ngay',
  'tri-co-tu-khoi-khong',
  'tri-hon-hop-la-gi',
  'bien-chung-benh-tri-de-lau',
];

// Cụm nổi bật trang chủ: bài đầu = bài lớn, 4 bài sau = lưới nhỏ. Để trống thì tự lấy bài có featured: true rồi bài mới nhất.
export const HOME_FEATURED = [
  'benh-tri-la-gi',
  'dau-hieu-benh-tri-khi-nao-can-di-kham',
  'cac-phuong-phap-dieu-tri-benh-tri',
  'bi-tri-nen-an-gi-kieng-gi',
  'tri-co-tu-khoi-khong',
];
