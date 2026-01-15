/**
 * OpenCode Ask Agent CLI
 * Interactive installer for the Ask Agent plugin
 */
import { install, uninstall } from "./install";

async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
OpenCode Ask Agent Installer

Usage:
  npx opencode-ask-agent [options]

Options:
  --help, -h       Show this help message
  --version, -v    Show version number
  --force          Overwrite existing configuration
  --uninstall, -u  Uninstall the Ask Agent plugin
  --yes, -y        Skip confirmation prompts (for uninstall)

Examples:
  npx opencode-ask-agent          Interactive installation
  npx opencode-ask-agent --force  Force reinstall
  npx opencode-ask-agent --uninstall --yes  Uninstall without confirmation
`);
    process.exit(0);
  }

  if (args.includes("--version") || args.includes("-v")) {
    const pkg = await import("../../package.json");
    console.log(pkg.version);
    process.exit(0);
  }

  const force = args.includes("--force");
  const isUninstall = args.includes("--uninstall") || args.includes("-u");
  const skipConfirm = args.includes("--yes") || args.includes("-y");

  if (isUninstall) {
    try {
      await uninstall({ yes: skipConfirm });
    } catch (error) {
      console.error("Uninstallation failed:", error);
      process.exit(1);
    }
    return;
  }

  try {
    await install({ force });
  } catch (error) {
    console.error("Installation failed:", error);
    process.exit(1);
  }
}

main();
