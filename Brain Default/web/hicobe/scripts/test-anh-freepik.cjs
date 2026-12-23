// Chạy thử anh-freepik.cjs bằng dữ liệu GIẢ (không gọi mạng, không cần key thật).
//   node scripts/test-anh-freepik.cjs
// Mọi file ghi vào thư mục tạm, không đụng vào web.
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { main } = require('./anh-freepik.cjs');

const WEB = path.resolve(__dirname, '..');
const FAKE_KEY = 'gia-lap-khong-phai-key-that';

function fakeSite() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fp-test-'));
  const root = path.join(base, 'vault/web/hicobe');
  for (const d of ['scripts', 'public/images', 'src/content/bai-viet']) fs.mkdirSync(path.join(root, d), { recursive: true });
  fs.copyFileSync(path.join(WEB, 'scripts/gan-anh-bia.cjs'), path.join(root, 'scripts/gan-anh-bia.cjs'));
  fs.symlinkSync(path.join(WEB, 'node_modules'), path.join(root, 'node_modules'));
  fs.writeFileSync(path.join(root, 'src/content/bai-viet/bai-thu.md'), '---\ntitle: "Bài thử"\npubDate: 2026-12-13\n---\nNội dung.\n');
  fs.writeFileSync(path.join(root, 'public/images/credits.json'), JSON.stringify([{ file: '*', provider: 'khác' }]));
  return { base, root, out: path.join(base, 'out'), env: { HOME: path.join(base, 'home'), FREEPIK_API_KEY: FAKE_KEY } };
}

const item = (id, title, extra = {}) => ({
  id, title, url: `https://www.freepik.com/premium-photo/${title.toLowerCase().replace(/\W+/g, '-')}_${id}.htm`,
  image: { type: 'photo', source: { url: `https://img.freepik.com/preview/${id}.jpg` } }, ...extra,
});

const SEARCH = [
  item(1, 'Vietnamese doctor consulting a woman'),
  item(2, 'Asian woman talking to doctor'),
  item(3, 'AI generated asian female doctor'),
  item(4, 'Asian woman in lingerie'),
  item(5, 'Asian woman vagina health'),
  item(6, 'Caucasian doctor with patient'),
  item(7, 'Asian nurse holding clipboard'),   // chi tiết sẽ nói là AI
  item(8, 'Asian patient in clinic'),         // chi tiết thiếu trường is_ai_generated
  item(9, 'Asian woman at reception'),        // file tải kèm prompt
  item(10, 'Flat vector asian woman', { image: { type: 'vector', source: { url: 'https://img.freepik.com/preview/10.jpg' } } }),
  item(11, 'Asian woman smiling', { url: 'https://www.freepik.com/premium-ai-image/asian-woman-smiling_11.htm' }),
  item(12, 'Asian woman resting at home'),    // link tải trỏ máy chủ lạ
  item(13, 'Asian woman reading'),            // file ảnh ghi nhãn AI bên trong
];

async function fakeFetch(calls) {
  const jpg = await sharp({ create: { width: 2000, height: 1334, channels: 3, background: '#a67' } }).jpeg().toBuffer();
  const marked = Buffer.concat([jpg, Buffer.from('digitalsourcetype/trainedAlgorithmicMedia')]);
  return async (url, init = {}) => {
    calls.push({ url, init });
    const u = new URL(url);
    const json = (data) => new Response(JSON.stringify({ data }), { status: 200 });
    if (u.hostname !== 'api.magnific.com') {
      return new Response(u.pathname.endsWith('/13.jpg') && u.hostname.startsWith('downloads') ? marked : jpg, { status: 200 });
    }
    if (u.pathname === '/v1/resources') return json(SEARCH);
    const m = u.pathname.match(/^\/v1\/resources\/(\d+)(\/download)?$/);
    const id = Number(m[1]);
    const found = SEARCH.find((x) => x.id === id);
    if (!m[2]) {
      const detail = { id, name: found.title, type: 'photo', url: found.url, is_ai_generated: false, has_prompt: false };
      if (id === 7) detail.is_ai_generated = true;
      if (id === 8) delete detail.is_ai_generated;
      return json(detail);
    }
    const file = { filename: `${id}.jpg`, url: `https://downloadscdn5.freepik.com/d/${id}.jpg` };
    if (id === 9) file.prompt = 'a woman at a reception desk';
    if (id === 12) file.url = 'https://evil.example/x.jpg';
    return json(file);
  };
}

