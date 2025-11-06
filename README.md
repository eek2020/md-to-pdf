# MD to PDF

A native macOS desktop application that converts Markdown files to beautifully formatted PDFs with customizable fonts, margins, templates, and logo support.

## 🚀 Quick Start

**Pre-built installers available in `dist/` folder:**

- `MD to PDF-1.0.0.dmg` - Intel Macs (x64)
- `MD to PDF-1.0.0-arm64.dmg` - Apple Silicon (M1/M2/M3)

See [INSTALLATION.md](./INSTALLATION.md) for installation steps and [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues.

## ✨ Features

### Core Functionality

- **Native File Dialogs**: macOS native file picker and save dialogs
- **Markdown Parsing**: Full standard Markdown syntax support (headers, lists, tables, code blocks, etc.)
- **PDF Generation**: High-quality PDF output using Puppeteer

### Customization Options

- **Fonts**: Times New Roman, Arial, Georgia, Helvetica
- **Margins**: Narrow (0.5in), Standard (1in), Wide (1.5in)
- **Templates**:
  - **Default** - Clean, professional with blue accents
  - **Report** - Centered titles, enhanced styling for formal reports
  - **Invoice** - Red-themed, perfect for invoices and billing
  - **Minimal** - Spacious design with larger fonts
- **Company Logo**: Optional logo placement (position varies by template)

## 🛠 Technology Stack

- **Frontend**: Next.js 16 with React 19 and TypeScript
- **Styling**: Tailwind CSS 4
- **Desktop**: Electron 39 with secure IPC bridge
- **Markdown**: Remark + remark-html
- **PDF Generation**: Puppeteer with Chromium
- **File I/O**: Native Node.js fs module via Electron

## 💻 Development

### Running in Development

```bash
npm run electron-dev
```

Starts Next.js dev server and Electron app concurrently.

### Building for Production

```bash
npm run dist:mac
```

Builds the app and creates DMG installers for both Intel and Apple Silicon in `dist/` folder.

### Available Commands

- `npm run dev` - Start Next.js dev server only
- `npm run build` - Build Next.js for production
- `npm run start` - Start Next.js production server
- `npm run electron` - Launch Electron (requires server running)
- `npm run electron-dev` - Full development environment
- `npm run dist` - Build for all platforms
- `npm run dist:mac` - Build for macOS only

## 📝 Usage

1. Launch "MD to PDF" from Applications
2. Click "Select Markdown File" to choose your .md file
3. Customize options (font, margins, template, optional logo)
4. Click "Convert to PDF"
5. Choose save location in the native save dialog
6. Done! PDF saved to your chosen location

## 📄 Supported Markdown Syntax

- Headers (H1-H6)
- Paragraphs and line breaks
- **Bold** and *italic* text
- `Inline code` and code blocks
- Lists (ordered and unordered)
- Links and images
- Tables
- Blockquotes

## 📋 Project Structure

```bash
md-to-pdf-app/
├── src/
│   └── app/
│       ├── api/convert/route.ts  # PDF conversion API endpoint
│       ├── page.tsx              # Main UI component
│       ├── layout.tsx            # App layout
│       └── globals.css           # Global styles
├── build/
│   ├── icon.icns                 # macOS app icon
│   └── entitlements.mac.plist    # macOS entitlements
├── dist/                         # Build output (DMG installers)
├── electron.js                   # Electron main process
├── preload.js                    # Secure IPC bridge
├── package.json                  # Dependencies and scripts
├── README.md                     # This file
├── INSTALLATION.md              # Installation guide
└── TROUBLESHOOTING.md           # Common issues and solutions
```

## 📄 License

MIT License
