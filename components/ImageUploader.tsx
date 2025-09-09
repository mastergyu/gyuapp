import React, { useState } from 'react';
import ImageEditorCanvas from './ImageEditorCanvas';

// Interface for the tasks to be sent to App.tsx
interface GenerationTask {
    prompt: string;
    title?: string;
}

// Props for this component
interface UgcAdCreatorProps {
    onGenerate: (tasks: GenerationTask[]) => void;
    onImageSelect: (file: File, dataUrl: string) => void;
    initialImageUrl: string | null;
    onClearImage: () => void;
    isLoading: boolean;
}

// Predefined styles for the ads
const AD_STYLES = [
    // --- Existing Scene-Based Styles ---
    { name: 'Minimalist Studio', prompt: 'A minimalist studio shot on a solid color background with soft, natural shadows.' },
    { name: 'Marble Countertop', prompt: 'A lifestyle shot on a clean marble countertop with soft, natural morning light.' },
    { name: 'Vibrant Gradient', prompt: 'The product floating against a vibrant, colorful gradient background.' },
    { name: 'Wooden Table & Coffee', prompt: 'On a rustic wooden table next to a steaming cup of coffee and a book.' },
    { name: 'Forest Moss', prompt: 'In a natural setting, placed on a mossy rock in a lush, green forest.' },
    { name: 'Water Splash', prompt: 'A dynamic shot with a clean water splash surrounding the product against a simple background.' },
    { name: 'Luxury Flat Lay', prompt: 'A luxury flat lay composition with related accessories like silk scarves or jewelry.' },
    { name: 'Concrete Pedestal', prompt: 'Displayed on a rough concrete pedestal or block with dramatic, hard lighting.' },
    { name: 'In-Hand Lifestyle', prompt: 'A person holding the product in their hand in a bright, outdoor setting.' },
    { name: 'On a Sandy Beach', prompt: 'Resting on clean, white sand on a sunny beach with the ocean blurred in the background.' },
    { name: 'Submerged in Water', prompt: 'Partially submerged in crystal clear water, creating beautiful ripples and reflections.' },
    { name: 'Amongst Flowers', prompt: 'Surrounded by fresh, beautiful flowers that compliment the product\'s colors.' },

    // --- New Scene-Based Styles ---
    { name: 'Sandy Beach Bliss', prompt: 'On a clean, white sandy beach with turquoise water blurred in the background.' },
    { name: 'Sunlit Kitchen', prompt: 'In a cozy, sunlit kitchen setting next to fresh ingredients like fruits and herbs.' },
    { name: 'Luxe Velvet', prompt: 'On a luxurious velvet cushion with soft, elegant, diffused lighting.' },
    { name: 'Infinity Pool View', prompt: 'Floating in a clear infinity pool with a stunning mountain or ocean view.' },
    { name: 'Scholarly Library', prompt: 'On a stack of vintage, leather-bound books in a warm, scholarly library.' },
    { name: 'Wildflower Field', prompt: 'In a field of vibrant wildflowers during a sunny day, with a shallow depth of field.' },
    { name: 'Minimalist Bath', prompt: 'On a sleek, modern glass shelf in a minimalist bathroom with neutral tones.' },
    { name: 'Fresh Snow', prompt: 'Nestled in fresh, powdery snow next to a pinecone or evergreen branch.' },
    { name: 'Tropical Leaf', prompt: 'On a large, dewy tropical palm leaf with vibrant green colors.' },
    { name: 'Cyberpunk Tech', prompt: 'In a high-tech setting with circuit board patterns and cool blue LED lights.' },
    { name: 'Rustic Winery', prompt: 'On a rustic wooden barrel in a winery or vineyard setting.' },
    { name: 'Magical Levitation', prompt: 'Suspended in mid-air with floating particles and magical, ethereal light rays.' },
    { name: 'Clear River Stream', prompt: 'On a smooth, wet river stone in a clear, flowing stream with water motion blur.' },
    { name: 'Urban Coffee Shop', prompt: 'On a small table in a chic, urban coffee shop with blurred background activity.' },
    { name: 'Coffee Bean Bed', prompt: 'Placed on a bed of freshly roasted coffee beans with warm, aromatic tones.' },
    { name: 'Elegant Desk Flatlay', prompt: 'Surrounded by elegant, minimalist stationery and a gold pen on a clean white desk.' },
    { name: 'Dark Slate', prompt: 'On a dark slate platter with dramatic, moody side lighting to highlight texture.' },
    { name: 'Playful Kids Room', prompt: 'In a child\'s playroom surrounded by colorful, out-of-focus wooden blocks.' },
    { name: 'Serene Yoga Studio', prompt: 'On a yoga mat next to a water bottle in a serene, light-filled studio.' },
    { name: 'Night Market Glow', prompt: 'In a vibrant, bustling night market setting with beautiful blurred bokeh lights.' },

    // --- New Poster & Graphic Styles ---
    { name: 'Minimalist Poster', prompt: 'Create a minimalist poster advertisement. The product is cleanly isolated on a simple background with a bold, sans-serif placeholder text header like "NEW ARRIVAL".' },
    { name: 'Gradient Float Poster', prompt: 'Create a poster with the product appearing to float against a smooth, vibrant color gradient background. Add soft shadows for a 3D effect.' },
    { name: 'Monochrome Accent Poster', prompt: 'Design a monochrome (black and white) poster, but with one single, vibrant accent color that highlights either the product or a key graphic element.' },
    { name: 'Collage Cut-out Poster', prompt: 'Design a trendy collage-style poster. The product should be a clean cut-out layered over torn paper textures, abstract shapes, and grainy photos.' },
    { name: 'Streetwear Graffiti Poster', prompt: 'Create an edgy streetwear poster. The product is placed against a vibrant, urban graffiti wall backdrop with a raw, energetic feel.' },
    { name: 'Retro 80s Neon Poster', prompt: 'Design a poster with a retro 80s aesthetic, featuring neon glowing lines, a wireframe grid, and bold, futuristic typography.' },
    { name: 'Y2K Chrome Poster', prompt: 'Create a poster with a Y2K aesthetic, using glossy, chrome and liquid metal effects, bubble letters, and a shiny, futuristic vibe.' },
    { name: 'Fashion Magazine Cover', prompt: 'Design a high-fashion magazine cover mockup. The product is the central feature, with bold headlines like "THE EDIT" and "MUST-HAVE".' },
    { name: 'B&W Typography Poster', prompt: 'Create a bold, black and white poster that uses oversized, dramatic typography that interacts with or wraps around the product.' },
    { name: 'Pop Art Comic Poster', prompt: 'Design a pop art poster inspired by comic books, using bold outlines, halftone dot patterns for shading, and a bright, saturated color palette.' },
    { name: 'Holographic Grid Poster', prompt: 'Create a futuristic poster with the product placed on a holographic grid, featuring iridescent colors and a high-tech feel.' },
    { name: 'Abstract Geometric Poster', prompt: 'Design a poster with an abstract layout of geometric shapes (circles, squares, triangles) that frame or interact with the product.' },
    { name: 'Pastel Flat Design Poster', prompt: 'Create a poster using a flat design style with a soft pastel color palette. The product should be a clean vector-like illustration.' },
    { name: 'Luxury Gold Foil Poster', prompt: 'Design a luxury poster featuring the product on a dark background with elegant gold foil texture accents and realistic shadows.' },
    { name: 'Full-Bleed Photo Poster', prompt: 'Create a full-bleed editorial poster where the product is part of a high-quality, atmospheric photograph that fills the entire frame, with minimal text overlay.' },
    { name: 'Split-Color Poster', prompt: 'Design a poster with a bold vertical split down the middle, with two contrasting solid colors. The product is placed centrally over the split.' },
    { name: 'Duotone Poster', prompt: 'Apply a trendy duotone effect (e.g., pink and blue) to a photo of the product to create a stylish, modern poster.' },
    { name: 'Grunge Texture Poster', prompt: 'Design a poster with a grunge aesthetic, using distressed textures, scratches, and faded elements for a worn, vintage look.' },
    { name: 'Minimal Spotlight Poster', prompt: 'Create a minimal poster where the product is on a dark, near-black background, illuminated by a single, soft spotlight from above.' },
    { name: 'Billboard Mockup Poster', prompt: 'Design an image that looks like a poster of the product displayed on a realistic urban billboard on a city street.' },
];

