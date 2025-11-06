console.log('Test electron loading v2...');
const electron = require('electron');
console.log('electron type:', typeof electron);
console.log('electron:', electron);

const { app, BrowserWindow } = electron;
console.log('app:', app);
console.log('BrowserWindow:', BrowserWindow);

if (app) {
  app.whenReady().then(() => {
    console.log('App is ready!');
    const win = new BrowserWindow({ width: 800, height: 600 });
    win.loadURL('https://google.com');

    setTimeout(() => {
      app.quit();
    }, 2000);
  });
} else {
  console.error('ERROR: app is undefined!');
  process.exit(1);
}
