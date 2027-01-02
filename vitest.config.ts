import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// Workers key on GITHUB_ACTIONS, not CI: local gate runs set CI too and stay at 2.
export default defineConfig({
  envDir: false,
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "src"),
    },
  },
  test: {
    globals: true,
    maxWorkers: process.env.GITHUB_ACTIONS ? 4 : 2,
    // jsdom form tests pass in under a second on a quiet machine but exceed the
    // 5s default when the pre-push gate shares a loaded host.
    testTimeout: 30000,
    hookTimeout: 180000,
    environment: "node",
    // @merqo/ui entries import extensionless `next/server`, which Node's ESM
    // loader rejects; inlining lets Vite resolve it.
    server: { deps: { inline: [/@merqo\/ui/] } },
    setupFiles: ["./test/setup.ts"],
    include: [
      "test/**/*.{test,spec}.{ts,tsx}",
      "src/**/*.test.{ts,tsx}",
      "eslint.config.test.ts",
    ],
    coverage: {
      provider: "v8",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
      reporter: ["text", "lcov", "cobertura"],
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: [
        "**/*.test.ts",
        "**/*.d.ts",
        "src/lib/types.ts",
        "src/lib/db-types/**",
        "src/lib/engine/types.ts",
      ],
    },
  },
});
