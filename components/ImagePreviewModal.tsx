import React, { useState, useEffect } from 'react';

interface ImagePreviewModalProps {
  imageUrl: string | null;
  onClose: () => void;
}

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ imageUrl, onClose }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Reset zoom/pan when image changes or modal is opened
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [imageUrl]);

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent modal from closing
    if (!imageUrl) return;
    const link = document.createElement('a');
    link.href = imageUrl;
    const fileExtension = imageUrl.split(';')[0].split('/')[1] || 'png';
    link.download = `generated-image-${Date.now()}.${fileExtension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!imageUrl) return;
    e.preventDefault();
    const newScale = scale - e.deltaY * 0.005;
    const clampedScale = Math.max(1, Math.min(newScale, 5)); // Clamp scale between 1x and 5x
    setScale(clampedScale);
    if (clampedScale <= 1) {
      setPosition({ x: 0, y: 0 }); // Reset position if zoomed all the way out
    }
  };

  const handleZoom = (direction: 'in' | 'out') => {
    const zoomFactor = 0.3;
    const newScale = direction === 'in' ? scale + zoomFactor : scale - zoomFactor;
    const clampedScale = Math.max(1, Math.min(newScale, 5));
    setScale(clampedScale);
    if (clampedScale <= 1) {
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleResetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return;
    e.preventDefault();
    setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  if (!imageUrl) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in-fast"
      onClick={onClose}
      onMouseMove={isDragging ? handleMouseMove : undefined}
      onMouseUp={isDragging ? handleMouseUp : undefined}
      onMouseLeave={isDragging ? handleMouseUp : undefined} // Stop dragging if mouse leaves window
    >
      <div
        className="relative max-w-4xl max-h-[85vh] w-full h-full flex-grow overflow-hidden" // Added overflow-hidden
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
      >
        <div
          onMouseDown={handleMouseDown}
          className="w-full h-full"
          style={{
            transform: `scale(${scale}) translate(${position.x}px, ${position.y}px)`,
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
          }}
        >
          <img
            src={imageUrl}
            alt="Generated result preview"
            className="w-full h-full object-contain"
            draggable="false" // Prevent native browser image dragging
          />
        </div>
        <button
          onClick={onClose}
          className="absolute top-2 right-2 z-20 p-2 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-red-600 transition-colors"
          aria-label="Close preview"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      <div className="flex-shrink-0 mt-4 flex items-center gap-4">
        <div className="flex items-center gap-2 p-1.5 bg-gray-950/80 backdrop-blur-md rounded-full text-white shadow-lg border border-white/10">
          <button onClick={() => handleZoom('out')} disabled={scale <= 1} className="p-1.5 rounded-full hover:bg-white/20 disabled:opacity-50 transition-colors" aria-label="Zoom out">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
          </button>
          <button onClick={handleResetZoom} disabled={scale <= 1} className="p-1.5 rounded-full hover:bg-white/20 disabled:opacity-50 transition-colors" aria-label="Reset zoom">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 0h-4m4 0l-5-5" />
            </svg>
          </button>
          <button onClick={() => handleZoom('in')} disabled={scale >= 5} className="p-1.5 rounded-full hover:bg-white/20 disabled:opacity-50 transition-colors" aria-label="Zoom in">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
        <button
          onClick={handleDownload}
          className="py-2 px-5 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
          <span>Download</span>
        </button>
      </div>
      <style>
        {`
          @keyframes fadeInFast {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .animate-fade-in-fast {
            animation: fadeInFast 0.2s ease-out forwards;
          }
        `}
      </style>
    </div>
  );
};

export default ImagePreviewModal;