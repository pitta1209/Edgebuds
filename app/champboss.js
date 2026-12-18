// 맵 보스 그림 (픽셀 도화지에 직접 그려요 — 캐릭터와 같은 픽셀 크기, 확대 금지)
// 1) 척추선을 따라 굵기를 바꾸며 몸을 쌓고  2) 광원 방향으로 밝음/중간/어두움을 나누고  3) 외곽선을 둘러요
(function (root) {
  const PX = 2;   // 화면 버퍼에서 픽셀 1칸 = 2px (캐릭터와 같아요)

  // ---------- 픽셀 도화지 ----------
  function Grid(w, h) {
    this.w = w; this.h = h; this.m = new Int16Array(w * h); this.s = new Float32Array(w * h); this.v = new Float32Array(w * h); this.z = new Int16Array(w * h).fill(-999);
    this.tone = null; this.col = new Array(w * h); this.k = 1; this.ox = 0; this.oy = 0;
  }
  Grid.prototype.scale = function (k, ox, oy) { this.k = k; this.ox = ox; this.oy = oy; return this; };
  Grid.prototype.T = function (x, y) { return this.k === 1 ? [x, y] : [this.ox + (x - this.ox) * this.k, this.oy + (y - this.oy) * this.k]; };
  // 원 하나 찍기 (z가 높은 쪽이 앞)
  Grid.prototype.disc = function (cx, cy, r, mat, s, z, nx, ny, raw) {
    if (!raw && this.k !== 1) { [cx, cy] = this.T(cx, cy); r *= this.k; }
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(this.w - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy > r * r) continue;
      const i = y * this.w + x; if (this.z[i] > z) continue;
      this.m[i] = mat; this.z[i] = z; this.s[i] = s; this.v[i] = nx != null ? (dx * nx + dy * ny) / Math.max(1, r) : 0;
    }
  };
  // 척추를 따라 몸 쌓기: pts = [{x,y}], rad(s) = 굵기
  Grid.prototype.tube = function (pts, rad, mat, z) {
    const n = pts.length; let L = 0; const acc = [0];
    for (let i = 1; i < n; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); acc.push(L); }
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1], seg = Math.hypot(b.x - a.x, b.y - a.y), st = Math.max(1, Math.ceil(seg * 2));
      const tx = (b.x - a.x) / (seg || 1), ty = (b.y - a.y) / (seg || 1);
      for (let k = 0; k <= st; k++) { const f = k / st, s = (acc[i] + seg * f) / (L || 1); const [qx, qy] = this.T(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); this.disc(qx, qy, rad(s) * this.k, mat, s, z, -ty, tx, true); }
    }
  };
  // 다각형 채우기 (지느러미 · 집게 · 판)
  Grid.prototype.poly = function (P, mat, z, s) {
    if (this.k !== 1) P = P.map((p) => { const [x, y] = this.T(p.x, p.y); return { x, y }; });
    let y0 = Infinity, y1 = -Infinity; P.forEach((p) => { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
      const xs = []; const yy = y + 0.5;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a.y <= yy && b.y > yy) || (b.y <= yy && a.y > yy)) xs.push(a.x + (yy - a.y) / (b.y - a.y) * (b.x - a.x)); }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(this.w, Math.round(xs[k + 1])); x++) { const i = y * this.w + x; if (this.z[i] > z) continue; this.m[i] = mat; this.z[i] = z; this.s[i] = s || 0; this.v[i] = 0; }
    }
  };
  Grid.prototype.line = function (x0, y0, x1, y1, mat, z) { if (this.k !== 1) { [x0, y0] = this.T(x0, y0); [x1, y1] = this.T(x1, y1); } const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1; for (let k = 0; k <= n; k++) { const f = k / n, x = Math.round(x0 + (x1 - x0) * f), y = Math.round(y0 + (y1 - y0) * f); if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue; const i = y * this.w + x; if (this.z[i] > z) continue; this.m[i] = mat; this.z[i] = z; } };
  Grid.prototype.set = function (x, y, mat, z) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.z[i] > (z == null ? 999 : z)) return; this.m[i] = mat; this.z[i] = z == null ? 999 : z; };

  // 명암: 각 덩어리(mat)마다 가장자리까지 거리 → 바깥 방향 → 광원과 비교해 3단
  Grid.prototype.shade = function (lx, ly) {
    const w = this.w, h = this.h, N = w * h, d = new Int16Array(N); const Q = [];
    for (let i = 0; i < N; i++) { if (!this.m[i]) continue; const x = i % w, y = (i / w) | 0; const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || this.m[i - 1] !== this.m[i] || this.m[i + 1] !== this.m[i] || this.m[i - w] !== this.m[i] || this.m[i + w] !== this.m[i]; if (edge) { d[i] = 1; Q.push(i); } }
    for (let q = 0; q < Q.length; q++) { const i = Q[q], x = i % w; [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].forEach((j) => { if (j >= 0 && j < N && this.m[j] === this.m[i] && !d[j]) { d[j] = d[i] + 1; Q.push(j); } }); }
    const L = Math.hypot(lx, ly); lx /= L; ly /= L;
    this.tone = new Int8Array(N);
    for (let i = 0; i < N; i++) {
      if (!this.m[i]) continue; const x = i % w, y = (i / w) | 0, at = (xx, yy) => (xx < 0 || yy < 0 || xx >= w || yy >= h || this.m[yy * w + xx] !== this.m[i]) ? 0 : d[yy * w + xx];
      const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1);   // 안쪽 방향
      const ox = -gx, oy = -gy, ol = Math.hypot(ox, oy) || 1, dot = (ox * -lx + oy * -ly) / ol;
      let t = 1; if (d[i] <= 3) { if (dot > 0.35) t = 2; else if (dot < -0.3) t = 0; }
      if (d[i] <= 1 && dot < -0.1) t = 0;
      this.tone[i] = t;
    }
    this.d = d;
  };
  // 그리기: pal[mat] = [어두움, 중간, 밝음, 외곽선]; fx(i,x,y,mat,tone,s,v) 로 무늬 덮어쓰기 가능
  Grid.prototype.toCanvas = function (pal, fx) {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const x = c.getContext('2d'), im = x.createImageData(this.w, this.h), D = im.data;
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const cache = {}; const H = (h) => cache[h] || (cache[h] = hex(h));
    const w = this.w;
    for (let i = 0; i < this.m.length; i++) {
      const m = this.m[i], X = i % w, Y = (i / w) | 0;
      let col = null;
      if (m) { const P = pal[m]; col = P[this.tone[i]]; if (fx) { const o = fx(i, X, Y, m, this.tone[i], this.s[i], this.v[i], this.d[i]); if (o) col = o; } }
      else { // 외곽선: 바깥 픽셀 중 몸에 닿은 곳
        let near = 0; for (const j of [i - 1, i + 1, i - w, i + w]) { if (j >= 0 && j < this.m.length && Math.abs((j % w) - X) <= 1 && this.m[j] && pal[this.m[j]][3]) { near = this.m[j]; break; } }
        if (near) col = pal[near][3];
      }
      if (!col) continue; const [r, g, b] = H(col); D[i * 4] = r; D[i * 4 + 1] = g; D[i * 4 + 2] = b; D[i * 4 + 3] = 255;
    }
    // 덩어리끼리 만나는 경계에도 선 (앞쪽 덩어리 기준) — 관절이 이어진 느낌은 유지하고 겹친 부분만
    x.putImageData(im, 0, 0); return c;
  };
  Grid.prototype.silhouette = function (col) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const x = c.getContext('2d'); x.fillStyle = col || '#000'; for (let i = 0; i < this.m.length; i++) if (this.m[i]) x.fillRect(i % this.w, (i / this.w) | 0, 1, 1); return c; };

  // 부드러운 곡선 (척추) — 제어점들을 지나는 Catmull-Rom
  function spline(P, n) { const out = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push({ x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }); } } out.push(P[P.length - 1]); return out; }
  // 척추: 머리 위치 · 머리 각도 · 굽힘(머리→꼬리 따라 누적)으로 점 만들기
  function spineFrom(hx, hy, ang, len, bends, n) { const P = [{ x: hx, y: hy }]; let a = ang, x = hx, y = hy; const seg = len / (bends.length); bends.forEach((bd) => { a += bd; x -= Math.cos(a) * seg; y -= Math.sin(a) * seg; P.push({ x, y }); }); return spline(P, n || 6); }
  const ease = { out: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, back: (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  root.EB_BOSSART = { Grid, spline, spineFrom, ease, clamp, PX, BOSS: {} };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 1. 거대 잉어 =================
// 특징 5: 휘어진 몸 · 큰 비늘 · 수염 · 부채꼴 꼬리 · 홍백 무늬(+등지느러미)
(function (root) {
  const A = root.EB_BOSSART, { Grid, spineFrom } = A;
  const W = 200, H = 200;
  const hash = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // o: hx,hy 머리 · ang 머리 방향(라디안, 0=오른쪽을 봄) · bends[] 척추 굽힘 · tailLag 꼬리 늦게 따라옴 · fin 지느러미 펄럭 · eye 'n'|'dizzy'|'shut' · mouth 0~1 · bar 수염 흔들림
  function koi(o) {
    const g = new Grid(W, H), K = 0.78, len = 92 * K;
    // 척추: 머리 → 꼬리 (머리가 오른쪽을 보면 꼬리는 왼쪽)
    const sp = spineFrom(o.hx, o.hy, o.ang, len, o.bends, 6);
    const rad0 = (s) => s < 0.06 ? 8 + s / 0.06 * 5 : s < 0.32 ? 13 + (s - 0.06) / 0.26 * 2.5 : s < 0.86 ? 15.5 - Math.pow((s - 0.32) / 0.54, 1.2) * 10.5 : 5 - (s - 0.86) * 8;
    const rad = (s) => rad0(s) * K;
    // 꼬리 끝 방향
    const e1 = sp[sp.length - 1], e0 = sp[sp.length - 4]; let ta = Math.atan2(e1.y - e0.y, e1.x - e0.x) + (o.tailLag || 0);
    // 부채꼴 꼬리 (가운데 갈라짐) — 몸 뒤
    const tl = 30 * K, sp2 = 1.0 + (o.fin || 0) * 0.18;
    const T = (a, r) => ({ x: e1.x + Math.cos(ta + a) * r, y: e1.y + Math.sin(ta + a) * r });
    g.poly([T(0, -2), T(-sp2, tl), T(-sp2 * 0.55, tl + 3), T(-0.12, tl * 0.62), T(0, tl * 0.5), T(0.12, tl * 0.62), T(sp2 * 0.55, tl + 3), T(sp2, tl)], 3, 1, 1);
    // 등지느러미 (s 0.30~0.62, 위쪽)
    const at = (s) => sp[Math.min(sp.length - 1, Math.round(s * (sp.length - 1)))];
    const nrm = (s) => { const a = at(Math.max(0, s - 0.03)), b = at(Math.min(1, s + 0.03)); const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1; return { x: -ty / l, y: tx / l }; };
    { const P = []; for (let k = 0; k <= 6; k++) { const s = 0.3 + k * 0.055, p = at(s), n = nrm(s), r = rad(s), h = k === 0 ? 0 : (6 + Math.sin(k / 6 * Math.PI) * 4 - k * 0.6 + (o.fin || 0) * 2) * K; P.push({ x: p.x + n.x * (r + h) - (k ? 3 : 0) * Math.cos(o.ang), y: p.y + n.y * (r + h) }); } for (let k = 6; k >= 0; k--) { const s = 0.3 + k * 0.055, p = at(s), n = nrm(s), r = rad(s); P.push({ x: p.x + n.x * (r - 3), y: p.y + n.y * (r - 3) }); } g.poly(P, 3, 2, 0.5); }
    // 몸통
    g.tube(sp, rad, 1, 5);
    // 가슴지느러미 (아래쪽, 뒤로 젖혀짐)
    { const s = 0.2, p = at(s), n = nrm(s), r = rad(s), f = (o.fin || 0); const bx = p.x - n.x * (r - 3), by = p.y - n.y * (r - 3), back = { x: -Math.cos(o.ang), y: -Math.sin(o.ang) };
      g.poly([{ x: bx + back.x * -2, y: by + back.y * -2 }, { x: bx - n.x * (11 + f * 4) + back.x * 6, y: by - n.y * (11 + f * 4) + back.y * 6 }, { x: bx - n.x * (9 + f * 3) + back.x * 14, y: by - n.y * (9 + f * 3) + back.y * 14 }, { x: bx - n.x * 3 + back.x * 14, y: by - n.y * 3 + back.y * 14 }, { x: bx + back.x * 8, y: by + back.y * 8 }], 3, 7, 0.2); }
    // 얼굴: 눈 · 입 · 수염
    const hp = at(0.07), hn = nrm(0.07), fw = { x: Math.cos(o.ang), y: Math.sin(o.ang) };
    const ex = hp.x + hn.x * 3.6 + fw.x * 2, ey = hp.y + hn.y * 3.6 + fw.y * 2;
    if (o.eye === 'dizzy') { [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1], [2, 0], [2, 1], [2, 2]].forEach(([a, b], k) => g.set(ex + a, ey + b, k % 2 ? 9 : 10)); }
    else if (o.eye === 'shut') { for (let k = -2; k <= 2; k++) g.set(ex + k, ey + (Math.abs(k) === 2 ? -1 : 0), 10); }
    else { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5) g.set(ex + a, ey + b, 9); g.set(ex + fw.x + 0, ey + fw.y, 10); g.set(ex + fw.x + 1, ey + fw.y, 10); g.set(ex + fw.x, ey + fw.y + 1, 10); g.set(ex + fw.x + 1, ey + fw.y + 1, 10); g.set(ex - 1, ey - 1, 13); }
    const mx = o.hx + fw.x * 1, my = o.hy + fw.y * 1 - hn.x * 0; const mo = Math.round((o.mouth || 0) * 2);
    for (let a = -1 - mo; a <= 1 + mo; a++) for (let b = -1 - mo; b <= 1 + mo; b++) if (a * a + b * b <= (1.5 + mo) * (1.5 + mo)) g.set(mx + a - fw.x * 1, my + b - hn.y * 1 * 0 + 1, 11);
    // 수염 2가닥: 입가에서 뒤아래로, 끝이 흔들려요
    for (let q = 0; q < 2; q++) { let x = mx - fw.x * 2 - hn.x * (1 + q * 2), y = my - fw.y * 2 - hn.y * (1 + q * 2) + 2; for (let k = 0; k < 9; k++) { const w2 = Math.sin((o.bar || 0) + k * 0.6 + q) * 0.5 * k / 9; x += -fw.x * 0.9 - hn.x * 0.55 + w2; y += -fw.y * 0.9 - hn.y * 0.55 + w2 * 0.3 + 0.25; g.set(x, y, 12, 20); } }
    g.shade(o.light ? o.light[0] : -0.7, o.light ? o.light[1] : 0.8);
    return g;
  }
  const PAL = {
    1: ['#cdbab2', '#f6ede6', '#ffffff', '#3a2420'],   // 흰 몸
    2: ['#b8302a', '#e5533a', '#ff8d64', '#3a2420'],   // 붉은 무늬 (fx에서 덮어씀)
    3: ['#d99a86', '#f4c3ad', '#ffe6d8', '#5a3328'],   // 지느러미
    9: ['#ffffff', '#ffffff', '#ffffff', '#2b1a16'], 10: ['#1c1210', '#1c1210', '#1c1210', null], 11: ['#4a1a18', '#4a1a18', '#4a1a18', '#2b1a16'], 12: ['#8a5a40', '#8a5a40', '#8a5a40', null], 13: ['#ffffff', '#ffffff', '#ffffff', null]
  };
  // 무늬: 홍백 얼룩 + 비늘은 일부만 암시 · 지느러미 결
  function fx(i, X, Y, m, t, s, v, d) {
    if (m === 1) {
      const red = (s > 0.0 && s < 0.12 && v > 0.15) || (s > 0.17 && s < 0.33 && v > -0.35 + Math.sin(s * 40) * 0.1) || (s > 0.44 && s < 0.6 && v > -0.1) || (s > 0.68 && s < 0.76 && v > 0.3);
      let c = red ? PAL[2][t] : null;
      // 비늘: 몸통 가운데 띠에만, 반 정도만 그려서 암시
      if (s > 0.22 && s < 0.8 && d >= 3) { const u = s * 30, w = v * 3.2 + 4, fu = u + (Math.floor(w) % 2) * 0.5; if ((fu % 1) < 0.2 && (w % 1) > 0.35 && hash(Math.floor(fu), Math.floor(w)) < 0.55) c = red ? PAL[2][0] : PAL[1][0]; }
      return c;
    }
    if (m === 3 && d >= 2 && (Math.floor(s * 100 + X * 0.3 + Y * 0.6) % 4 === 0)) return PAL[3][0];
    return null;
  }
  const render = (o) => koi(o).toCanvas(PAL, fx);
  // 실루엣 3안 (자세만 다르게)
  const SIL = [
    { name: 'A · C자 도약', o: { hx: 150, hy: 110, ang: 0.55, bends: [-0.28, -0.3, -0.3, -0.28, -0.2, -0.1] } },
    { name: 'B · S자 비틀기 (3/4)', o: { hx: 150, hy: 90, ang: -0.5, bends: [0.25, 0.45, 0.25, -0.2, -0.45, -0.3] } },
    { name: 'C · U자 수직', o: { hx: 130, hy: 60, ang: -1.35, bends: [0.5, 0.55, 0.55, 0.45, 0.3, 0.1] } }
  ];
  // ----- 움직임: 예고 → 등장 → 공격 준비 → 공격(배치기) → 빈틈 → 퇴장 (총 4.4초) -----
  const HX = 100, HY = 100;   // 도화지 안 머리 위치 (고정) → 화면 머리 위치에 맞춰 붙여요
  const lerp = (a, b, f) => a + (b - a) * f, E = A.ease;
  const S_EMERGE = 1.2, S_APEX = 1.7, S_DIVE = 2.05, S_HIT = 2.3, S_FLOP = 3.5 + 4.5, S_END = 4.85 + 4.5;   // 1.24: 빈틈을 길게 (총 약 10초)
  function pose(t, P) {
    // P: 강 위치(rx,ry) · 착지점(lx,ly) · 퇴장 강 위치(ex,ey)
    const wave = (k, a, sp) => Math.sin(t * sp + k) * a;
    if (t < S_EMERGE) return null;
    if (t < S_APEX) { const f = E.out((t - S_EMERGE) / (S_APEX - S_EMERGE)); return { x: lerp(P.rx, P.rx + 40, f), y: lerp(P.ry + 30, P.ry - 95, f), ang: lerp(-1.45, -0.7, f), bends: [0.05, 0.12, 0.2, 0.25, 0.25, 0.2].map((b, k) => b + wave(k * 0.7, 0.12, 14)), lag: wave(0, 0.35, 16), fin: 0.6, eye: 'n', mouth: 0.6 }; }
    if (t < S_DIVE) { const f = E.inOut((t - S_APEX) / (S_DIVE - S_APEX)); return { x: lerp(P.rx + 40, lerp(P.rx + 40, P.lx, 0.45), f), y: lerp(P.ry - 95, P.ry - 112, Math.sin(f * Math.PI)), ang: lerp(-0.7, 0.35, f), bends: [0.25, 0.45, 0.25, -0.2, -0.45, -0.3].map((b, k) => b * (1 - Math.abs(f - 0.5)) + wave(k, 0.05, 10)), lag: -0.4 + wave(1, 0.2, 12), fin: 1, eye: 'n', mouth: 1 }; }
    if (t < S_HIT) { const f = E.inOut((t - S_DIVE) / (S_HIT - S_DIVE)), x0 = lerp(P.rx + 40, P.lx, 0.45); return { x: lerp(x0, P.lx + 26, f), y: lerp(P.ry - 112, P.ly - 14, f * f), ang: lerp(0.35, 0.05, f), bends: [-0.05, -0.08, -0.1, -0.12, -0.12, -0.1].map((b) => b * f), lag: 0.5 * (1 - f), fin: 1 - f, eye: 'n', mouth: 1 - f * 0.6 }; }
    if (t < S_FLOP) { const f = (t - S_HIT) / (S_FLOP - S_HIT), dec = Math.exp(-f * 2.5), sq = Math.max(0, 1 - (t - S_HIT) / 0.15);   // 철퍼덕: 배로 떨어져 몸이 한 번 더 출렁, 꼬리는 퍼덕퍼덕
      const flap = Math.sin(t * 15) * 0.45 * (0.4 + dec), bounce = Math.abs(Math.sin(t * 9)) * 3 * dec;
      return { x: P.lx + 26, y: P.ly - 14 - bounce + sq * 3, ang: 0.02 + Math.sin(t * 9) * 0.05 * dec, bends: [0.02, -0.02, -0.06, -0.1 + flap * 0.3, -0.12 + flap * 0.6, -0.1 + flap], lag: flap * 0.6, fin: 0.5 + Math.sin(t * 20) * 0.5, eye: 'dizzy', mouth: 0.3 + Math.abs(Math.sin(t * 6)) * 0.4, splat: sq };
    }
    if (t < S_END) { const f = (t - S_FLOP) / (S_END - S_FLOP);
      if (f < 0.18) { const g2 = f / 0.18; return { x: P.lx + 26, y: P.ly - 14 + Math.sin(g2 * Math.PI) * 3, ang: lerp(0.02, 0.15, g2), bends: [0.05, 0.1, 0.14, 0.16, 0.16, 0.14].map((b) => b * g2), lag: -0.3 * g2, fin: 0.3, eye: 'dizzy', mouth: 0.2, crouch: 1 }; }   // 웅크렸다가
      const g2 = (f - 0.18) / 0.82, fe = E.inOut(g2);   // 높이 튀어 올라 머리부터 강으로 다이빙
      return { x: lerp(P.lx + 26, P.ex, fe), y: lerp(P.ly - 14, P.ey + 40, g2 * g2) - Math.sin(Math.min(1, g2 * 1.15) * Math.PI) * 95, ang: lerp(-1.0, 1.35, E.inOut(g2)), bends: [-0.12, -0.18, -0.2, -0.16, -0.12, -0.08].map((b, k) => b * (1 - g2) + wave(k, 0.08, 12)), lag: wave(0, 0.35, 12) - 0.2 * g2, fin: 1, eye: g2 < 0.35 ? 'dizzy' : 'shut', mouth: 0.4, dive: g2 }; }
    return null;
  }
  // b: 화면 버퍼 · t: 경고부터 흐른 시간 · P: 위치 · rnd: 이 등장용 고정 난수
  function seq(b, t, P) {
    // 예고: 강물 동심원 + 착지 예정 자리의 그림자 (점점 커짐)
    if (t < S_HIT + 0.1) { for (let k = 0; k < 3; k++) { const ph = ((t * 0.9 + k / 3) % 1); b.strokeStyle = 'rgba(255,240,230,' + (0.8 * (1 - ph)) + ')'; b.lineWidth = 1; b.beginPath(); b.ellipse(P.rx, P.ry, 6 + ph * 34, 2 + ph * 8, 0, 0, 7); b.stroke(); }
      if (t < S_EMERGE) { b.fillStyle = 'rgba(60,20,20,' + (0.15 + 0.25 * t / S_EMERGE) + ')'; b.beginPath(); b.ellipse(P.rx, P.ry + 2, 20 + t * 10, 4, 0, 0, 7); b.fill(); } }
    const sh = Math.min(1, Math.max(0, (t - S_EMERGE) / (S_HIT - S_EMERGE))); if (t > S_EMERGE && t < S_FLOP + 0.3) { b.fillStyle = 'rgba(40,20,20,' + (0.12 + sh * 0.3) + ')'; b.beginPath(); b.ellipse(P.lx + 6, P.ly + 2, 30 + sh * 60, 5 + sh * 6, 0, 0, 7); b.fill(); }
    const o = pose(t, P);
    // 물보라 · 흙먼지
    const drops = (x, y, t0, n, col, up) => { const dt = t - t0; if (dt < 0 || dt > 0.9) return; for (let k = 0; k < n; k++) { const a = -Math.PI * (0.1 + 0.8 * ((k * 0.618) % 1)), v = (40 + (k * 37) % 50) * up; const px = x + Math.cos(a) * v * dt * 1.2, py = y + Math.sin(a) * v * dt + 120 * dt * dt; b.fillStyle = col(k); b.fillRect(Math.round(px), Math.round(py), 2, 2); } };
    drops(P.rx, P.ry, S_EMERGE, 26, (k) => k % 3 ? '#e8f6ff' : '#9fd8ff', 1.4);
    drops(P.lx + 20, P.ly, S_HIT, 34, (k) => k % 4 === 0 ? '#c99a74' : k % 2 ? '#e8f6ff' : '#9fd8ff', 1.2);
    drops(P.ex, P.ey, S_END - 0.3, 36, (k) => k % 3 ? '#e8f6ff' : '#9fd8ff', 1.2);
    if (t > S_HIT && t < S_HIT + 0.5) { const f = (t - S_HIT) / 0.5; b.strokeStyle = 'rgba(255,255,255,' + (1 - f) + ')'; b.lineWidth = 2; b.beginPath(); b.ellipse(P.lx + 20, P.ly, 20 + f * 70, 4 + f * 12, 0, 0, 7); b.stroke(); b.lineWidth = 1; }
    if (t > S_END - 0.3) { for (let k = 0; k < 3; k++) { const ph = Math.min(1, (t - S_END + 0.3) / 0.9 + k * 0.2); b.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - ph)) + ')'; b.beginPath(); b.ellipse(P.ex, P.ey, 8 + ph * 40, 2 + ph * 6, 0, 0, 7); b.stroke(); } }
    if (!o) return;
    const c = render({ hx: HX, hy: HY, ang: o.ang, bends: o.bends, tailLag: o.lag, fin: o.fin, eye: o.eye, mouth: o.mouth, bar: t * 8 });
    b.save(); if (o.dive > 0.55) { b.beginPath(); b.rect(-200, -200, 2000, P.ey + 200); b.clip(); }
    b.imageSmoothingEnabled = false; b.drawImage(c, Math.round(o.x - HX * 2), Math.round(o.y - HY * 2), W * 2, H * 2); b.restore();
    if (o.dive > 0.55) { const q = (o.dive - 0.55) / 0.45; b.fillStyle = 'rgba(255,255,255,.85)'; b.beginPath(); b.ellipse(P.ex, P.ey, 10 + q * 16, 3 + q * 2, 0, 0, 7); b.fill(); }
    if (t > S_HIT && t < S_HIT + 0.9) { const f = (t - S_HIT) / 0.9; const _b = b; (A.layer === 'back' ? (fn) => A.front.push(fn) : (fn) => fn())(() => { const b = _b; b.save(); b.globalAlpha = 1 - Math.max(0, f - 0.6) / 0.4; b.font = 'bold 16px sans-serif'; b.textAlign = 'center'; b.lineWidth = 4; b.strokeStyle = '#3a2420'; const ty = P.ly - 70 - f * 14, sc = 1 + Math.max(0, 0.25 - f) * 2; b.translate(P.lx + 30, ty); b.scale(sc, sc); b.strokeText('철퍼덕!', 0, 0); b.fillStyle = '#ffe36b'; b.fillText('철퍼덕!', 0, 0); b.restore(); }); }
    return t >= S_DIVE && t < S_HIT + 0.8 ? 999 : P.ly + 6;   // 공격~빈틈엔 맨 앞
  }
  root.EB_BOSSART.BOSS.koi = { W, H, koi, render, PAL, fx, SIL, seq, LIFE: S_END + 0.9, HIT: S_HIT };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 공통 도우미 =================
