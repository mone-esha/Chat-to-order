import { GoogleGenAI } from "@google/genai";
import { ExtractedOrderSchema, type ExtractedOrder } from "@chat-to-order/shared";

const apiKey = process.env.LLM_API_KEY;
if (!apiKey) throw new Error("❌ LLM_API_KEY is missing from your bot/.env file!");

const ai = new GoogleGenAI({ apiKey });

export async function extractOrder(message: string): Promise<ExtractedOrder | null> {
  const prompt = `
    You are a strict data extractor for a Bangladeshi e-commerce bot.
    Extract order details from the message into a JSON object.
    
    STRICT RULES:
    1. NEVER invent a value. If a field is missing, use null.
    2. missing[] MUST list every missing required field: "address", "paymentMethod", and "size".
    3. If no items are requested, missing[] should still list "items", "address", "paymentMethod".
    4. Do NOT extract color. Always set "color": null.
    5. Keep colors and descriptions IN the rawName. (e.g. "lal shirt" -> rawName: "lal shirt").
    6. DO NOT include quantity numbers in the rawName. (e.g. "2 red shirt" -> rawName: "red shirt", quantity: 2).
    7. Keep sizes in English! If the user says "এল", you must return "L".
    8. Language rules:
       - "en": Pure English
       - "bn": Pure Bangla
       - "banglish": Bangla words in English letters
       - "mixed": Mixes English and Bangla script in the same sentence
    
    Return ONLY a valid JSON object:
    {
      "items": [{ "rawName": "string", "quantity": 1, "size": "string|null", "color": null }],
      "address": "string|null",
      "paymentMethod": "cod"|"bkash"|"nagad"|null,
      "language": "en"|"bn"|"banglish"|"mixed"|null,
      "missing": ["string"]
    }
    
    Message: "${message}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite", 
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const rawJson = response.text;
    if (!rawJson) return null;

    const parsed = JSON.parse(rawJson);
    const result = ExtractedOrderSchema.safeParse(parsed);

    if (result.success) {
      return result.data;
    } else {
      console.error("❌ Zod Validation Failed:", result.error);
      return null;
    }
  } catch (error) {
    console.error("LLM Error:", error);
    return null;
  }
}