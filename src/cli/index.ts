/**
 * OpenCode Ask Agent CLI
 * Interactive installer for the Ask Agent plugin
 */
import { install } from "./install";

async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
OpenCode Ask Agent Installer

Usage:
  npx opencode-ask-agent [options]

Options:
  --help, -h     Show this help message
  --version, -v  Show version number
  --force        Overwrite existing configuration

Examples:
  npx opencode-ask-agent          Interactive installation
  npx opencode-ask-agent --force  Force reinstall
`);
    process.exit(0);
  }

  if (args.includes("--version") || args.includes("-v")) {
    const pkg = await import("../../package.json");
    console.log(pkg.version);
    process.exit(0);
  }

  const force = args.includes("--force");

  try {
    await install({ force });
  } catch (error) {
    console.error("Installation failed:", error);
    process.exit(1);
  }
}

main();
