# MD to PDF - macOS Installation Guide

## 🎉 Your App is Ready!

Your Markdown to PDF converter has been successfully built as a native macOS application!

## 📦 Installation Files

You'll find two DMG installers in the `dist/` folder:

1. **MD to PDF-1.0.0.dmg** - For Intel Macs (x64)
2. **MD to PDF-1.0.0-arm64.dmg** - For Apple Silicon Macs (M1/M2/M3)

## 🚀 How to Install

### Option 1: Install from DMG (Recommended)
1. Open the appropriate DMG file for your Mac
2. Drag "MD to PDF.app" to your Applications folder
3. Open from Applications folder
4. On first launch, you may need to right-click → Open to bypass Gatekeeper (since it's not code-signed)

### Option 2: Run Directly
You can also run the app directly from:
```
dist/mac/MD to PDF.app
```

## ⚙️ First Launch

When you first open the app:
1. macOS may show a security warning (because it's not code-signed)
2. Go to System Settings → Privacy & Security
3. Click "Open Anyway" for "MD to PDF"
4. The app will launch and automatically start the Next.js server
5. Wait 5-10 seconds for the UI to load (first launch takes longer)
6. You'll see the beautiful MD to PDF interface with your custom icon!

**Note:** The app needs a few seconds to start the internal web server on first launch. If you see a blank window, just wait a moment - the UI will appear automatically.

## ✨ Features

- **Native File Dialogs**: Select Markdown files and save PDFs using macOS native dialogs
- **Direct File Operations**: Files are saved directly to disk (no browser downloads)
- **Custom Icon**: Beautiful blue icon with document → PDF visualization
- **Full Functionality**: All web features work in the desktop app
  - Custom fonts (Times, Arial, Georgia, Helvetica)
  - Page margins (Narrow, Standard, Wide)
  - Templates (Default, Report, Invoice, Minimal)
  - Company logo support

## 📝 Usage

1. Launch "MD to PDF" from Applications
2. Click "Select Markdown File" to choose your .md file
3. Customize options (font, margins, template, logo)
4. Click "Convert to PDF"
5. Choose where to save your PDF using the native save dialog
6. Done! Your PDF is saved to the chosen location

## 🔧 Development

To continue developing:
```bash
# Run in development mode
npm run electron-dev

# Build new version
npm run dist:mac
```

## 📁 Project Structure

```
md-to-pdf-app/
├── dist/                    # Built applications
│   ├── MD to PDF-1.0.0.dmg
│   └── MD to PDF-1.0.0-arm64.dmg
├── build/                   # Build resources
│   ├── icon.icns           # macOS app icon
│   └── entitlements.mac.plist
├── electron.js             # Main Electron process
├── preload.js              # Secure IPC bridge
└── src/                    # Next.js app source
```

## 🎨 Icon

The app features a custom-designed icon showing:
- Blue gradient background
- Markdown document on the left
- Arrow indicating conversion
- PDF document on the right
- "MD to PDF" text at bottom

## 🐛 Troubleshooting

### App won't open
- Right-click the app → Open (instead of double-clicking)
- Check System Settings → Privacy & Security for security prompts

### Port already in use
- The app needs port 3000 for the Next.js server
- Make sure no other apps are using this port

### PDF conversion fails
- Ensure you have enough disk space
- Check that the Markdown file is valid

## 📄 License

This project is open source and available under the MIT License.

---

**Enjoy your new macOS app!** 🎊
