// 1.25 어항 (시험용): 1막 1~5단계 + 7단계(기존 12칸 유저 확인용) + 10단계 피아노 + 시험 수조
// 그림은 전부 "그림 픽셀" 단위로 찍고, 화면에서는 정수 배율(기본 ×3)로 키워요.
// 등급: 0 일반 · 1 은테 · 2 금테
(function (root) {
  const C = {
    ol: '#2b2622', gl: '#e8f6fb', glE: '#bfe2ee', glS: '#ffffff',
    w: ['#a6e0f1', '#7ccbe5', '#5bb2d6', '#4597bf'], wc: ['#bdeefa', '#94dbef', '#6fc4e3', '#53a9cf'],
    sd: ['#f2e2b6', '#dcc48c', '#bfa26a'], kp: ['#6cc07a', '#4a9a5a', '#367a46'],
    s: ['#f7fafd', '#d3dde8', '#9fb0c4', '#62748b', '#3d4a5c'],          // 은: 밝은 면 → 푸른 회색 그림자
    g: ['#fff3c9', '#f3d06e', '#cf9e3e', '#94632a', '#5c3c1c'],          // 금: 크림 → 어두운 갈색
    k: ['#6e645b', '#463e38', '#2c2622', '#1b1714'],
    por: ['#fffdf7', '#efe6d6', '#d6c8b0'], wd: ['#d9a06a', '#b27a46', '#86552b', '#5e3a1c'], br2: ['#c8735a', '#a85a44', '#7e4232', '#e3a080'], st: ['#d8d2c8', '#b9b1a5', '#8f877c'], br: ['#e9c27a', '#c4934a', '#8a6030']
  };
  // ---------- 마스크 ----------
  function M(W, H) { this.W = W; this.H = H; this.a = new Uint8Array(W * H); }
  M.prototype.has = function (x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H && this.a[y * this.W + x] === 1; };
  M.prototype.set = function (x, y, v) { if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.a[y * this.W + x] = v; };
  M.prototype.each = function (f) { for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (this.a[y * this.W + x]) f(x, y); };
  M.prototype.ell = function (cx, cy, rx, ry, v = 1) { for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, v); } return this; };
  M.prototype.rect = function (x0, y0, x1, y1, v = 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); return this; };
  M.prototype.poly = function (P, v = 1) {
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const px_ = x + 0.5, py = y + 0.5; let ins = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > py) !== (yj > py) && px_ < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
      if (ins) this.set(x, y, v);
    } return this;
  };
  M.prototype.cut = function (f) { this.each((x, y) => { if (f(x, y)) this.set(x, y, 0); }); return this; };
  M.prototype.and = function (o) { this.each((x, y) => { if (!o.has(x, y)) this.set(x, y, 0); }); return this; };
  M.prototype.sub = function (o) { this.each((x, y) => { if (o.has(x, y)) this.set(x, y, 0); }); return this; };
  M.prototype.or = function (o) { o.each((x, y) => this.set(x, y, 1)); return this; };
  M.prototype.copy = function () { const m = new M(this.W, this.H); m.a.set(this.a); return m; };
  M.prototype.edge = function (x, y) { return this.has(x, y) && (!this.has(x - 1, y) || !this.has(x + 1, y) || !this.has(x, y - 1) || !this.has(x, y + 1)); };
  M.prototype.grow = function (r) { const o = this.copy(); this.each((x, y) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) o.set(x + dx, y + dy, 1); }); return o; };
  M.prototype.count = function () { let n = 0; for (let i = 0; i < this.a.length; i++) n += this.a[i]; return n; };
  // ---------- 그리기 ----------
  const px = (c, x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  const fill = (c, m, colf) => m.each((x, y) => px(c, x, y, typeof colf === 'function' ? colf(x, y) : colf));
  function outline(c, m, col) { const o = new M(m.W, m.H); m.each((x, y) => { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (!m.has(x + dx, y + dy)) o.set(x + dx, y + dy, 1); }); }); fill(c, o, col); return o; }
  const canvas = (W, H) => { const e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d'); c.imageSmoothingEnabled = false; return [e, c]; };
  const dith = (x, y) => (x + y) % 2 === 0;
  let BGPAL = null;
  function water(c, wm, grade) {
    const P = BGPAL || (grade >= 1 ? C.wc : C.w); let ymin = 999, ymax = 0; wm.each((x, y) => { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); });
    const hgt = Math.max(1, ymax - ymin);
    fill(c, wm, (x, y) => { const f = (y - ymin) / hgt * 3.2, i = Math.floor(f), fr = f - i; return P[Math.min(3, i + (fr > 0.8 && dith(x, y) ? 1 : 0))]; });
    wm.each((x, y) => { if (!wm.has(x, y - 1)) px(c, x, y, (x % 7 < 3) ? C.glS : P[0]); });
  }
  function sand(c, wm, y0, seed) {
    const sm = wm.copy().cut((x, y) => y < y0 + Math.round(Math.sin(x * 0.45 + seed) * 1.2));
    fill(c, sm, (x, y) => { const top = !sm.has(x, y - 1); return top ? C.sd[0] : ((x * 7 + y * 13 + seed) % 11 === 0 ? C.sd[2] : C.sd[1]); });
    return sm;
  }
  // 금속 면: 위는 밝은 면, 아래는 그림자. 은=구슬, 금=물결 조각 (색이 안 보여도 무늬로 구분)
  function metal(c, m, kind, pattern) {
    const P = kind === 'g' ? C.g : C.s;
    m.each((x, y) => {
      let y0 = y, y1 = y; while (m.has(x, y0 - 1)) y0--; while (m.has(x, y1 + 1)) y1++;
      const n = y1 - y0 + 1, k = y - y0;
      let col;
      if (n <= 2) col = k === 0 ? P[0] : P[2];
      else if (k === 0) col = P[0];                       // 맨 위: 밝은 흰색
      else if (k === n - 1) col = kind === 'g' ? P[3] : P[3];   // 맨 아래: 어두운 그림자 (끊기지 않음)
      else if (k === n - 2 && n >= 4) col = P[1];          // 얇은 반사광
      else col = k / n < 0.45 ? P[1] : P[2];               // 가운데: 은·금 → 진한 쪽
      if (kind === 'g' && k === n - 1) col = P[4];
      px(c, x, y, col);
    });
    // 무늬는 모서리에만: 띠의 양 끝 2픽셀
    let xmin = 1e9, xmax = -1; m.each((x) => { xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); });
    m.each((x, y) => { if ((x <= xmin + 1 || x >= xmax - 1) && m.has(x, y - 1) && m.has(x, y + 1)) px(c, x, y, kind === 'g' ? C.g[0] : C.s[0]); });
    if (pattern === 'scallop') m.each((x, y) => { if (m.has(x, y + 1) && !m.has(x, y + 2) && m.has(x, y - 1) && x % 4 === 1 && x > xmin + 2 && x < xmax - 2) px(c, x, y, P[0]); });   // 금 조각: 바깥선 안쪽 한 줄 위
  }
  function star(c, x, y, r, col) { px(c, x, y, col); for (let i = 1; i <= r; i++) { px(c, x + i, y, col); px(c, x - i, y, col); px(c, x, y + i, col); px(c, x, y - i, col); } }
  function plate(c, x, y) {
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 11; xx++) px(c, x + xx, y + yy, (xx === 0 || yy === 0 || xx === 10 || yy === 4) ? C.g[3] : C.g[1]);
    [[3, 2], [4, 1], [4, 2], [4, 3], [5, 1], [5, 2], [5, 3], [6, 2], [7, 1], [7, 3]].forEach(([a, b]) => px(c, x + a, y + b, C.g[4]));
  }
  const plateM = (W, H, x, y) => new M(W, H).rect(x, y, x + 10, y + 4);
  // 공통 마무리: 받은 조각들에 등급을 입혀 앞판을 그려요
  //  parts: { glass, wm, sm, metal: [M...] (등급에 따라 은/금으로 바뀌는 테·받침), plain: [[M, colorFn]...] (등급 무관), orn: {1: M, 2: M} (등급 장식 — 실루엣이 바뀜), plateAt: [x,y] }
  function finish(def, grade, P) {
    const W = def.W, H = def.H, [back, b] = canvas(W, H), [front, f] = canvas(W, H);
    fill(b, P.glass, C.gl); water(b, P.wm, grade); const sm = sand(b, P.wm, P.sandY, P.seed || 1);
    const metals = P.metal.map((m) => (grade >= 1 ? m.grow(1) : m));        // 은·금: 테두리가 1픽셀 더 두꺼워져요
    const orn = grade >= 1 ? (P.orn[grade] || P.orn[1] || null) : null;
    const plm = grade === 2 && P.plateAt ? plateM(W, H, P.plateAt[0], P.plateAt[1]) : null;
    const all = P.glass.copy(); metals.forEach((m) => all.or(m)); (P.plain || []).forEach(([m]) => all.or(m)); if (orn) all.or(orn); if (plm) all.or(plm);
    outline(f, all, C.ol);
    P.glass.each((x, y) => { if (P.glass.edge(x, y)) px(f, x, y, C.glE); });
    (P.hi || []).forEach(([x, y]) => px(f, x, y, C.glS));
    (P.plain || []).forEach(([m, col]) => fill(f, m, col));
    metals.forEach((m) => { if (grade === 0) fill(f, m, (x, y) => (!m.has(x, y - 1) ? C.glS : C.glE)); else metal(f, m, grade === 2 ? 'g' : 's', grade === 2 ? 'scallop' : null); });
    if (orn) metal(f, orn, grade === 2 ? 'g' : 's', null);
    if (plm) plate(f, P.plateAt[0], P.plateAt[1]);
    if (P.after) P.after(f, grade);
    return { back, front, wm: P.wm, sm, glass: P.glass, sandY: P.sandY };
  }
  // 손잡이 고리 (은·금 장식에 씀)
  const path = (W, H, pts, r) => { const m = new M(W, H); for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; m.ell(x, y, r, r); } } return m; };
  const ring = (W, H, cx, cy, rx, ry, t) => new M(W, H).ell(cx, cy, rx, ry).sub(new M(W, H).ell(cx, cy, rx - t, ry - t));

  // ---------- 어항 정의 ----------
  const TANKS = {};
  // 1. 유리컵 48×44
  TANKS.cup = {
    n: '유리컵', st: 1, W: 48, H: 44, inter: '물고기가 수면에서 거품을 뽀글',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).poly([[4, 6], [34, 6], [32, 39], [6, 39]]);
      const wm = new M(W, H).poly([[6, 11], [32, 11], [30.5, 37], [7.5, 37]]);
      const handle = ring(W, H, 37, 21, 7, 8, 3).cut((x) => x < 34);
      const rim = new M(W, H).rect(3, 4, 35, 6);
      const saucer = new M(W, H).rect(2, 40, 37, 41).rect(5, 42, 34, 42);
      const orn = { 1: new M(W, H).rect(0, 40, 40, 41).rect(3, 42, 37, 43), 2: new M(W, H).rect(0, 40, 40, 41).rect(3, 42, 37, 43).rect(0, 39, 1, 39).rect(39, 39, 40, 39) };  // 은·금: 넓은 받침 접시
      return finish(this, grade, { glass, wm, sandY: 31, seed: 2, metal: [rim, handle], plain: [[saucer, C.glE]], orn, plateAt: [14, 38], hi: [[8, 12], [8, 14], [8, 16], [9, 10]],
 });
    },
    anim(c, t, grade, S) { kelp(c, 12, 32, 6, t, 0, S.sway); kelp(c, 26, 32, 5, t, 1.4, S.sway); if (grade >= 1) rays(c, S.wm, t); },
    over(c, t, grade, S) {
      if (grade !== 2) return;   // 금테: 컵 안에서 밖까지 이어진 금 티스푼, 살랑 흔들려요
      const a = (S.reduce ? 0 : Math.sin(t * 1.1) * 0.06) - 0.42, px0 = 30, py0 = 5, len = 30;
      const ex = px0 - Math.sin(a) * len * 0.62, ey = py0 + Math.cos(a) * len * 0.62;
      for (let i = -5; i <= len * 0.62; i += 0.5) { const x = Math.round(px0 - Math.sin(a) * i), y = Math.round(py0 + Math.cos(a) * i); px(c, x, y, i < 0 ? C.g[1] : C.g[2]); px(c, x + 1, y, i < 0 ? C.g[0] : C.g[3]); }
      for (let yy = -2; yy <= 3; yy++) for (let xx = -2; xx <= 2; xx++) if ((xx * xx) / 6 + (yy * yy) / 10 <= 1) px(c, Math.round(ex + xx), Math.round(ey + yy), xx < 0 ? C.g[1] : yy > 1 ? C.g[3] : C.g[2]);
      px(c, Math.round(ex - 1), Math.round(ey - 1), C.g[0]);
      glint(c, 33, 1, t, 7.2);
    }
  };
  // 2. 유리병 40×62
  TANKS.bottle = {
    n: '유리병', st: 2, W: 40, H: 62, inter: '코르크가 가끔 퐁 하고 들썩여요',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).poly([[16, 10], [24, 10], [24, 18], [35, 27], [35, 58], [5, 58], [5, 27], [16, 18]]);
      const wm = new M(W, H).poly([[17.5, 16], [22.5, 16], [22.5, 19], [33, 28.5], [33, 56], [7, 56], [7, 28.5], [17.5, 19]]);
      const cork = new M(W, H).rect(15, 4, 25, 9);
      const neck = new M(W, H).rect(14, 10, 26, 11);
      const base = new M(W, H).rect(4, 59, 36, 60);
      const orn = { 1: new M(W, H).rect(14, 2, 26, 3).or(new M(W, H).rect(26, 11, 27, 13)).or(new M(W, H).rect(27, 14, 31, 20)),          // 은 뚜껑 + 달랑이는 은 꼬리표
        2: new M(W, H).rect(14, 2, 26, 3).rect(19, 0, 21, 1).or(new M(W, H).rect(26, 11, 27, 13)).or(new M(W, H).rect(27, 14, 31, 20)) };
      return finish(this, grade, { glass, wm, sandY: 49, seed: 4, metal: [neck, base], plain: [[cork, (x, y) => ((x + y) % 4 ? C.br[1] : C.br[2])]], orn, plateAt: [15, 61 - 5], hi: [[8, 32], [8, 34], [8, 36], [9, 30], [18, 20]] });
    },
    anim(c, t, grade, S) { kelp(c, 12, 50, 8, t, 0.3, S.sway); kelp(c, 27, 50, 6, t, 2, S.sway); if (grade >= 1) rays(c, S.wm, t); },
    over(c, t, grade) { if (grade === 2) glint(c, 20, 1, t, 6.8); }
  };
  // 3. 둥근 어항 56×50
  TANKS.bowl = {
    n: '둥근 어항', st: 3, W: 56, H: 50, inter: '물고기가 유리에 볼록하게 비쳐요',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).ell(28, 26, 22, 20).cut((x, y) => y < 9);
      const lip = new M(W, H).rect(14, 6, 41, 9).cut((x, y) => (x < 15 || x > 40) && (y === 6 || y === 9));
      const wm = new M(W, H).ell(28, 26, 19.6, 17.6).cut((x, y) => y < 13);
      const base = new M(W, H).rect(20, 46, 35, 48).rect(22, 45, 33, 45);
      const handles = ring(W, H, 4, 24, 4, 5, 2).cut((x) => x > 5).or(ring(W, H, 52, 24, 4, 5, 2).cut((x) => x < 51));   // 은·금: 양옆 작은 손잡이
      const feet = new M(W, H).rect(18, 49, 19, 49).rect(27, 49, 28, 49).rect(36, 49, 37, 49);
      const orn = { 1: handles, 2: handles.copy().or(feet).or(new M(W, H).rect(12, 7, 13, 8)).or(new M(W, H).rect(42, 7, 43, 8)) };
      return finish(this, grade, { glass, wm, sandY: 37, seed: 3, metal: [lip, base], orn, plateAt: [22, 44], hi: [[13, 18], [12, 20], [12, 22], [12, 24], [13, 16], [14, 14], [15, 13], [41, 33], [40, 35]] });
    },
    anim(c, t, grade, S) { kelp(c, 18, 38, 9, t, 0, S.sway); kelp(c, 38, 39, 7, t, 1.7, S.sway); if (grade >= 1) rays(c, S.wm, t); if (grade === 2) clam(c, 31, 38, t, S); },
    over(c, t, grade) { if (grade === 2) glint(c, 43, 6, t, 7.0); }
  };
  // 4. 찻주전자 62×52
  TANKS.teapot = {
    n: '찻주전자', st: 4, W: 68, H: 58, inter: '주둥이에서 물방울이 퐁퐁',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).ell(34, 32, 24, 20).cut((x, y) => y < 15);
      const wm = new M(W, H).ell(34, 33, 21.8, 17.2).cut((x, y) => y < 19);
      const lid = new M(W, H).ell(34, 15, 11, 3.2).rect(32, 9, 36, 12).rect(31, 8, 37, 8);
      const spout = new M(W, H).poly([[14, 33], [5, 14], [8, 12], [17, 27]]);
      const handle = ring(W, H, 60, 31, 7.5, 9, 3.3).cut((x) => x < 57);
      const base = new M(W, H).rect(23, 51, 45, 53);
      const tray = new M(W, H).rect(14, 53, 54, 54);
      const orn = { 1: tray.copy().rect(12, 52, 13, 53).rect(55, 52, 56, 53), 2: tray.copy().rect(12, 52, 13, 53).rect(55, 52, 56, 53).rect(31, 5, 37, 7) };   // 은·금: 쟁반 (+금: 큰 꼭지)
      const tip = new M(W, H).poly([[5, 14], [8, 12], [10, 16], [7, 18]]), hEnds = new M(W, H).rect(56, 22, 59, 24).rect(56, 38, 59, 40);
      const gl2 = spout.copy().or(handle).sub(tip).sub(hEnds);
      const R = finish(this, grade, { glass, wm, sandY: 44, seed: 1, metal: [lid, base].concat(grade ? [tip, hEnds] : []), plain: [[gl2, (x, y) => (gl2.edge(x, y) ? C.glE : C.gl)]].concat(grade ? [] : [[tip, C.glE], [hEnds, C.glE]]), orn, plateAt: [29, 54], hi: [[16, 22], [15, 24], [15, 26], [16, 20], [8, 20], [10, 25], [63, 27], [63, 31]] });
      return R;
    },
    anim(c, t, grade, S) { kelp(c, 22, 45, 8, t, 0.4, S.sway); kelp(c, 45, 45, 6, t, 2.4, S.sway); if (grade >= 1) rays(c, S.wm, t); },
    over(c, t, grade) {
      const p = (t % 1.6) / 1.6; if (p < 0.7) { const q = p / 0.7; px(c, 6 - Math.round(q * 3), 11 - Math.round(Math.sin(q * Math.PI) * 4) + Math.round(q * 6), C.w[1]); }
      if (grade === 2) { const b = Math.max(0, Math.sin(t * 2.2)) > 0.92 ? 1 : 0; if (b) { px(c, 34, 3, '#ffffff'); px(c, 35, 2, '#ffffff'); } glint(c, 37, 6, t, 7.3); }   // 금테: 꼭지가 들썩이며 김
    }
  };
  // 5. 전구 54×74 (줄에 매달림)
  TANKS.bulb = {
    n: '전구', st: 5, W: 54, H: 74, inter: '밤이 되면 은은하게 빛나요',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).ell(27, 46, 23, 24).cut((x, y) => y < 25).or(new M(W, H).rect(17, 22, 37, 27));
      const wm = new M(W, H).ell(27, 47, 20.6, 21.4).cut((x, y) => y < 29);
      const sock = new M(W, H).rect(18, 13, 36, 21);
      const cord = new M(W, H).rect(26, 0, 28, 12);
      const lace = new M(W, H).rect(14, 21, 40, 23); for (let x = 14; x <= 40; x += 3) lace.rect(x, 24, x + 1, 24); for (let x = 15; x <= 40; x += 3) lace.set(x, 25, 1);   // 레이스 고리: 아래 가장자리가 물결
      const orn = { 1: lace, 2: lace.copy().rect(25, 70, 29, 73) };   // 은·금: 위를 감싼 철사 갓 (+금: 아래 장식 꼭지)
      return finish(this, grade, { glass, wm, sandY: 58, seed: 5, metal: [sock], plain: [[cord, grade === 2 ? (x, y) => (y % 3 ? C.g[2] : C.g[3]) : C.k[2]]], orn, plateAt: [22, 14], hi: [[10, 40], [9, 43], [9, 46], [10, 37], [12, 34]],
        after: (f, g) => { const P2 = g === 2 ? C.g : g === 1 ? C.s : C.br.concat(C.br); if (g === 0) for (let y = 14; y <= 20; y += 2) for (let x = 18; x <= 36; x++) px(f, x, y, P2[2]); if (g === 2) plate(f, 22, 14); } });
    },
    anim(c, t, grade, S) {
      kelp(c, 16, 59, 9, t, 0.2, S.sway); kelp(c, 36, 59, 7, t, 1.5, S.sway); if (grade >= 1) rays(c, S.wm, t);
      if (grade === 2 && !S.reduce) { const a = 0.08 + 0.06 * Math.sin(t * 1.4); c.save(); c.globalAlpha = a; c.fillStyle = '#fff3b0'; S.wm.each((x, y) => { const d = Math.hypot(x - 27, y - 40); if (d < 14) c.fillRect(x, y, 1, 1); }); c.restore(); }   // 금테: 숨쉬듯 빛남
    }
  };
  // (이전 7단계 정의는 2막 정의로 바꿨어요)
  // 6. 거실 수조 80×70: 나무 받침장 + 조명 덮개
  TANKS.living = {
    n: '거실 수조', st: 6, W: 80, H: 70, inter: '조명을 켜면 물빛이 방에 비쳐요',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).rect(4, 8, 75, 41), wm = new M(W, H).rect(6, 13, 73, 39);
      const hood = new M(W, H).rect(2, 4, 77, 7), mid = new M(W, H).rect(2, 42, 77, 43);
      const cab = new M(W, H).rect(3, 44, 76, 66), legs = new M(W, H).rect(4, 67, 8, 69).rect(71, 67, 75, 69);
      const orn = { 1: new M(W, H).rect(0, 1, 79, 3).rect(35, 50, 36, 58).rect(43, 50, 44, 58), 2: new M(W, H).rect(0, 1, 79, 3).rect(35, 50, 36, 58).rect(43, 50, 44, 58).rect(1, 66, 9, 69).rect(70, 66, 78, 69) };
      return finish(this, grade, { glass, wm, sandY: 33, seed: 6, metal: [hood, mid], plain: [[cab, (x, y) => (x === 39 || x === 40 || y === 44 || x === 3 || x === 76 ? C.wd[3] : (x > 6 && x < 37 && y > 47 && y < 63) || (x > 42 && x < 73 && y > 47 && y < 63) ? ((x + y) % 7 ? C.wd[1] : C.wd[2]) : C.wd[0])], [legs, C.wd[3]]], orn, plateAt: [34, 60], hi: [[8, 16], [8, 18], [8, 20], [9, 14], [70, 30], [70, 32]] });
    },
    anim(c, t, grade, S) { [14, 22, 50, 60, 66].forEach((x, i) => kelp(c, x, 34, 7 + (i % 3) * 2, t, i, S.sway)); if (grade >= 1) rays(c, S.wm, t);
      if (grade === 2 && !S.reduce) { c.save(); c.globalAlpha = 0.07 + 0.04 * Math.sin(t * 7) * Math.sin(t * 2.3); c.fillStyle = '#ffe9a8'; c.fillRect(6, 13, 68, 6); c.restore(); } }   // 금테: 조명이 따뜻하게 일렁여요
  };
  // 7. 육각 수조 84×80
  TANKS.hexa = {
    n: '육각 수조', st: 7, W: 84, H: 80, inter: '모서리마다 빛이 반사돼요',
    build(grade) {
      const W = this.W, H = this.H, cx = 42, cy = 34, hex = (r) => Array.from({ length: 6 }, (_, k) => [cx + r * Math.cos(Math.PI / 3 * k), cy + r * 0.92 * Math.sin(Math.PI / 3 * k)]);
      const glass = new M(W, H).poly(hex(36)), wm = new M(W, H).poly(hex(33)).cut((x, y) => y < 7);
      const top = new M(W, H).rect(25, 0, 59, 3), bot = new M(W, H).rect(25, 66, 59, 68);
      const stand = new M(W, H).rect(39, 69, 44, 73).poly([[41, 72], [22, 79], [26, 79], [42, 75], [58, 79], [62, 79], [43, 72]]);
      const V = hex(37.5), fin = new M(W, H), gem = new M(W, H);
      [0, 3].forEach((k) => { const gx = Math.round(V[k][0]) + (k === 0 ? 3 : -3), gy = Math.round(V[k][1]); gem.poly([[gx, gy - 4], [gx + 3, gy], [gx, gy + 4], [gx - 3, gy]]); });   // 양옆: 작은 보석
      [1, 2, 4, 5].forEach((k) => { const [x, y] = V[k]; fin.rect(Math.round(x) - 1, Math.round(y) + (k < 3 ? 0 : -3), Math.round(x) + 1, Math.round(y) + (k < 3 ? 3 : 0)); });
      const orn = { 1: fin.copy().or(gem), 2: fin.copy().or(gem) };
      return finish(this, grade, { glass, wm, sandY: 56, seed: 7, metal: [top, bot], plain: [[stand, C.k[1]]], orn, plateAt: [36, 74],
        after: (f, g) => { if (g) gem.each((x, y) => { const cx = x < 42 ? Math.round(V[0][0]) + 3 : Math.round(V[3][0]) - 3, cy = Math.round(V[0][1]); const d = Math.abs(x - cx) + Math.abs(y - cy); px(f, x, y, d >= 3 ? (g === 2 ? C.g[2] : C.s[2]) : (g === 2 ? (d < 1 ? '#ffd0d6' : '#d93a4e') : (d < 1 ? '#e6f6ff' : '#5aa7db'))); }); }, hi: [[14, 30], [15, 27], [16, 24], [68, 40], [67, 43]] });
    },
    anim(c, t, grade, S) { [26, 32, 52, 58].forEach((x, i) => kelp(c, x, 57, 9 + (i % 2) * 4, t, i, S.sway)); if (grade >= 1) rays(c, S.wm, t); },
    over(c, t, grade) { if (grade === 2 && !REDUCE) { const k = Math.floor(t / 1.2) % 6, p = (t % 1.2); if (p < 0.3) { const a = Math.PI / 3 * k; star(c, Math.round(42 + 36 * Math.cos(a)), Math.round(34 + 33 * Math.sin(a)), 1, '#fffdf0'); } } }   // 금테: 모서리를 돌며 빛
  };
  // 8. 계단 폭포 92×70: 3단 수조, 물이 넘쳐 흐름
  TANKS.stairs = {
    n: '계단 폭포', st: 8, W: 92, H: 70, inter: '넘친 물이 아래 칸으로 흘러요',
    build(grade) {
      const W = this.W, H = this.H;
      const g1 = new M(W, H).rect(2, 4, 30, 24), g2 = new M(W, H).rect(26, 25, 60, 45), g3 = new M(W, H).rect(56, 46, 90, 65);
      const glass = g1.copy().or(g2).or(g3);
      const wm = new M(W, H).rect(4, 8, 28, 23).rect(28, 29, 58, 44).rect(58, 50, 88, 64);
      const ped = new M(W, H).rect(2, 25, 25, 66).rect(26, 46, 55, 66), slab = new M(W, H).rect(0, 66, 91, 69);
      const rims = new M(W, H).rect(1, 3, 31, 4).rect(25, 24, 61, 25).rect(55, 45, 91, 46);
      const stream = path(W, H, [[29, 7.5], [32, 7.5], [34.5, 10.5], [34.5, 29]], 1).or(path(W, H, [[59, 28.5], [62, 28.5], [64.5, 31.5], [64.5, 50]], 1));                   // 넘쳐 흐르는 물줄기 (실루엣에도 보임)
      const posts = new M(W, H).rect(1, 0, 2, 3).rect(30, 0, 31, 3).rect(25, 20, 26, 24).rect(60, 20, 61, 24).rect(55, 41, 56, 45).rect(90, 41, 91, 45);
      const orn = { 1: posts, 2: posts.copy().rect(0, 0, 3, 1).rect(29, 0, 32, 1).rect(24, 20, 27, 21).rect(59, 20, 62, 21).rect(54, 41, 57, 42).rect(89, 41, 92, 42) };
      return finish(this, grade, { glass, wm, sandY: 99, seed: 8, metal: [rims], plain: [[ped, (x, y) => ((x + Math.floor(y / 4) * 3) % 8 === 0 || y % 4 === 0 ? C.st[2] : C.st[0])], [slab, C.st[1]], [stream, (x, y) => (x % 2 ? C.w[2] : C.w[1])]], orn, plateAt: [36, 56],
        hi: [[5, 10], [5, 12], [29, 32], [29, 34], [59, 52], [59, 54]], after: (f) => { for (const [x0, x1, y0] of [[4, 28, 21], [28, 58, 42], [58, 88, 62]]) for (let x = x0; x <= x1; x++) { px(f, x, y0 + 1, C.sd[1]); } } });
    },
    anim(c, t, grade, S) {
      [[10, 22], [40, 43], [70, 63], [80, 63]].forEach(([x, y], i) => kelp(c, x, y, 6 + (i % 2) * 2, t, i, S.sway)); if (grade >= 1) rays(c, S.wm, t);
    },
    over(c, t, grade, S) {
      const sp = S.reduce ? 6 : 22;   // 물이 실제로 흘러요: 물줄기 속 밝은 조각이 아래로 내려가고, 떨어지는 곳에 물보라
      for (const [x, y0, y1, ys] of [[34, 10, 28, 30], [64, 31, 49, 51]]) {
        for (let k = 0; k < 4; k++) { const y = y0 + ((t * sp + k * 6) % (y1 - y0)); px(c, x, Math.round(y), '#ffffff'); px(c, x + 1, Math.min(y1, Math.round(y + 2)), C.wc[0]); }
        if (!S.reduce) for (let k = 0; k < 3; k++) { const q = (t * 2 + k / 3) % 1; px(c, x - 2 + k * 2 + Math.round(q * (k - 1) * 3), ys - Math.round(Math.sin(q * Math.PI) * 2), '#ffffff'); }
      }
      if (grade === 2 && !REDUCE) { const q = (t * 0.8) % 1; px(c, 35, 10 + Math.round(q * 18), C.g[0]); px(c, 65, 31 + Math.round(((t * 0.8 + 0.5) % 1) * 18), C.g[0]); glint(c, 91, 41, t, 6.6); } }   // 금테: 금빛 물방울이 함께 흘러요
  };
  // 9. 벽난로 98×82: 네모난 입구 전체가 수조, 산호가 불꽃처럼 일렁임
  TANKS.fire = {
    n: '벽난로', st: 9, W: 98, H: 82, inter: '산호가 불꽃처럼 일렁여요',
    build(grade) {
      const W = this.W, H = this.H;
      const glass = new M(W, H).rect(14, 30, 83, 75), wm = new M(W, H).rect(16, 34, 81, 73);
      const chim = new M(W, H).poly([[34, 0], [64, 0], [68, 16], [30, 16]]), body = new M(W, H).rect(4, 22, 93, 77).sub(glass), hearth = new M(W, H).rect(0, 78, 97, 81);
      const shelf = new M(W, H).rect(0, 16, 97, 21);
      const sticks = new M(W, H).rect(8, 9, 10, 15).rect(6, 15, 12, 15).rect(87, 9, 89, 15).rect(85, 15, 91, 15).rect(8, 6, 10, 8).rect(87, 6, 89, 8);
      const clock = new M(W, H).rect(44, 6, 53, 15).rect(46, 4, 51, 5);
      const orn = { 1: sticks, 2: sticks.copy().or(clock) };
      return finish(this, grade, { glass, wm, sandY: 66, seed: 9, metal: [shelf], plain: [[chim, (x, y) => (y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 ? C.br2[2] : C.br2[0])], [body, (x, y) => (y % 4 === 1 || (x + (Math.floor(y / 4) % 2) * 3) % 7 === 0 ? C.br2[2] : C.br2[1])], [hearth, C.st[1]]], orn, plateAt: [43, 77], hi: [[18, 38], [18, 40], [18, 42], [19, 36]],
        after: (f, g) => { if (g >= 1) { [[9, 5], [88, 5]].forEach(([x, y]) => { px(f, x, y, '#ffd36a'); px(f, x, y - 1, '#fff0a8'); }); } if (g === 2) { for (let y = 8; y <= 13; y++) for (let x = 46; x <= 51; x++) px(f, x, y, Math.hypot(x - 48.5, y - 10.5) < 2.8 ? C.por[0] : C.g[2]); px(f, 48, 9, C.ol); px(f, 48, 10, C.ol); px(f, 49, 10, C.ol); } } });
    },
    anim(c, t, grade, S) {
      if (grade >= 1) rays(c, S.wm, t);
      const CR = ['#9e1f24', '#c9352a', '#e8562e', '#f6893a', '#fbbf4a', '#fff08a'];   // 아래 진한 빨강 → 끝 밝은 노랑
      const sp = S.reduce ? 0.6 : 2.4;
      if (!S.corals) S.corals = [[22, 15, 0.5, 2], [33, 19, -0.3, 3], [47, 23, 0.15, 3], [61, 17, -0.6, 2], [73, 12, 0.4, 2]].map(([x, h, lean, br], n) => ({ x, h, lean, br, n }));
      S.corals.forEach((co) => {
        const sway = Math.sin(t * sp + co.n * 1.3) * 0.22;
        const branch = (x, y, len, ang, w, depth) => {   // 가지: 위로 갈수록 가늘어지고 휘어요
          let cx = x, cy = y; const steps = Math.max(2, Math.round(len));
          for (let k = 0; k < steps; k++) {
            const q = k / steps, a = ang + sway * (depth + q) + co.lean * 0.15 * q;
            cx += Math.sin(a); cy -= Math.cos(a) * 1.05; const ww = Math.max(0, Math.round(w * (1 - q * 0.55)));
            const hq = Math.min(1, (66 - cy) / (co.h + 2)), col = CR[Math.min(5, Math.floor(hq * 5.6))];
            for (let d = -ww; d <= ww; d++) px(c, Math.round(cx) + d, Math.round(cy), col);
          }
          if (depth < co.br) { branch(cx, cy, len * 0.62, ang - 0.55 - co.n * 0.04, Math.max(0, w - 1), depth + 1); branch(cx, cy, len * 0.55, ang + 0.5 + co.n * 0.05, Math.max(0, w - 1), depth + 1); }
        };
        branch(co.x, 66, co.h * 0.45, co.lean * 0.4, 2 + (co.h > 18 ? 1 : 0), 0);
      });
      if (grade === 2 && !S.reduce) for (let i = 0; i < 4; i++) { const q = (t * 0.5 + i / 4) % 1; px(c, 30 + i * 12 + Math.round(Math.sin(q * 9 + i) * 2), Math.round(60 - q * 24), C.g[1]); }   // 금테: 불씨 거품
    }
  };
  // 10. 피아노 104×74
  TANKS.piano = {
    n: '피아노', st: 10, W: 104, H: 74, inter: '물고기가 지나가면 건반이 눌려요',
    keys: { x0: 10, x1: 57, y: 53 },
    build(grade) {
      const W = this.W, H = this.H;
      const caseP = [[6, 26], [62, 26], [76, 27], [86, 30], [94, 35], [99, 41], [101, 47], [100, 53], [6, 53]];
      const cas = new M(W, H).poly(caseP);
      const inner = new M(W, H).poly(caseP); inner.cut((x, y) => !(cas.has(x - 2, y) && cas.has(x + 2, y) && cas.has(x, y - 2) && cas.has(x, y + 2)));
      const wood = cas.copy().sub(inner);
      const wm = inner.copy().cut((x, y) => y < 30);
      const lid = new M(W, H).poly([[8, 25], [66, 3], [70, 8], [14, 27]]);
      const prop = new M(W, H).poly([[56, 26], [54, 11], [56, 10], [58, 26]]);
      const keyb = new M(W, H).rect(8, 53, 58, 57);
      const legs = new M(W, H); [[12, 58], [52, 58], [88, 54]].forEach(([x, y]) => legs.rect(x, y, x + 3, 69));
      const lyre = new M(W, H).rect(30, 58, 31, 66).rect(35, 58, 36, 66).rect(29, 66, 37, 67);
      const feet = new M(W, H); [12, 52, 88].forEach((x) => { if (grade === 2) feet.rect(x - 2, 69, x + 5, 71).rect(x - 3, 71, x + 6, 71); else feet.rect(x - 1, 70, x + 4, 71); });
      // 은·금 장식: 큰 보면대 + 은 촛대 (실루엣이 바뀜)
      const stand = new M(W, H).rect(13, 13, 29, 22).rect(20, 23, 22, 25);
      const candle = new M(W, H).rect(80, 22, 81, 29).rect(75, 21, 86, 22).rect(75, 19, 77, 20).rect(84, 19, 86, 20).rect(79, 17, 82, 20).rect(78, 28, 83, 29);
      const orn = { 1: stand.copy().or(candle), 2: stand.copy().or(candle) };
      const plm = { x: 60, y: 55 };   // 금테 명패: 물 밖, 건반 오른쪽 몸체
      const R = finish(this, grade, {
        glass: inner, wm, sandY: 47, seed: 5, metal: [], orn: grade ? orn : {}, plateAt: [plm.x, plm.y],
        plain: [[wood, (x, y) => (y <= 27 ? C.k[0] : C.k[2])], [lid, C.k[2]], [prop, C.k[1]], [keyb, C.por[0]], [legs, (x) => (x % 4 === 0 ? C.k[1] : C.k[2])], [lyre, C.k[1]], [feet, grade === 2 ? C.g[2] : C.k[3]]],
        hi: [[12, 33], [12, 35], [13, 31], [70, 32], [71, 34]],
        after: (f, g) => {
          if (g >= 1) {   // 케이스 테두리: 은은 2줄 구슬 띠, 금은 끊기지 않는 띠
            const trim = new M(W, H); cas.each((x, y) => { if (!cas.has(x, y - 1) || !cas.has(x, y - 2) || !cas.has(x, y + 1)) trim.set(x, y, 1); });
            metal(f, trim, g === 2 ? 'g' : 's', null);
            fill(f, lid, C.k[2]); lid.each((x, y) => { if (!lid.has(x, y - 1)) px(f, x, y, g === 2 ? C.g[1] : C.s[1]); else if (!lid.has(x, y + 1)) px(f, x, y, g === 2 ? C.g[3] : C.s[3]); else if (!lid.has(x - 1, y) || !lid.has(x + 1, y)) px(f, x, y, g === 2 ? C.g[2] : C.s[2]); });   // 속이 찬 검은 판 + 금속 테두리
            if (g === 2) { [[8, 25], [9, 24], [9, 26], [10, 25], [66, 4], [67, 5], [68, 6], [65, 5], [6, 52], [7, 51], [100, 52], [99, 51]].forEach(([x, y]) => px(f, x, y, C.g[0])); [[7, 24], [11, 26], [64, 3], [69, 8]].forEach(([x, y]) => px(f, x, y, C.g[3])); }   // 조각: 모서리·경첩에만
            for (let y = 15; y <= 20; y++) for (let x = 15; x <= 27; x++) if (y % 2 === 1 && x > 15 && x < 27) px(f, x, y, g === 2 ? C.g[3] : C.s[3]);   // 악보 줄
            [[75, 14, 5], [79, 12, 5], [84, 14, 5]].forEach(([x, y, h]) => { for (let yy = y; yy < y + h; yy++) { px(f, x, yy, C.por[0]); px(f, x + 1, yy, C.por[1]); px(f, x + 2, yy, C.por[2]); } });   // 초 3개
          }
        }
      });
      return R;
    },
    anim(c, t, grade, S) { kelp(c, 24, 48, 10, t, 0, S.sway); kelp(c, 80, 48, 8, t, 2, S.sway); kelp(c, 84, 48, 6, t, 3, S.sway); if (grade >= 1) rays(c, S.wm, t); },
    over(c, t, grade, S) {
      const K = this.keys;
      for (let x = K.x0; x <= K.x1; x += 3) {
        const down = S.fish.some((fi) => !fi.rest && Math.abs(fi.x - (x + 1)) < 2.5 && fi.y > 38);
        if (down && !S.keyWas[x] && grade === 2 && !S.reduce) S.notes.push({ x: x, y: 22, t: 0 });
        if (down && !S.keyWas[x]) S.sfx('key');
        S.keyWas[x] = down;
        for (let y = K.y; y <= K.y + 4; y++) { px(c, x, y + (down ? 1 : 0), y === K.y + 4 ? C.por[2] : C.por[0]); px(c, x + 1, y + (down ? 1 : 0), C.por[1]); }
        px(c, x + 2, K.y, C.ol); if ((x / 3) % 7 !== 2 && (x / 3) % 7 !== 6) { px(c, x + 2, K.y, C.k[3]); px(c, x + 2, K.y + 1, C.k[3]); px(c, x + 2, K.y + 2, C.k[2]); }
      }
      S.notes = S.notes.filter((n) => (n.t += S.dt) < 1.6);
      S.notes.forEach((n) => { const yy = Math.round(n.y - n.t * 10), xx = n.x + Math.round(Math.sin(n.t * 5) * 2); if (n.t < 1.3 || Math.floor(n.t * 20) % 2) { [[0, 0], [1, 0], [0, -1], [1, -1], [2, -1], [2, -2], [2, -3], [2, -4], [3, -4]].forEach(([a, bb]) => px(c, xx + a, yy + bb, a === 2 ? C.g[3] : C.g[1])); } });
      if (grade >= 1) [[76, 13], [80, 11], [85, 13]].forEach(([x, y], k) => { const fl = REDUCE ? 0 : (Math.sin(t * 9 + k * 2) > 0.3 ? 1 : 0); px(c, x, y, '#ffb347'); px(c, x, y - 1, '#ffe27a'); if (fl) px(c, x, y - 2, '#fff6c0'); });   // 작은 불꽃
      if (grade === 2) glint(c, 67, 4, t, 6.5);
    }
  };
  // 시험용 수조 150×70 (대형 물고기 확인용, 실제 단계 아님)
  TANKS.test = {
    n: '시험용 수조', st: 0, W: 150, H: 70, inter: '',
    build(grade) {
      const W = this.W, H = this.H, glass = new M(W, H).rect(2, 2, W - 3, H - 5), wm = new M(W, H).rect(4, 8, W - 5, H - 7), base = new M(W, H).rect(0, H - 4, W - 1, H - 1);
      return finish(this, 0, { glass, wm, sandY: H - 16, seed: 2, metal: [], plain: [[base, C.k[1]]], orn: {} });
    },
    anim(c, t, grade, S) { [20, 30, 60, 100, 128].forEach((x, i) => kelp(c, x, this.H - 15, 12 + (i % 3) * 3, t, i, S.sway)); }
  };

  // ======== 3막: 건축물 (웅장함 규칙: 작은 비교 대상 · 올려다보는 구도 · 물속 3겹 깊이 · 큰 빛 · 넓은 여백 · 느린 큰 움직임) ========
  const charRows = (animal) => { const A = root.EB_SPRITES && root.EB_SPRITES.ANIMALS; return A ? (A[animal] || A.cat) : null; };
  function drawChar(c, animal, x, y, flip) {   // 캐릭터를 같은 픽셀 크기로 (발이 y에 닿게)
    const a = charRows(animal); if (!a) return; const rows = a.rows, w = rows[0].length;
    rows.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) { const ch = r[xx]; if (ch === '.') continue; const col = a.pal[ch]; if (col) px(c, x + (flip ? w - 1 - xx : xx), y - rows.length + 1 + yy, col); } });
  }
  // 물속 깊이: 뒤(흐리고 어두운 먼 물고기 떼, 가끔 지나가는 큰 그림자) → 가운데(물풀) → 앞(물고기)
  function deepBack(c, S, t) {
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; S.wm.each((x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    c.save(); c.globalAlpha = 0.22; c.fillStyle = '#1e5a86'; S.wm.each((x, y) => { if ((y - y0) / (y1 - y0 + 1) > 0.15 && (x + y) % 2 === 0 && ((x * 7 + y * 3) % 5 === 0)) c.fillRect(x, y, 1, 1); }); c.restore();
    c.save(); c.globalAlpha = 0.25; c.fillStyle = '#2d6f97';   // 먼 물고기 떼 (작고 흐림)
    for (let k = 0; k < 7; k++) { const px_ = x0 + ((t * (2 + k % 3) + k * 37) % (x1 - x0 + 20)) - 10, py = y0 + 6 + ((k * 13) % Math.max(4, (y1 - y0 - 14))) + Math.round(Math.sin(t * 0.7 + k) * 2); c.fillRect(Math.round(px_), Math.round(py), 3, 1); c.fillRect(Math.round(px_) + 1, Math.round(py) - 1, 1, 1); }
    c.restore();
    const P = 24, q = (t % P) / P;   // 24초마다 큰 그림자가 먼 뒤로 천천히 지나감
    if (!S.reduce && q < 0.5) { const qq = q / 0.5, gx = x0 - 60 + qq * (x1 - x0 + 120), gy = y0 + (y1 - y0) * 0.35; c.save(); c.globalAlpha = 0.14 * Math.sin(qq * Math.PI); c.fillStyle = '#0d2f4d'; for (let i = 0; i < 56; i++) { const h = Math.round(9 * Math.sin(Math.PI * Math.min(1, (i + 2) / 46))) + (i > 46 ? (i - 46) : 0); c.fillRect(Math.round(gx + i), Math.round(gy - h / 2 + Math.sin(t * 0.8 + i * 0.08) * 1.5), 1, Math.max(1, h)); } c.restore(); }
  }
  function bigRays(c, S, t) {   // 위에서 내려오는 큰 빛줄기 + 바닥에 일렁이는 물빛
    c.save(); c.globalAlpha = S.reduce ? 0.08 : 0.11; c.fillStyle = '#ffffff';
    for (let k = 0; k < 3; k++) { const x0 = ((t * 1.2 + k * 41) % (S.W + 60)) - 30; S.wm.each((x, y) => { const d = x - (x0 + y * 0.32); if (d >= 0 && d < 7 - k) c.fillRect(x, y, 1, 1); }); }
    c.restore();
    c.save(); c.globalAlpha = 0.35; c.fillStyle = '#e9fbff';
    S.sm.each((x, y) => { if (!S.sm.has(x, y - 1) || !S.sm.has(x, y - 2)) { const v = Math.sin(x * 0.55 + t * (S.reduce ? 0.4 : 1.6)) + Math.sin(x * 0.23 - t * 1.1); if (v > 1.25) c.fillRect(x, y, 1, 1); } });
    c.restore();
  }
  function floorGlow(c, cx, y, w, col, a) { c.save(); for (let k = 0; k < 4; k++) { c.globalAlpha = a * (1 - k / 4); c.fillStyle = col; const ww = Math.round(w * (1 - k * 0.18)); c.fillRect(Math.round(cx - ww / 2), y + k, ww, 1); } c.restore(); }
  function flag(c, x, y, t, col, reduce) { for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const wv = reduce ? 0 : Math.round(Math.sin(t * 2.2 - i * 0.7) * (i / 7) * 1.5); px(c, x + 1 + i, y + j + wv, j === 0 ? C.g[0] : col); } for (let j = 0; j < 9; j++) px(c, x, y - 1 + j, C.g[3]); }
  function lamp(c, x, y, lit, t, warm) { for (let j = 0; j < 12; j++) px(c, x, y - j, C.k[1]); px(c, x - 1, y - 12, C.k[1]); px(c, x + 1, y - 12, C.k[1]); px(c, x, y - 13, lit ? (warm ? '#ffd27a' : '#e8f4ff') : C.st[1]); if (lit) { c.save(); c.globalAlpha = 0.18 + (warm ? 0.05 * Math.sin(t * 3) : 0); c.fillStyle = warm ? '#ffcf7a' : '#dff2ff'; c.fillRect(x - 3, y - 16, 7, 6); c.restore(); } }
  const isNight = (S) => (S.night != null ? S.night : (() => { const h = new Date().getHours(); return h >= 19 || h < 6; })());

  // 11. 쌍둥이 탑 130×176: 땅에서 솟은 두 유리 탑 + 2/3 높이의 얇은 유리 다리 + 두 탑 밑을 잇는 해자(대형 물고기 자리)
  TANKS.twin = {
    n: '쌍둥이 탑', st: 11, W: 130, H: 176, pad: 2, revealX: 30, inter: '물고기가 유리 다리로 두 탑을 건너다녀요', grand: true,
    build(grade) {
      const W = this.W, H = this.H, LX = 30, RX = 100;
      // 올려다보는 구도: 꼭대기 폭 18 → 아래 26, 맨 아래 기단은 34
      const tower = (cx) => new M(W, H).poly([[cx - 13, 140], [cx + 13, 140], [cx + 9, 40], [cx - 9, 40]]).rect(cx - 17, 132, cx + 17, 150);
      const moat = new M(W, H).ell(65, 152, 62, 20).cut((x, y) => y < 146);
      const bridge = new M(W, H).rect(LX + 8, 78, RX - 8, 84);
      const glass = tower(LX).or(tower(RX)).or(bridge).or(moat);
      const inner = (cx) => new M(W, H).poly([[cx - 10.5, 141], [cx + 10.5, 141], [cx + 6.5, 43], [cx - 6.5, 43]]).rect(cx - 14.5, 135, cx + 14.5, 149);
      const wm = inner(LX).or(inner(RX)).or(new M(W, H).rect(LX + 6, 80, RX - 6, 82)).or(new M(W, H).ell(65, 152, 59, 17.5).cut((x, y) => y < 144));
      const roof = (cx) => new M(W, H).poly([[cx - 13, 40], [cx, 2], [cx + 13, 40]]);
      const eave = new M(W, H).rect(LX - 13, 38, LX + 13, 40).rect(RX - 13, 38, RX + 13, 40);
      const rims = eave.copy().rect(LX + 7, 77, RX - 7, 77).rect(LX + 7, 85, RX - 7, 85).rect(LX - 18, 131, LX + 18, 132).rect(RX - 18, 131, RX + 18, 132);
      const plaza = new M(W, H).rect(0, 164, 129, 175).sub(moat);
      const finial = new M(W, H).rect(LX, 0, LX, 2).rect(RX, 0, RX, 2);
      const silverOrn = new M(W, H).rect(LX - 15, 36, LX - 12, 40).rect(LX + 12, 36, LX + 15, 40).rect(RX - 15, 36, RX - 12, 40).rect(RX + 12, 36, RX + 15, 40);
      const orn = { 1: silverOrn, 2: silverOrn.copy().rect(0, 150, 4, 163).rect(125, 150, 129, 163) };
      return finish(this, grade, {
        glass, wm, sandY: 163, seed: 11, metal: [rims], orn, plateAt: [56, 167],
        plain: [[roof(LX), (x, y) => roofCol(grade, x, y)], [roof(RX), (x, y) => roofCol(grade, x, y)], [plaza, (x, y) => (y === 164 ? C.st[0] : (x + Math.floor(y / 3) * 4) % 9 === 0 || y % 3 === 0 ? C.st[2] : C.st[1])], [finial, grade ? (grade === 2 ? C.g[1] : C.s[1]) : C.k[1]]],
        hi: [[LX - 7, 50], [LX - 7, 53], [LX - 8, 60], [RX - 7, 50], [RX - 7, 53], [12, 150]],
        after: (f, g) => {
          const fr = g === 2 ? C.g[3] : g === 1 ? C.s[3] : C.k[1];
          for (const cx of [LX, RX]) {
            for (const fy of [62, 86, 110]) { const hw = 9 + (fy - 40) * 4 / 100; for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) if (glass.has(x, fy)) px(f, x, fy, fr); }   // 층 나누기 (4층)
            for (let y = 44; y <= 130; y++) { const hw = 9 + (y - 40) * 4 / 100; if (y % 24 < 20) px(f, Math.round(cx - hw * 0.35), y, fr); if (y % 24 < 20) px(f, Math.round(cx + hw * 0.35), y, fr); }   // 세로 창살
            for (let k = 0; k < 2; k++) px(f, cx - 2 + k * 4, 26, g === 2 ? C.g[0] : '#fff6c0');   // 첨탑 작은 창
          }
        }
      });
    },
    anim(c, t, grade, S) { deepBack(c, S, t); [16, 34, 54, 76, 96, 114].forEach((x, i) => kelp(c, x, 164, 5 + (i % 3) * 2, t * 0.7, i, S.sway)); [[22, 1], [38, 4], [92, 2], [108, 5]].forEach(([x, k]) => kelp(c, x, 147, 7 + (k % 2) * 3, t * 0.6, k + 7, S.sway)); stone(c, 30, 147, grade); stone(c, 100, 147, grade); bigRays(c, S, t); },
    over(c, t, grade, S) {
      const night = isNight(S), LX = 30, RX = 100, mc = grade === 2 ? '#c99a2e' : grade === 1 ? '#9aa7b4' : '#4a4f5c';
      // 다리 밑 아치 + 받침 기둥 (그 아래는 하늘)
      c.fillStyle = mc; for (let x = LX + 9; x <= RX - 9; x++) { const y = 100 - Math.round(Math.sin(((x - LX - 9) / (RX - LX - 18)) * Math.PI) * 14); c.fillRect(x, y, 1, 2); }
      for (const x of [46, 54, 76, 84]) { const y = 100 - Math.round(Math.sin(((x - LX - 9) / (RX - LX - 18)) * Math.PI) * 14); c.fillRect(x, 86, 1, y - 86); }
      floorGlow(c, 65, 165, 120, '#c8f0ff', 0.35);
      lamp(c, 8, 175, night || grade === 2, t, grade === 2); lamp(c, 122, 175, night || grade === 2, t, grade === 2);
      if (grade === 2) { flag(c, LX, 1, t, '#d93a4e', S.reduce); flag(c, RX, 1, t, '#3b6fd9', S.reduce); }
      drawChar(c, S.meAnimal || 'cat', 112, 175, true);
      if (night) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.32; c.fillStyle = '#14204a'; c.fillRect(0, 0, S.W, S.H); c.restore(); }
    }
  };

  function inset(m, k) { const o = new M(m.W, m.H); for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) { if (!m.has(x, y)) continue; let ok = true; for (let dy = -k; dy <= k && ok; dy++) for (let dx = -k; dx <= k; dx++) if (dx * dx + dy * dy <= k * k + 1 && !m.has(x + dx, y + dy)) { ok = false; break; } if (ok) o.set(x, y, 1); } return o; }
  function fillHoles(m) { const W = m.W, H = m.H, out = new Uint8Array(W * H), q = []; for (let x = 0; x < W; x++) { q.push([x, 0], [x, H - 1]); } for (let y = 0; y < H; y++) { q.push([0, y], [W - 1, y]); }
    while (q.length) { const [x, y] = q.pop(); if (x < 0 || y < 0 || x >= W || y >= H || out[y * W + x] || m.has(x, y)) continue; out[y * W + x] = 1; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    for (let i = 0; i < W * H; i++) if (!out[i]) m.a[i] = 1; return m; }
  function stone(c, x, y, g) { const col = g === 2 ? ['#f3d27a', '#c99a2e', '#8a6416'] : ['#c9ccd2', '#8f96a3', '#5b6270']; for (let j = 0; j < 4; j++) for (let i = -3 + (j === 3 ? 1 : 0); i <= 3 - (j === 3 ? 1 : 0); i++) px(c, x + i, y - j, j === 3 ? col[0] : i < 0 ? col[1] : col[2]); }
  function metalCol(g) { return g === 2 ? C.g[3] : g === 1 ? C.s[3] : C.k[1]; }
  function roofCol(grade, x, y) {
    if (grade === 2) return y < 4 ? C.g[0] : (x + y) % 6 === 0 ? C.g[3] : y % 4 === 0 ? C.g[1] : C.g[2];
    if (grade === 1) return y < 4 ? C.s[0] : (x + y) % 6 === 0 ? C.s[3] : y % 4 === 0 ? C.s[1] : C.s[2];
    return y % 3 === 0 ? '#4c5a78' : (x + y) % 5 === 0 ? '#3a4663' : '#5d6c8c';
  }
  // 14. 대관람차 176×136: 칸 6개는 늘 똑바로 선 채 천천히 돌고, 아래 연못에는 대형 물고기
  TANKS.ferris = {
    n: '대관람차', st: 14, W: 196, H: 150, inter: '칸마다 물고기를 태우고 천천히 돌아요', grand: true,
    cx: 88, cy: 46, R: 34,
    build(grade) {
      const W = this.W, H = this.H, cx = this.cx, cy = this.cy;
      const pond = new M(W, H).ell(88, 120, 80, 21).cut((x, y) => y < 103);
      const glass = pond.copy();
      const wm = new M(W, H).ell(88, 120, 77, 18.5).cut((x, y) => y < 106);
      const plaza = new M(W, H).rect(0, 140, 195, 149).sub(pond);
      const legs = path(W, H, [[cx, cy], [cx - 46, 100]], 1.6).or(path(W, H, [[cx, cy], [cx + 46, 100]], 1.6)).or(path(W, H, [[cx - 6, cy], [cx - 40, 100]], 0.8)).or(path(W, H, [[cx + 6, cy], [cx + 40, 100]], 0.8)).or(path(W, H, [[cx - 30, 80], [cx + 30, 80]], 0.8));
      const feet = new M(W, H).rect(cx - 52, 99, cx - 38, 101).rect(cx + 38, 99, cx + 52, 101);
      const rimM = new M(W, H); for (let x = 0; x < W; x++) if (pond.has(x, 104)) { rimM.set(x, 102, 1); rimM.set(x, 103, 1); }
      const booth = new M(W, H).rect(172, 126, 190, 139).poly([[170, 126], [181, 119], [192, 126]]);
      const orn = { 1: new M(W, H).rect(cx - 2, cy - 44, cx + 2, cy - 40), 2: new M(W, H).rect(cx - 2, cy - 44, cx + 2, cy - 40).rect(170, 112, 175, 125) };
      return finish(this, grade, { glass, wm, sandY: 128, seed: 14, metal: [rimM], orn, plateAt: [176, 140],
        plain: [[plaza, (x, y) => (y === 140 ? C.st[0] : (x + Math.floor(y / 3) * 5) % 8 === 0 ? C.st[2] : C.st[1])], [legs, C.k[1]], [feet, C.k[2]], [booth, (x, y) => (y < 126 ? (grade === 2 ? C.g[2] : '#d9534f') : (x === 172 || x === 190 ? C.k[1] : (y > 129 && y < 134 && x > 175 && x < 187 ? '#bfe2ee' : '#f2e6d0')))]],
        hi: [[20, 110], [24, 108]],
        after: (f, g) => { if (g === 2) { for (let j = 0; j < 12; j++) for (let i = 171; i <= 174; i++) px(f, i, 113 + j, j < 2 ? C.g[0] : C.g[2]); px(f, 172, 111, C.g[1]); px(f, 173, 111, C.g[1]); } } });
    },
    anim(c, t, grade, S) {
      deepBack(c, S, t); [30, 50, 120, 140].forEach((x, i) => kelp(c, x, 129, 5 + (i % 2) * 3, t * 0.7, i, S.sway)); bigRays(c, S, t);
      if (isNight(S)) { const ang = S.wheelA || 0; for (let k = 0; k < 24; k++) { const a = ang + k * Math.PI / 12, x = this.cx + this.R * Math.cos(a), y = this.cy + this.R * Math.sin(a); const ry = 2 * 104 - y + 16; const wob = Math.round(Math.sin(t * 2 + k) * 1); if (S.wm.has(Math.round(x) + wob, Math.round(ry))) { c.save(); c.globalAlpha = 0.45; px(c, Math.round(x) + wob, Math.round(ry), k % 3 ? '#ffe08a' : '#ff9ab8'); c.restore(); } } }   // 밤: 바퀴 불빛이 연못에 비침
    },
    over(c, t, grade, S) {
      const cx = this.cx, cy = this.cy, R = this.R, night = isNight(S), metalP = grade === 2 ? C.g : grade === 1 ? C.s : null;
      const ang = S.wheelA = (S.reduce ? 0.02 : 0.07) * t;   // 아주 천천히 (약 90초에 한 바퀴)
      floorGlow(c, 88, 141, 150, '#bfe8f8', 0.3);
      // 바퀴 (기둥은 칸 뒤)
      for (let k = 0; k < 720; k += 1) { const a = k * Math.PI / 360; for (const [rr, col] of [[R + 1, metalP ? metalP[0] : C.k[0]], [R, metalP ? metalP[2] : C.k[1]], [R - 1, metalP ? metalP[3] : C.k[2]], [R - 5, metalP ? metalP[2] : C.k[1]]]) px(c, Math.round(cx + rr * Math.cos(a)), Math.round(cy + rr * Math.sin(a)), col); }
      for (let k = 0; k < 24; k++) { const a1 = ang + k * Math.PI / 12, a2 = a1 + Math.PI / 12; for (let q = 0; q <= 1; q += 0.1) { const r = (R - 5) + (q < 0.5 ? q : 1 - q) * 8, a = a1 + (a2 - a1) * q; px(c, Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), metalP ? metalP[3] : C.k[2]); } }
      for (let k = 0; k < 12; k++) { const a = ang + k * Math.PI / 6; for (let r = 3; r < R; r++) px(c, Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), metalP ? metalP[2] : C.k[0]); }
      for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 9) px(c, cx + xx, cy + yy, metalP ? metalP[xx + yy < 0 ? 0 : 2] : C.k[1]);
      if (night) for (let k = 0; k < 24; k++) { const a = ang + k * Math.PI / 12; px(c, Math.round(cx + R * Math.cos(a)), Math.round(cy + R * Math.sin(a)), k % 3 ? '#ffe08a' : '#ff9ab8'); }
      // 칸 6개: 늘 똑바로, 칸마다 작은 물고기
      if (!S.cabins) S.cabins = Array.from({ length: 6 }, (_, k) => ({ f: new Fish('small', k % 2 ? LOOKS.small : { pal: ['#3a7fb8', '#5aa7db', '#d8f0ff', '#20507a'], fin: '#fff2b8' }), ph: k * 1.7 }));
      S.cabins.forEach((cb, k) => {
        const a = ang + k * Math.PI / 3 - Math.PI / 2, ax = Math.round(cx + R * Math.cos(a)), ay = Math.round(cy + R * Math.sin(a));
        px(c, ax, ay, C.ol); px(c, ax, ay + 1, metalP ? metalP[2] : C.k[1]);
        const ox = ax, oy = ay + 11;   // 칸 중심
        for (let yy = -9; yy <= 9; yy++) for (let xx = -9; xx <= 9; xx++) { const d = Math.hypot(xx, yy); if (d <= 9.2) px(c, ox + xx, oy + yy, d > 8.2 ? C.ol : d > 7.2 ? C.glE : yy < -3 ? C.gl : C.w[yy < 2 ? 1 : 2]); }
        for (let xx = -4; xx <= 4; xx++) px(c, ox + xx, oy - 9, metalP ? metalP[1] : C.k[1]);
        const fx = ox + Math.round(Math.sin(t * 0.9 + cb.ph) * 3), fy = oy + 2 + Math.round(Math.sin(t * 1.3 + cb.ph) * 1); const fl = cb.f; const prevX = fl.x; fl.x = fx; fl.y = fy; fl.dir = Math.cos(t * 0.9 + cb.ph) > 0 ? 1 : -1; fl.v = 6; fl.ph += 0.15; fl.draw(c, t);
        px(c, ox - 5, oy - 5, C.glS); px(c, ox - 6, oy - 3, C.glS);
      });
      // 구경꾼: 작은 캐릭터들 + 내 캐릭터
      const crowd = ['penguin', 'hamster', 'otter']; crowd.forEach((an, i) => drawChar(c, an, 4 + i * 19, 149, i % 2 === 1));
      drawChar(c, S.meAnimal || 'cat', 150, 149, true);
      if (grade === 2) { flag(c, cx - 1, cy - 52, t, '#d93a4e', S.reduce); lamp(c, 64, 149, true, t, true); lamp(c, 112, 149, true, t, true); }
      if (night) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.34; c.fillStyle = '#14204a'; c.fillRect(0, 0, S.W, S.H); c.restore(); if (night) for (let k = 0; k < 24; k++) { const a = ang + k * Math.PI / 12; px(c, Math.round(cx + R * Math.cos(a)), Math.round(cy + R * Math.sin(a)), k % 3 ? '#ffe9a0' : '#ffb3c8'); } }
    }
  };

  // 12. 나선 튜브 150×176: 가운데 높은 유리 기둥을 감아 오르는 유리 튜브 + 아래 넓은 연못
  // 12. 나선 튜브 150×176: 굵은 유리 기둥을 튜브가 두 바퀴 감아 오름. 앞 튜브는 밝고 굵게, 뒤 튜브는 기둥에 가리고 어둡게
  TANKS.spiral = {
    n: '나선 튜브', st: 12, W: 150, H: 176, pad: 2, bigY: 146, inter: '작은 물고기가 나선 튜브를 타고 꼭대기까지 올라가요', grand: true,
    R: 23, helix() { const pts = []; for (let k = 0; k <= 160; k++) { const t = k / 160 * 2; pts.push([75 + this.R * Math.sin(t * Math.PI * 2), 136 - (k / 160) * 92, Math.cos(t * Math.PI * 2) > 0]); } return pts; },
    tubeM(W, H, front, r) { const m = new M(W, H), hp = this.helix(); for (let k = 0; k < hp.length - 1; k++) { if (front !== null && hp[k][2] !== front) continue; const [x0, y0] = hp[k], [x1, y1] = hp[k + 1]; for (let q = 0; q <= 3; q++) { const X = x0 + (x1 - x0) * q / 3, Y = y0 + (y1 - y0) * q / 3; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) m.set(Math.round(X + dx), Math.round(Y + dy), 1); } } return m; },
    build(grade) {
      const W = this.W, H = this.H, cx = 75;
      const col = new M(W, H).poly([[cx - 16, 146], [cx + 16, 146], [cx + 13, 34], [cx - 13, 34]]);
      const pool = new M(W, H).ell(cx, 154, 70, 20).cut((x, y) => y < 142);
      const front = this.tubeM(W, H, true, 7), back = this.tubeM(W, H, false, 6);
      const glass = col.copy().or(pool).or(front).or(back);
      const wm = inset(glass, 3);
      const dome = new M(W, H).ell(cx, 34, 17, 20).cut((x, y) => y > 33);
      const fin = new M(W, H).rect(cx, 6, cx, 14);
      const bands = new M(W, H).rect(cx - 17, 32, cx + 17, 34).rect(cx - 18, 143, cx + 18, 145);
      const plaza = new M(W, H).rect(0, 166, 149, 175).sub(pool);
      const silver = new M(W, H).rect(cx - 20, 28, cx - 17, 34).rect(cx + 17, 28, cx + 20, 34);
      const backOnly = back.copy().sub(col).sub(front), frontOver = front.copy().and(col);
      return finish(this, grade, { glass, wm, sandY: 165, seed: 12, metal: [bands], orn: { 1: silver, 2: silver.copy().rect(2, 152, 6, 165).rect(143, 152, 147, 165) }, plateAt: [62, 168],
        plain: [[dome, (x, y) => roofCol(grade, x, y)], [fin, grade ? (grade === 2 ? C.g[1] : C.s[1]) : C.k[1]], [plaza, (x, y) => (y === 166 ? C.st[0] : (x + Math.floor(y / 3) * 4) % 9 === 0 || y % 3 === 0 ? C.st[2] : C.st[1])]],
        hi: [[cx - 9, 44], [cx - 9, 47], [16, 152]],
        after: (f, g) => {
          f.save(); f.fillStyle = 'rgba(14,32,58,.42)'; backOnly.each((x, y) => f.fillRect(x, y, 1, 1)); f.restore();          // 뒤 튜브: 어둡고 흐리게
          col.each((x, y) => { if (col.edge(x, y) && back.has(x, y) && !front.has(x, y)) px(f, x, y, C.glE); });          // 기둥 테두리가 뒤 튜브를 가림
          front.each((x, y) => { if (front.edge(x, y) && col.has(x, y)) px(f, x, y, C.ol); });                               // 앞 튜브가 기둥 앞을 지나감
          const hp = this.helix(); f.fillStyle = 'rgba(255,255,255,.7)'; hp.forEach(([x, y, fr], k) => { if (fr && k % 2 === 0) f.fillRect(Math.round(x - 1), Math.round(y - 5), 2, 1); });   // 앞 튜브 윗면 반짝임
          const fr2 = metalCol(g); for (const fy of [60, 104]) for (let x = cx - 15; x <= cx + 15; x++) if (col.has(x, fy) && !front.has(x, fy)) px(f, x, fy, fr2);
        }
      });
    },
    anim(c, t, grade, S) { deepBack(c, S, t); [18, 36, 56, 96, 114, 132].forEach((x, i) => kelp(c, x, 166, 5 + (i % 3) * 2, t * 0.7, i, S.sway)); stone(c, 75, 150, grade); bigRays(c, S, t); },
    over(c, t, grade, S) {
      const night = isNight(S);
      if (!S.reduce) { const hp = this.helix(); c.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 6; k++) { const i = Math.floor(((t * 0.05 + k / 6) % 1) * (hp.length - 1)); if (hp[i][2]) c.fillRect(Math.round(hp[i][0]), Math.round(hp[i][1]), 1, 1); } }
      floorGlow(c, 75, 167, 130, '#c8f0ff', 0.35);
      lamp(c, 10, 175, night || grade === 2, t, grade === 2); lamp(c, 140, 175, night || grade === 2, t, grade === 2);
      if (grade === 2) flag(c, 75, -1, t, '#d93a4e', S.reduce);
      drawChar(c, S.meAnimal || 'cat', 128, 175, true);
      if (night) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.32; c.fillStyle = '#14204a'; c.fillRect(0, 0, S.W, S.H); c.restore(); }
    }
  };
  // 13. 수중 터널 196×140: 어항 폭 전체를 가로지르는 긴 유리 터널, 위는 깊은 물 + 바위·산호 아치
  TANKS.tunnel = {
    n: '수중 터널', st: 13, W: 196, H: 140, pad: 2, bigY: 54, inter: '터널을 걸으며 머리 위를 지나는 큰 물고기를 올려다봐요', grand: true,
    build(grade) {
      const W = this.W, H = this.H;
      const body = new M(W, H).rect(12, 30, 183, 118);
      const tun = new M(W, H).rect(0, 90, 195, 118);                       // 터널 (공기)
      const tunWall = new M(W, H).rect(0, 87, 195, 89);
      const glass = body.copy().sub(tun);
      const wm = inset(body, 3).cut((x, y) => y > 85);
      const portalL = new M(W, H).rect(0, 82, 10, 119).sub(new M(W, H).rect(0, 92, 7, 119));
      const portalR = new M(W, H).rect(185, 82, 195, 119).sub(new M(W, H).rect(188, 92, 195, 119));
      const base = new M(W, H).rect(0, 119, 195, 139);
      const rims = new M(W, H).rect(10, 82, 12, 86).rect(183, 82, 185, 86);
      const rocks = new M(W, H); [[16, 9, 6], [30, 12, 8], [46, 10, 7], [62, 13, 9], [80, 16, 12], [98, 18, 14], [116, 15, 11], [133, 12, 9], [150, 11, 7], [166, 12, 8], [180, 9, 6]].forEach(([x, rx, ry], k) => { rocks.ell(x, 29 - ry * 0.35, rx, ry); rocks.ell(x + (k % 2 ? 5 : -5), 29 - ry * 0.15, rx * 0.7, ry * 0.7); }); rocks.cut((x, y) => y > 29 || x < 8 || x > 187); this._boulders = [[16, 9, 6], [30, 12, 8], [46, 10, 7], [62, 13, 9], [80, 16, 12], [98, 18, 14], [116, 15, 11], [133, 12, 9], [150, 11, 7], [166, 12, 8], [180, 9, 6]];   // 둥글고 울퉁불퉁한 바위 덩어리 (가운데만 조금 높게)

      const silver = new M(W, H).rect(6, 26, 12, 33).rect(183, 26, 189, 33);
      return finish(this, grade, { glass, wm, sandY: 200, seed: 13, metal: [rims], orn: { 1: silver, 2: silver.copy().rect(60, 121, 64, 133).rect(132, 121, 136, 133) }, plateAt: [92, 126],
        plain: [[rocks, (x, y) => { const top = !rocks.has(x, y - 1) || !rocks.has(x, y - 2), lit = !rocks.has(x - 2, y - 2); return top ? ((x * 5) % 3 ? '#6fa84a' : '#8cc25a') : lit ? '#b07a4a' : y > 25 ? '#6e4a30' : (x * 7 + y * 3) % 9 === 0 ? '#5e3f28' : '#8c5c38'; }], [tunWall, (x, y) => (y === 87 ? C.glS : C.glE)], [portalL, (x, y) => ((x + y) % 5 ? C.st[1] : C.st[2])], [portalR, (x, y) => ((x + y) % 5 ? C.st[1] : C.st[2])],
          [base, (x, y) => (y === 119 ? C.st[0] : (x + Math.floor(y / 3) * 4) % 9 === 0 || y % 3 === 0 ? C.st[2] : C.st[1])]],
        hi: [[18, 38], [18, 41], [19, 46]],
        after: (f, g) => { rocks.each((x, y) => { if (!rocks.has(x, y - 1)) { const k = (x * 13) % 19; if (k < 3) { const col = ['#e8708a', '#f2a24a', '#ff8c6a'][k]; px(f, x, y - 1, col); px(f, x - 1, y - 2, col); px(f, x + 1, y - 2, col); } else if (k < 6) { px(f, x, y - 1, '#4f9a3c'); px(f, x, y - 2, '#5fb046'); if (k === 4) px(f, x + 1, y - 3, '#5fb046'); } } }); for (let x = 12; x < 184; x++) { px(f, x, 30, (x % 9 < 5) ? '#e6f7ff' : '#bfe8fa'); px(f, x, 31, "#7cc6ea"); }   /* 수면선 */ (this._boulders || []).forEach(([bx, rx], k, A) => { if (k === 0) return; const gx = Math.round((A[k - 1][0] + bx) / 2); let top = 0; while (top < 29 && !rocks.has(gx, top)) top++; for (let y = top + 1; y < Math.min(29, top + 5); y++) { if (rocks.has(gx, y)) px(f, gx, y, '#3a2416'); if (rocks.has(gx + 1, y) && y < top + 3) px(f, gx + 1, y, '#4a2f1c'); } });   /* 바위 사이 작은 그늘 틈 */ (this._boulders || []).forEach(([bx, rx, ry]) => { const cy = 29 - ry * 0.35; for (let a = -0.2; a < 1.9; a += 0.05) { const x = Math.round(bx + rx * 0.95 * Math.cos(a)), y = Math.round(cy + ry * 0.95 * Math.sin(a)); if (rocks.has(x, y) && y < 29) { px(f, x, y, '#4a2f1c'); if (rocks.has(x, y + 1)) px(f, x, y + 1, '#5e3f28'); } } px(f, Math.round(bx - rx * 0.4), Math.round(cy - ry * 0.5), '#d29a62'); px(f, Math.round(bx - rx * 0.4) + 1, Math.round(cy - ry * 0.5), '#c48a54'); }); const fr = metalCol(g); for (let x = 22; x < 180; x += 20) for (let y = 87; y <= 118; y++) if (y <= 89 || y % 2 === 0) px(f, x, y, y <= 89 ? fr : 'rgba(150,200,220,.5)'); }
      });
    },
    anim(c, t, grade, S) {
      deepBack(c, S, t);
      // 위쪽 바위·산호 아치 (높이감)
      for (let k = 0; k <= 90; k++) { const a = Math.PI * k / 90, x = 98 - 60 * Math.cos(a), y = 86 - 54 * Math.sin(a), w = 3 + Math.round(2.5 + 2.5 * Math.sin(k * 0.55) + 1.5 * Math.sin(k * 1.7)); c.fillStyle = k % 9 < 5 ? 'rgba(52,104,138,.85)' : 'rgba(60,116,150,.85)'; c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); }
      for (let k = 0; k <= 90; k += 3) { const a = Math.PI * k / 90, x = 98 - 60 * Math.cos(a), y = 86 - 54 * Math.sin(a), w = 3 + Math.round(2.5 + 2.5 * Math.sin(k * 0.55) + 1.5 * Math.sin(k * 1.7)); c.fillStyle = 'rgba(110,160,190,.7)'; c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), Math.max(1, w - 2), 1); if (k % 6 === 0) { c.fillStyle = 'rgba(80,140,130,.7)'; c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2) - 1, 2, 1); } if (k % 15 === 0) { const col = ['rgba(200,130,170,.7)', 'rgba(200,160,120,.7)', 'rgba(150,130,200,.7)'][k % 3]; c.fillStyle = col; const sw = S.reduce ? 0 : Math.round(Math.sin(t * 0.8 + k)); c.fillRect(Math.round(x) + sw, Math.round(y - w / 2) - 3, 1, 3); c.fillRect(Math.round(x) - 1 + sw, Math.round(y - w / 2) - 2, 3, 1); } }
      [22, 34, 160, 172].forEach((x, i) => kelp(c, x, 86, 10 + (i % 2) * 8, t * 0.6, i, S.sway));
      bigRays(c, S, t);
    },
    over(c, t, grade, S) {
      const night = isNight(S);
      c.save(); const tg = c.createLinearGradient(0, 90, 0, 118); tg.addColorStop(0, 'rgba(46,120,176,.92)'); tg.addColorStop(0.7, 'rgba(70,150,200,.8)'); tg.addColorStop(1, 'rgba(120,190,220,.75)'); c.fillStyle = tg; c.fillRect(11, 90, 174, 28);   // 터널 너머 뒤쪽 물
      c.fillStyle = 'rgba(20,50,80,.35)'; for (let k = 0; k < 4; k++) { const x = (k * 53 + t * (k % 2 ? -3 : 2)) % 200; c.fillRect(Math.round(x), 97 + k * 4, 7, 2); c.fillRect(Math.round(x) + 7, 98 + k * 4, 2, 1); }   // 뒤쪽 물고기 그림자
      c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 12; x < 184; x++) { c.fillRect(x, 91 + Math.round(2 * Math.sin((x - 12) / 172 * Math.PI * 6) ** 2), 1, 1); } c.fillRect(12, 116, 172, 1);   // 유리 터널 곡면 반사
      for (const [x0, dir] of [[0, 1], [195, -1]]) { c.fillStyle = '#1d2a3a'; for (let y = 92; y <= 118; y++) { const w = 7 - Math.max(0, 96 - y); for (let i = 0; i < w; i++) c.fillRect(x0 + dir * i, y, 1, 1); } }   // 터널 입구 (어두운 아치)
      if (!S.reduce) { c.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < 10; k++) { const x = (k * 23 + t * 6) % 196; c.fillRect(Math.round(x), 117, 6, 1); c.fillRect(Math.round(x + 3), 96 + (k % 3) * 6, 3, 1); } }
      c.restore();
      [40, 98, 156].forEach((x) => lamp(c, x, 118, true, t, grade === 2));
      const walk = (base, sp) => (S.reduce ? base : (base + t * sp) % 220 - 12);
      drawChar(c, 'penguin', Math.round(walk(30, 4)), 118, false); drawChar(c, 'hamster', Math.round(walk(70, 4)), 118, false); drawChar(c, 'otter', Math.round(walk(150, 4)), 118, false);
      drawChar(c, S.meAnimal || 'cat', Math.round(walk(110, 4)), 118, false);
      floorGlow(c, 98, 120, 180, '#c8f0ff', 0.3);
      if (grade === 2) { flag(c, 3, 72, t, '#d93a4e', S.reduce); flag(c, 188, 72, t, '#3b6fd9', S.reduce); }
      if (night) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.32; c.fillStyle = '#14204a'; c.fillRect(0, 0, S.W, S.H); c.restore(); }
    }
  };
  // 15. 유리 온실 200×180: 위는 물 없는 식물 온실(돔 + 날개), 아래는 넓고 깊은 연못 수조
  TANKS.greenhouse = {
    n: '유리 온실', st: 15, W: 200, H: 180, pad: 2, inter: '온실 식물의 뿌리 사이로 큰 물고기가 지나가요', grand: true,
    build(grade) {
      const W = this.W, H = this.H;
      const pond = new M(W, H).rect(6, 114, 193, 168);
      const wm = inset(pond, 3);
      const mid = new M(W, H).rect(70, 54, 130, 112).or(new M(W, H).ell(100, 56, 30, 42).cut((x, y) => y > 56));
      const wingL = new M(W, H).rect(16, 82, 70, 112).or(new M(W, H).poly([[16, 82], [70, 64], [70, 82]]));
      const wingR = new M(W, H).rect(130, 82, 184, 112).or(new M(W, H).poly([[130, 64], [184, 82], [130, 82]]));
      const house = mid.copy().or(wingL).or(wingR);
      const spire = new M(W, H).poly([[96, 16], [100, 0], [104, 16]]);
      const rims = new M(W, H).rect(4, 112, 195, 114).rect(68, 52, 132, 54);
      const plaza = new M(W, H).rect(0, 170, 199, 179);
      const silver = new M(W, H).rect(64, 48, 69, 54).rect(131, 48, 136, 54);
      const self = this;
      return finish(this, grade, { glass: pond, wm, sandY: 160, seed: 15, metal: [rims], orn: { 1: silver, 2: silver.copy().rect(0, 150, 4, 169).rect(195, 150, 199, 169) }, plateAt: [92, 172],
        plain: [[house, (x, y) => ((x * 3 + y) % 23 === 0 ? '#f4fbf6' : '#dff0ea')], [spire, (x, y) => roofCol(grade, x, y)],
          [plaza, (x, y) => (y === 170 ? C.st[0] : (x + Math.floor(y / 3) * 4) % 9 === 0 || y % 3 === 0 ? C.st[2] : C.st[1])]],
        hi: [[12, 122], [12, 126], [13, 132]],
        after: (f, g) => {
          self.plants(f, house);
          const fr = g ? metalCol(g) : '#7fa6a0';
          for (let x = 22; x <= 178; x += 13) for (let y = 0; y <= 112; y++) if (house.has(x, y) && house.has(x, y - 1)) px(f, x, y, fr);
          for (const fy of [82, 98]) for (let x = 0; x < W; x++) if (house.has(x, fy)) px(f, x, fy, fr);
          for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; px(f, Math.round(100 - 30 * Math.cos(a)), Math.round(56 - 42 * Math.sin(a)), fr); px(f, Math.round(100 - 15 * Math.cos(a)), Math.round(56 - 42 * Math.sin(a)), fr); }
          outline(f, house, C.ol);
        }
      });
    },
    plants(f, house) {   // 야자수 5그루(키·휨·기울기 모두 다름, 앞은 진하게 뒤는 흐리게) · 크기 다른 덤불 · 꽃
      const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (house.has(x, y)) px(f, x, y, col); };
      const blob = (cx, cy, rx, ry, cols, sd) => { for (let y = -ry - 4; y <= ry + 4; y++) for (let x = -rx - 4; x <= rx + 4; x++) { const a = Math.atan2(y / ry, x / rx), m = 0.82 + 0.22 * Math.sin(a * 7 + sd) + 0.12 * Math.sin(a * 13 + sd * 2) + (Math.sin(a * 5 + sd) > 0.85 ? 0.3 : 0); const d = (x * x) / (rx * rx) + (y * y) / (ry * ry); if (d <= m * m) put(cx + x, cy + y, y > ry * 0.45 ? cols[2] : (x * 3 + y * 5) % 7 === 0 ? cols[0] : (x - y) % 5 === 0 ? '#3f9a45' : cols[1]); } };
      const palm = (bx, top, bend, lean, back, nLeaf, seed) => {
        f.save(); f.globalAlpha = back ? 0.5 : 1;
        const tc = back ? ['#a98a6a', '#8f7458'] : ['#8a5a32', '#5e3a1c'], tx = bx + lean, H = 112 - top;
        const at = (q) => [bx + lean * q + bend * Math.sin(Math.PI * q) , 112 - H * q];          // 살짝 휘어진 줄기
        for (let k = 0; k <= H * 2; k++) { const q = k / (H * 2), [x, y] = at(q), w = q < 0.35 ? 3 : q < 0.75 ? 2 : 1; const ring = Math.floor(y) % 4 === 0; for (let o = 0; o < w; o += 1) put(x + o, y, ring ? tc[1] : (o === 0 ? (back ? '#c4a888' : '#a8743f') : tc[o === w - 1 ? 1 : 0])); }
        const [hx, hy] = at(1);
        for (let l = 0; l < nLeaf; l++) {   // 줄기 끝에서 아래로 늘어지는 잎
          const ang = -Math.PI + (l + 0.5) / nLeaf * Math.PI + Math.sin(seed + l * 2.3) * 0.25, len = 15 + ((seed * 7 + l * 5) % 10), droop = 0.9 + ((l + seed) % 3) * 0.35;
          for (let i = 0; i <= len; i++) { const q = i / len, x = hx + Math.cos(ang) * i * 1.1, y = hy + Math.sin(ang) * i * 0.6 + q * q * len * droop, wid = Math.max(1, Math.round(4 * Math.sin(Math.PI * Math.min(1, q * 1.1 + 0.08))));
            for (let o = -wid; o <= 0; o++) put(x, y + o, back ? '#a6d29c' : (o === -wid ? '#8fd66a' : '#5fb84e'));   // 잎 밝은 윗면
            for (let o = 1; o <= wid; o++) put(x, y + o, back ? '#86b07f' : (o === wid ? '#1f5a26' : '#2f7a34'));   // 어두운 아랫면
            if (i % 2 === 0 && i > 3) put(x, y + wid + 1, back ? '#86b07f' : '#2f7a34'); }
        }
        put(hx, hy, '#7a4a28'); put(hx + 1, hy, '#6e4524'); f.restore();
      };
      // 뒤 나무 (흐리게) 먼저, 앞 나무 (진하게) 나중
      palm(132, 58, -9, 8, true, 6, 3); palm(64, 74, 8, -6, true, 5, 8);
      const G = ['#6fd36a', '#4caf50', '#2f7a3c'], G2 = ['#8fdc6a', '#5cbf5a', '#3a8a40'];
      [[24, 106, 10, 7, 1], [47, 100, 14, 11, 2], [79, 108, 8, 5, 3], [101, 98, 18, 12, 4], [131, 106, 11, 7, 5], [156, 101, 15, 10, 6], [178, 107, 9, 6, 7]].forEach(([x, y, rx, ry, sd], k) => blob(x, y, rx, ry, k % 2 ? G : G2, sd * 1.7));
      palm(98, 38, 12, -6, false, 7, 1); palm(36, 88, -8, 6, false, 6, 5); palm(164, 86, 6, -8, false, 5, 11);
      const F = ['#e8708a', '#f2d24a', '#ff9a3c', '#9b6be0', '#ffffff'];
      for (let k = 0; k < 40; k++) { const x = 18 + ((k * 37) % 164), y = 92 + ((k * 13) % 20); const c = F[k % 5]; put(x, y, c); put(x + 1, y, c); put(x, y - 1, c); put(x + 1, y - 1, '#fff3a0'); }
    },
    anim(c, t, grade, S) {
      deepBack(c, S, t);
      // 식물 뿌리와 줄기가 물속으로
      c.fillStyle = '#7a5a36'; [[40, 0], [100, 1], [160, 2]].forEach(([x, i]) => { for (let y = 114; y < 150; y++) { const sw = S.reduce ? 0 : Math.sin(t * 0.5 + y * 0.12 + i) * 1.2; c.fillRect(Math.round(x + sw + (y - 114) * (i - 1) * 0.15), y, 1, 1); c.fillRect(Math.round(x + 3 + sw), y + 2, 1, 1); c.fillRect(Math.round(x - 3 - sw), y + 4, 1, 1); } });
      [20, 30, 62, 74, 128, 140, 172, 182].forEach((x, i) => kelp(c, x, 161, 10 + (i % 3) * 6, t * 0.5, i, S.sway));
      stone(c, 100, 161, grade); bigRays(c, S, t);
    },
    over(c, t, grade, S) {
      const night = isNight(S);
      c.save(); const g = c.createLinearGradient(100, 10, 100, 165); g.addColorStop(0, 'rgba(255,246,200,.55)'); g.addColorStop(1, 'rgba(255,246,200,0)'); c.fillStyle = g;   // 돔 꼭대기로 쏟아지는 빛
      c.beginPath(); c.moveTo(94, 16); c.lineTo(106, 16); c.lineTo(150, 165); c.lineTo(50, 165); c.closePath(); c.globalAlpha = S.reduce ? 0.6 : 0.5 + 0.1 * Math.sin(t * 0.4); c.fill(); c.restore();
      floorGlow(c, 100, 171, 190, '#d8f5c8', 0.35);
      lamp(c, 6, 179, night || grade === 2, t, grade === 2); lamp(c, 194, 179, night || grade === 2, t, grade === 2);
      if (grade === 2) flag(c, 100, -6, t, '#3aa65a', S.reduce);
      drawChar(c, S.meAnimal || 'cat', 176, 179, true);
      if (night) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.32; c.fillStyle = '#14204a'; c.fillRect(0, 0, S.W, S.H); c.restore(); }
    }
  };
  // ================= 4막: 전설 =================
  const emptyM = (W, H) => new M(W, H);
  function giants(S) { return (S.fish || []).filter((f) => f.kind === 'giant' && !f.rest); }
  // 16. 잠수함 300×200: 어두운 심해 전체가 물, 잠수함 둥근 창이 물고기 방. 불빛 속에서만 바깥이 보여요
  TANKS.sub = {
    n: '잠수함', st: 16, W: 320, H: 200, pad: 2, grand: true, revealKind: 'dive', miniBg: '#03080f', bigBg: 'deep', inter: '잠수함 불빛 속으로 거대한 물고기가 지나가요',
    K: 0.09, sy(x) { return -(x - 114) * this.K; },                       // 앞(오른쪽)이 살짝 위로
    get holes() { return [[60, 112, 15], [104, 112, 19], [152, 112, 19], [196, 112, 14]].map(([x, y, r]) => [x, Math.round(y + this.sy(x)), r]); },
    get cab() { return [114, 62, 10]; }, get light() { return [226, Math.round(108 + this.sy(226))]; },
    spotOk(kind, x, y) { const inHole = this.holes.some(([hx, hy, r]) => Math.hypot(x - hx, y - hy) < r); return kind === 'giant' || kind === 'large' ? !inHole : inHole; },
    build(grade) {
      const W = this.W, H = this.H, [back, b] = canvas(W, H), [front, f] = canvas(W, H), [f0e, f0] = canvas(W, H);
      const shear = (m) => { const o = new M(W, H); m.each((x, y) => o.set(x, Math.round(y + this.sy(x)), 1)); for (let x = 0; x < W; x++) for (let y = 1; y < H - 1; y++) if (!o.has(x, y) && o.has(x, y - 1) && o.has(x, y + 1)) o.set(x, y, 1); return o; };
      const hull0 = new M(W, H).ell(114, 112, 108, 40).or(new M(W, H).poly([[86, 76], [90, 46], [140, 46], [148, 76]])).or(new M(W, H).ell(114, 47, 26, 6));
      const fin0 = new M(W, H).poly([[8, 112], [-10, 86], [0, 86], [22, 104]]).or(new M(W, H).poly([[8, 112], [-10, 138], [0, 138], [22, 120]]));
      const nose0 = new M(W, H).rect(216, 96, 234, 120).and(new M(W, H).ell(114, 112, 120, 40));
      const holes0 = new M(W, H); [[60, 112, 15], [104, 112, 19], [152, 112, 19], [196, 112, 14]].forEach(([x, y, r]) => holes0.ell(x, y, r - 3, r - 3));
      const solid0 = hull0.copy().or(fin0);
      // 선체를 펴진 좌표에서 칠한 뒤 기울여 옮겨요
      const pal = grade === 2 ? ['#34404f', '#465466', '#252e3a', '#5b6b80'] : grade === 1 ? ['#6a7888', '#8a9aac', '#4a5664', '#b8c6d4'] : ['#2f4c58', '#3f6472', '#1f3540', '#5d8796'];
      const rnd = (x, y) => ((x * 73856093) ^ (y * 19349663)) % 97 / 97;
      solid0.each((x, y) => { if (holes0.has(x, y)) return;
        const top = !solid0.has(x, y - 1) || !solid0.has(x, y - 2), q = (y - 72) / 80; let col = q < 0.12 ? pal[3] : q < 0.35 ? pal[1] : q < 0.75 ? pal[0] : pal[2];
        if (top) col = pal[3];
        if (grade === 1 && y < 132 && !top) { const u = (((x - 10) % 22) + 22) % 22, band = (u + (y - 72) * 0.45) % 22; if (Math.floor((x - 10) / 22) % 2 === 0 && band > 5 && band < 9) col = band > 6 && band < 8 ? '#d6e0ea' : '#a9b8c6'; }   // 은 장갑판의 넓은 반사광
        const seamX = ((x - 10) % 22 + 22) % 22 === 0, seamY = y === 92 || y === 132; if (seamX || seamY) col = pal[2];          // 장갑판 이음새
        if (grade === 0 && y > 96 && rnd(x, y >> 2) > 0.97 && !seamX) col = (x + y) % 2 ? '#7a4a2a' : '#5e3a22';            // 녹 줄
        if (y > 136 && rnd(x >> 1, y) > 0.93) col = grade === 2 ? '#3a4636' : '#4e6050';                                     // 물때
        if (y > 142 && hull0.has(x, y) && rnd(x, y) > 0.96) col = '#c9c2b0';                                                    // 따개비
        px(f0, x, y, col); });
      const rv = (x, y) => { if (!hull0.has(x, y) || holes0.has(x, y) || holes0.has(x + 1, y + 1)) return; const r = grade === 1 ? 2 : 1; for (let dx = 0; dx < r; dx++) for (let dy = 0; dy < r; dy++) px(f0, x + dx, y + dy, dx + dy === 0 ? (grade === 2 ? C.g[0] : grade === 1 ? '#ffffff' : '#7f9eab') : (grade === 1 ? '#8e9cab' : '#55737e')); };
      for (let x = 15; x < 220; x += 11) { rv(x, 89); rv(x, 133); }                                  // 가로 이음새를 따라 일정한 간격
      for (let x = 10; x < 220; x += 22) for (let y = 78; y < 150; y += 12) rv(x + 2, y);              // 세로 이음새를 따라
      if (grade === 2) for (let x = 12; x < 222; x++) { for (const y of [111, 112]) if (hull0.has(x, y)) px(f0, x, y, y === 111 ? C.g[0] : C.g[2]); }   // 끊기지 않는 금 띠 (창 뒤로)
      // 기울여 옮기기
      for (let x = 0; x < W; x++) { const d = Math.round(this.sy(x)); f.drawImage(f0e, x, 0, 1, H, x, d, 1, H); }
      const solid = shear(solid0), holes = shear(holes0), nose = shear(nose0);
      outline(f, solid.copy().or(nose), C.ol);
      // 창 테두리
      this.holes.forEach(([x, y, r]) => { for (let a = 0; a < 360; a++) for (const rr of [r - 1.5, r - 0.5]) { const X = Math.round(x + rr * Math.cos(a * Math.PI / 180)), Y = Math.round(y + rr * Math.sin(a * Math.PI / 180)); px(f, X, Y, grade === 2 ? (a % 90 < 45 ? C.g[1] : C.g[2]) : grade === 1 ? (a < 180 ? '#f2f6fa' : '#aab6c2') : (a < 180 ? '#8fb0bc' : '#55737e')); } if (grade >= 1) for (let a = 0; a < 360; a += 45) px(f, Math.round(x + (r + 0.5) * Math.cos(a * Math.PI / 180)), Math.round(y + (r + 0.5) * Math.sin(a * Math.PI / 180)), grade === 2 ? C.g[0] : '#ffffff'); });
      // 위쪽 빛 반사
      solid.each((x, y) => { if (!solid.has(x, y - 1) && hull0.has(x, Math.round(y - this.sy(x))) && x % 3) px(f, x, y + 1, 'rgba(220,240,255,.35)'); });
      const [cx, cy, cr] = this.cab; for (let y = -cr; y <= cr; y++) for (let x = -cr; x <= cr; x++) { const d = Math.hypot(x, y); if (d <= cr) px(f, cx + x, cy + y, d > cr - 1.5 ? (grade === 2 ? C.g[2] : '#9fb8c2') : (grade === 2 ? '#ffcf70' : '#f6e7b0')); }
      const [lx, ly] = this.light; for (let y = -8; y <= 8; y++) for (let x = -6; x <= 4; x++) if (Math.hypot(x, y) < 7) px(f, lx + x, ly + y, Math.hypot(x - 1, y) < 3 ? '#fffbe6' : '#ffe9a0');
      if (grade === 2) { const nx = 232, ny = Math.round(112 + this.sy(232)) - 14; for (let j = 0; j < 16; j++) for (let i = 0; i < 7 - Math.floor(j / 4); i++) px(f, nx + i, ny + j, j < 3 ? C.g[0] : i === 0 ? C.g[1] : C.g[2]); px(f, nx + 4, ny - 2, C.g[0]); px(f, nx + 5, ny - 3, C.g[1]); }
      // 물
      const sea = new M(W, H).rect(0, 0, W - 1, H - 1).sub(solid).sub(nose);
      const wm = sea.copy().or(holes);
      sea.each((x, y) => px(b, x, y, y < 60 ? '#06121f' : y < 140 ? '#040d18' : '#02070e'));
      water(b, holes, grade);
      if (grade === 2) { b.save(); b.globalAlpha = 0.25; b.fillStyle = '#ffcf70'; this.holes.forEach(([x, y, r]) => { b.beginPath(); b.arc(x, y, r - 3, 0, Math.PI * 2); b.fill(); }); b.restore(); }   // 따뜻한 창문 불빛
      this._solid = solid; this._nose = nose;
      return { back, front, wm, sm: emptyM(W, H), glass: wm.copy().or(solid), sandY: H };
    },
    anim(c, t, grade, S) {
      for (let k = 0; k < 10; k++) { const x = ((k * 61 + t * (3 + k % 3)) % 360) - 20, y = 30 + ((k * 37) % 150); c.fillStyle = k % 2 ? '#9fd6ff' : '#cfe9ff'; c.fillRect(Math.round(x), Math.round(y + Math.sin(t + k) * 2), 4, 2); c.fillRect(Math.round(x) - 1, Math.round(y + Math.sin(t + k) * 2), 1, 1); }
      for (let k = 0; k < 4; k++) { const x = 240 + ((k * 23) % 76), y = 20 + ((k * 53 + t * 1.5) % 160), p = S.reduce ? 0 : Math.sin(t * 1.2 + k); c.fillStyle = 'rgba(255,170,220,.9)'; for (let i = -3; i <= 3; i++) c.fillRect(Math.round(x + i), Math.round(y - 2 + Math.abs(i) * 0.4 - p * 0.5), 1, 2); c.fillStyle = 'rgba(255,190,230,.6)'; for (let i = -2; i <= 2; i += 2) for (let j = 0; j < 6; j++) c.fillRect(Math.round(x + i + Math.sin(t + j + i) * 0.8), Math.round(y + j), 1, 1); }
    },
    over(c, t, grade, S) {
      const W = this.W, H = this.H, [lx, ly] = this.light, up = -0.12;   // 불빛도 살짝 위로
      if (!this._dk) [this._dk, this._dc] = canvas(W, H);
      const cone = (ctx, spread, R) => { ctx.beginPath(); ctx.moveTo(lx + 4, ly - 3); ctx.lineTo(lx + R * Math.cos(up - spread), ly + R * Math.sin(up - spread)); ctx.lineTo(lx + R * Math.cos(up + spread), ly + R * Math.sin(up + spread)); ctx.lineTo(lx + 4, ly + 3); ctx.closePath(); };
      const d = this._dc; d.clearRect(0, 0, W, H); d.globalCompositeOperation = 'source-over'; d.fillStyle = 'rgba(1,4,10,.95)'; d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      const flick = S.reduce ? 1 : 0.94 + 0.06 * Math.sin(t * 0.7);
      const g = d.createLinearGradient(lx, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,' + flick + ')'); g.addColorStop(1, 'rgba(0,0,0,' + 0.55 * flick + ')'); d.fillStyle = g; cone(d, 0.42, 200); d.fill();
      const g2 = d.createRadialGradient(114, 112, 30, 114, 112, 125); g2.addColorStop(0, 'rgba(0,0,0,.6)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g2; d.fillRect(0, 0, W, H);
      d.drawImage(S.front, 0, 0); d.fillStyle = '#000'; this.holes.forEach(([x, y, r]) => { d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill(); });
      d.globalCompositeOperation = 'source-over';
      giants(S).forEach((F) => { if (F.x - F.L / 2 <= lx + 4) return; const a1 = Math.atan2(F.y - F.H / 2 - ly, F.x - lx), a2 = Math.atan2(F.y + F.H / 2 - ly, F.x - lx), R = 400; d.fillStyle = 'rgba(1,4,10,.6)'; d.beginPath(); d.moveTo(F.x, F.y - F.H / 2); d.lineTo(lx + R * Math.cos(a1), ly + R * Math.sin(a1)); d.lineTo(lx + R * Math.cos(a2), ly + R * Math.sin(a2)); d.lineTo(F.x, F.y + F.H / 2); d.closePath(); d.fill(); });
      c.drawImage(this._dk, 0, 0);
      c.save(); c.globalAlpha = 0.09; c.fillStyle = '#fff6c8'; cone(c, 0.36, 200); c.fill(); c.restore();
      // 빛 속 먼지
      c.save(); cone(c, 0.4, 200); c.clip(); for (let k = 0; k < 40; k++) { const x = lx + 8 + ((k * 47 + (S.reduce ? 0 : t * (2 + k % 3))) % 90), y = ly - 40 + ((k * 29 + (S.reduce ? 0 : Math.sin(t * 0.3 + k) * 4)) % 80); c.fillStyle = 'rgba(255,248,220,' + (0.3 + (k % 3) * 0.2) + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } c.restore();
      // 프로펠러 · 잠망경 · 조종실
      const py = 112 + this.sy(7), pa = S.reduce ? 0.6 : t * 1.4; for (let k = 0; k < 3; k++) { const a = pa + k * 2.094; c.strokeStyle = grade === 2 ? C.g[1] : '#8aa0ab'; c.lineWidth = 2; c.beginPath(); c.moveTo(7, py); c.lineTo(4 + 3.5 * Math.cos(a), py + 14 * Math.sin(a)); c.stroke(); } c.fillStyle = '#2b3441'; c.fillRect(5, py - 2, 4, 4);
      const pt = (t % 14), upp = S.reduce ? 0 : pt < 1.5 ? pt / 1.5 : pt < 5 ? 1 : pt < 6.5 ? 1 - (pt - 5) / 1.5 : 0, top0 = 40 + this.sy(125);
      if (upp > 0) { const hgt = Math.round(14 * upp), dir = pt > 2 && pt < 4.5 ? (Math.sin((pt - 2) * 2.5) > 0 ? 1 : -1) : 1; c.fillStyle = '#4b5869'; c.fillRect(124, top0 - hgt, 3, hgt); c.fillRect(dir > 0 ? 124 : 121, top0 - hgt, 6, 3); c.fillStyle = '#ffe9a0'; c.fillRect(dir > 0 ? 129 : 121, top0 + 1 - hgt, 1, 1); }
      const [cx, cy, cr] = this.cab; c.save(); c.beginPath(); c.arc(cx + 0.5, cy + 0.5, cr - 1.5, 0, Math.PI * 2); c.clip(); drawChar(c, S.meAnimal || 'cat', cx - 8, cy + cr, false); c.restore();
      if (grade === 2) flag(c, 140, Math.round(34 + this.sy(140)), t, '#d93a4e', S.reduce);
    }
  };
  // 20. 별바다 320×220: 유리 없이 우주에 떠 있는 비스듬한 물 고리
  const RING = { cx: 160, cy: 104, rx: 140, ry: 54, rot: -0.2 };
  function ringUV(x, y) { const dx = x - RING.cx, dy = y - RING.cy, c = Math.cos(-RING.rot), s = Math.sin(-RING.rot), u = dx * c - dy * s, v = dx * s + dy * c, th = Math.atan2(v / RING.ry, u / RING.rx), e = Math.hypot(u / RING.rx, v / RING.ry); return { th, d: (e - 1) * Math.hypot(RING.rx * Math.cos(th), RING.ry * Math.sin(th)) }; }
  function ringXY(th, d) { const k = Math.hypot(RING.rx * Math.cos(th), RING.ry * Math.sin(th)), e = 1 + (d || 0) / k, u = RING.rx * e * Math.cos(th), v = RING.ry * e * Math.sin(th), c = Math.cos(RING.rot), s = Math.sin(RING.rot); return [RING.cx + u * c - v * s, RING.cy + u * s + v * c]; }
  const ringHW = (th) => 6 + 18 * Math.pow((1 + Math.sin(th)) / 2, 1.5);
  TANKS.galaxy = {
    n: '별바다', st: 20, W: 320, H: 220, pad: 2, grand: true, revealKind: 'galaxy', miniBg: '#0b1030', bigBg: 'space', inter: '물고기들이 은하처럼 고리를 따라 돌아요',
    spotOk(kind, x, y) { const { th } = ringUV(x, y); return kind === 'giant' ? Math.sin(th) > 0.5 : true; },
    miniBoost: true,
    CONST: [[[18, 20], [40, 12], [62, 26], [52, 44]], [[262, 18], [286, 30], [300, 14], [312, 40]], [[250, 196], [272, 184], [296, 200]]],
    // 시간표 (효과가 한꺼번에 터지지 않게): 소용돌이 30초마다 20~23초, 금빛 오로라 파도 30초마다 6~10초, 별자리는 각자 12초 주기
    swirlOn(S) { return !S.reduce && (S.t % 30) >= 20 && (S.t % 30) < 23; },
    preStep(S, dt) {
      if (!S._spread) { S._spread = true; S.fish.filter((f) => f.kind === 'giant').forEach((f, i, G) => { const want = Math.PI / 2 + (G.length > 1 ? (i / (G.length - 1) - 0.5) * 1.7 : 0); let best = null, bv = 1e9; for (let k = 0; k < f.spots.length; k += 2) { const p = f.spots[k], a = ringUV(p[0], p[1]).th, dd = Math.abs(a - want); if (dd < bv) { bv = dd; best = p; } } if (best) { f.x = f.tx = best[0]; f.y = f.ty = best[1]; } f._placed = true; }); const small = S.fish.filter((f) => f.kind !== 'giant'); small.forEach((f, i) => { const want = i / small.length * 2 * Math.PI; let best = null, bv = 1e9; for (let k = 0; k < f.spots.length; k += 3) { const p = f.spots[k], a = ringUV(p[0], p[1]).th, dd = Math.abs(((a - want) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (dd < bv && !S.fish.some((o) => o !== f && o._placed && ovl({ x: p[0], y: p[1], L: f.L, H: f.H }, o) > 0.1)) { bv = dd; best = p; } } if (best) { f.x = f.tx = best[0]; f.y = f.ty = best[1]; } f._placed = true; }); }
      const sw = this.swirlOn(S); S.speedMul = sw ? 2.6 : 1; if (sw) S.fish.forEach((f) => { if (f.kind !== 'giant' && f.reT > 0.35) f.reT = 0.35; });
    },
    fishFx(w, t, S, after) {
      if (!after) {   // 헤엄친 자리의 짧은 빛 꼬리 (초대형은 길게)
        S.fish.forEach((f) => { if (f.rest) return; const sp = Math.min(1, Math.abs(f.v) / f.sp.v) * (S.speedMul > 1 ? 1.6 : 1); if (sp < 0.15) return; const len = (f.kind === 'giant' ? 34 : f.kind === 'large' ? 14 : 8) * sp; const tx = f.x - f.dir * f.L / 2;
          for (let i = 0; i < len; i++) { w.fillStyle = 'rgba(200,235,255,' + (0.5 * (1 - i / len)) + ')'; w.fillRect(Math.round(tx - f.dir * i), Math.round(f.y + Math.sin(t * 3 + i * 0.4) * 0.6), 1, f.kind === 'giant' ? 2 : 1); } });
        return;
      }
      S.fish.forEach((f, k) => { const n = f.kind === 'giant' ? 4 : 1; for (let j = 0; j < n; j++) { const ph = t * 1.6 + k * 2.3 + j * 1.7, on = S.reduce ? 0.6 : Math.max(0, Math.sin(ph)); if (on < 0.4) continue; const u = ((k * 7 + j * 11) % 10 / 10 - 0.5) * f.L * 0.6, v = ((k * 3 + j * 5) % 5 / 5 - 0.5) * f.H * 0.5; w.fillStyle = 'rgba(255,255,255,' + on + ')'; w.fillRect(Math.round(f.x + u), Math.round(f.y + v), 1, 1); } });   // 몸의 작은 별빛 점
    },
    orbitPick(f, S) { if (f.kind === 'giant') { const G = S.fish.filter((o) => o.kind === 'giant'); if (G.length > 1) { const i = G.indexOf(f), base = Math.PI / 2 + Math.sin(S.t * 0.05) * 0.35, want2 = base + (i / (G.length - 1) - 0.5) * 1.7; let best = null, bv = 1e9; for (let k = 0; k < 40; k++) { const p = f.spots[(Math.random() * f.spots.length) | 0]; if (!p) break; const dd = Math.abs(ringUV(p[0], p[1]).th - want2); if (dd < bv) { bv = dd; best = p; } } return best; } } const { th } = ringUV(f.x, f.y), want = th + (f.kind === 'giant' ? 0.35 : 0.6); let best = null, bv = 1e9; for (let k = 0; k < 40; k++) { const p = f.spots[(Math.random() * f.spots.length) | 0]; if (!p) break; const a = ringUV(p[0], p[1]).th; let dd = Math.abs(((a - want) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (S.fish.some((o) => o !== f && ovl({ x: p[0], y: p[1], L: f.L, H: f.H }, o.rest ? o : { x: o.tx, y: o.ty, L: o.L, H: o.H }) > 0.2)) dd += 2; if (dd < bv) { bv = dd; best = p; } } return best; },
    build(grade) {
      const W = this.W, H = this.H, [back, b] = canvas(W, H), [front, f] = canvas(W, H);
      const wm = new M(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const { th, d } = ringUV(x + 0.5, y + 0.5); if (Math.abs(d) <= ringHW(th)) wm.set(x, y, 1); }
      // 물: 매끈한 띠가 아니라 흐르는 물 — 결 · 깊이 · 투명한 가장자리 · 거품
      const T = ['#123a7a', '#1d5aa8', '#2b7cc0', '#3a9bd8', '#5fbde8', '#8fdcff', '#d8f4ff'];
      wm.each((x, y) => { const { th, d } = ringUV(x + 0.5, y + 0.5), hw = ringHW(th), fr = (1 + Math.sin(th)) / 2, e = d / hw;   // e: -1(안쪽) ~ 1(바깥쪽)
        const flow = Math.sin(th * 7 + e * 1.4) * 0.55 + Math.sin(th * 3 - e * 0.8 + 1.3) * 0.35;   // 크고 단순한 물결
        let lv = 2.6 + fr * 0.4 - Math.abs(e) * 1.2 + flow * 0.9 + (e < -0.4 ? 0.8 : 0);                                         // 안쪽은 가운데 별빛을 받아 밝게
        if (Math.abs(e) > 0.82) lv = 5 + (dith(x, y) ? 1 : 0);                                                                    // 가장자리 밝은 테
        if (Math.abs(e) > 0.92 && (x * 7 + y * 13) % 5 < 2) return;                                                                // 가장자리는 흩어짐 (투명)
        const col = T[Math.max(0, Math.min(6, Math.round(lv)))];
        b.globalAlpha = fr > 0.35 ? (Math.abs(e) > 0.82 ? 0.85 : 0.96) : 0.62 + fr * 0.4; px(b, x, y, col);
        if (fr > 0.5 && Math.abs(e) < 0.7 && (x * 31 + y * 17) % 97 === 0) px(b, x, y, '#ffffff');                                 // 거품 · 반짝 알갱이
        b.globalAlpha = 1; });
      // 가운데 빛나는 별 (뒤판에 고정)
      const gl = b.createRadialGradient(RING.cx, RING.cy, 0, RING.cx, RING.cy, 62); gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(0.06, grade === 2 ? 'rgba(255,236,170,.95)' : 'rgba(235,245,255,.9)'); gl.addColorStop(0.22, grade === 2 ? 'rgba(255,200,90,.38)' : 'rgba(170,205,255,.3)'); gl.addColorStop(1, 'rgba(120,160,255,0)');
      b.fillStyle = gl; b.beginPath(); b.arc(RING.cx, RING.cy, 62, 0, Math.PI * 2); b.fill();
      // 떠 있는 돌섬 (내 캐릭터 자리)
      const rock = new M(W, H).ell(36, 200, 17, 6).cut((x, y) => y < 198).or(new M(W, H).poly([[22, 201], [50, 201], [40, 214], [32, 216]]));
      rock.each((x, y) => px(f, x, y, y < 200 ? '#5fae5a' : y < 203 ? '#7a6a5a' : (x + y) % 3 ? '#5a4c40' : '#3f352c'));
      return { back, front, wm, sm: emptyM(W, H), glass: wm.copy(), sandY: H };
    },
    anim(c, t, grade, S) {
      // 고리 안쪽에서 일렁이는 빛
      if (!S.reduce) for (let k = 0; k < 7; k++) { const th = t * 0.12 + k * 0.9; for (let j = -6; j <= 6; j++) { const [x, y] = ringXY(th + j * 0.012, Math.sin(t + k + j * 0.3) * ringHW(th) * 0.4); c.fillStyle = 'rgba(220,245,255,' + (0.18 - Math.abs(j) * 0.02) + ')'; c.fillRect(Math.round(x), Math.round(y), 2, 1); } }
      deepBack(c, S, t);
      const rg = c.createRadialGradient(RING.cx, RING.cy, 40, RING.cx, RING.cy, 150); rg.addColorStop(0, grade === 2 ? 'rgba(255,220,140,.45)' : 'rgba(230,242,255,.4)'); rg.addColorStop(1, 'rgba(230,242,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, this.W, this.H);   // 별빛이 고리 물에 비침
    },
    over(c, t, grade, S) {
      // 천천히 도는 별빛 줄기 (모든 등급)
      c.save(); c.globalCompositeOperation = 'lighter'; const rr = S.reduce ? 0 : t * 0.04; for (let k = 0; k < 6; k++) { const a = rr + k * Math.PI / 3, len = 46 + 10 * Math.sin(k * 2.1); const g = c.createLinearGradient(RING.cx, RING.cy, RING.cx + len * Math.cos(a), RING.cy + len * 0.6 * Math.sin(a)); g.addColorStop(0, 'rgba(230,242,255,.4)'); g.addColorStop(1, 'rgba(230,242,255,0)'); c.strokeStyle = g; c.lineWidth = 1; c.beginPath(); c.moveTo(RING.cx, RING.cy); c.lineTo(RING.cx + len * Math.cos(a), RING.cy + len * 0.6 * Math.sin(a)); c.stroke(); } c.restore();
      // 가장자리에서 흩어지는 물방울과 별, 천천히 떠다님
      for (let k = 0; k < 46; k++) { const th = k * 0.137 * 2 * Math.PI + (S.reduce ? 0 : t * 0.02), side = k % 2 ? 1 : -1, hw = ringHW(th), dd = side * (hw + 2 + (k * 7 % 9) + (S.reduce ? 0 : Math.sin(t * 0.3 + k) * 2)); const [x, y] = ringXY(th, dd);
        if (k % 3) { c.fillStyle = 'rgba(170,225,255,.8)'; c.fillRect(Math.round(x), Math.round(y), 2, 2); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
        else { const tw = S.reduce ? 1 : 0.5 + 0.5 * Math.sin(t * 2 + k); c.fillStyle = 'rgba(255,255,255,' + tw + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
      // 초대형이 지나가면 별빛이 가려짐: 몸 아래로 그림자
      giants(S).forEach((F) => { c.save(); c.globalAlpha = 0.22; c.fillStyle = '#060a1e'; c.beginPath(); c.ellipse(F.x, F.y + F.H * 0.9, F.L * 0.55, F.H * 0.45, 0, 0, Math.PI * 2); c.fill(); c.restore(); });
      if (grade === 2) {   // 금테(끝): 가운데 별에서 천천히 도는 금빛 햇살 + 고리 바깥 테두리 금선
        c.save(); c.globalCompositeOperation = 'lighter'; const r0 = S.reduce ? 0 : t * 0.05; for (let k = 0; k < 10; k++) { const a = r0 + k * Math.PI / 5, len = 70 + 20 * Math.sin(k * 1.7); const g = c.createLinearGradient(RING.cx, RING.cy, RING.cx + len * Math.cos(a), RING.cy + len * 0.55 * Math.sin(a)); g.addColorStop(0, 'rgba(255,214,120,.35)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(RING.cx, RING.cy); c.lineTo(RING.cx + len * Math.cos(a), RING.cy + len * 0.55 * Math.sin(a)); c.stroke(); } c.restore();
        for (let k = 0; k < 360; k++) { const th = k / 360 * 2 * Math.PI, [x, y] = ringXY(th, ringHW(th) + 0.5); if (k % 2 === 0) { c.fillStyle = (k + Math.floor(t * 20)) % 40 < 3 && !S.reduce ? '#fff3c0' : 'rgba(240,190,80,.75)'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
      }
      // 가운데 별 반짝임
      const pul = S.reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 0.9); c.fillStyle = 'rgba(255,255,255,' + pul + ')'; c.fillRect(RING.cx - 1, RING.cy - 4, 3, 9); c.fillRect(RING.cx - 4, RING.cy - 1, 9, 3); c.fillRect(RING.cx - 2, RING.cy - 2, 5, 5);
      if (grade >= 1) for (let k = 0; k < (grade === 2 ? 70 : 40); k++) { const th = k / (grade === 2 ? 70 : 40) * 2 * Math.PI + (S.reduce ? 0 : t * 0.05), [x, y] = ringXY(th, -ringHW(th) - 1), tw = S.reduce ? 0.8 : 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + k * 1.7)); c.fillStyle = grade === 2 ? 'rgba(255,220,130,' + tw + ')' : 'rgba(230,240,255,' + tw + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
      if (grade === 2) for (let k = 0; k < 3; k++) { const a = (S.reduce ? 0 : t * 0.08) + k * 2.094, x = RING.cx + 150 * Math.cos(a), y = RING.cy + 62 * Math.sin(a) - 30 * Math.cos(a) * 0.2; const g = c.createRadialGradient(x, y, 0, x, y, 7); g.addColorStop(0, 'rgba(255,230,150,1)'); g.addColorStop(0.4, 'rgba(240,180,60,.9)'); g.addColorStop(1, 'rgba(240,180,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff3c0'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
      if (grade === 1) { for (let k = 0; k < 14; k++) { const a = (S.reduce ? 0 : t * 0.12) - k * 0.05, x = RING.cx + 152 * Math.cos(a), y = RING.cy + 60 * Math.sin(a); c.fillStyle = k ? 'rgba(220,232,245,' + (0.5 * (1 - k / 14)) + ')' : '#ffffff'; c.fillRect(Math.round(x) - (k ? 0 : 1), Math.round(y) - (k ? 0 : 1), k ? 1 : 3, k ? 1 : 3); } }
      if (grade === 2) {
        this.CONST.forEach((pts, i) => { const a = S.reduce ? 0.6 : Math.max(0, Math.sin(((t + i * 4) % 12) / 12 * Math.PI)); if (a < 0.05) return; c.save(); c.globalAlpha = a; c.strokeStyle = 'rgba(255,214,120,.6)'; c.lineWidth = 1; c.beginPath(); pts.forEach(([x, y], j) => (j ? c.lineTo(x + 0.5, y + 0.5) : c.moveTo(x + 0.5, y + 0.5))); c.stroke(); pts.forEach(([x, y]) => { c.fillStyle = '#fff3c0'; c.fillRect(x, y, 1, 1); c.fillStyle = 'rgba(255,214,120,.8)'; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); }); c.restore(); });
        const at = t % 30; if (!S.reduce && at >= 6 && at < 10) { const head = ((at - 6) / 4) * 2 * Math.PI + Math.PI / 2; for (let k = 0; k < 120; k++) { const th = head - k * 0.012, fade = 1 - k / 120; for (let d = 0; d < 6; d++) { const [x, y] = ringXY(th, ringHW(th) - 1 + d); c.fillStyle = 'rgba(255,' + (200 + d * 8) + ',120,' + (0.55 * fade * (1 - d / 6)) + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } } }   // 금빛 오로라 파도
      }
      drawChar(c, S.meAnimal || 'cat', 30, 199, false);
    }
  };

  const grass = (x, y) => ((x * 7 + y * 3) % 5 === 0 ? '#8cd05a' : y % 2 ? '#5fae4a' : '#6fbf52');
  const rockCol = (x, y, m) => (!m.has(x, y - 1) ? '#9a8a76' : (x * 5 + y * 3) % 11 === 0 ? '#4a3c30' : (x + y) % 3 ? '#6e5c4a' : '#7d6a56');
  // 17. 유리 고래 320×200: 고래 모양 유리 안이 수조. 꼬리는 위로, 몸 전체가 천천히 오르내림
  TANKS.glasswhale = {
    n: '유리 고래', st: 17, W: 320, H: 200, pad: 2, grand: true, miniBg: '#3a8fc4', bigBg: 'surface', bob: 2, inter: '고래가 숨을 쉬면 물줄기가 솟아요',
    build(grade) {
      const W = this.W, H = this.H;
      const body = new M(W, H).ell(176, 112, 118, 50).or(new M(W, H).ell(268, 108, 34, 40)).cut((x, y) => x < 70);
      const stalk = new M(W, H).poly([[72, 92], [72, 132], [40, 104], [30, 84]]);
      const flukes = new M(W, H).poly([[34, 86], [6, 54], [18, 50], [40, 76]]).or(new M(W, H).poly([[34, 86], [50, 48], [60, 54], [44, 82]]));
      const fin = new M(W, H).poly([[196, 146], [170, 184], [160, 182], [178, 144]]);
      const glass = body.copy().or(stalk);
      const wm = inset(body, 3).or(inset(stalk, 3).cut((x, y) => x < 58));
      const silver = new M(W, H); for (const bx of [112, 232]) for (let y = 0; y < H; y++) for (let x = bx; x < bx + 3; x++) if (body.has(x, y)) silver.set(x, y, 1);
      const crown = new M(W, H).poly([[258, 70], [262, 60], [266, 66], [270, 58], [274, 66], [278, 60], [282, 70]]);
      return finish(this, grade, { glass, wm, sandY: 156, seed: 17, metal: grade >= 1 ? [silver] : [], orn: { 1: fin.copy(), 2: fin.copy().or(crown) }, plateAt: null,
        plain: [[flukes, (x, y) => (flukes.edge(x, y) ? C.glE : (x + y) % 9 === 0 ? C.glS : C.gl)]].concat(grade === 0 ? [[fin, (x, y) => (fin.edge(x, y) ? C.glE : C.gl)]] : []),
        hi: [[200, 68], [212, 66], [224, 66], [262, 80], [266, 84], [276, 90]],
        after: (f, g) => { for (let k = 0; k < 18; k++) px(f, 286 - k * 0.9, 126 + Math.round(Math.sin(k / 5) * 2), C.glE); px(f, 276, 98, '#1d2a3a'); px(f, 277, 98, '#1d2a3a'); px(f, 276, 97, '#ffffff');   // 입선 · 눈
          for (let x = 160; x < 290; x += 6) for (let y = 132; y < 160; y += 5) if (body.has(x, y) && !body.has(x, y + 6)) px(f, x, y, 'rgba(255,255,255,.35)'); }   // 배 주름 반사
      });
    },
    anim(c, t, grade, S) { deepBack(c, S, t); [96, 120, 150, 190, 230, 262].forEach((x, i) => kelp(c, x, 157, 6 + (i % 3) * 3, t * 0.6, i, S.sway)); stone(c, 176, 157, grade); bigRays(c, S, t); },
    over(c, t, grade, S) {
      // 위에서 쏟아지는 햇빛 줄기
      c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x0 = 40 + k * 78 + (S.reduce ? 0 : Math.sin(t * 0.15 + k) * 8); const g = c.createLinearGradient(x0, 0, x0 + 30, 200); g.addColorStop(0, 'rgba(255,250,210,.22)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 16, 0); c.lineTo(x0 + 56, 200); c.lineTo(x0 + 22, 200); c.closePath(); c.fill(); } c.restore();
      if (grade === 2) { c.save(); c.globalAlpha = 0.85; for (let k = 0; k < 220; k++) { const u = k / 220, x = 74 + u * 226, y = 112 + Math.sin(u * Math.PI * 3 - (S.reduce ? 0 : t * 0.6)) * 10 - Math.sin(u * Math.PI) * 6, on = (k + Math.floor(t * 14)) % 30 < 4 && !S.reduce; if ((x - 176) ** 2 / 118 ** 2 + (y - 112) ** 2 / 50 ** 2 < 0.8) { c.fillStyle = on ? '#fff3c0' : 'rgba(240,190,80,.7)'; c.fillRect(Math.round(x), Math.round(y), 1, 1); } } c.restore(); }   // 몸을 따라 흐르는 금 무늬
      // 숨구멍 물줄기 (9초마다)
      const st = t % 9; if (!S.reduce && st < 2.2) { for (let k = 0; k < 24; k++) { const p = (st / 2.2 + k / 24) % 1, a = -Math.PI / 2 + ((k % 6) - 2.5) * 0.12; const x = 214 + Math.cos(a) * p * 30, y = 60 + Math.sin(a) * p * 34 + p * p * 22; c.fillStyle = 'rgba(220,245,255,' + (1 - p) * 0.9 + ')'; c.fillRect(Math.round(x), Math.round(y), 1 + (k % 2), 1); } }
      drawChar(c, S.meAnimal || 'cat', 132, 64, false);   // 고래 등 위에 앉아 있음
    }
  };
  // 18. 하늘섬 호수 320×220: 떠 있는 섬 가운데 깊은 호수, 바위 뿌리, 구름 속으로 흩어지는 폭포, 양옆 작은 섬과 다리
  TANKS.skyisland = {
    n: '하늘섬 호수', st: 18, W: 320, H: 220, pad: 2, grand: true, miniBg: '#f2a37a', bigBg: 'sunset', inter: '섬 호수에서 넘친 물이 구름 속으로 떨어져요',
    build(grade) {
      const W = this.W, H = this.H;
      const lake = new M(W, H).ell(160, 116, 80, 62).cut((x, y) => y < 104);
      const isl = new M(W, H).ell(160, 104, 108, 14).or(new M(W, H).poly([[54, 106], [266, 106], [244, 156], [210, 194], [178, 212], [146, 206], [116, 188], [82, 152]])).sub(lake.copy().cut((x, y) => y < 104));
      const top = new M(W, H).ell(160, 100, 104, 10).cut((x, y) => y > 104).sub(lake);
      const sL = new M(W, H).ell(30, 96, 22, 6).or(new M(W, H).poly([[10, 98], [50, 98], [36, 124], [26, 128]])), sR = new M(W, H).ell(292, 90, 22, 6).or(new M(W, H).poly([[272, 92], [312, 92], [300, 116], [290, 122]]));
      const glass = lake.copy();
      const wm = inset(lake, 3);
      const temple = new M(W, H).rect(212, 80, 236, 96).or(new M(W, H).poly([[208, 80], [224, 68], [240, 80]]));
      const lant = new M(W, H).rect(92, 88, 94, 96).rect(226, 88, 228, 96);
      const islAll = isl.copy().or(sL).or(sR);
      return finish(this, grade, { glass, wm, sandY: 160, seed: 18, metal: [], orn: { 1: lant, 2: lant.copy().or(temple) }, plateAt: null,
        plain: [[islAll, (x, y) => (top.has(x, y) || (!islAll.has(x, y - 1)) || (!islAll.has(x, y - 2)) ? grass(x, y) : rockCol(x, y, islAll))]],
        hi: [[100, 112], [102, 118], [104, 124]],
        after: (f, g) => {
          const tree = (x, y, h, r) => { for (let j = 0; j < h; j++) { px(f, x, y - j, '#6e4524'); px(f, x + 1, y - j, '#8a5a32'); } for (let yy = -r; yy <= r; yy++) for (let xx = -r - 2; xx <= r + 2; xx++) if ((xx * xx) / ((r + 2) * (r + 2)) + (yy * yy) / (r * r) <= 1 + Math.sin(xx * 1.3 + yy) * 0.15) px(f, x + xx, y - h - r + yy, yy < -r / 3 ? '#7fcf5a' : (xx + yy) % 3 ? '#4f9a40' : '#3f8a36'); };
          tree(74, 100, 10, 7); tree(250, 100, 14, 9); tree(36, 92, 6, 5); tree(296, 86, 7, 5); tree(268, 98, 8, 5);
          // 섬끼리 잇는 다리
          for (let x = 50; x < 70; x++) { const y = 96 + Math.round(Math.sin((x - 50) / 20 * Math.PI) * 3); px(f, x, y, '#8a5a32'); if (x % 3 === 0) px(f, x, y - 3, '#6e4524'); } for (let x = 250; x < 274; x++) { const y = 98 + Math.round(Math.sin((x - 250) / 24 * Math.PI) * 3) - Math.round((x - 250) / 4); px(f, x, y, '#8a5a32'); if (x % 3 === 0) px(f, x, y - 3, '#6e4524'); }
          if (g === 2) { const t2 = temple; t2.each((x, y) => px(f, x, y, y < 80 ? (x < 224 ? C.g[1] : C.g[2]) : (x - 212) % 6 < 2 ? C.g[0] : C.g[2])); for (let y = 84; y < 96; y++) px(f, 224, y, '#3a2416'); }
        }
      });
    },
    anim(c, t, grade, S) { deepBack(c, S, t); [104, 124, 150, 176, 196, 214].forEach((x, i) => kelp(c, x, 161, 6 + (i % 3) * 3, t * 0.6, i, S.sway)); stone(c, 160, 161, grade); bigRays(c, S, t); },
    over(c, t, grade, S) {
      // 폭포: 호수에서 넘쳐 섬 가장자리로 떨어지다 구름 속으로 흩어짐
      const wf = grade === 1 ? ['#f4f8fc', '#c9d6e2'] : ['#e8f7ff', '#9fd6f2'];
      for (let y = 104; y < 214; y++) { const spread = Math.max(0, (y - 150) / 60), w = 5 + spread * 8; for (let k = 0; k < w; k++) { const ph = (y * 0.9 - (S.reduce ? 0 : t * 30) + k * 3) % 8; const a = Math.max(0, 1 - spread * 0.9) * (ph < 4 ? 0.95 : 0.6); if (a <= 0.05) continue; c.fillStyle = (ph < 2 ? wf[0] : wf[1]).replace(')', '') ; c.globalAlpha = a; c.fillRect(260 + Math.round(k - w / 2 + Math.sin(y * 0.2 + k) * spread * 2), y, 1, 1); } } c.globalAlpha = 1;
      // 구름 바다 (앞쪽 아래)
      for (let k = 0; k < 9; k++) { const x = ((k * 47 + (S.reduce ? 0 : t * 2)) % 380) - 30, y = 200 + (k % 3) * 6; const g = c.createRadialGradient(x, y, 2, x, y, 22); g.addColorStop(0, 'rgba(255,240,235,.85)'); g.addColorStop(1, 'rgba(255,220,210,0)'); c.fillStyle = g; c.fillRect(x - 22, y - 22, 44, 44); }
      if (grade === 2) { c.save(); c.globalAlpha = 0.45; ['#ff6b6b', '#ffb36b', '#ffe56b', '#7be07b', '#6bb8ff', '#a07bff'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(260, 214, 22 + i * 2, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }); c.restore();   // 폭포 물보라의 무지개
        c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,170,90,.45)'; c.fillRect(0, 0, this.W, this.H); c.restore(); }   // 금빛 노을빛
      if (grade >= 1) [[93, 86], [227, 86]].forEach(([x, y]) => { const g = c.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, grade === 2 ? 'rgba(255,220,140,.9)' : 'rgba(235,242,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 6, 12, 12); });
      // 새 떼 (12초마다 지나감)
      const bt = t % 12; if (!S.reduce && bt < 6) for (let k = 0; k < 7; k++) { const x = -20 + bt / 6 * 360 - (k % 3) * 8 - k * 3, y = 34 + (k % 2) * 5 + k * 2 + Math.sin(bt * 3 + k) * 1.5, w = Math.sin(t * 8 + k) > 0; c.fillStyle = '#3a2a3a'; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) - 2, Math.round(y) - (w ? 1 : 0), 2, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - (w ? 1 : 0), 2, 1); }
      drawChar(c, S.meAnimal || 'cat', 104, 104, false);   // 호숫가에 앉아 있음
    }
  };
  // 19. 아쿠아리움 궁전 320×220: 가운데 유리 돔 + 양쪽 탑 + 유리 다리, 창문마다 불빛, 아래는 구름
  TANKS.palace = {
    n: '아쿠아리움 궁전', st: 19, W: 320, H: 220, pad: 2, grand: true, miniBg: '#1a2350', bigBg: 'night', inter: '작은 물고기가 유리 다리로 탑까지 오가요',
    build(grade) {
      const W = this.W, H = this.H;
      const dome = new M(W, H).rect(116, 92, 204, 166).or(new M(W, H).ell(160, 94, 44, 52).cut((x, y) => y > 94));
      const tw = (cx) => new M(W, H).poly([[cx - 18, 166], [cx + 18, 166], [cx + 14, 64], [cx - 14, 64]]);
      const tL = tw(50), tR = tw(270);
      const br = new M(W, H).rect(62, 100, 118, 108).or(new M(W, H).rect(202, 100, 258, 108));
      const glass = dome.copy().or(tL).or(tR).or(br);
      const wm = inset(glass, 3).or(new M(W, H).rect(60, 102, 120, 106)).or(new M(W, H).rect(200, 102, 260, 106)).and(glass);
      const roof = (cx) => new M(W, H).poly([[cx - 18, 64], [cx, 26], [cx + 18, 64]]);
      const base = new M(W, H).rect(10, 166, 310, 202);
      const door = new M(W, H).rect(148, 178, 172, 202).or(new M(W, H).ell(160, 178, 12, 8));
      const baseW = base.copy().sub(door);
      const rims = new M(W, H).rect(112, 164, 208, 166).rect(30, 164, 70, 166).rect(250, 164, 290, 166).rect(32, 62, 68, 64).rect(252, 62, 288, 64);
      const cup = new M(W, H).ell(160, 42, 10, 8).cut((x, y) => y > 42).or(new M(W, H).rect(159, 26, 161, 36));
      const statues = new M(W, H).rect(98, 150, 104, 166).rect(216, 150, 222, 166);
      return finish(this, grade, { glass, wm, sandY: 156, seed: 19, metal: [rims], orn: { 1: new M(W, H).rect(48, 18, 52, 26).rect(268, 18, 272, 26), 2: cup.copy().or(statues) }, plateAt: [150, 206],
        plain: [[roof(50), (x, y) => roofCol(grade, x, y)], [roof(270), (x, y) => roofCol(grade, x, y)], [baseW, (x, y) => (y === 166 ? C.st[0] : (x + Math.floor(y / 4) * 5) % 12 === 0 || y % 4 === 0 ? C.st[2] : C.st[1])], [door, '#1d1630']],
        hi: [[124, 100], [124, 104], [126, 110], [38, 74], [38, 78]],
        after: (f, g) => {
          for (let x = 20; x < 300; x += 14) { if (x > 140 && x < 180) continue; for (const y of [174, 188]) for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) px(f, x + i, y + j, j === 0 ? '#ffd889' : (i + j) % 3 ? '#f6c25a' : '#ffe39a'); }   // 창문마다 불빛
          const fr = metalCol(g); for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; px(f, Math.round(160 - 22 * Math.cos(a)), Math.round(94 - 52 * Math.sin(a)), fr); }
          if (g === 2) { for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; px(f, Math.round(160 - 44 * Math.cos(a)), Math.round(94 - 52 * Math.sin(a)), k % 2 ? C.g[1] : C.g[0]); px(f, Math.round(160 - 43 * Math.cos(a)), Math.round(94 - 51 * Math.sin(a)), C.g[2]); } }   // 금 돔
        }
      });
    },
    anim(c, t, grade, S) { deepBack(c, S, t); [124, 140, 180, 196, 40, 60, 260, 280].forEach((x, i) => kelp(c, x, 157, 6 + (i % 3) * 3, t * 0.6, i, S.sway)); stone(c, 160, 157, grade); bigRays(c, S, t); },
    over(c, t, grade, S) {
      // 아래 구름
      for (let k = 0; k < 10; k++) { const x = ((k * 41 + (S.reduce ? 0 : t * 1.5)) % 380) - 30, y = 208 + (k % 3) * 5; const g = c.createRadialGradient(x, y, 2, x, y, 20); g.addColorStop(0, 'rgba(200,205,235,.8)'); g.addColorStop(1, 'rgba(160,170,220,0)'); c.fillStyle = g; c.fillRect(x - 20, y - 20, 40, 40); }
      if (grade >= 1) { flag(c, 50, 14, t, grade === 2 ? '#d93a4e' : '#5a7ab8', S.reduce); flag(c, 270, 14, t, grade === 2 ? '#3b6fd9' : '#5a7ab8', S.reduce); }
      // 입구를 드나드는 내 캐릭터 + 구경꾼
      const walk = S.reduce ? 0.5 : (t % 16) / 16, inDoor = walk < 0.5 ? walk * 2 : 2 - walk * 2;
      drawChar(c, 'penguin', 112, 202, false); drawChar(c, 'hamster', 196, 202, true); drawChar(c, 'otter', 240, 202, true);
      c.save(); c.globalAlpha = inDoor > 0.85 ? 1 - (inDoor - 0.85) / 0.15 : 1; drawChar(c, S.meAnimal || 'cat', Math.round(130 + inDoor * 22), 202, walk > 0.5); c.restore();
      // 축제 불꽃 (금테, 14초마다)
      if (grade === 2 && !S.reduce) { const ft = t % 14; [[3, 90, 40, '#ffd24a'], [3.6, 230, 34, '#ff7ab8'], [4.3, 160, 20, '#7ad8ff']].forEach(([t0, x, y, col]) => { const p = ft - t0; if (p < 0 || p > 1.6) return; for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * Math.PI, r = p * 16, yy = y + Math.sin(a) * r + p * p * 6; c.fillStyle = col; c.globalAlpha = Math.max(0, 1 - p / 1.6); c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(yy), 1, 1); } c.globalAlpha = 1; }); }
    }
  };
  const ORDER = ['cup', 'bottle', 'bowl', 'teapot', 'bulb', 'living', 'hexa', 'stairs', 'fire', 'piano', 'twin', 'spiral', 'tunnel', 'ferris', 'greenhouse', 'sub', 'glasswhale', 'skyisland', 'palace', 'galaxy'];   // 단계 → 어항 (만든 것만)

  // ---------- 움직이는 것들 ----------
  function kelp(c, x, y, h, t, ph, sway) {
    for (let i = 0; i < h; i++) { const k = i / h; const off = Math.round(Math.sin(t * 1.6 + ph + i * 0.45) * k * 1.6 + (sway || 0) * k * k * 3); px(c, x + off, y - i, i % 3 === 0 ? C.kp[0] : C.kp[1]); if (i % 3 === 1) px(c, x + off + (i % 2 ? 1 : -1), y - i, C.kp[2]); }
  }
  function rays(c, wm, t) {
    c.save(); c.globalAlpha = 0.16; c.fillStyle = '#ffffff';
    for (let k = 0; k < 3; k++) { const x0 = ((t * 3 + k * 23) % 90) - 20; wm.each((x, y) => { const d = x - (x0 + y * 0.5); if (d >= 0 && d < 3) c.fillRect(x, y, 1, 1); }); }
    c.restore();
  }
  function clam(c, x, y, t, S) {
    const p = t % 6, open = p > 4.6 && p < 5.8;
    [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [0, 1], [5, 1], [1, 3], [2, 3], [3, 3], [4, 3]].forEach(([a, b]) => px(c, x + a, y + b, b === 2 ? C.g[2] : C.g[3]));
    if (open) { [[0, 0], [1, -1], [2, -1], [3, -1], [4, -1], [5, 0]].forEach(([a, b]) => px(c, x + a, y + b, C.g[1])); px(c, x + 2, y + 1, '#ffffff'); px(c, x + 3, y + 1, '#f4ecff'); }
    else[[1, 1], [2, 1], [3, 1], [4, 1]].forEach(([a, b]) => px(c, x + a, y + b, C.g[1]));
    if (!S.reduce) for (let i = 0; i < 3; i++) { const q = p - 4.8 - i * 0.25; if (q > 0 && q < 1.4) { const yy = Math.round(y - q * 16), xx = x + 2 + Math.round(Math.sin(q * 6 + i) * 1.2); if (S.wm.has(xx, yy)) px(c, xx, yy, '#fffaf0'); } }
  }
  let REDUCE = false, BOOST = false; const BUILD_CACHE = new Map();
  function glint(c, x, y, t, every) { if (REDUCE) return; const p = t % every; if (p < 0.35) star(c, x, y, p < 0.12 || p > 0.25 ? 1 : 2, '#fffdf0'); }

  // ---------- 물고기 ----------
  // 크기: 소형 6~10, 중형 14~26, 대형 32~48 (11단계부터), 초대형 56~72 (16단계부터)
  const SPEC = {
    small: { L: 8, H: 4, v: 26, acc: 60, turn: 0.12, wave: 0.5, freq: 9, re: [0.5, 1.4] },
    medium: { L: 18, H: 8, v: 13, acc: 14, turn: 0.3, wave: 0.9, freq: 5, re: [1.5, 3.5] },
    large: { L: 40, H: 15, v: 8, acc: 2.2, turn: 0.9, wave: 1.6, freq: 2.2, re: [4, 7] },
    giant: { L: 64, H: 22, v: 4.5, acc: 0.9, turn: 1.8, wave: 2.2, freq: 1.4, re: [8, 14] },   // 4막 초대형: 아주 느리게, 넓게 돌아요
    baby: { L: 9, H: 6, v: 14, acc: 30, turn: 0.2, wave: 0.5, freq: 7, re: [1, 2.5] }        // 어항보다 큰 종의 아기 모습 (따로 그린 둥근 몸, 큰 눈)
  };
  const CLASS_RANK = { small: 0, medium: 1, large: 2, giant: 3 };
  const maxClass = (stage) => (stage >= 16 ? 'giant' : stage >= 11 ? 'large' : stage >= 3 ? 'medium' : 'small');
  function profile(L, H, baby) {
    const Lb = Math.round(L * (baby ? 0.82 : 0.76)), out = [];
    for (let i = 0; i < L; i++) {
      if (i < Lb) { const s = Math.sin(Math.PI * Math.min(1, (i + 0.8) / (Lb + 0.6))); out.push(Math.max(0.6, (H / 2) * Math.pow(s, baby ? 0.4 : i < Lb * 0.4 ? 0.55 : 1.1))); }
      else { const q = (i - Lb + 1) / (L - Lb); out.push(Math.max(0.8, (H / 2) * (0.35 + 0.55 * q))); }
    }
    return { h: out, Lb };
  }
  function profileSpecies(sp) {
    if (sp === 'whale') {   // 고래: 뭉툭한 큰 머리, 길고 굵은 몸, 위아래로 갈라진 큰 꼬리
      const L = 68, Lb = 54, ht = [], hb = [];
      for (let i = 0; i < L; i++) {
        if (i < Lb) { const q = i / Lb; const h = i < 5 ? 6 + i * 1.2 : 11.5 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.78 + 0.2)), 0.45); ht.push(Math.max(3, h)); hb.push(Math.max(2.5, h * 0.9)); }
        else { const q = (i - Lb) / (L - Lb); const h = q < 0.45 ? 3 - q * 2 : 2 + (q - 0.45) * 18; ht.push(h); hb.push(h); }
      }
      return { h: ht, ht, hb, Lb, L, H: 24, fork: true, mouth: true };
    }
    if (sp === 'manta') {   // 만타가오리: 위로 크게 솟은 날개, 얇은 배, 긴 실꼬리
      const L = 60, Lb = 36, ht = [], hb = [];
      for (let i = 0; i < L; i++) {
        if (i < Lb) { const q = i / Lb; ht.push(1.5 + 12 * Math.pow(Math.sin(Math.PI * q), 0.75) * (q < 0.5 ? 0.85 + q * 0.3 : 1)); hb.push(1.2 + 3 * Math.pow(Math.sin(Math.PI * q), 0.8)); }
        else { ht.push(0.6); hb.push(0.5); }
      }
      return { h: ht, ht, hb, Lb, L, H: 20, fork: false };
    }
    if (sp === 'sturgeon') {   // 뾰족한 주둥이, 긴 몸, 위로 긴 비대칭 꼬리, 등 비늘판
      const L = 44, Lb = 34, ht = [], hb = [];
      for (let i = 0; i < L; i++) {
        if (i < Lb) { const q = i / Lb; const h = i < 6 ? 1 + i * 0.75 : 5.5 - Math.max(0, q - 0.55) * 7; ht.push(h); hb.push(h * 0.85); }
        else { const q = (i - Lb) / (L - Lb); ht.push(1.4 + q * 5.6); hb.push(1.2 + q * 1.8); }
      }
      return { h: ht, ht, hb, Lb, L, H: 12, fork: false, scute: true };
    }
    // 바리: 크고 둥근 머리, 깊은 몸, 둥근 꼬리, 큰 입
    const L = 38, Lb = 30, ht = [], hb = [];
    for (let i = 0; i < L; i++) {
      if (i < Lb) { const q = i / Lb; const h = i < 3 ? 4 + i * 1.6 : 9 * Math.pow(Math.sin(Math.PI * Math.min(1, (q * 0.85 + 0.12))), 0.55); ht.push(Math.max(2.4, h)); hb.push(Math.max(2.2, h * 0.95)); }
      else { const q = (i - Lb) / (L - Lb); const h = 3 + Math.sin(q * Math.PI * 0.9) * 5.2; ht.push(h); hb.push(h); }
    }
    return { h: ht, ht, hb, Lb, L, H: 18, fork: false, mouth: true };
  }
  function hexToHsl(h) { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = 0, hu = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hu = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hu *= 60; } return [hu, s * 100, l * 100]; }
  const hsl = (h, s, l) => 'hsl(' + Math.round(h) + ',' + Math.round(s) + '%,' + Math.round(Math.max(4, Math.min(96, l))) + '%)';
  // 종 색으로 모양 만들기: 등(어둡게)·몸·배(밝게)·무늬, 꼬리는 몸과 대비가 크게
  function lookOf(col, col2, kind, v) {
    if (v === 2) return { rainbow: true };
    const [h, s, l] = hexToHsl(col); const s2 = Math.min(85, s + 5);
    const pal = [hsl(h, s2, l - 16), hsl(h, s2, l), hsl(h, s2 * 0.6, Math.min(90, l + 26)), hsl(h, s2, l - 26)];
    const [h2, ss2, l2] = hexToHsl(col2 || col);
    const fin = kind === 'small' ? hsl(h2 + (col2 ? 0 : 35), Math.min(90, ss2 + 15), l2 > 55 ? l2 - 32 : l2 + 30) : hsl(h2, ss2 * 0.8, Math.min(88, l2 + 18));
    const o = { pal, fin, stripes: kind === 'medium' ? [5, 6, 10, 11] : null, spots: kind === 'large' };
    if (v === 1) o.gold = true;
    return o;
  }
  function Fish(kind, look, tag) {
    const sp = SPEC[kind]; this.kind = kind; this.sp = sp; this.look = look; this.L = sp.L; this.H = sp.H; this.prof = profile(sp.L, sp.H, kind === 'baby'); this.tag = tag || '';
    if (look && look.species) { const pr = profileSpecies(look.species); this.prof = pr; this.L = pr.L; this.H = pr.H; }
    this.dir = Math.random() < 0.5 ? 1 : -1; this.v = 0; this.turn = 0; this.ph = Math.random() * 6; this.trail = []; this.tick0 = 0; this.reT = 0; this.rest = false; this.restT = 0;
  }
  function fishColor(f, i, row, rows, t) {
    const tone = row / Math.max(1, rows - 1);
    if (f.look.rainbow) {   // 비늘을 따라 비스듬히 이어지는 색 (등 어둡게, 배 밝게, 채도 낮춤)
      const hue = ((t * 55 - (i + row * 1.3) * 22) % 360 + 360) % 360, l = tone < 0.3 ? 40 : tone < 0.75 ? 56 : 74;
      return hsl(hue, 62, l);
    }
    if (f.look.gold) { const sweep = ((t * 0.7) % 3) * (f.L + 10) - 5; const hot = Math.abs(i + row * 0.6 - sweep) < 1.2; return hot ? '#fffbe6' : tone < 0.3 ? C.g[3] : tone < 0.75 ? C.g[1] : C.g[0]; }
    const P = f.look.pal; let c = tone < 0.3 ? P[0] : tone < 0.75 ? P[1] : P[2];
    if (f.look.stripes && f.look.stripes.includes(i) && tone < 0.8) c = P[3];
    if (f.look.spots && (i * 5 + row * 3) % 7 === 0 && tone < 0.7 && i > 3 && i < f.prof.Lb - 2) c = P[3];
    return c;
  }
  function drawManta(F, c, t) {
    const dir = F.dir, cx = F.x, cy = F.y, fl = (REDUCE ? 0.3 : 1) * Math.sin(t * 1.1 + F.ph), s = F.turn > 0 ? Math.max(0.25, Math.abs(Math.cos(Math.PI * (1 - F.turn / F.sp.turn)))) : 1;
    const X = (u) => cx + dir * u * s;   // u: 앞(+) / 뒤(-)
    const tipY = 10 + fl * 2, tipU = -4 + fl * 1.5, P = [[X(14), cy - 2], [X(16), cy - 4], [X(13), cy - 4], [X(8), cy - 6], [X(tipU), cy - tipY], [X(-6), cy - 4], [X(-12), cy - 1], [X(-12), cy + 1], [X(-6), cy + 4], [X(tipU + 1), cy + tipY * 0.8], [X(8), cy + 5], [X(13), cy + 4], [X(16), cy + 4], [X(14), cy + 2]];
    const inside = (x, y) => { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
    const x0 = Math.floor(cx - 18), x1 = Math.ceil(cx + 18), y0 = Math.floor(cy - 18), y1 = Math.ceil(cy + 18);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!inside(x + 0.5, y + 0.5)) continue;
      const edge = !inside(x + 1.5, y + 0.5) || !inside(x - 0.5, y + 0.5) || !inside(x + 0.5, y + 1.5) || !inside(x + 0.5, y - 0.5), u = (x - cx) * dir, wingUp = y < cy;
      let col = wingUp ? (fl > 0 ? '#2a3446' : '#222a3a') : (fl > 0 ? '#1c2330' : '#262f40');                 // 펄럭일 때 날개 면이 빛을 받아 밝아졌다 어두워져요
      if (Math.abs(y - cy) < 2 && u > -10) col = '#384560';                                                    // 등줄기
      if (u > 2 && u < 9 && Math.abs(Math.abs(y - cy) - 3) < 1.2) col = '#e9eef2';                            // 어깨의 흰 무늬
      if (edge) col = wingUp ? '#5b6b88' : '#141a24';
      px(c, x, y, col); }
    for (let k = 0; k < 16; k++) px(c, Math.round(X(-12 - k)), Math.round(cy + Math.sin(t * 2 + k * 0.4) * (k / 16) * 1.5), '#2a3242');   // 긴 실꼬리
    px(c, Math.round(X(15)), Math.round(cy - 3), '#e9eef2'); px(c, Math.round(X(15)), Math.round(cy + 3), '#e9eef2');
  }
  Fish.prototype.draw = function (c, t) {
    if (this.look && this.look.species === 'manta') { drawManta(this, c, t); return; }
    const L = this.L, pr = this.prof, sp = this.sp; let s = 1;
    if (this.turn > 0) { const p = 1 - this.turn / sp.turn; s = Math.abs(Math.cos(Math.PI * p)); }
    const Ld = Math.max(2, Math.round(L * s)), cx = Math.round(this.x), cy = Math.round(this.y);
    for (let j = 0; j < Ld; j++) {
      const i = Math.min(L - 1, Math.floor(j * L / Ld));
      const k = i / L, amp = (REDUCE ? 0.5 : 1) * sp.wave * Math.pow(k, 1.6) * (0.6 + Math.min(1, Math.abs(this.v) / sp.v) * 0.7) * (this.rest ? 0.4 : 1);
      const yo = Math.round(Math.sin(this.ph - k * 3.2) * amp);
      const hh = pr.h[i], top = Math.round(cy - (pr.ht ? pr.ht[i] : hh) + yo) - (BOOST ? 1 : 0), bot = Math.round(cy + (pr.hb ? pr.hb[i] : hh) + yo) - 1 + (BOOST && hh > 1 ? 1 : 0), rows = bot - top + 1;
      const xx = this.dir > 0 ? cx + Math.round(Ld / 2) - j : cx - Math.round(Ld / 2) + j;
      const isTail = i >= pr.Lb;
      for (let y = top; y <= bot; y++) {
        if (isTail && i === L - 1 && L >= 14 && pr.fork !== false && y === Math.round(cy + yo) && rows > 3) continue;
        let col = isTail ? (this.look.rainbow || this.look.gold ? fishColor(this, i, y - top, rows, t) : this.look.fin) : fishColor(this, i, y - top, rows, t);
        if ((y === top || y === bot) && !isTail) col = shade(col);
        px(c, xx, y, col);
      }
      if (pr.scute && i > 6 && i < pr.Lb - 2 && i % 3 === 0 && s > 0.5) px(c, xx, top + 1, '#e8e2cf');
      if (pr.mouth && i <= 1 && s > 0.6) px(c, xx, Math.round(cy + yo + 1), C.ol);
      const eyeI = Math.max(1, Math.round(L * (this.kind === 'baby' ? 0.18 : 0.12)));
      if (i === eyeI && s > 0.6) { const ey = Math.round(cy - hh * 0.35 + yo); px(c, xx, ey, C.ol); if (this.kind === 'baby') { px(c, xx, ey + 1, C.ol); px(c, xx + (this.dir > 0 ? -1 : 1), ey, '#ffffff'); } }
      if (L >= 14 && i > L * 0.3 && i < L * 0.55 && s > 0.5) px(c, xx, top - 1, this.look.rainbow ? fishColor(this, i, 0, 3, t) : this.look.gold ? C.g[2] : this.look.fin);
      if (L >= 14 && i === Math.round(L * 0.35) && s > 0.5) { const fl = Math.round(Math.sin(t * 8 + this.ph)); px(c, xx + (this.dir > 0 ? 1 : -1) * fl, bot + 1, this.look.rainbow ? '#ffffff' : this.look.gold ? C.g[0] : this.look.fin); }
    }
    if (this.look.rainbow && this.turn > 0 && !REDUCE) { for (let n = 0; n < 2; n++) px(c, cx + ((n * 7 + Math.floor(t * 12)) % Ld) - Ld / 2, cy - 1 + n, '#ffffff'); }
  };
  function shade(col) { if (col[0] === 'h') { const m = col.match(/hsl\((\d+),(\d+)%,(\d+)%\)/); return hsl(+m[1], +m[2], +m[3] - 10); } const n = parseInt(col.slice(1), 16), r = (n >> 16) * 0.78, g = ((n >> 8) & 255) * 0.78, b = (n & 255) * 0.78; return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  const LOOKS = {
    small: { pal: ['#c4561f', '#e8702a', '#ffd0a0', '#7a3410'], fin: '#fff2b8' },    // 몸은 진한 주황, 꼬리는 밝은 레몬 (대비)
    medium: { pal: ['#3a7fb8', '#5aa7db', '#d8f0ff', '#20507a'], fin: '#8ccff2', stripes: [5, 6, 10, 11] },
    rainbow: { rainbow: true },
    large: { pal: ['#5a6a72', '#8a9aa2', '#e4ecee', '#3e4a50'], fin: '#7d8d95', spots: true },
    whale: { species: 'whale', pal: ['#2d4a6b', '#3f6690', '#cfe0ea', '#20354d'], fin: '#2f4f73', spots: true },
    manta: { species: 'manta', pal: ['#1f2633', '#353f52', '#e9eef2', '#141a24'], fin: '#2a3242' },
    sturgeon: { species: 'sturgeon', pal: ['#4e5660', '#7c8792', '#d9dccf', '#363c44'], fin: '#5d6670' },
    grouper: { species: 'grouper', pal: ['#7a4a2e', '#a8693e', '#e8c49a', '#5a3420'], fin: '#8a5434', spots: true }
  };

  // ---------- 어항 화면 ----------
  function validSpots(wm, sm, L, H, pad) {
    const W = wm.W, Hh = wm.H, ok = []; pad = pad || 1;
    const okp = (x, y) => wm.has(x, y) && !sm.has(x, y);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let good = true;
      for (let yy = Math.floor(y - H / 2 - pad); yy <= Math.ceil(y + H / 2 + pad) && good; yy++) for (let xx = Math.floor(x - L / 2 - pad); xx <= Math.ceil(x + L / 2 + pad); xx++) if (!okp(xx, yy)) { good = false; break; }
      if (good) ok.push([x, y]);
    }
    return ok;
  }
  const f0 = (fs) => fs.reduce((a, f) => a + f.L * f.H, 0) / Math.max(1, fs.length);
  function components(spots) {   // 서로 이어진 자리끼리 같은 번호
    const key = (p) => p[0] + ',' + p[1], idx = new Map(spots.map((p, i) => [key(p), i])), comp = new Int32Array(spots.length).fill(-1); let n = 0;
    for (let i = 0; i < spots.length; i++) { if (comp[i] >= 0) continue; const q = [i]; comp[i] = n; while (q.length) { const j = q.pop(), [x, y] = spots[j]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = idx.get((x + dx) + ',' + (y + dy)); if (k !== undefined && comp[k] < 0) { comp[k] = n; q.push(k); } } } n++; }
    return comp;
  }
  const ovl = (a, b) => { const ax0 = a.x - a.L / 2, ax1 = a.x + a.L / 2, ay0 = a.y - a.H / 2, ay1 = a.y + a.H / 2, bx0 = b.x - b.L / 2, bx1 = b.x + b.L / 2, by0 = b.y - b.H / 2, by1 = b.y + b.H / 2; const w = Math.min(ax1, bx1) - Math.max(ax0, bx0), h = Math.min(ay1, by1) - Math.max(ay0, by0); return w > 0 && h > 0 ? (w * h) / Math.min(a.L * a.H, b.L * b.H) : 0; };
  // fishList: ['small', ...] 또는 [{kind, look, tag}]
  function Scene(key, grade, fishList, opt) {
    opt = opt || {};
    this.key = key; this.def = TANKS[key]; this.grade = grade; this.t = 0; this.dt = 1 / 30; this.reduce = !!opt.reduce; REDUCE = this.reduce;
    this.sfx = opt.sfx || (() => {});
    BGPAL = opt.bgPal && opt.bgPal.length === 3 ? [opt.bgPal[0], opt.bgPal[1], opt.bgPal[1], opt.bgPal[2]] : null;
    const ck = key + '|' + grade + '|' + (BGPAL ? BGPAL.join(',') : ''); let B = BUILD_CACHE.get(ck); if (!B) { B = this.def.build(grade); BUILD_CACHE.set(ck, B); if (BUILD_CACHE.size > 12) BUILD_CACHE.delete(BUILD_CACHE.keys().next().value); } BGPAL = null; Object.assign(this, B);   // 같은 어항은 다시 그리지 않고 재사용 (16·20단계 여는 시간 단축)
    this.deco = Array.isArray(opt.deco) ? opt.deco : []; this.meAnimal = opt.meAnimal || 'cat'; this.night = opt.night != null ? opt.night : null;
    this.W = this.def.W; this.H = this.def.H; this.sway = 0; this.notes = []; this.keyWas = {}; this.bubbles = [];
    this.fish = fishList.map((k) => (typeof k === 'string' ? new Fish(k === 'rainbow' ? 'medium' : k === 'sturgeon' || k === 'grouper' ? 'large' : k === 'whale' || k === 'manta' ? 'giant' : k, LOOKS[k]) : new Fish(k.kind, k.look, k.tag)));
    // 1.26.2: 1~10단계 작은 어항에서는 중간 물고기를 조금 작게 (18×8 → 14×6) — 바글바글해 보이지 않게
    if (this.def.W <= 104) this.fish.forEach((f) => { if (f.kind === 'medium' && !(f.look && f.look.species)) { f.L = 14; f.H = 6; f.prof = profile(14, 6, false); } });
    const spotCache = {}; const placed = [];
    this.noOverlap = !!opt.noOverlap; const compCache = {};
    this.fish.forEach((f) => { const key2 = f.L + 'x' + f.H + f.kind; f.spots = spotCache[key2] || (spotCache[key2] = (() => { const all = validSpots(this.wm, this.sm, f.L, f.H, this.def.pad).filter((p) => !(this.def.bigY && f.L >= 30 && p[1] < this.def.bigY)); if (!this.def.spotOk) return all; const z = all.filter((p) => this.def.spotOk(f.kind, p[0], p[1])); return z.length ? z : all; })()); f.comp = compCache[key2] || (compCache[key2] = components(f.spots)); f.spotSet = compCache['s' + key2] || (compCache['s' + key2] = new Set(f.spots.map((p) => p[1] * 10000 + p[0]))); let best = null, bd = -1e9; for (let k = 0; k < 80; k++) { const s = f.spots[(Math.random() * f.spots.length) | 0]; if (!s) break; const ov = placed.reduce((m, p) => Math.max(m, ovl({ x: s[0], y: s[1], L: f.L, H: f.H }, p.f)), 0); const d = (placed.length ? Math.min(...placed.map((p) => Math.hypot(p.x - s[0], p.y - s[1]))) : 0) - ov * 100; if (d > bd) { bd = d; best = s; } } best = best || [this.W / 2, this.H / 2]; f.x = best[0]; f.y = best[1]; placed.push({ x: f.x, y: f.y, f }); f.tx = f.x; f.ty = f.y; });
    // 붐비면 일부는 바닥·물풀 뒤에서 쉬어요 (물고기를 빼거나 숨기지 않아요). 몇 초마다 교대.
    const room = this.wm.count() - this.sm.count(), need = this.fish.reduce((a, f) => a + f.L * f.H * 4, 0);
    this.restN = need > room ? Math.min(Math.floor(this.fish.length / 3), Math.ceil((need - room) / (f0(this.fish) * 4))) : 0;
    this.restSpots = this.makeRestSpots();
    [this.el, this.c] = canvas(this.W, this.H);
    this.rotateRest(true);
    this.fish.filter((f) => !f.rest).forEach((f) => { const others = this.fish.filter((o) => o !== f); if (others.every((o) => ovl(f, o) <= 0.2)) return; let best = null, bv = 1e9; for (let k = 0; k < 200; k++) { const p = f.spots[(Math.random() * f.spots.length) | 0]; if (!p) break; const v = others.reduce((m, o) => Math.max(m, ovl({ x: p[0], y: p[1], L: f.L, H: f.H }, o)), 0); if (v < bv) { bv = v; best = p; if (v === 0) break; } } if (best) { f.x = best[0]; f.y = best[1]; f.tx = f.x; f.ty = f.y; } });
  }
  Scene.prototype.makeRestSpots = function () {   // 모래 바로 위, 일정 간격
    const out = []; for (let x = 0; x < this.W; x++) { let y = -1; for (let yy = 0; yy < this.H; yy++) if (this.sm.has(x, yy)) { y = yy; break; } if (y > 0 && this.wm.has(x, y - 3)) out.push([x, y]); }
    return out;
  };
  Scene.prototype.rotateRest = function (init) {
    const xs = this.restSpots; if (!this.restN || !xs.length) { this.restN = 0; this.fish.forEach((f) => (f.rest = false)); return; }
    const order = this.fish.map((f, i) => i).sort(() => Math.random() - 0.5);
    // 바닥을 왼쪽부터 채우되 몸길이 + 2픽셀씩 띄워요. 자리가 모자라면 그만큼만 쉬어요
    const xmin = Math.min(...xs.map((p) => p[0])), xmax = Math.max(...xs.map((p) => p[0]));
    let x = xmin + 1, row = 0, lift = 0, rowH = 0; const rs = new Map();
    for (const i of order) {   // 바닥 한 줄이 차면 그 위에 한 줄 더 (물고기끼리 안 겹치게)
      if (rs.size >= this.restN) break; const f = this.fish[i]; let cx = x + f.L / 2;
      if (cx + f.L / 2 > xmax) { if (row >= 1) break; row++; lift += rowH + 1; rowH = 0; x = xmin + 3; cx = x + f.L / 2; if (cx + f.L / 2 > xmax) break; }
      const p = xs.reduce((a, b) => (Math.abs(b[0] - cx) < Math.abs(a[0] - cx) ? b : a)); const yy = p[1] - lift;
      if (!this.wm.has(Math.round(cx), yy - f.H - 1)) break;
      rs.set(i, [Math.round(cx), yy]); x += f.L + 2; rowH = Math.max(rowH, f.H + 1);
    }
    this.restCap = rs.size;
    this.fish.forEach((f, i) => {
      const was = f.rest; f.rest = rs.has(i);
      if (f.rest) { const p = rs.get(i); f.restX = p[0]; f.restY = p[1] - Math.ceil(f.H / 2) - 1; if (init) { f.x = f.restX; f.y = f.restY; } }
      else if (was) f.reT = 0;
    });
    this.restT = 7 + Math.random() * 6;
  };
  // 마지막 안전장치: 절반 가까이 겹친 쌍이 있으면 한 마리를 근처의 덜 겹치는 자리로 살짝 옮겨요
  Scene.prototype.resolve = function () {
    for (let it = 0; it < 1; it++) {
      let moved = false;
      for (let i = 0; i < this.fish.length; i++) for (let j = i + 1; j < this.fish.length; j++) {
        const a = this.fish[i], b = this.fish[j]; if (ovl(a, b) <= 0.3) continue;
        const m = a.rest && !b.rest ? b : b.rest && !a.rest ? a : (a.L <= b.L ? a : b);
        const others = this.fish.filter((o) => o !== m), cost = (x, y) => others.reduce((mm, o) => Math.max(mm, ovl({ x, y, L: m.L, H: m.H }, o)), 0);
        const valid = (x, y) => (m.rest ? this.wm.has(Math.round(x), Math.round(y)) && !this.sm.has(Math.round(x), Math.round(y + m.H / 2)) : m.spotSet.has(Math.round(y) * 10000 + Math.round(x)));
        let best = null, bc = cost(m.x, m.y);
        for (let r = 1; r <= 8 && bc > 0.2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; const x = Math.round(m.x) + dx, y = Math.round(m.y) + dy; if (!valid(x, y)) continue; const c = cost(x, y); if (c < bc) { bc = c; best = [x, y]; } }
        if (best && (!m.push || ovl(a, b) > 0.42)) { m.push = best; m.fast = ovl(a, b) > 0.45; moved = true; }   // 많이 겹쳤으면 재빨리 헤엄쳐 비켜요   // 순간이동하지 않고, 아래에서 헤엄치듯 비켜가요
      }
      if (!moved) break;
    }
  };
  Scene.prototype.maxOverlap = function () { let m = 0; for (let i = 0; i < this.fish.length; i++) for (let j = i + 1; j < this.fish.length; j++) m = Math.max(m, ovl(this.fish[i], this.fish[j])); return m; };
  Scene.prototype.step = function (dt) {
    this.t += dt; this.dt = dt; let sway = 0; if (this.def.preStep) this.def.preStep(this, dt); const slow = (this.reduce ? 0.55 : 1) * (this.speedMul || 1);
    if (this.restN && (this.restT -= dt) <= 0) this.rotateRest(false);
    if (this.noOverlap && (this.ovT = (this.ovT || 0) + dt) >= 1) { this.ovT = 0; if (this.maxOverlap() > 0.5 && this.restN < this.fish.length - 1 && (this.restCap === undefined || this.restCap >= this.restN)) { this.restN++; this.rotateRest(false); } }
    if (this.noOverlap) for (let i = 0; i < this.fish.length; i++) for (let j = i + 1; j < this.fish.length; j++) { const a = this.fish[i], b = this.fish[j]; if (a.rest && b.rest) continue; if (ovl(a, b) > 0.3) { const m = a.rest ? b : b.rest ? a : (a.L <= b.L ? a : b), o = m === a ? b : a; const dy = Math.sign(m.y - o.y) || (i % 2 ? 1 : -1), dx = Math.sign(m.x - o.x) || 1; for (const [ux, uy] of [[0, dy], [dx, 0], [0, -dy], [-dx, 0]]) { const nx2 = m.x + ux * 16 * dt, ny2 = m.y + uy * 16 * dt; if (m.spotSet.has(Math.round(ny2) * 10000 + Math.round(nx2)) && ovl({ x: nx2, y: ny2, L: m.L, H: m.H }, o) < ovl(m, o)) { m.x = nx2; m.y = ny2; break; } } m.reT = Math.min(m.reT, 0.2); } }
    this.fish.forEach((f) => {
      const sp = f.sp;
      if (f.rest) {   // 바닥으로 천천히 내려가 쉬기
        const rx = f.x + Math.max(-sp.v * 0.4, Math.min(sp.v * 0.4, f.restX - f.x)) * dt, ry = f.y + Math.max(-sp.v * 0.3, Math.min(sp.v * 0.3, f.restY - f.y)) * dt;
        let mNow = 0, mNew = 0; for (const o of this.fish) if (o !== f) { mNow = Math.max(mNow, ovl(f, o)); mNew = Math.max(mNew, ovl({ x: rx, y: ry, L: f.L, H: f.H }, o)); }
        if (mNew <= 0.4 || mNew < mNow) { f.x = rx; f.y = ry; }
        f.v *= 0.9; f.turn = 0; f.ph += dt * 1.5; return;
      }
      f.reT -= dt;
      if (f.reT <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 2) {
        f.reT = sp.re[0] + Math.random() * (sp.re[1] - sp.re[0]);
        const others = this.fish.filter((o) => o !== f);
        // 지금 있는 물 영역 안에서만, 다른 물고기와 멀고, 사람이 적은 높이(위·가운데·아래)를 골라요
        let here = 0, bd = 1e9; for (let k = 0; k < f.spots.length; k += 3) { const p = f.spots[k], d = Math.abs(p[0] - f.x) + Math.abs(p[1] - f.y); if (d < bd) { bd = d; here = f.comp[k]; } }
        let ymin = 1e9, ymax = -1; f.spots.forEach((p) => { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); });
        const band = (y) => Math.min(2, Math.floor((y - ymin) / Math.max(1, (ymax - ymin + 1) / 3))), occ = [0, 0, 0]; others.forEach((o) => { if (!o.rest) occ[band(o.ty)]++; });
        let pick = null, pd = -1e9; for (let k = 0; k < 14; k++) { const ki = (Math.random() * f.spots.length) | 0, cand = f.spots[ki]; if (!cand || f.comp[ki] !== here) continue; if (others.some((o) => ovl({ x: cand[0], y: cand[1], L: f.L, H: f.H }, o.rest ? o : { x: o.tx, y: o.ty, L: o.L, H: o.H }) > 0.2 || ovl({ x: cand[0], y: cand[1], L: f.L, H: f.H }, o) > 0.2)) continue; const d = others.length ? Math.min(...others.map((o) => Math.hypot(o.tx - cand[0], (o.ty - cand[1]) * 2))) : 0; const sc = d - occ[band(cand[1])] * 8; if (sc > pd) { pd = sc; pick = cand; } }
        if (f.kind === 'large' || f.kind === 'giant') { const far = f.spots.filter((p, k) => f.comp[k] === here && Math.abs(p[0] - f.x) > this.W * 0.35); if (far.length) pick = far[(Math.random() * far.length) | 0]; }
        if (pick) { f.tx = pick[0]; f.ty = pick[1]; }
        if (this.def.orbitPick) { const p2 = this.def.orbitPick(f, this); if (p2) { f.tx = p2[0]; f.ty = p2[1]; } }
      }
      const big = this.fish.find((o) => o.kind === 'giant' && o !== f) || this.fish.find((o) => o.kind === 'large' && o !== f);
      if (big && (f.kind === 'small' || f.kind === 'baby' || (big.kind === 'giant' && f.kind === 'medium')) && Math.hypot(big.x - f.x, big.y - f.y) < big.L * (big.kind === 'giant' ? 0.9 : 0.7)) { const away = f.spots.filter((p) => Math.hypot(p[0] - big.x, p[1] - big.y) > big.L); if (away.length) { const p = away[(Math.random() * away.length) | 0]; f.tx = p[0]; f.ty = p[1]; } }
      const want = Math.sign(f.tx - f.x) || f.dir;
      if (f.turn > 0) { const half = f.turn > sp.turn / 2; f.turn -= dt; if (half && f.turn <= sp.turn / 2) f.dir = -f.dir; if (f.turn < 0) f.turn = 0; }
      else if (want !== f.dir && Math.abs(f.tx - f.x) > 2) f.turn = sp.turn;
      const target = f.turn > 0 ? 0.25 * sp.v * Math.sign(f.v || f.dir) : f.dir * sp.v * slow * Math.min(1, Math.abs(f.tx - f.x) / (f.L * 0.8) + 0.25);
      f.v += Math.max(-sp.acc * dt, Math.min(sp.acc * dt, target - f.v));
      const nx = f.x + f.v * dt, ny = f.y + Math.max(-sp.v * 0.35, Math.min(sp.v * 0.35, (f.ty - f.y) * 1.2)) * slow * dt;
      const ok = (x, y) => f.spotSet.has(Math.round(y) * 10000 + Math.round(x));
      if (!ok(f.x, f.y)) {   // 쉬다 깬 자리처럼 헤엄 자리 밖이면: 가장 가까운 헤엄 자리로 바로 올라가요
        let best = null; for (let r = 1; r < 30 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) === r || Math.abs(dy) === r) { if (ok(f.x + dx, f.y + dy) && this.fish.every((o) => o === f || ovl({ x: f.x + dx, y: f.y + dy, L: f.L, H: f.H }, o) <= 0.35)) { best = [f.x + dx, f.y + dy]; break; } }
        if (best) { const d = Math.hypot(best[0] - f.x, best[1] - f.y), st2 = Math.min(d, sp.v * 0.6 * dt + 0.05), nx3 = f.x + (best[0] - f.x) / d * st2, ny3 = f.y + (best[1] - f.y) / d * st2; const worse = this.fish.some((o) => o !== f && ovl({ x: nx3, y: ny3, L: f.L, H: f.H }, o) > 0.45 && ovl({ x: nx3, y: ny3, L: f.L, H: f.H }, o) > ovl(f, o)); if (!worse) { f.x = nx3; f.y = ny3; } if (d < 0.6) { f.x = Math.round(best[0]); f.y = Math.round(best[1]); } }
        f.ph += dt * sp.freq * 0.6; return;
      }
      const lim = 0.4;
      const hit = (x, y) => { let m = 0; for (const o of this.fish) if (o !== f) m = Math.max(m, ovl({ x, y, L: f.L, H: f.H }, o)); return m; };
      const now = hit(f.x, f.y), blocked = (x, y) => { const h = hit(x, y); return h > lim && h >= now - 0.01; };
      if (ok(nx, ny) && blocked(nx, ny)) { f.v *= -0.2; f.reT = 0; }
      else if (ok(nx, ny)) { f.x = nx; f.y = ny; } else if (ok(f.x, ny)) { f.y = ny; f.v *= 0.5; f.reT = 0; } else if (ok(nx, f.y)) { f.x = nx; f.reT = 0; } else if (!ok(f.x, f.y)) { const p = f.spots[0]; if (p) { f.x += (p[0] - f.x) * 0.2; f.y += (p[1] - f.y) * 0.2; } } else { f.v *= -0.3; f.reT = 0; }
      f.ph += dt * sp.freq * (0.5 + Math.min(1.2, Math.abs(f.v) / sp.v));
      if (f.look.rainbow && !this.reduce) { f.tick0 += dt; if (f.tick0 > 0.12) { f.tick0 = 0; f.trail.push({ x: f.x - f.dir * f.L * 0.45, y: f.y, t: 0 }); } }
      f.trail.forEach((p) => p.t += dt); f.trail = f.trail.filter((p) => p.t < 1.1);
      if (f.kind === 'large') { sway += Math.max(0, 1 - Math.abs(f.y - this.sandY) / 20) * Math.sign(f.v) * Math.min(1, Math.abs(f.v) / sp.v); if (Math.random() < dt * 0.6) this.bubbles.push({ x: f.x + f.dir * f.L / 2, y: f.y - 2, t: 0 }); }
    });
    if (this.noOverlap) this.resolve();
    this.fish.forEach((f) => {
      if (!f.push) return; const dx = f.push[0] - f.x, dy = f.push[1] - f.y, d = Math.hypot(dx, dy);
      if (d < 0.3) { f.x = f.push[0]; f.y = f.push[1]; if (f.rest) { f.restX = f.x; f.restY = f.y; } f.push = null; f.fast = false; return; }
      const v = (f.fast ? 40 : f.rest ? 9 : 16) * dt, st = Math.min(d, v), nx4 = f.x + dx / d * st, ny4 = f.y + dy / d * st;
      const worse = this.fish.some((o) => o !== f && ovl({ x: nx4, y: ny4, L: f.L, H: f.H }, o) > 0.4 && ovl({ x: nx4, y: ny4, L: f.L, H: f.H }, o) > ovl(f, o));
      if (worse) { f.push = null; return; }
      f.x = nx4; f.y = ny4; f.ph += dt * f.sp.freq * 0.8;
      if (Math.abs(dx) > 0.5 && !f.rest && f.turn === 0 && Math.sign(dx) !== f.dir && d > 3) f.turn = f.sp.turn;   // 옆으로 비킬 땐 몸도 돌려요
    });
    this.sway += (sway - this.sway) * Math.min(1, dt * 2);
    this.bubbles.forEach((b) => { b.t += dt; b.y -= dt * 10; b.x += Math.sin(b.t * 6) * 0.2; }); this.bubbles = this.bubbles.filter((b) => this.wm.has(Math.round(b.x), Math.round(b.y)));
  };
  Scene.prototype.waterLayer = function () {
    if (!this.wl) { [this.wlEl, this.wl] = canvas(this.W, this.H); const [me, mc] = canvas(this.W, this.H); this.wm.each((x, y) => px(mc, x, y, '#000')); this.maskEl = me; }
    const w = this.wl, t = this.t; w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, this.W, this.H);
    this.fish.filter((f) => f.rest).forEach((f) => f.draw(w, t));            // 쉬는 물고기는 물풀 뒤
    this.def.anim(w, t, this.grade, this);
    if (this.deco.length) this.drawDeco(w);
    this.fish.filter((f) => f.kind === 'large' && !f.rest).forEach((f) => { w.save(); w.globalAlpha = 0.16; w.fillStyle = '#1d3b4a'; const ww = Math.round(f.L * 0.7); w.fillRect(Math.round(f.x - ww / 2), this.sandY + 1, ww, 2); w.fillRect(Math.round(f.x - ww / 2) + 2, this.sandY, ww - 4, 1); w.restore(); });
    this.fish.forEach((f) => { f.trail.forEach((p) => { w.save(); w.globalAlpha = 0.22 * (1 - p.t / 1.1); px(w, Math.round(p.x), Math.round(p.y + Math.sin(p.t * 9) * 1.5), 'hsl(' + Math.round((p.t * 300 + p.x * 9) % 360) + ',65%,72%)'); w.restore(); }); });
    if (this.def.fishFx) this.def.fishFx(w, t, this, false);
    BOOST = !!(this.def.miniBoost && !this._big); this.fish.filter((f) => !f.rest).forEach((f) => f.draw(w, t)); BOOST = false;
    if (this.def.fishFx) this.def.fishFx(w, t, this, true);
    this.bubbles.forEach((b) => px(w, Math.round(b.x), Math.round(b.y), '#e9fbff'));
    return w;
  };
  Scene.prototype.drawDeco = function (w) {
    if (!this.decoPos) {   // 물 영역 안 가로 위치(%) → 모래 바로 위
      let x0 = 1e9, x1 = -1; this.wm.each((x) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); });
      this.decoPos = this.deco.map((d) => { const wd = d.rows[0].length, hh = d.rows.length, x = Math.round(x0 + 1 + (x1 - x0 - wd - 2) * Math.max(0, Math.min(100, d.x)) / 100);
        let y = -1; for (let yy = 0; yy < this.H; yy++) if (this.sm.has(x + (wd >> 1), yy)) { y = yy; break; } if (y < 0) { for (let yy = this.H - 1; yy >= 0; yy--) if (this.wm.has(x + (wd >> 1), yy)) { y = yy + 1; break; } }
        return { d, x, y: y - hh + 1 }; });
    }
    this.decoPos.forEach(({ d, x, y }) => d.rows.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) { const ch = r[xx]; if (ch === '.') continue; const col = d.pal[ch]; if (col) px(w, x + xx, y + yy, col); } }));
  };
  // 검사용: 잘라내기 전에 물 밖으로 나갔을 픽셀 수 / 잘라낸 뒤 남은 수
  Scene.prototype.leakCheck = function () {
    const w = this.waterLayer(), d = w.getImageData(0, 0, this.W, this.H).data; let before = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (d[(y * this.W + x) * 4 + 3] > 0 && !this.wm.has(x, y)) before++;
    w.globalCompositeOperation = 'destination-in'; w.drawImage(this.maskEl, 0, 0); w.globalCompositeOperation = 'source-over';
    const e = w.getImageData(0, 0, this.W, this.H).data; let after = 0;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (e[(y * this.W + x) * 4 + 3] > 0 && !this.wm.has(x, y)) after++;
    return { before, after };
  };
  Scene.prototype.draw = function (ctx) {
    const c = ctx || this.c, t = this.t; REDUCE = this.reduce; c.clearRect(0, 0, this.W, this.H);
    const bob = this.def.bob && !this.reduce ? Math.round(Math.sin(t * 0.35) * this.def.bob) : 0; if (bob) { c.save(); c.translate(0, bob); }
    c.drawImage(this.back, 0, 0);
    const w = this.waterLayer(); w.globalCompositeOperation = 'destination-in'; w.drawImage(this.maskEl, 0, 0); w.globalCompositeOperation = 'source-over';
    c.drawImage(this.wlEl, 0, 0);
    c.drawImage(this.front, 0, 0); if (this.def.over) this.def.over(c, t, this.grade, this);
    if (bob) c.restore();
  };
  // ---------- 업그레이드 연출 ----------
  // 은테 1초: 테두리를 따라 은빛이 한 바퀴 / 금테 2초: 금빛이 퍼지며 명패가 반짝 / 새 단계 3초: 물 차오름 → 유리 변신 → 물고기 이동
  function Transform(from, to, kind) {
    this.a = from; this.b = to; this.t = 0; this.kind = kind || 'stage'; this.dur = this.kind === 'stage' ? 3 : this.kind === 'gold' ? 2 : 1;
    if (from.reduce) this.dur = 0.6;
    this.W = Math.max(from.W, to.W); this.H = Math.max(from.H, to.H);
    this.ax = Math.round((this.W - from.W) / 2); this.ay = this.H - from.H; this.bx = Math.round((this.W - to.W) / 2); this.by = this.H - to.H;
    this.union = new M(this.W, this.H); from.glass.each((x, y) => this.union.set(x + this.ax, y + this.ay, 1)); to.glass.each((x, y) => this.union.set(x + this.bx, y + this.by, 1));
    this.rnd = new Float32Array(this.W * this.H).map(() => Math.random());
    [this.el, this.c] = canvas(this.W, this.H); this.done = false;
    this.fishFrom = from.fish.map((f) => ({ x: f.x + this.ax, y: f.y + this.ay }));
    to.fish.forEach((f, i) => { const s = this.fishFrom[i] || { x: this.W / 2, y: this.H / 2 }; f.x0 = s.x - this.bx; f.y0 = s.y - this.by; f.x1 = f.x; f.y1 = f.y; });
  }
  Transform.prototype.skip = function () { this.t = this.dur; this.done = true; if (!this.morphed && this.onMorph) { this.morphed = true; this.onMorph(); } this.b.fish.forEach((f) => { f.x = f.x1; f.y = f.y1; }); };
  Transform.prototype.step = function (dt) {
    this.t += dt; const p = this.t / this.dur * 3;     // 0~3으로 맞춰 계산
    if (p < 2) this.a.step(dt);
    if (p >= 2) { this.b.step(dt); const q = Math.min(1, (p - 2) / 0.9), e = 1 - Math.pow(1 - q, 3); this.b.fish.forEach((f) => { if (q < 1) { f.x = f.x0 + (f.x1 - f.x0) * e; f.y = f.y0 + (f.y1 - f.y0) * e; } }); }
    if (!this.morphed && p >= (this.kind === 'stage' ? 1.5 : 1.2)) { this.morphed = true; if (this.onMorph) this.onMorph(); }
    if (this.t >= this.dur) this.done = true;
  };
  Transform.prototype.draw = function () {
    const c = this.c, p = this.t / this.dur * 3; c.clearRect(0, 0, this.W, this.H);
    const [ta, ca] = canvas(this.a.W, this.a.H), [tb, cb] = canvas(this.b.W, this.b.H);
    this.a.draw(ca); this.b.draw(cb);
    const ia = ca.getImageData(0, 0, this.a.W, this.a.H), ib = cb.getImageData(0, 0, this.b.W, this.b.H), out = c.createImageData(this.W, this.H);
    const stage = this.kind === 'stage', mq = stage ? (p < 1 ? 0 : p < 2 ? (p - 1) : 1) : Math.min(1, p / 2.2);
    const lvl = p < 1 ? this.H - Math.round(this.H * p) : p < 2 ? 0 : Math.round(this.H * Math.min(1, (p - 2) / 0.8));
    const sweepY = this.H * (1 - Math.min(1, p / 2.4));   // 등급: 아래에서 위로 금속빛이 훑음
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const useB = stage ? this.rnd[y * this.W + x] < mq : y >= sweepY; const src = useB ? ib : ia, sx = x - (useB ? this.bx : this.ax), sy = y - (useB ? this.by : this.ay), sw = useB ? this.b.W : this.a.W, sh = useB ? this.b.H : this.a.H;
      const o = (y * this.W + x) * 4;
      if (sx >= 0 && sy >= 0 && sx < sw && sy < sh) { const i = (sy * sw + sx) * 4; out.data[o] = src.data[i]; out.data[o + 1] = src.data[i + 1]; out.data[o + 2] = src.data[i + 2]; out.data[o + 3] = src.data[i + 3]; }
      if (stage && this.union.has(x, y) && p < 2.8 && (p < 2 ? y >= lvl : y >= lvl)) {
        const w = p < 2 && y === lvl ? [233, 250, 255] : [110, 196, 228], a = p < 1 ? 0.55 : p < 2 ? 0.72 : 0.55 * (1 - (p - 2) / 0.8);
        out.data[o] = out.data[o] * (1 - a) + w[0] * a; out.data[o + 1] = out.data[o + 1] * (1 - a) + w[1] * a; out.data[o + 2] = out.data[o + 2] * (1 - a) + w[2] * a; out.data[o + 3] = Math.max(out.data[o + 3], 255 * a);
      }
      if (!stage && Math.abs(y - sweepY) < 1.5 && out.data[o + 3] > 0) { const g = this.kind === 'gold' ? [255, 236, 160] : [235, 244, 255]; out.data[o] = g[0]; out.data[o + 1] = g[1]; out.data[o + 2] = g[2]; }
    }
    c.putImageData(out, 0, 0);
    if (!this.a.reduce && stage && p > 0.9 && p < 2.2) for (let k = 0; k < 6; k++) { const q = (p * 1.7 + k * 0.17) % 1; const x = Math.round((k * 37 + p * 11) % this.W), y = Math.round(this.H * (1 - q)); if (this.union.has(x, y)) star(c, x, y, 1, '#ffffff'); }
  };

  const ease01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  function bigTitle(c, W, H, text, a, gold) { c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(6,10,26,.6)'; c.fillRect(0, H * 0.4, W, 26); c.font = 'bold 17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(text, W / 2 + 1, H * 0.4 + 14); c.fillStyle = gold ? '#ffe39a' : '#eaf6ff'; c.fillText(text, W / 2, H * 0.4 + 13); c.restore(); }
  // 새 막 공개 연출 (≤5초): 어둠 → 발밑만 → 카메라가 천천히 올라감 → 뒤로 빠지며 전체 → 큰 이름
  class Reveal {
    constructor(scene, title, reduce) {
      this.b = scene; this.W = scene.W; this.H = scene.H; this.title = title; this.reduce = !!reduce;
      this.kind = scene.def.revealKind || 'rise'; this.T = this.reduce ? 0.6 : this.kind === 'galaxy' ? 6.8 : this.kind === 'dive' ? 4.8 : 4.6; this.t = 0; this.done = false; this.nameAt = this.kind === 'galaxy' ? 5.5 : this.kind === 'dive' ? 3.8 : 3.7;
      this.el = document.createElement('canvas'); this.el.width = this.W; this.el.height = this.H; this.c = this.el.getContext('2d');
    }
    skip() { this.t = this.T; this.done = true; if (!this.morphed && this.onMorph) { this.morphed = true; this.onMorph(); } }
    step(dt) { this.t += dt; this.b.step(dt * (this.kind === 'galaxy' ? (this.t > 3.6 && this.t < 5.5 ? 2.6 : 0.6) : this.t < 3.6 ? 0.5 : 1)); if (!this.morphed && (this.t >= this.nameAt || this.reduce) && this.onMorph) { this.morphed = true; this.onMorph(); } if (this.t >= this.T) this.done = true; }
    draw() {
      const c = this.c, W = this.W, H = this.H, t = this.t, sc = this.b; sc.draw();
      c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
      if (this.reduce) { c.drawImage(sc.el, 0, 0); c.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.7 * (1 - t / this.T)) + ')'; c.fillRect(0, 0, W, H); return; }
      if (this.kind === 'dive' || this.kind === 'galaxy') { this.draw4(c, W, H, t, sc); return; }
      const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
      // 카메라: z배 확대, 보는 곳 중심 (cx, cy)
      const rx = this.b.def.revealX != null ? this.b.def.revealX : W / 2; let z = 2.4, cy = H - H / (2 * z), cx = rx;
      if (t > 1.5) cy = (H - H / (2 * z)) + ((H / (2 * z)) - (H - H / (2 * z))) * ease((t - 1.5) / 1.6);      // 아래 → 위
      if (t > 3.1) { const k = ease((t - 3.1) / 0.8); z = 2.4 + (1 - 2.4) * k; cy = H / (2 * 2.4) + (H / 2 - H / (2 * 2.4)) * k; cx = rx + (W / 2 - rx) * k; }
      const sw = W / z, sh = H / z, sx = Math.max(0, Math.min(W - sw, cx - sw / 2)), sy = Math.max(0, Math.min(H - sh, cy - sh / 2));
      c.drawImage(sc.el, sx, sy, sw, sh, 0, 0, W, H);
      // 어둠: 처음엔 전부, 다음엔 발밑만 빛
      const dark = t < 0.5 ? 1 : t < 1.5 ? 1 - 0.5 * ease((t - 0.5) / 1) : t < 3.1 ? 0.5 * (1 - ease((t - 1.5) / 1.6)) : 0;
      if (dark > 0) {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(6,10,24,' + Math.min(1, dark * 1.6) + ')'); g.addColorStop(0.65, 'rgba(6,10,24,' + dark + ')'); g.addColorStop(1, 'rgba(6,10,24,' + (t < 0.5 ? 1 : dark * 0.2) + ')');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
      if (t > 3.7) {   // 큰 이름
        const a = ease((t - 3.7) / 0.4); c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(10,14,30,.55)'; c.fillRect(0, H * 0.38, W, 22);
        c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(this.title, W / 2 + 1, H * 0.38 + 12); c.fillStyle = '#fff6d0'; c.fillText(this.title, W / 2, H * 0.38 + 11); c.restore();
      }
    }
  }
  Reveal.prototype.draw4 = function (c, W, H, t, sc) {
    if (this.kind === 'dive') {   // 어두워짐 → 깊이 내려감 → 불빛이 켜지며 잠수함 등장 → 이름
      c.fillStyle = '#02060e'; c.fillRect(0, 0, W, H);
      if (t > 0.5 && t < 3.0) { const sp = 60 * (1 - ease01((t - 0.5) / 2.5)) + 6; c.fillStyle = 'rgba(190,220,255,.55)'; for (let k = 0; k < 70; k++) { const x = (k * 97) % W, y = H - ((k * 53 + t * sp * (1 + (k % 3))) % (H + 10)); c.fillRect(x, Math.round(y), 1, 2); } const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(12,40,70,' + (0.5 * (1 - (t - 0.5) / 2.5)) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      if (t >= 2.6) { const k = ease01((t - 2.6) / 1.1), blink = t < 2.9 ? (Math.floor(t * 20) % 2) : 1; c.save(); c.globalAlpha = blink ? 1 : 0.3; c.drawImage(sc.el, 0, 0); c.globalCompositeOperation = 'destination-in'; const def = sc.def, L = def.light || [W / 2, H / 2]; const g = c.createRadialGradient(L[0], L[1], 0, L[0], L[1], 30 + k * W * 1.3); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#02060e'; c.fillRect(0, 0, W, H); c.restore(); }
      if (t > this.nameAt) bigTitle(c, W, H, this.title, ease01((t - this.nameAt) / 0.4), sc.grade === 2);
      return;
    }
    // galaxy: 어두운 우주 → 별 하나 → 고리가 펼쳐지며 물이 차오름 → 물고기가 은하를 따라 돔 → 이름
    c.fillStyle = '#04061a'; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 60; k++) { const a = Math.min(1, t / 1.2) * (0.3 + 0.7 * ((k * 31) % 10) / 10); c.fillStyle = 'rgba(255,255,255,' + a * 0.6 + ')'; c.fillRect((k * 89) % W, (k * 47) % H, 1, 1); }
    const cx = RING.cx, cy = RING.cy;
    if (t > 0.8) { const r = 2 + 10 * ease01((t - 0.8) / 1.0); const g = c.createRadialGradient(cx, cy, 0, cx, cy, r * 3); g.addColorStop(0, 'rgba(255,252,235,1)'); g.addColorStop(0.3, 'rgba(200,225,255,.6)'); g.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 3, 0, Math.PI * 2); c.fill(); }
    if (t > 1.8) {
      const sweep = ease01((t - 1.8) / 1.8) * Math.PI * 2, fillA = ease01((t - 2.4) / 1.4);
      if (!this._tmp) [this._tmp, this._tc] = canvas(W, H);
      const tc = this._tc; tc.clearRect(0, 0, W, H); tc.globalAlpha = 1; tc.drawImage(sc.el, 0, 0); tc.globalCompositeOperation = 'destination-in'; tc.beginPath(); tc.moveTo(cx, cy); const th0 = Math.PI * 0.5; for (let k = 0; k <= 60; k++) { const [x, y] = ringXY(th0 - sweep * k / 60, 40); tc.lineTo(x, y); } tc.closePath(); tc.fillStyle = '#000'; tc.fill(); tc.globalCompositeOperation = 'source-over';
      c.save(); c.globalAlpha = 0.35 + 0.65 * fillA; c.drawImage(this._tmp, 0, 0); c.restore();
      if (t < 3.6) { const [x, y] = ringXY(th0 - sweep, 0); const g = c.createRadialGradient(x, y, 0, x, y, 10); g.addColorStop(0, 'rgba(230,250,255,1)'); g.addColorStop(1, 'rgba(230,250,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill(); }
    }
    if (t > this.nameAt) bigTitle(c, W, H, this.title, ease01((t - this.nameAt) / 0.5), sc.grade === 2);
  };
  root.EB_AQT = { TANKS, ORDER, Scene, Transform, Reveal, SPEC, C, lookOf, maxClass, CLASS_RANK, LOOKS };
})(window);
