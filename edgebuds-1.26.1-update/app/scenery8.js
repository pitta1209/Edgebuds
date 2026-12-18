// 배경 8판: 하늘 고래의 구름바다 (전설)
// 새벽빛 하늘 아래 구름바다가 펼쳐지고, 커다란 하늘 고래와 아기 고래가 천천히 헤엄쳐요.
// 떠 있는 섬(작은 집 · 나무 · 폭포), 무지개, 떠오르는 등불, 날치, 반짝이는 별까지 전부 코드로 그려요.
(function (root) {
  const K = root.EB_SCN; if (!K) return;
  const { HERO } = K;
  const IW = 1800, IH = 150, SC = 2, TOP = 14;

  // 픽셀 모양을 만들고 바깥선을 자동으로 그려요
  function pix(w, h, fn, outline) {
    const g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(x, y) || null));
    if (outline) {
      const o = g.map((r) => r.slice());
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== 'x')) o[y][x] = outline;
      return o;
    }
    return g;
  }
  function draw(g, pal, flip) {
    let s = ''; const w = g[0].length;
    g.forEach((row, y) => {
      let x = 0;
      while (x < w) {
        const ch = row[x];
        if (!ch || ch === 'x') { x++; continue; }
        let e = x; while (e + 1 < w && row[e + 1] === ch) e++;
        const X = flip ? w - 1 - e : x;
        s += '<rect x="' + X + '" y="' + y + '" width="' + (e - x + 1) + '" height="1" fill="' + pal[ch] + '"/>';
        x = e + 1;
      }
    });
    return s;
  }
  const flip2 = (a, b, dur, begin) => '<g>' + a + '<animate attributeName="opacity" values="1;0;1" dur="' + dur + 's" begin="' + (begin || 0) + 's" calcMode="discrete" repeatCount="indefinite"/></g><g opacity="0">' + b + '<animate attributeName="opacity" values="0;1;0" dur="' + dur + 's" begin="' + (begin || 0) + 's" calcMode="discrete" repeatCount="indefinite"/></g>';

  // ---------- 하늘 고래 ----------
  const WP = { B: '#6a8fe0', L: '#8fb0f0', b: '#eef4ff', g: '#c8d6f4', d: '#2e3f78', w: '#ffffff', k: '#1c2450', p: '#ffb0c8', s: '#ffe9a0' };
  function whale(scale, tailDown) {
    // 몸 44×20 (머리가 오른쪽)
    const W = Math.round(46 * scale), H = Math.round(22 * scale);
    const cx = W * 0.6, cy = H * 0.48, rx = W * 0.37, ry = H * 0.34;
    return pix(W, H, (x, y) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      const inBody = dx * dx + dy * dy <= 1 || (x > cx && dx < 1.05 && Math.abs(dy) < 0.8 && dx * dx * 0.7 + dy * dy <= 1);
      if (inBody) {
        if (Math.abs(x - (cx + rx * 0.62)) < 1 * scale && Math.abs(y - (cy - ry * 0.15)) < 1 * scale) return 'k';
        if (Math.abs(x - (cx + rx * 0.72)) < 1.2 * scale && Math.abs(y - (cy + ry * 0.3)) < 0.8 * scale) return 'p';
        if (dy > 0.25 && x > cx - rx * 0.6) return ((y - Math.round(cy)) % 2 === 0) ? 'g' : 'b';
        if (dy < -0.55 && dx > -0.5 && dx < 0.3) return 'L';
        if (dy < -0.3 && Math.abs(dx + 0.05) < 0.12) return 'w';
        // 등 무늬 (별 점)
        if ((x * 7 + y * 13) % 23 === 0 && dy < 0) return 's';
        return 'B';
      }
      // 꼬리 줄기
      const tx = cx - rx, ty = cy;
      if (x <= tx + 1 && x >= tx - W * 0.16 && Math.abs(y - ty) <= H * 0.1 * (1 - (tx - x) / (W * 0.4))) return 'B';
      // 꼬리 지느러미
      const fx = tx - W * 0.16, off = tailDown ? H * 0.22 : -H * 0.06;
      const ux = (fx - x) / (W * 0.1);
      if (ux >= -0.3 && ux <= 1 && Math.abs(y - (ty + off - H * 0.18)) <= H * 0.12 * (1 - ux * 0.6) + 0.5) return 'B';
      if (ux >= -0.3 && ux <= 1 && Math.abs(y - (ty + off + H * 0.18)) <= H * 0.12 * (1 - ux * 0.6) + 0.5) return 'B';
      // 가슴지느러미
      const px = cx + rx * 0.2, py = cy + ry * 0.95;
      if (y >= py - 1 && y <= py + H * 0.18 && x >= px - W * 0.06 - (y - py) * 0.6 && x <= px + W * 0.04 - (y - py) * 0.6) return 'L';
      return null;
    }, 'd');
  }
  // 물줄기 (분수)
  const SPOUT = ['.w.w.w.', 'w.www.w', '..www..', '...w...', '...w...'];

  // ---------- 떠 있는 섬 ----------
  function island(s, x, y, w, rnd, opts) {
    const h = Math.round(w * 0.55);
    // 섬 아래 바위 (거꾸로 된 뾰족 산)
    for (let i = 0; i < w; i++) {
      const t = i / (w - 1), d = Math.round(h * Math.pow(Math.sin(Math.PI * t), 0.8) * (0.75 + 0.25 * Math.sin(i * 1.7)));
      s.push('<rect x="' + (x + i) + '" y="' + (y + 2) + '" width="1" height="' + Math.max(1, d) + '" fill="' + (i < w * 0.35 ? '#8a6aa8' : '#a888c0') + '"/>');
      if (d > 4 && i % 3 === 0) s.push('<rect x="' + (x + i) + '" y="' + (y + 3 + Math.round(d * 0.4)) + '" width="1" height="2" fill="#6e5290"/>');
    }
    // 풀 덮개
    s.push('<rect x="' + (x - 1) + '" y="' + y + '" width="' + (w + 2) + '" height="3" fill="#7fd08a"/><rect x="' + x + '" y="' + (y - 1) + '" width="' + w + '" height="1" fill="#a8e8a0"/>');
    for (let i = 0; i < w; i += 2 + Math.round(rnd() * 2)) s.push('<rect x="' + (x + i) + '" y="' + (y + 3) + '" width="1" height="' + (1 + Math.round(rnd() * 2)) + '" fill="#5fae6a"/>');
    // 나무
    (opts.trees || []).forEach((tx) => {
      const X = x + tx;
      s.push('<rect x="' + X + '" y="' + (y - 6) + '" width="1" height="6" fill="#7a5a44"/>');
      s.push('<rect x="' + (X - 3) + '" y="' + (y - 11) + '" width="7" height="5" fill="#6cc07a"/><rect x="' + (X - 2) + '" y="' + (y - 13) + '" width="5" height="2" fill="#8fd89a"/><rect x="' + (X - 1) + '" y="' + (y - 14) + '" width="3" height="1" fill="#b0e8b0"/>');
      if (opts.blossom) s.push('<rect x="' + (X - 2) + '" y="' + (y - 10) + '" width="1" height="1" fill="#ffc0d8"/><rect x="' + (X + 2) + '" y="' + (y - 12) + '" width="1" height="1" fill="#ffc0d8"/>');
    });
    // 작은 집 (창문이 반짝)
    if (opts.house != null) {
      const X = x + opts.house;
      s.push('<rect x="' + X + '" y="' + (y - 7) + '" width="8" height="7" fill="#fff2dc"/><rect x="' + (X - 1) + '" y="' + (y - 9) + '" width="10" height="2" fill="#e07a6a"/><rect x="' + X + '" y="' + (y - 11) + '" width="8" height="2" fill="#e8907e"/><rect x="' + (X + 2) + '" y="' + (y - 12) + '" width="4" height="1" fill="#f0a890"/>');
      s.push('<rect x="' + (X + 5) + '" y="' + (y - 4) + '" width="2" height="4" fill="#9a6a4a"/><rect x="' + (X + 1) + '" y="' + (y - 5) + '" width="2" height="2" fill="#ffd27a"><animate attributeName="fill" values="#ffd27a;#fff0a0;#ffd27a" dur="2.6s" repeatCount="indefinite"/></rect>');
      // 굴뚝 연기
      s.push('<rect x="' + (X + 6) + '" y="' + (y - 14) + '" width="2" height="3" fill="#b07060"/>');
      for (let i = 0; i < 3; i++) s.push('<rect x="' + (X + 6) + '" y="' + (y - 15) + '" width="2" height="2" fill="#ffffff" opacity="0"><animate attributeName="y" values="' + (y - 15) + ';' + (y - 30) + '" dur="4s" begin="' + (i * 1.3) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.7;0" dur="4s" begin="' + (i * 1.3) + 's" repeatCount="indefinite"/></rect>');
    }
    // 폭포: 섬 가장자리에서 구름바다로
    if (opts.fall != null) {
      const X = x + opts.fall, y0 = y + 2, y1 = 122;
      s.push('<rect x="' + X + '" y="' + y0 + '" width="3" height="' + (y1 - y0) + '" fill="#bfe6ff" opacity=".75"/><rect x="' + (X + 1) + '" y="' + y0 + '" width="1" height="' + (y1 - y0) + '" fill="#ffffff" opacity=".8"/>');
      for (let i = 0; i < 4; i++) s.push('<rect x="' + (X + (i % 3)) + '" y="' + y0 + '" width="1" height="3" fill="#ffffff"><animate attributeName="y" values="' + y0 + ';' + (y1 - 3) + '" dur="1.6s" begin="' + (i * 0.4) + 's" repeatCount="indefinite"/></rect>');
      s.push('<ellipse cx="' + (X + 1) + '" cy="' + y1 + '" rx="7" ry="2" fill="#ffffff" opacity=".8"><animate attributeName="rx" values="6;8;6" dur="1.2s" repeatCount="indefinite"/></ellipse>');
    }
  }

  function scene(Wpx) {
    const vh = IH - TOP, Hpx = vh * SC, vw = Math.min(IW, Math.ceil(Wpx / SC)), x0 = Math.round((IW - vw) / 2);
    let seed = 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const s = [];
    s.push('<svg class="scene hero skywhale" viewBox="' + x0 + ' ' + TOP + ' ' + vw + ' ' + vh + '" width="' + Math.round(vw * SC) + '" height="' + Hpx + '" shape-rendering="crispEdges" aria-hidden="true">');
    s.push('<defs><linearGradient id="swfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff" stop-opacity=".3"/><stop offset=".48" stop-color="#fff" stop-opacity=".85"/><stop offset=".62" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
      '<radialGradient id="swsun"><stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd6a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffb0c0" stop-opacity="0"/></radialGradient>' +
      '<mask id="swmask" maskUnits="userSpaceOnUse" x="' + x0 + '" y="' + TOP + '" width="' + vw + '" height="' + vh + '"><rect x="' + x0 + '" y="' + TOP + '" width="' + vw + '" height="' + vh + '" fill="url(#swfade)"/></mask></defs>');
    s.push('<g mask="url(#swmask)">');
    // 새벽 하늘 (계단식 띠)
    const SKY = ['#b8c4f0', '#c4c8f2', '#d0ccf0', '#dcd0ee', '#e8d4ea', '#f2d8e4', '#f8dcdc', '#fce2d4', '#fde8d0', '#fdeed4'];
    SKY.forEach((c, i) => s.push('<rect x="' + x0 + '" y="' + (TOP + i * 10) + '" width="' + vw + '" height="11" fill="' + c + '"/>'));
    // 해 (구름 위로 떠오르는)
    const sunX = 900;
    s.push('<circle cx="' + sunX + '" cy="98" r="46" fill="url(#swsun)" shape-rendering="geometricPrecision"><animate attributeName="r" values="44;48;44" dur="9s" repeatCount="indefinite"/></circle>');
    s.push('<circle cx="' + sunX + '" cy="100" r="12" fill="#fff4d0" shape-rendering="geometricPrecision"/>');
    // 별 (위쪽에서 반짝)
    for (let i = 0; i < Math.round(vw / 30); i++) { const x = Math.round(x0 + rnd() * vw), y = TOP + Math.round(rnd() * 26); s.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#ffffff" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="' + (2 + rnd() * 3).toFixed(1) + 's" begin="' + (-rnd() * 4).toFixed(1) + 's" repeatCount="indefinite"/></rect>'); }
    // 희미한 무지개
    const RB = ['#ff9aa8', '#ffc89a', '#fff0a0', '#b8f0b0', '#a8d8ff', '#c8b0ff'];
    RB.forEach((c, i) => s.push('<path d="M' + (sunX - 260 + i * 3) + ' 125 A ' + (260 - i * 3) + ' ' + (110 - i * 3) + ' 0 0 1 ' + (sunX + 260 - i * 3) + ' 125" fill="none" stroke="' + c + '" stroke-width="3" opacity=".28" shape-rendering="geometricPrecision"/>'));
    // 먼 구름 둑 (천천히 흘러가요)
    const bank = (y, n, col, hi, dur, dir) => {
      let g = '';
      for (let i = 0; i < n; i++) { const x = x0 - 60 + i * ((vw + 120) / n) + rnd() * 20, r = 8 + rnd() * 10; g += '<ellipse cx="' + Math.round(x) + '" cy="' + Math.round(y + rnd() * 4) + '" rx="' + Math.round(r * 1.6) + '" ry="' + Math.round(r * 0.7) + '" fill="' + col + '"/><ellipse cx="' + Math.round(x - r * 0.4) + '" cy="' + Math.round(y - r * 0.35) + '" rx="' + Math.round(r * 0.8) + '" ry="' + Math.round(r * 0.35) + '" fill="' + hi + '"/>'; }
      return '<g shape-rendering="geometricPrecision">' + g + '<animateTransform attributeName="transform" type="translate" values="0 0;' + (dir * 30) + ' 0;0 0" dur="' + dur + 's" repeatCount="indefinite"/></g>';
    };
    s.push(bank(60, Math.round(vw / 70), '#f4e4f2', '#fff4fa', 160, 1));
    // 떠 있는 섬들
    const isl = [];
    island(isl, 520, 70, 34, rnd, { trees: [6, 26], house: 13, fall: 30 });
    island(isl, 1220, 62, 28, rnd, { trees: [5], house: 12, blossom: true, fall: 3 });
    island(isl, 280, 88, 16, rnd, { trees: [8], blossom: true });
    island(isl, 1480, 84, 20, rnd, { trees: [4, 15], fall: 10 });
    island(isl, 760, 50, 14, rnd, { trees: [7] });
    island(isl, 1050, 80, 12, rnd, { blossom: true, trees: [5] });
    // 섬은 둥실둥실 (서로 다른 박자)
    const parts = isl.join('');
    s.push('<g>' + parts + '<animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="7s" repeatCount="indefinite"/></g>');
    // 하늘 고래 (몸 전체가 물결처럼 오르내리며 가로질러요)
    const big = whale(1.6, false), big2 = whale(1.6, true), baby = whale(0.8, false), baby2 = whale(0.8, true);
    const L = x0 - 120, R = x0 + vw + 120, dur = Math.max(70, Math.round(vw / 7));
    const swim = (art1, art2, y, amp, d, begin, scaleNote) => '<g><animateMotion path="M' + L + ' ' + y + ' C ' + (L + (R - L) * 0.3) + ' ' + (y - amp) + ', ' + (L + (R - L) * 0.6) + ' ' + (y + amp) + ', ' + R + ' ' + (y - 4) + '" dur="' + d + 's" begin="' + begin + 's" repeatCount="indefinite"/>' +
      '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0;0 2;0 0" dur="4s" repeatCount="indefinite"/>' + flip2(draw(art1, WP), draw(art2, WP), 1.4) + (scaleNote || '') + '</g></g>';
    // 가끔 물을 뿜어요
    const spout = '<g transform="translate(' + (big[0].length * 0.62 - 3) + ' -6)" opacity="0">' + draw(SPOUT.map((r) => r.split('').map((c) => (c === '.' ? null : c))), { w: '#e8f6ff' }) + '<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.7;.74;.86;1" dur="9s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="' + (big[0].length * 0.62 - 3) + ' -2;' + (big[0].length * 0.62 - 3) + ' -2;' + (big[0].length * 0.62 - 3) + ' -8;' + (big[0].length * 0.62 - 3) + ' -8;' + (big[0].length * 0.62 - 3) + ' -4" keyTimes="0;.7;.76;.86;1" dur="9s" repeatCount="indefinite"/></g>';
    s.push(swim(big, big2, 38, 14, dur, -dur * 0.35, spout));
    s.push(swim(baby, baby2, 66, 12, dur, -dur * 0.35 + 3.5));
    // 멀리 작은 고래 무리 (반대로, 작고 흐리게)
    const tiny = whale(0.32, false), tiny2 = whale(0.32, true);
    s.push('<g opacity=".55"><g transform="scale(-1 1)"><animateMotion path="M' + (-R) + ' 36 L ' + (-L) + ' 30" dur="' + (dur * 1.6) + 's" begin="' + (-dur * 0.5) + 's" repeatCount="indefinite"/>' + flip2(draw(tiny, WP), draw(tiny2, WP), 1.2) + '</g></g>');
    // 날치 (구름 위를 통통)
    const FISH = [['.ww..', 'wbbbk', '.ww..'], ['w.w..', 'wbbbk', 'w.w..']].map((f) => f.map((r) => r.split('').map((c) => (c === '.' ? null : c))));
    const FP = { w: '#ffffff', b: '#8fd0ff', k: '#2e3f78' };
    for (let i = 0; i < 4; i++) {
      const fx = x0 + 100 + rnd() * (vw - 200), d = 3 + rnd() * 2;
      s.push('<g><animateMotion path="M' + Math.round(fx) + ' 120 Q ' + Math.round(fx + 22) + ' 96 ' + Math.round(fx + 44) + ' 120" dur="' + d.toFixed(1) + 's" begin="' + (-rnd() * 8).toFixed(1) + 's" repeatCount="indefinite" rotate="auto"/><g opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.9;1" dur="' + d.toFixed(1) + 's" begin="0s" repeatCount="indefinite"/>' + flip2(draw(FISH[0], FP), draw(FISH[1], FP), 0.3) + '</g></g>');
    }
    // 떠오르는 등불
    for (let i = 0; i < Math.round(vw / 120); i++) {
      const lx = Math.round(x0 + rnd() * vw), d = 18 + rnd() * 14, b = -rnd() * d;
      s.push('<g opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.75;1" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="' + lx + ' 125;' + (lx + 10) + ' 70;' + (lx - 6) + ' 20" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/>' +
        '<circle cx="1" cy="2" r="5" fill="#ffd27a" opacity=".35" shape-rendering="geometricPrecision"/><rect x="0" y="0" width="3" height="4" fill="#ffb060"/><rect x="0" y="0" width="3" height="1" fill="#e07a50"/><rect x="1" y="1" width="1" height="2" fill="#fff0b0"/></g>');
    }
    // 가까운 구름바다 (아래를 덮어요): 두 겹이 서로 반대로 흘러요
    s.push(bank(118, Math.round(vw / 34), '#f8eaf4', '#ffffff', 90, -1));
    s.push(bank(128, Math.round(vw / 26), '#fdf2f8', '#ffffff', 70, 1));
    s.push('<rect x="' + x0 + '" y="132" width="' + vw + '" height="20" fill="#fff6fb"/>');
    // 구름 위 반짝이
    for (let i = 0; i < Math.round(vw / 25); i++) { const x = Math.round(x0 + rnd() * vw), y = 114 + Math.round(rnd() * 18); s.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#ffe6a0" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="' + (1.5 + rnd() * 2.5).toFixed(1) + 's" begin="' + (-rnd() * 4).toFixed(1) + 's" repeatCount="indefinite"/></rect>'); }
    s.push('</g></svg>');
    return s.join('');
  }
  HERO.skywhale = scene;
})(typeof window !== 'undefined' ? window : globalThis);
