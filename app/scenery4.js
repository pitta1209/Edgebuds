// 배경 4판: 크리스마스 마을 (12월 한정)
(function (root) {
  const K = root.EB_SCN; if (!K) return;
  const { rng, canvas, unitsFor, HERO } = K;
  function noise(seed) {
    const R = rng(seed), g = []; for (let i = 0; i < 1024; i++) g.push(R() * 2 - 1);
    const v = (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return g[((i % 1024) + 1024) % 1024] * (1 - s) + g[(((i + 1) % 1024) + 1024) % 1024] * s; };
    return (x) => v(x / 40) * 0.65 + v(x / 15 + 77) * 0.35;
  }
  function ground(c, fy, top, body, x0, x1, cls) {
    let a = '', ys = {};
    for (let x = x0; x <= x1; x++) { const y = Math.round(fy(x)); ys[x] = y; a += x + ',' + y + ' ' + (x + 1) + ',' + y + ' '; }
    const k = cls ? ' class="' + cls + '"' : '';
    c.add('<polygon points="' + a + (x1 + 1) + ',' + (c.H + 2) + ' ' + x0 + ',' + (c.H + 2) + '" fill="' + body + '"' + k + '/>');
    for (let x = x0; x <= x1; x++) c.r(x, ys[x], 1, 1, top, cls);
    return (x) => ys[Math.max(x0, Math.min(x1, Math.round(x)))];
  }
  // 눈 덮인 전나무
  function pine(c, x, y, h, dark, cls) {
    const w = Math.round(h * 0.45);
    for (let i = 0; i < h; i++) { const ww = Math.round(((i % Math.ceil(h / 3)) / Math.ceil(h / 3) * 0.6 + 0.4) * w * (0.4 + (i / h) * 0.6)); c.r(x - ww, y - h + i, ww * 2 + 1, 1, i % Math.ceil(h / 3) === 0 ? '#ffffff' : dark, cls); }
    c.r(x, y - 2, 1, 2, '#6a4a2a', cls);
  }
  function cabin(c, x, y, R, k) {
    const w = 11 + Math.floor(R() * 5), h = 9 + Math.floor(R() * 3), wall = ['#b8604a', '#8a5a3a', '#4a7a9a', '#7a5a8a'][k % 4];
    c.r(x - w, y - h, w * 2, h, wall); for (let yy = y - h + 2; yy < y; yy += 3) c.r(x - w, yy, w * 2, 1, '#00000018');
    for (let i = 0; i <= w + 2; i++) c.r(x - w - 2 + i, y - h - i * 0.7 | 0, (w + 2 - i) * 2 + 1, 1, i < 2 ? '#e8eef4' : '#ffffff');
    c.r(x - w - 2, y - h, w * 2 + 5, 2, '#ffffff');
    c.r(x + w - 5, y - h - 10, 3, 6, '#7a4a3a'); c.r(x + w - 6, y - h - 11, 5, 2, '#ffffff');
    c.add('<g opacity=".7">'); for (let i = 0; i < 3; i++) c.add('<rect x="' + (x + w - 5 + i) + '" y="' + (y - h - 14 - i * 4) + '" width="3" height="3" fill="#e8eef4"><animate attributeName="y" values="' + (y - h - 14 - i * 4) + ';' + (y - h - 28 - i * 4) + '" dur="' + (3 + i) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="' + (3 + i) + 's" repeatCount="indefinite"/></rect>'); c.add('</g>');
    const win = (wx) => { c.r(wx, y - h + 3, 4, 4, '#ffd77a', 'win'); c.r(wx + 2, y - h + 3, 1, 4, wall); c.r(wx, y - h + 5, 4, 1, wall); c.r(wx - 1, y - h + 7, 6, 1, '#ffffff'); };
    win(x - w + 3); if (w > 12) win(x + w - 7);
    c.r(x - 2, y - 6, 5, 6, '#5a3a24'); c.ell(x, y - 4 - 3, 2, 2, '#3f9a74'); c.r(x, y - 9, 1, 1, '#e5484d');
    for (let xx = x - w; xx < x + w; xx += 3) c.r(xx, y - h - 1, 1, 2, ['#e5484d', '#ffd23f', '#3fb3d0', '#7ad16f'][(xx + k) & 3], 'tw');
  }
  function xmas(Wpx) {
    const H = 100, Hpx = 190, W = unitsFor(Wpx, H, Hpx), c = canvas(W, H, 1225), R = c.R, cx = Math.floor(W / 2);
    const n1 = noise(12), n2 = noise(25), n3 = noise(31);
    c.grad('xsky', [[0, '#bcd6ef', 0], [0.6, '#dbe8f6', 0.4], [1, '#f2f6fb', 0.6]]);
    // 오로라 살짝
    c.add('<g opacity=".22"><path d="M0 18 Q' + W * 0.25 + ' 6 ' + W * 0.5 + ' 16 T' + W + ' 12" stroke="#9af0d0" stroke-width="2" fill="none"><animate attributeName="opacity" values=".4;1;.4" dur="7s" repeatCount="indefinite"/></path></g>');
    // 먼 산
    ground(c, (x) => 52 + n1(x) * 14, '#ffffff', '#c8d8ea', -2, W + 2, 'atmo far');
    for (let x = 4; x < W; x += 5 + Math.floor(R() * 6)) pine(c, x, Math.round(62 + n2(x) * 6), 6 + Math.floor(R() * 4), '#8aa8b8', 'atmo far');
    ground(c, (x) => 64 + n2(x) * 6, '#ffffff', '#e2ecf6', -2, W + 2, 'atmo');
    const gy = ground(c, (x) => H - 12 + n3(x) * 3, '#ffffff', '#f4f8fc', -2, W + 2);
    for (let i = 0; i < W / 3; i++) { const x = Math.floor(R() * W); c.r(x, gy(x) + 2 + Math.floor(R() * 8), 1, 1, '#dbe6f2'); }
    // 가운데: 큰 크리스마스 트리
    const by = gy(cx), th = 62;
    c.r(cx - 3, by - 6, 7, 6, '#6a4a2a');
    for (let i = 0; i < th; i++) {
      const tier = Math.floor(i / 15), p = (i % 15) / 15, ww = Math.round(4 + tier * 6 + p * 9);
      c.r(cx - ww, by - 6 - th + i, ww * 2 + 1, 1, i % 15 < 2 ? '#ffffff' : (i + tier) % 5 ? '#2e7d4f' : '#3f9a64');
    }
    const cols = ['#e5484d', '#ffd23f', '#3fb3d0', '#ff8fc8', '#ffffff'];
    for (let i = 0; i < 46; i++) { const yy = by - 8 - Math.floor(R() * (th - 6)), rel = (yy - (by - 6 - th)), tier = Math.floor(rel / 15), ww = Math.round(4 + tier * 6 + ((rel % 15) / 15) * 9) - 1; const xx = cx - ww + Math.floor(R() * (ww * 2 + 1)); c.add('<rect x="' + xx + '" y="' + yy + '" width="1" height="1" fill="' + cols[i % 5] + '"><animate attributeName="opacity" values="1;.25;1" dur="' + (1 + (i % 4) * 0.4) + 's" begin="' + (i % 7) * 0.2 + 's" repeatCount="indefinite"/></rect>'); }
    for (let k = 0; k < 4; k++) { const yy = by - 6 - th + 14 + k * 15; for (let x = -10 - k * 5; x <= 10 + k * 5; x++) c.r(cx + x, yy + Math.round(Math.abs(x) * 0.18), 1, 1, '#ffd23f'); }
    // 별
    c.r(cx - 1, by - th - 12, 3, 7, '#ffd23f'); c.r(cx - 3, by - th - 10, 7, 3, '#ffd23f'); c.r(cx, by - th - 9, 1, 1, '#ffffff');
    c.add('<circle cx="' + (cx + 0.5) + '" cy="' + (by - th - 8.5) + '" r="6" fill="#fff3a0" opacity=".35"><animate attributeName="r" values="5;8;5" dur="2.4s" repeatCount="indefinite"/></circle>');
    // 선물
    [[-14, '#e5484d', '#ffd23f', 6], [-6, '#3fb3d0', '#ffffff', 5], [8, '#7ad16f', '#e5484d', 7], [16, '#ff8fc8', '#ffffff', 5]].forEach(([dx, col, rb, s]) => { const x = cx + dx; c.r(x - s, by - s, s * 2, s, col); c.r(x, by - s, 1, s, rb); c.r(x - s, by - Math.ceil(s / 2), s * 2, 1, rb); c.r(x - 1, by - s - 2, 3, 2, rb); });
    // 양옆: 오두막, 눈사람, 가로등, 썰매, 전나무
    const items = [
      [30, (c, x, y, R, k) => cabin(c, x, y, R, k)],
      [12, (c, x, y) => { c.ell(x, y - 5, 5, 5, '#ffffff'); c.ell(x, y - 13, 4, 4, '#ffffff'); c.r(x - 2, y - 14, 1, 1, '#2b2622'); c.r(x + 1, y - 14, 1, 1, '#2b2622'); c.r(x, y - 13, 3, 1, '#f6a04a'); c.r(x - 4, y - 18, 8, 1, '#2b2622'); c.r(x - 3, y - 21, 6, 3, '#2b2622'); c.r(x - 4, y - 10, 8, 2, '#e5484d'); c.r(x + 2, y - 10, 2, 5, '#e5484d'); c.r(x - 9, y - 10, 4, 1, '#6a4a2a'); c.r(x + 5, y - 11, 4, 1, '#6a4a2a'); }],
      [8, (c, x, y) => { c.r(x, y - 22, 1, 22, '#3a3a40'); c.r(x - 2, y - 25, 5, 4, '#3a3a40'); c.r(x - 1, y - 24, 3, 2, '#ffe9a8', 'win'); c.r(x - 2, y - 26, 5, 1, '#ffffff'); c.r(x - 3, y - 16, 7, 1, '#e5484d'); c.r(x - 3, y - 16, 1, 3, '#2e7d4f'); c.r(x + 3, y - 16, 1, 3, '#2e7d4f'); }],
      [26, (c, x, y) => { c.r(x - 11, y - 3, 22, 1, '#8a5a3a'); c.r(x + 10, y - 7, 1, 4, '#8a5a3a'); c.r(x - 9, y - 10, 17, 6, '#e5484d'); c.r(x - 9, y - 10, 17, 1, '#ffd23f'); c.r(x - 12, y - 13, 4, 9, '#e5484d'); c.r(x - 7, y - 13, 7, 4, '#3f9a74'); c.r(x - 5, y - 15, 3, 3, '#ffd23f'); c.r(x - 1, y - 14, 5, 4, '#3fb3d0'); }],
      [10, (c, x, y, R) => pine(c, x, y, 16 + Math.floor(R() * 8), '#2e7d4f')],
      [22, (c, x, y, R) => { pine(c, x - 6, y, 14, '#3f8a5a'); pine(c, x + 5, y, 19, '#2e7d4f'); for (let i = 0; i < 6; i++) c.add('<rect x="' + (x - 8 + Math.floor(R() * 18)) + '" y="' + (y - 4 - Math.floor(R() * 13)) + '" width="1" height="1" fill="' + ['#e5484d', '#ffd23f', '#3fb3d0'][i % 3] + '"><animate attributeName="opacity" values="1;.2;1" dur="1.' + i + 's" repeatCount="indefinite"/></rect>'); }],
      [18, (c, x, y) => { c.r(x - 8, y - 1, 16, 1, '#a8c0d8'); for (let i = 0; i < 3; i++) { const ox = x - 6 + i * 6; c.r(ox, y - 6, 3, 5, ['#e5484d', '#3fb3d0', '#ffd23f'][i]); c.r(ox, y - 7, 3, 1, '#ffffff'); c.r(ox + 1, y - 9, 1, 2, '#2b2622'); } }]
    ];
    const order = items.slice(); let n = 0, prev = -1;
    [-1, 1].forEach((side) => {
      let x = cx + side * 34;
      while (side < 0 ? x > -20 : x < W + 20) {
        let pi = Math.floor(R() * order.length); if (pi === prev) pi = (pi + 1 + Math.floor(R() * (order.length - 1))) % order.length; prev = pi; const it = order[pi], w = it[0], gap = 4 + Math.floor(R() * 10); n++;
        const mid = Math.round(x + side * (gap + w / 2));
        it[1](c, mid, gy(mid), R, n);
        x = mid + side * w / 2;
      }
    });
    // 떨어지는 눈
    c.add('<g class="snowfall">');
    for (let i = 0; i < Math.round(W / 6); i++) { const x = Math.floor(R() * W), d = 6 + R() * 8, b = -R() * d; c.add('<rect x="' + x + '" y="-2" width="1" height="1" fill="#ffffff"><animate attributeName="y" from="-2" to="' + H + '" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="x" values="' + x + ';' + (x + 3) + ';' + x + '" dur="' + (d / 2).toFixed(1) + 's" repeatCount="indefinite"/></rect>'); }
    c.add('</g>');
    return c.done(Hpx, 'hero');
  }
  HERO.xmas = xmas;
})(typeof window !== 'undefined' ? window : globalThis);
