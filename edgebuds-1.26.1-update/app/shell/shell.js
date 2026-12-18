// Edgebuds — 메인 프로세스 (1.21부터 app 폴더 안에 있어서 자동 업데이트로 바뀌어요)
// 투명하고 항상 위에 떠 있는 창 하나가 한 모니터의 작업 영역 전체를 덮고,
// 캐릭터·패널이 없는 곳의 클릭은 아래 창으로 그대로 넘깁니다.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, powerMonitor, shell, clipboard,
  globalShortcut, Notification, systemPreferences, desktopCapturer, session } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const INSTALL = global.EB_INSTALL_DIR || path.join(__dirname, '..', '..');
const updater = require(path.join(INSTALL, 'updater'));
const SHELL_DIR = __dirname;
const SHELL_VER = 2;   // 이 shell 이 주는 기능 단계 (렌더러가 eb.shell 로 확인)

if (!app.requestSingleInstanceLock()) { app.quit(); }
if (process.platform === 'win32' && !process.env.EB_GPU) app.disableHardwareAcceleration();
const MAC = process.platform === 'darwin', WIN = process.platform === 'win32';

const EXTERNAL_OK = /^(https:\/\/(ig\.me|www\.instagram\.com|instagram\.com)\/|sms:|mailto:|x-apple\.systempreferences:|ms-settings:)/i;
function openOutside(url) { if (typeof url === 'string' && EXTERNAL_OK.test(url) && url.length < 2000) shell.openExternal(url); }

let win = null;
let tray = null;
let quiet = false;
let ignoring = true;
let loaded = null;
let okTimer = null;
let pendingVersion = null;

// ---------- 설정 (컴퓨터 연동) ----------
const DESK_FILE = () => path.join(app.getPath('userData'), 'desk.json');
const DESK_DEF = { hotkey: true, fullTop: true, hideShare: false, present: true, ledge: true, ytQuiet: true, ytShow: false, music: false, displayId: null };
let desk = Object.assign({}, DESK_DEF);
try { Object.assign(desk, JSON.parse(fs.readFileSync(DESK_FILE(), 'utf8'))); } catch (e) { /* 처음 */ }
// 1.21.1: '화면 공유에 안 보이게'가 스크린샷까지 막아서 기본값을 꺼요 (직접 켠 사람만 유지)
if (!desk.v2) { if (!desk.hideShareSetByUser) desk.hideShare = false; desk.v2 = true; try { fs.writeFileSync(DESK_FILE(), JSON.stringify(desk)); } catch (e) { /* 무시 */ } }
function saveDesk() { try { fs.writeFileSync(DESK_FILE(), JSON.stringify(desk)); } catch (e) { /* 무시 */ } }

// ---------- 모니터 ----------
function curDisplay() {
  const all = screen.getAllDisplays();
  return all.find((d) => d.id === desk.displayId) || screen.getPrimaryDisplay();
}
function workArea() { return curDisplay().workArea; }
function neighbors() {
  const c = curDisplay().bounds, all = screen.getAllDisplays();
  const vOver = (d) => d.bounds.y < c.y + c.height && d.bounds.y + d.bounds.height > c.y;
  const pick = (dir) => all.filter((d) => d.id !== curDisplay().id && vOver(d) && (dir > 0 ? d.bounds.x >= c.x + c.width - 8 : d.bounds.x + d.bounds.width <= c.x + 8))
    .sort((a, b) => (dir > 0 ? a.bounds.x - b.bounds.x : b.bounds.x - a.bounds.x))[0] || null;
  return { left: pick(-1), right: pick(1), count: all.length };
}
function sendDisplays() { const n = neighbors(); send('displays', { left: !!n.left, right: !!n.right, count: n.count, id: curDisplay().id }); }
function moveTo(d, dir) {
  if (!d || !win) return;
  desk.displayId = d.id; saveDesk();
  win.setBounds(d.workArea);
  send('moved', dir || 0);
  sendDisplays();
  if (tray) tray.setContextMenu(buildTrayMenu());
}

// ---------- 창 ----------
function contentProtect() {
  if (!win) return;
  // Windows 10 2004(빌드 19041) 아래에서는 캡처에서 빼는 대신 검은 사각형이 돼서 켜지 않아요
  const okOS = MAC || (WIN && +String(os.release()).split('.')[2] >= 19041);
  try { win.setContentProtection(!!(desk.hideShare && okOS) || sharing); } catch (e) { /* 무시 */ }
}
let sharing = false;

