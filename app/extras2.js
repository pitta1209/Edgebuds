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
      if (window.EB_AWAY && window.EB_AWAY(rec.id)) return true;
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
        if (overX && above && !(window.EB_AWAY && window.EB_AWAY(p.id, true))) {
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
      const fur = Object.entries(S().FURNI).filter(([, f]) => f.price > 0 && !f.legend && f.cat !== 'season').map(([k, f]) => ({ k, label: f.label, price: f.price }));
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
        cells.fill(0); pad.querySelectorAll('i').forEach((x) => { x.style.background = ''; });
        if (api.closeDoodle) api.closeDoodle();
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

    // =============== 우리 방: 가구 · 땅 · 배경 · 놀러 가기 ===============
    let furni = load('eb_furni', {}); if (!furni || typeof furni !== 'object') furni = {};   // { plant: {x:0.3, placed:true} }
    let dex = load('eb_dex', []); if (!Array.isArray(dex)) dex = [];
    let theme = load('eb_theme', null) || { ground: 'none', backdrop: 'none', owned: ['none'] };
    if (!Array.isArray(theme.owned)) theme.owned = ['none'];
    let visiting = null, visitT = 0, shopCat = 'nature', lastSpot = '';
    const backdrop = document.createElement('div'); backdrop.className = 'backdrop'; document.body.insertBefore(backdrop, document.body.firstChild);
    const ground = document.createElement('div'); ground.className = 'ground'; document.body.insertBefore(ground, backdrop.nextSibling);
    const floor = document.createElement('div'); floor.className = 'floor'; document.body.insertBefore(floor, ground.nextSibling);
    const walls = document.createElement('div'); walls.className = 'walls'; document.body.insertBefore(walls, floor.nextSibling);
    const visitBar = document.createElement('div'); visitBar.className = 'visitbar'; visitBar.hidden = true; document.body.appendChild(visitBar);
    const FP = () => S().FURNI_PAL;
    // 같은 가구를 여러 개 가질 수 있어요: 'tree', 'tree~2', 'tree~3' …
    const typeOf = (id) => String(id).split('~')[0];
    const countOf = (k) => Object.keys(furni).filter((id) => typeOf(id) === k).length;
    function newId(k) { if (!furni[k]) return k; let n = 2; while (furni[k + '~' + n]) n++; return k + '~' + n; }
    function grantFurni(k) { furni[newId(k)] = { x: 0.15 + Math.random() * 0.7, placed: false }; store('eb_furni', furni); renderFurniShop(); }
    const roomCode = () => {
      const pl = Object.entries(furni).filter(([id, f]) => f.placed && S().FURNI[typeOf(id)]).slice(0, 40);
      const cust = [...new Set(pl.map(([id]) => typeOf(id)).filter((k) => /^c_/.test(k)))].slice(0, 3).map((k) => k + '=' + encodeURIComponent(S().FURNI[k].label) + '~' + S().FURNI[k].rows.join('/')).join(';');
      return pl.map(([k, f]) => k + ':' + Math.round(f.x * 999) + (f.y != null ? ':' + Math.round(f.y * 999) : '')).join(',') + '|' + theme.ground + '|' + theme.backdrop + '|' + cust;
    };
    function parseRoom(code) {
      const [list, g, b, cust] = String(code || '').split('|');
      const items = {}, ren = {};
      String(cust || '').split(';').forEach((d) => {
        const m = /^(c_[a-z0-9]{1,12})=([^~]{0,60})~([.0-9a-q/]{1,400})$/.exec(d); if (!m) return;
        const rows = m[3].split('/'); if (rows.length > 16 || !rows.every((r) => r.length && r.length <= 16 && r.length === rows[0].length)) return;
        let label = '친구 작품'; try { label = decodeURIComponent(m[2]).slice(0, 12); } catch (e) {}
        const vk = 'v' + m[1]; S().FURNI[vk] = { label, price: 0, cat: 'visit', act: 'look', rows }; ren[m[1]] = vk;
      });
      String(list || '').split(',').forEach((p) => { let [k, x, y] = p.split(':'); const t = typeOf(k); if (ren[t]) k = k.replace(t, ren[t]); if (S().FURNI[typeOf(k)] && +x >= 0 && +x <= 999) items[k] = { x: +x / 999, y: y != null && +y >= 0 && +y <= 999 ? +y / 999 : undefined, placed: true }; });
      return { items, ground: S().GROUNDS[g] ? g : 'none', backdrop: S().BACKDROPS[b] ? b : 'none' };
    }
    function shareRoom() { api.setExtra({ room: roomCode() }); }
    function renderTheme() {
      const t = visiting ? visiting : theme;
      root.EB_BDKEY = t.backdrop;
      // 순무 마을 옵션 (내 방일 때만 업그레이드 반영)
      const vo = theme.vopt || {}, own = (k) => !visiting && theme.owned.includes(k);
      const rows = own('vcrops') && vo.crops !== false && api.farm && api.farm.villageRows ? api.farm.villageRows() : null;
      root.EB_VOPT = { field: vo.field !== false, crops: rows, home: own('vbell') && !!vo.home, party: own('vparty') && vo.party !== false };
      ground.className = 'ground g-' + t.ground; backdrop.className = 'backdrop b-' + t.backdrop;
      const key = t.backdrop + '@' + window.innerWidth + (t.backdrop === 'village' ? JSON.stringify(root.EB_VOPT) : '');
      if (backdrop.dataset.key !== key) { backdrop.dataset.key = key; backdrop.innerHTML = root.EB_SCENE ? root.EB_SCENE(t.backdrop, window.innerWidth) : ''; if (root.EB_CALM) root.EB_CALM(); }
      const gk = t.ground + '@' + window.innerWidth, gs = root.EB_GROUND ? root.EB_GROUND(t.ground, window.innerWidth) : '';
      if (ground.dataset.key !== gk) { ground.dataset.key = gk; ground.innerHTML = gs || ''; }
      if (gs) ground.classList.add('g-svg');
    }
    function renderFloor() {
      floor.innerHTML = ''; walls.innerHTML = '';
      const items = visiting ? visiting.items : furni;
      Object.entries(items).forEach(([id, f]) => {
        const k = typeOf(id), F = S().FURNI[k];
        if (!f.placed || !F) return;
        const el = document.createElement('div');
        el.className = 'furni f-' + k + (F.legend ? ' legend' : '') + (F.myth ? ' myth' : '') + (F.glow ? ' glow' : '');
        el.dataset.k = k; el.dataset.id = id;
        el.title = F.label + (visiting ? '' : ' (끌어서 옮기기 · 두 번 클릭하면 치우기)');
        const up = F.cat === 'wall' || F.cat === 'sky';
        el.innerHTML = S().sprite(F.rows, FP(), up ? 3 : 4);
        // 벽·하늘 장식은 화면 어디든 놓을 수 있어요 (예전 자리는 비슷한 곳으로 옮겨요)
        if (up && !f.free && !visiting) { if (f.y == null) { f.y = 0.08 + Math.random() * 0.4; } else if (F.cat === 'wall') { f.y = Math.max(0.02, Math.min(0.9, 1 - (f.y == null ? 0.5 : f.y) - 0.06)); f.x = f.x < 0.5 ? 0.02 : 0.93; } f.free = true; store('eb_furni', furni); }
        if (up && f.y == null) f.y = 0.1;
        const place = () => {
          if (up) { el.style.left = (f.x * 100) + '%'; el.style.top = (f.y * 100) + '%'; el.style.bottom = 'auto'; el.style.right = 'auto'; }
          else el.style.left = (f.x * 100) + '%';
        };
        if (up) el.classList.add(F.cat === 'wall' ? 'onwall' : 'insky');
        place();
        (up ? walls : floor).appendChild(el);
        if (visiting) return;
        let drag = null;
        el.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; drag = { sx: e.clientX, sy: e.clientY, x0: f.x, y0: f.y }; el.setPointerCapture(e.pointerId); api.dragging(true); });
        el.addEventListener('pointermove', (e) => {
          if (!drag) return;
          if (up) { f.x = Math.max(0, Math.min(0.97, drag.x0 + (e.clientX - drag.sx) / window.innerWidth)); f.y = Math.max(0, Math.min(0.95, drag.y0 + (e.clientY - drag.sy) / window.innerHeight)); }
          else f.x = Math.max(0.01, Math.min(0.96, drag.x0 + (e.clientX - drag.sx) / window.innerWidth));
          place();
        });
        if (F.light) { el.classList.toggle('lit', !!f.light); el.title = F.label + ' (눌러서 불 켜기/끄기 · 끌어서 옮기기 · 두 번 클릭하면 치우기)'; }
        el.addEventListener('pointerup', (e) => {
          const moved = drag && (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 4);
          drag = null; store('eb_furni', furni); api.dragging(false); shareRoom();
          if (F.light && !moved && !visiting) { f.light = !f.light; el.classList.toggle('lit', f.light); store('eb_furni', furni); }
        });
        el.addEventListener('contextmenu', (e) => { e.preventDefault(); putAway(id); });
        el.addEventListener('dblclick', () => { f.placed = false; store('eb_furni', furni); renderFloor(); renderFurniShop(); shareRoom(); api.toast(F.label + '을(를) 치웠어요. 방 탭에서 다시 놓을 수 있어요', 2000); });
      });
      renderTheme();
      if (api.onFloor && !visiting) api.onFloor();
    }
    // 움직이는 가구 (모닥불, 트리 불빛, 분수)
    setInterval(() => {
      floor.querySelectorAll('.furni').forEach((el) => {
        const F = S().FURNI[el.dataset.k]; if (!F || !F.alt) return;
        el.dataset.a = el.dataset.a === '1' ? '0' : '1';
        el.innerHTML = S().sprite(el.dataset.a === '1' ? F.alt : F.rows, FP(), 4);
      });
    }, 380);
    // 캐릭터가 가구로 가서 하는 일
    root.EB_SPOT = (w) => {
      const items = visiting ? visiting.items : furni;
      const placed = Object.entries(items).filter(([id, f]) => f.placed && S().FURNI[typeOf(id)] && !['wall', 'sky'].includes(S().FURNI[typeOf(id)].cat));
      if (!placed.length) return null;
      const [id, f] = placed[Math.floor(Math.random() * placed.length)];
      const k = typeOf(id), F = S().FURNI[k];
      const el = floor.querySelector('[data-id="' + id + '"]');
      const fw = el ? el.offsetWidth : 60, ww = w.width();
      const left = f.x * window.innerWidth, mid = left + fw / 2 - ww / 2;
      const rnd = (a, b) => a + Math.random() * (b - a);
      const side = Math.random() < 0.5 ? -1 : 1, beside = side < 0 ? left - ww - 2 : left + fw + 2;
      const recOfW = (wk) => all().find((x) => x.walker === wk);
      switch (F.act) {
        case 'perch': return { x: mid, act: 'perch', dur: rnd(6, 12) };
        case 'nap': return { x: mid, act: 'nap', dur: rnd(8, 14) };
        case 'warm': return { x: beside, act: 'perch', dur: rnd(6, 10), face: -side };
        case 'study': return { x: beside, act: 'study', dur: rnd(8, 14), face: -side };
        case 'watch': return { x: left + fw + 10, act: 'perch', dur: rnd(8, 14), face: -1 };
        case 'dance': return { x: beside, act: 'dance', dur: rnd(3, 5), face: -side };
        case 'house': return { x: mid, act: 'nap', dur: rnd(6, 12), onStart: (wk) => { const r = recOfW(wk); if (r) r.el.classList.add('inside'); }, onEnd: (wk) => { const r = recOfW(wk); if (r) r.el.classList.remove('inside'); } };
        case 'swing': return { x: mid, act: 'perch', dur: rnd(6, 10), onStart: (wk) => { const r = recOfW(wk); if (r) r.el.classList.add('swinging'); }, onEnd: (wk) => { const r = recOfW(wk); if (r) r.el.classList.remove('swinging'); } };
        case 'slide': return { x: left, act: 'cheer', dur: 1.2, onStart: (wk) => { wk.hop(520); } };
        case 'bounce': return { x: mid, act: 'cheer', dur: 2.5, onStart: (wk) => { wk.hop(620); setTimeout(() => wk.hop && wk.hop(620), 900); } };
        case 'kick': return { x: beside, act: 'cheer', dur: 1, face: -side, onStart: () => { if (visiting) return; f.x = Math.max(0.02, Math.min(0.95, f.x - side * rnd(0.04, 0.1))); const b = floor.querySelector('[data-id="' + id + '"]'); if (b) b.style.left = (f.x * 100) + '%'; store('eb_furni', furni); } };
        case 'fish': return { x: left + fw + 4, act: 'fish', dur: rnd(5, 9), face: -1, onStart: () => { lastSpot = k; },
          onEnd: (wk) => { if (wk === me.walker) caughtFish(); else if (Math.random() < 0.5) { const r = recOfW(wk); if (r) api.bubble(r, '잡았다!', 1400); } } };
        default: return { x: beside, act: 'look', dur: 1.6, face: -side };
      }
    };
    function caughtFish() {
      if (Math.random() < 0.25) { api.bubble(me, '놓쳤다…', 1400); return; }
      // 희귀도별로 뽑기: 흔함 50, 보통 26, 드묾 15, 아주 드묾 7, 전설 2. 신화 물고기는 요정의 샘에서만
      const atSpring = !!(lastSpot && lastSpot === 'spring');
      const W8 = [0, 50, 26, 15, 7, 2, 0.6];
      root.EB_FISHW8 = W8;
      // 1.23: 물고기가 200종이 돼도 등급별 확률 합계는 그대로 (sprites.fishWeight)
      const pool = S().FISH.map((f, i) => [i, S().fishWeight(i, W8, atSpring)]).filter(([, w]) => w > 0);
      const tot = pool.reduce((a, [, w]) => a + w, 0);
      let pick = Math.random() * tot, i = pool[0][0];
      for (const [k, w] of pool) { pick -= w; if (pick <= 0) { i = k; break; } }
      const [name, , , rar] = S().FISH[i];
      api.showIcon(me, S().FISH_SHAPES[S().FISH[i][2]] || S().FISH_ROWS, { f: S().FISH[i][1], g: S().FISH[i][4] || S().FISH[i][1], '3': '#2b2622' }, 2400);
      if (rar >= 4) { api.heartsBurst(me, 10); sysLog((rar >= 5 ? '전설의 물고기' : '아주 드문 물고기') + ' "' + name + '"을(를) 낚았어요!', true); api.addHearts(rar >= 5 ? 15 : 6, '희귀 물고기'); }
      api.bubble(me, name + ' 잡았다!', 2000);
      if (window.EB_ACH) { EB_ACH.bump('fish'); EB_ACH.setMax('dex', dex.includes(i) ? dex.length : dex.length + 1); }
      if (api.unwantItem) api.unwantItem(i);   // 1.26.3: 구해요 하던 물고기를 잡으면 구해요에서 자동으로 빠져요
      if (!dex.includes(i)) { dex.push(i); store('eb_dex', dex); sysLog('도감에 새 물고기: ' + name + ' (' + dex.length + '/' + S().FISH.length + ')', true); api.addHearts(2, '새 물고기'); if (root.EB_CELEB) root.EB_CELEB('🐟 새 물고기! ' + name, '도감 ' + dex.length + ' / ' + S().FISH.length, 'blue', S().fishSprite(i, 4)); }
      const variant = api.aqua ? api.aqua.onCatch(i) : false;
      if (!variant && api.addFish) api.addFish(i);
      renderDex();
    }
    function renderDex() {
      const box = $('dex'); if (!box) return;
      $('dexCount').textContent = dex.length + ' / ' + S().FISH.length;
      box.innerHTML = S().FISH.map(([n, c], i) => '<span class="dx' + (dex.includes(i) ? '' : ' no') + '" title="' + (dex.includes(i) ? n + (api.aqua && api.aqua.record(i) ? ' · 최대 ' + api.aqua.record(i) + 'cm' : '') : n.replace(/ \(.*\)/, '') + ' · 아직 못 잡았어요') + '">' +
        S().fishSprite(i, 3, !dex.includes(i)) + '<em>' + n.replace(/ \(.*\)/, '') + '</em><i class="rar r' + S().FISH[i][3] + '"></i></span>').join('');
      box.querySelectorAll('.dx').forEach((el, i) => { if (!dex.includes(i)) { el.setAttribute('role', 'button'); el.title = S().FISH[i][0].replace(/ \(.*\)/, '') + ' · 아직 못 잡았어요 · 누르면 장터에 구해요 올리기/취소'; if (api.wanting && api.wanting(i)) el.classList.add('wanted'); el.addEventListener('click', () => { if (api.wantItem) { const on = api.wantItem(i); el.classList.toggle('wanted', on); } }); return; } el.setAttribute('role', 'button'); el.tabIndex = 0; el.addEventListener('click', () => api.aqua && api.aqua.dexCard(i)); el.addEventListener('keydown', (e) => { if (e.key === 'Enter') api.aqua && api.aqua.dexCard(i); }); });
    }
    const thisMonth = () => new Date().getMonth() + 1;
    const fprice = (k) => (S().FURNI[k].grow && root.EB_FARM ? root.EB_FARM.plotPrice(countOf(k)) : S().FURNI[k].price);
    function renderFurniShop() {
      const box = $('furniShop'); if (!box) return;
      const cats = $('furniCats');
      if (cats) {
        cats.innerHTML = Object.entries(S().FURNI_CATS).map(([c, l]) => '<button type="button" data-c="' + c + '" aria-pressed="' + (c === shopCat) + '">' + l + '</button>').join('');
        cats.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { shopCat = b.dataset.c; renderFurniShop(); }));
      }
      const placedN = Object.values(furni).filter((f) => f.placed).length;
      if ($('roomCount')) $('roomCount').textContent = '놓은 가구 ' + placedN + ' / 40 · 가진 가구 ' + Object.keys(furni).length + '개';
      const sea = api.season ? api.season() : null;
      const list = Object.entries(S().FURNI).filter(([k, f]) => (f.cat || 'home') === shopCat && (f.cat !== 'season' || f.season === thisMonth() || countOf(k)));
      box.innerHTML = list.length ? list.map(([k, f]) => {
        const n = countOf(k), spare = Object.keys(furni).filter((id) => typeOf(id) === k && !furni[id].placed).length;
        const canBuy = (f.cat !== 'season' || f.season === thisMonth()) && !(f.box && !n);
        const price = f.box ? '상자에서만' : f.cat === 'season' ? f.sp + (sea ? sea.unit : '') : f.cat === 'custom' ? '놓기' : fprice(k) + '하트';
        return '<button type="button" data-k="' + k + '" class="' + (n ? 'on' : 'locked') + (f.legend ? ' legend' : '') + (f.myth ? ' myth' : '') + '"><span class="ic">' + S().sprite(f.rows, FP(), 2) + '</span><span class="nm3">' + S().TIERS_INFO.badge(f.tier, true) + f.label + S().TIERS_INFO.lim(f.limited) + '</span><span class="pr">' + (spare ? '놓기 (남은 ' + spare + '개)' : canBuy ? (n ? (f.box ? '' : '하나 더 · ') : '') + (f.box && n ? '다 놓았어요' : price) : f.box ? '상자에서만' : '기간 끝') + '</span>' + (n ? '<i class="cnt">' + n + '</i>' : '') + '</button>';
      }).join('') : '<p class="sub">이번 달에는 한정 가구가 없어요.</p>';
      box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k, f = S().FURNI[k];
        if (visiting) { api.toast('친구 방 구경 중엔 가구를 바꿀 수 없어요', 1600); return; }
        if (Object.values(furni).filter((x) => x.placed).length >= 40) { api.toast('가구는 40개까지 놓을 수 있어요. 두 번 클릭해서 치워주세요', 2400); return; }
        const spareId = Object.keys(furni).find((id) => typeOf(id) === k && !furni[id].placed);
        if (spareId) { furni[spareId].placed = true; furni[spareId].x = 0.1 + Math.random() * 0.8; }
        else {
          if (f.cat === 'season' && f.season !== thisMonth()) return;
          if (f.cat === 'season') { if (!sea || !sea.spend(f.sp)) { api.toast((sea ? sea.unit : '시즌 포인트') + '가 ' + f.sp + '개 필요해요. 오늘의 미션으로 모아요', 2400); return; } }
          else if (f.box) { api.toast(f.label.replace(/ \(상자\)/, '') + '은(는) 상자에서만 나와요. 장터 → 상자에서 열어 보세요', 2200); return; }
          else if (f.grow && countOf(k) >= 8) { api.toast('텃밭은 8칸까지 늘릴 수 있어요', 1800); return; }
          else if (!api.spendHearts(fprice(k))) { api.toast('하트가 ' + fprice(k) + '개 필요해요', 1600); return; }
          furni[newId(k)] = { x: 0.1 + Math.random() * 0.8, placed: true };
          api.toast(f.label + '을(를) 놓았어요. 끌어서 옮기고, 두 번 클릭하면 치워요', 2400);
          if (f.myth) { api.heartsBurst(me, 20); api.sfx && api.sfx('unlock'); sysLog('신화 가구 "' + f.label + '"이(가) 방에 피어났어요!', true); }
          if (f.legend) { api.heartsBurst(me, 14); api.sfx && api.sfx('unlock'); sysLog('전설 가구 "' + f.label + '"을(를) 손에 넣었어요!', true); }
        }
        store('eb_furni', furni);
        renderFloor(); renderFurniShop(); shareRoom();
      }));
      renderThemeShop();
      renderPlaced();
    }
    function putAway(id) {
      const f = furni[id]; if (!f) return;
      f.placed = false; store('eb_furni', furni); renderFloor(); renderFurniShop(); shareRoom();
      api.toast(S().FURNI[typeOf(id)].label + '을(를) 회수했어요. 버튼을 누르면 다시 놓여요', 2000);
    }
    function renderPlaced() {
      const box = $('placedList'); if (!box) return;
      const ids = Object.keys(furni).filter((id) => furni[id].placed && S().FURNI[typeOf(id)]).sort((a, b) => furni[a].x - furni[b].x);
      box.innerHTML = ids.length ? ids.map((id) => '<button type="button" data-id="' + esc(id) + '" title="회수하기">' + S().sprite(S().FURNI[typeOf(id)].rows, FP(), 1.5) + '<span>' + S().FURNI[typeOf(id)].label + '</span><b aria-hidden="true">✕</b></button>').join('') + '<button type="button" class="all" id="putAll">전부 회수</button>'
        : '<p class="sub">아직 놓인 가구가 없어요.</p>';
      box.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => putAway(b.dataset.id)));
      const all = $('putAll'); if (all) all.addEventListener('click', () => { Object.values(furni).forEach((f) => { f.placed = false; }); store('eb_furni', furni); renderFloor(); renderFurniShop(); shareRoom(); api.toast('가구를 전부 회수했어요', 1600); });
    }
    // 마을 종소리 (딩—동)
    function ringBell() {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)(), now = ac.currentTime;
        [[659, 0], [523, 0.45]].forEach(([f, d]) => { [1, 2.76, 5.4].forEach((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, now + d); g.gain.exponentialRampToValueAtTime(0.18 / (i + 1), now + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + d + 2.2); o.connect(g).connect(ac.destination); o.start(now + d); o.stop(now + d + 2.3); }); });
        setTimeout(() => ac.close(), 3500);
      } catch (e) { /* 무시 */ }
    }
    // 내 텃밭이 자라면 마을 밭도 따라 바뀌어요
    setInterval(() => { if (root.EB_BDKEY === 'village' && theme.owned.includes('vcrops')) renderTheme(); }, 60000);
    function renderThemeShop() {
      const draw = (id, map, key) => {
        const box = $(id); if (!box) return;
        box.innerHTML = Object.entries(map).filter(([k]) => k !== 'xmas' || theme.owned.includes(k + key)).map(([k, [l, price]]) => {
          const has = theme.owned.includes(k + key) || k === 'none', on = theme[key] === k;
          return '<button type="button" data-k="' + k + '" class="chip' + (on ? ' on' : '') + (map[k][2] === 4 ? ' legend' : '') + (map[k][2] === 5 ? ' myth' : '') + '" aria-pressed="' + on + '">' + (k !== 'none' ? S().TIERS_INFO.badge(map[k][2] || 0, true) : '') + l + (map[k][3] ? ' ' + S().TIERS_INFO.lim(map[k][3]) : '') + (has ? '' : ' · ' + price) + '</button>';
        }).join('');
        box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
          const k = b.dataset.k, price = map[k][1];
          if (visiting) return;
          if (k !== 'none' && !theme.owned.includes(k + key)) { if (!api.spendHearts(price)) { api.toast('하트가 ' + price + '개 필요해요', 1600); return; } theme.owned.push(k + key); }
          theme[key] = k; store('eb_theme', theme); renderTheme(); renderThemeShop(); shareRoom();
        }));
      };
      draw('groundShop', S().GROUNDS, 'ground');
      draw('backdropShop', S().BACKDROPS, 'backdrop');
      // 순무 마을 꾸미기·업그레이드
      const vb = $('villageBox'), vf = $('villageOpts');
      if (vb && vf) {
        const has = theme.owned.includes('villagebackdrop');
        vf.hidden = !has;
        if (has) {
          const vo = theme.vopt || (theme.vopt = {});
          const UP = [['vcrops', '🥕 내 밭 작물이 마을 밭에', 5000, 'crops'], ['vbell', '🔔 마을 종 (울리면 다들 집으로)', 5000, 'home'], ['vparty', '🎆 화려한 파티 (불꽃놀이 · 12마리)', 10000, 'party']];
          let h = '<button type="button" class="chip' + (vo.field !== false ? ' on' : '') + '" data-v="field">🌾 밭 ' + (vo.field !== false ? '보이기' : '숨기기') + '</button>';
          UP.forEach(([k, l, price, o]) => {
            const got = theme.owned.includes(k);
            if (!got) h += '<button type="button" class="chip myth" data-buy="' + k + '" data-p="' + price + '">' + l + ' · ' + price.toLocaleString() + '</button>';
            else if (o === 'home') h += '<button type="button" class="chip on" data-v="home">' + (vo.home ? '🔔 종 울리기 (다들 나와요)' : '🔔 종 울리기 (다들 집으로)') + '</button>';
            else h += '<button type="button" class="chip' + (vo[o] !== false ? ' on' : '') + '" data-v="' + o + '">' + l.split(' (')[0] + (vo[o] !== false ? ' 켜짐' : ' 꺼짐') + '</button>';
          });
          vb.innerHTML = h;
          vb.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
            const p = +b.dataset.p; if (!api.spendHearts(p)) { api.toast('하트가 ' + p.toLocaleString() + '개 필요해요', 1600); return; }
            theme.owned.push(b.dataset.buy); store('eb_theme', theme); api.sfx && api.sfx('unlock'); renderTheme(); renderThemeShop();
          }));
          vb.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => {
            const o = b.dataset.v;
            if (o === 'home') { vo.home = !vo.home; ringBell(); }
            else vo[o] = vo[o] === false;
            store('eb_theme', theme); renderTheme(); renderThemeShop();
          }));
        }
      }
      const bt = $('bgmToggle');
      if (bt && window.EB_AMB) {
        const paint = () => { const on = EB_AMB.isOn(); bt.textContent = on ? '🔊 켜짐' : '🔇 꺼짐'; bt.classList.toggle('on', on); bt.setAttribute('aria-pressed', String(on)); const e = $('eAmb'); if (e) e.checked = on; };
        if (!bt.dataset.wired) { bt.dataset.wired = '1'; bt.addEventListener('click', () => { EB_AMB.set(!EB_AMB.isOn()); paint(); }); }
        paint();
      }
    }
    window.addEventListener('resize', () => renderTheme());
    function visitRoom(rec) {
      const code = rec && rec.extra && rec.extra.room;
      if (!code) { api.toast((rec ? rec.name : '친구') + '님 방에 아직 가구가 없어요', 1800); return; }
      visiting = parseRoom(code); visiting.name = rec.name;
      visitBar.innerHTML = '<b>' + esc(rec.name) + '님 방 구경 중</b><button type="button" class="btn sm">우리 방으로 돌아가기</button>';
      visitBar.hidden = false;
      visitBar.querySelector('button').addEventListener('click', leaveRoom);
      clearTimeout(visitT); visitT = setTimeout(leaveRoom, 90000);
      renderFloor(); setTimeout(shareRoom, 1500);
      api.toast(rec.name + '님 방에 놀러 왔어요. 캐릭터들도 이 방 가구를 써요', 2600);
    }
    function leaveRoom() { visiting = null; visitBar.hidden = true; clearTimeout(visitT); renderFloor(); }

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
    const TODO_MIN_AGE = 10 * 60000, TODO_DAILY = 5; let lastTodoPing = 0;
    todos.forEach((t) => { if (!t.at) t.at = 0; if (t.done && !t.paid) t.paid = t.done; });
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
          // 보상은 할 일마다 딱 한 번, 적은 지 10분이 지난 것만, 하루 5개까지
          const age = Date.now() - (+t.at || 0), paid = todos.filter((x) => x.paid === todayKey()).length;
          if (t.paid) { /* 이미 보상 받은 할 일 */ }
          else if (age < TODO_MIN_AGE) api.toast('적은 지 10분이 안 된 할 일은 보상이 없어요 (악용 방지)', 2400);
          else if (paid >= TODO_DAILY) { t.paid = todayKey(); api.toast('오늘 할 일 보상은 다 받았어요 (하루 ' + TODO_DAILY + '개)', 2000); }
          else {
            t.paid = todayKey();
            api.heartsBurst(me, 4);
            api.addHearts(1, '할 일 끝');
            if (window.EB_ACH) EB_ACH.bump('todo');
            if (Date.now() - lastTodoPing > 3 * 60000) { lastTodoPing = Date.now(); api.emit({ t: 'todo', n: paid + 1 }); }
          }
          store('eb_todos', todos);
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
        if (v.replace(/\s/g, '').length < 2) { api.toast('할 일을 조금 더 구체적으로 적어주세요', 1800); return; }
        if (todos.some((t) => !t.done && t.text === v)) { api.toast('같은 할 일이 이미 있어요', 1600); return; }
        if (todos.filter((t) => !t.done).length >= 20) { api.toast('남은 할 일은 20개까지 적을 수 있어요', 1800); return; }
        todos.push({ text: v, done: '', at: Date.now() }); store('eb_todos', todos);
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
      if (api.offlineRecs) api.offlineRecs().forEach((r) => { if (!known[r.id] && r.id !== me.id) known[r.id] = { name: r.name, animal: r.animal, seen: Date.now() - 1 }; });
      const ids = Object.keys(known).sort((a, b) => (peers.has(b) - peers.has(a)) || known[b].seen - known[a].seen);
      ul.innerHTML = ids.length ? ids.map((id) => {
        const k = known[id], on = peers.has(id);
        const cr = !on && api.cardRec ? api.cardRec(id) : null, can = on || !!cr;
        return '<li data-id="' + esc(id) + '"' + (on ? '' : ' class="off"') + '><button type="button" class="fprof" data-prof="' + esc(id) + '" title="' + (can ? '프로필 보기' : '접속하면 프로필을 볼 수 있어요') + '"' + (can ? '' : ' disabled') + '><span class="av">' + api.avatar(k.animal) + '</span><span class="fi"><b>' + esc(k.name) + '</b><span class="sub">' + (api.presenceText && api.presenceText(id) ? api.presenceText(id) : on ? '접속 중 · 프로필 보기' : ago(k.seen) + ' 접속') + '</span></span></button><span class="fb">' +
          (on ? '<button type="button" class="btn sm" data-nag="' + esc(id) + '">콕 독촉</button>' : '') +
          (on && peers.get(id).extra && peers.get(id).extra.room ? '<button type="button" class="btn sm" data-visit="' + esc(id) + '">방 구경</button>' : '') +
          (k.ig ? '<button type="button" class="btn sm" data-ig="' + esc(id) + '">인스타</button>' : '') +
          (k.tel ? '<button type="button" class="btn sm" data-tel="' + esc(id) + '">문자</button>' : '') +
          (!on && !k.ig && !k.tel ? '<span class="sub">연락처 없음</span>' : '') + '</span></li>';
      }).join('') : '<li class="empty">같은 초대 코드로 접속한 적 있는 친구가 여기 보여요.</li>';
      ul.querySelectorAll('[data-nag]').forEach((b) => b.addEventListener('click', () => sendNag(b.dataset.nag)));
      ul.querySelectorAll('[data-prof]').forEach((b) => b.addEventListener('click', () => { const r = peers.get(b.dataset.prof) || (api.cardRec && api.cardRec(b.dataset.prof)); if (r && api.profile) api.profile(r); }));
      ul.querySelectorAll('[data-visit]').forEach((b) => b.addEventListener('click', () => visitRoom(peers.get(b.dataset.visit))));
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
      if (window.EB_AWAY && window.EB_AWAY(id)) return;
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
      if (name === 'deco') { renderGift(); renderAch(); }
      if (name === 'room') { renderFurniShop(); renderDex(); }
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
      rec.extra.room = typeof p.room === "string" ? p.room.slice(0, 900) : "";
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

    // 1.24: 친구한테 산 물고기도 도감에 등록 (새 물고기 하트는 낚았을 때만)
    function dexAdd(i, how) { i = +i; if (!S().FISH[i]) return false; dex = load('eb_dex', []) || []; if (dex.includes(i)) return false; dex.push(i); store('eb_dex', dex); const name = S().FISH[i][0].replace(/ \(.*\)/, ''); sysLog('도감에 새 물고기: ' + name + ' (' + dex.length + '/' + S().FISH.length + ')' + (how ? ' · ' + how : ''), true); if (window.EB_ACH) EB_ACH.setMax('dex', dex.length); if (root.EB_CELEB) root.EB_CELEB('🐟 도감 등록! ' + name, (how || '') + ' · 도감 ' + dex.length + ' / ' + S().FISH.length, 'blue', S().fishSprite(i, 4)); return true; }
    return {
      dexAdd,
      hasBackdrop: (k) => theme.owned.includes(k + 'backdrop'), grantBackdrop: (k) => { if (!theme.owned.includes(k + 'backdrop')) { theme.owned.push(k + 'backdrop'); store('eb_theme', theme); renderThemeShop(); } },
      visitRoom, grantFurni, furniIds: (k) => Object.keys(furni).filter((id) => typeOf(id) === k), placeFurni: (k) => { furni[newId(k)] = { x: 0.1 + Math.random() * 0.8, placed: true }; store('eb_furni', furni); renderFloor(); renderFurniShop(); shareRoom(); }, refreshRoom: () => { renderFloor(); renderFurniShop(); shareRoom(); }, onEvent, onPresence, onItemLand, tryStack, friendPick, startFollowPick, stopFollow, selfSnack, sendGift,
      bindSettings, saveSettings, onTab, doodleSvg, validDoodle, get following() { return !!(me.walker && me.walker.lead); }
    };
  }

  root.EB_EXTRAS2 = { init };
})(typeof window !== 'undefined' ? window : globalThis);
