import React, { useState, useRef, useEffect, useCallback } from 'react';
import { editImage } from '../services/geminiService';
import ErrorMessage from './ErrorMessage';
import ImagePreviewModal from './ImagePreviewModal';
import { downloadImage } from '../utils/fileUtils';

// --- TYPE DEFINITIONS ---
interface MagicCanvasProps {
    onBack: () => void;
}

type Layer = {
    id: string;
    name: string;
    type: 'image' | 'drawing';
    dataUrl: string;
    isVisible: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex: number;
};

type ChatMessage = {
    id: string;
    sender: 'user' | 'ai';
    text: string;
    generatedImageUrl?: string;
    references?: Pick<Layer, 'id' | 'dataUrl' | 'name'>[];
};

type ActiveTool = 'select' | 'draw';

type DragState = {
    type: 'move' | 'resize';
    layerId: string;
    handle: string; // e.g., 'n', 's', 'e', 'w', 'ne', ...
    startX: number;
    startY: number;
    startLayer: Layer;
};

type HistoryState = {
    layers: Layer[];
    selectedLayerIds: Set<string>;
};


// --- HELPER HOOK for Canvas Drawing ---
const useDrawingCanvas = (activeTool: ActiveTool, brushColor: string, brushSize: number) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const lastPosRef = useRef<{x: number, y: number} | null>(null);

    const getCoords = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
    }, []);

    const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (activeTool !== 'draw') return;
        const coords = getCoords(e);
        if (!coords) return;
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        setIsDrawing(true);
        lastPosRef.current = coords;
        
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }, [activeTool, brushColor, brushSize, getCoords]);

    const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing || activeTool !== 'draw') return;
        const coords = getCoords(e);
        const lastPos = lastPosRef.current;
        if (!coords || !lastPos) return;
        
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
        lastPosRef.current = coords;
    }, [isDrawing, activeTool, getCoords]);

    const getBoundingBox = (ctx: CanvasRenderingContext2D): { x: number, y: number, width: number, height: number } | null => {
        const data = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
        let minX = ctx.canvas.width, minY = ctx.canvas.height, maxX = -1, maxY = -1;
        
        for (let y = 0; y < ctx.canvas.height; y++) {
            for (let x = 0; x < ctx.canvas.width; x++) {
                if (data[(y * ctx.canvas.width + x) * 4 + 3] > 0) {
                    minX = Math.min(minX, x);
                    maxX = Math.max(maxX, x);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                }
            }
        }
        
        if (maxX === -1) return null; // Empty canvas
        return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
    };
    
    const stopStroke = useCallback(() => {
        if (!isDrawing) return;
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
            ctx.closePath();
        }
        setIsDrawing(false);
        lastPosRef.current = null;
    }, [isDrawing]);

    const finalizeAndClearDrawing = useCallback((): { dataUrl: string; x: number; y: number; width: number; height: number; } | null => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        
        const box = getBoundingBox(ctx);
        if (!box) {
            ctx.clearRect(0,0,canvas.width, canvas.height);
            return null;
        };

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = box.width;
        tempCanvas.height = box.height;
        const tempCtx = tempCanvas.getContext('2d')!;
        tempCtx.drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return { dataUrl: tempCanvas.toDataURL(), x: box.x, y: box.y, width: box.width, height: box.height };
    }, []);

    return { canvasRef, isDrawing, startDrawing, draw, stopStroke, finalizeAndClearDrawing };
};