(function (root) {
  const A = root.EB_BOSSART;
  A.rot = (p, a, cx, cy) => { const c = Math.cos(a), s = Math.sin(a), x = p.x - cx, y = p.y - cy; return { x: cx + x * c - y * s, y: cy + x * s + y * c }; };
  A.rotAll = (P, a, cx, cy) => P.map((p) => A.rot(p, a, cx, cy));
  A.pts = (arr) => arr.map(([x, y]) => ({ x, y }));
  // 도화지를 화면에 붙이기: 기준점(ax,ay)을 화면(sx,sy)에, flip이면 좌우 반전
  A.blit = (b, c, ax, ay, sx, sy, flip) => { b.save(); b.imageSmoothingEnabled = false; b.translate(Math.round(sx), Math.round(sy)); if (flip) b.scale(-1, 1); b.drawImage(c, -ax * A.PX, -ay * A.PX, c.width * A.PX, c.height * A.PX); b.restore(); };
  A.pop = (b, txt, x, y, f, col) => { if (A.layer === 'back') { A.front.push(() => A.pop(b, txt, x, y, f, col)); return; } b.save(); b.globalAlpha = 1 - Math.max(0, f - 0.6) / 0.4; b.font = 'bold 14px sans-serif'; b.textAlign = 'center'; b.lineWidth = 4; b.strokeStyle = '#2b2622'; const sc = 1 + Math.max(0, 0.25 - f) * 2; b.translate(x, y - f * 12); b.scale(sc, sc); b.strokeText(txt, 0, 0); b.fillStyle = col || '#ffe36b'; b.fillText(txt, 0, 0); b.restore(); };
  A.drops = (b, t, t0, x, y, n, col, up, spread) => { if (A.layer === 'back') { A.front.push(() => A.drops(b, t, t0, x, y, n, col, up, spread)); return; } const dt = t - t0; if (dt < 0 || dt > 0.9) return; for (let k = 0; k < n; k++) { const a = -Math.PI * (0.5 - (spread || 0.4) + 2 * (spread || 0.4) * ((k * 0.618) % 1)), v = (40 + (k * 37) % 50) * up; b.fillStyle = col(k); b.fillRect(Math.round(x + Math.cos(a) * v * dt * 1.2), Math.round(y + Math.sin(a) * v * dt + 120 * dt * dt), 2, 2); } };
  A.shadow = (b, x, y, w, a) => { b.fillStyle = 'rgba(0,0,0,' + a + ')'; b.beginPath(); b.ellipse(x, y, w, Math.max(2, w * 0.14), 0, 0, 7); b.fill(); };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 2. 폭주 청소 로봇 (네온) =================
// 특징 5: 회전 솔 · 물탱크 · 깜빡이는 외눈 · 찌그러진 철판 · 바퀴/범퍼 / 웃긴 점: 달리는 애들을 쓰레기로 착각
(function (root) {
  const A = root.EB_BOSSART, { Grid, rotAll, pts, lerp } = Object.assign({ lerp: (a, b, f) => a + (b - a) * f }, A);
  const W = 130, H = 100, AX = 62, AY = 88;   // 기준점 = 바닥 가운데
  // o: tilt 기울기 · brush 솔 회전 · water 물 높이 0~1 · slosh 출렁 · eye 'n'|'?'|'spin'|'x' · look 눈동자 -1~1 · dent 찌그러짐 0~1 · nozzle 0~1(노즐 내림) · wheel 바퀴 회전
  function draw(o, variant) {
    const g = new Grid(W, H), tl = o.tilt || 0, R = (P) => rotAll(P, tl, AX, AY);
    if (variant === 'B') {   // 납작한 원반형 (실루엣 비교용)
      g.poly(R(pts([[20, 88], [104, 88], [110, 80], [100, 72], [24, 72], [14, 80]])), 1, 5); g.disc(62, 70, 6, 5, 0, 6); g.shade(-0.2, 1); return g;
    }
    if (variant === 'C') {   // 서 있는 휴지통형
      g.poly(R(pts([[40, 88], [84, 88], [80, 30], [44, 30]])), 1, 5); g.poly(R(pts([[38, 30], [86, 30], [80, 18], [44, 18]])), 2, 6); g.disc(62, 50, 7, 5, 0, 7); g.shade(-0.2, 1); return g;
    }
    // 본체: 낮은 돔 + 앞쪽 범퍼 (오른쪽이 앞)
    g.poly(R(pts([[24, 82], [98, 82], [104, 72], [96, 56], [76, 48], [40, 48], [28, 56], [22, 70]])), 1, 5);
    g.poly(R(pts([[92, 66], [106, 70], [108, 82], [96, 84]])), 2, 6);   // 범퍼
    // 찌그러진 철판 (옆면) — dent가 크면 한쪽이 들림
    const dn = o.dent || 0; g.poly(R(pts([[40, 60 - dn * 3], [70, 58], [72, 74], [42, 76 + dn * 2]])), 3, 7);
    // 물탱크 (뒤쪽, 반투명) — 물 높이와 출렁임은 fx에서
    g.poly(R(pts([[26, 34], [50, 34], [52, 50], [28, 50]])), 4, 4); g.poly(R(pts([[34, 30], [44, 30], [44, 34], [34, 34]])), 2, 4);
    // 노즐 (탱크에서 앞으로, nozzle이 크면 아래로 꺾임)
    const nz = o.nozzle || 0; { const P = pts([[48, 38], [60, 36], [62 + nz * 4, 40 + nz * 8], [58 + nz * 4, 42 + nz * 8], [56, 40], [48, 42]]); g.poly(R(P), 2, 8); }
    // 외눈 기둥 + 눈
    g.poly(R(pts([[72, 30], [78, 30], [80, 50], [70, 50]])), 2, 6);
    const ec = rotAll([{ x: 76, y: 24 }], tl, AX, AY)[0]; g.disc(ec.x, ec.y, 8, 5, 0, 9);
    // 바퀴 2개 (회전 바큇살)
    [[38, 84], [86, 84]].forEach(([x, y]) => { const c = rotAll([{ x, y }], tl, AX, AY)[0]; g.disc(c.x, c.y, 6, 6, 0, 10); for (let k = 0; k < 3; k++) { const a = (o.wheel || 0) + k * 2.09; g.line(c.x, c.y, c.x + Math.cos(a) * 4, c.y + Math.sin(a) * 4, 7, 11); } });
    // 회전 솔 (앞 아래) — 솔털은 일부만 그려서 암시
    const bc = rotAll([{ x: 110, y: 82 }], tl, AX, AY)[0]; g.disc(bc.x, bc.y, 4, 7, 0, 12);
    for (let k = 0; k < 9; k++) { const a = (o.brush || 0) + k * 0.7; g.line(bc.x, bc.y, bc.x + Math.cos(a) * 14, bc.y + Math.sin(a) * 6, 8, 12); g.line(bc.x, bc.y + 1, bc.x + Math.cos(a) * 13, bc.y + 1 + Math.sin(a) * 6, 8, 12); }
    g.shade(-0.3, 1);
    // 눈 (그림자 계산 뒤에 덧그림)
    g.eye = { x: ec.x, y: ec.y }; return g;
  }
  const PAL = {
    1: ['#3d4060', '#6a6f96', '#9aa0c8', '#14121f'], 2: ['#2a2a3a', '#45455a', '#6a6a82', '#14121f'], 3: ['#4a4e70', '#7c82ac', '#a8aed6', '#14121f'],
    4: ['#2a6a8a', '#4aa6c8', '#8fdcf2', '#14121f'], 5: ['#d8dcec', '#eef0f8', '#ffffff', '#14121f'], 6: ['#1a1a24', '#2a2a36', '#3a3a4a', '#0a0a10'],
    7: ['#888', '#aaa', '#ccc', null], 8: ['#ffe14f', '#ffe14f', '#fff3a0', null], 9: ['#ff3b5c', '#ff3b5c', '#ff3b5c', null], 10: ['#1c1210', '#1c1210', '#1c1210', null]
  };
  function render(o, variant) {
    const g = draw(o, variant), lvl = 50 - (o.water == null ? 1 : o.water) * 14;
    const c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => {
      if (m === 4) { const wl = lvl + Math.sin(X * 0.4 + (o.slosh || 0)) * 1.5; if (Y < wl) return t === 2 ? '#c8eef8' : '#9fc6d6'; if (Math.abs(Y - wl) < 1) return '#ffffff'; return null; }
      if (m === 3 && d >= 2 && ((X + Y) % 9 === 0)) return '#2a2e48';   // 철판 긁힌 자국 (일부만)
      if (m === 1 && d === 2 && X % 6 === 0) return '#555a80';   // 리벳
      return null;
    });
    if (!g.eye) return c;
    const x = c.getContext('2d'), ex = Math.round(g.eye.x), ey = Math.round(g.eye.y);
    if (o.eye === '?') { x.fillStyle = '#3ff0ff'; [[-1, -3], [0, -4], [1, -4], [2, -3], [2, -2], [1, -1], [0, 0], [0, 1], [0, 3]].forEach(([a, b2]) => x.fillRect(ex + a, ey + b2, 1, 1)); }
    else if (o.eye === 'spin') { x.fillStyle = '#ff3b5c'; for (let k = 0; k < 12; k++) { const a = k * 0.7 + (o.brush || 0), r = k * 0.45; x.fillRect(Math.round(ex + Math.cos(a) * r), Math.round(ey + Math.sin(a) * r), 1, 1); } }
    else if (o.eye === 'x') { x.fillStyle = '#ff3b5c'; for (let k = -3; k <= 3; k++) { x.fillRect(ex + k, ey + k, 1, 1); x.fillRect(ex + k, ey - k, 1, 1); } }
    else { const on = o.blink ? '#ff3b5c' : '#7a1a2a'; x.fillStyle = '#1a1424'; x.fillRect(ex - 4, ey - 3, 9, 7); x.fillStyle = on; const lx = ex + Math.round((o.look || 0) * 2); x.fillRect(lx - 2, ey - 2, 4, 4); x.fillStyle = '#fff'; x.fillRect(lx - 2, ey - 2, 1, 1); }
    return c;
  }
  const SIL = [{ name: 'A · 낮은 돔 + 외눈 기둥', v: 'A' }, { name: 'B · 납작한 원반', v: 'B' }, { name: 'C · 서 있는 휴지통', v: 'C' }];
  // 6단계: 예고(경고음·바닥 진동) → 등장(오른쪽에서 굴러옴) → 준비(멈칫, 노즐 내림) → 공격(물 분사, 전원 미끌) → 빈틈(쓰레기로 착각 "?") → 퇴장(후진 삐삐)
  const T1 = 1.2, T2 = 1.9, T3 = 2.25, T4 = 2.4, T5 = 3.7 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, top = P.top, sx0 = P.lx + 170, stopX = P.lx + 70;
    if (t < T1) { if (Math.floor(t * 6) % 2) { b.fillStyle = 'rgba(255,59,92,.25)'; b.fillRect(0, top - 4, 480, 4); } b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillStyle = '#ff3b5c'; if (Math.floor(t * 4) % 2) b.fillText('삐- 삐-', P.lx + 130, top - 30); for (let k = 0; k < 6; k++) { b.fillStyle = 'rgba(200,220,255,.4)'; b.fillRect(P.lx + 60 + k * 14 + Math.sin(t * 40 + k) * 2, top - 2, 6, 1); } return; }
    let x, tilt = 0, o = { brush: t * 30, wheel: -t * 14, water: 1, slosh: t * 8, eye: 'n', look: -1, blink: Math.floor(t * 4) % 2, nozzle: 0, dent: 0 };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); x = lerp(sx0 + 60, stopX, f); tilt = -0.08 * (1 - f) + Math.sin(t * 30) * 0.01; o.slosh = t * 20; }
    else if (t < T3) { const f = (t - T2) / (T3 - T2); x = stopX; tilt = Math.sin(f * Math.PI) * 0.06; o.nozzle = f; o.slosh = t * 12; }   // 멈출 때 몸이 앞으로 한 번 더 출렁
    else if (t < T5) { x = stopX; o.nozzle = 1; const f = (t - T3) / (T5 - T3); o.water = Math.max(0, 1 - f * 2.5); tilt = Math.sin(t * 40) * 0.01; if (t > T4 + 0.5) { o.eye = '?'; o.look = 0; } }
    else { const f = (t - T5) / (T6 - T5), fe = E.inOut(f); x = lerp(stopX, stopX + 230, fe); tilt = 0.05; o.eye = f < 0.5 ? 'spin' : 'x'; o.dent = 1; o.water = 0; o.wheel = t * 14; }
    // 물 분사: 트랙 전체로 부채꼴
    if (t > T3 && t < T4 + 1.0) { const f = (t - T3) / (T4 + 1.0 - T3); for (let k = 0; k < 40; k++) { const fan = k / 40, ex = x - 10 - fan * 160, ey = top + 6 + ((k * 37) % 90), ph = (t * 3 + k * 0.13) % 1; b.fillStyle = k % 3 ? 'rgba(160,230,255,.85)' : 'rgba(255,255,255,.9)'; b.fillRect(lerp(x - 14, ex, ph), lerp(top - 20, ey, ph * ph), 2, 2); } b.fillStyle = 'rgba(140,210,255,' + (0.25 * (1 - f)) + ')'; b.fillRect(x - 170, top + 4, 160, 100); }
    if (t > T3 && t < T5 + 1) { b.fillStyle = 'rgba(160,220,255,.18)'; b.fillRect(x - 190, top + 4, 190, 110); }   // 젖은 바닥 자국
    A.shadow(b, x, top + 2, 46, 0.35);
    const c = render(o); A.blit(b, c, AX, AY, x, top + 4, true);
    if (o.eye === '?' && t < T5) { const f = (t - T4 - 0.5) / 1; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.fillStyle = '#3ff0ff'; b.fillText('쓰레기 발견?', x - 10, top - 74 + Math.sin(t * 6) * 2); for (let k = 0; k < 5; k++) { const ph = (t * 2 + k / 5) % 1; b.fillStyle = 'rgba(255,255,255,.6)'; b.fillRect(lerp(x - 120, x - 30, ph), top + 20 + k * 10 - ph * 20, 3, 1); } }
    if (t > T5 && t < T5 + 0.9) { A.pop(b, '쿵!', x + 10, top - 60, (t - T5) / 0.9, '#ff8ad6'); for (let k = 0; k < 4; k++) { const ph = (t * 1.5 + k / 4) % 1; b.fillStyle = 'rgba(120,120,140,' + (0.5 * (1 - ph)) + ')'; b.beginPath(); b.arc(x + 20 + Math.sin(ph * 6) * 3, top - 40 - ph * 30, 3 + ph * 5, 0, 7); b.fill(); } }
    if (t > T5 && Math.floor(t * 4) % 2) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#ffe14f'; b.textAlign = 'center'; b.fillText('삐삐 후진', x, top - 70); }
    return t >= T3 && t < T4 + 0.8 ? 999 : P.top + 2;
  }
  root.EB_BOSSART.BOSS.robot = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 3. 눈덩이 괴물 (오로라) =================
