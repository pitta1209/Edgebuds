// 친구랑 노는 기능 2: 줄줄이 따라가기, 탑 쌓기, 밥 주기와 배고픔, 선물, 등장 인사, 생일,
// 그림 쪽지, 바닥 가구와 낚시 도감, 물·스트레칭 알림, 할 일 축하
(function (root) {
  const S = () => root.EB_SPRITES;
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const mmdd = () => { const d = new Date(); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const DOODLE_W = 16, DOODLE_H = 12;
  const DOODLE_COLORS = ['transparent', '#2b2622', '#e5484d', '#3b82f6', '#f6b40e'];
  const FULL_DECAY_H = 8;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog, bubble } = api;
    const fx = $('fx');
    const recOf = (id) => (id === me.id ? me : peers.get(id));
    const all = () => [me].concat(Array.from(peers.values()));

    // =============== 줄줄이 따라가기 ===============
    let pickMode = null;   // 'follow' 이면 다음에 누른 친구를 따라감
    function startFollowPick() { pickMode = 'follow'; api.toast('따라갈 친구를 누르세요', 2200); }
    function stopFollow() {
      if (me.walker) me.walker.followLead(null);
      api.emit({ t: 'follow', to: null });
      api.toast('따라가기를 멈췄어요', 1400);
    }
    function friendPick(rec) {
      if (pickMode !== 'follow') return false;
      pickMode = null;
      if (me.walker && rec.walker) me.walker.followLead(rec.walker);
      api.emit({ t: 'follow', to: rec.id });
      if (window.EB_ACH) EB_ACH.bump('follow');
      bubble(me, esc(rec.name) + ' 따라갈래!', 1600);
      return true;
    }

    // =============== 탑 쌓기 (내 캐릭터를 친구 머리 위에 놓기) ===============
    function tryStack() {
      if (!me.el || !me.walker) return false;
      const a = me.el.querySelector('.body').getBoundingClientRect();
      for (const p of peers.values()) {
        if (!p.el || !p.walker) continue;
        // 맨 위에 탄 캐릭터 기준으로 판단
        let top = p.walker; while (top.rider) top = top.rider;
        const t = top.el.querySelector('.body').getBoundingClientRect();
        const overX = a.left < t.right - 6 && a.right > t.left + 6;
        const above = a.bottom < t.top + t.height * 0.55 && a.bottom > t.top - 120;
        if (overX && above) {
          me.walker.rideOn(p.walker);
          api.emit({ t: 'stack', on: p.id });
          if (window.EB_ACH) EB_ACH.bump('stack');
          api.addHearts(1, '탑 쌓기');
          return true;
        }
      }
      return false;
    }

    // =============== 밥 주기 · 배고픔 ===============
    let full = +load('eb_full', 0.7); if (!(full >= 0)) full = 0.7;
    let fullAt = +load('eb_full_at', Date.now()) || Date.now();
    const fullness = () => Math.max(0, full - (Date.now() - fullAt) / (FULL_DECAY_H * 3600000));
    function feedMe(amount) {
      full = Math.min(1, fullness() + amount); fullAt = Date.now();
      store('eb_full', full); store('eb_full_at', fullAt);
      api.setExtra({ hungry: fullness() < 0.25 ? 1 : 0 });
    }
    // 아이템이 누군가에게 닿았을 때 (overlay 가 불러줌)
    function onItemLand(from, to, item) {
      if (item !== 'cookie' || !to || !to.walker) return false;
      to.walker.eat();
      if (to === me) {
        feedMe(0.34);
        api.showIcon(me, S().EMO.love.rows, S().EMO_PAL, 1600);
        if (from && from !== me) sysLog(from.name + '님이 쿠키를 줬어요. 냠냠');
      }
      return true;
    }
    function selfSnack() {
      const last = +load('eb_snack', 0) || 0;
      if (Date.now() - last < 60 * 60000) { api.toast('간식은 한 시간에 한 번만 먹을 수 있어요. 친구한테 쿠키를 받아보세요', 2600); return; }
      store('eb_snack', Date.now());
      feedMe(0.25);
      if (me.walker) me.walker.eat();
      api.emit({ t: 'emote', e: 'water' });
    }
    // 배고픈 친구 머리 위에 가끔 쿠키 생각 풍선
    setInterval(() => {
      all().forEach((r) => {
        const hungry = r.me ? fullness() < 0.25 : !!(r.extra && r.extra.hungry);
        if (hungry && Math.random() < 0.5) api.showIcon(r, S().EMO.hungry.rows, S().EMO_PAL, 2600);
      });
      api.setExtra({ hungry: fullness() < 0.25 ? 1 : 0 });
    }, 25000);

    // =============== 선물 ===============
    function giftItems() {
      const acc = ['ribbon', 'scarf', 'santa', 'glasses', 'crown'].map((k) => ({ k, label: S().ACC[k].label, price: { ribbon: 10, scarf: 15, santa: 20, glasses: 25, crown: 40 }[k] }));
      const fur = Object.entries(S().FURNI).map(([k, f]) => ({ k, label: f.label, price: f.price }));
      return acc.concat(fur);
    }
    function renderGift() {
      const fs = $('giftTo'), is = $('giftItem'); if (!fs || !is) return;
      const ppl = Array.from(peers.values());
      fs.innerHTML = ppl.length ? ppl.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>').join('') : '<option value="">접속한 친구가 없어요</option>';
      is.innerHTML = giftItems().map((g) => '<option value="' + g.k + '">' + g.label + ' · ' + g.price + '하트</option>').join('');
    }
    function sendGift() {
      const to = $('giftTo').value, k = $('giftItem').value;
      const rec = peers.get(to); if (!rec) { api.toast('선물할 친구를 골라주세요'); return; }
      const g = giftItems().find((x) => x.k === k); if (!g) return;
      if (!api.spendHearts(g.price)) { api.toast('하트가 모자라요', 1600); return; }
      api.emit({ t: 'gift', to, item: k });
      if (window.EB_ACH) EB_ACH.bump('gift');
      api.animateThrow(me, rec, 'gift');
      sysLog(rec.name + '님에게 ' + g.label + '을(를) 선물했어요', true);
    }
    function receiveGift(from, k) {
      const g = giftItems().find((x) => x.k === k); if (!g) return;
      if (S().ACC[k]) api.grantAcc(k); else grantFurni(k);
      setTimeout(() => { api.heartsBurst(me, 5); api.toast((from ? from.name : '친구') + '님이 ' + g.label + ' 선물을 보냈어요!', 3000); }, 700);
      sysLog((from ? from.name : '친구') + '님에게서 ' + g.label + ' 선물을 받았어요', true);
    }

    // =============== 등장 인사 ===============
    function greet(rec) {
      if (!rec.walker) return;
      const W = window.innerWidth;
      const fromLeft = Math.random() < 0.5;
      rec.walker.x = fromLeft ? -70 : W + 10;
      rec.walker.dir = fromLeft ? 1 : -1;
      const tx = 60 + Math.random() * Math.max(100, W - 200);
      setTimeout(() => {
        rec.walker.runTo(tx, () => { bubble(rec, '안녕!', 1800); rec.walker.start('cheer', 1.4); });
        if (rec.walker.act === 'run') rec.walker.speed = 110;
      }, 50);
    }

    // =============== 생일 ===============
    let bday = String(load('eb_bday', '') || '');
    const shownBday = load('eb_bday_seen', {}) || {};
    function checkBirthdays() {
      const today = mmdd();
      all().forEach((r) => {
        const b = r.me ? bday : String((r.extra && r.extra.bday) || '');
        const on = b === today;
        if (!r.el) return;
        let cake = r.el.querySelector('.cake');
        if (on && !cake) { cake = document.createElement('span'); cake.className = 'cake'; cake.innerHTML = S().sprite(S().CAKE, S().ACC_PAL, 3); r.el.appendChild(cake); }
        if (!on && cake) cake.remove();
        const key = todayKey() + ':' + (r.me ? 'me' : r.id);
        if (on && !shownBday[key]) {
          shownBday[key] = 1; store('eb_bday_seen', shownBday);
          confetti();
          setTimeout(() => { bubble(r, r.me ? '오늘 내 생일!' : '생일 축하해!', 3000); if (r.walker) r.walker.start('dance', 3); }, 400);
          sysLog(r.me ? '생일 축하해요! 친구들 화면에도 케이크가 보여요.' : '오늘은 ' + r.name + '님 생일이에요!', true);
        }
      });
    }
    function confetti() {
      const cols = ['#e5484d', '#ffd23f', '#3b82f6', '#3ddc84', '#f48fb1'];
      for (let i = 0; i < 60; i++) {
        const c = document.createElement('i'); c.className = 'fx-p';
        const s = 4 + Math.random() * 4;
        c.style.cssText = 'left:' + (Math.random() * 100) + '%;top:-10px;width:' + s + 'px;height:' + s + 'px;background:' + cols[i % cols.length];
        fx.appendChild(c);
        c.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translate(' + (Math.random() * 120 - 60) + 'px,' + (window.innerHeight * 0.9) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 0.2 }],
          { duration: 2200 + Math.random() * 1600, delay: Math.random() * 600, easing: 'cubic-bezier(.3,.2,.5,1)' }).onfinish = () => c.remove();
      }
    }

    // =============== 그림 쪽지 ===============
    const cells = new Array(DOODLE_W * DOODLE_H).fill(0);
    let pen = 1;
    function doodleSvg(str, px) {
      let r = '';
      for (let i = 0; i < str.length; i++) {
        const c = +str[i]; if (!c) continue;
        r += '<rect x="' + (i % DOODLE_W) + '" y="' + Math.floor(i / DOODLE_W) + '" width="1.03" height="1.03" fill="' + DOODLE_COLORS[c] + '"/>';
      }
      return '<svg class="sp" viewBox="0 0 ' + DOODLE_W + ' ' + DOODLE_H + '" width="' + DOODLE_W * px + '" height="' + DOODLE_H * px + '" aria-hidden="true">' + r + '</svg>';
    }
    const validDoodle = (d) => typeof d === 'string' && d.length === DOODLE_W * DOODLE_H && /^[0-4]+$/.test(d);
    function buildDoodlePad() {
      const pad = $('doodlePad'); if (!pad || pad.dataset.ready) return;
      pad.dataset.ready = '1';
      pad.style.gridTemplateColumns = 'repeat(' + DOODLE_W + ',1fr)';
      pad.innerHTML = cells.map((_, i) => '<i data-i="' + i + '"></i>').join('');
      let down = false;
      const paint = (e) => { const t = e.target.closest('i[data-i]'); if (!t) return; const i = +t.dataset.i; cells[i] = pen; t.style.background = DOODLE_COLORS[pen]; };
      pad.addEventListener('pointerdown', (e) => { down = true; paint(e); e.preventDefault(); });
      pad.addEventListener('pointerover', (e) => { if (down) paint(e); });
      window.addEventListener('pointerup', () => { down = false; });
      $('doodlePens').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        pen = +b.dataset.c; $('doodlePens').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
      $('doodleClear').addEventListener('click', () => { cells.fill(0); pad.querySelectorAll('i').forEach((x) => { x.style.background = ''; }); });
      $('doodleSend').addEventListener('click', () => {
        const d = cells.join('');
        if (!/[1-4]/.test(d)) { api.toast('먼저 그림을 그려주세요', 1500); return; }
        const to = $('doodleTo').value || 'all';
        api.emit({ t: 'doodle', to, d });
        if (window.EB_ACH) EB_ACH.bump('doodle');
        showDoodle(me, d);
        api.pushDoodle(me, d);
        api.toast('그림 쪽지를 보냈어요', 1500);
      });
    }
    function renderDoodleTo() {
      const s = $('doodleTo'); if (!s) return;
      s.innerHTML = '<option value="all">모두에게</option>' + Array.from(peers.values()).map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>').join('');
    }
    function showDoodle(rec, d) {
      if (!rec || !rec.el) return;
      let el = rec.el.querySelector('.doodle');
      if (!el) { el = document.createElement('span'); el.className = 'doodle'; rec.el.insertBefore(el, rec.el.querySelector('.sign') || rec.el.querySelector('.nm')); }
      el.innerHTML = doodleSvg(d, 2);
      el.hidden = false;
      clearTimeout(rec.doodleT);
      rec.doodleT = setTimeout(() => { el.hidden = true; }, 60000);
    }

    // =============== 바닥 가구 · 낚시 ===============
    let furni = load('eb_furni', {}); if (!furni || typeof furni !== 'object') furni = {};   // { plant: {x:0.3, placed:true} }
    let dex = load('eb_dex', []); if (!Array.isArray(dex)) dex = [];
    const floor = document.createElement('div'); floor.className = 'floor'; document.body.insertBefore(floor, document.body.firstChild);
    function grantFurni(k) { if (!furni[k]) { furni[k] = { x: 0.15 + Math.random() * 0.7, placed: false }; store('eb_furni', furni); renderFurniShop(); } }
    function renderFloor() {
      floor.innerHTML = '';
      Object.entries(furni).forEach(([k, f]) => {
        if (!f.placed || !S().FURNI[k]) return;
        const el = document.createElement('div');
        el.className = 'furni f-' + k; el.dataset.k = k;
        el.title = S().FURNI[k].label + ' (끌어서 옮기기)';
        el.innerHTML = S().sprite(S().FURNI[k].rows, S().ACC_PAL, 4);
        el.style.left = (f.x * 100) + '%';
        floor.appendChild(el);
        let drag = null;
        el.addEventListener('pointerdown', (e) => { drag = { sx: e.clientX, x0: f.x }; el.setPointerCapture(e.pointerId); api.dragging(true); });
        el.addEventListener('pointermove', (e) => { if (!drag) return; f.x = Math.max(0.02, Math.min(0.95, drag.x0 + (e.clientX - drag.sx) / window.innerWidth)); el.style.left = (f.x * 100) + '%'; });
        el.addEventListener('pointerup', () => { drag = null; store('eb_furni', furni); api.dragging(false); });
      });
    }
    // 모닥불 깜빡임
    setInterval(() => {
      const el = floor.querySelector('.f-fire'); if (!el) return;
      el.dataset.a = el.dataset.a === '1' ? '0' : '1';
      el.innerHTML = S().sprite(el.dataset.a === '1' ? S().FURNI.fire.alt : S().FURNI.fire.rows, S().ACC_PAL, 4);
    }, 350);
    // 캐릭터가 가구로 가서 하는 일
    root.EB_SPOT = (w) => {
      const placed = Object.entries(furni).filter(([k, f]) => f.placed && S().FURNI[k]);
      if (!placed.length) return null;
      const [k, f] = placed[Math.floor(Math.random() * placed.length)];
      const el = floor.querySelector('.f-' + k);
      const fw = el ? el.offsetWidth : 60, ww = w.width();
      const left = f.x * window.innerWidth;
      const rnd = (a, b) => a + Math.random() * (b - a);
      switch (k) {
        case 'chair': return { x: left + fw / 2 - ww / 2, act: 'perch', dur: rnd(6, 12) };
        case 'tent': return { x: left + fw / 2 - ww / 2, act: 'nap', dur: rnd(8, 14) };
        case 'fire': { const side = Math.random() < 0.5 ? -1 : 1; return { x: side < 0 ? left - ww - 4 : left + fw + 4, act: 'perch', dur: rnd(6, 10), face: -side }; }
        case 'plant': return { x: left + fw + 2, act: 'look', dur: 1.6, face: -1 };
        case 'pond': return {
          x: left + fw + 4, act: 'fish', dur: rnd(5, 9), face: -1,
          onEnd: (wk) => { if (wk === me.walker) caughtFish(); else if (Math.random() < 0.5) { const r = all().find((x) => x.walker === wk); if (r) api.bubble(r, '잡았다!', 1400); } }
        };
      }
      return null;
    };
    function caughtFish() {
      if (Math.random() < 0.25) { api.bubble(me, '놓쳤다…', 1400); return; }
      const roll = Math.random();
      const i = roll < 0.3 ? 0 : roll < 0.5 ? 1 : roll < 0.65 ? 2 : roll < 0.78 ? 3 : roll < 0.88 ? 4 : roll < 0.95 ? 5 : roll < 0.99 ? 6 : 7;
      const [name, col] = S().FISH[i];
      api.showIcon(me, S().FISH_ROWS, { f: col, '3': '#2b2622' }, 2400);
      api.bubble(me, name + ' 잡았다!', 2000);
      if (window.EB_ACH) { EB_ACH.bump('fish'); EB_ACH.setMax('dex', dex.includes(i) ? dex.length : dex.length + 1); }
      if (!dex.includes(i)) { dex.push(i); store('eb_dex', dex); sysLog('도감에 새 물고기: ' + name + ' (' + dex.length + '/' + S().FISH.length + ')', true); api.addHearts(2, '새 물고기'); }
      renderDex();
    }
    function renderDex() {
      const box = $('dex'); if (!box) return;
      $('dexCount').textContent = dex.length + ' / ' + S().FISH.length;
      box.innerHTML = S().FISH.map(([n, c], i) => '<span class="dx' + (dex.includes(i) ? '' : ' no') + '" title="' + (dex.includes(i) ? n : '???') + '">' +
        S().sprite(S().FISH_ROWS, { f: dex.includes(i) ? c : '#cfc6ba', '3': '#2b2622' }, 3) + '<em>' + (dex.includes(i) ? n : '???') + '</em></span>').join('');
    }
    function renderFurniShop() {
      const box = $('furniShop'); if (!box) return;
      box.innerHTML = Object.entries(S().FURNI).map(([k, f]) => {
        const has = !!furni[k], on = has && furni[k].placed;
        return '<button type="button" data-k="' + k + '" class="' + (on ? 'on' : '') + (has ? '' : ' locked') + '" aria-pressed="' + on + '"><span class="ic">' + S().sprite(f.rows, S().ACC_PAL, 2) + '</span><span class="nm3">' + f.label + '</span><span class="pr">' + (has ? (on ? '치우기' : '놓기') : f.price + '하트') + '</span></button>';
      }).join('');
      box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k, f = S().FURNI[k];
        if (!furni[k]) {
          if (!api.spendHearts(f.price)) { api.toast('하트가 ' + f.price + '개 필요해요', 1600); return; }
          furni[k] = { x: 0.15 + Math.random() * 0.7, placed: true };
          api.toast(f.label + '을(를) 바닥에 놓았어요. 끌어서 옮길 수 있어요', 2200);
        } else furni[k].placed = !furni[k].placed;
        store('eb_furni', furni);
        renderFloor(); renderFurniShop();
      }));
    }

    // =============== 물 · 스트레칭 알림 ===============
    let remindOn = !!load('eb_remind', false);
    let remindAt = Date.now() + 50 * 60000, remindKind = 'water';
    const chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'upd remind'; chip.hidden = true;
    document.body.appendChild(chip);
    chip.addEventListener('click', () => {
      chip.hidden = true;
      api.addHearts(1, remindKind === 'water' ? '물 마시기' : '스트레칭');
      api.emit({ t: 'emote', e: remindKind });
      if (me.walker) me.walker.emote(remindKind);
      api.showIcon(me, S().EMO[remindKind].rows, S().EMO_PAL, 2500);
      remindKind = remindKind === 'water' ? 'stretch' : 'water';
    });
    setInterval(() => {
      if (!remindOn || Date.now() < remindAt) return;
      remindAt = Date.now() + 50 * 60000;
      api.showIcon(me, S().EMO[remindKind].rows, S().EMO_PAL, 6000);
      bubble(me, remindKind === 'water' ? '물 한 잔 마실 시간!' : '기지개 켤 시간!', 6000);
      if (me.walker) me.walker.emote(remindKind);
      chip.textContent = (remindKind === 'water' ? '물 마셨어요' : '스트레칭 했어요') + ' · 하트 +1';
      chip.hidden = false;
      setTimeout(() => { chip.hidden = true; }, 5 * 60000);
    }, 20000);

    // =============== 할 일 ===============
    let todos = load('eb_todos', []); if (!Array.isArray(todos)) todos = [];
    function doneToday() { const k = todayKey(); return todos.filter((t) => t.done === k).length; }
    function renderTodos() {
      const ul = $('todoList'); if (!ul) return;
      ul.innerHTML = todos.length ? todos.map((t, i) => '<li class="' + (t.done ? 'done' : '') + '"><label><input type="checkbox" data-i="' + i + '"' + (t.done ? ' checked' : '') + '><span>' + esc(t.text) + '</span></label><button type="button" class="icon-btn sm" data-del="' + i + '" aria-label="지우기">✕</button></li>').join('')
        : '<li class="empty">할 일을 적어보세요. 끝낼 때마다 캐릭터가 축하해줘요.</li>';
      $('todoCount').textContent = '오늘 ' + doneToday() + '개 끝';
      ul.querySelectorAll('input[data-i]').forEach((c) => c.addEventListener('change', () => {
        const t = todos[+c.dataset.i]; if (!t) return;
        t.done = c.checked ? todayKey() : '';
        store('eb_todos', todos);
        if (c.checked) {
          if (me.walker) me.walker.start('cheer', 1.4);
          api.heartsBurst(me, 4);
          const n = doneToday();
          if (n <= 10) api.addHearts(1, '할 일 끝');
          api.emit({ t: 'todo', n });
          if (window.EB_ACH) EB_ACH.bump('todo');
        }
        renderTodos();
      }));
      ul.querySelectorAll('button[data-del]').forEach((b) => b.addEventListener('click', () => { todos.splice(+b.dataset.del, 1); store('eb_todos', todos); renderTodos(); }));
    }
    function bindTodo() {
      const f = $('todoForm'); if (!f || f.dataset.ready) return;
      f.dataset.ready = '1';
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = $('todoInput').value.trim().slice(0, 40); if (!v) return;
        todos.push({ text: v, done: '' }); store('eb_todos', todos);
        $('todoInput').value = '';
        renderTodos();
      });
    }

    // =============== 친구 목록 · 독촉 ===============
    let known = load('eb_known', {}); if (!known || typeof known !== 'object') known = {};
    let myIg = String(load('eb_ig', '') || ''), myTel = String(load('eb_tel', '') || '');
    const cleanIg = (v) => String(v || '').trim().replace(/^@/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30);
    const cleanTel = (v) => String(v || '').replace(/[^0-9+]/g, '').slice(0, 16);
    const NAG_LINES = ['공부 안 하고 뭐 해? 빨리 와!', '보고 싶어, 들어와 ㅠㅠ', '오늘 할 일 다 했어?', '같이 공부하자!', '너 없으니까 심심해'];
    let knownSaveT = 0;
    function rememberPeer(rec, p) {
      const k = known[rec.id] || (known[rec.id] = {});
      const changed = k.name !== rec.name || k.animal !== rec.animal || k.ig !== cleanIg(p.ig) || k.tel !== cleanTel(p.tel);
      k.name = rec.name; k.animal = rec.animal; k.seen = Date.now();
      k.ig = cleanIg(p.ig); k.tel = cleanTel(p.tel);
      const ids = Object.keys(known); if (ids.length > 40) { ids.sort((a, b) => known[a].seen - known[b].seen); delete known[ids[0]]; }
      if (changed || Date.now() - knownSaveT > 5 * 60000) { knownSaveT = Date.now(); store('eb_known', known); }
    }
    const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; };
    function nagText() { const sel = $('nagLine'); const custom = $('nagCustom') && $('nagCustom').value.trim(); return (custom || (sel ? sel.value : NAG_LINES[0])).slice(0, 80); }
    function copyText(t) {
      if (root.eb && root.eb.copyText) { root.eb.copyText(t); return; }
      try { navigator.clipboard.writeText(t); } catch (e) {
        const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove();
      }
    }
    function openOut(url) { if (root.eb && root.eb.openExternal) { root.eb.openExternal(url); return true; } return false; }
    function renderFriends() {
      const ul = $('friendList'); if (!ul) return;
      const sel = $('nagLine'); if (sel && !sel.options.length) sel.innerHTML = NAG_LINES.map((l) => '<option>' + esc(l) + '</option>').join('');
      const ids = Object.keys(known).sort((a, b) => (peers.has(b) - peers.has(a)) || known[b].seen - known[a].seen);
      ul.innerHTML = ids.length ? ids.map((id) => {
        const k = known[id], on = peers.has(id);
        return '<li><span class="av">' + api.avatar(k.animal) + '</span><span class="fi"><b>' + esc(k.name) + '</b><span class="sub">' + (on ? '접속 중' : ago(k.seen) + ' 접속') + '</span></span><span class="fb">' +
          (on ? '<button type="button" class="btn sm" data-nag="' + esc(id) + '">콕 독촉</button>' : '') +
          (k.ig ? '<button type="button" class="btn sm" data-ig="' + esc(id) + '">인스타</button>' : '') +
          (k.tel ? '<button type="button" class="btn sm" data-tel="' + esc(id) + '">문자</button>' : '') +
          (!on && !k.ig && !k.tel ? '<span class="sub">연락처 없음</span>' : '') + '</span></li>';
      }).join('') : '<li class="empty">같은 초대 코드로 접속한 적 있는 친구가 여기 보여요.</li>';
      ul.querySelectorAll('[data-nag]').forEach((b) => b.addEventListener('click', () => sendNag(b.dataset.nag)));
      ul.querySelectorAll('[data-ig]').forEach((b) => b.addEventListener('click', () => {
        const k = known[b.dataset.ig]; const t = nagText() + ' - ' + me.name + ' (Edgebuds)';
        copyText(t); bumpNag();
        if (openOut('https://ig.me/m/' + k.ig)) api.toast('메시지를 복사했어요. 인스타 DM 창에 붙여넣기만 하면 돼요', 3200);
        else api.toast('메시지를 복사했어요. 인스타에서 @' + k.ig + ' DM에 붙여넣으세요', 3600);
      }));
      ul.querySelectorAll('[data-tel]').forEach((b) => b.addEventListener('click', () => {
        const k = known[b.dataset.tel]; const t = nagText() + ' - ' + me.name + ' (Edgebuds)';
        copyText(t); bumpNag();
        if (openOut('sms:' + k.tel + (root.eb && root.eb.platform === 'darwin' ? '&body=' : '?body=') + encodeURIComponent(t))) api.toast('문자 앱을 열었어요. 안 채워져 있으면 붙여넣기 하세요', 3200);
        else api.toast('메시지를 복사했어요. ' + k.tel + ' 번호로 문자에 붙여넣으세요', 3600);
      }));
    }
    let nagCool = 0;
    function bumpNag() { if (window.EB_ACH) EB_ACH.bump('nag'); }
    function sendNag(id) {
      const rec = peers.get(id); if (!rec) return;
      if (Date.now() - nagCool < 8000) { api.toast('조금 있다가 다시 독촉할 수 있어요', 1500); return; }
      nagCool = Date.now();
      const m = nagText();
      api.emit({ t: 'nag', to: id, m });
      bumpNag();
      runPoke(me, rec, esc(m));
      sysLog(rec.name + '님을 독촉했어요: "' + m + '"', true);
    }
    function runPoke(from, to, m) {
      if (!from.walker || !to.walker) return;
      from.walker.runTo(to.walker.x + (from.walker.x < to.walker.x ? -to.walker.width() * 0.7 : to.walker.width() * 0.7), () => {
        bubble(from, m, 3500);
        let n = 0; const iv = setInterval(() => { if (to.walker) to.walker.hit(from.walker.x < to.walker.x ? 1 : -1); if (++n >= 3) clearInterval(iv); }, 380);
      });
      if (from.walker.act === 'run') from.walker.speed = 140;
    }

    // =============== 업적 진행도 ===============
    function renderAch() {
      const ul = $('achList'); const A = window.EB_ACH; if (!ul || !A) return;
      const un = load('eb_unlocked', []) || [];
      const all = Object.keys(S().ANIMALS);
      const open = all.filter((k) => !(S().ANIMALS[k].locked || A.needs(k)) || un.includes(k)).length;
      $('achCount').textContent = open + ' / ' + all.length + ' 모음';
      const next = Object.entries(A.REQ).filter(([k]) => !un.includes(k)).map(([k, [st, n, txt]]) => ({ k, txt, cur: Math.min(A.get(st), n), n }))
        .sort((a, b) => b.cur / b.n - a.cur / a.n).slice(0, 4);
      ul.innerHTML = next.length ? next.map((x) => '<li><span class="av sil">' + api.avatar(x.k) + '</span><span class="fi"><b>' + esc(x.txt) + '</b><span class="bar"><i style="width:' + Math.round(x.cur / x.n * 100) + '%"></i></span></span><em>' + x.cur + '/' + x.n + '</em></li>').join('')
        : '<li class="empty">모든 캐릭터를 모았어요!</li>';
    }

    // =============== 설정 ===============
    function bindSettings() {
      const b = $('eBday'); if (b) b.value = bday;
      const r = $('eRemind'); if (r) r.checked = remindOn;
      const ig = $('eIg'); if (ig) ig.value = myIg;
      const tel = $('eTel'); if (tel) tel.value = myTel;
    }
    function saveSettings() {
      const b = $('eBday');
      if (b) { const v = b.value.trim(); bday = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? v : ''; store('eb_bday', bday); if (v && !bday) api.toast('생일은 12-25처럼 적어주세요', 2000); }
      const r = $('eRemind'); if (r) { remindOn = r.checked; store('eb_remind', remindOn); remindAt = Date.now() + 50 * 60000; }
      const ig = $('eIg'); if (ig) { myIg = cleanIg(ig.value); store('eb_ig', myIg); }
      const tel = $('eTel'); if (tel) { myTel = cleanTel(tel.value); store('eb_tel', myTel); }
      api.setExtra({ bday, ig: myIg, tel: myTel });
      checkBirthdays();
    }
    function onTab(name) {
      if (name === 'doodle') { buildDoodlePad(); renderDoodleTo(); }
      if (name === 'todo') { bindTodo(); renderTodos(); }
      if (name === 'deco') { renderFurniShop(); renderDex(); renderGift(); renderAch(); }
      if (name === 'friends') renderFriends();
    }

    // =============== 받은 이벤트 ===============
    function onEvent(ev) {
      const from = peers.get(ev.from);
      switch (ev.t) {
        case 'follow': {
          if (!from || !from.walker) return true;
          const to = ev.to ? recOf(ev.to) : null;
          from.walker.followLead(to && to.walker ? to.walker : null);
          if (to === me) sysLog(from.name + '님이 나를 따라와요');
          return true;
        }
        case 'stack': {
          if (!from || !from.walker) return true;
          if (!ev.on) {
            if (from.walker.base) from.walker.leaveRide(0, -120);
            else if (from.walker.rider) { const r = from.walker.rider; from.walker.rider = null; r.leaveRide(); }
            from.walker.hop && from.walker.hop(200);
            return true;
          }
          const on = recOf(ev.on); if (!on || !on.walker) return true;
          from.walker.rideOn(on.walker);
          if (on === me) sysLog(from.name + '님이 내 머리 위에 올라탔어요');
          return true;
        }
        case 'gift':
          if (ev.to === me.id && S().ITEMS.gift) { if (from) api.animateThrow(from, me, 'gift'); receiveGift(from, String(ev.item || '')); }
          else { const to = recOf(ev.to); if (from && to) api.animateThrow(from, to, 'gift'); }
          return true;
        case 'doodle': {
          if (!from || !validDoodle(ev.d)) return true;
          if (ev.to !== 'all' && ev.to !== me.id) { showDoodle(from, ev.d); return true; }
          showDoodle(from, ev.d);
          api.pushDoodle(from, ev.d);
          return true;
        }
        case 'nag':
          if (from && ev.to === me.id) {
            const m = String(ev.m || '').slice(0, 80) || '빨리 와!';
            runPoke(from, me, esc(m));
            api.toast(from.name + '님이 독촉해요: ' + m, 4000);
            sysLog(from.name + '님의 독촉: "' + m + '"');
          } else if (from) { const to = peers.get(ev.to); if (to) runPoke(from, to, esc(String(ev.m || '').slice(0, 80))); }
          return true;
        case 'todo':
          if (from) { if (from.walker) from.walker.start('cheer', 1.4); api.heartsBurst(from, 3); sysLog(from.name + '님이 오늘 할 일 ' + Math.min(99, +ev.n || 1) + '개를 끝냈어요'); }
          return true;
      }
      return false;
    }
    function onPresence(rec, p, isNew) {
      rec.extra = rec.extra || {};
      rec.extra.hungry = +p.hungry ? 1 : 0;
      rec.extra.bday = /^\d\d-\d\d$/.test(String(p.bday || '')) ? p.bday : '';
      if (isNew) greet(rec);
      rememberPeer(rec, p);
      checkBirthdays();
    }

    // 시작
    api.setExtra({ bday, hungry: fullness() < 0.25 ? 1 : 0, ig: myIg, tel: myTel });
    renderFloor();
    setTimeout(checkBirthdays, 2000);
    setInterval(checkBirthdays, 10 * 60000);

    return {
      onEvent, onPresence, onItemLand, tryStack, friendPick, startFollowPick, stopFollow, selfSnack, sendGift,
      bindSettings, saveSettings, onTab, doodleSvg, validDoodle, get following() { return !!(me.walker && me.walker.lead); }
    };
  }

  root.EB_EXTRAS2 = { init };
})(typeof window !== 'undefined' ? window : globalThis);
