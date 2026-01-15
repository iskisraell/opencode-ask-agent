/**
 * Exa WebSearch MCP Server Configuration
 * Real-time web search for current articles, tutorials, and documentation
 *
 * API Key Setup:
 * 1. Get a free API key at: https://dashboard.exa.ai/api-keys
 * 2. Set the environment variable: export EXA_API_KEY="your-key"
 */
export function createWebsearchMcp() {
  const apiKey = process.env.EXA_API_KEY;

  return {
    type: "remote" as const,
    url: "https://mcp.exa.ai/mcp?tools=web_search_exa",
    enabled: true,
    ...(apiKey && {
      headers: {
        "x-api-key": apiKey,
      },
    }),
  };
}

export const websearch = createWebsearchMcp();
