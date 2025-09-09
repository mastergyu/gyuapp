import React, { useState, useEffect } from 'react';
import ImageEditorCanvas from './ImageEditorCanvas';
import { dataUrlToFile } from '../utils/fileUtils';

interface GenerationTask {
    prompt: string;
    secondaryFiles?: File[];
    title?: string;
}

interface PhotographyEditorProps {
    onGenerate: (tasks: GenerationTask[]) => void;
    onImageSelect: (file: File, dataUrl: string) => void;
    initialImageUrl: string | null;
    onClearImage: () => void;
    isLoading: boolean;
    seedData: { type: 'wardrobe' | 'background' | 'pose', url: string } | null;
    onSeedConsumed: () => void;
}

// Define these types for clarity
type Effect = { name: string; prompt: string };
type EffectCategory = 'Photo Styles' | 'Mood & Atmosphere' | 'Camera';

const NEW_PHOTOBOX_STYLES: Effect[] = [
    { name: 'Passport Photo (Red BG)', prompt: 'Generate a classic 3x4 passport style photo of the subject against a solid red background.' },
    { name: 'Passport Photo (Blue BG)', prompt: 'Generate a classic 3x4 passport style photo of the subject against a solid blue background.' },
    { name: 'Passport Photo (White BG)', prompt: 'Generate a classic 3x4 passport style photo of the subject against a solid white background.' },
    { name: 'Pastel Pink Backdrop', prompt: 'Place the subject against a soft, pastel pink studio backdrop.' },
    { name: 'Sky Gradient Backdrop', prompt: 'Place the subject against a gradient background transitioning from sky blue to lavender.' },
    { name: 'Minimal Beige Backdrop', prompt: 'Place the subject against a minimal beige studio backdrop.' },
    { name: 'Neon Green Photobox', prompt: 'Place the subject inside a bright, evenly-lit neon green photobox.' },
    { name: 'Checkerboard Backdrop', prompt: 'Place the subject against a black and white checkerboard patterned backdrop.' },
    { name: 'Vintage Photobooth Strip', prompt: 'Generate a single image styled as a vintage photobooth strip, showing the subject in 4 different fun poses.' },
    { name: 'Retro Film Border', prompt: 'Add a retro 35mm film border frame around the image, including sprocket holes.' },
    { name: 'Polaroid-Style Frame', prompt: 'Place the image within a classic Polaroid-style frame, with space for a date stamp at the bottom.' },
    { name: 'Transparent Background', prompt: 'Isolate the main subject and place it on a clean, transparent background.' },
    { name: 'Sunset Gradient Backdrop', prompt: 'Place the subject against a warm, gradient orange sunset-toned backdrop.' },
    { name: 'Spotlight on Black', prompt: 'Place the subject on a pure black background, illuminated by a single, dramatic spotlight.' },
    { name: 'Grey Textured Backdrop', prompt: 'Place the subject against a grey, textured studio backdrop, like canvas or concrete.' },
    { name: 'Photobox Collage (4 Moods)', prompt: 'Generate a single 2x2 grid photobox collage showing the same person with four different moods (e.g., happy, sad, angry, surprised).' },
    { name: 'Split Backdrop (Pink/Teal)', prompt: 'Place the subject against a split-color background, half solid pink and half solid teal.' },
    { name: 'Comic Halftone Backdrop', prompt: 'Place the subject against a comic-book style halftone dot pattern backdrop.' },
    { name: 'Glitter Sparkle Backdrop', prompt: 'Place the subject against a sparkling, out-of-focus glitter backdrop.' },
    { name: 'Pastel Photobooth Strip', prompt: 'Generate a single image styled as a photobooth strip with colorful pastel frames around each of the 4 poses.' }
];

const PHOTO_STYLES_LIST = [
    { name: 'One Frame', prompt: 'ONE_FRAME_9_POSES' },
    ...NEW_PHOTOBOX_STYLES,
    { name: 'Vintage sepia', prompt: 'Apply a vintage sepia photographic style, emphasizing the look of a large format camera.' },
    { name: 'Polaroid faded look', prompt: 'Apply a Polaroid faded look, emphasizing the look of instant film.' },
    { name: 'Kodachrome warm film', prompt: 'Apply a Kodachrome warm film style, emphasizing the look of a 35mm SLR from the 1950s–70s.' },
    { name: 'Fujifilm Superia vibe', prompt: 'Apply a Fujifilm Superia vibe, emphasizing the look of 1990s film stock.' },
    { name: 'Agfa Vista palette', prompt: 'Apply an Agfa Vista palette, emphasizing the look of 2000s daylight film.' },
    { name: 'Lomography oversaturated', prompt: 'Apply a Lomography oversaturated style, emphasizing the look of a toy cam from the 1990s–2000s.' },
    { name: 'Retro faded poster', prompt: 'Apply a retro faded poster style, emphasizing the look of a 1970s print scan.' },
    { name: 'VHS analog static', prompt: 'Apply a VHS analog static effect, emphasizing the look of a 1980s–90s tape.' },
    { name: 'Golden film grain', prompt: 'Apply a golden film grain style, emphasizing the look of ISO 800 stock from 1970s–90s indie films.' },
    { name: 'Grainy 16mm indie film', prompt: 'Apply a grainy 16mm indie film style, emphasizing the look of a Bolex camera from the 1960s.' },
    { name: 'Golden hour glow', prompt: 'Apply a golden hour glow, emphasizing the look of a DSLR with an 85mm f/1.4 lens.' },
    { name: 'Blue hour cool tone', prompt: 'Apply a blue hour cool tone, emphasizing the look of a mirrorless camera on a tripod.' },
    { name: 'Sunset pink-orange', prompt: 'Apply a sunset pink-orange style with a cinematic lens flare.' },
    { name: 'Moody dark studio', prompt: 'Apply a moody dark studio style with low-key lighting.' },
    { name: 'Dreamy soft haze', prompt: 'Apply a dreamy soft haze, as if using a diffusion filter.' },
    { name: 'Minimalist beige & white', prompt: 'Apply a minimalist beige & white style, like a lifestyle DSLR shot.' },
    { name: 'Scandinavian muted tone', prompt: 'Apply a Scandinavian muted tone, emphasizing the look of a Fujifilm X100.' },
    { name: 'Urban concrete grey', prompt: 'Apply an urban concrete grey style, emphasizing the look of a Leica street shot.' },
    { name: 'Parisian chic monochrome', prompt: 'Apply a Parisian chic monochrome style, emphasizing the look of a digital street cam.' },
    { name: 'Italian warm luxury', prompt: 'Apply an Italian warm luxury style, emphasizing the look of a Hasselblad medium format camera.' },
    { name: 'Tokyo neon cyberpunk', prompt: 'Apply a Tokyo neon cyberpunk style, emphasizing the look of a Sony Alpha night shot.' },
    { name: 'Pastel pop vibe', prompt: 'Apply a pastel pop vibe, emphasizing the look of a digital compact camera.' },
    { name: 'Lavender pastel glow', prompt: 'Apply a lavender pastel glow, emphasizing the look of a studio strobe.' },
    { name: 'Soft blush pink tone', prompt: 'Apply a soft blush pink tone, emphasizing the look of an editorial fashion lens.' },
    { name: 'Mint green fresh', prompt: 'Apply a mint green fresh style in outdoor daylight.' },
    { name: 'Ocean blue monochrome', prompt: 'Apply an ocean blue monochrome style, as if from an underwater housing.' },
    { name: 'Autumn warm leaves', prompt: 'Apply an autumn warm leaves color palette, like a drone aerial shot.' },
    { name: 'Winter icy blue', prompt: 'Apply a winter icy blue tone, as if from a full-frame mirrorless camera.' },
    { name: 'Spring pastel bloom', prompt: 'Apply a spring pastel bloom aesthetic, like a macro close-up.' },
    { name: 'Summer vibrant palette', prompt: 'Apply a summer vibrant palette, like a GoPro daylight shot.' },
    { name: 'Cinematic teal & orange', prompt: 'Apply a cinematic teal & orange color grade, as if from a RED cinema cam.' },
    { name: 'Black & white high contrast', prompt: 'Apply a black & white high contrast style, as if from a Leica mono camera.' },
    { name: 'Glitch chromatic shift', prompt: 'Apply a glitch chromatic shift digital effect.' },
    { name: 'HDR hyperreal colors', prompt: 'Apply HDR hyperreal colors, like a DSLR composite.' },
    { name: 'Long exposure light trails', prompt: 'Apply long exposure light trails, as if from a city at night.' },
    { name: 'Motion blur action', prompt: 'Apply motion blur for an action shot, like a sports capture.' },
    { name: 'High saturation pop art', prompt: 'Apply a high saturation pop art poster style.' },
    { name: 'Duotone pink & blue', prompt: 'Apply a duotone pink & blue gradient overlay.' },
    { name: 'Warm earthy browns', prompt: 'Apply warm earthy browns, as if in natural daylight.' },
    { name: 'Desert sandy tones', prompt: 'Apply desert sandy tones, like a desert drone shot.' },
    { name: 'Tropical bright colors', prompt: 'Apply tropical bright colors, like a beach shoot.' },
    { name: 'Coffee brown filter', prompt: 'Apply a coffee brown filter for a lifestyle vibe.' },
    { name: 'Cream beige glow', prompt: 'Apply a cream beige glow, like an influencer edit.' },
    { name: 'Cold silver desaturated', prompt: 'Apply a cold silver desaturated style, for a studio mono look.' },
    { name: 'Luxury high-contrast gloss', prompt: 'Apply a luxury high-contrast gloss, for a magazine look.' },
    { name: 'Matte muted tones', prompt: 'Apply matte muted tones for an Instagram aesthetic.' },
    { name: 'Sun-kissed bronze skin', prompt: 'Apply a sun-kissed bronze skin effect, as in an outdoor portrait.' },
    { name: 'Candlelight warm yellow', prompt: 'Apply a candlelight warm yellow glow, as if from a low-light lens.' },
    { name: 'Fashion editorial gloss', prompt: 'Apply a fashion editorial gloss, as if from a medium format camera.' },
    { name: 'Clean white studio', prompt: 'Apply clean white studio e-commerce lighting.' }
];

