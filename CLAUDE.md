# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MD to PDF is an Electron desktop application that converts Markdown files to formatted PDFs. The key architectural pattern is that **Next.js runs as a local HTTP server** (on port 3001) rather than serving static files. This enables full Next.js features (API routes, SSR) but means the app depends on server availability throughout its lifetime.

## Development Commands

```bash
# Development
npm run electron-dev    # Full dev: Next.js dev server + Electron (recommended)
npm run dev            # Next.js dev server only (for browser testing)
npm run electron       # Electron only (requires server already running)

# Building
npm run build          # Build Next.js for production
npm run dist:mac       # Create DMG installers (both Intel and Apple Silicon)
npm run electron-pack  # Build unpacked app for testing

# Linting
npm run lint           # ESLint (Next.js + TypeScript)
```

**Note**: No test suite is currently configured.

## Architecture

### Electron + Next.js Integration

The app starts by launching a Next.js HTTP server, then loads it in an Electron window:

1. `electron.js` checks if port 3001 is available
2. Spawns `npm run start` (production) or `npm run dev` (development) as child process
3. Waits 5-10 seconds for server readiness
4. Creates BrowserWindow pointing to `http://localhost:3001`
5. Server runs until window closes

**Critical**: If port 3001 is blocked or server startup takes >10s, the window will be blank.

### IPC Communication Pattern

Uses **context isolation** with a **preload bridge** for security:

```
Renderer (React)  →  window.electronAPI.method()
                  ↓
Preload Script    →  contextBridge.exposeInMainWorld()
                  ↓  ipcRenderer.invoke()
Main Process      →  ipcMain.handle()
                  ↓
Node.js APIs (fs, dialog, etc.)
```

**To add a new IPC handler**:

1. **Main Process** ([electron.js](electron.js)):
```javascript
ipcMain.handle('your-handler-name', async (event, arg1, arg2) => {
  try {
    const result = yourOperation(arg1, arg2);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

2. **Preload Bridge** ([preload.js](preload.js)):
```javascript
contextBridge.exposeInMainWorld('electronAPI', {
  yourMethod: (arg1, arg2) => ipcRenderer.invoke('your-handler-name', arg1, arg2)
});
```

3. **Renderer** ([src/app/page.tsx](src/app/page.tsx)):
```typescript
const result = await (window as any).electronAPI.yourMethod(arg1, arg2);
if (result.success) { /* handle data */ }
```

**Existing IPC handlers**: `open-file-dialog`, `save-file-dialog`, `save-file`, `read-file`

### PDF Conversion Pipeline

**Flow**: Markdown → HTML → Puppeteer → PDF

1. **File Selection**: Renderer calls `electronAPI.openFileDialog()` → main process shows native picker
2. **File Reading**: Renderer calls `electronAPI.readFile()` → main process reads with `fs.readFileSync()`
3. **Conversion Request**: Renderer sends HTTP POST to `/api/convert` (Next.js API route) with FormData:
   - `file`: Markdown file
   - `options`: JSON string of `{ font, margin, template }`
   - `logo`: Optional image file
4. **Markdown Processing**: API route uses `remark` → HTML conversion
5. **HTML Template**: Wraps content with CSS based on template/font/margin options
6. **PDF Generation**: `puppeteer-core` launches headless Chromium, renders HTML, returns PDF buffer
7. **File Saving**: Renderer calls `electronAPI.saveFileDialog()` then `electronAPI.saveFile()`

**Important**: The API route is accessed via HTTP, not IPC. It's a standard fetch request to `http://localhost:3001/api/convert`.

### File Operations Pattern

All file I/O goes through IPC. The renderer **orchestrates** but main process **performs**:

```typescript
// Reading files
const { filePath } = await electronAPI.openFileDialog({ filters: [...] });
const { content } = await electronAPI.readFile(filePath);
const file = new File([new Blob([content])], fileName);

// Saving files
const { filePath } = await electronAPI.saveFileDialog({ defaultPath: '...' });
const arrayBuffer = await pdfBlob.arrayBuffer();
await electronAPI.saveFile(filePath, new Uint8Array(arrayBuffer));
```

The renderer never has direct filesystem access (context isolation prevents this).

## Implementation Details

### PDF Options Structure

```typescript
interface PDFOptions {
  font: 'times' | 'arial' | 'georgia' | 'helvetica';
  margin: 'narrow' | 'standard' | 'wide';  // 0.5in, 1in, 1.5in
  template: 'default' | 'report' | 'invoice' | 'minimal';
}
```

Transmitted as JSON string in FormData: `formData.append('options', JSON.stringify(options))`

### Template System

Templates are inline CSS strings in [src/app/api/convert/route.ts](src/app/api/convert/route.ts) (line 122-180). Each template:
- Overrides base CSS via cascade
- Controls logo positioning (right/center/none)
- Defines color scheme and spacing

**To add a template**:
1. Add case to switch statement in `route.ts`
2. Define `templateCSS` string with custom styles
3. Optionally customize `headerContent` for logo placement
4. Add option to `<select>` in [src/app/page.tsx](src/app/page.tsx) (line 316)

### Dual-Mode Support

The app works in both Electron and browser (for development):

```typescript
const [isElectron, setIsElectron] = useState(false);

useEffect(() => {
  setIsElectron(typeof window !== 'undefined' && !!(window as any).electronAPI);
}, []);

// Conditional logic
if (isElectron) {
  // Use IPC for file operations
} else {
  // Use browser file input and download
}
```

This enables testing the Next.js UI without launching Electron.

## Important Technical Considerations

### Port 3001 Dependency
- Configured in `electron.js` and `package.json` scripts
- If blocked, app window will be blank
- Server startup timeout: 5s (dev) / 10s (production)
- Uses port 3001 to avoid conflicts with other local development servers

### Puppeteer Chromium Resolution
The code attempts to use Electron's bundled Chromium but path resolution returns `undefined` ([src/app/api/convert/route.ts](src/app/api/convert/route.ts):209-225). In practice:
- Falls back to system Chromium (if installed)
- Or puppeteer auto-downloads Chromium
- Works but increases bundle size

### Tailwind v4 CSS-First
Uses experimental Tailwind v4 with `@theme inline` in CSS ([src/app/globals.css](src/app/globals.css)). No `tailwind.config.js` file—configuration is CSS-based.

### macOS Only
Current build targets only macOS (both Intel and Apple Silicon). `electron-builder` config in [package.json](package.json) includes:
- DMG installers
- `.icns` icon format
- macOS entitlements in [build/entitlements.mac.plist](build/entitlements.mac.plist)

### No State Persistence
- Window size/position is hardcoded (1200x800)
- No `electron-store` or settings persistence
- PDF options reset on each launch

## Known Issues

1. **Server Startup Race Condition**: Timeout-based waiting is fragile. If server takes >10s, window loads empty.
2. **Chromium Path Resolution**: Falls back to system/downloaded Chromium instead of using Electron's binary.
3. **No Window State**: Size/position not saved between sessions.
4. **Unsigned App**: Requires manual Gatekeeper bypass on first launch (documented in [INSTALLATION.md](INSTALLATION.md)).

## Build Artifacts

- `.next/` - Next.js production build (created by `npm run build`)
- `dist/` - Electron-builder output (DMG installers, unpacked apps)
- `build/` - Source assets (icon, entitlements) used during packaging
