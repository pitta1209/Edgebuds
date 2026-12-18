// 렌더러에 꼭 필요한 기능만 열어줍니다. (1.21: app/shell 안에 있어서 자동 업데이트로 바뀌어요)
const { contextBridge, ipcRenderer } = require('electron');

const allowed = ['idle', 'toggle-panel', 'quiet', 'update', 'hotkey', 'displays', 'moved', 'front', 'desk-perm', 'desk-music', 'notify-click', 'notify-reply'];

contextBridge.exposeInMainWorld('eb', {
  setIgnore: (v) => ipcRenderer.send('mouse', !!v),
  focus: () => ipcRenderer.send('focus'),
  unfocus: () => ipcRenderer.send('unfocus'),
  shell: 3,
  setQuiet: (v) => ipcRenderer.send('quiet-state', !!v),
  applyUpdate: () => ipcRenderer.send('apply-update'),
  checkUpdate: () => ipcRenderer.send('check-update'),
  setUnread: (n) => ipcRenderer.send('unread', Math.max(0, Math.min(999, n | 0))),
  appOk: () => ipcRenderer.send('app-ok'),
  version: () => ipcRenderer.invoke('app-version'),
  on: (ch, fn) => {
    if (allowed.includes(ch)) ipcRenderer.on(ch, (_e, ...args) => fn(...args));
  },
  openExternal: (url) => ipcRenderer.send('open-external', String(url)),
  copyText: (t) => ipcRenderer.send('copy-text', String(t)),
  platform: process.platform,
  // 1.21 컴퓨터 연동
  notify: (o) => ipcRenderer.send('notify', { title: String(o && o.title || ''), body: String(o && o.body || ''), reply: !!(o && o.reply), tab: String(o && o.tab || 'chat') }),
  desk: {
    get: () => ipcRenderer.invoke('desk-get'),
    dbg: () => ipcRenderer.invoke('desk-dbg'),
    set: (k, v) => ipcRenderer.invoke('desk-set', String(k), !!v),
    openPerm: () => ipcRenderer.send('desk-perm-open'),
    moveDisplay: (dir) => ipcRenderer.send('move-display', dir > 0 ? 1 : -1),
    nextDisplay: () => ipcRenderer.send('next-display')
  },
  share: {
    sources: () => ipcRenderer.invoke('share-sources'),
    pick: (id) => ipcRenderer.send('share-pick', String(id || '')),
    sharing: (v) => ipcRenderer.send('sharing', !!v),
    perm: () => ipcRenderer.invoke('screen-perm')
  }
});
