// 1.13 UI: "지금 할 수 있는 것" 바로가기, 탭 알림 점, 새 소식(패치노트)
(function (root) {
  const NOTES_VER = '1.16.3';
  const NOTES = [
    ['🦄 유니콘 조각상 새 모습', ['앞발을 번쩍 든 유니콘으로 다시 그렸어요. 무지개 갈기, 금색 뿔, 대리석 받침대에 크기도 세 배예요.']],
    ['📐 패널 크기 조절 개선', ['패널을 넓혔을 때 카드 사이가 듬성듬성 비던 문제를 고쳤어요. 이제 빈틈없이 쌓여요.', '애매한 폭(640~850)에서는 왼쪽 메뉴 + 한 줄로 보여줘서 글자가 찌그러지지 않아요. 아주 넓히면 두 줄이 돼요.']],
    ['✨ 더 부드럽게', ['작은 탭(텃밭/물고기/어항, 밭/창고)도 알약이 미끄러지고, 내용이 살짝 떠오르며 바뀌어요.', '접기 카드가 스르륵 열리고, 하트 숫자는 촤르륵 올라가요. 버튼은 누르면 쏙 들어갔다 통 튀어요.', '말풍선과 프로필 카드가 통통 튀어나와요.']],
    ['👕 꾸미기 탭 정리', ['캐릭터 · 방 · 컬렉션 · 장터 · 상자가 한 줄로 바로 보여요.', '상자에 "최근에 연 상자"와 "상자 도감"이 생겼어요. 장터에는 팔 물건 바로가기가 생겼어요.', '친구 탭에 가려져 있던 "이번 주 1등" 순위가 다시 보여요. 설정 화면에서 기능 찾기(Ctrl+K)를 써도 바로 이동해요.']],
    ['⌨️ 쓰던 앱이 멈추지 않게', ['패널을 열어도 쓰던 앱(영상·게임·문서)이 멈추지 않아요. 글자 입력칸을 누를 때만 키보드를 가져오고, 다 쓰고 마우스를 빼거나 패널을 닫으면 쓰던 앱으로 돌려줘요.', '이 기능은 새 설치 파일(1.16.1 이후 받은 것)에서 완전히 작동해요.']],
    ['✨ UI 대격변', ['새 홈 화면: 오늘 할 일이 한곳에 모이고 버튼 한 번으로 처리해요 (물 주기, 수확, 다 팔기…). 오늘의 특가와 접속한 친구도 한눈에.', '탭을 5개로 정리했어요: 홈 · 채팅 · 놀이 · 농장·바다 · 꾸미기(장터·상자 포함). 친구는 위쪽 사람 모양 버튼.', '탭을 바꾸면 선택 표시가 미끄러지고 화면이 부드럽게 넘어가요. 창도 톡 튀어나오며 열려요.']],
    ['🧭 편의 기능', ['Ctrl+K (또는 /)로 기능 찾기: "어항", "블랙잭"처럼 치면 바로 이동해요.', '숫자 1~6으로 탭 이동, Esc로 닫기.', '창 오른쪽 아래 모서리를 끌면 크기를 바꿀 수 있어요. 넓히면 왼쪽 세로 메뉴 + 두 줄 화면으로 바뀌어요 (두 번 클릭하면 원래대로).', '긴 설명은 ? 버튼 뒤로 접었어요. 마지막에 보던 탭과 스크롤 위치를 기억해요.']],
    ['🎟 티켓 사기 · 🏇 동물 경주 새 단장', ['도박장 티켓을 하트로 살 수 있어요: 30하트부터 한 장 살 때마다 10씩 올라요 (하루 10장까지).', '동물 경주는 이제 다섯 동물 모두 이길 확률이 같아요 (×4.6).', '막판 뒤집기, 가기 싫어 멈추기, 전력 질주, 꽈당! 그리고 동물마다 궁극기: 🐢 등껍질 로켓 · 🐇 달까지 대점프 · 🦊 둔갑술 · 🦌 메테오 · 🐉 불꽃 숨결.']],
    ['🐉 용의 성역: 검은 용의 방문', ['용의 성역 배경을 쓰면 매일 정오와 자정에, 하늘을 날던 용들 가운데 가장 큰 검은 용이 무리에서 빠져나와 잔디밭에 내려앉아요.', '캐릭터들이 깜짝 놀라고, 내 캐릭터는 용 앞으로 구경하러 가요. 내 캐릭터를 끌어다 용 옆에 놓거나 용을 쓰다듬으면 좋아해요 (방문마다 처음 한 번 하트 30개, 친구들 채팅에도 알려져요).', '3분쯤 머물다 떠나요. 설정에서 끌 수 있어요.', '용 앞에서 노말 순무는 콩콩 뛰며 녹용 자랑을 해요. 순무가 메테오를 부르면 용도 불덩이를 쏘아 올려 한 번 더! 눈덩이나 돌을 던지면 용이 날개로 쳐내요.']],
    ['🎵 배경 소리', ['용의 성역에 잔잔한 판타지 음악이 작게 깔려요. 설정 > 배경 소리에서 끌 수 있어요.']],
    ['🎰 도박장', ['놀이 탭에 도박장이 생겼어요: 슬롯머신, 홀짝, 블랙잭, 룰렛, 하이로우, 동물 경주.', '10·50·100·200하트를 걸 수 있어요. 하루 티켓 20장, 한 판에 1장씩 써요 (모든 게임 같이).', '👥 친구랑 같이: 블랙잭 테이블, 같이 룰렛, 같이 동물 경주. 티켓이 없으면 참여할 수 없어요.']],
    ['⚡ 최적화', ['캐릭터 움직임 계산을 가볍게 바꿨어요 (가만히 있을 땐 덜 그려요).', '움직이는 배경이 CPU를 절반 넘게 덜 써요. 그래도 무거우면 설정에서 "배경 움직임 줄이기"를 켜 보세요.', '채팅창이 닫혀 있을 땐 다시 그리지 않아요. 잠깐 끊겼다 들어온 친구의 들어왔어요/나갔어요는 안 띄우고, 같은 친구 알림은 하나만 남겨요.']],
    ['🎮 혼자 놀기 새 단장', ['하트 받기: 시간 제한 없이 점점 빨라져요. 목숨 3개! 고드름·새·폭탄·바위가 차례로 나와요.', '눈사람 쌓기: 딱 맞춰 쌓으면 PERFECT! 눈덩이가 다시 커져요.', '물고기 짝 맞추기: 8×8 판 32쌍, 150초. 다 찾으면 남은 1초당 1점.']],
    ['🏆 혼자 놀기 랭킹', ['혼자 놀기에 랭킹 창이 생겼어요. 게임마다 오늘 친구들 점수 순위를 볼 수 있어요.', '매일 게임마다 전체 1등은 다음 날 하트 100개!', '혼자 놀기와 암산·타자 게임에 효과음이 생겼어요.']],
    ['⌨️ 타자 경주 새 단장', ['타자 연습처럼 맞은 글자는 초록, 틀린 글자는 빨강으로 바로 보여요.', '문장 3개를 이어서 치고, 모두의 진행 막대와 타수·정확도가 나와요.']],
    ['🧮 암산 대결 단계', ['1단계 덧셈·뺄셈부터 6단계 극한·수열까지 골라서 할 수 있어요. 단계가 오를수록 앞 단계 문제도 섞여요.']],
    ['🐟 오늘의 특가', ['날마다 물고기 하나, 작물 하나가 오늘의 특가! 그날 팔면 값이 2배예요 (시장 위쪽에 보여요).']],
    ['🪟 창 옮기기 · 달 조명', ['창 맨 위를 끌면 화면 어디든 옮길 수 있어요. 두 번 클릭하면 원래 자리로 돌아가요.', '달 조명을 작은 보름달로 바꿨어요. 누르면 불이 켜져서 주변을 은은하게 밝혀요.']]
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
      const AL = window.EB_TABALIAS || {};
      L.forEach(([t, s]) => { if (s === 'solo') return; want[AL[t] || t] = true; });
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
