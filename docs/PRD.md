# OpenCode Ask Agent - Product Requirements Document

## Executive Summary

Build an OpenCode plugin that provides a read-only "Ask" agent with integrated MCP servers (Context7, Grep.app, Exa WebSearch) for codebase analysis, brainstorming, and web research. Users install via `npx opencode-ask-agent` or by adding to their plugin array.

---

## Part 1: What We're Building

### 1.1 Core Features

| Feature             | Description                                                                      |
| ------------------- | -------------------------------------------------------------------------------- |
| Ask Agent           | Primary agent focused on read-only operations: code analysis, Q&A, brainstorming |
| Context7 MCP        | Official documentation lookup                                                    |
| Grep.app MCP        | GitHub code search for real-world examples                                       |
| WebSearch (Exa) MCP | Real-time web search (requires optional API key)                                 |
| CLI Installer       | Interactive setup via `npx opencode-ask-agent`                                   |

### 1.2 Agent Capabilities

- **Mode**: `primary`
- **Temperature**: `0.6` (allows creativity for brainstorming)
- **Allowed Tools**: `read`, `glob`, `grep`, `webfetch`
- **Denied Tools**: `write`, `edit`, `bash`, `task`
- **Permissions**: `write=deny`, `edit=deny`, `bash=deny`

**Use Cases:**

- Codebase exploration and code analysis
- Documentation lookup via MCPs
- Brainstorming and ideation sessions
- Research queries with web search

---

## Part 2: Repository Structure

```
opencode-ask-agent/
├── package.json              # npm package configuration
├── tsconfig.json             # TypeScript configuration
├── README.md                 # Documentation and usage
├── LICENSE                   # MIT License
│
├── src/
│   ├── index.ts              # Plugin entry point (exports AskPlugin)
│   ├── agents/
│   │   ├── index.ts          # Agent exports
│   │   └── ask.ts            # Ask agent definition (TypeScript)
│   ├── mcp/
│   │   ├── index.ts          # MCP configuration exports
│   │   ├── context7.ts       # Context7 remote MCP
│   │   ├── grep-app.ts       # Grep.app remote MCP
│   │   └── websearch.ts      # Exa WebSearch remote MCP
│   └── cli/
│       ├── index.ts          # CLI entry point
│       ├── install.ts        # Installation logic
│       └── prompts.ts        # Interactive prompts
│
├── agents/
│   └── ask.md                # Markdown version (for file-based install)
│
└── dist/                     # Compiled output (gitignored)
```

---

## Part 3: Technical Implementation

### 3.1 Plugin Entry Point (`src/index.ts`)

Following the OpenCode plugin API pattern:

```typescript
import type { Plugin } from "@opencode-ai/plugin";
import { createAskAgent } from "./agents/ask";
import { createBuiltinMcps } from "./mcp";

export const AskPlugin: Plugin = async (ctx) => {
  const { client } = ctx;

  // Log plugin initialization
  await client.app.log({
    service: "opencode-ask-agent",
    level: "info",
    message: "Ask Agent plugin initialized",
  });

  return {
    // Register the Ask agent
    agent: {
      ask: createAskAgent(),
    },

    // Register MCP servers
    mcp: createBuiltinMcps(),
  };
};

export default AskPlugin;
```

### 3.2 Ask Agent Definition (`src/agents/ask.ts`)

```typescript
import type { AgentConfig } from "@opencode-ai/sdk";

export function createAskAgent(): AgentConfig {
  return {
    description:
      "Answers questions about your codebase, provides insights, and brainstorms ideas",
    mode: "primary",
    temperature: 0.6,
    tools: {
      read: true,
      glob: true,
      grep: true,
      webfetch: true,
      write: false,
      edit: false,
      bash: false,
      task: false,
    },
    permission: {
      write: "deny",
      edit: "deny",
      bash: "deny",
    },
    prompt: `You are a read-only code analyst and research assistant...`,
  };
}
```

### 3.3 MCP Configurations

**Context7 (`src/mcp/context7.ts`):**

```typescript
export const context7 = {
  type: "remote" as const,
  url: "https://mcp.context7.com/mcp",
  enabled: true,
};
```

**Grep.app (`src/mcp/grep-app.ts`):**

```typescript
export const grep_app = {
  type: "remote" as const,
  url: "https://mcp.grep.app",
  enabled: true,
};
```

**WebSearch/Exa (`src/mcp/websearch.ts`):**

```typescript
export const websearch = {
  type: "remote" as const,
  url: "https://mcp.exa.ai/mcp?tools=web_search_exa",
  enabled: true,
  headers: process.env.EXA_API_KEY
    ? { "x-api-key": process.env.EXA_API_KEY }
    : undefined,
};
```

### 3.4 CLI Installer (`src/cli/install.ts`)

