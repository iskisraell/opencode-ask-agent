/**
 * MCP Server Configurations
 * Exports all MCP servers bundled with the Ask Agent plugin
 */
import { context7 } from "./context7";
import { grepApp } from "./grep-app";
import { createWebsearchMcp } from "./websearch";

export { context7 } from "./context7";
export { grepApp } from "./grep-app";
export { websearch, createWebsearchMcp } from "./websearch";

/**
 * Creates the complete MCP configuration object for the plugin
 */
export function createBuiltinMcps() {
  return {
    context7,
    "grep-app": grepApp,
    websearch: createWebsearchMcp(),
  };
}
