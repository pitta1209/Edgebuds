// 경마 챔피언십 시뮬레이터 v2 (1단계 기준작)
// 씨앗값 + 출전표가 같으면 누구 화면에서나 똑같아요. 더하기·곱하기·비교만 써요.
// 변수 셋: 궁극기(단계: 컷인 → 준비 → 가속 → 마무리) · 스퍼트(캐릭터마다 시작 지점·세기) · 맵 날씨 이벤트(경고 0.5초 → 한 명에게)
(function (root) {
  const C = root.EB_CHAMPCFG;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  // 궁극기 공평하게: 준비 동작에서 잃는 거리까지 계산해서, 버는 거리가 모두 ULT_GAIN 이 되게 세기를 맞춰요
  const norm = {};
  function fair(U) {
    if (!U || norm[U.id]) return norm[U && U.id] || U;
    const V = C.BASE_V, loss = (1 - (U.prepMult == null ? 1 : U.prepMult)) * (U.prep || 0) * V + (U.endMult ? (1 - U.endMult) * (U.end || 0) * V : 0);
    const o = Object.assign({}, U);
    const G = C.ULT_GAIN * (U.gainK || 1);
    const TX = C.ULT_TAX || 0;   // 1.24: 급가속으로 더 앞서고(TX m), 끝난 뒤 숨 고르며 그만큼 돌려줘요 → 눈에 띄는 추월, 순이득은 그대로
    if (U.kind === 'acc' || U.kind === 'shield') o.mult = 1 + (G + TX + loss) / (V * U.go * (C.ULT_GO_K || 1));
    if (U.kind === 'warp' && typeof U.warp === 'number') o.warp = G + TX + loss - (U.mult - 1) * V * U.go * (C.ULT_GO_K || 1);
    if (U.kind === 'block') o.mult = 1 + (G * 0.6 + TX + loss) / (V * U.go * (C.ULT_GO_K || 1));   // 방해 + 가속을 같이
    if (U.kind === 'warp' && U.warp === 'pass') o.mult = 1 + (G * 0.6 + TX + loss) / (V * U.go * (C.ULT_GO_K || 1));
    return (norm[U.id] = o);
  }
  const charOf = (k) => { const c = C.CHARS[k] || C.DEFAULT_CHAR; return { type: c.type, T: C.TYPES[c.type], spurt: c.spurt || C.SPURT_DEFAULT, ult: fair(c.ult) || null }; };

  function create(seed, map, entries, opt) {
    const R = rng(seed), MP = C.MAPS[map] || C.MAPS.sakura, N = entries.length;
    const ev = [];   // 화면·중계용 사건 기록 { t, k, i, ... }
    const S = { t: 0, map, seed0: seed, run: [], order: [], done: false, ev, lineUsed: {}, leader: -1, spurtSaid: false };
    S.run = entries.map((e, i) => {
      const ch = charOf(e.animal);
      return { i, animal: e.animal, ch, x: 0, v: 0, E: 100, fin: 0, rank: i + 1,
        st: null, stT: 0, stMax: 0,             // 상태이상 (우선순위 규칙 적용)
        mis: null, misT: 0,                     // 자잘한 사고
        ult: ch.ult && R() < C.ULT_CHANCE ? { ph: ch.ult.kind === 'shield' ? 'armed' : 'wait', t: 0, win: C.ULT_WINDOW[0] + R() * (C.ULT_WINDOW[1] - C.ULT_WINDOW[0]) } : null,
        spV: 1 - C.SPURT_VAR + R() * C.SPURT_VAR * 2, boostK: 1,
        spurt: false, tired: false, noise: 1, noiseT: 0, tail: 0, tailT: 0 };
    });
    // 날씨 일정: 경고 → 0.5초 뒤 발생 (대상은 그때 아직 달리는 말 중에서 정해요)
    const wx = []; { let t = C.WEATHER.first[0] + R() * (C.WEATHER.first[1] - C.WEATHER.first[0]); while (t < 150) { wx.push({ t, pick: R(), buff: R() < C.WEATHER.buff, state: 0, i: -1 }); t += C.WEATHER.every[0] + R() * (C.WEATHER.every[1] - C.WEATHER.every[0]); } }
    S.wx = wx; S.opt = opt || {};
    // 1.24 막판 각성: 한 판에 많아야 한 명. 출발 순간 씨앗값으로만 정해져요 (판돈·캐릭터 무관)
    { const RF = rng((Math.imul(seed, 2654435761) ^ 0x165667b1) >>> 0); if (C.FINALE && RF() < C.FINALE.chance) S.run[Math.floor(RF() * S.run.length)].finale = 1; }
    // 맵 장애물 (별도 난수)
    { const HC = C.HAZARD && C.HAZARD[map], RH = rng((seed ^ 0x27d4eb2d) >>> 0); S.haz = []; if (HC) C.HAZARD.at.forEach(([a, b2]) => S.haz.push({ c: HC, t: a + RH() * (b2 - a), p: [RH(), RH()], state: 0, ids: [] })); }
    // 맵 보스 (별도 난수 → 다른 결과에 영향 없음)
    { const BC = C.BOSS && C.BOSS[map], RB = rng((seed ^ 0x5bd1e995) >>> 0); if (BC && !(opt && opt.boss === false)) S.boss = { c: BC, t: C.BOSS.at[0] + RB() * (C.BOSS.at[1] - C.BOSS.at[0]), p1: RB(), p2: RB(), state: 0, ids: [] }; }
    const pri = (k) => { const n = C.PRIORITY.indexOf(k); return n < 0 ? 99 : n; };
    function setStatus(r, k, t, ic) { if (shieldEat(r)) return; if (!r.st || pri(k) <= pri(r.st)) { r.st = k; r.stT = t; r.stMax = t; r.stIc = ic || ''; } }
    // 방어형 궁극기(곰 죽은 척): 나쁜 일을 한 번 대신 받고 벌떡 일어나 달려요
    // 보스 장면(경고 ~ 퇴장) 동안은 궁극기가 새로 시작되지 않아요 — 끝나면 바로 이어서
    function bossBusy(r) { const B = S.boss; return !!B && B.state >= 1 && S.t < B.t + (B.c.warn || C.BOSS.warn) + (B.c.after || 1.6) + (r ? r.i * 0.7 : 0); }   // 끝나고는 한 명씩 차례로
    function shieldEat(r) { const u = r.ult; if (!u || u.ph !== 'armed') return false; u.ph = 'cut'; u.t = C.ULT_CUTIN; ev.push({ t: S.t, k: 'ult', i: r.i, n: r.ch.ult.n }); return true; }
    const halted = (r) => r.st === 'stun' || r.st === 'trip' || r.mis === 'trip';

    // 궁극기 발동 순간 효과: 순간 이동 · 방해
    function goEffect(r, U) {
      // 대역전: 그 순간 순위가 낮을수록 세져요
      r.boostK = 1 + C.ULT_COMEBACK * (N > 1 ? (r.rank - 1) / (N - 1) : 0); ev.push({ t: S.t, k: 'ultpow', i: r.i, p: r.boostK });
      if (U.kind === 'warp') {
        let d = U.warp;
        if (d === 'pass') { let gap = 1e9; S.run.forEach((q) => { if (q !== r && !q.fin) { const g2 = q.x - r.x; if (g2 > 0 && g2 < gap) gap = g2; } }); d = gap < 40 ? gap + 3 : 14; }
        d = typeof U.warp === 'number' ? d * r.boostK : d; const x0 = r.x; r.x = Math.min(C.DIST - 1, r.x + d); ev.push({ t: S.t, k: 'warp', i: r.i, d, x0 });
      }
      if (U.kind === 'block') {
        const cand = S.run.filter((q) => q !== r && !q.fin && (U.target === 'behind' ? r.x - q.x > 0 && r.x - q.x <= U.range : q.x - r.x > 0 && q.x - r.x <= U.range)).sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x));
        const hit = U.target === 'ahead2' ? cand.slice(0, 2) : cand;
        hit.forEach((q) => { setStatus(q, U.eff, U.effT, U.id === 'quack' ? '📢' : U.id === 'ink' ? '🖤' : '💫'); ev.push({ t: S.t, k: 'hit', i: q.i, by: r.i }); });
      }
    }
    function step() {
      if (S.done) return;
      const DT = C.DT; S.t += DT;
      // 순위
      const ord = S.run.slice().sort((a, b) => (b.fin ? 1e9 - b.fin : b.x) - (a.fin ? 1e9 - a.fin : a.x));
      ord.forEach((r, k) => { if (!r.fin && r.rank !== k + 1 && k + 1 < r.rank && S.t > 3) { const b = ord[k + 1]; ev.push({ t: S.t, k: 'pass', i: r.i, j: b ? b.i : -1 }); } r.rank = k + 1; });
      if (ord[0].i !== S.leader && S.t > 3 && !ord[0].fin) ev.push({ t: S.t, k: 'lead', i: ord[0].i });
      S.leader = ord[0].i;
      if (!S.spurtSaid && ord[0].x > C.DIST - C.SPURT_DEFAULT.at) { S.spurtSaid = true; ev.push({ t: S.t, k: 'spurtall' }); }
      // 장애물
      S.haz.forEach((Hz) => { const live = ord.filter((q) => !q.fin); if (!live.length) return;
        if (Hz.state === 0 && S.t >= Hz.t) { const L = live.length, a = Math.floor(Hz.p[0] * L); const ids = [live[a]]; if (Hz.c.cnt > 1 && L > 1) ids.push(live[(a + 1 + Math.floor(Hz.p[1] * (L - 1))) % L]); Hz.ids = ids.map((q) => q.i); Hz.state = 1; ev.push({ t: S.t, k: 'hwarn', ids: Hz.ids }); }
        else if (Hz.state === 1 && S.t >= Hz.t + C.HAZARD.warn) { Hz.state = 2; Hz.ids.forEach((i) => { const r = S.run[i]; if (r.fin) return; if (Hz.c.eff === 'tail') { r.tail = Hz.c.mult; r.tailT = Hz.c.t; } else setStatus(r, Hz.c.eff, Hz.c.t, Hz.c.ic); }); ev.push({ t: S.t, k: 'haz', ids: Hz.ids, dur: Hz.c.t }); } });
      // 보스
      if (S.boss) { const B = S.boss, live = ord.filter((q) => !q.fin);
        if (B.state === 0 && S.t >= B.t && live.length) {
          let ids; const L = live.length, tg = B.c.tgt;
          if (tg === 'lead') ids = [live[0]]; else if (tg === 'top2') ids = live.slice(0, 2); else if (tg === 'front3') ids = live.slice(0, 3);
          else if (tg === 'mid') ids = live.slice(1, 4).length ? live.slice(1, 4) : [live[0]]; else if (tg === 'last2') ids = live.slice(-2); else if (tg === 'all') ids = live;
          else { const a = Math.floor(B.p1 * L); ids = [live[a]]; if (tg === 'rand2' && L > 1) ids.push(live[(a + 1 + Math.floor(B.p2 * (L - 1))) % L]); }
          B.ids = ids.map((q) => q.i); B.state = 1; ev.push({ t: S.t, k: 'bwarn', ids: B.ids });
        } else if (B.state === 1 && S.t >= B.t + (B.c.warn || C.BOSS.warn)) {
          B.state = 2; B.ids.forEach((i) => { const r = S.run[i]; if (r.fin) return; if (B.c.eff === 'tail') { r.tail = B.c.mult; r.tailT = B.c.t; } else setStatus(r, B.c.eff, B.c.t, B.c.ic); });
          ev.push({ t: S.t, k: 'boss', ids: B.ids, dur: B.c.t });
        } }
      // 날씨
      wx.forEach((w) => {
        if (w.state === 0 && S.t >= w.t) {
          const live = S.run.filter((q) => !q.fin); if (!live.length) { w.state = 3; return; }
          w.i = live[Math.floor(w.pick * live.length)].i; w.state = 1; ev.push({ t: S.t, k: 'warn', i: w.i, buff: w.buff });
        } else if (w.state === 1 && S.t >= w.t + C.WEATHER.warn) {
          w.state = 2; const r = S.run[w.i]; if (r.fin) return;
          const E = w.buff ? MP.buff : MP.debuff;
          if (w.buff) { r.tail = E.mult; r.tailT = E.t; } else setStatus(r, E.k, E.t, E.ic);
          ev.push({ t: S.t, k: w.buff ? 'buff' : 'wx', i: w.i, ic: E.ic, n: E.n, dur: E.t });
        }
      });
      S.run.forEach((r) => {
        if (r.fin) return;
        const T = r.ch.T, left = C.DIST - r.x, K = C.STAT;
        r.noiseT -= DT; if (r.noiseT <= 0) { r.noiseT = C.NOISE.every; r.noise = 1 - C.NOISE.amp / 2 + R() * C.NOISE.amp; }
        const adj = (MP.spdAdj && MP.spdAdj[r.ch.type]) || 0;   // 보스 때문에 생긴 유형 차이를 맵별로 보정
        let v = C.BASE_V * (1 + (T.spd + adj - 6) * K.spd) * r.noise;
        if (r.x < K.accDist) v *= 0.68 + 0.032 * T.acc + (r.x / K.accDist) * (0.32 - 0.032 * T.acc);
        let drain = K.drain * (1 - (T.sta - 5) * K.staK);
        // 스퍼트 (캐릭터마다 시작 지점과 세기가 달라요)
        if (left < r.ch.spurt.at) { if (!r.spurt) { r.spurt = true; ev.push({ t: S.t, k: 'spurt', i: r.i }); } v *= (1 + T.kick * K.kickK) * r.ch.spurt.mult * r.spV; drain *= C.SPURT_DEFAULT.drain; }
        r.E -= drain * Math.max(0, r.v) * DT;
        if (r.E < 0) { v *= K.tired; if (!r.tired) { r.tired = true; ev.push({ t: S.t, k: 'tired', i: r.i }); } }
        // 궁극기
        const U = r.ch.ult, u = r.ult;
        if (U && u) {
          if (u.ph === 'armed') { if (!bossBusy(r) && U.when && left <= U.when.left) { u.ph = 'cut'; u.t = C.ULT_CUTIN; ev.push({ t: S.t, k: 'ult', i: r.i, n: U.n }); } }   // 끝까지 안 맞으면 막판에 '벌떡'
          else if (u.ph === 'wait') {
            const w = U.when; if (!bossBusy(r) && left <= Math.min(C.DIST - 60, w.left * u.win) && (!w.minRank || r.rank >= w.minRank)) { u.ph = 'cut'; u.t = C.ULT_CUTIN; ev.push({ t: S.t, k: 'ult', i: r.i, n: U.n }); }
            else if (left < 120) u.ph = 'off';   // 끝까지 조건이 안 맞으면 안 써요
          } else if (!halted(r)) {   // 멈춰 있는 동안엔 궁극기 시간이 흐르지 않아요 (풀린 뒤 이어서)
            u.t -= DT;
            if (u.ph === 'cut' && u.t <= 0) { u.ph = 'prep'; u.t = U.prep; }
            else if (u.ph === 'prep') { v *= U.prepMult; if (u.t <= 0) { u.ph = 'go'; u.t = U.go * (C.ULT_GO_K || 1); ev.push({ t: S.t, k: 'ultgo', i: r.i }); goEffect(r, U); } }
            else if (u.ph === 'go') { v *= 1 + (U.mult - 1) * r.boostK; if (u.t <= 0) { u.ph = 'end'; u.t = U.end || 0; u.tax = C.ULT_TAX || 0; } }
            else if (u.ph === 'end') { if (U.endMult && u.t > 0) v *= U.endMult; if (u.tax > 0) { const R = C.ULT_TAX_R || 0.3; v *= 1 - R; u.tax -= C.BASE_V * R * DT; r.puff = 1; } else r.puff = 0; if (u.t <= 0 && !(u.tax > 0)) { u.ph = 'done'; ev.push({ t: S.t, k: 'ultend', i: r.i }); } }
          }
        }
        // 막판 각성: 남은 거리가 at 이하가 되면 t초 동안 크게 빨라져요 (멈춤 상태이상은 그대로 받아요)
        if (r.finale === 1 && left <= C.FINALE.at) { r.finale = 2; r.finT = C.FINALE.t; ev.push({ t: S.t, k: 'finale', i: r.i }); }
        if (r.finT > 0) { r.finT -= DT; v *= C.FINALE.mult; }
        // 슬립스트림: 바로 앞에 붙으면 조금 빨라요
        { let gap = 1e9; S.run.forEach((q) => { if (q !== r && !q.fin) { const d = q.x - r.x; if (d > 0 && d < gap) gap = d; } }); if (gap >= C.SLIP.min && gap <= C.SLIP.max) v *= C.SLIP.mult; }
        // 날씨 버프
        if (r.tailT > 0) { r.tailT -= DT; v *= r.tail; }
        // 자잘한 사고 (드물게)
        if (!r.mis && !r.st && !(u && (u.ph === 'go' || u.ph === 'prep'))) {
          if (R() < DT * C.MISHAP.rate * (10 - T.luck) / 5) { if (shieldEat(r)) return; r.mis = R() < 0.5 ? 'trip' : 'sulk'; r.misT = C.MISHAP[r.mis]; ev.push({ t: S.t, k: 'mishap', i: r.i, m: r.mis }); }
          else if (R() < DT * C.MISHAP.dash * T.luck / 5) { r.mis = 'dash'; r.misT = C.MISHAP.dashT; }
        }
        if (r.mis) { r.misT -= DT; v *= r.mis === 'dash' ? C.MISHAP.dashMult : (C.STOP[r.mis] || 1); if (r.misT <= 0) r.mis = null; }
        // 상태이상 (우선순위가 높은 하나만)
        if (r.st) {
          r.stT -= DT;
          const mp = r.st === 'blind' ? MP.debuff.mult : (C.STOP[r.st] != null ? C.STOP[r.st] : 1);
          v *= mp;
          if (r.stT <= 0) { ev.push({ t: S.t, k: 'wxend', i: r.i }); r.st = null; }
        }
        r.v += (v - r.v) * Math.min(1, DT * 3);
        r.x += r.v * DT;
        if (r.x >= C.DIST) { r.x = C.DIST; r.fin = S.t; S.order.push(r.i); ev.push({ t: S.t, k: S.order.length === 1 ? 'finish' : 'fin', i: r.i, pl: S.order.length }); }
      });
      if (S.order.length === N || S.t > 220) {
        S.run.filter((r) => !r.fin).sort((a, b) => b.x - a.x).forEach((r) => { r.fin = S.t; S.order.push(r.i); });
        S.done = true;
      }
    }
    // 화면에서 쓰는 지금 자세
    S.pose = (r) => {
      if (r.fin) return S.order[0] === r.i ? 'win' : 'jog';
      if (S.t < 0.05) return 'ready';
      if (r.puff) return 'tired';   // 1.24: 궁극기 뒤 숨 고르기
      const u = r.ult;
      if (r.st === 'stun' || r.st === 'trip' || r.mis === 'trip') return 'trip';
      if (u && u.ph === 'prep') return 'ultprep';
      if (u && u.ph === 'go') return 'ult';
      if (u && u.ph === 'end') return 'ultend';
      if (r.st === 'blind') return 'blind';
      if (r.mis === 'sulk') return 'sulk';
      if (r.tired) return 'tired';
      if (r.spurt) return 'sprint';
      return 'run';
    };
    S.step = step;
    return S;
  }
  function runAll(seed, map, entries, opt) { const S = create(seed, map, entries, opt); while (!S.done) S.step(); return S; }
  function payouts(order, entries, bets) {
    const pl = order.filter((i) => entries[i] && entries[i].id && bets[entries[i].id] > 0).map((i) => entries[i].id);
    const pot = pl.reduce((s, id) => s + bets[id], 0), out = {};
    pl.forEach((id) => { out[id] = 0; });
    if (!pl.length) return { pot, out };
    if (pl.length >= 3) { const b = Math.floor(pot * C.PAYOUT.more[1]); out[pl[1]] = b; out[pl[0]] = pot - b; } else out[pl[0]] = pot;
    return { pot, out };
  }
  root.EB_CHAMPSIM2 = { resetNorm: () => { Object.keys(norm).forEach((k) => delete norm[k]); }, create, runAll, payouts, charOf, rng };
})(typeof window !== 'undefined' ? window : globalThis);
