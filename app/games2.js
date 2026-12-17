// 미니게임 더: 눈싸움 대전, 메테오 피하기, 가위바위보, 숨바꼭질, 달리기 경주, 끝말잇기
// 게임을 연 사람(호스트)이 시작·끝·판정을 알리고, 모두 같은 순서로 같은 일을 보여줘요.
(function (root) {
  const S = () => root.EB_SPRITES;
  const rid = () => Math.random().toString(36).slice(2, 10);
  const NAMES = { snow: '눈싸움 대전', dodge: '메테오 피하기', rps: '가위바위보', hide: '숨바꼭질', race: '달리기 경주', word: '끝말잇기', kung: '쿵쿵따', rev: '앞말잇기', quiz: '초성 퀴즈', base: '숫자 야구', bingo: '빙고', liar: '라이어 게임', react: '반응속도', updown: '업다운', type: '타자 경주', nunchi: '눈치게임', bomb: '폭탄 돌리기', math: '암산 대결', dice: '주사위 대결' };
  const WORDISH = ['word', 'kung', 'rev'];
  const KUNG_WORDS = ['자전거', '고양이', '눈사람', '도서관', '바나나', '비행기', '호랑이', '컴퓨터', '냉장고', '무지개', '개구리', '피아노', '토마토', '선생님'];
  // 초성 퀴즈 문제: [정답, 주제]
  const QUIZ = [
    ['고양이', '동물'], ['호랑이', '동물'], ['코끼리', '동물'], ['다람쥐', '동물'], ['펭귄', '동물'], ['고슴도치', '동물'], ['카피바라', '동물'], ['너구리', '동물'],
    ['떡볶이', '음식'], ['김치찌개', '음식'], ['비빔밥', '음식'], ['라면', '음식'], ['초콜릿', '음식'], ['아이스크림', '음식'], ['삼겹살', '음식'], ['붕어빵', '음식'],
    ['수박', '과일'], ['딸기', '과일'], ['바나나', '과일'], ['복숭아', '과일'], ['파인애플', '과일'], ['귤', '과일'],
    ['도서관', '학교'], ['시험기간', '학교'], ['교과서', '학교'], ['방학', '학교'], ['급식', '학교'], ['칠판', '학교'],
    ['눈사람', '겨울'], ['크리스마스', '겨울'], ['산타클로스', '겨울'], ['목도리', '겨울'], ['스케이트', '겨울'], ['호빵', '겨울'],
    ['비행기', '탈것'], ['자전거', '탈것'], ['지하철', '탈것'], ['로켓', '탈것'], ['헬리콥터', '탈것'],
    ['무지개', '자연'], ['별똥별', '자연'], ['바다', '자연'], ['화산', '자연'], ['은하수', '자연'],
    ['컴퓨터', '물건'], ['냉장고', '물건'], ['우산', '물건'], ['휴대폰', '물건'], ['베개', '물건'], ['연필', '물건']
  ];
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choOf = (w) => Array.from(w).map((c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n <= 11171 ? CHO[Math.floor(n / 588)] : c; }).join('');
  const QUIZ_ROUNDS = 5, QUIZ_SEC = 20;
  const START_WORDS = ['사과', '나무', '구름', '바다', '토끼', '자전거', '고양이', '우산', '기차', '노을', '연필', '하늘', '감자', '시계', '눈사람'];
  const lastChar = (w) => w[w.length - 1];
  // 낱말 사전: 처음 말놀이를 열 때 한 번만 불러와요 (약 19만 개)
  let DICT = null, dictLoading = false;
  function loadDict() {
    if (DICT || dictLoading || typeof document === 'undefined') return;
    dictLoading = true;
    const sc = document.createElement('script'); sc.src = 'words.js';
    sc.onload = () => { try { DICT = new Set(String(root.EB_WORDS || '').split('\n')); root.EB_WORDS = null; } catch (e) {} };
    sc.onerror = () => { dictLoading = false; };
    document.head.appendChild(sc);
  }
  const inDict = (w) => !!(DICT && DICT.has(w));
  const VOTE_SEC = 8;
  // 두음법칙: 녀→여, 랴→야, 라→나 처럼 받침 없는 첫소리 바꾸기 허용
  function headAlts(ch) {
    const c = ch.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return [ch];
    const cho = Math.floor(c / 588), rest = c % 588, jung = Math.floor(rest / 28);
    const mk = (cc) => String.fromCharCode(0xac00 + cc * 588 + rest);
    const out = [ch];
    const iy = [2, 6, 7, 12, 17, 20]; // ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ
    if (cho === 5) out.push(iy.includes(jung) ? mk(11) : mk(2));   // ㄹ → ㅇ / ㄴ
    if (cho === 2 && iy.includes(jung)) out.push(mk(11));          // ㄴ → ㅇ
    return out;
  }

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
    // 공부 중인 친구는 게임에 끼지 않아요
    const studying = (r) => !!(r && r.extra && +r.extra.study > Date.now());
    const everyone = () => [me.id].concat(Array.from(peers.values()).filter((p) => !studying(p)).map((p) => p.id));
    const send = (ev) => { const e = Object.assign({ t: 'game', g: g ? g.g : ev.g, gid: g ? g.gid : ev.gid }, ev); api.emit(e); onEvent(Object.assign({ from: me.id }, e)); };

    function open(title) { $t.textContent = title; board.hidden = false; }
    function close() {
      clearInterval(tick); tick = null;
      if (g) {
        clearTimeout(g.timer); clearTimeout(g.mtT); clearInterval(g.callT);
        if (g.bushEl) g.bushEl.remove();
        if (g.g === 'hide') (g.order || []).forEach((id) => { const r = recOf(id); if (r && r.el) r.el.classList.remove('hiding'); if (r && r.walker && id !== me.id) r.walker.still = false; });
        everyone().forEach((id) => { const r = recOf(id); if (r && r.el) { r.el.classList.remove('teamA', 'teamB', 'ko', 'hiding'); if (r.walker && (r.walker.act === 'sad' || r.walker.act === 'nap')) r.walker.start('idle', 1); } });
      }
      api.setStill(false);
      g = null; board.hidden = true;
    }
    function quit() {
      if (g && g.g === 'dodge' && g.alive[me.id]) send({ a: 'out' });
      close();
    }

    // ---------- 시작 (호스트) ----------
    function start(kind, only) {
      if (g || api.busy()) { api.toast('이미 게임이 진행 중이에요'); return; }
      const ids = Array.isArray(only) && only.length ? only.slice() : everyone();
      if ((kind === 'liar' || kind === 'nunchi') && ids.length < 3) { api.toast(NAMES[kind] + '은(는) 3명 이상이 필요해요', 2200); return; }
      if (kind === 'bomb' && ids.length < 2) { api.toast('폭탄 돌리기는 2명 이상이 필요해요', 2200); return; }
      if (['snow', 'rps', 'hide', 'word', 'kung', 'rev'].includes(kind) && ids.length < 2) { api.toast('친구가 1명 이상 접속해 있어야 해요', 2200); return; }
      const names = {}; ids.forEach((id) => { names[id] = id === me.id ? me.name : nameOf(id); });
      const base = { t: 'game', g: kind, gid: rid(), a: 'start', host: me.id, ids, names };
      if (kind === 'snow') {
        const sorted = ids.slice().sort(() => Math.random() - 0.5);
        base.teams = {}; sorted.forEach((id, i) => { base.teams[id] = i % 2 ? 'B' : 'A'; });
        base.dur = 60;
      }
      if (kind === 'dodge') base.dur = 40;
      if (kind === 'hide') { base.order = ids.slice().sort(() => Math.random() - 0.5); base.rounds = Math.min(3, ids.length); }
      if (kind === 'updown' || kind === 'base') base.order = ids.slice().sort(() => Math.random() - 0.5);
      if (kind === 'race') base.dur = 30;
      if (kind === 'math') base.lv = Math.max(1, Math.min(6, +root.EB_MATHLV || 1));
      if (kind === 'type') { const pool = TYPE_LINES.slice().sort(() => Math.random() - 0.5); base.lines = pool.slice(0, 3); base.line = pool[0]; }
      if (kind === 'bomb') { base.holder = ids[Math.floor(Math.random() * ids.length)]; base.fuse = 15000 + Math.floor(Math.random() * 20000); }
      if (kind === 'liar') { const q = QUIZ[Math.floor(Math.random() * QUIZ.length)]; base.word = q[0]; base.cat = q[1]; base.liar = ids[Math.floor(Math.random() * ids.length)]; base.order = ids.slice().sort(() => Math.random() - 0.5); }
      if (WORDISH.includes(kind)) { base.order = ids.slice().sort(() => Math.random() - 0.5); const L = kind === 'kung' ? KUNG_WORDS : START_WORDS; base.first = L[Math.floor(Math.random() * L.length)]; }
      api.emit(base);
      onEvent(Object.assign({ from: me.id }, base));
    }

    // ---------- 받은 이벤트 ----------
    function onEvent(ev) {
      if (ev.t !== 'game' || !NAMES[ev.g]) return false;
      if (ev.a === 'start') {
        if (g || api.busy()) return true;
        if (Array.isArray(ev.ids) && !ev.ids.includes(me.id)) return true;
        g = { g: ev.g, gid: ev.gid, host: ev.host, ids: ev.ids || [], names: ev.names || {}, t0: Date.now(), dur: ev.dur || 0 };
        if (ev.g === 'snow') startSnow(ev);
        if (ev.g === 'dodge') startDodge(ev);
        if (ev.g === 'rps') startRps(ev);
        if (ev.g === 'hide') startHide(ev);
        if (ev.g === 'race') startRace(ev);
        if (WORDISH.includes(ev.g)) startWord(ev);
        if (ev.g === 'quiz') startQuiz(ev);
        if (ev.g === 'base') startBase(ev);
        if (ev.g === 'bingo') startBingo(ev);
        if (ev.g === 'liar') startLiar(ev);
        if (ev.g === 'react') startReact(); if (ev.g === 'updown') startUpdown(ev); if (ev.g === 'type') startType(ev); if (ev.g === 'nunchi') startNunchi(); if (ev.g === 'bomb') startBomb(ev); if (ev.g === 'math') startMath(ev); if (ev.g === 'dice') startDice();
        api.played(g.ids, g.g);
        return true;
      }
      if (!g || ev.gid !== g.gid) return true;
      if (g.g === 'snow') snowEvent(ev);
      if (g.g === 'dodge') dodgeEvent(ev);
      if (g.g === 'rps') rpsEvent(ev);
      if (g.g === 'hide') hideEvent(ev);
      if (g.g === 'race') raceEvent(ev);
      if (WORDISH.includes(g.g)) wordEvent(ev);
      if (g.g === 'quiz') quizEvent(ev);
      if (g.g === 'base') baseEvent(ev);
      if (g.g === 'bingo') bingoEvent(ev);
      if (g.g === 'liar') liarEvent(ev);
      if (g.g === 'react') reactEvent(ev); if (g.g === 'updown') updownEvent(ev); if (g.g === 'type') typeEvent(ev); if (g.g === 'nunchi') nunchiEvent(ev); if (g.g === 'bomb') bombEvent(ev); if (g.g === 'math') mathEvent(ev); if (g.g === 'dice') diceEvent(ev);
      return true;
    }

    function timerText() { const left = Math.max(0, Math.ceil((g.t0 + g.dur * 1000 - Date.now()) / 1000)); $s.textContent = left + '초 남음'; return left; }

    function finish(winnerIds, text) {
      const won = winnerIds.includes(me.id);
      api.toast(text, 3800);
      winnerIds.forEach((id) => { const r = recOf(id); if (r && r.walker) { r.walker.start('dance', 3); } });
      if (won) { api.addHearts(5, NAMES[g.g] + ' 우승'); if (api.ach) api.ach.bump('wins'); if (api.sfx) api.sfx('win'); }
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

    // =============== 숨바꼭질 (1.23.3 새 방식) ===============
    // 라운드마다 술래가 바뀌어요. ① 숨기(8초): 술래 빼고 모두 숨을 곳 6군데 중 하나를 몰래 골라요
    // ② 찾기(20초): 술래가 기회 N번 안에 열어봐요. 찾을 때마다 술래 +1, 끝까지 안 들킨 사람 +1. 점수 많은 사람이 우승!
    const SPOTS = [['🌳', '나무 뒤'], ['📦', '상자 속'], ['🪨', '바위 뒤'], ['🌿', '덤불 속'], ['🛢', '통 속'], ['🏠', '작은 집']];
    const HIDE_SEC = 8, SEEK_SEC = 20;
    function startHide(ev) {
      g.order = Array.isArray(ev.order) && ev.order.length ? ev.order : g.ids.slice();
      g.rounds = Math.max(1, Math.min(3, +ev.rounds || g.order.length)); g.r = -1; g.sc = {}; g.order.forEach((id) => { g.sc[id] = 0; });
      g.phase = 'wait'; g.picks = {}; g.opened = {}; g.found = {}; g.myPick = null;
      open('숨바꼭질');
      renderHide();
      tick = setInterval(() => { if (!g || g.g !== 'hide' || g.over) return; if (g.until) countdown(g.until, g.phase === 'hide' ? '숨는 중' : g.phase === 'seek' ? '찾는 중' : '');
        if (isHost() && g.until && Date.now() > g.until && !g.adv) { g.adv = true; if (g.phase === 'hide') hideSeek(); else if (g.phase === 'seek') hideReveal(); } }, 250);
      if (isHost()) setTimeout(() => hideRound(0), 1200);
    }
    const seekerOf = (r) => g.order[r % g.order.length];
    function hideRound(r) { send({ a: 'round', r, seeker: seekerOf(r), until: Date.now() + HIDE_SEC * 1000 }); }
    function hideSeek() {   // 호스트: 안 고른 사람은 아무 데나 숨겨요
      const hid = g.order.filter((id) => id !== g.seeker);
      hid.forEach((id) => { if (g.picks[id] == null) g.picks[id] = Math.floor(Math.random() * SPOTS.length); });
      send({ a: 'seek', tries: Math.min(SPOTS.length - 1, hid.length + 1), until: Date.now() + SEEK_SEC * 1000 });
    }
    function hideReveal() { send({ a: 'reveal', spots: g.picks }); }
    function hiderWalkers(hide) {
      g.order.forEach((id) => { if (id === g.seeker) return; const r = recOf(id); if (!r || !r.el) return; r.el.classList.toggle('hiding', hide && !g.found[id]); if (r.walker && id !== me.id) r.walker.still = hide && !g.found[id]; });
      if (hide && g.seeker !== me.id && !g.found[me.id]) api.setStill(true); else api.setStill(false);
    }
    function renderHide(note) {
      const amS = g.seeker === me.id, ph = g.phase;
      const head = ph === 'wait' ? '곧 시작해요…' : ph === 'hide' ? (amS ? '🙈 <b>내가 술래!</b> 친구들이 숨는 동안 눈 감고 기다려요' : '🤫 술래는 <b>' + esc(nameOf(g.seeker)) + '</b> · 숨을 곳을 몰래 골라요!')
        : ph === 'seek' ? (amS ? '👀 <b>찾아라!</b> 기회 ' + g.tries + '번 남음 · 의심 가는 곳을 눌러요' : '👀 술래 <b>' + esc(nameOf(g.seeker)) + '</b> 찾는 중… (기회 ' + g.tries + '번 남음)' + (g.myPick != null ? ' · 나는 ' + SPOTS[g.myPick][0] + ' ' + SPOTS[g.myPick][1] : ''))
        : ph === 'done' ? '라운드 끝!' : '';
      const canClick = (ph === 'hide' && !amS && g.myPick == null) || (ph === 'seek' && amS && g.tries > 0);
      $b.innerHTML = '<p class="g2note hidenote">라운드 ' + (g.r + 1) + ' / ' + g.rounds + ' · ' + head + '</p>' +
        '<div class="hspots">' + SPOTS.map((sp, i) => { const who = g.order.filter((id) => g.found[id] === i || (ph === 'done' && g.picks[id] === i));
          const opened = g.opened[i] != null;
          return '<button type="button" class="hspot' + (opened ? ' open' : '') + (g.myPick === i && !amS ? ' mine' : '') + (opened && !who.length ? ' empty' : '') + '" data-s="' + i + '"' + (canClick && !opened ? '' : ' disabled') + '><span class="hi">' + sp[0] + '</span><span class="hn">' + sp[1] + '</span>' +
            (who.length ? '<span class="hw">' + who.map((id) => api.avatar(animalOf(id)) + '<em>' + esc(nameOf(id)) + (g.found[id] === i ? ' 들킴!' : ' 안 들킴') + '</em>').join('') + '</span>' : opened ? '<span class="hw none">아무도 없어요</span>' : '') + '</button>'; }).join('') + '</div>' +
        (note ? '<p class="err" role="status">' + esc(note) + '</p>' : '') +
        '<ol class="g-list hsc">' + g.order.slice().sort((a, b) => (g.sc[b] || 0) - (g.sc[a] || 0)).map((id) => '<li class="' + (id === me.id ? 'mine' : '') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + (id === g.seeker ? ' 👀' : '') + '</span><b>' + (g.sc[id] || 0) + '점</b></li>').join('') + '</ol>' +
        '<p class="g2note sub">술래는 찾을 때마다 +1점 · 숨은 사람은 안 들키면 +1점 · 라운드마다 술래가 바뀌어요</p>';
      $b.querySelectorAll('.hspot:not([disabled])').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.s;
        if (g.phase === 'hide') { g.myPick = i; send({ a: 'pick', s: i }); renderHide('쉿! ' + SPOTS[i][1] + '에 숨었어요'); }
        else if (g.phase === 'seek') { b.disabled = true; send({ a: 'open', s: i }); }
      }));
    }
    function hideEvent(ev) {
      if (g.over) return;
      const fromHost = ev.from === g.host;
      if (ev.a === 'round' && fromHost) {
        g.r = +ev.r; g.seeker = ev.seeker; g.phase = 'hide'; g.until = +ev.until; g.adv = false; g.picks = {}; g.opened = {}; g.found = {}; g.myPick = null; g.tries = 0;
        const sk = recOf(g.seeker); if (sk) api.bubble(sk, '하나, 둘, 셋… 🙈', 2500);
        if (g.seeker === me.id) api.toast('내가 술래! 8초 동안 눈 감고 기다려요', 2400); else api.toast('숨을 곳을 몰래 골라요!', 2000);
        renderHide(); return;
      }
      if (ev.a === 'pick' && isHost() && g.phase === 'hide' && g.order.includes(ev.from) && ev.from !== g.seeker && g.picks[ev.from] == null) {
        const i = +ev.s; if (!(i >= 0 && i < SPOTS.length)) return; g.picks[ev.from] = i;
        if (!g.adv && g.order.every((id) => id === g.seeker || g.picks[id] != null)) { g.adv = true; hideSeek(); }
        return;
      }
      if (ev.a === 'seek' && fromHost) { g.phase = 'seek'; g.tries = +ev.tries; g.until = +ev.until; g.adv = false; hiderWalkers(true); const sk = recOf(g.seeker); if (sk) api.bubble(sk, '찾는다~!', 1500); renderHide(); return; }
      if (ev.a === 'open' && isHost() && ev.from === g.seeker && g.phase === 'seek') {
        const i = +ev.s; if (!(i >= 0 && i < SPOTS.length) || g.opened[i] != null) return;
        const who = g.order.filter((id) => id !== g.seeker && g.picks[id] === i);
        send({ a: 'opened', s: i, who, tries: g.tries - 1 });
        const left = g.order.filter((id) => id !== g.seeker && !g.found[id] && !who.includes(id));
        if (!g.adv && (g.tries - 1 <= 0 || !left.length)) { g.adv = true; setTimeout(hideReveal, 900); }
        return;
      }
      if (ev.a === 'opened' && fromHost) {
        const i = +ev.s; g.opened[i] = 1; g.tries = +ev.tries;
        (ev.who || []).forEach((id) => { g.found[id] = i; const r = recOf(id); if (r && r.el) { r.el.classList.remove('hiding'); if (r.walker) { r.walker.still = false; r.walker.hop(420); } api.bubble(r, '들켰다!', 1500); } if (id === me.id) api.setStill(false); });
        const sk = recOf(g.seeker); if (sk) api.bubble(sk, (ev.who || []).length ? '찾았다! ' + ev.who.map(nameOf).join(', ') : SPOTS[i][1] + '엔 없네…', 1500);
        if (api.sfx) api.sfx((ev.who || []).length ? 'pop' : 'tick');
        renderHide(); return;
      }
      if (ev.a === 'reveal' && fromHost) {
        g.picks = ev.spots || {}; g.phase = 'done'; g.until = 0;
        // 점수: 술래는 찾은 사람 수, 숨은 사람은 안 들키면 +1
        const hid = g.order.filter((id) => id !== g.seeker);
        g.sc[g.seeker] = (g.sc[g.seeker] || 0) + hid.filter((id) => g.found[id] != null).length;
        hid.forEach((id) => { if (g.found[id] == null) { g.sc[id] = (g.sc[id] || 0) + 1; const r = recOf(id); if (r) api.bubble(r, '안 들켰지롱~', 1600); } });
        hiderWalkers(false);
        renderHide();
        if (isHost()) setTimeout(() => { if (!g || g.over) return; if (g.r + 1 < g.rounds) hideRound(g.r + 1); else { const best = Math.max(...g.order.map((id) => g.sc[id] || 0)); send({ a: 'end', win: g.order.filter((id) => (g.sc[id] || 0) === best), sc: g.sc }); } }, 3500);
        return;
      }
      if (ev.a === 'end' && fromHost) {
        g.over = true; hiderWalkers(false); api.setStill(false);
        const ids = Array.isArray(ev.win) ? ev.win : [];
        $s.textContent = '끝';
        finish(ids, '숨바꼭질 우승: ' + (ids.map(nameOf).join(', ') || '없음') + ' (' + (g.sc[ids[0]] || 0) + '점)');
      }
    }

    // =============== 달리기 경주 ===============
    const RACE_GOAL = 100;
    function startRace() {
      g.pos = {}; g.ids.forEach((id) => { g.pos[id] = 0; });
      g.go = g.t0 + 3000; g.lastSent = 0; g.dur = 33;
      open('달리기 경주');
      api.focus();
      api.toast('스페이스바를 연타하거나 "달려!" 버튼을 마구 누르세요!', 3000);
      $b.innerHTML = '<ol class="track">' + g.ids.map((id) =>
        '<li class="' + (id === me.id ? 'mine' : '') + '" data-id="' + esc(id) + '"><span class="nm2">' + esc(nameOf(id)) + '</span><span class="lane"><span class="runner">' + api.avatar(animalOf(id)) + '</span><i class="goal"></i></span></li>').join('') +
        '</ol><button type="button" class="btn primary wide g-pad" id="raceBtn">준비…</button>';
      $b.querySelector('#raceBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); racePress(); });
      tick = setInterval(() => {
        if (!g || g.g !== 'race' || g.over) return;
        const left = Math.ceil((g.go - Date.now()) / 1000);
        const btn = $b.querySelector('#raceBtn');
        if (left > 0) { $s.textContent = left + '…'; btn.textContent = '준비… ' + left; }
        else { btn.textContent = '달려!'; timerText(); }
        if (g.pos[me.id] !== g.sentPos && Date.now() - g.lastSent > 150) { g.lastSent = Date.now(); g.sentPos = g.pos[me.id]; send({ a: 'pos', p: g.pos[me.id] }); }
      }, 100);
      if (isHost()) g.timer = setTimeout(() => {
        if (!g || g.g !== 'race' || g.over) return;
        const best = Math.max(...g.ids.map((id) => g.pos[id] || 0));
        send({ a: 'end', win: best > 0 ? g.ids.filter((id) => (g.pos[id] || 0) === best) : [] });
      }, (g.dur) * 1000);
    }
    function racePress() {
      if (!g || g.g !== 'race' || g.over || Date.now() < g.go) return;
      if (g.pos[me.id] >= RACE_GOAL) return;
      g.pos[me.id] = Math.min(RACE_GOAL, g.pos[me.id] + 2.5);
      if (me.walker && me.walker.mode === 'ground' && Math.random() < 0.3) me.walker.hop(260);
      renderRace();
      if (g.pos[me.id] >= RACE_GOAL) { g.sentPos = RACE_GOAL; send({ a: 'fin' }); }
    }
    function renderRace() {
      g.ids.forEach((id) => {
        const li = $b.querySelector('.track li[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] .runner');
        if (li) li.style.left = 'calc(' + Math.min(RACE_GOAL, g.pos[id] || 0) + '% - ' + ((g.pos[id] || 0) / RACE_GOAL * 28) + 'px)';
      });
    }
    function raceEvent(ev) {
      if (ev.a === 'pos' && ev.from !== me.id && ev.from in g.pos) { g.pos[ev.from] = Math.max(g.pos[ev.from], Math.min(RACE_GOAL, +ev.p || 0)); renderRace(); }
      if (ev.a === 'fin') {
        if (ev.from in g.pos) { g.pos[ev.from] = RACE_GOAL; renderRace(); }
        if (isHost() && !g.over && !g.ending) { g.ending = true; send({ a: 'end', win: [ev.from] }); }
      }
      if (ev.a === 'end') {
        g.over = true; clearTimeout(g.timer);
        const ids = Array.isArray(ev.win) ? ev.win : [];
        $s.textContent = '끝';
        const btn = $b.querySelector('#raceBtn'); if (btn) { btn.textContent = '끝!'; btn.disabled = true; }
        finish(ids, ids.length ? '1등: ' + ids.map(nameOf).join(', ') : '아무도 안 달렸어요');
      }
    }
    window.addEventListener('keydown', (e) => {
      if (!g || g.g !== 'race' || g.over) return;
      if (e.key === ' ' || e.code === 'Space') { if (e.repeat) { e.preventDefault(); return; } if (!(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); racePress(); } }
    });

    // =============== 끝말잇기 ===============
    const WORD_SEC = 15;
    function startWord(ev) {
      g.order = (Array.isArray(ev.order) ? ev.order : g.ids).filter((id) => g.ids.includes(id));
      g.alive = {}; g.order.forEach((id) => { g.alive[id] = true; });
      loadDict(); g.vote = null;
      g.words = [String(ev.first || '사과')]; g.by = [null]; g.turn = 0; g.deadline = Date.now() + WORD_SEC * 1000 + 1500;
      open(NAMES[g.g]);
      renderWord(true);
      tick = setInterval(() => {
        if (!g || !WORDISH.includes(g.g) || g.over) return;
        const left = Math.max(0, Math.ceil((g.deadline - Date.now()) / 1000));
        $s.textContent = nameOf(g.order[g.turn]) + ' 차례 · ' + left + '초';
        const bar = $b.querySelector('.wbar i'); if (bar) bar.style.width = Math.min(100, left / WORD_SEC * 100) + '%';
        if (g.vote) {
          const vl = Math.max(0, Math.ceil((g.vote.until - Date.now()) / 1000));
          $s.textContent = '투표 중 · ' + vl + '초';
          const voters = g.order.filter((id) => g.alive[id] && id !== g.vote.from);
          const done = voters.every((id) => g.vote.yes[id] || g.vote.no[id]);
          if (isHost() && !g.vote.sent && (done || Date.now() > g.vote.until)) {
            g.vote.sent = true;
            const y = Object.keys(g.vote.yes).length, n = Object.keys(g.vote.no).length;
            send({ a: 'verdict', w: g.vote.w, ok: y > 0 && y >= n, y, n });
          }
          return;
        }
        if (isHost() && Date.now() > g.deadline + 600 && !g.outSent) { g.outSent = true; send({ a: 'out', id: g.order[g.turn] }); }
      }, 250);
    }
    function wordOk(w) {
      if (!/^[가-힣]{2,8}$/.test(w)) return '한글 2~8글자로 적어주세요';
      if (g.words.includes(w)) return '이미 나온 단어예요';
      const prev = g.words[g.words.length - 1];
      if (g.g === 'rev') return w[w.length - 1] === prev[0] ? '' : '"' + prev[0] + '"(으)로 끝나야 해요';
      if (g.g === 'kung' && w.length !== 3) return '쿵쿵따는 세 글자만!';
      const need = headAlts(lastChar(prev));
      if (!need.includes(w[0])) return '"' + need.join('/') + '"(으)로 시작해야 해요';
      return '';
    }
    function renderWord(focus) {
      const cur = g.order[g.turn], mine = cur === me.id;
      const last = g.words[g.words.length - 1];
      // 1.20: 단어 기차 · 큰 다음 글자 · 누가 냈는지 얼굴
      const need = g.g === 'rev' ? last[0] : headAlts(lastChar(last)).join('/');
      const by = g.by || [], n0 = Math.max(0, g.words.length - 5);
      $b.innerHTML = '<div class="wtrain">' + g.words.slice(-5).map((w, i, a) => { const k = n0 + i, who = by[k]; const lastC = g.g === 'rev' ? 0 : w.length - 1;
          return '<span class="wcar' + (i === a.length - 1 ? ' now' : '') + '">' + (who ? '<span class="wav">' + api.avatar(animalOf(who)) + '</span>' : '<span class="wav st">🚩</span>') + '<b>' + esc(w.slice(0, lastC)) + (i === a.length - 1 ? '<em>' + esc(w[lastC]) + '</em>' : esc(w[lastC])) + esc(w.slice(lastC + 1)) + '</b></span>'; }).join('<i class="wlink"></i>') + '</div>' +
        '<div class="wnext"><span class="wcount">🔗 ' + g.words.length + '개째</span><span class="wneed">' + (g.g === 'rev' ? '이 글자로 끝나는 말' : '다음 글자') + ' <b>' + esc(need) + '</b>' + (g.g === 'kung' ? ' <small>세 글자</small>' : '') + '</span></div>' +
        '<div class="wbar"><i></i></div>' +
        '<p class="g2note">' + (mine ? '<b>내 차례!</b> ' + (g.g === 'rev' ? '"' + esc(last[0]) + '"(으)로 끝나는 말' : '"' + esc(headAlts(lastChar(last)).join('/')) + '"(으)로 시작하는 ' + (g.g === 'kung' ? '세 글자' : '말')) : esc(nameOf(cur)) + ' 생각하는 중…') + '</p>' +
        '<form class="row wform"><input maxlength="8" autocomplete="off" aria-label="단어" placeholder="' + (mine ? '단어 입력' : '기다리는 중') + '"' + (mine ? '' : ' disabled') + '><button class="btn primary" type="submit"' + (mine ? '' : ' disabled') + '>내기</button></form>' +
        '<p class="err wErr" role="alert"></p>' + (g.vote ? '<div class="wvote"></div>' : '') +
        '<ol class="g-list">' + g.order.map((id) => '<li class="' + (id === me.id ? 'mine' : '') + (g.alive[id] ? '' : ' out') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + '</span><b>' + (g.alive[id] ? (id === cur ? '차례' : '') : '탈락') + '</b></li>').join('') + '</ol>';
      const f = $b.querySelector('.wform'), inp = f.querySelector('input');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!g || g.over || g.order[g.turn] !== me.id) return;
        const w = inp.value.trim();
        const bad = wordOk(w);
        if (bad) { $b.querySelector('.wErr').textContent = bad; return; }
        if (g.vote) return;
        if (DICT && !inDict(w)) $b.querySelector('.wErr').textContent = '사전에 없는 말이라 친구들 투표로 가요';
        send({ a: 'word', w });
      });
      if (g.vote) { renderVote(); inp.disabled = true; f.querySelector('button').disabled = true; }
      if (mine && focus && !g.vote) { api.focus(); setTimeout(() => inp.focus(), 40); }
    }
    function acceptWord(w, by) {
      g.words.push(w); (g.by = g.by || []).push(by);
      setTimeout(() => { const c = $b && $b.querySelector('.wcar.now'); if (c && root.EB_THROWS) { const r = c.getBoundingClientRect(); root.EB_THROWS.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 10, s: 4, c: ['#ffd23f', '#ff8ab0', '#5aa0e8', '#8fd18f'], v: 70, g: 120, t: 700 }); } }, 30);
      const r = recOf(by); if (r) api.bubble(r, g.g === 'kung' ? esc(w) + ' 쿵쿵따!' : esc(w), 2200);
      nextTurn(); renderWord(true);
    }
    function renderVote() {
      const box = $b.querySelector('.wvote'); if (!box || !g.vote) return;
      const v = g.vote, mine = v.from === me.id, voted = v.yes[me.id] || v.no[me.id];
      const y = Object.keys(v.yes).length, n = Object.keys(v.no).length;
      box.innerHTML = '<p><b>"' + esc(v.w) + '"</b>은(는) 사전에 없어요. 인정할까요?</p>' +
        (mine ? '<p class="sub">친구들이 판정하는 중… 인정 ' + y + ' · 반칙 ' + n + '</p>'
          : voted ? '<p class="sub">투표했어요 · 인정 ' + y + ' · 반칙 ' + n + '</p>'
          : '<div class="row"><button type="button" class="btn primary" data-v="1">인정</button><button type="button" class="btn" data-v="0">반칙!</button></div>');
      box.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => send({ a: 'vote', ok: b.dataset.v === '1' })));
    }
    function nextTurn() {
      for (let k = 1; k <= g.order.length; k++) { const j = (g.turn + k) % g.order.length; if (g.alive[g.order[j]]) { g.turn = j; break; } }
      g.deadline = Date.now() + WORD_SEC * 1000; g.outSent = false;
    }
    function wordEvent(ev) {
      if (g.over) return;
      // 낸 말은 게임을 연 사람이 사전으로 확인: 있으면 바로 통과, 없으면 친구들 투표
      if (ev.a === 'word') {
        if (ev.from !== g.order[g.turn] || g.vote) return;
        const w = String(ev.w || '');
        if (wordOk(w)) return;
        if (isHost()) send(inDict(w) ? { a: 'acc', w, by: ev.from } : { a: 'ask', w, by: ev.from });
      }
      if ((ev.a === 'acc' || ev.a === 'ask') && ev.from === g.host) {
        const w = String(ev.w || '');
        if (ev.by !== g.order[g.turn] || wordOk(w)) return;
        if (ev.a === 'acc') return acceptWord(w, ev.by);
        g.vote = { w, from: ev.by, yes: {}, no: {}, until: Date.now() + VOTE_SEC * 1000 };
        const r = recOf(ev.by); if (r) api.bubble(r, esc(w) + '…?', 2200);
        if (ev.by !== me.id) api.focus();
        renderWord(false);
      }
      if (ev.a === 'vote' && g.vote && ev.from !== g.vote.from && g.alive[ev.from] && !g.vote.yes[ev.from] && !g.vote.no[ev.from]) {
        (ev.ok ? g.vote.yes : g.vote.no)[ev.from] = 1;
        renderVote();
      }
      if (ev.a === 'verdict' && ev.from === g.host && g.vote) {
        const v = g.vote; g.vote = null;
        if (ev.ok) { api.toast('"' + v.w + '" 인정! (' + (+ev.y || 0) + ':' + (+ev.n || 0) + ')', 1800); acceptWord(v.w, v.from); }
        else {
          const r = recOf(v.from); if (r) { api.bubble(r, '반칙이래…', 1600); if (r.walker) r.walker.start('sad', 2); }
          api.toast('"' + v.w + '" 반칙! 다른 말을 내야 해요', 2200);
          g.deadline = Date.now() + 8000; g.outSent = false;
          renderWord(true);
        }
      }
      if (ev.a === 'out') {
        if (ev.id !== g.order[g.turn] || !g.alive[ev.id] || g.vote) return;
        g.alive[ev.id] = false;
        const r = recOf(ev.id); if (r) { api.bubble(r, '으앙 시간 초과', 1600); if (r.walker) r.walker.start('sad', 3); }
        const left = g.order.filter((id) => g.alive[id]);
        if (left.length <= 1) { renderWord(false); if (isHost()) send({ a: 'end', win: left }); return; }
        nextTurn(); renderWord(true);
      }
      if (ev.a === 'end') {
        g.over = true;
        const ids = Array.isArray(ev.win) ? ev.win : [];
        $s.textContent = '끝 · ' + g.words.length + '단어';
        $b.querySelectorAll('.wform input, .wform button').forEach((x) => { x.disabled = true; });
        const nt = $b.querySelector('.g2note'); if (nt) nt.textContent = '게임 끝! ' + g.words.length + '단어까지 이어졌어요';
        finish(ids, ids.length ? NAMES[g.g] + ' 우승: ' + ids.map(nameOf).join(', ') : '무승부!');
      }
    }

    // =============== 초성 퀴즈 ===============
    function startQuiz() {
      g.score = {}; g.ids.forEach((id) => { g.score[id] = 0; });
      g.round = 0; g.q = null; g.log = [];
      if (isHost()) g.pool = QUIZ.slice().sort(() => Math.random() - 0.5).slice(0, QUIZ_ROUNDS);
      open('초성 퀴즈');
      renderQuiz();
      tick = setInterval(() => {
        if (!g || g.g !== 'quiz' || g.over || !g.q) return;
        const left = Math.max(0, Math.ceil((g.q.until - Date.now()) / 1000));
        $s.textContent = g.round + ' / ' + QUIZ_ROUNDS + ' · ' + left + '초';
        const bar = $b.querySelector('.wbar i'); if (bar) bar.style.width = Math.min(100, left / QUIZ_SEC * 100) + '%';
        if (isHost() && !g.q.done && Date.now() > g.q.until + 400) { g.q.done = true; send({ a: 'miss', w: g.pool[g.round - 1][0] }); }
      }, 250);
      if (isHost()) setTimeout(nextQuiz, 1500);
    }
    function nextQuiz() {
      if (!g || g.g !== 'quiz' || g.over || !isHost()) return;
      if (g.round >= QUIZ_ROUNDS) {
        const best = Math.max(...g.ids.map((id) => g.score[id] || 0));
        send({ a: 'end', win: best > 0 ? g.ids.filter((id) => g.score[id] === best) : [] });
        return;
      }
      const [w, cat] = g.pool[g.round];
      send({ a: 'q', n: g.round + 1, cho: choOf(w), cat });
    }
    function renderQuiz(msg) {
      const q = g.q;
      $b.innerHTML = (q ? '<p class="g2note">주제: <b>' + esc(q.cat) + '</b></p><div class="cho">' + esc(q.cho) + '</div><div class="wbar"><i></i></div>' : '<p class="g2note">곧 문제가 나와요…</p>') +
        '<form class="row wform"><input maxlength="10" autocomplete="off" aria-label="정답" placeholder="정답 입력"' + (q && !q.done ? '' : ' disabled') + '><button class="btn primary" type="submit"' + (q && !q.done ? '' : ' disabled') + '>맞히기</button></form>' +
        '<p class="err wErr" role="alert">' + (msg || '') + '</p>' +
        '<ol class="g-list">' + g.ids.slice().sort((a, b) => (g.score[b] || 0) - (g.score[a] || 0)).map((id) => '<li class="' + (id === me.id ? 'mine' : '') + '"><span class="av">' + api.avatar(animalOf(id)) + '</span><span class="nm2">' + esc(nameOf(id)) + '</span><b>' + (g.score[id] || 0) + '점</b></li>').join('') + '</ol>';
      const f = $b.querySelector('.wform'), inp = f.querySelector('input');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!g || !g.q || g.q.done) return;
        const w = inp.value.trim().replace(/\s+/g, '');
        if (!w) return;
        if (choOf(w) !== g.q.cho) { $b.querySelector('.wErr').textContent = '초성이 달라요 (' + choOf(w) + ')'; return; }
        inp.value = '';
        send({ a: 'guess', w });
      });
      if (q && !q.done) { api.focus(); setTimeout(() => inp.focus(), 40); }
    }
    function quizEvent(ev) {
      if (g.over) return;
      if (ev.a === 'q' && ev.from === g.host) {
        g.round = +ev.n || g.round + 1;
        g.q = { cho: String(ev.cho || ''), cat: String(ev.cat || ''), until: Date.now() + QUIZ_SEC * 1000, done: false };
        renderQuiz();
      }
      if (ev.a === 'guess' && isHost() && g.q && !g.q.done && g.ids.includes(ev.from)) {
        const ans = g.pool[g.round - 1][0];
        if (String(ev.w || '') === ans) { g.q.done = true; send({ a: 'ok', id: ev.from, w: ans }); }
        else send({ a: 'no', id: ev.from });
      }
      if (ev.a === 'no' && ev.from === g.host && ev.id === me.id) { const e = $b.querySelector('.wErr'); if (e) e.textContent = '땡! 다시 생각해봐요'; }
      if (ev.a === 'guess' && !isHost() && ev.from === me.id) { const e = $b.querySelector('.wErr'); if (e) e.textContent = '확인 중…'; }
      if (ev.a === 'ok' && ev.from === g.host && g.q) {
        g.q.done = true;
        if (ev.id in g.score) g.score[ev.id]++;
        const r = recOf(ev.id); if (r) { api.bubble(r, esc(String(ev.w)) + '!', 2200); if (r.walker) r.walker.start('cheer', 1.2); }
        renderQuiz(esc(nameOf(ev.id)) + ' 정답! "' + esc(String(ev.w)) + '"');
        if (isHost()) setTimeout(nextQuiz, 2200);
      }
      if (ev.a === 'miss' && ev.from === g.host && g.q) {
        g.q.done = true;
        renderQuiz('아무도 못 맞혔어요. 정답은 "' + esc(String(ev.w)) + '"');
        if (isHost()) setTimeout(nextQuiz, 2200);
      }
      if (ev.a === 'end') {
        g.over = true;
        const ids = Array.isArray(ev.win) ? ev.win : [];
        $s.textContent = '끝';
        $b.querySelectorAll('.wform input, .wform button').forEach((x) => { x.disabled = true; });
        finish(ids, ids.length ? '초성 퀴즈 우승: ' + ids.map(nameOf).join(', ') : '아무도 못 맞혔어요');
      }
    }

    // 남은 시간 표시 공통
    function countdown(until, label) { const l = Math.max(0, Math.ceil((until - Date.now()) / 1000)); $s.textContent = (label ? label + ' · ' : '') + l + '초'; return l; }
    function endWith(ids, msg) {
      g.over = true; clearTimeout(g.timer);
      $b.querySelectorAll('input, .g-act').forEach((x) => { x.disabled = true; });
      $s.textContent = '끝';
      finish(ids, msg);
    }

    // =============== 턴제 공통 (1.23.3) ===============
    // 정해진 순서대로 한 명씩. 한 턴 20초, 시간이 지나면 다음 사람에게 넘어가요. 호스트가 차례를 관리해요.
    const TURN_SEC = 20;
    const curTurn = () => g.order[g.turn % g.order.length];
    function turnStart() { g.order = (Array.isArray(g.order0) && g.order0.length ? g.order0 : g.ids).filter((id) => g.ids.includes(id)); g.turn = 0; g.turnUntil = Date.now() + 2500 + TURN_SEC * 1000; g.hist = []; }
    function turnBar() {
      const who = curTurn(), mine = who === me.id;
      return '<div class="turnbar' + (mine ? ' mine' : '') + '">' + g.order.map((id) => '<span class="' + (id === who ? 'on' : '') + '">' + api.avatar(animalOf(id)) + esc(nameOf(id)) + '</span>').join('<i>→</i>') + '</div>' +
        '<p class="turnmsg">' + (mine ? '🎯 <b>내 차례!</b>' : '⏳ <b>' + esc(nameOf(who)) + '</b> 차례예요') + ' <span class="tleft"></span></p>';
    }
    function turnTick(onTimeout) {
      if (!g || g.over) return;
      const l = Math.max(0, Math.ceil((g.turnUntil - Date.now()) / 1000)); const tl = $b.querySelector('.tleft'); if (tl) tl.textContent = l + '초';
      $s.textContent = '턴 ' + (g.turn + 1);
      if (isHost() && Date.now() > g.turnUntil && !g.skipSent) { g.skipSent = true; send({ a: 'skip', turn: g.turn }); onTimeout && onTimeout(); }
    }
    function turnNext(t) { g.turn = t + 1; g.turnUntil = Date.now() + TURN_SEC * 1000; g.skipSent = false; }

    // =============== 숫자 야구 (턴제) ===============
    const BASE_MAX_TURNS = 10;   // 한 사람당 최대 10번
    function startBase(ev) {
      g.order0 = ev && ev.order; turnStart();
      if (isHost()) { const d = '123456789'.split('').sort(() => Math.random() - 0.5); g.secret = d.slice(0, 3).join(''); }
      open('숫자 야구'); renderBase();
      tick = setInterval(() => turnTick(), 300);
    }
    function renderBase(msg) {
      const mine = curTurn() === me.id;
      $b.innerHTML = turnBar() + '<p class="g2note">서로 다른 숫자 3개 (1~9). <b>S</b>는 자리까지 맞음, <b>B</b>는 숫자만 맞음. 다른 사람 결과도 힌트예요. 먼저 3S면 승리!</p>' +
        '<form class="row wform"><input maxlength="3" inputmode="numeric" autocomplete="off" aria-label="세 자리 숫자" placeholder="' + (mine ? '예: 582' : '내 차례를 기다려요') + '"' + (mine ? '' : ' disabled') + '><button class="btn primary g-act" type="submit"' + (mine ? '' : ' disabled') + '>던지기</button></form>' +
        '<p class="err wErr" role="alert">' + (msg || '') + '</p><ol class="blog">' + g.hist.slice(-10).reverse().map((h) => '<li class="' + (h.id === me.id ? 'mine' : '') + '"><span>' + esc(nameOf(h.id)) + '</span><b>' + esc(h.n || '—') + '</b><em>' + (h.skip ? '시간 초과' : h.s === 3 ? '⚾ 홈런!' : h.s + 'S ' + h.b + 'B') + '</em></li>').join('') + '</ol>';
      const f = $b.querySelector('.wform'), inp = f.querySelector('input');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!g || g.over || curTurn() !== me.id) return;
        const n = inp.value.trim();
        if (!/^[1-9]{3}$/.test(n) || new Set(n).size !== 3) { $b.querySelector('.wErr').textContent = '1~9 중 서로 다른 숫자 3개'; return; }
        inp.disabled = true; send({ a: 'guess', n, turn: g.turn });
      });
      if (mine) { api.focus(); setTimeout(() => inp.focus(), 40); }
    }
    function baseEvent(ev) {
      if (g.over) return;
      if (ev.a === 'guess' && isHost() && ev.from === curTurn() && +ev.turn === g.turn && /^[1-9]{3}$/.test(String(ev.n))) {
        const n = String(ev.n); let st = 0, bl = 0;
        for (let i = 0; i < 3; i++) { if (n[i] === g.secret[i]) st++; else if (g.secret.includes(n[i])) bl++; }
        send({ a: 'res', id: ev.from, n, s: st, b: bl, turn: g.turn });
        if (st === 3) send({ a: 'end', win: [ev.from], ans: g.secret });
        else if (g.turn + 1 >= g.order.length * BASE_MAX_TURNS) send({ a: 'end', win: [], ans: g.secret });
      }
      if ((ev.a === 'res' || ev.a === 'skip') && ev.from === g.host) {
        if (+ev.turn !== g.turn) return;
        if (ev.a === 'res') { g.hist.push({ id: ev.id, n: String(ev.n), s: +ev.s, b: +ev.b }); const r = recOf(ev.id); if (r) api.bubble(r, esc(String(ev.n)) + ' → ' + (+ev.s === 3 ? '홈런!' : ev.s + 'S ' + ev.b + 'B'), 1800); }
        else g.hist.push({ id: curTurn(), skip: true });
        turnNext(+ev.turn); renderBase();
        if (curTurn() === me.id && api.sfx) api.sfx('pop');
      }
      if (ev.a === 'end' && ev.from === g.host) {
        const ids = Array.isArray(ev.win) ? ev.win : [];
        endWith(ids, (ids.length ? nameOf(ids[0]) + ' 홈런! ' : '아무도 못 맞혔어요. ') + '정답은 ' + esc(String(ev.ans || '???')));
      }
    }

    // =============== 반응속도 ===============
    function startReact() {
      g.state = 'wait'; g.out = {}; g.tapped = false;
      open('반응속도'); renderReact();
      if (isHost()) g.timer = setTimeout(() => send({ a: 'go' }), 2500 + Math.random() * 3500);
      tick = setInterval(() => { if (g && g.g === 'react' && !g.over && g.state === 'go' && isHost() && !g.ending && Date.now() - g.goAt > 8000) { g.ending = true; send({ a: 'end', win: [] }); } }, 300);
    }
    function renderReact() {
      const out = g.out[me.id];
      $b.innerHTML = '<button type="button" class="reactb ' + g.state + (out ? ' out' : '') + '">' + (out ? '너무 빨랐어요! 탈락' : g.state === 'wait' ? '초록색이 되면 누르세요…' : '지금 눌러!') + '</button><p class="g2note">초록색이 되기 전에 누르면 탈락이에요.</p>';
      $b.querySelector('.reactb').addEventListener('pointerdown', () => { if (!g || g.over || g.out[me.id] || g.tapped) return; g.tapped = true; send({ a: 'tap', early: g.state !== 'go' }); });
    }
    function reactEvent(ev) {
      if (g.over) return;
      if (ev.a === 'go' && ev.from === g.host) { g.state = 'go'; g.goAt = Date.now(); renderReact(); if (api.sfx) api.sfx('pop'); }
      if (ev.a === 'tap' && g.ids.includes(ev.from)) {
        if (ev.early) {
          g.out[ev.from] = 1; const r = recOf(ev.from); if (r) api.bubble(r, '앗 너무 빨라!', 1500);
          if (ev.from === me.id) renderReact();
          if (isHost() && !g.ending && g.ids.every((id) => g.out[id])) { g.ending = true; send({ a: 'end', win: [] }); }
          return;
        }
        if (isHost() && !g.ending && g.state === 'go') { g.ending = true; send({ a: 'end', win: [ev.from], ms: Date.now() - g.goAt }); }
      }
      if (ev.a === 'end' && ev.from === g.host) { const ids = Array.isArray(ev.win) ? ev.win : []; endWith(ids, ids.length ? nameOf(ids[0]) + ' 승리! (' + (+ev.ms || 0) + 'ms)' : '모두 탈락!'); }
    }

    // =============== 업다운 (턴제) ===============
    function startUpdown(ev) {
      g.order0 = ev && ev.order; turnStart(); g.lo = 1; g.hi = 100;
      if (isHost()) g.secret = 1 + Math.floor(Math.random() * 100);
      open('업다운'); renderUpdown();
      tick = setInterval(() => turnTick(), 300);
    }
    function renderUpdown(msg) {
      const mine = curTurn() === me.id;
      $b.innerHTML = turnBar() + '<div class="udrange"><span>' + g.lo + '</span><i style="left:' + (g.lo - 1) + '%;right:' + (100 - g.hi) + '%"></i><span>' + g.hi + '</span></div><p class="g2note">1~100 중 숫자 하나! 차례대로 외쳐요. 맞히는 사람이 승리.</p>' +
        '<form class="row wform"><input maxlength="3" inputmode="numeric" autocomplete="off" aria-label="숫자" placeholder="' + (mine ? g.lo + '~' + g.hi : '내 차례를 기다려요') + '"' + (mine ? '' : ' disabled') + '><button class="btn primary g-act" type="submit"' + (mine ? '' : ' disabled') + '>외치기</button></form><p class="err wErr" role="alert">' + (msg || '') + '</p>' +
        '<ol class="blog">' + g.hist.slice(-8).reverse().map((h) => '<li class="' + (h.id === me.id ? 'mine' : '') + '"><span>' + esc(nameOf(h.id)) + '</span><b>' + (h.n || '—') + '</b><em>' + (h.skip ? '시간 초과' : h.r === 'ok' ? '정답!' : h.r === 'up' ? '업 ▲' : '다운 ▼') + '</em></li>').join('') + '</ol>';
      const f = $b.querySelector('.wform'), inp = f.querySelector('input');
      f.addEventListener('submit', (e) => {
        e.preventDefault(); if (!g || g.over || curTurn() !== me.id) return;
        const n = Math.round(+inp.value);
        if (!(n >= 1 && n <= 100)) { $b.querySelector('.wErr').textContent = '1~100 사이 숫자'; return; }
        inp.disabled = true; send({ a: 'guess', n, turn: g.turn });
      });
      if (mine) { api.focus(); setTimeout(() => inp.focus(), 40); }
    }
    function updownEvent(ev) {
      if (g.over) return;
      if (ev.a === 'guess' && isHost() && ev.from === curTurn() && +ev.turn === g.turn) {
        const n = Math.round(+ev.n); if (!(n >= 1 && n <= 100)) return;
        const r = n === g.secret ? 'ok' : n < g.secret ? 'up' : 'down';
        send({ a: 'res', id: ev.from, n, r, turn: g.turn });
        if (r === 'ok' && !g.ending) { g.ending = true; send({ a: 'end', win: [ev.from], ans: g.secret }); }
      }
      if ((ev.a === 'res' || ev.a === 'skip') && ev.from === g.host) {
        if (+ev.turn !== g.turn) return;
        if (ev.a === 'res') {
          const n = +ev.n; g.hist.push({ id: ev.id, n, r: ev.r });
          if (ev.r === 'up') g.lo = Math.max(g.lo, n + 1); if (ev.r === 'down') g.hi = Math.min(g.hi, n - 1);
          const rr = recOf(ev.id); if (rr) api.bubble(rr, n + ' ' + (ev.r === 'ok' ? '정답!' : ev.r === 'up' ? '업!' : '다운!'), 1500);
        } else g.hist.push({ id: curTurn(), skip: true });
        turnNext(+ev.turn); renderUpdown();
        if (curTurn() === me.id && api.sfx) api.sfx('pop');
      }
      if (ev.a === 'end' && ev.from === g.host) { const ids = Array.isArray(ev.win) ? ev.win : []; endWith(ids, (ids.length ? nameOf(ids[0]) + ' 정답! ' : '끝! ') + '정답은 ' + (+ev.ans || '?')); }
    }

    // =============== 타자 경주 ===============
    const TYPE_LINES = ['오늘도 열심히 공부한 나 칭찬해', '순무는 세상에서 제일 귀여워', '시험 끝나면 다 같이 놀러 가자', '물 마시고 스트레칭 한 번 하기', '작은 습관이 큰 변화를 만든다', '하늘을 나는 고래를 본 적 있니', '다람쥐 헌 쳇바퀴에 타고파', '간장 공장 공장장은 강 공장장', '내일 할 일을 오늘 끝내면 행복해', '세계수 아래에서 낮잠 자고 싶다', '친구야 같이 공부하자 화이팅', '텃밭에 물 주는 것 잊지 마세요', '경찰청 철창살은 외철창살이다', '고양이는 상자를 정말 좋아해', '천 리 길도 한 걸음부터 시작한다', '오늘 걷지 않으면 내일은 뛰어야 한다', '늦었다고 생각할 때가 가장 빠를 때다', '비 온 뒤에 땅이 더 굳어진다', '밤하늘의 별을 세다 잠이 들었다', '따뜻한 코코아 한 잔이 생각나는 밤', '눈 내리는 숲속 오두막에 불이 켜졌다', '여우와 토끼가 눈밭에서 숨바꼭질한다', '용은 구름 사이로 천천히 날아갔다', '바람이 불어 나뭇잎이 춤을 춘다', '공부는 엉덩이로 한다는 말이 있다', '하루 한 페이지씩 꾸준히 읽어 보자', '지금 이 순간에 집중하면 된다', '실수는 배움으로 가는 지름길이다', '맛있는 떡볶이를 먹으러 가고 싶다', '창밖으로 기차가 지나가는 소리', '어항 속 물고기가 반짝반짝 빛난다', '모든 일에는 다 때가 있는 법이다', '내가 만든 가구를 친구가 샀다니', '로켓은 달을 향해 힘차게 솟아올랐다'];
    // 타수 계산: 한글 한 글자를 자모 수(초성·중성·종성)로 세요
    const jamo = (t) => Array.from(t).reduce((a, ch) => { const c = ch.charCodeAt(0) - 0xac00; return a + (c >= 0 && c < 11172 ? (c % 28 ? 3 : 2) : 1); }, 0);
    function startType(ev) {
      const lines = Array.isArray(ev.lines) && ev.lines.length ? ev.lines : [ev.line || TYPE_LINES[0]];
      g.lines = lines.slice(0, 3).map((l) => String(l).slice(0, 40));
      g.total = g.lines.join('').length; g.li = 0; g.prog = {}; g.res = {}; g.keys = 0; g.miss = 0; g.lastLen = 0; g.sentAt = 0; g.start = 0;
      g.until = g.t0 + 100000;
      open('타자 경주'); renderType();
      tick = setInterval(() => { if (!g || g.g !== 'type' || g.over) return; countdown(g.until); if (isHost() && (Date.now() > g.until || (Object.keys(g.res).length >= g.ids.length)) && !g.ending) typeEnd(); }, 300);
    }
    function typeEnd() { g.ending = true; const order = Object.entries(g.res).sort((a, b) => a[1].t - b[1].t); send({ a: 'end', win: order.length ? [order[0][0]] : [], res: g.res }); }
    function trackHtml() {
      return '<div class="ttrack">' + g.ids.map((id) => { const pr = g.res[id] ? 100 : Math.round((g.prog[id] || 0) * 100); const r = g.res[id]; return '<div class="trow' + (id === me.id ? ' mine' : '') + '"><span class="tn">' + esc(nameOf(id)) + '</span><div class="tbar"><i style="width:' + pr + '%"></i><b style="left:' + pr + '%">' + (r ? '🏁' : '🏃') + '</b></div><span class="tv">' + (r ? r.cpm + '타 ' + r.acc + '%' : pr + '%') + '</span></div>'; }).join('') + '</div>';
    }
    function lineHtml(target, typed) {
      let h = '';
      for (let k = 0; k < target.length; k++) {
        const ch = target[k] === ' ' ? '&nbsp;' : esc(target[k]);
        if (k < typed.length) h += '<span class="' + (typed[k] === target[k] ? 'tok' : 'tbad') + '">' + ch + '</span>';
        else h += '<span class="' + (k === typed.length ? 'tcur' : 'trest') + '">' + ch + '</span>';
      }
      return h;
    }
    function renderType() {
      const done = !!g.res[me.id], target = g.lines[g.li] || '';
      $b.innerHTML = '<p class="g2note">문장 ' + Math.min(g.li + 1, g.lines.length) + ' / ' + g.lines.length + ' · 오타 없이 다 치면 다음 문장으로 넘어가요 (붙여넣기 금지)</p>' +
        (done ? '<p class="typedone">완주! ' + g.res[me.id].cpm + '타 · 정확도 ' + g.res[me.id].acc + '%</p>' :
          '<p class="typeline tline" aria-hidden="true">' + lineHtml(target, '') + '</p><p class="typenext">' + (g.lines[g.li + 1] ? '다음: ' + esc(g.lines[g.li + 1]) : '마지막 문장!') + '</p>' +
          '<input class="typein" maxlength="60" autocomplete="off" spellcheck="false" aria-label="문장 입력">') +
        '<div class="tracks">' + trackHtml() + '</div><p class="err wErr" role="status"></p>';
      if (done) return;
      const inp = $b.querySelector('.typein'), view = $b.querySelector('.tline');
      inp.addEventListener('paste', (e) => e.preventDefault()); inp.addEventListener('drop', (e) => e.preventDefault());
      const update = () => {
        if (!g || g.over) return;
        if (!g.start) g.start = Date.now();
        const v = inp.value, target2 = g.lines[g.li];
        if (v.length > g.lastLen) { g.keys += v.length - g.lastLen; const k = v.length - 1; if (v[k] !== target2[k] && k < target2.length) g.miss++; }
        g.lastLen = v.length;
        view.innerHTML = lineHtml(target2, v);
        let ok = 0; while (ok < v.length && v[ok] === target2[ok]) ok++;
        const before = g.lines.slice(0, g.li).join('').length;
        const prog = (before + ok) / g.total;
        if (Date.now() - g.sentAt > 250) { g.sentAt = Date.now(); send({ a: 'p', v: +prog.toFixed(3) }); }
        if (v === target2 || v.trim() === target2) {
          if (api.sfx) api.sfx('type_line');
          g.li++; g.lastLen = 0;
          if (g.li >= g.lines.length) {
            const sec = Math.max(1, (Date.now() - g.start) / 1000), cpm = Math.round(jamo(g.lines.join('')) / sec * 60), acc = Math.max(0, Math.round((1 - g.miss / Math.max(1, g.keys)) * 100));
            send({ a: 'done', cpm, acc });
            return;
          }
          renderType();
        }
      };
      inp.addEventListener('input', update);
      inp.addEventListener('compositionupdate', () => setTimeout(update, 0));
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const w = $b.querySelector('.wErr'); if (w && inp.value !== g.lines[g.li]) w.textContent = '아직 틀린 곳이 있어요!'; } else if (api.sfx && e.key.length === 1) api.sfx('key'); });
      api.focus(); setTimeout(() => inp.focus(), 40);
    }
    function typeEvent(ev) {
      if (g.over) return;
      if (ev.a === 'p' && g.ids.includes(ev.from)) { g.prog[ev.from] = Math.max(0, Math.min(1, +ev.v || 0)); const t = $b.querySelector('.tracks'); if (t) t.innerHTML = trackHtml(); }
      if (ev.a === 'done' && g.ids.includes(ev.from) && !g.res[ev.from]) {
        g.res[ev.from] = { t: Date.now(), cpm: Math.max(0, Math.min(2000, +ev.cpm || 0)), acc: Math.max(0, Math.min(100, +ev.acc || 0)) };
        const r = recOf(ev.from); if (r) api.bubble(r, '완주! ' + g.res[ev.from].cpm + '타', 1600);
        if (ev.from === me.id) renderType(); else { const t = $b.querySelector('.tracks'); if (t) t.innerHTML = trackHtml(); }
      }
      if (ev.a === 'end' && ev.from === g.host) {
        const ids = Array.isArray(ev.win) ? ev.win : [];
        const res = ev.res && typeof ev.res === 'object' ? ev.res : {};
        const order = Object.entries(res).sort((a, b) => a[1].t - b[1].t);
        const msg = order.length ? order.map(([id, r], k) => (k + 1) + '등 ' + nameOf(id) + ' ' + (+r.cpm || 0) + '타 ' + (+r.acc || 0) + '%').join(' · ') : '시간 끝!';
        endWith(ids, msg);
      }
    }

    // =============== 눈치게임 ===============
    function startNunchi() {
      g.calls = []; g.n = 0; g.sent = false; g.until = g.t0 + 40000;
      open('눈치게임'); renderNunchi();
      tick = setInterval(() => { if (!g || g.g !== 'nunchi' || g.over) return; countdown(g.until); if (isHost() && Date.now() > g.until && !g.ending) nunchiEnd(); }, 300);
    }
    function renderNunchi() {
      const mine = g.calls.some((c) => c.id === me.id);
      $b.innerHTML = '<p class="g2note">1부터 차례로 외쳐요. 0.7초 안에 겹치면 둘 다 탈락, 끝까지 못 외친 사람도 탈락!</p><div class="nlist">' + g.calls.map((c) => '<span class="' + (c.x ? 'x' : '') + '"><b>' + c.n + '</b>' + esc(nameOf(c.id)) + '</span>').join('') + '</div>' +
        '<button type="button" class="btn primary wide g-act ncall"' + (mine || g.sent ? ' disabled' : '') + '>' + (mine ? '외쳤어요!' : (g.n + 1) + '!') + '</button>';
      $b.querySelector('.ncall').addEventListener('click', () => { if (!g || g.over || g.sent || g.calls.some((c) => c.id === me.id)) return; g.sent = true; send({ a: 'call' }); });
    }
    function nunchiEnd() {
      if (g.ending) return; g.ending = true;
      const ok = g.calls.filter((c) => !c.x).map((c) => c.id);
      send({ a: 'end', win: ok, lose: g.ids.filter((id) => !ok.includes(id)) });
    }
    function nunchiEvent(ev) {
      if (g.over) return;
      if (ev.a === 'call' && isHost() && g.ids.includes(ev.from) && !g.calls.some((c) => c.id === ev.from)) {
        const last = g.calls[g.calls.length - 1], clash = last && !last.x && Date.now() - last.t < 700;
        send(clash ? { a: 'num', id: ev.from, n: last.n, clash: last.id } : { a: 'num', id: ev.from, n: g.n + 1 });
        const left = g.ids.filter((id) => !g.calls.some((c) => c.id === id));
        if (left.length <= 1) setTimeout(() => { if (g && !g.over) nunchiEnd(); }, 900);
      }
      if (ev.a === 'num' && ev.from === g.host) {
        if (ev.clash) { const c = g.calls.find((x) => x.id === ev.clash); if (c) c.x = 1; g.calls.push({ id: ev.id, n: +ev.n, x: 1, t: Date.now() }); [ev.id, ev.clash].forEach((id) => { const r = recOf(id); if (r) api.bubble(r, '겹쳤다!', 1500); }); }
        else { g.n = +ev.n; g.calls.push({ id: ev.id, n: +ev.n, t: Date.now() }); const r = recOf(ev.id); if (r) api.bubble(r, ev.n + '!', 1200); }
        renderNunchi();
      }
      if (ev.a === 'end' && ev.from === g.host) { const w = Array.isArray(ev.win) ? ev.win : []; endWith(w, w.length ? '눈치 백단: ' + w.map(nameOf).join(', ') : '모두 탈락!'); }
    }

    // =============== 폭탄 돌리기 ===============
    function startBomb(ev) {
      g.holder = ev.holder; g.until = g.t0 + (+ev.fuse || 20000); g.passing = false; g.got = Date.now();
      open('폭탄 돌리기'); renderBomb();
      tick = setInterval(() => { if (!g || g.g !== 'bomb' || g.over) return; $s.textContent = '언제 터질지 몰라요!'; if (isHost() && Date.now() > g.until && !g.ending) { g.ending = true; send({ a: 'boom', id: g.holder }); } }, 200);
    }
    function renderBomb() {
      const mine = g.holder === me.id;
      $b.innerHTML = '<div class="bombv' + (mine ? ' mine' : '') + '"><span>💣</span></div><p class="g2note">' + (mine ? '폭탄이 나한테 있어요! 빨리 넘겨요' : esc(nameOf(g.holder)) + '님이 폭탄을 들고 있어요') + '</p>' + (mine ? '<button type="button" class="btn primary wide g-act">넘기기!</button>' : '');
      const b = $b.querySelector('.g-act'); if (b) b.addEventListener('click', () => { if (!g || g.over || g.holder !== me.id || g.passing || Date.now() - g.got < 600) return; g.passing = true; send({ a: 'pass' }); });
      const r = recOf(g.holder); if (r) api.bubble(r, '💣', 1200);
    }
    function bombEvent(ev) {
      if (g.over) return;
      if (ev.a === 'pass' && isHost() && ev.from === g.holder) { const others = g.ids.filter((id) => id !== ev.from); if (others.length) send({ a: 'hold', id: others[Math.floor(Math.random() * others.length)] }); }
      if (ev.a === 'hold' && ev.from === g.host && g.ids.includes(ev.id)) { g.holder = ev.id; g.passing = false; g.got = Date.now(); renderBomb(); if (api.sfx) api.sfx('pop'); }
      if (ev.a === 'boom' && ev.from === g.host) { const r = recOf(ev.id); if (r && r.walker) r.walker.start('sad', 3); if (r) api.heartsBurst && api.bubble(r, '펑!!', 2000); endWith(g.ids.filter((id) => id !== ev.id), '펑! ' + nameOf(ev.id) + '님이 폭탄을 들고 있었어요'); }
    }

    // =============== 암산 대결 ===============
    // 암산 문제: 1 덧셈·뺄셈 → 2 사칙연산 → 3 1차·2차함수 → 4 제곱·제곱근 → 5 미적분 → 6 극한·수열 (단계가 오를수록 앞 단계도 섞여요)
    const MATH_LV = ['덧셈·뺄셈', '사칙연산', '1차·2차함수', '제곱·제곱근', '미분·적분', '극한·수열'];
    const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const sgn = (n) => (n < 0 ? '- ' + -n : '+ ' + n);
    const MQ = {
      1: [() => { const a = R(120, 899), b = R(45, 399), c = R(11, 99); return [a + ' + ' + b + ' - ' + c, a + b - c]; },
          () => { const a = R(23, 97), b = R(110, 480); return ['□ + ' + a + ' = ' + (a + b) + '  (□는?)', b]; },
          () => { const a = R(500, 999), b = R(150, 480), c = R(100, 300); return [a + ' - ' + b + ' - ' + c, a - b - c]; },
          () => { const a = R(15, 60), b = R(15, 60); return [a + ' - ' + (a + b), -b]; }],
      2: [() => { const a = R(6, 19), b = R(4, 13), c = R(10, 99); return [a + ' × ' + b + ' + ' + c, a * b + c]; },
          () => { const b = R(3, 12), q = R(4, 19), c = R(2, 9); return [b * q + ' ÷ ' + b + ' × ' + c, q * c]; },
          () => { const a = R(3, 15), b = R(2, 15), c = R(3, 9); return ['(' + a + ' + ' + b + ') × ' + c + ' - ' + a, (a + b) * c - a]; },
          () => { const d = R(3, 9), e = R(2, 7), q = R(3, 12); return [q * (d + e) + ' ÷ (' + d + ' + ' + e + ')', q]; },
          () => { const a = R(12, 40), b = R(3, 9), c = R(2, 6); return [a + ' - ' + b + ' × ' + c, a - b * c]; }],
      3: [() => { const a = R(2, 9), b = R(-15, 15), x = R(-6, 9); return ['f(x) = ' + a + 'x ' + sgn(b) + ' 일 때 f(' + x + ')', a * x + b]; },
          () => { const a = R(2, 9), x = R(-8, 12), b = R(-20, 20); return [a + 'x ' + sgn(b) + ' = ' + (a * x + b) + ' 일 때 x', x]; },
          () => { const m = R(-6, 7) || 3, x1 = R(-4, 3), y1 = R(-9, 9), dx = R(1, 5); return ['두 점 (' + x1 + ', ' + y1 + '), (' + (x1 + dx) + ', ' + (y1 + m * dx) + ')을 지나는 직선의 기울기', m]; },
          () => { const r1 = R(-6, 6), r2 = R(-6, 9); const b = -(r1 + r2), c = r1 * r2; return ['x² ' + sgn(b) + 'x ' + sgn(c) + ' = 0 의 두 근의 합', r1 + r2]; },
          () => { const r1 = R(-7, 7), r2 = R(-7, 7); const b = -(r1 + r2), c = r1 * r2; return ['x² ' + sgn(b) + 'x ' + sgn(c) + ' = 0 의 두 근의 곱', c]; },
          () => { const h = R(-5, 6), k = R(-9, 12); return ['y = x² ' + sgn(-2 * h) + 'x ' + sgn(h * h + k) + ' 꼭짓점의 y좌표', k]; },
          () => { const a = R(2, 4), b = R(-6, 6), c = R(-9, 9), x = R(-3, 4); return ['f(x) = ' + a + 'x² ' + sgn(b) + 'x ' + sgn(c) + ' 일 때 f(' + x + ')', a * x * x + b * x + c]; }],
      4: [() => { const n = R(11, 32); return ['√' + n * n, n]; },
          () => { const n = R(13, 35); return [n + '²', n * n]; },
          () => { const k = pick([2, 3, 5, 6, 7]), a = R(2, 9); return ['√' + k * a * a + ' × √' + k, k * a]; },
          () => { const t = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15], [20, 21, 29]]); return ['√(' + t[0] + '² + ' + t[1] + '²)', t[2]]; },
          () => { const a = R(2, 12), b = R(4, 15); return ['(√' + a + ')² + √' + b * b, a + b]; },
          () => { const n = R(2, 6); return [n + '³ - √' + (n * n * n * n), n * n * n - n * n]; },
          () => { const a = R(11, 29), b = R(1, 9); return ['(' + a + ' + ' + b + ')(' + a + ' - ' + b + ')', a * a - b * b]; }],
      5: [() => { const a = R(1, 4), b = R(-6, 6), c = R(-9, 9), x = R(-3, 3); return ["f(x) = " + a + "x³ " + sgn(b) + "x² " + sgn(c) + "x 일 때 f'(" + x + ")", 3 * a * x * x + 2 * b * x + c]; },
          () => { const a = R(1, 6), k = R(2, 5), b = R(1, 9); return ['∫₀^' + k + ' (' + 2 * a + 'x + ' + b + ') dx', a * k * k + b * k]; },
          () => { const k = R(2, 4), a = R(1, 3); return ['∫₁^' + k + ' ' + 3 * a + 'x² dx', a * (k * k * k - 1)]; },
          () => { const n = R(2, 5), x = R(1, 3); return ['d/dx (x^' + n + ') 의 x = ' + x + ' 값', n * Math.pow(x, n - 1)]; },
          () => { const h = R(-6, 8), c = R(-9, 9); return ["f(x) = x² " + sgn(-2 * h) + "x " + sgn(c) + " 에서 f'(x) = 0 이 되는 x", h]; },
          () => { const k = R(1, 4); return ['∫₋' + k + '^' + k + ' (x³ + 3) dx', 6 * k]; }],
      6: [() => { const a = R(2, 12); return ['lim(x→' + a + ') (x² - ' + a * a + ') / (x - ' + a + ')', 2 * a]; },
          () => { const r = R(2, 7), c = R(1, 5), d = R(1, 9), e = R(1, 9); return ['lim(n→∞) (' + r * c + 'n + ' + d + ') / (' + c + 'n - ' + e + ')', r]; },
          () => { const a = R(-5, 9), d = R(2, 7), n = R(8, 20); return ['등차수열 a₁ = ' + a + ', 공차 ' + d + ' 일 때 a' + n, a + (n - 1) * d]; },
          () => { const a = R(1, 5), r = R(2, 3), n = R(4, 6); return ['등비수열 a₁ = ' + a + ', 공비 ' + r + ' 일 때 a' + n, a * Math.pow(r, n - 1)]; },
          () => { const n = R(10, 40); return ['1 + 2 + 3 + … + ' + n, n * (n + 1) / 2]; },
          () => { const n = R(4, 9); return ['Σ(k=1~' + n + ') k²', n * (n + 1) * (2 * n + 1) / 6]; },
          () => { const a = R(3, 9), n = R(5, 12); return ['Σ(k=1~' + n + ') (' + 2 + 'k + ' + a + ')', n * (n + 1) + a * n]; },
          () => { const k = R(2, 9); return ['lim(x→0) sin(' + k + 'x) / x', k]; }]
    };
    function mkQ(lv) {
      lv = Math.max(1, Math.min(6, +lv || 1));
      const L = Math.random() < 0.55 ? lv : R(1, lv);
      let [q, ans] = pick(MQ[L])();
      q = q.replace(/([^0-9])1x/g, '$1x').replace(/ [+-] 0x[²³]?/g, '').replace(/ [+-] 0(?=[ )]|$)/g, '').replace(/ {2,}/g, ' ');
      return { q, ans };
    }
    function startMath(ev) {
      g.score = {}; g.round = 0; g.cur = null; g.ids.forEach((id) => { g.score[id] = 0; }); g.lv = Math.max(1, Math.min(6, +(ev && ev.lv) || 1));
      open('암산 대결 · ' + g.lv + '단계 ' + MATH_LV[g.lv - 1]); $b.innerHTML = '<p class="g2note">' + g.lv + '단계 (' + MATH_LV.slice(0, g.lv).join(', ') + ') · 5문제! 먼저 맞히면 1점. 곧 시작해요…</p>';
      if (isHost()) g.timer = setTimeout(nextMath, 1500);
      tick = setInterval(() => { if (!g || g.g !== 'math' || g.over || !g.cur) return; const l = Math.max(0, Math.ceil((g.cur.until - Date.now()) / 1000)); $s.textContent = g.round + '/5 · ' + l + '초'; if (isHost() && Date.now() > g.cur.until && !g.cur.done) { g.cur.done = true; send({ a: 'miss' }); } }, 300);
    }
    function nextMath() {
      if (!g || g.over || g.g !== 'math') return;
      if (g.round >= 5) { const best = Math.max(...g.ids.map((i) => g.score[i] || 0)); send({ a: 'end', win: best > 0 ? g.ids.filter((i) => g.score[i] === best) : [] }); return; }
      const q = mkQ(g.lv); g.ans = q.ans; send({ a: 'q', q: q.q, r: g.round + 1 });
    }
    function renderMath(msg) {
      $b.innerHTML = '<p class="mathq' + (g.cur.q.length > 16 ? ' long' : '') + '">' + esc(g.cur.q) + (/[=]|의|일 때|기울기/.test(g.cur.q) ? '' : ' = ?') + '</p><form class="row wform"><input maxlength="8" autocomplete="off" aria-label="답"><button class="btn primary g-act" type="submit">정답</button></form><p class="err wErr" role="alert">' + (msg || '') + '</p><p class="g2note">' + g.ids.map((id) => esc(nameOf(id)) + ' ' + (g.score[id] || 0) + '점').join(' · ') + '</p>';
      const f = $b.querySelector('.wform'), inp = f.querySelector('input');
      f.addEventListener('submit', (e) => { e.preventDefault(); if (!g || g.over || g.cur.done) return; const v = inp.value.trim(); inp.value = ''; if (v) send({ a: 'ans', v, r: g.round }); });
      api.focus(); setTimeout(() => inp.focus(), 40);
    }
    function mathEvent(ev) {
      if (g.over) return;
      if (ev.a === 'q' && ev.from === g.host) { g.round = +ev.r; g.cur = { q: String(ev.q).slice(0, 80), until: Date.now() + 10000 + (g.lv || 1) * 5000, done: false }; renderMath(); }
      if (ev.a === 'ans' && isHost() && g.cur && !g.cur.done && +ev.r === g.round && g.ids.includes(ev.from)) { if (+ev.v === g.ans) { g.cur.done = true; send({ a: 'ok', id: ev.from }); } else send({ a: 'no', id: ev.from }); }
      if (ev.a === 'no' && ev.from === g.host && ev.id === me.id) { const e = $b.querySelector('.wErr'); if (e) e.textContent = '땡!'; if (api.sfx) api.sfx('bad'); }
      if (ev.a === 'ok' && ev.from === g.host && g.cur) { g.cur.done = true; if (api.sfx) api.sfx(ev.id === me.id ? 'ding' : 'pop'); g.score[ev.id] = (g.score[ev.id] || 0) + 1; const r = recOf(ev.id); if (r) api.bubble(r, '정답!', 1200); renderMath(nameOf(ev.id) + ' 정답!'); if (isHost()) g.timer = setTimeout(nextMath, 1500); }
      if (ev.a === 'miss' && ev.from === g.host && g.cur) { g.cur.done = true; renderMath('시간 초과!'); if (isHost()) g.timer = setTimeout(nextMath, 1500); }
      if (ev.a === 'end' && ev.from === g.host) { const w = Array.isArray(ev.win) ? ev.win : []; endWith(w, w.length ? w.map(nameOf).join(', ') + ' 승리!' : '무승부!'); }
    }

    // =============== 주사위 대결 ===============
    function startDice() {
      g.rolls = {}; g.dur = 10; g.rolled = false;
      open('주사위 대결'); renderDice();
      tick = setInterval(() => { if (!g || g.g !== 'dice' || g.over) return; timerText(); if (isHost() && Date.now() > g.t0 + 10000) diceEnd(); }, 300);
    }
    function renderDice() {
      $b.innerHTML = '<div class="dicegrid">' + g.ids.map((id) => '<div class="dc' + (id === me.id ? ' mine' : '') + '"><b>' + esc(nameOf(id)) + '</b><span>' + (g.rolls[id] ? '🎲 ' + g.rolls[id][0] + ' + ' + g.rolls[id][1] + ' = <b>' + (g.rolls[id][0] + g.rolls[id][1]) + '</b>' : '…') + '</span></div>').join('') + '</div>' + (g.rolls[me.id] ? '' : '<button type="button" class="btn primary wide g-act">주사위 굴리기</button>');
      const b = $b.querySelector('.g-act'); if (b) b.addEventListener('click', () => { if (!g || g.over || g.rolled) return; g.rolled = true; send({ a: 'roll' }); });
    }
    function diceEnd() { if (!g || g.ending) return; g.ending = true; const sum = (id) => (g.rolls[id] ? g.rolls[id][0] + g.rolls[id][1] : 0); const best = Math.max(0, ...g.ids.map(sum)); send({ a: 'end', win: best ? g.ids.filter((i) => sum(i) === best) : [] }); }
    function diceEvent(ev) {
      if (g.over) return;
      if (ev.a === 'roll' && isHost() && g.ids.includes(ev.from) && !g.rolls[ev.from]) { send({ a: 'res', id: ev.from, d: [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)] }); if (Object.keys(g.rolls).length >= g.ids.length) setTimeout(diceEnd, 900); }
      if (ev.a === 'res' && ev.from === g.host && Array.isArray(ev.d)) { g.rolls[ev.id] = ev.d.slice(0, 2).map((n) => Math.max(1, Math.min(6, +n || 1))); const r = recOf(ev.id); if (r) api.bubble(r, '🎲 ' + (g.rolls[ev.id][0] + g.rolls[ev.id][1]), 1600); renderDice(); }
      if (ev.a === 'end' && ev.from === g.host) { const w = Array.isArray(ev.win) ? ev.win : []; endWith(w, w.length ? w.map(nameOf).join(', ') + ' 승리!' : '아무도 안 굴렸어요'); }
    }

    // =============== 빙고 ===============
    const BINGO_SEC = 120, BINGO_LINES = 3;
    const LINES = (() => { const L = []; for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map((j) => i * 5 + j)); L.push([0, 1, 2, 3, 4].map((j) => j * 5 + i)); } L.push([0, 6, 12, 18, 24]); L.push([4, 8, 12, 16, 20]); return L; })();
    const countLines = (m) => LINES.filter((l) => l.every((i) => m[i])).length;
    function startBingo() {
      const nums = []; for (let i = 1; i <= 40; i++) nums.push(i);
      nums.sort(() => Math.random() - 0.5);
      g.board = nums.slice(0, 25); g.mark = g.board.map((_, i) => i === 12); g.called = [];
      g.until = g.t0 + BINGO_SEC * 1000;
      open('빙고'); renderBingo();
      tick = setInterval(() => {
        if (!g || g.g !== 'bingo' || g.over) return;
        countdown(g.until, g.called.length ? '방금 ' + g.called[g.called.length - 1] : '');
        if (isHost() && Date.now() > g.until && !g.ending) { g.ending = true; send({ a: 'end', win: [] }); }
      }, 300);
      if (isHost()) {
        const left = []; for (let i = 1; i <= 40; i++) left.push(i); left.sort(() => Math.random() - 0.5);
        g.callT = setInterval(() => { if (!g || g.g !== 'bingo' || g.over || !left.length) return clearInterval(g && g.callT); send({ a: 'call', n: left.pop() }); }, 2600);
      }
    }
    function renderBingo(msg) {
      const lines = countLines(g.mark);
      $b.innerHTML = '<p class="g2note">불린 숫자를 눌러서 지워요. 가운데는 공짜. ' + BINGO_LINES + '줄이면 "빙고!"</p><div class="bgrid">' +
        g.board.map((n, i) => '<button type="button" class="g-act' + (g.mark[i] ? ' on' : '') + (g.called.includes(n) && !g.mark[i] ? ' hot' : '') + '" data-i="' + i + '">' + (i === 12 ? '★' : n) + '</button>').join('') + '</div>' +
        '<button type="button" class="btn primary wide g-act" id="bingoBtn"' + (lines >= BINGO_LINES ? '' : ' disabled') + '>빙고! (' + lines + '/' + BINGO_LINES + '줄)</button><p class="err wErr" role="alert">' + (msg || '') + '</p>';
      $b.querySelectorAll('.bgrid button').forEach((b) => b.addEventListener('click', () => {
        if (g.over) return;
        const i = +b.dataset.i, n = g.board[i];
        if (i === 12 || g.mark[i]) return;
        if (!g.called.includes(n)) { renderBingo(n + '은(는) 아직 안 불렸어요'); return; }
        g.mark[i] = true; renderBingo();
      }));
      $b.querySelector('#bingoBtn').addEventListener('click', () => { if (!g.over && countLines(g.mark) >= BINGO_LINES) send({ a: 'bingo', b: g.board, m: g.mark.map((x) => (x ? 1 : 0)).join('') }); });
    }
    function bingoEvent(ev) {
      if (g.over) return;
      if (ev.a === 'call' && ev.from === g.host) { const n = +ev.n; if (n >= 1 && n <= 40 && !g.called.includes(n)) g.called.push(n); renderBingo(); api.sfx && api.sfx('pop'); }
      if (ev.a === 'bingo' && isHost() && Array.isArray(ev.b) && ev.b.length === 25 && /^[01]{25}$/.test(String(ev.m))) {
        const m = String(ev.m).split('').map((x, i) => x === '1' && (i === 12 || g.called.includes(+ev.b[i])));
        if (countLines(m) >= BINGO_LINES) send({ a: 'end', win: [ev.from] });
      }
      if (ev.a === 'end' && ev.from === g.host) { clearInterval(g.callT); const ids = Array.isArray(ev.win) ? ev.win : []; endWith(ids, ids.length ? nameOf(ids[0]) + ' 빙고!' : '시간 끝! 아무도 빙고를 못 했어요'); }
    }

    // =============== 라이어 게임 ===============
    const LIAR_TURN = 20, LIAR_VOTE = 20;
    function startLiar(ev) {
      g.word = String(ev.word || ''); g.cat = String(ev.cat || ''); g.liar = ev.liar;
      g.order = (Array.isArray(ev.order) ? ev.order : g.ids).filter((id) => g.ids.includes(id));
      g.hints = []; g.turn = 0; g.phase = 'hint'; g.until = Date.now() + LIAR_TURN * 1000 + 3000; g.votes = {};
      open('라이어 게임'); renderLiar();
      tick = setInterval(() => {
        if (!g || g.g !== 'liar' || g.over) return;
        countdown(g.until, g.phase === 'hint' ? nameOf(g.order[g.turn]) + ' 설명' : g.phase === 'vote' ? '투표' : '라이어 정답');
        if (!isHost() || Date.now() < g.until + 500 || g.sentFor === g.phase + g.turn) return;
        g.sentFor = g.phase + g.turn;
        if (g.phase === 'hint') send({ a: 'hint', by: g.order[g.turn], x: '(패스)' });
        else if (g.phase === 'vote') tallyLiar();
        else if (g.phase === 'guess') send({ a: 'end', win: g.ids.filter((id) => id !== g.liar), msg: '라이어가 정답을 못 맞혔어요' });
      }, 300);
    }
    function tallyLiar() {
      const cnt = {}; Object.values(g.votes).forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; });
      const best = Math.max(0, ...Object.values(cnt));
      const top = Object.keys(cnt).filter((id) => cnt[id] === best);
      send({ a: 'reveal', top: best ? top : [] });
    }
    function renderLiar(msg) {
      const amLiar = g.liar === me.id;
      let h = '<div class="liarcard">' + (amLiar ? '<b>당신은 라이어!</b><span>주제: ' + esc(g.cat) + ' · 들키지 말고 아는 척 설명하세요</span>' : '<b>제시어: ' + esc(g.word) + '</b><span>주제: ' + esc(g.cat) + ' · 라이어는 제시어를 몰라요</span>') + '</div>';
      h += '<ol class="blog">' + g.hints.map((x) => '<li><span>' + esc(nameOf(x.by)) + '</span><b>' + esc(x.t) + '</b></li>').join('') + '</ol>';
      if (g.phase === 'hint') {
        const mine = g.order[g.turn] === me.id;
        h += '<form class="row wform"><input maxlength="20" autocomplete="off" aria-label="설명" placeholder="' + (mine ? '한 마디로 설명하기' : esc(nameOf(g.order[g.turn])) + ' 차례') + '"' + (mine ? '' : ' disabled') + '><button class="btn primary g-act" type="submit"' + (mine ? '' : ' disabled') + '>말하기</button></form>';
      } else if (g.phase === 'vote') {
        h += '<p class="g2note"><b>라이어는 누구?</b> ' + (g.votes[me.id] ? '투표했어요 (' + Object.keys(g.votes).length + '/' + g.ids.length + ')' : '한 명을 골라요') + '</p><div class="vgrid">' +
          g.ids.filter((id) => id !== me.id).map((id) => '<button type="button" class="btn g-act' + (g.votes[me.id] === id ? ' primary' : '') + '" data-v="' + esc(id) + '"' + (g.votes[me.id] ? ' disabled' : '') + '>' + esc(nameOf(id)) + '</button>').join('') + '</div>';
      } else if (g.phase === 'guess') {
        h += '<p class="g2note">' + esc(nameOf(g.liar)) + '이(가) 라이어였어요! 제시어를 맞히면 라이어 역전승</p>' + (amLiar ? '<form class="row wform"><input maxlength="10" autocomplete="off" aria-label="제시어 추측" placeholder="제시어는?"><button class="btn primary g-act" type="submit">맞히기</button></form>' : '');
      }
      h += '<p class="err wErr" role="alert">' + (msg || '') + '</p>';
      $b.innerHTML = h;
      const f = $b.querySelector('.wform');
      if (f) {
        const inp = f.querySelector('input');
        f.addEventListener('submit', (e) => {
          e.preventDefault(); const t = inp.value.trim(); if (!t || g.over) return;
          if (g.phase === 'hint') send({ a: 'hint', by: me.id, x: t.slice(0, 20) });
          if (g.phase === 'guess') send({ a: 'lguess', w: t.slice(0, 10) });
        });
        if (!inp.disabled) { api.focus(); setTimeout(() => inp.focus(), 40); }
      }
      $b.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { if (!g.votes[me.id]) send({ a: 'vote', id: b.dataset.v }); }));
    }
    function liarEvent(ev) {
      if (g.over) return;
      if (ev.a === 'hint' && g.phase === 'hint' && ev.by === g.order[g.turn] && (ev.from === ev.by || ev.from === g.host)) {
        g.hints.push({ by: ev.by, t: String(ev.x || '').slice(0, 20) });
        const r = recOf(ev.by); if (r) api.bubble(r, esc(String(ev.x || '')), 2400);
        g.turn++;
        if (g.turn >= g.order.length) { g.phase = 'vote'; g.until = Date.now() + LIAR_VOTE * 1000; }
        else g.until = Date.now() + LIAR_TURN * 1000;
        renderLiar();
      }
      if (ev.a === 'vote' && g.phase === 'vote' && g.ids.includes(ev.from) && !g.votes[ev.from] && g.ids.includes(ev.id) && ev.id !== ev.from) {
        g.votes[ev.from] = ev.id; renderLiar();
        if (isHost() && Object.keys(g.votes).length >= g.ids.length && g.sentFor !== 'vote' + g.turn) { g.sentFor = 'vote' + g.turn; tallyLiar(); }
      }
      if (ev.a === 'reveal' && ev.from === g.host && g.phase === 'vote') {
        const top = Array.isArray(ev.top) ? ev.top : [];
        if (top.length === 1 && top[0] === g.liar) { g.phase = 'guess'; g.until = Date.now() + 20000; renderLiar(); }
        else if (isHost()) send({ a: 'end', win: [g.liar], msg: '라이어를 못 찾았어요! 라이어는 ' + nameOf(g.liar) });
      }
      if (ev.a === 'lguess' && isHost() && ev.from === g.liar && g.phase === 'guess') {
        const ok = String(ev.w || '').replace(/\s/g, '') === g.word;
        send({ a: 'end', win: ok ? [g.liar] : g.ids.filter((id) => id !== g.liar), msg: ok ? '라이어가 제시어 "' + g.word + '"를 맞혀서 역전승!' : '라이어가 "' + String(ev.w || '').slice(0, 10) + '"라고 했지만 정답은 "' + g.word + '"' });
      }
      if (ev.a === 'end' && ev.from === g.host) { const ids = Array.isArray(ev.win) ? ev.win : []; endWith(ids, esc(String(ev.msg || '끝!'))); }
    }

    // 눈싸움 중 친구 클릭 가로채기
    function intercept(rec) { return snowClick(rec); }

    // 게임을 연 사람이 나가면 멈춘 채로 남지 않게 정리
    function peerLeft(id) {
      if (!g || g.over) return;
      if (g.host === id) { api.toast('게임을 연 친구가 나가서 게임이 끝났어요', 2500); close(); }
    }
    return { start, onEvent, intercept, get active() { return !!g; }, close, peerLeft };
  }

  root.EB_GAMES2 = { init };
})(typeof window !== 'undefined' ? window : globalThis);