const MOOD_ATMOSPHERE_LIST: Effect[] = [
    { name: 'Golden hour sunlight', prompt: 'Apply the mood and atmosphere of golden hour sunlight.' },
    { name: 'Blue hour twilight', prompt: 'Apply the mood and atmosphere of blue hour twilight.' },
    { name: 'Harsh mid-day sun', prompt: 'Apply the mood and atmosphere of harsh mid-day sun.' },
    { name: 'Cloudy overcast light', prompt: 'Apply the mood and atmosphere of cloudy overcast light.' },
    { name: 'Window light soft diffusion', prompt: 'Apply the mood and atmosphere of soft diffused window light.' },
    { name: 'Venetian blinds shadow light', prompt: 'Apply the mood and atmosphere of light casting shadows through Venetian blinds.' },
    { name: 'Fireplace warm glow', prompt: 'Apply the mood and atmosphere of a warm fireplace glow.' },
    { name: 'Candlelight flicker', prompt: 'Apply the mood and atmosphere of flickering candlelight.' },
    { name: 'Fairy light bokeh', prompt: 'Apply the mood and atmosphere of fairy light bokeh.' },
    { name: 'Streetlamp night light', prompt: 'Apply the mood and atmosphere of a streetlamp at night.' },
    { name: 'Moonlight soft blue glow', prompt: 'Apply the mood and atmosphere of a soft blue moonlight glow.' },
    { name: 'Neon sign glow (pink, blue)', prompt: 'Apply the mood and atmosphere of a pink and blue neon sign glow.' },
    { name: 'Fluorescent overhead harsh', prompt: 'Apply the mood and atmosphere of harsh overhead fluorescent lighting.' },
    { name: 'Tungsten warm bulb', prompt: 'Apply the mood and atmosphere of a warm tungsten bulb.' },
    { name: 'Spotlight single source', prompt: 'Apply the mood and atmosphere of a single source spotlight.' },
    { name: 'Rim light edge glow', prompt: 'Apply the mood and atmosphere of a rim light edge glow.' },
    { name: 'Backlight silhouette', prompt: 'Apply the mood and atmosphere of a backlight silhouette.' },
    { name: 'Hair light studio setup', prompt: 'Apply the mood and atmosphere of a studio hair light setup.' },
    { name: 'Low-key dramatic shadows', prompt: 'Apply a low-key mood with dramatic shadows.' },
    { name: 'High-key bright even light', prompt: 'Apply a high-key mood with bright, even light.' },
    { name: 'Split lighting (half face lit)', prompt: 'Apply the mood of split lighting, with half the face lit.' },
    { name: 'Rembrandt triangle light', prompt: 'Apply the mood of Rembrandt triangle lighting.' },
    { name: 'Butterfly beauty lighting', prompt: 'Apply the mood of butterfly beauty lighting.' },
    { name: 'Softbox studio glow', prompt: 'Apply the mood of a softbox studio glow.' },
    { name: 'Beauty dish fashion light', prompt: 'Apply the mood of a fashion beauty dish light.' },
    { name: 'Ring light portrait', prompt: 'Apply the mood of a ring light portrait.' },
    { name: 'LED RGB ambient', prompt: 'Apply the mood of ambient RGB LED lighting.' },
    { name: 'LED tube light setup', prompt: 'Apply the mood of an LED tube light setup.' },
    { name: 'Gobo patterned shadows', prompt: 'Apply the mood of patterned shadows from a gobo.' },
    { name: 'Disco strobe lighting', prompt: 'Apply the mood of disco strobe lighting.' },
    { name: 'Club laser beams', prompt: 'Apply the atmosphere of club laser beams.' },
    { name: 'Projected texture light', prompt: 'Apply the mood of a projected texture light.' },
    { name: 'Fire spark ambient light', prompt: 'Apply the mood of ambient light from fire sparks.' },
    { name: 'Lightning storm flash', prompt: 'Apply the atmosphere of a lightning storm flash.' },
    { name: 'Lantern soft warm light', prompt: 'Apply the mood of soft, warm lantern light.' },
    { name: 'Car headlights night scene', prompt: 'Apply the atmosphere of a night scene with car headlights.' },
    { name: 'Cinema screen reflection', prompt: 'Apply the mood of a cinema screen reflection on the subject.' },
    { name: 'Computer monitor glow', prompt: 'Apply the mood of a computer monitor glow.' },
    { name: 'Phone screen glow', prompt: 'Apply the mood of a phone screen glow.' },
    { name: 'TV static light flicker', prompt: 'Apply the mood of flickering TV static light.' },
    { name: 'Aquarium water light ripple', prompt: 'Apply the atmosphere of light rippling through aquarium water.' },
    { name: 'Underwater pool light', prompt: 'Apply the atmosphere of an underwater pool light.' },
    { name: 'Reflected mirror light', prompt: 'Apply the mood of reflected light from a mirror.' },
    { name: 'Prism rainbow refraction', prompt: 'Apply the atmosphere of prism rainbow light refraction.' },
    { name: 'Colored gel dramatic light', prompt: 'Apply the mood of dramatic colored gel lighting.' },
    { name: 'Bounce light with reflector', prompt: 'Apply the mood of bounce light from a reflector.' },
    { name: 'Soft haze fog light', prompt: 'Apply the atmosphere of light in a soft haze or fog.' },
    { name: 'Stage spotlight beam', prompt: 'Apply the atmosphere of a stage spotlight beam.' },
    { name: 'Candlelit dinner mood', prompt: 'Apply the mood of a candlelit dinner.' },
    { name: 'Full moon outdoor glow', prompt: 'Apply the atmosphere of an outdoor glow from a full moon.' }
];

