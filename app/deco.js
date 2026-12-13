// 꾸미기 확장: 시간 따라 바뀌는 방, 세트 효과와 칭호, 발밑 오라, 등급 이름표, 신화 꼬리 효과, 가구 공방
(function (root) {
  const S = () => root.EB_SPRITES;
  const WS_CHARS = ['1', '5', 'l', 'e', '6', 'h', 'b', '4', 'g', 'm', '9', '0', 'q', 'n', 'f', 'a', '7', 'c', '8', 'd', '2', '3'];
  const WS_SIZE = 16, WS_PRICE = 30;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog } = api;
    const all = () => [me].concat(Array.from(peers.values()));

    // =============== 시간 따라 바뀌는 방 ===============
    function todTick() {
      const h = new Date().getHours();
      const tod = h >= 6 && h < 17 ? 'day' : h < 20 && h >= 17 ? 'dusk' : 'night';
      ['day', 'dusk', 'night'].forEach((t) => document.body.classList.toggle('tod-' + t, t === tod));
    }

    // =============== 세트 효과 · 칭호 ===============
    let titles = load('eb_titles', []) || [], myTitle = String(load('eb_title', '') || '');
    const fxLayer = document.createElement('div'); fxLayer.className = 'setfx'; document.body.insertBefore(fxLayer, document.body.firstChild);
    let activeSets = [];
    function placedTypes() { const f = load('eb_furni', {}) || {}; return new Set(Object.keys(f).filter((id) => f[id].placed).map((id) => id.split('~')[0])); }
    function setTick() {
      const have = placedTypes();
      const now = Object.entries(S().SETS).filter(([, st]) => st.items.every((k) => have.has(k))).map(([k]) => k);
      now.forEach((k) => {
        const st = S().SETS[k];
        if (!titles.includes(st.title)) {
          titles.push(st.title); store('eb_titles', titles);
          sysLog('세트 완성! "' + st.name + '" · 칭호 "' + st.title + '"를 얻었어요', true);
          api.heartsBurst(me, 16); api.sfx('unlock');
          if (!myTitle) { myTitle = st.title; store('eb_title', myTitle); api.setExtra({ title: myTitle }); }
        }
      });
      renderSets();
      if (now.join() !== activeSets.join()) {
        activeSets = now;
        fxLayer.innerHTML = '';
        now.forEach((k) => {
          const fx = S().SETS[k].fx;
          for (let i = 0; i < 16; i++) {
            const p = document.createElement('i'); p.className = 'sfx sfx-' + fx;
            p.style.left = (Math.random() * 100) + '%'; p.style.animationDelay = (Math.random() * 6) + 's'; p.style.animationDuration = (5 + Math.random() * 4) + 's';
            fxLayer.appendChild(p);
          }
        });
      }
    }

    // =============== 오라 · 등급 이름표 · 꼬리 효과 ===============
    let myAura = String(load('eb_aura', '') || ''), aurasOwned = load('eb_auras', []) || [];
    const tierOf = (accList, aura) => {
      let t = -1;
      String(accList || '').split(',').forEach((k) => { const a = S().ACC[k.split('!')[0]]; if (a && a.tier != null) t = Math.max(t, a.tier); });
      if (S().AURAS[aura]) t = Math.max(t, S().AURAS[aura].tier);
      return t;
    };
    const infoOf = (r) => r.me ? { acc: (me.extra && me.extra.acc) || '', aura: myAura, title: myTitle } : { acc: (r.extra && r.extra.acc) || '', aura: (r.deco || {}).aura || '', title: (r.deco || {}).title || '' };
    function applyLooks() {
      all().forEach((r) => {
        if (!r.el) return;
        const inf = infoOf(r);
        let au = r.el.querySelector('.aura');
        if (S().AURAS[inf.aura]) {
          if (!au) { au = document.createElement('span'); r.el.insertBefore(au, r.el.firstChild); }
          au.className = 'aura a-' + inf.aura;
        } else if (au) au.remove();
        const t = tierOf(inf.acc, inf.aura);
        for (let i = 0; i < 6; i++) r.el.classList.toggle('tier' + i, i === t);
        r.mythic = t === 5 ? (/worldtree|worldbranch/.test(inf.aura + inf.acc) ? 'petal' : 'star') : '';
        let tt = r.el.querySelector('.nm .ttl2');
        if (inf.title) { if (!tt) { tt = document.createElement('span'); tt.className = 'ttl2'; const nm = r.el.querySelector('.nm'); if (nm) nm.appendChild(tt); } if (tt) tt.textContent = inf.title; }
        else if (tt) tt.remove();
      });
    }
    const fx = $('fx');
    setInterval(() => {
      all().forEach((r) => {
        if (!r.mythic || !r.walker || !r.el) return;
        const w = r.walker;
        if (!(Math.abs(w.walkV || 0) > 8 || w.mode === 'air' || w.act === 'run') || Math.random() < 0.3) return;
        const b = r.el.querySelector('.body'); if (!b) return;
        const rc = b.getBoundingClientRect();
        const p = document.createElement('i'); p.className = 'trail tr-' + r.mythic;
        p.style.left = (rc.left + rc.width / 2 + (Math.random() - 0.5) * rc.width * 0.6) + 'px'; p.style.top = (rc.bottom - 6) + 'px';
        fx.appendChild(p); setTimeout(() => p.remove(), 1200);
      });
    }, 160);

    function renderLooks() {
      const box = $('auraShop'); if (!box) return;
      const T = S().TIERS;
      let html = '';
      for (let t = T.length - 1; t >= 0; t--) {
        const ks = Object.entries(S().AURAS).filter(([, a]) => a.tier === t);
        if (!ks.length) continue;
        html += '<div class="tierh t' + t + '"><b>' + T[t][0] + '</b></div>' + ks.map(([k, a]) => {
          const has = aurasOwned.includes(k), on = myAura === k;
          return '<button type="button" data-aura="' + k + '" class="t' + t + (on ? ' on' : '') + (has ? '' : ' locked') + '"><span class="ic"><span class="aura demo a-' + k + '"></span></span><span class="nm3">' + a.label + '</span><span class="pr">' + (has ? (on ? '켜는 중' : '켜기') : a.box ? '상자 전용' : a.price + '하트') + '</span></button>';
        }).join('');
      }
      box.innerHTML = html;
      box.querySelectorAll('[data-aura]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.aura, a = S().AURAS[k];
        if (!aurasOwned.includes(k) && a.box) { api.toast('랜덤 상자에서만 나오는 오라예요 (시장 탭)', 2200); return; }
        if (!aurasOwned.includes(k)) {
          if (!api.spendHearts(a.price)) { api.toast('하트가 ' + a.price + '개 필요해요', 1600); return; }
          aurasOwned.push(k); store('eb_auras', aurasOwned);
          if (a.tier >= 4) { sysLog((a.tier === 5 ? '신화' : '전설') + ' 오라 "' + a.label + '"를 손에 넣었어요!', true); api.heartsBurst(me, 18); api.sfx('unlock'); }
          myAura = k;
        } else myAura = myAura === k ? '' : k;
        store('eb_aura', myAura); api.setExtra({ aura: myAura }); applyLooks(); renderLooks();
      }));
      const tb = $('titleList');
      if (tb) {
        tb.innerHTML = titles.length ? ['', ...titles].map((t) => '<button type="button" class="chip' + (myTitle === t ? ' on' : '') + '" data-title="' + esc(t) + '">' + (t ? esc(t) : '칭호 숨기기') + '</button>').join('')
          : '<p class="sub">가구 세트를 다 모으면 칭호를 얻어요. 방 탭 세트 목록을 확인해 보세요.</p>';
        tb.querySelectorAll('[data-title]').forEach((b) => b.addEventListener('click', () => { myTitle = b.dataset.title; store('eb_title', myTitle); api.setExtra({ title: myTitle }); applyLooks(); renderLooks(); }));
      }
    }
    function renderSets() {
      const box = $('setList'); if (!box) return;
      const have = placedTypes();
      box.innerHTML = Object.values(S().SETS).map((st) => {
        const n = st.items.filter((k) => have.has(k)).length, done = n === st.items.length;
        return '<div class="setrow' + (done ? ' done' : '') + '"><b>' + st.name + '</b><span class="sub">' + (done ? '완성! 효과 켜짐 · 칭호 "' + st.title + '"' : st.items.map((k) => (have.has(k) ? '✓' : '·') + (S().FURNI[k] ? S().FURNI[k].label : k)).join(' ')) + '</span><em>' + n + '/' + st.items.length + '</em></div>';
      }).join('');
    }

    // =============== 가구 공방 ===============
    let custom = load('eb_custom', []); if (!Array.isArray(custom)) custom = [];
    function registerCustom() {
      custom.forEach((c) => {
        const rows = c.t ? c.rows : trim(c.rows);
        if (rows) S().FURNI['c_' + c.id] = { label: c.name + (c.from ? ' (' + c.from + ' 작품)' : ''), price: 0, cat: 'custom', act: 'look', rows };
      });
    }
    function trim(rows) {
      if (!Array.isArray(rows) || rows.length !== WS_SIZE) return null;
      let r = rows.map((x) => String(x).slice(0, WS_SIZE).padEnd(WS_SIZE, '.').replace(new RegExp('[^.' + WS_CHARS.join('') + ']', 'g'), '.'));
      while (r.length && /^\.+$/.test(r[0])) r.shift();
      while (r.length && /^\.+$/.test(r[r.length - 1])) r.pop();
      if (!r.length) return null;
      let l = WS_SIZE, rt = 0; r.forEach((x) => { const a = x.search(/[^.]/), b = x.length - 1 - x.split('').reverse().join('').search(/[^.]/); if (a >= 0) { l = Math.min(l, a); rt = Math.max(rt, b); } });
      return r.map((x) => x.slice(l, rt + 1));
    }
    let wsCells = Array(WS_SIZE * WS_SIZE).fill('.'), wsPen = '1';
    function buildWorkshop() {
      const pad = $('wsPad'); if (!pad || pad.dataset.ready) return;
      pad.dataset.ready = '1';
      pad.innerHTML = wsCells.map((_, i) => '<i data-i="' + i + '"></i>').join('');
      let down = false;
      const paint = (e) => { const t = e.target.closest('i[data-i]'); if (!t) return; wsCells[+t.dataset.i] = wsPen; t.style.background = wsPen === '.' ? '' : S().FURNI_PAL[wsPen]; };
      pad.addEventListener('pointerdown', (e) => { down = true; paint(e); e.preventDefault(); });
      pad.addEventListener('pointerover', (e) => { if (down) paint(e); });
      window.addEventListener('pointerup', () => { down = false; });
      const pens = $('wsPens');
      pens.innerHTML = WS_CHARS.map((c) => '<button type="button" data-c="' + c + '" style="--c:' + S().FURNI_PAL[c] + '" aria-label="색"></button>').join('') + '<button type="button" data-c="." class="eraser">지우개</button>';
      pens.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { wsPen = b.dataset.c; pens.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
      pens.querySelector('button').setAttribute('aria-pressed', 'true');
      $('wsClear').addEventListener('click', () => { wsCells.fill('.'); pad.querySelectorAll('i').forEach((x) => { x.style.background = ''; }); });
      $('wsSave').addEventListener('click', () => {
        const rows = []; for (let y = 0; y < WS_SIZE; y++) rows.push(wsCells.slice(y * WS_SIZE, (y + 1) * WS_SIZE).join(''));
        if (!trim(rows)) { api.toast('먼저 그림을 그려주세요', 1500); return; }
        if (custom.filter((c) => !c.from).length >= 12) { api.toast('공방 작품은 12개까지 만들 수 있어요', 1800); return; }
        const name = ($('wsName').value.trim() || '나만의 가구').slice(0, 12);
        if (!api.spendHearts(WS_PRICE)) { api.toast('만드는 데 하트 ' + WS_PRICE + '개가 필요해요', 1800); return; }
        const id = Date.now().toString(36);
        custom.push({ id, name, rows }); store('eb_custom', custom); registerCustom();
        api.grantFurni('c_' + id);
        sysLog('공방에서 "' + name + '"을(를) 만들었어요! 방 탭 "내가 만든 것"에서 놓을 수 있어요.', true);
        api.sfx('unlock'); $('wsName').value = '';
        if (api.refreshRoom) api.refreshRoom();
        renderMine();
      });
    }
    // 내 작품: 친구 장터에 복사본을 팔 수 있어요 (원본은 그대로 남아요)
    const myKey = (c) => 'd:' + String(me.id).slice(0, 8) + '.' + c.id;
    function renderMine() {
      const box = $('wsMine'); if (!box) return;
      const mine = custom.filter((c) => !c.from);
      box.innerHTML = mine.length ? '<p class="sub">내 작품 · 장터에 올리면 친구들이 복사본을 사 갈 수 있어요</p><ul class="wsmine">' + mine.map((c) => {
        const rows = trim(c.rows); if (!rows) return '';
        const listed = api.listedOf ? api.listedOf(myKey(c)) : 0;
        return '<li><span class="ic">' + S().sprite(rows, S().FURNI_PAL, 2) + '</span><b>' + esc(c.name) + '</b>' + (listed ? '<em>장터에 ' + listed + '개</em>' : '') +
          '<input type="number" min="1" value="50" class="wp" aria-label="가격"><input type="number" min="1" max="20" value="3" class="wn" aria-label="개수"><button type="button" class="btn sm primary" data-sell="' + c.id + '">팔기</button></li>';
      }).join('') + '</ul><p class="hint">가격은 하나당 하트, 개수는 팔 복사본 수예요. 내 앱이 켜져 있을 때 팔려요.</p>' : '';
      box.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => {
        const c = custom.find((x) => x.id === b.dataset.sell); if (!c) return;
        const li = b.closest('li'); const p = Math.round(+li.querySelector('.wp').value), n = Math.round(+li.querySelector('.wn').value);
        if (api.listItem) api.listItem(myKey(c), Math.max(1, Math.min(20, n)), p);
        setTimeout(renderMine, 100);
      }));
    }
    api.design = {
      get: (key) => { const c = custom.find((x) => !x.from && myKey(x) === key); if (!c) { const b = custom.find((x) => x.key === key); return b ? [b.name, b.rows] : null; } const r = trim(c.rows); return r ? [c.name, r] : null; },
      mine: (key) => !!custom.find((x) => !x.from && myKey(x) === key),
      give: (key, data, n, seller) => {
        if (!data) return;
        let c = custom.find((x) => x.key === key);
        if (!c) { c = { id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 99), key, name: data[0], rows: data[1], t: 1, from: String(seller || '친구').slice(0, 10) }; custom.push(c); store('eb_custom', custom); registerCustom(); }
        for (let i = 0; i < (n || 1); i++) api.grantFurni('c_' + c.id);
        if (api.refreshRoom) api.refreshRoom();
      }
    };
    function onTab(name) {
      if (name === 'deco') renderLooks();
      if (name === 'room') { renderSets(); buildWorkshop(); renderMine(); }
    }
    function onPresence(rec, p) {
      rec.deco = { aura: S().AURAS[p.aura] ? p.aura : '', title: typeof p.title === 'string' ? p.title.slice(0, 16) : '' };
      applyLooks();
    }

    registerCustom();
    todTick(); setInterval(todTick, 60000);
    setTimeout(setTick, 1500); setInterval(setTick, 5000);
    api.setExtra({ aura: myAura, title: myTitle });
    setTimeout(applyLooks, 600); setInterval(applyLooks, 5000);
    return { onTab, onPresence, applyLooks, WS_CHARS, trim, grantAura: (k) => { if (!aurasOwned.includes(k)) { aurasOwned.push(k); store('eb_auras', aurasOwned); } }, get aura() { return myAura; }, get title() { return myTitle; } };
  }
  root.EB_DECO = { init };
})(typeof window !== 'undefined' ? window : globalThis);
