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
    polarbear: { label: '북극곰', pal: { b: '#f6f8fb', l: '#ffffff', p: '#dfe6ee', n: '#2b2622' }, mouth: 'none',
      parts: [...EARS.bear('b', 'p'), F('l', rect(6, 10, 9, 11), false), F('n', [[7, 10], [8, 10]], false)] },
    reindeer: { label: '루돌프', locked: true, pal: { b: '#a8774f', l: '#e6c9a8', p: '#e6c9a8', t: '#6b4a2a', n: '#e5484d' }, mouth: 'none',
      parts: [P('t', [[5, 3], [5, 2], [5, 1], [4, 1], [4, 0], [6, 0], [3, 2]]), ...EARS.side('b', 'p'), F('l', rect(6, 10, 9, 11), false), F('n', [[7, 10], [8, 10], [7, 9], [8, 9]], false)] },
    otter: { label: '수달', pal: { b: '#8a6a4a', l: '#e6d2b8', n: '#2b2622' }, mouth: 'none',
      parts: [P('b', [[3, 4], [4, 4]]), F('l', rect(4, 8, 11, 12), false), F('n', [[7, 9], [8, 9]], false)] },
    hamster: { label: '햄스터', shape: 'wide', pal: { b: '#f0b878', l: '#fff4e4', p: '#f6a5a5' }, mouth: 'cat',
      parts: [...EARS.mouse('b', 'p'), F('l', rect(3, 9, 12, 13), false)] },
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


  // ---------- 노말 순무: 카피바라 잠옷을 벗은 아기 사슴 인형 (스킨용 몸) ----------
  // 동글동글한 얼굴, 눈가 크림색 무늬, 갈색 코, 작은 뿔, 통통한 몸과 크림색 배
  const FAWN_PAL = { b: '#7ac8ff', r: '#ff5d8f', o: '#6a4a32', h: '#caa27a', H: '#ad855c', l: '#f4e4c6', e: '#2b1a10', w: '#ffffff', n: '#6a3a22', m: '#b98a5e', a: '#a87a4e', A: '#c99c6a', i: '#f4e4c6', c: '#f2b0a0', y: '#fff3c4', t: '#f4e4c6' };
  const MIR = (h) => h + h.split('').reverse().join('');
  const FAWN = ['....a.a..', '....aaa..', '.oo..a...', 'oiio.aooo', 'oiiiohhhh', '.oiihhhhh', '..ohhhhhh', '..ohhhhhh', '.ohlllhhh', '.ohlwelhh', '.ohleelhh', '.ohllllnn', '..ohlllnn', '..ohlllll', '...ohllll', '....oohhh', '...ohhhhl', '..ohhhhll', '.oHhhhlll', 'oHHhhhlll', 'oHHhhllll', '.oohhhlll', '..ohhhlll', '..ohhhhll', '...ohhhhh', '...oHHooo'].map(MIR);
  function fawnFrame(mode, phase, closed, v) {
    let r = FAWN.slice();
    const vs = String(v || '').split('+');
    const has = (k) => vs.includes(k);
    const put = (y, x, c) => { r[y] = r[y].slice(0, x) + c + r[y].slice(x + 1); };
    const both = (y, x, c) => { put(y, x, c); put(y, 17 - x, c); };
    // 순무는 실눈을 뜨지 않아요: 눈은 늘 동그랗게 두고, 감정은 몸으로 표현해요
    // 귀 쫑긋 / 귀 처짐
    if (has('earL')) { r[2] = '.....a' + r[2].slice(6); r[3] = '.oo..a' + r[3].slice(6); r[4] = 'oiioo' + r[4].slice(5); r[5] = '.oohh' + r[5].slice(5); }
    if (has('earR')) { r[2] = r[2].slice(0, 12) + 'a.....'; r[3] = r[3].slice(0, 12) + 'a..oo.'; r[4] = r[4].slice(0, 13) + 'ooiio'; r[5] = r[5].slice(0, 13) + 'hhoo.'; }
    if (has('droop')) { [2, 3, 4].forEach((y) => [0, 1, 2, 3].forEach((x) => both(y, x, '.'))); both(4, 4, 'o'); [[5, 0, 'o'], [5, 1, 'i'], [5, 2, 'i'], [5, 3, 'o'], [6, 0, 'o'], [6, 1, 'i'], [6, 2, 'o'], [7, 1, 'o']].forEach(([y, x, c]) => both(y, x, c)); }
    // 팔: 한쪽 흔들기 / 양팔 번쩍
    if (has('wave1')) { r[16] = r[16].slice(0, 15) + 'oo.'; r[17] = r[17].slice(0, 15) + 'oHo'; r[18] = r[18].slice(0, 15) + 'Ho.'; r[19] = r[19].slice(0, 16) + 'o.'; r[20] = r[20].slice(0, 16) + 'o.'; }
    if (has('wave2')) { r[15] = r[15].slice(0, 15) + '.oo'; r[16] = r[16].slice(0, 15) + 'oHo'; r[17] = r[17].slice(0, 15) + 'Ho.'; r[18] = r[18].slice(0, 15) + 'o..'; r[19] = r[19].slice(0, 16) + 'o.'; r[20] = r[20].slice(0, 16) + 'o.'; }
    if (has('up')) {   // 양팔을 위로
      [[18, 1, '.'], [18, 2, 'o'], [19, 0, '.'], [19, 1, '.'], [19, 2, 'o'], [20, 0, '.'], [20, 1, '.'], [20, 2, 'o'], [14, 1, 'o'], [14, 2, 'o'], [15, 0, 'o'], [15, 1, 'H'], [15, 2, 'H'], [15, 3, 'o'], [16, 0, 'o'], [16, 1, 'H'], [16, 2, 'H'], [17, 1, 'o'], [17, 2, 'H']].forEach(([y, x, c]) => both(y, x, c));
    }
    if (has('out')) {   // 양팔을 옆으로 살짝 들기 (동그란 손)
      [[19, 0, '.'], [19, 1, '.'], [19, 2, 'o'], [20, 0, '.'], [20, 1, '.'], [20, 2, 'o'], [16, 1, 'o'], [16, 2, 'o'], [17, 0, 'o'], [17, 1, 'H'], [17, 2, 'H'], [18, 0, 'o'], [18, 1, 'o'], [18, 2, 'H']].forEach(([y, x, c]) => both(y, x, c));
    }
    const noArms = () => [[18, 1, '.'], [18, 2, 'o'], [19, 0, '.'], [19, 1, '.'], [19, 2, 'o'], [20, 0, '.'], [20, 1, '.'], [20, 2, 'o']].forEach(([y, x, c]) => both(y, x, c));
    if (has('cover')) {   // 슬플 때: 동그란 손으로 두 눈을 가려요
      noArms();
      [[8, 4, 'o'], [8, 5, 'o'], [9, 3, 'o'], [9, 4, 'H'], [9, 5, 'H'], [9, 6, 'o'], [10, 3, 'o'], [10, 4, 'H'], [10, 5, 'H'], [10, 6, 'o'], [11, 4, 'o'], [11, 5, 'o'], [12, 3, 'o'], [13, 3, 'o']].forEach(([y, x, c]) => both(y, x, c));
    }
    if (has('heart')) {   // 사랑: 가슴 앞에서 두 손으로 하트
      noArms();
      [[14, 7, 'r'], [15, 6, 'r'], [15, 7, 'r'], [15, 8, 'r'], [16, 7, 'r'], [16, 8, 'r'], [17, 8, 'r']].forEach(([y, x, c]) => both(y, x, c));
      both(14, 8, 'l'); both(16, 6, 'l'); both(17, 7, 'l');
      [[15, 4, 'o'], [15, 5, 'o'], [16, 3, 'o'], [16, 4, 'H'], [16, 5, 'H'], [16, 6, 'o'], [17, 3, 'o'], [17, 4, 'H'], [17, 5, 'H'], [17, 6, 'o'], [18, 4, 'o'], [18, 5, 'o']].forEach(([y, x, c]) => both(y, x, c));
    }
    if (has('hug')) {   // 두 팔을 모아 가슴 앞에서 꼭 (몸을 웅크리며)
      [[18, 1, '.'], [18, 2, 'o'], [19, 0, '.'], [19, 1, '.'], [19, 2, 'o'], [20, 0, '.'], [20, 1, '.'], [20, 2, 'o']].forEach(([y, x, c]) => both(y, x, c));
      [[16, 3, 'o'], [17, 3, 'H'], [17, 4, 'o'], [18, 3, 'o'], [18, 4, 'H'], [18, 5, 'H'], [18, 6, 'o'], [19, 5, 'o'], [19, 6, 'H'], [19, 7, 'H'], [19, 8, 'o'], [20, 7, 'o'], [20, 8, 'H']].forEach(([y, x, c]) => both(y, x, c));
    }
    if (has('footL')) { const y = r.length - 1; put(y, 4, 'o'); put(y, 5, 'o'); put(y - 1, 4, 'H'); }
    if (has('footR')) { const y = r.length - 1; put(y, 12, 'o'); put(y, 13, 'o'); put(y - 1, 13, 'H'); }
    if (has('tilt')) r = r.map((row, y) => (y < 15 ? '.' + row.slice(0, 17) : row));
    if (has('tiltR')) r = r.map((row, y) => (y < 15 ? row.slice(1) + '.' : row));
    if (has('slump')) r = [BL].concat(r.slice(0, 15), r.slice(16));   // 고개를 푹 숙이기
    if (mode === 'walk') {
      const body = r.slice(0, r.length - 2);
      const B2 = '...ohhhhhhhhhho...', feet = [[B2, '...oooooooooHHo...'], [B2, '...oHHooooooHHo...'], [B2, '...oHHooooooooo...'], [B2, '...oHHooooooHHo...']][phase % 4];
      if (phase % 2 === 0) return body.concat([feet[0], feet[1], BL]);   // 깡총 위로
      return [BL].concat(body, feet);
    }
    if (mode === 'sit') return [BL, BL, BL].concat(r.slice(0, 21), ['..oHHhhhhhhhhHHo..', '..oooooooooooooo..']);
    if (mode === 'held') return [BL].concat(r);
    if (has('hop')) return r.concat([BL]);   // 콩 뛰기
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
    nightcap: { label: '잠옷 모자', slot: 'head', at: 'top', hidden: true, rows: ['....2.', '...0..', '..000.', '.0000.', '999999'] },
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
    hanbok: { label: '색동 고름 (1월 한정)', slot: 'neck', at: 'neck', rows: ['16509461', '...1....', '...11...'] },
    choco: { label: '하트 머리핀 (2월 한정)', slot: 'head', at: 'side', rows: ['11.11', '11111', '.111.', '..1..'] },
    flowercrown: { label: '꽃 화관 (신화)', slot: 'head', at: 'top', rows: ['.5.6.5.6.', '545464545', '.4.4.4.4.'] },
    leafcape: { label: '세계수 잎 망토 (신화)', slot: 'neck', at: 'neck', rows: ['4b44b44b44b', 'b44b44b44b4', '.4b4...4b4.'] },
    umbrella: { label: '우산', slot: 'weather', at: 'over', rows: ['....000000....', '..0000000000..', '.000000000000.', '00000000000000', '......3.......', '......3.......'] }
  };
  // 손에 드는 소품
  Object.assign(ACC, {
    bouquet: { label: '꽃다발', slot: 'hand', at: 'hand', rows: ['515', '656', '.4.', '.4.'] },
    candy: { label: '막대 사탕', slot: 'hand', at: 'hand', rows: ['.55.', '5225', '.55.', '..7.', '..7.'] },
    flag: { label: '응원 깃발', slot: 'hand', at: 'hand', rows: ['7111', '7111', '7...', '7...', '7...'] },
    wand: { label: '별 지팡이', slot: 'hand', at: 'hand', rows: ['.6.', '666', '.6.', '.7.', '.7.', '.7.'] },
    sword: { label: '용사의 검', slot: 'hand', at: 'hand', rows: ['..9', '.9.', '9..', '66.', '7..'] },
    starscepter: { label: '별의 홀', slot: 'hand', at: 'hand', rows: ['6.6.6', '.666.', '66966', '.666.', '..6..', '..6..', '..6..'] },
    worldbranch: { label: '세계수 가지', slot: 'hand', at: 'hand', rows: ['5b.5', 'b4b4', '.b4.', '..7.', '..7.', '..7.'] },
    starcrown: { label: '별의 왕관', slot: 'head', at: 'top', rows: ['6.9.6.9.6', '696969696', '666666666'] }
  });
  // 등급: 0 일반, 1 고급, 2 희귀, 3 영웅, 4 전설, 5 신화
  const TIERS = [['일반', '#8a8a8a'], ['고급', '#3f9a56'], ['희귀', '#3b82f6'], ['영웅', '#a855f7'], ['전설', '#e8a317'], ['신화', '#ff4fa3']];
  const ACC_SHOP = { ribbon: [0, 10], scarf: [0, 15], santa: [0, 20], glasses: [0, 25], candy: [0, 20], flag: [0, 30],
    crown: [1, 80], bouquet: [1, 90], flowerpin: [1, 120],
    wand: [2, 220], sword: [2, 260], halo: [2, 300],
    aurora: [3, 550], goldcrown: [3, 700],
    flowercrown: [4, 1200], leafcape: [4, 1500], starscepter: [4, 1800],
    starcrown: [5, 3500], worldbranch: [5, 4000] };
  // 랜덤 상자에서만 나오는 소품
  Object.assign(ACC, {
    catears: { label: '고양이 귀', slot: 'head', at: 'top', rows: ['3.....3', '33...33', '353.353'], tier: 1, box: true },
    bunnyears: { label: '토끼 귀', slot: 'head', at: 'top', rows: ['.2...2.', '.25.25.', '.25.25.', '.22.22.'], tier: 2, box: true },
    devilhorns: { label: '꼬마 악마 뿔', slot: 'head', at: 'top', rows: ['1.....1', '11...11', '.1...1.'], tier: 2, box: true },
    piratehat: { label: '해적 모자', slot: 'head', at: 'top', rows: ['..33333..', '.3323233.', '333333333'], tier: 3, box: true },
    starwings: { label: '별빛 망토', slot: 'neck', at: 'neck', rows: ['6969696969', '9696969696', '.69.....96'], tier: 4, box: true },
    rainbowhalo: { label: '무지개 고리', slot: 'head', at: 'top', rows: ['.1e6409f.', 'f.......1', '.1e6409f.'], tier: 5, box: true }
  });
  Object.entries(ACC_SHOP).forEach(([k, [t, pr]]) => { if (ACC[k]) { ACC[k].tier = t; ACC[k].price = pr; } });
  // 발밑 오라 (CSS 로 그려요)
  const AURAS = {
    dust: { label: '뽀얀 먼지', tier: 0, price: 20 }, hearts: { label: '하트 방울', tier: 0, price: 40 },
    ring: { label: '무지개 고리', tier: 1, price: 120 }, leaves: { label: '살랑 풀잎', tier: 1, price: 150 },
    flame: { label: '불꽃', tier: 2, price: 300 }, ripple: { label: '물결', tier: 2, price: 300 }, frost: { label: '눈꽃', tier: 2, price: 320 },
    thunder: { label: '번개', tier: 3, price: 650 }, sakura: { label: '벚꽃 회오리', tier: 3, price: 700 },
    golden: { label: '황금 오라', tier: 4, price: 1600 }, shadow: { label: '그림자 불꽃', tier: 4, price: 1800 },
    galaxy: { label: '은하수', tier: 5, price: 5000 },
    bubbles: { label: '비눗방울', tier: 2, box: true }, heartstorm: { label: '하트 폭풍', tier: 3, box: true }, prism: { label: '프리즘', tier: 4, box: true }, starfall: { label: '별똥별 비', tier: 5, box: true }, worldtree: { label: '세계수의 축복', tier: 5, price: 6000 }
  };
  const DESK = ['......8888......', '..777777777777..', '..7..........7..', '..7..........7..'];
  const ANCH = { chick: { top: 6, eye: 10, neck: 13 }, frog: { top: 3, eye: 4, neck: 12 }, whale: { top: 5, eye: 5, neck: 10 }, mushroom: { top: 2, eye: 10, neck: 13 },
    hedgehog: { top: 2, eye: 9, neck: 12 }, snowman: { top: 1, eye: 9, neck: 12 }, sunmu: { top: 2, eye: 11, neck: 16 }, sunmu_baby: { top: 4, eye: 9, neck: 13 } };
  const PAD = 6;

  const cache = {};
  // 순무 특별 스킨: 잠옷 색을 바꾸고 모자를 씌워요
  const SKINS = {
    elf: { label: '엘프 순무', price: 600, pal: { h: '#8fd18f', H: '#5aa860', s: '#b6e6a8', p: '#e8c96a', z: '#d9b04a', r: '#c9a24a', m: '#e3c08e' },
      hat: { at: 'top', rows: ['..L.....L..', '.LGL...LGL.', 'LGYGLLLGYGL', '.LLGGYGGLL.'] } },
    wizard: { label: '마법사 잠옷 순무', price: 800, pal: { h: '#8a6ad8', H: '#6a4ab8', s: '#a98ae8', p: '#ffd23f', z: '#ffd23f', r: '#ffd23f', m: '#d9c0a0' },
      hat: { at: 'top', rows: ['.....Y.....', '....WWW....', '....WYW....', '...WWWWW...', '...WWWWWQ..', '..WWYWWWW..', '.WWWWWWWWW.', 'QQQQQQQQQQQ'] } }
  };
  const SK = (label, price, pal, at, rows, box) => ({ label, price, pal, hat: { at, rows }, box: !!box });
  Object.assign(SKINS, {
    santa: SK('산타 순무', 500, { h: '#e5484d', H: '#b83a3e', s: '#ff7a7a', p: '#ffffff', z: '#ffffff', r: '#ffffff' }, 'top', ['......TT.', '....EEE..', '..EEEEE..', 'TTTTTTTTT']),
    bee: SK('꿀벌 순무', 600, { h: '#ffd23f', H: '#e8b923', s: '#ffe680', p: '#2b2622', z: '#2b2622', r: '#2b2622' }, 'top', ['.K.....K.', '..K...K..', '...KYK...']),
    pirate: SK('해적 순무', 700, { h: '#3a3a50', H: '#26263a', s: '#5a5a74', p: '#ffd23f', z: '#e5484d', r: '#ffd23f' }, 'top', ['..KKKKK..', '.KKTKTKK.', 'KKKKKKKKK']),
    hanbok: SK('한복 순무', 800, { h: '#ff8ab0', H: '#e56a92', s: '#ffc0d4', p: '#3b82f6', z: '#ffd23f', r: '#3b82f6' }, 'top', ['...KKK...', '..KKKKK..', '.KKKKKKK.']),
    knight: SK('기사 순무', 900, { h: '#c9d2dc', H: '#9aa4b0', s: '#eef2f6', p: '#3b82f6', z: '#ffd23f', r: '#3b82f6' }, 'top', ['....E....', '..SSSSS..', '.SSSSSSS.', '.SKKKKKS.']),
    ninja: SK('닌자 순무', 900, { h: '#2b2b3a', H: '#1a1a26', s: '#44445a', p: '#e5484d', z: '#e5484d', r: '#e5484d' }, 'top', ['K.......K', 'KKKKKKKKK', '.K..E..K.']),
    astro: SK('우주비행사 순무', 1000, { h: '#f2f4f8', H: '#c9d2dc', s: '#ffffff', p: '#3b82f6', z: '#e5484d', r: '#3b82f6' }, 'top', ['..SSSSS..', '.SCCCCCS.', 'SCCTCCCCS', 'SCCCCCCCS']),
    angel: SK('천사 순무', 0, { h: '#ffffff', H: '#e6e0f0', s: '#fffaf0', p: '#ffd23f', z: '#ffd23f', r: '#ffd23f' }, 'top', ['..YYYYY..', '.Y.....Y.', '..YYYYY..'], true),
    cyber: SK('사이버 순무', 0, { h: '#1b1438', H: '#0e0a24', s: '#2a2050', p: '#3ff0ff', z: '#ff3fa4', r: '#3ff0ff' }, 'eye', ['CCCCCCCCC', '.MMMMMMM.'], true),
    dino: SK('공룡 잠옷 순무', 0, { h: '#6cc45a', H: '#4f9a45', s: '#8fd18f', p: '#f6a04a', z: '#f6a04a', r: '#f6a04a' }, 'top', ['...O.O...', '..OOOOO..'], true),
    postman: { label: '우체부 순무', price: 0, body: 'fawn', pal: {}, anch: { top: 4, eye: 9, neck: 15 }, box: true, mythOnly: true,
      hat: { at: 'top', rows: ['...BBBB...', '..BBBBBB..', '.BBBYBBBB.', '.NNNNNNNNN', 'NNN.......'] },
      extra: [{ at: 'neck', dx: -1, rows: ['D.........', '.D........', '..D.......', '...D......', '....D.DDDDD', '.....DDDDDDD', '......DTTTDD', '......DDTDDD', '......DDDDDD'] }] },
    rudolph: { label: '루돌프 순무', price: 0, event: true, body: 'fawn', pal: {}, anch: { top: 4, eye: 9, neck: 15 }, hat: { at: 'top', rows: ['.'] },
      extra: [{ at: 'eye', rows: ['....', '....', '....', 'ETEE', 'EEEE'] }, { at: 'neck', rows: ['..EETTEETT..', '.EETTEETTEE.', '.........EE.', '.........TT.'] }] },
    fawn: { label: '노말 순무', price: 5000, body: 'fawn', pal: {}, anch: { top: 4, eye: 9, neck: 15 }, hat: { at: 'top', rows: ['.'] } },
    prince: SK('동화 왕자 순무', 0, { h: '#7ab0ff', H: '#5a8ae0', s: '#a8ccff', p: '#ffd23f', z: '#ffd23f', r: '#ffd23f' }, 'top', ['.Y.Y.Y.', 'YYYYYYY', 'YEYBYEY'], true)
  });
  const SKIN_PAL = { D: '#8b5a2b', N: '#22346a', L: '#4f9a55', G: '#8fd18f', Y: '#ffd23f', W: '#5a3fa0', Q: '#3a2a80', T: '#ffffff', E: '#e5484d', K: '#2b2622', S: '#c9d2dc', C: '#3ff0ff', M: '#ff3fa4', O: '#f6a04a', B: '#3b82f6' };
  // 펫 성장: Lv3 작은 왕관, Lv5 왕관 + 반짝 날개
  function petEvolve(rows, lv) {
    const w = rows[0].length;
    let r = rows.slice();
    if (lv >= 5) r = r.map((l, y) => (y >= 1 && y <= 2 ? 'ㅇ' + l + 'ㅇ' : y === 3 ? '.' + l + '.' : '.' + l + '.'));
    const W = r[0].length, c = Math.floor(W / 2);
    const crown = ('.'.repeat(Math.max(0, c - 1)) + (lv >= 5 ? '6ㅎ6' : '6.6')).padEnd(W, '.').slice(0, W);
    const band = ('.'.repeat(Math.max(0, c - 1)) + '666').padEnd(W, '.').slice(0, W);
    return [crown, band].concat(r);
  }
  // 녹는 모양: 위는 아래로 눌리고, 바닥은 옆으로 퍼져서 웅덩이가 돼요 (같은 색 그대로)
  function meltRows(rows, k, maxK) {
    const H = rows.length, W0 = rows[0].length, pad = maxK * 2, W = W0 + pad * 2;
    let B = H - 1; while (B > 0 && !/[^.]/.test(rows[B])) B--;
    const out = Array.from({ length: H }, () => Array(W).fill('.'));
    const s = 1 - 0.15 * k;
    for (let y = B; y >= 0; y--) { const src = B - Math.round((B - y) / s); if (src < 0) break; const r = rows[src]; for (let x = 0; x < W0; x++) if (r[x] !== '.') out[y][x + pad] = r[x]; }
    if (k > 0) {
      // 바닥 줄에서 몸 색(가장 많이 쓴 색)과 테두리 색을 골라 웅덩이를 그려요
      const cnt = {}; for (let y = Math.max(0, B - 4); y <= B; y++) for (const c of rows[y]) if (c !== '.') cnt[c] = (cnt[c] || 0) + 1;
      const edge = (rows[B].match(/[^.]/) || ['o'])[0]; delete cnt[edge];
      const body = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || edge;
      let x0 = W, x1 = -1; for (let x = 0; x < W; x++) if (out[B][x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      for (let d = 0; d < Math.min(3, k); d++) { const y = B - d, a = x0 - k * 2 + d * 2, b = x1 + k * 2 - d * 2; for (let x = Math.max(0, a); x <= Math.min(W - 1, b); x++) { if (out[y][x] === '.' || d === 0) out[y][x] = (x === a || x === b) ? edge : body; } }
      for (let x = Math.max(0, x0 - k * 2); x <= Math.min(W - 1, x1 + k * 2); x++) if (B + 1 < H && k >= 2) out[B][x] = out[B][x] === '.' ? edge : out[B][x];
    }
    return out.map((r) => r.join(''));
  }
  function frames(k, px, acc, skin) {
    if (!(k === 'sunmu' || k === 'sunmu_baby') || !SKINS[skin]) skin = '';
    if (!A[k] && k !== 'sunmu' && k !== 'sunmu_baby') k = 'deer';
    // 'crown!blue' 처럼 ! 뒤는 염색 색이에요
    // 'chick^3' 처럼 ^ 뒤는 펫 레벨이에요
    const lvs = {};
    const list0 = String(acc || '').split(',').map((a) => { const [b, d] = a.split('!'); const [n, lv] = String(b).split('^'); if (lv) lvs[n] = Math.max(1, Math.min(5, lv | 0)); return d ? [n, d] : [n]; }).filter(([a]) => ACC[a]);
    const list = list0.map(([a]) => a), dyes = Object.fromEntries(list0.filter(([, d]) => d).map(([a, d]) => [a, d]));
    const key = k + '@' + px + '@' + list0.map((x) => x.join('!') + (lvs[x[0]] ? '^' + lvs[x[0]] : '')).join(',') + '@' + skin;
    if (cache[key]) return cache[key];
    const isS = k === 'sunmu', isB = k === 'sunmu_baby';
    const fawnB = (isS || isB) && skin && SKINS[skin].body === 'fawn';
    const spx = isS || fawnB ? Math.max(2, Math.round(px) - 1) * (px < 2 ? px / 2 : 1) : px;
    const an = Object.assign({ top: 4, eye: 9, neck: 12 }, ANCH[k] || {}, (isS || isB) && skin && SKINS[skin].anch ? SKINS[skin].anch : {});
    const base = (mode, p, closed, angry) => {
      if (fawnB) {
        const m = mode === 'study' ? 'sit' : mode;
        return { rows: fawnFrame(m, p, false, angry ? 'droop+out' : ''), pal: FAWN_PAL, off: m === 'idle' ? 1 : m === 'sit' ? 3 : 0 };
      }
      if (isB) {
        const m = mode === 'study' ? 'sit' : mode;
        return { rows: babyFrame(m, p, closed), pal: SUNMU.pal, off: m === 'sit' ? 2 : 0 };
      }
      if (isS && skin && SKINS[skin].body === 'fawn') {
        const m = mode === 'study' ? 'sit' : mode;
        return { rows: fawnFrame(m, p, closed, angry ? 'tilt' : ''), pal: FAWN_PAL, off: m === 'idle' ? 1 : m === 'sit' ? 3 : 0 };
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
    const stampUnder = (rows, art, x0, y0) => {
      art.forEach((line, dy) => {
        const y = y0 + dy; if (y < 0 || y >= rows.length) return;
        let r = rows[y].split('');
        for (let i = 0; i < line.length; i++) { const x = x0 + i; if (line[i] !== '.' && x >= 0 && x < r.length && r[x] === '.') r[x] = line[i]; }
        rows[y] = r.join('');
      });
    };
    const dyePal = {};
    const artOf = (a) => {
      let A0 = ACC[a]; if (!A0 || !A0.rows) return null;
      if (dyes[a]) { const d = dyeArt(A0.rows, dyes[a]); Object.assign(dyePal, d.pal); A0 = Object.assign({}, A0, { rows: d.rows }); }
      if (A0.at === 'pet' && lvs[a] >= 3) A0 = Object.assign({}, A0, { rows: petEvolve(A0.rows, lvs[a]) });
      return A0;
    };
    const decorate = (b, mode, p) => {
      let rows = b.rows.slice();
      let W = rows[0].length, cx = W / 2;
      if (mode === 'study') stamp(rows, DESK.map((l) => l.slice(0, W)), Math.floor((W - 16) / 2), rows.length - DESK.length);
      const all = list.map(artOf).filter(Boolean);
      const pet = all.find((A0) => A0.at === 'pet'), backs = all.filter((A0) => A0.at === 'back');
      const arts = all.filter((A0) => A0.at !== 'pet' && A0.at !== 'back').concat(skin ? [SKINS[skin].hat].concat(SKINS[skin].extra || []) : []);
      if (!arts.length && !pet && !backs.length) return rows;
      // 등에 메는 것: 몸이 그려진 칸은 건드리지 않고 뒤에만
      backs.forEach((A0) => {
        const w = A0.rows[0].length, hw = Math.ceil(w / 2), y0 = an.top + (A0.wing ? 3 : 4) + b.off;
        const PADX = hw + 2; rows = rows.map((r) => '.'.repeat(PADX) + r + '.'.repeat(PADX)); W = rows[0].length; cx = W / 2;
        const ref = rows[Math.min(rows.length - 1, y0 + 3)] || ''; let L = ref.search(/[^.]/), R = ref.length - 1 - ref.split('').reverse().join('').search(/[^.]/);
        if (L < 0) { L = Math.round(cx - 4); R = Math.round(cx + 4); }
        if (A0.wing) {
          const left = A0.rows.map((r) => r.slice(0, hw)), right = A0.rows.map((r) => r.slice(w - hw));
          stampUnder(rows, left, L - hw + 2, y0); stampUnder(rows, right, R - 1, y0);
        } else stampUnder(rows, A0.rows, L - w + 3, y0);
      });
      // 펫: 양옆을 넓혀 왼쪽 발치에 (걸을 땐 깡총)
      if (pet) { const pw = pet.rows[0].length + 1; rows = rows.map((r) => '.'.repeat(pw) + r + '.'.repeat(pw)); W = rows[0].length; cx = W / 2; const hop = mode === 'walk' && (p === 1 || p === 3) ? -1 : 0; stamp(rows, pet.rows, 0, rows.length - pet.rows.length + hop); }
      if (!arts.length) return rows;
      const blank = '.'.repeat(W);
      rows = Array(PAD).fill(blank).concat(rows);
      const o = PAD + b.off;
      arts.forEach((A0) => {
        const art = A0.rows, w = art[0].length, h = art.length;
        let x0 = Math.round(cx - w / 2), y0;
        switch (A0.at) {
          case 'top': y0 = an.top - h + 2; break;
          case 'side': x0 = Math.round(cx + 1); y0 = an.top - 2; break;
          case 'eye': y0 = an.eye - 1; break;
          case 'neck': x0 = Math.round(cx - 6); y0 = an.neck; break;
          case 'over': y0 = an.top - h - 1; break;
          case 'hand': x0 = Math.round(cx + 4); y0 = an.neck - h + 3; break;
        }
        stamp(rows, art, x0 + (A0.dx || 0), y0 + o);
      });
      return rows;
    };
    const mk = (mode, p, closed, angry) => { const b = base(mode, p, closed, angry); const r = decorate(b, mode, p); return sprite(r, Object.assign({}, b.pal, skin ? SKINS[skin].pal : {}, ACC_PAL, SKIN_PAL, dyePal), spx); };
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
    if (fawnB) {
      // 빵빵한 기본 동작: 숨쉬기 사이사이 귀 쫑긋, 꼬리 살랑, 고개 갸웃, 웃기
      const mv = (v, closed) => { const b = { rows: fawnFrame('idle', 1, closed, v), pal: FAWN_PAL, off: 1 }; return sprite(decorate(b, 'idle'), Object.assign({}, FAWN_PAL, SKINS[skin].pal, ACC_PAL, SKIN_PAL), spx); };
      const I = f.idle, eL = mv('earL'), eR = mv('earR'), t1 = mv('wave1'), t2 = mv('wave2'), tl = mv('tilt'), hp = mv('hop+wave1'), bl = f.idle;
      f.idleSeq = [I, I, I, I, I, I, eL, eL, I, I, t1, t2, t1, t2, t1, I, I, I, I, bl, I, I, eR, I, eR, I, I, I, tl, tl, tl, tl, I, I, I, hp, hp, hp, I, I, t2, t1, t2, I, I, I];
      // 들어 올리면 동그란 눈으로 팔을 위아래로 파닥파닥
      const hm = (v) => { const b = { rows: fawnFrame('held', 0, false, v), pal: FAWN_PAL, off: 0 }; return sprite(decorate(b, 'held'), Object.assign({}, FAWN_PAL, SKINS[skin].pal, ACC_PAL, SKIN_PAL), spx); };
      f.held = [hm('up'), hm('out')];
      f.angryHeld = [hm('up+droop'), hm('out+droop')];
      f.angry = mv('droop+out');
      // 감정 표현은 몸으로: 콩콩 뛰기, 몸 흔들기, 끌어안기, 고개 숙이기, 발 구르기
      f.emo = {
        cheer: [mv('hop+up'), mv('out'), mv('hop+up'), mv('wave2')],
        dance: [mv('hop+up+tilt'), mv('out+tiltR'), mv('hop+wave1+tilt'), mv('up+tiltR')],
        moon: [mv('tilt+footL+out'), mv('tilt+footR+out'), mv('tiltR+footL+out'), mv('tiltR+footR+out')],
        sad: [mv('cover+droop'), mv('cover+droop'), mv('cover+droop+tilt'), mv('cover+droop'), mv('cover+droop+tiltR')],
        angry: [mv('hop+droop+out'), mv('droop+up'), mv('hop+droop+out'), mv('droop+up')],
        eat: [mv('wave1'), mv('hop+wave2'), mv('wave1'), mv('wave2')],
        hug: [mv('heart'), mv('heart+hop'), mv('heart+tilt'), mv('heart+hop'), mv('heart+tiltR')],
        // 1.23.2 새 이모티콘용
        shock: [mv('hop+out'), mv('out'), mv('hop+out'), mv('out')],
        shy: [mv('cover'), mv('cover+tilt'), mv('cover'), mv('cover+tiltR')],
        sleepy: [mv('droop', true), mv('droop+tilt', true), mv('droop', true), mv('', true)],
        bow: [mv(''), mv('droop', true), mv('droop', true), mv('')],
        hmm: [mv('tilt'), mv('tilt'), mv('tiltR'), mv('tiltR')],
        ears: [mv('earL'), mv('earR'), mv('earL'), mv('earR')],
        best: [mv('up'), mv('hop+up'), mv('up'), mv('hop+up')],
        spin: [mv('tilt+out'), mv('hop+up'), mv('tiltR+out'), mv('hop+up')],
        stomp: [mv('footL+droop+out'), mv('footR+droop+out'), mv('footL+droop+out'), mv('footR+droop+out')],
        // 1.23.2: 진짜로 녹아요 (흘러내려 웅덩이가 됐다가 다시 뿅)
        melt: (() => { const base = { rows: fawnFrame('idle', 1, true, ''), pal: FAWN_PAL, off: 1 }; const R = decorate(base, 'idle'); const P = Object.assign({}, FAWN_PAL, SKINS[skin].pal, ACC_PAL, SKIN_PAL); const k = [0, 1, 2, 3, 4, 4, 4, 2]; return k.map((n) => sprite(meltRows(R, n, 4), P, spx)); })()
      };
    }
    if ((isS || isB) && !fawnB) {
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
  const FURNI_PAL = Object.assign({}, ACC_PAL, { r: '#ff3fa4', s: '#3ff0ff', t: '#1b1438', u: '#8a3a2a', v: '#3f4a5a', w: '#efe6d2', x: '#c96ad8', y: '#f6a04a', z: '#7a4a2a', m: '#7ef0d8', n: '#c9a6ff', o: '#3a2a5c', p: '#ffd6f0', q: '#5ad1ff', a: '#a8693f', b: '#8fd16f', c: '#5c3d2e', d: '#c9c2b8', e: '#ff9f43', f: '#7e57c2', g: '#2e7d4f', h: '#fff2a8', i: '#d6efff', j: '#e8b923', k: '#b8860b', l: '#ff6fae' });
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
    giftpile: FU('선물 더미', 0, 'season', 'look', ['....6.6.....', '...1116.....', '...1611..55.', '.44416144555', '.4644444565.', '.44464445555', '.46444445655', '.44464445555'], { season: 12, sp: 20 }),
    sleigh: FU('산타 썰매', 0, 'season', 'perch', ['..1.........', '..1....6.6..', '.111111111..', '.161616161..', '.111111111..', '..3.....3...', '.3333333333.'], { season: 12, sp: 40 }),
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
    frame: FU('그림 액자', 20, 'wall', 'look', ['.........3........', '........3.3.......', '.......3...3......', 'kjjjjjjjjjjjjjjjjk', 'jk99999999999h99kj', 'jk99999999996h99kj', 'jk9999i99999h999kj', 'jk999iii99999999kj', 'jk99999999bb9999kj', 'jkbb99999bbbb999kj', 'jkbbbb9bbb4bbbbbkj', 'jk4bbbbbb444bbb4kj', 'jk44b4bbb4444b44kj', 'jkkkkkkkkkkkkkkkkj', 'kjjjjjjjjjjjjjjjjk']),
    shelf2: FU('벽 선반', 18, 'wall', 'look', ['..b.....1..........', '.b4b....1.0.6...e.', '.bbb...10.0.6...h.', '..a....1006.6..2w2.', '.aaa..11006166.222.', 'aaaaaaaaaaaaaaaaaaa', 'cccccccccccccccccccc', '.c..............c.', '..c............c..']),
    clock: FU('벽시계', 25, 'wall', 'look', ['....aaaaa....', '..aa88888aa..', '.a888838888a.', '.a888838888a.', 'a88888388888a', 'a88888333888a', 'a88888888888a', '.a888888888a.', '.a888888888a.', '..aa88888aa..', '....aaaaa....', '......c......', '......c......', '......c......', '.....jjj.....', '.....jjj.....'], { alt: norm(['....aaaaa....', '..aa88888aa..', '.a888838888a.', '.a888838888a.', 'a88888388888a', 'a88888333888a', 'a88888888888a', '.a888888888a.', '.a888888888a.', '..aa88888aa..', '....aaaaa....', '......c......', '.......c.....', '.......c.....', '.......jjj...', '.......jjj...']) }),
    vine: FU('덩굴', 15, 'wall', 'look', ['cccccccccc', '.4b..4..b.', '.44.4b.44.', '..4b4..4..', '.b4..5.4b.', '..4..4b4..', '.44b.4..5.', '..4..b4...', '.b4...4b..', '..45..4...', '..4...44..', '.b4....4b.', '..4....5..', '..b.......']),
    fairylights: FU('꼬마 전구 줄', 30, 'wall', 'look', ['3....................................3', '.3........3..........3.........3...3.', '..33....33.33......33.33.....33.333..', '....3333.....333333.....33333.....3..', '....1....6.....0.....5.....b.....6...', '...111..666...000...555...bbb...666..', '....1....6.....0.....5.....b.....6...'], { alt: norm(['3....................................3', '.3........3..........3.........3...3.', '..33....33.33......33.33.....33.333..', '....3333.....333333.....33333.....3..', '....u....j.....v.....x.....g.....j...', '...uuu..jjj...vvv...xxx...ggg...jjj..', '....u....j.....v.....x.....g.....j...']), glow: true }),
    poster: FU('별 포스터', 20, 'wall', 'look', ['w............w', 'wttttttttttttw', 'ttttthtttt6ttt', 'tthtttttt666tt', 'tttttttttt6ttt', 'ttttt66ttttttt', 'tttt6666tthttt', 'ttt66xx66ttttt', 'tttt6666tttttt', 'tttttt6ttttttt', 'thttttttttntt ', 'tttnttttthtttt', 'ttttttttttttht', 'tthttttttttttt', 'wttttttttttttw', 'w............w']),
    balloons: FU('풍선 다발', 25, 'sky', 'look', ['..11.....66....', '.1121...6626...', '.11111..66666..', '.11111.5566666.', '..111.552566...', '...1..5555556..', '...d..55555..6.', '...d...555...d.', '...d....5...d..', '....d...d..d...', '....d...d.d....', '.....d..dd.....', '......ddd......', '.......d.......', '.......d.......']),
    cloudd: FU('뭉게구름', 15, 'sky', 'look', ['.......2222..........', '.....22222222...222..', '..222222222222.22222.', '.2222222222222222222.', '22222222222222222222i', '2i22222222222222222ii', '.iiiiiii2222222iiii9.', '..99iiiiiiiiiiiii99..', '.....9999999999......']),
    balloonhot: FU('열기구', 60, 'sky', 'look', ['.....111111.....', '...1116661111...', '..111166611611..', '.11161166116611.', '.11661166116611.', '1116611661166111', '1116611661166111', '.11661166116611.', '.11661166116611.', '..116611661161..', '...1661166116...', '....11166111....', '.....3....3.....', '.....3....3.....', '......3..3......', '.....aaaaaa.....', '.....a7a7a7.....', '.....aaaaaa.....']),
    constel: FU('별자리', 40, 'sky', 'look', ['.h..................', '..n.................', '...n........h.......', '....h......n.n......', '.....n....n...n.....', '......n..n.....h....', '.......hn.......n...', '.................n..', '..................h.']),
    moonlamp: FU('달 조명', 50, 'sky', 'look', ['..hhh..', '.hhh6h.', 'hh6hhhh', 'hhhhh6h', 'h6hhhhh', '.hhh6h.', '..hhh..'], { glow: true, light: true }),
    // 사이버펑크
    neonsign: FU('네온 간판', 120, 'cyber', 'look', ['tttttttt', 'trrtsstt', 'trttstst', 'trrtsstt', 'tttttttt', '...3....', '...3....'], { glow: true, alt: norm(['tttttttt', 'tsstrrtt', 'tsttrtrt', 'tsstrrtt', 'tttttttt', '...3....', '...3....']) }),
    vending: FU('자판기', 150, 'cyber', 'look', ['ttttttt', 'tsssst.', 'ts1s6st', 'ts0s5st', 'tsssstt', 'ttrrrtt', 'ttttttt'], { glow: true }),
    arcade: FU('오락기', 180, 'cyber', 'dance', ['.ttttt.', 'trrrrrt', 'tsisist', 'tisiist', 'ttttttt', 't1t6t0t', 'ttttttt', 'tt...tt'], { alt: norm(['.ttttt.', 'tsssssst'.slice(0, 7), 'tiisist', 'tsisiit', 'ttttttt', 't1t6t0t', 'ttttttt', 'tt...tt']) }),
    holo: FU('홀로그램 기둥', 260, 'cyber', 'look', ['..s..', '.sis.', 'sisis', '.sis.', '..s..', '.ttt.', 'ttttt'], { glow: true, alt: norm(['..r..', '.rir.', 'ririr', '.rir.', '..r..', '.ttt.', 'ttttt']) }),
    neonbike: FU('호버 바이크', 300, 'cyber', 'perch', ['....ss..', 'tttttttr', 'ttsttttt', '.rr..rr.']),
    // 한옥
    hanokhouse: FU('한옥', 400, 'hanok', 'house', ['....vvvvvvv....', '..vvvvvvvvvvv..', 'vvvvvvvvvvvvvvv', '.u.wwwuwwwu.u..', '.u.wwwuwwwu.u..', '.u.wwwuwwwu.u..', 'ddddddddddddddd']),
    jangdok: FU('장독대', 80, 'hanok', 'look', ['..cc....cc.', '.cccc..cccc', '.cccc..cccc', '..cc....cc.', 'ddddddddddd']),
    jeongja: FU('정자', 350, 'hanok', 'perch', ['...vvvvvv...', '.vvvvvvvvvv.', 'vvvvvvvvvvvv', '.u..u..u..u.', '.u..u..u..u.', 'aaaaaaaaaaaa', '.u........u.']),
    chorong: FU('청사초롱', 90, 'hanok', 'look', ['..3..', '.000.', '01110', '01110', '.111.', '..3..'], { glow: true }),
    bonsai: FU('소나무 분재', 120, 'hanok', 'look', ['.gg.gg.', 'ggggggg', '..cg...', '...c...', '..ccc..', '.uuuuu.', '..uuu..']),
    // 우주
    rocket: FU('로켓', 300, 'space', 'look', ['...2...', '..222..', '..202..', '..222..', '.12221.', '1122211', '..eee..'], { alt: norm(['...2...', '..222..', '..202..', '..222..', '.12221.', '1122211', '..6e6..']) }),
    telescope: FU('망원경', 160, 'space', 'look', ['.......00', '.....000.', '...000...', '..3......', '.3.3.....', '3...3....']),
    alienplant: FU('외계 식물', 140, 'space', 'look', ['.m...m.', '.mm.mm.', '..mfm..', '...f...', '..fff..', '.ddddd.'], { glow: true }),
    satdish: FU('위성 안테나', 180, 'space', 'look', ['dd.....', '.dd....', '..ddd..', '.dd3d..', 'dd..3..', '....3..', '...333.']),
    // 바닷속
    chest: FU('보물 상자', 200, 'ocean', 'look', ['.aaaaaa.', 'a666666a', 'aaaaaaaa', 'a6a33a6a', 'aaaaaaaa'], { alt: norm(['.6.6.6..', 'a666666a', 'aaaaaaaa', 'a6a33a6a', 'aaaaaaaa']) }),
    coralpot: FU('산호 화분', 100, 'ocean', 'look', ['l.x.l', 'lxlxl', '.lxl.', '..l..', '.ddd.', '.ddd.']),
    aquarium: FU('어항', 180, 'ocean', 'watch', ['iiiiiiiii', 'i99999i9i', 'i9y99999i', 'i99996y9i', 'i4b999b4i', 'ddddddddd']),
    shellchair: FU('조개 의자', 150, 'ocean', 'perch', ['..ppppp..', '.ppl5lpp.', 'pp5p5p5pp', '.ppppppp.']),
    anchor: FU('닻', 80, 'ocean', 'look', ['..ddd..', '...d...', '.ddddd.', '...d...', 'd..d..d', '.d.d.d.', '..ddd..']),
    // 캔디랜드
    candyhouse: FU('과자집', 380, 'candy', 'house', ['.....2.2.....', '...2222222...', '.22l2222l22..', '2222222222222', '.zzzzzzzzzzz.', '.zz66zzz66zz.', '.zzzzz8zzzzz.', '.zzzzz8zzzzz.']),
    lollytree: FU('막대사탕 나무', 90, 'candy', 'look', ['.lll.', 'l2l2l', 'll2ll', '.lll.', '..2..', '..2..', '..2..']),
    cupcake: FU('컵케이크 쿠션', 120, 'candy', 'perch', ['...1...', '.22222.', '2l2l2l2', 'zzzzzzz', '.zazaz.']),
    donut: FU('도넛 의자', 110, 'candy', 'perch', ['.lllll.', 'l6l1l0l', 'll...ll', '.lllll.']),
    icecart: FU('아이스크림 가판', 200, 'candy', 'look', ['.1l1l1l.', '11111111', '.2....2.', '.2pmyl2.', '.222222.', '.3....3.']),
    fcarousel: FU('작은 회전목마', 900, 'fairy', 'perch', ['....j....', '...5p5...', '..5p5p5..', '.5p5p5p5.', '.jjjjjjj.', '.6.2j9.6.', '.j22jj9j.', '.j.2j.9j.', '.j..j..j.', 'ddddddddd'], { legend: true, glow: true }),
    fcastle: FU('동화 성 모형', 1200, 'fairy', 'look', ['..n.......5..', '.nnn..j..555.', '.222.nnn.222.', '.262.222.262.', '.2222262222..', '.22222222222.', '.2222c8c2222.', '.2222c8c2222.'], { legend: true }),
    fmusicbox: FU('오르골', 300, 'fairy', 'look', ['...5...', '..p2p..', '...j...', 'jjjjjjj', 'p5p5p5p', 'ppppppp'], { glow: true }),
    fwell: FU('소원 우물', 450, 'fairy', 'look', ['.5555555.', '55p5p5p55', '.7.....7.', '.7.....7.', 'ddd999ddd', 'd8d8d8d8d', 'ddddddddd'], { legend: true }),
    fcarriage: FU('호박 마차', 1500, 'fairy', 'nap', ['....j.....', '..eeeee...', '.eeheheee.', 'eeeeeeeeej', 'eeeheeheee', '.eeeeeeee.', '.jj....jj.', 'j..j..j..j', '.jj....jj.'], { legend: true, glow: true }),
    fstreetlamp: FU('꽃 가로등', 160, 'fairy', 'look', ['.l.l.', 'lhhhl', '.jjj.', '..j..', '.4j4.', '..j..', '..j..', '.jjj.'], { glow: true }),
    plot: FU('텃밭', 40, 'farm', 'look', ['b.b.b.b.b.b.', 'acacacacacac', 'cacacacacaca', 'cccccccccccc'], { grow: true }),
    unicorn: FU('유니콘 조각상 (상자)', 0, 'box', 'look', ['.......6..............', '......j6..............', '......jk..............', '....ooj6oolll.........', '...o2222222olle.......', '..o22222222olee.......', '.o232222222olehh......', 'o22222222i2oehhb......', 'op22222222iiohbb......', '.oooo.o2222iiobbq.....', '......o222222iobqq....', '..ooooo2222222ioqnn...', '.o2222222222222onnf...', '.okooo22222222222o....', '...ooo22222222222io.l.', '..o2222i2222222222oele', '..okoooii222222222ohhe', '.......ooooo2222i2obb.', '...........o22oo22oqq.', '...........o2o.o2o.nn.', '...........oko.oko....', '....wwwwwwwwwwwwwwww..', '...jjjjjjjjjjjjjjjjjj.', '...dddddddddddddddddd.'], { box: true, tier: 4, legend: true }),
    gachapon: FU('뽑기 기계 (상자)', 0, 'box', 'look', ['.iiiii.', 'i1i6i0i', 'i5i9i1i', '.iiiii.', 'rrrrrrr', 'rr6rrrr', 'rrrrrrr'], { box: true, tier: 2 }),
    crystalball: FU('수정 구슬 (상자)', 0, 'box', 'look', ['..nnn..', '.nimnn.', '.nnnmn.', '..nnn..', '.aaaaa.'], { box: true, tier: 3, glow: true }),
    dragonst: FU('용 석상', 350, 'legend', 'look', ['.......dd.', '......dddd', '..d..dd3d.', '.dddddddd.', 'dddddddd..', 'd.dddddd..', '..d....d..', 'kkkkkkkkkk'], { legend: true })
  });
  // 세트: 다 놓으면 특수 효과와 칭호
  const SETS = {
    legend: { name: '황금 왕국', items: ['castle', 'fountain', 'throne', 'starlamp', 'dragonst'], fx: 'gold', title: '황금 왕국의 주인' },
    myth: { name: '세계수의 숲', items: ['sapling', 'spring', 'crystal', 'fairylamp', 'glowshroom'], fx: 'petal', title: '세계수의 수호자' },
    nature: { name: '자연', items: ['tree', 'pine', 'flower', 'sunflower', 'pond'], fx: 'butterfly', title: '숲의 친구' },
    play: { name: '놀이터', items: ['swing', 'slide', 'tramp', 'ball', 'sandbox'], fx: 'confetti', title: '놀이터 대장' },
    home: { name: '아늑한 집', items: ['house', 'bed', 'lamp', 'mailbox', 'bench'], fx: 'firefly', title: '집순이 집돌이' },
    cyber: { name: '네온 시티', items: ['neonsign', 'vending', 'arcade', 'holo', 'neonbike'], fx: 'neon', title: '네온 해커' },
    hanok: { name: '한옥 마을', items: ['hanokhouse', 'jangdok', 'jeongja', 'chorong', 'bonsai'], fx: 'petal', title: '마을 어르신' },
    space: { name: '우주 기지', items: ['rocket', 'telescope', 'alienplant', 'satdish'], fx: 'star', title: '우주 탐험가' },
    ocean: { name: '바닷속', items: ['chest', 'coralpot', 'aquarium', 'shellchair', 'anchor'], fx: 'bubble', title: '바다의 친구' },
    candy: { name: '캔디랜드', items: ['candyhouse', 'lollytree', 'cupcake', 'donut', 'icecart'], fx: 'confetti', title: '달콤한 손님' },
    fairy: { name: '동화 왕국', items: ['fcastle', 'fcarousel', 'fmusicbox', 'fwell', 'fcarriage'], fx: 'star', title: '동화 속 주인공' },
    winter: { name: '겨울 왕국', items: ['xtree', 'snowdeco'], fx: 'snow', title: '겨울 요정' }
  };
  // 땅과 배경 테마
  const GROUNDS = { none: ['없음', 0], grass: ['잔디', 10], snow: ['눈밭', 10], sand: ['모래사장', 10], wood: ['나무 마루', 15], flower: ['꽃길', 20], brick: ['벽돌 길', 15], gold: ['황금 길 (전설)', 150], moss: ['빛나는 이끼 (신화)', 400], stones: ['징검돌 잔디', 30], neon: ['네온 거리', 120], yard: ['한옥 마당', 120], moon: ['달 표면', 120], seabed: ['바다 모래', 120], candy: ['초코 시럽 길', 120], starlit: ['별빛 길', 200], fairy: ['동화 돌길', 250] };
  const BACKDROPS = { none: ['없음', 0], hills: ['언덕', 15], city: ['도시', 20], forest: ['숲', 20], sea: ['바다', 20], sky: ['밤하늘 별', 25], cyber: ['네온 도시', 400], hanok: ['한옥 마을', 400], space: ['우주 정거장', 450], ocean: ['바닷속 산호초', 450], candy: ['캔디랜드', 400], kingdom: ['황금 왕국 (전설)', 1500], fairy: ['동화 왕국 (전설)', 2000], worldtree: ['세계수의 숲 (신화)', 3000], dragon: ['용의 성역 (신화)', 3500], winter: ['포근한 겨울 숲 (전설)', 2500], village: ['순무 마을 (신화)', 10000], xmas: ['크리스마스 마을 (12월 한정)', 600] };
  const FURNI_CATS = { farm: '텃밭', nature: '자연', home: '집과 생활', play: '놀이', season: '이번 달 한정', legend: '전설 · 황금 왕국', myth: '신화 · 세계수의 숲', box: '상자에서 나온 것', cyber: '사이버펑크', hanok: '한옥 마을', space: '우주', ocean: '바닷속', candy: '캔디랜드', fairy: '동화 왕국', wall: '벽 장식', sky: '하늘 장식', custom: '내가 만든 것' };
  const CAKE = norm(['...1....', '...2....', '55555555', '88888888', '55555555', '88888888']);
  const GIFT = norm(['..6..6..', '...66...', '11166111', '11166111', '66666666', '11166111', '11166111']);
  const BUSH = norm(['....444..44...', '..444444444...', '.44444444444..', '4444444444444.', '44444444444444', '44444444444444', '.444444444444.', '..4444444444..']);
  const FISH_ROWS = norm(['..fff..f', '.fffffff', 'fff3fff.', '.fffffff', '..fff..f']);
  // 물고기: [이름, 몸 색, 모양, 희귀도 1~5, 무늬 색]. 앞 8마리는 예전 도감 순서 그대로
  const FISH_SHAPES = {
    K: norm(['......f......f', '.....ff.....ff', '..fffffffffff.', '.f3ffffffffff.', 'fggggggggggff.', '.ggggg..g...ff']),
    W: norm(['........f......', '..fffffffffff.f', '.fgffgffgffgfff', 'f3ffgffgffgff.f', 'fffffffffffff..', '.gggggggggg....']),
    H: norm(['f......f....f', 'f.....ff...ff', 'f3fffffffffff', 'f3ffffffffff.', 'f.ggggggggff.', '..........f..']),
    Q: norm(['.ff.', 'f3ff', '.fff', '..ff', '.ff.', 'fff.', '.ff.', '..ff', '.ff.']),
    A: norm(['gg.....', '..f....', '...f...', '.fffff.', 'f3ffffff', 'ffffffff', 'f.f.f..f']),
    M: norm(['f.........f', 'ff.......ff', '.fffffffff.', '..f3fff3f..', '...fffff...', '....fff....', '.....f.....', '.....f.....']),
    L: norm(['g.g.g.g..', 'fgfgfgf.f', 'f3fffffff', 'fgfgfgf.f', 'g.g.g.g..']),
    F: norm(['..gg.....', '.fffffff.f', 'f3ffffffff', '.fffffff.f', '..gg.....']),
    n: norm(['..fff..f', '.fffffff', 'fff3fff.', '.fffffff', '..fff..f']),
    s: norm(['..fgf..f', '.fgffgff', 'fg3fgff.', '.fgffgff', '..fgf..f']),
    l: norm(['.ffffffff..', 'f3fffffffff', '.fffffffff.', '.........f.']),
    r: norm(['.f.f.f.', 'fffffff', 'ff3ffgf', 'fffffff', '.f.f.f.']),
    p: norm(['.ffffff..', 'fff3ffff.', 'ffffffffg', '.ffffff..']),
    b: norm(['....f......', '.fffffff..f', 'ff3fffffff.', '.fggggggg.f', '....f......']),
    t: norm(['..f....', '.fff..f', 'ff3ffff', '.ffff.f', '..ff...', '...f...']),
    // 1.23 새 모양: D 납작하고 높은 몸 · G 머리 큰 망둑 · J 주둥이 긴 · C 수염 메기 · E 긴 장어
    D: norm(['...ff...', '..ffff.f', '.ffgfff.', 'f3fgffff', '.ffgfff.', '..ffff.f', '...ff...']),
    G: norm(['.ff.....', 'ffff..f.', 'f3fffff.', 'ffffffff', '.gg.gg..']),
    J: norm(['....ffff...f', 'fff3ffffffff', '....ffff...f']),
    C: norm(['g..ffff...', '.gfffffff.f', 'f3ffffffff.', '.gfffffff.f', 'g.........']),
    E: norm(['..ffff......', '.f3fffff..ff', 'ffffffffffff', '......ffff..'])
  };
  const FISH = [['붕어', '#c9a24a', 'n', 1], ['금붕어', '#f08a3c', 'n', 1], ['송사리', '#9ab3c9', 'n', 1], ['잉어', '#e5484d', 'n', 2], ['메기', '#6b5a48', 'l', 2], ['열대어', '#3fb3d0', 's', 2, '#ffd23f'], ['무지개송어', '#d87ab0', 'n', 3], ['황금잉어', '#ffd23f', 'n', 4],
    ['피라미', '#b9c8d6', 'n', 1, '#e58fa8'], ['버들치', '#a89a7a', 'n', 1], ['미꾸라지', '#8a7a50', 'l', 1], ['블루길', '#5d7aa8', 's', 1, '#e8a040'], ['배스', '#5c7a3a', 's', 2, '#3a4f24'], ['꺽지', '#7a6a4a', 's', 2, '#4a3f2a'],
    ['쏘가리', '#c9a24a', 's', 3, '#5a3a24'], ['산천어', '#9aa8b8', 's', 3, '#6a5a8a'], ['은어', '#cfd8de', 'n', 2], ['연어', '#e07a5a', 'n', 3], ['뱀장어', '#4a4a3a', 'l', 3], ['가물치', '#3a3a30', 'l', 3, '#6a6a50'],
    ['고등어', '#3a6a8a', 's', 1, '#1f3f5a'], ['꽁치', '#7a9ab8', 'l', 1], ['전갱이', '#a8b8c0', 'n', 1], ['우럭', '#5a4a40', 'n', 2], ['참돔', '#e8707a', 'n', 3], ['광어', '#8a7a60', 'p', 2, '#5a4a3a'], ['가자미', '#a08a6a', 'p', 2, '#6a5a40'],
    ['복어', '#e8d090', 'r', 2, '#5a4a30'], ['구피', '#ff8ab0', 't', 1, '#5ad1ff'], ['엔젤피시', '#e8e0c0', 's', 2, '#3a3a3a'], ['흰동가리', '#ff8a30', 's', 2, '#ffffff'], ['블루탱', '#3a6ad8', 's', 3, '#ffd23f'], ['피라냐', '#8a8a9a', 'n', 3, '#e5484d'],
    ['아로와나', '#c0c8a0', 'l', 4], ['참치', '#2a4a7a', 'b', 4, '#c8d0d8'], ['개복치', '#a8b0b8', 'r', 4, '#7a8088'], ['가오리', '#7a8a9a', 'p', 3, '#5a6a7a'], ['청새치', '#2a5aa8', 'b', 4, '#8ac0ff'], ['상어', '#7a8a98', 'b', 5, '#ffffff'], ['철갑상어', '#6a6a5a', 'l', 5, '#4a4a3a'],
    ['무지개 잉어 (신화)', '#ff8ab0', 's', 5, '#8fd3ff'], ['요정 물고기 (신화)', '#c8fff4', 't', 5, '#ffd6f0'],
    ['청어', '#8aa8c8', 'n', 1, '#dfe8f2'], ['나비고기', '#ffd23f', 's', 2, '#2b2622'], ['갈치', '#d8e0ea', 'l', 2], ['날치', '#4a8ad8', 'F', 2, '#c8e4ff'],
    ['해마', '#f6a04a', 'Q', 3], ['쏠배감펭', '#e5484d', 'L', 3, '#fff0e0'], ['곰치', '#6a7a3a', 'l', 3, '#c8c070'],
    ['아귀', '#5a4a3a', 'A', 4, '#fff6a0'], ['귀상어', '#7a8a9a', 'H', 4, '#e8eef4'], ['만타가오리', '#2a3a5a', 'M', 4, '#e8eef4'],
    ['백상아리', '#8a9aaa', 'K', 5, '#f4f6f8'], ['고래상어', '#3a5a7a', 'W', 5, '#e8f4ff'], ['실러캔스', '#3a4a8a', 'b', 5, '#c8d8ff'], ['메갈로돈 (전설)', '#4a5260', 'K', 5, '#d8dde2'],
    ['빙어', '#d8e8f2', 'n', 1, '#9ab8d0'], ['대구', '#8a7a5a', 'n', 2, '#e8e0c8'], ['명태', '#a8a090', 'l', 2], ['쥐치', '#b8a070', 's', 2, '#5a4a30'],
    ['북극곤들매기', '#e07a5a', 'n', 3, '#3a4a6a'], ['황새치', '#3a5a8a', 'b', 4, '#c8d8e8'], ['빙하 상어', '#c8e0f0', 'K', 5, '#ffffff'], ['오로라 물고기 (전설)', '#7affc8', 't', 5, '#b88aff']
  ];

  // 1.23: 물고기 136종 추가 (총 200종). 등급별로 잡힐 확률(등급 합계)은 예전과 똑같아요 → fishWeight 참고
  FISH.push(
    // 흔함 (28)
    ['납자루', '#b8c4a0', 'n', 1, '#e8a0b0'], ['돌고기', '#8a8070', 'n', 1, '#3a3428'], ['모래무지', '#c8b896', 'G', 1, '#8a7a5a'], ['참붕어', '#b0a070', 'n', 1], ['각시붕어', '#c0b8a0', 's', 1, '#f0a070'],
    ['갈겨니', '#a8b8c8', 'n', 1, '#e07a5a'], ['동사리', '#7a6a50', 'G', 1, '#4a3f30'], ['밀어', '#9a8a70', 'G', 1], ['망둑어', '#8a7a60', 'G', 1, '#c8b890'], ['멸치', '#c8d4de', 'l', 1, '#8aa0b4'],
    ['정어리', '#9ab0c8', 'n', 1, '#3a5a80'], ['전어', '#b0c0cc', 'D', 1, '#4a6a8a'], ['학공치', '#c0d0dc', 'J', 1, '#e8a040'], ['노래미', '#7a6448', 's', 1, '#a88a5a'], ['놀래기', '#e8a060', 's', 1, '#6ab0a0'],
    ['자리돔', '#4a5a7a', 'D', 1, '#8aa8d0'], ['쏨뱅이', '#c06a48', 'L', 1, '#e8c0a0'], ['네온테트라', '#3a8ad8', 'n', 1, '#e5484d'], ['플래티', '#ff9a40', 'D', 1, '#ffd23f'], ['몰리', '#3a3a3a', 'n', 1, '#e8e8e8'],
    ['제브라다니오', '#d8d0a0', 's', 1, '#3a5a9a'], ['코리도라스', '#b8a890', 'C', 1, '#5a4a3a'], ['체리바브', '#e5484d', 'n', 1, '#3a2a2a'], ['꼬치고기', '#a8b0a0', 'J', 1], ['보리멸', '#e8dcc0', 'l', 1, '#c8b890'],
    ['양미리', '#b8c8d0', 'l', 1], ['까나리', '#c8d8e0', 'l', 1, '#9ab0c0'], ['황어', '#c8a860', 'n', 1, '#e5484d'],
    // 보통 (38)
    ['끄리', '#a0b0b8', 'n', 2, '#d08070'], ['누치', '#b8b098', 'C', 2], ['강준치', '#c8d0d8', 'J', 2], ['숭어', '#9aa8b0', 'n', 2, '#5a6a7a'], ['농어', '#a8b0b0', 's', 2, '#3a4a4a'],
    ['볼락', '#7a6a6a', 's', 2, '#c8a0a0'], ['쥐노래미', '#8a6a40', 'L', 2, '#c88a50'], ['삼치', '#6a8aa8', 'b', 2, '#c8d0d8'], ['방어', '#5a7aa0', 'b', 2, '#ffd23f'], ['부시리', '#6a8ab0', 'b', 2, '#e8c040'],
    ['감성돔', '#6a7080', 'D', 2, '#3a4048'], ['벵에돔', '#3a4048', 'D', 2], ['도다리', '#9a8460', 'p', 2, '#5a4a30'], ['서대', '#a89070', 'p', 2], ['박대', '#b0a080', 'p', 2, '#7a6a50'],
    ['임연수어', '#d0b060', 's', 2, '#3a3a2a'], ['도루묵', '#c0b8a0', 'G', 2], ['열기', '#e5484d', 's', 2, '#ffd0c0'], ['베타', '#a04ad8', 't', 2, '#ff5a8a'], ['시클리드', '#5a8ad8', 's', 2, '#ffd23f'],
    ['키싱구라미', '#f0c0b0', 'D', 2], ['라스보라', '#f0a060', 'n', 2, '#3a2a2a'], ['오스카', '#5a4a3a', 'D', 2, '#ff8a3a'], ['실버달러', '#d8dde4', 'D', 2], ['병어', '#c8ccd4', 'D', 2, '#9aa0a8'],
    ['꼼치', '#c8a8a8', 'G', 2], ['동갈치', '#9ab8a8', 'J', 2, '#5a7a6a'], ['쑤기미', '#6a5a4a', 'L', 2, '#a08a6a'], ['성대', '#e07a5a', 'F', 2, '#6ab0e0'], ['달고기', '#b8b0a0', 'D', 2, '#2b2622'],
    ['혹돔', '#d07a7a', 'D', 2, '#8a4a4a'], ['범돔', '#e8d870', 'D', 2, '#2b2622'], ['독가시치', '#8a8a6a', 'L', 2], ['청줄돔', '#4a7ad8', 's', 2, '#ffd23f'], ['노랑촉수', '#ffd06a', 'C', 2, '#e8805a'],
    ['황줄깜정이', '#7a8a7a', 's', 2, '#e8d040'], ['동미리', '#c8b8a0', 'G', 2, '#8a7a5a'], ['날개쥐치', '#a8a070', 'D', 2, '#3a5a8a'],
    // 드묾 (30)
    ['민어', '#c8b890', 'n', 3, '#8a7a5a'], ['홍어', '#a8907a', 'p', 3, '#6a5a4a'], ['붉바리', '#d06a50', 's', 3, '#ffd0b0'], ['디스커스', '#e8705a', 'D', 3, '#4ab0d8'], ['플라워혼', '#e88a6a', 'D', 3, '#5a3a8a'],
    ['돌돔', '#c8c8c0', 's', 3, '#2b2622'], ['다금바리', '#8a6a50', 'L', 3, '#5a4030'], ['능성어', '#7a6a5a', 's', 3, '#4a3a2a'], ['옥돔', '#f0a0a0', 'n', 3, '#ffd23f'], ['금눈돔', '#e5484d', 'D', 3, '#ffd23f'],
    ['붕장어', '#8a8a7a', 'E', 3, '#d8d8c8'], ['갯장어', '#6a7a6a', 'E', 3], ['먹장어', '#7a5a6a', 'E', 3, '#c8a0b0'], ['철갑둥어', '#ffd06a', 'D', 3, '#2b2622'], ['쥐가오리', '#4a5a6a', 'M', 3, '#c8d0d8'],
    ['노랑가오리', '#c8a050', 'p', 3, '#8a6a30'], ['은상어', '#b8c0c8', 'J', 3, '#7a8a98'], ['만다린피시', '#3a8ad8', 'L', 3, '#ff8a3a'], ['옐로우탱', '#ffe14a', 'D', 3], ['트리거피시', '#5a6aa0', 'D', 3, '#ffd23f'],
    ['무어리시 아이돌', '#f0f0e0', 'D', 3, '#2b2622'], ['엠페러 엔젤', '#3a5ad8', 's', 3, '#ffd23f'], ['파랑비늘돔', '#4ac0b0', 's', 3, '#ff8ab0'], ['앵무고기', '#5ad0a0', 'n', 3, '#ff7ab0'], ['잿방어', '#8aa0b8', 'b', 3, '#e8c040'],
    ['줄전갱이', '#a8b8c0', 'b', 3, '#ffd23f'], ['동갈돗돔', '#c8c0a8', 's', 3, '#2b2622'], ['홍감펭', '#e5584d', 'L', 3, '#ffd0c0'], ['빨간씬벵이', '#e5484d', 'A', 3, '#ffb0a0'], ['가시복', '#d8c890', 'r', 3, '#6a5a3a'],
    // 아주 드묾 (22)
    ['전기뱀장어', '#4a5a3a', 'E', 4, '#fff36a'], ['나폴레옹피시', '#3aa8a0', 'D', 4, '#5ad0f0'], ['나뭇잎해룡', '#c8a050', 'Q', 4, '#8ac060'], ['돛새치', '#2a4a8a', 'b', 4, '#5aa0ff'], ['대왕바리', '#6a6050', 'L', 4, '#9a8a6a'],
    ['피라루쿠', '#8a7a5a', 'l', 4, '#e5484d'], ['알리게이터 가아', '#7a8a5a', 'J', 4, '#4a5a3a'], ['톱상어', '#9aa0a0', 'H', 4, '#e8e0d0'], ['환도상어', '#5a6a8a', 'K', 4, '#e8eef4'], ['청상아리', '#3a5a9a', 'K', 4, '#e8eef4'],
    ['고블린 상어', '#e8b0b0', 'H', 4, '#f8e8e8'], ['블롭피시', '#f0c0c8', 'r', 4, '#e8a0b0'], ['산갈치', '#d8e0ea', 'E', 4, '#e5484d'], ['초롱아귀', '#3a3a4a', 'A', 4, '#9af0ff'], ['랜턴피시', '#2a3a5a', 'n', 4, '#9af0ff'],
    ['바이퍼피시', '#2a2a3a', 'J', 4, '#9af0ff'], ['대왕구라미', '#c8b8a0', 'D', 4, '#8a7a6a'], ['메콩 자이언트 메기', '#7a7a6a', 'C', 4, '#c8c8b0'], ['빨판상어', '#6a6a6a', 'l', 4, '#c8c8c8'], ['레드테일 캣피시', '#4a4a4a', 'C', 4, '#e5484d'],
    ['풍선장어', '#2a2a3a', 'E', 4, '#ff8ab0'], ['드래곤피시', '#1a1a2a', 'J', 4, '#ff5a5a'],
    // 전설급 (12)
    ['그린란드 상어', '#6a7a7a', 'K', 5, '#c8d0d0'], ['메가마우스 상어', '#4a4a5a', 'W', 5, '#e8e8f0'], ['주름상어', '#6a5a4a', 'E', 5, '#c8b8a0'], ['배럴아이', '#2a2a3a', 'n', 5, '#7affc8'], ['황금 돛새치', '#ffd23f', 'b', 5, '#ff9a3a'],
    ['흑진주 가오리', '#2a2230', 'M', 5, '#d8c8ff'], ['얼음 실러캔스', '#a8d8f0', 'b', 5, '#ffffff'], ['용왕 잉어', '#e5484d', 's', 5, '#ffd23f'], ['달빛 연어', '#c8d8ff', 'n', 5, '#fff6c8'], ['번개 장어', '#ffe14a', 'E', 5, '#3a5aff'],
    ['수정 해마', '#c8f0ff', 'Q', 5, '#ffffff'], ['심연 아귀', '#1a1a2a', 'A', 5, '#ff5aa0'],
    // 전설 (4) · 신화 (2, 요정의 샘에서만)
    ['레비아탄 (전설)', '#2a3a6a', 'W', 6, '#7ad8ff'], ['천년 잉어 (전설)', '#ffd23f', 's', 6, '#ffffff'], ['태양 물고기 (전설)', '#ff9a3a', 'D', 6, '#ffe14a'], ['심해 용 (전설)', '#3a2a5a', 'E', 6, '#ff5aa0'],
    ['별빛 물고기 (신화)', '#1a2a5a', 't', 6, '#ffe14a'], ['벚꽃 요정어 (신화)', '#ffd0dc', 't', 6, '#ff8ab0']
  );
  // 등급 합계 확률을 예전(64종)과 똑같이: 한 종의 무게 = 등급 무게 × 예전 종 수 ÷ 지금 종 수
  const FISH_ORIG_N = { 1: 13, 2: 18, 3: 14, 4: 9, 5: 6, 6: 2, m6: 2 };
  const fishTierKey = (f) => (/신화/.test(f[0]) ? 'm' : '') + f[3];
  // 등급 재정립 코드가 불러온 뒤에 등급을 바꿔서, 처음 쓸 때 셉니다
  let FISH_NOW_N = null;
  const fishWeight = (i, W8, spring) => { if (!FISH_NOW_N) { FISH_NOW_N = {}; FISH.forEach((g) => { const k = fishTierKey(g); FISH_NOW_N[k] = (FISH_NOW_N[k] || 0) + 1; }); } const f = FISH[i], k = fishTierKey(f), myth = k[0] === 'm'; if (myth && !spring) return 0; return W8[f[3]] * (FISH_ORIG_N[k] || 1) / (FISH_NOW_N[k] || 1) * (myth ? 4 : 1); };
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
  // 잠자리채와 잠자리 (세계수의 숲 특별 동작)
  const NET = sprite(['...ooo..', '..owwwo.', '.owwwwwo', '.owwwwwo', '..owwwo.', '...ooo..', '....d...', '.....d..', '......d.', '.......d'], { o: '#5a3a24', w: 'rgba(255,255,255,.55)', d: '#8b5a2b' }, 3);
  const DFLY = '<div class="dw">' + sprite(['.bb.bb..', 'bbbbbb..', '........'], { b: 'rgba(200,245,255,.9)' }, 3) + '</div><div class="db">' + sprite(['........', '........', 'kggggggy'], { g: '#3fb8a0', y: '#2a7a6a', k: '#1a3a3a' }, 3) + '</div>';
  // ===== 1.19 새 치장템: 등 · 펫 · 발자국 · 이름표 · 말풍선 + 모자·손 몇 가지 =====
  Object.assign(ACC_PAL, { 'ㄱ': '#a855f7', 'ㄴ': '#d8b4fe', 'ㄷ': '#f97316', 'ㄹ': '#5a3a24', 'ㅁ': '#c4c8d0', 'ㅂ': '#4b5563', 'ㅅ': '#fbcfe8', 'ㅇ': '#bae6fd', 'ㅈ': '#86efac', 'ㅊ': '#1f2937', 'ㅋ': '#d4a017', 'ㅌ': '#b91c1c', 'ㅍ': '#2dd4bf', 'ㅎ': '#fde68a' });
  const NEWACC = {
    // 등 (몸 뒤에 그려져요)
    backpack: ['배낭', 'back', 0, 50, ['..777..', '.77777.', '.7ㄹㄹ7.', '.77777.', '.77777.']],
    turtle: ['거북 등껍질', 'back', 1, 150, ['..444..', '.4ㅈ4ㅈ4.', '4ㅈ444ㅈ4', '44ㅈ4ㅈ44', '.44444.']],
    flowerbasket: ['꽃 바구니 등짐', 'back', 1, 180, ['.5.6.1.', '5464545', '.77777.', '.7ㄹ7ㄹ7.', '..777..']],
    bfly: ['나비 날개', 'back', 1, 160, ['55.........55', '555.......555', '5655.....5565', '.555.....555.', '..55.....55..']],
    angelw: ['천사 날개', 'back', 2, 500, ['22.........22', '222.......222', '2ㅇ22.....22ㅇ2', '.222.....222.', '..22.....22..']],
    batw: ['박쥐 날개', 'back', 2, 450, ['ㅊ...........ㅊ', 'ㅊㅊ.........ㅊㅊ', 'ㅊㄱㅊ.......ㅊㄱㅊ', '.ㅊㅊㅊ.....ㅊㅊㅊ.', '..ㅊ.ㅊ...ㅊ.ㅊ..']],
    fairyw: ['요정 날개', 'back', 3, 1400, ['ㅇㅇ.........ㅇㅇ', 'ㅇ9ㅇ.......ㅇ9ㅇ', 'ㅇ99ㅇ.....ㅇ99ㅇ', '.ㅅㅇㅇ.....ㅇㅇㅅ.', '..ㅅㅅ.....ㅅㅅ..', '...ㅅ.....ㅅ...']],
    dragonw: ['용 날개', 'back', 4, 4000, ['ㅌ.............ㅌ', 'ㅌㅌ...........ㅌㅌ', 'ㅌ1ㅌ.........ㅌ1ㅌ', 'ㅌ11ㅌ.......ㅌ11ㅌ', '.ㅌ11ㅌ.....ㅌ11ㅌ.', '..ㅌㅌ.ㅌ...ㅌ.ㅌㅌ..']],
    rainboww: ['무지개 날개', 'back', 5, 0, ['1.............ㄱ', '1ㄷ...........0ㄱ', '1ㄷ6.........40ㄱ', '.ㄷ64.......640.', '..64.......46..', '...4.......4...'], true],
    // 펫 (옆에서 같이 걸어요)
    chick: ['병아리', 'pet', 0, 60, ['.66.', '6366', '6666', '.ㄷ.ㄷ']],
    kitten: ['아기 고양이', 'pet', 1, 160, ['7...7', '77777', '73737', '77577', '.7.7.']],
    puppy: ['강아지', 'pet', 1, 180, ['ㄹ...ㄹ', 'ㄹ888ㄹ', '.838.', '.858.', '.8.8.']],
    bunny: ['아기 토끼', 'pet', 2, 500, ['2..2', '2..2', '2222', '2323', '2552', '.22.']],
    ghost: ['꼬마 유령', 'pet', 2, 0, ['.222.', '22222', '23232', '22222', '2.2.2'], true],
    penguin: ['아기 펭귄', 'pet', 3, 1500, ['.ㅊㅊ.', 'ㅊ22ㅊ', 'ㅊ3ㄷ3', 'ㅊ22ㅊ', '.ㄷㄷ.']],
    babydragon: ['꼬마 용', 'pet', 4, 4500, ['..4.4.', '.4444.', '443444', '.444ㅈ4', '.4.4..']],
    unipet: ['꼬마 유니콘', 'pet', 4, 4000, ['....ㄱ....', '...222.2.', '..22222..', '.222252..', '2222222..', '.2.2.2...']],
    sprite: ['순무 새싹 정령', 'pet', 5, 11000, ['.4.4.', '..4..', '.ㄱㄱㄱ.', 'ㄱ3ㄱ3ㄱ', '.222.', '..2..']],
    // 발자국 (걸을 때 남아요): fx 로 그려요
    tr_paw: ['발도장', 'trail', 0, 50, ['3.3', '.3.', '333']],
    tr_petal: ['꽃잎 발자국', 'trail', 1, 150, ['.5.', '565', '.5.']],
    tr_star: ['별 발자국', 'trail', 2, 450, ['.6.', '666', '.6.']],
    tr_heart: ['하트 발자국', 'trail', 2, 500, ['1.1', '111', '.1.']],
    tr_rainbow: ['무지개 발자국', 'trail', 3, 1500, ['1ㄷ6', '409', 'ㄱ..']],
    tr_fire: ['불꽃 발자국', 'trail', 4, 3500, ['.1.', 'ㄷ1ㄷ', '666']],
    tr_galaxy: ['은하수 발자국', 'trail', 5, 10000, ['ㄱ.6', '.2.', '0.ㄱ']],
    // 이름표 테두리
    tg_wood: ['나무 팻말 이름표', 'tag', 0, 40, ['777777', '7ㄹㄹㄹㄹ7', '777777']],
    tg_ribbon: ['리본 이름표', 'tag', 1, 150, ['5.55.5', '555555', '5.55.5']],
    tg_flower: ['꽃 이름표', 'tag', 2, 400, ['5.6.1.', '444444', '.1.5.6']],
    tg_star: ['별빛 이름표', 'tag', 3, 1200, ['6.ㄱ.6.', 'ㄱㄱㄱㄱㄱㄱ', '.6.ㄱ.6']],
    tg_gold: ['황금 이름표', 'tag', 4, 3000, ['ㅋ6ㅋ6ㅋ6', '6ㅎㅎㅎㅎ6', 'ㅋ6ㅋ6ㅋ6']],
    tg_rainbow: ['무지개 이름표', 'tag', 5, 9000, ['1ㄷ6409', 'ㄱ....1', '1ㄷ6409']],
    // 말풍선 스킨
    bs_cloud: ['구름 말풍선', 'bubble', 0, 50, ['.222.', '22222', '.2.2.']],
    bs_heart: ['분홍 하트 말풍선', 'bubble', 1, 180, ['ㅅ5ㅅ5ㅅ', 'ㅅㅅ5ㅅㅅ', '.ㅅㅅㅅ.']],
    bs_letter: ['편지지 말풍선', 'bubble', 2, 500, ['88888', '8ㄹㄹㄹ8', '88888']],
    bs_neon: ['네온 말풍선', 'bubble', 3, 1600, ['ㅍㅍㅍㅍㅍ', 'ㅍㅊㅊㅊㅍ', 'ㅍㅍㅍㅍㅍ']],
    bs_scroll: ['두루마리 말풍선', 'bubble', 4, 3500, ['ㄹ888ㄹ', '.8ㄹ8.', 'ㄹ888ㄹ']],
    bs_galaxy: ['별하늘 말풍선', 'bubble', 5, 9500, ['ㄱ6ㄱ0ㄱ', 'ㅊㅊ6ㅊㅊ', 'ㄱ0ㄱ6ㄱ']],
    // 모자 · 손
    headphone: ['헤드폰', 'head', 1, 140, ['.ㅊㅊㅊㅊㅊㅊㅊ.', 'ㅊ.......ㅊ', '1.......1', '1.......1']],
    mushhat: ['버섯 모자', 'head', 1, 170, ['..1111..', '.121121.', '11111111', '...88...']],
    witchhat: ['마녀 모자', 'head', 2, 550, ['....ㄱ..', '...ㄱㄱ..', '..ㄱㄱㄱ..', '.ㄱ6ㄱㄱㄱ.', 'ㄱㄱㄱㄱㄱㄱㄱㄱ']],
    balloon: ['풍선', 'hand', 0, 50, ['.11.', '1121', '1111', '.11.', '..3.', '..3.', '..3.']],
    torch: ['횃불', 'hand', 3, 1300, ['.1.', '1ㄷ1', '.6.', '.7.', '.7.', '.7.']],
    rod: ['낚싯대', 'hand', 1, 250, ['.....7.', '....7.9', '...7..9', '..7...1', '.7....9', '7.....3']],
    goldrod: ['황금 낚싯대', 'hand', 4, 4000, ['......6', '.....6ㅎ', '....6.ㅎ', '...6..1', '..6...ㅎ', '.6....3', '6......']]
  };
  // 날개: 왼쪽 반쪽 모양을 색칠해서 좌우로 펼쳐요 (F 깃, M 막, S 그늘)
  const WSH = {
    feather: ['F.......', 'FF......', 'FFF.....', 'FFFF.F..', 'FFFFFFFF', '.FFFFFFF', '..SFFFFF', '....SSFF'],
    membrane: ['F.......', 'FF......', 'FMF.....', 'FMMF..F.', 'FMMMFFMF', '.FMMMMMF', '..F.FMMF', '......FF'],
    butterfly: ['.FF.....', 'FMMF....', 'FMMMF...', 'FMMMMFF.', '.FFMMMMF', '..FMMMMF', '..FMMMF.', '...FFF..']
  };
  const wing = (shape, F, M, S, rowsCol) => { const L = WSH[shape].map((r, y) => r.replace(/F/g, rowsCol ? rowsCol[y % rowsCol.length] : F).replace(/M/g, M || F).replace(/S/g, S || F)); return L.map((r) => r + r.split('').reverse().join('')); };
  NEWACC.bfly[4] = wing('butterfly', 'ㄱ', '5', null); NEWACC.angelw[4] = wing('feather', '2', null, 'ㅇ'); NEWACC.batw[4] = wing('membrane', 'ㅊ', 'ㄱ', null);
  NEWACC.fairyw[4] = wing('butterfly', '0', 'ㅇ', null); NEWACC.dragonw[4] = wing('membrane', 'ㅌ', '1', null); NEWACC.rainboww[4] = wing('feather', '1', null, null, ['1', 'ㄷ', '6', '4', '0', 'ㄱ', 'ㄱ', 'ㄱ']);
  NEWACC.backpack[4] = ['.7777.', '777777', '7ㄹㄹㄹㄹ7', '777777', '7ㅋㅋ77', '777777', '.7777.'];
  NEWACC.turtle[4] = ['..444..', '.4ㅈ4ㅈ4.', '4ㅈ444ㅈ4', '44ㅈ4ㅈ44', '4ㅈ444ㅈ4', '.44444.', '..444..'];
  NEWACC.flowerbasket[4] = ['5.6.1.5', '5464545', '4545464', '7777777', '7ㄹ7ㄹ7ㄹ7', '.77777.'];
  Object.entries(NEWACC).forEach(([k, [label, slot, tier, price, rows, box]]) => {
    const at = slot === 'head' ? 'top' : slot === 'hand' ? 'hand' : slot;
    const vis = slot === 'back' || slot === 'pet' || slot === 'head' || slot === 'hand';
    ACC[k] = Object.assign({ label, slot, at, tier, rows: vis ? rows : null, prev: rows, wing: /날개/.test(label) }, box ? { box: true } : {});
    if (price) { ACC[k].price = price; ACC_SHOP[k] = [tier, price]; }
  });
  const SLOT_NAMES = { head: '모자', side: '머리핀', face: '얼굴', neck: '목', badge: '배지', hand: '손', back: '등', pet: '펫', trail: '발자국', tag: '이름표', bubble: '말풍선' };
  // 염색: 장신구 색을 원하는 색조로 (명암은 그대로)
  const DYES = { red: '#e5484d', orange: '#f97316', yellow: '#f5c518', green: '#22a559', mint: '#2dd4bf', sky: '#38bdf8', blue: '#3b5bdb', purple: '#8b5cf6', pink: '#ec4899', brown: '#8b5a2b', black: '#3a3a44', white: '#e8e8f0' };
  const hsl = (h) => { h = h.replace('#', ''); const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let H = 0, S = 0; if (mx !== mn) { const d = mx - mn; S = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H /= 6; } return [H, S, l]; };
  const rgb = (H, S, L) => { const f = (n) => { const k = (n + H * 12) % 12, a = S * Math.min(L, 1 - L); return Math.round((L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const dyeCache = {};
  function dyeArt(rows, dye) {
    const key = rows.join('|') + '@' + dye; if (dyeCache[key]) return dyeCache[key];
    const target = DYES[dye]; if (!target) return { rows, pal: {} };
    const [th, ts, tl] = hsl(target), pal = {}, map = {};
    let n = 0;
    const out = rows.map((r) => r.split('').map((ch) => {
      if (ch === '.' || ch === '3' || ch === 'ㅊ') return ch;
      if (!map[ch]) { const src = ACC_PAL[ch] || '#888888', [, s, l] = hsl(src); const nc = String.fromCharCode(0xAC00 + 3000 + Object.keys(dyeCache).length * 16 + n++); map[ch] = nc; const L = dye === 'white' ? Math.min(0.95, 0.55 + l * 0.45) : dye === 'black' ? 0.12 + l * 0.35 : Math.max(0.18, Math.min(0.85, l * 0.75 + tl * 0.25)); pal[nc] = rgb(th, Math.max(ts * 0.85, s * 0.5), L); }
      return map[ch];
    }).join(''));
    return (dyeCache[key] = { rows: out, pal });
  }
  // ===== 1.18 가격·등급 재정립 =====
  // 등급 6단계: 0 일반(회색) · 1 고급(초록) · 2 희귀(파랑) · 3 영웅(보라) · 4 전설(금색) · 5 신화(무지개)
  // 하루 평균 약 200하트 기준: 일반 몇 시간 / 고급 하루 / 희귀 2~4일 / 영웅 1주 / 전설 2~4주 / 신화 1~2달
  const stripT = (o) => { if (o && o.label) o.label = o.label.replace(/ \((전설|신화)\)$/, ''); };
  Object.assign(ACC_SHOP, { ribbon: [0, 20], scarf: [0, 30], candy: [0, 30], glasses: [0, 40], flag: [0, 40], santa: [0, 50],
    bouquet: [1, 120], crown: [1, 150], flowerpin: [1, 180], wand: [2, 400], sword: [2, 450], halo: [2, 600],
    aurora: [3, 1200], goldcrown: [3, 1500], flowercrown: [4, 3000], leafcape: [4, 3500], starscepter: [4, 4000],
    starcrown: [5, 9000], worldbranch: [5, 12000] });
  Object.entries(ACC_SHOP).forEach(([k, [t, pr]]) => { if (ACC[k]) { ACC[k].tier = t; ACC[k].price = pr; } });
  Object.assign(ACC.sprout || {}, { tier: 1, limited: '출석' }); Object.assign(ACC.starband || {}, { tier: 3, limited: '출석' }); Object.assign(ACC.rainbow || {}, { tier: 5, limited: '출석' });
  ['earmuff', 'hanbok', 'choco'].forEach((k) => ACC[k] && Object.assign(ACC[k], { tier: 2, limited: '월 한정' }));
  if (ACC.medal) Object.assign(ACC.medal, { tier: 3, limited: '공동 목표' });
  Object.values(ACC).forEach(stripT);
  const AP = { dust: 40, hearts: 60, ring: 150, leaves: 180, flame: 500, ripple: 500, frost: 500, thunder: 1500, sakura: 1600, golden: 4000, shadow: 4500, galaxy: 12000, worldtree: 15000 };
  Object.entries(AP).forEach(([k, p]) => { if (AURAS[k]) AURAS[k].price = p; });
  const SKP = { elf: [2, 900], bee: [2, 900], santa: [2, 800], pirate: [2, 1000], wizard: [3, 1200], hanbok: [3, 1200], knight: [3, 1500], ninja: [3, 1500], astro: [3, 1800], fawn: [4, 5000],
    angel: [4, 0], cyber: [4, 0], dino: [4, 0], prince: [4, 0], postman: [5, 0], rudolph: [3, 0] };
  Object.entries(SKP).forEach(([k, [t, p]]) => { if (SKINS[k]) { SKINS[k].tier = t; if (p) SKINS[k].price = p; } });
  if (SKINS.rudolph) SKINS.rudolph.limited = '이벤트';
  const GP = { grass: [0, 20], snow: [0, 20], sand: [0, 20], wood: [0, 30], brick: [0, 30], flower: [0, 40], stones: [0, 50],
    neon: [1, 150], yard: [1, 150], moon: [1, 150], seabed: [1, 150], candy: [1, 150], starlit: [2, 400], fairy: [2, 450], gold: [3, 1000], moss: [4, 3000] };
  Object.entries(GP).forEach(([k, [t, p]]) => { if (GROUNDS[k]) { GROUNDS[k][1] = p; GROUNDS[k][2] = t; GROUNDS[k][0] = GROUNDS[k][0].replace(/ \((전설|신화)\)$/, ''); } });
  const BP = { hills: [0, 40], city: [0, 50], forest: [0, 50], sea: [0, 50], sky: [0, 60], cyber: [2, 600], hanok: [2, 600], candy: [2, 600], space: [2, 700], ocean: [2, 700], xmas: [2, 600],
    kingdom: [4, 3000], fairy: [4, 3500], winter: [4, 4000], worldtree: [5, 8000], dragon: [5, 10000], village: [5, 15000] };
  Object.entries(BP).forEach(([k, [t, p]]) => { if (BACKDROPS[k]) { BACKDROPS[k][1] = p; BACKDROPS[k][2] = t; BACKDROPS[k][0] = BACKDROPS[k][0].replace(/ \((전설|신화)\)$/, ''); } });
  if (BACKDROPS.xmas) BACKDROPS.xmas[3] = '12월 한정';
  BACKDROPS.skywhale = ['하늘 고래의 구름바다', 4000, 4];
  // 가구: 기본·테마는 1.5배, 세트 가구는 등급 가격대로
  const FT = { castle: [4, 2000], fountain: [3, 1500], throne: [3, 1200], starlamp: [3, 900], dragonst: [3, 1800],
    sapling: [5, 5000], spring: [5, 4000], crystal: [5, 3500], fairylamp: [5, 2500], glowshroom: [5, 2500],
    fcarriage: [4, 3500], fcastle: [4, 3000], fcarousel: [4, 2500], fwell: [3, 1200], fmusicbox: [2, 600], fstreetlamp: [2, 300] };
  Object.entries(FURNI).forEach(([k, f]) => {
    if (FT[k]) { f.tier = FT[k][0]; f.price = FT[k][1]; }
    else if (f.box) { /* 상자 가구는 원래 등급 그대로 */ }
    else if (f.cat === 'season') { f.tier = 2; f.limited = '시즌 한정'; }
    else if (k === 'plot') { f.tier = 0; }
    else if (['cyber', 'hanok', 'space', 'ocean', 'candy'].includes(f.cat)) { f.price = Math.round(f.price * 1.5 / 10) * 10; f.tier = f.price >= 300 ? 2 : 1; }
    else if (f.price) { f.price = Math.max(5, Math.round(f.price * 1.5)); f.tier = 0; }
    f.label = f.label.replace(/ \((전설|신화)\)$/, '');
  });
  // 물고기: 희귀도 r1~r5 = 일반~전설, 이름에 (신화)·(전설) 붙은 4종은 새 등급 r6 신화
  FISH.forEach((f) => { if (/\((신화|전설)\)/.test(f[0])) f[3] = 6; });
  const TIERS_INFO = {
    names: TIERS.map((t) => t[0]),
    tierOfFish: (r) => Math.max(0, Math.min(5, (r || 1) - 1)),
    badge: (t, small) => (t == null || t < 0 ? '' : '<i class="tb t' + t + (small ? ' sm' : '') + '">' + TIERS[t][0] + '</i>'),
    lim: (l) => (l ? '<i class="tb lim">' + l + '</i>' : '')
  };
  root.EB_SPRITES = { SLOT_NAMES, DYES, dyeArt, TIERS_INFO, NET, DFLY, TIERS, AURAS, SETS, SKINS, FISH_SHAPES, fishSprite, fishWeight, FURNI_PAL, GROUNDS, BACKDROPS, FURNI_CATS, ANIMALS, ITEMS, ITEM_PAL, METEOR, METEOR_PAL, ACC, ACC_PAL, EMO, EMO_PAL, RPS, FURNI, CAKE, GIFT, BUSH, FISH, FISH_ROWS, sprite, compose, frames };
})(typeof window !== 'undefined' ? window : globalThis);
