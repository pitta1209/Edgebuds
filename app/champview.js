// 경마 화면 (1단계 기준작: 벚꽃 강변)
// 논리 해상도 480×270 을 정수 배율로 키워 그려요. 6겹: 하늘 · 원경 · 중경(강) · 관중 · 트랙 · 근경
// 화면은 시뮬레이터 상태를 그대로 그리기만 해요 → 화면과 결과가 항상 같아요.
(function (root) {
  const C = root.EB_CHAMPCFG, SPR = root.EB_SPRITES, RIG = root.EB_RIG;
  const W = 480, H = 270, U = 3;     // 1m = 3px
  const LANE_COL = ['#e5484d', '#3b82f6', '#f6a04a', '#3f9a56', '#a855f7', '#ec4899'];
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };

  // ---------- 캐릭터 그림 ----------
  function rowsOf(k) {
    const a = SPR.ANIMALS[k]; return a ? { rows: a.rows, pal: a.pal } : SPR.ANIMALS.tofu;
  }
  function look(k) { const a = rowsOf(k); return { rows: a.rows, pal: a.pal }; }
  function tint(pal, col, amt) {   // 색만 살짝 섞기 (번개 순무 등)
    const o = {}; const mix = (h) => { const a = parseInt(h.slice(1), 16), b = parseInt(col.slice(1), 16); const r = (s) => Math.round(((a >> s) & 255) * (1 - amt) + ((b >> s) & 255) * amt); return '#' + ((1 << 24) | (r(16) << 16) | (r(8) << 8) | r(0)).toString(16).slice(1); };
    Object.keys(pal).forEach((k) => { o[k] = mix(pal[k]); }); return o;
  }

  // ---------- 벚꽃 강변 배경 (미리 그려 둔 띠) ----------
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  function px(x, c, X, Y, w, h) { x.fillStyle = c; x.fillRect(X | 0, Y | 0, w || 1, h || 1); }
  function sakuraLayers() {
    const L = {};
    // 원경: 먼 산 능선 + 강 건너 마을 지붕 실루엣 (채도 낮게)
    { const [c, x] = mk(960, 70);
      for (let X = 0; X < 960; X++) { const y = 22 + Math.round(10 * Math.sin(X / 70) + 6 * Math.sin(X / 23 + 1) + 3 * Math.sin(X / 9)); px(x, '#8a6b8f', X, y, 1, 70 - y); }
      for (let X = 0; X < 960; X++) { const y = 38 + Math.round(6 * Math.sin(X / 41 + 2) + 3 * Math.sin(X / 13)); px(x, '#a77f8f', X, y, 1, 70 - y); }
      // 마을 지붕
      for (let i = 0; i < 26; i++) { const X = Math.floor(hash(i + 7) * 940), w = 10 + Math.floor(hash(i + 31) * 14), y = 50 + Math.floor(hash(i + 3) * 6);
        px(x, '#7d5f78', X, y, w, 70 - y); for (let k = 0; k < 4; k++) px(x, '#7d5f78', X - 2 + k, y - 1 - k, w + 4 - 2 * k, 1);
        if (hash(i + 99) > 0.4) px(x, '#ffd9a0', X + 3, y + 4, 2, 2); }
      L.far = c; }
    // 중경: 강(노을 반사) + 건너편 벚나무 줄
    { const [c, x] = mk(1440, 60);
      for (let y = 30; y < 60; y++) { const k = (y - 30) / 30; px(x, k < 0.5 ? '#c98aa0' : '#a9778f', 0, y, 1440, 1); }
      for (let i = 0; i < 160; i++) { const X = hash(i * 3 + 1) * 1440, y = 33 + hash(i * 3 + 2) * 25; px(x, hash(i) > 0.5 ? '#f3c3b0' : '#e8a6a6', X, y, 3 + hash(i * 7) * 8, 1); }
      // 건너편 강둑
      px(x, '#8b7a6e', 0, 28, 1440, 3);
      for (let i = 0; i < 40; i++) {     // 벚나무: 줄기 → 수관 덩어리
        const X = i * 36 + Math.floor(hash(i + 5) * 14), s = 0.8 + hash(i + 11) * 0.5, top = 2 + Math.floor(hash(i + 2) * 6);
        px(x, '#6e4b45', X + 8, top + 12, 3, 30 - top - 12);
        for (let b = 0; b < 7; b++) { const bx = X + Math.floor(hash(i * 9 + b) * 16) - 2, by = top + Math.floor(hash(i * 13 + b) * 10), r = (4 + hash(i + b) * 4) * s;
          x.fillStyle = b % 3 ? '#f2b8c6' : '#e9a2b6'; x.beginPath(); x.arc(bx + 4, by + 4, r, 0, 7); x.fill(); }
        for (let b = 0; b < 4; b++) px(x, '#fbd6df', X + Math.floor(hash(i * 5 + b) * 18), top + 2 + Math.floor(hash(i * 3 + b) * 6), 2, 1);
      }
      L.mid = c; }
    // 관중: 강변 둑 위 관중석 + 등불 (실제 Edgebuds 캐릭터들, 숨겨진 캐릭터는 제외)
    { const [c, x] = mk(1920, 46);
      px(x, '#b99a86', 0, 30, 1920, 16); px(x, '#a5887a', 0, 30, 1920, 1);
      const pool = Object.keys(SPR.ANIMALS).filter((k) => !SPR.ANIMALS[k].locked && !SPR.ANIMALS[k].float);
      L.crowd = []; for (let i = 0; i < 120; i++) { const k = pool[Math.floor(hash(i + 17) * pool.length)]; L.crowd.push({ X: i * 16 + Math.floor(hash(i) * 6), k, row: hash(i + 9) > 0.5 ? 1 : 0, ph: hash(i + 1) * 6 }); }
      // 등불 기둥
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#5b463f', X, 6, 2, 40); px(x, '#5b463f', X - 3, 6, 8, 2); px(x, '#ff9f6b', X - 2, 8, 6, 7); px(x, '#ffd59a', X - 1, 9, 4, 4); }
      L.bank = c; }
    return L;
  }
  const crowdImg = {};
  function crowdSprite(k) { if (crowdImg[k]) return crowdImg[k]; const a = SPR.ANIMALS[k]; const [c, x] = mk(a.rows[0].length, a.rows.length); a.rows.forEach((r, y) => { for (let X = 0; X < r.length; X++) if (r[X] !== '.' && a.pal[r[X]]) px(x, a.pal[r[X]], X, y); }); return (crowdImg[k] = c); }
  // 출발 · 중반 · 결승 구간의 큰 소품 (트랙 위치 m 기준)
  const PROPS = [
    { m: -30, k: 'gate' }, { m: 40, k: 'stall', c: '#e5484d' }, { m: 90, k: 'stall', c: '#3b82f6' }, { m: 150, k: 'stall', c: '#f6a04a' },
    { m: 760, k: 'bridge' }, { m: 1450, k: 'bigtree' }, { m: 1600, k: 'goal' }
  ];

  // ---------- 화면 ----------
  function View(cv, opts) {
    this.cv = cv; this.x = cv.getContext('2d'); this.o = opts || {};
    this.buf = document.createElement('canvas'); this.buf.width = W; this.buf.height = H; this.b = this.buf.getContext('2d'); this.b.imageSmoothingEnabled = false;
    this.L = sakuraLayers(); this.cam = 0; this.parts = []; this.cap = null; this.capQ = []; this.lastLine = {}; this.cut = null; this.evN = 0; this.photo = null;
    this.slow = 1; this.shake = 0;
  }
  View.prototype.setRace = function (sim, entries, meId) {
    this.sim = sim; this.ent = entries; this.me = entries.findIndex((e) => e.id && e.id === meId);
    this.N = entries.length; this.gap = this.N <= 2 ? 30 : this.N <= 4 ? 18 : 14;
    this.gy0 = this.N <= 2 ? 196 : 178;
    this.cam = 0; this.evN = 0; this.rankHist = []; this.hl = null; this.resK = null; this.closeSaid = false; this.c300 = this.c200 = this.c100 = 0; this.cx = this.cy = null; this.parts = []; this.cut = null; this.capQ = []; this.photo = null; this.flash = 0;
    this.names = entries.map((e) => e.name || e.animal);
    // 사진 판정이 필요한지 미리 알아요 (결과는 이미 정해져 있으니 연출 시점만)
    const R2 = root.EB_CHAMPSIM2.runAll(sim.seed0 || 0, sim.map, entries.map((e) => ({ animal: e.animal })));
    this.photoNeed = R2.order.length > 1 && Math.abs(R2.run[R2.order[1]].fin - R2.run[R2.order[0]].fin) < C.PHOTO_GAP;
  };
  View.prototype.gy = function (i) { return this.gy0 + i * this.gap; };
  View.prototype.say = function (k, vars) {
    const L = C.LINES[k] || [k]; let i = Math.floor(Math.random() * L.length);
    if (L.length > 1 && i === this.lastLine[k]) i = (i + 1) % L.length; this.lastLine[k] = i;
    let s = L[i]; Object.keys(vars || {}).forEach((v) => { s = s.split('{' + v + '}').join(vars[v]); });
    this.capQ.push({ s, t: this.sim ? this.sim.t : 0, k, i: vars && vars.i });
  };
  View.prototype.nm = function (i) { return (i + 1) + '번 ' + this.names[i]; };
  // 시뮬레이터 사건 → 중계 · 연출
  View.prototype.events = function () {
    const S = this.sim;
    while (this.evN < S.ev.length) {
      const e = S.ev[this.evN++], n = (i) => this.nm(i);
      if (e.k === 'pass' && e.j >= 0 && Math.random() < 0.5) this.say('pass', { a: n(e.i), b: n(e.j) });
      else if (e.k === 'lead' && S.t > 5) this.say('lead', { a: n(e.i), i: e.i });
      else if (e.k === 'warn') this.parts.push({ k: 'warn', i: e.i, t: 0, life: C.WEATHER.warn, buff: e.buff });
      else if (e.k === 'wx') { this.say('weather', { a: n(e.i), w: C.MAPS[S.map].debuff.line }); this.parts.push({ k: 'storm', i: e.i, t: 0, life: e.dur }); }
      else if (e.k === 'buff') { this.say('buff', { a: n(e.i) }); this.parts.push({ k: 'breeze', i: e.i, t: 0, life: e.dur }); }
      else if (e.k === 'ult') { const U = root.EB_CHAMPSIM2.charOf(this.ent[e.i].animal).ult; this.cut = { i: e.i, t: 0, n: U.n }; this.capQ.push(U.line[Math.floor(Math.random() * U.line.length)]); }
      else if (e.k === 'ultgo') { this.shake = 0.35; }
      else if (e.k === 'ultend') this.parts.push({ k: 'pop', i: e.i, t: 0, life: 0.6 });
      else if (e.k === 'spurtall') this.say('spurt');
      else if (e.k === 'tired') this.say('tired', { a: n(e.i) });
      else if (e.k === 'mishap' && e.m === 'trip') this.capQ.push(n(e.i) + ' 꽈당! 괜찮습니다, 일어납니다!');
      else if (e.k === 'finish') this.say('finish', { a: n(e.i) });
    }
    { const ld = S.run.reduce((a, r) => (r.x > a.x ? r : a), S.run[0]); [300, 200, 100].forEach((m, k) => { if (!this['c' + m] && ld.x > C.DIST - m && !ld.fin) { this['c' + m] = 1; this.capQ.push(C.LINES.count[k]); } }); }
    if (this.N === 1 || S.t < 0.1) return;
    // 접전 (1·2등 5m 안, 남은 200m)
    const o = S.run.slice().sort((a, b) => b.x - a.x);
    if (!this.closeSaid && o[0].x > C.DIST - 220 && o[1] && o[0].x - o[1].x < 5) { this.closeSaid = true; this.say('close'); }
  };
  // 한 프레임 그리기 (dt: 실제 흐른 시간)
  View.prototype.draw = function (dt) {
    const S = this.sim, b = this.b, t = S.t, me = this;
    this.events();
    // 카메라: 내 말(없으면 선두권) 기준, 막판엔 선두권으로
    const lead = S.run.reduce((a, r) => (r.x > a.x ? r : a), S.run[0]);
    const focus = this.me >= 0 && lead.x < C.DIST - 260 ? S.run[this.me].x * 0.55 + lead.x * 0.45 : lead.x;
    const want = Math.max(-40, focus - 100);
    this.cam += (want - this.cam) * Math.min(1, dt * 3);
    const cam = this.cam;
    // 1) 하늘: 노을
    const g = b.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, '#3e3060'); g.addColorStop(0.45, '#b9607a'); g.addColorStop(0.8, '#f0997a'); g.addColorStop(1, '#ffc98f'); b.fillStyle = g; b.fillRect(0, 0, W, 110);
    b.fillStyle = 'rgba(255,230,180,.85)'; b.beginPath(); b.arc(360 - cam * 0.02 % 40, 82, 16, 0, 7); b.fill();
    for (let i = 0; i < 4; i++) { const cx = ((i * 170 - cam * U * 0.04 - t * 3) % 680 + 680) % 680 - 100; b.fillStyle = 'rgba(255,214,200,.35)'; b.fillRect(cx, 22 + i * 9, 60, 3); b.fillRect(cx + 10, 19 + i * 9, 34, 3); }
    // 2) 원경
    const far = this.L.far, fx = -((cam * U * 0.12) % 960 + 960) % 960; b.drawImage(far, fx, 52); b.drawImage(far, fx + 960, 52);
    // 3) 중경: 강 + 건너편 벚나무 (+ 돌다리)
    const mid = this.L.mid, mx = -((cam * U * 0.35) % 1440 + 1440) % 1440; b.drawImage(mid, mx, 92); b.drawImage(mid, mx + 1440, 92);
    // 강물 반짝임 (움직이는 요소 1)
    for (let i = 0; i < 18; i++) { const X = ((i * 53 + t * 18 - cam * U * 0.35) % W + W) % W, Y = 126 + (i * 7) % 24; b.fillStyle = 'rgba(255,230,210,.55)'; b.fillRect(X, Y, 4 + (i % 3) * 2, 1); }
    PROPS.forEach((p) => { if (p.k !== 'bridge') return; const X = (p.m - cam) * U * 0.35 + 140 - 0; if (X < -200 || X > W + 200) return; me.bridge(b, X, 152); });
    // 4) 관중 (둑 + 등불 + 캐릭터 관중, 함성 때 들썩)
    const bank = this.L.bank, bx = -((cam * U * 0.8) % 1920 + 1920) % 1920; b.drawImage(bank, bx, 122); b.drawImage(bank, bx + 1920, 122);
    const hype = S.spurtSaid ? 1 : 0.35;
    this.L.crowd.forEach((c) => {
      let X = c.X + bx; if (X < -20) X += 1920; if (X > W + 20) X -= 1920; if (X < -20 || X > W + 20) return;
      const im = crowdSprite(c.k), bob = Math.sin(t * (6 + c.ph) + c.ph) > 1 - hype ? 2 : 0;
      b.drawImage(im, X | 0, (c.row ? 136 : 132) - bob, im.width * 0.75 | 0, im.height * 0.75 | 0);
    });
    // 등불 빛 흔들림 (움직이는 요소 2)
    b.fillStyle = 'rgba(255,190,120,' + (0.18 + 0.06 * Math.sin(t * 4)) + ')'; for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.beginPath(); b.arc(X, 133, 8, 0, 7); b.fill(); }
    // 울타리
    b.fillStyle = '#f4ece4'; b.fillRect(0, 160, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 156, 2, 8); }
    b.fillStyle = '#c3a68f'; b.fillRect(0, 158, W, 2);
    // 5) 트랙: 흙길 + 레인 + 꽃잎
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#c99a74'); tg.addColorStop(1, '#b5835f'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    for (let i = 1; i < this.N; i++) { b.fillStyle = 'rgba(255,244,230,.25)'; b.fillRect(0, this.gy(i) - this.gap / 2 + 2, W, 1); }
    for (let q = 0; q < 90; q++) { const X = Math.floor((q * 29 - cam * U) % 760 + 760) % 760 - 140, Y = 168 + (q * 37) % (H - 172); b.fillStyle = q % 4 ? 'rgba(120,72,40,.25)' : 'rgba(250,200,210,.8)'; b.fillRect(X, Y, q % 4 ? 3 : 2, 1); }
    // 거리 표지 · 출발문 · 노점 · 큰 벚나무 · 결승
    PROPS.forEach((p) => {
      const X = (p.m - cam) * U + 40; if (X < -120 || X > W + 120) return;
      if (p.k === 'stall') me.stall(b, X, 160, p.c);
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'bigtree') me.bigtree(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164);
    });
    for (let d = 100; d < C.DIST; d += 100) { const X = (d - cam) * U + 40; if (X < -10 || X > W + 10) continue; b.fillStyle = '#fff'; b.fillRect(X, 150, 2, 12); b.fillStyle = '#3a2a24'; b.fillRect(X - 9, 144, 20, 8); b.fillStyle = '#fff'; b.font = 'bold 6px sans-serif'; b.textAlign = 'center'; b.fillText((C.DIST - d) + '', X + 1, 150); }
    const sp = (C.DIST - C.SPURT_DEFAULT.at - cam) * U + 40; if (sp > -10 && sp < W + 10) { b.fillStyle = 'rgba(255,90,60,.6)'; b.fillRect(sp, 166, 2, H - 166); }
    // 캐릭터 (뒤 레인부터)
    S.run.forEach((r, i) => me.runner(b, r, i, cam, t, dt));
    // 효과 입자
    this.fx(b, cam, dt);
    // 6) 근경: 벚꽃 가지 · 등불 기둥 · 흩날리는 꽃잎 (빠르게)
    for (let i = 0; i < 6; i++) { const X = Math.floor((i * 170 - cam * U * 1.6) % 1020 + 1020) % 1020 - 120; me.branch(b, X, 0, i); }
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 260 + 90 - cam * U * 1.9) % 1040 + 1040) % 1040 - 120; b.fillStyle = '#3d2c28'; b.fillRect(X, 238, 5, 32); b.fillStyle = '#ff9f6b'; b.fillRect(X - 3, 238, 11, 9); b.fillStyle = '#ffe1a8'; b.fillRect(X - 1, 240, 7, 5); }
    for (let i = 0; i < 26; i++) { const X = ((i * 37 - t * 40 - cam * U * 1.2) % (W + 40) + W + 40) % (W + 40) - 20, Y = (i * 23 + t * 22 + Math.sin(t * 2 + i) * 6) % H; b.fillStyle = i % 3 ? '#fbd0dc' : '#f3a6bb'; b.fillRect(X, Y, 2, 1); b.fillRect(X + 1, Y + 1, 1, 1); }
    // 순위 기록 (명장면 계산용, 1초마다)
    if (!this.rankHist) this.rankHist = []; if (Math.floor(t) > this.rankHist.length && t > 4 && !S.done) this.rankHist.push(S.run.map((r) => r.rank));
    // 박진감: 스퍼트·궁극기 때 화면 전체 속도선
    const hot = S.spurtSaid || S.run.some((r) => r.ult && r.ult.ph === 'go');
    if (hot && !S.done) { b.fillStyle = 'rgba(255,255,255,.5)'; for (let q = 0; q < 16; q++) { const y = 150 + ((q * 37) % 115), len = 30 + (q * 13) % 50, xx = ((q * 97 - t * 900) % (W + 200) + W + 200) % (W + 200) - 100; b.fillRect(xx, y, len, 1); } }
    // 카메라 줌: 평소 ×3, 결승 앞 접전이면 ×4 (정수 배율만) — 화면 흔들림은 약하게
    const cw = this.cv.width, ch = this.cv.height, base = Math.max(1, Math.floor(Math.min(cw / W, ch / H)));
    const lead2 = S.run.slice().sort((a, c) => c.x - a.x);
    const near = !S.done && lead2[0].x > C.DIST - 180 && (!lead2[1] || lead2[0].x - lead2[1].x < 12);
    const Z = this.resK != null || this.count > 0 ? base : (near ? base + 2 : base + 1);
    this.zoom = Z;
    const vw = Math.floor(cw / Z), vh = Math.floor(ch / Z);
    const fx0 = this.me >= 0 && !near ? (S.run[this.me].x - cam) * U + 40 : (lead2[0].x - cam) * U + 40 - (near ? 20 : 0);
    let sx = Math.round(Math.max(0, Math.min(W - vw, fx0 - vw * 0.5))), sy = Math.round(Math.max(0, Math.min(H - vh, (this.gy0 + this.gy(this.N - 1)) / 2 - vh * 0.55)));
    if (this.shake > 0) { this.shake -= dt; sx = Math.max(0, Math.min(W - vw, sx + (Math.random() < 0.5 ? -1 : 1))); sy = Math.max(0, Math.min(H - vh, sy + (Math.random() < 0.5 ? -1 : 1))); }
    this.cx = this.cx == null ? sx : this.cx + (sx - this.cx) * Math.min(1, dt * 6); this.cy = this.cy == null ? sy : this.cy + (sy - this.cy) * Math.min(1, dt * 6);
    if (Z !== this.lastZ) { this.cx = sx; this.cy = sy; this.lastZ = Z; }
    const X0 = Math.round(this.cx), Y0 = Math.round(this.cy);
    this.view = { X0, Y0, Z };
    this.x.imageSmoothingEnabled = false; this.x.fillStyle = '#000'; this.x.fillRect(0, 0, cw, ch);
    this.x.drawImage(this.buf, X0, Y0, vw, vh, 0, 0, vw * Z, vh * Z);
    // HUD는 화면 해상도로 따로 (글자가 또렷하게, 캐릭터를 가리지 않게)
    const hs = cw / W; this.x.save(); this.x.scale(hs, hs);
    this.hud(this.x, t, dt);
    if (this.resK != null) this.results(this.x, this.resK);
    this.x.restore();
  };
  // ----- 소품 -----
  View.prototype.bridge = function (b, X, gy) {   // 돌다리: 강 위 아치 (지면 = 강둑 높이)
    b.fillStyle = '#9c8a86'; b.fillRect(X - 70, gy - 34, 140, 5); b.fillStyle = '#8a7874';
    for (let i = -70; i < 70; i += 4) { const h = 26 - Math.round(Math.sqrt(Math.max(0, 1600 - (i + 2) * (i + 2) * 0.33)) * 0.45); b.fillRect(X + i, gy - 29, 4, Math.max(2, h)); }
    b.fillStyle = '#b3a29d'; for (let i = -70; i < 70; i += 10) b.fillRect(X + i, gy - 39, 2, 5);
    b.fillStyle = '#b3a29d'; b.fillRect(X - 70, gy - 40, 140, 1);
  };
  View.prototype.stall = function (b, X, gy, col) {   // 축제 노점 (출발 구간)
    b.fillStyle = 'rgba(0,0,0,.18)'; b.fillRect(X - 2, gy - 1, 34, 2);
    b.fillStyle = '#7a5a48'; b.fillRect(X, gy - 22, 2, 22); b.fillRect(X + 28, gy - 22, 2, 22);
    b.fillStyle = '#e9d7c4'; b.fillRect(X + 2, gy - 12, 26, 12);
    for (let i = 0; i < 6; i++) { b.fillStyle = i % 2 ? '#fff' : col; b.fillRect(X - 2 + i * 6, gy - 26, 6, 6); }
    b.fillStyle = '#ffd59a'; b.fillRect(X + 8, gy - 10, 3, 3); b.fillRect(X + 17, gy - 10, 3, 3);
  };
  View.prototype.gate = function (b, X, gy) {
    b.fillStyle = '#6b4f45'; b.fillRect(X, gy - 2, 3, H - gy); b.fillStyle = '#e5484d'; b.fillRect(X - 1, gy - 6, 5, 4);
  };
  View.prototype.bigtree = function (b, X, gy, t) {   // 결승 구간 상징: 거대한 벚나무와 등불
    b.fillStyle = 'rgba(0,0,0,.2)'; b.fillRect(X - 40, gy - 2, 100, 3);
    b.fillStyle = '#5b3d36'; b.fillRect(X, gy - 70, 14, 70); b.fillRect(X - 10, gy - 70, 12, 6); b.fillRect(X + 12, gy - 78, 16, 6); b.fillRect(X - 18, gy - 80, 8, 12);
    const blobs = [[-30, -96, 26], [0, -110, 30], [30, -96, 26], [-48, -78, 18], [48, -80, 20], [8, -84, 24]];
    blobs.forEach(([dx, dy, r], i) => { b.fillStyle = i % 2 ? '#eeaabd' : '#f6c3cf'; b.beginPath(); b.arc(X + 7 + dx, gy + dy, r, 0, 7); b.fill(); });
    for (let i = 0; i < 26; i++) { b.fillStyle = '#fde2e8'; b.fillRect(X - 40 + (i * 13) % 90, gy - 120 + (i * 17) % 50, 2, 2); }
    for (let i = 0; i < 5; i++) { const lx = X - 34 + i * 18, ly = gy - 70 + (i % 2) * 6 + Math.sin(t * 2 + i) * 1.5; b.fillStyle = '#3d2c28'; b.fillRect(lx + 2, ly - 6, 1, 6); b.fillStyle = '#ff8a5c'; b.fillRect(lx, ly, 6, 7); b.fillStyle = '#ffd59a'; b.fillRect(lx + 1, ly + 2, 4, 3); }
  };
  View.prototype.goal = function (b, X, gy) {
    for (let r = 0; r < (H - gy) / 4; r++) for (let c = 0; c < 2; c++) { b.fillStyle = (r + c) % 2 ? '#2b2622' : '#fff'; b.fillRect(X + c * 3, gy + r * 4, 3, 4); }
    b.fillStyle = '#7a3b2e'; b.fillRect(X - 2, gy - 56, 4, 56); b.fillRect(X - 2, gy - 56, 34, 4);
    b.fillStyle = '#e5484d'; b.fillRect(X + 2, gy - 52, 26, 10); b.fillStyle = '#fff'; b.font = 'bold 7px sans-serif'; b.textAlign = 'center'; b.fillText('GOAL', X + 15, gy - 44);
  };
  View.prototype.branch = function (b, X, Y, i) {   // 근경 벚꽃 가지 (위에서 늘어짐) — 캐릭터를 가리지 않게 위쪽에만
    b.fillStyle = '#4a302c'; b.fillRect(X, Y, 50, 3); b.fillRect(X + 30, Y + 3, 3, 10);
    for (let k = 0; k < 9; k++) { b.fillStyle = k % 2 ? 'rgba(242,170,190,.95)' : 'rgba(250,206,216,.95)'; b.beginPath(); b.arc(X + 6 + k * 6, Y + 6 + (k % 3) * 3, 5, 0, 7); b.fill(); }
  };
  // ----- 캐릭터 -----
  const SCALE = 2;
  View.prototype.runner = function (b, r, i, cam, t, dt) {
    const S = this.sim, e = this.ent[i], X = (r.x - cam) * U + 40, gy = this.gy(i);
    if (X < -60 || X > W + 60) return;
    const pose = S.pose(r), lk = look(e.animal), ult = r.ult, U2 = root.EB_CHAMPSIM2.charOf(e.animal).ult;
    // 발이 미끄러지지 않게: 한 걸음(8프레임) 동안 몸이 이동하는 거리 = 보폭
    r._ph = (r._ph || 0) + dt * Math.max(0, r.v) / (pose === 'sprint' || pose === 'ult' ? 2.3 : 1.9) * 8 * (this.slow || 1);
    let rp = pose, pal = lk.pal, dy = 0, rot = 0, hidden = false, extra = null;
    if (pose === 'ultprep' || pose === 'ult' || pose === 'ultend') {
      if (U2 && U2.id === 'elec') { pal = tint(lk.pal, '#fff16a', pose === 'ult' ? 0.35 + 0.15 * Math.sin(t * 40) : 0.2 + 0.2 * Math.sin(t * 60)); rp = pose === 'ult' ? 'sprint' : pose === 'ultprep' ? 'ready' : 'run'; if (pose === 'ult') { dy = Math.round(Math.abs(Math.sin(t * 14)) * 7); rot = Math.sin(t * 14) > 0 ? -0.12 : 0.12; } extra = 'elec'; }
      if (U2 && U2.id === 'box') { extra = 'box'; rp = pose === 'ultprep' ? 'ready' : 'run'; hidden = pose === 'ult'; }
    }
    if (pose === 'trip') { rp = 'ready'; rot = -0.9; }
    if (pose === 'win') { rp = 'win'; dy = Math.round(Math.abs(Math.sin(t * 8)) * 6); }
    const fr = RIG.frames(e.animal + (pal === lk.pal ? '' : '|t' + Math.round(t * 30) % 3), lk.rows, pal, rp === 'trip' ? 'ready' : rp);
    const im = fr[Math.floor(r._ph) % fr.length];
    const w = im.width * SCALE, h = im.height * SCALE, pad = 4 * SCALE, P = fr.P;
    const footY = (P.bot + 1 + 4) * SCALE;            // 그림 속 발바닥 위치
    // 접촉 그림자 (바닥점 = 지면)
    b.fillStyle = 'rgba(40,20,10,.28)'; b.fillRect(X - w * 0.3, gy - 1, w * 0.6, 3);
    if (!hidden && (pose === 'run' || pose === 'jog') && Math.floor(r._ph) % 4 === 0) { b.fillStyle = 'rgba(240,215,190,.6)'; b.fillRect(X - w * 0.35 - 4, gy - 3, 3, 2); }
    // 스퍼트 먼지 · 속도선
    if ((pose === 'sprint' || pose === 'ult') && !hidden) { for (let q = 0; q < 4; q++) { b.fillStyle = 'rgba(255,240,220,' + (0.7 - q * 0.15) + ')'; b.fillRect(X - w * 0.5 - 6 - q * 7 - (t * 60 % 7), gy - 4 - (q % 2) * 3, 5 - q, 2); } b.fillStyle = 'rgba(255,255,255,.55)'; for (let q = 0; q < 3; q++) b.fillRect(X - w * 0.5 - 30 - q * 4, gy - h * 0.3 - q * 7, 22, 1); }
    if (extra === 'elec' && (pose === 'ult' || pose === 'ultprep')) this.zap(b, X, gy - h * 0.35 - dy, w, t, pose === 'ult');
    if (hidden) this.box(b, X, gy, t, e, lk);
    else {
      b.save(); b.translate(X | 0, (gy - dy) | 0); if (rot) b.rotate(rot);
      b.drawImage(im, -w / 2 | 0, -footY | 0, w, h); b.restore();
      if (extra === 'box' && pose === 'ultprep') { this.box(b, X + 18, gy, t, null); b.fillStyle = '#fff'; b.font = 'bold 12px sans-serif'; b.textAlign = 'center'; b.fillText('!', X, gy - h * 0.8); }
    }
    // 지침: 땀방울
    if (pose === 'tired') { b.fillStyle = '#9fd4ff'; const s = (t * 3 + i) % 1; b.fillRect(X + w * 0.25, gy - h * 0.7 + s * 8, 2, 3); }
    if (pose === 'trip') { b.fillStyle = '#ffe36a'; for (let q = 0; q < 3; q++) { const a = t * 6 + q * 2.1; b.fillRect(X + Math.cos(a) * 10, gy - 34 + Math.sin(a) * 4, 2, 2); } }
    // 이름표 · 내 표시
    const top = gy - h * 0.85 - dy;
    const bx2 = X - w * 0.42 - 12, by2 = gy - 12; b.fillStyle = LANE_COL[i]; b.fillRect(bx2, by2, 11, 11); b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText(String(i + 1), bx2 + 5.5, by2 + 9);
    if (i === this.me) { b.fillStyle = '#ffd23f'; b.beginPath(); b.moveTo(X - 5, top - 10); b.lineTo(X + 5, top - 10); b.lineTo(X, top - 4); b.fill(); b.fillStyle = '#fff'; b.strokeStyle = '#2b2622'; b.lineWidth = 2; b.font = 'bold 8px sans-serif'; b.strokeText('나', X, top - 12); b.fillText('나', X, top - 12); }
    // 상태 아이콘 + 남은 시간
    if (r.st || r.tailT > 0) {
      const left = r.st ? r.stT / r.stMax : r.tailT / C.MAPS[S.map].buff.t, ic = r.st ? C.MAPS[S.map].debuff.ic : C.MAPS[S.map].buff.ic;
      b.fillStyle = 'rgba(30,20,20,.8)'; b.fillRect(X + 8, top - 6, 30, 14); b.font = '10px sans-serif'; b.textAlign = 'left'; b.fillText(ic, X + 9, top + 5);
      b.fillStyle = r.st ? '#ff7a8a' : '#7be08a'; b.fillRect(X + 22, top + 2, Math.max(1, 14 * left), 3);
    }
    if (ult && (ult.ph === 'prep' || ult.ph === 'go')) { b.fillStyle = 'rgba(30,20,20,.75)'; b.fillRect(X + 8, top + 8, 12, 9); b.font = '7px sans-serif'; b.textAlign = 'left'; b.fillText(U2.n.split(' ')[0], X + 9, top + 15); }
  };
  View.prototype.zap = function (b, X, Y, w, t, big) {   // 일렉트릭 순무: 몸 주위 번개 · 지그재그 꼬리
    b.strokeStyle = big ? '#fff36a' : 'rgba(255,243,106,.8)'; b.lineWidth = big ? 2 : 1;
    for (let k = 0; k < (big ? 4 : 2); k++) { const a = t * 20 + k * 1.7; b.beginPath(); let px0 = X + Math.cos(a) * w * 0.55, py0 = Y + Math.sin(a) * 14; b.moveTo(px0, py0); for (let s = 0; s < 3; s++) { px0 += (Math.random() - 0.5) * 10; py0 += (Math.random() - 0.5) * 10; b.lineTo(px0, py0); } b.stroke(); }
    if (big) { b.beginPath(); let x0 = X - w * 0.4, y0 = Y; b.moveTo(x0, y0); for (let s = 0; s < 6; s++) { x0 -= 9; y0 += (s % 2 ? -8 : 8); b.lineTo(x0, y0); } b.stroke(); b.fillStyle = 'rgba(255,243,106,.18)'; b.beginPath(); b.arc(X, Y + 4, w * 0.6, 0, 7); b.fill(); }
  };
  View.prototype.box = function (b, X, gy, t, e, lk) {   // 고양이 상자: 상자째 미끄러지기 (귀만 빼꼼)
    const w = 30, h = 20, wob = e ? Math.sin(t * 18) * 1.5 : 0;
    b.fillStyle = 'rgba(40,20,10,.3)'; b.fillRect(X - w / 2, gy - 1, w, 3);
    if (e && lk) { const ear = lk.pal.b || '#f2c79a'; b.fillStyle = '#2b2622'; b.fillRect(X - 8, gy - h - 7 + wob, 5, 7); b.fillRect(X + 3, gy - h - 7 + wob, 5, 7); b.fillStyle = ear; b.fillRect(X - 7, gy - h - 5 + wob, 3, 5); b.fillRect(X + 4, gy - h - 5 + wob, 3, 5); }
    b.fillStyle = '#c08a52'; b.fillRect(X - w / 2, gy - h + wob, w, h); b.fillStyle = '#a7743f'; b.fillRect(X - w / 2, gy - h + wob, w, 3); b.fillRect(X - 1, gy - h + wob, 2, h);
    b.fillStyle = '#d9a66a'; b.fillRect(X - w / 2 - 4, gy - h - 2 + wob, 8, 3); b.fillRect(X + w / 2 - 4, gy - h - 2 + wob, 8, 3);
    if (e) { b.fillStyle = '#2b2622'; b.font = 'bold 6px sans-serif'; b.textAlign = 'center'; b.fillText('FRAGILE', X, gy - 6 + wob); for (let q = 0; q < 4; q++) { b.fillStyle = 'rgba(230,200,160,' + (0.7 - q * 0.15) + ')'; b.fillRect(X - w / 2 - 6 - q * 7, gy - 3 - (q % 2) * 2, 5, 2); } }
  };
  View.prototype.fx = function (b, cam, dt) {
    const S = this.sim;
    this.parts = this.parts.filter((p) => (p.t += dt) < p.life);
    this.parts.forEach((p) => {
      const r = S.run[p.i], X = (r.x - cam) * U + 40, gy = this.gy(p.i);
      if (p.k === 'warn') { if (Math.floor(p.t * 10) % 2) return; b.fillStyle = p.buff ? '#7be08a' : '#ffcf3f'; b.beginPath(); b.moveTo(X, gy - 66); b.lineTo(X - 7, gy - 54); b.lineTo(X + 7, gy - 54); b.fill(); b.fillStyle = '#2b2622'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('!', X, gy - 56); }
      if (p.k === 'storm') { b.fillStyle = 'rgba(255,190,210,.22)'; b.beginPath(); b.ellipse(X, gy - 18, 30, 22, 0, 0, 7); b.fill(); for (let k = 0; k < 40; k++) { const a = p.t * 7 + k * 0.45, rr = 10 + (k % 6) * 4; b.fillStyle = k % 2 ? '#ffd1dc' : '#f39ab3'; b.fillRect(X + Math.cos(a) * rr, gy - 18 + Math.sin(a) * rr * 0.6, 3, 2); } b.fillStyle = 'rgba(250,190,210,.95)'; b.fillRect(X - 10, gy - 27, 20, 5); }
      if (p.k === 'breeze') { b.strokeStyle = 'rgba(160,240,170,.85)'; b.lineWidth = 1; for (let k = 0; k < 4; k++) { const y0 = gy - 8 - k * 7, x0 = X - 40 - ((p.t * 90 + k * 13) % 30); b.beginPath(); b.moveTo(x0, y0); b.quadraticCurveTo(x0 + 14, y0 - 4, x0 + 28, y0); b.stroke(); } for (let k = 0; k < 5; k++) { b.fillStyle = '#9be59f'; b.fillRect(X - 30 + ((p.t * 70 + k * 9) % 50), gy - 20 + k * 4, 2, 1); } }
      if (p.k === 'pop') { const k = p.t / p.life; b.fillStyle = 'rgba(255,255,255,' + (1 - k) + ')'; for (let q = 0; q < 8; q++) { const a = q * 0.785; b.fillRect(X + Math.cos(a) * k * 22, gy - 16 + Math.sin(a) * k * 14, 3, 3); } }
    });
  };
  View.prototype.hud = function (b, t, dt) {
    const S = this.sim;
    // 순위표 (왼쪽 위)
    const o = S.run.slice().sort((a, c) => (c.fin ? 1e9 - c.fin : c.x) - (a.fin ? 1e9 - a.fin : a.x));
    b.fillStyle = 'rgba(30,22,30,.78)'; b.fillRect(4, 4, 104, 8 + o.length * 13);
    o.forEach((r, k) => { const y = 16 + k * 13; b.fillStyle = LANE_COL[r.i]; b.fillRect(8, y - 8, 10, 10); b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText(String(r.i + 1), 13, y); b.textAlign = 'left'; b.fillStyle = r.i === this.me ? '#ffd23f' : '#fff'; b.font = 'bold 9px sans-serif'; b.fillText((k + 1) + '등 ' + this.names[r.i], 22, y);
      const ic = r.st ? C.MAPS[S.map].debuff.ic : r.ult && r.ult.ph === 'go' ? '★' : r.tired ? '💦' : ''; if (ic) { b.font = '9px sans-serif'; b.fillText(ic, 94, y); } });
    // 남은 거리 (오른쪽 위)
    const ref = this.me >= 0 ? S.run[this.me] : o[0];
    b.fillStyle = 'rgba(30,22,30,.72)'; b.fillRect(W - 72, 4, 68, 22); b.fillStyle = '#fff'; b.textAlign = 'right'; b.font = 'bold 13px sans-serif'; b.fillText(Math.max(0, Math.ceil(C.DIST - ref.x)) + 'm', W - 8, 18); b.font = 'bold 7px sans-serif'; b.fillStyle = '#d9cbe0'; b.fillText(this.me >= 0 ? '내 남은 거리' : '선두 남은 거리', W - 8, 24);
    // 진행 막대
    b.fillStyle = 'rgba(30,22,30,.6)'; b.fillRect(120, 6, 240, 5); S.run.forEach((r) => { b.fillStyle = LANE_COL[r.i]; b.fillRect(120 + (r.x / C.DIST) * 236, r.i === this.me ? 3 : 5, 3, r.i === this.me ? 11 : 7); });
    // 출발 카운트다운
    if (this.count != null && this.count > 0) { b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(0, 0, W, H); b.fillStyle = '#fff'; b.textAlign = 'center'; b.font = 'bold 54px sans-serif'; b.fillText(String(Math.ceil(this.count)), W / 2, H / 2 + 18); b.font = 'bold 12px sans-serif'; b.fillText(C.MAPS[S.map].n, W / 2, H / 2 + 40); }
    // 궁극기 컷인 (1초 안팎)
    if (this.cut) {
      const c = this.cut; c.t += dt; const k = c.t / C.ULT_CUTIN; if (k >= 1) this.cut = null; else {
        const slide = k < 0.18 ? k / 0.18 : k > 0.82 ? (1 - k) / 0.18 : 1, e = this.ent[c.i], lk = look(e.animal);
        const y0 = 70, hh = 64; b.save(); b.globalAlpha = Math.min(1, slide * 1.4);
        b.fillStyle = LANE_COL[c.i]; b.beginPath(); b.moveTo(-40 + slide * 40, y0); b.lineTo(W, y0 - 10); b.lineTo(W, y0 + hh - 10); b.lineTo(-40 + slide * 40, y0 + hh); b.fill();
        b.fillStyle = 'rgba(255,255,255,.25)'; for (let q = 0; q < 12; q++) b.fillRect((q * 47 + t * 400) % W, y0 + 6 + (q * 13) % (hh - 12), 30, 1);
        const fr = RIG.frames(e.animal, lk.rows, lk.pal, 'ready'), im = fr[0], sc = 4;
        b.drawImage(im, 40 - (1 - slide) * 80, y0 + hh / 2 - im.height * sc / 2 - 4, im.width * sc, im.height * sc);
        b.fillStyle = '#fff'; b.strokeStyle = '#2b2622'; b.lineWidth = 4; b.textAlign = 'left'; b.font = 'bold 22px sans-serif'; const tx = 150 + (1 - slide) * 60; b.strokeText(c.n, tx, y0 + 34); b.fillText(c.n, tx, y0 + 34);
        b.font = 'bold 9px sans-serif'; b.lineWidth = 3; const nm = this.nm(c.i) + ' 궁극기!'; b.strokeText(nm, tx, y0 + 48); b.fillText(nm, tx, y0 + 48); b.restore();
      }
    }
    // 스퍼트 배너
    const se = S.ev.find((e) => e.k === 'spurtall'); if (se && S.t - se.t < 1.6) { const k = (S.t - se.t) / 1.6; b.fillStyle = 'rgba(255,80,60,.85)'; b.fillRect(0, 98, W, 22); b.fillStyle = '#fff'; b.textAlign = 'center'; b.font = 'bold 14px sans-serif'; b.fillText('🔥 LAST SPURT 🔥', W / 2 + (1 - Math.min(1, k * 4)) * 200, 114); }
    // 중계 자막 (아래, 캐릭터를 가리지 않게 맨 아래 띠)
    while (!this.cap && this.capQ.length) { let q = this.capQ.shift(); if (typeof q === 'string') q = { s: q, t: S.t }; if (S.t - q.t > 2.2 && this.capQ.length) continue; if (q.k === 'lead' && q.i != null && S.leader !== q.i) continue; this.cap = { s: q.s, t: 0 }; }
    if (this.cap) { this.cap.t += dt; const life = this.capQ.length ? 1.3 : 2.2; if (this.cap.t > life) this.cap = null; else {
      b.fillStyle = 'rgba(20,14,22,.8)'; b.fillRect(0, H - 22, W, 22); b.fillStyle = '#e5484d'; b.fillRect(6, H - 17, 26, 12); b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'left'; b.fillText('LIVE', 9, H - 8); b.fillStyle = '#fff'; b.font = 'bold 12px sans-serif'; b.fillText(this.cap.s, 40, H - 7);
    } }
    // 사진 판정 플래시
    if (this.flash > 0) { this.flash -= dt; b.fillStyle = 'rgba(255,255,255,' + Math.max(0, this.flash * 2) + ')'; b.fillRect(0, 0, W, H); }
  };
  // 결과: 시상대 + 오늘의 명장면 (최고 역전 · 최악의 사고)
  View.prototype.highlights = function () {
    const S = this.sim, hist = this.rankHist || [];
    let best = null; S.run.forEach((r) => { let worst = 0; hist.forEach((h) => { if (h[r.i] > worst) worst = h[r.i]; }); const fin = S.order.indexOf(r.i) + 1, gain = worst - fin; if (gain > 0 && (!best || gain > best.g)) best = { i: r.i, g: gain, from: worst, to: fin }; });
    let bad = null; const stops = {}; S.ev.forEach((e) => { if (e.k === 'wx' || (e.k === 'mishap' && e.m === 'trip')) { const d = e.k === 'wx' ? e.dur : C.MISHAP.trip; if (!bad || d > bad.d) bad = { i: e.i, d, what: e.k === 'wx' ? e.ic + ' ' + e.n : '💫 꽈당' }; } });
    return { best, bad };
  };
  View.prototype.results = function (b, k) {
    const S = this.sim, o = S.order, hl = this.hl || (this.hl = this.highlights());
    b.fillStyle = 'rgba(25,16,28,' + Math.min(0.78, k * 1.5) + ')'; b.fillRect(0, 0, W, H);
    if (k < 0.15) return;
    b.textAlign = 'center'; b.fillStyle = '#ffd23f'; b.font = 'bold 14px sans-serif'; b.fillText('🏆 결과 · ' + C.MAPS[S.map].n, W / 2, 26);
    // 시상대 2-1-3
    const spots = [[1, W / 2, 70, '#ffd23f'], [2, W / 2 - 70, 50, '#d8dde6'], [3, W / 2 + 70, 36, '#e0a46a']];
    spots.forEach(([pl, x, h, col]) => {
      const i = o[pl - 1]; if (i == null) return; const base = 200;
      b.fillStyle = col; b.fillRect(x - 28, base - h, 56, h); b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(x - 28, base - h, 56, 3);
      b.fillStyle = '#2b2622'; b.font = 'bold 16px sans-serif'; b.fillText(String(pl), x, base - h + 20);
      const e = this.ent[i], lk = look(e.animal), fr = RIG.frames(e.animal, lk.rows, lk.pal, pl === 1 ? 'win' : 'ready'), im = fr[Math.floor(this.sim.t * 6) % fr.length], sc = 2;
      const hop = pl === 1 ? Math.abs(Math.sin(k * 30)) * 4 : 0;
      b.drawImage(im, x - im.width * sc / 2, base - h - (fr.P.bot + 5) * sc - hop, im.width * sc, im.height * sc);
      b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.fillText(this.names[i], x, base + 12);
    });
    b.textAlign = 'left'; b.font = 'bold 9px sans-serif';
    if (hl.best) { b.fillStyle = '#9be59f'; b.fillText('🚀 최고 역전: ' + this.nm(hl.best.i) + ' (' + hl.best.from + '등 → ' + hl.best.to + '등)', 30, 236); }
    if (hl.bad) { b.fillStyle = '#ff9aa8'; b.fillText('😵 최악의 사고: ' + this.nm(hl.bad.i) + ' · ' + hl.bad.what, 30, 250); }
  };
  root.EB_CHAMPVIEW = { View, W, H, U, LANE_COL };
})(window);
