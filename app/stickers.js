// 움직이는 픽셀 이모티콘 (채팅 스티커)
(function (root) {
  const S = root.EB_SPRITES;
  const fr = (a, skin, acc) => S.frames(a, 4, acc || '', skin || '');
  // 팩: [이름, 가격, { 키: [이름, () => 프레임 배열] }]
  const PACKS = {
    pals: ['걷는 친구들', 0, {
      cat: ['고양이', () => fr('cat').walk], dog: ['강아지', () => fr('dog').walk], penguin: ['펭귄', () => fr('penguin').walk],
      frog: ['개구리', () => fr('frog').walk], bunny: ['토끼', () => fr('bunny').walk], whale: ['고래', () => fr('whale').walk],
      sleepy: ['꾸벅', () => [fr('bear').idle, fr('bear').blink, fr('bear').sit, fr('bear').sit]], held: ['번쩍', () => fr('duck').held]
    }],
    sunmu: ['잠옷 순무', 300, {
      walk: ['총총', () => fr('sunmu').walk], fly: ['파닥', () => fr('sunmu').held], angry: ['부글', () => [fr('sunmu').angry, fr('sunmu').idle, fr('sunmu').angry, fr('sunmu').angry]],
      blink: ['깜빡', () => [fr('sunmu').idle, fr('sunmu').idle, fr('sunmu').blink, fr('sunmu').idle]], sit: ['털썩', () => [fr('sunmu').idle, fr('sunmu').sit, fr('sunmu').sit, fr('sunmu').sit]],
      santa: ['산타', () => S.frames('sunmu', 4, '', 'santa').walk]
    }],
    fawn: ['노말 순무 감정', 800, {
      cheer: ['신나!', () => fr('sunmu', 'fawn').emo.cheer], dance: ['둠칫', () => fr('sunmu', 'fawn').emo.dance], moon: ['문워크', () => fr('sunmu', 'fawn').emo.moon],
      love: ['사랑해', () => fr('sunmu', 'fawn').emo.hug], sad: ['흑흑', () => fr('sunmu', 'fawn').emo.sad], mad: ['화났어', () => fr('sunmu', 'fawn').emo.angry],
      yum: ['냠냠', () => fr('sunmu', 'fawn').emo.eat], melt: ['녹는다', () => fr('sunmu', 'fawn').emo.melt], hi: ['안녕', () => fr('sunmu', 'fawn').idleSeq.slice(10, 15)]
    }],
    fawn2: ['노말 순무 감정 2', 600, {
      shock: ['깜짝!', () => fr('sunmu', 'fawn').emo.shock], shy: ['부끄', () => fr('sunmu', 'fawn').emo.shy], sleepy: ['졸려…', () => fr('sunmu', 'fawn').emo.sleepy],
      bow: ['꾸벅', () => fr('sunmu', 'fawn').emo.bow], hmm: ['갸웃?', () => fr('sunmu', 'fawn').emo.hmm], ears: ['쫑긋', () => fr('sunmu', 'fawn').emo.ears],
      best: ['최고!', () => fr('sunmu', 'fawn').emo.best], spin: ['신난다', () => fr('sunmu', 'fawn').emo.spin], stomp: ['쿵쿵 짜증', () => fr('sunmu', 'fawn').emo.stomp]
    }],
    pals2: ['더 많은 친구들', 200, {
      hamster: ['햄스터', () => fr('hamster').walk], otter: ['수달', () => fr('otter').walk], panda: ['판다', () => fr('panda').walk], fox: ['여우', () => fr('fox').walk],
      pig: ['돼지', () => fr('pig').walk], chick: ['병아리', () => fr('chick').walk], koala: ['코알라', () => fr('koala').walk], hedgehog: ['고슴도치', () => fr('hedgehog').walk],
      dino: ['공룡', () => fr('dino').walk], octopus: ['문어', () => fr('octopus').walk], ghost: ['유령', () => fr('ghost').walk], tiger: ['호랑이', () => fr('tiger').walk]
    }],
    poses: ['친구들 표정', 300, {
      catup: ['고양이 번쩍', () => fr('cat').held], dogsit: ['강아지 앉아', () => [fr('dog').idle, fr('dog').sit, fr('dog').sit, fr('dog').blink]], pengnap: ['펭귄 졸음', () => [fr('penguin').idle, fr('penguin').blink, fr('penguin').sit, fr('penguin').sit]],
      frogup: ['개구리 폴짝', () => fr('frog').held], bunnymad: ['토끼 부글', () => [fr('bunny').angry, fr('bunny').idle, fr('bunny').angry, fr('bunny').angry].filter(Boolean)], pandasit: ['판다 털썩', () => [fr('panda').idle, fr('panda').sit, fr('panda').sit, fr('panda').sit]]
    }],
    baby: ['아기 순무', 400, {
      walk: ['아장아장', () => fr('sunmu_baby').walk], up: ['안아줘', () => fr('sunmu_baby').held], nap: ['쿨쿨', () => [fr('sunmu_baby').sit, fr('sunmu_baby').sit, fr('sunmu_baby').blink, fr('sunmu_baby').sit]]
    }],
    wizard: ['마법사 순무', 1200, {
      // 1.23.2: 예전엔 없는 스킨 이름을 써서 4개 중 3개가 안 보였어요 → 마법사 스킨 그림으로 고침
      walk: ['출동', () => S.frames('sunmu', 4, '', 'wizard').walk], cheer: ['얍!', () => S.frames('sunmu', 4, '', 'wizard').held],
      dance: ['마법 춤', () => { const F = S.frames('sunmu', 4, '', 'wizard'); return [F.walk[0], F.held[0], F.walk[2] || F.walk[1], F.held[1] || F.held[0]]; }],
      love: ['하트 마법', () => { const F = S.frames('sunmu', 4, '', 'wizard'); return [F.idle, F.blink, F.idle, F.sit]; }]
    }]
  };
  const valid = (key) => { const [p, k] = String(key || '').split(':'); return !!(PACKS[p] && PACKS[p][2][k]); };
  const cache = {};
  function html(key, size) {
    if (!valid(key)) return '';
    const [p, k] = key.split(':');
    let f = cache[key];
    if (!f) { try { f = cache[key] = (PACKS[p][2][k][1]() || []).filter(Boolean); } catch (e) { f = cache[key] = []; } }
    if (!f.length) return '';
    return '<span class="stk' + (size ? ' ' + size : '') + '" data-n="' + f.length + '">' + f.map((s, i) => '<i' + (i ? '' : ' class="on"') + '>' + s + '</i>').join('') + '</span>';
  }
  const label = (key) => { const [p, k] = String(key).split(':'); return valid(key) ? PACKS[p][2][k][0] : '스티커'; };
  // 모든 스티커를 같은 박자로 움직여요
  let tick = 0;
  setInterval(() => {
    tick++;
    document.querySelectorAll('.stk').forEach((el) => {
      if (!el.getClientRects().length) return;
      const n = +el.dataset.n || 1, kids = el.children, j = tick % n;
      for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('on', i === j);
    });
  }, 200);
  root.EB_STK = { PACKS, valid, html, label };
})(typeof window !== 'undefined' ? window : globalThis);
