// 오래 쌓이는 것: 캐릭터 성장 단계, 친구별 우정 레벨, 출석 도장
(function (root) {
  const S = () => root.EB_SPRITES;
  const ACH = () => root.EB_ACH;
  const STAGES = [[0, '아기'], [300, '어린이'], [1500, '어른'], [5000, '전설']];
  const STAGE_MOVES = ['', '빙글 돌기', '하트 뿜기', '반짝 변신'];
  const stageOf = (xp) => { let i = 0; STAGES.forEach(([n], k) => { if (xp >= n) i = k; }); return i; };
  // 우정 레벨: 레벨 n 에 필요한 누적 점수
  const BOND_NEED = [0, 10, 30, 60, 100, 160, 240, 340, 470, 630, 800];
  const bondLv = (p) => { let l = 0; BOND_NEED.forEach((n, i) => { if (p >= n) l = i; }); return l; };
  const BOND_PTS = { pet: 2, hug: 3, poke: 1, throw: 1, gift: 5, nag: 1, doodle: 2, follow: 1, stack: 2, hifive: 2 };
  const BOND_PERKS = [[3, '하이파이브'], [5, '손잡고 걷기'], [7, '단짝 칭호'], [10, '영원한 단짝']];
  const STAMP_REWARDS = [[7, 'sprout'], [30, 'starband'], [100, 'rainbow']];
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog, bubble } = api;
    const all = () => [me].concat(Array.from(peers.values()));

    // =============== 성장 ===============
    let myStage = stageOf(ACH().get('xp'));
    // 다 키운 뒤에도 보이는 모습은 고를 수 있어요 (null 이면 지금 단계)
    let showStg = load('eb_showstg', null);
    const shown = () => (showStg == null || showStg > myStage ? myStage : showStg);
    const SPECIAL = ['sunmu', 'snowman', 'dragon'];
    let mySkin = String(load('eb_skin', '') || ''), skinsOwned = load('eb_skins', []) || [];
    // 삭제된 스킨(마법사 순무) 정리: 산 사람은 하트 환불
    { const GONE = { fawnwizard: 1200 }; let refund = 0;
      skinsOwned = skinsOwned.filter((k) => { if (GONE[k] != null) { refund += GONE[k]; return false; } return true; });
      if (GONE[mySkin] != null) mySkin = '';
      if (refund) { store('eb_skins', skinsOwned); store('eb_skin', mySkin); setTimeout(() => { api.addHearts(refund, '없어진 스킨 환불'); api.toast('마법사 순무가 없어져서 하트 ' + refund + '개를 돌려드렸어요', 4000); }, 3000); }
      const tr = load('eb_trial', null); if (tr && GONE[tr.k] != null) store('eb_trial', null); }
    // 체험권: 정해진 시간 동안만 입을 수 있는 스킨 { k, until }
    let trial = load('eb_trial', null);
    const trialOn = (k) => !!(trial && trial.k === k && trial.until > Date.now());
    const owns = (k) => !k || skinsOwned.includes(k) || trialOn(k);
    function grantTrial(k, ms) {
      if (!S().SKINS[k] || skinsOwned.includes(k)) return false;
      const base = trialOn(k) ? trial.until : Date.now();
      trial = { k, until: base + ms }; store('eb_trial', trial);
      sysLog('"' + S().SKINS[k].label + '" ' + Math.round(ms / 60000) + '분 체험권을 받았어요! 꾸미기 → 캐릭터에서 입어보세요', true);
      if (api.sfx) api.sfx('unlock'); renderGrow(); return true;
    }
    setInterval(() => {
      if (trial && trial.until <= Date.now()) {
        const k = trial.k; trial = null; store('eb_trial', null);
        if (mySkin === k && !skinsOwned.includes(k)) { mySkin = ''; store('eb_skin', ''); api.setExtra({ skin: '' }); applyStages(); api.toast('"' + S().SKINS[k].label + '" 체험 시간이 끝났어요', 2600); }
        renderGrow();
      }
    }, 20000);
    function applyStages() {
      all().forEach((r) => {
        if (!r.el) return;
        const st = r.me ? shown() : Math.max(0, Math.min(3, +((r.grow || {}).stg) || 0));
        const an = r.me ? me.animal : r.animal;
        r.el.classList.toggle('special', SPECIAL.includes(an));
        r.el.classList.toggle('babysunmu', st === 0 && an === 'sunmu');
        if (r.walker && r.walker.setBaby) r.walker.setBaby(st === 0 && an === 'sunmu');
        if (r.walker && r.walker.setSkin) r.walker.setSkin(an === 'sunmu' ? (r.me ? mySkin : String((r.grow || {}).skin || '')) : '');
        for (let i = 0; i < 4; i++) r.el.classList.toggle('stg' + i, i === st);
        let b = r.el.querySelector('.nm .stgb');
        if (!b) { const nm = r.el.querySelector('.nm'); if (!nm) return; b = document.createElement('span'); b.className = 'stgb'; nm.insertBefore(b, nm.firstChild); }
        b.textContent = STAGES[st][1];
        // 친구 이름표에 단짝 칭호
        let t = r.el.querySelector('.nm .bondt');
        const lv = r.me ? 0 : bondLv(bonds[r.id] || 0);
        if (lv >= 7 && !t) { t = document.createElement('span'); t.className = 'bondt'; r.el.querySelector('.nm').appendChild(t); }
        if (t) { if (lv < 7) t.remove(); else t.textContent = lv >= 10 ? '영원한 단짝' : '단짝'; }
      });
    }
    ACH().onXp = (xp) => {
      const s = stageOf(xp);
      if (s > myStage) {
        myStage = s;
        api.setExtra({ stg: shown() });
        applyStages();
        api.heartsBurst(me, 12);
        if (me.walker) me.walker.start('dance', 3);
        bubble(me, STAGES[s][1] + '(으)로 자랐어요!', 3500);
        sysLog('내 캐릭터가 "' + STAGES[s][1] + '" 단계로 자랐어요! 새 동작: ' + STAGE_MOVES[s] + ' (내 캐릭터 우클릭)', true);
        api.sfx('unlock');
      }
      if ($('growCard') && !$('growCard').closest('[hidden]')) renderGrow();
    };
    function stageMove(i) {
      if (i > myStage || !me.walker) return;
      if (i === 1) me.walker.start('spin', 0.9);
      if (i === 2) { api.heartsBurst(me, 10); me.walker.hop(420); }
      if (i === 3) { me.el.classList.add('sparkle'); setTimeout(() => me.el.classList.remove('sparkle'), 2600); me.walker.hop(520); }
      api.emit({ t: 'smove', i });
    }

    // =============== 우정 ===============
    let bonds = load('eb_bonds', {}); if (!bonds || typeof bonds !== 'object') bonds = {};
    let bondDay = load('eb_bondday', {}) || {};
    function bond(id, n) {
      if (!id || id === me.id || !(n > 0)) return;
      // 하루에 친구 한 명당 60점까지만 (도배 방지)
      const k = dayKey(Date.now()) + ':' + id;
      const used = +bondDay[k] || 0; if (used >= 60) return;
      const add = Math.min(n, 60 - used);
      bondDay = Object.fromEntries(Object.entries(bondDay).filter(([kk]) => kk.startsWith(dayKey(Date.now()))));
      bondDay[k] = used + add; store('eb_bondday', bondDay);
      const before = bondLv(bonds[id] || 0);
      bonds[id] = (bonds[id] || 0) + add; store('eb_bonds', bonds);
      const after = bondLv(bonds[id]);
      if (after > before) {
        const rec = peers.get(id); const nm = rec ? rec.name : '친구';
        const perk = BOND_PERKS.find(([l]) => l === after);
        sysLog(nm + '님과 우정 레벨 ' + after + '!' + (perk ? ' "' + perk[1] + '"이(가) 열렸어요' : ''), true);
        if (rec) api.heartsBurst(rec, 6);
        api.sfx('unlock');
        applyStages();
      }
    }
    function onEmit(ev) { if (ev && ev.to && peers.has(ev.to) && BOND_PTS[ev.t]) bond(ev.to, BOND_PTS[ev.t]); }
    function onReceive(ev) {
      if (!ev || !peers.has(ev.from)) return;
      if (ev.to === me.id && BOND_PTS[ev.t]) bond(ev.from, BOND_PTS[ev.t]);
      if (ev.t === 'msg') bond(ev.from, 0.5);
      if (ev.t === 'hifive' && ev.to === me.id) hiFive(peers.get(ev.from), me);
      if (ev.t === 'hifive' && ev.to !== me.id) { const a = peers.get(ev.from), b = peers.get(ev.to); if (a && b) hiFive(a, b); }
      if (ev.t === 'smove') { const r = peers.get(ev.from); const i = +ev.i; if (r && r.walker) { if (i === 1) r.walker.start('spin', 0.9); if (i >= 2) { api.heartsBurst(r, 8); r.walker.hop(420); } if (i === 3) { r.el.classList.add('sparkle'); setTimeout(() => r.el.classList.remove('sparkle'), 2600); } } }
      if (ev.t === 'hold') { const r = peers.get(ev.from); const to = ev.to === me.id ? me : peers.get(ev.to); if (r && r.walker) r.walker.followLead(to && to.walker && ev.on ? to.walker : null); if (r) r.el.classList.toggle('holding', !!ev.on); }
    }
    function hiFive(a, b) {
      if (!a || !b || !a.walker || !b.walker) return;
      const mid = (a.walker.x + b.walker.x) / 2, w = a.walker.width();
      a.walker.runTo(mid - w * 0.55, () => { a.walker.dir = 1; a.walker.hop(380); });
      b.walker.runTo(mid + w * 0.55, () => {
        b.walker.dir = -1; b.walker.hop(380);
        setTimeout(() => { api.heartsBurst(a, 4); api.heartsBurst(b, 4); bubble(a, '짝!', 1200); api.sfx('pop'); }, 260);
      });
    }
    function doHiFive(id) { const r = peers.get(id); if (!r) return; if (window.EB_AWAY && window.EB_AWAY(id)) return; api.emit({ t: 'hifive', to: id }); hiFive(me, r); }
    let holding = null;
    function toggleHold(id) {
      const r = peers.get(id); if (!r || !me.walker) return;
      if (holding !== id && window.EB_AWAY && window.EB_AWAY(id)) return;
      if (holding === id) { holding = null; me.walker.followLead(null); me.el.classList.remove('holding'); api.emit({ t: 'hold', to: id, on: 0 }); api.toast('손을 놓았어요', 1400); return; }
      holding = id; me.walker.followLead(r.walker); me.el.classList.add('holding');
      api.emit({ t: 'hold', to: id, on: 1 });
      bubble(me, '같이 가자!', 1600);
    }

    // =============== 출석 도장 ===============
    let att = load('eb_att', null) || { last: '', streak: 0, total: 0, shield: 1, shieldWeek: '', got: [] };
    function stamp() {
      const today = dayKey(Date.now());
      if (att.last === today) return;
      const wk = ACH().weekId();
      if (att.shieldWeek !== wk) { att.shield = 1; att.shieldWeek = wk; }   // 매주 보호권 1장
      const y1 = dayKey(Date.now() - 86400000), y2 = dayKey(Date.now() - 2 * 86400000);
      let msg = '';
      if (att.last === y1) att.streak += 1;
      else if (att.last === y2 && att.shield > 0) { att.shield -= 1; att.streak += 1; msg = ' (어제 빠졌지만 보호권을 써서 이어졌어요)'; }
      else att.streak = 1;
      att.last = today; att.total += 1;
      store('eb_att', att);
      api.addHearts(Math.min(5, 1 + Math.floor(att.streak / 3)), '출석 ' + att.streak + '일째');
      setTimeout(() => sysLog('출석 도장 꾹! 연속 ' + att.streak + '일째' + msg, true), 1500);
      STAMP_REWARDS.forEach(([n, k]) => {
        if (att.streak >= n && !att.got.includes(k)) {
          att.got.push(k); store('eb_att', att);
          api.grantAcc(k);
          setTimeout(() => { sysLog('연속 출석 ' + n + '일 보상: "' + S().ACC[k].label + '"을(를) 받았어요! 꾸미기에서 달 수 있어요.', true); api.sfx('unlock'); }, 2500);
        }
      });
    }

    // =============== 화면 ===============
    function renderGrow() {
      const box = $('growCard'); if (!box) return;
      const xp = Math.round(ACH().get('xp')), s = myStage;
      const next = STAGES[s + 1], cur = STAGES[s][0];
      const pct = next ? Math.min(100, Math.round((xp - cur) / (next[0] - cur) * 100)) : 100;
      const nextReward = STAMP_REWARDS.find(([n, k]) => !att.got.includes(k));
      box.innerHTML = '<div class="gc-top"><span class="av">' + api.avatar(me.animal) + '</span><div class="gc-t"><b>' + esc(me.name) + ' · ' + STAGES[s][1] + '</b><span class="sub">' +
        (next ? '다음 단계 "' + next[1] + '"까지 ' + (next[0] - xp) + ' 경험치' : '최고 단계예요!') + '</span></div></div>' +
        '<span class="bar"><i style="width:' + pct + '%"></i></span>' +
        '<div class="gc-moves">' + STAGE_MOVES.slice(1).map((m, i) => '<button type="button" class="btn sm" data-mv="' + (i + 1) + '"' + (i + 1 > s ? ' disabled title="' + STAGES[i + 1][1] + ' 단계에서 열려요"' : '') + '>' + m + '</button>').join('') + '</div>' +
        (myStage > 0 ? '<div class="gc-pick"><span class="sub">보이는 모습</span>' + STAGES.slice(0, myStage + 1).map(([, l], i) => '<button type="button" class="chip' + (shown() === i ? ' on' : '') + '" data-show="' + i + '">' + l + '</button>').join('') + '</div>' : '') +
        (me.animal === 'sunmu' ? '<div class="skins"><span class="sub">순무 특별 스킨</span><div class="skinrow">' + [['', '기본 순무', 0]].concat(Object.entries(S().SKINS).map(([k, v]) => [k, v.label, v.price])).map(([k, l, pr]) => {
          const has = owns(k), on = mySkin === k, tr = k && trialOn(k) && !skinsOwned.includes(k);
          const bx = k && S().SKINS[k].box;
          return '<button type="button" class="skinb' + (on ? ' on' : '') + (bx ? ' boxonly' : '') + '" data-skin="' + k + '"><span class="ic">' + S().frames('sunmu', 2, '', k).idle + '</span><b>' + l + '</b><em>' + (tr ? '체험 ' + Math.max(1, Math.ceil((trial.until - Date.now()) / 60000)) + '분 남음' : on ? '입는 중' : has ? '입기' : bx ? '상자 전용' : S().SKINS[k].event ? '12월 이벤트' : pr + '하트') + '</em></button>';
        }).join('') + '</div></div>' : '') +
        '<div class="stamp"><b>출석 연속 ' + att.streak + '일</b><span class="sub">보호권 ' + att.shield + '장 · 총 ' + att.total + '일' + (nextReward ? ' · ' + nextReward[0] + '일째 "' + S().ACC[nextReward[1]].label.replace(/ \(.*\)/, '') + '"' : '') + '</span>' +
        '<div class="dots">' + Array.from({ length: 7 }, (_, i) => '<i class="' + (i < (att.streak % 7 || (att.streak ? 7 : 0)) ? 'on' : '') + '"></i>').join('') + '</div></div>';
      box.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.skin;
        if (k && !owns(k) && S().SKINS[k].event) { api.toast('크리스마스 이벤트(오늘 탭 → 시즌 이벤트)에서 눈송이로 바꿀 수 있어요', 2600); return; }
        if (k && !owns(k) && S().SKINS[k].box) { api.toast('랜덤 상자에서만 나오는 스킨이에요 (시장 탭)', 2200); return; }
        if (k && !owns(k)) { const pr = S().SKINS[k].price; if (!api.spendHearts(pr)) { api.toast('하트가 ' + pr + '개 필요해요', 1600); return; } skinsOwned.push(k); store('eb_skins', skinsOwned); sysLog('"' + S().SKINS[k].label + '" 스킨을 얻었어요!', true); api.sfx('unlock'); api.heartsBurst(me, 14); }
        mySkin = k; store('eb_skin', mySkin); api.setExtra({ skin: mySkin }); applyStages(); renderGrow();
      }));
      box.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.show; showStg = i === myStage ? null : i; store('eb_showstg', showStg); api.setExtra({ stg: shown() }); applyStages(); renderGrow(); }));
      box.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => stageMove(+b.dataset.mv)));
    }
    function bondHtml(id) {
      const p = bonds[id] || 0, lv = bondLv(p);
      const nx = BOND_NEED[lv + 1];
      return '<span class="bond" title="우정 ' + Math.floor(p) + (nx ? ' / ' + nx : '') + '"><i class="lv">Lv.' + lv + '</i><span class="bar"><i style="width:' + (nx ? Math.round((p - BOND_NEED[lv]) / (nx - BOND_NEED[lv]) * 100) : 100) + '%"></i></span></span>' +
        (peers.has(id) && lv >= 3 ? '<button type="button" class="btn sm" data-hi="' + esc(id) + '">하이파이브</button>' : '') +
        (peers.has(id) && lv >= 5 ? '<button type="button" class="btn sm" data-hold="' + esc(id) + '">' + (holding === id ? '손 놓기' : '손잡기') + '</button>' : '');
    }
    // 친구 탭 목록에 우정 정보 끼워 넣기
    function decorateFriends() {
      const ul = $('friendList'); if (!ul) return;
      ul.querySelectorAll('li[data-id]').forEach((li) => {
        const id = li.dataset.id; if (!id || li.querySelector('.bondrow')) return;
        const row = document.createElement('div'); row.className = 'bondrow'; row.innerHTML = bondHtml(id);
        li.appendChild(row);
      });
      ul.querySelectorAll('[data-hi]').forEach((b) => b.addEventListener('click', () => doHiFive(b.dataset.hi)));
      ul.querySelectorAll('[data-hold]').forEach((b) => b.addEventListener('click', () => { toggleHold(b.dataset.hold); decorateFriends(); }));
    }
    function onTab(name) {
      if (name === 'deco') renderGrow();
      if (name === 'friends') setTimeout(decorateFriends, 0);
    }
    function onPresence(rec, p) { rec.grow = { stg: Math.max(0, Math.min(3, +p.stg || 0)), skin: S().SKINS[p.skin] ? p.skin : '' }; applyStages(); }

    stamp();
    api.setExtra({ stg: shown(), skin: mySkin });
    setTimeout(applyStages, 500);
    setInterval(() => { stamp(); applyStages(); }, 60000);

    function grantSkin(k) { if (!skinsOwned.includes(k)) { skinsOwned.push(k); store('eb_skins', skinsOwned); } }
    return { bond, onEmit, onReceive, onPresence, onTab, applyStages, stageMove, grantSkin, grantTrial, hasSkin: (k) => skinsOwned.includes(k), bondLv: (id) => bondLv(bonds[id] || 0), get stage() { return myStage; }, get stageName() { return STAGES[myStage][1]; }, att: () => att };
  }

  root.EB_GROW = { init };
})(typeof window !== 'undefined' ? window : globalThis);
