import React, { useState, useRef, useEffect, useCallback } from 'react';
import { editImage } from '../services/geminiService';
import ErrorMessage from './ErrorMessage';
import ImageCropper from './ImageCropper'; // Import the cropper

declare var fabric: any;

// --- TYPE DEFINITIONS ---
interface CanvasEditorProps {
    onBack: () => void;
}
type ActiveTool = 'select' | 'pan' | 'draw' | 'rectangle' | 'circle' | 'triangle' | 'arrow' | 'text';

interface QuickPrompt {
    name: string;
    prompt: string;
}

// --- CONSTANTS ---
const QUICK_PROMPTS: QuickPrompt[] = [
    { name: 'Image to Figure', prompt: 'Turn this photo into a character figure. Behind it, place a box with the character’s image printed on it, and a computer showing the Blender modeling process on its screen. In front of the box, add a round plastic base with the character figure standing on it. Set the scene indoors if possible.' },
    { name: 'Change Character Perspective', prompt: 'Change the camera angle to a high-angled selfie perspective looking down at the woman, while preserving her exact facial features, expression, and clothing. Maintain the same living room interior background with the sofa, natural lighting, and overall photographic composition and style.' },
    { name: 'Architecture to Model', prompt: 'Convert this photo into an architecture model. Behind the model, there should be a cardboard box with an image of the architecture from the photo on it. There should also be a computer, with the content on the computer screen showing the Blender modeling process of the figurine. In front of the cardboard box, place a cardstock and put the architecture model from the photo I provided on it. I hope the PVC material can be clearly presented. It would be even better if the background is indoors.' },
    { name: 'Combine Objects', prompt: 'Combine them.' },
    { name: 'High-Res Restoration', prompt: 'Enhance this image to high resolution.' },
    { name: 'Image to Line Art', prompt: 'Turn this into a hand-drawn line sketch.' },
    { name: 'Color with Palette', prompt: 'Accurately color this image using the provided color palette.' },
    { name: 'Generate Character Sheet', prompt: 'Generate a full character design sheet including:\n\nProportion settings (height comparisons, head-to-body ratios, etc.)\n\nThree views (front, side, back)\n\nExpression sheet\n\nPose sheet with common poses\n\nCostume design' },
    { name: 'Virtual/Reality Blend', prompt: 'Add a couple sitting on the seats, happily drinking coffee and talking, drawn in a cute illustration style with bold outlines.' },
    { name: 'Anime to Photorealistic', prompt: 'Generate a highly detailed photo of a girl cosplaying this illustration, at Comiket. Exactly replicate the same pose, body posture, hand gestures, facial expression, and camera framing as in the original illustration. Keep the same angle, perspective, and composition, without any deviation.' },
    { name: 'Pose Reference', prompt: 'Accurately replace the character’s pose with the pose from the reference image, in a professional photo studio setting.' },
    { name: 'Image to Action Figure', prompt: 'Transform the person in the photo into an action figure, styled after [CHARACTER_NAME] from [SOURCE / CONTEXT]. Next to the figure, display the accessories including [ITEM_1], [ITEM_2], and [ITEM_3]. On the top of the toy box, write "[BOX_LABEL_TOP]", and underneath it, "[BOX_LABEL_BOTTOM]". Place the box in a [BACKGROUND_SETTING] environment. Visualize this in a highly realistic way with attention to fine details.' },
    { name: 'Image to Funko Pop', prompt: 'Transform the person in the photo into the style of a Funko Pop figure packaging box, presented in an isometric perspective. Label the packaging with the title \'ZHOGUE\'. Inside the box, showcase the figure based on the person in the photo, accompanied by their essential items. Next to the box, also display the actual figure itself outside of the packaging, rendered in a realistic and lifelike style.' },
    { name: 'Image to LEGO', prompt: 'Transform the person in the photo into the style of a LEGO minifigure packaging box, presented in an isometric perspective. Label the packaging with the title \'ZHOGUE\'. Inside the box, showcase the LEGO minifigure based on the person in the photo, accompanied by their essential items as LEGO accessories. Next to the box, also display the actual LEGO minifigure itself outside of the packaging, rendered in a realistic and lifelike style.' },
    { name: 'Image to Knit Doll', prompt: 'A close-up, professionally composed photograph showing a handmade crocheted yarn doll being gently held in both hands. The doll has a rounded shape and an adorable chibi-style appearance, with vivid color contrasts and rich details. The hands holding the doll appear natural and tender, with clearly visible finger posture, and the skin texture and light-shadow transitions look soft and realistic, conveying a warm, tangible touch. The background is slightly blurred, depicting an indoor setting with a warm wooden tabletop and natural light streaming in through a window, creating a cozy and intimate atmosphere. The overall image conveys a sense of exquisite craftsmanship and a cherished, heartwarming emotion.' },
    { name: 'Image to Barbie Doll', prompt: 'Transform the person in the photo into the style of a Barbie doll packaging box, presented in an isometric perspective. Label the packaging with the title \'ZHOGUE\'. Inside the box, showcase the Barbie doll version of the person from the photo, accompanied by their essential items designed as stylish Barbie accessories. Next to the box, also display the actual Barbie doll itself outside of the packaging, rendered in a realistic and lifelike style, resembling official Barbie promotional renders.' },
    { name: 'Anything to Gundam', prompt: 'Transform the person in the photo into the style of a Gundam model kit packaging box, presented in an isometric perspective. Label the packaging with the title \'ZHOGUE\'. Inside the box, showcase a Gundam-style mecha version of the person from the photo, accompanied by their essential items redesigned as futuristic mecha accessories. The packaging should resemble authentic Gunpla boxes, with technical illustrations, instruction-manual style details, and sci-fi typography. Next to the box, also display the actual Gundam-style mecha figure itself outside of the packaging, rendered in a realistic and lifelike style, similar to official Bandai promotional renders.' },
    { name: 'Cyber-Baby Generator', prompt: 'Generate the professional photograph of what the child of the two people in the images would look like.' },
    { name: 'Product Design to Reality', prompt: 'Turn this illustration of a perfume into a realistic version, frosted glass bottle with a marble cap.' },
    { name: 'Photo to Pro Shot', prompt: 'Transform the person in the photo into a highly stylized ultra-realistic portrait, with sharp facial features and flawless fair skin, standing confidently against a bold green gradient background. Dramatic, cinematic lighting highlights her facial structure, evoking the look of a luxury fashion magazine cover. Editorial photography style, high-detail, 4K resolution, symmetrical composition, minimalistic background.' },
    { name: 'Lighting Reference', prompt: 'Replace the lighting in the original image with the lighting from the reference image, in a professional photography style.' },
    { name: 'Generate Painting Process', prompt: 'Create a 4-panel image showing the painting process:\n\n1. Line sketch\n2. Flat colors\n3. Shadows\n4. Final detailing\n(no text).' },
    { name: 'Any Style to Realistic', prompt: 'Turn this illustration into a realistic version.' },
    { name: 'Image to Keychain', prompt: 'Turn this photo into a cute flat acrylic keychain, a flat rubber keychain, or a small charm, and digitally attach it to the bag shown in the photo.' },
    { name: 'Superimpose Effects', prompt: 'Overlay the visual effects from the effect image onto the photo.' },
    { name: 'Product Packaging Mockup', prompt: 'Apply the image onto a product packaging box and place it in a minimalist photography set.' },
    { name: 'Virtual Makeup Try-on', prompt: 'Apply the makeup style from the reference image onto the person, while keeping the original pose intact.' },
    { name: 'Expression Reference', prompt: 'Replace the person’s facial expression with the expression from the reference image.' },
    { name: 'Refine Image', prompt: 'Subtly enhance the quality, lighting, and detail of the image to make it look more professional and polished, without changing the subject or composition.' },
    { name: 'Couple Image', prompt: 'Combine the two provided photos into a single image where the two people appear together as a couple. Keep their exact facial features, hairstyles, expressions, skin tones, and clothing unchanged. Do not alter their outfits or personal identity details. Place them close to each other in a natural pose, with realistic interaction such as sitting side by side or standing next to each other, evoking the feeling of being a couple. The background should be softly blended to match both photos into a coherent indoor scene with natural lighting.' },
];

