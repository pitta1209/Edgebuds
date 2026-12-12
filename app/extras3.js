// 친구랑 노는 기능 3: 부재중 쪽지, 같이 공부 책상, 주간 기록표와 왕관, 그룹 공동 목표, 밤 모드, 염색, 효과음
(function (root) {
  const S = () => root.EB_SPRITES;
  const ACH = () => root.EB_ACH;
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const GOAL_MIN = 600;   // 그룹 공동 목표: 주간 공부 합계 10시간
  const DYES = [['', '원래 색'], ['200', '하늘'], ['290', '보라'], ['330', '분홍'], ['90', '연두'], ['40', '노랑'], ['g', '흑백']];
  const DYE_PRICE = 20;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog, bubble } = api;
    const all = () => [me].concat(Array.from(peers.values()));

    // =============== 효과음 ===============
    let soundOn = load('eb_sound', true) !== false, actx = null;
    const TUNES = { key: [0.015, 1800], type_line: [0.05, 784, 1046], coin: [0.05, 988, 1319], spin: [0.02, 440], lose: [0.11, 392, 330, 262], jump: [0.04, 330, 523], catch: [0.04, 880, 1175], bad: [0.08, 180, 140], flip: [0.03, 520, 700], match: [0.05, 659, 880, 1046], drop: [0.04, 600, 450], jackpot: [0.07, 523, 659, 784, 1046, 1319, 1568], card: [0.02, 900, 600], roll: [0.02, 300, 420, 300, 420], ding: [0.06, 1568], pop: [0.05, 660], hit: [0.07, 220, 180], msg: [0.05, 880, 1320], win: [0.09, 523, 659, 784, 1046], unlock: [0.08, 784, 988, 1175], poke: [0.04, 520], hug: [0.09, 523, 659], note: [0.07, 988, 784, 988] };
    function sfx(kind) {
      if (!soundOn || document.body.classList.contains('quiet')) return;
      if (me.extra && me.extra.study > Date.now()) return;   // 공부 중엔 조용히
      const t = TUNES[kind]; if (!t) return;
      try {
        actx = actx || new (root.AudioContext || root.webkitAudioContext)();
        const d = t[0];
        t.slice(1).forEach((f, i) => {
          const o = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + i * d;
          o.type = 'square'; o.frequency.value = f;
          g.gain.setValueAtTime(0.035, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d * 1.6);
          o.connect(g); g.connect(actx.destination); o.start(at); o.stop(at + d * 1.7);
        });
      } catch (e) {}
    }

    // =============== 밤 모드 ===============
    function nightTick() {
      const h = new Date().getHours();
      const night = h < 6;
      root.EB_NIGHT = night;
      document.body.classList.toggle('night', night);
      if (api.refreshAcc) api.refreshAcc();
      if (h >= 6 && h < 11 && load('eb_morning', '') !== todayKey()) {
        store('eb_morning', todayKey());
        setTimeout(() => all().forEach((r, i) => setTimeout(() => {
          if (!r.walker) return;
          r.walker.emote && r.walker.emote('stretch');
          api.showIcon(r, S().EMO.stretch.rows, S().EMO_PAL, 2600);
          if (r.me) bubble(me, '잘 잤다~', 2200);
        }, i * 400)), 2500);
      }
    }

    // =============== 염색 ===============
    let dye = String(load('eb_dye', '') || ''), dyesOwned = load('eb_dyes', ['']) || [''];
    const dyeFilter = (v) => !v ? '' : v === 'g' ? 'grayscale(1) contrast(1.1)' : 'hue-rotate(' + (+v) + 'deg) saturate(1.15)';
    function applyDyes() {
      all().forEach((r) => {
        if (!r.el) return;
        const v = r.me ? dye : String((r.extra3 && r.extra3.dye) || '');
        const b = r.el.querySelector('.body');
        if (b) b.style.filter = dyeFilter(v);
      });
    }
    function renderDye() {
      const box = $('dyeShop'); if (!box) return;
      box.innerHTML = DYES.map(([v, l]) => {
        const has = dyesOwned.includes(v), on = dye === v;
        return '<button type="button" data-v="' + v + '" class="' + (on ? 'on' : '') + (has ? '' : ' locked') + '" aria-pressed="' + on + '"><span class="ic dyeic" style="filter:' + dyeFilter(v) + '">' + api.avatar(me.animal) + '</span><span class="nm3">' + l + '</span><span class="pr">' + (has ? (on ? '쓰는 중' : '바꾸기') : DYE_PRICE + '하트') + '</span></button>';
      }).join('');
      box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        const v = b.dataset.v;
        if (!dyesOwned.includes(v)) {
          if (!api.spendHearts(DYE_PRICE)) { api.toast('하트가 ' + DYE_PRICE + '개 필요해요', 1600); return; }
          dyesOwned.push(v); store('eb_dyes', dyesOwned);
        }
        dye = v; store('eb_dye', dye);
        api.setExtra({ dye });
        applyDyes(); renderDye(); sfx('pop');
      }));
    }

    // =============== 같이 공부 책상 ===============
    const deskChip = document.createElement('div');
    deskChip.className = 'deskchip'; deskChip.hidden = true;
    document.body.appendChild(deskChip);
    const studyEnd = (r) => +((r.me ? me.extra : r.extra) || {}).study || 0;
    function deskTick() {
      const now = Date.now();
      const studying = all().filter((r) => r.walker && r.el && studyEnd(r) > now);
      const st = studying.filter((r) => r.walker.mode === 'ground' && !r.tripping && !r.el.classList.contains('trip'));
      if (studying.length < 2) { deskChip.hidden = true; return; }
      if (st.length) {
      st.sort((a, b) => a.walker.x - b.walker.x);
      const gap = Math.max(...st.map((r) => r.walker.width())) * 1.08;
      const cx = st.reduce((s, r) => s + r.walker.x, 0) / st.length;
      const left = Math.max(10, Math.min(window.innerWidth - gap * st.length - 10, cx - gap * (st.length - 1) / 2));
      st.forEach((r, i) => { const w = r.walker, tx = left + i * gap; w.x += (tx - w.x) * 0.3; if (Math.abs(tx - w.x) < 1) w.x = tx; });
      }
      const mine = studyEnd(me) > now ? studyEnd(me) : Math.min(...studying.map(studyEnd));
      const s = Math.max(0, Math.round((mine - now) / 1000));
      deskChip.textContent = '같이 공부 ' + studying.length + '명 · ' + Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      deskChip.hidden = false;
    }

    // =============== 주간 기록표 · 왕관 · 공동 목표 ===============
    let wkAll = load('eb_wkall', {}); if (!wkAll || typeof wkAll !== 'object') wkAll = {};
    function myWeek() { const w = ACH().week(); return { id: w.id, s: Math.round(w.studyMin), h: w.hearts, w: w.wins }; }
    function entries() {
      const id = ACH().weekId();
      const list = [{ id: me.id, name: me.name, animal: me.animal, wk: myWeek(), me: true }];
      Object.entries(wkAll).forEach(([pid, e]) => { if (pid !== me.id && e.wk && e.wk.id === id) list.push({ id: pid, name: e.name, animal: e.animal, wk: e.wk }); });
      return list;
    }
    const CATS = [['s', '공부 시간', (v) => (v >= 60 ? Math.floor(v / 60) + '시간 ' : '') + (v % 60) + '분'], ['h', '하트', (v) => v + '개'], ['w', '게임 승리', (v) => v + '번']];
    function leaders() {
      const es = entries(), out = {};
      CATS.forEach(([k]) => { const best = Math.max(0, ...es.map((e) => +e.wk[k] || 0)); out[k] = best > 0 ? es.filter((e) => (+e.wk[k] || 0) === best).map((e) => e.id) : []; });
      return out;
    }
    function crownTick() {
      const sunday = new Date().getDay() === 0;
      const L = sunday ? leaders() : null;
      all().forEach((r) => {
        if (!r.el) return;
        let c = r.el.querySelector('.wcrown');
        const won = L ? CATS.filter(([k]) => L[k].includes(r.id)).map(([, l]) => l) : [];
        if (won.length && !c) { c = document.createElement('span'); c.className = 'wcrown'; c.innerHTML = S().sprite(S().ACC.crown.rows, S().ACC_PAL, 2); r.el.appendChild(c); }
        if (c) { if (!won.length) c.remove(); else c.title = '이번 주 1등: ' + won.join(', '); }
      });
    }
    function goalTick() {
      const total = entries().reduce((s, e) => s + (+e.wk.s || 0), 0);
      const key = 'eb_goal_' + ACH().weekId();
      if (total >= GOAL_MIN && !load(key, false)) {
        store(key, true);
        api.grantAcc('medal');
        api.addHearts(10, '그룹 공동 목표 달성');
        sysLog('다 같이 이번 주 공부 10시간 달성! 한정 소품 "우정 메달"을 받았어요. 꾸미기에서 달 수 있어요.', true);
        sfx('unlock');
      }
      return total;
    }
    function renderWeek() {
      const box = $('weekBox'); if (!box) return;
      const es = entries(), L = leaders(), total = goalTick();
      const pct = Math.min(100, Math.round(total / GOAL_MIN * 100));
      box.innerHTML = '<div class="ggoal"><div class="tabhead"><b>그룹 목표: 이번 주 다 같이 공부 10시간</b><span class="sub">' + Math.floor(total / 60) + '시간 ' + (total % 60) + '분</span></div>' +
        '<span class="bar"><i style="width:' + pct + '%"></i></span><p class="sub">' + (pct >= 100 ? '달성! 모두 우정 메달을 받았어요.' : '채우면 모두에게 한정 소품 "우정 메달"') + '</p></div>' +
        '<div class="rank">' + CATS.map(([k, label, fmt]) => {
          const top = es.slice().sort((a, b) => (+b.wk[k] || 0) - (+a.wk[k] || 0)).slice(0, 3);
          return '<div class="rk"><b>' + label + '</b><ol>' + top.map((e) => '<li class="' + (e.me ? 'mine' : '') + '">' + (L[k].includes(e.id) ? '<span class="cr">' + S().sprite(S().ACC.crown.rows, S().ACC_PAL, 1) + '</span>' : '') + '<span class="nm4">' + esc(e.name) + '</span><em>' + fmt(+e.wk[k] || 0) + '</em></li>').join('') + '</ol></div>';
        }).join('') + '</div><p class="sub">일요일엔 1등 머리 위에 왕관이 떠요. 월요일에 새로 시작해요.</p>';
    }

    // =============== 부재중 쪽지 ===============
    let outbox = load('eb_outbox', {}); if (!outbox || typeof outbox !== 'object') outbox = {};
    const seen = load('eb_noteseen', {}) || {};
    function renderNoteForm() {
      const sel = $('noteTo'); if (!sel) return;
      const known = load('eb_known', {}) || {};
      const off = Object.entries(known).filter(([id]) => !peers.has(id) && id !== me.id);
      sel.innerHTML = off.length ? off.map(([id, k]) => '<option value="' + esc(id) + '">' + esc(k.name) + '</option>').join('') : '<option value="">지금 꺼져 있는 친구가 없어요</option>';
      $('noteSend').disabled = !off.length;
    }
    async function sendNote() {
      const to = $('noteTo').value, text = $('noteText').value.trim().slice(0, 80);
      if (!to) return;
      if (!text) { api.toast('쪽지 내용을 적어주세요', 1400); return; }
      const week = Date.now() - 7 * 86400000;
      const list = (outbox[to] || []).filter((n) => n.ts > week).concat([{ text, ts: Date.now() }]).slice(-5);
      const ok = await api.sendMail(to, { t: 'note', name: me.name, animal: me.animal, notes: list });
      if (!ok) { api.toast('연결된 뒤에 보낼 수 있어요', 1600); return; }
      outbox[to] = list; store('eb_outbox', outbox);
      $('noteText').value = '';
      const k = (load('eb_known', {}) || {})[to];
      api.toast((k ? k.name : '친구') + '님이 켜면 내 캐릭터가 전해줄게요', 2400);
      sfx('note');
    }
    const queue = [];
    function onMail(m) {
      if (!m || m.t !== 'note' || !Array.isArray(m.notes)) return;
      const last = +seen[m.from] || 0;
      const fresh = m.notes.filter((n) => n && typeof n.text === 'string' && +n.ts > last).slice(-5);
      if (!fresh.length) return;
      seen[m.from] = Math.max(...fresh.map((n) => +n.ts)); store('eb_noteseen', seen);
      queue.push({ name: String(m.name || '친구').slice(0, 12), animal: S().ANIMALS[m.animal] || m.animal === 'sunmu' ? m.animal : 'deer', notes: fresh, from: m.from });
      if (queue.length === 1) setTimeout(deliver, 2500);
    }
    // 보낸 친구 캐릭터가 화면 밖에서 걸어 들어와 쪽지를 건네고 돌아가요
    function deliver() {
      const q = queue[0]; if (!q) return;
      const fr = S().frames(q.animal, 3);
      const v = document.createElement('div');
      v.className = 'visitor';
      v.innerHTML = '<span class="vb">' + fr.walk[0] + '</span><span class="env"></span><span class="nm"><span class="t">' + esc(q.name) + '</span></span>';
      document.body.appendChild(v);
      const meX = me.walker ? me.walker.x : window.innerWidth / 2;
      const fromLeft = meX > window.innerWidth / 2 ? false : true;
      const startX = fromLeft ? -80 : window.innerWidth + 20, endX = meX + (fromLeft ? -60 : 70);
      let x = startX, ph = 0, stage = 'in';
      v.style.transform = 'translateX(' + x + 'px)' + (fromLeft ? '' : ' scaleX(1)');
      v.querySelector('.vb').style.transform = 'scaleX(' + (fromLeft ? 1 : -1) + ')';
      const step = () => {
        if (!v.isConnected) return;
        ph++;
        if (ph % 8 === 0) v.querySelector('.vb').innerHTML = fr.walk[(ph / 8) % 4];
        const dir = stage === 'in' ? (fromLeft ? 1 : -1) : (fromLeft ? -1 : 1);
        x += dir * 2.2;
        v.style.transform = 'translateX(' + x + 'px)';
        v.querySelector('.vb').style.transform = 'scaleX(' + dir + ')';
        if (stage === 'in' && (fromLeft ? x >= endX : x <= endX)) {
          stage = 'wait';
          v.querySelector('.vb').innerHTML = fr.idle;
          v.classList.add('give');
          sfx('note');
          q.notes.forEach((n) => api.pushNote(q, n));
          bubble(me, '쪽지 왔다!', 2000);
          if (me.walker) me.walker.start('cheer', 1.2);
          api.toast(q.name + '님이 남긴 쪽지 ' + q.notes.length + '개 · 채팅에서 볼 수 있어요', 3500);
          setTimeout(() => { v.classList.remove('give'); stage = 'out'; requestAnimationFrame(step); }, 2600);
          return;
        }
        if (stage === 'out' && (x < -100 || x > window.innerWidth + 40)) { v.remove(); queue.shift(); if (queue.length) setTimeout(deliver, 800); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    // =============== 설정 · 탭 · 친구 정보 ===============
    function bindSettings() { const s = $('eSound'); if (s) s.checked = soundOn; }
    function saveSettings() { const s = $('eSound'); if (s) { soundOn = s.checked; store('eb_sound', soundOn); } }
    function onTab(name) {
      if (name === 'friends') { renderWeek(); renderNoteForm(); }
      if (name === 'deco') renderDye();
    }
    function onPresence(rec, p) {
      rec.extra3 = { dye: /^(\d{1,3}|g)?$/.test(String(p.dye || '')) ? String(p.dye || '') : '' };
      const wk = p.wk && typeof p.wk === 'object' ? { id: String(p.wk.id || ''), s: Math.max(0, Math.min(99999, +p.wk.s || 0)), h: Math.max(0, Math.min(99999, +p.wk.h || 0)), w: Math.max(0, Math.min(9999, +p.wk.w || 0)) } : null;
      if (wk) {
        const prev = wkAll[rec.id];
        wkAll[rec.id] = { name: rec.name, animal: rec.animal, wk };
        if (!prev || JSON.stringify(prev.wk) !== JSON.stringify(wk) || prev.name !== rec.name) store('eb_wkall', wkAll);
      }
      applyDyes();
    }

    $('noteSend') && $('noteSend').addEventListener('click', sendNote);
    api.setExtra({ dye, wk: myWeek() });
    nightTick(); applyDyes();
    setInterval(nightTick, 60000);
    setInterval(deskTick, 250);
    setInterval(() => { api.setExtra({ wk: myWeek() }); crownTick(); goalTick(); applyDyes(); }, 60000);
    setTimeout(crownTick, 3000);

    return { sfx, onMail, onPresence, onTab, bindSettings, saveSettings, applyDyes };
  }

  root.EB_EXTRAS3 = { init };
})(typeof window !== 'undefined' ? window : globalThis);
