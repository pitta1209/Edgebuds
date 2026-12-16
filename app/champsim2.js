// 경마 챔피언십 시뮬레이터 v2 (1단계 기준작)
// 씨앗값 + 출전표가 같으면 누구 화면에서나 똑같아요. 더하기·곱하기·비교만 써요.
// 변수 셋: 궁극기(단계: 컷인 → 준비 → 가속 → 마무리) · 스퍼트(캐릭터마다 시작 지점·세기) · 맵 날씨 이벤트(경고 0.5초 → 한 명에게)
(function (root) {
  const C = root.EB_CHAMPCFG;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const charOf = (k) => { const c = C.CHARS[k] || C.DEFAULT_CHAR; return { type: c.type, T: C.TYPES[c.type], spurt: c.spurt || C.SPURT_DEFAULT, ult: c.ult || null }; };

  function create(seed, map, entries) {
    const R = rng(seed), MP = C.MAPS[map] || C.MAPS.sakura, N = entries.length;
    const ev = [];   // 화면·중계용 사건 기록 { t, k, i, ... }
    const S = { t: 0, map, seed0: seed, run: [], order: [], done: false, ev, lineUsed: {}, leader: -1, spurtSaid: false };
    S.run = entries.map((e, i) => {
      const ch = charOf(e.animal);
      return { i, animal: e.animal, ch, x: 0, v: 0, E: 100, fin: 0, rank: i + 1,
        st: null, stT: 0, stMax: 0,             // 상태이상 (우선순위 규칙 적용)
        mis: null, misT: 0,                     // 자잘한 사고
        ult: ch.ult ? { ph: 'wait', t: 0 } : null,
        spurt: false, tired: false, noise: 1, noiseT: 0, tail: 0, tailT: 0 };
    });
    // 날씨 일정: 경고 → 0.5초 뒤 발생 (대상은 그때 아직 달리는 말 중에서 정해요)
    const wx = []; { let t = C.WEATHER.first[0] + R() * (C.WEATHER.first[1] - C.WEATHER.first[0]); while (t < 150) { wx.push({ t, pick: R(), buff: R() < C.WEATHER.buff, state: 0, i: -1 }); t += C.WEATHER.every[0] + R() * (C.WEATHER.every[1] - C.WEATHER.every[0]); } }
    S.wx = wx;
    const pri = (k) => { const n = C.PRIORITY.indexOf(k); return n < 0 ? 99 : n; };
    function setStatus(r, k, t) { if (!r.st || pri(k) <= pri(r.st)) { r.st = k; r.stT = t; r.stMax = t; } }
    const halted = (r) => r.st === 'stun' || r.st === 'trip' || r.mis === 'trip';

    function step() {
      if (S.done) return;
      const DT = C.DT; S.t += DT;
      // 순위
      const ord = S.run.slice().sort((a, b) => (b.fin ? 1e9 - b.fin : b.x) - (a.fin ? 1e9 - a.fin : a.x));
      ord.forEach((r, k) => { if (!r.fin && r.rank !== k + 1 && k + 1 < r.rank && S.t > 3) { const b = ord[k + 1]; ev.push({ t: S.t, k: 'pass', i: r.i, j: b ? b.i : -1 }); } r.rank = k + 1; });
      if (ord[0].i !== S.leader && S.t > 3 && !ord[0].fin) ev.push({ t: S.t, k: 'lead', i: ord[0].i });
      S.leader = ord[0].i;
      if (!S.spurtSaid && ord[0].x > C.DIST - C.SPURT_DEFAULT.at) { S.spurtSaid = true; ev.push({ t: S.t, k: 'spurtall' }); }
      // 날씨
      wx.forEach((w) => {
        if (w.state === 0 && S.t >= w.t) {
          const live = S.run.filter((q) => !q.fin); if (!live.length) { w.state = 3; return; }
          w.i = live[Math.floor(w.pick * live.length)].i; w.state = 1; ev.push({ t: S.t, k: 'warn', i: w.i, buff: w.buff });
        } else if (w.state === 1 && S.t >= w.t + C.WEATHER.warn) {
          w.state = 2; const r = S.run[w.i]; if (r.fin) return;
          const E = w.buff ? MP.buff : MP.debuff;
          if (w.buff) { r.tail = E.mult; r.tailT = E.t; } else setStatus(r, E.k, E.t);
          ev.push({ t: S.t, k: w.buff ? 'buff' : 'wx', i: w.i, ic: E.ic, n: E.n, dur: E.t });
        }
      });
      S.run.forEach((r) => {
        if (r.fin) return;
        const T = r.ch.T, left = C.DIST - r.x, K = C.STAT;
        r.noiseT -= DT; if (r.noiseT <= 0) { r.noiseT = C.NOISE.every; r.noise = 1 - C.NOISE.amp / 2 + R() * C.NOISE.amp; }
        let v = C.BASE_V * (1 + (T.spd - 6) * K.spd) * r.noise;
        if (r.x < K.accDist) v *= 0.68 + 0.032 * T.acc + (r.x / K.accDist) * (0.32 - 0.032 * T.acc);
        let drain = K.drain * (1 - (T.sta - 5) * K.staK);
        // 스퍼트 (캐릭터마다 시작 지점과 세기가 달라요)
        if (left < r.ch.spurt.at) { if (!r.spurt) { r.spurt = true; ev.push({ t: S.t, k: 'spurt', i: r.i }); } v *= (1 + T.kick * K.kickK) * r.ch.spurt.mult; drain *= C.SPURT_DEFAULT.drain; }
        r.E -= drain * Math.max(0, r.v) * DT;
        if (r.E < 0) { v *= K.tired; if (!r.tired) { r.tired = true; ev.push({ t: S.t, k: 'tired', i: r.i }); } }
        // 궁극기
        const U = r.ch.ult, u = r.ult;
        if (U && u) {
          if (u.ph === 'wait') {
            const w = U.when; if (left <= w.left && (!w.minRank || r.rank >= w.minRank)) { u.ph = 'cut'; u.t = C.ULT_CUTIN; ev.push({ t: S.t, k: 'ult', i: r.i, n: U.n }); }
            else if (left < 120) u.ph = 'off';   // 끝까지 조건이 안 맞으면 안 써요
          } else if (!halted(r)) {   // 멈춰 있는 동안엔 궁극기 시간이 흐르지 않아요 (풀린 뒤 이어서)
            u.t -= DT;
            if (u.ph === 'cut' && u.t <= 0) { u.ph = 'prep'; u.t = U.prep; }
            else if (u.ph === 'prep') { v *= U.prepMult; if (u.t <= 0) { u.ph = 'go'; u.t = U.go; ev.push({ t: S.t, k: 'ultgo', i: r.i }); } }
            else if (u.ph === 'go') { v *= U.mult; if (u.t <= 0) { u.ph = 'end'; u.t = U.end; } }
            else if (u.ph === 'end' && u.t <= 0) { u.ph = 'done'; ev.push({ t: S.t, k: 'ultend', i: r.i }); }
          }
        }
        // 슬립스트림: 바로 앞에 붙으면 조금 빨라요
        { let gap = 1e9; S.run.forEach((q) => { if (q !== r && !q.fin) { const d = q.x - r.x; if (d > 0 && d < gap) gap = d; } }); if (gap >= C.SLIP.min && gap <= C.SLIP.max) v *= C.SLIP.mult; }
        // 날씨 버프
        if (r.tailT > 0) { r.tailT -= DT; v *= r.tail; }
        // 자잘한 사고 (드물게)
        if (!r.mis && !r.st && !(u && (u.ph === 'go' || u.ph === 'prep'))) {
          if (R() < DT * C.MISHAP.rate * (10 - T.luck) / 5) { r.mis = R() < 0.5 ? 'trip' : 'sulk'; r.misT = C.MISHAP[r.mis]; ev.push({ t: S.t, k: 'mishap', i: r.i, m: r.mis }); }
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
  function runAll(seed, map, entries) { const S = create(seed, map, entries); while (!S.done) S.step(); return S; }
  function payouts(order, entries, bets) {
    const pl = order.filter((i) => entries[i] && entries[i].id && bets[entries[i].id] > 0).map((i) => entries[i].id);
    const pot = pl.reduce((s, id) => s + bets[id], 0), out = {};
    pl.forEach((id) => { out[id] = 0; });
    if (!pl.length) return { pot, out };
    if (pl.length >= 3) { const b = Math.floor(pot * C.PAYOUT.more[1]); out[pl[1]] = b; out[pl[0]] = pot - b; } else out[pl[0]] = pot;
    return { pot, out };
  }
  root.EB_CHAMPSIM2 = { create, runAll, payouts, charOf, rng };
})(typeof window !== 'undefined' ? window : globalThis);
