// 텃밭: 씨앗 심기 → 물 주기 → 자라기 (공부 중엔 2배) → 수확 → 팔기. 가끔 값이 두 배인 황금 작물이 나와요.
(function (root) {
  const H = 3600000, M = 60000;
  // [키, 이름, 자라는 시간, 씨앗값, 기본 판매가, 다 자란 모습, 황금 가능]
  const CROPS = [
    ['radish', '무', 30 * M, 5, 8, ['.b.b.', '..b..', '.222.', '.222.', '..2..'], true],
    ['carrot', '당근', 1 * H, 8, 13, ['.b.b.', '..b..', '.eee.', '..e..', '..e..'], true],
    ['rice', '벼', 2 * H, 10, 19, ['h.h.h', '.hhh.', '..g..', '.bgb.', '..g..'], true],
    ['potato', '감자', 3 * H, 14, 26, ['..b..', '.bgb.', '77.77', '777.7', '.777.'], true],
    ['blueberry', '블루베리', 2.5 * H, 13, 24, ['.g.g.', '..g..', '.0.0.', '00000', '.0.0.'], true],
    ['tomato', '토마토', 4 * H, 18, 35, ['..g..', '.111.', '11211', '11111', '.111.'], true],
    ['corn', '옥수수', 6 * H, 25, 48, ['..g..', '.666.', 'b666b', 'b666b', '.666.'], true],
    ['strawberry', '딸기', 8 * H, 35, 64, ['.ggg.', '11111', '12121', '.111.', '..1..'], true],
    ['pumpkin', '호박', 5 * H, 22, 42, ['..g..', '.666.', '66g66', '66666', '.666.'], true],
    ['grape', '포도', 10 * H, 45, 92, ['..g..', '.f.f.', 'fffff', '.fff.', '..f..'], true],
    ['goldapple', '황금사과', 12 * H, 60, 110, ['..7..', '.jjj.', 'jjhjj', 'jjjjj', '.jjj.'], false],
    ['starmelon', '별빛 수박', 18 * H, 90, 160, ['..h..', '.gqg.', 'gqgqg', 'gqgqg', '.ggg.'], true],
    ['worldfruit', '세계수 열매', 24 * H, 150, 250, ['..m..', '.mhm.', 'mhjhm', '.mhm.', '..m..'], true]
  ];
  const STAGES = [['.....', '.....', '..b..', '.777.'], ['.....', '.....', '.b.b.', '..b..'], ['.....', 'b.b.b', '.bgb.', '..g..']];
  const GOLD_CHANCE = 0.07, PLOT_MAX = 8, PLOT_BASE = 40, PLOT_GROW = 1.6;
  const plotPrice = (n) => Math.round(PLOT_BASE * Math.pow(PLOT_GROW, n));
  const crop = (k) => CROPS.find((c) => c[0] === k);
  const dayIdx = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * M) / (24 * H));
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const factor = (i, d) => 0.9 + hash(i + 101, d) * 0.2;
  const sellPrice = (k, gold) => { const i = CROPS.findIndex((c) => c[0] === k); const td = root.EB_TODAY ? root.EB_TODAY() : {}; return Math.max(1, Math.round(CROPS[i][4] * factor(i, dayIdx()) * (gold ? 2 : 1) * (td.crop === k ? 2 : 1))); };
  const change = (k) => { const i = CROPS.findIndex((c) => c[0] === k), d = dayIdx(); return Math.round((factor(i, d) / factor(i, d - 1) - 1) * 1000) / 10; };
  const dur = (ms) => { if (ms <= 0) return '다 자랐어요'; const tm = Math.ceil(ms / M), h = Math.floor(tm / 60), m = tm % 60; return ((h ? h + '시간 ' : '') + (m ? m + '분' : '')).trim() + ' 남음'; };

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;
    const S = () => root.EB_SPRITES;
    let st = load('eb_farm', null) || {}; if (!st.plots) st.plots = {}; if (!st.water) st.water = 0; if (!st.inv) st.inv = {};
    let wq = load('eb_waterq', { d: '', n: 0 }) || { d: '', n: 0 };
    const save = () => store('eb_farm', st);
    let picking = null, view = 'field';
    const plotIds = () => (api.furniIds ? api.furniIds('plot') : []);
    const plot = (id) => st.plots[id] || (st.plots[id] = { c: null, prog: 0, last: Date.now(), gold: false });
    const wet = () => Date.now() < st.water + 24 * H;
    const speed = () => (api.studying && api.studying() ? 2 : 1);

    // 자라기: 물이 남아 있는 동안만, 공부 중이면 두 배
    function tick() {
      const now = Date.now(), until = st.water + 24 * H, sp = speed();
      plotIds().forEach((id) => { const p = plot(id); if (p.c) { const dt = Math.max(0, Math.min(now, until) - Math.max(p.last, 0)); p.prog += dt * sp; } p.last = now; });
      save();
    }
    const ready = (p) => p.c && p.prog >= crop(p.c)[2];
    const stage = (p) => { if (!p.c) return -1; const r = p.prog / crop(p.c)[2]; return r >= 1 ? 3 : r >= 0.6 ? 2 : r >= 0.2 ? 1 : 0; };
    const cropSvg = (p, px) => { const sg = stage(p); if (sg < 0) return ''; return S().sprite(sg === 3 ? crop(p.c)[5] : STAGES[sg], S().FURNI_PAL, px); };

    function plant(id, k) {
      const c = crop(k); if (!c) return;
      if (!api.spendHearts(c[3])) { api.toast('씨앗값 하트가 ' + c[3] + '개 필요해요', 1600); return; }
      tick(); st.plots[id] = { c: k, prog: 0, last: Date.now(), gold: false }; save();
      if (!wet()) api.toast('씨앗을 심었어요. 물을 줘야 자라요!', 2000); else api.toast(c[1] + ' 씨앗을 심었어요', 1400);
      picking = null; render(); overlay();
    }
    function harvest(id) {
      tick(); const p = plot(id); if (!ready(p)) return;
      const c = crop(p.c), gold = c[6] && Math.random() < GOLD_CHANCE, key = (gold ? 'g:' : '') + c[0];
      st.inv[key] = (st.inv[key] || 0) + 1; st.plots[id] = { c: null, prog: 0, last: Date.now(), gold: false }; save();
      api.bubble(me, gold ? '황금 ' + c[1] + '!!' : c[1] + ' 수확!', 2200);
      if (me.walker) me.walker.start('cheer', 1.2);
      if (gold) { api.heartsBurst(me, 16); api.sfx('win'); sysLog('황금 ' + c[1] + '을(를) 수확했어요! 값이 두 배예요', true); api.emit({ t: 'goldcrop', k: c[0] }); }
      else api.sfx('pop');
      if (window.EB_ACH) EB_ACH.bump('harvest');
      render(); overlay();
    }
    function harvestAll() { plotIds().forEach((id) => { if (ready(plot(id))) harvest(id); }); }
    function water(by) {
      tick(); st.water = Date.now(); save();
      if (!by) { api.bubble(me, '물 주기 💧', 1600); api.toast('텃밭에 물을 줬어요 · 24시간 동안 자라요', 1800); }
      render(); overlay();
    }
    function sell(key, n) {
      const have = (st.inv[key] || 0) - (api.listedOf ? api.listedOf('c:' + key) : 0); n = Math.min(n, have); if (n <= 0) { api.toast('팔 수 있는 게 없어요 (장터에 올린 건 빼고)', 1800); return; }
      const gold = key.startsWith('g:'), k = gold ? key.slice(2) : key, got = sellPrice(k, gold) * n;
      st.inv[key] = have - n; if (!st.inv[key]) delete st.inv[key]; save();
      api.addHearts(got, (gold ? '황금 ' : '') + crop(k)[1] + ' ' + n + '개 판매'); api.sfx('pop'); render();
    }
    function buyPlot() {
      const n = plotIds().length; if (n >= PLOT_MAX) { api.toast('텃밭은 ' + PLOT_MAX + '칸까지 늘릴 수 있어요', 1800); return; }
      const pr = plotPrice(n);
      if (!api.spendHearts(pr)) { api.toast('하트가 ' + pr + '개 필요해요', 1600); return; }
      api.placeFurni('plot'); tick(); api.toast('텃밭이 ' + (n + 1) + '칸이 됐어요. 다음 칸은 ' + plotPrice(n + 1) + '하트', 2200); render();
    }

    // 화면 아래 텃밭 위에 작물 그리기
    function overlay() {
      document.querySelectorAll('.floor .furni[data-k="plot"]').forEach((el) => {
        const id = el.dataset.id, p = st.plots[id];
        let o = el.querySelector('.cropo'); if (!o) { o = document.createElement('div'); o.className = 'cropo'; el.appendChild(o); }
        const key = p && p.c ? p.c + ':' + stage(p) : '';
        if (o.dataset.key !== key) { o.dataset.key = key; o.innerHTML = p ? cropSvg(p, 3) + cropSvg(p, 3) : ''; }
        o.classList.toggle('ready', !!(p && ready(p)));
        el.classList.toggle('dry', !wet());
      });
    }

    function render() {
      const box = $('farmBox'); if (!box || !box.offsetParent) return;
      tick();
      const ids = plotIds(), next = plotPrice(ids.length), w = st.water ? Date.now() - st.water : Infinity, rd = ids.filter((id) => ready(plot(id))).length;
      let h = '<div class="subtabs mini" role="tablist">' + [['field', '밭'], ['barn', '창고'], ['seeds', '작물 도감']].map(([k, l]) => '<button type="button" role="tab" data-fv="' + k + '" aria-selected="' + (view === k) + '">' + l + (k === 'barn' && Object.keys(st.inv).length ? ' <i class="cnt">' + Object.values(st.inv).reduce((a, b) => a + b, 0) + '</i>' : '') + '</button>').join('') + '</div>';
      if (view === 'field') {
        h += '<section class="card"><header class="ch"><b>내 텃밭</b><span class="sub">' + ids.length + ' / ' + PLOT_MAX + '칸</span></header>';
        h += '<div class="waterbar' + (wet() ? '' : ' dry') + '"><span class="wb"><b>' + (wet() ? '촉촉해요' : st.water ? '물이 말랐어요 · 자라지 않아요' : '아직 물을 안 줬어요') + '</b><span class="sub">' + (wet() ? Math.ceil((24 * H - w) / H) + '시간 더 자라요' : '하루에 한 번 물을 줘요') + (speed() > 1 ? ' · 공부 중이라 2배 빨라요' : '') + '</span></span><button type="button" class="btn sm' + (wet() ? '' : ' primary') + '" data-water>물 주기</button></div>';
        if (!ids.length) h += '<p class="empty">아직 텃밭이 없어요. 아래 버튼으로 첫 칸을 만들어요.</p>';
        h += '<div class="plots">' + ids.map((id, n) => { const p = plot(id), c = p.c && crop(p.c), r = c ? Math.min(1, p.prog / c[2]) : 0;
          return '<div class="plotc' + (ready(p) ? ' ready' : '') + '"><div class="pv">' + (p.c ? cropSvg(p, 5) : '<span class="soil"></span>') + '</div>' +
            (c ? '<b>' + c[1] + '</b><span class="pbar"><i style="width:' + Math.round(r * 100) + '%"></i></span><span class="sub">' + (ready(p) ? '수확할 수 있어요' : wet() ? dur((c[2] - p.prog) / speed()) : '물을 기다려요') + '</span>' + (ready(p) ? '<button type="button" class="btn sm primary" data-hv="' + esc(id) + '">수확하기</button>' : '')
              : '<b>빈 밭 ' + (n + 1) + '</b><span class="sub">무엇을 심을까요?</span><button type="button" class="btn sm" data-pick="' + esc(id) + '">씨앗 심기</button>') + '</div>'; }).join('') + '</div>';
        if (picking) h += '<div class="seeds">' + CROPS.map((c) => '<button type="button" class="seedb" data-seed="' + c[0] + '"><span class="ic">' + S().sprite(c[5], S().FURNI_PAL, 2) + '</span><span class="nm3">' + c[1] + '</span><span class="sub">' + dur(c[2]).replace(' 남음', '') + ' · 씨앗 ' + c[3] + '♥</span><span class="sub">팔면 약 ' + sellPrice(c[0]) + '♥</span></button>').join('') + '</div>';
        h += '<div class="farmfoot">' + (rd > 1 ? '<button type="button" class="btn sm primary" data-hall>다 수확하기 (' + rd + ')</button>' : '') + (ids.length < PLOT_MAX ? '<button type="button" class="btn sm" data-buyplot>텃밭 한 칸 늘리기 · ' + next + '♥</button>' : '') + '</div>';
        h += '<p class="hint">텃밭은 늘릴수록 비싸져요. 수확할 때 ' + Math.round(GOLD_CHANCE * 100) + '% 확률로 값이 두 배인 황금 작물이 나와요 (황금사과 빼고). 친구가 프로필에서 대신 물을 줄 수도 있어요.</p></section>';
      } else if (view === 'barn') {
        const keys = Object.keys(st.inv).sort((a, b) => sellPrice(b.replace('g:', ''), b.startsWith('g:')) - sellPrice(a.replace('g:', ''), a.startsWith('g:')));
        const total = keys.reduce((a, k) => a + sellPrice(k.replace('g:', ''), k.startsWith('g:')) * st.inv[k], 0);
        h += '<section class="card"><header class="ch"><b>창고</b><span class="sub">전부 팔면 ' + total.toLocaleString() + '하트</span></header>';
        h += keys.length ? '<ul class="lst">' + keys.map((key) => { const g = key.startsWith('g:'), k = g ? key.slice(2) : key, c = crop(k), ch = change(k);
          return '<li class="' + (g ? 'goldrow' : '') + '"><span class="ic' + (g ? ' gold' : '') + '">' + S().sprite(c[5], S().FURNI_PAL, 2) + '</span><span>' + (g ? '황금 ' : '') + c[1] + ' ×' + st.inv[key] + '</span><b>' + sellPrice(k, g) + '♥ <em class="' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '▲' : '▼') + Math.abs(ch) + '%</em></b><button type="button" class="btn sm" data-sell="' + key + '">1개</button><button type="button" class="btn sm ghost" data-sellall="' + key + '">전부</button><button type="button" class="btn sm ghost" data-list="' + key + '">장터</button></li>'; }).join('') + '</ul>' : '<p class="empty">수확한 작물이 여기 모여요.</p>';
        h += '<p class="hint">작물 시세도 매일 ±10% 안에서 바뀌어요.</p></section>';
      } else {
        h += '<section class="card"><header class="ch"><b>작물 도감</b><span class="sub">비쌀수록 오래 걸려요</span></header><ul class="lst">' + CROPS.slice().reverse().map((c, r) => '<li><span class="ic">' + S().sprite(c[5], S().FURNI_PAL, 2) + '</span><span>' + (r < 3 ? '<i class="crank">' + (r + 1) + '</i>' : '') + c[1] + '<br><span class="sub">' + dur(c[2]).replace(' 남음', '') + ' · 씨앗 ' + c[3] + '♥</span></span><b>' + sellPrice(c[0]) + '♥' + (c[6] ? '<br><span class="sub gold">황금 ' + sellPrice(c[0], true) + '♥</span>' : '') + '</b></li>').join('') + '</ul></section>';
      }
      box.innerHTML = h;
      box.querySelectorAll('[data-fv]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.fv; render(); }));
      box.querySelectorAll('[data-water]').forEach((b) => b.addEventListener('click', () => water()));
      box.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { picking = picking === b.dataset.pick ? null : b.dataset.pick; render(); }));
      box.querySelectorAll('[data-seed]').forEach((b) => b.addEventListener('click', () => plant(picking, b.dataset.seed)));
      box.querySelectorAll('[data-hv]').forEach((b) => b.addEventListener('click', () => harvest(b.dataset.hv)));
      box.querySelectorAll('[data-hall]').forEach((b) => b.addEventListener('click', harvestAll));
      box.querySelectorAll('[data-buyplot]').forEach((b) => b.addEventListener('click', buyPlot));
      box.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => sell(b.dataset.sell, 1)));
      box.querySelectorAll('[data-sellall]').forEach((b) => b.addEventListener('click', () => sell(b.dataset.sellall, 9999)));
      box.querySelectorAll('[data-list]').forEach((b) => b.addEventListener('click', () => {
        const key = b.dataset.list, li = b.closest('li'), old = li.nextElementSibling; if (old && old.classList.contains('lform')) { old.remove(); return; }
        const f = document.createElement('li'); f.className = 'lform';
        f.innerHTML = '<label>개수 <input type="number" min="1" value="1" class="ln"></label><label>개당 <input type="number" min="1" value="' + sellPrice(key.replace('g:', ''), key.startsWith('g:')) + '" class="lp"></label><button type="button" class="btn sm primary">올리기</button>';
        li.after(f);
        f.querySelector('button').addEventListener('click', () => { if (api.listItem) api.listItem('c:' + key, Math.round(+f.querySelector('.ln').value), Math.round(+f.querySelector('.lp').value)); });
      }));
    }

    // 친구가 물 주기
    function waterFriend(id) {
      const rec = api.peers.get(id); if (!rec) return;
      api.emit({ t: 'water', to: id });
      api.toast(rec.name + '님 텃밭에 물을 줬어요', 1600);
      const d = new Date().toDateString(); if (wq.d !== d) wq = { d, n: 0 };
      if (wq.n < 5) { wq.n++; store('eb_waterq', wq); api.addHearts(1, '친구 텃밭 물 주기'); }
      api.bond(id, 2);
    }
    function onEvent(ev) {
      const rec = api.peers.get(ev.from);
      if (ev.t === 'water' && ev.to === me.id) { if (!rec) return true; water(true); sysLog(rec.name + '님이 내 텃밭에 물을 줬어요 💧', true); if (rec.walker) api.bubble(rec, '물 주는 중~', 1800); return true; }
      if (ev.t === 'goldcrop') { const c = crop(ev.k); if (rec && c) { sysLog(rec.name + '님이 황금 ' + c[1] + '을(를) 수확했어요!', true); api.heartsBurst(rec, 8); } return true; }
      return false;
    }

    setInterval(() => { tick(); overlay(); render(); }, 20000);
    setTimeout(() => { tick(); overlay(); }, 1500);
    const ck = (key) => { const g = key.startsWith('g:'), k = g ? key.slice(2) : key, c = crop(k); return c && (!g || c[6]) ? { g, k, c } : null; };
    const api2 = {
      cropOk: (key) => !!ck(key),
      cropName: (key) => { const x = ck(key); return x ? (x.g ? '황금 ' : '') + x.c[1] : '?'; },
      cropSvg: (key, px) => { const x = ck(key); return x ? '<span class="' + (x.g ? 'ic gold' : '') + '">' + S().sprite(x.c[5], S().FURNI_PAL, px || 2) + '</span>' : ''; },
      have: (key) => st.inv[key] || 0,
      take: (key, n) => { st.inv[key] = (st.inv[key] || 0) - n; if (st.inv[key] <= 0) delete st.inv[key]; save(); render(); },
      give: (key, n) => { if (!ck(key)) return; st.inv[key] = (st.inv[key] || 0) + n; save(); render(); },
      price: (key) => { const x = ck(key); return x ? sellPrice(x.k, x.g) : 0; }
    };
    // 1.16 홈 화면용: 상태 한눈에 + 한 번에 처리하기
    function status() { tick(); const ids = plotIds(); return { plots: ids.length, ready: ids.filter((id) => ready(plot(id))).length, wet: wet(), growing: ids.filter((id) => plot(id).c && !ready(plot(id))).length, inv: Object.values(st.inv).reduce((a, b) => a + b, 0), invValue: Object.keys(st.inv).reduce((a, k) => a + sellPrice(k.startsWith('g:') ? k.slice(2) : k, k.startsWith('g:')) * st.inv[k], 0) }; }
    function sellAllCrops() { Object.keys(st.inv).forEach((k) => sell(k, st.inv[k])); }
    return { ...api2, status, waterNow: () => water(), harvestAll, sellAllCrops, render, overlay, onEvent, waterFriend, onTab: (n) => { if (n === 'market') render(); }, readyCount: () => plotIds().filter((id) => ready(plot(id))).length };
  }
  root.EB_FARM = { init, CROPS, plotPrice };
})(typeof window !== 'undefined' ? window : globalThis);
