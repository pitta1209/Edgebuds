// 매일 할 거리: 오늘의 미션 3개와 상자, 달마다 바뀌는 시즌 이벤트
(function (root) {
  const S = () => root.EB_SPRITES;
  const ACH = () => root.EB_ACH;
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const monthKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); };
  const POOL = [
    ['친구 쓰다듬기 3번', 'pet', 3], ['공부 25분', 'studyMin', 25], ['공부 50분', 'studyMin', 50], ['끝말잇기 1판', 'g_word', 1],
    ['게임 2판 하기', 'games', 2], ['게임 1번 이기기', 'wins', 1], ['메시지 5개 보내기', 'msg', 5], ['할 일 2개 끝내기', 'todo', 2],
    ['친구 안아주기', 'hug', 1], ['친구한테 5번 던지기', 'throw', 5], ['그림 쪽지 보내기', 'doodle', 1], ['물고기 1마리 낚기', 'fish', 1],
    ['감정 표현 3번', 'emote', 3], ['초성 퀴즈 1판', 'g_quiz', 1], ['콕 찌르기 3번', 'poke', 3], ['라이어 게임 1판', 'g_liar', 1]
  ];
  // 달마다 바뀌는 시즌. 새 달을 넣으려면 여기에 한 줄 추가하면 돼요.
  const SEASONS = {
    12: { name: '크리스마스 겨울 왕국', unit: '눈송이', desc: '선물 상자를 열고 친구와 선물을 주고받아 눈송이를 모아요. 루돌프 순무, 루돌프 캐릭터, 크리스마스 마을 배경까지!', acc: { earmuff: 40 }, char: ['snowman', 120], chars: [['reindeer', 90]], skins: [['rudolph', 150]], bds: [['xmas', 110]] },
    1: { name: '새해 복 축제', unit: '엽전', desc: '1월에만 얻을 수 있는 색동 고름, 방패연, 복주머니!', acc: { hanbok: 40 } },
    2: { name: '초콜릿 데이', unit: '초콜릿', desc: '2월에만 얻을 수 있는 하트 머리핀, 하트 풍선, 초콜릿 상자!', acc: { choco: 40 } }
  };

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;

    // =============== 시즌 ===============
    let sp = load('eb_sp', null) || { m: '', pts: 0 };
    if (sp.m !== monthKey()) sp = { m: monthKey(), pts: 0 };
    const cur = () => SEASONS[new Date().getMonth() + 1] || null;
    function addSp(n, why) { if (!cur()) return; sp.pts += n; store('eb_sp', sp); if (why) api.toast(cur().unit + ' +' + n + ' · ' + why, 1600); renderSeason(); }
    const season = () => { const c = cur(); if (!c) return null; return { name: c.name, unit: c.unit, pts: sp.pts, spend: (n) => { if (sp.pts < n) return false; sp.pts -= n; store('eb_sp', sp); renderSeason(); return true; } }; };
    function renderSeason() {
      const box = $('seasonBox'); if (!box) return;
      const c = cur();
      if (!c) { box.innerHTML = '<p class="sub">이번 달은 시즌 이벤트가 없어요.</p>'; return; }
      const owned = load('eb_owned', []) || [], un = load('eb_unlocked', []) || [];
      const d = new Date(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      let h = '<div class="sea-top"><b>' + esc(c.name) + '</b><span class="sp">' + c.unit + ' ' + sp.pts + '</span></div><p class="sub">' + esc(c.desc) + ' · ' + (last - d.getDate()) + '일 남음</p><div class="sea-shop">';
      Object.entries(c.acc || {}).forEach(([k, n]) => { const has = owned.includes(k); h += '<button type="button" data-acc="' + k + '"' + (has ? ' disabled' : '') + '><span class="ic">' + S().sprite(S().ACC[k].rows, S().ACC_PAL, 3) + '</span><span class="nm3">' + S().ACC[k].label.replace(/ \(.*\)/, '') + '</span><span class="pr">' + (has ? '받음' : n + ' ' + c.unit) + '</span></button>'; });
      if (c.char) { const [k, n] = c.char; const has = un.includes(k); h += '<button type="button" data-char="' + k + '"' + (has ? ' disabled' : '') + '><span class="ic">' + api.avatar(k) + '</span><span class="nm3">' + S().ANIMALS[k].label + ' 캐릭터</span><span class="pr">' + (has ? '받음' : n + ' ' + c.unit) + '</span></button>'; }
      (c.chars || []).forEach(([k, n]) => { const has = un.includes(k); h += '<button type="button" data-char2="' + k + '" data-n="' + n + '"' + (has ? ' disabled' : '') + '><span class="ic">' + api.avatar(k) + '</span><span class="nm3">' + S().ANIMALS[k].label + ' 캐릭터</span><span class="pr">' + (has ? '가짐' : n + ' ' + c.unit) + '</span></button>'; });
      (c.skins || []).forEach(([k, n]) => { const has = api.hasSkin && api.hasSkin(k); h += '<button type="button" data-skin="' + k + '" data-n="' + n + '"' + (has ? ' disabled' : '') + '><span class="ic">' + S().frames('sunmu', 2, '', k).idle + '</span><span class="nm3">' + S().SKINS[k].label + ' 스킨</span><span class="pr">' + (has ? '가짐' : n + ' ' + c.unit) + '</span></button>'; });
      (c.bds || []).forEach(([k, n]) => { const has = api.hasBackdrop && api.hasBackdrop(k); h += '<button type="button" data-bd="' + k + '" data-n="' + n + '"' + (has ? ' disabled' : '') + '><span class="ic bdic">🎄</span><span class="nm3">' + S().BACKDROPS[k][0].replace(/ \(.*\)/, '') + ' 배경</span><span class="pr">' + (has ? '가짐' : n + ' ' + c.unit) + '</span></button>'; });
      h += '</div><p class="sub">한정 가구는 방 탭 "이번 달 한정"에 있어요. ' + c.unit + '는 오늘의 미션과 게임으로 모아요.</p>';
      box.innerHTML = h;
      box.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.acc, n = c.acc[k];
        if (!season().spend(n)) { api.toast(c.unit + '가 ' + (n - sp.pts) + '개 더 필요해요', 1800); return; }
        api.grantAcc(k); sysLog('시즌 한정 "' + S().ACC[k].label + '"을(를) 얻었어요! 나 탭에서 달 수 있어요.', true); api.sfx('unlock'); renderSeason();
      }));
      const buy = (sel, fn) => box.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.n; if (!season().spend(n)) { api.toast(c.unit + '가 ' + (n - sp.pts) + '개 더 필요해요', 1800); return; } fn(b); api.sfx && api.sfx('unlock'); renderSeason(); }));
      buy('[data-char2]', (b) => api.unlock(b.dataset.char2, S().ANIMALS[b.dataset.char2].label));
      buy('[data-skin]', (b) => { api.grantSkin(b.dataset.skin); sysLog('"' + S().SKINS[b.dataset.skin].label + '" 스킨을 얻었어요! 순무 캐릭터의 꾸미기 → 캐릭터에서 입을 수 있어요', true); });
      buy('[data-bd]', (b) => { api.grantBackdrop(b.dataset.bd); sysLog('"' + S().BACKDROPS[b.dataset.bd][0] + '" 배경을 얻었어요! 꾸미기 → 방에서 바꿀 수 있어요', true); });
      box.querySelectorAll('[data-char]').forEach((b) => b.addEventListener('click', () => {
        const [k, n] = c.char;
        if (!season().spend(n)) { api.toast(c.unit + '가 ' + (n - sp.pts) + '개 더 필요해요', 1800); return; }
        api.unlock(k, S().ANIMALS[k].label); renderSeason();
      }));
    }

    // =============== 오늘의 미션 ===============
    let day = load('eb_daily', null);
    function newDay() {
      const idx = POOL.map((_, i) => i).sort(() => Math.random() - 0.5);
      const pick = []; const used = new Set();
      for (const i of idx) { if (pick.length >= 3) break; if (used.has(POOL[i][1])) continue; used.add(POOL[i][1]); pick.push(i); }
      const base = {}; pick.forEach((i) => { base[POOL[i][1]] = ACH().get(POOL[i][1]); });
      day = { d: dayKey(), ids: pick, base, done: [], box: false };
      store('eb_daily', day);
    }
    if (!day || day.d !== dayKey()) newDay();
    const prog = (i) => { const [, st, n] = POOL[i]; return Math.min(n, Math.max(0, ACH().get(st) - (day.base[st] || 0))); };
    function check() {
      if (day.d !== dayKey()) { newDay(); renderMissions(); }
      let ch = false;
      day.ids.forEach((i) => { if (!day.done.includes(i) && prog(i) >= POOL[i][2]) { day.done.push(i); ch = true; api.toast('미션 완료: ' + POOL[i][0] + ' · 패스 경험치 +40', 2000); addSp(5); if (api.pass) api.pass.addPass(40); api.sfx('pop'); } });
      if (ch) { store('eb_daily', day); renderMissions(); updateDot(); }
    }
    function openBox() {
      if (day.box || day.done.length < 3) return;
      day.box = true; store('eb_daily', day);
      const hearts = 10 + Math.floor(Math.random() * 16);
      api.addHearts(hearts, '오늘의 상자');
      addSp(15);
      let extra = '';
      if (Math.random() < 0.25 && api.grantFurni) {
        const F = S().FURNI, own = load('eb_furni', {}) || {};
        const cand = Object.keys(F).filter((k) => F[k].price > 0 && F[k].price <= 30 && !F[k].legend && F[k].cat !== 'season' && !own[k]);
        if (cand.length) { const k = cand[Math.floor(Math.random() * cand.length)]; api.grantFurni(k); extra = ' + 가구 "' + F[k].label + '"'; }
      }
      api.heartsBurst(me, 14); api.sfx('win');
      sysLog('오늘의 상자를 열었어요! 하트 ' + hearts + '개' + (cur() ? ' + ' + cur().unit + ' 15개' : '') + extra, true);
      renderMissions(); updateDot();
    }
    function renderMissions() {
      const box = $('missionBox'); if (!box) return;
      const all3 = day.done.length >= 3;
      box.innerHTML = '<ul class="mis">' + day.ids.map((i) => { const [l, , n] = POOL[i], p = prog(i), ok = day.done.includes(i);
        return '<li class="' + (ok ? 'ok' : '') + '"><span class="ck">' + (ok ? '✓' : '') + '</span><span class="ml">' + l + '</span><span class="bar"><i style="width:' + Math.round(p / n * 100) + '%"></i></span><em>' + p + '/' + n + '</em></li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn ' + (all3 && !day.box ? 'primary' : '') + ' wide" id="boxBtn"' + (all3 && !day.box ? '' : ' disabled') + '>' + (day.box ? '오늘 상자는 열었어요 · 내일 새 미션' : all3 ? '상자 열기!' : '3개 다 하면 상자를 열 수 있어요') + '</button>';
      $('boxBtn').addEventListener('click', openBox);
    }
    // 할 일 탭 버튼에 빨간 점 (상자 열 수 있을 때)
    function updateDot() { const t = document.querySelector('.tabs [data-tab=home]'); if (t) t.classList.toggle('dot', day.done.length >= 3 && !day.box); }

    setInterval(check, 4000);
    setTimeout(() => { check(); updateDot(); }, 1500);
    function onTab(name) { if (name === 'todo') { check(); renderMissions(); renderSeason(); } }
    function onGame() { addSp(2); }
    return { onTab, season, onGame, addSp };
  }

  root.EB_DAILY = { init };
})(typeof window !== 'undefined' ? window : globalThis);
