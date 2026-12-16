// 경마 챔피언십 시뮬레이터 (씨앗값 + 출전표가 같으면 누구 화면에서나 똑같이 달려요)
// 더하기·곱하기·비교만 써서 맥/윈도우 어디서나 결과가 같아요.
(function (root) {
  const DIST = 1600, DT = 1 / 20, LANES = 6;
  // 능력치 합은 모두 30 (공평하게)
  const TYPES = {
    run: { n: '도주형', d: '출발이 빨라요', spd: 6.5, acc: 9, sta: 4.5, kick: 4, luck: 6 },
    lead: { n: '선행형', d: '앞에서 버텨요', spd: 6, acc: 7, sta: 6, kick: 5, luck: 6 },
    close: { n: '추입형', d: '막판에 무서워요', spd: 6, acc: 4, sta: 6, kick: 9, luck: 5 },
    stay: { n: '지구력형', d: '지치지 않아요', spd: 6, acc: 4, sta: 10, kick: 4.5, luck: 5.5 },
    lucky: { n: '행운형', d: '사고가 잘 안 나요', spd: 6, acc: 5, sta: 6, kick: 5, luck: 8 },
    all: { n: '만능형', d: '고르게 잘해요', spd: 6, acc: 6, sta: 6, kick: 6, luck: 6 }
  };
  const ABIL = {
    rocket: ['🚀 로켓 출발', '처음 150m 동안 더 빨라요'],
    chase: ['🔥 추월 본능', '마지막 600m에 4등 아래면 5초간 가속'],
    wake: ['⚡ 라스트 각성', '마지막 200m에 2~3등이면 3초간 가속'],
    breath: ['🫁 숨 고르기', '지치면 한 번 체력 회복'],
    clover: ['🍀 네잎클로버', '첫 번째 사고나 날씨 이벤트를 피해요'],
    shield: ['🛡 날씨 방패', '날씨 이벤트를 한 번 막고 오히려 가속해요']
  };
  const MAPS = {
    meadow: { n: '🌼 맑은 초원', d: '벌떼가 날아들어 한 명을 쫓아와요', ev: [['🐝', '벌떼에 쫓겨 허둥지둥', 'sulk', 1.6]] },
    rain: { n: '🌧 진흙 폭우', d: '물웅덩이에 빠지면 미끄러져요', ev: [['🫧', '물웅덩이에서 미끄덩', 'slip', 1.5]] },
    desert: { n: '🏜 모래폭풍 사막', d: '모래바람을 맞으면 한동안 느려져요', ev: [['🌪', '모래바람을 정면으로 맞았어요', 'slow', 3]] },
    snow: { n: '❄️ 눈보라 설원', d: '빙판에서 꽈당, 가끔 꽁꽁 얼어요', ev: [['🧊', '빙판에서 꽈당', 'trip', 1.2], ['🥶', '꽁꽁 얼어붙었어요', 'stun', 1.5]] },
    storm: { n: '🌩 번개 치는 밤', d: '번개를 맞으면 잠깐 멈춰요', ev: [['⚡', '번개를 맞았어요', 'stun', 1.4]] }
  };
  // 동물마다 유형 · 고유 능력 · 잘 달리는 날씨(홈)
  const A = {
    deer: ['run', 'rocket', 'meadow'], polarbear: ['stay', 'rocket', 'snow'], reindeer: ['lead', 'shield', 'snow'], otter: ['all', 'clover', 'rain'],
    hamster: ['run', 'clover', 'meadow'], penguin: ['stay', 'clover', 'snow'], whale: ['stay', 'wake', 'rain'], duck: ['lucky', 'breath', 'rain'],
    hippo: ['stay', 'chase', 'rain'], sheep: ['lucky', 'breath', 'meadow'], cat: ['close', 'wake', 'storm'], dog: ['lead', 'shield', 'meadow'],
    bunny: ['run', 'rocket', 'meadow'], bear: ['stay', 'chase', 'storm'], panda: ['lucky', 'clover', 'meadow'], frog: ['close', 'chase', 'rain'],
    fox: ['close', 'wake', 'desert'], raccoon: ['lucky', 'clover', 'storm'], pig: ['all', 'chase', 'rain'], cow: ['stay', 'shield', 'meadow'],
    mouse: ['run', 'clover', 'storm'], koala: ['lucky', 'clover', 'storm'], squirrel: ['run', 'wake', 'meadow'], chick: ['lucky', 'rocket', 'meadow'],
    octopus: ['all', 'clover', 'rain'], ghost: ['close', 'shield', 'storm'], mushroom: ['lucky', 'rocket', 'rain'], tofu: ['all', 'wake', 'meadow'],
    dino: ['lead', 'shield', 'desert'], seal: ['all', 'wake', 'snow'], hedgehog: ['close', 'shield', 'desert'], snowman: ['stay', 'clover', 'snow'],
    dragon: ['lead', 'rocket', 'desert'], tiger: ['close', 'chase', 'desert'], sunmu: ['all', 'wake', 'meadow']
  };
  const info = (k) => { const a = A[k] || ['all', 'clover']; return { type: a[0], T: TYPES[a[0]], abil: a[1], ab: ABIL[a[1]] }; };

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // entries: [{ animal }...] (레인 순서) · 반환: { frames: 기록용 함수, step(), done, order, ... }
  function create(seed, map, entries) {
    const R = rng(seed), M = MAPS[map] ? map : 'meadow';
    // 날씨 이벤트 일정: 10~15초마다 한 명에게 (5번 중 1번은 좋은 일)
    const W = { evs: [] };
    { let t = 7 + R() * 5; while (t < 140) { W.evs.push({ t, lane: Math.floor(R() * entries.length), good: R() < 0.2, k: Math.floor(R() * MAPS[M].ev.length) }); t += 10 + R() * 5; } }
    const run = entries.map((e, i) => {
      const I = info(e.animal);
      return { i, animal: e.animal, I, x: 0, v: 0, E: 100, st: null, stT: 0, used: false, clover: I.abil === 'clover', shield: I.abil === 'shield', fin: 0, boostT: 0, boost: 1, rank: i + 1, noise: 1, noiseT: 0, slowT: 0, mark: null };
    });
    const S = { t: 0, map: M, W, run, order: [], done: false, log: [], spurtSaid: false, flash: 0, hit: null };
    const say = (m, i) => S.log.push({ t: S.t, m, i });

    function step() {
      if (S.done) return;
      S.t += DT;
      // 순위
      const live = run.slice().sort((a, b) => (b.fin ? 1e9 - b.fin : b.x) - (a.fin ? 1e9 - a.fin : a.x));
      live.forEach((r, k) => { r.rank = k + 1; });
      const lead = live[0];
      if (!S.spurtSaid && lead.x > DIST - 400) { S.spurtSaid = true; say('🔥 라스트 스퍼트! 남은 400m', -1); }
      // 날씨 이벤트
      if (S.flash > 0) S.flash -= DT;
      W.evs.forEach((e) => {
        if (e.done || S.t < e.t) return; e.done = true;
        // 이미 들어온 말이면 아직 달리는 다음 말에게
        let r = run[e.lane]; if (r.fin) r = run.find((q) => !q.fin); if (!r) return;
        const E0 = MAPS[M].ev[e.k];
        S.hit = { lane: r.i, t: S.t, ic: E0[0], good: e.good }; if (M === 'storm') S.flash = 0.35;
        if (e.good) { r.boost = 1.15; r.boostT = 3; say('🌈 ' + (r.i + 1) + '번에게 행운의 뒷바람! 3초간 가속', r.i); return; }
        if (r.clover) { r.clover = false; say('🍀 ' + (r.i + 1) + '번 네잎클로버가 ' + E0[0] + ' 막았어요', r.i); return; }
        if (r.shield) { r.shield = false; r.boost = 1.05; r.boostT = 1.5; say('🛡 ' + (r.i + 1) + '번 날씨 방패! ' + E0[0] + ' 막고 가속', r.i); return; }
        if (E0[2] === 'slow') { r.slowT = E0[3]; } else { r.st = E0[2]; r.stT = E0[3]; }
        say(E0[0] + ' ' + (r.i + 1) + '번 ' + E0[1] + '!', r.i);
      });
      run.forEach((r) => {
        if (r.fin) return;
        const T = r.I.T, left = DIST - r.x;
        // 흔들림 (2초마다)
        r.noiseT -= DT; if (r.noiseT <= 0) { r.noiseT = 2; r.noise = 0.96 + R() * 0.08; }
        let v = 17.5 * (1 + (T.spd - 6) * 0.012) * r.noise;
        if (r.x < 220) v *= 0.68 + 0.032 * T.acc + (r.x / 220) * (0.32 - 0.032 * T.acc);   // 출발 가속
        let drain = 0.058 * (1 - (T.sta - 5) * 0.06);
        if (left < 400) { v *= 1 + T.kick * 0.012; drain *= 2; }
        if (r.slowT > 0) { r.slowT -= DT; v *= 0.72; }
        // 체력
        r.E -= drain * Math.max(0, r.v) * DT;
        if (r.E < 0) v *= 0.84;
        // 고유 능력
        if (!r.used) {
          const a = r.I.abil;
          if (a === 'rocket' && r.x < 5) { r.used = true; r.boost = 1.1; r.boostT = 4; say('🚀 ' + (r.i + 1) + '번 로켓 출발!', r.i); }
          if (a === 'chase' && left < 600 && r.rank >= 4) { r.used = true; r.boost = 1.1; r.boostT = 5; say('🔥 ' + (r.i + 1) + '번 추월 본능 발동!', r.i); }
          if (a === 'wake' && left < 200 && (r.rank === 2 || r.rank === 3)) { r.used = true; r.boost = 1.12; r.boostT = 3; say('⚡ ' + (r.i + 1) + '번 라스트 각성!', r.i); }
          if (a === 'breath' && r.E < 25) { r.used = true; r.E += 18; say('🫁 ' + (r.i + 1) + '번 숨 고르기로 체력 회복', r.i); }
        }
        if (r.boostT > 0) { r.boostT -= DT; v *= r.boost; }
        // 작은 사고와 행운
        if (!r.st) {
          if (R() < DT * 0.012 * (10 - T.luck) / 5) bad(r, R() < 0.5 ? 'trip' : 'sulk');
          else if (R() < DT * 0.01 * T.luck / 5) { r.st = 'dash'; r.stT = 1.6; if (R() < 0.35) say('💨 ' + (r.i + 1) + '번 전력 질주!', r.i); }
        }
        if (r.st) {
          r.stT -= DT;
          if (r.st === 'trip' || r.st === 'stun') v *= 0.05; else if (r.st === 'slip') v *= 0.35; else if (r.st === 'sulk') v *= 0.6; else if (r.st === 'dash') v *= 1.12;
          if (r.stT <= 0) r.st = null;
        }
        // 부드럽게 속도 맞추기
        r.v += (v - r.v) * Math.min(1, DT * 3);
        r.x += r.v * DT;
        if (r.x >= DIST) { r.x = DIST; r.fin = S.t; S.order.push(r.i); if (S.order.length === 1) say('🏁 ' + (r.i + 1) + '번 1등으로 결승선!', r.i); }
      });
      if (S.order.length === run.length || S.t > 200) {
        run.filter((r) => !r.fin).sort((a, b) => b.x - a.x).forEach((r) => { r.fin = S.t; S.order.push(r.i); });
        S.done = true;
      }
    }
    function bad(r, kind) {
      if (r.clover) { r.clover = false; say('🍀 ' + (r.i + 1) + '번 네잎클로버로 사고를 피했어요', r.i); return; }
      r.st = kind; r.stT = kind === 'trip' ? 0.9 : kind === 'slip' ? 1.1 : 1.3;
      say((kind === 'trip' ? '💫 ' : kind === 'slip' ? '🫧 ' : '😤 ') + (r.i + 1) + '번 ' + (kind === 'trip' ? '꽈당!' : kind === 'slip' ? '미끄덩!' : '가기 싫어…'), r.i);
    }
    S.step = step;
    return S;
  }
  function runAll(seed, map, entries) { const S = create(seed, map, entries); while (!S.done) S.step(); return S; }
  // 판돈 나누기: 2명이면 1등이 전부, 3명 이상이면 70% / 30% (하트가 새로 생기지 않아요)
  function payouts(order, entries, bets) {
    const pl = order.filter((i) => entries[i] && entries[i].id && bets[entries[i].id] > 0).map((i) => entries[i].id);
    const pot = pl.reduce((s, id) => s + bets[id], 0), out = {};
    pl.forEach((id) => { out[id] = 0; });
    if (!pl.length) return { pot, out };
    if (pl.length >= 3) { const b = Math.floor(pot * 0.3); out[pl[1]] = b; out[pl[0]] = pot - b; } else out[pl[0]] = pot;
    return { pot, out };
  }
  root.EB_CHAMPSIM = { DIST, DT, LANES, TYPES, ABIL, MAPS, A, info, create, runAll, payouts, rng };
})(typeof window !== 'undefined' ? window : globalThis);
