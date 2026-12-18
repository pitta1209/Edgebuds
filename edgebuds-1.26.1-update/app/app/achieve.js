// 캐릭터 업적: 처음엔 5종만 열려 있고, 나머지는 놀면서 조건을 채우면 열려요
(function (root) {
  const START = ['deer', 'penguin', 'whale', 'duck', 'cat'];
  // 캐릭터: [기록 이름, 목표, 설명]
  const REQ = {
    hippo: ['msg', 30, '메시지 30개 보내기'],
    sheep: ['pet', 10, '친구 10번 쓰다듬기'],
    bunny: ['games', 5, '게임 5판 하기'],
    dog: ['throw', 30, '친구한테 30번 던지기'],
    bear: ['study', 3, '공부 3번 끝내기'],
    frog: ['poke', 20, '콕 찌르기 20번'],
    panda: ['hug', 10, '포옹 10번'],
    hamster: ['todo', 10, '할 일 10개 끝내기'],
    raccoon: ['days', 3, '3일 접속하기'],
    cow: ['emote', 20, '감정 표현 20번'],
    mouse: ['doodle', 3, '그림 쪽지 3번 보내기'],
    fox: ['wins', 3, '게임 3번 이기기'],
    pig: ['hearts', 100, '하트 100개 모으기 (누적)'],
    otter: ['fish', 5, '물고기 5마리 낚기'],
    squirrel: ['gift', 3, '선물 3번 보내기'],
    octopus: ['stack', 5, '탑 쌓기 5번'],
    mushroom: ['follow', 10, '따라가기 10번'],
    hedgehog: ['nag', 5, '친구 독촉 5번'],
    koala: ['studyMin', 300, '공부 누적 5시간'],
    chick: ['msg', 150, '메시지 150개 보내기'],
    ghost: ['days', 7, '7일 접속하기'],
    tofu: ['todo', 50, '할 일 50개 끝내기'],
    seal: ['dex', 8, '물고기 8종 모으기'],
    dino: ['wins', 15, '게임 15번 이기기'],
    tiger: ['studyMin', 1200, '공부 누적 20시간']
  };
  const SPECIAL = { sunmu: '별 잡기에서 한 번 이기기', snowman: '눈싸움 대전에서 한 번 이기기', dragon: '메테오 피하기에서 한 번 이기기' };

  let stats = {};
  try { stats = JSON.parse(localStorage.getItem('eb_stats') || '{}') || {}; } catch (e) { stats = {}; }
  const save = () => { try { localStorage.setItem('eb_stats', JSON.stringify(stats)); } catch (e) {} };

  // 성장 경험치: 어떤 기록이 얼마나 쌓이는지
  const XP = { studyMin: 1, msg: 1, games: 3, wins: 5, pet: 1, hug: 2, poke: 1, todo: 2, throw: 0.5, doodle: 2, gift: 3, fish: 2, days: 15, follow: 1, stack: 1, emote: 0.5, nag: 1 };
  // 1.19.2: 누적 하트 기록이 안 쌓이던 버그 보정 — 지금 가진 하트만큼은 바로 인정
  try { const h = +JSON.parse(localStorage.getItem('eb_hearts') || '0') || 0; if (!stats.heartsFix) { stats.hearts = Math.max(+stats.hearts || 0, h); stats.heartsFix = 1; } } catch (e) { /* 무시 */ }
  if (stats.xp == null) { let x = 0; Object.keys(XP).forEach((k) => { x += (+stats[k] || 0) * XP[k]; }); stats.xp = Math.round(x); }
  const A = {
    XP, onXp: null,
    START, REQ, SPECIAL,
    onUnlock: null,      // (k) => 캐릭터 열기
    get: (k) => +stats[k] || 0,
    bump(k, n) {
      const v = n == null ? 1 : n;
      stats[k] = (+stats[k] || 0) + v;
      if (XP[k]) { stats.xp = (+stats.xp || 0) + XP[k] * v; if (A.onXp) setTimeout(() => A.onXp(stats.xp), 0); }
      // 이번 주 기록 (월요일 시작)
      if (k === 'studyMin' || k === 'hearts' || k === 'wins') {
        const wk = A.weekId();
        if (!stats.wk || stats.wk.id !== wk) stats.wk = { id: wk, studyMin: 0, hearts: 0, wins: 0 };
        stats.wk[k] += v;
      }
      save(); A.check(k);
      A._ls.forEach((fn) => { try { fn(k, v); } catch (e) { /* 무시 */ } });
    },
    _ls: [], listen(fn) { A._ls.push(fn); },
    weekId() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
    week() { const w = stats.wk; return w && w.id === A.weekId() ? w : { id: A.weekId(), studyMin: 0, hearts: 0, wins: 0 }; },
    setMax(k, v) { if (v > (+stats[k] || 0)) { stats[k] = v; save(); A.check(k); } },
    check(stat) {
      if (!A.onUnlock) return;
      Object.entries(REQ).forEach(([ch, [s, n]]) => { if ((!stat || s === stat) && A.get(s) >= n) A.onUnlock(ch); });
    },
    // 잠긴 캐릭터 설명 (진행도 포함)
    hint(k) {
      if (SPECIAL[k]) return SPECIAL[k];
      const r = REQ[k]; if (!r) return '';
      return r[2] + ' (' + Math.min(A.get(r[0]), r[1]) + '/' + r[1] + ')';
    },
    needs: (k) => !!(REQ[k] || SPECIAL[k])
  };
  // 접속한 날 세기
  const d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  if (stats.lastDay !== today) { stats.lastDay = today; stats.days = (+stats.days || 0) + 1; save(); }

  root.EB_ACH = A;
  save(); setTimeout(() => A.check('hearts'), 4000);   // 보정한 누적 하트로 잠금 바로 확인
})(typeof window !== 'undefined' ? window : globalThis);
