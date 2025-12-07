import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client
// Note: API Key must be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeImageForMetadata = async (
  base64Image: string, 
  mimeType: string
): Promise<{ title: string; description: string }> => {
  try {
    const model = 'gemini-2.5-flash';
    
    const prompt = `
      Analyze this image. It will be used to generate a 3D model.
      Provide a short, cool title (max 3 words) and a brief description (max 1 sentence) of the object.
      Return JSON format: { "title": "string", "description": "string" }
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    return JSON.parse(text);

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      title: "Unknown Object",
      description: "An object processed for 3D reconstruction."
    };
  }
};