// --- TUTORIAL MODAL SUB-COMPONENT ---
const TutorialModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [language, setLanguage] = useState<'id' | 'en'>('id');

    const toggleLanguage = () => setLanguage(prev => (prev === 'en' ? 'id' : 'en'));
    
    const content = {
      en: {
        title: "Magic Canvas Guide",
        langButton: "Lihat dalam Bahasa Indonesia",
        steps: [
          { title: "1. Toolbar", items: ["**Select Tool:** Click to select, move, and resize layers.", "**Draw Tool:** Sketch freely. Your sketch becomes a new layer when you switch tools.", "**Upload Image:** Add your own images to the canvas.", "**Undo/Redo:** Step backward or forward through your actions.", "**Delete:** Remove the currently selected layer(s)."] },
          { title: "2. The Canvas", items: ["This is your creative space. Layers can be moved and resized.", "**Select a layer** by clicking on it with the Select tool.", "**Select multiple layers** by holding Shift while clicking.", "**Resize a layer** by dragging the blue handles when it's selected."] },
          { title: "3. Layers Panel", items: ["See all your layers here, stacked from top to bottom.", "**Reorder layers** by dragging and dropping them in the list.", "The layer at the top of the list will appear in front on the canvas."] },
          { title: "4. AI Assistant", items: ["This is where the magic happens!", "**Select one or more layers** on the canvas to use as a reference for the AI.", "**Type a command** in the chat box, like 'add a hat' or 'make the background a sunny beach'.", "The AI will use your selected layers and prompt to generate a new image layer."] },
        ],
        close: "Got It, Let's Create!",
      },
      id: {
        title: "Panduan Magic Canvas",
        langButton: "View in English",
        steps: [
          { title: "1. Toolbar", items: ["**Alat Pilih:** Klik untuk memilih, memindahkan, dan mengubah ukuran lapisan.", "**Alat Gambar:** Buat sketsa bebas. Sketsa Anda menjadi lapisan baru saat Anda beralih alat.", "**Unggah Gambar:** Tambahkan gambar Anda sendiri ke kanvas.", "**Undo/Redo:** Mundur atau maju melalui tindakan Anda.", "**Hapus:** Hapus lapisan yang sedang dipilih."] },
          { title: "2. Kanvas", items: ["Ini adalah ruang kreatif Anda. Lapisan dapat dipindahkan dan diubah ukurannya.", "**Pilih lapisan** dengan mengkliknya menggunakan alat Pilih.", "**Pilih beberapa lapisan** dengan menahan tombol Shift saat mengklik.", "**Ubah ukuran lapisan** dengan menyeret pegangan biru saat lapisan dipilih."] },
          { title: "3. Panel Lapisan", items: ["Lihat semua lapisan Anda di sini, ditumpuk dari atas ke bawah.", "**Susun ulang lapisan** dengan menyeret dan melepaskannya dalam daftar.", "Lapisan di bagian atas daftar akan muncul di depan di kanvas."] },
          { title: "4. Asisten AI", items: ["Di sinilah keajaiban terjadi!", "**Pilih satu atau lebih lapisan** sebagai referensi untuk AI.", "**Ketik perintah** di kotak obrolan, seperti 'tambahkan topi' atau 'ubah latar belakang jadi pantai'.", "AI akan menggunakan lapisan dan perintah Anda untuk menghasilkan gambar baru."] },
        ],
        close: "Mengerti, Ayo Mulai!",
      },
    };
    const currentContent = content[language];

    if (!isOpen) return null;

    const formatText = (text: string) => {
        return text.split('**').map((part, index) => 
            index % 2 === 1 ? <strong key={index} className="font-bold text-orange-400">{part}</strong> : part
        );
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in-fast" onClick={onClose}>
            <div className="w-full max-w-2xl bg-gray-950 border border-white/10 rounded-lg shadow-2xl flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 border-b border-white/10 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-orange-500">{currentContent.title}</h2>
                    <button onClick={toggleLanguage} className="text-sm py-1 px-3 bg-gray-800 hover:bg-gray-700 rounded-md transition-colors">{currentContent.langButton}</button>
                </div>
                <div className="p-6 space-y-4 overflow-y-auto">
                    {currentContent.steps.map(step => (
                        <div key={step.title}><h3 className="text-lg font-bold text-gray-200 mb-2">{step.title}</h3><ul className="list-disc list-inside space-y-1 text-gray-300">{step.items.map((item, i) => <li key={i}>{formatText(item)}</li>)}</ul></div>
                    ))}
                </div>
                <div className="p-4 bg-gray-900/50 flex justify-end"><button onClick={onClose} className="py-2 px-6 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md hover:from-orange-600 hover:to-yellow-500 transition-colors">{currentContent.close}</button></div>
            </div>
        </div>
    );
};


