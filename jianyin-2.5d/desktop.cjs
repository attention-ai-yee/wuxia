// 桌面版外壳：用自有协议读取打包好的网页资源，存档写在用户目录里
const { app, BrowserWindow, protocol, net, shell, Menu, screen } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, 'dist', 'web');
protocol.registerSchemesAsPrivileged([{ scheme: 'jianyin', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// 动态江湖从第六版行迹开始，保留旧版用户目录，也尊重测试和自定义的独立目录。
if (!app.commandLine.hasSwitch('user-data-dir')) {
  const dir=path.join(app.getPath('appData'),'剑隐千山-行迹6');
  require('node:fs').mkdirSync(dir,{recursive:true});
  app.setPath('userData',dir);
  app.setPath('sessionData',dir);
}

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
    // 双屏试玩时，先在副屏创建隐藏窗口，避免最大化前闪到主屏。
    const other = app.commandLine.hasSwitch('second-display') &&
      screen.getAllDisplays().find(d => d.id !== screen.getPrimaryDisplay().id);
    const position = other ? {
      x: other.workArea.x + Math.max(0, Math.floor((other.workArea.width - 1600) / 2)),
      y: other.workArea.y + Math.max(0, Math.floor((other.workArea.height - 900) / 2)),
      width: Math.min(1600, other.workArea.width), height: Math.min(900, other.workArea.height),
    } : { width: 1600, height: 900 };
    win = new BrowserWindow({ ...position, minWidth: 1024, minHeight: 600, backgroundColor: '#171310', title: '剑隐千山', show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
    if (app.commandLine.hasSwitch('mute-audio')) win.webContents.setAudioMuted(true);
    win.once('ready-to-show', () => { win.maximize(); win.show(); });
    win.webContents.on('before-input-event', (e, k) => {
      if (k.type === 'keyDown' && k.alt && k.key === 'Enter') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    });
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
    win.loadURL('jianyin://game/index.html');
  });
  app.on('window-all-closed', () => app.quit());
}
