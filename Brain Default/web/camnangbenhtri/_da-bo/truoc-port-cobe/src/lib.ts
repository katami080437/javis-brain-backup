import { getCollection } from 'astro:content';
export async function allPosts() {
  const posts = await getCollection('bai-viet', p => !p.data.draft);
  return posts.sort((a, b) => +(b.data.updated ?? b.data.pubDate) - +(a.data.updated ?? a.data.pubDate));
}

export async function allClinics() {
  const { getCollection } = await import('astro:content');
  return (await getCollection('phong-kham', c => !c.data.draft)).sort((a, b) => b.data.priority - a.data.priority || a.data.name.localeCompare(b.data.name, 'vi'));
}

import { POPULAR_ORDER, HOME_FEATURED } from './config';

// Chọn bài theo danh sách slug (thứ tự tay), bỏ slug không có, bỏ id nằm trong `except`, rồi bù thêm bài còn lại cho đủ n.
export function pick(posts: any[], slugs: readonly string[], n: number, except: string[] = []) {
  const out: any[] = [];
  for (const s of slugs) { const p = posts.find(x => x.id === s); if (p && !except.includes(p.id) && !out.includes(p)) out.push(p); }
  for (const p of posts) { if (out.length >= n) break; if (!except.includes(p.id) && !out.includes(p)) out.push(p); }
  return out.slice(0, n);
}
export const popular = (posts: any[], n = 5, except: string[] = []) => pick(posts, POPULAR_ORDER, n, except);
export const homeFeatured = (posts: any[]) => {
  const slugs = HOME_FEATURED.length ? HOME_FEATURED : [...posts.filter(p => p.data.featured).map(p => p.id)];
  return pick(posts, slugs, 5);
};
