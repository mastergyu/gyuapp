import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { GeneratedContent } from '../types';

interface ResultDisplayProps {
  content: GeneratedContent[];
  onUseImageAsInput: (content: GeneratedContent) => void;
  onImageClick: (imageUrl: string) => void;
  originalImageUrl: string | null;
}

type ViewMode = 'result' | 'side-by-side' | 'slider';
type TwoStepViewMode = 'result' | 'grid' | 'slider';
type ImageSelection = 'Original' | 'Line Art' | 'Final Result';

const ResultDisplay: React.FC<ResultDisplayProps> = ({ content, onUseImageAsInput, onImageClick, originalImageUrl }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('result');
  const [twoStepViewMode, setTwoStepViewMode] = useState<TwoStepViewMode>('result');
  
  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  
  const [sliderLeft, setSliderLeft] = useState<ImageSelection>('Original');
  const [sliderRight, setSliderRight] = useState<ImageSelection>('Final Result');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  const firstContent = content?.[0];

  const handleCopyToClipboard = useCallback(() => {
    if (!firstContent?.text) return;
    navigator.clipboard.writeText(firstContent.text).then(() => {
        setCopyStatus('copied');
        setTimeout(() => setCopyStatus('idle'), 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
  }, [firstContent]);


  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !sliderContainerRef.current) return;
      const rect = sliderContainerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const percent = (x / rect.width) * 100;
      setSliderPosition(percent);
    };

    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleMouseDown = () => setIsDragging(true);

  const downloadImage = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownload = (imageUrl: string) => {
    if (!imageUrl) return;
    const fileExtension = imageUrl.split(';')[0].split('/')[1] || 'png';
    downloadImage(imageUrl, `generated-image-${Date.now()}.${fileExtension}`);
  };

  const handleDownloadBoth = () => {
    if (firstContent.secondaryImageUrl) {
        downloadImage(firstContent.secondaryImageUrl, `line-art-${Date.now()}.png`);
    }
    if (firstContent.imageUrl) {
        downloadImage(firstContent.imageUrl, `final-result-${Date.now()}.png`);
    }
  };
  
  const handleDownloadComparison = useCallback(async () => {
    const imagesToLoad: {url: string | null, img: HTMLImageElement}[] = [
        { url: originalImageUrl, img: new Image() },
    ];
    // For two-step, add both results
    if (firstContent.secondaryImageUrl && firstContent.imageUrl) {
        imagesToLoad.push({ url: firstContent.secondaryImageUrl, img: new Image() });
        imagesToLoad.push({ url: firstContent.imageUrl, img: new Image() });
    } else if (firstContent.imageUrl) { // For single-step
        imagesToLoad.push({ url: firstContent.imageUrl, img: new Image() });
    }

    const validImages = imagesToLoad.filter(item => item.url);
    if (validImages.length < 2) return;

    const loadPromises = validImages.map(item => {
        item.img.crossOrigin = 'anonymous';
        item.img.src = item.url!;
        return new Promise(resolve => item.img.onload = resolve);
    });

    await Promise.all(loadPromises);
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const totalWidth = validImages.reduce((sum, item) => sum + item.img.width, 0);
    const maxHeight = Math.max(...validImages.map(item => item.img.height));

    canvas.width = totalWidth;
    canvas.height = maxHeight;
    
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let currentX = 0;
    for (const item of validImages) {
        ctx.drawImage(item.img, currentX, (maxHeight - item.img.height) / 2);
        currentX += item.img.width;
    }

    downloadImage(canvas.toDataURL('image/png'), `comparison-image-${Date.now()}.png`);

  }, [originalImageUrl, firstContent]);

  if (!firstContent) {
    return null;
  }

  // Handle text-only result (e.g., Image to Prompt)
  if (!firstContent.imageUrl && firstContent.text) {
    return (
      <div className="w-full h-full flex flex-col items-center gap-4 animate-fade-in">
        <div className="w-full flex-grow p-4 bg-gray-900 rounded-lg border border-white/10 font-mono text-sm overflow-auto">
          <pre className="text-gray-300 whitespace-pre-wrap break-words">{firstContent.text}</pre>
        </div>
        <div className="w-full flex flex-col md:flex-row gap-3 mt-2">
            <button
              onClick={handleCopyToClipboard}
              className="flex-1 py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transition-all duration-200 flex items-center justify-center gap-2"
            >
              {copyStatus === 'copied' ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" /><path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" /></svg>
                  <span>Copy Prompt</span>
                </>
              )}
            </button>
        </div>
      </div>
    );
  }
  
  if (content.length > 1) {
    return (
        <div className="w-full h-full flex flex-col items-center gap-4 animate-fade-in">
            <div className="w-full flex-grow grid grid-cols-1 md:grid-cols-2 gap-2 overflow-y-auto p-1">
                {content.map((item, index) => item.imageUrl && (
                    <div key={index} className="flex flex-col gap-2">
                        {item.title && (
                            <h3 className="text-xs font-semibold text-center text-gray-400 truncate" title={item.title}>
                                {item.title}
                            </h3>
                        )}
                        <div className="relative group rounded-lg overflow-hidden border border-white/10 bg-black flex items-center justify-center h-full">
                            <img 
                                src={item.imageUrl} 
                                alt={item.title || `Generated result ${index + 1}`} 
                                className="max-w-full max-h-full object-contain"
                            />
                            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                                <button
                                    onClick={() => onImageClick(item.imageUrl!)}
                                    className="w-40 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-md transition-colors duration-200 bg-white/10 hover:bg-white/20 backdrop-blur-lg"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                                    <span>Preview</span>
                                </button>
                                <button
                                    onClick={() => handleDownload(item.imageUrl!)}
                                    className="w-40 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-md transition-colors duration-200 bg-white/10 hover:bg-white/20 backdrop-blur-lg"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                    <span>Download</span>
                                </button>
                                <button
                                    onClick={() => onUseImageAsInput(item)}
                                    className="w-40 flex items-center justify-center gap-2 py-2 px-3 text-sm font-semibold rounded-md transition-colors duration-200 bg-gradient-to-r from-orange-500 to-yellow-400 text-black"
                                >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                    <span>Use as Input</span>
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
  }

  // Special view for two-step results
  if (firstContent.secondaryImageUrl && firstContent.imageUrl && originalImageUrl) {
    const imageMap: Record<ImageSelection, string> = {
        'Original': originalImageUrl,
        'Line Art': firstContent.secondaryImageUrl,
        'Final Result': firstContent.imageUrl,
    };
    const imageOptions: ImageSelection[] = ['Original', 'Line Art', 'Final Result'];

    const leftImageSrc = imageMap[sliderLeft];
    const rightImageSrc = imageMap[sliderRight];
    
    return (
       <div className="w-full h-full flex flex-col items-center gap-4 animate-fade-in">
        <div className="w-full flex justify-center">
            <div className="p-1 bg-gray-900 rounded-lg flex items-center gap-1">
                {(['result', 'grid', 'slider'] as TwoStepViewMode[]).map(mode => (
                <button
                    key={mode}
                    onClick={() => setTwoStepViewMode(mode)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors duration-200 ${
                    twoStepViewMode === mode
                        ? 'bg-gradient-to-r from-orange-500 to-yellow-400 text-black'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                >
                    {mode.replace(/\b\w/g, l => l.toUpperCase())}
                </button>
                ))}
            </div>
        </div>
        
        {twoStepViewMode === 'result' && (
            <div className="w-full h-full flex flex-col items-center gap-4 flex-grow">
                <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 gap-2 flex-grow">
                {[
                    { src: firstContent.secondaryImageUrl, label: 'Line Art' },
                    { src: firstContent.imageUrl, label: 'Final Result' },
                ].map(({ src, label }) => (
                    <div key={label} className="relative group rounded-lg overflow-hidden border border-white/10 bg-black flex items-center justify-center flex-col p-1 h-full">
                        <img src={src!} alt={label} className="max-w-full max-h-full object-contain" />
                        <div className="absolute bottom-1 right-1 text-xs bg-black/50 text-white px-2 py-1 rounded">{label}</div>
                        <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                            <button
                                onClick={() => onImageClick(src!)}
                                className="flex items-center justify-center gap-2 py-2 px-4 text-sm font-semibold rounded-lg transition-colors duration-200 bg-white/10 hover:bg-white/20 backdrop-blur-lg"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                                <span>Preview</span>
                            </button>
                        </div>
                    </div>
                ))}
                </div>
                <div className="w-full flex flex-col md:flex-row gap-3 mt-auto">
                    <button onClick={handleDownloadBoth} className="flex-1 py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                        Download Both
                    </button>
                    <button onClick={() => onUseImageAsInput({ ...firstContent, imageUrl: firstContent.secondaryImageUrl, title: 'Line Art' })} className="flex-1 py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                        Use Line Art as Input
                    </button>
                    <button onClick={() => onUseImageAsInput(firstContent)} className="flex-1 py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transition-all duration-200 flex items-center justify-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                        Use Final as Input
                    </button>
                </div>
            </div>
        )}

        {twoStepViewMode === 'grid' && (
             <div className="w-full h-full grid grid-cols-1 md:grid-cols-3 gap-2 flex-grow">
                {[
                    {src: originalImageUrl, label: 'Original'},
                    {src: firstContent.secondaryImageUrl, label: 'Line Art'},
                    {src: firstContent.imageUrl, label: 'Final Result'},
                ].map(({src, label}) => (
                    <div key={label} className="relative rounded-lg overflow-hidden border border-white/10 bg-black flex items-center justify-center flex-col p-1 h-full">
                        <img src={src} alt={label} className="max-w-full max-h-full object-contain"/>
                        <div className="absolute bottom-1 right-1 text-xs bg-black/50 text-white px-2 py-1 rounded">{label}</div>
                    </div>
                ))}
            </div>
        )}

        {twoStepViewMode === 'slider' && (
            <div className="w-full flex-grow flex flex-col gap-4">
                 <div className="flex items-center justify-center gap-4 text-sm">
                    <select value={sliderLeft} onChange={e => setSliderLeft(e.target.value as ImageSelection)} className="bg-gray-800 border-gray-700 border text-white rounded p-1">
                        {imageOptions.filter(o => o !== sliderRight).map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <span>vs</span>
                     <select value={sliderRight} onChange={e => setSliderRight(e.target.value as ImageSelection)} className="bg-gray-800 border-gray-700 border text-white rounded p-1">
                        {imageOptions.filter(o => o !== sliderLeft).map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                </div>
                <div ref={sliderContainerRef} onMouseDown={handleMouseDown} className="relative w-full h-full overflow-hidden rounded-lg cursor-ew-resize border border-white/10 select-none bg-black">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <img src={leftImageSrc} alt={sliderLeft} className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
                        <img src={rightImageSrc} alt={sliderRight} className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="absolute top-0 bottom-0 bg-orange-500 w-1 cursor-ew-resize" style={{ left: `calc(${sliderPosition}% - 2px)` }}>
                        <div className="absolute top-1/2 -translate-y-1/2 -left-3.5 bg-orange-500 h-8 w-8 rounded-full border-2 border-black flex items-center justify-center text-black">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>
                        </div>
                    </div>
                </div>
            </div>
        )}
         
         {twoStepViewMode !== 'result' && (
            <div className="w-full flex flex-col md:flex-row gap-3 mt-auto">
                <button
                onClick={handleDownloadComparison}
                className="flex-1 py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2"
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M5 4a1 1 0 00-2 0v7.268a2 2 0 000 3.464V16a1 1 0 102 0v-1.268a2 2 0 000-3.464V4zM11 4a1 1 0 10-2 0v1.268a2 2 0 000 3.464V16a1 1 0 102 0V8.732a2 2 0 000-3.464V4zM15 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1z" /></svg>
                <span>Download Comparison</span>
                </button>
                <button
                onClick={() => onUseImageAsInput(firstContent)}
                className="flex-1 py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2"
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                    <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
                </svg>
                <span>Use Final as Input</span>
                </button>
            </div>
         )}
       </div>
    );
  }

  // Fallback for single image result
  const ViewSwitcher = () => (
    <div className="w-full flex justify-center">
        <div className="p-1 bg-gray-900 rounded-lg flex items-center gap-1">
            {(['result', 'side-by-side', 'slider'] as ViewMode[]).map(mode => (
            <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors duration-200 ${
                viewMode === mode
                    ? 'bg-gradient-to-r from-orange-500 to-yellow-400 text-black'
                    : 'text-gray-300 hover:bg-gray-700'
                }`}
            >
                {mode.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </button>
            ))}
        </div>
    </div>
  );

  return (
    <div className="w-full h-full flex flex-col items-center gap-4 animate-fade-in">
      {firstContent.imageUrl && originalImageUrl && <ViewSwitcher />}
      
      <div className="w-full flex-grow relative">
        {viewMode === 'result' && firstContent.imageUrl && (
          <div 
            className="w-full h-full relative bg-black rounded-lg overflow-hidden shadow-inner group border border-white/10 flex items-center justify-center"
          >
            <img src={firstContent.imageUrl} alt="Generated result" className="max-w-full max-h-full object-contain" />
            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-4 p-4">
                <button
                    onClick={() => onImageClick(firstContent.imageUrl!)}
                    className="flex items-center justify-center gap-2 py-3 px-6 text-base font-semibold rounded-lg transition-colors duration-200 bg-white/10 hover:bg-white/20 backdrop-blur-lg"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>
                    <span>Preview</span>
                </button>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => handleDownload(firstContent.imageUrl!)}
                        className="flex items-center justify-center gap-2 py-2 px-4 text-sm font-semibold rounded-md transition-colors duration-200 bg-white/10 hover:bg-white/20 backdrop-blur-lg"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                        <span>Download</span>
                    </button>
                    <button
                        onClick={() => onUseImageAsInput(firstContent)}
                        className="flex items-center justify-center gap-2 py-2 px-4 text-sm font-semibold rounded-md transition-colors duration-200 bg-gradient-to-r from-orange-500 to-yellow-400 text-black"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                        <span>Use as Input</span>
                    </button>
                </div>
            </div>
          </div>
        )}

        {viewMode === 'side-by-side' && firstContent.imageUrl && originalImageUrl && (
          <div className="w-full h-full grid grid-cols-2 gap-2">
            <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                <img src={originalImageUrl} alt="Original" className="max-w-full max-h-full object-contain"/>
                <div className="absolute bottom-1 right-1 text-xs bg-black/50 text-white px-2 py-1 rounded">Original</div>
            </div>
            <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                <img src={firstContent.imageUrl} alt="Generated" className="max-w-full max-h-full object-contain"/>
                <div className="absolute bottom-1 right-1 text-xs bg-black/50 text-white px-2 py-1 rounded">Generated</div>
            </div>
          </div>
        )}

        {viewMode === 'slider' && firstContent.imageUrl && originalImageUrl && (
          <div ref={sliderContainerRef} onMouseDown={handleMouseDown} className="relative w-full h-full overflow-hidden rounded-lg cursor-ew-resize border border-white/10 select-none bg-black">
            <div className="absolute inset-0 flex items-center justify-center">
                <img src={originalImageUrl} alt="Original" className="max-w-full max-h-full object-contain" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
              <img src={firstContent.imageUrl} alt="Generated" className="max-w-full max-h-full object-contain" />
            </div>
            <div className="absolute top-0 bottom-0 bg-orange-500 w-1 cursor-ew-resize" style={{ left: `calc(${sliderPosition}% - 2px)` }}>
                <div className="absolute top-1/2 -translate-y-1/2 -left-3.5 bg-orange-500 h-8 w-8 rounded-full border-2 border-black flex items-center justify-center text-black">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>
                </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-full flex flex-col md:flex-row gap-3 mt-2">
        {firstContent.imageUrl && viewMode !== 'result' && (
          <>
            {viewMode === 'side-by-side' && (
                <button
                    onClick={handleDownloadComparison}
                    className="flex-1 py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2"
                >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M5 4a1 1 0 00-2 0v7.268a2 2 0 000 3.464V16a1 1 0 102 0v-1.268a2 2 0 000-3.464V4zM11 4a1 1 0 10-2 0v1.268a2 2 0 000 3.464V16a1 1 0 102 0V8.732a2 2 0 000-3.464V4zM15 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1z" /></svg>
                <span>Download Comparison</span>
              </button>
            )}
            <button
              onClick={() => handleDownload(firstContent.imageUrl!)}
              className="flex-1 py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              <span>Download Image</span>
            </button>
            <button
              onClick={() => onUseImageAsInput(firstContent)}
              className="flex-1 py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transform hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2"
            >
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2-2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
              </svg>
              <span>Use as Input</span>
            </button>
          </>
        )}
      </div>

      {firstContent.imageUrl && firstContent.text && (
        <p className="w-full text-center text-gray-400 bg-gray-900/50 p-3 rounded-md italic mt-4">
          "{firstContent.text}"
        </p>
      )}
    </div>
  );
};

const style = document.createElement('style');
style.innerHTML = `
  @keyframes fadeIn {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
  .animate-fade-in {
    animation: fadeIn 0.5s ease-out forwards;
  }
`;
document.head.appendChild(style);


export default ResultDisplay;