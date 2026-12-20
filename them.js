// Các phần thêm: dinh dưỡng, nước dùng và sáu vị, thực đơn 30 ngày, nhắc ngày chay, chế độ đứng bếp.
// Nạp trước app.js; chỉ khai báo, dùng E, CT, tenThang... của app.js khi chạy.

function hopDinhDuong(id) {
  const [kcal, dam, beo, bot, thieu, locBa] = DINH_DUONG[id];
  return `<div class="dd"><b>Ước tính cho mỗi người</b><div><span><i>${kcal}</i>kcal</span><span><i>${dam} g</i>đạm</span><span><i>${beo} g</i>béo</span><span><i>${bot} g</i>bột đường</span></div>
  <p class="ghi">${thieu.length ? 'Chưa gồm ' + E(thieu.join(', ')) + '. ' : ''}${locBa ? 'Tính cả bã đậu, lọc bỏ bã thì thấp hơn. ' : ''}<a href="/dinh-duong/"><u>Cách tính và lưu ý B12, muối</u></a></p></div>`;
}
function dinhDuongMam(m) {
  const tong = m.mon.reduce((a, id) => a.map((v, i) => v + DINH_DUONG[id][i]), [0, 0]).map(v => Math.round(v * suat(m) / parseInt(m.nguoi)));
  return `<p class="ghi">Mâm cho ${parseInt(m.nguoi)} người, mỗi người khoảng <b>${tong[0]} kcal</b>, <b>${tong[1]} g đạm</b>${m.mon.some(i => ['com', 'nuoc'].includes(CT[i].nhom)) ? '' : ' (chưa kể cơm trắng)'}. <a href="/dinh-duong/"><u>Đây là số ước tính</u></a>.</p>`;
}

function trangDinhDuong() {
  return `<article class="bai"><h1>Ăn chay cho đủ chất</h1>
  <h2>Số trên mỗi món tính thế nào</h2><p>Lấy khối lượng nguyên liệu trong công thức, nhân với số trên 100 g của <b>Bảng thành phần thực phẩm Việt Nam</b> (Viện Dinh dưỡng, 2007), rồi chia 4 người. Nước cốt dừa và tempeh không có trong bảng nên dùng số tham khảo của Bộ Nông nghiệp Mỹ (USDA).</p>
  <p>Đây là số ước tính: đậu hũ, nấm mỗi nơi một khác, dầu chiên thấm nhiều ít tùy tay. Gia vị đóng gói chưa tính. Chuyên gia dinh dưỡng chưa duyệt bảng này, nên người đang điều trị bệnh không dùng nó để tính khẩu phần.</p>
  <h2>Vitamin B12: đừng bỏ qua</h2><p>Rau, đậu, nấm, rong biển <b>không phải nguồn B12 đáng tin</b>. Người ăn chay trường, nhất là không dùng trứng sữa, nên chọn thực phẩm có ghi bổ sung B12 trên nhãn hoặc uống bổ sung theo hướng dẫn của bác sĩ, và thỉnh thoảng xét nghiệm.</p>
  <h2>Muối: chỗ dễ quá tay nhất của bếp chay</h2><p>Tổ chức Y tế Thế giới khuyên người lớn ăn dưới 5 g muối mỗi ngày (khoảng 2.000 mg natri). Theo bảng của Viện Dinh dưỡng, <b>1 muỗng canh nước tương (xì dầu)</b> đã có khoảng 1.000 mg natri. Đạm chay làm sẵn, viên gia vị, nước mắm chay cũng mặn. Nêm ít trước, nếm rồi mới thêm; chấm nhẹ tay.</p>
  <h2>Đạm, sắt, canxi</h2><ul><li>Mỗi bữa có một món từ đậu: đậu hũ, phù trúc, tempeh, đậu xanh, đậu đen.</li><li>Ăn xen đậu với ngũ cốc (gạo, bắp, lúa mì) trong ngày để đạm bổ sung cho nhau.</li><li>Ăn đậu, mè, rau xanh cùng thứ có vitamin C (cà chua, thơm, chanh) để dễ hấp thu sắt hơn.</li><li>Mè, đậu hũ, rau lá xanh đậm góp thêm canxi.</li></ul>
  <h2>Ai nên hỏi bác sĩ trước khi ăn chay trường</h2><p>Phụ nữ mang thai hoặc cho con bú, trẻ nhỏ, người cao tuổi ăn kém, người bệnh thận, tiểu đường hay đang uống thuốc dài ngày.</p></article>`;
}

