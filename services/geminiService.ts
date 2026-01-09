
import { GoogleGenAI } from "@google/genai";

/**
 * Initializes the Gemini API client.
 * Note: process.env.API_KEY is expected to be provided by the environment.
 */
export const getGeminiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not defined in the environment.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

/**
 * Simple text generation helper.
 */
export const generateSimpleText = async (prompt: string): Promise<string | undefined> => {
  const ai = getGeminiClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
