// Edgebuds — 화면(렌더러) 로직
(function () {
  const { ANIMALS, ITEMS, ITEM_PAL, sprite } = window.EB_SPRITES;
  const N = window.EB_NET;
  const eb = window.eb || { setIgnore() {}, focus() {}, setQuiet() {}, on() {}, platform: 'web' };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const hhmm = (ts) => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let PX = [2, 3, 4].includes(load('eb_size', 3)) ? load('eb_size', 3) : 3;
  let moveMode = load('eb_move', 'walk') === 'still' ? 'still' : 'walk';
  let draggingAny = false;
  let gameStill = false;
  let lobby = null, market = null, extras = null, games2 = null, extras2 = null, extras3 = null, grow = null, daily = null, deco = null;
  let unlocked = load('eb_unlocked', []);
  if (!Array.isArray(unlocked)) unlocked = [];
  const ACH = window.EB_ACH;
  const isLocked = (k) => !!(ANIMALS[k] && (ANIMALS[k].locked || ACH.needs(k)) && !unlocked.includes(k));
  // 업적 도입 전부터 쓰던 캐릭터는 그대로 쓸 수 있게
  { const pa = (load('eb_profile', null) || {}).animal; if (pa && ACH.REQ[pa] && !unlocked.includes(pa)) { unlocked.push(pa); store('eb_unlocked', unlocked); } }
  const TH = window.EB_THROWS;
  const ownedThrows = () => load('eb_throws', []);
  const allThrows = () => (me.animal === 'sunmu' ? ['heart', 'rock', 'cookie'] : ['heart', 'snow', 'cookie']).concat(TH ? Object.keys(TH.NEW) : []);
  const myItems = () => allThrows().filter((k) => !TH || !TH.PRICE[k] || ownedThrows().includes(k));
  const MAX_MEMBERS = 12;

  // ---------- 상태 ----------
  let profile = load('eb_profile', null);
  if (!profile || !profile.id) profile = { id: N.newId(), name: '', animal: 'deer' };
  store('eb_profile', profile);
  let group = load('eb_group', null);
  let room = null;
  let connected = false;
  let quiet = false;
  let manualAway = !!load('eb_away', false);
  let autoAway = false;
  let curItem = 'heart';
  let unread = 0;
  // ---------- 방해금지 ----------
  let dnd = !!load('eb_dnd', false), dndMissed = 0;
  const mentioned = (text) => { const t = String(text).toLowerCase(); return t.includes('@' + String(me.name).toLowerCase()) || t.includes('@모두') || t.includes('@all'); };
  function dndCard(rec, name, animal, text) {
    const box = document.querySelector('.dndstack') || (() => { const d = document.createElement('div'); d.className = 'dndstack'; document.body.appendChild(d); return d; })();
    const el = document.createElement('div'); el.className = 'dndcard';
    el.innerHTML = '<span class="av">' + avatar(animal) + '</span><div class="dtx"><b>' + esc(name) + '</b><span>' + esc(text) + '</span></div><div class="dbt"><button type="button" class="icon-btn" data-r="👍" aria-label="좋아요">👍</button><button type="button" class="icon-btn" data-r="👎" aria-label="별로예요">👎</button><button type="button" class="busyb" data-r="지금 바빠요! 나중에 답할게요 🙏" aria-label="바빠요">바빠요</button></div><i class="dbar"></i>';
    box.appendChild(el);
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
    el.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { sendChat(b.dataset.r + ' @' + name); close(); }));
    setTimeout(close, 10000);
  }
  function setDnd(v) {
    dnd = !!v; store('eb_dnd', dnd); setTimeout(() => { try { paintMode(); } catch (e) { /* 시작 전 */ } }, 0);
    document.body.classList.toggle('dnd', dnd);
    const b = $('dndBtn'); if (b) b.setAttribute('aria-pressed', String(dnd));
    if (api && api.setExtra) api.setExtra({ dnd: dnd ? 1 : 0 });
    if (dnd) { peers.forEach(hideBubble); game.toast('방해금지 켜짐 · 나를 @부른 메시지만 오른쪽 아래에 떠요', 2600); }
    else { game.toast(dndMissed ? '방해금지 동안 메시지 ' + dndMissed + '개가 왔어요' : '방해금지를 껐어요', 2200); if (dndMissed && !panelOpen) { unread += dndMissed; setBadge(); } dndMissed = 0; }
    if (extras) extras.renderTag(me);
  }
  let panelOpen = false;
  let hist = [];
  const MAXLEN = 300;
  const EMOJIS = ['❤️', '😂', '👍', '😮', '😢', '🎉'];
  const short = (t) => (t.length > 80 ? t.slice(0, 78) + '…' : t);
  const cleanRt = (rt) => (rt && typeof rt.mid === 'string' && typeof rt.text === 'string' ? { mid: rt.mid.slice(0, 40), name: String(rt.name || '').slice(0, 12), text: rt.text.slice(0, 60) } : null);
  const cleanExtra = (src, dst) => {
    const rt = cleanRt(src.rt); if (rt) dst.rt = rt;
    if (src.st && window.EB_STK && window.EB_STK.valid(src.st)) dst.st = String(src.st);
    if (src.poll && typeof src.poll.q === 'string' && Array.isArray(src.poll.opts) && src.poll.opts.length >= 2) dst.poll = { q: src.poll.q.slice(0, 80), opts: src.poll.opts.slice(0, 4).map((o) => String(o).slice(0, 30)) };
    if (typeof src.to === 'string' && src.to) dst.to = src.to.slice(0, 40);
    if (src.edited) dst.edited = true;
    if (src.del) { dst.del = true; dst.text = '(삭제된 메시지)'; delete dst.st; delete dst.poll; delete dst.rt; }
    return dst;
  };
  const seeIt = (m) => !m.to || m.to === me.id || m.from === me.id;
  const E2E = window.EB_E2E;
  let pks = load('eb_pks', {});
  const setPk = (id, pk) => { if (!id || id === me.id || !E2E || !E2E.okPk(pk)) return; const o = pks[id]; if (o && o.x === pk.x && o.y === pk.y) return; pks[id] = { x: pk.x, y: pk.y }; store('eb_pks', pks); };
  // 귓속말을 그룹 보관함·기록 나눔에 내보낼 때: 잠긴 내용만
  const wOut = (h) => ({ mid: h.mid, from: h.from, name: h.name, animal: h.animal, ts: h.ts, to: h.to, enc: h.enc, spk: h.spk, text: '🔒 귓속말' });
  async function wOpen(m, fromId) {
    // 내가 보낸 거면 받는 사람 열쇠로, 받은 거면 보낸 사람 열쇠로 풀어요
    const other = fromId === me.id ? pks[m.to] : m.spk;
    if (!E2E || !other || typeof m.enc !== 'string' || m.enc.length > 20000) return null;
    const o = await E2E.open(other, m.enc);
    if (!o || typeof o.text !== 'string') return null;
    if (fromId !== me.id) setPk(fromId, m.spk);
    const h = cleanExtra(o, { mid: String(m.mid), from: fromId, name: String(m.name || '친구').slice(0, 12), animal: ANIMALS[m.animal] ? m.animal : 'deer', text: o.text.slice(0, MAXLEN), ts: m.ts });
    h.to = String(m.to).slice(0, 40); h.enc = m.enc; h.spk = fromId === me.id ? (E2E.pub || m.spk) : m.spk;
    if (m.del) { h.del = true; h.text = '(삭제된 메시지)'; delete h.st; delete h.poll; delete h.rt; }
    return h;
  }
  if (E2E) E2E.ready.then((pub) => { if (!pub) return; me.extra = Object.assign(me.extra || {}, { pk: pub }); announceMe(); });
  let votes = {}, pin = null, editing = null, whisperTo = null, searchQ = '', logLimit = 80;
  let chatFresh = true, replyTo = null, reacts = {}, reads = {}, seenTs = 0, divTs = 0, myRead = 0;
  let joinedAt = 0;
  let lastTypingSent = 0;
  const peers = new Map();

  const me = { id: profile.id, name: profile.name || '나', animal: profile.animal || 'deer', status: 'on', me: true, el: null };
  const myStatus = () => (manualAway || autoAway ? 'away' : 'on');
  me.status = myStatus();

  // ---------- 캐릭터 ----------
  const dock = $('dock');

  function makePal(rec) {
    const isMe = !!rec.me;
    const b = document.createElement(isMe ? 'div' : 'button');
    b.className = 'pal' + (isMe ? ' me' : '');
    if (isMe) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', '내 캐릭터 — 채팅 열기'); }
    else b.type = 'button';
    b.innerHTML = '<div class="bub"></div><span class="zz">z</span>' + (isMe ? '<span class="badge"></span>' : '') +
      '<span class="nm"><i class="st" aria-hidden="true"></i><span class="t"></span></span><div class="body"></div>';
    b.addEventListener('click', () => {
      if (rec.noClick) { rec.noClick = false; return; }
      if (isMe) { togglePanel(); return; }
      if (games2 && games2.intercept(rec)) return;
      if (extras2 && extras2.friendPick(rec)) return;
      if (extras) extras.friendClick(rec, () => throwTo(rec.id)); else throwTo(rec.id);
    });
    if (isMe) b.addEventListener('contextmenu', (e) => { e.preventDefault(); if (b.classList.contains('trip') || b.classList.contains('tripping')) { game.toast('여행 중엔 캐릭터랑 놀 수 없어요', 1600); return; } if (extras) extras.openEmoteMenu(); });
    if (!isMe) {
      // 돌을 든 채로 꾹 누르면 메테오
      let lp = null;
      const cancel = () => { if (lp) { clearTimeout(lp.t); b.classList.remove('charging'); if (!lp.fired && me.walker) me.walker.charge(false); } };
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || curItem !== 'rock' || me.animal !== 'sunmu') return;
        b.classList.add('charging');
        if (me.walker) me.walker.charge(true);
        lp = { sx: e.clientX, sy: e.clientY, fired: false };
        lp.t = setTimeout(() => { lp.fired = true; b.classList.remove('charging'); meteorAt(rec); }, 600);
        const mv = (ev) => { if (lp && Math.hypot(ev.clientX - lp.sx, ev.clientY - lp.sy) > 6) cancel(); };
        const up = () => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          if (lp && lp.fired) rec.noClick = true;
          cancel(); lp = null;
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
    }
    if (isMe) b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePanel(); } });
    rec.el = b;
    return b;
  }

  function renderPal(rec) {
    if (!rec.el) makePal(rec);
    const away = rec.status === 'away';
    if (!rec.walker) {
      const startX = rec.me ? window.innerWidth - 140 : 40 + Math.random() * Math.max(100, window.innerWidth - 240);
      rec.walker = new window.EB_WALK.Walker(rec.el, rec.animal, PX, startX);
      rec.el.addEventListener('mouseenter', () => { rec.walker.hover = true; });
      rec.el.addEventListener('mouseleave', () => { rec.walker.hover = false; });
      window.EB_WALK.draggable(rec, {
        ground: () => window.innerHeight,
        onStart: () => {
          draggingAny = true; eb.setIgnore(false);
          // 내가 집혀 나가면 친구들 화면에서도 내 위에 쌓인 애들이 와르르
          if (rec.me && room && connected) { room.emit({ t: 'stack', on: null }); rec.walker.wasRiding = false; }
        },
        onEnd: () => {
          draggingAny = false;
          if (!rec.me) return;
          if (extras2 && extras2.tryStack()) return;
          if (extras) extras.onMyDrop();
        }
      });
    } else if (rec.walker.animal !== rec.animal) rec.walker.setAnimal(rec.animal);
    rec.walker.setPx(PX);
    rec.walker.setAway(away);
    rec.walker.still = moveMode === 'still' || (!!rec.me && gameStill);
    rec.el.classList.toggle('away', away);
    rec.el.querySelector('.t').textContent = rec.name;
    const st = away ? '자리 비움' : '온라인';
    rec.el.setAttribute('aria-label', rec.me
      ? '나, ' + rec.name + ', ' + st + '. 누르면 채팅 열기, 끌어서 옮기기'
      : rec.name + ', ' + st + '. 누르면 ' + ITEMS[curItem].label + ' 던지기, 끌어서 옮기기');
    rec.el.title = rec.name + ' · ' + st;
  }

  function renderDock() {
    peers.forEach((p) => { renderPal(p); if (!p.el.isConnected) dock.appendChild(p.el); });
    renderPal(me); if (!me.el.isConnected) dock.appendChild(me.el);
    if (extras3) extras3.applyDyes();
    if (grow) grow.applyStages();
    if (deco) deco.applyLooks();
    updateGroupLine();
  }

  // 움직임 루프
  let lastT = performance.now();
  // 모두 가만히 걷거나 서 있을 땐 초당 30번만 그려요 (던지기·들기 중엔 60번)
  const busyMove = (r) => r.walker && (r.walker.mode === 'air' || r.walker.mode === 'held' || r.walker.mode === 'wall' || r.walker.bug || r.walker.charging);
  // 1.24.2 최적화: 다들 가만히 있으면 초당 10번만, 배터리로 쓰면 더 아껴요.
  // 가만히 있을 땐 requestAnimationFrame 대신 타이머로 쉬어서 그 사이엔 아예 안 깨어나요.
  const CALM_ACT = { idle: 1, nap: 1, sit: 1, study: 1, perch: 1, fish: 1, sad: 1, hug: 1, melt: 1, eat: 1 };
  const calmOne = (r) => { const w = r.walker; if (!w) return true; if (w.bug || w.charging || w.landT > 0 || Math.abs(w.sq || 0) > 0.02) return false; if (w.mode !== 'ground' && w.mode !== 'ride' && !(w.mode === 'wall' && w.act !== 'climb')) return false; return !!CALM_ACT[w.act] || (w.act === 'walk' && Math.abs(w.walkV || 0) <= 4); };
  let onBattery = false;
  try { if (navigator.getBattery) navigator.getBattery().then((b) => { const f = () => { onBattery = !b.charging; }; f(); b.addEventListener('chargingchange', f); }).catch(() => {}); } catch (e) {}
  // 1.26 절전 모드: 자동(배터리일 때만) · 켜기 · 끄기. 켜지면 캐릭터와 어항을 덜 자주 그려서 배터리를 아껴요.
  window.EB_SAVER = {
    mode: () => { const m = load('eb_saver', 'auto'); return m === 'on' || m === 'off' ? m : 'auto'; },
    set: (m) => { store('eb_saver', m); window.EB_SAVER.apply(); },
    active: () => { const m = window.EB_SAVER.mode(); return m === 'on' || (m === 'auto' && onBattery); },
    onBattery: () => onBattery,
    apply: () => { document.body.classList.toggle('eb-saver', window.EB_SAVER.active()); const el = document.getElementById('eSaver'); if (el) el.value = window.EB_SAVER.mode(); const h = document.getElementById('eSaverNow'); if (h) h.textContent = window.EB_SAVER.active() ? '지금 절전 중' : (onBattery ? '배터리 사용 중' : '충전 중'); },
  };
  try { if (navigator.getBattery) navigator.getBattery().then((b) => { b.addEventListener('chargingchange', () => setTimeout(window.EB_SAVER.apply, 50)); }).catch(() => {}); } catch (e) {}
  let nextAt = 0;
  function schedule(gap) { if (gap > 40) setTimeout(() => requestAnimationFrame(loop), gap - 16); else requestAnimationFrame(loop); }
  function loop(t) {
    const busy = busyMove(me) || Array.from(peers.values()).some(busyMove);
    if (!busy && t < nextAt) { schedule(nextAt - t); return; }
    if (!busy && t - lastT < 30) { requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (t - lastT) / 1000);
    lastT = t;
    const maxW = window.innerWidth, maxH = window.innerHeight;
    const all = [me].concat(Array.from(peers.values()));
    if (t - (loop.lastFix || 0) > 1000) { loop.lastFix = t; all.forEach((r) => rescue(r, maxW, maxH)); }
    all.forEach((r) => {
      if (!r.walker) return;
      r.walker.hold = !!(r.me && panelOpen);
      r.walker.tick(reduceMotion ? 0 : dt, 8, maxW - r.walker.width() - 8, maxH - 160, maxW);
    });
    if (busy) { nextAt = 0; requestAnimationFrame(loop); return; }
    const calm = all.every(calmOne);
    const sv = window.EB_SAVER && window.EB_SAVER.active();
    const gap = calm ? (sv ? 250 : onBattery ? 160 : 100) : (sv ? 66 : onBattery ? 50 : 33);
    nextAt = t + gap; schedule(gap);

  // 캐릭터가 화면 밖이나 엉뚱한 상태에 갇히면 1초 안에 다시 보이게 되돌려요
  function rescue(r, maxW, maxH) {
    const w = r.walker; if (!w || !r.el) return;
    if (!r.el.isConnected) dock.appendChild(r.el);
    const lim = maxW - w.width() - 8;
    const bad = !isFinite(w.x) || !isFinite(w.y) || w.x < -40 || w.x > lim + 40 || w.y < -5 || w.y > maxH - 40;
    if (w.mode === 'ride' && (!w.base || !w.base.el || !w.base.el.isConnected)) { w.leaveRide(0, 200); return; }
    if (r.el.classList.contains('hiding') && !(games2 && games2.active)) r.el.classList.remove('hiding');
    if (w.mode === 'held' && !draggingAny) w.release(0, 0);
    if (!bad) { w.offT = 0; return; }
    if (w.act === 'run' && w.mode === 'ground' && (w.offT = (w.offT || 0) + 1) < 4) return;   // 달려 들어오는 중은 잠깐 봐줘요
    w.offT = 0;
    if (w.base && w.base.rider === w) w.base.rider = null;
    w.base = null; w.mode = 'air'; w.vx = 0; w.vy = 0;
    w.x = Math.max(8, Math.min(lim, isFinite(w.x) ? w.x : maxW / 2));
    w.y = Math.max(0, Math.min(maxH * 0.5, isFinite(w.y) ? w.y : 0));
    w.start('idle', 1);
  }
  window.__ebRescueAll = () => {
    const maxW = window.innerWidth;
    [me].concat(Array.from(peers.values())).forEach((r, i, a) => {
      const w = r.walker; if (!w) return;
      if (w.base && w.base.rider === w) w.base.rider = null;
      w.base = null; w.rider = null; w.lead = null; w.mode = 'air'; w.vx = 0; w.vy = 120;
      w.x = (maxW - 120) * (i + 1) / (a.length + 1); w.y = 60; w.start('idle', 1);
      if (r.el) { r.el.classList.remove('hiding', 'held'); if (!r.el.isConnected) dock.appendChild(r.el); }
    });
  };
  }
  requestAnimationFrame(loop);

  function bubble(rec, html, ms) {
    if (!rec || !rec.el) return;
    if (quiet && !rec.me) return;
    const b = rec.el.querySelector('.bub');
    b.innerHTML = html;
    b.classList.add('on');
    clearTimeout(rec.bt);
    if (ms) rec.bt = setTimeout(() => b.classList.remove('on'), ms);
  }
  function hideBubble(rec) { if (!rec || !rec.el) return; clearTimeout(rec.bt); rec.el.querySelector('.bub').classList.remove('on'); }
  const msgMs = (t) => Math.min(8000, 3500 + t.length * 60);

  function setBadge() {
    const bd = me.el && me.el.querySelector('.badge');
    if (!bd) return;
    bd.textContent = unread > 9 ? '9+' : String(unread);
    bd.classList.toggle('on', unread > 0);
  }

  // ---------- 새 채팅 알림 (채팅 탭 숫자 · 트레이 · 바탕화면 알림) ----------
  let chatNew = 0, lastNote = 0;
  function chatBadge() {
    const b = document.querySelector('.tabs [data-tab=chat]');
    if (b) {
      let d = b.querySelector('.tnum');
      if (chatNew > 0) { if (!d) { d = document.createElement('i'); d.className = 'tnum'; b.appendChild(d); } const t = chatNew > 99 ? '99+' : String(chatNew); if (d.textContent !== t) { d.textContent = t; d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); } }
      else if (d) d.remove();
    }
    try { if (eb.setUnread) eb.setUnread(chatNew); } catch (e) { /* 예전 설치 파일 */ }
  }
  function newChat(name, text, n) {
    if (panelOpen && curTab === 'chat' && document.hasFocus()) return;
    chatNew += n || 1; chatBadge();
    if (dnd || load('eb_chatnote', true) === false) return;
    if (panelOpen && curTab === 'chat') return;
    const now = Date.now(); if (now - lastNote < 4000) return; lastNote = now;
    if (eb.notify) { eb.notify({ title: n > 1 ? '안 읽은 채팅 ' + n + '개' : 'Edgebuds · ' + name, body: String(text).slice(0, 80), reply: true, tab: 'chat' }); return; }
    try {
      if (typeof Notification === 'undefined' || Notification.permission === 'denied') return;
      const nt = new Notification(n > 1 ? '안 읽은 채팅 ' + n + '개' : 'Edgebuds · ' + name, { body: String(text).slice(0, 80), silent: true, tag: 'eb-chat' });
      nt.onclick = () => { try { api.openTab('chat'); } catch (e) { /* 무시 */ } };
    } catch (e) { /* 알림을 못 쓰는 환경 */ }
  }
  // 내가 보낸 최근 채팅을 그룹 보관함에 남겨요 (일주일, 40개)
  let saveT = 0;
  function saveMine() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (!room || !connected || !room.saveHist) return;
      const wk = Date.now() - 7 * 864e5;
      const mine = hist.filter((h) => h.from === me.id && !h.sys && h.mid && h.ts > wk && !h.doodle && !String(h.mid).startsWith('n')).slice(-40)
        .filter((h) => !h.to || h.enc)
        .map((h) => { if (h.to) { const w = wOut(h); delete w.from; if (h.del) w.del = true; return w; } const o = { mid: h.mid, name: h.name, animal: h.animal, text: h.img ? '(사진)' : h.text, ts: h.ts }; ['rt', 'st', 'poll', 'to', 'edited', 'del'].forEach((k) => { if (h[k]) o[k] = h[k]; }); return o; });
      const mv = {}; Object.keys(votes).slice(-50).forEach((mid) => { if (votes[mid][me.id] != null) mv[mid] = votes[mid][me.id]; });
      room.saveHist(mine, { reacts: myReacts(), read: myRead, votes: mv, pin });
    }, 600);
  }
  function onSaved(items, fromId, whole) {
    if (whole) {
      if (whole.reacts && typeof whole.reacts === 'object') mergeReacts(fromId, whole.reacts);
      if (typeof whole.read === 'number') setRead(fromId, whole.read);
      if (whole.votes && typeof whole.votes === 'object') Object.keys(whole.votes).slice(-60).forEach((mid) => setVote(mid, fromId, whole.votes[mid]));
      if (whole.pin && typeof whole.pin === 'object') setPin(whole.pin, true);
    }
    let n = 0, last = null;
    items.slice(-40).forEach((m) => {
      if (!m || !m.mid || typeof m.ts !== 'number' || typeof m.text !== 'string') return;
      if (m.to && m.enc) {
        if (m.to !== me.id && fromId !== me.id) return;
        const ex0 = hist.find((x) => x.mid === String(m.mid));
        if (ex0) { if (m.del && !ex0.del && ex0.from === fromId) { ex0.del = true; ex0.text = '(삭제된 메시지)'; delete ex0.st; delete ex0.poll; saveHistNow(); renderLog(true); } return; }
        wOpen(m, fromId).then((h) => { if (h && pushHist(h) && fromId !== me.id) newChat(h.name, '🤫 ' + h.text); });
        return;
      }
      const h = { mid: String(m.mid), from: fromId, name: String(m.name || '친구').slice(0, 12), animal: ANIMALS[m.animal] ? m.animal : 'deer', text: m.text.slice(0, MAXLEN), ts: m.ts };
      cleanExtra(m, h);
      if (!seeIt(h)) return;
      const ex = hist.find((x) => x.mid === h.mid);
      if (ex) { if (ex.from === fromId && ((h.del && !ex.del) || (h.edited && ex.text !== h.text))) { Object.assign(ex, { text: h.text, edited: h.edited, del: h.del }); if (h.del) { delete ex.st; delete ex.poll; } saveHistNow(); } return; }
      if (pushHist(h)) { n++; last = h; }
    });
    if (n && last) newChat(last.name, n > 1 ? last.name + ': ' + last.text : last.text, n);
  }

  window.addEventListener('focus', () => { if (panelOpen && curTab === 'chat') { markRead(); if (chatNew) { chatNew = 0; chatBadge(); } } });

  // ---------- 아이템 던지기 ----------
  function animateThrow(from, to, item) {
    if (!from || !to || !from.el || !to.el || !ITEMS[item]) return;
    const a = from.el.querySelector('.body').getBoundingClientRect();
    const b = to.el.querySelector('.body').getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height * 0.3;
    const sw = (item === 'snow' || item === 'rock') && window.EB_DRAGON_SWAT ? window.EB_DRAGON_SWAT() : null;
    const x1 = sw ? sw.x : b.left + b.width / 2, y1 = sw ? sw.y : b.top + b.height * 0.4;
    const it = document.createElement('div');
    it.className = 'item';
    it.innerHTML = sprite(ITEMS[item].rows, ITEM_PAL, PX + 1.5);
    document.body.appendChild(it);
    const hw = it.offsetWidth / 2, hh = it.offsetHeight / 2;
    const peak = Math.min(y0, y1) - Math.max(90, Math.abs(x1 - x0) * 0.45), T = 650;
    let t0 = null;
    const step = (t) => {
      if (t0 === null) t0 = t;
      const k = reduceMotion ? 1 : Math.min(1, (t - t0) / T);
      const x = x0 + (x1 - x0) * k, y = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * peak + k * k * y1;
      it.style.left = (x - hw) + 'px'; it.style.top = (y - hh) + 'px';
      it.style.transform = 'rotate(' + Math.round(k * 540) + 'deg)';
      if (k < 1) requestAnimationFrame(step);
      else if (sw) {
        // 용이 쳐내요: 맞은 자리에서 튕겨 하늘로 날아가요
        sw.hit();
        const vx = (x1 >= x0 ? 1 : -1) * -(260 + Math.random() * 120), t1 = performance.now();
        const fly = (n) => { const s = (n - t1) / 1000; it.style.left = (x1 + vx * s - hw) + 'px'; it.style.top = (y1 - 520 * s + 600 * s * s - hh) + 'px'; it.style.transform = 'rotate(' + Math.round(s * 1400) + 'deg)'; if (s < 1.1) requestAnimationFrame(fly); else it.remove(); };
        requestAnimationFrame(fly);
      } else {
        it.remove();
        if (extras3) extras3.sfx(item === 'cookie' ? 'pop' : 'hit');
        if (extras2 && extras2.onItemLand(from, to, item)) return;
        if (TH && TH.land(item, from, to, x1, y1, it)) return;
        to.el.classList.remove('hit'); void to.el.offsetWidth; to.el.classList.add('hit'); if (to.walker) to.walker.hit(from.walker && from.walker.x > to.walker.x);
        setTimeout(() => to.el && to.el.classList.remove('hit'), 520);
      }
    };
    requestAnimationFrame(step);
  }

  function playMeteor(from, to, fromDragon) {
    if (!to || !to.el) return;
    if (!fromDragon && api.bigdragon) api.bigdragon.meteorToo(() => playMeteor(null, to, true));
    const tr = to.el.querySelector('.body').getBoundingClientRect();
    window.EB_FX.meteor({
      layer: $('fx'), target: tr, shakeEl: document.body,
      onImpact: () => {
        const cx = tr.left + tr.width / 2;
        [me].concat(Array.from(peers.values())).forEach((r) => {
          if (!r.walker || !r.el) return;
          const b = r.el.querySelector('.body').getBoundingClientRect();
          const d = (b.left + b.width / 2) - cx;
          if (r === to) r.walker.blast(d >= 0 ? 1 : -1, 1);
          else if (Math.abs(d) < 160) r.walker.blast(d >= 0 ? 1 : -1, 0.5);
        });
      }
    });
    if (from) sysLog(from.name + '의 메테오가 ' + to.name + '에게 떨어졌어요', true);
    else if (fromDragon) sysLog('검은 용도 ' + to.name + '에게 메테오를 쐈어요!', true);
  }
  function meteorAt(rec) {
    if (!connected || !room) { sysLog('연결이 안 돼서 메테오를 못 불렀어요.'); return; }
    room.emit({ t: 'meteor', to: rec.id });
    if (me.walker) me.walker.cast();
    setTimeout(() => playMeteor(me, rec), 380);
  }

  function throwTo(id) {
    const to = peers.get(id);
    if (!to) return;
    if (!connected) { sysLog('연결이 안 돼서 던지지 못했어요.'); return; }
    animateThrow(me, to, curItem);
    room.emit({ t: 'throw', to: id, item: curItem });
    if (grow) grow.bond(id, 1);
    ACH.bump('throw');
    sysLog(me.name + ' → ' + to.name + ' ' + ITEMS[curItem].label, true);
  }

  // ---------- 기록 ----------
  const logEl = $('log');
  const histKey = () => 'eb_hist_' + (group ? group.code : 'none');

  function pushHist(m) {
    if (m.mid && hist.some((h) => h.mid === m.mid)) return false;
    hist.push(m);
    hist.sort((a, b) => a.ts - b.ts);
    if (hist.length > 150) hist = hist.slice(-150);
    // 사진은 용량이 커서 최근 6장만 저장해요
    const imgs = hist.filter((h) => h.img); const keep = new Set(imgs.slice(-6));
    store(histKey(), hist.map((h) => (h.img && !keep.has(h) ? Object.assign({}, h, { img: undefined, text: '(지난 사진)' }) : h)));
    renderLog(m.from === me.id && !m.sys ? 'bottom' : 'auto');
    return true;
  }
  const validImg = (s) => typeof s === 'string' && s.length < 450000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
  // ---------- 사진 ----------
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('이미지 파일만 보낼 수 있어요'));
      const im = new Image(), fr = new FileReader();
      im.onload = () => {
        let side = 560, q = 0.72, out = '';
        for (let k = 0; k < 6; k++) {
          const sc = Math.min(1, side / Math.max(im.width, im.height));
          const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc));
          const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q);
          if (out.length < 200000) break;
          side = Math.round(side * 0.8); q = Math.max(0.45, q - 0.08);
        }
        resolve(out);
      };
      im.onerror = () => reject(new Error('사진을 열 수 없어요'));
      fr.onload = () => { im.src = fr.result; };
      fr.onerror = () => reject(new Error('사진을 읽을 수 없어요'));
      fr.readAsDataURL(file);
    });
  }
  async function sendPhoto(file) {
    if (!room || !connected) { game.toast('연결된 뒤에 보낼 수 있어요', 1600); return; }
    let img;
    try { img = await shrinkImage(file); } catch (e) { game.toast(e.message, 1800); return; }
    const mid = N.newId();
    room.emit({ t: 'photo', mid, img, name: me.name, animal: me.animal });
    saveMine();
    if (extras) extras.breakFocus('사진을 보내서');
    pushHist({ mid, from: me.id, name: me.name, animal: me.animal, text: '(사진)', img, ts: Date.now() });
    ACH.bump('msg');
  }
  function sysLog(text, keep, jl) {
    const m = { mid: keep ? N.newId() : null, sys: true, text, ts: Date.now(), jl };
    // 같은 친구의 들어왔어요/나갔어요는 하나만 남겨요
    if (jl) { for (let i = hist.length - 1; i >= Math.max(0, hist.length - 60); i--) if (hist[i].jl === jl) { hist.splice(i, 1); break; } }
    if (keep) pushHist(m);
    else { hist.push(m); if (hist.length > 300) hist.splice(0, hist.length - 300); renderLog('auto'); }
  }
  const avCache = {};
  const avatar = (k) => { k = ANIMALS[k] ? k : 'deer'; return avCache[k] || (avCache[k] = window.EB_SPRITES.frames(k, 1.5).idle); };
  // 채팅창이 닫혀 있으면 다시 그리지 않고, 열 때 한 번에 그려요
  let logDirty = false;
  // ---------- 채팅 기록 그리기: 날짜 줄 · 새 메시지 줄 · 답장 · 반응 · 읽음 ----------
  const DAYN = ['일', '월', '화', '수', '목', '금', '토'];
  function dayLabel(ts) {
    const d = new Date(ts), t = new Date(); t.setHours(0, 0, 0, 0);
    const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const diff = Math.round((t - d0) / 864e5);
    if (diff === 0) return '오늘'; if (diff === 1) return '어제';
    return (d.getFullYear() !== t.getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAYN[d.getDay()] + ')';
  }
  let jumpN = 0;
  function showJump(add) {
    let b = document.getElementById('jumpNew');
    if (!add) { jumpN = 0; if (b) b.hidden = true; return; }
    jumpN++;
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'jumpNew'; b.className = 'jumpnew'; logEl.parentElement.appendChild(b);
      b.addEventListener('click', () => { logEl.scrollTo({ top: logEl.scrollHeight, behavior: 'smooth' }); showJump(false); }); }
    b.textContent = '새 메시지 ' + jumpN + '개 ↓'; b.hidden = false;
  }
  logEl.addEventListener('scroll', () => { if (jumpN && logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 40) showJump(false); }, { passive: true });
  function renderLog(keepScroll) {
    if (!panelOpen) { logDirty = true; return; }
    logDirty = false;
    const ql = searchQ.toLowerCase();
    const vis = hist.filter(seeIt);
    const items = ql ? vis.filter((m) => !m.sys && !m.del && String(m.text).toLowerCase().includes(ql)).slice(-80) : vis.slice(-logLimit);
    renderPin();
    if (ql && !items.length) { logEl.innerHTML = '<li class="empty"><b>\'' + esc(searchQ) + '\' 검색 결과가 없어요</b></li>'; return; }
    if (!items.length) { logEl.innerHTML = '<li class="empty"><b>첫 인사를 보내보세요</b><span>캐릭터를 끌어서 던지기 · 친구 위에서 문지르면 쓰다듬기<br>친구 두 번 클릭은 콕 찌르기 · 내 캐릭터 우클릭은 감정 표현<br>친구 캐릭터를 누르면 아래에서 고른 걸 던져요</span></li>'; return; }
    const atBottom = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 40;
    // 읽음: 친구마다 마지막으로 읽은 메시지 밑에 작은 얼굴
    const readAt = {};
    Object.keys(reads).forEach((id) => {
      if (id === me.id) return;
      let k = -1; for (let i = items.length - 1; i >= 0; i--) if (!items[i].sys && items[i].ts <= reads[id]) { k = i; break; }
      if (k >= 0) { const p = peers.get(id); (readAt[k] = readAt[k] || []).push({ id, name: p ? p.name : (nameOf(id) || '친구'), animal: p ? p.animal : (animalOf(id) || 'deer') }); }
    });
    let out = '', lastDay = '', newShown = false, prev = null;
    items.forEach((m, i) => {
      const dl = dayLabel(m.ts);
      if (dl !== lastDay) { out += '<li class="dsep"><span>' + dl + '</span></li>'; lastDay = dl; prev = null; }
      if (!newShown && !ql && divTs && !m.sys && m.from !== me.id && m.ts > divTs) { out += '<li class="newsep"><span>여기부터 새 메시지</span></li>'; newShown = true; prev = null; }
      if (m.sys) { prev = null; out += '<li class="sys">' + esc(m.text) + ' · <time>' + hhmm(m.ts) + '</time></li>'; return; }
      const body = m.del ? '<i class="deleted">삭제된 메시지예요</i>' : m.st && window.EB_STK ? window.EB_STK.html(m.st) : m.poll ? pollHtml(m) : m.img && validImg(m.img) ? '<img class="pimg" alt="사진" src="' + m.img + '">' : m.doodle && extras2 && extras2.validDoodle(m.doodle) ? '<span class="dlog">' + extras2.doodleSvg(m.doodle, 6) + '</span>' : richText(m.text, ql) + (m.edited ? ' <small class="edited">(수정됨)</small>' : '');
      const q = m.rt ? '<button type="button" class="rq" data-go="' + esc(m.rt.mid) + '"><b>' + esc(m.rt.name) + '</b> ' + esc(m.rt.text) + '</button>' : '';
      const rx = reacts[m.mid] ? Object.keys(reacts[m.mid]).filter((e) => reacts[m.mid][e].length).map((e) => '<button type="button" class="rx' + (reacts[m.mid][e].includes(me.id) ? ' on' : '') + '" data-rx="' + e + '" title="' + esc(reacts[m.mid][e].map((id) => (id === me.id ? me.name : nameOf(id) || '친구')).join(', ')) + '">' + e + ' ' + reacts[m.mid][e].length + '</button>').join('') : '';
      const rd = readAt[i] ? '<span class="reads">' + readAt[i].slice(0, 8).map((r) => '<i title="' + esc(r.name) + ' 읽음">' + avatar(r.animal) + '</i>').join('') + '</span>' : '';
      const mine = m.from === me.id;
      const acts = m.mid && !m.del ? '<span class="acts"><button type="button" data-act="reply" title="답장">↩</button><button type="button" data-act="react" title="반응">☺</button>' + (m.to ? '' : '<button type="button" data-act="pin" title="고정">📌</button>') + (mine ? (m.st || m.poll || m.img || m.doodle || m.to ? '' : '<button type="button" data-act="edit" title="수정">✎</button>') + '<button type="button" data-act="del" title="삭제">🗑</button>' : '<button type="button" data-act="whisper" title="귓속말">🤫</button>') + '</span>' : '';
      const wt = m.to ? '<span class="wtag">' + (m.enc ? '🔒' : '🤫') + ' ' + (mine ? esc(memberName(m.to)) + '에게' : '나에게만') + '</span>' : '';
      const cont = prev && prev.from === m.from && m.ts - prev.ts < 180000 && !m.rt && !prev.to === !m.to; prev = m;
      out += '<li class="' + (m.from === me.id ? 'mine' : '') + (cont ? ' cont' : '') + (m.to ? ' whisper' : '') + (m.st ? ' stkmsg' : '') + '" data-mid="' + esc(m.mid || '') + '"><span class="av">' + avatar(m.animal) + '</span><span class="meta"><b>' + esc(m.name) + '</b><time>' + hhmm(m.ts) + '</time>' + wt + acts + '</span><span class="txt">' + q + body + '</span>' + (rx ? '<span class="rxs">' + rx + '</span>' : '') + rd + '</li>';
    });
    const st = logEl.scrollTop, had = logEl.childElementCount > 1;
    logEl.innerHTML = out;
    // 1.23.3: 위로 올려서 읽는 중이면 새 메시지가 와도 그 자리 그대로 + '새 메시지 ↓' 버튼
    if (keepScroll === 'auto' && !atBottom && had) { logEl.scrollTop = st; showJump(true); return; }
    if (keepScroll === 'bottom') { logEl.scrollTop = logEl.scrollHeight; showJump(false); return; }
    if (keepScroll === true && !atBottom) logEl.scrollTop = st;
    else { const ns = logEl.querySelector('.newsep'); if (ns && keepScroll !== true && !atBottom) ns.scrollIntoView({ block: 'center' }); else logEl.scrollTop = logEl.scrollHeight; }
  }
  const saveHistNow = () => { if (group) store(histKey(), hist.map((h) => (h.img ? Object.assign({}, h, { img: undefined, text: '(지난 사진)' }) : h))); };
  function bubbleHtml(h) { return h.st && window.EB_STK ? window.EB_STK.html(h.st, 'small') : h.poll ? '📊 ' + esc(h.poll.q) : esc(short(h.text)); }
  function richText(t, ql) {
    let x = esc(t);
    x = x.replace(/@([^\s@]{1,12})/g, (w, n) => '<b class="ment' + (n === me.name || n === '모두' ? ' me' : '') + '">' + w + '</b>');
    if (ql) { const qe = esc(ql).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); x = x.replace(new RegExp('(' + qe + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>'); }
    return x;
  }
  function members() {
    const m = new Map();
    for (let i = hist.length - 1; i >= 0; i--) { const h = hist[i]; if (!h.sys && h.from && h.from !== me.id && !m.has(h.from) && h.name) m.set(h.from, { id: h.from, name: h.name, animal: h.animal, on: false }); }
    peers.forEach((p, id) => m.set(id, { id, name: p.name, animal: p.animal, on: true }));
    return [...m.values()].sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
  }
  const memberName = (id) => { const p = peers.get(id); return p ? p.name : (nameOf(id) || '친구'); };
  // 투표
  function setVote(mid, who, i) {
    const h = hist.find((x) => x.mid === mid); if (!h || !h.poll) return;
    i = i == null ? null : i | 0; if (i != null && (i < 0 || i >= h.poll.opts.length)) return;
    const v = votes[mid] = votes[mid] || {};
    if (i == null) delete v[who]; else v[who] = i;
    if (group) store('eb_votes_' + group.code, votes);
  }
  function pollHtml(m) {
    const v = votes[m.mid] || {}, ids = Object.keys(v), n = ids.length, my = v[me.id];
    return '<span class="poll"><b>📊 ' + esc(m.poll.q) + '</b>' + m.poll.opts.map((o, i) => {
      const c = ids.filter((id) => v[id] === i).length, pc = n ? Math.round(c * 100 / n) : 0;
      return '<button type="button" class="popt' + (my === i ? ' on' : '') + '" data-vote="' + i + '"><i style="width:' + pc + '%"></i><span>' + esc(o) + '</span><em>' + c + '</em></button>';
    }).join('') + '<small>' + n + '명 참여 · 다시 누르면 취소</small></span>';
  }
  // 고정
  function setPin(p, remote) {
    if (!p || typeof p.ts !== 'number') return;
    if (pin && pin.ts >= p.ts) return;
    pin = { mid: String(p.mid || '').slice(0, 40), name: String(p.name || '').slice(0, 12), text: String(p.text || '').slice(0, 80), ts: p.ts, on: !!p.on };
    if (group) store('eb_pin_' + group.code, pin);
    renderPin();
    if (!remote) { if (room && connected) room.emit({ t: 'pin', pin }); saveMine(); }
  }
  function renderPin() {
    const b = $('pinBar'); if (!b) return;
    b.hidden = !(pin && pin.on);
    if (pin && pin.on) b.innerHTML = '<span>📌 <b>' + esc(pin.name) + '</b> ' + esc(pin.text) + '</span><i data-unpin title="고정 풀기">✕</i>';
  }
  function jumpTo(mid) {
    const idx = hist.filter(seeIt).findIndex((h) => h.mid === mid);
    if (idx < 0) { game.toast('예전 메시지라 기록에 없어요', 1600); return; }
    const vis = hist.filter(seeIt).length;
    if (vis - idx > logLimit) logLimit = vis - idx + 5;
    searchQ = ''; if ($('chatQ')) $('chatQ').value = '';
    renderLog(true);
    const t = logEl.querySelector('li[data-mid="' + CSS.escape(mid) + '"]');
    if (t) { t.scrollIntoView({ block: 'center' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }
  }
  // 수정 · 삭제
  function setEdit(m) {
    editing = m ? m.mid : null;
    if (m) { setReply(null); const bar = $('replyBar'); bar.hidden = false; bar.querySelector('span').innerHTML = '✎ 메시지 수정 중 · Enter로 저장, Esc로 취소'; $('msg').value = m.text; $('msg').focus(); }
    else { const bar = $('replyBar'); if (!replyTo) bar.hidden = true; }
  }
  function doEdit(mid, text) {
    const h = hist.find((x) => x.mid === mid && x.from === me.id);
    setEdit(null);
    if (!h) return true;
    if (h.text !== text) { h.text = text; h.edited = true; saveHistNow(); renderLog(true); if (room && connected) room.emit({ t: 'edit', mid, text }); saveMine(); }
    return true;
  }
  function doDelete(mid) {
    const h = hist.find((x) => x.mid === mid && x.from === me.id); if (!h) return;
    h.del = true; h.text = '(삭제된 메시지)'; delete h.st; delete h.poll; delete h.rt;
    saveHistNow(); renderLog(true);
    if (room && connected) room.emit({ t: 'del', mid });
    if (pin && pin.on && pin.mid === mid) setPin({ mid, ts: Date.now(), on: false });
    saveMine();
  }
  // 귓속말
  function setWhisper(m) {
    whisperTo = m ? { id: m.id, name: m.name } : null;
    const b = $('whisperBar'); if (!b) return;
    b.hidden = !m;
    if (m) { b.querySelector('span').innerHTML = '🤫 <b>' + esc(m.name) + '</b>님에게만 보내는 중'; $('msg').focus(); }
  }
  // 팝업 (이모티콘 · 더보기 · @이름)
  function closePops(except) { ['stkBox', 'moreBox', 'mentionBox'].forEach((id) => { if (id !== except && $(id)) $(id).hidden = true; }); }
  document.addEventListener('click', (e) => { if (!e.target.closest('.cpop,#stkBtn,#moreBtn')) closePops(); });
  let stkPack = 'pals';
  function renderStk() {
    const K = window.EB_STK; if (!K) return;
    const own = load('eb_stkpacks', []);
    const has = (p) => !K.PACKS[p][1] || own.includes(p);
    const box = $('stkBox');
    box.innerHTML = '<div class="stktabs">' + Object.keys(K.PACKS).map((p) => '<button type="button" data-pack="' + p + '" class="' + (p === stkPack ? 'on' : '') + '">' + K.PACKS[p][0] + (has(p) ? '' : ' 🔒') + '</button>').join('') + '</div>' +
      '<div class="stkgrid' + (has(stkPack) ? '' : ' locked') + '">' + Object.keys(K.PACKS[stkPack][2]).map((k) => '<button type="button" data-stk="' + stkPack + ':' + k + '" title="' + K.PACKS[stkPack][2][k][0] + '">' + K.html(stkPack + ':' + k) + '<small>' + K.PACKS[stkPack][2][k][0] + '</small></button>').join('') + '</div>' +
      (has(stkPack) ? '' : '<button type="button" class="btn primary stkbuy" data-buy="' + stkPack + '">' + K.PACKS[stkPack][1].toLocaleString() + '하트로 이 팩 열기</button>');
  }
  $('stkBtn').addEventListener('click', () => { const b = $('stkBox'); closePops('stkBox'); b.hidden = !b.hidden; if (!b.hidden) renderStk(); });
  $('stkBox').addEventListener('click', (e) => {
    const K = window.EB_STK;
    const t = e.target.closest('[data-pack]'); if (t) { stkPack = t.dataset.pack; renderStk(); return; }
    const by = e.target.closest('[data-buy]');
    if (by) {
      const p = by.dataset.buy, pr = K.PACKS[p][1];
      if (by.dataset.sure !== '1') { by.dataset.sure = '1'; by.textContent = '정말 ' + pr.toLocaleString() + '하트를 쓸까요? 한 번 더 누르세요'; return; }
      if (!(extras && extras.spendHearts(pr))) { game.toast('하트가 모자라요 (' + pr + '하트 필요)', 2000); renderStk(); return; }
      store('eb_stkpacks', load('eb_stkpacks', []).concat([p])); game.toast(K.PACKS[p][0] + ' 팩을 열었어요!', 1800); renderStk(); return;
    }
    const st = e.target.closest('[data-stk]');
    if (st && !st.closest('.locked')) { if (sendChat('', { st: st.dataset.stk })) $('stkBox').hidden = true; }
  });
  function renderMore(mode) {
    const box = $('moreBox');
    if (mode === 'poll') {
      box.innerHTML = '<div class="pollf"><b>📊 투표 만들기</b><input data-f="q" maxlength="80" placeholder="질문 (예: 오늘 뭐 먹지?)">' + [1, 2, 3, 4].map((i) => '<input data-f="o' + i + '" maxlength="30" placeholder="선택 ' + i + (i > 2 ? ' (안 써도 돼요)' : '') + '">').join('') + '<button class="btn primary" type="button" data-go>투표 보내기</button></div>';
      const go = () => {
        const v = (k) => box.querySelector('[data-f=' + k + ']').value.trim();
        const opts = [1, 2, 3, 4].map((i) => v('o' + i)).filter(Boolean);
        if (!v('q')) { game.toast('질문을 써 주세요', 1600); return; }
        if (opts.length < 2) { game.toast('선택지를 2개 이상 써 주세요', 1600); return; }
        if (sendChat('', { poll: { q: v('q'), opts } })) box.hidden = true;
      };
      box.querySelector('[data-go]').addEventListener('click', go);
      box.querySelectorAll('input').forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } }));
      setTimeout(() => box.querySelector('input').focus(), 30);
      return;
    }
    if (mode === 'whisper') {
      const ms = members();
      box.innerHTML = '<b class="mtitle">🤫 누구에게 귓속말할까요? <small>(둘만 읽을 수 있게 잠가요)</small></b>' + (ms.length ? ms.map((m) => '<button type="button" class="mrow" data-w="' + esc(m.id) + '"' + (pks[m.id] ? '' : ' disabled title="이 친구가 앱을 업데이트해야 받을 수 있어요"') + '><span class="av">' + avatar(m.animal) + '</span>' + esc(m.name) + (m.on ? ' <i class="ondot"></i>' : '') + (pks[m.id] ? ' <small>🔒</small>' : ' <small>업데이트 필요</small>') + '</button>').join('') : '<p class="sub">아직 대화한 친구가 없어요</p>');
      box.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { const m = ms.find((x) => x.id === b.dataset.w); setWhisper(m); box.hidden = true; }));
      return;
    }
    box.innerHTML = '<button type="button" class="mrow" data-m="poll">📊 투표 만들기</button><button type="button" class="mrow" data-m="whisper">🤫 귓속말 보내기</button><button type="button" class="mrow" data-m="share">📺 화면 공유하기</button>';
    box.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); if (b.dataset.m === 'share') { box.hidden = true; if (api.desk) api.desk.startShare(); return; } renderMore(b.dataset.m); }));
  }
  $('moreBtn').addEventListener('click', () => { const b = $('moreBox'); closePops('moreBox'); b.hidden = !b.hidden; if (!b.hidden) renderMore(); });
  if ($('whisperX')) $('whisperX').addEventListener('click', () => setWhisper(null));
  // @이름 자동완성
  let mSel = 0, mList = [];
  function mentionCheck() {
    const inp = $('msg'), pos = inp.selectionStart || 0, before = inp.value.slice(0, pos);
    const mm = /(^|\s)@([^\s@]*)$/.exec(before);
    const box = $('mentionBox');
    if (!mm) { box.hidden = true; return; }
    const q = mm[2].toLowerCase();
    mList = [{ id: '*', name: '모두', animal: '' }].concat(members()).filter((m) => m.name.toLowerCase().includes(q)).slice(0, 6);
    if (!mList.length) { box.hidden = true; return; }
    mSel = Math.min(mSel, mList.length - 1);
    box.innerHTML = mList.map((m, i) => '<button type="button" class="mrow' + (i === mSel ? ' sel' : '') + '" data-i="' + i + '">' + (m.animal ? '<span class="av">' + avatar(m.animal) + '</span>' : '📣 ') + esc(m.name) + (m.on ? ' <i class="ondot"></i>' : '') + '</button>').join('');
    closePops('mentionBox'); box.hidden = false;
    box.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('mousedown', (e) => { e.preventDefault(); pickMention(+b.dataset.i); }));
  }
  function pickMention(i) {
    const m = mList[i]; if (!m) return;
    const inp = $('msg'), pos = inp.selectionStart || 0, before = inp.value.slice(0, pos), after = inp.value.slice(pos);
    const nb = before.replace(/@([^\s@]*)$/, '@' + m.name + ' ');
    inp.value = nb + after; inp.setSelectionRange(nb.length, nb.length);
    $('mentionBox').hidden = true; mSel = 0;
  }
  $('msg').addEventListener('input', mentionCheck);
  $('msg').addEventListener('keydown', (e) => {
    const box = $('mentionBox');
    if (!box.hidden && mList.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mSel = (mSel + (e.key === 'ArrowDown' ? 1 : -1) + mList.length) % mList.length; mentionCheck(); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pickMention(mSel); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); box.hidden = true; return; }
    }
    if (e.key === 'Escape' && editing) { e.stopPropagation(); setEdit(null); $('msg').value = ''; }
    else if (e.key === 'Escape' && whisperTo && !replyTo) { e.stopPropagation(); setWhisper(null); }
  });
  // 검색
  if ($('chatQ')) {
    $('chatQ').addEventListener('input', (e) => { searchQ = e.target.value.trim(); renderLog(); });
    $('chatQ').addEventListener('keydown', (e) => { if (e.key === 'Escape' && searchQ) { e.stopPropagation(); e.target.value = ''; searchQ = ''; renderLog(); } });
  }
  $('pinBar').addEventListener('click', (e) => {
    if (e.target.closest('[data-unpin]')) { setPin({ mid: pin.mid, name: pin.name, text: pin.text, ts: Date.now(), on: false }); return; }
    if (pin) jumpTo(pin.mid);
  });

  const nameOf = (id) => { for (let i = hist.length - 1; i >= 0; i--) if (hist[i].from === id && hist[i].name) return hist[i].name; return ''; };
  const animalOf = (id) => { for (let i = hist.length - 1; i >= 0; i--) if (hist[i].from === id && hist[i].animal) return hist[i].animal; return ''; };

  // 답장
  function setReply(m) {
    if (m && editing) { editing = null; $('msg').value = ''; }
    replyTo = m;
    const bar = $('replyBar'); if (!bar) return;
    bar.hidden = !m;
    if (m) { bar.querySelector('span').innerHTML = '<b>' + esc(m.name) + '</b>님에게 답장 · ' + esc(String(m.text).slice(0, 40)); $('msg').focus(); }
  }
  // 반응: reacts[mid][emoji] = [보낸 사람 id...]
  function setReact(mid, e, who, on) {
    if (!EMOJIS.includes(e)) return;
    const r = reacts[mid] = reacts[mid] || {}; const l = r[e] = r[e] || [];
    const i = l.indexOf(who);
    if (on && i < 0) l.push(who); if (!on && i >= 0) l.splice(i, 1);
    if (!l.length) delete r[e]; if (!Object.keys(r).length) delete reacts[mid];
    const keys = Object.keys(reacts); if (keys.length > 300) keys.slice(0, keys.length - 300).forEach((k) => delete reacts[k]);
    if (group) store('eb_react_' + group.code, reacts);
  }
  function myReacts() { const o = {}; Object.keys(reacts).slice(-120).forEach((mid) => { const es = Object.keys(reacts[mid]).filter((e) => reacts[mid][e].includes(me.id)); if (es.length) o[mid] = es; }); return o; }
  function mergeReacts(who, obj) {
    // 그 사람이 남겨 둔 반응으로 맞춰요 (보관함에 있는 메시지 범위만)
    Object.keys(obj).slice(-150).forEach((mid) => { const es = Array.isArray(obj[mid]) ? obj[mid] : []; es.forEach((e) => setReact(String(mid), e, who, true)); });
    renderLog(true);
  }
  function toggleReact(mid, e) {
    const on = !(reacts[mid] && reacts[mid][e] && reacts[mid][e].includes(me.id));
    setReact(mid, e, me.id, on); renderLog(true);
    if (room && connected) room.emit({ t: 'react', mid, e, on });
    saveMine();
  }
  // 읽음
  function setRead(who, ts) { if (!who || who === me.id) return; if ((reads[who] || 0) >= ts) return; reads[who] = Math.min(ts, Date.now() + 6e4); if (group) store('eb_reads_' + group.code, reads); }
  let readT = 0;
  function markRead() {
    const last = hist.length ? hist[hist.length - 1].ts : 0;
    seenTs = Math.max(seenTs, last, Date.now()); if (group) store('eb_seen_' + group.code, seenTs);
    if (last <= myRead) return;
    myRead = last;
    clearTimeout(readT);
    readT = setTimeout(() => { if (room && connected) room.emit({ t: 'read', ts: myRead }); saveMine(); }, 500);
  }
  function openPicker(li, mid) {
    document.querySelectorAll('.rxpick').forEach((x) => x.remove());
    const pk = document.createElement('span'); pk.className = 'rxpick';
    pk.innerHTML = EMOJIS.map((e) => '<button type="button" data-pick="' + e + '">' + e + '</button>').join('');
    li.appendChild(pk);
    pk.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pick]'); if (b) { ev.stopPropagation(); pk.remove(); toggleReact(mid, b.dataset.pick); } });
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!pk.contains(ev.target)) { pk.remove(); document.removeEventListener('click', off); } }), 0);
  }
  logEl.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-mid]'); if (!li) return;
    const mid = li.dataset.mid; if (!mid) return;
    const go = e.target.closest('[data-go]');
    if (go) { const t = logEl.querySelector('li[data-mid="' + CSS.escape(go.dataset.go) + '"]'); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); } return; }
    const rx = e.target.closest('[data-rx]'); if (rx) { toggleReact(mid, rx.dataset.rx); return; }
    const vt = e.target.closest('[data-vote]');
    if (vt) { const i = +vt.dataset.vote, cur = (votes[mid] || {})[me.id]; const nv = cur === i ? null : i; setVote(mid, me.id, nv); renderLog(true); if (room && connected) room.emit({ t: 'vote', mid, i: nv }); saveMine(); return; }
    const act = e.target.closest('[data-act]');
    if (!act) { if (searchQ) jumpTo(mid); return; }
    const m = hist.find((h) => h.mid === mid); if (!m) return;
    if (act.dataset.act === 'pin') { setPin({ mid, name: m.name, text: m.st ? '(스티커)' : m.poll ? '📊 ' + m.poll.q : m.img ? '(사진)' : m.text, ts: Date.now(), on: true }); game.toast('채팅 맨 위에 고정했어요', 1400); return; }
    if (act.dataset.act === 'edit') { setEdit(m); return; }
    if (act.dataset.act === 'del') { if (act.dataset.sure !== '1') { act.dataset.sure = '1'; act.textContent = '삭제?'; act.classList.add('warn'); setTimeout(() => { if (act.isConnected) { act.dataset.sure = ''; act.textContent = '🗑'; act.classList.remove('warn'); } }, 2500); return; } doDelete(mid); return; }
    if (act.dataset.act === 'whisper') { setWhisper({ id: m.from, name: m.name }); return; }
    if (act.dataset.act === 'reply') { if (m.to) setWhisper({ id: m.from === me.id ? m.to : m.from, name: m.from === me.id ? memberName(m.to) : m.name }); setReply({ mid, name: m.name, text: m.to ? '(귓속말)' : m.img ? '(사진)' : m.doodle ? '(그림 쪽지)' : m.text }); }
    else openPicker(li, mid);
  });
  logEl.addEventListener('dblclick', (e) => { const li = e.target.closest('li[data-mid]'); if (li && li.dataset.mid && !e.target.closest('.pimg')) { const m = hist.find((h) => h.mid === li.dataset.mid); if (m) setReply({ mid: m.mid, name: m.name, text: m.img ? '(사진)' : m.text }); } });
  if ($('replyX')) $('replyX').addEventListener('click', () => { if (editing) { setEdit(null); $('msg').value = ''; } setReply(null); });
  $('msg').addEventListener('keydown', (e) => { if (e.key === 'Escape' && replyTo) { e.stopPropagation(); setReply(null); } });

  // ---------- 네트워크 ----------
  const connEl = $('conn');
  function setConn(kind, detail) {
    connected = kind === 'ok';
    connEl.className = 'conn ' + (kind === 'ok' ? 'ok' : 'bad');
    connEl.textContent = kind === 'ok' ? '연결됨' : kind === 'retry' ? '다시 연결하는 중…' : ('연결 끊김' + (detail ? ' (' + detail + ')' : ''));
  }

  function updateGroupLine() {
    $('gline').textContent = group ? ('코드 ' + N.fmtCode(group.code) + ' · ' + (peers.size + 1) + '명') : '그룹 없음';
  }

  function clearPeers() {
    peers.forEach((p) => p.el && p.el.remove());
    peers.clear();
  }

  // ---------- 명함: 꺼진 친구도 마지막 접속 · 점수 · 프로필 ----------
  let cards = {};
  const recCache = {};
  const cardsKey = () => 'eb_cards_' + (group ? group.code : 'none');
  let cardsT = 0;
  const saveCards = () => { clearTimeout(cardsT); cardsT = setTimeout(() => store(cardsKey(), cards), 800); };
  const slimP = (p) => { const o = {}; ['sb', 'wk', 'pf', 'aq', 'stg', 'co', 'aqd', 'mk', 'ds', 'want', 'aqL'].forEach((k) => { if (p[k] != null) o[k] = p[k]; }); return o; };
  function cardRec(id) {
    const c = cards[id]; if (!c) return null;
    const r = recCache[id] || (recCache[id] = { id, extra: {} });
    r.name = c.name; r.animal = c.animal; r.offline = true;
    if (!r._fed && c.p) { r._fed = true; try { if (market) market.onPresence(r, c.p); } catch (e) { /* 무시 */ } }
    return r;
  }
  function onCard(p) {
    if (!p || !p.id || p.id === me.id) return;
    const prev = cards[p.id];
    const last = Math.min(+p.ts || 0, Date.now());
    if (prev && prev.last > last) return;
    cards[p.id] = { name: String(p.name || '친구').slice(0, 12), animal: ANIMALS[p.animal] ? p.animal : 'deer', last, dnd: !!p.dnd, away: p.status === 'away', p: slimP(p) };
    saveCards();
    if (recCache[p.id]) recCache[p.id]._fed = false;
    if (!peers.has(p.id)) { const r = cardRec(p.id); try { if (api.together) api.together.onPresence(r, p); } catch (e) { /* 무시 */ } }
    renderToday();
  }
  const agoText = (t) => {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return '방금'; if (m < 60) return m + '분 전'; if (m < 1440) return Math.floor(m / 60) + '시간 전';
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const dd = Math.ceil((d0 - t) / 864e5);
    return dd <= 1 ? '어제' : dd + '일 전';
  };
  function presenceText(id) {
    if (id === me.id) return dnd ? '🔕 방해금지 중' : '🟢 지금 온라인';
    const p = peers.get(id);
    if (p) return (p.dnd ? '🔕 방해금지 중' : p.status === 'away' ? '💤 자리 비움' : '🟢 지금 온라인') + (p.np ? ' · 🎵 ' + p.np : p.yt ? ' · 📺 유튜브 보는 중' : '');
    const c = cards[id]; if (!c) return '';
    return '⚪ ' + agoText(c.last) + ' 온라인' + (c.dnd ? ' (방해금지였어요)' : '');
  }
  function offlineRecs() { return Object.keys(cards).filter((id) => !peers.has(id)).sort((a, b) => cards[b].last - cards[a].last).map(cardRec); }
  function renderToday() {
    const box = $('todayBox'); if (!box || !box.offsetParent) return;
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const list = [];
    peers.forEach((p, id) => list.push({ id, name: p.name, animal: p.animal, on: true, t: Date.now() }));
    Object.keys(cards).forEach((id) => { if (!peers.has(id) && cards[id].last >= +t0) list.push({ id, name: cards[id].name, animal: cards[id].animal, on: false, t: cards[id].last }); });
    list.sort((a, b) => (b.on - a.on) || b.t - a.t);
    box.innerHTML = '<span class="lab">오늘 들어온 친구</span>' + (list.length ? list.map((m) => '<button type="button" class="tday' + (m.on ? ' on' : '') + '" data-tp="' + esc(m.id) + '" title="' + esc(presenceText(m.id)) + '"><span class="av">' + avatar(m.animal) + '</span><b>' + esc(m.name) + '</b><small>' + (m.on ? (peers.get(m.id).dnd ? '🔕' : '지금') : agoText(m.t)) + '</small></button>').join('') : '<span class="sub">아직 아무도 안 들어왔어요</span>');
    box.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => { const r = peers.get(b.dataset.tp) || cardRec(b.dataset.tp); if (r && market) market.showProfile(r); }));
  }
  setInterval(renderToday, 60000);

  function onPresence(p) {
    if (!ANIMALS[p.animal]) p.animal = 'deer';
    let rec = peers.get(p.id);
    const isNew = !rec;
    if (isNew) rec = { id: p.id };
    rec.name = String(p.name || '친구').slice(0, 12);
    rec.animal = p.animal;
    rec.status = p.status === 'away' ? 'away' : 'on';
    rec.seen = Date.now();
    if (p.pk) setPk(p.id, p.pk);
    rec.dnd = !!p.dnd;
    rec.np = typeof p.np === 'string' ? p.np.slice(0, 60) : ''; rec.yt = !!p.yt;
    if (!cards[p.id] || Date.now() - cards[p.id].last > 60000 || cards[p.id].dnd !== rec.dnd) { cards[p.id] = { name: rec.name, animal: rec.animal, last: Date.now(), dnd: rec.dnd, away: rec.status === 'away', p: slimP(p) }; saveCards(); }
    peers.set(p.id, rec);
    renderDock();
    if (extras) extras.onPresence(rec, p);
    if (market) market.onPresence(rec, p);
    if (api.together) api.together.onPresence(rec, p);
    if (extras2) extras2.onPresence(rec, p, isNew && joinedAt && Date.now() - joinedAt > 4000);
    if (extras3) extras3.onPresence(rec, p);
    if (grow) grow.onPresence(rec, p);
    if (deco) deco.onPresence(rec, p);
    if (api.desk) api.desk.onPresence(rec, p);
    if (isNew && Date.now() - joinedAt > 4000) {
      // 잠깐 끊겼다 다시 들어온 거면(1분 안) 알리지 않아요
      if (leaveT[p.id]) { clearTimeout(leaveT[p.id]); delete leaveT[p.id]; }
      else sysLog(rec.name + '님이 들어왔어요.', false, p.id);
    }
  }

  const leaveT = {};
  function onLeave(id) {
    const rec = peers.get(id);
    if (!rec) return;
    rec.el && rec.el.remove();
    if (cards[id]) { cards[id].last = Date.now(); saveCards(); }
    peers.delete(id);
    setTimeout(renderToday, 0);
    if (games2) games2.peerLeft(id);
    renderDock();
    clearTimeout(leaveT[id]);
    leaveT[id] = setTimeout(() => { delete leaveT[id]; sysLog(rec.name + '님이 나갔어요.', false, id); }, 60000);
  }

  const TOUCH = ['pet', 'hug', 'poke', 'throw', 'emote', 'follow', 'stack', 'hifive', 'hold', 'nag', 'meteor'];
  const isAway = (r) => !!(r && r.el && (r.el.classList.contains('trip') || r.el.classList.contains('tripping')));
  // 내가 여행 중이거나 상대가 여행 중이면 true (그리고 안내)
  window.EB_AWAY = (id, quiet) => { const r = id === me.id ? me : peers.get(id); const a = isAway(me) ? '여행 중엔 캐릭터랑 놀 수 없어요' : isAway(r) ? (r.name + '님은 여행 중이에요') : ''; if (a && !quiet) game.toast(a, 1600); return !!a; };
  function onEvent(ev) {
    const from = peers.get(ev.from);
    if (TOUCH.includes(ev.t) && (isAway(from) || (ev.to && isAway(ev.to === me.id ? me : peers.get(ev.to))))) return;
    if (grow) grow.onReceive(ev);
    switch (ev.t) {
      case 'photo': {
        if (!validImg(ev.img)) return;
        const name = from ? from.name : String(ev.name || '친구').slice(0, 12);
        const animal = from ? from.animal : (ANIMALS[ev.animal] ? ev.animal : 'deer');
        if (pushHist({ mid: String(ev.mid || N.newId()), from: ev.from, name, animal, text: '(사진)', img: ev.img, ts: ev.ts || Date.now() })) {
          if (dnd) { dndMissed++; break; }
          if (from) bubble(from, '사진을 보냈어요', 2200);
          if (!panelOpen) { unread++; setBadge(); }
          newChat(name, '(사진)');
          if (extras3) extras3.sfx('msg');
        }
        break;
      }
      case 'msg': {
        if (ev.enc) {
          if (ev.to !== me.id) return;
          wOpen(ev, ev.from).then((h) => { if (h) onEvent(Object.assign({}, ev, { enc: undefined, _w: h, text: h.text })); });
          return;
        }
        const text = String(ev.text || '').slice(0, MAXLEN);
        if (!text) return;
        const name = from ? from.name : String(ev.name || '친구').slice(0, 12);
        const animal = from ? from.animal : (ANIMALS[ev.animal] ? ev.animal : 'deer');
        const hm = ev._w || cleanExtra(ev, { mid: ev.mid, from: ev.from, name, animal, text, ts: ev.ts });
        if (!seeIt(hm)) return;
        if (pushHist(hm)) {
          if (from) from.el.classList.remove('typing');
          if (dnd) { if (mentioned(text)) dndCard(from, name, animal, text); else dndMissed++; chatNew++; chatBadge(); break; }
          if (from) bubble(from, bubbleHtml(hm), msgMs(short(text)));
          if (!panelOpen) { unread++; setBadge(); }
          newChat(name, (hm.to ? '🤫 ' : '') + text);
          if (panelOpen && curTab === 'chat' && document.hasFocus()) markRead();
          if (extras3) extras3.sfx('msg');
        }
        break;
      }
      case 'throw': {
        const to = ev.to === me.id ? me : peers.get(ev.to);
        if (!from || !to || !ITEMS[ev.item]) return;
        animateThrow(from, to, ev.item);
        if (to === me) setTimeout(() => bubble(me, '앗!', 1500), 650);
        break;
      }
      case 'typing': {
        if (!from) return;
        from.el.classList.add('typing');
        bubble(from, '<span class="dots" aria-label="입력 중"><i></i><i></i><i></i></span>', 0);
        clearTimeout(from.tt);
        from.tt = setTimeout(() => { from.el.classList.remove('typing'); hideBubble(from); }, 3500);
        break;
      }
      case 'meteor': {
        const to = ev.to === me.id ? me : peers.get(ev.to);
        if (from && to) { if (from.walker) from.walker.cast(); setTimeout(() => playMeteor(from, to), 380); }
        break;
      }
      case 'game':
        if (ev.g) { if (games2) games2.onEvent(ev); }
        else if (!(ev.a === 'start' && me.extra && +me.extra.study > Date.now())) game.onEvent(ev);
        break;
      case 'pet': case 'hug': case 'poke': case 'emote':
        if (extras) extras.onEvent(ev);
        break;
      case 'buy': case 'sold': case 'fishbrag': case 'fishwow':
        if (market) market.onEvent(ev);
        break;
      case 'lobby':
        if (lobby) lobby.onEvent(ev);
        break;
      case 'casino':
        if (api.casino) api.casino.onEvent(ev);
        break;
      case 'bdpet':
        if (api.bigdragon) api.bigdragon.onEvent(ev, from);
        break;
      case 'water': case 'goldcrop':
        if (api.farm) api.farm.onEvent(ev);
        break;
      case 'fishrec':
        if (api.aqua && api.aqua.onRec) api.aqua.onRec(ev, from);
        break;
      case 'champ':
        if (api.champ) api.champ.onEvent(ev);
        break;
      case 'scr':
        if (api.desk) api.desk.onEvent(ev, from);
        break;
      case 'xgift':
        if (api.xmas) api.xmas.onEvent(ev);
        break;
      case 'postcard':
        if (api.trip) api.trip.onEvent(ev);
        break;
      case 'boxwin': {
        const r = peers.get(ev.from);
        if (r && +ev.tier >= 4) sysLog(r.name + '님이 상자에서 ' + ((window.EB_SPRITES.TIERS[+ev.tier] || [''])[0]) + ' "' + String(ev.name || '').slice(0, 30) + '"을(를) 뽑았어요!', true);
        break;
      }
      case 'brag': {
        const r = peers.get(ev.from);
        if (r) { sysLog(r.name + '님이 프로필을 자랑했어요 · 하트 ' + (+(ev.pf && ev.pf.hrt) || 0) + ' · 도감 ' + (+(ev.pf && ev.pf.dex) || 0), true); if (market) market.showProfile(r); }
        break;
      }
      case 'follow': case 'stack': case 'gift': case 'doodle': case 'todo': case 'nag':
        if (extras2) extras2.onEvent(ev);
        break;
      case 'edit': case 'del': {
        const h = hist.find((x) => x.mid === ev.mid);
        if (!h || h.from !== ev.from) return;
        if (ev.t === 'del') { h.del = true; h.text = '(삭제된 메시지)'; delete h.st; delete h.poll; delete h.rt; }
        else if (typeof ev.text === 'string' && ev.text.trim()) { h.text = ev.text.slice(0, MAXLEN); h.edited = true; }
        saveHistNow(); renderLog(true);
        break;
      }
      case 'vote': { setVote(ev.mid, ev.from, ev.i); renderLog(true); break; }
      case 'pin': { if (ev.pin) setPin(ev.pin, true); break; }
      case 'react': {
        if (typeof ev.mid !== 'string' || !EMOJIS.includes(ev.e)) return;
        setReact(ev.mid, ev.e, ev.from, !!ev.on); renderLog(true);
        break;
      }
      case 'read': {
        if (typeof ev.ts === 'number') { setRead(ev.from, ev.ts); renderLog(true); }
        break;
      }
      case 'hreq': {
        const msgs = hist.filter((h) => (!h.sys || h.mid) && (!h.to || ((h.to === ev.from || h.from === ev.from) && h.enc))).slice(-30).map((h) => (h.to ? wOut(h) : h));
        if (msgs.length) setTimeout(() => room && room.emit({ t: 'hres', to: ev.from, items: msgs }), 200 + Math.random() * 800);
        break;
      }
      case 'hres': {
        if (ev.to !== me.id || !Array.isArray(ev.items)) return;
        ev.items.slice(-30).forEach((m) => {
          if (m && m.mid && typeof m.ts === 'number' && m.to && m.enc) { if (m.to === me.id || m.from === me.id) wOpen(m, m.from).then((h) => { if (h) pushHist(h); }); return; }
          if (m && m.mid && typeof m.ts === 'number' && typeof m.text === 'string') {
            const h = { mid: String(m.mid), from: m.from, name: String(m.name || '').slice(0, 12), animal: ANIMALS[m.animal] ? m.animal : 'deer', text: m.text.slice(0, MAXLEN), ts: m.ts, sys: !!m.sys };
            cleanExtra(m, h);
            if (!seeIt(h)) return;
            if (m.doodle && extras2 && extras2.validDoodle(m.doodle)) h.doodle = m.doodle;
            pushHist(h);
          }
        });
        break;
      }
    }
  }

  async function joinGroup() {
    if (room) { const r = room; room = null; await r.leave(); }
    clearPeers();
    hist = load(histKey(), []);
    cards = load('eb_cards_' + group.code, {}) || {}; votes = load('eb_votes_' + group.code, {}); pin = load('eb_pin_' + group.code, null); logLimit = 80; reacts = load('eb_react_' + group.code, {}); reads = load('eb_reads_' + group.code, {}); seenTs = load('eb_seen_' + group.code, 0); myRead = seenTs; divTs = seenTs;
    renderLog();
    renderDock();
    // 시험판에서 백업을 불러왔다면: 진짜 계정 데이터를 덮어쓰지 않게 서버에 아예 연결하지 않아요 (오프라인 모드)
    if (window.EB_TESTBUILD && localStorage.getItem('eb_from_backup')) { setConn('bad', '시험판 오프라인 모드'); sysLog('🧪 시험판 오프라인 모드: 백업을 불러와서 서버와 친구에게 아무것도 보내지 않아요.', true); return; }
    setConn('retry');
    joinedAt = Date.now();
    let firstOk = true;
    room = new N.Room({
      mqtt: window.mqtt,
      code: group.code,
      broker: load('eb_broker', null) || undefined, // 고급: 다른 MQTT 서버를 쓰려면 localStorage eb_broker

      me: { id: me.id, name: me.name, animal: me.animal, status: me.status, extra: me.extra },
      on: {
        status: (kind, detail) => {
          setConn(kind, detail);
          if (kind === 'ok' && firstOk) {
            firstOk = false;
            room.emit({ t: 'hreq' });
            saveMine();
            setTimeout(() => {
              if (peers.size >= MAX_MEMBERS) {
                leaveGroup('이 그룹은 가득 찼어요 (최대 ' + MAX_MEMBERS + '명).');
              }
            }, 3000);
          }
        },
        presence: onPresence,
        leave: onLeave,
        event: onEvent,
        mail: (m) => { if (market && market.onMail && market.onMail(m)) return; if (api.aqua && api.aqua.onMail(m)) return; if (extras3) extras3.onMail(m); },
        card: onCard,
        hist: onSaved
      }
    });
    try { await room.connect(); }
    catch (e) { setConn('bad', e && e.message); }
  }

  async function leaveGroup(reason) {
    if (room) { const r = room; room = null; await r.leave(); }
    clearPeers();
    group = null;
    store('eb_group', null);
    connected = false;
    renderDock();
    showView('setup');
    $('sErr').textContent = reason || '';
    if (reason) togglePanel(true);
  }

  function announceMe() {
    if (room) { room.me.name = me.name; room.me.animal = me.animal; room.me.status = me.status; room.me.extra = me.extra; room.announce(); }
  }

  function updateMyStatus() {
    const s = myStatus();
    if (s === me.status) return;
    me.status = s;
    renderPal(me);
    announceMe();
  }

  // ---------- 패널 ----------
  const panel = $('panel');
  const views = { setup: $('vSetup'), chat: $('vChat'), settings: $('vSettings') };
  let view = 'setup';

  function showView(v) {
    view = v;
    Object.entries(views).forEach(([k, el]) => { const was = el.hidden; el.hidden = k !== v; if (was && !el.hidden) { el.classList.remove('vswap'); void el.offsetWidth; el.classList.add('vswap'); } });
    if (v === 'setup') { $('sName').value = profile.name || ''; renderPick($('sPick'), pickSetup, $('sPickName')); }
    if (v === 'settings') {
      if (extras) extras.bindSettings();
      if (extras2) extras2.bindSettings();
      if (extras3) extras3.bindSettings();
      $('eName').value = me.name;
      $('eAway').checked = manualAway;
      $('eCode').textContent = group ? N.fmtCode(group.code) : '';
      pickEdit.value = me.animal;
      renderPick($('ePick'), pickEdit, $('ePickName'));
      document.querySelectorAll('input[name=size]').forEach((r) => { r.checked = +r.value === PX; });
      document.querySelectorAll('input[name=move]').forEach((r) => { r.checked = r.value === moveMode; });
    }
    if (v === 'chat') { renderLog(); setTimeout(() => $('msg').focus(), 30); }
  }

  // 창 옮기기: 맨 위 머리줄을 끌면 화면 어디든 옮겨져요 (두 번 클릭하면 원래 자리로)
  (function panelDrag() {
    const head = panel.querySelector('.ph'); if (!head) return;
    const apply = () => {
      const p = load('eb_panelpos', null);
      if (!p) { panel.style.left = panel.style.top = ''; panel.style.right = panel.style.bottom = ''; return; }
      const w = panel.offsetWidth || 400, h = panel.offsetHeight || 500;
      const x = Math.max(0, Math.min(window.innerWidth - w, p.x)), y = Math.max(0, Math.min(window.innerHeight - 60, p.y));
      panel.style.left = x + 'px'; panel.style.top = y + 'px'; panel.style.right = 'auto'; panel.style.bottom = 'auto';
    };
    let d = null;
    head.style.cursor = 'grab';
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, input, label, a')) return;
      const r = panel.getBoundingClientRect();
      d = { dx: e.clientX - r.left, dy: e.clientY - r.top }; head.setPointerCapture(e.pointerId); draggingAny = true; eb.setIgnore(false); head.style.cursor = 'grabbing';
    });
    head.addEventListener('pointermove', (e) => { if (!d) return; store('eb_panelpos', { x: e.clientX - d.dx, y: e.clientY - d.dy }); apply(); });
    const end = () => { if (!d) return; d = null; draggingAny = false; head.style.cursor = 'grab'; };
    head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);
    head.addEventListener('dblclick', (e) => { if (e.target.closest('button, input, label')) return; localStorage.removeItem('eb_panelpos'); apply(); });
    window.addEventListener('resize', apply);
    window.EB_PANELPOS = apply;
  })();
  function togglePanel(force) {
    const was = panelOpen;
    panelOpen = typeof force === 'boolean' ? force : !panelOpen;
    clearTimeout(panel._closeT);
    if (panelOpen) { panel.classList.remove('closing'); panel.hidden = false; if (!was) { panel.classList.remove('opening'); void panel.offsetWidth; panel.classList.add('opening'); } }
    else if (was && !panel.hidden) { panel.classList.add('closing'); panel._closeT = setTimeout(() => { panel.hidden = true; panel.classList.remove('closing'); }, reduceMotion ? 0 : 170); }
    else panel.hidden = true;
    if (panelOpen) {
      if (window.EB_PANELPOS) requestAnimationFrame(window.EB_PANELPOS);
      if (logDirty) renderLog();
      showView(group ? 'chat' : 'setup');
      if (group && !was) { try { showTab(load('eb_lasttab', 'home') || 'home'); } catch (e) { /* 시작 직후엔 아직 탭이 준비 안 됐어요 */ } }
      unread = 0; setBadge();
      if (!eb.unfocus) eb.focus();   // 새 설치 파일은 클릭만으로 동작해서, 창을 열어도 쓰던 앱을 멈추지 않아요
    } else {
      chatFresh = true;
      eb.setIgnore(true);
      overUI = false;
      giveBackFocus(true);
    }
  }

  const pickSetup = { value: profile.animal || 'deer' };
  const pickEdit = { value: me.animal };
  function renderPick(box, state, nameEl) {
    if (!ANIMALS[state.value] || isLocked(state.value)) state.value = 'deer';
    box.innerHTML = Object.entries(ANIMALS).map(([k, a]) => {
      const lk = isLocked(k);
      const lab = lk ? '🔒 ' + a.label + ' · ' + (ACH.hint(k) || '이벤트에서 얻을 수 있어요') : a.label;
      return '<button type="button" role="radio" class="' + (lk ? 'locked' : '') + '" aria-disabled="' + lk + '" aria-checked="' + (state.value === k) + '" tabindex="' + (state.value === k ? 0 : -1) + '" data-k="' + k + '" aria-label="' + lab + '" title="' + lab + '">' + (lk ? window.EB_SPRITES.frames(k, 2).shadow : window.EB_SPRITES.frames(k, 2).idle) + '</button>';
    }).join('');
    if (nameEl) nameEl.textContent = state.hint || ANIMALS[state.value].label;
    state.hint = '';
    const btns = Array.from(box.querySelectorAll('button'));
    btns.forEach((b, i) => {
      b.addEventListener('click', () => {
        if (isLocked(b.dataset.k)) { state.hint = '??? · ' + ACH.hint(b.dataset.k); renderPick(box, state, nameEl); return; }
        state.value = b.dataset.k; renderPick(box, state, nameEl); box.querySelector('[aria-checked=true]').focus();
      });
      b.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6 }[e.key];
        if (!step) return;
        e.preventDefault();
        const n = btns[Math.max(0, Math.min(btns.length - 1, i + step))];
        if (isLocked(n.dataset.k)) { n.focus(); return; }
        state.value = n.dataset.k; renderPick(box, state, nameEl); box.querySelector('[aria-checked=true]').focus();
      });
    });
  }

  function saveProfile(name, animal) {
    profile.name = name; profile.animal = animal;
    store('eb_profile', profile);
    me.name = name; me.animal = animal;
    renderPal(me);
    renderItems();
  }

  function readName(input) {
    const n = input.value.trim().slice(0, 12);
    if (!n) { $('sErr').textContent = '이름을 먼저 적어주세요.'; input.focus(); return null; }
    return n;
  }

  $('sCreate').addEventListener('click', () => {
    const n = readName($('sName')); if (!n) return;
    saveProfile(n, pickSetup.value);
    group = { code: N.newCode() };
    store('eb_group', group);
    $('sErr').textContent = '';
    joinGroup();
    showView('chat'); showTab('home');
    sysLog('새 그룹을 만들었어요. 초대 코드 ' + N.fmtCode(group.code) + '를 친구에게 보내주세요. (홈의 "시작 가이드"에서 복사)', true);
  });

  $('sJoin').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = readName($('sName')); if (!n) return;
    const code = N.normCode($('sCode').value);
    if (code.length !== 8) { $('sErr').textContent = '초대 코드는 8자리예요. 예: ABCD-2345'; return; }
    saveProfile(n, pickSetup.value);
    group = { code };
    store('eb_group', group);
    $('sErr').textContent = '';
    joinGroup();
    showView('chat'); showTab('home');
  });

  // 채팅
  $('photoIn').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) sendPhoto(f); });
  $('msg').addEventListener('paste', (e) => { const it = Array.from((e.clipboardData || {}).items || []).find((x) => /^image\//.test(x.type)); if (it) { e.preventDefault(); sendPhoto(it.getAsFile()); } });
  // 1.21.1: 사진을 누르면 화면 가운데에 크게 (Esc · 바깥 클릭 · 다시 클릭으로 닫기)
  logEl.addEventListener('click', (e) => {
    const im = e.target.closest('img.pimg'); if (!im) return;
    document.querySelectorAll('.lbox').forEach((x) => x.remove());
    const li = im.closest('li[data-mid]'), m = li && hist.find((h) => h.mid === li.dataset.mid);
    const ov = document.createElement('div'); ov.className = 'lbox'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '사진 크게 보기');
    ov.innerHTML = '<figure><img alt="사진" src="' + im.getAttribute('src') + '"><figcaption>' + (m ? esc(m.name || '') + ' · ' + new Date(m.ts).toLocaleString([], { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '') + '<a class="btn sm" download="edgebuds-사진.png" href="' + im.getAttribute('src') + '">저장</a><button type="button" class="btn sm" data-x>닫기 (Esc)</button></figcaption></figure>';
    document.body.appendChild(ov); draggingAny = true; eb.setIgnore(false);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); draggingAny = false; };
    const key = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', (ev) => { if (ev.target.closest('a')) return; close(); });
  });
  $('send').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('msg');
    if (sendChat(inp.value)) inp.value = '';
  });
  function sendChat(raw, extra) {
    extra = extra || {};
    let text = String(raw || '').trim().slice(0, MAXLEN);
    if (!text && !extra.st && !extra.poll) return false;
    if (editing && text && !extra.st && !extra.poll) return doEdit(editing, text);
    if (!text) text = extra.st ? '(' + window.EB_STK.label(extra.st) + ' 스티커)' : '📊 ' + extra.poll.q;
    if (!connected || !room) { sysLog('연결이 안 돼서 보내지 못했어요. 잠시 후 다시 해보세요.'); return false; }
    const mid = N.newId();
    const rt = replyTo ? { mid: replyTo.mid, name: replyTo.name, text: String(replyTo.text).slice(0, 60) } : null;
    const h0 = { mid, from: me.id, name: me.name, animal: me.animal, text, ts: Date.now() }; if (rt) h0.rt = rt;
    if (extra.st) h0.st = extra.st; if (extra.poll) h0.poll = extra.poll;
    if (whisperTo) {
      const tpk = pks[whisperTo.id];
      if (!E2E || !E2E.pub || !tpk) { game.toast(whisperTo.name + '님이 앱을 업데이트해야 비밀 귓속말을 받을 수 있어요', 2600); return false; }
      h0.to = whisperTo.id; h0.spk = E2E.pub;
      pushHist(h0); setReply(null);
      const body = { text }; ['rt', 'st', 'poll'].forEach((k) => { if (h0[k]) body[k] = h0[k]; });
      E2E.seal(tpk, body).then((encS) => {
        h0.enc = encS; saveHistNow();
        room.emit({ t: 'msg', mid, to: h0.to, enc: encS, spk: E2E.pub, name: me.name, animal: me.animal, text: '🔒 귓속말' });
        saveMine();
      }).catch(() => game.toast('귓속말을 잠그지 못했어요. 다시 해 보세요', 2000));
      if (extras) extras.breakFocus('채팅을 보내서');
      return true;
    }
    pushHist(h0);
    setReply(null);
    if (!dnd && !h0.to) bubble(me, bubbleHtml(h0), msgMs(short(text)));
    const ev0 = { t: 'msg', mid, text, name: me.name, animal: me.animal }; ['rt', 'st', 'poll', 'to'].forEach((k) => { if (h0[k]) ev0[k] = h0[k]; });
    room.emit(ev0);
    saveMine();
    if (extras) extras.breakFocus('채팅을 보내서');
    ACH.bump('msg');
    return true;
  }
  $('msg').addEventListener('input', () => {
    if (!connected || !room) return;
    const now = Date.now();
    if (now - lastTypingSent > 2500) { lastTypingSent = now; room.emit({ t: 'typing' }); }
  });

  const itemsBox = $('items');
  let throwAll = false;
  function renderItems() {
    const list = myItems();
    if (!list.includes(curItem)) curItem = curItem === 'rock' ? 'snow' : curItem === 'snow' ? 'rock' : 'heart';
    const all0 = allThrows().filter((k) => ITEMS[k]);
    // 1.20: 평소엔 자주 쓰는 5개만, 더보기를 누르면 전부
    const recent = (load('eb_throwrecent', []) || []).filter((k) => list.includes(k));
    const fav = [...new Set([curItem].concat(recent, list))].slice(0, 5);
    const all = throwAll ? all0 : fav;
    itemsBox.innerHTML = all.map((k) => {
      const lock = !list.includes(k), pr = TH && TH.PRICE[k];
      return '<button type="button" role="radio" data-k="' + k + '" aria-checked="' + (curItem === k) + '"' + (lock ? ' class="locked" title="' + pr + '하트로 열기"' : '') + '>' + sprite(ITEMS[k].rows, ITEM_PAL, 2.5) + ITEMS[k].label + (lock ? ' <small>🔒' + pr + '</small>' : '') + '</button>';
    }).join('');
    itemsBox.innerHTML += '<button type="button" class="tmore" data-more>' + (throwAll ? '접기' : '더보기 ' + (all0.length - fav.length)) + '</button>';
    itemsBox.classList.toggle('all', throwAll);
    itemsBox.querySelector('[data-more]').addEventListener('click', (e) => { e.stopPropagation(); throwAll = !throwAll; renderItems(); });
    itemsBox.querySelectorAll('button[data-k]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (!list.includes(k)) {
        const pr = TH.PRICE[k];
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.querySelector('small').textContent = pr + '하트로 열까요? 한 번 더'; setTimeout(() => { if (b.isConnected) renderItems(); }, 3000); return; }
        if (!(extras && extras.spendHearts(pr))) { game.toast('하트가 모자라요 (' + pr + '하트 필요)', 2000); renderItems(); return; }
        store('eb_throws', ownedThrows().concat([k]));
        game.toast(ITEMS[k].label + '을(를) 던질 수 있게 됐어요!', 2000);
      }
      curItem = k; store('eb_throwrecent', [k].concat((load('eb_throwrecent', []) || []).filter((x) => x !== k)).slice(0, 8)); throwAll = false; renderItems(); peers.forEach(renderPal);
      const sel = itemsBox.querySelector('[aria-checked=true]'); if (sel) sel.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }));
  }

  function setQuiet(v) {
    quiet = !!v;
    $('quiet').checked = quiet;
    document.body.classList.toggle('quiet', quiet);
    if (quiet) peers.forEach(hideBubble);
  }
  if ($('dndBtn')) $('dndBtn').addEventListener('click', () => setDnd(!dnd));
  // 배경 움직임 줄이기: CSS 애니메이션과 SVG 애니메이션을 멈춰요
  let calm = !!load('eb_calm', false);
  // 배경 SVG 애니메이션은 초당 60번 대신 20번만 움직여요 (CPU를 크게 아껴요). 안 보이는 배경은 멈춰 둬요
  const SCENE_FPS = 15, sceneT0 = performance.now();
  let sceneTick = null;
  const stepScenes = () => {
    const t = (performance.now() - sceneT0) / 1000;
    document.querySelectorAll('svg.scene').forEach((sv) => { try { if (!sv.animationsPaused()) sv.pauseAnimations(); if (!sv.getClientRects().length) return; sv.setCurrentTime(t); } catch (e) { /* 무시 */ } });
  };
  window.EB_CALM = () => {
    document.body.classList.toggle('calm', calm);
    document.querySelectorAll('svg.scene').forEach((sv) => { try { sv.pauseAnimations(); } catch (e) { /* 무시 */ } });
    clearInterval(sceneTick); sceneTick = null;
    if (!calm) { stepScenes(); sceneTick = setInterval(stepScenes, 1000 / SCENE_FPS); }
  };
  if ($('eChatNote')) { $('eChatNote').checked = load('eb_chatnote', true) !== false; $('eChatNote').addEventListener('change', (e) => store('eb_chatnote', !!e.target.checked)); }
  if ($('eCalm')) { $('eCalm').checked = calm; $('eCalm').addEventListener('change', (e) => { calm = !!e.target.checked; store('eb_calm', calm); window.EB_CALM(); game.toast(calm ? '배경 움직임을 멈췄어요' : '배경이 다시 움직여요', 1600); }); }
  setTimeout(() => window.EB_CALM(), 500);
  // 오른쪽 위 상태판: 여행 중인 친구들과 같이 공부 타이머를 작고 투명하게 모아 보여줘요 (화면 아래를 가리지 않게)
  const stack = document.createElement('div'); stack.className = 'statusstack'; stack.setAttribute('aria-live', 'polite');
  stack.innerHTML = '<div class="tripbar" hidden></div>'; document.body.appendChild(stack);
  function tripBar() {
    const dc = document.querySelector('body > .deskchip'); if (dc) stack.insertBefore(dc, stack.firstChild);
    const bar = stack.querySelector('.tripbar');
    const list = [me].concat(Array.from(peers.values())).filter((r) => r.el && (r.el.classList.contains('trip') || r.tripping));
    bar.hidden = !list.length;
    bar.innerHTML = list.length ? '<b>여행 중</b>' + list.map((r) => { const sg = r.el.querySelector('.sign'), t = sg ? sg.textContent.replace('여행 중 · ', '') : ''; return '<span class="tr"><span class="av">' + avatar(r.animal) + '</span>' + esc(r.me ? '나' : r.name) + '<em>' + esc(t) + '</em></span>'; }).join('') : '';
  }
  setInterval(tripBar, 5000); setTimeout(tripBar, 1500);
  window.EB_TRIPBAR = tripBar;
  $('quiet').addEventListener('change', (e) => { setQuiet(e.target.checked); eb.setQuiet(quiet); });
  // 1.20: 조용 모드 + 방해금지를 버튼 하나로 (켜짐 · 조용 · 방해금지)
  const MODES = [['on', '🔔', '켜짐', '말풍선 · 소리 · 알림 모두'], ['quiet', '🔉', '조용', '말풍선과 소리만 줄여요'], ['dnd', '🌙', '방해금지', '친구를 숨기고 나를 @부른 것만 받아요']];
  const curMode = () => (dnd ? 'dnd' : quiet ? 'quiet' : 'on');
  function paintMode() { const m = MODES.find((x) => x[0] === curMode()); const b = $('modeBtn'); if (b) { b.querySelector('.mi').textContent = m[1]; b.title = '알림 모드: ' + m[2]; b.dataset.m = m[0]; } }
  function setMode(k) {
    if (k === 'dnd') { if (quiet) { $('quiet').checked = false; setQuiet(false); eb.setQuiet(false); } if (!dnd) setDnd(true); }
    else { if (dnd) setDnd(false); const q = k === 'quiet'; if (quiet !== q) { $('quiet').checked = q; setQuiet(q); eb.setQuiet(q); } }
    paintMode();
  }
  $('modeBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    let m = document.querySelector('.modemenu'); if (m) { m.remove(); return; }
    m = document.createElement('div'); m.className = 'modemenu'; m.setAttribute('role', 'menu');
    m.innerHTML = MODES.map((x) => '<button type="button" role="menuitemradio" aria-checked="' + (x[0] === curMode()) + '" data-mode="' + x[0] + '"><span class="mi">' + x[1] + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>').join('');
    $('panel').appendChild(m);
    const r = $('modeBtn').getBoundingClientRect(), pr = $('panel').getBoundingClientRect();
    m.style.top = (r.bottom - pr.top + 6) + 'px'; m.style.right = Math.max(8, pr.right - r.right - 40) + 'px';
    m.addEventListener('click', (ev) => { const b = ev.target.closest('[data-mode]'); if (b) { setMode(b.dataset.mode); m.remove(); } });
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', off); } }), 0);
  });
  setTimeout(paintMode, 400);

  // 설정
  $('toSettings').addEventListener('click', () => showView('settings'));
  $('eBack').addEventListener('click', () => showView('chat'));
  $('eSave').addEventListener('click', () => {
    const n = $('eName').value.trim().slice(0, 12);
    if (!n) { $('eName').focus(); return; }
    saveProfile(n, pickEdit.value);
    const sz = document.querySelector('input[name=size]:checked');
    if (sz) { PX = +sz.value; store('eb_size', PX); }
    const mv = document.querySelector('input[name=move]:checked');
    if (mv) { moveMode = mv.value; store('eb_move', moveMode); }
    peers.forEach(renderPal);
    manualAway = $('eAway').checked;
    store('eb_away', manualAway);
    if (extras2) extras2.saveSettings();
    if (extras3) extras3.saveSettings();
    if (extras) extras.saveSettings();
    me.status = myStatus();
    renderPal(me);
    announceMe();
    showView('chat');
  });
  $('eCopy').addEventListener('click', async () => {
    if (!group) return;
    try { await navigator.clipboard.writeText(N.fmtCode(group.code)); $('eCopy').textContent = '복사됨'; }
    catch (e) { $('eCopy').textContent = '직접 복사해주세요'; }
    setTimeout(() => { $('eCopy').textContent = '복사'; }, 1500);
  });
  $('eLeave').addEventListener('click', () => leaveGroup());
  $('pclose').addEventListener('click', () => togglePanel(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panelOpen) togglePanel(false); });

  // ---------- 클릭 통과 ----------
  let overUI = false;
  document.addEventListener('mousemove', (e) => {
    if (draggingAny) return;
    const ui = !!(e.target && e.target.closest && e.target.closest('.pal, .panel, .g-board, .g-star, .upd, .emomenu, .furni, .bush, .g-pad, .visitbar, .reveal, .profile, .bragcard, .lobby, .dndcard, .reveal2, .catchcard, .solo, .breakcard, .xgift, .notes, .mathpick, .lboard, .casino, .scrview, .scrchip, .scrhost, .scrpick, .fdex')) || !!(window.EB_DRAGON_HIT && window.EB_DRAGON_HIT(e));
    if (ui !== overUI) { overUI = ui; eb.setIgnore(!ui); if (!ui) giveBackFocus(); else clearTimeout(gbT); }
  });
  document.addEventListener('mouseleave', () => { if (overUI && !draggingAny) { overUI = false; eb.setIgnore(true); giveBackFocus(); } });
  // ---------- 쓰던 앱 멈추지 않게: 글을 쓸 때만 키보드를 가져오고, 다 쓰면 돌려줘요 ----------
  const isTyping = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) && a.type !== 'checkbox' && a.type !== 'range'; };
  let gbT = 0;
  function giveBackFocus(now) {
    if (!eb.unfocus) return;
    clearTimeout(gbT);
    gbT = setTimeout(() => { if (overUI || draggingAny) return; if (!now && isTyping() && panelOpen) return; if (document.activeElement && document.activeElement.blur && isTyping()) document.activeElement.blur(); eb.unfocus(); }, now ? 0 : 700);
  }
  // 글자 입력칸을 누르면 그때 키보드를 가져와요
  document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('input:not([type=checkbox]):not([type=range]), textarea, [contenteditable="true"]')) eb.focus(); }, true);
  // 메시지를 보내고 마우스가 창 밖에 있으면 바로 돌려줘요
  document.addEventListener('focusout', () => { setTimeout(() => { if (!overUI && !isTyping()) giveBackFocus(); }, 50); });

  // ---------- 메인 프로세스 이벤트 ----------
  eb.on('idle', (sec) => { const a = sec >= 300; if (a !== autoAway) { autoAway = a; updateMyStatus(); } });
  eb.on('quiet', (v) => setQuiet(v));
  eb.on('toggle-panel', (force) => { if (force === 'aqua') { openAqua(); return; } togglePanel(force === true ? true : undefined); });
  // 1.21: 전역 단축키 · 알림에서 답장
  eb.on('hotkey', () => {
    if (panelOpen && curTab === 'chat') { togglePanel(false); if (eb.unfocus) eb.unfocus(); return; }
    togglePanel(true); showTab('chat'); setTimeout(() => { const m = $('msg'); if (m) m.focus(); }, 80);
  });
  eb.on('notify-click', (tab) => { try { api.openTab(tab === 'chat' ? 'chat' : 'home'); } catch (e) { /* 무시 */ } });
  eb.on('notify-reply', (t) => { if (typeof t === 'string' && t.trim()) sendChat(t.trim().slice(0, MAXLEN)); });

  // 오래 소식 없는 친구 정리
  setInterval(() => {
    const now = Date.now();
    peers.forEach((p, id) => { if (now - p.seen > N.STALE_MS) onLeave(id); });
  }, 10000);

  window.addEventListener('beforeunload', () => { if (room) room.leave(); });

  // ---------- 미니게임 ----------
  const cheer = (id, act, t) => { const r = id === me.id ? me : peers.get(id); if (r && r.walker) { r.walker.start(act, t); if (act === 'cheer') r.walker.hop(380); } };
  const game = new window.EB_GAME.StarGame({
    host: $('game'),
    me: () => ({ id: me.id, name: me.name, animal: me.animal }),
    players: () => Array.from(peers.values()).filter((p) => !(p.extra && +p.extra.study > Date.now())).map((p) => ({ id: p.id, name: p.name, animal: p.animal })),
    send: (ev) => { if (room) room.emit(ev); },
    avatar,
    onPoint: (id) => cheer(id, 'cheer', 1.2),
    onEnd: (ids) => {
      ids.forEach((id) => cheer(id, 'dance', 3));
      if (ids.includes(me.id) && extras) extras.addHearts(5, '별 잡기 우승');
      if (ids.includes(me.id)) { ACH.bump('wins'); if (extras3) extras3.sfx('win'); }
      if (ids.includes(me.id) && !unlocked.includes('sunmu')) {
        unlocked.push('sunmu'); store('eb_unlocked', unlocked);
        setTimeout(() => {
          game.toast('숨은 캐릭터 순무를 얻었어요!', 3500);
          sysLog('숨은 캐릭터 순무를 얻었어요. 설정 > 캐릭터에서 고를 수 있어요. 돌을 던지고, 꾹 누르면 메테오!', true);
        }, 1500);
      }
    }
  });
  const gameMenu = $('gameMenu');
  gameMenu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-g]'); if (!b) return;
    if (!connected || !room) { game.toast('연결된 뒤에 게임을 열 수 있어요'); return; }
    if (game.active || (games2 && games2.active)) { game.toast('이미 게임이 진행 중이에요'); return; }
    if (me.extra && +me.extra.study > Date.now()) { game.toast('공부 중엔 게임을 열 수 없어요. 공부를 마치고 놀아요!', 2400); return; }
    // 1.20: 묶은 카드는 규칙을 먼저 골라요
    if (b.dataset.g === 'wordset' || b.dataset.g === 'numset') { pickMode(b.dataset.g, b); return; }
    const n = 1 + peers.size, need = +b.dataset.min || 1;
    if (n < need) { game.toast('이 게임은 ' + need + '명부터 할 수 있어요. 지금 ' + n + '명 접속 중', 2200); return; }
    togglePanel(false);
    if (b.dataset.g === 'math') { pickMathLevel(() => lobby.open('math')); return; }
    lobby.open(b.dataset.g);
  });
  function pickMode(set, anchor) {
    document.querySelectorAll('.modepick').forEach((e) => e.remove());
    const M = set === 'wordset' ? [['word', '🚂', '끝말잇기', '끝 글자로 시작하는 말', 2], ['kung', '🥁', '쿵쿵따', '세 글자만, 리듬 타며', 2], ['rev', '🔁', '앞말잇기', '앞 글자로 끝나는 말', 2]] : [['updown', '⬆️', '업다운', '1~100 숫자, 업? 다운?', 1], ['base', '⚾', '숫자 야구', '세 자리 숫자 스트라이크·볼', 1]];
    const ov = document.createElement('div'); ov.className = 'modepick';
    ov.innerHTML = '<b>' + (set === 'wordset' ? '🚂 말잇기 규칙 고르기' : '🔢 숫자 맞히기 방식 고르기') + '</b>' + M.map((m) => '<button type="button" data-m="' + m[0] + '" data-min="' + m[4] + '"><span class="gi">' + m[1] + '</span><span><b>' + m[2] + '</b><small>' + m[3] + '</small></span></button>').join('');
    anchor.after(ov);
    ov.addEventListener('click', (e) => { const x = e.target.closest('[data-m]'); if (!x) return; ov.remove(); const hb = gameMenu.querySelector('.ghidden [data-g="' + x.dataset.m + '"]'); if (hb) { hb.dataset.min = x.dataset.min; hb.click(); } });
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!ov.contains(ev.target) && ev.target !== anchor) { ov.remove(); document.removeEventListener('click', off); } }), 0);
  }
  // 지금 인원으로 할 수 있는 게임만 또렷하게
  function paintGames() { const n = 1 + peers.size; gameMenu.querySelectorAll('.gcard[data-min]').forEach((b) => { const ok = n >= +b.dataset.min; b.classList.toggle('need', !ok); const em = b.querySelector('.gmin'); if (em) em.textContent = ok ? (+b.dataset.min > 1 ? b.dataset.min + '명부터 · 지금 가능' : '혼자도 OK') : b.dataset.min + '명부터 · ' + (+b.dataset.min - n) + '명 더 필요'; }); }
  setInterval(paintGames, 3000); setTimeout(paintGames, 1500);
  // 암산 대결 단계 고르기 (1~6)
  function pickMathLevel(go) {
    document.querySelectorAll('.mathpick').forEach((e) => e.remove());
    const L = ['덧셈·뺄셈', '+ 사칙연산', '+ 1차·2차함수', '+ 제곱·제곱근', '+ 미분·적분', '+ 극한·수열'];
    const cur = +load('eb_mathlv', 1) || 1;
    const ov = document.createElement('div'); ov.className = 'mathpick';
    ov.innerHTML = '<div class="mpcard"><b>암산 대결 단계</b><p class="sub">단계가 오를수록 앞 단계 문제도 섞여 나와요</p><div class="mpgrid">' +
      L.map((t, i) => '<button type="button" class="btn' + (cur === i + 1 ? ' primary' : '') + '" data-lv="' + (i + 1) + '"><b>' + (i + 1) + '단계</b><span>' + t + '</span></button>').join('') +
      '</div><button type="button" class="btn ghost sm" data-x>취소</button></div>';
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector('[data-x]').addEventListener('click', close);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelectorAll('[data-lv]').forEach((x) => x.addEventListener('click', () => { const lv = +x.dataset.lv; store('eb_mathlv', lv); window.EB_MATHLV = lv; close(); go(); }));
  }
  const studyMenu = $('studyMenu');
  function renderFocus() {
    if (!extras) return;
    const on = extras.studying;
    studyMenu.hidden = on; $('studyBtn').hidden = !on;
    const st = extras.streakInfo();
    $('studyStreak').textContent = on ? '공부 중이에요. 친구들 화면에도 보여요' : st.combo ? '오늘 ' + st.combo + '번 했어요 · 이어서 하면 보너스' : (st.days ? st.days + '일 연속 중' : '끝까지 하면 하트를 받아요');
    // 1.24: 집중 챌린지(하루 2번) 오늘 받은 만큼 표시 — 다 받으면 '오늘치 완료'
    const cc = extras.chalCount ? extras.chalCount() : 0;
    [['120', 0], ['180', 1]].forEach(([m, k]) => { const tg = studyMenu.querySelector('[data-m="' + m + '"] .tagc'); if (!tg) return; const done = cc > k; tg.textContent = done ? '✅ 오늘 완료' : '♥500'; tg.classList.toggle('done', done); });
    let cd = $('chalDone'); if (!cd) { cd = document.createElement('p'); cd.id = 'chalDone'; cd.className = 'chaldone'; studyMenu.after(cd); }
    cd.hidden = on; cd.textContent = cc >= 2 ? '✅ 오늘치 집중 챌린지 보상(500하트 × 2)을 다 받았어요! 내일 다시 열려요' : cc === 1 ? '집중 챌린지 오늘 1/2 · 다음은 3시간 공부면 500하트' : '집중 챌린지 오늘 0/2 · 2시간 공부부터 500하트';
    cd.classList.toggle('all', cc >= 2);
  }
  $('studyBtn').addEventListener('click', () => { if (extras && extras.studying) extras.toggleStudy(); renderFocus(); });
  studyMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    extras.toggleStudy(+b.dataset.m);
    renderFocus();
  });

  function unlockChar(k, label) {
    if (unlocked.includes(k)) return;
    unlocked.push(k); store('eb_unlocked', unlocked);
    setTimeout(() => {
      game.toast('새 캐릭터 ' + label + ' 얻었어요!', 3500);
      if (extras3) extras3.sfx('unlock');
      sysLog('새 캐릭터 ' + label + '을(를) 얻었어요. 설정 > 캐릭터에서 고를 수 있어요.', true);
      renderPick($('ePick'), pickEdit, $('ePickName'));
    }, 1800);
  }

  $('rescueBtn').addEventListener('click', () => { window.__ebRescueAll(); game.toast('캐릭터를 모두 화면 가운데로 불러왔어요', 1800); });
  ACH.onUnlock = (k) => unlockChar(k, ANIMALS[k] ? ANIMALS[k].label : k);
  setTimeout(() => ACH.check(), 3000);

  $('logo').innerHTML = window.EB_SPRITES.frames('deer', 1.5).idle;

  // ---------- 업데이트 ----------
  const chip = $('updChip');
  const verText = $('verText');
  const showVer = () => { if (eb.version) eb.version().then((v) => { verText.textContent = '지금 버전 ' + (v || '?'); }).catch(() => {}); };
  showVer();
  chip.addEventListener('click', () => { if (chip.dataset.state === 'ready') eb.applyUpdate && eb.applyUpdate(); else chip.hidden = true; });
  $('checkUpd').addEventListener('click', () => { verText.textContent = '확인하는 중…'; eb.checkUpdate && eb.checkUpdate(); });
  eb.on('update', (u) => {
    if (!u) return;
    if (u.state === 'ready') {
      chip.dataset.state = 'ready';
      chip.textContent = '새 버전 ' + u.version + ' 준비됨 · 지금 적용';
      chip.hidden = false;
      verText.textContent = '새 버전 ' + u.version + ' 준비됨';
    } else if (u.state === 'shell') {
      chip.dataset.state = 'shell';
      chip.textContent = '새 버전 ' + u.version + '은 새 설치 파일이 필요해요';
      chip.hidden = false;
    } else if (u.state === 'latest') verText.textContent = '최신 버전이에요 (' + u.version + ')';
    else if (u.state === 'off') verText.textContent = '자동 업데이트 주소가 아직 설정되지 않았어요';
    else if (u.state === 'error') verText.textContent = '업데이트 확인 실패: 인터넷 연결을 확인해 주세요';
  });

  // ---------- 시작 ----------
  renderItems();
  renderDock();
  const api = {
    me, peers, $, load, store, esc, sysLog, bubble, avatar, animateThrow, isLocked,
    pals: () => [me].concat(Array.from(peers.values())),
    emit: (ev) => { if (room && connected) { room.emit(ev); if (grow) grow.onEmit(ev); if (extras && (ev.t === 'doodle' || ev.t === 'fishbrag')) extras.breakFocus(ev.t === 'doodle' ? '그림 쪽지를 보내서' : '물고기를 자랑해서'); } },
    bond: (id, n) => grow && grow.bond(id, n),
    season: () => (daily ? daily.season() : null),
    grantFurni: (k) => extras2 && extras2.grantFurni(k),
    hasBackdrop: (k) => !!(extras2 && extras2.hasBackdrop(k)),
    grantBackdrop: (k) => extras2 && extras2.grantBackdrop(k),
    addSp: (n, why) => daily && daily.addSp(n, why),
    refreshRoom: () => extras2 && extras2.refreshRoom(),
    announce: () => announceMe(),
    toast: (t, ms) => game.toast(t, ms),
    focus: () => eb.focus(),
    setStill: (v) => { gameStill = !!v; if (me.walker) me.walker.still = moveMode === 'still' || gameStill; },
    busy: () => game.active || (games2 && games2.active) || !!(api.champ && api.champ.busy()),
    unlock: unlockChar,
    addHearts: (n, why) => extras && extras.addHearts(n, why),
    played: (ids, kind) => { ACH.bump('games'); if (kind) { ACH.bump('g_' + kind); if (['word', 'kung', 'rev'].includes(kind) && kind !== 'word') ACH.bump('g_word'); } if (daily) daily.onGame(); if (extras) extras.addHearts(1, '게임 참여'); if (grow && Array.isArray(ids)) ids.forEach((id) => grow.bond(id, 2)); },
    ach: ACH,
    showIcon: (r, rows, pal, ms) => extras && extras.showIcon(r, rows, pal, ms),
    heartsBurst: (r, n) => extras && extras.heartsBurst(r, n),
    spendHearts: (n) => !!(extras && extras.spendHearts(n)),
    grantAcc: (k) => extras && extras.grantAcc(k),
    hearts: () => (extras ? extras.hearts : 0),
    att: () => (grow ? grow.att() : {}),
    stageName: () => (grow ? grow.stageName : ''),
    hasSkin: (k) => !!(grow && grow.hasSkin(k)),
    grantSkin: (k) => grow && grow.grantSkin(k),
    grantAura: (k) => deco && deco.grantAura(k),
    bondLv: (id) => (grow ? grow.bondLv(id) : 0),
    addFish: (i) => market && market.addFish(i, 1),
    takeFish: (i) => !!(market && market.takeFish(i)),
    fishBag: () => (market ? market.bag() : {}),
    fishPrice: (i) => (market ? market.price(i) : 10),
    // 어항 수입은 1.17.3 가격 인상 전 기준 그대로 (희귀도별 옛 가격 비율)
    fishIncomePrice: (i) => (market ? market.price(i) : 10) * ({ 1: 0.85, 2: 0.75, 3: 0.5, 4: 0.46, 5: 0.4, 6: 0.25 }[(window.EB_SPRITES.FISH[i] || [])[3]] || 1),
    furniIds: (k) => (extras2 ? extras2.furniIds(k) : []),
    placeFurni: (k) => extras2 && extras2.placeFurni(k),
    studying: () => !!(extras && extras.studying),
    profile: (r) => market && market.showProfile(r),
    sendChat: (t) => sendChat(t),
    presenceText, cardRec, offlineRecs, groupCode: () => (group ? N.fmtCode(group.code) : ''), sendPhotoFile: (f) => sendPhoto(f), cardsRaw: () => cards, syncAcc: () => extras && extras.syncExtra(), equippedAcc: () => (extras ? extras.equipped() : []),
    grantTrial: (k, ms) => !!(grow && grow.grantTrial(k, ms)),
    listItem: (i, n, p) => market && market.addListing(i, n, p),
    listedOf: (i) => (market ? market.listedOf(i) : 0), wantItem: (i) => (market ? market.want(i) : false), unwantItem: (i) => (market && market.unwant ? market.unwant(i) : 0), wanting: (i) => (market ? market.wanting(i) : false),
    refreshAcc: () => { if (!extras) return; extras.applyAcc(me); peers.forEach((r) => extras.applyAcc(r)); },
    onFloor: () => api.farm && api.farm.overlay(),
    setExtra: (o) => {
      const ex = me.extra || (me.extra = {});
      let ch = false;
      Object.keys(o).forEach((k) => { if (ex[k] !== o[k]) { ex[k] = o[k]; ch = true; } });
      if (ch) { clearTimeout(api._ann); api._ann = setTimeout(announceMe, 300); }
    },
    sendMail: (to, obj) => (room && connected ? room.sendMail(to, obj) : Promise.resolve(false)),
    pushNote: (q, n) => { pushHist({ mid: 'n' + q.from + n.ts, from: q.from, name: q.name, animal: q.animal, text: '[쪽지] ' + String(n.text).slice(0, 80), ts: +n.ts || Date.now() }); if (panelOpen) renderLog(); },
    sfx: (k) => !dnd && extras3 && extras3.sfx(k),
    get dnd() { return dnd; },
    pushDoodle: (rec, d) => pushHist({ mid: N.newId(), from: rec.id, name: rec.name, animal: rec.animal, text: '(그림 쪽지)', doodle: d, ts: Date.now() }),
    dragging: (v) => { draggingAny = !!v; if (v) eb.setIgnore(false); },
    menuAction: (a) => {
      if (a === 'aqua') { openAqua(); return; }
      if (!extras2) return;
      if (a === 'follow') extras2.startFollowPick();
      else if (a === 'unfollow') extras2.stopFollow();
      else if (a === 'snack') extras2.selfSnack();
      else if (a === 'stage') { if (grow.stage < 1) game.toast('"어린이" 단계부터 특별 동작이 열려요', 2000); else grow.stageMove(grow.stage); }
    }
  };
  extras = window.EB_EXTRAS.init(api);
  extras2 = window.EB_EXTRAS2.init(api);
  api.fishDexAdd = (i, how) => extras2 && extras2.dexAdd ? extras2.dexAdd(i, how) : false;
  extras3 = window.EB_EXTRAS3.init(api);
  grow = window.EB_GROW.init(api);
  daily = window.EB_DAILY.init(api);
  deco = window.EB_DECO.init(api);
  extras2.refreshRoom();
  market = window.EB_MARKET.init(api);
  api.aqua = window.EB_AQUA.init(api);
  api.together = window.EB_TOGETHER.init(api);
  api.onGameGo = (ids) => api.together.onGameGo(ids);
  api.xmas = window.EB_XMAS.init(api);
  api.casino = window.EB_CASINO.init(api);
  if (window.EB_UI16) api.ui16 = window.EB_UI16.init(api);
  if (window.EB_CHAMP) api.champ = window.EB_CHAMP.init(api);
  if (window.EB_DESK) api.desk = window.EB_DESK.init(api, eb, { tempQuiet: (v) => { if (v) { if (!quiet) { api._tq = true; setQuiet(true); } } else if (api._tq) { api._tq = false; setQuiet(false); } } });
  window.EB_DEBUG = { throwAt: (item) => { const o = Array.from(peers.values())[0] || me; animateThrow(o, me, item); }, meteor: () => playMeteor(me, me) };
  // 1.26.1 선물 코드: 피터가 준 코드를 넣으면 기기마다 딱 한 번 하트 (rewards.js 의 해시와 맞춰봐요)
  if ($('eGiftGo')) $('eGiftGo').addEventListener('click', async () => {
    const code = String($('eGift').value || '').trim().toUpperCase(); if (!code) return;
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)); const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      const g = (window.EB_GIFTS || []).find((x) => x && x.hash === hex); const got = load('eb_rewards', []) || [];
      if (!g) { game.toast('맞지 않는 코드예요', 1600); return; }
      if (got.includes(g.key)) { game.toast('이미 받은 선물이에요', 1600); return; }
      if (!extras) return; got.push(g.key); store('eb_rewards', got); extras.addHearts(Math.min(100000, g.hearts | 0), g.why || '선물'); $('eGift').value = '';
    } catch (e) { game.toast('지금은 코드를 확인할 수 없어요', 1600); }
  });
  // 1.26 보상: 어항 업그레이드 버튼을 여러 번 누르면 하트만 빠지던 오류 보상 3000하트 (기기마다 한 번)
  setTimeout(() => { try { if (!load('eb_comp126', 0) && extras && load('eb_profile', null)) { store('eb_comp126', Date.now()); extras.addHearts(3000, '어항 업그레이드 오류 보상'); } } catch (e) {} }, 4000);
  if ($('eSaver')) { $('eSaver').value = window.EB_SAVER.mode(); $('eSaver').addEventListener('change', (e) => { window.EB_SAVER.set(e.target.value); game.toast(e.target.value === 'on' ? '절전 모드를 켰어요' : e.target.value === 'off' ? '절전 모드를 껐어요' : '배터리로 쓸 때만 절전해요', 1600); }); setTimeout(window.EB_SAVER.apply, 600); }
  if (window.EB_AMB && $('eAmb')) { $('eAmb').checked = window.EB_AMB.isOn(); $('eAmb').addEventListener('change', (e) => { window.EB_AMB.set(e.target.checked); const bt = $('bgmToggle'); if (bt) { bt.textContent = e.target.checked ? '🔊 켜짐' : '🔇 꺼짐'; bt.classList.toggle('on', e.target.checked); bt.setAttribute('aria-pressed', String(e.target.checked)); } }); }
  if (window.EB_BIGDRAGON) {
    api.bigdragon = window.EB_BIGDRAGON.init(api);
    if ($('eDragon')) { $('eDragon').checked = api.bigdragon.isOn(); $('eDragon').addEventListener('change', (e) => { api.bigdragon.setOn(e.target.checked); game.toast(e.target.checked ? '정오·자정에 용이 찾아와요' : '용이 찾아오지 않아요', 1600); }); }
  }
  api.marketSub = (k) => { if (!market) return; if (k === 'trade' || k === 'box') showTab('shop', k); else { if (curTab !== 'sea') showTab('sea'); market.openSub(k); } };
  api.ui13 = window.EB_UI13.init(api);
  if (window.EB_PASS) api.pass = window.EB_PASS.init(api);
  const travel = window.EB_TRAVEL.init(api); api.trip = travel;
  const farm = window.EB_FARM.init(api); api.farm = farm; farm.overlay();
  setTimeout(() => setDnd(dnd), 300);
  lobby = window.EB_LOBBY.init(api, (g, ids) => { if (g === 'star') game.start(ids); else if (g === 'champ') api.champ && api.champ.host(ids); else if (/^c(bj|roul|race)$/.test(g)) api.casino.hostTable(g, ids); else games2.start(g, ids); });
  api.lobbyOpen = (k) => lobby.open(k);
  const setDood = (open) => { const w = $('doodWrap'); w.hidden = !open; $('doodToggle').setAttribute('aria-expanded', String(open)); $('doodToggle').setAttribute('aria-pressed', String(open)); if (open) { closePops(); extras2.onTab('doodle'); } else $('msg').focus(); };
  api.closeDoodle = () => setDood(false);
  $('doodToggle').addEventListener('click', () => setDood($('doodWrap').hidden));
  $('doodClose').addEventListener('click', () => setDood(false));
  $('doodWrap').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); setDood(false); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('doodWrap').hidden) { e.stopPropagation(); setDood(false); } }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.cpop:not([hidden])')) { e.stopPropagation(); closePops(); } }, true);
  games2 = window.EB_GAMES2.init(api);
  // 패널 탭
  const tabBtns = Array.from(document.querySelectorAll('.tabs [data-tab]'));
  // 1.16: 탭 5개 (홈·채팅·놀이·농장·바다·꾸미기) — 예전 이름으로 불러도 알아서 맞는 탭으로 가요
  const TAB_ALIAS = { todo: 'home', market: 'sea', deco: 'shop' };
  window.EB_TABALIAS = TAB_ALIAS;
  let curTab = 'home', shopSub = 'char';
  const DECO_SUBS = ['char', 'room', 'col'];
  let shopSubPrev = 'char';
  const scrollMem = {};
  function showTab(name, sub) {
    name = TAB_ALIAS[name] || name;
    if (view === 'settings') showView('chat');
    if (name === 'shop' && sub) shopSub = sub === 'deco' ? 'char' : sub;
    if (!DECO_SUBS.includes(shopSub) && shopSub !== 'trade' && shopSub !== 'box') shopSub = 'char';
    const real = name === 'home' ? 'todo' : name === 'sea' ? 'market' : name === 'shop' ? (DECO_SUBS.includes(shopSub) ? 'deco' : 'market') : name;
    const prevKey = curTab === 'shop' ? 'shop:' + shopSubPrev : null; shopSubPrev = shopSub;
    const prevEl = document.querySelector('.tabp:not([hidden])');
    if (prevEl) scrollMem[prevKey || (prevEl.dataset.tab + (prevEl.dataset.tab === 'market' ? curTab : ''))] = prevEl.scrollTop;
    const prevTab = curTab, subChanged = name === 'shop' && prevTab === 'shop' && prevKey !== 'shop:' + shopSub; curTab = name; store('eb_lasttab', name);
    tabBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    document.querySelectorAll('.tabp').forEach((p) => { p.hidden = p.dataset.tab !== real; });
    if (real === 'market') market.setGroup(name === 'sea' ? 'sea' : 'shop', name === 'shop' ? shopSub : null);
    const sb = $('shopBar'); if (sb) { sb.hidden = name !== 'shop'; sb.querySelectorAll('[data-shop]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.shop === shopSub))); }
    const nowEl = document.querySelector('.tabp:not([hidden])');
    if (real === 'deco') { const dp = document.querySelector('.tabp[data-tab=deco]'); dp.querySelectorAll(':scope > .subtabs [data-sub]').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.sub === shopSub))); dp.querySelectorAll(':scope > .subp').forEach((p) => { p.hidden = p.dataset.sub !== shopSub; }); }
    if (nowEl) { const k = name === 'shop' ? 'shop:' + shopSub : real + (real === 'market' ? name : ''); nowEl.scrollTop = scrollMem[k] || 0; }
    if (api.ui16) { api.ui16.onTab(name, prevTab, nowEl); if (subChanged && api.ui16.soft) { const o = ['char', 'room', 'col', 'trade', 'box']; requestAnimationFrame(() => api.ui16.soft(o.indexOf(shopSub) >= o.indexOf(prevKey.slice(5)) ? 1 : -1)); } }
    (real === 'deco' ? ['deco', 'room'] : [real]).forEach((n) => { extras2.onTab(n); extras3.onTab(n); grow.onTab(n); daily.onTab(n); deco.onTab(n); market.onTab(n); travel.onTab(n); api.together.onTab(n); api.xmas.onTab(n); api.ui13.onTab(n); if (api.pass) api.pass.onTab(n); api.casino.onTab(n); });
    if (real === 'deco') extras.renderShop();
    if (real === 'todo') renderFocus();
    if (real !== 'chat') chatFresh = true;
    if (real === 'friends') setTimeout(renderToday, 0);
    if (real === 'chat') { if (chatFresh) { divTs = seenTs; chatFresh = false; } markRead(); renderLog(); setTimeout(() => $('msg').focus(), 30); chatNew = 0; chatBadge(); }
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  api.openTab = (n, sub) => { togglePanel(true); showTab(n, sub); };
  function openAqua() { api.openTab('sea'); setTimeout(() => { const b = document.querySelector('[data-msub=aqua]'); if (b) b.click(); }, 30); }   // 1.25 어항 바로 가기
  api.openAqua = openAqua;
  api.showTab = showTab; api.curTab = () => curTab;
  { const sb = $('shopBar'); if (sb) sb.addEventListener('click', (e) => { const b = e.target.closest('[data-shop]'); if (b) showTab('shop', b.dataset.shop); }); }
  if ($('toFriends')) $('toFriends').addEventListener('click', () => { if (view !== 'chat') showView('chat'); showTab('friends'); });
  document.querySelectorAll('.tabp > .subtabs').forEach((st) => st.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sub]'); if (!b) return;
    st.querySelectorAll('[data-sub]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    st.parentElement.querySelectorAll(':scope > .subp').forEach((p) => { p.hidden = p.dataset.sub !== b.dataset.sub; });
    st.parentElement.scrollTop = 0;
  }));
  $('giftSend').addEventListener('click', () => extras2.sendGift());
  extras.renderStudyBtn();
  renderLog();
  if (group && group.code && profile.name) { joinGroup(); }
  else { group = null; togglePanel(true); }

  // 테스트용 훅
  if (eb.appOk) eb.appOk();
  window.__eb = { peers, me, ui13: api.ui13, aqua: api.aqua, together: api.together, xmas: api.xmas, get hist() { return hist; }, get connected() { return connected; } };
})();
