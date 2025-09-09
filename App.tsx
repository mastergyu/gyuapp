
import React, { useState, useCallback, useEffect } from 'react';
import { TRANSFORMATIONS } from './constants';
import { generateImage, editImage, resetApiClient } from './services/geminiService';
import type { GeneratedContent, Transformation } from './types';
import TransformationSelector from './components/TransformationSelector';
import ResultDisplay from './components/ResultDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import ImageEditorCanvas from './components/ImageEditorCanvas';
import { dataUrlToFile, embedWatermark, loadImage, resizeImageToMatch, downloadImage } from './utils/fileUtils';
import ImagePreviewModal from './components/ImagePreviewModal';
import MultiImageUploader from './components/MultiImageUploader';
import HistoryPanel from './components/HistoryPanel';
import AspectRatioSelector from './components/AspectRatioSelector';
import PhotographyEditor from './components/PhotographyEditor';
import UgcAdCreator from './components/ImageUploader';
import CameraAngleChanger from './components/CameraAngleChanger';
import PromptConsultant from './components/PromptConsultant';
import ApiKeyModal from './components/ApiKeyModal';
import MagicCanvas from './components/MagicCanvas';
import CanvasEditor from './components/CanvasEditor';


type ActiveTool = 'mask' | 'none';
type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

interface GenerationTask {
  prompt: string;
  secondaryFiles?: File[];
  title?: string;
}

interface MagazineStyle {
    name: string;
    description: string;
}

const COUPLE_BACKGROUNDS: string[] = [
    'Parisian street with Eiffel Tower',
    'Cozy cafe with warm lighting',
    'Sunset on a tropical beach',
    'Picnic in a lush green park',
    'Strolling through an autumn forest',
    'Under the stars in a clear night sky',
    'Rooftop bar with city skyline',
    'By a warm, crackling fireplace',
    'Scenic mountain overlook',
    'Walking in the rain with an umbrella',
    'In a field of wildflowers',
    'Vibrant carnival at night',
    'On a charming bridge over a river',
    'In a rowboat on a calm lake',
    'Dancing in a classic ballroom',
    'Ivy-covered vintage building',
    'Bustling European market',
    'On a snowy day, bundled up',
    'At a vineyard during a tasting',
    'Minimalist modern art gallery'
];

