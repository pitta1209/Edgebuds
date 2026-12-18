// 경마 챔피언십 설정: 모든 수치는 여기 한 곳에 모아요.
(function (root) {
  const CFG = {
    DIST: 1200,            // 경주 거리(m) · 약 70초
    DT: 1 / 20,            // 시뮬레이션 한 걸음(초) — 모든 화면이 같은 결과를 내도록 고정
    LANES: 6,
    BASE_V: 21,            // 기본 속도(m/s) → 약 1분 (1.24: 20% 빠르게)
    STAT: { spd: 0.012, accDist: 180, drain: 0.068, staK: 0.06, tired: 0.84, kickK: 0.012 },
    NOISE: { every: 2, amp: 0.08 },
    SLIP: { min: 1.5, max: 9, mult: 1.035 },   // 바로 앞 캐릭터 뒤에 붙으면 바람을 덜 맞아요 (뭉쳐 달리기 → 추월이 잦아져요)
    // 자잘한 사고: 궁극기·날씨가 묻히지 않게 드물게
    MISHAP: { rate: 0.006, dash: 0.006, trip: 0.8, sulk: 1.2, dashT: 1.4, dashMult: 1.1 },
    // 효과가 겹칠 때: 위쪽이 이겨요. 멈춤 계열(stun·trip) 동안 궁극기는 취소되지 않고 풀린 뒤 이어서 발동해요.
    PRIORITY: ['stun', 'trip', 'slip', 'blind', 'exh', 'sulk', 'slow'],
    STOP: { stun: 0.05, trip: 0.05, slip: 0.35, exh: 0.72, sulk: 0.6 },
    // 맵 장애물: 한 판에 3번 (시각·대상은 시드로만). n명: 걸리는 인원 · eff: 상태 (tail = 도움)
    HAZARD: {
      at: [[8, 14], [18, 25], [38, 45]], warn: 0.7,
      sakura: { n: '굴러온 등불', ic: '🏮', k: 'lantern', cnt: 1, eff: 'stun', t: 0.6, line: '굴러온 등불에 걸려 꽈당!' },
      neon: { n: '자동차', ic: '🚗', k: 'car', cnt: 1, eff: 'stun', t: 0.8, line: '빵빵! 자동차가 가로질러 급정거!' },
      aurora: { n: '빙판', ic: '🧊', k: 'ice', cnt: 2, eff: 'slip', t: 0.9, line: '빙판에서 미끄덩!' },
      desert: { n: '탈진', ic: '🥵', k: 'heat', cnt: 1, eff: 'exh', t: 2.6, line: '뙤약볕에 탈진, 헉헉…' },
      lava: { n: '용암 분출', ic: '🌋', k: 'erupt', cnt: 1, eff: 'stun', t: 0.7, line: '발밑에서 용암이 펑! 깜짝 정지!' },
      reef: { n: '복어', ic: '🐡', k: 'puffer', cnt: 1, eff: 'stun', t: 0.6, line: '복어가 부풀어 길을 막았어요!' },
      sky: { n: '회오리', ic: '🌪️', k: 'twister', cnt: 1, eff: 'slip', t: 1.0, line: '작은 회오리에 빙글 밀려나요!' },
      ghost: { n: '박쥐 떼', ic: '🦇', k: 'bats', cnt: 2, eff: 'blind', t: 1.4, line: '박쥐 떼가 눈앞을 휙!' },
      moon: { n: '운석', ic: '☄️', k: 'meteor', cnt: 1, eff: 'stun', t: 0.7, line: '작은 운석이 쿵! 깜짝 정지!' },
      candy: { n: '초콜릿 웅덩이', ic: '🍫', k: 'choco', cnt: 2, eff: 'slip', t: 1.0, line: '초콜릿 웅덩이에 발이 쑥!' },
      shroom: { n: '통통 버섯', ic: '🍄', k: 'bounce', cnt: 1, eff: 'tail', t: 1.6, mult: 1.45, line: '통통 버섯을 밟고 슝 날아갑니다!' },
      clock: { n: '톱니 함정', ic: '⚙️', k: 'cog', cnt: 1, eff: 'stun', t: 0.7, line: '바닥 톱니에 꼬리가 낑겼어요!' }
    },
    // 맵 보스: 한 판에 한 번. 등장 시각·대상은 시드로만 정해져요 (판돈·캐릭터와 무관)
    // tgt: lead(1등) top2 front3 mid(2~4등) last2(꼴찌 둘, 도움) rand1 rand2 all
    BOSS: {
      at: [18, 34], warn: 1.2,
      sakura: { n: '거대 잉어', ic: '🐟', warn: 2.3, after: 7.5, art: 'koi', tgt: 'lead', eff: 'stun', t: 0.6, line: '강에서 거대 잉어가 튀어 올라 선두를 덮칩니다!' },
      neon: { n: '폭주 청소 로봇', ic: '🤖', warn: 2.4, after: 7.1, art: 'robot', tgt: 'all', eff: 'slip', t: 0.7, line: '청소 로봇이 트랙을 싹 쓸고 지나갑니다! 전원 미끌!' },
      aurora: { n: '눈덩이 괴물', ic: '⛄', warn: 2.3, after: 7.2, art: 'snowball', tgt: 'rand1', eff: 'stun', t: 1.3, line: '거대 눈덩이가 굴러와 한 명을 정조준!' },
      desert: { n: '거대 전갈', ic: '🦂', warn: 2.35, after: 7.1, art: 'scorpion', tgt: 'top2', eff: 'blind', t: 1.0, line: '모래에서 거대 전갈이 솟아 선두 둘을 찌릅니다!' },
      lava: { n: '용암 드래곤', ic: '🐉', warn: 2.6, after: 6.9, art: 'dragon', tgt: 'front3', eff: 'slip', t: 0.6, line: '용암 드래곤이 앞줄에 불을 뿜습니다!' },
      reef: { n: '대왕문어', ic: '🐙', warn: 2.35, after: 7.1, art: 'octopus', tgt: 'rand2', eff: 'stun', t: 1.0, line: '대왕문어 다리가 두 명을 붙잡습니다!' },
      sky: { n: '구름고래', ic: '🐋', warn: 2.5, after: 7.1, art: 'whale', tgt: 'last2', eff: 'tail', t: 3.0, mult: 1.35, line: '졸던 구름고래가 하품! 꼴찌들이 바람을 탑니다!' },
      ghost: { n: '폭주 회전목마', ic: '🎠', warn: 2.35, after: 7.2, art: 'carousel', tgt: 'rand1', eff: 'stun', t: 1.1, line: '회전목마가 트랙으로 굴러 들어옵니다!' },
      moon: { n: '고장 난 로버', ic: '🛰️', warn: 2.35, after: 7.2, art: 'rover', tgt: 'lead', eff: 'stun', t: 0.6, line: '고장 난 로버가 선두 앞을 가로막습니다!' },
      candy: { n: '거대 푸딩', ic: '🍮', warn: 2.3, after: 7.2, art: 'pudding', tgt: 'mid', eff: 'slip', t: 1.2, line: '출렁출렁 거대 푸딩이 중간 그룹을 덮칩니다!' },
      shroom: { n: '이끼 거북', ic: '🐢', warn: 2.35, after: 7.2, art: 'turtle', tgt: 'all', eff: 'slip', t: 0.6, line: '이끼 거북이 느릿느릿 길을 건넙니다! 다 같이 멈칫!' },
      clock: { n: '기계 뻐꾸기', ic: '🐦', warn: 2.35, after: 7.2, art: 'cuckoo', tgt: 'top2', eff: 'stun', t: 0.5, line: '시계탑에서 기계 뻐꾸기가 튀어나와 선두를 쪼아요!' }
    },
    WEATHER: { first: [7, 12], every: [10, 15], warn: 0.5, buff: 0.15 },
    ULT_CUTIN: 0.9,
    // 1.24 막판 각성: 판의 chance(10%)에서 한 명에게 — 남은 at m에서 t초 동안 mult배, 웬만하면 1등
    FINALE: { chance: 0.1, at: 230, t: 4.5, mult: 1.6, n: '✨ 막판 각성' },
    ULT_GAIN: 24,           // 궁극기 순이득(m) — 쓰면 이만큼 앞서요
    ULT_TAX: 0, ULT_TAX_R: 0.3,   // 궁극기 뒤 숨 고르기(m) — 지금은 0 (쓰면 이득이 그대로 남아요)
    ULT_GO_K: 3.4,         // 1.24: 궁극기 지속시간 1.7배
    ULT_CHANCE: 0.4,       // 한 판에 궁극기를 쓸 수 있을 확률 (못 쓰는 판도 있어요)
    ULT_WINDOW: [0.65, 1.35], // 궁극기 쓰는 지점이 판마다 이만큼 달라져요 (when.left 배율)
    ULT_COMEBACK: 0.25,     // 뒤처질수록 궁극기가 세져요: 꼴찌는 (1 + 0.9)배 · 1등은 그대로 (대역전용, 화면에도 안내해요)
    SPURT_VAR: 0.05,       // 스퍼트 세기가 판마다 ±5%           // 가속·순간이동 궁극기가 버는 거리(m)를 모두 같게 맞춰요 (연출은 달라도 공평하게)        // 얼굴 컷인 길이(초) — 이 동안 달리기는 그대로
    SPURT_DEFAULT: { at: 320, mult: 1.06, drain: 2 },
    // 참고 승률(%): 12개 맵을 섞은 6명 경기 7천 판 (tools/champ-tune.js) — 배팅 화면 참고 배당 = 100 / 승률
    REF_WIN: { bunny: 20.8, duck: 20.5, dragon: 18.8, sunmu: 18.3, koala: 18.2, penguin: 17.9, mouse: 17.9, reindeer: 17.9, fox: 17.8, tiger: 17.8, hippo: 17.3, cat: 17.2, pig: 17.2, dino: 17.1, snowman: 17.0, octopus: 17.0, tofu: 16.9, deer: 16.9, polarbear: 16.6, chick: 16.2, raccoon: 16.1, panda: 16.0, ghost: 15.8, whale: 15.8, dog: 15.7, squirrel: 15.5, hamster: 15.5, frog: 15.5, hedgehog: 15.3, cow: 15.3, seal: 15.2, otter: 14.3, bear: 14.3, mushroom: 14.3, sheep: 13.5 },
    PAYOUT: { two: [1], more: [0.7, 0.3] },
    PHOTO_GAP: 0.25,       // 1·2등 차이가 이보다 작으면 사진 판정 연출(초)
    MAPS: {
      sakura: {
        spdAdj: { run: 0.4 },
        n: '🌸 벚꽃 강변', d: '노을빛 강을 따라 벚나무 길을 달려요',
        debuff: { ic: '🌸', n: '꽃보라', k: 'blind', t: 2.4, mult: 0.62, line: '꽃보라에 눈이 가려 비틀비틀' },
        buff: { ic: '🍃', n: '꽃바람', k: 'tail', t: 2.6, mult: 1.2, line: '꽃바람을 타고 날아가듯' }
      },
      neon: {
        n: '🌃 네온 우중 도시', d: '비 내리는 밤거리, 젖은 아스팔트에 네온이 번져요',
        debuff: { ic: '⚡', n: '정전 번개', k: 'blind', t: 2.2, mult: 0.6, line: '번개에 가로등이 꺼져 앞이 캄캄' },
        buff: { ic: '💡', n: '네온 부스터', k: 'tail', t: 2.4, mult: 1.22, line: '네온 불빛을 받아 반짝반짝 가속' }
      },
      aurora: {
        n: '🌌 오로라 설원', d: '오로라 아래 눈 덮인 호숫가를 달려요',
        debuff: { ic: '❄️', n: '눈보라', k: 'blind', t: 2.6, mult: 0.64, line: '눈보라에 갇혀 엉금엉금' },
        buff: { ic: '✨', n: '오로라 빛', k: 'tail', t: 2.6, mult: 1.2, line: '오로라 빛을 받아 힘이 솟아' }
      },
      desert: {
        spdAdj: { run: 0.15 },
        n: '🏜️ 사막 유적', d: '무너진 기둥 사이 모래길을 달려요',
        debuff: { ic: '🌪️', n: '모래폭풍', k: 'blind', t: 2.8, mult: 0.66, line: '모래폭풍에 휘말려 콜록콜록' },
        buff: { ic: '🐪', n: '사막 순풍', k: 'tail', t: 2.6, mult: 1.18, line: '뜨거운 순풍을 타고 쭉쭉' }
      },
      lava: {
        spdAdj: { run: 0.22 },
        n: '🌋 용암 협곡', d: '용암 폭포 옆 검은 바위길과 흔들리는 쇠다리',
        debuff: { ic: '🌫️', n: '화산재', k: 'blind', t: 2.4, mult: 0.62, line: '화산재를 마시고 콜록콜록' },
        buff: { ic: '🔥', n: '뜨거운 발바닥', k: 'tail', t: 2.4, mult: 1.22, line: '발밑이 뜨거워서 전력 질주' }
      },
      reef: {
        n: '🪸 해저 산호길', d: '빛줄기가 내리는 산호 숲, 물고기 관중이 응원해요',
        debuff: { ic: '🌀', n: '소용돌이', k: 'blind', t: 2.2, mult: 0.58, line: '소용돌이에 휘말려 빙글빙글' },
        buff: { ic: '🌊', n: '해류', k: 'tail', t: 2.8, mult: 1.18, line: '해류를 타고 쭉 미끄러져' }
      },
      sky: {
        spdAdj: { run: 0.45 },
        n: '☁️ 하늘섬', d: '구름 바다 위 무지개 다리, 풍차가 도는 하늘길',
        debuff: { ic: '💨', n: '돌풍', k: 'blind', t: 2.4, mult: 0.6, line: '돌풍에 밀려 뒤로 휘청' },
        buff: { ic: '🪁', n: '상승기류', k: 'tail', t: 2.6, mult: 1.2, line: '상승기류를 타고 활공' }
      },
      ghost: {
        n: '🎡 유령 놀이공원', d: '안개 낀 밤, 멈춘 관람차와 깜빡이는 전구',
        debuff: { ic: '👻', n: '유령 안개', k: 'blind', t: 2.2, mult: 0.58, line: '유령 안개에 깜짝 놀라 얼어붙어' },
        buff: { ic: '😱', n: '유령 추격', k: 'tail', t: 2.4, mult: 1.22, line: '유령에게 쫓겨 혼비백산 가속' }
      },
      moon: {
        spdAdj: { run: 0.3 },
        n: '🌕 달 기지', d: '지구가 떠 있는 하늘 아래 분화구 길',
        debuff: { ic: '☀️', n: '태양풍', k: 'blind', t: 2.6, mult: 0.62, line: '태양풍에 둥둥 떠서 헛발질' },
        buff: { ic: '🚀', n: '저중력 점프', k: 'tail', t: 2.4, mult: 1.22, line: '저중력으로 성큼성큼 대점프' }
      },
      candy: {
        spdAdj: { run: -0.35 },
        n: '🍭 과자 왕국', d: '쿠키 언덕과 초콜릿 강, 사탕 숲 사이 비스킷 길',
        debuff: { ic: '🍯', n: '시럽 비', k: 'blind', t: 2.6, mult: 0.62, line: '시럽 비에 발이 끈적끈적' },
        buff: { ic: '🍬', n: '설탕 폭주', k: 'tail', t: 2.4, mult: 1.22, line: '설탕을 너무 먹어서 폭주' }
      },
      shroom: {
        n: '🍄 버섯 숲의 밤', d: '빛나는 버섯과 반딧불 사이, 거대한 고목을 향해',
        debuff: { ic: '😪', n: '졸음 포자', k: 'blind', t: 2.6, mult: 0.62, line: '포자를 마시고 꾸벅꾸벅 졸면서' },
        buff: { ic: '🍄', n: '버섯 점프', k: 'tail', t: 2.2, mult: 1.24, line: '버섯을 밟고 통통 튀어 올라' }
      },
      clock: {
        spdAdj: { run: 0.4 },
        n: '⚙️ 태엽 시계탑', d: '거대한 톱니와 증기, 노을 진 황동 다리',
        debuff: { ic: '⏳', n: '시간 안개', k: 'blind', t: 2.6, mult: 0.6, line: '시간 안개에 갇혀 슬로모션' },
        buff: { ic: '⏩', n: '빨리 감기', k: 'tail', t: 2.2, mult: 1.25, line: '시간이 빨리 감겨 휘리릭' }
      }
    },
    // 캐릭터: 유형(능력치) · 스퍼트 성향 · 궁극기
    // 유형 속도(spd)와 캐릭터별 gainK 는 맵마다 1만 판 시뮬레이션으로 맞춘 값이에요 (tools/champ-tune.js)
    TYPES: {
      run: { n: '도주형', d: '출발이 빨라요', spd: 6.75, acc: 8, sta: 5.5, kick: 4, luck: 6 },
      lead: { n: '선행형', d: '앞에서 버텨요', spd: 5.5, acc: 7, sta: 6, kick: 5, luck: 6 },
      close: { n: '추입형', d: '막판에 무서워요', spd: 5.95, acc: 5, sta: 6, kick: 8, luck: 5 },
      stay: { n: '지구력형', d: '지치지 않아요', spd: 6.68, acc: 4, sta: 10, kick: 4.5, luck: 5.5 },
      lucky: { n: '행운형', d: '사고가 잘 안 나요', spd: 5.86, acc: 5, sta: 6, kick: 5, luck: 8 },
      all: { n: '만능형', d: '고르게 잘해요', spd: 5.61, acc: 6, sta: 6, kick: 6, luck: 6 }
    },
    // 궁극기 kind: acc(가속) · warp(순간 이동) · block(남 방해) · shield(방어, 맞는 순간 발동)
    // when: left(남은 거리 m 이하) · minRank/maxRank(그때 순위 조건) · pose: 쓰는 동안 자세 · fx: 그림 효과
    CHARS: {
      sunmu: { type: 'all', spurt: { at: 400, mult: 1.05, n: '일찍 치고 나가기' }, ult: { id: 'elec', kind: 'acc', gainK: 0.6, n: '⚡ 일렉트릭 순무', d: '번개처럼 찌릿찌릿 충전돼서 지그재그로 튀어 나가요', when: { left: 560, minRank: 2 }, prep: 0.5, prepMult: 0.4, go: 3.6, mult: 1.24, end: 0.5, line: ['찌릿찌릿! 순무가 충전됩니다!', '이게 무슨 일입니까, 순무 몸에서 번개가!', '일렉트릭 순무 출격!'] } },
      cat: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'box', kind: 'acc', gainK: 1.15, n: '📦 상자 발견', d: '길가의 상자를 보고 참지 못하고 들어가서 상자째 미끄러져요', when: { left: 760 }, prep: 0.8, prepMult: 0.05, go: 3.0, mult: 1.33, end: 0.4, line: ['아, 고양이 멈췄습니다… 상자입니다!', '경주 중에 상자라니, 참을 수 없었나 봅니다!', '상자째로 미끄러져 갑니다!'] } },
      deer: { type: 'run', spurt: { at: 380, mult: 1.04, n: '일찍 치고 나가기' }, ult: { id: 'pronk', kind: 'acc', gainK: 0.95, n: '🦌 통통 프롱킹', d: '네 발을 모아 통통 튀면서 달려요', when: { left: 980 }, prep: 0.4, prepMult: 0.6, go: 3.2, mult: 1.2, end: 0.4, line: ['사슴, 트램펄린이라도 밟았나요!', '통! 통! 통! 사슴이 튑니다!', '이게 사슴의 진짜 달리기입니다!'] } },
      polarbear: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'floe', kind: 'acc', gainK: 0.85, n: '🧊 유빙 썰매', d: '얼음판을 불러 배를 깔고 미끄러져요', when: { left: 600 }, prep: 0.6, prepMult: 0.3, go: 3.0, mult: 1.25, end: 0.5, line: ['북극곰, 얼음판을 꺼냅니다!', '배 깔고 쭈욱!', '저 덩치가 미끄러집니다!'] } },
      reindeer: { type: 'lead', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'nose', kind: 'acc', gainK: 1.02, n: '🔴 코 터보', d: '빨간 코가 로켓 분사구가 돼요', when: { left: 480 }, prep: 0.5, prepMult: 0.5, go: 2.4, mult: 1.3, end: 0.4, line: ['코에 불이 들어왔습니다!', '루돌프 코 터보!', '코가 엔진이었다니!'] } },
      otter: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'float', kind: 'acc', gainK: 0.86, n: '🌊 배영 모드', d: '물길을 만들고 배 위에 조개를 올린 채 배영으로 가요', when: { left: 820 }, prep: 0.5, prepMult: 0.5, go: 3.6, mult: 1.2, end: 0.4, line: ['수달, 누워버렸습니다!', '배영으로 경주를 합니다!', '여유롭게… 그런데 빠릅니다!'] } },
      hamster: { type: 'run', spurt: { at: 360, mult: 1.04, n: '일찍 치고 나가기' }, ult: { id: 'wheel', kind: 'acc', gainK: 1.04, n: '🎡 쳇바퀴 롤러', d: '쳇바퀴를 타고 굴러가요', when: { left: 900 }, prep: 0.5, prepMult: 0.4, go: 3.2, mult: 1.23, end: 0.4, line: ['햄스터의 쳇바퀴가 드디어 앞으로 갑니다!', '쳇바퀴 출동!', '평생 제자리였던 바퀴가 달립니다!'] } },
      penguin: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'toboggan', kind: 'acc', gainK: 0.73, n: '🐧 배 썰매', d: '엎드려서 배로 슬라이딩해요', when: { left: 520 }, prep: 0.4, prepMult: 0.5, go: 3.0, mult: 1.25, end: 0.4, line: ['펭귄, 엎드립니다!', '배 썰매 갑니다!', '펭귄의 고속 이동법!'] } },
      whale: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'spout', kind: 'acc', gainK: 0.8, n: '⛲ 분수 점프', d: '물기둥을 뿜고 그 힘으로 날아가요', when: { left: 640 }, prep: 0.6, prepMult: 0.2, go: 2.6, mult: 1.3, end: 0.5, line: ['고래가 물을 뿜습니다!', '고래가 날아요!', '육상 경기에 고래가 날고 있습니다!'] } },
      duck: { type: 'lucky', spurt: { at: 320, mult: 1.07, n: '보통' }, ult: { id: 'quack', kind: 'block', gainK: 0.55, n: '📢 꽥 소닉', d: '꽥! 반동으로 튀어나가고, 앞 친구 둘은 귀를 막고 느려져요', when: { left: 420, minRank: 3 }, prep: 0.5, prepMult: 0.6, target: 'ahead2', range: 40, eff: 'stun', effT: 1.1, go: 1.5, mult: 1.08, end: 0.3, line: ['꽥!!!', '오리의 목소리가 경기장을 덮습니다!', '앞에 있던 친구들, 귀를 막습니다!'] } },
      hippo: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'reveal', kind: 'acc', gainK: 0.89, n: '💨 반전 질주', d: '하마는 사실 빠르다! 다리가 안 보일 만큼 달려요', when: { left: 420 }, prep: 0.6, prepMult: 0.8, go: 2.4, mult: 1.32, end: 0.4, line: ['하마는… 사실 빠릅니다!', '다리가 안 보입니다!', '아무도 예상 못 한 속도!'] } },
      sheep: { type: 'lucky', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'fluff', kind: 'acc', gainK: 1.04, n: '☁️ 털 풍선', d: '털이 부풀어서 바람 타고 둥실 날아가요', when: { left: 700 }, prep: 0.6, prepMult: 0.5, go: 3.4, mult: 1.2, end: 0.6, line: ['양털이 부풉니다!', '구름이 달리는 것 같습니다!', '둥실둥실, 그런데 빠릅니다!'] } },
      dog: { type: 'lead', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'ball', kind: 'acc', gainK: 1.1, n: '🎾 공 던져줘!', d: '관중이 던진 공을 쫓아서 폭주해요', when: { left: 700 }, prep: 0.4, prepMult: 0.7, go: 3.0, mult: 1.24, end: 0.4, line: ['관중석에서 공이 날아옵니다!', '강아지, 공밖에 안 보입니다!', '공 하나에 우승을 겁니다!'] } },
      bunny: { type: 'run', spurt: { at: 360, mult: 1.04, n: '일찍 치고 나가기' }, ult: { id: 'carrot', kind: 'acc', gainK: 0.81, n: '🥕 당근 로켓', d: '당근에 올라타서 날아가요', when: { left: 540 }, prep: 0.5, prepMult: 0.4, go: 2.4, mult: 1.3, end: 0.4, line: ['토끼, 당근을 꺼냅니다… 타요?!', '당근 로켓 발사!', '먹을 걸 타고 날아갑니다!'] } },
      bear: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'playdead', kind: 'shield', gainK: 0.35, when: { left: 260 }, prep: 0.9, prepMult: 0.05, n: '😵 죽은 척', d: '날씨나 사고를 맞는 순간 죽은 척으로 넘기고 벌떡 일어나 달려요', go: 1.6, mult: 1.15, end: 0.2, line: ['곰이 쓰러졌습니다… 아니, 죽은 척입니다!', '날씨도 속았습니다!', '벌떡! 다시 달립니다!'] } },
      panda: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'roll', kind: 'acc', gainK: 1.04, n: '🐼 데굴데굴', d: '몸을 말아 굴러가요', when: { left: 760 }, prep: 0.4, prepMult: 0.6, go: 3.2, mult: 1.22, end: 0.6, line: ['판다가 굴러갑니다!', '데굴데굴데굴!', '저건 달리기입니까, 구르기입니까!'] } },
      frog: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'tongue', kind: 'warp', gainK: 0.99, n: '👅 혀 그래플링', d: '앞 깃대에 혀를 붙여서 슝 당겨 가요', when: { left: 360, minRank: 2 }, prep: 0.5, prepMult: 0.3, warp: 22, go: 0.6, mult: 1.0, end: 0.3, line: ['개구리 혀가 늘어납니다!', '혀로 당겨 갑니다!', '저게 되네요!'] } },
      fox: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'foxrain', kind: 'acc', gainK: 1.23, n: '🌦 여우비', d: '자기 위에만 맑은 비가 내리고 무지개를 타고 가요', when: { left: 520 }, prep: 0.5, prepMult: 0.6, go: 3.0, mult: 1.24, end: 0.4, line: ['해가 쨍한데 비가 옵니다!', '여우비입니다!', '무지개를 타고 갑니다!'] } },
      raccoon: { type: 'lucky', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'cart', kind: 'acc', gainK: 0.8, n: '🛒 쓰레기통 카트', d: '쓰레기통을 뒤져서 꺼낸 카트를 타요', when: { left: 680 }, prep: 0.7, prepMult: 0.2, go: 3.0, mult: 1.26, end: 0.4, line: ['너구리, 쓰레기통을 뒤집니다…', '카트가 나왔습니다!', '도시 너구리의 기술!'] } },
      pig: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'mud', kind: 'acc', gainK: 0.6, n: '🟤 진흙 스케이트', d: '진흙을 뿌리고 스케이트 타듯 미끄러져요', when: { left: 620 }, prep: 0.5, prepMult: 0.5, go: 3.2, mult: 1.22, end: 0.4, line: ['돼지가 진흙을 뿌립니다!', '더러울수록 빠릅니다!', '진흙 위의 피겨 스케이터!'] } },
      cow: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'milk', kind: 'acc', gainK: 0.81, n: '🥛 우유 제트', d: '우유를 뿜어서 추진해요', when: { left: 560 }, prep: 0.5, prepMult: 0.5, go: 3.0, mult: 1.26, end: 0.4, line: ['젖소에서 우유가 뿜어져 나옵니다!', '신선한 연료입니다!', '우유 제트!'] } },
      mouse: { type: 'run', spurt: { at: 360, mult: 1.04, n: '일찍 치고 나가기' }, ult: { id: 'hole', kind: 'warp', gainK: 0.66, n: '🕳 쥐구멍 워프', d: '트랙에 구멍을 내고 쏙 들어갔다가 앞에서 튀어나와요', when: { left: 640 }, prep: 0.6, prepMult: 0.1, warp: 24, go: 0.4, mult: 1.0, end: 0.3, line: ['쥐가 사라졌습니다!', '어디 갔죠?! …저기 나옵니다!', '지름길을 아는 쥐!'] } },
      koala: { type: 'lucky', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'awake', kind: 'acc', gainK: 0.75, n: '👀 4시간 각성', d: '하루 20시간 자는 코알라가 번쩍 깨어나 폭주했다가 다시 꾸벅해요', when: { left: 460 }, prep: 0.4, prepMult: 0.7, go: 2.2, mult: 1.38, end: 1.0, endMult: 0.8, line: ['코알라가… 눈을 떴습니다!', '각성한 코알라!', '아, 다시 졸기 시작합니다…'] } },
      squirrel: { type: 'run', spurt: { at: 360, mult: 1.04, n: '일찍 치고 나가기' }, ult: { id: 'glide', kind: 'acc', gainK: 1.0, n: '🪂 날다람쥐 활공', d: '팔다리를 쫙 펴고 활공해요', when: { left: 880 }, prep: 0.4, prepMult: 0.5, go: 3.2, mult: 1.22, end: 0.4, line: ['다람쥐가 날아오릅니다!', '활공!', '날다람쥐였습니다!'] } },
      chick: { type: 'lucky', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'egg', kind: 'acc', gainK: 0.9, n: '🥚 알로 복귀', d: '알 속으로 들어가 데굴데굴 굴러가요', when: { left: 720 }, prep: 0.5, prepMult: 0.4, go: 3.2, mult: 1.23, end: 0.4, line: ['병아리가… 알로 돌아갑니다?!', '태어난 걸 취소했습니다!', '알이 굴러갑니다!'] } },
      octopus: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'ink', kind: 'block', gainK: 0.94, n: '🖤 먹물 제트', d: '먹물로 추진하고, 바로 뒤 친구들은 앞이 안 보여요', when: { left: 500, maxRank: 3 }, prep: 0.4, prepMult: 0.6, target: 'behind', range: 35, eff: 'blind', effT: 2.2, go: 2.0, mult: 1.15, end: 0.4, line: ['문어, 먹물 발사!', '뒤에 있던 친구들 앞이 깜깜합니다!', '공격과 가속을 한 번에!'] } },
      ghost: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'phase', kind: 'warp', gainK: 0.77, n: '👻 통과', d: '반투명해져서 앞 친구 몸을 그대로 통과해요', when: { left: 400, minRank: 2 }, prep: 0.5, prepMult: 0.6, warp: 'pass', go: 1.5, mult: 1.1, end: 0.3, line: ['유령이 투명해집니다!', '그대로 통과! 이건 반칙 아닙니까!', '유령만 할 수 있는 추월!'] } },
      mushroom: { type: 'lucky', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'spore', kind: 'warp', gainK: 0.87, n: '🍄 포자 폭발', d: '펑! 포자 구름 반동으로 튀어 나가요', when: { left: 600 }, prep: 0.6, prepMult: 0.3, warp: 12, go: 2.0, mult: 1.12, end: 0.4, line: ['버섯이 부풀어 오릅니다!', '펑!', '포자 구름을 타고 날아갑니다!'] } },
      tofu: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'boing', kind: 'acc', gainK: 0.92, n: '🟨 탱글 튕기기', d: '젤리처럼 탱글탱글 튕기며 가요', when: { left: 820 }, prep: 0.4, prepMult: 0.6, go: 3.2, mult: 1.22, end: 0.4, line: ['두부가 튕깁니다!', '탱글탱글!', '두부라서 튕깁니다!'] } },
      dino: { type: 'lead', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'meteor', kind: 'acc', gainK: 1.09, n: '☄️ 운석 트라우마', d: '하늘에 운석이 보이자 짧은 팔을 휘저으며 도망쳐요', when: { left: 580 }, prep: 0.6, prepMult: 0.4, go: 2.8, mult: 1.27, end: 0.4, line: ['하늘에 운석이…!', '공룡, 멸종의 기억이 떠오릅니다!', '짧은 팔로 전력 질주!'] } },
      seal: { type: 'all', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'clap', kind: 'acc', gainK: 0.89, n: '👏 박수 추진', d: '앞지느러미로 박수 치는 반동으로 가요', when: { left: 700 }, prep: 0.4, prepMult: 0.6, go: 3.2, mult: 1.22, end: 0.4, line: ['물범이 박수를 칩니다!', '짝짝짝짝!', '박수가 동력입니다!'] } },
      hedgehog: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'spike', kind: 'acc', gainK: 1.04, n: '🌰 가시 공', d: '몸을 말아 가시 공으로 굴러가요', when: { left: 460 }, prep: 0.4, prepMult: 0.5, go: 2.6, mult: 1.27, end: 0.5, line: ['고슴도치가 몸을 맙니다!', '위험한 공이 굴러갑니다!', '아무도 못 막습니다!'] } },
      snowman: { type: 'stay', spurt: { at: 300, mult: 1.06, n: '꾸준히' }, ult: { id: 'melt', kind: 'acc', gainK: 0.81, n: '💧 녹는 중', d: '녹으면서 생긴 물길로 미끄러져요', when: { left: 520 }, prep: 0.6, prepMult: 0.4, go: 3.0, mult: 1.25, end: 0.6, line: ['눈사람이 녹습니다!', '빨라질수록 작아집니다!', '물길을 타고 미끄러집니다!'] } },
      dragon: { type: 'lead', spurt: { at: 320, mult: 1.06, n: '보통' }, ult: { id: 'burp', kind: 'acc', gainK: 0.95, n: '🔥 불꽃 트림', d: '꺽! 트림 불꽃 반동으로 날아가요', when: { left: 500 }, prep: 0.6, prepMult: 0.3, go: 2.4, mult: 1.3, end: 0.4, line: ['꼬마 용, 배를 두드립니다…', '꺽! 화르륵!', '트림으로 날아갑니다!'] } },
      tiger: { type: 'close', spurt: { at: 230, mult: 1.06, n: '막판 폭발' }, ult: { id: 'persimmon', kind: 'acc', gainK: 0.96, n: '🍊 곶감 공포', d: '곶감을 보고 기겁해서 도망치며 폭주해요', when: { left: 440 }, prep: 0.5, prepMult: 0.2, go: 2.4, mult: 1.3, end: 0.4, line: ['곶감이다!!!', '호랑이가 기겁합니다!', '전래동화 그대로입니다!'] } }
    },
    DEFAULT_CHAR: { type: 'all', spurt: { at: 400, mult: 1.06, n: '보통' }, ult: null },
    // 중계 자막 (상황별 8개 이상, 같은 문구가 연달아 나오지 않게)
    LINES: {
      start: ['출발했습니다!', '자, 문이 열렸습니다!', '힘차게 뛰쳐나갑니다!', '오늘도 진지하게, 출발!', '관중석이 들썩입니다, 출발!', '모두 깔끔한 출발!', '스타트 좋습니다!', '드디어 시작됐습니다!'],
      pass: ['{a}, {b}를 제쳤습니다!', '{a} 순위 상승!', '역전! {a}가 앞으로!', '{a}가 치고 올라옵니다!', '{b}, {a}에게 자리를 내줍니다!', '{a} 바깥쪽으로 추월!', '{a}의 추월, 깔끔합니다!', '아, {b}가 밀려납니다!'],
      lead: ['{a} 선두로 나섭니다!', '선두는 {a}!', '{a}가 맨 앞!', '{a}, 무리에서 빠져나옵니다!', '지금은 {a}의 경기입니다!', '{a} 선두 탈환!', '{a}가 앞을 막아섭니다!', '선두 교체, {a}!'],
      weather: ['{a}, {w}!', '날씨가 {a}를 노렸습니다!', '{a}에게 시련이 닥칩니다!', '하필 {a}입니다!', '{a}, 오늘 운이 없네요!', '{a} 앞이 안 보입니다!', '자연은 공평하지 않습니다, {a}!', '{a}, 버텨야 합니다!'],
      buff: ['{a}에게 행운이!', '{a}, 바람을 탔습니다!', '하늘이 {a}를 돕습니다!', '{a} 쭉쭉 나갑니다!', '{a}에게 순풍!', '{a}, 이게 웬 떡입니까!', '자연이 {a} 편입니다!', '{a}가 날아갑니다!'],
      spurt: ['라스트 스퍼트!', '남은 400, 승부처입니다!', '이제부터 진짜입니다!', '모두 낮게, 빠르게!', '마지막 직선!', '관중석이 일어섭니다!', '여기서 갈립니다!', '끝까지 모릅니다!'],
      close: ['접전입니다!', '머리 하나 차이!', '누가 이길지 모릅니다!', '나란히, 나란히!', '숨 막히는 승부!', '코 끝 싸움입니다!', '이건 사진 판정까지 가겠는데요!', '둘이 붙었습니다!'],
      tired: ['{a}, 지쳤습니다!', '{a} 발이 무거워집니다!', '{a}, 힘이 빠집니다!', '{a} 혀가 나왔어요!', '{a}, 숨이 찹니다!', '{a} 페이스가 떨어집니다!', '{a}, 버틸 수 있을까요!', '{a}, 여기서 한계입니다!'],
      count: ['남은 300!', '남은 200!', '남은 100! 마지막!'],
      finish: ['{a} 1등으로 들어옵니다!', '우승은 {a}!', '{a}, 해냈습니다!', '결승선을 가장 먼저 통과한 건 {a}!', '{a}의 날입니다!', '{a} 우승! 관중석이 터집니다!', '{a}, 오늘의 챔피언!', '믿을 수 없습니다, {a} 우승!']
    }
  };
  root.EB_CHAMPCFG = CFG;
})(typeof window !== 'undefined' ? window : globalThis);