const CAMERA_LIST: Effect[] = [
    { name: 'DSLR Canon 5D + softbox', prompt: 'Render the image as if shot on a DSLR Canon 5D with softbox lighting.' },
    { name: 'DSLR Nikon D850 + golden hour', prompt: 'Render the image as if shot on a DSLR Nikon D850 during golden hour with natural light.' },
    { name: 'DSLR Sony A7R IV + neon sign', prompt: 'Render the image as if shot on a DSLR Sony A7R IV with neon sign lighting.' },
    { name: 'Fujifilm X100V + window light', prompt: 'Render the image as if shot on a Fujifilm X100V with daylight window light.' },
    { name: 'Hasselblad medium format + strobe', prompt: 'Render the image as if shot on a Hasselblad medium format camera with strobe lighting.' },
    { name: 'Leica Q2 + urban streetlight', prompt: 'Render the image as if shot on a Leica Q2 with urban streetlight.' },
    { name: 'Polaroid instant cam + pastel light', prompt: 'Render the image as if shot on a Polaroid instant cam with pastel background light.' },
    { name: '35mm film SLR + grainy tungsten', prompt: 'Render the image as if shot on a 35mm film SLR with grainy indoor tungsten light.' },
    { name: '16mm Bolex film cam + moody light', prompt: 'Render the image as if shot on a 16mm Bolex film cam with moody studio light.' },
    { name: 'GoPro Hero + harsh sunlight', prompt: 'Render the image as if shot on a GoPro Hero with outdoor harsh sunlight.' },
    { name: 'Drone DJI Air + sunset backlight', prompt: 'Render the image as if shot by a Drone DJI Air with sunset backlight.' },
    { name: 'iPhone 15 Pro + LED ring light', prompt: 'Render the image as if shot on an iPhone 15 Pro with an LED ring light.' },
    { name: 'Mirrorless Canon R5 + blue hour', prompt: 'Render the image as if shot on a Mirrorless Canon R5 during the blue hour with city glow.' },
    { name: 'Mirrorless Sony Alpha + spotlight', prompt: 'Render the image as if shot on a Mirrorless Sony Alpha with a single source spotlight.' },
    { name: 'Nikon Z9 + soft natural shade', prompt: 'Render the image as if shot on a Nikon Z9 in soft natural shade.' },
    { name: 'RED cinema cam + teal & orange', prompt: 'Render the image as if shot on a RED cinema cam with a teal & orange grade.' },
    { name: 'Arri Alexa Mini + low-key cinematic', prompt: 'Render the image as if shot on an Arri Alexa Mini with low-key cinematic light.' },
    { name: 'Panasonic Lumix GH6 + fluorescent', prompt: 'Render the image as if shot on a Panasonic Lumix GH6 with fluorescent overhead light.' },
    { name: 'Olympus OM-D + vintage warm bulb', prompt: 'Render the image as if shot on an Olympus OM-D with a vintage warm bulb light.' },
    { name: 'Pentax 67 film cam + soft diffused', prompt: 'Render the image as if shot on a Pentax 67 film cam with soft diffused light.' },
    { name: 'Large format cam + candlelight', prompt: 'Render the image as if shot on a Large format cam with candlelight.' },
    { name: 'Rangefinder Leica M6 + shadows', prompt: 'Render the image as if shot on a Rangefinder Leica M6 with daylight shadows.' },
    { name: 'Action cam Insta360 + mid-day', prompt: 'Render the image as if shot on an Action cam Insta360 in outdoor mid-day light.' },
    { name: 'Holga toy cam + overexposed flash', prompt: 'Render the image as if shot on a Holga toy cam with overexposed flash.' },
    { name: 'Disposable film cam + on-camera flash', prompt: 'Render the image as if shot on a Disposable film cam with on-camera flash.' },
    { name: 'Medium format Phase One + high key', prompt: 'Render the image as if shot on a Medium format Phase One camera with editorial high key lighting.' },
    { name: 'Canon 6D + reflector bounce', prompt: 'Render the image as if shot on a Canon 6D with reflector bounce light.' },
    { name: 'Nikon D750 + cloudy overcast', prompt: 'Render the image as if shot on a Nikon D750 in cloudy overcast light.' },
    { name: 'Sony RX100 compact + desk lamp', prompt: 'Render the image as if shot on a Sony RX100 compact camera with desk lamp lighting.' },
    { name: 'Fujifilm Instax Mini + pink neon', prompt: 'Render the image as if shot on a Fujifilm Instax Mini with pink neon light.' },
    { name: 'Smartphone cam + softbox DIY', prompt: 'Render the image as if shot on a Smartphone cam with a DIY softbox.' },
    { name: 'Leica SL2 + dramatic rim light', prompt: 'Render the image as if shot on a Leica SL2 with dramatic rim light.' },
    { name: 'Sony FX3 cinema + practical lamps', prompt: 'Render the image as if shot on a Sony FX3 cinema camera with practical lamps.' },
    { name: 'Canon EOS R + LED tube lights', prompt: 'Render the image as if shot on a Canon EOS R with LED tube lights.' },
    { name: 'Nikon Z7 + butterfly studio', prompt: 'Render the image as if shot on a Nikon Z7 with butterfly studio lighting.' },
    { name: 'Hasselblad X1D + Rembrandt light', prompt: 'Render the image as if shot on a Hasselblad X1D with Rembrandt lighting.' },
    { name: 'Fujifilm GFX100 + beauty dish', prompt: 'Render the image as if shot on a Fujifilm GFX100 with a beauty dish light.' },
    { name: 'Panasonic S1H + harsh direct sun', prompt: 'Render the image as if shot on a Panasonic S1H in harsh direct sunlight.' },
    { name: 'Canon Rebel T7 + backlit window', prompt: 'Render the image as if shot on a Canon Rebel T7 with a backlit window.' },
    { name: 'Sony A6400 + golden reflector', prompt: 'Render the image as if shot on a Sony A6400 with a golden reflector.' },
    { name: 'Blackmagic Pocket Cinema + RGB fill', prompt: 'Render the image as if shot on a Blackmagic Pocket Cinema camera with LED RGB fill light.' },
    { name: 'Nikon F100 film + vintage yellow bulb', prompt: 'Render the image as if shot on a Nikon F100 film camera with a vintage yellow bulb.' },
    { name: 'Leica M10 Monochrom + contrasty day', prompt: 'Render the image as if shot on a Leica M10 Monochrom in contrasty daylight.' },
    { name: 'iPhone 14 + dramatic side light', prompt: 'Render the image as if shot on an iPhone 14 with dramatic side light.' },
    { name: 'Sony A1 + nightclub strobe', prompt: 'Render the image as if shot on a Sony A1 with nightclub strobe lights.' },
    { name: 'Canon C70 cinema + overhead grid', prompt: 'Render the image as if shot on a Canon C70 cinema camera with an overhead soft grid.' },
    { name: 'Pentax K1000 film + on-camera flash', prompt: 'Render the image as if shot on a Pentax K1000 film camera with on-camera flash.' },
    { name: 'Fujifilm XT4 + dreamy haze filter', prompt: 'Render the image as if shot on a Fujifilm XT4 with a dreamy haze filter.' },
    { name: 'DJI Osmo Pocket + city neon night', prompt: 'Render the image as if shot on a DJI Osmo Pocket in a city with neon lights at night.' },
    { name: 'Sony A9 + sports arena floodlight', prompt: 'Render the image as if shot on a Sony A9 with sports arena floodlights.' },
    { name: 'RAW, ISO 100, f/2.8, 1/200s, 24mm', prompt: 'Render the image as if shot in RAW with ISO 100, f/2.8, 1/200s shutter, and a 24mm lens.' },
    { name: 'RAW, ISO 200, f/2.0, 1/500s, 35mm', prompt: 'Render the image as if shot in RAW with ISO 200, f/2.0, 1/500s shutter, and a 35mm lens.' },
    { name: 'RAW, ISO 800, f/1.8, 1/100s, 50mm', prompt: 'Render the image as if shot in RAW with ISO 800, f/1.8, 1/100s shutter, and a 50mm lens.' },
    { name: 'RAW, ISO 100, f/8, 1/125s, 85mm', prompt: 'Render the image as if shot in RAW with ISO 100, f/8, 1/125s shutter, and an 85mm lens.' },
    { name: 'RAW, ISO 400, f/4, 1/250s, 16mm', prompt: 'Render the image as if shot in RAW with ISO 400, f/4, 1/250s shutter, and a 16mm lens.' }
];

const PHOTO_EFFECTS: Record<EffectCategory, Effect[]> = {
    'Photo Styles': PHOTO_STYLES_LIST,
    'Mood & Atmosphere': MOOD_ATMOSPHERE_LIST,
    'Camera': CAMERA_LIST,
};

const WOMEN_HAIR_STYLE_IDEAS = [
    "Long straight hair", "Sleek high ponytail", "Low ponytail", "Messy bun", "High ballerina bun", "French twist updo", "Classic chignon", "Half-up half-down", "Loose beach waves", "Hollywood glam waves", "Side-swept curls", "Tight ringlet curls", "Afro natural curls", "Pixie cut", "Boyish crop cut", "Short bob", "Blunt cut bob", "Long layered cut", "Shag haircut", "Wolf cut", "Curtain bangs", "Blunt bangs", "Side bangs", "Wispy bangs", "Layered bangs", "Long wavy hair with layers", "Straight lob (long bob)", "Asymmetrical bob", "French bob", "Curly bob", "Braided crown", "Fishtail braid", "Dutch braid", "French braid", "Boxer braids (double Dutch)", "Single side braid", "Bubble ponytail", "Space buns", "Double pigtails", "Low twin buns", "Top knot bun", "Braided ponytail", "Twisted half-up", "Rope braid", "Cornrows", "Faux hawk braid", "Dreadlocks", "Wet look slick back", "Ombre dyed long hair", "Balayage wavy hair"
];
const WOMEN_HAIR_STYLE_OPTIONS: Effect[] = WOMEN_HAIR_STYLE_IDEAS.map(name => ({
    name,
    prompt: `Change the subject's hairstyle to ${name.toLowerCase()}`
}));

const MEN_HAIR_STYLE_IDEAS = [
    "Classic slick back", "Side part combed", "Ivy League cut", "Crew cut", "Caesar cut", "French crop", "Buzz cut", "Fade cut (low fade)", "High fade with texture", "Mid fade with quiff", "Pompadour", "Modern quiff", "Textured fringe", "Messy waves (medium length)", "Long straight layered", "Long wavy hair", "Man bun", "Undercut with volume top", "Curly top fade", "Afro natural style"
];
const MEN_HAIR_STYLE_OPTIONS: Effect[] = MEN_HAIR_STYLE_IDEAS.map(name => ({
    name,
    prompt: `Change the subject's hairstyle to a men's ${name.toLowerCase()}`
}));

