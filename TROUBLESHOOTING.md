# Troubleshooting Guide

## App Window is Blank / No UI Visible

### Problem
The app opens but shows only a blank window with the menu bar visible, no UI content.

### Cause
The Electron app needs the Next.js server running on port 3000. The app now automatically starts the server, but there may be a delay.

### Solution
The latest version (v1.0.0) automatically handles this! The app will:
1. Check if a Next.js server is already running on port 3000
2. If not, start one automatically
3. Wait for the server to be ready before showing the UI
4. Open the window once everything is loaded

### If the Problem Persists

1. **Check if port 3000 is available:**
   ```bash
   lsof -i:3000
   ```
   If something else is using port 3000, kill it:
   ```bash
   lsof -ti:3000 | xargs kill -9
   ```

2. **Try opening from the built app directly:**
   ```bash
   open "dist/mac/MD to PDF.app"
   ```

3. **Check the Console for errors:**
   - Open Console.app
   - Filter for "MD to PDF" or "electron"
   - Look for any error messages

4. **Rebuild the app:**
   ```bash
   npm run dist:mac
   ```

## Port 3000 Already in Use

### Problem
Error: `EADDRINUSE: address already in use :::3000`

### Solution
The app now checks if the server is already running and reuses it instead of trying to start a new one. If you still see this error:

```bash
# Kill any processes using port 3000
lsof -ti:3000 | xargs kill -9

# Then restart the app
```

## App Won't Open (Security Warning)

### Problem
macOS says "MD to PDF cannot be opened because it is from an unidentified developer"

### Solution
1. Right-click (or Control+click) on the app
2. Select "Open" from the menu
3. Click "Open" in the dialog that appears

Or:
1. Go to System Settings → Privacy & Security
2. Scroll down to find "MD to PDF was blocked"
3. Click "Open Anyway"

## PDF Conversion Fails

### Problem
The conversion starts but fails or produces an error

### Possible Causes & Solutions

1. **Invalid Markdown file:**
   - Ensure your .md file is valid UTF-8 text
   - Check for special characters that might cause issues

2. **Puppeteer/Chromium issues:**
   - The app uses Puppeteer which downloads Chromium
   - Check if Chromium was downloaded properly:
     ```bash
     ls node_modules/puppeteer/.local-chromium/
     ```
   - If missing, reinstall:
     ```bash
     npm install puppeteer
     ```

3. **Insufficient disk space:**
   - PDF generation requires temporary disk space
   - Ensure you have at least 100MB free

4. **File permissions:**
   - Make sure you have write permissions to the save location

## Development Mode Issues

### Running in Development
```bash
# Start the development server and Electron
npm run electron-dev
```

### If dev mode hangs
1. Kill all processes:
   ```bash
   killall node electron
   ```

2. Clear the Next.js cache:
   ```bash
   rm -rf .next
   ```

3. Restart:
   ```bash
   npm run electron-dev
   ```

## Building Issues

### DMG Creation Fails

If you see errors about `hdiutil` or mounted volumes:

1. **Unmount any existing volumes:**
   ```bash
   hdiutil detach "/Volumes/MD to PDF Installer" -force
   ```

2. **Clean the dist folder:**
   ```bash
   rm -rf dist
   ```

3. **Rebuild:**
   ```bash
   npm run dist:mac
   ```

### Electron Download Fails

If Electron fails to download during build:

1. **Clear npm cache:**
   ```bash
   npm cache clean --force
   ```

2. **Delete node_modules and reinstall:**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

## Getting Help

If none of these solutions work:

1. Check the GitHub issues (if available)
2. Look at the console logs in the app (View → Toggle Developer Tools)
3. Check the terminal output when running the app
4. Ensure you have the latest version of Node.js (v20+)

## System Requirements

- **macOS:** 10.13 (High Sierra) or later
- **RAM:** 4GB minimum, 8GB recommended
- **Disk Space:** 500MB for the app + space for your PDFs
- **Node.js:** v20 or later (for development only)
