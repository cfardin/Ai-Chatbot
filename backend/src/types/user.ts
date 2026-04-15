export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  chats: ChatMessage[];
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
}
