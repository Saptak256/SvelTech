import { GoogleGenAI, Type } from "@google/genai";
import { ClothingItem } from "../types";

// WARNING: Do NOT expose Gemini API keys on the client!
// API keys should only be used on a secure backend server.
// This should be replaced with a backend proxy endpoint.
// For now, we create a client instance - but in production,
// use a backend service to handle all API calls.
const ai = import.meta.env.VITE_GEMINI_API_KEY 
  ? new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY })
  : null;

const MODEL_FLASH = 'gemini-2.5-flash';

export const analyzeClothingImage = async (base64Image: string): Promise<{ category: string, color: string, season: string, tags: string[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: "Analyze this clothing item. return a JSON object with fields: category (Top, Bottom, Dress, Outerwear, Shoes, Accessory), color (main color), season (Spring, Summer, Fall, Winter, All), and tags (array of strings for style, pattern, fabric)."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            color: { type: Type.STRING },
            season: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["category", "color", "season", "tags"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("AI Analysis failed:", error);
    // Fallback for demo if API key is missing or fails
    return {
      category: 'Top',
      color: 'Unknown',
      season: 'All',
      tags: ['casual']
    };
  }
};

export const generateOutfitSuggestion = async (
  occasion: string,
  wardrobe: ClothingItem[],
  userPreferences: string[]
): Promise<{ outfitName: string, selectedItemIds: string[], reasoning: string, suggestions: string[] }> => {
  try {
    const wardrobeDescription = wardrobe.map(item => 
      `ID: ${item.id}, Type: ${item.category}, Color: ${item.color}, Tags: ${item.tags.join(', ')}`
    ).join('\n');

    const prompt = `
      I am going to a "${occasion}".
      My style preferences are: ${userPreferences.join(', ')}.
      
      Here is my wardrobe:
      ${wardrobeDescription}
      
      Please suggest an outfit from my wardrobe. 
      Return a JSON object with:
      - outfitName: Creative name for the look
      - selectedItemIds: Array of IDs of items from my wardrobe to wear together.
      - reasoning: Why this works for the occasion.
      - suggestions: Array of strings suggesting what to buy/add if something is missing.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            outfitName: { type: Type.STRING },
            selectedItemIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            reasoning: { type: Type.STRING },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Outfit generation failed:", error);
    return {
      outfitName: "Casual Fallback",
      selectedItemIds: wardrobe.length > 0 ? [wardrobe[0].id] : [],
      reasoning: "AI service is currently unavailable.",
      suggestions: ["Check your internet connection"]
    };
  }
};

// --- NEW FUNCTION FOR VOICE ASSISTANT ---
export const describeOutfitForVoice = async (base64Image: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: "You are a fashion stylist. Look at this image and briefly describe it to the user in 2 sentences. Be enthusiastic." }
        ]
      }
    });
    return response.text || "I see the image, but I'm having trouble describing it right now.";
  } catch (error) {
    console.error("Voice Analysis failed:", error);
    return "I'm having trouble seeing the image right now.";
  }
};
// ----------------------------------------

export const getTrendMatches = async (preferences: string[]): Promise<{ title: string, description: string, fitScore: number }[]> => {
    try {
        const prompt = `
            Based on these style preferences: ${preferences.join(', ')}.
            Suggest 3 fashion trends that would suit me.
            Return JSON array of objects with: title, description, and fitScore (0-100 integer representing how well it matches).
        `;
        const response = await ai.models.generateContent({
            model: MODEL_FLASH,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                 responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            description: { type: Type.STRING },
                            fitScore: { type: Type.INTEGER }
                        }
                    }
                }
            }
        });
        const text = response.text;
        if(!text) return [];
        return JSON.parse(text);
    } catch (e) {
        return [
            { title: "Minimalist Chic", description: "Clean lines and neutral tones.", fitScore: 85 },
            { title: "Athleisure", description: "Comfort meets style.", fitScore: 70 },
            { title: "Vintage Revival", description: "Retro aesthetics from the 90s.", fitScore: 60 }
        ];
    }
}
