// Edgebuds — 메인 프로세스
// 투명하고 항상 위에 떠 있는 창 하나가 작업 영역 전체를 덮고,
// 캐릭터·패널이 없는 곳의 클릭은 아래 창으로 그대로 넘깁니다.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, powerMonitor, shell, clipboard } = require('electron');
const path = require('path');
const updater = require('./updater');

if (!app.requestSingleInstanceLock()) { app.quit(); }
// Windows 일부 그래픽 드라이버는 투명 창을 아예 안 그려서 캐릭터가 안 보여요. Windows 에서는 GPU 가속을 꺼요.
if (process.platform === 'win32' && !process.env.EB_GPU) app.disableHardwareAcceleration();

// 인스타 DM, 문자 같은 바깥 링크는 기본 브라우저나 앱으로만 열어요
const EXTERNAL_OK = /^(https:\/\/(ig\.me|www\.instagram\.com|instagram\.com)\/|sms:|mailto:)/i;
function openOutside(url) { if (typeof url === 'string' && EXTERNAL_OK.test(url) && url.length < 2000) shell.openExternal(url); }

let win = null;
let tray = null;
let quiet = false;
let ignoring = true;
let loaded = null;        // 지금 띄운 app 폴더 { dir, version }
let okTimer = null;
let pendingVersion = null;

function workArea() { return screen.getPrimaryDisplay().workArea; }

function createWindow() {
  const b = workArea();
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    acceptFirstMouse: true,   // 창이 앞에 없어도 첫 클릭이 바로 먹혀요 (쓰던 앱을 멈추지 않아도 돼요)
    backgroundColor: '#00000000',
    title: 'Edgebuds',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); openOutside(url); } });
  if (process.platform === 'darwin') {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }
  win.setIgnoreMouseEvents(true, { forward: true });
  loadApp();
  win.webContents.on('did-fail-load', () => { if (loaded && !loaded.bundled) { updater.rollback(); loadApp(); } });
  win.on('closed', () => { win = null; });
}

// app 폴더 띄우기. 받은 새 버전이 20초 안에 정상 신호를 안 보내면 설치 버전으로 되돌려요.
function loadApp() {
  const cur = updater.currentAppDir();
  loaded = { dir: cur.dir, version: cur.version, bundled: cur.dir === path.join(__dirname, 'app') };
  clearTimeout(okTimer);
  if (!loaded.bundled) okTimer = setTimeout(() => { updater.rollback(); loadApp(); }, 20000);
  console.log('[edgebuds] app ' + cur.version + ' from ' + (loaded.bundled ? 'installer' : cur.dir));
  win.loadFile(path.join(cur.dir, 'overlay.html'));
}

function checkUpdate(manual) {
  updater.check({
    onReady: (v) => { pendingVersion = v; send('update', { state: 'ready', version: v }); if (tray) tray.setContextMenu(buildTrayMenu()); },
    onShellNeeded: (v) => send('update', { state: 'shell', version: v })
  }).then((r) => {
    if (!manual) return;
    if (r && r.skipped) send('update', { state: 'off' });
    else if (r && r.latest) send('update', { state: 'latest', version: r.version });
    else if (r && r.error) send('update', { state: 'error', message: r.error });
  });
}

function send(ch, ...args) { if (win && !win.isDestroyed()) win.webContents.send(ch, ...args); }

function buildTrayMenu() {
  const visible = win && win.isVisible();
  return Menu.buildFromTemplate([
    { label: '채팅 열기', click: () => { if (win) { win.show(); send('toggle-panel', true); } } },
    { label: '조용 모드', type: 'checkbox', checked: quiet, click: (item) => { quiet = item.checked; send('quiet', quiet); } },
    { label: visible ? '캐릭터 숨기기' : '캐릭터 보이기', click: () => { if (!win) return; if (win.isVisible()) win.hide(); else win.showInactive(); tray.setContextMenu(buildTrayMenu()); } },
    { type: 'separator' },
    pendingVersion
      ? { label: '새 버전 ' + pendingVersion + ' 적용', click: () => applyUpdate() }
      : { label: '업데이트 확인 (지금 ' + (loaded ? loaded.version : '') + ')', click: () => checkUpdate(true) },
    { type: 'separator' },
    { label: 'Edgebuds 종료', click: () => app.quit() }
  ]);
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png')).resize({ width: 18, height: 18 });
  tray = new Tray(icon);
  tray.setToolTip('Edgebuds');
  tray.setContextMenu(buildTrayMenu());
  if (process.platform === 'win32') {
    tray.on('click', () => { if (win) { win.show(); send('toggle-panel'); } });
  }
}

