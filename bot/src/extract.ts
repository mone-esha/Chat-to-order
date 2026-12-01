import { ExtractedOrderSchema, type ExtractedOrder } from "@chat-to-order/shared";
import { complete } from "./llm.js";

const SYSTEM_PROMPT = `You extract shop orders from customer chat messages... (Paste the rest of Claude's prompt here)`;

function parseJson(raw: string): unknown {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  try { return JSON.parse(cleaned); } catch { return null; }
}

export async function extractOrder(message: string): Promise<ExtractedOrder | null> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await complete(SYSTEM_PROMPT, message);
    const parsed = ExtractedOrderSchema.safeParse(parseJson(raw));
    if (parsed.success) return parsed.data;
    console.warn(`Extraction attempt ${attempt} failed validation`);
  }
  return null;
}