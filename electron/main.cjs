const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const { spawn } = require('node:child_process');

let mainWindow = null;
let apiProcess = null;

function startBackend() {
  const userDataDir = app.getPath('userData');
  const serverEntry = path.join(__dirname, '..', 'server', 'index.ts');
  const tsxCli = require.resolve('tsx/cli');

  apiProcess = spawn(process.execPath, [tsxCli, serverEntry], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: '4000',
      TRANSPORT_CRM_DATA_DIR: userDataDir,
    },
    stdio: 'ignore',
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'RouteLedger — Transport & Rider CRM',
    icon: path.join(__dirname, '..', 'public', 'routeledger-logo.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL('http://localhost:4000');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackend();
  setTimeout(createWindow, 900);
});

app.on('window-all-closed', () => {
  if (apiProcess) {
    apiProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