// 특징 5: 울퉁불퉁한 눈 몸통 · 나뭇가지 팔 · 몸에 박힌 나무 · 박힌 표지판 · 석탄 눈 / 웃긴 점: 구를수록 어지러워함
(function (root) {
  const A = root.EB_BOSSART, { Grid, rotAll, pts } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 130, H = 130, AX = 65, AY = 122, CX = 65, CY = 82, R = 32;
  const hash = (n) => { n = Math.imul(n ^ 61, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  // o: rot 구른 각도 · squash 눌림 · face 'roll'|'dizzy'|'n' · arms 0~1 (팔 펼침) · armW 팔 흔들기 · sign 표지판 떨어짐 0~1
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.78, AX, AY), rt = o.rot || 0, sq = o.squash || 0, cy = CY + sq * 6;
    if (variant === 'B') { g.disc(65, 98, 24, 1, 0, 5); g.disc(65, 62, 17, 1, 0, 5); g.disc(65, 36, 12, 1, 0, 5); g.shade(0.5, 1); return g; }   // 눈사람형 (기존 눈사람 캐릭터와 겹쳐서 탈락)
    if (variant === 'C') { for (let k = 0; k < 14; k++) g.disc(20 + k * 7, 110 - Math.sin(k / 13 * Math.PI) * 30, 14 + (k % 3) * 3, 1, 0, 5); g.shade(0.5, 1); return g; }   // 눈사태 덩어리
    // 몸통: 큰 덩어리 + 둘레의 혹 9개 (구르면 같이 돎)
    g.disc(CX, cy, R - sq * 2, 1, 0, 5);
    for (let k = 0; k < 9; k++) { const a = rt + k * 0.698 + hash(k) * 0.3, d = R - 6 + hash(k + 9) * 5, r = 9 + hash(k + 3) * 6; g.disc(CX + Math.cos(a) * d * (1 + sq * 0.15), cy + Math.sin(a) * d * (1 - sq * 0.2), r, 1, 0, 5); }
    // 몸에 박힌 침엽수 (몸 밖으로 비스듬히)
    { const a = rt - 1.1, bx = CX + Math.cos(a) * (R - 4), by = cy + Math.sin(a) * (R - 4), tx = Math.cos(a), ty = Math.sin(a), nx = -ty, ny = tx;
      g.poly([{ x: bx - nx * 2, y: by - ny * 2 }, { x: bx + nx * 2, y: by + ny * 2 }, { x: bx + tx * 10 + nx * 2, y: by + ty * 10 + ny * 2 }, { x: bx + tx * 10 - nx * 2, y: by + ty * 10 - ny * 2 }], 3, 3);
      for (let k = 0; k < 4; k++) { const s0 = 8 + k * 7, w = 13 - k * 3; g.poly([{ x: bx + tx * s0 + nx * w, y: by + ty * s0 + ny * w }, { x: bx + tx * s0 - nx * w, y: by + ty * s0 - ny * w }, { x: bx + tx * (s0 + 9), y: by + ty * (s0 + 9) }], 4, 4 + k); } }
    // 박힌 표지판 ("미끄럼 주의" 모양) — sign이 크면 빠져서 떨어짐
    { const fall = o.sign || 0, a = rt + 2.4 + fall * 1.2, d = R - 2 + fall * 16, bx = CX + Math.cos(a) * d, by = cy + Math.sin(a) * d + fall * fall * 20;
      g.poly([{ x: bx - 1, y: by }, { x: bx + 1, y: by }, { x: bx + 1 + Math.cos(a) * 12, y: by + Math.sin(a) * 12 }, { x: bx - 1 + Math.cos(a) * 12, y: by + Math.sin(a) * 12 }], 3, 8);
      const px = bx + Math.cos(a) * 16, py = by + Math.sin(a) * 16; g.poly(rotAll(pts([[px - 10, py], [px, py - 10], [px + 10, py], [px, py + 10]]), a * 0.3, px, py), 6, 9); }
    // 나뭇가지 팔 (멈춰 섰을 때만, 갈래 끝이 흔들림)
    if ((o.arms || 0) > 0.05) [[-1, 0.2], [1, -0.1]].forEach(([sd, ph]) => { const ax = CX + sd * (R - 4), ay = cy - 6, ar = o.arms, wv = Math.sin((o.armW || 0) + ph * 5) * 0.5;
      const ex = ax + sd * 18 * ar, ey = ay - 10 * ar + wv * 8; g.line(ax, ay, ex, ey, 7, 12); g.line(ax + sd, ay, ex + sd, ey, 7, 12);
      g.line(ex, ey, ex + sd * 6, ey - 6 + wv * 4, 7, 12); g.line(ex, ey, ex + sd * 7, ey + 2, 7, 12); g.line((ax + ex) / 2, (ay + ey) / 2, (ax + ex) / 2 + sd * 2, (ay + ey) / 2 - 6, 7, 12); });
    g.shade(0.5, 1);
    const fc = g.T(CX, cy); g.face = { a: rt, cy: fc[1], cx: fc[0], k: g.k }; return g;
  }
  const PAL = { 1: ['#9fb8d6', '#dfeaf6', '#ffffff', '#2e4a6a'], 3: ['#4a3022', '#6e4a32', '#8a6040', '#2a1a10'], 4: ['#16352f', '#1f4a46', '#2e6a5e', '#0e2420'], 5: ['#16352f', '#1f4a46', '#2e6a5e', '#0e2420'], 6: ['#c98a1a', '#ffd23f', '#fff09a', '#3a2a10'], 7: ['#5a3a22', '#6e4a32', '#6e4a32', null] };
  function render(o, variant) {
    const g = draw(o, variant), c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => (m === 1 && d > 3 && hash((X * 73856093) ^ (Y * 19349663)) < 0.035) ? '#b9cde6' : null);
    if (!g.face) return c; const x = c.getContext('2d');
    // 얼굴: 구를 땐 몸과 같이 돌고, 서면 정면(약간 오른쪽)
    const fa = o.face === 'roll' ? g.face.a - 0.6 : -0.6, fx = g.face.cx + Math.cos(fa) * 10, fy = g.face.cy + Math.sin(fa) * 10 + (o.face === 'roll' ? 0 : 5);
    const eyes = [[-8, -4], [8, -4]];
    eyes.forEach(([dx, dy]) => { const ex = Math.round(fx + dx), ey = Math.round(fy + dy); x.fillStyle = '#1c1c24';
      if (o.face === 'dizzy') { [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [-1, 2], [-2, 2]].forEach(([a, b2], k) => { if (k % 2 === 0 || k > 8) x.fillRect(ex + a, ey + b2, 1, 1); }); }
      else { x.fillRect(ex - 2, ey - 3, 5, 5); x.fillStyle = '#5a5a70'; x.fillRect(ex - 2, ey - 3, 2, 1); } });
    x.fillStyle = '#1c1c24'; for (let k = -3; k <= 3; k++) x.fillRect(Math.round(fx + k * 2), Math.round(fy + 7 + (o.face === 'dizzy' ? Math.sin(k * 2) : -Math.abs(k) * 0.4 + 1)), 1, 1);
    return c;
  }
  const SIL = [{ name: 'A · 박힌 나무·표지판 눈덩이', v: 'A' }, { name: 'B · 3단 눈사람', v: 'B' }, { name: 'C · 눈사태 덩어리', v: 'C' }];
  // 예고(눈가루 · 땅 울림) → 등장(왼쪽 뒤에서 굴러옴, 점점 커짐) → 준비(대상 레인으로 방향 틀기) → 공격(덮침) → 빈틈(멈춰 서서 어지러움, 표지판 툭) → 퇴장(비틀비틀 다시 굴러 나감)
  const T1 = 1.2, T2 = 1.8, T3 = 2.05, T4 = 2.3, T5 = 3.7 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, tg = P.ts[0], lane = tg.gy;
    if (t < T1) { for (let k = 0; k < 18; k++) { const ph = ((t * 0.8 + k * 0.17) % 1); b.fillStyle = 'rgba(255,255,255,.85)'; b.fillRect(20 + (k * 53) % 200, ph * 200, 2, 2); } for (let k = 0; k < 8; k++) { b.fillStyle = 'rgba(150,185,215,.5)'; b.fillRect(tg.x - 120 + k * 14 + Math.sin(t * 50 + k) * 2, lane + 3, 6, 1); } A.shadow(b, tg.x - 110 + t * 20, lane + 2, 10 + t * 14, 0.15 + t * 0.12); return; }
    let x, y = lane + 2, o = { rot: 0, squash: 0, face: 'roll', arms: 0, sign: 0 };
    if (t < T3) { const f = (t - T1) / (T3 - T1); x = lerp(tg.x - 150, tg.x - 20, E.inOut(f)); o.rot = (x - tg.x) / 30; y = lerp(lane - 6, lane + 2, f) + Math.abs(Math.sin(t * 16)) * -3; }
    else if (t < T4) { const f = (t - T3) / (T4 - T3); x = lerp(tg.x - 20, tg.x + 14, f); o.rot = (x - tg.x) / 30; o.squash = Math.sin(f * Math.PI) * 0.6; }
    else if (t < T5) { const f = (t - T4) / (T5 - T4); x = tg.x + 14 + Math.sin(Math.min(1, f * 4) * Math.PI) * 4; y = lerp(lane + 2, P.top + 4, Math.min(1, f * 5)) - Math.sin(Math.min(1, f * 5) * Math.PI) * 14; o.rot = 0.5 * Math.exp(-f * 4) * Math.sin(f * 20); o.face = 'dizzy'; o.arms = Math.min(1, f * 4); o.armW = t * 9; o.squash = Math.max(0, 0.6 - f * 3) * Math.cos(f * 30); o.sign = Math.max(0, Math.min(1, (f - 0.35) * 3)); }
    else { const f = (t - T5) / (T6 - T5), fe = E.inOut(f); x = lerp(tg.x + 14, tg.x + 230, fe); o.rot = (x - tg.x) / 30 + Math.sin(t * 8) * 0.2; y = lane + 2 + Math.sin(t * 9) * 2; o.face = f < 0.6 ? 'dizzy' : 'roll'; o.arms = Math.max(0, 1 - f * 3); o.sign = 1; }
    A.shadow(b, x, y + 1, 26, 0.3);
    if (t > T1 && t < T5) for (let k = 0; k < 10; k++) { const ph = (t * 3 + k / 10) % 1; b.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - ph)) + ')'; b.fillRect(x - 30 - ph * 30, lane - ph * 14 - (k % 3) * 3, 2, 2); }   // 눈가루 꼬리
    A.blit(b, render(o), AX, AY, x, y);
    if (t > T4 && t < T4 + 0.9) A.pop(b, '쿵!', x, lane - 80, (t - T4) / 0.9, '#bfe8ff');
    if (t > T4 + 0.4 && t < T5) { for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; b.fillStyle = '#ffe36b'; b.fillRect(x + Math.cos(a) * 18, y - 70 + Math.sin(a) * 5, 3, 3); } b.font = 'bold 9px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('어지러워…', x, y - 80); }
    A.drops(b, t, T4, x, lane - 10, 30, () => '#ffffff', 1.2, 0.5);
    return t >= T3 && t < T4 + 0.8 ? 999 : y;
  }
  root.EB_BOSSART.BOSS.snowball = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 4. 거대 전갈 (사막) =================
