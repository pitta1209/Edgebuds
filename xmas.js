// 크리스마스 이벤트 (12월): 화면에 떨어지는 선물 상자, 출석 선물, 친구에게 선물 보내기 → 눈송이
(function (root) {
  const S = () => root.EB_SPRITES;
  const GIFT = ['....6.6....', '.....6.....', '11111611111', '11111611111', '66666666666', '.111161111.', '.111161111.', '.111161111.', '.111161111.', '.111161111.'];
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const active = () => new Date().getMonth() === 11;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog } = api;
    let st = load('eb_xmas', null); if (!st || st.d !== dayKey()) st = { d: dayKey(), sent: [], got: 0, opened: 0, login: !!(st && st.d === dayKey() && st.login) };
    const save = () => store('eb_xmas', st);
    const busy = () => (me.extra && (+me.extra.study > Date.now() || +me.extra.trip > Date.now())) || api.dnd;
    const fresh = () => { if (st.d !== dayKey()) { st = { d: dayKey(), sent: [], got: 0, opened: 0, login: false }; save(); } };

    // ---------- 화면에 떨어지는 선물 ----------
    let giftEl = null;
    function dropGift() {
      if (!active() || giftEl || busy()) return;
      fresh(); if (st.opened >= 8) return;
      const g = document.createElement('button'); g.type = 'button'; g.className = 'xgift'; g.setAttribute('aria-label', '크리스마스 선물 열기');
      g.style.left = (8 + Math.random() * 80) + '%';
      g.innerHTML = S().sprite(GIFT, S().ACC_PAL, 4) + '<span>선물!</span>';
      document.body.appendChild(g); giftEl = g;
      const gone = setTimeout(() => { if (giftEl === g) { g.remove(); giftEl = null; } }, 90000);
      g.addEventListener('click', () => {
        clearTimeout(gone); g.classList.add('open'); giftEl = null; setTimeout(() => g.remove(), 700);
        fresh(); st.opened++; save();
        const sn = 1 + Math.floor(Math.random() * 3), hr = 3 + Math.floor(Math.random() * 8);
        api.addSp(sn, '크리스마스 선물'); setTimeout(() => api.addHearts(hr, '크리스마스 선물'), 600);
        api.heartsBurst(me, 8); if (api.sfx) api.sfx('unlock'); render();
      });
    }
    const schedule = () => setTimeout(() => { dropGift(); schedule(); }, (12 + Math.random() * 13) * 60000);
    schedule();
    setTimeout(() => { if (active()) dropGift(); }, 45000);

    // ---------- 출석 선물 ----------
    setTimeout(() => {
      if (!active()) return; fresh();
      if (!st.login) { st.login = true; save(); api.addSp(3, '크리스마스 출석 선물'); sysLog('🎄 크리스마스 출석 선물! 눈송이 +3', true); render(); }
    }, 6000);

    // ---------- 친구에게 선물 ----------
    function send(id) {
      fresh(); if (st.sent.includes(id) || !peers.has(id)) return;
      st.sent.push(id); save();
      api.emit({ t: 'xgift', to: id });
      api.addSp(1, peers.get(id).name + '님에게 선물');
      render();
    }
    function onEvent(ev) {
      if (ev.t !== 'xgift' || ev.to !== me.id || !active()) return;
      fresh(); const from = peers.get(ev.from); if (!from) return;
      if (st.got >= 10) return; st.got++; save();
      api.addSp(1); sysLog('🎁 ' + from.name + '님이 크리스마스 선물을 보냈어요! 눈송이 +1' + (st.sent.includes(ev.from) ? '' : ' (답장하려면 오늘 탭의 크리스마스 카드에서)'), true);
      if (api.bubble) api.bubble(from, '메리 크리스마스!', 2400);
      render();
    }

    // ---------- 카드 ----------
    function render() {
      const box = $('xmasBox'); if (!box) return;
      if (!active()) { box.innerHTML = ''; return; }
      fresh();
      const d = new Date(), left = 25 - d.getDate();
      const sea = api.season ? api.season() : null;
      const fr = Array.from(peers.values());
      box.innerHTML = '<section class="card xmascard"><header class="ch"><b>🎄 크리스마스 이벤트</b><span class="sub">' + (left > 0 ? '크리스마스까지 ' + left + '일' : left === 0 ? '메리 크리스마스!' : '12월 말까지') + '</span></header>' +
        '<div class="xtop"><span class="xsn">❄ 눈송이 <b>' + (sea ? sea.pts : 0) + '</b></span><button type="button" class="btn sm primary" data-shop>교환소 열기</button></div>' +
        '<p class="hint">화면 아래로 떨어지는 선물 상자를 눌러 보세요 (하루 8개). 친구에게 선물을 보내면 둘 다 눈송이를 받아요. 교환소에서 루돌프 순무, 루돌프 캐릭터, 크리스마스 마을 배경을 바꿀 수 있어요.</p>' +
        (fr.length ? '<div class="xfr">' + fr.map((p) => { const sent = st.sent.includes(p.id); return '<button type="button" class="chip' + (sent ? ' on' : '') + '" data-xg="' + esc(p.id) + '"' + (sent ? ' disabled' : '') + '><span class="av">' + api.avatar(p.animal) + '</span>' + esc(p.name) + (sent ? ' ✓' : ' 🎁') + '</button>'; }).join('') + '</div>' : '<p class="sub">지금 접속한 친구가 없어요.</p>') + '</section>';
      box.querySelectorAll('[data-xg]').forEach((b) => b.addEventListener('click', () => send(b.dataset.xg)));
      box.querySelector('[data-shop]').addEventListener('click', () => { const f = $('seasonBox') && $('seasonBox').closest('details'); if (f) { f.open = true; f.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
    }
    const unsent = () => { if (!active()) return 0; fresh(); return Array.from(peers.keys()).filter((id) => !st.sent.includes(id)).length; };
    return { unsent, onEvent, render, onTab: (n) => { if (n === 'todo') render(); }, dropGift };
  }
  root.EB_XMAS = { init };
})(window);