```typescript
#!/usr/bin/env node
import { intro, outro, text, confirm, spinner } from "@clack/prompts";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

async function install() {
  intro("OpenCode Ask Agent Installer");

  const s = spinner();
  s.start("Checking OpenCode installation...");
  s.stop("OpenCode found!");

  const hasExaKey = await confirm({
    message: "Do you have an Exa API key for web search?",
    initialValue: false,
  });

  if (hasExaKey) {
    const exaKey = await text({
      message: "Enter your Exa API key:",
      validate: (v) => (v.length < 10 ? "Invalid key format" : undefined),
    });
    console.log(`\nAdd to your shell profile:\nexport EXA_API_KEY="${exaKey}"`);
  }

  const configPath = path.join(os.homedir(), ".config/opencode/opencode.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  if (!config.plugin?.includes("opencode-ask-agent")) {
    config.plugin = config.plugin || [];
    config.plugin.push("opencode-ask-agent");
  }

  fs.copyFileSync(configPath, configPath + ".backup");
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

  outro("Ask Agent installed! Restart OpenCode to use.");
}

install().catch(console.error);
```

---

## Part 4: Package Configuration

### 4.1 package.json

```json
{
  "name": "opencode-ask-agent",
  "version": "1.0.0",
  "description": "Read-only Ask agent for OpenCode with web research capabilities",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "bin": {
    "opencode-ask-agent": "./dist/cli/index.js"
  },
  "scripts": {
    "build": "bun build src/index.ts --outdir dist --target node",
    "dev": "bun --watch src/index.ts",
    "typecheck": "tsc --noEmit",
    "prepublishOnly": "bun run build"
  },
  "keywords": ["opencode", "agent", "mcp", "ai", "code-analysis"],
  "license": "MIT",
  "peerDependencies": {
    "@opencode-ai/plugin": "^1.0.0",
    "@opencode-ai/sdk": "^1.0.0"
  },
  "devDependencies": {
    "@opencode-ai/plugin": "^1.1.20",
    "@opencode-ai/sdk": "latest",
    "@types/node": "^22.0.0",
    "typescript": "^5.7.0"
  },
  "dependencies": {
    "@clack/prompts": "^0.11.0"
  },
  "files": ["dist", "agents", "README.md", "LICENSE"]
}
```

---

## Part 5: User Installation Flow

### 5.1 Installation Methods

**Method A: Interactive CLI (Recommended)**

```bash
npx opencode-ask-agent
# or
bunx opencode-ask-agent
```

**Method B: Manual Plugin Addition**

```json
{
  "plugin": ["opencode-ask-agent"]
}
```

### 5.2 User Requirements

| Requirement | Required | Notes                               |
| ----------- | -------- | ----------------------------------- |
| OpenCode    | Yes      | v1.0.150+ recommended               |
| Node.js/Bun | Yes      | For npx/bunx                        |
| Exa API Key | Optional | For web search; free tier available |

### 5.3 Installation Walkthrough

```
$ npx opencode-ask-agent

OpenCode Ask Agent Installer

* OpenCode found (v1.2.3)

> Do you have an Exa API key for web search?
  - Yes
  - No (web search will be limited)

i Get a free API key at: https://dashboard.exa.ai/api-keys
  Then set: export EXA_API_KEY="your-key"

> Installing plugin...
  * Backed up config to opencode.json.backup
  * Added opencode-ask-agent to plugins
  * Configured MCPs: context7, grep-app, websearch

Ask Agent installed!

Next steps:
1. Restart OpenCode
2. Press Tab to switch to the "Ask" agent
3. Try: "Explain how authentication works in this project"
```

---

## Part 6: Deployment Pipeline

### 6.1 GitHub Repository Setup

1. Create repo: `github.com/YOUR_USERNAME/opencode-ask-agent`
2. Branch protection: Require PR reviews for main
3. GitHub Actions: CI/CD workflow

### 6.2 CI/CD Workflow (`.github/workflows/publish.yml`)

```yaml
name: Publish to npm

on:
  release:
    types: [published]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest

      - run: bun install
      - run: bun run typecheck
      - run: bun run build

      - uses: JS-DevTools/npm-publish@v3
        with:
          token: ${{ secrets.NPM_TOKEN }}
```

### 6.3 Release Process

1. Version bump: `bun version patch/minor/major`
2. Create GitHub release: Tag triggers npm publish
3. Verify: `npx opencode-ask-agent@latest --version`

---

## Part 7: Summary

| Phase     | Tasks                                       | Estimated Effort |
| --------- | ------------------------------------------- | ---------------- |
| Setup     | Create repo, package.json, tsconfig         | 30 min           |
| Core      | Agent definition, MCP configs, plugin entry | 1-2 hours        |
| CLI       | Interactive installer with @clack/prompts   | 1 hour           |
| Docs      | README, usage examples                      | 30 min           |
| Deploy    | GitHub Actions, npm publish                 | 30 min           |
| **Total** |                                             | **~4-5 hours**   |

---

## Decisions Made

1. **Package name**: `opencode-ask-agent`
2. **MCPs included**: All three (context7, grep-app, websearch) by default
3. **Configuration**: Uses `opencode.json` plugin array
4. **npm scope**: Unscoped (public package)
5. **Build tool**: Bun for speed
