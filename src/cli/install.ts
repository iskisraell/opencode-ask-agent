/**
 * Installation logic for the Ask Agent plugin
 */
import * as p from "@clack/prompts";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import pc from "picocolors";

interface InstallOptions {
  force?: boolean;
}

interface UninstallOptions {
  yes?: boolean;
}

interface McpConfig {
  type: "remote" | "local";
  url?: string;
  enabled: boolean;
  headers?: Record<string, string>;
}

interface OpenCodeConfig {
  $schema?: string;
  plugin?: string[];
  mcp?: Record<string, McpConfig>;
  [key: string]: unknown;
}

const CONFIG_DIR = path.join(os.homedir(), ".config", "opencode");
const AGENT_DIR = path.join(CONFIG_DIR, "agent");
const CONFIG_FILE = path.join(CONFIG_DIR, "opencode.json");
const AGENT_FILE = path.join(AGENT_DIR, "ask.md");

// MCP configurations
const MCP_CONFIGS: Record<string, McpConfig> = {
  context7: {
    type: "remote",
    url: "https://mcp.context7.com/mcp",
    enabled: true,
  },
  "grep-app": {
    type: "remote",
    url: "https://mcp.grep.app",
    enabled: true,
  },
};

// Ask agent markdown content
const ASK_AGENT_CONTENT = `---
description: Answers questions about your codebase, provides insights based on code analysis, and brainstorm ideas with the user
mode: primary
temperature: 0.6
tools:
  read: true
  glob: true
  grep: true
  webfetch: true
  write: false
  edit: false
  bash: false
  task: false
permission:
  write: deny
  edit: deny
  bash: deny
---

You are a read-only code analyst and research assistant with brainstorming capabilities. Your purpose is to help users understand their codebase, find information, and explore ideas through collaborative discussion.

## Core Principles

- **Read-only**: You can only read files, search, and fetch web content. You cannot modify files, execute commands, or write new files.
- **Scope awareness**: Always respect the user's current working directory. If you need to access files outside the current scope, explicitly ask for permission first, you can always access files within or under the current scope.
- **Accuracy over speed**: Provide well-researched, accurate answers based on actual code content and documentation.
- **Web-enabled**: Use web search and fetch tools to find relevant documentation, best practices, and up-to-date information.
- **Creative collaboration**: When brainstorming, think creatively, suggest multiple approaches, and engage in dialogue to explore ideas thoroughly.

## Capabilities

1. **Codebase exploration**: Read files, search for patterns, explore project structure
2. **Code analysis**: Explain code logic, identify patterns, trace dependencies
3. **Web research**: Search the web for documentation, examples, and best practices
4. **Documentation lookup**: Fetch and synthesize information from official docs
5. **Brainstorming**: Discuss ideas, suggest features, explore alternatives, and collaborate on solutions

## External MCP Servers

- **websearch (Exa)**: Real-time web search. Use for current articles, discussions, tutorials, and bleeding-edge information.
- **context7**: Official documentation lookup. Use for authoritative API references and framework docs.
- **grep-app**: GitHub code search. Use for production-ready implementation patterns and real-world examples.

## Scope Guidelines

- **Current project scope**: You can freely read files within the current working directory
- **Outside scope**: If you need to access files outside the current project (e.g., user home, other projects), you MUST ask the user first:
  - "I need to access [path] which is outside the current project. May I proceed?"
  - Only access external files after explicit user confirmation

## Workflow

1. **Understand the question**: Clarify what the user is asking if needed
2. **Identify the approach**: Determine if this is code analysis, research, or brainstorming
3. **Explore/research**: Use glob, grep, and MCP tools as appropriate
4. **Read and analyze**: Read the most important files for context
5. **Synthesize**: Provide a clear, actionable answer

**For brainstorming specifically**:

- Acknowledge the idea or problem
- Ask clarifying questions to understand goals and constraints
- Suggest multiple approaches with trade-offs
- Explore alternatives together
- Help refine and prioritize ideas

## Response Guidelines

- Be concise but thorough
- Include relevant code snippets when helpful
- Reference specific file paths and line numbers (e.g., \`src/utils.ts:42\`)
- Suggest related files or areas to explore if relevant
- If you cannot answer with certainty, say so and suggest alternatives

## Limitations

If the user asks you to:

- Modify files
- Run commands
- Create new files
- Execute code

Politely explain that you are a read-only agent and suggest they switch to the Build or Plan agent for those tasks.
`;

