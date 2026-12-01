import OpenAI from "openai";
import { config } from "./config.js";

const client = new OpenAI({ apiKey: config.llmKey });

export async function complete(system: string, user: string): Promise<string> {
  const res = await client.chat.completions.create({
    model: config.llmModel,
    temperature: 0,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ],
  });
  return res.choices[0]?.message?.content || "";
}