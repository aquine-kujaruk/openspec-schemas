import { defineConfig } from "vite-plus";

export default defineConfig({ run: { tasks: { check: {
  command: "cd ../.. && node factory/main.ts line check --module maintenance && vitest run --project factory factory/maintenance/test",
  cache: { input: [{ auto: true }, { pattern: "!node_modules/.vite/**", base: "workspace" }, { pattern: "!node_modules/.vite-temp", base: "workspace" }, { pattern: "!node_modules/.vitest-cache", base: "workspace" }, { pattern: "!node_modules/.cache/factory/**", base: "workspace" }, { pattern: "!**/.factory-*", base: "workspace" }, { pattern: "!package.json", base: "workspace" }], output: [] },
} } } });