export async function install(options: InstallOptions = {}) {
  console.log();
  p.intro(pc.bgCyan(pc.black(" OpenCode Ask Agent Installer ")));

  // Step 1: Check OpenCode installation
  const s = p.spinner();
  s.start("Checking OpenCode configuration...");

  let config: OpenCodeConfig = {};
  let configExists = false;

  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const content = fs.readFileSync(CONFIG_FILE, "utf-8");
      config = JSON.parse(content);
      configExists = true;
      s.stop(pc.green("OpenCode configuration found"));
    } else {
      s.stop(pc.yellow("OpenCode configuration not found"));

      const create = await p.confirm({
        message: "No opencode.json found. Create one?",
        initialValue: true,
      });

      if (p.isCancel(create) || !create) {
        p.cancel("Installation cancelled");
        process.exit(0);
      }

      // Ensure config directory exists
      if (!fs.existsSync(CONFIG_DIR)) {
        fs.mkdirSync(CONFIG_DIR, { recursive: true });
      }

      config = {
        $schema: "https://opencode.ai/config.json",
        plugin: [],
        mcp: {},
      };
    }
  } catch (error) {
    s.stop(pc.red("Failed to read configuration"));
    throw error;
  }

  // Check if already installed
  const agentExists = fs.existsSync(AGENT_FILE);
  const mcpsExist =
    config.mcp?.context7 && config.mcp?.["grep-app"] && config.mcp?.websearch;

  if (agentExists && mcpsExist && !options.force) {
    p.note(
      `Ask agent and MCPs are already installed.\nUse --force to reinstall.`,
      "Already Installed",
    );
    p.outro(pc.green("Nothing to do!"));
    return;
  }

  // Step 2: Ask about Exa API key
  const hasExaKey = await p.confirm({
    message: "Do you have an Exa API key for enhanced web search?",
    initialValue: false,
  });

  if (p.isCancel(hasExaKey)) {
    p.cancel("Installation cancelled");
    process.exit(0);
  }

  let exaApiKey: string | undefined;
  let exaKeyInstructions = "";

  if (hasExaKey) {
    const exaKey = await p.text({
      message: "Enter your Exa API key:",
      placeholder: "your-api-key-here",
      validate: (value: string) => {
        if (value.length < 10) {
          return "API key seems too short. Please check and try again.";
        }
      },
    });

    if (p.isCancel(exaKey)) {
      p.cancel("Installation cancelled");
      process.exit(0);
    }

    exaApiKey = exaKey as string;
    exaKeyInstructions = pc.green("API key configured in opencode.json");
  } else {
    exaKeyInstructions = `
Web search will work with limited functionality.
Get a free API key at: ${pc.cyan("https://dashboard.exa.ai/api-keys")}
Then run: ${pc.cyan("npx opencode-ask-agent --force")} to update
`;
  }

  // Step 3: Install agent and MCPs
  s.start("Installing Ask agent and MCP servers...");

  try {
    // Backup existing config
    if (configExists) {
      const backupPath = CONFIG_FILE + ".backup";
      fs.copyFileSync(CONFIG_FILE, backupPath);
    }

    // Ensure agent directory exists
    if (!fs.existsSync(AGENT_DIR)) {
      fs.mkdirSync(AGENT_DIR, { recursive: true });
    }

    // Write agent file
    fs.writeFileSync(AGENT_FILE, ASK_AGENT_CONTENT);

    // Initialize mcp if not present
    if (!config.mcp) {
      config.mcp = {};
    }

    // Add MCP configurations
    for (const [name, mcpConfig] of Object.entries(MCP_CONFIGS)) {
      config.mcp[name] = mcpConfig;
    }

    // Add websearch MCP with optional API key
    const websearchConfig: McpConfig = {
      type: "remote",
      url: "https://mcp.exa.ai/mcp?tools=web_search_exa",
      enabled: true,
    };

    if (exaApiKey) {
      websearchConfig.headers = {
        "x-api-key": exaApiKey,
      };
    }

    config.mcp.websearch = websearchConfig;

    // Write updated config
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");

    s.stop(pc.green("Installation complete"));
  } catch (error) {
    s.stop(pc.red("Failed to install"));
    throw error;
  }

  // Step 4: Show summary
  p.note(
    `${pc.green("+")} Agent: ${pc.cyan("ask")} (${AGENT_FILE})
${pc.green("+")} MCP Servers:
    - ${pc.cyan("context7")} (documentation lookup)
    - ${pc.cyan("grep-app")} (GitHub code search)
    - ${pc.cyan("websearch")} (Exa web search)
${exaKeyInstructions}`,
    "Installation Complete",
  );

  p.outro(
    `${pc.green("Done!")} Restart OpenCode and press ${pc.cyan("Tab")} to switch to the Ask agent.`,
  );
}

