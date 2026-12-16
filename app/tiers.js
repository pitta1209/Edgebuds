// 등급·확률 안내: 헤더의 ? 버튼, 아이템 옆 등급 배지를 누르면 열려요
(function (root) {
  const S = () => root.EB_SPRITES;
  const MEAN = ['누구나 첫날', '하루 열심히', '며칠 모아야', '일주일 목표', '한 달 목표 · 자랑거리', '최종 목표'];
  const PRICE = ['20~60', '100~200', '300~800', '1,000~2,000', '3,000~6,000', '8,000~15,000'];
  const CROPS = ['무 · 상추 · 당근', '순무 · 벼 · 블루베리 · 감자', '가지 · 토마토 · 고추 · 호박 · 옥수수', '체리 · 딸기 · 파인애플 · 포도', '황금사과 · 복숭아 · 용과 · 별빛 수박', '달빛 버섯 · 세계수 열매'];
  const FISHM = ['×0.8~2.2 (크기)', '', '', '', '', ''];
  const pct = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? v.toFixed(1) : v > 0 ? v.toFixed(2) : '0') + '%';
  // 실제 낚시 코드(extras2 caughtFish)와 같은 계산: 잡혔을 때 어떤 물고기인지
  const MISS = 0.25;
  const W8f = () => root.EB_FISHW8 || [0, 50, 26, 15, 7, 2, 0.6];
  function speciesOdds(spring) {
    const W8 = W8f(), F = S().FISH, out = F.map(() => 0);
    const w = (f) => (/신화/.test(f[0]) ? (spring ? W8[f[3]] * 4 : 0) : W8[f[3]]);
    const tot = F.reduce((a, f) => a + w(f), 0);
    F.forEach((f, i) => { out[i] = w(f) / tot * 100; });
    return out;
  }
  function fishOdds(spring) {
    const sp = speciesOdds(spring), out = [0, 0, 0, 0, 0, 0];
    S().FISH.forEach((f, i) => { out[Math.max(0, Math.min(5, f[3] - 1))] += sp[i]; });
    return out;
  }
  function fishNames(t) { return S().FISH.filter((f) => Math.max(0, Math.min(5, f[3] - 1)) === t).slice(0, 3).map((f) => f[0].replace(/ \(.*\)/, '')).join(' · '); }
  const B = (t) => S().TIERS_INFO.badge(t, true);
  function fishPane() {
    const F = S().FISH, P = root.EB_FISHPRICE || (() => 0);
    const ids = F.map((f, i) => i).sort((a, b) => F[b][3] - F[a][3] || P(b) - P(a));
    const od = speciesOdds(false), os = speciesOdds(true);
    let dex = []; try { dex = JSON.parse(localStorage.getItem('eb_dex') || '[]') || []; } catch (e) { dex = []; }
    return '<div class="tgpane" data-p="fish" hidden><p class="sub">%는 물고기가 잡혔을 때 그 종일 확률이에요. 4번 중 1번(25%)은 놓쳐요. 요정의 샘 근처에서는 신화 물고기가 나와요.</p><div class="tgscroll"><table><thead><tr><th>물고기</th><th>등급</th><th>확률</th><th>요정의 샘</th><th>오늘 값</th><th>크기에 따라</th><th>보유</th></tr></thead><tbody>' +
      ids.map((i) => { const p = P(i), own = dex.includes(i); return '<tr class="' + (own ? 'own' : 'no') + '"><td>' + S().fishSprite(i, 1.5, !own) + ' ' + F[i][0].replace(/ \(.*\)/, '') + '</td><td>' + B(Math.max(0, Math.min(5, F[i][3] - 1))) + '</td><td class="num">' + (od[i] ? pct(od[i]) : '–') + '</td><td class="num">' + pct(os[i]) + '</td><td class="num">' + p.toLocaleString() + '♥</td><td class="num">' + Math.round(p * 0.8).toLocaleString() + ' ~ ' + Math.round(p * 2.2).toLocaleString() + '♥</td><td class="own">' + (own ? '✓' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="sub">시세는 날마다 ±10% 움직여요. 오늘의 물고기는 2배!</p></div>';
  }
  function cropPane() {
    const C = root.EB_CROPTABLE ? root.EB_CROPTABLE() : [];
    const fmt = (h) => (h < 1 ? Math.round(h * 60) + '분' : (h % 1 ? h.toFixed(1) : h) + '시간');
    return '<div class="tgpane" data-p="crop" hidden><div class="tgscroll"><table><thead><tr><th>작물</th><th>등급</th><th>자라는 시간</th><th>씨앗</th><th>보통 값</th><th>시간당 이익</th><th>품질 따라</th></tr></thead><tbody>' +
      C.map((c) => '<tr><td>' + c.name + (c.limit ? ' <span class="sub">(하루 ' + c.limit + '개)</span>' : '') + '</td><td>' + B(c.tier) + '</td><td class="num">' + fmt(c.h) + '</td><td class="num">' + c.seed + '♥</td><td class="num">' + c.price + '♥</td><td class="num">+' + (Math.round((c.price - c.seed) / c.h * 10) / 10) + '</td><td class="num">' + c.price + ' ~ ' + Math.round(c.price * 1.7) + '♥</td></tr>').join('') +
      '</tbody></table></div><p class="sub">짧은 작물일수록 시간당 이익이 커요. 자주 들르면 짧은 작물, 자기 전엔 긴 작물! 같은 칸에 다른 작물을 심으면 돌려짓기 보너스로 좋은 등급이 더 잘 나와요.</p></div>';
  }
  function open(tab) {
    close();
    const T = S().TIERS, FO = fishOdds(false), FS = fishOdds(true), B = root.EB_BOXES || {};
    const bx = Object.values(B);
    let rows = '';
    for (let t = 5; t >= 0; t--) {
      rows += '<li class="tgrow t' + t + '"><div class="tgh">' + S().TIERS_INFO.badge(t) + '<b>' + MEAN[t] + '</b><span class="pr">' + PRICE[t] + '♥</span></div>' +
        '<div class="tgodds"><span>🎣 낚시 <b>' + pct(FO[t]) + '</b></span><span>🧚 샘 <b>' + pct(FS[t]) + '</b></span>' + bx.map((b) => '<span>📦 ' + b.label.replace(' 상자', '') + ' <b>' + (b.odds[t] ? b.odds[t] + '%' : '–') + '</b></span>').join('') + '</div>' +
        '<div class="ex">🐟 ' + (fishNames(t) || '–') + '<br>🌱 ' + CROPS[t] + '</div></li>';
    }
    const el = document.createElement('div'); el.className = 'tierguide';
    el.innerHTML = '<div class="tgcard" role="dialog" aria-label="등급과 확률 안내"><header><b>등급과 확률</b><button type="button" class="icon-btn tgx" aria-label="닫기">✕</button></header>' +
      '<p class="sub">모든 아이템·물고기·작물은 같은 6단계 등급을 써요. 낚시 %는 잡혔을 때 기준이고, 4번 중 1번(25%)은 놓쳐요.</p>' +
      '<div class="tgtabs" role="tablist"><button type="button" data-tg="tier" aria-selected="true">등급·확률</button><button type="button" data-tg="fish" aria-selected="false">물고기 시세</button><button type="button" data-tg="crop" aria-selected="false">작물 시세</button></div>' +
      '<div class="tgpane" data-p="tier"><ul class="tglist">' + rows + '</ul><p class="sub">상자 값: ' + bx.map((b) => b.label + ' ' + b.price.toLocaleString() + '♥').join(' · ') + '</p>' +
      '</div>' + fishPane() + cropPane() + '<ul class="tgnotes"><li><b>물고기 크기</b>: 같은 물고기도 클수록 비싸요 (작으면 0.8배 ~ 아주 크면 2.2배).</li>' +
      '<li><b>작물 품질</b>: ⭐ 보통 · ⭐⭐ 좋음(1.3배) · ⭐⭐⭐ 최상(1.7배). 확률 ⭐⭐⭐ 10% · ⭐⭐ 30%, 물 준 텃밭이면 ⭐⭐⭐ 20% · ⭐⭐ 40%.</li>' +
      '<li><b>신화 물고기</b> 중 무지개 잉어·요정 물고기는 요정의 샘 가구 근처에서만 잡혀요 (확률 4배).</li>' +
      '<li>' + S().TIERS_INFO.lim('한정') + ' 출석 · 월 한정 · 이벤트로만 얻는 아이템이에요. 상자에서만 나오는 아이템은 상점에 없어요.</li>' +
      '<li>상자에서 이미 가진 게 나오면 하트로 돌려줘요: 일반 10 · 고급 50 · 희귀 150 · 영웅 500 · 전설 1,500 · 신화 4,000.</li></ul></div>';
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('.tgx')) { close(); return; }
      const tb = e.target.closest('[data-tg]'); if (!tb) return;
      el.querySelectorAll('[data-tg]').forEach((b) => b.setAttribute('aria-selected', String(b === tb)));
      el.querySelectorAll('.tgpane').forEach((p) => { p.hidden = p.dataset.p !== tb.dataset.tg; });
      el.querySelector('.tgnotes').hidden = tb.dataset.tg !== 'tier';
    });
    (document.getElementById('panel') || document.body).appendChild(el);
    if (tab) { const b = el.querySelector('[data-tg="' + tab + '"]'); if (b) b.click(); }
  }
  function close() { const o = document.querySelector('.tierguide'); if (o) o.remove(); }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#tierHelp') || (e.target.closest('.tb:not(.lim)') && !e.target.closest('.tierguide'))) { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  root.EB_TIERGUIDE = { open, close };
})(window);
