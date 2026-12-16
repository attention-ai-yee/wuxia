const { app, BrowserWindow, Menu } = require('electron')
app.setName('剑隐千山')
let win
const testing = process.env.JIANYIN_TEST === '1'
if (testing) {
  for (const key of [
    'disable-background-timer-throttling',
    'disable-renderer-backgrounding',
    'disable-backgrounding-occluded-windows',
  ])
    app.commandLine.appendSwitch(key)
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    win?.restore()
    win?.focus()
  })
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    win = new BrowserWindow({
      icon: require('path').join(__dirname, 'game.ico'),
      width: 1536,
      height: 900,
      minWidth: 900,
      minHeight: 540,
      show: false,
      backgroundColor: '#16252b',
      autoHideMenuBar: true,
      webPreferences: {
        offscreen: testing,
        backgroundThrottling: !testing,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    })
    win.loadFile('index.html')
    win.once('ready-to-show', () => {
      if (!testing) {
        win.maximize()
        win.show()
      }
    })
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-navigate', (e) => e.preventDefault())
  })
  app.on('window-all-closed', () => app.quit())
}