function createWindow() {
  const b = workArea();
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false,
    fullscreenable: false, hasShadow: false, skipTaskbar: true, alwaysOnTop: true, acceptFirstMouse: true,
    backgroundColor: '#00000000', title: 'Edgebuds',
    webPreferences: { preload: path.join(SHELL_DIR, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); openOutside(url); } });
  if (MAC) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  contentProtect();
  loadApp();
  win.webContents.on('did-fail-load', () => { if (loaded && !loaded.bundled) { updater.rollback(); loadApp(); } });
  win.on('closed', () => { win = null; });
}

function loadApp() {
  const cur = updater.currentAppDir();
  loaded = { dir: cur.dir, version: cur.version, bundled: cur.dir === path.join(INSTALL, 'app') };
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
  const all = screen.getAllDisplays();
  const items = [
    { label: '채팅 열기  (' + (MAC ? '⌘' : 'Ctrl') + '+Shift+E)', click: () => openPanel() },
    { label: '🐟 어항 바로 가기', click: () => { if (!win) return; if (!win.isVisible()) { userHidden = false; win.showInactive(); } send('toggle-panel', 'aqua'); } },
    { label: '조용 모드', type: 'checkbox', checked: quiet, click: (item) => { quiet = item.checked; send('quiet', quiet); } },
    { label: visible ? '캐릭터 숨기기' : '캐릭터 보이기', click: () => { if (!win) return; if (win.isVisible()) { userHidden = true; win.hide(); } else { userHidden = false; win.showInactive(); } tray.setContextMenu(buildTrayMenu()); } }
  ];
  if (all.length > 1) {
    items.push({ label: '모니터 옮기기', submenu: all.map((d, i) => ({ label: '모니터 ' + (i + 1) + ' (' + d.size.width + '×' + d.size.height + ')' + (d.id === curDisplay().id ? '  ✓' : ''), click: () => moveTo(d, 0) })) });
  }
  items.push({ type: 'separator' },
    pendingVersion
      ? { label: '새 버전 ' + pendingVersion + ' 적용', click: () => applyUpdate() }
      : { label: '업데이트 확인 (지금 ' + (loaded ? loaded.version : '') + ')', click: () => checkUpdate(true) },
    { type: 'separator' },
    { label: 'Edgebuds 종료', click: () => app.quit() });
  return Menu.buildFromTemplate(items);
}

function trayBase() { return nativeImage.createFromPath(path.join(INSTALL, 'assets', 'tray.png')).resize({ width: 18, height: 18 }); }
function createTray() {
  tray = new Tray(trayBase());
  tray.setToolTip('Edgebuds');
  tray.setContextMenu(buildTrayMenu());
  if (WIN) tray.on('click', () => openPanel());
}

function openPanel() {
  if (!win) return;
  if (!win.isVisible()) { userHidden = false; win.showInactive(); }
  send('toggle-panel', true);
}

// ---------- 전역 단축키 ----------
const HOTKEY = 'CommandOrControl+Shift+E';
function applyHotkey() {
  try { globalShortcut.unregister(HOTKEY); } catch (e) { /* 무시 */ }
  if (!desk.hotkey) return true;
  try {
    return globalShortcut.register(HOTKEY, () => {
      if (!win) return;
      if (!win.isVisible()) { userHidden = false; win.showInactive(); }
      send('hotkey');
      if (MAC) app.focus({ steal: true });
      win.focus();
    });
  } catch (e) { return false; }
}

// ---------- 트레이 숫자 (Windows 는 아이콘에 직접 그려요) ----------
const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000' };
function trayWithNumber(n) {
  const base = nativeImage.createFromPath(path.join(INSTALL, 'assets', 'tray.png')).resize({ width: 32, height: 32 });
  const S = 32, buf = Buffer.from(base.toBitmap());   // BGRA
  const px = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = 255; };
  const txt = n > 99 ? '99' : String(n);
  const sc = 2, cw = 3 * sc + 1, tw = txt.length * cw + 3, th = 5 * sc + 4;
  const x0 = S - tw, y0 = 0;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const cx = Math.min(x, tw - 1 - x), cy = Math.min(y, th - 1 - y);
    if (cx + cy < 2 && cx < 2 && cy < 2 && cx + cy < 1) continue;
    px(x0 + x, y0 + y, 230, 40, 50);
  }
  [...txt].forEach((ch, k) => {
    const m = DIG[ch]; if (!m) return;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (m[r * 3 + c] === '1') for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) px(x0 + 2 + k * cw + c * sc + a, y0 + 2 + r * sc + b, 255, 255, 255);
  });
  return nativeImage.createFromBitmap(buf, { width: S, height: S });
}

