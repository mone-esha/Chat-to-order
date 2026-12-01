export interface IncomingMessage {
  channel: "telegram";
  chatId: string;
  userId: string;
  text: string;
}

export interface ButtonPress {
  channel: "telegram";
  chatId: string;
  userId: string;
  data: string; // e.g. "confirm", "edit", "cancel"
}

export interface Button {
  id: string;    // sent back as ButtonPress.data
  label: string; // shown to the customer
}

export interface ChannelAdapter {
  onMessage(handler: (msg: IncomingMessage) => Promise<void>): void;
  onButton(handler: (press: ButtonPress) => Promise<void>): void;
  sendText(chatId: string, text: string): Promise<void>;
  sendButtons(chatId: string, text: string, buttons: Button[]): Promise<void>;
  start(): Promise<void>;
}