// Giao diện Bếp Chay Bình An. Không có link dự phòng: món chưa có link của anh thì không hiện nút mua.
const $ = s => document.querySelector(s);
const E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const khongDau = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const tien = n => n.toLocaleString('vi-VN') + 'đ';
let SP = Object.fromEntries(SAN_PHAM.map(p => [p.ma, p]));
const CT = Object.fromEntries(CONG_THUC.map(r => [r.id, r]));
const doc = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } };
let gio = doc('gio', { sp: [], cho: [] });
let loc = '', tu = '', nhomSP = '', loaiTrai = doc('loaiTrai', 'nhi');
let nguoi = doc('nguoi', 4); // công thức gốc viết cho 4 người
let thich = doc('thich', []); // món đã lưu

// Đổi con số đầu dòng nguyên liệu theo khẩu phần; dòng không mở đầu bằng số thì giữ nguyên
function theoNguoi(t, n = nguoi) {
  return t.replace(/^(\d+\/\d+|\d+(?:,\d+)?)( (?:g|ml|lít)(?=[\s,.;)]|$))?/, (m, so, donVi) => {
    const goc = so.includes('/') ? so.split('/')[0] / so.split('/')[1] : +so.replace(',', '.');
    let x = goc * n / 4;
    if (donVi === ' lít') return String(Math.round(x * 10) / 10).replace('.', ',') + donVi;
    if (donVi)return Math.round(x / 5) * 5 + donVi;
    x = Math.max(0.25, Math.round(x * 4) / 4);
    const le = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[x % 1] || '';
    return (Math.floor(x) || '') + le || String(x);
  });
}
const laNuoc = t => /^[\d,\/]+ (ml|lít) nước($| \(| ngâm)/.test(t);

function bao(s) { const t = $('#tb'); t.textContent = s; t.classList.add('on'); clearTimeout(bao.h); bao.h = setTimeout(() => t.classList.remove('on'), 1800); }
function demGio() { $('#so').textContent = gio.sp.length + gio.cho.length; ghi('gio', gio); }
function themMon(ids, soNguoi = nguoi) {
  let n = 0;
  ids.forEach(id => CT[id].nl.forEach(([ten, ma]) => {
    if (ma && SP[ma]) { if (!gio.sp.includes(ma)) { gio.sp.push(ma); n++; } return; }
    if (laNuoc(ten)) return;
    const dong = `${theoNguoi(ten, soNguoi)} (${CT[id].ten})`;
    if (!gio.cho.includes(dong)) { gio.cho.push(dong); n++; }
  }));
  demGio(); bao(n ? `Đã thêm ${n} thứ vào giỏ đi chợ` : 'Giỏ đã có đủ rồi');
}

const anhMon = r => `<img class="anh" loading="lazy" src="/anh/mon/${r.id}.jpg?v=6" alt="${E(r.ten)}" data-hong="🍲">`;
const anhSP = p => `<img class="anh" loading="lazy" referrerpolicy="no-referrer" src="${E(p.anh)}" alt="${E(p.ten)}" data-hong="🌿">`;
const nutMua = (p, cls = 'nut s', chu = 'Mua ngay') => p.link ? `<a class="${cls}" href="${E(p.link)}" target="_blank" rel="noopener sponsored nofollow" data-sp-ma="${E(p.ma || '')}" data-sp-ten="${E(p.ten || '')}" data-sp-gia="${p.gia || 0}" data-sp-nhom="${E(p.nhom || 'DC')}">${chu}</a>` : '';
const nhanMon = r => [r.phut <= 25 && 'Nhanh', DINH_DUONG[r.id]?.[1] >= 15 && 'Nhiều đạm', MAM.some(m => m.mon.includes(r.id)) && 'Lên mâm cỗ'].filter(Boolean).slice(0, 2).map(t => `<em>${t}</em>`).join('');
const theMon = (r, so) => `<a class="the mn" href="/mon/${r.id}/">${anhMon(r)}<div class="tt"><h3>${so ? `<i>${so}.</i> ` : ''}${E(r.ten)}</h3><p class="loiMon">${E(r.loi)}</p><span class="phu">⏱ ${r.phut} phút <span class="nhan">${nhanMon(r)}</span></span></div></a>`;
const luoiMon = (l, tu1 = 0) => `<div class="luoi mon4">${l.map((r, i) => theMon(r, tu1 && tu1 + i)).join('')}</div>`;
const demNhom = k => CONG_THUC.filter(r => r.nhom === k).length;
// Hàng chọn nhóm món: ở trang chủ là link, ở trang công thức là nút lọc tại chỗ
const hangNhom = laNut => `<div class="chips xep">${[['', 'Tất cả', CONG_THUC.length], ...Object.entries(NHOM_MON).map(([k, v]) => [k, v, demNhom(k)])].map(([k, v, n]) => laNut ? `<button class="chip ${loc === k ? 'on' : ''}" data-loc="${k}">${v} <i>${n}</i></button>` : `<a class="chip" href="/mon/${k ? '?loc=' + k : ''}">${v} <i>${n}</i></a>`).join('')}</div>`;
const BO_LOC = {
  nhanh: ['⏱ Dưới 25 phút', r => r.phut <= 25],
  dam: ['💪 Nhiều đạm', r => DINH_DUONG[r.id]?.[1] >= 15],
  nhe: ['🌿 Ít béo', r => DINH_DUONG[r.id]?.[4].length === 0 && DINH_DUONG[r.id][2] <= 8],
  mam: ['🪷 Hay lên mâm cỗ', r => MAM.some(m => m.mon.includes(r.id))],
  thich: ['❤ Đã lưu', r => thich.includes(r.id)],
};
const theSP = p => `<article class="the">${p.link ? `<a href="${E(p.link)}" target="_blank" rel="noopener sponsored nofollow" data-sp-ma="${E(p.ma || '')}" data-sp-ten="${E(p.ten || '')}" data-sp-gia="${p.gia || 0}" data-sp-nhom="${E(p.nhom || '')}">${anhSP(p)}</a>` : anhSP(p)}<div class="tt"><h3>${E(p.ten)}</h3><span class="gia">${p.gia ? 'Từ ' + tien(p.gia) : ''}${p.lanh ? ' · hàng lạnh' : ''}</span>${canhBao(p)}${nutMua(p)}</div></article>`;
const canhBao = p => LUU_Y[p.ma] ? `<span class="canh">Thành phần có ${E(LUU_Y[p.ma])}, xin xem kỹ nhãn</span>` : '';
const anhMam = m => `<img class="anh ngang" loading="lazy" src="/anh/mam/${m.id}.jpg?v=6" alt="${E(m.ten)}" data-hong="🪷">`;
const theMam = m => `<a class="the" href="/mam/${m.id}/">${anhMam(m)}<div class="tt"><h3>${E(m.ten)}</h3><span class="phu">${m.mon.length} món · ${E(m.nguoi)} · ${E(m.gio)}</span><span class="dipMam">${E(m.dip)}</span></div></a>`;
const luoiMam = l => `<div class="luoi mam3">${l.map(theMam).join('')}</div>`;
// Mâm từ 6 món trở lên: mỗi món nấu đúng một phần công thức gốc (4 người) là đủ cả mâm
const suat = m => m.mon.length >= 6 ? 4 : parseInt(m.nguoi);
const theDC = d => `<article class="the dc"><span class="bieu" aria-hidden="true">${d.icon}</span><div class="tt"><h3>${E(d.ten)}</h3><span class="phu">${E(d.mo)}</span><span class="gia">Từ ${tien(d.gia)}</span>${nutMua(d)}</div></article>`;
const khoi = (ten, ruot, href, chu) => `<section><div class="dau"><h2>${ten}</h2>${href ? `<a href="${href}">${chu} →</a>` : ''}</div>${ruot}</section>`;

function dipToi() {
  const homNay = new Date(); homNay.setHours(0, 0, 0, 0);
  return LICH.map(l => ({ ...l, con: Math.round((new Date(l.d + 'T00:00:00') - homNay) / 864e5) })).filter(l => l.con >= 0).slice(0, 5);
}
const ngayVN = d => { const x = new Date(d + 'T00:00:00'); return `${['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`; };
const conNgay = n => n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : `Còn ${n} ngày`;

// Năm sắc theo ngũ hành: mộc, hỏa, thổ, kim, thủy
const SAC = [['Xanh', '#3f9d2f', 'dau-que-xao-dam'], ['Đỏ', '#d63a22', 'dau-hu-sot-ca'], ['Vàng', '#f0b400', 'banh-xeo'], ['Trắng', '#cfd8c4', 'canh-sen-nam'], ['Đen', '#33302b', 'nam-dong-co-kho']];

// Pháp Cú 130, bản dịch HT. Thích Minh Châu
const KE = ['Mọi người sợ hình phạt,', 'Mọi người thương sống còn;', 'Lấy mình làm ví dụ,', 'Không giết, không bảo giết.'];
const QUA = [['/thuc-don/', '📜', 'Thực đơn chay 30 ngày', 'In ra dán tủ lạnh, khỏi lo hôm nay ăn gì'], ['/lich/', '🔔', 'Lịch nhắc ngày chay', 'Thêm vào điện thoại, máy nhắc từ tối hôm trước'], ['/ngu-quan/', '🙏', 'Năm phép quán', 'Nửa phút lắng lòng trước bữa cơm']];

function trangChu() {
  const dip = dipToi(), d = dip[0];
  const m = MAM.find(x => x.id === (!d ? 'ram-gon' : d.loai === 'tet' ? 'tet-bac' : d.loai === 'mung1' ? 'mung-mot' : 'ram-gon'));
  return `<div class="hero"><div class="loi">
    <small>Món quà nhỏ từ bếp Bình An</small>
    <h1>Một bữa chay,<br>một lòng thương</h1>
    <p class="hua">${CONG_THUC.length} món chay và ${MAM.length} mâm cỗ. Món nào cũng có ảnh, định lượng và cách làm từng bước: dễ nấu, ăn lành, lòng nhẹ.</p>
    <form class="timNhanh" action="/mon/" role="search"><input type="search" name="tu" aria-label="Tìm món" placeholder="Nhà có gì? Gõ: nấm, đậu hũ, bí đỏ..."><button class="nut v">Tìm món</button></form>
    <div class="nuts"><a class="nut tr" href="/mon/">Xem cả ${CONG_THUC.length} món</a>${d ? `<a class="nut tr" href="/mam/${m.id}/">${conNgay(d.con)}: ${E(d.ten)}</a>` : ''}</div></div>
    <img class="anhHero" src="/anh/hero.jpg?v=6" alt="Mâm cơm chay gia đình bên cửa sổ xanh"></div>
    <nav class="loiVao" aria-label="Ba lối vào bếp">${[['/mon/', 'canh-rau-ngot-nam', 'Nấu hôm nay', 'Chọn món theo thứ nhà đang có'], ['/mam/', null, 'Mâm cỗ chay', '12 mâm gợi ý, có thứ tự nấu'], ['/lich/', null, 'Lịch chay', 'Ngày rằm, mùng một, ngày vía']].map(([h, id, t, p], i) => `<a href="${h}"><img loading="lazy" src="${id ? `/anh/mon/${id}.jpg?v=6` : i === 1 ? `/anh/mam/${m.id}.jpg?v=6` : '/anh/mam/mung-mot.jpg?v=6'}" alt=""><b>${t}</b><span>${p}</span></a>`).join('')}</nav>
    <section class="qua"><h2>Xin tặng bạn <span>không cần đăng ký, không mất phí</span></h2><div>${QUA.map(([h, i, t, p]) => `<a href="${h}"><span aria-hidden="true">${i}</span><b>${t}</b><em>${p}</em></a>`).join('')}</div></section>`
    + khoi('Mâm cỗ cho ngày chay', luoiMam([m, ...MAM.filter(x => x !== m)].slice(0, 3)), '/mam/', `Cả ${MAM.length} mâm`)
    + khoi('Hôm nay nấu món gì?', hangNhom(false) + luoiMon(['dau-hu-kho-tieu', 'canh-rau-ngot-nam', 'dau-que-xao-dam', 'dau-hu-sot-ca'].map(i => CT[i])), '/mon/', `Cả ${CONG_THUC.length} món`)
    + khoi('Bữa cơm đủ năm sắc', `<div class="nam">${SAC.map(([ten, mau, id]) => `<a class="the" href="/mon/${id}/" style="--sac:${mau}">${anhMon(CT[id])}<div class="tt"><span class="nhanSac">Sắc ${ten.toLowerCase()}</span><h3>${E(CT[id].ten)}</h3><span class="phu">⏱ ${CT[id].phut} phút</span></div></a>`).join('')}</div>`)
    + (dip.length ? khoi('Ngày chay sắp tới', `<div class="lich">${dip.map(l => `<div><span class="phu">${conNgay(l.con)}</span><b>${E(l.ten)}</b><span class="phu">${ngayVN(l.d)}</span></div>`).join('')}</div>`, '/lich/', 'Lịch chay và ngày vía') : '')
    + `<section class="vi"><div><h2>Vì sao ăn chay</h2><blockquote>${KE.map(c => `<span>${c}</span>`).join('')}<cite>Kinh Pháp Cú, kệ 130 · HT. Thích Minh Châu dịch</cite></blockquote><p>Lời dạy giản dị mà thấm: mình thương mạng sống của mình thế nào, muôn loài cũng thương mạng sống của chúng như thế. Một bữa chay là một lần mình đặt lòng thương ấy vào bát cơm, để bữa ăn hiền với muôn loài và lòng mình thêm an.</p><p>Không cần đợi đến ngày ăn chay trường. Chỉ một bữa, nấu bằng cả tấm lòng, đã là một khởi đầu đẹp.</p></div><div><h2>Câu chuyện Bếp Bình An</h2><p>Chữ "Bình An" là một lời mong: ai bước vào bếp cũng thấy lòng mình lắng lại. Bếp nhỏ này dành cho người nấu chay ở nhà: món quen, nguyên liệu dễ mua, cách làm rõ từng bước, để ngày rằm, mùng một hay ngày thường, nhà nào cũng dọn được một mâm cơm chay tươm tất.</p><p>Có khi người nấu là người con muốn dọn mâm cơm cúng ông bà, có khi là người mẹ muốn cả nhà ăn nhẹ một bữa đầu tháng. Bếp viết cho tất cả những người ấy.</p><p>Bạn nấu thử món nào, xin chụp ảnh gửi bếp qua Zalo. Nếu bạn đồng ý, bếp xin đăng lại để tiếp thêm niềm vui cho người mới bắt đầu.</p><a class="nut v" href="${E(LIEN_HE.zalo?.startsWith('http') ? LIEN_HE.zalo : 'https://zalo.me/' + (LIEN_HE.zalo || ''))}" target="_blank" rel="noopener">Nhắn bếp qua Zalo</a></div></section>`
    + moiQuan()
    + khoi('Vững tay bếp chay', `<div class="luoi mam3">${[['/nuoc-dung/', 'canh-sen-nam', 'Nước dùng chay và sáu vị', 'Một nồi gốc, đổi ra ba miền'], ['/thuc-don/', 'com-hat-sen', 'Thực đơn chay 30 ngày', 'In ra dán tủ lạnh'], ['/dinh-duong/', 'dau-hu-sot-ca', 'Ăn chay cho đủ chất', 'B12, muối, đạm']].map(([h, a, t, p]) => `<a class="the" href="${h}">${anhMon(CT[a]).replace('class="anh"', 'class="anh ngang"')}<div class="tt"><h3>${t}</h3><span class="phu">${p}</span></div></a>`).join('')}</div>`)
    + khoi('Có sẵn trong bếp là nấu được', `<div class="luoi sp">${['ND01', 'TN04', 'GV01', 'DK04', 'DK06', 'BP07', 'HA09', 'ND05'].map(c => SP[c]).filter(Boolean).map(theSP).join('')}</div>`, '/kho/', 'Vào gian bếp');
}

// Số thứ tự cố định theo nhóm món, lọc hay tìm vẫn giữ nguyên số
const THU_TU = Object.keys(NHOM_MON).flatMap(n => CONG_THUC.filter(r => r.nhom === n));
const SO = Object.fromEntries(THU_TU.map((r, i) => [r.id, i + 1]));
const luoiSo = l => `<div class="luoi mon4">${l.map(r => theMon(r, SO[r.id])).join('')}</div>`;
function dsMon() {
  const k = khongDau(tu);
  if (!loc && !k) return Object.entries(NHOM_MON).map(([n, ten]) => `<section><div class="dau"><h2>${ten}</h2><span class="phu">${demNhom(n)} món</span></div>${luoiSo(CONG_THUC.filter(r => r.nhom === n))}</section>`).join('');
  const hop = !loc ? () => true : BO_LOC[loc] ? BO_LOC[loc][1] : r => r.nhom === loc;
  const l = THU_TU.filter(r => hop(r) && (!k || khongDau(r.ten + ' ' + r.nl.map(x => x[0]).join(' ')).includes(k)));
  if (!l.length) return `<p class="ghi">${loc === 'thich' && !k ? 'Bạn chưa lưu món nào. Mở một món rồi bấm "Lưu món".' : 'Chưa tìm thấy món phù hợp. Bạn thử gõ tên nguyên liệu khác, hoặc chọn "Tất cả".'}</p>`;
  return `<p class="dem"><b>${l.length} món</b>${loc ? ' · ' + (BO_LOC[loc]?.[0] || NHOM_MON[loc]) : ''}${loc === 'dam' || loc === 'nhe' ? ' (theo ước tính mỗi phần ăn)' : ''}</p>${luoiSo(l)}`;
}
const LOI_BEP = [['Giữ bếp sạch', 'Rửa tay, nhặt rau kỹ, thớt khô, bàn gọn. Bếp sạch thì lòng cũng nhẹ.'], ['Nấu vừa đủ', 'Đong đúng số người ăn, quý từng cọng rau, không để thừa đổ bỏ.'], ['Nấu bằng lòng thương', 'Dọn cơm cho người thân bằng cả tấm lòng, như trao một món quà.']];
const truocBep = () => `<section class="truocBep"><h2>Trước khi vào bếp</h2><div>${LOI_BEP.map(([a, b]) => `<p><b>${a}</b>${b}</p>`).join('')}</div></section>`;
function trangMon() {
  return `<h1>${CONG_THUC.length} món chay cho bếp nhà</h1><p class="ghi">Món nào cũng có ảnh, định lượng cho 2, 4, 6 người và cách làm từng bước.</p>${truocBep()}`
    + khoi('Mâm cỗ gợi ý', luoiMam(MAM.slice(0, 3)), '/mam/', `Cả ${MAM.length} mâm`)
    + `<section><h2>Chọn món</h2><input type="search" id="tim" aria-label="Tìm món" placeholder="Nhà có gì? Gõ: nấm, bí đỏ..." value="${E(tu)}">${hangNhom(true)}
  <div class="chips xep phuLoc">${Object.entries(BO_LOC).map(([k, v]) => `<button class="chip ${loc === k ? 'on' : ''}" data-loc="${k}">${v[0]}</button>`).join('')}</div></section><div id="kq">${dsMon()}</div>`;
}
// Gợi ý đổi theo từng món: món mâm cơm thì ghép đủ bữa, món một tô thì gợi ý cùng nhóm
function goiY(r) {
  const i = CONG_THUC.indexOf(r);
  const mamCom = ['kho', 'xao', 'canh', 'goi', 'chien'];
  if (mamCom.includes(r.nhom)) return ['Ăn kèm cho đủ bữa', ['kho', 'xao', 'canh', 'goi', 'che'].filter(n => n !== r.nhom).slice(0, 4).map(n => { const l = CONG_THUC.filter(x => x.nhom === n); return l[i % l.length]; })];
  const l = CONG_THUC.filter(x => x.nhom === r.nhom), j = l.indexOf(r);
  return ['Món cùng nhóm', [1, 2, 3, 4].map(k => l[(j + k) % l.length]).filter(x => x !== r)];
}
const chuLuu = id => thich.includes(id) ? '❤ Đã lưu' : '♡ Lưu món';
function mon(id) {
  const r = CT[id]; if (!r) return trangMon();
  const sp = [...new Set(r.nl.map(x => x[1]).filter(c => c && SP[c]))];
  return `<div class="dauMon">${anhMon(r)}<div><span class="phu">${NHOM_MON[r.nhom]}</span><h1>${E(r.ten)}</h1><p>${E(r.loi)}</p><p class="ghi">⏱ ${r.phut} phút nấu (chưa tính thời gian ngâm)</p>
    <div class="nuts"><button class="nut" data-them="${r.id}">🧺 Gom nguyên liệu vào giỏ</button><button class="nut v" data-bep="${r.id}">👩‍🍳 Đứng bếp từng bước</button><button class="nut tr" data-thich="${r.id}">${chuLuu(r.id)}</button><button class="nut tr" data-gui>Gửi người nhà</button></div></div></div>
  <nav class="mucMon" aria-label="Mục trong công thức"><a href="#nguyen-lieu">Nguyên liệu</a><a href="#cach-lam">Cách làm</a><a href="#meo">Mẹo</a></nav>
  <div class="mon"><div class="hop" id="nguyen-lieu"><h2>Nguyên liệu</h2><div class="khau" role="group" aria-label="Số người ăn"><span class="phu">Nấu cho</span>${[2, 4, 6].map(n => `<button class="chip ${nguoi === n ? 'on' : ''}" data-nguoi="${n}">${n} người</button>`).join('')}</div><ul class="nl">${r.nl.map(([t, c]) => `<li><label><input type="checkbox"><span>${E(theoNguoi(t))}</span></label>${c && SP[c] ? nutMua(SP[c], 'mua') : ''}</li>`).join('')}</ul><p class="ghi">"Mua ngay" mở sản phẩm trên Shopee (link tiếp thị liên kết). Đồ tươi thì mua ngoài chợ cho ngon.</p></div>
  <div class="hop" id="cach-lam"><h2>Cách làm</h2><p class="ghi">Chạm vào bước đã xong để đánh dấu. Thời gian tính cho 4 người; nấu nhiều hơn thì món kho, món hầm cần lâu thêm một chút.</p><ol class="buoc">${r.buoc.map(b => `<li><span>${E(b)}</span></li>`).join('')}</ol><p class="meo" id="meo"><b>Mẹo:</b> ${E(r.meo)}</p>${hopDinhDuong(r.id)}</div></div>`
    + (sp.length ? khoi('Đồ khô và gia vị cho món này', `<div class="luoi sp">${sp.map(c => theSP(SP[c])).join('')}</div>`) : '')
    + moiQuan()
    + khoi(goiY(r)[0], luoiMon(goiY(r)[1]), '/mon/', `Cả ${CONG_THUC.length} món`)
    + `<div class="dinh"><button class="nut" data-them="${r.id}">🧺 Gom nguyên liệu</button><a class="nut v" href="/gio/">Xem giỏ</a></div>`;
}
function trangMam() {
  return `<h1>${MAM.length} mâm cỗ chay cho ngày lành</h1><p class="ghi">Mỗi mâm có sẵn thực đơn, thứ tự nấu để kịp giờ dọn cỗ và nút gom nguyên liệu các món vào giỏ đi chợ.</p><section>${luoiMam(MAM)}</section>` + moiQuan();
}
function mam(id) {
  const m = MAM.find(x => x.id === id); if (!m) return trangMam();
  const bo = [...new Set(m.mon.flatMap(i => CT[i].nl.map(x => x[1])).filter(c => c && SP[c]))].map(c => SP[c]);
  const gom = `data-them="${m.mon.join(',')}" data-so="${suat(m)}"`;
  return `<div class="dauMam">${anhMam(m)}<div><span class="dipMam">${E(m.dip)}</span><h1>${E(m.ten)}</h1><p>${E(m.moTa)}</p><ul class="soMam"><li><b>${m.mon.length}</b>món</li><li><b>${E(m.nguoi.replace(' người', ''))}</b>người</li><li><b>${E(m.gio)}</b>vào bếp</li></ul>
    <div class="nuts"><button class="nut" ${gom}>🧺 Gom nguyên liệu cả mâm</button><button class="nut tr" data-gui>Gửi người nhà</button></div></div></div>`
    + khoi('Mâm gồm', `<div class="luoi mon4">${m.mon.map((i, n) => theMon(CT[i], n + 1)).join('')}</div>`)
    + `<p class="kemMam"><b>Bày kèm:</b> ${E(m.kem)}</p>${dinhDuongMam(m)}`
    + `<section class="hop"><h2>Nấu theo thứ tự này cho kịp giờ</h2><ol class="buoc">${m.thuTu.map(b => `<li><span>${E(b)}</span></li>`).join('')}</ol><p class="ghi">Thời gian là ước tính khi nguyên liệu đã rửa, cắt sẵn; chưa tính thời gian ngâm qua đêm.</p></section>`
    + (bo.length ? khoi('Đồ khô, gia vị cho mâm này', `<p class="ghi">${bo.length} món. Nếu mua mới tất cả thì khoảng ${tien(bo.reduce((a, p) => a + (p.gia || 0), 0))} (giá ghi ngày ${NGAY_GIA}, chưa gồm phí giao và đồ tươi). Món nào nhà còn thì bỏ qua; gia vị dùng được nhiều lần.</p><div class="luoi sp">${bo.map(theSP).join('')}</div>`) : '')
    + moiQuan()
    + `<div class="dinh"><button class="nut" ${gom}>🧺 Gom cả mâm</button><a class="nut v" href="/gio/">Xem giỏ</a></div>`;
}
const moiQuan = () => `<a class="moiQuan" href="/ngu-quan/"><b>Trước khi dùng cơm</b><span>Dừng nửa phút với năm phép quán →</span></a>`;
const LOAI_TRAI = { nhi: ['Hai ngày (mùng 1, rằm)', () => [1, 15]], luc: ['Sáu ngày (lục trai)', thieu => thieu ? [8, 14, 15, 23, 28, 29] : [8, 14, 15, 23, 29, 30]], thap: ['Mười ngày (thập trai)', () => [1, 8, 14, 15, 18, 23, 24, 27, 28, 29, 30]] };
const tenThang = (t, nhuan) => (t === 12 ? 'Chạp' : t === 1 ? 'Giêng' : t) + (nhuan ? ' nhuận' : '');
const conLai = d => { const nay = new Date(); nay.setHours(0, 0, 0, 0); return Math.round((new Date(d + 'T00:00:00') - nay) / 864e5); };
function dsTrai() {
  const ds = TRAI.filter(([d, ngay, , thieu]) => conLai(d) >= 0 && LOAI_TRAI[loaiTrai][1](thieu).includes(ngay)).slice(0, loaiTrai === 'nhi' ? 6 : loaiTrai === 'luc' ? 12 : 20);
  return `<ul class="ngayTrai">${ds.map(([d, ngay, thang, , nhuan]) => `<li><b>${ngay === 1 ? 'Mùng 1' : ngay === 15 ? 'Rằm' : 'Ngày ' + ngay}</b><span>tháng ${tenThang(thang, nhuan)}</span><span class="phu">${ngayVN(d)}</span><span class="phu">${conNgay(conLai(d))}</span></li>`).join('')}</ul>`;
}
const Y_LE = { 'Vía Đức Di Lặc': 'Mở đầu năm mới, học nụ cười hoan hỷ, bao dung.', 'Vía Quán Thế Âm đản sinh': 'Nhớ hạnh lắng nghe và thương người.', 'Đại lễ Phật Đản': 'Mừng ngày Đức Phật đản sinh.', 'Vía Quán Thế Âm thành đạo': 'Nhớ hạnh lắng nghe và thương người.', 'Lễ Vu Lan': 'Mùa báo hiếu cha mẹ.', 'Vía Quán Thế Âm xuất gia': 'Nhớ hạnh lắng nghe và thương người.', 'Vía Đức Phật A Di Đà': 'Ngày người tu Tịnh độ chuyên tâm niệm Phật.', 'Đức Phật Thích Ca thành đạo': 'Nhiều chùa nấu cháo dâng cúng, nhớ bát cháo sữa dâng Phật trước đêm thành đạo.' };
function trangLich() {
  const le = LE.filter(([d]) => conLai(d) >= 0).slice(0, 8);
  return `<h1>Lịch chay và ngày vía</h1><p class="ghi">Chọn lối ăn chay bạn đang giữ. Ngày tính theo âm lịch Việt Nam. Tháng thiếu (chỉ có 29 ngày) không có ngày 30, nên các ngày chay cuối tháng được tính lùi lên một ngày.</p><br>
  <div class="chips">${Object.entries(LOAI_TRAI).map(([k, [ten]]) => `<button class="chip ${loaiTrai === k ? 'on' : ''}" data-trai="${k}">${ten}</button>`).join('')}</div><div class="hop" id="trai">${dsTrai()}</div><div class="nuts"><button class="nut" data-ics>🔔 Thêm vào lịch điện thoại</button></div><p class="ghi">Nút này tải một tệp lịch gồm các ngày chay trong một năm tới, theo lối chay đang chọn. Máy sẽ nhắc lúc 19 giờ tối hôm trước (tùy ứng dụng lịch). Nên mở trang bằng Safari hoặc Chrome; trình duyệt trong Zalo, Facebook có thể không tải được.</p>`
    + khoi('Ngày lễ, ngày vía sắp tới', `<div class="luoi">${le.map(([d, ngay, thang, ten]) => `<div class="hop le"><span class="phu">${conNgay(conLai(d))} · ${ngayVN(d)}</span><h3>${E(ten)}</h3><span class="phu">${ngay}/${thang} âm lịch</span><p>${E(Y_LE[ten] || '')}</p><a href="/mon/${ten === 'Đức Phật Thích Ca thành đạo' ? 'chao-nam-sen' : 'che-sen-tuyet'}/">Món gợi ý →</a></div>`).join('')}</div>`)
    + khoi('Mâm cỗ cho ngày chay', luoiMam(MAM.slice(0, 3)), '/mam/', `Cả ${MAM.length} mâm`);
}
const NGU_QUAN = [['Nhớ công người', 'Bát cơm, cọng rau đến được mâm này là nhờ bao nhiêu mưa nắng và công sức.'], ['Xét lại mình', 'Tự hỏi hôm nay mình đã sống xứng đáng với phần ăn này chưa.'], ['Giữ gìn tâm', 'Ăn vừa đủ, không để tham, sân, si dẫn dắt đôi đũa.'], ['Xem cơm như thuốc', 'Ăn để nuôi thân cho vững, không phải để chiều theo vị ngon.'], ['Nhớ chí hướng', 'Nhận bữa cơm này để có sức đi tiếp trên con đường lành.']];
function trangQuan() {
  return `<div class="quan"><h1>Năm phép quán trước bữa ăn</h1><p>Đặt bát xuống, thở ba hơi chậm, rồi đọc thầm từng điều.</p><ol>${NGU_QUAN.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol><p class="ghi">Năm phép quán (Ngũ quán) là lời quán niệm trước bữa ăn trong truyền thống nhà chùa. Đây là lời diễn ý cho người tại gia; bạn tu học ở chùa nào thì đọc theo bản của chùa đó.</p><div class="nuts"><a class="nut tr" href="/">Về bếp</a></div></div>`;
}

function dsSP() {
  const k = khongDau(tu);
  const l = nhomSP === 'DC' ? [] : SAN_PHAM.filter(p => (!nhomSP || p.nhom === nhomSP) && (!k || khongDau(p.ten).includes(k)));
  const dc = !nhomSP || nhomSP === 'DC' ? DUNG_CU.filter(d => !k || khongDau(d.ten + ' ' + d.mo).includes(k)) : [];
  if (!l.length && !dc.length) return '<p class="ghi">Chưa tìm thấy sản phẩm phù hợp.</p>';
  return (l.length ? `<div class="luoi sp">${l.map(theSP).join('')}</div>` : '')
    + (dc.length ? `<section><h2>Dụng cụ nấu chay</h2><p class="ghi">${dc.length} dụng cụ. Giá tham khảo ghi ngày 07/12/2026. Nhà có sẵn gì thì cứ dùng, không cần sắm đủ.</p><div class="luoi sp">${dc.map(theDC).join('')}</div></section>` : '');
}
function trangKho() {
  return `<h1>Gian bếp chay</h1><p class="ghi">${SAN_PHAM.length} món đồ khô, gia vị và ${DUNG_CU.length} dụng cụ. Bấm "Mua ngay" để mở sản phẩm trên Shopee.</p><br><input type="search" id="tim" placeholder="Tìm nấm, nước tương, chảo..." value="${E(tu)}">
  <div class="chips xep">${[['', 'Tất cả'], ...NHOM.map(n => [n.id, n.ten]), ['DC', 'Dụng cụ']].map(([k, v]) => `<button class="chip ${nhomSP === k ? 'on' : ''}" data-nsp="${k}">${v}</button>`).join('')}</div><div id="kq">${dsSP()}</div>`;
}
function trangGio() {
  if (!gio.sp.length && !gio.cho.length) return `<div class="hop"><h1>Giỏ đi chợ đang trống</h1><p>Mở một công thức hoặc mâm cỗ rồi bấm "Gom nguyên liệu".</p><div class="nuts"><a class="nut" href="/mam/">Chọn mâm cỗ</a><a class="nut tr" href="/mon/">Xem công thức</a></div></div>`;
  return `<h1>Giỏ đi chợ</h1><p class="ghi">Giỏ được lưu ngay trên máy của bạn.</p><div class="nuts"><button class="nut" data-chep>Chép danh sách gửi Zalo</button><button class="nut tr" data-xoa-het>Dọn giỏ</button></div>`
    + (gio.sp.length ? `<section class="hop"><h2>Mua online</h2>${gio.sp.filter(c => SP[c]).map(c => { const p = SP[c]; return `<div class="dong">${anhSP(p)}<div><b>${E(p.ten)}</b><div class="gia">${p.gia ? 'Từ ' + tien(p.gia) : ''}</div></div>${nutMua(p, 'mua')}<button data-bo-sp="${c}" aria-label="Bỏ ${E(p.ten)}">✕</button></div>`; }).join('')}<p class="ghi">"Mua ngay" mở Shopee (link tiếp thị liên kết). Mỗi món một người bán, phí giao theo Shopee.</p></section>` : '')
    + (gio.cho.length ? `<section class="hop"><h2>Mua ngoài chợ</h2><ul class="nl">${gio.cho.map((t, i) => `<li><label><input type="checkbox"><span>${E(t)}</span></label><button class="chip" data-bo-cho="${i}">Bỏ</button></li>`).join('')}</ul></section>` : '');
}

// Ruột trang theo đường dẫn, dùng chung cho trình duyệt và lúc dựng trang sẵn (nguon/xay-trang.js)
function ruot(duong) {
  const [, a = '', b] = duong.split('/');
  return a === 'mon' ? (b ? mon(b) : trangMon()) : a === 'mam' ? (b ? mam(b) : trangMam()) : a === 'kho' ? trangKho() : a === 'gio' ? trangGio() : a === 'lich' ? trangLich() : a === 'ngu-quan' ? trangQuan() : a === 'dinh-duong' ? trangDinhDuong() : a === 'nuoc-dung' ? trangNuocDung() : a === 'thuc-don' ? trangThucDon() : trangChu();
}
function ve() {
  const app = $('#app');
  app.innerHTML = ruot(location.pathname);
  app.classList.toggle('codinh', !!app.querySelector('.dinh'));
  document.querySelectorAll('#nav a').forEach(x => x.classList.toggle('on', x.dataset.t === (location.pathname.split('/')[1] || '')));
}
if (typeof document !== 'undefined') {
document.addEventListener('input', e => { if (e.target.id === 'tim') { tu = e.target.value; $('#kq').innerHTML = location.pathname.startsWith('/kho') ? dsSP() : dsMon(); } });
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.hong) { const d = document.createElement('div'); d.className = t.className; d.textContent = t.dataset.hong; t.replaceWith(d); } }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-them],[data-nguoi],[data-trai],[data-loc],[data-nsp],[data-bo-sp],[data-bo-cho],[data-xoa-het],[data-chep],[data-gui],[data-bep],[data-thich],[data-ics],[data-in],.buoc li');
  if (!t) return;
  const d = t.dataset;
  if (t.matches('.buoc li')) t.classList.toggle('xong');
  else if ('them' in d) themMon(d.them.split(','), d.so ? +d.so : nguoi);
  else if ('nguoi' in d) { nguoi = +d.nguoi; ghi('nguoi', nguoi); ve(); }
  else if ('trai' in d) { loaiTrai = d.trai; ghi('loaiTrai', loaiTrai); ve(); }
  else if ('loc' in d) { loc = d.loc; if (!loc) tu = ''; ve(); if ('cuon' in d) $('#kq').scrollIntoView(); }
  else if ('thich' in d) { thich = thich.includes(d.thich) ? thich.filter(x => x !== d.thich) : [...thich, d.thich]; ghi('thich', thich); t.textContent = chuLuu(d.thich); bao(thich.includes(d.thich) ? 'Đã lưu, xem ở mục "Đã lưu"' : 'Đã bỏ lưu'); }
  else if ('nsp' in d) { nhomSP = d.nsp; ve(); }
  else if ('boSp' in d) { gio.sp = gio.sp.filter(c => c !== d.boSp); demGio(); ve(); }
  else if ('boCho' in d) { gio.cho.splice(+d.boCho, 1); demGio(); ve(); }
  else if ('xoaHet' in d) { if (confirm('Dọn hết giỏ đi chợ?')) { gio = { sp: [], cho: [] }; demGio(); ve(); } }
  else if ('chep' in d) {
    const s = 'Giỏ đi chợ:\n' + [...gio.sp.filter(c => SP[c]).map(c => `- ${SP[c].ten}${SP[c].link ? ' ' + SP[c].link : ''}`), ...gio.cho.map(x => '- ' + x)].join('\n') + '\n(Link Shopee là link tiếp thị liên kết)';
    navigator.clipboard?.writeText(s).then(() => bao('Đã chép, bạn dán vào Zalo là gửi được'), () => prompt('Chép danh sách:', s));
  } else if ('gui' in d) {
    if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(() => {});
    else navigator.clipboard?.writeText(location.href).then(() => bao('Đã chép link'));
  } else if ('bep' in d) dungBep(CT[d.bep]);
  else if ('in' in d) print();
  else if ('ics' in d) {
    const ds = TRAI.filter(([x, ngay, , thieu]) => conLai(x) >= 0 && conLai(x) <= 365 && LOAI_TRAI[loaiTrai][1](thieu).includes(ngay));
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([tepLich(ds)], { type: 'text/calendar;charset=utf-8' })), download: 'lich-chay.ics' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    bao(`Đã tạo ${ds.length} ngày chay, mở tệp để thêm vào lịch`);
  }
});
if (LIEN_HE.zalo) { const zHref = LIEN_HE.zalo.startsWith('http') ? LIEN_HE.zalo : 'https://zalo.me/' + LIEN_HE.zalo; const zTen = LIEN_HE.zalo.startsWith('http') ? 'Nhóm Zalo' : 'Zalo ' + LIEN_HE.zalo.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3'); $('#lienhe').innerHTML = `· <a href="${E(zHref)}" target="_blank" rel="noopener"><u>${E(zTen)}</u></a>`; }
if (LIEN_HE.facebook) $('#lienhe').innerHTML += ` · <a href="${E(LIEN_HE.facebook)}" target="_blank" rel="noopener"><u>Facebook</u></a>`;
// Link kiểu cũ (#/mon/...) đã lỡ gửi đi thì chuyển sang đường dẫn mới
if (location.hash.startsWith('#/')) {
  const cu = location.hash.slice(1).replace('suon-non-rim', 'dam-nanh-rim').replace('bo-lat-xao-dau', 'dau-que-xao-dam');
  location.replace(cu.replace(/\/?$/, '/'));
}
const locDan = new URLSearchParams(location.search).get('loc');
if (Object.hasOwn(BO_LOC, locDan) || Object.hasOwn(NHOM_MON, locDan)) loc = locDan;
tu = new URLSearchParams(location.search).get('tu') || '';
// Đếm lượt xem trang bằng Vercel Web Analytics, chỉ chạy trên bản đã lên mạng
if (location.hostname.endsWith('.vercel.app')) document.head.append(Object.assign(document.createElement('script'), { src: '/_vercel/insights/script.js', defer: true }));
function applyCatalog(cat) {
  if (!cat || typeof cat !== 'object') return;
  if (Array.isArray(cat.nhom)) NHOM.splice(0, NHOM.length, ...cat.nhom);
  if (Array.isArray(cat.sanPham)) SAN_PHAM.splice(0, SAN_PHAM.length, ...cat.sanPham);
  if (Array.isArray(cat.dungCu)) DUNG_CU.splice(0, DUNG_CU.length, ...cat.dungCu);
  SP = Object.fromEntries(SAN_PHAM.map(p => [p.ma, p]));
}
function guiThongKe(ev) {
  try {
    const k = 'bcba_analytics_v1';
    const cur = doc(k, { visits: [], clicks: [] });
    if (ev.type === 'pageview') cur.visits = [...(cur.visits || []), ev].slice(-500);
    else if (ev.type === 'shopee_click') cur.clicks = [...(cur.clicks || []), ev].slice(-500);
    ghi(k, cur);
  } catch { /* ignore */ }
  try {
    const payload = JSON.stringify(ev);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
    }
  } catch { /* ignore */ }
}
const cachedCatalog = doc('bcba_catalog_v1', null);
if (cachedCatalog) applyCatalog(cachedCatalog);
demGio();
const doDau = () => document.documentElement.style.setProperty("--dau", document.querySelector("header").offsetHeight + "px"); doDau(); addEventListener("resize", doDau);
ve();
if (!location.pathname.startsWith('/admin')) {
  guiThongKe({
    type: 'pageview',
    path: location.pathname,
    title: document.title,
    referrer: document.referrer || '',
    device: innerWidth < 768 ? 'mobile' : 'desktop',
    ts: Date.now()
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="shopee.vn"]');
    if (!a) return;
    let ma = a.dataset.spMa || '';
    let ten = a.dataset.spTen || '';
    let gia = Number(a.dataset.spGia) || 0;
    let nhom = a.dataset.spNhom || '';
    if (!ma) {
      const found = SAN_PHAM.find(p => p.link === a.href) || DUNG_CU.find(d => d.link === a.href);
      if (found) {
        ma = found.ma;
        ten = found.ten;
        gia = found.gia || 0;
        nhom = found.nhom || 'DC';
      }
    }
    guiThongKe({
      type: 'shopee_click',
      ma,
      ten: ten || a.closest('.the')?.querySelector('h3')?.textContent?.trim() || 'Sản phẩm Shopee',
      nhom: nhom || 'khac',
      gia,
      path: location.pathname,
      url: a.href,
      device: innerWidth < 768 ? 'mobile' : 'desktop',
      ts: Date.now()
    });
  }, true);
}
fetch('/api/catalog', { cache: 'no-store' })
  .then(r => (r.ok ? r.json() : null))
  .then(d => {
    if (d && d.catalog) {
      applyCatalog(d.catalog);
      ghi('bcba_catalog_v1', d.catalog);
      ve();
    }
  })
  .catch(() => {});
}
