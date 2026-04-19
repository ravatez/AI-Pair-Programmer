import * as vscode from "vscode";
import { ContextService } from "../services/contextService";
import { OllamaService } from "../services/ollamaService";

export function registerRefactorCommand(
  context: vscode.ExtensionContext,
  ollamaService: OllamaService,
  contextService: ContextService
): void {
  const disposable = vscode.commands.registerCommand("aiPairProgrammer.refactorCode", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showWarningMessage("Open a file and select code to refactor.");
      return;
    }

    const selectedCode = contextService.getSelectedCode(editor);
    if (!selectedCode) {
      void vscode.window.showWarningMessage("Select the code you want to refactor.");
      return;
    }

    const instruction = await vscode.window.showInputBox({
      title: "Refactor Code",
      prompt: "Describe how you want the selected code refactored.",
      placeHolder: "Example: improve readability and extract repeated logic",
      ignoreFocusOut: true
    });

    if (!instruction) {
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Refactoring code with Ollama..."
      },
      async () => {
        try {
          const refactored = await ollamaService.generate({
            prompt: [
              "Refactor the selected code.",
              "Return only the final code with no markdown fences.",
              `Instruction: ${instruction}`,
              contextService.getDocumentHeader(editor),
              "",
              selectedCode
            ].join("\n")
          });

          await editor.edit((editBuilder) => {
            editBuilder.replace(editor.selection, sanitizeCodeBlock(refactored));
          });
        } catch (error) {
          void vscode.window.showErrorMessage(getErrorMessage(error));
        }
      }
    );
  });

  context.subscriptions.push(disposable);
}

function sanitizeCodeBlock(text: string): string {
  return text
    .replace(/^```[\w-]*\s*/u, "")
    .replace(/\s*```$/u, "");
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unable to refactor code.";
}