// 특징 5: 마디 꼬리 · 큰 집게 2개 · 다리 8개 · 낮은 자세 · 마디진 등껍질 / 웃긴 점: 자기 꼬리에 찔릴 뻔함
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 190, H = 120, AX = 90, AY = 108;
  // o: curl 꼬리 말림 · strike 0~1 (찌르기) · claw 집게 벌림 · step 다리 걸음 · rise 0~1 (모래 위로) · self 0~1 (제 머리 쪽으로) · eye 'n'|'wide'
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.62, AX, AY), by = AY - 14 + (1 - (o.rise == null ? 1 : o.rise)) * 40;
    if (variant === 'B') { g.disc(95, by, 22, 1, 0, 5); g.disc(70, by - 30, 10, 1, 0, 6); g.disc(120, by - 30, 10, 1, 0, 6); g.disc(95, by - 40, 8, 1, 0, 4); g.shade(-0.5, 1); return g; }   // 정면 3/4: 집게 위로
    if (variant === 'C') { const P = []; for (let k = 0; k < 8; k++) P.push({ x: 120 + k * 0.5, y: by - k * 12 }); g.tube(spline(P, 4), (s) => 7 - s * 3, 2, 4); g.tube([{ x: 60, y: by }, { x: 125, y: by }], () => 12, 1, 5); g.shade(-0.5, 1); return g; }
    // 몸통 (머리 왼쪽 → 배 오른쪽), 낮고 납작
    const body = [{ x: 52, y: by }, { x: 70, y: by - 2 }, { x: 92, y: by - 3 }, { x: 112, y: by - 1 }, { x: 124, y: by + 1 }];
    // 먼 쪽 다리 4개 (어둡게, 몸 뒤)
    for (let k = 0; k < 4; k++) { const hx = 66 + k * 14, ph = (o.step || 0) + k * 1.3 + 0.6, lift = Math.max(0, Math.sin(ph)) * 3; g.tube([{ x: hx, y: by - 2 }, { x: hx - 4 + Math.cos(ph) * 3, y: by - 12 - lift }, { x: hx - 10 + Math.cos(ph) * 5, y: by + 10 - lift * 0.5 }], (s) => 2.2 - s, 9, 1); }
    // 꼬리: 배 끝에서 위로 말려 올라가 머리 위로 (마디 7개, 점점 가늘게)
    const cu = o.curl == null ? 1 : o.curl, st = o.strike || 0, sf = o.self || 0;
    const TP = [{ x: 124, y: by }]; let a = -1.35 - st * 0.4, x = 124, y = by;
    for (let k = 0; k < 7; k++) { const L = 11 - k * 0.5; a -= (0.32 + sf * 0.12) * cu - st * 0.18; x += Math.cos(a) * L; y += Math.sin(a) * L; TP.push({ x, y }); }
    const tail = spline(TP, 4); g.tube(tail, (s) => 8 - s * 4, 2, 3);
    const tip = TP[TP.length - 1], pa = a; const ta = { x: Math.cos(pa), y: Math.sin(pa) }, tn = { x: -ta.y, y: ta.x };
    g.poly([{ x: tip.x + tn.x * 4, y: tip.y + tn.y * 4 }, { x: tip.x - tn.x * 4, y: tip.y - tn.y * 4 }, { x: tip.x + ta.x * 7 - tn.x * 2, y: tip.y + ta.y * 7 - tn.y * 2 }, { x: tip.x + ta.x * 12 + tn.x * 3, y: tip.y + ta.y * 12 + tn.y * 3 }], 8, 9);
    // 몸통
    g.tube(spline(body, 5), (s) => s < 0.15 ? 9 + s * 20 : 12 - (s - 0.15) * 4, 1, 5);
    // 집게 2개: 먼 쪽(어둡게)과 가까운 쪽 — 팔 2마디 + 벌어지는 집게
    [[0, 9, 2], [1, 1, 7]].forEach(([near, mat, z]) => {   // 집게: 어깨 → 팔꿈치 → 손목 → 두툼한 손 + 손가락 2개
      const dy = near ? 4 : -3, dx = near ? 0 : 6, op = (o.claw || 0) * 0.55 + 0.1;
      const sh = { x: 56 + dx, y: by + dy }, el = { x: 46 + dx, y: by - 16 + dy }, wr = { x: 30 + dx, y: by - 24 + dy };
      g.tube([sh, el, wr], (q) => 4.5 - q * 1, mat, z);
      const hd = { x: 18 + dx, y: by - 28 + dy }; g.tube([wr, hd], (q) => 6 + q * 2.5, mat, z);
      const f1 = [{ x: hd.x, y: hd.y - 3 }, { x: hd.x - 9, y: hd.y - 8 - op * 10 }, { x: hd.x - 16, y: hd.y - 6 - op * 12 }];
      const f2 = [{ x: hd.x, y: hd.y + 4 }, { x: hd.x - 9, y: hd.y + 6 + op * 6 }, { x: hd.x - 14, y: hd.y + 2 + op * 8 }];
      g.tube(spline(f1, 3), (q) => 4 - q * 2.8, mat, z); g.tube(spline(f2, 3), (q) => 3.4 - q * 2.4, mat, z);
    });
    // 가까운 쪽 다리 4개
    for (let k = 0; k < 4; k++) { const hx = 70 + k * 14, ph = (o.step || 0) + k * 1.3, lift = Math.max(0, Math.sin(ph)) * 4; g.tube([{ x: hx, y: by + 4 }, { x: hx + 2 + Math.cos(ph) * 3, y: by - 6 - lift }, { x: hx - 4 + Math.cos(ph) * 6, y: by + 14 - lift * 0.6 }], (s) => 2.6 - s * 1.1, 1, 8); }
    g.shade(-0.5, 1); const hh = g.T(50, by - 6); g.head = { x: hh[0], y: hh[1] }; return g;
  }
  const PAL = { 1: ['#5a2e16', '#8a4a26', '#b8723e', '#2a140a'], 2: ['#5a2e16', '#8a4a26', '#c07a44', '#2a140a'], 8: ['#1a0e08', '#2a1a10', '#4a3020', '#0a0604'], 9: ['#3a1c0e', '#5a2e16', '#6e3a1e', '#1a0c06'] };
  function render(o, variant) {
    const g = draw(o, variant);
    const c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => { if ((m === 1 || m === 2) && d >= 2 && Math.abs(((s * (m === 2 ? 7 : 5)) % 1) - 0.5) < 0.06) return PAL[1][0]; return null; });
    if (!g.head) return c; const x = c.getContext('2d'), hx = Math.round(g.head.x), hy = Math.round(g.head.y);
    if (o.eye === 'wide') { [[-3, -4], [3, -4]].forEach(([dx, dy]) => { x.fillStyle = '#fff'; x.fillRect(hx + dx - 2, hy + dy - 2, 5, 5); x.fillStyle = '#1a0e08'; x.fillRect(hx + dx, hy + dy - 1, 2, 2); }); x.fillStyle = '#7fd3ff'; x.fillRect(hx + 8, hy - 10, 2, 3); x.fillRect(hx + 9, hy - 12, 1, 1); }
    else { x.fillStyle = '#1a0e08'; x.fillRect(hx - 4, hy - 5, 2, 2); x.fillRect(hx + 1, hy - 6, 2, 2); x.fillStyle = '#ffd23f'; x.fillRect(hx - 4, hy - 5, 1, 1); x.fillRect(hx + 1, hy - 6, 1, 1); }
    return c;
  }
  const SIL = [{ name: 'A · 옆모습, 꼬리 말아 올림', v: 'A' }, { name: 'B · 정면, 집게 치켜듦', v: 'B' }, { name: 'C · 꼬리 일자로 세움', v: 'C' }];
  // 예고(모래 아래로 무언가 지나감) → 등장(선두 앞에서 솟음) → 준비(꼬리 들고 집게 벌림) → 공격(꼬리로 찍기, 모래 뿌림) → 빈틈(제 꼬리에 찔릴 뻔 "!") → 퇴장(다시 파고듦)
  const T1 = 1.2, T2 = 1.7, T3 = 2.15, T4 = 2.35, T5 = 3.8 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, lead0 = Math.max(...P.ts0.map((q) => q.x)), lead = Math.max(...P.ts.map((q) => q.x)), gyL = P.ts[0].gy, X = lead0 + 120, Y = P.top + 2;
    if (t < T1) { const bx = lerp(lead + 160, X, t / T1); b.fillStyle = 'rgba(170,115,60,.55)'; b.beginPath(); b.ellipse(bx, Y - 2, 16, 4, 0, Math.PI, 0); b.fill(); for (let k = 0; k < 6; k++) { const ph = (t * 3 + k / 6) % 1; b.fillStyle = 'rgba(214,163,97,.9)'; b.fillRect(bx - 10 + k * 4, Y - 4 - ph * 8, 2, 2); } return; }
    let o = { rise: 1, curl: 1, strike: 0, claw: 0.2, step: t * 10, eye: 'n', self: 0 };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); o.rise = f; o.claw = f * 0.5; A.drops(b, t, T1, X, Y - 8, 30, (k) => k % 2 ? '#e3b877' : '#c99a62', 1.4, 0.45); }
    else if (t < T3) { const f = (t - T2) / (T3 - T2); o.curl = 1 + f * 0.25; o.claw = 0.5 + Math.sin(t * 20) * 0.3; o.step = t * 14; }
    else if (t < T4) { const f = (t - T3) / (T4 - T3); o.strike = E.inOut(f); o.curl = 1.25 - f * 0.4; o.claw = 1; }
    else if (t < T5) { const f = (t - T4) / (T5 - T4); o.strike = Math.max(0, 1 - f * 4); o.curl = 0.85 + Math.min(1, f * 2) * 0.55; o.self = Math.min(1, f * 2.5) * (1 - Math.max(0, f - 0.7) * 3); o.eye = f > 0.25 && f < 0.85 ? 'wide' : 'n'; o.claw = 0.3; o.step = t * 4; }
    else { const f = (t - T5) / (T6 - T5); o.rise = 1 - E.inOut(f); o.step = t * 16; o.claw = 0.2; }
    A.shadow(b, X - 10, Y + 1, 44 * Math.max(0.3, o.rise), 0.3); if (t > T3 - 0.1 && t < T4 + 0.15) { b.strokeStyle = 'rgba(255,240,200,.8)'; b.setLineDash([3, 3]); b.beginPath(); b.moveTo(X - 20, Y - 60); b.quadraticCurveTo((X + lead) / 2, Y - 90, lead + 10, gyL - 14); b.stroke(); b.setLineDash([]); }
    b.save(); b.beginPath(); b.rect(-400, -400, 2000, Y + 400); b.clip(); A.blit(b, render(o), AX, AY, X, Y); b.restore();   // 모래 아래는 가려짐
    if (o.rise < 1 && o.rise > 0) { b.fillStyle = '#d6a361'; for (let k = 0; k < 6; k++) b.fillRect(X - 60 + k * 20, Y - 3 - (k % 2) * 2, 22, 5); }
    if (t > T4 && t < T4 + 0.8) { A.drops(b, t, T4, lead + 10, gyL - 10, 40, (k) => k % 2 ? '#e3b877' : '#c99a62', 1.1, 0.5); A.pop(b, '찰싹!', lead + 20, gyL - 60, (t - T4) / 0.8, '#ffd27a'); }
    if (o.eye === 'wide') { A.pop(b, '!!', X - 50, Y - 70, 0.3, '#ff6a2a'); }
    if (t > T5) A.drops(b, t, T5, X, Y - 6, 24, (k) => k % 2 ? '#e3b877' : '#c99a62', 0.9, 0.5);
    return t >= T2 && t < T4 + 0.8 ? 999 : Y;
  }
  root.EB_BOSSART.BOSS.scorpion = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 5. 용암 드래곤 (용암) =================