// ---------- 맨 앞 창 읽기 (창 위 캐릭터 · 유튜브 · 발표 · 전체화면 · 음악) ----------
const dbg = { started: 0, err: '', lines: 0, last: null, reason: '', exit: null };
let front = null, poller = null, pollBuf = '', lastFrontAt = 0, userHidden = false, autoHidden = false;
const needFront = () => desk.ledge || desk.ytQuiet || desk.ytShow || desk.present || !desk.fullTop || desk.music;
function accessOK() { return !MAC || systemPreferences.isTrustedAccessibilityClient(false); }
const MAC_JXA = `
ObjC.import('Foundation');
function out(o){ $.NSFileHandle.fileHandleWithStandardOutput.writeData($.NSString.alloc.initWithUTF8String(JSON.stringify(o)+"\\n").dataUsingEncoding($.NSUTF8StringEncoding)); }
var se = Application('System Events'); var k = 0;
while (true) {
  var o = {};
  try {
    var p = se.processes.whose({ frontmost: true })[0]; o.app = p.name();
    try { var w = p.windows[0]; o.title = w.name(); var pos = w.position(), sz = w.size(); o.x = pos[0]; o.y = pos[1]; o.w = sz[0]; o.h = sz[1]; } catch (e) {}
  } catch (e) { o.err = String(e).slice(0, 80); }
  if (MUSIC && k % 8 === 0) {
    o.music = '';
    ['Spotify', 'Music'].forEach(function (n) {
      try { if (!o.music && se.processes.whose({ name: n }).length) { var a = Application(n); if (a.playerState() === 'playing') { var t = a.currentTrack(); o.music = t.name() + ' - ' + t.artist(); } } } catch (e) {}
    });
  }
  out(o); k++; delay(1);
}`;
const WIN_PS = `
$ErrorActionPreference='SilentlyContinue'
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class EBW {
 [StructLayout(LayoutKind.Sequential)] public struct R { public int L; public int T; public int Rr; public int B; }
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
 [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out R r, int s);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
}
"@
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$k=0
while($true){
 $h=[EBW]::GetForegroundWindow(); $sb=New-Object Text.StringBuilder 512; [void][EBW]::GetWindowText($h,$sb,512)
 $r=New-Object EBW+R; if([EBW]::DwmGetWindowAttribute($h,9,[ref]$r,16) -ne 0){ [void][EBW]::GetWindowRect($h,[ref]$r) }
 $pp=[uint32]0; [void][EBW]::GetWindowThreadProcessId($h,[ref]$pp); $pn=''; try{ $pn=(Get-Process -Id $pp).ProcessName }catch{}
 $o=@{app=$pn;title=$sb.ToString();x=$r.L;y=$r.T;w=($r.Rr-$r.L);h=($r.B-$r.T)}
 if(MUSIC -and ($k % 8 -eq 0)){ $m=''; $sp=Get-Process Spotify | Where-Object { $_.MainWindowTitle -and $_.MainWindowTitle -notlike 'Spotify*' } | Select-Object -First 1; if($sp){$m=$sp.MainWindowTitle}; $o.music=$m }
 ($o | ConvertTo-Json -Compress); $k++; Start-Sleep -Milliseconds 1000
}`;
function stopPoller() { if (poller) { try { poller.kill(); } catch (e) { /* 무시 */ } poller = null; } }
function startPoller() {
  stopPoller();
  if (!needFront() || (!MAC && !WIN)) return;
  if (MAC && !accessOK()) { send('desk-perm', 'need'); return; }
  try {
    if (MAC) poller = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', MAC_JXA.replace(/MUSIC/g, desk.music ? 'true' : 'false')], { stdio: ['ignore', 'pipe', 'pipe'] });
    else poller = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', WIN_PS.replace(/MUSIC/g, desk.music ? '$true' : '$false')], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  } catch (e) { poller = null; return; }
  const me = poller;
  pollBuf = ''; dbg.started = Date.now(); dbg.err = ''; dbg.lines = 0;
  if (me.stderr) { me.stderr.setEncoding('utf8'); me.stderr.on('data', (d) => { dbg.err = (dbg.err + d).slice(-400); }); }
  me.stdout.setEncoding('utf8');
  me.stdout.on('data', (d) => {
    pollBuf += d; let i;
    while ((i = pollBuf.indexOf('\n')) >= 0) { const line = pollBuf.slice(0, i).trim(); pollBuf = pollBuf.slice(i + 1); if (line) onFront(line); }
    if (pollBuf.length > 20000) pollBuf = '';
  });
  me.on('exit', (code) => { dbg.exit = code; if (poller === me) { poller = null; setTimeout(() => { if (!poller && needFront()) startPoller(); }, 15000); } });
}
const SELF = /^(edgebuds|electron)$/i;
const BROWSER = /chrome|safari|edge|msedge|firefox|arc|whale|brave|opera|vivaldi/i;
const PRESENT = /keynote|powerpnt|powerpoint/i;
let lastMusic = '';
function onFront(line) {
  let o; try { o = JSON.parse(line); } catch (e) { dbg.err = ('JSON? ' + line).slice(0, 200); return; }
  dbg.lines++; dbg.last = { app: o.app, title: String(o.title || '').slice(0, 40), x: o.x, y: o.y, w: o.w, h: o.h, at: Date.now() };
  if (o.err && /not allowed|1002|-1719|assistive/i.test(o.err)) { send('desk-perm', 'need'); stopPoller(); return; }
  if (typeof o.music === 'string' && o.music !== lastMusic) { lastMusic = o.music.slice(0, 80); send('desk-music', desk.music ? lastMusic : ''); }
  if (!o.app || SELF.test(o.app)) return;   // 우리 창이 앞이면 직전 값 유지
  lastFrontAt = Date.now();
  let r = (typeof o.x === 'number' && o.w > 0) ? { x: o.x, y: o.y, width: o.w, height: o.h } : null;
  if (r && WIN) { try { r = screen.screenToDipRect(null, r); } catch (e) { /* 무시 */ } }
  const disp = curDisplay(), db = disp.bounds, wa = disp.workArea;
  const full = !!(r && Math.abs(r.x - db.x) < 3 && Math.abs(r.y - db.y) < 3 && Math.abs(r.width - db.width) < 4 && Math.abs(r.height - db.height) < 4);
  const title = String(o.title || '');
  const present = full && (PRESENT.test(o.app) || /slide ?show|슬라이드 ?쇼|프레젠테이션 재생/i.test(title));
  const yt = BROWSER.test(o.app) && /youtube/i.test(title);
  // 창 윗변: 이 모니터 안에 있고, 위쪽이 너무 붙어있지 않은 보통 창만
  let ledge = null; dbg.reason = !desk.ledge ? '설정이 꺼져 있어요' : !r ? '창 위치를 못 읽었어요' : full ? '전체화면 창이에요' : r.width <= 220 || r.height <= 120 ? '창이 너무 작아요' : '';
  if (desk.ledge && r && !full && r.width > 220 && r.height > 120) {
    const top = r.y, left = Math.max(r.x, wa.x), right = Math.min(r.x + r.width, wa.x + wa.width);
    if (top > wa.y + 70 && top < wa.y + wa.height - 120 && right - left > 160) ledge = { x0: left - wa.x, x1: right - wa.x, top: top - wa.y };
    else dbg.reason = top <= wa.y + 70 ? '창이 화면 맨 위에 붙어 있어요 (최대화된 창은 위에 올라설 자리가 없어요)' : top >= wa.y + wa.height - 120 ? '창이 너무 아래에 있어요' : right - left <= 160 ? '이 모니터에 보이는 부분이 좁아요' : '창이 다른 모니터에 있어요';
  }
  // 전체화면 / 발표: 숨기기
  const wantHide = (present && desk.present) || (full && !desk.fullTop);
  if (win && !userHidden) {
    if (wantHide && win.isVisible()) { autoHidden = true; win.hide(); }
    else if (!wantHide && autoHidden) { autoHidden = false; win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); }
  }
  front = { ledge, yt, present, full, app: String(o.app).slice(0, 40) };
  send('front', front);
}