const SAU_VI = [['Đắng', 'khổ qua (mướp đắng), rau đắng', 'Đắng trước, ngọt hậu; tập đón nhận điều khó mà lòng vẫn bình thản.'], ['Chua', 'me, chanh, thơm (dứa), cà chua', 'Mở vị, hợp nồi canh ngày nóng.'], ['Ngọt', 'củ cải, bắp, cà rốt, hạt sen', 'Ngọt từ rau củ, không cần nhiều đường.'], ['Cay', 'gừng, tiêu, ớt, sả', 'Cho món thêm ấm. Bếp chay không dùng hành, tỏi, hẹ, kiệu.'], ['Mặn', 'muối, tương, chao', 'Vừa đủ thì món có hồn, quá tay thì át hết vị khác.'], ['Nhạt', 'đậu hũ non, rau luộc, nước luộc rau', 'Vị khó nấu nhất: để vị thật của rau, đậu tự hiện ra.']];
const NUOC_DUNG = {
  nl: ['3 lít nước', '2 trái bắp bẻ khúc', '500 g củ cải trắng', '2 củ cà rốt', '1 củ đậu (miền Nam gọi củ sắn) khoảng 300 g', '10 tai nấm đông cô khô', '20 g gừng nướng', '1 muỗng cà phê muối'],
  buoc: ['Ngâm nấm 30 phút, lọc lấy nước ngâm, bỏ cặn.', 'Rửa củ, cắt khúc to để hầm không nát.', 'Đun sôi nước, cho bắp, củ đậu, cà rốt, củ cải vào, hớt bọt.', 'Hạ lửa thật nhỏ, mở hé nắp, hầm 45 phút.', 'Thêm nấm, nước ngâm nấm và gừng, hầm thêm 15 phút.', 'Cho muối, lọc lấy nước. Được khoảng 2,5 lít.'],
};
function trangNuocDung() {
  return `<article class="bai"><h1>Nước dùng chay và sáu vị</h1><p>Một nồi nước trong, ngọt từ rau củ, là gốc cho phở, bún, lẩu và canh. Nấu một lần, dùng được cho nhiều món.</p>
  <h2>Nồi nước dùng gốc</h2><div class="mon"><div class="hop"><h3>Nguyên liệu</h3><ul>${NUOC_DUNG.nl.map(x => `<li>${E(x)}</li>`).join('')}</ul></div><div class="hop"><h3>Cách làm</h3><ol class="buoc">${NUOC_DUNG.buoc.map(b => `<li><span>${E(b)}</span></li>`).join('')}</ol></div></div>
  <p class="meo"><b>Để dành:</b> làm nguội nhanh rồi cất ngăn mát, dùng trong 2 ngày; hoặc chia hộp, để ngăn đá.</p>
  <h2>Từ gốc đó đổi ra ba miền</h2><ul><li><b>Vị Bắc:</b> thêm quế, hồi rang, làm <a href="/mon/pho-chay/"><u>phở chay</u></a>.</li><li><b>Vị Huế:</b> thêm sả đập dập, mắm ruốc chay, làm <a href="/mon/bun-hue/"><u>bún Huế chay</u></a>.</li><li><b>Vị Nam:</b> thêm thơm, me, làm <a href="/mon/canh-chua/"><u>canh chua chay</u></a>.</li></ul>
  <h2>Tam đức, lục vị</h2><p>Lời cúng ngọ trong chùa có câu "Tam đức lục vị, cúng Phật cập Tăng": bữa cơm dâng cúng cần đủ <b>ba đức</b> (mềm nhẹ, sạch sẽ, đúng pháp) và <b>sáu vị</b> (đắng, chua, ngọt, cay, mặn, nhạt). Dưới đây là cách người nội trợ có thể đem ý ấy vào bếp nhà.</p>
  <div class="luoi">${SAU_VI.map(([a, b, c]) => `<div class="hop"><h3>${a}</h3><p class="phu">${b}</p><p>${c}</p></div>`).join('')}</div></article>`;
}

