import * as vscode from "vscode";
import { DebugService } from "../services/debugService";

export function registerDebugCommand(
  context: vscode.ExtensionContext,
  debugService: DebugService
): void {
  const disposable = vscode.commands.registerCommand("aiPairProgrammer.debugError", async () => {
    const errorMessage = await debugService.promptForError();
    if (!errorMessage) {
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Analyzing error with Ollama..."
      },
      async () => {
        try {
          const analysis = await debugService.analyze(errorMessage);
          const document = await vscode.workspace.openTextDocument({
            language: "markdown",
            content: `# Debug Analysis\n\n${analysis}\n`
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
  return error instanceof Error ? error.message : "Unable to analyze error.";
}
