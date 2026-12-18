// 시장: 물고기 팔기(날마다 시세가 바뀌어요), 친구 장터(사는 건 친구한테서만), 랜덤 상자, 프로필
(function (root) {
  const S = () => root.EB_SPRITES;
  // 등급별 물고기 값 범위 (하트)
  const RANGE = { 1: [6, 14], 2: [16, 40], 3: [60, 140], 4: [150, 350], 5: [400, 1000], 6: [1200, 3000] };
  const DAY0 = Date.UTC(2026, 11, 1);
  const dayIndex = (t) => Math.floor(((t || Date.now()) - DAY0 + new Date().getTimezoneOffset() * -60000) / 86400000);
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  // 날마다 앞날 값의 ±10% 안에서 움직이고, 등급 범위를 벗어나지 않아요. 날짜만으로 계산해서 모두 같은 시세를 봐요.
  const memo = {};
  function priceOn(i, d) {
    const f = S().FISH[i]; if (!f) return 0;
    const [lo, hi] = RANGE[f[3]] || RANGE[1];
    const key = i + ':' + d; if (memo[key]) return memo[key];
    let p = (lo + hi) / 2;
    const from = Math.max(0, d - 60);
    if (from > 0) p = lo + (hi - lo) * hash(i, from);
    for (let k = from + 1; k <= d; k++) { p = p * (1 + (hash(i * 7 + 3, k) - 0.5) * 0.2); p = Math.min(hi, Math.max(lo, p)); }
    memo[key] = p;
    return p;
  }
  // 오늘의 물고기·작물: 날짜만으로 골라서 모두 같은 걸 봐요. 그날은 값이 2배
  const CROP_KEYS = ['radish', 'lettuce', 'carrot', 'turnip', 'rice', 'blueberry', 'potato', 'eggplant', 'tomato', 'pepper', 'pumpkin', 'corn', 'cherry', 'strawberry', 'pineapple', 'grape', 'goldapple', 'peach', 'dragonfruit', 'starmelon', 'moonmush', 'worldfruit'];
  function today() {
    const d = Math.max(0, dayIndex()), F = S().FISH, cand = [];
    F.forEach((f, i) => { if (f[3] <= 4) cand.push(i); });
    return { fish: cand[Math.floor(hash(d, 9173) * cand.length)], crop: CROP_KEYS[Math.floor(hash(d, 4421) * CROP_KEYS.length)] };
  }
  root.EB_TODAY = today;
  root.EB_FISHPRICE = (i) => Math.max(1, Math.round(priceOn(i, Math.max(0, dayIndex()))));
  const price = (i) => Math.max(1, Math.round(priceOn(i, Math.max(0, dayIndex())) * (+i === today().fish ? 2 : 1)));
  const change = (i) => { const d = Math.max(1, dayIndex()); const a = priceOn(i, d - 1), b = priceOn(i, d); return Math.round((b / a - 1) * 1000) / 10; };

  // 랜덤 상자
  const BOXES = {
    basic: { label: '일반 상자', price: 200, odds: [55, 30, 12, 3, 0, 0], color: '#cfc6ba' },
    rare: { label: '고급 상자', price: 800, odds: [0, 40, 35, 18, 6, 1], color: '#3b82f6' },
    myth: { label: '신화 상자', price: 3000, odds: [0, 0, 30, 38, 24, 8], color: '#ff4fa3' }
  };
  const REFUND = [10, 50, 150, 500, 1500, 4000];
  root.EB_BOXES = BOXES;

  function init(api) {
    const { me, peers, $, load, store, esc, sysLog } = api;
    let bag = load('eb_fishbag', {}); if (!bag || typeof bag !== 'object') bag = {};
    let listings = load('eb_listings', []); if (!Array.isArray(listings)) listings = [];
    const pending = {};
    const saveBag = () => { store('eb_fishbag', bag); };
    function addFish(i, n) { bag[i] = (bag[i] || 0) + (n || 1); saveBag(); }
    // 크기별 값: 물고기마다 [cm, 배수] 를 큰 순서로 기억해요 (작은 0.8배 ~ 아주 큰 2.2배, 예전 물고기는 1배)
    const fsz = load('eb_fishsz', {}) || {};
    const saveSz = () => store('eb_fishsz', fsz);
    const SZM = (q) => Math.round((0.8 + 1.4 * Math.pow(Math.max(0, Math.min(1, q)), 1.4)) * 100) / 100;
    api.fishSize = (i, cm, q) => { const L = fsz[i] || (fsz[i] = []); L.push([cm, SZM(q)]); L.sort((a, b) => b[1] - a[1]); saveSz(); };
    const szList = (i) => { const L = (fsz[i] || []).slice(0, bag[i] || 0); while (L.length < (bag[i] || 0)) L.push([0, 1]); return L; };
    const dropSz = (i, n, best) => { const L = fsz[i]; if (!L) return []; const out = best ? L.splice(0, n) : L.splice(Math.max(0, L.length - n), n); if (!L.length) delete fsz[i]; saveSz(); return out; };
    const bagValue = (i, n) => { const L = szList(i).slice(0, n == null ? undefined : n); return L.reduce((a, e) => a + Math.max(1, Math.round(price(i) * e[1])), 0); };
    // 어항에 넣을 때: 장터에 올린 건 빼고 1마리 꺼내요
    function takeFish(i) { const have = bag[i] || 0, listed = listings.filter((l) => l.i === i).reduce((a, l) => a + l.n, 0); if (have - listed <= 0) return false; dropSz(i, 1, false); bag[i] = have - 1; if (!bag[i]) delete bag[i]; saveBag(); return true; }
    const fishName = (i) => S().FISH[i][0].replace(/ \(.*\)/, '');
    // 장터 물건: 물고기(번호) 또는 작물("c:키", 황금은 "c:g:키")
    const isCrop = (i) => typeof i === 'string' && i.startsWith('c:');
    // 공방 작품: "d:만든사람.작품번호". 그림은 장터에 올린 사람이 같이 보내줘요
    const isDes = (i) => typeof i === 'string' && i.startsWith('d:');
    const desCache = {};
    const dGet = (i) => (api.design && api.design.get(i)) || desCache[i] || null;
    const normI = (i) => (typeof i === 'string' && (i.startsWith('c:') || i.startsWith('d:') || i.startsWith('v:')) ? i.slice(0, 40) : +i);
    const isVar = (i) => typeof i === 'string' && i.startsWith('v:');   // 1.26.3 황금·무지개 물고기
    const VI = () => (api.aqua && api.aqua.varItem) || null;
    const itemOk = (i) => (isVar(i) ? !!(VI() && VI().ok(i)) : isDes(i) ? !!dGet(i) : isCrop(i) ? !!(api.farm && api.farm.cropOk(i.slice(2))) : !!S().FISH[+i]);
    const iName = (i) => (isVar(i) ? VI().name(i) : isDes(i) ? dGet(i)[0] : isCrop(i) ? api.farm.cropName(i.slice(2)) : fishName(+i));
    const iSvg = (i, px) => (isVar(i) ? VI().svg(i, px) : isDes(i) ? S().sprite(dGet(i)[1], S().FURNI_PAL, px || 2) : isCrop(i) ? api.farm.cropSvg(i.slice(2), px || 2) : S().fishSprite(+i, px || 2));
    const iHave = (i) => (isVar(i) ? VI().have(i) : isDes(i) ? (api.design && api.design.mine(i) ? 999 : 0) : isCrop(i) ? api.farm.have(i.slice(2)) : bag[i] || 0);
    const iTake = (i, n) => { if (isVar(i)) { VI().take(i, n); return; } if (isDes(i)) return; if (isCrop(i)) api.farm.take(i.slice(2), n); else { dropSz(+i, n, false); bag[i] -= n; if (!bag[i]) delete bag[i]; saveBag(); } };
    let lastSeller = '친구';
    const iGive = (i, n) => (isVar(i) ? VI().give(i, n) : isDes(i) ? api.design && api.design.give(i, dGet(i), n, lastSeller) : isCrop(i) ? api.farm.give(i.slice(2), n) : (addFish(i, n), api.fishDexAdd && api.fishDexAdd(+i, lastSeller + '님에게 삼')));
    const iPrice = (i) => (isVar(i) ? VI().price(i) : isDes(i) ? 50 : isCrop(i) ? api.farm.price(i.slice(2)) : price(+i));
    const unit = (i) => (isCrop(i) || isDes(i) ? '개' : '마리');
    const TIERC = () => S().TIERS;

    // =============== 물고기 팔기 ===============
    function sell(i, n) {
      const have = bag[i] || 0, listed = listings.filter((l) => l.i === i && !l.esc).reduce((a, l) => a + l.n, 0);
      n = Math.min(n, have - listed); if (n <= 0) { api.toast('팔 수 있는 물고기가 없어요 (장터에 올린 건 빼고)', 2000); return; }
      const got = bagValue(i, n); dropSz(i, n, true);
      bag[i] = have - n; if (!bag[i]) delete bag[i]; saveBag();
      api.addHearts(got, fishName(i) + ' ' + n + '마리 판매');
      api.sfx('pop'); render();
    }

    // =============== 친구 장터 ===============
    // 1.24 이전에 올린 물건은 맡겨 두는 방식으로 바꿔요 (가진 만큼만)
    setTimeout(() => { let ch = false; listings.forEach((l) => { if (l.esc || !itemOk(l.i)) return; const n = Math.min(l.n, isDes(l.i) ? l.n : iHave(l.i)); if (n > 0) iTake(l.i, n); l.n = n; l.esc = 1; ch = true; }); if (ch) { listings = listings.filter((l) => l.n > 0); store('eb_listings', listings); publish(); } }, 1500);
    // 꺼진 친구에게 산 기록 (쪽지로 보내요) · 이미 처리한 판매 번호
    let sentSales = load('eb_mksales', {}) || {}; let doneSales = load('eb_mkdone', []) || [];
    let wants = load('eb_want', []) || []; if (!Array.isArray(wants)) wants = [];
    function publish() {
      const ds = {}; listings.forEach((l) => { if (isDes(l.i) && dGet(l.i)) ds[l.i] = dGet(l.i); });
      api.setExtra({ mk: listings.slice(0, 6).map((l) => [l.i, l.n, l.p]), ds, want: wants.slice(0, 5) });
    }
    function addListing(i, n, p) {
      const have = iHave(i), listed = 0;   // 1.24: 올리는 순간 매대에 맡겨요(가방·창고에서 빠짐) → 꺼져 있어도 팔 수 있어요
      if (n < 1 || n > have - listed) { api.toast('가진 만큼만 올릴 수 있어요', 1600); return; }
      if (!(p >= 1 && p <= 99999)) { api.toast('가격은 1~99999하트', 1600); return; }
      if (listings.length >= 6) { api.toast('장터에는 6개까지 올릴 수 있어요', 1600); return; }
      iTake(i, n); listings.push({ i, n, p: Math.round(p), esc: 1 }); store('eb_listings', listings); publish(); render();
      api.toast(iName(i) + ' ' + n + unit(i) + '를 ' + unit(i) + '당 ' + Math.round(p) + '하트에 올렸어요', 2000);
    }
    function removeListing(k) { const l = listings[k]; if (l && l.esc && itemOk(l.i)) iGive(l.i, l.n); listings.splice(k, 1); store('eb_listings', listings); publish(); render(); }
    function buy(sellerId, i, n, p) {
      const total = n * p;
      if (!api.spendHearts(total)) { api.toast('하트가 ' + total + '개 필요해요', 1600); return; }
      if (!peers.has(sellerId)) {   // 1.24: 꺼져 있는 친구 → 바로 받고, 판 친구는 다음에 켤 때 하트를 받아요
        const rec = api.cardRec ? api.cardRec(sellerId) : null; lastSeller = rec ? rec.name : '친구';
        const sid = Math.random().toString(36).slice(2, 10), L = (sentSales[sellerId] = (sentSales[sellerId] || []).filter((x) => Date.now() - x.ts < 30 * 864e5).slice(-19));
        L.push({ id: sid, i, n, p, ts: Date.now() }); store('eb_mksales', sentSales);
        if (rec && rec.extra && Array.isArray(rec.extra.mk)) { const m = rec.extra.mk.find((x) => normI(x[0]) === i && +x[2] === p); if (m) m[1] = Math.max(0, m[1] - n); }
        api.sendMail(sellerId, { t: 'mksale', sales: L });
        iGive(i, n); api.toast(iName(i) + ' ' + n + unit(i) + '를 샀어요! (' + lastSeller + '님은 다음에 켤 때 하트를 받아요)', 2600);
        sysLog(lastSeller + '님 매대에서 ' + iName(i) + ' ' + n + unit(i) + '를 ' + total + '하트에 샀어요', true); render(); return;
      }
      const rid = Math.random().toString(36).slice(2, 10);
      pending[rid] = { sellerId, i, n, p, total };
      api.emit({ t: 'buy', to: sellerId, rid, i, n, p });
      api.toast('거래 요청을 보냈어요…', 1400);
      setTimeout(() => { if (pending[rid]) { delete pending[rid]; api.addHearts(total, '거래 실패 환불'); api.toast('친구가 응답하지 않아 하트를 돌려받았어요', 2200); } }, 12000);
    }
    function onMail(m) {
      if (m.t === 'mksale' && Array.isArray(m.sales)) {   // 꺼져 있는 동안 팔린 것
        const rec = api.cardRec ? api.cardRec(m.from) : null, who = (peers.get(m.from) || rec || {}).name || '친구'; let got = 0; const refund = [];
        m.sales.slice(-20).forEach((x) => { if (!x || !x.id || doneSales.includes(x.id)) return; doneSales.push(x.id); const i = normI(x.i), n = Math.max(1, Math.min(99, +x.n || 0)), p = Math.max(1, Math.min(99999, +x.p || 0));
          const k = listings.findIndex((l) => l.i === i && l.p === p && l.n >= n);
          if (k >= 0) { listings[k].n -= n; if (!listings[k].n) listings.splice(k, 1); got += n * p; sysLog('📬 꺼져 있는 동안 ' + who + '님이 내 ' + iName(i) + ' ' + n + unit(i) + '를 샀어요 (+' + n * p + '하트)', true); }
          else refund.push({ id: x.id, h: n * p, nm: iName(i) }); });
        doneSales = doneSales.slice(-200); store('eb_mkdone', doneSales); store('eb_listings', listings);
        if (got) api.addHearts(got, '장터 판매'); if (refund.length) api.sendMail(m.from, { t: 'mkrefund', items: refund }); publish(); render(); return true;
      }
      if (m.t === 'mkrefund' && Array.isArray(m.items)) { let h = 0; m.items.slice(0, 20).forEach((x) => { if (x && x.id && !doneSales.includes('r' + x.id)) { doneSales.push('r' + x.id); h += Math.max(0, Math.min(99999 * 99, +x.h || 0)); } }); store('eb_mkdone', doneSales); if (h) { api.addHearts(h, '장터 품절 환불'); sysLog('장터에서 이미 팔린 물건이라 ' + h + '하트를 돌려받았어요', true); } return true; }
      return false;
    }
    function onEvent(ev) {
      const from = peers.get(ev.from);
      if (ev.t === 'fishbrag') {
        const i = +ev.i; if (!from || !S().FISH[i]) return true;
        api.showIcon(from, shapeOf(i), palOf(i), 3200);
        api.bubble(from, fishName(i) + ' 잡았다! 봐봐!', 2600);
        sysLog(from.name + '님이 ' + fishName(i) + '을(를) 자랑해요!', true);
        bragCard(from, i);
        return true;
      }
      if (ev.t === 'fishwow' && ev.to === me.id) {
        const i = +ev.i; if (!from || !S().FISH[i]) return true;
        const d = new Date().toDateString(); if (wowToday.d !== d) wowToday = { d, n: 0 };
        sysLog(from.name + '님이 내 ' + fishName(i) + '을(를) 보고 감탄했어요 ♥', true);
        api.heartsBurst(me, 8);
        if (wowToday.n < 10) { wowToday.n++; store('eb_wow', wowToday); api.addHearts(1, '자랑 반응'); }
        return true;
      }
      if (ev.t === 'buy' && ev.to === me.id) {
        const i = normI(ev.i), n = +ev.n, p = +ev.p;
        const k = itemOk(i) ? listings.findIndex((l) => l.i === i && l.p === p && l.n >= n) : -1;
        const ok = k >= 0 && n > 0 && (listings[k].esc || iHave(i) >= n);
        if (ok) {
          if (!listings[k].esc) iTake(i, n); listings[k].n -= n; if (!listings[k].n) listings.splice(k, 1); store('eb_listings', listings);
          api.addHearts(n * p, (from ? from.name : '친구') + '님에게 ' + iName(i) + ' 판매');
          sysLog((from ? from.name : '친구') + '님이 내 ' + iName(i) + ' ' + n + unit(i) + '를 샀어요 (+' + n * p + '하트)', true);
          publish(); render();
        }
        api.emit({ t: 'sold', to: ev.from, rid: ev.rid, ok: ok ? 1 : 0 });
        return true;
      }
      if (ev.t === 'sold' && ev.to === me.id) {
        const tx = pending[ev.rid]; if (!tx || tx.sellerId !== ev.from) return true;
        delete pending[ev.rid];
        if (ev.ok) { lastSeller = from ? from.name : '친구'; iGive(tx.i, tx.n); api.toast(iName(tx.i) + ' ' + tx.n + unit(tx.i) + '를 샀어요!', 2000); sysLog((from ? from.name : '친구') + '님에게서 ' + iName(tx.i) + ' ' + tx.n + unit(tx.i) + '를 샀어요', true); api.sfx('pop'); }
        else { api.addHearts(tx.total, '거래 실패 환불'); api.toast('이미 팔렸거나 내려간 물건이에요. 하트를 돌려받았어요', 2400); }
        render();
        return true;
      }
      return false;
    }

    // =============== 랜덤 상자 ===============
    function pool(tier) {
      const out = [];
      Object.entries(S().ACC).forEach(([k, a]) => { if (a.tier === tier) for (let n = a.box ? 3 : 1; n--;) out.push(['acc', k, a.label.replace(/ \(.*\)/, '')]); });
      Object.entries(S().AURAS).forEach(([k, a]) => { if (a.tier === tier) for (let n = a.box ? 3 : 1; n--;) out.push(['aura', k, a.label + ' 오라']); });
      Object.entries(S().FURNI).forEach(([k, f]) => { if (f.box && f.tier === tier) for (let n = 3; n--;) out.push(['furni', k, f.label.replace(/ \(.*\)/, '')]); });
      if (tier >= 3) Object.entries(S().SKINS).forEach(([k, s]) => { if (s.box && (!s.mythOnly || tier === 5)) for (let n = 1; n--;) out.push(['skin', k, s.label + ' 스킨']); });
      return out;
    }
    const owns = ([kind, k]) => kind === 'acc' ? (load('eb_owned', []) || []).includes(k) : kind === 'aura' ? (load('eb_auras', []) || []).includes(k) : kind === 'skin' ? api.hasSkin(k) : kind === 'furni' ? Object.keys(load('eb_furni', {}) || {}).some((id) => id.split('~')[0] === k) : false;
    // 상자 도감: 상자에서 나올 수 있는 물건 전부 (등급별, 중복 없이)
    function boxDex() {
      const seen = new Set(), out = [];
      for (let t = 5; t >= 0; t--) pool(t).forEach((it) => { const id = it[0] + ':' + it[1]; if (seen.has(id)) return; seen.add(id); out.push({ it, t }); });
      return out;
    }
    function openBox(kind) {
      const B = BOXES[kind];
      if (!api.spendHearts(B.price)) { api.toast('하트가 ' + B.price + '개 필요해요', 1600); return; }
      const roll = Math.random() * 100; let t = 0, acc = 0;
      for (let k = 0; k < 6; k++) { acc += B.odds[k]; if (roll < acc) { t = k; break; } }
      let P = pool(t); while (!P.length && t > 0) { t--; P = pool(t); }
      const item = P[Math.floor(Math.random() * P.length)];
      const dup = owns(item);
      { const L = load('eb_boxlog', []) || []; L.unshift({ k: item[0], i: item[1], n: item[2], t, d: dup ? 1 : 0, b: B.label, at: Date.now() }); store('eb_boxlog', L.slice(0, 8)); }
      if (!dup) {
        if (item[0] === 'acc') api.grantAcc(item[1]);
        if (item[0] === 'aura') api.grantAura(item[1]);
        if (item[0] === 'furni') api.grantFurni(item[1]);
        if (item[0] === 'skin') api.grantSkin(item[1]);
      } else api.addHearts(REFUND[t], '겹친 아이템 환급');
      showReveal(B, item, t, dup);
      if (t >= 4) sysLog(B.label + '에서 ' + TIERC()[t][0] + ' "' + item[2] + '"이(가) 나왔어요!', true);
      api.emit({ t: 'boxwin', tier: t, name: item[2] });
    }
    function preview(item) {
      const [kind, k] = item;
      if (kind === 'acc' && S().ACC[k]) return S().sprite(S().ACC[k].rows || S().ACC[k].prev, S().ACC_PAL, 6);
      if (kind === 'furni' && S().FURNI[k]) return S().sprite(S().FURNI[k].rows, S().FURNI_PAL, 4);
      if (kind === 'aura') return '<span class="aura demo big a-' + k + '"></span>';
      if (kind === 'skin') return '<span class="skinpv">' + api.avatar('sunmu') + '</span>';
      return '';
    }
    // 상자 열기 연출: 떨어짐 → 점점 세게 흔들림(색이 등급을 예고) → 펑! 빛줄기와 조각 → 카드
    function showReveal(B, item, t, dup) {
      const T = TIERC(), tc = T[t][1], big = t >= 4;
      const ov = document.createElement('div'); ov.className = 'reveal2 t' + t; ov.style.setProperty('--bc', B.color); ov.style.setProperty('--tc', tc);
      let parts = ''; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3, d = 120 + Math.random() * 160; parts += '<i class="pt" style="--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d) + 'px;--r:' + Math.round(Math.random() * 720) + 'deg;--d:' + (Math.random() * 0.15).toFixed(2) + 's"></i>'; }
      ov.innerHTML = '<div class="rv-flash"></div><div class="rv-stage"><div class="rv-rays"></div><div class="rv-glow"></div><div class="rv-box"><span class="lid"></span><span class="base"></span></div><div class="rv-parts">' + parts + '</div>' +
        '<div class="rv-card"><span class="tg">' + T[t][0] + '</span><div class="pv">' + preview(item) + '</div><b>' + esc(item[2]) + '</b><span class="sub">' + (dup ? '이미 가진 거라 하트 ' + REFUND[t] + '개로 바꿨어요' : item[0] === 'furni' ? '꾸미기 → 방 꾸미기에서 놓을 수 있어요' : item[0] === 'skin' ? '꾸미기 → 캐릭터에서 순무 스킨을 바꿀 수 있어요' : '꾸미기 → 캐릭터에서 쓸 수 있어요') + '</span><button type="button" class="btn primary">확인</button></div></div><p class="rv-skip">누르면 건너뛰어요</p>';
      document.body.appendChild(ov); api.dragging(true);
      const box = ov.querySelector('.rv-box'), timers = [];
      const at = (ms, fn) => timers.push(setTimeout(fn, ms));
      const burst = () => {
        timers.forEach(clearTimeout); if (ov.classList.contains('done')) return;
        ov.classList.add('burst'); api.sfx(t >= 4 ? 'win' : 'unlock'); if (t >= 3) api.heartsBurst(me, 10 + t * 4);
        setTimeout(() => ov.classList.add('done'), 550);
      };
      at(80, () => box.classList.add('in'));
      at(700, () => { box.classList.add('s1'); api.sfx('pop'); });
      at(1400, () => { box.classList.add('s2'); ov.classList.add('hint'); });
      at(2100, () => { box.classList.add('s3'); if (big) ov.classList.add('hint2'); });
      at(big ? 3200 : 2500, burst);
      ov.addEventListener('click', (e) => { if (e.target.closest('.rv-card button')) return; if (!ov.classList.contains('done')) burst(); });
      ov.querySelector('.rv-card button').addEventListener('click', () => { ov.remove(); api.dragging(false); render(); });
    }

    // =============== 프로필 ===============
    function myStats() {
      const owned = load('eb_owned', []) || [], au = load('eb_auras', []) || [], dex = load('eb_dex', []) || [];
      let best = -1; owned.forEach((k) => { const a = S().ACC[k]; if (a && a.tier != null) best = Math.max(best, a.tier); }); au.forEach((k) => { const a = S().AURAS[k]; if (a) best = Math.max(best, a.tier); });
      return { hrt: api.hearts(), dex: dex.length, items: owned.length + au.length, best, att: (api.att() || {}).streak || 0, stg: api.stageName(), fish: Object.values(bag).reduce((a, b) => a + b, 0) };
    }
    setInterval(() => api.setExtra({ pf: myStats() }), 20000);
    setTimeout(() => api.setExtra({ pf: myStats() }), 2000);
    function showProfile(rec) {
      const isMe = !rec || rec.me;
      const st = isMe ? myStats() : (rec.extra && rec.extra.pf) || {};
      const nm = isMe ? me.name : rec.name, an = isMe ? me.animal : rec.animal;
      const ov = document.createElement('div'); ov.className = 'profile';
      const T = TIERC(), bt = +st.best >= 0 ? T[Math.min(5, +st.best)] : null;
      ov.innerHTML = '<div class="pcard' + (bt ? ' t' + st.best : '') + '"><button type="button" class="icon-btn px" aria-label="닫기">✕</button>' +
        '<div class="ptop"><span class="av">' + api.avatar(an) + '</span><div><b>' + esc(nm) + '</b>' + (api.presenceText ? '<span class="pstat">' + api.presenceText(isMe ? me.id : rec.id) + '</span>' : '') + '<span class="sub">' + esc(String(st.stg || '')) + (isMe ? ' · 나' : '') + (!isMe && api.bondLv ? ' · 우정 Lv.' + api.bondLv(rec.id) : '') + '</span></div></div>' +
        '<div class="pgrid"><div><em>하트</em><b>' + (st.hrt != null ? Number(st.hrt).toLocaleString() : '?') + '</b></div><div><em>최고 등급</em><b' + (bt ? ' class="tc t' + st.best + '"' : '') + '>' + (bt ? bt[0] : '없음') + '</b></div>' +
        '<div><em>물고기 도감</em><b>' + (st.dex != null ? st.dex + '/' + S().FISH.length : '?') + '</b></div><div><em>모은 꾸미기</em><b>' + (st.items != null ? st.items + '개' : '?') + '</b></div>' +
        '<div><em>연속 출석</em><b>' + (st.att != null ? st.att + '일' : '?') + '</b></div><div><em>물고기 가방</em><b>' + (st.fish != null ? st.fish + '마리' : '?') + '</b></div></div>' +
        (api.aqua ? '<div class="paq"><em>' + (isMe ? '내' : esc(nm) + '님의') + ' 어항</em>' + api.aqua.mini(isMe ? api.aqua.tankList() : rec.extra && rec.extra.aq, isMe ? 'me' : rec.extra && rec.extra.aqd) + (isMe ? '' : '<button type="button" class="btn sm wide" id="pvisit">🐠 어항 구경하고 ♥ 남기기</button>') + '</div>' : '') +
        (isMe ? '<button type="button" class="btn wide" id="brag">친구들한테 자랑하기</button>' : (rec.offline ? '<button type="button" class="btn wide" disabled>친구가 켜면 물을 줄 수 있어요</button>' : '<button type="button" class="btn wide" id="pwater">텃밭에 물 주기 💧</button>')) + '</div>';
      document.body.appendChild(ov); api.dragging(true);
      if (api.aqua) api.aqua.animateIn(ov);
      const close = () => { ov.remove(); api.dragging(false); };
      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
      ov.querySelector('.px').addEventListener('click', close);
      const pvb = ov.querySelector('#pvisit'); if (pvb) pvb.addEventListener('click', () => { ov.remove(); api.dragging(false); api.aqua.visit(rec); });
      const pw = ov.querySelector('#pwater'); if (pw) pw.addEventListener('click', () => { if (api.farm) api.farm.waterFriend(rec.id); close(); });
      const b = ov.querySelector('#brag'); if (b) b.addEventListener('click', () => { api.emit({ t: 'brag', pf: myStats() }); api.toast('자랑했어요!', 1400); close(); });
    }

    // =============== 화면 ===============
    let sellFilter = 'all';
    let sub = 'farm', openFish = -1, group = 'sea'; const mk = {};
    const GROUPS = { sea: ['farm', 'bag', 'aqua', 'trade'], shop: ['trade', 'box'] };
    const shapeOf = (i) => S().FISH_SHAPES[S().FISH[i][2]] || S().FISH_ROWS;
    const palOf = (i) => ({ f: S().FISH[i][1], g: S().FISH[i][4] || S().FISH[i][1], '3': '#2b2622' });
    const RAR = ['', '흔함', '보통', '드묾', '아주 드묾', '전설'];
    function render() {
      const box = $('marketBox'); if (!box) return;
      const ids = Object.keys(bag).map(Number).filter((i) => bag[i] > 0 && S().FISH[i]).sort((a, b) => S().FISH[b][3] - S().FISH[a][3]);
      const total = ids.reduce((a, i) => a + bagValue(i), 0);
      const T = TIERC();
      const offers = []; const allRecs = []; peers.forEach((p) => allRecs.push(p)); if (api.offlineRecs) allRecs.push(...api.offlineRecs()); allRecs.forEach((p) => { const mk = p.extra && Array.isArray(p.extra.mk) ? p.extra.mk : []; mk.forEach(([i, n, pr]) => { if (itemOk(i) && n > 0 && pr > 0) offers.push([p, normI(i), +n, +pr]); }); });
      const dexL = load('eb_dex', []) || []; const isNewDex = (i) => !isCrop(i) && !isDes(i) && !isVar(i) && !dexL.includes(+i);
      const fishN = ids.reduce((a, i) => a + bag[i], 0);
      let h = '<div class="subtabs" role="tablist"' + (group === 'shop' ? ' hidden' : '') + '>' + [['farm', '텃밭', api.farm ? api.farm.readyCount() : 0], ['bag', '물고기', fishN], ['aqua', '어항', api.aqua ? api.aqua.pouchCount() : 0], ['trade', '장터', offers.length], ['box', '상자', 0]].filter(([k]) => GROUPS[group].includes(k)).map(([k, l, n]) => '<button type="button" role="tab" data-msub="' + k + '" aria-selected="' + (sub === k) + '">' + l + (n ? ' <i class="cnt">' + n + '</i>' : '') + '</button>').join('') + '</div>';
      if (group === 'sea') { const td = today(); const cn = api.farm && api.farm.cropName ? api.farm.cropName(td.crop) : td.crop;
        h += '<div class="todaybar"><b>오늘의 특가</b><span><span class="ic">' + S().fishSprite(td.fish, 2) + '</span>' + esc(fishName(td.fish)) + '</span><span>' + esc(cn) + '</span><em>오늘 팔면 값이 2배!</em></div>'; }
      if (sub === 'farm') {
        h += '<div id="farmBox" class="mkbox"></div>';
      } else if (sub === 'aqua') {
        h += '<div id="aquaBox" class="mkbox"></div>';
      } else if (sub === 'bag') {
        h += '<section class="card"><header class="ch"><b>물고기 가방</b><span class="sub">전부 팔면 ' + total.toLocaleString() + '하트</span></header>';
        h += ids.length ? '<ul class="bag">' + ids.map((i) => { const ch = change(i), lst = listings.filter((l) => l.i === i).reduce((a, l) => a + l.n, 0), op = openFish === i;
          return '<li class="fr' + (op ? ' open' : '') + '"><button type="button" class="frow" data-open="' + i + '" aria-expanded="' + op + '"><span class="ic">' + S().fishSprite(i, 2) + '</span><span class="fi"><b>' + fishName(i) + ' ' + S().TIERS_INFO.badge(S().TIERS_INFO.tierOfFish(S().FISH[i][3]), true) + '</b><span class="sub">' + bag[i] + '마리' + (lst ? ' · 장터에 ' + lst : '') + (fsz[i] && fsz[i].length ? ' · 제일 큰 ' + fsz[i][0][0] + 'cm (×' + fsz[i][0][1] + ')' : '') + '</span></span><span class="pr"><b>' + bagValue(i, 1) + '</b><em class="' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '▲' : '▼') + Math.abs(ch) + '%</em></span><span class="chev" aria-hidden="true"></span></button>' +
            (op ? '<div class="acts">' + (api.aqua && api.aqua.room ? (api.aqua.room() > 0 && bag[i] - lst > 0 ? '<button type="button" class="btn sm primary" data-tankin="' + i + '">🐠 어항에 넣기 <small>(' + api.aqua.room() + '칸 남음)</small></button>' : '<button type="button" class="btn sm" disabled>' + (bag[i] - lst > 0 ? '어항이 꽉 찼어요' : '장터에 올린 물고기예요') + '</button>') : '') + '<button type="button" class="btn sm" data-brag="' + i + '">자랑하기</button><button type="button" class="btn sm" data-sell="' + i + '">제일 큰 1마리 팔기</button><button type="button" class="btn sm" data-sellall="' + i + '">전부 팔기</button><button type="button" class="btn sm ghost" data-list="' + i + '">장터에 올리기</button></div>' : '') + '</li>'; }).join('') + '</ul>'
          : '<p class="empty">아직 낚은 물고기가 없어요.<br>꾸미기 → 방 꾸미기에서 연못을 놓으면 캐릭터가 낚시를 해요.</p>';
        h += '<p class="hint">물고기를 누르면 자랑하기·팔기 버튼이 나와요. 시세는 매일 최대 ±10% 바뀌어요.</p></section>';
      } else if (sub === 'trade') {
        if (!offers.length && !listings.length) h += '<div class="emptyx big"><b>🏪 장터가 아직 조용해요</b><span>1. 아래에서 물고기 가방이나 텃밭 창고를 열어요<br>2. 팔 물건 옆 "장터"를 눌러 값을 정해요<br>3. 친구가 접속해 있으면 바로 사 가요</span></div>';
        if (offers.length || listings.length) h += '<section class="card"><header class="ch"><b>친구 장터</b><span class="sub">친구한테 산 물고기도 도감에 등록돼요 · 꺼진 친구 매대도 살 수 있어요</span></header>';
        if (offers.length || listings.length) h += offers.length ? '<ul class="lst">' + offers.map(([p, i, n, pr], k) => '<li><span class="ic">' + iSvg(i) + '</span><span>' + esc(p.name) + (p.offline ? ' <small class="off">꺼짐 · 그래도 살 수 있어요</small>' : '') + ' · ' + iName(i) + ' ×' + n + (isNewDex(i) ? ' <i class="newdex">도감 NEW</i>' : '') + (wants.includes(i) ? ' <i class="wantb">🔎 찾던 것</i>' : '') + '</span><b>' + pr + '♥' + (pr < iPrice(i) ? ' <em class="up">싸요</em>' : '') + '</b><button type="button" class="btn sm primary" data-buy="' + k + '">사기</button></li>').join('') + '</ul>' : '<p class="empty">접속한 친구가 올린 물고기나 작물이 없어요.</p>';
        if (offers.length || listings.length) h += '</section><section class="card"><header class="ch"><b>내가 올린 물건</b><span class="sub">매대에 맡겨 뒀어요 · 꺼져 있어도 팔려요 · 내리면 돌려받아요</span></header>';
        if (offers.length || listings.length) h += listings.length ? '<ul class="lst">' + listings.map((l, k) => '<li><span class="ic">' + (itemOk(l.i) ? iSvg(l.i) : '') + '</span><span>' + (itemOk(l.i) ? iName(l.i) : '?') + ' ×' + l.n + '</span><b>' + l.p + '♥</b><button type="button" class="btn sm ghost" data-unlist="' + k + '">내리기</button></li>').join('') + '</ul>' : '<p class="empty">물고기 가방이나 텃밭 창고에서 "장터"를 눌러 올려요.</p>';
        if (offers.length || listings.length) h += '</section>';
        { const fishN2 = Object.values(bag).reduce((a, b) => a + b, 0), F2 = api.farm && api.farm.status ? api.farm.status() : null, cropN = F2 ? F2.inv : 0;
          h += '<section class="card"><header class="ch"><b>팔 물건 올리기</b><span class="sub">올리면 꺼져 있어도 친구가 사 갈 수 있어요</span></header><div class="tquick">' +
            '<button type="button" class="tq" data-tgo="bag"><span class="ic">🐟</span><b>물고기 가방</b><em>' + fishN2 + '마리</em></button>' +
            '<button type="button" class="tq" data-tgo="farm"><span class="ic">🧺</span><b>텃밭 창고</b><em>' + cropN + '개</em></button></div>' +
            '<p class="hint">팔 물건 옆의 "장터"를 누르면 값을 정해 올릴 수 있어요. 시세보다 싸게 올리면 "싸요" 표시가 붙어요.</p></section>'; }
        // 1.24 구해요: 친구들이 찾는 것 · 내가 찾는 것
        { const fw = []; allRecs.forEach((p) => { const w = p.extra && Array.isArray(p.extra.want) ? p.extra.want : []; w.forEach((i) => { i = normI(i); if (itemOk(i)) fw.push([p, i]); }); });
          h += '<section class="card"><header class="ch"><b>🔎 구해요</b><span class="sub">도감에서 「구해요」를 누르면 친구들 장터에 떠요</span></header>';
          h += fw.length ? '<ul class="lst">' + fw.map(([p, i], k) => { const have = iHave(i); return '<li><span class="ic">' + iSvg(i) + '</span><span>' + esc(p.name) + '님이 <b>' + iName(i) + '</b>을(를) 찾아요</span>' + (have > 0 ? '<button type="button" class="btn sm" data-wsell="' + k + '">내 거 올리기 (' + iPrice(i) + '♥)</button>' : '<span class="sub">없어요</span>') + '</li>'; }).join('') + '</ul>' : '<p class="sub" style="padding:4px 2px">아직 친구들이 찾는 게 없어요</p>';
          h += wants.length ? '<p class="sub mywant">내가 찾는 중: ' + wants.map((i, k) => (itemOk(i) ? iName(i) : '?') + ' <button type="button" class="linkb" data-wdel="' + k + '">✕</button>').join(' · ') + '</p>' : '';
          h += '</section>'; mk.fw = fw; }
      } else {
        h += '<section class="card"><header class="ch"><b>랜덤 상자</b><span class="sub">상자에서만 나오는 소품·오라·가구·스킨</span></header><div class="boxes">' +
          Object.entries(BOXES).map(([k, B]) => '<button type="button" class="boxb" data-box="' + k + '" style="--bc:' + B.color + '"><span class="bx"></span><b>' + B.label + '</b><em>' + B.price + '♥</em><span class="odds">' + B.odds.map((o, t) => (o ? '<span class="orow">' + S().TIERS_INFO.badge(t, true) + '<b>' + o + '%</b></span>' : '')).filter(Boolean).join('') + '</span></button>').join('') +
          '</div><p class="hint">이미 가진 게 나오면 하트로 돌려줘요 (' + T.map((x, t) => x[0] + ' ' + REFUND[t].toLocaleString()).join(' · ') + ').</p></section>';
        const LOG = load('eb_boxlog', []) || [];
        h += '<section class="card"><header class="ch"><b>최근에 연 상자</b><span class="sub">' + (LOG.length ? '최근 ' + LOG.length + '번' : '') + '</span></header>' +
          (LOG.length ? '<ul class="boxlog">' + LOG.map((r) => '<li><span class="pv">' + preview([r.k, r.i]) + '</span><span class="nm">' + esc(r.n) + '<em>' + esc(r.b) + (r.d ? ' · 하트로 환급' : '') + '</em></span><b class="tc t' + r.t + '">' + T[r.t][0] + '</b></li>').join('') + '</ul>' : '<p class="empty">아직 연 상자가 없어요. 위에서 하나 열어 보세요.</p>') + '</section>';
        const DX = boxDex(), got = DX.filter((x) => owns(x.it)).length;
        h += '<section class="card"><header class="ch"><b>상자 도감</b><span class="sub">' + got + ' / ' + DX.length + ' 모음</span></header><div class="bprog"><i style="width:' + (DX.length ? Math.round(got / DX.length * 100) : 0) + '%"></i></div>' +
          '<div class="bdex">' + DX.map((x) => { const o = owns(x.it); return '<div class="bd' + (o ? ' own' : '') + '" style="--tc:' + T[x.t][1] + '" title="' + esc(T[x.t][0] + ' · ' + x.it[2]) + (o ? ' · 보유' : ' · 아직 없음') + '"><span class="pv">' + preview(x.it) + '</span><em>' + esc(x.it[2]) + '</em>' + (o ? '<i class="ok">✓</i>' : '') + '</div>'; }).join('') + '</div><p class="hint">흐린 건 아직 없는 물건이에요. 테두리 색이 등급이에요.</p></section>';
      }
      box.innerHTML = h;
      box.querySelectorAll('[data-msub]').forEach((b) => b.addEventListener('click', () => { sub = b.dataset.msub; render(); }));
      if (sub === 'farm' && api.farm) api.farm.render();
      if (sub === 'aqua' && api.aqua) api.aqua.render();
      box.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.open; openFish = openFish === i ? -1 : i; render(); }));
      box.querySelectorAll('[data-brag]').forEach((b) => b.addEventListener('click', () => brag(+b.dataset.brag)));
      box.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => sell(+b.dataset.sell, 1)));
      box.querySelectorAll('[data-tankin]').forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; b.disabled = true; if (api.aqua && api.aqua.putIn(+b.dataset.tankin)) { if (api.sfx) api.sfx('pop'); } render(); }));
      box.querySelectorAll('[data-sellall]').forEach((b) => b.addEventListener('click', () => sell(+b.dataset.sellall, 9999)));
      box.querySelectorAll('[data-list]').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.list, acts = b.closest('.acts'); const old = acts.parentElement.querySelector('.lform'); if (old) { old.remove(); return; }
        const f = document.createElement('div'); f.className = 'lform';
        f.innerHTML = '<label>마리 <input type="number" min="1" value="1" class="ln"></label><label>마리당 <input type="number" min="1" value="' + price(i) + '" class="lp"></label><button type="button" class="btn sm primary">올리기</button>';
        acts.after(f);
        f.querySelector('button').addEventListener('click', () => addListing(i, Math.round(+f.querySelector('.ln').value), Math.round(+f.querySelector('.lp').value)));
      }));
      box.querySelectorAll('[data-unlist]').forEach((b) => b.addEventListener('click', () => removeListing(+b.dataset.unlist)));
      box.querySelectorAll('[data-wsell]').forEach((b) => b.addEventListener('click', () => { const [, i] = mk.fw[+b.dataset.wsell]; addListing(i, 1, iPrice(i)); }));
      box.querySelectorAll('[data-wdel]').forEach((b) => b.addEventListener('click', () => { wants.splice(+b.dataset.wdel, 1); store('eb_want', wants); publish(); render(); }));
      box.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => { const [p, i, , pr] = offers[+b.dataset.buy]; buy(p.id, i, 1, pr); }));
      box.querySelectorAll('[data-box]').forEach((b) => b.addEventListener('click', () => openBox(b.dataset.box)));
      box.querySelectorAll('[data-tgo]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.tgo; if (api.showTab) api.showTab('sea'); if (api.marketSub) api.marketSub(k); }));
    }
    // 친구 탭의 프로필 줄
    function renderProfiles() {
      const box = $('profileBox'); if (!box) return;
      box.innerHTML = '<button type="button" class="chip me" data-pf="me">내 프로필</button>' + Array.from(peers.values()).concat(api.offlineRecs ? api.offlineRecs() : []).map((p) => '<button type="button" class="chip' + (p.offline ? ' off' : '') + '" data-pf="' + esc(p.id) + '"><span class="av">' + api.avatar(p.animal) + '</span>' + esc(p.name) + '</button>').join('');
      box.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', () => showProfile(b.dataset.pf === 'me' ? null : peers.get(b.dataset.pf) || (api.cardRec && api.cardRec(b.dataset.pf)))));
    }

    // =============== 물고기 자랑 ===============
    let lastBrag = 0, wowToday = load('eb_wow', { d: '', n: 0 }) || { d: '', n: 0 };
    function brag(i) {
      if (!(bag[i] > 0)) return;
      if (Date.now() - lastBrag < 15000) { api.toast('조금 있다가 또 자랑할 수 있어요', 1600); return; }
      lastBrag = Date.now();
      api.emit({ t: 'fishbrag', i });
      api.showIcon(me, shapeOf(i), palOf(i), 3200);
      api.bubble(me, fishName(i) + ' 잡았다! 봐봐!', 2600);
      if (S().FISH[i][3] >= 4) api.heartsBurst(me, 8);
      sysLog('내 ' + fishName(i) + '을(를) 친구들한테 자랑했어요', true);
      api.toast('친구들 화면에 자랑 카드가 떠요', 1600);
    }
    function bragCard(rec, i) {
      const old = document.querySelector('.bragcard'); if (old) old.remove();
      const rar = S().FISH[i][3];
      const el = document.createElement('div'); el.className = 'bragcard r' + rar;
      el.innerHTML = '<div class="bfish">' + S().fishSprite(i, 5) + '</div><div class="btx"><span class="sub">' + esc(rec.name) + '님이 낚았어요</span><b>' + fishName(i) + '</b><span class="rtag r' + rar + '">' + RAR[rar] + '</span></div><div class="bbtn"><button type="button" class="btn sm primary">멋져요 ♥</button><button type="button" class="icon-btn" aria-label="닫기">✕</button></div>';
      document.body.appendChild(el);
      const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
      el.querySelector('.primary').addEventListener('click', () => { api.emit({ t: 'fishwow', to: rec.id, i }); api.bond(rec.id, 1); api.heartsBurst(rec, 6); close(); });
      el.querySelector('.icon-btn').addEventListener('click', close);
      setTimeout(close, 9000);
    }
    function onPresence(rec, p) {
      const ex = rec.extra || (rec.extra = {});
      ex.aqd = p.aqd && typeof p.aqd === 'object' ? p.aqd : null;
      ex.aqL = Number.isInteger(+p.aqL) && +p.aqL >= 1 && +p.aqL <= 60 && p.aqL !== null ? +p.aqL : null;   // 1.25: 친구의 새 어항 단계 (옛 버전은 안 보내요)
      ex.aq = Array.isArray(p.aq) ? p.aq.slice(0, 12).filter((a) => Array.isArray(a) && S().FISH[+a[0]]).map((a) => [+a[0], Math.min(2, Math.max(0, +a[1] || 0))]) : [];
      if (p.ds && typeof p.ds === 'object') Object.entries(p.ds).slice(0, 6).forEach(([k, v]) => {
        if (!isDes(k) || !Array.isArray(v) || !Array.isArray(v[1]) || v[1].length < 1 || v[1].length > 16) return;
        const rows = v[1].map((r) => String(r).slice(0, 16).replace(/[^.0-9a-z]/g, '.'));
        desCache[k.slice(0, 40)] = [String(v[0] || '작품').slice(0, 12), rows];
      });
      ex.mk = Array.isArray(p.mk) ? p.mk.slice(0, 6).filter((l) => Array.isArray(l) && itemOk(normI(l[0])) && +l[1] > 0 && +l[2] > 0).map((l) => [normI(l[0]), Math.min(999, Math.round(+l[1])), Math.min(99999, Math.round(+l[2]))]) : [];
      ex.want = Array.isArray(p.want) ? p.want.slice(0, 5).map(normI).filter((i) => itemOk(i)) : [];
      // 1.24 새 매물 알림 (켜져 있는 친구가 새로 올렸을 때만, 처음 받은 목록은 조용히)
      { const sig = (ex.mk || []).map((l) => l[0] + 'x' + l[2]); if (ex._mkSeen && !rec.offline) { const dexL = load('eb_dex', []) || []; (ex.mk || []).forEach((l) => { const key = l[0] + 'x' + l[2]; if (!ex._mkSeen.includes(key)) { const i = normI(l[0]); const nw = !isCrop(i) && !isDes(i) && !dexL.includes(+i); sysLog('🛒 ' + (rec.name || '친구') + '님 매대에 새 물건: ' + iName(i) + ' ×' + l[1] + ' · ' + l[2] + '♥' + (nw ? ' (내 도감에 없는 물고기!)' : wants.includes(i) ? ' (내가 찾던 것!)' : ''), true); } }); } ex._mkSeen = sig; }
      const f = p.pf && typeof p.pf === 'object' ? p.pf : null;
      ex.pf = f ? { hrt: Math.max(0, +f.hrt || 0), dex: Math.max(0, +f.dex || 0), items: Math.max(0, +f.items || 0), best: Number.isFinite(+f.best) ? Math.min(5, Math.max(-1, Math.round(+f.best))) : -1, att: Math.max(0, +f.att || 0), fish: Math.max(0, +f.fish || 0), stg: String(f.stg || '').slice(0, 12) } : null;
      // 1.24: 친구 상태가 올 때마다 다시 그리면 화면이 깜빡여요 → 장터 목록이 실제로 바뀌었을 때만
      const sig = JSON.stringify(ex.mk || []) + '|' + JSON.stringify(ex.pf || {}); const changed = ex._sig !== sig; ex._sig = sig;
      const box = $('marketBox'); if (changed && sub === 'trade' && box && box.offsetParent && !box.querySelector('.lform')) render(); const pb = $('profileBox'); if (changed && pb && pb.offsetParent) renderProfiles();
    }
    publish();
    setTimeout(publish, 4000);
    // 1.16: 농장·바다(텃밭·물고기·어항)와 상점(장터·상자)으로 나눠 보여줘요
    function setGroup(g, s2) { group = GROUPS[g] ? g : 'sea'; if (s2 && GROUPS[group].includes(s2)) sub = s2; if (!GROUPS[group].includes(sub)) sub = GROUPS[group][0]; }
    return { onMail, want: (i) => { i = normI(i); if (!itemOk(i)) return false; const k = wants.indexOf(i); if (k >= 0) wants.splice(k, 1); else { wants.unshift(i); wants = wants.slice(0, 5); } store('eb_want', wants); publish(); api.toast(k >= 0 ? '구해요에서 뺐어요' : '친구들 장터에 「구해요」를 올렸어요', 1800); return k < 0; }, wanting: (i) => wants.includes(normI(i)), unwant: (i) => { i = normI(i); const k = wants.indexOf(i); if (k < 0) return; wants.splice(k, 1); store('eb_want', wants); publish(); }, setGroup, openSub: (k) => { sub = k; render(); }, onEvent, onPresence, addFish, takeFish, bag: () => bag, addListing, listedOf: (i) => listings.filter((l) => l.i === i && !l.esc).reduce((a, l) => a + l.n, 0), render, showProfile, onTab: (n) => { if (n === 'market') render(); if (n === 'friends') renderProfiles(); }, price };
  }
  root.EB_MARKET = { init, RANGE, BOXES };
})(typeof window !== 'undefined' ? window : globalThis);
