// 용의 성역: 정오와 자정에 큰 검은 용이 하늘에서 날아와 잔디밭에 앉았다가 떠나요.
// 쓰다듬으면 눈을 감고 좋아해요 (방문마다 처음 한 번은 하트 30개).
// 그림은 tools/blackdragon2.py 로 그린 픽셀아트 PNG예요 (배경과 같은 2배로 보여줘요).
(function (root) {
  const SC = 2, SIT_MS = 180000, CRUISE_MS = 5000, IN_MS = 8000, OUT_MS = 6000;
  const FR = ['sil-up', 'sil-mid', 'sil-down', 'sil-mid2', 'sit1', 'sit2', 'blink', 'happy', 'land', 'hover-1', 'hover-2', 'hover-3', 'fly-up', 'fly-mid', 'fly-down', 'fly-mid2'];
  const FLY = ['fly-up', 'fly-mid', 'fly-down', 'fly-mid2'];
  root.EB_BIGDRAGON = {
    init(api) {
      const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
      const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 무시 */ } };
      const snd = (k) => { if (api.sfx) api.sfx(k); };
      // 그림 미리 불러오기 + 클릭 판정용 알파
      const IMG = {}, ALPHA = {};
      FR.forEach((k) => {
        const im = new Image(); im.src = 'dragon-' + k + '.png'; IMG[k] = im;
        im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); ALPHA[k] = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; } catch (e) { /* 무시 */ } };
      });
      let D = null; // 지금 와 있는 용
      const on = () => load('eb_bigdragon_on', true) !== false;
      const bdKey = () => root.EB_BDKEY || '';

      function frame(k) { if (!D || D.k === k) return; D.k = k; D.img.src = IMG[k].src; if (k.startsWith('fly-')) D.sil.src = IMG['sil-' + k.slice(4)].src; else D.sil.removeAttribute('src'); D.cw = (IMG[k].naturalWidth || 119) * SC; D.img.style.width = D.cw + 'px'; D.el.style.width = D.cw + 'px'; }
      function place(x, y, flip, sc, rot) {
        D.x = x; D.y = y;
        D.el.style.transform = 'translate(' + Math.round(x - (D.cw || D.w) / 2) + 'px,' + Math.round(-y) + 'px) scale(' + (flip ? -sc : sc) + ',' + sc + ')' + (rot ? ' rotate(' + rot.toFixed(1) + 'deg)' : '');
      }
      // 그림마다 몸통 중심이 아래에서 얼마나 떨어져 있는지 (그림 픽셀) — 프레임이 바뀌어도 몸이 튀지 않게
      const BODY_Y = { fly: 61, land: 47, hover: 71 };
      const by = (k) => (k.startsWith('fly') ? BODY_Y.fly : k.startsWith('hover') ? BODY_Y.hover : BODY_Y.land);
      const HOV = ['hover-1', 'hover-2', 'hover-3', 'hover-2'];
      let lastT = 0;
      function visit(force) {
        if (D) return;
        if (!force && (!on() || bdKey() !== 'dragon')) return;
        const el = document.createElement('div'); el.className = 'bigdragon';
        const img = document.createElement('img'); img.alt = '검은 용'; img.draggable = false;
        el.appendChild(img);
        const sil = document.createElement('img'); sil.className = 'bdsil'; sil.alt = ''; sil.draggable = false; el.appendChild(sil);
        const sh = document.createElement('div'); sh.className = 'bdshadow'; el.appendChild(sh);
        // 캐릭터들보다 뒤에 그려지게 (캐릭터가 용 앞에 설 수 있어요)
        const firstPal = document.querySelector('.pal');
        if (firstPal) firstPal.parentNode.insertBefore(el, firstPal); else document.body.appendChild(el);
        const w = 119 * SC, vw = window.innerWidth;
        // 내 캐릭터가 없는 쪽에서 나타나, 화면 가운데 쪽으로 캐릭터를 바라보며 내려와요
        const mw = api.me && api.me.walker;
        const meX = mw ? mw.x : vw * 0.75;
        const dir = meX > vw / 2 ? 1 : -1;                 // 1이면 오른쪽을 봐요 (왼쪽에서 와요)
        const land = Math.round(dir === 1 ? vw * (0.24 + Math.random() * 0.16) : vw * (0.6 + Math.random() * 0.16));
        D = { el, img, sil, sh, k: '', t0: performance.now(), land, w, from: { x: dir === 1 ? -80 : vw + 80, y: 200 }, phase: 'cruise', dir, flip: dir === -1, pet: 0, rewarded: false, mood: 0, raf: 0 };
        el.addEventListener('click', petIt);
        D.raf = requestAnimationFrame(tick);
      }
      function leave() {
        if (!D || D.phase === 'out') return;
        if (D.phase === 'sit' && !asleep()) bye();
        D.phase = 'out'; D.t0 = performance.now(); frame('land'); snd('jump');
      }
      const asleep = () => { const w = myW(); return !!(w && (w.away || w.act === 'nap')); };
      // ---- 캐릭터와 상호작용 ----
      const pals = () => (api.pals ? api.pals() : [api.me]).filter((r) => r && r.walker);
      const myW = () => (api.me && api.me.walker) || null;
      // 1) 내려앉으면 모두 깜짝! 2) 내 캐릭터는 용 앞으로 걸어가 구경해요
      function react() {
        pals().forEach((r, i) => setTimeout(() => { if (!D) return; api.bubble(r, '!', 1400); r.walker.hop(380); }, i * 120));
        setTimeout(() => {
          const w = myW(); if (!D || !w) return;
          const tx = Math.max(40, Math.min(window.innerWidth - 40, D.land + D.dir * (D.cw || 238) * 0.62));
          w.runTo(tx, () => {
            if (!D) return; w.dir = -D.dir;
            // 노말 순무는 용 앞에서 콩콩 뛰며 녹용 자랑
            if (api.me.animal === 'sunmu' && w.skin === 'fawn') {
              w.hop(420); setTimeout(() => { if (w.mode === 'ground') w.hop(420); }, 520);
              api.bubble(api.me, '내 녹용 머찌지?', 2600);
              const b = api.me.el && api.me.el.querySelector('.body');
              if (b) { b.classList.remove('antlerwag'); void b.offsetWidth; b.classList.add('antlerwag'); setTimeout(() => b.classList.remove('antlerwag'), 1700); }
              setTimeout(() => { if (D && D.phase === 'sit') { D.mood = performance.now() + 1800; } }, 1400);
            } else { w.emote('happy'); api.bubble(api.me, '우와…', 1800); }
          });
        }, 1500);
      }
      function bye() { const w = myW(); if (w) { w.emote('love'); api.bubble(api.me, '잘 가!', 1800); } }
      // 3) 내 캐릭터를 끌어다 용 근처에 놓으면 고개 숙여 반겨요
      let wasHeld = false;
      function watchDrop() {
        const w = myW(); if (!w || !D || D.phase !== 'sit') { wasHeld = false; return; }
        const held = w.mode === 'held';
        if (wasHeld && !held && Math.abs(w.x - D.land) < (D.cw || 238) * 0.6) greet(w);
        wasHeld = held;
      }
      function greet(w) {
        D.mood = performance.now() + 3000; frame('happy'); snd('ding');
        const r = D.el.getBoundingClientRect();
        hearts(r.left + r.width * 0.3, r.top + r.height * 0.25, 6);
        setTimeout(() => { if (w.mode === 'ground') w.emote('happy'); }, 600);
        api.bubble(api.me, '헤헤', 1500);
        reward('내 캐릭터를 반겨줬어요');
      }
      function hearts(cx, cy, n) {
        const r = D.el.getBoundingClientRect();
        for (let i = 0; i < n; i++) {
          const h = document.createElement('i'); h.className = 'bdheart'; h.textContent = '♥';
          h.style.left = ((D.flip ? r.right - cx : cx - r.left) * D.cw / r.width + (Math.random() - 0.5) * 34) + 'px'; h.style.top = ((cy - r.top) * D.cw / r.width) + 'px';
          h.style.animationDelay = (i * 0.12) + 's'; D.el.appendChild(h); setTimeout(() => h.remove(), 1700);
        }
      }
      // 입 위치 (화면 좌표)
      function mouth() {
        const r = D.img.getBoundingClientRect();
        return { x: D.flip ? r.left + r.width * 0.12 : r.right - r.width * 0.12, y: r.top + r.height * 0.2 };
      }
      function pose(k, ms) { D.poseK = k; D.poseUntil = performance.now() + ms; frame(k); }
      // 순무가 메테오를 부르면 용도 하늘로 불덩이를 쏘아 올려 한 번 더 떨어뜨려요
      function meteorToo(fire) {
        if (!D || D.phase !== 'sit') return false;
        pose('land', 1100); snd('jump');
        const m = mouth(), b = document.createElement('i'); b.className = 'bdfire';
        b.style.left = m.x + 'px'; b.style.top = m.y + 'px'; document.body.appendChild(b);
        requestAnimationFrame(() => { b.style.transform = 'translate(' + (D.flip ? -60 : 60) + 'px,' + (-(m.y + 80)) + 'px) scale(1.6)'; b.style.opacity = '0.9'; });
        setTimeout(() => b.remove(), 800);
        setTimeout(fire, 1100);
        return true;
      }
      // 눈덩이·돌을 던지면 용이 날개로 쳐내요
      function swatPoint() {
        if (!D || D.phase !== 'sit') return null;
        const r = D.img.getBoundingClientRect();
        return { x: D.flip ? r.left + r.width * 0.3 : r.right - r.width * 0.3, y: r.top + r.height * 0.35,
          hit: () => { if (!D) return; pose('land', 650); snd('hit'); const h = document.createElement('i'); h.className = 'bdswat'; h.textContent = '탁!'; const q = mouth(); h.style.left = q.x + 'px'; h.style.top = (q.y + 30) + 'px'; document.body.appendChild(h); setTimeout(() => h.remove(), 900); } };
      }
      root.EB_DRAGON_SWAT = swatPoint;
      // 5) 친구에게도 알려요 (방문마다 한 번)
      function reward(why) {
        if (!D.rewarded) {
          D.rewarded = true; api.addHearts(30, '검은 용'); api.toast('검은 용이 ' + why + '. 하트 30개를 받았어요!', 2600);
          api.emit({ t: 'bdpet' });
        }
      }
      const seenPet = {};
      function onEvent(ev, rec) {
        if (ev.t !== 'bdpet' || !rec) return;
        const k = rec.id + '@' + new Date().toDateString() + new Date().getHours();
        if (seenPet[k]) return; seenPet[k] = 1;
        api.sysLog(rec.name + '님이 검은 용을 쓰다듬었어요 🐉');
        if (rec.walker) api.bubble(rec, '용이다!', 1600);
      }
      function gone() { if (!D) return; cancelAnimationFrame(D.raf); D.el.remove(); D = null; }
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      function tick(now) {
        if (!D) return;
        const t = Math.max(0, now - D.t0);
        if (D.phase === 'cruise') {
          // 배경의 먼 용들처럼 하늘을 가로질러 날다가… (실루엣, 배경 용보다 조금 커요)
          const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
          const p = Math.min(1, t / CRUISE_MS);
          // 처음엔 배경의 다른 용들과 똑같이: 같은 크기·같은 색, 날개를 위아래로 탁탁 (1.1초)
          D.fp = (D.fp || 0) + dt / 0.55;
          frame(p < 0.6 ? (Math.floor(D.fp) % 2 ? 'fly-down' : 'fly-up') : FLY[Math.floor(D.fp * 2) % 4]);
          const cx_ = D.from.x + (D.land - D.dir * 340 - D.from.x) * (p * (2 - p)), x = cx_, yc = D.from.y + Math.sin(p * Math.PI * 2) * 8;
          const sc = 0.2 + 0.2 * p * p;
          D.sil.style.opacity = '0.9'; D.img.style.opacity = '0';
          place(x, yc - BODY_Y.fly * SC * sc, D.flip, sc, Math.sin(p * Math.PI * 2) * 2);
          if (p >= 1) { D.phase = 'in'; D.t0 = now; D.from = { x, y: yc }; }
          D.raf = requestAnimationFrame(tick); return;
        }
        if (D.phase === 'in') {
          // 무리에서 빠져나와 바라보는 방향(앞)으로 비스듬히 미끄러져 내려와요
          // → 착지 직전엔 몸을 빳빳이 세우고 날개를 크게 휘저어 브레이크를 걸며 제자리에서 버티다가 → 사뿐히 내려앉아요
          const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
          const p = Math.min(1, t / IN_MS);
          const G1 = 0.62, G2 = 0.92;               // 활공 끝, 정지비행 끝
          const hovH = 150;                          // 정지비행을 시작하는 몸 높이(px)
          const xh = D.land - D.dir * 50;                    // 브레이크 거는 지점
          let x, yc, sc, k, pitch = 0;
          if (p < G1) {
            const q = p / G1, e = 1 - Math.pow(1 - q, 1.4);
            x = D.from.x + (xh - D.from.x) * e; yc = D.from.y + (hovH - D.from.y) * e;
            sc = 0.4 + 0.6 * Math.pow(q, 1.3);
            const glide = q > 0.3 && q < 0.75 && Math.sin(t / 650) > -0.3;
            D.fp = (D.fp || 0) + dt / ((glide ? 0.9 : 0.24) / 4);
            k = glide ? 'fly-mid' : FLY[Math.floor(D.fp) % 4];
            pitch = 10 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2) * (1 - q * 0.6);
          } else if (p < G2) {
            const q = (p - G1) / (G2 - G1), e = q * (2 - q);
            x = xh + (D.land - xh) * e; yc = hovH + (BODY_Y.hover * SC + 6 - hovH) * (q * q);
            sc = 1;
            D.hp = (D.hp || 0) + dt / (0.52 / 4);    // 크고 힘찬 날갯짓
            k = HOV[Math.floor(D.hp) % 4];
            yc += Math.sin(D.hp * Math.PI / 2) * 6 * (1 - q);   // 날갯짓에 맞춰 몸이 들썩여요
            if (q < 0.06 && D.k && !D.k.startsWith('hover')) snd('jump');
          } else {
            const q = (p - G2) / (1 - G2);
            x = D.land; sc = 1; k = 'land';
            yc = BODY_Y.land * SC + (1 - q) * 10;
          }
          frame(k);
          const off = by(k) * SC * sc;
          place(x, Math.max(0, yc - off), D.flip, sc, pitch);
          // …무리에서 빠져나와 이쪽으로 다가오며 실루엣이 점점 또렷한 모습으로 바뀌어요
          const reveal = Math.min(1, p / 0.45);
          D.img.style.opacity = reveal.toFixed(2); D.sil.style.opacity = (0.9 * (1 - reveal)).toFixed(2);
          D.sh.style.opacity = String(Math.max(0, Math.min(0.5, (p - 0.5) * 1.2)));
          if (p >= 1) {
            D.phase = 'sit'; D.t0 = now; D.img.style.opacity = '1'; D.sil.style.opacity = '0'; snd('drop'); puff(); puff();
            react();
          }
        } else if (D.phase === 'sit') {
          if (now < (D.poseUntil || 0)) frame(D.poseK);
          else if (now < D.mood) frame('happy');
          else frame(Math.random() < 0.004 ? 'blink' : (Math.floor(t / 1400) % 2 ? 'sit2' : 'sit1'));
          if (D.k === 'blink') D.mood = now + 160;
          place(D.land, 0, D.flip, 1);
          watchDrop();
          if (t > SIT_MS) leave();
        } else {
          const p = Math.min(1, t / OUT_MS), e = p * p;
          const x = D.land + ((D.dir === 1 ? -260 : window.innerWidth + 260) - D.land) * e, y = e * window.innerHeight * 0.8 + Math.sin(p * Math.PI) * 30;
          const k = p < 0.12 ? 'land' : FLY[Math.floor(t / 120) % 4]; frame(k);
          const sc = 1 - 0.4 * e;
          place(x, Math.max(0, BODY_Y.land * SC + y - (k === 'land' ? BODY_Y.land : BODY_Y.fly) * SC * sc), !D.flip, sc);
          D.sh.style.opacity = String(0.5 * (1 - e * 3));
          if (p >= 1) { gone(); return; }
        }
        D.raf = requestAnimationFrame(tick);
      }
      function puff() {
        for (let i = 0; i < 10; i++) {
          const s = document.createElement('i'); s.className = 'bdpuff';
          s.style.left = (D.w * (0.2 + Math.random() * 0.6)) + 'px'; s.style.setProperty('--dx', ((Math.random() - 0.5) * 90) + 'px');
          D.el.appendChild(s); setTimeout(() => s.remove(), 900);
        }
      }
      function petIt(e) {
        if (!D || D.phase !== 'sit') return;
        D.pet++; D.mood = performance.now() + 2600; frame('happy'); snd('ding');
        const r = D.el.getBoundingClientRect();
        for (let i = 0; i < 4; i++) {
          const h = document.createElement('i'); h.className = 'bdheart'; h.textContent = '♥';
          h.style.left = ((D.flip ? r.right - e.clientX : e.clientX - r.left) * D.cw / r.width + (Math.random() - 0.5) * 30) + 'px'; h.style.top = ((e.clientY - r.top) * D.w / r.width) + 'px';
          h.style.animationDelay = (i * 0.12) + 's'; D.el.appendChild(h); setTimeout(() => h.remove(), 1600);
        }
        if (!D.rewarded) reward('눈을 감고 좋아해요');
        else if (D.pet === 6) api.toast('용이 낮게 그르렁거려요…', 1800);
      }
      // 클릭 판정: 그림이 있는 픽셀 위에서만 잡혀요 (나머지는 뒤로 통과)
      root.EB_DRAGON_HIT = (e) => {
        if (!D || !D.k || !ALPHA[D.k]) return false;
        const r = D.img.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return false;
        const A = ALPHA[D.k]; let fx = (e.clientX - r.left) / r.width; if (D.flip) fx = 1 - fx; // 좌우 뒤집힘
        const px = Math.floor(fx * A.w), py = Math.floor((e.clientY - r.top) / r.height * A.h);
        return A.d[(py * A.w + px) * 4 + 3] > 0;
      };
      // 정오·자정 확인 (첫 3분 안에 켜져 있으면 와요)
      function check() {
        const d = new Date(), h = d.getHours();
        if ((h !== 0 && h !== 12) || d.getMinutes() >= 3) return;
        const key = d.toDateString() + '@' + h;
        if (load('eb_bigdragon_last', '') === key) return;
        if (!on() || bdKey() !== 'dragon') return;
        store('eb_bigdragon_last', key); visit();
      }
      setInterval(check, 15000); setTimeout(check, 3000);
      root.EB_DRAGON_VISIT = () => visit(true);
      root.EB_DRAGON_GREET = () => { if (D && D.phase === 'sit' && myW()) greet(myW()); };
      return { visit: () => visit(true), leave, onEvent, meteorToo, isHere: () => !!D, setOn: (v) => { store('eb_bigdragon_on', !!v); if (!v) leave(); }, isOn: on };
    }
  };
})(window);
