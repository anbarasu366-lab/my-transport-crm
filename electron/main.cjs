const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const { spawn } = require('node:child_process');

let mainWindow = null;
let apiProcess = null;

function startBackend() {
  const userDataDir = app.getPath('userData');
  const serverEntry = path.join(__dirname, '..', 'server', 'index.ts');
  const tsxBin = path.join(__dirname, '..', 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');

  apiProcess = spawn(tsxBin, [serverEntry], {
    env: {
      ...process.env,
      PORT: '4000',
      TRANSPORT_CRM_DATA_DIR: userDataDir,
    },
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'My Transport CRM',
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
