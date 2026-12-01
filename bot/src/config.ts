import dotenv from "dotenv";
dotenv.config();

if (!process.env.TELEGRAM_BOT_TOKEN) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing from your .env file!");
}

export const config = {
  telegramToken: process.env.TELEGRAM_BOT_TOKEN,
  llmKey: process.env.LLM_API_KEY || "",
  // Defaults to gpt-4o-mini if you don't set LLM_MODEL in .env
  llmModel: process.env.LLM_MODEL || "gpt-4o-mini", 
};