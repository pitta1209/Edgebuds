// 1.24 경마 챔피언십 v2: 2명부터 · 각자 캐릭터를 골라 출전 · 10~1000하트 · 판돈은 출전자끼리 나눠요 (하트가 새로 생기지 않아요)
// 맵 12개 · 궁극기 · 라스트 스퍼트 · 날씨 · 장애물 · 보스. 숫자는 모두 champcfg.js 한 곳에 있어요.
// 결과는 호스트가 정한 씨앗값 하나로 모두의 화면에서 똑같이 계산돼요 (건 금액·캐릭터는 확률에 영향 없음)
(function (root) {
  const PICK_SEC = 30, MIN_BET = 10, MAX_BET = 1000;
  const LANE_COL = ['#e5484d', '#3b82f6', '#f6a04a', '#3f9a56', '#a855f7', '#ec4899'];


  function init(api) {
    const { esc, me, peers, sysLog } = api;
    const CF = root.EB_CHAMPCFG, X = root.EB_CHAMPSIM2, S = root.EB_SPRITES;
    // v1과 같은 모양으로 맞춘 얇은 연결
    const C = { MAPS: CF.MAPS, DT: CF.DT, DIST: CF.DIST, LANES: 6, A: CF.CHARS, create: X.create, runAll: X.runAll, payouts: X.payouts,
      info: (k) => { const c = X.charOf(k); return { T: c.T, sp: c.spurt, U: c.ult, ab: [c.ult ? c.ult.n : '', c.ult ? c.ult.d : ''] }; } };
    // 숨겨진 캐릭터: 해금 전엔 고를 수도 없고, NPC로도 나오지 않아요. 다른 친구가 출전시키면 실루엣과 ???로만 보여요
    const baseLocked = (k) => !!(S.ANIMALS[k] && S.ANIMALS[k].locked);
    const hiddenToMe = (k) => !!(api.isLocked && api.isLocked(k));
    const pickable = () => Object.keys(CF.CHARS).filter((k) => S.ANIMALS[k] && !hiddenToMe(k));
    const npcPool = () => Object.keys(CF.CHARS).filter((k) => S.ANIMALS[k] && !baseLocked(k) && !(api.isLocked && api.isLocked(k)));
    const FX = () => ldb('eb_champfx', { skip: false, reduce: false });
    const HIST = () => ldb('eb_champhist', {});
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
    const label = (k) => (hiddenToMe(k) ? '???' : S.ANIMALS[k] ? S.ANIMALS[k].label : k);
    const avatarOf = (k) => (hiddenToMe(k) ? '<span class="chmyst">?</span>' : api.avatar(k));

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
      const maps = Object.keys(CF.MAPS), map = maps[Math.floor(Math.random() * maps.length)];
      const names = {}; ids.forEach((id) => { names[id] = nameOf(id); });
      const ev = { t: 'champ', a: 'start', cid: Math.random().toString(36).slice(2, 10), host: me.id, ids, names, map, until: Date.now() + PICK_SEC * 1000 };
      api.emit(ev); onEvent(Object.assign({ from: me.id }, ev));
    }

    // ---------- 창 ----------
    function open(ev) {
      G = { cid: ev.cid, host: ev.host, ids: ev.ids.slice(), names: ev.names || {}, map: C.MAPS[ev.map] ? ev.map : 'sakura', until: Math.min(Date.now() + PICK_SEC * 1000 + 2000, +ev.until || 0) || Date.now() + PICK_SEC * 1000,
        picks: {}, sel: null, bet: 100, mine: null, phase: 'pick', timers: [], raf: 0, boss: ev.host === me.id ? ldb('eb_champboss', true) !== false : true };
      const ov = document.createElement('div'); ov.className = 'casino champ'; G.ov = ov;
      ov.innerHTML = '<div class="cpanel wide chp"><header><b>🏆 경마 챔피언십</b><span class="cbal"></span><button type="button" class="icon-btn" data-mute aria-label="음악 켜고 끄기"></button><button type="button" class="icon-btn" data-x aria-label="나가기">✕</button></header><div class="chbody"></div></div>';
      document.body.appendChild(ov); api.dragging(true);
      G.body = ov.querySelector('.chbody');
      ov.querySelector('[data-x]').addEventListener('click', leave);
      ov.querySelector('[data-mute]').addEventListener('click', musicToggle); drawMute();
      G.tick = setInterval(tick, 250);
      drawPick();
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
        const R = C.runAll(G.seed, G.map, G.entries.map((e) => ({ animal: e.animal })), { boss: G.boss }); settle(R.order, true);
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

    // ---------- 고르기 (배팅 화면) ----------
    function mapCard() {
      const M = CF.MAPS[G.map], HZ = CF.HAZARD[G.map], BO = CF.BOSS[G.map];
      return '<div class="chmap2"><canvas class="chprev" width="480" height="270" aria-label="' + esc(M.n) + ' 미리보기"></canvas>' +
        '<div class="chmapi"><b class="big">' + M.n + '</b><span class="sub">' + esc(M.d) + '</span>' +
        '<ul class="chev"><li>' + M.debuff.ic + ' <b>' + esc(M.debuff.n) + '</b> 날씨 · 누군가에게 떨어져요</li><li>' + M.buff.ic + ' <b>' + esc(M.buff.n) + '</b> 가끔 행운</li>' +
        '<li>' + HZ.ic + ' <b>' + esc(HZ.n) + '</b> 장애물 · 3번</li><li class="' + (G.boss ? '' : 'off') + '">' + BO.ic + ' <b>' + esc(BO.n) + '</b> 보스 · ' + (G.boss ? '한 번' : '이번 판은 꺼짐') + '</li></ul>' +
        (isH() ? '<label class="chbossopt"><input type="checkbox" data-boss' + (G.boss ? ' checked' : '') + '> 보스 등장 (방장 설정)</label>' : '') +
        '<span class="sub">누가 맞을지는 경주가 시작돼야 정해져요</span></div><span class="chtime">' + PICK_SEC + '초</span></div>';
    }
    function drawPreview() {
      const cv = G.body.querySelector('.chprev'); if (!cv || !root.EB_CHAMPVIEW) return;
      try { const ents = [{ id: '', name: '', animal: 'tofu' }]; const sim = X.create(1, G.map, ents); const v = new root.EB_CHAMPVIEW.View(cv, { reduce: true, skip: true }); v.setRace(sim, ents, ''); v.count = null; v.hideHud = true; v.draw(0.016); } catch (e) { /* 미리보기는 없어도 괜찮아요 */ }
    }
    function drawPick() {
      const B = G.body, taken = {};
      Object.entries(G.picks).forEach(([id, p]) => { taken[p.animal] = id; });
      const sel = G.sel && C.info(G.sel), maxB = Math.min(MAX_BET, Math.max(MIN_BET, api.hearts() + (G.mine ? G.mine.bet : 0)));
      if (G.bet > maxB) G.bet = maxB;
      const bar = (n) => '<i class="sb"><b style="width:' + Math.round(n * 10) + '%"></b></i>';
      const pot = Object.values(G.picks).reduce((s, p) => s + p.bet, 0) + (G.mine ? 0 : G.bet), nPl = Math.max(2, Object.keys(G.picks).length + (G.mine ? 0 : 1)), share = nPl >= 3 ? CF.PAYOUT.more[0] : 1;
      const win = Math.floor(pot * share), left = api.hearts() - (G.mine ? 0 : G.bet);
      const hist = sel ? (HIST()[G.sel] || []).slice(-5) : [], ref = sel && CF.REF_WIN[G.sel];
      const fx = FX();
      B.innerHTML = mapCard() +
        '<div class="chpick">' +
          '<div class="chgrid" role="listbox" aria-label="출전 캐릭터">' + pickable().map((k) => {
            const tk = taken[k], mine = tk === me.id;
            return '<button type="button" class="chc' + (G.sel === k ? ' on' : '') + (tk ? ' tk' : '') + (mine ? ' mine' : '') + '" data-k="' + k + '"' + (tk && !mine ? ' disabled' : '') + ' title="' + esc(label(k)) + '">' + api.avatar(k) + '<span>' + esc(label(k)) + '</span><small>' + X.charOf(k).T.n + '</small>' + (tk ? '<em>' + esc(nameOf(tk)) + '</em>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="chside">' + (sel ? '<div class="chinfo"><div class="chhead">' + api.avatar(G.sel) + '<div><b>' + esc(label(G.sel)) + '</b><span class="tag">' + sel.T.n + '</span><span class="sub">' + sel.T.d + '</span></div></div>' +
              '<dl class="chst"><dt>최고 속도</dt><dd>' + bar(sel.T.spd) + '</dd><dt>출발</dt><dd>' + bar(sel.T.acc) + '</dd><dt>체력</dt><dd>' + bar(sel.T.sta) + '</dd><dt>스퍼트</dt><dd>' + bar(sel.T.kick) + '</dd><dt>운</dt><dd>' + bar(sel.T.luck) + '</dd></dl>' +
              '<p class="chult"><b>궁극기 ' + esc(sel.ab[0]) + '</b><span>' + esc(sel.ab[1]) + '</span><span class="sub">한 판에 ' + Math.round(CF.ULT_CHANCE * 100) + '% 확률로 써요 · 뒤처져 있을수록 세져요</span></p>' +
              '<p class="chsp"><b>스퍼트</b> 남은 ' + sel.sp.at + 'm부터 · ' + esc(sel.sp.n || '보통') + '</p>' +
              '<p class="chrec"><b>최근 성적</b> ' + (hist.length ? hist.map((p) => '<i class="' + (p === 1 ? 'g' : '') + '">' + p + '등</i>').join('') : '<span class="sub">아직 없어요</span>') + '</p>' +
              (ref ? '<p class="chodds"><b>참고 배당</b> 약 ' + (100 / ref).toFixed(1) + '배 <span class="sub">(6명 경기 승률 ' + ref.toFixed(1) + '% · 실제 지급은 판돈 나누기)</span></p>' : '') + '</div>'
            : '<div class="chinfo empty">왼쪽에서 달릴 캐릭터를 골라요<br><span class="sub">유형·궁극기·스퍼트가 달라요. 결과는 출발 순간 정해지는 씨앗값으로만 결정돼요</span></div>') +
            '<div class="chbet"><label>걸 하트 <b class="bv">' + G.bet + '</b></label><input type="range" min="' + MIN_BET + '" max="' + maxB + '" step="10" value="' + G.bet + '"' + (G.mine ? ' disabled' : '') + ' aria-label="걸 하트">' +
              '<div class="qb">' + [10, 100, 500, 1000].map((v) => '<button type="button" class="btn sm" data-q="' + v + '"' + (G.mine || v > maxB ? ' disabled' : '') + '>' + v + '</button>').join('') + '</div>' +
              '<dl class="chsum"><dt>건 하트</dt><dd>' + (G.mine ? G.mine.bet : G.bet) + '</dd><dt>1등 하면 (지금 판돈 기준)</dt><dd>+' + win + '</dd><dt>건 뒤 남는 하트</dt><dd>' + left + '</dd></dl></div>' +
            '<button type="button" class="btn primary chgo"' + (G.mine || !G.sel ? ' disabled' : '') + '>' + (G.mine ? '✅ 출전 확정! 다른 친구를 기다려요' : '🏇 ' + (G.sel ? esc(label(G.sel)) + '(으)로 ' : '') + G.bet + '하트 걸고 출전') + '</button>' +
            '<p class="sub pot">판돈 ' + Object.values(G.picks).reduce((s, p) => s + p.bet, 0) + '하트 · ' + (G.ids.length >= 3 ? '1등 70% · 2등 30%' : '1등이 전부') + ' (출전자 중 순위)</p>' +
            '<div class="chopt"><label><input type="checkbox" data-o="skip"' + (fx.skip ? ' checked' : '') + '> 연출 건너뛰기</label><label><input type="checkbox" data-o="reduce"' + (fx.reduce ? ' checked' : '') + '> 움직임 줄이기</label></div>' +
            '<div class="chseat">' + G.ids.map((id) => '<span class="' + (G.picks[id] ? 'ok' : '') + '">' + (G.picks[id] ? avatarOf(G.picks[id].animal) : '⏳') + esc(nameOf(id)) + (G.picks[id] ? ' · ' + G.picks[id].bet : '') + '</span>').join('') + '</div>' +
          '</div></div>';
      B.querySelectorAll('.chc').forEach((b) => b.addEventListener('click', () => { if (G.mine) return; G.sel = b.dataset.k; drawPick(); }));
      const rg = B.querySelector('input[type=range]');
      rg.addEventListener('input', () => { G.bet = +rg.value; B.querySelector('.bv').textContent = G.bet; const go = B.querySelector('.chgo'); if (go && !G.mine) go.textContent = '🏇 ' + (G.sel ? label(G.sel) + '(으)로 ' : '') + G.bet + '하트 걸고 출전'; });
      rg.addEventListener('change', drawPick);
      B.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { G.bet = +b.dataset.q; drawPick(); }));
      B.querySelectorAll('[data-o]').forEach((c) => c.addEventListener('change', () => { const f = FX(); f[c.dataset.o] = c.checked; localStorage.setItem('eb_champfx', JSON.stringify(f)); }));
      B.querySelector('.chgo').addEventListener('click', confirmPick);
      const bb = B.querySelector('[data-boss]'); if (bb) bb.addEventListener('change', () => { localStorage.setItem('eb_champboss', JSON.stringify(bb.checked)); send({ a: 'opt', boss: bb.checked }); });
      drawPreview();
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
      const pool = npcPool().filter((k) => !taken.has(k));
      const ent = pl.map((id) => ({ id, name: nameOf(id), animal: G.picks[id].animal }));
      while (ent.length < C.LANES && pool.length) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; ent.push({ id: '', name: S.ANIMALS[k].label, animal: k }); }
      ent.sort(() => Math.random() - 0.5);
      const bets = {}; pl.forEach((id) => { bets[id] = G.picks[id].bet; });
      send({ a: 'go', seed: (Math.random() * 4294967295) >>> 0, entries: ent, bets, boss: G.boss });
    }

    // ---------- 경주 ----------
    function startRace(ev) {
      G.phase = 'race'; G.seed = (+ev.seed) >>> 0;
      G.entries = (ev.entries || []).slice(0, C.LANES).map((e) => ({ id: typeof e.id === 'string' ? e.id : '', name: String(e.name || '').slice(0, 12), animal: C.A[e.animal] ? e.animal : 'tofu' }));
      G.bets = {}; Object.entries(ev.bets || {}).forEach(([id, b]) => { G.bets[id] = Math.max(MIN_BET, Math.min(MAX_BET, +b || 0)); });
      if (G.mine && !G.entries.some((e) => e.id === me.id)) { api.addHearts(G.mine.bet, '챔피언십 환불'); api.toast('출전표에 못 들어가서 건 하트를 돌려받았어요', 2400); G.mine = null; }
      // 화면용 출전표: 내가 해금 못 한 캐릭터는 ???와 실루엣
      const show = G.entries.map((e) => ({ id: e.id, animal: e.animal, mystery: hiddenToMe(e.animal), name: e.id ? nameOf(e.id) : hiddenToMe(e.animal) ? '???' : e.name }));
      G.boss = ev.boss !== false; G.sim = X.create(G.seed, G.map, G.entries.map((e) => ({ animal: e.animal })), { boss: G.boss });
      G.body.innerHTML = '<div class="chrace"><canvas class="chcv" width="960" height="540"></canvas><button type="button" class="btn sm chskip" hidden>결과 바로 보기</button></div>' +
        '<div class="chlegend">' + G.entries.map((e, i) => '<span class="' + (e.id === me.id ? 'mine' : '') + '"><i style="background:' + LANE_COL[i] + '">' + (i + 1) + '</i>' + avatarOf(e.animal) + '<b>' + esc(show[i].name) + '</b>' + (e.id ? '<em>' + G.bets[e.id] + '♥</em>' : '<em class="npc">NPC</em>') + '<small>' + esc(hiddenToMe(e.animal) ? '???' : C.info(e.animal).ab[0]) + '</small></span>').join('') + '</div>';
      G.cv = G.body.querySelector('.chcv');
      // 1.24: 캔버스는 960×540 고정 (게임 픽셀 정확히 2배). 화면에 맞게 부드럽게 줄여서 보여줘요
      const fx = FX(); G.fx = fx;
      G.view = new root.EB_CHAMPVIEW.View(G.cv, { reduce: fx.reduce, skip: fx.skip }); G.view.setRace(G.sim, show, me.id);
      G.pre = 3; G.acc = 0; G.after = 0; G.last = performance.now();
      const sk = G.body.querySelector('.chskip'); if (fx.skip) { sk.hidden = false; sk.addEventListener('click', () => { if (!G || G.phase !== 'race') return; while (!G.sim.done) G.sim.step(); G.view.evN = G.sim.ev.length; G.view.parts = []; sk.hidden = true; }); }
      G.raf = requestAnimationFrame(frame);
      M.one = au('race-fanfare.ogg', 0.55);
    }
    function frame(now) {
      if (!G || G.phase !== 'race') return;
      const sim = G.sim, v = G.view, dt = Math.min(0.1, (now - G.last) / 1000); G.last = now;
      if (G.pre > 0) { G.pre -= dt; v.count = G.pre; v.draw(dt); if (G.pre <= 0 && !G.musicOn) { G.musicOn = true; M.loop = au('race-loop.ogg', 0.5, true); } G.raf = requestAnimationFrame(frame); return; }
      v.count = null;
      if (sim.spurtSaid && !G.spurtOn) { G.spurtOn = true; M.spurt = au('race-spurt.ogg', 0.45, true); if (M.spurt && M.loop) { try { M.spurt.currentTime = M.loop.currentTime; } catch (e) { /* 무시 */ } } }
      // 사진 판정: 접전이면 결승 직전만 슬로모션 (움직임 줄이기면 생략)
      const o = sim.run.slice().sort((a, b) => b.x - a.x);
      v.slow = (!G.fx.reduce && v.photoNeed && !sim.done && o[0].x > CF.DIST - 18) ? 0.3 : 1;
      if (!sim.done) { G.acc += dt * v.slow; while (G.acc >= C.DT && !sim.done) { sim.step(); G.acc -= C.DT; } if (sim.done && v.photoNeed) { v.flash = 0.5; v.capQ.unshift('📸 사진 판정! … ' + v.nm(sim.order[0]) + ' 코 끝 차이로 우승!'); } }
      else { G.after += dt; if (G.after > 2.5) v.resK = Math.min(1, (G.after - 2.5) / 0.8); }
      v.draw(dt);
      if (sim.done && !G.endAt) { G.endAt = now; settle(sim.order, false); fadeOut(M.loop, 900); fadeOut(M.spurt, 900); M.loop = M.spurt = null; M.one = au('race-win.ogg', 0.55); }
      if (G.endAt && G.after > 5 && !G.shown) { G.shown = true; showResult(sim.order); }
      G.raf = requestAnimationFrame(frame);
    }

    // ---------- 정산 ----------
    function settle(order, quiet) {
      if (!G || G.settled) return; G.settled = true;
      const P = C.payouts(order, G.entries, G.bets); G.pay = P;
      const mine = P.out[me.id];
      if (mine > 0) api.addHearts(mine, '경마 챔피언십');
      if (!quiet && !musicOK() && api.sfx) api.sfx(mine > 0 ? (mine >= 500 ? 'jackpot' : 'win') : G.bets[me.id] ? 'lose' : 'win');
      // 최근 성적 (캐릭터별 최근 10판)
      try { const h = HIST(); order.forEach((i, k) => { const a = G.entries[i].animal; (h[a] = h[a] || []).push(k + 1); h[a] = h[a].slice(-10); }); localStorage.setItem('eb_champhist', JSON.stringify(h)); } catch (e) { /* 무시 */ }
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
        '<ol>' + order.map((i, k) => { const e = G.entries[i], o = e.id ? (P.out[e.id] || 0) - (G.bets[e.id] || 0) : null; return '<li class="' + (e.id === me.id ? 'mine' : '') + (k === 0 ? ' gold' : '') + '"><span class="pl">' + (k === 0 ? '🥇' : k === 1 ? '🥈' : k === 2 ? '🥉' : (k + 1) + '등') + '</span>' + avatarOf(e.animal) + '<b>' + esc(e.id ? nameOf(e.id) : label(e.animal)) + '</b><span class="sub">' + esc(label(e.animal)) + '</span>' + (o != null ? '<em class="' + (o > 0 ? 'up' : o < 0 ? 'dn' : '') + '">' + (o > 0 ? '+' : '') + o + '♥</em>' : '<em class="npc">NPC</em>') + '</li>'; }).join('') + '</ol>' +
        '<p class="sub">판돈 ' + P.pot + '하트 · ' + (Object.keys(P.out).length >= 3 ? '출전자 1등 70% · 2등 30%' : '출전자 중 1등이 전부') + ' · 지금 하트 ' + api.hearts() + '</p>' +
        '<div class="row"><button type="button" class="btn" data-x>닫기</button><button type="button" class="btn" data-again>대기실로</button></div></div>';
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
      if (ev.a === 'opt' && from === G.host && G.phase === 'pick') { G.boss = ev.boss !== false; drawPick(); return; }
      if (ev.a === 'cancel' && from === G.host) { close(ev.why || '챔피언십이 취소됐어요'); return; }
      if (ev.a === 'go' && from === G.host && G.phase === 'pick') { startRace(ev); return; }
    }

    return { host, onEvent, busy: () => !!G };
  }
  root.EB_CHAMP = { init };
})(window);
