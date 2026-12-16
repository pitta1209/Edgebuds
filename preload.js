// 렌더러에 꼭 필요한 기능만 열어줍니다.
const { contextBridge, ipcRenderer } = require('electron');

const allowed = ['idle', 'toggle-panel', 'quiet', 'update'];

contextBridge.exposeInMainWorld('eb', {
  setIgnore: (v) => ipcRenderer.send('mouse', !!v),
  focus: () => ipcRenderer.send('focus'),
  unfocus: () => ipcRenderer.send('unfocus'),   // shell 2: 키보드를 쓰던 앱에 돌려줘요
  shell: 2,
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
  platform: process.platform
});
