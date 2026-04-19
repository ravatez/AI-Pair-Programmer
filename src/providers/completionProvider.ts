import * as vscode from "vscode";
import { CompletionService } from "../services/completionService";

export function registerInlineCompletionProvider(
  context: vscode.ExtensionContext,
  completionService: CompletionService
): void {
  const provider: vscode.InlineCompletionItemProvider = {
    provideInlineCompletionItems: async (document, position, _, token) => {
      try {
        const suggestion = await completionService.getInlineCompletion(document, position);
        if (token.isCancellationRequested || !suggestion) {
          return [];
        }

        return [
          new vscode.InlineCompletionItem(
            suggestion,
            new vscode.Range(position, position)
          )
        ];
      } catch {
        return [];
      }
    }
  };

  context.subscriptions.push(
    vscode.languages.registerInlineCompletionItemProvider({ pattern: "**" }, provider)
  );
}
