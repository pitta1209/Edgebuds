// 배경 7판: 순무 마을 (신화 · 10000하트)
// 해 질 녘 동화책 마을. 그림 3장(하늘·구름·땅)은 tools/bg-village.py 로 그린 1800×150 픽셀아트, 2배로 보여줘요.
// 핵심: 75초마다 순무들이 마을회관과 옆집 문에서 나와 광장에서 춤을 춰요 (빙글빙글 → 다 같이 점프 → 파도 → 반대로 → 인사)
(function (root) {
  const K = root.EB_SCN; if (!K) return;
  const { HERO } = K;
  const D = {"W":1800,"H":150,"sun":[1230,58],"castle":[1150,25],"windmill":[662,61],"hall":[900,55],"bunting":[[866,89],[934,89]],"river":[140,140,140,140,141,141,141,141,141,141,141,141,141,140,140,140,139,139,139,139,139,139,139,139,140,140,140,140,140,139,139,139,139,139,139,139,139,139,139,140,140,141,141,141,141,141,141,141,141,141,140,140,140,140,140,141,141,141,141,141,141,141,141,141,140,140,139,139,139,139,139,139,139,139,139,140,140,140,140,140,139,139,139,139,139,139,139,139,139,140,140,140,141,141,141,141,141,141,141,141,141,140,140,140,140,140,141,141,141,141,141,141,141,141,141,140,140,139,139,139,139,139,139,139,139,139,140,140,140,140,140,139,139,139,139,139,139,139,139,139,140,140,141,141,141,141,141,141,141,141,141,141,140,140,140,140,140,141,141,141,141,141,141,141,141,140,140,140,139,139,139,139,139,139,139,139,139,140,140,140],"street":[112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,113,112,112,112,112,112,112,112,112,113,113,113,112,112,112,112,112,112,111,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,113,113,113,113,113,113,113,112,112,112,112,113,113,113,112,112,112,112,112,112],"lamps":[[237,97],[1052,120],[1084,120],[866,91],[934,91],[710,96],[1090,96],[480,96],[1320,96],[300,96],[1500,96]],"chimneys":[[870,71],[951,71],[920,60],[1125,77],[28,71],[45,72],[74,74],[96,75],[121,71],[146,73],[166,72],[190,75],[207,77],[232,70],[279,71],[302,73],[328,72],[355,71],[379,76],[405,75],[429,70],[455,71],[473,74],[501,72],[530,75],[548,71],[578,74],[605,70],[632,69],[726,72],[756,73],[781,74],[810,70],[830,73],[1066,78],[1083,73],[1151,77],[1174,75],[1199,70],[1224,74],[1254,72],[1280,73],[1307,76],[1328,74],[1350,72],[1377,72],[1397,75],[1420,71],[1445,73],[1470,77],[1496,69],[1519,72],[1586,73],[1614,76],[1639,79],[1661,72],[1685,72],[1708,71],[1732,73],[1754,71],[1774,72],[1795,73],[769,104],[29,105],[52,102],[82,103],[111,104],[136,105],[164,104],[191,101],[221,104],[253,101],[280,105],[305,102],[335,99],[366,99],[389,102],[416,105],[442,104],[470,104],[499,104],[528,102],[1152,103],[1181,101],[1209,103],[1239,101],[1263,103],[1294,100],[1318,102],[1344,100],[1377,101],[1404,103],[1437,102],[1465,106],[1494,105],[1527,101],[1556,102],[1584,102],[1608,102],[1639,104],[1668,104],[1699,102],[1723,102],[1753,103],[1778,104]],"windows":[[854,90],[866,90],[854,99],[934,90],[946,90],[934,99],[889,71],[889,83],[911,83],[889,96],[1012,93],[1028,93],[1034,93],[998,60],[998,69],[998,78],[998,87],[998,96],[1107,95],[1121,95],[12,81],[12,91],[24,91],[12,98],[33,90],[43,90],[43,99],[55,93],[69,93],[81,92],[93,92],[81,99],[104,81],[104,90],[118,90],[118,99],[132,90],[142,90],[142,97],[153,89],[163,89],[153,96],[174,94],[186,94],[186,101],[196,87],[196,95],[206,95],[216,89],[228,89],[228,96],[268,89],[278,89],[278,98],[290,92],[300,92],[312,82],[312,91],[324,91],[312,98],[339,90],[351,90],[351,99],[364,94],[376,94],[389,94],[401,94],[416,80],[416,89],[426,89],[426,98],[439,90],[451,90],[439,97],[461,91],[471,91],[471,98],[484,90],[496,90],[484,99],[511,84],[511,93],[525,93],[536,91],[546,91],[536,98],[560,93],[574,93],[574,101],[587,89],[601,89],[601,96],[615,79],[615,89],[627,89],[627,96],[715,90],[725,90],[725,99],[738,93],[752,93],[765,93],[777,93],[792,80],[792,89],[806,89],[806,98],[817,91],[827,91],[827,98],[1049,95],[1061,95],[1072,92],[1082,92],[1072,100],[1137,86],[1137,94],[1149,94],[1160,93],[1170,93],[1182,89],[1194,89],[1182,98],[1207,91],[1221,91],[1221,98],[1237,82],[1237,91],[1249,91],[1249,98],[1263,91],[1277,91],[1263,100],[1291,94],[1303,94],[1316,94],[1326,94],[1338,82],[1338,90],[1348,90],[1338,99],[1362,92],[1374,92],[1362,99],[1385,93],[1395,93],[1406,90],[1416,90],[1406,99],[1427,83],[1427,91],[1441,91],[1441,98],[1456,94],[1466,94],[1480,89],[1492,89],[1480,98],[1504,91],[1516,91],[1516,98],[1570,82],[1570,91],[1582,91],[1582,98],[1597,94],[1609,94],[1609,102],[1622,96],[1634,96],[1646,91],[1658,91],[1658,98],[1669,81],[1669,90],[1681,90],[1681,99],[1694,89],[1704,89],[1704,96],[1715,93],[1727,93],[1740,89],[1750,89],[1750,98],[1762,82],[1762,91],[1772,91],[1772,98],[1783,91],[1793,91],[1783,98],[249,84],[1551,84],[238,93],[259,93],[642,93],[678,95],[839,94],[1093,93],[754,122],[766,122],[14,121],[26,121],[14,127],[41,119],[51,119],[70,120],[80,120],[100,120],[108,120],[100,127],[125,122],[135,122],[150,120],[160,120],[178,118],[188,118],[188,124],[208,121],[218,121],[239,118],[251,118],[268,121],[278,121],[278,126],[293,119],[303,119],[321,117],[333,117],[354,117],[364,117],[364,124],[377,119],[387,119],[405,121],[413,121],[432,122],[440,122],[440,128],[458,122],[468,122],[487,121],[497,121],[516,119],[526,119],[526,126],[1142,119],[1150,119],[1169,118],[1179,118],[1195,120],[1205,120],[1205,125],[1224,119],[1236,119],[1252,119],[1260,119],[1280,118],[1290,118],[1280,125],[1308,118],[1316,118],[1333,118],[1341,118],[1361,117],[1373,117],[1373,124],[1393,121],[1403,121],[1423,120],[1435,120],[1453,123],[1463,123],[1453,128],[1481,122],[1491,122],[1511,119],[1523,119],[1542,119],[1552,119],[1552,126],[1569,119],[1581,119],[1598,120],[1606,120],[1624,121],[1636,121],[1636,127],[1656,121],[1666,121],[1685,119],[1695,119],[1713,120],[1721,120],[1713,125],[1740,119],[1750,119],[1767,121],[1777,121]],"doors":[[901,107],[20,130],[46,130],[75,131],[104,131],[130,130],[155,129],[183,128],[213,129],[245,129],[273,129],[298,129],[327,128],[359,128],[382,129],[409,130],[436,131],[463,131],[492,130],[521,130],[1146,130],[1174,129],[1200,128],[1230,128],[1256,129],[1285,129],[1312,129],[1337,128],[1367,128],[1398,129],[1429,130],[1458,131],[1486,131],[1517,130],[1547,130],[1575,130],[1602,131],[1630,131],[1661,129],[1690,128],[1717,128],[1745,128],[1772,129]],"clock":[900,34],"bridge":[1068,130],"field":[600,720],"stalls":[[982,130],[1010,130]],"plaza":[900,118],"bell":[998,45],"forge":[1106,104],"anvil":[1133,103],"wheel":[776,131],"coop":[570,131],"pen":[579,600],"laundry":[],"cropspots":[[604,123],[611,123],[618,123],[625,123],[632,123],[639,122],[646,123],[653,123],[660,123],[667,123],[674,123],[681,123],[688,123],[695,123],[702,123],[709,123],[607,128],[614,128],[621,128],[628,128],[635,128],[642,127],[649,128],[656,128],[663,128],[670,128],[677,128],[684,128],[691,128],[698,128],[705,128],[712,128]]};
  const IW = D.W, IH = D.H, SC = 2, TOP = 14;
  const P = { c: '#c08a56', C: '#8a5a34', f: '#f8e6cc', k: '#2b2622', a: '#f2d8a8', p: '#f4a6b0', w: '#ffffff', y: '#f6a04a', b: '#5aa8f0', B: '#2e6ac0', r: '#ff6f8e', n: '#8a6a4a' };
  const spr = (rows, flip) => { let o = ''; const w = rows[0].length; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; o += '<rect x="' + (flip ? w - 1 - x : x) + '" y="' + y + '" width="1" height="1" fill="' + (P[ch] || ch) + '"/>'; } }); return o; };
  const flip2 = (a, b, dur, begin) => '<g>' + a + '<animate attributeName="opacity" values="1;0;1" dur="' + dur + 's" begin="' + (begin || 0) + 's" calcMode="discrete" repeatCount="indefinite"/></g><g opacity="0">' + b + '<animate attributeName="opacity" values="0;1;0" dur="' + dur + 's" begin="' + (begin || 0) + 's" calcMode="discrete" repeatCount="indefinite"/></g>';
  // 순무 주민: 카피바라 옷을 입은 아기 사슴 (뿔이 모자 위로 쏙)
  const WALK = [['.a.....a.', '.aa...aa.', '..CcccC..', '.ccccccc.', '.cfffffc.', '.cfkfkfc.', '.cpfffpc.', '..ccccc..', '.ccccccc.', '.cc.c.cc.', '..C...C..'],
                ['.a.....a.', '.aa...aa.', '..CcccC..', '.ccccccc.', '.cfffffc.', '.cfkfkfc.', '.cpfffpc.', '..ccccc..', '.ccccccc.', '.cc.c.cc.', '...C.C...']];
  const DANCE = [['.a.....a.', '.aa...aa.', '..CcccC..', '.ccccccc.', '.cfffffc.', '.ckfffkc.', '.cpfkfpc.', 'c.ccccc.c', '.ccccccc.', '..c...c..', '.C.....C.'],
                 ['ca.....ac', 'caa...aac', '.cCcccCc.', '.ccccccc.', '.cfffffc.', '.ckfffkc.', '.cpfkfpc.', '..ccccc..', '.ccccccc.', '.cc...cc.', '..C...C..']];
  const DUCK = ['..ww...', '.wwkwy.', '..www..', 'wwwwwww', '.wwwww.'];
  const BIRD = [['.bb.', 'bkbb', 'bbbB', '.y..'], ['....', '.bb.', 'bkbb', 'Bbbb']];
  const BALLOON = ['..rrwrr..', '.rrrwrrr.', 'rrrrwrrrr', 'rrrrwrrrr', 'rrrrwrrrr', '.rrrwrrr.', '..rrwrr..', '...r.r...', '...n.n...', '...nnn...', '...nnn...'];
  const NOTE = ['.kk', '.k.', '.k.', 'kk.', 'kk.'];
  const HEART = ['r.r', 'rrr', '.r.'];
  const GOLD = { c: '#e8b84a', C: '#b8862a', f: '#f8dc80', k: '#7a5420', a: '#fff0b0', p: '#f0c060' };
  const sprP = (rows, pal) => { let o = ''; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; o += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + (pal[ch] || P[ch] || ch) + '"/>'; } }); return o; };
  const TPAL = ['#ff8aa8', '#ffd23f', '#7ad0ff', '#a8e48a', '#c9a6ff', '#ffb06a'];
  const T = 75; // 춤 한 바퀴(초)
  // a초~b초에만 보이게 (discrete 대신 아주 짧은 페이드: 크로미움 discrete 버그 피하기)
  const showAB = (a, b) => { const e = 0.08 / T, A = a / T, B = b / T; return '<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;' + A.toFixed(5) + ';' + (A + e).toFixed(5) + ';' + B.toFixed(5) + ';' + (B + e).toFixed(5) + ';1" dur="' + T + 's" repeatCount="indefinite"/>'; };

  // 춤추는 순무 한 마리의 위치(t초) — 문에서 나와 광장 원에 서서 춤추고 다시 들어가요
  function dancer(k, n, door, cx, cy) {
    const order = k, tOut = 19 + order * (n > 8 ? 0.4 : 0.6), walk = n > 8 ? 2.6 : 3.6, d0 = 26, tBack = 48.5, tIn = tBack + 3 + (k % 4) * 0.25;
    const a0 = (k / n) * Math.PI * 2 + Math.PI / 2, rx = 34, ry = 7;
    const slot = (ang) => [cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry];
    const ease = (u) => u * u * (3 - 2 * u);
    const pos = (t) => {
      if (t < tOut) return [door[0], door[1], 0];
      const s0 = slot(a0);
      if (t < tOut + walk) { const u = ease((t - tOut) / walk); return [door[0] + (s0[0] - door[0]) * u, door[1] + (s0[1] - door[1]) * u - Math.abs(Math.sin(t * 9)) * 1, 1]; }
      if (t < d0) return [s0[0], s0[1], 1];
      let ang = a0, hop = 0;
      if (t < 36) { ang = a0 + Math.PI * 2 * (t - d0) / 10; hop = Math.abs(Math.sin(Math.PI * (t - d0) / 0.5)) * 2.5; }
      else if (t < 38) { ang = a0; hop = Math.max(0, Math.sin(Math.PI * (t - 36) / 1)) * 6; }
      else if (t < 42) { ang = a0; hop = Math.max(0, Math.sin(Math.PI * ((t - 38) * 1.4 - k / n * 1.6))) * 5; }
      else if (t < 47) { ang = a0 - Math.PI * 2 * (t - 42) / 5; hop = Math.abs(Math.sin(Math.PI * (t - 42) / 0.35)) * 2; }
      else if (t < tBack) { ang = a0; hop = -Math.max(0, Math.sin(Math.PI * (t - 47) / 1.5)) * 1.5; }
      else if (t < tBack + 3) { const u = ease((t - tBack) / 3); const s = slot(a0); return [s[0] + (door[0] - s[0]) * u, s[1] + (door[1] - s[1]) * u - Math.abs(Math.sin(t * 9)) * 1, 1]; }
      else return [door[0], door[1], t < tIn ? 1 : 0];
      const p = slot(ang); return [p[0], p[1] - hop, 1];
    };
    const vals = [], step = 0.125;
    for (let t = 0; t <= T + 1e-6; t += step) { const [x, y] = pos(t); vals.push((x - 4).toFixed(1) + ' ' + (y - 11).toFixed(1)); }
    const op = showAB(tOut, tIn);
    return '<g opacity="0">' + op + '<g><animateTransform attributeName="transform" type="translate" values="' + vals.join(';') + '" dur="' + T + 's" repeatCount="indefinite"/>' + flip2(spr(DANCE[0]), spr(DANCE[1]), 0.5, -k * 0.06) + '</g></g>';
  }
  // 정해진 시간에만 보이는 묶음
  const during = (a, b, inner) => '<g opacity="0">' + showAB(a, b) + inner + '</g>';

  // 마을 꾸미기 옵션 (extras2 가 넣어줘요): field 밭 보이기, crops 내 밭 작물, home 종 울려 다들 집에, party 화려한 파티
  const opt = () => Object.assign({ field: true, crops: null, home: false, party: false }, root.EB_VOPT || {});
  const FP = () => (root.EB_SPRITES && root.EB_SPRITES.FURNI_PAL) || {};
  function scene(Wpx) {
    const O = opt();
    const vh = IH - TOP, Hpx = vh * SC, vw = Math.min(IW, Math.ceil(Wpx / SC)), x0 = Math.round((IW - vw) / 2);
    let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const vis = (x) => x > x0 - 20 && x < x0 + vw + 20;
    const img = (f) => '<image href="bg-village-' + f + '.png" x="0" y="0" width="' + IW + '" height="' + IH + '" style="image-rendering:pixelated"/>';
    let s = '<svg class="scene hero village" viewBox="' + x0 + ' ' + TOP + ' ' + vw + ' ' + vh + '" width="' + Math.round(vw * SC) + '" height="' + Hpx + '" shape-rendering="crispEdges" aria-hidden="true">';
    s += '<defs><linearGradient id="vfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff" stop-opacity=".45"/><stop offset=".26" stop-color="#fff" stop-opacity=".92"/><stop offset=".34" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
      '<radialGradient id="vglow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb060" stop-opacity=".22"/><stop offset="1" stop-color="#ff9050" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="vsun"><stop offset="0" stop-color="#fff2c0" stop-opacity=".55"/><stop offset="1" stop-color="#ffb0a0" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="vstage"><stop offset="0" stop-color="#fff0b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffc070" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="vfront"><rect x="0" y="' + (D.plaza[1] - 6) + '" width="' + IW + '" height="60"/></clipPath>' +
      '<mask id="vmask" maskUnits="userSpaceOnUse" x="' + x0 + '" y="' + TOP + '" width="' + vw + '" height="' + vh + '"><rect x="' + x0 + '" y="' + TOP + '" width="' + vw + '" height="' + vh + '" fill="url(#vfade)"/></mask></defs>';
    s += '<g mask="url(#vmask)">' + img('sky');
    s += '<circle cx="' + D.sun[0] + '" cy="' + D.sun[1] + '" r="46" fill="url(#vsun)" shape-rendering="geometricPrecision"><animate attributeName="opacity" values="1;.8;1" dur="7s" repeatCount="indefinite"/></circle>';
    s += '<g>' + img('cloud') + '<animateTransform attributeName="transform" type="translate" values="-24 0;24 0;-24 0" dur="240s" repeatCount="indefinite"/></g>';
    const by = 38;
    s += '<g><animateMotion path="M' + (x0 - 20) + ' ' + by + ' C' + (x0 + vw * 0.3) + ' ' + (by - 14) + ' ' + (x0 + vw * 0.6) + ' ' + (by + 10) + ' ' + (x0 + vw + 20) + ' ' + (by - 6) + '" dur="' + Math.round(vw / 3) + 's" begin="-' + Math.round(vw / 9) + 's" repeatCount="indefinite"/><g transform="translate(-4 -6)"><g>' + spr(BALLOON) + '<animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="4s" repeatCount="indefinite"/></g></g></g>';
    s += img('land') + '</g>';
    // 성 창문 반짝
    const [kx, ky] = D.castle;
    for (let i = 0; i < 6; i++) { const x = kx - 22 + Math.round(rnd() * 44), y = ky + Math.round(rnd() * 22); s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#fff6c8" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="' + (1.6 + rnd() * 2).toFixed(1) + 's" begin="' + (rnd() * 3).toFixed(1) + 's" repeatCount="indefinite"/></rect>'; }
    // 창문마다 따뜻한 불빛이 번져요
    D.windows.forEach(([x, y], i) => { if (!vis(x)) return; s += '<circle cx="' + x + '" cy="' + y + '" r="6" fill="url(#vglow)" shape-rendering="geometricPrecision"><animate attributeName="opacity" values="1;.7;1;.85;1" dur="' + (2.4 + (i % 5) * 0.37).toFixed(2) + 's" repeatCount="indefinite"/></circle>'; });
    D.lamps.forEach(([x, y], i) => { if (!vis(x)) return; s += '<circle cx="' + x + '" cy="' + y + '" r="10" fill="url(#vglow)" shape-rendering="geometricPrecision"><animate attributeName="opacity" values="1;.8;1" dur="' + (3 + i * 0.4) + 's" repeatCount="indefinite"/></circle>'; });
    // 굴뚝 연기 (몽글몽글)
    D.chimneys.forEach(([x, y], i) => { if (!vis(x)) return; for (let j = 0; j < 3; j++) { const d = 5 + (i % 3), b = -(j * d / 3 + i * 0.7); s += '<rect x="' + x + '" y="' + y + '" width="2" height="2" fill="#f6eaf0" opacity="0"><animate attributeName="y" values="' + y + ';' + (y - 14) + '" dur="' + d + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="x" values="' + x + ';' + (x + 3) + ';' + (x + 7) + '" dur="' + d + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.55;.3;0" dur="' + d + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="width" values="2;3;4" dur="' + d + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="height" values="2;3;4" dur="' + d + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/></rect>'; } });
    // 풍차 날개
    const [mx, my] = D.windmill;
    if (vis(mx)) {
      let bl = '';
      for (let k = 0; k < 4; k++) bl += '<g transform="rotate(' + (k * 90) + ')"><rect x="-1" y="-24" width="2" height="23" fill="#7a5a3a"/><rect x="1" y="-24" width="5" height="18" fill="#fff4e4"/><rect x="1" y="-20" width="5" height="1" fill="#d8c0a0"/><rect x="1" y="-15" width="5" height="1" fill="#d8c0a0"/><rect x="1" y="-10" width="5" height="1" fill="#d8c0a0"/><rect x="3" y="-24" width="1" height="18" fill="#d8c0a0"/></g>';
      s += '<g transform="translate(' + mx + ' ' + (my + 2) + ')"><g shape-rendering="geometricPrecision">' + bl + '<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="11s" repeatCount="indefinite"/></g><rect x="-1" y="-1" width="3" height="3" fill="#e8507a"/></g>';
    }
    // 광장: 꼬마전구 줄 (등불 기둥 사이) + 알록달록 깃발 줄
    const [hx, ht] = D.hall;
    const L1 = D.lamps[0], L2 = D.lamps[1];
    { const n = 22, ax = L1[0], ay = L1[1] - 3, bx = L2[0], by2 = L2[1] - 3; let o = '<path d="M' + ax + ' ' + ay + ' Q' + hx + ' ' + (ay + 16) + ' ' + bx + ' ' + by2 + '" fill="none" stroke="#5a4a3a" stroke-width=".5" shape-rendering="geometricPrecision"/>';
      for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * hx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * (ay + 16) + t * t * by2; const c = ['#ffe08a', '#ff9ab8', '#a8e4ff', '#c8f0a0'][i % 4]; o += '<rect x="' + Math.round(x) + '" y="' + Math.round(y + 1) + '" width="1" height="1" fill="' + c + '"><animate attributeName="opacity" values="1;.35;1" dur="' + (1.2 + (i % 3) * 0.4) + 's" begin="' + (i * 0.13).toFixed(2) + 's" repeatCount="indefinite"/></rect>'; }
      s += o; }
    D.bunting.forEach(([px_, py_], side) => {
      const ex = hx + (side ? 26 : -26), ey = ht + 22, n = 7; let line = '';
      for (let i = 0; i < n; i++) { const t = i / n, x = px_ + (ex - px_) * t, y = py_ + (ey - py_) * t + Math.sin(t * Math.PI) * 5; const c = TPAL[(i + side) % TPAL.length]; line += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><polygon points="0,0 3,0 1.5,4" fill="' + c + '"><animateTransform attributeName="transform" type="rotate" values="-8 1.5 0;8 1.5 0;-8 1.5 0" dur="' + (1.4 + (i % 3) * 0.3) + 's" repeatCount="indefinite"/></polygon></g>'; }
      s += '<path d="M' + px_ + ' ' + py_ + ' Q' + ((px_ + ex) / 2) + ' ' + ((py_ + ey) / 2 + 7) + ' ' + ex + ' ' + ey + '" fill="none" stroke="#8a6a4a" stroke-width=".6" shape-rendering="geometricPrecision"/><g shape-rendering="geometricPrecision">' + line + '</g>';
    });
    // 시냇물 반짝임 + 오리
    const sy = (x) => { const i = Math.max(0, Math.min(D.river.length - 1, Math.round(x / 10))); return D.river[i]; };
    for (let i = 0; i < Math.round(vw / 12); i++) { const x = Math.round(x0 + rnd() * vw), y = sy(x) + Math.round((rnd() - 0.5) * 6); s += '<rect x="' + x + '" y="' + y + '" width="2" height="1" fill="#fff4e8" opacity="0"><animate attributeName="opacity" values="0;.9;0" dur="' + (1.5 + rnd() * 2).toFixed(1) + 's" begin="' + (rnd() * 3).toFixed(1) + 's" repeatCount="indefinite"/></rect>'; }
    [[x0 + vw * 0.22, 1], [x0 + vw * 0.22 + 9, 1], [x0 + vw * 0.22 + 15, 1], [x0 + vw * 0.74, -1]].forEach(([x, dir], i) => {
      x = Math.round(x); const y = sy(x) - 3; const small = i === 1 || i === 2;
      s += '<g transform="translate(' + x + ' ' + y + ')' + (small ? ' scale(.6)' : '') + '"><g><animateTransform attributeName="transform" type="translate" values="0 0;' + dir * 30 + ' 1;0 0" dur="40s" repeatCount="indefinite"/><g>' + spr(DUCK, dir < 0) + '<animateTransform attributeName="transform" type="translate" values="0 0;0 .6;0 0" dur="1.6s" begin="-' + i * 0.4 + 's" repeatCount="indefinite"/></g></g></g>';
    });
    // 길을 걷는 순무 (몇 마리)
    const py = (x) => { const i = Math.max(0, Math.min(D.street.length - 1, Math.round(x / 10))); return D.street[i] + 2; };
    const nW = Math.max(2, Math.round(vw / 260));
    for (let k = 0; k < (O.home ? 0 : nW); k++) {
      const dir = k % 2 ? -1 : 1, spd = 6 + rnd() * 3, dur = Math.round((vw + 40) / spd);
      const xs = []; for (let x = x0 - 20; x <= x0 + vw + 20; x += 30) xs.push(x); if (dir < 0) xs.reverse();
      s += '<g><animateMotion path="' + xs.map((x, i) => (i ? 'L' : 'M') + x + ' ' + (py(x) + 1)).join(' ') + '" dur="' + dur + 's" begin="-' + Math.round(rnd() * dur) + 's" repeatCount="indefinite"/><g transform="translate(-4 -11)">' + flip2(spr(WALK[0]), spr(WALK[1]), 0.5, -k * 0.2) + '</g></g>';
    }
    // ====== 밭 ======
    // 장터: 가판대마다 장사하는 순무 (손님 맞으며 들썩)
    D.stalls.forEach(([x, b], i) => { if (!vis(x) || O.home) return; s += '<g transform="translate(' + (x - 4) + ' ' + (b - 16) + ')"><g>' + spr(WALK[0]) + '<animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0;0 0" keyTimes="0;.15;.3;1" dur="' + (1.8 + i * 0.4) + 's" repeatCount="indefinite"/></g></g>'; });
    // 손님 순무: 가판대 앞에서 구경하다가 옆 가판대로
    if (D.stalls.length > 2 && vis(D.stalls[0][0]) && !O.home) { const a = D.stalls[0], c = D.stalls[2], y = a[1] - 9; s += '<g><animateTransform attributeName="transform" type="translate" values="' + (a[0] - 4) + ' ' + y + ';' + (a[0] - 4) + ' ' + y + ';' + (c[0] - 4) + ' ' + y + ';' + (c[0] - 4) + ' ' + y + ';' + (a[0] - 4) + ' ' + y + '" keyTimes="0;.3;.5;.8;1" dur="24s" repeatCount="indefinite"/>' + flip2(spr(WALK[0]), spr(WALK[1]), 0.5) + '</g>'; }
    // 빨랫줄: 알록달록 빨래가 바람에 살랑
    (D.laundry || []).forEach(([ax, ay, bx, byy], li) => { if (!vis(ax) && !vis(bx)) return; const mxl = (ax + bx) / 2, myl = (ay + byy) / 2 + Math.min(4, (bx - ax) / 4); s += '<path d="M' + ax + ' ' + ay + ' Q' + mxl + ' ' + (myl + 2) + ' ' + bx + ' ' + byy + '" fill="none" stroke="#8a7a6a" stroke-width=".5" shape-rendering="geometricPrecision"/>';
      const nc = Math.max(2, Math.min(5, Math.floor((bx - ax) / 3))); for (let i = 1; i <= nc; i++) { const t = i / (nc + 1), x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mxl + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * (myl + 2) + t * t * byy; const c = ['#ff9ab8', '#a8d8ff', '#fff4e0', '#ffe08a', '#c8f0a0'][(i + li) % 5]; s += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><rect x="-1.5" y="0" width="3" height="' + (3 + (i % 2)) + '" fill="' + c + '"><animateTransform attributeName="transform" type="skewX" values="-10;12;-10" dur="' + (1.6 + (i % 3) * 0.3) + 's" repeatCount="indefinite"/></rect></g>'; } });
    s += img('front');
    // 밭: 끄면 풀밭, 내 작물 모드면 빈 흙에 내 텃밭 작물을 심어요
    if (!O.field) s += img('meadow');
    else if (O.crops && O.crops.length) {
      s += img('soil');
      const pal = FP();
      const sprP2 = (rows) => { let o = ''; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.') continue; o += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + (pal[ch] || P[ch] || '#5aa848') + '"/>'; } }); return o; };
      D.cropspots.forEach(([x, y], i) => { if (!vis(x)) return; const rows = O.crops[i % O.crops.length]; if (!rows) return; s += '<g transform="translate(' + (x - 2) + ' ' + (y - 5) + ')">' + sprP2(rows) + '</g>'; });
    }
    // 순무 농부: 괭이질 (위아래로 콕콕)
    const [ta, tb] = D.field;
    const FARMER = ['.a.....a.', '.aa...aa.', '..CcccC..', '.ccccccc.', '.cfffffc.', '.cfkfkfc.', '.cpfffpc.', '..ccccc..', '.ccccccc.', '.cc.c.cc.', '..C...C..'];
    [[ta + 30, 0], [tb - 34, 1.1]].forEach(([fxp, b]) => { if (!vis(fxp) || !O.field || O.home) return; const fyp = py(fxp) + 12;
      s += '<g transform="translate(' + (fxp - 4) + ' ' + (fyp - 11) + ')">' + spr(FARMER) +
        '<g><rect x="9" y="3" width="1" height="7" fill="#8a6a4a"/><rect x="9" y="10" width="3" height="1" fill="#9a9aa8"/><animateTransform attributeName="transform" type="rotate" values="-30 9 9;20 9 9;-30 9 9" keyTimes="0;.3;1" dur="1.1s" begin="' + b + 's" repeatCount="indefinite"/></g>' +
        '<rect x="11" y="10" width="1" height="1" fill="#8a5a38" opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;.3;.6" dur="1.1s" begin="' + b + 's" repeatCount="indefinite"/><animate attributeName="y" values="10;7;10" keyTimes="0;.3;.6" dur="1.1s" begin="' + b + 's" repeatCount="indefinite"/></rect></g>'; });
    // 까마귀: 밭 위를 빙빙 → 허수아비 근처에 앉았다 날아가요
    const CROW = [['.kk.', 'kkkk', 'k..k'], ['k..k', 'kkkk', '.kk.']];
    for (let i = 0; i < (O.field ? 3 : 0); i++) { const c0 = ta + 30 + i * 30, cy0 = 100 + i * 3; s += '<g><animateMotion path="M' + c0 + ' ' + cy0 + ' a 26 7 0 1 1 1 0" dur="' + (6 + i) + 's" repeatCount="indefinite"/><g transform="translate(-2 -1)">' + flip2(spr(CROW[0]), spr(CROW[1]), 0.36) + '</g></g>'; }
    // 종탑의 종: 가끔 흔들흔들 (흔들 때 소리 물결)
    const [bx, byb] = D.bell;
    if (vis(bx)) s += '<g transform="translate(' + bx + ' ' + byb + ')"><g><animateTransform attributeName="transform" type="rotate" values="0;0;22;-22;18;-14;8;0;0" keyTimes="0;.6;.66;.72;.78;.84;.9;.95;1" dur="12s" repeatCount="indefinite"/><rect x="-.5" y="-1" width="1" height="2" fill="#5a4a3a"/><path d="M-3 7 L-2.5 2 Q0 -1 2.5 2 L3 7 Z" fill="#e8b84a" shape-rendering="geometricPrecision"/><rect x="-3" y="6" width="6" height="1" fill="#b8862a"/><rect x="-.5" y="7" width="1" height="1" fill="#8a6420"/></g>' +
      '<g opacity="0"><animate attributeName="opacity" values="0;0;.8;0;0" keyTimes="0;.65;.7;.85;1" dur="12s" repeatCount="indefinite"/><path d="M8 0 q3 4 0 8 M11 -1 q4 5 0 10 M-8 0 q-3 4 0 8 M-11 -1 q-4 5 0 10" stroke="#fff4c8" stroke-width=".6" fill="none" shape-rendering="geometricPrecision"/></g></g>';
    // 대장간: 화로 불빛이 일렁, 대장장이 순무가 망치질하면 불똥이 튀어요
    const [gx, gy] = D.forge, [nx, ny] = D.anvil;
    if (vis(gx)) {
      s += '<circle cx="' + gx + '" cy="' + gy + '" r="9" fill="url(#vglow)" shape-rendering="geometricPrecision"><animate attributeName="opacity" values="1;.6;1;.8;1" dur="1.3s" repeatCount="indefinite"/></circle>';
      if (!O.home) s += '<g transform="translate(' + (nx - 13) + ' ' + (ny - 7) + ')">' + spr(WALK[0]) + '<g><rect x="9" y="2" width="1" height="6" fill="#8a6a4a"/><rect x="8" y="1" width="3" height="2" fill="#5a5a6a"/><animateTransform attributeName="transform" type="rotate" values="-50 9 8;10 9 8;-50 9 8" keyTimes="0;.25;1" dur=".9s" repeatCount="indefinite"/></g></g>';
      for (let i = 0; i < (O.home ? 0 : 5); i++) { const dx = (i - 2) * 2; s += '<rect x="' + nx + '" y="' + ny + '" width="1" height="1" fill="#ffd060" opacity="0"><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.26;.5;1" dur=".9s" repeatCount="indefinite"/><animate attributeName="x" values="' + nx + ';' + nx + ';' + (nx + dx) + ';' + (nx + dx) + '" keyTimes="0;.25;.5;1" dur=".9s" repeatCount="indefinite"/><animate attributeName="y" values="' + ny + ';' + ny + ';' + (ny - 3 - (i % 2) * 2) + ';' + ny + '" keyTimes="0;.25;.5;1" dur=".9s" repeatCount="indefinite"/></rect>'; }
    }
    // 물레방아
    const [wx_, wy_] = D.wheel;
    if (vis(wx_)) {
      let sp = '<circle r="7" fill="none" stroke="#7a5030" stroke-width="1.4"/><circle r="2" fill="#5a3a24"/>';
      for (let k = 0; k < 8; k++) sp += '<g transform="rotate(' + k * 45 + ')"><rect x="-.5" y="-7" width="1" height="7" fill="#8a5a38"/><rect x="-1.5" y="-9" width="3" height="2" fill="#a87444"/></g>';
      s += '<g transform="translate(' + wx_ + ' ' + wy_ + ')"><g shape-rendering="geometricPrecision">' + sp + '<animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="8s" repeatCount="indefinite"/></g></g>';
      for (let i = 0; i < 4; i++) s += '<rect x="' + (wx_ - 4 + i * 2) + '" y="' + (wy_ + 6) + '" width="1" height="1" fill="#e8f4ff"><animate attributeName="y" values="' + (wy_ + 4) + ';' + (wy_ + 10) + '" dur=".7s" begin="' + (-i * 0.17) + 's" repeatCount="indefinite"/></rect>';
    }
    // 닭: 콕콕
    const [cpx, cpb] = D.coop;
    const HEN = ['.r..', 'wwy.', 'www.', '.y..'];
    [[cpx - 12, 0], [cpx + 8, 0.4], [cpx - 18, 0.9]].forEach(([x, b]) => { if (!vis(x)) return; s += '<g transform="translate(' + x + ' ' + (cpb - 4) + ')"><g>' + spr(HEN) + '<animateTransform attributeName="transform" type="translate" values="0 0;0 0;1 1;0 0" keyTimes="0;.6;.7;1" dur="1.4s" begin="' + b + 's" repeatCount="indefinite"/></g></g>'; });
    // 양 우리: 양 두 마리
    const [pa, pb] = D.pen;
    const SHEEP = ['.www..', 'wwwwkk', 'wwwwkk', '.k.k..'];
    [[pa + 4, 0], [pa + 12, 1.5]].forEach(([x, b]) => { if (!vis(x)) return; s += '<g transform="translate(' + x + ' ' + (cpb - 4) + ')"><g>' + spr(SHEEP) + '<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 1;0 1;0 0" keyTimes="0;.4;.5;.8;1" dur="5s" begin="' + b + 's" repeatCount="indefinite"/></g></g>'; });
    // ====== 광장 춤 ======
    const cxp = D.plaza[0], cyp = D.plaza[1], n = O.home ? 0 : (O.party ? 12 : 8);
    const doors = Array.from({ length: Math.max(1, n) }, () => D.doors[0]);
    // 화려한 파티: 불꽃놀이 + 광장 위 등불 줄
    if (O.party && !O.home) {
      let fw = '';
      for (let i = 0; i < 9; i++) {
        const fx = cxp - 150 + Math.round(rnd() * 300), fy = 26 + Math.round(rnd() * 22), d = 2.1 + (i % 3) * 0.35, b = -(i * 0.71).toFixed(2), c = TPAL[i % TPAL.length];
        fw += '<rect x="' + fx + '" y="' + (fy + 40) + '" width="1" height="2" fill="#fff4c8"><animate attributeName="y" values="' + (fy + 40) + ';' + fy + ';' + fy + '" keyTimes="0;.3;1" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.29;.3;1" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></rect>';
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r = 9 + (k % 2) * 3; fw += '<rect x="' + fx + '" y="' + fy + '" width="1" height="1" fill="' + (k % 3 ? c : '#ffffff') + '" opacity="0"><animate attributeName="x" values="' + fx + ';' + fx + ';' + (fx + Math.cos(a) * r).toFixed(1) + '" keyTimes="0;.3;1" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/><animate attributeName="y" values="' + fy + ';' + fy + ';' + (fy + Math.sin(a) * r + 4).toFixed(1) + '" keyTimes="0;.3;1" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.3;.4;1" dur="' + d + 's" begin="' + b + 's" repeatCount="indefinite"/></rect>'; }
      }
      s += during(24, 51, fw);
      let lan = '';
      for (let i = 0; i < 11; i++) { const t = i / 10, x = cxp - 60 + 120 * t, y = cyp - 38 + Math.sin(t * Math.PI) * 9; lan += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><rect x="-1" y="0" width="3" height="3" fill="' + ['#ff6f8e', '#ffd23f', '#7ad0ff', '#a8e48a'][i % 4] + '"/><rect x="0" y="1" width="1" height="1" fill="#fff8d0"><animate attributeName="opacity" values="1;.4;1" dur="' + (0.6 + (i % 3) * 0.2) + 's" repeatCount="indefinite"/></rect></g>'; }
      s += during(22, 52, '<path d="M' + (cxp - 60) + ' ' + (cyp - 38) + ' Q' + cxp + ' ' + (cyp - 20) + ' ' + (cxp + 60) + ' ' + (cyp - 38) + '" fill="none" stroke="#5a4a3a" stroke-width=".5" shape-rendering="geometricPrecision"/>' + lan);
    }
    if (n) s += during(24, 50, '<ellipse cx="' + cxp + '" cy="' + cyp + '" rx="44" ry="12" fill="url(#vstage)" shape-rendering="geometricPrecision"><animate attributeName="opacity" values=".7;1;.7" dur="1s" repeatCount="indefinite"/></ellipse>');
    // 뒤쪽 반 바퀴 순무는 동상 뒤로, 앞쪽은 앞으로 보이게: 동상을 춤 위에 그리고 받침대 아래는 비워요
    if (n) s += during(24, 50, '');
    s += '<g id="vdance">'; for (let k = 0; k < n; k++) s += dancer(k, n, doors[k], cxp, cyp); s += '</g>';
    // 광장 한가운데 금빛 순무 동상
    const sx = cxp - 6, sb = cyp - 1;
    // 받침대 (돌 두 단 + 금빛 명판)
    s += '<g><rect x="' + (sx - 1) + '" y="' + (sb - 3) + '" width="15" height="3" fill="#b8b0a8"/><rect x="' + (sx - 1) + '" y="' + (sb - 3) + '" width="15" height="1" fill="#d8d0c8"/><rect x="' + (sx + 10) + '" y="' + (sb - 2) + '" width="4" height="2" fill="#9a928a"/>' +
      '<rect x="' + sx + '" y="' + (sb - 9) + '" width="13" height="6" fill="#c8c0b8"/><rect x="' + sx + '" y="' + (sb - 9) + '" width="13" height="1" fill="#e8e0d8"/><rect x="' + (sx + 9) + '" y="' + (sb - 8) + '" width="4" height="5" fill="#a8a098"/><rect x="' + (sx + 3) + '" y="' + (sb - 7) + '" width="5" height="2" fill="#ffd23f"/><rect x="' + (sx + 4) + '" y="' + (sb - 6) + '" width="3" height="1" fill="#c8942a"/>' +
      '<g transform="translate(' + (cxp - 4) + ' ' + (sb - 9 - 11) + ')">' + sprP(WALK[0], GOLD) + '</g>' +
      '<rect x="' + (cxp - 2) + '" y="' + (sb - 17) + '" width="1" height="1" fill="#ffffff"><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.1;.2;1" dur="3s" repeatCount="indefinite"/></rect>' +
      '<rect x="' + (cxp + 2) + '" y="' + (sb - 12) + '" width="1" height="1" fill="#ffffff"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.5;.6;.7" dur="3s" repeatCount="indefinite"/></rect></g>';
    // 앞쪽 반 바퀴의 순무는 동상보다 앞에 보이도록 한 번 더 (동상 아래쪽 가림 방지)
    s += '<use href="#vdance" clip-path="url(#vfront)"/>';
    // 음표가 둥실둥실
    let notes = '';
    for (let i = 0; i < 7; i++) { const x = cxp - 34 + i * 11, d = 2.2 + (i % 3) * 0.4, b = -(i * 0.37); notes += '<g><animateTransform attributeName="transform" type="translate" values="' + x + ' ' + (cyp - 8) + ';' + (x + (i % 2 ? 4 : -4)) + ' ' + (cyp - 30) + '" dur="' + d + 's" begin="' + b.toFixed(2) + 's" repeatCount="indefinite"/><g>' + spr(NOTE).replace(/#2b2622/g, ['#e8507a', '#8a4cc0', '#2e6ac0', '#d88a20'][i % 4]) + '<animate attributeName="opacity" values="0;1;1;0" dur="' + d + 's" begin="' + b.toFixed(2) + 's" repeatCount="indefinite"/></g></g>'; }
    if (n) s += during(26, 47, notes);
    // 마지막 인사 때 하트 꽃가루
    let conf = '';
    for (let i = 0; i < 26; i++) { const x = cxp - 46 + Math.round(rnd() * 92), d = 2.4 + rnd() * 1.4, b = -(rnd() * d), c = TPAL[i % TPAL.length]; conf += i % 3 ? '<rect x="' + x + '" y="' + (cyp - 44) + '" width="1" height="1" fill="' + c + '"><animate attributeName="y" values="' + (cyp - 44) + ';' + (cyp + 4) + '" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="x" values="' + x + ';' + (x + 4) + ';' + x + '" dur="' + (d / 2).toFixed(1) + 's" repeatCount="indefinite"/></rect>' : '<g><animateTransform attributeName="transform" type="translate" values="' + x + ' ' + (cyp - 44) + ';' + (x + 3) + ' ' + (cyp + 2) + '" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/>' + spr(HEART) + '</g>'; }
    if (n) { s += during(44.5, 51, conf); if (O.party) s += during(46, 51, conf.replace(/cyp/g, '')); }
    // 나비, 파랑새, 반딧불이, 꽃잎
    for (let i = 0; i < Math.round(vw / 200); i++) {
      const x = Math.round(x0 + rnd() * vw), y = 116 + Math.round(rnd() * 22), c = ['#ff6f8e', '#ffd23f', '#c9a6ff', '#7ad0ff'][i % 4];
      const fr = (rows) => { let o = ''; rows.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) { if (r[xx] === '.') continue; o += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1" fill="' + (r[xx] === 'r' ? c : '#2b2622') + '"/>'; } }); return o; };
      s += '<g><animateMotion path="M' + x + ' ' + y + ' q 14 -10 28 0 t 28 0 q -10 12 -28 4 t -28 -4" dur="' + (9 + rnd() * 5).toFixed(1) + 's" repeatCount="indefinite"/>' + flip2(fr(['r.r', '.k.', 'r.r']), fr(['...', 'rkr', '...']), 0.3) + '</g>';
    }
    for (let i = 0; i < 2; i++) { const y = 30 + i * 14, dur = Math.round(vw / 14); s += '<g><animateMotion path="M' + (x0 + vw + 10) + ' ' + y + ' q ' + (-vw / 4) + ' -8 ' + (-vw / 2) + ' 0 t ' + (-vw / 2 - 20) + ' 0" dur="' + dur + 's" begin="-' + (i * dur / 2) + 's" repeatCount="indefinite"/>' + flip2(spr(BIRD[0]), spr(BIRD[1]), 0.4) + '</g>'; }
    for (let i = 0; i < Math.round(vw / 26); i++) { const x = Math.round(x0 + rnd() * vw), y = 96 + Math.round(rnd() * 44), d = 3 + rnd() * 4; s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#fff0a0" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="' + d.toFixed(1) + 's" begin="' + (-rnd() * d).toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="y" values="' + y + ';' + (y - 5) + ';' + y + '" dur="' + (d * 1.5).toFixed(1) + 's" repeatCount="indefinite"/></rect>'; }
    for (let i = 0; i < Math.round(vw / 45); i++) { const x = Math.round(x0 + rnd() * vw), d = 11 + rnd() * 8, b = -rnd() * d, c = ['#ffc8dc', '#fff0f6', '#ffd6a8'][i % 3]; s += '<rect x="' + x + '" y="' + TOP + '" width="1" height="1" fill="' + c + '" opacity=".9"><animate attributeName="y" from="' + (TOP + 10) + '" to="' + IH + '" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/><animate attributeName="x" values="' + x + ';' + (x - 14) + ';' + (x - 30) + '" dur="' + d.toFixed(1) + 's" begin="' + b.toFixed(1) + 's" repeatCount="indefinite"/></rect>'; }
    return s + '</svg>';
  }
  HERO.village = scene;
  root.EB_VILLAGE_T = T;
})(typeof window !== 'undefined' ? window : globalThis);
