// 미니게임 더: 눈싸움 대전, 메테오 피하기, 가위바위보
// 게임을 연 사람(호스트)이 시작·끝·판정을 알리고, 모두 같은 순서로 같은 일을 보여줘요.
(function (root) {
  const S = () => root.EB_SPRITES;
  const rid = () => Math.random().toString(36).slice(2, 10);
  const NAMES = { snow: '눈싸움 대전', dodge: '메테오 피하기', rps: '가위바위보' };

  function init(api) {
    const { me, peers, $, esc } = api;
    const host = $('game');
    const board = document.createElement('div');
    board.className = 'g-board g2'; board.hidden = true; board.setAttribute('role', 'status');
    board.innerHTML = '<div class="g-top"><b class="g2t"></b><span class="g-round g2s"></span><button type="button" class="g-x" aria-label="게임 닫기">✕</button></div><div class="g2body"></div>';
    host.appendChild(board);
    const $t = board.querySelector('.g2t'), $s = board.querySelector('.g2s'), $b = board.querySelector('.g2body');
    board.querySelector('.g-x').addEventListener('click', () => quit());

    let g = null;          // 지금 게임 상태
    let tick = null;
    const recOf = (id) => (id === me.id ? me : peers.get(id));
    const nameOf = (id) => (id === me.id ? '나' : (peers.get(id) && peers.get(id).name) || (g && g.names && g.names[id]) || '친구');
    const animalOf = (id) => { const r = recOf(id); return r ? r.animal : 'tofu'; };
    const isHost = () => g && g.host === me.id;
    const everyone = () => [me.id].concat(Array.from(peers.keys()));
    const send = (ev) => { const e = Object.assign({ t: 'game', g: g ? g.g : ev.g, gid: g ? g.gid : ev.gid }, ev); api.emit(e); onEvent(Object.assign({ from: me.id }, e)); };

    function open(title) { $t.textContent = title; board.hidden = false; }
    function close() {
      clearInterval(tick); tick = null;
      if (g) {
        clearTimeout(g.timer); clearTimeout(g.mtT);
        everyone().forEach((id) => { const r = recOf(id); if (r && r.el) { r.el.classList.remove('teamA', 'teamB', 'ko'); if (r.walker && (r.walker.act === 'sad' || r.walker.act === 'nap')) r.walker.start('idle', 1); } });
      }
      api.setStill(false);
      g = null; board.hidden = true;
    }
    function quit() {
      if (g && g.g === 'dodge' && g.alive[me.id]) send({ a: 'out' });
      close();
    }

    // ---------- 시작 (호스트) ----------
    function start(kind) {
      if (g || api.busy()) { api.toast('이미 게임이 진행 중이에요'); return; }
      const ids = everyone();
      if ((kind === 'snow' || kind === 'rps') && ids.length < 2) { api.toast('친구가 1명 이상 접속해 있어야 해요', 2200); return; }
      const names = {}; ids.forEach((id) => { names[id] = id === me.id ? me.name : nameOf(id); });
      const base = { t: 'game', g: kind, gid: rid(), a: 'start', host: me.id, ids, names };
      if (kind === 'snow') {
        const sorted = ids.slice().sort(() => Math.random() - 0.5);
        base.teams = {}; sorted.forEach((id, i) => { base.teams[id] = i % 2 ? 'B' : 'A'; });
        base.dur = 60;
      }
      if (kind === 'dodge') base.dur = 40;
      api.emit(base);
      onEvent(Object.assign({ from: me.id }, base));
    }

    // ---------- 받은 이벤트 ----------
    function onEvent(ev) {
      if (ev.t !== 'game' || !NAMES[ev.g]) return false;
      if (ev.a === 'start') {
        if (g || api.busy()) return true;
        g = { g: ev.g, gid: ev.gid, host: ev.host, ids: ev.ids || [], names: ev.names || {}, t0: Date.now(), dur: ev.dur || 0 };
        if (ev.g === 'snow') startSnow(ev);
        if (ev.g === 'dodge') startDodge(ev);
        if (ev.g === 'rps') startRps(ev);
        api.played();
        return true;
      }
      if (!g || ev.gid !== g.gid) return true;
      if (g.g === 'snow') snowEvent(ev);
      if (g.g === 'dodge') dodgeEvent(ev);
      if (g.g === 'rps') rpsEvent(ev);
      return true;
    }

    function timerText() { const left = Math.max(0, Math.ceil((g.t0 + g.dur * 1000 - Date.now()) / 1000)); $s.textContent = left + '초 남음'; return left; }

    function finish(winnerIds, text) {
      const won = winnerIds.includes(me.id);
      api.toast(text, 3800);
      winnerIds.forEach((id) => { const r = recOf(id); if (r && r.walker) { r.walker.start('dance', 3); } });
      if (won) api.addHearts(5, NAMES[g.g] + ' 우승');
      const kind = g.g;
      if (won && kind === 'snow') api.unlock('snowman', '눈사람');
      if (won && kind === 'dodge') api.unlock('dragon', '꼬마 용');
      const gid = g.gid;
      setTimeout(() => { if (g && g.gid === gid) close(); }, 4500);
    }

    // =============== 눈싸움 대전 ===============
    function startSnow(ev) {
      g.teams = ev.teams || {}; g.hp = {}; g.cool = 0;
      g.ids.forEach((id) => { g.hp[id] = 3; const r = recOf(id); if (r && r.el) r.el.classList.add(g.teams[id] === 'A' ? 'teamA' : 'teamB'); });
      open('눈싸움 대전');
      api.toast('상대 팀 친구를 누르면 눈덩이를 던져요! 3번 맞으면 탈락', 3200);
      renderSnow();
      tick = setInterval(() => { renderSnowTime(); }, 500);
      if (isHost()) g.timer = setTimeout(() => snowTimeUp(), g.dur * 1000);
    }
    function renderSnowTime() { if (g && g.g === 'snow' && !g.over) timerText(); }
    function renderSnow() {
      const team = (t) => g.ids.filter((id) => g.teams[id] === t).map((id) =>
        '<li class="' + (id === me.id ? 'mine' : '') + (g.hp[id] <= 0 ? ' out' : '') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + '</span><span class="hp">' +
        [0, 1, 2].map((i) => '<i class="' + (i < g.hp[id] ? 'on' : '') + '"></i>').join('') + '</span></li>').join('');
      $b.innerHTML = '<div class="teams"><div class="tm A"><b>빨강 팀</b><ol class="g-list">' + team('A') + '</ol></div><div class="tm B"><b>파랑 팀</b><ol class="g-list">' + team('B') + '</ol></div></div>';
      renderSnowTime();
    }
    function snowClick(rec) {
      if (!g || g.g !== 'snow' || g.over) return false;
      if (!(rec.id in g.hp)) return false;
      if (g.teams[rec.id] === g.teams[me.id]) { api.toast('같은 팀이에요!', 1200); return true; }
      if (g.hp[me.id] <= 0) { api.toast('탈락해서 던질 수 없어요', 1400); return true; }
      if (g.hp[rec.id] <= 0) return true;
      const now = Date.now(); if (now - g.cool < 700) return true;
      g.cool = now;
      send({ a: 'hit', to: rec.id });
      return true;
    }
    function snowEvent(ev) {
      if (ev.a === 'hit') {
        const from = recOf(ev.from), to = recOf(ev.to);
        if (!(ev.to in g.hp) || g.hp[ev.to] <= 0 || g.hp[ev.from] <= 0) return;
        if (from && to) api.animateThrow(from, to, 'snow');
        setTimeout(() => {
          if (!g || g.g !== 'snow') return;
          g.hp[ev.to] = Math.max(0, g.hp[ev.to] - 1);
          if (to && to.walker) to.walker.hit(from && from.walker && from.walker.x > to.walker.x);
          if (g.hp[ev.to] === 0 && to) { if (to.el) to.el.classList.add('ko'); setTimeout(() => { if (to.walker) to.walker.start('sad', 1e9); }, 900); api.bubble(to, '으앙', 1800); }
          renderSnow();
          if (isHost() && !g.over) {
            const aliveA = g.ids.some((id) => g.teams[id] === 'A' && g.hp[id] > 0), aliveB = g.ids.some((id) => g.teams[id] === 'B' && g.hp[id] > 0);
            if (!aliveA || !aliveB) send({ a: 'end', win: aliveA ? 'A' : 'B' });
          }
        }, 650);
      }
      if (ev.a === 'end') {
        g.over = true; clearTimeout(g.timer);
        const win = ev.win;
        const ids = win ? g.ids.filter((id) => g.teams[id] === win) : [];
        $s.textContent = '끝';
        finish(ids, win ? (win === 'A' ? '빨강 팀' : '파랑 팀') + ' 승리!' : '무승부!');
      }
    }
    function snowTimeUp() {
      if (!g || g.g !== 'snow' || g.over) return;
      const sum = (t) => g.ids.filter((id) => g.teams[id] === t).reduce((s, id) => s + g.hp[id], 0);
      const a = sum('A'), b = sum('B');
      send({ a: 'end', win: a === b ? null : (a > b ? 'A' : 'B') });
    }

    // =============== 메테오 피하기 ===============
    function startDodge() {
      g.alive = {}; g.ids.forEach((id) => { g.alive[id] = true; });
      open('메테오 피하기');
      api.toast('떨어지는 메테오를 피하세요! 내 캐릭터를 끌거나 ← → 키로 움직여요', 3500);
      api.setStill(true);
      api.focus();
      renderDodge();
      tick = setInterval(() => { if (g && g.g === 'dodge' && !g.over) timerText(); }, 500);
      if (isHost()) {
        let gap = 1100, n = 0;
        const next = () => {
          if (!g || g.g !== 'dodge' || g.over) return;
          if (Date.now() - g.t0 > g.dur * 1000) { send({ a: 'end', win: g.ids.filter((id) => g.alive[id]) }); return; }
          const count = Math.random() < Math.min(0.5, n / 40) ? 2 : 1;
          for (let i = 0; i < count; i++) send({ a: 'mt', fx: 0.04 + Math.random() * 0.92, n: n++ });
          gap = Math.max(420, gap * 0.96);
          g.mtT = setTimeout(next, gap);
        };
        g.mtT = setTimeout(next, 1800);
      }
    }
    function renderDodge() {
      $b.innerHTML = '<ol class="g-list">' + g.ids.map((id) => '<li class="' + (id === me.id ? 'mine' : '') + (g.alive[id] ? '' : ' out') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + '</span><b>' + (g.alive[id] ? '생존' : '탈락') + '</b></li>').join('') + '</ol>';
    }
    function dodgeEvent(ev) {
      if (ev.a === 'mt') {
        const W = window.innerWidth, x = ev.fx * W;
        root.EB_FX.meteor({
          layer: $('fx'), target: { left: x - 20, top: window.innerHeight - 50, width: 40, height: 40 },
          shakeEl: $('fx'),
          onImpact: () => {
            if (!g || g.g !== 'dodge' || g.over) return;
            everyone().forEach((id) => {
              const r = recOf(id); if (!r || !r.el || !r.walker) return;
              const b = r.el.querySelector('.body').getBoundingClientRect();
              const d = (b.left + b.width / 2) - x;
              if (Math.abs(d) < 46 && r.walker.y < 50) {
                if (id === me.id && g.alive[me.id]) { send({ a: 'out' }); }
                else if (id !== me.id) r.walker.blast(d >= 0 ? 1 : -1, 0.4);
              }
            });
          }
        });
      }
      if (ev.a === 'out') {
        if (!g.alive[ev.from]) return;
        g.alive[ev.from] = false;
        const r = recOf(ev.from);
        if (r && r.walker) { r.walker.blast(Math.random() < 0.5 ? 1 : -1, 1); setTimeout(() => { if (r.walker) r.walker.start('sad', 1e9); }, 1400); }
        if (r) api.bubble(r, '으악', 1600);
        if (r && r.el) r.el.classList.add('ko');
        renderDodge();
        if (isHost() && !g.over) {
          const alive = g.ids.filter((id) => g.alive[id]);
          if (alive.length === 0 || (g.ids.length > 1 && alive.length <= 1)) send({ a: 'end', win: alive });
        }
      }
      if (ev.a === 'end') {
        g.over = true; clearTimeout(g.mtT);
        api.setStill(false);
        const ids = Array.isArray(ev.win) ? ev.win : [];
        $s.textContent = '끝';
        finish(ids, ids.length ? '살아남은 사람: ' + ids.map(nameOf).join(', ') : '모두 탈락!');
      }
    }
    // 키보드로 움직이기
    window.addEventListener('keydown', (e) => {
      if (!g || g.g !== 'dodge' || g.over || !g.alive[me.id] || !me.walker) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); me.walker.runTo(Math.max(8, me.walker.x - 110)); }
      if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); me.walker.runTo(Math.min(window.innerWidth - 60, me.walker.x + 110)); }
    });

    // =============== 가위바위보 ===============
    function startRps() {
      g.picks = {}; g.mine = null;
      open('가위바위보');
      renderRps();
      tick = setInterval(() => { if (g && g.g === 'rps' && !g.revealed) timerText(); }, 300);
      g.dur = 7;
      if (isHost()) g.timer = setTimeout(() => reveal(), 7000);
    }
    function renderRps() {
      const done = Object.keys(g.picks).length;
      $b.innerHTML = '<div class="rps">' + Object.entries(S().RPS).map(([k, r]) =>
        '<button type="button" data-c="' + k + '" aria-pressed="' + (g.mine === k) + '">' + S().sprite(r.rows, S().EMO_PAL, 4) + '<span>' + r.label + '</span></button>').join('') +
        '</div><p class="g2note">' + (g.mine ? '골랐어요. ' : '하나 골라주세요. ') + '선택 완료 ' + done + ' / ' + g.ids.length + '</p>';
      $b.querySelectorAll('.rps button').forEach((b) => b.addEventListener('click', () => {
        if (g.revealed || g.mine) return;
        g.mine = b.dataset.c;
        send({ a: 'pick', c: g.mine });
      }));
    }
    function reveal() {
      if (!g || g.g !== 'rps' || g.revealed) return;
      send({ a: 'reveal', picks: g.picks });
    }
    function rpsEvent(ev) {
      if (ev.a === 'pick') {
        if (!['rock', 'paper', 'scissors'].includes(ev.c)) return;
        g.picks[ev.from] = ev.c;
        if (!g.revealed) renderRps();
        if (isHost() && Object.keys(g.picks).length >= g.ids.length) setTimeout(reveal, 400);
      }
      if (ev.a === 'reveal') {
        g.revealed = true; clearTimeout(g.timer);
        const picks = ev.picks || {};
        const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
        const ids = Object.keys(picks);
        const wins = {}; ids.forEach((a) => { wins[a] = ids.filter((b) => beats[picks[a]] === picks[b]).length; });
        const best = Math.max(0, ...ids.map((i) => wins[i]));
        const winners = best > 0 ? ids.filter((i) => wins[i] === best) : [];
        ids.forEach((id) => {
          const r = recOf(id); if (!r) return;
          api.showIcon(r, S().RPS[picks[id]].rows, S().EMO_PAL, 4000);
          if (!winners.includes(id) && winners.length && r.walker) r.walker.start('sad', 3);
        });
        $s.textContent = '결과';
        $b.innerHTML = '<ol class="g-list">' + ids.map((id) => '<li class="' + (id === me.id ? 'mine' : '') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + '</span><b>' + S().RPS[picks[id]].label + '</b>' + (winners.includes(id) ? '<i class="crown">승</i>' : '') + '</li>').join('') + '</ol>';
        finish(winners, winners.length ? '이긴 사람: ' + winners.map(nameOf).join(', ') : (ids.length ? '무승부!' : '아무도 안 골랐어요'));
      }
    }

    // 눈싸움 중 친구 클릭 가로채기
    function intercept(rec) { return snowClick(rec); }

    return { start, onEvent, intercept, get active() { return !!g; }, close };
  }

  root.EB_GAMES2 = { init };
})(typeof window !== 'undefined' ? window : globalThis);
