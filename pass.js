// 1.20: 시즌 패스 · 주간 협동 퀘스트 · 펫 키우기 · 백업과 복구
(function (root) {
  const S = () => root.EB_SPRITES;
  const ACH = () => root.EB_ACH;
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const monthKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };

  // ---------- 시즌 패스 ----------
  // 놀면 쌓이는 패스 경험치 (하루 최대 DAY_CAP)
  const PXP = { msg: 2, games: 10, wins: 10, fish: 8, harvest: 4, studyMin: 1, todo: 6, pet: 2, throw: 1, gift: 10, hug: 3, doodle: 4, emote: 1, poke: 1, stack: 3, days: 30 };
  const DAY_CAP = 260, PER_LV = 120, MAX_LV = 30;
  // 레벨 보상 (없는 레벨은 하트 15)
  const REWARDS = {
    3: ['throw', 'banana', '바나나 껍질 (던지기)'], 5: ['throw', 'pillow', '베개 (던지기)'], 8: ['stk', 'baby', '아기 순무 이모티콘 팩'],
    10: ['acc', 'rod', '낚싯대'], 12: ['throw', 'pie', '크림 파이 (던지기)'], 15: ['aura', 'bubbles', '비눗방울 오라'],
    18: ['stk', 'sunmu', '잠옷 순무 이모티콘 팩'], 20: ['acc', 'starwings', '별빛 망토'], 22: ['hearts', 300, '하트 300'],
    25: ['throw', 'kiss', '뽀뽀 (던지기)'], 28: ['aura', 'heartstorm', '하트 폭풍 오라'], 30: ['acc', 'rainbowhalo', '무지개 고리 (신화)']
  };
  const MONTH_NAME = ['', '새해', '초콜릿', '봄바람', '벚꽃', '초록', '여름 바다', '한여름 밤', '수박', '가을 소풍', '단풍', '첫눈', '겨울 왕국'];

  // ---------- 주간 협동 퀘스트 ----------
  // [기록, 이름, 한 사람당 목표, 아이콘]
  const QUESTS = [['fish', '다 같이 물고기 낚기', 12, '🎣'], ['harvest', '다 같이 작물 수확하기', 16, '🥕'], ['msg', '다 같이 채팅하기', 40, '💬'], ['games', '다 같이 게임하기', 8, '🎮'],
    ['studyMin', '다 같이 공부하기 (분)', 120, '📚'], ['throw', '다 같이 던지기', 30, '🎯'], ['todo', '다 같이 할 일 끝내기', 10, '✅'], ['pet', '다 같이 쓰다듬기', 15, '🤗']];
  const CO_REWARD = 150;

  // ---------- 펫 ----------
  const PET_LV = [0, 60, 180, 400, 800];   // Lv1~5 경험치
  const FEED_COST = 5, FEED_MAX = 3, PAT_MAX = 6;

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;
    const toast = (t, ms) => api.toast(t, ms || 1800);

    // ===== 시즌 패스 =====
    let ps = load('eb_pass', null);
    if (!ps || ps.m !== monthKey()) ps = { m: monthKey(), xp: 0, day: '', dxp: 0, got: [] };
    const lvOf = (xp) => Math.min(MAX_LV, Math.floor(xp / PER_LV));
    function addPass(n, quiet) {
      if (ps.m !== monthKey()) ps = { m: monthKey(), xp: 0, day: '', dxp: 0, got: [] };
      if (ps.day !== dayKey()) { ps.day = dayKey(); ps.dxp = 0; }
      const room = Math.max(0, DAY_CAP - ps.dxp), add = Math.min(room, Math.round(n));
      if (add <= 0) return;
      const before = lvOf(ps.xp);
      ps.xp += add; ps.dxp += add; store('eb_pass', ps);
      const after = lvOf(ps.xp);
      if (after > before && !quiet) { toast('🎟 시즌 패스 Lv.' + after + '! 홈에서 보상을 받아요', 2400); api.sfx && api.sfx('unlock'); }
      renderPass();
    }
    function grant(r) {
      const [type, k] = r;
      if (type === 'hearts') api.addHearts(k, '시즌 패스 보상');
      else if (type === 'throw') { const o = load('eb_throws', []); if (!o.includes(k)) store('eb_throws', o.concat([k])); }
      else if (type === 'stk') { const o = load('eb_stkpacks', []); if (!o.includes(k)) store('eb_stkpacks', o.concat([k])); }
      else if (type === 'acc') api.grantAcc(k);
      else if (type === 'aura') api.grantAura(k);
    }
    function claim(lv) {
      if (ps.got.includes(lv) || lvOf(ps.xp) < lv) return false;
      ps.got.push(lv); store('eb_pass', ps);
      grant(REWARDS[lv] || ['hearts', 15]);
      return true;
    }
    function renderPass() {
      const box = $('passBox'); if (!box || !box.offsetParent) return;
      const lv = lvOf(ps.xp), into = ps.xp - lv * PER_LV, d = new Date(), left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();
      const can = []; for (let i = 1; i <= lv; i++) if (!ps.got.includes(i)) can.push(i);
      let h = '<header class="ch"><b>🎟 ' + MONTH_NAME[d.getMonth() + 1] + ' 시즌 패스</b><span class="sub">Lv.' + lv + ' / ' + MAX_LV + ' · ' + left + '일 남음</span></header>' +
        '<div class="pbar"><i style="width:' + (lv >= MAX_LV ? 100 : Math.round(into * 100 / PER_LV)) + '%"></i><span>' + (lv >= MAX_LV ? '다 깼어요!' : into + ' / ' + PER_LV) + '</span></div>' +
        '<p class="sub">채팅 · 게임 · 낚시 · 수확 · 공부 · 할 일로 경험치가 쌓여요. 오늘 ' + (ps.day === dayKey() ? ps.dxp : 0) + ' / ' + DAY_CAP + '</p><div class="ptrack">';
      for (let i = 1; i <= MAX_LV; i++) {
        const r = REWARDS[i], got = ps.got.includes(i), open = i <= lv;
        h += '<button type="button" class="pstep' + (r ? ' big' : '') + (got ? ' got' : open ? ' open' : '') + '" data-lv="' + i + '"' + (open && !got ? '' : ' disabled') + ' title="' + esc(r ? r[2] : '하트 15') + '"><small>' + i + '</small>' + (r ? passIcon(r) : '<span class="pheart">♥</span>') + '</button>';
      }
      h += '</div>' + (can.length ? '<button type="button" class="btn primary wide" data-all>보상 ' + can.length + '개 모두 받기</button>' : '');
      box.innerHTML = h;
      const tr = box.querySelector('.ptrack'), cur = box.querySelector('.pstep.open:not(.got)') || box.querySelectorAll('.pstep')[Math.max(0, lv - 1)];
      if (tr && cur) tr.scrollLeft = cur.offsetLeft - tr.clientWidth / 2;
      box.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.lv; if (claim(i)) { toast('받았어요: ' + (REWARDS[i] ? REWARDS[i][2] : '하트 15'), 2000); renderPass(); } }));
      const all = box.querySelector('[data-all]');
      if (all) all.addEventListener('click', () => { const got = can.filter(claim); toast(got.length + '개 보상을 받았어요!', 2000); api.sfx && api.sfx('win'); renderPass(); });
    }
    function passIcon(r) {
      try {
        if (r[0] === 'acc' && S().ACC[r[1]]) return '<span class="pi">' + S().sprite(S().ACC[r[1]].rows, S().ACC_PAL, 2.5) + '</span>';
        if (r[0] === 'throw' && S().ITEMS[r[1]]) return '<span class="pi">' + S().sprite(S().ITEMS[r[1]].rows, S().ITEM_PAL, 2.5) + '</span>';
      } catch (e) { /* 무시 */ }
      return '<span class="pi em">' + ({ stk: '😊', aura: '✨', hearts: '💖' }[r[0]] || '🎁') + '</span>';
    }

    // ===== 주간 협동 퀘스트 =====
    const weekId = () => ACH().weekId();
    const weekNo = () => Math.floor(new Date(weekId().replace(/-(\d)(?!\d)/g, '-0$1')).getTime() / (7 * 864e5));
    const quest = () => QUESTS[((weekNo() % QUESTS.length) + QUESTS.length) % QUESTS.length];
    let co = load('eb_co', null);
    if (!co || co.w !== weekId()) co = { w: weekId(), n: 0, claimed: false };
    function addCo(k, v) {
      if (co.w !== weekId()) co = { w: weekId(), n: 0, claimed: false };
      if (k !== quest()[0]) return;
      co.n += v; store('eb_co', co);
      api.setExtra({ co: [co.w, Math.round(co.n)] });
      renderCo();
    }
    function members() {
      // 나 + 최근 2주 안에 본 그룹 친구들
      const cards = api.cardsRaw ? api.cardsRaw() : {}, rows = [[me.id, me.name, me.animal, Math.round(co.n)]];
      Object.keys(cards).forEach((id) => {
        const c = cards[id]; if (!c || Date.now() - c.last > 14 * 864e5) return;
        const cc = c.p && Array.isArray(c.p.co) && c.p.co[0] === co.w ? Math.max(0, Math.min(99999, +c.p.co[1] || 0)) : 0;
        rows.push([id, c.name, c.animal, cc]);
      });
      return rows;
    }
    function renderCo() {
      const box = $('coBox'); if (!box || !box.offsetParent) return;
      const q = quest(), ms = members(), goal = q[2] * Math.max(2, ms.length), sum = ms.reduce((a, r) => a + r[3], 0), done = sum >= goal;
      box.innerHTML = '<header class="ch"><b>' + q[3] + ' 이번 주 협동: ' + esc(q[1]) + '</b><span class="sub">' + Math.min(sum, goal) + ' / ' + goal + '</span></header>' +
        '<div class="pbar co"><i style="width:' + Math.min(100, Math.round(sum * 100 / goal)) + '%"></i></div>' +
        '<div class="cobars">' + ms.sort((a, b) => b[3] - a[3]).map((r) => '<span class="cob"><span class="av">' + api.avatar(r[2]) + '</span>' + esc(r[1]) + ' <b>' + r[3] + '</b></span>').join('') + '</div>' +
        (done ? (co.claimed ? '<p class="sub">✅ 이번 주 보상을 받았어요. 다음 주 월요일에 새 퀘스트!</p>' : '<button type="button" class="btn primary wide" data-coc>성공! 하트 ' + CO_REWARD + ' + 시즌 패스 경험치 받기</button>') : '<p class="sub">그룹이 다 같이 채우면 모두 하트 ' + CO_REWARD + '개와 시즌 패스 경험치를 받아요. 꺼져 있는 친구 몫도 같이 세요.</p>');
      const b = box.querySelector('[data-coc]');
      if (b) b.addEventListener('click', () => { if (co.claimed) return; co.claimed = true; store('eb_co', co); api.addHearts(CO_REWARD, '협동 퀘스트 성공'); ps.dxp = 0; addPass(150, true); toast('협동 성공! 하트 ' + CO_REWARD + '개', 2200); api.sfx && api.sfx('win'); renderCo(); });
    }

    // ===== 펫 키우기 =====
    let pets = load('eb_pets', {}) || {};
    const petLv = (k) => { const x = (pets[k] && pets[k].xp) || 0; let l = 1; PET_LV.forEach((t, i) => { if (x >= t) l = i + 1; }); return l; };
    root.EB_PETLV = (k) => (S().ACC[k] && S().ACC[k].at === 'pet' ? petLv(k) : 0);
    setTimeout(() => { if (api.syncAcc) api.syncAcc(); }, 0);
    const curPet = () => (api.equippedAcc ? api.equippedAcc() : []).find((k) => S().ACC[k] && S().ACC[k].at === 'pet');
    function petDay(k) { const p = pets[k] = pets[k] || { xp: 0 }; if (p.d !== dayKey()) { p.d = dayKey(); p.fed = 0; p.pat = 0; } return p; }
    function petXp(k, n) {
      const before = petLv(k), p = petDay(k);
      p.xp += n; store('eb_pets', pets);
      const after = petLv(k);
      if (after > before) {
        toast('🐾 ' + S().ACC[k].label + ' Lv.' + after + '!' + (after === 3 ? ' 작은 왕관이 생겼어요' : after === 5 ? ' 반짝 날개까지!' : ''), 2600);
        sysLog('내 펫 "' + S().ACC[k].label + '"이(가) Lv.' + after + '이 됐어요!', true);
        if (after >= 3 && api.syncAcc) api.syncAcc();
        api.sfx && api.sfx('unlock');
      }
    }
    function petFx(txt) {
      const el = me.el && me.el.querySelector('.body'); if (!el || !window.EB_THROWS) return;
      const r = el.getBoundingClientRect();
      window.EB_THROWS.burst(r.left + 6, r.bottom - 8, { n: 4, txt, c: ['#ff5d73', '#ff8ab0'], v: 30, g: -40, t: 1000, spread: 1.2, a0: -Math.PI / 2 });
      if (me.walker) me.walker.hop(220);
    }
    function renderPet() {
      const box = $('petBox'); if (!box || !box.offsetParent) return;
      const k = curPet();
      if (!k) { box.innerHTML = '<header class="ch"><b>🐾 내 펫</b></header><p class="sub">꾸미기 → 장신구 → 펫 칸에서 펫을 달면 여기서 키울 수 있어요. 키우면 Lv.3에 왕관, Lv.5에 날개가 생겨요.</p>'; return; }
      const p = petDay(k), lv = petLv(k), nxt = PET_LV[lv] || null, cur = PET_LV[lv - 1];
      box.innerHTML = '<header class="ch"><b>🐾 ' + esc(S().ACC[k].label) + ' · Lv.' + lv + '</b><span class="sub">' + (nxt ? (p.xp - cur) + ' / ' + (nxt - cur) : '최고 레벨!') + '</span></header>' +
        '<div class="petrow"><span class="petpic">' + S().sprite(petArt(k, lv), S().ACC_PAL, 5) + '</span><div class="petinfo">' +
        '<div class="pbar pet"><i style="width:' + (nxt ? Math.round((p.xp - cur) * 100 / (nxt - cur)) : 100) + '%"></i></div>' +
        '<div class="petbtns"><button type="button" class="btn sm" data-feed' + (p.fed >= FEED_MAX ? ' disabled' : '') + '>🍖 밥 주기 (♥' + FEED_COST + ') ' + p.fed + '/' + FEED_MAX + '</button><button type="button" class="btn sm" data-pat' + (p.pat >= PAT_MAX ? ' disabled' : '') + '>🤚 쓰다듬기 ' + p.pat + '/' + PAT_MAX + '</button></div>' +
        '<p class="sub">Lv.3 작은 왕관 · Lv.5 반짝 날개. 친구 화면에도 보여요.</p></div></div>';
      const f = box.querySelector('[data-feed]');
      if (f) f.addEventListener('click', () => { if (p.fed >= FEED_MAX) return; if (!api.spendHearts(FEED_COST)) { toast('하트가 모자라요', 1500); return; } p.fed++; petXp(k, 20); petFx('🍖'); renderPet(); });
      const t = box.querySelector('[data-pat]');
      if (t) t.addEventListener('click', () => { if (p.pat >= PAT_MAX) return; p.pat++; petXp(k, 6); petFx('♥'); renderPet(); });
    }
    function petArt(k, lv) {
      // 미리보기용: 실제 캐릭터 그림과 같은 규칙
      const rows = S().ACC[k].rows; if (lv < 3) return rows;
      const r0 = lv >= 5 ? rows.map((l, y) => (y >= 1 && y <= 2 ? 'ㅇ' + l + 'ㅇ' : '.' + l + '.')) : rows.slice();
      const W = r0[0].length, c = Math.floor(W / 2);
      return [('.'.repeat(Math.max(0, c - 1)) + (lv >= 5 ? '6ㅎ6' : '6.6')).padEnd(W, '.').slice(0, W), ('.'.repeat(Math.max(0, c - 1)) + '666').padEnd(W, '.').slice(0, W)].concat(r0);
    }

    // ACH 기록이 쌓일 때마다
    if (ACH() && ACH().listen) ACH().listen((k, v) => {
      if (PXP[k]) addPass(PXP[k] * v);
      addCo(k, v);
    });
    // 오늘 처음 켰으면 출석 경험치
    if (ps.login !== dayKey()) { ps.login = dayKey(); store('eb_pass', ps); setTimeout(() => addPass(PXP.days, true), 3000); }
    api.setExtra({ co: [co.w, Math.round(co.n)] });

    // ===== 백업과 복구 =====
    const BK = 'edgebuds-backup-v1';
    async function bkKey() {
      const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('Edgebuds 순무 백업 열쇠 2026'));
      return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    }
    async function exportBackup() {
      const data = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('eb_')) data[k] = localStorage.getItem(k); }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await bkKey(), new TextEncoder().encode(JSON.stringify({ app: BK, ts: Date.now(), name: me.name, data }))));
      const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
      let bin = ''; for (let i = 0; i < out.length; i += 8192) bin += String.fromCharCode.apply(null, out.subarray(i, i + 8192));
      const blob = new Blob([BK + '\n' + btoa(bin)], { type: 'text/plain' });
      const a = document.createElement('a'); const d = new Date();
      a.href = URL.createObjectURL(blob); a.download = 'edgebuds-백업-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.ebk';
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      store('eb_lastbackup', Date.now());
      toast('백업 파일을 저장했어요. 안전한 곳에 보관하세요', 2600);
      renderBackup();
    }
    async function readBackup(file) {
      const txt = await file.text(); const [head, body] = txt.split('\n');
      if (head !== BK || !body) throw new Error('엣지버즈 백업 파일이 아니에요');
      const u = Uint8Array.from(atob(body.trim()), (c) => c.charCodeAt(0));
      let pt; try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await bkKey(), u.slice(12)); } catch (e) { throw new Error('파일이 망가졌거나 고쳐진 흔적이 있어요'); }
      const o = JSON.parse(new TextDecoder().decode(pt));
      if (o.app !== BK || !o.data) throw new Error('백업 내용을 읽을 수 없어요');
      return o;
    }
    let pending = null;
    function renderBackup() {
      const box = $('backupBox'); if (!box) return;
      const last = load('eb_lastbackup', 0);
      box.innerHTML = '<p class="sub">하트 · 아이템 · 텃밭 · 도감 · 엽서 · 귓속말 열쇠까지 파일 하나로 저장해요. 컴퓨터를 바꾸거나 앱을 다시 깔 때 불러오면 그대로 돌아와요.' + (last ? ' 마지막 백업: ' + new Date(last).toLocaleDateString() : ' 아직 백업한 적이 없어요.') + '</p>' +
        '<div class="row2"><button type="button" class="btn sm" data-bkout>💾 백업 파일 만들기</button><label class="btn sm">📂 백업 불러오기<input type="file" accept=".ebk,text/plain" hidden data-bkin></label></div>' +
        (pending ? '<div class="bkwarn"><b>' + esc(pending.name || '') + ' · ' + new Date(pending.ts).toLocaleString() + ' 백업</b><span>지금 이 컴퓨터의 기록이 이 백업으로 <b>바뀌어요</b>. 되돌릴 수 없어요.</span><div class="row2"><button type="button" class="btn sm" data-bkno>취소</button><button type="button" class="btn sm danger" data-bkyes>불러오고 다시 시작</button></div></div>' : '');
      box.querySelector('[data-bkout]').addEventListener('click', () => exportBackup().catch((e) => toast('백업을 못 만들었어요: ' + e.message, 2600)));
      box.querySelector('[data-bkin]').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        readBackup(f).then((o) => { pending = o; renderBackup(); }).catch((er) => toast(er.message, 2600));
      });
      const no = box.querySelector('[data-bkno]'); if (no) no.addEventListener('click', () => { pending = null; renderBackup(); });
      const yes = box.querySelector('[data-bkyes]');
      if (yes) yes.addEventListener('click', () => {
        const keep = Object.keys(pending.data);
        const del = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('eb_')) del.push(k); }
        del.forEach((k) => localStorage.removeItem(k));
        keep.forEach((k) => { if (k.startsWith('eb_') && typeof pending.data[k] === 'string') localStorage.setItem(k, pending.data[k]); });
        localStorage.setItem('eb_lastbackup', JSON.stringify(Date.now()));
        localStorage.setItem('eb_from_backup', String(Date.now()));   // 시험판은 이 표시가 있으면 오프라인으로 켜져요
        location.reload();
      });
    }
    renderBackup();

    // ===== 처음 쓰는 사람을 위한 시작 가이드 (다 하거나 닫으면 사라져요) =====
    function renderStart() {
      const box = $('startBox'); if (!box) return;
      if (load('eb_startdone', false)) { box.hidden = true; return; }
      const cards = api.cardsRaw ? api.cardsRaw() : {};
      const steps = [
        ['invite', '친구 초대하기', '초대 코드를 보내면 친구 캐릭터가 내 화면 가장자리에 놀러 와요', Object.keys(cards).length > 0 || (api.peers && api.peers.size > 0)],
        ['farm', '텃밭 첫 칸 만들기', '농장·바다 → 텃밭. 작물을 키워 하트를 벌어요', !!(api.farm && api.farm.status && api.farm.status().plots > 0)],
        ['deco', '내 캐릭터 꾸미기', '꾸미기 → 캐릭터. 모자 하나 써 볼까요?', (api.equippedAcc ? api.equippedAcc() : []).length > 0],
        ['chat', '첫 인사 보내기', '채팅 탭에서 메시지를 보내거나 친구 캐릭터를 눌러 하트를 던져요', ACH() && ACH().get('msg') > 0]
      ];
      const done = steps.filter((x) => x[3]).length;
      if (done === steps.length) { store('eb_startdone', true); box.hidden = true; api.addHearts && api.addHearts(30, '시작 가이드 완료'); if (root.EB_CELEB) root.EB_CELEB('🎉 시작 가이드 완료!', '+30♥', 'pink'); return; }
      box.hidden = false;
      box.innerHTML = '<header class="ch"><b>👋 시작 가이드</b><span class="sub">' + done + ' / ' + steps.length + ' · 다 하면 30♥</span><button type="button" class="icon-btn sm" data-sx aria-label="시작 가이드 닫기" title="닫기">✕</button></header>' +
        '<div class="pbar"><i style="width:' + Math.round(done / steps.length * 100) + '%"></i></div><ol class="steps">' +
        steps.map(([k, t, d, ok]) => '<li class="' + (ok ? 'ok' : '') + '"><span class="dot">' + (ok ? '✓' : '') + '</span><span class="tx"><b>' + t + '</b><small>' + d + '</small></span>' +
          (ok ? '' : k === 'invite' ? '<button type="button" class="btn sm primary" data-scopy>코드 복사 · ' + esc(api.groupCode ? api.groupCode() : '') + '</button>' : '<button type="button" class="btn sm" data-sgo="' + k + '">가기</button>') + '</li>').join('') + '</ol>';
      box.querySelector('[data-sx]').addEventListener('click', () => { store('eb_startdone', true); box.hidden = true; });
      const cp = box.querySelector('[data-scopy]');
      if (cp) cp.addEventListener('click', () => {
        const t = '엣지버즈에서 같이 놀자! 초대 코드: ' + (api.groupCode ? api.groupCode() : '');
        try { if (window.eb && window.eb.copyText) window.eb.copyText(t); else navigator.clipboard.writeText(t); } catch (e) { /* 무시 */ }
        toast('초대 문구를 복사했어요. 카톡이나 DM에 붙여넣어요', 2400);
      });
      box.querySelectorAll('[data-sgo]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.sgo;
        if (k === 'farm') api.openTab('sea'); else if (k === 'deco') api.openTab('shop', 'char'); else api.openTab('chat');
      }));
    }
    setInterval(() => { const b = $('startBox'); if (b && b.offsetParent) renderStart(); }, 15000);

    function onTab(n) {
      if (n === 'todo') renderStart();
      if (n === 'todo') renderPass();
      if (n === 'deco') renderPet();
      if (n === 'friends') renderCo();
    }
    setInterval(() => { renderCo(); }, 60000);
    const claimable = () => { const lv = lvOf(ps.xp); let n = 0; for (let i = 1; i <= lv; i++) if (!ps.got.includes(i)) n++; return n; };
    const claimAll = () => { const lv = lvOf(ps.xp); let n = 0; for (let i = 1; i <= lv; i++) if (claim(i)) n++; if (n) toast('시즌 패스 보상 ' + n + '개를 받았어요', 1800); renderPass(); return n; };
    const coClaimable = () => { const q = quest(), ms = members(), goal = q[2] * Math.max(2, ms.length); return !co.claimed && ms.reduce((a, r) => a + r[3], 0) >= goal; };
    const petTodo = () => { const k = curPet(); if (!k) return 0; const p = petDay(k); return Math.max(0, PAT_MAX - p.pat); };
    return { claimable, claimAll, coClaimable, petTodo, renderStart, onTab, addPass, renderPass, renderCo, renderPet, petLv, exportBackup, get pass() { return ps; }, get co() { return co; } };
  }
  root.EB_PASS = { init, REWARDS, QUESTS };
})(typeof window !== 'undefined' ? window : globalThis);
