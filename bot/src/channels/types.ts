export interface IncomingMessage {
  chatId: string;
  text: string;
}

export interface Button {
  text: string;
  callbackData: string;
}

export interface ChannelAdapter {
  onMessage(handler: (msg: IncomingMessage) => Promise<void>): void;
  sendText(chatId: string, text: string): Promise<void>;
  sendButtons(chatId: string, text: string, buttons: Button[]): Promise<void>;
}