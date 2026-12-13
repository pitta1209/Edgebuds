// 어항: 잡은 물고기를 넣어 구경하고, 먹이를 주면 하트 방울이 올라와요. 변이 물고기, 크기 기록, 도감 보상
(function (root) {
  const S = () => root.EB_SPRITES;
  const CAP = [3, 5, 7, 9, 12], UP = [0, 300, 700, 1500, 3000];
  // 변이: 0 보통, 1 황금(6%), 2 무지개(1%)
  const VAR = ['', '황금', '무지개'], VMUL = [1, 2, 5];
  // 희귀도별 크기 범위(cm)
  const SIZE = { 1: [8, 25], 2: [20, 55], 3: [30, 90], 4: [60, 180], 5: [80, 220], 6: [100, 260] };
  const BIG = /고래|상어|메갈로돈|만타|가오리|아귀|곰치/;
  const DEX_GOALS = [[10, 50], [20, 100], [30, 200], [40, 300], [50, 500]];
  const FEED_COOL = 2 * 3600000, DAY_CAP = 10;

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;
    let st = load('eb_aqua', null);
    if (!st || typeof st !== 'object') st = {};
    st = Object.assign({ lv: 0, tank: [], pouch: [], fed: 0, hb: 0, hbDay: '', dexGot: 0 }, st);
    if (!Array.isArray(st.tank)) st.tank = []; if (!Array.isArray(st.pouch)) st.pouch = [];
    const INCOME_WAIT = 3 * 3600000;
    st.tank.forEach((f) => { if (!f.at) f.at = Date.now(); });
    let rec = load('eb_fishmax', {}); if (!rec || typeof rec !== 'object') rec = {};
    const save = () => { store('eb_aqua', st); syncExtra(); };
    const cap = () => CAP[Math.min(st.lv, CAP.length - 1)];
    const today = () => new Date().toDateString();
    const nm = (i) => S().FISH[i][0].replace(/ \(.*\)/, '');
    const fullName = (f) => (f.v ? VAR[f.v] + ' ' : '') + nm(f.i);
    const svg = (f, px) => {
      if (!f.v) return S().fishSprite(f.i, px);
      const pal = f.v === 1 ? { f: '#ffd23f', g: '#e8a800', '3': '#2b2622' } : { f: '#ff7ab0', g: '#7ad8ff', '3': '#2b2622' };
      return S().sprite(S().FISH_SHAPES[S().FISH[f.i][2]] || S().FISH_ROWS, pal, px);
    };
    const priceOf = (f) => (api.fishPrice ? api.fishPrice(f.i) : 10) * VMUL[f.v || 0];
    function syncExtra() { api.setExtra({ aq: st.tank.slice(0, 12).map((f) => [f.i, f.v || 0]) }); }

    // ---------- 잡았을 때 ----------
    function roll(i) {
      const r = S().FISH[i][3]; let [lo, hi] = SIZE[r] || SIZE[1]; if (BIG.test(S().FISH[i][0])) { lo *= 3; hi *= 5; }
      const sz = Math.round(lo + (hi - lo) * Math.pow(Math.random(), 1.8));
      const x = Math.random(), v = x < 0.01 ? 2 : x < 0.07 ? 1 : 0;
      return { i, v, sz };
    }
    // extras2 의 낚시에서 불러요. true 를 돌려주면 가방에 넣지 않아요 (변이는 따로 보관)
    function onCatch(i) {
      const f = roll(i);
      let newRec = false;
      if (!rec[i] || f.sz > rec[i]) { newRec = !!rec[i]; rec[i] = f.sz; store('eb_fishmax', rec); }
      if (!f.v && api.fishSize) { const r = S().FISH[i][3]; let [lo, hi] = SIZE[r] || SIZE[1]; if (BIG.test(S().FISH[i][0])) { lo *= 3; hi *= 5; } api.fishSize(i, f.sz, (f.sz - lo) / Math.max(1, hi - lo)); }
      if (f.v) { st.pouch.push(f); save(); sysLog((f.v === 2 ? '🌈 ' : '✨ ') + VAR[f.v] + ' ' + nm(i) + '을(를) 낚았어요! (' + f.sz + 'cm)', true); api.heartsBurst(me, f.v === 2 ? 20 : 10); }
      if (newRec) sysLog(nm(i) + ' 최대 크기 새 기록! ' + f.sz + 'cm', true);
      catchCard(f, newRec);
      return !!f.v;
    }
    function catchCard(f, newRec) {
      document.querySelectorAll('.catchcard').forEach((e) => e.remove());
      const c = document.createElement('div'); c.className = 'catchcard' + (f.v ? ' v' + f.v : '');
      const room = st.tank.length < cap();
      c.innerHTML = '<span class="cf">' + svg(f, 3) + '</span><div class="ci"><b>' + esc(fullName(f)) + '</b><span>' + f.sz + 'cm' + (newRec ? ' · <em>새 기록!</em>' : '') + '</span></div>' +
        '<button type="button" class="btn sm primary" data-a="tank"' + (room ? '' : ' disabled') + '>' + (room ? '어항에 넣기' : '어항이 꽉 찼어요') + '</button><button type="button" class="btn sm" data-a="keep">' + (f.v ? '보관함에' : '가방에') + '</button>';
      document.body.appendChild(c);
      const close = () => { c.classList.add('out'); setTimeout(() => c.remove(), 250); };
      const t = setTimeout(close, 8000);
      c.querySelector('[data-a="keep"]').addEventListener('click', () => { clearTimeout(t); close(); });
      c.querySelector('[data-a="tank"]').addEventListener('click', () => {
        clearTimeout(t); close();
        if (f.v) { const k = st.pouch.indexOf(f); if (k >= 0) st.pouch.splice(k, 1); } else if (!api.takeFish || !api.takeFish(f.i)) return;
        f.at = Date.now(); st.tank.push(f); save(); api.toast(fullName(f) + '을(를) 어항에 넣었어요. 3시간 지나면 매일 수입이 들어와요', 2200); render();
      });
    }

    // ---------- 어항 조작 ----------
    function putFromBag(i) {
      if (st.tank.length >= cap()) { api.toast('어항이 꽉 찼어요. 어항을 넓혀보세요', 1800); return; }
      if (!api.takeFish || !api.takeFish(i)) { api.toast('가방에 그 물고기가 없어요 (장터에 올린 건 빼고)', 1800); return; }
      const f = roll(i); f.v = 0; f.at = Date.now(); st.tank.push(f); save(); render();
    }
    function putFromPouch(k) {
      if (st.tank.length >= cap()) { api.toast('어항이 꽉 찼어요', 1600); return; }
      const f = st.pouch.splice(k, 1)[0]; if (!f) return; f.at = Date.now(); delete f.pd; st.tank.push(f); save(); render();
    }
    function takeOut(k) {
      const f = st.tank.splice(k, 1)[0]; if (!f) return;
      delete f.at; delete f.pd;
      if (f.v) st.pouch.push(f); else if (api.addFish) api.addFish(f.i);
      save(); render();
    }
    function sellPouch(k) {
      const f = st.pouch[k]; if (!f) return; const p = priceOf(f);
      st.pouch.splice(k, 1); save(); api.addHearts(p, fullName(f) + ' 판매'); render();
    }
    function upgrade() {
      if (st.lv >= CAP.length - 1) return;
      const p = UP[st.lv + 1]; if (!api.spendHearts(p)) { api.toast('하트가 ' + p + '개 필요해요', 1600); return; }
      st.lv++; save(); api.toast('어항이 ' + cap() + '칸으로 넓어졌어요!', 1800); if (api.sfx) api.sfx('unlock'); render();
    }
    function feed() {
      if (!st.tank.length) { api.toast('어항에 물고기가 없어요', 1400); return; }
      const left = st.fed + FEED_COOL - Date.now();
      if (left > 0) { api.toast('아직 배불러요. ' + Math.ceil(left / 60000) + '분 뒤에 다시 줄 수 있어요', 1800); return; }
      if (st.hbDay !== today()) { st.hbDay = today(); st.hb = 0; }
      const room = DAY_CAP - st.hb;
      st.fed = Date.now();
      const got = Math.min(room, st.tank.reduce((a, f) => a + (f.v ? 2 : 1), 0));
      dropFood();
      if (got > 0) { st.hb += got; setTimeout(() => { api.addHearts(got, '어항 하트 방울'); bubbles(got); }, 1600); }
      else api.toast('오늘 하트 방울은 다 받았어요. 물고기들은 맛있게 먹었어요', 2000);
      save(); setTimeout(render, 3200);
    }
    function dexClaim() {
      const n = (load('eb_dex', []) || []).length, g = DEX_GOALS[st.dexGot];
      if (!g || n < g[0]) return;
      st.dexGot++; save(); api.addHearts(g[1], '도감 ' + g[0] + '종 달성'); if (api.sfx) api.sfx('win'); render();
    }

    // ---------- 매일 수입: 3시간 넘게 어항에 있던 물고기마다 그날 값의 50% ----------
    const income = (f) => Math.max(1, Math.round((api.fishIncomePrice ? api.fishIncomePrice(f.i) : (api.fishPrice ? api.fishPrice(f.i) : 10)) * VMUL[f.v || 0] * 0.5));
    function payDaily() {
      const t = today(), now = Date.now(); let sum = 0, n = 0;
      st.tank.forEach((f) => { if (f.pd !== t && now - (f.at || now) >= INCOME_WAIT) { sum += income(f); f.pd = t; n++; } });
      if (sum) { save(); api.addHearts(sum, '어항 물고기 ' + n + '마리 오늘 수입'); sysLog('🐠 어항 물고기 ' + n + '마리가 오늘 하트 ' + sum + '개를 벌었어요', true); render(); }
    }
    setTimeout(payDaily, 8000); setInterval(payDaily, 5 * 60000);
    function incomeText(f) {
      const left = (f.at || Date.now()) + INCOME_WAIT - Date.now();
      if (f.pd === today()) return '오늘 +' + income(f) + '♥ 받음';
      if (left > 0) return Math.ceil(left / 3600000 * 10) / 10 + '시간 뒤 +' + income(f) + '♥';
      return '곧 +' + income(f) + '♥';
    }

    // ---------- 그리기 ----------
    let raf = 0, swim = [];
    function tankHtml(list, mini) {
      return '<div class="tank' + (mini ? ' mini' : '') + '"><i class="wv"></i><i class="sand"></i><i class="weed w1"></i><i class="weed w2"></i><i class="weed w3"></i>' +
        list.map((f, k) => '<span class="tf' + (f.v ? ' v' + f.v : '') + '" data-k="' + k + '">' + svg(f, mini ? 2 : 4) + '</span>').join('') + '</div>';
    }
    function animate(box) {
      cancelAnimationFrame(raf);
      const tank = box.querySelector('.tank'); if (!tank) return;
      const W = () => tank.clientWidth, H = () => tank.clientHeight;
      swim = Array.from(tank.querySelectorAll('.tf')).map((el) => ({ el, x: Math.random() * (W() - 50), y: 10 + Math.random() * (H() - 60), tx: 0, ty: 0, d: 1, sp: 18 + Math.random() * 16, ph: Math.random() * 6 }));
      swim.forEach((s) => { s.tx = s.x; s.ty = s.y; });
      let last = performance.now();
      const step = (n) => {
        if (!tank.isConnected) return;
        const dt = Math.min(0.05, (n - last) / 1000); last = n;
        const food = tank.querySelectorAll('.food');
        swim.forEach((s) => {
          let fx = null; if (food.length) { const f = food[Math.floor(s.ph * 10) % food.length]; fx = [f.offsetLeft, f.offsetTop]; }
          if (fx) { s.tx = fx[0] - 10; s.ty = fx[1]; }
          else if (Math.hypot(s.tx - s.x, s.ty - s.y) < 4 || Math.random() < 0.003) { s.tx = Math.random() * (W() - 50); s.ty = 10 + Math.random() * (H() - 60); }
          const dx = s.tx - s.x, dy = s.ty - s.y, L = Math.hypot(dx, dy) || 1, v = fx ? 60 : s.sp;
          s.x += (dx / L) * v * dt; s.y += (dy / L) * v * dt; s.ph += dt;
          if (Math.abs(dx) > 2) s.d = dx > 0 ? -1 : 1;
          s.el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + (s.y + Math.sin(s.ph * 3) * 2).toFixed(1) + 'px) scaleX(' + s.d + ')';
        });
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    function dropFood() {
      const tank = document.querySelector('#aquaBox .tank'); if (!tank) return;
      for (let i = 0; i < 6; i++) { const p = document.createElement('i'); p.className = 'food'; p.style.left = (25 + Math.random() * 50) + '%'; p.style.animationDelay = (i * 0.12) + 's'; tank.appendChild(p); setTimeout(() => p.remove(), 2600); }
    }
    function bubbles(n) {
      const tank = document.querySelector('#aquaBox .tank'); if (!tank) return;
      for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.className = 'hb'; b.textContent = '♥'; b.style.left = (10 + Math.random() * 80) + '%'; b.style.animationDelay = (i * 0.15) + 's'; tank.appendChild(b); setTimeout(() => b.remove(), 3000); }
    }
    let open = -1;
    function render() {
      const box = $('aquaBox'); if (!box) return;
      if (st.hbDay !== today()) { st.hbDay = today(); st.hb = 0; }
      const left = Math.max(0, st.fed + FEED_COOL - Date.now());
      const bag = api.fishBag ? api.fishBag() : {};
      const bagIds = Object.keys(bag).map(Number).filter((i) => bag[i] > 0 && S().FISH[i]).sort((a, b) => S().FISH[b][3] - S().FISH[a][3]);
      const dexN = (load('eb_dex', []) || []).length, g = DEX_GOALS[st.dexGot];
      let h = '<section class="card"><header class="ch"><b>내 어항</b><span class="sub">' + st.tank.length + ' / ' + cap() + '칸 · 오늘 하트 방울 ' + st.hb + ' / ' + DAY_CAP + '</span></header>';
      h += tankHtml(st.tank, false);
      h += '<div class="aqacts"><button type="button" class="btn primary" data-feed>' + (left ? '먹이 ' + Math.ceil(left / 60000) + '분 뒤' : '먹이 주기') + '</button>' +
        (st.lv < CAP.length - 1 ? '<button type="button" class="btn" data-up>어항 넓히기 · ' + UP[st.lv + 1] + '♥</button>' : '<span class="sub">가장 큰 어항이에요</span>') + '</div>';
      if (st.tank.length) h += '<ul class="aql">' + st.tank.map((f, k) => '<li><span class="ic">' + svg(f, 2) + '</span><span>' + esc(fullName(f)) + ' <em>' + f.sz + 'cm · ' + incomeText(f) + '</em></span><button type="button" class="btn sm" data-out="' + k + '">빼기</button></li>').join('') + '</ul>';
      h += '<p class="hint"><b>매일 수입:</b> 어항에 3시간 넘게 있던 물고기는 하루에 한 번 그날 시세의 절반을 벌어와요 (지금 하루 약 ' + st.tank.reduce((a, f) => a + income(f), 0) + '♥). 빼면 시간을 처음부터 다시 세요. 2시간마다 먹이를 줄 수 있어요. 물고기 한 마리당 하트 방울 1개(변이는 2개), 하루 ' + DAY_CAP + '개까지. 친구들이 프로필에서 내 어항을 구경할 수 있어요.</p></section>';
      if (st.pouch.length) {
        h += '<section class="card"><header class="ch"><b>변이 물고기 보관함</b><span class="sub">황금은 2배, 무지개는 5배 값</span></header><ul class="aql">' +
          st.pouch.map((f, k) => '<li class="v' + f.v + '"><span class="ic">' + svg(f, 2) + '</span><span>' + esc(fullName(f)) + ' <em>' + f.sz + 'cm</em></span><button type="button" class="btn sm primary" data-pin="' + k + '">어항에</button><button type="button" class="btn sm" data-psell="' + k + '">' + priceOf(f) + '♥에 팔기</button></li>').join('') + '</ul></section>';
      }
      h += '<section class="card"><header class="ch"><b>가방에서 넣기</b><span class="sub">누르면 1마리 들어가요</span></header>' +
        (bagIds.length ? '<div class="aqbag">' + bagIds.map((i) => '<button type="button" class="aqb" data-in="' + i + '"><span class="ic">' + S().fishSprite(i, 2) + '</span><em>' + nm(i) + ' ×' + bag[i] + '</em></button>').join('') + '</div>' : '<p class="empty">가방이 비었어요. 연못에서 낚시해 보세요.</p>') + '</section>';
      h += '<section class="card"><header class="ch"><b>도감 보상</b><span class="sub">' + dexN + ' / ' + S().FISH.length + '종</span></header>' +
        (g ? '<div class="dexgoal"><div class="bar"><i style="width:' + Math.min(100, dexN / g[0] * 100) + '%"></i></div><span>' + g[0] + '종 모으면 ' + g[1] + '♥</span><button type="button" class="btn sm' + (dexN >= g[0] ? ' primary' : '') + '" data-dex' + (dexN >= g[0] ? '' : ' disabled') + '>받기</button></div>' : '<p class="sub">도감 보상을 다 받았어요!</p>') +
        '<p class="hint">종마다 가장 큰 크기가 도감에 기록돼요.</p></section>';
      box.innerHTML = h;
      box.querySelector('[data-feed]').addEventListener('click', feed);
      const up = box.querySelector('[data-up]'); if (up) up.addEventListener('click', upgrade);
      box.querySelectorAll('[data-out]').forEach((b) => b.addEventListener('click', () => takeOut(+b.dataset.out)));
      box.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => putFromPouch(+b.dataset.pin)));
      box.querySelectorAll('[data-psell]').forEach((b) => b.addEventListener('click', () => sellPouch(+b.dataset.psell)));
      box.querySelectorAll('[data-in]').forEach((b) => b.addEventListener('click', () => putFromBag(+b.dataset.in)));
      const dx = box.querySelector('[data-dex]'); if (dx) dx.addEventListener('click', dexClaim);
      animate(box);
    }
    // 친구 프로필에 넣는 작은 어항
    function mini(list) {
      const l = (Array.isArray(list) ? list : []).filter((a) => Array.isArray(a) && S().FISH[+a[0]]).slice(0, 12).map((a) => ({ i: +a[0], v: Math.min(2, Math.max(0, +a[1] || 0)) }));
      return l.length ? tankHtml(l, true) : '<p class="sub">아직 어항이 비어 있어요</p>';
    }
    function animateIn(el) { animate(el); }
    setTimeout(syncExtra, 2500);
    const feedReady = () => st.tank.length > 0 && Date.now() >= st.fed + FEED_COOL && !(st.hbDay === today() && st.hb >= DAY_CAP);
    return { feedReady, onCatch, render, mini, animateIn, record: (i) => rec[i] || 0, pouchCount: () => st.pouch.length, tankList: () => st.tank.map((f) => [f.i, f.v || 0]) };
  }
  root.EB_AQUA = { init };
})(window);
