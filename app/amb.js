// 배경 소리: 용의 성역을 쓰고 있으면 잔잔한 판타지 음악이 작게 깔려요 (tools/ambience.py 로 만든 64초 반복 곡)
// 설정에서 끌 수 있고, 효과음을 꺼 두었거나 방해 금지 중이면 나오지 않아요.
(function (root) {
  const TRACKS = { dragon: 'amb-dragon.ogg', village: 'amb-village.ogg' };
  const VOL = 0.22;
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  let au = null, cur = '', fadeT = null;
  function want() {
    if (load('eb_amb', true) === false || load('eb_sound', true) === false) return '';
    if (document.body.classList.contains('quiet')) return '';
    return TRACKS[root.EB_BDKEY] ? root.EB_BDKEY : '';
  }
  // 소리를 서서히 키우거나 줄여요. 대상(el)을 직접 붙잡고 있어서 도중에 배경이 바뀌어도 끝까지 멈춰요
  function fade(to, ms, done, el) {
    const a = el || au; if (!a) return;
    if (!el) clearInterval(fadeT);
    const from = a.volume, t0 = performance.now();
    const iv = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / ms);
      try { a.volume = Math.max(0, Math.min(1, from + (to - from) * p)); } catch (e) { /* 무시 */ }
      if (p >= 1) { clearInterval(iv); if (done) done(); }
    }, 50);
    if (!el) fadeT = iv;
  }
  function sync() {
    const k = want();
    if (k === cur) return;
    if (au) { const old = au; clearInterval(fadeT); fade(0, 1200, () => { old.pause(); old.src = ''; }, old); au = null; }
    cur = k;
    if (!k) return;
    au = new Audio(TRACKS[k]); au.loop = true; au.volume = 0;
    au.play().then(() => fade(VOL, 3000)).catch(() => { cur = ''; au = null; });
  }
  // 순무 마을: 광장 춤(75초 중 24~49초)에 맞춰 축제 곡을 겹쳐 틀고, 그동안 마을 소리는 작게
  const FEST = { a: 24, b: 49, T: 75, vol: 0.34 };
  let fest = null;
  function festTick() {
    const svg = cur === 'village' ? document.querySelector('svg.scene.village') : null;
    const t = svg && svg.getCurrentTime ? svg.getCurrentTime() % FEST.T : -1;
    const on = t >= FEST.a && t < FEST.b;
    if (on && !fest) {
      fest = new Audio('amb-fest.ogg'); fest.volume = 0;
      try { fest.currentTime = Math.max(0, t - FEST.a); } catch (e) { /* 무시 */ }
      const f = fest;
      f.play().then(() => { const t0 = performance.now(); const iv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / 600); f.volume = FEST.vol * p; if (p >= 1) clearInterval(iv); }, 50); }).catch(() => {});
      if (au) fade(VOL * 0.35, 800);
    } else if (!on && fest) {
      const f = fest; fest = null;
      const v0 = f.volume, t0 = performance.now();
      const iv = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / 1200); f.volume = v0 * (1 - p); if (p >= 1) { clearInterval(iv); f.pause(); } }, 50);
      if (au) fade(VOL, 1500);
    }
  }
  setInterval(festTick, 400);
  setInterval(sync, 2000); setTimeout(sync, 1500);
  root.EB_AMB = { sync, set(on) { try { localStorage.setItem('eb_amb', JSON.stringify(!!on)); } catch (e) { /* 무시 */ } sync(); }, isOn: () => load('eb_amb', true) !== false, playing: () => !!(au && !au.paused) ? cur : '', festOn: () => !!(fest && !fest.paused) };
})(window);
