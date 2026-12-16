// 1.22 경마 챔피언십: 2명부터 · 각자 캐릭터를 골라 출전 · 10~1000하트 · 판돈은 출전자끼리 나눠요 (하트가 새로 생기지 않아요)
// 변수는 셋: 동물마다 하나씩 있는 궁극기 · 라스트 스퍼트(남은 400m) · 맵마다 다른 날씨 이벤트(한 명에게 떨어져요)
(function (root) {
  const PICK_SEC = 30, MIN_BET = 10, MAX_BET = 1000;
  const LANE_COL = ['#e5484d', '#3b82f6', '#f6a04a', '#3f9a56', '#a855f7', '#ec4899'];
  const THEME = {
    meadow: { sky: ['#8fd0f5', '#e4f6fc'], stand: '#c9a070', roof: '#e5484d', dirt: ['#d29a5c', '#c98a52'], grass: '#7cc277' },
    rain: { sky: ['#5f7184', '#a9b6c2'], stand: '#7d6a58', roof: '#4b6a8a', dirt: ['#8a6440', '#7d5a39'], grass: '#5e8f5a' },
    desert: { sky: ['#f6c98a', '#fde7c2'], stand: '#c08a55', roof: '#d9702e', dirt: ['#e3b877', '#d6a965'], grass: '#d9b26b' },
    snow: { sky: ['#b9cfe6', '#eef4fb'], stand: '#9aa7b8', roof: '#3b82f6', dirt: ['#e9eef5', '#dfe6ef'], grass: '#f4f8fc' },
    storm: { sky: ['#1b1f3a', '#3a3f66'], stand: '#3b3550', roof: '#6d5bd0', dirt: ['#6b5140', '#5f4738'], grass: '#3f5e45' }
  };

  function init(api) {
    const { esc, me, peers, sysLog } = api;
    const C = root.EB_CHAMPSIM, S = root.EB_SPRITES;
    let G = null;   // 지금 열린 챔피언십
    const nameOf = (id) => (id === me.id ? me.name : (peers.get(id) && peers.get(id).name) || (G && G.names[id]) || '친구');
    const send = (ev) => { const e = Object.assign({ t: 'champ', cid: G.cid }, ev); api.emit(e); onEvent(Object.assign({ from: me.id }, e)); };
    const isH = () => G && G.host === me.id;

    // ---------- 음악 (축제풍 · 새로 만든 곡) ----------
    const ldb = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    const musicOK = () => ldb('eb_champbgm', true) !== false && !api.dnd && !document.body.classList.contains('quiet');
    const M = { loop: null, spurt: null, one: null };
    function au(src, vol, loop) { if (!musicOK()) return null; const a = new Audio(src); a.volume = vol; a.loop = !!loop; a.play().catch(() => {}); return a; }
    function fadeOut(a, ms) { if (!a) return; const v0 = a.volume, t0 = performance.now(); const iv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); try { a.volume = v0 * (1 - p); } catch (e) { /* 무시 */ } if (p >= 1) { clearInterval(iv); a.pause(); } }, 50); }
    function musicStop(ms) { ['loop', 'spurt', 'one'].forEach((k) => { fadeOut(M[k], ms || 600); M[k] = null; }); }
    function musicToggle() { localStorage.setItem('eb_champbgm', JSON.stringify(ldb('eb_champbgm', true) === false)); if (!musicOK()) musicStop(300); else if (G && G.phase === 'race' && !G.endAt) { M.loop = au('race-loop.ogg', 0.5, true); if (G.sim && G.sim.spurtSaid) M.spurt = au('race-spurt.ogg', 0.45, true); } drawMute(); }
    function drawMute() { const b = G && G.ov.querySelector('[data-mute]'); if (b) { b.textContent = ldb('eb_champbgm', true) !== false ? '🔊' : '🔇'; b.title = '음악 ' + (ldb('eb_champbgm', true) !== false ? '끄기' : '켜기'); } }
    const label = (k) => (S.ANIMALS[k] ? S.ANIMALS[k].label : k);

    // ---------- 스프라이트 ----------
    const imgs = {};
    function sprite(k) {
      if (imgs[k]) return imgs[k];
      const toImg = (svg) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return im; };
      let F; try { F = S.frames(k, 3, '', ''); } catch (e) { F = null; }
      const fr = F ? (F.walk && F.walk.length ? F.walk : [F.idle]).map(toImg) : [];
      return (imgs[k] = fr);
    }

    // ---------- 호스트: 대기실에서 모인 사람들로 시작 ----------
    function host(ids) {
      if (G) return;
      const maps = Object.keys(C.MAPS), map = maps[Math.floor(Math.random() * maps.length)];
      const names = {}; ids.forEach((id) => { names[id] = nameOf(id); });
      const ev = { t: 'champ', a: 'start', cid: Math.random().toString(36).slice(2, 10), host: me.id, ids, names, map, until: Date.now() + PICK_SEC * 1000 };
      api.emit(ev); onEvent(Object.assign({ from: me.id }, ev));
    }

    // ---------- 창 ----------
    function open(ev) {
      G = { cid: ev.cid, host: ev.host, ids: ev.ids.slice(), names: ev.names || {}, map: C.MAPS[ev.map] ? ev.map : 'meadow', until: Math.min(Date.now() + PICK_SEC * 1000 + 2000, +ev.until || 0) || Date.now() + PICK_SEC * 1000,
        picks: {}, sel: null, bet: 100, mine: null, phase: 'pick', timers: [], raf: 0 };
      const ov = document.createElement('div'); ov.className = 'casino champ'; G.ov = ov;
      ov.innerHTML = '<div class="cpanel wide chp"><header><b>🏆 경마 챔피언십</b><span class="cbal"></span><button type="button" class="icon-btn" data-mute aria-label="음악 켜고 끄기"></button><button type="button" class="icon-btn" data-x aria-label="나가기">✕</button></header><div class="chbody"></div></div>';
      document.body.appendChild(ov); api.dragging(true);
      G.body = ov.querySelector('.chbody');
      ov.querySelector('[data-x]').addEventListener('click', leave);
      ov.querySelector('[data-mute]').addEventListener('click', musicToggle); drawMute();
      G.tick = setInterval(tick, 250);
      drawPick();
      Object.keys(C.A).forEach(sprite);
    }
    function close(why) {
      if (!G) return;
      if (G.mine && !G.settled && G.phase === 'pick') api.addHearts(G.mine.bet, '챔피언십 환불');
      musicStop(400); G.timers.forEach(clearTimeout); clearInterval(G.tick); cancelAnimationFrame(G.raf);
      G.ov.remove(); G = null; api.dragging(false);
      if (why) api.toast(why, 2400);
    }
    function leave() {
      if (!G) return;
      if (G.phase === 'race' && !G.settled) {
        // 경주 중에 나가도 결과는 바로 계산해서 정산해요
        if (!G.sureLeave) { G.sureLeave = true; api.toast('경주 중이에요. 한 번 더 누르면 나가요 (결과는 그대로 정산돼요)', 2400); setTimeout(() => { if (G) G.sureLeave = false; }, 3000); return; }
        const R = C.runAll(G.seed, G.map, G.entries); settle(R.order, true);
      }
      if (G.phase === 'pick') send({ a: 'leave' }); else close();
    }
    function tick() {
      if (!G) return;
      G.ov.querySelector('.cbal').textContent = '♥ ' + api.hearts();
      if (G.phase !== 'pick') return;
      const s = Math.max(0, Math.ceil((G.until - Date.now()) / 1000));
      const t = G.body.querySelector('.chtime'); if (t) t.textContent = s + '초';
      if (isH() && (Date.now() > G.until || G.ids.every((id) => G.picks[id]))) hostGo();
      // 호스트가 사라졌으면 돌려받고 닫아요
      if (!isH() && Date.now() > G.until + 8000) close('호스트와 연결이 끊겨서 챔피언십이 취소됐어요 · 건 하트는 돌려받았어요');
    }

    // ---------- 고르기 ----------
    function drawPick() {
      const M = C.MAPS[G.map], B = G.body, taken = {};
      Object.entries(G.picks).forEach(([id, p]) => { taken[p.animal] = id; });
      const sel = G.sel && C.info(G.sel), maxB = Math.min(MAX_BET, Math.max(MIN_BET, api.hearts() + (G.mine ? G.mine.bet : 0)));
      if (G.bet > maxB) G.bet = maxB;
      const bar = (n) => '<i class="sb"><b style="width:' + Math.round(n * 10) + '%"></b></i>';
      B.innerHTML =
        '<div class="chmap m-' + G.map + '"><span class="big">' + M.n + '</span><span class="sub">' + esc(M.d) + ' · 경주 중 10~15초마다 누군가에게 떨어져요</span><span class="chtime">' + PICK_SEC + '초</span></div>' +
        '<div class="chpick">' +
          '<div class="chgrid" role="listbox" aria-label="출전 캐릭터">' + Object.keys(C.A).map((k) => {
            const tk = taken[k], mine = tk === me.id;
            return '<button type="button" class="chc' + (G.sel === k ? ' on' : '') + (tk ? ' tk' : '') + (mine ? ' mine' : '') + '" data-k="' + k + '"' + (tk && !mine ? ' disabled' : '') + ' title="' + esc(label(k)) + '">' + api.avatar(k) + '<span>' + esc(label(k)) + '</span>' + (tk ? '<em>' + esc(nameOf(tk)) + '</em>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="chside">' + (sel ? '<div class="chinfo"><div class="chhead">' + api.avatar(G.sel) + '<div><b>' + esc(label(G.sel)) + '</b><span class="tag">' + sel.T.n + '</span><span class="sub">' + sel.T.d + '</span></div></div>' +
              '<dl class="chst"><dt>최고 속도</dt><dd>' + bar(sel.T.spd) + '</dd><dt>출발</dt><dd>' + bar(sel.T.acc) + '</dd><dt>체력</dt><dd>' + bar(sel.T.sta) + '</dd><dt>스퍼트</dt><dd>' + bar(sel.T.kick) + '</dd><dt>운</dt><dd>' + bar(sel.T.luck) + '</dd></dl>' +
              '<p class="chult"><b>궁극기 ' + sel.ab[0] + '</b><span>' + sel.ab[1] + '</span></p></div>' : '<div class="chinfo empty">왼쪽에서 달릴 캐릭터를 골라요<br><span class="sub">능력치는 모두 합이 같아요. 유형과 궁극기가 달라요</span></div>') +
            '<div class="chbet"><label>걸 하트 <b class="bv">' + G.bet + '</b></label><input type="range" min="' + MIN_BET + '" max="' + maxB + '" step="10" value="' + G.bet + '"' + (G.mine ? ' disabled' : '') + ' aria-label="걸 하트">' +
              '<div class="qb">' + [10, 100, 500, 1000].map((v) => '<button type="button" class="btn sm" data-q="' + v + '"' + (G.mine || v > maxB ? ' disabled' : '') + '>' + v + '</button>').join('') + '</div></div>' +
            '<button type="button" class="btn primary chgo"' + (G.mine || !G.sel ? ' disabled' : '') + '>' + (G.mine ? '✅ 출전 확정! 다른 친구를 기다려요' : '🏇 ' + (G.sel ? esc(label(G.sel)) + '(으)로 ' : '') + G.bet + '하트 걸고 출전') + '</button>' +
            '<p class="sub pot">판돈 ' + Object.values(G.picks).reduce((s, p) => s + p.bet, 0) + '하트 · ' + (G.ids.length >= 3 ? '1등 70% · 2등 30%' : '1등이 전부') + ' (출전자 중 순위)</p>' +
            '<div class="chseat">' + G.ids.map((id) => '<span class="' + (G.picks[id] ? 'ok' : '') + '">' + (G.picks[id] ? api.avatar(G.picks[id].animal) : '⏳') + esc(nameOf(id)) + (G.picks[id] ? ' · ' + G.picks[id].bet : '') + '</span>').join('') + '</div>' +
          '</div></div>';
      B.querySelectorAll('.chc').forEach((b) => b.addEventListener('click', () => { if (G.mine) return; G.sel = b.dataset.k; drawPick(); }));
      const rg = B.querySelector('input[type=range]');
      rg.addEventListener('input', () => { G.bet = +rg.value; B.querySelector('.bv').textContent = G.bet; const go = B.querySelector('.chgo'); if (go && !G.mine) go.textContent = '🏇 ' + (G.sel ? label(G.sel) + '(으)로 ' : '') + G.bet + '하트 걸고 출전'; });
      B.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { G.bet = +b.dataset.q; drawPick(); }));
      B.querySelector('.chgo').addEventListener('click', confirmPick);
    }
    function confirmPick() {
      if (!G || G.mine || !G.sel || G.phase !== 'pick') return;
      const b = Math.max(MIN_BET, Math.min(MAX_BET, Math.round(G.bet / 10) * 10));
      if (!api.spendHearts(b)) { api.toast('하트가 ' + b + '개 필요해요', 1800); return; }
      G.mine = { animal: G.sel, bet: b };
      if (api.sfx) api.sfx('coin');
      send({ a: 'pick', animal: G.sel, bet: b });
    }

    // 호스트: 출전표 확정 → 모두 같은 씨앗값으로 달려요
    function hostGo() {
      if (!G || G.phase !== 'pick' || G.going) return; G.going = true;
      const pl = G.ids.filter((id) => G.picks[id]);
      if (pl.length < 2) { send({ a: 'cancel', why: '출전한 사람이 2명보다 적어서 취소됐어요 · 건 하트는 돌려받았어요' }); return; }
      const taken = new Set(pl.map((id) => G.picks[id].animal));
      const pool = Object.keys(C.A).filter((k) => !taken.has(k));
      const ent = pl.map((id) => ({ id, name: nameOf(id), animal: G.picks[id].animal }));
      while (ent.length < C.LANES && pool.length) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; ent.push({ id: '', name: label(k), animal: k }); }
      ent.sort(() => Math.random() - 0.5);
      const bets = {}; pl.forEach((id) => { bets[id] = G.picks[id].bet; });
      send({ a: 'go', seed: (Math.random() * 4294967295) >>> 0, entries: ent, bets });
    }

    // ---------- 경주 ----------
    function startRace(ev) {
      G.phase = 'race'; G.seed = (+ev.seed) >>> 0;
      G.entries = (ev.entries || []).slice(0, C.LANES).map((e) => ({ id: typeof e.id === 'string' ? e.id : '', name: String(e.name || '').slice(0, 12), animal: C.A[e.animal] ? e.animal : 'tofu' }));
      G.bets = {}; Object.entries(ev.bets || {}).forEach(([id, b]) => { G.bets[id] = Math.max(MIN_BET, Math.min(MAX_BET, +b || 0)); });
      // 내가 출전 못 했으면(같은 캐릭터를 동시에 골랐을 때 등) 돌려받아요
      if (G.mine && !G.entries.some((e) => e.id === me.id)) { api.addHearts(G.mine.bet, '챔피언십 환불'); api.toast('출전표에 못 들어가서 건 하트를 돌려받았어요', 2400); G.mine = null; }
      G.sim = C.create(G.seed, G.map, G.entries); G.logN = 0;
      G.body.innerHTML = '<div class="chrace"><canvas class="chcv" width="760" height="400"></canvas><div class="chcom" aria-live="polite"></div></div>' +
        '<div class="chlegend">' + G.entries.map((e, i) => '<span class="' + (e.id === me.id ? 'mine' : '') + '"><i style="background:' + LANE_COL[i] + '">' + (i + 1) + '</i>' + api.avatar(e.animal) + '<b>' + esc(e.id ? nameOf(e.id) : e.name) + '</b>' + (e.id ? '<em>' + G.bets[e.id] + '♥</em>' : '<em class="npc">NPC</em>') + '<small>' + C.info(e.animal).ab[0] + '</small></span>').join('') + '</div>';
      G.cv = G.body.querySelector('.chcv'); G.com = G.body.querySelector('.chcom');
      G.count = 3; G.t0 = performance.now() + 3000; G.last = performance.now(); G.acc = 0; G.cam = 0;
      G.raf = requestAnimationFrame(frame);
      M.one = au('race-fanfare.ogg', 0.55);
    }
    function frame(now) {
      if (!G || G.phase !== 'race') return;
      const sim = G.sim;
      if (now >= G.t0 && !G.musicOn) { G.musicOn = true; M.loop = au('race-loop.ogg', 0.5, true); }
      if (sim.spurtSaid && !G.spurtOn) { G.spurtOn = true; M.spurt = au('race-spurt.ogg', 0.45, true); if (M.spurt && M.loop) { try { M.spurt.currentTime = M.loop.currentTime; } catch (e) { /* 무시 */ } } }
      if (now >= G.t0 && !sim.done) {
        G.acc += Math.min(0.25, (now - G.last) / 1000);
        while (G.acc >= C.DT && !sim.done) { sim.step(); G.acc -= C.DT; }
      }
      G.last = now;
      // 해설 (최근 3줄)
      if (sim.log.length !== G.logN) { G.logN = sim.log.length; G.com.innerHTML = sim.log.slice(-3).reverse().map((l, k) => '<p class="' + (k ? 'old' : 'new') + '">' + esc(l.m.replace(/(\d)번/g, (m0, d) => { const e = G.entries[+d - 1]; return e ? d + '번 ' + (e.id ? nameOf(e.id) : e.name) : m0; })) + '</p>').join(''); }
      draw(now);
      if (sim.done && !G.endAt) { G.endAt = now; settle(sim.order, false); fadeOut(M.loop, 900); fadeOut(M.spurt, 900); M.loop = M.spurt = null; M.one = au('race-win.ogg', 0.55); }
      if (G.endAt && now - G.endAt > 2200 && !G.shown) { G.shown = true; showResult(sim.order); return; }
      G.raf = requestAnimationFrame(frame);
    }
    function draw(now) {
      const cv = G.cv, x = cv.getContext('2d'), W = 380, H = 200, sim = G.sim, TH = THEME[G.map];
      x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingEnabled = false;
      const t = now / 1000, U = 1.7, LT = 62, LH = 19, N = G.entries.length;
      // 카메라: 내 말(없으면 선두)을 화면 왼쪽 1/3쯤에
      const mineI = G.entries.findIndex((e) => e.id === me.id);
      const lead = sim.run.reduce((a, r) => (r.x > a.x ? r : a), sim.run[0]);
      const focus = mineI >= 0 ? (sim.run[mineI].x * 0.6 + lead.x * 0.4) : lead.x;
      G.cam += (Math.max(0, focus - 90) - G.cam) * 0.12;
      const toX = (m) => (m - G.cam) * U + 30;
      // 하늘
      const g = x.createLinearGradient(0, 0, 0, 46); g.addColorStop(0, TH.sky[0]); g.addColorStop(1, TH.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, 46);
      if (G.map === 'desert') { x.fillStyle = '#e8b56f'; for (let i = 0; i < 6; i++) { const sx = ((i * 90 - G.cam * U * 0.15) % 540 + 540) % 540 - 90; x.beginPath(); x.ellipse(sx, 46, 70, 16, 0, Math.PI, 0); x.fill(); } }
      if (G.map === 'storm') { x.fillStyle = '#fff'; for (let i = 0; i < 30; i++) x.fillRect((i * 53) % W, (i * 17) % 34, 1, 1); x.fillStyle = '#f3e9b0'; x.beginPath(); x.arc(330, 12, 7, 0, Math.PI * 2); x.fill(); }
      // 관중석
      for (let i = -1; i < 15; i++) {
        const sx = Math.floor((i * 30 - G.cam * U * 0.5) % 450 + 450) % 450 - 30;
        x.fillStyle = TH.stand; x.fillRect(sx, 20, 30, 24); x.fillStyle = TH.roof; x.fillRect(sx, 16, 30, 4); x.fillStyle = '#fff'; for (let q = 0; q < 30; q += 6) x.fillRect(sx + q, 16, 3, 4);
        for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { const hype = sim.spurtSaid ? 0.2 : 0.6; const bob = Math.sin(t * 9 + i + q * 1.7 + r) > hype ? 1 : 0; x.fillStyle = ['#ffd23f', '#ff8ab0', '#5aa0e8', '#8fd18f', '#f6a04a', '#c9b6ff'][(i + q + r) % 6]; x.fillRect(sx + 2 + q * 5, 23 + r * 7 - bob, 3, 3); }
      }
      x.fillStyle = '#fff'; x.fillRect(0, 44, W, 3);
      for (let q = 0; q < 45; q++) x.fillRect(Math.floor((q * 12 - G.cam * U) % 540 + 540) % 540 - 60, 44, 2, 9);
      x.fillStyle = TH.grass; x.fillRect(0, 50, W, LT - 50);
      // 레인
      for (let i = 0; i < N; i++) { x.fillStyle = TH.dirt[i % 2]; x.fillRect(0, LT + i * LH, W, LH); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, LT + i * LH, W, 1); }
      for (let q = 0; q < 70; q++) { x.fillStyle = G.map === 'snow' ? 'rgba(150,170,200,.35)' : 'rgba(100,60,25,.3)'; x.fillRect(Math.floor((q * 23 - G.cam * U) % 560 + 560) % 560 - 90, LT + (q * 37) % (LH * N), 3, 1); }
      x.fillStyle = TH.grass; x.fillRect(0, LT + LH * N, W, H - LT - LH * N); x.fillStyle = '#fff'; x.fillRect(0, LT + LH * N, W, 2);
      // 거리 표지 · 결승선
      x.font = 'bold 7px sans-serif'; x.textAlign = 'center';
      for (let d = 100; d < C.DIST; d += 100) { const px = toX(d); if (px < -10 || px > W + 10) continue; x.fillStyle = '#fff'; x.fillRect(px, 46, 2, 12); x.fillStyle = G.map === 'storm' ? '#fff' : '#2b2622'; x.fillText((C.DIST - d) + 'm', px + 1, H - 4); }
      const L4 = toX(C.DIST - 400); if (L4 > -20 && L4 < W + 20) { x.fillStyle = '#ff5a3c'; x.fillRect(L4, LT, 2, LH * N); x.fillText('🔥', L4 + 1, LT - 3); }
      const fx0 = toX(C.DIST); if (fx0 < W + 10) { for (let r = 0; r < LH * N / 4; r++) for (let c2 = 0; c2 < 2; c2++) { x.fillStyle = (r + c2) % 2 ? '#2b2622' : '#fff'; x.fillRect(fx0 + c2 * 3, LT + r * 4, 3, 4); } x.fillStyle = '#e5484d'; x.fillRect(fx0 - 1, 28, 2, 34); x.fillRect(fx0 - 14, 28, 15, 8); x.fillStyle = '#fff'; x.font = 'bold 6px sans-serif'; x.fillText('GOAL', fx0 - 6, 34); }
      // 달리는 캐릭터
      sim.run.forEach((r, i) => {
        const e = G.entries[i], fr = sprite(e.animal), px = toX(r.x), ly = LT + i * LH;
        const moving = !(r.st === 'trip' || r.st === 'stun' || r.st === 'sulk') && !r.fin && now >= G.t0;
        const fast = r.st === 'dash' || r.boostT > 0;
        const k = moving && fr.length ? Math.floor(t * (fast ? 16 : 10) + i) % fr.length : 0;
        const im = fr[k], bob = moving && k % 2 ? -1 : 0;
        x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(px - 9, ly + 15, 18, 2);
        if (fast && moving) for (let q = 0; q < 3; q++) { x.fillStyle = r.boostT > 0 ? 'rgba(255,200,60,' + (0.8 - q * 0.25) + ')' : 'rgba(255,240,210,' + (0.7 - q * 0.2) + ')'; x.fillRect(px - 15 - q * 6 - (t * 40 % 6), ly + 11 - q, 4, 3); }
        x.save(); x.translate(px, ly + 17 + bob);
        if (r.st === 'trip') x.rotate(-0.7); if (r.st === 'slip') x.rotate(Math.sin(t * 20) * 0.35);
        if (r.st === 'stun') x.globalAlpha = 0.55 + Math.sin(t * 30) * 0.3;
        if (im && im.complete && im.naturalWidth) { const h = 17, w = im.naturalWidth / im.naturalHeight * h; x.drawImage(im, -w / 2, -h, w, h); }
        x.restore();
        if (r.slowT > 0) { x.fillStyle = 'rgba(230,190,120,.6)'; for (let q = 0; q < 6; q++) x.fillRect(px - 12 + ((q * 7 + t * 60) % 24), ly + 2 + (q * 5) % 14, 2, 1); }
        // 번호 · 내 표시
        x.fillStyle = LANE_COL[i]; x.fillRect(4, ly + 4, 11, 11); x.fillStyle = '#fff'; x.font = 'bold 8px sans-serif'; x.fillText(String(i + 1), 9.5, ly + 12.5);
        if (e.id === me.id) { x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(px - 4, ly - 7); x.lineTo(px + 4, ly - 7); x.lineTo(px, ly - 2); x.fill(); }
        if (r.fin) { const pl = sim.order.indexOf(i) + 1; x.fillStyle = pl === 1 ? '#ffd23f' : '#fff'; x.font = 'bold 8px sans-serif'; x.fillText(pl + '등', px + 14, ly + 9); }
      });
      // 날씨 이벤트 아이콘 (맞은 말 위)
      if (sim.hit && sim.t - sim.hit.t < 1.8) { const r = sim.run[sim.hit.lane]; const px = toX(r.x), ly = LT + sim.hit.lane * LH; x.font = '12px sans-serif'; x.fillText(sim.hit.good ? '🌈' : sim.hit.ic, px, ly - 3 - Math.min(6, (sim.t - sim.hit.t) * 12)); if (G.map === 'storm' && !sim.hit.good && sim.t - sim.hit.t < 0.4) { x.strokeStyle = '#fff8b0'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 6, 0); x.lineTo(px - 4, ly - 30); x.lineTo(px + 4, ly - 26); x.lineTo(px - 2, ly + 6); x.stroke(); } }
      // 날씨 효과
      if (G.map === 'rain') { x.strokeStyle = 'rgba(210,225,255,.55)'; x.lineWidth = 1; x.beginPath(); for (let q = 0; q < 70; q++) { const rx = (q * 37 + t * 140) % (W + 40) - 20, ry = (q * 53 + t * 260) % H; x.moveTo(rx, ry); x.lineTo(rx - 3, ry + 7); } x.stroke(); }
      if (G.map === 'snow') { x.fillStyle = 'rgba(255,255,255,.9)'; for (let q = 0; q < 60; q++) { const sx = (q * 41 + t * 30 + Math.sin(t + q) * 8) % W, sy = (q * 29 + t * 40) % H; x.fillRect(sx, sy, q % 3 ? 1 : 2, q % 3 ? 1 : 2); } }
      if (G.map === 'desert') { x.fillStyle = 'rgba(214,160,90,.25)'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(200,140,70,.6)'; for (let q = 0; q < 50; q++) x.fillRect((q * 31 - t * 160) % (W + 40) + W, (q * 19) % H, 3, 1); }
      if (G.map === 'meadow') { for (let q = 0; q < 5; q++) { x.fillStyle = ['#ffd1e8', '#fff3a8', '#ffffff'][q % 3]; x.fillRect((q * 83 + t * 25) % W, 52 + Math.sin(t * 3 + q) * 4, 2, 2); } }
      if (G.map === 'storm') { x.fillStyle = 'rgba(10,10,40,.25)'; x.fillRect(0, 0, W, H); if (sim.flash > 0) { x.fillStyle = 'rgba(255,255,255,' + (sim.flash * 1.6) + ')'; x.fillRect(0, 0, W, H); } }
      // 미니맵
      x.fillStyle = 'rgba(43,38,34,.8)'; x.fillRect(80, 4, 220, 8); x.fillStyle = '#ff5a3c'; x.fillRect(80 + 220 * (C.DIST - 400) / C.DIST, 4, 1, 8);
      sim.run.forEach((r, i) => { x.fillStyle = LANE_COL[i]; x.fillRect(80 + (r.x / C.DIST) * 216, G.entries[i].id === me.id ? 2 : 4, 3, G.entries[i].id === me.id ? 12 : 8); });
      // 카운트다운 · 스퍼트 배너
      x.textAlign = 'center';
      if (now < G.t0) { const c = Math.ceil((G.t0 - now) / 1000); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.fillText(String(c), W / 2, H / 2 + 14); x.font = 'bold 10px sans-serif'; x.fillText(C.MAPS[G.map].n, W / 2, H / 2 + 34); }
      else if (now < G.t0 + 700) { x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.fillText('출발!', W / 2, H / 2 + 10); }
      const sp = sim.log.find((l) => l.i === -1 && l.m.startsWith('🔥')); if (sp && sim.t - sp.t < 2.2) { x.fillStyle = 'rgba(255,90,60,.85)'; x.fillRect(0, 84, W, 26); x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.fillText('🔥 LAST SPURT 🔥', W / 2, 102); }
      x.textAlign = 'left';
    }

    // ---------- 정산 ----------
    function settle(order, quiet) {
      if (!G || G.settled) return; G.settled = true;
      const P = C.payouts(order, G.entries, G.bets); G.pay = P;
      const mine = P.out[me.id];
      if (mine > 0) api.addHearts(mine, '경마 챔피언십');
      if (!quiet && !musicOK() && api.sfx) api.sfx(mine > 0 ? (mine >= 500 ? 'jackpot' : 'win') : G.bets[me.id] ? 'lose' : 'win');
      if (isH()) {
        const w = G.entries[order[0]];
        sysLog('🏆 경마 챔피언십 (' + C.MAPS[G.map].n + '): 1등 ' + (w.id ? nameOf(w.id) + '의 ' + label(w.animal) : 'NPC ' + label(w.animal)) + ' · 판돈 ' + P.pot + '하트', true);
      }
      if (api.ach) { try { api.ach.bump('champ'); if (G.entries[order[0]].id === me.id) api.ach.bump('champwin'); } catch (e) { /* 무시 */ } }
    }
    function showResult(order) {
      const P = G.pay || C.payouts(order, G.entries, G.bets);
      const res = document.createElement('div'); res.className = 'chres';
      res.innerHTML = '<div class="chrcard"><b class="ttl">🏆 결과 · ' + C.MAPS[G.map].n + '</b>' +
        '<ol>' + order.map((i, k) => { const e = G.entries[i], o = e.id ? (P.out[e.id] || 0) - (G.bets[e.id] || 0) : null; return '<li class="' + (e.id === me.id ? 'mine' : '') + (k === 0 ? ' gold' : '') + '"><span class="pl">' + (k === 0 ? '🥇' : k === 1 ? '🥈' : k === 2 ? '🥉' : (k + 1) + '등') + '</span>' + api.avatar(e.animal) + '<b>' + esc(e.id ? nameOf(e.id) : e.name) + '</b><span class="sub">' + esc(label(e.animal)) + '</span>' + (o != null ? '<em class="' + (o > 0 ? 'up' : o < 0 ? 'dn' : '') + '">' + (o > 0 ? '+' : '') + o + '♥</em>' : '<em class="npc">NPC</em>') + '</li>'; }).join('') + '</ol>' +
        '<p class="sub">판돈 ' + P.pot + '하트 · ' + (Object.keys(P.out).length >= 3 ? '출전자 1등 70% · 2등 30%' : '출전자 중 1등이 전부') + '</p>' +
        '<div class="row"><button type="button" class="btn primary" data-again>한 판 더</button><button type="button" class="btn" data-x>닫기</button></div></div>';
      G.body.querySelector('.chrace').appendChild(res);
      res.querySelector('[data-x]').addEventListener('click', () => close());
      res.querySelector('[data-again]').addEventListener('click', () => { close(); if (api.lobbyOpen) api.lobbyOpen('champ'); });
    }

    // ---------- 메시지 ----------
    function onEvent(ev) {
      if (ev.t !== 'champ') return;
      if (ev.a === 'start') {
        if (!Array.isArray(ev.ids) || !ev.ids.includes(me.id) || G) return;
        open(ev); return;
      }
      if (!G || ev.cid !== G.cid) return;
      const from = ev.from;
      if (ev.a === 'pick' && G.phase === 'pick' && G.ids.includes(from) && !G.picks[from] && C.A[ev.animal]) {
        // 같은 캐릭터를 먼저 고른 사람이 있으면 무시 (호스트가 출전표에서 정리해요)
        if (Object.values(G.picks).some((p) => p.animal === ev.animal)) { if (from === me.id) { api.addHearts(G.mine.bet, '챔피언십 환불'); G.mine = null; api.toast('방금 다른 친구가 먼저 골랐어요. 다른 캐릭터를 골라 주세요', 2400); drawPick(); } return; }
        G.picks[from] = { animal: ev.animal, bet: Math.max(MIN_BET, Math.min(MAX_BET, +ev.bet || 0)) };
        drawPick(); return;
      }
      if (ev.a === 'leave') {
        if (from === me.id) { close('챔피언십에서 나왔어요' + (G && G.mine ? ' · 건 하트는 돌려받았어요' : '')); return; }
        G.ids = G.ids.filter((x) => x !== from); delete G.picks[from];
        if (from === G.host) { close('호스트가 나가서 챔피언십이 취소됐어요 · 건 하트는 돌려받았어요'); return; }
        if (G.phase === 'pick') drawPick(); return;
      }
      if (ev.a === 'cancel' && from === G.host) { close(ev.why || '챔피언십이 취소됐어요'); return; }
      if (ev.a === 'go' && from === G.host && G.phase === 'pick') { startRace(ev); return; }
    }

    return { host, onEvent, busy: () => !!G };
  }
  root.EB_CHAMP = { init };
})(window);
