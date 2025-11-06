import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer-core';
import { remark } from 'remark';
import remarkHtml from 'remark-html';

interface PDFOptions {
  font: string;
  margin: string;
  template: string;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const optionsJson = formData.get('options') as string;
    const logo = formData.get('logo') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const options: PDFOptions = optionsJson ? JSON.parse(optionsJson) : {
      font: 'times',
      margin: 'standard',
      template: 'default'
    };

    // Read the markdown content
    const markdownContent = await file.text();

    // Convert markdown to HTML
    const processedContent = await remark()
      .use(remarkHtml)
      .process(markdownContent);

    let htmlContent = processedContent.toString();

    // Handle logo if provided
    let logoDataUrl = '';
    if (logo) {
      const logoBuffer = await logo.arrayBuffer();
      const logoBase64 = Buffer.from(logoBuffer).toString('base64');
      logoDataUrl = `data:${logo.type};base64,${logoBase64}`;
    }

    // Generate CSS based on options
    const fontFamilies = {
      times: "'Times New Roman', serif",
      arial: 'Arial, sans-serif',
      georgia: 'Georgia, serif',
      helvetica: 'Helvetica, sans-serif'
    };

    const margins = {
      narrow: '0.5in',
      standard: '1in',
      wide: '1.5in'
    };

    const baseCSS = `
      body {
        font-family: ${fontFamilies[options.font as keyof typeof fontFamilies]};
        font-size: 12pt;
        line-height: 1.6;
        color: #333;
      }
      h1, h2, h3, h4, h5, h6 {
        color: #2c3e50;
        margin-top: 1.5em;
        margin-bottom: 0.5em;
      }
      p { margin-bottom: 1em; }
      code {
        background-color: #f8f8f8;
        padding: 0.2em 0.4em;
        border-radius: 3px;
        font-family: 'Courier New', monospace;
      }
      pre {
        background-color: #f8f8f8;
        padding: 1em;
        border-radius: 5px;
        overflow-x: auto;
        margin: 1em 0;
      }
      pre code {
        background-color: transparent;
        padding: 0;
      }
      ul, ol {
        margin-left: 1.5em;
        margin-bottom: 1em;
      }
      li { margin-bottom: 0.5em; }
      table {
        border-collapse: collapse;
        width: 100%;
        margin: 1em 0;
      }
      th, td {
        border: 1px solid #ddd;
        padding: 8px;
        text-align: left;
      }
      th {
        background-color: #f2f2f2;
        font-weight: bold;
      }
      blockquote {
        border-left: 4px solid #3498db;
        margin: 1em 0;
        padding-left: 1em;
        font-style: italic;
        color: #555;
      }
    `;

    let templateCSS = '';
    let headerContent = '';

    switch (options.template) {
      case 'report':
        templateCSS = `
          h1 {
            font-size: 2em;
            border-bottom: 3px solid #3498db;
            padding-bottom: 0.3em;
            color: #3498db;
            text-align: center;
          }
          h2 {
            font-size: 1.5em;
            border-bottom: 2px solid #bdc3c7;
            padding-bottom: 0.2em;
            color: #2c3e50;
          }
          body { font-size: 11pt; }
        `;
        if (logoDataUrl) {
          headerContent = `<div style="text-align: center; margin-bottom: 2em;"><img src="${logoDataUrl}" style="max-height: 80px; max-width: 200px;" /></div>`;
        }
        break;
      case 'invoice':
        templateCSS = `
          h1 {
            font-size: 2.2em;
            color: #e74c3c;
            text-align: center;
            border-bottom: 2px solid #e74c3c;
            padding-bottom: 0.5em;
          }
          h2 { color: #e74c3c; }
          table { border: 2px solid #e74c3c; }
          th { background-color: #f8f8f8; border: 1px solid #e74c3c; }
          td { border: 1px solid #e74c3c; }
        `;
        if (logoDataUrl) {
          headerContent = `<div style="text-align: center; margin-bottom: 1em;"><img src="${logoDataUrl}" style="max-height: 60px; max-width: 150px;" /></div>`;
        }
        break;
      case 'minimal':
        templateCSS = `
          body { font-size: 14pt; line-height: 1.8; color: #222; }
          h1, h2, h3, h4, h5, h6 { color: #000; border: none; }
          h1 { font-size: 2.5em; margin-top: 2em; margin-bottom: 1em; }
          h2 { font-size: 1.8em; margin-top: 1.5em; margin-bottom: 0.8em; }
          p { margin-bottom: 1.2em; }
        `;
        break;
      default: // default
        templateCSS = `
          h1 {
            font-size: 2em;
            border-bottom: 2px solid #3498db;
            padding-bottom: 0.3em;
          }
          h2 {
            font-size: 1.5em;
            border-bottom: 1px solid #bdc3c7;
            padding-bottom: 0.2em;
          }
        `;
        if (logoDataUrl) {
          headerContent = `<div style="text-align: right; margin-bottom: 1em;"><img src="${logoDataUrl}" style="max-height: 50px; max-width: 120px;" /></div>`;
        }
    }

    // Wrap in basic HTML structure
    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            ${baseCSS}
            ${templateCSS}
          </style>
        </head>
        <body>
          ${headerContent}
          ${htmlContent}
        </body>
      </html>
    `;

    // Use Electron's bundled Chromium or fallback to Google Chrome
    // Find the Chromium executable path
    const getChromiumPath = () => {
      const fs = require('fs');
      const path = require('path');

      // Try Google Chrome first (most reliable)
      const chromePaths = [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
      ];

      for (const chromePath of chromePaths) {
        if (fs.existsSync(chromePath)) {
          console.log('Using Chrome at:', chromePath);
          return chromePath;
        }
      }

      // Try Electron's Chromium as fallback
      const isDev = process.env.NODE_ENV === 'development';
      if (!isDev) {
        try {
          const electron = require('electron');
          const app = electron.app || electron.remote?.app;
          if (app) {
            const execPath = process.execPath;
            const electronChromium = path.join(path.dirname(execPath), '..', 'Frameworks', 'Electron Framework.framework', 'Versions', 'A', 'Electron Framework');
            if (fs.existsSync(electronChromium)) {
              console.log('Using Electron Chromium at:', electronChromium);
              return electronChromium;
            }
          }
        } catch (e) {
          console.error('Failed to get Electron path:', e);
        }
      }

      console.log('No Chromium found, letting Puppeteer auto-download');
      return undefined; // Let puppeteer auto-download
    };

    const chromiumPath = getChromiumPath();
    
    const browser = await puppeteer.launch({
      executablePath: chromiumPath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();

    await page.setContent(fullHtml, { waitUntil: 'networkidle0' });

    const marginValue = margins[options.margin as keyof typeof margins];

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: marginValue,
        right: marginValue,
        bottom: marginValue,
        left: marginValue,
      },
    });

    await browser.close();

    // Return the PDF as a response
    return new NextResponse(pdfBuffer as any, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${file.name.replace('.md', '.pdf')}"`,
      },
    });

  } catch (error) {
    console.error('Conversion error:', error);
    return NextResponse.json({
      error: 'Conversion failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
