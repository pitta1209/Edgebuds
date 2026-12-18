// 미니게임: 별 잡기
// 게임을 연 사람(호스트)이 라운드마다 별 위치를 정해서 모두에게 보내요.
// 가장 먼저 별을 누른 사람이 1점. 누가 먼저인지는 호스트가 받은 순서로 정해요.
(function (root) {
  const STAR = ['....o....', '...oyo...', '...oyo...', 'oooyyyooo', 'oyyywyyyo', '.oyyyyyo.', '..oyyyo..', '.oyyoyyo.', '.oyo.oyo.', '.oo...oo.'];
  const STAR_PAL = { o: '#2b2622', y: '#ffd23f', w: '#fff6c8' };
  const ROUNDS = 5, ROUND_MS = 4200, GAP_MS = 1300;
  const rid = () => Math.random().toString(36).slice(2, 10);

  class StarGame {
    // opts: { host:Element, me:()=>{id,name}, players:()=>[{id,name,animal}], send:(ev)=>void,
    //         avatar:(animal)=>svg, onPoint:(id)=>void, onEnd:(winnerIds)=>void, onUI:(bool)=>void }
    constructor(opts) {
      this.o = opts;
      this.g = null;
      const h = opts.host;
      h.innerHTML =
        '<div class="g-board" hidden role="status" aria-live="polite"><div class="g-top"><b>별 잡기</b><span class="g-round"></span><button type="button" class="g-x" aria-label="게임 닫기">✕</button></div><ol class="g-list"></ol></div>' +
        '<button type="button" class="g-star" hidden aria-label="별 잡기!">' + root.EB_SPRITES.sprite(STAR, STAR_PAL, 6) + '</button>' +
        '<div class="g-toast" hidden></div>';
      this.board = h.querySelector('.g-board');
      this.star = h.querySelector('.g-star');
      this.toastEl = h.querySelector('.g-toast');
      this.star.addEventListener('click', () => this.tapStar());
      h.querySelector('.g-x').addEventListener('click', () => this.close());
    }

    get active() { return !!this.g; }
    isHost() { return this.g && this.g.host === this.o.me().id; }

    // ---------- 호스트 ----------
    start(ids) {
      if (this.g) return;
      const me = this.o.me();
      const ev = { t: 'game', a: 'start', gid: rid(), host: me.id, hostName: me.name, rounds: ROUNDS, ids: Array.isArray(ids) ? ids : undefined };
      this.o.send(ev);
      this.onEvent(Object.assign({ from: me.id }, ev));
      setTimeout(() => this.hostRound(1), 1600);
    }
    hostRound(r) {
      if (!this.isHost()) return;
      const g = this.g;
      const ev = { t: 'game', a: 'round', gid: g.gid, r, fx: 0.15 + Math.random() * 0.7, fy: 0.25 + Math.random() * 0.35 };
      g.open = r;
      this.o.send(ev);
      this.onEvent(Object.assign({ from: g.host }, ev));
      clearTimeout(g.rt);
      g.rt = setTimeout(() => this.hostPoint(r, null, ''), ROUND_MS);
    }
    // 1.23.3: 먼저 도착한 사람이 아니라 '반응 속도'가 빠른 사람이 이겨요 (호스트는 네트워크 지연이 없어서 유리했어요)
    // 각자 자기 화면에 별이 뜬 순간부터 누른 순간까지를 재서 보내고, 호스트는 첫 신호 뒤 0.5초 동안 모아서 가장 빠른 사람을 골라요
    hostClaim(r, by, name, rt) {
      const g = this.g;
      if (!this.isHost() || !g || g.open !== r) return;
      rt = +rt; if (!(rt >= 60 && rt < ROUND_MS + 500)) return;   // 사람이 낼 수 없는 값은 무시
      g.claims = g.claims && g.claims.r === r ? g.claims : { r, list: [] };
      if (g.claims.list.some((c) => c.by === by)) return;
      g.claims.list.push({ by, name, rt });
      if (!g.claimT) g.claimT = setTimeout(() => { g.claimT = 0; if (!this.g || g.open !== r) return; const best = g.claims.list.slice().sort((a, b) => a.rt - b.rt)[0]; this.hostPoint(r, best.by, best.name, best.rt); }, 500);
    }
    hostPoint(r, by, name, rt) {
      const g = this.g;
      if (!g || g.open !== r) return;
      g.open = 0;
      clearTimeout(g.rt); clearTimeout(g.claimT); g.claimT = 0;
      const ev = { t: 'game', a: 'point', gid: g.gid, r, by, name, ms: rt ? Math.round(rt) : undefined };
      this.o.send(ev);
      this.onEvent(Object.assign({ from: g.host }, ev));
      if (r >= g.rounds) {
        setTimeout(() => {
          if (!this.g) return;
          const end = { t: 'game', a: 'end', gid: g.gid, scores: g.scores };
          this.o.send(end);
          this.onEvent(Object.assign({ from: g.host }, end));
        }, GAP_MS);
      } else setTimeout(() => this.hostRound(r + 1), GAP_MS);
    }

    // ---------- 모두 ----------
    tapStar() {
      const g = this.g;
      if (!g || !g.cur || g.tapped === g.cur) return;
      g.tapped = g.cur;
      const me = this.o.me(), rt = Math.round(performance.now() - (g.shownAt || performance.now()));
      this.star.classList.add('tapped');
      if (this.isHost()) this.hostClaim(g.cur, me.id, me.name, rt);
      else this.o.send({ t: 'game', a: 'claim', gid: g.gid, r: g.cur, name: me.name, rt });
    }

    onEvent(ev) {
      if (ev.t !== 'game') return;
      const g = this.g;
      switch (ev.a) {
        case 'start':
          if (g && g.gid !== ev.gid) return;   // 이미 다른 판 진행 중
          if (Array.isArray(ev.ids) && !ev.ids.includes(this.o.me().id)) return;   // 참여 안 한 사람
          this.g = { gid: ev.gid, host: ev.host, rounds: ev.rounds || ROUNDS, scores: {}, names: {}, cur: 0, open: 0 };
          this.toast(ev.from === this.o.me().id ? '별 잡기 시작! 별이 뜨면 먼저 누르세요' : (ev.hostName || '친구') + '님이 별 잡기를 열었어요');
          this.renderBoard();
          this.board.hidden = false;
          this.o.onUI && this.o.onUI(true);
          break;
        case 'round':
          if (!g || g.gid !== ev.gid) return;
          g.cur = ev.r;
          this.showStar(ev.fx, ev.fy);
          this.renderBoard();
          break;
        case 'claim':
          if (g && g.gid === ev.gid) this.hostClaim(ev.r, ev.from, ev.name, ev.rt);
          break;
        case 'point':
          if (!g || g.gid !== ev.gid) return;
          this.hideStar();
          g.cur = 0;
          if (ev.by) {
            g.scores[ev.by] = (g.scores[ev.by] || 0) + 1;
            if (ev.name) g.names[ev.by] = ev.name;
            const isMe = ev.by === this.o.me().id;
            this.toast((isMe ? '잡았다! +1' : (this.nameOf(ev.by) + ' +1')) + (ev.ms ? ' · ' + (ev.ms / 1000).toFixed(2) + '초' : ''));
            this.o.onPoint && this.o.onPoint(ev.by);
          } else this.toast('아무도 못 잡았어요');
          this.renderBoard();
          break;
        case 'end': {
          if (!g || g.gid !== ev.gid) return;
          const sc = ev.scores || g.scores;
          g.scores = sc;
          const best = Math.max(0, ...Object.values(sc));
          const winners = best > 0 ? Object.keys(sc).filter((k) => sc[k] === best) : [];
          this.toast(winners.length ? '우승: ' + winners.map((w) => this.nameOf(w)).join(', ') + ' (' + best + '점)' : '무승부!', 4000);
          this.renderBoard(true);
          this.o.onEnd && this.o.onEnd(winners);
          setTimeout(() => { if (this.g && this.g.gid === ev.gid) this.close(); }, 5000);
          break;
        }
      }
    }

    nameOf(id) {
      if (id === this.o.me().id) return '나';
      const p = this.o.players().find((x) => x.id === id);
      return p ? p.name : (this.g && this.g.names[id]) || '친구';
    }

    showStar(fx, fy) {
      const s = this.star;
      s.hidden = false;
      s.classList.remove('tapped');
      if (this.g) this.g.shownAt = performance.now();
      const W = this.o.host.clientWidth || window.innerWidth, H = this.o.host.clientHeight || window.innerHeight;
      const x = fx * W, y0 = fy * H, fall = Math.min(H - y0 - 90, 180);
      s.style.left = (x - 30) + 'px';
      s.style.top = (y0 - 30) + 'px';
      s.animate([{ transform: 'translateY(-40px) scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'translateY(0) scale(1.1) rotate(0)', opacity: 1, offset: 0.1 },
        { transform: 'translateY(' + (fall * 0.5) + 'px) rotate(12deg)' , offset: 0.55 }, { transform: 'translateY(' + fall + 'px) rotate(-8deg)' }],
      { duration: ROUND_MS, easing: 'ease-in-out', fill: 'forwards' });
    }
    hideStar() { this.star.hidden = true; this.star.getAnimations().forEach((a) => a.cancel()); }

    renderBoard(final) {
      const g = this.g; if (!g) return;
      this.board.querySelector('.g-round').textContent = final ? '결과' : (g.cur ? g.cur : Math.max(1, Object.values(g.scores).reduce((a, b) => a + b, 0))) + ' / ' + g.rounds + ' 라운드';
      const me = this.o.me();
      const ppl = [{ id: me.id, name: '나', animal: me.animal }].concat(this.o.players());
      Object.keys(g.scores).forEach((id) => { if (!ppl.find((p) => p.id === id)) ppl.push({ id, name: g.names[id] || '친구', animal: 'tofu' }); });
      ppl.sort((a, b) => (g.scores[b.id] || 0) - (g.scores[a.id] || 0));
      const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      this.board.querySelector('.g-list').innerHTML = ppl.slice(0, 12).map((p, i) =>
        '<li class="' + (p.id === me.id ? 'mine' : '') + '"><span class="av">' + this.o.avatar(p.animal) + '</span><span class="nm2">' + esc(p.name) + '</span><b>' + (g.scores[p.id] || 0) + '</b>' + (final && i === 0 && g.scores[p.id] ? '<i class="crown">1등</i>' : '') + '</li>').join('');
    }

    toast(text, ms) {
      const t = this.toastEl;
      t.textContent = text; t.hidden = false;
      clearTimeout(this.tt);
      this.tt = setTimeout(() => { t.hidden = true; }, ms || 1600);
    }

    close() {
      if (this.g) clearTimeout(this.g.rt);
      this.g = null;
      this.hideStar();
      this.board.hidden = true;
      this.o.onUI && this.o.onUI(false);
    }
  }

  root.EB_GAME = { StarGame };
})(typeof window !== 'undefined' ? window : globalThis);