const WOMEN_EDITORIAL_WARDROBE_IDEAS = [
    "White blouse + black skirt", "White blouse + tailored trousers", "Black turtleneck + pencil skirt", "Black dress (little black dress)", "White dress shirt + slim jeans", "Silk slip dress", "Off-shoulder midi dress", "Bodycon mini dress", "Long satin gown", "Oversized blazer + trousers", "Oversized blazer + mini skirt", "White crop top + high-waist jeans", "Black crop top + wide-leg pants", "Knit sweater + pleated skirt", "Knit sweater + jeans", "White tee + denim shorts", "Black tee + leather pants", "Tank top + maxi skirt", "Tank top + denim mini skirt", "Lace blouse + black trousers", "Sheer blouse + tailored pants", "Silk cami + midi skirt", "Satin cami + jeans", "Striped blouse + trousers", "Polka-dot dress", "Polka-dot blouse + skirt", "Floral sundress", "Floral wrap dress", "Monochrome jumpsuit", "Cut-out jumpsuit", "Double-breasted blazer dress", "Knit co-ord set (top + skirt)", "Crop hoodie + mini skirt", "Cropped cardigan + slip dress", "Bomber jacket + slim jeans", "Denim jacket + floral dress", "Leather biker jacket + skinny jeans", "Trench coat + dress", "Camel overcoat + trousers", "Puffer jacket + leggings", "Wool coat + midi skirt", "Blazer + silk blouse + trousers", "Blazer + bralette + high-waist pants", "Cropped blazer + pleated skirt", "White polo shirt + skirt", "Sleeveless blouse + culottes", "Halter neck dress", "One-shoulder dress", "Sequin mini dress", "Metallic party dress", "Feather-trim dress", "Ruffle blouse + trousers", "Ruffle dress (pastel tone)", "Pleated maxi dress", "Wrap top + high-waist jeans", "Tube top + linen pants", "Bandeau top + midi skirt", "Camisole + wide-leg trousers", "Long-sleeve bodycon dress", "Sheath dress (classic editorial)",
    "White blouse + black pencil skirt + heels", "Black turtleneck + high-waist trousers + pumps", "Silk blouse + wide-leg pants + stilettos", "White shirt + tailored black pants + loafers", "Oversized blazer + slim trousers + heels", "Cropped blazer + pleated skirt + ankle boots", "Knit sweater + midi pleated skirt + flats", "Knit sweater + skinny jeans + ankle boots", "Satin cami + slip skirt + heels", "Satin cami + denim jeans + sandals", "Floral blouse + white trousers + wedges", "Sheer blouse + pencil skirt + heels", "Ruffle blouse + linen pants + sandals", "Bandeau top + high-waist jeans + sneakers", "Crop top + cargo pants + sneakers", "Tube top + flowy maxi skirt + sandals", "Tank top + leather skirt + boots", "Tank top + denim shorts + sneakers", "Polo shirt + pleated skirt + loafers", "Polo shirt + tailored trousers + flats", "Lace blouse + slim trousers + pumps", "Blazer + culottes + heels", "Cardigan top + denim mini skirt + sneakers", "Cardigan top + linen trousers + sandals", "Bomber jacket + slim jeans + sneakers", "Denim jacket + floral skirt + sandals", "Denim jacket + black leggings + sneakers", "Leather jacket + ripped jeans + boots", "Trench coat + pencil skirt + heels", "Trench coat + slim jeans + boots", "Camel overcoat + wide-leg pants + loafers", "Wool coat + midi skirt + ankle boots", "Puffer jacket + leggings + sneakers", "Cropped hoodie + jogger pants + sneakers", "Oversized hoodie + biker shorts + sneakers", "Sequin top + leather pants + heels", "Metallic blouse + pleated skirt + stilettos", "Silk wrap blouse + midi skirt + pumps", "One-shoulder top + tailored pants + heels", "Halter neck top + high-waist shorts + sandals",
    "Crop sports jersey + plaid mini skirt + sneakers", "Heavy metal cropped tee + pleated mini skirt + belts", "Black leather strappy crop top + leather pants", "One-shoulder asymmetrical leather top + denim pants", "Varsity jacket + pleated tennis skirt + boots", "Oversized bomber jacket + cargo pants", "Cropped hoodie + jogger pants", "Strappy bralette + oversized jacket", "Tube crop top + mini skirt", "Sports bra top + track pants", "Cropped graphic tee + mini cargo skirt", "Satin bra top + low-rise jeans", "Fitted turtleneck crop top + wide-leg trousers", "Oversized shirt (half-button) + denim shorts", "Mesh crop top + leather skirt", "Racerback tank top + pleated skirt", "Red varsity jacket + denim mini skirt", "Bomber jacket + plaid skirt", "Bra top + oversized cardigan", "Baseball cap + cropped bomber jacket + shorts",
    "DHL yellow cropped hoodie + black leather mini skirt + boots",
    "Supreme box logo tee (oversized) + cycling shorts + sneakers",
    "DHL tape bodycon dress (inspired by Vetements) + stilettos",
    "Cropped Supreme hoodie + pleated tennis skirt + high socks",
    "Silver duct tape tube top + denim cargo pants + heels",
    "DHL logo oversized jacket + slim trousers + boots",
    "Supreme red puffer jacket + mini slip dress underneath",
    "Duct tape halter top + leather pants + chunky boots",
    "DHL graphic tee + ripped jeans + sneakers",
    "Supreme long-sleeve tee (layered) + plaid skirt",
    "Duct tape corset belt + oversized shirt dress",
    "DHL-branded crop tee + jogger pants + sneakers",
    "Supreme crewneck sweater + pleated mini skirt + boots",
    "Clear PVC trench coat with DHL tape trim",
    "Cropped bomber jacket + Supreme waist bag + mini shorts",
    "Duct tape bandeau top + satin maxi skirt",
    "DHL mailing box bag + black blazer + wide-leg trousers",
    "Supreme varsity jacket + denim mini skirt + sneakers",
    "DHL patchwork denim jacket + white slip dress",
    "Black dress with duct tape X accents + strappy heels"
];
const WOMEN_WARDROBE_OPTIONS: Effect[] = WOMEN_EDITORIAL_WARDROBE_IDEAS.map(name => {
    let cleanName = name.replace(/\s*\(.*?\)\s*/g, '').trim();
    let promptText = `wearing a ${cleanName.toLowerCase()}`;
    if (cleanName.includes('+')) {
        promptText = `wearing ${cleanName.toLowerCase().replace(/\s*\+\s*/g, ' and ')}`;
    }
    return { name, prompt: promptText };
});


const MEN_FORMAL_WEAR_IDEAS = [
    "White dress shirt (classic editorial)", "Black dress shirt", "Navy blazer", "Black tailored suit", "Grey tailored suit", "Double-breasted suit", "Turtleneck sweater (black or beige)", "Crew neck white T-shirt", "Black slim-fit T-shirt", "Striped shirt (e.g., navy/white)", "Polka-dot shirt (subtle, black/white)", "Denim jacket", "Leather biker jacket", "Wool overcoat (camel/black)", "Bomber jacket", "White sneakers (minimalist)", "Oxford shoes (black or brown)", "Slim-fit jeans (black/blue)", "Chinos (beige/khaki)", "Knit cardigan (neutral color)"
];
const MEN_WARDROBE_OPTIONS: Effect[] = MEN_FORMAL_WEAR_IDEAS.map(name => ({
    name,
    prompt: `Change the subject's outfit to a man wearing a ${name.toLowerCase()}.`
}));

const EXPRESSION_IDEAS = ["Smiling wide", "Soft smile", "Playful wink", "Serious gaze", "Seductive stare", "Laughing natural", "Pouting lips", "Surprise look", "Eyes closed, soft smile", "Fierce fashion face", "Confident smirk", "Tongue out playful", "Blowing kiss", "Dreamy eyes", "Sultry half-open mouth", "Happy giggle", "Innocent wide eyes", "Flirty eyebrow raise", "Peaceful relaxed", "Intense eye contact", "Soft biting lip", "Whispering expression", "Side-eye glance", "Curious tilt head", "Seductive smile", "Dramatic pout", "Overjoyed laugh", "Slight smirk", "Relaxed sleepy look", "Moody expression", "Sassy eyebrow arch", "Bashful shy smile", "Confident model look", "Cheeky grin", "Intense squint", "Playful tongue on teeth", "Soft giggle eyes closed", "Passionate closed eyes", "Crying soft tears", "Gentle sigh", "Wide mouth laugh", "Whispery lip pout", "Bold power stare", "Mysterious half-smile", "Fierce angry look", "Tender smile", "Blissful joy", "Subtle flirty grin", "Shy gaze down", "Glowing happy face"];
const EXPRESSION_OPTIONS: Effect[] = EXPRESSION_IDEAS.map(name => ({ name, prompt: `a ${name.toLowerCase()} expression` }));

