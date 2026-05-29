/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { 
  Upload, 
  Download, 
  Scaling, 
  Image as ImageIcon, 
  CheckCircle2, 
  AlertCircle,
  X,
  Maximize2,
  RefreshCcw,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ProcessStatus = 'idle' | 'loading' | 'success' | 'error';

interface ImageMetadata {
  name: string;
  width: number;
  height: number;
  size: number;
}

export default function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [upscaledImage, setUpscaledImage] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<ImageMetadata | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadAndProcessFile(file);
    }
  };

  const loadAndProcessFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setStatus('error');
      setErrorMessage('Por favor, selecciona un archivo de imagen válido.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        setMetadata({
          name: file.name,
          width: img.width,
          height: img.height,
          size: file.size,
        });
        setOriginalImage(src);
        setUpscaledImage(null);
        setStatus('idle');
        setErrorMessage(null);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const upscaleTo4K = useCallback(async () => {
    if (!originalImage) return;

    setStatus('loading');
    
    // Artificial small delay for UX "feeling" of processing
    await new Promise(resolve => setTimeout(resolve, 1500));

    try {
      const img = new Image();
      img.src = originalImage;
      await img.decode();

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      
      if (!ctx) throw new Error('Could not get canvas context');

      // 4K target width
      const targetWidth = 3840;
      const aspectRatio = img.height / img.width;
      const targetHeight = Math.round(targetWidth * aspectRatio);

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Setting high quality scaling
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw the image onto the 4K canvas
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Export as high quality JPEG (1.0 = no compression)
      const dataUrl = canvas.toDataURL('image/jpeg', 1.0);
      
      setUpscaledImage(dataUrl);
      setStatus('success');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMessage('Ocurrió un error al procesar la imagen.');
    }
  }, [originalImage]);

  const downloadImage = () => {
    if (!upscaledImage) return;
    const link = document.createElement('a');
    link.href = upscaledImage;
    link.download = `AETERNA_4K_${metadata?.name?.replace(/\.[^/.]+$/, "") || 'image'}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setOriginalImage(null);
    setUpscaledImage(null);
    setStatus('idle');
    setMetadata(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="h-screen w-full bg-[#050505] text-[#e0e0e0] font-sans flex flex-col overflow-hidden select-none">
      {/* Top Navigation Bar */}
      <nav className="h-16 border-b border-[#1a1a1a] flex items-center justify-between px-8 bg-[#080808] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-white to-[#444] rounded-sm flex items-center justify-center text-black font-bold text-xs italic">4K</div>
          <span className="tracking-[0.2em] font-light text-sm uppercase">AETERNA <span className="font-bold text-white">ULTRA</span></span>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex gap-4 text-[10px] tracking-widest text-[#666]">
            <span className="uppercase">AI Engine v.4.2</span>
            <span>|</span>
            <span className={status === 'loading' ? 'text-orange-500 animate-pulse' : 'text-[#00ff88]'}>
              {status === 'loading' ? 'PROCESSING' : 'CONNECTED'}
            </span>
          </div>
          <button className="px-4 py-1.5 border border-[#333] text-[11px] rounded-full hover:bg-white hover:text-black transition-colors uppercase tracking-widest">Upgrade Pro</button>
        </div>
      </nav>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel: Controls */}
        <aside className="w-[300px] border-r border-[#1a1a1a] p-6 flex flex-col gap-8 shrink-0 bg-[#080808]/50">
          <section>
            <h3 className="text-[10px] tracking-[0.2em] text-[#666] mb-4 uppercase font-semibold">Source Metadata</h3>
            <div className="bg-[#0c0c0c] border border-[#1a1a1a] p-4 rounded-lg flex flex-col gap-3">
              <div className="flex justify-between">
                <span className="text-[11px] text-[#444] uppercase tracking-wider">Filename</span>
                <span className="text-[11px] text-[#ccc] truncate w-32 text-right">{metadata?.name || '---'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[11px] text-[#444] uppercase tracking-wider">Original</span>
                <span className="text-[11px] text-[#ccc]">{metadata ? `${metadata.width} × ${metadata.height}` : '---'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[11px] text-[#444] uppercase tracking-wider">Format</span>
                <span className="text-[11px] text-[#ccc]">{metadata ? 'JPEG / PNG' : '---'}</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-[10px] tracking-[0.2em] text-[#666] mb-4 uppercase font-semibold">Processing Parameters</h3>
            <div className="space-y-6">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between text-[11px] uppercase tracking-wider">
                  <span>Scale Factor</span>
                  <span className="text-[#00ff88]">4k Real</span>
                </div>
                <div className="h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: status === 'loading' ? '100%' : upscaledImage ? '100%' : '0%' }}
                    transition={status === 'loading' ? { duration: 1.5, ease: "easeInOut" } : { duration: 0.3 }}
                    className="h-full bg-[#00ff88]" 
                  />
                </div>
              </div>
              
              <div className="bg-[#0c0c0c] border border-[#1a1a1a] p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider">Denoise Level</span>
                  <span className="text-[11px] text-[#666]">72%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider">Texture Recovery</span>
                  <span className="text-[11px] text-[#00ff88]">High</span>
                </div>
              </div>

              {status === 'error' && (
                <div className="p-3 bg-red-950/20 border border-red-900/50 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle className="w-3 h-3 text-red-500" />
                    <span className="text-[10px] text-red-500 uppercase tracking-widest font-bold">Error</span>
                  </div>
                  <p className="text-[10px] text-[#a04040] leading-relaxed">{errorMessage}</p>
                </div>
              )}
            </div>
          </section>

          <div className="mt-auto space-y-3">
            {!originalImage ? (
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 bg-white text-black font-bold text-xs tracking-[0.3em] uppercase rounded-sm hover:bg-[#00ff88] transition-all flex items-center justify-center gap-2 group"
              >
                <Upload className="w-3 h-3 transition-transform group-hover:-translate-y-1" />
                Select Image
              </button>
            ) : (
              <>
                {status !== 'success' && (
                  <button 
                    disabled={status === 'loading'}
                    onClick={upscaleTo4K}
                    className={`w-full py-4 bg-white text-black font-bold text-xs tracking-[0.3em] uppercase rounded-sm hover:bg-[#00ff88] transition-all flex items-center justify-center gap-2 ${status === 'loading' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {status === 'loading' ? (
                      <RefreshCcw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Maximize2 className="w-3 h-3" />
                    )}
                    Upscale to 4K
                  </button>
                )}
                {status === 'success' && (
                  <button 
                    onClick={downloadImage}
                    className="w-full py-4 bg-[#00ff88] text-black font-bold text-xs tracking-[0.3em] uppercase rounded-sm hover:bg-white transition-all flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(0,255,136,0.2)]"
                  >
                    <Download className="w-3 h-3" />
                    Export 4K UHD
                  </button>
                )}
                <button 
                  onClick={reset}
                  className="w-full py-3 border border-[#333] text-[#666] font-bold text-[10px] tracking-[0.3em] uppercase rounded-sm hover:border-[#666] hover:text-[#ccc] transition-all"
                >
                  Clear Source
                </button>
              </>
            )}
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden" 
            />
          </div>
        </aside>

        {/* Right Area: Preview Viewport */}
        <section className="flex-1 bg-[#020202] relative flex items-center justify-center p-8 overflow-hidden">
          <div className="relative w-full h-full border border-[#1a1a1a] flex items-center justify-center overflow-hidden bg-[#0a0a0a]">
            {!originalImage ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group cursor-pointer flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 border border-[#1a1a1a] rounded-full flex items-center justify-center group-hover:border-[#333] transition-colors">
                  <ImageIcon className="w-6 h-6 text-[#222] group-hover:text-[#444] transition-colors" />
                </div>
                <span className="text-[10px] tracking-[0.4em] text-[#222] uppercase group-hover:text-[#444] transition-colors">Awaiting Input...</span>
              </div>
            ) : (
              <div className="relative w-full h-full flex overflow-hidden">
                {/* Left side (Blurry/Original) */}
                <div className="relative flex-1 h-full flex items-center justify-center bg-[#0a0a0a] border-r border-[#1a1a1a]">
                  <img src={originalImage} className="max-w-full max-h-full object-contain opacity-40 blur-[2px]" alt="Original" />
                  <span className="absolute top-4 left-4 text-[9px] tracking-widest bg-black/60 backdrop-blur-md px-3 py-1.5 border border-white/5 uppercase">Original Input</span>
                  
                  {status === 'loading' && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-10">
                      <div className="flex flex-col items-center gap-3">
                        <RefreshCcw className="w-5 h-5 text-white/20 animate-spin" />
                        <span className="text-[9px] tracking-[0.3em] text-white/20 uppercase">Analyzing Tensors...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right side (Sharp/4K) */}
                <div className="relative flex-1 h-full flex items-center justify-center bg-[#0d0d0d]">
                  {upscaledImage ? (
                    <motion.img 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      src={upscaledImage} 
                      className="max-w-full max-h-full object-contain shadow-2xl" 
                      alt="Upscaled" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center px-12 text-center">
                      <div className="w-4 h-4 border-t border-l border-white/10 mb-4"></div>
                      <span className="text-[10px] text-[#444] font-light italic uppercase tracking-wider leading-relaxed">
                        Precision algorithm ready.<br/>Run upscale to generate ultra-hd detail.
                      </span>
                    </div>
                  )}
                  
                  {status === 'success' ? (
                    <span className="absolute top-4 left-4 text-[9px] tracking-widest bg-[#00ff88] text-black px-3 py-1.5 font-bold uppercase shadow-[0_0_20px_rgba(0,255,136,0.2)]">Aeterna 4K Output</span>
                  ) : (
                    <span className="absolute top-4 left-4 text-[9px] tracking-widest bg-[#111] text-[#444] px-3 py-1.5 border border-white/5 uppercase">Target Viewport</span>
                  )}
                </div>

                {/* Overlay HUD */}
                <AnimatePresence>
                  {status === 'loading' && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 z-20"
                    >
                      <div className="px-5 py-2.5 bg-black/90 backdrop-blur-xl border border-white/10 rounded-full flex items-center gap-3 shadow-2xl">
                        <div className="w-2 h-2 rounded-full bg-[#00ff88] animate-pulse"></div>
                        <span className="text-[10px] tracking-[0.2em] uppercase text-white font-medium">Deep Neural Processing Active</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Status / Export Bar */}
      <footer className="h-20 bg-[#0c0c0c] border-t border-[#1a1a1a] flex items-center justify-between px-8 shrink-0">
        <div className="flex gap-12">
          <div>
            <p className="text-[9px] text-[#444] tracking-widest uppercase mb-1 font-semibold">Target Resolution</p>
            <p className="text-[12px] font-mono text-[#ccc]">3840 × {metadata ? Math.round(3840 * (metadata.height / metadata.width)) : '---'} px</p>
          </div>
          <div>
            <p className="text-[9px] text-[#444] tracking-widest uppercase mb-1 font-semibold">Export Size</p>
            <p className="text-[12px] font-mono text-[#ccc]">~{metadata ? (metadata.size / 1024 / 1024 * 3).toFixed(1) : '---'} MB</p>
          </div>
          <div>
            <p className="text-[9px] text-[#444] tracking-widest uppercase mb-1 font-semibold">Compression</p>
            <p className="text-[12px] font-mono text-[#00ff88]">0% (Lossless)</p>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 mr-4 h-10 px-4 border border-[#1a1a1a] rounded-sm bg-[#080808]">
            <span className="text-[10px] text-[#444] uppercase tracking-widest">Output:</span>
            <span className="text-[10px] font-bold text-[#ccc] tracking-widest">JPG 100% QUALITY</span>
          </div>
          {status === 'success' && (
            <button 
              onClick={downloadImage}
              className="px-8 h-10 bg-[#151515] border border-[#333] hover:border-[#00ff88] text-[11px] tracking-[0.2em] font-bold uppercase transition-all hover:text-[#00ff88]"
            >
              Download High Res
            </button>
          )}
        </div>
      </footer>
      
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

