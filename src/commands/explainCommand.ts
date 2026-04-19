import * as vscode from "vscode";
import { ContextService } from "../services/contextService";
import { OllamaService } from "../services/ollamaService";

export function registerExplainCommand(
  context: vscode.ExtensionContext,
  ollamaService: OllamaService,
  contextService: ContextService
): void {
  const disposable = vscode.commands.registerCommand("aiPairProgrammer.explainCode", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showWarningMessage("Open a file and select code to explain.");
      return;
    }

    const code = contextService.getSelectionOrDocument(editor);
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Explaining code with Ollama..."
      },
      async () => {
        try {
          const explanation = await ollamaService.generate({
            prompt: [
              "Explain the following code clearly for a developer.",
              "Focus on what it does, key logic, and any important side effects.",
              contextService.getDocumentHeader(editor),
              "",
              code
            ].join("\n")
          });

          const document = await vscode.workspace.openTextDocument({
            language: "markdown",
            content: `# Code Explanation\n\n${explanation}\n`
          });
          await vscode.window.showTextDocument(document, vscode.ViewColumn.Beside);
        } catch (error) {
          void vscode.window.showErrorMessage(getErrorMessage(error));
        }
      }
    );
  });

  context.subscriptions.push(disposable);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to explain code.";
}
