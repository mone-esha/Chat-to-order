import { Bot, InlineKeyboard } from "grammy";
import type {
  ChannelAdapter, IncomingMessage, ButtonPress, Button,
} from "./types.js";

export class TelegramAdapter implements ChannelAdapter {
  private bot: Bot;

  constructor(token: string) {
    this.bot = new Bot(token);
    this.bot.catch((err) => console.error("Telegram error:", err.error));
  }

  onMessage(handler: (msg: IncomingMessage) => Promise<void>) {
    this.bot.on("message:text", async (ctx) => {
      await handler({
        channel: "telegram",
        chatId: String(ctx.chat.id),
        userId: String(ctx.from.id),
        text: ctx.message.text,
      });
    });
  }

  onButton(handler: (press: ButtonPress) => Promise<void>) {
    this.bot.on("callback_query:data", async (ctx) => {
      await ctx.answerCallbackQuery(); // stops the loading spinner
      const chatId = ctx.callbackQuery.message?.chat.id ?? ctx.from.id;
      await handler({
        channel: "telegram",
        chatId: String(chatId),
        userId: String(ctx.from.id),
        data: ctx.callbackQuery.data,
      });
    });
  }

  async sendText(chatId: string, text: string) {
    await this.bot.api.sendMessage(chatId, text);
  }

  async sendButtons(chatId: string, text: string, buttons: Button[]) {
    const kb = new InlineKeyboard();
    buttons.forEach((b) => kb.text(b.label, b.id));
    await this.bot.api.sendMessage(chatId, text, { reply_markup: kb });
  }

  async start() {
    await this.bot.start();
  }
}