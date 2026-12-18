// 캐릭터 움직임과 간단한 물리.
// - 바닥: 걷기, 쉬기, 깡총, 두리번, 춤, 한 바퀴, 낮잠, 만세 중에서 골라서 해요
// - 공중: 중력, 공기 저항, 바닥·천장·벽 튕김, 던진 속도만큼 날아가며 빙글빙글
// - 벽: 화면 옆으로 세게 던지거나 옆에 놓으면 벽에 매달려서 오르락내리락
(function (root) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const G = 1900;            // 중력 px/s²
  const AIR = 0.85;          // 공기 저항: 1초 뒤 남는 속도 비율
  const REST = 0.55;         // 바닥 튕김 (반발 계수)
  const FRICTION = 5.5;      // 바닥에서 미끄러질 때 감속 (1/s)
  const WALL_STICK = 900;    // 이보다 빠르게 벽에 부딪혀야 매달림
  const MAXV = 2600;
  const STEP = 1 / 120;      // 물리 계산 간격 (작게 쪼개서 부드럽게)
  const rand = (a, b) => a + Math.random() * (b - a);
  const ease = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);   // a를 b로 부드럽게

  class Walker {
    constructor(el, animal, px, x) {
      this.el = el;
      this.px = px;
      this.x = x; this.y = 0;
      this.vx = 0; this.vy = 0;
      this.rot = 0; this.spin = 0;
      this.sq = 0; this.sqv = 0;      // 찌그러짐 스프링 (음수 = 납작)
      this.mode = 'ground';            // ground | air | held | wall
      this.side = 0;
      this.dir = Math.random() < 0.5 ? -1 : 1;
      this.act = 'idle'; this.actT = rnd(0.5, 3);
      this.phase = 0; this.ft = 0;
      this.walkV = 0;
      this.blinkIn = rnd(2, 5); this.blinkT = 0;
      this.away = false; this.still = false; this.hold = false; this.hover = false;
      this.acc = 0;
      this.shown = null;
      this.bounds = { minX: 0, maxX: 800, maxY: 600, W: 900 };
      this.setAnimal(animal);
    }

    setAnimal(animal) {
      this.animal = animal;
      this.f = root.EB_SPRITES.frames(this.baby && animal === 'sunmu' ? 'sunmu_baby' : animal, this.px, this.accName, this.skin);
      this.floats = this.f.whale;
      this.el.classList.toggle('whale', this.floats);
      this.shown = null;
      this.draw();
    }
    setSkin(s) { s = s || ''; const SK = root.EB_SPRITES && root.EB_SPRITES.SKINS[s]; if (this.el) { this.el.classList.toggle('skfawn', !!(SK && SK.body === 'fawn')); this.el.classList.toggle('sksparkle', !!(SK && SK.sparkle)); } if (s !== (this.skin || '')) { this.skin = s; this.setAnimal(this.animal); } }
    setBaby(b) { b = !!b; if (b !== !!this.baby) { this.baby = b; this.setAnimal(this.animal); } }
    setPx(px) { if (px !== this.px) { this.px = px; this.setAnimal(this.animal); } }
    setAcc(acc) { const a = String(acc || ''); if (a !== (this.accName || '')) { this.accName = a; this.setAnimal(this.animal); } }

    // 특별 동작들
    hugWith(other) {   // other: 다른 Walker
      if (this.mode !== 'ground') { this.mode = 'ground'; this.y = 0; this.vy = 0; this.rot = 0; this.el.classList.remove('held'); }
      const w = this.width();
      const side = this.x <= other.x ? -1 : 1;
      this.x = other.x + side * w * 0.72;
      this.dir = -side; other.dir = side;
      this.start('hug', 2.4); other.start('hug', 2.4);
      this.poke(-3); other.poke(-3);
    }
    melt() { if (this.mode === 'ground') { this.start('melt', 1.6); } }
    runTo(x, done) {
      if (this.mode !== 'ground') { if (done) setTimeout(done, 600); return; }
      this.target = x; this.speed = 150; this.dir = x > this.x ? 1 : -1;
      this.onArrive = done || null;
      this.start('run', 8);
    }
    study(on) { if (on) { this.studying = true; this.start('study', 1e9); } else { this.studying = false; this.start('idle', 1); } }
    // 줄줄이 따라가기: lead 는 앞사람 Walker (null 이면 그만)
    followLead(lead) { this.lead = lead && lead !== this ? lead : null; if (this.lead && this.mode === 'ground') this.start('idle', 0.2); }
    // 탑 쌓기: base 위에 올라탐
    rideOn(base) {
      if (!base || base === this) return;
      let b = base; while (b.rider && b.rider !== this && b.rider.base === b && b.rider.mode === 'ride') b = b.rider;   // 이미 누가 타 있으면 맨 위로
      if (this.rider === b) return;
      this.base = b; b.rider = this;
      this.mode = 'ride'; this.vx = this.vy = 0; this.spin = 0; this.el.classList.remove('held');
      this.rideT = rand(10, 22); this.poke(-4);
    }
    leaveRide(vx, vy) {
      if (this.base && this.base.rider === this) this.base.rider = null;
      this.base = null; this.mode = 'air'; this.vx = vx || rand(-160, 160); this.vy = vy || rand(220, 340); this.spin = this.vx;
      if (this.rider) this.rider.leaveRide();
    }
    level() { let n = 0, b = this.base; while (b) { n++; b = b.base; } return n; }
    bodyH() { const b = this.el.querySelector('.body'); return b ? b.offsetHeight : 48; }
    eat() { if (this.mode === 'ground' || this.mode === 'ride') this.start('eat', 1.4); }
    emote(kind) {
      const map = { angry: ['angry', 1.6], sleepy: ['nap', 4], happy: ['dance', 2.4], sad: ['sad', 3], love: ['cheer', 1.4], water: ['eat', 1.6], stretch: ['cheer', 2.2], hungry: ['sad', 2] };
      if (this.f && this.f.emo) { map.love = ['hug', 2.4]; map.happy = ['dance', 3.2]; map.sad = ['sad', 3.2]; }
      const m = map[kind]; if (!m || this.mode !== 'ground') return;
      if (m[0] === 'angry') { this.charge(true); setTimeout(() => { this.charge(false); }, 1500); return; }
      this.start(m[0], m[1]);
    }
    setAway(v) { if (this.away !== v) { this.away = v; if (v && this.mode === 'ground') this.start('nap', 1e9); else if (!v && this.act === 'nap') this.start('idle', rnd(0.5, 2)); } }
    // 다른 행동이 끼어들면 가구 예약(after)과 끝 콜백(actEnd)은 버려요
    start(act, t) { if (act !== 'bug' && this.bug) this.bugEnd(); this.act = act; this.actT = t; this.ft = 0; this.phase = 0; this.after = null; this.actEnd = null; }
    bugStart() {
      const S = root.EB_SPRITES; if (!S || !S.NET) return;
      const net = document.createElement('div'); net.className = 'bugnet'; net.innerHTML = S.NET;
      const fly = document.createElement('div'); fly.className = 'dfly'; fly.innerHTML = S.DFLY;
      this.el.appendChild(net); document.body.appendChild(fly);
      const b = this.bounds;
      this.bug = { net, fly, x: Math.max(b.minX, Math.min(b.maxX, this.x + (Math.random() < 0.5 ? -1 : 1) * 120)), v: (Math.random() < 0.5 ? -1 : 1) * 90, t: 0, swing: 0, caught: false };
    }
    bugEnd() {
      const B = this.bug; this.bug = null; if (!B) return;
      B.net.remove();
      if (B.caught) { B.fly.remove(); this.start('cheer', 1.4); }
      else { B.fly.classList.add('away'); setTimeout(() => B.fly.remove(), 1200); }
    }
    poke(amount) { this.sqv += amount; }   // 찌그러짐 자극

    // 공격 모션 (순무 메테오): 꾹 누르는 동안 화나서 부들부들, 놓으면 펄쩍 뛰었다 쿵
    charge(on) {
      this.charging = !!on;
      if (on) this.angryT = 99; else if (!this.casting) this.angryT = 0.4;
    }
    cast() {
      this.charging = false; this.casting = true;
      this.angryT = 2.2;
      if (this.mode === 'ground') { this.mode = 'air'; this.vy = 620; this.spin = 0; this.poke(5); }
      setTimeout(() => { this.casting = false; }, 1200);
    }

    // ---------- 외부 조작 ----------
    grab() { this.wasRiding = !!this.base; if (this.base && this.base.rider === this) this.base.rider = null; this.base = null; if (this.rider) this.rider.leaveRide(); this.mode = 'held'; this.vx = this.vy = 0; this.spin = 0; this.el.classList.add('held'); this.poke(4); }
    dragTo(x, y) { this.x = x; this.y = Math.max(0, y); }
    release(vx, vy) {
      this.el.classList.remove('held');
      this.vx = Math.max(-MAXV, Math.min(MAXV, vx));
      this.vy = Math.max(-MAXV, Math.min(MAXV, vy));
      this.spin = this.vx * 0.6;
      const b = this.bounds;
      // 벽 안쪽으로 밀어 넣은 채 놓았을 때만 매달리기
      if (this.y > 60 && Math.abs(this.vx) < 300) {
        if (this.x < b.minX - 12) return this.toWall(-1);
        if (this.x > b.maxX + 12) return this.toWall(1);
      }
      this.mode = 'air';
    }
    hit(fromRight) {
      if (this.mode === 'held') return;
      if (this.mode === 'ride') { this.leaveRide(fromRight ? -200 : 200, 300); return; }
      if (this.mode === 'wall') { this.leaveWall(rnd(240, 320), 180); return; }
      this.mode = 'air';
      this.vy = rnd(340, 460);
      this.vx = (fromRight ? -1 : 1) * rnd(140, 230);
      this.spin = this.vx * 1.2;
      this.poke(-3);
    }
    blast(dirX, power) {
      if (this.mode === 'held') return;
      if (this.mode === 'wall') this.rot = 0;
      this.mode = 'air';
      this.vy = (620 + Math.random() * 320) * power;
      this.vx = dirX * (260 + Math.random() * 240) * power;
      this.spin = this.vx * 1.6;
      this.poke(-6);
    }
    // 1.21: 정해진 자리(창 윗변 등)로 폴짝
    jumpTo(x1, y1, ledge) {
      if (this.mode !== 'ground' || this.still) return false;
      const H = Math.max(40, Math.abs(y1 - this.y) * 0.35 + 50);
      this.jmp = { t: 0, T: Math.min(1.1, 0.5 + Math.abs(y1 - this.y) / 900), x0: this.x, y0: this.y, x1, y1, H, ledge: !!ledge };
      this.dir = x1 >= this.x ? 1 : -1; this.mode = 'jump'; this.onLedge = false; this.poke(4); return true;
    }
    hop(v) { if (this.mode === 'ground') { this.mode = 'air'; this.vy = v || rnd(380, 500); this.spin = 0; this.poke(3); } }
    toWall(side) {
      const b = this.bounds;
      this.mode = 'wall'; this.side = side; this.vx = this.vy = 0; this.spin = 0;
      this.x = side < 0 ? b.minX : b.maxX;
      this.rotTarget = side < 0 ? 90 : -90;
      this.poke(-5);
      this.start('cling', rnd(3, 6));
    }
    leaveWall(vx, vy) {
      this.mode = 'air';
      this.vx = -this.side * vx; this.vy = vy;
      this.spin = this.vx * 0.8;
    }

    // 폭은 그림이 바뀔 때만 다시 재요 (매 프레임 재면 레이아웃을 강제로 다시 계산해서 느려져요)
    width() { const now = performance.now(); if (!this._w || this._wEl !== this.shown || now - (this._wt || 0) > 1000) { this._wt = now; this._w = this.el.offsetWidth || 50; this._wEl = this.shown; if (!this.el.offsetWidth) this._w = 0; } return this._w || 50; }

    // ---------- 그림 ----------
    frame() {
      const f = this.f;
      const mad = this.angryT > 0 && f.angry;
      if (this.mode === 'held') return f.held[Math.floor(this.ft * (f.emo ? 12 : 8)) % 2];
      if (this.mode === 'jump') return (f.held || [f.idle])[Math.floor(this.ft * 10) % 2] || f.idle;
      if (this.mode === 'air') return (mad ? f.angryHeld : f.held)[Math.floor(this.ft * (f.emo ? 14 : 10)) % 2];
      if (mad && this.mode === 'ground') return f.angry;
      if (this.mode === 'ride') return this.act === 'eat' ? (Math.floor(this.ft * 7) % 2 ? f.held[0] : f.idle) : (this.blinkT > 0 ? f.blink : f.idle);
      if (this.mode === 'wall') {
        if (this.act === 'climb') return f.walk[this.phase];
        return this.blinkT > 0 ? f.blink : f.idle;
      }
      if (this.landT > 0) return f.sit;
      if (f.emo && f.emo[this.act]) { const L = f.emo[this.act]; return L[Math.floor(performance.now() / (this.act === 'sad' ? 600 : 220)) % L.length]; }
      switch (this.act) {
        case 'walk': return Math.abs(this.walkV) > 4 ? f.walk[this.phase] : (f.idleSeq ? f.idleSeq[Math.floor(performance.now() / 170) % f.idleSeq.length] : f.idle);
        case 'dance': return f.emo && f.emo.moon ? f.emo.moon[this.phase % f.emo.moon.length] : f.walk[this.phase];
        case 'cheer': return f.held[this.phase % 2];
        case 'nap': return f.sit;
        case 'sad': return f.sit;
        case 'hug': return f.blink;
        case 'melt': return f.blink;
        case 'study': return f.study;
        case 'perch': case 'fish': return f.perch || f.sit;
        case 'eat': return Math.floor(this.ft * 7) % 2 ? f.held[0] : f.idle;
        case 'run': return f.walk[this.phase];
        case 'bug': return f.walk[this.phase];
        default: return this.blinkT > 0 ? f.blink : (f.idleSeq ? f.idleSeq[Math.floor(performance.now() / 170) % f.idleSeq.length] : f.idle);
      }
    }

    draw() {
      if (this.bug) {
        const B = this.bug, w = this.width();
        B.net.style.left = this.dir > 0 ? 'calc(50% - 10px)' : 'calc(50% - 38px)'; B.net.style.transform = 'scaleX(' + (-this.dir) + ') rotate(' + (B.swing > 0 ? -70 + (0.45 - B.swing) * 260 : -20 + Math.sin(B.t * 9) * 8) + 'deg)';
        const fy = 60 + Math.sin(B.t * 5) * 14 + Math.sin(B.t * 13) * 4;
        if (B.caught) { B.fly.style.left = (this.x + this.dir * w * 0.45 - 8) + 'px'; B.fly.style.bottom = (40 + this.y) + 'px'; B.fly.classList.add('got'); }
        else { B.fly.style.left = (B.x - 8) + 'px'; B.fly.style.bottom = fy + 'px'; B.fly.style.transform = 'scaleX(' + (B.v > 0 ? -1 : 1) + ')'; }
      }
      const svg = this.frame();
      if (svg !== this.shown) {
        this.el.querySelector('.body').innerHTML = '<div class="fl">' + svg + '</div>';
        this.fl = this.el.querySelector('.fl');
        this.shown = svg;
      }
      // 찌그러짐: 납작하면 옆으로 퍼지고, 늘어나면 홀쭉해짐 (부피 유지 느낌)
      const sq = Math.max(-0.35, Math.min(0.35, this.sq));
      const sy = 1 + sq, sx = 1 - sq * 0.7;
      const ft = 'scale(' + (this.dir * sx).toFixed(2) + ',' + sy.toFixed(2) + ')';
      if (this.fl && (this._ft !== ft || this._fl !== this.fl)) { this.fl.style.transform = ft; this._ft = ft; this._fl = this.fl; }
      const w = this.width();
      let tx = this.x, ty = this.y;
      if (this.charging) { tx += (Math.random() - 0.5) * 3; ty += Math.random() * 1.5; }   // 부들부들
      if (this.mode === 'wall') tx = this.side < 0 ? -w / 2 : this.bounds.W - w / 2;
      const tf = 'translate(' + tx.toFixed(1) + 'px,' + (-ty).toFixed(1) + 'px) rotate(' + this.rot.toFixed(1) + 'deg)';
      if (tf !== this._tf) { this.el.style.transform = tf; this._tf = tf; }
      const cl = this.el.classList;
      cl.toggle('walking', this.mode === 'ground' && ((this.act === 'walk' && Math.abs(this.walkV) > 4) || this.act === 'dance' || this.act === 'run' || this.act === 'study'));
      cl.toggle('lifted', this.mode === 'held' || this.mode === 'air');
      cl.toggle('onwall', this.mode === 'wall');
      cl.toggle('napping', this.act === 'nap' && this.mode === 'ground');
      cl.toggle('fishing', this.act === 'fish' && this.mode === 'ground');
      cl.toggle('riding', this.mode === 'ride');
      cl.toggle('frozen', this.act === 'freeze' && this.mode === 'ground');
      cl.toggle('angry', this.angryT > 0 || !!this.charging);
    }

    // ---------- 행동 고르기 ----------
    nextAct() {
      if (this.studying) return this.start('study', 1e9);
      if (this.away) return this.start('nap', 1e9);
      if (this.lead) return this.start('idle', 0.3);
      // 순무 에디션 초록 꽃삔: 가만히 못 있고 데굴데굴 구르거나, 꽁꽁 얼어붙어요
      if (this.animal === 'sunmu' && /flowerpin/.test(this.accName || '') && !this.still && Math.random() < 0.55) {
        if (Math.random() < 0.55) { this.dir = Math.random() < 0.5 ? -1 : 1; return this.start('roll', rand(2.5, 4.5)); }
        return this.start('freeze', rand(4, 7));
      }
      if (root.EB_NIGHT && Math.random() < 0.35) return this.start('nap', rand(5, 10));
      if (!this.still && root.EB_SPOT && Math.random() < 0.3) {
        const sp = root.EB_SPOT(this);
        if (sp) {
          this.target = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, sp.x));
          this.speed = this.floats ? 22 : 30; this.dir = this.target > this.x ? 1 : -1;
          this.start('walk', 30);
          this.after = sp;
          return;
        }
      }
      if (this.still) return this.start('idle', rnd(2, 6));
      if (Math.random() < 0.45) {
        const b = this.bounds;
        let t = rnd(b.minX, b.maxX);
        if (Math.abs(t - this.x) < 80) t = this.x + (t >= this.x ? 120 : -120);
        this.target = Math.max(b.minX, Math.min(b.maxX, t));
        this.speed = this.floats ? rnd(16, 24) : rnd(22, 34);
        this.dir = this.target > this.x ? 1 : -1;
        return this.start('walk', 30);
      }
      const acts = this.floats ? ['idle', 'look', 'spin', 'idle'] : ['idle', 'idle', 'hop', 'look', 'dance', 'spin', 'nap', 'cheer'];
      // 세계수의 숲에서만: 노말 순무가 잠자리채를 들고 잠자리를 쫓아다녀요
      if (this.f && this.f.emo && typeof document !== 'undefined' && document.querySelector('.backdrop.b-worldtree')) acts.push('bug', 'bug');
      const a = pick(acts);
      const dur = { idle: rnd(2, 6), hop: 0.1, look: 1.6, dance: 2.4, spin: 0.9, nap: rnd(4, 8), cheer: 1.2, bug: rnd(7, 11) }[a];
      this.start(a, dur);
      if (a === 'bug') this.bugStart();
      if (a === 'hop') this.hop();
    }

    // 작은 간격으로 나눠 계산 (빠르게 던져도 벽을 뚫거나 덜컹거리지 않게)
    tick(dt, minX, maxX, maxY, W) {
      const b = this.bounds;
      b.minX = minX; b.maxX = maxX; b.maxY = maxY || 600; b.W = W || (maxX + this.width());
      this.acc = Math.min((isFinite(this.acc) ? this.acc : 0) + dt, 0.1);
      while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
      this.draw();
      const w = this.width();
      this.el.classList.toggle('edgeR', this.mode !== 'wall' && this.x + w / 2 > maxX + w - 120);
      this.el.classList.toggle('edgeL', this.mode !== 'wall' && this.x + w / 2 < minX + 120);
    }

    step(dt) {
      const b = this.bounds; let minX = b.minX, maxX = b.maxX;
      this.ft += dt;
      if (this.landT > 0) this.landT -= dt;
      if (this.angryT > 0 && !this.charging) this.angryT -= dt;
      if (this.charging) this.sq = ease(this.sq, -0.08 + Math.sin(this.ft * 70) * 0.04, 30, dt);
      this.blinkIn -= dt;
      if (this.blinkIn <= 0) { this.blinkT = 0.14; this.blinkIn = rnd(2.5, 6); }
      if (this.blinkT > 0) this.blinkT -= dt;
      // 찌그러짐 스프링 (살짝 출렁이다 멈춤)
      this.sqv += (-170 * this.sq - 11 * this.sqv) * dt;
      this.sq += this.sqv * dt;

      if (this.mode === 'held') {
        this.rot = ease(this.rot, 0, 10, dt);
        return;
      }

      if (this.mode === 'ride') {
        const B = this.base;
        if (!B || !B.el.isConnected || B.mode === 'air' || B.mode === 'held' || B.mode === 'wall') { this.leaveRide(); return; }
        const lv = this.level();
        this.x = B.x + (B.width() - this.width()) / 2;
        this.y = B.y + B.bodyH() * 0.8;
        this.rot = B.rot * 0.6 + Math.sin(this.ft * 2.2 + lv) * lv * 2.2;
        this.dir = B.dir;
        if (this.act === 'eat') { this.actT -= dt; if (this.actT <= 0) this.start('idle', 1); }
        if (!this.hold && !this.hover) {
          this.rideT -= dt;
          if (lv >= 4 && Math.random() < dt * 0.15) this.rideT = 0;   // 너무 높으면 와르르
          if (this.rideT <= 0) this.leaveRide();
        }
        return;
      }

      if (this.mode === 'jump') {
        // 1.21: 창 위로 폴짝 (정해진 포물선으로 뛰어올라요)
        const J = this.jmp; J.t += dt; const p = Math.min(1, J.t / J.T);
        this.x = J.x0 + (J.x1 - J.x0) * p;
        this.y = J.y0 + (J.y1 - J.y0) * p + Math.sin(Math.PI * p) * J.H;
        this.rot = 0;
        if (p >= 1) { this.mode = 'ground'; this.y = J.y1; this.onLedge = !!J.ledge; this.landT = 0.18; this.poke(-4); this.start('idle', rnd(1, 2)); this.jmp = null; }
        return;
      }
      if (this.mode === 'air') {
        // 노말 순무 계열은 던지면 팔을 파닥이며 날아요: 내려올 때 천천히, 몸은 똑바로
        if (this.f && this.f.emo) { this.vy -= G * (this.vy < 0 ? 0.22 : 0.8) * dt; if (this.vy < -140) this.vy = -140; this.spin *= Math.pow(0.05, dt); this.rot *= Math.pow(0.02, dt); }
        else this.vy -= G * dt;
        const k = Math.pow(AIR, dt);
        this.vx *= k; this.vy *= k;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rot += this.spin * dt;
        this.spin *= Math.pow(0.6, dt);
        // 공중에서는 속도 방향으로 살짝 늘어남
        this.sq = ease(this.sq, Math.min(0.15, Math.hypot(this.vx, this.vy) / 9000), 6, dt);
        // 벽
        if (this.x < minX || this.x > maxX) {
          const side = this.x < minX ? -1 : 1;
          if (Math.abs(this.vx) > WALL_STICK && this.y > 60) { this.toWall(side); return; }
          this.x = side < 0 ? minX : maxX;
          this.vx = -this.vx * 0.5;
          this.spin = -this.spin * 0.5;
          this.poke(-Math.min(4, Math.abs(this.vx) / 250));
        }
        // 천장
        if (this.y > b.maxY) { this.y = b.maxY; this.vy = -Math.abs(this.vy) * 0.4; }
        // 1.21: 창 윗변에 착지
        const L = this.ledge;
        if (L && this.vy < 0 && this.y < L.y && this.y - this.vy * dt >= L.y - 2) {
          const cx = this.x + this.width() / 2;
          if (cx >= L.x0 && cx <= L.x1) { this.y = L.y; this.vy = 0; this.vx *= 0.3; this.mode = 'ground'; this.onLedge = true; this.landT = 0.2; this.poke(-5); if (this.act !== 'nap') this.start('idle', rnd(1.2, 2.5)); return; }
        }
        // 바닥
        if (this.y <= 0) {
          this.y = 0;
          const impact = -this.vy;
          this.poke(-Math.min(this.casting ? 12 : 9, impact / 160));
          if (impact > 160) {
            this.vy = impact * REST;
            this.vx *= 0.8;
            this.spin *= 0.6;
          } else {
            this.vy = 0;
            this.mode = 'ground';
            this.landT = impact > 60 ? 0.22 : 0;
            if (this.act !== 'nap') this.start('idle', rnd(1.2, 2.5));
          }
        }
        return;
      }

      if (this.mode === 'wall') {
        this.rot = ease(this.rot, this.rotTarget, 14, dt);
        if (this.hold || this.hover) return;
        this.actT -= dt;
        if (this.act === 'climb') {
          this.y += this.climbV * dt;
          if (this.ft > 0.18) { this.ft = 0; this.phase = (this.phase + 1) % 4; }
          if (this.y >= b.maxY) { this.y = b.maxY; this.actT = 0; }
          if (this.y <= 0) {
            this.y = 0; this.mode = 'ground'; this.rot = 0;
            this.x = this.side < 0 ? minX + 2 : maxX - 2;
            this.dir = -this.side; this.start('idle', rnd(1, 2));
            return;
          }
        }
        if (this.actT <= 0) {
          const r = Math.random();
          if (r < 0.2 && !this.still) this.leaveWall(rnd(220, 360), rnd(160, 300));
          else if (r < 0.65 && !this.still) { this.climbV = (Math.random() < 0.5 ? -1 : 1) * rnd(18, 34); this.start('climb', rnd(1.5, 4)); }
          else this.start('cling', rnd(3, 8));
        }
        return;
      }

      // ---------- 바닥 ----------
      if (this.onLedge) {
        const L = this.ledge, cx = this.x + this.width() / 2;
        if (!L || cx < L.x0 - 6 || cx > L.x1 + 6) { this.onLedge = false; this.mode = 'air'; this.vy = 0; this.vx = this.dir * 60; this.spin = 0; return; }
        this.y = L.y;   // 창을 옮기면 같이 따라가요
        const hw = this.width() / 2;
        minX = Math.max(minX, L.x0 - hw + 4); maxX = Math.min(maxX, L.x1 - hw - 4);
        if (maxX < minX) maxX = minX;
        // 가끔은 가장자리에서 폴짝 뛰어내려요
        if (!this.hold && !this.hover && this.act === 'walk' && (this.x <= minX + 1 || this.x >= maxX - 1) && Math.random() < dt * 0.25) {
          this.onLedge = false; this.mode = 'air'; this.vy = 160; this.vx = (this.x <= minX + 1 ? -1 : 1) * 120; this.spin = 0; return;
        }
      } else if (this.y !== 0 && this.mode === 'ground') this.y = 0;
      // 착지 뒤 남은 속도는 마찰로 부드럽게 줄어들며 미끄러짐
      if (Math.abs(this.vx) > 1) {
        this.x += this.vx * dt;
        this.vx *= Math.exp(-FRICTION * dt);
        if (this.x < minX || this.x > maxX) { this.x = Math.max(minX, Math.min(maxX, this.x)); this.vx = -this.vx * 0.4; }
      } else this.vx = 0;
      // 회전은 가장 가까운 바로 선 자세로 천천히 돌아옴
      if (this.act !== 'spin' && this.act !== 'roll') {
        const target = Math.round(this.rot / 360) * 360;
        this.rot = ease(this.rot, target, 9, dt);
        if (Math.abs(this.rot - target) < 0.5) this.rot = 0;
      }
      if (this.act !== 'run') { if (this.x > maxX) this.x = maxX; if (this.x < minX) this.x = minX; }
      const busyAct = this.act === 'melt' || this.act === 'hug' || this.act === 'run';
      const paused = (this.hold && !busyAct) || (this.hover && !busyAct) || this.charging || this.landT > 0 || Math.abs(this.vx) > 8;
      if (paused) { this.walkV = ease(this.walkV, 0, 10, dt); return; }
      if (this.lead && (this.act === 'idle' || this.act === 'walk')) {
        const L = this.lead;
        if (!L.el.isConnected) { this.lead = null; }
        else {
          const gap = Math.max(36, this.width() * 0.85);
          const tx = L.x + (this.x <= L.x ? -gap : gap);
          if (Math.abs(tx - this.x) > 4) {
            this.target = tx; this.speed = Math.max(34, Math.abs(L.walkV) + 14); this.dir = tx > this.x ? 1 : -1;
            if (this.act !== 'walk') this.start('walk', 30);
          }
        }
      }
      this.actT -= dt;
      switch (this.act) {
        case 'walk': {
          const d = this.target - this.x;
          // 출발할 때 천천히 빨라지고, 도착할 때 천천히 멈춤
          const want = Math.sign(d) * Math.min(this.speed, Math.sqrt(2 * 60 * Math.abs(d)));
          this.walkV = ease(this.walkV, want, 5, dt);
          this.x += this.walkV * dt;
          if (Math.abs(d) < 0.8 && Math.abs(this.walkV) < 3) {
            this.walkV = 0; this.actT = 0;
            // 가구 바로 옆에 도착했을 때만 그 행동 (끝에 걸려 못 갔으면 그냥 쉬기)
            if (this.after) { const a = this.after; this.after = null; if (Math.abs(this.x - a.x) < 14) { if (a.face) this.dir = a.face; this.start(a.act, a.dur); this.actEnd = a.onEnd || null; if (a.onStart) a.onStart(this); return; } }
          }
          if (this.ft > 0.16) { this.ft = 0; this.phase = (this.phase + 1) % 4; }
          break;
        }
        case 'bug': {
          const B = this.bug; if (!B) { this.start('idle', 1); break; }
          const b = this.bounds;
          B.t += dt; B.swing = Math.max(0, B.swing - dt);
          // 잠자리는 지그재그로 날아다니고, 가끔 방향을 휙 바꿔요
          if (Math.random() < dt * 0.8) B.v = -B.v * (0.8 + Math.random() * 0.6);
          B.x += B.v * dt; if (B.x < b.minX + 20 || B.x > b.maxX - 20) { B.v = -B.v; B.x = Math.max(b.minX + 20, Math.min(b.maxX - 20, B.x)); }
          const d = B.x - this.x; this.dir = d > 0 ? 1 : -1;
          if (Math.abs(d) > 26) { this.x += this.dir * 120 * dt; if (this.ft > 0.1) { this.ft = 0; this.phase = (this.phase + 1) % 4; } }
          else if (!B.swing) { B.swing = 0.45; this.poke(2); if (Math.random() < 0.28) { B.caught = true; this.actT = 0.5; } else { B.v = (Math.random() < 0.5 ? -1 : 1) * 160; } }
          this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
          break;
        }
        case 'dance':
          if (this.f && this.f.emo && this.f.emo.moon) {   // 문워크: 앞을 보면서 뒤로 미끄러지기
            if (this.ft > 0.22) { this.ft = 0; this.phase = (this.phase + 1) % 4; }
            this.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, this.x - this.dir * 26 * dt));
            break;
          }
          if (this.ft > 0.15) { this.ft = 0; this.phase = (this.phase + 1) % 4; if (this.phase % 2 === 0) { this.dir *= -1; this.poke(1.5); } }
          break;
        case 'cheer':
          if (this.ft > 0.2) { this.ft = 0; this.phase = (this.phase + 1) % 2; }
          break;
        case 'look':
          if (this.ft > 0.5) { this.ft = 0; this.dir *= -1; }
          break;
        case 'run': {
          const d = this.target - this.x, step = this.speed * dt;
          if (Math.abs(d) <= step) { this.x = this.target; this.actT = 0; const cb = this.onArrive; this.onArrive = null; if (cb) cb(); }
          else this.x += Math.sign(d) * step;
          if (this.ft > 0.08) { this.ft = 0; this.phase = (this.phase + 1) % 4; }
          break;
        }
        case 'hug':
          this.sq = ease(this.sq, -0.06 + Math.sin(this.ft * 9) * 0.05, 12, dt);
          break;
        case 'melt':
          this.sq = ease(this.sq, -0.28, 6, dt);
          break;
        case 'eat':
          this.sq = ease(this.sq, -0.1 + Math.sin(this.ft * 14) * 0.05, 10, dt);
          break;
        case 'roll': {
          this.x += this.dir * 120 * dt;
          if (this.x <= minX) { this.x = minX; this.dir = 1; this.poke(4); }
          if (this.x >= maxX) { this.x = maxX; this.dir = -1; this.poke(4); }
          this.rot += this.dir * 400 * dt;
          if (this.actT - dt <= 0) this.rot = Math.round(this.rot / 360) * 360;
          break;
        }
        case 'spin': {
          const k = Math.min(1, 1 - this.actT / 0.9);
          this.rot = 360 * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);   // 천천히 시작해 천천히 끝남
          break;
        }
      }
      if (this.actT <= 0) {
        if (this.act === 'spin') this.rot = 0;
        if (this.actEnd) { const f = this.actEnd; this.actEnd = null; f(this); }
        this.nextAct();
      }
    }
  }

  // 잡아서 옮기고 던지기: 5px 넘게 움직이면 드래그, 아니면 클릭
  function draggable(rec, opts) {
    const el = rec.el;
    let start = null, dragging = false, offX = 0, offY = 0, suppress = false, trail = [];
    const move = (e) => {
      if (!start) return;
      if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) {
        dragging = true;
        rec.walker.grab();
        el.classList.add('grabbing');
        opts.onStart && opts.onStart();
      }
      if (dragging) {
        const ground = opts.ground(), left = opts.left ? opts.left() : 0;
        const w = rec.walker.width();
        rec.walker.dragTo(e.clientX - left - offX - w / 2, ground - e.clientY - offY);
        trail.push({ t: performance.now(), x: e.clientX, y: e.clientY });
        if (trail.length > 8) trail.shift();
      }
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (!start) return;
      if (dragging) {
        let vx = 0, vy = 0;
        const now = performance.now();
        const recent = trail.filter((p) => now - p.t < 120);
        if (recent.length >= 2) {
          const a = recent[0], b = recent[recent.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
          vx = (b.x - a.x) / dt; vy = -(b.y - a.y) / dt;
        }
        rec.walker.release(vx, vy);
        el.classList.remove('grabbing');
        suppress = true;
        setTimeout(() => { suppress = false; }, 0);
        opts.onEnd && opts.onEnd();
      }
      start = null; dragging = false;
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (el.classList.contains('trip') || el.classList.contains('tripping')) return;   // 여행 중엔 잡을 수 없어요
      e.preventDefault();
      start = { x: e.clientX, y: e.clientY };
      const r = el.querySelector('.body').getBoundingClientRect();
      offX = e.clientX - (r.left + r.width / 2);
      offY = r.bottom - e.clientY;
      dragging = false; trail = [];
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    });
    el.addEventListener('click', (e) => { if (suppress) { suppress = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }

  root.EB_WALK = { Walker, draggable };
})(typeof window !== 'undefined' ? window : globalThis);
