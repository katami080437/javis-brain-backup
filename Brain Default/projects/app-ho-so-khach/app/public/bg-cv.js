// Tab Công việc (chủ 29/12): lead giao việc + hạn chót cho nhân sự của mình, nhân sự báo tiến độ / xin gia hạn.
// Bot nhắn riêng khi được giao, sắp tới hạn, quá hạn; lead duyệt gia hạn ngay trên tab này.
export function moCongViec({el, h, api, dl}) {
  const gio = t => new Intl.DateTimeFormat('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'}).format(t);
  const oHan = t => { const d = new Date(t + 7 * 3600e3); return d.toISOString().slice(0, 16); };
  const conLai = (han, bg) => {
    const ms = han - bg, a = Math.abs(ms), ngay = Math.floor(a / 864e5), g = Math.floor(a % 864e5 / 3600e3), p = Math.floor(a % 3600e3 / 60e3);
    const s = ngay ? `${ngay} ngày ${g} giờ` : g ? `${g} giờ ${p} phút` : `${p} phút`;
    return ms < 0 ? `quá hạn ${s}` : `còn ${s}`;
  };
  const mau = (v, bg) => v.tt === 'xong' ? '#2e7d32' : v.tt === 'huy' ? '#9e9e9e' : v.han < bg ? '#c62828' : v.han - bg < 864e5 ? '#ef6c00' : '#1565c0';
  const nhan = (v, bg) => v.tt === 'xong' ? (v.xong_luc > v.han ? 'Xong (trễ hạn)' : 'Hoàn thành') : v.tt === 'huy' ? 'Đã huỷ' : v.gh_han ? 'Chờ duyệt gia hạn' : v.han < bg ? 'Quá hạn' : 'Đang làm';
  const LOAI = {loi: '🔔 Bot nhắc trên nhóm, ghi lỗi', giao: 'Giao việc', tien_do: 'Báo tiến độ', xong: 'Báo xong', xin_gh: 'Xin gia hạn', duyet_gh: 'Duyệt gia hạn', tu_choi_gh: 'Không duyệt gia hạn', huy: 'Huỷ việc', mo_lai: 'Mở lại', sua: 'Sửa việc', them_tep: 'Thêm tệp'};
  const thanh = (pt, c) => h('div', {style: 'height:10px;background:#e8eef6;border-radius:6px;overflow:hidden;margin:8px 0 4px'}, h('div', {style: `height:100%;width:${pt}%;background:${c};transition:width .3s`}));
  const chip = (t, c) => h('span', {style: `display:inline-block;font-size:12.5px;font-weight:600;color:${c};border:1px solid ${c};border-radius:999px;padding:1px 9px;margin-right:6px`, text: t});
  const nhatKy = v => {
    if (!v.nk?.length) return null;
    const d = h('details', {style: 'margin-top:8px'}, h('summary', {class: 'm', style: 'cursor:pointer', text: `Lịch sử (${v.nk.length})`}));
    for (const n of v.nk) d.append(h('div', {style: 'border-left:3px solid #dde5ef;padding:4px 0 4px 10px;margin:6px 0;font-size:14px'},
      h('div', {class: 'm', text: `${gio(n.luc)} · ${n.ai || ''} · ${LOAI[n.loai] || n.loai}${n.tien_do != null && ['tien_do', 'xong'].includes(n.loai) ? ' · ' + n.tien_do + '%' : ''}`}), n.nd ? h('div', {style: 'white-space:pre-wrap', text: n.nd}) : null));
    return d;
  };
  // tệp đính kèm (chủ 29/12): ảnh nén còn ~1800px, tệp khác giữ nguyên, tối đa 15MB/tệp
  const docTep = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('Không đọc được ' + f.name)); r.readAsDataURL(f); });
  async function nenTep(f) {
    if (f.size > 15e6) throw new Error(`Tệp "${f.name}" nặng quá 15MB`);
    if (!/^image\/(jpeg|png|webp|heic|heif)/.test(f.type) || f.size < 700e3) return docTep(f);
    try {
      const bm = await createImageBitmap(f), tl = Math.min(1, 1800 / Math.max(bm.width, bm.height));
      const c = document.createElement('canvas'); c.width = Math.round(bm.width * tl); c.height = Math.round(bm.height * tl);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
    } catch { return docTep(f); }
  }
  const goiTep = async files => { const ra = []; for (const f of files || []) ra.push({ten: f.name, mime: f.type, data: await nenTep(f)}); return ra; };
  const oChonTep = () => h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,video/*,audio/*', style: 'display:block;margin:4px 0'});
  const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  const icon = m => /^image\//.test(m) ? '🖼️' : /pdf/.test(m) ? '📄' : /sheet|excel|csv/.test(m) ? '📊' : /word|document/.test(m) ? '📝' : /video/.test(m) ? '🎬' : /audio/.test(m) ? '🎧' : '📎';
  async function moTep(t, nut) {
    const cu = nut.textContent; nut.textContent = 'Đang tải...';
    try {
      const r = await api('GET', '/cv/tep/' + t.id), b = await (await fetch(r.data)).blob(), u = URL.createObjectURL(b);
      if (/^image\//.test(r.mime)) {
        const lop = h('div', {style: 'position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px', onclick: e => { if (e.target === lop) lop.remove(); }},
          h('img', {src: u, style: 'max-width:100%;max-height:85vh;border-radius:8px;background:#fff'}),
          h('div', {style: 'margin-top:10px;display:flex;gap:8px'}, h('a', {href: u, download: r.ten, class: 'btn', text: 'Tải về'}), h('button', {type: 'button', class: 'btn phu', text: 'Đóng', onclick: () => lop.remove()})));
        document.body.append(lop);
      } else { const a = h('a', {href: u, download: r.ten, target: '_blank'}); document.body.append(a); a.click(); a.remove(); }
    } catch (e) { alert(e.message); } finally { nut.textContent = cu; }
  }
  const dsTep = v => v.tep?.length ? h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'}, v.tep.map(t => {
    const b = h('button', {type: 'button', title: `${t.ai || ''} · ${gio(t.luc)}`, style: 'border:1px solid #c9d6e6;background:#f5f9ff;border-radius:8px;padding:5px 10px;font:inherit;font-size:13.5px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', text: `${icon(t.mime)} ${t.ten} (${kb(t.size)})`});
    b.onclick = () => moTep(t, b); return b;
  })) : null;
  const guiNut = (nut, loi, fn) => async () => { nut.disabled = true; loi.textContent = ''; try { await fn(); await ve(); } catch (e) { loi.textContent = e.message; nut.disabled = false; } };

  // thẻ việc của nhân sự (mình được giao)
  function theToi(v, bg) {
    const c = mau(v, bg), the = h('div', {class: 'the', id: 'cv-' + v.id, style: `border-left:5px solid ${c}`});
    the.append(h('div', {}, chip(nhan(v, bg), c), v.loai === 'nhac' ? chip('HCNS nhắc', '#6a1b9a') : null, v.tt === 'lam' && v.bac ? chip(['', 'Đã nhắc quá hạn 1', 'Đã nhắc quá hạn 2', 'Đã báo lead', 'Đã ghi lỗi'][v.bac] || '', '#c62828') : null, v.tt === 'lam' ? h('span', {class: 'm', text: conLai(v.han, bg)}) : null),
      h('h3', {style: 'margin:8px 0 2px', text: v.tieu_de}), v.mo_ta ? h('div', {style: 'white-space:pre-wrap;margin:4px 0', text: v.mo_ta}) : null,
      h('div', {class: 'm', text: `${v.loai === 'nhac' ? 'HCNS nhắc' : 'Giao bởi'} ${v.giao_ten || 'lead'} · hạn chót ${gio(v.han)}${v.han_goc && v.han_goc !== v.han ? ` (hạn đầu ${gio(v.han_goc)})` : ''}`}),
      dsTep(v), thanh(v.tien_do, c), h('div', {class: 'm', text: `Tiến độ ${v.tien_do}%`}));
    if (v.gh_han) the.append(h('div', {class: 'm', style: 'margin-top:6px;color:#8a5a00', text: `Đã xin dời tới ${gio(v.gh_han)}, chờ lead duyệt.`}));
    if (v.tt === 'lam' && !dl.soat) {
      const loi = h('div', {class: 'loi'});
      const so = h('b', {text: v.tien_do + '%'}), keo = h('input', {type: 'range', min: 0, max: 100, step: 10, value: v.tien_do, style: 'width:100%', oninput: () => { so.textContent = keo.value + '%'; }});
      const nd = h('textarea', {rows: 2, placeholder: 'Đã làm được gì, vướng gì (lead đọc được)'}), tepBc = oChonTep();
      const nutBc = h('button', {type: 'button', class: 'btn', text: 'Báo tiến độ'});
      nutBc.onclick = guiNut(nutBc, loi, async () => api('POST', '/cv/bc', {id: v.id, tien_do: +keo.value, nd: nd.value, tep: await goiTep(tepBc.files)}));
      const nutXong = h('button', {type: 'button', class: 'btn phu', style: 'margin-left:8px', text: '✅ Báo xong'});
      nutXong.onclick = guiNut(nutXong, loi, async () => { if (!confirm('Báo việc này đã HOÀN THÀNH?')) throw new Error(''); await api('POST', '/cv/bc', {id: v.id, tien_do: 100, nd: nd.value, tep: await goiTep(tepBc.files)}); });
      const khoiBc = h('div', {style: 'margin-top:10px'}, h('label', {class: 'o'}, 'Tiến độ ', so), keo, nd, h('label', {class: 'o', text: 'Đính kèm kết quả (ảnh, file, không bắt buộc)'}), tepBc, h('div', {style: 'margin-top:8px'}, nutBc, nutXong));
      the.append(khoiBc);
      if (!v.gh_han) {
        const hanMoi = h('input', {type: 'datetime-local', value: oHan(Math.max(v.han, bg) + 864e5), style: 'width:100%;font:inherit;padding:10px;border:1.5px solid #a9bfdc;border-radius:10px'});
        const ly = h('textarea', {rows: 2, placeholder: 'Lý do cần thêm thời gian'}), nutGh = h('button', {type: 'button', class: 'btn phu', text: 'Gửi xin gia hạn'});
        nutGh.onclick = guiNut(nutGh, loi, () => api('POST', '/cv/xin-gh', {id: v.id, han: hanMoi.value, ly: ly.value}));
        the.append(h('details', {style: 'margin-top:10px'}, h('summary', {style: 'cursor:pointer;color:#1565c0;font-weight:600', text: 'Xin gia hạn'}), h('label', {class: 'o', text: 'Hạn mới đề nghị'}), hanMoi, h('label', {class: 'o', text: 'Lý do'}), ly, h('div', {style: 'margin-top:8px'}, nutGh)));
      }
      the.append(loi);
    }
    the.append(nhatKy(v));
    return the;
  }

  // thẻ việc lead đã giao
  function theGiao(v, bg) {
    const c = mau(v, bg), the = h('div', {class: 'the', id: 'cv-' + v.id, style: `border-left:5px solid ${c};padding:14px 16px`}), loi = h('div', {class: 'loi'});
    the.append(h('div', {}, chip(nhan(v, bg), c), v.loai === 'nhac' ? chip('HCNS nhắc', '#6a1b9a') : null, v.tt === 'lam' && v.bac ? chip(['', 'Đã nhắc quá hạn 1', 'Đã nhắc quá hạn 2', 'Đã báo lead', 'Đã ghi lỗi'][v.bac] || '', '#c62828') : null, v.tt === 'lam' ? h('span', {class: 'm', text: conLai(v.han, bg)}) : null),
      h('div', {style: 'font-weight:700;margin:6px 0 2px', text: v.tieu_de}), v.mo_ta ? h('div', {class: 'm', style: 'white-space:pre-wrap', text: v.mo_ta}) : null,
      h('div', {class: 'm', text: `Hạn ${gio(v.han)}${v.han_goc && v.han_goc !== v.han ? ` (đầu ${gio(v.han_goc)})` : ''}`}), dsTep(v), thanh(v.tien_do, c), h('div', {class: 'm', text: `Tiến độ ${v.tien_do}%`}));
    if (dl.soat) return the.append(nhatKy(v)), the;
    if (v.gh_han) {
      const ghi = h('input', {type: 'text', placeholder: 'Ghi chú cho nhân sự (không bắt buộc)'});
      const ok = h('button', {type: 'button', class: 'btn', text: 'Duyệt'}), ko = h('button', {type: 'button', class: 'btn phu', style: 'margin-left:8px', text: 'Không duyệt'});
      ok.onclick = guiNut(ok, loi, () => api('POST', '/cv/duyet-gh', {id: v.id, ok: true, ghi: ghi.value}));
      ko.onclick = guiNut(ko, loi, () => api('POST', '/cv/duyet-gh', {id: v.id, ok: false, ghi: ghi.value}));
      the.append(h('div', {style: 'background:#fff8e1;border:1px solid #f0d58a;border-radius:10px;padding:10px;margin-top:10px'},
        h('b', {text: `Xin gia hạn tới ${gio(v.gh_han)}`}), h('div', {style: 'white-space:pre-wrap;margin:4px 0', text: 'Lý do: ' + (v.gh_ly || '')}), ghi, h('div', {style: 'margin-top:8px'}, ok, ko)));
    }
    if (v.tt === 'lam') {
      const tieu = h('input', {type: 'text', value: v.tieu_de}), mo = h('textarea', {rows: 2}); mo.value = v.mo_ta || '';
      const han = h('input', {type: 'datetime-local', value: oHan(v.han), style: 'width:100%;font:inherit;padding:10px;border:1.5px solid #a9bfdc;border-radius:10px'});
      const luu = h('button', {type: 'button', class: 'btn', text: 'Lưu'}), huy = h('button', {type: 'button', class: 'btn phu', style: 'margin-left:8px;color:#c62828;border-color:#c62828', text: 'Huỷ việc'});
      luu.onclick = guiNut(luu, loi, () => api('POST', '/cv/sua', {id: v.id, tieu_de: tieu.value, mo_ta: mo.value, han: han.value}));
      huy.onclick = guiNut(huy, loi, async () => { if (!confirm('Huỷ việc này? Bot sẽ báo nhân sự.')) throw new Error(''); await api('POST', '/cv/sua', {id: v.id, huy: true}); });
      const tepThem = oChonTep(), nutThem = h('button', {type: 'button', class: 'btn phu', text: 'Gửi thêm tệp'});
      nutThem.onclick = guiNut(nutThem, loi, async () => { const tep = await goiTep(tepThem.files); if (!tep.length) throw new Error('Chọn tệp trước'); await api('POST', '/cv/them-tep', {id: v.id, tep}); });
      the.append(h('details', {style: 'margin-top:8px'}, h('summary', {style: 'cursor:pointer;color:#1565c0;font-weight:600', text: '📎 Gửi thêm tệp'}), tepThem, nutThem));
      the.append(h('details', {style: 'margin-top:8px'}, h('summary', {style: 'cursor:pointer;color:#1565c0;font-weight:600', text: 'Sửa / đổi hạn / huỷ'}), h('label', {class: 'o', text: 'Tên việc'}), tieu, h('label', {class: 'o', text: 'Mô tả'}), mo, h('label', {class: 'o', text: 'Hạn chót'}), han, h('div', {style: 'margin-top:8px'}, luu, huy)));
    } else {
      const han = h('input', {type: 'datetime-local', value: oHan(bg + 864e5), style: 'width:100%;font:inherit;padding:10px;border:1.5px solid #a9bfdc;border-radius:10px'}), ghi = h('input', {type: 'text', placeholder: 'Cần làm lại gì'});
      const mo = h('button', {type: 'button', class: 'btn phu', text: 'Mở lại việc'});
      mo.onclick = guiNut(mo, loi, () => api('POST', '/cv/sua', {id: v.id, mo_lai: true, han: han.value, ghi: ghi.value}));
      the.append(h('details', {style: 'margin-top:8px'}, h('summary', {style: 'cursor:pointer;color:#1565c0;font-weight:600', text: 'Chưa đạt, mở lại'}), h('label', {class: 'o', text: 'Hạn mới'}), han, ghi, h('div', {style: 'margin-top:8px'}, mo)));
    }
    the.append(loi, nhatKy(v));
    return the;
  }

  function khungGiao(nv, bg, r0) {
    const loi = h('div', {class: 'loi'}), tick = new Map(), oLb = new Map();
    const pill = x => { const c = h('input', {type: 'checkbox'}); tick.set(x.ten, c);
      const lb = h('label', {style: 'display:inline-flex;align-items:center;gap:6px;border:1px solid #c9d6e6;border-radius:999px;padding:6px 12px;background:#fff;cursor:pointer'}, c, x.ten, x.tg ? null : h('small', {class: 'm', text: '(chưa gắn bot)'}));
      oLb.set(x.ten, lb); return lb; };
    const hop = () => h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin:4px 0'});
    const daoChon = ds => { const cs = ds.filter(x => !tick.get(x.ten).disabled && oLb.get(x.ten).style.display !== 'none').map(x => tick.get(x.ten)); const het = cs.every(c => c.checked); for (const c of cs) c.checked = !het; demChon(); };
    const dem = h('span', {class: 'm'}), demChon = () => { dem.textContent = ` · đã chọn ${[...tick.values()].filter(c => c.checked).length}`; };
    // HCNS + CEO (chủ 29/12): danh sách cả công ty, gom theo bộ phận, có ô tìm và nút chọn cả bộ phận
    const laHcns = !!r0.hcns, laCty = laHcns || !!r0.ceo, theoPb = new Map();
    if (laCty) for (const x of nv) { const k = x.cty ? x.pb : `${x.pb} (nhóm của bạn)`; if (!theoPb.has(k)) theoPb.set(k, []); theoPb.get(k).push(x); }
    const ds = laCty ? h('div', {}, [...theoPb].sort((a, b) => (b[0].includes('nhóm của bạn') - a[0].includes('nhóm của bạn')) || a[0].localeCompare(b[0], 'vi')).map(([pb, xs]) =>
      h('details', {open: theoPb.size <= 3, style: 'border:1px solid #e1e8f0;border-radius:10px;padding:6px 10px;margin:6px 0;background:#fafcff', 'data-pb': pb},
        h('summary', {style: 'cursor:pointer;font-weight:600'}, `${pb} (${xs.length}) `, h('button', {type: 'button', class: 'btn phu', style: 'padding:2px 8px;font-size:12.5px;margin-left:6px', text: 'Chọn cả bộ phận', onclick: e => { e.preventDefault(); daoChon(xs); }})),
        (() => { const b = hop(); b.append(...xs.map(pill)); return b; })())))
      : (() => { const b = hop(); b.append(...nv.map(pill)); return b; })();
    ds.addEventListener('change', demChon);
    const tim = laCty ? h('input', {type: 'search', placeholder: 'Tìm tên nhân sự...', style: 'margin:4px 0'}) : null;
    if (tim) tim.oninput = () => { const k = tim.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
      for (const [t, lb] of oLb) lb.style.display = !k || t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').includes(k) ? '' : 'none';
      if (k) for (const d of ds.querySelectorAll('details')) { const co = [...d.querySelectorAll('label')].some(lb => lb.style.display !== 'none'); d.style.display = co ? '' : 'none'; d.open = co; }
      else for (const d of ds.querySelectorAll('details')) d.style.display = ''; };
    const tatCa = h('button', {type: 'button', class: 'btn phu', style: 'padding:4px 10px;font-size:13px', text: laCty ? 'Chọn / bỏ cả công ty' : 'Chọn tất cả', onclick: () => { const het = [...tick.values()].every(c => c.checked); for (const c of tick.values()) c.checked = !het; demChon(); }});
    const tieu = h('input', {type: 'text', placeholder: laHcns ? 'VD: Bổ sung bản sao CCCD và sổ hộ khẩu' : 'VD: Gọi lại 20 khách hẹn tuần trước'}), mo = h('textarea', {rows: 3, placeholder: laHcns ? 'Cần nộp gì, nộp cho ai, ở đâu' : 'Yêu cầu cụ thể, kết quả cần đạt'});
    const MAU = ['Bổ sung giấy tờ hồ sơ nhân sự còn thiếu', 'Ký hợp đồng / phụ lục hợp đồng', 'Cập nhật thông tin cá nhân, số tài khoản', 'Nộp giấy khám sức khoẻ', 'Đọc và xác nhận thông báo mới'];
    const mau = laHcns ? h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin:4px 0'}, MAU.map(t => h('button', {type: 'button', class: 'btn phu', style: 'padding:3px 10px;font-size:13px', text: t, onclick: () => { tieu.value = t; tieu.focus(); }}))) : null;
    const han = h('input', {type: 'datetime-local', value: oHan(bg + 864e5), style: 'width:100%;font:inherit;padding:10px;border:1.5px solid #a9bfdc;border-radius:10px'});
    const tepGiao = oChonTep(), nut = h('button', {type: 'button', class: 'btn', style: 'margin-top:12px', text: 'Giao việc'});
    nut.onclick = guiNut(nut, loi, async () => {
      const nhan = [...tick].filter(([, c]) => c.checked).map(([t]) => t);
      if (!nhan.length) throw new Error('Chọn ít nhất 1 nhân sự'); nut.textContent = 'Đang gửi...';
      let r; try { r = await api('POST', '/cv/giao', {nhan, tieu_de: tieu.value, mo_ta: mo.value, han: han.value, tep: await goiTep(tepGiao.files)}); } finally { nut.textContent = 'Giao việc'; }
      const chua = r.ra.filter(x => !x.bot).map(x => x.ten);
      if (chua.length) alert(`Đã giao. ${chua.join(', ')} chưa gắn Telegram nên bot chưa nhắn được, nhắc họ mở form xem tab Công việc.`);
    });
    // soát: hiện đúng khung lead thấy nhưng khoá lại (chủ 29/12 tìm không thấy chỗ giao)
    const soat = dl.soat ? h('p', {style: 'background:#fff8e1;border:1px solid #f0d58a;border-radius:8px;padding:8px 10px;color:#8a5a00', text: `Đây là khung lead dùng để giao việc. Đang soát nên khoá lại; ${r0.ten} mở form trên Telegram (tab Giao việc) là giao được.`}) : null;
    if (dl.soat) queueMicrotask(() => { for (const x of [...tick.values(), tieu, mo, han, tepGiao, nut, tatCa, ...(mau ? mau.children : [])]) x.disabled = true; });
    const ghiChu = laHcns ? h('p', {class: 'm', style: 'margin:4px 0', text: 'Nhắc việc phụ cho mọi nhân sự (thiếu giấy tờ, ký hợp đồng, xác nhận thông báo...). Bot nhắn riêng từng người: nhắc trước hạn 3 tiếng, quá hạn 1 và 2 ngày nhắc lại, quá 3 ngày nhờ lead hỗ trợ, quá 4 ngày nhắc trên nhóm và ghi lỗi. Duyệt gia hạn thì nhắc lại theo hạn mới.'}) : null;
    return h('details', {class: 'the', open: true}, h('summary', {style: 'cursor:pointer;font-weight:700;font-size:17px', text: r0.ceo ? '➕ Giao việc toàn công ty' : laHcns ? '➕ Giao việc / nhắc nhân sự' : '➕ Giao việc mới'}), soat, ghiChu,
      nv.length ? [h('label', {class: 'o'}, 'Giao cho ', tatCa, dem), tim, ds, h('label', {class: 'o', text: laHcns ? 'Tên việc (bấm mẫu cho nhanh)' : 'Tên việc'}), mau, tieu, h('label', {class: 'o', text: 'Mô tả (không bắt buộc)'}), mo, h('label', {class: 'o', text: 'Hạn chót'}), han, h('label', {class: 'o', text: 'Tệp đính kèm (ảnh, PDF, Word, Excel..., không bắt buộc)'}), tepGiao, nut, loi]
        : h('p', {class: 'm', text: 'Chưa có nhân sự nào trong nhóm của bạn có link form.'}));
  }

  // Bảng danh sách việc (chủ 29/12): nhìn một lượt việc, người nhận, deadline, tiến độ, gia hạn, lý do. Luôn hiện, kể cả khi trống.
  function bangDs(ds, bg, laLead) {
    const td = (x, st = '') => h('td', {style: 'padding:8px 10px;border-bottom:1px solid #e6edf5;vertical-align:top;' + st}, x);
    const nhoNk = (v, loai) => (v.nk || []).filter(n => loai.includes(n.loai));
    const cuoi = (v, loai) => nhoNk(v, loai).sort((a, b) => b.luc - a.luc)[0];
    const LOC = [['tat', 'Tất cả', () => true], ['lam', 'Đang làm', v => v.tt === 'lam'], ['qua', 'Quá hạn', v => v.tt === 'lam' && v.han < bg],
      ['gh', 'Xin gia hạn', v => !!v.gh_han || nhoNk(v, ['xin_gh']).length > 0], ['xong', 'Xong / huỷ', v => v.tt !== 'lam']];
    let loc = 'tat';
    const than = h('tbody'), nutLoc = h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'});
    const cot = ['#', 'Công việc', ...(laLead ? ['Người nhận'] : ['Người giao']), 'Giao lúc', 'Deadline', 'Tiến độ', 'Gia hạn', 'Lý do / ghi chú', 'Trạng thái'];
    const nhayToi = v => { const t = document.getElementById('cv-' + v.id); if (!t) return; for (let p = t.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; t.scrollIntoView({behavior: 'smooth', block: 'center'}); t.style.boxShadow = '0 0 0 3px #90caf9'; setTimeout(() => { t.style.boxShadow = ''; }, 1600); };
    const veThan = () => {
      const f = LOC.find(x => x[0] === loc)[2], hang = ds.filter(f);
      for (const b of nutLoc.children) { const on = b.dataset.k === loc; b.style.background = on ? '#1565c0' : '#fff'; b.style.color = on ? '#fff' : '#1565c0'; }
      if (!hang.length) return than.replaceChildren(h('tr', {}, h('td', {colspan: cot.length, class: 'm', style: 'padding:14px 10px;text-align:center', text: ds.length ? 'Không có việc nào ở mục này.' : (laLead ? 'Chưa có việc nào. Giao việc ở khung trên, mỗi việc sẽ thành một dòng ở đây.' : 'Chưa có việc nào được giao.')})));
      than.replaceChildren(...hang.map((v, i) => {
        const c = mau(v, bg), xin = cuoi(v, ['xin_gh']), bc = cuoi(v, ['tien_do', 'xong']), duyet = nhoNk(v, ['duyet_gh']).length, tuChoi = nhoNk(v, ['tu_choi_gh']).length;
        const gh = v.gh_han ? h('div', {style: 'color:#ef6c00;font-weight:600', text: `Xin dời tới ${gio(v.gh_han)} (chờ duyệt)`})
          : duyet || tuChoi ? h('div', {}, duyet ? h('div', {text: `Đã gia hạn ${duyet} lần`}) : null, tuChoi ? h('div', {class: 'm', text: `Bị từ chối ${tuChoi} lần`}) : null)
          : h('span', {class: 'm', text: '-'});
        const ly = v.gh_han ? (v.gh_ly || '') : xin?.nd || '';
        const tr = h('tr', {style: 'cursor:pointer', onclick: () => nhayToi(v), title: 'Bấm để mở chi tiết việc'},
          td(String(i + 1), 'color:#6b7a8c'),
          td([h('div', {style: 'font-weight:700', text: v.tieu_de + (v.tep?.length ? `  📎${v.tep.length}` : '')}), v.mo_ta ? h('div', {class: 'm', style: 'font-size:13px;white-space:pre-wrap;max-width:280px', text: v.mo_ta.length > 120 ? v.mo_ta.slice(0, 120) + '…' : v.mo_ta}) : null], 'min-width:180px'),
          td(laLead ? (v.nhan_ten || '') : (v.giao_ten || 'lead'), 'white-space:nowrap'),
          td(gio(v.tao_luc), 'white-space:nowrap'),
          td([h('div', {style: `font-weight:600;color:${v.tt === 'lam' && v.han < bg ? '#c62828' : 'inherit'}`, text: gio(v.han)}), v.tt === 'lam' ? h('div', {class: 'm', style: 'font-size:13px', text: conLai(v.han, bg)}) : null, v.han_goc && v.han_goc !== v.han ? h('div', {class: 'm', style: 'font-size:12.5px', text: `hạn đầu ${gio(v.han_goc)}`}) : null], 'white-space:nowrap'),
          td([h('div', {style: 'display:flex;align-items:center;gap:6px'}, h('div', {style: 'flex:1;min-width:70px;height:8px;background:#e8eef6;border-radius:6px;overflow:hidden'}, h('div', {style: `height:100%;width:${v.tien_do}%;background:${c}`})), h('b', {style: 'font-size:13px', text: v.tien_do + '%'})), bc ? h('div', {class: 'm', style: 'font-size:12.5px', text: `báo ${gio(bc.luc)}`}) : null], 'min-width:120px'),
          td(gh, 'font-size:13.5px;min-width:120px'),
          td([ly ? h('div', {style: 'font-size:13.5px;white-space:pre-wrap;max-width:240px', text: (v.gh_han ? 'Gia hạn: ' : xin ? 'Gia hạn: ' : '') + ly}) : null, bc?.nd ? h('div', {class: 'm', style: 'font-size:13px;white-space:pre-wrap;max-width:240px', text: 'Tiến độ: ' + (bc.nd.length > 140 ? bc.nd.slice(0, 140) + '…' : bc.nd)}) : null, !ly && !bc?.nd ? h('span', {class: 'm', text: '-'}) : null], 'min-width:160px'),
          td(chip(nhan(v, bg), c), 'white-space:nowrap'));
        return tr;
      }));
    };
    for (const [k, ten, f] of LOC) nutLoc.append(h('button', {type: 'button', 'data-k': k, style: 'border:1px solid #1565c0;border-radius:999px;padding:4px 12px;font:inherit;font-size:13.5px;cursor:pointer', text: `${ten} (${ds.filter(f).length})`, onclick: () => { loc = k; veThan(); }}));
    veThan();
    return h('div', {class: 'the', style: 'padding:12px 14px'},
      h('div', {style: 'font-weight:700;font-size:16px', text: laLead ? '📋 Bảng theo dõi công việc' : '📋 Danh sách việc của bạn'}), nutLoc,
      h('div', {style: 'overflow-x:auto;-webkit-overflow-scrolling:touch'}, h('table', {class: 'tbl-dt', style: 'width:100%;border-collapse:collapse;font-size:14.5px;min-width:900px'},
        h('thead', {}, h('tr', {}, ...cot.map(t => h('th', {style: 'text-align:left;padding:8px 10px;background:#eef4fb;color:#24476b;font-size:13px;white-space:nowrap;border-bottom:2px solid #cfdcec', text: t})))), than)),
      h('div', {class: 'm', style: 'font-size:12.5px;margin-top:6px', text: 'Bấm vào một dòng để mở chi tiết, lịch sử và nút xử lý bên dưới.'}));
  }

  function bangLead(r, bg) {
    const lam = r.giao.filter(v => v.tt === 'lam'), qua = lam.filter(v => v.han < bg), cho = lam.filter(v => v.gh_han), xong = r.giao.filter(v => v.tt === 'xong');
    const o = (so, ten, c) => h('div', {style: `flex:1;min-width:110px;background:#fff;border:1px solid #dde5ef;border-radius:12px;padding:10px 12px;border-top:4px solid ${c}`}, h('div', {style: `font-size:24px;font-weight:800;color:${c}`, text: String(so)}), h('div', {class: 'm', text: ten}));
    const tom = h('div', {style: 'display:flex;flex-wrap:wrap;gap:8px;margin:12px 0'}, o(lam.length, 'Đang làm', '#1565c0'), o(qua.length, 'Quá hạn', '#c62828'), o(cho.length, 'Chờ duyệt gia hạn', '#ef6c00'), o(xong.length, 'Xong (14 ngày)', '#2e7d32'));
    // gom theo nhân sự: việc chờ duyệt và quá hạn lên đầu
    const theo = new Map();
    for (const v of r.giao) { if (!theo.has(v.nhan_ten)) theo.set(v.nhan_ten, []); theo.get(v.nhan_ten).push(v); }
    const diem = v => v.gh_han ? 0 : v.tt === 'lam' && v.han < bg ? 1 : v.tt === 'lam' ? 2 : 3;
    const khoi = [...theo].sort((a, b) => Math.min(...a[1].map(diem)) - Math.min(...b[1].map(diem)) || a[0].localeCompare(b[0], 'vi')).map(([ten, vs]) => {
      const dang = vs.filter(v => v.tt === 'lam'), tb = dang.length ? Math.round(dang.reduce((s, v) => s + v.tien_do, 0) / dang.length) : 100, q = dang.filter(v => v.han < bg).length;
      return h('details', {class: 'the', open: dang.length > 0, style: 'padding:12px 14px'},
        h('summary', {style: 'cursor:pointer'}, h('b', {text: ten}), h('span', {class: 'm', text: ` · ${dang.length} đang làm${q ? '' : ''}`}), q ? chip(`${q} quá hạn`, '#c62828') : null, dang.length ? h('span', {class: 'm', text: ` · TB ${tb}%`}) : null),
        vs.sort((a, b) => diem(a) - diem(b) || a.han - b.han).map(v => theGiao(v, bg)));
    });
    return [tom, bangDs(r.giao, bg, true), ...(khoi.length ? [h('h3', {style: 'margin:16px 0 4px', text: 'Chi tiết theo nhân sự'}), ...khoi] : [])];
  }

  async function ve() {
    let r;
    try { r = await api('GET', '/cv'); } catch (e) { el.replaceChildren(h('div', {class: 'loi', text: e.message})); return; }
    const bg = r.bay_gio || Date.now(), out = [];
    if (r.lead) {
      out.push(khungGiao(r.nv, bg, r));
      out.push(h('h2', {style: 'margin:18px 0 0', text: 'Việc đã giao'}));
      out.push(...bangLead(r, bg));
    }
    if (!r.lead || r.toi.length) {
      out.push(h('h2', {style: 'margin:18px 0 0', text: r.lead ? 'Việc của tôi' : 'Việc được giao'}));
      const lam = r.toi.filter(v => v.tt === 'lam'), khac = r.toi.filter(v => v.tt !== 'lam');
      if (!r.toi.length) out.push(h('div', {class: 'the'}, h('p', {class: 'm', text: 'Chưa có việc nào được giao. Khi lead giao việc, bot nhắn riêng cho bạn và việc hiện ở đây.'})));
      if (r.toi.length) out.push(bangDs(r.toi, bg, false));
      out.push(...lam.map(v => theToi(v, bg)));
      if (khac.length) out.push(h('details', {class: 'the'}, h('summary', {style: 'cursor:pointer;font-weight:600', text: `Đã xong / huỷ trong 14 ngày (${khac.length})`}), khac.map(v => theToi(v, bg))));
    }
    el.replaceChildren(...out);
  }
  return ve();
}
