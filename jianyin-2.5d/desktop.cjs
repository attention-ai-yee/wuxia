// 桌面版外壳：用自有协议读取打包好的网页资源，存档写在用户目录里
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, 'dist', 'web');
protocol.registerSchemesAsPrivileged([{ scheme: 'jianyin', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('jianyin', req => {
      const file = path.normalize(path.join(root, decodeURIComponent(new URL(req.url).pathname)));
      if (!file.startsWith(root + path.sep)) return new Response('', { status: 403 });
      return net.fetch(pathToFileURL(file).toString());
    });
    win = new BrowserWindow({ width: 1600, height: 900, minWidth: 1024, minHeight: 600, backgroundColor: '#171310', title: '剑隐千山', show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
    win.once('ready-to-show', () => { win.maximize(); win.show(); });
    win.webContents.on('before-input-event', (e, k) => {
      if (k.type === 'keyDown' && (k.key === 'F11' || (k.alt && k.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    });
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
    win.loadURL('jianyin://game/index.html');
  });
  app.on('window-all-closed', () => app.quit());
}
