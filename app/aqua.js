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
  // 1.20 수조 꾸미기: 배경 [이름, 가격, 위·가운데·아래 색, 밤 느낌]
  const AQBG = {
    ocean: ['맑은 바다', 0, ['#cdeffa', '#7cc8e0', '#5fb2cf']], lagoon: ['산호초 라군', 200, ['#d6fbf2', '#6fd8c8', '#3fb5b0']],
    sunset: ['노을 바다', 300, ['#ffd8b8', '#f6a08a', '#7a8fd0']], candy: ['솜사탕 물', 400, ['#ffe6f3', '#e2c8ff', '#a8d8ff']],
    night: ['밤바다', 500, ['#24336a', '#2c4a8a', '#2a5a96'], 1], deep: ['깊은 바다', 600, ['#3a7ab0', '#174a80', '#0a2448'], 1]
  };
  // 장식 [이름, 가격, 그림(가구 팔레트)]
  const AQDECO = {
    rock: ['바위', 20, ['..ddd..', '.ddddd.', 'ddd2ddd', 'ddddddd']], shell: ['조개', 30, ['.ppp.', 'p5p5p', 'ppppp']],
    kelp: ['큰 해초', 40, ['.b.', 'bb.', '.bb', '.b.', 'bb.', '.bb', '.b.', 'bb.', '.bb']], star: ['불가사리', 40, ['..e..', 'eeeee', '.eee.', 'e...e']],
    coral: ['분홍 산호', 60, ['.l..l.', 'll.ll.', '.llll.', '..ll..', '..ll..']], coral2: ['보라 산호', 80, ['n.n.n', 'nnnnn', '.nnn.', '..n..']],
    anchor: ['닻', 120, ['..ddd..', '...d...', '.ddddd.', '...d...', 'd..d..d', '.d.d.d.', '..ddd..']], bubbler: ['거품 상자', 150, ['.i.', '.i.', 'ddd', 'd3d']],
    chest: ['보물 상자', 250, ['.aaaaaa.', 'a666666a', 'aaaaaaaa', 'a6a33a6a', 'aaaaaaaa']], diver: ['잠수 헬멧', 300, ['.jjj.', 'jiiij', 'jiiij', 'jjjjj', '.k.k.']],
    castle: ['작은 성', 400, ['d.d.d.d', 'ddddddd', 'dd2d2dd', 'ddd3ddd', 'ddd3ddd']], ship: ['난파선', 600, ['....a....', '...aa....', '..a.a....', 'aaaaaaaaa', '.aaauaaa.', '..aaaaa..']]
  };
  const bgCss = (k) => { const b = (AQBG[k] || AQBG.ocean)[2]; return 'linear-gradient(' + b[0] + ',' + b[1] + ' 72%,' + b[2] + ')'; };

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;
    let st = load('eb_aqua', null);
    if (!st || typeof st !== 'object') st = {};
    st = Object.assign({ lv: 0, tank: [], pouch: [], fed: 0, hb: 0, hbDay: '', dexGot: 0, bg: 'ocean', bgOwn: ['ocean'], decoOwn: {}, deco: [], guest: [], likes: 0 }, st);
    if (!Array.isArray(st.deco)) st.deco = []; if (!Array.isArray(st.guest)) st.guest = []; if (!Array.isArray(st.bgOwn)) st.bgOwn = ['ocean'];
    let editing = false, sel = -1;
    if (!Array.isArray(st.tank)) st.tank = []; if (!Array.isArray(st.pouch)) st.pouch = [];
    const INCOME_WAIT = 3 * 3600000;
    st.tank.forEach((f) => { if (!f.at) f.at = Date.now(); });
    let rec = load('eb_fishmax', {}); if (!rec || typeof rec !== 'object') rec = {};
    // 1.23 종별 기록: 잡은 수 · 최대 · 최소 (최대는 예전 기록 그대로 이어받고, 최소는 가방에 있는 크기로 시작해요)
    let fst = load('eb_fishstat', null);
    if (!fst || typeof fst !== 'object') {
      fst = {}; const fsz = load('eb_fishsz', {}) || {};
      Object.keys(rec).forEach((i) => { fst[i] = { n: 0, max: +rec[i] || 0, min: 0 }; });
      Object.keys(fsz).forEach((i) => { const L = (fsz[i] || []).map((e) => +e[0]).filter((v) => v > 0); if (!L.length) return; const o = fst[i] || (fst[i] = { n: 0, max: 0, min: 0 }); o.min = Math.min(...L); if (!o.max) o.max = Math.max(...L); });
      store('eb_fishstat', fst);
    }
    // 그룹 기록 (친구들이 알려준 것 + 내 것): { i: { max:[cm, 이름, id], min:[cm, 이름, id] } }
    let grp = load('eb_fishgrp', {}); if (!grp || typeof grp !== 'object') grp = {};
    const grpSet = (i, kind, cm, name, id) => { cm = +cm; if (!(cm > 0)) return false; const g = grp[i] || (grp[i] = {}); const cur = g[kind]; if (!cur || (kind === 'max' ? cm > cur[0] : cm < cur[0]) || (cur[2] === id && cur[0] !== cm && (kind === 'max' ? cm > cur[0] : cm < cur[0]))) { g[kind] = [cm, String(name || '').slice(0, 12), String(id || '')]; store('eb_fishgrp', grp); return true; } return false; };
    Object.keys(fst).forEach((i) => { if (fst[i].max) grpSet(i, 'max', fst[i].max, me.name, me.id); if (fst[i].min) grpSet(i, 'min', fst[i].min, me.name, me.id); });
    const save = () => { store('eb_aqua', st); syncExtra(); };
    if (root.EB_AQ2 && !root.EB_AQ2.on() && st.v2 && !st.v2.reverted && root.EB_AQ2.revert(st)) store('eb_aqua', st);   // 1.25 새 어항을 끈 경우: 칸 줄지 않게 옛 레벨로
    const cap = () => (root.EB_AQ2 && root.EB_AQ2.on2(st) ? root.EB_AQ2.slots(st) : CAP[Math.min(st.lv, CAP.length - 1)]);   // 1.25 시험 모드: 새 어항 칸
    const today = () => new Date().toDateString();
    const nm = (i) => S().FISH[i][0].replace(/ \(.*\)/, '');
    const fullName = (f) => (f.v ? VAR[f.v] + ' ' : '') + nm(f.i);
    const svg = (f, px) => {
      if (!f.v) return S().fishSprite(f.i, px);
      const pal = f.v === 1 ? { f: '#ffd23f', g: '#e8a800', '3': '#2b2622' } : { f: '#ff7ab0', g: '#7ad8ff', '3': '#2b2622' };
      return S().sprite(S().FISH_SHAPES[S().FISH[f.i][2]] || S().FISH_ROWS, pal, px);
    };
    const priceOf = (f) => (api.fishPrice ? api.fishPrice(f.i) : 10) * VMUL[f.v || 0];
    function syncExtra() { api.setExtra({ aqL: root.EB_AQ2 && root.EB_AQ2.on2(st) ? (root.EB_AQ2.dispL ? root.EB_AQ2.dispL(st.v2) : st.v2.L) : null, aq: st.tank.slice(0, 12).map((f) => [f.i, f.v || 0]), aqd: { b: st.bg, d: st.deco.slice(0, 16).map((d) => [d.k, Math.round(d.x), Math.round(d.y)]), l: st.likes || 0 } }); }
    const cleanDeco = (o) => { const out = { b: 'ocean', d: [], l: 0 }; if (!o || typeof o !== 'object') return out; if (AQBG[o.b]) out.b = o.b; if (Array.isArray(o.d)) out.d = o.d.slice(0, 16).filter((d) => Array.isArray(d) && AQDECO[d[0]]).map((d) => ({ k: d[0], x: Math.max(0, Math.min(95, +d[1] || 0)), y: Math.max(0, Math.min(80, +d[2] || 0)) })); out.l = Math.max(0, Math.min(99999, +o.l || 0)); return out; };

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
      { const o = fst[i] || (fst[i] = { n: 0, max: 0, min: 0 }); o.n = (o.n || 0) + 1; let ch = false; if (f.sz > (o.max || 0)) { o.max = f.sz; o.maxAt = Date.now(); ch = true; } if (!o.min || f.sz < o.min) { o.min = f.sz; o.minAt = Date.now(); ch = true; } store('eb_fishstat', fst);
        if (ch) { grpSet(i, 'max', o.max, me.name, me.id); grpSet(i, 'min', o.min, me.name, me.id); api.emit({ t: 'fishrec', i, max: o.max, min: o.min, name: me.name }); } }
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
      if (window.EB_CELEB) window.EB_CELEB('📖 도감 ' + g[0] + '종 달성!', '+' + g[1] + '♥', 'gold');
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
    function tankHtml(list, mini, deco) {
      const D = deco || { b: st.bg, d: st.deco }, night = (AQBG[D.b] || AQBG.ocean)[3];
      return '<div class="tank' + (mini ? ' mini' : '') + (night ? ' night' : '') + (editing && !deco && !mini ? ' edit' : '') + '" style="background:' + bgCss(D.b) + '"><i class="wv"></i><i class="sand"></i><i class="weed w1"></i><i class="weed w2"></i><i class="weed w3"></i>' +
        (night ? '<i class="glow g1"></i><i class="glow g2"></i>' : '') +
        D.d.map((d, k) => '<span class="aqdc' + (d.k === 'bubbler' ? ' bub' : '') + (editing && !deco && k === sel ? ' sel' : '') + '" data-d="' + k + '" style="left:' + d.x + '%;bottom:' + (d.y + (mini ? 6 : 8)) + '%">' + S().sprite(AQDECO[d.k][2], S().FURNI_PAL, mini ? 2 : 4) + (d.k === 'bubbler' ? '<i class="bb"></i><i class="bb b2"></i>' : '') + '</span>').join('') +
        list.map((f, k) => '<span class="tf' + (f.v ? ' v' + f.v : '') + '" data-k="' + k + '">' + svg(f, mini ? 2 : 4) + '</span>').join('') + '</div>';
    }
    // ---------- 꾸미기 모드 ----------
    function decoPanel() {
      const owned = (k) => (st.decoOwn[k] || 0) - st.deco.filter((d) => d.k === k).length;
      return '<div class="aqedit"><div class="aqe-h"><b>🎨 수조 꾸미기</b><span class="sub">장식을 눌러 넣고, 수조 안에서 끌어서 옮겨요. 고른 장식은 ✕로 빼요.</span><button type="button" class="btn sm primary" data-edone>완료</button></div>' +
        '<div class="aqe-l">배경</div><div class="aqbgs">' + Object.entries(AQBG).map(([k, b]) => { const has = st.bgOwn.includes(k); return '<button type="button" class="aqbg' + (st.bg === k ? ' on' : '') + '" data-bg="' + k + '"><i style="background:' + bgCss(k) + '"></i><span>' + b[0] + '</span><em>' + (has ? (st.bg === k ? '사용 중' : '보유') : b[1].toLocaleString() + '♥') + '</em></button>'; }).join('') + '</div>' +
        '<div class="aqe-l">장식 <span class="sub">' + st.deco.length + ' / 16개 놓음</span></div><div class="aqdecos">' + Object.entries(AQDECO).map(([k, d]) => { const n = owned(k); return '<button type="button" class="aqd" data-dk="' + k + '"><span class="ic">' + S().sprite(d[2], S().FURNI_PAL, 3) + '</span><span>' + d[0] + '</span><em>' + (n > 0 ? '남은 ' + n + '개' : d[1].toLocaleString() + '♥') + '</em></button>'; }).join('') + '</div>' +
        (sel >= 0 && st.deco[sel] ? '<button type="button" class="btn sm wide" data-drm>✕ 고른 장식 빼기 (' + AQDECO[st.deco[sel].k][0] + ')</button>' : '') + '</div>';
    }
    function bindEdit(box) {
      box.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.bg;
        if (!st.bgOwn.includes(k)) { const pr = AQBG[k][1]; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.querySelector('em').textContent = pr.toLocaleString() + '♥ 낼까요?'; return; } if (!api.spendHearts(pr)) { api.toast('하트가 ' + pr + '개 필요해요', 1600); return; } st.bgOwn.push(k); api.toast(AQBG[k][0] + ' 배경을 샀어요', 1600); }
        st.bg = k; save(); render();
      }));
      box.querySelectorAll('[data-dk]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.dk, left = (st.decoOwn[k] || 0) - st.deco.filter((d) => d.k === k).length;
        if (st.deco.length >= 16) { api.toast('장식은 16개까지 놓을 수 있어요', 1600); return; }
        if (left <= 0) { const pr = AQDECO[k][1]; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.querySelector('em').textContent = pr.toLocaleString() + '♥ 낼까요?'; return; } if (!api.spendHearts(pr)) { api.toast('하트가 ' + pr + '개 필요해요', 1600); return; } st.decoOwn[k] = (st.decoOwn[k] || 0) + 1; }
        st.deco.push({ k, x: 10 + Math.random() * 75, y: 0 }); sel = st.deco.length - 1; save(); render();
      }));
      const rm = box.querySelector('[data-drm]'); if (rm) rm.addEventListener('click', () => { st.deco.splice(sel, 1); sel = -1; save(); render(); });
      const dn = box.querySelector('[data-edone]'); if (dn) dn.addEventListener('click', () => { editing = false; sel = -1; save(); render(); api.toast('수조를 저장했어요', 1400); });
      const tank = box.querySelector('.tank.edit'); if (!tank) return;
      tank.querySelectorAll('.aqdc').forEach((el) => {
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault(); const k = +el.dataset.d; sel = k; tank.querySelectorAll('.aqdc').forEach((x) => x.classList.toggle('sel', x === el));
          const r = tank.getBoundingClientRect(); el.setPointerCapture(e.pointerId);
          const mv = (ev) => { const x = Math.max(0, Math.min(95, (ev.clientX - r.left) / r.width * 100 - 3)), y = Math.max(0, Math.min(80, (r.bottom - ev.clientY) / r.height * 100 - 10)); st.deco[k].x = x; st.deco[k].y = y; el.style.left = x + '%'; el.style.bottom = (y + 8) + '%'; };
          const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); save(); render(); };
          el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
        });
      });
    }
    // ---------- 수조 사진: 그림으로 저장 · 채팅에 공유 ----------
    function drawRows(cx, rows, pal, x0, y0, px, flip) { const w = rows[0].length; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; const col = pal[ch]; if (!col) continue; cx.fillStyle = col; cx.fillRect(x0 + (flip ? w - 1 - x : x) * px, y0 + y * px, px, px); } }); }
    function snapshot(owner, list, D) {
      const W = 640, H = 340, c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d');
      cx.imageSmoothingEnabled = false;
      cx.fillStyle = '#fff8ec'; cx.fillRect(0, 0, W, H);
      const tx = 16, ty = 16, tw = W - 32, th = H - 70, b = (AQBG[D.b] || AQBG.ocean)[2];
      const g = cx.createLinearGradient(0, ty, 0, ty + th); g.addColorStop(0, b[0]); g.addColorStop(0.72, b[1]); g.addColorStop(1, b[2]);
      cx.fillStyle = '#9fd6e8'; cx.fillRect(tx - 4, ty - 4, tw + 8, th + 8); cx.fillStyle = g; cx.fillRect(tx, ty, tw, th);
      cx.fillStyle = 'rgba(255,255,255,.45)'; cx.fillRect(tx, ty, tw, 8);
      cx.fillStyle = '#e9d7a8'; cx.fillRect(tx, ty + th - 22, tw, 22); cx.fillStyle = '#d9c08a'; cx.fillRect(tx, ty + th - 24, tw, 3);
      [[0.12, 56], [0.56, 72], [0.84, 46]].forEach(([fx, h]) => { cx.fillStyle = '#4f9a55'; cx.fillRect(tx + tw * fx, ty + th - 20 - h, 7, h); });
      const FP = S().FURNI_PAL;
      D.d.forEach((d) => { const rows = AQDECO[d.k][2], px = 5; drawRows(cx, rows, FP, tx + tw * d.x / 100, ty + th - th * (d.y + 8) / 100 - rows.length * px, px); });
      const F = S().FISH;
      list.forEach((f, k) => {
        const fd = F[f.i], rows = S().FISH_SHAPES[fd[2]] || S().FISH_ROWS;
        const pal = f.v === 1 ? { f: '#ffd23f', g: '#e8a800', '3': '#2b2622' } : f.v === 2 ? { f: '#ff7ab0', g: '#7ad8ff', '3': '#2b2622' } : { f: fd[1], g: fd[4] || fd[1], '3': '#2b2622' };
        const x = tx + 30 + ((k * 137) % (tw - 120)), y = ty + 24 + ((k * 61) % (th - 110));
        drawRows(cx, rows, pal, x, y, 5, k % 2 === 0);
      });
      cx.fillStyle = '#2b2622'; cx.font = 'bold 20px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      try { const A = S().ANIMALS[me.animal]; if (A && owner === me.name) drawRows(cx, A.rows, A.pal, 20, H - 48, 2); } catch (e) { /* 무시 */ }
      cx.fillStyle = '#2b2622'; cx.fillText(owner + '의 어항' + (owner === me.name && st.likes ? '  ♥' + st.likes : ''), owner === me.name ? 58 : 20, H - 22);
      cx.font = '14px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; cx.fillStyle = '#6a6158';
      const inc = list.reduce((a, f) => a + (owner === me.name ? income(f) : 0), 0);
      cx.fillText(list.length + '마리' + (inc ? ' · 하루 ' + inc + '♥' : '') + ' · Edgebuds', W - 230, H - 22);
      return c;
    }
    function share() {
      const c = snapshot(me.name, st.tank, { b: st.bg, d: st.deco });
      const ov = document.createElement('div'); ov.className = 'aqshare';
      ov.innerHTML = '<div class="aqs-card"><header><b>📸 내 어항 자랑하기</b><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header><div class="aqs-img"></div><div class="row2"><button type="button" class="btn" data-save>💾 그림으로 저장</button><button type="button" class="btn primary" data-chat>💬 채팅에 공유</button></div></div>';
      ov.querySelector('.aqs-img').appendChild(c);
      document.body.appendChild(ov); api.dragging && api.dragging(true);
      const close = () => { ov.remove(); api.dragging && api.dragging(false); };
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
      ov.querySelector('[data-save]').addEventListener('click', () => { const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'edgebuds-어항.png'; document.body.appendChild(a); a.click(); a.remove(); api.toast('그림을 저장했어요', 1600); });
      ov.querySelector('[data-chat]').addEventListener('click', () => { c.toBlob((bl) => { if (bl && api.sendPhotoFile) api.sendPhotoFile(new File([bl], 'aqua.jpg', { type: 'image/jpeg' })); close(); }, 'image/jpeg', 0.85); });
    }
    function friendTanks() {
      const recs = [...(api.peers ? api.peers.values() : [])].concat(api.offlineRecs ? api.offlineRecs() : []).filter((r) => r && r.extra && Array.isArray(r.extra.aq) && r.extra.aq.length).slice(0, 8);
      if (!recs.length) return '';
      return '<div class="aqfr"><span class="lab">친구 어항 구경</span>' + recs.map((r) => '<button type="button" class="aqfb' + (r.offline ? ' off' : '') + '" data-visit="' + esc(r.id) + '"><span class="av">' + (api.avatar ? api.avatar(r.animal) : '') + '</span>' + esc(r.name) + '<em>' + r.extra.aq.length + '마리' + (r.extra.aqd && r.extra.aqd.l ? ' · ♥' + r.extra.aqd.l : '') + '</em></button>').join('') + '</div>';
    }
    // ---------- 친구 수조 구경 · 좋아요 · 방명록 ----------
    const decoArt = (list) => (list || []).filter((d) => d && AQDECO[d.k || d[0]]).map((d) => ({ rows: AQDECO[d.k || d[0]][2], pal: S().FURNI_PAL, x: +(d.x != null ? d.x : d[1]) || 0, y: +(d.y != null ? d.y : d[2]) || 0 }));
    function visit(rec) {
      const ex = rec.extra || {}, list = (Array.isArray(ex.aq) ? ex.aq : []).filter((a) => Array.isArray(a) && S().FISH[+a[0]]).slice(0, 12).map((a) => ({ i: +a[0], v: Math.min(2, Math.max(0, +a[1] || 0)) }));
      const D = cleanDeco(ex.aqd);
      const likedKey = 'eb_aqliked', liked = load(likedKey, {}) || {}, today2 = new Date().toDateString(), already = liked[rec.id] === today2;
      document.querySelectorAll('.aqvisit').forEach((e) => e.remove());
      const ov = document.createElement('div'); ov.className = 'aqvisit';
      ov.innerHTML = '<div class="aqv-card"><header><b>🐠 ' + esc(rec.name) + '님의 어항</b><span class="sub">♥ ' + D.l + ' · ' + list.length + '마리</span><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header>' +
        (list.length || D.d.length ? tankHtml(list, false, D) : '<div class="emptyx"><b>아직 어항이 비어 있어요</b><span>친구가 물고기를 넣으면 여기서 볼 수 있어요.</span></div>') +
        '<div class="aqv-act"><button type="button" class="btn' + (already ? '' : ' primary') + '" data-like' + (already ? ' disabled' : '') + '>' + (already ? '오늘 ♥ 눌렀어요' : '♥ 좋아요') + '</button></div>' +
        '<div class="aqv-note"><input maxlength="40" placeholder="방명록 남기기 (40자)" aria-label="방명록"><button type="button" class="btn" data-note>남기기</button></div>' +
        (rec.offline ? '<p class="sub">친구가 꺼져 있어도 남길 수 있어요. 다음에 켜면 전해져요.</p>' : '') + '</div>';
      document.body.appendChild(ov); api.dragging && api.dragging(true);
      let v2 = null;
      if (root.EB_AQ2 && root.EB_AQ2.on() && ex.aqL != null && list.length + D.d.length >= 0) {   // 1.25: 친구가 키운 새 어항 모양 그대로 (구경만)
        const host = ov.querySelector('.tank, .emptyx');
        if (host) { const box2 = document.createElement('div'); host.replaceWith(box2); v2 = root.EB_AQ2.visitScene(box2, { L: ex.aqL, list, deco: decoArt(D.d.map((d) => ({ k: d.k, x: d.x, y: d.y }))), bgPal: (AQBG[D.b] || AQBG.ocean)[2] }); if (!v2) { box2.replaceWith(host); } }
      }
      if (!v2) animate(ov);
      const close = () => { if (v2) v2.stop(); ov.remove(); api.dragging && api.dragging(false); };
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
      // 꺼진 친구에겐 쪽지함에 마지막 한 통만 남아서, 좋아요와 방명록을 늘 한 통에 같이 담아요
      const send = (obj) => {
        const ob = load('eb_aqout', {}) || {}, o = ob[rec.id] = ob[rec.id] || { like: '', notes: [] };
        if (obj.like) o.like = today2;
        if (obj.text) { o.notes.push({ text: obj.text, ts: Date.now() }); o.notes = o.notes.slice(-3); }
        store('eb_aqout', ob);
        return api.sendMail ? api.sendMail(rec.id, { t: 'aqv', name: me.name, animal: me.animal, like: o.like, notes: o.notes }) : Promise.resolve(false);
      };
      ov.querySelector('[data-like]').addEventListener('click', (e) => {
        liked[rec.id] = today2; store(likedKey, liked); send({ like: 1 }).then((ok) => api.toast(ok ? '♥ 좋아요를 보냈어요' : '연결된 뒤에 다시 해 보세요', 1600));
        e.target.disabled = true; e.target.textContent = '오늘 ♥ 눌렀어요'; e.target.classList.remove('primary');
        if (root.EB_THROWS) { const r = e.target.getBoundingClientRect(); root.EB_THROWS.burst(r.left + r.width / 2, r.top, { n: 8, txt: '♥', c: ['#ff5d73', '#ff8ab0'], v: 50, g: -50, t: 900, spread: 1.6, a0: -Math.PI / 2 }); }
      });
      const inp = ov.querySelector('.aqv-note input');
      const note = () => { const t = inp.value.trim().slice(0, 40); if (!t) { inp.focus(); return; } send({ text: t }).then((ok) => api.toast(ok ? '방명록을 남겼어요' : '연결된 뒤에 다시 해 보세요', 1600)); inp.value = ''; };
      ov.querySelector('[data-note]').addEventListener('click', note);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') note(); if (e.key === 'Escape') close(); });
    }
    function onMail(m) {
      if (!m || m.t !== 'aqv') return false;
      const name = String(m.name || '친구').slice(0, 12);
      st.seenAq = st.seenAq || {}; const sn = st.seenAq[m.from] = st.seenAq[m.from] || { like: '', ts: 0 };
      if (typeof m.like === 'string' && m.like && m.like !== sn.like) { sn.like = m.like; st.likes = (st.likes || 0) + 1; st.guest.unshift({ from: m.from, name, text: '♥ 좋아요를 눌렀어요', ts: Date.now(), like: 1 }); st.guest = st.guest.slice(0, 30); if (root.EB_CELEB) root.EB_CELEB('♥ ' + name + '님이 내 어항을 좋아해요', '좋아요 ' + st.likes + '개', 'pink'); }
      (Array.isArray(m.notes) ? m.notes : []).slice(-3).forEach((n) => {
        if (!n || typeof n.text !== 'string' || !(+n.ts > sn.ts)) return;
        sn.ts = +n.ts; const t = n.text.trim().slice(0, 40); if (!t) return;
        st.guest.unshift({ from: m.from, name, text: t, ts: +n.ts }); st.guest = st.guest.slice(0, 30);
        api.toast('📝 ' + name + '님이 어항 방명록을 남겼어요', 2200); if (api.sysLog) api.sysLog('🐠 ' + name + '님 방명록: ' + t, true);
      });
      save(); render();
      return true;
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
      const inc = st.tank.reduce((a, f) => a + income(f), 0), drops = Math.min(DAY_CAP, st.tank.reduce((a, f) => a + (f.v ? 2 : 1), 0));
      const nextUp = st.lv < CAP.length - 1 ? CAP[st.lv + 1] + '칸 · ' + UP[st.lv + 1].toLocaleString() + '♥' : '가장 큰 어항';
      let h = '<section class="card aqcard"><header class="ch"><b>내 어항 Lv.' + (st.lv + 1) + '</b><span class="sub">' + st.tank.length + ' / ' + cap() + '칸</span></header>';
      h += tankHtml(st.tank, false);
      h += '<div class="stat3"><div><em>하루 수입</em><b>' + (inc ? inc.toLocaleString() + '♥' : '–') + '</b><small>3시간 넘게 산 물고기</small></div>' +
        '<div><em>오늘 하트 방울</em><b>' + st.hb + ' / ' + DAY_CAP + '</b><small>먹이 한 번에 ' + drops + '개</small></div>' +
        '<div><em>다음 목표</em><b class="sm">' + nextUp + '</b><small>' + (g ? '도감 ' + g[0] + '종 · ' + g[1] + '♥' : '도감 보상 다 받음') + '</small></div></div>';
      if (!st.tank.length) h += '<div class="emptyx"><b>🐟 어항이 비어 있어요</b><span>아래 "가방에서 넣기"에서 물고기를 넣으면 매일 하트를 벌어와요. 가방이 비었으면 연못 가구 옆에서 낚시해요.</span></div>';
      if (editing) h += decoPanel();
      h += '<div class="aqacts"><button type="button" class="btn primary" data-feed>' + (left ? '먹이 ' + Math.ceil(left / 60000) + '분 뒤' : '먹이 주기') + '</button>' +
        (st.lv < CAP.length - 1 ? '<button type="button" class="btn" data-up>어항 넓히기 · ' + UP[st.lv + 1] + '♥</button>' : '<span class="sub">가장 큰 어항이에요</span>') + (editing ? '' : '<button type="button" class="btn" data-edit>🎨 꾸미기</button><button type="button" class="btn ghost" data-share>📸 자랑</button>') + '</div>';
      h += '<div class="aqsocial"><span>♥ 좋아요 <b>' + (st.likes || 0) + '</b></span><span>📝 방명록 <b>' + st.guest.filter((g2) => !g2.like).length + '</b></span></div>' +
        friendTanks() +
        (st.guest.length ? '<ul class="aqguest">' + st.guest.slice(0, 5).map((g2) => '<li' + (g2.like ? ' class="lk"' : '') + '><b>' + esc(g2.name) + '</b> ' + esc(g2.text) + '</li>').join('') + '</ul>' : '');
      if (st.tank.length) h += '<ul class="aql">' + st.tank.map((f, k) => '<li><span class="ic">' + svg(f, 2) + '</span><span>' + esc(fullName(f)) + ' <em>' + f.sz + 'cm · ' + incomeText(f) + '</em></span><button type="button" class="btn sm" data-out="' + k + '">빼기</button></li>').join('') + '</ul>';
      h += '<p class="hint"><b>매일 수입:</b> 어항에 3시간 넘게 있던 물고기는 하루에 한 번 그날 시세의 절반을 벌어와요 (지금 하루 약 ' + st.tank.reduce((a, f) => a + income(f), 0) + '♥). 빼면 시간을 처음부터 다시 세요. 2시간마다 먹이를 줄 수 있어요. 물고기 한 마리당 하트 방울 1개(변이는 2개), 하루 ' + DAY_CAP + '개까지. 친구들이 프로필에서 내 어항을 구경할 수 있어요.</p></section>';
      if (st.pouch.length) {
        h += '<section class="card"><header class="ch"><b>변이 물고기 보관함</b><span class="sub">황금은 2배, 무지개는 5배 값</span></header><ul class="aql">' +
          st.pouch.map((f, k) => '<li class="v' + f.v + '"><span class="ic">' + svg(f, 2) + '</span><span>' + esc(fullName(f)) + ' <em>' + f.sz + 'cm</em></span><button type="button" class="btn sm primary" data-pin="' + k + '">어항에</button><button type="button" class="btn sm" data-psell="' + k + '">' + priceOf(f) + '♥에 팔기</button>' + (api.listItem ? '<button type="button" class="btn sm ghost" data-plist="' + k + '">장터에</button>' : '') + '</li>').join('') + '</ul></section>';
      }
      h += '<section class="card"><header class="ch"><b>가방에서 넣기</b><span class="sub">누르면 1마리 들어가요</span></header>' +
        (bagIds.length ? '<div class="aqbag">' + bagIds.map((i) => '<button type="button" class="aqb" data-in="' + i + '"><span class="ic">' + S().fishSprite(i, 2) + '</span><em>' + nm(i) + ' ×' + bag[i] + '</em></button>').join('') + '</div>' : '<p class="empty">가방이 비었어요. 연못에서 낚시해 보세요.</p>') + '</section>';
      h += '<section class="card"><header class="ch"><b>도감 보상</b><span class="sub">' + dexN + ' / ' + S().FISH.length + '종</span></header>' +
        (g ? '<div class="dexgoal"><div class="bar"><i style="width:' + Math.min(100, dexN / g[0] * 100) + '%"></i></div><span>' + g[0] + '종 모으면 ' + g[1] + '♥</span><button type="button" class="btn sm' + (dexN >= g[0] ? ' primary' : '') + '" data-dex' + (dexN >= g[0] ? '' : ' disabled') + '>받기</button></div>' : '<p class="sub">도감 보상을 다 받았어요!</p>') +
        '<p class="hint">종마다 가장 큰 크기가 도감에 기록돼요.</p></section>';
      box.innerHTML = h;
      box.querySelector('[data-feed]').addEventListener('click', feed);
      if (root.EB_AQ2 && root.EB_AQ2.on2(st) && !editing) root.EB_AQ2.mount(box, { st, api, save, rerender: render, decoArt, bgPal: (k) => (AQBG[k] || AQBG.ocean)[2] });
      const up = box.querySelector('[data-up]'); if (up) up.addEventListener('click', upgrade);
      box.querySelectorAll('[data-out]').forEach((b) => b.addEventListener('click', () => takeOut(+b.dataset.out)));
      box.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => putFromPouch(+b.dataset.pin)));
      box.querySelectorAll('[data-psell]').forEach((b) => b.addEventListener('click', () => sellPouch(+b.dataset.psell)));
      box.querySelectorAll('[data-plist]').forEach((b) => b.addEventListener('click', () => { const f = st.pouch[+b.dataset.plist]; if (!f) return; const li = b.closest('li'); const old = li.querySelector('.lform'); if (old) { old.remove(); return; } const d = document.createElement('div'); d.className = 'lform'; d.innerHTML = '<label>값 <input type="number" min="1" max="99999" value="' + priceOf(f) + '" class="lp"></label><button type="button" class="btn sm primary">장터에 올리기</button>'; li.appendChild(d); d.querySelector('button').addEventListener('click', () => { api.listItem('v:' + f.i + '.' + f.v + '.' + f.sz, 1, Math.round(+d.querySelector('.lp').value)); render(); }); }));
      box.querySelectorAll('[data-in]').forEach((b) => b.addEventListener('click', () => putFromBag(+b.dataset.in)));
      const dx = box.querySelector('[data-dex]'); if (dx) dx.addEventListener('click', dexClaim);
      const ed = box.querySelector('[data-edit]'); if (ed) ed.addEventListener('click', () => { editing = true; sel = -1; render(); });
      const sh = box.querySelector('[data-share]'); if (sh) sh.addEventListener('click', share);
      box.querySelectorAll('[data-visit]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.visit; const r = (api.peers && api.peers.get(id)) || (api.cardRec && api.cardRec(id)); if (r) visit(r); }));
      if (editing) bindEdit(box);
      if (!editing) animate(box); else { cancelAnimationFrame(raf); box.querySelectorAll('.tank.edit .tf').forEach((el, k) => { el.style.transform = 'translate(' + (20 + k * 40) + 'px,' + (14 + (k % 3) * 22) + 'px)'; el.style.opacity = '.5'; }); }
    }
    // 친구 프로필에 넣는 작은 어항
    function mini(list, aqd) {
      const l = (Array.isArray(list) ? list : []).filter((a) => Array.isArray(a) && S().FISH[+a[0]]).slice(0, 12).map((a) => ({ i: +a[0], v: Math.min(2, Math.max(0, +a[1] || 0)) }));
      const D = aqd === 'me' ? null : cleanDeco(aqd);
      return l.length || (D && D.d.length) || aqd === 'me' ? tankHtml(l, true, D || undefined) : '<p class="sub">아직 어항이 비어 있어요</p>';
    }
    function animateIn(el) { animate(el); }
    // ---------- 1.23 도감 상세: 크기 기록 · 그룹 기록 · 자랑 ----------
    function onRec(ev, from) {
      const i = +ev.i; if (!S().FISH[i] || !from) return;
      const nm0 = String(ev.name || from.name || '친구').slice(0, 12);
      grpSet(i, 'max', ev.max, nm0, from.id); grpSet(i, 'min', ev.min, nm0, from.id);
      const card = document.querySelector('.fdex[data-i="' + i + '"]'); if (card) dexCard(i);
    }
    const ago = (t) => { if (!t) return ''; const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? '오늘' : d < 2 ? '어제' : d + '일 전'; };
    function dexCard(i) {
      document.querySelectorAll('.fdex').forEach((x) => x.remove());
      const F = S().FISH[i], o = fst[i] || { n: 0, max: rec[i] || 0, min: 0 }, g = grp[i] || {}, TI = S().TIERS_INFO;
      const odds = root.EB_TIERGUIDE && root.EB_TIERGUIDE.speciesOdds ? root.EB_TIERGUIDE.speciesOdds(/신화/.test(F[0]))[i] : null;
      const price = api.fishPrice ? api.fishPrice(i) : 0, bag = (api.fishBag ? api.fishBag() : {})[i] || 0;
      const mine = (k) => g[k] && g[k][2] === me.id;
      const ov = document.createElement('div'); ov.className = 'fdex'; ov.dataset.i = i;
      ov.innerHTML = '<div class="fdcard" role="dialog" aria-label="' + esc(nm(i)) + ' 도감"><header><b>' + esc(nm(i)) + '</b>' + TI.badge(TI.tierOfFish(F[3])) + '<button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header>' +
        '<div class="fdpic">' + S().fishSprite(i, 8) + '</div>' +
        (api.wanting && api.wanting(i) ? '<p class="fdwant">🔎 장터에 구해요를 올려 둔 물고기예요 <button type="button" class="btn sm" data-unwant>구해요 취소</button></p>' : '') +
        '<div class="fdfacts"><span>잡은 수 <b>' + (o.n || (rec[i] ? '1+' : 0)) + '</b></span><span>가방 <b>' + bag + '</b></span><span>오늘 값 <b>' + price + '♥</b></span>' + (odds != null ? '<span>잡히면 이 종일 확률 <b>' + (odds >= 1 ? odds.toFixed(1) : odds.toFixed(2)) + '%</b></span>' : '') + '</div>' +
        '<div class="fdrec"><div class="big"><em>🏆 내 최대</em><b>' + (o.max ? o.max + 'cm' : '—') + '</b><small>' + ago(o.maxAt) + '</small>' + (g.max ? '<span class="grp' + (mine('max') ? ' me' : '') + '">' + (mine('max') ? '👑 그룹 최고 기록!' : '그룹 최고: ' + esc(g.max[1]) + ' ' + g.max[0] + 'cm') + '</span>' : '') + '<button type="button" class="btn sm primary" data-brag="max"' + (o.max ? '' : ' disabled') + '>큰 거 자랑하기</button></div>' +
          '<div class="small"><em>🐣 내 최소</em><b>' + (o.min ? o.min + 'cm' : '—') + '</b><small>' + ago(o.minAt) + '</small>' + (g.min ? '<span class="grp' + (mine('min') ? ' me' : '') + '">' + (mine('min') ? '🔍 그룹 최소 기록!' : '그룹 최소: ' + esc(g.min[1]) + ' ' + g.min[0] + 'cm') + '</span>' : '') + '<button type="button" class="btn sm" data-brag="min"' + (o.min ? '' : ' disabled') + '>작은 거 자랑하기</button></div></div>' +
        (o.n ? '' : '<p class="sub">이번 업데이트 전에 잡은 건 최대 크기와 지금 가방에 있는 크기로 기록을 채웠어요.</p>') + '</div>';
      document.body.appendChild(ov); api.dragging(true);
      { const uw = ov.querySelector('[data-unwant]'); if (uw) uw.addEventListener('click', () => { if (api.wantItem) api.wantItem(i); uw.parentElement.remove(); }); }
      const close = () => { ov.remove(); api.dragging(false); document.removeEventListener('keydown', key, true); };
      const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      document.addEventListener('keydown', key, true);
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
      ov.querySelectorAll('[data-brag]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.brag, cm = o[k]; if (!cm) return;
        const top = mine(k), gr = g[k];
        const txt = k === 'max'
          ? '🏆 ' + nm(i) + ' ' + cm + 'cm 잡았어요! ' + (top ? '👑 우리 방 최고 기록!' : gr ? '(방 최고는 ' + gr[1] + ' ' + gr[0] + 'cm)' : '')
          : '🐣 ' + nm(i) + ' 겨우 ' + cm + 'cm… ' + (top ? '🔍 우리 방에서 제일 작아요!' : gr ? '(방 최소는 ' + gr[1] + ' ' + gr[0] + 'cm)' : '');
        if (api.sendChat) api.sendChat(txt.trim());
        api.emit({ t: 'fishrec', i, max: o.max, min: o.min, name: me.name });
        api.toast('채팅에 자랑했어요', 1600); if (root.EB_THROWS) { const r = b.getBoundingClientRect(); root.EB_THROWS.burst(r.left + r.width / 2, r.top, { n: 14, s: 4, c: ['#ffd23f', '#ff8ab0', '#5aa0e8'], v: 90, g: 160, t: 800 }); }
      }));
    }
    setTimeout(syncExtra, 2500);
    const feedReady = () => st.tank.length > 0 && Date.now() >= st.fed + FEED_COOL && !(st.hbDay === today() && st.hb >= DAY_CAP);
    // 1.26.3: 황금·무지개 물고기를 장터에 따로 올려요. 아이템 키는 'v:번호.변이.크기'
    const vParse = (key) => { const a = String(key).slice(2).split('.').map(Number); return { i: a[0], v: a[1], sz: a[2] }; };
    const vMatch = (f, q) => f.i === q.i && (f.v || 0) === q.v && f.sz === q.sz;
    const varItem = {
      ok: (key) => { const q = vParse(key); return !!(S().FISH[q.i] && (q.v === 1 || q.v === 2) && q.sz > 0 && q.sz < 1000); },
      name: (key) => { const q = vParse(key); return VAR[q.v] + ' ' + nm(q.i) + ' ' + q.sz + 'cm'; },
      svg: (key, px) => svg(vParse(key), px || 2),
      price: (key) => priceOf(vParse(key)),
      have: (key) => { const q = vParse(key); return st.pouch.filter((f) => vMatch(f, q)).length; },
      take: (key, n) => { const q = vParse(key); for (let k = 0; k < n; k++) { const j = st.pouch.findIndex((f) => vMatch(f, q)); if (j >= 0) st.pouch.splice(j, 1); } save(); render(); },
      give: (key, n) => { const q = vParse(key); for (let k = 0; k < n; k++) st.pouch.push({ i: q.i, v: q.v, sz: q.sz, at: Date.now() }); save(); render(); },
    };
    return { varItem, dexCard, onRec, stat: (i) => fst[i], feed, feedReady, onCatch, render, mini, animateIn, visit, onMail, share, cleanDeco, record: (i) => rec[i] || 0, pouchCount: () => st.pouch.length, tankList: () => st.tank.map((f) => [f.i, f.v || 0]),
      room: () => Math.max(0, cap() - st.tank.length),   // 1.26: 물고기 가방에서 바로 어항에 넣기
      putIn: (i) => { const n = st.tank.length; putFromBag(i); const ok = st.tank.length > n; if (ok) api.toast(nm(i) + '을(를) 어항에 넣었어요 · 남은 자리 ' + Math.max(0, cap() - st.tank.length) + '칸', 1800); return ok; } };
  }
  root.EB_AQUA = { init };
})(window);
