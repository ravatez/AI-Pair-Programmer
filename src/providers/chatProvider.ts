import * as vscode from "vscode";
import { ChatMessage } from "../types/ollama";
import { ContextService } from "../services/contextService";
import { OllamaService } from "../services/ollamaService";

export class ChatViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "aiPairProgrammer.chatView";

  private view?: vscode.WebviewView;
  private readonly conversation: ChatMessage[] = [];

  public constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly ollamaService: OllamaService,
    private readonly contextService: ContextService
  ) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView
  ): void | Thenable<void> {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.extensionUri]
    };
    webviewView.webview.html = this.getHtml(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (message) => {
      if (message.type === "chat") {
        await this.handleChatMessage(String(message.prompt || ""));
      }
    });
  }

  private async handleChatMessage(prompt: string): Promise<void> {
    if (!prompt.trim()) {
      return;
    }

    const userMessage: ChatMessage = {
      role: "user",
      content: [
        prompt,
        "",
        "Active File Context:",
        this.contextService.getFocusedContext()
      ].join("\n")
    };

    this.conversation.push(userMessage);
    this.postMessage({
      type: "userMessage",
      value: prompt
    });
    this.postMessage({
      type: "assistantStart"
    });

    let responseText = "";

    try {
      const messages: ChatMessage[] = [
        {
          role: "system",
          content: "You are a local AI pair programmer inside VS Code. Give practical coding help with concise, actionable answers."
        },
        ...this.conversation
      ];

      await this.ollamaService.streamChat(
        messages,
        {
          onToken: (token) => {
            responseText += token;
            this.postMessage({
              type: "assistantChunk",
              value: token
            });
          },
          onDone: () => {
            this.postMessage({
              type: "assistantDone"
            });
          }
        }
      );

      this.conversation.push({
        role: "assistant",
        content: responseText
      });
    } catch (error) {
      this.postMessage({
        type: "assistantError",
        value: error instanceof Error ? error.message : "Chat request failed."
      });
    }
  }

  private postMessage(message: unknown): void {
    void this.view?.webview.postMessage(message);
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Pair Programmer</title>
  <style>
    :root {
      color-scheme: light dark;
    }
    body {
      margin: 0;
      font-family: var(--vscode-font-family);
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
    }
    .app {
      display: flex;
      flex-direction: column;
      height: 100vh;
    }
    .messages {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .message {
      padding: 10px 12px;
      border-radius: 10px;
      white-space: pre-wrap;
      line-height: 1.4;
    }
    .user {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    .assistant {
      background: var(--vscode-editor-inactiveSelectionBackground);
    }
    .composer {
      padding: 12px;
      border-top: 1px solid var(--vscode-panel-border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    textarea {
      width: 100%;
      min-height: 90px;
      resize: vertical;
      box-sizing: border-box;
      padding: 10px;
      font: inherit;
      color: inherit;
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border);
    }
    button {
      border: none;
      padding: 8px 12px;
      cursor: pointer;
      font: inherit;
      color: var(--vscode-button-foreground);
      background: var(--vscode-button-background);
    }
    button:hover {
      background: var(--vscode-button-hoverBackground);
    }
    .status {
      min-height: 18px;
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }
  </style>
</head>
<body>
  <div class="app">
    <div class="messages" id="messages"></div>
    <div class="composer">
      <textarea id="prompt" placeholder="Ask about the current file, selection, bug, or refactor..."></textarea>
      <button id="send">Send</button>
      <div class="status" id="status"></div>
    </div>
  </div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const messagesEl = document.getElementById("messages");
    const promptEl = document.getElementById("prompt");
    const sendEl = document.getElementById("send");
    const statusEl = document.getElementById("status");
    let assistantEl = null;

    function appendMessage(role, value) {
      const el = document.createElement("div");
      el.className = "message " + role;
      el.textContent = value;
      messagesEl.appendChild(el);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return el;
    }

    function sendPrompt() {
      const prompt = promptEl.value.trim();
      if (!prompt) {
        return;
      }
      vscode.postMessage({ type: "chat", prompt });
      promptEl.value = "";
      statusEl.textContent = "Waiting for Ollama...";
    }

    sendEl.addEventListener("click", sendPrompt);
    promptEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        sendPrompt();
      }
    });

    window.addEventListener("message", (event) => {
      const message = event.data;
      if (message.type === "userMessage") {
        appendMessage("user", message.value);
      }
      if (message.type === "assistantStart") {
        assistantEl = appendMessage("assistant", "");
        statusEl.textContent = "Streaming response...";
      }
      if (message.type === "assistantChunk" && assistantEl) {
        assistantEl.textContent += message.value;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
      if (message.type === "assistantDone") {
        statusEl.textContent = "";
      }
      if (message.type === "assistantError") {
        statusEl.textContent = message.value;
      }
    });
  </script>
</body>
</html>`;
  }
}

function getNonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let index = 0; index < 32; index += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
