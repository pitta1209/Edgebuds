// Edgebuds — 시작 파일 (설치 파일에만 들어 있어요)
// 1.21부터 창·트레이·컴퓨터 연동 코드는 app/shell/shell.js 에 있어요.
// app 폴더는 자동 업데이트로 바뀌니까, 이 파일을 새로 설치한 뒤로는 main 쪽 기능도 재설치 없이 업데이트돼요.
// 받은 shell 이 두 번 연속 제대로 못 켜지면 그 버전의 shell 은 건너뛰고 설치 파일에 든 shell 을 써요.
const { app } = require('electron');
const path = require('path');
const fs = require('fs');
const updater = require('./updater');

global.EB_INSTALL_DIR = __dirname;
const BUNDLED_SHELL = path.join(__dirname, 'app', 'shell', 'shell.js');

function readFlag(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }

function pickShell() {
  try {
    const cur = updater.currentAppDir();
    const cand = path.join(cur.dir, 'shell', 'shell.js');
    if (path.resolve(cand) === path.resolve(BUNDLED_SHELL) || !fs.existsSync(cand)) return BUNDLED_SHELL;
    const flagFile = path.join(app.getPath('userData'), 'shell-boot.json');
    const f = readFlag(flagFile) || {};
    if ((f.bad || []).includes(cur.version)) return BUNDLED_SHELL;
    const tries = f.version === cur.version && !f.ok ? (f.tries || 0) : 0;
    if (tries >= 2) {
      f.bad = (f.bad || []).concat(cur.version).slice(-5);
      fs.writeFileSync(flagFile, JSON.stringify(f));
      return BUNDLED_SHELL;
    }
    fs.mkdirSync(path.dirname(flagFile), { recursive: true });
    fs.writeFileSync(flagFile, JSON.stringify({ version: cur.version, tries: tries + 1, ok: false, bad: f.bad || [] }));
    global.EB_SHELL_FLAG = flagFile;
    return cand;
  } catch (e) { return BUNDLED_SHELL; }
}

global.EB_SHELL_FILE = pickShell();
try {
  require(global.EB_SHELL_FILE);
} catch (e) {
  console.error('[edgebuds] shell 실패', e);
  if (global.EB_SHELL_FILE !== BUNDLED_SHELL) { app.relaunch(); app.exit(0); } else throw e;
}
