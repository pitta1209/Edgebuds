// 도박장: 하트를 걸고 혼자 하는 게임 6개 (슬롯머신, 홀짝, 블랙잭, 룰렛, 하이로우, 동물 경주)
// 집이 아주 조금 유리해요(오래 하면 조금씩 잃어요). 하루 티켓 20장: 한 판에 1장.
// 블랙잭·룰렛·동물 경주는 친구들과 같은 테이블에서도 할 수 있어요(티켓이 있어야 참여).
(function (root) {
  const BETS = [10, 50, 100, 200], TICKETS = 20;
  const GAMES = { slot: ['슬롯머신', '🎰', '같은 그림 3개면 대박'], oddeven: ['홀짝', '🎲', '주사위 두 개 합이 홀일까 짝일까'], bj: ['블랙잭', '🃏', '21에 가깝게, 넘으면 끝'], roul: ['룰렛', '🎡', '색깔·숫자·구간에 걸기'], hilo: ['하이로우', '🔼', '다음 카드가 높을까 낮을까'], race: ['동물 경주', '🏇', '1등 할 동물에 걸기'] };
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const rnd = (n) => Math.floor(Math.random() * n);

  function init(api) {
    const { $, load, store, esc, sysLog } = api;
    let st = load('eb_casino', null); if (!st || st.d !== dayKey() || st.tk == null) st = { d: dayKey(), tk: 0, net: 0 };
    const save = () => store('eb_casino', st);
    const snd = (k) => { if (api.sfx) api.sfx(k); };
    let bet = BETS[0];
    const MULTI = { cbj: '🃏 블랙잭 테이블', croul: '🎡 같이 룰렛', crace: '🏇 같이 동물 경주' };
    function canBet(n) {
      if (left() <= 0) { api.toast('오늘 티켓 ' + TICKETS + '장을 다 썼어요. 내일 또 와요!', 2200); return false; }
      if (!api.spendHearts(n)) { api.toast('하트가 ' + n + '개 필요해요', 1600); return false; }
      st.tk += 1; st.net -= n; save(); return true;
    }
    function left() { if (st.d !== dayKey()) { st = { d: dayKey(), tk: 0, net: 0 }; save(); } return Math.max(0, TICKETS - st.tk); }
    // 판이 안 열렸을 때 티켓과 하트를 돌려줘요
    function refund(n) { st.tk = Math.max(0, st.tk - 1); st.net += n; save(); api.addHearts(n, '도박장 환불'); }
    function pay(n, why) { if (n > 0) { api.addHearts(n, why); st.net += n; save(); } }

    // ---------- 바깥 카드 ----------
    function render() {
      const box = $('casinoBox'); if (!box) return;
      const tl = left();
      box.innerHTML = '<section class="card casino-card"><header class="ch"><b>🎰 도박장</b><span class="sub">🎟 티켓 ' + tl + ' / ' + TICKETS + ' · 오늘 ' + (st.net >= 0 ? '+' : '') + st.net + '</span></header>' +
        '<div class="casg">' + Object.entries(GAMES).map(([k, [n, ic, d]]) => '<button type="button" class="gcard cg" data-cas="' + k + '"><span class="ci">' + ic + '</span><b>' + n + '</b><span>' + d + '</span></button>').join('') + '</div>' +
        '<div class="casmulti"><b>👥 친구랑 같이</b>' + Object.entries(MULTI).map(([k, n]) => '<button type="button" class="btn sm" data-mt="' + k + '">' + n + '</button>').join('') + '</div>' +
        '<p class="hint">하루 티켓 ' + TICKETS + '장, 한 판에 1장씩 써요 (모든 게임 같이). 티켓이 없으면 같이 하기에도 못 들어가요. 집이 아주 조금 유리해서 오래 하면 조금씩 잃어요.</p></section>';
      box.querySelectorAll('[data-cas]').forEach((b) => b.addEventListener('click', () => { if (left() <= 0) { api.toast('오늘 티켓을 다 썼어요. 내일 또 와요!', 2000); return; } openGame(b.dataset.cas); }));
      box.querySelectorAll('[data-mt]').forEach((b) => b.addEventListener('click', () => {
        if (left() <= 0) { api.toast('티켓이 없으면 테이블을 열 수 없어요', 2000); return; }
        if (cur || T) { api.toast('이미 도박장 창이 열려 있어요', 1600); return; }
        if (api.lobbyOpen) api.lobbyOpen(b.dataset.mt);
      }));
    }

    // ---------- 게임 창 ----------
    let cur = null;
    function openGame(k) {
      if (cur || T) return;
      const ov = document.createElement('div'); ov.className = 'casino';
      ov.innerHTML = '<div class="cpanel"><header><b>' + GAMES[k][1] + ' ' + GAMES[k][0] + '</b><span class="cbal"></span><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header>' +
        '<div class="cbets">걸 하트 ' + BETS.map((b) => '<button type="button" data-bet="' + b + '" aria-pressed="' + (b === bet) + '">' + b + '</button>').join('') + '</div><div class="cbody"></div><p class="cmsg" role="status"></p></div>';
      document.body.appendChild(ov); api.dragging(true);
      const body = ov.querySelector('.cbody'), msg = ov.querySelector('.cmsg'), bal = ov.querySelector('.cbal');
      const upd = () => { bal.textContent = '🎟 ' + left() + ' · ♥ ' + api.hearts() + ' · 오늘 ' + (st.net >= 0 ? '+' : '') + st.net; };
      upd(); const balT = setInterval(upd, 500);
      ov.querySelectorAll('[data-bet]').forEach((b) => b.addEventListener('click', () => { bet = +b.dataset.bet; ov.querySelectorAll('[data-bet]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
      const close = () => { clearInterval(balT); if (cur && cur.stop) cur.stop(); cur = null; ov.remove(); api.dragging(false); render(); };
      ov.querySelector('[data-x]').addEventListener('click', close);
      const say = (t, cls) => { msg.textContent = t; msg.className = 'cmsg ' + (cls || ''); };
      cur = G[k](body, say) || {};
    }
    const btns = (arr) => '<div class="cact">' + arr.map(([a, l, cls]) => '<button type="button" class="btn ' + (cls || '') + '" data-a="' + a + '">' + l + '</button>').join('') + '</div>';

    const G = {
      // 슬롯머신
      slot(body, say) {
        const SYM = ['🍒', '🍋', '🔔', '⭐', '💎', '🦌'], W = [32, 26, 18, 12, 8, 4], PAY = [5, 8, 12, 25, 50, 150];
        const pick = () => { let r = rnd(100); for (let i = 0; i < W.length; i++) { if (r < W[i]) return i; r -= W[i]; } return 0; };
        body.innerHTML = '<div class="reels"><span>🍒</span><span>⭐</span><span>💎</span></div><p class="ctable">3개 같으면: ' + SYM.map((s, i) => s + '×' + PAY[i]).join(' ') + ' · 🍒 2개면 ×2</p>' + btns([['spin', '돌리기', 'primary']]);
        const reels = body.querySelectorAll('.reels span'); let busy = false, timers = [];
        body.querySelector('[data-a=spin]').addEventListener('click', () => {
          if (busy || !canBet(bet)) return; busy = true; say('');
          const res = [pick(), pick(), pick()];
          reels.forEach((r, i) => { r.classList.add('spin'); const t = setInterval(() => { r.textContent = SYM[rnd(6)]; snd('spin'); }, 70); timers.push(t); setTimeout(() => { clearInterval(t); r.classList.remove('spin'); r.textContent = SYM[res[i]]; snd('card'); if (i === 2) end(); }, 700 + i * 450); });
          const end = () => {
            busy = false; let m = 0;
            if (res[0] === res[1] && res[1] === res[2]) m = PAY[res[0]]; else if (res.filter((x) => x === 0).length === 2) m = 2;
            if (m) { pay(bet * m, '슬롯머신 ×' + m); say((m >= 25 ? '대박!! ' : '당첨! ') + '×' + m + ' → ' + bet * m + '하트', 'win'); snd(m >= 25 ? 'jackpot' : 'win'); if (m >= 50) sysLog('🎰 슬롯머신 ×' + m + ' 대박! ' + bet * m + '하트', true); }
            else { say('꽝… 다시 돌려 볼까요?', 'lose'); snd('lose'); }
          };
        });
        return { stop() { timers.forEach(clearInterval); } };
      },
      // 홀짝
      oddeven(body, say) {
        const D = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        body.innerHTML = '<div class="dice2"><span>⚀</span><span>⚀</span></div><p class="ctable">맞히면 ×1.9</p>' + btns([['odd', '홀', 'primary'], ['even', '짝', 'primary']]);
        const ds = body.querySelectorAll('.dice2 span'); let busy = false;
        body.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
          if (busy || !canBet(bet)) return; busy = true; say(''); const a = 1 + rnd(6), c = 1 + rnd(6);
          let n = 0; const t = setInterval(() => { ds[0].textContent = D[rnd(6)]; ds[1].textContent = D[rnd(6)]; snd('roll'); if (++n > 10) { clearInterval(t); ds[0].textContent = D[a - 1]; ds[1].textContent = D[c - 1]; fin(); } }, 70);
          const fin = () => { busy = false; const odd = (a + c) % 2 === 1, win = (b.dataset.a === 'odd') === odd; if (win) { pay(Math.round(bet * 1.9), '홀짝'); say(a + ' + ' + c + ' = ' + (a + c) + ' (' + (odd ? '홀' : '짝') + ') 맞혔어요! +' + Math.round(bet * 1.9), 'win'); snd('coin'); } else { say(a + ' + ' + c + ' = ' + (a + c) + ' (' + (odd ? '홀' : '짝') + ') 아쉬워요', 'lose'); snd('lose'); } };
        }));
      },
      // 블랙잭
      bj(body, say) {
        const SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        let deck = [], me_ = [], dl = [], on = false, b0 = 0;
        const draw = () => { if (!deck.length) { deck = []; SU.forEach((s) => RK.forEach((r) => deck.push(r + s))); deck.sort(() => Math.random() - 0.5); } snd('card'); return deck.pop(); };
        const val = (h) => { let v = 0, a = 0; h.forEach((c) => { const r = c.slice(0, -1); if (r === 'A') { a++; v += 11; } else v += ['J', 'Q', 'K'].includes(r) ? 10 : +r; }); while (v > 21 && a) { v -= 10; a--; } return v; };
        const card = (c, hide) => '<span class="pc' + (hide ? ' back' : (c.endsWith('♥') || c.endsWith('♦') ? ' red' : '')) + '">' + (hide ? '' : c) + '</span>';
        const show = (hideD) => { body.querySelector('.bjd').innerHTML = '<em>딜러 ' + (hideD ? '' : val(dl)) + '</em>' + dl.map((c, i) => card(c, hideD && i === 1)).join(''); body.querySelector('.bjm').innerHTML = '<em>나 ' + val(me_) + '</em>' + me_.map((c) => card(c)).join(''); };
        body.innerHTML = '<div class="bj"><div class="bjd"></div><div class="bjm"></div></div><p class="ctable">이기면 ×2 · 블랙잭 ×2.5 · 비기면 돌려받아요</p>' + btns([['deal', '시작', 'primary'], ['hit', '한 장 더'], ['stand', '그만']]);
        const B = (a) => body.querySelector('[data-a=' + a + ']');
        const setB = () => { B('deal').disabled = on; B('hit').disabled = !on; B('stand').disabled = !on; };
        setB();
        const end = (r) => {
          on = false; setB(); show(false);
          if (r === 'bj') { pay(Math.round(b0 * 2.5), '블랙잭!'); say('블랙잭! +' + Math.round(b0 * 2.5), 'win'); snd('jackpot'); }
          else if (r === 'win') { pay(b0 * 2, '블랙잭 승리'); say('이겼어요! +' + b0 * 2, 'win'); snd('win'); }
          else if (r === 'push') { pay(b0, '블랙잭 무승부'); say('비겼어요. 건 하트를 돌려받았어요'); }
          else { say(val(me_) > 21 ? '21을 넘었어요…' : '딜러가 이겼어요', 'lose'); snd('lose'); }
        };
        B('deal').addEventListener('click', () => { if (on || !canBet(bet)) return; b0 = bet; say(''); me_ = [draw(), draw()]; dl = [draw(), draw()]; on = true; setB(); show(true); if (val(me_) === 21) end(val(dl) === 21 ? 'push' : 'bj'); });
        B('hit').addEventListener('click', () => { if (!on) return; me_.push(draw()); show(true); if (val(me_) > 21) end('lose'); else if (val(me_) === 21) B('stand').click(); });
        B('stand').addEventListener('click', () => { if (!on) return; while (val(dl) < 17) dl.push(draw()); const a = val(me_), d = val(dl); end(d > 21 || a > d ? 'win' : a === d ? 'push' : 'lose'); });
        body.querySelector('.bjd').innerHTML = '<em>딜러</em>'; body.querySelector('.bjm').innerHTML = '<em>나</em>';
      },
      // 룰렛 (0~36)
      roul(body, say) {
        const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        const col = (n) => (n === 0 ? 'g' : RED.includes(n) ? 'r' : 'k');
        body.innerHTML = '<div class="rwheel"><b class="rnum">?</b></div><div class="rbets">' +
          [['red', '빨강 ×2'], ['black', '검정 ×2'], ['odd', '홀 ×2'], ['even', '짝 ×2'], ['d1', '1~12 ×3'], ['d2', '13~24 ×3'], ['d3', '25~36 ×3']].map(([a, l]) => '<button type="button" class="btn" data-a="' + a + '">' + l + '</button>').join('') +
          '</div><div class="row rnumrow"><input type="number" min="0" max="36" value="7" class="rpick" aria-label="숫자"><button type="button" class="btn primary" data-a="num">숫자 하나 ×36</button></div>';
        const out = body.querySelector('.rnum'); let busy = false;
        body.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
          const a = b.dataset.a, pn = Math.max(0, Math.min(36, Math.round(+body.querySelector('.rpick').value || 0)));
          if (busy || !canBet(bet)) return; busy = true; say('');
          const n = rnd(37); let k = 0, delay = 40;
          const spin = () => { const x = rnd(37); out.textContent = x; out.className = 'rnum ' + col(x); snd('spin'); k++; delay += 12; if (k < 22) setTimeout(spin, delay); else { out.textContent = n; out.className = 'rnum ' + col(n) + ' land'; fin(); } };
          spin();
          const fin = () => {
            busy = false; let m = 0;
            if (a === 'red' && col(n) === 'r') m = 2; if (a === 'black' && col(n) === 'k') m = 2;
            if (a === 'odd' && n && n % 2) m = 2; if (a === 'even' && n && !(n % 2)) m = 2;
            if (a === 'd1' && n >= 1 && n <= 12) m = 3; if (a === 'd2' && n >= 13 && n <= 24) m = 3; if (a === 'd3' && n >= 25) m = 3;
            if (a === 'num' && n === pn) m = 36;
            if (m) { pay(bet * m, '룰렛 ×' + m); say(n + '! 당첨 ×' + m + ' → ' + bet * m, 'win'); snd(m >= 36 ? 'jackpot' : 'win'); if (m >= 36) sysLog('🎡 룰렛 숫자 적중! ' + bet * m + '하트', true); }
            else { say(n + (n ? (col(n) === 'r' ? ' 빨강' : ' 검정') : ' (초록 0)') + ' · 아쉬워요', 'lose'); snd('lose'); }
          };
        }));
      },
      // 하이로우: 맞힐 때마다 배수가 쌓이고, 언제든 그만두고 받을 수 있어요
      hilo(body, say) {
        const NM = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        let c = 0, mult = 1, on = false, b0 = 0;
        body.innerHTML = '<div class="hl"><span class="pc big">?</span><span class="hm">×1.00</span></div><p class="ctable">같은 숫자가 나오면 져요. 언제든 "받기"로 멈출 수 있어요</p>' + btns([['start', '시작', 'primary'], ['hi', '높다 ▲'], ['lo', '낮다 ▼'], ['cash', '받기']]);
        const pc = body.querySelector('.pc'), hm = body.querySelector('.hm'), B = (a) => body.querySelector('[data-a=' + a + ']');
        const setB = () => { B('start').disabled = on; ['hi', 'lo', 'cash'].forEach((a) => { B(a).disabled = !on; }); B('cash').textContent = on ? '받기 ' + Math.floor(b0 * mult) : '받기'; };
        const odds = (up) => { const w = up ? 13 - c : c - 1; return w > 0 ? 0.95 * 12 / w : 0; };
        const showOdds = () => { B('hi').textContent = '높다 ▲ ×' + odds(true).toFixed(2); B('lo').textContent = '낮다 ▼ ×' + odds(false).toFixed(2); hm.textContent = '×' + mult.toFixed(2); };
        setB();
        B('start').addEventListener('click', () => { if (on || !canBet(bet)) return; b0 = bet; mult = 1; c = 1 + rnd(13); pc.textContent = NM[c]; snd('card'); on = true; say(''); setB(); showOdds(); });
        const guess = (up) => {
          if (!on) return; const o = odds(up); if (!o) { say('그쪽으로는 더 갈 수 없어요'); return; }
          const n = 1 + rnd(13); pc.textContent = NM[n]; snd('card');
          if ((up && n > c) || (!up && n < c)) { mult *= o; c = n; say('맞았어요! 지금 받으면 ' + Math.floor(b0 * mult), 'win'); snd('ding'); showOdds(); setB(); }
          else { on = false; say(NM[n] + ' · 틀렸어요…', 'lose'); snd('lose'); hm.textContent = '×0'; setB(); }
        };
        B('hi').addEventListener('click', () => guess(true)); B('lo').addEventListener('click', () => guess(false));
        B('cash').addEventListener('click', () => { if (!on) return; on = false; const w = Math.floor(b0 * mult); pay(w, '하이로우'); say(w + '하트 받았어요!', 'win'); snd('coin'); setB(); });
      },
      // 동물 경주: 이길 확률이 낮은 동물일수록 배당이 커요
      race(body, say) {
        const R = [['🐢', '거북', 0.36], ['🐇', '토끼', 0.26], ['🦊', '여우', 0.18], ['🦌', '순무', 0.12], ['🐉', '꼬마용', 0.08]];
        const odds = R.map((r) => Math.max(1.5, Math.round(0.92 / r[2] * 10) / 10));
        let busy = false, raf = 0;
        body.innerHTML = '<div class="track2">' + R.map((r, i) => '<div class="ln"><span class="rn">' + r[1] + ' ×' + odds[i] + '</span><div class="lane"><span class="rr" data-i="' + i + '">' + r[0] + '</span><i class="fin"></i></div></div>').join('') + '</div>' +
          '<div class="cact">' + R.map((r, i) => '<button type="button" class="btn" data-a="' + i + '">' + r[0] + ' 걸기</button>').join('') + '</div>';
        const els = body.querySelectorAll('.rr');
        body.querySelectorAll('.cact [data-a]').forEach((b) => b.addEventListener('click', () => {
          if (busy || !canBet(bet)) return; busy = true; say('출발!');
          // 우승자를 확률대로 먼저 정하고, 그에 맞춰 달려요
          let r = Math.random(), win = 0; for (let i = 0; i < R.length; i++) { if (r < R[i][2]) { win = i; break; } r -= R[i][2]; }
          const pos = R.map(() => 0), spd = R.map((_, i) => (i === win ? 1.06 : 0.86 + Math.random() * 0.16));
          let last = performance.now(), t0 = last;
          const step = (n) => {
            const dt = Math.min(0.05, (n - last) / 1000); last = n;
            R.forEach((_, i) => { pos[i] = Math.min(100, pos[i] + spd[i] * (18 + Math.sin((n - t0) / 300 + i) * 8) * dt); els[i].style.left = pos[i] + '%'; });
            if (Math.random() < 0.1) snd('spin');
            if (pos[win] >= 100) {
              busy = false; const pick = +b.dataset.a;
              if (pick === win) { const w = Math.round(bet * odds[win]); pay(w, '동물 경주'); say(R[win][1] + ' 우승! 맞혔어요 +' + w, 'win'); snd(odds[win] >= 5 ? 'jackpot' : 'win'); }
              else { say(R[win][1] + ' 우승! 아쉬워요', 'lose'); snd('lose'); }
              setTimeout(() => els.forEach((e) => { e.style.left = '0%'; }), 1800);
              return;
            }
            raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
        }));
        return { stop() { cancelAnimationFrame(raf); } };
      }
    };

    // ================= 친구랑 같이 (테이블) =================
    // 호스트가 판을 진행하고 결과(카드·숫자·우승 동물)를 정해서 보내요. 하트는 각자 자기 것만 걸고 받아요.
    const { me, peers } = api;
    const RACERS = [['🐢', '거북', 0.36], ['🐇', '토끼', 0.26], ['🦊', '여우', 0.18], ['🦌', '순무', 0.12], ['🐉', '꼬마용', 0.08]];
    const RODDS = RACERS.map((r) => Math.max(1.5, Math.round(0.92 / r[2] * 10) / 10));
    const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
    const rcol = (n) => (n === 0 ? 'g' : RED.includes(n) ? 'r' : 'k');
    const ROPT = [['red', '빨강 ×2'], ['black', '검정 ×2'], ['odd', '홀 ×2'], ['even', '짝 ×2'], ['d1', '1~12 ×3'], ['d2', '13~24 ×3'], ['d3', '25~36 ×3']];
    const roulMult = (p, n) => {
      if (p === 'red') return rcol(n) === 'r' ? 2 : 0; if (p === 'black') return rcol(n) === 'k' ? 2 : 0;
      if (p === 'odd') return n && n % 2 ? 2 : 0; if (p === 'even') return n && !(n % 2) ? 2 : 0;
      if (p === 'd1') return n >= 1 && n <= 12 ? 3 : 0; if (p === 'd2') return n >= 13 && n <= 24 ? 3 : 0; if (p === 'd3') return n >= 25 ? 3 : 0;
      if (typeof p === 'number' || /^n\d+$/.test(p)) return +(String(p).replace('n', '')) === n ? 36 : 0; return 0;
    };
    const pickLabel = (g, p) => g === 'crace' ? RACERS[+p] ? RACERS[+p][0] : '' : g === 'croul' ? (String(p).startsWith('n') ? '숫자 ' + String(p).slice(1) : (ROPT.find((o) => o[0] === p) || ['', ''])[1].split(' ')[0]) : '';
    const SU = ['♠', '♥', '♦', '♣'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const bjVal = (h) => { let v = 0, a = 0; (h || []).forEach((c) => { const r = c.slice(0, -1); if (r === 'A') { a++; v += 11; } else v += ['J', 'Q', 'K'].includes(r) ? 10 : +r; }); while (v > 21 && a) { v -= 10; a--; } return v; };
    const pcard = (c, hide, sm) => '<span class="pc' + (sm ? ' sm' : '') + (hide ? ' back' : (c.endsWith('♥') || c.endsWith('♦') ? ' red' : '')) + '">' + (hide ? '' : c) + '</span>';
    const BET_SEC = 12, BJ_SEC = 30;
    let T = null;
    const tname = (id) => (id === me.id ? '나' : (peers.get(id) && peers.get(id).name) || (T && T.names[id]) || '친구');
    const tsend = (ev) => { const e = Object.assign({ t: 'casino', tid: T.tid }, ev); api.emit(e); onEvent(Object.assign({ from: me.id }, e)); };
    const isH = () => T && T.host === me.id;

    // 호스트: 대기실에서 모인 사람들로 테이블 열기
    function hostTable(g, ids) {
      if (T || cur) return;
      const names = {}; ids.forEach((id) => { names[id] = id === me.id ? me.name : tname(id); });
      const ev = { t: 'casino', a: 'start', tid: Math.random().toString(36).slice(2, 10), g, host: me.id, ids, names };
      api.emit(ev); onEvent(Object.assign({ from: me.id }, ev));
    }

    function openTable(ev) {
      T = { tid: ev.tid, g: ev.g, host: ev.host, ids: ev.ids.slice(), names: ev.names || {}, n: 0, phase: 'wait', bets: {}, res: {}, mine: null, hands: {}, dl: [], done: {}, empty: 0, timers: [], until: 0 };
      const ov = document.createElement('div'); ov.className = 'casino'; T.ov = ov;
      ov.innerHTML = '<div class="cpanel table"><header><b>' + MULTI[T.g] + '</b><span class="cbal"></span><button type="button" class="icon-btn" data-x aria-label="나가기">✕</button></header>' +
        '<div class="cbets">걸 하트 ' + BETS.map((b) => '<button type="button" data-bet="' + b + '" aria-pressed="' + (b === bet) + '">' + b + '</button>').join('') + '</div>' +
        '<div class="tseat"></div><div class="cbody"></div><p class="cmsg" role="status"></p><p class="ttime"></p></div>';
      document.body.appendChild(ov); api.dragging(true);
      T.body = ov.querySelector('.cbody'); T.msg = ov.querySelector('.cmsg');
      ov.querySelectorAll('[data-bet]').forEach((b) => b.addEventListener('click', () => { bet = +b.dataset.bet; ov.querySelectorAll('[data-bet]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
      ov.querySelector('[data-x]').addEventListener('click', () => { if (!T) return; tsend({ a: isH() ? 'close' : 'leave' }); });
      T.tick = setInterval(tickT, 300);
      drawBody(); drawSeats();
      if (isH()) T.timers.push(setTimeout(newRound, 600));
    }
    const say2 = (t, cls) => { if (T) { T.msg.textContent = t; T.msg.className = 'cmsg ' + (cls || ''); } };
    function closeTable(why) {
      if (!T) return;
      if (T.mine && !T.mine.done) refund(T.mine.b);
      T.timers.forEach(clearTimeout); clearInterval(T.tick); cancelAnimationFrame(T.raf);
      T.ov.remove(); T = null; api.dragging(false); render();
      if (why) api.toast(why, 2200);
    }
    function tickT() {
      if (!T) return;
      T.ov.querySelector('.cbal').textContent = '🎟 ' + left() + ' · ♥ ' + api.hearts();
      const s = Math.max(0, Math.ceil((T.until - Date.now()) / 1000));
      T.ov.querySelector('.ttime').textContent = T.phase === 'bet' ? '거는 시간 ' + s + '초' : T.phase === 'play' ? '내 차례 ' + s + '초' : '';
      if (!isH()) return;
      if (T.phase === 'bet' && (Date.now() > T.until || T.ids.every((id) => T.bets[id]))) resolve();
      if (T.phase === 'play' && (Date.now() > T.until || Object.keys(T.bets).every((id) => T.done[id] || !T.ids.includes(id)))) dealerPlay();
    }
    function drawSeats() {
      if (!T) return;
      T.ov.querySelector('.tseat').innerHTML = T.ids.map((id) => {
        const b = T.bets[id], r = T.res[id];
        return '<span class="seat' + (id === me.id ? ' mine' : '') + (r != null ? (r > 0 ? ' won' : r < 0 ? ' lost' : '') : '') + '"><b>' + esc(tname(id)) + (id === T.host ? ' 👑' : '') + '</b><em>' +
          (r != null ? (r > 0 ? '+' + r : r < 0 ? String(r) : '±0') : b ? b.b + ' ' + pickLabel(T.g, b.p) : T.phase === 'bet' ? '고르는 중…' : '구경') + '</em></span>';
      }).join('');
    }
    // 내가 걸기
    function myBet(p) {
      if (!T || T.phase !== 'bet' || T.mine) return;
      if (!canBet(bet)) return;
      T.mine = { b: bet, p, done: false }; snd('coin');
      tsend({ a: 'bet', b: bet, p });
    }
    function drawBody() {
      if (!T) return; const g = T.g, B = T.body;
      const lock = T.phase !== 'bet' || !!T.mine || left() <= 0;
      if (g === 'crace') {
        if (!B.querySelector('.track2')) {
          B.innerHTML = '<div class="track2">' + RACERS.map((r, i) => '<div class="ln"><span class="rn">' + r[1] + ' ×' + RODDS[i] + '</span><div class="lane"><span class="rr">' + r[0] + '</span><i class="fin"></i></div></div>').join('') + '</div><div class="cact"></div>';
        }
        B.querySelector('.cact').innerHTML = RACERS.map((r, i) => '<button type="button" class="btn" data-p="' + i + '"' + (lock ? ' disabled' : '') + '>' + r[0] + ' 걸기</button>').join('');
      } else if (g === 'croul') {
        if (!B.querySelector('.rwheel')) B.innerHTML = '<div class="rwheel"><b class="rnum">?</b></div><div class="rbets"></div><div class="row rnumrow"><input type="number" min="0" max="36" value="7" class="rpick" aria-label="숫자"><button type="button" class="btn primary" data-p="num">숫자 하나 ×36</button></div>';
        B.querySelector('.rbets').innerHTML = ROPT.map(([a, l]) => '<button type="button" class="btn" data-p="' + a + '"' + (lock ? ' disabled' : '') + '>' + l + '</button>').join('');
        B.querySelector('[data-p=num]').disabled = lock;
      } else {
        const mineH = T.hands[me.id];
        B.innerHTML = '<div class="bj"><div class="bjd"><em>딜러' + (T.phase === 'end' ? ' ' + bjVal(T.dl) : '') + '</em>' + T.dl.map((c, i) => pcard(c, T.phase !== 'end' && i === 1)).join('') + '</div>' +
          '<div class="bjm"><em>나' + (mineH ? ' ' + bjVal(mineH) : '') + '</em>' + (mineH || []).map((c) => pcard(c)).join('') + '</div>' +
          '<div class="bjo">' + Object.keys(T.hands).filter((id) => id !== me.id).map((id) => '<div><em>' + esc(tname(id)) + ' ' + bjVal(T.hands[id]) + (T.done[id] ? ' ✓' : '') + '</em>' + T.hands[id].map((c) => pcard(c, false, true)).join('') + '</div>').join('') + '</div></div>' +
          '<div class="cact">' + (T.phase === 'bet' ? '<button type="button" class="btn primary" data-p="sit"' + (lock ? ' disabled' : '') + '>이번 판 참가</button>' :
            '<button type="button" class="btn primary" data-h="hit"' + (T.phase === 'play' && mineH && !T.done[me.id] ? '' : ' disabled') + '>한 장 더</button><button type="button" class="btn" data-h="stand"' + (T.phase === 'play' && mineH && !T.done[me.id] ? '' : ' disabled') + '>그만</button>') + '</div>';
        B.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { if (T && T.phase === 'play' && !T.done[me.id]) tsend({ a: b.dataset.h }); }));
      }
      B.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
        let p = b.dataset.p;
        if (p === 'num') p = 'n' + Math.max(0, Math.min(36, Math.round(+B.querySelector('.rpick').value || 0)));
        if (g === 'crace') p = +p;
        myBet(p);
      }));
    }

    // ---- 호스트 진행 ----
    function newRound() {
      if (!T || !isH()) return;
      tsend({ a: 'round', n: T.n + 1 });
    }
    function resolve() {
      if (!T || T.phase !== 'bet') return;
      const ids = Object.keys(T.bets);
      if (!ids.length) {
        T.phase = 'wait'; T.empty++;
        if (T.empty >= 3) { tsend({ a: 'close', why: '아무도 걸지 않아서 테이블을 닫았어요' }); return; }
        T.timers.push(setTimeout(newRound, 400)); return;
      }
      T.empty = 0; T.phase = 'wait';
      if (T.g === 'crace') {
        let r = Math.random(), win = 0; for (let i = 0; i < RACERS.length; i++) { if (r < RACERS[i][2]) { win = i; break; } r -= RACERS[i][2]; }
        const spd = RACERS.map((_, i) => (i === win ? 1.06 : +(0.84 + Math.random() * 0.14).toFixed(3)));
        tsend({ a: 'go', win, spd }); T.timers.push(setTimeout(newRound, 9000));
      } else if (T.g === 'croul') {
        tsend({ a: 'go', n: rnd(37) }); T.timers.push(setTimeout(newRound, 5500));
      } else {
        T.deck = []; for (let k = 0; k < 2; k++) SU.forEach((s) => RK.forEach((r) => T.deck.push(r + s))); T.deck.sort(() => Math.random() - 0.5);
        const hands = {}; ids.forEach((id) => { hands[id] = [T.deck.pop(), T.deck.pop()]; });
        tsend({ a: 'deal', hands, dl: [T.deck.pop(), T.deck.pop()] });
      }
    }
    function dealerPlay() {
      if (!T || T.phase !== 'play') return; T.phase = 'wait';
      const dl = T.dl.slice(); while (bjVal(dl) < 17) dl.push(T.deck.pop());
      tsend({ a: 'dealer', dl }); T.timers.push(setTimeout(newRound, 5000));
    }

    // ---- 결과 정산 (각자) ----
    function settle(id, mult) {
      const b = T.bets[id]; if (!b) return;
      const win = Math.round(b.b * mult); T.res[id] = win - b.b;
      if (id === me.id && T.mine) { T.mine.done = true; if (win > 0) pay(win, MULTI[T.g]); }
    }
    function afterSettle() {
      const r = T.res[me.id];
      if (r == null) say2('이번 판은 구경했어요');
      else if (r > 0) { say2('이겼어요! +' + r, 'win'); snd(r >= T.bets[me.id].b * 4 ? 'jackpot' : 'win'); }
      else if (r === 0) say2('비겼어요. 건 하트를 돌려받았어요');
      else { say2('아쉬워요 ' + r, 'lose'); snd('lose'); }
      const big = Object.keys(T.res).filter((id) => T.res[id] >= 1000); if (isH() && big.length) sysLog('🎰 ' + MULTI[T.g] + ': ' + big.map((id) => tname(id) + ' +' + T.res[id]).join(', '), true);
      drawSeats(); render();
    }

    function onEvent(ev) {
      if (ev.t !== 'casino') return;
      if (ev.a === 'start') {
        if (!Array.isArray(ev.ids) || !ev.ids.includes(me.id) || T) return;
        if (cur) { const c = document.querySelector('.casino [data-x]'); if (c) c.click(); }
        openTable(ev); return;
      }
      if (!T || ev.tid !== T.tid) return;
      const from = ev.from;
      if (ev.a === 'close' && from === T.host) { closeTable(from === me.id ? (ev.why || '테이블을 닫았어요') : (ev.why || tname(from) + '님이 테이블을 닫았어요')); return; }
      if (ev.a === 'leave') {
        if (from === me.id) { closeTable('테이블에서 나왔어요'); return; }
        T.ids = T.ids.filter((x) => x !== from); if (T.phase === 'play') T.done[from] = true; drawSeats();
        if (!T.ids.filter((x) => x !== T.host).length && isH()) tsend({ a: 'close', why: '다른 사람이 모두 나가서 테이블을 닫았어요' });
        return;
      }
      if (ev.a === 'round' && from === T.host) {
        T.n = +ev.n || T.n + 1; T.phase = 'bet'; T.until = Date.now() + BET_SEC * 1000; T.bets = {}; T.res = {}; T.mine = null; T.hands = {}; T.dl = []; T.done = {};
        if (T.g === 'crace') T.body.querySelectorAll('.rr').forEach((e) => { e.style.left = '0%'; });
        say2(T.n + '번째 판 · ' + (left() > 0 ? (T.g === 'cbj' ? '참가할 사람은 하트를 고르고 "참가"!' : '하트를 고르고 걸어요!') : '티켓이 없어서 구경만 할 수 있어요'));
        drawBody(); drawSeats(); return;
      }
      if (ev.a === 'bet' && T.phase === 'bet' && T.ids.includes(from) && !T.bets[from]) {
        T.bets[from] = { b: Math.max(1, Math.min(200, +ev.b || 0)), p: ev.p }; drawSeats(); if (from === me.id) drawBody(); return;
      }
      if (ev.a === 'go' && from === T.host) {
        T.phase = 'show'; drawBody();
        if (T.g === 'croul') {
          const n = Math.max(0, Math.min(36, +ev.n || 0)), out = T.body.querySelector('.rnum'); let k = 0, delay = 40;
          const spin = () => { if (!T) return; const x = rnd(37); out.textContent = x; out.className = 'rnum ' + rcol(x); snd('spin'); k++; delay += 12; if (k < 22) T.timers.push(setTimeout(spin, delay)); else { out.textContent = n; out.className = 'rnum ' + rcol(n) + ' land'; Object.keys(T.bets).forEach((id) => settle(id, roulMult(T.bets[id].p, n))); afterSettle(); } };
          spin();
        } else {
          const win = Math.max(0, Math.min(4, +ev.win || 0)), spd = Array.isArray(ev.spd) ? ev.spd : [1, 1, 1, 1, 1];
          const els = T.body.querySelectorAll('.rr'), pos = RACERS.map(() => 0); let last = performance.now(); const t0 = last; say2('출발!');
          const step = (n) => {
            if (!T) return; const dt = Math.min(0.05, (n - last) / 1000); last = n;
            RACERS.forEach((_, i) => { pos[i] = Math.min(i === win ? 100 : 97, pos[i] + (+spd[i] || 1) * (18 + Math.sin((n - t0) / 300 + i) * 8) * dt); els[i].style.left = pos[i] + '%'; });
            if (Math.random() < 0.1) snd('spin');
            if (pos[win] >= 100) { Object.keys(T.bets).forEach((id) => settle(id, +T.bets[id].p === win ? RODDS[win] : 0)); afterSettle(); say2(RACERS[win][1] + ' 우승! ' + T.msg.textContent, T.msg.className.replace('cmsg', '').trim()); return; }
            T.raf = requestAnimationFrame(step);
          };
          T.raf = requestAnimationFrame(step);
        }
        return;
      }
      if (T.g !== 'cbj') return;
      if (ev.a === 'deal' && from === T.host) {
        T.phase = 'play'; T.until = Date.now() + BJ_SEC * 1000; T.hands = ev.hands || {}; T.dl = Array.isArray(ev.dl) ? ev.dl : [];
        Object.keys(T.hands).forEach((id) => { if (bjVal(T.hands[id]) >= 21) T.done[id] = true; });
        snd('card'); say2(T.hands[me.id] ? (bjVal(T.hands[me.id]) === 21 ? '블랙잭!' : '한 장 더? 그만?') : '이번 판은 구경해요');
        drawBody(); drawSeats(); return;
      }
      if (ev.a === 'hit' && isH() && T.phase === 'play' && T.hands[from] && !T.done[from]) { tsend({ a: 'card', id: from, c: T.deck.pop() }); return; }
      if (ev.a === 'card' && from === T.host && T.hands[ev.id]) {
        T.hands[ev.id].push(String(ev.c)); snd('card');
        if (bjVal(T.hands[ev.id]) >= 21) T.done[ev.id] = true;
        if (ev.id === me.id && bjVal(T.hands[me.id]) > 21) say2('21을 넘었어요…', 'lose');
        drawBody(); return;
      }
      if (ev.a === 'stand' && T.hands[from]) { T.done[from] = true; drawBody(); return; }
      if (ev.a === 'dealer' && from === T.host) {
        T.phase = 'end'; T.dl = Array.isArray(ev.dl) ? ev.dl : T.dl; const d = bjVal(T.dl), dBJ = d === 21 && T.dl.length === 2;
        Object.keys(T.bets).forEach((id) => {
          const h = T.hands[id]; if (!h) { settle(id, 1); return; }
          const a = bjVal(h), bj = a === 21 && h.length === 2;
          settle(id, a > 21 ? 0 : bj && !dBJ ? 2.5 : bj && dBJ ? 1 : dBJ ? 0 : d > 21 || a > d ? 2 : a === d ? 1 : 0);
        });
        drawBody(); afterSettle(); return;
      }
    }

    const tickets = () => left();

    return { render, onTab: (n) => { if (n === 'play') render(); }, onEvent, hostTable, tickets, busy: () => !!(T || cur) };
  }
  root.EB_CASINO = { init };
})(window);
