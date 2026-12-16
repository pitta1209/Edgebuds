// 경마용 달리기 그림: 기존 픽셀 그림을 그대로 쓰되, 줄 단위로 "귀/머리 · 몸통 · 다리"로 나눠 코드로 움직여요.
// 생김새는 바꾸지 않아요 (같은 픽셀, 같은 색). 결과는 캐릭터·자세별 8프레임 캔버스로 미리 만들어 둬요.
(function (root) {
  const cache = {};
  // 8프레임 달리기: 딛기 → 낮아짐 → 밀어내기 → 뜨기 (두 다리가 반 박자 엇갈림)
  const CYCLE = [
    { by: 0, L: [1, 0], R: [-1, -1] },    // 딛기(앞발 L)
    { by: 1, L: [0, 0], R: [-1, -1] },    // 낮아짐
    { by: 1, L: [-1, 0], R: [0, -1] },    // 밀어내기
    { by: 0, L: [-1, -1], R: [1, 0] },    // 뜨기 · 반대 발 딛기
    { by: 0, L: [-1, -1], R: [1, 0] },
    { by: 1, L: [-1, -1], R: [0, 0] },
    { by: 1, L: [0, -1], R: [-1, 0] },
    { by: 0, L: [1, 0], R: [-1, -1] }
  ];
  // 자세별 조정: lean(위쪽 줄을 앞으로 밀기, 픽셀) · squash(몸 낮추기) · stride(보폭 배율)
  const POSE = {
    ready: { lean: 0, squash: 1, stride: 0, frames: 2 },
    run: { lean: 1, squash: 0, stride: 1 },
    sprint: { lean: 2, squash: 1, stride: 2 },
    tired: { lean: 0, squash: 0, stride: 1, droop: 1 },
    blind: { lean: -1, squash: 0, stride: 1, wobble: 1 },
    sulk: { lean: -1, squash: 0, stride: 0 },
    win: { lean: 0, squash: 0, stride: 0, hop: 1 },
    jog: { lean: 0, squash: 0, stride: 1 }
  };
  function parts(rows) {
    const H = rows.length, W = rows[0].length;
    let top = 0, bot = H - 1;
    while (top < H && !/[^.]/.test(rows[top])) top++;
    while (bot > 0 && !/[^.]/.test(rows[bot])) bot--;
    const h = bot - top + 1;
    const legTop = bot - Math.max(1, Math.round(h * 0.12)) ;    // 아래쪽 줄 = 다리
    const earBot = top + Math.max(1, Math.round(h * 0.16));     // 위쪽 줄 = 귀(한 박자 늦게)
    // 다리를 왼쪽/오른쪽으로 나누는 기준: 다리 줄의 칠해진 칸 가운데
    let xs = []; for (let y = legTop; y <= bot; y++) for (let x = 0; x < W; x++) if (rows[y][x] !== '.') xs.push(x);
    const mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : W / 2;
    return { H, W, top, bot, legTop, earBot, mid };
  }
  // 한 프레임을 1칸 = 1px 캔버스로 그려요 (확대는 그릴 때 정수 배율로)
  function draw(rows, pal, P, f, pose, flip) {
    const pad = 4, cv = document.createElement('canvas'); cv.width = P.W + pad * 2; cv.height = P.H + pad * 2;
    const x = cv.getContext('2d');
    const C = CYCLE[f % 8], Cp = CYCLE[(f + 7) % 8];   // 귀는 한 박자 전 위치
    const st = pose.stride, by = pose.stride ? C.by + (pose.squash || 0) : (pose.squash || 0);
    for (let y = 0; y < P.H; y++) {
      const row = rows[y];
      for (let cx = 0; cx < P.W; cx++) {
        const ch = row[cx]; if (ch === '.' || !pal[ch]) continue;
        let dx = 0, dy = 0;
        if (y >= P.legTop) {
          const L = (cx < P.mid ? C.L : C.R); dx = L[0] * st; dy = L[1] * Math.min(1, st);
          if (!st) dy = 0;
        } else {
          dy = by;
          // 기울기: 위로 갈수록 앞(오른쪽)으로
          const k = (P.legTop - y) / Math.max(1, P.legTop - P.top);
          dx = Math.round(pose.lean * k);
          if (y <= P.earBot) { dy = (pose.stride ? Cp.by + (pose.squash || 0) : by) + (pose.droop ? 1 : 0); }
          if (pose.wobble) dx += ((f >> 1) % 2 ? 1 : -1) * Math.round(k);
        }
        x.fillStyle = pal[ch];
        x.fillRect(pad + cx + dx, pad + y + dy, 1, 1);
      }
    }
    return cv;
  }
  // 캐릭터 · 자세 → 8개 캔버스
  function frames(key, rows, pal, poseName) {
    const id = key + '|' + poseName; if (cache[id]) return cache[id];
    const P = parts(rows), pose = POSE[poseName] || POSE.run;
    const n = pose.frames || 8, out = [];
    for (let f = 0; f < n; f++) out.push(draw(rows, pal, P, f, pose));
    out.P = P; return (cache[id] = out);
  }
  root.EB_RIG = { frames, parts, POSE, CYCLE };
})(typeof window !== 'undefined' ? window : globalThis);
