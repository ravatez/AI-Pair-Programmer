import * as vscode from "vscode";
import { ContextService } from "./contextService";
import { OllamaService } from "./ollamaService";

export class CompletionService {
  public constructor(
    private readonly ollamaService: OllamaService,
    private readonly contextService: ContextService
  ) {}

  public async getInlineCompletion(
    document: vscode.TextDocument,
    position: vscode.Position
  ): Promise<string | undefined> {
    if (!vscode.workspace
      .getConfiguration("aiPairProgrammer")
      .get<boolean>("enableInlineCompletions", true)) {
      return undefined;
    }

    const text = document.getText();
    const offset = document.offsetAt(position);
    const prefix = text.slice(0, offset);
    const suffix = text.slice(offset);
    const linePrefix = document.lineAt(position.line).text.slice(0, position.character);

    if (linePrefix.trim().length < 3) {
      return undefined;
    }

    const maxContext = this.contextService.getMaxContextChars();
    const prompt = [
      "You complete code at the cursor.",
      "Return only the code to insert at the cursor.",
      "Do not explain the answer.",
      `Language: ${document.languageId}`,
      "Prefix:",
      prefix.slice(-Math.floor(maxContext / 2)),
      "Suffix:",
      suffix.slice(0, Math.floor(maxContext / 3))
    ].join("\n");

    const raw = await this.ollamaService.generate({
      model: this.ollamaService.getCompletionModel(),
      prompt,
      temperature: 0.1
    });

    const completion = this.sanitizeCompletion(raw);
    return completion || undefined;
  }

  private sanitizeCompletion(text: string): string {
    return text
      .replace(/^```[\w-]*\s*/u, "")
      .replace(/\s*```$/u, "")
      .replace(/\r/g, "");
  }
}
