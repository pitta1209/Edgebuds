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
    { m: 760, k: 'bridge' }, { m: 1050, k: 'bigtree' }, { m: 'DIST', k: 'goal' }
  ];

  // ----- 맵 테마: 벚꽃 강변 -----
  function sakuraBack(b, cam, t, dt) {
    const S = this.sim, me = this;
    // 1) 하늘: 노을
    const g = b.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, '#3e3060'); g.addColorStop(0.45, '#b9607a'); g.addColorStop(0.8, '#f0997a'); g.addColorStop(1, '#ffc98f'); b.fillStyle = g; b.fillRect(0, 0, W, 110);
    b.fillStyle = 'rgba(255,230,180,.85)'; b.beginPath(); b.arc(360 - cam * 0.02 % 40, 82, 16, 0, 7); b.fill();
    for (let i = 0; i < 4; i++) { const cx = ((i * 170 - cam * U * 0.04 - t * 3) % 680 + 680) % 680 - 100; b.fillStyle = 'rgba(255,214,200,.35)'; b.fillRect(cx, 22 + i * 9, 60, 3); b.fillRect(cx + 10, 19 + i * 9, 34, 3); }
    // 2) 원경
    strip(b, this.L.far, cam, 0.12, 52);
    // 3) 중경: 강 + 건너편 벚나무 (+ 돌다리)
    strip(b, this.L.mid, cam, 0.35, 92);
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
      const X = ((p.m === 'DIST' ? C.DIST : p.m) - cam) * U + 40; if (X < -120 || X > W + 120) return;
      if (p.k === 'stall') me.stall(b, X, 160, p.c);
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'bigtree') me.bigtree(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164);
    });
  }
  function sakuraNear(b, cam, t, dt) {
    const me = this;
    for (let i = 0; i < 6; i++) { const X = Math.floor((i * 170 - cam * U * 1.6) % 1020 + 1020) % 1020 - 120; me.branch(b, X, 0, i); }
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 260 + 90 - cam * U * 1.9) % 1040 + 1040) % 1040 - 120; b.fillStyle = '#3d2c28'; b.fillRect(X, 238, 5, 32); b.fillStyle = '#ff9f6b'; b.fillRect(X - 3, 238, 11, 9); b.fillStyle = '#ffe1a8'; b.fillRect(X - 1, 240, 7, 5); }
    for (let i = 0; i < 26; i++) { const X = ((i * 37 - t * 40 - cam * U * 1.2) % (W + 40) + W + 40) % (W + 40) - 20, Y = (i * 23 + t * 22 + Math.sin(t * 2 + i) * 6) % H; b.fillStyle = i % 3 ? '#fbd0dc' : '#f3a6bb'; b.fillRect(X, Y, 2, 1); b.fillRect(X + 1, Y + 1, 1, 1); }
  }
  // ----- 1.24 코스 구간: 출발 · 중반 · 결승마다 분위기를 바꾸고, 맵마다 큰 랜드마크 5개 -----
  // 구간 색: [중반, 결승] — 하늘·원경에만 은은하게
  const ZONE = {
    sakura: ['rgba(255,140,90,.16)', 'rgba(255,90,120,.2)'], neon: ['rgba(80,40,160,.18)', 'rgba(255,60,160,.16)'], aurora: ['rgba(60,200,160,.14)', 'rgba(170,90,255,.18)'],
    desert: ['rgba(255,150,60,.16)', 'rgba(200,80,40,.18)'], lava: ['rgba(255,80,30,.16)', 'rgba(255,40,20,.2)'], reef: ['rgba(20,60,140,.18)', 'rgba(120,60,200,.16)'],
    sky: ['rgba(255,190,140,.18)', 'rgba(255,140,190,.18)'], ghost: ['rgba(60,200,140,.14)', 'rgba(160,60,200,.18)'], moon: ['rgba(60,80,160,.16)', 'rgba(255,200,120,.12)'],
    candy: ['rgba(255,140,200,.16)', 'rgba(140,200,255,.16)'], shroom: ['rgba(60,200,200,.14)', 'rgba(200,120,255,.18)'], clock: ['rgba(255,120,60,.18)', 'rgba(120,60,160,.2)']
  };
  const BUNT = { sakura: ['#ff8fb3', '#fff', '#ffd23f'], neon: ['#ff4fa3', '#3ff0ff', '#ffe14f'], aurora: ['#e5484d', '#3b82f6', '#ffd23f'], desert: ['#c2410c', '#0e7490', '#ca8a04'], lava: ['#ff6a2a', '#2a1a1e', '#ffcf3f'], reef: ['#ff7f8a', '#5ee6c0', '#ffb14f'], sky: ['#ff8a8a', '#8ac6ff', '#fff08a'], ghost: ['#7a5aa0', '#9dffbe', '#ff7ab8'], moon: ['#e5e8ee', '#ff6fa8', '#6fd3ff'], candy: ['#ff6fa8', '#6fd3ff', '#ffd23f'], shroom: ['#6fffe0', '#c58bff', '#ff8ad6'], clock: ['#c99a4a', '#7a4a34', '#ffcf7a'] };
  function courseDeco(b, cam, t) {
    const S = this.sim, map = S.map, me = this, pr = Math.max(0, Math.min(1, (cam + 120) / C.DIST));
    // 구간 색: 0.33부터 중반색, 0.7부터 결승색으로 천천히
    const Z = ZONE[map]; if (Z) { const a = Math.max(0, Math.min(1, (pr - 0.28) / 0.15)), c = Math.max(0, Math.min(1, (pr - 0.66) / 0.12)); b.save(); if (a > 0) { b.globalAlpha = a * (1 - c); b.fillStyle = Z[0]; b.fillRect(0, 0, W, 132); } if (c > 0) { b.globalAlpha = c; b.fillStyle = Z[1]; b.fillRect(0, 0, W, 132); } b.restore(); }
    // 랜드마크
    (LANDMARK[map] || []).forEach(([m, fn]) => { const X = (m - cam) * U + 40; if (X < -160 || X > W + 160) return; fn.call(me, b, Math.round(X), 160, t); });
    // 결승 구간: 깃발 줄 + 응원 현수막
    const bc = BUNT[map] || BUNT.sakura;
    for (let m = C.DIST - 300; m < C.DIST + 60; m += 36) { const X = (m - cam) * U + 40; if (X < -80 || X > W + 80) continue; const X2 = X + 36 * U;
      b.strokeStyle = 'rgba(60,40,40,.6)'; b.beginPath(); b.moveTo(X, 104); b.quadraticCurveTo((X + X2) / 2, 116, X2, 104); b.stroke();
      for (let k = 1; k < 8; k++) { const f = k / 8, fx = X + (X2 - X) * f, fy = 104 + Math.sin(f * Math.PI) * 12 * 0.5 + 1 + Math.sin(t * 4 + k) * 0.6; b.fillStyle = bc[(k + Math.round(m)) % bc.length]; b.beginPath(); b.moveTo(fx - 3, fy); b.lineTo(fx + 3, fy); b.lineTo(fx, fy + 7); b.fill(); } }
    { const X = (C.DIST - 230 - cam) * U + 40; if (X > -120 && X < W + 120) { b.fillStyle = '#3a2a24'; b.fillRect(X - 50, 136, 2, 24); b.fillRect(X + 48, 136, 2, 24); b.fillStyle = bc[0]; b.fillRect(X - 52, 124, 104, 14); b.fillStyle = '#fff'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillText('🏁 마지막 직선!', X, 134); } }
  }
  const sh = (b, x, y, w) => { b.fillStyle = 'rgba(0,0,0,.22)'; b.beginPath(); b.ellipse(x, y, w, 3, 0, 0, 7); b.fill(); };
  const LANDMARK = {
    sakura: [
      [180, function (b, X, gy) { sh(b, X, gy, 44); b.fillStyle = '#c0392b'; b.fillRect(X - 32, gy - 70, 7, 70); b.fillRect(X + 25, gy - 70, 7, 70); b.fillStyle = '#e5533a'; b.fillRect(X - 44, gy - 78, 88, 8); b.fillStyle = '#2b1a16'; b.fillRect(X - 48, gy - 84, 96, 6); b.fillStyle = '#c0392b'; b.fillRect(X - 36, gy - 62, 72, 5); b.fillStyle = '#ffe9a8'; b.fillRect(X - 8, gy - 70, 16, 8); }],   // 신사 문
      [380, function (b, X, gy, t) { sh(b, X, gy + 2, 56); b.fillStyle = '#5aa0c8'; b.beginPath(); b.ellipse(X, gy - 4, 54, 9, 0, 0, 7); b.fill(); b.fillStyle = '#8fd0ec'; b.beginPath(); b.ellipse(X - 6, gy - 6, 40, 5, 0, 0, 7); b.fill(); [[-30, '#ff8fb3'], [10, '#fff'], [34, '#ff8fb3']].forEach(([dx, c]) => { b.fillStyle = '#3f8a3a'; b.beginPath(); b.ellipse(X + dx, gy - 4, 7, 3, 0, 0, 7); b.fill(); b.fillStyle = c; b.fillRect(X + dx - 2, gy - 8, 4, 4); }); const kx = X + Math.sin(t) * 30; b.fillStyle = '#ff8a3d'; b.fillRect(kx, gy - 5, 6, 2); b.strokeStyle = 'rgba(255,255,255,.6)'; b.beginPath(); b.ellipse(X + 20, gy - 4, 6 + (t * 6) % 10, 2, 0, 0, 7); b.stroke(); }],   // 잉어 연못
      [560, function (b, X, gy, t) { sh(b, X, gy, 50); b.fillStyle = '#7a4a2a'; b.fillRect(X - 46, gy - 22, 92, 22); b.fillStyle = '#a8683e'; b.fillRect(X - 48, gy - 24, 96, 4); b.fillStyle = '#c0392b'; b.fillRect(X - 46, gy - 70, 4, 48); b.fillRect(X + 42, gy - 70, 4, 48); b.fillStyle = '#e5533a'; b.beginPath(); b.moveTo(X - 54, gy - 70); b.lineTo(X, gy - 88); b.lineTo(X + 54, gy - 70); b.fill(); for (let k = 0; k < 2; k++) { const bx = X - 18 + k * 36, bh = Math.abs(Math.sin(t * 8 + k)) * 3; b.fillStyle = '#8a4a2a'; b.beginPath(); b.ellipse(bx, gy - 30 - bh, 9, 8, 0, 0, 7); b.fill(); b.fillStyle = '#f2e0c8'; b.beginPath(); b.ellipse(bx, gy - 36 - bh, 9, 3, 0, 0, 7); b.fill(); } b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText('둥! 둥!', X, gy - 50 - Math.abs(Math.sin(t * 8)) * 3); }],   // 축제 북 무대
      [760, function (b, X, gy, t) { sh(b, X, gy, 22); b.fillStyle = '#5a4a42'; b.fillRect(X - 10, gy - 12, 20, 12); b.fillStyle = '#7a6a60'; b.fillRect(X - 14, gy - 16, 28, 4); b.fillRect(X - 6, gy - 40, 12, 24); b.fillStyle = '#ffd27a'; b.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3; b.fillRect(X - 4, gy - 36, 8, 8); b.globalAlpha = 1; b.fillStyle = '#5a4a42'; b.beginPath(); b.moveTo(X - 16, gy - 40); b.lineTo(X, gy - 52); b.lineTo(X + 16, gy - 40); b.fill(); }],   // 돌 등롱
      [940, function (b, X, gy, t) { for (let k = 0; k < 5; k++) { const x = X - 60 + k * 30; b.fillStyle = '#5a3a2a'; b.fillRect(x, gy - 50, 4, 50); } b.fillStyle = 'rgba(255,170,200,.9)'; for (let k = 0; k < 14; k++) { b.beginPath(); b.arc(X - 66 + k * 10, gy - 56 - Math.sin(k * 0.8) * 6, 12, 0, 7); b.fill(); } b.fillStyle = 'rgba(255,220,235,.9)'; for (let k = 0; k < 10; k++) { b.beginPath(); b.arc(X - 60 + k * 13, gy - 64 - Math.cos(k) * 4, 6, 0, 7); b.fill(); } for (let k = 0; k < 6; k++) { const ph = (t * 0.5 + k / 6) % 1; b.fillStyle = '#ffc2d6'; b.fillRect(X - 60 + k * 22 + Math.sin(t + k) * 6, gy - 50 + ph * 50, 2, 2); } }]   // 벚꽃 터널
    ],
    neon: [
      [180, function (b, X, gy) { sh(b, X, gy, 30); b.fillStyle = '#f4f4f8'; b.fillRect(X - 34, gy - 46, 68, 46); b.fillStyle = '#3ff0ff'; b.fillRect(X - 34, gy - 50, 68, 6); b.fillStyle = '#ff4fa3'; b.fillRect(X - 34, gy - 44, 68, 3); b.fillStyle = '#bfe8ff'; b.fillRect(X - 30, gy - 36, 40, 30); b.fillStyle = '#ffe36b'; for (let k = 0; k < 3; k++) b.fillRect(X - 28 + k * 13, gy - 30, 8, 10); b.fillStyle = '#5a5a6a'; b.fillRect(X + 14, gy - 34, 16, 34); b.fillStyle = 'rgba(255,255,220,.25)'; b.fillRect(X - 40, gy - 4, 80, 8); }],   // 24시 편의점
      [380, function (b, X, gy, t) { sh(b, X, gy, 34); b.fillStyle = '#1a1830'; b.fillRect(X - 6, gy - 100, 12, 100); b.fillStyle = '#100e1e'; b.fillRect(X - 50, gy - 110, 100, 56); const c = ['#ff4fa3', '#3ff0ff', '#ffe14f', '#5dff9a'][Math.floor(t) % 4]; b.fillStyle = c; b.globalAlpha = 0.85; b.fillRect(X - 46, gy - 106, 92, 48); b.globalAlpha = 1; b.fillStyle = '#100e1e'; b.font = 'bold 12px sans-serif'; b.textAlign = 'center'; b.fillText(['응원해요!', '♥ ♥ ♥', 'GO GO!', '역전 가즈아'][Math.floor(t) % 4], X, gy - 78); }],   // 광장 대형 전광판
      [560, function (b, X, gy, t) { b.fillStyle = '#3a3552'; b.fillRect(X - 70, gy - 90, 140, 12); b.fillStyle = '#4a4466'; b.fillRect(X - 70, gy - 92, 140, 3); for (const dx of [-60, 52]) { b.fillStyle = '#2a2540'; b.fillRect(X + dx, gy - 80, 10, 80); } const cx = ((t * 90) % 300) - 150; b.fillStyle = '#e5484d'; b.fillRect(X + cx, gy - 102, 20, 10); b.fillStyle = '#ffe36b'; b.fillRect(X + cx + 18, gy - 98, 3, 2); b.fillStyle = '#3ff0ff'; for (let k = 0; k < 6; k++) b.fillRect(X - 66 + k * 24, gy - 79, 8, 2); }],   // 고가도로
      [760, function (b, X, gy) { sh(b, X, gy, 30); b.fillStyle = '#2a2540'; b.fillRect(X - 30, gy - 30, 60, 30); b.fillStyle = '#14121f'; b.fillRect(X - 22, gy - 24, 44, 24); b.fillStyle = '#3ff0ff'; b.fillRect(X - 30, gy - 40, 60, 10); b.fillStyle = '#100e1e'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText('지하철', X, gy - 32); b.fillStyle = '#4a4466'; for (let k = 0; k < 4; k++) b.fillRect(X - 20, gy - 20 + k * 5, 40, 1); }],   // 지하철 입구
      [940, function (b, X, gy, t) { for (let k = 0; k < 5; k++) { const x = X - 70 + k * 35, c = ['#ff4fa3', '#3ff0ff', '#ffe14f', '#8a7bff', '#5dff9a'][(k + Math.floor(t * 3)) % 5]; b.strokeStyle = c; b.lineWidth = 3; b.beginPath(); b.arc(x, gy, 40, Math.PI, 0); b.stroke(); b.lineWidth = 1; } }]   // 네온 아치 터널
    ],
    aurora: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 40); b.fillStyle = '#7a5a3a'; b.fillRect(X - 36, gy - 34, 72, 34); for (let k = 0; k < 6; k++) { b.fillStyle = k % 2 ? '#6a4a2e' : '#8a6a46'; b.fillRect(X - 36, gy - 34 + k * 6, 72, 3); } b.fillStyle = '#f4f9ff'; b.beginPath(); b.moveTo(X - 44, gy - 32); b.lineTo(X, gy - 58); b.lineTo(X + 44, gy - 32); b.fill(); b.fillStyle = '#ffd27a'; b.fillRect(X - 24, gy - 26, 10, 10); b.fillRect(X + 12, gy - 26, 10, 10); b.fillStyle = '#5a3a22'; b.fillRect(X - 6, gy - 22, 12, 22); b.fillStyle = '#5a4a42'; b.fillRect(X + 20, gy - 66, 8, 16); for (let k = 0; k < 3; k++) { const ph = (t * 0.5 + k / 3) % 1; b.fillStyle = 'rgba(230,240,250,' + (0.7 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 24 + ph * 8, gy - 70 - ph * 30, 3 + ph * 6, 0, 7); b.fill(); } }],   // 통나무 오두막
      [380, function (b, X, gy) { sh(b, X, gy, 50); b.fillStyle = '#bfe3ff'; b.beginPath(); b.arc(X, gy, 50, Math.PI, 0); b.fill(); b.fillStyle = '#1e3a5a'; b.beginPath(); b.arc(X, gy, 28, Math.PI, 0); b.fill(); b.fillStyle = '#e8f6ff'; for (let k = 0; k < 7; k++) { b.beginPath(); b.moveTo(X - 26 + k * 9, gy - 26 + Math.abs(k - 3) * 3); b.lineTo(X - 22 + k * 9, gy - 14 + Math.abs(k - 3) * 3); b.lineTo(X - 18 + k * 9, gy - 26 + Math.abs(k - 3) * 3); b.fill(); } b.fillStyle = 'rgba(255,255,255,.7)'; b.fillRect(X - 40, gy - 36, 6, 2); }],   // 얼음 동굴
      [560, function (b, X, gy, t) { sh(b, X, gy, 50); const c = ['#d6f0ff', '#bfe3ff']; [[-40, 60, 14], [-16, 84, 16], [14, 96, 18], [42, 66, 14]].forEach(([dx, h, w], k) => { b.fillStyle = c[k % 2]; b.fillRect(X + dx - w / 2, gy - h, w, h); b.beginPath(); b.moveTo(X + dx - w / 2 - 2, gy - h); b.lineTo(X + dx, gy - h - 14); b.lineTo(X + dx + w / 2 + 2, gy - h); b.fill(); b.fillStyle = 'rgba(80,140,200,.5)'; b.fillRect(X + dx - 3, gy - h + 12, 6, 8); }); b.fillStyle = 'rgba(255,255,255,' + Math.abs(Math.sin(t * 2)) + ')'; b.fillRect(X + 13, gy - 116, 2, 6); }],   // 얼음 성
      [760, function (b, X, gy) { b.fillStyle = '#6e4a32'; b.fillRect(X - 70, gy - 34, 140, 6); for (let k = 0; k < 8; k++) b.fillRect(X - 66 + k * 19, gy - 34, 3, 34); b.fillStyle = '#f4f9ff'; b.fillRect(X - 72, gy - 38, 144, 4); for (let k = 0; k < 6; k++) { b.fillStyle = '#bfe3ff'; b.fillRect(X - 60 + k * 24, gy - 28, 2, 6 + (k % 3) * 3); } }],   // 눈 덮인 나무다리
      [940, function (b, X, gy, t) { sh(b, X, gy, 30); b.fillStyle = '#5a3a22'; b.fillRect(X - 30, gy - 8, 60, 8); b.fillStyle = '#c0392b'; b.fillRect(X - 26, gy - 20, 52, 12); b.fillStyle = '#ffd23f'; b.fillRect(X - 26, gy - 22, 52, 2); b.strokeStyle = '#5a3a22'; b.beginPath(); b.moveTo(X + 26, gy - 4); b.quadraticCurveTo(X + 40, gy - 4, X + 38, gy - 18); b.stroke(); b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText('썰매 정류장', X, gy - 30); for (let k = 0; k < 3; k++) { b.fillStyle = ['#e5484d', '#3b82f6', '#ffd23f'][k]; const w = Math.sin(t * 6 + k) * 2; b.fillRect(X - 40 + k * 4, gy - 50 + k * 5, 1, 50 - k * 5); b.fillRect(X - 39 + k * 4, gy - 50 + k * 5, 8 + w, 4); } }]   // 썰매 정류장
    ],
    desert: [
      [180, function (b, X, gy) { sh(b, X, gy, 46); b.fillStyle = '#c9944e'; b.beginPath(); b.moveTo(X - 46, gy); b.lineTo(X, gy - 62); b.lineTo(X + 46, gy); b.fill(); b.fillStyle = '#a8763a'; b.beginPath(); b.moveTo(X, gy - 62); b.lineTo(X + 46, gy); b.lineTo(X + 8, gy); b.fill(); b.fillStyle = '#8a5e2c'; for (let k = 1; k < 6; k++) b.fillRect(X - 46 + k * 8, gy - k * 10, 92 - k * 16, 1); b.fillStyle = '#3a2410'; b.fillRect(X - 5, gy - 12, 10, 12); }],
      [380, function (b, X, gy, t) { sh(b, X, gy, 34); b.fillStyle = '#d8b070'; for (const dx of [-30, -10, 10, 30]) { const h = dx === 10 ? 34 : 58; b.fillRect(X + dx - 5, gy - h, 10, h); b.fillStyle = '#b89050'; b.fillRect(X + dx - 5, gy - h, 3, h); b.fillStyle = '#d8b070'; } b.fillStyle = '#e8c890'; b.fillRect(X - 38, gy - 64, 40, 6); b.fillStyle = '#c9a060'; b.fillRect(X + 14, gy - 4, 26, 4); }],
      [560, function (b, X, gy, t) { sh(b, X, gy + 2, 60); b.fillStyle = '#4aa8d8'; b.beginPath(); b.ellipse(X, gy - 2, 50, 7, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(255,255,255,.5)'; b.fillRect(X - 20 + Math.round(Math.sin(t * 2) * 6), gy - 4, 12, 1); for (const dx of [-54, 50]) { b.fillStyle = '#7a5230'; for (let k = 0; k < 9; k++) b.fillRect(X + dx + (k > 4 ? 1 : 0), gy - 8 - k * 6, 5, 6); b.fillStyle = '#3f8a3a'; const sw = Math.round(Math.sin(t * 1.5 + dx) * 2); for (const a of [-1, 1]) { b.fillRect(X + dx + 2 + a * 4 + (a > 0 ? 0 : -14) + sw, gy - 62, 16, 4); b.fillRect(X + dx + 2 + a * 10 + (a > 0 ? 6 : -14) + sw, gy - 58, 8, 4); } } }],
      [760, function (b, X, gy) { sh(b, X, gy, 26); b.fillStyle = '#e8dcc0'; b.fillRect(X - 36, gy - 6, 30, 6); b.beginPath(); b.arc(X + 14, gy - 10, 10, 0, 7); b.fill(); b.fillStyle = '#3a2a1a'; b.fillRect(X + 9, gy - 13, 4, 4); b.fillRect(X + 17, gy - 13, 4, 4); for (let k = 0; k < 4; k++) { b.fillStyle = '#e8dcc0'; b.fillRect(X - 34 + k * 8, gy - 14, 3, 8); } }],
      [940, function (b, X, gy, t) { sh(b, X, gy, 22); b.fillStyle = '#4a8a3a'; b.fillRect(X - 6, gy - 54, 12, 54); b.fillRect(X - 22, gy - 34, 8, 16); b.fillRect(X - 22, gy - 22, 16, 6); b.fillRect(X + 14, gy - 42, 8, 18); b.fillRect(X + 6, gy - 28, 16, 6); b.fillStyle = '#2f6a2a'; b.fillRect(X + 2, gy - 54, 4, 54); b.fillStyle = '#ff6fa0'; b.fillRect(X - 3, gy - 58, 6, 4); }]
    ],
    lava: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 50); b.fillStyle = '#3a2228'; b.beginPath(); b.moveTo(X - 50, gy); b.lineTo(X - 12, gy - 70); b.lineTo(X + 12, gy - 70); b.lineTo(X + 50, gy); b.fill(); b.fillStyle = '#ff7a1a'; b.fillRect(X - 12, gy - 72, 24, 4); b.fillStyle = '#ffcf3a'; for (let k = 0; k < 4; k++) { const y = (t * 30 + k * 18) % 60; b.fillRect(X - 3 + ((k * 7) % 9) - 4, gy - 72 - y, 3, 3); } b.fillStyle = '#ff5a1a'; b.fillRect(X - 3, gy - 68, 5, 40); b.fillRect(X - 6, gy - 30, 8, 30); }],
      [380, function (b, X, gy) { sh(b, X, gy, 40); b.fillStyle = '#2a1a20'; for (const [dx, h] of [[-30, 40], [-12, 64], [8, 52], [26, 30]]) { b.beginPath(); b.moveTo(X + dx - 10, gy); b.lineTo(X + dx, gy - h); b.lineTo(X + dx + 10, gy); b.fill(); } b.fillStyle = '#ff5a1a'; b.fillRect(X - 13, gy - 40, 2, 30); b.fillRect(X + 7, gy - 30, 2, 22); }],
      [560, function (b, X, gy, t) { b.fillStyle = '#4a3036'; b.fillRect(X - 70, gy - 40, 140, 8); for (let k = 0; k < 7; k++) b.fillRect(X - 66 + k * 22, gy - 34, 4, 10); b.fillStyle = '#6a4a50'; b.fillRect(X - 70, gy - 42, 140, 2); b.fillStyle = '#3a2228'; b.fillRect(X - 66, gy - 32, 8, 32); b.fillRect(X + 58, gy - 32, 8, 32); b.fillStyle = 'rgba(255,140,40,' + (0.35 + 0.15 * Math.sin(t * 3)) + ')'; b.fillRect(X - 58, gy - 6, 116, 6); }],
      [760, function (b, X, gy, t) { sh(b, X, gy, 22); b.fillStyle = '#5a5a62'; b.fillRect(X - 3, gy - 50, 6, 50); b.fillStyle = '#c0392b'; b.fillRect(X + 3, gy - 50, 26, 16); b.fillStyle = '#ffd23f'; b.fillRect(X + 10, gy - 46, 12, 8); b.fillStyle = '#2a1a20'; b.fillRect(X + 13, gy - 44, 6, 4); }],
      [940, function (b, X, gy, t) { for (let k = 0; k < 3; k++) { const x = X - 50 + k * 50, hh = 20 + ((t * 2 + k) % 1.5) * 30; b.fillStyle = '#2a1a20'; b.fillRect(x - 10, gy - 6, 20, 6); b.fillStyle = 'rgba(255,120,30,.9)'; b.fillRect(x - 3, gy - 6 - hh, 6, hh); b.fillStyle = '#ffd23f'; b.fillRect(x - 1, gy - 6 - hh, 2, hh * 0.6); } }]
    ],
    reef: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 44); b.fillStyle = '#5a4a3a'; b.fillRect(X - 44, gy - 26, 88, 20); b.beginPath(); b.moveTo(X - 44, gy - 26); b.lineTo(X - 30, gy - 40); b.lineTo(X + 30, gy - 40); b.lineTo(X + 44, gy - 26); b.fill(); b.fillStyle = '#3a2e24'; b.fillRect(X - 14, gy - 34, 4, 28); b.fillRect(X + 10, gy - 34, 4, 28); b.fillStyle = '#ffd23f'; b.fillRect(X + 18, gy - 12, 10, 6); b.fillStyle = 'rgba(200,240,255,.6)'; const y = (t * 18) % 40; b.fillRect(X + 20, gy - 20 - y, 3, 3); }],
      [380, function (b, X, gy, t) { for (const [dx, c, h] of [[-36, '#ff6f8a', 44], [-12, '#ffa14f', 58], [14, '#b46fff', 40], [36, '#ff6f8a', 30]]) { b.fillStyle = c; b.fillRect(X + dx - 3, gy - h, 6, h); const sw = Math.round(Math.sin(t * 1.4 + dx) * 2); b.fillRect(X + dx - 10 + sw, gy - h * 0.7, 7, 4); b.fillRect(X + dx + 3 + sw, gy - h * 0.5, 7, 4); b.fillRect(X + dx - 7 + sw, gy - h * 0.7 - 10, 4, 10); } }],
      [560, function (b, X, gy, t) { sh(b, X, gy, 30); b.fillStyle = '#e8b0c8'; b.beginPath(); b.arc(X, gy - 6, 28, Math.PI, 0); b.fill(); b.fillStyle = '#c88aa8'; for (let k = -3; k <= 3; k++) b.fillRect(X + k * 8, gy - 32 + Math.abs(k) * 4, 2, 26 - Math.abs(k) * 4); const o = Math.max(0, Math.sin(t * 0.8)) * 8; b.fillStyle = '#f4f4ff'; b.beginPath(); b.arc(X, gy - 8 - o, 6, 0, 7); b.fill(); }],
      [760, function (b, X, gy, t) { for (let k = 0; k < 6; k++) { const x = X - 50 + k * 20, sw = Math.sin(t * 1.2 + k) * 6; b.strokeStyle = k % 2 ? '#3f9a5a' : '#2f7a4a'; b.lineWidth = 4; b.beginPath(); b.moveTo(x, gy); b.quadraticCurveTo(x + sw, gy - 40, x + sw * 1.5, gy - 70 - (k % 3) * 8); b.stroke(); } }],
      [940, function (b, X, gy, t) { sh(b, X, gy, 26); b.fillStyle = '#6a5a4a'; b.fillRect(X - 20, gy - 30, 40, 30); b.fillStyle = '#8a7a64'; b.fillRect(X - 24, gy - 34, 48, 6); b.fillStyle = '#4aa8d8'; b.fillRect(X - 12, gy - 22, 24, 14); b.fillStyle = '#ffd23f'; b.fillRect(X - 3, gy - 46, 6, 12); b.fillStyle = 'rgba(200,240,255,.7)'; for (let k = 0; k < 3; k++) b.fillRect(X - 2 + k * 3, gy - 50 - ((t * 20 + k * 12) % 36), 2, 2); }]
    ],
    sky: [
      [180, function (b, X, gy, t) { const f = Math.round(Math.sin(t) * 3); b.fillStyle = '#8a6a4a'; b.beginPath(); b.moveTo(X - 40, gy - 20 + f); b.lineTo(X + 40, gy - 20 + f); b.lineTo(X, gy + 10 + f); b.fill(); b.fillStyle = '#5ab04a'; b.fillRect(X - 42, gy - 24 + f, 84, 6); b.fillStyle = '#f4f4f8'; b.fillRect(X - 14, gy - 48 + f, 28, 24); b.fillStyle = '#e5533a'; b.beginPath(); b.moveTo(X - 18, gy - 48 + f); b.lineTo(X, gy - 62 + f); b.lineTo(X + 18, gy - 48 + f); b.fill(); }],
      [380, function (b, X, gy, t) { sh(b, X, gy, 16); b.fillStyle = '#e8e0d0'; b.fillRect(X - 5, gy - 70, 10, 70); b.save(); b.translate(X, gy - 70); b.rotate(t * 1.5); b.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { b.rotate(2.094); b.fillRect(-2, 0, 4, 34); } b.restore(); b.fillStyle = '#c0392b'; b.fillRect(X - 3, gy - 73, 6, 6); }],
      [560, function (b, X, gy, t) { const f = Math.round(Math.sin(t * 0.9) * 4); b.fillStyle = '#ff6f6f'; b.beginPath(); b.arc(X, gy - 80 + f, 22, 0, 7); b.fill(); b.fillStyle = '#ffd23f'; b.fillRect(X - 4, gy - 102 + f, 8, 44); b.strokeStyle = '#6a4a2a'; b.lineWidth = 1; b.beginPath(); b.moveTo(X - 14, gy - 64 + f); b.lineTo(X - 8, gy - 44 + f); b.moveTo(X + 14, gy - 64 + f); b.lineTo(X + 8, gy - 44 + f); b.stroke(); b.fillStyle = '#8a5a2a'; b.fillRect(X - 9, gy - 44 + f, 18, 10); }],
      [760, function (b, X, gy) { for (let k = 0; k < 5; k++) { b.fillStyle = '#fff'; b.beginPath(); b.arc(X - 50 + k * 25, gy - 8 - (k % 2) * 8, 16, 0, 7); b.fill(); } b.fillStyle = '#dde8f4'; b.fillRect(X - 60, gy - 6, 120, 6); }],
      [940, function (b, X, gy, t) { b.fillStyle = '#ffd23f'; for (let k = 0; k < 4; k++) { const x = X - 45 + k * 30, y = gy - 50 - Math.round(Math.sin(t * 2 + k) * 6); b.beginPath(); b.moveTo(x, y - 8); b.lineTo(x + 3, y - 2); b.lineTo(x + 9, y - 2); b.lineTo(x + 4, y + 2); b.lineTo(x + 6, y + 8); b.lineTo(x, y + 4); b.lineTo(x - 6, y + 8); b.lineTo(x - 4, y + 2); b.lineTo(x - 9, y - 2); b.lineTo(x - 3, y - 2); b.fill(); } }]
    ],
    ghost: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 44); b.fillStyle = '#3a2a4a'; b.fillRect(X - 6, gy - 80, 12, 80); b.strokeStyle = '#5a4a6a'; b.lineWidth = 3; b.beginPath(); b.arc(X, gy - 80, 40, 0, 7); b.stroke(); for (let k = 0; k < 6; k++) { const a = t * 0.6 + k * 1.047; b.fillStyle = ['#8a5aff', '#5adfa0', '#ff8a3a'][k % 3]; b.fillRect(X + Math.cos(a) * 40 - 5, gy - 80 + Math.sin(a) * 40, 10, 8); } }],
      [380, function (b, X, gy, t) { sh(b, X, gy, 30); b.fillStyle = '#4a3a5a'; b.fillRect(X - 30, gy - 40, 60, 40); b.fillStyle = '#2a1a3a'; b.beginPath(); b.moveTo(X - 36, gy - 40); b.lineTo(X, gy - 66); b.lineTo(X + 36, gy - 40); b.fill(); b.fillStyle = Math.sin(t * 5) > 0.6 ? '#ffe14f' : '#6a5a3a'; b.fillRect(X - 18, gy - 30, 10, 10); b.fillRect(X + 8, gy - 30, 10, 10); b.fillStyle = '#1a1020'; b.fillRect(X - 6, gy - 16, 12, 16); }],
      [560, function (b, X, gy, t) { for (let k = 0; k < 3; k++) { const x = X - 40 + k * 40, y = gy - 50 - Math.round(Math.sin(t * 1.6 + k * 2) * 8); b.globalAlpha = 0.75; b.fillStyle = '#f0eefc'; b.beginPath(); b.arc(x, y, 10, Math.PI, 0); b.fill(); b.fillRect(x - 10, y, 20, 10); b.globalAlpha = 1; b.fillStyle = '#2a1a3a'; b.fillRect(x - 5, y - 3, 3, 3); b.fillRect(x + 2, y - 3, 3, 3); } }],
      [760, function (b, X, gy, t) { sh(b, X, gy, 20); b.fillStyle = '#ff8a2a'; b.beginPath(); b.ellipse(X, gy - 14, 20, 14, 0, 0, 7); b.fill(); b.fillStyle = '#3a7a2a'; b.fillRect(X - 2, gy - 32, 4, 6); b.fillStyle = Math.sin(t * 4) > 0 ? '#ffe14f' : '#ffc02a'; b.fillRect(X - 10, gy - 18, 5, 5); b.fillRect(X + 5, gy - 18, 5, 5); b.fillRect(X - 8, gy - 8, 16, 3); }],
      [940, function (b, X, gy) { for (let k = 0; k < 5; k++) { const x = X - 50 + k * 25; b.fillStyle = '#5a5a6a'; b.fillRect(x - 6, gy - 22, 12, 22); b.beginPath(); b.arc(x, gy - 22, 6, Math.PI, 0); b.fill(); b.fillStyle = '#3a3a48'; b.fillRect(x - 3, gy - 18, 6, 2); } }]
    ],
    moon: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 30); b.fillStyle = '#e8e8f0'; b.beginPath(); b.moveTo(X - 10, gy - 20); b.lineTo(X, gy - 80); b.lineTo(X + 10, gy - 20); b.fill(); b.fillStyle = '#c0392b'; b.fillRect(X - 10, gy - 36, 20, 6); b.fillStyle = '#9aa0b0'; b.fillRect(X - 20, gy - 20, 10, 20); b.fillRect(X + 10, gy - 20, 10, 20); b.fillStyle = '#4aa8ff'; b.fillRect(X - 3, gy - 56, 6, 6); }],
      [380, function (b, X, gy) { sh(b, X, gy, 44); b.fillStyle = '#d8dce8'; b.beginPath(); b.arc(X, gy, 40, Math.PI, 0); b.fill(); b.fillStyle = '#b0b6c8'; b.fillRect(X - 40, gy - 4, 80, 4); b.fillStyle = '#6ac8ff'; for (const dx of [-20, 0, 20]) b.fillRect(X + dx - 4, gy - 24, 8, 8); }],
      [560, function (b, X, gy, t) { sh(b, X, gy, 16); b.fillStyle = '#9aa0b0'; b.fillRect(X - 2, gy - 50, 4, 50); b.save(); b.translate(X, gy - 54); b.rotate(Math.sin(t * 0.5) * 0.4); b.fillStyle = '#e8e8f0'; b.beginPath(); b.arc(0, 0, 18, 0.2, Math.PI - 0.2); b.fill(); b.fillStyle = '#c0392b'; b.fillRect(-1, 0, 2, 10); b.restore(); }],
      [760, function (b, X, gy) { b.fillStyle = '#6a6e80'; for (const [dx, r] of [[-30, 18], [20, 12], [48, 8]]) { b.beginPath(); b.ellipse(X + dx, gy - 2, r, 4, 0, 0, 7); b.fill(); b.fillStyle = '#8a8ea0'; b.fillRect(X + dx - r, gy - 6, r * 2, 2); b.fillStyle = '#6a6e80'; } }],
      [940, function (b, X, gy, t) { sh(b, X, gy, 10); b.fillStyle = '#9aa0b0'; b.fillRect(X - 1, gy - 60, 2, 60); b.fillStyle = '#ff5a5a'; b.fillRect(X + 1, gy - 60, 24, 14); b.fillStyle = '#fff'; b.fillRect(X + 1, gy - 56, 24, 3); b.fillStyle = '#4a6aff'; b.fillRect(X + 1, gy - 60, 8, 7); }]
    ],
    candy: [
      [180, function (b, X, gy) { sh(b, X, gy, 40); b.fillStyle = '#f4c8a0'; b.fillRect(X - 34, gy - 40, 68, 40); b.fillStyle = '#fff'; for (let k = 0; k < 8; k++) b.fillRect(X - 34 + k * 9, gy - 44, 5, 6); b.fillStyle = '#ff6fa0'; b.beginPath(); b.moveTo(X - 40, gy - 40); b.lineTo(X, gy - 70); b.lineTo(X + 40, gy - 40); b.fill(); b.fillStyle = '#7a4a2a'; b.fillRect(X - 7, gy - 20, 14, 20); }],
      [380, function (b, X, gy, t) { for (const [dx, c] of [[-36, '#ff6fa0'], [0, '#6fd0ff'], [36, '#ffd23f']]) { sh(b, X + dx, gy, 10); b.fillStyle = '#fff'; b.fillRect(X + dx - 2, gy - 44, 4, 44); b.save(); b.translate(X + dx, gy - 56); b.rotate(t * 0.8 + dx); b.fillStyle = c; b.beginPath(); b.arc(0, 0, 14, 0, 7); b.fill(); b.fillStyle = '#fff'; b.fillRect(-14, -2, 28, 4); b.restore(); } }],
      [560, function (b, X, gy) { sh(b, X, gy, 34); for (let k = 0; k < 3; k++) { b.fillStyle = ['#ff9ac0', '#fff4e0', '#8a5a3a'][k]; b.fillRect(X - 30 + k * 4, gy - 16 - k * 14, 60 - k * 8, 14); } b.fillStyle = '#fff'; b.fillRect(X - 1, gy - 58, 2, 12); b.fillStyle = '#ffd23f'; b.fillRect(X - 2, gy - 62, 4, 4); }],
      [760, function (b, X, gy) { for (let k = 0; k < 5; k++) { const x = X - 48 + k * 24; b.fillStyle = '#fff'; b.fillRect(x - 3, gy - 46, 6, 46); b.fillStyle = '#e5333a'; for (let j = 0; j < 6; j++) b.fillRect(x - 3, gy - 44 + j * 8, 6, 3); } b.fillStyle = '#ff9ac0'; b.fillRect(X - 52, gy - 40, 104, 4); }],
      [940, function (b, X, gy, t) { sh(b, X, gy, 26); b.fillStyle = '#7ad0ff'; b.beginPath(); b.arc(X, gy - 24, 22, 0, 7); b.fill(); b.fillStyle = '#fff'; b.fillRect(X - 18, gy - 8, 36, 8); for (let k = 0; k < 5; k++) { b.fillStyle = ['#ff6fa0', '#ffd23f', '#6fdf8a'][k % 3]; b.fillRect(X - 12 + ((k * 9 + Math.floor(t * 2)) % 24), gy - 34 + (k * 7) % 18, 4, 4); } }]
    ],
    shroom: [
      [180, function (b, X, gy) { sh(b, X, gy, 40); b.fillStyle = '#f0e4d0'; b.fillRect(X - 12, gy - 40, 24, 40); b.fillStyle = '#c0392b'; b.beginPath(); b.ellipse(X, gy - 42, 44, 22, 0, Math.PI, 0); b.fill(); b.fillStyle = '#fff'; for (const [dx, dy] of [[-24, -48], [4, -56], [26, -46]]) b.fillRect(X + dx, gy + dy, 7, 6); b.fillStyle = '#6a4a2a'; b.fillRect(X - 5, gy - 16, 10, 16); b.fillStyle = '#ffe14f'; b.fillRect(X - 9, gy - 30, 6, 6); }],
      [380, function (b, X, gy, t) { for (let k = 0; k < 4; k++) { const x = X - 36 + k * 24, h = 16 + (k % 2) * 12; b.fillStyle = '#e8e0f0'; b.fillRect(x - 2, gy - h, 4, h); b.fillStyle = 'rgba(90,240,200,' + (0.6 + 0.4 * Math.sin(t * 2 + k)) + ')'; b.beginPath(); b.ellipse(x, gy - h, 10, 6, 0, Math.PI, 0); b.fill(); } }],
      [560, function (b, X, gy) { sh(b, X, gy, 44); b.fillStyle = '#5a3e2a'; b.fillRect(X - 44, gy - 16, 88, 16); b.fillStyle = '#7a5a3e'; b.beginPath(); b.ellipse(X - 44, gy - 8, 6, 8, 0, 0, 7); b.fill(); b.fillStyle = '#3a2a1a'; b.beginPath(); b.ellipse(X - 44, gy - 8, 3, 5, 0, 0, 7); b.fill(); b.fillStyle = '#4a8a3a'; b.fillRect(X - 30, gy - 20, 40, 4); }],
      [760, function (b, X, gy, t) { for (let k = 0; k < 8; k++) { const a = t * 0.7 + k, x = X + Math.cos(a * 1.3) * 50, y = gy - 40 + Math.sin(a) * 20; b.fillStyle = Math.sin(t * 6 + k) > 0 ? '#fff6a0' : '#c8e060'; b.fillRect(Math.round(x), Math.round(y), 3, 3); } b.fillStyle = '#3a2a1a'; b.fillRect(X - 3, gy - 30, 6, 30); b.fillStyle = '#2f5a2a'; b.beginPath(); b.arc(X, gy - 34, 16, 0, 7); b.fill(); }],
      [940, function (b, X, gy) { sh(b, X, gy, 20); b.fillStyle = '#6a4a2a'; b.fillRect(X - 2, gy - 40, 4, 40); b.fillStyle = '#c8a070'; b.fillRect(X - 26, gy - 44, 30, 10); b.fillRect(X - 2, gy - 30, 28, 10); b.fillStyle = '#3a2410'; b.fillRect(X - 22, gy - 41, 20, 2); b.fillRect(X + 2, gy - 27, 20, 2); }]
    ],
    clock: [
      [180, function (b, X, gy, t) { sh(b, X, gy, 26); b.fillStyle = '#6a5a4a'; b.fillRect(X - 20, gy - 90, 40, 90); b.fillStyle = '#4a3a2a'; b.beginPath(); b.moveTo(X - 24, gy - 90); b.lineTo(X, gy - 112); b.lineTo(X + 24, gy - 90); b.fill(); b.fillStyle = '#f4ecd8'; b.beginPath(); b.arc(X, gy - 70, 14, 0, 7); b.fill(); b.strokeStyle = '#2a1a10'; b.lineWidth = 2; b.beginPath(); b.moveTo(X, gy - 70); b.lineTo(X + Math.cos(t) * 10, gy - 70 + Math.sin(t) * 10); b.moveTo(X, gy - 70); b.lineTo(X + Math.cos(t / 12) * 6, gy - 70 + Math.sin(t / 12) * 6); b.stroke(); }],
      [380, function (b, X, gy, t) { for (const [dx, dy, r, d] of [[-24, -40, 22, 1], [14, -26, 14, -1.6], [36, -50, 12, 2]]) { b.save(); b.translate(X + dx, gy + dy); b.rotate(t * d * 0.6); b.fillStyle = '#c9a050'; b.beginPath(); b.arc(0, 0, r, 0, 7); b.fill(); for (let k = 0; k < 8; k++) { b.rotate(0.785); b.fillRect(-3, -r - 4, 6, 6); } b.fillStyle = '#7a5a2a'; b.beginPath(); b.arc(0, 0, r * 0.35, 0, 7); b.fill(); b.restore(); } }],
      [560, function (b, X, gy, t) { sh(b, X, gy, 16); b.fillStyle = '#5a4030'; b.fillRect(X - 14, gy - 70, 28, 70); b.fillStyle = '#f4ecd8'; b.beginPath(); b.arc(X, gy - 58, 9, 0, 7); b.fill(); const a = Math.sin(t * 3) * 0.4; b.strokeStyle = '#d8b040'; b.lineWidth = 2; b.beginPath(); b.moveTo(X, gy - 44); b.lineTo(X + Math.sin(a) * 20, gy - 44 + Math.cos(a) * 20); b.stroke(); b.fillStyle = '#d8b040'; b.beginPath(); b.arc(X + Math.sin(a) * 20, gy - 44 + Math.cos(a) * 20, 4, 0, 7); b.fill(); }],
      [760, function (b, X, gy, t) { sh(b, X, gy, 20); b.fillStyle = '#c9a050'; b.fillRect(X - 14, gy - 6, 28, 6); b.fillRect(X - 14, gy - 44, 28, 6); b.fillStyle = 'rgba(220,240,255,.5)'; b.fillRect(X - 10, gy - 38, 20, 32); b.fillStyle = '#e8c890'; const f = (t * 0.2) % 1; b.fillRect(X - 8, gy - 38, 16, Math.round(14 * (1 - f))); b.fillRect(X - 8, gy - 6 - Math.round(14 * f), 16, Math.round(14 * f)); b.fillRect(X - 1, gy - 24, 2, 10); }],
      [940, function (b, X, gy, t) { b.fillStyle = '#4a3a2a'; b.fillRect(X - 60, gy - 60, 120, 6); for (let k = 0; k < 4; k++) { const x = X - 45 + k * 30, sw = Math.round(Math.sin(t * 2 + k) * 3); b.fillStyle = '#8a7a6a'; b.fillRect(x + sw, gy - 54, 2, 20); b.fillStyle = '#d8b040'; b.beginPath(); b.moveTo(x - 8 + sw, gy - 24); b.lineTo(x + 1 + sw, gy - 36); b.lineTo(x + 10 + sw, gy - 24); b.fill(); } }]
    ]
  };
  // ----- 공통: 패럴랙스 띠 · 관중 -----
  const wrapX = (cam, k, w) => -((cam * U * k) % w + w) % w;
  // 1.24: 같은 배경 띠가 되풀이되는 티가 나지 않게 — 한 칸 걸러 좌우를 뒤집어 붙여요 (가장자리가 거울처럼 맞물려 이음매가 없어요)
  function strip(b, im, cam, k, y, plain) {
    if (plain) { const w = im.width, x0 = wrapX(cam, k, w); b.drawImage(im, x0, y); b.drawImage(im, x0 + w, y); return x0; }
    const w = im.width, px = cam * U * k, i0 = Math.floor(px / w), x0 = -(px - i0 * w);
    for (let n = 0; n < 2; n++) { const idx = i0 + n, x = Math.round(x0 + n * w); if ((idx & 1) === 0) b.drawImage(im, x, y); else { b.save(); b.translate(x + w, y); b.scale(-1, 1); b.drawImage(im, 0, 0); b.restore(); } }
    return wrapX(cam, k, w);
  }
  function crowdAt(b, L, bx, t, hype, ya, yb, umb) {
    L.crowd.forEach((c, n) => {
      let X = c.X + bx; if (X < -20) X += 1920; if (X > W + 20) X -= 1920; if (X < -20 || X > W + 20) return;
      const im = crowdSprite(c.k), bob = Math.sin(t * (6 + c.ph) + c.ph) > 1 - hype ? 2 : 0, Y = (c.row ? yb : ya) - bob;
      b.drawImage(im, X | 0, Y, im.width * 0.75 | 0, im.height * 0.75 | 0);
      if (umb && n % 3 === 0) { b.fillStyle = umb[n % umb.length]; b.beginPath(); b.arc(X + 6, Y - 1, 8, Math.PI, 0); b.fill(); b.fillStyle = '#ddd'; b.fillRect(X + 6, Y - 1, 1, 6); }
    });
  }
  function propX(p, cam) { return ((p.m === 'DIST' ? C.DIST : p.m) - cam) * U + 40; }
  function laneLines(b, me, col) { for (let i = 1; i < me.N; i++) { b.fillStyle = col; b.fillRect(0, me.gy(i) - me.gap / 2 + 2, W, 1); } }

  // ----- 코스 전체에 깔리는 디테일 (길가 · 트랙 바닥) — 위치는 고정 해시라 매번 같아요 -----
  function decoLoop(b, cam, step, fn) {
    const m0 = Math.floor((cam - 40) / step) - 1, m1 = Math.ceil((cam + W / U) / step) + 1;
    for (let k = m0; k <= m1; k++) { const m = k * step + Math.floor(hash(k * 13 + 5) * step * 0.6); const X = (m - cam) * U + 40; if (X < -80 || X > W + 80) continue; fn(X, k, hash(k * 7 + 1)); }
  }
  function neonDeco(b, cam, t, me) {
    // 위: 전선 + 매달린 등 (화면 위쪽, 확대해도 보이게 펜스 바로 위)
    decoLoop(b, cam, 40, (X, k, h) => { b.strokeStyle = '#2a2540'; b.beginPath(); b.moveTo(X, 112); b.quadraticCurveTo(X + 60, 124, X + 120, 112); b.stroke();
      for (let q = 1; q < 4; q++) { const lx = X + q * 30, ly = 112 + 9 * Math.sin(q / 4 * Math.PI) + Math.sin(t * 2 + q + k) ; b.fillStyle = ['#ff4fa3', '#3ff0ff', '#ffe14f'][(q + k) % 3]; b.fillRect(lx - 2, ly, 4, 5); b.fillStyle = 'rgba(255,255,255,.6)'; b.fillRect(lx - 1, ly + 1, 1, 2); } });
    // 길가: 자판기 · 증기 하수구 · 쓰레기통 · 네온 화살표 표지
    decoLoop(b, cam, 16, (X, k, h) => {
      if (h < 0.3) { b.fillStyle = '#e5484d'; b.fillRect(X, 140, 12, 20); b.fillStyle = '#bfe8ff'; b.fillRect(X + 2, 142, 8, 8); for (let q = 0; q < 3; q++) { b.fillStyle = ['#ffe14f', '#5dff9a', '#ff4fa3'][q]; b.fillRect(X + 3 + q * 2, 144, 1, 4); } b.fillStyle = '#ffe14f'; b.fillRect(X + 8, 153, 2, 2); }
      else if (h < 0.55) { b.fillStyle = '#4a4466'; b.fillRect(X, 152, 9, 8); b.fillStyle = '#5c5380'; b.fillRect(X - 1, 151, 11, 2); }
      else if (h < 0.8) { b.fillStyle = '#22203a'; b.fillRect(X + 4, 134, 2, 26); const on = Math.sin(t * 5 + k) > -0.3; b.fillStyle = on ? '#5dff9a' : '#245a3a'; b.fillRect(X, 132, 12, 7); b.fillStyle = '#100e1e'; b.fillRect(X + 2, 135, 5, 1); b.fillRect(X + 6, 134, 1, 3); b.fillRect(X + 7, 135, 1, 1); }
      else { for (let q = 0; q < 4; q++) { const ph = (t * 0.8 + q * 0.25 + h) % 1; b.fillStyle = 'rgba(220,220,240,' + (0.35 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 4 + Math.sin(ph * 6 + q) * 3, 158 - ph * 30, 3 + ph * 6, 0, 7); b.fill(); } }
    });
    // 바닥: 횡단보도 · 맨홀 · 도로 화살표 · 네온 반사 웅덩이
    decoLoop(b, cam, 30, (X, k, h) => {
      if (h < 0.3) { b.fillStyle = 'rgba(235,235,245,.28)'; for (let q = 0; q < 10; q++) b.fillRect(X + (q % 2) * 0, 168 + q * 10, 26, 5); }
      else if (h < 0.6) { const y = me.gy(k % me.N) + 4; b.fillStyle = '#3c3950'; b.beginPath(); b.ellipse(X, y, 9, 3, 0, 0, 7); b.fill(); b.strokeStyle = '#55516e'; b.stroke(); }
      else { const y = me.gy((k + 1) % me.N) - me.gap / 2 + 4; b.fillStyle = 'rgba(255,225,79,.35)'; b.fillRect(X, y, 16, 2); b.beginPath(); b.moveTo(X + 16, y - 3); b.lineTo(X + 22, y + 1); b.lineTo(X + 16, y + 5); b.fill(); }
    });
  }
  function auroraDeco(b, cam, t, me) {
    // 길가: 눈사람 대신 얼음 조각상(물고기) · 썰매 · 깃발 · 눈더미 · 장작불
    decoLoop(b, cam, 17, (X, k, h) => {
      if (h < 0.22) { b.fillStyle = '#c9e7ff'; b.beginPath(); b.ellipse(X + 8, 148, 9, 5, 0, 0, 7); b.fill(); b.beginPath(); b.moveTo(X - 1, 148); b.lineTo(X - 5, 143); b.lineTo(X - 5, 153); b.fill(); b.fillStyle = '#7fb5e0'; b.fillRect(X + 12, 146, 2, 2); b.fillStyle = '#b6d4ec'; b.fillRect(X + 2, 153, 12, 7); }
      else if (h < 0.42) { b.fillStyle = '#9b5a34'; b.fillRect(X, 154, 18, 3); b.fillRect(X + 2, 157, 2, 3); b.fillRect(X + 14, 157, 2, 3); b.fillStyle = '#c0392b'; b.fillRect(X + 2, 150, 14, 4); b.strokeStyle = '#6b3b22'; b.beginPath(); b.moveTo(X + 18, 157); b.quadraticCurveTo(X + 23, 157, X + 22, 151); b.stroke(); }
      else if (h < 0.62) { b.fillStyle = '#6b7f95'; b.fillRect(X, 132, 1, 28); b.fillStyle = ['#e5484d', '#3b82f6', '#ffd23f'][k % 3]; const w = Math.sin(t * 6 + k) * 2; b.beginPath(); b.moveTo(X + 1, 132); b.lineTo(X + 11 + w, 135); b.lineTo(X + 1, 138); b.fill(); }
      else if (h < 0.82) { b.fillStyle = '#ffffff'; b.beginPath(); b.ellipse(X + 8, 160, 12, 6, 0, Math.PI, 0); b.fill(); b.fillStyle = '#dbe9f6'; b.fillRect(X - 2, 159, 20, 1); }
      else { b.fillStyle = '#5b3d2a'; b.fillRect(X, 157, 12, 3); const f = Math.sin(t * 14 + k); b.fillStyle = '#ff7a2f'; b.beginPath(); b.moveTo(X + 1, 157); b.lineTo(X + 6, 146 + f * 2); b.lineTo(X + 11, 157); b.fill(); b.fillStyle = '#ffd86a'; b.beginPath(); b.moveTo(X + 3, 157); b.lineTo(X + 6, 151 - f); b.lineTo(X + 9, 157); b.fill(); b.fillStyle = 'rgba(255,170,80,.18)'; b.beginPath(); b.arc(X + 6, 152, 12, 0, 7); b.fill(); }
    });
    // 바닥: 빙판(반사) · 썰매 자국 · 발자국 · 반짝이
    decoLoop(b, cam, 26, (X, k, h) => {
      if (h < 0.4) { const y = me.gy(k % me.N) + 2; const g = b.createLinearGradient(X - 20, 0, X + 20, 0); g.addColorStop(0, 'rgba(160,210,245,0)'); g.addColorStop(0.5, 'rgba(160,210,245,.7)'); g.addColorStop(1, 'rgba(160,210,245,0)'); b.fillStyle = g; b.beginPath(); b.ellipse(X, y, 24, 4, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(255,255,255,.8)'; b.fillRect(X - 8, y - 1, 6, 1); }
      else if (h < 0.75) { b.fillStyle = 'rgba(140,175,210,.5)'; for (let q = 0; q < 6; q++) { b.fillRect(X + q * 7, 172 + (k * 17) % 70 + (q % 2) * 4, 3, 2); } }
      else { b.strokeStyle = 'rgba(150,185,215,.5)'; b.beginPath(); b.moveTo(X - 30, 190 + (k % 3) * 20); b.lineTo(X + 30, 186 + (k % 3) * 20); b.moveTo(X - 30, 194 + (k % 3) * 20); b.lineTo(X + 30, 190 + (k % 3) * 20); b.stroke(); }
    });
  }
  function desertDeco(b, cam, t, me) {
    // 길가: 항아리 · 야자수 · 쓰러진 기둥 · 낙타 관중 천막 · 깃발
    decoLoop(b, cam, 18, (X, k, h) => {
      if (h < 0.25) { for (let q = 0; q < 2; q++) { const x = X + q * 9; b.fillStyle = q ? '#b5652f' : '#c97a3d'; b.beginPath(); b.ellipse(x + 4, 154, 5, 6, 0, 0, 7); b.fill(); b.fillRect(x + 2, 146, 5, 3); b.fillStyle = '#e9c08a'; b.fillRect(x + 1, 153, 7, 1); } }
      else if (h < 0.45) { b.fillStyle = '#8a5a34'; for (let q = 0; q < 30; q++) b.fillRect(X + Math.round(Math.sin(q / 10) * 3), 160 - q, 3, 1); const sw = Math.sin(t * 1.5 + k) * 1.5; b.fillStyle = '#3f8a3a'; [[-12, 4], [12, 4], [-9, -3], [9, -3], [0, -6]].forEach(([dx, dy]) => { b.beginPath(); b.moveTo(X + 2, 130); b.quadraticCurveTo(X + 2 + dx / 2 + sw, 126 + dy, X + 2 + dx + sw, 132 + dy + 4); b.lineTo(X + 2 + dx * 0.8 + sw, 133 + dy + 4); b.quadraticCurveTo(X + 2 + dx / 2, 130 + dy, X + 2, 132); b.fill(); }); b.fillStyle = '#7a4a24'; b.fillRect(X, 131, 2, 2); b.fillRect(X + 4, 132, 2, 2); }
      else if (h < 0.65) { b.fillStyle = '#c99560'; b.fillRect(X, 153, 26, 7); b.fillStyle = '#a8743f'; b.fillRect(X, 158, 26, 2); for (let q = 0; q < 4; q++) b.fillRect(X + 3 + q * 6, 153, 1, 5); b.fillStyle = '#d8a877'; b.beginPath(); b.ellipse(X + 26, 156, 3, 4, 0, 0, 7); b.fill(); }
      else if (h < 0.85) { b.fillStyle = '#6d4a2c'; b.fillRect(X, 128, 1, 32); const w = Math.sin(t * 8 + k) * 2; b.fillStyle = ['#c2410c', '#0e7490', '#ca8a04'][k % 3]; b.fillRect(X + 1, 128, 10 + w, 4); b.fillRect(X + 1, 132, 8 + w, 2); }
      else { b.fillStyle = '#8a7a6a'; b.beginPath(); b.ellipse(X + 6, 158, 8, 4, 0, Math.PI, 0); b.fill(); b.fillStyle = '#a39383'; b.fillRect(X + 1, 155, 5, 1); }
    });
    // 바닥: 바위 · 반쯤 묻힌 기둥 조각 · 발굴 흔적 · 그림자 구름
    decoLoop(b, cam, 28, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.4) { b.fillStyle = '#9c7a55'; b.beginPath(); b.ellipse(X, y, 5, 3, 0, 0, 7); b.fill(); b.fillStyle = '#b8956a'; b.fillRect(X - 3, y - 2, 3, 1); b.fillStyle = 'rgba(120,80,40,.25)'; b.fillRect(X - 5, y + 2, 11, 1); }
      else if (h < 0.7) { b.fillStyle = '#c99560'; b.fillRect(X - 8, y - 2, 16, 4); b.fillStyle = '#a8743f'; for (let q = 0; q < 3; q++) b.fillRect(X - 5 + q * 5, y - 2, 1, 4); b.fillStyle = 'rgba(214,163,97,.9)'; b.fillRect(X - 10, y + 1, 20, 2); }
      else { b.fillStyle = 'rgba(0,0,0,.06)'; b.beginPath(); b.ellipse(X + ((t * 12) % 80), 210, 60, 18, 0, 0, 7); b.fill(); }
    });
  }
  // ===== 🌃 네온 우중 도시 =====
  function neonLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 먼 빌딩숲 + 불 켜진 창
      for (let i = 0; i < 70; i++) { const X = i * 14 + Math.floor(hash(i + 3) * 6), w = 10 + Math.floor(hash(i + 8) * 12), y = 6 + Math.floor(hash(i + 1) * 40);
        px(x, i % 2 ? '#1c1736' : '#231c42', X, y, w, 70 - y);
        for (let wy = y + 3; wy < 68; wy += 4) for (let wx = X + 2; wx < X + w - 2; wx += 3) if (hash(wx * 7 + wy) > 0.72) px(x, hash(wx + wy * 3) > 0.5 ? '#ffd88a' : '#7fe7ff', wx, wy, 1, 1);
        if (hash(i + 50) > 0.7) px(x, '#ff3b5c', X + (w >> 1), y - 3, 1, 3); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 가까운 건물 + 네온 간판 (글자 없는 도형) + 고가철도
      for (let i = 0; i < 48; i++) { const X = i * 30 + Math.floor(hash(i + 9) * 8), w = 22 + Math.floor(hash(i + 2) * 10), y = 4 + Math.floor(hash(i + 4) * 24);
        px(x, '#2b2350', X, y, w, 60 - y); px(x, '#3a2f66', X, y, w, 1);
        const cols = ['#ff4fa3', '#3ff0ff', '#ffe14f', '#8a7bff', '#5dff9a'], nc = cols[i % 5];
        const sy = y + 6 + Math.floor(hash(i + 70) * 10), sw = 8 + Math.floor(hash(i + 71) * 10);
        x.strokeStyle = nc; x.lineWidth = 1; x.strokeRect(X + 3.5, sy + 0.5, sw, 6); px(x, nc, X + 5, sy + 3, sw - 3, 1);
        if (i % 3 === 0) { x.fillStyle = nc; x.beginPath(); x.arc(X + w - 5, sy + 14, 3, 0, 7); x.fill(); } }
      px(x, '#4a4070', 0, 40, 1440, 3); for (let X = 10; X < 1440; X += 60) px(x, '#4a4070', X, 43, 3, 17);
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 보도 + 난간 + 가로등
      px(x, '#3a3352', 0, 30, 1920, 16); px(x, '#5c5380', 0, 30, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#22203a', X, 4, 2, 42); px(x, '#22203a', X - 4, 4, 9, 2); px(x, '#7ff3ff', X - 3, 6, 7, 2); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function neonBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#07061a'); g.addColorStop(0.5, '#22164a'); g.addColorStop(1, '#5b2a6e'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 2; i++) { const a = Math.sin(t * 0.6 + i * 2) * 0.5; b.save(); b.translate(120 + i * 240, 120); b.rotate(a - 1.57); b.fillStyle = 'rgba(160,200,255,.07)'; b.beginPath(); b.moveTo(0, 0); b.lineTo(130, -14); b.lineTo(130, 14); b.fill(); b.restore(); }
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    // 고가철도 열차 (가끔 지나감)
    { const tx = ((t * 120) % 1600) - 300; if (tx < W + 50) { b.fillStyle = '#d9dcef'; b.fillRect(tx, 122, 110, 8); b.fillStyle = '#7ff3ff'; for (let k = 0; k < 10; k++) b.fillRect(tx + 4 + k * 11, 124, 6, 3); b.fillStyle = '#ff4fa3'; b.fillRect(tx, 129, 110, 1); } }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, ['#ff4fa3', '#3ff0ff', '#ffe14f', '#8a7bff']);
    b.fillStyle = 'rgba(127,243,255,' + (0.14 + 0.05 * Math.sin(t * 9)) + ')'; for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.beginPath(); b.arc(X, 130, 9, 0, 7); b.fill(); }
    b.fillStyle = '#8b84b3'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 156, 1, 8); }
    // 젖은 아스팔트 + 네온 반사
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#2d2a40'); tg.addColorStop(1, '#1b1928'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    const rc = ['rgba(255,79,163,', 'rgba(63,240,255,', 'rgba(255,225,79,', 'rgba(138,123,255,'];
    for (let q = 0; q < 16; q++) { const X = Math.floor((q * 47 - cam * U * 0.35) % 760 + 760) % 760 - 140; b.fillStyle = rc[q % 4] + (0.10 + 0.05 * Math.sin(t * 3 + q)) + ')'; b.fillRect(X, 166, 6 + (q % 3) * 3, H - 166); }
    laneLines(b, this, 'rgba(255,255,255,.18)');
    for (let q = 0; q < 14; q++) { const X = Math.floor((q * 61 - cam * U) % 860 + 860) % 860 - 140, Y = 172 + (q * 29) % (H - 180), r = (t * 2 + q * 0.3) % 1; b.strokeStyle = 'rgba(180,220,255,' + (0.5 - r * 0.5) + ')'; b.beginPath(); b.ellipse(X, Y, 2 + r * 8, 1 + r * 2, 0, 0, 7); b.stroke(); }
    neonDeco(b, cam, t, this);
    NEON_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'cart') me.neonCart(b, X, 160, p.c, t);
      if (p.k === 'tower') me.neonTower(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function neonNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 260 + 90 - cam * U * 1.9) % 1040 + 1040) % 1040 - 120; b.fillStyle = '#14121f'; b.fillRect(X, 228, 5, 42); b.fillStyle = '#3ff0ff'; b.fillRect(X - 4, 226, 13, 3); b.fillStyle = 'rgba(63,240,255,.18)'; b.beginPath(); b.arc(X + 2, 232, 16, 0, 7); b.fill(); }
    b.strokeStyle = 'rgba(190,210,255,.45)'; b.lineWidth = 1; b.beginPath();
    for (let i = 0; i < 70; i++) { const X = ((i * 41 - t * 160 - cam * U * 0.6) % (W + 60) + W + 60) % (W + 60) - 30, Y = ((i * 53 + t * 420) % (H + 40)) - 20; b.moveTo(X, Y); b.lineTo(X - 3, Y + 9); }
    b.stroke();
  }
  const NEON_PROPS = [{ m: -30, k: 'gate' }, { m: 40, k: 'cart', c: '#ff4fa3' }, { m: 110, k: 'cart', c: '#3ff0ff' }, { m: 1050, k: 'tower' }, { m: 'DIST', k: 'goal' }];

  // ===== 🌌 오로라 설원 =====
  function auroraLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);
      for (let X = 0; X < 960; X++) { const y = 10 + Math.round(14 * Math.abs(Math.sin(X / 60)) + 6 * Math.sin(X / 17)); px(x, '#c9dcf0', X, y, 1, 70 - y); px(x, '#eef6ff', X, y, 1, 3); }
      for (let X = 0; X < 960; X++) { const y = 34 + Math.round(8 * Math.sin(X / 37 + 1)); px(x, '#a9c3df', X, y, 1, 70 - y); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 얼어붙은 호수 + 침엽수
      for (let y = 34; y < 60; y++) px(x, y < 44 ? '#a9d3ec' : '#8fbfe0', 0, y, 1440, 1);
      for (let i = 0; i < 90; i++) px(x, '#e8f6ff', hash(i * 3) * 1440, 36 + hash(i * 5) * 22, 4 + hash(i) * 10, 1);
      px(x, '#e6f0f8', 0, 31, 1440, 3);
      for (let i = 0; i < 60; i++) { const X = i * 24 + Math.floor(hash(i + 4) * 10), h = 16 + Math.floor(hash(i + 7) * 14);
        for (let k = 0; k < h; k++) { const w = Math.floor(k * 0.45) + 1; px(x, '#1f4a46', X - w, 32 - h + k, w * 2 + 1, 1); if (k % 5 === 0) px(x, '#f2f8ff', X - w, 32 - h + k, w * 2 + 1, 1); } }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);
      px(x, '#e9f3fb', 0, 30, 1920, 16); px(x, '#ffffff', 0, 30, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#7da4c8', X, 8, 2, 38); px(x, '#bfe8ff', X - 3, 6, 8, 8); px(x, '#ffffff', X - 1, 8, 4, 4); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function auroraBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#040c1e'); g.addColorStop(0.55, '#0d2e48'); g.addColorStop(1, '#2a5f74'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 60; i++) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); b.fillStyle = 'rgba(255,255,255,' + tw + ')'; b.fillRect((i * 83) % W, (i * 31) % 70, 1, 1); }
    // 오로라 띠 (살아 움직임)
    [['92,255,176', 30, 0], ['176,123,255', 46, 2], ['92,230,255', 20, 4]].forEach(([col, base, ph]) => {
      for (let X = 0; X < W; X += 2) { const y = base + Math.sin(X / 45 + t * 0.7 + ph) * 10 + Math.sin(X / 17 - t * 1.1) * 4, h = 26 + Math.sin(X / 30 + t + ph) * 10;
        const gg = b.createLinearGradient(0, y, 0, y + h); gg.addColorStop(0, 'rgba(' + col + ',0)'); gg.addColorStop(0.3, 'rgba(' + col + ',.38)'); gg.addColorStop(1, 'rgba(' + col + ',0)'); b.fillStyle = gg; b.fillRect(X, y, 2, h); } });
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    for (let i = 0; i < 12; i++) { const X = ((i * 53 - cam * U * 0.35) % W + W) % W; b.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.4 * Math.abs(Math.sin(t * 3 + i))) + ')'; b.fillRect(X, 132 + (i * 7) % 18, 2, 1); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, ['#e5484d', '#3b82f6', '#ffd23f']);
    b.fillStyle = 'rgba(190,235,255,' + (0.18 + 0.06 * Math.sin(t * 3)) + ')'; for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.beginPath(); b.arc(X, 132, 9, 0, 7); b.fill(); }
    b.fillStyle = '#9fc0de'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 156, 2, 8); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#f1f7fc'); tg.addColorStop(1, '#cfdfee'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    laneLines(b, this, 'rgba(120,160,200,.35)');
    for (let q = 0; q < 90; q++) { const X = Math.floor((q * 29 - cam * U) % 760 + 760) % 760 - 140, Y = 168 + (q * 37) % (H - 172); b.fillStyle = q % 5 ? 'rgba(150,185,215,.45)' : 'rgba(255,255,255,1)'; b.fillRect(X, Y, q % 5 ? 4 : 1, 1); }
    auroraDeco(b, cam, t, this);
    AURORA_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'igloo') me.igloo(b, X, 160);
      if (p.k === 'crystal') me.crystal(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function auroraNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 300 + 60 - cam * U * 1.9) % 1200 + 1200) % 1200 - 140;
      for (let k = 0; k < 40; k++) { const w = Math.floor(k * 0.6) + 2; b.fillStyle = k % 8 < 2 ? '#f2f8ff' : '#16352f'; b.fillRect(X - w, 232 + k, w * 2, 1); } }
    for (let i = 0; i < 55; i++) { const X = ((i * 37 - t * 25 - cam * U * 0.9) % (W + 40) + W + 40) % (W + 40) - 20, Y = (i * 23 + t * 30 + Math.sin(t * 1.5 + i) * 8) % H; b.fillStyle = 'rgba(255,255,255,.9)'; b.fillRect(X, Y, i % 4 ? 1 : 2, i % 4 ? 1 : 2); }
  }
  const AURORA_PROPS = [{ m: -30, k: 'gate' }, { m: 50, k: 'igloo' }, { m: 130, k: 'igloo' }, { m: 1050, k: 'crystal' }, { m: 'DIST', k: 'goal' }];

  // ===== 🏜️ 사막 유적 =====
  function desertLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);
      for (let X = 0; X < 960; X++) { const y = 26 + Math.round(10 * Math.sin(X / 90) + 5 * Math.sin(X / 31 + 1)); px(x, '#e2b26f', X, y, 1, 70 - y); }
      for (let X = 0; X < 960; X++) { const y = 42 + Math.round(7 * Math.sin(X / 53 + 2)); px(x, '#d39a55', X, y, 1, 70 - y); }
      for (let i = 0; i < 4; i++) { const X = 100 + i * 240, h = 26; for (let k = 0; k < h; k++) px(x, k % 4 ? '#c88a4c' : '#b47840', X - k, 44 - h + k, k * 2 + 1, 1); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 무너진 기둥 · 계단 신전 · 모래
      for (let i = 0; i < 30; i++) { const X = i * 48 + Math.floor(hash(i + 1) * 12), h = 14 + Math.floor(hash(i + 6) * 26);
        if (i % 6 === 2) { for (let s = 0; s < 5; s++) px(x, s % 2 ? '#b87d45' : '#c48a50', X - 20 + s * 4, 50 - (s + 1) * 8, 40 - s * 8, 8); continue; }
        px(x, '#c99560', X, 50 - h, 7, h); px(x, '#a8743f', X + 5, 50 - h, 2, h); px(x, '#d8a877', X - 1, 50 - h - 2, 9, 2);
        if (hash(i + 40) > 0.5) px(x, '#c99560', X + 9, 46, 8, 4); }
      for (let y = 48; y < 60; y++) px(x, y < 52 ? '#e8c18a' : '#ddb27a', 0, y, 1440, 1);
      L.mid = c; }
    { const [c, x] = mk(1920, 46);
      for (let r = 0; r < 4; r++) for (let X = (r % 2) * 6; X < 1920; X += 12) { px(x, r % 2 ? '#c4935d' : '#cf9f68', X, 30 + r * 4, 11, 3); }
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#6d4a2c', X, 8, 2, 38); px(x, '#6d4a2c', X - 3, 8, 8, 2); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function desertBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#4f9ad6'); g.addColorStop(0.55, '#a9cfe0'); g.addColorStop(1, '#f6d394'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    b.fillStyle = 'rgba(255,248,214,.5)'; b.beginPath(); b.arc(380, 34, 26, 0, 7); b.fill(); b.fillStyle = '#fff6d0'; b.beginPath(); b.arc(380, 34, 15, 0, 7); b.fill();
    for (let i = 0; i < 3; i++) { const bx2 = ((i * 190 + t * 22) % 640) - 80, by = 30 + i * 11 + Math.sin(t * 2 + i) * 2; b.fillStyle = '#3a2a24'; b.fillRect(bx2, by, 2, 1); b.fillRect(bx2 - 2, by - 1, 2, 1); b.fillRect(bx2 + 2, by - 1, 2, 1); }
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const f = Math.sin(t * 13 + i) * 1.5; b.fillStyle = '#ff7a2f'; b.fillRect(X - 2, 125 + f, 5, 6); b.fillStyle = '#ffd86a'; b.fillRect(X - 1, 127 + f, 3, 3); b.fillStyle = 'rgba(255,170,80,.18)'; b.beginPath(); b.arc(X, 129, 9, 0, 7); b.fill(); }
    b.fillStyle = '#9a6c40'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 155, 3, 9); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#ebc485'); tg.addColorStop(1, '#d6a361'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    laneLines(b, this, 'rgba(255,240,210,.35)');
    for (let q = 0; q < 60; q++) { const X = Math.floor((q * 41 - cam * U) % 800 + 800) % 800 - 140, Y = 170 + (q * 37) % (H - 176); b.fillStyle = 'rgba(170,115,60,.35)'; b.fillRect(X, Y, 10, 1); b.fillRect(X + 2, Y + 1, 8, 1); }
    // 아지랑이
    b.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < 6; k++) b.fillRect(0, 150 + k * 3 + Math.sin(t * 5 + k) * 1.5, W, 1);
    desertDeco(b, cam, t, this);
    DESERT_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'tent') me.stall(b, X, 160, p.c);
      if (p.k === 'cactus') me.cactus(b, X, 160);
      if (p.k === 'obelisk') me.obelisk(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function desertNear(b, cam, t, dt) {
    for (let i = 0; i < 3; i++) { const X = Math.floor((i * 340 + 120 - cam * U * 1.9) % 1020 + 1020) % 1020 - 120; b.fillStyle = '#8a5a34'; b.fillRect(X, 226, 14, 44); b.fillStyle = '#a06c40'; b.fillRect(X - 3, 222, 20, 6); b.fillStyle = '#6e4628'; b.fillRect(X + 10, 226, 4, 44); }
    for (let i = 0; i < 30; i++) { const X = ((i * 53 - t * 260) % (W + 80) + W + 80) % (W + 80) - 40, Y = 160 + (i * 29) % 110; b.fillStyle = 'rgba(240,205,150,.45)'; b.fillRect(X, Y, 12 + (i % 4) * 4, 1); }
    const tx = W + 60 - ((t * 70) % (W + 140)), ty = 250 + Math.abs(Math.sin(t * 6)) * -10; b.strokeStyle = '#a77d4a'; b.lineWidth = 1; for (let k = 0; k < 4; k++) { b.beginPath(); b.arc(tx, ty, 5 + k, t * 5 + k, t * 5 + k + 4); b.stroke(); }
  }
  const DESERT_PROPS = [{ m: -30, k: 'gate' }, { m: 40, k: 'tent', c: '#c2410c' }, { m: 95, k: 'cactus' }, { m: 150, k: 'tent', c: '#0e7490' }, { m: 560, k: 'cactus' }, { m: 1050, k: 'obelisk' }, { m: 'DIST', k: 'goal' }];

  // ===== 🌋 용암 협곡 =====
  function lavaLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 뾰족한 검은 봉우리 + 연기 나는 화산
      for (let X = 0; X < 960; X++) { const y = 14 + Math.round(18 * Math.abs(Math.sin(X / 28)) + 8 * Math.sin(X / 11)); px(x, '#2a1a1e', X, y, 1, 70 - y); }
      for (let i = 0; i < 3; i++) { const X = 160 + i * 320; for (let k = 0; k < 40; k++) px(x, '#3a2226', X - k, 4 + k, k * 2 + 1, 1); px(x, '#ff6a2a', X - 4, 4, 9, 2); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 용암 폭포가 있는 절벽 + 용암 강
      for (let i = 0; i < 36; i++) { const X = i * 40 + Math.floor(hash(i + 3) * 10), h = 20 + Math.floor(hash(i + 1) * 30); px(x, i % 2 ? '#3b2428' : '#46292c', X, 46 - h, 34, h); px(x, '#5a3534', X, 46 - h, 34, 2); }
      for (let y = 46; y < 60; y++) px(x, y < 50 ? '#ff7a2a' : '#d9441c', 0, y, 1440, 1);
      L.falls = []; for (let i = 0; i < 6; i++) L.falls.push(120 + i * 240);
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 현무암 관중석 + 쇠 화로
      for (let r = 0; r < 4; r++) for (let X = (r % 2) * 7; X < 1920; X += 14) px(x, r % 2 ? '#2e2226' : '#3a2a2e', X, 30 + r * 4, 13, 3);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#1a1416', X, 10, 2, 36); px(x, '#1a1416', X - 4, 10, 10, 3); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function lavaBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#1a0d12'); g.addColorStop(0.6, '#4a1c1c'); g.addColorStop(1, '#a8401e'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 5; i++) { const cx = ((i * 130 - t * 6) % 650 + 650) % 650 - 80; b.fillStyle = 'rgba(40,24,28,.6)'; b.beginPath(); b.ellipse(cx, 24 + i * 6, 50, 9, 0, 0, 7); b.fill(); }
    strip(b, L.far, cam, 0.12, 52);
    const mx = strip(b, L.mid, cam, 0.35, 92);
    L.falls.forEach((fx0) => { let X = fx0 + mx; if (X < -20) X += 1440; if (X > W + 20) return; for (let y = 104; y < 140; y += 2) { b.fillStyle = (y + Math.floor(t * 40)) % 6 < 3 ? '#ffb04a' : '#ff6a2a'; b.fillRect(X, y, 6, 2); } b.fillStyle = 'rgba(255,140,60,.25)'; b.beginPath(); b.arc(X + 3, 140, 12, 0, 7); b.fill(); });
    for (let i = 0; i < 14; i++) { const X = ((i * 61 + t * 10 - cam * U * 0.35) % W + W) % W; b.fillStyle = 'rgba(255,230,140,.7)'; b.fillRect(X, 140 + (i * 5) % 10, 4, 1); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const f = Math.sin(t * 11 + i) * 1.5; b.fillStyle = '#ff5a1f'; b.fillRect(X - 3, 126 + f, 7, 6); b.fillStyle = '#ffd86a'; b.fillRect(X - 1, 128 + f, 3, 3); b.fillStyle = 'rgba(255,110,50,.2)'; b.beginPath(); b.arc(X, 130, 10, 0, 7); b.fill(); }
    b.fillStyle = '#5a4a48'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 155, 2, 9); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#4a3a3a'); tg.addColorStop(1, '#2e2426'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    laneLines(b, this, 'rgba(255,150,90,.2)');
    lavaDeco(b, cam, t, this);
    for (let i = 0; i < 18; i++) { const X = ((i * 47 + t * 15) % (W + 20)) - 10, Y = 160 - ((t * 30 + i * 13) % 60); b.fillStyle = 'rgba(255,' + (120 + (i % 3) * 40) + ',60,.8)'; b.fillRect(X, Y, 1, 1); }
    LAVA_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'bridge') me.chainBridge(b, X, 164, t);
      if (p.k === 'altar') me.fireAltar(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function lavaDeco(b, cam, t, me) {
    decoLoop(b, cam, 17, (X, k, h) => {
      if (h < 0.3) { b.fillStyle = '#1e1618'; b.beginPath(); b.moveTo(X, 160); b.lineTo(X + 5, 142); b.lineTo(X + 9, 150); b.lineTo(X + 13, 138); b.lineTo(X + 18, 160); b.fill(); b.fillStyle = '#ff7a2a'; b.fillRect(X + 12, 141, 1, 6); }
      else if (h < 0.55) { b.fillStyle = '#33282a'; b.beginPath(); b.ellipse(X + 8, 158, 9, 5, 0, Math.PI, 0); b.fill(); for (let q = 0; q < 3; q++) { const ph = (t + q * 0.33 + h) % 1; b.fillStyle = 'rgba(120,110,110,' + (0.4 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 8 + Math.sin(ph * 5) * 2, 152 - ph * 26, 2 + ph * 5, 0, 7); b.fill(); } }
      else if (h < 0.8) { b.fillStyle = '#6b5048'; b.fillRect(X, 150, 2, 10); b.fillStyle = '#c0392b'; b.fillRect(X + 2, 150, 7, 4); b.fillStyle = '#fff'; b.fillRect(X + 4, 151, 3, 2); }
      else { b.fillStyle = '#4a2a24'; b.fillRect(X, 154, 12, 6); b.fillStyle = '#ff9a3a'; b.fillRect(X + 2, 155, 8, 2); }
    });
    decoLoop(b, cam, 24, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 5;
      if (h < 0.5) { const p = 0.5 + 0.5 * Math.sin(t * 3 + k); b.strokeStyle = 'rgba(255,' + (90 + p * 80 | 0) + ',40,' + (0.5 + p * 0.4) + ')'; b.beginPath(); b.moveTo(X - 14, y); b.lineTo(X - 6, y + 2); b.lineTo(X, y - 1); b.lineTo(X + 9, y + 2); b.lineTo(X + 15, y); b.stroke(); }
      else if (h < 0.8) { b.fillStyle = '#1e1618'; b.fillRect(X - 4, y - 2, 8, 4); b.fillStyle = '#5a4a48'; b.fillRect(X - 3, y - 2, 3, 1); }
      else { b.fillStyle = 'rgba(255,120,40,.18)'; b.beginPath(); b.ellipse(X, y + 6, 22, 5, 0, 0, 7); b.fill(); }
    });
  }
  function lavaNear(b, cam, t, dt) {
    for (let i = 0; i < 3; i++) { const X = Math.floor((i * 340 + 120 - cam * U * 1.9) % 1020 + 1020) % 1020 - 120; b.fillStyle = '#140e10'; b.beginPath(); b.moveTo(X - 20, H); b.lineTo(X - 6, 222); b.lineTo(X + 4, 236); b.lineTo(X + 14, 214); b.lineTo(X + 30, H); b.fill(); b.fillStyle = '#ff6a2a'; b.fillRect(X + 13, 218, 1, 10); }
    for (let i = 0; i < 40; i++) { const X = ((i * 37 + t * 20 - cam * U * 0.9) % (W + 40) + W + 40) % (W + 40) - 20, Y = (i * 23 + t * 14) % H; b.fillStyle = i % 5 ? 'rgba(140,130,130,.6)' : 'rgba(255,150,60,.9)'; b.fillRect(X, Y, 1, 1); }
  }
  const LAVA_PROPS = [{ m: -30, k: 'gate' }, { m: 600, k: 'bridge' }, { m: 1050, k: 'altar' }, { m: 'DIST', k: 'goal' }];

  // ===== 🪸 해저 산호길 =====
  const fishImg = {};
  function fishCanvas(i) { if (fishImg[i]) return fishImg[i]; const f = SPR.FISH[i], rows = SPR.FISH_SHAPES[f[2]] || SPR.FISH_SHAPES.n, pal = { f: f[1], g: f[4] || f[1], '3': '#2b2622' }; const [c, x] = mk(rows[0].length, rows.length); rows.forEach((r, y) => { for (let X = 0; X < r.length; X++) if (pal[r[X]]) px(x, pal[r[X]], X, y); }); return (fishImg[i] = c); }
  function reefLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 먼 바위 언덕 (푸른 실루엣)
      for (let X = 0; X < 960; X++) { const y = 30 + Math.round(10 * Math.sin(X / 50) + 5 * Math.sin(X / 17)); px(x, '#1c4f6e', X, y, 1, 70 - y); }
      for (let i = 0; i < 2; i++) { const X = 200 + i * 480; px(x, '#173f58', X, 34, 70, 10); px(x, '#173f58', X + 10, 28, 40, 6); px(x, '#173f58', X + 30, 16, 3, 12); px(x, '#173f58', X + 50, 30, 30, 4); }  // 침몰선 실루엣
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 산호 숲 + 해초
      for (let i = 0; i < 70; i++) { const X = i * 20 + Math.floor(hash(i + 2) * 10), col = ['#ff7f8a', '#ffb14f', '#c77dff', '#5ee6c0'][i % 4], h = 10 + Math.floor(hash(i + 5) * 22);
        if (i % 3 === 0) { for (let k = 0; k < 5; k++) px(x, col, X + k * 2 - 4, 60 - h + Math.abs(k - 2) * 4, 2, h - Math.abs(k - 2) * 4); }
        else if (i % 3 === 1) { x.fillStyle = col; x.beginPath(); x.arc(X, 60 - h / 2, h / 2.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(X - 2, 60 - h / 2 - 2, 3, 2); }
        else { for (let k = 0; k < h; k++) px(x, '#2f9a6a', X + Math.round(Math.sin(k / 4) * 2), 60 - k, 2, 1); } }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 모래 둔덕 + 조개 등불
      for (let y = 30; y < 46; y++) px(x, y < 33 ? '#e9d7a8' : '#d9c28e', 0, y, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; x.fillStyle = '#ffd6e6'; x.beginPath(); x.arc(X, 30, 6, Math.PI, 0); x.fill(); px(x, '#f5a3c0', X - 1, 25, 2, 5); }
      L.bank = c; }
    L.fish = []; for (let i = 0; i < 70; i++) L.fish.push({ X: i * 27 + Math.floor(hash(i + 4) * 10), y: 124 + Math.floor(hash(i + 8) * 16), f: Math.floor(hash(i + 3) * SPR.FISH.length), ph: hash(i) * 6 });
    return L;
  }
  function reefBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#5fd3e8'); g.addColorStop(0.4, '#1f8fb8'); g.addColorStop(1, '#0f5a82'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 6; i++) { const X = ((i * 97 - cam * 0.2) % 560 + 560) % 560 - 40, a = 0.08 + 0.05 * Math.sin(t * 0.8 + i); b.fillStyle = 'rgba(255,255,230,' + a + ')'; b.beginPath(); b.moveTo(X, 0); b.lineTo(X + 18, 0); b.lineTo(X + 60, 160); b.lineTo(X + 34, 160); b.fill(); }
    strip(b, L.far, cam, 0.12, 52);
    // 물고기 떼 (원경, 천천히 반대로)
    for (let i = 0; i < 26; i++) { const X = ((i * 9 - t * 18 + Math.floor(i / 9) * 140) % 700 + 700) % 700 - 100, Y = 40 + (i % 9) * 3 + Math.floor(i / 9) * 10 + Math.sin(t * 2 + i) * 2; b.fillStyle = 'rgba(210,240,255,.7)'; b.fillRect(X, Y, 3, 1); b.fillRect(X + 3, Y - 1, 1, 3); }
    strip(b, L.mid, cam, 0.35, 92);
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    // 관중 = 물고기 (도감 물고기들)
    const hype = S.spurtSaid ? 1 : 0.35;
    L.fish.forEach((f) => { let X = f.X + bx; if (X < -20) X += 1920; if (X > W + 20) X -= 1920; if (X < -20 || X > W + 20) return; const im = fishCanvas(f.f), bob = Math.sin(t * 3 + f.ph) * (1 + hype * 2); b.drawImage(im, X | 0, (f.y + bob) | 0); });
    b.fillStyle = 'rgba(255,200,230,' + (0.15 + 0.05 * Math.sin(t * 2)) + ')'; for (let i = 0; i < 24; i++) { let X = i * 80 + 30 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.beginPath(); b.arc(X, 150, 9, 0, 7); b.fill(); }
    b.fillStyle = '#c9b07a'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 156, 2, 8); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#e6d3a0'); tg.addColorStop(1, '#c9b07a'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    // 바닥 물결 빛 (코스틱)
    b.strokeStyle = 'rgba(255,255,255,.22)'; for (let q = 0; q < 16; q++) { const X = ((q * 41 + Math.sin(t + q) * 8 - cam * U * 0.9) % 640 + 640) % 640 - 80, Y = 170 + (q * 29) % 96; b.beginPath(); b.moveTo(X, Y); b.quadraticCurveTo(X + 10, Y - 4 + Math.sin(t * 2 + q) * 2, X + 20, Y); b.stroke(); }
    laneLines(b, this, 'rgba(255,255,255,.25)');
    reefDeco(b, cam, t, this);
    REEF_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'chest') me.chest(b, X, 160, t);
      if (p.k === 'wreck') me.wreck(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function reefDeco(b, cam, t, me) {
    decoLoop(b, cam, 16, (X, k, h) => {
      if (h < 0.3) { for (let q = 0; q < 8; q++) { const sw = Math.sin(t * 2 + q * 0.4 + k) * (q / 3); b.fillStyle = '#3fae74'; b.fillRect(X + sw, 160 - q * 3, 2, 3); b.fillRect(X + 5 - sw, 160 - q * 2.5, 2, 3); } }
      else if (h < 0.5) { b.fillStyle = '#ff8fa8'; b.beginPath(); b.moveTo(X, 160); b.lineTo(X + 4, 152); b.lineTo(X + 8, 160); b.fill(); b.fillStyle = '#ffd1dc'; b.fillRect(X + 3, 154, 2, 2); }
      else if (h < 0.7) { b.fillStyle = '#7d6b55'; b.beginPath(); b.ellipse(X + 8, 158, 9, 4, 0, Math.PI, 0); b.fill(); for (let q = 0; q < 3; q++) { const ph = (t * 0.7 + q * 0.33 + h) % 1; b.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 8 + Math.sin(ph * 8) * 2, 152 - ph * 40, 1.5 + ph * 2, 0, 7); b.stroke(); } }
      else if (h < 0.88) { b.fillStyle = '#ff9f43'; for (let q = 0; q < 5; q++) { const a = q * 1.256 + t * 0.3; b.fillRect(X + 6 + Math.cos(a) * 4, 152 + Math.sin(a) * 4, 2, 2); } b.fillStyle = '#ffb86b'; b.fillRect(X + 5, 151, 3, 3); }
      else { b.fillStyle = '#d6b3ff'; b.beginPath(); b.arc(X + 6, 146 + Math.sin(t * 1.5 + k) * 3, 5, Math.PI, 0); b.fill(); b.strokeStyle = 'rgba(214,179,255,.7)'; for (let q = 0; q < 4; q++) { b.beginPath(); b.moveTo(X + 2 + q * 3, 146 + Math.sin(t * 1.5 + k) * 3); b.lineTo(X + 2 + q * 3 + Math.sin(t * 3 + q), 154 + Math.sin(t * 1.5 + k) * 3); b.stroke(); } }
    });
    decoLoop(b, cam, 26, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.4) { b.fillStyle = '#f2a6c2'; b.beginPath(); b.arc(X, y, 3, Math.PI, 0); b.fill(); b.fillStyle = '#c97a9a'; b.fillRect(X - 3, y, 6, 1); }
      else if (h < 0.7) { b.fillStyle = '#ff7a59'; for (let q = 0; q < 5; q++) { const a = q * 1.256; b.fillRect(X + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, 2); } }
      else { b.fillStyle = 'rgba(80,60,30,.15)'; b.beginPath(); b.ellipse(X, y + 2, 14, 3, 0, 0, 7); b.fill(); }
    });
  }
  function reefNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 280 + 100 - cam * U * 1.9) % 1120 + 1120) % 1120 - 120; for (let q = 0; q < 14; q++) { const sw = Math.sin(t * 1.8 + q * 0.3 + i) * q * 0.6; b.fillStyle = q % 2 ? '#1f7a52' : '#2a9a68'; b.fillRect(X + sw, H - q * 4, 5, 4); b.fillRect(X + 12 - sw, H - q * 3.5, 4, 4); } }
    for (let i = 0; i < 30; i++) { const X = ((i * 47 + Math.sin(t + i) * 6 - cam * U * 1.1) % (W + 40) + W + 40) % (W + 40) - 20, Y = H - ((t * 26 + i * 37) % (H + 20)); b.strokeStyle = 'rgba(255,255,255,.55)'; b.beginPath(); b.arc(X, Y, 1 + (i % 3), 0, 7); b.stroke(); }
  }
  const REEF_PROPS = [{ m: -30, k: 'gate' }, { m: 70, k: 'chest' }, { m: 1050, k: 'wreck' }, { m: 'DIST', k: 'goal' }];

  // ===== ☁️ 하늘섬 =====
  function skyLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 먼 떠 있는 섬들
      for (let i = 0; i < 6; i++) { const X = i * 160 + 30, w = 40 + Math.floor(hash(i + 2) * 30), y = 16 + Math.floor(hash(i + 7) * 24);
        px(x, '#9fd18a', X, y, w, 4); for (let k = 0; k < 14; k++) px(x, '#b9a6c9', X + k * 1.2, y + 4 + k, w - k * 2.4, 1);
        px(x, '#c7b8d6', X + w / 2 - 1, y - 6, 2, 6); px(x, '#fff', X + w / 2 - 5, y - 8, 10, 2); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 구름 바다
      for (let i = 0; i < 80; i++) { x.fillStyle = i % 3 ? '#ffffff' : '#e8eefc'; x.beginPath(); x.arc(i * 18 + hash(i) * 10, 40 + hash(i + 1) * 10, 10 + hash(i + 2) * 12, 0, 7); x.fill(); }
      px(x, '#ffffff', 0, 46, 1440, 14);
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 잔디 난간 섬 + 풍선 기둥
      px(x, '#8fd16f', 0, 30, 1920, 5); px(x, '#a98c6c', 0, 35, 1920, 11); px(x, '#c3a88a', 0, 35, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#f2e6d8', X, 6, 2, 26); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function skyBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#6db7ff'); g.addColorStop(0.6, '#a9d8ff'); g.addColorStop(1, '#fde9f2'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    // 무지개
    ['#ff8a8a', '#ffc46b', '#fff08a', '#9be59f', '#8ac6ff', '#c3a2ff'].forEach((col, i) => { b.strokeStyle = col; b.globalAlpha = 0.45; b.lineWidth = 3; b.beginPath(); b.arc(300 - cam * 0.05 % 60, 130, 110 - i * 3, Math.PI, 0); b.stroke(); }); b.globalAlpha = 1; b.lineWidth = 1;
    strip(b, L.far, cam, 0.12, 44);
    // 풍차 (원경 섬 위, 천천히 돎)
    for (let i = 0; i < 3; i++) { const X = ((i * 220 + 80 - cam * U * 0.12) % 660 + 660) % 660 - 60, Y = 74; b.fillStyle = '#f2e6d8'; b.fillRect(X - 2, Y, 5, 14); b.strokeStyle = '#8a6f5a'; for (let k = 0; k < 4; k++) { const a = t * 1.5 + k * 1.57; b.beginPath(); b.moveTo(X, Y); b.lineTo(X + Math.cos(a) * 10, Y + Math.sin(a) * 10); b.stroke(); } }
    strip(b, L.mid, cam, 0.35, 92);
    // 둥둥 떠다니는 작은 섬 (움직이는 요소)
    for (let i = 0; i < 2; i++) { const X = ((i * 300 + t * 8 - cam * U * 0.25) % 700 + 700) % 700 - 100, Y = 100 + Math.sin(t + i * 2) * 3; b.fillStyle = '#9fd18a'; b.fillRect(X, Y, 24, 3); b.fillStyle = '#b9a6c9'; b.beginPath(); b.moveTo(X, Y + 3); b.lineTo(X + 24, Y + 3); b.lineTo(X + 12, Y + 14); b.fill(); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const by = 124 + Math.sin(t * 2 + i) * 2; b.strokeStyle = '#999'; b.beginPath(); b.moveTo(X, 130); b.lineTo(X, by + 4); b.stroke(); b.fillStyle = ['#ff8a8a', '#8ac6ff', '#ffe36b'][i % 3]; b.beginPath(); b.ellipse(X, by, 4, 5, 0, 0, 7); b.fill(); }
    b.fillStyle = '#f2e6d8'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 156, 2, 8); }
    // 트랙: 구름 위 무지개 다리 (줄무늬)
    const cols = ['#ffd3d3', '#ffe6c2', '#fff6c2', '#d9f5d9', '#d3e9ff', '#e6dcff'];
    for (let y = 164; y < H; y++) { b.fillStyle = cols[Math.floor((y - 164) / ((H - 164) / 6))] || cols[5]; b.fillRect(0, y, W, 1); }
    laneLines(b, this, 'rgba(255,255,255,.6)');
    skyDeco(b, cam, t, this);
    SKY_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'mill') me.windmill(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function skyDeco(b, cam, t, me) {
    decoLoop(b, cam, 17, (X, k, h) => {
      if (h < 0.3) { b.fillStyle = '#5ba84a'; b.fillRect(X + 4, 150, 1, 10); b.fillStyle = ['#ff8ab3', '#ffe36b', '#fff'][k % 3]; for (let q = 0; q < 5; q++) b.fillRect(X + 4 + Math.cos(q * 1.26) * 2, 149 + Math.sin(q * 1.26) * 2, 2, 2); b.fillStyle = '#ffb000'; b.fillRect(X + 4, 149, 1, 1); }
      else if (h < 0.5) { b.fillStyle = 'rgba(255,255,255,.95)'; b.beginPath(); b.arc(X + 4, 157, 6, 0, 7); b.arc(X + 12, 155, 8, 0, 7); b.arc(X + 20, 158, 5, 0, 7); b.fill(); }
      else if (h < 0.7) { const Y = 140 + Math.sin(t * 2 + k) * 4; b.strokeStyle = '#999'; b.beginPath(); b.moveTo(X + 5, 160); b.quadraticCurveTo(X + 3, 150, X + 5, Y + 6); b.stroke(); b.fillStyle = ['#ff8a8a', '#8ac6ff', '#ffe36b', '#c3a2ff'][k % 4]; b.beginPath(); b.ellipse(X + 5, Y, 5, 6, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(255,255,255,.6)'; b.fillRect(X + 3, Y - 3, 2, 2); }
      else { b.fillStyle = '#a98c6c'; b.fillRect(X, 152, 2, 8); b.fillStyle = '#f2e6d8'; b.fillRect(X - 4, 150, 10, 4); b.fillStyle = '#8a6f5a'; b.fillRect(X - 2, 151, 6, 1); }
    });
    decoLoop(b, cam, 30, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 4;
      if (h < 0.6) { const s = Math.abs(Math.sin(t * 3 + k)); b.fillStyle = 'rgba(255,255,255,' + s + ')'; b.fillRect(X, y - 2, 1, 5); b.fillRect(X - 2, y, 5, 1); }
      else { b.fillStyle = 'rgba(120,140,200,.12)'; b.beginPath(); b.ellipse(X + ((t * 20) % 60), y + 6, 30, 5, 0, 0, 7); b.fill(); }
    });
  }
  function skyNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 280 + 60 - cam * U * 1.9) % 1120 + 1120) % 1120 - 120; b.fillStyle = 'rgba(255,255,255,.92)'; b.beginPath(); b.arc(X, H - 4, 18, 0, 7); b.arc(X + 22, H - 10, 22, 0, 7); b.arc(X + 46, H - 2, 16, 0, 7); b.fill(); }
    for (let i = 0; i < 6; i++) { const X = ((i * 110 + t * 30) % (W + 80)) - 40, Y = 20 + (i * 17) % 60 + Math.sin(t * 4 + i) * 2, f = Math.sin(t * 10 + i) > 0 ? 1 : -1; b.fillStyle = '#5a5a7a'; b.fillRect(X, Y, 2, 1); b.fillRect(X - 2, Y - f, 2, 1); b.fillRect(X + 2, Y - f, 2, 1); }
  }
  const SKY_PROPS = [{ m: -30, k: 'gate' }, { m: 1050, k: 'mill' }, { m: 'DIST', k: 'goal' }];

  // ===== 🎡 유령 놀이공원 =====
  function ghostLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 멈춘 관람차 · 롤러코스터 레일 실루엣
      for (let X = 0; X < 960; X++) { const y = 50 + Math.round(4 * Math.sin(X / 40)); px(x, '#2a2440', X, y, 1, 70 - y); }
      for (let i = 0; i < 2; i++) { const cx = 180 + i * 480, cy = 34; x.strokeStyle = '#3a3358'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 28, 0, 7); x.stroke(); x.lineWidth = 1;
        for (let k = 0; k < 8; k++) { const a = k * 0.785; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28); x.stroke(); px(x, '#4a4070', cx + Math.cos(a) * 28 - 3, cy + Math.sin(a) * 28, 6, 5); }
        px(x, '#3a3358', cx - 12, cy, 3, 36); px(x, '#3a3358', cx + 10, cy, 3, 36); }
      x.strokeStyle = '#332c50'; x.lineWidth = 2; x.beginPath(); for (let X = 300; X < 620; X++) { const y = 30 + 16 * Math.sin((X - 300) / 40); X === 300 ? x.moveTo(X, y) : x.lineTo(X, y); } x.stroke(); for (let X = 300; X < 620; X += 16) px(x, '#332c50', X, 30 + 16 * Math.sin((X - 300) / 40), 1, 40);
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 텐트 · 매표소 · 꺼진 간판 (안개 속)
      for (let i = 0; i < 24; i++) { const X = i * 60 + Math.floor(hash(i) * 14), col = i % 2 ? '#5a3a5e' : '#3e4a6a';
        if (i % 3 === 0) { for (let k = 0; k < 24; k++) px(x, k % 6 < 3 ? col : '#c9b8d6', X + 12 - Math.floor(k * 0.6), 24 + k, Math.floor(k * 1.2) + 1, 1); px(x, '#ffe36b', X + 11, 20, 2, 4); }
        else { px(x, '#2e2a44', X, 30, 26, 30); px(x, col, X - 2, 26, 30, 5); px(x, '#1a1828', X + 8, 42, 10, 18); px(x, hash(i + 5) > 0.5 ? '#ffd88a' : '#4a4466', X + 3, 34, 5, 4); } }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);
      px(x, '#2e2a44', 0, 30, 1920, 16); px(x, '#4a4466', 0, 30, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#1a1828', X, 2, 2, 44); }
      L.bank = c; }
    const pool = Object.keys(SPR.ANIMALS).filter((k) => !SPR.ANIMALS[k].locked && !SPR.ANIMALS[k].float);
    L.crowd = []; for (let i = 0; i < 90; i++) L.crowd.push({ X: i * 21 + Math.floor(hash(i) * 6), k: hash(i + 3) < 0.4 ? 'ghost' : pool[Math.floor(hash(i + 17) * pool.length)], row: hash(i + 9) > 0.5 ? 1 : 0, ph: hash(i + 1) * 6 });
    return L;
  }
  function ghostBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#0e0b1c'); g.addColorStop(0.6, '#2b2246'); g.addColorStop(1, '#4b3f6a'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    b.fillStyle = '#f4f0d8'; b.beginPath(); b.arc(90, 30, 14, 0, 7); b.fill(); b.fillStyle = '#d9d3b4'; b.beginPath(); b.arc(86, 27, 3, 0, 7); b.arc(95, 34, 2, 0, 7); b.fill();
    for (let i = 0; i < 4; i++) { const X = ((i * 140 + t * 25) % 620) - 70, Y = 40 + i * 9 + Math.sin(t * 3 + i) * 3, f = Math.sin(t * 12 + i) > 0 ? 2 : 0; b.fillStyle = '#120f20'; b.fillRect(X, Y, 3, 2); b.fillRect(X - 3, Y - f, 3, 2); b.fillRect(X + 3, Y - f, 3, 2); }
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    // 깜빡이는 전구줄
    for (let q = 0; q < 40; q++) { const X = ((q * 13 - cam * U * 0.35) % 520 + 520) % 520 - 20, Y = 116 + Math.sin(q / 3) * 3, on = Math.sin(t * 4 + q * 1.7) > -0.2; b.fillStyle = on ? ['#ffe36b', '#ff7ab8', '#7ff3ff'][q % 3] : '#3a3450'; b.fillRect(X, Y, 2, 2); }
    // 안개 띠 (움직이는 요소)
    for (let k = 0; k < 3; k++) { const X = ((t * (8 + k * 5) + k * 200) % 700) - 200; b.fillStyle = 'rgba(200,190,230,.12)'; b.beginPath(); b.ellipse(X, 128 + k * 8, 160, 10, 0, 0, 7); b.fill(); b.beginPath(); b.ellipse(X + 350, 124 + k * 8, 140, 9, 0, 0, 7); b.fill(); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const fl = Math.sin(t * 7 + i * 3) > 0.85 ? 0.05 : 0.22; b.fillStyle = 'rgba(150,255,190,' + fl + ')'; b.beginPath(); b.arc(X + 1, 126, 9, 0, 7); b.fill(); b.fillStyle = '#9dffbe'; b.fillRect(X - 2, 123, 6, 4); }
    b.fillStyle = '#6a5f8a'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 154, 2, 10); b.fillRect(X - 1, 153, 4, 2); }
    // 트랙: 체크 타일 산책로
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#5c5470'); tg.addColorStop(1, '#3e3850'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    for (let r = 0; r < 14; r++) for (let q = 0; q < 34; q++) { if ((r + q) % 2) continue; const X = Math.floor((q * 16 - cam * U) % 544 + 544) % 544 - 32; b.fillStyle = 'rgba(255,255,255,.05)'; b.fillRect(X, 164 + r * 8, 16, 8); }
    laneLines(b, this, 'rgba(200,190,240,.22)');
    ghostDeco(b, cam, t, this);
    GHOST_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'carousel') me.carousel(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function ghostDeco(b, cam, t, me) {
    decoLoop(b, cam, 17, (X, k, h) => {
      if (h < 0.25) { b.fillStyle = '#ff8a3d'; b.beginPath(); b.ellipse(X + 6, 155, 7, 5, 0, 0, 7); b.fill(); b.fillStyle = '#3d5a2a'; b.fillRect(X + 5, 148, 2, 3); const gl = 0.6 + 0.4 * Math.sin(t * 5 + k); b.fillStyle = 'rgba(255,230,120,' + gl + ')'; b.fillRect(X + 3, 153, 2, 2); b.fillRect(X + 8, 153, 2, 2); b.fillRect(X + 4, 157, 5, 1); }
      else if (h < 0.45) { const Y = 138 + Math.sin(t * 2 + k) * 4; b.strokeStyle = '#888'; b.beginPath(); b.moveTo(X + 5, 160); b.lineTo(X + 5, Y + 6); b.stroke(); b.fillStyle = ['#7a5aa0', '#3f6a8a', '#8a3f5a'][k % 3]; b.beginPath(); b.ellipse(X + 5, Y, 5, 6, 0, 0, 7); b.fill(); }
      else if (h < 0.65) { b.fillStyle = '#4a4466'; b.fillRect(X, 148, 14, 12); b.fillStyle = '#6a5f8a'; b.fillRect(X - 1, 146, 16, 3); b.fillStyle = Math.sin(t * 9 + k) > 0.6 ? '#ff7ab8' : '#5a3a5e'; b.fillRect(X + 3, 150, 8, 4); }
      else if (h < 0.85) { b.fillStyle = '#2e2a44'; b.fillRect(X, 154, 16, 2); b.fillRect(X + 1, 156, 2, 4); b.fillRect(X + 13, 156, 2, 4); b.fillRect(X, 148, 16, 2); }
      else { const a = 0.3 + 0.3 * Math.sin(t * 2 + k); b.fillStyle = 'rgba(230,230,255,' + a + ')'; b.beginPath(); b.arc(X + 6, 144 + Math.sin(t * 2 + k) * 3, 5, Math.PI, 0); b.fillRect(X + 1, 144 + Math.sin(t * 2 + k) * 3, 10, 6); b.fill(); }
    });
    decoLoop(b, cam, 28, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 5;
      if (h < 0.5) { b.fillStyle = ['#ff7ab8', '#ffe36b', '#7ff3ff'][k % 3]; b.fillRect(X, y, 2, 2); b.fillRect(X + 4, y + 1, 2, 2); b.fillRect(X - 3, y + 2, 2, 2); }
      else { b.fillStyle = 'rgba(200,190,230,.14)'; b.beginPath(); b.ellipse(X + Math.sin(t + k) * 10, y + 4, 26, 4, 0, 0, 7); b.fill(); }
    });
  }
  function ghostNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 280 + 60 - cam * U * 1.9) % 1120 + 1120) % 1120 - 120; b.fillStyle = '#100d1a'; b.fillRect(X, 226, 4, 44); b.fillRect(X - 6, 226, 16, 3); const on = Math.sin(t * 9 + i * 2) > 0.7 ? 0.05 : 0.25; b.fillStyle = 'rgba(255,230,150,' + on + ')'; b.beginPath(); b.arc(X + 2, 230, 14, 0, 7); b.fill(); }
    b.fillStyle = 'rgba(210,200,240,.10)'; for (let k = 0; k < 3; k++) { const X = ((t * 20 + k * 260) % 800) - 200; b.beginPath(); b.ellipse(X, 258 - k * 6, 200, 16, 0, 0, 7); b.fill(); }
  }
  const GHOST_PROPS = [{ m: -30, k: 'gate' }, { m: 1050, k: 'carousel' }, { m: 'DIST', k: 'goal' }];

  // ===== 🌕 달 기지 =====
  function moonLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 회색 분화구 능선
      for (let X = 0; X < 960; X++) { const y = 30 + Math.round(8 * Math.sin(X / 64) + 3 * Math.sin(X / 13)); px(x, '#6e7280', X, y, 1, 70 - y); }
      for (let i = 0; i < 10; i++) { const X = i * 96 + 20; x.fillStyle = '#5a5e6c'; x.beginPath(); x.ellipse(X, 46, 14, 3, 0, 0, 7); x.fill(); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 유리 돔 기지 · 안테나 · 태양광 패널
      for (let y = 36; y < 60; y++) px(x, '#8a8e9c', 0, y, 1440, 1);
      for (let i = 0; i < 12; i++) { const X = i * 120 + 30;
        x.fillStyle = 'rgba(170,220,255,.35)'; x.beginPath(); x.arc(X, 38, 22, Math.PI, 0); x.fill(); x.strokeStyle = '#d9e6f2'; x.beginPath(); x.arc(X, 38, 22, Math.PI, 0); x.stroke();
        px(x, '#9be59f', X - 10, 32, 4, 6); px(x, '#9be59f', X + 4, 30, 3, 8); px(x, '#cfd6e0', X - 22, 36, 44, 3);
        px(x, '#cfd6e0', X + 46, 14, 2, 24); x.strokeStyle = '#cfd6e0'; x.beginPath(); x.arc(X + 47, 14, 6, 0.3, 2.8); x.stroke();
        px(x, '#2b4a8a', X + 56, 28, 18, 8); for (let k = 0; k < 4; k++) px(x, '#4a6ab0', X + 57 + k * 4, 29, 3, 6); px(x, '#cfd6e0', X + 64, 36, 2, 4); }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);
      px(x, '#9ea2ae', 0, 30, 1920, 16); px(x, '#c0c4ce', 0, 30, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#5a5e6c', X, 10, 2, 36); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function moonBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    b.fillStyle = '#05060e'; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 90; i++) { const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + i * 2)); b.fillStyle = 'rgba(255,255,255,' + tw + ')'; b.fillRect((i * 67 + (i % 7) * 13) % W, (i * 29) % 110, 1, 1); }
    // 지평선 위의 지구 (천천히 돎)
    const ex = 370, ey = 40; b.fillStyle = 'rgba(100,170,255,.18)'; b.beginPath(); b.arc(ex, ey, 26, 0, 7); b.fill(); b.fillStyle = '#2f6fd0'; b.beginPath(); b.arc(ex, ey, 20, 0, 7); b.fill();
    b.save(); b.beginPath(); b.arc(ex, ey, 20, 0, 7); b.clip(); b.fillStyle = '#4caf6a'; for (let k = 0; k < 4; k++) { const ox = ((t * 3 + k * 14) % 56) - 28; b.beginPath(); b.ellipse(ex + ox, ey - 6 + k * 4, 6, 4, 0, 0, 7); b.fill(); } b.fillStyle = 'rgba(255,255,255,.6)'; b.fillRect(ex - 14, ey - 10, 12, 2); b.fillRect(ex + 2, ey + 6, 10, 2); b.restore();
    b.fillStyle = 'rgba(0,0,0,.35)'; b.beginPath(); b.arc(ex + 8, ey, 20, -1.5, 1.5); b.fill();
    // 별똥별 / 위성
    { const sx = W - ((t * 60) % (W + 200)), sy = 20 + ((t * 60) % (W + 200)) * 0.15; b.fillStyle = '#fff'; b.fillRect(sx, sy, 2, 1); b.fillStyle = 'rgba(255,255,255,.4)'; b.fillRect(sx + 2, sy - 1, 10, 1); }
    { const vx = ((t * 12) % 600) - 60; b.fillStyle = '#cfd6e0'; b.fillRect(vx, 16, 4, 3); b.fillStyle = '#4a6ab0'; b.fillRect(vx - 6, 17, 5, 1); b.fillRect(vx + 5, 17, 5, 1); }
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    // 관중: 우주 헬멧
    L.crowd.forEach((c, n) => { let X = c.X + bx; if (X < -20) X += 1920; if (X > W + 20) X -= 1920; if (X < -20 || X > W + 20) return;
      const im = crowdSprite(c.k), bob = Math.sin(t * (2 + c.ph * 0.3) + c.ph) * (S.spurtSaid ? 4 : 2), Y = (c.row ? 136 : 132) - Math.abs(bob); b.drawImage(im, X | 0, Y | 0, im.width * 0.75 | 0, im.height * 0.75 | 0);
      b.strokeStyle = 'rgba(220,240,255,.8)'; b.fillStyle = 'rgba(180,220,255,.15)'; b.beginPath(); b.arc(X + 6, Y + 5, 8, 0, 7); b.fill(); b.stroke(); b.fillStyle = 'rgba(255,255,255,.7)'; b.fillRect(X + 2, Y, 2, 2); });
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const on = Math.sin(t * 3 + i) > 0; b.fillStyle = on ? '#ff3b5c' : '#5a1a26'; b.fillRect(X - 1, 130, 3, 3); }
    b.fillStyle = '#c0c4ce'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 28 - cam * U) % 1400 + 1400) % 1400 - 60; b.fillRect(X, 154, 3, 10); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#b4b8c2'); tg.addColorStop(1, '#8e929e'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    laneLines(b, this, 'rgba(255,255,255,.3)');
    moonDeco(b, cam, t, this);
    MOON_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'flag') me.moonFlag(b, X, 160, t);
      if (p.k === 'rocket') me.rocket(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function moonDeco(b, cam, t, me) {
    decoLoop(b, cam, 18, (X, k, h) => {
      if (h < 0.3) { b.fillStyle = '#7a7e8a'; b.beginPath(); b.ellipse(X + 8, 157, 9, 5, 0, Math.PI, 0); b.fill(); b.fillStyle = '#5e6270'; b.fillRect(X + 2, 155, 4, 1); }
      else if (h < 0.5) { b.fillStyle = '#cfd6e0'; b.fillRect(X, 148, 10, 12); b.fillStyle = '#5a5e6c'; b.fillRect(X + 2, 150, 6, 3); b.fillStyle = Math.sin(t * 6 + k) > 0 ? '#5dff9a' : '#245a3a'; b.fillRect(X + 3, 155, 2, 2); }
      else if (h < 0.7) { b.fillStyle = '#d9dce4'; b.fillRect(X + 4, 140, 1, 20); b.fillStyle = '#2b4a8a'; b.save(); b.translate(X + 5, 142); b.rotate(Math.sin(t * 0.5 + k) * 0.3); b.fillRect(-7, -3, 14, 6); b.restore(); }
      else if (h < 0.85) { b.strokeStyle = 'rgba(220,230,255,.6)'; b.beginPath(); b.arc(X + 6, 156, 6, Math.PI, 0); b.stroke(); b.fillStyle = '#9be59f'; b.fillRect(X + 4, 153, 2, 3); b.fillRect(X + 7, 152, 2, 4); }
      else { b.fillStyle = '#e5e8ee'; b.fillRect(X, 150, 14, 8); b.fillStyle = '#5a5e6c'; for (let q = 0; q < 3; q++) b.fillRect(X + 1 + q * 5, 158, 3, 2); b.fillStyle = '#ffd23f'; b.fillRect(X + 2, 151, 4, 3); }
    });
    decoLoop(b, cam, 22, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.5) { b.fillStyle = '#9a9eaa'; b.beginPath(); b.ellipse(X, y, 9, 3, 0, 0, 7); b.fill(); b.fillStyle = '#7a7e8a'; b.beginPath(); b.ellipse(X + 1, y + 1, 6, 2, 0, 0, 7); b.fill(); b.fillStyle = '#c8ccd6'; b.fillRect(X - 8, y - 2, 4, 1); }
      else if (h < 0.8) { b.fillStyle = 'rgba(80,84,96,.4)'; for (let q = 0; q < 4; q++) { b.fillRect(X + q * 8, y + (q % 2) * 4, 4, 2); } }
      else { b.fillStyle = '#7a7e8a'; b.fillRect(X, y, 3, 2); }
    });
  }
  function moonNear(b, cam, t, dt) {
    for (let i = 0; i < 3; i++) { const X = Math.floor((i * 340 + 120 - cam * U * 1.9) % 1020 + 1020) % 1020 - 120; b.fillStyle = '#4a4e5a'; b.beginPath(); b.ellipse(X, H + 4, 40, 22, 0, Math.PI, 0); b.fill(); b.fillStyle = '#5e6270'; b.beginPath(); b.ellipse(X - 6, H - 4, 18, 6, 0, Math.PI, 0); b.fill(); }
    for (let i = 0; i < 16; i++) { const X = ((i * 61 - t * 10) % (W + 40) + W + 40) % (W + 40) - 20, Y = 170 + (i * 19) % 90 - ((t * 6 + i * 4) % 30); b.fillStyle = 'rgba(220,224,232,.5)'; b.fillRect(X, Y, 1, 1); }
  }
  const MOON_PROPS = [{ m: -30, k: 'gate' }, { m: 60, k: 'flag' }, { m: 1050, k: 'rocket' }, { m: 'DIST', k: 'goal' }];

  // ===== 🍭 과자 왕국 =====
  function candyLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 쿠키 언덕 + 크림 지붕 성
      for (let X = 0; X < 960; X++) { const y = 26 + Math.round(12 * Math.sin(X / 70) + 4 * Math.sin(X / 21)); px(x, '#d9a066', X, y, 1, 70 - y); px(x, '#fff4e6', X, y, 1, 3); if (X % 23 < 3 && (X >> 3) % 3) px(x, '#7a4a2a', X, y + 8 + (X % 7), 2, 2); }
      for (let k = 0; k < 3; k++) { const X = 400 + k * 18; px(x, '#ffc2dd', X, 10 + k * 4, 12, 40); px(x, '#fff', X - 2, 8 + k * 4, 16, 4); px(x, '#ff6fa8', X + 2, 2 + k * 4, 8, 6); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 초콜릿 강 + 사탕 숲
      for (let y = 40; y < 60; y++) px(x, y < 44 ? '#8a4f2a' : '#6e3b1e', 0, y, 1440, 1);
      for (let i = 0; i < 40; i++) px(x, '#a8683e', hash(i * 3) * 1440, 44 + hash(i) * 14, 6 + hash(i + 1) * 8, 1);
      for (let i = 0; i < 48; i++) { const X = i * 30 + Math.floor(hash(i + 2) * 10), h = 18 + Math.floor(hash(i + 5) * 14), col = ['#ff6fa8', '#6fd3ff', '#ffd23f', '#8fe08a', '#c58bff'][i % 5];
        px(x, '#fff', X, 40 - h + 6, 2, h - 6);
        if (i % 2) { x.fillStyle = col; x.beginPath(); x.arc(X + 1, 40 - h + 4, 6, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.beginPath(); x.arc(X + 1, 40 - h + 4, 3, 0, 5); x.stroke(); }
        else { x.fillStyle = col; x.beginPath(); x.arc(X + 1, 40 - h + 2, 7, Math.PI, 0); x.fill(); px(x, '#fff', X - 5, 40 - h + 2, 13, 2); } }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 웨이퍼 관중석
      for (let r = 0; r < 4; r++) { px(x, r % 2 ? '#e8b878' : '#f2cc92', 0, 30 + r * 4, 1920, 4); for (let X = 0; X < 1920; X += 6) px(x, '#d39c58', X, 30 + r * 4, 1, 4); }
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; for (let k = 0; k < 36; k++) px(x, k % 6 < 3 ? '#ff4f6a' : '#ffffff', X, 10 + k, 3, 1); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function candyBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#ffb3d9'); g.addColorStop(0.5, '#ffd6ea'); g.addColorStop(1, '#fff0c9'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    // 솜사탕 구름
    for (let i = 0; i < 4; i++) { const X = ((i * 150 - t * 6 - cam * U * 0.04) % 620 + 620) % 620 - 80, Y = 18 + i * 9; b.fillStyle = i % 2 ? 'rgba(255,255,255,.9)' : 'rgba(200,230,255,.9)'; b.beginPath(); b.arc(X, Y, 9, 0, 7); b.arc(X + 12, Y - 4, 11, 0, 7); b.arc(X + 24, Y, 8, 0, 7); b.fill(); }
    strip(b, L.far, cam, 0.12, 52);
    const mx = strip(b, L.mid, cam, 0.35, 92);
    for (let i = 0; i < 10; i++) { const X = ((i * 53 + t * 14 - cam * U * 0.35) % W + W) % W; b.fillStyle = 'rgba(200,140,90,.8)'; b.fillRect(X, 136 + (i * 5) % 14, 5, 1); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.fillStyle = ['#ff6fa8', '#6fd3ff', '#ffd23f'][i % 3]; b.beginPath(); b.arc(X + 1, 126, 5, 0, 7); b.fill(); b.strokeStyle = '#fff'; b.beginPath(); b.arc(X + 1, 126, 3, t * 2, t * 2 + 4); b.stroke(); }
    b.fillStyle = '#ffffff'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillStyle = q % 2 ? '#ff6fa8' : '#fff'; b.fillRect(X, 154, 3, 10); }
    // 트랙: 비스킷 길 + 스프링클
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#f2c98a'); tg.addColorStop(1, '#e3b06c'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    for (let q = 0; q < 70; q++) { const X = Math.floor((q * 29 - cam * U) % 760 + 760) % 760 - 140, Y = 168 + (q * 37) % (H - 172); b.fillStyle = q % 4 ? 'rgba(190,130,70,.4)' : ['#ff6fa8', '#6fd3ff', '#8fe08a', '#ffd23f'][q % 4]; b.fillRect(X, Y, q % 4 ? 2 : 3, q % 4 ? 2 : 1); }
    laneLines(b, this, 'rgba(255,255,255,.45)');
    candyDeco(b, cam, t, this);
    CANDY_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'cake') me.cakeTower(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function candyDeco(b, cam, t, me) {
    decoLoop(b, cam, 16, (X, k, h) => {
      if (h < 0.25) { b.fillStyle = '#fff'; b.fillRect(X + 4, 144, 2, 16); const col = ['#ff6fa8', '#6fd3ff', '#ffd23f', '#c58bff'][k % 4]; b.fillStyle = col; b.beginPath(); b.arc(X + 5, 142, 6, 0, 7); b.fill(); b.strokeStyle = '#fff'; b.beginPath(); b.arc(X + 5, 142, 3.5, t + k, t + k + 4.5); b.stroke(); }
      else if (h < 0.45) { b.fillStyle = '#ffffff'; b.fillRect(X, 152, 3, 8); b.fillStyle = '#ff4f6a'; for (let q = 0; q < 4; q++) b.fillRect(X, 152 + q * 2, 3, 1); b.fillStyle = '#ffffff'; b.beginPath(); b.arc(X + 5, 152, 4, Math.PI, 0); b.fill(); b.fillStyle = '#ff4f6a'; b.fillRect(X + 3, 149, 1, 3); }
      else if (h < 0.65) { b.fillStyle = '#7a4a2a'; b.beginPath(); b.ellipse(X + 7, 156, 8, 4, 0, 0, 7); b.fill(); b.fillStyle = '#ff8fb8'; b.beginPath(); b.ellipse(X + 7, 154, 7, 3, 0, 0, 7); b.fill(); b.fillStyle = ['#fff', '#6fd3ff', '#ffd23f'][k % 3]; b.fillRect(X + 4, 153, 1, 1); b.fillRect(X + 9, 154, 1, 1); }
      else if (h < 0.85) { const j = 1 + Math.sin(t * 6 + k) * 0.1; b.fillStyle = ['#ff6f8a', '#8fe08a', '#ffb14f'][k % 3]; b.beginPath(); b.ellipse(X + 6, 160 - 5 * j, 6 / j, 5 * j, 0, Math.PI, 0); b.fillRect(X, 155, 12, 5); b.fill(); b.fillStyle = 'rgba(255,255,255,.6)'; b.fillRect(X + 3, 152, 2, 2); }
      else { b.fillStyle = '#d9a066'; b.fillRect(X, 150, 12, 10); b.fillStyle = '#fff4e6'; b.fillRect(X, 150, 12, 2); b.fillStyle = '#7a4a2a'; b.fillRect(X + 3, 154, 2, 2); b.fillRect(X + 8, 156, 2, 2); }
    });
    decoLoop(b, cam, 24, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.5) { b.fillStyle = 'rgba(122,74,42,.6)'; b.beginPath(); b.ellipse(X, y + 1, 10, 3, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(170,110,60,.8)'; b.fillRect(X - 4, y, 3, 1); }
      else if (h < 0.8) { b.fillStyle = ['#ff6fa8', '#6fd3ff', '#ffd23f'][k % 3]; b.beginPath(); b.arc(X, y, 3, 0, 7); b.fill(); b.fillStyle = 'rgba(255,255,255,.7)'; b.fillRect(X - 1, y - 2, 1, 1); }
      else { b.fillStyle = '#fff'; b.fillRect(X - 3, y, 7, 2); b.fillStyle = '#ff4f6a'; b.fillRect(X - 1, y, 2, 2); }
    });
  }
  function candyNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 280 + 60 - cam * U * 1.9) % 1120 + 1120) % 1120 - 120; for (let k = 0; k < 46; k++) { b.fillStyle = (k + Math.floor(i * 3)) % 8 < 4 ? '#ff4f6a' : '#ffffff'; b.fillRect(X, 224 + k, 6, 1); } b.strokeStyle = '#ff4f6a'; b.lineWidth = 6; b.beginPath(); b.arc(X + 9, 224, 9, Math.PI, 0); b.stroke(); b.lineWidth = 1; }
    for (let i = 0; i < 26; i++) { const X = ((i * 37 - t * 20 - cam * U * 1.2) % (W + 40) + W + 40) % (W + 40) - 20, Y = (i * 23 + t * 25) % H; b.fillStyle = ['#ff6fa8', '#6fd3ff', '#ffd23f', '#8fe08a'][i % 4]; b.fillRect(X, Y, 3, 1); }
  }
  const CANDY_PROPS = [{ m: -30, k: 'gate' }, { m: 1050, k: 'cake' }, { m: 'DIST', k: 'goal' }];

  // ===== 🍄 버섯 숲의 밤 =====
  function shroomLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 거대 고목 실루엣 숲
      for (let i = 0; i < 16; i++) { const X = i * 60 + Math.floor(hash(i) * 20), w = 10 + Math.floor(hash(i + 3) * 10); px(x, '#132a2a', X, 10, w, 60); for (let k = 0; k < 4; k++) { x.fillStyle = '#163232'; x.beginPath(); x.arc(X + w / 2 + (k - 1.5) * 14, 6 + (k % 2) * 6, 16, 0, 7); x.fill(); } }
      for (let X = 0; X < 960; X++) px(x, '#0f2222', X, 56 + Math.round(3 * Math.sin(X / 20)), 1, 14);
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 빛나는 거대 버섯들
      for (let y = 46; y < 60; y++) px(x, '#1d3a30', 0, y, 1440, 1);
      for (let i = 0; i < 36; i++) { const X = i * 40 + Math.floor(hash(i + 1) * 16), h = 14 + Math.floor(hash(i + 4) * 26), r = 7 + Math.floor(hash(i + 6) * 9), col = ['#6fffe0', '#c58bff', '#ff8ad6', '#9dff7a'][i % 4];
        px(x, '#e8e2d0', X - 2, 50 - h, 4, h); x.fillStyle = col; x.beginPath(); x.arc(X, 50 - h, r, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(X - r / 2, 50 - h - r / 2, 2, 2); x.fillRect(X + r / 3, 50 - h - r / 3, 2, 2); }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);   // 이끼 둔덕
      for (let y = 30; y < 46; y++) px(x, y < 33 ? '#3f7a4a' : '#2a5a3a', 0, y, 1920, 1);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#5a4030', X, 12, 3, 34); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function shroomBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#060f1a'); g.addColorStop(0.6, '#0f2a30'); g.addColorStop(1, '#1d4a42'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    for (let i = 0; i < 40; i++) { b.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.5 * Math.abs(Math.sin(t + i))) + ')'; b.fillRect((i * 71) % W, (i * 17) % 50, 1, 1); }
    b.fillStyle = '#e6f2c9'; b.beginPath(); b.arc(400, 26, 8, 0, 7); b.fill(); b.fillStyle = '#0f2230'; b.beginPath(); b.arc(404, 24, 7, 0, 7); b.fill();
    strip(b, L.far, cam, 0.12, 52);
    const mx = strip(b, L.mid, cam, 0.35, 92);
    // 버섯 빛 맥동 (움직이는 요소)
    for (let i = 0; i < 12; i++) { const X = ((i * 41 - cam * U * 0.35) % W + W) % W, a = 0.06 + 0.06 * Math.sin(t * 1.5 + i); b.fillStyle = 'rgba(160,255,230,' + a + ')'; b.beginPath(); b.arc(X, 118, 18, 0, 7); b.fill(); }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; const a = 0.5 + 0.5 * Math.sin(t * 3 + i); b.fillStyle = 'rgba(255,240,140,' + a + ')'; b.fillRect(X - 1, 130, 4, 4); b.fillStyle = 'rgba(255,240,140,' + a * 0.2 + ')'; b.beginPath(); b.arc(X + 1, 132, 8, 0, 7); b.fill(); }
    b.fillStyle = '#5a4030'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 155, 2, 9); }
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#3a4a38'); tg.addColorStop(1, '#2a3828'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    for (let q = 0; q < 60; q++) { const X = Math.floor((q * 31 - cam * U) % 780 + 780) % 780 - 140, Y = 168 + (q * 37) % (H - 172); b.fillStyle = q % 6 ? 'rgba(90,130,80,.35)' : 'rgba(120,255,200,.5)'; b.fillRect(X, Y, q % 6 ? 3 : 1, 1); }
    laneLines(b, this, 'rgba(160,255,200,.15)');
    shroomDeco(b, cam, t, this);
    SHROOM_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'elder') me.elderTree(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function shroomDeco(b, cam, t, me) {
    decoLoop(b, cam, 15, (X, k, h) => {
      if (h < 0.4) { const col = ['#6fffe0', '#c58bff', '#ff8ad6', '#9dff7a'][k % 4], g2 = 0.5 + 0.5 * Math.sin(t * 2 + k); b.fillStyle = 'rgba(255,255,255,.1)'; b.beginPath(); b.arc(X + 5, 150, 8 + g2 * 2, 0, 7); b.fill(); b.fillStyle = '#e8e2d0'; b.fillRect(X + 4, 150, 2, 10); b.fillStyle = col; b.beginPath(); b.arc(X + 5, 151, 5, Math.PI, 0); b.fill(); if (k % 3 === 0) { b.fillStyle = '#e8e2d0'; b.fillRect(X + 10, 155, 1, 5); b.fillStyle = col; b.beginPath(); b.arc(X + 10, 156, 3, Math.PI, 0); b.fill(); } }
      else if (h < 0.6) { b.fillStyle = '#4a3428'; b.fillRect(X, 154, 18, 6); b.fillStyle = '#5e4232'; b.beginPath(); b.arc(X + 18, 157, 3, 0, 7); b.fill(); b.fillStyle = '#3f7a4a'; b.fillRect(X + 2, 153, 8, 2); }
      else if (h < 0.8) { for (let q = 0; q < 5; q++) { b.fillStyle = '#2f6a3a'; b.save(); b.translate(X + 6, 160); b.rotate(-1 + q * 0.5 + Math.sin(t + k) * 0.08); b.fillRect(0, -1, 10, 2); b.restore(); } }
      else { b.fillStyle = '#7a8a8a'; b.beginPath(); b.ellipse(X + 6, 158, 7, 4, 0, Math.PI, 0); b.fill(); b.fillStyle = '#3f7a4a'; b.fillRect(X + 1, 155, 6, 2); }
    });
    decoLoop(b, cam, 26, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.5) { b.fillStyle = ['#6fffe0', '#c58bff', '#ff8ad6'][k % 3]; b.fillRect(X, y, 2, 2); b.fillRect(X + 5, y + 1, 1, 1); b.fillRect(X - 4, y + 2, 1, 1); }
      else { b.fillStyle = 'rgba(60,40,30,.5)'; b.fillRect(X - 8, y, 16, 2); b.fillRect(X - 4, y + 2, 8, 1); }
    });
  }
  function shroomNear(b, cam, t, dt) {
    for (let i = 0; i < 4; i++) { const X = Math.floor((i * 280 + 60 - cam * U * 1.9) % 1120 + 1120) % 1120 - 120; b.fillStyle = '#d8d0b8'; b.fillRect(X + 10, 232, 6, 38); b.fillStyle = ['#c58bff', '#6fffe0', '#ff8ad6', '#9dff7a'][i]; b.beginPath(); b.arc(X + 13, 234, 20, Math.PI, 0); b.fill(); b.fillStyle = 'rgba(255,255,255,.5)'; b.fillRect(X + 2, 224, 3, 3); b.fillRect(X + 20, 222, 3, 3); }
    for (let i = 0; i < 22; i++) { const X = ((i * 61 + Math.sin(t * 0.7 + i) * 20 - cam * U * 0.7) % (W + 40) + W + 40) % (W + 40) - 20, Y = 60 + (i * 31) % 200 + Math.sin(t * 1.3 + i * 2) * 8, a = Math.max(0, Math.sin(t * 2.5 + i * 1.7)); b.fillStyle = 'rgba(230,255,120,' + a + ')'; b.fillRect(X, Y, 2, 2); b.fillStyle = 'rgba(230,255,120,' + a * 0.25 + ')'; b.beginPath(); b.arc(X + 1, Y + 1, 5, 0, 7); b.fill(); }
  }
  const SHROOM_PROPS = [{ m: -30, k: 'gate' }, { m: 1050, k: 'elder' }, { m: 'DIST', k: 'goal' }];

  // ===== ⚙️ 태엽 시계탑 =====
  function gear(x, cx, cy, r, teeth, a, col, hole) { x.fillStyle = col; x.beginPath(); for (let k = 0; k < teeth * 2; k++) { const rr = k % 2 ? r : r * 0.82, aa = a + k * Math.PI / teeth; x.lineTo(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr); } x.closePath(); x.fill(); x.fillStyle = hole; x.beginPath(); x.arc(cx, cy, r * 0.3, 0, 7); x.fill(); }
  function clockLayers() {
    const L = {};
    { const [c, x] = mk(960, 70);   // 노을 진 도시 지붕 + 첨탑
      for (let i = 0; i < 50; i++) { const X = i * 20 + Math.floor(hash(i) * 6), w = 14 + Math.floor(hash(i + 2) * 10), y = 26 + Math.floor(hash(i + 5) * 26); px(x, '#5a3a3a', X, y, w, 70 - y); for (let k = 0; k < 6; k++) px(x, '#5a3a3a', X + k, y - k, w - 2 * k, 1); if (hash(i + 9) > 0.8) px(x, '#5a3a3a', X + w / 2 - 1, y - 18, 2, 14); if (hash(i + 7) > 0.5) px(x, '#ffcf7a', X + 4, y + 8, 2, 3); }
      L.far = c; }
    { const [c, x] = mk(1440, 60);   // 황동 파이프 · 다리
      px(x, '#6e4a2a', 0, 40, 1440, 4); px(x, '#c99a4a', 0, 40, 1440, 1);
      for (let X = 0; X < 1440; X += 48) { px(x, '#6e4a2a', X, 44, 6, 16); x.strokeStyle = '#8a6030'; x.beginPath(); x.arc(X + 24, 60, 22, Math.PI, 0); x.stroke(); }
      for (let i = 0; i < 20; i++) { const X = i * 72 + 20; px(x, '#a8783a', X, 6, 4, 34); px(x, '#c99a4a', X - 2, 6, 8, 3); px(x, '#a8783a', X, 20, 30, 3); }
      L.mid = c; }
    { const [c, x] = mk(1920, 46);
      for (let r = 0; r < 4; r++) for (let X = (r % 2) * 8; X < 1920; X += 16) px(x, r % 2 ? '#7a4a34' : '#8a5a3e', X, 30 + r * 4, 15, 3);
      for (let i = 0; i < 24; i++) { const X = i * 80 + 30; px(x, '#3a2a22', X, 6, 3, 40); px(x, '#c99a4a', X - 3, 6, 9, 2); }
      L.bank = c; }
    L.crowd = crowdList(); return L;
  }
  function clockBack(b, cam, t, dt) {
    const S = this.sim, me = this, L = this.L;
    const g = b.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#3a2a5a'); g.addColorStop(0.5, '#c86a5a'); g.addColorStop(1, '#ffc27a'); b.fillStyle = g; b.fillRect(0, 0, W, 120);
    // 하늘의 거대 톱니 (천천히 돎 — 움직이는 요소)
    gear(b, 120 - cam * 0.03 % 60, 40, 34, 14, t * 0.15, 'rgba(90,50,60,.35)', 'rgba(200,110,90,.0)');
    gear(b, 170 - cam * 0.03 % 60, 72, 20, 10, -t * 0.26, 'rgba(90,50,60,.3)', 'rgba(0,0,0,0)');
    gear(b, 360, 30, 26, 12, -t * 0.2, 'rgba(90,50,60,.25)', 'rgba(0,0,0,0)');
    strip(b, L.far, cam, 0.12, 52);
    strip(b, L.mid, cam, 0.35, 92);
    // 증기 (움직이는 요소)
    for (let i = 0; i < 6; i++) { const X = ((i * 90 - cam * U * 0.35) % 540 + 540) % 540 - 30; for (let q = 0; q < 3; q++) { const ph = (t * 0.6 + q * 0.33 + i * 0.17) % 1; b.fillStyle = 'rgba(255,240,230,' + (0.35 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + Math.sin(ph * 4) * 4, 98 - ph * 30, 3 + ph * 8, 0, 7); b.fill(); } }
    const bx = strip(b, L.bank, cam, 0.8, 122, true);
    crowdAt(b, L, bx, t, S.spurtSaid ? 1 : 0.35, 132, 136, null);
    for (let i = 0; i < 24; i++) { let X = i * 80 + 31 + bx; if (X < -20) X += 1920; if (X < -20 || X > W + 20) continue; b.fillStyle = '#ffcf7a'; b.fillRect(X - 2, 125, 6, 6); b.fillStyle = 'rgba(255,200,120,.2)'; b.beginPath(); b.arc(X + 1, 128, 9, 0, 7); b.fill(); }
    b.fillStyle = '#c99a4a'; b.fillRect(0, 158, W, 2); for (let q = 0; q < 50; q++) { const X = Math.floor((q * 14 - cam * U) % 700 + 700) % 700 - 60; b.fillRect(X, 155, 2, 9); }
    // 트랙: 황동 판 (리벳)
    const tg = b.createLinearGradient(0, 164, 0, H); tg.addColorStop(0, '#a87a44'); tg.addColorStop(1, '#7e5a32'); b.fillStyle = tg; b.fillRect(0, 164, W, H - 164);
    for (let q = 0; q < 20; q++) { const X = Math.floor((q * 40 - cam * U) % 800 + 800) % 800 - 40; b.fillStyle = 'rgba(60,40,20,.3)'; b.fillRect(X, 164, 1, H - 164); b.fillStyle = 'rgba(255,220,150,.5)'; for (let r = 0; r < 6; r++) b.fillRect(X + 3, 170 + r * 17, 2, 2); }
    laneLines(b, this, 'rgba(255,220,150,.3)');
    clockDeco(b, cam, t, this);
    CLOCK_PROPS.forEach((p) => { const X = propX(p, cam); if (X < -120 || X > W + 120) return;
      if (p.k === 'gate') me.gate(b, X + 90, 164);
      if (p.k === 'tower') me.clockTower(b, X, 160, t);
      if (p.k === 'goal') me.goal(b, X, 164); });
  }
  function clockDeco(b, cam, t, me) {
    decoLoop(b, cam, 17, (X, k, h) => {
      if (h < 0.3) { gear(b, X + 8, 150, 9, 8, t * (k % 2 ? 1 : -1), '#c99a4a', '#5a3a22'); b.fillStyle = '#5a3a22'; b.fillRect(X + 7, 150, 2, 10); }
      else if (h < 0.5) { b.fillStyle = '#6e4a2a'; b.fillRect(X, 152, 16, 8); b.fillStyle = '#c99a4a'; b.fillRect(X + 2, 148, 3, 4); for (let q = 0; q < 2; q++) { const ph = (t + q * 0.5 + h) % 1; b.fillStyle = 'rgba(255,240,230,' + (0.4 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 3, 146 - ph * 18, 2 + ph * 4, 0, 7); b.fill(); } }
      else if (h < 0.7) { b.fillStyle = '#3a2a22'; b.fillRect(X + 5, 136, 2, 24); b.fillStyle = '#f2e6d0'; b.beginPath(); b.arc(X + 6, 136, 6, 0, 7); b.fill(); b.strokeStyle = '#3a2a22'; b.beginPath(); b.moveTo(X + 6, 136); b.lineTo(X + 6 + Math.cos(t) * 4, 136 + Math.sin(t) * 4); b.moveTo(X + 6, 136); b.lineTo(X + 6 + Math.cos(t / 12) * 3, 136 + Math.sin(t / 12) * 3); b.stroke(); }
      else if (h < 0.85) { const sw = Math.sin(t * 3 + k) * 0.5; b.fillStyle = '#5a3a22'; b.fillRect(X, 140, 12, 20); b.save(); b.translate(X + 6, 144); b.rotate(sw); b.fillStyle = '#c99a4a'; b.fillRect(0, 0, 1, 10); b.beginPath(); b.arc(0.5, 11, 2.5, 0, 7); b.fill(); b.restore(); }
      else { b.fillStyle = '#8a6030'; b.beginPath(); b.ellipse(X + 6, 158, 8, 3, 0, Math.PI, 0); b.fill(); b.fillStyle = '#c99a4a'; b.fillRect(X + 2, 156, 2, 1); b.fillRect(X + 8, 155, 2, 1); }
    });
    decoLoop(b, cam, 28, (X, k, h) => {
      const y = me.gy(k % me.N) - me.gap / 2 + 6;
      if (h < 0.5) { gear(b, X, y, 4, 6, t * 2 + k, 'rgba(90,60,30,.7)', 'rgba(168,122,68,1)'); }
      else { b.fillStyle = 'rgba(255,220,150,.5)'; b.fillRect(X - 6, y, 2, 2); b.fillRect(X + 4, y, 2, 2); }
    });
  }
  function clockNear(b, cam, t, dt) {
    for (let i = 0; i < 3; i++) { const X = Math.floor((i * 340 + 120 - cam * U * 1.9) % 1020 + 1020) % 1020 - 120; gear(b, X, H + 6, 34, 14, t * 0.6 * (i % 2 ? 1 : -1), '#5a3a22', '#2a1a12'); }
    for (let i = 0; i < 6; i++) { const X = ((i * 97 + t * 14) % (W + 60)) - 30, Y = 40 + (i * 23) % 120 + Math.sin(t + i) * 4; b.fillStyle = 'rgba(255,230,200,.25)'; b.beginPath(); b.arc(X, Y, 6 + (i % 3) * 3, 0, 7); b.fill(); }
  }
  const CLOCK_PROPS = [{ m: -30, k: 'gate' }, { m: 1050, k: 'tower' }, { m: 'DIST', k: 'goal' }];

  function crowdList() { const pool = Object.keys(SPR.ANIMALS).filter((k) => !SPR.ANIMALS[k].locked && !SPR.ANIMALS[k].float); const a = []; for (let i = 0; i < 120; i++) a.push({ X: i * 16 + Math.floor(hash(i) * 6), k: pool[Math.floor(hash(i + 17) * pool.length)], row: hash(i + 9) > 0.5 ? 1 : 0, ph: hash(i + 1) * 6 }); return a; }

  // 맵마다: 배경 · 근경 · 날씨 효과 색
  const THEMES = {
    sakura: { build: sakuraLayers, back: sakuraBack, near: sakuraNear, storm: ['rgba(255,190,210,.22)', '#ffd1dc', '#f39ab3', 'rgba(250,190,210,.95)'], breeze: ['rgba(160,240,170,.85)', '#9be59f'] },
    neon: { build: neonLayers, back: neonBack, near: neonNear, storm: ['rgba(20,16,40,.55)', '#ffe14f', '#3ff0ff', 'rgba(40,34,70,.95)'], breeze: ['rgba(255,79,163,.9)', '#3ff0ff'] },
    aurora: { build: auroraLayers, back: auroraBack, near: auroraNear, storm: ['rgba(230,245,255,.5)', '#ffffff', '#bfe3ff', 'rgba(235,248,255,.95)'], breeze: ['rgba(92,255,176,.9)', '#b07bff'] },
    lava: { build: lavaLayers, back: lavaBack, near: lavaNear, storm: ['rgba(60,50,50,.55)', '#8a8080', '#5a5050', 'rgba(70,60,60,.95)'], breeze: ['rgba(255,120,40,.95)', '#ffd86a'] },
    reef: { build: reefLayers, back: reefBack, near: reefNear, storm: ['rgba(120,200,240,.35)', '#e6f8ff', '#5fd3e8', 'rgba(150,220,250,.9)'], breeze: ['rgba(120,240,220,.95)', '#ffffff'] },
    sky: { build: skyLayers, back: skyBack, near: skyNear, storm: ['rgba(220,230,245,.5)', '#ffffff', '#b9c8e6', 'rgba(230,238,250,.95)'], breeze: ['rgba(255,255,255,.95)', '#ffe36b'] },
    ghost: { build: ghostLayers, back: ghostBack, near: ghostNear, storm: ['rgba(200,190,240,.45)', '#ffffff', '#c9b8f6', 'rgba(220,210,250,.95)'], breeze: ['rgba(157,255,190,.95)', '#ffffff'] },
    moon: { build: moonLayers, back: moonBack, near: moonNear, storm: ['rgba(255,220,120,.35)', '#fff3b0', '#ffb04a', 'rgba(255,230,150,.9)'], breeze: ['rgba(140,210,255,.95)', '#ffffff'] },
    candy: { build: candyLayers, back: candyBack, near: candyNear, storm: ['rgba(255,170,90,.4)', '#ffb04a', '#d9822b', 'rgba(230,150,60,.95)'], breeze: ['rgba(255,111,168,.95)', '#6fd3ff'] },
    shroom: { build: shroomLayers, back: shroomBack, near: shroomNear, storm: ['rgba(200,160,255,.4)', '#e6ccff', '#9dff7a', 'rgba(210,180,255,.95)'], breeze: ['rgba(111,255,224,.95)', '#e6ff7a'] },
    clock: { build: clockLayers, back: clockBack, near: clockNear, storm: ['rgba(210,200,255,.4)', '#ffffff', '#b9b0e6', 'rgba(220,210,250,.95)'], breeze: ['rgba(255,207,122,.95)', '#fff2c0'] },
    desert: { build: desertLayers, back: desertBack, near: desertNear, storm: ['rgba(214,170,110,.45)', '#e8c18a', '#b98650', 'rgba(205,160,100,.95)'], breeze: ['rgba(255,214,120,.9)', '#fff2c0'] }
  };
  const layerCache = {};
  function themeLayers(k) { k = THEMES[k] ? k : 'sakura'; return layerCache[k] || (layerCache[k] = THEMES[k].build()); }

  // ---------- 화면 ----------
  function View(cv, opts) {
    this.cv = cv; this.x = cv.getContext('2d'); this.o = opts || {};
    this.buf = document.createElement('canvas'); this.buf.width = W; this.buf.height = H; this.b = this.buf.getContext('2d'); this.b.imageSmoothingEnabled = false;
    this.L = null; this.cam = 0; this.parts = []; this.cap = null; this.capQ = []; this.lastLine = {}; this.cut = null; this.evN = 0; this.photo = null;
    this.slow = 1; this.shake = 0;
  }
  View.prototype.setRace = function (sim, entries, meId) {
    this.sim = sim; this.ent = entries; this.L = themeLayers(sim.map); this.me = entries.findIndex((e) => e.id && e.id === meId);
    this.N = entries.length; this.gap = this.N <= 2 ? 30 : this.N <= 4 ? 18 : 15;
    this.gy0 = this.N <= 2 ? 196 : 172; this.focus = null; this.pops = {};
    this.cam = 0; this.evN = 0; this.rankHist = []; this.hl = null; this.resK = null; this.closeSaid = false; this.c300 = this.c200 = this.c100 = 0; this.cx = this.cy = null; this.parts = []; this.cut = null; this.capQ = []; this.photo = null; this.flash = 0;
    this.names = entries.map((e) => e.name || e.animal);
    // 사진 판정이 필요한지 미리 알아요 (결과는 이미 정해져 있으니 연출 시점만)
    const R2 = root.EB_CHAMPSIM2.runAll(sim.seed0 || 0, sim.map, entries.map((e) => ({ animal: e.animal })), sim.opt);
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
      else if (e.k === 'bwarn') { const B = C.BOSS[S.map], ART = B.art && root.EB_BOSSART && root.EB_BOSSART.BOSS[B.art]; if (ART) this.parts.push({ k: 'bseq', art: B.art, i: e.ids[0], ids: e.ids, t: 0, life: ART.LIFE, rw: S.run[e.ids[0]].x - 25 }); else this.parts.push({ k: 'bwarn', i: e.ids[0], ids: e.ids, t: 0, life: C.BOSS.warn }); this.capQ.unshift({ s: '⚠️ ' + B.ic + ' ' + B.n + ' 등장!', t: S.t }); this.focus = { i: e.ids[0], t: 2.6 }; const AR = B.art && root.EB_BOSSART && root.EB_BOSSART.BOSS[B.art]; this.bossZoom = AR ? AR.LIFE + 0.4 : (B.warn || C.BOSS.warn) + 2.2; }
      else if (e.k === 'boss') { const B = C.BOSS[S.map]; if (!B.art) this.parts.push({ k: 'boss', i: e.ids[0], ids: e.ids, t: 0, life: 1.8 }); e.ids.forEach((i) => { this.parts.push({ k: 'bhit', i, t: 0, life: Math.min(e.dur, 1.6), buff: B.eff === 'tail' }); }); this.capQ.unshift({ s: B.line, t: S.t }); this.shake = 0.35; }
      else if (e.k === 'finale') { if (!this.o.skip) this.cut = { i: e.i, t: 0, n: C.FINALE.n + '!', gold: true }; this.focus = { i: e.i, t: 3 }; if (!this.o.reduce) { this.flashC = { c: '255,215,80', t: 0.5 }; this.shake = 0.3; } this.capQ.unshift({ s: '✨ ' + this.nm(e.i) + ', 막판 각성!! 아무도 못 막아요!', t: S.t }); this.parts.push({ k: 'burst', i: e.i, t: 0, life: 0.8, c: '#ffd23f' }); }
      else if (e.k === 'hwarn') { e.ids.forEach((i) => this.parts.push({ k: 'hz', i, t: 0, life: C.HAZARD.warn + 1.3, wx: null })); }
      else if (e.k === 'haz') { const Hc = C.HAZARD[S.map]; this.capQ.unshift({ s: Hc.ic + ' ' + e.ids.map((i) => this.nm(i)).join(', ') + ', ' + Hc.line, t: S.t }); }
      else if (e.k === 'warn') this.parts.push({ k: 'warn', i: e.i, t: 0, life: C.WEATHER.warn, buff: e.buff });
      else if (e.k === 'wx') { this.say('weather', { a: n(e.i), w: C.MAPS[S.map].debuff.line }); this.parts.push({ k: 'storm', i: e.i, t: 0, life: e.dur }); }
      else if (e.k === 'buff') { this.say('buff', { a: n(e.i) }); this.parts.push({ k: 'breeze', i: e.i, t: 0, life: e.dur }); }
      else if (e.k === 'ult') { const U = root.EB_CHAMPSIM2.charOf(this.ent[e.i].animal).ult; if (!this.o.skip) this.cut = { i: e.i, t: 0, n: this.ent[e.i].mystery ? '??? 궁극기' : U.n }; this.focus = { i: e.i, t: 2.4 }; this.capQ.push(U.line[Math.floor(Math.random() * U.line.length)]); }
      else if (e.k === 'ultgo') { this.shake = 0.3; this.focus = { i: e.i, t: 1.4 }; this.flashC = { c: LANE_COL[e.i], t: 0.18 }; this.pops[e.i] = 0.45; this.parts.push({ k: 'burst', i: e.i, t: 0, life: 0.7 }); }
      else if (e.k === 'ultpow' && e.p > 1.25 && !(this.bossZoom > 0)) this.capQ.unshift({ s: '🔥 역전 파워 ×' + e.p.toFixed(1) + '! ' + this.nm(e.i) + ', 뒤에서 터집니다!', t: S.t });
      else if (e.k === 'warp') { this.parts.push({ k: 'pop', i: e.i, t: 0, life: 0.5 }); this.parts.push({ k: 'arc', i: e.i, t: 0, life: 0.8, x0: e.x0, d: e.d }); }
      else if (e.k === 'hit') this.capQ.push({ s: this.nm(e.i) + ' 당했습니다!', t: S.t });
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
    const cam = Math.round(this.cam * U) / U;   // 1.24: 카메라를 픽셀 단위로 맞춰서 지직거림 방지
    const TH = THEMES[S.map] || THEMES.sakura;
    TH.back.call(this, b, cam, t, dt);
    courseDeco.call(this, b, cam, t);
    for (let d = 100; d < C.DIST; d += 100) { const X = (d - cam) * U + 40; if (X < -10 || X > W + 10) continue; b.fillStyle = '#fff'; b.fillRect(X, 150, 2, 12); b.fillStyle = '#3a2a24'; b.fillRect(X - 9, 144, 20, 8); b.fillStyle = '#fff'; b.font = 'bold 6px sans-serif'; b.textAlign = 'center'; b.fillText((C.DIST - d) + '', X + 1, 150); }
    const sp = (C.DIST - C.SPURT_DEFAULT.at - cam) * U + 40; if (sp > -10 && sp < W + 10) { b.fillStyle = 'rgba(255,90,60,.6)'; b.fillRect(sp, 166, 2, H - 166); }
    // 캐릭터 (뒤 레인부터)
    // 보스는 서 있는 바닥 높이로 캐릭터와 앞뒤를 정해요 (둑 위 보스는 모든 레인 뒤)
    const BA = root.EB_BOSSART, bq = this.parts.filter((p) => p.k === 'bseq'); if (BA) { BA.layer = 'back'; BA.front = []; }
    const bossAt = (p) => { const r = S.run[p.i]; p.gyNow = me.bseqDraw(b, p, cam, S, r) ; p.done = true; };
    bq.forEach((p) => { p.done = false; });
    S.run.map((r, i) => i).sort((a, c) => me.gy(a) - me.gy(c)).forEach((i) => { const y = me.gy(i); bq.forEach((p) => { if (!p.done && (p.gyNow == null ? me.gy(0) - me.gap : p.gyNow) <= y) bossAt(p); }); me.runner(b, S.run[i], i, cam, t, dt); });
    bq.forEach((p) => { if (!p.done) bossAt(p); }); if (BA) BA.layer = null;
    // 효과 입자
    this.fx(b, cam, dt);
    if (root.EB_BOSSART && root.EB_BOSSART.front) { root.EB_BOSSART.front.forEach((f) => f()); root.EB_BOSSART.front = []; }
    // 6) 근경: 벚꽃 가지 · 등불 기둥 · 흩날리는 꽃잎 (빠르게)
    TH.near.call(this, b, cam, t, dt);
    // 순위 기록 (명장면 계산용, 1초마다)
    if (!this.rankHist) this.rankHist = []; if (Math.floor(t) > this.rankHist.length && t > 4 && !S.done) this.rankHist.push(S.run.map((r) => r.rank));
    // 박진감: 스퍼트·궁극기 때 화면 전체 속도선
    const hot = S.spurtSaid || S.run.some((r) => r.ult && r.ult.ph === 'go');
    if (hot && !S.done) { b.fillStyle = 'rgba(255,255,255,.5)'; for (let q = 0; q < 16; q++) { const y = 150 + ((q * 37) % 115), len = 30 + (q * 13) % 50, xx = ((q * 97 - t * 900) % (W + 200) + W + 200) % (W + 200) - 100; b.fillRect(xx, y, len, 1); } }
    // 카메라 줌: 평소 ×3, 결승 앞 접전이면 ×4 (정수 배율만) — 화면 흔들림은 약하게
    const cw = this.cv.width, ch = this.cv.height, base = Math.max(1, Math.floor(Math.min(cw / W, ch / H)));
    const lead2 = S.run.slice().sort((a, c) => c.x - a.x);
    const near = !S.done && lead2[0].x > C.DIST - 180 && (!lead2[1] || lead2[0].x - lead2[1].x < 12);
    if (this.bossZoom > 0) this.bossZoom -= dt;
    const Z = this.o.reduce ? base + 1 : this.resK != null || this.count > 0 || (this.bossZoom > 0 && !this.o.skip) ? base : (near ? base + 2 : base + 1);
    this.zoom = Z;
    const vw = Math.floor(cw / Z), vh = Math.floor(ch / Z);
    if (this.focus) { this.focus.t -= dt; if (this.focus.t <= 0) this.focus = null; }
    const fr0 = this.focus && !near ? S.run[this.focus.i] : null;
    const fx0 = fr0 ? (fr0.x - cam) * U + 40 : this.me >= 0 && !near ? (S.run[this.me].x - cam) * U + 40 : (lead2[0].x - cam) * U + 40 - (near ? 20 : 0);
    let sx = Math.round(Math.max(0, Math.min(W - vw, fx0 - vw * 0.5))), sy = Math.round(Math.max(0, Math.min(H - vh, (this.gy0 + this.gy(this.N - 1)) / 2 - vh * 0.55)));
    if (this.o.reduce) this.shake = 0;
    if (this.shake > 0) { this.shake -= dt; sx = Math.max(0, Math.min(W - vw, sx + (Math.random() < 0.5 ? -1 : 1))); sy = Math.max(0, Math.min(H - vh, sy + (Math.random() < 0.5 ? -1 : 1))); }
    // 1.24: 확대 화면이 1px씩 왔다 갔다 떨리지 않게 — 목표가 조금 움직일 땐 따라가지 않고(데드존), 움직일 땐 부드럽게
    const shk = this.shake > 0;
    if (this.cx == null || shk) { this.cx = this.cx == null ? sx : sx; } else { const dx = sx - this.cx; if (Math.abs(dx) > 10) this.cx += (dx - Math.sign(dx) * 10) * Math.min(1, dt * 4); }
    if (this.cy == null || shk) { this.cy = sy; } else { const dy = sy - this.cy; if (Math.abs(dy) > 6) this.cy += (dy - Math.sign(dy) * 6) * Math.min(1, dt * 4); }
    if (Z !== this.lastZ) { this.cx = sx; this.cy = sy; this.lastZ = Z; }
    const X0 = Math.round(this.cx), Y0 = Math.round(this.cy);
    this.view = { X0, Y0, Z };
    this.x.imageSmoothingEnabled = false; this.x.fillStyle = '#000'; this.x.fillRect(0, 0, cw, ch);
    this.x.drawImage(this.buf, X0, Y0, vw, vh, 0, 0, vw * Z, vh * Z);
    // HUD는 화면 해상도로 따로 (글자가 또렷하게, 캐릭터를 가리지 않게)
    const hs = cw / W; this.x.save(); this.x.scale(hs, hs);
    if (!this.hideHud) this.hud(this.x, t, dt);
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
    // 1.23.4: 결승선을 크게 — 바닥 체크 띠 · 양쪽 기둥 · 'FINISH' 현수막 · 깃발
    for (let r2 = 0; r2 < (H - gy) / 4; r2++) for (let c = 0; c < 3; c++) { b.fillStyle = (r2 + c) % 2 ? '#2b2622' : '#fff'; b.fillRect(X + c * 4, gy + r2 * 4, 4, 4); }
    b.fillStyle = 'rgba(255,255,255,.18)'; b.fillRect(X - 6, gy, 24, H - gy);
    b.fillStyle = '#7a3b2e'; b.fillRect(X - 4, gy - 92, 6, 92); b.fillRect(X + 12, gy - 92, 6, 92);
    b.fillStyle = '#e5484d'; b.fillRect(X - 30, gy - 96, 74, 20); b.fillStyle = '#ffd23f'; b.fillRect(X - 30, gy - 96, 74, 3); b.fillRect(X - 30, gy - 79, 74, 3);
    b.fillStyle = '#fff'; b.font = 'bold 12px sans-serif'; b.textAlign = 'center'; b.fillText('FINISH', X + 7, gy - 82);
    for (let q = 0; q < 6; q++) { b.fillStyle = ['#e5484d', '#ffd23f', '#3b82f6', '#3f9a56', '#a855f7', '#f6a04a'][q]; b.beginPath(); b.moveTo(X - 28 + q * 12, gy - 76); b.lineTo(X - 22 + q * 12, gy - 68); b.lineTo(X - 16 + q * 12, gy - 76); b.fill(); }
    return;
    for (let r = 0; r < (H - gy) / 4; r++) for (let c = 0; c < 2; c++) { b.fillStyle = (r + c) % 2 ? '#2b2622' : '#fff'; b.fillRect(X + c * 3, gy + r * 4, 3, 4); }
    b.fillStyle = '#7a3b2e'; b.fillRect(X - 2, gy - 56, 4, 56); b.fillRect(X - 2, gy - 56, 34, 4);
    b.fillStyle = '#e5484d'; b.fillRect(X + 2, gy - 52, 26, 10); b.fillStyle = '#fff'; b.font = 'bold 7px sans-serif'; b.textAlign = 'center'; b.fillText('GOAL', X + 15, gy - 44);
  };
  View.prototype.neonCart = function (b, X, gy, col, t) {   // 포장마차 (네온)
    b.fillStyle = 'rgba(0,0,0,.3)'; b.fillRect(X - 2, gy - 1, 36, 2);
    b.fillStyle = '#3a3352'; b.fillRect(X, gy - 14, 32, 14); b.fillStyle = '#ffd88a'; b.fillRect(X + 3, gy - 11, 26, 5);
    b.fillStyle = '#22203a'; b.fillRect(X + 1, gy - 28, 2, 14); b.fillRect(X + 29, gy - 28, 2, 14);
    b.fillStyle = col; b.globalAlpha = 0.75 + 0.25 * Math.sin(t * 8); b.fillRect(X - 2, gy - 30, 36, 4); b.globalAlpha = 1;
    b.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 3; k++) b.fillRect(X + 8 + k * 8, gy - 20 - ((t * 10 + k * 4) % 8), 1, 2);
  };
  View.prototype.neonTower = function (b, X, gy, t) {   // 결승 구간 상징: 거대한 네온 전광판 (EDGEBUDS CUP)
    b.fillStyle = '#1b1830'; b.fillRect(X, gy - 120, 8, 120); b.fillRect(X + 40, gy - 120, 8, 120);
    b.fillStyle = '#100e1e'; b.fillRect(X - 18, gy - 128, 84, 46);
    const cols = ['#ff4fa3', '#3ff0ff', '#ffe14f']; b.strokeStyle = cols[Math.floor(t * 2) % 3]; b.lineWidth = 2; b.strokeRect(X - 17, gy - 127, 82, 44);
    b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('EDGEBUDS', X + 24, gy - 110); b.fillStyle = '#ffe14f'; b.fillText('CUP', X + 24, gy - 99);
    const on = Math.sin(t * 6) > 0; b.fillStyle = on ? '#ff4fa3' : '#7a2650'; [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]].forEach(([a, c]) => { b.fillRect(X + 2 + c * 3, gy - 95 + a * 3, 3, 3); b.fillRect(X + 37 + c * 3, gy - 95 + a * 3, 3, 3); });
  };
  View.prototype.igloo = function (b, X, gy) {
    b.fillStyle = 'rgba(80,120,160,.2)'; b.fillRect(X - 2, gy - 1, 34, 2);
    b.fillStyle = '#f4f9ff'; b.beginPath(); b.arc(X + 15, gy, 15, Math.PI, 0); b.fill();
    b.strokeStyle = '#bcd3ea'; b.lineWidth = 1; for (let k = 1; k < 3; k++) { b.beginPath(); b.arc(X + 15, gy, 15 - k * 5, Math.PI, 0); b.stroke(); }
    b.fillStyle = '#5a7896'; b.beginPath(); b.arc(X + 15, gy, 5, Math.PI, 0); b.fill();
  };
  View.prototype.crystal = function (b, X, gy, t) {   // 결승 구간 상징: 거대한 얼음 결정
    b.fillStyle = 'rgba(60,110,160,.2)'; b.fillRect(X - 34, gy - 2, 80, 3);
    [[-22, 52, 9], [0, 104, 14], [20, 70, 10], [34, 40, 7]].forEach(([dx, h, w], i) => {
      b.fillStyle = i % 2 ? '#a9dcff' : '#d6f0ff'; b.beginPath(); b.moveTo(X + dx - w, gy); b.lineTo(X + dx - w, gy - h + w); b.lineTo(X + dx, gy - h); b.lineTo(X + dx + w, gy - h + w); b.lineTo(X + dx + w, gy); b.fill();
      b.fillStyle = 'rgba(255,255,255,.7)'; b.fillRect(X + dx - w + 2, gy - h + w + 2, 2, h - w - 6); });
    const s = Math.abs(Math.sin(t * 2)); b.fillStyle = 'rgba(255,255,255,' + s + ')'; b.fillRect(X - 1, gy - 108, 2, 8); b.fillRect(X - 4, gy - 105, 8, 2);
    b.fillStyle = 'rgba(160,230,255,.15)'; b.beginPath(); b.arc(X, gy - 50, 60, 0, 7); b.fill();
  };
  View.prototype.cactus = function (b, X, gy) {
    b.fillStyle = 'rgba(0,0,0,.15)'; b.fillRect(X - 6, gy - 1, 20, 2);
    b.fillStyle = '#4f8a3a'; b.fillRect(X, gy - 26, 6, 26); b.fillRect(X - 6, gy - 18, 6, 4); b.fillRect(X - 6, gy - 24, 4, 8); b.fillRect(X + 6, gy - 14, 6, 4); b.fillRect(X + 8, gy - 20, 4, 8);
    b.fillStyle = '#6aa84f'; b.fillRect(X + 1, gy - 26, 2, 26);
  };
  View.prototype.obelisk = function (b, X, gy, t) {   // 결승 구간 상징: 태양 문양 오벨리스크
    b.fillStyle = 'rgba(80,50,20,.25)'; b.fillRect(X - 10, gy - 2, 70, 3);
    b.fillStyle = '#c99560'; b.fillRect(X, gy - 110, 20, 110); b.fillStyle = '#a8743f'; b.fillRect(X + 15, gy - 110, 5, 110);
    b.fillStyle = '#d8a877'; b.beginPath(); b.moveTo(X, gy - 110); b.lineTo(X + 10, gy - 124); b.lineTo(X + 20, gy - 110); b.fill();
    b.fillStyle = '#ffd23f'; b.beginPath(); b.arc(X + 10, gy - 88, 5, 0, 7); b.fill();
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + t; b.fillRect(X + 10 + Math.cos(a) * 8 - 1, gy - 88 + Math.sin(a) * 8 - 1, 2, 2); }
    b.fillStyle = '#8a5a34'; for (let k = 0; k < 5; k++) b.fillRect(X + 5, gy - 70 + k * 10, 8, 2);
  };
  View.prototype.chainBridge = function (b, X, gy, t) {   // 흔들리는 쇠다리 (트랙 위를 가로지르는 난간)
    const sw = Math.sin(t * 2) * 2;
    b.fillStyle = '#2a2224'; b.fillRect(X - 4, gy - 40, 4, 40); b.fillRect(X + 60, gy - 40, 4, 40);
    b.strokeStyle = '#6b5a58'; b.lineWidth = 2; b.beginPath(); b.moveTo(X, gy - 38); b.quadraticCurveTo(X + 30, gy - 26 + sw, X + 60, gy - 38); b.stroke(); b.lineWidth = 1;
    for (let k = 1; k < 6; k++) { const x2 = X + k * 10, y2 = gy - 38 + Math.sin(k / 6 * Math.PI) * (12 + sw); b.fillStyle = '#6b5a58'; b.fillRect(x2, y2, 1, gy - y2 - 20); }
  };
  View.prototype.fireAltar = function (b, X, gy, t) {   // 결승 구간 상징: 거대한 불꽃 제단
    b.fillStyle = 'rgba(0,0,0,.3)'; b.fillRect(X - 30, gy - 2, 80, 3);
    b.fillStyle = '#2a2026'; b.fillRect(X - 20, gy - 30, 60, 30); b.fillRect(X - 26, gy - 34, 72, 6); b.fillStyle = '#3d2e34'; b.fillRect(X - 14, gy - 26, 48, 2);
    for (let k = 0; k < 9; k++) { const f = Math.sin(t * 9 + k * 1.3) * 5, h = 30 + (k % 3) * 14 + f; b.fillStyle = k % 2 ? '#ff5a1f' : '#ffb04a'; b.beginPath(); b.moveTo(X - 20 + k * 7, gy - 34); b.lineTo(X - 16 + k * 7, gy - 34 - h); b.lineTo(X - 12 + k * 7, gy - 34); b.fill(); }
    b.fillStyle = 'rgba(255,120,40,.2)'; b.beginPath(); b.arc(X + 10, gy - 60, 50, 0, 7); b.fill();
  };
  View.prototype.chest = function (b, X, gy, t) {
    b.fillStyle = 'rgba(0,0,0,.15)'; b.fillRect(X - 2, gy - 1, 24, 2);
    b.fillStyle = '#8a5a34'; b.fillRect(X, gy - 10, 20, 10); const o = Math.max(0, Math.sin(t * 1.2)) * 4; b.fillStyle = '#a06c40'; b.fillRect(X, gy - 15 - o, 20, 5); b.fillStyle = '#ffd23f'; b.fillRect(X + 8, gy - 10, 4, 4); if (o > 2) { b.fillStyle = 'rgba(255,230,120,.7)'; b.fillRect(X + 2, gy - 12, 16, 2); }
  };
  View.prototype.wreck = function (b, X, gy, t) {   // 결승 구간 상징: 산호로 뒤덮인 침몰선
    b.fillStyle = 'rgba(0,0,0,.15)'; b.fillRect(X - 40, gy - 2, 120, 3);
    b.fillStyle = '#6b4a34'; b.beginPath(); b.moveTo(X - 40, gy - 30); b.lineTo(X + 80, gy - 40); b.lineTo(X + 70, gy); b.lineTo(X - 30, gy); b.fill();
    b.fillStyle = '#4a3324'; for (let k = 0; k < 6; k++) b.fillRect(X - 30 + k * 18, gy - 32 - k * 1.5, 2, 30); b.fillStyle = '#2b1e16'; b.beginPath(); b.arc(X + 10, gy - 16, 5, 0, 7); b.arc(X + 34, gy - 18, 5, 0, 7); b.fill();
    b.fillStyle = '#5a3d2a'; b.fillRect(X + 20, gy - 100, 4, 64); b.fillStyle = 'rgba(240,230,210,.75)'; b.beginPath(); b.moveTo(X + 24, gy - 96); b.lineTo(X + 50 + Math.sin(t) * 3, gy - 70); b.lineTo(X + 24, gy - 50); b.fill();
    ['#ff7f8a', '#c77dff', '#ffb14f', '#5ee6c0'].forEach((col, k) => { b.fillStyle = col; b.beginPath(); b.arc(X - 20 + k * 26, gy - 30 - k * 2, 5, 0, 7); b.fill(); });
  };
  View.prototype.windmill = function (b, X, gy, t) {   // 결승 구간 상징: 큰 풍차
    b.fillStyle = 'rgba(0,0,0,.12)'; b.fillRect(X - 20, gy - 2, 60, 3);
    b.fillStyle = '#f2e6d8'; b.beginPath(); b.moveTo(X - 10, gy); b.lineTo(X - 4, gy - 80); b.lineTo(X + 16, gy - 80); b.lineTo(X + 22, gy); b.fill(); b.fillStyle = '#c45a4a'; b.beginPath(); b.moveTo(X - 8, gy - 80); b.lineTo(X + 6, gy - 96); b.lineTo(X + 20, gy - 80); b.fill();
    b.fillStyle = '#8a6f5a'; b.fillRect(X + 2, gy - 18, 8, 18); b.fillStyle = '#9ad1ff'; b.fillRect(X + 3, gy - 56, 6, 6);
    for (let k = 0; k < 4; k++) { const a = t * 1.8 + k * 1.57, cx = X + 6, cy = gy - 80; b.save(); b.translate(cx, cy); b.rotate(a); b.fillStyle = '#fff'; b.fillRect(2, -4, 40, 8); b.strokeStyle = '#8a6f5a'; b.strokeRect(2.5, -3.5, 39, 7); b.restore(); }
    b.fillStyle = '#5a4a3a'; b.beginPath(); b.arc(X + 6, gy - 80, 3, 0, 7); b.fill();
  };
  View.prototype.carousel = function (b, X, gy, t) {   // 결승 구간 상징: 회전목마 (말 대신 둥근 좌석)
    b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(X - 46, gy - 2, 100, 3);
    b.fillStyle = '#4a3f6a'; b.fillRect(X - 44, gy - 8, 96, 8); b.fillStyle = '#c9b8d6'; b.fillRect(X - 44, gy - 9, 96, 2);
    b.fillStyle = '#e9d7f2'; b.fillRect(X + 2, gy - 80, 4, 72);
    b.fillStyle = '#7a5aa0'; b.beginPath(); b.moveTo(X - 50, gy - 74); b.lineTo(X + 4, gy - 104); b.lineTo(X + 58, gy - 74); b.fill();
    for (let k = 0; k < 9; k++) { b.fillStyle = k % 2 ? '#ffe36b' : '#c9b8d6'; b.fillRect(X - 48 + k * 12, gy - 76, 12, 4); const on = Math.sin(t * 6 + k) > 0; b.fillStyle = on ? '#ffe36b' : '#5a4a70'; b.fillRect(X - 44 + k * 12, gy - 70, 2, 2); }
    for (let k = 0; k < 4; k++) { const a = t * 1.2 + k * 1.57, px2 = X + 4 + Math.cos(a) * 34, d = Math.sin(a), py = gy - 40 + Math.sin(t * 3 + k) * 6; b.fillStyle = '#e9d7f2'; b.fillRect(px2, gy - 74, 1, 64); b.globalAlpha = d > 0 ? 1 : 0.55; b.fillStyle = ['#ff7ab8', '#7ff3ff', '#9be59f', '#ffe36b'][k]; b.beginPath(); b.ellipse(px2, py, 7, 5, 0, 0, 7); b.fill(); b.globalAlpha = 1; }
  };
  View.prototype.moonFlag = function (b, X, gy, t) {
    b.fillStyle = 'rgba(0,0,0,.2)'; b.fillRect(X - 2, gy - 1, 10, 2);
    b.fillStyle = '#d9dce4'; b.fillRect(X, gy - 36, 2, 36); b.fillStyle = '#ff6fa8'; b.fillRect(X + 2, gy - 36, 20, 12); b.fillStyle = '#fff'; b.font = 'bold 6px sans-serif'; b.textAlign = 'center'; b.fillText('EB', X + 12, gy - 28);
  };
  View.prototype.rocket = function (b, X, gy, t) {   // 결승 구간 상징: 발사대 로켓
    b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(X - 30, gy - 2, 80, 3);
    b.fillStyle = '#5a5e6c'; b.fillRect(X - 26, gy - 110, 4, 110); for (let k = 0; k < 10; k++) b.fillRect(X - 26, gy - 110 + k * 11, 14, 2);
    b.fillStyle = '#eef1f6'; b.fillRect(X - 8, gy - 96, 22, 80); b.fillStyle = '#e5484d'; b.beginPath(); b.moveTo(X - 8, gy - 96); b.lineTo(X + 3, gy - 120); b.lineTo(X + 14, gy - 96); b.fill();
    b.fillStyle = '#6fd3ff'; b.beginPath(); b.arc(X + 3, gy - 76, 5, 0, 7); b.fill(); b.fillStyle = '#e5484d'; b.beginPath(); b.moveTo(X - 8, gy - 30); b.lineTo(X - 16, gy - 14); b.lineTo(X - 8, gy - 16); b.fill(); b.beginPath(); b.moveTo(X + 14, gy - 30); b.lineTo(X + 22, gy - 14); b.lineTo(X + 14, gy - 16); b.fill();
    for (let k = 0; k < 6; k++) { const ph = (t * 1.5 + k / 6) % 1; b.fillStyle = 'rgba(230,232,240,' + (0.5 * (1 - ph)) + ')'; b.beginPath(); b.arc(X + 3 + (k % 2 ? 1 : -1) * ph * 20, gy - 10 + ph * 4, 4 + ph * 8, 0, 7); b.fill(); }
  };
  View.prototype.cakeTower = function (b, X, gy, t) {   // 결승 구간 상징: 거대 케이크 탑
    b.fillStyle = 'rgba(0,0,0,.15)'; b.fillRect(X - 40, gy - 2, 100, 3);
    [[60, 30, '#f2c98a'], [44, 26, '#ffc2dd'], [30, 22, '#fff4e6']].reduce((y, [w, h, col], i) => { b.fillStyle = col; b.fillRect(X + 10 - w / 2, y - h, w, h); b.fillStyle = i === 1 ? '#ff6fa8' : '#ffffff'; for (let q = 0; q < w; q += 6) { b.beginPath(); b.arc(X + 10 - w / 2 + q + 3, y - h, 3, 0, Math.PI); b.fill(); } return y - h; }, gy);
    b.fillStyle = '#e5484d'; b.beginPath(); b.arc(X + 10, gy - 84, 5, 0, 7); b.fill(); b.fillStyle = '#3f9a56'; b.fillRect(X + 10, gy - 92, 1, 4);
    for (let k = 0; k < 3; k++) { b.fillStyle = '#fff'; b.fillRect(X - 6 + k * 14, gy - 92, 2, 10); const f = Math.sin(t * 10 + k); b.fillStyle = '#ffb04a'; b.fillRect(X - 6 + k * 14, gy - 96 + f, 2, 3); }
  };
  View.prototype.elderTree = function (b, X, gy, t) {   // 결승 구간 상징: 빛나는 거대한 고목
    b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(X - 50, gy - 2, 120, 3);
    b.fillStyle = '#3a2a22'; b.fillRect(X - 6, gy - 80, 26, 80); b.fillRect(X - 20, gy - 8, 54, 8); b.fillRect(X - 14, gy - 16, 10, 8); b.fillRect(X + 18, gy - 14, 10, 6);
    b.fillStyle = '#1a120e'; b.beginPath(); b.ellipse(X + 7, gy - 30, 5, 9, 0, 0, 7); b.fill();
    [[-34, -96, 24], [0, -112, 30], [34, -96, 24], [-18, -80, 18], [26, -80, 18]].forEach(([dx, dy, r], i) => { b.fillStyle = i % 2 ? '#1f4a3a' : '#2a5a44'; b.beginPath(); b.arc(X + 7 + dx, gy + dy, r, 0, 7); b.fill(); });
    for (let k = 0; k < 14; k++) { const a = 0.5 + 0.5 * Math.sin(t * 2 + k * 1.3); b.fillStyle = 'rgba(230,255,120,' + a + ')'; b.fillRect(X - 30 + (k * 23) % 74, gy - 126 + (k * 17) % 56, 2, 2); }
    [['#6fffe0', -24], ['#c58bff', 34]].forEach(([col, dx]) => { b.fillStyle = '#e8e2d0'; b.fillRect(X + dx, gy - 10, 3, 10); b.fillStyle = col; b.beginPath(); b.arc(X + dx + 1, gy - 10, 7, Math.PI, 0); b.fill(); });
  };
  View.prototype.clockTower = function (b, X, gy, t) {   // 결승 구간 상징: 거대 시계탑 (뻐꾸기 문)
    b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(X - 30, gy - 2, 84, 3);
    b.fillStyle = '#7a4a34'; b.fillRect(X - 22, gy - 120, 64, 120); b.fillStyle = '#6a3e2a'; for (let r = 0; r < 12; r++) b.fillRect(X - 22 + (r % 2) * 8, gy - 120 + r * 10, 64, 1);
    b.fillStyle = '#4a2a20'; b.beginPath(); b.moveTo(X - 28, gy - 120); b.lineTo(X + 10, gy - 150); b.lineTo(X + 48, gy - 120); b.fill();
    b.fillStyle = '#f2e6d0'; b.beginPath(); b.arc(X + 10, gy - 92, 20, 0, 7); b.fill(); b.strokeStyle = '#c99a4a'; b.lineWidth = 2; b.beginPath(); b.arc(X + 10, gy - 92, 20, 0, 7); b.stroke(); b.lineWidth = 1;
    b.fillStyle = '#3a2a22'; for (let k = 0; k < 12; k++) { const a = k * 0.5236; b.fillRect(X + 10 + Math.cos(a) * 16 - 1, gy - 92 + Math.sin(a) * 16 - 1, 2, 2); }
    b.strokeStyle = '#3a2a22'; b.lineWidth = 2; b.beginPath(); b.moveTo(X + 10, gy - 92); b.lineTo(X + 10 + Math.cos(t * 2 - 1.57) * 15, gy - 92 + Math.sin(t * 2 - 1.57) * 15); b.stroke(); b.beginPath(); b.moveTo(X + 10, gy - 92); b.lineTo(X + 10 + Math.cos(t / 6 - 1.57) * 10, gy - 92 + Math.sin(t / 6 - 1.57) * 10); b.stroke(); b.lineWidth = 1;
    const open = Math.max(0, Math.sin(t * 1.3)); b.fillStyle = '#3a1e14'; b.fillRect(X + 2, gy - 132, 16, 12); b.fillStyle = '#c99a4a'; b.fillRect(X + 2, gy - 132, 16 * (1 - open), 12);
    if (open > 0.5) { b.fillStyle = '#d0d4dc'; b.fillRect(X + 6, gy - 130 + 0, 8, 6); b.fillStyle = '#ffb04a'; b.fillRect(X + 14, gy - 128, 3, 2); b.fillStyle = '#3a2a22'; b.fillRect(X + 11, gy - 129, 1, 1); }
    gear(b, X - 22, gy - 40, 14, 10, t, '#c99a4a', '#5a3a22'); gear(b, X + 42, gy - 54, 10, 8, -t * 1.4, '#c99a4a', '#5a3a22');
    b.fillStyle = '#3a1e14'; b.fillRect(X + 2, gy - 30, 16, 30);
  };
  View.prototype.bseqDraw = function (b, p, cam, S, r) {
    const gy = this.gy(p.i);
    const ART = root.EB_BOSSART.BOSS[p.art]; if (p.t >= ART.HIT && p.wx == null) p.wx = r.x; const lx = ((p.wx != null ? p.wx : r.x) - cam) * U + 40, rx = (p.rw - cam) * U + 40; if (p.t >= ART.HIT && !p.tsH) p.tsH = p.ids.map((i) => S.run[i].x);   // 1.24: 공격한 뒤엔 그 자리에 머물러요 (주자를 쫓아가지 않게)
      const ts = p.ids.map((i, k) => ({ x: ((p.tsH ? p.tsH[k] : S.run[i].x) - cam) * U + 40, gy: this.gy(i) })); if (p.wx != null) ts[0].x = lx; if (p.t >= 1.2 && !p.ts0) p.ts0 = p.ids.map((i) => S.run[i].x); const ts0 = p.ts0 ? p.ts0.map((wx, k) => ({ x: (wx - cam) * U + 40, gy: ts[k].gy })) : ts; return ART.seq(b, p.t, { ts0, rx, ry: 140, lx: p.art === 'koi' ? lx + 40 : lx, ly: this.gy(0) - this.gap - 8, ex: lx + 120, ey: 127, top: this.gy(0) - this.gap + 2, ts }); 
  };
  // ----- 맵 장애물 (경고 0.7초 → 발동 → 여운) -----
  View.prototype.hazDraw = function (b, p, X, gy, cam, S) {
    const Hc = C.HAZARD[S.map], w = C.HAZARD.warn, k = Hc.k, t = S.t;
    const hx = p.wx != null ? (p.wx - cam) * U + 40 : X, a = p.t < w ? p.t / w : 1, f = p.t < w ? 0 : (p.t - w) / (p.life - w), fade = 1 - Math.max(0, f - 0.6) / 0.4;
    if (p.t < w) {   // 예고: 발 앞 바닥에 깜빡이는 표시 + 아이콘
      if (Math.floor(p.t * 10) % 2) { b.fillStyle = 'rgba(255,200,60,.35)'; b.beginPath(); b.ellipse(X + 22, gy + 2, 14, 4, 0, 0, 7); b.fill(); }
      b.font = '12px sans-serif'; b.textAlign = 'center'; b.fillText(Hc.ic, X + 22, gy - 40 - Math.sin(p.t * 12) * 2);
    }
    b.save(); b.globalAlpha = Math.max(0, fade);
    const T = p.t - w;
    if (k === 'lantern') { const x = p.t < w ? X + 90 - a * 60 : hx + 20 - T * 30, y = gy - 8; b.save(); b.translate(x, y); b.rotate(-p.t * 9); b.fillStyle = '#ff8a5c'; b.fillRect(-6, -7, 12, 14); b.fillStyle = '#ffe1a8'; b.fillRect(-3, -4, 6, 8); b.fillStyle = '#3d2c28'; b.fillRect(-6, -8, 12, 2); b.fillRect(-6, 6, 12, 2); b.restore(); }
    if (k === 'car') { const x = hx + 26, y = p.t < w ? 280 - a * 40 : 240 - T * 160; b.fillStyle = 'rgba(0,0,0,.3)'; b.fillRect(x - 10, y + 10, 22, 4); b.fillStyle = '#e5484d'; b.fillRect(x - 10, y - 14, 22, 26); b.fillStyle = '#ff8a8a'; b.fillRect(x - 8, y - 12, 18, 6); b.fillStyle = '#9fd8ff'; b.fillRect(x - 7, y - 10, 16, 4); b.fillStyle = '#ffe36b'; b.fillRect(x - 9, y - 16, 4, 2); b.fillRect(x + 7, y - 16, 4, 2); b.fillStyle = 'rgba(255,240,150,.35)'; b.beginPath(); b.moveTo(x - 9, y - 16); b.lineTo(x - 18, y - 50); b.lineTo(x + 20, y - 50); b.lineTo(x + 11, y - 16); b.fill(); if (T > 0 && T < 0.4) { b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.fillText('빵!', x + 20, y - 20); } }
    if (k === 'ice') { b.fillStyle = 'rgba(170,220,255,.75)'; b.beginPath(); b.ellipse(hx + 18, gy + 1, 26, 5, 0, 0, 7); b.fill(); b.fillStyle = 'rgba(255,255,255,.9)'; b.fillRect(hx + 6, gy - 1, 8, 1); b.fillRect(hx + 24, gy + 2, 6, 1); if (T > 0) for (let q = 0; q < 4; q++) { b.fillStyle = '#fff'; b.fillRect(X - 6 - q * 7 - T * 20, gy - 2 - q % 2, 3, 1); } }
    if (k === 'heat') { const hh = Math.min(1, p.t / w); b.fillStyle = 'rgba(255,170,60,' + (0.25 * hh) + ')'; b.beginPath(); b.arc(X, gy - 18, 24, 0, 7); b.fill(); for (let q = 0; q < 3; q++) { b.strokeStyle = 'rgba(255,220,150,.8)'; b.beginPath(); const yy = gy - 40 - ((p.t * 20 + q * 7) % 20); b.moveTo(X - 6 + q * 6, yy); b.quadraticCurveTo(X - 3 + q * 6, yy - 4, X + q * 6, yy); b.stroke(); } if (T > 0) { b.fillStyle = '#7fd3ff'; for (let q = 0; q < 3; q++) { const ph = (T * 2 + q / 3) % 1; b.fillRect(X + 10 + q * 3, gy - 30 + ph * 16, 2, 3); } b.font = 'bold 8px sans-serif'; b.fillStyle = '#fff'; b.fillText('헉헉', X, gy - 44); } }
    if (k === 'erupt') { const x = hx + 20; b.fillStyle = '#2a1a18'; b.beginPath(); b.ellipse(x, gy + 1, 12, 4, 0, 0, 7); b.fill(); b.fillStyle = '#ff6a2a'; b.fillRect(x - 6, gy, 12, 2); if (T > 0 && T < 0.9) { const h = Math.sin(Math.min(1, T / 0.9) * Math.PI) * 70; for (let q = 0; q < 10; q++) { b.fillStyle = q % 2 ? '#ff6a2a' : '#ffcf3f'; b.beginPath(); b.arc(x + Math.sin(t * 30 + q) * 3, gy - q * h / 10, 6 - q * 0.3, 0, 7); b.fill(); } for (let q = 0; q < 8; q++) { const ang = -Math.PI * (0.2 + q * 0.08), v = 50; b.fillStyle = '#ffb04a'; b.fillRect(x + Math.cos(ang) * v * T, gy - h * 0.8 + Math.sin(ang) * v * T + 120 * T * T, 2, 2); } } }
    if (k === 'puffer') { const x = hx + 24, s2 = p.t < w ? 5 + a * 3 : 8 + Math.min(1, T * 6) * 8; b.fillStyle = '#f2c94c'; b.beginPath(); b.arc(x, gy - 10, s2, 0, 7); b.fill(); b.fillStyle = '#d9a63a'; for (let q = 0; q < 10; q++) { const an = q * 0.63; b.fillRect(x + Math.cos(an) * (s2 + 2) - 1, gy - 10 + Math.sin(an) * (s2 + 2) - 1, 2, 2); } b.fillStyle = '#2b2622'; b.fillRect(x - 5, gy - 14, 2, 2); b.fillStyle = '#fff'; b.fillRect(x - 6, gy - 15, 1, 1); b.fillStyle = '#e5484d'; b.fillRect(x - s2, gy - 9, 3, 2); }
    if (k === 'twister') { const x = hx + 24; for (let q = 0; q < 8; q++) { const yy = gy - q * 5, rr = 3 + q * 1.6, an = t * 14 + q; b.strokeStyle = 'rgba(255,255,255,.85)'; b.beginPath(); b.ellipse(x + Math.sin(t * 5 + q * 0.4) * 3, yy, rr, rr * 0.35, 0, an, an + 4); b.stroke(); } }
    if (k === 'bats') { for (let q = 0; q < 7; q++) { const x = (p.t < w ? X + 120 - a * 80 : X - T * 120) + q * 8, y = gy - 30 + Math.sin(t * 10 + q) * 6 + (q % 3) * 4, fl = Math.sin(t * 24 + q) > 0 ? 3 : -1; b.fillStyle = '#1a1424'; b.fillRect(x, y, 3, 3); b.fillRect(x - 4, y - fl, 4, 2); b.fillRect(x + 3, y - fl, 4, 2); b.fillStyle = '#ff5a5a'; b.fillRect(x + 1, y + 1, 1, 1); } }
    if (k === 'meteor') { const x = hx + 22; if (p.t < w) { const fx2 = x + 80 - a * 80, fy = gy - 120 + a * 115; b.fillStyle = 'rgba(255,200,120,.6)'; b.fillRect(fx2, fy - 2, 18, 3); b.fillStyle = '#8a7a6a'; b.beginPath(); b.arc(fx2, fy, 5, 0, 7); b.fill(); b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(x, gy + 2, 6 + a * 8, 2 + a * 2, 0, 0, 7); b.fill(); } else { b.fillStyle = '#5e6270'; b.beginPath(); b.ellipse(x, gy + 1, 14, 4, 0, 0, 7); b.fill(); b.fillStyle = '#8a7a6a'; b.beginPath(); b.arc(x, gy - 3, 5, 0, 7); b.fill(); if (T < 0.5) { for (let q = 0; q < 8; q++) { b.fillStyle = '#c8ccd6'; b.fillRect(x + Math.cos(q) * T * 60, gy - 4 - Math.abs(Math.sin(q)) * T * 40, 2, 2); } } } }
    if (k === 'choco') { b.fillStyle = '#6e3b1e'; b.beginPath(); b.ellipse(hx + 18, gy + 1, 26, 5, 0, 0, 7); b.fill(); b.fillStyle = '#8a4f2a'; b.beginPath(); b.ellipse(hx + 14, gy, 14, 2, 0, 0, 7); b.fill(); if (T > 0) { b.fillStyle = '#6e3b1e'; b.fillRect(X - 4, gy - 4 - Math.sin(t * 8) * 2, 3, 6); b.fillRect(X + 4, gy - 3, 2, 4); } }
    if (k === 'bounce') { const x = hx + 10, sq = T > 0 && T < 0.2 ? 0.5 : 1; b.fillStyle = '#e8e2d0'; b.fillRect(x - 2, gy - 8 * sq, 4, 8 * sq); b.fillStyle = '#ff8ad6'; b.beginPath(); b.ellipse(x, gy - 8 * sq, 10, 6 * sq, 0, Math.PI, 0); b.fill(); b.fillStyle = '#fff'; b.fillRect(x - 4, gy - 12 * sq, 2, 2); b.fillRect(x + 3, gy - 11 * sq, 2, 2); if (T > 0 && T < 0.8) { b.strokeStyle = '#9dff7a'; for (let q = 0; q < 3; q++) { b.beginPath(); b.arc(X, gy - 20, 10 + q * 5 + T * 20, Math.PI * 1.1, Math.PI * 1.9); b.stroke(); } b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.fillText('슝!', X + 14, gy - 46); } }
    if (k === 'cog') { const x = hx + 22, up = p.t < w ? a * 6 : 10; b.fillStyle = '#5a3a22'; b.fillRect(x - 12, gy - 1, 24, 4); b.save(); b.translate(x, gy + 2 - up); b.rotate(t * 8); b.fillStyle = '#c99a4a'; b.beginPath(); for (let q = 0; q < 16; q++) { const rr = q % 2 ? 9 : 6.5, an = q * 0.3927; b.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } b.fill(); b.fillStyle = '#5a3a22'; b.beginPath(); b.arc(0, 0, 2.5, 0, 7); b.fill(); b.restore(); }
    b.restore();
  };
  // ----- 맵 보스 그림 (경고 → 등장) -----
  View.prototype.bossDraw = function (b, p, cam, S) {
    const map = S.map, k = p.t / p.life, warn = p.k === 'bwarn', t = S.t;
    const tx = p.ids.map((i) => ({ X: (S.run[i].x - cam) * U + 40, gy: this.gy(i) }));
    const T0 = tx[0], cx = tx.reduce((a, q) => a + q.X, 0) / tx.length;
    if (warn) {   // 경고: 대상 레인 위 빨간 띠 + 느낌표 + 땅 흔들림
      if (Math.floor(p.t * 8) % 2) return;
      tx.forEach((q) => { b.fillStyle = 'rgba(255,60,60,.22)'; b.fillRect(q.X - 30, q.gy - 30, 60, 34); b.fillStyle = '#ff3b3b'; b.font = 'bold 14px sans-serif'; b.textAlign = 'center'; b.fillText('!', q.X, q.gy - 34); });
      if (map === 'sky') { b.fillStyle = 'rgba(80,100,140,.25)'; b.beginPath(); b.ellipse(cx, 175, 90, 10, 0, 0, 7); b.fill(); }
      return;
    }
    const e = Math.min(1, p.t / 0.35), out = Math.max(0, (p.t - 1.3) / 0.5), vis = e * (1 - out);
    b.save(); b.globalAlpha = Math.max(0, Math.min(1, vis + 0.2));
    if (map === 'sakura') {   // 잉어: 위에서 포물선으로 뛰어들어 첨벙
      const x = T0.X - 40 + k * 80, y = T0.gy - 20 - Math.sin(Math.min(1, k * 1.4) * Math.PI) * 70;
      b.save(); b.translate(x, y); b.rotate(-0.8 + k * 1.6); b.fillStyle = '#ff8a3d'; b.beginPath(); b.ellipse(0, 0, 26, 11, 0, 0, 7); b.fill(); b.fillStyle = '#fff'; b.beginPath(); b.ellipse(-6, -2, 9, 6, 0, 0, 7); b.fill(); b.fillStyle = '#ff8a3d'; b.beginPath(); b.moveTo(-24, 0); b.lineTo(-38, -10); b.lineTo(-34, 0); b.lineTo(-38, 10); b.fill(); b.fillStyle = '#2b2622'; b.fillRect(16, -4, 3, 3); b.fillStyle = '#e5484d'; b.fillRect(-2, -11, 8, 3); b.restore();
      if (k > 0.5) for (let q = 0; q < 10; q++) { const a = q * 0.63, rr = (k - 0.5) * 60; b.fillStyle = '#bfe8ff'; b.fillRect(T0.X + Math.cos(a) * rr, T0.gy - 10 + Math.sin(a) * rr * 0.4 - (k - 0.5) * 20, 3, 3); }
    } else if (map === 'neon') {   // 청소 로봇: 화면을 가로질러 싹 쓸기
      const x = -60 + k * (W + 120), y = 210; b.fillStyle = 'rgba(0,0,0,.3)'; b.beginPath(); b.ellipse(x, y + 26, 44, 8, 0, 0, 7); b.fill();
      b.fillStyle = '#e6e8f0'; b.beginPath(); b.ellipse(x, y, 42, 22, 0, 0, 7); b.fill(); b.fillStyle = '#3a3a4a'; b.beginPath(); b.ellipse(x, y - 4, 30, 12, 0, 0, 7); b.fill(); b.fillStyle = Math.sin(t * 20) > 0 ? '#ff3b5c' : '#3ff0ff'; b.fillRect(x - 3, y - 16, 6, 4);
      for (let q = 0; q < 6; q++) { const a = t * 18 + q; b.strokeStyle = '#ffe14f'; b.beginPath(); b.moveTo(x + 34, y + 12); b.lineTo(x + 34 + Math.cos(a) * 12, y + 12 + Math.sin(a) * 5); b.stroke(); }
      b.fillStyle = 'rgba(160,220,255,.5)'; for (let q = 0; q < 8; q++) b.fillRect(x - 50 - q * 10, y + 16 + (q % 3) * 3, 8, 2);
    } else if (map === 'aurora') {   // 눈덩이 괴물: 뒤에서 굴러와 한 명 충돌
      const x = T0.X - 160 + Math.min(1, k * 1.6) * 160, y = T0.gy - 26; b.fillStyle = 'rgba(80,120,160,.25)'; b.beginPath(); b.ellipse(x, T0.gy, 30, 5, 0, 0, 7); b.fill();
      b.fillStyle = '#f4f9ff'; b.beginPath(); b.arc(x, y, 28, 0, 7); b.fill(); b.strokeStyle = '#bcd3ea'; b.beginPath(); b.arc(x, y, 28, t * 8, t * 8 + 2); b.stroke(); b.beginPath(); b.arc(x, y, 18, t * 8 + 3, t * 8 + 4.5); b.stroke();
      b.fillStyle = '#1e2a3a'; b.fillRect(x + 6, y - 10, 5, 6); b.fillRect(x + 16, y - 10, 5, 6); b.fillRect(x + 8, y + 6, 12, 3); b.fillStyle = '#fff'; b.fillRect(x + 10, y + 6, 2, 3); b.fillRect(x + 15, y + 6, 2, 3);
    } else if (map === 'desert') {   // 거대 전갈: 모래에서 솟아 꼬리로 찌르기
      const x = (tx[0].X + (tx[1] ? tx[1].X : tx[0].X)) / 2 + 50, base = 250, rise = e * 40;
      b.fillStyle = '#d6a361'; for (let q = 0; q < 8; q++) b.fillRect(x - 40 + q * 10, base - 4 - (q % 2) * 3, 12, 6);
      b.fillStyle = '#7a3e1e'; b.beginPath(); b.ellipse(x, base - rise, 34, 14, 0, 0, 7); b.fill(); for (let q = 0; q < 4; q++) { b.fillRect(x - 30 + q * 16, base - rise + 8, 3, 14); }
      b.fillStyle = '#8a4a26'; b.beginPath(); b.ellipse(x - 44, base - rise - 4, 12, 7, 0, 0, 7); b.fill(); b.fillStyle = '#ffd23f'; b.fillRect(x - 48, base - rise - 8, 3, 3);
      let px2 = x + 28, py = base - rise; const seg = 6; for (let q = 0; q < seg; q++) { const a = -1.4 - q * 0.42 + Math.sin(t * 6) * 0.1; const nx = px2 + Math.cos(a) * 12, ny = py + Math.sin(a) * 12; b.fillStyle = '#8a4a26'; b.beginPath(); b.arc(nx, ny, 6 - q * 0.5, 0, 7); b.fill(); px2 = nx; py = ny; }
      b.fillStyle = '#2b1a10'; b.beginPath(); b.moveTo(px2, py); b.lineTo(px2 - 10, py + 10); b.lineTo(px2 - 4, py + 2); b.fill();
    } else if (map === 'lava') {   // 드래곤: 오른쪽 위에서 목을 내밀고 앞줄에 불 뿜기
      const hx = W - 70 + (1 - e) * 80, hy = 120; b.fillStyle = '#3a1a1e'; b.beginPath(); b.moveTo(W + 20, 270); b.quadraticCurveTo(W - 10, 160, hx, hy); b.lineTo(hx + 20, hy + 14); b.quadraticCurveTo(W + 10, 180, W + 40, 270); b.fill();
      b.fillStyle = '#5a2228'; b.beginPath(); b.ellipse(hx, hy, 24, 14, -0.3, 0, 7); b.fill(); b.fillStyle = '#2a1014'; b.beginPath(); b.moveTo(hx + 4, hy - 12); b.lineTo(hx + 14, hy - 30); b.lineTo(hx + 14, hy - 10); b.fill(); b.fillStyle = '#ffcf3f'; b.fillRect(hx - 6, hy - 6, 4, 3);
      if (p.t > 0.25) tx.forEach((q) => { for (let s2 = 0; s2 < 14; s2++) { const f = s2 / 14, x = hx - 20 + (q.X - hx + 20) * f, y = hy + 6 + (q.gy - 20 - hy - 6) * f + Math.sin(t * 30 + s2) * 3; b.fillStyle = s2 % 2 ? '#ff6a2a' : '#ffcf3f'; b.beginPath(); b.arc(x, y, 3 + f * 6, 0, 7); b.fill(); } });
    } else if (map === 'reef') {   // 대왕문어: 땅에서 다리가 솟아 붙잡기
      tx.forEach((q, n) => { for (let s2 = 0; s2 < 12; s2++) { const f = s2 / 12, a = Math.sin(t * 5 + s2 * 0.5 + n) * 8 * f; b.fillStyle = s2 % 3 ? '#8a3fa8' : '#a85ac8'; b.beginPath(); b.arc(q.X + 18 - f * 14 + a, q.gy + 10 - f * 50 * e, 7 - f * 4, 0, 7); b.fill(); if (s2 % 2) { b.fillStyle = '#f2c6ff'; b.fillRect(q.X + 14 - f * 14 + a, q.gy + 10 - f * 50 * e, 2, 2); } } });
      b.fillStyle = 'rgba(60,20,80,.35)'; b.beginPath(); b.ellipse(cx, 258, 60, 10, 0, 0, 7); b.fill();
    } else if (map === 'sky') {   // 구름고래: 위로 천천히 지나가며 꼬리 바람
      const x = W + 120 - k * (W + 240), y = 100 + Math.sin(t * 2) * 4; b.fillStyle = '#c9d8f2'; b.beginPath(); b.ellipse(x, y, 70, 26, 0, 0, 7); b.fill(); b.fillStyle = '#e8f0fc'; b.beginPath(); b.ellipse(x + 6, y + 10, 56, 12, 0, 0, 7); b.fill();
      b.fillStyle = '#c9d8f2'; b.beginPath(); b.moveTo(x - 64, y); b.lineTo(x - 96, y - 22); b.lineTo(x - 88, y); b.lineTo(x - 96, y + 20); b.fill(); b.fillStyle = '#2b2622'; b.fillRect(x + 44, y - 2, 4, 2); b.fillStyle = '#ffffff'; for (let q = 0; q < 3; q++) { b.beginPath(); b.arc(x + 20 + q * 8, y - 30 - ((t * 30 + q * 8) % 20), 3, 0, 7); b.fill(); }
      b.fillStyle = 'rgba(255,255,255,.6)'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillText('z z', x + 40, y - 30);
    } else if (map === 'ghost') {   // 회전목마: 바퀴 달고 레인으로 돌진
      const x = T0.X + 160 - Math.min(1, k * 1.6) * 150, y = T0.gy - 30; b.fillStyle = '#4a3f6a'; b.fillRect(x - 26, y + 14, 52, 8); b.fillStyle = '#2b2622'; b.beginPath(); b.arc(x - 16, y + 24, 5, 0, 7); b.arc(x + 16, y + 24, 5, 0, 7); b.fill();
      b.fillStyle = '#e9d7f2'; b.fillRect(x - 1, y - 30, 3, 44); b.fillStyle = '#7a5aa0'; b.beginPath(); b.moveTo(x - 30, y - 26); b.lineTo(x, y - 44); b.lineTo(x + 30, y - 26); b.fill();
      for (let q = 0; q < 3; q++) { const a = t * 5 + q * 2.1, xx = x + Math.cos(a) * 20; b.fillStyle = ['#ff7ab8', '#7ff3ff', '#ffe36b'][q]; b.beginPath(); b.ellipse(xx, y - 4 + Math.sin(t * 6 + q) * 4, 6, 4, 0, 0, 7); b.fill(); }
    } else if (map === 'moon') {   // 고장 난 로버: 선두 앞을 가로질러 멈춤
      const x = T0.X + 60, y = 180 + Math.min(1, k * 2) * (T0.gy - 200); b.fillStyle = '#e5e8ee'; b.fillRect(x - 20, y - 14, 40, 16); b.fillStyle = '#5a5e6c'; for (let q = 0; q < 3; q++) { b.beginPath(); b.arc(x - 14 + q * 14, y + 4, 5, 0, 7); b.fill(); }
      b.fillStyle = '#ffd23f'; b.fillRect(x - 16, y - 12, 10, 6); b.fillStyle = '#cfd6e0'; b.fillRect(x + 10, y - 28, 2, 14); b.strokeStyle = '#cfd6e0'; b.beginPath(); b.arc(x + 11, y - 28, 6, 3.6, 5.8); b.stroke();
      if (Math.sin(t * 25) > 0) { b.fillStyle = '#ffe36b'; b.fillRect(x + 18, y - 20, 4, 1); b.fillRect(x + 20, y - 24, 1, 4); }
      b.fillStyle = 'rgba(200,200,210,.5)'; for (let q = 0; q < 4; q++) { b.beginPath(); b.arc(x - 26 - q * 6, y - 16 - q * 4, 3 + q, 0, 7); b.fill(); }
    } else if (map === 'candy') {   // 거대 푸딩: 하늘에서 떨어져 출렁
      const land = Math.min(1, p.t / 0.3), wob = land < 1 ? 0 : Math.sin((p.t - 0.3) * 18) * Math.max(0, 1 - (p.t - 0.3)) * 0.25, x = cx, base = Math.max(...tx.map((q) => q.gy)) + 4, y = base - (1 - land) * 160;
      const w = 60 * (1 + wob), h = 50 * (1 - wob); b.fillStyle = '#ffd27a'; b.beginPath(); b.moveTo(x - w / 2, y); b.lineTo(x - w / 2.6, y - h); b.lineTo(x + w / 2.6, y - h); b.lineTo(x + w / 2, y); b.fill();
      b.fillStyle = '#7a3e1e'; b.beginPath(); b.ellipse(x, y - h, w / 2.6, 6, 0, 0, 7); b.fill(); b.fillRect(x - w / 3, y - h, 4, 10); b.fillRect(x + w / 5, y - h, 4, 14); b.fillStyle = '#e5484d'; b.beginPath(); b.arc(x, y - h - 6, 5, 0, 7); b.fill();
      b.fillStyle = 'rgba(255,255,255,.5)'; b.fillRect(x - w / 3, y - h + 12, 4, 16);
    } else if (map === 'shroom') {   // 이끼 거북: 아래에서 위로 천천히 건너기
      const x = cx + 20, y = H + 10 - Math.min(1, k * 1.5) * 70; b.fillStyle = '#6a8a5a'; b.beginPath(); b.ellipse(x, y, 58, 30, 0, Math.PI, 0); b.fill(); b.fillStyle = '#3f7a4a'; for (let q = 0; q < 6; q++) { b.beginPath(); b.arc(x - 40 + q * 16, y - 18 - (q % 2) * 6, 9, 0, 7); b.fill(); }
      [['#6fffe0', -20], ['#ff8ad6', 14]].forEach(([c2, dx]) => { b.fillStyle = '#e8e2d0'; b.fillRect(x + dx, y - 36, 2, 8); b.fillStyle = c2; b.beginPath(); b.arc(x + dx + 1, y - 36, 5, Math.PI, 0); b.fill(); });
      b.fillStyle = '#8aa070'; b.beginPath(); b.ellipse(x + 64, y - 8, 14, 10, 0, 0, 7); b.fill(); b.fillStyle = '#2b2622'; b.fillRect(x + 70, y - 12, 2, 1); b.fillRect(x + 66, y - 12, 2, 1);
    } else if (map === 'clock') {   // 기계 뻐꾸기: 위에서 급강하해 쪼기
      tx.forEach((q, n) => { const kk = Math.min(1, (p.t - n * 0.15) / 0.5); if (kk < 0) return; const x = q.X + 80 - kk * 70, y = q.gy - 120 + kk * 90;
        b.fillStyle = '#c99a4a'; b.beginPath(); b.ellipse(x, y, 16, 10, -0.5, 0, 7); b.fill(); b.fillStyle = '#a8783a'; b.beginPath(); b.moveTo(x, y - 4); b.lineTo(x + 18 + Math.sin(t * 30) * 4, y - 20); b.lineTo(x + 8, y); b.fill();
        b.fillStyle = '#e8c070'; b.beginPath(); b.arc(x - 14, y + 6, 7, 0, 7); b.fill(); b.fillStyle = '#ff7a2f'; b.beginPath(); b.moveTo(x - 20, y + 6); b.lineTo(x - 28, y + 10); b.lineTo(x - 20, y + 9); b.fill(); b.fillStyle = '#2b2622'; b.fillRect(x - 16, y + 4, 2, 2);
        gearMini(b, x + 6, y + 2, 4, t * 6); });
    }
    b.restore();
  };
  function gearMini(b, x, y, r, a) { b.fillStyle = '#7a5a30'; b.beginPath(); for (let q = 0; q < 12; q++) { const rr = q % 2 ? r : r * 0.7, aa = a + q * 0.5236; b.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } b.fill(); }
  View.prototype.branch = function (b, X, Y, i) {   // 근경 벚꽃 가지 (위에서 늘어짐) — 캐릭터를 가리지 않게 위쪽에만
    b.fillStyle = '#4a302c'; b.fillRect(X, Y, 50, 3); b.fillRect(X + 30, Y + 3, 3, 10);
    for (let k = 0; k < 9; k++) { b.fillStyle = k % 2 ? 'rgba(242,170,190,.95)' : 'rgba(250,206,216,.95)'; b.beginPath(); b.arc(X + 6 + k * 6, Y + 6 + (k % 3) * 3, 5, 0, 7); b.fill(); }
  };
  // ----- 캐릭터 -----
  const SCALE = 2;
  View.prototype.runner = function (b, r, i, cam, t, dt) {
    const S = this.sim, e = this.ent[i], X = Math.round((r.x - cam) * U + 40), gy = this.gy(i);
    if (X < -60 || X > W + 60) return;
    const pose = S.pose(r), lk = look(e.animal), ult = r.ult, U2 = root.EB_CHAMPSIM2.charOf(e.animal).ult;
    if (r.finT > 0) {   // 막판 각성: 금빛 오라 + 뒤로 흐르는 빛줄기
      const pl = 0.5 + 0.5 * Math.sin(t * 20); b.fillStyle = 'rgba(255,215,80,' + (0.25 + pl * 0.2) + ')'; b.beginPath(); b.ellipse(X, gy - 16, 26 + pl * 4, 22 + pl * 3, 0, 0, 7); b.fill();
      for (let q = 0; q < 6; q++) { const yy = gy - 30 + q * 6, L = 20 + ((t * 300 + q * 37) % 40); b.fillStyle = q % 2 ? 'rgba(255,240,150,.9)' : 'rgba(255,200,60,.8)'; b.fillRect(X - 18 - L, yy, L, 2); }
    }
    // 발이 미끄러지지 않게: 한 걸음(8프레임) 동안 몸이 이동하는 거리 = 보폭
    r._ph = (r._ph || 0) + dt * Math.max(0, r.v) / (pose === 'sprint' || pose === 'ult' ? 2.3 : 1.9) * 8 * (this.slow || 1);
    let rp = pose, pal = e.mystery ? tint(lk.pal, '#2b2622', 0.88) : lk.pal, dy = 0, rot = 0, hidden = false, extra = null, alpha = 1, sy = 1, ghosts = 0;
    if ((pose === 'ultprep' || pose === 'ult' || pose === 'ultend') && U2) {
      const L = this.ultLook(U2.id, pose, t, r, lk); rp = L.rp || (pose === 'ult' ? 'sprint' : 'ready'); if (L.pal) pal = L.pal; dy = L.dy || 0; rot = L.rot || 0; hidden = !!L.hide; alpha = L.alpha == null ? 1 : L.alpha; sy = L.sy || 1; ghosts = L.ghosts || 0; extra = U2.id;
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
    if (extra) this.ultBack(b, extra, pose, X, gy, w, h, dy, t, r, i);
    if (hidden) { if (extra === 'box') this.box(b, X, gy, t, e, lk); }
    else {
      for (let q = ghosts; q > 0; q--) { b.save(); b.globalAlpha = 0.18 * (ghosts - q + 1) / ghosts; b.translate((X - q * 9) | 0, (gy - dy) | 0); b.drawImage(im, -w / 2 | 0, -footY | 0, w, h); b.restore(); }
      const pop = this.pops[i] > 0 ? (this.pops[i] -= dt, 1.5) : 1;
      b.save(); b.globalAlpha = alpha; b.translate(X | 0, (gy - dy) | 0); if (rot) b.rotate(rot); if (sy !== 1) b.scale(1 / Math.sqrt(sy), sy); if (pop !== 1) b.scale(pop, pop);
      b.drawImage(im, -w / 2 | 0, -footY | 0, w, h); b.restore();
      if (extra) this.ultFront(b, extra, pose, X, gy, w, h, dy, t, r, i);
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
      const left = r.st ? r.stT / r.stMax : r.tailT / C.MAPS[S.map].buff.t, ic = r.st ? (r.stIc || C.MAPS[S.map].debuff.ic) : C.MAPS[S.map].buff.ic;
      b.fillStyle = 'rgba(30,20,20,.8)'; b.fillRect(X + 8, top - 6, 30, 14); b.font = '10px sans-serif'; b.textAlign = 'left'; b.fillText(ic, X + 9, top + 5);
      b.fillStyle = r.st ? '#ff7a8a' : '#7be08a'; b.fillRect(X + 22, top + 2, Math.max(1, 14 * left), 3);
    }
    if (ult && (ult.ph === 'prep' || ult.ph === 'go')) { b.fillStyle = 'rgba(30,20,20,.75)'; b.fillRect(X + 8, top + 8, 12, 9); b.font = '7px sans-serif'; b.textAlign = 'left'; b.fillText(U2.n.split(' ')[0], X + 9, top + 15); }
  };
  // ----- 궁극기 연출: 자세 바꾸기(ultLook) · 뒤에 그리는 것(ultBack) · 앞에 그리는 것(ultFront) -----
  View.prototype.ultLook = function (id, pose, t, r, lk) {
    const go = pose === 'ult', prep = pose === 'ultprep', s14 = Math.sin(t * 14);
    switch (id) {
      case 'elec': return { pal: tint(lk.pal, '#fff16a', go ? 0.35 + 0.15 * Math.sin(t * 40) : 0.2 + 0.2 * Math.sin(t * 60)), rp: go ? 'sprint' : prep ? 'ready' : 'run', dy: go ? Math.round(Math.abs(s14) * 7) : 0, rot: go ? (s14 > 0 ? -0.12 : 0.12) : 0 };
      case 'box': return { rp: prep ? 'ready' : 'run', hide: go };
      case 'pronk': return { rp: 'ready', dy: go ? Math.round(Math.abs(Math.sin(t * 9)) * 16) : prep ? -2 : 0, rot: go ? -0.1 : 0 };
      case 'floe': case 'toboggan': return { rp: 'ready', rot: go ? -1.35 : prep ? -0.4 : 0, dy: go ? (id === 'floe' ? 6 : 2) : 0 };
      case 'nose': return { rp: go ? 'sprint' : 'ready', rot: go ? -0.08 : 0 };
      case 'float': return { rp: 'ready', rot: go ? -1.75 : prep ? -0.6 : 0, dy: go ? 8 : 0 };
      case 'wheel': return { rp: go ? 'sprint' : 'ready', dy: go ? 3 : 0 };
      case 'spout': return { rp: 'ready', dy: go ? Math.round(Math.sin(Math.min(1, (r.ult.t <= 0 ? 0 : 1 - r.ult.t / 2.6)) * Math.PI) * 30) + 4 : 0, rot: go ? -0.2 : 0 };
      case 'quack': return { rp: prep ? 'ready' : 'run', sy: prep ? 1.1 : 1 };
      case 'reveal': return { rp: 'sprint', ghosts: go ? 3 : 0, rot: go ? -0.08 : 0 };
      case 'fluff': return { rp: 'ready', dy: go ? 16 + Math.round(Math.sin(t * 3) * 3) : prep ? 4 : 0 };
      case 'ball': return { rp: go ? 'sprint' : 'ready', rot: go ? -0.1 : 0 };
      case 'carrot': return { rp: 'ready', dy: go ? 12 + Math.round(Math.sin(t * 20)) : 0, rot: go ? -0.12 : 0 };
      case 'playdead': return prep ? { rp: 'ready', rot: 1.57, dy: -2 } : { rp: 'sprint', dy: go ? Math.round(Math.abs(Math.sin(t * 10)) * 4) : 0 };
      case 'roll': return { rp: 'ready', rot: go ? (t * 14) % (Math.PI * 2) : 0, dy: go ? 6 : 0 };
      case 'tongue': return { rp: 'ready', rot: prep ? -0.15 : 0 };
      case 'foxrain': return { rp: go ? 'sprint' : 'ready', dy: go ? 4 : 0 };
      case 'cart': return { rp: 'ready', dy: go ? 10 : 0, rot: go ? -0.05 : 0 };
      case 'mud': return { rp: go ? 'sprint' : 'ready', rot: go ? -0.25 : 0 };
      case 'milk': return { rp: go ? 'sprint' : 'ready', rot: go ? -0.1 : 0 };
      case 'hole': return { rp: 'ready', alpha: prep ? Math.max(0, r.ult.t / 0.6) : 1, dy: prep ? -Math.round((1 - Math.max(0, r.ult.t / 0.6)) * 14) : 0 };
      case 'awake': return pose === 'ultend' ? { rp: 'tired', dy: 0 } : { rp: go ? 'sprint' : 'ready', ghosts: go ? 2 : 0 };
      case 'glide': return { rp: 'ready', dy: go ? 20 + Math.round(Math.sin(t * 4) * 3) : 0, rot: go ? 0.12 : 0 };
      case 'egg': return { hide: go, rp: 'ready' };
      case 'ink': return { rp: go ? 'sprint' : 'ready', sy: prep ? 0.85 : 1 };
      case 'phase': return { rp: 'run', alpha: 0.35 + 0.15 * Math.sin(t * 20), ghosts: go ? 2 : 0 };
      case 'spore': return { rp: 'ready', sy: prep ? 1 + (1 - r.ult.t / 0.6) * 0.25 : 1, dy: go ? Math.round(Math.max(0, Math.sin(t * 6)) * 10) : 0 };
      case 'boing': return { rp: 'ready', dy: go ? Math.round(Math.abs(Math.sin(t * 8)) * 18) : 0, sy: go ? 1 + Math.cos(t * 16) * 0.18 : 1 };
      case 'meteor': return { rp: 'sprint', rot: go ? Math.sin(t * 30) * 0.08 : 0, ghosts: go ? 1 : 0 };
      case 'clap': return { rp: go ? 'run' : 'ready', dy: go ? Math.round(Math.abs(Math.sin(t * 12)) * 3) : 0 };
      case 'spike': return { hide: go, rp: 'ready' };
      case 'melt': return { rp: 'ready', sy: go ? 0.65 : prep ? 0.85 : 1 };
      case 'burp': return { rp: go ? 'ready' : 'ready', dy: go ? 14 + Math.round(Math.sin(t * 9) * 3) : 0, rot: go ? -0.15 : 0, sy: prep ? 1.08 : 1 };
      case 'persimmon': return { rp: 'sprint', rot: go ? Math.sin(t * 25) * 0.1 : 0, ghosts: go ? 2 : 0 };
    }
    return { rp: go ? 'sprint' : 'ready' };
  };
  const P = (b, c, x, y, w2, h2) => { b.fillStyle = c; b.fillRect(x | 0, y | 0, w2 || 1, h2 || 1); };
  View.prototype.ultBack = function (b, id, pose, X, gy, w, h, dy, t, r, i) {
    const go = pose === 'ult', prep = pose === 'ultprep', mid = gy - h * 0.4 - dy;
    switch (id) {
      case 'elec': if (go || prep) this.zap(b, X, mid, w, t, go); break;
      case 'floe': if (go) { P(b, 'rgba(40,20,10,.25)', X - 20, gy - 1, 40, 3); P(b, '#cdefff', X - 20, gy - 7, 40, 6); P(b, '#ffffff', X - 18, gy - 7, 30, 1); P(b, '#9fd4ee', X - 20, gy - 2, 40, 1); for (let q = 0; q < 5; q++) P(b, 'rgba(255,255,255,.8)', X - 26 - q * 5 - (t * 50 % 5), gy - 6 - (q % 3) * 3, 2, 2); } break;
      case 'nose': if (go) { for (let q = 0; q < 8; q++) { const fl = (t * 30 + q) % 1; P(b, q % 2 ? '#ffb02e' : '#ff5a3c', X - w * 0.45 - q * 5 - fl * 3, mid + Math.sin(q + t * 20) * 3, 5 - q * 0.4, 3); } P(b, 'rgba(255,60,60,.35)', X + w * 0.2, mid - 10, 14, 10); } break;
      case 'float': if (go || prep) { for (let x2 = -40; x2 < 30; x2 += 2) P(b, x2 % 6 ? '#5ab0e8' : '#8fd2ff', X + x2, gy - 4 + Math.sin((x2 + t * 60) / 6) * 2, 2, 4); } break;
      case 'wheel': if (go || prep) { const R = h * 0.6; b.strokeStyle = '#9b6b3e'; b.lineWidth = 3; b.beginPath(); b.arc(X, gy - R, R, 0, 7); b.stroke(); b.lineWidth = 1; for (let q = 0; q < 6; q++) { const a = t * (go ? 10 : 2) + q * 1.047; b.beginPath(); b.moveTo(X, gy - R); b.lineTo(X + Math.cos(a) * R, gy - R + Math.sin(a) * R); b.stroke(); } } break;
      case 'toboggan': if (go) for (let q = 0; q < 6; q++) P(b, 'rgba(255,255,255,.85)', X - 22 - q * 5 - (t * 60 % 5), gy - 4 - (q % 3) * 3, 3, 2); break;
      case 'spout': if (prep || go) { const top = gy - dy; for (let y2 = gy; y2 > top - 4; y2 -= 3) P(b, (y2 / 3) % 2 ? '#8fd2ff' : '#d4f0ff', X - 4 + Math.sin(y2 / 4 + t * 20) * 2, y2, 8, 3); for (let q = 0; q < 6; q++) P(b, '#d4f0ff', X - 10 + q * 4, top - 6 - Math.abs(Math.sin(t * 9 + q)) * 8, 2, 2); } break;
      case 'fluff': if (go || prep) { b.fillStyle = 'rgba(255,255,255,.95)'; [[-12, -8, 12], [0, -16, 14], [12, -8, 12], [-6, 0, 10], [8, 0, 10]].forEach(([dx, dy2, rr]) => { b.beginPath(); b.arc(X + dx, mid + dy2 + 6, rr * (prep ? 0.6 : 1), 0, 7); b.fill(); }); } break;
      case 'carrot': if (go) { b.fillStyle = '#ff8a2a'; b.beginPath(); b.moveTo(X - 22, gy - dy - 4); b.lineTo(X + 24, gy - dy + 2); b.lineTo(X - 22, gy - dy + 8); b.fill(); P(b, '#3f9a56', X - 30, gy - dy - 2, 8, 3); P(b, '#5ec275', X - 30, gy - dy + 3, 8, 3); for (let q = 0; q < 6; q++) P(b, q % 2 ? '#ffd23f' : '#ff5a3c', X - 36 - q * 5 - (t * 40 % 5), gy - dy + 2 + Math.sin(q + t * 30) * 3, 4, 3); } break;
      case 'tongue': if (prep) { const k = 1 - Math.max(0, r.ult.t) / 0.5; b.strokeStyle = '#ff7aa0'; b.lineWidth = 2; b.beginPath(); b.moveTo(X + w * 0.3, mid); b.lineTo(X + w * 0.3 + k * 70, mid - 6); b.stroke(); P(b, '#ff5a8a', X + w * 0.3 + k * 70 - 2, mid - 8, 5, 4); } break;
      case 'foxrain': if (go || prep) { b.fillStyle = 'rgba(255,255,255,.9)'; b.beginPath(); b.arc(X - 6, mid - 34, 8, 0, 7); b.arc(X + 4, mid - 36, 9, 0, 7); b.arc(X + 12, mid - 33, 6, 0, 7); b.fill(); P(b, '#ffd23f', X + 16, mid - 46, 6, 6); for (let q = 0; q < 6; q++) P(b, '#9fd4ff', X - 10 + q * 4, mid - 26 + ((t * 80 + q * 7) % 24), 1, 3); if (go) ['#e5484d', '#f6a04a', '#ffd23f', '#3f9a56', '#3b82f6', '#a855f7'].forEach((c, k) => P(b, c, X - 60, gy - 2 - k, 60, 1)); } break;
      case 'cart': if (go || prep) { P(b, '#9aa3ad', X - 16, gy - 18 - dy + 10, 30, 2); for (let x2 = -16; x2 <= 14; x2 += 5) P(b, '#9aa3ad', X + x2, gy - 18 - dy + 10, 1, 12); P(b, '#9aa3ad', X - 16, gy - 7, 30, 1); P(b, '#7b848e', X + 14, gy - 26, 2, 10); P(b, '#2b2622', X - 13, gy - 4, 5, 4); P(b, '#2b2622', X + 8, gy - 4, 5, 4); } break;
      case 'mud': if (go) for (let q = 0; q < 8; q++) P(b, q % 2 ? '#7a5232' : '#5e3e25', X - 14 - q * 6 - (t * 70 % 6), gy - 3 - Math.abs(Math.sin(q * 1.7 + t * 12)) * 8, 3, 3); break;
      case 'milk': if (go) { for (let q = 0; q < 10; q++) P(b, '#ffffff', X - w * 0.45 - q * 5, mid + 4 + Math.sin(q + t * 25) * 2, 5, 3); for (let q = 0; q < 5; q++) P(b, '#f4f8ff', X - 30 - q * 9, gy - 2 - ((t * 40 + q * 5) % 8), 2, 2); } break;
      case 'hole': if (prep) { b.fillStyle = '#2b1d15'; b.beginPath(); b.ellipse(X, gy - 1, 14, 4, 0, 0, 7); b.fill(); } if (go) { b.fillStyle = '#2b1d15'; b.beginPath(); b.ellipse(X, gy - 1, 12, 3, 0, 0, 7); b.fill(); for (let q = 0; q < 6; q++) P(b, '#8a6440', X - 12 + q * 5, gy - 6 - Math.abs(Math.sin(q + t * 10)) * 6, 2, 2); } break;
      case 'glide': if (go) { b.fillStyle = 'rgba(160,110,70,.8)'; b.beginPath(); b.moveTo(X - 16, mid - 4); b.lineTo(X + 16, mid - 8); b.lineTo(X + 12, mid + 4); b.lineTo(X - 12, mid + 6); b.fill(); } break;
      case 'egg': if (go) { b.save(); b.translate(X, gy - 14); b.rotate((t * 12) % 6.28); b.fillStyle = '#fffaf0'; b.beginPath(); b.ellipse(0, 0, 13, 15, 0, 0, 7); b.fill(); b.strokeStyle = '#d8cbb8'; b.lineWidth = 1; b.beginPath(); b.moveTo(-10, -2); b.lineTo(-4, 2); b.lineTo(0, -3); b.lineTo(5, 2); b.lineTo(10, -2); b.stroke(); b.restore(); P(b, 'rgba(40,20,10,.25)', X - 12, gy - 1, 24, 3); } break;
      case 'ink': if (go || pose === 'ultend') { for (let q = 0; q < 9; q++) { b.fillStyle = 'rgba(20,18,30,' + (0.7 - q * 0.06) + ')'; b.beginPath(); b.arc(X - w * 0.5 - q * 7, mid + Math.sin(q + t * 6) * 5, 5 + q * 0.8, 0, 7); b.fill(); } } break;
      case 'phase': if (go) for (let q = 0; q < 6; q++) P(b, 'rgba(200,220,255,.5)', X - 20 - q * 6, mid - 6 + Math.sin(t * 10 + q) * 6, 3, 3); break;
      case 'spore': if (pose === 'ult' || pose === 'ultend') { const k = pose === 'ult' ? 1 : 0.5; for (let q = 0; q < 14; q++) { const a = q * 0.45 + t * 2; b.fillStyle = 'rgba(214,180,255,' + (0.5 * k) + ')'; b.beginPath(); b.arc(X - 18 + Math.cos(a) * 14, mid + Math.sin(a) * 10, 4, 0, 7); b.fill(); } } break;
      case 'meteor': if (go || prep) { const mx = X + 70 - (prep ? 0 : (t * 60) % 40), my = 20 + (prep ? 0 : 10); b.fillStyle = '#ffb02e'; for (let q = 0; q < 6; q++) P(b, q % 2 ? '#ff5a3c' : '#ffd23f', mx + 6 + q * 5, my - 4 - q * 3, 5, 3); b.fillStyle = '#6b4a3a'; b.beginPath(); b.arc(mx, my, 7, 0, 7); b.fill(); } break;
      case 'spike': if (go) { b.save(); b.translate(X, gy - 12); b.rotate((t * 16) % 6.28); b.fillStyle = '#7a5232'; b.beginPath(); b.arc(0, 0, 11, 0, 7); b.fill(); b.fillStyle = '#3d2a1c'; for (let q = 0; q < 10; q++) { const a = q * 0.628; b.beginPath(); b.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); b.lineTo(Math.cos(a + 0.15) * 16, Math.sin(a + 0.15) * 16); b.lineTo(Math.cos(a + 0.3) * 9, Math.sin(a + 0.3) * 9); b.fill(); } b.restore(); P(b, 'rgba(40,20,10,.25)', X - 12, gy - 1, 24, 3); } break;
      case 'melt': if (go || prep) { b.fillStyle = 'rgba(170,215,245,.85)'; b.beginPath(); b.ellipse(X - 6, gy - 1, go ? 26 : 14, 3, 0, 0, 7); b.fill(); for (let q = 0; q < 5; q++) P(b, '#bfe6ff', X - 30 - q * 7, gy - 2, 4, 1); } break;
      case 'burp': if (go) { for (let q = 0; q < 10; q++) { const fl = Math.sin(t * 30 + q); P(b, q % 3 ? '#ff8a2a' : '#ffd23f', X - w * 0.5 - q * 5, mid + fl * 2 - 4, 6 - q * 0.4, 4); } } break;
      case 'persimmon': if (go) { const px2 = X - 34 - Math.sin(t * 5) * 4, py = gy - 8 - Math.abs(Math.sin(t * 9)) * 10; b.fillStyle = '#ff8a2a'; b.beginPath(); b.arc(px2, py, 6, 0, 7); b.fill(); P(b, '#3f9a56', px2 - 3, py - 8, 6, 3); } break;
    }
  };
  View.prototype.ultFront = function (b, id, pose, X, gy, w, h, dy, t, r, i) {
    const go = pose === 'ult', prep = pose === 'ultprep', top = gy - h * 0.85 - dy;
    switch (id) {
      case 'nose': if (go || prep) { b.fillStyle = '#ff2a2a'; b.beginPath(); b.arc(X + w * 0.35, gy - h * 0.55 - dy, 3 + (go ? Math.abs(Math.sin(t * 20)) * 2 : 0), 0, 7); b.fill(); } break;
      case 'float': if (go) { P(b, '#b8b0a0', X - 5, gy - 16 - dy + 8, 10, 4); P(b, '#ffffff', X - 3, gy - 16 - dy + 8, 3, 1); } break;
      case 'quack': if (go || pose === 'ultend') { b.strokeStyle = 'rgba(255,230,120,.9)'; b.lineWidth = 2; for (let q = 0; q < 3; q++) { const rr = 10 + ((t * 80 + q * 14) % 42); b.beginPath(); b.arc(X + w * 0.3, gy - h * 0.55, rr, -0.6, 0.6); b.stroke(); } } if (prep) { b.fillStyle = '#fff'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillText('…', X, top - 6); } break;
      case 'reveal': if (go) { b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText('사실 빠름', X, top - 8); } break;
      case 'ball': if (go || prep) { const bx = X + 34 + Math.sin(t * 3) * 6, by = gy - 10 - Math.abs(Math.sin(t * 7)) * 22; b.fillStyle = '#d8f04a'; b.beginPath(); b.arc(bx, by, 4, 0, 7); b.fill(); P(b, '#ffffff', bx - 3, by, 6, 1); } break;
      case 'playdead': if (prep) { b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('x_x', X, top + 18); } break;
      case 'awake': if (go) { b.strokeStyle = 'rgba(255,240,120,.9)'; b.lineWidth = 1; for (let q = 0; q < 8; q++) { const a2 = q * 0.785 + t * 4; b.beginPath(); b.moveTo(X + 4 + Math.cos(a2) * 10, gy - h * 0.6 + Math.sin(a2) * 8); b.lineTo(X + 4 + Math.cos(a2) * 18, gy - h * 0.6 + Math.sin(a2) * 14); b.stroke(); } b.fillStyle = '#ffd23f'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillText('번쩍!', X, top - 6); }
        if (prep) { b.fillStyle = '#ffd23f'; b.font = 'bold 12px sans-serif'; b.textAlign = 'center'; b.fillText('!!', X, top - 4); } if (pose === 'ultend') { b.fillStyle = '#d8e6ff'; b.font = 'bold 9px sans-serif'; b.fillText('z', X + 12, top - 4 - (t * 10 % 6)); } break;
      case 'clap': if (go) { const ph = (t * 4) % 1; b.strokeStyle = 'rgba(255,255,255,' + (1 - ph) + ')'; b.lineWidth = 2; b.beginPath(); b.ellipse(X + w * 0.4, gy - h * 0.45, 6 + ph * 22, (6 + ph * 22) * 0.7, 0, 0, 7); b.stroke(); if (ph < 0.4) { b.fillStyle = '#ffd23f'; b.font = 'bold 11px sans-serif'; b.textAlign = 'center'; b.fillText('짝!', X + w * 0.4 + 14, gy - h * 0.8); } }
      if (go) { if (Math.floor(t * 8) % 2) { b.strokeStyle = '#ffffff'; b.lineWidth = 1; for (let q = 0; q < 5; q++) { const a = -0.8 + q * 0.4; b.beginPath(); b.moveTo(X + w * 0.45 + Math.cos(a) * 4, gy - h * 0.45 + Math.sin(a) * 4); b.lineTo(X + w * 0.45 + Math.cos(a) * 9, gy - h * 0.45 + Math.sin(a) * 9); b.stroke(); } } } break;
      case 'spore': if (prep) { b.fillStyle = 'rgba(214,180,255,.6)'; b.beginPath(); b.arc(X, gy - h * 0.5, 10 + (1 - r.ult.t / 0.6) * 10, 0, 7); b.fill(); } break;
      case 'egg': if (prep) { b.fillStyle = '#fffaf0'; b.beginPath(); b.ellipse(X, gy - 10, 13, 10 * (1 - Math.max(0, r.ult.t) / 0.5) + 2, 0, 0, 7); b.fill(); } break;
      case 'meteor': if (prep) { b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('!?', X, top - 4); } break;
      case 'persimmon': if (prep) { b.fillStyle = '#ff8a2a'; b.beginPath(); b.arc(X + 24, gy - 8, 6, 0, 7); b.fill(); P(b, '#3f9a56', X + 21, gy - 16, 6, 3); b.fillStyle = '#fff'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillText('!!', X, top - 4); } break;
      case 'burp': if (prep) { b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = 'center'; b.fillText('꺽…', X, top - 4); } break;
    }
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
      if (p.k === 'bwarn' || p.k === 'boss') { this.bossDraw(b, p, cam, S); return; }
      if (p.k === 'hz') { if (p.t >= C.HAZARD.warn && p.wx == null) p.wx = r.x; this.hazDraw(b, p, X, gy, cam, S); return; }
      if (p.k === 'bseq') return;
      if (p.k === 'bhit') { const k = p.t / p.life; if (p.buff) { b.strokeStyle = 'rgba(255,255,255,.9)'; for (let q = 0; q < 4; q++) { const x0 = X - 40 - ((p.t * 120 + q * 11) % 30); b.beginPath(); b.moveTo(x0, gy - 8 - q * 6); b.lineTo(x0 + 26, gy - 8 - q * 6); b.stroke(); } } else { for (let q = 0; q < 3; q++) { const a = p.t * 6 + q * 2.1; b.fillStyle = '#ffd23f'; b.fillRect(X + Math.cos(a) * 10, gy - 40 + Math.sin(a) * 4, 3, 3); } b.fillStyle = 'rgba(255,80,60,' + (0.5 * (1 - k)) + ')'; b.beginPath(); b.arc(X, gy - 18, 16 + k * 10, 0, 7); b.fill(); } return; }
      if (p.k === 'warn') { if (Math.floor(p.t * 10) % 2) return; b.fillStyle = p.buff ? '#7be08a' : '#ffcf3f'; b.beginPath(); b.moveTo(X, gy - 66); b.lineTo(X - 7, gy - 54); b.lineTo(X + 7, gy - 54); b.fill(); b.fillStyle = '#2b2622'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('!', X, gy - 56); }
      if (p.k === 'storm') { const sc = (THEMES[S.map] || THEMES.sakura).storm; b.fillStyle = sc[0]; b.beginPath(); b.ellipse(X, gy - 18, 30, 22, 0, 0, 7); b.fill(); for (let k = 0; k < 40; k++) { const a = p.t * 7 + k * 0.45, rr = 10 + (k % 6) * 4; b.fillStyle = k % 2 ? sc[1] : sc[2]; b.fillRect(X + Math.cos(a) * rr, gy - 18 + Math.sin(a) * rr * 0.6, 3, 2); } b.fillStyle = sc[3]; b.fillRect(X - 10, gy - 27, 20, 5); if (S.map === 'neon' && (p.t * 6 | 0) % 2) { b.strokeStyle = '#ffe14f'; b.beginPath(); b.moveTo(X - 6, gy - 40); b.lineTo(X + 2, gy - 28); b.lineTo(X - 2, gy - 26); b.lineTo(X + 6, gy - 14); b.stroke(); } }
      if (p.k === 'breeze') { const bc = (THEMES[S.map] || THEMES.sakura).breeze; b.strokeStyle = bc[0]; b.lineWidth = 1; for (let k = 0; k < 4; k++) { const y0 = gy - 8 - k * 7, x0 = X - 40 - ((p.t * 90 + k * 13) % 30); b.beginPath(); b.moveTo(x0, y0); b.quadraticCurveTo(x0 + 14, y0 - 4, x0 + 28, y0); b.stroke(); } for (let k = 0; k < 5; k++) { b.fillStyle = bc[1]; b.fillRect(X - 30 + ((p.t * 70 + k * 9) % 50), gy - 20 + k * 4, 2, 1); } }
      if (p.k === 'burst') { const k = p.t / p.life; b.strokeStyle = LANE_COL[p.i]; b.lineWidth = 2; for (let q = 0; q < 14; q++) { const a = q * 0.449, r1 = 10 + k * 40, r2 = r1 + 10 + (1 - k) * 12; b.globalAlpha = 1 - k; b.beginPath(); b.moveTo(X + Math.cos(a) * r1, gy - 16 + Math.sin(a) * r1 * 0.7); b.lineTo(X + Math.cos(a) * r2, gy - 16 + Math.sin(a) * r2 * 0.7); b.stroke(); } b.globalAlpha = 1; b.strokeStyle = '#fff'; b.lineWidth = 1; b.beginPath(); b.ellipse(X, gy - 16, 8 + k * 46, (8 + k * 46) * 0.6, 0, 0, 7); b.globalAlpha = 1 - k; b.stroke(); b.globalAlpha = 1; }
      if (p.k === 'arc') { const k = Math.min(1, p.t / 0.35), x0 = (p.x0 - cam) * U + 40, x1 = X; b.strokeStyle = 'rgba(255,255,255,' + (1 - p.t / p.life) + ')'; b.lineWidth = 2; b.setLineDash([4, 3]); b.beginPath(); b.moveTo(x0, gy - 6); b.quadraticCurveTo((x0 + x1) / 2, gy - 50, x0 + (x1 - x0) * k, gy - 6 - Math.sin(k * Math.PI) * 30 * (k < 1 ? 1 : 0)); b.stroke(); b.setLineDash([]); b.fillStyle = '#2b1d15'; b.beginPath(); b.ellipse(x0, gy - 1, 12, 3, 0, 0, 7); b.fill(); b.fillStyle = '#fff'; b.font = 'bold 9px sans-serif'; b.textAlign = 'center'; b.fillText('+' + Math.round(p.d) + 'm', (x0 + x1) / 2, gy - 44); }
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
    // 화면 밖으로 뒤처진(또는 앞선) 친구: 가장자리 화살표 + 거리
    if (this.view && !S.done) { const V = this.view, Z = V.Z, sw = this.cv.width / (this.cv.width / W), ref = this.me >= 0 ? S.run[this.me] : o[0];
      S.run.forEach((r) => { if (r.fin) return; const bx = (r.x - this.cam) * U + 40, sx = (bx - V.X0) * Z / (this.cv.width / W), sy = (this.gy(r.i) - V.Y0) * Z / (this.cv.width / W) - 12;
        if (sx > -6 && sx < W + 6) return; const left = sx < 0, y = Math.max(40, Math.min(H - 40, sy)), d = Math.round(r.x - ref.x);
        b.fillStyle = 'rgba(30,22,30,.8)'; b.fillRect(left ? 2 : W - 54, y - 9, 52, 18); b.fillStyle = LANE_COL[r.i]; b.beginPath(); if (left) { b.moveTo(4, y); b.lineTo(12, y - 7); b.lineTo(12, y + 7); } else { b.moveTo(W - 4, y); b.lineTo(W - 12, y - 7); b.lineTo(W - 12, y + 7); } b.fill();
        b.fillStyle = '#fff'; b.font = 'bold 8px sans-serif'; b.textAlign = left ? 'left' : 'right'; b.fillText((r.i + 1) + '번 ' + (d > 0 ? '+' : '') + d + 'm', left ? 15 : W - 15, y + 3); }); }
    // 결승까지 남은 거리 (선두가 150m 안)
    if (!S.done && o[0].x > C.DIST - 150) { const L = Math.max(0, Math.ceil(C.DIST - o[0].x)); b.fillStyle = 'rgba(229,72,77,.9)'; b.fillRect(W / 2 - 60, 18, 120, 22); b.fillStyle = '#fff'; b.textAlign = 'center'; b.font = 'bold 13px sans-serif'; b.fillText('🏁 결승까지 ' + L + 'm', W / 2, 34); }
    if (this.o.reduce) { this.flashC = null; this.flash = 0; }
    if (this.flashC) { this.flashC.t -= dt; if (this.flashC.t <= 0) this.flashC = null; else { b.fillStyle = this.flashC.c; b.globalAlpha = this.flashC.t * 1.2; b.fillRect(0, 0, W, H); b.globalAlpha = 1; } }
    // 출발 카운트다운
    if (this.count != null && this.count > 0) { b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(0, 0, W, H); b.fillStyle = '#fff'; b.textAlign = 'center'; b.font = 'bold 54px sans-serif'; b.fillText(String(Math.ceil(this.count)), W / 2, H / 2 + 18); b.font = 'bold 12px sans-serif'; b.fillText(C.MAPS[S.map].n, W / 2, H / 2 + 40); }
    // 궁극기 컷인 (1초 안팎)
    if (this.cut) {
      const c = this.cut; c.t += dt; const k = c.t / C.ULT_CUTIN; if (k >= 1) this.cut = null; else {
        const slide = k < 0.18 ? k / 0.18 : k > 0.82 ? (1 - k) / 0.18 : 1, e = this.ent[c.i], lk = look(e.animal);
        const y0 = 70, hh = 64; b.save(); b.globalAlpha = Math.min(1, slide * 1.4);
        b.fillStyle = c.gold ? '#e0a800' : LANE_COL[c.i]; b.beginPath(); b.moveTo(-40 + slide * 40, y0); b.lineTo(W, y0 - 10); b.lineTo(W, y0 + hh - 10); b.lineTo(-40 + slide * 40, y0 + hh); b.fill();
        b.fillStyle = 'rgba(255,255,255,.25)'; for (let q = 0; q < 12; q++) b.fillRect((q * 47 + t * 400) % W, y0 + 6 + (q * 13) % (hh - 12), 30, 1);
        const fr = RIG.frames(e.animal, lk.rows, lk.pal, 'ready'), im = fr[0], sc = 4;
        b.drawImage(im, 40 - (1 - slide) * 80, y0 + hh / 2 - im.height * sc / 2 - 4, im.width * sc, im.height * sc);
        b.fillStyle = '#fff'; b.strokeStyle = '#2b2622'; b.lineWidth = 4; b.textAlign = 'left'; b.font = 'bold 22px sans-serif'; const tx = 150 + (1 - slide) * 60; b.strokeText(c.n, tx, y0 + 34); b.fillText(c.n, tx, y0 + 34);
        b.font = 'bold 9px sans-serif'; b.lineWidth = 3; const nm = this.nm(c.i) + (c.gold ? ' · 막판 각성 (한 판에 10%)' : ' 궁극기!'); b.strokeText(nm, tx, y0 + 48); b.fillText(nm, tx, y0 + 48); b.restore();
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