const App: React.FC = () => {
  const [transformations, setTransformations] = useState<Transformation[]>(() => {
    try {
      const savedOrder = localStorage.getItem('transformationOrder');
      if (savedOrder) {
        const orderedTitles = JSON.parse(savedOrder) as string[];
        const transformationMap = new Map(TRANSFORMATIONS.map(t => [t.title, t]));
        
        const orderedTransformations = orderedTitles
          .map(title => transformationMap.get(title))
          .filter((t): t is Transformation => !!t);

        const savedTitlesSet = new Set(orderedTitles);
        const newTransformations = TRANSFORMATIONS.filter(t => !savedTitlesSet.has(t.title));
        
        return [...orderedTransformations, ...newTransformations];
      }
    } catch (e) {
      console.error("Failed to load or parse transformation order from localStorage", e);
    }
    return TRANSFORMATIONS;
  });

  const [selectedTransformation, setSelectedTransformation] = useState<Transformation | null>(null);
  const [primaryImageUrl, setPrimaryImageUrl] = useState<string | null>(null);
  const [primaryFile, setPrimaryFile] = useState<File | null>(null);
  const [secondaryImageUrl, setSecondaryImageUrl] = useState<string | null>(null);
  const [secondaryFile, setSecondaryFile] = useState<File | null>(null);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [maskDataUrl, setMaskDataUrl] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [activeTool, setActiveTool] = useState<ActiveTool>('none');
  const [history, setHistory] = useState<GeneratedContent[]>([]);
  const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [photographySeed, setPhotographySeed] = useState<{ type: 'wardrobe' | 'background' | 'pose', url: string } | null>(null);
  const [selectedMagazines, setSelectedMagazines] = useState<MagazineStyle[]>([]);
  const [selectedCoupleBackground, setSelectedCoupleBackground] = useState<string | null>(null);
  const [numberOfImages, setNumberOfImages] = useState<number>(1);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isVerifyingApiKey, setIsVerifyingApiKey] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const key = localStorage.getItem('gemini-api-key');
    if (key) {
      setHasApiKey(true);
    } else {
      setIsApiKeyModalOpen(true);
    }
  }, []);

  const handleSaveApiKey = async (apiKey: string): Promise<boolean> => {
    setIsVerifyingApiKey(true);
    
    // Simulate verification to show loading state as requested
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setIsVerifyingApiKey(false);

    if (apiKey && apiKey.trim().length > 0) {
      localStorage.setItem('gemini-api-key', apiKey);
      resetApiClient(); // Ensure the service uses the new key
      setHasApiKey(true);
      setIsApiKeyModalOpen(false);
      if (error?.includes("API Key")) {
        setError(null);
      }
      return true;
    } else {
      localStorage.removeItem('gemini-api-key');
      setHasApiKey(false);
      return false;
    }
  };


  const MAGAZINE_STYLES: MagazineStyle[] = [
    { name: 'Vogue', description: 'luxury couture fashion' },
    { name: 'Harper’s Bazaar', description: 'glamorous elegance' },
    { name: 'Elle', description: 'chic everyday style' },
    { name: 'Marie Claire', description: 'feminine modern' },
    { name: 'Cosmopolitan', description: 'playful lifestyle' },
    { name: 'Vanity Fair', description: 'celebrity portrait' },
    { name: 'InStyle', description: 'casual chic celeb' },
    { name: 'W Magazine', description: 'avant-garde experimental' },
    { name: 'Numero', description: 'high-art conceptual' },
    { name: 'AnOther', description: 'contemporary editorial' },
    { name: 'Love Magazine', description: 'bold dramatic styling' },
    { name: 'Interview Magazine', description: 'monochrome portraits' },
    { name: 'The Face', description: 'edgy 90s revival' },
    { name: 'i-D', description: 'youth culture wink shot' },
    { name: 'Dazed', description: 'rebellious street fashion' },
    { name: 'Paper Magazine', description: 'pop culture surreal' },
    { name: 'Nylon', description: 'Y2K retro bold' },
    { name: 'Wonderland', description: 'indie playful' },
    { name: 'Garage', description: 'art x fashion collab' },
    { name: 'Schön!', description: 'futuristic glam' },
    { name: 'GQ', description: 'classic men’s tailoring' },
    { name: 'Esquire', description: 'dandy masculinity' },
    { name: 'Men’s Health', description: 'sporty lifestyle' },
    { name: 'Highsnobiety', description: 'luxury streetwear' },
    { name: 'Hypebeast', description: 'sneaker & urban culture' },
    { name: 'Kinfolk', description: 'minimalist lifestyle' },
    { name: 'Cereal', description: 'soft pastel minimal' },
    { name: 'Monocle', description: 'global smart living' },
    { name: 'Gentlewoman', description: 'contemporary chic women' },
    { name: 'Arena Homme+', description: 'edgy menswear' },
    { name: 'Popeye (Japan)', description: 'casual city boy' },
    { name: 'Men’s Non-no (Japan)', description: 'trendy youth menswear' },
    { name: 'Non-no (Japan)', description: 'feminine youthful casual' },
    { name: 'ViVi (Japan)', description: 'kawaii trendy' },
    { name: 'CanCam (Japan)', description: 'office lady chic' },
    { name: 'Spur (Japan)', description: 'high fashion elegance' },
    { name: 'Ray (Japan)', description: 'girly pastel' },
    { name: 'Baila (Japan)', description: 'modern working woman' },
    { name: 'UOMO (Japan)', description: 'mature men’s editorial' },
    { name: 'Fudge (Japan)', description: 'quirky British vibe' },
    { name: 'Soup (Japan)', description: 'indie girly' },
    { name: 'Larme (Japan)', description: 'dreamy kawaii pastel' },
    { name: 'Zipper (Japan)', description: 'Harajuku playful' },
    { name: 'KERA (Japan)', description: 'punk gothic visual kei' },
    { name: 'Fruits (Japan)', description: 'street snap Harajuku' },
    { name: 'Vogue Italia', description: 'experimental editorial' },
    { name: 'Vogue Korea', description: 'bold high fashion K-style' },
    { name: 'Vogue Paris', description: 'chic classic couture' },
    { name: 'Vogue Japan', description: 'edgy Asian couture' },
    { name: 'CR Fashion Book', description: 'dramatic avant-garde' }
  ];

  useEffect(() => {
    try {
      const orderToSave = transformations.map(t => t.title);
      localStorage.setItem('transformationOrder', JSON.stringify(orderToSave));
    } catch (e) {
      console.error("Failed to save transformation order to localStorage", e);
    }
  }, [transformations]);

  const handleSelectTransformation = (transformation: Transformation) => {
    setSelectedTransformation(transformation);
    setGeneratedContent(null);
    setError(null);
    if (transformation.prompt !== 'CUSTOM') {
      setCustomPrompt('');
    }
    setSelectedCoupleBackground(null);
  };

  const handlePrimaryImageSelect = useCallback((file: File, dataUrl: string) => {
    setPrimaryFile(file);
    setPrimaryImageUrl(dataUrl);
    setGeneratedContent(null);
    setError(null);
    setMaskDataUrl(null);
    setActiveTool('none');
  }, []);

  const handleSecondaryImageSelect = useCallback((file: File, dataUrl: string) => {
    setSecondaryFile(file);
    setSecondaryImageUrl(dataUrl);
    setGeneratedContent(null);
    setError(null);
  }, []);

  const handleClearPrimaryImage = () => {
    setPrimaryImageUrl(null);
    setPrimaryFile(null);
    setGeneratedContent(null);
    setError(null);
    setMaskDataUrl(null);
    setActiveTool('none');
  };
  
  const handleClearSecondaryImage = () => {
    setSecondaryImageUrl(null);
    setSecondaryFile(null);
  };

  const handleStudioToolsGenerate = useCallback(async (action: 'sketch' | 'wardrobe' | 'background') => {
    if (!primaryImageUrl) {
        setError("Please upload an image first.");
        return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedContent(null);

    let prompt = '';
    let title = '';

    switch (action) {
        case 'sketch':
            prompt = "Create a clean line art sketch of the person's pose and outline. Do not include facial details or clothing patterns, only the body silhouette and pose lines.";
            title = 'Pose Sketch';
            setLoadingMessage('Sketching Pose...');
            break;
        case 'wardrobe':
            prompt = "Transform the clothing worn by the subject into a professional e-commerce product shot using the 'invisible mannequin' or 'ghost mannequin' technique. The final image should feature *only the clothing*, perfectly isolated on a solid white #FFFFFF background. All parts of the human subject—skin, hair, head, limbs, etc.—should be completely removed, but the apparel must retain its natural shape, volume, and dimensionality as if worn by an invisible person. The final output must look like a clean, professional product listing for a high-end online store.";
            title = 'Isolated Wardrobe';
            setLoadingMessage('Isolating Wardrobe...');
            break;
        case 'background':
            prompt = "Completely remove the main person/subject from this image and intelligently fill in the background where they were. The result should be a clean image of the background scenery only.";
            title = 'Isolated Background';
            setLoadingMessage('Isolating Background...');
            break;
    }

    try {
        const primaryMimeType = primaryImageUrl!.split(';')[0].split(':')[1] ?? 'image/png';
        const primaryBase64 = primaryImageUrl!.split(',')[1];

        const result = await editImage(primaryBase64, primaryMimeType, prompt, null, null);
        if (result.imageUrl) {
            result.imageUrl = await embedWatermark(result.imageUrl, "Gyu Banana Craft");
        }
        
        const finalResult: GeneratedContent = { ...result, title };
        setGeneratedContent([finalResult]);
        setHistory(prev => [finalResult, ...prev]);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [primaryImageUrl]);

  const handleGenerate = useCallback(async (options?: { prompt?: string; prompts?: string[]; tasks?: GenerationTask[] }) => {
    if (!selectedTransformation) {
        setError("Please select an effect.");
        return;
    }
    
    if (selectedTransformation.prompt === 'POSE_REFERENCE_MODE') {
        if (!primaryImageUrl || !secondaryImageUrl) {
            setError("Please upload both a character and a pose reference image.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setGeneratedContent(null);
        
        try {
            // Step 1: Analyze pose from secondary image
            setLoadingMessage('Step 1/2: Analyzing pose...');
            const secondaryMimeType = secondaryImageUrl.split(';')[0].split(':')[1] ?? 'image/png';
            const secondaryBase64 = secondaryImageUrl.split(',')[1];

            const analysisResult = await editImage(
                secondaryBase64,
                secondaryMimeType,
                "Analyze and describe the pose of the person in this image. Focus on the exact position of the head, torso, arms, and legs. Be extremely detailed and precise, as this description will be used to replicate the pose.",
                null,
                null
            );

            const poseDescription = analysisResult.text;
            if (!poseDescription || poseDescription.trim().length === 0) {
                throw new Error("Could not analyze pose from reference image. The model returned no description. Try a different pose image.");
            }

            // Step 2: Apply the described pose to the primary image
            setLoadingMessage('Step 2/2: Applying pose to character...');
            const primaryMimeType = primaryImageUrl.split(';')[0].split(':')[1] ?? 'image/png';
            const primaryBase64 = primaryImageUrl.split(',')[1];
            
            const finalPrompt = `Redraw the character from the main image, but change their pose to exactly match this detailed description: "${poseDescription}". It is crucial to maintain the character's original appearance, clothing, and background. Only the pose should change. The final result should be a photorealistic image where the character fits the new pose seamlessly.`;

            const finalResult = await editImage(
                primaryBase64,
                primaryMimeType,
                finalPrompt,
                null,
                null // No secondary image needed for the second step
            );
            
            if (finalResult.imageUrl) {
                finalResult.imageUrl = await embedWatermark(finalResult.imageUrl, "Gyu Banana Craft");
            }

            setGeneratedContent([finalResult]);
            setHistory(prev => [finalResult, ...prev]);

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : "An unknown error occurred during pose transfer.");
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
        }
        return; // Stop execution from falling through to the generic handler
    }

    const promptOverride = options?.prompt;
    const promptsOverride = options?.prompts;
    const tasks = options?.tasks;

    let promptsToProcess: string[] = [];
    if (promptsOverride && promptsOverride.length > 0) {
        promptsToProcess = promptsOverride;
    } else if (!tasks || tasks.length === 0) {
        let promptToUse = promptOverride || (selectedTransformation.prompt === 'CUSTOM' || selectedTransformation.isGenerative 
          ? customPrompt 
          : selectedTransformation.prompt);
        
        if (selectedTransformation.title === 'Couple Image' && selectedCoupleBackground) {
            promptToUse = `Combine the two people from the uploaded images into a single, ultra-realistic, cohesive photograph. It is crucial to preserve their original clothing, hairstyles, and physical appearances exactly as they are in their respective photos. Place them together naturally as a couple in a new background of: "${selectedCoupleBackground}". Ensure the lighting, shadows, and overall style are unified and seamless to match the new background. The final image must look like a real, single photograph, not a composite.`;
        }
        
        if (!promptToUse.trim()) {
            setError(selectedTransformation.isGenerative 
                ? "Please enter a prompt to generate an image."
                : "Please enter a prompt or select an effect."
            );
            return;
        }
        promptsToProcess = [promptToUse];
    }
    
    if (!selectedTransformation.isGenerative) {
        if (!primaryImageUrl) {
            setError("Please upload an image to apply an effect.");
            return;
        }
        if (selectedTransformation.isMultiImage && !secondaryImageUrl) {
            setError("Please upload both required images for this effect.");
            return;
        }
    }

    setIsLoading(true);
    setError(null);
    setGeneratedContent(null);
    setLoadingMessage('');

    try {
        if (selectedTransformation.isGenerative) {
            setLoadingMessage(`Generating ${numberOfImages} masterpiece(s)...`);
            const results = await generateImage(promptsToProcess[0], aspectRatio, numberOfImages);
            const watermarkedResults = await Promise.all(results.map(async (res) => {
                if (res.imageUrl) {
                    res.imageUrl = await embedWatermark(res.imageUrl, "Gyu Banana Craft");
                }
                return res;
            }));
            setGeneratedContent(watermarkedResults);
            setHistory(prev => [...watermarkedResults, ...prev]);

        } else if (selectedTransformation.isTwoStep) {
            const primaryMimeType = primaryImageUrl!.split(';')[0].split(':')[1] ?? 'image/png';
            const primaryBase64 = primaryImageUrl!.split(',')[1];
            
            setLoadingMessage('Step 1: Creating line art...');
            const stepOneResult = await editImage(
                primaryBase64,
                primaryMimeType,
                promptsToProcess[0],
                null, 
                null
            );

            if (!stepOneResult.imageUrl) {
                throw new Error("Step 1 (line art) failed to produce an image.");
            }

            setLoadingMessage('Step 2: Applying color palette...');
            const stepOneImageBase64 = stepOneResult.imageUrl.split(',')[1];
            const stepOneImageMimeType = stepOneResult.imageUrl.split(';')[0].split(':')[1] ?? 'image/png';

            let secondaryImagePayload: { base64: string; mimeType: string; } | null = null;
            if (selectedTransformation.isMultiImage && secondaryImageUrl && primaryImageUrl) {
                const primaryImage = await loadImage(primaryImageUrl);
                const resizedSecondaryImageUrl = await resizeImageToMatch(secondaryImageUrl, primaryImage);
                const secondaryMimeType = resizedSecondaryImageUrl.split(';')[0].split(':')[1] ?? 'image/png';
                const secondaryBase64 = resizedSecondaryImageUrl.split(',')[1];
                secondaryImagePayload = { base64: secondaryBase64, mimeType: secondaryMimeType };
            }

            const stepTwoResult = await editImage(
                stepOneImageBase64,
                stepOneImageMimeType,
                selectedTransformation.stepTwoPrompt!,
                null,
                secondaryImagePayload ? [secondaryImagePayload] : null
            );
            
            if (stepTwoResult.imageUrl) {
                stepTwoResult.imageUrl = await embedWatermark(stepTwoResult.imageUrl, "Gyu Banana Craft");
            }

            const finalResult = {
                imageUrl: stepTwoResult.imageUrl,
                text: stepTwoResult.text,
                secondaryImageUrl: stepOneResult.imageUrl,
            };
            setGeneratedContent([finalResult]);
            setHistory(prev => [finalResult, ...prev]);

        } else { // Single-step edit
            const allResults: GeneratedContent[] = [];
            const primaryMimeType = primaryImageUrl!.split(';')[0].split(':')[1] ?? 'image/png';
            const primaryBase64 = primaryImageUrl!.split(',')[1];

            if (tasks && tasks.length > 0) {
                // Logic for Photography Editor / Fashion Magazine multi-task generation
                for (let i = 0; i < tasks.length; i++) {
                    setLoadingMessage(`Applying effects... (${i + 1}/${tasks.length})`);
                    const task = tasks[i];
                    
                    let secondaryImagePayloads: { base64: string; mimeType: string }[] | null = null;
                    if (task.secondaryFiles && task.secondaryFiles.length > 0) {
                        secondaryImagePayloads = [];
                        const primaryImage = await loadImage(primaryImageUrl!);
                        for (const file of task.secondaryFiles) {
                            const dataUrl = await new Promise<string>(resolve => {
                                const reader = new FileReader();
                                reader.onload = e => resolve(e.target!.result as string);
                                reader.readAsDataURL(file);
                            });
                            const resizedUrl = await resizeImageToMatch(dataUrl, primaryImage);
                            const mimeType = resizedUrl.split(';')[0].split(':')[1] ?? 'image/png';
                            const base64 = resizedUrl.split(',')[1];
                            secondaryImagePayloads.push({ base64, mimeType });
                        }
                    }
                    
                    const result = await editImage(primaryBase64, primaryMimeType, task.prompt, null, secondaryImagePayloads);
                    if (result.imageUrl) {
                        result.imageUrl = await embedWatermark(result.imageUrl, "Gyu Banana Craft");
                    }
                    const finalResult: GeneratedContent = { ...result, title: task.title };
                    allResults.push(finalResult);
                }
            } else {
                // Existing logic for single or dual prompt effects
                const maskBase64 = maskDataUrl ? maskDataUrl.split(',')[1] : null;

                let secondaryImagePayload: { base64: string; mimeType: string; } | null = null;
                if (selectedTransformation.isMultiImage && secondaryImageUrl && primaryImageUrl) {
                    const primaryImage = await loadImage(primaryImageUrl);
                    const resizedSecondaryImageUrl = await resizeImageToMatch(secondaryImageUrl, primaryImage);
                    const resizedMimeType = resizedSecondaryImageUrl.split(';')[0].split(':')[1] ?? 'image/png';
                    const resizedBase64 = resizedSecondaryImageUrl.split(',')[1];
                    secondaryImagePayload = { base64: resizedBase64, mimeType: resizedMimeType };
                }

                if (promptsToProcess.length > 1) {
                    for (let i = 0; i < promptsToProcess.length; i++) {
                        setLoadingMessage(`Applying effect... (${i + 1}/${promptsToProcess.length})`);
                        const result = await editImage(primaryBase64, primaryMimeType, promptsToProcess[i], null, null);
                        if (result.imageUrl) {
                            result.imageUrl = await embedWatermark(result.imageUrl, "Gyu Banana Craft");
                        }
                        allResults.push(result);
                    }
                } else {
                    setLoadingMessage('Applying your effect...');
                    const result = await editImage(primaryBase64, primaryMimeType, promptsToProcess[0], maskBase64, secondaryImagePayload ? [secondaryImagePayload] : null);
                    if (result.imageUrl) {
                        result.imageUrl = await embedWatermark(result.imageUrl, "Gyu Banana Craft");
                    }
                    allResults.push(result);
                }
            }
            
            setGeneratedContent(allResults);
            setHistory(prev => [...allResults, ...prev]);
        }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [primaryImageUrl, secondaryImageUrl, selectedTransformation, maskDataUrl, customPrompt, aspectRatio, selectedCoupleBackground, numberOfImages]);


  const handleUseImageAsInput = useCallback(async (content: GeneratedContent) => {
    if (!content.imageUrl) return;

    const { title, imageUrl } = content;

    if (title === 'Isolated Wardrobe' || title === 'Isolated Background' || title === 'Pose Sketch') {
      const photoEditorTransformation = transformations.find(t => t.prompt === 'PHOTOGRAPHY_EDITOR_MODE');
      if (photoEditorTransformation) {
        let seedType: 'wardrobe' | 'background' | 'pose' | null = null;
        if (title === 'Isolated Wardrobe') seedType = 'wardrobe';
        if (title === 'Isolated Background') seedType = 'background';
        if (title === 'Pose Sketch') seedType = 'pose';
        
        if (seedType) {
          setSelectedTransformation(photoEditorTransformation);
          setPhotographySeed({ type: seedType, url: imageUrl });
          setGeneratedContent(null);
          setError(null);
          setMaskDataUrl(null);
          setActiveTool('none');
        }
      }
    } else {
      try {
        const newFile = await dataUrlToFile(imageUrl, `edited-${Date.now()}.png`);
        setPrimaryFile(newFile);
        setPrimaryImageUrl(imageUrl);
        setGeneratedContent(null);
        setError(null);
        setMaskDataUrl(null);
        setActiveTool('none');
        setSecondaryFile(null);
        setSecondaryImageUrl(null);
        setSelectedTransformation(null); 
      } catch (err) {
        console.error("Failed to use image as input:", err);
        setError("Could not use the generated image as a new input.");
      }
    }
  }, [transformations]);
  
  const toggleHistoryPanel = () => setIsHistoryPanelOpen(prev => !prev);
  
  const handleUseHistoryImageAsInput = (content: GeneratedContent) => {
      handleUseImageAsInput(content);
      setIsHistoryPanelOpen(false);
  };
  
  const handleDownloadFromHistory = (imageUrl: string, type: 'line-art' | 'final-result' | 'single-result') => {
      const fileExtension = imageUrl.split(';')[0].split('/')[1] || 'png';
      const filename = `${type}-${Date.now()}.${fileExtension}`;
      downloadImage(imageUrl, filename);
  };

  const handleBackToSelection = () => {
    setSelectedTransformation(null);
    setSelectedMagazines([]);
    setSelectedCoupleBackground(null);
  };
  
  const handleSeedConsumed = () => {
    setPhotographySeed(null);
  };

  const handleResetApp = () => {
    setSelectedTransformation(null);
    setPrimaryImageUrl(null);
    setPrimaryFile(null);
    setSecondaryImageUrl(null);
    setSecondaryFile(null);
    setGeneratedContent(null);
    setError(null);
    setIsLoading(false);
    setMaskDataUrl(null);
    setCustomPrompt('');
    setActiveTool('none');
    setSelectedMagazines([]);
    setSelectedCoupleBackground(null);
    // Do not clear history on reset
  };

  const handleOpenPreview = (url: string) => setPreviewImageUrl(url);
  const handleClosePreview = () => setPreviewImageUrl(null);
  
  const toggleMaskTool = () => {
    setActiveTool(current => (current === 'mask' ? 'none' : 'mask'));
  };

    const handleMagazineSelect = (magazine: MagazineStyle) => {
        setSelectedMagazines(prev =>
            prev.some(s => s.name === magazine.name)
                ? prev.filter(s => s.name !== magazine.name)
                : [...prev, magazine]
        );
    };

    const handleMagazineGenerate = () => {
        if (!primaryImageUrl || selectedMagazines.length === 0) return;

        const tasks: GenerationTask[] = selectedMagazines.map(magazine => ({
            prompt: `Transform the photo into a stylized, ultra-realistic fashion portrait with cinematic lighting, in the style of ${magazine.name} magazine, which is known for ${magazine.description}.`,
            title: magazine.name,
        }));

        handleGenerate({ tasks });
    };

  
  const isPromptRequired = selectedTransformation?.prompt === 'CUSTOM' || selectedTransformation?.isGenerative;
  const isPromptEmpty = isPromptRequired && !customPrompt.trim();

  let areImagesMissing = false;
  if (selectedTransformation && !selectedTransformation.isGenerative) {
    if (selectedTransformation.isMultiImage) {
      areImagesMissing = !primaryImageUrl || !secondaryImageUrl;
    } else if (
        selectedTransformation.prompt !== 'PHOTOGRAPHY_EDITOR_MODE' && 
        selectedTransformation.prompt !== 'FASHION_MAGAZINE_MODE' &&
        selectedTransformation.prompt !== 'UGC_AD_CREATOR_MODE' &&
        selectedTransformation.prompt !== 'CAMERA_ANGLE_MODE' &&
        selectedTransformation.prompt !== 'PROMPT_CONSULTANT_MODE' &&
        selectedTransformation.prompt !== 'MAGIC_CANVAS_MODE' &&
        selectedTransformation.prompt !== 'CANVAS_EDITOR_MODE'
    ) { 
      areImagesMissing = !primaryImageUrl;
    }
  }
  
  const isGenerateDisabled = isLoading || isPromptEmpty || areImagesMissing;
  
  const showMainGenerateButton = selectedTransformation && ![
      'PHOTOGRAPHY_EDITOR_MODE',
      'UGC_AD_CREATOR_MODE',
      'CAMERA_ANGLE_MODE',
      'STUDIO_TOOLS_MODE'
  ].includes(selectedTransformation.prompt);


  return (
    <div className="min-h-screen text-gray-300">
      <header className="bg-black/60 backdrop-blur-lg sticky top-0 z-20 p-4 border-b border-white/10">
        <div className="container mx-auto flex justify-end items-center">
          <div className="flex items-center gap-4">
            <button
                onClick={() => setIsApiKeyModalOpen(true)}
                className="flex items-center gap-2 py-2 px-5 text-sm font-bold text-black bg-gradient-to-r from-orange-500 to-yellow-400 rounded-lg shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 transform hover:-translate-y-px transition-all duration-200"
                aria-label="Set API Key"
                title="Set your Google Gemini API Key"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
                </svg>
                <span>API Key</span>
            </button>
            <a
              href="https://lynk.id/gyumaster/s/3vp4ny2z89o6"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 py-2 px-4 text-sm font-semibold text-gray-200 bg-gray-800/50 rounded-md hover:bg-gray-700/50 transition-colors duration-200"
              aria-label="Support the creator with a coffee"
              title="Support the creator with a coffee"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                <path d="M14 9a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2h4a2 2 0 012 2v4zM16 9a1 1 0 00-1-1h-1v2h1a1 1 0 001-1zM5 13a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z"/>
              </svg>
              <span>Coffee</span>
            </a>
            <button
              onClick={toggleHistoryPanel}
              className="flex items-center gap-2 py-2 px-3 text-sm font-semibold text-gray-200 bg-gray-800/50 rounded-md hover:bg-gray-700/50 transition-colors duration-200"
              aria-label="Toggle generation history"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <span>History</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {!selectedTransformation ? (
          <TransformationSelector 
            transformations={transformations} 
            onSelect={handleSelectTransformation} 
            hasPreviousResult={!!primaryImageUrl}
            onOrderChange={setTransformations}
            onReset={handleResetApp}
          />
        ) : (
          <div className="container mx-auto p-4 md:p-8 animate-fade-in">
             {selectedTransformation.prompt === 'MAGIC_CANVAS_MODE' ? (
                <MagicCanvas onBack={handleBackToSelection} />
            ) : selectedTransformation.prompt === 'CANVAS_EDITOR_MODE' ? (
                <CanvasEditor onBack={handleBackToSelection} />
            ) : (
             <>
            <div className="mb-8">
              <button
                onClick={handleBackToSelection}
                className="flex items-center gap-2 text-orange-500 hover:text-orange-400 transition-colors duration-200 py-2 px-4 rounded-lg hover:bg-gray-900"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Choose Another Effect
              </button>
            </div>

            { selectedTransformation.prompt === 'PROMPT_CONSULTANT_MODE' ? (
                <div className="max-w-3xl mx-auto w-full">
                    <PromptConsultant
                        onImageSelect={handlePrimaryImageSelect}
                        initialImageUrl={primaryImageUrl}
                        onClearImage={handleClearPrimaryImage}
                        isLoading={isLoading}
                        setIsLoading={setIsLoading}
                        setError={setError}
                    />
                </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Input Column */}
              <div className="flex flex-col gap-6 p-6 panel-space rounded-xl">
                <div>
                  <div className="mb-4">
                    <h2 className="text-xl font-semibold mb-1 text-orange-500 flex items-center gap-3">
                      <span className="text-3xl">{selectedTransformation.emoji}</span>
                      {selectedTransformation.title}
                    </h2>
                    {selectedTransformation.prompt === 'CUSTOM' || selectedTransformation.isGenerative ? (
                        <textarea
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder={selectedTransformation.isGenerative 
                                ? "e.g., 'photo of a Corgi wearing sunglasses on a beach'"
                                : "e.g., 'make the sky a vibrant sunset'"}
                            rows={3}
                            className="w-full mt-2 p-3 bg-gray-900 border border-white/20 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors placeholder-gray-500"
                        />
                    ) : (
                       <p className="text-gray-400">{selectedTransformation.description}</p>
                    )}
                  </div>
                  
                  {selectedTransformation.isGenerative ? (
                    <div className="flex flex-col gap-4">
                      <AspectRatioSelector
                        selectedRatio={aspectRatio}
                        onSelectRatio={setAspectRatio}
                      />
                      <div>
                        <h3 className="text-sm font-semibold text-gray-300 mb-2">Number of Images</h3>
                        <div className="grid grid-cols-3 gap-2">
                          {[1, 2, 4].map((num) => (
                            <button
                              key={num}
                              onClick={() => setNumberOfImages(num)}
                              className={`py-2 rounded-md transition-colors duration-200 border font-semibold ${
                                numberOfImages === num
                                  ? 'bg-orange-500/20 border-orange-500 text-orange-400'
                                  : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'
                              }`}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : selectedTransformation.prompt === 'FASHION_MAGAZINE_MODE' ? (
                     <div className="flex flex-col gap-4">
                          <ImageEditorCanvas
                            onImageSelect={handlePrimaryImageSelect}
                            initialImageUrl={primaryImageUrl}
                            onMaskChange={() => {}}
                            onClearImage={handleClearPrimaryImage}
                            isMaskToolActive={false}
                          />
                          <h3 className="text-sm font-semibold text-gray-300">Select Magazine Styles (Max 9)</h3>
                          <p className="text-xs text-gray-400 -mt-3">Choose one or more styles to generate variations.</p>
                          <div className="max-h-60 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-gray-950/50 rounded-lg border border-white/10">
                              {MAGAZINE_STYLES.map(style => {
                                  const isSelected = selectedMagazines.some(s => s.name === style.name);
                                  const isDisabled = !isSelected && selectedMagazines.length >= 9;
                                  return (
                                      <button
                                          key={style.name}
                                          onClick={() => handleMagazineSelect(style)}
                                          disabled={isDisabled}
                                          className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'} ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                                      >
                                          {style.name}
                                      </button>
                                  );
                              })}
                          </div>
                     </div>
                  ) : selectedTransformation.prompt === 'UGC_AD_CREATOR_MODE' ? (
                      <UgcAdCreator
                          onGenerate={(tasks) => handleGenerate({ tasks })}
                          onImageSelect={handlePrimaryImageSelect}
                          initialImageUrl={primaryImageUrl}
                          onClearImage={handleClearPrimaryImage}
                          isLoading={isLoading}
                       />
                  ) : selectedTransformation.prompt === 'CAMERA_ANGLE_MODE' ? (
                      <CameraAngleChanger
                          onGenerate={(tasks) => handleGenerate({ tasks })}
                          onImageSelect={handlePrimaryImageSelect}
                          initialImageUrl={primaryImageUrl}
                          onClearImage={handleClearPrimaryImage}
                          isLoading={isLoading}
                      />
                  ) : selectedTransformation.prompt === 'PHOTOGRAPHY_EDITOR_MODE' ? (
                      <PhotographyEditor
                          onGenerate={(tasks) => handleGenerate({ tasks })}
                          onImageSelect={handlePrimaryImageSelect}
                          initialImageUrl={primaryImageUrl}
                          onClearImage={handleClearPrimaryImage}
                          isLoading={isLoading}
                          seedData={photographySeed}
                          onSeedConsumed={handleSeedConsumed}
                      />
                  ) : selectedTransformation.prompt === 'STUDIO_TOOLS_MODE' ? (
                       <div className="flex flex-col gap-4">
                            <ImageEditorCanvas
                              onImageSelect={handlePrimaryImageSelect}
                              initialImageUrl={primaryImageUrl}
                              onMaskChange={() => {}}
                              onClearImage={handleClearPrimaryImage}
                              isMaskToolActive={false}
                            />
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                <button onClick={() => handleStudioToolsGenerate('sketch')} disabled={!primaryImageUrl || isLoading} className="flex flex-col items-center gap-2 p-3 text-sm font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 transition-colors">
                                    <span className="text-2xl">✏️</span>
                                    <span>Pose Sketch</span>
                                </button>
                                 <button onClick={() => handleStudioToolsGenerate('wardrobe')} disabled={!primaryImageUrl || isLoading} className="flex flex-col items-center gap-2 p-3 text-sm font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 transition-colors">
                                    <span className="text-2xl">👕</span>
                                    <span>Isolate Wardrobe</span>
                                </button>
                                <button onClick={() => handleStudioToolsGenerate('background')} disabled={!primaryImageUrl || isLoading} className="flex flex-col items-center gap-2 p-3 text-sm font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 transition-colors">
                                    <span className="text-2xl">🏞️</span>
                                    <span>Isolate Background</span>
                                </button>
                            </div>
                       </div>
                  ) : selectedTransformation.title === 'Couple Image' ? (
                    <div className="flex flex-col gap-4">
                        <MultiImageUploader
                          onPrimarySelect={handlePrimaryImageSelect}
                          onSecondarySelect={handleSecondaryImageSelect}
                          primaryImageUrl={primaryImageUrl}
                          secondaryImageUrl={secondaryImageUrl}
                          onClearPrimary={handleClearPrimaryImage}
                          onClearSecondary={handleClearSecondaryImage}
                          primaryTitle="Person 1"
                          primaryDescription="Upload the first person's photo"
                          secondaryTitle="Person 2"
                          secondaryDescription="Upload the second person's photo"
                        />
                        <h3 className="text-sm font-semibold text-gray-300 mt-2">Select a Background Scene</h3>
                        <div className="max-h-60 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-gray-950/50 rounded-lg border border-white/10">
                           {COUPLE_BACKGROUNDS.map(bg => (
                               <button
                                   key={bg}
                                   onClick={() => setSelectedCoupleBackground(bg)}
                                   className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${selectedCoupleBackground === bg ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}
                               >
                                   {bg}
                               </button>
                           ))}
                        </div>
                    </div>
                  ) : selectedTransformation.isMultiImage ? (
                    <MultiImageUploader
                      onPrimarySelect={handlePrimaryImageSelect}
                      onSecondarySelect={handleSecondaryImageSelect}
                      primaryImageUrl={primaryImageUrl}
                      secondaryImageUrl={secondaryImageUrl}
                      onClearPrimary={handleClearPrimaryImage}
                      onClearSecondary={handleClearSecondaryImage}
                      primaryTitle={selectedTransformation.primaryUploaderTitle}
                      primaryDescription={selectedTransformation.primaryUploaderDescription}
                      secondaryTitle={selectedTransformation.secondaryUploaderTitle}
                      secondaryDescription={selectedTransformation.secondaryUploaderDescription}
                    />
                  ) : (
                    <ImageEditorCanvas
                      onImageSelect={handlePrimaryImageSelect}
                      initialImageUrl={primaryImageUrl}
                      onMaskChange={setMaskDataUrl}
                      onClearImage={handleClearPrimaryImage}
                      isMaskToolActive={activeTool === 'mask'}
                    />
                  )}
                  
                  {selectedTransformation.prompt === "Isolate & Enhance" && (
                    <div className="mt-4 flex items-center justify-center">
                        <button
                          onClick={toggleMaskTool}
                          className={`flex items-center gap-2 py-2 px-4 rounded-lg font-semibold transition-all duration-200 ${
                            activeTool === 'mask'
                              ? 'bg-orange-600 text-white'
                              : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
                          }`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                          {activeTool === 'mask' ? 'Disable Mask Tool' : 'Enable Mask Tool'}
                        </button>
                    </div>
                  )}

                  {showMainGenerateButton && (
                     <button
                        onClick={
                            selectedTransformation.prompt === 'FASHION_MAGAZINE_MODE' 
                            ? handleMagazineGenerate 
                            : () => handleGenerate()
                        }
                        disabled={isGenerateDisabled || (selectedTransformation.prompt === 'FASHION_MAGAZINE_MODE' && (selectedMagazines.length === 0 || !primaryImageUrl))}
                        className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 hover:shadow-xl hover:shadow-yellow-500/30 transform hover:-translate-y-1 disabled:bg-gray-800 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
                      >
                        {isLoading ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Generating...</span>
                          </>
                        ) : (
                          <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span>Generate</span>
                          </>
                        )}
                      </button>
                  )}
                 
                </div>
              </div>

              {/* Result Column */}
              <div className="flex flex-col items-center justify-center p-6 panel-space rounded-xl min-h-[400px]">
                {isLoading ? (
                  <LoadingSpinner message={loadingMessage} />
                ) : error ? (
                  <ErrorMessage message={error} />
                ) : generatedContent ? (
                  <ResultDisplay 
                    content={generatedContent} 
                    onUseImageAsInput={handleUseImageAsInput}
                    onImageClick={handleOpenPreview}
                    originalImageUrl={primaryImageUrl}
                  />
                ) : (
                  <div className="text-center text-gray-500">
                    <div className="text-5xl mb-4">🎨</div>
                    <p className="text-lg font-semibold">Your creation will appear here.</p>
                    <p>Adjust the settings and click 'Generate' to begin.</p>
                  </div>
                )}
              </div>
            </div>
             )}
            </>
           )}
          </div>
        )}
      </main>

      {previewImageUrl && <ImagePreviewModal imageUrl={previewImageUrl} onClose={handleClosePreview} />}
      <HistoryPanel
        isOpen={isHistoryPanelOpen}
        onClose={toggleHistoryPanel}
        history={history}
        onUseImage={handleUseHistoryImageAsInput}
        onDownload={handleDownloadFromHistory}
      />
      <ApiKeyModal 
        isOpen={isApiKeyModalOpen} 
        onClose={() => setIsApiKeyModalOpen(false)}
        onSave={handleSaveApiKey}
        isVerifying={isVerifyingApiKey}
      />
       <style>{`
          .panel-space {
            background-color: rgba(26, 38, 51, 0.6);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.1);
          }
       `}</style>
    </div>
  );
};
export default App;
