import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // "server-only" throws outside React Server Components; tests run modules directly.
      "server-only": path.resolve(import.meta.dirname, "node_modules/server-only/empty.js"),
    },
  },
  test: {
    projects: [
      {
        // Pure logic and route handlers with mocked dependencies.
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.int.test.ts", "src/hooks/**"],
        },
      },
      {
        // React components and hooks in a simulated DOM, with HTTP mocked by MSW.
        extends: true,
        test: {
          name: "component",
          environment: "jsdom",
          include: ["src/**/*.test.tsx", "src/hooks/**/*.test.ts"],
          setupFiles: ["./src/test/setup-dom.ts"],
        },
      },
      {
        // Real PostgreSQL in a throwaway container (Testcontainers; requires Docker).
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.int.test.ts"],
          globalSetup: ["./src/test/postgres.global-setup.ts"],
          setupFiles: ["./src/test/setup-integration.ts"],
          // Tests share one database; run files one at a time.
          fileParallelism: false,
          hookTimeout: 120_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        // Vendored shadcn/ui components, updated through the shadcn CLI.
        "src/components/ui/**",
        // Composition roots and type-only modules, covered by end-to-end tests.
        "src/app/layout.tsx",
        "src/app/page.tsx",
        "src/lib/notes/types.ts",
        "src/lib/utils.ts",
      ],
      reporter: ["text", "html", "lcov"],
      // The build fails if coverage drops below these levels.
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 85 },
    },
  },
});
