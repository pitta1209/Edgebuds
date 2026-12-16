// 게임 대기실: 10초 동안 "참여"를 누른 사람만 같이 해요. 인원이 모자라면 시작하지 않아요.
(function (root) {
  const WAIT = 10000;
  const NAMES = { champ: '경마 챔피언십', star: '별 잡기', snow: '눈싸움 대전', dodge: '메테오 피하기', rps: '가위바위보', hide: '숨바꼭질', race: '달리기 경주', word: '끝말잇기', kung: '쿵쿵따', rev: '앞말잇기', quiz: '초성 퀴즈', base: '숫자 야구', bingo: '빙고', liar: '라이어 게임', react: '반응속도', updown: '업다운', type: '타자 경주', nunchi: '눈치게임', bomb: '폭탄 돌리기', math: '암산 대결', dice: '주사위 대결', cbj: '블랙잭 테이블', croul: '같이 룰렛', crace: '같이 동물 경주' };
  const MIN = { champ: 2, cbj: 2, croul: 2, crace: 2, liar: 3, nunchi: 3, bomb: 2, snow: 2, rps: 2, hide: 2, word: 2, kung: 2, rev: 2 };
  const minOf = (k) => MIN[k] || 1;

  function init(api, launch) {
    const { me, peers, esc } = api;
    let L = null; // { lid, g, host, until, ids:Set, joined, el, timer, tick }
    const rid = () => Math.random().toString(36).slice(2, 10);
    const nameOf = (id) => (id === me.id ? me.name : (peers.get(id) && peers.get(id).name) || '친구');
    const animalOf = (id) => (id === me.id ? me.animal : (peers.get(id) && peers.get(id).animal) || 'tofu');
    const CAS = (k) => k === 'cbj' || k === 'croul' || k === 'crace';
    const noTicket = () => !!(L && CAS(L.g) && api.casino && api.casino.tickets() <= 0);
    const studying = () => !!(me.extra && +me.extra.study > Date.now());

    function close() { if (!L) return; clearTimeout(L.timer); clearInterval(L.tick); if (L.el) L.el.remove(); L = null; api.dragging(false); }

    function draw() {
      if (!L) return;
      if (!L.el) { L.el = document.createElement('div'); L.el.className = 'lobby'; document.body.appendChild(L.el); }
      // 1.20: 내 캐릭터 바로 위에 띄워요 (눈에 잘 띄게)
      try { const r = me.el && me.el.getBoundingClientRect(); if (r && r.width) { const w = 320; L.el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; L.el.style.right = 'auto'; L.el.style.top = Math.max(8, r.top - 110) + 'px'; L.el.style.bottom = 'auto'; } } catch (e) { /* 무시 */ }
      const left = Math.max(0, Math.ceil((L.until - Date.now()) / 1000)), host = L.host === me.id, ids = Array.from(L.ids), need = minOf(L.g);
      L.el.innerHTML = '<div class="lring" style="--p:' + (left / 10) + '"><b>' + left + '</b></div>' +
        '<div class="linfo"><span class="sub">' + esc(nameOf(L.host)) + '님이 열었어요</span><b>' + NAMES[L.g] + '</b>' +
        '<div class="lwho">' + ids.map((id) => '<span class="av" title="' + esc(nameOf(id)) + '">' + api.avatar(animalOf(id)) + '</span>').join('') + '<span class="sub">' + ids.length + '명 참여' + (need > 1 ? ' · ' + need + '명부터 시작' : '') + '</span></div></div>' +
        (host ? '<button type="button" class="btn sm ghost" data-x>취소</button>' : noTicket() && !L.joined ? '<button type="button" class="btn sm" disabled>🎟 티켓 없음</button>' : '<button type="button" class="btn sm ' + (L.joined ? '' : 'primary') + '" data-j>' + (L.joined ? '참여 취소' : '참여') + '</button>');
      const j = L.el.querySelector('[data-j]'); if (j) j.addEventListener('click', () => { if (!L) return; if (!L.joined && noTicket()) { api.toast('오늘 도박장 티켓을 다 써서 참여할 수 없어요', 2000); return; } L.joined = !L.joined; api.emit({ t: 'lobby', a: 'join', lid: L.lid, on: L.joined }); if (L.joined) L.ids.add(me.id); else L.ids.delete(me.id); draw(); });
      const x = L.el.querySelector('[data-x]'); if (x) x.addEventListener('click', () => { if (!L) return; api.emit({ t: 'lobby', a: 'cancel', lid: L.lid }); api.toast('게임을 취소했어요', 1400); close(); });
    }
    function startTicker() { L.tick = setInterval(draw, 250); draw(); }

    // 내가 게임을 열 때
    function open(kind) {
      if (L) { api.toast('이미 모집 중인 게임이 있어요', 1600); return; }
      L = { lid: rid(), g: kind, host: me.id, until: Date.now() + WAIT, ids: new Set([me.id]), joined: true };
      api.emit({ t: 'lobby', a: 'open', lid: L.lid, g: kind, hostName: me.name });
      api.toast(NAMES[kind] + ' 참가자를 10초 동안 모아요', 2000);
      startTicker();
      L.timer = setTimeout(finish, WAIT);
    }
    function finish() {
      if (!L || L.host !== me.id) return;
      const ids = Array.from(L.ids).filter((id) => id === me.id || peers.has(id)), need = minOf(L.g), g = L.g, lid = L.lid;
      if (ids.length < need) {
        api.emit({ t: 'lobby', a: 'fail', lid, n: ids.length, need });
        api.toast(NAMES[g] + '은(는) ' + need + '명이 필요한데 ' + ids.length + '명만 모여서 시작하지 못했어요', 3000);
        close(); return;
      }
      api.emit({ t: 'lobby', a: 'go', lid, ids });
      close();
      if (api.onGameGo) api.onGameGo(ids);
      launch(g, ids);
    }

    function onEvent(ev) {
      if (ev.a === 'open') {
        if (!NAMES[ev.g] || L || api.busy() || studying() || api.dnd) return;
        L = { lid: ev.lid, g: ev.g, host: ev.from, until: Date.now() + WAIT, ids: new Set([ev.from]), joined: false };
        startTicker();
        api.sfx && api.sfx('msg');
        L.timer = setTimeout(() => { if (L && L.lid === ev.lid) close(); }, WAIT + 4000);
        return;
      }
      if (!L || ev.lid !== L.lid) return;
      if (ev.a === 'join') {
        if (ev.on) L.ids.add(ev.from); else L.ids.delete(ev.from);
        if (L.host === me.id) api.emit({ t: 'lobby', a: 'who', lid: L.lid, ids: Array.from(L.ids) });
        draw();
      } else if (ev.a === 'who' && ev.from === L.host && Array.isArray(ev.ids)) {
        L.ids = new Set(ev.ids.map(String)); if (L.joined) L.ids.add(me.id); draw();
      } else if (ev.a === 'go' && ev.from === L.host) {
        const inIt = Array.isArray(ev.ids) && ev.ids.includes(me.id);
        if (inIt && api.onGameGo) api.onGameGo(ev.ids);
        if (!inIt) api.toast(NAMES[L.g] + '이(가) 참여한 친구들끼리 시작했어요', 2000);
        close();
      } else if (ev.a === 'fail' && ev.from === L.host) {
        if (L.joined) api.toast('인원이 모자라서 ' + NAMES[L.g] + '이(가) 시작되지 않았어요 (' + (+ev.n || 0) + '/' + (+ev.need || 2) + '명)', 2600);
        close();
      } else if (ev.a === 'cancel' && ev.from === L.host) { close(); }
    }
    return { open, onEvent, get active() { return !!L; } };
  }
  root.EB_LOBBY = { init, MIN };
})(typeof window !== 'undefined' ? window : globalThis);
