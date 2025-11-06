console.log('Test electron loading...');
const electron = require('electron');
console.log('electron:', electron);
console.log('app:', electron.app);
console.log('ipcMain:', electron.ipcMain);

if (electron.app) {
  electron.app.whenReady().then(() => {
    console.log('App is ready!');
    electron.app.quit();
  });
} else {
  console.error('ERROR: electron.app is undefined!');
  process.exit(1);
}
