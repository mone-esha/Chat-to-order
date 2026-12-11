import { config } from "./config.js";
import type { ChannelAdapter } from "./channels/types.js";
import { TelegramAdapter } from "./channels/telegram.js";
import { extractOrder } from "./extract.js";
import { MockCatalogClient } from "./catalog/mock.js";
import type { CatalogClient } from "./catalog/types.js";
import { nextQuestion, applyAnswer } from "./clarify.js";
import { buildSummary, CONFIRM_BUTTONS } from "./confirm.js";
import { getState, setState, clearState, isExpired } from "./state.js";
import type { ChatState } from "./state.js";
import type { Product } from "@chat-to-order/shared";

const channel: ChannelAdapter = new TelegramAdapter(config.telegramToken);

// Load catalog once on startup (A5)
const catalogClient: CatalogClient = new MockCatalogClient();
let cachedCatalog: Product[] = [];
catalogClient
  .getProducts()
  .then((p) => {
    cachedCatalog = p;
    console.log(`Catalog loaded: ${p.length} products`);
  })
  .catch((err) => console.error("Catalog load failed:", err));

// ─────────────────────────────────────────────
// Shared flow: extract → clarify → confirm
// ─────────────────────────────────────────────
async function continueFlow(state: ChatState): Promise<void> {
  const q = nextQuestion(state.draft, cachedCatalog);

  if (q) {
    state.stage = "clarifying";
    setState(state);
    if (q.buttons && q.buttons.length > 0) {
      await channel.sendButtons(state.chatId, q.question, q.buttons);
    } else {
      await channel.sendText(state.chatId, q.question);
    }
    return;
  }

  // Nothing missing → confirm
  state.stage = "confirming";
  setState(state);
  await channel.sendButtons(
    state.chatId,
    buildSummary(state.draft, cachedCatalog),
    CONFIRM_BUTTONS
  );
}

// ─────────────────────────────────────────────
// Plain text handler
// ─────────────────────────────────────────────
channel.onMessage(async (msg) => {
  try {
    // Expiry fall-through (doc review #2)
    if (isExpired(msg.chatId)) {
      clearState(msg.chatId);
      await channel.sendText(
        msg.chatId,
        "Your previous order expired. Let's start fresh!"
      );
    }

    const existing = getState(msg.chatId);

    // No active state → extract fresh
    if (!existing) {
      await channel.sendText(msg.chatId, "Reading your order…");
      const extracted = await extractOrder(msg.text);

      if (!extracted) {
        await channel.sendText(
          msg.chatId,
          "Sorry, I couldn't parse that. Try again?"
        );
        return;
      }

      const state: ChatState = {
        chatId: msg.chatId,
        draft: extracted,
        stage: "clarifying",
        pendingField: null,
        lastActivity: Date.now(),
      };
      setState(state);
      await continueFlow(state);
      return;
    }

    // Active state → treat message as an answer
    existing.draft = applyAnswer(existing.draft, msg.text, cachedCatalog);
    setState(existing);
    await continueFlow(existing);
  } catch (err) {
    console.error("Message handler error:", err);
    await channel.sendText(
      msg.chatId,
      "Something went wrong, please try again."
    );
  }
});

// ─────────────────────────────────────────────
// Button press handler (confirm/edit/cancel, pick/size/pay)
// ─────────────────────────────────────────────
channel.onButton(async (press) => {
  try {
    const existing = getState(press.chatId);
    if (!existing) {
      await channel.sendText(
        press.chatId,
        "That button is stale — please send your order again."
      );
      return;
    }

    // Confirm stage buttons
    if (existing.stage === "confirming") {
      if (press.data === "confirm:yes") {
        console.log("CONFIRMED:", JSON.stringify(existing.draft, null, 2));
        await channel.sendText(
          press.chatId,
          "✅ Order placed! (API call wired on Day 3)"
        );
        clearState(press.chatId);
        return;
      }
      if (press.data === "confirm:no") {
        clearState(press.chatId);
        await channel.sendText(press.chatId, "❌ Order cancelled.");
        return;
      }
      if (press.data === "confirm:edit") {
        await channel.sendText(
          press.chatId,
          "What would you like to change? Send the corrected detail."
        );
        return;
      }
    }

    // Clarifying stage buttons (pick/size/pay)
    existing.draft = applyAnswer(existing.draft, press.data, cachedCatalog);
    setState(existing);
    await continueFlow(existing);
  } catch (err) {
    console.error("Button handler error:", err);
    await channel.sendText(
      press.chatId,
      "Something went wrong, please try again."
    );
  }
});

console.log("Bot is running via adapter — Day 2 flow active");
channel.start();