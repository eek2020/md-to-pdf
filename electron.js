const { app, BrowserWindow, dialog, ipcMain, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow;
let nextServerProcess;
const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'build/icon.icns'),
    title: 'MD to PDF',
  });

  // Load the Next.js app on port 3001 (to avoid conflict with other apps)
  const startUrl = isDev ? 'http://localhost:3001' : 'http://localhost:3001';

  mainWindow.loadURL(startUrl);

  // Open the DevTools in development
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // Emitted when the window is closed.
  mainWindow.on('closed', () => {
    mainWindow = null;
    if (nextServerProcess) {
      nextServerProcess.kill();
    }
  });

  // Create application menu
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'MD to PDF',
      submenu: [
        {
          label: 'About MD to PDF',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About MD to PDF',
              message: 'MD to PDF',
              detail: `Version 1.0.0\n\nConvert Markdown files to beautifully formatted PDFs with extensive customization options.\n\nBuilt with Electron and Next.js\n\nCopyright © 2025`,
              icon: path.join(__dirname, 'build/icon.icns'),
              buttons: ['OK']
            });
          }
        },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { role: 'front' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC handlers
ipcMain.handle('open-file-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, options);
  return result;
});

ipcMain.handle('save-file-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result;
});

ipcMain.handle('save-file', async (event, filePath, buffer) => {
  try {
    fs.writeFileSync(filePath, Buffer.from(buffer));
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath);
    return { success: true, content: content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// This method will be called when Electron has finished initialization
app.whenReady().then(async () => {
  // Check if Next.js server is already running
  const http = require('http');
  
  const checkServer = () => {
    return new Promise((resolve) => {
      const req = http.get('http://localhost:3001', (res) => {
        resolve(true);
      });
      req.on('error', () => {
        resolve(false);
      });
      req.setTimeout(1000, () => {
        req.destroy();
        resolve(false);
      });
    });
  };
  
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    // Start the Next.js server only if it's not already running
    if (isDev) {
      nextServerProcess = spawn('npm', ['run', 'dev'], {
        cwd: __dirname,
        stdio: 'inherit',
        shell: true,
      });
      
      // Wait for dev server to start
      setTimeout(() => {
        createWindow();
      }, 5000);
    } else {
      // In production, start the Next.js production server
      nextServerProcess = spawn('npm', ['run', 'start'], {
        cwd: __dirname,
        stdio: 'pipe',
        shell: true,
      });
      
      // Wait for production server to be ready
      let serverReady = false;
      nextServerProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log('Next.js:', output);
        
        if (output.includes('Ready') || output.includes('started server')) {
          if (!serverReady) {
            serverReady = true;
            setTimeout(() => {
              createWindow();
            }, 1000);
          }
        }
      });
      
      nextServerProcess.stderr.on('data', (data) => {
        console.error('Next.js Error:', data.toString());
      });
      
      // Fallback timeout
      setTimeout(() => {
        if (!serverReady) {
          console.log('Timeout reached, opening window anyway...');
          createWindow();
        }
      }, 10000);
    }
  } else {
    // Server already running, just open the window
    console.log('Next.js server already running, opening window...');
    createWindow();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
