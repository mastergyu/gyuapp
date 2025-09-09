
import React, { useState, useRef, useEffect, useCallback } from 'react';

interface ImageCropperProps {
  imageUrl: string;
  onComplete: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const ImageCropper: React.FC<ImageCropperProps> = ({ imageUrl, onComplete, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [crop, setCrop] = useState({ x: 25, y: 25, width: 50, height: 50 }); // in percentages
  const [dragInfo, setDragInfo] = useState<{ type: 'move' | 'resize'; handle: string; startX: number; startY: number; startCrop: typeof crop } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    const container = containerRef.current;
    if (!canvas || !image || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Fit image within container
    const contRatio = container.clientWidth / container.clientHeight;
    const imgRatio = image.naturalWidth / image.naturalHeight;
    let dispW, dispH;

    if (contRatio > imgRatio) {
      dispH = container.clientHeight;
      dispW = dispH * imgRatio;
    } else {
      dispW = container.clientWidth;
      dispH = dispW / imgRatio;
    }

    canvas.width = dispW;
    canvas.height = dispH;

    ctx.drawImage(image, 0, 0, dispW, dispH);

  }, []);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = imageUrl;
    image.onload = () => {
      imageRef.current = image;
      draw();
    };
  }, [imageUrl, draw]);

  useEffect(() => {
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  const handleMouseDown = (e: React.MouseEvent, type: 'move' | 'resize', handle = 'move') => {
    e.preventDefault();
    e.stopPropagation();
    setDragInfo({
      type,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragInfo || !canvasRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const dx = ((e.clientX - dragInfo.startX) / canvasRef.current.clientWidth) * 100;
    const dy = ((e.clientY - dragInfo.startY) / canvasRef.current.clientHeight) * 100;

    let newCrop = { ...dragInfo.startCrop };

    if (dragInfo.type === 'move') {
      newCrop.x = dragInfo.startCrop.x + dx;
      newCrop.y = dragInfo.startCrop.y + dy;
    } else { // resize
      const handle = dragInfo.handle;
      if (handle.includes('e')) newCrop.width = dragInfo.startCrop.width + dx;
      if (handle.includes('w')) {
        newCrop.width = dragInfo.startCrop.width - dx;
        newCrop.x = dragInfo.startCrop.x + dx;
      }
      if (handle.includes('s')) newCrop.height = dragInfo.startCrop.height + dy;
      if (handle.includes('n')) {
        newCrop.height = dragInfo.startCrop.height - dy;
        newCrop.y = dragInfo.startCrop.y + dy;
      }
    }
    
    // Clamp values
    newCrop.width = Math.max(5, Math.min(newCrop.width, 100));
    newCrop.height = Math.max(5, Math.min(newCrop.height, 100));
    newCrop.x = Math.max(0, Math.min(newCrop.x, 100 - newCrop.width));
    newCrop.y = Math.max(0, Math.min(newCrop.y, 100 - newCrop.height));

    setCrop(newCrop);
  }, [dragInfo]);

  const handleMouseUp = useCallback(() => {
    setDragInfo(null);
  }, []);

  useEffect(() => {
    if (dragInfo) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragInfo, handleMouseMove, handleMouseUp]);
  
  const handleConfirm = () => {
    const image = imageRef.current;
    if (!image) return;

    const tempCanvas = document.createElement('canvas');
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;
    
    const sx = (crop.x / 100) * image.naturalWidth;
    const sy = (crop.y / 100) * image.naturalHeight;
    const sWidth = (crop.width / 100) * image.naturalWidth;
    const sHeight = (crop.height / 100) * image.naturalHeight;

    tempCanvas.width = sWidth;
    tempCanvas.height = sHeight;

    ctx.drawImage(image, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
    
    onComplete(tempCanvas.toDataURL('image/png'));
  };

  const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
  const handleCursors: { [key: string]: string } = {
    n: 'n-resize', s: 's-resize', e: 'e-resize', w: 'w-resize',
    ne: 'ne-resize', nw: 'nw-resize', se: 'se-resize', sw: 'sw-resize'
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in-fast">
      <div className="w-full max-w-2xl bg-gray-950 border border-white/10 rounded-lg shadow-2xl flex flex-col">
        <div className="p-4 border-b border-white/10">
          <h2 className="text-lg font-semibold text-orange-500">Crop Face</h2>
          <p className="text-sm text-gray-400">Drag and resize the box to isolate the face.</p>
        </div>
        <div ref={containerRef} className="relative w-full h-96 flex items-center justify-center p-4">
          <canvas ref={canvasRef} className="max-w-full max-h-full" />
          <div
            className="absolute border-2 border-orange-500/80 bg-white/10 cursor-move"
            style={{
              left: `${crop.x}%`,
              top: `${crop.y}%`,
              width: `${crop.width}%`,
              height: `${crop.height}%`,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
            }}
            onMouseDown={(e) => handleMouseDown(e, 'move')}
          >
            {handles.map(handle => (
              <div
                key={handle}
                className={`absolute w-3 h-3 bg-orange-500 rounded-full border-2 border-black/50 handle-${handle}`}
                style={{ cursor: handleCursors[handle] }}
                onMouseDown={(e) => handleMouseDown(e, 'resize', handle)}
              />
            ))}
          </div>
        </div>
        <div className="p-4 bg-gray-900/50 flex justify-end gap-3">
          <button onClick={onCancel} className="py-2 px-4 bg-gray-800 text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-700 transition-colors">
            Cancel
          </button>
          <button onClick={handleConfirm} className="py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transition-colors">
            Confirm Crop
          </button>
        </div>
      </div>
       <style>{`
        .handle-n { top: -6px; left: 50%; transform: translateX(-50%); }
        .handle-s { bottom: -6px; left: 50%; transform: translateX(-50%); }
        .handle-e { right: -6px; top: 50%; transform: translateY(-50%); }
        .handle-w { left: -6px; top: 50%; transform: translateY(-50%); }
        .handle-ne { top: -6px; right: -6px; }
        .handle-nw { top: -6px; left: -6px; }
        .handle-se { bottom: -6px; right: -6px; }
        .handle-sw { bottom: -6px; left: -6px; }
      `}</style>
    </div>
  );
};

export default ImageCropper;
