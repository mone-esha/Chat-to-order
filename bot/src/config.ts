import dotenv from "dotenv";
dotenv.config();

const telegramToken = process.env.TELEGRAM_BOT_TOKEN;

if (!telegramToken) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing from your .env file!");
}

export const config = {
  telegramToken,
};