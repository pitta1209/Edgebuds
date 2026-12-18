// 1.25 어항 성장 (시험 모드 전용: localStorage eb_aq2test = true 일 때만 켜져요)
// 60레벨 = 20단계 × 일반/은테/금테. 이번에는 10단계까지만 열어요.
(function (root) {
  const OPEN_STAGE = 20;      // 1.26: 1~20단계 정식 공개
  const MIG_CAP = 30;         // 옛 어항에서 옮길 때는 지금처럼 10단계(30레벨)까지만
  // 3막 시험용: localStorage eb_aq3test=1 일 때만 11·14단계가 열려요 (유저에게는 계속 '곧 공개')
  function open3() { try { return localStorage.getItem('eb_aq3test') === '1'; } catch (e) { return false; } }
  function open4() { try { return localStorage.getItem('eb_aq4test') === '1'; } catch (e) { return false; } }
  function maxStage() { return OPEN_STAGE; }   // 시험 플래그(eb_aq3test·eb_aq4test)는 더 이상 쓰지 않아요
  const GRADE = ['일반', '은테', '금테'];
  const OLD_SPENT = [0, 300, 1000, 2500, 5500], OLD_CAP = [3, 5, 7, 9, 12];
  const r50 = (x) => Math.round(x / 50) * 50;
  const stageOf = (L) => Math.ceil(L / 3), gradeOf = (L) => (L - 1) % 3;
  // 옛 가격 (1.25): 옛 어항 유저를 옮길 때만 써요 (이미 쓴 하트 기준이 바뀌지 않게)
  const costOld = (L) => (L <= 1 ? 0 : r50(200 * Math.pow(1.22, stageOf(L) - 1) * [1, 0.5, 0.8][gradeOf(L)]));
  const cumOld = (L) => { let s = 0; for (let i = 2; i <= L; i++) s += costOld(i); return s; };
  // 1.26 새 가격: 한 번 올릴 때 평균 — 10단계 약 3,330 (세 번 합쳐 약 1만) · 15단계 약 5,000 · 18단계 약 10,000
  //   1→10단계 ×1.408씩, 10→15단계 ×1.0845씩, 15단계 이후 ×1.26씩. 등급 비율은 그대로 (일반 1 : 은테 0.5 : 금테 0.8)
  const AVG = (s) => (s <= 10 ? 153 * Math.pow(1.408, s - 1) : s <= 15 ? 3333 * Math.pow(1.0845, s - 10) : 5000 * Math.pow(1.26, s - 15));
  const r100 = (x) => (x >= 1000 ? Math.round(x / 100) * 100 : r50(x));
  const cost = (L) => (L <= 1 ? 0 : r100(AVG(stageOf(L)) / 0.7667 * [1, 0.5, 0.8][gradeOf(L)]));
  const cum = (L) => { let s = 0; for (let i = 2; i <= L; i++) s += cost(i); return s; };
  const baseSlots = (s) => s + 2;
  const on = () => { if (root.EB_AQ2_ON === false) return false; try { const t = localStorage.getItem('eb_aq2test'); if (t !== null) return JSON.parse(t) === true; } catch (e) { /* 무시 */ } return root.EB_AQ2_ON === true; };
  // 옛 어항으로 되돌릴 때: 새 어항에서 늘린 칸만큼 옛 레벨을 올려서 물고기 자리가 줄지 않게 (물고기·하트는 그대로)
  function revert(st) {
    if (!st || !st.v2 || st.v2.reverted) return false;
    const have = Math.max(baseSlots(stageOf(st.v2.L)), st.v2.guar || 0, (st.tank || []).length); let lv = st.lv | 0;
    while (lv < 4 && OLD_CAP[lv] < have) lv++;
    st.lv = Math.max(st.lv | 0, lv); st.v2.reverted = Date.now(); return true;
  }
  const sysReduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const opt = () => { try { return Object.assign({ reduce: sysReduce(), mute: false }, JSON.parse(localStorage.getItem('eb_aq2opt') || '{}')); } catch (e) { return { reduce: sysReduce(), mute: false }; } };
  const setOpt = (o) => localStorage.setItem('eb_aq2opt', JSON.stringify(o));

  // 기존 유저 옮기기: 쓴 하트로 살 수 있는 레벨까지만. 칸은 그대로 보장, 남는 하트는 "이전 어항 할인"
  let dirty = false;
  function ensure(st) {
    if (st.v2 && st.v2.L) {   // 이미 옮긴 유저: 옛 어항으로 되돌린 사이 옛 레벨을 샀다면 그 칸도 보장, 다시 켜지면 되돌림 표시 지움
      const capOld = OLD_CAP[Math.max(0, Math.min(4, st.lv | 0))]; if ((st.v2.guar || 0) < capOld) { st.v2.guar = capOld; dirty = true; }
      if (st.v2.reverted && on()) { delete st.v2.reverted; dirty = true; }
      return st.v2;
    }
    const raw = JSON.stringify(st);
    try { if (!localStorage.getItem('eb_aqua_bak125')) localStorage.setItem('eb_aqua_bak125', JSON.stringify({ at: Date.now(), aqua: raw })); } catch (e) { /* 백업 저장 실패해도 옮기기는 계속 (원본은 아래에서 다시 검사) */ }
    try {
      migrate(st);
      const n0 = JSON.parse(raw).tank.length, ok = st.tank.length === n0 && slotsRaw(st) >= OLD_CAP[Math.max(0, Math.min(4, st.lv | 0))] && slotsRaw(st) >= n0 && st.v2.L >= 1 && st.v2.disc >= 0;
      if (!ok || (root.EB_AQ2_FAIL && root.EB_AQ2_FAIL())) throw new Error('옮기기 검사 실패');
    } catch (e) {
      const back = JSON.parse(raw); Object.keys(st).forEach((k) => delete st[k]); Object.assign(st, back); delete st.v2;   // 원래대로
      st.v2fail = String(e.message || e); return null;
    }
    return st.v2;
  }
  function migrate(st) {
    const lv = Math.max(0, Math.min(4, st.lv | 0)), spent = OLD_SPENT[lv];
    let L = 1; while (L < MIG_CAP && cumOld(L + 1) <= spent) L++;   // 옮기기는 항상 10단계까지, 옛 가격 기준
    st.v2 = { L, guar: Math.max(OLD_CAP[lv], (st.tank || []).length), disc: spent - cumOld(L), decoBonus: 0, from: lv };
  }
  const slotsRaw = (st) => Math.max(baseSlots(stageOf(st.v2.L)), st.v2.guar);
  const slots = (st) => { const v = ensure(st); return v ? slotsRaw(st) : OLD_CAP[Math.max(0, Math.min(4, st.lv | 0))]; };
  const on2 = (st) => on() && !!ensure(st);
  // 단계 → 그림 (아직 안 그린 단계는 가장 가까운 아래 단계 그림)
  function tankKey(stage) { const O = root.EB_AQT.ORDER; for (let s = stage; s >= 1; s--) if (O[s - 1]) return O[s - 1]; return 'cup'; }
  function next(st, api) {
    const v = ensure(st), L = v.L + 1, s = stageOf(L), g = gradeOf(L);
    if (s > maxStage() || !root.EB_AQT.ORDER[s - 1]) return { L, locked: true };
    const price = cost(L), disc = Math.min(v.disc || 0, price), pay = price - disc;
    const dexN = (api.load('eb_dex', []) || []).length, full = (st.tank || []).length >= slots(st);
    const need = [], gain = [];
    need.push(pay.toLocaleString() + '♥' + (disc ? ' (이전 어항 할인 -' + disc.toLocaleString() + '♥)' : ''));
    if (g === 2) need.push('칸 가득 채우기 ' + (st.tank || []).length + '/' + slots(st));
    if (g === 0) need.push('도감 ' + s * 4 + '종 (' + dexN + ')');
    const okN = g === 2 ? full : g === 0 ? dexN >= s * 4 : true;
    const T = root.EB_AQT.TANKS[tankKey(s)];
    if (g === 1) gain.push('은 장식', '맑은 물과 빛줄기');
    if (g === 2) gain.push('금 조각 · 명패', '꾸미기 칸 +1');
    if (g === 0) { const more = baseSlots(s) > slots(st); gain.push('새 모양: ' + T.n, more ? '물고기 자리 +1' : '꾸미기 칸 +1 (지금 칸 보장 중)', '새: ' + T.inter); }
    let why = null, go = null; const h = api.hearts();
    if (g === 0 && dexN < s * 4) { why = '도감 ' + (s * 4 - dexN) + '종 더 필요해요'; go = 'dex'; }
    else if (g === 2 && !full) { why = '물고기 ' + (slots(st) - (st.tank || []).length) + '마리 더 넣어야 해요'; go = 'bag'; }
    else if (h < pay) { why = '하트 ' + (pay - h).toLocaleString() + '개 더 필요해요'; go = 'hearts'; }
    return { why, go, L, s, g, price, disc, pay, need, gain, ok: okN && h >= pay, okN, name: s + '단계 ' + T.n + ' · ' + GRADE[g], key: tankKey(s), more: g === 0 && baseSlots(s) > slots(st) };
  }
  // 물고기 종 → 크기 등급. 어항이 못 담는 큰 종은 아기 모습으로 (따로 그린 둥근 몸·큰 눈)
  // 1.26: 지나온 단계의 어항 모양을 골라서 보여줄 수 있어요 (단계 · 칸 · 수입은 그대로, 모양만)
  function dispL(v) { const k = v && +v.look; return k >= 1 && Number.isInteger(k) && k <= v.L ? k : v.L; }
  function fishList(st) { return fishListFrom(stageOf(dispL(ensure(st))), st.tank || []); }
  function fishListFrom(stage, tank) {
    const S = root.EB_SPRITES, A = root.EB_AQT, allow = A.maxClass(stage);
    return (tank || []).map((f) => {
      const F = S.FISH[f.i] || ['?', '#f2a93b', 'n', 1]; const r = F[3] || 1;
      let cls = /고래|상어|메갈로돈|만타|가오리/.test(F[0]) && F[0] !== '철갑상어' ? 'giant' : r >= 5 ? 'large' : r >= 3 ? 'medium' : 'small';
      const baby = A.CLASS_RANK[cls] > A.CLASS_RANK[allow];
      const kind = baby ? 'baby' : cls;
      const look = kind === 'large' && F[0] === '철갑상어' && A.LOOKS.sturgeon ? A.LOOKS.sturgeon : kind === 'giant' && /고래/.test(F[0]) && A.LOOKS.whale && !f.v ? A.LOOKS.whale : kind === 'giant' && /가오리|만타/.test(F[0]) && A.LOOKS.manta && !f.v ? A.LOOKS.manta : A.lookOf(F[1], F[4], kind, f.v || 0);
      return { kind, look, tag: baby ? '🌱 더 큰 어항에서 자라요' : '' };
    });
  }

  let cur = null;   // { scene, cv, raf, visT, tr, frames }
  function stopLoop() { if (!cur) return; cancelAnimationFrame(cur.raf); clearTimeout(cur.visT); cur.raf = 0; }
  function visible(cv) { return cv.isConnected && cv.offsetParent !== null && cv.getClientRects().length > 0 && !document.hidden && cur && (cur.inView !== false || !!bigCur); }
  function loop() {
    if (!cur) return;
    if (!visible(cur.cv)) { cur.raf = 0; cur.paused = true; cur.visT = setTimeout(() => { if (cur && visible(cur.cv)) { cur.paused = false; cur.last = performance.now(); cur.raf = requestAnimationFrame(tick); } else loop(); }, 600); return; }
    cur.raf = requestAnimationFrame(tick);
  }
  function tick(n) {
    if (!cur) return;
    if (cur.lastDraw && n - cur.lastDraw < frameGap()) { cur.raf = requestAnimationFrame(tick); return; }   // 픽셀 어항은 초당 30번이면 충분해요
    cur.lastDraw = n; const dt = Math.min(0.1, (n - (cur.last || n)) / 1000); cur.last = n;
    const o = cur.tr || cur.scene; o.step(dt); o.draw(); cur.frames++;
    const x = cur.cv.getContext('2d'); x.clearRect(0, 0, cur.cv.width, cur.cv.height);
    if (cur.tr) { x.drawImage(cur.tr.el, 0, 0); if (cur.tr.done) finishUp(); } else { x.drawImage(cur.scene.el, cur.ox || 0, cur.oy || 0); }
    loop();
  }
  const BIGW = 104;   // 이보다 넓은 어항(11단계~)은 패널에 ×1 미니어처, 누르면 ×3 크게 보기
  function bigView(sc, label, ex) {
    closeBig();
    const ov = document.createElement('div'); ov.className = 'aq2big'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = '<div class="aq2bigin"><div class="aq2bight"><b>' + label + '</b><button type="button" class="aq2x" aria-label="닫기">✕</button></div><canvas></canvas><div class="sub">' + (ex && ex.onSkip ? '<button type="button" class="btn sm aq2bskip">건너뛰기</button>' : 'Esc 또는 바깥을 누르면 닫혀요') + '</div></div>';
    document.body.appendChild(ov);
    const bdef = sc.def || (sc.b && sc.b.def) || {}; if (bdef.bigBg) { const inn = ov.querySelector('.aq2bigin'); inn.classList.add('bg-' + bdef.bigBg); inn.style.backgroundImage = bigBgImage(bdef.bigBg); }
    const cv = ov.querySelector('canvas'), S = Math.max(1, Math.min(3, Math.floor(Math.min((innerWidth - 48) / sc.W, (innerHeight - 110) / sc.H))));
    cv.width = sc.W; cv.height = sc.H; cv.style.width = sc.W * S + 'px'; cv.style.height = sc.H * S + 'px';
    const close = () => { if (ex && ex.onSkip) ex.onSkip(); closeBig(); };
    // 크게 보기 안의 Esc·클릭이 패널까지 닫지 않게 (창 단계에서 먼저 받아서 멈춤)
    const key = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); } };
    const swallow = (e) => { if (!ov.contains(e.target)) return; e.stopImmediatePropagation(); if (e.type === 'click' && (e.target === ov || e.target.closest('.aq2x') || e.target.closest('.aq2bskip'))) close(); };
    const evs = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup'];
    evs.forEach((n) => window.addEventListener(n, swallow, true));
    window.addEventListener('keydown', key, true);
    let bgv = null; if (bdef.bigBg === 'space') { const inn = ov.querySelector('.aq2bigin'); inn.style.position = 'relative'; bgv = document.createElement('canvas'); bgv.className = 'aq2bgc'; inn.prepend(bgv); }
    const scn = sc.def ? sc : (sc.b || null); if (scn) scn._big = true;
    bigCur = { ov, cv, key, S, raf: 0, swallow, evs, bgv, scn };
    const me = bigCur, sky = bgv ? spaceSky(bgv) : null; let lastSky = 0;
    const draw = (n) => { if (bigCur !== me) return; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(sc.el, 0, 0); if (sky && (!n || n - lastSky > (saver() ? 1000 : 125))) { lastSky = n || 0; sky((n || 0) / 1000, (sc.reduce || (sc.b && sc.b.reduce))); } me.raf = requestAnimationFrame(draw); };
    draw(); return bigCur;
  }
  let bigCur = null;
  const bgCache = {};
  // 별바다 크게 보기 하늘: 성운 3겹이 아주 천천히 흐르고, 별 3단계가 가끔 반짝, 10~15초마다 별똥별이 고리 뒤로, 멀리 행성 2개 (초당 15번만 그려요)
  function spaceSky(cvs) {
    const box = cvs.parentElement, W = Math.max(320, box.clientWidth), H = Math.max(220, box.clientHeight); cvs.width = Math.round(W / 2); cvs.height = Math.round(H / 2); cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0;border-radius:inherit;image-rendering:pixelated;pointer-events:none';
    box.querySelectorAll(':scope > *:not(.aq2bgc)').forEach((e) => { e.style.position = 'relative'; e.style.zIndex = 1; });
    const w = cvs.width, h = cvs.height, c = cvs.getContext('2d');
    const neb = [['rgba(90,55,150,.22)', 0.30, 0.35, 0.45], ['rgba(35,110,130,.18)', 0.75, 0.70, 0.40], ['rgba(150,70,125,.13)', 0.62, 0.22, 0.30]].map(([col, fx, fy, r]) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const g = e.getContext('2d'); for (let k = 0; k < 7; k++) { const x = w * (fx + Math.sin(k * 2.1) * 0.12), y = h * (fy + Math.cos(k * 1.7) * 0.1), rr = w * r * (0.5 + (k % 3) * 0.25); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } return e; });
    const stars = Array.from({ length: 170 }, (_, k) => ({ x: (k * 173.3) % w, y: (k * 97.7) % h, s: k % 11 === 0 ? 3 : k % 4 === 0 ? 2 : 1, ph: k * 1.37 }));
    let shoot = null, nextShoot = 3 + Math.random() * 4;
    return (t, reduce) => {
      c.fillStyle = '#05061a'; c.fillRect(0, 0, w, h);
      neb.forEach((e, i) => { const dx = reduce ? 0 : Math.sin(t * 0.02 + i) * w * 0.04, dy = reduce ? 0 : Math.cos(t * 0.015 + i * 2) * h * 0.03; c.drawImage(e, dx, dy); });
      // 멀리 행성 2개
      [[w * 0.58, h * 0.86, 9, '#d98a5a', '#7a3e2a', true], [w * 0.66, h * 0.12, 5, '#8ab8e8', '#3a5a8a', false]].forEach(([x, y, r, a, b2, ring]) => { const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b2); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); if (ring) { c.strokeStyle = 'rgba(240,200,150,.55)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r * 1.9, r * 0.45, -0.3, 0, Math.PI * 2); c.stroke(); } });
      stars.forEach((st) => { const tw = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * (0.6 + st.s * 0.4) + st.ph); const sp = !reduce && st.s === 3 && Math.sin(t * 0.9 + st.ph) > 0.97; c.fillStyle = 'rgba(255,255,255,' + (st.s === 1 ? 0.35 : st.s === 2 ? 0.6 : 0.9) * tw + ')'; c.fillRect(st.x, st.y, st.s === 3 ? 2 : 1, st.s === 3 ? 2 : 1); if (sp) { c.fillRect(st.x - 2, st.y, 6, 1); c.fillRect(st.x, st.y - 2, 1, 6); } });
      if (!reduce) { if (!shoot && t > nextShoot) { shoot = { t0: t, x: w * (0.2 + Math.random() * 0.5), y: h * (0.08 + Math.random() * 0.25) }; nextShoot = t + 10 + Math.random() * 5; }
        if (shoot) { const p = (t - shoot.t0) / 1.1; if (p > 1) shoot = null; else { const x = shoot.x + p * w * 0.35, y = shoot.y + p * h * 0.22; const g = c.createLinearGradient(x, y, x - 24, y - 15); g.addColorStop(0, 'rgba(255,255,255,' + (1 - p) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 24, y - 15); c.stroke(); } } }
    };
  }
  function bigBgImage(kind) {   // 크게 보기 배경 (한 번만 그려서 재사용, 움직이지 않아 CPU 거의 안 씀)
    if (bgCache[kind]) return bgCache[kind];
    const e = document.createElement('canvas'); e.width = 480; e.height = 340; const c = e.getContext('2d');
    if (kind === 'surface') { const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#9fdcf4'); g.addColorStop(0.18, '#4fa8d8'); g.addColorStop(1, '#1d5f96'); c.fillStyle = g; c.fillRect(0, 0, 480, 340); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const x = 30 + k * 80; const gg = c.createLinearGradient(x, 0, x + 60, 340); gg.addColorStop(0, 'rgba(255,250,210,.18)'); gg.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = gg; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x + 90, 340); c.lineTo(x + 40, 340); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; for (let x = 0; x < 480; x++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, 6 + Math.round(Math.sin(x * 0.08) * 2), 1, 1); } }
    else if (kind === 'sunset') { const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#5a4a8a'); g.addColorStop(0.45, '#e8857a'); g.addColorStop(0.7, '#f6c08a'); g.addColorStop(1, '#fbe3c8'); c.fillStyle = g; c.fillRect(0, 0, 480, 340); for (let k = 0; k < 26; k++) { const x = (k * 89) % 520 - 20, y = 250 + (k % 4) * 22; const gg = c.createRadialGradient(x, y, 4, x, y, 48); gg.addColorStop(0, 'rgba(255,245,240,.9)'); gg.addColorStop(1, 'rgba(255,225,215,0)'); c.fillStyle = gg; c.fillRect(x - 48, y - 48, 96, 96); } const sg = c.createRadialGradient(390, 190, 4, 390, 190, 40); sg.addColorStop(0, 'rgba(255,240,190,1)'); sg.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = sg; c.fillRect(340, 140, 100, 100); }
    else if (kind === 'night') { const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#070a24'); g.addColorStop(0.7, '#1a2350'); g.addColorStop(1, '#3a4478'); c.fillStyle = g; c.fillRect(0, 0, 480, 340); for (let k = 0; k < 200; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + (k % 4) * 0.2) + ')'; c.fillRect((k * 173) % 480, (k * 97) % 230, k % 13 ? 1 : 2, k % 13 ? 1 : 2); } for (let k = 0; k < 18; k++) { const x = (k * 71) % 520 - 20, y = 300 + (k % 3) * 16; const gg = c.createRadialGradient(x, y, 4, x, y, 44); gg.addColorStop(0, 'rgba(190,198,235,.7)'); gg.addColorStop(1, 'rgba(150,160,215,0)'); c.fillStyle = gg; c.fillRect(x - 44, y - 44, 88, 88); } }
    else if (kind === 'deep') { const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#0d2a44'); g.addColorStop(0.5, '#081a2c'); g.addColorStop(1, '#02070e'); c.fillStyle = g; c.fillRect(0, 0, 480, 340); for (let k = 0; k < 140; k++) { c.fillStyle = 'rgba(170,210,240,' + (0.1 + (k % 5) * 0.05) + ')'; c.fillRect((k * 131) % 480, (k * 71) % 340, 1, k % 7 ? 1 : 2); } }
    else { c.fillStyle = '#05071c'; c.fillRect(0, 0, 480, 340); [[110, 90, 160, 'rgba(90,60,170,.28)'], [380, 250, 190, 'rgba(40,90,180,.25)'], [300, 60, 120, 'rgba(170,60,140,.16)']].forEach(([x, y, r, col]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 480, 340); }); for (let k = 0; k < 260; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + (k % 4) * 0.2) + ')'; c.fillRect((k * 173) % 480, (k * 97) % 340, 1, 1); } }
    bgCache[kind] = 'url(' + e.toDataURL() + ')'; return bgCache[kind];
  }
  function closeBig() { if (!bigCur) return; window.removeEventListener('keydown', bigCur.key, true); bigCur.evs.forEach((n) => window.removeEventListener(n, bigCur.swallow, true)); cancelAnimationFrame(bigCur.raf); if (bigCur.scn) bigCur.scn._big = false; bigCur.ov.remove(); bigCur = null; }
  function miniHook(cv, getSc, label) {
    const wrapV = cv.parentElement; if (!wrapV || wrapV.querySelector('.aq2zoom')) return;
    const z = document.createElement('button'); z.type = 'button'; z.className = 'aq2zoom'; z.textContent = '⤢ 크게 보기'; wrapV.appendChild(z);
    const go = () => bigView(getSc(), label()); z.addEventListener('click', go); cv.style.cursor = 'zoom-in'; cv.addEventListener('click', go);
  }
  function sizeCanvas(W, H) { const cv = cur.cv, box = cv.parentElement, avail = Math.max(60, (box ? box.clientWidth : 320) - 8), S = W > BIGW ? 1 : Math.max(1, Math.min(3, Math.floor(avail / W))); cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; }
  // 절전 모드: 어항은 초당 10번, 크게 보기 하늘은 초당 1번만 그려요
  const saver = () => !!(root.EB_SAVER && root.EB_SAVER.active());
  const frameGap = () => (saver() ? 100 : 31);
  let ctx = null;   // { st, api, save, rerender }
  function sfx(n) { if (!opt().mute && ctx && ctx.api.sfx) ctx.api.sfx(n); }
  function mount(box, c) {
    ctx = c; const { st, api } = c; if (!ensure(st)) return;
    if (dirty) { dirty = false; c.save(); }
    const old = box.querySelector('.tank'); if (!old) return;
    const v = st.v2, s = stageOf(v.L), g = gradeOf(v.L), DL = dispL(v), ds = stageOf(DL), dg = gradeOf(DL), key = tankKey(ds), o = opt(), picked = DL !== v.L;
    const wrap = document.createElement('div'); wrap.className = 'aq2';
    wrap.innerHTML = '<div class="aq2v"><canvas class="aq2c"></canvas></div>' +
      '<div class="aq2name"><b>' + s + '단계 ' + root.EB_AQT.TANKS[tankKey(s)].n + '</b> <span class="aq2g g' + g + '">' + GRADE[g] + '</span>' + (picked ? '<span class="sub aq2look"> · 모양: ' + ds + '단계 ' + root.EB_AQT.TANKS[key].n + ' ' + GRADE[dg] + '</span>' : '') + '<span class="sub"> · 자리 ' + (st.tank || []).length + '/' + slots(st) + (v.guar > baseSlots(s) ? ' (보장 ' + v.guar + '칸)' : '') + (v.decoBonus ? ' · 꾸미기 칸 +' + v.decoBonus : '') + '</span></div>';
    old.replaceWith(wrap);
    const hd = box.querySelector('.aqcard .ch b'); if (hd) hd.textContent = '내 어항';
    stopLoop();
    const scene = new root.EB_AQT.Scene(key, dg, fishList(st), { reduce: o.reduce, sfx, noOverlap: true, deco: c.decoArt ? c.decoArt(st.deco) : [], bgPal: c.bgPal ? c.bgPal(st.bg) : null });
    if (cur && cur.io) cur.io.disconnect();
    const me2 = cur = { scene, cv: wrap.querySelector('canvas'), raf: 0, frames: 0, inView: true };
    sizeCanvas(scene.W, scene.H);
    me2.cv.style.background = scene.def.miniBg || ''; me2.cv.style.borderRadius = scene.def.miniBg ? '6px' : '';
    if (scene.W > BIGW) miniHook(me2.cv, () => cur.scene, () => ds + '단계 ' + root.EB_AQT.TANKS[key].n + ' · ' + GRADE[dg]);
    try { me2.io = new IntersectionObserver((es) => { me2.inView = es[es.length - 1].isIntersecting; }); me2.io.observe(me2.cv); } catch (e) { /* 무시 */ }
    loop();
    // 다음 레벨 카드 (모습 · 필요한 것 · 얻는 것) — 다음 막 어항은 실루엣만
    const nx = next(st, api), up = box.querySelector('[data-up]');
    const card = document.createElement('div'); card.className = 'aq2next';
    if (nx.locked) card.innerHTML = stageOf(nx.L) > 20 ? '<b>🏆 마지막 어항이에요</b><span class="sub">20단계 금테 · 모든 어항을 다 키웠어요</span>' : '<b>' + stageOf(nx.L) + '단계부터 곧 공개</b><span class="sub">20단계까지 이어져요</span>';
    else {
      card.innerHTML = '<canvas class="aq2thumb"></canvas><div class="aq2ni"><b>다음: ' + nx.name + '</b><span class="sub">필요: ' + nx.need.join(' · ') + '</span><span class="sub">얻는 것: ' + nx.gain.join(' · ') + '</span></div>' +
        (nx.ok ? '<button type="button" class="btn primary" data-aq2up>' + (nx.g === 0 ? '새 어항으로' : nx.g === 1 ? '은테 입히기' : '금테 입히기') + ' · ' + nx.pay.toLocaleString() + '♥</button>'
        : '<button type="button" class="btn aq2why" data-aq2go="' + nx.go + '"><b>' + nx.why + '</b><small>눌러서 채우러 가기 →</small></button>');
      const th = card.querySelector('canvas'); const prev = new root.EB_AQT.Scene(nx.key, nx.g, [], { reduce: true }); prev.draw(); th.width = prev.W; th.height = prev.H; th.getContext('2d').drawImage(prev.el, 0, 0);
      th.style.cssText = 'width:' + Math.round(prev.W * 64 / Math.max(prev.W, prev.H)) + 'px;image-rendering:pixelated';
    }
    const ops = document.createElement('div'); ops.className = 'aq2ops'; ops.hidden = true;
    ops.innerHTML = '<label><input type="checkbox" data-aq2r' + (o.reduce ? ' checked' : '') + '> 움직임 줄이기</label><label><input type="checkbox" data-aq2m' + (o.mute ? ' checked' : '') + '> 어항 소리 끄기</label>' + (v.L > 1 ? '<label class="aq2lookrow">어항 모양 <select data-aq2look><option value="">지금 어항 (기본)</option>' + Array.from({ length: v.L - 1 }, (_, k) => v.L - 1 - k).map((L) => '<option value="' + L + '"' + (L === DL && picked ? ' selected' : '') + '>' + stageOf(L) + '단계 ' + root.EB_AQT.TANKS[tankKey(stageOf(L))].n + ' · ' + GRADE[gradeOf(L)] + '</option>').join('') + '</select></label><span class="sub">모양만 바뀌어요. 단계·칸·수입은 그대로예요. 친구에게도 고른 모양으로 보여요.</span>' : '');
    const acts = box.querySelector('.aqcard .aqacts'); (acts || wrap).after(card);
    const gear = document.createElement('button'); gear.type = 'button'; gear.className = 'aq2gear'; gear.title = '어항 설정'; gear.textContent = '⚙';
    const hdr = box.querySelector('.aqcard .ch'); if (hdr) { hdr.appendChild(gear); hdr.after(ops); }
    gear.addEventListener('click', () => { ops.hidden = !ops.hidden; });
    if (up) up.remove();
    box.querySelectorAll('.aql li').forEach((li, k) => { const f = fishList(st)[k]; if (f && f.tag && !li.querySelector('.aq2baby')) { const e = document.createElement('em'); e.className = 'aq2baby'; e.textContent = f.tag; li.children[1] && li.children[1].appendChild(e); } });
    const goal = box.querySelector('.aqcard .stat3 > div:nth-child(3)');   // 옛 "다음 목표" 칸을 새 레벨로
    if (goal) goal.innerHTML = '<em>다음 목표</em><b class="sm">' + (nx.locked ? (stageOf(nx.L) > 20 ? '완성' : '곧 공개') : nx.s + '단계 ' + GRADE[nx.g]) + '</b><small>' + (nx.locked ? (stageOf(nx.L) > 20 ? '20단계 금테' : stageOf(nx.L) + '단계부터') : nx.pay.toLocaleString() + '♥' + (nx.disc ? ' (할인 ' + nx.disc + ')' : '')) + '</small>';
    if (v.from > 0 && !v.introSeen) {   // 업데이트 후 처음 어항을 연 기존 유저에게 한 번만
      const it = document.createElement('div'); it.className = 'aq2intro';
      it.innerHTML = '<b>🐠 어항이 새로 바뀌었어요</b><ul><li>물고기 ' + (st.tank || []).length + '마리와 칸 ' + slots(st) + '칸은 그대로예요</li><li>지금은 <b>' + s + '단계 ' + root.EB_AQT.TANKS[key].n + ' · ' + GRADE[g] + '</b>이에요</li>' + (v.disc ? '<li>이전 어항에 쓴 하트로 다음 업그레이드가 <b>' + v.disc.toLocaleString() + '♥ 싸져요</b> (이전 어항 할인)</li>' : '') + '<li>내 캐릭터를 오른쪽 클릭 → <b>🐟 어항 바로 가기</b>로 바로 올 수 있어요</li></ul><button type="button" class="btn primary sm">알겠어요</button>';
      wrap.before(it); const close = () => { it.remove(); v.introSeen = Date.now(); c.save(); };
      it.querySelector('button').addEventListener('click', close);
    }
    const b = card.querySelector('[data-aq2up]'); if (b) b.addEventListener('click', () => upgrade(nx));
    const gb = card.querySelector('[data-aq2go]'); if (gb) gb.addEventListener('click', () => goFill(gb.dataset.aq2go));
    ops.querySelector('[data-aq2r]').addEventListener('change', (e) => { const p = opt(); p.reduce = e.target.checked; setOpt(p); c.rerender(); });
    ops.querySelector('[data-aq2m]').addEventListener('change', (e) => { const p = opt(); p.mute = e.target.checked; setOpt(p); });
    const ls = ops.querySelector('[data-aq2look]'); if (ls) ls.addEventListener('change', (e) => { v.look = e.target.value ? +e.target.value : null; c.save(); c.rerender(); setTimeout(() => { const o2 = document.querySelector('.aq2ops'); if (o2) o2.hidden = false; }, 80); });
  }
  function heartWays(box) {
    const { st, api } = ctx, today = new Date().toDateString(), now = [], later = [];
    const box2 = box.querySelector('.aqcard');
    const feedB = box2 && box2.querySelector('[data-feed]'), feedOk = st.tank.length > 0 && Date.now() >= (st.fed || 0) + 2 * 3600000;
    const drops = Math.min(10, st.tank.reduce((a, f) => a + (f.v ? 2 : 1), 0));
    if (feedOk && feedB) now.push(['🍤 먹이 주기', '하트 방울 +' + drops, () => feedB.click()]);
    const dx = document.querySelector('[data-dex]:not([disabled])'); if (dx) now.push(['📖 도감 보상 받기', dx.closest('.dexgoal') ? dx.closest('.dexgoal').innerText.replace(/받기/, '').trim() : '', () => dx.click()]);
    const bag = api.fishBag ? api.fishBag() : {}; let val = 0; Object.keys(bag).forEach((i) => { val += (bag[i] || 0) * (api.fishPrice ? api.fishPrice(+i) : 0); });
    if (val > 0) later.push(['🐟 가방 물고기 팔기', '약 ' + Math.round(val).toLocaleString() + '♥', () => { const b = document.querySelector('[data-msub=bag]'); if (b) b.click(); }]);
    const inc = st.tank.length ? Math.round(api.fishIncomePrice ? st.tank.reduce((a, f) => a + Math.max(1, Math.round(api.fishIncomePrice(f.i) * [1, 2, 5][f.v || 0] * 0.5)), 0) : 0) : 0;
    if (inc) later.push(['🏠 어항 매일 수입', '하루 약 ' + inc.toLocaleString() + '♥ (저절로)', null]);
    later.push(['🎮 혼자 놀기', '하루 최대 40♥', () => api.openTab && api.openTab('play')]);
    later.push(['🌱 텃밭 수확', '작물마다 달라요', () => { const b = document.querySelector('[data-msub=farm]'); if (b) b.click(); }]);
    return { now, later };
  }
  function showHearts(box) {
    const old = document.querySelector('.aq2hearts'); if (old) { old.remove(); return; }
    const W = heartWays(box), el = document.createElement('div'); el.className = 'aq2hearts';
    const row = (it, k, cls) => '<button type="button" class="aq2hw ' + cls + '" data-hw="' + k + '"' + (it[2] ? '' : ' disabled') + '><b>' + it[0] + '</b><span>' + it[1] + '</span></button>';
    el.innerHTML = '<div class="aq2ht"><b>하트 버는 방법</b><button type="button" class="aq2x" aria-label="닫기">✕</button></div>' +
      (W.now.length ? '<div class="sub">지금 바로 받을 수 있어요</div>' + W.now.map((it, k) => row(it, 'n' + k, 'now')).join('') : '<div class="sub">지금 바로 받을 건 없어요</div>') +
      '<div class="sub">이렇게 모을 수 있어요</div>' + W.later.map((it, k) => row(it, 'l' + k, '')).join('');
    const card = box.querySelector('.aq2next'); (card || box).after(el);
    el.querySelector('.aq2x').addEventListener('click', () => el.remove());
    el.querySelectorAll('[data-hw]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.hw, it = k[0] === 'n' ? W.now[+k.slice(1)] : W.later[+k.slice(1)]; if (it && it[2]) { it[2](); setTimeout(() => ctx && ctx.rerender(), 300); } }));
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function goFill(where) {
    if (where === 'hearts') { showHearts(document.getElementById('aquaBox') || document.body); return; }   // 조건을 채우는 화면으로: 도감 → 물고기 탭의 도감, 하트·빈 칸 → 물고기 가방
    const b = document.querySelector('[data-msub=bag]'); if (b) b.click();
    setTimeout(() => { const t = where === 'dex' ? (document.querySelector('.dexgrid, .dx') || null) : document.querySelector('[data-msub=bag]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
  }
  let upgrading = false;
  function upgrade(nx) {
    const { st, api } = ctx; if (!nx || nx.locked || !nx.okN) return;
    // 1.26 버그 수정: 업그레이드 버튼을 빠르게 여러 번 누르면 연출 중에 같은 업그레이드가 다시 실행돼 하트만 빠졌어요.
    // 이제 연출 중이거나, 이미 올라간 레벨이거나, 처리 중이면 하트를 쓰지 않아요.
    if (upgrading || (cur && cur.tr) || nx.L !== st.v2.L + 1) return;
    upgrading = true; document.querySelectorAll('[data-aq2up]').forEach((b) => { b.disabled = true; });
    if (!api.spendHearts(nx.pay)) { upgrading = false; document.querySelectorAll('[data-aq2up]').forEach((b) => { b.disabled = false; }); api.toast('하트가 ' + nx.pay + '개 필요해요', 1600); return; }
    const v = st.v2, from = cur.scene, o = opt();
    v.disc = Math.max(0, (v.disc || 0) - nx.price); v.L = nx.L; v.look = null;   // 새 레벨로 올리면 새 어항이 보여요
    if (nx.g === 2) v.decoBonus = (v.decoBonus || 0) + 1;
    if (nx.g === 0 && !nx.more) v.decoBonus = (v.decoBonus || 0) + 1;     // 보장 칸 때문에 자리가 안 늘면 꾸미기 칸으로
    ctx.save();
    const to = new root.EB_AQT.Scene(nx.key, nx.g, fishList(st), { reduce: o.reduce, sfx, noOverlap: true, deco: ctx.decoArt ? ctx.decoArt(st.deco) : [], bgPal: ctx.bgPal ? ctx.bgPal(st.bg) : null });
    const ACT = { 11: 1, 16: 1, 20: 1 };
    if (nx.g === 0 && ACT[nx.s]) { cur.tr = new root.EB_AQT.Reveal(to, nx.s + '단계 ' + root.EB_AQT.TANKS[nx.key].n, o.reduce); if (!o.reduce) rumble(); const tr = cur.tr; cur.revBig = bigView(tr, nx.s + '단계 ' + root.EB_AQT.TANKS[nx.key].n + ' · 새 막', { onSkip: () => tr.skip() }); }
    else cur.tr = new root.EB_AQT.Transform(from, to, nx.g === 0 ? 'stage' : nx.g === 2 ? 'gold' : 'silver');
    const nm = document.querySelector('.aq2name'); cur.tr.onMorph = () => { if (nm) nm.innerHTML = '<b>' + nx.s + '단계 ' + root.EB_AQT.TANKS[nx.key].n + '</b> <span class="aq2g g' + nx.g + '">' + GRADE[nx.g] + '</span>'; };
    sizeCanvas(cur.tr.W, cur.tr.H);
    const sk = document.createElement('button'); sk.type = 'button'; sk.className = 'btn sm aq2skip'; sk.textContent = '건너뛰기'; cur.cv.parentElement.appendChild(sk);
    sk.addEventListener('click', () => { if (cur && cur.tr) cur.tr.skip(); });
    sfx('unlock');
    if (!cur.raf) loop();
  }
  function rumble() {   // 낮은 울림 (소리 끄기면 안 남)
    if (opt().mute) return;
    try { const A = new (root.AudioContext || root.webkitAudioContext)(), o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(42, A.currentTime); o.frequency.linearRampToValueAtTime(55, A.currentTime + 3.2);
      f.type = 'lowpass'; f.frequency.value = 120; g.gain.setValueAtTime(0, A.currentTime); g.gain.linearRampToValueAtTime(0.18, A.currentTime + 1.2); g.gain.linearRampToValueAtTime(0, A.currentTime + 3.8);
      o.connect(f); f.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + 4); setTimeout(() => A.close(), 4300); } catch (e) { /* 무시 */ }
  }
  function finishUp() { upgrading = false; const tr = cur.tr; cur.tr = null; if (cur.revBig) { if (bigCur === cur.revBig) closeBig(); cur.revBig = null; } cur.scene = tr.b; const sk = document.querySelector('.aq2skip'); if (sk) sk.remove(); if (ctx) { ctx.api.toast(stageOf(ctx.st.v2.L) + '단계 ' + GRADE[gradeOf(ctx.st.v2.L)] + '!', 1600); setTimeout(() => ctx.rerender(), 50); } }
  function visitScene(box, v) {
    const L = +v.L; if (!(L >= 1 && L <= maxStage() * 3) || !Number.isInteger(L)) return null;
    const s = stageOf(L), g = gradeOf(L), key = tankKey(s), o = opt();
    const sc = new root.EB_AQT.Scene(key, g, fishListFrom(s, v.list), { reduce: o.reduce, noOverlap: true, deco: v.deco || [], bgPal: v.bgPal || null });
    const wrap = document.createElement('div'); wrap.className = 'aq2 aq2visit';
    wrap.innerHTML = '<div class="aq2v"><canvas class="aq2c"></canvas></div><div class="aq2name"><b>' + s + '단계 ' + root.EB_AQT.TANKS[key].n + '</b> <span class="aq2g g' + g + '">' + GRADE[g] + '</span></div>';
    box.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), avail = Math.max(60, box.clientWidth - 8), S = sc.W > BIGW ? 1 : Math.max(1, Math.min(3, Math.floor(avail / sc.W)));
    cv.style.background = sc.def.miniBg || ''; if (sc.W > BIGW) miniHook(cv, () => sc, () => '친구 어항 · ' + s + '단계 ' + root.EB_AQT.TANKS[key].n + ' · ' + GRADE[g]);
    cv.width = sc.W; cv.height = sc.H; cv.style.width = sc.W * S + 'px'; cv.style.height = sc.H * S + 'px';
    let raf = 0, last = 0, lastDraw = 0;
    const tick = (n) => { if (!cv.isConnected) return; if (n - lastDraw >= frameGap()) { const dt = Math.min(0.1, (n - (last || n)) / 1000); last = n; lastDraw = n; sc.step(dt); sc.draw(); const x = cv.getContext('2d'); x.clearRect(0, 0, sc.W, sc.H); x.drawImage(sc.el, 0, 0); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return { stop: () => cancelAnimationFrame(raf), scene: sc };
  }
  root.EB_AQ2 = { dispL, _upgrade: (nx) => upgrade(nx), bigView, closeBig, open3, visitScene, fishListFrom, revert, _ctx: () => ctx, fishList, tankKey, on, on2, ensure, slots, mount, next, cost, cum, stageOf, gradeOf, baseSlots, opt, debug: () => cur };
})(window);
