import { config } from "./config.js";
import type { ChannelAdapter } from "./channels/types.js";
import { TelegramAdapter } from "./channels/telegram.js";
import { extractOrder } from "./extract.js";
import { MockCatalogClient } from "./catalog/mock.js";
import type { CatalogClient } from "./catalog/types.js";

const channel: ChannelAdapter = new TelegramAdapter(config.telegramToken);

// Load the mock catalog on startup (from A5)
const catalog: CatalogClient = new MockCatalogClient();
catalog.getProducts().then((p) => console.log(`Catalog loaded: ${p.length} products`));

// Message handler (from A3)
channel.onMessage(async (msg) => {
  try {
    const extracted = await extractOrder(msg.text);
    console.log(`\n[${msg.chatId}] ${msg.text}`);
    console.log(JSON.stringify(extracted, null, 2));
    
    await channel.sendText(
      msg.chatId,
      extracted ? "received" : "Sorry, I could not read that. Could you rephrase?"
    );
  } catch (err) {
    console.error("Handler error:", err);
    await channel.sendText(msg.chatId, "Something went wrong, please try again.");
  }
});

console.log("Bot is running via adapter");
channel.start();