// 배경 소리: 용의 성역을 쓰고 있으면 잔잔한 판타지 음악이 작게 깔려요 (tools/ambience.py 로 만든 64초 반복 곡)
// 설정에서 끌 수 있고, 효과음을 꺼 두었거나 방해 금지 중이면 나오지 않아요.
(function (root) {
  const TRACKS = { dragon: 'amb-dragon.ogg' };
  const VOL = 0.22;
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  let au = null, cur = '', fadeT = null;
  function want() {
    if (load('eb_amb', true) === false || load('eb_sound', true) === false) return '';
    if (document.body.classList.contains('quiet')) return '';
    return TRACKS[root.EB_BDKEY] ? root.EB_BDKEY : '';
  }
  function fade(to, ms, done) {
    clearInterval(fadeT); if (!au) return;
    const from = au.volume, t0 = performance.now();
    fadeT = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / ms); au.volume = from + (to - from) * p;
      if (p >= 1) { clearInterval(fadeT); if (done) done(); }
    }, 50);
  }
  function sync() {
    const k = want();
    if (k === cur) return;
    if (au) { const old = au; fade(0, 1500, () => { old.pause(); }); au = null; }
    cur = k;
    if (!k) return;
    au = new Audio(TRACKS[k]); au.loop = true; au.volume = 0;
    au.play().then(() => fade(VOL, 3000)).catch(() => { cur = ''; au = null; });
  }
  setInterval(sync, 2000); setTimeout(sync, 1500);
  root.EB_AMB = { sync, set(on) { try { localStorage.setItem('eb_amb', JSON.stringify(!!on)); } catch (e) { /* 무시 */ } sync(); }, isOn: () => load('eb_amb', true) !== false, playing: () => !!(au && !au.paused) ? cur : '' };
})(window);
