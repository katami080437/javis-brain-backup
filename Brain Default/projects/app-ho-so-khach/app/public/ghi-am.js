// Ghi âm ngay trên form (chủ 27/12): tư vấn bấm Ghi âm, nói, bấm Dừng, gửi cùng phiếu.
// Không phải lưu từ app Ghi âm của iPhone sang Tệp. Âm thanh chỉ nằm trên máy tới khi gửi (mã hoá như tệp khác).
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function taoGhiAm(layMa) {
  const goc = el('div', 'ghi-am');
  const nut = el('button', 'btn phu', '🎙 Ghi âm tư vấn ngay trên form'); nut.type = 'button';
  const tt = el('div', 'm'), ds = el('div', 'ga-ds');
  goc.append(nut, tt, ds);
  const tep = [];
  let rec = null, st = null, khuc = [], bd = 0, dem = null, khoa = null;

  const veDs = () => {
    ds.replaceChildren(...tep.map((f, i) => {
      const d = el('div', 'ga-dong'), a = el('audio'); a.controls = true; a.preload = 'metadata'; a.src = URL.createObjectURL(f);
      const xoa = el('button', 'btn phu', 'Xoá'); xoa.type = 'button';
      xoa.onclick = () => { if (confirm('Xoá bản ghi âm này?')) { tep.splice(i, 1); veDs(); } };
      d.append(el('div', 'm', `🎧 ${f.name} · ${(f.size / 1e6).toFixed(1).replace('.', ',')}MB`), a, xoa); return d;
    }));
  };
  const chanThoat = e => { e.preventDefault(); e.returnValue = ''; };
  const xongGhi = () => {
    clearInterval(dem); dem = null; st?.getTracks().forEach(t => t.stop()); st = null;
    khoa?.release?.().catch(() => {}); khoa = null; removeEventListener('beforeunload', chanThoat);
    nut.textContent = '🎙 Ghi âm tư vấn ngay trên form'; nut.classList.remove('dang-ghi');
  };
  const batDau = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      tt.textContent = 'Máy này không cho ghi âm trong form. Mở form bằng Safari hoặc Chrome, hoặc lưu từ app Ghi âm vào Tệp rồi chọn tệp.'; return; }
    try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: true}}); }
    catch { tt.textContent = 'Chưa được phép dùng micro. Bấm Cho phép khi máy hỏi, hoặc vào Cài đặt > Telegram (hoặc Safari) > bật Micro, rồi bấm lại.'; return; }
    const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    rec = new MediaRecorder(st, {...(mime ? {mimeType: mime} : {}), audioBitsPerSecond: 32000});
    khuc = []; bd = Date.now();
    rec.ondataavailable = e => { if (e.data?.size) khuc.push(e.data); };
    rec.onstop = () => {
      const loai = rec.mimeType || mime || 'audio/mp4', duoi = /webm/.test(loai) ? 'webm' : 'm4a';
      const giay = Math.round((Date.now() - bd) / 1000), luc = new Date();
      const ten = `ghi-am-${(layMa() || 'KH').replace(/[^A-Z0-9]/gi, '')}-${String(luc.getHours()).padStart(2, '0')}h${String(luc.getMinutes()).padStart(2, '0')}.${duoi}`;
      const f = new File(khuc, ten, {type: loai.split(';')[0]});
      xongGhi(); rec = null;
      if (f.size < 2000) { tt.textContent = 'Bản ghi trống, ghi lại giúp.'; return; }
      tep.push(f); veDs(); tt.textContent = `Đã ghi xong ${mm(giay)}. Bản ghi sẽ gửi cùng phiếu khi bấm nút gửi.`;
    };
    rec.start(10000);
    try { khoa = await navigator.wakeLock?.request('screen'); } catch {}
    addEventListener('beforeunload', chanThoat);
    nut.textContent = '⏹ Dừng ghi âm'; nut.classList.add('dang-ghi');
    const chay = () => { tt.textContent = `🔴 Đang ghi ${mm(Math.round((Date.now() - bd) / 1000))}. Giữ màn hình sáng, không thoát form hay khoá máy khi đang ghi.`; };
    chay(); dem = setInterval(chay, 1000);
  };
  nut.onclick = () => { if (rec && rec.state !== 'inactive') rec.stop(); else batDau(); };
  // khoá máy / chuyển app: iPhone dừng micro, nên chốt phần đã ghi để không mất
  document.addEventListener('visibilitychange', () => { if (document.hidden && rec && rec.state === 'recording') { rec.stop(); } });
  return {
    el: goc, tep: () => [...tep], dangGhi: () => !!rec && rec.state !== 'inactive',
    xoa: () => { tep.length = 0; veDs(); tt.textContent = ''; },
  };
}
