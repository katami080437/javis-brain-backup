import rss from '@astrojs/rss';
import { SITE } from '../config';
import { allPosts } from '../lib';
export async function GET(context) {
  const posts = await allPosts();
  return rss({ title: SITE.name, description: SITE.tagline, site: context.site,
    items: posts.map(p => ({ title: p.data.title, description: p.data.description, pubDate: p.data.pubDate, link: `/bai-viet/${p.id}/` })) });
}