// ---------- 화면 공유 (친구에게) ----------
let shareSourceId = null;
function setupDisplayMedia() {
  hookDisplayMedia(session.defaultSession);
  app.on('session-created', hookDisplayMedia);
}
function hookDisplayMedia(ses) {
  try {
    ses.setDisplayMediaRequestHandler((req, cb) => {
      desktopCapturer.getSources({ types: ['screen', 'window'] }).then((srcs) => {
        const s = srcs.find((x) => x.id === shareSourceId) || srcs.find((x) => x.id.startsWith('screen'));
        if (!s) { cb({}); return; }
        cb({ video: s });
      }).catch(() => cb({}));
    });
  } catch (e) { /* 예전 Electron */ }
}

// ---------- 시작 ----------
if (WIN) app.setAppUserModelId('io.edgebuds.app');
app.whenReady().then(() => {
  if (MAC && app.dock) app.dock.hide();
  createWindow();
  createTray();
  applyHotkey();
  setupDisplayMedia();

  const fit = () => {
    if (!win) return;
    win.setBounds(workArea());
    sendDisplays();
    if (tray) tray.setContextMenu(buildTrayMenu());
  };
  screen.on('display-metrics-changed', fit);
  screen.on('display-added', fit);
  screen.on('display-removed', fit);
  win.webContents.on('did-finish-load', () => { sendDisplays(); if (front) send('front', front); if (MAC && needFront() && !accessOK()) send('desk-perm', 'need'); });

  setInterval(() => send('idle', powerMonitor.getSystemIdleTime()), 15000);
  const cfg = updater.config();
  setTimeout(() => checkUpdate(false), 8000);
  if (cfg) setInterval(() => checkUpdate(false), cfg.everyMin * 60000);
  powerMonitor.on('lock-screen', () => send('idle', 9999));
  powerMonitor.on('unlock-screen', () => send('idle', 0));
  setTimeout(startPoller, 3000);
  // 권한을 나중에 허용하면 알아서 시작
  if (MAC) setInterval(() => { if (!poller && needFront() && accessOK()) startPoller(); }, 10000);
});

