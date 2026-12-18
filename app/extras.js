// 친구랑 노는 기능 모음: 쓰다듬기, 포옹, 콕 찌르기, 감정 표현, 상태 팻말,
// 하트와 꾸미기 상점, 같이 공부(뽀모도로), 날씨 연동, 계절 장식
(function (root) {
  const S = () => root.EB_SPRITES;
  const PRICES = Object.fromEntries(Object.entries(root.EB_SPRITES.ACC).filter(([, a]) => a.price).map(([k, a]) => [k, a.price]));
  const SLOT = Object.fromEntries(Object.entries(root.EB_SPRITES.ACC).filter(([, a]) => a.slot && a.slot !== 'weather').map(([k, a]) => [k, a.slot]));
  const fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분');
  const STUDY_OPTS = [15, 25, 50, 90, 120, 180];
  const isDecember = () => new Date().getMonth() === 11;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog, bubble } = api;
    let hearts = +load('eb_hearts', 0) || 0;
    let owned = load('eb_owned', []); if (!Array.isArray(owned)) owned = [];
    let equipped = load('eb_acc', []); if (!Array.isArray(equipped)) equipped = [];
    let dyed = load('eb_dye', {}) || {};
    const DYE_COST = 60;
    const accStr = () => equipped.map((k) => { const lv = root.EB_PETLV ? root.EB_PETLV(k) : 0; const b = k + (lv >= 3 ? '^' + lv : ''); return dyed[k] ? b + '!' + dyed[k] : b; }).join(',');
    let shopSlot = 'all';
    let sign = String(load('eb_sign', '') || '').slice(0, 10);
    let studyEnd = 0, studyMin = 25, focusClean = true, chalOn = false;
    const CHALLENGE = 120, CH_REWARD = 500;
    // 챌린지 보상은 하루 2번: 첫 번째는 2시간, 두 번째는 3시간 공부여야 해요
    const chalCount = () => { const c = load('eb_chal', null); return c && c.d === new Date().toDateString() ? +c.n || 0 : 0; };
    const chalNeed = () => [120, 180][chalCount()] || Infinity;
    let weather = 'clear';
    let weatherOn = !!load('eb_weather', false);
    let seasonOn = load('eb_season', true) !== false;
    const petCool = {};
    const fx = $('fx');

    if (isDecember() && !owned.includes('santa')) { owned.push('santa'); store('eb_owned', owned); }

    // ---------- 내 정보 (접속 정보에 같이 실림) ----------
    function syncExtra() {
      me.extra = Object.assign(me.extra || {}, { acc: accStr(), sign, study: studyEnd > Date.now() ? studyEnd : 0, trip: studyEnd > Date.now() && studyMin >= 90 ? studyEnd : 0 });
      applyAcc(me);
      renderTag(me);
      api.announce();
    }
    function accFor(rec) {
      const base = rec.me ? accStr() : String((rec.extra && rec.extra.acc) || '');
      const list = base.split(',').filter(Boolean);
      if (weatherOn && weather === 'rain') list.push('umbrella');
      if (weatherOn && weather === 'snow' && !list.includes('scarf')) list.push('scarf');
      if (document.body.classList.contains('night') && !list.some((k) => S().ACC[k.split('!')[0]] && S().ACC[k.split('!')[0]].slot === 'head')) list.push('nightcap');
      return list.join(',');
    }
    function applyAcc(rec) {
      const s = accFor(rec);
      if (rec.walker) rec.walker.setAcc(s);
      // 발자국 · 이름표 · 말풍선: 캐릭터 요소에 표시해 두면 CSS 와 발자국 루프가 알아봐요
      if (rec.el) {
        const keys = s.split(',').map((x) => x.split('!')[0]);
        const of = (slot) => keys.find((k) => S().ACC[k] && S().ACC[k].slot === slot) || '';
        rec.el.dataset.trail = of('trail'); rec.el.dataset.tagf = of('tag'); rec.el.dataset.bubs = of('bubble');
      }
    }
    // 발자국: 걷는 캐릭터 발밑에 작은 그림이 남았다 사라져요
    const trailPos = new WeakMap();
    setInterval(() => {
      if (document.hidden) return;
      document.querySelectorAll('.pal[data-trail]:not([data-trail=""])').forEach((el) => {
        const a = S().ACC[el.dataset.trail]; if (!a) return;
        const body = el.querySelector('.body') || el, r = body.getBoundingClientRect(); if (!r.width) return;
        const x = r.left + r.width / 2, y = r.bottom - 2, last = trailPos.get(el);
        trailPos.set(el, x);
        if (last == null || Math.abs(x - last) < 3) return;
        const d = document.createElement('div'); d.className = 'trailfx';
        d.style.left = (x - 6 + (Math.random() - 0.5) * 6) + 'px'; d.style.top = (y - 6) + 'px';
        d.innerHTML = S().sprite(a.prev, S().ACC_PAL, 2);
        (fx || document.body).appendChild(d); setTimeout(() => d.remove(), 1700);
      });
    }, 160);

    // 여행: 배낭 메고 가까운 화면 끝으로 걸어 나갔다가, 반대쪽에서 걸어 들어와요
    function tripOut(rec) {
      rec.tripping = true;
      const w = rec.walker, body = rec.el.querySelector('.body'); if (!w || !body) { rec.el.classList.add('trip'); return; }
      if (w.studying) w.study(false);
      const r = rec.el.getBoundingClientRect(), cx = r.left + r.width / 2, dir = cx > window.innerWidth / 2 ? 1 : -1;
      const dist = (dir > 0 ? window.innerWidth - cx : cx) + 90;
      rec.tripDir = dir; w.dir = dir; w.still = true; w.start('run', 3.2);
      rec.el.classList.add('tripping');
      if (rec.tripAnim) rec.tripAnim.cancel();
      rec.tripAnim = body.animate([{ translate: '0 0' }, { translate: dir * dist + 'px 0' }], { duration: 3000, easing: 'linear', fill: 'forwards' });
      rec.tripAnim.onfinish = () => { if (rec.tripping) { rec.el.classList.add('trip'); rec.el.classList.remove('tripping'); if (window.EB_TRIPBAR) window.EB_TRIPBAR(); } };
    }
    function tripIn(rec) {
      rec.tripping = false;
      const w = rec.walker, body = rec.el.querySelector('.body');
      rec.el.classList.remove('trip'); if (window.EB_TRIPBAR) setTimeout(window.EB_TRIPBAR, 50);
      if (!w || !body) return;
      const r = rec.el.getBoundingClientRect(), cx = r.left + r.width / 2, from = -(rec.tripDir || 1);
      const dist = (from > 0 ? window.innerWidth - cx : cx) + 90;
      if (rec.tripAnim) rec.tripAnim.cancel();
      w.dir = -from; w.still = true; w.start('run', 3.2);
      rec.el.classList.add('tripping');
      rec.tripAnim = body.animate([{ translate: from * dist + 'px 0' }, { translate: '0 0' }], { duration: 3000, easing: 'linear' });
      rec.tripAnim.onfinish = () => { rec.tripAnim = null; rec.el.classList.remove('tripping'); if (rec.me) api.setStill(false); else w.still = false; w.start('cheer', 1.4); };
    }

    // 이름표 위 팻말 (공부 중이면 남은 시간)
    function renderTag(rec) {
      if (!rec.el) return;
      let el = rec.el.querySelector('.sign');
      if (!el) { el = document.createElement('span'); el.className = 'sign'; rec.el.insertBefore(el, rec.el.querySelector('.nm')); }
      const ex = rec.me ? me.extra || {} : rec.extra || {};
      const left = ex.study ? Math.ceil((ex.study - Date.now()) / 60000) : 0;
      const trip = !!(ex.trip && ex.trip > Date.now());
      const text = left > 0 ? (trip ? '여행 중 · ' : '공부 중 ') + fmtMin(left) : ex.dnd ? '방해금지' : (ex.sign || '');
      el.classList.toggle('dndsign', !!ex.dnd && left <= 0);
      if (trip && !rec.tripping) tripOut(rec);
      if (!trip && rec.tripping) tripIn(rec);
      el.textContent = text;
      el.hidden = !text;
      el.classList.toggle('studying', left > 0);
      if (rec.walker && !rec.tripping) {
        if (left > 0 && !rec.walker.studying) rec.walker.study(true);
        if (left <= 0 && rec.walker.studying) rec.walker.study(false);
      }
    }

    // ---------- 하트 ----------
    function addHearts(n, why) {
      if (!n) return;
      hearts += n; store('eb_hearts', hearts);
      if (n > 0 && window.EB_ACH) EB_ACH.bump('hearts', n);   // 누적 하트 (돼지 캐릭터 · 주간 기록)
      api.toast('하트 +' + n + (why ? ' · ' + why : ''), 1600);
      renderShop();
    }

    // ---------- 감정 표시 아이콘 ----------
    function showIcon(rec, rows, pal, ms) {
      if (!rec || !rec.el) return;
      let e = rec.el.querySelector('.emo');
      if (!e) { e = document.createElement('span'); e.className = 'emo'; rec.el.appendChild(e); }
      e.innerHTML = S().sprite(rows, pal, 4);
      e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
      clearTimeout(rec.emoT);
      rec.emoT = setTimeout(() => e.classList.remove('on'), ms || 3000);
    }
    function heartsBurst(rec, n) {
      if (!rec || !rec.el) return;
      const b = rec.el.querySelector('.body').getBoundingClientRect(), L = fx.getBoundingClientRect();
      for (let i = 0; i < (n || 5); i++) {
        setTimeout(() => {
          const h = document.createElement('div');
          h.className = 'fx-heart';
          h.innerHTML = S().sprite(S().ITEMS.heart.rows, S().ITEM_PAL, 2.5);
          h.style.left = (b.left - L.left + b.width / 2 - 9 + (Math.random() * 30 - 15)) + 'px';
          h.style.top = (b.top - L.top + 4) + 'px';
          fx.appendChild(h);
          h.animate([{ transform: 'translateY(0) scale(.5)', opacity: 1 }, { transform: 'translate(' + (Math.random() * 30 - 15) + 'px,-60px) scale(1.1)', opacity: 0 }],
            { duration: 1000, easing: 'ease-out' }).onfinish = () => h.remove();
        }, i * 120);
      }
    }

    // ---------- 쓰다듬기: 친구 위에서 마우스를 좌우로 문지르기 ----------
    function attachPet(rec) {
      if (rec.me || rec._pet) return;
      rec._pet = { meter: 0, lastX: 0, dir: 0 };
      rec.el.addEventListener('pointermove', (e) => {
        if (e.buttons) return;
        const st = rec._pet, dx = e.clientX - st.lastX;
        st.lastX = e.clientX;
        if (Math.abs(dx) < 2) return;
        const d = Math.sign(dx);
        if (st.dir && d !== st.dir) {
          st.meter += 0.22;
          if (Math.random() < 0.5) heartsBurst(rec, 1);
          if (rec.walker) rec.walker.melt();
          if (st.meter >= 1) {
            st.meter = 0;
            const now = Date.now();
            api.emit({ t: 'pet', to: rec.id });
            if (window.EB_ACH) EB_ACH.bump('pet');
            heartsBurst(rec, 5);
            if (!petCool[rec.id] || now - petCool[rec.id] > 30000) { petCool[rec.id] = now; addHearts(1, rec.name + ' 쓰다듬기'); }
          }
        }
        st.dir = d;
      });
      rec.el.addEventListener('pointerleave', () => { rec._pet.meter = Math.max(0, rec._pet.meter - 0.3); });
    }

    // 여행 중(떠나는 중 포함)인 캐릭터는 안거나 쓰다듬을 수 없어요
    const away = (r) => !!(r && (r.tripping || (r.el && r.el.classList.contains('trip'))));
    // ---------- 포옹: 내 캐릭터를 친구 위에 놓으면 ----------
    function onMyDrop() {
      if (!me.el || away(me)) return false;
      const a = me.el.querySelector('.body').getBoundingClientRect();
      let best = null, bestD = 1e9;
      peers.forEach((p) => {
        if (!p.el || !p.walker || p.walker.mode !== 'ground' || away(p)) return;
        const b = p.el.querySelector('.body').getBoundingClientRect();
        const overlap = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top - 30;
        const d = Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2);
        if (overlap && d < bestD) { best = p; bestD = d; }
      });
      if (!best) return false;
      playHug(me, best);
      api.emit({ t: 'hug', to: best.id });
      if (window.EB_ACH) EB_ACH.bump('hug');
      addHearts(3, best.name + '랑 포옹');
      return true;
    }
    function playHug(a, b) {
      if (!a.walker || !b.walker) return;
      a.walker.hugWith(b.walker);
      setTimeout(() => heartsBurst(a, 4), 200);
      setTimeout(() => heartsBurst(b, 4), 500);
    }

    // ---------- 콕 찌르기: 친구 더블클릭 ----------
    let clickT = null, clickRec = null;
    function friendClick(rec, single) {
      if (clickRec === rec && clickT) {
        clearTimeout(clickT); clickT = null; clickRec = null;
        pokeTo(rec);
        return;
      }
      clickRec = rec;
      clickT = setTimeout(() => { clickT = null; clickRec = null; single(); }, 260);
    }
    function pokeTo(rec) {
      if (window.EB_AWAY && window.EB_AWAY(rec.id)) return;
      api.emit({ t: 'poke', to: rec.id });
      if (window.EB_ACH) EB_ACH.bump('poke');
      playPoke(me, rec);
    }
    function playPoke(from, to) {
      if (!from.walker || !to.walker) return;
      const w = from.walker.width();
      const side = from.walker.x < to.walker.x ? -1 : 1;
      from.walker.runTo(to.walker.x + side * w * 0.8, () => {
        bubble(from, '콕!', 1200);
        to.walker.hit(side > 0);
      });
    }

    // ---------- 감정 표현: 내 캐릭터 우클릭 ----------
    const menu = document.createElement('div');
    menu.className = 'emomenu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    const ACTIONS = [['aqua', '🐟 어항 바로 가기'], ['stage', '특별 동작'], ['follow', '따라가기'], ['unfollow', '그만 따라가기'], ['snack', '간식 먹기']];
    menu.innerHTML = Object.entries(S().EMO).filter(([, e]) => e.menu !== false).map(([k, e]) =>
      '<button type="button" role="menuitem" data-e="' + k + '" title="' + e.label + '">' + S().sprite(e.rows, S().EMO_PAL, 3) + '<span>' + e.label + '</span></button>').join('') +
      '<div class="acts">' + ACTIONS.map(([k, l]) => '<button type="button" role="menuitem" data-a="' + k + '">' + l + '</button>').join('') + '</div>';
    document.body.appendChild(menu);
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      menu.hidden = true;
      if (b.dataset.a) { if (api.menuAction) api.menuAction(b.dataset.a); return; }
      doEmote(me, b.dataset.e);
      api.emit({ t: 'emote', e: b.dataset.e });
      if (window.EB_ACH) EB_ACH.bump('emote');
    });
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
    function openEmoteMenu() {
      const r = me.el.querySelector('.body').getBoundingClientRect();
      menu.hidden = false;
      const w = menu.offsetWidth;
      menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
      menu.style.top = Math.max(8, r.top - menu.offsetHeight - 40) + 'px';
      api.focus();
      const first = menu.querySelector('button'); if (first) first.focus();
    }
    function doEmote(rec, kind) {
      const e = S().EMO[kind]; if (!e || !rec) return;
      showIcon(rec, e.rows, S().EMO_PAL, 3200);
      if (rec.walker) rec.walker.emote(kind);
      if (kind === 'love') heartsBurst(rec, 4);
    }

    // ---------- 같이 공부 ----------
    // 연속 보너스: 오늘 끝낸 횟수(콤보)와 며칠 연속 공부했는지
    const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    function streakInfo() {
      const s = load('eb_streak', {}) || {};
      const today = dayKey(Date.now()), yest = dayKey(Date.now() - 86400000);
      return { combo: s.day === today ? (+s.combo || 0) : 0, days: s.day === today || s.day === yest ? (+s.days || 0) : 0, day: s.day };
    }
    function startStudy(min) {
      studyMin = STUDY_OPTS.includes(+min) ? +min : 25;
      studyEnd = Date.now() + studyMin * 60000;
      focusClean = true; chalOn = studyMin >= chalNeed();
      syncExtra();
      if (chalOn) sysLog('완벽 집중 챌린지 시작! ' + fmtMin(studyMin) + ' 동안 채팅·사진·그림 쪽지를 안 보내면 하트 ' + CH_REWARD + '개 (오늘 ' + (chalCount() + 1) + '번째).', true);
      else if (studyMin >= CHALLENGE && chalNeed() === 180) sysLog('오늘 두 번째 집중 챌린지는 3시간 공부여야 해요. 이번엔 챌린지 없이 공부해요.', true);
      else if (studyMin >= CHALLENGE && chalNeed() === Infinity) sysLog('오늘 집중 챌린지 보상(2번)은 다 받았어요.', true);
      const st = streakInfo();
      sysLog(fmtMin(studyMin) + ' 공부를 시작했어요.' + (st.combo ? ' 오늘 ' + (st.combo + 1) + '번째, 끝내면 연속 보너스!' : ' 친구들 화면에도 공부 중으로 보여요.'), true);
      renderStudyBtn();
      if (api.trip) api.trip.start(studyMin);
    }
    function stopStudy(done) {
      if (!studyEnd) return;
      const finished = done && Date.now() >= studyEnd - 1000, wasClean = focusClean && chalOn, minDone = studyMin;
      const tripMates = Array.from(peers.values()).filter((p) => p.extra && p.extra.study && p.extra.study > Date.now() - 60000);
      studyEnd = 0;
      syncExtra();
      if (finished) {
        const mates = Array.from(peers.values()).filter((p) => p.extra && p.extra.study && p.extra.study > Date.now() - 60000);
        const together = mates.length;
        mates.forEach((p) => api.bond && api.bond(p.id, 10));
        const st = streakInfo(), today = dayKey(Date.now());
        const days = st.day === today ? st.days : st.days + 1;
        const combo = st.combo + 1;
        store('eb_streak', { day: today, combo, days });
        const base = Math.round(studyMin / 3), bonus = Math.min(combo - 1, 5) * 2 + Math.min(days - 1, 6);
        addHearts(base + together * 2 + bonus, (together ? '친구 ' + together + '명이랑 같이 공부' : '공부 완료') + (bonus ? ' · 연속 보너스 +' + bonus : ''));
        if (window.EB_ACH) { EB_ACH.bump('study'); EB_ACH.bump('studyMin', studyMin); }
        if (window.EB_WEEK) EB_WEEK.add(studyMin);
        heartsBurst(me, 6 + Math.min(combo, 5) * 2);
        if (me.walker) me.walker.start('cheer', 1.4);
        if (chalOn && focusClean) { store('eb_chal', { d: new Date().toDateString(), n: chalCount() + 1 }); const tot = (+load('eb_chaltot', 0) || 0) + 1; store('eb_chaltot', tot); if (tot % 5 === 0 && api.grantTrial) { if (!api.grantTrial('postman', 3600000)) sysLog('집중 챌린지 ' + tot + '번 성공! (우체부 순무는 이미 가지고 있어요)', true); } addHearts(CH_REWARD, fmtMin(studyMin) + ' 완벽 집중 챌린지'); heartsBurst(me, 30); sysLog('완벽 집중 챌린지 성공! ' + fmtMin(studyMin) + ' 동안 한 번도 딴짓 안 했어요. 하트 +' + CH_REWARD, true); if (api.sfx) api.sfx('win'); }
        sysLog('공부 ' + fmtMin(studyMin) + ' 완료! 오늘 ' + combo + '번째' + (days > 1 ? ', ' + days + '일 연속' : '') + (together ? ', 친구 ' + together + '명이 같이 했어요' : '') + '.', true);
      } else {
        const st = streakInfo();
        if (st.combo) { store('eb_streak', { day: st.day, combo: 0, days: st.days }); sysLog('중간에 그만둬서 오늘 연속 기록이 초기화됐어요.', true); }
      }
      if (api.trip) api.trip.end(finished, minDone, wasClean, tripMates);
      renderStudyBtn();
    }
    function renderStudyBtn() {
      const b = $('studyBtn'); if (!b) return;
      b.textContent = studyEnd ? '공부 그만하기' : '공부';
      const tp = $('trialProg'); if (tp) { const t = +load('eb_chaltot', 0) || 0; tp.innerHTML = '집중 챌린지 성공 <b>' + (t % 5) + ' / 5</b> → 우체부 순무 1시간 체험권'; }
      const ch = $('focusCh');
      if (ch) { const on = studyEnd && chalOn; ch.hidden = !on; ch.className = 'focusch' + (on && !focusClean ? ' fail' : ''); ch.innerHTML = on ? (focusClean ? '<b>완벽 집중 챌린지 진행 중</b><span>채팅·사진·그림 쪽지를 안 보내고 끝내면 하트 ' + CH_REWARD + '</span>' : '<b>챌린지 실패</b><span>이번엔 메시지를 보냈어요. 공부 보상은 그대로 받아요.</span>') : ''; }
      b.setAttribute('aria-pressed', String(!!studyEnd));
    }

    // ---------- 염색 ----------
    function openDye(k, anchor) {
      document.querySelectorAll('.dyepop').forEach((x) => x.remove());
      const a = S().ACC[k]; if (!a || !a.rows) return;
      const pop = document.createElement('div'); pop.className = 'dyepop';
      pop.innerHTML = '<b>' + a.label + ' 염색</b><span class="sub">한 번에 ' + DYE_COST + '하트 · 원래 색으로는 무료</span><div class="dyes">' +
        '<button type="button" data-c="" class="orig" title="원래 색">↺</button>' + Object.entries(S().DYES).map(([n, c]) => '<button type="button" data-c="' + n + '" style="background:' + c + '" title="' + n + '"' + (dyed[k] === n ? ' aria-pressed="true"' : '') + '></button>').join('') + '</div>';
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const c = b.dataset.c;
        if (c) { if (dyed[k] === c) return; if (hearts < DYE_COST) { api.toast('하트가 ' + DYE_COST + '개 필요해요', 1600); return; } hearts -= DYE_COST; store('eb_hearts', hearts); dyed[k] = c; api.sfx && api.sfx('pop'); }
        else delete dyed[k];
        store('eb_dye', dyed); pop.remove(); syncExtra(); renderShop();
      });
      anchor.closest('.accw').appendChild(pop);
      setTimeout(() => document.addEventListener('click', function off(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', off); } }), 0);
    }

    // ---------- 꾸미기 상점 ----------
    function renderShop() {
      const box = $('shop'); if (!box) return;
      $('heartCount').textContent = String(hearts);
      if ($('hdrHearts')) { if (window.EB_COUNT) window.EB_COUNT($('hdrHearts'), hearts); else $('hdrHearts').textContent = hearts.toLocaleString(); }
      const keys = Object.keys(PRICES).filter((k) => k !== 'flowerpin' || me.animal === 'sunmu').concat(owned.filter((k) => !PRICES[k] && S().ACC[k] && SLOT[k] && !S().ACC[k].box)).concat(owned.filter((k) => S().ACC[k] && S().ACC[k].box));
      const T = S().TIERS;
      const item = (k) => {
        const a = S().ACC[k], has = owned.includes(k), on = equipped.includes(k), t = a.tier == null ? -1 : a.tier;
        const label = has ? (on ? '착용 중' : '착용') : PRICES[k] + '하트';
        const art = a.rows || a.prev, dy = dyed[k] && a.rows ? S().dyeArt(a.rows, dyed[k]) : null;
        const canDye = has && a.rows && !['trail', 'tag', 'bubble'].includes(a.slot);
        return '<div class="accw"><button type="button" data-k="' + k + '" class="' + (on ? 'on' : '') + (has ? '' : ' locked') + (t >= 0 ? ' t' + t : '') + '" aria-pressed="' + on + '">' +
          '<span class="ic">' + (dy ? S().sprite(dy.rows, Object.assign({}, S().ACC_PAL, dy.pal), 3) : S().sprite(art, S().ACC_PAL, 3)) + '</span><span class="nm3">' + S().TIERS_INFO.badge(t, true) + a.label.replace(/ \((신화|전설)\)/, '') + S().TIERS_INFO.lim(a.limited) + '</span><span class="pr">' + label + '</span></button>' +
          (canDye ? '<button type="button" class="dyeb" data-dye="' + k + '" title="염색하기 (' + DYE_COST + '하트)" aria-label="' + a.label + ' 염색하기"' + (dyed[k] ? ' style="--dc:' + S().DYES[dyed[k]] + '"' : '') + '>🎨</button>' : '') + '</div>';
      };
      const SN = S().SLOT_NAMES, slotOf = (k) => (S().ACC[k].slot === 'side' || S().ACC[k].slot === 'badge' ? (S().ACC[k].slot === 'side' ? 'head' : 'neck') : S().ACC[k].slot);
      const cnt = (sl) => keys.filter((k) => slotOf(k) === sl).length;
      let html = '<div class="slotbar" role="tablist">' + [['all', '전체']].concat(['head', 'face', 'neck', 'hand', 'back', 'pet', 'trail', 'tag', 'bubble'].filter((sl) => cnt(sl)).map((sl) => [sl, SN[sl]])).map(([sl, n]) => '<button type="button" data-slot="' + sl + '" aria-selected="' + (shopSlot === sl) + '">' + n + '</button>').join('') + '</div>';
      if (shopSlot !== 'all') { const ks0 = keys.slice(); keys.length = 0; ks0.filter((k) => slotOf(k) === shopSlot).forEach((k) => keys.push(k)); }
      for (let t = T.length - 1; t >= 0; t--) { const ks = keys.filter((k) => S().ACC[k].tier === t); if (ks.length) html += '<div class="tierh t' + t + '"><b>' + T[t][0] + '</b></div>' + ks.map(item).join(''); }
      const etc = keys.filter((k) => S().ACC[k].tier == null);
      if (etc.length) html += '<div class="tierh"><b>한정 · 보상</b></div>' + etc.map(item).join('');
      box.innerHTML = html;
      box.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => { shopSlot = b.dataset.slot; renderShop(); }));
      box.querySelectorAll('[data-dye]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openDye(b.dataset.dye, b); }));
      box.querySelectorAll('button[data-k]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k;
        if (!owned.includes(k)) {
          if (hearts < PRICES[k]) { api.toast('하트가 ' + (PRICES[k] - hearts) + '개 더 필요해요', 1800); return; }
          hearts -= PRICES[k]; owned.push(k); store('eb_hearts', hearts); store('eb_owned', owned);
          api.toast(a(k) + ' 샀어요!', 1600);
        }
        if (equipped.includes(k)) equipped = equipped.filter((x) => x !== k);
        else { equipped = equipped.filter((x) => SLOT[x] !== SLOT[k]); equipped.push(k); }
        store('eb_acc', equipped);
        syncExtra();
        renderShop();
      }));
    }
    const a = (k) => S().ACC[k].label;

    // ---------- 날씨 ----------
    let rainEl = null;
    function setWeather(w, night) {
      weather = w; root.EB_NIGHT = !!night;
      [me].concat(Array.from(peers.values())).forEach(applyAcc);
      if (rainEl) { rainEl.remove(); rainEl = null; }
      if (!weatherOn || (w !== 'rain' && w !== 'snow')) return;
      rainEl = document.createElement('div');
      rainEl.className = 'fx-band ' + w;
      const n = w === 'rain' ? 40 : 26;
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i');
        d.style.left = (Math.random() * 100) + '%';
        rainEl.appendChild(d);
        d.animate([{ transform: 'translateY(-20px)' }, { transform: 'translate(' + (w === 'snow' ? 20 : 0) + 'px,240px)' }],
          { duration: (w === 'rain' ? 700 : 4000) + Math.random() * 600, iterations: Infinity, delay: -Math.random() * 4000 });
      }
      fx.appendChild(rainEl);
    }
    async function checkWeather() {
      if (!weatherOn) { setWeather('clear', false); return; }
      try {
        const loc = await (await fetch('https://ipapi.co/json/')).json();
        if (!loc || typeof loc.latitude !== 'number') throw new Error('loc');
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + loc.latitude.toFixed(2) + '&longitude=' + loc.longitude.toFixed(2) + '&current=weather_code,is_day';
        const w = await (await fetch(url)).json();
        const c = w && w.current ? w.current.weather_code : 0;
        const kind = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 'rain' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : 'clear';
        setWeather(kind, w.current && w.current.is_day === 0);
        const t = $('weatherNow'); if (t) t.textContent = { rain: '지금 비', snow: '지금 눈', clear: '지금 맑음' }[kind] + (w.current.is_day === 0 ? ' · 밤' : '');
      } catch (e) {
        const t = $('weatherNow'); if (t) t.textContent = '날씨를 못 가져왔어요';
      }
    }

    // ---------- 계절 장식 (12월: 눈 쌓인 바닥 + 산타 모자 무료) ----------
    let seasonEl = null;
    function renderSeason() {
      if (seasonEl) { seasonEl.remove(); seasonEl = null; }
      if (!seasonOn || !isDecember()) return;
      seasonEl = document.createElement('div');
      seasonEl.className = 'fx-season';
      for (let i = 0; i < 14; i++) {
        const d = document.createElement('i');
        d.style.left = (Math.random() * 100) + '%';
        seasonEl.appendChild(d);
        d.animate([{ transform: 'translateY(-10px)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'translate(24px,180px)', opacity: 0 }],
          { duration: 6000 + Math.random() * 4000, iterations: Infinity, delay: -Math.random() * 8000 });
      }
      fx.appendChild(seasonEl);
    }

    // ---------- 설정 화면 ----------
    function bindSettings() {
      const si = $('eSign'); if (si) si.value = sign;
      const ws = $('eWeather'); if (ws) ws.checked = weatherOn;
      const ss = $('eSeason'); if (ss) ss.checked = seasonOn;
      renderShop();
    }
    function saveSettings() {
      const si = $('eSign'); if (si) { sign = si.value.trim().slice(0, 10); store('eb_sign', sign); }
      const ws = $('eWeather'); if (ws && ws.checked !== weatherOn) { weatherOn = ws.checked; store('eb_weather', weatherOn); checkWeather(); }
      const ss = $('eSeason'); if (ss && ss.checked !== seasonOn) { seasonOn = ss.checked; store('eb_season', seasonOn); renderSeason(); }
      syncExtra();
    }

    // ---------- 받은 이벤트 ----------
    function onEvent(ev) {
      const from = peers.get(ev.from);
      const target = (id) => (id === me.id ? me : peers.get(id));
      switch (ev.t) {
        case 'pet': {
          const to = target(ev.to); if (!to || away(to)) return true;
          heartsBurst(to, 4); if (to.walker) to.walker.melt();
          if (to === me && from) sysLog(from.name + '님이 쓰다듬어 줬어요');
          return true;
        }
        case 'hug': {
          const to = target(ev.to); if (!from || !to || away(from) || away(to)) return true;
          playHug(from, to);
          if (to === me) { addHearts(3, from.name + '랑 포옹'); sysLog(from.name + '님이 안아줬어요'); }
          return true;
        }
        case 'poke': {
          const to = target(ev.to); if (!from || !to) return true;
          playPoke(from, to);
          if (to === me) sysLog(from.name + '님이 콕 찔렀어요');
          return true;
        }
        case 'emote':
          if (from) doEmote(from, ev.e);
          return true;
      }
      return false;
    }

    function onPresence(rec, p) {
      const ex = { acc: String(p.acc || '').slice(0, 80), sign: String(p.sign || '').slice(0, 10), study: +p.study || 0, trip: +p.trip || 0, dnd: p.dnd ? 1 : 0 };
      rec.extra = ex;
      applyAcc(rec);
      renderTag(rec);
      attachPet(rec);
    }

    // 1분마다 팻말 숫자, 공부 끝 확인
    setInterval(() => {
      if (studyEnd && Date.now() >= studyEnd) stopStudy(true);
      renderTag(me); peers.forEach(renderTag);
    }, 15000);
    setInterval(checkWeather, 30 * 60000);

    // 시작
    syncExtra();
    renderShop();
    renderSeason();
    checkWeather();

    return {
      onEvent, onPresence, onMyDrop, friendClick, openEmoteMenu, bindSettings, saveSettings, addHearts, showIcon,
      toggleStudy: (min) => (studyEnd ? stopStudy(false) : startStudy(min)),
      get studying() { return !!studyEnd; }, streakInfo, chalCount,
      breakFocus: (why) => { if (!studyEnd || !chalOn || !focusClean) return; focusClean = false; api.toast('완벽 집중 챌린지 실패 (' + why + ')', 2600); sysLog('공부 중에 ' + why + ' 집중 챌린지 500하트는 놓쳤어요.', true); renderStudyBtn(); },
      renderStudyBtn, applyAcc, syncExtra, equipped: () => equipped.slice(), renderTag, attachPet, heartsBurst, renderShop,
      spendHearts: (n) => { if (hearts < n) return false; hearts -= n; store('eb_hearts', hearts); renderShop(); return true; },
      grantAcc: (k) => { if (S().ACC[k] && !owned.includes(k)) { owned.push(k); store('eb_owned', owned); renderShop(); } },
      get hearts() { return hearts; }
    };
  }

  root.EB_EXTRAS = { init };
})(typeof window !== 'undefined' ? window : globalThis);
