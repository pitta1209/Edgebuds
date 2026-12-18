// 큰 배경 그림 (한 장짜리 구도): 황금 왕국, 세계수의 숲, 사이버펑크, 한옥 마을, 우주, 바닷속, 캔디랜드
// 같은 모양을 옆으로 복사하지 않고, 가운데 주인공 + 원근(멀수록 흐리고 작게) + 가장자리 액자 구도로 그려요.
(function (root) {
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function canvas(W, H, seed) {
    const R = rng(seed);
    let out = '';
    const c = {
      R, W, H,
      add: (s) => { out += s; },
      r: (x, y, w, h, col, cls) => { if (w <= 0 || h <= 0) return; out += '<rect x="' + Math.round(x) + '" y="' + Math.round(y) + '" width="' + Math.round(w) + '" height="' + Math.round(h) + '" fill="' + col + '"' + (cls ? ' class="' + cls + '"' : '') + '/>'; },
      // 모양 채우기: 가로줄 단위로 합쳐서 그려요
      shape: (x0, x1, y0, y1, inside, col, cls) => {
        for (let y = Math.floor(y0); y <= y1; y++) {
          let s = null;
          for (let x = Math.floor(x0); x <= x1 + 1; x++) {
            const on = x <= x1 && inside(x, y);
            if (on && s === null) s = x;
            if (!on && s !== null) { c.r(s, y, x - s, 1, col, cls); s = null; }
          }
        }
      },
      // 울퉁불퉁한 덩어리 (구름, 잎, 바위)
      blob: (cx, cy, rx, ry, seed2, col, amp, cls) => {
        amp = amp == null ? 0.18 : amp;
        c.shape(cx - rx * 1.4, cx + rx * 1.4, cy - ry * 1.4, cy + ry * 1.4, (x, y) => {
          const dx = (x - cx) / rx, dy = (y - cy) / ry, a = Math.atan2(dy, dx);
          const k = 1 + amp * (Math.sin(a * 3 + seed2) * 0.55 + Math.sin(a * 5 + seed2 * 1.7) * 0.3 + Math.sin(a * 9 + seed2 * 2.3) * 0.15);
          return dx * dx + dy * dy <= k * k;
        }, col, cls);
      },
      ell: (cx, cy, rx, ry, col, cls) => c.shape(cx - rx, cx + rx, cy - ry, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, col, cls),
      // 위가 둥근 산 능선
      ridge: (base, amp, f1, f2, ph, col, cls) => { for (let x = 0; x < W; x++) { const t = Math.round(base - amp * (0.6 * Math.abs(Math.sin(x / f1 + ph)) + 0.4 * Math.sin(x / f2 + ph * 2))); c.r(x, t, 1, H - t, col, cls); } },
      grad: (id, stops, cls) => { out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops.map(([o, col, op]) => '<stop offset="' + o + '" stop-color="' + col + '" stop-opacity="' + (op == null ? 1 : op) + '"/>').join('') + '</linearGradient></defs>'; c.r(0, 0, W, H, 'url(#' + id + ')', cls || 'atmo sky'); },
      glow: (cx, cy, rr, col, op, blur) => { out += '<g class="atmo" filter="url(#gb' + (blur || 4) + ')" shape-rendering="auto"><circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" fill="' + col + '" opacity="' + op + '"/></g>'; },
      done: (Hpx, extraCls) => '<svg class="scene ' + (extraCls || '') + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + Math.round(W * Hpx / H) + '" height="' + Hpx + '" shape-rendering="crispEdges" aria-hidden="true"><defs>' +
        [2, 4, 7].map((b) => '<filter id="gb' + b + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="' + b + '"/></filter>').join('') + '</defs>' + out + '</svg>'
    };
    return c;
  }
  const unitsFor = (Wpx, H, Hpx) => Math.ceil(Wpx / (Hpx / H)) + 1;

  // 구름 둑: 크기가 제각각인 뭉게구름을 이어 붙여요 (그림자, 본체, 하이라이트 3단)
  function cloudBank(c, y, cols, seed, minR, maxR, xFrom, xTo, noFill) {
    const R = rng(seed);
    const puffs = [];
    for (let x = xFrom; x < xTo;) { const rr = minR + R() * (maxR - minR); puffs.push([x, y - R() * rr * 0.5, rr]); x += rr * (0.9 + R() * 0.7); }
    puffs.forEach(([x, py, rr], i) => c.blob(x, py + 2, rr, rr * 0.62, i, cols[0], 0.12));
    puffs.forEach(([x, py, rr], i) => c.blob(x - 1, py, rr * 0.92, rr * 0.56, i + 3, cols[1], 0.12));
    puffs.forEach(([x, py, rr], i) => c.blob(x - rr * 0.3, py - rr * 0.22, rr * 0.45, rr * 0.25, i + 7, cols[2], 0.2));
    if (!noFill) c.r(xFrom - 4, y, xTo - xFrom + 8, c.H - y, cols[1]);
  }

  // ================= 황금 왕국: 구름 위 천공의 성 =================
  function kingdom(Wpx) {
    const H = 84, Hpx = 132, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 7), R = c.R, cx = Math.floor(W / 2);
    c.grad('kgsky', [[0, '#fff3d0', 0], [0.4, '#ffe6b0', 0.35], [1, '#ffd98a', 0.55]]);
    c.glow(cx, 34, 34, '#fff6d8', 0.9, 7); c.glow(cx, 34, 16, '#ffffff', 0.8, 4);
    for (let i = 0; i < 7; i++) { const x = cx - 70 + i * 23; c.add('<polygon class="atmo ray" points="' + (cx - 4) + ',22 ' + (cx + 4) + ',22 ' + (x + 10) + ',' + H + ' ' + x + ',' + H + '" fill="#fffbe8" opacity=".22"/>'); }
    if (root.EB_SIDES) root.EB_SIDES.kingdom(c, cx);
    // 뒤쪽 구름 바다
    cloudBank(c, H - 26, ['#ecdcb4', '#f7eed6', '#fffaf0'], 11, 6, 12, -6, W + 6);
    // 양옆 중간 섬: 왼쪽 등대탑, 오른쪽 공중 정원
    const L = cx - 58, Rr = cx + 58, my = H - 38;
    const rockIsle = (x, y, w, d, seed) => {
      for (let k = 0; k < d; k++) { const ww = Math.round(w * (1 - k / d) ** 0.8); c.r(x - ww, y + k, ww * 2, 1, k < 2 ? '#d8b25a' : k % 3 ? '#b8903f' : '#a07a32'); }
      for (let i = 0; i < 5; i++) { const vx = x - w + 3 + Math.floor(rng(seed + i)() * (w * 2 - 6)); c.r(vx, y + 2, 1, 3 + (i % 3) * 2, '#6f9a4a'); }
    };
    rockIsle(L, my, 14, 12, 3);
    c.r(L - 3, my - 22, 6, 22, '#f4d36b'); c.r(L - 3, my - 22, 1, 22, '#fff0b0'); c.r(L + 2, my - 22, 1, 22, '#c99b2a');
    c.r(L - 4, my - 25, 8, 3, '#e8b923'); c.r(L - 2, my - 29, 4, 4, '#fff6c8', 'tw0'); c.r(L - 3, my - 31, 6, 2, '#c99b2a');
    c.glow(L, my - 27, 7, '#fff2a8', 0.9, 2);
    for (let wy = my - 19; wy < my - 2; wy += 5) c.r(L - 1, wy, 2, 2, '#fff2a8', 'win');
    rockIsle(Rr, my + 2, 16, 12, 9);
    [[-9, 6], [-3, 8], [5, 7], [11, 5]].forEach(([d, s], i) => { c.r(Rr + d, my + 2 - s, 1, s, '#7a5230'); c.blob(Rr + d, my + 2 - s - 2, s * 0.5, s * 0.4, i, i % 2 ? '#7fc96a' : '#9edb7f', 0.25); });
    c.ell(Rr + 1, my - 6, 5, 4, '#ffd23f'); c.r(Rr - 4, my - 6, 10, 6, '#fff2c8'); c.r(Rr + 1, my - 12, 1, 3, '#c99b2a');
    // 다리 (아치)
    const bridge = (x0, x1, y0) => { for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0), y = Math.round(y0 + Math.sin(t * Math.PI) * 4); c.r(x, y, 1, 1, '#a8822e'); c.r(x, y - 1, 1, 1, '#e8c25a'); if ((x - x0) % 4 === 0) c.r(x, y - 3, 1, 2, '#d9a91c'); } };
    bridge(L + 12, cx - 26, my - 1); bridge(cx + 26, Rr - 14, my + 1);
    // 본섬 바위
    const iy = H - 34;
    for (let k = 0; k < 24; k++) {
      const ww = Math.round(30 * (1 - k / 24) ** 0.7 + Math.sin(k * 1.3) * 1.5);
      c.r(cx - ww, iy + k, ww * 2, 1, k < 2 ? '#e2bd60' : k % 4 === 0 ? '#9c7630' : k % 2 ? '#b8903f' : '#c49a46');
      if (k > 2 && k % 5 === 1) { c.r(cx - ww, iy + k, 2, 1, '#8a682a'); c.r(cx + ww - 2, iy + k, 2, 1, '#d8b25a'); }
    }
    for (let i = 0; i < 9; i++) { const vx = cx - 26 + i * 6 + (i % 2), vl = 3 + ((i * 7) % 6); c.r(vx, iy + 1, 1, vl, '#5f8a3e'); c.r(vx, iy + vl + 1, 1, 1, '#8fc46a'); }
    // 빛 폭포 두 줄
    [cx - 22, cx + 19].forEach((fx) => { c.add('<g class="fall">'); for (let y = iy + 2; y < H - 4; y += 2) c.r(fx, y, 3, 1, y % 4 ? '#fff6d8' : '#ffffff'); c.add('</g>'); c.glow(fx + 1, H - 10, 4, '#ffffff', 0.9, 2); });
    // 궁전
    const base = iy;
    c.r(cx - 26, base - 7, 52, 7, '#f0c84a'); c.r(cx - 26, base - 7, 52, 1, '#fff0b0'); c.r(cx - 26, base - 1, 52, 1, '#b8903f');
    for (let x = cx - 26; x < cx + 26; x += 3) c.r(x, base - 8, 2, 1, '#f0c84a');
    for (let x = cx - 22; x < cx + 22; x += 6) { if (Math.abs(x - cx) < 5) continue; c.r(x, base - 5, 2, 3, '#8a5a1a'); c.r(x, base - 6, 2, 1, '#c99b2a'); }
    for (let k = 0; k < 4; k++) c.r(cx - 4 - k, base - 1 + 0, 8 + k * 2, 1, k % 2 ? '#e8d6a0' : '#f6e8c0');
    const tower = (x, w, h, roof, glowy) => {
      const top = base - 7 - h;
      c.r(x - w, top, w * 2, h, '#f4d36b'); c.r(x - w, top, 1, h, '#fff0b0'); c.r(x + w - 1, top, 1, h, '#c99b2a');
      for (let wy = top + 3; wy < base - 9; wy += 5) { const lit = (wy + x) % 3 !== 0; c.r(x - 1, wy, 2, 2, lit ? '#fff2a8' : '#c9962a', lit ? '' : 'win'); }
      c.r(x - w - 1, top - 1, w * 2 + 2, 1, '#e0b040');
      if (roof === 'spire') { for (let i = 0; i <= w + 2; i++) c.r(x - w - 1 + i, top - 2 - i * 1.6, (w + 1 - i) * 2 + 1, 2, i % 2 ? '#ffffff' : '#f6e6b8'); c.r(x, top - 6 - (w + 2) * 1.6, 1, 4, '#b8860b'); c.r(x + 1, top - 6 - (w + 2) * 1.6, 3, 2, '#e5484d', 'flag'); }
      if (roof === 'dome') { c.ell(x, top - 1, w + 1, w + 1, '#ffd23f'); c.ell(x - 1, top - 2, Math.max(1, w - 1), Math.max(1, w - 1), '#ffe680'); c.r(x - Math.floor(w / 3), top - w - 1, 1, 1, '#ffffff'); c.r(x, top - w - 5, 1, 4, '#fff6cf'); if (glowy) c.glow(x, top - w - 5, 3, '#fff6cf', 0.9, 2); }
    };
    tower(cx - 21, 2, 10, 'spire'); tower(cx + 21, 2, 9, 'spire');
    tower(cx - 13, 3, 20, 'spire'); tower(cx + 13, 3, 15, 'dome', true);
    tower(cx, 7, 24, 'dome', true);
    c.r(cx - 3, base - 12, 6, 5, '#8a5a1a'); c.ell(cx, base - 12, 3, 2, '#8a5a1a');
    [cx - 9, cx + 8].forEach((bx) => { c.r(bx, base - 22, 2, 9, '#e5484d'); c.r(bx, base - 13, 1, 1, '#e5484d'); c.r(bx + 1, base - 13, 1, 1, '#b83a3e'); c.r(bx, base - 20, 2, 1, '#ffd23f'); });
    // 앞쪽 구름 (섬 밑을 감싸요)
    cloudBank(c, H - 9, ['#efe1bf', '#fffaf0', '#ffffff'], 23, 5, 10, -6, W + 6);
    for (let i = 0; i < 4; i++) { const bx = Math.floor(W * (0.15 + R() * 0.7)), by = 8 + Math.floor(R() * 12); c.r(bx, by, 1, 1, '#8a6d2a'); c.r(bx + 1, by + 1, 1, 1, '#8a6d2a'); c.r(bx + 2, by, 1, 1, '#8a6d2a'); }
    for (let i = 0; i < W / 6; i++) { const x = Math.floor(R() * W), y = 4 + Math.floor(R() * (H - 20)); c.r(x, y, 1, 1, i % 4 ? '#fff6b0' : '#ffffff', 'tw' + (i % 3)); }
    return c.done(Hpx, 'hero');
  }

  // ================= 세계수의 숲: 달빛 호수 위 벚꽃 세계수 =================
  function worldtree(Wpx) {
    const H = 100, Hpx = 220, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 13), R = c.R, cx = Math.floor(W / 2), wl = H - 13;
    c.grad('wtsky', [[0, '#b9a6ff', 0], [0.35, '#c9b2ff', 0.4], [0.62, '#ffc4e0', 0.55], [1, '#a8e8e4', 0.75]]);
    for (let i = 0; i < W / 5; i++) c.r(Math.floor(R() * W), 2 + Math.floor(R() * 30), 1, 1, '#ffffff', 'tw' + (i % 3));
    c.glow(cx + 6, 30, 30, '#fff4fb', 0.85, 7); c.glow(cx + 6, 30, 11, '#ffffff', 0.9, 2);
    // 먼 산 세 겹 (멀수록 연하게)
    c.ridge(wl - 22, 12, 23, 9, 0.4, '#d8c8f2', 'atmo');
    c.ridge(wl - 13, 9, 17, 7, 1.7, '#bfb0e6');
    c.ridge(wl - 6, 5, 11, 5, 2.9, '#a99bd6');
    // 호수
    c.r(0, wl, W, H - wl, '#bfe9ee');
    c.r(0, wl, W, 1, '#e8fbff');
    for (let y = wl + 2; y < H; y += 2) for (let x = (y * 5) % 13; x < W; x += 10 + ((x * 7 + y) % 9)) c.r(x, y, 2 + (x % 3), 1, '#e9fdff', 'shim');
    // 세계수 (한 번 그리는 함수, 물에 비친 모습은 뒤집어서)
    const drawTree = (P, glowOk) => {
      // 뿌리
      for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 3; k++) { const len = 10 + k * 6; for (let i = 0; i < len; i++) { const y = -Math.round(4 * Math.exp(-i / (4 + k * 2))) + 1; P(s * (5 + i + k * 2), y, 1, 2, '#8f7bbf'); } }
      // 줄기: 아래가 넓고 살짝 비틀려요
      for (let y = 0; y < 44; y++) {
        const w = Math.round(9 - y * 0.12 + (y < 6 ? (6 - y) * 0.7 : 0)), sx = Math.round(2 * Math.sin(y / 10));
        P(-w + sx, -y, w * 2, 1, '#a48ed4'); P(-w + sx, -y, 2, 1, '#d6c8f6'); P(w + sx - 2, -y, 2, 1, '#7c68ae');
        if (y % 5 === 1) P(-w + sx + 3, -y, 1, 1, '#8a74c0');
        if (glowOk && y % 7 === 3) P(sx - 1, -y, 2, 1, '#aefcf0', 'tw' + (y % 3));
      }
      // 큰 가지
      [[-1, 30, 26, 0.55], [1, 33, 28, 0.5], [-1, 38, 18, 0.8], [1, 40, 16, 0.85], [0, 44, 10, 0]].forEach(([d, y0, len, sl]) => {
        for (let i = 0; i < len; i++) { const th = Math.max(1, 3 - i / 9); P(d * (2 + i) - (d < 0 ? th : 0), -y0 - Math.round(i * sl) - (d === 0 ? i : 0), th, th, '#a48ed4'); }
      });
      // 꽃구름: 크기와 위치가 제각각인 덩어리 (빛은 왼쪽 위에서)
      const cl = [[0, -60, 26, 13, 1], [-24, -52, 17, 10, 2], [23, -54, 18, 10, 3], [-40, -44, 12, 7, 4], [38, -46, 13, 7, 5], [-11, -70, 15, 9, 6], [12, -72, 14, 8, 7], [0, -80, 10, 6, 8], [-30, -62, 10, 6, 9], [30, -64, 9, 6, 10]];
      const B = (dx, dy, rx, ry, sd, col) => { const pts = []; for (let yy = -Math.ceil(ry * 1.3); yy <= ry * 1.3; yy++) for (let xx = -Math.ceil(rx * 1.3); xx <= rx * 1.3; xx++) { const a = Math.atan2(yy / ry, xx / rx), k = 1 + 0.2 * (Math.sin(a * 3 + sd) * 0.6 + Math.sin(a * 7 + sd * 2) * 0.4); if ((xx / rx) ** 2 + (yy / ry) ** 2 <= k * k) pts.push([xx, yy]); } pts.forEach(([xx, yy]) => P(dx + xx, dy + yy, 1, 1, col)); };
      cl.forEach(([dx, dy, rx, ry, sd]) => B(dx + 1, dy + 2, rx, ry, sd, '#c9709e'));
      cl.forEach(([dx, dy, rx, ry, sd]) => B(dx, dy, rx * 0.94, ry * 0.9, sd, '#ee9cc4'));
      cl.forEach(([dx, dy, rx, ry, sd]) => B(dx - rx * 0.18, dy - ry * 0.22, rx * 0.62, ry * 0.55, sd + 1, '#ffc0dc'));
      cl.forEach(([dx, dy, rx, ry, sd]) => B(dx - rx * 0.34, dy - ry * 0.42, rx * 0.26, ry * 0.22, sd + 2, '#fff0f7'));
      if (!glowOk) return;
      for (let i = 0; i < 110; i++) { const [dx, dy, rx, ry] = cl[i % cl.length]; const a = R() * 6.28, rr = Math.sqrt(R()); P(dx + Math.round(Math.cos(a) * rx * rr), dy + Math.round(Math.sin(a) * ry * rr), 1, 1, ['#ffffff', '#fff3a8', '#c8fff4', '#ffe0f0'][i % 4], 'tw' + (i % 3)); }
      for (let i = 0; i < 16; i++) { const vx = -40 + Math.floor(R() * 80), vy = -46 + Math.floor(R() * 8), len = 5 + Math.floor(R() * 12); for (let k = 0; k < len; k++) P(vx + (k % 4 === 3 ? 1 : 0), vy + k, 1, 1, k % 3 ? '#cbb6ff' : '#b39cf0'); P(vx, vy + len, 1, 1, '#fff6c8', 'tw' + (i % 3)); }
      for (let i = 0; i < 6; i++) { const lx = -30 + i * 12 + (i % 2) * 3, ly = -42 - (i % 3) * 3; P(lx, ly, 1, 3, '#8f7bbf'); P(lx - 1, ly + 3, 3, 3, '#ffe27a', 'tw' + (i % 3)); }
    };
    c.add('<g class="refl" opacity=".3">'); drawTree((x, y, w, h, col) => c.r(cx + x, wl - y + 1, w, h, col), false); c.add('</g>');
    c.glow(cx, wl - 55, 40, '#ffe6f3', 0.55, 7);
    drawTree((x, y, w, h, col, cls) => c.r(cx + x, wl + y, w, h, col, cls), true);
    c.add('<g class="atmo" filter="url(#gb2)" shape-rendering="auto">'); for (let i = 0; i < 5; i++) { const x = cx - 34 + i * 16; c.add('<polygon class="ray" points="' + x + ',' + (wl - 48) + ' ' + (x + 2) + ',' + (wl - 48) + ' ' + (x + 10) + ',' + wl + ' ' + (x + 6) + ',' + wl + '" fill="#fff6fb" opacity=".1"/>'); } c.add('</g>');
    // 물가의 영혼 사슴
    const dx0 = cx - 52;
    c.add('<g class="spirit">');
    c.r(dx0, wl - 7, 8, 4, '#eafcff'); c.r(dx0 + 7, wl - 10, 3, 4, '#eafcff'); c.r(dx0 + 8, wl - 13, 1, 3, '#eafcff'); c.r(dx0 + 10, wl - 13, 1, 2, '#eafcff'); c.r(dx0 + 7, wl - 14, 1, 2, '#eafcff');
    [0, 2, 5, 7].forEach((l) => c.r(dx0 + l, wl - 3, 1, 3, '#eafcff'));
    c.add('</g>'); c.glow(dx0 + 5, wl - 7, 7, '#c8fff4', 0.8, 2);
    // 가장자리 액자: 왼쪽 고사리와 큰 꽃, 오른쪽 이끼 바위와 버섯
    for (let k = 0; k < 4; k++) { const fx = 2 + k * 5, fh = 16 + k * 4; for (let i = 0; i < fh; i++) { const x = fx + Math.round(Math.sin(i / 5) * 2); c.r(x, H - i, 1, 1, '#2d5a5e'); if (i % 3 === 0 && i > 3) { c.r(x - 3, H - i, 3, 1, '#386c6c'); c.r(x + 1, H - i + 1, 3, 1, '#386c6c'); } } c.r(fx, H - fh - 1, 2, 2, '#aefcf0', 'tw' + (k % 3)); }
    [[24, 22, '#ff9cc4'], [30, 16, '#c9a6ff']].forEach(([x, h, col]) => { c.r(x, H - h, 1, h, '#2d5a5e'); c.blob(x, H - h - 2, 3, 2, x, col, 0.3); c.r(x, H - h - 2, 1, 1, '#fff6c8'); c.glow(x, H - h - 2, 4, col, 0.7, 2); });
    c.blob(W - 12, H - 4, 14, 7, 5, '#2d4a52'); c.blob(W - 14, H - 7, 10, 4, 6, '#3f7a5a'); c.blob(W - 16, H - 9, 5, 2, 7, '#5aa878');
    [[W - 24, 7, '#7ef0d8'], [W - 19, 10, '#c9a6ff'], [W - 7, 6, '#7ef0d8']].forEach(([x, h, col]) => { c.r(x, H - h - 6, 1, h, '#e8f6f4'); c.ell(x, H - h - 7, 3, 2, col); c.r(x - 1, H - h - 8, 1, 1, '#ffffff'); c.glow(x, H - h - 7, 5, col, 0.6, 2); });
    for (let i = 0; i < 24; i++) { const gx = W - 40 + i + (i % 3); c.r(gx, H - 4 - (i % 5), 1, 4 + (i % 5), '#2d5a5e'); }
    // ===== 경이로운 움직임 =====
    // 하늘의 오로라 리본 (천천히 일렁여요)
    c.add('<defs><linearGradient id="wtau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7ef0d8" stop-opacity="0"/><stop offset=".3" stop-color="#7ef0d8" stop-opacity=".9"/><stop offset=".6" stop-color="#d9b8ff" stop-opacity=".85"/><stop offset="1" stop-color="#ff9cc4" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="wtpl" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".5" stop-color="#fff0fa" stop-opacity=".35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>');
    c.add('<g class="atmo" filter="url(#gb4)" shape-rendering="auto">');
    [[8, 0.0, 'au0'], [16, 1.3, 'au1']].forEach(([y, ph, cl]) => { let d = 'M0 ' + y; for (let x = 0; x <= W; x += 20) d += ' Q' + (x + 10) + ' ' + (y + 7 * Math.sin(x / 37 + ph)) + ' ' + (x + 20) + ' ' + (y + 4 * Math.cos(x / 29 + ph)); c.add('<path class="wt-' + cl + '" d="' + d + '" stroke="url(#wtau)" stroke-width="8" fill="none"/>'); });
    c.add('</g>');
    // 별똥별
    c.add('<g shape-rendering="auto">'); for (let i = 0; i < 3; i++) { const sx = Math.floor(W * (0.15 + 0.3 * i + R() * 0.1)), sy = 3 + i * 4; c.add('<g class="wt-shoot s' + i + '"><line x1="' + sx + '" y1="' + sy + '" x2="' + (sx + 14) + '" y2="' + (sy - 5) + '" stroke="#ffffff" stroke-width=".6" stroke-linecap="round" opacity=".9"/><circle cx="' + sx + '" cy="' + sy + '" r=".9" fill="#fff"/></g>'); } c.add('</g>');
    // 왕관에서 하늘로 솟는 빛기둥
    const cy0 = wl - 62;
    c.add('<g class="atmo" shape-rendering="auto"><rect class="wt-pillar" x="' + (cx - 7) + '" y="-4" width="14" height="' + (cy0 + 6) + '" fill="url(#wtpl)" filter="url(#gb2)"/><rect class="wt-pillar p2" x="' + (cx - 2) + '" y="-4" width="4" height="' + (cy0 + 4) + '" fill="#fffdf2" opacity=".55" filter="url(#gb2)"/></g>');
    // 왕관이 숨 쉬듯 빛나요
    c.add('<g class="wt-breath" shape-rendering="auto" filter="url(#gb7)"><ellipse cx="' + cx + '" cy="' + (cy0 + 4) + '" rx="44" ry="24" fill="#fff6d8" opacity=".38"/></g>');
    // 나무 둘레를 도는 정령 빛 (궤도)
    c.add('<g shape-rendering="auto" filter="url(#gb2)">');
    [[46, 14, 9, '#c8fff4'], [34, 10, 7, '#fff3a8'], [52, 18, 13, '#ffd1ea'], [28, 7, 5.5, '#ffffff']].forEach(([rx, ry, dur, col], k) => {
      const oy = cy0 + 10 + k * 6, path = 'M' + (cx - rx) + ' ' + oy + ' a' + rx + ' ' + ry + ' 0 1 0 ' + (2 * rx) + ' 0 a' + rx + ' ' + ry + ' 0 1 0 ' + (-2 * rx) + ' 0';
      for (let j = 0; j < 2; j++) c.add('<circle r="' + (2.4 - j * 0.7) + '" fill="' + col + '"><animateMotion dur="' + dur + 's" begin="-' + (j * dur / 2 + k) + 's" repeatCount="indefinite" path="' + path + '"/><animate attributeName="opacity" values="1;.35;1" dur="' + (dur / 2) + 's" repeatCount="indefinite"/></circle>');
    });
    c.add('</g>');
    // 뿌리에서 왕관까지 나선으로 오르는 빛
    c.add('<g shape-rendering="auto" filter="url(#gb2)">');
    for (let i = 0; i < 7; i++) { const d = 'M' + cx + ' ' + wl + ' C' + (cx - 18) + ' ' + (wl - 14) + ' ' + (cx + 18) + ' ' + (wl - 30) + ' ' + (cx - 6) + ' ' + (wl - 44) + ' S' + (cx + 10) + ' ' + (cy0 - 2) + ' ' + (cx + (i % 2 ? 26 : -26)) + ' ' + (cy0 - 14);
      c.add('<circle r="1.3" fill="' + ['#fff3a8', '#c8fff4', '#ffffff'][i % 3] + '" opacity="0"><animateMotion dur="6s" begin="' + (i * 0.85) + 's" repeatCount="indefinite" path="' + d + '"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.8;1" dur="6s" begin="' + (i * 0.85) + 's" repeatCount="indefinite"/></circle>'); }
    c.add('</g>');
    // 호수 위 마법진 (천천히 돌아요)
    c.add('<g class="atmo" shape-rendering="auto" filter="url(#gb2)" opacity=".75"><g class="wt-rune" style="transform-origin:' + cx + 'px ' + (wl + 3) + 'px">' +
      '<ellipse cx="' + cx + '" cy="' + (wl + 3) + '" rx="34" ry="3.2" fill="none" stroke="#aefcf0" stroke-width=".6" stroke-dasharray="3 2 1 2"/>' +
      '<ellipse cx="' + cx + '" cy="' + (wl + 3) + '" rx="24" ry="2.2" fill="none" stroke="#ffd6f0" stroke-width=".5" stroke-dasharray="1 3"/></g></g>');
    // 떨어진 빛이 만드는 물결
    for (let i = 0; i < 5; i++) c.add('<ellipse class="wt-rip r' + i + '" cx="' + (cx - 40 + i * 19 + Math.floor(R() * 6)) + '" cy="' + (wl + 4 + (i % 3) * 3) + '" rx="5" ry="1" fill="none" stroke="#ffffff" stroke-width=".4" shape-rendering="auto"/>');
    // 반딧불, 떠오르는 빛, 꽃잎
    c.add('<g filter="url(#gb2)" shape-rendering="auto">');
    for (let i = 0; i < W / 7; i++) c.add('<circle class="orb o' + (i % 4) + '" cx="' + Math.floor(R() * W) + '" cy="' + (wl - 2 - Math.floor(R() * 26)) + '" r="' + (0.7 + R()).toFixed(1) + '" fill="' + ['#fff6c8', '#ffffff', '#c8fff4', '#ffd1ea'][i % 4] + '"/>');
    c.add('</g>');
    for (let i = 0; i < W / 12; i++) c.r(Math.floor(R() * W), Math.floor(R() * 40), 1, 1, '#ffb8d6', 'petal p' + (i % 3));
    c.add('<g class="wt-gust">'); for (let i = 0; i < 40; i++) c.r(cx - 30 + Math.floor(R() * 60), cy0 - 10 + Math.floor(R() * 30), 1 + (i % 2), 1, ['#ffb8d6', '#ffe0f0', '#ffffff'][i % 3], 'gp g' + (i % 4)); c.add('</g>');
    return c.done(Hpx, 'hero');
  }

  // ================= 사이버펑크: 비 내리는 네온 도시 =================
  function cyber(Wpx) {
    const H = 70, Hpx = 120, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 21), R = c.R, cx = Math.floor(W / 2);
    c.grad('cysky', [[0, '#2a0f4a', 0], [0.5, '#2a1458', 0.55], [1, '#120a2a', 0.9]]);
    c.glow(cx, H - 20, 40, '#ff3fa4', 0.35, 7);
    // 먼 빌딩 실루엣
    for (let x = 0; x < W;) { const w = 4 + Math.floor(R() * 8), h = 18 + Math.floor(R() * 26); c.r(x, H - h, w, h, '#2b1f52'); x += w; }
    // 중간 빌딩: 창문, 네온 테두리, 간판
    const neon = ['#ff3fa4', '#3ff0ff', '#b84bff', '#ffe14b'];
    for (let x = 0; x < W;) {
      const w = 7 + Math.floor(R() * 10), h = 14 + Math.floor(R() * 22); if (Math.abs(x + w / 2 - cx) < 16) { x += w + 2; continue; }
      c.r(x, H - h, w, h, '#1b1438'); const nc = neon[Math.floor(R() * 4)];
      c.r(x, H - h, w, 1, nc); if (R() < 0.5) c.r(x, H - h, 1, h, nc);
      for (let wy = H - h + 3; wy < H - 3; wy += 3) for (let wx = x + 2; wx < x + w - 1; wx += 2) if (R() < 0.45) c.r(wx, wy, 1, 1, R() < 0.5 ? '#ffd9f0' : '#9ff6ff', R() < 0.1 ? 'blink' : '');
      if (R() < 0.6) { const sy = H - h + 4 + Math.floor(R() * 6); c.r(x - 1, sy, 3, 6, nc, 'flick'); }
      x += w + 1 + Math.floor(R() * 3);
    }
    // 가운데 홀로그램 탑
    c.r(cx - 7, H - 46, 14, 46, '#160f30'); c.r(cx - 7, H - 46, 1, 46, '#3ff0ff'); c.r(cx + 6, H - 46, 1, 46, '#ff3fa4');
    c.r(cx - 1, H - 56, 2, 10, '#3ff0ff'); c.r(cx, H - 60, 1, 4, '#ff3fa4', 'blink');
    c.add('<g class="holo">'); c.r(cx - 12, H - 40, 24, 12, '#3ff0ff'); c.r(cx - 11, H - 39, 22, 10, '#16224a'); [[-8, '#ff3fa4'], [-2, '#ffe14b'], [4, '#3ff0ff']].forEach(([d, col]) => { c.r(cx + d, H - 37, 4, 1, col); c.r(cx + d, H - 35, 1, 4, col); c.r(cx + d + 3, H - 35, 1, 4, col); c.r(cx + d, H - 32, 4, 1, col); }); c.add('</g>');
    c.glow(cx, H - 34, 14, '#3ff0ff', 0.4, 4);
    // 날아다니는 차 빛줄기
    for (let i = 0; i < 4; i++) c.add('<rect class="car c' + i + '" x="' + Math.floor(R() * W) + '" y="' + (14 + i * 6) + '" width="6" height="1" fill="' + (i % 2 ? '#ff3fa4' : '#3ff0ff') + '"/>');
    // 비
    c.add('<g class="rain">'); for (let i = 0; i < W / 3; i++) c.r(Math.floor(R() * W), Math.floor(R() * H), 1, 3, '#7a8cff'); c.add('</g>');
    return c.done(Hpx);
  }

  // ================= 한옥 마을: 먹물 산과 기와지붕 =================
  function hanok(Wpx) {
    const H = 64, Hpx = 112, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 33), R = c.R, cx = Math.floor(W / 2);
    c.grad('hnsky', [[0, '#f6efe0', 0], [0.6, '#f3e6cc', 0.45], [1, '#efe0c0', 0.6]]);
    c.ell(Math.floor(W * 0.8), 14, 5, 5, '#f4c9a0'); c.glow(Math.floor(W * 0.8), 14, 9, '#ffe0c0', 0.7, 4);
    c.ridge(H - 26, 14, 19, 8, 0.3, '#c9c4bc', 'atmo'); c.ridge(H - 18, 10, 13, 6, 1.4, '#a9a59d'); c.ridge(H - 11, 6, 9, 4, 2.2, '#8c8a80');
    for (let i = 0; i < 5; i++) { const y = 18 + i * 5; c.r(Math.floor(R() * W), y, 18 + Math.floor(R() * 20), 1, '#ffffff', 'atmo'); }
    const roof = (x, base, w, h, col) => {
      for (let k = 0; k < h; k++) { const ww = w - Math.round(k * 0.6); c.r(x - ww, base - k, ww * 2, 1, k === 0 ? '#3a3a40' : col); }
      c.r(x - w - 2, base, 2, 1, '#3a3a40'); c.r(x + w, base, 2, 1, '#3a3a40'); c.r(x - w - 3, base - 1, 1, 1, '#3a3a40'); c.r(x + w + 2, base - 1, 1, 1, '#3a3a40');
      for (let i = x - w + 1; i < x + w; i += 2) c.r(i, base - 1, 1, 1, '#5a5a66');
      c.r(x - w + 2, base - h, (w - 2) * 2, 1, '#2a2a30');
    };
    const house = (x, base, w, lit) => { c.r(x - w + 1, base - 7, (w - 1) * 2, 7, '#efe6d2'); c.r(x - w + 1, base - 7, (w - 1) * 2, 1, '#8a5a3a'); for (let i = x - w + 2; i < x + w - 1; i += 3) { c.r(i, base - 6, 2, 5, lit ? '#ffe2a0' : '#d9cfb8', lit ? '' : 'win'); c.r(i + 2, base - 7, 1, 7, '#8a5a3a'); } roof(x, base - 7, w + 2, 5, '#4a4a52'); };
    const pineT = (x, base, h, flip) => { for (let i = 0; i < h; i++) c.r(x + Math.round(Math.sin(i / 4) * 2) * (flip ? -1 : 1), base - i, 2, 1, '#6b4a34'); [[h - 2, 6], [h - 7, 5], [h - 12, 4]].forEach(([y, w], k) => { if (y > 2) c.blob(x + (k % 2 ? 3 : -3) * (flip ? -1 : 1), base - y, w, 2, k + x, '#2f5a3a', 0.3); }); };
    [[0.12, 5, 0], [0.24, 7, 1], [0.36, 6, 0], [0.64, 6, 1], [0.76, 8, 0], [0.9, 5, 1]].forEach(([fx, w, lit]) => { const x = Math.round(W * fx); if (Math.abs(x - cx) > 26) house(x, H - 3 - (x % 3), w, lit); });
    // 가운데 정자
    c.r(cx - 16, H - 6, 32, 3, '#9a948a'); c.r(cx - 14, H - 7, 28, 1, '#b8b0a2');
    [-11, -4, 4, 11].forEach((d) => c.r(cx + d, H - 18, 2, 12, '#8a3a2a'));
    c.r(cx - 12, H - 10, 24, 1, '#b84a3a');
    roof(cx, H - 18, 16, 7, '#3f4a5a'); c.r(cx - 1, H - 27, 2, 2, '#2a2a30');
    [cx - 13, cx + 12].forEach((lx) => { c.r(lx, H - 17, 1, 2, '#2a2a30'); c.r(lx - 1, H - 15, 3, 3, '#e5484d', 'tw1'); c.glow(lx, H - 14, 4, '#ff9a6a', 0.7, 2); });
    pineT(cx - 26, H - 3, 22, false); pineT(cx + 27, H - 3, 18, true); pineT(4, H, 26, true); pineT(W - 5, H, 24, false);
    for (let i = 0; i < 3; i++) { const bx = Math.floor(W * (0.2 + R() * 0.6)), by = 8 + Math.floor(R() * 10); c.r(bx, by, 1, 1, '#3a3a40'); c.r(bx + 1, by + 1, 1, 1, '#3a3a40'); c.r(bx + 2, by, 1, 1, '#3a3a40'); }
    return c.done(Hpx);
  }

  // ================= 우주: 고리 행성과 우주 정거장 =================
  function space(Wpx) {
    const H = 70, Hpx = 130, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 41), R = c.R, cx = Math.floor(W / 2);
    c.grad('spsky', [[0, '#0b0b24', 0], [0.4, '#141038', 0.6], [1, '#0a0a1e', 0.92]]);
    c.glow(Math.floor(W * 0.3), 26, 26, '#a855f7', 0.35, 7); c.glow(Math.floor(W * 0.72), 22, 22, '#3b82f6', 0.35, 7);
    for (let i = 0; i < W / 2.5; i++) { const big = R() < 0.08, x = Math.floor(R() * W), y = Math.floor(R() * (H - 12)); const col = ['#ffffff', '#cfe0ff', '#ffe9c4'][i % 3]; if (big) { c.r(x, y - 1, 1, 3, col, 'tw' + (i % 3)); c.r(x - 1, y, 3, 1, col, 'tw' + (i % 3)); } else c.r(x, y, 1, 1, col, R() < 0.4 ? 'tw' + (i % 3) : ''); }
    // 고리 행성
    const px = Math.floor(W * 0.24), py = 30;
    c.ell(px, py, 13, 13, '#e08a5a'); c.ell(px - 3, py - 3, 9, 9, '#f0a874'); c.ell(px - 6, py - 6, 3, 3, '#ffd2b0');
    for (let k = -2; k <= 2; k++) c.r(px - 13, py + k * 3, 26, 1, k % 2 ? '#c96a44' : '#e89a6a');
    c.shape(px - 26, px + 26, py - 6, py + 6, (x, y) => { const d = ((x - px) / 24) ** 2 + ((y - py) / 4) ** 2; return d <= 1 && d >= 0.62 && !(y < py && ((x - px) / 13) ** 2 + ((y - py) / 13) ** 2 <= 1); }, '#f6d9a0');
    // 우주 정거장
    const sx = Math.floor(W * 0.68), sy = 24;
    c.add('<g class="float0">');
    c.r(sx - 14, sy, 28, 3, '#c9d2dc'); c.r(sx - 14, sy, 28, 1, '#ffffff'); c.ell(sx, sy + 1, 5, 5, '#e2e8ee'); c.r(sx - 2, sy - 1, 4, 2, '#5ad1ff', 'blink');
    [-22, 14].forEach((d) => { c.r(sx + d, sy - 4, 8, 11, '#2a4a8a'); for (let k = 0; k < 4; k++) c.r(sx + d, sy - 4 + k * 3, 8, 1, '#5a7ac8'); });
    c.add('</g>');
    // 달 표면 앞쪽
    c.ridge(H - 7, 3, 14, 6, 0.7, '#8a8a98');
    for (let i = 0; i < W / 14; i++) { const x = Math.floor(R() * W); c.ell(x, H - 3, 3, 1, '#6a6a78'); }
    c.add('<rect class="comet" x="0" y="10" width="8" height="1" fill="#ffffff"/>');
    return c.done(Hpx);
  }

  // ================= 바닷속: 산호초와 빛줄기 =================
  function ocean(Wpx) {
    const H = 70, Hpx = 130, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 55), R = c.R, cx = Math.floor(W / 2);
    c.grad('ocsky', [[0, '#3fb3e0', 0], [0.35, '#2a8ac8', 0.5], [1, '#16508a', 0.9]]);
    for (let i = 0; i < 7; i++) { const x = Math.floor(W * (0.08 + i * 0.14)); c.add('<polygon class="atmo ray" points="' + x + ',0 ' + (x + 5) + ',0 ' + (x + 16) + ',' + H + ' ' + (x + 8) + ',' + H + '" fill="#bff0ff" opacity=".2"/>'); }
    c.r(0, H - 6, W, 6, '#e8d29a'); for (let x = 0; x < W; x += 3) c.r(x, H - 6 - (x % 5 === 0 ? 1 : 0), 3, 1, '#f2e0b0');
    // 가라앉은 배 (가운데 주인공)
    c.add('<g opacity=".85">');
    for (let k = 0; k < 9; k++) c.r(cx - 18 + k, H - 6 - k, 36 - k * 2, 1, k % 2 ? '#6b4a34' : '#5a3d2a');
    c.r(cx - 2, H - 30, 2, 16, '#5a3d2a'); c.r(cx - 10, H - 28, 18, 1, '#5a3d2a'); c.r(cx + 4, H - 27, 8, 6, '#cfc0a0'); c.r(cx - 12, H - 13, 3, 3, '#2a1a10'); c.r(cx + 8, H - 12, 3, 3, '#2a1a10');
    c.add('</g>');
    // 산호
    const coral = (x, kind) => {
      if (kind === 0) { for (let b = -2; b <= 2; b++) for (let i = 0; i < 6 + Math.abs(b); i++) c.r(x + b * 2 + Math.round(Math.sin(i / 2 + b) * 0.8), H - 6 - i, 1, 1, '#ff7a9a'); }
      if (kind === 1) { c.ell(x, H - 8, 5, 3, '#f6a04a'); for (let i = -4; i <= 4; i += 2) c.r(x + i, H - 9, 1, 1, '#d9782a'); }
      if (kind === 2) { c.shape(x - 6, x + 6, H - 18, H - 6, (xx, yy) => ((xx - x) / 6) ** 2 + ((yy - (H - 6)) / 12) ** 2 <= 1 && (xx + yy) % 2 === 0, '#c96ad8'); }
      if (kind === 3) { c.add('<g class="kelp">'); for (let i = 0; i < 24; i++) c.r(x + Math.round(Math.sin(i / 3) * 1.5), H - 6 - i, 1, 1, '#3f9a5a'); c.add('</g>'); }
    };
    for (let x = 4; x < W - 4; x += 7 + Math.floor(R() * 9)) { if (Math.abs(x - cx) < 22) continue; coral(x, Math.floor(R() * 4)); }
    // 물고기 떼와 거북이
    c.add('<g class="school">'); for (let i = 0; i < 14; i++) { const fx = Math.floor(W * 0.15) + (i % 5) * 4 + Math.floor(i / 5) * 2, fy = 20 + Math.floor(i / 5) * 3 + (i % 2); c.r(fx, fy, 2, 1, '#ffe14b'); c.r(fx + 2, fy, 1, 1, '#f6a04a'); } c.add('</g>');
    const tx = Math.floor(W * 0.78), ty = 26; c.add('<g class="float1">'); c.ell(tx, ty, 5, 3, '#5a8a4a'); c.ell(tx - 1, ty - 1, 3, 2, '#7aaa5a'); c.r(tx + 5, ty - 1, 3, 2, '#8aba7a'); c.r(tx - 4, ty + 2, 2, 2, '#8aba7a'); c.r(tx + 3, ty + 2, 2, 2, '#8aba7a'); c.add('</g>');
    c.add('<g class="bubbles">'); for (let i = 0; i < W / 10; i++) c.r(Math.floor(R() * W), Math.floor(R() * H), 1, 1, '#d8f6ff'); c.add('</g>');
    return c.done(Hpx);
  }

  // ================= 캔디랜드: 과자 마을 =================
  function candy(Wpx) {
    const H = 64, Hpx = 112, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 61), R = c.R, cx = Math.floor(W / 2);
    c.grad('cdsky', [[0, '#ffd6ec', 0], [0.5, '#ffe0f0', 0.45], [1, '#d8f0ff', 0.6]]);
    [[0.15, 12], [0.5, 8], [0.82, 14]].forEach(([fx, y], i) => cloudBank(c, y + 4, ['#ffc4e0', '#ffe0f0', '#ffffff'], i + 5, 3, 5, Math.floor(W * fx) - 9, Math.floor(W * fx) + 9, true));
    c.ridge(H - 14, 7, 12, 5, 0.5, '#ffb3d1'); c.ridge(H - 8, 5, 9, 4, 1.9, '#b8f0d0');
    for (let x = 0; x < W; x += 5) c.ell(x, H - 9, 2, 2, ['#ff6fae', '#ffe14b', '#7ad0ff', '#b8f07a'][x % 4]);
    // 가운데 과자집
    c.r(cx - 12, H - 22, 24, 16, '#c98a4a'); c.r(cx - 12, H - 22, 24, 1, '#e0a870');
    for (let k = 0; k < 9; k++) c.r(cx - 15 + k, H - 22 - k, 30 - k * 2, 1, k % 2 ? '#ffffff' : '#ffd6ec');
    for (let i = 0; i < 6; i++) c.r(cx - 12 + i * 4, H - 22, 2, 2 + (i % 2), '#ffffff');
    c.r(cx - 3, H - 14, 6, 8, '#8a4a2a'); c.ell(cx, H - 14, 3, 2, '#8a4a2a'); c.r(cx - 9, H - 18, 4, 4, '#ffe9a0'); c.r(cx + 5, H - 18, 4, 4, '#ffe9a0');
    [[-8, '#ff6fae'], [-3, '#7ad0ff'], [3, '#ffe14b'], [8, '#b8f07a']].forEach(([d, col]) => c.r(cx + d, H - 27, 2, 2, col));
    // 막대사탕 나무와 지팡이 사탕
    const lolly = (x, h, col) => { c.r(x, H - 6 - h, 1, h, '#ffffff'); c.ell(x, H - 8 - h, 4, 4, col); c.ell(x - 1, H - 9 - h, 2, 2, '#ffffff'); };
    const cane = (x, h) => { for (let i = 0; i < h; i++) c.r(x, H - 6 - i, 2, 1, i % 4 < 2 ? '#e5484d' : '#ffffff'); c.r(x + 2, H - 6 - h, 2, 1, '#e5484d'); c.r(x + 3, H - 5 - h, 1, 2, '#ffffff'); };
    [[0.08, 12, '#ff6fae'], [0.2, 16, '#7ad0ff'], [0.32, 10, '#b8f07a'], [0.68, 14, '#ffe14b'], [0.8, 11, '#c9a6ff'], [0.92, 15, '#ff6fae']].forEach(([fx, h, col]) => lolly(Math.floor(W * fx), h, col));
    [0.26, 0.6, 0.74].forEach((fx, i) => cane(Math.floor(W * fx), 10 + i * 2));
    for (let i = 0; i < W / 8; i++) c.r(Math.floor(R() * W), Math.floor(R() * 30), 1, 1, ['#ff6fae', '#ffe14b', '#7ad0ff'][i % 3], 'petal p' + (i % 3));
    return c.done(Hpx);
  }


  // ================= 동화 왕국: 노을 진 언덕 위 파스텔 성, 회전목마, 대관람차, 불꽃놀이 =================
  function fairy(Wpx) {
    const H = 100, Hpx = 200, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 21), R = c.R, cx = Math.floor(W / 2), gl = H - 10;
    c.grad('fysky', [[0, '#5a4aa8', 0], [0.3, '#8f7ad8', 0.35], [0.62, '#ffb3c8', 0.55], [0.85, '#ffd9a8', 0.7], [1, '#ffe9c4', 0.8]]);
    for (let i = 0; i < W / 4; i++) c.r(Math.floor(R() * W), 1 + Math.floor(R() * 34), 1, 1, i % 5 ? '#ffffff' : '#ffe9a0', 'tw' + (i % 3));
    // 초승달
    const mx = Math.floor(W * 0.8); c.shape(mx - 6, mx + 6, 8, 20, (x, y) => ((x - mx) / 6) ** 2 + ((y - 14) / 6) ** 2 <= 1 && ((x - mx - 3) / 5) ** 2 + ((y - 12) / 5) ** 2 > 1, '#fff6d0'); c.glow(mx, 14, 10, '#fff6d0', 0.6, 4);
    // 희미한 무지개
    c.add('<g class="atmo" opacity=".14" shape-rendering="auto" filter="url(#gb2)">'); ['#ff8fa8', '#ffd27a', '#fff09a', '#9ee8a8', '#8fcfff', '#c6a2ff'].forEach((col, k) => c.add('<path d="M' + (cx - 95 + k * 3) + ' ' + gl + ' A' + (95 - k * 3) + ' ' + (78 - k * 3) + ' 0 0 1 ' + (cx + 95 - k * 3) + ' ' + gl + '" stroke="' + col + '" stroke-width="3" fill="none"/>')); c.add('</g>');
    // 먼 언덕 두 겹
    c.ridge(gl - 16, 10, 31, 13, 0.6, '#c9b8e8', 'atmo');
    c.ridge(gl - 7, 7, 21, 9, 2.1, '#a8d8b0');
    // 성이 앉은 언덕
    c.shape(cx - 70, cx + 70, gl - 24, H, (x, y) => y >= gl - 22 + ((x - cx) / 70) ** 2 * 22, '#8fcf98');
    c.shape(cx - 70, cx + 70, gl - 24, H, (x, y) => y >= gl - 22 + ((x - cx) / 70) ** 2 * 22 && y <= gl - 20 + ((x - cx) / 70) ** 2 * 22, '#b8eabc');
    // 꼬불꼬불 오르는 길
    for (let y = gl - 20; y < H; y++) { const x = cx + Math.round(Math.sin((y - gl) / 5) * 8 * (y - gl + 22) / 30); c.r(x - 2, y, 4 + Math.floor((y - gl + 20) / 8), 1, '#f6e2c0'); }
    // 성 그리기 도우미
    const WALL = '#fff7ee', WS = '#e8d6e8', WD = '#d4bfd8';
    const tower = (x, base, h, w, roof, flag) => {
      c.r(x - w, base - h, w * 2, h, WALL); c.r(x - w, base - h, 1, h, '#ffffff'); c.r(x + w - 1, base - h, 1, h, WS); c.r(x + w - 2, base - h, 1, h, WD);
      for (let y = base - h + 4; y < base - 3; y += 7) { c.r(x - 1, y, 2, 3, '#ffd77a', 'win'); c.r(x - 1, y, 2, 1, '#ffeec0'); }
      c.r(x - w - 1, base - h - 1, w * 2 + 2, 2, WS);
      const rh = Math.round(w * 2.6);
      for (let k = 0; k < rh; k++) { const ww = Math.max(0, Math.round((w + 1) * (1 - k / rh))); c.r(x - ww, base - h - 1 - k, ww * 2, 1, roof[0]); c.r(x - ww, base - h - 1 - k, Math.max(1, Math.round(ww * 0.5)), 1, roof[1]); }
      c.r(x, base - h - rh - 4, 1, 4, '#e8b923');
      if (flag) c.add('<g class="pennant" style="transform-origin:' + (x + 1) + 'px ' + (base - h - rh - 4) + 'px"><polygon points="' + (x + 1) + ',' + (base - h - rh - 4) + ' ' + (x + 7) + ',' + (base - h - rh - 3) + ' ' + (x + 1) + ',' + (base - h - rh - 1) + '" fill="' + flag + '"/></g>');
    };
    const cb = gl - 22;
    // 뒷줄 탑 (조금 어둡게 보이도록 먼저)
    tower(cx - 22, cb - 6, 30, 3, ['#9fc8f2', '#c8e2ff'], '#ff8fb8');
    tower(cx + 25, cb - 6, 34, 3, ['#f2a8c8', '#ffd0e4'], '#8fd8ff');
    // 본관과 성벽
    c.r(cx - 30, cb - 20, 60, 20, WALL); c.r(cx - 30, cb - 20, 60, 1, '#ffffff'); c.r(cx + 22, cb - 20, 8, 20, WS);
    for (let x = cx - 30; x < cx + 30; x += 4) c.r(x, cb - 23, 2, 3, WALL);
    for (let x = cx - 26; x < cx + 26; x += 8) if (Math.abs(x - cx) > 8) { c.r(x, cb - 15, 3, 5, '#ffd77a', 'win'); c.r(x, cb - 15, 3, 1, '#fff0c8'); c.r(x + 1, cb - 16, 1, 1, '#ffd77a'); }
    // 아치문, 하트 장미창
    c.shape(cx - 6, cx + 6, cb - 14, cb, (x, y) => y >= cb - 9 || ((x - cx) / 6) ** 2 + ((y - (cb - 9)) / 5) ** 2 <= 1, '#b88a6a');
    c.r(cx - 5, cb - 8, 10, 8, '#8a5e44'); c.r(cx, cb - 8, 1, 8, '#6e4834'); c.r(cx - 3, cb - 4, 1, 1, '#ffd77a'); c.r(cx + 2, cb - 4, 1, 1, '#ffd77a');
    // 가운데 큰 탑 + 시계
    tower(cx - 2, cb - 20, 26, 6, ['#b6a2f0', '#dcd0ff'], '#ffd23f');
    c.ell(cx - 2, cb - 36, 4, 4, '#ffffff'); c.ell(cx - 2, cb - 36, 3, 3, '#fff4d6'); c.r(cx - 2, cb - 39, 1, 3, '#6a4a8a'); c.r(cx - 2, cb - 36, 3, 1, '#6a4a8a');
    c.shape(cx - 5, cx + 1, cb - 30, cb - 26, (x, y) => { const dx = x - (cx - 2), dy = y - (cb - 28); return (Math.abs(dx) + Math.max(0, dy) * 1.4 <= 2.5) && !(dy < -1 && dx === 0); }, '#ff8fb8', 'win');
    // 앞줄 탑 (높이도 지붕 색도 제각각)
    tower(cx - 36, cb, 28, 5, ['#8fd8c8', '#c4f2e6'], '#ffd23f');
    tower(cx + 37, cb, 22, 5, ['#9fc8f2', '#d0e6ff'], '#ff8fb8');
    tower(cx - 47, cb + 4, 14, 3, ['#f2a8c8', '#ffd6e8'], null);
    tower(cx + 49, cb + 5, 12, 3, ['#b6a2f0', '#e0d6ff'], '#8fd8ff');
    // 덩굴과 꽃
    for (let i = 0; i < 26; i++) { const x = cx - 40 + Math.floor(R() * 82), y = cb - Math.floor(R() * 10); c.r(x, y, 1, 1, i % 3 ? '#7fbf7a' : '#ff9cc4'); }
    c.glow(cx, cb - 26, 36, '#fff0d8', 0.35, 7);
    if (root.EB_SIDES) root.EB_SIDES.fairy(c, cx);
    // 열기구 (둥실둥실)
    [[0.18, 22, '#ff8fb8', '#fff0f6', 0], [0.33, 12, '#8fd8ff', '#e6f6ff', 1], [0.67, 26, '#ffd23f', '#fff6d0', 0]].forEach(([fx2, y, a, b, k]) => { const x = Math.round(W * fx2); c.add('<g class="float' + k + '">'); c.ell(x, y, 5, 6, a); for (let i = -4; i <= 4; i += 3) c.r(x + i, y - 5, 1, 10, b); c.r(x - 2, y + 7, 1, 3, '#8a6a4a'); c.r(x + 2, y + 7, 1, 3, '#8a6a4a'); c.r(x - 2, y + 10, 5, 3, '#c89a6a'); c.add('</g>'); });
    // 밤하늘 불꽃놀이 (번갈아 터져요)
    c.add('<g shape-rendering="auto">');
    [[0.28, 14, '#ffb3d6'], [0.58, 9, '#ffe9a0'], [0.42, 20, '#b8f0ff'], [0.9, 24, '#d6c0ff']].forEach(([fx2, y, col], k) => { const x = Math.round(W * fx2); c.add('<g class="fw f' + k + '" style="transform-origin:' + x + 'px ' + y + 'px">'); for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; c.add('<circle cx="' + (x + Math.cos(a) * 7).toFixed(1) + '" cy="' + (y + Math.sin(a) * 7).toFixed(1) + '" r=".8" fill="' + col + '"/><circle cx="' + (x + Math.cos(a) * 4).toFixed(1) + '" cy="' + (y + Math.sin(a) * 4).toFixed(1) + '" r=".5" fill="#ffffff"/>'); } c.add('</g>'); });
    c.add('</g>');
    // 소원 등불이 천천히 떠올라요
    for (let i = 0; i < 8; i++) { const x = Math.floor(R() * W); c.add('<g class="lantern l' + (i % 4) + '">'); c.r(x, H - 20 - (i % 3) * 8, 2, 3, '#ffc86a'); c.r(x, H - 20 - (i % 3) * 8, 2, 1, '#fff0c0'); c.add('</g>'); }
    // 앞쪽 꽃 덤불
    for (let x = 0; x < W; x += 3 + Math.floor(R() * 4)) { const h = 2 + Math.floor(R() * 4); c.r(x, H - h, 2, h, '#6fbf72'); if (R() < 0.5) c.r(x, H - h - 1, 1, 1, ['#ff9cc4', '#ffffff', '#ffd23f', '#c6a2ff'][Math.floor(R() * 4)]); }
    return c.done(Hpx, 'hero');
  }
  const HERO = { kingdom, worldtree, cyber, hanok, space, ocean, candy, fairy };
  const base = root.EB_SCENE;
  root.EB_SCENE = (name, Wpx) => (HERO[name] ? HERO[name](Wpx) : base ? base(name, Wpx) : '');

  // ================= 땅 그림 (꽃길, 네온 길, 한옥 마당 등) =================
  function groundSvg(name, Wpx) {
    const H = 9, u = 2, W = Math.ceil(Wpx / u) + 1, c = canvas(W, H, name.length * 31), R = c.R;
    if (name === 'flower') {
      c.r(0, 3, W, 6, '#5fae4e'); c.r(0, 3, W, 1, '#7fcc6a');
      c.r(0, 5, W, 3, '#c9a77a'); c.r(0, 5, W, 1, '#dcc09a');
      for (let x = 0; x < W; x += 2 + Math.floor(R() * 3)) { c.r(x, 2 - Math.floor(R() * 2), 1, 2, '#4f9f45'); }
      const pet = ['#ff7aa8', '#ffd23f', '#ffffff', '#c59bff', '#ff9a5a', '#7ad0ff'];
      for (let x = 1; x < W; x += 3 + Math.floor(R() * 4)) {
        const col = pet[Math.floor(R() * pet.length)], y = R() < 0.5 ? 1 : 8 - Math.floor(R() * 1), big = R() < 0.35;
        if (big) { c.r(x - 1, y, 3, 1, col); c.r(x, y - 1, 1, 3, col); c.r(x, y, 1, 1, '#ffe14b'); } else { c.r(x, y, 1, 1, col); }
      }
      for (let x = 2; x < W; x += 9 + Math.floor(R() * 8)) c.r(x, 6, 2, 1, '#b08a5a');
    } else if (name === 'neon') {
      c.r(0, 0, W, H, '#141026'); c.r(0, 0, W, 1, '#ff3fa4');
      for (let x = 0; x < W; x += 8) c.r(x, 1, 1, H, '#2a2050');
      c.r(0, 5, W, 1, '#3ff0ff', 'flick');
      for (let i = 0; i < W / 18; i++) { const x = Math.floor(R() * W); c.r(x, 3, 4, 1, '#ff3fa4', 'atmo'); }
    } else if (name === 'yard') {
      c.r(0, 0, W, H, '#cfc6b4'); c.r(0, 0, W, 1, '#7a9a5a');
      for (let y = 1; y < H; y += 3) for (let x = (y % 2) * 3; x < W;) { const w = 3 + Math.floor(R() * 4); c.r(x, y, w - 1, 2, R() < 0.5 ? '#b8b0a0' : '#d9d2c2'); x += w; }
      for (let x = 0; x < W; x += 5 + Math.floor(R() * 6)) c.r(x, 0, 1, 1, '#9ac27a');
    } else if (name === 'moon') {
      c.r(0, 0, W, H, '#8a8a98'); c.r(0, 0, W, 1, '#b8b8c6');
      for (let i = 0; i < W / 10; i++) { const x = Math.floor(R() * W); c.r(x, 3 + Math.floor(R() * 3), 3, 1, '#6a6a78'); c.r(x + 1, 4 + Math.floor(R() * 3), 1, 1, '#a8a8b6'); }
    } else if (name === 'seabed') {
      c.r(0, 0, W, H, '#e8d29a'); c.r(0, 0, W, 1, '#f6e6b8');
      for (let x = 2; x < W; x += 6 + Math.floor(R() * 10)) { const k = Math.floor(R() * 3); if (k === 0) { c.r(x, 2, 3, 1, '#ff9a7a'); c.r(x + 1, 1, 1, 3, '#ff9a7a'); } else if (k === 1) c.r(x, 2, 2, 1, '#ffffff'); else { c.r(x, 0, 1, 2, '#3f9a5a'); c.r(x + 1, 0, 1, 1, '#3f9a5a'); } }
    } else if (name === 'candy') {
      c.r(0, 0, W, H, '#7a4a2a'); c.r(0, 0, W, 2, '#ffd6ec');
      for (let x = 0; x < W; x += 3 + Math.floor(R() * 3)) c.r(x, 2, 2, 1 + Math.floor(R() * 2), '#ffd6ec');
      for (let i = 0; i < W / 3; i++) c.r(Math.floor(R() * W), 4 + Math.floor(R() * 4), 1, 1, ['#ff6fae', '#ffe14b', '#7ad0ff', '#b8f07a', '#ffffff'][i % 5]);
    } else if (name === 'starlit') {
      c.r(0, 0, W, H, '#1e1a4a'); c.r(0, 0, W, 1, '#7a6ad8');
      for (let i = 0; i < W / 4; i++) c.r(Math.floor(R() * W), 1 + Math.floor(R() * 7), 1, 1, i % 3 ? '#ffffff' : '#ffe14b', 'tw' + (i % 3));
    } else if (name === 'stones') {
      c.r(0, 0, W, H, '#6cbf58'); for (let x = 1; x < W; x += 7) { c.ell(x + 2, 4, 3, 2, '#d9d2c2'); c.r(x, 3, 2, 1, '#efe8da'); }
    } else if (name === 'fairy') {
      c.r(0, 0, W, H, '#f2dcc8'); c.r(0, 0, W, 2, '#8fcf98'); c.r(0, 1, W, 1, '#b8eabc');
      for (let y = 3; y < H; y += 2) for (let x = (y % 4) ? 0 : 2; x < W; x += 4) c.r(x, y, 3, 1, ['#fbe9da', '#ead0ee', '#d8eaf6', '#fff0d0'][(x * 3 + y) % 4]);
      for (let x = 1; x < W; x += 2 + Math.floor(R() * 3)) c.r(x, 0, 1, 1, ['#ff9cc4', '#ffffff', '#ffd23f', '#c6a2ff', '#8fd8ff'][Math.floor(R() * 5)]);
      for (let i = 0; i < W / 16; i++) c.r(Math.floor(R() * W), 3 + Math.floor(R() * 5), 1, 1, '#ffffff', 'tw' + (i % 3));
    } else return '';
    return c.done(18);
  }
  root.EB_GROUND = groundSvg;
  root.EB_SCN = { rng, canvas, unitsFor, cloudBank, HERO };
})(typeof window !== 'undefined' ? window : globalThis);
