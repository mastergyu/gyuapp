import type { Transformation } from './types';

export const TRANSFORMATIONS: Transformation[] = [
  { 
    title: "Magic Canvas", 
    prompt: "MAGIC_CANVAS_MODE", 
    emoji: "🎨",
    description: "Gambar, tunjuk, dan mengobrol untuk menghasilkan dan mengedit gambar dengan AI dalam kanvas kolaboratif.",
  },
  { 
    title: "Canvas Editor", 
    prompt: "CANVAS_EDITOR_MODE", 
    emoji: "🌌",
    description: "An infinite canvas with AI-powered image editing tools. Your creative playground.",
  },
  // Generative Transformation
  { 
    title: "Generate Image", 
    prompt: "CUSTOM", 
    emoji: "✨",
    description: "Create a new image from a text description. Your imagination is the only limit.",
    isGenerative: true,
  },
  {
    title: "Prompt Consultant",
    prompt: "PROMPT_CONSULTANT_MODE",
    emoji: "🤖",
    description: "Chat with an AI assistant to craft the perfect, detailed prompt for any image creation or editing task.",
  },
  // Viral & Fun Transformations
  { 
    title: "Image Refine", 
    prompt: "CUSTOM", 
    emoji: "🧪",
    description: "Describe any change you can imagine to refine your image. Your creativity is the only limit!"
  },
  {
    title: "Studio Tools",
    prompt: "STUDIO_TOOLS_MODE",
    emoji: "🧰",
    description: "A versatile toolkit for your image. Isolate the subject's pose, wardrobe, or background with a single click.",
  },
  {
    title: "Photography Editor",
    prompt: "PHOTOGRAPHY_EDITOR_MODE",
    emoji: "📷",
    description: "Apply professional photographic styles, lighting, and camera effects to your image.",
  },
  {
    title: "Camera Angle Changer",
    prompt: "CAMERA_ANGLE_MODE",
    emoji: "🎥",
    description: "Change the perspective of your photo. Select from various camera angles to recompose your shot.",
  },
  { 
    title: "GTA Art Style", 
    prompt: "Convert this image into the iconic art style of a Grand Theft Auto game cover. Use bold, black outlines, cel-shaded colors, and a high-contrast, graphic novel look.", 
    emoji: "🚗",
    description: "Turns your photo into the classic, bold art style of a GTA game cover."
  },
  { 
    title: "Double Exposure", 
    prompt: "Create a double exposure effect by artistically blending the first image (the silhouette) with the second image (the texture). The silhouette of the main subject from the first image should be filled with the scene or texture from the second image. The final result should be a seamless, artistic composite.",
    emoji: "👥",
    description: "Artistically blends a portrait with a landscape or texture image.",
    isMultiImage: true,
    primaryUploaderTitle: "Silhouette",
    primaryUploaderDescription: "A portrait or subject",
    secondaryUploaderTitle: "Texture/Scene",
    secondaryUploaderDescription: "The image to fill the silhouette",
  },
  { 
    title: "3D Figurine", 
    prompt: "turn this photo into a character figure. Behind it, place a box with the character’s image printed on it, and a computer showing the Blender modeling process on its screen. In front of the box, add a round plastic base with the character figure standing on it. set the scene indoors if possible", 
    emoji: "🗿",
    description: "Turns your photo into a collectible 3D character figurine, complete with packaging."
  },
  { 
    title: "3D Screen Effect", 
    prompt: "For an image with a screen, add content that appears to be glasses-free 3D, popping out of the screen.", 
    emoji: "🤯",
    description: "Makes content on a screen in your photo appear to pop out in 3D."
  },
  { 
    title: "Isolate & Enhance", 
    prompt: "Isolate the person in the masked area and generate a high-definition photo of them against a neutral background.", 
    emoji: "🔎",
    description: "Cuts out a masked subject and creates a clean, high-definition portrait."
  },
  { 
    title: "Line Art Drawing", 
    prompt: "Turn the image into a clean, hand-drawn line art sketch.", 
    emoji: "✒️",
    description: "Reduces your photo to its essential lines, creating a clean sketch."
  },
  { 
    title: "Hyper-realistic", 
    prompt: "Generate a hyper-realistic, fashion-style photo with strong, direct flash lighting, grainy texture, and a cool, confident pose.", 
    emoji: "👁️",
    description: "Applies a gritty, direct-flash photography style for a cool, hyper-realistic vibe."
  },
  { 
    title: "Acrylic Keychain", 
    prompt: "Turn the subject into a cute acrylic keychain, shown attached to a bag.", 
    emoji: "🔗",
    description: "Creates a cute acrylic keychain of your subject, perfect for hanging on a bag."
  },
  { 
    title: "Fashion Try-On", 
    prompt: "Analyze the second image to identify all visible fashion items, such as tops, pants, dresses, and accessories. Transfer these items onto the person in the first image. The fashion items should realistically fit the person's body shape, pose, and proportions. Adapt the clothing to the person's form, including any folds, drapes, and shadows, while maintaining the original photo's lighting and realism. Do not alter the person's face, hair, or any body parts not covered by the new clothing.",
    emoji: "👕",
    description: "Virtually try on clothes. Upload a person and a fashion item to see them wearing it.",
    isMultiImage: true,
    primaryUploaderTitle: "Person",
    primaryUploaderDescription: "The person to dress",
    secondaryUploaderTitle: "Fashion Item",
    secondaryUploaderDescription: "The clothing to apply",
  },
  { 
    title: "Couple Image", 
    prompt: "Combine the two people from the uploaded images into a single, ultra-realistic, cohesive photograph. It is crucial to preserve their original clothing, hairstyles, and physical appearances exactly as they are in their respective photos. Place them together naturally as a couple, ensuring the lighting, shadows, and overall style are unified and seamless. The final image must look like a real, single photograph, not a composite.",
    emoji: "💑",
    description: "Merge two individual photos into one seamless couple portrait.",
    isMultiImage: true,
    primaryUploaderTitle: "Person 1",
    primaryUploaderDescription: "Upload the first person's photo",
    secondaryUploaderTitle: "Person 2",
    secondaryUploaderDescription: "Upload the second person's photo",
  },
  { 
    title: "To Photorealistic", 
    prompt: "Turn this illustration into a photorealistic version.", 
    emoji: "🌠",
    description: "Converts drawings or illustrations into stunningly realistic photos."
  },
  { 
    title: "Image to Prompt",
    prompt: "Describe this image in detail, as if you were writing a prompt for an AI image generator. Focus on the subject, style, lighting, composition, and any specific artistic details.",
    emoji: "📜",
    description: "Generates a detailed text prompt that describes your uploaded image.",
  },
  { 
    title: "Painting Process", 
    prompt: "Generate a 4-panel grid showing the artistic process of creating this image, from sketch to final render.", 
    emoji: "🪜",
    description: "Shows a 4-step grid of your image being created, from sketch to final painting."
  },
  { 
    title: "Stained Glass Window",
    prompt: "Transform this photo into a vibrant stained glass window, with bold black leading lines separating colorful, translucent glass sections.",
    emoji: "💠",
    description: "Reimagines your image as a beautiful stained glass window."
  },
  { 
    title: "Add Illustration", 
    prompt: "Add a cute, cartoon-style illustrated couple into the real-world scene, sitting and talking.", 
    emoji: "✏️",
    description: "Adds charming, hand-drawn characters into your real-world photo."
  },
  { 
    title: "Pixel Art", 
    prompt: "Convert this image into a retro 16-bit pixel art style.", 
    emoji: "🖥️",
    description: "Gives your image a cool, retro 16-bit video game look."
  },
  { 
    title: "Comic Book Style",
    prompt: "Convert this image into a classic comic book panel. Use bold outlines, halftone dot patterns for shading, and a vibrant, high-contrast color palette.",
    emoji: "🗯️",
    description: "Turns your photo into a dynamic comic book panel."
  },
  { 
    title: "Y2K Aesthetic", 
    prompt: "Change the background to a Y2K aesthetic style.", 
    emoji: "💿",
    description: "Swaps the existing background for a cool, retro Y2K aesthetic."
  },
  { 
    title: "HD Enhance", 
    prompt: "Enhance this image to high resolution, improving sharpness and clarity.", 
    emoji: "💎",
    description: "Upscales your image, adding sharpness, clarity, and detail for a high-res look."
  },
  { 
    title: "Pose Reference", 
    prompt: "POSE_REFERENCE_MODE",
    emoji: "🤸",
    description: "Applies a pose from one image to a character from another.",
    isMultiImage: true,
    primaryUploaderTitle: "Character",
    primaryUploaderDescription: "The main character",
    secondaryUploaderTitle: "Pose Reference",
    secondaryUploaderDescription: "The pose to apply",
  },
  { 
    title: "Soda Can Design", 
    prompt: "Design a soda can using this image as the main graphic, and show it in a professional product shot.", 
    emoji: "🥫",
    description: "Wraps your image onto a soda can and places it in a slick product shot."
  },
  { 
    title: "Funko Pop Figure", 
    prompt: "Transform the person into a Funko Pop figure, shown inside and next to its packaging.", 
    emoji: "🔳",
    description: "Reimagines your subject as an adorable Funko Pop! vinyl figure in its box."
  },
  { 
    title: "Cute Plushie", 
    prompt: "Turn the person in this photo into a cute, soft plushie doll.", 
    emoji: "🐰",
    description: "Converts your subject into a cuddly, soft plushie toy."
  },
  { 
    title: "Golden Hour Glow", 
    prompt: "Bathe this photo in the warm, soft, and magical light of a golden hour sunset.", 
    emoji: "🌅",
    description: "Applies a warm, beautiful golden hour lighting effect to your image."
  },
  { 
    title: "Product Render", 
    prompt: "Turn this product sketch into a photorealistic 3D render with studio lighting.", 
    emoji: "🧊",
    description: "Turns a product sketch into a professional, photorealistic 3D render."
  },
  { 
    title: "Ukiyo-e Woodblock", 
    prompt: "Recreate this image in the style of a traditional Japanese Ukiyo-e woodblock print.", 
    emoji: "🌊",
    description: "Transforms your photo into a Japanese Ukiyo-e woodblock print."
  },
  { 
    title: "Watercolor Painting", 
    prompt: "Transform this photo into a soft and vibrant watercolor painting.", 
    emoji: "💧",
    description: "Turns your photo into a beautiful, delicate watercolor painting."
  },
  { 
    title: "Background Remover", 
    prompt: "Isolate the main subject and place it on a clean, transparent background.", 
    emoji: "💨",
    description: "Cuts out the main subject and removes the background."
  },
  { 
    title: "Marker Sketch", 
    prompt: "Redraw the image in the style of a Copic marker sketch, often used in design.", 
    emoji: "🖍️",
    description: "Reimagines your photo as a vibrant sketch made with Copic markers."
  },
  { 
    title: "Cyberpunk", 
    prompt: "Transform the scene into a futuristic cyberpunk city.", 
    emoji: "🌃",
    description: "Transforms your scene into a neon-drenched, futuristic cyberpunk city."
  },
  { 
    title: "LEGO Minifigure", 
    prompt: "Transform the person into a LEGO minifigure, inside its packaging box.", 
    emoji: "🧩",
    description: "Builds a LEGO minifigure version of your subject, ready for play."
  },
  { 
    title: "Die-Cut Sticker", 
    prompt: "Turn the main subject of this image into a glossy die-cut sticker with a thick white border.", 
    emoji: "💌",
    description: "Creates a cool, glossy die-cut sticker from your subject."
  },
  { 
    title: "Architecture Model", 
    prompt: "Convert this photo of a building into a miniature architecture model, placed on a cardstock in an indoor setting. Show a computer with modeling software in the background.", 
    emoji: "🏛️",
    description: "Transforms a building into a detailed miniature architectural model."
  },
  { 
    title: "Anime to Cosplay", 
    prompt: "Generate a highly detailed, realistic photo of a person cosplaying the character in this illustration. Replicate the pose, expression, and framing.", 
    emoji: "👘",
    description: "Brings an anime character to life as a realistic cosplay photo."
  },
  { 
    title: "Van Gogh Style", 
    prompt: "Reimagine the photo in the style of Van Gogh's 'Starry Night'.", 
    emoji: "🌀",
    description: "Repaints your photo with the iconic, swirling brushstrokes of 'Starry Night'."
  },
  { 
    title: "Makeup Analysis", 
    prompt: "Analyze the makeup in this photo and suggest improvements by drawing with a red pen.", 
    emoji: "💅",
    description: "Analyzes makeup in a portrait and suggests improvements with red-pen markup."
  },
  { 
    title: "Fashion Magazine", 
    prompt: "FASHION_MAGAZINE_MODE", 
    emoji: "👠",
    description: "Gives your photo a high-fashion, editorial look worthy of a magazine cover."
  },
  { 
    title: "UGC Ad Creator", 
    prompt: "UGC_AD_CREATOR_MODE", 
    emoji: "🛍️",
    description: "Upload a product image and generate stunning, ready-to-use advertisement visuals.",
  },
  { 
    title: "Claymation Figure", 
    prompt: "Reimagine the subject of the photo as a claymation character, with a textured, stop-motion animation look.", 
    emoji: "✋",
    description: "Transforms your subject into a charming claymation-style figure."
  },
  { 
    title: "Crochet Doll", 
    prompt: "Transform the subject into a handmade crocheted yarn doll with a cute, chibi-style appearance.", 
    emoji: "🧵",
    description: "Transforms your image into a soft, handmade crochet doll."
  },
  { 
    title: "Color Palette Swap",
    prompt: "Turn this image into a clean, hand-drawn line art sketch.", // Step 1 prompt
    stepTwoPrompt: "Color the line art using the colors from the second image.", // Step 2 prompt
    emoji: "🔄",
    description: "Converts an image to line art, then colors it using a second image as a palette.",
    isMultiImage: true,
    isTwoStep: true,
    primaryUploaderTitle: "Original Image",
    primaryUploaderDescription: "The image to transform",
    secondaryUploaderTitle: "Color Palette",
    secondaryUploaderDescription: "The color reference",
  },
  { 
    title: "Industrial Design Render", 
    prompt: "Turn this industrial design sketch into a realistic product photo, rendered with light brown leather and displayed in a minimalist museum setting.", 
    emoji: "🪑",
    description: "Renders an industrial design sketch as a real product in a museum setting."
  },
];