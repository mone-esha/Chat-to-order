import type { ExtractedOrder, Product } from "@chat-to-order/shared";
import type { Button } from "./channels/types.js";
import { matchProduct } from "./match.js";

export function buildSummary(
  draft: ExtractedOrder,
  catalog: Product[]
): string {
  const lines: string[] = ["📦 Order summary:\n"];

  for (const item of draft.items) {
    const m = matchProduct(item.rawName, catalog);
    const name = m.product ? m.product.name : item.rawName;
    const size = item.size ? ` (size ${item.size})` : "";
    lines.push(`• ${item.quantity}× ${name}${size}`);
  }

  lines.push(`\n📍 Address: ${draft.address ?? "—"}`);
  lines.push(`💵 Payment: ${draft.paymentMethod ?? "—"}`);
  lines.push(`\nReply ✅ Confirm, ✏️ Edit, or ❌ Cancel.`);

  return lines.join("\n");
}

export const CONFIRM_BUTTONS: Button[] = [
  { id: "confirm:yes", label: "✅ Confirm" },
  { id: "confirm:edit", label: "✏️ Edit" },
  { id: "confirm:no", label: "❌ Cancel" },
];