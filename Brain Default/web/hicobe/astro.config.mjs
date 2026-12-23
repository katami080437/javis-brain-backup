import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkHinhYKhoa from './src/plugins/remark-hinh-y-khoa.mjs';

// Đổi SITE_URL khi đã mua tên miền
export default defineConfig({
  site: 'https://tieueva.vn',
  integrations: [sitemap()],
  trailingSlash: 'always',
  // Hình minh hoạ trong bài: chú thích + nguồn Wikimedia Commons, ảnh lâm sàng làm mờ mặc định
  markdown: { remarkPlugins: [remarkHinhYKhoa] },
});
