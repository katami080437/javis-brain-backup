// Tab Đề xuất trong form bàn giao của từng nhân sự: thu chi (lễ tân có quỹ chi nhanh), thưởng phạt, công việc.
// Tệp đính kèm mã hoá bằng khoá bàn giao K (sau dấu # của link), quản lý/chủ mở được, máy chủ không đọc được.
import * as C from './crypto.js';
import {taoNhap, baoNhap} from './nhap.js';

export function moDeXuat({el, h, api, K, KID, dl, che}) {
  const te = new TextEncoder(), td = new TextDecoder();
  async function maTep(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, K, te.encode(JSON.stringify(obj)));
    return {kid: KID, iv: C.b64(iv), ct: C.b64(new Uint8Array(ct))};
  }
  async function moTep(env) {
    if (env.kid && env.kid !== KID) throw new Error('tệp dùng khoá cũ');
    const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: C.unb64(env.iv)}, K, C.unb64(env.ct));
    return JSON.parse(td.decode(pt));
  }
  const docTep = f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => fail(new Error('Không đọc được ' + f.name)); r.readAsDataURL(f); });
  async function nen(f) {
    if (f.size > 15e6) throw new Error(`Tệp "${f.name}" nặng quá 15MB`);
    if (!f.type.startsWith('image/') || f.size < 700e3) return docTep(f);
    try {
      const bm = await createImageBitmap(f), tl = Math.min(1, 1800 / Math.max(bm.width, bm.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * tl); cv.height = Math.round(bm.height * tl);
      cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', 0.85);
    } catch { return docTep(f); }
  }
  const goiTep = async files => { const ra = []; for (const f of files) ra.push(await maTep({ten: f.name, mime: f.type, data: await nen(f)})); return ra; };
  const oTep = (nhan, bat) => { const i = h('input', {type: 'file', multiple: true, accept: 'image/*,application/pdf'}); return [h('label', {class: 'o'}, nhan, bat ? h('span', {class: 'bat', text: ' *'}) : ''), i]; };
  const vnd = n => Math.round(Number(n) || 0).toLocaleString('vi-VN') + ' đ';
  const soTien = s => Number(String(s || '').replace(/\D/g, '')) || 0;
  const oTien = () => { const i = h('input', {inputmode: 'numeric', placeholder: 'Số tiền (đ)'}); i.addEventListener('input', () => { const n = soTien(i.value); i.value = n ? n.toLocaleString('vi-VN') : ''; }); return i; };
  const gio = t => new Date(t).toLocaleString('vi-VN', {hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'});
  const LOP = {cho_duyet: 'cho', cho_hang: 'cho', cho_chi: 'cho', tu_choi: 'tu-choi', huy: 'tu-choi', da_chi: 'ok', da_ghi: 'ok', da_duyet: 'ok'};
  const TEN_TEP = {kem: 'Đính kèm', hang: 'Ảnh hàng', hd: 'Hoá đơn', vat: 'VAT', chi: 'Bill đã chi'};
  const DM_QUY = ['Hoàn tiền khách', 'Trả lại tiền thừa', 'Thanh toán khi nhận hàng', 'Ship đồ', 'Đồ thắp hương rằm / mùng 1', 'Văn phòng phẩm (quản lý yêu cầu)', 'Khác'];
  const KHOA_TEN = 'bg_ten';
  const coTen = !!dl.nguoi;

  async function xemTep(id, vung) {
    vung.replaceChildren(h('span', {class: 'm', text: 'Đang mở...'}));
    try {
      const t = await moTep(await api('GET', '/dx/tep/' + id));
      vung.replaceChildren(t.mime?.startsWith('image/') ? h('img', {src: t.data, class: 'dx-anh'})
        : h('a', {href: t.data, download: t.ten || 'tep', text: 'Tải ' + (t.ten || 'tệp')}));
    } catch (e) { vung.replaceChildren(h('span', {class: 'bat', text: 'Không mở được tệp: ' + e.message})); }
  }
  const nhan = x => x.loai === 'bu_quy' ? 'Xin bù quỹ' : x.loai === 'quy_chi' ? 'Chi quỹ' : x.nhom === 'thuong_phat' ? (x.tp === 'phat' ? 'Đề xuất phạt' : 'Đề xuất thưởng') + (x.doi_tuong ? ' ' + x.doi_tuong : '') : x.nhom === 'cong_viec' ? 'Công việc' : x.nhom === 'nghi_phep' ? 'Đơn nghỉ phép' : 'Đề xuất chi';

  function vePhieu(x, mo) {
    const vung = h('div');
    const tep = (x.tep || []).map(t => { const v = h('div'); return h('div', {}, h('button', {type: 'button', class: 'btn phu dx-nut', text: (t.loai === 'chi' ? '💸 ' : '📎 ') + (TEN_TEP[t.loai] || t.loai), onclick: () => xemTep(t.id, v)}), v); });
    let ct = null;
    if (x.phong === 'kho' && x.loai === 'de_xuat' && x.nhom === 'thu_chi' && ['cho_hang', 'cho_chi'].includes(x.trang_thai)) {
      const [l1, iH] = oTep('Ảnh vật tư / sản phẩm đã nhập'), [l2, iD] = oTep('Hoá đơn'), [l3, iV] = oTep('Hoá đơn VAT');
      const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi hàng + hoá đơn lên'});
      nut.onclick = async () => {
        loi.textContent = ''; nut.disabled = true;
        try { await api('POST', '/dx/chung-tu', {id: x.id, hang: await goiTep(iH.files), hd: await goiTep(iD.files), vat: await goiTep(iV.files)}); mo(); }
        catch (e) { loi.textContent = e.message; nut.disabled = false; }
      };
      ct = h('div', {class: 'bg-v1'}, h('b', {text: x.trang_thai === 'cho_hang' ? 'Đã duyệt: nhập hàng xong gửi ảnh + hoá đơn lên' : 'Gửi bổ sung chứng từ'}), l1, iH, l2, iD, l3, iV, loi, h('p', {}, nut));
    }
    const ok = ['da_chi', 'da_duyet', 'da_ghi'].includes(x.trang_thai), hong = ['tu_choi', 'huy'].includes(x.trang_thai);
    return h('div', {class: 'pg-dong'},
      h('div', {}, h('b', {text: x.so}), h('span', {class: 'm', text: ` · ${gio(x.luc)} · ${nhan(x)}`}), ' ', h('span', {class: 'pg-tt ' + (LOP[x.trang_thai] || 'cho'), text: (ok ? '✅ ' : hong ? '❌ ' : '') + x.tt_ten})),
      h('div', {text: `${x.danh_muc ? x.danh_muc + ': ' : ''}${x.tieu_de}${x.tien ? ' · ' + vnd(x.tien) : ''}`}),
      x.np_tu ? h('div', {class: 'm', text: `🌴 Nghỉ ${x.np_tu.slice(8, 10)}/${x.np_tu.slice(5, 7)} - ${x.np_den.slice(8, 10)}/${x.np_den.slice(5, 7)} (${Math.round((Date.parse(x.np_den) - Date.parse(x.np_tu)) / 864e5) + 1} ngày)${x.np_loai ? ', ' + x.np_loai : ''}`}) : '',
      x.noi_dung ? h('div', {class: 'm', text: x.noi_dung}) : '',
      hong ? h('div', {class: 'loi', text: `Lý do: ${x.ly_do || '(không ghi)'}${x.duyet_nguoi ? ' · ' + x.duyet_nguoi : ''}`}) : '',
      x.duyet_nguoi && !hong ? h('div', {class: 'm', text: `Duyệt: ${x.duyet_nguoi} lúc ${gio(x.duyet_luc)}${x.trang_thai === 'da_duyet' && x.ghi_chu_chi ? ' · ' + x.ghi_chu_chi : ''}`}) : '',
      x.trang_thai === 'da_chi' ? h('div', {class: 'xong', text: `Đã chi lúc ${gio(x.chi_luc)} bởi ${x.chi_nguoi}${x.ghi_chu_chi ? ' · ' + x.ghi_chu_chi : ''}. Bấm "Bill đã chi" để xem.`}) : '',
      tep, ct, vung);
  }

  async function mo() {
    el.replaceChildren(h('p', {class: 'm', text: 'Đang tải đề xuất...'}));
    let d;
    try { d = await api('GET', '/dx'); } catch (e) { el.replaceChildren(h('div', {class: 'the'}, h('div', {class: 'loi', text: e.message}))); return; }
    const lt = dl.vai === 'le_tan', laQuy = lt && che === 'quy';
    let nhom = 'thu_chi', loai = laQuy ? 'quy_chi' : 'de_xuat', tp = 'thuong';
    const iTen = h('input', {type: 'text', placeholder: 'Họ tên người gửi', value: dl.nguoi || localStorage.getItem(KHOA_TEN) || ''});
    if (coTen) iTen.disabled = true;
    const iTieu = h('input', {type: 'text', maxlength: 200}), iTien = oTien(), iNd = h('textarea', {maxlength: 2000, placeholder: 'Chi tiết (số lượng, lý do, thời hạn...)'});
    const iDoi = h('input', {type: 'text', maxlength: 80, placeholder: 'Tên nhân sự được thưởng / bị phạt'});
    const iDm = h('select', {}, DM_QUY.map(x => h('option', {text: x})));
    const [lTep, iTep] = oTep('Ảnh / hoá đơn / tệp đính kèm');
    const loi = h('div', {class: 'loi'}), nut = h('button', {class: 'btn', type: 'button', text: 'Gửi'});
    const khoiDm = h('div', {}, h('label', {class: 'o', text: 'Khoản chi'}), iDm);
    const lTieu = h('label', {class: 'o'}), lTien = h('label', {class: 'o'});
    const chonNhom = h('div', {class: 'chon'}), chonLoai = h('div', {class: 'chon'}), chonTp = h('div', {class: 'chon'});
    const khoiTp = h('div', {}, h('label', {class: 'o', text: 'Thưởng hay phạt'}), chonTp, h('label', {class: 'o'}, 'Người được đề xuất', h('span', {class: 'bat', text: ' *'})), iDoi);
    const khoiTien = h('div', {}, lTien, iTien);
    const homNay = new Date().toLocaleDateString('en-CA');
    const iTu = h('input', {type: 'date', value: homNay}), iDen = h('input', {type: 'date', value: homNay});
    const iNpLoai = h('select', {}, ['Phép năm', 'Nghỉ ốm', 'Việc riêng có lương', 'Nghỉ không lương', 'Khác'].map(x => h('option', {text: x})));
    iTu.addEventListener('change', () => { if (iDen.value < iTu.value) iDen.value = iTu.value; });
    const khoiNp = h('div', {}, h('label', {class: 'o'}, 'Nghỉ từ ngày', h('span', {class: 'bat', text: ' *'})), iTu,
      h('label', {class: 'o'}, 'Đến hết ngày', h('span', {class: 'bat', text: ' *'})), iDen, h('label', {class: 'o', text: 'Loại nghỉ'}), iNpLoai);
    let theDx = null, nhapDx = null; const vungNhapDx = h('div', {'data-bo-nhap': ''});
    const ve = () => {
      nhapDx?.luu();
      chonNhom.replaceChildren([['thu_chi', '💰 Thu chi'], ['thuong_phat', '🏅 Thưởng phạt'], ['cong_viec', '🛠 Công việc'], ['nghi_phep', '🌴 Nghỉ phép']].map(([k, t]) => h('button', {type: 'button', class: k === nhom ? 'on' : '', text: t, onclick: () => { nhom = k; ve(); }})));
      chonLoai.replaceChildren([['quy_chi', 'Ghi khoản đã chi từ quỹ'], ['de_xuat', 'Đề xuất chi cần duyệt']].map(([k, t]) => h('button', {type: 'button', class: k === loai ? 'on' : '', text: t, onclick: () => { loai = k; ve(); }})));
      chonTp.replaceChildren([['thuong', 'Thưởng'], ['phat', 'Phạt']].map(([k, t]) => h('button', {type: 'button', class: k === tp ? 'on' : '', text: t, onclick: () => { tp = k; ve(); }})));
      const quy = laQuy;
      chonLoai.hidden = true; chonNhom.hidden = laQuy;
      khoiDm.hidden = !quy; khoiTp.hidden = nhom !== 'thuong_phat'; khoiTien.hidden = nhom === 'cong_viec' || nhom === 'nghi_phep'; khoiNp.hidden = nhom !== 'nghi_phep';
      lTien.replaceChildren(nhom === 'thuong_phat' ? 'Số tiền (nếu có)' : 'Số tiền', nhom === 'thu_chi' ? h('span', {class: 'bat', text: ' *'}) : '');
      lTep.replaceChildren(quy ? 'Ảnh bill / hoá đơn' : 'Ảnh / hoá đơn / tệp đính kèm', quy ? h('span', {class: 'bat', text: ' * (bắt buộc)'}) : '');
      lTieu.replaceChildren(quy ? 'Nội dung chi' : nhom === 'thuong_phat' ? 'Lý do thưởng / phạt' : nhom === 'cong_viec' ? 'Đề xuất công việc gì' : nhom === 'nghi_phep' ? 'Lý do nghỉ' : 'Cần đề xuất chi gì', h('span', {class: 'bat', text: ' *'}));
      nut.textContent = quy ? 'Ghi khoản chi' : nhom === 'nghi_phep' ? 'Gửi đơn nghỉ phép' : 'Gửi đề xuất';
    };
    ve();
    nut.onclick = async () => {
      loi.textContent = ''; nut.disabled = true;
      try {
        const ten = iTen.value.trim(); if (ten.length < 2) throw new Error('Ghi họ tên người gửi');
        if (!iTieu.value.trim()) throw new Error('Ghi nội dung');
        if (nhom === 'thu_chi' && !soTien(iTien.value)) throw new Error('Ghi số tiền');
        if (laQuy && !iTep.files.length) throw new Error('Chụp ảnh bill / hoá đơn rồi mới ghi được khoản chi quỹ');
        if (nhom === 'thuong_phat' && iDoi.value.trim().length < 2) throw new Error('Ghi tên người được đề xuất thưởng / phạt');
        if (nhom === 'nghi_phep' && (!iTu.value || !iDen.value || iDen.value < iTu.value)) throw new Error('Chọn ngày nghỉ (đến ngày phải sau hoặc bằng từ ngày)');
        if (!coTen) localStorage.setItem(KHOA_TEN, ten);
        const quy = laQuy;
        const kq = await api('POST', '/dx', {nguoi: ten, nhom, loai: nhom === 'thu_chi' ? loai : 'de_xuat', tp, doi_tuong: iDoi.value.trim(), tieu_de: iTieu.value.trim(), noi_dung: iNd.value.trim(),
          tien: nhom === 'cong_viec' || nhom === 'nghi_phep' ? 0 : soTien(iTien.value), np_tu: nhom === 'nghi_phep' ? iTu.value : null, np_den: nhom === 'nghi_phep' ? iDen.value : null, np_loai: nhom === 'nghi_phep' ? iNpLoai.value : null, danh_muc: quy ? iDm.value : null, tep: await goiTep(iTep.files)});
        nhapDx?.xoa(); alert(quy ? `Đã ghi ${kq.so}` : `Đã gửi ${kq.so}, bot đã báo quản lý duyệt`); mo();
      } catch (e) { loi.textContent = e.message; nut.disabled = false; }
    };
    let theQuy = null;
    if (laQuy && d.quy) {
      const q = d.quy, thap = q.so_du < q.nhac;
      const nutBu = h('button', {class: 'btn' + (thap ? '' : ' phu'), type: 'button', text: `Xin bù quỹ (${vnd(Math.max(0, q.muc - q.so_du))})`});
      const loiBu = h('div', {class: 'loi'});
      nutBu.onclick = async () => {
        loiBu.textContent = '';
        const ten = iTen.value.trim(); if (ten.length < 2) { loiBu.textContent = 'Ghi họ tên ở ô "Người gửi" bên dưới trước'; return; }
        if (!confirm(`Gửi quản lý duyệt bù ${vnd(q.muc - q.so_du)} để quỹ về ${vnd(q.muc)}?`)) return;
        nutBu.disabled = true;
        try { if (!coTen) localStorage.setItem(KHOA_TEN, ten); const kq = await api('POST', '/dx', {nguoi: ten, nhom: 'thu_chi', loai: 'bu_quy'}); alert(`Đã gửi ${kq.so}, chờ quản lý duyệt`); mo(); }
        catch (e) { loiBu.textContent = e.message; nutBu.disabled = false; }
      };
      theQuy = h('div', {class: 'the' + (thap ? ' co-tu-choi' : '')},
        h('h2', {text: 'Quỹ chi nhanh lễ tân'}),
        h('div', {class: 'so', text: vnd(q.so_du)}),
        h('div', {class: 'm', text: `Định mức ${vnd(q.muc)} · đã chi chưa bù ${vnd(q.chua_bu)} (${q.so_khoan_chua_bu} khoản)`}),
        thap ? h('div', {class: 'bat', text: `Quỹ dưới ${vnd(q.nhac)}, xin bù để không thiếu tiền chi.`}) : '',
        q.dang_xin ? h('div', {class: 'pg-tt cho', text: `Đang xin bù ${q.dang_xin.so} (${vnd(q.dang_xin.tien)}): ${q.dang_xin.trang_thai === 'cho_duyet' ? 'chờ quản lý duyệt' : 'đã duyệt, chờ chi'}`}) : h('p', {}, nutBu),
        loiBu);
    }
    const ds = d.ds.filter(x => laQuy ? ['quy_chi', 'bu_quy'].includes(x.loai) : !['quy_chi', 'bu_quy'].includes(x.loai));
    const cho = ds.filter(x => ['cho_duyet', 'cho_hang', 'cho_chi'].includes(x.trang_thai)), xong = ds.filter(x => !cho.includes(x));
    el.replaceChildren(
      theQuy,
      theDx = h('div', {class: 'the'}, vungNhapDx,
        h('h2', {text: laQuy ? 'Ghi khoản đã chi từ quỹ' : 'Gửi đề xuất'}),
        h('p', {class: 'm', text: laQuy ? 'Chi tiền từ quỹ xong thì ghi ở đây, kèm ảnh bill nếu có. Số dư quỹ trừ ngay.' : 'Gửi xong bot báo quản lý. Quản lý duyệt hay từ chối đều hiện ở danh sách bên dưới' + (dl.tg ? ' và bot nhắn riêng cho bạn.' : '.') + (lt ? ' Chi từ quỹ 5 triệu thì ghi ở tab Quỹ 5 triệu.' : '')}),
        chonNhom, chonLoai,
        h('label', {class: 'o'}, 'Người gửi', h('span', {class: 'bat', text: ' *'})), iTen,
        khoiTp, khoiDm, lTieu, iTieu, khoiNp, khoiTien,
        h('label', {class: 'o', text: 'Chi tiết'}), iNd,
        lTep, iTep,
        h('p', {class: 'm', text: 'Không ghi SĐT khách vào nội dung.'}),
        loi, h('p', {}, nut)),
      cho.length ? h('div', {class: 'the'}, h('h2', {text: `Đang chờ xử lý (${cho.length})`}), cho.map(x => vePhieu(x, mo))) : '',
      xong.length ? h('div', {class: 'the'}, h('h2', {text: laQuy ? 'Sổ quỹ (90 ngày)' : 'Đã xử lý (90 ngày)'}), xong.slice(0, 60).map(x => vePhieu(x, mo))) : '');
    // bản nháp (chủ 27/12): đang ghi dở thoát ra vào lại vẫn còn
    nhapDx = taoNhap({goc: theDx, K, ten: 'dx-' + (che || 'chung'), bo: x => x === iTen, them: () => ({nhom, tp})});
    const nh = await nhapDx.doc();
    if (nh) {
      nhapDx.tamDung(true);
      if (nh.t?.nhom && !laQuy) nhom = nh.t.nhom; if (nh.t?.tp) tp = nh.t.tp; ve();
      const n = nhapDx.dien(nh.v);
      nhapDx.tamDung(false);
      if (n) vungNhapDx.replaceChildren(baoNhap(h, nh.luc, () => nhapDx.xoa()));
    }
  }
  return mo();
}