const CanvasEditor: React.FC<CanvasEditorProps> = ({ onBack }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fabricCanvasRef = useRef<any>(null);
    const canvasContainerRef = useRef<HTMLDivElement>(null);
    
    const [activeTool, setActiveTool] = useState<ActiveTool>('select');
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedObjects, setSelectedObjects] = useState<any[]>([]);
    const [contextMenu, setContextMenu] = useState<{ top: number; left: number } | null>(null);
    const [croppingState, setCroppingState] = useState<{ object: any; imageUrl: string } | null>(null);
    const [zoomLevel, setZoomLevel] = useState(1);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    
    const [strokeColor, setStrokeColor] = useState('#FFFFFF');
    const [strokeWidth, setStrokeWidth] = useState(5);
    const [selectedPromptName, setSelectedPromptName] = useState('');

    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const isRestoringState = useRef(false);

    const userInputRef = useRef(userInput);
    useEffect(() => {
        userInputRef.current = userInput;
    }, [userInput]);

    // --- History Management ---
    const historyRef = useRef(history);
    const historyIndexRef = useRef(historyIndex);
    useEffect(() => { historyRef.current = history; }, [history]);
    useEffect(() => { historyIndexRef.current = historyIndex; }, [historyIndex]);
    const historyActionTimeout = useRef<number | null>(null);

    const saveState = useCallback(() => {
        if (isRestoringState.current) return;
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        
        const json = JSON.stringify(canvas.toJSON());
        
        const currentHistory = historyRef.current;
        const currentIndex = historyIndexRef.current;

        if (currentHistory.length > 0 && currentHistory[currentIndex] === json) return;

        const newHistory = currentHistory.slice(0, currentIndex + 1);
        newHistory.push(json);

        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
    }, []);
    
    const debouncedSaveState = useCallback(() => {
        if (historyActionTimeout.current) {
            clearTimeout(historyActionTimeout.current);
        }
        historyActionTimeout.current = window.setTimeout(() => {
            saveState();
        }, 500);
    }, [saveState]);

    const restoreState = useCallback((index: number) => {
        if (index < 0 || index >= history.length) return;

        isRestoringState.current = true;
        const canvas = fabricCanvasRef.current;
        canvas.loadFromJSON(history[index], () => {
            canvas.renderAll();
            setZoomLevel(canvas.getZoom()); // Update zoom level UI on restore
            isRestoringState.current = false;
        });
        setHistoryIndex(index);
    }, [history]);
    
    const handleUndo = () => {
      if (historyIndex > 0) {
          restoreState(historyIndex - 1);
      }
    };

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            restoreState(historyIndex + 1);
        }
    };

    const activeToolRef = useRef(activeTool);
    useEffect(() => { activeToolRef.current = activeTool; }, [activeTool]);

    const updateContextMenuPosition = useCallback(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) {
            setContextMenu(null);
            return;
        };
        const activeObject = canvas.getActiveObject();
        if (activeObject && canvas.upperCanvasEl) {
            const canvasRect = canvas.upperCanvasEl.getBoundingClientRect();
            const boundingBox = activeObject.getBoundingRect();
            const zoom = canvas.getZoom();
            
            const top = (boundingBox.top * zoom) + canvas.viewportTransform[5];
            const left = (boundingBox.left * zoom) + canvas.viewportTransform[4];
            const width = boundingBox.width * zoom;

            setContextMenu({
                top: canvasRect.top + top - 45,
                left: canvasRect.left + left + (width / 2),
            });
        } else {
            setContextMenu(null);
        }
    }, []);


    useEffect(() => {
        const canvas = new fabric.Canvas(canvasRef.current);
        fabricCanvasRef.current = canvas;

        const resizeCanvas = () => {
            const container = canvasContainerRef.current;
            if (container) {
                const { width, height } = container.getBoundingClientRect();
                canvas.setWidth(width);
                canvas.setHeight(height);
                canvas.renderAll();
            }
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        canvas.setBackgroundColor('#1f2937', canvas.renderAll.bind(canvas));
        canvas.on('object:added', saveState);
        canvas.on('object:removed', saveState);
        canvas.on('object:modified', saveState);
        canvas.on('selection:created', (e: any) => { setSelectedObjects(e.selected || [e.target]); updateContextMenuPosition(); });
        canvas.on('selection:updated', (e: any) => { setSelectedObjects(e.selected || [e.target]); updateContextMenuPosition(); });
        canvas.on('selection:cleared', () => { setSelectedObjects([]); setContextMenu(null); });
        canvas.on('object:moving', updateContextMenuPosition);
        canvas.on('object:scaling', updateContextMenuPosition);
        canvas.on('object:rotating', updateContextMenuPosition);
        canvas.on('viewport:transformed', updateContextMenuPosition);

        saveState();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            canvas.dispose();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [updateContextMenuPosition, saveState]);


    useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        
        canvas.isDrawingMode = activeTool === 'draw';
        canvas.selection = activeTool === 'select';
        canvas.forEachObject((obj: any) => { obj.selectable = activeTool === 'select'; });

        if (activeTool === 'draw') {
            canvas.freeDrawingBrush.width = strokeWidth;
            canvas.freeDrawingBrush.color = strokeColor;
            canvas.freeDrawingCursor = 'crosshair';
        } else if (activeTool === 'pan') {
            canvas.defaultCursor = 'grab';
        } else {
            canvas.defaultCursor = 'default';
        }
        canvas.renderAll();
    }, [activeTool, strokeColor, strokeWidth]);
    
     useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        let isPanning = false;
        let lastPosX: number, lastPosY: number;

        const onMouseDown = (opt: any) => {
            if (activeToolRef.current !== 'pan' || opt.e.button !== 0) return;
            isPanning = true;
            lastPosX = opt.e.clientX;
            lastPosY = opt.e.clientY;
            canvas.defaultCursor = 'grabbing';
            canvas.requestRenderAll();
        };

        const onMouseMove = (opt: any) => {
            if (!isPanning || activeToolRef.current !== 'pan') return;
            const vpt = canvas.viewportTransform;
            vpt[4] += opt.e.clientX - lastPosX;
            vpt[5] += opt.e.clientY - lastPosY;
            canvas.requestRenderAll();
            updateContextMenuPosition();
            lastPosX = opt.e.clientX;
            lastPosY = opt.e.clientY;
        };

        const onMouseUp = () => {
            if (!isPanning) return;
            isPanning = false;
            canvas.defaultCursor = 'grab';
            canvas.setViewportTransform(canvas.viewportTransform);
            canvas.requestRenderAll();
            saveState();
        };

        const onMouseWheel = (opt: any) => {
            const delta = opt.e.deltaY;
            let zoom = canvas.getZoom();
            zoom *= 0.999 ** delta;
            if (zoom > 20) zoom = 20;
            if (zoom < 0.01) zoom = 0.01;
            canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);
            setZoomLevel(zoom);
            updateContextMenuPosition();
            opt.e.preventDefault();
            opt.e.stopPropagation();
            debouncedSaveState();
        };

        canvas.on('mouse:down', onMouseDown);
        canvas.on('mouse:move', onMouseMove);
        canvas.on('mouse:up', onMouseUp);
        canvas.on('mouse:wheel', onMouseWheel);

        return () => {
            canvas.off('mouse:down', onMouseDown);
            canvas.off('mouse:move', onMouseMove);
            canvas.off('mouse:up', onMouseUp);
            canvas.off('mouse:wheel', onMouseWheel);
        };
    }, [saveState, updateContextMenuPosition, debouncedSaveState]);
    
     useEffect(() => {
        const canvas = fabricCanvasRef.current;
        if (!canvas || selectedObjects.length === 0) return;
        
        let changed = false;
        selectedObjects.forEach(obj => {
            const needsColorChange = obj.type !== 'i-text' && obj.stroke !== strokeColor;
            const needsWidthChange = obj.strokeWidth !== strokeWidth;

            if (needsColorChange || needsWidthChange) {
                changed = true;
                if(needsColorChange) obj.set('stroke', strokeColor);
                if(needsWidthChange) obj.set('strokeWidth', strokeWidth);
            }
        });
        
        if (changed) {
            canvas.renderAll();
            debouncedSaveState();
        }
    }, [strokeColor, strokeWidth, selectedObjects, debouncedSaveState]);
    
    const addObject = (tool: ActiveTool) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        
        const center = canvas.getVpCenter();
        let obj;
        const commonProps = {
            left: center.x,
            top: center.y,
            originX: 'center',
            originY: 'center',
            fill: 'transparent',
            stroke: strokeColor,
            strokeWidth: strokeWidth,
        };

        switch (tool) {
            case 'rectangle':
                obj = new fabric.Rect({ ...commonProps, width: 100, height: 100 });
                break;
            case 'circle':
                obj = new fabric.Circle({ ...commonProps, radius: 50 });
                break;
            case 'triangle':
                obj = new fabric.Triangle({ ...commonProps, width: 100, height: 100 });
                break;
            case 'text':
                obj = new fabric.IText('Your Text', { left: center.x, top: center.y, originX: 'center', originY: 'center', fontSize: 48, fill: strokeColor, strokeWidth: 0 });
                break;
            case 'arrow':
                const line = new fabric.Line([0, 0, 100, 0], { stroke: strokeColor, strokeWidth: strokeWidth });
                const head = new fabric.Triangle({ width: 20, height: 20, angle: 90, left: 100, top: 0, originX: 'center', originY: 'center', fill: strokeColor, strokeWidth: 0 });
                obj = new fabric.Group([line, head], { left: center.x, top: center.y, originX: 'center', originY: 'center' });
                break;
        }

        if (obj) {
            canvas.add(obj);
            canvas.setActiveObject(obj);
            canvas.renderAll();
        }
        setActiveTool('select');
    };
    
    const handleToolClick = (tool: ActiveTool) => {
        if (['rectangle', 'circle', 'triangle', 'arrow', 'text'].includes(tool)) {
            addObject(tool);
        } else {
            setActiveTool(tool);
        }
    };

    const addFilesToCanvas = useCallback((files: File[]) => {
        if (!files || files.length === 0) return;

        Array.from(files).forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (f) => {
                const data = f.target?.result as string;
                fabric.Image.fromURL(data, (img: any) => {
                    const canvas = fabricCanvasRef.current;
                    const center = canvas.getVpCenter();
                    img.scaleToWidth(Math.min(300, canvas.width * 0.5));
                    img.set({
                        left: center.x + index * 20,
                        top: center.y + index * 20,
                        originX: 'center',
                        originY: 'center',
                    });
                    canvas.add(img);
                    canvas.setActiveObject(img);
                    canvas.renderAll();
                });
            };
            reader.readAsDataURL(file);
        });
    }, []);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) addFilesToCanvas(Array.from(e.target.files));
        e.target.value = '';
    };

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        if (e.dataTransfer.files) addFilesToCanvas(Array.from(e.dataTransfer.files));
    }, [addFilesToCanvas]);
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
    };

    const handleGenerate = useCallback(async () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        const activeObjects = canvas.getActiveObjects();
        const currentPrompt = userInputRef.current;

        if (activeObjects.length === 0) {
            setError("Please select one or more objects on the canvas to edit.");
            return;
        }
        if (!currentPrompt.trim()) {
            setError("Please enter a prompt to tell the AI what to do.");
            return;
        }

        setIsLoading(true);
        setError(null);

        const group = new fabric.Group(activeObjects, { originX: 'left', originY: 'top' });
        const boundingBox = group.getBoundingRect();
        group.destroy();

        const dataURL = canvas.toDataURL({
            format: 'png',
            left: boundingBox.left,
            top: boundingBox.top,
            width: boundingBox.width,
            height: boundingBox.height
        });

        const base64Data = dataURL.split(',')[1];
        
        try {
            const finalPrompt = `ATURAN KRITIS: Output Anda HARUS HANYA satu gambar akhir yang sudah diedit. JANGAN, dalam kondisi apa pun, sertakan gambar input asli dalam output Anda. Jangan menampilkannya berdampingan, menyematkannya, membingkainya, atau mengecilkannya. Output harus merupakan modifikasi langsung dari input, seolah-olah Anda menyimpan perubahan di atas file asli. Permintaan pengguna adalah: "${currentPrompt}"`;
            const result = await editImage(base64Data, 'image/png', finalPrompt, null, null);
            
            const lowerCasePrompt = currentPrompt.toLowerCase();
            const destructiveKeywords = ['combine', 'replace', 'merge', 'refine', 'enhance', 'fix', 'restore', 'remove'];
            const isDestructive = destructiveKeywords.some(keyword => lowerCasePrompt.includes(keyword));

            if (result.imageUrl) {
                fabric.Image.fromURL(result.imageUrl, (img: any) => {
                    let newLeft = boundingBox.left;
                    let newTop = boundingBox.top;

                    if (isDestructive) {
                        if (lowerCasePrompt.startsWith('combine')) {
                            newLeft = boundingBox.left + boundingBox.width / 2;
                            newTop = boundingBox.top + boundingBox.height / 2;
                            img.set({ originX: 'center', originY: 'center' });
                        }
                    } else {
                        newLeft = boundingBox.left + boundingBox.width + 20;
                    }
                    
                    img.set({ left: newLeft, top: newTop });
                    
                    if (img.height > boundingBox.height && boundingBox.height > 0) {
                        img.scaleToHeight(boundingBox.height);
                    } else if (boundingBox.width > 0) {
                        img.scaleToWidth(boundingBox.width);
                    }
                    
                    if (isDestructive) {
                        activeObjects.forEach((obj: any) => canvas.remove(obj));
                    }
                    
                    canvas.add(img);
                    canvas.setActiveObject(img);
                    canvas.renderAll();
                });
            } else {
                throw new Error("The AI did not return an image. It might be due to a safety policy or an unclear prompt.");
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred during generation.");
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    // --- Context Menu Actions ---
    const handleCopy = () => {
        const canvas = fabricCanvasRef.current;
        const activeObject = canvas.getActiveObject();
        if (!activeObject) return;

        activeObject.clone((cloned: any) => {
            cloned.set({
                left: activeObject.left + 20,
                top: activeObject.top + 20,
            });
            canvas.add(cloned);
            canvas.setActiveObject(cloned);
            canvas.renderAll();
        });
    };
    
    const handleDelete = () => {
        const canvas = fabricCanvasRef.current;
        const activeObjects = canvas.getActiveObjects();
        if (!activeObjects.length) return;
        activeObjects.forEach((obj: any) => canvas.remove(obj));
        canvas.discardActiveObject().renderAll();
    };

    const handleDownload = () => {
        const activeObject = fabricCanvasRef.current.getActiveObject();
        if (!activeObject) return;
        const dataURL = activeObject.toDataURL({ format: 'png' });
        const link = document.createElement('a');
        link.download = `canvas-object-${Date.now()}.png`;
        link.href = dataURL;
        link.click();
    };
    
    const handleCrop = () => {
        const activeObject = fabricCanvasRef.current.getActiveObject();
        if (!activeObject || activeObject.type !== 'image') return;
        setCroppingState({
            object: activeObject,
            imageUrl: activeObject.toDataURL({ format: 'png' })
        });
    };
    
    const onCropComplete = (croppedDataUrl: string) => {
        const { object } = croppingState!;
        fabric.Image.fromURL(croppedDataUrl, (newImg: any) => {
            const canvas = fabricCanvasRef.current;
            object.setElement(newImg.getElement(), () => {
              object.set({
                  width: newImg.width,
                  height: newImg.height,
              });
              object.setCoords();
              canvas.renderAll();
              updateContextMenuPosition();
            });
        });
        setCroppingState(null);
        saveState();
    };

    const handleSelectQuickPrompt = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const promptName = e.target.value;
        const selected = QUICK_PROMPTS.find(p => p.name === promptName);
        if (selected) {
            setUserInput(selected.prompt);
            setSelectedPromptName(selected.name);
        } else {
            setUserInput('');
            setSelectedPromptName('');
        }
    };

    const handleUserInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setUserInput(e.target.value);
        if (selectedPromptName) setSelectedPromptName('');
    };

    const handleZoomAction = (action: 'in' | 'out' | 'reset') => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        let newZoom;
        if (action === 'reset') {
            newZoom = 1;
            canvas.setViewportTransform([1,0,0,1,0,0]);
        } else {
            const currentZoom = canvas.getZoom();
            newZoom = action === 'in' ? currentZoom * 1.2 : currentZoom / 1.2;
        }
        
        newZoom = Math.max(0.1, Math.min(newZoom, 10));
        canvas.zoomToPoint(new fabric.Point(canvas.width / 2, canvas.height / 2), newZoom);
        setZoomLevel(newZoom);
    };

    const ToolButton: React.FC<{ tool: ActiveTool, title: string, children: React.ReactNode }> = ({ tool, title, children }) => (
        <button onClick={() => handleToolClick(tool)} className={`p-2 rounded-md transition-colors ${activeTool === tool ? 'bg-white text-black' : 'text-gray-300 hover:bg-gray-700'}`} title={title}>
            {children}
        </button>
    );
    
    const ContextMenuButton: React.FC<{ onClick: (e: React.MouseEvent) => void; title: string; children: React.ReactNode }> = ({ onClick, title, children }) => (
        <button onMouseDown={(e) => e.stopPropagation()} onClick={onClick} title={title} className="p-2 rounded-md text-gray-300 hover:bg-gray-700">
            {children}
        </button>
    );

    const placeholder = selectedObjects.length > 0 ? 'Describe your edit...' : 'Select one or more objects to start editing...';

    return (
        <div className="flex flex-col h-[calc(100vh_-_60px)] text-gray-200 relative animate-fade-in">
             {croppingState && (
                <ImageCropper
                    imageUrl={croppingState.imageUrl}
                    onComplete={onCropComplete}
                    onCancel={() => setCroppingState(null)}
                />
            )}
            {contextMenu && selectedObjects.length > 0 && (
                <div 
                    className="fixed z-30 panel-space p-1 rounded-lg flex items-center gap-1 shadow-2xl" 
                    style={{ top: contextMenu.top, left: contextMenu.left, transform: 'translateX(-50%)' }}
                >
                    <ContextMenuButton onClick={handleCopy} title="Copy"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" /><path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" /></svg></ContextMenuButton>
                    <ContextMenuButton onClick={handleDownload} title="Download"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg></ContextMenuButton>
                    {selectedObjects.length === 1 && selectedObjects[0].type === 'image' && (
                       <ContextMenuButton onClick={handleCrop} title="Crop"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a1 1 0 00-1 1v1a1 1 0 002 0V3a1 1 0 00-1-1zM4 9a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zM2 9a1 1 0 00-1 1v1a1 1 0 102 0v-1a1 1 0 00-1-1zm15 1a1 1 0 100-2h-1a1 1 0 100 2h1zM9 16a1 1 0 11-2 0v-1a1 1 0 112 0v1zm-4 0a1 1 0 100 2h1a1 1 0 100-2H5zm11 0a1 1 0 100 2h1a1 1 0 100-2h-1zM9 4a1 1 0 11-2 0V3a1 1 0 112 0v1zm1-3a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1zm-5 1a1 1 0 100-2H4a1 1 0 100 2h1z" /><path d="M15 6a1 1 0 011-1h2a1 1 0 110 2h-2a1 1 0 01-1-1zM6 15a1 1 0 00-1 1v2a1 1 0 102 0v-2a1 1 0 00-1-1z" /></svg></ContextMenuButton>
                    )}
                    <ContextMenuButton onClick={handleDelete} title="Delete"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg></ContextMenuButton>
                </div>
            )}
            <button onClick={onBack} className="absolute top-4 left-4 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition-colors duration-200 z-20">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            </button>
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
                <div className="panel-space p-1.5 rounded-lg flex items-center gap-1 shadow-2xl">
                    <button onClick={handleUndo} disabled={historyIndex <= 0} className="p-2 rounded-md text-gray-300 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed" title="Undo"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M11 15l-3-3m0 0l3-3m-3 3h8a5 5 0 000-10H6" /></svg></button>
                    <button onClick={handleRedo} disabled={historyIndex >= history.length - 1} className="p-2 rounded-md text-gray-300 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed" title="Redo"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 15l3-3m0 0l-3-3m3 3H8a5 5 0 000 10h1" /></svg></button>
                    <div className="mx-1 h-6 w-px bg-gray-600"></div>
                    <ToolButton tool="select" title="Select"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15.042 21.672L13.684 16.6m0 0l-2.51 2.225.569-9.47 5.227 7.917-3.286-.672zm-7.518-.267A8.25 8.25 0 1120.25 10.5M8.288 14.212A5.25 5.25 0 1117.25 10.5" /></svg></ToolButton>
                    <ToolButton tool="pan" title="Pan"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11" /></svg></ToolButton>
                    <div className="mx-1 h-6 w-px bg-gray-600"></div>
                    <ToolButton tool="draw" title="Draw"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg></ToolButton>
                    <ToolButton tool="rectangle" title="Rectangle"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4V5h12v10z" clipRule="evenodd" /></svg></ToolButton>
                    <ToolButton tool="circle" title="Circle"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM2 10a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" /></svg></ToolButton>
                    <ToolButton tool="triangle" title="Triangle"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L10 5.414l5.293 5.293a1 1 0 001.414-1.414l-7-7z" transform="rotate(90 10 10) translate(0, -4) scale(1, 1.8)" /></svg></ToolButton>
                    <ToolButton tool="arrow" title="Arrow"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg></ToolButton>
                    <ToolButton tool="text" title="Text"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-2 0v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm5 3a1 1 0 00-1 1v1a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg></ToolButton>
                    <div className="mx-1 h-6 w-px bg-gray-600"></div>
                     <div className="flex items-center gap-2">
                        <input type="color" value={strokeColor} onChange={e => setStrokeColor(e.target.value)} className="w-8 h-8 p-1 bg-gray-700 rounded-md cursor-pointer" title="Stroke Color" />
                        <input type="range" min="1" max="50" value={strokeWidth} onChange={e => setStrokeWidth(Number(e.target.value))} className="w-24" title="Stroke Width"/>
                        <span className="text-xs w-6 text-center">{strokeWidth}</span>
                    </div>
                     <div className="mx-1 h-6 w-px bg-gray-600"></div>
                     <label htmlFor="canvas-upload" className="p-2 rounded-md text-gray-300 hover:bg-gray-700 cursor-pointer" title="Upload Image">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    </label>
                    <input id="canvas-upload" type="file" multiple className="hidden" onChange={handleImageUpload} />
                </div>
            </div>

            <div 
                ref={canvasContainerRef} 
                className="flex-grow w-full h-full relative"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
            >
                <canvas ref={canvasRef} />
                {isDraggingOver && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center pointer-events-none z-10 border-4 border-dashed border-orange-500 rounded-lg">
                        <p className="text-2xl font-bold text-white">Drop images to upload</p>
                    </div>
                )}
            </div>

            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
                <div className="panel-space p-1.5 rounded-lg flex items-center gap-1 shadow-2xl">
                    <button onClick={() => handleZoomAction('out')} className="p-2 rounded-md hover:bg-gray-700"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg></button>
                    <button onClick={() => handleZoomAction('reset')} className="text-sm font-semibold px-2 hover:bg-gray-700 rounded-md">{Math.round(zoomLevel * 100)}%</button>
                    <button onClick={() => handleZoomAction('in')} className="p-2 rounded-md hover:bg-gray-700"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" /></svg></button>
                </div>
            </div>

             <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-xl z-20">
                {error && <ErrorMessage message={error} />}
                <div className="panel-space p-2 rounded-lg flex items-stretch gap-2 shadow-2xl mt-2">
                    <select
                      value={selectedPromptName}
                      onChange={handleSelectQuickPrompt}
                      className="bg-gray-800 border border-gray-600 rounded-md text-sm pl-2 pr-8 hover:bg-gray-700 focus:ring-1 focus:ring-orange-500 appearance-none"
                    >
                        <option value="">Select a quick effect...</option>
                        {QUICK_PROMPTS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                    </select>
                    <textarea
                        value={userInput}
                        onChange={handleUserInputChange}
                        placeholder={placeholder}
                        rows={1}
                        className="w-full p-2 bg-gray-900 border border-gray-700 rounded-lg text-sm placeholder-gray-500 focus:ring-1 focus:ring-orange-500 resize-none"
                    />
                    <button
                        onClick={handleGenerate}
                        disabled={isLoading || selectedObjects.length === 0}
                        className="w-28 py-2 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                    >
                        {isLoading ? (
                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        ) : 'Generate'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CanvasEditor;