if (process.platform === 'win32') app.setAppUserModelId('io.edgebuds.app');   // 윈도우 알림에 앱 이름이 나오게
app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) app.dock.hide();
  createWindow();
  createTray();

  const fit = () => { if (win) win.setBounds(workArea()); };
  screen.on('display-metrics-changed', fit);
  screen.on('display-added', fit);
  screen.on('display-removed', fit);

  // 15초마다 시스템 유휴 시간을 알려줘서 '자리 비움'을 자동으로 표시
  setInterval(() => send('idle', powerMonitor.getSystemIdleTime()), 15000);
  // 업데이트: 켜고 8초 뒤, 그다음 일정 간격으로 확인
  const cfg = updater.config();
  setTimeout(() => checkUpdate(false), 8000);
  if (cfg) setInterval(() => checkUpdate(false), cfg.everyMin * 60000);
  powerMonitor.on('lock-screen', () => send('idle', 9999));
  powerMonitor.on('unlock-screen', () => send('idle', 0));
});

app.on('second-instance', () => { if (win) { win.show(); send('toggle-panel', true); } });
app.on('window-all-closed', () => app.quit());

ipcMain.on('mouse', (_e, ignore) => {
  if (!win || ignore === ignoring) return;
  ignoring = ignore;
  win.setIgnoreMouseEvents(ignore, { forward: true });
});

// 키보드를 쓰던 앱에 돌려줘요: 맥은 잠깐 숨겼다가 포커스 없이 다시 보여주고, 윈도우는 창 포커스만 내려놔요
ipcMain.on('unfocus', () => {
  if (!win || !win.isFocused()) return;
  if (process.platform === 'darwin') {
    app.hide();
    setTimeout(() => {
      if (!win) return;
      win.showInactive();
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    }, 30);
  } else win.blur();
});
ipcMain.on('focus', () => {
  if (!win) return;
  if (process.platform === 'darwin') app.focus({ steal: true });
  win.focus();
});

function applyUpdate() {
  if (!win) return;
  pendingVersion = null;
  loadApp();
  if (tray) tray.setContextMenu(buildTrayMenu());
}
ipcMain.on('apply-update', applyUpdate);
// 안 읽은 채팅: 트레이 아이콘에 빨간 점 (맥은 숫자도)
let unreadN = -1;
ipcMain.on('unread', (_e, n) => {
  n = Math.max(0, Math.min(999, n | 0));
  if (!tray || n === unreadN) return;
  unreadN = n;
  try {
    const f = n > 0 ? 'tray-dot.png' : 'tray.png';
    tray.setImage(nativeImage.createFromPath(path.join(__dirname, 'assets', f)).resize({ width: 18, height: 18 }));
    if (process.platform === 'darwin') tray.setTitle(n > 0 ? ' ' + (n > 99 ? '99+' : n) : '');
    tray.setToolTip(n > 0 ? 'Edgebuds · 안 읽은 채팅 ' + n + '개' : 'Edgebuds');
  } catch (e) { /* 무시 */ }
});
ipcMain.on('open-external', (_e, url) => openOutside(url));
ipcMain.on('copy-text', (_e, t) => { if (typeof t === 'string' && t.length < 2000) clipboard.writeText(t); });
ipcMain.on('check-update', () => checkUpdate(true));
ipcMain.on('app-ok', () => { clearTimeout(okTimer); console.log('[edgebuds] app ok'); if (tray) tray.setContextMenu(buildTrayMenu()); });
ipcMain.handle('app-version', () => (loaded ? loaded.version : ''));

ipcMain.on('quiet-state', (_e, v) => {
  quiet = !!v;
  if (tray) tray.setContextMenu(buildTrayMenu());
});
