# Hi Cô Bé (hicobe.vn)

Web tĩnh Astro, chia sẻ kiến thức chăm sóc phụ khoa miễn phí (nhân bản từ web camnangbenhtri). Bác sĩ chỉ cài cắm nhẹ (trang Ban chuyên môn, mục Hỏi đáp, lời trích đã duyệt, nút "Hỏi bác sĩ").

## Chạy
- `npm run build` tạo web ở `dist/`
- `npm run dev` xem thử trên máy

## Sửa cấu hình
`src/config.ts`: tên web, URL, `zaloUrl`, `hotline` (để trống thì nút "Hỏi bác sĩ" tự ẩn).
Đổi tên miền: sửa thêm `astro.config.mjs` (site) và `public/robots.txt`.

## Thêm bài
Tạo file `src/content/bai-viet/<slug>.md` với frontmatter: title, description (<=170 ký tự), category, pubDate, tags, sources (>=1), expertQuote (chỉ điền lời bác sĩ đã duyệt).
Chủ đề lấy từ `ke-hoach/chu-de.md`.

## Hỏi đáp
File `src/content/hoi-dap/<slug>.md`: question, asker, pubDate, answeredBy. Thân bài là câu trả lời.

## Đưa lên mạng (khi có tên miền)
Đẩy lên GitHub, nối Cloudflare Pages: build `npm run build`, output `dist`. Trỏ tên miền về Cloudflare.
Sau đó vòng đăng bài hằng ngày chỉ cần thêm file .md, commit, push là web tự cập nhật.

## Bản xem thử (chưa có tên miền)
`npm run xem-thu` rồi mở https://javis.srv2143864.hstgr.cloud/s/hicobe/
Link chia sẻ công khai của Javis (trang Chia sẻ), có gắn noindex để Google không lấy. Thu hồi ở trang Chia sẻ khi lên tên miền thật.
