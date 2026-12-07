// 자동 업데이트: 캐릭터·채팅·게임 화면(app 폴더)을 GitHub에서 받아와 바꿔 끼워요.
// - update-config.json 의 base 주소에서 version.json 을 읽어요
// - 더 새 버전이면 파일을 모두 받고, 각 파일의 SHA-256 이 version.json 과 같은지 확인해요
// - 하나라도 다르거나 실패하면 아무것도 바꾸지 않아요 (지금 버전 그대로)
// - 받은 버전은 사용자 폴더에 저장되고, 다음 실행부터 또는 '지금 적용'을 누르면 쓰여요
// 설치 파일(main.js, preload.js)은 여기서 바뀌지 않아요. 그 부분이 바뀌면 새 설치 파일이 필요해요.
const { app, net } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const SHELL_VERSION = 1;   // main.js / preload.js 기능 단계. version.json 의 shell 값이 더 크면 받지 않아요.
const BUNDLED = path.join(__dirname, 'app');

function readJSON(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } }
function cmp(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}
const liveRoot = () => path.join(app.getPath('userData'), 'app-live');
const pointer = () => path.join(liveRoot(), 'current.json');

function config() {
  const c = readJSON(path.join(__dirname, 'update-config.json')) || {};
  const base = String(process.env.EB_UPDATE_BASE || c.base || '');
  const okUrl = /^https:\/\//.test(base) || /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(base);   // 테스트용 로컬 주소만 http 허용
  if (!okUrl || base.includes("YOUR_GITHUB_NAME")) return null;
  return { base: base.endsWith('/') ? base : base + '/', everyMin: Math.max(10, c.checkEveryMinutes || 30) };
}

// 지금 쓸 app 폴더: 받아둔 것이 더 새것이고 멀쩡하면 그것, 아니면 설치 파일에 들어있던 것
function currentAppDir() {
  const bundled = readJSON(path.join(BUNDLED, 'version.json')) || { version: '0.0.0' };
  const ptr = readJSON(pointer());
  if (ptr && ptr.dir && ptr.version && cmp(ptr.version, bundled.version) > 0) {
    const dir = path.join(liveRoot(), ptr.dir);
    if (fs.existsSync(path.join(dir, 'overlay.html'))) return { dir, version: ptr.version };
  }
  return { dir: BUNDLED, version: bundled.version };
}

async function fetchBuf(url) {
  const res = await net.fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
  return Buffer.from(await res.arrayBuffer());
}

let busy = false;
// onReady(version) 은 새 버전을 다 받았을 때, onShellNeeded(version) 은 새 설치 파일이 필요할 때 불려요
async function check({ onReady, onShellNeeded, onLog } = {}) {
  const cfg = config();
  if (!cfg || busy) return { skipped: true };
  busy = true;
  const log = onLog || (() => {});
  try {
    const cur = currentAppDir();
    const man = JSON.parse((await fetchBuf(cfg.base + 'version.json?t=' + Date.now())).toString('utf8'));
    if (!man || !man.version || !man.files) throw new Error('version.json 형식이 이상해요');
    if (cmp(man.version, cur.version) <= 0) return { latest: true, version: cur.version };
    if ((man.shell || 1) > SHELL_VERSION) { onShellNeeded && onShellNeeded(man.version); return { shellNeeded: true }; }
    const ptr = readJSON(pointer());
    if (ptr && ptr.version === man.version) { onReady && onReady(man.version); return { ready: true }; }

    const dirName = 'v' + man.version.replace(/[^0-9.]/g, '');
    const tmp = path.join(liveRoot(), dirName + '.tmp');
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const [rel, hash] of Object.entries(man.files)) {
      // 폴더 밖으로 나가는 경로는 거부
      const clean = path.normalize(rel);
      if (clean.startsWith('..') || path.isAbsolute(clean)) throw new Error('잘못된 파일 경로: ' + rel);
      const buf = await fetchBuf(cfg.base + rel.split(path.sep).join('/') + '?v=' + man.version);
      const got = crypto.createHash('sha256').update(buf).digest('hex');
      if (got !== hash) throw new Error('파일 확인 실패: ' + rel);
      const out = path.join(tmp, clean);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
    }
    fs.writeFileSync(path.join(tmp, 'version.json'), JSON.stringify(man));
    const final = path.join(liveRoot(), dirName);
    fs.rmSync(final, { recursive: true, force: true });
    fs.renameSync(tmp, final);
    fs.writeFileSync(pointer(), JSON.stringify({ version: man.version, dir: dirName }));
    // 오래된 버전 정리 (지금 것과 직전 것만 남김)
    try {
      const keep = new Set([dirName, path.basename(cur.dir)]);
      for (const d of fs.readdirSync(liveRoot())) if (/^v[\d.]+$/.test(d) && !keep.has(d)) fs.rmSync(path.join(liveRoot(), d), { recursive: true, force: true });
    } catch (e) {}
    log('업데이트 받음: ' + man.version);
    onReady && onReady(man.version);
    return { ready: true, version: man.version };
  } catch (e) {
    log('업데이트 확인 실패: ' + (e && e.message));
    return { error: e && e.message };
  } finally { busy = false; }
}

// 받은 버전이 화면을 못 띄우면 설치 파일 버전으로 되돌리기
function rollback() { try { fs.rmSync(pointer(), { force: true }); } catch (e) {} }

module.exports = { check, currentAppDir, rollback, config, SHELL_VERSION };
