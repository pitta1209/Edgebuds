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
  const myItems = () => (me.animal === 'sunmu' ? ['heart', 'rock', 'cookie'] : ['heart', 'snow', 'cookie']);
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
    dnd = !!v; store('eb_dnd', dnd);
    document.body.classList.toggle('dnd', dnd);
    const b = $('dndBtn'); if (b) b.setAttribute('aria-pressed', String(dnd));
    if (api && api.setExtra) api.setExtra({ dnd: dnd ? 1 : 0 });
    if (dnd) { peers.forEach(hideBubble); game.toast('방해금지 켜짐 · 나를 @부른 메시지만 오른쪽 아래에 떠요', 2600); }
    else { game.toast(dndMissed ? '방해금지 동안 메시지 ' + dndMissed + '개가 왔어요' : '방해금지를 껐어요', 2200); if (dndMissed && !panelOpen) { unread += dndMissed; setBadge(); } dndMissed = 0; }
    if (extras) extras.renderTag(me);
  }
  let panelOpen = false;
  let hist = [];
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
  function loop(t) {
    if (t - lastT < 30 && !busyMove(me) && !Array.from(peers.values()).some(busyMove)) { requestAnimationFrame(loop); return; }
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
    requestAnimationFrame(loop);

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
    it.innerHTML = sprite(ITEMS[item].rows, ITEM_PAL, PX - 1);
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
    renderLog();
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
    if (extras) extras.breakFocus('사진을 보내서');
    pushHist({ mid, from: me.id, name: me.name, animal: me.animal, text: '(사진)', img, ts: Date.now() });
    ACH.bump('msg');
  }
  function sysLog(text, keep, jl) {
    const m = { mid: keep ? N.newId() : null, sys: true, text, ts: Date.now(), jl };
    // 같은 친구의 들어왔어요/나갔어요는 하나만 남겨요
    if (jl) { for (let i = hist.length - 1; i >= Math.max(0, hist.length - 60); i--) if (hist[i].jl === jl) { hist.splice(i, 1); break; } }
    if (keep) pushHist(m);
    else { hist.push(m); if (hist.length > 300) hist.splice(0, hist.length - 300); renderLog(); }
  }
  const avCache = {};
  const avatar = (k) => { k = ANIMALS[k] ? k : 'deer'; return avCache[k] || (avCache[k] = window.EB_SPRITES.frames(k, 1.5).idle); };
  // 채팅창이 닫혀 있으면 다시 그리지 않고, 열 때 한 번에 그려요
  let logDirty = false;
  function renderLog() {
    if (!panelOpen) { logDirty = true; return; }
    logDirty = false;
    const items = hist.slice(-80);
    if (!items.length) { logEl.innerHTML = '<li class="empty"><b>첫 인사를 보내보세요</b><span>캐릭터를 끌어서 던지기 · 친구 위에서 문지르면 쓰다듬기<br>친구 두 번 클릭은 콕 찌르기 · 내 캐릭터 우클릭은 감정 표현<br>친구 캐릭터를 누르면 아래에서 고른 걸 던져요</span></li>'; return; }
    logEl.innerHTML = items.map((m) => m.sys
      ? '<li class="sys">' + esc(m.text) + ' · <time>' + hhmm(m.ts) + '</time></li>'
      : '<li class="' + (m.from === me.id ? 'mine' : '') + '"><span class="av">' + avatar(m.animal) + '</span><span class="meta"><b>' + esc(m.name) + '</b><time>' + hhmm(m.ts) + '</time></span><span class="txt">' +
        (m.img && validImg(m.img) ? '<img class="pimg" alt="사진" src="' + m.img + '">' : m.doodle && extras2 && extras2.validDoodle(m.doodle) ? '<span class="dlog">' + extras2.doodleSvg(m.doodle, 6) + '</span>' : esc(m.text)) + '</span></li>').join('');
    logEl.scrollTop = logEl.scrollHeight;
  }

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

  function onPresence(p) {
    if (!ANIMALS[p.animal]) p.animal = 'deer';
    let rec = peers.get(p.id);
    const isNew = !rec;
    if (isNew) rec = { id: p.id };
    rec.name = String(p.name || '친구').slice(0, 12);
    rec.animal = p.animal;
    rec.status = p.status === 'away' ? 'away' : 'on';
    rec.seen = Date.now();
    peers.set(p.id, rec);
    renderDock();
    if (extras) extras.onPresence(rec, p);
    if (market) market.onPresence(rec, p);
    if (api.together) api.together.onPresence(rec, p);
    if (extras2) extras2.onPresence(rec, p, isNew && joinedAt && Date.now() - joinedAt > 4000);
    if (extras3) extras3.onPresence(rec, p);
    if (grow) grow.onPresence(rec, p);
    if (deco) deco.onPresence(rec, p);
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
    peers.delete(id);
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
          if (extras3) extras3.sfx('msg');
        }
        break;
      }
      case 'msg': {
        const text = String(ev.text || '').slice(0, 80);
        if (!text) return;
        const name = from ? from.name : String(ev.name || '친구').slice(0, 12);
        const animal = from ? from.animal : (ANIMALS[ev.animal] ? ev.animal : 'deer');
        if (pushHist({ mid: ev.mid, from: ev.from, name, animal, text, ts: ev.ts })) {
          if (from) from.el.classList.remove('typing');
          if (dnd) { if (mentioned(text)) dndCard(from, name, animal, text); else dndMissed++; break; }
          if (from) bubble(from, esc(text), msgMs(text));
          if (!panelOpen) { unread++; setBadge(); }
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
      case 'hreq': {
        const msgs = hist.filter((h) => !h.sys || h.mid).slice(-30);
        if (msgs.length) setTimeout(() => room && room.emit({ t: 'hres', to: ev.from, items: msgs }), 200 + Math.random() * 800);
        break;
      }
      case 'hres': {
        if (ev.to !== me.id || !Array.isArray(ev.items)) return;
        ev.items.slice(-30).forEach((m) => {
          if (m && m.mid && typeof m.ts === 'number' && typeof m.text === 'string') {
            const h = { mid: String(m.mid), from: m.from, name: String(m.name || '').slice(0, 12), animal: ANIMALS[m.animal] ? m.animal : 'deer', text: m.text.slice(0, 80), ts: m.ts, sys: !!m.sys };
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
    renderLog();
    renderDock();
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
        mail: (m) => { if (extras3) extras3.onMail(m); }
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
      const lab = lk ? '잠김: ' + ACH.hint(k) : a.label;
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
    showView('chat');
    sysLog('새 그룹을 만들었어요. 초대 코드 ' + N.fmtCode(group.code) + '를 친구에게 보내주세요. (설정에서 복사)', true);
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
    showView('chat');
  });

  // 채팅
  $('photoIn').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) sendPhoto(f); });
  $('msg').addEventListener('paste', (e) => { const it = Array.from((e.clipboardData || {}).items || []).find((x) => /^image\//.test(x.type)); if (it) { e.preventDefault(); sendPhoto(it.getAsFile()); } });
  logEl.addEventListener('click', (e) => { const im = e.target.closest('.pimg'); if (im) im.classList.toggle('big'); });
  $('send').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('msg');
    if (sendChat(inp.value)) inp.value = '';
  });
  function sendChat(raw) {
    const text = String(raw || '').trim().slice(0, 80);
    if (!text) return false;
    if (!connected || !room) { sysLog('연결이 안 돼서 보내지 못했어요. 잠시 후 다시 해보세요.'); return false; }
    const mid = N.newId();
    pushHist({ mid, from: me.id, name: me.name, animal: me.animal, text, ts: Date.now() });
    if (!dnd) bubble(me, esc(text), msgMs(text));
    room.emit({ t: 'msg', mid, text, name: me.name, animal: me.animal });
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
  function renderItems() {
    const list = myItems();
    if (!list.includes(curItem)) curItem = curItem === 'rock' ? 'snow' : curItem === 'snow' ? 'rock' : 'heart';
    itemsBox.innerHTML = list.map((k) => [k, ITEMS[k]]).map(([k, it]) =>
      '<button type="button" role="radio" data-k="' + k + '" aria-checked="' + (curItem === k) + '">' + sprite(it.rows, ITEM_PAL, 2.5) + it.label + '</button>').join('');
    itemsBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      curItem = b.dataset.k; renderItems(); peers.forEach(renderPal);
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
    const ui = !!(e.target && e.target.closest && e.target.closest('.pal, .panel, .g-board, .g-star, .upd, .emomenu, .furni, .bush, .g-pad, .visitbar, .reveal, .profile, .bragcard, .lobby, .dndcard, .reveal2, .catchcard, .solo, .breakcard, .xgift, .notes, .mathpick, .lboard, .casino')) || !!(window.EB_DRAGON_HIT && window.EB_DRAGON_HIT(e));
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
  eb.on('toggle-panel', (force) => togglePanel(force === true ? true : undefined));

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
    togglePanel(false);
    if (b.dataset.g === 'math') { pickMathLevel(() => lobby.open('math')); return; }
    lobby.open(b.dataset.g);
  });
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
    me, peers, $, load, store, esc, sysLog, bubble, avatar, animateThrow,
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
    busy: () => game.active || (games2 && games2.active),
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
    grantTrial: (k, ms) => !!(grow && grow.grantTrial(k, ms)),
    listItem: (i, n, p) => market && market.addListing(i, n, p),
    listedOf: (i) => (market ? market.listedOf(i) : 0),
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
      if (!extras2) return;
      if (a === 'follow') extras2.startFollowPick();
      else if (a === 'unfollow') extras2.stopFollow();
      else if (a === 'snack') extras2.selfSnack();
      else if (a === 'stage') { if (grow.stage < 1) game.toast('"어린이" 단계부터 특별 동작이 열려요', 2000); else grow.stageMove(grow.stage); }
    }
  };
  extras = window.EB_EXTRAS.init(api);
  extras2 = window.EB_EXTRAS2.init(api);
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
  window.EB_DEBUG = { throwAt: (item) => { const o = Array.from(peers.values())[0] || me; animateThrow(o, me, item); }, meteor: () => playMeteor(me, me) };
  if (window.EB_AMB && $('eAmb')) { $('eAmb').checked = window.EB_AMB.isOn(); $('eAmb').addEventListener('change', (e) => { window.EB_AMB.set(e.target.checked); const bt = $('bgmToggle'); if (bt) { bt.textContent = e.target.checked ? '🔊 켜짐' : '🔇 꺼짐'; bt.classList.toggle('on', e.target.checked); bt.setAttribute('aria-pressed', String(e.target.checked)); } }); }
  if (window.EB_BIGDRAGON) {
    api.bigdragon = window.EB_BIGDRAGON.init(api);
    if ($('eDragon')) { $('eDragon').checked = api.bigdragon.isOn(); $('eDragon').addEventListener('change', (e) => { api.bigdragon.setOn(e.target.checked); game.toast(e.target.checked ? '정오·자정에 용이 찾아와요' : '용이 찾아오지 않아요', 1600); }); }
  }
  api.marketSub = (k) => { if (!market) return; if (k === 'trade' || k === 'box') showTab('shop', k); else { if (curTab !== 'sea') showTab('sea'); market.openSub(k); } };
  api.ui13 = window.EB_UI13.init(api);
  const travel = window.EB_TRAVEL.init(api); api.trip = travel;
  const farm = window.EB_FARM.init(api); api.farm = farm; farm.overlay();
  setTimeout(() => setDnd(dnd), 300);
  lobby = window.EB_LOBBY.init(api, (g, ids) => { if (g === 'star') game.start(ids); else if (/^c(bj|roul|race)$/.test(g)) api.casino.hostTable(g, ids); else games2.start(g, ids); });
  api.lobbyOpen = (k) => lobby.open(k);
  $('doodToggle').addEventListener('click', () => { const w = $('doodWrap'); w.hidden = !w.hidden; $('doodToggle').setAttribute('aria-expanded', String(!w.hidden)); $('doodToggle').setAttribute('aria-pressed', String(!w.hidden)); if (!w.hidden) extras2.onTab('doodle'); });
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
    (real === 'deco' ? ['deco', 'room'] : [real]).forEach((n) => { extras2.onTab(n); extras3.onTab(n); grow.onTab(n); daily.onTab(n); deco.onTab(n); market.onTab(n); travel.onTab(n); api.together.onTab(n); api.xmas.onTab(n); api.ui13.onTab(n); api.casino.onTab(n); });
    if (real === 'deco') extras.renderShop();
    if (real === 'todo') renderFocus();
    if (real === 'chat') { renderLog(); setTimeout(() => $('msg').focus(), 30); }
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  api.openTab = (n, sub) => { togglePanel(true); showTab(n, sub); };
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
