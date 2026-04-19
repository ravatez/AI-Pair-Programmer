import * as vscode from "vscode";
import { ContextService } from "./contextService";
import { OllamaService } from "./ollamaService";

export class DebugService {
  public constructor(
    private readonly ollamaService: OllamaService,
    private readonly contextService: ContextService
  ) {}

  public async analyze(errorMessage: string): Promise<string> {
    const prompt = [
      "You are a debugging assistant.",
      "Explain the likely root cause, identify the relevant code area, and suggest a concrete fix.",
      "Keep the answer concise but actionable.",
      "",
      "Active Context:",
      this.contextService.getFocusedContext(),
      "",
      "Error:",
      errorMessage
    ].join("\n");

    return this.ollamaService.generate({
      prompt,
      temperature: 0.2
    });
  }

  public async promptForError(): Promise<string | undefined> {
    const selectedText = vscode.window.activeTextEditor
      ? this.contextService.getSelectedCode(vscode.window.activeTextEditor)
      : "";

    return vscode.window.showInputBox({
      title: "Debug Error",
      prompt: "Paste the error message or stack trace to analyze.",
      value: selectedText,
      ignoreFocusOut: true
    });
  }
}
