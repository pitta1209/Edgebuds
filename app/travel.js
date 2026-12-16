// 여행: 90분 이상 공부하면 캐릭터가 여행을 떠났다가 엽서(사진)를 들고 와요
(function (root) {
  // [배경 이름, 장소 이름, 등급(0 보통 · 1 드묾 · 2 전설 · 3 신화)]
  const PLACES = [
    ['hills', '초록 언덕', 0], ['forest', '깊은 숲', 0], ['sea', '여름 바다', 0], ['sky', '별 보는 밤', 0], ['city', '조용한 도시', 0],
    ['hanok', '노을 한옥 마을', 1], ['cyber', '비 내리는 네온 시티', 1], ['ocean', '산호초 바닷속', 1], ['candy', '캔디랜드', 1], ['space', '달 기지', 1],
    ['kingdom', '구름 위 황금 왕국', 2], ['fairy', '동화 왕국', 2],
    ['worldtree', '세계수의 숲', 3],
    // 1.20: 새 장소
    ['xmas', '크리스마스 마을', 1], ['winter', '포근한 겨울 숲', 2], ['dragon', '용의 성역', 3], ['village', '순무 마을 축제', 3], ['skywhale', '하늘 고래의 구름바다', 2]
  ];
  // 1.20: 같은 장소도 날씨 · 시간마다 다른 엽서 [키, 이름, 나올 확률(무게), 귀한 정도]
  const VARS = [['', '맑은 날', 30, 0], ['dusk', '노을 질 때', 18, 0], ['night', '별 뜬 밤', 16, 0], ['rain', '비 오는 날', 10, 1], ['snow', '눈 오는 날', 10, 1], ['bloom', '꽃잎 날리는 날', 8, 1], ['rainbow', '무지개 뜬 날', 5, 2], ['aurora', '오로라 밤', 3, 2]];
  const varOf = (v) => VARS.find((x) => x[0] === (v || '')) || VARS[0];
  const ckey = (a) => a.k + '~' + (a.v || '');
  const fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분');
  const RNAME = ['보통', '드묾', '전설', '신화'];
  const ODDS = { normal: [62, 30, 7, 1], best: [25, 45, 22, 8] };
  const cache = {};
  function thumb(k) {
    // 엽서 비율(약 2.4:1)보다 넓게 그려서 양옆을 잘라 꽉 채워요
    if (cache[k] == null) cache[k] = root.EB_SCENE ? root.EB_SCENE(k, 720) : '';
    return cache[k];
  }
  // ---------- 날씨: 엽서 위에 얹는 픽셀아트 (120×50 칸, 움직여요) ----------
  let wid = 0;
  function weather(v) {
    if (!v) return '';
    const id = 'pw' + (++wid);
    let seed = 7 + v.length * 13; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = 120, H = 50;
    const rect = (x, y, w, h, c, extra) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (extra || '') + '/>';
    const tint = (stops) => '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops.map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '" stop-opacity="' + a + '"/>').join('') + '</linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>';
    const tw = (x, y, c, d, b, s2) => rect(x, y, s2 || 1, s2 || 1, c, ' opacity="0"><animate attributeName="opacity" values="0;1;0" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></rect') ;
    let g = '';
    if (v === 'dusk') {
      g += tint([[0, '#ff6a3c', 0.55], [0.45, '#ffa05a', 0.35], [0.75, '#c8508a', 0.2], [1, '#5a2a6a', 0.3]]);
      // 낮게 걸린 해와 빛줄기
      g += '<circle cx="84" cy="30" r="9" fill="#ffd27a" opacity=".55"/><circle cx="84" cy="30" r="5" fill="#fff0c0" opacity=".9"/>';
      for (let i = 0; i < 4; i++) g += rect(60 + i * 10, 29 + i, 30 - i * 6, 1, '#fff0c0', ' opacity=".35"');
      // 새 두 마리
      g += '<g fill="#5a2a3a"><rect x="30" y="12" width="1" height="1"/><rect x="31" y="11" width="1" height="1"/><rect x="32" y="12" width="1" height="1"/><rect x="38" y="15" width="1" height="1"/><rect x="39" y="14" width="1" height="1"/><rect x="40" y="15" width="1" height="1"/><animateTransform attributeName="transform" type="translate" values="0 0;18 -3" dur="8s" repeatCount="indefinite"/></g>';
    }
    if (v === 'night') {
      g += tint([[0, '#0a1240', 0.78], [0.6, '#16205a', 0.6], [1, '#1a1a4a', 0.5]]);
      g += '<circle cx="98" cy="10" r="5" fill="#fff6d8"/><circle cx="96" cy="9" r="5" fill="#0e1748" opacity=".9"/>';
      for (let i = 0; i < 22; i++) g += tw(Math.round(R() * W), Math.round(R() * 26), i % 4 ? '#ffffff' : '#ffe9a0', (1.5 + R() * 2.5).toFixed(1), (-R() * 3).toFixed(1), i % 7 === 0 ? 2 : 1);
      // 반딧불
      for (let i = 0; i < 6; i++) { const x = Math.round(R() * W), y = 30 + Math.round(R() * 16); g += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#f6ff8a"><animate attributeName="opacity" values="0;1;0" dur="' + (2 + R() * 2).toFixed(1) + 's" begin="' + (-R() * 3).toFixed(1) + 's" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;' + (R() * 6 - 3).toFixed(0) + ' -3;0 0" dur="5s" repeatCount="indefinite"/></rect>'; }
    }
    if (v === 'rain') {
      g += tint([[0, '#3a4a66', 0.6], [0.6, '#4a5a78', 0.4], [1, '#3a4a60', 0.35]]);
      // 빗줄기: 비스듬한 3칸 픽셀 줄
      for (let i = 0; i < 46; i++) {
        const x = Math.round(R() * (W + 20)), d = (0.45 + R() * 0.3).toFixed(2), b = (-R()).toFixed(2), c = R() < 0.3 ? '#ffffff' : '#c8dcf4';
        g += '<g opacity=".8"><rect x="0" y="0" width="1" height="1" fill="' + c + '"/><rect x="-1" y="1" width="1" height="1" fill="' + c + '"/><rect x="-2" y="2" width="1" height="1" fill="' + c + '" opacity=".6"/><animateTransform attributeName="transform" type="translate" values="' + x + ' -4;' + (x - 14) + ' ' + (H + 2) + '" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></g>';
      }
      // 바닥 물튀김
      for (let i = 0; i < 10; i++) { const x = Math.round(R() * W), y = 44 + Math.round(R() * 5); g += '<g opacity="0"><rect x="' + (x - 1) + '" y="' + y + '" width="1" height="1" fill="#e8f2ff"/><rect x="' + (x + 1) + '" y="' + y + '" width="1" height="1" fill="#e8f2ff"/><rect x="' + x + '" y="' + (y - 1) + '" width="1" height="1" fill="#e8f2ff"/><animate attributeName="opacity" values="0;1;0" dur=".6s" begin="' + (-R()).toFixed(2) + 's" repeatCount="indefinite"/></g>'; }
    }
    if (v === 'snow') {
      g += tint([[0, '#c8d4f0', 0.45], [1, '#ffffff', 0.25]]);
      for (let i = 0; i < 40; i++) {
        const x = Math.round(R() * W), d = (3 + R() * 4).toFixed(1), b = (-R() * 6).toFixed(1), big = R() < 0.3;
        g += '<rect width="' + (big ? 2 : 1) + '" height="' + (big ? 2 : 1) + '" fill="#ffffff"><animateTransform attributeName="transform" type="translate" values="' + x + ' -2;' + (x + 3) + ' 15;' + (x - 2) + ' 32;' + (x + 2) + ' ' + (H + 2) + '" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></rect>';
      }
      g += rect(0, 47, W, 3, '#ffffff', ' opacity=".7"');
    }
    if (v === 'bloom') {
      g += tint([[0, '#ffd6e8', 0.35], [1, '#ffe8f0', 0.15]]);
      for (let i = 0; i < 26; i++) {
        const x = Math.round(R() * (W + 30)), d = (4 + R() * 4).toFixed(1), b = (-R() * 8).toFixed(1), c = ['#ffb7d0', '#ffc8dc', '#ff9fc0', '#ffe0ec'][i % 4];
        g += '<g><rect x="0" y="0" width="2" height="1" fill="' + c + '"/><rect x="1" y="1" width="1" height="1" fill="' + c + '"/><animateTransform attributeName="transform" type="translate" values="' + x + ' -3;' + (x - 12) + ' 18;' + (x - 20) + ' 34;' + (x - 34) + ' ' + (H + 2) + '" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></g>';
      }
    }
    if (v === 'rainbow') {
      g += tint([[0, '#fff6d0', 0.25], [1, '#ffffff', 0]]);
      // 계단식 픽셀 무지개
      const C = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'];
      C.forEach((c, i) => {
        const r = 46 - i * 2.2;
        for (let x = -r; x <= r; x++) { const y = Math.round(54 - Math.sqrt(Math.max(0, r * r - x * x)) * 0.92); g += rect(Math.round(60 + x), y, 1, 2, c, ' opacity=".42"'); }
      });
      g += '<g opacity=".9">' + [[22, 8], [94, 12], [60, 4]].map(([x, y]) => '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="1.8s" begin="' + (x / 40).toFixed(1) + 's" repeatCount="indefinite"/></rect>').join('') + '</g>';
    }
    if (v === 'aurora') {
      g += tint([[0, '#06102e', 0.85], [0.55, '#0e1c48', 0.6], [1, '#101c40', 0.45]]);
      for (let i = 0; i < 18; i++) g += tw(Math.round(R() * W), Math.round(R() * 30), '#ffffff', (2 + R() * 2).toFixed(1), (-R() * 3).toFixed(1));
      // 커튼처럼 드리운 오로라: 세로 픽셀 기둥이 물결쳐요
      const bands = [['#5cffb0', 2, 0], ['#3fd8ff', 6, 2.2], ['#b07cff', 9, 4.4]];
      bands.forEach(([c, base, ph], bi) => {
        let col = '';
        for (let x = 0; x < W; x += 2) {
          const top = Math.round(base + 4 * Math.sin(x / 13 + ph) + 2 * Math.sin(x / 5 + ph * 2)), len = 7 + Math.round(4 * Math.sin(x / 9 + ph));
          col += '<rect x="' + x + '" y="' + top + '" width="2" height="' + len + '" fill="' + c + '" opacity="' + (0.18 + 0.22 * ((Math.sin(x / 7 + ph) + 1) / 2)).toFixed(2) + '"/>';
          col += '<rect x="' + x + '" y="' + (top + len - 1) + '" width="2" height="1" fill="#ffffff" opacity=".25"/>';
        }
        g += '<g>' + col + '<animateTransform attributeName="transform" type="translate" values="0 0;' + (bi % 2 ? -6 : 6) + ' 1;0 0" dur="' + (6 + bi * 2) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;1;.7" dur="' + (4 + bi) + 's" repeatCount="indefinite"/></g>';
      });
    }
    return '<svg class="pw" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">' + g + '</svg>';
  }

  function init(api) {
    const { me, $, load, store, esc, sysLog } = api;
    let album = load('eb_album', []); if (!Array.isArray(album)) album = [];

    function pick(best) {
      const o = best ? ODDS.best : ODDS.normal;
      let r = Math.random() * 100, tier = 0;
      for (let t = 0; t < 4; t++) { r -= o[t]; if (r < 0) { tier = t; break; } }
      const pool = PLACES.filter((p) => p[2] === tier);
      // 아직 없는 곳을 조금 더 잘 나오게
      const fresh = pool.filter((p) => !album.some((a) => a.k === p[0]));
      const from = fresh.length && Math.random() < 0.6 ? fresh : pool;
      return from[Math.floor(Math.random() * from.length)];
    }
    function pickVar(k, best) {
      // 아직 없는 날씨를 조금 더 잘 나오게, 오래 공부하면 귀한 날씨가 더 잘 나와요
      const ws = VARS.map((v) => v[2] * (best && v[3] ? 2 : 1) * (album.some((a) => a.k === k && (a.v || '') === v[0]) ? 1 : 1.8));
      let r = Math.random() * ws.reduce((a, b) => a + b, 0);
      for (let i = 0; i < VARS.length; i++) { r -= ws[i]; if (r < 0) return VARS[i][0]; }
      return '';
    }

    function card(p, who, big, v) {
      const [k, name0, tier] = p, V = varOf(v), name = name0 + (V[0] ? ' · ' + V[1] : '');
      return '<div class="pcard2 t' + tier + (big ? ' big' : '') + '"><div class="pimg">' + thumb(k) + weather(V[0]) + (V[3] >= 2 ? '<i class="pvstar">✨</i>' : '') +
        (who && who.length ? '<div class="pwho">' + who.map((w) => '<span class="av">' + api.avatar(w) + '</span>').join('') + '</div>' : '') +
        '</div><div class="pcap"><b>' + esc(name) + '</b><span class="rt t' + tier + '">' + RNAME[tier] + '</span></div></div>';
    }

    // 공부 시작: 90분 이상이면 출발
    function start(min) {
      if (min < 90) return;
      sysLog(me.name + '가 배낭을 메고 여행을 떠났어요. 공부를 끝까지 마치면 엽서를 들고 돌아와요.', true);
      api.toast('캐릭터가 여행을 떠났어요 · 공부 끝나면 돌아와요', 2400);
    }
    // 공부 끝: 다 했으면 엽서
    function end(done, min, clean, mates) {
      if (min < 90) return;
      if (!done) { sysLog('여행에서 일찍 돌아왔어요. 이번엔 엽서가 없어요.', true); return; }
      const best = min >= 120 && clean;
      const p = pick(best);
      const who = [me.animal].concat((mates || []).slice(0, 3).map((m) => m.animal));
      const v = pickVar(p[0], best);
      const isNew = !album.some((a) => ckey(a) === p[0] + '~' + v);
      const entry = { k: p[0], v, ts: Date.now(), who, min };
      album.unshift(entry); album = album.slice(0, 120); store('eb_album', album);
      sysLog('여행에서 돌아왔어요! "' + p[1] + (v ? ' · ' + varOf(v)[1] : '') + '" 엽서를 받았어요' + (isNew ? ' (새 엽서!)' : '') + (mates && mates.length ? ' (친구 ' + mates.length + '명이랑 같이 찍었어요)' : ''), true);
      if (p[2] >= 2 || varOf(v)[3] >= 2) api.emit({ t: 'postcard', k: p[0], v });
      const ov = document.createElement('div'); ov.className = 'reveal open postrev t' + (p[2] + 2);
      ov.innerHTML = '<div class="rcard"><span class="sub">' + fmtMin(min) + ' 공부 여행에서 돌아왔어요</span>' + card(p, who, true, v) + (isNew ? '<span class="newpc">새 엽서!</span>' : '') + '<button type="button" class="btn primary">엽서첩에 넣기</button></div>';
      document.body.appendChild(ov); api.dragging(true);
      api.sfx(p[2] >= 2 ? 'win' : 'unlock'); if (p[2] >= 2) api.heartsBurst(me, 12);
      ov.querySelector('button').addEventListener('click', () => { ov.remove(); api.dragging(false); renderAlbum(); });
    }

    function renderAlbum() {
      const box = $('albumBox'); if (!box) return;
      const got = new Set(album.map((a) => a.k)), gotC = new Set(album.map(ckey));
      $('albumCount') && ($('albumCount').textContent = '장소 ' + got.size + '/' + PLACES.length + ' · 엽서 ' + gotC.size + '/' + PLACES.length * VARS.length);
      if (!album.length) { box.innerHTML = '<p class="empty">아직 엽서가 없어요.<br>90분 이상 공부하면 캐릭터가 여행을 다녀와요.</p>'; return; }
      box.innerHTML = '<div class="album">' + album.slice(0, 24).map((a, i) => { const p = PLACES.find((x) => x[0] === a.k); if (!p) return ''; return '<button type="button" class="ab" data-a="' + i + '">' + card(p, a.who, false, a.v) + '</button>'; }).join('') + '</div>';
      box.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
        const a = album[+b.dataset.a], p = PLACES.find((x) => x[0] === a.k);
        const ov = document.createElement('div'); ov.className = 'reveal open postrev t' + (p[2] + 2);
        ov.innerHTML = '<div class="rcard"><span class="sub">' + new Date(a.ts).toLocaleDateString() + ' · ' + fmtMin(a.min) + ' 공부</span>' + card(p, a.who, true, a.v) + '<div class="row"><button type="button" class="btn" data-brag>친구들한테 보여주기</button><button type="button" class="btn primary" data-x>닫기</button></div></div>';
        document.body.appendChild(ov); api.dragging(true);
        const close = () => { ov.remove(); api.dragging(false); };
        ov.querySelector('[data-x]').addEventListener('click', close);
        ov.querySelector('[data-brag]').addEventListener('click', () => { api.emit({ t: 'postcard', k: a.k, v: a.v || '' }); api.toast('친구들한테 엽서를 보여줬어요', 1600); close(); });
      }));
    }

    function onEvent(ev) {
      if (ev.t !== 'postcard') return false;
      const rec = api.peers.get(ev.from), p = PLACES.find((x) => x[0] === ev.k);
      if (!rec || !p) return true;
      const V = varOf(typeof ev.v === 'string' ? ev.v : '');
      sysLog(rec.name + '님이 여행에서 "' + p[1] + (V[0] ? ' · ' + V[1] : '') + '" 엽서를 가져왔어요', true);
      const old = document.querySelector('.bragcard'); if (old) old.remove();
      const el = document.createElement('div'); el.className = 'bragcard post r' + (p[2] + 2);
      el.innerHTML = '<div class="bpost">' + thumb(p[0]) + weather(V[0]) + '</div><div class="btx"><span class="sub">' + esc(rec.name) + '님의 여행 엽서</span><b>' + esc(p[1]) + '</b><span class="rt t' + p[2] + '">' + RNAME[p[2]] + '</span></div><div class="bbtn"><button type="button" class="icon-btn" aria-label="닫기">✕</button></div>';
      document.body.appendChild(el);
      const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
      el.querySelector('.icon-btn').addEventListener('click', close); setTimeout(close, 9000);
      return true;
    }

    return { start, end, renderAlbum, onEvent, onTab: (n) => { if (n === 'deco') renderAlbum(); } };
  }
  root.EB_TRAVEL = { init, PLACES, VARS, weather, thumb };
})(typeof window !== 'undefined' ? window : globalThis);