// 특징 5: S자 목 · 뿔 · 벌어진 턱 · 어깨에서 이어진 날개 뼈대와 막 · 갈라진 피부 속 용암빛 / 웃긴 점: 불을 뿜으려다 재채기
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 200, H = 190, AX = 120, AY = 182;
  // o: rise 0~1 · neck S 굽힘 · jaw 0~1 · wing 0~1 펼침 · puff 가슴 부풀기 · eye 'n'|'squint'|'shy' · head 머리 기울기
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.56, AX, AY), up = (1 - (o.rise == null ? 1 : o.rise)) * 120, nk = o.neck || 0, hd = o.head || 0;
    if (variant === 'B') { g.disc(100, 120 + up, 40, 1, 0, 5); g.disc(100, 60 + up, 22, 1, 0, 6); g.poly([{ x: 40, y: 80 + up }, { x: 100, y: 110 + up }, { x: 160, y: 80 + up }, { x: 100, y: 40 + up }], 2, 3); g.shade(0.6, 1); return g; }
    if (variant === 'C') { const P = []; for (let k = 0; k < 9; k++) P.push({ x: 40 + k * 16, y: 150 + up - Math.sin(k * 0.9) * 20 }); g.tube(spline(P, 4), (s) => 14 - s * 10, 1, 5); g.shade(0.6, 1); return g; }
    // 날개 (뒤): 어깨에서 뼈 3개 + 막
    const sh = { x: 130, y: 150 + up }, wo = o.wing || 0;
    const tips = [[-0.6, 110], [-1.2, 128], [-1.8, 104]].map(([a, L]) => { const aa = a - wo * 0.35; return { x: sh.x + Math.cos(aa) * L * (0.5 + wo * 0.5) + 30, y: sh.y + Math.sin(aa) * L * (0.5 + wo * 0.5) }; });
    g.poly([sh, tips[0], { x: (tips[0].x + tips[1].x) / 2 + 4, y: (tips[0].y + tips[1].y) / 2 + 10 }, tips[1], { x: (tips[1].x + tips[2].x) / 2 + 6, y: (tips[1].y + tips[2].y) / 2 + 12 }, tips[2], { x: sh.x + 40, y: sh.y + 10 }], 2, 1);
    tips.forEach((tp) => g.tube([sh, { x: (sh.x + tp.x) / 2 + 6, y: (sh.y + tp.y) / 2 - 6 }, tp], (s) => 3 - s * 1.8, 3, 2));
    // 몸통(가슴) + S자 목 + 머리
    g.tube([{ x: 150, y: 196 + up }, { x: 135, y: 160 + up }, { x: 118, y: 150 + up }], (s) => 30 - s * 6 + (o.puff || 0) * 6, 1, 5);
    const neck = spline([{ x: 118, y: 150 + up }, { x: 96 + nk * 6, y: 122 + up }, { x: 110 - nk * 10, y: 90 + up }, { x: 92 + nk * 4, y: 62 + up + hd * 6 }], 5);
    g.tube(neck, (s) => 16 - s * 7, 1, 6);
    const h0 = neck[neck.length - 1], ha = Math.PI + 0.25 + hd;   // 머리는 왼쪽(주자 쪽)을 봐요
    const hx = (k) => h0.x + Math.cos(ha) * k, hy = (k) => h0.y + Math.sin(ha) * k;
    g.tube([{ x: h0.x + 8, y: h0.y - 2 }, { x: hx(16), y: hy(16) - 3 }, { x: hx(36), y: hy(36) }], (s) => 15 - s * 7, 1, 8); g.disc(hx(36), hy(36) - 3, 3, 3, 0, 8.5);   // 위턱
    const ja = ha + 0.15 + (o.jaw || 0) * 0.55; g.tube([{ x: h0.x + 2, y: h0.y + 7 }, { x: h0.x + Math.cos(ja) * 32, y: h0.y + 7 + Math.sin(ja) * 32 }], (s) => 8 - s * 4, 1, 7);   // 아래턱
    if ((o.jaw || 0) > 0.2) g.poly([{ x: hx(8), y: hy(8) + 4 }, { x: hx(26), y: hy(26) + 3 }, { x: h0.x + Math.cos(ja) * 22, y: h0.y + 5 + Math.sin(ja) * 22 - 2 }], 4, 7.5);   // 입 안
    [[0, 20, -26], [8, 30, -16]].forEach(([dx, tx, ty]) => { const bx = h0.x + 4 + dx, by = h0.y - 8; g.tube(spline([{ x: bx, y: by }, { x: bx + tx * 0.5, y: by + ty * 0.7 }, { x: bx + tx, y: by + ty }], 3), (q) => 4 - q * 3.5, 5, 9); });   // 뿔 (뒤로 휘어요)
    g.shade(0.55, 1); const e1 = g.T(hx(8), hy(8) - 7); g.eye = { x: e1[0], y: e1[1] }; return g;
  }
  const PAL = { 1: ['#2a1418', '#4a2228', '#6e3236', '#120608'], 2: ['#3a1418', '#6a2026', '#8a3a3a', '#160608'], 3: ['#1a0c10', '#2a1418', '#3a1c20', '#0a0406'], 4: ['#ff6a2a', '#ffb04a', '#ffe08a', null], 5: ['#8a7a6a', '#c8b8a0', '#eee0c8', '#2a1a10'] };
  const hash = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function render(o, variant) {
    const glow = o.glow || 0.5, g = draw(o, variant);
    const c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => { if (m === 1 && d >= 2) { const cr = hash(Math.floor(X / 5), Math.floor(Y / 4)); if (cr < 0.18 && ((X + Y * 2) % 5 === 0 || (X * 2 - Y) % 7 === 0)) return glow > 0.7 ? '#ffd86a' : '#ff6a2a'; } return null; });
    if (!g.eye) return c; const x = c.getContext('2d'), ex = Math.round(g.eye.x), ey = Math.round(g.eye.y);
    if (o.eye === 'squint') { x.fillStyle = '#ffcf3f'; x.fillRect(ex - 3, ey, 6, 1); x.fillRect(ex - 4, ey - 1, 2, 1); }
    else if (o.eye === 'shy') { x.fillStyle = '#ffcf3f'; x.fillRect(ex - 2, ey - 1, 4, 2); x.fillStyle = '#ff8ab3'; x.fillRect(ex - 2, ey + 3, 5, 2); }
    else { x.fillStyle = '#ffcf3f'; x.fillRect(ex - 2, ey - 2, 5, 4); x.fillStyle = '#1a0a08'; x.fillRect(ex, ey - 2, 1, 4); }
    return c;
  }
  const SIL = [{ name: 'A · S자 목 + 날개 반쯤 펼침', v: 'A' }, { name: 'B · 웅크린 정면', v: 'B' }, { name: 'C · 뱀처럼 긴 몸', v: 'C' }];
  // 예고(용암 거품·붉은 빛) → 등장(둑 뒤 용암에서 목이 솟음) → 준비(숨 들이마심, 코 간질) → 공격(재채기와 함께 불덩이 폭발) → 빈틈(민망, 콧김 연기) → 퇴장(용암으로 가라앉음)
  const T1 = 1.2, T2 = 1.8, T3 = 2.5, T4 = 2.6, T5 = 3.9 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, xs = P.ts0.map((q) => q.x), lead = Math.max(...xs), X = lead + 150, Y = P.top + 4, now = Math.max(...P.ts.map((q) => q.x));
    if (t < T1) { for (let k = 0; k < 6; k++) { const ph = (t * 1.5 + k / 6) % 1; b.fillStyle = 'rgba(255,' + (120 + k * 15) + ',60,' + (1 - ph) + ')'; b.beginPath(); b.arc(X - 30 + k * 12, Y - 4 - ph * 10, 2 + ph * 3, 0, 7); b.fill(); } b.fillStyle = 'rgba(255,100,40,' + (0.1 + t * 0.15) + ')'; b.beginPath(); b.ellipse(X, Y, 60, 12, 0, 0, 7); b.fill(); return P.top; }
    let o = { rise: 1, neck: 0, jaw: 0, wing: 0.3, puff: 0, eye: 'n', head: 0, glow: 0.5 };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); o.rise = f; o.neck = Math.sin(t * 6) * 0.3; o.wing = f * 0.6; }
    else if (t < T3) { const f = (t - T2) / (T3 - T2); o.puff = f; o.head = -0.25 * f; o.eye = f > 0.5 ? 'squint' : 'n'; o.jaw = f > 0.6 ? (f - 0.6) * 1.5 : 0; o.wing = 0.6 + f * 0.4; o.glow = 0.5 + f * 0.5; o.neck = -f * 0.4; }
    else if (t < T5) { const f = (t - T3) / (T5 - T3); o.head = 0.35 * Math.exp(-f * 4); o.jaw = f < 0.2 ? 1 : 0.2; o.neck = 0.5 * Math.exp(-f * 3) * Math.cos(f * 18); o.wing = 1 - f * 0.5; o.eye = f > 0.15 ? 'shy' : 'squint'; o.puff = Math.max(0, 1 - f * 6); }
    else { const f = (t - T5) / (T6 - T5); o.rise = 1 - E.inOut(f); o.eye = 'shy'; o.wing = 0.3; }
    A.shadow(b, X, Y, 50, 0.3);
    b.save(); b.beginPath(); b.rect(-400, -400, 2000, Y + 400); b.clip(); A.blit(b, render(o), AX, AY, X, Y); b.restore();
    if (o.rise < 1) { b.fillStyle = '#ff6a2a'; for (let k = 0; k < 8; k++) b.fillRect(X - 50 + k * 12, Y - 2 - Math.abs(Math.sin(t * 9 + k)) * 4, 10, 4); }
    const nx = X - 66, ny = Y - 82;   // 코끝 근처 (화면)
    if (t > T2 + 0.35 && t < T3) { const f = (t - T2 - 0.35) / (T3 - T2 - 0.35); A.pop(b, f < 0.5 ? '에…' : '에에…', nx - 10, ny - 16, 0.3, '#ffd86a'); }
    if (t >= T3 && t < T3 + 0.8) { const f = (t - T3) / 0.8; A.pop(b, '에취!!', nx, ny - 20, f, '#ff8a3d');
      const fire = () => { for (let k = 0; k < 26; k++) { const tx = lerp(nx, P.ts.map((q) => q.x)[k % P.ts.length] + 10, Math.min(1, f * 2.2)) + Math.sin(k * 7) * 18 * f, ty = lerp(ny, P.ts[k % P.ts.length].gy - 16, Math.min(1, f * 2.2)) + Math.cos(k * 5) * 12 * f; b.fillStyle = k % 3 === 0 ? '#ffe08a' : k % 3 === 1 ? '#ffb04a' : '#ff5a1f'; b.beginPath(); b.arc(tx, ty, (6 - f * 3) + (k % 4), 0, 7); b.fill(); } };
      A.layer === 'back' ? A.front.push(fire) : fire(); }
    if (t > T3 + 0.4 && t < T5 + 0.3) for (let k = 0; k < 4; k++) { const ph = (t * 1.2 + k / 4) % 1; b.fillStyle = 'rgba(90,80,80,' + (0.5 * (1 - ph)) + ')'; b.beginPath(); b.arc(nx - 4 - ph * 6, ny - ph * 24, 3 + ph * 6, 0, 7); b.fill(); }
    if (t > T3 + 0.6 && t < T5) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#ffd86a'; b.textAlign = 'center'; b.fillText('훌쩍…', X - 20, Y - 140); }
    return t >= T3 && t < T3 + 0.8 ? 999 : P.top;
  }
  root.EB_BOSSART.BOSS.dragon = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 6. 대왕문어 (해저) =================
// 특징 5: 둥근 머리 · 가로로 긴 눈동자 · 굵기가 변하며 휘는 다리 8개 · 빨판 · 물렁한 몸 / 웃긴 점: 자기 다리끼리 꼬임
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 300, H = 220, AX = 200, AY = 200, K = 0.7;
  // o: rise · wave 물결 · reach [{x,y}] 붙잡으러 뻗는 끝(도화지 좌표) · knot 0~1 꼬임 · eye 'n'|'?'|'squint' · squash
  function draw(o, variant) {
    const g = new Grid(W, H).scale(K, AX, AY), up = (1 - (o.rise == null ? 1 : o.rise)) * 110, hx = 200, hy = 120 + up, sq = o.squash || 0;
    if (variant === 'B') { g.disc(hx, hy, 34, 1, 0, 6); for (let k = 0; k < 8; k++) g.tube([{ x: hx - 30 + k * 9, y: hy + 20 }, { x: hx - 40 + k * 11, y: hy + 70 }], () => 5, 1, 5); g.shade(0.3, 1); return g; }
    if (variant === 'C') { g.disc(hx, hy, 40, 1, 0, 6); g.disc(hx, hy + 40, 30, 1, 0, 5); g.shade(0.3, 1); return g; }
    // 다리 8개: 머리 아래에서 시작, 끝으로 갈수록 가늘고 말려요. reach가 있으면 앞쪽 2개가 그쪽으로 뻗어요
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? -1 : 1, base = { x: hx + (k - 3.5) * 7, y: hy + 22 }, ph = (o.wave || 0) + k * 0.8;
      let P;
      const rc = o.reach && o.reach[k === 1 ? 0 : k === 2 ? 1 : -1];
      if (rc) { const mx = (base.x + rc.x) / 2, my = Math.min(base.y, rc.y) - 30; P = [base, { x: mx + Math.sin(ph) * 6, y: my }, { x: rc.x + 10, y: rc.y - 14 }, { x: rc.x, y: rc.y }]; }
      else if ((o.knot || 0) > 0.05 && k >= 1 && k <= 4) { const kn = o.knot, cx = hx - 46, cy = hy + 40; const a = k * 1.5 + (o.wave || 0) * 0.3; P = [base, { x: lerp(base.x - 20, cx + Math.cos(a) * 12, kn), y: lerp(base.y + 30, cy + Math.sin(a) * 10, kn) }, { x: cx + Math.cos(a + 2.6) * 10, y: cy + Math.sin(a + 2.6) * 8 }, { x: cx + Math.cos(a + 4.4) * 16 * kn + (1 - kn) * side * 40, y: cy + 14 }]; }
      else { const spread = side * (16 + Math.abs(k - 3.5) * 12); P = [base, { x: base.x + spread * 0.6 + Math.sin(ph) * 5, y: base.y + 30 }, { x: base.x + spread + Math.sin(ph + 1) * 8, y: base.y + 52 }, { x: base.x + spread * 1.3 + side * 8 + Math.sin(ph + 2) * 6, y: base.y + 46 + Math.cos(ph) * 6 }]; }
      g.tube(spline(P, 5), (s) => 8.5 - s * 7 + Math.sin(s * 9) * 0.6, k % 2 ? 2 : 1, k === 1 || k === 2 ? 7 : 4 - Math.abs(k - 3.5) * 0.3);
    }
    // 머리 (물렁하게 눌림)
    g.tube([{ x: hx + 4, y: hy - 30 - sq * 6 }, { x: hx, y: hy - 6 }, { x: hx - 2, y: hy + 16 }], (s) => 26 + Math.sin(s * Math.PI) * 6 + sq * 4 - s * 6, 1, 6);
    g.shade(0.3, 1); g.eyes = [g.T(hx - 13, hy + 2), g.T(hx + 9, hy + 2)]; return g;
  }
  const PAL = { 1: ['#5a2470', '#8a3fa8', '#b46ad0', '#24082e'], 2: ['#4e1e62', '#7e3698', '#a85ac4', '#24082e'] };
  function render(o, variant) {
    const g = draw(o, variant);
    const c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => { if (m === 2 && s > 0.15 && d === 2 && Math.floor(s * 40) % 3 === 0) return '#f2c6ff'; if (m === 1 && s < 0.6 && d > 4 && ((X * 3 + Y * 5) % 17 === 0)) return '#6e2c88'; return null; });   // 빨판 · 반점 (일부만)
    if (!g.eyes) return c; const x = c.getContext('2d');
    g.eyes.forEach(([ex, ey]) => { ex = Math.round(ex); ey = Math.round(ey); x.fillStyle = '#fff3c8'; x.fillRect(ex - 4, ey - 3, 8, 6); x.fillStyle = '#1a0a1e';
      if (o.eye === '?') { x.fillRect(ex - 1, ey - 2, 2, 2); x.fillRect(ex + 1, ey, 2, 2); }
      else if (o.eye === 'squint') { x.fillRect(ex - 4, ey - 1, 8, 1); }
      else x.fillRect(ex - 3, ey - 1, 6, 2); });   // 가로로 긴 눈동자
    return c;
  }
  const SIL = [{ name: 'A · 둥근 머리 + 휘는 다리 8개', v: 'A' }, { name: 'B · 다리 곧게 내림', v: 'B' }, { name: 'C · 머리만 크게', v: 'C' }];
  // 예고(거품·모래 꿈틀) → 등장(둑 모래에서 머리가 솟음) → 준비(다리 흔들며 노림) → 공격(다리 2개가 둘을 붙잡음) → 빈틈(다리끼리 꼬여 "?") → 퇴장(모래로 쏙)
  const T1 = 1.2, T2 = 1.75, T3 = 2.1, T4 = 2.35, T5 = 3.8 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, X = Math.max(...P.ts0.map((q) => q.x)) + 90, Y = P.top + 4;
    if (t < T1) { for (let k = 0; k < 10; k++) { const ph = (t * 1.3 + k / 10) % 1; b.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - ph)) + ')'; b.beginPath(); b.arc(X - 30 + (k * 23) % 60, Y - ph * 60, 1.5 + (k % 3), 0, 7); b.stroke(); } b.fillStyle = 'rgba(80,40,90,' + (0.1 + t * 0.15) + ')'; b.beginPath(); b.ellipse(X, Y, 40 + Math.sin(t * 10) * 3, 8, 0, 0, 7); b.fill(); return P.top; }
    let o = { rise: 1, wave: t * 3, eye: 'n', knot: 0, squash: 0 };
    const loc = (q) => ({ x: AX + (q.x - X) / (A.PX * K), y: AY + (q.gy - 10 - Y) / (A.PX * K) });
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); o.rise = f; o.squash = Math.sin(f * Math.PI) * 0.5; }
    else if (t < T3) { o.eye = 'squint'; o.wave = t * 7; }
    else if (t < T5) { const f = (t - T3) / (T5 - T3), reachF = Math.min(1, (t - T3) / (T4 - T3)), hold = t < T4 + 0.6; o.eye = hold ? 'squint' : '?';
      if (hold) o.reach = P.ts.slice(0, 2).map((q) => { const L = loc(q), B = { x: 200, y: 150 }; return { x: lerp(B.x, L.x, E.out(reachF)), y: lerp(B.y, L.y, E.out(reachF)) }; });
      else o.knot = Math.min(1, (t - T4 - 0.6) * 3); }
    else { const f = (t - T5) / (T6 - T5); o.rise = 1 - E.inOut(f); o.knot = 1 - f; o.eye = '?'; }
    A.shadow(b, X, Y, 46, 0.3);
    b.save(); if (o.rise < 1) { b.beginPath(); b.rect(-400, -400, 2000, Y + 400); b.clip(); } A.blit(b, render(o), AX, AY, X, Y); b.restore();
    if (o.rise < 1) { b.fillStyle = '#e6d3a0'; for (let k = 0; k < 6; k++) b.fillRect(X - 40 + k * 14, Y - 2 - (k % 2) * 2, 14, 4); }
    if (t > T4 - 0.05 && t < T4 + 0.7) P.ts.slice(0, 2).forEach((q) => A.pop(b, '꽉!', q.x + 4, q.gy - 44, (t - T4) / 0.7, '#f2c6ff'));
    if (o.knot > 0.3 && t < T5 + 0.3) { b.font = 'bold 12px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('??', X - 10, Y - 150 + Math.sin(t * 6) * 2); }
    return t >= T3 && t < T4 + 0.6 ? 999 : P.top;
  }
  root.EB_BOSSART.BOSS.octopus = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 7. 구름고래 (하늘섬) =================
