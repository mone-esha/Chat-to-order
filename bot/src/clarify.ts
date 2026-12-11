import type { ExtractedOrder, Product } from "@chat-to-order/shared";
import type { Button } from "./channels/types.js";
import { matchProduct } from "./match.js";

export interface Question {
  question: string;
  buttons?: Button[];
}

// What to ask next. Returns null if nothing is missing.
export function nextQuestion(
  draft: ExtractedOrder,
  catalog: Product[]
): Question | null {
  // 1. Match any raw items first
  const unresolved = draft.items.filter((i) => {
    const m = matchProduct(i.rawName, catalog);
    return m.product === null && m.confidence < 0.85;
  });

  if (unresolved.length > 0) {
    const item = unresolved[0]!;
    const m = matchProduct(item.rawName, catalog);

    // If we have fuzzy candidates → "did you mean?"
    if (m.alternatives.length > 0 && m.confidence >= 0.5) {
      return {
        question: `Did you mean "${item.rawName}"?`,
        buttons: m.alternatives.slice(0, 3).map((p) => ({
          id: `pick:${p.id}`,
          label: p.name,
        })),
      };
    }

    // No match → "which product?"
    return {
      question: `I couldn't find "${item.rawName}". Which product?`,
      buttons: catalog.slice(0, 6).map((p) => ({
        id: `pick:${p.id}`,
        label: p.name,
      })),
    };
  }

  // 2. Missing size on a sized product
  for (const item of draft.items) {
    const m = matchProduct(item.rawName, catalog);
    if (m.product && m.product.variants.some((v) => v.size) && !item.size) {
      return {
        question: `${m.product.name} — what size?`,
        buttons: m.product.variants
          .filter((v) => v.size)
          .map((v) => ({
            id: `size:${item.rawName}:${v.size}`,
            label: v.size!,
          })),
      };
    }
  }

  // 3. Missing address
  if (!draft.address) {
    return { question: "What's the delivery address?" };
  }

  // 4. Missing payment
  if (!draft.paymentMethod) {
    return {
      question: "Payment method?",
      buttons: [
        { id: "pay:cod", label: "Cash on Delivery" },
        { id: "pay:bkash", label: "bKash" },
        { id: "pay:nagad", label: "Nagad" },
      ],
    };
  }

  return null; // nothing missing → ready to confirm
}

// Apply the user's answer to the draft and return the updated draft.
export function applyAnswer(
  draft: ExtractedOrder,
  answer: string,
  catalog: Product[]
): ExtractedOrder {
  const updated = structuredClone(draft);

  // "pick:<productId>" button
  if (answer.startsWith("pick:")) {
    const id = answer.slice(5);
    const product = catalog.find((p) => p.id === id);
    if (product) {
      const target = updated.items.find(
        (i) => matchProduct(i.rawName, catalog).product === null
      );
      if (target) target.rawName = product.name;
    }
    return updated;
  }

  // "size:<rawName>:<size>"
  if (answer.startsWith("size:")) {
    const parts = answer.split(":");
    const rawName = parts[1];
    const size = parts[2];
    if (rawName && size) {
      const item = updated.items.find((i) => i.rawName === rawName);
      if (item) item.size = size;
    }
    return updated;
  }

  // "pay:<method>"
  if (answer.startsWith("pay:")) {
    const method = answer.slice(4);
    if (method === "cod" || method === "bkash" || method === "nagad") {
      updated.paymentMethod = method;
    }
    return updated;
  }

  // Free-text answer → treat as address (simplest heuristic for now)
  if (!updated.address && answer.length > 3) {
    updated.address = answer;
  }

  return updated;
}