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
    snowman: { label: '눈사람', locked: true, pal: { b: '#f7fbff', k: '#2b2622', y: '#ff8a3d', p: '#e5484d' }, mouth: 'none',
      parts: [P('k', rect(5, 1, 10, 3), false), P('k', rect(4, 4, 11, 4), false), F('y', [[8, 10], [9, 10], [10, 10]], false), F('p', rect(2, 12, 13, 12), false), F('k', [[7, 13]], false)] },
    dragon: { label: '꼬마 용', locked: true, pal: { b: '#7ed08f', l: '#e9f7c8', p: '#f6a646', t: '#f6d860' }, mouth: 'smile',
      parts: [P('t', [[4, 2], [4, 3], [5, 3]]), P('p', [[7, 3], [8, 2]], false), P('p', [[0, 6], [1, 6], [0, 7]]), one(P('b', [[14, 12], [15, 11]])), F('l', rect(5, 11, 10, 13), false)] },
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

  // ---------- 아기 순무: 작고 하찮은 버전 (점 눈, 콩알 귀, 뭉툭한 발) ----------
  const BABY = ['.n.n....n.n.', '.nnn....nnn.', '..n......n..', '..oooooooo..', '.ohhhhhhhho.', 'ohhhhhhhhhho', 'ohhoooooohho', 'ohoffffffoho', 'ohofeffefoho', 'ohocffffcoho', 'ohhoffnfohho', 'ohhhoooohhho', 'ohhhhhhhhhho', '.ohhhhhhhho.', '..oHo..oHo..', '..ooo..ooo..'];
  const BB = '............';
  function babyFrame(mode, phase, closed) {
    let r = BABY.slice();
    const n = r.length;
    if (closed) r = r.map((l) => (l.includes('e') ? l.replace(/e/g, 'f') : l));
    if (mode === 'walk' && (phase === 0 || phase === 2)) {
      r = r.slice(0, n - 2).concat([phase === 0 ? '..oHo...oo..' : '..oo...oHo..', phase === 0 ? '..ooo.......' : '.......ooo..']);
      return r.concat([BB]);
    }
    if (mode === 'sit') return [BB, BB].concat(r.slice(0, n - 3), ['.oHhhhhhhHo.', '.oooooooooo.']);
    if (mode === 'held') return babyFrame('walk', phase % 2 === 0 ? 0 : 2, closed);
    return [BB].concat(r);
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

  // ---------- 꾸미기 소품 (프레임에 직접 그려서 걷기·앉기·뒤집기를 그대로 따라감) ----------
  const ACC_PAL = { '1': '#e5484d', '2': '#ffffff', '3': '#2b2622', '4': '#3f9a74', '5': '#f48fb1', '6': '#ffd23f', '7': '#8b6440', '8': '#f6ecd8', '9': '#9ad0ff', '0': '#5aa0e8' };
  const ACC = {
    santa: { label: '산타 모자', slot: 'head', at: 'top', rows: ['......22.', '....11122', '..111111.', '.1111111.', '222222222'] },
    crown: { label: '왕관', slot: 'head', at: 'top', rows: ['6.66.6', '666666', '616616'] },
    ribbon: { label: '리본', slot: 'head', at: 'side', rows: ['55.55', '55355', '55.55'] },
    glasses: { label: '선글라스', slot: 'face', at: 'eye', rows: ['3333333333', '3933..3933'] },
    scarf: { label: '목도리', slot: 'neck', at: 'neck', rows: ['114411441144', '114411441144', '........11..'] },
    medal: { label: '우정 메달', slot: 'badge', at: 'neck', rows: ['.0.0.', '..6..', '.666.', '..6..'] },
    flowerpin: { label: '초록 꽃삔 (순무 에디션)', slot: 'head', at: 'side', rows: ['.4.4.', '44544', '.444.', '..4..'] },
    sprout: { label: '새싹삔 (출석 7일)', slot: 'head', at: 'side', rows: ['.44..', '4444.', '..4..', '..4..'] },
    starband: { label: '별 머리띠 (출석 30일)', slot: 'head', at: 'top', rows: ['..6..', '.666.', '66666', '.6.6.'] },
    rainbow: { label: '무지개 배지 (출석 100일)', slot: 'badge', at: 'neck', rows: ['1166', '6655', '5500'] },
    halo: { label: '천사 고리 (전설)', slot: 'head', at: 'top', rows: ['.666666.', '6......6', '.666666.'] },
    goldcrown: { label: '황금 왕관 (전설)', slot: 'head', at: 'top', rows: ['6.6.6.6', '6666666', '6166606', '6666666'] },
    aurora: { label: '오로라 망토 깃 (전설)', slot: 'neck', at: 'neck', rows: ['50945094509', '09450945094', '...4509....'] },
    earmuff: { label: '귀마개 (12월 한정)', slot: 'head', at: 'top', rows: ['.111111.', '1......1', '1......1', '55....55', '55....55'] },
    hanbok: { label: '색동 고름 (1월 한정)', slot: 'neck', at: 'neck', rows: ['1650946', '...1....', '...11...'] },
    choco: { label: '하트 머리핀 (2월 한정)', slot: 'head', at: 'side', rows: ['11.11', '11111', '.111.', '..1..'] },
    flowercrown: { label: '꽃 화관 (신화)', slot: 'head', at: 'top', rows: ['.5.6.5.6.', '545464545', '.4.4.4.4.'] },
    leafcape: { label: '세계수 잎 망토 (신화)', slot: 'neck', at: 'neck', rows: ['4b44b44b44b', 'b44b44b44b4', '.4b4...4b4.'] },
    umbrella: { label: '우산', slot: 'weather', at: 'over', rows: ['....000000....', '..0000000000..', '.000000000000.', '00000000000000', '......3.......', '......3.......'] }
  };
  const DESK = ['......8888......', '..777777777777..', '..7..........7..', '..7..........7..'];
  const ANCH = { chick: { top: 6, eye: 10, neck: 13 }, frog: { top: 3, eye: 4, neck: 12 }, whale: { top: 5, eye: 5, neck: 10 }, mushroom: { top: 2, eye: 10, neck: 13 },
    hedgehog: { top: 2, eye: 9, neck: 12 }, snowman: { top: 1, eye: 9, neck: 12 }, sunmu: { top: 2, eye: 11, neck: 16 }, sunmu_baby: { top: 4, eye: 9, neck: 13 } };
  const PAD = 6;

  const cache = {};
  function frames(k, px, acc) {
    if (!A[k] && k !== 'sunmu' && k !== 'sunmu_baby') k = 'deer';
    const list = String(acc || '').split(',').filter((a) => ACC[a]);
    const key = k + '@' + px + '@' + list.join(',');
    if (cache[key]) return cache[key];
    const isS = k === 'sunmu', isB = k === 'sunmu_baby';
    const spx = isS ? Math.max(2, Math.round(px) - 1) * (px < 2 ? px / 2 : 1) : px;
    const an = Object.assign({ top: 4, eye: 9, neck: 12 }, ANCH[k] || {});
    const base = (mode, p, closed, angry) => {
      if (isB) {
        const m = mode === 'study' ? 'sit' : mode;
        return { rows: babyFrame(m, p, closed), pal: SUNMU.pal, off: m === 'sit' ? 2 : 0 };
      }
      if (isS) {
        const m = mode === 'study' ? 'sit' : mode;
        const rows = sunmuFrame(m, p, closed, angry);
        const off = m === 'idle' ? 1 : m === 'sit' ? 3 : 0;
        return { rows, pal: SUNMU.pal, off };
      }
      const c = compose(k, mode === 'study' ? 'sit' : mode, p, closed);
      const off = mode === 'walk' && (p === 0 || p === 2) ? -1 : (mode === 'sit' || mode === 'study') ? 1 : mode === 'held' ? -1 : 0;
      return { rows: c.rows, pal: c.pal, off };
    };
    const stamp = (rows, art, x0, y0) => {
      art.forEach((line, dy) => {
        const y = y0 + dy; if (y < 0 || y >= rows.length) return;
        let r = rows[y].split('');
        for (let i = 0; i < line.length; i++) { const x = x0 + i; if (line[i] !== '.' && x >= 0 && x < r.length) r[x] = line[i]; }
        rows[y] = r.join('');
      });
    };
    const decorate = (b, mode) => {
      let rows = b.rows.slice();
      const W = rows[0].length, cx = W / 2;
      if (mode === 'study') stamp(rows, DESK.map((l) => l.slice(0, W)), Math.floor((W - 16) / 2), rows.length - DESK.length);
      if (!list.length) return rows;
      const blank = '.'.repeat(W);
      rows = Array(PAD).fill(blank).concat(rows);
      const o = PAD + b.off;
      list.forEach((a) => {
        const art = ACC[a].rows, w = art[0].length, h = art.length;
        let x0 = Math.round(cx - w / 2), y0;
        switch (ACC[a].at) {
          case 'top': y0 = an.top - h + 2; break;
          case 'side': x0 = Math.round(cx + 1); y0 = an.top - 2; break;
          case 'eye': y0 = an.eye - 1; break;
          case 'neck': x0 = Math.round(cx - 6); y0 = an.neck; break;
          case 'over': y0 = an.top - h - 1; break;
        }
        stamp(rows, art, x0, y0 + o);
      });
      return rows;
    };
    const mk = (mode, p, closed, angry) => { const b = base(mode, p, closed, angry); return sprite(decorate(b, mode), Object.assign({}, b.pal, ACC_PAL), spx); };
    const plain = base('idle', 1);
    const ink = {}; plain.rows.join('').split('').forEach((ch) => { ink[ch] = '#2b2622'; });
    const f = {
      walk: [0, 1, 2, 3].map((p) => mk('walk', p)),
      idle: mk('idle', 1),
      blink: mk('idle', 1, true),
      sit: mk('sit', 1, true),
      study: mk('study', 1, false),
      perch: mk('sit', 1, false),
      held: [0, 1].map((p) => mk('held', p)),
      shadow: sprite(plain.rows, ink, spx),
      whale: isS || isB ? false : !!A[k].float
    };
    if (isS || isB) {
      f.angry = mk('idle', 1, false, true);
      f.angryHeld = [0, 2].map((p) => mk('walk', p, false, true));
    }
    cache[key] = f;
    return f;
  }

  // 감정 표현 / 가위바위보 그림
  const EMO_PAL = { r: '#e5484d', k: '#2b2622', b: '#5aa0e8', w: '#ffffff', y: '#ffd23f', h: '#ff5d73', g: '#a39a90', o: '#2b2622' };
  const EMO = {
    angry: { label: '화남', rows: ['..r.r..', '.rr.rr.', '.......', '.rr.rr.', '..r.r..'] },
    sleepy: { label: '졸림', rows: ['kkkk...', '..k....', '.k.....', 'kkkk.kk', '......k', '.....kk'] },
    happy: { label: '신남', rows: ['...kkk.', '...k.kk', '...k...', '.kkk...', '.kkk...'] },
    sad: { label: '슬픔', rows: ['...b...', '..bbb..', '.bbbbb.', '.bbwbb.', '..bbb..'] },
    love: { label: '좋아', rows: ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'] },
    water: { label: '물', menu: false, rows: ['w...w', 'wbbbw', 'w...w', 'w...w', 'wwwww'] },
    stretch: { label: '기지개', menu: false, rows: ['k.....k', '.k...k.', '..kkk..', '..kkk..', '.k...k.'] },
    hungry: { label: '배고파', menu: false, rows: ['..ccc..', '.cdccc.', 'ccccdcc', 'cdccccc', '.cccdc.', '..ccc..'] }
  };
  EMO_PAL.c = '#d9a05b'; EMO_PAL.d = '#5a3a1e';

  // 바닥 가구, 케이크, 선물, 물고기, 덤불
  const norm = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, '.')); };
  const FURNI = {
    plant: { label: '화분', price: 10, rows: norm(['..4.4...', '.444.4..', '..4444..', '...44...', '..7777..', '.777777.', '.777777.', '..7777..']) },
    chair: { label: '의자', price: 12, rows: norm(['7.......', '7.......', '7.......', '77777777', '7......7', '7......7', '7......7']) },
    fire: { label: '모닥불', price: 18, rows: norm(['....1.....', '...161....', '..16661...', '..16661...', '.7777777..', '77.7.7.77.']), alt: norm(['...1......', '...161....', '..16661...', '...6661...', '.7777777..', '77.7.7.77.']) },
    tent: { label: '텐트', price: 25, rows: norm(['.......11.......', '......1111......', '.....111111.....', '....11133111....', '...1113333111...', '..111333333111..', '.11113333331111.', '1111133333311111']) },
    pond: { label: '연못', price: 30, rows: norm(['...000000000000000000...', '.00099000000000000000..', '000000000009900000000000', '.0000000000000000000000.']) }
  };

  // 가구 팔레트: 소품 색 + 나무, 돌, 유리 같은 색
  const FURNI_PAL = Object.assign({}, ACC_PAL, { m: '#7ef0d8', n: '#c9a6ff', o: '#3a2a5c', p: '#ffd6f0', q: '#5ad1ff', a: '#a8693f', b: '#8fd16f', c: '#5c3d2e', d: '#c9c2b8', e: '#ff9f43', f: '#7e57c2', g: '#2e7d4f', h: '#fff2a8', i: '#d6efff', j: '#e8b923', k: '#b8860b', l: '#ff6fae' });
  const FU = (label, price, cat, act, rows, more) => Object.assign({ label, price, cat, act, rows: norm(rows) }, more || {});
  Object.assign(FURNI.plant, { cat: 'nature', act: 'look' });
  Object.assign(FURNI.chair, { cat: 'home', act: 'perch' });
  Object.assign(FURNI.fire, { cat: 'play', act: 'warm' });
  Object.assign(FURNI.tent, { cat: 'play', act: 'nap' });
  Object.assign(FURNI.pond, { cat: 'nature', act: 'fish' });
  Object.assign(FURNI, {
    // 자연
    flower: FU('꽃밭', 8, 'nature', 'look', ['.5..1..6..5.', '545414464545', '.4..4..4..4.', 'b4bb4bb4bb4b']),
    sunflower: FU('해바라기', 10, 'nature', 'look', ['.666.', '67776', '67776', '.666.', '..4..', '.44..', '..4..', '..4..']),
    tree: FU('나무', 20, 'nature', 'look', ['...gggg...', '.gg44ggg..', 'gg444b4gg.', 'g4b44444gg', 'gg444b44g.', '.gg4444gg.', '...gggg...', '....cc....', '....cc....', '...cccc...']),
    pine: FU('소나무', 20, 'nature', 'look', ['....g....', '...ggg...', '..gg4gg..', '...ggg...', '..gg4gg..', '.gggg4gg.', '..ggggg..', '.gg4gggg.', 'ggggg4ggg', '....c....', '....c....']),
    cactus: FU('선인장', 12, 'nature', 'look', ['..4...', '..44.4', '4.4444', '444.4.', '..44..', '.aaaa.', '.aaaa.']),
    mush: FU('버섯', 10, 'nature', 'look', ['.1111.', '112211', '111111', '..88..', '..88..']),
    rock: FU('바위', 8, 'nature', 'perch', ['..ddd...', '.ddddd..', 'dddd2ddd', 'dddddddd']),
    // 집과 생활
    house: FU('우리 집', 60, 'home', 'house', ['.......11.......', '......1111......', '.....111111.....', '....11111111....', '...1111111111...', '..111111111111..', '.11111111111111.', '..888888888888..', '..8ii88888ii88..', '..8ii88aa8ii88..', '..88888aa88888..', '..88888aa88888..', '..88888a688888..', '..88888aa88888..']),
    doghouse: FU('작은 집', 30, 'home', 'house', ['....00....', '...0000...', '..000000..', '.00000000.', '..888888..', '..883388..', '..833338..', '..833338..']),
    bench: FU('벤치', 15, 'home', 'perch', ['aaaaaaaaaaaa', '............', 'aaaaaaaaaaaa', 'c..........c', 'c..........c']),
    table: FU('탁자', 14, 'home', 'look', ['aaaaaaaaaa', '.c......c.', '.c......c.', '.c......c.']),
    bed: FU('침대', 30, 'home', 'nap', ['a...........', 'a22.........', 'a2255555555a', 'a5555555555a', 'aaaaaaaaaaaa', 'c..........c']),
    lamp: FU('가로등', 18, 'home', 'look', ['.333.', '3hhh3', '.333.', '..3..', '..3..', '..3..', '..3..', '..3..', '.333.'], { glow: true }),
    mailbox: FU('우체통', 15, 'home', 'look', ['.1111.', '111111', '1122110', '111111', '..3...', '..3...', '..3...']),
    sign: FU('팻말', 6, 'home', 'look', ['aaaaaaa', 'a88888a', 'aaaaaaa', '...c...', '...c...']),
    fence: FU('울타리', 6, 'home', 'look', ['8.8.8.8.8', '888888888', '8.8.8.8.8', '888888888', '8.8.8.8.8']),
    rug: FU('러그', 10, 'home', 'perch', ['.l5l5l5l5l5l.', 'l5l5l5l5l5l5l']),
    shelf: FU('책장', 22, 'home', 'study', ['cccccccc', 'c1045e1c', 'cccccccc', 'c60f41ec', 'cccccccc', 'c.....cc']),
    desk: FU('책상', 20, 'home', 'study', ['.....9..', '....999.', 'aaaaaaaa', 'c......c', 'c......c']),
    tv: FU('텔레비전', 25, 'home', 'watch', ['.3....3.', '..3..3..', '33333333', '3ii9ii93', '3i9ii9i3', '33333333', '..3..3..']),
    piano: FU('피아노', 40, 'home', 'dance', ['3333333333', '3333333333', '2323223232', '2222222222', '3........3', '3........3']),
    // 놀이
    swing: FU('그네', 25, 'play', 'swing', ['cccccccccc', 'c.3....3.c', 'c.3....3.c', 'c.3....3.c', 'c.aaaaaa.c', 'c........c', 'c........c']),
    slide: FU('미끄럼틀', 30, 'play', 'slide', ['0.........', '0000......', '0.000.....', '0...000...', '0.....000.', '0.......00']),
    ball: FU('공', 6, 'play', 'kick', ['.121.', '12121', '21212', '.121.']),
    tramp: FU('트램펄린', 28, 'play', 'bounce', ['.0000000000.', '000000000000', '3..........3', '3..........3']),
    sandbox: FU('모래놀이', 16, 'play', 'look', ['.......1....', '......111...', 'aaaaaaaaaaaa', 'a6666666666a', 'aaaaaaaaaaaa']),
    // 계절 한정 (그 달에만 살 수 있어요)
    xtree: FU('크리스마스 트리', 0, 'season', 'look', ['....6....', '...ggg...', '..g1gg5..', '...ggg...', '..gg6g1..', '.g5gggg6.', '..ggg1g..', '.g6gg5ggg', 'gg1gggg6g', '....c....', '...111...'], { alt: norm(['....6....', '...ggg...', '..g6gg1..', '...ggg...', '..gg1g5..', '.g6gggg1.', '..ggg5g..', '.g1gg6ggg', 'gg5gggg1g', '....c....', '...111...']), season: 12, sp: 40 }),
    snowdeco: FU('눈사람 장식', 0, 'season', 'look', ['..333..', '..333..', '.22222.', '.23232.', '.22e22.', '..111..', '2222222', '2223222', '2222222', '.22222.'], { season: 12, sp: 30 }),
    kite: FU('방패연', 0, 'season', 'look', ['1111111', '1.2.2.1', '1..6..1', '1.2.2.1', '1111111', '...3...', '..3....', '...3...'], { season: 1, sp: 30 }),
    luckybag: FU('복주머니', 0, 'season', 'look', ['..1.1..', '...6...', '.11111.', '1116111', '1166611', '1116111', '.11111.'], { season: 1, sp: 30 }),
    heartbal: FU('하트 풍선', 0, 'season', 'look', ['.11.11.', '1111111', '1121111', '.11111.', '..111..', '...1...', '...3...', '..3....', '...3...'], { season: 2, sp: 30 }),
    chocobox: FU('초콜릿 상자', 0, 'season', 'look', ['....1....', '...111...', 'ccc1c1ccc', 'c7c7c7c7c', 'ccccccccc', 'c7c7c7c7c', 'ccccccccc'], { season: 2, sp: 30 }),
    // 전설: 황금 왕국 (아주 비싸고 반짝여요)
    castle: FU('황금 성', 400, 'legend', 'house', ['j.....j...j.....j', 'jjj..jjj.jjj..jjj', 'jkj..jkjjjkj..jkj', 'jjjjjjjjjjjjjjjjj', 'jjjjjjj1jjjjjjjjj', 'jjkjjjj1jjjjkjjjj', 'jjjjjjjjjjjjjjjjj', 'jjjjjj333jjjjjjjj', 'jjjjjj333jjjjjjjj', 'kkkkkk333kkkkkkkk'], { legend: true }),
    fountain: FU('무지개 분수', 300, 'legend', 'look', ['....9.9....', '...9.9.9...', '..1e6450f..', '....999....', '..d99999d..', '.ddddddddd.', 'dd9999999dd', '.ddddddddd.'], { alt: norm(['...9.9.9...', '..9.9.9.9..', '..f0546e1..', '....999....', '..d99999d..', '.ddddddddd.', 'dd9999999dd', '.ddddddddd.']), legend: true }),
    throne: FU('황금 왕좌', 250, 'legend', 'perch', ['.j.j.j.', 'jjjjjjj', 'j11111j', 'j11111j', 'jjjjjjj', 'j.....j', 'k.....k'], { legend: true }),
    starlamp: FU('별빛 가로등', 200, 'legend', 'look', ['..6..', '.666.', '66h66', '.6.6.', '..k..', '..k..', '..k..', '..k..', '.kkk.'], { legend: true, glow: true }),
    sapling: FU('세계수 묘목', 900, 'myth', 'look', ['...m.m...', '..mbbbm..', '.mbgbbbm.', '..bgbgb..', '...bcb...', '....c....', '..ddcdd..', '.ddddddd.'], { myth: true, alt: norm(['..m...m..', '..mbbbm..', '.mbgbbbm.', '.mbgbgbm.', '...bcb...', '....c....', '..ddcdd..', '.ddddddd.']) }),
    fairylamp: FU('요정 등불', 500, 'myth', 'look', ['..3..', '.333.', '3hmh3', '3mhm3', '3hmh3', '.333.', '..3..', '..3..', '..3..', '.333.'], { myth: true, glow: true }),
    glowshroom: FU('빛나는 버섯', 500, 'myth', 'look', ['.mm.....', 'mmmm..n.', 'mqmm.nnn', '.cc.nnnn', '.cc..cc.', 'bbbbbbbb'], { myth: true, glow: true }),
    crystal: FU('수정 군락', 700, 'myth', 'look', ['...q....', '..qq..n.', '..qiq.nn', '.qqiq.nn', '.qiqqnnn', 'qqqiqnnn', 'dddddddd'], { myth: true }),
    spring: FU('요정의 샘', 800, 'myth', 'fish', ['..m...m..', '...m.m...', '.ddqqqdd.', 'dqqiqqiqd', 'dqqqqqqqd', '.ddddddd.'], { myth: true, alt: norm(['...m.m...', '..m...m..', '.ddqqqdd.', 'dqiqqiqqd', 'dqqqqqqqd', '.ddddddd.']) }),
    dragonst: FU('용 석상', 350, 'legend', 'look', ['.......dd.', '......dddd', '..d..dd3d.', '.dddddddd.', 'dddddddd..', 'd.dddddd..', '..d....d..', 'kkkkkkkkkk'], { legend: true })
  });
  // 땅과 배경 테마
  const GROUNDS = { none: ['없음', 0], grass: ['잔디', 10], snow: ['눈밭', 10], sand: ['모래사장', 10], wood: ['나무 마루', 15], flower: ['꽃길', 20], brick: ['벽돌 길', 15], gold: ['황금 길 (전설)', 150], moss: ['빛나는 이끼 (신화)', 400] };
  const BACKDROPS = { none: ['없음', 0], hills: ['언덕', 15], city: ['도시', 20], forest: ['숲', 20], sea: ['바다', 20], sky: ['밤하늘 별', 25], kingdom: ['황금 왕국 (전설)', 200], worldtree: ['세계수의 숲 (신화)', 1000] };
  const FURNI_CATS = { nature: '자연', home: '집과 생활', play: '놀이', season: '이번 달 한정', legend: '전설 · 황금 왕국', myth: '신화 · 세계수의 숲' };
  const CAKE = norm(['...1....', '...2....', '55555555', '88888888', '55555555', '88888888']);
  const GIFT = norm(['..6..6..', '...66...', '11166111', '11166111', '66666666', '11166111', '11166111']);
  const BUSH = norm(['....444..44...', '..444444444...', '.44444444444..', '4444444444444.', '44444444444444', '44444444444444', '.444444444444.', '..4444444444..']);
  const FISH_ROWS = norm(['..fff..f', '.fffffff', 'fff3fff.', '.fffffff', '..fff..f']);
  // 물고기: [이름, 몸 색, 모양, 희귀도 1~5, 무늬 색]. 앞 8마리는 예전 도감 순서 그대로
  const FISH_SHAPES = {
    n: norm(['..fff..f', '.fffffff', 'fff3fff.', '.fffffff', '..fff..f']),
    s: norm(['..fgf..f', '.fgffgff', 'fg3fgff.', '.fgffgff', '..fgf..f']),
    l: norm(['.ffffffff..', 'f3fffffffff', '.fffffffff.', '.........f.']),
    r: norm(['.f.f.f.', 'fffffff', 'ff3ffgf', 'fffffff', '.f.f.f.']),
    p: norm(['.ffffff..', 'fff3ffff.', 'ffffffffg', '.ffffff..']),
    b: norm(['....f......', '.fffffff..f', 'ff3fffffff.', '.fggggggg.f', '....f......']),
    t: norm(['..f....', '.fff..f', 'ff3ffff', '.ffff.f', '..ff...', '...f...'])
  };
  const FISH = [['붕어', '#c9a24a', 'n', 1], ['금붕어', '#f08a3c', 'n', 1], ['송사리', '#9ab3c9', 'n', 1], ['잉어', '#e5484d', 'n', 2], ['메기', '#6b5a48', 'l', 2], ['열대어', '#3fb3d0', 's', 2, '#ffd23f'], ['무지개송어', '#d87ab0', 'n', 3], ['황금잉어', '#ffd23f', 'n', 4],
    ['피라미', '#b9c8d6', 'n', 1, '#e58fa8'], ['버들치', '#a89a7a', 'n', 1], ['미꾸라지', '#8a7a50', 'l', 1], ['블루길', '#5d7aa8', 's', 1, '#e8a040'], ['배스', '#5c7a3a', 's', 2, '#3a4f24'], ['꺽지', '#7a6a4a', 's', 2, '#4a3f2a'],
    ['쏘가리', '#c9a24a', 's', 3, '#5a3a24'], ['산천어', '#9aa8b8', 's', 3, '#6a5a8a'], ['은어', '#cfd8de', 'n', 2], ['연어', '#e07a5a', 'n', 3], ['뱀장어', '#4a4a3a', 'l', 3], ['가물치', '#3a3a30', 'l', 3, '#6a6a50'],
    ['고등어', '#3a6a8a', 's', 1, '#1f3f5a'], ['꽁치', '#7a9ab8', 'l', 1], ['전갱이', '#a8b8c0', 'n', 1], ['우럭', '#5a4a40', 'n', 2], ['참돔', '#e8707a', 'n', 3], ['광어', '#8a7a60', 'p', 2, '#5a4a3a'], ['가자미', '#a08a6a', 'p', 2, '#6a5a40'],
    ['복어', '#e8d090', 'r', 2, '#5a4a30'], ['구피', '#ff8ab0', 't', 1, '#5ad1ff'], ['엔젤피시', '#e8e0c0', 's', 2, '#3a3a3a'], ['흰동가리', '#ff8a30', 's', 2, '#ffffff'], ['블루탱', '#3a6ad8', 's', 3, '#ffd23f'], ['피라냐', '#8a8a9a', 'n', 3, '#e5484d'],
    ['아로와나', '#c0c8a0', 'l', 4], ['참치', '#2a4a7a', 'b', 4, '#c8d0d8'], ['개복치', '#a8b0b8', 'r', 4, '#7a8088'], ['가오리', '#7a8a9a', 'p', 3, '#5a6a7a'], ['청새치', '#2a5aa8', 'b', 4, '#8ac0ff'], ['상어', '#7a8a98', 'b', 5, '#ffffff'], ['철갑상어', '#6a6a5a', 'l', 5, '#4a4a3a'],
    ['무지개 잉어 (신화)', '#ff8ab0', 's', 5, '#8fd3ff'], ['요정 물고기 (신화)', '#c8fff4', 't', 5, '#ffd6f0']];
  const fishSprite = (i, px, hidden) => { const f = FISH[i]; return sprite(FISH_SHAPES[f[2]] || FISH_SHAPES.n, { f: hidden ? '#cfc6ba' : f[1], g: hidden ? '#bdb3a6' : (f[4] || f[1]), '3': '#2b2622' }, px); };
  const RPS = {
    rock: { label: '바위', rows: ['..ooo..', '.oggggo', 'oggkggo', 'ogggkgo', '.oggggo', '..oooo.'] },
    scissors: { label: '가위', rows: ['k...k', '.k.k.', '..k..', 'rr.rr', 'rr.rr'] },
    paper: { label: '보', rows: ['ooooo', 'owwwo', 'okkko', 'owwwo', 'okkko', 'ooooo'] }
  };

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

  ITEMS.gift = { label: '선물', rows: GIFT.map((r) => r.replace(/1/g, 'R').replace(/6/g, 'Y')) };
  ITEM_PAL.R = '#e5484d'; ITEM_PAL.Y = '#ffd23f';
  root.EB_SPRITES = { FISH_SHAPES, fishSprite, FURNI_PAL, GROUNDS, BACKDROPS, FURNI_CATS, ANIMALS, ITEMS, ITEM_PAL, METEOR, METEOR_PAL, ACC, ACC_PAL, EMO, EMO_PAL, RPS, FURNI, CAKE, GIFT, BUSH, FISH, FISH_ROWS, sprite, compose, frames };
})(typeof window !== 'undefined' ? window : globalThis);
