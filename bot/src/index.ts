import { Bot } from "grammy";
import dotenv from "dotenv";

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing from your .env file!");
}

const bot = new Bot(token);

bot.on("message:text", (ctx) => ctx.reply("received"));

bot.start();
console.log("Bot is running...");