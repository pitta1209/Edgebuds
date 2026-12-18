// 1.21 컴퓨터 연동: 설정 · 창 위 캐릭터 · 모니터 넘나들기 · 유튜브/음악 상태 · 친구에게 화면 공유
// 새 설치 파일(shell 3 이상)에서만 켜져요. 예전 설치 파일이면 설정에 안내만 보여요.
(function (root) {
  const SHARE_MAX = 4;
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

  function init(api, eb, hooks) {
    const { $, esc, me, peers } = api;
    const ok = !!(eb && eb.desk && eb.shell >= 3);
    root.EB_DESK.dbg = { api };
    let G_dbgT = 0;
    let st = {}, front = null, disp = { left: false, right: false, count: 1 };

    // ---------- 설정 화면 ----------
    const ROWS = [
      ['hotkey', '⌨️ 단축키로 채팅 열기', (p) => (p === 'darwin' ? '⌘' : 'Ctrl') + '+Shift+E · 다른 앱을 쓰다가 바로 답장'],
      ['login', '🚀 컴퓨터 켜면 자동으로 실행', () => ''],
      ['fullTop', '🖥 전체화면 앱 위에도 보이기', () => '끄면 게임·영상이 전체화면일 때 숨어요'],
      ['hideShare', '🙈 화면 공유·녹화에 안 보이게', () => '켜면 Zoom·디스코드 공유와 스크린샷에 캐릭터가 안 찍혀요'],
      ['present', '📽 발표할 때 숨기기', () => '키노트·파워포인트 슬라이드 쇼 중엔 캐릭터와 알림을 숨겨요'],
      ['ledge', '🪟 창 위에 올라가기', () => '캐릭터가 앞에 있는 창 윗변에 올라가서 놀아요 (끌어서 올려도 돼요)'],
      ['ytQuiet', '📺 유튜브 볼 때 조용히', () => '유튜브 창이 앞에 있으면 말풍선과 소리를 줄여요'],
      ['ytShow', '📺 유튜브 보는 중 친구에게 표시', () => '프로필에 "유튜브 보는 중"이 떠요 (제목은 안 보내요)'],
      ['music', '🎵 듣는 노래 친구에게 표시', (p) => (p === 'darwin' ? 'Spotify · Apple Music' : 'Spotify') + ' 에서 재생 중인 곡']
    ];
    function mountSettings() {
      const anchor = $('eRemind'); if (!anchor || $('deskBox')) return;
      const lab = anchor.closest('label');
      const box = document.createElement('div'); box.id = 'deskBox'; box.className = 'setgroup deskbox';
      lab.after(box);
      renderSettings();
    }
    async function renderSettings() {
      const box = $('deskBox'); if (!box) return;
      if (!ok) { box.innerHTML = '<b class="setlab">💻 컴퓨터 연동</b><p class="sub">단축키 · 자동 실행 · 창 위 캐릭터 · 화면 공유 같은 기능은 <b>새 설치 파일(1.21)</b>에서 켜져요. 한 번만 다시 설치하면 다음부터는 자동으로 업데이트돼요.</p>'; return; }
      try { st = await eb.desk.get(); } catch (e) { st = {}; }
      const pf = st.platform || eb.platform;
      box.innerHTML = '<b class="setlab">💻 컴퓨터 연동</b>' +
        (st.perm === 'need' ? '<div class="deskperm"><span>🔐 창 위 캐릭터 · 유튜브 · 음악 표시는 맥의 <b>손쉬운 사용</b> 권한이 필요해요.</span><button type="button" class="btn sm" data-perm>권한 열기</button></div>' : '') +
        ROWS.map(([k, t, d]) => {
          const off = k === 'hideShare' && !st.shareHideOK;
          return '<label class="switch"><input type="checkbox" role="switch" data-dk="' + k + '"' + (st[k] ? ' checked' : '') + (off ? ' disabled' : '') + '><span class="track" aria-hidden="true"></span>' + t + (d(pf) || off ? ' <span class="sub">(' + (off ? 'Windows 10 2004 이상에서만 돼요' : d(pf)) + ')</span>' : '') + '</label>';
        }).join('') +
        (st.hotkey && !st.hotkeyOK ? '<p class="sub warn">⚠️ 다른 앱이 같은 단축키를 쓰고 있어서 등록하지 못했어요.</p>' : '') +
        '<details class="deskdbg"><summary>🔧 창 위 캐릭터가 안 될 때: 상태 보기</summary><pre data-dbg>불러오는 중…</pre><button type="button" class="btn sm ghost" data-copydbg>복사</button></details>' +
        '<div class="deskmon"><span class="sub">🖥 모니터 ' + disp.count + '개' + (disp.count > 1 ? ' · 내 캐릭터가 화면 끝으로 가면 옆 모니터로 넘어가요' : '') + '</span>' + (disp.count > 1 ? '<button type="button" class="btn sm ghost" data-mon>다른 모니터로 보내기</button>' : '') + '</div>';
      box.querySelectorAll('[data-dk]').forEach((c) => c.addEventListener('change', async () => {
        const r = await eb.desk.set(c.dataset.dk, c.checked);
        if (c.dataset.dk === 'hotkey' && c.checked && r === false) api.toast('단축키를 등록하지 못했어요. 다른 앱이 쓰고 있나 봐요', 2400);
        if (c.dataset.dk === 'music' && !c.checked) api.setExtra({ np: '' });
        if (c.dataset.dk === 'ytShow' && !c.checked) api.setExtra({ yt: 0 });
        if (c.dataset.dk === 'ledge' && !c.checked) setLedge(null);
        if (c.dataset.dk === 'ytQuiet' && !c.checked) hooks.tempQuiet(false);
        setTimeout(renderSettings, 300);
      }));
      const pb = box.querySelector('[data-perm]'); if (pb) pb.addEventListener('click', () => { eb.desk.openPerm(); api.toast('시스템 설정에서 Edgebuds를 켜 주세요. 켜면 10초 안에 알아서 시작해요', 3200); });
      const dd = box.querySelector('.deskdbg');
      if (dd && eb.desk.dbg) {
        const fill = async () => { const pre = dd.querySelector('[data-dbg]'); if (!pre || !dd.open) return; let d; try { d = await eb.desk.dbg(); } catch (e) { pre.textContent = '상태를 못 가져왔어요 (설치 파일이 예전 버전일 수 있어요)'; return; }
          const L = d.last, ago = L ? Math.round((Date.now() - L.at) / 1000) + '초 전' : '없음';
          pre.textContent = ['감지 프로그램: ' + (d.running ? '실행 중' : '멈춤') + (d.exit != null ? ' (종료 코드 ' + d.exit + ')' : '') + (d.perm === 'need' ? ' · 맥 권한 필요' : ''),
            '받은 줄 수: ' + d.lines + ' · 마지막: ' + ago,
            '앞 창: ' + (L ? (L.app || '?') + ' "' + (L.title || '') + '" ' + [L.x, L.y, L.w, L.h].join(',') : '없음'),
            '화면 영역: ' + [d.area.x, d.area.y, d.area.width, d.area.height].join(','),
            '창 위 자리: ' + (d.ledge ? '있음 (' + Math.round(d.ledge.x0) + '~' + Math.round(d.ledge.x1) + ', 높이 ' + Math.round(d.ledge.top) + ')' : '없음' + (d.reason ? ' — ' + d.reason : '')),
            d.err ? '오류: ' + d.err.replace(/\s+/g, ' ').slice(0, 300) : ''].filter(Boolean).join('\n'); };
        dd.addEventListener('toggle', fill); clearInterval(G_dbgT); G_dbgT = setInterval(fill, 1500);
        dd.querySelector('[data-copydbg]').addEventListener('click', () => { eb.copyText(dd.querySelector('[data-dbg]').textContent); api.toast('복사했어요. 채팅에 붙여넣어 보내 주세요', 2000); });
      }
      const mb = box.querySelector('[data-mon]'); if (mb) mb.addEventListener('click', () => eb.desk.nextDisplay());
    }
    setTimeout(mountSettings, 500);
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#settingsBtn, [data-tab], .gear, #openSettings')) setTimeout(() => { mountSettings(); renderSettings(); }, 120); }, true);

    if (!ok) return { onPresence() {}, onEvent() {}, startShare() { api.toast('화면 공유는 새 설치 파일(1.21)에서 쓸 수 있어요', 2400); } };

    eb.desk.get().then((x) => { st = Object.assign({}, x, st.platform ? st : {}); }).catch(() => {});
    eb.on('desk-perm', () => { st.perm = 'need'; renderSettings(); });

    // ---------- 창 위 캐릭터 ----------
    let ledge = null, jumpT = 0;
    function baseBottom(r) { if (!r.el) return window.innerHeight; if (r._bb && Date.now() - r._bbT < 5000) return r._bb; const b = r.el.getBoundingClientRect().bottom + (r.walker ? r.walker.y : 0); r._bb = b; r._bbT = Date.now(); return b; }
    function setLedge(L) {
      ledge = L;
      api.pals().forEach((r) => {
        if (!r.walker) return;
        if (!L) { r.walker.ledge = null; return; }
        const y = baseBottom(r) - L.top;
        r.walker.ledge = (y > 60 && y < window.innerHeight - 40) ? { x0: L.x0, x1: L.x1, y } : null;
      });
    }
    eb.on('front', (f) => {
      front = f || {};
      setLedge(front.ledge || null);
      // 유튜브
      hooks.tempQuiet(!!(front.yt && st.ytQuiet));
      api.setExtra({ yt: front.yt && st.ytShow ? 1 : 0 });
    });
    // 가끔 창 위로 폴짝 (내 캐릭터는 자주, 친구는 가끔)
    setInterval(() => {
      if (!ledge || document.hidden) return;
      api.pals().forEach((r) => {
        const w = r.walker; if (!w || !w.ledge || w.onLedge || w.mode !== 'ground' || w.still || w.away || w.hold || w.hover) return;
        if (Math.random() > (r.me ? 0.08 : 0.03)) return;
        const L = w.ledge, cw = w.width();
        const tx = Math.max(L.x0 + 4, Math.min(L.x1 - cw - 4, w.x + (Math.random() - 0.5) * 200));
        if (Math.abs((tx + cw / 2) - (w.x + cw / 2)) > 700) return;
        w.jumpTo(tx, L.y, true);
      });
    }, 2000);
    window.addEventListener('resize', () => setLedge(front && front.ledge));

    // ---------- 모니터 넘나들기 ----------
    eb.on('displays', (d) => { disp = d || disp; });
    let lastMove = 0;
    setInterval(() => {
      const w = me.walker; if (!w || disp.count < 2 || Date.now() - lastMove < 20000) return;
      if (w.mode !== 'ground' || w.onLedge || w.act !== 'walk' || w.still) return;
      const maxX = window.innerWidth - w.width() - 8;
      const atR = w.x >= maxX - 2 && w.dir > 0 && disp.right, atL = w.x <= 10 && w.dir < 0 && disp.left;
      if ((atR || atL) && Math.random() < 0.35) { lastMove = Date.now(); w.el.classList.add('monout'); setTimeout(() => eb.desk.moveDisplay(atR ? 1 : -1), 260); }
    }, 1000);
    eb.on('moved', (dir) => {
      const w = me.walker; if (!w) return;
      w.el.classList.remove('monout');
      w.x = dir > 0 ? 8 : dir < 0 ? window.innerWidth - w.width() - 8 : w.x;
      w.dir = dir < 0 ? -1 : 1; w.onLedge = false;
      w.el.classList.add('monin'); setTimeout(() => w.el.classList.remove('monin'), 500);
      setLedge(null);
    });

    // ---------- 음악 ----------
    eb.on('desk-music', (t) => api.setExtra({ np: t ? String(t).slice(0, 60) : '' }));
    api.setExtra({ np: '', yt: 0 });

    // ---------- 화면 공유 (WebRTC, 연결 정보는 그룹 채널로) ----------
    let host = null;      // 내가 공유 중: { stream, pcs: {id: pc}, sid }
    const views = {};     // 내가 보는 중: { [hostId]: { pc, el } }
    const live = {};      // 공유 중인 친구: { [id]: sid }

    async function startShare() {
      if (host) { stopShare(); return; }
      if (!api.peers.size) { api.toast('같이 볼 친구가 접속해 있어야 해요', 2000); return; }
      // 맥은 권한을 한 번도 안 물어봤어도 'denied'로 나올 때가 있어서, 먼저 목록을 불러 권한 창을 띄워요
      const srcs = await eb.share.sources();
      const noPerm = () => { api.toast('맥 시스템 설정 > 개인정보 보호 및 보안 > 화면 및 시스템 오디오 기록에서 Edgebuds를 켜고, 앱을 껐다 켜 주세요', 5000); eb.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture'); };
      if (!Array.isArray(srcs) || !srcs.length) { if (eb.platform === 'darwin') noPerm(); else api.toast('화면 목록을 못 가져왔어요', 2400); return; }
      // 권한이 없으면 맥은 미리보기가 비어 있거나 바탕화면만 와요
      if (eb.platform === 'darwin') { let p = ''; try { p = await eb.share.perm(); } catch (e) { /* 무시 */ } if (p !== 'granted' && !srcs.some((x) => x.thumb && !x.screen)) { noPerm(); return; } }
      pickSource(srcs);
    }
    function pickSource(srcs) {
      document.querySelectorAll('.scrpick').forEach((x) => x.remove());
      const ov = document.createElement('div'); ov.className = 'scrpick';
      ov.innerHTML = '<div class="scrcard" role="dialog" aria-label="공유할 화면 고르기"><header><b>📺 무엇을 보여줄까요?</b><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header>' +
        '<p class="sub">친구 ' + SHARE_MAX + '명까지 볼 수 있어요 · 소리는 안 가요 · 캐릭터와 채팅창은 공유 화면에 안 보여요</p>' +
        '<div class="scrgrid">' + srcs.map((s) => '<button type="button" class="scrsrc" data-id="' + esc(s.id) + '">' + (s.thumb ? '<img src="' + s.thumb + '" alt="">' : '<span class="nothumb">' + (s.screen ? '🖥' : '🪟') + '</span>') + '<span>' + (s.screen ? '🖥 ' : '') + esc(s.name) + '</span></button>').join('') + '</div></div>';
      document.body.appendChild(ov); api.dragging(true);
      const close = () => { ov.remove(); api.dragging(false); };
      ov.querySelector('[data-x]').addEventListener('click', close);
      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
      ov.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', async () => { close(); await goShare(b.dataset.id, b.innerText.trim()); }));
    }
    async function goShare(id, name) {
      eb.share.pick(id);
      let stream;
      try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false }); } catch (e) { api.toast('화면을 가져오지 못했어요 (' + (e && e.name || '') + '). ' + (eb.platform === 'darwin' ? '화면 기록 권한을 켜고 앱을 껐다 켜 주세요' : '다시 시도해 주세요'), 4000); return; }
      eb.share.sharing(true);
      host = { stream, pcs: {}, sid: Math.random().toString(36).slice(2, 9), name: String(name || '').slice(0, 30) };
      stream.getVideoTracks()[0].addEventListener('ended', stopShare);
      api.emit({ t: 'scr', a: 'on', sid: host.sid, name: me.name });
      api.sysLog('📺 화면 공유를 시작했어요 · 친구 ' + SHARE_MAX + '명까지 볼 수 있어요', true);
      showHostBar();
      if (api.ach) { try { api.ach.bump('share'); } catch (e) { /* 무시 */ } }
    }
    function stopShare() {
      if (!host) return;
      Object.values(host.pcs).forEach((pc) => { try { pc.close(); } catch (e) { /* 무시 */ } });
      host.stream.getTracks().forEach((t) => t.stop());
      api.emit({ t: 'scr', a: 'off', sid: host.sid });
      host = null; eb.share.sharing(false);
      document.querySelectorAll('.scrhost').forEach((x) => x.remove());
      api.sysLog('📺 화면 공유를 멈췄어요', true);
    }
    function showHostBar() {
      document.querySelectorAll('.scrhost').forEach((x) => x.remove());
      const b = document.createElement('div'); b.className = 'scrhost';
      const n = host ? Object.keys(host.pcs).length : 0;
      b.innerHTML = '<span class="dot"></span><b>화면 공유 중</b><span class="sub">보는 친구 ' + n + '명</span><button type="button" class="btn sm" data-stop>그만하기</button>';
      document.body.appendChild(b);
      b.querySelector('[data-stop]').addEventListener('click', stopShare);
    }
    function newPc(onIce) {
      const pc = new RTCPeerConnection({ iceServers: ICE });
      pc.onicecandidate = (e) => { if (e.candidate) onIce(e.candidate.toJSON()); };
      return pc;
    }
    // 보는 쪽: 보기 요청
    function watch(hostId) {
      const sid = live[hostId]; if (!sid) { api.toast('공유가 이미 끝났어요', 1600); return; }
      if (views[hostId]) { views[hostId].el.classList.add('flash'); return; }
      const r = peers.get(hostId);
      const el = document.createElement('div'); el.className = 'scrview';
      el.innerHTML = '<header><b>📺 ' + esc(r ? r.name : '친구') + '님의 화면</b><span class="sub" data-s>연결하는 중…</span><button type="button" class="icon-btn" data-big aria-label="크게">⤢</button><button type="button" class="icon-btn" data-x aria-label="닫기">✕</button></header><video autoplay playsinline muted></video><i class="rz"></i>';
      document.body.appendChild(el);
      const V = { pc: null, el, sid };
      views[hostId] = V;
      const pc = newPc((c) => api.emit({ t: 'scr', a: 'ice', to: hostId, sid, c }));
      V.pc = pc;
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.ontrack = (e) => { el.querySelector('video').srcObject = e.streams[0] || new MediaStream([e.track]); el.querySelector('[data-s]').textContent = ''; };
      pc.onconnectionstatechange = () => {
        const s = pc.connectionState;
        if (s === 'failed') el.querySelector('[data-s]').textContent = '연결 실패 · 학교·회사 와이파이에선 막힐 수 있어요';
        if (s === 'disconnected' || s === 'closed') el.querySelector('[data-s]').textContent = '연결이 끊겼어요';
      };
      pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => api.emit({ t: 'scr', a: 'offer', to: hostId, sid, sdp: pc.localDescription.sdp }));
      // 창: 끌기 · 크기 · 닫기
      const close = () => { try { pc.close(); } catch (e) { /* 무시 */ } el.remove(); delete views[hostId]; api.emit({ t: 'scr', a: 'bye', to: hostId, sid }); };
      el.querySelector('[data-x]').addEventListener('click', close);
      el.querySelector('[data-big]').addEventListener('click', () => el.classList.toggle('big'));
      const hd = el.querySelector('header');
      hd.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const r0 = el.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top; hd.setPointerCapture(e.pointerId);
        const mv = (ev) => { el.style.left = Math.max(0, Math.min(window.innerWidth - 120, ev.clientX - dx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 60, ev.clientY - dy)) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; };
        const up = () => { hd.removeEventListener('pointermove', mv); hd.removeEventListener('pointerup', up); };
        hd.addEventListener('pointermove', mv); hd.addEventListener('pointerup', up);
      });
      const rz = el.querySelector('.rz');
      rz.addEventListener('pointerdown', (e) => {
        const r0 = el.getBoundingClientRect(); rz.setPointerCapture(e.pointerId);
        const mv = (ev) => { el.style.width = Math.max(260, Math.min(window.innerWidth - 20, r0.width + ev.clientX - e.clientX)) + 'px'; };
        const up = () => { rz.removeEventListener('pointermove', mv); rz.removeEventListener('pointerup', up); };
        rz.addEventListener('pointermove', mv); rz.addEventListener('pointerup', up);
      });
    }
    function sysShareLine(r, sid) {
      api.sysLog('📺 ' + r.name + '님이 화면을 공유하고 있어요', true);
      // 채팅 안 시스템 줄 옆에 "보기" 버튼 대신 토스트 + 플로팅 칩
      document.querySelectorAll('.scrchip[data-h="' + r.id + '"]').forEach((x) => x.remove());
      const c = document.createElement('button'); c.type = 'button'; c.className = 'scrchip'; c.dataset.h = r.id;
      c.innerHTML = '📺 <b>' + esc(r.name) + '</b>님 화면 보기';
      document.body.appendChild(c);
      c.addEventListener('click', () => { c.remove(); watch(r.id); });
      setTimeout(() => { if (c.isConnected && !views[r.id]) c.classList.add('small'); }, 12000);
    }
    async function onEvent(ev, from) {
      if (!from) return;
      if (ev.a === 'on') { const sid = String(ev.sid || ''); const fresh = live[from.id] !== sid; live[from.id] = sid; if (fresh && !views[from.id]) sysShareLine(from, sid); return; }
      if (ev.a === 'off') {
        delete live[from.id];
        document.querySelectorAll('.scrchip[data-h="' + from.id + '"]').forEach((x) => x.remove());
        const V = views[from.id]; if (V) { try { V.pc.close(); } catch (e) { /* 무시 */ } V.el.querySelector('[data-s]').textContent = '공유가 끝났어요'; setTimeout(() => { if (V.el.isConnected) V.el.remove(); delete views[from.id]; }, 2500); }
        return;
      }
      if (ev.to !== me.id) return;
      // 공유하는 쪽
      if (host && ev.sid === host.sid) {
        if (ev.a === 'offer' && typeof ev.sdp === 'string') {
          if (!host.pcs[from.id] && Object.keys(host.pcs).length >= SHARE_MAX) { api.emit({ t: 'scr', a: 'full', to: from.id, sid: host.sid }); return; }
          const old = host.pcs[from.id]; if (old) { try { old.close(); } catch (e) { /* 무시 */ } }
          const pc = newPc((c) => api.emit({ t: 'scr', a: 'ice', to: from.id, sid: host.sid, c }));
          host.pcs[from.id] = pc;
          host.stream.getTracks().forEach((t) => pc.addTrack(t, host.stream));
          pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) { delete (host ? host.pcs : {})[from.id]; if (host) showHostBar(); } };
          await pc.setRemoteDescription({ type: 'offer', sdp: ev.sdp.slice(0, 20000) });
          const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
          api.emit({ t: 'scr', a: 'answer', to: from.id, sid: host.sid, sdp: pc.localDescription.sdp });
          showHostBar();
          api.bubble(from, '화면 보는 중 👀', 2000);
        } else if (ev.a === 'ice' && host.pcs[from.id] && ev.c) { try { await host.pcs[from.id].addIceCandidate(ev.c); } catch (e) { /* 무시 */ } }
        else if (ev.a === 'bye' && host.pcs[from.id]) { try { host.pcs[from.id].close(); } catch (e) { /* 무시 */ } delete host.pcs[from.id]; showHostBar(); }
        return;
      }
      // 보는 쪽
      const V = views[from.id]; if (!V || V.sid !== ev.sid) return;
      if (ev.a === 'answer' && typeof ev.sdp === 'string') { try { await V.pc.setRemoteDescription({ type: 'answer', sdp: ev.sdp.slice(0, 20000) }); } catch (e) { /* 무시 */ } }
      else if (ev.a === 'ice' && ev.c) { try { await V.pc.addIceCandidate(ev.c); } catch (e) { /* 무시 */ } }
      else if (ev.a === 'full') { V.el.querySelector('[data-s]').textContent = '이미 ' + SHARE_MAX + '명이 보고 있어요'; }
    }
    function onPresence(rec, p) {
      // 새로 들어온 친구에게 내 공유를 알려줘요
      if (host && !rec._scrTold) { rec._scrTold = true; setTimeout(() => host && api.emit({ t: 'scr', a: 'on', sid: host.sid, name: me.name }), 1500); }
    }
    root.addEventListener('beforeunload', () => { if (host) stopShare(); });

    return { onPresence, onEvent, startShare, stopShare, setLedge, get front() { return front; } };
  }
  root.EB_DESK = { init };
})(typeof window !== 'undefined' ? window : globalThis);
