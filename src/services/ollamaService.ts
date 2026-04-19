import * as vscode from "vscode";
import { ChatMessage, OllamaGenerateOptions, StreamCallbacks } from "../types/ollama";

interface GenerateResponse {
  response?: string;
  error?: string;
}

interface ChatStreamMessage {
  message?: {
    content?: string;
  };
  done?: boolean;
  error?: string;
}

export class OllamaService {
  public async generate(options: OllamaGenerateOptions): Promise<string> {
    const response = await fetch(this.buildUrl("/api/generate"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: options.model || this.getDefaultModel(),
        prompt: options.prompt,
        system: options.system,
        stream: false,
        options: {
          temperature: options.temperature ?? this.getTemperature()
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama generate failed with ${response.status} ${response.statusText}.`);
    }

    const data = (await response.json()) as GenerateResponse;
    if (data.error) {
      throw new Error(data.error);
    }

    return (data.response || "").trim();
  }

  public async streamChat(
    messages: ChatMessage[],
    callbacks: StreamCallbacks,
    model?: string
  ): Promise<void> {
    const response = await fetch(this.buildUrl("/api/chat"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model || this.getDefaultModel(),
        stream: true,
        messages,
        options: {
          temperature: this.getTemperature()
        }
      })
    });

    if (!response.ok || !response.body) {
      throw new Error(`Ollama chat failed with ${response.status} ${response.statusText}.`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
          continue;
        }

        const payload = JSON.parse(trimmed) as ChatStreamMessage;
        if (payload.error) {
          throw new Error(payload.error);
        }

        const token = payload.message?.content;
        if (token) {
          callbacks.onToken(token);
        }

        if (payload.done) {
          callbacks.onDone?.();
        }
      }
    }

    if (buffer.trim()) {
      const payload = JSON.parse(buffer.trim()) as ChatStreamMessage;
      const token = payload.message?.content;
      if (token) {
        callbacks.onToken(token);
      }
      if (payload.done) {
        callbacks.onDone?.();
      }
    }
  }

  public getDefaultModel(): string {
    return vscode.workspace
      .getConfiguration("aiPairProgrammer")
      .get<string>("model", "deepseek-coder:latest");
  }

  public getCompletionModel(): string {
    const config = vscode.workspace.getConfiguration("aiPairProgrammer");
    return config.get<string>("completionModel", "") || this.getDefaultModel();
  }

  public getTemperature(): number {
    return vscode.workspace
      .getConfiguration("aiPairProgrammer")
      .get<number>("temperature", 0.2);
  }

  private buildUrl(pathname: string): string {
    const baseUrl = vscode.workspace
      .getConfiguration("aiPairProgrammer")
      .get<string>("ollamaBaseUrl", "http://localhost:11434")
      .replace(/\/+$/, "");

    return `${baseUrl}${pathname}`;
  }
}
