import { config } from "./config.js";
import type { ChannelAdapter } from "./channels/types.js";
import { TelegramAdapter } from "./channels/telegram.js";

const channel: ChannelAdapter = new TelegramAdapter(config.telegramToken);

channel.onMessage(async (msg) => {
  await channel.sendText(msg.chatId, "received");
});

console.log("Bot is running via adapter");
channel.start();