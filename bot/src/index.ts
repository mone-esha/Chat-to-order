import { config } from "./config.js";
import type { ChannelAdapter } from "./channels/types.js";
import { TelegramAdapter } from "./channels/telegram.js";
import { extractOrder } from "./extract.js";
import { MockCatalogClient } from "./catalog/mock.js";
import { HttpOrderApiClient } from "./api.js";
import { nextQuestion, applyAnswer } from "./clarify.js";
import { buildSummary, CONFIRM_BUTTONS } from "./confirm.js";
import { getState, setState, clearState, isExpired } from "./state.js";
import type { ChatState } from "./state.js";
import type { Product, CreateOrder, ExtractedOrder } from "@chat-to-order/shared";
import { matchProduct, matchVariant } from "./match.js";

const channel: ChannelAdapter = new TelegramAdapter(config.telegramToken);

// --- 1. API TOGGLE ---
const useMock = process.env.USE_MOCK_API === "true";
const apiClient = useMock
  ? new MockCatalogClient()
  : new HttpOrderApiClient(
      process.env.API_BASE_URL || "http://localhost:3001",
      process.env.API_KEY
    );

let cachedCatalog: Product[] = [];

apiClient
  .getProducts()
  .then((p) => {
    cachedCatalog = p;
    console.log(`Catalog loaded: ${p.length} products (Mock: ${useMock})`);
  })
  .catch((err) => console.error("Catalog load failed:", err));

// --- 2. HELPER: Convert ExtractedOrder to API Payload ---
function buildOrderPayload(
  draft: ExtractedOrder,
  catalog: Product[],
  customerId: string
): CreateOrder | null {
  if (!draft.address || !draft.paymentMethod || draft.items.length === 0) return null;

  const items: CreateOrder["items"] = [];
  for (const item of draft.items) {
    const m = matchProduct(item.rawName, catalog);
    if (!m.product) return null;

    const variantId = matchVariant(m.product, item.size, item.color);
    const isSized = m.product.variants.some((v) => v.size);
    if (isSized && !variantId) return null;

    items.push({
      productId: m.product.id,
      variantId: variantId ?? null,
      quantity: item.quantity,
    });
  }

  return {
    customerId,
    items,
    address: draft.address,
    paymentMethod: draft.paymentMethod,
  };
}

// --- 3. THE FLOW LOOP ---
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

  state.stage = "confirming";
  setState(state);
  await channel.sendButtons(
    state.chatId,
    buildSummary(state.draft, cachedCatalog),
    CONFIRM_BUTTONS
  );
}

// --- 4. MESSAGE HANDLER ---
channel.onMessage(async (msg) => {
  try {
    if (isExpired(msg.chatId)) clearState(msg.chatId);
    const existing = getState(msg.chatId);

    // Edit mode: the next message replaces the draft entirely.
    if (existing && existing.stage === "editing") {
      await channel.sendText(msg.chatId, "Reading your updated order…");
      const extracted = await extractOrder(msg.text);
      if (!extracted) {
        return channel.sendText(
          msg.chatId,
          "Sorry, I couldn't parse that. Please send the order again."
        );
      }
      existing.draft = extracted;
      existing.stage = "clarifying";
      setState(existing);
      return continueFlow(existing);
    }

    if (!existing) {
      await channel.sendText(msg.chatId, "Reading your order…");
      const extracted = await extractOrder(msg.text);
      if (!extracted) return channel.sendText(msg.chatId, "Sorry, I couldn't parse that.");

      const state: ChatState = {
        chatId: msg.chatId,
        draft: extracted,
        stage: "clarifying",
        pendingField: null,
        lastActivity: Date.now(),
      };
      setState(state);
      return continueFlow(state);
    }

    existing.draft = applyAnswer(existing.draft, msg.text, cachedCatalog);
    setState(existing);
    await continueFlow(existing);
  } catch (err) {
    console.error("Message handler error:", err);
    await channel.sendText(msg.chatId, "Something went wrong.");
  }
});

// --- 5. BUTTON HANDLER ---
channel.onButton(async (press) => {
  try {
    const existing = getState(press.chatId);
    if (!existing) return channel.sendText(press.chatId, "Button is stale — send order again.");

    if (existing.stage === "confirming") {
      if (press.data === "confirm:yes") {
        await channel.sendText(press.chatId, "Placing order...");

        const customer = await apiClient.createCustomer({
          phone: press.chatId,
        });

        const payload = buildOrderPayload(existing.draft, cachedCatalog, customer.id);
        if (!payload) {
          return channel.sendText(press.chatId, "Order incomplete. Please re-send.");
        }

        const order = await apiClient.createOrder(payload);
        const isDuplicate = (order as any).duplicate === true;

        console.log("✅ Order placed:", order.id, isDuplicate ? "(duplicate)" : "");
        await channel.sendText(
          press.chatId,
          isDuplicate
            ? `You already placed this order a moment ago: ${order.id}\nTotal: ৳${order.total}`
            : `✅ Order placed! ID: ${order.id}\nTotal: ৳${order.total}`
        );
        clearState(press.chatId);
        return;
      }

      if (press.data === "confirm:no") {
        clearState(press.chatId);
        return channel.sendText(press.chatId, "❌ Order cancelled.");
      }

      if (press.data === "confirm:edit") {
        existing.stage = "editing";
        setState(existing);
        return channel.sendText(
          press.chatId,
          "Send the corrected order (items, size, address, payment)."
        );
      }
    }

    // Handle Pick / Size / Pay buttons
    existing.draft = applyAnswer(existing.draft, press.data, cachedCatalog);
    setState(existing);
    await continueFlow(existing);
  } catch (err) {
    console.error("Button error:", err);
    await channel.sendText(press.chatId, "❌ Error placing order. Please try again.");
  }
});

console.log("Bot is running — Day 3 API connected");
channel.start();