const run = async (site, args, extra = {}) => {
  const lines = [];
  const code = await main([...args, '--out', site.out], { root: site.root, env: site.env, log: (s) => lines.push(s), ...extra });
  return { code, text: lines.join('\n'), last: lines.at(-1) };
};

const tests = {
  async 'thiếu key: báo rõ, thoát 0, không gọi mạng'() {
    const site = fakeSite();
    site.env = { HOME: site.env.HOME };
    const r = await run(site, ['tim', 'doctor consulting woman'], { fetch: () => assert.fail('không được gọi mạng') });
    assert.equal(r.code, 0);
    assert.equal(r.last, 'KET_QUA: CHUA_CO_KEY');
    assert.match(r.text, /Chưa có API key Freepik/);
    assert.match(r.text, /Pexels/);
    assert.deepEqual(fs.readdirSync(path.join(site.root, 'public/images')), ['credits.json']);
  },
  async 'đọc key từ file cấu hình; dòng để trống coi như chưa có'() {
    const site = fakeSite();
    site.env = { HOME: site.env.HOME };
    const file = path.join(site.base, 'vault/Javis/freepik.env');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'FREEPIK_API_KEY=\n');
    const none = await run(site, ['tim', 'clinic'], { fetch: () => assert.fail('không được gọi mạng') });
    assert.equal(none.last, 'KET_QUA: CHUA_CO_KEY');
    fs.writeFileSync(file, `# ghi chú\nFREEPIK_API_KEY="${FAKE_KEY}"\n`);
    const calls = [];
    const r = await run(site, ['tim', 'clinic'], { fetch: await fakeFetch(calls) });
    assert.equal(r.last, 'KET_QUA: OK');
    assert.equal(calls[0].init.headers['x-magnific-api-key'], FAKE_KEY);
  },
  async 'tìm: loại AI, nhạy cảm, người Tây, vector; ưu tiên Việt Nam; gửi đúng bộ lọc'() {
    const site = fakeSite();
    const calls = [];
    const r = await run(site, ['tim', 'doctor consulting woman'], { fetch: await fakeFetch(calls) });
    assert.equal(r.last, 'KET_QUA: OK');
    const ids = JSON.parse(fs.readFileSync(path.join(site.out, 'ung-vien.json'))).map((x) => x.id);
    assert.equal(ids[0], '1');
    assert.deepEqual([...ids].sort((a, b) => a - b), ['1', '2', '7', '8', '9', '12', '13']);
    assert.ok(fs.statSync(path.join(site.out, 'luoi.png')).size > 0);
    const q = new URL(calls[0].url).searchParams;
    assert.equal(q.get('term'), 'vietnamese doctor consulting woman');
    assert.equal(q.get('filters[ai-generated][excluded]'), '1');
    assert.equal(q.get('filters[content_type][photo]'), '1');
    assert.equal(q.get('filters[people][ethnicity]'), 'southeast-asian');
    for (const c of calls.filter((c) => !c.url.startsWith('https://api.magnific.com'))) {
      assert.equal(c.init.headers, undefined, 'không gửi key khi tải ảnh');
    }
  },
  async 'ảnh không xem trước được thì không cho chọn'() {
    const site = fakeSite();
    const good = await fakeFetch([]);
    const fetch = async (url, init) => (url.endsWith('/preview/1.jpg') ? new Response('', { status: 404 }) : good(url, init));
    const r = await run(site, ['tim', 'doctor'], { fetch });
    assert.equal(r.last, 'KET_QUA: OK');
    assert.ok(!JSON.parse(fs.readFileSync(path.join(site.out, 'ung-vien.json'))).some((x) => x.id === '1'));
    assert.equal((await run(site, ['lay', 'bai-thu', '1'], { fetch })).last, 'KET_QUA: LOI');
  },
  async 'từ khoá nhạy cảm bị chặn trước khi gọi mạng'() {
    for (const kw of ['woman vagina', 'asian woman underwear', 'khám vùng kín']) {
      const r = await run(fakeSite(), ['tim', kw], { fetch: () => assert.fail('không được gọi mạng') });
      assert.equal(r.last, 'KET_QUA: TU_KHOA_BI_CHAN', kw);
    }
  },
  async 'lấy: ảnh chụp thật được lưu đúng thư mục, gắn bìa, ghi nguồn'() {
    const site = fakeSite();
    const fetch = await fakeFetch([]);
    await run(site, ['tim', 'doctor'], { fetch });
    const r = await run(site, ['lay', 'bai-thu', '1'], { fetch });
    assert.equal(r.last, 'KET_QUA: OK', r.text);
    const big = await sharp(path.join(site.root, 'public/images/bai-thu.webp')).metadata();
    const small = await sharp(path.join(site.root, 'public/images/bai-thu-sm.webp')).metadata();
    assert.deepEqual([big.width, big.height, small.width, small.height], [1280, 720, 720, 405]);
    assert.match(fs.readFileSync(path.join(site.root, 'src/content/bai-viet/bai-thu.md'), 'utf8'), /^cover: "bai-thu"$/m);
    const credits = JSON.parse(fs.readFileSync(path.join(site.root, 'public/images/credits.json')));
    assert.deepEqual(credits.map((c) => c.file), ['bai-thu', '*']);
    assert.equal(credits[0].freepik_id, '1');
    const again = await run(site, ['tim', 'doctor'], { fetch });
    assert.doesNotMatch(again.text, /id=1 /, 'ảnh đã dùng không hiện lại');
  },
  async 'lấy: ảnh AI (mọi lớp) và link lạ bị từ chối, không ghi gì vào web'() {
    const site = fakeSite();
    const calls = [];
    const fetch = await fakeFetch(calls);
    await run(site, ['tim', 'doctor'], { fetch });
    for (const [id, want] of [['7', 'KHONG_CO_ANH'], ['8', 'KHONG_CO_ANH'], ['9', 'KHONG_CO_ANH'], ['13', 'KHONG_CO_ANH'], ['12', 'LOI'], ['3', 'LOI']]) {
      const r = await run(site, ['lay', 'bai-thu', id], { fetch });
      assert.equal(r.code, 0);
      assert.equal(r.last, `KET_QUA: ${want}`, `id ${id}: ${r.text}`);
    }
    assert.ok(!calls.some((c) => /\/(7|8)\/download/.test(c.url)), 'ảnh AI bị loại trước khi tốn lượt tải');
    assert.deepEqual(fs.readdirSync(path.join(site.root, 'public/images')), ['credits.json']);
  },
  async 'lỗi mạng / key sai: thoát 0 và không lộ key'() {
    for (const fetch of [
      async () => { throw new Error('mất mạng ' + FAKE_KEY); },
      async () => new Response('', { status: 401 }),
      async () => new Response('', { status: 429 }),
      async () => new Response('không phải json', { status: 200 }),
    ]) {
      const r = await run(fakeSite(), ['tim', 'doctor'], { fetch });
      assert.equal(r.code, 0);
      assert.equal(r.last, 'KET_QUA: LOI');
      assert.ok(!r.text.includes(FAKE_KEY));
    }
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log('ĐẠT ', name); } catch (e) { failed++; console.log('HỎNG', name, '\n', e.message); }
  }
  console.log(`${Object.keys(tests).length - failed}/${Object.keys(tests).length} bài đạt`);
  process.exitCode = failed ? 1 : 0;
})();
