export interface OllamaGenerateOptions {
  model?: string;
  system?: string;
  prompt: string;
  temperature?: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone?: () => void;
}
