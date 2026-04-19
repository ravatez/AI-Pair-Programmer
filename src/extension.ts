import * as vscode from "vscode";
import { registerDebugCommand } from "./commands/debugCommand";
import { registerExplainCommand } from "./commands/explainCommand";
import { registerGenerateDocstringCommand } from "./commands/generateDocstringCommand";
import { registerRefactorCommand } from "./commands/refactorCommand";
import { ChatViewProvider } from "./providers/chatProvider";
import { registerInlineCompletionProvider } from "./providers/completionProvider";
import { CompletionService } from "./services/completionService";
import { ContextService } from "./services/contextService";
import { DebugService } from "./services/debugService";
import { OllamaService } from "./services/ollamaService";

export function activate(context: vscode.ExtensionContext): void {
  const ollamaService = new OllamaService();
  const contextService = new ContextService();
  const completionService = new CompletionService(ollamaService, contextService);
  const debugService = new DebugService(ollamaService, contextService);
  const chatProvider = new ChatViewProvider(context.extensionUri, ollamaService, contextService);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(ChatViewProvider.viewType, chatProvider, {
      webviewOptions: {
        retainContextWhenHidden: true
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("aiPairProgrammer.openChat", async () => {
      await vscode.commands.executeCommand("aiPairProgrammer.chatView.focus");
    })
  );

  registerExplainCommand(context, ollamaService, contextService);
  registerRefactorCommand(context, ollamaService, contextService);
  registerGenerateDocstringCommand(context, ollamaService, contextService);
  registerDebugCommand(context, debugService);
  registerInlineCompletionProvider(context, completionService);
}

export function deactivate(): void {
  return;
}
