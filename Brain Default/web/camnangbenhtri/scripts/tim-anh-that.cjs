// Tìm ẢNH THẬT (không AI) có giấy phép dùng được: Wikimedia Commons + Openverse (Flickr...).
// Chạy: node scripts/tim-anh-that.cjs <key> "<từ khoá tiếng Anh>" [stocksnap|commons|openverse|ca-hai]  (stocksnap = ảnh CC0 chất lượng, nhiều người châu Á)
// Ra: /tmp/anh/<key>.json (danh sách có số thứ tự) và /tmp/anh/<key>.png (lưới ảnh đánh số để xem bằng mắt).
// Chọn xong thì tải bằng: node scripts/lay-anh-that.cjs <key> <số> <tên-file> [--lam-sang]
const fs = require('fs'); const { execFileSync } = require('child_process');
const [key, q, nguon = 'ca-hai'] = process.argv.slice(2);
if (!key || !q) { console.error('Cần <key> "<từ khoá>"'); process.exit(1); }
const OUT = '/tmp/anh'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (compatible; site-image-fetcher/1.0)';
const OK = [/^CC BY(-SA)? \d(\.\d)?$/i, /^CC0/i, /^Public domain$/i, /^PD/i];
const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function j(u) { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); }
async function commons() {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: q + ' filetype:bitmap',
    prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '1200', iiextmetadatafilter: 'LicenseShortName|Artist|LicenseUrl' })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  let d = await j(u); if (!d.query) { await new Promise(r => setTimeout(r, 6000)); d = await j(u); }
  if (!d.query && d.error) console.error('commons: ' + d.error.info); const pages = Object.values((d.query || {}).pages || {}).sort((a, b) => a.index - b.index);
  return pages.map(p => { const ii = (p.imageinfo || [])[0]; if (!ii) return null; const m = ii.extmetadata || {};
    const lic = strip(m.LicenseShortName && m.LicenseShortName.value);
    if (!OK.some(r => r.test(lic))) return null;
    return { nguon: 'Wikimedia Commons', title: p.title, anh: ii.thumburl || ii.url, xem: ii.thumburl || ii.url, trang: ii.descriptionurl,
      tac_gia: strip(m.Artist && m.Artist.value) || 'Không rõ', giay_phep: lic, link_giay_phep: (m.LicenseUrl && m.LicenseUrl.value) || '' };
  }).filter(Boolean);
}
async function openverse(src) {
  const u = new URL('https://api.openverse.org/v1/images/');
  Object.entries({ q, license: 'by,by-sa,cc0,pdm', page_size: '20', mature: 'false' }).forEach(([k, v]) => u.searchParams.set(k, v));
  if (src) u.searchParams.set('source', src);
  const d = await j(u);
  return (d.results || []).map(x => ({ nguon: x.source === 'flickr' ? 'Flickr' : (x.source || 'Openverse'), title: x.title, anh: x.url,
    xem: x.thumbnail || x.url, trang: x.foreign_landing_url, tac_gia: x.creator || 'Không rõ',
    giay_phep: x.license === 'pdm' ? 'Public domain' : x.license === 'cc0' ? 'CC0' : `CC ${x.license.toUpperCase()} ${x.license_version}`,
    link_giay_phep: x.license_url || '' }));
}
(async () => {
  let ds = [];
  for (const [ten, f] of [['stocksnap', () => openverse('stocksnap')], ['commons', commons], ['openverse', () => openverse()]]) {
    if (nguon === 'ca-hai' ? ten === 'stocksnap' : nguon !== ten) continue;
    try { ds = ds.concat(await f()); } catch (e) { console.error(ten + ' lỗi: ' + e.message); }
  }
  ds = ds.slice(0, 24).map((x, i) => ({ stt: i, ...x }));
  fs.writeFileSync(`${OUT}/${key}.json`, JSON.stringify(ds, null, 1));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let h = '<html><body style="margin:0;display:grid;grid-template-columns:repeat(4,360px);gap:4px;font:bold 26px sans-serif;background:#222">';
  for (const x of ds) h += `<div style="position:relative;height:240px;overflow:hidden"><img src="${esc(x.xem)}" style="width:360px;height:240px;object-fit:cover"><b style="position:absolute;left:6px;top:4px;background:#c00;color:#fff;padding:0 6px">${x.stt}</b><small style="position:absolute;left:6px;bottom:4px;background:#000a;color:#fff;font-size:12px;padding:1px 4px">${esc(x.nguon)} | ${esc(x.giay_phep)}</small></div>`;
  fs.writeFileSync(`${OUT}/${key}-sheet.html`, h + '</body></html>');
  const rows = Math.max(1, Math.ceil(ds.length / 4));
  const CH = '/home/javis/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
  try { execFileSync(CH, ['--no-sandbox', '--hide-scrollbars', '--virtual-time-budget=20000', `--window-size=1452,${rows * 244}`, `--screenshot=${OUT}/${key}.png`, `file://${OUT}/${key}-sheet.html`], { stdio: 'ignore', timeout: 90000 }); } catch {}
  console.log(`${ds.length} ảnh. Xem lưới: ${OUT}/${key}.png  danh sách: ${OUT}/${key}.json`);
  for (const x of ds) console.log(`${x.stt}. [${x.nguon}, ${x.giay_phep}] ${String(x.title).slice(0, 80)}`);
})();
