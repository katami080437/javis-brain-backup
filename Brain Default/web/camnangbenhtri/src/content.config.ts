import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const baiViet = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/bai-viet' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(170),
    category: z.enum(['hieu-ve-benh-tri', 'trieu-chung-chan-doan', 'dieu-tri', 'an-uong-sinh-hoat', 'phu-nu-mang-thai']),
    pubDate: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    video: z.string().optional(),
    sources: z.array(z.object({ title: z.string(), url: z.string().url() })).min(1),
    // Lời trích bác sĩ: CHỈ điền lời bác sĩ đã duyệt, không tự viết
    expertQuote: z.string().optional(),
    cover: z.string().optional(),       // tên ảnh trong public/images, không đuôi
    summary: z.array(z.string()).default([]),  // 3-5 ý tóm tắt nhanh
    // Bác sĩ duyệt THẬT (tick trong bảng Duyệt bài) mới điền ngày; không tự điền
    reviewedAt: z.coerce.date().optional(),
    // Bác sĩ nào duyệt: 'toan' (mặc định) hoặc 'dung'
    reviewer: z.enum(['toan', 'dung']).default('toan'),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

const hoiDap = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/hoi-dap' }),
  schema: z.object({
    question: z.string(),
    asker: z.string().default('Bạn đọc'),
    pubDate: z.coerce.date(),
    age: z.number().optional(),
    city: z.string().default(''),
    topic: z.string().default(''),
    answeredBy: z.string().default('Ban chuyên môn ByeTrĩ'),
    draft: z.boolean().default(false),
  }),
});

const phongKham = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/phong-kham' }),
  schema: z.object({
    name: z.string(),
    short: z.string().max(200),              // 1-2 câu giới thiệu trên thẻ
    province: z.string(),                    // vd 'Hà Nội'
    district: z.string().default(''),
    address: z.string().default(''),
    hours: z.string().default(''),
    mapUrl: z.string().default(''),
    methods: z.array(z.string()).default([]), // phương pháp điều trị
    doctors: z.array(z.object({ name: z.string(), title: z.string().default(''), note: z.string().default('') })).default([]),
    highlights: z.array(z.string()).default([]),
    image: z.string().optional(),            // tên ảnh trong public/images, không đuôi
    verified: z.boolean().default(true),     // đã thẩm định giấy phép
    priority: z.number().default(0),         // cao hơn = hiện trước
    draft: z.boolean().default(false),
  }),
});

export const collections = { 'bai-viet': baiViet, 'hoi-dap': hoiDap, 'phong-kham': phongKham };