const POSE_IDEAS = [
    "Standing straight, hands on hips", "Standing cross-legged, casual lean", "Walking forward", "Side profile standing", 
    "Sitting on chair, legs crossed", "Sitting on floor, knees up", "Sitting edge of bed", "Leaning on wall, one leg bent", 
    "Leaning on railing", "Squat pose", "One hand in pocket", "Both hands in hair", "Over-the-shoulder glance", 
    "Back turned, looking back", "Kneeling on sofa", "Sitting sideways on chair", "Standing with jacket over shoulder", 
    "Sitting cross-legged on floor", "Stretching arms up", "Jumping mid-air", "Walking barefoot on sand", 
    "Sitting on staircase", "Lying on bed sideways", "Sitting on window sill", "Sitting on desk edge", 
    "Hugging knees, cute look", "Standing tiptoe stretch", "Sitting back lean on arms", "Hand on chin, thoughtful", 
    "Squat with one elbow on knee", "Leaning back on sofa", "Sitting on high stool", "Standing arch back", 
    "Sitting with legs apart", "Lying stomach, chin on hand", "Sitting sideways on bench", "Walking in heels close-up", 
    "Leaning head against wall", "Sitting arms wrapped around legs", "Standing hair flip", "Standing cross arms", 
    "Standing with wide stance", "Sitting hands behind back", "Twisting waist pose", "Standing one arm up wall", 
    "Sitting with tilted head", "Standing hip pop", "Standing one hand on neck", "Sitting legs to side", "Mid-turn walking", 
    "One hand in pocket, looking away", "Crossed arms, confident look", "Sitting on floor, knees up, relaxed", 
    "Leaning against wall, casual", "Walking mid-step, candid look", "Looking over shoulder, back view", 
    "Twirling hair with fingers", "One hand on neck, soft gaze", "Hands behind head, relaxed", "Looking down, shy pose", 
    "Looking up, dreamy pose", "Side profile close-up", "Chin on hand, thoughtful", "Half-turn body twist", 
    "Holding jacket over shoulder", "Leaning forward, elbows on knees", "Cross-legged on floor", "Lying on bed, face on hands", 
    "Lying sideways, looking at camera", "Stretching arms upward", "Standing on toes, elongated body", "One leg bent, wall lean", 
    "Holding coffee cup, candid", "Laughing pose, candid joy", "Walking with hair flowing", "Adjusting sunglasses", 
    "Fixing hat brim", "Biting lip slightly", "Holding bag in front", "Bag on shoulder, looking sideways", 
    "Holding flowers to chest", "Smelling flowers, eyes closed", "Holding phone mid-text", "Taking selfie pose", 
    "Looking in mirror reflection", "Back turned, looking over shoulder", "Holding skirt edge, playful", "Playing with necklace", 
    "Lifting sunglasses slightly", "Sitting on stairs casually", "Leaning back on stairs, legs stretched", 
    "On rooftop edge, urban vibe", "Jump mid-air, energetic", "Hair flip motion", "Walking away from camera", 
    "Sitting cross-legged outdoors", "Kneeling on ground, candid", "Lying flat on back, arms spread", 
    "Lying stomach down, chin on hands", "One knee up, thoughtful pose", "Sitting sideways, looking back", 
    "Stretching body like yoga", "Dance-like arms pose", "Leaning against car", "Sitting inside car door open", 
    "Standing on beach barefoot", "Sitting on sand, knees up", "Walking into waves", "Holding hat with both hands", 
    "Twirling dress in wind", "Running on street, motion blur", "Holding umbrella overhead", "Sitting café table, sipping drink", 
    "Writing in notebook", "Holding camera, photographer vibe", "Smiling with eyes closed", "Serious stare close-up", 
    "Soft smile side glance", "Crossed legs on chair, fashion pose", "One foot on chair, leaning", "Squatting low pose", 
    "Kneeling, hands on thighs", "Sitting edge of bed, dreamy", "Wrapped in blanket, cozy", "Holding pillow, playful", 
    "Leaning on doorway", "Standing in sunlight streaks", "Silhouette against window", "Backlight hair glowing", 
    "Leaning over balcony", "Jump on bed, fun pose", "Hugging knees on couch", "Playing with oversized sweater", 
    "Standing with coat draped", "Throwing jacket in air", "Walking with shopping bags", "Leaning on lamppost", 
    "Sitting on curb, casual", "Against graffiti wall", "Looking at watch, candid", "Playing with earring", 
    "Showing ring close-up", "Hand covering half face", "Both hands in pockets", "Looking back while walking"
];
const POSE_OPTIONS: Effect[] = POSE_IDEAS.map(name => ({ name, prompt: `posing by ${name.toLowerCase()}.` }));

const BACKGROUND_IDEAS = [
    "Japanese vending machine corner", "Urban graffiti wall", "Rooftop city night lights", "Street crossing in Shibuya/Tokyo style", "Neon-lit alleyway", "Parking lot at night", "Basketball court", "Outdoor running track", "Subway station platform", "Vintage arcade", "Empty highway bridge", "Grungy warehouse", "Abandoned building", "Convenience store front", "Roller skate rink", "Diner neon interior", "Gas station at night", "Baseball field", "Graffiti stairwell", "Rooftop with skyline sunset",
    "White studio wall", "Minimalist loft", "Neon lights", "City rooftop", "Luxury bedroom", "Marble bathroom", "Tropical beach", "Palm garden", "Poolside lounge", "Desert dunes", "Sunset skyline", "Vintage motel", "Industrial warehouse", "Pink pastel room", "Velvet sofa set", "Glass office tower", "Candle-lit room", "Concrete wall", "Boho balcony", "LED tunnel", "Gym interior", "Locker room", "Cozy café", "Fancy restaurant", "Car rooftop", "Empty highway", "Arcade neon room", "Bookstore aisle", "Old cinema hall", "Fashion runway", "Paris balcony", "Tokyo street", "New York subway", "Swimming pool edge", "Infinity mirror room", "Graffiti alley", "Minimalist kitchen", "Garden swing", "Golden wheat field", "Cliffside view", "Wooden cabin", "Rainy window glass", "Luxury yacht deck", "Bamboo forest", "White sand dunes", "Ice cream shop", "Carnival rides", "Train station", "Hotel corridor", "Glass greenhouse"
];
const BACKGROUND_OPTIONS: Effect[] = BACKGROUND_IDEAS.map(name => ({ 
    name, 
    prompt: `realistically integrated into a new background of a ${name.toLowerCase()}. The lighting, shadows, and color grading on the subject must match the new environment perfectly to create a seamless, photorealistic composition, avoiding a 'cut-out' look.` 
}));

const WOMEN_ACCESSORIES_IDEAS = [
    'Oversized hoop earrings', 'Drop pearl earrings', 'Diamond stud earrings', 'Gold chandelier earrings', 'Silver ear cuffs', 'Bohemian tassel earrings', 'Geometric statement earrings',
    'Statement gold necklace', 'Minimal silver chain', 'Layered delicate necklaces', 'Black velvet choker', 'Single pearl pendant', 'Bold collar necklace', 'Long lariat necklace',
    'Bold cocktail ring', 'Stack of thin silver rings', 'Gold signet ring', 'A set of midi rings', 'Vintage-style engagement ring', 'Turquoise stone ring',
    'A stack of gold bangles', 'Wide silver cuff bracelet', 'Delicate charm bracelet', 'Classic tennis bracelet', 'Leather wrap bracelet', 'Beaded friendship bracelets',
    'Classic black beret', 'Wide-brim straw sunhat', 'Felt fedora hat', 'Silk turban headwrap', 'Bejeweled padded headband', 'Printed silk headscarf', 'Elegant fascinator',
    'Mini clutch purse', 'Chain-strap shoulder bag', 'Quilted leather handbag', 'Large canvas tote bag', 'Structured crossbody bag', 'Mini leather backpack',
    'Chic cat-eye sunglasses', 'Oversized black sunglasses', 'Classic aviator sunglasses', 'Retro round glasses', 'Clear lens fashion glasses',
    'Thin leather waist belt', 'Wide corset-style belt', 'Gold chain belt', 'Statement buckle leather belt',
    'Silk neck scarf', 'Sheer patterned tights', 'Fishnet stockings', 'Long satin gloves', 'Vintage brooch pin', 'Delicate silver anklet', 'Gold body chain'
];
const WOMEN_ACCESSORIES_OPTIONS: Effect[] = WOMEN_ACCESSORIES_IDEAS.map(name => ({
  name,
  prompt: `wearing ${name.toLowerCase()}.`,
}));

const MEN_ACCESSORIES_IDEAS = [
  'Classic wristwatch (leather strap)', 'Metal strap wristwatch', 'Thin silver bracelet', 'Leather bracelet',
  'Simple chain necklace', 'Cross pendant necklace', 'Sunglasses (wayfarer)', 'Sunglasses (aviator)',
  'Tie (solid color)', 'Slim patterned tie', 'Bow tie (black)', 'Pocket square',
  'Cufflinks (silver)', 'Leather belt (black)', 'Leather belt (brown)', 'Fedora hat',
  'Beanie knit cap', 'Leather gloves', 'Backpack (leather)', 'Crossbody messenger bag',
];
const MEN_ACCESSORIES_OPTIONS: Effect[] = MEN_ACCESSORIES_IDEAS.map(name => ({
  name,
  prompt: `wearing a men's ${name.toLowerCase()}.`,
}));


const AccordionSection: React.FC<{ title: string; children: React.ReactNode; headerAction?: React.ReactNode; isOpen: boolean; onToggle: () => void; }> = ({ title, children, headerAction, isOpen, onToggle }) => {
    return (
        <div className="border-t border-white/10">
            <button onClick={onToggle} className="w-full flex justify-between items-center py-3 text-left font-semibold" aria-expanded={isOpen}>
                <span>{title}</span>
                <div className="flex items-center gap-2">
                    {headerAction && <div onClick={e => e.stopPropagation()}>{headerAction}</div>}
                     <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                </div>
            </button>
            {isOpen && <div className="pb-4">{children}</div>}
        </div>
    );
};


