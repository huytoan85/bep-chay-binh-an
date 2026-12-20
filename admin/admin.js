(() => {
  const AFFILIATE_ID = '17304110502';
  const STATIC_CRED_HASH = '823dc8e2dc197248fb32a9e621c2af3e09e3de6bece709eda1ce7111ca019b40';
  const TOKEN_KEY = 'bcba_admin_token';
  const LOCAL_CATALOG_KEY = 'bcba_catalog_v1';
  const LOCAL_ANALYTICS_KEY = 'bcba_analytics_v1';

  const DEFAULT_NHOM = structuredClone(NHOM);
  const DEFAULT_SP = structuredClone(SAN_PHAM);
  const DEFAULT_DC = structuredClone(DUNG_CU);

  let state = {
    token: sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '',
    storageMode: 'checking',
    range: '7d',
    kind: 'sp',
    visits: [],
    clicks: [],
    nhom: structuredClone(NHOM),
    sanPham: structuredClone(SAN_PHAM),
    dungCu: structuredClone(DUNG_CU),
    clicksPage: 1,
    visitsPage: 1,
    clicksQuery: '',
    visitsQuery: '',
    itemsQuery: '',
    itemsCat: '',
  };

  const $ = s => document.querySelector(s);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const tien = n => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
  const khongDau = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  function toast(msg) {
    const el = $('#tb');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 2400);
  }

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function saveToken(token, remember) {
    state.token = token;
    sessionStorage.setItem(TOKEN_KEY, token);
    if (remember) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  function clearToken() {
    state.token = '';
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  function authHeaders() {
    return state.token ? { Authorization: `Bearer ${state.token}` } : {};
  }

  function setStorageBadge(mode) {
    state.storageMode = mode;
    const badge = $('#storageBadge');
    const labels = {
      file: ['Lưu trữ: Local JSON', false],
      kv: ['Lưu trữ: Cloud KV', false],
      tmp: ['Lưu trữ: Vercel /tmp (tạm thời)', true],
      local: ['Lưu trữ: Trình duyệt (Static)', true],
    };
    const [text, warn] = labels[mode] || ['Đang kết nối...', false];
    badge.textContent = text;
    badge.classList.toggle('warn', warn);
  }

  async function checkExistingSession() {
    if (!state.token) return false;
    if (state.token === 'static-local-session') {
      setStorageBadge('local');
      return true;
    }
    try {
      const res = await fetch('/api/auth', { headers: authHeaders(), cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        setStorageBadge(d.storageMode || 'file');
        return true;
      }
      if (res.status === 401) {
        clearToken();
        return false;
      }
    } catch {
      return false;
    }
    return false;
  }

  async function handleLogin(e) {
    e.preventDefault();
    const user = $('#loginUser').value.trim();
    const pass = $('#loginPass').value;
    const remember = $('#loginRemember').checked;
    const errEl = $('#loginErr');
    errEl.hidden = true;
    $('#loginBtn').disabled = true;

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass }),
      });

      if (res.status === 404) {
        throw new Error('STATIC_FALLBACK');
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        errEl.textContent = data.error || 'Sai tên đăng nhập hoặc mật khẩu';
        errEl.hidden = false;
        return;
      }
      saveToken(data.token, remember);
      setStorageBadge(data.storageMode || 'file');
      await enterAdmin();
    } catch (err) {
      if (err.message === 'STATIC_FALLBACK' || err instanceof TypeError) {
        const hash = await sha256Hex(`${user}:${pass}`);
        if (hash === STATIC_CRED_HASH) {
          saveToken('static-local-session', remember);
          setStorageBadge('local');
          await enterAdmin();
          return;
        }
        errEl.textContent = 'Sai tên đăng nhập hoặc mật khẩu';
        errEl.hidden = false;
      } else {
        errEl.textContent = 'Không thể kết nối máy chủ đăng nhập';
        errEl.hidden = false;
      }
    } finally {
      $('#loginBtn').disabled = false;
    }
  }

  async function enterAdmin() {
    $('#loginGate').hidden = true;
    $('#adminApp').hidden = false;
    await Promise.all([loadStats(), loadCatalog()]);
    renderAll();
  }

  async function loadStats() {
    let localData = { visits: [], clicks: [] };
    try {
      localData = JSON.parse(localStorage.getItem(LOCAL_ANALYTICS_KEY) || '{"visits":[],"clicks":[]}');
    } catch { /* ignore */ }

    if (state.token && state.token !== 'static-local-session') {
      try {
        const res = await fetch('/api/stats', { headers: authHeaders(), cache: 'no-store' });
        if (res.ok) {
          const d = await res.json();
          setStorageBadge(d.storageMode || state.storageMode);
          state.visits = Array.isArray(d.visits) ? d.visits : [];
          state.clicks = Array.isArray(d.clicks) ? d.clicks : [];
          return;
        }
      } catch { /* fallback below */ }
    }
    state.visits = Array.isArray(localData.visits) ? localData.visits : [];
    state.clicks = Array.isArray(localData.clicks) ? localData.clicks : [];
  }

  async function loadCatalog() {
    let localCat = null;
    try {
      localCat = JSON.parse(localStorage.getItem(LOCAL_CATALOG_KEY) || 'null');
    } catch { /* ignore */ }

    if (state.storageMode !== 'local') {
      try {
        const res = await fetch('/api/catalog', { cache: 'no-store' });
        if (res.ok) {
          const d = await res.json();
          if (d.catalog) {
            state.nhom = d.catalog.nhom || structuredClone(DEFAULT_NHOM);
            state.sanPham = d.catalog.sanPham || structuredClone(DEFAULT_SP);
            state.dungCu = d.catalog.dungCu || structuredClone(DEFAULT_DC);
            localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(d.catalog));
            return;
          }
        }
      } catch { /* fallback below */ }
    }

    if (localCat) {
      state.nhom = localCat.nhom || structuredClone(DEFAULT_NHOM);
      state.sanPham = localCat.sanPham || structuredClone(DEFAULT_SP);
      state.dungCu = localCat.dungCu || structuredClone(DEFAULT_DC);
    }
  }

  async function saveCatalog() {
    const payload = {
      nhom: state.nhom,
      sanPham: state.sanPham,
      dungCu: state.dungCu,
      updatedAt: Date.now(),
    };
    localStorage.setItem(LOCAL_CATALOG_KEY, JSON.stringify(payload));

    if (state.token && state.token !== 'static-local-session') {
      try {
        const res = await fetch('/api/catalog', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('API save failed');
      } catch {
        toast('Đã lưu cục bộ (chưa đồng bộ được server)');
        return;
      }
    }
    toast('Đã lưu thay đổi danh mục');
  }

  function filterByRange(items) {
    const now = new Date();
    let minTs = 0;
    if (state.range === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      minTs = start.getTime();
    } else if (state.range === '7d') {
      minTs = Date.now() - 7 * 864e5;
    } else if (state.range === '30d') {
      minTs = Date.now() - 30 * 864e5;
    }
    return items.filter(x => (Number(x.ts) || 0) >= minTs);
  }

  function fmtTime(ts) {
    if (!ts) return '—';
    const d = new Date(Number(ts));
    return d.toLocaleString('vi-VN', { hour12: false });
  }

  function renderDashboard() {
    const visits = filterByRange(state.visits);
    const clicks = filterByRange(state.clicks);

    const mobileVisits = visits.filter(v => v.device === 'mobile').length;
    const desktopVisits = visits.length - mobileVisits;
    $('#kpiVisits').textContent = visits.length.toLocaleString('vi-VN');
    $('#kpiVisitsSub').textContent = `${mobileVisits} mobile · ${desktopVisits} desktop`;

    const uniqueClicked = new Set(clicks.map(c => c.ma || c.ten)).size;
    $('#kpiClicks').textContent = clicks.length.toLocaleString('vi-VN');
    $('#kpiClicksSub').textContent = `${uniqueClicked} sản phẩm khác nhau`;

    const ctr = visits.length ? ((clicks.length / visits.length) * 100).toFixed(1) : '0.0';
    $('#kpiCtr').textContent = `${ctr}%`;

    // Top products
    const prodMap = new Map();
    for (const c of clicks) {
      const key = `${c.ma || '-'}||${c.ten || c.url || 'Sản phẩm'}`;
      prodMap.set(key, (prodMap.get(key) || 0) + 1);
    }
    const topProds = [...prodMap.entries()]
      .map(([k, count]) => {
        const [ma, ten] = k.split('||');
        return { ma, ten, count };
      })
      .sort((a, b) => b.count - a.count);

    if (topProds.length) {
      $('#kpiTopItem').textContent = topProds[0].ten;
      $('#kpiTopItemSub').textContent = `${topProds[0].count} lượt click`;
    } else {
      $('#kpiTopItem').textContent = '—';
      $('#kpiTopItemSub').textContent = 'Chưa có dữ liệu click';
    }

    $('#topProductsBody').innerHTML = topProds.slice(0, 10).map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><code>${E(p.ma)}</code></td>
        <td>${E(p.ten)}</td>
        <td><b>${p.count}</b></td>
      </tr>
    `).join('') || '<tr><td colspan="4" class="muted">Chưa có lượt click nào.</td></tr>';

    // Top pages
    const pageMap = new Map();
    for (const v of visits) {
      const p = v.path || '/';
      pageMap.set(p, (pageMap.get(p) || 0) + 1);
    }
    const topPages = [...pageMap.entries()]
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count);

    $('#topPagesBody').innerHTML = topPages.slice(0, 10).map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><code>${E(p.path)}</code></td>
        <td><b>${p.count}</b></td>
      </tr>
    `).join('') || '<tr><td colspan="3" class="muted">Chưa có lượt truy cập nào.</td></tr>';

    // Daily chart (14 days)
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 864e5);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({ key, label: `${d.getDate()}/${d.getMonth() + 1}`, v: 0, c: 0 });
    }
    const dayMap = Object.fromEntries(days.map(d => [d.key, d]));
    for (const x of state.visits) {
      const d = new Date(Number(x.ts));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (dayMap[key]) dayMap[key].v++;
    }
    for (const x of state.clicks) {
      const d = new Date(Number(x.ts));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (dayMap[key]) dayMap[key].c++;
    }
    const maxVal = Math.max(1, ...days.flatMap(d => [d.v, d.c]));
    $('#dailyChart').innerHTML = days.map(d => `
      <div class="barCol" title="${d.label}: ${d.v} truy cập, ${d.c} click Shopee">
        <div class="bars">
          <div class="bar v" style="height:${Math.max(2, Math.round((d.v / maxVal) * 124))}px"></div>
          <div class="bar c" style="height:${Math.max(2, Math.round((d.c / maxVal) * 124))}px"></div>
        </div>
        <span class="barLbl">${d.label}</span>
      </div>
    `).join('');

    // Clicks history
    const cq = khongDau(state.clicksQuery);
    const filteredClicks = [...clicks].reverse().filter(c =>
      !cq || khongDau(`${c.ma} ${c.ten} ${c.path} ${c.nhom}`).includes(cq)
    );
    const pageSize = 15;
    const totalClickPages = Math.max(1, Math.ceil(filteredClicks.length / pageSize));
    state.clicksPage = Math.min(state.clicksPage, totalClickPages);
    const clickSlice = filteredClicks.slice((state.clicksPage - 1) * pageSize, state.clicksPage * pageSize);

    $('#clicksHistoryBody').innerHTML = clickSlice.map(c => `
      <tr>
        <td>${E(fmtTime(c.ts))}</td>
        <td><code>${E(c.ma || '—')}</code></td>
        <td>${E(c.ten || '—')}</td>
        <td><span class="pill">${E(c.nhom || '—')}</span></td>
        <td><code>${E(c.path || '/')}</code></td>
        <td><span class="pill ${c.device === 'mobile' ? 'mobile' : ''}">${E(c.device || 'desktop')}</span></td>
        <td>${c.url ? `<a href="${E(c.url)}" target="_blank" rel="noopener">Mở ↗</a>` : '—'}</td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="muted">Không có lịch sử click phù hợp.</td></tr>';

    $('#clicksPager').innerHTML = renderPager('clicks', state.clicksPage, totalClickPages, filteredClicks.length);

    // Visits history
    const vq = khongDau(state.visitsQuery);
    const filteredVisits = [...visits].reverse().filter(v =>
      !vq || khongDau(`${v.path} ${v.title} ${v.referrer}`).includes(vq)
    );
    const totalVisitPages = Math.max(1, Math.ceil(filteredVisits.length / pageSize));
    state.visitsPage = Math.min(state.visitsPage, totalVisitPages);
    const visitSlice = filteredVisits.slice((state.visitsPage - 1) * pageSize, state.visitsPage * pageSize);

    $('#visitsHistoryBody').innerHTML = visitSlice.map(v => `
      <tr>
        <td>${E(fmtTime(v.ts))}</td>
        <td><code>${E(v.path || '/')}</code></td>
        <td>${E(v.title || '—')}</td>
        <td>${E(v.referrer || 'Trực tiếp')}</td>
        <td><span class="pill ${v.device === 'mobile' ? 'mobile' : ''}">${E(v.device || 'desktop')}</span></td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="muted">Không có lịch sử truy cập phù hợp.</td></tr>';

    $('#visitsPager').innerHTML = renderPager('visits', state.visitsPage, totalVisitPages, filteredVisits.length);
  }

  function renderPager(which, page, total, count) {
    return `
      <span>Tổng: <b>${count}</b> dòng · Trang ${page}/${total}</span>
      <button class="btn ghost sm" data-page="${which}:${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button>
      <button class="btn ghost sm" data-page="${which}:${page + 1}" ${page >= total ? 'disabled' : ''}>Sau →</button>
    `;
  }

  function renderProducts() {
    $('#countSp').textContent = state.sanPham.length;
    $('#countDc').textContent = state.dungCu.length;

    const nhomMap = Object.fromEntries(state.nhom.map(n => [n.id, n.ten]));
    const filterSel = $('#filterCat');
    const prevCat = state.itemsCat;
    filterSel.innerHTML = `<option value="">Tất cả nhóm hàng</option>` +
      state.nhom.map(n => `<option value="${E(n.id)}">${E(n.ten)}</option>`).join('');
    filterSel.value = prevCat;
    filterSel.hidden = state.kind === 'dc';

    const q = khongDau(state.itemsQuery);

    if (state.kind === 'sp') {
      $('#itemsHeadRow').innerHTML = '<th>Ảnh</th><th>Mã</th><th>Tên sản phẩm</th><th>Nhóm</th><th>Giá</th><th>Hàng lạnh</th><th>Link Shopee</th><th>Thao tác</th>';
      const list = state.sanPham.filter(p =>
        (!state.itemsCat || p.nhom === state.itemsCat) &&
        (!q || khongDau(`${p.ma} ${p.ten}`).includes(q))
      );
      $('#itemsBody').innerHTML = list.map(p => `
        <tr>
          <td>${p.anh ? `<img class="thumb" src="${E(p.anh)}" alt="" referrerpolicy="no-referrer">` : '<div class="iconCell">🌿</div>'}</td>
          <td><code>${E(p.ma)}</code></td>
          <td><b>${E(p.ten)}</b></td>
          <td><span class="pill">${E(nhomMap[p.nhom] || p.nhom)}</span></td>
          <td>${tien(p.gia)}</td>
          <td>${p.lanh ? '<span class="pill cold">Hàng lạnh</span>' : '—'}</td>
          <td>${p.link ? `<a href="${E(p.link)}" target="_blank" rel="noopener">Shopee ↗</a>` : '—'}</td>
          <td>
            <div class="actRow">
              <button class="btn ghost sm" data-edit-item="sp:${E(p.ma)}">Sửa</button>
              <button class="btn dangerGhost sm" data-del-item="sp:${E(p.ma)}">Xóa</button>
            </div>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="muted">Không tìm thấy sản phẩm nào.</td></tr>';
    } else {
      $('#itemsHeadRow').innerHTML = '<th>Icon</th><th>Mã</th><th>Tên dụng cụ</th><th>Mô tả</th><th>Giá</th><th>Link Shopee</th><th>Thao tác</th>';
      const list = state.dungCu.filter(d =>
        !q || khongDau(`${d.ma} ${d.ten} ${d.mo}`).includes(q)
      );
      $('#itemsBody').innerHTML = list.map(d => `
        <tr>
          <td class="iconCell">${E(d.icon || '🍳')}</td>
          <td><code>${E(d.ma)}</code></td>
          <td><b>${E(d.ten)}</b></td>
          <td>${E(d.mo || '')}</td>
          <td>${tien(d.gia)}</td>
          <td>${d.link ? `<a href="${E(d.link)}" target="_blank" rel="noopener">Shopee ↗</a>` : '—'}</td>
          <td>
            <div class="actRow">
              <button class="btn ghost sm" data-edit-item="dc:${E(d.ma)}">Sửa</button>
              <button class="btn dangerGhost sm" data-del-item="dc:${E(d.ma)}">Xóa</button>
            </div>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="7" class="muted">Không tìm thấy dụng cụ nào.</td></tr>';
    }
  }

  function renderCategories() {
    $('#catsBody').innerHTML = state.nhom.map((n, idx) => {
      const count = state.sanPham.filter(p => p.nhom === n.id).length;
      return `
        <tr>
          <td><code>${E(n.id)}</code></td>
          <td><b>${E(n.ten)}</b></td>
          <td>${count} sản phẩm</td>
          <td>
            <div class="actRow">
              <button class="btn ghost sm" data-move-cat="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="btn ghost sm" data-move-cat="${idx}:1" ${idx === state.nhom.length - 1 ? 'disabled' : ''}>↓</button>
            </div>
          </td>
          <td>
            <div class="actRow">
              <button class="btn ghost sm" data-edit-cat="${E(n.id)}">Sửa</button>
              <button class="btn dangerGhost sm" data-del-cat="${E(n.id)}">Xóa</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAll() {
    renderDashboard();
    renderProducts();
    renderCategories();
  }

  function openItemModal(kind, ma = '') {
    const isDc = kind === 'dc';
    const item = ma ? (isDc ? state.dungCu : state.sanPham).find(x => x.ma === ma) : null;
    $('#itemKind').value = kind;
    $('#itemOrigMa').value = ma;
    $('#itemModalTitle').textContent = item ? `Sửa ${isDc ? 'dụng cụ' : 'sản phẩm'} (${ma})` : `Thêm ${isDc ? 'dụng cụ' : 'sản phẩm'} mới`;

    $('#wrapNhom').hidden = isDc;
    $('#wrapLanh').hidden = isDc;
    $('#wrapAnh').hidden = isDc;
    $('#wrapIcon').hidden = !isDc;
    $('#wrapMo').hidden = !isDc;

    $('#fNhom').innerHTML = state.nhom.map(n => `<option value="${E(n.id)}">${E(n.ten)}</option>`).join('');

    $('#fMa').value = item?.ma || '';
    $('#fTen').value = item?.ten || '';
    $('#fGia').value = item?.gia ?? '';
    $('#fLink').value = item?.link || '';

    if (isDc) {
      $('#fIcon').value = item?.icon || '🍳';
      $('#fMo').value = item?.mo || '';
      $('#imgPreviewBox').hidden = true;
    } else {
      $('#fNhom').value = item?.nhom || state.nhom[0]?.id || '';
      $('#fLanh').checked = Boolean(item?.lanh);
      $('#fAnh').value = item?.anh || '';
      updateImgPreview();
    }
    $('#itemModal').hidden = false;
  }

  function updateImgPreview() {
    const url = $('#fAnh').value.trim();
    if (url && !$('#wrapAnh').hidden) {
      $('#imgPreview').src = url;
      $('#imgPreviewBox').hidden = false;
    } else {
      $('#imgPreviewBox').hidden = true;
    }
  }

  function convertToShopeeAff(rawUrl) {
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    try {
      const u = new URL(trimmed);
      if (u.hostname.includes('s.shopee.vn') && u.pathname.includes('an_redir')) {
        u.searchParams.set('affiliate_id', AFFILIATE_ID);
        if (!u.searchParams.get('sub_id')) u.searchParams.set('sub_id', 'bepchay');
        return u.toString();
      }
      const m1 = trimmed.match(/\/opaanlp\/(\d+)\/(\d+)/);
      const m2 = !m1 && trimmed.match(/\/product\/(\d+)\/(\d+)/);
      const m3 = !m1 && !m2 && trimmed.match(/-i\.(\d+)\.(\d+)/);
      const match = m1 || m2 || m3;
      const origin = match
        ? `https://shopee.vn/product/${match[1]}/${match[2]}`
        : `${u.origin}${u.pathname}`;
      return `https://s.shopee.vn/an_redir?origin_link=${encodeURIComponent(origin)}&affiliate_id=${AFFILIATE_ID}&sub_id=bepchay`;
    } catch {
      return trimmed;
    }
  }

  function exportCsv(rows, headers, filename) {
    const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const lines = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: filename,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function exportDuLieuJs() {
    const out = [
      `// Tệp cấu hình Bếp Chay Bình An. Link affiliate Shopee ID ${AFFILIATE_ID} (sub_id = bepchay).`,
      `const LIEN_HE=${JSON.stringify(LIEN_HE)};`,
      `const NGAY_GIA=${JSON.stringify(NGAY_GIA)};`,
      `const NHOM=${JSON.stringify(state.nhom)};`,
      `const LICH=${JSON.stringify(LICH)};`,
      `const TRAI=${JSON.stringify(TRAI)};`,
      `const LE=${JSON.stringify(LE)};`,
      `const DINH_DUONG=${JSON.stringify(DINH_DUONG)};`,
      `const LUU_Y=${JSON.stringify(LUU_Y)};`,
      `const DUNG_CU=${JSON.stringify(state.dungCu, null, 0)};`,
      `const SAN_PHAM=${JSON.stringify(state.sanPham)};`,
    ].join('\n');
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([out], { type: 'application/javascript;charset=utf-8' })),
      download: 'du-lieu.js',
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Đã tải tệp du-lieu.js mới');
  }

  // Event bindings
  $('#loginForm').addEventListener('submit', handleLogin);
  $('#btnLogout').addEventListener('click', () => {
    clearToken();
    $('#adminApp').hidden = true;
    $('#loginGate').hidden = false;
    $('#loginPass').value = '';
  });

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b === btn));
      document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === `tab-${btn.dataset.tab}`));
    });
  });

  $('#rangeFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-range]');
    if (!b) return;
    state.range = b.dataset.range;
    document.querySelectorAll('#rangeFilter .segBtn').forEach(x => x.classList.toggle('on', x === b));
    state.clicksPage = 1;
    state.visitsPage = 1;
    renderDashboard();
  });

  $('#btnRefreshStats').addEventListener('click', async () => {
    await loadStats();
    renderDashboard();
    toast('Đã làm mới số liệu thống kê');
  });

  $('#btnClearStats').addEventListener('click', async () => {
    if (!confirm('Xóa toàn bộ lịch sử truy cập và lịch sử click Shopee?')) return;
    localStorage.removeItem(LOCAL_ANALYTICS_KEY);
    if (state.token && state.token !== 'static-local-session') {
      await fetch('/api/stats?scope=all', { method: 'DELETE', headers: authHeaders() }).catch(() => {});
    }
    state.visits = [];
    state.clicks = [];
    renderDashboard();
    toast('Đã xóa lịch sử thống kê');
  });

  $('#btnExportClicksCsv').addEventListener('click', () => {
    const rows = filterByRange(state.clicks).map(c => [fmtTime(c.ts), c.ma, c.ten, c.nhom, c.gia, c.path, c.device, c.url]);
    exportCsv(rows, ['Thời gian', 'Mã', 'Sản phẩm', 'Nhóm', 'Giá', 'Trang nguồn', 'Thiết bị', 'Link'], 'lich-su-click-shopee.csv');
  });

  $('#btnExportVisitsCsv').addEventListener('click', () => {
    const rows = filterByRange(state.visits).map(v => [fmtTime(v.ts), v.path, v.title, v.referrer || 'Trực tiếp', v.device]);
    exportCsv(rows, ['Thời gian', 'Đường dẫn', 'Tiêu đề', 'Nguồn giới thiệu', 'Thiết bị'], 'lich-su-truy-cap.csv');
  });

  $('#searchClicks').addEventListener('input', e => {
    state.clicksQuery = e.target.value;
    state.clicksPage = 1;
    renderDashboard();
  });
  $('#searchVisits').addEventListener('input', e => {
    state.visitsQuery = e.target.value;
    state.visitsPage = 1;
    renderDashboard();
  });

  document.addEventListener('click', e => {
    const pBtn = e.target.closest('[data-page]');
    if (pBtn) {
      const [which, pageStr] = pBtn.dataset.page.split(':');
      if (which === 'clicks') state.clicksPage = Number(pageStr);
      else state.visitsPage = Number(pageStr);
      renderDashboard();
      return;
    }

    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
      $(`#${closeBtn.dataset.closeModal}`).hidden = true;
      return;
    }

    const editItem = e.target.closest('[data-edit-item]');
    if (editItem) {
      const [kind, ma] = editItem.dataset.editItem.split(':');
      openItemModal(kind, ma);
      return;
    }

    const delItem = e.target.closest('[data-del-item]');
    if (delItem) {
      const [kind, ma] = delItem.dataset.delItem.split(':');
      if (!confirm(`Xóa mã ${ma}?`)) return;
      if (kind === 'dc') state.dungCu = state.dungCu.filter(x => x.ma !== ma);
      else state.sanPham = state.sanPham.filter(x => x.ma !== ma);
      saveCatalog().then(renderAll);
      return;
    }

    const editCat = e.target.closest('[data-edit-cat]');
    if (editCat) {
      const id = editCat.dataset.editCat;
      const cat = state.nhom.find(n => n.id === id);
      if (!cat) return;
      $('#catOrigId').value = cat.id;
      $('#catModalTitle').textContent = `Sửa nhóm (${cat.id})`;
      $('#cId').value = cat.id;
      $('#cTen').value = cat.ten;
      $('#catModal').hidden = false;
      return;
    }

    const delCat = e.target.closest('[data-del-cat]');
    if (delCat) {
      const id = delCat.dataset.delCat;
      const used = state.sanPham.filter(p => p.nhom === id).length;
      if (used > 0 && !confirm(`Nhóm "${id}" đang có ${used} sản phẩm. Vẫn xóa nhóm này?`)) return;
      if (used === 0 && !confirm(`Xóa nhóm "${id}"?`)) return;
      state.nhom = state.nhom.filter(n => n.id !== id);
      saveCatalog().then(renderAll);
      return;
    }

    const moveCat = e.target.closest('[data-move-cat]');
    if (moveCat) {
      const [idxStr, dirStr] = moveCat.dataset.moveCat.split(':');
      const idx = Number(idxStr), next = idx + Number(dirStr);
      if (next < 0 || next >= state.nhom.length) return;
      const [moved] = state.nhom.splice(idx, 1);
      state.nhom.splice(next, 0, moved);
      saveCatalog().then(renderAll);
    }
  });

  $('#catalogTypeToggle').addEventListener('click', e => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    state.kind = b.dataset.kind;
    document.querySelectorAll('#catalogTypeToggle .segBtn').forEach(x => x.classList.toggle('on', x === b));
    renderProducts();
  });

  $('#searchItems').addEventListener('input', e => {
    state.itemsQuery = e.target.value;
    renderProducts();
  });
  $('#filterCat').addEventListener('change', e => {
    state.itemsCat = e.target.value;
    renderProducts();
  });

  $('#btnAddItem').addEventListener('click', () => openItemModal(state.kind));
  $('#fAnh').addEventListener('input', updateImgPreview);
  $('#btnMakeAff').addEventListener('click', () => {
    const converted = convertToShopeeAff($('#fLink').value);
    if (!converted) {
      toast('Vui lòng dán link Shopee trước');
      return;
    }
    $('#fLink').value = converted;
    toast(`Đã gắn Affiliate ID ${AFFILIATE_ID}`);
  });

  $('#itemForm').addEventListener('submit', async e => {
    e.preventDefault();
    const kind = $('#itemKind').value;
    const origMa = $('#itemOrigMa').value;
    const ma = $('#fMa').value.trim().toUpperCase();
    const ten = $('#fTen').value.trim();
    const gia = Number($('#fGia').value) || 0;
    const link = $('#fLink').value.trim();
    if (!ma || !ten) return;

    const arr = kind === 'dc' ? state.dungCu : state.sanPham;
    if (ma !== origMa && arr.some(x => x.ma === ma)) {
      toast(`Mã ${ma} đã tồn tại!`);
      return;
    }

    const record = kind === 'dc'
      ? { ma, icon: $('#fIcon').value.trim() || '🍳', ten, mo: $('#fMo').value.trim(), gia, link }
      : { ma, nhom: $('#fNhom').value, ten, gia, lanh: $('#fLanh').checked, anh: $('#fAnh').value.trim(), link };

    if (origMa) {
      const idx = arr.findIndex(x => x.ma === origMa);
      if (idx >= 0) arr[idx] = record;
      else arr.unshift(record);
    } else {
      arr.unshift(record);
    }

    $('#itemModal').hidden = true;
    await saveCatalog();
    renderAll();
  });

  $('#btnAddCat').addEventListener('click', () => {
    $('#catOrigId').value = '';
    $('#catModalTitle').textContent = 'Thêm nhóm hàng mới';
    $('#cId').value = '';
    $('#cTen').value = '';
    $('#catModal').hidden = false;
  });

  $('#catForm').addEventListener('submit', async e => {
    e.preventDefault();
    const origId = $('#catOrigId').value;
    const id = $('#cId').value.trim();
    const ten = $('#cTen').value.trim();
    if (!id || !ten) return;
    if (id !== origId && state.nhom.some(n => n.id === id)) {
      toast(`ID nhóm "${id}" đã tồn tại!`);
      return;
    }
    if (origId) {
      const idx = state.nhom.findIndex(n => n.id === origId);
      if (idx >= 0) state.nhom[idx] = { id, ten };
      if (origId !== id) {
        state.sanPham.forEach(p => { if (p.nhom === origId) p.nhom = id; });
      }
    } else {
      state.nhom.push({ id, ten });
    }
    $('#catModal').hidden = true;
    await saveCatalog();
    renderAll();
  });

  $('#btnResetCatalog').addEventListener('click', async () => {
    if (!confirm('Khôi phục toàn bộ danh mục sản phẩm, dụng cụ và nhóm hàng về mặc định ban đầu?')) return;
    state.nhom = structuredClone(DEFAULT_NHOM);
    state.sanPham = structuredClone(DEFAULT_SP);
    state.dungCu = structuredClone(DEFAULT_DC);
    localStorage.removeItem(LOCAL_CATALOG_KEY);
    if (state.token && state.token !== 'static-local-session') {
      await fetch('/api/catalog', { method: 'DELETE', headers: authHeaders() }).catch(() => {});
    }
    renderAll();
    toast('Đã khôi phục danh mục mặc định');
  });

  $('#btnExportJs').addEventListener('click', exportDuLieuJs);

  // Boot
  checkExistingSession().then(ok => {
    if (ok) enterAdmin();
  });
})();
