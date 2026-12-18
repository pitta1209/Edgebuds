// 던지기 확장: 새 던질 거리 + 맞았을 때 효과
(function (root) {
  const S = root.EB_SPRITES;
  Object.assign(S.ITEM_PAL, { P: '#ff8ab0', Y: '#ffd23f', G: '#5fbf5a', B: '#5aa0e8', W: '#ffffff', T: '#e5484d', C: '#fff3d6', K: '#c98a4a', L: '#c9b6ff', S: '#b9c8d6', M: '#ff4f8b', Z: '#8fe86a', N: '#8b5a2b', O: '#2b2622', A: '#7ac8ff', F: '#f6a04a' });
  // [이름, 그림, 잠금 가격(0 = 무료), 효과]
  const NEW = {
    flower: ['꽃', ['.P.P.', 'PPYPP', '.P.P.', '..G..', '.GG..'], 0, 'petal'],
    water: ['물풍선', ['..B..', '.BBB.', 'BBWBB', 'BBBBB', '.BBB.', '..O..'], 0, 'splash'],
    tomato: ['토마토', ['..G..', '.TTT.', 'TTWTT', 'TTTTT', '.TTT.'], 0, 'tomato'],
    ball: ['공', ['.TTT.', 'TWWTT', 'TTTTT', 'TTWWT', '.TTT.'], 0, 'bounce'],
    plane: ['종이비행기', ['W......', 'SWW....', '.SWWWWW', '.SWWWW.', 'S..S...'], 0, 'plane'],
    star: ['별', ['..Y..', '.YYY.', 'YYYYY', '.YYY.', '.Y.Y.'], 0, 'sparkle'],
    pillow: ['베개', ['.WWWWW.', 'WWWWWWW', 'WWLLWWW', 'WWWWWWW', '.WWWWW.'], 200, 'feather'],
    banana: ['바나나 껍질', ['...Y.', '..YY.', '.YYY.', 'YY.YY', 'Y...Y'], 200, 'slip'],
    fish: ['생선', ['.SSS..S', 'SSSSSSS', 'SOSSSSS', 'SSSSSSS', '.SSS..S'], 300, 'flop'],
    pie: ['크림 파이', ['..WWW..', '.WWWWW.', 'KKKKKKK', 'NKNKNKN', '.KKKKK.'], 400, 'pie'],
    slime: ['슬라임', ['..ZZ..', '.ZZZZ.', 'ZWZZOZ', 'ZZZZZZ', '.ZZZZ.'], 500, 'slime'],
    popper: ['폭죽', ['....Y', '..T.B', '.PPP.', 'PPPP.', 'PPP..'], 600, 'confetti'],
    boomerang: ['부메랑', ['NNN...', 'N.NN..', '...NN.', '....NN', '...NN.'], 800, 'boomer'],
    kiss: ['뽀뽀', ['.MM.MM.', 'MMMMMMM', 'MMWMMMM', '.MMMMM.', '..MMM..'], 1000, 'kiss'],
    bomb: ['방귀 폭탄', ['...Y.', '..N..', '.OOO.', 'OOWOO', 'OOOOO', '.OOO.'], 1500, 'fart'],
    rainbow: ['무지개 구슬', ['.TFY.', 'TFYGB', 'FYGBL', 'YGBLM', '.BLM.'], 3000, 'rainbow']
  };
  Object.keys(NEW).forEach((k) => { S.ITEMS[k] = { label: NEW[k][0], rows: NEW[k][1] }; });
  const FX = { heart: 'hearts', cookie: 'none', snow: 'snow', rock: 'hit', gift: 'none' };
  Object.keys(NEW).forEach((k) => { FX[k] = NEW[k][3]; });
  const PRICE = {}; Object.keys(NEW).forEach((k) => { PRICE[k] = NEW[k][2]; });

  // ---------- 파티클 ----------
  function burst(x, y, o) {
    const n = o.n || 12, layer = document.body;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'tpart';
      const c = Array.isArray(o.c) ? o.c[i % o.c.length] : o.c;
      if (o.txt) { d.textContent = Array.isArray(o.txt) ? o.txt[i % o.txt.length] : o.txt; d.style.fontSize = (o.fs || 14) + 'px'; d.style.color = c || ''; }
      else { const s = o.s || 5; d.style.width = s + 'px'; d.style.height = (o.h || s) + 'px'; d.style.background = c; if (o.round) d.style.borderRadius = '50%'; }
      d.style.left = x + 'px'; d.style.top = y + 'px';
      layer.appendChild(d);
      const a = (o.a0 != null ? o.a0 : 0) + (o.spread != null ? o.spread : Math.PI * 2) * (i / n + Math.random() * 0.08) - (o.spread != null ? o.spread / 2 : 0);
      const v = (o.v || 70) * (0.6 + Math.random() * 0.7), dx = Math.cos(a) * v, dy = Math.sin(a) * v, g = o.g != null ? o.g : 60, T = (o.t || 800) * (0.8 + Math.random() * 0.4);
      const fr = []; for (let k = 0; k <= 8; k++) { const t = k / 8; fr.push({ transform: 'translate(' + (dx * t + (o.sway ? Math.sin(t * 6 + i) * 10 : 0)) + 'px,' + (dy * t + g * t * t) + 'px) rotate(' + (o.rot ? t * o.rot * (i % 2 ? 1 : -1) : 0) + 'deg)', opacity: t < 0.7 ? 1 : (1 - t) / 0.3 }); }
      d.animate(fr, { duration: T, easing: 'linear' }).onfinish = () => d.remove();
    }
  }
  // 캐릭터에 붙는 얼룩 (파이 · 토마토 · 슬라임)
  function splat(to, color, drip, ms) {
    if (!to || !to.el) return;
    const s = document.createElement('i');
    s.className = 'splat' + (drip ? ' drip' : '');
    s.style.setProperty('--sc', color);
    to.el.appendChild(s);
    setTimeout(() => { s.classList.add('out'); setTimeout(() => s.remove(), 500); }, ms || 2600);
  }
  function wobble(to, cls, ms) { if (!to || !to.el) return; to.el.classList.remove(cls); void to.el.offsetWidth; to.el.classList.add(cls); setTimeout(() => to.el && to.el.classList.remove(cls), ms); }

  // 반환값: true면 기본 '맞음'(튕김) 동작을 하지 않아요
  function land(item, from, to, x, y, it, api) {
    const fx = FX[item] || 'hit';
    const hitIt = () => { if (to.walker) to.walker.hit(from && from.walker && from.walker.x > to.walker.x); wobble(to, 'hit', 520); };
    switch (fx) {
      case 'hearts': burst(x, y - 6, { n: 6, txt: '♥', c: ['#ff5d73', '#ff8ab0'], v: 40, g: -50, t: 1100, spread: 1.6, a0: -Math.PI / 2, sway: 1 }); return false;
      case 'snow': burst(x, y, { n: 12, s: 4, c: '#e3f1ff', round: 1, v: 60, g: 80 }); return false;
      case 'petal': burst(x, y, { n: 14, s: 5, h: 4, c: ['#ff8ab0', '#ffc2d6', '#ffd23f'], v: 60, g: 50, t: 1300, rot: 300, sway: 1 }); if (to.walker && to.walker.emote) to.walker.emote('love'); return true;
      case 'splash': burst(x, y, { n: 16, s: 4, c: ['#5aa0e8', '#9ad0ff', '#ffffff'], round: 1, v: 90, g: 140, t: 700 }); return false;
      case 'tomato': burst(x, y, { n: 10, s: 5, c: ['#e5484d', '#ff7a7a'], round: 1, v: 70, g: 120 }); splat(to, '#e5484d', true, 2400); return false;
      case 'bounce': {
        hitIt();
        const b = from && from.el ? from.el.querySelector('.body').getBoundingClientRect() : null;
        if (!b) return true;
        const x2 = b.left + b.width / 2, y2 = b.top + b.height * 0.4, t0 = performance.now(), T = 750, peak = Math.min(y, y2) - 110;
        const hw = it.offsetWidth / 2 || 8, hh = it.offsetHeight / 2 || 8;
        document.body.appendChild(it);
        const st = (n) => { const k = Math.min(1, (n - t0) / T); it.style.left = (x + (x2 - x) * k - hw) + 'px'; it.style.top = ((1 - k) * (1 - k) * y + 2 * (1 - k) * k * peak + k * k * y2 - hh) + 'px'; it.style.transform = 'rotate(' + Math.round(-k * 720) + 'deg)'; if (k < 1) requestAnimationFrame(st); else { it.remove(); if (from.walker) from.walker.hop(280); } };
        requestAnimationFrame(st);
        return true;
      }
      case 'plane': burst(x, y - 10, { n: 3, txt: '✉', c: '#5aa0e8', v: 30, g: -40, t: 1200, spread: 1, a0: -Math.PI / 2 }); if (to.walker && to.walker.emote) to.walker.emote('happy'); return true;
      case 'sparkle': burst(x, y, { n: 12, txt: ['✦', '✧'], c: ['#ffd23f', '#fff2a8'], fs: 12, v: 70, g: 0, t: 900 }); if (to.walker && to.walker.emote) to.walker.emote('happy'); return true;
      case 'feather': burst(x, y, { n: 14, s: 6, h: 3, c: ['#ffffff', '#efe6ff'], v: 60, g: 30, t: 2000, rot: 500, sway: 1 }); hitIt(); return true;
      case 'slip': if (to.walker) { to.walker.hop(260); to.walker.spin = (Math.random() < 0.5 ? -1 : 1) * 900; } wobble(to, 'slipped', 1200); burst(x, y + 10, { n: 4, txt: '!', c: '#e5484d', v: 30, g: -30, t: 700, spread: 1.2, a0: -Math.PI / 2 }); return true;
      case 'flop': {
        hitIt();
        const f = document.createElement('div'); f.className = 'item flop'; f.innerHTML = it.innerHTML;
        f.style.left = (x - 10) + 'px'; f.style.top = (window.innerHeight - 22) + 'px'; document.body.appendChild(f);
        setTimeout(() => f.remove(), 1800);
        return true;
      }
      case 'pie': burst(x, y, { n: 10, s: 6, c: ['#fff3d6', '#ffffff'], round: 1, v: 60, g: 90 }); splat(to, '#fff6e2', true, 3200); hitIt(); return true;
      case 'slime': burst(x, y, { n: 10, s: 6, c: ['#8fe86a', '#b8f5a0'], round: 1, v: 60, g: 150 }); splat(to, '#8fe86a', true, 3500); wobble(to, 'jelly', 900); return true;
      case 'confetti': burst(x, y - 10, { n: 26, s: 5, h: 3, c: ['#e5484d', '#ffd23f', '#5aa0e8', '#5fbf5a', '#ff8ab0', '#c9b6ff'], v: 140, g: 160, t: 1400, rot: 600, spread: 2.2, a0: -Math.PI / 2 }); if (to.walker && to.walker.emote) to.walker.emote('happy'); return true;
      case 'boomer': {
        hitIt();
        const b = from && from.el ? from.el.querySelector('.body').getBoundingClientRect() : null;
        if (!b) return true;
        const x2 = b.left + b.width / 2, y2 = b.top + b.height * 0.4, t0 = performance.now(), T = 900, hw = 8, hh = 8;
        document.body.appendChild(it);
        const st = (n) => { const k = Math.min(1, (n - t0) / T); const sw = Math.sin(k * Math.PI) * 90; it.style.left = (x + (x2 - x) * k - hw) + 'px'; it.style.top = (y + (y2 - y) * k - sw - hh) + 'px'; it.style.transform = 'rotate(' + Math.round(k * 1440) + 'deg)'; if (k < 1) requestAnimationFrame(st); else it.remove(); };
        requestAnimationFrame(st);
        return true;
      }
      case 'kiss': burst(x, y - 10, { n: 8, txt: ['♥', '💋'], c: ['#ff4f8b', '#ff8ab0'], fs: 15, v: 50, g: -60, t: 1500, spread: 1.8, a0: -Math.PI / 2, sway: 1 }); if (to.walker && to.walker.emote) to.walker.emote('love'); wobble(to, 'blush', 1500); return true;
      case 'fart': burst(x, y, { n: 12, s: 16, c: ['rgba(160,200,90,.55)', 'rgba(190,220,120,.45)'], round: 1, v: 70, g: -20, t: 1500 }); burst(x, y - 20, { n: 3, txt: '💨', fs: 18, v: 50, g: -20, t: 1200 }); if (to.walker && to.walker.emote) to.walker.emote('angry'); return true;
      case 'rainbow': burst(x, y, { n: 30, txt: '★', c: ['#e5484d', '#f6a04a', '#ffd23f', '#5fbf5a', '#5aa0e8', '#c9b6ff'], fs: 13, v: 120, g: 40, t: 1500 }); if (to.walker && to.walker.emote) to.walker.emote('happy'); wobble(to, 'rainglow', 2400); return true;
      case 'none': return false;
      default: return false;
    }
  }

  root.EB_THROWS = { NEW, PRICE, land, burst };
})(typeof window !== 'undefined' ? window : globalThis);
