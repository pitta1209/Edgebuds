// 방 배경 그림: 화면 폭에 맞춰 픽셀 풍경을 그려요 (언덕, 도시, 숲, 바다, 밤하늘, 황금 왕국)
(function (root) {
  const U = 3;   // 한 칸 = 3px
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // 배경 높이(px): 가구 나무 두 개쯤. 세계수만 조금 더 커요
  const TARGET = { hills: 84, forest: 84, city: 90, sea: 72, sky: 110, kingdom: 96, worldtree: 200 };
  function scene(name, Wpx) {
    const H = name === 'sky' ? 60 : name === 'kingdom' ? 74 : name === 'worldtree' ? 96 : 44;
    const Hpx = TARGET[name] || 84, u = Hpx / H;
    const W = Math.ceil(Wpx / u) + 1;
    const R = rng(name.length * 977 + 13);
    let out = '';
    const r = (x, y, w, h, c, cls) => { out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (cls ? ' class="' + cls + '"' : '') + '/>'; };
    const col = (x, top, c) => r(x, top, 1, H - top, c);
    const cloud = (x, y, s) => { r(x + s, y, s * 3, s, '#ffffff'); r(x, y + s, s * 5, s, '#ffffff'); r(x + s, y + s * 2, s * 4, s, '#eef4fb'); };
    const pine = (x, base, h, dark, light) => {
      for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round((i + 1) * 0.55)); r(x - w, base - h + i, w * 2 + 1, 1, i % 3 === 2 ? light : dark); }
      r(x, base, 1, 2, '#5c3d2e');
    };
    const tree = (x, base) => { r(x, base - 3, 1, 3, '#7a5230'); r(x - 2, base - 7, 5, 4, '#4f9f45'); r(x - 1, base - 8, 3, 1, '#4f9f45'); r(x - 1, base - 6, 1, 1, '#7fcc6a'); };

    if (name === 'hills') {
      for (let i = 0; i < Math.max(3, W / 60); i++) cloud(Math.floor(R() * W), 2 + Math.floor(R() * 8), 2);
      for (let x = 0; x < W; x++) col(x, Math.round(H - 18 - 6 * Math.sin(x / 17) - 3 * Math.sin(x / 6.3)), '#a6db86');
      for (let x = 0; x < W; x++) col(x, Math.round(H - 10 - 4 * Math.sin(x / 11 + 2) - 2 * Math.sin(x / 4.1)), '#71c25c');
      for (let x = 0; x < W; x += 9 + Math.floor(R() * 14)) { const top = Math.round(H - 10 - 4 * Math.sin(x / 11 + 2) - 2 * Math.sin(x / 4.1)); if (R() < 0.45) tree(x, top + 1); }
      for (let i = 0; i < W / 4; i++) { const x = Math.floor(R() * W), y = H - 1 - Math.floor(R() * 7); r(x, y, 1, 1, ['#f48fb1', '#ffd23f', '#ffffff', '#c59bff'][i % 4]); }
    } else if (name === 'forest') {
      for (let x = -2; x < W; x += 3 + Math.floor(R() * 3)) pine(x, H - 6, 12 + Math.floor(R() * 10), '#4d8a62', '#5f9c73');
      for (let x = 0; x < W; x += 5 + Math.floor(R() * 5)) pine(x, H - 1, 16 + Math.floor(R() * 14), '#2e6b45', '#3f8a5a');
      for (let i = 0; i < W / 10; i++) { const x = Math.floor(R() * W); r(x, H - 2, 2, 1, '#e5484d'); r(x, H - 1, 1, 1, '#f6ecd8'); }
    } else if (name === 'city') {
      for (let x = 0; x < W;) { const w = 5 + Math.floor(R() * 9), h = 10 + Math.floor(R() * 14); r(x, H - h, w, h, '#b6c2d4'); x += w + 1; }
      for (let x = 0; x < W;) {
        const w = 6 + Math.floor(R() * 10), h = 14 + Math.floor(R() * 22), c = ['#6f7f98', '#7d8aa6', '#8a7f9c', '#68869a'][Math.floor(R() * 4)];
        r(x, H - h, w, h, c);
        r(x, H - h, w, 1, '#56647a');
        if (R() < 0.35) r(x + Math.floor(w / 2), H - h - 4, 1, 4, '#56647a');
        if (R() < 0.25) r(x + 1, H - h - 2, 3, 2, '#56647a');
        for (let wy = H - h + 2; wy < H - 2; wy += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) r(wx, wy, 1, 1, R() < 0.35 ? '#ffe28a' : '#4b566a', R() < 0.08 ? 'blink' : '');
        x += w + 1 + Math.floor(R() * 2);
      }
    } else if (name === 'sea') {
      r(0, H - 16, W, 16, '#3a95d0');
      r(0, H - 16, W, 1, '#8fd3ff');
      const ix = Math.floor(W * 0.7);
      r(ix - 6, H - 19, 13, 3, '#e8c375'); r(ix - 4, H - 20, 9, 1, '#e8c375');
      r(ix, H - 28, 1, 8, '#7a5230'); r(ix - 3, H - 29, 3, 1, '#4f9f45'); r(ix + 1, H - 29, 3, 1, '#4f9f45'); r(ix - 1, H - 30, 3, 1, '#4f9f45');
      out += '<g class="waves">';
      for (let y = H - 14; y < H; y += 3) for (let x = (y % 6); x < W + 12; x += 9 + Math.floor(R() * 6)) r(x, y, 3, 1, '#8fd3ff');
      out += '</g>';
      const bx = Math.floor(W * 0.25);
      out += '<g class="boat">'; r(bx, H - 18, 9, 2, '#8b5a3c'); r(bx + 1, H - 16, 7, 1, '#6b4429'); r(bx + 4, H - 28, 1, 10, '#5c3d2e'); r(bx + 5, H - 27, 4, 7, '#ffffff'); r(bx + 5, H - 21, 4, 1, '#e5484d'); out += '</g>';
      for (let i = 0; i < Math.max(2, W / 80); i++) cloud(Math.floor(R() * W), 2 + Math.floor(R() * 8), 2);
    } else if (name === 'sky') {
      out += '<defs><linearGradient id="ebnight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1238" stop-opacity="0"/><stop offset=".35" stop-color="#121848" stop-opacity=".75"/><stop offset="1" stop-color="#0b0f30" stop-opacity=".95"/></linearGradient></defs>';
      r(0, 0, W, H, 'url(#ebnight)', 'atmo');
      for (let i = 0; i < W / 3; i++) {
        const x = Math.floor(R() * W), y = 8 + Math.floor(R() * (H - 22)), big = R() < 0.12;
        const c = R() < 0.2 ? '#ffe9a8' : '#ffffff';
        if (big) { r(x, y - 1, 1, 3, c, 'tw' + (i % 3)); r(x - 1, y, 3, 1, c, 'tw' + (i % 3)); } else r(x, y, 1, 1, c, R() < 0.5 ? 'tw' + (i % 3) : '');
      }
      const mx = Math.floor(W * 0.82);
      // 초승달: 큰 원에서 옆으로 비킨 원을 빼요
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        if (x * x + y * y <= 36 && (x - 3) * (x - 3) + (y + 1) * (y + 1) > 26) r(mx + x, 18 + y, 1, 1, (x + y) % 5 === 0 ? '#f3e7b0' : '#fff6cf');
      }
      r(mx - 9, 16, 1, 1, '#fff6cf', 'tw1'); r(mx + 8, 26, 1, 1, '#fff6cf', 'tw2');
      out += '<g class="shoot"><rect x="' + Math.floor(W * 0.3) + '" y="10" width="6" height="1" fill="#ffffff"/><rect x="' + (Math.floor(W * 0.3) + 6) + '" y="10" width="1" height="1" fill="#fff6b0"/></g>';
      for (let x = 0; x < W; x++) col(x, Math.round(H - 7 - 4 * Math.sin(x / 13) - 2 * Math.sin(x / 5)), '#0a0d26');
      for (let x = 4; x < W; x += 14 + Math.floor(R() * 20)) { if (R() < 0.5) { r(x, H - 14, 3, 3, '#0a0d26'); r(x + 1, H - 13, 1, 1, '#ffd23f', 'blink'); } }
    } else if (name === 'kingdom') {
      // 구름 위에 떠 있는 황금 도시
      const ell = (cx, cy, rx, ry, c, cut) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1 && (!cut || y <= 0)) r(cx + x, cy + y, 1, 1, c); };
      const puff = (x, y, w, c1, c2) => { for (let k = 0; k < w; k += 4) { const rr = 3 + Math.floor(R() * 3); ell(x + k, y - Math.floor(rr / 2), rr, rr - 1, c1, true); } r(x - 3, y, w + 6, 3, c1); r(x - 3, y + 2, w + 6, 1, c2); };
      out += '<defs><linearGradient id="ebgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4" stop-opacity="0"/><stop offset="1" stop-color="#ffe7a0" stop-opacity=".55"/></linearGradient></defs>';
      r(0, 0, W, H, 'url(#ebgold)', 'atmo');
      for (let x = 8; x < W; x += 50 + Math.floor(R() * 30)) out += '<polygon class="ray" points="' + x + ',0 ' + (x + 6) + ',0 ' + (x + 22) + ',' + H + ' ' + (x + 12) + ',' + H + '" fill="#fff6cf" opacity=".35"/>';
      // 무지개 (도시 뒤로 크게)
      const rcx = Math.floor(W * (0.3 + R() * 0.4)), rcy = H - 10;
      ['#ff8a8a', '#ffc27a', '#fff09a', '#9ee6a0', '#8fd3ff', '#b9a6ff'].forEach((c, k) => { const rad = 46 - k * 2; for (let a = 0; a <= 180; a += 0.6) { const t = a * Math.PI / 180; r(rcx + Math.round(Math.cos(t) * rad * 1.6), rcy - Math.round(Math.sin(t) * rad), 1, 2, c, 'rbow'); } });
      puff(-2, H - 12, W + 4, '#fbf1d8', '#efdcae');
      const tower = (x, base, h, w, roof) => {
        r(x, base - h, w, h, '#e8b923'); r(x, base - h, 1, h, '#ffd23f'); r(x + w - 1, base - h, 1, h, '#b8860b');
        for (let wy = base - h + 3; wy < base - 2; wy += 4) { const lit = R() < 0.45; r(x + Math.floor(w / 2), wy, 1, 2, lit ? '#fff2a8' : '#c9962a', lit ? (R() < 0.2 ? 'blink' : '') : 'win'); }
        if (roof === 'spire') { for (let i = 0; i < w + 1; i++) r(x + Math.floor(i / 2), base - h - 1 - i, Math.max(1, w - i), 1, i % 2 ? '#ffffff' : '#f5e6b0'); r(x + Math.floor(w / 2), base - h - w - 4, 1, 3, '#b8860b'); r(x + Math.floor(w / 2) + 1, base - h - w - 4, 2, 1, '#e5484d', 'flag'); }
        else if (roof === 'dome') { ell(x + Math.floor(w / 2), base - h, Math.ceil(w / 2), Math.ceil(w / 2) + 1, '#ffd23f', true); r(x + Math.floor(w / 2), base - h - Math.ceil(w / 2) - 3, 1, 2, '#fff6cf'); }
        else { for (let i = 0; i < w; i += 2) r(x + i, base - h - 1, 1, 1, '#e8b923'); }
      };
      const island = (cx, base) => {
        const ww = 22 + Math.floor(R() * 14);
        const x0 = cx - Math.floor(ww / 2);
        // 도시
        r(x0 + 1, base - 5, ww - 2, 5, '#d9a91c');
        for (let i = 0; i < ww - 2; i += 2) r(x0 + 1 + i, base - 6, 1, 1, '#d9a91c');
        const plan = [['spire', 4, 14], ['dome', 7, 9], ['flat', 5, 7], ['spire', 3, 18], ['dome', 6, 11], ['spire', 4, 12]];
        let x = x0 + 1 + Math.floor(R() * 2);
        for (let k = 0; x < x0 + ww - 4 && k < 8; k++) { const [rf, w, h] = plan[Math.floor(R() * plan.length)]; tower(x, base - 4, h + Math.floor(R() * 6), w, rf); x += w + Math.floor(R() * 2); }
        // 아래쪽 바위와 구름
        for (let y = 0; y < 6; y++) r(x0 + 2 + y, base + y, ww - 4 - y * 2, 1, y < 2 ? '#c9a24a' : '#a8843a');
        puff(x0 - 2, base + 2, ww + 4, '#ffffff', '#f2e6c4');
        return [x0, ww];
      };
      const isl = [];
      for (let cx = 20 + Math.floor(R() * 20); cx < W - 10; cx += 60 + Math.floor(R() * 50)) isl.push([cx, H - 24 - Math.floor(R() * 14)]);
      isl.forEach(([cx, b], k) => {
        const [x0, ww] = island(cx, b);
        const nx = isl[k + 1];
        if (nx && R() < 0.7) { const ax = x0 + ww, bx = nx[0] - 14, y0 = Math.min(b, nx[1]) - 3; for (let x = ax; x < bx; x++) { const t = (x - ax) / Math.max(1, bx - ax); r(x, y0 + Math.round(Math.sin(t * Math.PI) * 3), 1, 1, '#b8860b'); if (x % 4 === 0) r(x, y0 + Math.round(Math.sin(t * Math.PI) * 3) - 2, 1, 2, '#d9a91c'); } }
      });
      puff(-2, H - 4, W + 4, '#ffffff', '#f4ead0');
      for (let i = 0; i < W / 5; i++) { const x = Math.floor(R() * W), y = 2 + Math.floor(R() * (H - 14)); if (R() < 0.2) { r(x, y - 1, 1, 3, '#fff6b0', 'tw' + (i % 3)); r(x - 1, y, 3, 1, '#fff6b0', 'tw' + (i % 3)); } else r(x, y, 1, 1, '#ffe27a', 'tw' + (i % 3)); }
      for (let i = 0; i < 3; i++) { const bx = Math.floor(R() * W), by = 4 + Math.floor(R() * 10); r(bx, by, 1, 1, '#8a6d2a'); r(bx + 1, by + 1, 1, 1, '#8a6d2a'); r(bx + 2, by, 1, 1, '#8a6d2a'); }
    } else if (name === 'worldtree') {
      // 신화: 세계수의 숲. 파스텔 노을, 번지는 빛, 벚꽃 같은 세계수, 등나무 빛줄기, 물에 비친 그림자, 떠오르는 빛 방울
      const ell = (cx, cy, rx, ry, c, cls) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) r(cx + x, cy + y, 1, 1, c, cls); };
      const circ = (cx, cy, rr, c, op) => { out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" fill="' + c + '" opacity="' + op + '"/>'; };
      out += '<defs><linearGradient id="ebdream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b8ff" stop-opacity="0"/><stop offset=".35" stop-color="#d9c2ff" stop-opacity=".45"/><stop offset=".65" stop-color="#ffc9e3" stop-opacity=".6"/><stop offset="1" stop-color="#b6f0ea" stop-opacity=".75"/></linearGradient>' +
        '<filter id="ebblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter><filter id="ebsoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter></defs>';
      r(0, 0, W, H, 'url(#ebdream)', 'atmo');
      const tx = Math.floor(W / 2), wl = H - 12;   // 나무 위치, 물가 높이
      // 번지는 빛 (뒤쪽 보케)
      out += '<g class="atmo" filter="url(#ebblur)" shape-rendering="auto">';
      circ(tx, wl - 50, 34, '#fff1fa', 0.9); circ(tx - 26, wl - 40, 20, '#ffd1ea', 0.7); circ(tx + 28, wl - 42, 22, '#d6c8ff', 0.7); circ(tx, wl - 30, 26, '#c8fff4', 0.45);
      for (let i = 0; i < W / 25; i++) circ(Math.floor(R() * W), 6 + Math.floor(R() * (H - 30)), 2 + Math.floor(R() * 5), ['#fff6c8', '#ffd1ea', '#c8fff4', '#e2d6ff'][i % 4], 0.55);
      // 파스텔 오로라
      [['#c8fff4', 16, 0], ['#ffd1ea', 22, 2], ['#e2d6ff', 12, 4]].forEach(([c, y0, ph], k) => { let d = 'M0 ' + y0; for (let x = 0; x <= W; x += 6) d += ' L' + x + ' ' + (y0 + 4 * Math.sin(x / 26 + ph)); out += '<path class="aur' + k + '" d="' + d + '" stroke="' + c + '" stroke-width="5" fill="none" opacity=".7"/>'; });
      out += '</g>';
      // 먼 떠 있는 섬 실루엣
      for (let i = 0; i < Math.max(2, W / 90); i++) {
        const ix = Math.floor(W * (0.08 + R() * 0.84)); if (Math.abs(ix - tx) < 45) continue;
        const iy = 14 + Math.floor(R() * 16), w = 6 + Math.floor(R() * 6);
        out += '<g class="float' + (i % 2) + '" opacity=".8">';
        r(ix - w, iy, w * 2, 1, '#bfa8f0'); for (let y = 1; y < 4; y++) r(ix - w + y * 2, iy + y, (w - y * 2) * 2, 1, '#cbb8f5');
        r(ix - 1, iy - 4, 1, 4, '#bfa8f0'); ell(ix - 1, iy - 5, 3, 2, '#f7c8e0'); r(ix + w - 2, iy + 1, 1, 5, '#e6f8ff', 'tw2');
        out += '</g>';
      }
      // 먼 숲 실루엣
      for (let x = 0; x < W; x++) col(x, Math.round(wl - 8 - 3 * Math.abs(Math.sin(x / 7)) - 2 * Math.sin(x / 3.3)), '#c3b3ec');
      // 물 (거울처럼)
      r(0, wl, W, H - wl, '#bfeff0');
      for (let y = wl + 1; y < H; y += 2) for (let x = (y * 7) % 11; x < W; x += 9 + Math.floor(R() * 9)) r(x, y, 2 + Math.floor(R() * 3), 1, '#ecfffd', 'shim');
      // 세계수
      const T = (dx, dy, w, h, c, cls) => r(tx + dx, wl + dy, w, h, c, cls);
      const tree = (flip) => {
        const sy = flip ? -1 : 1, o = flip ? 1 : 0;
        const P = (dx, dy, w, h, c, cls) => (flip ? r(tx + dx, wl - dy + o - h + 1 + 2 * 0, w, h, c, cls) : T(dx, dy, w, h, c, cls));
        // 뿌리
        for (let k = -1; k <= 1; k += 2) for (let i = 0; i < 14; i++) P(k * (4 + i) - (k < 0 ? 1 : 0), -Math.round(3 * Math.exp(-i / 5)), 1, Math.round(3 * Math.exp(-i / 5)) + 1, '#9a86c4');
        // 줄기
        for (let y = 1; y < 40; y++) { const w = Math.round(6 - y * 0.08), sx = Math.round(1.5 * Math.sin(y / 8)); P(-w + sx, -y, w * 2, 1, '#a994d6'); P(-w + sx, -y, 1, 1, '#d8ccf5'); P(w + sx - 1, -y, 1, 1, '#7f6cb0'); if (y % 6 === 2) P(sx - 1, -y, 2, 1, '#c8fff4', 'tw0'); }
        [[-1, 30, 16], [1, 33, 17], [-1, 38, 11], [1, 39, 12]].forEach(([d, y0, len]) => { for (let i = 0; i < len; i++) P(d * (3 + i), -y0 - Math.round(i * 0.5), 1, 1, '#a994d6'); });
        // 꽃구름 잎
        const cl = [[0, -54, 22, 11], [-19, -46, 15, 8], [19, -47, 15, 8], [-30, -40, 10, 6], [30, -41, 10, 6], [-9, -62, 13, 7], [10, -63, 13, 7], [0, -69, 9, 5]];
        const E = (cx, cy, rx, ry, c, cls) => { for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) if ((xx * xx) / (rx * rx) + (yy * yy) / (ry * ry) <= 1) P(cx + xx, cy + yy, 1, 1, c, cls); };
        cl.forEach(([dx, dy, rx, ry]) => E(dx, dy, rx, ry, '#f4a8cc'));
        cl.forEach(([dx, dy, rx, ry]) => E(dx - 1, dy - 1, rx - 3, ry - 2, '#ffc4de'));
        cl.forEach(([dx, dy, rx, ry]) => E(dx - 3, dy - 3, Math.max(2, rx - 9), Math.max(1, ry - 5), '#ffe3f0'));
        if (!flip) {
          for (let i = 0; i < 70; i++) { const [dx, dy, rx, ry] = cl[i % cl.length]; const a = R() * Math.PI * 2, rr = Math.sqrt(R()); T(dx + Math.round(Math.cos(a) * rx * rr), dy + Math.round(Math.sin(a) * ry * rr), 1, 1, ['#ffffff', '#fff3a8', '#c8fff4', '#e2d6ff'][i % 4], 'tw' + (i % 3)); }
          // 등나무 빛줄기
          for (let i = 0; i < 12; i++) { const vx = -28 + Math.floor(R() * 56), vy = -44 + Math.floor(R() * 6), len = 4 + Math.floor(R() * 9); for (let k = 0; k < len; k++) T(vx, vy + k, 1, 1, k % 2 ? '#d6c4ff' : '#bfa8f0'); T(vx, vy + len, 1, 1, '#fff6c8', 'tw' + (i % 3)); }
        }
      };
      out += '<g opacity=".35" class="refl">'; tree(true); out += '</g>';
      tree(false);
      // 물가 꽃과 수정
      for (let i = 0; i < W / 5; i++) { const x = Math.floor(R() * W); if (Math.abs(x - tx) < 8) continue; r(x, wl - 1, 1, 1, ['#ffd1ea', '#fff3a8', '#c8fff4', '#e2d6ff'][i % 4], 'tw' + (i % 3)); }
      for (let x = 6; x < W; x += 34 + Math.floor(R() * 40)) { if (Math.abs(x - tx) < 30) continue; r(x, wl - 4, 1, 4, '#d8f6ff'); r(x + 1, wl - 6, 1, 6, '#f1fbff'); r(x + 2, wl - 3, 1, 3, '#bfe6f5'); }
      // 물안개
      out += '<g filter="url(#ebblur)" shape-rendering="auto"><rect x="0" y="' + (wl - 3) + '" width="' + W + '" height="5" fill="#ffffff" opacity=".55" class="mist"/></g>';
      // 떠오르는 빛 방울과 꽃잎
      out += '<g filter="url(#ebsoft)" shape-rendering="auto">';
      for (let i = 0; i < W / 9; i++) out += '<circle class="orb o' + (i % 4) + '" cx="' + Math.floor(R() * W) + '" cy="' + (wl - 2 - Math.floor(R() * 20)) + '" r="' + (0.7 + R() * 0.9).toFixed(1) + '" fill="' + ['#fff6c8', '#ffffff', '#c8fff4', '#ffd1ea'][i % 4] + '"/>';
      out += '</g>';
      for (let i = 0; i < W / 18; i++) r(Math.floor(R() * W), Math.floor(R() * 30), 1, 1, '#ffb8d6', 'petal p' + (i % 3));
    } else return '';
    return '<svg class="scene" viewBox="0 0 ' + W + ' ' + H + '" width="' + Math.round(W * u) + '" height="' + Hpx + '" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>';
  }
  root.EB_SCENE = scene;
})(typeof window !== 'undefined' ? window : globalThis);
