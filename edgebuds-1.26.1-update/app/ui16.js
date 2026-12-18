// 1.16 UI 대격변: 홈 화면, 탭 알약 애니메이션, 화면 전환, 설명 접기, 크기 조절, 단축키, 기능 찾기
(function (root) {
  root.EB_UI16 = {
    init(api) {
      const $ = (id) => document.getElementById(id);
      const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
      const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 무시 */ } };
      const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const panel = $('panel');
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const ORDER = ['home', 'chat', 'play', 'sea', 'shop', 'friends'];

      // ---------- 선택 표시 알약: 누른 탭으로 미끄러지듯 이동해요 ----------
      function slidePill(bar, pillSel, btnSel, instant) {
        if (!bar || bar.hidden || !bar.offsetWidth) return;
        const pill = bar.querySelector(pillSel), b = bar.querySelector(btnSel);
        if (!pill) return;
        if (!b) { pill.style.opacity = '0'; return; }
        const r = b.getBoundingClientRect(), n = bar.getBoundingClientRect();
        if (instant || !pill.dataset.ok) pill.style.transition = 'none';
        pill.style.opacity = '1';
        pill.style.width = r.width + 'px'; pill.style.height = r.height + 'px';
        pill.style.transform = 'translate(' + (r.left - n.left) + 'px,' + (r.top - n.top) + 'px)';
        if (instant || !pill.dataset.ok) { void pill.offsetWidth; pill.style.transition = ''; pill.dataset.ok = '1'; }
      }
      const tabsBar = () => document.querySelector('.tabs.t5');
      function pills(instant) {
        slidePill(tabsBar(), '.tpill', '[aria-selected="true"]', instant);
        slidePill($('shopBar'), '.spill', '[aria-selected="true"]', instant);
      }
      window.addEventListener('resize', () => pills(true));

      // ---------- 화면 전환: 방향에 맞춰 살짝 밀려 들어와요 ----------
      function enter(el, dir) {
        if (!el || reduce) return;
        el.style.setProperty('--dir', dir);
        el.classList.remove('vin'); void el.offsetWidth; el.classList.add('vin');
        Array.from(el.children).slice(0, 9).forEach((c, i) => { c.style.setProperty('--i', i); c.classList.remove('stg'); void c.offsetWidth; c.classList.add('stg'); });
      }
      function onTab(name, prev, el) {
        requestAnimationFrame(() => pills(false));
        if (prev !== name) enter(el, ORDER.indexOf(name) >= ORDER.indexOf(prev) ? 1 : -1);
        if (name === 'home') renderHome();
        setTimeout(() => foldHints(el), 0);
        badge();
      }

      // ---------- 홈: 오늘 할 일을 한 화면에, 버튼 한 번으로 ----------
      function actions() {
        const L = [];
        const F = api.farm && api.farm.status ? api.farm.status() : null;
        if (F) {
          if (!F.plots) L.push({ ic: '🌱', t: '텃밭 만들기', s: '작물을 키워 팔 수 있어요', b: '가기', go: () => go('sea', 'farm') });
          else {
            if (F.ready) L.push({ ic: '🌾', t: '작물 ' + F.ready + '개 수확', s: '다 자랐어요', b: '수확', act: () => { api.farm.harvestAll(); } });
            if (!F.wet && F.plots) L.push({ ic: '💧', t: '텃밭 ' + F.plots + '칸 물 주기', s: '물을 주면 24시간 동안 자라요', b: '물 주기', act: () => { api.farm.waterNow(); } });
            if (F.inv) L.push({ ic: '🧺', t: '창고 작물 ' + F.inv + '개', s: '전부 팔면 ' + F.invValue.toLocaleString() + '하트', b: '다 팔기', act: () => { api.farm.sellAllCrops(); } });
          }
        }
        if (api.aqua && api.aqua.feedReady && api.aqua.feedReady()) L.push({ ic: '🐠', t: '어항 먹이 주기', s: '물고기 ' + api.aqua.tankList().length + '마리 · 하트 방울이 올라와요', b: '먹이 주기', act: () => { api.aqua.feed(); } });
        const pcl = api.pass && api.pass.claimable ? api.pass.claimable() : 0;
        if (pcl) L.push({ ic: '🎟', t: '시즌 패스 보상 ' + pcl + '개', s: '레벨이 올랐어요', b: '받기', act: () => { api.pass.claimAll(); } });
        if (api.pass && api.pass.coClaimable && api.pass.coClaimable()) L.push({ ic: '🤝', t: '협동 퀘스트 성공!', s: '하트 150 + 패스 경험치', b: '받으러', go: () => go('friends') });
        const pt = api.pass && api.pass.petTodo ? api.pass.petTodo() : 0;
        if (pt) L.push({ ic: '🐾', t: '펫 쓰다듬기 ' + pt + '번 남음', s: '펫이 자라면 왕관 · 날개가 생겨요', b: '가기', go: () => go('shop', 'char'), soft: true });
        const pc = api.aqua && api.aqua.pouchCount ? api.aqua.pouchCount() : 0;
        if (pc) L.push({ ic: '✨', t: '변이 물고기 ' + pc + '마리 보관 중', s: '어항에 넣어 보세요', b: '가기', go: () => go('sea', 'aqua') });
        if (api.together && api.together.weekClaimable && api.together.weekClaimable()) L.push({ ic: '🏆', t: '주간 목표 보상 받기', s: '친구들과 함께 채웠어요', b: '받으러', go: () => go('friends', null, '#weekBox') });
        const xs = api.xmas && api.xmas.unsent ? api.xmas.unsent() : 0;
        if (xs) L.push({ ic: '🎁', t: '선물 보낼 친구 ' + xs + '명', s: '크리스마스 이벤트', b: '가기', go: () => go('home', null, '#xmasBox') });
        if (api.together && api.together.inBreak && api.together.inBreak()) L.push({ ic: '⏰', t: '지금 쉬는 시간', s: '같이 놀면 하트 +10', b: '놀이', go: () => go('play') });
        const sl = api.together && api.together.soloLeft ? api.together.soloLeft() : 0;
        if (sl) L.push({ ic: '🎮', t: '혼자 놀기로 하트 ' + sl + '개 더', s: '오늘 남은 만큼', b: '놀이', go: () => go('play', null, '#soloBox') });
        const tk = api.casino && api.casino.tickets ? api.casino.tickets() : 0;
        if (tk) L.push({ ic: '🎟', t: '도박장 티켓 ' + tk + '장', s: '자정에 다시 채워져요', b: '도박장', go: () => go('play', null, '#casinoBox'), soft: true });
        return L;
      }
      const urgent = () => actions().filter((a) => !a.soft && !/혼자 놀기/.test(a.t)).length;
      function greet() {
        const h = new Date().getHours();
        return h < 5 ? '늦은 밤이에요' : h < 11 ? '좋은 아침이에요' : h < 17 ? '좋은 오후예요' : h < 21 ? '좋은 저녁이에요' : '오늘도 수고했어요';
      }
      function peerState(r) {
        const w = r.walker; if (r.status === 'away') return '자리 비움';
        if (!w) return '접속 중';
        if (w.away || w.act === 'nap') return '자는 중';
        if (w.act === 'study' || r.studying) return '공부 중';
        if (w.act === 'fish') return '낚시 중';
        return '접속 중';
      }
      let homeT = 0;
      function renderHome() {
        const box = $('homeBox'); if (!box) return;
        const L = actions(), me = api.me;
        const td = root.EB_TODAY ? root.EB_TODAY() : null;
        const fishName = td && root.EB_SPRITES && root.EB_SPRITES.FISH[td.fish] ? (root.EB_SPRITES.FISH[td.fish][0] || '') : '';
        const cropName = td && api.farm && api.farm.cropName ? api.farm.cropName(td.crop) : '';
        const peers = Array.from((api.peers || new Map()).values());
        let h = '<div class="hgreet"><div><b>' + esc(greet()) + ', ' + esc(me.name) + '</b><span>' + new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }) + '</span></div>' +
          '<button type="button" class="hsearch" data-search aria-label="기능 찾기"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>찾기 <kbd>Ctrl K</kbd></button></div>';
        const nAct = L.filter((x) => x.act).length;
        h += '<section class="card hcard"><header class="ch"><b>오늘 할 일</b><span class="sub">' + (L.length ? L.length + '개' : '') + '</span>' + (nAct >= 2 ? '<button type="button" class="btn sm primary" data-allact>바로 되는 ' + nAct + '개 한 번에</button>' : '') + '</header>';
        h += L.length ? '<ul class="hacts">' + L.map((a, i) => '<li class="' + (a.soft ? 'soft' : '') + '"><span class="hic">' + a.ic + '</span><span class="ht"><b>' + esc(a.t) + '</b><span>' + esc(a.s) + '</span></span><button type="button" class="btn sm' + (a.act ? ' primary' : '') + '" data-a="' + i + '">' + esc(a.b) + '</button></li>').join('') + '</ul>'
          : '<p class="hdone">오늘 할 일을 다 했어요 🎉</p>';
        h += '</section>';
        if (td) h += '<div class="htiles"><div class="htile"><span>오늘의 물고기</span><b>' + esc(fishName || '?') + '</b><em>2배</em></div><div class="htile"><span>오늘의 작물</span><b>' + esc(cropName || '?') + '</b><em>2배</em></div></div>';
        h += '<section class="card hcard"><header class="ch"><b>지금 접속한 친구</b><span class="sub">' + peers.length + '명</span></header>' +
          (peers.length ? '<div class="hpeers">' + peers.slice(0, 8).map((r) => '<button type="button" class="hpeer" data-peer="' + esc(r.id) + '"><span class="hav">' + (api.avatar ? api.avatar(r.animal) : '') + '</span><b>' + esc(r.name) + '</b><span>' + peerState(r) + '</span></button>').join('') + '</div>'
            : '<p class="hdone soft">아직 아무도 없어요. 초대 코드를 친구에게 알려주세요.</p>') + '</section>';
        box.innerHTML = h;
        const allb = box.querySelector('[data-allact]');
        if (allb) allb.addEventListener('click', () => { const n = L.filter((x) => x.act).map((x) => { try { x.act(); return 1; } catch (e) { return 0; } }).length; api.toast('할 일 ' + n + '개를 한 번에 했어요', 1800); setTimeout(renderHome, 400); });
        box.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
          const a = L[+b.dataset.a]; if (!a) return;
          if (a.act) { b.classList.add('done'); a.act(); setTimeout(() => { renderHome(); badge(); }, 380); } else if (a.go) a.go();
        }));
        box.querySelectorAll('[data-peer]').forEach((b) => b.addEventListener('click', () => go('friends')));
        const sb = box.querySelector('[data-search]'); if (sb) sb.addEventListener('click', openSearch);
        badge();
      }
      setInterval(() => { if (!panel.hidden && api.curTab && api.curTab() === 'home') renderHome(); else badge(); }, 20000);

      // 숫자 배지: 처리할 일이 있으면 홈 탭에 숫자
      function badge() {
        const b = document.querySelector('.tabs [data-tab=home]'); if (!b) return;
        const n = urgent();
        let d = b.querySelector('.tnum');
        if (n > 0) { if (!d) { d = document.createElement('i'); d.className = 'tnum'; b.appendChild(d); } if (d.textContent !== String(n)) { d.textContent = n; d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); } }
        else if (d) d.remove();
      }
      setTimeout(badge, 2500);

      // ---------- 이동 도우미 ----------
      function go(tab, sub, sel) {
        if (panel.hidden && api.openTab) api.openTab(tab, ['trade', 'box', 'deco', 'char', 'room', 'col'].includes(sub) ? sub : undefined);
        else api.showTab(tab, ['trade', 'box', 'deco', 'char', 'room', 'col'].includes(sub) ? sub : undefined);
        if (tab === 'sea' && sub && api.marketSub) api.marketSub(sub);
        if (sel) setTimeout(() => {
          const el = document.querySelector(sel); if (!el) return;
          const sc = el.closest('.tabp'); if (sc) sc.scrollTo({ top: Math.max(0, el.offsetTop - sc.offsetTop - 8), behavior: reduce ? 'auto' : 'smooth' });
          el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
        }, 120);
      }

      // ---------- 설명 접기: 회색 설명은 ? 뒤로 ----------
      function foldHints(scope) {
        (scope || document).querySelectorAll('.card').forEach((card) => {
          if (card.dataset.fold) return;
          const hints = Array.from(card.querySelectorAll(':scope > .hint, :scope > p.hint'));
          if (!hints.length) return;
          card.dataset.fold = '1';
          hints.forEach((p) => p.classList.add('fh'));
          const q = document.createElement('button');
          q.type = 'button'; q.className = 'qbtn'; q.textContent = '?'; q.setAttribute('aria-label', '설명 보기'); q.setAttribute('aria-expanded', 'false');
          q.addEventListener('click', (e) => { e.stopPropagation(); const on = card.classList.toggle('showhint'); q.setAttribute('aria-expanded', String(on)); });
          const hd = card.querySelector(':scope > .ch, :scope > header');
          if (hd) hd.appendChild(q); else { card.classList.add('qpos'); card.appendChild(q); }
        });
      }
      let foldT = 0;
      new MutationObserver(() => { clearTimeout(foldT); foldT = setTimeout(() => { const el = document.querySelector('.tabp:not([hidden])'); if (el) foldHints(el); }, 60); })
        .observe(panel, { childList: true, subtree: true });

      // ---------- 크기 조절: 오른쪽 아래 모서리를 끌어요. 넓으면 왼쪽 세로 메뉴로 바뀌어요 ----------
      const MINW = 360, MINH = 440;
      function applySize() {
        const sz = load('eb_panelsize', null);
        if (sz) { panel.style.width = sz.w + 'px'; panel.style.height = sz.h + 'px'; panel.style.maxHeight = 'none'; }
        else { panel.style.width = ''; panel.style.height = ''; panel.style.maxHeight = ''; }
        const wide = (sz ? sz.w : panel.offsetWidth) >= 640;
        panel.classList.toggle('wide', wide);
        panel.classList.toggle('two', (sz ? sz.w : panel.offsetWidth) >= 860);
        requestAnimationFrame(mason);
        requestAnimationFrame(() => pills(true));
      }
      // ---------- 두 줄일 때 벽돌 쌓기: 짧은 카드 아래에 빈칸이 안 생기게 ----------
      const GAP = 12, ROW = 4;
      function masonBox(box) {
        if (!box || box.hidden) return;
        const on = panel.classList.contains('two') && getComputedStyle(box).display === 'grid' && getComputedStyle(box).gridAutoRows === ROW + 'px';
        box.classList.toggle('mason', on);
        Array.from(box.children).forEach((c) => {
          if (!on) { c.style.gridRowEnd = ''; return; }
          if (c.hidden || getComputedStyle(c).display === 'none') return;
          const h = c.getBoundingClientRect().height;
          c.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((h + GAP) / ROW));
        });
      }
      let mRaf = 0;
      function mason() {
        cancelAnimationFrame(mRaf);
        mRaf = requestAnimationFrame(() => { const t = document.querySelector('.tabp:not([hidden])'); masonBox(t); masonBox(t && t.querySelector('.homebox')); });
      }
      // 카드 내용이 바뀌거나 접기 카드가 열릴 때도 다시 쌓아요
      const ro = new ResizeObserver(() => { if (panel.classList.contains('two')) mason(); });
      const watch = () => { ro.disconnect(); if (!panel.classList.contains('two')) return; const t = document.querySelector('.tabp:not([hidden])'); if (!t) return; Array.from(t.children).forEach((c) => ro.observe(c)); const hb = t.querySelector('.homebox'); if (hb) Array.from(hb.children).forEach((c) => ro.observe(c)); };
      new MutationObserver(() => { if (panel.classList.contains('two')) { watch(); mason(); } }).observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      api.mason = mason;
      const rz = $('pResize');
      if (rz) {
        let d = null;
        rz.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
          const r = panel.getBoundingClientRect();
          store('eb_panelpos', { x: r.left, y: r.top }); if (root.EB_PANELPOS) root.EB_PANELPOS();
          d = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }; rz.setPointerCapture(e.pointerId); panel.classList.add('resizing');
        });
        rz.addEventListener('pointermove', (e) => {
          if (!d) return;
          const w = Math.round(Math.max(MINW, Math.min(window.innerWidth - 20, d.w + e.clientX - d.x)));
          const hgt = Math.round(Math.max(MINH, Math.min(window.innerHeight - 20, d.h + e.clientY - d.y)));
          store('eb_panelsize', { w, h: hgt }); applySize();
        });
        const end = () => { if (!d) return; d = null; panel.classList.remove('resizing'); pills(true); };
        rz.addEventListener('pointerup', end); rz.addEventListener('pointercancel', end);
        rz.addEventListener('dblclick', () => { localStorage.removeItem('eb_panelsize'); applySize(); });
      }
      applySize();

      // ---------- 기능 찾기 (Ctrl+K) ----------
      const sett = (sel) => () => { const b = $('toSettings'); if (b) b.click(); if (sel) setTimeout(() => { const el = document.querySelector(sel); if (el) { el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); const c = el.closest('label') || el; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }, 120); };
      const E = [
        ['🏠', '홈', '오늘 할일 대시보드', () => go('home')],
        ['⏱', '집중 타이머', '공부 스터디 뽀모도로 여행 엽서', () => go('home', null, '.card.focus')],
        ['✅', '할 일 목록', '투두 todo', () => go('home', null, '#todoForm')],
        ['🎯', '오늘의 미션', '미션 상자 출석', () => go('home', null, '#missionBox')],
        ['🎄', '크리스마스 이벤트', '눈송이 교환소 선물', () => go('home', null, '#xmasBox')],
        ['💬', '채팅', '메시지 대화', () => go('chat')],
        ['🎮', '혼자 놀기', '미니게임 하트받기 순무점프 짝맞추기 눈사람', () => go('play', null, '#soloBox')],
        ['🏆', '랭킹', '리더보드 1등 순위', () => { go('play', null, '#soloBox'); if (api.together && api.together.showBoard) setTimeout(() => api.together.showBoard(), 200); }],
        ['🎰', '도박장', '카지노 슬롯 블랙잭 룰렛 홀짝 하이로우 경마 동물경주 티켓', () => go('play', null, '#casinoBox')],
        ['🎟', '티켓 사기', '도박장 티켓 구매', () => go('play', null, '.tbuy')],
        ['👥', '같이 하는 미니게임', '별잡기 타자경주 암산 라이어 주사위', () => go('play')],
        ['🌾', '텃밭', '농사 작물 물주기 수확 창고', () => go('sea', 'farm')],
        ['🎣', '물고기 가방', '낚시 물고기 팔기 자랑', () => go('sea', 'bag')],
        ['🐠', '어항', '어항 먹이 변이 수입', () => go('sea', 'aqua')],
        ['🛒', '장터', '거래 팔기 사기 디자인', () => go('shop', 'trade')],
        ['🎁', '상자', '뽑기 랜덤 신화', () => go('shop', 'box')],
        ['👕', '캐릭터 꾸미기', '스킨 순무 성장 옷 모자', () => go('shop', 'char')],
        ['🛋', '방 꾸미기', '배경 가구 장식 하늘 벽 연못 용의성역', () => go('shop', 'room')],
        ['📚', '컬렉션', '도감 업적 수집', () => go('shop', 'col')],
        ['🧑‍🤝‍🧑', '친구', '프로필 친구목록', () => go('friends')],
        ['📈', '주간 공동 목표', '같이 공부 목표', () => go('friends', null, '#weekBox')],
        ['⚙️', '설정', '이름 캐릭터 그룹 코드', sett()],
        ['❔', '등급과 확률 안내', '희귀도 등급 확률 가격 ?', () => root.EB_TIERGUIDE && root.EB_TIERGUIDE.open()],
        ['🎵', '배경 소리', '음악 소리 끄기 배경 음악 브금 켜기', sett('#eAmb')],
        ['🔋', '절전 모드', '배터리 절약 절전 노트북 전기 아끼기 저전력', sett('#eSaver')],
        ['🐉', '용 방문', '검은 용 정오 자정 끄기', sett('#eDragon')],
        ['📰', '새 소식', '패치노트 업데이트', () => { const b = $('eNotes'); if (b) b.click(); }],
      ];
      const norm = (t) => String(t).toLowerCase().replace(/\s+/g, '');
      let sel = 0, shown = [];
      const ps = $('pSearch'), pin = $('psInput'), plist = $('psList');
      function list() {
        const q = norm(pin.value);
        // 이름이 맞는 걸 먼저: 이름이 똑같음 > 이름이 그걸로 시작 > 이름에 들어 있음 > 설명에만 있음
        const rank = (e) => { const t = norm(e[1]); return t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : 3; };
        shown = q ? E.filter((e) => norm(e[1] + e[2]).includes(q)).map((e, i) => [rank(e), i, e]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]) : E.slice(0, 8);
        sel = Math.min(sel, Math.max(0, shown.length - 1));
        plist.innerHTML = shown.length ? shown.slice(0, 9).map((e, i) => '<li role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span class="pic">' + e[0] + '</span><b>' + esc(e[1]) + '</b><span>' + esc(e[2].split(' ').slice(0, 3).join(' · ')) + '</span></li>').join('')
          : '<li class="none">찾는 기능이 없어요</li>';
        plist.querySelectorAll('[data-i]').forEach((li) => { li.addEventListener('mouseenter', () => { sel = +li.dataset.i; mark(); }); li.addEventListener('click', () => pick(+li.dataset.i)); });
      }
      const mark = () => plist.querySelectorAll('[data-i]').forEach((li) => li.setAttribute('aria-selected', String(+li.dataset.i === sel)));
      function openSearch() {
        if (!ps) return;
        if (panel.hidden && api.openTab) api.openTab(api.curTab ? api.curTab() : 'home');
        ps.hidden = false; ps.classList.remove('out'); pin.value = ''; sel = 0; list(); setTimeout(() => pin.focus(), 20);
      }
      function closeSearch() { if (!ps || ps.hidden) return; ps.classList.add('out'); setTimeout(() => { ps.hidden = true; ps.classList.remove('out'); }, reduce ? 0 : 140); }
      function pick(i) { const e = shown[i]; if (!e) return; closeSearch(); setTimeout(e[3], 60); }
      if (pin) {
        pin.addEventListener('input', () => { sel = 0; list(); });
        pin.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); mark(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSearch(); }
        });
        ps.addEventListener('click', (e) => { if (e.target === ps) closeSearch(); });
      }

      // ---------- 단축키 ----------
      window.addEventListener('keydown', (e) => {
        if (panel.hidden) return;
        const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
        if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (ps && !ps.hidden) closeSearch(); else openSearch(); return; }
        if (typing) return;
        if (e.key === '/') { e.preventDefault(); openSearch(); return; }
        if (e.key === 'Escape') { if (ps && !ps.hidden) closeSearch(); else if (!document.querySelector('.casino, .lboard, .solo, .mathpick, .notes')) { const c = $('pclose'); if (c) c.click(); } return; }
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const n = +e.key; if (n >= 1 && n <= 6 && api.showTab) { e.preventDefault(); go(ORDER[n - 1]); }
      });

      // ---------- 하트 숫자: 톡 튀면서 올라가거나 내려가요 ----------
      const hh = $('hdrHearts');
      window.EB_COUNT = (el, to) => {
        if (!el) return;
        const from = parseInt(String(el.dataset.v != null ? el.dataset.v : el.textContent).replace(/\D/g, ''), 10);
        el.dataset.v = to;
        if (reduce || isNaN(from) || from === to || el.offsetParent === null) { cancelAnimationFrame(el._raf); el.textContent = to.toLocaleString(); return; }
        const p = el.closest('.hpill'); if (p) { p.classList.remove('bump', 'up', 'down'); void p.offsetWidth; p.classList.add('bump', to > from ? 'up' : 'down'); }
        const t0 = performance.now(), dur = Math.min(700, 260 + Math.abs(to - from) * 4);
        cancelAnimationFrame(el._raf);
        const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e).toLocaleString(); if (k < 1) el._raf = requestAnimationFrame(step); };
        el._raf = requestAnimationFrame(step);
      };
      if (hh) hh.dataset.v = parseInt(hh.textContent.replace(/\D/g, ''), 10) || 0;

      // ---------- 작은 탭(텃밭/물고기/어항, 밭/창고 등)도 알약이 미끄러져요 ----------
      const SEG_ATTR = ['data-msub', 'data-fv', 'data-sub'];
      const segPrev = {};
      document.addEventListener('click', (e) => {
        const b = e.target.closest('.subtabs button'); if (!b || reduce) return;
        const bar = b.parentElement, attr = SEG_ATTR.find((a) => b.hasAttribute(a)); if (!attr) return;
        const old = bar.querySelector('[aria-selected="true"]'); if (!old || old === b) return;
        const old2 = Array.from(bar.children).filter((x) => x.tagName === 'BUTTON');
        const dir = old2.indexOf(b) >= old2.indexOf(old) ? 1 : -1;
        segPrev[attr] = { x: old.offsetLeft, w: old.offsetWidth, h: old.offsetHeight, y: old.offsetTop };
        const val = b.getAttribute(attr);
        requestAnimationFrame(() => {
          const nb = Array.from(document.querySelectorAll('.subtabs [' + attr + '="' + val + '"]')).find((x) => x.offsetParent); if (!nb) return;
          const nbar = nb.parentElement, P = segPrev[attr];
          let pill = nbar.querySelector(':scope > .sgpill');
          if (!pill) { pill = document.createElement('i'); pill.className = 'sgpill'; pill.setAttribute('aria-hidden', 'true'); nbar.prepend(pill); pill.style.transition = 'none'; pill.style.width = P.w + 'px'; pill.style.height = P.h + 'px'; pill.style.transform = 'translate(' + P.x + 'px,' + P.y + 'px)'; void pill.offsetWidth; pill.style.transition = ''; }
          nbar.classList.add('haspill');
          pill.style.width = nb.offsetWidth + 'px'; pill.style.height = nb.offsetHeight + 'px'; pill.style.transform = 'translate(' + nb.offsetLeft + 'px,' + nb.offsetTop + 'px)';
          soft(nb.closest('.tabp'), dir, nbar);
        });
      }, true);
      // 같은 탭 안에서 내용이 바뀔 때: 카드들이 살짝 겹쳐 떠올라요
      function soft(el, dir, skipBar) {
        if (!el || reduce) return;
        let n = 0;
        Array.from(el.querySelectorAll(':scope > *, :scope > #marketBox > *, :scope > .subp:not([hidden]) > *')).forEach((c) => {
          if (n > 8 || c === skipBar || c.hidden || c.id === 'marketBox' || c.classList.contains('subp') || c.classList.contains('subtabs') || c.classList.contains('todaybar') || !c.offsetParent) return;
          if (skipBar && !(skipBar.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
          c.style.setProperty('--i', n++); c.style.setProperty('--sd', dir); c.classList.remove('sft'); void c.offsetWidth; c.classList.add('sft');
        });
      }
      api.ui16soft = (dir) => soft(document.querySelector('.tabp:not([hidden])'), dir || 1, $('shopBar'));

      setTimeout(() => { pills(true); foldHints(document.querySelector('.tabp:not([hidden])')); }, 400);
      return { onTab, renderHome, openSearch, badge, applySize, soft: api.ui16soft };
    }
  };
})(window);
