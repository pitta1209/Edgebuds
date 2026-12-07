// Edgebuds 캐릭터: 찹쌀떡처럼 동글납작한 몸 + 점 눈 + 짧은 발.
// 한 칸 = 한 픽셀. 몸 모양, 귀, 무늬를 코드로 조립하고 바깥선은 자동으로 그립니다.
(function (root) {
  const W = 16, H = 17;
  const OUT = '#2b2622';

  // ---------- 조립 도우미 ----------
  const rect = (x0, y0, x1, y1) => { const a = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a.push([x, y]); return a; };
  const P = (c, px, m) => ({ c, px, m: m !== false, layer: 'fill' });   // 몸에 붙는 부분 (바깥선 생김)
  const F = (c, px, m) => ({ c, px, m: m !== false, layer: 'face' });   // 몸 안쪽 무늬 (몸 위에만)
  const X = (c, px, m) => ({ c, px, m: m !== false, layer: 'free' });   // 떠 있는 장식 (바깥선 없음)
  const one = (p) => Object.assign(p, { m: false });

  const MOUTH = {
    dot: [[7, 10]],
    smile: [[6, 10], [7, 11], [8, 11], [9, 10]],
    cat: [[6, 11], [7, 10], [8, 11]],
    o: [[7, 10], [8, 10], [7, 11], [8, 11]],
    wide: [[5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10]],
    none: []
  };

  const EARS = {
    cat: (c, i) => [P(c, [[4, 1], [4, 2], [5, 2], [4, 3], [5, 3], [6, 3], [4, 4]]), P(i, [[5, 3]])],
    bear: (c, i) => [P(c, rect(3, 3, 4, 4)), P(i, [[4, 4]])],
    mouse: (c, i) => [P(c, rect(2, 2, 4, 4)), P(i, [[3, 3]])],
    bunny: (c, i) => [P(c, rect(5, 0, 6, 4)), P(i, [[6, 1], [6, 2], [6, 3]])],
    fox: (c, i) => [P(c, [[3, 1], [3, 2], [4, 2], [3, 3], [4, 3], [5, 3], [3, 4], [4, 4]]), P(i, [[3, 1]])],
    tiny: (c) => [P(c, [[4, 3], [5, 3]])],
    side: (c, i) => [P(c, [[0, 6], [1, 6], [1, 7]]), P(i, [[1, 6]])],
    flop: (c) => [P(c, [[2, 5], [1, 6], [2, 6], [1, 7], [2, 7], [1, 8], [2, 8], [1, 9]])]
  };

  // ---------- 캐릭터 30종 ----------
  // b 몸, l 밝은 부분, p 포인트, k 진한 무늬, t 뿔, n 코, y 부리, w 흰색, f 발
  const A = {
    deer: { label: '사슴', pal: { b: '#d9a066', l: '#f8ecd6', p: '#f4b6a6', t: '#9a7650', n: '#4a2c22' }, mouth: 'none',
      parts: [P('t', [[5, 3], [5, 2], [5, 1], [4, 1], [4, 0], [6, 0]]), ...EARS.side('b', 'p'), F('l', [[7, 5], [8, 5]], false), F('l', rect(6, 10, 9, 11), false), F('n', [[7, 10], [8, 10]], false)] },
    penguin: { label: '펭귄', pal: { b: '#34405a', l: '#ffffff', y: '#ffb020', f: '#ffb020' }, mouth: 'none',
      parts: [F('l', rect(4, 7, 11, 13), false), F('l', [[5, 6], [6, 6], [9, 6], [10, 6]], false), F('y', [[7, 10], [8, 10]], false)] },
    whale: { label: '고래', float: true, shape: 'wide', pal: { b: '#5a95d8', l: '#d9ecff', w: '#cfe8ff' }, mouth: 'smile',
      parts: [F('l', rect(2, 11, 13, 13), false), one(P('b', [[15, 6], [15, 7], [14, 8], [15, 9]])), X('w', [[7, 2], [6, 1], [9, 1], [7, 3], [8, 3]], false)] },
    duck: { label: '오리', pal: { b: '#ffe066', y: '#ff9f1c', f: '#ff9f1c' }, mouth: 'none',
      parts: [P('b', [[7, 3], [8, 2]], false), F('y', [[6, 10], [7, 10], [8, 10], [9, 10], [7, 11], [8, 11]], false)] },
    hippo: { label: '하마', shape: 'wide', pal: { b: '#a4a9cc', l: '#cfd2ea', p: '#f4a6b6', n: '#5b5f80' }, mouth: 'none',
      parts: [...EARS.bear('b', 'p'), F('l', rect(3, 10, 12, 12), false), F('n', [[6, 10], [9, 10]], false)] },
    sheep: { label: '양', pal: { b: '#f8f4ea', p: '#f0d6c2', k: '#5b4a42', f: '#5b4a42' },
      parts: [P('b', [[4, 3], [6, 3], [9, 3], [11, 3], [2, 5], [1, 8], [2, 11]]), P('k', [[0, 7], [1, 7]]), F('p', rect(4, 7, 11, 11), false)] },
    cat: { label: '고양이', pal: { b: '#f2c79a', p: '#f6a5a5', k: '#d98b4e' }, mouth: 'cat',
      parts: [...EARS.cat('b', 'p'), F('k', [[7, 5], [8, 5], [7, 6]], false)] },
    dog: { label: '강아지', pal: { b: '#f3e2c4', p: '#a9754a', n: '#3b2a20' }, mouth: 'smile',
      parts: [...EARS.flop('p'), F('n', [[7, 9], [8, 9]], false)] },
    bunny: { label: '토끼', pal: { b: '#fbf8f4', p: '#f6b4c0' }, mouth: 'cat',
      parts: [...EARS.bunny('b', 'p')] },
    bear: { label: '곰', pal: { b: '#a8774f', l: '#e6c9a8', p: '#e6c9a8', n: '#3b2a20' }, mouth: 'none',
      parts: [...EARS.bear('b', 'p'), F('l', rect(6, 10, 9, 11), false), F('n', [[7, 10], [8, 10]], false)] },
    panda: { label: '판다', pal: { b: '#fbfbf7', k: '#2b2622', w: '#ffffff' }, eye: 'w', mouth: 'dot',
      parts: [...EARS.bear('k', 'k'), F('k', [[4, 8], [5, 8], [4, 9], [5, 9], [6, 9]])] },
    frog: { label: '개구리', pal: { b: '#8fd17a', l: '#d6f2c4' }, eyes: [[4, 4], [11, 4]], mouth: 'wide',
      parts: [P('b', rect(3, 3, 5, 4)), F('l', rect(5, 11, 10, 13), false)] },
    hamster: { label: '햄스터', pal: { b: '#f0b878', l: '#fff3e2', p: '#f6a5a5' }, mouth: 'cat',
      parts: [P('b', [[4, 3], [5, 3]]), P('p', [[4, 3]]), F('l', rect(5, 10, 10, 13), false), F('l', [[3, 10], [3, 11]])] },
    fox: { label: '여우', pal: { b: '#f08a3c', l: '#fff4e8', k: '#3b2a20' }, mouth: 'dot',
      parts: [...EARS.fox('b', 'k'), F('l', rect(3, 10, 12, 13), false)] },
    raccoon: { label: '너구리', pal: { b: '#9d958c', l: '#ece6dc', k: '#3d3833', p: '#3d3833', w: '#ffffff', n: '#2b2622' }, eye: 'w', mouth: 'none',
      parts: [...EARS.bear('b', 'p'), F('k', rect(3, 8, 12, 9), false), F('b', [[7, 8], [8, 8]], false), F('l', rect(6, 10, 9, 11), false), F('n', [[7, 10], [8, 10]], false)] },
    pig: { label: '돼지', pal: { b: '#ffc4cf', p: '#ff9fb2', n: '#c45a73' }, mouth: 'none',
      parts: [P('p', [[4, 3], [5, 3], [4, 4]]), F('p', rect(6, 10, 9, 11), false), F('n', [[6, 10], [9, 10]], false)] },
    cow: { label: '젖소', pal: { b: '#fbfbf7', k: '#2b2622', t: '#e8d6a8', p: '#ffc4cf', n: '#c45a73' }, mouth: 'none',
      parts: [P('t', [[4, 2], [4, 3]]), P('b', [[1, 6], [2, 6]]), F('k', [[3, 6], [4, 6], [3, 7], [9, 5], [10, 5]], false), F('k', [[12, 9], [12, 10], [11, 10]], false), F('p', rect(5, 11, 10, 12), false), F('n', [[6, 11], [9, 11]], false)] },
    mouse: { label: '쥐', pal: { b: '#c9c4cf', p: '#f6b4c0', n: '#f08aa0' }, mouth: 'none',
      parts: [...EARS.mouse('b', 'p'), F('n', [[7, 10], [8, 10]], false), one(P('p', [[0, 12], [1, 13]]))] },
    koala: { label: '코알라', pal: { b: '#aeb2b8', p: '#e6e3e8', k: '#3b3a40' }, mouth: 'none',
      parts: [P('b', [[1, 4], [2, 4], [3, 4], [0, 5], [1, 5], [2, 5], [1, 6], [2, 6]]), P('p', [[1, 5]]), F('k', [[7, 9], [8, 9], [7, 10], [8, 10]], false)] },
    otter: { label: '수달', pal: { b: '#9a6a48', l: '#e8cfb2', n: '#2b2622' }, mouth: 'none',
      parts: [P('b', [[4, 4]]), F('l', rect(5, 10, 10, 12), false), F('n', [[7, 10], [8, 10]], false)] },
    squirrel: { label: '다람쥐', pal: { b: '#c98a52', l: '#f6e2c8', p: '#e0a46c' }, mouth: 'cat',
      parts: [P('b', [[4, 2], [4, 3], [5, 3]]), one(P('p', [[13, 4], [14, 4], [14, 5], [15, 5], [15, 6], [15, 7], [14, 8], [15, 8], [14, 9], [13, 10]])), F('l', rect(6, 11, 9, 13), false)] },
    chick: { label: '병아리', shape: 'small', pal: { b: '#ffe98a', y: '#ff9f1c', f: '#ff9f1c' }, mouth: 'none', eyeY: 10,
      parts: [P('b', [[7, 5], [8, 4]], false), F('y', [[7, 11], [8, 11]], false)] },
    octopus: { label: '문어', float: true, pal: { b: '#f2849a', l: '#ffc2cd' }, mouth: 'o',
      parts: [P('b', [[3, 14], [5, 14], [7, 14], [8, 14], [10, 14], [12, 14]], false), F('l', [[5, 6], [6, 5]], false)] },
    ghost: { label: '유령', float: true, pal: { b: '#f4f2ff' }, mouth: 'o', cut: [[3, 13], [6, 13], [9, 13], [12, 13]] },
    mushroom: { label: '버섯', shape: 'small', pal: { b: '#f6ecd8', p: '#e8504f', w: '#ffffff' }, eyeY: 10,
      parts: [P('p', [...rect(2, 4, 13, 7), ...rect(4, 2, 11, 3), ...rect(1, 6, 14, 7)], false), F('w', [[4, 5], [8, 3], [11, 5], [6, 6]], false)] },
    tofu: { label: '두부', shape: 'square', pal: { b: '#fbf8ef' }, mouth: 'dot' },
    dino: { label: '공룡', pal: { b: '#7cc8a4', l: '#d6f2e2', p: '#3f9a74' }, mouth: 'smile',
      parts: [P('p', [[6, 3], [7, 2], [8, 3], [9, 3]], false), one(P('b', [[1, 11], [0, 12], [1, 12]])), F('l', rect(5, 11, 10, 13), false)] },
    seal: { label: '물범', shape: 'wide', pal: { b: '#b9c7d6', l: '#e3ebf3', n: '#2b2622' }, mouth: 'none',
      parts: [F('l', rect(5, 10, 10, 11), false), F('n', [[7, 10], [8, 10]], false), X('o', [[3, 10], [12, 10]], false)] },
    hedgehog: { label: '고슴도치', pal: { b: '#8a6448', l: '#f3dcc0', n: '#2b2622' }, mouth: 'dot',
      parts: [P('b', [[3, 3], [5, 2], [7, 1], [8, 1], [10, 2], [12, 3], [2, 5], [13, 5], [1, 7], [14, 7]], false), F('l', rect(3, 8, 12, 13), false), F('n', [[7, 10]], false)] },
    tiger: { label: '호랑이', pal: { b: '#f6a646', l: '#fff4e2', k: '#3b2a20', p: '#fff4e2' }, mouth: 'cat',
      parts: [...EARS.bear('b', 'p'), F('k', [[7, 5], [8, 5], [7, 6], [8, 6]], false), F('k', [[2, 8], [3, 8], [2, 10]]), F('l', rect(5, 10, 10, 12), false)] }
  };

  // ---------- 순무: 직접 그린 캐릭터 (카피바라 잠옷을 입은 아기 사슴 인형) ----------
  // 다른 캐릭터보다 큰 18×25 칸에 얼굴, 후드, 지퍼, 주머니, 손, 발까지 그렸어요.
  const SUNMU = {
    label: '순무', locked: true,
    pal: { X: '#e5484d', R: '#f07a7a', o: '#2b2018', h: '#e8cba6', H: '#d2ab82', s: '#c9996a', k: '#5a3a24', f: '#fbe8cf', m: '#e3b888', e: '#3b2316', w: '#ffffff', n: '#7a4a2a', c: '#f2a0a0', z: '#b98a5e', p: '#c79c70', r: '#d29a5c' },
    rows: ['..ooo........ooo..', '.ohHho......ohHho.', '.ohhhoooooooohhho.', '.ohhhhhhhhhhhhhho.', 'ohhhhksssssskhhhho', 'ohhhhhsskksshhhhho', 'ohHHhhhsssshhhHHho',
      'ohhhHooooooooHhhho', 'ohhHoffffffffoHhho', 'ohhoffffmmffffohho', 'ohoffwefmmfewffoho', 'ohoffeefmmfeeffoho', 'ohofcffmnnmffcfoho', 'ohoffffmnnmffffoho',
      'ohhoffffmmffffohho', 'ohhhHooooooooHhhho', '.ohhhhhhzzhhhhhho.', 'ohhohhhhzzhhhhohho', 'orrohpppzzppphorro', '.ooohhphhhhphhooo.', '...ohhpppppphho...',
      '...ohhhhhhhhhho...', '...ohhhhoohhhho...', '...oHHHo..oHHHo...', '...ooooo..ooooo...']
  };
  const BL = '..................';
  function sunmuFrame(mode, phase, closed, angry) {
    let r = SUNMU.rows.slice();
    if (angry) {
      // 화난 얼굴: 눈을 가늘게, 볼은 빨갛게, 후드에 빨간 핏줄 표시
      r[10] = r[10].replace('we', 'fe').replace('ew', 'ef');
      r[12] = r[12].replace(/c/g, 'R');
      const put = (y, x, c) => { r[y] = r[y].slice(0, x) + c + r[y].slice(x + 1); };
      put(1, 14, 'X'); put(2, 13, 'X'); put(2, 15, 'X'); put(3, 14, 'X');
      put(8, 5, 'o'); put(9, 6, 'o'); put(8, 12, 'o'); put(9, 11, 'o');   // 안쪽으로 내려간 눈썹
    }
    if (closed) { r[10] = r[10].replace(/we/, 'ff').replace(/ew/, 'ff'); r[11] = r[11].replace(/ee/g, 'oo'); }
    if (mode === 'walk' && (phase === 0 || phase === 2)) {
      const left = phase === 0;
      // 한쪽 발을 들고, 몸 전체가 한 칸 위로
      r = r.slice(0, 22).concat(['...ohhhhoohhhho...', left ? '...oooo..oHHHo....' : '....oHHHo..oooo...', left ? '..........ooooo...' : '...ooooo..........']);
      return r.concat([BL]);
    }
    if (mode === 'sit') return [BL, BL, BL].concat(r.slice(0, 21), ['..oHHhhhhhhhhhHHo.', '..oooooooooooooo..']);
    if (mode === 'held') { const k = phase % 2 === 0 ? 0 : 2; return sunmuFrame('walk', k, closed, angry); }
    return [BL].concat(r);
  }

  // ---------- 몸 모양 ----------
  function mask(kind) {
    const m = Array.from({ length: H }, () => Array(W).fill(false));
    let x0 = 2, x1 = 13, y0 = 4, y1 = 13, n = 2.6;
    if (kind === 'wide') { x0 = 1; x1 = 14; y0 = 5; }
    if (kind === 'small') { x0 = 3; x1 = 12; y0 = 6; }
    if (kind === 'square') { n = 7; y0 = 5; }
    const cx = (x0 + x1) / 2, rx = (x1 - x0 + 1) / 2, ry = (y1 - y0 + 1) / 2, cy = y0 + ry - 0.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - cx) / rx, dy = Math.abs(y - cy) / ry;
      if (Math.pow(dx, n) + Math.pow(dy, n) <= 1) m[y][x] = true;
    }
    return m;
  }

  const expand = (part) => {
    const a = part.px.slice();
    if (part.m) part.px.forEach(([x, y]) => { if (15 - x !== x) a.push([15 - x, y]); });
    return a;
  };

  // mode: 'walk' | 'idle' | 'sit' | 'held', phase 0..3, closed: 눈 감기
  function compose(k, mode, phase, closed) {
    const d = A[k] || A.deer;
    const pal = Object.assign({ o: OUT, e: OUT, c: '#ff9aa8', f: OUT, w: '#ffffff', l: '#ffffff' }, d.pal);
    const fill = Array.from({ length: H }, () => Array(W).fill(null));
    const top = Array.from({ length: H }, () => Array(W).fill(null));
    let dy = 0;
    if (d.float) dy = (mode === 'walk' || mode === 'held') ? (phase < 2 ? -1 : 0) : 0;
    else if (mode === 'walk') dy = (phase === 0 || phase === 2) ? -1 : 0;
    else if (mode === 'sit') dy = 1;
    else if (mode === 'held') dy = -1;
    const put = (L, x, y, c) => { y += dy; if (x >= 0 && x < W && y >= 0 && y < H) L[y][x] = c; };

    // 몸
    const m = mask(d.shape);
    (d.cut || []).forEach(([x, y]) => { m[y][x] = false; });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) put(fill, x, y, 'b');
    // 팔 (짧은 혹)
    if (!d.float) {
      const ly = mode === 'walk' && phase === 0 ? 9 : mode === 'held' ? 8 : 10;
      const ry = mode === 'walk' && phase === 2 ? 9 : mode === 'held' ? 8 : 10;
      put(fill, 1, ly, 'b'); put(fill, 14, ry, 'b');
    }
    const parts = d.parts || [];
    parts.filter((p) => p.layer === 'fill').forEach((p) => expand(p).forEach(([x, y]) => put(fill, x, y, p.c)));
    // 발
    if (!d.float) {
      const feet = (xs, y) => xs.forEach((x) => { if (y >= 0 && y < H) fill[y][x] = 'f'; });
      if (mode === 'sit') { feet([3, 12], 14); }
      else if (mode === 'held') { feet([5, 10], 13); feet(phase % 2 ? [5] : [10], 14); }
      else if (mode === 'walk' && phase === 0) { feet([4, 5], 13); feet([10, 11], 13); feet([10, 11], 14); }
      else if (mode === 'walk' && phase === 2) { feet([4, 5], 13); feet([4, 5], 14); feet([10, 11], 13); }
      else { feet([4, 5, 10, 11], 14); }
    }
    // 바깥선
    const out = fill.map((r) => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (fill[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => fill[y + b] && fill[y + b][x + a])) out[y][x] = 'o';
    }
    // 얼굴 무늬 (몸 위에만)
    const onBody = (x, y) => { const yy = y + dy; return yy >= 0 && yy < H && fill[yy][x] && fill[yy][x] !== 'f'; };
    parts.filter((p) => p.layer === 'face').forEach((p) => expand(p).forEach(([x, y]) => { if (onBody(x, y)) put(out, x, y, p.c); }));
    // 눈, 볼, 입
    const ey = d.eyeY || 9, sh = ey - 9;
    const eyes = d.eyes || [[5, ey], [10, ey]];
    eyes.forEach(([x, y], i) => {
      if (closed) { const x2 = i === 0 ? x - 1 : x + 1; put(out, x, y, 'o'); put(out, x2, y, 'o'); }
      else put(out, x, y, d.eye || 'e');
    });
    if (d.blush !== false) { put(out, eyes[0][0] - 1, eyes[0][1] + 1, 'c'); put(out, eyes[1][0] + 1, eyes[1][1] + 1, 'c'); }
    const mouth = mode === 'held' ? MOUTH.o : (MOUTH[d.mouth || 'dot'] || []);
    mouth.forEach(([x, y]) => put(out, x, y + sh, mode === 'held' ? 'o' : 'o'));
    // 떠 있는 장식
    parts.filter((p) => p.layer === 'free').forEach((p) => expand(p).forEach(([x, y]) => put(out, x, y, p.c)));
    return { rows: out.map((r) => r.map((c) => c || '.').join('')), pal };
  }

  function sprite(rows, pal, px, closed) {
    const h = rows.length, w = rows[0].length;
    let r = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        r += '<rect x="' + x + '" y="' + y + '" width="1.03" height="1.03" fill="' + (pal[ch] || OUT) + '"/>';
      }
    });
    return '<svg class="sp" viewBox="0 0 ' + w + ' ' + h + '" width="' + (w * px) + '" height="' + (h * px) + '" aria-hidden="true">' + r + '</svg>';
  }

  const cache = {};
  function frames(k, px) {
    if (!A[k] && k !== 'sunmu') k = 'deer';
    const key = k + '@' + px;
    if (cache[key]) return cache[key];
    if (k === 'sunmu') {
      const spx = Math.max(2, Math.round(px) - 1) * (px < 2 ? px / 2 : 1);
      const mk = (m, p, c) => sprite(sunmuFrame(m, p, c), SUNMU.pal, spx);
      const ink = {}; Object.keys(SUNMU.pal).forEach((c) => { ink[c] = '#2b2622'; });
      cache[key] = { walk: [0, 1, 2, 3].map((p) => mk('walk', p)), idle: mk('idle', 1), blink: mk('idle', 1, true), sit: mk('sit', 1, true),
        held: [0, 1].map((p) => mk('held', p)), shadow: sprite(sunmuFrame('idle', 1), ink, spx), whale: false,
        angry: sprite(sunmuFrame('idle', 1, false, true), SUNMU.pal, spx),
        angryHeld: [0, 2].map((p) => sprite(sunmuFrame('walk', p, false, true), SUNMU.pal, spx)) };
      return cache[key];
    }
    const mk = (mode, p, closed) => { const c = compose(k, mode, p, closed); return sprite(c.rows, c.pal, px); };
    cache[key] = {
      walk: [0, 1, 2, 3].map((p) => mk('walk', p)),
      idle: mk('idle', 1),
      blink: mk('idle', 1, true),
      sit: mk('sit', 1, true),
      held: [0, 1].map((p) => mk('held', p)),
      shadow: (() => { const c = compose(k, 'idle', 1); const ink = {}; c.rows.join('').split('').forEach((ch) => { ink[ch] = '#2b2622'; }); return sprite(c.rows, ink, px); })(),
      whale: !!A[k].float
    };
    return cache[key];
  }

  // 아이템
  const ITEMS = {
    heart: { label: '하트', rows: ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'] },
    snow: { label: '눈덩이', rows: ['..www..', '.wwwww.', 'wwwwwww', 'wwwwwgw', '.wwwgg.', '..ggg..'] },
    cookie: { label: '쿠키', rows: ['..kkk..', '.kdkkk.', 'kkkkdkk', 'kdkkkkk', '.kkkdk.', '..kkk..'] },
    rock: { label: '돌', rows: ['..ooo..', '.orrro.', 'orrqrro', 'orrrrqo', '.orrro.', '..ooo..'] }
  };
  const ITEM_PAL = { h: '#ff5d73', w: '#e3f1ff', g: '#8fb5d6', k: '#d9a05b', d: '#5a3a1e', o: '#2b2622', r: '#a39a90', q: '#6e645b' };
  const METEOR = ['......ffyy', '.....ffyyf', '...oooofyf', '..orrrrof.', '.orrqrrro.', '.orrrrqro.', '.orqrrrro.', '..orrrro..', '...oooo...'];
  const METEOR_PAL = { o: '#2b2622', r: '#8a7d72', q: '#5e544c', f: '#ff7a1a', y: '#ffd23f' };

  // 예전 코드와 같은 형태 유지 (rows/pal = 서 있는 모습)
  const ANIMALS = {};
  Object.keys(A).forEach((k) => {
    const c = compose(k, 'idle', 1);
    ANIMALS[k] = { label: A[k].label, rows: c.rows, pal: c.pal, float: !!A[k].float, locked: !!A[k].locked };
  });
  ANIMALS.sunmu = { label: SUNMU.label, rows: sunmuFrame('idle', 1), pal: SUNMU.pal, float: false, locked: true };

  root.EB_SPRITES = { ANIMALS, ITEMS, ITEM_PAL, METEOR, METEOR_PAL, sprite, compose, frames };
})(typeof window !== 'undefined' ? window : globalThis);
