// 여행: 90분 이상 공부하면 캐릭터가 여행을 떠났다가 엽서(사진)를 들고 와요
(function (root) {
  // [배경 이름, 장소 이름, 등급(0 보통 · 1 드묾 · 2 전설 · 3 신화)]
  const PLACES = [
    ['hills', '초록 언덕', 0], ['forest', '깊은 숲', 0], ['sea', '여름 바다', 0], ['sky', '별 보는 밤', 0], ['city', '조용한 도시', 0],
    ['hanok', '노을 한옥 마을', 1], ['cyber', '비 내리는 네온 시티', 1], ['ocean', '산호초 바닷속', 1], ['candy', '캔디랜드', 1], ['space', '달 기지', 1],
    ['kingdom', '구름 위 황금 왕국', 2], ['fairy', '동화 왕국', 2],
    ['worldtree', '세계수의 숲', 3]
  ];
  const fmtMin = (m) => (m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분');
  const RNAME = ['보통', '드묾', '전설', '신화'];
  const ODDS = { normal: [62, 30, 7, 1], best: [25, 45, 22, 8] };
  const cache = {};
  function thumb(k) {
    if (cache[k] == null) cache[k] = root.EB_SCENE ? root.EB_SCENE(k, 420) : '';
    return cache[k];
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

    function card(p, who, big) {
      const [k, name, tier] = p;
      return '<div class="pcard2 t' + tier + (big ? ' big' : '') + '"><div class="pimg">' + thumb(k) +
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
      const entry = { k: p[0], ts: Date.now(), who, min };
      album.unshift(entry); album = album.slice(0, 120); store('eb_album', album);
      sysLog('여행에서 돌아왔어요! "' + p[1] + '" 엽서를 받았어요' + (mates && mates.length ? ' (친구 ' + mates.length + '명이랑 같이 찍었어요)' : ''), true);
      if (p[2] >= 2) api.emit({ t: 'postcard', k: p[0] });
      const ov = document.createElement('div'); ov.className = 'reveal open postrev t' + (p[2] + 2);
      ov.innerHTML = '<div class="rcard"><span class="sub">' + fmtMin(min) + ' 공부 여행에서 돌아왔어요</span>' + card(p, who, true) + '<button type="button" class="btn primary">엽서첩에 넣기</button></div>';
      document.body.appendChild(ov); api.dragging(true);
      api.sfx(p[2] >= 2 ? 'win' : 'unlock'); if (p[2] >= 2) api.heartsBurst(me, 12);
      ov.querySelector('button').addEventListener('click', () => { ov.remove(); api.dragging(false); renderAlbum(); });
    }

    function renderAlbum() {
      const box = $('albumBox'); if (!box) return;
      const got = new Set(album.map((a) => a.k));
      $('albumCount') && ($('albumCount').textContent = got.size + ' / ' + PLACES.length + '곳');
      if (!album.length) { box.innerHTML = '<p class="empty">아직 엽서가 없어요.<br>90분 이상 공부하면 캐릭터가 여행을 다녀와요.</p>'; return; }
      box.innerHTML = '<div class="album">' + album.slice(0, 24).map((a, i) => { const p = PLACES.find((x) => x[0] === a.k); if (!p) return ''; return '<button type="button" class="ab" data-a="' + i + '">' + card(p, a.who, false) + '</button>'; }).join('') + '</div>';
      box.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
        const a = album[+b.dataset.a], p = PLACES.find((x) => x[0] === a.k);
        const ov = document.createElement('div'); ov.className = 'reveal open postrev t' + (p[2] + 2);
        ov.innerHTML = '<div class="rcard"><span class="sub">' + new Date(a.ts).toLocaleDateString() + ' · ' + fmtMin(a.min) + ' 공부</span>' + card(p, a.who, true) + '<div class="row"><button type="button" class="btn" data-brag>친구들한테 보여주기</button><button type="button" class="btn primary" data-x>닫기</button></div></div>';
        document.body.appendChild(ov); api.dragging(true);
        const close = () => { ov.remove(); api.dragging(false); };
        ov.querySelector('[data-x]').addEventListener('click', close);
        ov.querySelector('[data-brag]').addEventListener('click', () => { api.emit({ t: 'postcard', k: a.k }); api.toast('친구들한테 엽서를 보여줬어요', 1600); close(); });
      }));
    }

    function onEvent(ev) {
      if (ev.t !== 'postcard') return false;
      const rec = api.peers.get(ev.from), p = PLACES.find((x) => x[0] === ev.k);
      if (!rec || !p) return true;
      sysLog(rec.name + '님이 여행에서 "' + p[1] + '" 엽서를 가져왔어요', true);
      const old = document.querySelector('.bragcard'); if (old) old.remove();
      const el = document.createElement('div'); el.className = 'bragcard post r' + (p[2] + 2);
      el.innerHTML = '<div class="bpost">' + thumb(p[0]) + '</div><div class="btx"><span class="sub">' + esc(rec.name) + '님의 여행 엽서</span><b>' + esc(p[1]) + '</b><span class="rt t' + p[2] + '">' + RNAME[p[2]] + '</span></div><div class="bbtn"><button type="button" class="icon-btn" aria-label="닫기">✕</button></div>';
      document.body.appendChild(el);
      const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
      el.querySelector('.icon-btn').addEventListener('click', close); setTimeout(close, 9000);
      return true;
    }

    return { start, end, renderAlbum, onEvent, onTab: (n) => { if (n === 'deco') renderAlbum(); } };
  }
  root.EB_TRAVEL = { init, PLACES };
})(typeof window !== 'undefined' ? window : globalThis);
