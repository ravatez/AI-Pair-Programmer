# AI Pair Programmer

AI Pair Programmer is a production-oriented VS Code extension that runs all coding assistance locally through [Ollama](https://ollama.com/). It provides inline completions, sidebar chat with active-file context, code explanation, refactoring, docstring generation, and debugging help without calling cloud APIs.

## Features

- Inline code completions powered by a local Ollama model
- Sidebar chat with active file context and streaming responses
- Explain selected code
- Refactor selected code with a custom instruction
- Generate docstrings for selected code
- Debug assistant for stack traces and error messages
- Configurable Ollama base URL and model switching from VS Code settings

## Requirements

- VS Code `1.89.0` or newer
- [Ollama](https://ollama.com/) running locally on `http://localhost:11434`
- A code-capable model pulled locally, for example:

```bash
ollama pull deepseek-coder:latest
```

## Setup

```bash
npm install
npm run build
```

Press `F5` in VS Code to launch the extension development host.

## Configuration

Open VS Code settings and configure:

- `aiPairProgrammer.ollamaBaseUrl`
- `aiPairProgrammer.model`
- `aiPairProgrammer.completionModel`
- `aiPairProgrammer.temperature`
- `aiPairProgrammer.maxContextChars`
- `aiPairProgrammer.enableInlineCompletions`

## Commands

- `AI Pair Programmer: Explain Code`
- `AI Pair Programmer: Refactor Code`
- `AI Pair Programmer: Generate Docstring`
- `AI Pair Programmer: Debug Error`
- `AI Pair Programmer: Open Chat`

## Project Structure

```text
src/
  commands/
  providers/
  services/
  types/
  utils/
  extension.ts
```

## Notes

- The extension uses the Ollama `/api/generate` endpoint for completions and command workflows.
- Sidebar chat uses Ollama `/api/chat` with streaming enabled.
- File context is trimmed automatically to keep requests responsive.