// 특징 5: 거대한 머리 · 배의 주름 · 긴 가슴지느러미 · 구름으로 흩어지는 꼬리 · 작은 눈 / 웃긴 점: 코 골며 잠꼬대
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 260, H = 130, AX = 130, AY = 65;
  // o: bend 몸 굽이 · fin 지느러미 · puff 숨 부풀기 · mouth 0~1 하품 · fade 꼬리 흩어짐
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.8, AX, AY), bd = o.bend || 0, pf = o.puff || 0;
    if (variant === 'B') { g.disc(130, 65, 44, 1, 0, 5); g.shade(-0.4, 1); return g; }
    if (variant === 'C') { g.tube([{ x: 40, y: 65 }, { x: 220, y: 65 }], () => 20, 1, 5); g.shade(-0.4, 1); return g; }
    // 몸: 머리(왼쪽, 거대) → 꼬리(오른쪽)
    const sp = spline([{ x: 52, y: 62 }, { x: 100, y: 64 + bd * 4 }, { x: 150, y: 62 - bd * 4 }, { x: 196, y: 58 + bd * 6 }, { x: 226, y: 52 - bd * 8 }], 6);
    g.tube(sp, (s) => (s < 0.4 ? 30 + pf * 5 - s * 4 : 28.4 + pf * 5 - (s - 0.4) * 42) , 1, 5);
    // 꼬리지느러미 (구름처럼 흩어짐은 fx/그리기에서)
    const e = sp[sp.length - 1]; g.poly([{ x: e.x - 4, y: e.y }, { x: e.x + 20, y: e.y - 20 - bd * 6 }, { x: e.x + 14, y: e.y - 2 }, { x: e.x + 22, y: e.y + 14 - bd * 4 }], 3, 4);
    // 가슴지느러미 (길게, 천천히 노 젓기)
    const fp = sp[Math.round(sp.length * 0.32)], fa = 2.0 + Math.sin(o.fin || 0) * 0.35;
    g.tube(spline([{ x: fp.x, y: fp.y + 18 }, { x: fp.x + Math.cos(fa) * 20 + 12, y: fp.y + 18 + Math.sin(fa) * 20 }, { x: fp.x + Math.cos(fa) * 38 + 26, y: fp.y + 18 + Math.sin(fa) * 34 }], 4), (s) => 7 - s * 5, 2, 7);
    // 입 (하품이면 크게)
    const mo = o.mouth || 0; if (mo > 0.05) g.poly([{ x: 26, y: 64 }, { x: 74, y: 66 }, { x: 64, y: 66 + mo * 18 }, { x: 30, y: 66 + mo * 12 }], 4, 8);
    g.shade(-0.4, 1); g.eye = g.T(68, 54); return g;
  }
  const PAL = { 1: ['#8fa6cf', '#c9d8f2', '#eef4ff', '#4a5a86'], 2: ['#8fa6cf', '#b9cae9', '#e0ebff', '#4a5a86'], 3: ['#a9bde0', '#d6e2f6', '#ffffff', '#5a6a96'], 4: ['#5a3a5e', '#7a4a6e', '#9a5a7e', '#3a2a4a'] };
  function render(o, variant) {
    const g = draw(o, variant);
    const c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => { if (m === 1 && v < -0.35 && s < 0.55 && (Math.floor(v * 30) % 3 === 0)) return '#a8bce2'; if (m === 1 && s > 0.75 && ((X * 7 + Y * 3) % 5 === 0) && (o.fade || 0) > 0.3) return null; return null; });   // 배 주름
    if (!g.eye) return c; const x = c.getContext('2d'), [ex, ey] = g.eye.map(Math.round);
    x.fillStyle = '#3a4a6e'; if (o.sleep !== false) { x.fillRect(ex - 3, ey, 6, 1); x.fillRect(ex - 4, ey - 1, 1, 1); x.fillRect(ex + 3, ey - 1, 1, 1); } else { x.fillRect(ex - 1, ey - 1, 3, 3); }
    return c;
  }
  const SIL = [{ name: 'A · 긴 몸 + 큰 머리 + 긴 지느러미', v: 'A' }, { name: 'B · 동그란 구름', v: 'B' }, { name: 'C · 막대 모양', v: 'C' }];
  // 예고(거대한 그림자가 트랙을 덮음 · zzz) → 등장(오른쪽 하늘에서 둥실) → 준비(숨을 크게 들이마심) → 공격(하품 바람 → 꼴찌 둘이 날아감) → 빈틈(코 골며 잠꼬대) → 퇴장(왼쪽으로 흘러가며 꼬리가 구름으로)
  const T1 = 1.2, T2 = 2.0, T3 = 2.35, T4 = 2.5, T5 = 3.9 + 4.5, T6 = 4.9 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, cx = 240, cy = 70;
    const sh = (a, x) => { b.fillStyle = 'rgba(60,80,130,' + a + ')'; b.beginPath(); b.ellipse(x, P.top + 40, 150, 26, 0, 0, 7); b.fill(); };
    if (t < T1) { sh(0.05 + t * 0.1, 480 - t * 80); b.font = 'bold 12px sans-serif'; b.fillStyle = 'rgba(255,255,255,.9)'; b.textAlign = 'center'; b.fillText('z  Z  z', 400, 40 + Math.sin(t * 3) * 4); return 0; }
    let x, y = cy + Math.sin(t * 1.6) * 4, o = { bend: Math.sin(t * 1.2) * 0.6, fin: t * 2.2, puff: 0, mouth: 0, sleep: true, fade: 0 };
    if (t < T2) { x = lerp(560, cx, E.out((t - T1) / (T2 - T1))); }
    else if (t < T3) { x = cx; o.puff = (t - T2) / (T3 - T2); }
    else if (t < T5) { x = cx; const f = (t - T3) / (T5 - T3); o.mouth = Math.max(0, Math.sin(Math.min(1, f * 3) * Math.PI)); o.puff = Math.max(0, 1 - f * 3); }
    else { const f = (t - T5) / (T6 - T5); x = lerp(cx, -160, E.inOut(f)); o.fade = f; }
    sh(0.18, x);
    A.blit(b, render(o), AX, AY, x, y);
    if (o.fade > 0) for (let k = 0; k < 10; k++) { b.fillStyle = 'rgba(255,255,255,' + (0.9 - o.fade * 0.6) + ')'; b.beginPath(); b.arc(x + 150 + k * 9 + o.fade * 40, y - 10 + Math.sin(k + t) * 8, 6 + k, 0, 7); b.fill(); }
    // 하품 바람: 꼴찌 둘 뒤에서 앞으로 밀어줌
    if (t > T3 && t < T4 + 2.6) { const f = (t - T3) / (T4 + 2.6 - T3); const wind = () => { P.ts.forEach((q) => { for (let k = 0; k < 6; k++) { const x0 = q.x - 70 + ((f * 260 + k * 17) % 90); b.strokeStyle = 'rgba(255,255,255,.9)'; b.beginPath(); b.moveTo(x0, q.gy - 6 - k * 5); b.quadraticCurveTo(x0 + 10, q.gy - 9 - k * 5, x0 + 22, q.gy - 6 - k * 5); b.stroke(); } }); }; A.layer === 'back' ? A.front.push(wind) : wind(); }
    if (t > T3 && t < T3 + 0.8) A.pop(b, '하아암~', x - 120, y - 10, (t - T3) / 0.8, '#ffffff');
    if (t > T4 + 0.8 && t < T5 + 0.2) { const r = 4 + Math.abs(Math.sin(t * 2.5)) * 8; b.strokeStyle = 'rgba(200,230,255,.9)'; b.fillStyle = 'rgba(220,240,255,.5)'; b.beginPath(); b.arc(x - 112, y + 6, r, 0, 7); b.fill(); b.stroke(); b.font = 'bold 9px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('음냐… 정어리 한 마리만…', x - 40, y - 52); }
    return 0;
  }
  root.EB_BOSSART.BOSS.whale = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 8. 폭주 회전목마 (유령 놀이공원) =================
// 특징 5: 벗겨진 페인트 · 금색 기둥 · 줄지어 뛰는 목마 · 흔들리는 지붕 · 바퀴 달린 받침 / 웃긴 점: 목마들이 서로 앞서려고 싸움
(function (root) {
  const A = root.EB_BOSSART, { Grid } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 150, H = 150, AX = 75, AY = 140;
  const hash = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function horse(g, x, y, mat, z, flip, kick) {   // 목마: 머리·목·몸·다리 (옆모습, 앞다리 들기)
    const f = flip ? -1 : 1, P = (pts) => pts.map(([a, b]) => ({ x: x + a * f, y: y + b }));
    g.poly(P([[-10, -2], [8, -4], [11, 3], [-9, 4]]), mat, z);   // 몸
    g.poly(P([[6, -3], [10, -12], [15, -14], [17, -10], [12, -8], [10, 0]]), mat, z + 0.1);   // 목·머리
    g.poly(P([[10, -12], [9, -16], [12, -13]]), mat, z + 0.2);   // 귀
    g.line(x + f * 8, y + 3, x + f * (12 + kick * 4), y + 9 - kick * 5, mat, z); g.line(x + f * 5, y + 3, x + f * (8 + kick * 3), y + 10 - kick * 4, mat, z);   // 앞다리
    g.line(x - f * 7, y + 3, x - f * 9, y + 10, mat, z); g.line(x - f * 4, y + 3, x - f * 5, y + 10, mat, z);   // 뒷다리
    g.poly(P([[-10, -2], [-16, 2], [-14, 6], [-9, 2]]), 5, z);   // 꼬리
  }
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.82, AX, AY), sw = o.sway || 0, rt = o.spin || 0;
    if (variant === 'B') { g.poly(A.pts([[20, 130], [130, 130], [120, 50], [30, 50]]), 1, 5); g.shade(0.2, 1); return g; }
    if (variant === 'C') { g.disc(75, 90, 50, 1, 0, 5); g.shade(0.2, 1); return g; }
    // 받침 (타원 덱) + 바퀴
    g.poly(A.pts([[14, 120], [30, 114], [120, 114], [136, 120], [120, 128], [30, 128]]), 2, 3);
    [[34, 132], [116, 132]].forEach(([x, y]) => { g.disc(x, y, 6, 6, 0, 4); g.line(x, y, x + Math.cos(o.wheel || 0) * 4, y + Math.sin(o.wheel || 0) * 4, 7, 4.5); });
    // 기둥과 목마 3마리 (돌면서 위아래로 뜀) — 뒤쪽은 어둡게
    for (let k = 0; k < 4; k++) { const a = rt + k * Math.PI / 2, px = 75 + Math.cos(a) * 46, front = Math.sin(a) > 0, py = 92 + Math.sin(rt * 3 + k * 1.7 + (o.fight || 0) * Math.sin(k * 5 + rt * 8) * 2) * 6 + (o.pop === k ? -(o.popT || 0) * 30 : 0);
      g.line(px, 44, px, 114, front ? 3 : 8, front ? 6 : 2); horse(g, px, py, front ? 4 : 9, front ? 7 : 2.5, Math.cos(a) < 0, Math.sin(rt * 6 + k) * 0.5 + 0.5); }
    g.line(75, 40, 75, 114, 3, 3);   // 가운데 기둥
    // 지붕 (흔들림, 물결 테두리)
    const R = A.rotAll(A.pts([[10, 46], [75, 18], [140, 46]]), sw, 75, 46); g.poly(R, 1, 8);
    for (let k = 0; k < 9; k++) { const p = A.rot({ x: 14 + k * 15, y: 48 }, sw, 75, 46); g.disc(p.x, p.y, 7.5, k % 2 ? 5 : 1, 0, 7.9); }
    const tp = A.rot({ x: 75, y: 14 }, sw, 75, 46); g.disc(tp.x, tp.y, 4, 3, 0, 9);
    g.shade(0.2, 1); return g;
  }
  const PAL = { 1: ['#5a3a70', '#7a5aa0', '#a080c8', '#1a1028'], 2: ['#3a3050', '#4a3f6a', '#6a5f8a', '#1a1028'], 3: ['#a8781e', '#d9a83a', '#ffe08a', '#3a2a10'], 4: ['#c9b0c0', '#efe0e8', '#ffffff', '#2a1a28'], 5: ['#a84060', '#d96a8a', '#ff9ab8', '#2a1020'], 6: ['#1a1424', '#2a2034', '#3a2e48', null], 7: ['#888', '#aaa', '#ccc', null], 8: ['#6a5020', '#8a6a30', '#a88040', null], 9: ['#7a6a80', '#9a8aa0', '#b0a0b8', '#1a1028'] };
  function render(o, variant) { return draw(o, variant).toCanvas(PAL, (i, X, Y, m, t, s, v, d) => (m === 1 || m === 4) && d >= 2 && hash(Math.floor(X / 3), Math.floor(Y / 3)) < 0.12 ? '#8a7a90' : null); }   // 벗겨진 페인트
  const SIL = [{ name: 'A · 지붕 + 기둥 + 목마', v: 'A' }, { name: 'B · 상자형 가판대', v: 'B' }, { name: 'C · 둥근 덩어리', v: 'C' }];
  // 예고(으스스한 음표 · 깜빡이는 불빛) → 등장(오른쪽 둑으로 굴러옴) → 준비(빙글빙글 빨라짐) → 공격(대상 레인으로 돌진) → 빈틈(목마끼리 싸우다 하나 튕겨 나감) → 퇴장(삐걱대며 굴러 나감)
  const T1 = 1.2, T2 = 1.8, T3 = 2.15, T4 = 2.35, T5 = 3.8 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, tg = P.ts[0], lane = tg.gy, stop = P.ts0[0].x + 90;
    if (t < T1) { for (let k = 0; k < 4; k++) { const ph = (t * 0.9 + k / 4) % 1; b.fillStyle = 'rgba(220,200,255,' + (1 - ph) + ')'; b.font = '10px sans-serif'; b.fillText(k % 2 ? '♪' : '♫', stop + 40 + k * 14, P.top - 20 - ph * 40); } return P.top; }
    let x, y = P.top + 4, o = { spin: t * 2, sway: Math.sin(t * 4) * 0.06, wheel: -t * 10, fight: 0 };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); x = lerp(stop + 220, stop, f); }
    else if (t < T3) { x = stop; o.spin = t * 6; o.sway = Math.sin(t * 12) * 0.12; }
    else if (t < T4) { const f = E.inOut((t - T3) / (T4 - T3)); x = lerp(stop, tg.x + 24, f); y = lerp(P.top + 4, lane + 4, f); o.spin = t * 8; }
    else if (t < T5) { const f = (t - T4) / (T5 - T4); x = tg.x + 24 + Math.sin(Math.min(1, f * 4) * Math.PI) * 6; y = lerp(lane + 4, P.top + 4, Math.min(1, f * 3)); o.spin = 2.35 * 8 + f * 1.5; o.sway = Math.sin(t * 9) * 0.15 * (1 - f); o.fight = 1; o.pop = 1; o.popT = Math.max(0, Math.min(1, (f - 0.4) * 3)); }
    else { const f = (t - T5) / (T6 - T5); x = lerp(tg.x + 24, tg.x - 220, E.inOut(f)); o.spin = t * 3; o.sway = Math.sin(t * 7) * 0.1; }
    A.shadow(b, x, y, 50, 0.3); A.blit(b, render(o), AX, AY, x, y);
    if (t > T4 && t < T4 + 0.8) A.pop(b, '쾅!', tg.x, lane - 50, (t - T4) / 0.8, '#ff7ab8');
    if (t > T4 + 0.6 && t < T5) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('내가 먼저야! 히힝!', x, y - 120); }
    return t >= T3 && t < T4 + 0.5 ? 999 : y;
  }
  root.EB_BOSSART.BOSS.carousel = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 9. 고장 난 탐사 로버 (달) =================
