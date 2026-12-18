// 1.20 리디자인 공용: 축하 연출 · 빈 화면 도우미
(function (root) {
  const COL = { gold: ['#fff6d6', '#e8a317'], green: ['#eaf7e4', '#3f9a56'], blue: ['#e6f1fd', '#3b82f6'], pink: ['#ffeaf3', '#ff4fa3'] };
  let q = [], busy = false;
  // 짧고 기분 좋은 순간: 수확 · 새 물고기 · 도감 달성 · 레벨 업
  function celeb(title, sub, color, icon) {
    q.push([title, sub, color, icon]); if (!busy) next();
  }
  function next() {
    const it = q.shift(); if (!it) { busy = false; return; }
    busy = true;
    const [title, sub, color, icon] = it, c = COL[color] || COL.gold;
    const el = document.createElement('div');
    el.className = 'celeb';
    el.style.setProperty('--cb', c[0]); el.style.setProperty('--cc', c[1]);
    el.innerHTML = (icon ? '<span class="ci">' + icon + '</span>' : '') + '<span class="ct"><b></b><small></small></span>';
    el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub || '';
    document.body.appendChild(el);
    const r = el.getBoundingClientRect();
    if (root.EB_THROWS) root.EB_THROWS.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 18, s: 5, h: 3, c: [c[1], '#ffd23f', '#ff8ab0', '#5aa0e8'], v: 110, g: 140, t: 1100, rot: 400 });
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); next(); }, 280); }, q.length ? 1500 : 2400);
  }
  root.EB_CELEB = celeb;
})(typeof window !== 'undefined' ? window : globalThis);
