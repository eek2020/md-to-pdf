'use client';

import { useState, useEffect } from 'react';

interface PDFOptions {
  font: string;
  margin: string;
  logo?: File;
  template: string;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [isElectron, setIsElectron] = useState(false);
  const [savePath, setSavePath] = useState<string | null>(null);
  const [options, setOptions] = useState<PDFOptions>({
    font: 'times',
    margin: 'standard',
    template: 'default'
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).electronAPI) {
      setIsElectron(true);
    }
  }, []);

  const handleFileSelect = async () => {
    if (isElectron && (window as any).electronAPI) {
      try {
        const result = await (window as any).electronAPI.openFileDialog({
          properties: ['openFile'],
          filters: [{ name: 'Markdown Files', extensions: ['md'] }],
        });
        
        if (!result.canceled && result.filePaths.length > 0) {
          const filePath = result.filePaths[0];
          const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || 'file.md';
          
          // Read the file content using IPC
          const readResult = await (window as any).electronAPI.readFile(filePath);
          
          if (readResult.success) {
            // Convert the buffer to a Blob and then to a File
            const blob = new Blob([readResult.content], { type: 'text/markdown' });
            const file = new File([blob], fileName, { type: 'text/markdown' });
            setFile(file);
            console.log('File loaded successfully:', fileName);
          } else {
            alert(`Failed to read file: ${readResult.error}`);
          }
        }
      } catch (error) {
        console.error('Error selecting file:', error);
        alert('An error occurred while selecting the file');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'text/markdown') {
      setFile(selectedFile);
    } else {
      alert('Please select a valid Markdown file (.md)');
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setOptions(prev => ({ ...prev, logo: selectedFile }));
    } else {
      alert('Please select a valid image file');
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    setIsConverting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('options', JSON.stringify(options));
      if (options.logo) {
        formData.append('logo', options.logo);
      }

      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const blob = await response.blob();
        
        if (isElectron && (window as any).electronAPI) {
          // Use save dialog in Electron
          const result = await (window as any).electronAPI.saveFileDialog({
            defaultPath: file.name.replace('.md', '.pdf'),
            filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
          });
          if (!result.canceled && result.filePath) {
            // Convert blob to array buffer
            const arrayBuffer = await blob.arrayBuffer();
            const buffer = new Uint8Array(arrayBuffer);
            
            // Save file directly using Electron
            const saveResult = await (window as any).electronAPI.saveFile(result.filePath, buffer);
            if (saveResult.success) {
              alert('PDF saved successfully!');
            } else {
              alert(`Failed to save PDF: ${saveResult.error}`);
            }
          }
        } else {
          // Web download
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = file.name.replace('.md', '.pdf');
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
      } else {
        alert('Conversion failed');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('An error occurred during conversion');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#2196F3] to-[#1976D2] rounded-2xl mb-4 shadow-lg relative">
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 2l5 5h-5V4zM6 20V4h6v6h6v10H6z" opacity="0.95"/>
              <rect x="8" y="12" width="8" height="1.5" rx="0.5" fill="currentColor" opacity="0.3"/>
              <rect x="8" y="14.5" width="6" height="1" rx="0.3" fill="currentColor" opacity="0.2"/>
              <rect x="8" y="16.5" width="7" height="1" rx="0.3" fill="currentColor" opacity="0.2"/>
            </svg>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#EF5350] rounded-md flex items-center justify-center shadow-md">
              <span className="text-white text-[8px] font-bold">PDF</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            MD to PDF
          </h1>
          <p className="text-gray-600">Convert Markdown to beautifully formatted PDFs</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">

          {/* Step Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-4">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${file ? 'bg-green-500' : 'bg-blue-500'} text-white font-semibold shadow-lg`}>
                {file ? '✓' : '1'}
              </div>
              <div className="text-sm font-medium text-gray-700">Select File</div>
              <div className="w-16 h-1 bg-gray-200 rounded"></div>
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${file ? 'bg-blue-500' : 'bg-gray-300'} text-white font-semibold`}>
                2
              </div>
              <div className="text-sm font-medium text-gray-700">Customize</div>
              <div className="w-16 h-1 bg-gray-200 rounded"></div>
              <div className={`flex items-center justify-center w-10 h-10 rounded-full ${file ? 'bg-blue-500' : 'bg-gray-300'} text-white font-semibold`}>
                3
              </div>
              <div className="text-sm font-medium text-gray-700">Convert</div>
            </div>
          </div>

          <div className="space-y-6">
            {/* File Upload Section */}
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 hover:border-blue-400 transition-colors">
              <label className="block text-lg font-semibold text-gray-900 mb-4">
                📄 Step 1: Select Your Markdown File
              </label>
              {isElectron ? (
                <div className="space-y-3">
                  <button
                    onClick={handleFileSelect}
                    className="w-full inline-flex items-center justify-center px-6 py-4 border-2 border-blue-500 rounded-xl text-base font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all shadow-sm hover:shadow-md"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Choose Markdown File
                  </button>
                  {file && (
                    <div className="flex items-center p-4 bg-green-50 border border-green-200 rounded-lg">
                      <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-900">{file.name}</p>
                        <p className="text-xs text-green-700">Ready to convert</p>
                      </div>
                      <button
                        onClick={() => setFile(null)}
                        className="ml-3 text-green-600 hover:text-green-800"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
            ) : (
              <label htmlFor="file-upload" className="cursor-pointer">
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400 transition-colors">
                  <div className="space-y-1 text-center">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400"
                      stroke="currentColor"
                      fill="none"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <path
                        d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div className="flex text-sm text-gray-600">
                      <span className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none">
                        {file ? file.name : 'Upload a Markdown file'}
                      </span>
                      {!file && (
                        <p className="pl-1">or drag and drop</p>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">MD files only</p>
                  </div>
                </div>
              </label>
            )}
            {!isElectron && (
              <input
                id="file-upload"
                name="file-upload"
                type="file"
                className="sr-only"
                accept=".md"
                onChange={handleFileChange}
              />
            )}
          </div>

          {/* Customization Options */}
          <div className="border-t pt-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              ⚙️ Step 2: Customize Your PDF
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Font Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                </svg>
                Font Family
              </label>
              <select
                value={options.font}
                onChange={(e) => setOptions(prev => ({ ...prev, font: e.target.value }))}
                className="block w-full pl-4 pr-10 py-3 text-base border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-lg transition-all"
              >
                <option value="times">Times New Roman</option>
                <option value="arial">Arial</option>
                <option value="georgia">Georgia</option>
                <option value="helvetica">Helvetica</option>
              </select>
            </div>

            {/* Margin Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                </svg>
                Page Margins
              </label>
              <select
                value={options.margin}
                onChange={(e) => setOptions(prev => ({ ...prev, margin: e.target.value }))}
                className="block w-full pl-4 pr-10 py-3 text-base border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-lg transition-all"
              >
                <option value="narrow">Narrow (0.5in)</option>
                <option value="standard">Standard (1in)</option>
                <option value="wide">Wide (1.5in)</option>
              </select>
            </div>

            {/* Template Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                Template
              </label>
              <select
                value={options.template}
                onChange={(e) => setOptions(prev => ({ ...prev, template: e.target.value }))}
                className="block w-full pl-4 pr-10 py-3 text-base border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 rounded-lg transition-all"
              >
                <option value="default">Default</option>
                <option value="report">Report</option>
                <option value="invoice">Invoice</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>

            {/* Logo Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Company Logo (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-2 file:border-blue-200 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
              {options.logo && (
                <p className="mt-2 text-xs text-green-600 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  {options.logo.name}
                </p>
              )}
            </div>
            </div>
          </div>

          {/* Convert Button - Always Visible */}
          <div className="border-t pt-6">
            <label className="block text-lg font-semibold text-gray-900 mb-4">
              🚀 Step 3: Generate Your PDF
            </label>
            <button
              onClick={handleConvert}
              disabled={!file || isConverting}
              className="w-full inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-semibold rounded-xl text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {isConverting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Converting Your PDF...
                </>
              ) : file ? (
                <>
                  <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Convert to PDF
                </>
              ) : (
                <>
                  <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Select a file to continue
                </>
              )}
            </button>
            {!file && (
              <p className="mt-3 text-sm text-center text-gray-500">
                Choose a Markdown file above to enable conversion
              </p>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