// 30 ngày: ngày thường cơm + món mặn + rau + canh; ngày thứ 7 mỗi tuần nấu một nồi cho cả nhà
function thucDon30() {
  const loc = (...n) => CONG_THUC.filter(r => n.includes(r.nhom)).map(r => r.id);
  const kho = loc('kho'), xao = [...loc('xao'), 'nom-su-hao'], canh = loc('canh'), noi = [...loc('nuoc'), ...loc('lau')], che = loc('che');
  let a = 0, b = 0, c = 0, d = 0;
  return Array.from({ length: 30 }, (_, i) => i % 7 === 6 ? [noi[d % noi.length], che[d++ % che.length]] : [kho[a++ % kho.length], xao[b++ % xao.length], canh[c++ % canh.length]]);
}
function trangThucDon() {
  return `<div class="td"><h1>Thực đơn chay 30 ngày</h1><p class="ghi">Quà của bếp: in ra dán tủ lạnh. Ngày thường ăn kèm cơm trắng; mỗi tuần có một ngày nấu một nồi bún, phở hoặc lẩu cho cả nhà.</p>
  <div class="nuts"><button class="nut" data-in>🖨 In hoặc lưu PDF</button><a class="nut tr" href="/mon/">Xem công thức</a></div>
  <table><thead><tr><th>Ngày</th><th>Món</th></tr></thead><tbody>${thucDon30().map((ds, i) => `<tr><th>${i + 1}</th><td>${ds.map(id => `<a href="/mon/${id}/">${E(CT[id].ten)}</a>`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>`;
}

// Tệp lịch .ics: mỗi ngày chay là một sự kiện cả ngày, báo lúc 19 giờ tối hôm trước
function tepLich(ds) {
  const so = d => d.replace(/-/g, '');
  const sau = d => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return so(x.toISOString().slice(0, 10)); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bep Chay Binh An//VI', 'CALSCALE:GREGORIAN',
    ...ds.flatMap(([d, ngay, thang, , nhuan]) => ['BEGIN:VEVENT', `UID:${so(d)}@bep-chay-binh-an`, `DTSTAMP:${so(d)}T000000Z`, `DTSTART;VALUE=DATE:${so(d)}`, `DTEND;VALUE=DATE:${sau(d)}`,
      `SUMMARY:Ngày chay ${ngay}/${thang} âm lịch${nhuan ? ' (tháng nhuận)' : ''}`, `DESCRIPTION:Gợi ý mâm chay: ${typeof location !== 'undefined' ? location.origin : ''}/mam/`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Mai là ngày chay\\, tối nay nhớ ngâm đậu\\, ngâm nấm.', 'TRIGGER:-PT5H', 'END:VALARM', 'END:VEVENT']),
    'END:VCALENDAR', ''].join('\r\n');
}

// Đứng bếp: mỗi lần một bước, chữ to, màn hình giữ sáng
function dungBep(r) {
  let i = -1, khoa;
  const hop = document.createElement('div');
  hop.className = 'bep';
  hop.setAttribute('role', 'dialog');
  hop.setAttribute('aria-label', 'Đứng bếp: ' + r.ten);
  const ve = () => {
    const nd = i < 0 ? `<h2>Đã chuẩn bị đủ chưa?</h2><ul>${r.nl.map(x => `<li>${E(theoNguoi(x[0]))}</li>`).join('')}</ul>` : `<p class="chu">${E(r.buoc[i])}</p>${i === r.buoc.length - 1 ? `<p class="meo"><b>Mẹo:</b> ${E(r.meo)}</p>` : ''}`;
    hop.innerHTML = `<div class="bepDau"><span>${E(r.ten)} · ${i < 0 ? `nấu cho ${nguoi} người` : `bước ${i + 1}/${r.buoc.length}`}</span><button data-b="dong" aria-label="Đóng">✕</button></div><div class="bepThan">${nd}</div>
    <div class="bepNut"><button class="nut tr" data-b="lui" ${i < 0 ? 'disabled' : ''}>← Trước</button><button class="nut" data-b="toi">${i < 0 ? 'Bắt đầu nấu' : i === r.buoc.length - 1 ? 'Xong, dọn cơm' : 'Tiếp →'}</button></div>`;
  };
  const dong = () => { hop.remove(); document.removeEventListener('keydown', phim); document.body.style.overflow = ''; khoa?.release().catch(() => {}); };
  const toi = () => { if (i === r.buoc.length - 1) dong(); else { i++; ve(); } };
  const lui = () => { if (i > -1) { i--; ve(); } };
  const phim = e => { if (e.key === 'Escape') dong(); else if (e.key === 'ArrowRight') toi(); else if (e.key === 'ArrowLeft') lui(); };
  hop.addEventListener('click', e => { const v = e.target.closest('[data-b]')?.dataset.b; if (v === 'dong') dong(); else if (v === 'toi') toi(); else if (v === 'lui') lui(); });
  document.addEventListener('keydown', phim);
  document.body.style.overflow = 'hidden';
  document.body.append(hop);
  ve();
  navigator.wakeLock?.request('screen').then(k => { khoa = k; }, () => {});
}
