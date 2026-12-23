// Tải ảnh từ Wikimedia Commons, kiểm giấy phép, đổi sang .webp (rộng tối đa 1200px)
// và ghi src/data/anh-nguon.json. Chạy: node scripts/tai-anh-commons.cjs
// Danh sách ảnh: scripts/anh-commons-danh-sach.json  { "<ten-file>": { "title": "File:...", "lam_sang": bool } }
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const LIST = JSON.parse(fs.readFileSync(path.join(__dirname, 'anh-commons-danh-sach.json'), 'utf8'));
const OUT_DIR = path.join(ROOT, 'public/images/thu-vien');
const OUT_JSON = path.join(ROOT, 'src/data/anh-nguon.json');
const UA = 'Mozilla/5.0 (compatible; site-image-fetcher/1.0)';
const OK = [/^CC BY(-SA)? \d(\.\d)?$/i, /^CC0/i, /^Public domain$/i, /^PD/i];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function get(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r;
    await sleep(8000 * (i + 1));
  }
  throw new Error('fetch fail ' + url);
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  const names = Object.keys(LIST);
  const meta = {};
  for (let i = 0; i < names.length; i += 20) {
    const chunk = names.slice(i, i + 20);
    const u = new URL('https://commons.wikimedia.org/w/api.php');
    Object.entries({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '1200',
      iiextmetadatafilter: 'LicenseShortName|Artist|Credit|LicenseUrl', titles: chunk.map(n => LIST[n].title).join('|') }).forEach(([k, v]) => u.searchParams.set(k, v));
    const d = await (await get(u)).json();
    const norm = {}; (d.query.normalized || []).forEach(x => norm[x.to] = x.from);
    for (const p of Object.values(d.query.pages)) {
      const t = norm[p.title] || p.title;
      meta[t] = p;
    }
    await sleep(1500);
  }
  const old = fs.existsSync(OUT_JSON) ? JSON.parse(fs.readFileSync(OUT_JSON, 'utf8')) : {};
  const out = {};
  for (const n of names) {
    const want = LIST[n];
    const p = meta[want.title] || Object.values(meta).find(x => x.title === want.title.replace(/_/g, ' '));
    if (!p || !p.imageinfo) { console.error('KHONG THAY', want.title); continue; }
    const ii = p.imageinfo[0], m = ii.extmetadata || {};
    const lic = strip(m.LicenseShortName && m.LicenseShortName.value);
    if (!OK.some(r => r.test(lic))) { console.error('LOAI (giay phep)', want.title, lic); continue; }
    let artist = strip(m.Artist && m.Artist.value) || want.tac_gia || '';
    if (want.tac_gia) artist = want.tac_gia; // ghi đè khi Artist trên Commons trống/rối
    const file = path.join(OUT_DIR, n + '.webp');
    if (!fs.existsSync(file)) {
      // upload.wikimedia.org hay trả 429 cho ảnh gốc và cỡ thu nhỏ lạ; cỡ chuẩn (960px...) thì được.
      const tm = ii.url.split('?')[0].match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/(\w\/\w\w)\/(.+)$/);
      const cands = [];
      if (tm) for (const w of [1280, 960, 500, 330, 250]) if (!ii.width || ii.width > w) cands.push(`${tm[1]}/thumb/${tm[2]}/${tm[3]}/${w}px-${tm[3]}${/\.svg$/i.test(tm[3]) ? '.png' : ''}`);
      cands.push(ii.thumburl, ii.url);
      let buf = null;
      for (const src of cands.filter(Boolean)) {
        try { const r = await get(src, 2); buf = Buffer.from(await r.arrayBuffer()); break; } catch (e) { console.error('thu lai', src); }
      }
      if (!buf) { console.error('BO QUA (khong tai duoc)', want.title); continue; }
      await sharp(buf).flatten({ background: '#ffffff' }).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(file);
      await sleep(4000);
    }
    const md = await sharp(file).metadata();
    out[n] = {
      title: p.title,
      tac_gia: artist,
      giay_phep: lic,
      link_giay_phep: strip(m.LicenseUrl && m.LicenseUrl.value) || '',
      trang_commons: ii.descriptionurl,
      lam_sang: !!want.lam_sang,
      rong: md.width, cao: md.height,
    };
    console.log('ok', n, md.width + 'x' + md.height, lic, '|', artist.slice(0, 60));
  }
  fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2) + '\n');
  console.log('ghi', Object.keys(out).length, 'anh ->', OUT_JSON);
})();