const PhotographyEditor: React.FC<PhotographyEditorProps> = ({ onGenerate, onImageSelect, initialImageUrl, onClearImage, isLoading, seedData, onSeedConsumed }) => {
    const [selectedEffects, setSelectedEffects] = useState<Record<EffectCategory, Effect[]>>({
        'Photo Styles': [],
        'Mood & Atmosphere': [],
        'Camera': [],
    });
    const [selectedHairStyles, setSelectedHairStyles] = useState<Effect[]>([]);
    const [selectedWardrobe, setSelectedWardrobe] = useState<Effect[]>([]);
    const [selectedExpression, setSelectedExpression] = useState<Effect[]>([]);
    const [selectedPoses, setSelectedPoses] = useState<Effect[]>([]);
    const [selectedBackground, setSelectedBackground] = useState<Effect[]>([]);
    const [selectedAccessories, setSelectedAccessories] = useState<Effect[]>([]);
    const [wardrobeFiles, setWardrobeFiles] = useState<File[]>([]);
    const [wardrobePreviews, setWardrobePreviews] = useState<string[]>([]);
    const [productFiles, setProductFiles] = useState<File[]>([]);
    const [productPreviews, setProductPreviews] = useState<string[]>([]);
    const [backgroundFiles, setBackgroundFiles] = useState<File[]>([]);
    const [backgroundPreviews, setBackgroundPreviews] = useState<string[]>([]);
    const [poseFiles, setPoseFiles] = useState<File[]>([]);
    const [posePreviews, setPosePreviews] = useState<string[]>([]);
    const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (seedData && seedData.url) {
            const processSeed = async () => {
                const file = await dataUrlToFile(seedData.url, `seed-${seedData.type}.png`);
                if (seedData.type === 'wardrobe') {
                    setWardrobeFiles([file]);
                    setWardrobePreviews([seedData.url]);
                    toggleAccordion('Wardrobe', true);
                } else if (seedData.type === 'background') {
                    setBackgroundFiles([file]);
                    setBackgroundPreviews([seedData.url]);
                    toggleAccordion('Background', true);
                } else if (seedData.type === 'pose') {
                    setPoseFiles([file]);
                    setPosePreviews([seedData.url]);
                    toggleAccordion('Poses', true);
                }
                onSeedConsumed();
            };
            processSeed();
        }
    }, [seedData, onSeedConsumed]);

    const toggleAccordion = (title: string, forceOpen = false) => {
        setOpenAccordions(prev => ({
            ...prev,
            [title]: forceOpen ? true : !prev[title]
        }));
    };

    const handleSelectEffect = (category: EffectCategory, effect: Effect) => {
        setSelectedEffects(prev => {
            const currentCategoryEffects = prev[category];
            const isSelected = currentCategoryEffects.some(e => e.name === effect.name);
            const newCategoryEffects = isSelected
                ? currentCategoryEffects.filter(e => e.name !== effect.name)
                : [...currentCategoryEffects, effect];
            return { ...prev, [category]: newCategoryEffects };
        });
    };
    
    const handleClearEffectCategory = (category: EffectCategory) => {
        setSelectedEffects(prev => ({ ...prev, [category]: [] }));
    };
    
    const handleSelectRandom9ForCategory = (category: EffectCategory) => {
        const options = PHOTO_EFFECTS[category];
        const shuffled = [...options].sort(() => 0.5 - Math.random());
        // Ensure "One Frame" is not selected in random, as it's a special mode
        const filteredShuffled = shuffled.filter(e => e.prompt !== 'ONE_FRAME_9_POSES');
        setSelectedEffects(prev => ({ ...prev, [category]: filteredShuffled.slice(0, 9) }));
    };

    const handleToggleMultiSelect = (effect: Effect, setter: React.Dispatch<React.SetStateAction<Effect[]>>) => {
        setter(prev => prev.some(e => e.name === effect.name)
            ? prev.filter(e => e.name !== effect.name)
            : [...prev, effect]);
    };

    const handleSelectRandom9 = (options: Effect[], setter: React.Dispatch<React.SetStateAction<Effect[]>>) => {
        const shuffled = [...options].sort(() => 0.5 - Math.random());
        setter(shuffled.slice(0, 9));
    };

    const handleWardrobeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const filesToAdd = Array.from(e.target.files);
        const totalWillBe = wardrobeFiles.length + filesToAdd.length;

        if (totalWillBe > 4) {
            alert("You can upload a maximum of 4 wardrobe images.");
            e.target.value = ''; // Reset the input
            return;
        }

        const newFiles = [...wardrobeFiles, ...filesToAdd];
        setWardrobeFiles(newFiles);

        const newPreviews: string[] = [...wardrobePreviews];
        let filesProcessed = 0;
        filesToAdd.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                newPreviews.push(event.target!.result as string);
                filesProcessed++;
                if (filesProcessed === filesToAdd.length) {
                    setWardrobePreviews(newPreviews);
                }
            };
            reader.readAsDataURL(file);
        });
         e.target.value = ''; // Reset the input for re-selection of same file
    };

    const removeWardrobeImage = (indexToRemove: number) => {
        setWardrobeFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setWardrobePreviews(prev => prev.filter((_, i) => i !== indexToRemove));
    };

    const handleProductFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const filesToAdd = Array.from(e.target.files);
        const totalWillBe = productFiles.length + filesToAdd.length;

        if (totalWillBe > 4) {
            alert("You can upload a maximum of 4 product images.");
            e.target.value = ''; // Reset the input
            return;
        }

        const newFiles = [...productFiles, ...filesToAdd];
        setProductFiles(newFiles);

        const newPreviews: string[] = [...productPreviews];
        let filesProcessed = 0;
        filesToAdd.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                newPreviews.push(event.target!.result as string);
                filesProcessed++;
                if (filesProcessed === filesToAdd.length) {
                    setProductPreviews(newPreviews);
                }
            };
            reader.readAsDataURL(file);
        });
         e.target.value = ''; // Reset the input for re-selection of same file
    };

    const removeProductImage = (indexToRemove: number) => {
        setProductFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setProductPreviews(prev => prev.filter((_, i) => i !== indexToRemove));
    };

    const handleBackgroundFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const filesToAdd = Array.from(e.target.files);
        if (backgroundFiles.length + filesToAdd.length > 4) {
            alert("You can upload a maximum of 4 background images.");
            return;
        }
        setBackgroundFiles(prev => [...prev, ...filesToAdd]);
        filesToAdd.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                setBackgroundPreviews(prev => [...prev, event.target!.result as string]);
            };
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const removeBackgroundImage = (indexToRemove: number) => {
        setBackgroundFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setBackgroundPreviews(prev => prev.filter((_, i) => i !== indexToRemove));
    };

    const handlePoseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const filesToAdd = Array.from(e.target.files);
        if (poseFiles.length + filesToAdd.length > 4) {
            alert("You can upload a maximum of 4 pose images.");
            return;
        }
        setPoseFiles(prev => [...prev, ...filesToAdd]);
        filesToAdd.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                setPosePreviews(prev => [...prev, event.target!.result as string]);
            };
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const removePoseImage = (indexToRemove: number) => {
        setPoseFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setPosePreviews(prev => prev.filter((_, i) => i !== indexToRemove));
    };


    const handleGenerateClick = () => {
        const mainEffects = [
            ...selectedEffects['Photo Styles'],
            ...selectedEffects['Mood & Atmosphere'],
            ...selectedEffects.Camera,
        ];

        const isOneFrameSelected = mainEffects.some(e => e.prompt === 'ONE_FRAME_9_POSES');
        
        const variationSources = {
            hairStyle: selectedHairStyles,
            wardrobe: selectedWardrobe,
            expression: selectedExpression,
            pose: selectedPoses,
            background: selectedBackground,
            accessories: selectedAccessories,
            wardrobeFile: wardrobeFiles,
            productFile: productFiles,
            backgroundFile: backgroundFiles,
            poseFile: poseFiles,
        };

        const tasks: GenerationTask[] = [];

        if (isOneFrameSelected) {
            const basePrompt = "Generate a single image that is a 3x3 grid, with each cell showing the subject in a different professional model pose.";
            
            const otherEffects = [
                ...mainEffects.filter(e => e.prompt !== 'ONE_FRAME_9_POSES').map(e => e.prompt),
                selectedHairStyles[0]?.prompt,
                selectedWardrobe[0]?.prompt,
                selectedExpression[0]?.prompt,
                selectedBackground[0]?.prompt,
                selectedAccessories[0]?.prompt,
            ].filter(Boolean);

            let finalPrompt = `${basePrompt} The style, wardrobe, background, and accessories should be consistent across all 9 poses, using the following effects: ${otherEffects.join('. ')}`;
            if (otherEffects.length === 0) {
                 finalPrompt = basePrompt;
            }

            const promptParts = [finalPrompt];
            const secondaryFiles: File[] = [];
            const titleParts: string[] = ['One Frame'];
            
            if (wardrobeFiles.length > 0) {
                promptParts.push("From the provided reference image, identify only the clothing items and accessories. Completely ignore the person wearing them. Transfer these identified fashion items onto the main subject in the primary image. The clothing must be adapted realistically to the main subject's pose, body shape, and proportions, including natural folds and shadows. Do not change the main subject's physical appearance (face, hair, skin).");
                secondaryFiles.push(wardrobeFiles[0]);
                titleParts.push('Custom Wardrobe');
            }
            if (productFiles.length > 0) {
                promptParts.push("Product Placement: Create a professional advertisement photo where the subject is holding or interacting naturally with the product from the reference image.");
                secondaryFiles.push(productFiles[0]);
                titleParts.push('Product Placement');
            }
            if (backgroundFiles.length > 0) {
                promptParts.push("Use the provided reference image as the new background for the subject. The subject should be realistically integrated into this new background, ensuring that lighting, shadows, scale, and color grading match perfectly to create a seamless, photorealistic composition.");
                secondaryFiles.push(backgroundFiles[0]);
                titleParts.push('Custom Background');
            }
            if (poseFiles.length > 0) {
                promptParts.push("Use the provided reference sketch image as a pose reference for the subject. The subject should be redrawn to match the pose in the reference sketch, while maintaining their original appearance and clothing.");
                secondaryFiles.push(poseFiles[0]);
                titleParts.push('Custom Pose');
            }
            
            tasks.push({
                prompt: promptParts.join(' '),
                title: titleParts.join(' | '),
                ...(secondaryFiles.length > 0 && { secondaryFiles }),
            });
        } else {
            const basePrompt = mainEffects.map(e => e.prompt).join('. ');
            const loopCount = Math.max(1, ...Object.values(variationSources).map(source => source.length));
            
            if (loopCount <= 1 && mainEffects.length === 0 && Object.values(variationSources).every(s => s.length === 0)) {
                return;
            }

            const variationTasks: GenerationTask[] = [];
            for (let i = 0; i < loopCount; i++) {
                const promptParts = [basePrompt];
                const titleParts: string[] = mainEffects.map(e => e.name);
                const secondaryFiles: File[] = [];

                const hairStyle = variationSources.hairStyle.length > 0 ? variationSources.hairStyle[i % variationSources.hairStyle.length] : null;
                if (hairStyle) { promptParts.push(`Hair: ${hairStyle.prompt}.`); titleParts.push(hairStyle.name); }
                const wardrobe = variationSources.wardrobe.length > 0 ? variationSources.wardrobe[i % variationSources.wardrobe.length] : null;
                if (wardrobe) { promptParts.push(`Wardrobe: The subject is ${wardrobe.prompt}.`); titleParts.push(wardrobe.name); }
                const pose = variationSources.pose.length > 0 ? variationSources.pose[i % variationSources.pose.length] : null;
                if (pose) { promptParts.push(`Pose: The subject is ${pose.prompt}.`); titleParts.push(pose.name); }
                const expression = variationSources.expression.length > 0 ? variationSources.expression[i % variationSources.expression.length] : null;
                if (expression) { promptParts.push(`Expression: The subject has ${expression.prompt}.`); titleParts.push(expression.name); }
                const background = variationSources.background.length > 0 ? variationSources.background[i % variationSources.background.length] : null;
                if (background) { promptParts.push(`Background: The subject is ${background.prompt}.`); titleParts.push(background.name); }
                const accessory = variationSources.accessories.length > 0 ? variationSources.accessories[i % variationSources.accessories.length] : null;
                if (accessory) { promptParts.push(`Accessories: The subject is ${accessory.prompt}.`); titleParts.push(accessory.name); }
                
                const wardrobeFile = variationSources.wardrobeFile.length > 0 ? variationSources.wardrobeFile[i % variationSources.wardrobeFile.length] : null;
                if (wardrobeFile) {
                    promptParts.push("From the provided reference image, identify only the clothing items and accessories. Completely ignore the person wearing them. Transfer these identified fashion items onto the main subject in the primary image. The clothing must be adapted realistically to the main subject's pose, body shape, and proportions, including natural folds and shadows. Do not change the main subject's physical appearance (face, hair, skin).");
                    secondaryFiles.push(wardrobeFile);
                    titleParts.push('Custom Wardrobe');
                }
                const productFile = variationSources.productFile.length > 0 ? variationSources.productFile[i % variationSources.productFile.length] : null;
                if (productFile) {
                    promptParts.push("Product Placement: Create a professional advertisement photo where the subject is holding or interacting naturally with the product from the reference image.");
                    secondaryFiles.push(productFile);
                    titleParts.push('Product Placement');
                }
                const backgroundFile = variationSources.backgroundFile.length > 0 ? variationSources.backgroundFile[i % variationSources.backgroundFile.length] : null;
                if (backgroundFile) {
                    promptParts.push("Use the provided reference image as the new background for the subject. The subject should be realistically integrated into this new background, ensuring that lighting, shadows, scale, and color grading match perfectly to create a seamless, photorealistic composition.");
                    secondaryFiles.push(backgroundFile);
                    titleParts.push('Custom Background');
                }
                const poseFile = variationSources.poseFile.length > 0 ? variationSources.poseFile[i % variationSources.poseFile.length] : null;
                if (poseFile) {
                    promptParts.push("Use the provided reference sketch image as a pose reference for the subject. The subject should be redrawn to match the pose in the reference sketch, while maintaining their original appearance and clothing.");
                    secondaryFiles.push(poseFile);
                    titleParts.push('Custom Pose');
                }

                const finalPrompt = promptParts.filter(Boolean).join(' ');
                if (finalPrompt.trim() === '') continue;

                variationTasks.push({
                    prompt: finalPrompt,
                    title: titleParts.join(' | ') || 'Generated Image',
                    ...(secondaryFiles.length > 0 && { secondaryFiles }),
                });
            }

            // When multiple variations are selected, generate them as separate images
            // instead of a single grid. Cap at 9 to avoid excessive API calls.
            if (variationTasks.length > 0) {
                const cappedVariationTasks = variationTasks.slice(0, 9);
                tasks.push(...cappedVariationTasks);
            }
        }
        
        if (tasks.length > 0) {
            onGenerate(tasks);
        }
    };
    
    const isAnyOptionalSelected = selectedHairStyles.length > 0 || selectedWardrobe.length > 0 || selectedExpression.length > 0 || selectedPoses.length > 0 || selectedBackground.length > 0 || selectedAccessories.length > 0 || wardrobeFiles.length > 0 || productFiles.length > 0 || backgroundFiles.length > 0 || poseFiles.length > 0;
    const isAnyEffectSelected = Object.values(selectedEffects).some(arr => arr.length > 0);
    const isGenerateDisabled = isLoading || !initialImageUrl || (!isAnyEffectSelected && !isAnyOptionalSelected);

    return (
        <div className="flex flex-col gap-4">
            <ImageEditorCanvas onImageSelect={onImageSelect} initialImageUrl={initialImageUrl} onMaskChange={() => {}} onClearImage={onClearImage} isMaskToolActive={false} />
            <p className="text-xs text-gray-400 -mb-2">Select effects to combine. Use the optional settings below for more variations.</p>

            <div className="flex flex-col gap-2 max-h-[30rem] overflow-y-auto pr-2">
                {(Object.keys(PHOTO_EFFECTS) as EffectCategory[]).map(category => {
                    const title = `${category}`;
                    return (
                        <AccordionSection 
                            key={category} 
                            title={title}
                            isOpen={!!openAccordions[title]}
                            onToggle={() => toggleAccordion(title)}
                            headerAction={
                                <div className="flex items-center gap-2">
                                    {selectedEffects[category].length > 0 && (
                                        <button onClick={() => handleClearEffectCategory(category)} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    )}
                                    <button onClick={() => handleSelectRandom9ForCategory(category)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button>
                                </div>
                            }
                        >
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {PHOTO_EFFECTS[category].map(effect => {
                                    const isSelected = selectedEffects[category].some(e => e?.name === effect.name);
                                    return <button key={effect.name} onClick={() => handleSelectEffect(category, effect)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                                })}
                            </div>
                        </AccordionSection>
                    );
                })}
                 <AccordionSection
                    key="Hair Style"
                    title="Hair Style"
                    isOpen={!!openAccordions["Hair Style"]}
                    onToggle={() => toggleAccordion("Hair Style")}
                    headerAction={
                        <div className="flex items-center gap-2">
                            {selectedHairStyles.length > 0 && (
                                <button onClick={() => setSelectedHairStyles([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                    </svg>
                                </button>
                            )}
                            <button onClick={() => handleSelectRandom9([...WOMEN_HAIR_STYLE_OPTIONS, ...MEN_HAIR_STYLE_OPTIONS], setSelectedHairStyles)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button>
                        </div>
                    }
                >
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Female Styles</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {WOMEN_HAIR_STYLE_OPTIONS.map(effect => {
                            const isSelected = selectedHairStyles.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedHairStyles)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>

                    <h4 className="text-sm font-semibold text-gray-400 mt-4 mb-2">Male Styles</h4>
                     <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {MEN_HAIR_STYLE_OPTIONS.map(effect => {
                            const isSelected = selectedHairStyles.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedHairStyles)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                </AccordionSection>

                 <AccordionSection key="Wardrobe" title="Wardrobe" isOpen={!!openAccordions["Wardrobe"]} onToggle={() => toggleAccordion("Wardrobe")} headerAction={<div className="flex items-center gap-2">{selectedWardrobe.length > 0 && (<button onClick={() => setSelectedWardrobe([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>)}<button onClick={() => handleSelectRandom9([...WOMEN_WARDROBE_OPTIONS, ...MEN_WARDROBE_OPTIONS], setSelectedWardrobe)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button></div>}>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Women's Editorial Wardrobe</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {WOMEN_WARDROBE_OPTIONS.map(effect => {
                            const isSelected = selectedWardrobe.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedWardrobe)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>

                    <h4 className="text-sm font-semibold text-gray-400 mt-4 mb-2">Male Formal Wear</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {MEN_WARDROBE_OPTIONS.map(effect => {
                            const isSelected = selectedWardrobe.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedWardrobe)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>

                     <div className="mt-4">
                        <label className="text-xs font-semibold text-gray-400">Wardrobe from Image (Max 4)</label>
                        <div className="grid grid-cols-4 gap-2 mt-1">
                            {wardrobePreviews.map((src, index) => (
                                <div key={index} className="relative aspect-square">
                                    <div className={`relative w-full h-full rounded-md p-0.5 ${wardrobeFiles.length > 0 ? 'border-2 border-orange-500' : ''}`}>
                                        <img src={src} alt={`Wardrobe preview ${index + 1}`} className="w-full h-full object-cover rounded-sm" />
                                        <button onClick={() => removeWardrobeImage(index)} className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-full text-white hover:bg-red-600 transition-colors" aria-label={`Remove image ${index + 1}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {wardrobeFiles.length < 4 && (
                                <label className="aspect-square flex flex-col items-center justify-center text-gray-500 border-2 border-dashed border-white/20 rounded-md cursor-pointer hover:bg-gray-800/50 hover:border-orange-500 transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                                    <span className="text-xs mt-1">Add</span>
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={handleWardrobeFileChange} />
                                </label>
                            )}
                        </div>
                    </div>
                </AccordionSection>

                <AccordionSection key="Expressions" title="Expressions" isOpen={!!openAccordions["Expressions"]} onToggle={() => toggleAccordion("Expressions")} headerAction={<div className="flex items-center gap-2">{selectedExpression.length > 0 && (<button onClick={() => setSelectedExpression([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>)}<button onClick={() => handleSelectRandom9(EXPRESSION_OPTIONS, setSelectedExpression)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button></div>}>
                     <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {EXPRESSION_OPTIONS.map(effect => {
                            const isSelected = selectedExpression.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedExpression)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                </AccordionSection>

                <AccordionSection key="Poses" title="Poses" isOpen={!!openAccordions["Poses"]} onToggle={() => toggleAccordion("Poses")} headerAction={<div className="flex items-center gap-2">{selectedPoses.length > 0 && (<button onClick={() => setSelectedPoses([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>)}<button onClick={() => handleSelectRandom9(POSE_OPTIONS, setSelectedPoses)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button></div>}>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {POSE_OPTIONS.map(effect => {
                            const isSelected = selectedPoses.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedPoses)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                    <div className="mt-4 pt-4 border-t border-white/10">
                        <label className="text-xs font-semibold text-gray-400">Pose from Image (Max 4)</label>
                        <p className="text-xs text-gray-500 mb-2">Upload a sketch or reference photo to apply the pose to your subject.</p>
                        <div className="grid grid-cols-4 gap-2 mt-1">
                            {posePreviews.map((src, index) => (
                                <div key={index} className="relative aspect-square">
                                    <img src={src} alt={`Pose preview ${index + 1}`} className="w-full h-full object-cover rounded-md" />
                                    <button onClick={() => removePoseImage(index)} className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-full text-white hover:bg-red-600 transition-colors" aria-label={`Remove image ${index + 1}`}>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                    </button>
                                </div>
                            ))}
                            {poseFiles.length < 4 && (
                                <label className="aspect-square flex flex-col items-center justify-center text-gray-500 border-2 border-dashed border-white/20 rounded-md cursor-pointer hover:bg-gray-800/50 hover:border-orange-500 transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                                    <span className="text-xs mt-1">Add</span>
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={handlePoseFileChange} />
                                </label>
                            )}
                        </div>
                    </div>
                </AccordionSection>

                <AccordionSection key="Background" title="Background" isOpen={!!openAccordions["Background"]} onToggle={() => toggleAccordion("Background")} headerAction={<div className="flex items-center gap-2">{selectedBackground.length > 0 && (<button onClick={() => setSelectedBackground([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>)}<button onClick={() => handleSelectRandom9(BACKGROUND_OPTIONS, setSelectedBackground)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button></div>}>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {BACKGROUND_OPTIONS.map(effect => {
                            const isSelected = selectedBackground.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedBackground)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                    <div className="mt-4">
                        <label className="text-xs font-semibold text-gray-400">Background from Image (Max 4)</label>
                        <div className="grid grid-cols-4 gap-2 mt-1">
                            {backgroundPreviews.map((src, index) => (
                                <div key={index} className="relative aspect-square">
                                    <img src={src} alt={`Background preview ${index + 1}`} className="w-full h-full object-cover rounded-md" />
                                    <button onClick={() => removeBackgroundImage(index)} className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-full text-white hover:bg-red-600 transition-colors" aria-label={`Remove image ${index + 1}`}>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                    </button>
                                </div>
                            ))}
                            {backgroundFiles.length < 4 && (
                                <label className="aspect-square flex flex-col items-center justify-center text-gray-500 border-2 border-dashed border-white/20 rounded-md cursor-pointer hover:bg-gray-800/50 hover:border-orange-500 transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                                    <span className="text-xs mt-1">Add</span>
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={handleBackgroundFileChange} />
                                </label>
                            )}
                        </div>
                    </div>
                </AccordionSection>
                
                <AccordionSection key="Accessories" title="Accessories" isOpen={!!openAccordions["Accessories"]} onToggle={() => toggleAccordion("Accessories")} headerAction={<div className="flex items-center gap-2">{selectedAccessories.length > 0 && (<button onClick={() => setSelectedAccessories([])} className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Clear selection"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg></button>)}<button onClick={() => handleSelectRandom9([...WOMEN_ACCESSORIES_OPTIONS, ...MEN_ACCESSORIES_OPTIONS], setSelectedAccessories)} className="text-xs font-semibold py-1 px-2 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors">Select Random 9</button></div>}>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Women's Accessories</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {WOMEN_ACCESSORIES_OPTIONS.map(effect => {
                            const isSelected = selectedAccessories.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedAccessories)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                    <h4 className="text-sm font-semibold text-gray-400 mt-4 mb-2">Men's Accessories</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {MEN_ACCESSORIES_OPTIONS.map(effect => {
                            const isSelected = selectedAccessories.some(s => s.name === effect.name);
                            return <button key={effect.name} onClick={() => handleToggleMultiSelect(effect, setSelectedAccessories)} className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}>{effect.name}</button>;
                        })}
                    </div>
                </AccordionSection>

                <AccordionSection key="Product Placement" title="Product Placement (Optional)" isOpen={!!openAccordions["Product Placement (Optional)"]} onToggle={() => toggleAccordion("Product Placement (Optional)")}>
                    <div className="mt-2">
                        <label className="text-xs font-semibold text-gray-400">Product from Image (Max 4)</label>
                        <p className="text-xs text-gray-500 mb-2">Upload a product image to have the subject hold or interact with it.</p>
                        <div className="grid grid-cols-4 gap-2 mt-1">
                            {productPreviews.map((src, index) => (
                                <div key={index} className="relative aspect-square">
                                    <div className={`relative w-full h-full rounded-md p-0.5 ${productFiles.length > 0 ? 'border-2 border-orange-500' : ''}`}>
                                        <img src={src} alt={`Product preview ${index + 1}`} className="w-full h-full object-cover rounded-sm" />
                                        <button onClick={() => removeProductImage(index)} className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-full text-white hover:bg-red-600 transition-colors" aria-label={`Remove image ${index + 1}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {productFiles.length < 4 && (
                                <label className="aspect-square flex flex-col items-center justify-center text-gray-500 border-2 border-dashed border-white/20 rounded-md cursor-pointer hover:bg-gray-800/50 hover:border-orange-500 transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                                    <span className="text-xs mt-1">Add</span>
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={handleProductFileChange} />
                                </label>
                            )}
                        </div>
                    </div>
                </AccordionSection>
            </div>

            <button
                onClick={handleGenerateClick}
                disabled={isGenerateDisabled}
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
                        <span>Generate Images</span>
                    </>
                )}
            </button>
        </div>
    );
};

export default PhotographyEditor;