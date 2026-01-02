
import { GoogleGenAI, Type } from "@google/genai";

// Fix: Removed global initialization of GoogleGenAI to ensure the latest API key from process.env.API_KEY is used for every call.

export const askKingdomGuide = async (prompt: string) => {
  // Fix: Instantiate GoogleGenAI inside the function using process.env.API_KEY directly.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are the Kingdom Guide for 'Oneness Kingdom'. You explain the philosophy of love, peace, and harmony. Speak in Japanese.",
      }
    });
    // Fix: Access .text property instead of .text() method.
    return response.text;
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return "申し訳ありません。エラーが発生しました。現在、ガイドは瞑想中ですが、私たちは常に愛と調和の中にあります。";
  }
};

export const reviewContent = async (content: string) => {
  // Fix: Instantiate GoogleGenAI inside the function.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Review the following social media post for 'Oneness Kingdom'. 
      Community standards: No hate speech, no harassment, no illegal content, promote harmony.
      
      Post: "${content}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            action: {
              type: Type.STRING,
              description: "One of: 'safe', 'remove', 'escalate'",
            },
            reason: {
              type: Type.STRING,
              description: "Brief reason for the action in Japanese",
            },
            confidence: {
              type: Type.NUMBER,
              description: "Confidence level between 0 and 1",
            }
          },
          required: ["action", "reason", "confidence"]
        }
      }
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("AI Moderation Error:", error);
    // Robust error handling with a safe fallback
    return { action: 'escalate', reason: 'AIによる自動レビュー中にエラーが発生しました。管理者の確認が必要です。', confidence: 0 };
  }
};

export const generateCharacterProfile = async (answers: any) => {
  // Fix: Instantiate GoogleGenAI inside the function.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `Based on these onboarding answers, generate a 3-4 sentence character profile in Japanese for a social platform called Oneness Kingdom. Be warm, poetic, and encouraging. Focus on their inner essence.
  Answers: ${JSON.stringify(answers)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "You are a soul-reading guide. Create a short, beautiful profile based on user's personality traits and preferences. Use Japanese.",
      }
    });
    return response.text || "あなたは素晴らしい可能性を秘めた旅人です。";
  } catch (error) {
    return "あなたは素晴らしい可能性を秘めた旅人です。愛と調和を大切にする心優しい魂を持っています。";
  }
};

export const generateCharacterImage = async (profileText: string, gender?: string) => {
  // Fix: Instantiate GoogleGenAI inside the function.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const summaryResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Summarize this character profile into a short, descriptive 2-sentence English summary focusing on visual and personality keywords: "${profileText}"`,
    });
    const summary = summaryResponse.text || "A gentle soul who loves harmony.";

    const genderTerm = gender === '男性' ? 'boy' : gender === '女性' ? 'girl' : 'character';
    const imagePrompt = `A cute chibi ${genderTerm}, full body shot, rendered in 2D vector art style. Big head, tiny body. ${summary} Large eyes with star sparkles, clean lines, soft shading. Simplified cozy room background.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: imagePrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      },
    });

    // Fix: Correctly iterate through response parts to find the image data, as recommended for image generation models.
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return "https://picsum.photos/seed/kawaii/500/500";
  } catch (error) {
    console.error("Image generation error:", error);
    return "https://picsum.photos/seed/kawaii/500/500";
  }
};