app.on('second-instance', () => openPanel());
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch (e) { /* 무시 */ } stopPoller(); });

ipcMain.on('mouse', (_e, ignore) => {
  if (!win || ignore === ignoring) return;
  ignoring = ignore;
  win.setIgnoreMouseEvents(ignore, { forward: true });
});
ipcMain.on('unfocus', () => {
  if (!win || !win.isFocused()) return;
  if (MAC) {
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
  if (MAC) app.focus({ steal: true });
  win.focus();
});

// 받은 업데이트에 main 쪽(shell)도 바뀌었으면 앱을 다시 켜요
function applyUpdate() {
  if (!win) return;
  pendingVersion = null;
  const cur = updater.currentAppDir();
  const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
  const nextShell = read(path.join(cur.dir, 'shell', 'shell.js')) + read(path.join(cur.dir, 'shell', 'preload.js'));
  const nowShell = read(path.join(SHELL_DIR, 'shell.js')) + read(path.join(SHELL_DIR, 'preload.js'));
  if (nextShell && nextShell !== nowShell) { app.relaunch(); app.exit(0); return; }
  loadApp();
  if (tray) tray.setContextMenu(buildTrayMenu());
}
ipcMain.on('apply-update', applyUpdate);

let unreadN = -1;
ipcMain.on('unread', (_e, n) => {
  n = Math.max(0, Math.min(999, n | 0));
  if (!tray || n === unreadN) return;
  unreadN = n;
  try {
    if (WIN && n > 0) tray.setImage(trayWithNumber(n));
    else tray.setImage(nativeImage.createFromPath(path.join(INSTALL, 'assets', n > 0 ? 'tray-dot.png' : 'tray.png')).resize({ width: 18, height: 18 }));
    if (MAC) tray.setTitle(n > 0 ? ' ' + (n > 99 ? '99+' : n) : '');
    tray.setToolTip(n > 0 ? 'Edgebuds · 안 읽은 채팅 ' + n + '개' : 'Edgebuds');
  } catch (e) { /* 무시 */ }
});
ipcMain.on('open-external', (_e, url) => openOutside(url));
ipcMain.on('copy-text', (_e, t) => { if (typeof t === 'string' && t.length < 2000) clipboard.writeText(t); });
ipcMain.on('check-update', () => checkUpdate(true));
ipcMain.on('app-ok', () => {
  clearTimeout(okTimer);
  console.log('[edgebuds] app ok');
  if (global.EB_SHELL_FLAG) { try { const f = JSON.parse(fs.readFileSync(global.EB_SHELL_FLAG, 'utf8')); f.ok = true; f.tries = 0; fs.writeFileSync(global.EB_SHELL_FLAG, JSON.stringify(f)); } catch (e) { /* 무시 */ } }
  if (tray) tray.setContextMenu(buildTrayMenu());
});
ipcMain.handle('app-version', () => (loaded ? loaded.version : ''));
ipcMain.on('quiet-state', (_e, v) => { quiet = !!v; if (tray) tray.setContextMenu(buildTrayMenu()); });

// ---------- 알림 (맥은 알림에서 바로 답장) ----------
let lastNote = null;
ipcMain.on('notify', (_e, o) => {
  if (!o || !Notification.isSupported() || autoHidden) return;   // 발표 중엔 알림도 쉬어요
  try {
    if (lastNote) lastNote.close();
    const n = new Notification({ title: String(o.title || 'Edgebuds').slice(0, 60), body: String(o.body || '').slice(0, 120), silent: true, hasReply: MAC && !!o.reply, replyPlaceholder: '답장하기' });
    n.on('click', () => { openPanel(); send('notify-click', o.tab || 'chat'); });
    n.on('reply', (_ev, text) => { if (typeof text === 'string' && text.trim()) send('notify-reply', text.slice(0, 300)); });
    n.show(); lastNote = n;
  } catch (e) { /* 무시 */ }
});

// ---------- 컴퓨터 연동 설정 ----------
ipcMain.handle('desk-dbg', () => ({ running: !!poller, platform: process.platform, perm: MAC ? (accessOK() ? 'ok' : 'need') : 'ok', need: needFront(), started: dbg.started, lines: dbg.lines, last: dbg.last, err: dbg.err, exit: dbg.exit, reason: dbg.reason, ledge: front && front.ledge, area: curDisplay().workArea }));
ipcMain.handle('desk-get', () => Object.assign({}, desk, {
  login: (() => { try { return !!app.getLoginItemSettings().openAtLogin; } catch (e) { return false; } })(),
  perm: MAC ? (accessOK() ? 'ok' : 'need') : 'ok',
  shareHideOK: MAC || (WIN && +String(os.release()).split('.')[2] >= 19041),
  hotkeyOK: !desk.hotkey || globalShortcut.isRegistered(HOTKEY),
  platform: process.platform
}));
ipcMain.handle('desk-set', (_e, k, v) => {
  if (k === 'login') { try { app.setLoginItemSettings({ openAtLogin: !!v }); } catch (e) { return false; } return true; }
  if (!(k in DESK_DEF) || k === 'displayId') return false;
  desk[k] = !!v; if (k === 'hideShare') desk.hideShareSetByUser = true; saveDesk();
  if (k === 'hotkey') return applyHotkey();
  if (k === 'hideShare') contentProtect();
  if (k === 'fullTop' && v && autoHidden) { autoHidden = false; if (win) win.showInactive(); }
  if (k === 'music' && !v) { lastMusic = ''; send('desk-music', ''); }
  startPoller();
  if (!needFront()) send('front', { ledge: null, yt: false, present: false, full: false });
  return true;
});
ipcMain.on('desk-perm-open', () => {
  if (!MAC) return;
  try { systemPreferences.isTrustedAccessibilityClient(true); } catch (e) { /* 무시 */ }
  shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
});
ipcMain.on('move-display', (_e, dir) => { const n = neighbors(); moveTo(dir > 0 ? n.right : n.left, dir > 0 ? 1 : -1); });
ipcMain.on('next-display', () => { const all = screen.getAllDisplays(); if (all.length < 2) return; const i = all.findIndex((d) => d.id === curDisplay().id); moveTo(all[(i + 1) % all.length], 0); });

// 화면 공유: 고를 수 있는 화면·창 목록 (작은 미리보기 포함)
ipcMain.handle('share-sources', async () => {
  try {
    const srcs = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 240, height: 140 } });
    return srcs.filter((s) => !/^Edgebuds$/i.test(s.name)).slice(0, 24).map((s) => ({ id: s.id, name: s.name.slice(0, 50), screen: s.id.startsWith('screen'), thumb: s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '' }));
  } catch (e) { return { error: String(e && e.message || e) }; }
});
ipcMain.on('share-pick', (_e, id) => { shareSourceId = typeof id === 'string' ? id.slice(0, 100) : null; });
ipcMain.on('sharing', (_e, v) => { sharing = !!v; contentProtect(); });
ipcMain.handle('screen-perm', () => { if (!MAC) return 'granted'; try { return systemPreferences.getMediaAccessStatus('screen'); } catch (e) { return 'unknown'; } });

module.exports = { SHELL_VER };
