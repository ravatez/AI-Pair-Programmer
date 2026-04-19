import * as vscode from "vscode";
import { ContextService } from "../services/contextService";
import { OllamaService } from "../services/ollamaService";

export function registerGenerateDocstringCommand(
  context: vscode.ExtensionContext,
  ollamaService: OllamaService,
  contextService: ContextService
): void {
  const disposable = vscode.commands.registerCommand("aiPairProgrammer.generateDocstring", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showWarningMessage("Open a file and select a function or class.");
      return;
    }

    const selectedCode = contextService.getSelectedCode(editor);
    if (!selectedCode) {
      void vscode.window.showWarningMessage("Select the function or class to document.");
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Generating docstring with Ollama..."
      },
      async () => {
        try {
          const docstring = await ollamaService.generate({
            prompt: [
              "Write a concise docstring for the selected code.",
              "Return only the docstring text that should be inserted above the code.",
              `Language: ${contextService.getLanguageId(editor)}`,
              "",
              selectedCode
            ].join("\n")
          });

          const insertion = `${sanitizeCodeBlock(docstring).trim()}\n`;
          await editor.edit((editBuilder) => {
            editBuilder.insert(new vscode.Position(editor.selection.start.line, 0), insertion);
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
  return error instanceof Error ? error.message : "Unable to generate docstring.";
}
