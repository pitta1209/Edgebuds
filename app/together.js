// 같이 모이기와 혼자 놀기
//  - 정각 쉬는 시간: 매시 정각 5분 동안 같이 게임하면 보너스
//  - 주간 공동 목표: 친구들 공부 시간을 다 더해서 목표를 채우면 모두 보상
//  - 혼자 놀기: 1인 미니게임 3개, 점수만큼 하트 (하루 한도, 공부한 날은 한도가 늘어요)
(function (root) {
  const S = () => root.EB_SPRITES;
  const SOLO_CAP = 40, SOLO_STUDY_BONUS = 20, BREAK_BONUS = 10, WEEK_REWARD = 150;
  const GAMES = { catch: ['하트 받기', '점점 빨라져요. 장애물을 피해 오래 버티기'], jump: ['순무 점프', '통나무를 뛰어넘어 멀리 가기'], memory: ['물고기 짝 맞추기', '8×8 판에서 같은 물고기 32쌍 찾기'], stack: ['눈사람 쌓기', '흔들리는 눈덩이를 딱 맞춰 쌓기'] };
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (t) => { const d = new Date(t || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const weekKey = (t) => { const d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d.getTime()); };

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog } = api;
    // ---------- 기록 ----------
    let wk = load('eb_wk', null); if (!wk || wk.w !== weekKey()) wk = { w: weekKey(), m: 0, days: {} };
    let seen = load('eb_wkseen', {}); if (!seen || typeof seen !== 'object') seen = {};
    let solo = load('eb_solo', null); if (!solo || solo.d !== dayKey()) solo = { d: dayKey(), got: 0, best: {} };
    let bests = load('eb_solobest', {}); if (!bests || typeof bests !== 'object') bests = {};
    const saveWk = () => { store('eb_wk', wk); sync(); };
    const saveSolo = () => { store('eb_solo', solo); sync(); };
    let seenSb = load('eb_sbseen', {}); if (!seenSb || typeof seenSb !== 'object') seenSb = {};
    Object.keys(seenSb).forEach((k) => { if (k < dayKey(Date.now() - 3 * 86400000)) delete seenSb[k]; });
    let soloHist = load('eb_solohist', {}); if (!soloHist || typeof soloHist !== 'object') soloHist = {};
    const RANK_PRIZE = 100;
    // 어제 각 게임 1등이면 100하트 (내가 본 친구들 점수와 비교해요)
    function awardYesterday() {
      const y = dayKey(Date.now() - 86400000); if (load('eb_sbaward', '') === y) return;
      const mine = soloHist[y] || {}; const others = seenSb[y] || {}; const won = [];
      Object.keys(GAMES).forEach((k) => { const m = mine[k] || 0; if (m <= 0) return; if (Object.values(others).every(([, b]) => (b[k] || 0) <= m)) won.push(k); });
      store('eb_sbaward', y);
      if (won.length) setTimeout(() => { api.addHearts(RANK_PRIZE * won.length, '어제 혼자 놀기 1등 (' + won.map((k) => GAMES[k][0]).join(', ') + ')'); sysLog('🏆 어제 ' + won.map((k) => GAMES[k][0]).join(', ') + ' 전체 1등! 하트 +' + RANK_PRIZE * won.length, true); if (api.sfx) api.sfx('jackpot'); }, 7000);
    }
    setTimeout(awardYesterday, 5000);
    function rankRows(day, k) {
      const rows = [];
      const mine = day === dayKey() ? solo.best[k] || 0 : (soloHist[day] || {})[k] || 0;
      if (mine) rows.push([me.name, mine, true]);
      Object.entries(seenSb[day] || {}).forEach(([id, [nm, b]]) => { if (id !== me.id && b[k]) rows.push([nm, b[k], false]); });
      if (day === dayKey()) peers.forEach((p) => { const sb = p.extra && p.extra.sb; if (sb && sb[0] === day && sb[1][k] && !rows.some((r) => r[0] === p.name)) rows.push([p.name, sb[1][k], false]); });
      return rows.sort((a, b) => b[1] - a[1]);
    }
    function showBoard(k0) {
      document.querySelectorAll('.lboard').forEach((e) => e.remove());
      let k = k0 || Object.keys(GAMES)[0];
      const ov = document.createElement('div'); ov.className = 'lboard';
      const draw = () => {
        const rows = rankRows(dayKey(), k), y = dayKey(Date.now() - 86400000), yr = rankRows(y, k);
        ov.innerHTML = '<div class="lbcard"><header><b>🏆 오늘의 랭킹</b><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header>' +
          '<div class="lbtabs">' + Object.entries(GAMES).map(([g, [n]]) => '<button type="button" data-g="' + g + '" aria-selected="' + (g === k) + '">' + n + '</button>').join('') + '</div>' +
          '<ol class="lblist">' + (rows.length ? rows.map(([n, v, m], i) => '<li class="' + (m ? 'mine ' : '') + (i < 3 ? 'm' + (i + 1) : '') + '"><span class="rk">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</span><span class="nm">' + esc(n) + '</span><b>' + v + '점</b></li>').join('') : '<li class="empty">아직 오늘 기록이 없어요. 첫 기록을 남겨 보세요!</li>') + '</ol>' +
          '<p class="lbfoot">어제 1등: ' + (yr.length ? esc(yr[0][0]) + ' (' + yr[0][1] + '점)' : '없음') + '</p>' +
          '<p class="hint">매일 게임마다 전체 1등은 다음 날 앱을 켜면 하트 ' + RANK_PRIZE + '개를 받아요. 친구가 꺼져 있어도 마지막으로 켰을 때 점수가 보여요.</p></div>';
        ov.querySelector('[data-x]').addEventListener('click', () => { ov.remove(); api.dragging(false); });
        ov.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { k = b.dataset.g; draw(); }));
      };
      draw(); document.body.appendChild(ov); api.dragging(true);
      ov.addEventListener('click', (e) => { if (e.target === ov) { ov.remove(); api.dragging(false); } });
    }
    function sync() { api.setExtra({ wk: [wk.w, Math.round(wk.m)], sb: [solo.d, solo.best] }); }
    function fresh() {
      if (wk.w !== weekKey()) { wk = { w: weekKey(), m: 0, days: {} }; store('eb_wk', wk); }
      if (solo.d !== dayKey()) { solo = { d: dayKey(), got: 0, best: {} }; store('eb_solo', solo); }
    }
    const studiedToday = () => (wk.days && wk.days[dayKey()]) > 0;
    const soloCap = () => SOLO_CAP + (studiedToday() ? SOLO_STUDY_BONUS : 0);

    // extras 에서 공부가 끝나면 불러요
    function addStudy(min) {
      fresh(); wk.m += min; wk.days = wk.days || {}; wk.days[dayKey()] = (wk.days[dayKey()] || 0) + min; saveWk(); renderWeek();
    }

    function onPresence(rec, p) {
      const ex = rec.extra || (rec.extra = {});
      if (Array.isArray(p.wk) && typeof p.wk[0] === 'string') {
        ex.wk = [p.wk[0].slice(0, 10), Math.max(0, Math.min(10080, +p.wk[1] || 0))];
        seen[rec.id] = [ex.wk[0], ex.wk[1], String(rec.name || '').slice(0, 20)]; store('eb_wkseen', seen);
      }
      if (Array.isArray(p.sb) && typeof p.sb[0] === 'string' && p.sb[1] && typeof p.sb[1] === 'object') {
        const b = {}; Object.keys(GAMES).forEach((k) => { if (+p.sb[1][k] > 0) b[k] = Math.min(9999, Math.round(+p.sb[1][k])); });
        ex.sb = [p.sb[0].slice(0, 10), b];
        const dk = ex.sb[0]; if (dk === dayKey() || dk === dayKey(Date.now() - 86400000)) { seenSb[dk] = seenSb[dk] || {}; seenSb[dk][rec.id] = [String(rec.name || '친구').slice(0, 20), b]; store('eb_sbseen', seenSb); }
      }
      const wb = $('weekBox'); if (wb && wb.offsetParent) renderWeek();
    }

    // ---------- 주간 공동 목표 ----------
    function weekState() {
      fresh();
      const w = weekKey(), rows = [[me.name, wk.m, true]];
      Object.entries(seen).forEach(([id, v]) => { if (id !== me.id && v && v[0] === w && v[1] > 0) rows.push([v[2] || '친구', v[1], false]); });
      const members = 1 + Object.values(seen).filter((v) => v && v[0] === w).length;
      const goal = Math.max(20, members * 6) * 60;
      const total = rows.reduce((a, r) => a + r[1], 0);
      return { rows: rows.sort((a, b) => b[1] - a[1]), goal, total };
    }
    function renderWeek() {
      const box = $('weekBox'); if (!box) return;
      const { rows, goal, total } = weekState(), done = total >= goal, got = load('eb_wkgot', '') === wk.w;
      const hrs = (m) => (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60 ? Math.round(m % 60) + '분' : (m >= 60 ? '' : '0분'));
      box.innerHTML = '<section class="card weekgoal"><header class="ch"><b>이번 주 같이 공부 목표</b><span class="sub">월요일마다 새로 시작</span></header>' +
        '<div class="wbar"><i style="width:' + Math.min(100, (total / goal) * 100) + '%"></i><span>' + hrs(total) + ' / ' + Math.round(goal / 60) + '시간</span></div>' +
        '<ul class="wrows">' + rows.slice(0, 6).map((r) => '<li' + (r[2] ? ' class="mine"' : '') + '><span>' + esc(r[0]) + '</span><b>' + hrs(r[1]) + '</b></li>').join('') + '</ul>' +
        (done ? (got ? '<p class="sub">이번 주 보상을 받았어요!</p>' : '<button type="button" class="btn primary wide" data-wkclaim>다 같이 해냈어요! ' + WEEK_REWARD + '♥ 받기</button>') : '<p class="hint">친구들 공부 시간을 다 더해요. 목표를 채우면 모두 ' + WEEK_REWARD + '하트를 받아요.</p>') + '</section>';
      const c = box.querySelector('[data-wkclaim]'); if (c) c.addEventListener('click', () => { if (load('eb_wkgot', '') === wk.w) return; store('eb_wkgot', wk.w); api.addHearts(WEEK_REWARD, '주간 공동 목표 달성'); if (api.sfx) api.sfx('win'); api.heartsBurst(me, 20); renderWeek(); });
    }

    // ---------- 정각 쉬는 시간 ----------
    const inBreak = () => new Date().getMinutes() < 5;
    let breakShown = '', breakGot = load('eb_breakgot', '');
    const hourKey = () => dayKey() + 'T' + new Date().getHours();
    function busy() { return (me.extra && (+me.extra.study > Date.now() || +me.extra.trip > Date.now())) || api.dnd; }
    function breakCard() {
      document.querySelectorAll('.breakcard').forEach((e) => e.remove());
      const online = Array.from(peers.values()).filter((p) => !(p.extra && (+p.extra.study > Date.now() || +p.extra.trip > Date.now() || p.extra.dnd))).length;
      const c = document.createElement('div'); c.className = 'breakcard';
      c.innerHTML = '<b>쉬는 시간이에요!</b><span>정각부터 5분 동안 같이 게임하면 하트 +' + BREAK_BONUS + '. 지금 놀 수 있는 친구 ' + online + '명</span>' +
        '<div class="bb"><button type="button" class="btn sm primary" data-play>게임 고르기</button><button type="button" class="btn sm" data-solo>혼자 놀기</button><button type="button" class="btn sm ghost" data-x>괜찮아요</button></div>';
      document.body.appendChild(c);
      const close = () => { c.classList.add('out'); setTimeout(() => c.remove(), 250); };
      const t = setTimeout(close, 60000);
      c.querySelector('[data-x]').addEventListener('click', () => { clearTimeout(t); close(); });
      c.querySelector('[data-play]').addEventListener('click', () => { clearTimeout(t); close(); if (api.openTab) api.openTab('play'); });
      c.querySelector('[data-solo]').addEventListener('click', () => { clearTimeout(t); close(); if (api.openTab) api.openTab('play'); setTimeout(() => { const s = $('soloBox'); if (s) s.scrollIntoView({ block: 'start' }); }, 80); });
    }
    setInterval(() => {
      fresh();
      if (inBreak() && breakShown !== hourKey() && !busy() && load('eb_breakon', true) !== false) { breakShown = hourKey(); breakCard(); }
      const b = $('breakNote'); if (b) b.hidden = !inBreak();
    }, 20000);
    // 로비에서 2명 이상 게임이 시작되면 불러요
    function onGameGo(ids) {
      if (!inBreak() || !Array.isArray(ids) || ids.length < 2 || !ids.includes(me.id) || breakGot === hourKey()) return;
      breakGot = hourKey(); store('eb_breakgot', breakGot);
      setTimeout(() => api.addHearts(BREAK_BONUS, '쉬는 시간에 같이 놀기'), 1500);
    }

    // ---------- 혼자 놀기 ----------
    function renderSolo() {
      const box = $('soloBox'); if (!box) return; fresh();
      const cap = soloCap(), friendsBest = {};
      peers.forEach((p) => { const sb = p.extra && p.extra.sb; if (sb && sb[0] === dayKey()) Object.entries(sb[1]).forEach(([k, v]) => { if (!friendsBest[k] || v > friendsBest[k][1]) friendsBest[k] = [p.name, v]; }); });
      box.innerHTML = '<section class="card solo-card"><header class="ch"><b>혼자 놀기</b><span class="sub">오늘 번 하트 ' + solo.got + ' / ' + cap + '</span><button type="button" class="btn sm" data-board>🏆 랭킹</button></header>' +
        '<div class="wbar sm"><i style="width:' + Math.min(100, (solo.got / cap) * 100) + '%"></i></div>' +
        '<div class="solog">' + Object.entries(GAMES).map(([k, [n, d]]) => '<button type="button" class="gcard sg" data-solo="' + k + '"><b>' + n + '</b><span>' + d + '</span><span class="sb">내 오늘 최고 ' + (solo.best[k] || 0) + (friendsBest[k] ? ' · ' + esc(friendsBest[k][0]) + ' ' + friendsBest[k][1] : '') + '</span></button>').join('') + '</div>' +
        '<p class="hint">' + (studiedToday() ? '오늘 공부해서 한도가 ' + SOLO_STUDY_BONUS + ' 늘었어요.' : '공부를 한 번 끝내면 오늘 한도가 ' + SOLO_STUDY_BONUS + ' 늘어요.') + ' 혼자서도, 친구들이 여행 중일 때도 할 수 있어요.</p></section>';
      box.querySelectorAll('[data-solo]').forEach((b) => b.addEventListener('click', () => play(b.dataset.solo)));
      box.querySelector('[data-board]').addEventListener('click', () => showBoard());
    }
    function reward(k, score) {
      fresh();
      if (score > (solo.best[k] || 0)) solo.best[k] = score;
      soloHist[dayKey()] = Object.assign({}, solo.best); Object.keys(soloHist).forEach((d) => { if (d < dayKey(Date.now() - 3 * 86400000)) delete soloHist[d]; }); store('eb_solohist', soloHist);
      const isBest = score > (bests[k] || 0); if (isBest) { bests[k] = score; store('eb_solobest', bests); }
      const raw = k === 'memory' ? score : Math.floor(score / 2);
      const gain = Math.max(0, Math.min(raw, 15, soloCap() - solo.got));
      solo.got += gain; saveSolo();
      if (gain) api.addHearts(gain, GAMES[k][0]);
      return { gain, isBest, capped: raw > gain };
    }
    let cur = null;
    function play(k) {
      if (cur) return;
      const ov = document.createElement('div'); ov.className = 'solo';
      ov.innerHTML = '<div class="spanel"><header><b>' + GAMES[k][0] + '</b><span class="sst"></span><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header><div class="sbody"></div><footer class="sfoot"></footer></div>';
      document.body.appendChild(ov); api.dragging(true);
      const body = ov.querySelector('.sbody'), stat = ov.querySelector('.sst'), foot = ov.querySelector('.sfoot');
      const close = () => { if (cur && cur.stop) cur.stop(); cur = null; ov.remove(); api.dragging(false); renderSolo(); };
      ov.querySelector('[data-x]').addEventListener('click', close);
      const done = (score) => {
        if (cur && cur.stop) cur.stop();
        const r = reward(k, score);
        foot.innerHTML = '<b>점수 ' + score + '</b>' + (r.isBest ? ' <em class="nb">최고 기록!</em>' : '') + '<span>' + (r.gain ? '하트 +' + r.gain : (r.capped ? '오늘 혼자 놀기 한도를 다 채웠어요' : '하트를 받으려면 점수를 더 내보세요')) + '</span><button type="button" class="btn sm" data-rank>랭킹</button><button type="button" class="btn sm primary" data-again>다시 하기</button>';
        foot.querySelector('[data-rank]').addEventListener('click', () => showBoard(k));
        foot.querySelector('[data-again]').addEventListener('click', () => { foot.innerHTML = ''; cur = GAME[k](body, stat, done); });
        if (api.sfx) api.sfx(r.gain ? 'win' : 'msg');
      };
      cur = GAME[k](body, stat, done);
    }

    // 내 캐릭터 그림
    function meImg() { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(api.avatar(me.animal).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); return img; }
    function canvas(body) { body.innerHTML = '<canvas width="360" height="240" class="scv"></canvas>'; const c = body.firstChild; return [c, c.getContext('2d')]; }
    const HEART = ['.11.11.', '1111111', '1111111', '.11111.', '..111..', '...1...'];
    function px(x, rows, cx, cy, s, col) { x.fillStyle = col; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') x.fillRect(cx + i * s, cy + j * s, s, s); }); }

    const snd = (k) => { if (api.sfx) api.sfx(k); };
    const GAME = {
      // 하트 받기: 25초
      catch(body, stat, done) {
        // 시간 제한 없이 점점 빨라져요. 목숨 3개, 장애물에 맞으면 하나씩 잃어요
        const [c, x] = canvas(body), img = meImg();
        let px0 = 180, items = [], booms = [], el = 0, sc = 0, sp = 0, dir = 0, last = performance.now(), live = true, raf, lives = 3, hurt = 0;
        const key = (e) => { if (e.key === 'ArrowLeft') dir = e.type === 'keydown' ? -1 : 0; if (e.key === 'ArrowRight') dir = e.type === 'keydown' ? 1 : 0; };
        window.addEventListener('keydown', key); window.addEventListener('keyup', key);
        c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); px0 = ((e.clientX - r.left) / r.width) * 360; });
        // 장애물 종류: 시간이 지나면 하나씩 새로 나와요
        const KINDS = [['rock', 0], ['icicle', 8], ['bird', 16], ['bomb', 26], ['boulder', 36]];
        const spawn = () => {
          const f = 1 + el * 0.03, r = Math.random(), open = KINDS.filter((k) => el >= k[1]).map((k) => k[0]);
          const bad = Math.min(0.45, 0.2 + el * 0.005);
          let k = r < 0.05 ? 'gold' : r < 0.05 + bad ? open[Math.floor(Math.random() * open.length)] : 'heart';
          const it = { k, x: 14 + Math.random() * 332, y: -14, v: (90 + Math.random() * 60) * f, t: 0 };
          if (k === 'icicle') { it.v *= 1.9; it.warn = 0.55; }
          if (k === 'bird') { it.v *= 0.75; it.ax = 50 + Math.random() * 40; it.ph = Math.random() * 6; it.x0 = it.x = 60 + Math.random() * 240; }
          if (k === 'boulder') { it.v *= 0.7; it.w = 30; }
          items.push(it);
        };
        const hitW = (i) => (i.k === 'boulder' ? 36 : i.k === 'icicle' ? 16 : 24);
        const ouch = () => { if (hurt > 0) return; lives--; hurt = 1; snd('bad'); if (lives <= 0) { live = false; snd('lose'); } };
        const step = (n) => {
          if (!live) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; el += dt; sp += dt; hurt = Math.max(0, hurt - dt);
          px0 = Math.max(18, Math.min(342, px0 + dir * (240 + el * 3) * dt));
          if (sp > Math.max(0.16, 0.5 - el * 0.008)) { sp = 0; spawn(); }
          items.forEach((i) => { i.t += dt; if (i.warn && i.t < i.warn) return; i.y += i.v * dt; if (i.k === 'bird') i.x = Math.max(10, Math.min(350, i.x0 + Math.sin(i.t * 3 + i.ph) * i.ax)); });
          items = items.filter((i) => {
            if (i.k === 'bomb' && i.y >= 218) { booms.push({ x: i.x, t: 0 }); snd('drop'); if (Math.abs(i.x - px0) < 46) ouch(); return false; }
            if (i.y > 192 && i.y < 230 && Math.abs(i.x - px0) < hitW(i)) {
              if (i.k === 'heart') { sc++; snd('catch'); } else if (i.k === 'gold') { sc += 5; snd('coin'); } else ouch();
              return false;
            }
            return i.y < 250;
          });
          booms.forEach((b) => { b.t += dt; }); booms = booms.filter((b) => b.t < 0.4);
          x.clearRect(0, 0, 360, 240); x.fillStyle = '#e9f6ee'; x.fillRect(0, 0, 360, 240); x.fillStyle = '#8fcf98'; x.fillRect(0, 226, 360, 14);
          items.forEach((i) => {
            if (i.k === 'heart' || i.k === 'gold') px(x, HEART, i.x - 7, i.y - 6, 2, i.k === 'gold' ? '#e8b923' : '#e5484d');
            else if (i.k === 'rock') { x.fillStyle = '#6b6560'; x.fillRect(i.x - 8, i.y - 8, 16, 16); x.fillStyle = '#8a837c'; x.fillRect(i.x - 5, i.y - 6, 6, 4); }
            else if (i.k === 'icicle') { if (i.t < i.warn) { if (Math.floor(i.t * 10) % 2) { x.fillStyle = '#5fb0e0'; x.fillRect(i.x - 1, 2, 3, 10); } } else { x.fillStyle = '#bfe6fb'; x.fillRect(i.x - 3, i.y - 12, 6, 14); x.fillRect(i.x - 1, i.y + 2, 3, 5); x.fillStyle = '#ffffff'; x.fillRect(i.x - 2, i.y - 11, 2, 8); } }
            else if (i.k === 'bird') { const f = Math.floor(i.t * 8) % 2; x.fillStyle = '#4a4a5a'; x.fillRect(i.x - 6, i.y - 3, 12, 6); x.fillRect(i.x - 12, i.y - (f ? 7 : 1), 7, 3); x.fillRect(i.x + 5, i.y - (f ? 7 : 1), 7, 3); x.fillStyle = '#f6a04a'; x.fillRect(i.x + 6, i.y - 1, 3, 2); }
            else if (i.k === 'bomb') { x.fillStyle = '#2b2622'; x.fillRect(i.x - 8, i.y - 7, 16, 15); x.fillRect(i.x - 6, i.y - 9, 12, 19); x.fillStyle = '#8a837c'; x.fillRect(i.x - 1, i.y - 14, 3, 5); x.fillStyle = Math.floor(i.t * 12) % 2 ? '#ff5a3c' : '#ffd23f'; x.fillRect(i.x, i.y - 17, 3, 3); }
            else if (i.k === 'boulder') { x.fillStyle = '#5a534d'; x.fillRect(i.x - 16, i.y - 14, 32, 28); x.fillRect(i.x - 12, i.y - 18, 24, 36); x.fillStyle = '#7a726a'; x.fillRect(i.x - 10, i.y - 12, 10, 6); }
          });
          booms.forEach((b) => { x.fillStyle = 'rgba(255,140,60,' + (0.6 - b.t) + ')'; const r = 20 + b.t * 70; x.fillRect(b.x - r, 226 - r * 0.6, r * 2, r * 0.6); });
          if (img.complete && img.naturalWidth && !(hurt > 0 && Math.floor(hurt * 12) % 2)) x.drawImage(img, px0 - 22, 186, 44, 44);
          for (let k = 0; k < 3; k++) px(x, HEART, 8 + k * 18, 8, 2, k < lives ? '#e5484d' : '#d9cfc4');
          stat.textContent = Math.floor(el) + '초 버팀 · ' + sc + '점';
          if (!live) { cancelAnimationFrame(raf); setTimeout(() => done(sc), 500); return; }
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return { stop() { live = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); } };
      },
      // 순무 점프: 부딪히면 끝
      jump(body, stat, done) {
        const [c, x] = canvas(body), img = meImg();
        let y = 0, vy = 0, logs = [], dist = 0, sp = 170, next = 1.2, last = performance.now(), live = true, raf, sc = 0;
        const jump = () => { if (y <= 0.5) { vy = 520; snd('jump'); } };
        const key = (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); jump(); } };
        window.addEventListener('keydown', key); c.addEventListener('pointerdown', jump);
        const step = (n) => {
          if (!live) return; const dt = Math.min(0.04, (n - last) / 1000); last = n;
          sp += dt * 6; dist += sp * dt; next -= dt;
          vy -= 1500 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = Math.max(0, vy);
          if (next <= 0) { logs.push({ x: 380, w: 18 + Math.random() * 16, h: 16 + Math.random() * 18 }); next = 0.75 + Math.random() * 0.9 - Math.min(0.35, sp / 1500); }
          logs.forEach((l) => { l.x -= sp * dt; if (!l.p && l.x + l.w < 50) { l.p = 1; sc++; if (sc % 5 === 0) snd('ding'); } });
          logs = logs.filter((l) => l.x > -40);
          const hit = logs.some((l) => l.x < 66 && l.x + l.w > 34 && y < l.h - 2);
          x.clearRect(0, 0, 360, 240); x.fillStyle = '#dff1fb'; x.fillRect(0, 0, 360, 240); x.fillStyle = '#8fcf98'; x.fillRect(0, 210, 360, 30);
          x.fillStyle = '#b8eabc'; for (let i = 0; i < 8; i++) x.fillRect(((i * 60 - dist * 0.5) % 420 + 420) % 420 - 30, 210, 20, 3);
          logs.forEach((l) => { x.fillStyle = '#8b5a2b'; x.fillRect(l.x, 210 - l.h, l.w, l.h); x.fillStyle = '#c9a06a'; x.fillRect(l.x + 3, 210 - l.h + 3, l.w - 6, 4); });
          if (img.complete && img.naturalWidth) x.drawImage(img, 28, 168 - y, 44, 44);
          stat.textContent = sc + '개 넘음';
          if (hit) { live = false; snd('lose'); done(sc); return; }
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return { stop() { live = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); } };
      },
      // 눈사람 쌓기: 좌우로 움직이는 눈덩이를 눌러 떨어뜨려요. 어긋난 만큼 작아져요
      stack(body, stat, done) {
        const [c, x] = canvas(body);
        let tower = [{ x: 180, w: 110 }], cur = { x: 60, w: 110, d: 1 }, sp = 120, cam = 0, live = true, raf, last = performance.now(), drop = null, combo = 0, flash = null;
        const H = 18;
        const press = () => {
          if (!live || drop) return;
          const top = tower[tower.length - 1], l = Math.max(cur.x - cur.w / 2, top.x - top.w / 2), r = Math.min(cur.x + cur.w / 2, top.x + top.w / 2);
          if (r - l < 4) { live = false; drop = cur; snd('lose'); setTimeout(() => done(tower.length - 1), 700); return; }
          // 거의 딱 맞으면 PERFECT: 위치를 맞춰 주고 눈덩이가 조금 커져요
          let nx = (l + r) / 2, nw = r - l;
          if (Math.abs(cur.x - top.x) <= 4) { combo++; nx = top.x; nw = Math.min(140, top.w + 6 + Math.min(combo, 4) * 2); flash = { t: 0.8, c: combo }; snd('ding'); }
          else { combo = 0; snd('drop'); }
          tower.push({ x: nx, w: nw });
          cur = { x: Math.random() < 0.5 ? 20 : 340, w: nw, d: Math.random() < 0.5 ? 1 : -1 }; sp += 9;
        };
        const key = (e) => { if (e.code === 'Space') { e.preventDefault(); press(); } };
        window.addEventListener('keydown', key); c.addEventListener('pointerdown', press);
        const ball = (cx, y, w) => { x.fillStyle = '#ffffff'; x.fillRect(cx - w / 2, y, w, H); x.fillStyle = '#dfe9f2'; x.fillRect(cx - w / 2, y + H - 4, w, 4); x.fillStyle = '#c8d6e4'; x.fillRect(cx - w / 2, y, 2, H); x.fillRect(cx + w / 2 - 2, y, 2, H); };
        const step = (n) => {
          const dt = Math.min(0.04, (n - last) / 1000); last = n;
          if (live) { cur.x += cur.d * sp * dt; if (cur.x > 345) cur.d = -1; if (cur.x < 15) cur.d = 1; }
          const want = Math.max(0, (tower.length - 7) * H); cam += (want - cam) * Math.min(1, dt * 6);
          x.clearRect(0, 0, 360, 240); x.fillStyle = '#cfe6f5'; x.fillRect(0, 0, 360, 240);
          for (let i = 0; i < 26; i++) { x.fillStyle = '#ffffff'; x.fillRect((i * 53 + n / 30) % 360, (i * 37 + n / 18) % 240, 2, 2); }
          const base = 226 + cam;
          x.fillStyle = '#ffffff'; x.fillRect(0, base, 360, 30);
          tower.forEach((t, i) => ball(t.x, base - (i + 1) * H, t.w));
          const top = tower.length;
          if (tower.length > 1) { const t = tower[tower.length - 1], y = base - top * H; x.fillStyle = '#2b2622'; x.fillRect(t.x - 5, y + 5, 3, 3); x.fillRect(t.x + 3, y + 5, 3, 3); x.fillStyle = '#f6a04a'; x.fillRect(t.x - 1, y + 9, 6, 3); }
          if (drop) { drop.y = (drop.y || base - (top + 3) * H) + 300 * dt; ball(drop.x, drop.y, drop.w); }
          else if (live) ball(cur.x, base - (top + 3) * H, cur.w);
          if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; else { x.globalAlpha = Math.min(1, flash.t * 2); x.fillStyle = '#e8b923'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText('PERFECT' + (flash.c > 1 ? ' ×' + flash.c : '') + '  눈덩이 +', 180, 40 - (0.8 - flash.t) * 20); x.globalAlpha = 1; x.textAlign = 'left'; } }
          stat.textContent = (tower.length - 1) + '층';
          if (live || drop) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return { stop() { live = false; drop = null; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); } };
      },
      // 물고기 짝 맞추기: 8×8, 150초, 다 찾으면 남은 1초당 1점
      memory(body, stat, done) {
        // 8×8 = 32쌍. 겉모습이 같은 물고기는 한 번만 써요
        const seenLook = {}, uniq = S().FISH.map((f, i) => i).filter((i) => { const f = S().FISH[i], k = f[1] + f[2] + (f[4] || ''); if (seenLook[k]) return false; seenLook[k] = 1; return true; });
        const PAIRS = Math.min(32, uniq.length), SEC = 150;
        const pool = uniq.sort(() => Math.random() - 0.5).slice(0, PAIRS);
        const cards = pool.concat(pool).sort(() => Math.random() - 0.5);
        body.innerHTML = '<div class="mem m8">' + cards.map((f, k) => '<button type="button" class="mc" data-k="' + k + '"><span class="fr">' + S().fishSprite(f, 3) + '</span></button>').join('') + '</div>';
        let open = [], got = 0, t0 = Date.now(), live = true, lock = false;
        const left = () => Math.max(0, SEC - Math.floor((Date.now() - t0) / 1000));
        const finish = () => { if (!live) return; live = false; clearInterval(tm); done(got + (got === PAIRS ? left() : 0)); };
        const tm = setInterval(() => { stat.textContent = left() + '초 · ' + got + '/' + PAIRS + '쌍'; if (!left()) finish(); }, 250);
        body.querySelectorAll('.mc').forEach((b) => b.addEventListener('click', () => {
          if (!live || lock || b.classList.contains('on')) return;
          b.classList.add('on'); open.push(b); snd('flip');
          if (open.length === 2) {
            const [a, c] = open; open = [];
            if (cards[+a.dataset.k] === cards[+c.dataset.k]) { a.classList.add('ok'); c.classList.add('ok'); got++; snd('match'); if (got === PAIRS) finish(); }
            else { lock = true; setTimeout(() => snd('bad'), 200); setTimeout(() => { a.classList.remove('on'); c.classList.remove('on'); lock = false; }, 500); }
          }
        }));
        return { stop() { live = false; clearInterval(tm); } };
      }
    };

    function onTab(n) { if (n === 'play') renderSolo(); if (n === 'friends') renderWeek(); }
    setTimeout(sync, 3000); setInterval(sync, 60000);
    root.EB_WEEK = { add: addStudy };
    const weekClaimable = () => { const w = weekState(); return w.total >= w.goal && load('eb_wkgot', '') !== wk.w; };
    const soloLeft = () => { fresh(); return Math.max(0, soloCap() - solo.got); };
    return { onPresence, onTab, onGameGo, addStudy, renderSolo, renderWeek, inBreak, weekClaimable, soloLeft, showBoard };
  }
  root.EB_TOGETHER = { init };
})(window);