// 특징 5: 바퀴 6개 · 긴 카메라 목 · 태양광 판 · 흔들리는 안테나 · 상자 몸통 / 웃긴 점: 경기 중에 기념사진을 찍음
(function (root) {
  const A = root.EB_BOSSART, { Grid } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 140, H = 110, AX = 70, AY = 100;
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.85, AX, AY), nk = o.neck == null ? 0.5 : o.neck, tl = o.tilt || 0, R = (P) => A.rotAll(A.pts(P), tl, AX, AY);
    if (variant === 'B') { g.poly(R([[30, 96], [110, 96], [110, 60], [30, 60]]), 1, 5); g.shade(-0.5, 1); return g; }
    if (variant === 'C') { g.disc(70, 70, 26, 1, 0, 5); g.line(70, 44, 70, 20, 2, 5); g.shade(-0.5, 1); return g; }
    // 태양광 판 (뒤, 위로 펼침)
    g.poly(R([[22, 62], [52, 58], [48, 46], [16, 50]]), 4, 2);
    // 몸통 상자
    g.poly(R([[30, 86], [108, 86], [112, 70], [104, 60], [36, 60], [28, 70]]), 1, 5);
    g.poly(R([[40, 72], [64, 72], [64, 80], [40, 80]]), 5, 5.5);   // 노란 판
    // 서스펜션 + 바퀴 6개 (튀는 높이 따로)
    for (let k = 0; k < 3; k++) { const x = 38 + k * 32, bump = Math.sin((o.bounce || 0) + k * 1.4) * (o.bAmp || 0); const c = A.rot({ x, y: 96 + bump }, tl, AX, AY), top = A.rot({ x, y: 86 }, tl, AX, AY); g.line(top.x, top.y, c.x, c.y, 2, 4); g.disc(c.x, c.y, 6.5, 6, 0, 6); const a = (o.wheel || 0) + k; g.line(c.x, c.y, c.x + Math.cos(a) * 4, c.y + Math.sin(a) * 4, 7, 6.5); }
    // 카메라 목 (용수철처럼 늘어남) + 카메라 머리
    const nb = A.rot({ x: 96, y: 60 }, tl, AX, AY), ang = -1.35 + (o.look || 0) * 0.9, L = 14 + nk * 26, nh = { x: nb.x + Math.cos(ang) * L, y: nb.y + Math.sin(ang) * L };
    g.tube([nb, { x: (nb.x + nh.x) / 2 + 2, y: (nb.y + nh.y) / 2 }, nh], () => 2.2, 2, 7);
    g.poly([{ x: nh.x - 8, y: nh.y - 6 }, { x: nh.x + 6, y: nh.y - 6 }, { x: nh.x + 8, y: nh.y + 5 }, { x: nh.x - 8, y: nh.y + 5 }], 1, 8);
    g.disc(nh.x - 9, nh.y, 3.5, 3, 0, 8.5);   // 렌즈 (왼쪽, 주자를 봄)
    // 안테나 (흔들림)
    const ab = A.rot({ x: 44, y: 60 }, tl, AX, AY), aw = Math.sin(o.ant || 0) * 6; g.line(ab.x, ab.y, ab.x + aw, ab.y - 24, 2, 3); g.disc(ab.x + aw, ab.y - 25, 2.2, 8, 0, 3);
    g.shade(-0.5, 1); g.lens = { x: nh.x - 9, y: nh.y }; return g;
  }
  const PAL = { 1: ['#a8adb8', '#d9dce4', '#f4f6fa', '#2a2e38'], 2: ['#5a5e6c', '#7a7e8a', '#9a9eaa', '#1a1c24'], 3: ['#1a2a4a', '#2f6fd0', '#9ad1ff', '#0a1020'], 4: ['#1a2a5a', '#2b4a8a', '#4a6ab0', '#0a1020'], 5: ['#c98a1a', '#ffd23f', '#fff09a', '#3a2a10'], 6: ['#2a2e38', '#3a3e4a', '#5a5e6c', '#0a0c10'], 7: ['#888', '#aaa', '#ccc', null], 8: ['#ff3b5c', '#ff3b5c', '#ff8a9a', null] };
  function render(o, variant) { const g = draw(o, variant); return g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => m === 4 && (X % 5 === 0 || Y % 4 === 0) ? '#6a8ad0' : null); }
  const SIL = [{ name: 'A · 바퀴 6개 + 긴 카메라 목', v: 'A' }, { name: 'B · 상자 차', v: 'B' }, { name: 'C · 공 + 안테나', v: 'C' }];
  // 예고(삐-리리 통신음 · 먼지) → 등장(오른쪽에서 통통 튀며 옴) → 준비(카메라 목을 쭉 뺌) → 공격(선두 눈앞에서 플래시 "찰칵!") → 빈틈(사진 출력, 바퀴 헛돎) → 퇴장(저중력으로 통통 튀며 떠남)
  const T1 = 1.2, T2 = 1.85, T3 = 2.2, T4 = 2.35, T5 = 3.8 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, tg = P.ts[0], X0 = P.ts0[0].x + 120;
    if (t < T1) { if (Math.floor(t * 5) % 2) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#5dff9a'; b.textAlign = 'center'; b.fillText('삐-리리…', X0 + 40, P.top - 24); } for (let k = 0; k < 5; k++) { b.fillStyle = 'rgba(220,224,232,.6)'; b.fillRect(X0 + 60 + k * 10 + Math.sin(t * 30 + k) * 2, P.top - 2 - (k % 2) * 2, 4, 2); } return P.top; }
    let x = X0, y = P.top + 4, o = { wheel: -t * 9, bounce: t * 12, bAmp: 2, ant: t * 6, neck: 0.3, look: 0, tilt: 0 };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); x = lerp(X0 + 200, X0, f); y -= Math.abs(Math.sin(f * 9)) * 8 * (1 - f); o.tilt = Math.sin(t * 9) * 0.05; }
    else if (t < T3) { const f = (t - T2) / (T3 - T2); o.neck = 0.3 + f * 0.9; o.look = -0.5 * f; o.bAmp = 0.5; }
    else if (t < T5) { const f = (t - T3) / (T5 - T3); o.neck = 1.2 + Math.sin(t * 8) * 0.08; o.look = -0.6; o.wheel = t * 30; o.bAmp = 1; }
    else { const f = (t - T5) / (T6 - T5); x = lerp(X0, X0 + 260, E.inOut(f)); y -= Math.abs(Math.sin(f * 7)) * 22; o.tilt = 0.12; o.neck = 0.4; }
    A.shadow(b, x, P.top + 4, 34, 0.3); A.blit(b, render(o), AX, AY, x, y);
    if (t > T3 + 0.05 && t < T4 + 0.5) { const f = (t - T3) / (T4 + 0.5 - T3), fl = () => { b.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - f)) + ')'; b.beginPath(); b.arc(tg.x + 6, tg.gy - 16, 26 + f * 40, 0, 7); b.fill(); }; A.layer === 'back' ? A.front.push(fl) : fl(); A.pop(b, '찰칵!', tg.x + 10, tg.gy - 50, f, '#ffffff'); }
    if (t > T4 + 0.5 && t < T5 + 0.3) { const f = Math.min(1, (t - T4 - 0.5) / 0.5); const px = x - 50, py = y - 70 - f * 10; b.save(); b.translate(px, py); b.rotate(-0.15); b.fillStyle = '#fff'; b.fillRect(-16, -12, 32, 28); b.fillStyle = '#1a1c24'; b.fillRect(-13, -9, 26, 18); b.fillStyle = '#ffd23f'; b.fillRect(-4, -2, 8, 7); b.fillStyle = '#fff'; b.fillRect(-1, 0, 2, 2); b.font = '6px sans-serif'; b.textAlign = 'center'; b.fillStyle = '#2b2622'; b.fillText('기념샷 ✌', 0, 14); b.restore(); }
    return t >= T3 && t < T4 + 0.5 ? 999 : P.top + 4;
  }
  root.EB_BOSSART.BOSS.rover = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 10. 거대 푸딩 (과자 왕국) =================
// 특징 5: 캐러멜 윗면 · 반투명한 몸 · 접시 · 작은 눈 · 흘러내리는 캐러멜 / 웃긴 점: 멈춰도 한참 출렁거림
(function (root) {
  const A = root.EB_BOSSART, { Grid } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 150, H = 140, AX = 75, AY = 128;
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.85, AX, AY), wb = o.wob || 0, sk = o.skew || 0, sq = o.squash || 0;
    if (variant === 'B') { g.disc(75, 90, 40, 1, 0, 5); g.shade(-0.3, 1); return g; }
    if (variant === 'C') { g.poly(A.pts([[30, 128], [120, 128], [120, 40], [30, 40]]), 1, 5); g.shade(-0.3, 1); return g; }
    // 접시
    g.poly(A.pts([[14, 128], [136, 128], [126, 134], [24, 134]]), 3, 3);
    // 몸: 아래 넓고 위 좁은 사다리꼴 — 출렁임은 윗부분이 더 크게(한 박자 늦게)
    const h = 70 * (1 - sq * 0.35), top = 126 - h, tw = 34 * (1 + sq * 0.3) * (1 - wb * 0.15), bw = 52 * (1 + sq * 0.25);
    const P = []; for (let k = 0; k <= 10; k++) { const f = k / 10, y = 126 - h * f, w = lerp(bw, tw, f) * (1 + Math.sin(f * Math.PI) * 0.06), off = sk * f * f * 14 + wb * Math.sin(f * 3) * 4; P.push({ x: 75 - w + off, y }); } for (let k = 10; k >= 0; k--) { const f = k / 10, y = 126 - h * f, w = lerp(bw, tw, f) * (1 + Math.sin(f * Math.PI) * 0.06), off = sk * f * f * 14 + wb * Math.sin(f * 3) * 4; P.push({ x: 75 + w + off, y }); }
    g.poly(P, 1, 5);
    // 캐러멜 윗면 + 흘러내림
    const tx = 75 + sk * 14; g.poly([{ x: tx - tw - 1, y: top + 2 }, { x: tx + tw + 1, y: top + 2 }, { x: tx + tw - 2, y: top + 10 }, { x: tx - tw + 2, y: top + 10 }], 2, 6);
    [[-20, 12], [-4, 18], [14, 9], [26, 14]].forEach(([dx, L]) => g.tube([{ x: tx + dx, y: top + 6 }, { x: tx + dx * 1.05, y: top + 6 + L * (1 + wb * 0.2) }], (s) => 3 - s * 1.2, 2, 6.5));
    g.disc(tx, top - 4, 5, 4, 0, 7);   // 체리
    g.shade(-0.3, 1); g.eyes = [g.T(tx - 10, top + 26), g.T(tx + 10, top + 26)]; g.mouth = g.T(tx, top + 34); return g;
  }
  const PAL = { 1: ['#e3a84a', '#ffd27a', '#fff0b8', '#6a3a10'], 2: ['#5a2a0e', '#7a3e1e', '#a85a2a', '#2a1406'], 3: ['#c9c2d6', '#f4f0fa', '#ffffff', '#5a5a70'], 4: ['#a8202a', '#e5484d', '#ff8a8a', '#3a0a0a'] };
  function render(o, variant) {
    const g = draw(o, variant), c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => m === 1 && d >= 3 && d <= 4 && t === 2 ? '#fff6d0' : null);
    if (!g.eyes) return c; const x = c.getContext('2d');
    g.eyes.forEach(([ex, ey]) => { ex = Math.round(ex); ey = Math.round(ey); x.fillStyle = '#3a1a0a'; if (o.eye === 'happy') { x.fillRect(ex - 2, ey, 1, 1); x.fillRect(ex - 1, ey - 1, 2, 1); x.fillRect(ex + 1, ey, 1, 1); } else { x.fillRect(ex - 1, ey - 1, 3, 3); x.fillStyle = '#fff'; x.fillRect(ex - 1, ey - 1, 1, 1); } });
    const [mx, my] = g.mouth.map(Math.round); x.fillStyle = '#3a1a0a'; x.fillRect(mx - 2, my, 5, 1); x.fillStyle = '#ff8ab3'; x.fillRect(mx - 14, my - 3, 4, 2); x.fillRect(mx + 11, my - 3, 4, 2);
    return c;
  }
  const SIL = [{ name: 'A · 접시 위 사다리꼴 + 흘러내린 캐러멜', v: 'A' }, { name: 'B · 동그란 젤리', v: 'B' }, { name: 'C · 네모 케이크', v: 'C' }];
  // 예고(그림자가 커짐 · 휘이잉) → 등장(하늘에서 떨어짐) → 준비(떨어지며 늘어남) → 공격(중간 그룹 위로 철퍽, 납작) → 빈틈(멈춰도 계속 출렁출렁) → 퇴장(통 튀어 하늘로)
  const T1 = 1.2, T2 = 1.9, T3 = 2.15, T4 = 2.3, T5 = 3.9 + 4.5, T6 = 4.8 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, xs = P.ts.map((q) => q.x), cx = xs.reduce((a, c) => a + c, 0) / xs.length + 10, ly = Math.max(...P.ts.map((q) => q.gy)) + 4;
    if (t < T1) { A.shadow(b, cx, ly, 10 + t * 30, 0.1 + t * 0.15); b.font = 'bold 9px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('휘이잉~', cx, 40 + t * 20); return 0; }
    let y, o = { wob: 0, skew: 0, squash: 0, eye: 'n' };
    if (t < T4) { const f = (t - T1) / (T4 - T1); y = lerp(-60, ly, f * f); o.squash = -0.25 * f; }
    else if (t < T5) { const f = (t - T4) / (T5 - T4), dec = Math.exp(-f * 1.2); y = ly; o.squash = Math.max(0, 0.7 - f * 6) + Math.sin(f * 28) * 0.12 * dec; o.wob = Math.sin(f * 30) * dec; o.skew = Math.sin(f * 30 - 0.6) * 0.6 * dec; o.eye = f > 0.3 ? 'happy' : 'n'; }
    else { const f = (t - T5) / (T6 - T5); y = ly - Math.sin(Math.min(1, f * 1.2) * Math.PI * 0.5) * 300; o.squash = f < 0.15 ? 0.5 : -0.2; o.wob = Math.sin(t * 20) * 0.5; o.eye = 'happy'; }
    A.shadow(b, cx, ly, 50, 0.3);
    b.save(); b.globalAlpha = 0.9; A.blit(b, render(o), AX, AY, cx, y); b.restore();
    if (t > T4 && t < T4 + 0.8) A.pop(b, '철퍽!', cx, ly - 90, (t - T4) / 0.8, '#ffd27a');
    if (t > T4 + 0.8 && t < T5) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText('출렁~ 출렁~', cx, ly - 110 + Math.sin(t * 8) * 3); }
    return t >= T3 && t < T4 + 0.8 ? 999 : (t >= T5 ? 0 : ly);
  }
  root.EB_BOSSART.BOSS.pudding = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 11. 이끼 거북 (버섯 숲) =================
