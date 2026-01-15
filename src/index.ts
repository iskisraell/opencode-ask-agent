/**
 * OpenCode Ask Agent Plugin
 *
 * This plugin provides a minimal runtime hook for the Ask agent.
 * The actual agent and MCP configurations are installed via the CLI
 * into opencode.json.
 *
 * Installation:
 *   npx opencode-ask-agent
 *
 * Or add to opencode.json:
 *   { "plugin": ["opencode-ask-agent"] }
 *
 * @packageDocumentation
 */
import type { Plugin, Hooks } from "@opencode-ai/plugin";

/**
 * The Ask Agent plugin
 *
 * This is a minimal plugin that can be extended with hooks.
 * The main functionality (agent + MCPs) is configured via opencode.json
 * by the CLI installer.
 */
export const AskPlugin: Plugin = async (_ctx): Promise<Hooks> => {
  // Return empty hooks - agent/MCP config is in opencode.json
  return {};
};

// Re-export components for programmatic usage
export { createAskAgent, ASK_AGENT_PROMPT } from "./agents";
export { createBuiltinMcps, context7, grepApp, websearch } from "./mcp";

// Default export
export default AskPlugin;