const UgcAdCreator: React.FC<UgcAdCreatorProps> = ({ onGenerate, onImageSelect, initialImageUrl, onClearImage, isLoading }) => {
    const [selectedStyles, setSelectedStyles] = useState<(typeof AD_STYLES)[0][]>([]);

    const handleStyleSelect = (style: (typeof AD_STYLES)[0]) => {
        setSelectedStyles(prev =>
            prev.some(s => s.name === style.name)
                ? prev.filter(s => s.name !== style.name)
                : [...prev, style]
        );
    };

    const handleGenerateClick = () => {
        if (!initialImageUrl || selectedStyles.length === 0) return;

        const tasks: GenerationTask[] = selectedStyles.map(style => ({
            prompt: `Take the product from the uploaded image and create a professional, high-quality advertisement product shot. The style should be: "${style.prompt}". The product should be the main focus, perfectly isolated, well-lit, and presented attractively in the new scene. The final image should be photorealistic and eye-catching.`,
            title: style.name,
        }));

        onGenerate(tasks);
    };

    return (
        <div className="flex flex-col gap-4">
            <ImageEditorCanvas
              onImageSelect={onImageSelect}
              initialImageUrl={initialImageUrl}
              onMaskChange={() => {}}
              onClearImage={onClearImage}
              isMaskToolActive={false}
            />
            <h3 className="text-base font-semibold text-gray-300">Select Ad Styles</h3>
            <p className="text-xs text-gray-400 -mt-3">Choose one or more styles to generate ad variations.</p>
            <div className="max-h-80 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-gray-950/50 rounded-lg border border-white/10">
                {AD_STYLES.map(style => {
                    const isSelected = selectedStyles.some(s => s.name === style.name);
                    return (
                        <button
                            key={style.name}
                            onClick={() => handleStyleSelect(style)}
                            className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}
                        >
                            {style.name}
                        </button>
                    );
                })}
            </div>
             <button
                onClick={handleGenerateClick}
                disabled={isLoading || !initialImageUrl || selectedStyles.length === 0}
                className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 hover:shadow-xl hover:shadow-yellow-500/30 transform hover:-translate-y-1 disabled:bg-gray-800 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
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
                    <span>Generate Ads</span>
                  </>
                )}
              </button>
        </div>
    );
};

export default UgcAdCreator;