// 특징 5: 숲이 자란 등껍질 · 주름진 목 · 굵은 다리 · 졸린 눈 · 등의 빛나는 버섯 / 웃긴 점: 너무 느려서 모두가 기다려줌
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 170, H = 130, AX = 85, AY = 120;
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.8, AX, AY), st = o.step || 0, nk = o.neck || 0;
    if (variant === 'B') { g.disc(85, 90, 40, 1, 0, 5); g.shade(0.4, 1); return g; }
    if (variant === 'C') { g.poly(A.pts([[20, 120], [150, 120], [130, 70], [40, 70]]), 1, 5); g.shade(0.4, 1); return g; }
    // 다리 4개 (굵게, 번갈아 들어 올림)
    [[50, 0], [70, 1.6], [104, 3.1], [122, 4.7]].forEach(([x, ph], k) => { const lift = Math.max(0, Math.sin(st + ph)) * 5, far = k % 2; g.tube([{ x, y: 100 }, { x: x - 2, y: 118 - lift }], () => 8, far ? 6 : 2, far ? 2 : 6); g.disc(x - 2, 119 - lift, 7, far ? 6 : 2, 0, far ? 2 : 6); });
    // 등껍질 (반원 돔) + 가장자리 판
    const D = []; for (let k = 0; k <= 16; k++) { const a = Math.PI + k / 16 * Math.PI; D.push({ x: 86 + Math.cos(a) * 54, y: 104 + Math.sin(a) * 44 }); } g.poly(D, 1, 5);
    g.tube([{ x: 30, y: 104 }, { x: 142, y: 104 }], () => 5, 3, 5.5);
    // 목 (주름) + 머리 (왼쪽)
    const neck = spline([{ x: 40, y: 98 }, { x: 26 - nk * 6, y: 92 - nk * 4 }, { x: 14 - nk * 12, y: 90 - nk * 6 }], 4); g.tube(neck, (s) => 9 - s * 2, 2, 7);
    const h = neck[neck.length - 1]; g.tube([{ x: h.x + 4, y: h.y }, { x: h.x - 10, y: h.y + 2 }], (s) => 10 - s * 3, 2, 8);
    // 등 위의 숲: 나무 두 그루 · 빛나는 버섯 · 풀
    [[70, 12, 4], [104, 16, 5]].forEach(([x, hh, z]) => { g.tube([{ x, y: 66 }, { x, y: 66 - hh }], () => 2, 4, 6); for (let k = 0; k < 3; k++) g.disc(x + (k - 1) * 6, 66 - hh - 4 - (k % 2) * 4, 7, 5, 0, 6.5); });
    [[56, 74, 6], [88, 62, 7], [120, 76, 8]].forEach(([x, y, mm]) => { g.tube([{ x, y }, { x, y: y - 6 }], () => 1.5, 9, 7); const P2 = []; for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI; P2.push({ x: x + Math.cos(a) * 6, y: y - 6 + Math.sin(a) * 5 }); } g.poly(P2, 10 + (mm % 3), 7.2); });
    g.shade(0.4, 1); const e = g.T(h.x - 4, h.y - 3); g.eye = { x: e[0], y: e[1] }; return g;
  }
  const PAL = { 1: ['#3f5a3a', '#6a8a5a', '#8fb07a', '#16241a'], 2: ['#6a7a5a', '#8aa070', '#a8bd8a', '#1e2a18'], 3: ['#4a5a3a', '#5a6e46', '#6e8a56', '#16241a'], 4: ['#3a2a22', '#4a3428', '#5e4232', '#1a120e'], 5: ['#1f4a3a', '#2a5a44', '#3f7a5a', '#0e241a'], 6: ['#4a5a3a', '#5a6e46', '#6a7e56', '#16241a'], 9: ['#c8c0a8', '#e8e2d0', '#ffffff', null], 10: ['#3ac8a8', '#6fffe0', '#c8fff4', '#0e3a30'], 11: ['#a85ac8', '#c58bff', '#e8d0ff', '#2a0e3a'], 12: ['#c85aa0', '#ff8ad6', '#ffd0ec', '#3a0e2a'] };
  function render(o, variant) {
    const g = draw(o, variant), c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => (m === 1 && d >= 3 && ((X + Y * 3) % 11 === 0 || (X * 2 - Y) % 13 === 0)) ? '#4a6a42' : null);   // 등딱지 무늬(일부만)
    if (!g.eye) return c; const x = c.getContext('2d'), ex = Math.round(g.eye.x), ey = Math.round(g.eye.y);
    x.fillStyle = '#1e2a18'; if (o.eye === 'open') { x.fillRect(ex - 1, ey - 1, 2, 2); } else { x.fillRect(ex - 2, ey, 4, 1); x.fillRect(ex - 2, ey - 1, 1, 1); }   // 졸린 눈
    return c;
  }
  const SIL = [{ name: 'A · 숲이 자란 반원 등껍질 + 목', v: 'A' }, { name: 'B · 동그란 바위', v: 'B' }, { name: 'C · 납작한 언덕', v: 'C' }];
  // 예고(쿵… 쿵… 발소리 · 먼지) → 등장(둑에서 고개를 내밂) → 준비(두리번, 하품) → 공격(트랙으로 한 발 — 모두 멈춰서 기다림) → 빈틈(천천히 건너가며 졸기) → 퇴장(트랙 아래로 사라짐)
  const T1 = 1.2, T2 = 1.9, T3 = 2.2, T4 = 2.35, T5 = 4.0 + 4.5, T6 = 4.9 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, X = Math.max(...P.ts0.map((q) => q.x)) + 80, bot = 270 + 30;
    if (t < T1) { if (Math.floor(t * 2.5) % 2) { A.pop(b, '쿵…', X + 20, P.top - 30, 0.3, '#c8fff4'); } for (let k = 0; k < 6; k++) { b.fillStyle = 'rgba(160,200,150,.5)'; b.fillRect(X - 20 + k * 8 + Math.sin(t * 20 + k), P.top - 1, 4, 2); } return P.top; }
    let y = P.top + 4, o = { step: 0, neck: 0, eye: 'sleepy' };
    if (t < T2) { const f = E.out((t - T1) / (T2 - T1)); o.neck = f; o.step = t * 2; }
    else if (t < T3) { o.neck = 1 + Math.sin(t * 4) * 0.2; o.eye = 'open'; }
    else if (t < T5) { const f = (t - T3) / (T5 - T3); y = lerp(P.top + 4, 230, f); o.step = t * 3; o.neck = 0.8; o.eye = f > 0.5 ? 'sleepy' : 'open'; }
    else { const f = (t - T5) / (T6 - T5); y = lerp(230, bot + 40, f); o.step = t * 3; }
    A.shadow(b, X, y, 54, 0.3); A.blit(b, render(o), AX, AY, X, y);
    if (t > T3 && t < T4 + 1.4) { const dots = '.'.repeat(1 + Math.floor(t * 2) % 3); const wt = () => P.ts.forEach((q) => { b.font = 'bold 8px sans-serif'; b.fillStyle = '#fff'; b.textAlign = 'center'; b.fillText(dots, q.x + 4, q.gy - 38); }); A.layer === 'back' ? A.front.push(wt) : wt(); }
    if (t > T2 && t < T3 + 0.4) A.pop(b, '하암…', X - 60, y - 70, (t - T2) / (T3 + 0.4 - T2), '#c8fff4');
    if (t > T4 + 0.5 && t < T5) { b.font = 'bold 9px sans-serif'; b.fillStyle = '#c8fff4'; b.textAlign = 'center'; b.fillText('천천히… 천천히…', X, y - 96); }
    return y;
  }
  root.EB_BOSSART.BOSS.turtle = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);

// ================= 12. 기계 뻐꾸기 (시계탑) =================
// 특징 5: 톱니 관절 · 황동 깃털 · 등의 태엽 열쇠 · 용수철 목 · 뾰족한 부리 / 웃긴 점: 시간을 틀리게 알려줌
(function (root) {
  const A = root.EB_BOSSART, { Grid, spline } = A, lerp = (a, b, f) => a + (b - a) * f;
  const W = 140, H = 120, AX = 70, AY = 60;
  function draw(o, variant) {
    const g = new Grid(W, H).scale(0.8, AX, AY), wg = o.wing || 0, nk = o.neck || 0, tl = o.tilt || 0;
    if (variant === 'B') { g.disc(70, 60, 30, 1, 0, 5); g.shade(-0.4, 1); return g; }
    if (variant === 'C') { g.poly(A.pts([[30, 90], [110, 90], [70, 20]]), 1, 5); g.shade(-0.4, 1); return g; }
    const R = (P) => A.rotAll(P, tl, AX, AY);
    // 뒤 날개 (어둡게)
    g.poly(R([{ x: 80, y: 56 }, { x: 108 + wg * 4, y: 36 - wg * 20 }, { x: 116, y: 50 - wg * 10 }, { x: 96, y: 66 }]), 6, 2);
    // 몸통 (눈물방울) + 꼬리깃
    g.tube(R([{ x: 58, y: 58 }, { x: 78, y: 62 }, { x: 96, y: 66 }]), (s) => 15 - s * 9, 1, 5);
    g.poly(R([{ x: 94, y: 64 }, { x: 120, y: 74 }, { x: 116, y: 80 }, { x: 92, y: 70 }]), 2, 4.5);
    // 용수철 목: 지그재그 + 머리
    const nb = A.rot({ x: 52, y: 54 }, tl, AX, AY), L = 6 + nk * 22, hd = { x: nb.x - 6, y: nb.y - L };
    for (let k = 0; k < 6; k++) { const f0 = k / 6, f1 = (k + 1) / 6; g.line(nb.x + (k % 2 ? -4 : 4), lerp(nb.y, hd.y, f0), nb.x + (k % 2 ? 4 : -4), lerp(nb.y, hd.y, f1), 3, 6); }
    g.disc(hd.x, hd.y, 10, 1, 0, 7);
    g.poly([{ x: hd.x - 8, y: hd.y - 3 }, { x: hd.x - 22, y: hd.y + 1 + (o.beak || 0) * 3 }, { x: hd.x - 8, y: hd.y + 4 }], 4, 7.5);   // 부리
    g.poly([{ x: hd.x - 2, y: hd.y - 9 }, { x: hd.x + 4, y: hd.y - 16 }, { x: hd.x + 6, y: hd.y - 8 }], 2, 7.2);   // 볏
    // 앞 날개 (황동 깃 3장)
    for (let k = 0; k < 3; k++) g.poly(R([{ x: 70, y: 56 + k * 3 }, { x: 98 + k * 3 + wg * 6, y: 46 + k * 6 - wg * 16 }, { x: 94 + k * 3, y: 58 + k * 5 - wg * 6 }]), k % 2 ? 2 : 1, 8 + k * 0.1);
    // 톱니 관절 (날개 뿌리) + 태엽 열쇠 (등)
    const gc = A.rot({ x: 72, y: 58 }, tl, AX, AY); for (let k = 0; k < 10; k++) { const a = (o.gear || 0) + k * 0.628; g.disc(gc.x + Math.cos(a) * 5, gc.y + Math.sin(a) * 5, 1.6, 3, 0, 9); } g.disc(gc.x, gc.y, 4, 3, 0, 9);
    const kb = A.rot({ x: 78, y: 46 }, tl, AX, AY), ka = o.key || 0; g.line(kb.x, kb.y, kb.x + 2, kb.y - 8, 3, 3); [[-1, 0], [1, 0]].forEach(([s2]) => g.disc(kb.x + 2 + Math.cos(ka) * 5 * s2, kb.y - 10, 3.5, 3, 0, 3));
    // 다리 (가는 쇠막대)
    const lg = A.rot({ x: 72, y: 72 }, tl, AX, AY); g.line(lg.x, lg.y, lg.x - 3, lg.y + 12, 3, 4); g.line(lg.x + 6, lg.y, lg.x + 5, lg.y + 12, 3, 4);
    g.shade(-0.4, 1); const e = g.T(hd.x - 2, hd.y - 2); g.eye = { x: e[0], y: e[1] }; return g;
  }
  const PAL = { 1: ['#8a6030', '#c99a4a', '#ffe08a', '#2a1a0a'], 2: ['#6e4a2a', '#a8783a', '#d9a85a', '#2a1a0a'], 3: ['#5a4a3a', '#8a7a6a', '#b8a890', '#1a120a'], 4: ['#c84a1e', '#ff7a2f', '#ffb06a', '#3a1a0a'], 6: ['#4a3420', '#6e4a2a', '#8a6030', '#1a0e06'] };
  function render(o, variant) {
    const g = draw(o, variant), c = g.toCanvas(PAL, (i, X, Y, m, t, s, v, d) => m === 1 && d >= 2 && (X + Y) % 6 === 0 && Y % 2 === 0 ? '#a8783a' : null);   // 깃털 결 (일부만)
    if (!g.eye) return c; const x = c.getContext('2d'), ex = Math.round(g.eye.x), ey = Math.round(g.eye.y);
    x.fillStyle = '#fff'; x.fillRect(ex - 2, ey - 2, 4, 4); x.fillStyle = '#1a0e06'; if (o.eye === 'spin') { x.fillRect(ex - 1, ey - 2, 1, 1); x.fillRect(ex + 1, ey - 1, 1, 1); x.fillRect(ex, ey + 1, 1, 1); x.fillRect(ex - 2, ey, 1, 1); } else x.fillRect(ex - 1, ey - 1, 2, 2);
    return c;
  }
  const SIL = [{ name: 'A · 용수철 목 + 꼬리깃 + 태엽', v: 'A' }, { name: 'B · 동그란 새', v: 'B' }, { name: 'C · 삼각 지붕형', v: 'C' }];
  // 예고(댕-댕- 종소리 · 그림자) → 등장(위에서 용수철로 튀어나옴) → 준비(태엽 감기, 고개 까딱) → 공격(1·2등을 차례로 콕콕) → 빈틈(틀린 시간 외침 "뻐꾹! 3시… 아니 7시?") → 퇴장(용수철로 다시 쏙)
  const T1 = 1.2, T2 = 1.6, T3 = 2.0, T4 = 2.35, T5 = 3.8 + 4.5, T6 = 4.7 + 4.5;
  function seq(b, t, P) {
    const E = A.ease, ts = P.ts, home = { x: P.ts0[0].x + 60, y: 40 };
    if (t < T1) { if (Math.floor(t * 2.5) % 2) A.pop(b, '댕-', home.x + 30, home.y + 20, 0.3, '#ffe08a'); A.shadow(b, ts[0].x + 20, ts[0].gy + 2, 6 + t * 10, 0.1 + t * 0.1); return 0; }
    let x = home.x, y = home.y, o = { wing: Math.sin(t * 16) * 0.5 + 0.5, neck: 0.4, gear: t * 4, key: t * 3, tilt: 0, beak: 0, eye: 'n' }, spring = null;
    if (t < T2) { const f = E.back(Math.min(1, (t - T1) / (T2 - T1))); y = lerp(-60, home.y, f); spring = true; }
    else if (t < T3) { o.key = t * 20; o.neck = 0.4 + Math.abs(Math.sin(t * 10)) * 0.5; o.tilt = Math.sin(t * 10) * 0.1; spring = true; }
    else if (t < T5) { const k = t < T4 - 0.15 ? 0 : 1, q = ts[Math.min(k, ts.length - 1)], f = (t - T3) / (T4 - T3);
      if (t < T4 + 0.3) { const tp = Math.min(1, ((t - T3) % 0.175) / 0.09); x = lerp(home.x, q.x + 30, tp); y = lerp(home.y, q.gy - 46, tp); o.tilt = -0.5 * tp; o.beak = 1; o.neck = 0.2; }
      else { o.neck = 0.6 + Math.sin(t * 14) * 0.5; o.eye = 'spin'; o.key = t * 8; x = home.x; y = home.y + Math.sin(t * 6) * 4; } spring = t > T4 + 0.3; }
    else { const f = E.inOut((t - T5) / (T6 - T5)); y = lerp(home.y, -80, f); spring = true; }
    if (spring) { b.strokeStyle = '#8a7a6a'; b.beginPath(); for (let k = 0; k <= 14; k++) { const yy = lerp(-10, y - 20, k / 14); b.lineTo(x + 20 + (k % 2 ? -5 : 5), yy); } b.stroke(); }
    A.blit(b, render(o), AX, AY, x, y);
    if (t > T3 && t < T4 + 0.5) ts.slice(0, 2).forEach((q, k) => { const tt = (t - T3 - k * 0.175) / 0.6; if (tt > 0 && tt < 1) A.pop(b, '콕!', q.x + 6, q.gy - 40, tt, '#ffe08a'); });
    if (t > T4 + 0.4 && t < T5) { const msg = t < T4 + 1.0 ? '뻐꾹! 3시입니다!' : '…아니 7시?'; b.font = 'bold 10px sans-serif'; b.textAlign = 'center'; b.lineWidth = 3; b.strokeStyle = '#2b2622'; b.strokeText(msg, x - 10, y - 40); b.fillStyle = '#ffe08a'; b.fillText(msg, x - 10, y - 40); }
    return t >= T3 && t < T4 + 0.3 ? 999 : 0;
  }
  root.EB_BOSSART.BOSS.cuckoo = { W, H, AX, AY, render, SIL, seq, LIFE: T6, HIT: T4 };
})(typeof window !== 'undefined' ? window : globalThis);
