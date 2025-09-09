
import { GoogleGenAI, Modality } from "@google/genai";
import type { GeneratedContent } from '../types';

let ai: GoogleGenAI | null = null;

/**
 * Resets the API client instance. This should be called when the API key changes.
 */
export function resetApiClient(): void {
  ai = null;
}

function getClient(): GoogleGenAI {
  if (ai) {
    return ai;
  }
  
  const apiKey = localStorage.getItem('gemini-api-key');

  if (!apiKey) {
    throw new Error("API Key not found. Please click the 'API Key' button in the header to set it.");
  }
  
  try {
    ai = new GoogleGenAI({ apiKey: apiKey });
    return ai;
  } catch (error) {
     console.error("Failed to initialize GoogleGenAI client:", error);
     ai = null; // Reset on failure
     throw new Error("Failed to initialize Gemini client. Your API Key might be malformed or invalid.");
  }
}

/**
 * Exposes the initialized GoogleGenAI client instance.
 * @returns The initialized GoogleGenAI client.
 */
export function getGeminiClient(): GoogleGenAI {
    return getClient();
}

export async function generateImage(
    prompt: string,
    aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4',
    numberOfImages: number
): Promise<GeneratedContent[]> {
  try {
    const localAi = getClient();
    const response = await localAi.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: numberOfImages,
          outputMimeType: 'image/jpeg',
          aspectRatio: aspectRatio,
        },
    });

    const images = response.generatedImages;

    if (!images || images.length === 0) {
        throw new Error("The model did not return an image. The request may have been denied. Please try a different prompt.");
    }
    
    return images.map(img => {
        const base64ImageBytes: string = img.image.imageBytes;
        const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
        return { imageUrl: imageUrl, text: null };
    });

  } catch (error) {
    console.error("Error calling Gemini API for image generation:", error);
    if (error instanceof Error) {
        let errorMessage = error.message;
        // The SDK might return a JSON string in the error message
        try {
            const parsedError = JSON.parse(errorMessage);
            if (parsedError.error && parsedError.error.message) {
                 errorMessage = parsedError.error.message;
            }
        } catch (e) {
            // Not a JSON string, use original message.
        }
        throw new Error(errorMessage);
    }
    throw new Error("An unknown error occurred while communicating with the API.");
  }
}

export async function editImage(
    base64ImageData: string, 
    mimeType: string, 
    prompt: string,
    maskBase64: string | null,
    secondaryImages: { base64: string; mimeType: string }[] | null
): Promise<GeneratedContent> {
  try {
    const localAi = getClient();
    let fullPrompt = prompt;
    const parts: any[] = [
      {
        inlineData: {
          data: base64ImageData,
          mimeType: mimeType,
        },
      },
    ];

    // The mask must immediately follow the image it applies to.
    if (maskBase64) {
      parts.push({
        inlineData: {
          data: maskBase64,
          mimeType: 'image/png', // Masks are always drawn as PNGs
        },
      });
      fullPrompt = `Apply the following instruction only to the masked area of the image: "${prompt}". Preserve the unmasked area.`;
    }
    
    if (secondaryImages) {
        for (const image of secondaryImages) {
            parts.push({
                inlineData: {
                    data: image.base64,
                    mimeType: image.mimeType,
                },
            });
        }
    }

    parts.push({ text: fullPrompt });

    const response = await localAi.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const result: GeneratedContent = { imageUrl: null, text: null };

    // Safely access response parts to prevent crashes
    const responseParts = response.candidates?.[0]?.content?.parts;

    if (responseParts) {
      for (const part of responseParts) {
        if (part.text) {
          result.text = (result.text ? result.text + "\n" : "") + part.text;
        } else if (part.inlineData) {
          const base64ImageBytes: string = part.inlineData.data;
          result.imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
      }
    }

    if (!result.imageUrl && !result.text) {
        const finishReason = response.candidates?.[0]?.finishReason;
        const safetyRatings = response.candidates?.[0]?.safetyRatings;
        let errorMessage = "The model did not return any content. The request may have been denied. Please try a different image or prompt.";
        
        if (finishReason === 'SAFETY') {
            const blockedCategories = safetyRatings?.filter(r => r.blocked).map(r => r.category).join(', ');
            errorMessage = `The request was blocked for safety reasons. Categories: ${blockedCategories || 'Unknown'}. Please modify your prompt or image.`;
        }
        
        throw new Error(errorMessage);
    }

    return result;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        let errorMessage = error.message;
        try {
            // The error message from the SDK may be a JSON string.
            const parsedError = JSON.parse(errorMessage);
            if (parsedError.error && parsedError.error.message) {
                errorMessage = parsedError.error.message;
            }
        } catch (e) {
            // Not a JSON string, use original message.
        }
        throw new Error(errorMessage);
    }
    throw new Error("An unknown error occurred while communicating with the API.");
  }
}
