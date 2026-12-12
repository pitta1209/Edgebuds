// 1.13 UI: "지금 할 수 있는 것" 바로가기, 탭 알림 점, 새 소식(패치노트)
(function (root) {
  const NOTES_VER = '1.13.11';
  const NOTES = [
    ['🐠 물고기 대개편', ['어항이 생겼어요 (시장 → 어항). 잡은 물고기를 넣어 구경하고, 2시간마다 먹이를 주면 하트 방울이 올라와요 (하루 10개).', '낚시할 때 낮은 확률로 황금(2배 값)·무지개(5배 값) 물고기가 나와요.', '물고기마다 크기가 생겼어요. 종별 최대 크기가 도감에 기록돼요.', '도감 10·20·30·40·50종을 모으면 보상 하트를 받아요.', '친구 프로필에서 친구 어항을 구경할 수 있어요.', '새 물고기 8종: 빙어, 대구, 명태, 쥐치, 북극곤들매기, 황새치, 빙하 상어, 오로라 물고기(전설).']],
    ['👫 같이 모이기', ['매시 정각 5분은 쉬는 시간! 이때 2명 이상 같이 게임하면 하트 +10.', '친구 탭에 "이번 주 같이 공부 목표"가 생겼어요. 다 같이 채우면 모두 150하트.']],
    ['🎮 혼자 놀기', ['놀이 탭에 혼자 하는 게임 4개: 하트 받기, 순무 점프, 물고기 짝 맞추기, 눈사람 쌓기.', '점수만큼 하트를 받아요. 하루 40개까지, 공부를 한 번 끝낸 날은 60개까지.']],
    ['🎄 크리스마스 이벤트 (12월)', ['화면 아래로 선물 상자가 떨어져요. 눌러서 눈송이와 하트를 받아요 (하루 8개).', '친구에게 선물을 보내면 둘 다 눈송이 +1. 매일 출석 선물 눈송이 +3.', '교환소에서 루돌프 순무 스킨, 루돌프 캐릭터, 크리스마스 마을 배경, 선물 더미·산타 썰매 가구를 바꿀 수 있어요.']],
    ['🐉 새 배경: 용의 성역 (신화)', ['노을 진 하늘 아래 룬 선돌과 해가 걸린 돌 고리가 서 있는 고원. 위쪽은 부드럽게 투명해져서 작업 화면과 자연스럽게 이어져요.', '구름이 천천히 흘러가고, 하늘섬이 둥실 떠 있고, 풀과 꽃이 바람에 흔들려요. 용들이 멀리 날아가고, 가끔 큰 용이 해 위를 가로질러요.', '꾸미기 → 방 → 배경에서 3500하트.']],
    ['❄️ 새 배경: 포근한 겨울 숲 (전설)', ['눈 내리는 저녁, 불 켜진 오두막과 얼어붙은 연못이 있는 숲. 여우가 들판을 걷고, 토끼가 깡충거리고, 부엉이가 눈을 깜빡이고, 담비가 나무 구멍에서 빼꼼 나와요.', '굴뚝 연기, 일렁이는 등불, 반짝이는 얼음과 별까지. 꾸미기 → 방 → 배경에서 2500하트.']],
    ['🖼️ 장식 · 공방 · 어항', ['벽 장식과 하늘 장식을 새로 그렸어요. 이제 화면 어디든 끌어서 놓을 수 있어요. 풍선·열기구·구름은 둥실둥실, 시계추는 흔들려요.', '가구 공방에서 만든 내 작품을 친구 장터에 팔 수 있어요. 원본은 그대로 두고 복사본을 팔아요.', '어항에 3시간 넘게 둔 물고기는 하루에 한 번 그날 시세의 절반을 하트로 벌어와요.']],
    ['✨ 새 콘텐츠', ['새 캐릭터: 북극곰, 수달, 햄스터 (+ 이벤트 루돌프).', '새 작물: 블루베리, 호박, 포도.', '노말 순무는 상점에서 5000하트, 우체부 순무는 신화 상자에서만 나와요. 마법사 순무는 없어졌어요 (산 사람은 하트 환불).']],
    ['⚖️ 밸런스', ['농사 수익을 줄였어요 (작물 판매가 약 40~50% 낮춤).', '공부 보상을 올렸어요 (공부 3분마다 1하트, 전엔 5분마다).']],
    ['🧭 화면 정리', ['오늘 탭 맨 위에 "지금 할 수 있는 것"이 생겼어요. 수확·먹이·보상을 한 번에 보고 바로 갈 수 있어요.', '할 게 있는 탭에는 빨간 점이 떠요.', '설정에서 쉬는 시간 알림을 끌 수 있어요.']]
  ];

  function init(api) {
    const { $, load, store, esc } = api;
    // ---------- 새 소식 ----------
    function showNotes() {
      document.querySelectorAll('.notes').forEach((e) => e.remove());
      const ov = document.createElement('div'); ov.className = 'notes';
      ov.innerHTML = '<div class="ncard" role="dialog" aria-labelledby="nTitle"><header><b id="nTitle">새 소식 · 버전 ' + NOTES_VER + '</b><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header><div class="nbody">' +
        NOTES.map(([h, l]) => '<section><h3>' + esc(h) + '</h3><ul>' + l.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></section>').join('') +
        '</div><button type="button" class="btn primary wide" data-ok>확인했어요</button></div>';
      document.body.appendChild(ov); api.dragging(true);
      const close = () => { ov.remove(); api.dragging(false); store('eb_notes', NOTES_VER); };
      ov.querySelector('[data-x]').addEventListener('click', close); ov.querySelector('[data-ok]').addEventListener('click', close);
      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    }
    setTimeout(() => { if (load('eb_notes', '') !== NOTES_VER && load('eb_group', null)) showNotes(); }, 5000);
    const nb = $('eNotes'); if (nb) nb.addEventListener('click', showNotes);
    const br = $('eBreak'); if (br) { br.checked = load('eb_breakon', true) !== false; br.addEventListener('change', () => store('eb_breakon', br.checked)); }

    // ---------- 지금 할 수 있는 것 ----------
    function items() {
      const L = [];
      const crops = api.farm ? api.farm.readyCount() : 0;
      if (crops) L.push(['market', 'farm', '🌾', '수확할 작물 ' + crops + '개']);
      if (api.aqua && api.aqua.feedReady()) L.push(['market', 'aqua', '🐠', '어항 먹이 줄 시간']);
      const pc = api.aqua ? api.aqua.pouchCount() : 0;
      if (pc) L.push(['market', 'aqua', '✨', '변이 물고기 ' + pc + '마리 보관 중']);
      if (api.together && api.together.weekClaimable()) L.push(['friends', '', '🏆', '주간 목표 보상 받기']);
      if (api.together && api.together.inBreak()) L.push(['play', '', '⏰', '지금 쉬는 시간! 같이 놀면 +10']);
      const sl = api.together ? api.together.soloLeft() : 0;
      if (sl) L.push(['play', 'solo', '🎮', '혼자 놀기로 하트 ' + sl + '개 더']);
      const xs = api.xmas ? api.xmas.unsent() : 0;
      if (xs) L.push(['todo', 'xmas', '🎁', '선물 보낼 친구 ' + xs + '명']);
      return L;
    }
    function go(tab, sub) {
      if (api.openTab) api.openTab(tab);
      setTimeout(() => {
        if (tab === 'market' && sub) api.marketSub && api.marketSub(sub);
        const el = sub === 'solo' ? $('soloBox') : sub === 'xmas' ? $('xmasBox') : null;
        if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 60);
    }
    function renderNow() {
      const box = $('nowBar'); if (!box) return;
      const L = items();
      box.innerHTML = L.length ? '<span class="nl">지금 할 수 있는 것</span><div class="nchips">' + L.map(([t, s, ic, label], i) => '<button type="button" class="nchip" data-i="' + i + '"><span aria-hidden="true">' + ic + '</span>' + esc(label) + '</button>').join('') + '</div>' : '';
      box.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { const it = L[+b.dataset.i]; go(it[0], it[1]); }));
    }
    // ---------- 탭 알림 점 ----------
    function badges() {
      const L = items(), want = {};
      L.forEach(([t, s]) => { if (s === 'solo') return; want[t] = true; });
      document.querySelectorAll('.tabs [data-tab]').forEach((b) => {
        let d = b.querySelector('.tdot');
        if (want[b.dataset.tab] && b.getAttribute('aria-selected') !== 'true') { if (!d) { d = document.createElement('i'); d.className = 'tdot'; b.appendChild(d); } }
        else if (d) d.remove();
      });
    }
    setInterval(() => { badges(); const b = $('nowBar'); if (b && b.offsetParent) renderNow(); }, 15000);
    setTimeout(badges, 4000);
    return { onTab: (n) => { if (n === 'todo') renderNow(); setTimeout(badges, 50); }, showNotes, renderNow };
  }
  root.EB_UI13 = { init };
})(window);
