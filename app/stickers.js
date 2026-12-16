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
    baby: ['아기 순무', 400, {
      walk: ['아장아장', () => fr('sunmu_baby').walk], up: ['안아줘', () => fr('sunmu_baby').held], nap: ['쿨쿨', () => [fr('sunmu_baby').sit, fr('sunmu_baby').sit, fr('sunmu_baby').blink, fr('sunmu_baby').sit]]
    }],
    wizard: ['마법사 순무', 1200, {
      walk: ['출동', () => S.frames('sunmu', 4, '', 'fawnwizard').walk], cheer: ['얍!', () => S.frames('sunmu', 4, '', 'fawnwizard').emo.cheer],
      dance: ['마법 춤', () => S.frames('sunmu', 4, '', 'fawnwizard').emo.dance], love: ['하트 마법', () => S.frames('sunmu', 4, '', 'fawnwizard').emo.hug]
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
