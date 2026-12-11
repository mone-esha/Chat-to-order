import type { ExtractedOrder } from "@chat-to-order/shared";

export type Stage = "extracting" | "clarifying" | "confirming";

export interface ChatState {
  chatId: string;
  draft: ExtractedOrder;
  stage: Stage;
  pendingField: string | null;
  lastActivity: number;
}

const STORE = new Map<string, ChatState>();
const TTL_MS = 30 * 60 * 1000; // 30 minutes

export function getState(chatId: string): ChatState | null {
  const s = STORE.get(chatId);
  if (!s) return null;
  if (Date.now() - s.lastActivity > TTL_MS) {
    STORE.delete(chatId);
    return null;
  }
  return s;
}

export function setState(state: ChatState): void {
  state.lastActivity = Date.now();
  STORE.set(state.chatId, state);
}

export function clearState(chatId: string): void {
  STORE.delete(chatId);
}

// Checks if a stored state exists but is past its TTL (so caller can notify user)
export function isExpired(chatId: string): boolean {
  const s = STORE.get(chatId);
  if (!s) return false;
  return Date.now() - s.lastActivity > TTL_MS;
}