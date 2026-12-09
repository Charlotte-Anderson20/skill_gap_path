
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },

  test: {
    environment: "node",

    // Detect both JavaScript and TypeScript test files
    include: ["**/*.test.{js,ts}"],

    // Ignore generated and dependency folders
    exclude: ["node_modules", ".next"],

    // Reset mock states between tests
    clearMocks: true,
  },
});