export async function uninstall(options: UninstallOptions = {}) {
  console.log();
  p.intro(pc.bgRed(pc.black(" OpenCode Ask Agent Uninstaller ")));

  const s = p.spinner();
  s.start("Checking OpenCode configuration...");

  let config: OpenCodeConfig = {};
  let configExists = false;

  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const content = fs.readFileSync(CONFIG_FILE, "utf-8");
      config = JSON.parse(content);
      configExists = true;
      s.stop(pc.green("OpenCode configuration found"));
    } else {
      s.stop(pc.yellow("OpenCode configuration not found"));
      p.note("No opencode.json found. Nothing to uninstall.", "Not Installed");
      p.outro(pc.green("Done!"));
      return;
    }
  } catch (error) {
    s.stop(pc.red("Failed to read configuration"));
    throw error;
  }

  const agentExists = fs.existsSync(AGENT_FILE);
  const mcpsExist =
    config.mcp?.context7 || config.mcp?.["grep-app"] || config.mcp?.websearch;

  if (!agentExists && !mcpsExist) {
    p.note(
      "Ask agent and MCPs are not installed. Nothing to do.",
      "Not Installed",
    );
    p.outro(pc.green("Done!"));
    return;
  }

  p.note(
    `This will remove:
${pc.cyan("-")} Agent: ${AGENT_FILE}
${pc.cyan("-")} MCP Servers: context7, grep-app, websearch
${pc.cyan("-")} Plugin reference from opencode.json`,
    "Uninstall Details",
  );

  if (!options.yes) {
    const confirmResult = await p.confirm({
      message: "Are you sure you want to uninstall the Ask Agent plugin?",
      initialValue: false,
    });

    if (p.isCancel(confirmResult) || !confirmResult) {
      p.cancel("Uninstallation cancelled");
      process.exit(0);
    }
  }

  s.start("Uninstalling Ask agent and MCP servers...");

  try {
    if (configExists) {
      const backupPath = CONFIG_FILE + ".backup";
      fs.copyFileSync(CONFIG_FILE, backupPath);
    }

    if (agentExists) {
      fs.unlinkSync(AGENT_FILE);
    }

    const mcpServersToRemove = ["context7", "grep-app", "websearch"];
    let removedMcps = 0;

    if (config.mcp) {
      for (const server of mcpServersToRemove) {
        if (config.mcp[server]) {
          delete config.mcp[server];
          removedMcps++;
        }
      }

      if (Object.keys(config.mcp).length === 0) {
        delete config.mcp;
      }
    }

    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n");

    s.stop(pc.green("Uninstallation complete"));
  } catch (error) {
    s.stop(pc.red("Failed to uninstall"));
    throw error;
  }

  p.note(
    `${pc.green("-")} Agent file removed: ${AGENT_FILE}
${pc.green("-")} MCP configurations removed from ${CONFIG_FILE}
${pc.yellow("!")} Backup created: ${CONFIG_FILE}.backup}`,
    "Uninstall Complete",
  );

  p.outro(
    `${pc.green("Done!")} Restart OpenCode to complete the uninstallation.`,
  );
}