// --- MAIN COMPONENT ---
const MagicCanvas: React.FC<MagicCanvasProps> = ({ onBack }) => {
    // State
    const [layers, setLayers] = useState<Layer[]>([]);
    const [selectedLayerIds, setSelectedLayerIds] = useState<Set<string>>(new Set());
    const [history, setHistory] = useState<HistoryState[]>([{ layers: [], selectedLayerIds: new Set() }]);
    const [historyIndex, setHistoryIndex] = useState(0);

    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTool, setActiveTool] = useState<ActiveTool>('select');
    const [brushColor, setBrushColor] = useState('#ef4444'); // Red
    const [brushSize, setBrushSize] = useState(5);
    const [dragState, setDragState] = useState<DragState | null>(null);
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
    const [isTutorialOpen, setIsTutorialOpen] = useState(false);

    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const chatHistoryRef = useRef<HTMLDivElement>(null);
    const dragLayerId = useRef<string | null>(null);
    const dragOverLayerId = useRef<string | null>(null);
    const layersRef = useRef(layers);
    const historyIndexRef = useRef(historyIndex);
    
    useEffect(() => { historyIndexRef.current = historyIndex; }, [historyIndex]);
    useEffect(() => { layersRef.current = layers; }, [layers]);
    
    const { canvasRef: drawingCanvasRef, isDrawing, startDrawing, draw, stopStroke, finalizeAndClearDrawing } = useDrawingCanvas(activeTool, brushColor, brushSize);

    // --- Effects ---
     useEffect(() => {
        const hasSeenTutorial = localStorage.getItem('magicCanvasTutorialSeen_v1');
        if (!hasSeenTutorial) {
            setIsTutorialOpen(true);
            localStorage.setItem('magicCanvasTutorialSeen_v1', 'true');
        }
    }, []);

    useEffect(() => {
        const state = history[historyIndex];
        if (state) {
            setLayers(state.layers);
            setSelectedLayerIds(state.selectedLayerIds);
        }
    }, [history, historyIndex]);

    const commitState = useCallback((newLayers: Layer[], newSelectedIds: Set<string>) => {
        setHistory(currentHistory => {
            const newHistory = currentHistory.slice(0, historyIndex + 1);
            newHistory.push({ layers: newLayers, selectedLayerIds: newSelectedIds });
            return newHistory;
        });
        setHistoryIndex(prev => prev + 1);
    }, [historyIndex]);
    
    useEffect(() => {
        setChatMessages([{
            id: 'initial', sender: 'ai', text: 'Selamat datang di Magic Canvas! Unggah gambar, gambar, dan beri tahu saya apa yang ingin Anda buat atau edit.'
        }]);
    }, []);
    
    useEffect(() => {
        const container = canvasContainerRef.current;
        if (!container) return;
        const resizeObserver = new ResizeObserver(entries => entries[0] && setCanvasSize(entries[0].contentRect));
        resizeObserver.observe(container);
        return () => resizeObserver.disconnect();
    }, []);


    useEffect(() => {
        if (chatHistoryRef.current) chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }, [chatMessages]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!dragState || !canvasContainerRef.current) return;
            const dx = e.clientX - dragState.startX;
            const dy = e.clientY - dragState.startY;
            setLayers(prev => prev.map(l => {
                if (l.id !== dragState.layerId) return l;
                let { x, y, width, height } = dragState.startLayer;
                if (dragState.type === 'move') { x += dx; y += dy; } 
                else {
                    const handle = dragState.handle;
                    if (handle.includes('e')) width += dx;
                    if (handle.includes('w')) { width -= dx; x += dx; }
                    if (handle.includes('s')) height += dy;
                    if (handle.includes('n')) { height -= dy; y += dy; }
                }
                return { ...l, x, y, width: Math.max(20, width), height: Math.max(20, height) };
            }));
        };
        const handleMouseUp = () => {
            if (dragState) {
                commitState(layersRef.current, selectedLayerIds);
                setDragState(null);
            }
        };
        if (dragState) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [dragState, commitState, selectedLayerIds]);

    // --- Handlers ---
    const handleUndo = () => historyIndex > 0 && setHistoryIndex(prev => prev - 1);
    const handleRedo = () => historyIndex < history.length - 1 && setHistoryIndex(prev => prev + 1);
    
    const addLayer = useCallback((layer: Omit<Layer, 'id' | 'zIndex'>) => {
        setHistory(currentHistory => {
            const newHistory = currentHistory.slice(0, historyIndexRef.current + 1);
            const lastState = newHistory[newHistory.length - 1] || { layers: [], selectedLayerIds: new Set() };
            const currentLayers = lastState.layers;

            const newLayer: Layer = {
                id: `${layer.type}-${Date.now()}`,
                zIndex: (currentLayers.length > 0 ? Math.max(...currentLayers.map(l => l.zIndex)) : 0) + 1,
                ...layer,
            };

            const newLayers = [...currentLayers, newLayer];
            newHistory.push({ layers: newLayers, selectedLayerIds: new Set([newLayer.id]) });
            return newHistory;
        });
        setHistoryIndex(prev => prev + 1);
    }, []);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const files = Array.from(e.target.files);

        const filePromises = files.map((file, index) => {
            return new Promise<Omit<Layer, 'id' | 'zIndex'>>((resolve) => {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const dataUrl = event.target?.result as string;
                    const img = new Image();
                    img.onload = () => {
                        const MAX_DIM = 300;
                        let { width, height } = img;
                        if (width > MAX_DIM || height > MAX_DIM) {
                            if (width > height) {
                                height *= MAX_DIM / width;
                                width = MAX_DIM;
                            } else {
                                width *= MAX_DIM / height;
                                height = MAX_DIM;
                            }
                        }
                        resolve({
                            name: file.name,
                            type: 'image',
                            dataUrl,
                            isVisible: true,
                            x: 20 + (index * 30),
                            y: 20 + (index * 30),
                            width,
                            height,
                        });
                    };
                    img.src = dataUrl;
                };
                reader.readAsDataURL(file);
            });
        });

        Promise.all(filePromises).then((newLayersData) => {
            setHistory(currentHistory => {
                const newHistory = currentHistory.slice(0, historyIndexRef.current + 1);
                const lastState = newHistory[newHistory.length - 1] || { layers: [], selectedLayerIds: new Set() };
                const currentLayers = [...lastState.layers];
                let maxZIndex = currentLayers.length > 0 ? Math.max(...currentLayers.map(l => l.zIndex)) : 0;
                const addedLayerIds: string[] = [];
                
                newLayersData.forEach((layerData, i) => {
                    const newLayer: Layer = {
                        ...layerData,
                        id: `${layerData.type}-${Date.now()}-${i}`,
                        zIndex: maxZIndex + 1,
                    };
                    currentLayers.push(newLayer);
                    addedLayerIds.push(newLayer.id);
                    maxZIndex++;
                });

                newHistory.push({ layers: currentLayers, selectedLayerIds: new Set(addedLayerIds) });
                return newHistory;
            });
            setHistoryIndex(prev => prev + 1);
        });

        e.target.value = '';
    };

    const selectLayer = useCallback((layerId: string, isMulti: boolean) => {
        setActiveTool('select');
        const newSelectedIds = isMulti ? new Set(selectedLayerIds) : new Set<string>();
        if (isMulti && newSelectedIds.has(layerId)) newSelectedIds.delete(layerId);
        else newSelectedIds.add(layerId);
        const maxZ = (layers.length > 0 ? Math.max(...layers.map(l => l.zIndex)) : 0);
        const newLayers = layers.map(l => l.id === layerId && !isMulti ? {...l, zIndex: maxZ + 1} : l);
        commitState(newLayers, newSelectedIds);
    }, [layers, selectedLayerIds, commitState]);

    const finalizeCurrentDrawing = useCallback(() => {
        const newDrawing = finalizeAndClearDrawing();
        if (newDrawing) addLayer({ name: 'Drawing', type: 'drawing', dataUrl: newDrawing.dataUrl, isVisible: true, ...newDrawing });
    }, [finalizeAndClearDrawing, addLayer]);
    
    const handleToolChange = (newTool: ActiveTool) => {
        if (activeTool === 'draw' && newTool !== 'draw') finalizeCurrentDrawing();
        setActiveTool(newTool);
    };
    
    const handleDeleteSelected = () => {
        const newLayers = layers.filter(l => !selectedLayerIds.has(l.id));
        commitState(newLayers, new Set());
    };

    const handleLayerListDragStart = (e: React.DragEvent, layerId: string) => {
        dragLayerId.current = layerId;
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleLayerDragOver = (e: React.DragEvent, layerId: string) => {
        e.preventDefault();
        dragOverLayerId.current = layerId;
    };

    const handleLayerDrop = () => {
        const draggedId = dragLayerId.current, overId = dragOverLayerId.current;
        if (!draggedId || !overId || draggedId === overId) return;
        const listOrder = [...layers].sort((a, b) => b.zIndex - a.zIndex);
        const draggedIndex = listOrder.findIndex(l => l.id === draggedId);
        const overIndex = listOrder.findIndex(l => l.id === overId);
        if (draggedIndex === -1 || overIndex === -1) return;
        const [draggedItem] = listOrder.splice(draggedIndex, 1);
        listOrder.splice(overIndex, 0, draggedItem);
        const newLayers = listOrder.reverse().map((layer, index) => ({ ...layer, zIndex: index + 1 }));
        commitState(newLayers, selectedLayerIds);
        dragLayerId.current = null;
        dragOverLayerId.current = null;
    };

    const handleLayerCanvasDragStart = (e: React.MouseEvent, type: DragState['type'], layer: Layer, handle: string = 'move') => {
        e.preventDefault();
        e.stopPropagation();
        setDragState({ type, layerId: layer.id, handle, startX: e.clientX, startY: e.clientY, startLayer: layer });
    };

    const handleSelectAllLayers = () => {
        if (layers.length === 0) return;
        const allLayerIds = new Set(layers.map(l => l.id));
        if (selectedLayerIds.size === layers.length) {
            // If all are selected, deselect all
            commitState(layers, new Set<string>());
        } else {
            // Otherwise, select all
            commitState(layers, allLayerIds);
        }
    };

    const handleSendMessage = async () => {
        if (!userInput.trim() || isLoading) return;
        const visibleSelectedLayers = layers.filter(l => selectedLayerIds.has(l.id) && l.isVisible);
        if (visibleSelectedLayers.length === 0) return setError("Silakan pilih setidaknya satu lapisan sebagai referensi.");
        
        const prompt = userInput;
        setUserInput('');
        setError(null);
        setIsLoading(true);
        const references = visibleSelectedLayers.map(l => ({id: l.id, dataUrl: l.dataUrl, name: l.name}));
        setChatMessages(prev => [...prev, { id: `user-${Date.now()}`, sender: 'user', text: prompt, references }]);
        
        try {
            const compositeCanvas = document.createElement('canvas');
            const ctx = compositeCanvas.getContext('2d');
            if (!ctx) throw new Error("Could not create canvas context.");

            const minX = Math.min(...visibleSelectedLayers.map(l => l.x)), minY = Math.min(...visibleSelectedLayers.map(l => l.y));
            const maxX = Math.max(...visibleSelectedLayers.map(l => l.x + l.width)), maxY = Math.max(...visibleSelectedLayers.map(l => l.y + l.height));
            compositeCanvas.width = maxX - minX;
            compositeCanvas.height = maxY - minY;

            const loadedImages = await Promise.all(visibleSelectedLayers.sort((a, b) => a.zIndex - b.zIndex).map(layer => new Promise<HTMLImageElement>(r => {
                const img = new Image(); img.onload = () => r(img); img.onerror = () => r(new Image()); img.src = layer.dataUrl;
            })));
            visibleSelectedLayers.forEach((layer, index) => ctx.drawImage(loadedImages[index], layer.x - minX, layer.y - minY, layer.width, layer.height));

            const finalPrompt = `ATURAN KRITIS: Output Anda HARUS HANYA satu gambar akhir yang sudah diedit. JANGAN, dalam kondisi apa pun, sertakan gambar input asli dalam output Anda. Jangan menampilkannya berdampingan, menyematkannya, membingkainya, atau mengecilkannya. Output harus merupakan modifikasi langsung dari input, seolah-olah Anda menyimpan perubahan di atas file asli. Permintaan pengguna adalah: "${prompt}"`;
            const result = await editImage(compositeCanvas.toDataURL('image/png').split(',')[1], 'image/png', finalPrompt, null, null);
            
            setChatMessages(prev => [...prev, { id: `ai-${Date.now()}`, sender: 'ai', text: result.text || 'Berikut adalah gambar yang dihasilkan.', generatedImageUrl: result.imageUrl || undefined }]);
            if (result.imageUrl) {
                const img = new Image();
                img.onload = () => addLayer({ name: `Generated: ${prompt.substring(0, 20)}...`, type: 'image', dataUrl: result.imageUrl!, isVisible: true, x: minX, y: minY, width: compositeCanvas.width, height: compositeCanvas.height });
                img.src = result.imageUrl;
            } else if (!result.text) throw new Error("AI tidak mengembalikan gambar. Ini mungkin karena kebijakan keamanan atau perintah yang tidak jelas.");
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "Terjadi kesalahan.";
            setError(errorMessage);
            setChatMessages(prev => [...prev, { id: `ai-err-${Date.now()}`, sender: 'ai', text: `Maaf, saya mengalami masalah: ${errorMessage}` }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    const sortedLayersForList = [...layers].sort((a, b) => b.zIndex - a.zIndex);
    const resizeHandles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;
    const allSelected = layers.length > 0 && selectedLayerIds.size === layers.length;

    return (
        <div className="flex flex-col gap-4 text-gray-200">
            <TutorialModal isOpen={isTutorialOpen} onClose={() => setIsTutorialOpen(false)} />
            <div className="flex justify-between items-center px-4">
                <button onClick={onBack} className="flex items-center gap-2 text-orange-400 hover:text-orange-300 transition-colors duration-200">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Kembali
                </button>
                <h1 className="text-xl font-bold text-gray-300">Magic Canvas</h1>
                <div></div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_350px] gap-4 h-[80vh]">
                <div className="lg:col-auto panel-space p-2 rounded-xl flex lg:flex-col items-center gap-2">
                    <button onClick={() => handleToolChange('select')} className={`p-3 rounded-lg transition-colors ${activeTool === 'select' ? 'bg-orange-500 text-black' : 'bg-gray-800 hover:bg-gray-700'}`} title="Select & Move (V)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11" /></svg></button>
                    <button onClick={() => handleToolChange('draw')} className={`p-3 rounded-lg transition-colors ${activeTool === 'draw' ? 'bg-orange-500 text-black' : 'bg-gray-800 hover:bg-gray-700'}`} title="Draw (B)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg></button>
                    <input ref={fileInputRef} id="magic-canvas-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} multiple />
                    <button onClick={() => { if (activeTool === 'draw') finalizeCurrentDrawing(); fileInputRef.current?.click(); }} className="p-3 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors" title="Upload Image (I)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg></button>
                    <div className="my-1 border-b border-gray-700 w-full lg:w-auto lg:h-auto lg:border-r"></div>
                    <button onClick={handleUndo} disabled={!canUndo} className="p-3 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Undo (Ctrl+Z)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M11 15l-3-3m0 0l3-3m-3 3h8a5 5 0 000-10H6" /></svg></button>
                    <button onClick={handleRedo} disabled={!canRedo} className="p-3 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Redo (Ctrl+Y)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 15l3-3m0 0l-3-3m3 3H8a5 5 0 000 10h1" /></svg></button>
                    <button onClick={handleDeleteSelected} disabled={selectedLayerIds.size === 0} className="p-3 rounded-lg bg-gray-800 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Delete (Del)"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    <div className="flex-grow"></div>
                    <button onClick={() => setIsTutorialOpen(true)} className="p-3 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors" title="Help"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></button>
                </div>
                
                <div className="lg:col-auto panel-space rounded-xl relative overflow-hidden" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                    <div ref={canvasContainerRef} className="w-full h-full relative" onMouseDown={() => activeTool === 'select' && commitState(layers, new Set<string>())}>
                        {sortedLayers.map(layer => layer.isVisible && (<div key={layer.id} className={`absolute select-none ${activeTool === 'select' ? 'cursor-grab active:cursor-grabbing' : ''} ${selectedLayerIds.has(layer.id) ? 'outline outline-2 outline-blue-500' : ''}`} style={{ left: layer.x, top: layer.y, width: layer.width, height: layer.height, zIndex: layer.zIndex }} onMouseDown={(e) => { e.stopPropagation(); if(activeTool === 'select') { selectLayer(layer.id, e.shiftKey); handleLayerCanvasDragStart(e, 'move', layer); }}}>
                            <img src={layer.dataUrl} className="w-full h-full object-contain pointer-events-none" alt={layer.name} />
                            {selectedLayerIds.has(layer.id) && activeTool === 'select' && resizeHandles.map(handle => (<div key={handle} className={`absolute w-3 h-3 bg-blue-500 rounded-full border-2 border-slate-900 handle-${handle}`} onMouseDown={(e) => handleLayerCanvasDragStart(e, 'resize', layer, handle)} />))}
                        </div>))}
                         <canvas ref={drawingCanvasRef} className={`absolute inset-0 z-50 ${activeTool === 'draw' ? 'cursor-crosshair' : 'pointer-events-none'}`} width={canvasSize.width} height={canvasSize.height} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopStroke} onMouseLeave={isDrawing ? stopStroke : undefined} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopStroke} />
                    </div>
                </div>

                <div className="lg:col-auto panel-space p-4 rounded-xl flex flex-col min-h-0">
                    <div className="flex-shrink-0">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-semibold text-gray-300">Lapisan</h3>
                            <button onClick={handleSelectAllLayers} disabled={layers.length === 0} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                {allSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}
                            </button>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2" onDrop={handleLayerDrop} onDragOver={(e) => e.preventDefault()}>
                            {sortedLayersForList.map(layer => (<div key={layer.id} draggable onDragStart={(e) => handleLayerListDragStart(e, layer.id)} onDragOver={(e) => handleLayerDragOver(e, layer.id)} onClick={(e) => {e.stopPropagation(); selectLayer(layer.id, e.shiftKey)}} className={`bg-gray-800 p-2 rounded-md flex items-center gap-3 cursor-grab active:cursor-grabbing transition-colors hover:bg-gray-700 ${selectedLayerIds.has(layer.id) ? 'ring-2 ring-blue-500' : ''}`}>
                                <div className="w-10 h-10 bg-black rounded flex-shrink-0"><img src={layer.dataUrl} alt={layer.name} className="w-full h-full object-contain pointer-events-none" /></div>
                                <p className="text-sm font-medium truncate flex-grow pointer-events-none">{layer.name}</p>
                            </div>))}
                            {layers.length === 0 && <p className="text-sm text-gray-500">Belum ada lapisan.</p>}
                        </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-700 flex flex-col flex-grow min-h-0">
                        <h3 className="text-lg font-semibold text-gray-300 mb-2">Asisten AI</h3>
                        <div ref={chatHistoryRef} className="flex-grow bg-gray-900/50 p-3 rounded-lg overflow-y-auto space-y-4">
                            {chatMessages.map(msg => (<div key={msg.id} className={`flex flex-col gap-2 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>{msg.references && msg.references.length > 0 && (<div className="flex gap-1.5 p-1 rounded-md bg-orange-900/50"><span className="text-xs text-orange-300 font-semibold self-center mr-1">Ref:</span>{msg.references.map(ref => (<div key={ref.id} className="w-8 h-8 rounded border border-orange-700 p-0.5" title={ref.name}><img src={ref.dataUrl} className="w-full h-full object-contain rounded-sm"/></div>))}</div>)}<div className={`max-w-sm rounded-xl px-3 py-2 ${msg.sender === 'user' ? 'bg-orange-600' : 'bg-gray-700'}`}><p className="text-sm">{msg.text}</p></div>{msg.generatedImageUrl && (<div className="bg-gray-700 p-2 rounded-xl flex flex-col gap-2 max-w-sm"><img src={msg.generatedImageUrl} alt="Generated by AI" className="rounded-md cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setPreviewImageUrl(msg.generatedImageUrl!)} /><button onClick={() => downloadImage(msg.generatedImageUrl!, `magic-canvas-${Date.now()}.png`)} className="w-full text-xs py-1.5 px-2 bg-gray-800 hover:bg-gray-600 rounded-md font-semibold flex items-center justify-center gap-2 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>Download</button></div>)}</div>))}
                            {isLoading && <div className="flex justify-start"><div className="rounded-xl px-4 py-3 bg-gray-700 flex items-center gap-2"><span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span><span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span><span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse"></span></div></div>}
                        </div>
                        {error && <div className="mt-2"><ErrorMessage message={error} /></div>}
                        <div className="mt-2 flex items-center gap-2">
                            <input type="text" value={userInput} onChange={(e) => setUserInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Jelaskan apa yang Anda inginkan..." className="w-full p-2 bg-gray-900 border border-gray-700 rounded-lg focus:ring-1 focus:ring-orange-500" disabled={isLoading} />
                            <button onClick={handleSendMessage} disabled={isLoading || !userInput.trim()} className="p-2 bg-gray-700 rounded-lg disabled:opacity-50 hover:bg-orange-600 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg></button>
                        </div>
                    </div>
                </div>
            </div>
            <ImagePreviewModal imageUrl={previewImageUrl} onClose={() => setPreviewImageUrl(null)} />
            <style>{`.handle-n{top:-6px;left:50%;transform:translateX(-50%);cursor:n-resize}.handle-s{bottom:-6px;left:50%;transform:translateX(-50%);cursor:s-resize}.handle-e{right:-6px;top:50%;transform:translateY(-50%);cursor:e-resize}.handle-w{left:-6px;top:50%;transform:translateY(-50%);cursor:w-resize}.handle-ne{top:-6px;right:-6px;cursor:ne-resize}.handle-nw{top:-6px;left:-6px;cursor:nw-resize}.handle-se{bottom:-6px;right:-6px;cursor:se-resize}.handle-sw{bottom:-6px;left:-6px;cursor:sw-resize}`}</style>
        </div>
    );
};

export default MagicCanvas;
