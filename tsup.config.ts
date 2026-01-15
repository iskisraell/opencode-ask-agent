import { defineConfig } from "tsup";

export default defineConfig([
  // Main plugin entry
  {
    entry: ["src/index.ts"],
    format: ["cjs", "esm"],
    dts: true,
    clean: true,
    sourcemap: true,
    target: "node18",
    outDir: "dist",
  },
  // CLI entry
  {
    entry: ["src/cli/index.ts"],
    format: ["cjs"],
    clean: false,
    sourcemap: true,
    target: "node18",
    outDir: "dist/cli",
    banner: {
      js: "#!/usr/bin/env node",
    },
  },
]);
