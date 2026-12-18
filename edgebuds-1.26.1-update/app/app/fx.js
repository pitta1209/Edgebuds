// 효과: 메테오 낙하, 폭발 파편, 화면 흔들기
(function (root) {
  const S = () => root.EB_SPRITES;
  const reduce = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // layer: 위치 기준이 되는 요소(position:fixed 또는 relative), target: 맞을 대상의 화면 좌표 rect
  function meteor(opts) {
    const { layer, target, shakeEl, onImpact } = opts;
    const L = layer.getBoundingClientRect();
    const tx = target.left + target.width / 2 - L.left, ty = target.top + target.height / 2 - L.top;
    const sx = tx + 320, sy = -90;
    const m = document.createElement('div');
    m.className = 'fx-meteor';
    m.innerHTML = S().sprite(S().METEOR, S().METEOR_PAL, 6);
    layer.appendChild(m);
    const T = reduce() ? 1 : 700;
    let t0 = null, lastP = 0;
    const step = (t) => {
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / T), e = k * k;
      const x = sx + (tx - sx) * e, y = sy + (ty - sy) * e;
      m.style.transform = 'translate(' + (x - 30) + 'px,' + (y - 27) + 'px)';
      if (t - lastP > 24) { lastP = t; spark(layer, x + 18, y - 18, ['#ff7a1a', '#ffd23f', '#ffb020'], 1, 40, 380); }
      if (k < 1) requestAnimationFrame(step);
      else {
        m.remove();
        burst(layer, tx, ty);
        shake(shakeEl || layer);
        onImpact && onImpact();
      }
    };
    requestAnimationFrame(step);
  }

  function spark(layer, x, y, colors, n, speed, life) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'fx-p';
      const s = 3 + Math.floor(Math.random() * 4);
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + s + 'px;height:' + s + 'px;background:' + colors[i % colors.length];
      layer.appendChild(p);
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random());
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v - speed * 0.5;
      p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + (dy + speed) + 'px)', opacity: 0 }],
        { duration: life * (0.7 + Math.random() * 0.6), easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
    }
  }

  function burst(layer, x, y) {
    spark(layer, x, y, ['#ff7a1a', '#ffd23f', '#8a7d72', '#5e544c', '#ffffff'], reduce() ? 6 : 26, 120, 750);
    const ring = document.createElement('i');
    ring.className = 'fx-ring';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    layer.appendChild(ring);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 480, easing: 'ease-out' }).onfinish = () => ring.remove();
  }

  function shake(el) {
    if (reduce() || !el) return;
    const f = [];
    for (let i = 0; i < 10; i++) { const a = (10 - i) * 1.4; f.push({ transform: 'translate(' + ((Math.random() - .5) * a * 2) + 'px,' + ((Math.random() - .5) * a * 2) + 'px)' }); }
    f.push({ transform: 'translate(0,0)' });
    el.animate(f, { duration: 520, easing: 'linear' });
  }

  root.EB_FX = { meteor, burst, shake, spark };
})(typeof window !== 'undefined' ? window : globalThis);
