import * as path from "path";
import * as vscode from "vscode";

export class ContextService {
  public getSelectedCode(editor: vscode.TextEditor): string {
    const selection = editor.selection;
    return selection.isEmpty ? "" : editor.document.getText(selection);
  }

  public getSelectionOrDocument(editor: vscode.TextEditor): string {
    return this.getSelectedCode(editor) || editor.document.getText();
  }

  public getLanguageId(editor: vscode.TextEditor): string {
    return editor.document.languageId || "plaintext";
  }

  public getActiveFileContext(maxChars = this.getMaxContextChars()): string {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return "No active editor.";
    }

    const fullText = editor.document.getText();
    const trimmedText = fullText.length > maxChars ? fullText.slice(0, maxChars) : fullText;

    return [
      `File: ${path.basename(editor.document.uri.fsPath)}`,
      `Language: ${editor.document.languageId}`,
      "Content:",
      trimmedText
    ].join("\n");
  }

  public getFocusedContext(maxChars = this.getMaxContextChars()): string {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return "No active editor.";
    }

    const selection = this.getSelectedCode(editor);
    if (selection) {
      return [
        this.getDocumentHeader(editor),
        "Selected Code:",
        selection
      ].join("\n");
    }

    const documentText = editor.document.getText();
    const cursorOffset = editor.document.offsetAt(editor.selection.active);
    const windowSize = Math.floor(maxChars / 2);
    const start = Math.max(0, cursorOffset - windowSize);
    const end = Math.min(documentText.length, cursorOffset + windowSize);

    return [
      this.getDocumentHeader(editor),
      "Focused Context:",
      documentText.slice(start, end)
    ].join("\n");
  }

  public getDocumentHeader(editor: vscode.TextEditor): string {
    return `File: ${editor.document.fileName}\nLanguage: ${editor.document.languageId}`;
  }

  public getMaxContextChars(): number {
    return vscode.workspace
      .getConfiguration("aiPairProgrammer")
      .get<number>("maxContextChars", 12000);
  }
}
