// 배경 3판: 반복 없는 지형 + 땅에 붙은 건물 + 장소마다 다른 랜드마크
(function (root) {
  const K = root.EB_SCN; if (!K) return;
  const { rng, canvas, unitsFor, cloudBank, HERO } = K;

  // ---------- 공통 도우미 ----------
  function noise(seed) {
    const R = rng(seed), g = []; for (let i = 0; i < 1024; i++) g.push(R() * 2 - 1);
    const v = (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return g[((i % 1024) + 1024) % 1024] * (1 - s) + g[(((i + 1) % 1024) + 1024) % 1024] * s; };
    return (x) => v(x / 46) * 0.62 + v(x / 19 + 77) * 0.26 + v(x / 7 + 151) * 0.12;
  }
  const poly = (c, pts, col, cls, extra) => c.add('<polygon points="' + pts.map((p) => Math.round(p[0]) + ',' + Math.round(p[1])).join(' ') + '" fill="' + col + '"' + (cls ? ' class="' + cls + '"' : '') + (extra || '') + '/>');
  const haze = (c, y, h, col, op) => c.add('<rect class="atmo" x="0" y="' + y + '" width="' + c.W + '" height="' + h + '" fill="' + col + '" opacity="' + op + '" filter="url(#gb4)"/>');
  // 땅: 윗줄 색 + 몸통 색 + 점무늬, 높이 함수를 돌려줘요
  function land(c, fy, cols, x0, x1, cls) {
    x0 = x0 == null ? -2 : x0; x1 = x1 == null ? c.W + 2 : x1;
    const ys = {}; let a = '', b = '';
    for (let x = x0; x <= x1; x++) { const y = Math.round(fy(x)); ys[x] = y; a += x + ',' + y + ' ' + (x + 1) + ',' + y + ' '; b += x + ',' + (y + 1) + ' ' + (x + 1) + ',' + (y + 1) + ' '; }
    const end = (x1 + 1) + ',' + (c.H + 2) + ' ' + x0 + ',' + (c.H + 2), k = cls ? ' class="' + cls + '"' : '';
    c.add('<polygon points="' + a + end + '" fill="' + cols[0] + '"' + k + '/>');
    c.add('<polygon points="' + b + end + '" fill="' + cols[1] + '"' + k + '/>');
    if (cols[2]) for (let x = x0; x <= x1; x += 2 + Math.floor(c.R() * 6)) if (ys[x] < c.H - 2) c.r(x, ys[x] + 2 + Math.floor(c.R() * 4), 1 + Math.floor(c.R() * 2), 1, cols[2], cls);
    return (x) => ys[Math.max(x0, Math.min(x1, Math.round(x)))];
  }
  // 가운데를 비워두고 양옆으로 랜드마크를 하나씩 (다 쓰기 전엔 겹치지 않게) 배치해요
  function place(c, cx, half, items, filler, gy, opt) {
    opt = opt || {};
    const R = c.R, W = c.W, order = items.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
    let n = 0;
    [-1, 1].forEach((side) => {
      let x = cx + side * half;
      while (side < 0 ? x > -24 : x < W + 24) {
        const gap = (opt.gap || 5) + Math.floor(R() * (opt.gapR || 12));
        if (filler && gap > 6) { const fx = Math.round(x + side * gap / 2); filler(c, fx, gy ? gy(fx) : 0, R); }
        const it = order[n % order.length], w = it[0], round = Math.floor(n / order.length); n++;
        const mid = Math.round(x + side * (gap + w / 2));
        let y = 0;
        if (gy) {
          y = 1e9; for (let xx = mid - Math.floor(w / 2); xx <= mid + Math.floor(w / 2); xx++) y = Math.min(y, gy(xx));
          if (opt.found) for (let xx = mid - Math.floor(w / 2); xx <= mid + Math.floor(w / 2); xx++) if (gy(xx) > y) { c.r(xx, y, 1, gy(xx) - y + 1, opt.found); if (opt.foundTop) c.r(xx, y, 1, 1, opt.foundTop); }
        }
        it[1](c, mid, y, R, round, side);
        x = mid + side * w / 2;
      }
    });
  }
  const glowDot = (c, x, y, col, r) => { c.glow(x, y, r || 3, col, 0.85, 2); c.r(x, y, 1, 1, '#ffffff'); };

  // ---------- 지붕과 나무 ----------
  function giwa(c, x, y, w, h, col, line, edge) {
    const rw = Math.max(2, Math.round(w * 0.5)), top = y - h, pts = [];
    for (let dx = -w; dx <= w; dx++) pts.push([x + dx, y - Math.round(3 * Math.pow(Math.abs(dx) / w, 3))]);
    pts.push([x + rw, top], [x - rw, top]);
    poly(c, pts, col);
    for (let dx = -w + 2; dx < w; dx += 2) { const yb = y - Math.round(3 * Math.pow(Math.abs(dx) / w, 3)), yt = Math.abs(dx) <= rw ? top + 1 : Math.round(top + (Math.abs(dx) - rw) / (w - rw) * (h - 1)); if (yb - yt > 1) c.r(x + dx, yt, 1, yb - yt - 1, line); }
    for (let dx = -w; dx <= w; dx++) c.r(x + dx, y - Math.round(3 * Math.pow(Math.abs(dx) / w, 3)), 1, 1, edge || '#e8e2d6');
    c.r(x - rw - 1, top - 1, rw * 2 + 2, 2, line); c.r(x - rw - 3, top - 2, 2, 1, line); c.r(x + rw + 1, top - 2, 2, 1, line);
  }
  function pine(c, x, y, h, R, cols) {
    cols = cols || ['#4a3226', '#2f5a3a', '#5a8a52'];
    let px = x;
    for (let i = 0; i < h; i++) {
      if (R() < 0.3) px += R() < 0.5 ? -1 : 1;
      c.r(px, y - i, i < h * 0.3 ? 2 : 1, 1, cols[0]);
      if (i > h * 0.4 && R() < 0.24) { const L = 3 + Math.floor(R() * 5), d = R() < 0.5 ? -1 : 1; c.r(Math.min(px, px + d * L), y - i, L, 1, cols[0]); c.blob(px + d * L, y - i - 1, 2.5 + L * 0.4, 1.5, i + x, cols[1], 0.25); c.r(px + d * L - 1, y - i - 2, 3, 1, cols[2]); }
    }
    c.blob(px, y - h - 1, 4.5, 2, h + x, cols[1], 0.25); c.r(px - 2, y - h - 2, 4, 1, cols[2]);
  }
  function roundTree(c, x, y, h, rr, cols, R) {
    c.r(x, y - h, 2, h, cols[0]); c.r(x, y - h, 1, h, cols[3] || cols[0]);
    c.blob(x + 1, y - h - rr * 0.4, rr, rr * 0.85, x, cols[1], 0.2);
    c.blob(x - rr * 0.2, y - h - rr * 0.65, rr * 0.6, rr * 0.5, x + 3, cols[2], 0.25);
    if (cols[4]) for (let i = 0; i < rr * 1.5; i++) c.r(x + Math.round((R() - 0.5) * rr * 1.6), y - h - Math.round(R() * rr * 1.4), 1, 1, cols[4]);
  }

  // ======================================================================
  // 세계수의 숲 (신화): 오로라 밤하늘, 거대한 빛의 나무, 떠 있는 섬과 폭포, 하늘고래
  // ======================================================================
  function worldtree(Wpx) {
    const H = 120, Hpx = 270, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 41), R = c.R, cx = Math.floor(W / 2);
    const wl = H - 15, LW = 112, n1 = noise(5), n2 = noise(9), n3 = noise(13);
    c.grad('wt3sky', [[0, '#120e3a', 0], [0.28, '#2a1f6a', 0.4], [0.58, '#5a3a9a', 0.6], [0.8, '#c46aa8', 0.62], [1, '#ffb8c8', 0.7]]);
    [[0.18, 24, 42, '#7a4ad8'], [0.8, 18, 48, '#2aa8b8'], [0.5, 8, 60, '#c44a9a'], [0.35, 40, 30, '#3a6ad8']].forEach(([fx, y, r, col]) => c.glow(Math.round(W * fx), y, r, col, 0.16, 7));
    for (let i = 0; i < W / 2; i++) c.r(Math.floor(R() * W), Math.floor(R() * 74), 1, 1, ['#ffffff', '#fff3c0', '#c8f4ff', '#ffd6f0'][i % 4], i % 4 ? 'tw' + (i % 3) : '');
    for (let i = 0; i < 7; i++) { const x = Math.floor(R() * W), y = 4 + Math.floor(R() * 44); c.r(x - 1, y, 3, 1, '#ffffff', 'tw' + (i % 3)); c.r(x, y - 1, 1, 3, '#ffffff', 'tw' + (i % 3)); }
    // 두 개의 달
    const m1 = Math.round(W * 0.13), m2 = Math.round(W * 0.87);
    c.glow(m1, 22, 20, '#e8dcff', 0.55, 7); c.ell(m1, 22, 11, 11, '#f4eeff'); c.ell(m1 + 2, 24, 9, 9, '#e6dcfa');
    [[-4, -3, 2], [3, 2, 3], [-2, 5, 1.5], [5, -5, 1.5]].forEach(([dx, dy, r]) => c.ell(m1 + dx, 22 + dy, r, r, '#d4c8f0'));
    c.glow(m2, 14, 9, '#ffd6e8', 0.6, 4); c.ell(m2, 14, 4, 4, '#ffe6f0'); c.ell(m2 + 1, 13, 2, 2, '#ffffff');
    // 오로라
    c.add('<defs><linearGradient id="wt3au" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7ef0d8" stop-opacity="0"/><stop offset=".25" stop-color="#7ef0d8" stop-opacity=".9"/><stop offset=".55" stop-color="#b48aff" stop-opacity=".85"/><stop offset=".8" stop-color="#ff8fc8" stop-opacity=".6"/><stop offset="1" stop-color="#ff8fc8" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="wt3pl" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".5" stop-color="#d8fff4" stop-opacity=".3"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>');
    c.add('<g class="atmo" filter="url(#gb4)" shape-rendering="auto">');
    [[10, 0, 'au0', 9], [22, 1.6, 'au1', 6], [4, 3.1, 'au1', 5]].forEach(([y, ph, cl, sw]) => { let d = 'M-20 ' + y; for (let x = -20; x <= W + 20; x += 24) d += ' Q' + (x + 12) + ' ' + (y + 9 * Math.sin(x / 41 + ph)).toFixed(1) + ' ' + (x + 24) + ' ' + (y + 5 * Math.cos(x / 31 + ph)).toFixed(1); c.add('<path class="wt-' + cl + '" d="' + d + '" stroke="url(#wt3au)" stroke-width="' + sw + '" fill="none"/>'); });
    c.add('</g>');
    // 별똥별
    c.add('<g shape-rendering="auto">'); for (let i = 0; i < 3; i++) { const sx = Math.floor(W * (0.2 + 0.3 * i)), sy = 4 + i * 5; c.add('<g class="wt-shoot s' + i + '"><line x1="' + sx + '" y1="' + sy + '" x2="' + (sx + 16) + '" y2="' + (sy - 6) + '" stroke="#ffffff" stroke-width=".7" stroke-linecap="round"/><circle cx="' + sx + '" cy="' + sy + '" r="1" fill="#fff"/></g>'); } c.add('</g>');
    // 하늘을 헤엄치는 빛의 고래 (엄마와 아기)
    c.add('<defs><g id="wtwhale">' +
      '<g filter="url(#gb4)"><ellipse cx="0" cy="0" rx="32" ry="11" fill="#8fe8ff" opacity=".35"/></g>' +
      '<g><animateTransform attributeName="transform" type="rotate" values="-9 -24 0;11 -24 0;-9 -24 0" dur="3.2s" repeatCount="indefinite"/><path d="M-24 0 L-30 -2 Q-36 -9 -41 -8 Q-35 -3 -33 0 Q-35 3 -41 8 Q-36 9 -30 2Z" fill="#7ad0f0"/><path d="M-33 0 Q-37 -6 -40 -7 M-33 0 Q-37 6 -40 7" stroke="#d8f8ff" stroke-width=".5" fill="none"/></g>' +
      '<path d="M-24 0 Q-14 -9 6 -8 Q20 -7 26 -1 Q24 4 14 6 Q-2 8 -16 4 Q-22 2 -24 0Z" fill="#a8e8fa"/>' +
      '<path d="M-22 -1 Q-12 -8 6 -8 Q20 -7 26 -1 Q14 -4 0 -3.5 Q-12 -3 -22 -1Z" fill="#6cc4e8"/>' +
      '<path d="M-14 4 Q0 9 16 5 Q22 3 25 0 Q16 3 4 3.2 Q-6 3.4 -14 4Z" fill="#f2fdff"/>' +
      [0, 4, 8, 12].map((g) => '<path d="M' + (g - 2) + ' ' + (4.4 - g * 0.05) + ' L' + (g + 2) + ' ' + (6 - g * 0.08) + '" stroke="#b8e4f2" stroke-width=".45"/>').join('') +
      '<path d="M26 -1 Q20 1.2 12 1.3" stroke="#4a9ac8" stroke-width=".45" fill="none"/>' +
      '<circle cx="17" cy="-2" r="1.1" fill="#1a1440"/><circle cx="17.4" cy="-2.4" r=".4" fill="#ffffff"/>' +
      '<polyline points="-16,-4 -9,-6.4 -2,-6.8 5,-6.6 11,-5.4" stroke="#ffffff" stroke-width=".3" fill="none" opacity=".55"/>' +
      [[-16, -4, 0.8], [-9, -6.4, 0.6], [-2, -6.8, 0.9], [5, -6.6, 0.6], [11, -5.4, 0.7], [-6, -2, 0.5], [2, -1.5, 0.5], [-12, 0, 0.45]].map(([x, y, r], k) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (k % 3 ? '#ffffff' : '#fff3a8') + '" class="tw' + (k % 3) + '"/>').join('') +
      '<g><animateTransform attributeName="transform" type="rotate" values="-12 4 3;18 4 3;-12 4 3" dur="3.2s" repeatCount="indefinite"/><path d="M4 3 Q1 9 -6 11 Q0 8 6 4Z" fill="#6cc4e8"/></g>' +
      '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="2.4s" repeatCount="indefinite"/><circle cx="21" cy="-9" r=".6" fill="#e0fbff" opacity=".8"/><circle cx="20" cy="-12" r=".5" fill="#e0fbff" opacity=".6"/><circle cx="22" cy="-14" r=".4" fill="#e0fbff" opacity=".4"/></g>' +
      [[-46, -1, 0.7], [-52, 2, 0.5], [-57, -2, 0.45], [-62, 1, 0.35], [-68, -1, 0.3], [-74, 1, 0.25]].map(([x, y, r], k) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + ['#ffffff', '#fff3a8', '#c8fff4'][k % 3] + '" class="tw' + (k % 3) + '"/>').join('') +
      '</g></defs>');
    c.add('<g shape-rendering="auto"><animateTransform attributeName="transform" type="translate" values="-90 30;' + (W * 0.5) + ' 20;' + (W + 90) + ' 30" dur="150s" repeatCount="indefinite"/><g class="whale"><use href="#wtwhale" opacity=".88"/><g transform="translate(-58 9) scale(.45)"><g class="bob2"><use href="#wtwhale"/></g></g></g></g>');
    // 먼 산 (반복 없는 능선) 과 안개
    land(c, (x) => 70 + n1(x) * 18, ['#6a5aa8', '#4f428c'], null, null, 'atmo far');
    for (let i = 0; i < 4; i++) { const x = Math.floor(W * (0.08 + i * 0.27 + R() * 0.06)); if (Math.abs(x - cx) < 70) continue; const y = Math.round(70 + n1(x) * 18); c.add('<g class="fall3 atmo">'); for (let yy = y; yy < y + 16; yy += 3) { c.r(x, yy, 1, 2, '#e0fbff'); c.r(x + 1, yy + 1, 1, 2, '#a8e8ff'); } c.add('</g>'); c.glow(x, y + 16, 3, '#e0fbff', 0.5, 2); }
    haze(c, 80, 8, '#d8c8ff', 0.35);
    land(c, (x) => 86 + n2(x) * 10, ['#4a5aa0', '#33407a'], null, null, 'atmo far');
    haze(c, 92, 6, '#ffd6ec', 0.3);
    // 호수
    const sh = (x) => { const d = Math.abs(x - cx) - LW; return d < 0 ? H + 6 : wl - Math.min(1, d / 24) * (8 + n3(x) * 6) - 1; };
    c.r(0, wl, W, H - wl, '#2e2a74'); c.r(0, wl, W, 1, '#c8f4ff');
    for (let y = wl + 2; y < H; y += 2) for (let x = (y * 7) % 11; x < W; x += 9 + ((x * 5 + y) % 13)) c.r(x, y, 2 + (x % 3), 1, y < wl + 6 ? '#8fe8ff' : '#5a5aa8', 'shim');
    c.glow(cx, wl + 6, 50, '#7ef0d8', 0.35, 7);
    // 폭포: 여러 줄기, 위쪽 물거품, 아래 물보라와 튀는 물방울
    const wfall = (x, y0, y1, w) => {
      if (y1 - y0 < 3) return;
      c.add('<rect class="atmo" x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + (y1 - y0) + '" fill="#b8f0ff" opacity=".45"/>');
      for (let i = 0; i < w; i++) { c.add('<g class="fall3 f' + (i % 3) + '">'); for (let yy = y0 - 3 + (i % 3); yy < y1; yy += 3) c.r(x + i, Math.max(y0, yy), 1, 2, ['#ffffff', '#d8f8ff', '#9ee4f8'][(i + yy) % 3]); c.add('</g>'); }
      c.r(x - 1, y0, w + 2, 1, '#ffffff'); c.r(x - 1, y0 + 1, 1, 1, '#d8f8ff'); c.r(x + w, y0 + 1, 1, 1, '#d8f8ff');
      c.glow(x + w / 2, y1 - 1, w + 4, '#e0fbff', 0.75, 4);
      c.ell(x + w / 2, y1, w / 2 + 3, 1.4, '#f0fdff');
      c.add('<g shape-rendering="auto">'); for (let i = 0; i < 5; i++) { const sx = x + w / 2 + (i - 2) * 1.6; c.add('<circle cx="' + sx.toFixed(1) + '" cy="' + y1 + '" r=".45" fill="#ffffff" opacity="0"><animate attributeName="cy" values="' + y1 + ';' + (y1 - 3 - (i % 3)) + ';' + y1 + '" dur="' + (0.8 + i * 0.13).toFixed(2) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="' + (0.8 + i * 0.13).toFixed(2) + 's" repeatCount="indefinite"/></circle>'); } c.add('</g>');
      c.add('<g class="atmo mist2" filter="url(#gb2)" shape-rendering="auto"><ellipse cx="' + (x + w / 2) + '" cy="' + (y1 - 2) + '" rx="' + (w + 3) + '" ry="2.5" fill="#ffffff" opacity=".35"/></g>');
    };
    // 떠 있는 섬 (아래로 빛 폭포)
    const isle = (x, y, w, fall, seed) => {
      const r2 = rng(seed);
      for (let k = 0; k < w; k++) { const ww = Math.round(w * Math.pow(1 - k / w, 0.75) + (r2() - 0.5) * 2); if (ww > 0) c.r(x - ww, y + k, ww * 2, 1, k < 2 ? '#3f9a8a' : k % 3 ? '#4f428c' : '#3c3274'); }
      for (let i = 0; i < w; i++) { const vx = x - w + 2 + Math.floor(r2() * (w * 2 - 4)), vl = 2 + Math.floor(r2() * w * 0.7); for (let j = 0; j < vl; j++) c.r(vx, y + 2 + j, 1, 1, j === vl - 1 ? '#aefcf0' : '#2f7a72'); }
      c.r(x - w, y - 1, w * 2, 1, '#7ef0b8');
      const tx = x - Math.round(w * 0.35); c.r(tx, y - 7, 1, 7, '#8a78c8'); c.blob(tx, y - 9, 4, 3, seed, '#4fd8b8', 0.3); c.blob(tx - 1, y - 10, 2, 1.5, seed + 1, '#aefcf0', 0.3); c.r(tx + 1, y - 10, 1, 1, '#ffffff', 'tw1');
      c.r(x + 2, y - 4, 2, 4, '#c9a6ff'); c.r(x + 2, y - 5, 1, 1, '#ffffff'); c.glow(x + 3, y - 3, 4, '#c9a6ff', 0.7, 2);
      if (fall) { const fx = x + Math.round(w * 0.4), to = Math.min(wl, sh(fx + 1)); wfall(fx, y + 1, to, 3); }
    };
    c.add('<g class="float0">'); isle(cx - LW + 4, 52, 11, true, 3); c.add('</g>');
    c.add('<g class="float1">'); isle(cx + LW - 2, 44, 13, true, 7); c.add('</g>');
    if (W > 520) { c.add('<g class="float1">'); isle(cx - LW - 46, 30, 7, false, 11); c.add('</g>'); c.add('<g class="float0">'); isle(cx + LW + 52, 26, 8, true, 15); c.add('</g>'); }
    // 양옆 땅
    const gy = land(c, sh, ['#5ac8a0', '#1f4a5a', '#2f6a6a']);
    // ----- 세계수 -----
    const crY = 38, crx = 92, cry = 31, bark = ['#3e3070', '#6a58a8', '#a090e0', '#2a2052'];
    c.glow(cx, crY, 78, '#5ae0c8', 0.3, 7); c.glow(cx, crY + 6, 44, '#fff2c0', 0.3, 7);
    c.add('<g class="atmo" shape-rendering="auto"><rect class="wt-pillar" x="' + (cx - 9) + '" y="-4" width="18" height="' + (crY - 8) + '" fill="url(#wt3pl)" filter="url(#gb2)"/><rect class="wt-pillar p2" x="' + (cx - 2) + '" y="-4" width="4" height="' + (crY - 10) + '" fill="#fffdf2" opacity=".6" filter="url(#gb2)"/></g>');
    // 물에 비친 나무
    c.add('<g opacity=".22">'); for (let y = 0; y < 40; y += 1) { const hw = Math.round(17 - y * 0.2); c.r(cx - hw, wl + 1 + y * 0.35, hw * 2, 1, '#a090e0'); } c.ell(cx, wl + 15, 60, 3, '#5ac8a0'); c.add('</g>');
    // 뿌리 (물 위로 아치를 그리며 뻗어요)
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) {
      const len = 30 + k * 17 + Math.floor(R() * 8), arc = 4 + k * 2, th0 = 6 - k;
      for (let i = 0; i <= len; i++) { const t = i / len, x = cx + s * (12 + i), y = wl - Math.round(Math.sin(t * Math.PI) * arc) + Math.round(t * 2) - Math.round((1 - t) * (6 - k)); const th = Math.max(1, Math.round(th0 * (1 - t * 0.8))); c.r(x, y - th + 1, 1, th, bark[1]); c.r(x, y - th + 1, 1, 1, bark[2]); c.r(x, y, 1, 1, bark[0]); if (i % 8 === 5) c.r(x, y - th, 1, 1, '#7ef0ff', 'tw' + (i % 3)); }
    }
    // 줄기
    for (let y = wl; y > crY + 4; y--) {
      const t = (wl - y) / (wl - crY), hw = Math.round(16 - t * 9 + (t < 0.18 ? (0.18 - t) * 44 : 0)), sx = Math.round(3 * Math.sin(t * 5));
      c.r(cx - hw + sx, y, hw * 2, 1, bark[1]); c.r(cx - hw + sx, y, 3, 1, bark[2]); c.r(cx + hw + sx - 5, y, 4, 1, bark[0]); c.r(cx + hw + sx - 1, y, 1, 1, bark[3]);
      if ((y * 7) % 11 === 0) c.r(cx - hw + sx + 5 + (y % 7), y, 2, 1, bark[0]);
      if ((y * 3) % 13 === 0) c.r(cx + sx - 2 + (y % 5), y, 3, 1, bark[2]);
    }
    c.add('<g class="vein">');
    for (let k = 0; k < 3; k++) for (let y = wl - 2; y > crY + 10; y--) { const t = (wl - y) / (wl - crY), sx = Math.round(3 * Math.sin(t * 5)), hw = 16 - t * 9; c.r(cx + sx + Math.round(Math.sin(y / 6 + k * 2.1) * hw * 0.55), y, 1, 1, k === 1 ? '#ffe08a' : '#7ef0ff'); }
    c.add('</g>');
    c.r(cx - 4, wl - 14, 8, 9, '#2a2052'); c.ell(cx, wl - 14, 4, 3, '#2a2052'); c.r(cx - 2, wl - 11, 4, 6, '#ffe08a', 'win'); c.glow(cx, wl - 9, 6, '#ffe08a', 0.8, 2);
    [[-1, 0.55, 50], [1, 0.5, 54], [-1, 0.95, 34], [1, 0.9, 36], [-1, 1.5, 22], [1, 1.4, 24]].forEach(([d, sl, len], k) => { const y0 = crY + 16 - k * 2; for (let i = 0; i < len; i++) { const th = Math.max(1, Math.round(4 - i / 12)); c.r(cx + d * (4 + i) - (d < 0 ? th : 0), y0 - Math.round(i * sl * 0.5), th, th, bark[1]); } });
    // 잎 왕관: 그림자, 몸통, 빛, 하이라이트 네 겹
    const bl = [];
    for (let i = 0; i < 34; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()); bl.push([cx + Math.round(Math.cos(a) * crx * 0.78 * rr), crY + Math.round(Math.sin(a) * cry * 0.62 * rr), 11 + Math.floor(R() * 13), 7 + Math.floor(R() * 6), i]); }
    for (let i = 0; i < 12; i++) { const t = i / 11, a = Math.PI * (1.05 + t * 0.9); bl.push([cx + Math.round(Math.cos(a) * crx * 0.92), crY + Math.round(Math.sin(a) * cry * 0.85) + 6, 9 + Math.floor(R() * 6), 6 + Math.floor(R() * 4), 40 + i]); }
    bl.forEach(([x, y, rx, ry, sd]) => c.blob(x + 2, y + 3, rx, ry, sd, '#15304e', 0.22));
    bl.forEach(([x, y, rx, ry, sd]) => c.blob(x, y, rx * 0.94, ry * 0.9, sd, '#1f5e72', 0.22));
    bl.forEach(([x, y, rx, ry, sd]) => c.blob(x - rx * 0.16, y - ry * 0.22, rx * 0.66, ry * 0.58, sd + 1, '#33a092', 0.25));
    bl.forEach(([x, y, rx, ry, sd]) => c.blob(x - rx * 0.3, y - ry * 0.42, rx * 0.3, ry * 0.26, sd + 2, '#8af0c8', 0.3));
    // 꽃과 별가루
    for (let i = 0; i < 260; i++) { const [x, y, rx, ry] = bl[i % bl.length], a = R() * 6.28, rr = Math.sqrt(R()) * 0.85; c.r(x + Math.round(Math.cos(a) * rx * rr), y + Math.round(Math.sin(a) * ry * rr), 1, 1, ['#ff9cc4', '#ffd6f0', '#ffe08a', '#ffffff', '#c8fff4'][i % 5], i % 3 ? '' : 'tw' + (i % 3)); }
    // 빛 열매
    c.add('<g class="fruit" shape-rendering="auto">'); for (let i = 0; i < 16; i++) { const a = R() * Math.PI, rr = 0.4 + R() * 0.5, x = cx + Math.round(Math.cos(a) * crx * 0.8 * rr * (R() < 0.5 ? -1 : 1)), y = crY + Math.round(Math.sin(a) * cry * 0.6 * rr); c.add('<circle cx="' + x + '" cy="' + y + '" r="3" fill="#ffe08a" opacity=".35" filter="url(#gb2)"/><circle cx="' + x + '" cy="' + y + '" r="1.2" fill="#fff6c8"/>'); } c.add('</g>');
    // 늘어진 빛 덩굴
    c.add('<g class="sway" style="transform-origin:' + cx + 'px ' + crY + 'px">');
    for (let i = 0; i < 32; i++) { const dx = Math.round((R() * 2 - 1) * crx * 0.86), y0 = crY + Math.round(cry * 0.55 * Math.sqrt(Math.max(0, 1 - (dx / crx) ** 2))) + 2, len = 6 + Math.floor(R() * 18), col = i % 3 ? '#7ef0d8' : '#ffe08a'; for (let k = 0; k < len; k++) c.r(cx + dx + (k % 5 === 4 ? 1 : 0), y0 + k, 1, 1, k % 2 ? col : '#3fb8a0'); c.r(cx + dx, y0 + len, 1, 1, '#ffffff', 'tw' + (i % 3)); }
    c.add('</g>');
    c.add('<g class="wt-breath" shape-rendering="auto" filter="url(#gb7)"><ellipse cx="' + cx + '" cy="' + crY + '" rx="60" ry="22" fill="#d8fff0" opacity=".22"/></g>');
    // 도는 정령 빛 + 나선으로 오르는 빛
    c.add('<g shape-rendering="auto" filter="url(#gb2)">');
    [[52, 14, 10, '#c8fff4'], [38, 10, 7, '#fff3a8'], [62, 18, 14, '#ffd1ea'], [30, 7, 6, '#ffffff']].forEach(([rx, ry, dur, col], k) => { const oy = crY + 14 + k * 7, path = 'M' + (cx - rx) + ' ' + oy + ' a' + rx + ' ' + ry + ' 0 1 0 ' + (2 * rx) + ' 0 a' + rx + ' ' + ry + ' 0 1 0 ' + (-2 * rx) + ' 0'; for (let j = 0; j < 2; j++) c.add('<circle r="' + (2.4 - j * 0.7) + '" fill="' + col + '"><animateMotion dur="' + dur + 's" begin="-' + (j * dur / 2 + k) + 's" repeatCount="indefinite" path="' + path + '"/></circle>'); });
    for (let i = 0; i < 8; i++) { const d = 'M' + cx + ' ' + wl + ' C' + (cx - 20) + ' ' + (wl - 16) + ' ' + (cx + 20) + ' ' + (wl - 34) + ' ' + (cx - 6) + ' ' + (wl - 50) + ' S' + (cx + 12) + ' ' + (crY + 4) + ' ' + (cx + (i % 2 ? 40 : -40)) + ' ' + (crY - 18); c.add('<circle r="1.3" fill="' + ['#fff3a8', '#c8fff4', '#ffffff'][i % 3] + '" opacity="0"><animateMotion dur="7s" begin="' + (i * 0.85) + 's" repeatCount="indefinite" path="' + d + '"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="7s" begin="' + (i * 0.85) + 's" repeatCount="indefinite"/></circle>'); }
    c.add('</g>');
    // 호수 위 연잎과 등불 배, 왕관 둘레의 빛나비
    for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, lx = cx + side * (30 + Math.floor(R() * (LW - 36))), ly = wl + 3 + Math.floor(R() * 8); c.ell(lx, ly, 3, 1, '#2f8a6a'); c.r(lx - 1, ly - 1, 2, 1, '#4fb89a'); if (i % 3 === 0) { c.r(lx, ly - 2, 1, 1, i % 2 ? '#ffe08a' : '#ff9cc4'); c.glow(lx, ly - 2, 3, '#ff9cc4', 0.6, 2); } }
    c.add('<g><animateTransform attributeName="transform" type="translate" values="0 0;' + (LW - 40) + ' 1;0 0" dur="60s" repeatCount="indefinite"/><g class="bob2">'); { const bx = cx - LW + 20, byy = wl + 6; c.r(bx - 5, byy, 10, 2, '#8a6a4a'); c.r(bx - 6, byy - 1, 1, 1, '#8a6a4a'); c.r(bx + 5, byy - 1, 1, 1, '#8a6a4a'); c.r(bx, byy - 6, 1, 6, '#5a4a3a'); c.r(bx - 1, byy - 8, 3, 3, '#ffe08a'); c.glow(bx, byy - 7, 6, '#ffe08a', 0.8, 2); c.ell(bx, byy + 4, 6, 1, '#ffe08a'); } c.add('</g></g>');
    c.add('<g shape-rendering="auto">'); for (let i = 0; i < 6; i++) { const p = 'M' + (cx - 70 + i * 26) + ' ' + (crY + 30 - (i % 3) * 8) + ' c10 -10 20 10 30 0 s20 -14 -10 -6 s-24 8 -20 6'; c.add('<g><animateMotion dur="' + (9 + i * 2) + 's" repeatCount="indefinite" path="' + p + '"/><path d="M0 0 L-2 -2 L-2 1Z M0 0 L2 -2 L2 1Z" fill="' + ['#ffd1ea', '#c8fff4', '#ffe08a'][i % 3] + '"><animate attributeName="d" values="M0 0 L-2 -2 L-2 1Z M0 0 L2 -2 L2 1Z;M0 0 L-1 -2 L-1 1Z M0 0 L1 -2 L1 1Z;M0 0 L-2 -2 L-2 1Z M0 0 L2 -2 L2 1Z" dur=".4s" repeatCount="indefinite"/></path><circle r="2" fill="#ffffff" opacity=".25"/></g>'); } c.add('</g>');
    // 마법진과 물결
    c.add('<g class="atmo" shape-rendering="auto" filter="url(#gb2)" opacity=".8"><g class="wt-rune" style="transform-origin:' + cx + 'px ' + (wl + 4) + 'px"><ellipse cx="' + cx + '" cy="' + (wl + 4) + '" rx="44" ry="3.6" fill="none" stroke="#aefcf0" stroke-width=".7" stroke-dasharray="4 2 1 2"/><ellipse cx="' + cx + '" cy="' + (wl + 4) + '" rx="30" ry="2.4" fill="none" stroke="#ffe08a" stroke-width=".5" stroke-dasharray="1 3"/></g></g>');
    for (let i = 0; i < 6; i++) c.add('<ellipse class="wt-rip r' + (i % 5) + '" cx="' + (cx - 60 + i * 24 + Math.floor(R() * 6)) + '" cy="' + (wl + 4 + (i % 3) * 3) + '" rx="6" ry="1" fill="none" stroke="#ffffff" stroke-width=".4" shape-rendering="auto"/>');
    // ----- 양옆 랜드마크 -----
    const items = [
      [26, (c, x, y, R, k) => { const cols = k % 2 ? ['#c9a6ff', '#7a5ad8', '#f0e6ff'] : ['#7ef0ff', '#3a98c8', '#e0fcff']; c.glow(x, y - 8, 15, cols[0], 0.5, 4); [[-9, 10, 3], [-4, 19, 4], [3, 14, 3], [9, 8, 2], [0, 7, 2]].forEach(([dx, h, w]) => { poly(c, [[x + dx - w, y + 1], [x + dx - w, y - h + w], [x + dx, y - h], [x + dx + w, y - h + w], [x + dx + w, y + 1]], cols[1]); poly(c, [[x + dx - w, y + 1], [x + dx - w, y - h + w], [x + dx, y - h], [x + dx, y + 1]], cols[0]); c.r(x + dx - 1, y - h + w, 1, Math.max(1, h - w - 3), cols[2]); }); c.r(x - 4, y - 21, 1, 1, '#ffffff', 'tw2'); c.r(x + 3, y - 16, 1, 1, '#ffffff', 'tw0'); }],
      [30, (c, x, y, R, k) => { [[-8, 14, 7, '#ff6fae'], [3, 20, 9, '#c96ad8'], [11, 9, 5, '#4fd8b8']].forEach(([dx, h, r, col], i) => { const cc = k % 2 ? ['#4fd8b8', '#ff6fae', '#c96ad8'][i] : col; c.r(x + dx - 1, y - h, 3, h, '#e8e0f6'); c.r(x + dx - 1, y - h, 1, h, '#ffffff'); c.ell(x + dx, y - h, r, Math.max(2, r * 0.55), cc); c.ell(x + dx - 1, y - h - 1, r * 0.6, Math.max(1, r * 0.3), '#ffffff', ''); for (let s = 0; s < r; s += 3) c.r(x + dx - r + 2 + s, y - h - 1 + (s % 2), 1, 1, '#fff6c8', 'tw' + (s % 3)); c.glow(x + dx, y - h, r + 3, cc, 0.55, 4); }); }],
      [34, (c, x, y, R, k) => { const st = ['#8a84a8', '#6a6488', '#b0aac8']; c.r(x - 14, y - 26, 6, 26, st[0]); c.r(x + 8, y - 26, 6, 26, st[0]); c.r(x - 14, y - 26, 1, 26, st[2]); c.r(x + 8, y - 26, 1, 26, st[2]); for (let yy = y - 24; yy < y; yy += 5) { c.r(x - 14, yy, 6, 1, st[1]); c.r(x + 8, yy, 6, 1, st[1]); } c.shape(x - 15, x + 15, y - 36, y - 24, (xx, yy) => { const d = Math.hypot(xx - x, (yy - (y - 24)) * 1.3); return d <= 15 && d >= 9; }, st[0]); c.r(x - 16, y - 27, 32, 2, st[1]); c.add('<g class="wt-rune2" shape-rendering="auto" style="transform-origin:' + x + 'px ' + (y - 14) + 'px"><circle cx="' + x + '" cy="' + (y - 14) + '" r="6" fill="none" stroke="#7ef0ff" stroke-width=".7" stroke-dasharray="2 1.5"/><circle cx="' + x + '" cy="' + (y - 14) + '" r="3" fill="none" stroke="#ffe08a" stroke-width=".5"/></g>'); c.glow(x, y - 14, 9, '#7ef0ff', 0.6, 4); for (let i = 0; i < 16; i++) c.r(x - 14 + Math.floor(R() * 28), y - 30 + Math.floor(R() * 26), 1, 2, i % 4 ? '#3f9a6a' : '#ff9cc4'); }],
      [36, (c, x, y, R, k) => { const top = y - 30; for (let yy = top; yy < y; yy++) { const ww = 16 + Math.round(Math.sin(yy * 0.7) * 1.5); c.r(x - ww, yy, ww * 2, 1, (yy * 3) % 7 < 2 ? '#4f468a' : '#5f58a0'); } c.r(x - 16, top, 32, 2, '#3f9a8a'); c.r(x - 15, top - 1, 30, 1, '#7ef0b8'); pine(c, x + 9, top, 8, R, ['#4a3a6a', '#2f7a72', '#5ac8a0']); c.ell(x - 2, y + 1, 11, 2, '#8fe8ff'); wfall(x - 5, top + 1, y + 1, 6); for (let i = 0; i < 4; i++) c.r(x - 6 + (i % 2) * 8, top + 3 + i * 6, 1, 3, '#3f9a8a'); }],
      [28, (c, x, y, R, k) => { const deer = (dx, big) => { const col = '#eafcff'; c.r(x + dx, y - 7, 9, 4, col); c.r(x + dx + 8, y - 11, 3, 5, col); c.r(x + dx + 10, y - 9, 2, 1, col); [0, 2, 6, 8].forEach((l) => c.r(x + dx + l, y - 3, 1, 3, col)); c.r(x + dx - 1, y - 7, 1, 2, col); if (big) { c.r(x + dx + 8, y - 15, 1, 4, col); c.r(x + dx + 10, y - 15, 1, 4, col); c.r(x + dx + 7, y - 14, 1, 1, col); c.r(x + dx + 11, y - 14, 1, 1, col); } c.glow(x + dx + 5, y - 7, 9, '#aefcf0', 0.6, 4); }; c.add('<g class="bob2">'); deer(-12, true); c.add('</g><g class="bob2 d2">'); deer(2, false); c.add('</g>'); for (let i = 0; i < 6; i++) c.r(x - 12 + Math.floor(R() * 24), y - 14 - Math.floor(R() * 10), 1, 1, '#fff6c8', 'tw' + (i % 3)); }],
      [30, (c, x, y, R, k) => { c.r(x - 1, y - 22, 3, 22, '#6a58a8'); c.r(x - 1, y - 22, 1, 22, '#a090e0'); c.blob(x, y - 24, 12, 6, x, '#1f5e72', 0.2); c.blob(x - 2, y - 26, 8, 3, x + 1, '#33a092', 0.25); c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (y - 24) + 'px">'); for (let i = 0; i < 18; i++) { const dx = -12 + Math.floor(R() * 25), l = 8 + Math.floor(R() * 14); for (let j = 0; j < l; j++) c.r(x + dx, y - 22 + j, 1, 1, j % 3 ? '#4fd8b8' : '#2f8a80'); c.r(x + dx, y - 22 + l, 1, 1, k % 2 ? '#ffe08a' : '#aefcf0', 'tw' + (i % 3)); } c.add('</g>'); c.glow(x, y - 14, 14, '#4fd8b8', 0.3, 4); }],
      [34, (c, x, y, R, k) => { [[-14, 12, 4], [-6, 17, 5], [3, 20, 5], [11, 14, 4]].forEach(([dx, h, w], i) => { c.shape(x + dx - w / 2, x + dx + w / 2, y - h, y, (xx, yy) => yy >= y - h + Math.abs(xx - (x + dx)) * 0.6, '#7a7498'); c.r(x + dx - Math.floor(w / 2), y - h + 2, 1, h - 2, '#9a94b8'); c.r(x + dx, y - h + 5, 1, 3, '#7ef0ff', 'tw' + (i % 3)); c.r(x + dx - 1, y - h + 6, 3, 1, '#7ef0ff', 'tw' + (i % 3)); }); c.ell(x - 1, y - 3, 3, 2, '#fff6c8'); c.glow(x - 1, y - 4, 7, '#ffe08a', 0.8, 4); c.add('<g class="flick" style="transform-origin:' + (x - 1) + 'px ' + y + 'px">'); c.r(x - 2, y - 7, 2, 3, '#ffe08a'); c.r(x - 1, y - 9, 1, 2, '#ffffff'); c.add('</g>'); }],
      [20, (c, x, y, R, k) => { c.r(x - 6, y - 4, 12, 4, '#8a84a8'); c.r(x - 7, y - 5, 14, 1, '#b0aac8'); c.r(x - 2, y - 12, 4, 8, '#9a94b8'); c.r(x - 4, y - 13, 8, 1, '#b0aac8'); c.add('<g class="float0">'); c.ell(x, y - 19, 3, 3, k % 2 ? '#ffd6f0' : '#c8fff4'); c.r(x - 1, y - 20, 1, 1, '#ffffff'); c.glow(x, y - 19, 8, k % 2 ? '#ff9cc4' : '#7ef0d8', 0.8, 4); c.add('</g>'); [-5, 5].forEach((d) => c.r(x + d, y - 6, 1, 1, '#7ef0ff', 'tw1')); }]
      ,
      [30, (c, x, y, R, k) => { c.ell(x, y, 14, 3, '#2e2a74'); c.ell(x, y - 1, 13, 1, '#8fe8ff'); for (let i = 0; i < 5; i++) { const lx = x - 10 + i * 5; c.ell(lx, y, 2, 1, '#2f8a6a'); if (i % 2 === 0) { c.r(lx - 1, y - 2, 3, 1, k % 2 ? '#ffe08a' : '#ff9cc4'); c.r(lx, y - 3, 1, 1, '#ffffff'); c.glow(lx, y - 2, 4, '#ff9cc4', 0.7, 2); } } c.r(x + 8, y - 2, 3, 2, '#4fd8b8'); c.r(x + 9, y - 3, 1, 1, '#1f3a2a'); for (let i = 0; i < 4; i++) c.add('<circle r=".7" fill="#fff6c8"><animateMotion dur="' + (4 + i) + 's" repeatCount="indefinite" path="M' + (x - 8 + i * 5) + ' ' + (y - 4) + ' q3 -6 6 0 q-3 -4 -6 0"/></circle>'); }],
      [28, (c, x, y, R, k) => { c.r(x - 10, y - 16, 20, 16, '#5a4a7a'); c.r(x - 10, y - 16, 2, 16, '#7a6a9a'); for (let yy = y - 15; yy < y; yy += 3) c.r(x - 8 + (yy % 2) * 3, yy, 5, 1, '#4a3a6a'); c.ell(x, y - 16, 10, 2, '#8a78b8'); c.ell(x, y - 16, 7, 1, '#3a2e5a'); c.shape(x - 3, x + 3, y - 8, y, (xx, yy) => yy >= y - 5 || Math.hypot(xx - x, yy - (y - 5)) <= 3, '#ffe08a', 'win'); c.r(x + 5, y - 12, 3, 3, '#ffe08a', 'win'); c.r(x - 8, y - 11, 2, 2, '#7ef0ff', 'win'); c.glow(x, y - 4, 8, '#ffe08a', 0.6, 4); [[-12, 4, '#ff6fae'], [11, 3, '#4fd8b8'], [-9, 2, '#c96ad8']].forEach(([dx, h, col]) => { c.r(x + dx, y - h, 1, h, '#e8e0f6'); c.ell(x + dx, y - h, 2, 1, col); }); c.r(x + 2, y - 21, 1, 4, '#8a78c8'); c.blob(x + 2, y - 22, 3, 2, x, '#33a092', 0.3); c.r(x + 2, y - 26, 1, 3, '#d8d0e8', 'smoke'); }],
      [26, (c, x, y, R, k) => { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, mx = x + Math.round(Math.cos(a) * 11), my = y - 1 + Math.round(Math.sin(a) * 2); c.r(mx, my - 2, 1, 2, '#e8e0f6'); c.ell(mx, my - 3, 1.5, 1, i % 2 ? '#ff6fae' : '#ffe08a'); } c.add('<g shape-rendering="auto" filter="url(#gb2)">'); for (let j = 0; j < 4; j++) c.add('<circle r="1.2" fill="' + ['#fff6c8', '#c8fff4', '#ffd1ea', '#ffffff'][j] + '"><animateMotion dur="5s" begin="-' + (j * 1.25) + 's" repeatCount="indefinite" path="M' + (x - 8) + ' ' + (y - 6) + ' a8 3 0 1 0 16 0 a8 3 0 1 0 -16 0"/><animate attributeName="cy" values="0;-3;0" dur="1.3s" repeatCount="indefinite"/></circle>'); c.add('</g>'); c.glow(x, y - 4, 11, '#ffe08a', 0.35, 4); }],
      [22, (c, x, y, R, k, s) => { let px = x; for (let i = 0; i < 22; i++) { if (i % 4 === 3) px += s; c.r(px, y - i, 2, 1, '#4a3a6a'); } c.r(Math.min(px, px - s * 8), y - 15, 9, 1, '#4a3a6a'); c.r(px - s * 5, y - 19, 1, 4, '#4a3a6a'); const ox = px - s * 6; c.r(ox - 2, y - 21, 5, 5, '#a090c0'); c.r(ox - 2, y - 22, 1, 1, '#a090c0'); c.r(ox + 2, y - 22, 1, 1, '#a090c0'); c.r(ox - 1, y - 20, 1, 1, '#ffe08a', 'blinkr2'); c.r(ox + 1, y - 20, 1, 1, '#ffe08a', 'blinkr2'); c.r(ox, y - 19, 1, 1, '#e8a040'); c.r(ox - 1, y - 17, 3, 1, '#c0b0e0'); for (let i = 0; i < 4; i++) c.r(px + (i % 2 ? 2 : -2), y - 8 - i * 4, 1, 2, '#4fd8b8'); }],
      [18, (c, x, y, R, k) => { c.r(x, y - 24, 1, 24, '#2f7a6a'); for (let i = 0; i < 4; i++) c.r(x + (i % 2 ? 1 : -3), y - 6 - i * 5, 3, 1, '#3f9a7a'); c.ell(x, y - 26, 4, 3, k % 2 ? '#c96ad8' : '#4fd8b8'); c.ell(x, y - 27, 2, 1, '#ffffff'); c.glow(x, y - 26, 9, k % 2 ? '#c96ad8' : '#4fd8b8', 0.7, 4); for (let i = 0; i < 5; i++) c.add('<circle cx="' + (x - 2 + i) + '" cy="' + (y - 27) + '" r=".6" fill="#ffffff" opacity="0"><animate attributeName="cy" from="' + (y - 27) + '" to="' + (y - 60) + '" dur="' + (4 + i) + 's" begin="' + i * 0.9 + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="' + (4 + i) + 's" begin="' + i * 0.9 + 's" repeatCount="indefinite"/></circle>'); c.r(x - 4, y - 3, 3, 3, '#3f9a7a'); c.r(x + 2, y - 2, 3, 2, '#3f9a7a'); }],
      [40, (c, x, y, R, k) => { c.r(x - 20, y - 14, 7, 14, '#5f58a0'); c.r(x + 13, y - 12, 7, 12, '#5f58a0'); c.r(x - 20, y - 14, 7, 1, '#7ef0b8'); c.r(x + 13, y - 12, 7, 1, '#7ef0b8'); for (let xx = x - 13; xx <= x + 13; xx++) { const t = (xx - x + 13) / 26, yy = Math.round(y - 14 + t * 2 + Math.sin(t * Math.PI) * 4); c.r(xx, yy, 1, 1, '#8a6a4a'); if ((xx - x) % 3 === 0) c.r(xx, yy - 3, 1, 3, '#c8b088'); if ((xx - x) % 6 === 0) { c.r(xx, yy - 4, 1, 1, '#ffe08a', 'tw' + ((xx + 30) % 3)); } } c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (y - 12) + 'px">'); for (let i = -2; i <= 2; i++) c.r(x + i * 5, y - 9, 1, 3, i % 2 ? '#7ef0ff' : '#ff9cc4'); c.add('</g>'); }],
      [24, (c, x, y, R, k) => { for (let i = 0; i < 4; i++) c.r(x - 8 + i, y - 2 - i * 2, 16 - i * 2, 2, i % 2 ? '#8a84a8' : '#9a94b8'); c.r(x - 4, y - 16, 2, 8, '#a83a4a'); c.r(x + 3, y - 16, 2, 8, '#a83a4a'); c.r(x - 6, y - 17, 13, 2, '#5f58a0'); c.r(x - 7, y - 18, 15, 1, '#7a74b8'); c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (y - 16) + 'px">'); c.r(x, y - 15, 1, 2, '#3a2e5a'); c.ell(x, y - 12, 2, 2, '#ffd23f'); [-3, 3].forEach((d) => { for (let j = 0; j < 6; j++) c.r(x + d + (j % 2), y - 15 + j, 1, 1, d < 0 ? '#ff6fae' : '#7ef0ff'); }); c.add('</g>'); c.glow(x, y - 12, 6, '#ffd23f', 0.5, 2); }],
      [36, (c, x, y, R, k, side) => {
        const fl = side < 0 ? ' transform="translate(' + (2 * x) + ' 0) scale(-1 1)"' : '';
        c.add('<g' + fl + '>');
        const px = x + 13, col = '#eafcff', dim = '#b8eef8';
        c.ell(px, y, 10, 3, '#2e2a74'); c.ell(px, y - 1, 9, 2, '#5ac8e8'); c.ell(px - 1, y - 2, 6, 1, '#c8f6ff'); c.r(px + 6, y - 2, 2, 1, '#4fb89a'); c.r(px - 7, y - 1, 1, 1, '#ff9cc4');
        c.add('<ellipse cx="' + (px - 4) + '" cy="' + (y - 2) + '" rx="0" ry=".8" fill="none" stroke="#ffffff" stroke-width=".4" shape-rendering="auto"><animate attributeName="rx" values="0;0;1;7;7" keyTimes="0;.42;.44;.78;1" dur="8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.42;.44;.78;1" dur="8s" repeatCount="indefinite"/></ellipse>');
        const bx = x - 12, by = y - 13;
        c.glow(bx + 8, by + 3, 14, '#aefcf0', 0.45, 4);
        c.add('<g class="breathe" style="transform-origin:' + (bx + 7) + 'px ' + (by + 6) + 'px">');
        c.r(bx, by, 14, 6, col); c.r(bx + 1, by - 1, 11, 1, col); c.r(bx, by + 5, 14, 1, dim); c.r(bx + 2, by + 1, 4, 1, '#ffffff');
        [[1, 0], [4, 1], [9, 0], [12, 1]].forEach(([lx, d]) => { c.r(bx + lx, by + 6, 1, 7, d ? dim : col); c.r(bx + lx, by + 12, 1, 1, '#8fd8e8'); });
        for (let i = 0; i < 5; i++) c.r(bx + 3 + i * 2, by + 2 + (i % 2), 1, 1, '#c8fff4', 'tw' + (i % 3));
        c.add('</g>');
        c.add('<g><animateTransform attributeName="transform" type="rotate" values="0 ' + bx + ' ' + by + ';-25 ' + bx + ' ' + by + ';0 ' + bx + ' ' + by + ';0 ' + bx + ' ' + by + '" keyTimes="0;.05;.1;1" dur="5s" repeatCount="indefinite"/>'); c.r(bx - 2, by, 2, 2, col); c.r(bx - 3, by - 1, 1, 1, '#ffffff'); c.add('</g>');
        const nx = bx + 12, ny = by + 3;
        c.add('<g><animateTransform attributeName="transform" type="rotate" values="0 ' + nx + ' ' + ny + ';0 ' + nx + ' ' + ny + ';106 ' + nx + ' ' + ny + ';106 ' + nx + ' ' + ny + ';0 ' + nx + ' ' + ny + ';0 ' + nx + ' ' + ny + '" keyTimes="0;.3;.42;.76;.88;1" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1;.4 0 .2 1;.4 0 .2 1;.4 0 .2 1" dur="8s" repeatCount="indefinite"/>');
        poly(c, [[nx - 1, ny + 1], [nx + 3, ny - 9], [nx + 6, ny - 8], [nx + 3, ny + 1]], col);
        c.r(nx + 2, ny - 12, 6, 4, col); c.r(nx + 7, ny - 11, 3, 2, col); c.r(nx + 9, ny - 10, 1, 1, '#8fd8e8'); c.r(nx + 5, ny - 11, 1, 1, '#2a1f6a'); c.r(nx + 1, ny - 14, 2, 2, dim);
        const ant = [[0, 0], [-1, -1], [-1, -2], [-2, -3], [-2, -4], [-3, -5], [-3, -6], [-4, -7], [0, -3], [1, -4], [2, -5], [-2, -6], [-1, -7], [-4, -4], [-5, -5], [-6, -5]];
        [[nx + 3, ny - 13, '#d8fff8'], [nx + 5, ny - 13, '#c8fff4']].forEach(([ax, ay, ac], q) => ant.forEach(([dx, dy]) => c.r(ax + dx + q * 2, ay + dy, 1, 1, ac)));
        [[nx - 1, ny - 20], [nx + 3, ny - 19], [nx - 3, ny - 17]].forEach(([tx, ty], q) => c.r(tx, ty, 1, 1, '#fff6c8', 'tw' + q));
        c.add('<g shape-rendering="auto" filter="url(#gb2)"><circle cx="' + (nx + 2) + '" cy="' + (ny - 18) + '" r="4" fill="#aefcf0" opacity=".35"/></g>');
        c.add('</g>');
        for (let i = 0; i < 4; i++) c.add('<circle cx="' + (bx + 2 + i * 4) + '" cy="' + (by + 2) + '" r=".55" fill="#c8fff4" opacity="0" shape-rendering="auto"><animate attributeName="cy" from="' + (by + 2) + '" to="' + (by - 14) + '" dur="' + (3 + i * 0.7) + 's" begin="' + i * 0.8 + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="' + (3 + i * 0.7) + 's" begin="' + i * 0.8 + 's" repeatCount="indefinite"/></circle>');
        c.add('</g>');
      }]
    ];
    const fill = (c, x, y, R) => { const t = Math.floor(R() * 6); if (t === 0) { for (let i = 0; i < 5; i++) { const h = 3 + Math.floor(R() * 6); c.r(x - 3 + i * 2, y - h, 1, h, '#2f7a6a'); c.r(x - 3 + i * 2, y - h, 1, 1, '#7ef0d8'); } } else if (t === 1) { for (let i = 0; i < 3; i++) { const fx = x - 3 + i * 3, h = 4 + Math.floor(R() * 4), col = ['#ff9cc4', '#c9a6ff', '#ffe08a'][Math.floor(R() * 3)]; c.r(fx, y - h, 1, h, '#2f7a6a'); c.blob(fx, y - h - 1, 1.6, 1.2, fx, col, 0.3); c.glow(fx, y - h - 1, 3, col, 0.5, 2); } } else if (t === 2) { c.blob(x, y - 2, 5 + R() * 2, 3, x, '#1f5e5a', 0.3); c.blob(x - 1, y - 3, 3, 1.5, x + 1, '#33a092', 0.3); for (let i = 0; i < 3; i++) c.r(x - 3 + Math.floor(R() * 6), y - 4 + Math.floor(R() * 2), 1, 1, '#aefcf0', 'tw' + i); } else if (t === 3) { c.r(x, y - 3, 1, 3, '#e8e0f6'); c.ell(x, y - 3, 2, 1, '#4fd8b8'); c.r(x + 3, y - 2, 1, 2, '#e8e0f6'); c.ell(x + 3, y - 2, 1, 1, '#ff6fae'); c.glow(x + 1, y - 3, 4, '#4fd8b8', 0.6, 2); } else if (t === 4) { c.blob(x, y - 1, 4, 2, x, '#6a64a0', 0.3); c.r(x - 2, y - 3, 3, 1, '#8a84c0'); c.r(x - 1, y - 2, 1, 1, '#7ef0ff', 'tw1'); for (let i = 0; i < 4; i++) c.r(x - 3 + i * 2, y - 4 - (i % 2), 1, 2, '#3f9a7a'); } else { const h = 7 + Math.floor(R() * 6); for (let i = 0; i < h; i++) c.r(x + Math.round(Math.sin(i / 3) * 1.2), y - i, 1, 1, '#2f7a6a'); for (let i = 2; i < h; i += 2) { c.r(x - 2, y - i, 2, 1, '#3f9a7a'); c.r(x + 1, y - i - 1, 2, 1, '#3f9a7a'); } c.r(x, y - h - 1, 1, 1, '#ffe08a', 'tw2'); } };
    place(c, cx, LW + 22, items, fill, gy, { found: '#1f4a5a', foundTop: '#2f6a6a', gap: 6, gapR: 14 });
    // 가장자리 앞쪽 고사리 실루엣 (양끝에만)
    [[2, 1], [W - 3, -1]].forEach(([x0, d]) => { for (let k = 0; k < 3; k++) { const fx = x0 + d * k * 5, fh = 18 + k * 5; for (let i = 0; i < fh; i++) { const xx = fx + d * Math.round(Math.sin(i / 6) * 2); c.r(xx, H - i, 1, 1, '#0f2a36'); if (i % 3 === 0 && i > 3) { c.r(xx - 3, H - i, 3, 1, '#153a44'); c.r(xx + 1, H - i + 1, 3, 1, '#153a44'); } } c.r(fx, H - fh - 1, 1, 1, '#aefcf0', 'tw' + k); } });
    // 반딧불, 꽃잎 바람
    c.add('<g filter="url(#gb2)" shape-rendering="auto">'); for (let i = 0; i < W / 6; i++) c.add('<circle class="orb o' + (i % 4) + '" cx="' + Math.floor(R() * W) + '" cy="' + (wl - 4 - Math.floor(R() * 40)) + '" r="' + (0.7 + R()).toFixed(1) + '" fill="' + ['#fff6c8', '#ffffff', '#c8fff4', '#ffd1ea'][i % 4] + '"/>'); c.add('</g>');
    c.add('<g class="wt-gust">'); for (let i = 0; i < 50; i++) c.r(cx - 50 + Math.floor(R() * 100), crY - 10 + Math.floor(R() * 36), 1 + (i % 2), 1, ['#ff9cc4', '#ffe0f0', '#ffffff', '#ffe08a'][i % 4], 'gp g' + (i % 4)); c.add('</g>');
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 한옥 마을: 노을 지는 수묵 산, 궁궐 문루, 언덕에 기댄 집들
  // ======================================================================
  function hanok(Wpx) {
    const H = 90, Hpx = 180, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 51), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(21), n2 = noise(22), n3 = noise(23), n4 = noise(24);
    c.grad('hnsky', [[0, '#2a3466', 0], [0.35, '#5a5a92', 0.3], [0.7, '#e89a86', 0.5], [1, '#ffd8a8', 0.65]]);
    for (let i = 0; i < W / 8; i++) c.r(Math.floor(R() * W), Math.floor(R() * 26), 1, 1, '#ffffff', 'tw' + (i % 3));
    const mx = Math.round(W * 0.76); c.glow(mx, 18, 18, '#fff0d0', 0.6, 7); c.ell(mx, 18, 8, 8, '#fff4dc'); c.ell(mx + 2, 20, 2, 2, '#f2e2c0'); c.ell(mx - 3, 16, 1.5, 1.5, '#f2e2c0');
    for (let i = 0; i < 5; i++) { const bx = Math.floor(W * (0.1 + R() * 0.8)), by = 10 + Math.floor(R() * 14); c.r(bx, by, 1, 1, '#3a3050'); c.r(bx + 1, by + 1, 1, 1, '#3a3050'); c.r(bx + 2, by, 1, 1, '#3a3050'); }
    land(c, (x) => 34 + n1(x) * 20, ['#9a90b8', '#8a82aa'], null, null, 'atmo far'); haze(c, 42, 8, '#ffe0d0', 0.3);
    land(c, (x) => 48 + n2(x) * 14, ['#7a7898', '#6a6888'], null, null, 'atmo far'); haze(c, 56, 6, '#ffe0d0', 0.28);
    const mid = land(c, (x) => 60 + n3(x) * 8, ['#5a7062', '#46584e', '#506456']);
    for (let i = 0; i < W / 14; i++) { const x = Math.floor(R() * W); if (Math.abs(x - cx) < 40) continue; pine(c, x, mid(x) + 1, 4 + Math.floor(R() * 6), R, ['#33403a', '#3a5244', '#4a6650']); }
    haze(c, 66, 5, '#ffe6d6', 0.25);
    const gy = land(c, (x) => H - 10 + n4(x) * 4 - Math.max(0, 1 - Math.abs(x - cx) / 60) * 3, ['#a89a78', '#8a7c5c', '#9a8c6a']);
    // 가운데: 궁궐 문루 (돌 기단 위 이층 지붕)
    const by = H - 12, red = '#a8382a', grn = '#3f8a6a';
    for (let k = 0; k < 4; k++) c.r(cx - 40 + k * 2, by + k, 80 - k * 4, 1, k % 2 ? '#c8c0ae' : '#ddd6c6');
    c.r(cx - 38, by - 5, 76, 5, '#d8d0be'); c.r(cx - 38, by - 5, 76, 1, '#ece6d8'); for (let x = cx - 36; x < cx + 36; x += 6) c.r(x, by - 4, 1, 4, '#bcb4a2');
    c.r(cx - 34, by - 24, 68, 19, '#efe6d4');
    for (let x = cx - 33; x <= cx + 31; x += 8) { c.r(x, by - 24, 3, 19, red); c.r(x, by - 24, 1, 19, '#c8503e'); }
    c.r(cx - 34, by - 26, 68, 2, grn); for (let x = cx - 33; x < cx + 34; x += 3) c.r(x, by - 26, 1, 1, '#e05a4a');
    [[cx - 21, 7], [cx - 5, 10], [cx + 13, 7]].forEach(([x, w]) => { c.shape(x, x + w, by - 18, by - 5, (xx, yy) => yy >= by - 14 || ((xx - x - w / 2) / (w / 2)) ** 2 + ((yy - (by - 14)) / 4) ** 2 <= 1, '#3a2418'); c.r(x + Math.floor(w / 2), by - 14, 1, 9, '#5a3a28'); });
    giwa(c, cx, by - 26, 46, 8, '#4a4a58', '#2e2e3a');
    c.r(cx - 22, by - 42, 44, 8, '#efe6d4'); for (let x = cx - 21; x <= cx + 19; x += 6) c.r(x, by - 42, 2, 8, red); c.r(cx - 22, by - 43, 44, 1, grn);
    for (let x = cx - 18; x < cx + 18; x += 6) { c.r(x + 2, by - 40, 2, 3, '#ffd77a', 'win'); }
    giwa(c, cx, by - 42, 32, 8, '#4a4a58', '#2e2e3a');
    [[cx - 30, '#e05a4a'], [cx + 30, '#4a6ad8'], [cx - 12, '#e05a4a'], [cx + 12, '#4a6ad8']].forEach(([x, col], i) => { c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (by - 26) + 'px">'); c.r(x, by - 26, 1, 3, '#2e2e3a'); c.r(x - 1, by - 23, 3, 4, col); c.r(x - 1, by - 22, 3, 1, '#ffd77a'); c.add('</g>'); c.glow(x, by - 21, 4, '#ffd77a', 0.7, 2); });
    pine(c, cx - 48, by + 2, 22, R); pine(c, cx + 50, by + 3, 18, R);
    const items = [
      [46, (c, x, y, R, k, s) => { const hx = x + s * 6; c.r(hx - 13, y - 3, 26, 3, '#c8c0ae'); c.r(hx - 12, y - 13, 24, 10, '#f2ece0'); for (let xx = hx - 12; xx <= hx + 11; xx += 6) c.r(xx, y - 13, 1, 10, '#6a4a32'); c.r(hx - 12, y - 9, 24, 1, '#6a4a32'); c.r(hx - 4, y - 12, 7, 8, '#d8c8a8'); for (let yy = y - 11; yy < y - 4; yy += 2) c.r(hx - 4, yy, 7, 1, '#a88a62'); c.r(hx + 6, y - 11, 4, 4, '#ffd77a', 'win'); giwa(c, hx, y - 13, 17, 6, '#505060', '#34343e'); const wx = x - s * 15; for (let xx = wx - 7; xx <= wx + 7; xx++) { c.r(xx, y - 7, 1, 7, (xx + y) % 4 ? '#d8ccb4' : '#bcae94'); } c.r(wx - 8, y - 8, 17, 1, '#505060'); c.r(wx - 7, y - 9, 15, 1, '#3a3a46'); const tx = x - s * 6; c.r(tx, y - 14, 1, 8, '#5a3a2a'); c.blob(tx, y - 16, 6, 4, tx, '#6a8a3a', 0.3); for (let i = 0; i < 7; i++) c.r(tx - 4 + Math.floor(R() * 9), y - 19 + Math.floor(R() * 6), 1, 1, '#ff8a2a'); }],
      [14, (c, x, y, R, k) => { c.r(x - 6, y - 3, 12, 3, '#b8b0a0'); let yy = y - 3; [5, 4, 4, 3, 3].forEach((w, i) => { const h = i ? 3 : 5; c.r(x - w + 1, yy - h, (w - 1) * 2, h, '#c8c0b0'); c.r(x - w + 1, yy - h, 1, h, '#ddd6c6'); yy -= h; c.r(x - w - 1, yy - 1, w * 2 + 2, 1, '#9a9484'); c.r(x - w - 2, yy - 2, 1, 1, '#9a9484'); c.r(x + w + 1, yy - 2, 1, 1, '#9a9484'); yy -= 1; }); c.r(x, yy - 3, 1, 3, '#9a9484'); c.ell(x, yy - 4, 1, 1, '#9a9484'); }],
      [42, (c, x, y, R, k) => { c.ell(x + 4, y - 1, 18, 3, '#6a9aa8'); c.ell(x + 4, y - 2, 16, 1, '#9ad0d8'); for (let i = 0; i < 6; i++) { const lx = x - 10 + i * 5; c.ell(lx, y - 1, 2, 1, '#4a8a4a'); if (i % 2) c.r(lx, y - 3, 1, 2, '#ff9cc4'); } c.r(x - 11, y - 14, 2, 14, '#8a5a3a'); c.r(x - 1, y - 14, 2, 14, '#8a5a3a'); c.r(x - 12, y - 3, 14, 1, '#6a4a32'); c.r(x - 13, y - 16, 18, 2, '#3f8a6a'); for (let xx = x - 12; xx < x + 4; xx += 3) c.r(xx, y - 16, 1, 1, '#e05a4a'); giwa(c, x - 5, y - 16, 12, 5, '#505060', '#34343e'); c.r(x - 5, y - 26, 1, 2, '#ffd23f'); }],
      [26, (c, x, y, R, k) => { c.r(x - 12, y - 3, 24, 3, '#c8c0ae'); c.r(x - 12, y - 3, 24, 1, '#ddd6c6'); [[-9, 5, 4], [-3, 6, 5], [4, 5, 4], [9, 3, 3], [-6, 3, 2], [1, 3, 2]].forEach(([dx, h, r], i) => { const yy = y - 3 - (i > 3 ? 0 : 0); c.ell(x + dx, yy - h * 0.6, r, h * 0.7, i % 2 ? '#6a3a24' : '#5a3020'); c.r(x + dx - r + 1, yy - h, 1, h - 1, '#8a5a3a'); c.r(x + dx - Math.max(1, r - 2), yy - h * 1.2, Math.max(2, (r - 2) * 2), 1, '#3a2014'); }); }],
      [24, (c, x, y, R, k) => { c.add('<g class="sway" style="transform-origin:' + x + 'px ' + y + 'px">'); for (let i = 0; i < 11; i++) { const bx = x - 11 + i * 2 + (i % 2), h = 20 + Math.floor(R() * 14); c.r(bx, y - h, 1, h, i % 3 ? '#5a9a4a' : '#7ab85a'); for (let yy = y - h + 3; yy < y; yy += 5) c.r(bx, yy, 1, 1, '#3f6a32'); for (let j = 0; j < 3; j++) { const ly = y - h + 2 + j * 6; c.r(bx + (j % 2 ? 1 : -3), ly, 3, 1, '#4a8a3a'); } } c.add('</g>'); }],
      [26, (c, x, y, R, k) => { c.r(x - 11, y - 3, 22, 3, '#c8c0ae'); c.r(x - 10, y - 18, 2, 15, '#a8382a'); c.r(x + 8, y - 18, 2, 15, '#a8382a'); c.r(x - 11, y - 19, 22, 2, '#3f8a6a'); giwa(c, x, y - 19, 14, 6, '#505060', '#34343e'); c.r(x, y - 17, 1, 2, '#3a2a1a'); c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (y - 15) + 'px">'); c.shape(x - 4, x + 4, y - 15, y - 6, (xx, yy) => Math.abs(xx - x) <= 2 + (yy - (y - 15)) * 0.25, '#8a6a3a'); c.r(x - 4, y - 7, 9, 1, '#6a4a22'); c.r(x - 2, y - 13, 1, 5, '#b8945a'); c.add('</g>'); }],
      [50, (c, x, y, R, k, s) => { [[-14, 0, 11], [9, -7, 10]].forEach(([dx, dy, w], i) => { const hx = x + dx * s, hy = y + dy; if (dy) { for (let yy = hy; yy < y; yy++) c.r(hx - w - 2, yy, w * 2 + 4, 1, (yy % 3) ? '#a8a090' : '#8a8274'); for (let yy = hy; yy < y; yy += 3) for (let xx = hx - w - 2 + (yy % 2) * 2; xx < hx + w + 2; xx += 5) c.r(xx, yy, 1, 1, '#6a6458'); } c.r(hx - w, hy - 8, w * 2, 8, '#f2ece0'); c.r(hx - w, hy - 5, w * 2, 1, '#6a4a32'); c.r(hx - 2, hy - 7, 4, 7, '#a88a62'); c.r(hx + w - 6, hy - 7, 3, 3, '#ffd77a', 'win'); if (i === 1 && k % 2 === 0) { for (let kk = 0; kk < 5; kk++) c.r(hx - w - 1 + kk, hy - 9 - kk, w * 2 + 2 - kk * 2, 1, kk % 2 ? '#c8a860' : '#b89850'); } else giwa(c, hx, hy - 8, w + 3, 5, '#505060', '#34343e'); c.r(hx + w - 3, hy - 16, 1, 3, '#cfc8c0', 'smoke'); }); }],
      [22, (c, x, y, R, k) => { c.r(x - 10, y - 16, 2, 16, '#6a4a32'); c.r(x + 8, y - 16, 2, 16, '#6a4a32'); c.r(x - 8, y - 13, 16, 13, '#8a5a3a'); c.r(x, y - 13, 1, 13, '#5a3a24'); c.r(x - 2, y - 7, 1, 1, '#ffd23f'); c.r(x + 2, y - 7, 1, 1, '#ffd23f'); giwa(c, x, y - 16, 13, 5, '#505060', '#34343e'); [[x - 12, '#e05a4a'], [x + 12, '#4a6ad8']].forEach(([lx, col]) => { c.add('<g class="sway" style="transform-origin:' + lx + 'px ' + (y - 16) + 'px">'); c.r(lx, y - 16, 1, 2, '#2e2e3a'); c.r(lx - 1, y - 14, 3, 4, col); c.r(lx - 1, y - 13, 3, 1, '#ffd77a'); c.add('</g>'); c.glow(lx, y - 12, 4, '#ffd77a', 0.7, 2); }); }]
    ];
    const fill = (c, x, y, R) => { const t = Math.floor(R() * 3); if (t === 0) pine(c, x, y, 10 + Math.floor(R() * 10), R); else if (t === 1) { c.blob(x, y - 2, 4, 2.5, x, '#5a7a4a', 0.3); c.r(x - 1, y - 4, 2, 1, '#7a9a5a'); } else { c.r(x - 1, y - 6, 3, 1, '#b8b0a0'); c.r(x - 2, y - 7, 5, 1, '#9a9484'); c.r(x - 1, y - 5, 3, 3, '#c8c0b0'); c.r(x, y - 4, 1, 1, '#ffd77a', 'win'); c.r(x - 1, y - 2, 3, 2, '#b8b0a0'); } };
    place(c, cx, 58, items, fill, gy, { found: '#9a9080', foundTop: '#b8b0a0', gap: 9, gapR: 20 });
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 사이버펑크: 비 내리는 네온 메가시티, 고가 열차, 날아다니는 차
  // ======================================================================
  function cyber(Wpx) {
    const H = 100, Hpx = 200, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 61), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(31), n2 = noise(32), gb = H - 6;
    c.grad('cysky', [[0, '#120a2a', 0], [0.45, '#2a1450', 0.4], [0.8, '#7a1f6a', 0.55], [1, '#ff4f9a', 0.6]]);
    const mx = Math.round(W * 0.2); c.glow(mx, 18, 16, '#ff6fd0', 0.5, 7); c.ell(mx, 18, 9, 9, '#ffb8e8'); for (let y = 11; y < 27; y += 3) c.r(mx - 9, y, 18, 1, '#ff8fd8', 'atmo');
    // 먼 스카이라인 (높이가 제각각)
    for (let x = -2; x < W;) { const w = 4 + Math.floor(R() * 9), h = Math.round(30 + n1(x) * 22 + R() * 14); c.r(x, gb - h, w, h, '#2a1f52', 'atmo'); if (R() < 0.3) c.r(x + Math.floor(w / 2), gb - h - 4, 1, 4, '#2a1f52', 'atmo'); for (let i = 0; i < h / 4; i++) if (R() < 0.4) c.r(x + 1 + Math.floor(R() * (w - 2)), gb - h + 2 + Math.floor(R() * (h - 4)), 1, 1, ['#ff6fd0', '#5ff0ff', '#ffd23f'][Math.floor(R() * 3)], 'atmo'); x += w; }
    haze(c, gb - 26, 10, '#ff4f9a', 0.18);
    const bld = (x, w, h, base, trim, cls) => { c.r(x, gb - h, w, h, base); c.r(x, gb - h, w, 1, trim); c.r(x, gb - h, 1, h, '#3a2f6a'); for (let yy = gb - h + 3; yy < gb - 2; yy += 3) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (R() < 0.55) c.r(xx, yy, 1, 1, R() < 0.8 ? '#ffd77a' : '#5ff0ff', R() < 0.1 ? 'win' : ''); };
    // 가운데 메가타워
    c.r(cx - 12, 18, 24, gb - 18, '#1e1640'); c.r(cx - 12, 18, 2, gb - 18, '#3a2f6a'); c.r(cx + 10, 18, 2, gb - 18, '#140e2e');
    for (let y = 22; y < gb - 2; y += 3) for (let x = cx - 9; x < cx + 9; x += 2) if ((x * 7 + y * 3) % 5) c.r(x, y, 1, 1, (x + y) % 9 ? '#5ff0ff' : '#ff6fd0');
    c.r(cx - 14, 30, 28, 2, '#ff3fa4', 'flick'); c.r(cx - 14, 60, 28, 1, '#3ff0ff');
    for (let k = 0; k < 6; k++) c.r(cx - 6 + k, 18 - k * 2, 12 - k * 2, 2, '#2a1f52');
    c.r(cx, 0, 1, 8, '#8a7ab8'); c.r(cx, 0, 1, 1, '#ff3a3a', 'blinkr');
    c.add('<g shape-rendering="auto"><ellipse cx="' + cx + '" cy="26" rx="22" ry="4" fill="none" stroke="#5ff0ff" stroke-width=".8" opacity=".8"><animate attributeName="ry" values="4;5.5;4" dur="3s" repeatCount="indefinite"/></ellipse><ellipse cx="' + cx + '" cy="44" rx="18" ry="3" fill="none" stroke="#ff6fd0" stroke-width=".6" opacity=".7"><animate attributeName="rx" values="18;21;18" dur="4s" repeatCount="indefinite"/></ellipse></g>');
    c.glow(cx, 26, 26, '#5ff0ff', 0.3, 7);
    // 세로 네온 간판
    c.r(cx + 13, 40, 4, 26, '#140e2e'); for (let y = 42; y < 64; y += 5) { c.r(cx + 14, y, 2, 3, '#ff3fa4', 'flick'); } c.glow(cx + 15, 52, 8, '#ff3fa4', 0.5, 4);
    const items = [
      [30, (c, x, y, R, k) => { bld(x - 15, 30, 44, '#241a4a', '#ff3fa4'); c.r(x - 12, gb - 38, 24, 14, '#0a0618'); c.add('<rect x="' + (x - 11) + '" y="' + (gb - 37) + '" width="22" height="12" fill="#ff4f9a"><animate attributeName="fill" values="#ff4f9a;#5ff0ff;#ffd23f;#a855f7;#ff4f9a" dur="6s" repeatCount="indefinite"/></rect>'); c.r(x - 3, gb - 34, 2, 2, '#ffffff'); c.r(x + 1, gb - 34, 2, 2, '#ffffff'); c.r(x - 4, gb - 33, 8, 2, '#ffffff'); c.r(x - 3, gb - 31, 6, 1, '#ffffff'); c.r(x - 2, gb - 30, 4, 1, '#ffffff'); c.r(x - 1, gb - 29, 2, 1, '#ffffff'); c.glow(x, gb - 31, 16, '#ff6fd0', 0.4, 4); }],
      [34, (c, x, y, R, k) => { bld(x - 17, 34, 34, '#2a2050', '#5ff0ff'); for (let yy = gb - 30; yy < gb - 4; yy += 6) { c.r(x - 18, yy, 3, 2, '#6a6a8a'); c.r(x + 15, yy + 2, 3, 2, '#6a6a8a'); c.r(x - 15, yy + 3, 30, 1, '#3a2f6a'); for (let xx = x - 13; xx < x + 13; xx += 4) c.r(xx, yy + 4, 2, 2, ['#ff6fd0', '#5ff0ff', '#ffd23f', '#ffffff'][(xx + yy) % 4]); } }],
      [24, (c, x, y, R, k) => { let yy = gb; [[11, 10], [9, 9], [7, 8], [5, 7], [3, 6]].forEach(([w, h]) => { c.r(x - w + 1, yy - h, w * 2 - 2, h, '#1e1640'); c.r(x - w + 3, yy - h + 3, w * 2 - 6, 2, '#ffd77a', 'win'); yy -= h; c.r(x - w - 1, yy - 1, w * 2 + 2, 1, k % 2 ? '#5ff0ff' : '#ff3fa4'); c.r(x - w - 2, yy - 2, 1, 1, '#ff3fa4'); c.r(x + w + 1, yy - 2, 1, 1, '#ff3fa4'); yy -= 1; }); c.r(x, yy - 5, 1, 5, '#8a7ab8'); c.glow(x, yy - 10, 18, '#ff3fa4', 0.25, 7); }],
      [28, (c, x, y, R, k) => { bld(x - 14, 28, 16, '#2a2050', '#ffd23f'); c.r(x - 12, gb - 6, 24, 6, '#3a1f2a'); for (let xx = x - 12; xx < x + 12; xx += 4) c.r(xx, gb - 8, 2, 2, xx % 8 ? '#ff4f4f' : '#ffffff'); c.r(x - 12, gb - 8, 24, 1, '#ff3fa4'); c.r(x - 8, gb - 4, 6, 2, '#ffd77a'); c.r(x + 2, gb - 5, 3, 4, '#ff6a3a'); c.glow(x + 3, gb - 4, 5, '#ff6a3a', 0.8, 2); for (let i = 0; i < 3; i++) c.r(x - 6 + i * 2, gb - 12, 1, 3, '#e8e0f6', 'smoke'); }],
      [40, (c, x, y, R, k) => { c.shape(x - 20, x + 20, gb - 22, gb, (xx, yy) => ((xx - x) / 20) ** 2 + ((yy - gb) / 22) ** 2 <= 1, '#241a4a'); for (let i = 1; i < 5; i++) c.shape(x - 20, x + 20, gb - 22, gb, (xx, yy) => { const d = ((xx - x) / 20) ** 2 + ((yy - gb) / 22) ** 2; return Math.abs(d - i * 0.2) < 0.025; }, i % 2 ? '#5ff0ff' : '#ff3fa4', i === 2 ? 'flick' : ''); c.r(x - 4, gb - 5, 8, 5, '#ffd77a'); c.glow(x, gb - 14, 18, '#5ff0ff', 0.3, 7); }],
      [30, (c, x, y, R, k) => { bld(x - 8, 16, 22, '#2a2050', '#5ff0ff'); c.r(x + 10, gb - 52, 2, 52, '#ffb02a'); for (let yy = gb - 50; yy < gb; yy += 3) c.r(x + 9, yy, 4, 1, '#c88a1a'); c.r(x - 14, gb - 54, 34, 2, '#ffb02a'); for (let xx = x - 14; xx < x + 20; xx += 3) c.r(xx, gb - 52, 1, 1, '#c88a1a'); c.r(x - 12, gb - 52, 1, 14, '#8a8aa8'); c.r(x - 14, gb - 38, 5, 3, '#6a6a8a'); c.r(x + 19, gb - 55, 1, 1, '#ff3a3a', 'blinkr'); }],
      [22, (c, x, y, R, k) => { c.r(x - 4, gb - 56, 8, 56, '#1e1640'); c.r(x - 4, gb - 56, 1, 56, '#3a2f6a'); for (let yy = gb - 54; yy < gb; yy += 4) c.r(x - 2, yy, 4, 1, '#5ff0ff'); c.r(x - 1, gb - 64, 2, 8, '#8a7ab8'); c.r(x, gb - 64, 1, 1, '#ff3a3a', 'blinkr'); c.add('<g shape-rendering="auto">'); const p = 'M' + (x - 14) + ' ' + (gb - 40) + ' a14 5 0 1 0 28 0 a14 5 0 1 0 -28 0'; ['#ff8fd0', '#5ff0ff'].forEach((col, j) => c.add('<g><animateMotion dur="7s" begin="-' + j * 3.5 + 's" repeatCount="indefinite" rotate="auto" path="' + p + '"/><ellipse rx="3" ry="1.3" fill="' + col + '" opacity=".85"/><path d="M-3 0 L-6 -2 L-6 2Z" fill="' + col + '" opacity=".85"/></g>')); c.add('</g>'); c.glow(x, gb - 40, 16, '#ff8fd0', 0.3, 7); }]
    ];
    const fill = (c, x, y, R) => { for (let xx = x - 12; xx < x + 12;) { const w = 5 + Math.floor(R() * 7); bld(xx, w, 10 + Math.floor(R() * 36), ['#241a4a', '#2a2050', '#1e1640'][Math.floor(R() * 3)], ['#ff3fa4', '#5ff0ff', '#ffd23f'][Math.floor(R() * 3)]); if (R() < 0.25) { c.r(xx + 1, gb - 30 - Math.floor(R() * 10), w - 2, 4, '#0a0618'); c.r(xx + 2, gb - 29 - Math.floor(R() * 10), w - 4, 2, ['#ff3fa4', '#5ff0ff', '#ffd23f'][Math.floor(R() * 3)], 'flick'); } xx += w; } };
    place(c, cx, 18, items, fill, null, { gap: 24, gapR: 20 });
    // 고가 철로 + 열차
    const ty = gb - 22; c.r(0, ty, W, 2, '#3a2f6a'); c.r(0, ty, W, 1, '#8a7ab8'); for (let x = 6; x < W; x += 30 + Math.floor(R() * 26)) c.r(x, ty + 2, 3, gb - ty - 2, '#2a2050');
    c.add('<g><animateTransform attributeName="transform" type="translate" from="-80 0" to="' + (W + 80) + ' 0" dur="16s" repeatCount="indefinite"/>'); for (let i = 0; i < 4; i++) { c.r(-70 + i * 17, ty - 6, 16, 6, '#d8d0f0'); c.r(-70 + i * 17, ty - 6, 16, 1, '#ffffff'); for (let w = 0; w < 4; w++) c.r(-68 + i * 17 + w * 4, ty - 4, 2, 2, '#5ff0ff'); } c.r(-4, ty - 5, 3, 3, '#ffd77a'); c.add('</g>');
    // 날아다니는 차
    [[14, 22, 1], [36, 30, -1], [8, 38, 1], [46, 26, -1]].forEach(([y, dur, d], i) => { c.add('<g><animateTransform attributeName="transform" type="translate" from="' + (d > 0 ? -20 : W + 20) + ' 0" to="' + (d > 0 ? W + 20 : -20) + ' 0" dur="' + dur + 's" begin="-' + i * 5 + 's" repeatCount="indefinite"/>'); c.r(-3, y, 6, 2, '#c8c0e8'); c.r(-2, y - 1, 4, 1, '#5ff0ff'); c.r(d > 0 ? 3 : -4, y, 1, 1, '#ffffff'); c.r(d > 0 ? -12 : 4, y + 1, 9, 1, d > 0 ? '#ff3fa4' : '#ff3a3a', 'atmo'); c.add('</g>'); });
    // 거리와 비
    c.r(0, gb, W, H - gb, '#140e2e'); c.r(0, gb, W, 1, '#ff3fa4'); for (let x = 0; x < W; x += 9) c.r(x, gb + 3, 4, 1, '#3a2f6a');
    for (let i = 0; i < W / 3; i++) c.r(Math.floor(R() * W), Math.floor(R() * gb), 1, 3, '#8fb8ff', 'rain r' + (i % 3) + ' atmo');
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 우주 기지: 달 표면, 떠오르는 고리 행성, 돔 기지와 로켓
  // ======================================================================
  function space(Wpx) {
    const H = 100, Hpx = 190, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 71), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(41), n2 = noise(42);
    c.grad('spsky', [[0, '#05061a', 0], [0.6, '#141a4a', 0.4], [1, '#2a2a6a', 0.6]]);
    [[0.3, 30, 40, '#6a3ad8'], [0.7, 20, 46, '#d83a8a'], [0.55, 50, 30, '#2a8ad8']].forEach(([fx, y, r, col]) => c.glow(Math.round(W * fx), y, r, col, 0.16, 7));
    for (let i = 0; i < W / 1.8; i++) c.r(Math.floor(R() * W), Math.floor(R() * 70), 1, 1, ['#ffffff', '#c8d8ff', '#ffe0c0'][i % 3], i % 3 ? 'tw' + (i % 3) : '');
    // 고리 행성
    const px = Math.round(W * 0.16), py = 40;
    c.glow(px, py, 30, '#ffb870', 0.35, 7);
    c.add('<g shape-rendering="auto"><ellipse cx="' + px + '" cy="' + py + '" rx="38" ry="7" fill="none" stroke="#f0d8b0" stroke-width="3" opacity=".7" transform="rotate(-14 ' + px + ' ' + py + ')"/></g>');
    c.ell(px, py, 20, 20, '#e8945a'); for (let k = -18; k < 20; k += 5) c.shape(px - 20, px + 20, py + k, py + k + 2, (xx, yy) => ((xx - px) / 20) ** 2 + ((yy - py) / 20) ** 2 <= 1, k % 2 ? '#f0b070' : '#c8743a');
    c.shape(px - 20, px + 20, py - 20, py + 20, (xx, yy) => ((xx - px) / 20) ** 2 + ((yy - py) / 20) ** 2 <= 1 && ((xx - px - 8) / 20) ** 2 + ((yy - py - 6) / 20) ** 2 > 1, '#7a3a2a');
    c.add('<g shape-rendering="auto"><path d="M' + (px - 37) + ' ' + (py + 9) + ' A38 7 0 0 0 ' + (px + 37) + ' ' + (py - 9) + '" fill="none" stroke="#fff0d0" stroke-width="3" opacity=".85" transform="rotate(-14 ' + px + ' ' + py + ') rotate(14 ' + px + ' ' + py + ')"/></g>');
    const ex = Math.round(W * 0.84); c.glow(ex, 16, 10, '#5ab0ff', 0.5, 4); c.ell(ex, 16, 6, 6, '#3a7ad8'); c.blob(ex - 1, 15, 3, 2, 3, '#5ac870', 0.3); c.blob(ex + 2, 18, 2, 1.5, 5, '#5ac870', 0.3); c.r(ex - 3, 13, 3, 1, '#ffffff');
    // 지형
    land(c, (x) => 64 + n1(x) * 12, ['#6a6a8a', '#4a4a6a'], null, null, 'atmo far');
    const gy = land(c, (x) => H - 12 + n2(x) * 5, ['#c8c8d8', '#9a9ab0', '#8a8aa0']);
    for (let i = 0; i < W / 18; i++) { const x = Math.floor(R() * W), y = gy(x) + 3 + Math.floor(R() * 4), r = 2 + Math.floor(R() * 4); c.ell(x, y, r, 1, '#7a7a90'); c.r(x - r + 1, y - 1, r * 2 - 2, 1, '#b8b8c8'); }
    // 가운데 기지
    const by = H - 13;
    c.r(cx - 46, by, 92, 3, '#8a8aa0'); c.r(cx - 46, by, 92, 1, '#d8d8e8');
    c.shape(cx - 22, cx + 22, by - 22, by, (xx, yy) => ((xx - cx) / 22) ** 2 + ((yy - by) / 22) ** 2 <= 1, '#a8d8f0');
    c.shape(cx - 22, cx + 22, by - 22, by, (xx, yy) => { const d = ((xx - cx) / 22) ** 2 + ((yy - by) / 22) ** 2; return d <= 1 && d > 0.86; }, '#e8eef8');
    for (let k = -2; k <= 2; k++) c.r(cx + k * 8, by - 20 + Math.abs(k) * 3, 1, 20 - Math.abs(k) * 3, '#c8d8e8');
    [[-12, 6], [-4, 9], [5, 7], [13, 5]].forEach(([dx, h], i) => { c.r(cx + dx, by - h, 1, h, '#3a7a3a'); c.blob(cx + dx, by - h - 2, 3, 2, i, i % 2 ? '#5ac870' : '#ff9cc4', 0.3); });
    c.r(cx - 14, by - 32, 1, 1, '#ffffff'); c.glow(cx, by - 10, 24, '#a8e8ff', 0.3, 7);
    [[-1, 36], [1, 34]].forEach(([d, dist]) => { const sx = cx + d * dist; c.r(Math.min(cx + d * 21, sx) , by - 5, Math.abs(sx - cx) - 21, 4, '#d8d8e8'); c.r(Math.min(cx + d * 21, sx), by - 5, Math.abs(sx - cx) - 21, 1, '#ffffff'); c.ell(sx, by - 6, 9, 7, '#e8e8f4'); c.r(sx - 9, by - 6, 18, 6, '#e8e8f4'); c.r(sx - 3, by - 8, 2, 2, '#ffd77a', 'win'); c.r(sx + 2, by - 8, 2, 2, '#5ff0ff'); });
    c.r(cx + 24, by - 40, 4, 40, '#d8d8e8'); c.r(cx + 24, by - 40, 1, 40, '#ffffff'); c.r(cx + 21, by - 44, 10, 4, '#8a8aa0'); c.r(cx + 22, by - 43, 8, 2, '#5ff0ff'); c.r(cx + 25, by - 50, 1, 6, '#c8c8d8'); c.r(cx + 25, by - 51, 1, 1, '#ff3a3a', 'blinkr');
    for (let x = cx - 44; x < cx + 46; x += 6) c.r(x, by + 1, 1, 1, x % 12 ? '#5ff0ff' : '#ffd23f', 'tw' + (x % 3));
    const items = [
      [22, (c, x, y, R, k) => { c.r(x - 10, y - 3, 20, 3, '#6a6a80'); c.r(x - 9, y - 30, 2, 27, '#8a8aa0'); for (let yy = y - 28; yy < y - 3; yy += 4) c.r(x - 9, yy, 5, 1, '#8a8aa0'); c.add('<g class="bob2">'); c.r(x - 2, y - 26, 6, 20, '#f4f4fa'); c.r(x - 2, y - 26, 2, 20, '#ffffff'); c.r(x + 3, y - 26, 1, 20, '#c8c8d8'); c.shape(x - 2, x + 3, y - 34, y - 26, (xx, yy) => Math.abs(xx - x - 0.5) <= (yy - (y - 34)) * 0.4, '#e5484d'); c.r(x, y - 20, 2, 2, '#5ff0ff'); c.r(x - 4, y - 10, 2, 5, '#e5484d'); c.r(x + 4, y - 10, 2, 5, '#e5484d'); c.add('</g>'); for (let i = 0; i < 4; i++) c.add('<circle class="steam s' + i + '" cx="' + (x - 4 + i * 3) + '" cy="' + (y - 3) + '" r="2.5" fill="#e8e8f4" opacity="0"/>'); }],
      [20, (c, x, y, R, k) => { c.r(x - 1, y - 12, 3, 12, '#8a8aa0'); c.r(x - 4, y - 3, 9, 3, '#6a6a80'); c.add('<g><animateTransform attributeName="transform" type="rotate" values="-25 ' + x + ' ' + (y - 14) + ';25 ' + x + ' ' + (y - 14) + ';-25 ' + x + ' ' + (y - 14) + '" dur="8s" repeatCount="indefinite"/>'); c.shape(x - 10, x + 10, y - 22, y - 12, (xx, yy) => { const d = ((xx - x) / 10) ** 2 + ((yy - (y - 22)) / 10) ** 2; return d <= 1 && d > 0.55 && yy > y - 22 + 4; }, '#e8e8f4'); c.r(x, y - 20, 1, 6, '#c8c8d8'); c.r(x, y - 21, 1, 1, '#ff3a3a', 'blinkr'); c.add('</g>'); }],
      [18, (c, x, y, R, k) => { c.add('<g><animateTransform attributeName="transform" type="translate" values="-8 0;8 0;-8 0" dur="24s" repeatCount="indefinite"/>'); c.r(x - 6, y - 6, 12, 4, '#e8e8f4'); c.r(x - 6, y - 6, 12, 1, '#ffffff'); c.r(x - 4, y - 9, 5, 3, '#5ff0ff'); c.r(x + 4, y - 11, 1, 5, '#8a8aa0'); c.r(x + 3, y - 12, 3, 1, '#c8c8d8'); [-5, -1, 3].forEach((d) => { c.ell(x + d + 1, y - 1, 2, 2, '#4a4a5a'); c.r(x + d + 1, y - 2, 1, 1, '#8a8aa0'); }); c.add('</g>'); }],
      [34, (c, x, y, R, k) => { for (let i = 0; i < 3; i++) { const sx = x - 14 + i * 11; c.r(sx + 4, y - 6, 1, 6, '#8a8aa0'); poly(c, [[sx, y - 7], [sx + 10, y - 11], [sx + 10, y - 7], [sx, y - 3]], '#2a3a8a'); for (let g = 2; g < 10; g += 3) c.r(sx + g, y - 9 + Math.round(g * -0.2), 1, 3, '#5a7ad8'); } c.r(x - 15, y - 1, 30, 1, '#6a6a80'); }],
      [26, (c, x, y, R, k) => { c.shape(x - 12, x + 12, y - 13, y, (xx, yy) => ((xx - x) / 12) ** 2 + ((yy - y) / 13) ** 2 <= 1, '#c8f0d0'); for (let i = 0; i < 6; i++) { const dx = -8 + i * 3; c.r(x + dx, y - 3 - (i % 3) * 2, 1, 3 + (i % 3) * 2, '#3a8a3a'); c.blob(x + dx, y - 5 - (i % 3) * 2, 1.6, 1.2, i, i % 2 ? '#ffd23f' : '#5ac870', 0.3); } c.shape(x - 12, x + 12, y - 13, y, (xx, yy) => { const d = ((xx - x) / 12) ** 2 + ((yy - y) / 13) ** 2; return d <= 1 && d > 0.84; }, '#f0f8ff'); c.r(x - 6, y - 10, 1, 3, '#ffffff'); c.glow(x, y - 6, 12, '#a8ffc0', 0.3, 4); }],
      [22, (c, x, y, R, k) => { c.ell(x, y, 10, 2, '#7a7a90'); poly(c, [[x - 6, y - 2], [x + 2, y - 9], [x + 8, y - 4], [x, y + 1]], '#d8d8e8'); c.r(x - 1, y - 6, 3, 3, '#ffd23f'); poly(c, [[x - 12, y - 7], [x - 6, y - 4], [x - 7, y - 2], [x - 13, y - 5]], '#3a5ab8'); poly(c, [[x + 8, y - 10], [x + 14, y - 13], [x + 14, y - 11], [x + 8, y - 8]], '#3a5ab8'); c.r(x + 2, y - 13, 1, 4, '#c8c8d8'); c.r(x + 2, y - 14, 1, 1, '#ff3a3a', 'blinkr'); }],
      [16, (c, x, y, R, k) => { const cols = k % 2 ? ['#ff6fd0', '#c83aa8'] : ['#7ef0ff', '#3aa8d8']; [[-4, 9, 2], [0, 14, 3], [4, 8, 2]].forEach(([dx, h, w]) => { poly(c, [[x + dx - w, y + 1], [x + dx - w, y - h + w], [x + dx, y - h], [x + dx + w, y - h + w], [x + dx + w, y + 1]], cols[1]); poly(c, [[x + dx - w, y + 1], [x + dx - w, y - h + w], [x + dx, y - h], [x + dx, y + 1]], cols[0]); }); c.glow(x, y - 6, 10, cols[0], 0.5, 4); }],
      [14, (c, x, y, R, k) => { c.r(x + 3, y - 16, 1, 16, '#c8c8d8'); c.add('<g class="flag2">'); c.r(x + 4, y - 16, 7, 4, '#ff6fae'); c.r(x + 6, y - 15, 2, 2, '#ffffff'); c.add('</g>'); c.add('<g class="bob2">'); c.r(x - 4, y - 8, 5, 6, '#f4f4fa'); c.ell(x - 2, y - 11, 3, 3, '#f4f4fa'); c.r(x - 3, y - 12, 3, 2, '#ffd23f'); c.r(x - 4, y - 2, 2, 2, '#c8c8d8'); c.r(x - 1, y - 2, 2, 2, '#c8c8d8'); c.r(x + 1, y - 7, 2, 1, '#f4f4fa'); c.add('</g>'); }]
    ];
    const fill = (c, x, y, R) => { const r = 2 + Math.floor(R() * 4); c.blob(x, y - r * 0.4, r, r * 0.6, x, '#8a8aa0', 0.3); c.r(x - r + 1, y - r * 0.8, r, 1, '#d8d8e8'); };
    place(c, cx, 50, items, fill, gy, { found: '#9a9ab0', gap: 10, gapR: 24 });
    // 별똥별 / 지나가는 우주선
    c.add('<g><animateTransform attributeName="transform" type="translate" from="' + (W + 20) + ' 0" to="-30 0" dur="50s" repeatCount="indefinite"/>'); c.r(0, 10, 8, 2, '#e8e8f4'); c.r(2, 9, 3, 1, '#5ff0ff'); c.r(8, 10, 4, 1, '#ff9a3a', 'flick'); c.add('</g>');
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 바닷속: 빛 커튼, 가라앉은 신전, 난파선, 산호숲, 거북과 고래
  // ======================================================================
  function ocean(Wpx) {
    const H = 100, Hpx = 190, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 81), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(51), n2 = noise(52);
    c.grad('ocsky', [[0, '#5ad8e8', 0], [0.3, '#2aa8c8', 0.35], [0.7, '#1a6aa8', 0.55], [1, '#0e3a78', 0.7]]);
    c.add('<g class="atmo" filter="url(#gb2)" shape-rendering="auto">'); for (let i = 0; i < 9; i++) { const x = Math.floor(W * (i / 9 + R() * 0.08)); c.add('<polygon class="ray" points="' + x + ',0 ' + (x + 6) + ',0 ' + (x + 26) + ',' + H + ' ' + (x + 14) + ',' + H + '" fill="#e0fcff" opacity=".14"/>'); } c.add('</g>');
    // 먼 고래
    c.add('<g class="atmo" opacity=".35"><animateTransform attributeName="transform" type="translate" from="' + (W + 40) + ' 0" to="-60 0" dur="120s" repeatCount="indefinite"/><path d="M0 26 Q10 20 26 22 Q34 24 36 26 Q26 30 10 30 Q4 29 0 26Z M36 26 L44 21 L42 26 L44 31Z" fill="#0e3a68"/></g>');
    land(c, (x) => 66 + n1(x) * 12, ['#2a7a98', '#1e5f80'], null, null, 'atmo far');
    const gy = land(c, (x) => H - 10 + n2(x) * 4, ['#f0dca8', '#d8c08a', '#c8ac78']);
    // 가운데: 가라앉은 신전
    const by = H - 11, st = ['#b8d0d8', '#d8eef2', '#8aa8b8'];
    for (let k = 0; k < 4; k++) c.r(cx - 34 + k * 3, by - k * 2, 68 - k * 6, 2, k % 2 ? st[2] : st[0]);
    c.r(cx - 24, by - 34, 48, 4, st[0]); c.r(cx - 24, by - 34, 48, 1, st[1]); poly(c, [[cx - 27, by - 34], [cx, by - 46], [cx + 27, by - 34]], st[0]); poly(c, [[cx - 21, by - 35], [cx, by - 43], [cx + 21, by - 35]], st[2]);
    for (let x = cx - 21; x <= cx + 19; x += 8) { if (x === cx + 3) { c.r(x, by - 18, 3, 12, st[0]); c.r(x - 1, by - 19, 5, 1, st[2]); continue; } c.r(x, by - 30, 3, 24, st[0]); c.r(x, by - 30, 1, 24, st[1]); c.r(x - 1, by - 30, 5, 1, st[2]); c.r(x - 1, by - 7, 5, 1, st[2]); }
    c.ell(cx, by - 12, 4, 4, '#ffe8f4'); c.r(cx - 1, by - 14, 1, 1, '#ffffff'); c.glow(cx, by - 12, 14, '#ffd6f0', 0.7, 4);
    for (let i = 0; i < 22; i++) { const x = cx - 26 + Math.floor(R() * 52), y = by - 36 + Math.floor(R() * 30); c.r(x, y, 1, 2 + (i % 3), i % 4 ? '#3f9a6a' : '#ff8fa8'); }
    const coral = (x, y, h, col, R) => { const br = (bx, by2, len, a, d) => { for (let i = 0; i < len; i++) { bx += Math.cos(a); by2 -= Math.abs(Math.sin(a)) + 0.3; c.r(Math.round(bx), Math.round(by2), 1, 1, col); } if (d < 3) { br(bx, by2, len * 0.7, a - 0.5, d + 1); br(bx, by2, len * 0.7, a + 0.5, d + 1); } else c.r(Math.round(bx), Math.round(by2) - 1, 1, 1, '#ffffff'); }; br(x, y, h, -Math.PI / 2 + (R() - 0.5) * 0.3, 0); };
    coral(cx - 36, by + 1, 6, '#ff6f8a', R); coral(cx + 34, by + 1, 7, '#ffb03a', R);
    const items = [
      [30, (c, x, y, R, k) => { const cols = k % 2 ? ['#c96ad8', '#5ad8b8', '#ffd23f'] : ['#ff6f8a', '#ffb03a', '#c96ad8']; coral(x - 8, y, 5 + Math.floor(R() * 3), cols[0], R); coral(x + 4, y, 6 + Math.floor(R() * 3), cols[1], R); c.blob(x + 10, y - 3, 5, 3, x, cols[2], 0.35); for (let i = 0; i < 8; i++) c.r(x + 6 + Math.floor(R() * 9), y - 6 + Math.floor(R() * 5), 1, 1, '#ffffff'); c.blob(x - 1, y - 1, 6, 2, x + 1, '#5a7a6a', 0.3); }],
      [24, (c, x, y, R, k) => { c.add('<g class="sway" style="transform-origin:' + x + 'px ' + y + 'px">'); for (let i = 0; i < 7; i++) { const kx = x - 9 + i * 3, h = 18 + Math.floor(R() * 22); for (let j = 0; j < h; j++) c.r(kx + Math.round(Math.sin(j / 4 + i) * 1.5), y - j, 1, 1, j % 5 === 2 ? '#7ac85a' : '#3f8a4a'); } c.add('</g>'); }],
      [48, (c, x, y, R, k, s) => { poly(c, [[x - 22, y - 10], [x + 20, y - 16], [x + 24, y - 8], [x + 14, y + 1], [x - 18, y + 1]].map(([a, b]) => [x + (a - x) * s, b]), '#6a4a3a'); for (let i = 0; i < 4; i++) poly(c, [[x - 18 + i * 10, y - 10 - i * 1.4], [x - 17 + i * 10, y - 11 - i * 1.4], [x - 13 + i * 10, y], [x - 14 + i * 10, y]].map(([a, b]) => [x + (a - x) * s, b]), '#4a3226'); c.r(x + s * 2, y - 36, 2, 24, '#5a3a2a'); poly(c, [[x + s * 3, y - 34], [x + s * 14, y - 26], [x + s * 3, y - 20]], '#d8cfb8'); c.r(x + s * 2 - 4, y - 30, 10, 1, '#5a3a2a'); c.r(x - s * 12, y - 12, 3, 3, '#2a1a14'); c.r(x - s * 4, y - 13, 3, 3, '#2a1a14'); for (let i = 0; i < 10; i++) c.r(x - 18 + Math.floor(R() * 36), y - 14 + Math.floor(R() * 12), 1, 1, '#3f8a5a'); c.add('<g class="bub">'); for (let i = 0; i < 4; i++) c.add('<circle cx="' + (x - s * 4) + '" cy="' + (y - 14) + '" r="' + (0.6 + i * 0.2) + '" fill="none" stroke="#e0fcff" stroke-width=".4"><animate attributeName="cy" from="' + (y - 14) + '" to="' + (y - 70) + '" dur="5s" begin="' + i * 1.2 + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" dur="5s" begin="' + i * 1.2 + 's" repeatCount="indefinite"/></circle>'); c.add('</g>'); }],
      [18, (c, x, y, R, k) => { c.shape(x - 8, x + 8, y - 8, y, (xx, yy) => ((xx - x) / 8) ** 2 + ((yy - y) / 3) ** 2 <= 1, '#b88ad8'); c.add('<g class="clam" style="transform-origin:' + x + 'px ' + (y - 2) + 'px">'); c.shape(x - 8, x + 8, y - 10, y - 2, (xx, yy) => ((xx - x) / 8) ** 2 + ((yy - (y - 2)) / 7) ** 2 <= 1 && yy <= y - 2, '#d0a8f0'); for (let xx = x - 6; xx <= x + 6; xx += 3) c.r(xx, y - 7, 1, 5, '#a878d0'); c.add('</g>'); c.ell(x, y - 2, 2, 2, '#ffffff'); c.glow(x, y - 2, 7, '#ffe8f4', 0.9, 4); }],
      [32, (c, x, y, R, k) => { c.shape(x - 15, x + 15, y - 22, y, (xx, yy) => { const d = Math.hypot((xx - x) / 15, (yy - y) / 22); return d <= 1 && (Math.hypot((xx - x) / 8, (yy - y) / 13) > 1); }, '#7a8aa0'); c.shape(x - 15, x + 15, y - 22, y, (xx, yy) => { const d = Math.hypot((xx - x) / 15, (yy - y) / 22); return d <= 1 && d > 0.9; }, '#9aaabe'); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i * 0.1), ax = x + Math.round(Math.cos(a) * 13), ay = y - Math.round(Math.sin(a) * 19); c.r(ax, ay - 2, 1, 2, i % 2 ? '#ff6fae' : '#ffd23f'); c.r(ax - 1, ay - 3, 3, 1, i % 2 ? '#ff9cc4' : '#fff09a'); } c.add('<g class="fishy">'); for (let i = 0; i < 4; i++) { c.r(x - 3 + i * 2, y - 8 - (i % 2) * 2, 2, 1, '#ffb03a'); } c.add('</g>'); }],
      [14, (c, x, y, R, k) => { c.r(x - 6, y - 6, 12, 6, '#8a5a2a'); c.r(x - 6, y - 6, 12, 1, '#b8863a'); c.r(x - 7, y - 9, 14, 3, '#a06a2a'); c.r(x - 1, y - 6, 2, 3, '#ffd23f'); for (let i = 0; i < 5; i++) c.r(x - 5 + i * 2, y - 10 - (i % 2), 1, 1, i % 2 ? '#ffd23f' : '#ffffff', 'tw' + (i % 3)); c.glow(x, y - 9, 9, '#ffd23f', 0.7, 4); }],
      [12, (c, x, y, R, k) => { c.r(x, y - 16, 2, 14, '#6a7a8a'); c.r(x - 3, y - 15, 8, 1, '#6a7a8a'); c.shape(x - 6, x + 7, y - 6, y, (xx, yy) => { const d = Math.hypot(xx - x - 0.5, yy - (y - 6)); return d <= 6 && d >= 5 && yy >= y - 6; }, '#6a7a8a'); c.ell(x + 1, y - 18, 2, 2, '#6a7a8a'); for (let i = 0; i < 6; i++) c.r(x + 3 + i, y - 18 + i * 2, 1, 1, '#8a9aaa'); }]
    ];
    const fill = (c, x, y, R) => { const t = Math.floor(R() * 3); if (t === 0) { for (let i = 0; i < 3; i++) { const h = 4 + Math.floor(R() * 8); for (let j = 0; j < h; j++) c.r(x - 2 + i * 2 + Math.round(Math.sin(j / 3 + i)), y - j, 1, 1, '#3f8a4a'); } } else if (t === 1) { c.r(x - 1, y - 1, 3, 1, '#ff8a5a'); c.r(x, y - 2, 1, 3, '#ff8a5a'); } else c.blob(x, y - 1, 3, 1.5, x, '#9aa0a8', 0.3); };
    place(c, cx, 40, items, fill, gy, { found: '#d8c08a', gap: 10, gapR: 22 });
    // 거북이, 해파리, 물고기 떼
    c.add('<g><animateTransform attributeName="transform" type="translate" from="-30 0" to="' + (W + 30) + ' 0" dur="70s" repeatCount="indefinite"/><g class="bob2">'); c.ell(0, 30, 6, 3, '#5a8a4a'); c.ell(0, 29, 4, 2, '#7aa85a'); c.r(6, 29, 3, 2, '#8ab86a'); c.r(-3, 32, 3, 2, '#8ab86a'); c.r(2, 26, 3, 2, '#8ab86a'); c.add('</g></g>');
    for (let i = 0; i < 3; i++) { const x = Math.floor(W * (0.15 + i * 0.33 + R() * 0.1)); c.add('<g opacity=".85"><animateTransform attributeName="transform" type="translate" values="0 0;0 -14;0 0" dur="' + (6 + i * 2) + 's" repeatCount="indefinite"/>'); c.ell(x, 20 + i * 8, 4, 3, '#ffb8e8'); c.r(x - 4, 21 + i * 8, 8, 1, '#ff8fd8'); for (let t = -3; t <= 3; t += 2) for (let j = 0; j < 5; j++) c.r(x + t + (j % 2), 22 + i * 8 + j, 1, 1, '#ffd6f0'); c.glow(x, 20 + i * 8, 6, '#ff8fd8', 0.5, 2); c.add('</g>'); }
    c.add('<g><animateTransform attributeName="transform" type="translate" from="' + (W + 20) + ' 0" to="-40 0" dur="30s" repeatCount="indefinite"/>'); for (let i = 0; i < 12; i++) { const fx = (i % 4) * 5 + (i > 3 ? 2 : 0), fy = 44 + Math.floor(i / 4) * 3; c.r(fx, fy, 2, 1, '#e0f0ff'); c.r(fx + 2, fy, 1, 1, '#a8c8e8'); } c.add('</g>');
    c.add('<g filter="url(#gb2)" shape-rendering="auto">'); for (let i = 0; i < W / 10; i++) c.add('<circle class="orb o' + (i % 4) + '" cx="' + Math.floor(R() * W) + '" cy="' + (H - 12 - Math.floor(R() * 50)) + '" r=".8" fill="#e0fcff"/>'); c.add('</g>');
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 캔디랜드: 솜사탕 하늘, 케이크 성, 아이스크림 산, 도넛 관람차
  // ======================================================================
  function candy(Wpx) {
    const H = 100, Hpx = 190, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 91), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(61), n2 = noise(62);
    c.grad('cdsky', [[0, '#a8c8ff', 0], [0.5, '#ffc8e8', 0.4], [1, '#fff0c8', 0.6]]);
    for (let i = 0; i < 6; i++) { const x = Math.floor(W * (0.05 + i * 0.17 + R() * 0.05)), y = 14 + Math.floor(R() * 18); if (Math.abs(x - cx) < 40) continue; cloudBank(c, y, ['#ffb8dc', '#ffd6ec', '#ffffff'], x, 4, 7, x - 14, x + 14, true); c.r(x, y + 2, 1, 6, '#ffffff'); }
    land(c, (x) => 62 + n1(x) * 12, ['#c8f0d8', '#a8e0c0'], null, null, 'atmo far');
    for (let i = 0; i < W / 30; i++) { const x = Math.floor(R() * W), y = Math.round(62 + n1(x) * 12); c.ell(x, y + 2, 7, 6, ['#ffb8dc', '#c8b8ff', '#fff0a8'][i % 3], 'atmo'); }
    const gy = land(c, (x) => H - 10 + n2(x) * 4, ['#ffd6ec', '#8a5a3a', '#ff6fae']);
    for (let x = 0; x < W; x += 3) c.r(x, gy(x) + 1, 2, 1 + ((x * 7) % 3), '#ffd6ec');
    for (let i = 0; i < W / 2; i++) { const x = Math.floor(R() * W); c.r(x, gy(x) + 4 + Math.floor(R() * 5), 1, 1, ['#ff6fae', '#ffe14b', '#7ad0ff', '#b8f07a', '#ffffff'][i % 5]); }
    // 가운데: 케이크 성
    const by = H - 11;
    [[34, 12, '#ffd6ec', '#ff8fc8'], [26, 11, '#fff0d8', '#ffb3d6'], [18, 10, '#d6c8ff', '#b89cf0']].reduce((yy, [w, h, body, icing], i) => { c.r(cx - w, yy - h, w * 2, h, body); c.r(cx - w, yy - h, w * 2, 3, icing); for (let x = cx - w; x < cx + w; x += 3) c.r(x, yy - h + 3, 2, 1 + ((x * 5 + i) % 4), icing); c.r(cx - w, yy - 2, w * 2, 2, '#c87a5a'); for (let x = cx - w + 2; x < cx + w - 2; x += 5) c.r(x, yy - h + 6, 1, 1, ['#ff6fae', '#ffe14b', '#7ad0ff'][(x + i) % 3]); return yy - h; }, by);
    c.ell(cx, by - 35, 4, 4, '#e5484d'); c.r(cx - 1, by - 37, 1, 1, '#ffffff'); c.r(cx, by - 42, 1, 3, '#5a8a3a');
    [[-30, 18], [30, 16], [-20, 26], [20, 28]].forEach(([dx, h]) => { const x = cx + dx; c.r(x - 1, by - h - 12, 3, h - 8, '#fff4e0'); for (let yy = by - h - 12; yy < by - 20; yy += 3) c.r(x - 1, yy, 3, 1, '#ff6fae'); c.r(x, by - h - 15, 1, 3, '#ffd23f', 'flick'); c.glow(x, by - h - 15, 4, '#ffd23f', 0.8, 2); });
    c.r(cx - 6, by - 10, 12, 10, '#8a5a3a'); c.ell(cx, by - 10, 6, 4, '#8a5a3a'); c.r(cx - 4, by - 9, 8, 9, '#6a3a24'); c.r(cx, by - 9, 1, 9, '#ffd6ec');
    const items = [
      [30, (c, x, y, R, k) => { c.r(x - 12, y - 14, 24, 14, '#c8864a'); for (let xx = x - 12; xx < x + 12; xx += 4) c.r(xx, y - 14, 2, 2, '#ffffff'); for (let k2 = 0; k2 < 8; k2++) c.r(x - 14 + k2, y - 15 - k2, 28 - k2 * 2, 1, k2 % 2 ? '#fff4f0' : '#ff8fc8'); c.r(x - 3, y - 8, 6, 8, '#8a4a2a'); c.r(x - 9, y - 11, 4, 4, '#7ad0ff'); c.r(x + 5, y - 11, 4, 4, '#7ad0ff'); c.r(x - 9, y - 9, 4, 1, '#ffffff'); for (let i = 0; i < 6; i++) c.r(x - 12 + i * 5, y - 2, 2, 2, ['#ff6fae', '#ffe14b', '#7ad0ff'][i % 3]); }],
      [24, (c, x, y, R, k) => { [[-8, 16, 5, '#ff6fae'], [1, 22, 6, '#7ad0ff'], [9, 13, 4, '#b8f07a']].forEach(([dx, h, r, col]) => { c.r(x + dx, y - h, 1, h, '#ffffff'); c.ell(x + dx, y - h - r + 1, r, r, col); c.shape(x + dx - r, x + dx + r, y - h - r * 2, y - h + 1, (xx, yy) => { const a = Math.atan2(yy - (y - h - r + 1), xx - (x + dx)), d = Math.hypot(xx - x - dx, yy - (y - h - r + 1)); return d <= r && Math.abs(((a + d * 0.6) % 1.6 + 1.6) % 1.6) < 0.5; }, '#ffffff'); }); }],
      [22, (c, x, y, R, k) => { c.shape(x - 10, x + 10, y - 22, y, (xx, yy) => { const d = Math.hypot(xx - x, (yy - (y - 12)) * 1); return d <= 10 && d >= 7 && (yy <= y - 12 || Math.abs(xx - x) >= 7); }, '#ffffff'); c.shape(x - 10, x + 10, y - 22, y, (xx, yy) => { const d = Math.hypot(xx - x, yy - (y - 12)); return d <= 10 && d >= 7 && (yy <= y - 12 || Math.abs(xx - x) >= 7) && ((xx + yy) % 4 < 2); }, '#e5484d'); }],
      [36, (c, x, y, R, k) => { c.shape(x - 18, x + 18, y - 30, y, (xx, yy) => yy >= y - 30 + Math.abs(xx - x) * 1.5, '#ffe6c8'); c.shape(x - 18, x + 18, y - 30, y, (xx, yy) => yy >= y - 30 + Math.abs(xx - x) * 1.5 && yy < y - 22 + Math.sin(xx) * 2, k % 2 ? '#c8a6ff' : '#ff9cc4'); c.ell(x, y - 31, 3, 3, '#e5484d'); for (let i = 0; i < 8; i++) c.r(x - 6 + Math.floor(R() * 12), y - 26 + Math.floor(R() * 6), 1, 1, ['#ffe14b', '#7ad0ff', '#b8f07a'][i % 3]); c.r(x - 6, y - 8, 4, 8, '#8a5a3a'); }],
      [18, (c, x, y, R, k) => { let yy = y; ['#ff9cc4', '#c8f0a8', '#fff09a', '#c8b8ff', '#ffb870'].forEach((col, i) => { const w = 7 - i; c.r(x - w, yy - 3, w * 2, 3, col); c.r(x - w + 1, yy - 1, w * 2 - 2, 1, '#fff6e8'); yy -= 3; }); c.r(x, yy - 2, 1, 2, '#ffd23f'); }],
      [34, (c, x, y, R, k) => { c.r(x - 1, y - 18, 3, 18, '#c8a6ff'); c.r(x - 8, y - 2, 17, 2, '#c8a6ff'); c.add('<g><animateTransform attributeName="transform" type="rotate" from="0 ' + x + ' ' + (y - 18) + '" to="360 ' + x + ' ' + (y - 18) + '" dur="30s" repeatCount="indefinite"/>'); c.shape(x - 15, x + 15, y - 33, y - 3, (xx, yy) => { const d = Math.hypot(xx - x, yy - (y - 18)); return d <= 15 && d >= 9; }, '#e8b06a'); c.shape(x - 15, x + 15, y - 33, y - 3, (xx, yy) => { const d = Math.hypot(xx - x, yy - (y - 18)); return d <= 14 && d >= 10 && yy < y - 16 + Math.sin(xx) * 2; }, '#ff8fc8'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.r(x + Math.round(Math.cos(a) * 12), y - 18 + Math.round(Math.sin(a) * 12), 1, 1, ['#ffe14b', '#7ad0ff', '#ffffff'][i % 3]); } c.add('</g>'); }],
      [18, (c, x, y, R, k) => { c.r(x - 7, y - 4, 14, 4, '#8a5a3a'); c.r(x - 2, y - 14, 4, 10, '#a06a3a'); c.r(x - 6, y - 15, 12, 2, '#8a5a3a'); c.add('<g class="fall">'); for (let yy = y - 13; yy < y - 4; yy += 2) { c.r(x - 6, yy, 1, 1, '#6a3a24'); c.r(x + 5, yy, 1, 1, '#6a3a24'); } c.add('</g>'); c.r(x - 1, y - 18, 2, 3, '#ffd6ec'); }]
    ];
    const fill = (c, x, y, R) => { const t = Math.floor(R() * 3), col = ['#ff6fae', '#7ad0ff', '#b8f07a', '#ffe14b', '#c8a6ff'][Math.floor(R() * 5)]; if (t === 0) { c.ell(x, y - 2, 3, 3, col); c.r(x - 1, y - 4, 1, 1, '#ffffff'); } else if (t === 1) { c.r(x, y - 7, 1, 7, '#ffffff'); c.ell(x, y - 8, 2, 2, col); } else { c.ell(x, y - 1, 4, 2, col); c.r(x - 2, y - 2, 2, 1, '#ffffff'); } };
    place(c, cx, 42, items, fill, gy, { found: '#8a5a3a', foundTop: '#ffd6ec', gap: 10, gapR: 22 });
    return c.done(Hpx, 'hero');
  }

  // ======================================================================
  // 다른 파일의 장면 옆자리 채우기 (황금 왕국 · 동화 왕국)
  // ======================================================================
  const isle = (c, x, y, w, seed, fall, H) => {
    const r2 = rng(seed);
    for (let k = 0; k < w * 0.8; k++) { const ww = Math.round(w * Math.pow(1 - k / (w * 0.8), 0.75) + (r2() - 0.5) * 1.5); if (ww > 0) c.r(x - ww, y + k, ww * 2, 1, k < 2 ? '#d8b25a' : k % 3 ? '#b8903f' : '#a07a32'); }
    c.r(x - w, y - 1, w * 2, 2, '#9edb7f'); c.r(x - w, y - 1, w * 2, 1, '#bfee9f');
    for (let i = 0; i < w * 0.6; i++) { const vx = x - w + 2 + Math.floor(r2() * (w * 2 - 4)), vl = 2 + Math.floor(r2() * w * 0.5); c.r(vx, y + 2, 1, vl, '#6f9a4a'); }
    if (fall) { const fx = x + Math.round(w * 0.5) - 1; c.add('<g class="fall">'); for (let yy = y + 1; yy < H - 10; yy += 2) c.r(fx, yy, 2, 1, yy % 4 ? '#fff6d8' : '#ffffff'); c.add('</g>'); }
  };
  const SIDES = {
    kingdom(c, cx) {
      const R = c.R, H = c.H;
      const items = [
        [30, (c, x, y, R, k) => { const iy = 22 + Math.floor(R() * 18); isle(c, x, iy, 13, x, k % 2 === 0, H); c.r(x - 8, iy - 9, 16, 8, '#f6e6b8'); c.r(x - 8, iy - 9, 1, 8, '#fff8e0'); c.ell(x, iy - 9, 7, 6, '#ffd23f'); c.ell(x - 2, iy - 11, 3, 2, '#ffe88a'); c.r(x - 1, iy - 15, 3, 6, '#8a6a2a'); poly(c, [[x + 1, iy - 12], [x + 9, iy - 20], [x + 10, iy - 18], [x + 3, iy - 11]], '#c99b2a'); c.r(x - 5, iy - 5, 2, 3, '#fff2a8', 'win'); c.r(x + 3, iy - 5, 2, 3, '#fff2a8', 'win'); }],
        [26, (c, x, y, R, k) => { const iy = 26 + Math.floor(R() * 16); isle(c, x, iy, 11, x + 1, false, H); c.shape(x - 4, x + 4, iy - 18, iy, (xx, yy) => Math.abs(xx - x) <= 2 + (yy - (iy - 18)) * 0.12, '#f4e2b0'); c.r(x - 1, iy - 8, 2, 3, '#8a5a1a'); c.r(x - 1, iy - 14, 2, 2, '#fff2a8', 'win'); poly(c, [[x - 4, iy - 18], [x, iy - 23], [x + 4, iy - 18]], '#e5484d'); c.add('<g class="mill" style="transform-origin:' + x + 'px ' + (iy - 16) + 'px">'); for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2; for (let r = 1; r < 10; r++) c.r(x + Math.round(Math.cos(ang) * r), iy - 16 + Math.round(Math.sin(ang) * r), 2, 1, '#fff8e8'); } c.add('</g>'); }],
        [24, (c, x, y, R, k) => { const iy = 30 + Math.floor(R() * 12); isle(c, x, iy, 11, x + 2, true, H); c.r(x - 4, iy - 26, 8, 26, '#f4d36b'); c.r(x - 4, iy - 26, 1, 26, '#fff0b0'); c.r(x + 3, iy - 26, 1, 26, '#c99b2a'); for (let yy = iy - 23; yy < iy - 3; yy += 5) { c.r(x - 2, yy, 1, 3, '#fff2a8', 'win'); c.r(x + 1, yy, 1, 3, '#fff2a8', 'win'); } c.ell(x, iy - 27, 5, 4, '#ffd23f'); c.r(x, iy - 33, 1, 3, '#fff6cf'); c.r(x + 4, iy - 18, 9, 1, '#d9a91c'); c.r(x + 12, iy - 22, 1, 5, '#d9a91c'); }],
        [32, (c, x, y, R, k) => { const iy = 24 + Math.floor(R() * 16); isle(c, x, iy, 14, x + 3, false, H); c.r(x - 9, iy - 4, 18, 2, '#e8d6a0'); c.shape(x - 9, x + 9, iy - 16, iy - 4, (xx, yy) => Math.hypot(xx - x, yy - (iy - 4)) <= 9 && Math.hypot(xx - x, yy - (iy - 4)) >= 7, '#fff2c8'); c.ell(x, iy - 6, 3, 2, '#8fd8ff'); c.add('<g class="fount">'); c.r(x, iy - 11, 1, 5, '#e0fbff'); c.r(x - 2, iy - 12, 5, 1, '#e0fbff'); c.add('</g>'); for (let i = 0; i < 6; i++) { const fx = x - 12 + i * 5; c.r(fx, iy - 3, 1, 2, '#5f8a3e'); c.r(fx, iy - 4, 1, 1, ['#ff6fae', '#ffd23f', '#ffffff'][i % 3]); } }],
        [22, (c, x, y, R, k) => { const iy = 20 + Math.floor(R() * 20); isle(c, x, iy, 10, x + 4, k % 2 === 1, H); c.r(x - 4, iy - 14, 8, 14, '#f0c84a'); c.r(x - 5, iy - 16, 10, 2, '#e0b040'); c.r(x - 2, iy - 13, 4, 5, '#2a1a0a'); c.add('<g class="sway" style="transform-origin:' + x + 'px ' + (iy - 13) + 'px">'); c.ell(x, iy - 10, 2, 2, '#ffd23f'); c.add('</g>'); poly(c, [[x - 5, iy - 16], [x, iy - 22], [x + 5, iy - 16]], '#fff6e0'); c.r(x, iy - 25, 1, 3, '#b8860b'); }],
        [40, (c, x, y, R, k) => { c.add('<g class="float1">'); const ay = 16 + Math.floor(R() * 14); c.ell(x, ay, 15, 6, '#fff2c8'); for (let xx = x - 12; xx < x + 13; xx += 4) c.r(xx, ay - 5, 1, 10, '#e8c25a'); c.ell(x - 4, ay - 2, 6, 2, '#fffbe8'); c.r(x - 8, ay + 6, 1, 4, '#8a6a2a'); c.r(x + 8, ay + 6, 1, 4, '#8a6a2a'); c.r(x - 10, ay + 10, 20, 4, '#a07a32'); c.r(x - 10, ay + 10, 20, 1, '#d8b25a'); c.r(x - 6, ay + 11, 2, 2, '#fff2a8'); c.r(x, ay + 11, 2, 2, '#fff2a8'); c.r(x + 10, ay + 11, 3, 1, '#e5484d', 'flag'); c.add('</g>'); }],
        [28, (c, x, y, R, k) => { const iy = 28 + Math.floor(R() * 14); isle(c, x, iy, 13, x + 5, true, H); c.shape(x - 9, x + 9, iy - 12, iy, (xx, yy) => ((xx - x) / 9) ** 2 + ((yy - iy) / 12) ** 2 <= 1, '#d8f4f0'); c.shape(x - 9, x + 9, iy - 12, iy, (xx, yy) => { const d = ((xx - x) / 9) ** 2 + ((yy - iy) / 12) ** 2; return d <= 1 && (d > 0.82 || Math.abs(xx - x) % 4 === 0); }, '#e8c25a'); [[-4, 4, '#ff9cc4'], [0, 6, '#9edb7f'], [4, 4, '#ffd23f']].forEach(([dx, h, col]) => c.blob(x + dx, iy - h, 2, 2, dx, col, 0.3)); }],
        [26, (c, x, y, R, k) => { const iy = 26 + Math.floor(R() * 14); isle(c, x, iy, 11, x + 6, false, H); c.r(x - 3, iy - 4, 6, 4, '#f4d36b'); c.r(x - 1, iy - 13, 3, 9, '#ffd23f'); c.ell(x, iy - 15, 2, 2, '#ffd23f'); poly(c, [[x - 1, iy - 11], [x - 9, iy - 16], [x - 7, iy - 9]], '#fff2c8'); poly(c, [[x + 2, iy - 11], [x + 10, iy - 16], [x + 8, iy - 9]], '#fff2c8'); c.glow(x, iy - 12, 8, '#fff2a8', 0.7, 4); }]
      ];
      const fill = (c, x, y, R) => { if (R() < 0.5) cloudBank(c, 30 + Math.floor(R() * 30), ['#f4ead2', '#fbf6ea', '#ffffff'], x, 2, 4, x - 6, x + 6, true); else { const by = 8 + Math.floor(R() * 20); c.r(x, by, 1, 1, '#8a6d2a'); c.r(x + 1, by + 1, 1, 1, '#8a6d2a'); c.r(x + 2, by, 1, 1, '#8a6d2a'); } };
      place(c, cx, 80, items, fill, null, { gap: 16, gapR: 30 });
    },
    fairy(c, cx) {
      const H = c.H, n = noise(71);
      const gy = land(c, (x) => H - 8 + n(x) * 3, ['#b8eabc', '#8fcf98', '#7fbf88'], -2, cx - 66); const gy2 = land(c, (x) => H - 8 + n(x) * 3, ['#b8eabc', '#8fcf98', '#7fbf88'], cx + 66, c.W + 2);
      const G = (x) => (x < cx ? gy(x) : gy2(x));
      const items = [
        [30, (c, x, y, R, k) => { c.r(x - 10, y - 12, 20, 12, '#fff2e0'); c.r(x + 8, y - 12, 2, 12, '#ead8c4'); for (let i = 0; i < 7; i++) c.r(x - 12 + i, y - 13 - i, 24 - i * 2, 1, k % 2 ? '#8fb8f2' : '#ff9a8a'); c.r(x + 5, y - 20, 2, 4, '#c8a08a'); c.r(x - 7, y - 9, 3, 3, '#ffd77a', 'win'); c.r(x + 4, y - 9, 3, 3, '#ffd77a', 'win'); c.r(x - 1, y - 6, 3, 6, '#a8785a'); for (let xx = x - 14; xx < x + 15; xx += 2) c.r(xx, y - 3, 1, 3, '#ffffff'); c.r(x - 14, y - 2, 29, 1, '#ffffff'); for (let i = 0; i < 8; i++) c.r(x - 13 + i * 3 + (i % 2), y - 4, 1, 1, ['#ff9cc4', '#ffd23f', '#c6a2ff'][i % 3]); }],
        [26, (c, x, y, R, k) => { c.r(x - 10, y - 14, 20, 14, '#ffe8d0'); for (let xx = x - 11; xx < x + 11; xx += 2) c.r(xx, y - 16, 2, 3, (xx / 2) % 2 ? '#ff8fb8' : '#ffffff'); c.r(x - 12, y - 18, 24, 2, '#ff8fb8'); c.r(x - 7, y - 11, 6, 5, '#ffd77a', 'win'); c.r(x - 6, y - 9, 4, 1, '#c8864a'); c.r(x + 2, y - 8, 4, 8, '#a8785a'); c.ell(x - 4, y - 21, 3, 2, '#c8864a'); c.r(x + 6, y - 24, 2, 6, '#c8a08a'); c.r(x + 6, y - 27, 1, 2, '#ffffff', 'smoke'); }],
        [24, (c, x, y, R, k) => { c.shape(x - 6, x + 6, y - 20, y, (xx, yy) => Math.abs(xx - x) <= 3 + (yy - (y - 20)) * 0.15, '#fff6ee'); poly(c, [[x - 6, y - 20], [x, y - 26], [x + 6, y - 20]], '#c6a2ff'); c.r(x - 1, y - 6, 3, 6, '#a8785a'); c.r(x - 1, y - 14, 2, 2, '#ffd77a', 'win'); c.add('<g class="mill" style="transform-origin:' + x + 'px ' + (y - 19) + 'px">'); for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2 + 0.4; for (let r = 1; r < 12; r++) c.r(x + Math.round(Math.cos(ang) * r), y - 19 + Math.round(Math.sin(ang) * r), 2, 1, r > 4 ? '#ffd6e8' : '#a8785a'); } c.add('</g>'); }],
        [26, (c, x, y, R, k) => { c.r(x - 10, y - 2, 20, 2, '#f6e2c0'); [-9, 8].forEach((d) => c.r(x + d, y - 14, 1, 12, '#ffffff')); c.shape(x - 12, x + 12, y - 22, y - 13, (xx, yy) => yy >= y - 22 + Math.abs(xx - x) * 0.7, '#9fd8c8'); for (let xx = x - 12; xx <= x + 12; xx += 3) c.r(xx, y - 14, 2, 1, '#ffffff'); c.r(x, y - 24, 1, 2, '#ffd23f'); c.r(x - 4, y - 7, 8, 1, '#ffffff'); c.r(x - 1, y - 9, 2, 2, '#ff8fb8'); c.r(x + 1, y - 10, 1, 1, '#ffd23f'); for (let i = 0; i < 5; i++) c.r(x - 9 + i * 4, y - 14, 1, 1, '#ffe9a0', 'tw' + (i % 3)); }],
        [22, (c, x, y, R, k) => { c.r(x - 4, y - 10, 8, 10, '#fff6ee'); c.r(x - 2, y - 5, 3, 5, '#a8785a'); c.r(x + 1, y - 9, 2, 2, '#ffd77a', 'win'); c.ell(x, y - 12, 10, 5, k % 2 ? '#c6a2ff' : '#ff6f8a'); for (let i = 0; i < 6; i++) c.ell(x - 7 + i * 3, y - 13 + (i % 2) * 2, 1, 1, '#ffffff'); c.r(x + 7, y - 18, 1, 3, '#a8785a'); }],
        [46, (c, x, y, R, k) => { const fy = y - 24, fr = 20; c.r(x - 11, fy, 2, y - fy, '#c8b6e8'); c.r(x + 9, fy, 2, y - fy, '#c8b6e8'); c.add('<g class="wheel" style="transform-origin:' + x + 'px ' + fy + 'px" shape-rendering="auto"><circle cx="' + x + '" cy="' + fy + '" r="' + fr + '" fill="none" stroke="#f0e6ff" stroke-width="1"/>'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, px = x + Math.cos(a) * fr, py = fy + Math.sin(a) * fr; c.add('<line x1="' + x + '" y1="' + fy + '" x2="' + px.toFixed(1) + '" y2="' + py.toFixed(1) + '" stroke="#f0e6ff" stroke-width=".4"/><circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="1.7" fill="' + ['#ff8fb8', '#8fd8ff', '#ffd23f', '#9ee8a8', '#c6a2ff'][i % 5] + '"/>'); } c.add('<circle cx="' + x + '" cy="' + fy + '" r="2" fill="#ffd23f"/></g>'); }],
        [32, (c, x, y, R, k) => { c.r(x - 13, y - 2, 26, 2, '#e8c8a0'); c.r(x - 1, y - 20, 2, 18, '#ffd23f'); for (let i = 0; i < 7; i++) { const ww = 2 + i * 2; c.r(x - ww, y - 26 + i, ww * 2, 1, i % 2 ? '#ff8fb8' : '#fff6ee'); } c.r(x - 15, y - 19, 30, 2, '#ff8fb8'); for (let xx = x - 14; xx < x + 15; xx += 3) c.r(xx, y - 17, 1, 1, '#ffe9a0', 'tw' + (xx % 3)); [[-9, 0, '#ffffff'], [-2, 1, '#ffd6e8'], [5, 0, '#d0e6ff']].forEach(([dx, b, col]) => { c.add('<g class="bob b' + b + '">'); c.r(x + dx, y - 17, 1, 8, '#ffd23f'); c.r(x + dx - 2, y - 11, 5, 3, col); c.r(x + dx + 2, y - 13, 2, 3, col); c.add('</g>'); }); c.glow(x, y - 12, 14, '#ffe9a0', 0.35, 4); }],
        [18, (c, x, y, R, k) => { c.shape(x - 8, x + 8, y - 16, y, (xx, yy) => { const d = Math.hypot(xx - x, yy - (y - 8)); return d <= 8 && d >= 6 && (yy <= y - 8 || Math.abs(xx - x) >= 6); }, '#7fbf7a'); for (let i = 0; i < 12; i++) { const a = Math.PI * (i / 11), px = x + Math.round(Math.cos(a) * 7), py = y - 8 - Math.round(Math.sin(a) * 7); c.r(px, py, 1, 1, ['#ff9cc4', '#ffffff', '#ffd23f'][i % 3]); } c.r(x - 4, y - 3, 8, 1, '#c8a08a'); c.r(x - 4, y - 2, 1, 2, '#c8a08a'); c.r(x + 3, y - 2, 1, 2, '#c8a08a'); }]
      ];
      const fill = (c, x, y, R) => { if (R() < 0.55) roundTree(c, x, y, 4 + Math.floor(R() * 4), 4 + Math.floor(R() * 3), ['#a8785a', ['#7fcf88', '#9fd8c8', '#ffb8d6'][Math.floor(R() * 3)], '#c8f4c8', null, R() < 0.5 ? '#ffffff' : '#ff9cc4'], R); else { c.r(x, y - 10, 1, 10, '#5a4a6a'); c.r(x - 1, y - 12, 3, 2, '#ffe9a0', 'win'); c.glow(x, y - 11, 4, '#ffe9a0', 0.7, 2); } };
      place(c, cx, 72, items, fill, G, { found: '#8fcf98', gap: 10, gapR: 22 });
    }
  };
  root.EB_SIDES = SIDES;
  Object.assign(HERO, { worldtree, hanok, cyber, space, ocean, candy });
})(typeof window !== 'undefined' ? window : globalThis);
