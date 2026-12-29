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
  const LOAI = {giao: 'Giao việc', tien_do: 'Báo tiến độ', xong: 'Báo xong', xin_gh: 'Xin gia hạn', duyet_gh: 'Duyệt gia hạn', tu_choi_gh: 'Không duyệt gia hạn', huy: 'Huỷ việc', mo_lai: 'Mở lại', sua: 'Sửa việc'};
  const thanh = (pt, c) => h('div', {style: 'height:10px;background:#e8eef6;border-radius:6px;overflow:hidden;margin:8px 0 4px'}, h('div', {style: `height:100%;width:${pt}%;background:${c};transition:width .3s`}));
  const chip = (t, c) => h('span', {style: `display:inline-block;font-size:12.5px;font-weight:600;color:${c};border:1px solid ${c};border-radius:999px;padding:1px 9px;margin-right:6px`, text: t});
  const nhatKy = v => {
    if (!v.nk?.length) return null;
    const d = h('details', {style: 'margin-top:8px'}, h('summary', {class: 'm', style: 'cursor:pointer', text: `Lịch sử (${v.nk.length})`}));
    for (const n of v.nk) d.append(h('div', {style: 'border-left:3px solid #dde5ef;padding:4px 0 4px 10px;margin:6px 0;font-size:14px'},
      h('div', {class: 'm', text: `${gio(n.luc)} · ${n.ai || ''} · ${LOAI[n.loai] || n.loai}${n.tien_do != null && ['tien_do', 'xong'].includes(n.loai) ? ' · ' + n.tien_do + '%' : ''}`}), n.nd ? h('div', {style: 'white-space:pre-wrap', text: n.nd}) : null));
    return d;
  };
  const guiNut = (nut, loi, fn) => async () => { nut.disabled = true; loi.textContent = ''; try { await fn(); await ve(); } catch (e) { loi.textContent = e.message; nut.disabled = false; } };

  // thẻ việc của nhân sự (mình được giao)
  function theToi(v, bg) {
    const c = mau(v, bg), the = h('div', {class: 'the', style: `border-left:5px solid ${c}`});
    the.append(h('div', {}, chip(nhan(v, bg), c), v.tt === 'lam' ? h('span', {class: 'm', text: conLai(v.han, bg)}) : null),
      h('h3', {style: 'margin:8px 0 2px', text: v.tieu_de}), v.mo_ta ? h('div', {style: 'white-space:pre-wrap;margin:4px 0', text: v.mo_ta}) : null,
      h('div', {class: 'm', text: `Giao bởi ${v.giao_ten || 'lead'} · hạn chót ${gio(v.han)}${v.han_goc && v.han_goc !== v.han ? ` (hạn đầu ${gio(v.han_goc)})` : ''}`}),
      thanh(v.tien_do, c), h('div', {class: 'm', text: `Tiến độ ${v.tien_do}%`}));
    if (v.gh_han) the.append(h('div', {class: 'm', style: 'margin-top:6px;color:#8a5a00', text: `Đã xin dời tới ${gio(v.gh_han)}, chờ lead duyệt.`}));
    if (v.tt === 'lam' && !dl.soat) {
      const loi = h('div', {class: 'loi'});
      const so = h('b', {text: v.tien_do + '%'}), keo = h('input', {type: 'range', min: 0, max: 100, step: 10, value: v.tien_do, style: 'width:100%', oninput: () => { so.textContent = keo.value + '%'; }});
      const nd = h('textarea', {rows: 2, placeholder: 'Đã làm được gì, vướng gì (lead đọc được)'});
      const nutBc = h('button', {type: 'button', class: 'btn', text: 'Báo tiến độ'});
      nutBc.onclick = guiNut(nutBc, loi, () => api('POST', '/cv/bc', {id: v.id, tien_do: +keo.value, nd: nd.value}));
      const nutXong = h('button', {type: 'button', class: 'btn phu', style: 'margin-left:8px', text: '✅ Báo xong'});
      nutXong.onclick = guiNut(nutXong, loi, async () => { if (!confirm('Báo việc này đã HOÀN THÀNH?')) throw new Error(''); await api('POST', '/cv/bc', {id: v.id, tien_do: 100, nd: nd.value}); });
      const khoiBc = h('div', {style: 'margin-top:10px'}, h('label', {class: 'o'}, 'Tiến độ ', so), keo, nd, h('div', {style: 'margin-top:8px'}, nutBc, nutXong));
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
    const c = mau(v, bg), the = h('div', {class: 'the', style: `border-left:5px solid ${c};padding:14px 16px`}), loi = h('div', {class: 'loi'});
    the.append(h('div', {}, chip(nhan(v, bg), c), v.tt === 'lam' ? h('span', {class: 'm', text: conLai(v.han, bg)}) : null),
      h('div', {style: 'font-weight:700;margin:6px 0 2px', text: v.tieu_de}), v.mo_ta ? h('div', {class: 'm', style: 'white-space:pre-wrap', text: v.mo_ta}) : null,
      h('div', {class: 'm', text: `Hạn ${gio(v.han)}${v.han_goc && v.han_goc !== v.han ? ` (đầu ${gio(v.han_goc)})` : ''}`}), thanh(v.tien_do, c), h('div', {class: 'm', text: `Tiến độ ${v.tien_do}%`}));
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

  function khungGiao(nv, bg) {
    const loi = h('div', {class: 'loi'}), tick = new Map();
    const ds = h('div', {style: 'display:flex;flex-wrap:wrap;gap:6px;margin:4px 0'});
    for (const x of nv) {
      const c = h('input', {type: 'checkbox'}); tick.set(x.ten, c);
      ds.append(h('label', {style: 'display:inline-flex;align-items:center;gap:6px;border:1px solid #c9d6e6;border-radius:999px;padding:6px 12px;background:#fff;cursor:pointer'}, c, x.ten, x.tg ? null : h('small', {class: 'm', text: '(chưa gắn bot)'})));
    }
    const tatCa = h('button', {type: 'button', class: 'btn phu', style: 'padding:4px 10px;font-size:13px', text: 'Chọn tất cả', onclick: () => { const het = [...tick.values()].every(c => c.checked); for (const c of tick.values()) c.checked = !het; }});
    const tieu = h('input', {type: 'text', placeholder: 'VD: Gọi lại 20 khách hẹn tuần trước'}), mo = h('textarea', {rows: 3, placeholder: 'Yêu cầu cụ thể, kết quả cần đạt'});
    const han = h('input', {type: 'datetime-local', value: oHan(bg + 864e5), style: 'width:100%;font:inherit;padding:10px;border:1.5px solid #a9bfdc;border-radius:10px'});
    const nut = h('button', {type: 'button', class: 'btn', style: 'margin-top:12px', text: 'Giao việc'});
    nut.onclick = guiNut(nut, loi, async () => {
      const nhan = [...tick].filter(([, c]) => c.checked).map(([t]) => t);
      const r = await api('POST', '/cv/giao', {nhan, tieu_de: tieu.value, mo_ta: mo.value, han: han.value});
      const chua = r.ra.filter(x => !x.bot).map(x => x.ten);
      if (chua.length) alert(`Đã giao. ${chua.join(', ')} chưa gắn Telegram nên bot chưa nhắn được, nhắc họ mở form xem tab Công việc.`);
    });
    return h('details', {class: 'the', open: true}, h('summary', {style: 'cursor:pointer;font-weight:700;font-size:17px', text: '➕ Giao việc mới'}),
      nv.length ? [h('label', {class: 'o'}, 'Giao cho ', tatCa), ds, h('label', {class: 'o', text: 'Tên việc'}), tieu, h('label', {class: 'o', text: 'Mô tả (không bắt buộc)'}), mo, h('label', {class: 'o', text: 'Hạn chót'}), han, nut, loi]
        : h('p', {class: 'm', text: 'Chưa có nhân sự nào trong nhóm của bạn có link form.'}));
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
    return [tom, ...khoi];
  }

  async function ve() {
    let r;
    try { r = await api('GET', '/cv'); } catch (e) { el.replaceChildren(h('div', {class: 'loi', text: e.message})); return; }
    const bg = r.bay_gio || Date.now(), out = [];
    if (r.lead) {
      if (!dl.soat) out.push(khungGiao(r.nv, bg));
      out.push(h('h2', {style: 'margin:18px 0 0', text: 'Việc đã giao'}));
      if (r.giao.length) out.push(...bangLead(r, bg)); else out.push(h('p', {class: 'm', text: 'Chưa giao việc nào.'}));
    }
    if (!r.lead || r.toi.length) {
      out.push(h('h2', {style: 'margin:18px 0 0', text: r.lead ? 'Việc của tôi' : 'Việc được giao'}));
      const lam = r.toi.filter(v => v.tt === 'lam'), khac = r.toi.filter(v => v.tt !== 'lam');
      if (!r.toi.length) out.push(h('div', {class: 'the'}, h('p', {class: 'm', text: 'Chưa có việc nào được giao. Khi lead giao việc, bot nhắn riêng cho bạn và việc hiện ở đây.'})));
      out.push(...lam.map(v => theToi(v, bg)));
      if (khac.length) out.push(h('details', {class: 'the'}, h('summary', {style: 'cursor:pointer;font-weight:600', text: `Đã xong / huỷ trong 14 ngày (${khac.length})`}), khac.map(v => theToi(v, bg))));
    }
    el.replaceChildren(...out);
  }
  return ve();
}
